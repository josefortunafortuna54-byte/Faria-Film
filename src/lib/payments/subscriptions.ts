import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Garante que existe uma subscrição "pending" para o utilizador/plano e
 * devolve o id. Se `knownSubscriptionId` pertencer ao utilizador e ao plano,
 * é reutilizado.
 */
export async function ensurePendingSubscription(
  supabase: SupabaseClient,
  userId: string,
  planId: string,
  knownSubscriptionId?: string | null,
): Promise<string | null> {
  if (knownSubscriptionId) {
    const { data } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("id", knownSubscriptionId)
      .eq("user_id", userId)
      .eq("plan_id", planId)
      .limit(1);
    if (data && data.length > 0) return data[0].id;
  }

  const { data: pending } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("plan_id", planId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1);
  if (pending && pending.length > 0) return pending[0].id;

  const { data: created } = await supabase
    .from("subscriptions")
    .insert({ user_id: userId, plan_id: planId, status: "pending" })
    .select("id")
    .limit(1);
  return created?.[0]?.id ?? null;
}
