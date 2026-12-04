"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getActivePlanById } from "@/lib/premium-data";
import type { ActionResult } from "@/lib/premium-data";

function resolveLocale(locale: string) {
  return isLocale(locale) ? locale : defaultLocale;
}

const subscribeSchema = z.object({
  planId: z.uuid(),
  locale: z.string(),
});

export async function subscribeToPlan(formData: FormData): Promise<void> {
  const parsed = subscribeSchema.safeParse({
    planId: String(formData.get("planId") ?? ""),
    locale: String(formData.get("locale") ?? ""),
  });
  const locale = resolveLocale(parsed.success ? parsed.data.locale : "");
  const home = localePath(locale, "/premium");

  if (!parsed.success) redirect(home);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(localePath(locale, "/entrar"));

  const plan = await getActivePlanById(supabase, parsed.data.planId);
  if (!plan) redirect(home);

  const { data: pending } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .eq("plan_id", plan.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1);

  if (!pending || pending.length === 0) {
    await supabase.from("subscriptions").insert({
      user_id: user.id,
      plan_id: plan.id,
      status: "pending",
    });
  }

  redirect(localePath(locale, `/premium/checkout/${plan.id}`));
}

const proofSchema = z.object({
  planId: z.uuid(),
  subscriptionId: z.uuid().nullable(),
  method: z.enum(["transfer", "multicaixa"]),
  reference: z.string().trim().max(120),
  filePath: z.string().min(1).max(300),
  locale: z.string(),
});

export async function submitPaymentProof(input: {
  planId: string;
  subscriptionId: string | null;
  method: string;
  reference: string;
  filePath: string;
  locale: string;
}): Promise<ActionResult> {
  const parsed = proofSchema.safeParse(input);
  const locale = resolveLocale(parsed.success ? parsed.data.locale : input.locale);
  const dict = await getDictionary(locale);

  if (!parsed.success) return { ok: false, error: dict.checkout.invalidFile };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const { planId, subscriptionId, method, reference, filePath } = parsed.data;

  if (!filePath.startsWith(`${user.id}/`)) {
    return { ok: false, error: dict.auth.genericError };
  }

  const plan = await getActivePlanById(supabase, planId);
  if (!plan) return { ok: false, error: dict.premium.noPlans };

  let resolvedSubscriptionId: string | null = null;

  if (subscriptionId) {
    const { data: owned } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("id", subscriptionId)
      .eq("user_id", user.id)
      .eq("plan_id", planId)
      .limit(1);
    resolvedSubscriptionId = owned?.[0]?.id ?? null;
  }

  if (!resolvedSubscriptionId) {
    const { data: pending } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .eq("plan_id", planId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1);

    if (pending && pending.length > 0) {
      resolvedSubscriptionId = pending[0].id;
    } else {
      const { data: created } = await supabase
        .from("subscriptions")
        .insert({
          user_id: user.id,
          plan_id: planId,
          status: "pending",
        })
        .select("id")
        .limit(1);
      resolvedSubscriptionId = created?.[0]?.id ?? null;
    }
  }

  const { error } = await supabase.from("payment_proofs").insert({
    user_id: user.id,
    plan_id: planId,
    subscription_id: resolvedSubscriptionId,
    amount: plan.price,
    currency: plan.currency,
    method,
    reference: reference || null,
    file_path: filePath,
    status: "pending",
  });
  if (error) return { ok: false, error: dict.auth.genericError };

  return { ok: true };
}
