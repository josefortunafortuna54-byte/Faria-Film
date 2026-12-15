import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  OnlinePayment,
  PaymentProof,
  Plan,
  Subscription,
  SubscriptionStatus,
} from "@/types/database";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function listActivePlans(
  supabase: SupabaseClient,
): Promise<Plan[]> {
  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) return [];
  return (data ?? []) as Plan[];
}

export async function getActivePlanById(
  supabase: SupabaseClient,
  planId: string,
): Promise<Plan | null> {
  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("id", planId)
    .eq("is_active", true)
    .limit(1);
  if (error) return null;
  return ((data ?? [])[0] as Plan | undefined) ?? null;
}

export async function getPendingSubscription(
  supabase: SupabaseClient,
  userId: string,
  planId: string,
): Promise<Subscription | null> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plans(id, name, price, currency)")
    .eq("user_id", userId)
    .eq("plan_id", planId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) return null;
  return ((data ?? [])[0] as Subscription | undefined) ?? null;
}

export async function getLatestSubscriptions(
  supabase: SupabaseClient,
  userId: string,
  statuses: SubscriptionStatus[],
  limit = 5,
): Promise<Subscription[]> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plans(id, name, price, currency)")
    .eq("user_id", userId)
    .in("status", statuses)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as Subscription[];
}

export async function getUserProofs(
  supabase: SupabaseClient,
  userId: string,
  limit = 20,
): Promise<PaymentProof[]> {
  const { data, error } = await supabase
    .from("payment_proofs")
    .select("*, plans(name, duration_days)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as PaymentProof[];
}

export async function getUserOnlinePayments(
  supabase: SupabaseClient,
  userId: string,
  limit = 20,
): Promise<OnlinePayment[]> {
  const { data, error } = await supabase
    .from("online_payments")
    .select("*, plans(name, duration_days, price, currency)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as OnlinePayment[];
}
