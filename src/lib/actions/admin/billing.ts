"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubscriptionStatus } from "@/types/database";
import { dbError, requireAdmin } from "./guard";
import { emptyToNull, trimPayload } from "./helpers";
import { fail, ok, type ActionResult, type PlanPayload } from "./types";

const planSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).nullable(),
  price: z.number().min(0).max(999999999),
  currency: z.enum(["AOA", "USD"]),
  duration_days: z.number().int().min(1).max(3650),
  features: z.array(z.string().max(500)).max(50),
  is_active: z.boolean(),
  is_most_popular: z.boolean(),
  sort_order: z.number().int().min(0).max(100000),
});

const subscriptionStatuses: SubscriptionStatus[] = [
  "pending",
  "active",
  "expired",
  "rejected",
  "cancelled",
];

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "invalid";
}

// ---------------------------------------------------------------------------
// Planos
// ---------------------------------------------------------------------------

export async function savePlan(input: PlanPayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(trimPayload(input), ["description"]);
  const parsed = planSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const row = {
    name: data.name,
    description: data.description,
    price: data.price,
    currency: data.currency,
    duration_days: data.duration_days,
    features: data.features.filter((feature) => feature.trim().length > 0),
    is_active: data.is_active,
    is_most_popular: data.is_most_popular,
    sort_order: data.sort_order,
  };

  if (data.id) {
    const { error } = await supabase
      .from("plans")
      .update(row)
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) return dbError(error);
    return ok(data.id);
  }

  const { data: created, error } = await supabase
    .from("plans")
    .insert(row)
    .select("id")
    .single();
  if (error) return dbError(error);
  return ok(created?.id);
}

export async function deletePlan(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;
  if (!id) return fail("validation");

  const { data: existing } = await supabase
    .from("plans")
    .select("id")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("plans").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") return fail("conflict", error.message);
    return dbError(error);
  }
  return ok(id);
}

// ---------------------------------------------------------------------------
// Pagamentos
// ---------------------------------------------------------------------------

type ProofRow = {
  id: string;
  user_id: string;
  plan_id: string;
  subscription_id: string | null;
  status: string;
  plans: { duration_days: number } | null;
};

export async function approvePayment(proofId: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { userId } = guard.ctx;
  if (!proofId) return fail("validation");

  const admin = createAdminClient();

  const { data: proof, error } = await admin
    .from("payment_proofs")
    .select("id, user_id, plan_id, subscription_id, status, plans(duration_days)")
    .eq("id", proofId)
    .limit(1)
    .maybeSingle<ProofRow>();

  if (error) return dbError(error);
  if (!proof) return fail("notFound");
  if (proof.status !== "pending") return fail("conflict");

  const durationDays = proof.plans?.duration_days ?? 30;
  const now = new Date();
  const startsAt = now.toISOString();
  const expiresAt = new Date(
    now.getTime() + durationDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  let subscriptionId = proof.subscription_id;

  if (subscriptionId) {
    const { error: subError } = await admin
      .from("subscriptions")
      .update({
        status: "active",
        starts_at: startsAt,
        expires_at: expiresAt,
      })
      .eq("id", subscriptionId);
    if (subError) return dbError(subError);
  } else {
    const { data: existing } = await admin
      .from("subscriptions")
      .select("id")
      .eq("user_id", proof.user_id)
      .eq("plan_id", proof.plan_id)
      .in("status", ["pending", "expired", "rejected", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string }>();

    if (existing) {
      subscriptionId = existing.id;
      const { error: subError } = await admin
        .from("subscriptions")
        .update({
          status: "active",
          starts_at: startsAt,
          expires_at: expiresAt,
        })
        .eq("id", subscriptionId);
      if (subError) return dbError(subError);
    } else {
      const { data: created, error: insertError } = await admin
        .from("subscriptions")
        .insert({
          user_id: proof.user_id,
          plan_id: proof.plan_id,
          status: "active",
          starts_at: startsAt,
          expires_at: expiresAt,
        })
        .select("id")
        .single();
      if (insertError) return dbError(insertError);
      subscriptionId = created?.id ?? null;
    }
  }

  const { error: proofError } = await admin
    .from("payment_proofs")
    .update({
      status: "approved",
      reviewed_by: userId,
      reviewed_at: startsAt,
      subscription_id: subscriptionId,
    })
    .eq("id", proofId)
    .select("id")
    .single();
  if (proofError) return dbError(proofError);

  return ok(subscriptionId ?? proofId);
}

export async function rejectPayment(
  proofId: string,
  reason: string,
): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { userId } = guard.ctx;
  if (!proofId) return fail("validation");

  const admin = createAdminClient();
  const trimmed = reason.trim();

  const { data: proof, error: readError } = await admin
    .from("payment_proofs")
    .select("id, status")
    .eq("id", proofId)
    .limit(1)
    .maybeSingle<{ id: string; status: string }>();

  if (readError) return dbError(readError);
  if (!proof) return fail("notFound");
  if (proof.status !== "pending") return fail("conflict");

  const { error } = await admin
    .from("payment_proofs")
    .update({
      status: "rejected",
      rejection_reason: trimmed || null,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", proofId)
    .select("id")
    .single();
  if (error) return dbError(error);

  return ok(proofId);
}

// ---------------------------------------------------------------------------
// Subscrições
// ---------------------------------------------------------------------------

type SubscriptionRow = {
  id: string;
  plans: { duration_days: number } | null;
};

export async function setSubscriptionStatus(
  subscriptionId: string,
  status: SubscriptionStatus,
): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  if (!subscriptionId || !subscriptionStatuses.includes(status)) {
    return fail("validation");
  }

  const { data: subscription, error: readError } = await supabase
    .from("subscriptions")
    .select("id, plans(duration_days)")
    .eq("id", subscriptionId)
    .limit(1)
    .maybeSingle<SubscriptionRow>();
  if (readError) return dbError(readError);
  if (!subscription) return fail("notFound");

  const now = new Date();
  const patch: Record<string, string | null> = { status };

  if (status === "active") {
    const durationDays = subscription.plans?.duration_days ?? 30;
    patch.starts_at = now.toISOString();
    patch.expires_at = new Date(
      now.getTime() + durationDays * 24 * 60 * 60 * 1000,
    ).toISOString();
  } else if (status === "expired") {
    patch.expires_at = now.toISOString();
  }

  const { error } = await supabase
    .from("subscriptions")
    .update(patch)
    .eq("id", subscriptionId)
    .select("id")
    .single();
  if (error) return dbError(error);

  return ok(subscriptionId);
}
