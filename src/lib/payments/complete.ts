import type { SupabaseClient } from "@supabase/supabase-js";
import type { OnlinePayment } from "@/types/database";
import { activateSubscription } from "./activation";
import type { OnlineProvider } from "./rules";

export type CompleteOutcome =
  | { outcome: "completed"; subscriptionId: string | null }
  | { outcome: "already_completed" }
  | { outcome: "not_found" }
  | { outcome: "not_pending"; status: string }
  | { outcome: "error"; error: string };

async function findPayment(
  admin: SupabaseClient,
  provider: OnlineProvider,
  providerRef: string,
): Promise<OnlinePayment | null> {
  const { data, error } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", provider)
    .eq("provider_ref", providerRef)
    .limit(1)
    .maybeSingle<OnlinePayment>();
  if (error) return null;
  return data;
}

/**
 * Conclui um pagamento online: ativa a subscrição e marca a linha como
 * completed. Idempotente — chamadas repetidas não reativam nem reescrevem.
 * O caller é responsável por já ter verificado o estado/valor junto do
 * provedor (re-fetch com credenciais do servidor).
 */
export async function completeOnlinePayment(
  admin: SupabaseClient,
  input: { provider: OnlineProvider; providerRef: string },
): Promise<CompleteOutcome> {
  const payment = await findPayment(admin, input.provider, input.providerRef);
  if (!payment) return { outcome: "not_found" };
  if (payment.status === "completed") return { outcome: "already_completed" };
  if (payment.status !== "pending") {
    return { outcome: "not_pending", status: payment.status };
  }

  const activation = await activateSubscription(admin, {
    userId: payment.user_id,
    planId: payment.plan_id,
    subscriptionId: payment.subscription_id,
  });
  if (!activation.ok) return { outcome: "error", error: activation.error };

  const { data, error } = await admin
    .from("online_payments")
    .update({
      status: "completed",
      subscription_id: activation.subscriptionId,
      failure_reason: null,
    })
    .eq("id", payment.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) return { outcome: "error", error: error.message };

  // Perda de corrida com outro callback: a outra chamada já concluiu.
  if (!data) return { outcome: "already_completed" };

  return { outcome: "completed", subscriptionId: activation.subscriptionId };
}

/** Marca um pagamento pendente como falhado/expirado (idempotente). */
export async function failOnlinePayment(
  admin: SupabaseClient,
  input: { provider: OnlineProvider; providerRef: string; reason: string },
): Promise<CompleteOutcome> {
  const payment = await findPayment(admin, input.provider, input.providerRef);
  if (!payment) return { outcome: "not_found" };
  if (payment.status !== "pending") {
    return { outcome: "not_pending", status: payment.status };
  }

  const { data, error } = await admin
    .from("online_payments")
    .update({
      status: "failed",
      failure_reason: input.reason.slice(0, 500),
    })
    .eq("id", payment.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) return { outcome: "error", error: error.message };
  if (!data) return { outcome: "not_pending", status: "failed" };

  return { outcome: "completed", subscriptionId: null };
}
