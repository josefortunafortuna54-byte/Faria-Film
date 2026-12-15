import type { SupabaseClient } from "@supabase/supabase-js";

export type ActivationResult =
  | { ok: true; subscriptionId: string | null }
  | { ok: false; error: string };

/**
 * Ativa (ou reativa) a subscrição de um utilizador para um plano.
 * Usada pela aprovação manual de comprovativos e pelos fluxos de pagamento
 * online — mesma lógica, caminho idempotente.
 */
export async function activateSubscription(
  admin: SupabaseClient,
  input: {
    userId: string;
    planId: string;
    subscriptionId?: string | null;
  },
): Promise<ActivationResult> {
  const { userId, planId } = input;
  let subscriptionId = input.subscriptionId ?? null;

  const { data: plan, error: planError } = await admin
    .from("plans")
    .select("duration_days")
    .eq("id", planId)
    .limit(1)
    .maybeSingle<{ duration_days: number }>();
  if (planError) return { ok: false, error: planError.message };

  const durationDays = plan?.duration_days ?? 30;
  const now = new Date();
  const startsAt = now.toISOString();
  const expiresAt = new Date(
    now.getTime() + durationDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  if (subscriptionId) {
    const { error } = await admin
      .from("subscriptions")
      .update({
        status: "active",
        starts_at: startsAt,
        expires_at: expiresAt,
      })
      .eq("id", subscriptionId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { data: existing } = await admin
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("plan_id", planId)
      .in("status", ["pending", "expired", "rejected", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string }>();

    if (existing) {
      subscriptionId = existing.id;
      const { error } = await admin
        .from("subscriptions")
        .update({
          status: "active",
          starts_at: startsAt,
          expires_at: expiresAt,
        })
        .eq("id", subscriptionId);
      if (error) return { ok: false, error: error.message };
    } else {
      const { data: created, error } = await admin
        .from("subscriptions")
        .insert({
          user_id: userId,
          plan_id: planId,
          status: "active",
          starts_at: startsAt,
          expires_at: expiresAt,
        })
        .select("id")
        .single();
      if (error) return { ok: false, error: error.message };
      subscriptionId = created?.id ?? null;
    }
  }

  return { ok: true, subscriptionId };
}
