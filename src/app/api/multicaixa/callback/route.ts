import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  completeOnlinePayment,
  failOnlinePayment,
} from "@/lib/payments/complete";
import { fetchMulticaixaTransaction } from "@/lib/payments/multicaixa";
import { amountsMatch, parseMulticaixaTransaction } from "@/lib/payments/rules";
import type { OnlinePayment } from "@/types/database";

/**
 * Callback assíncrono do ProxyPay OPG (Multicaixa Express).
 * O payload não tem assinatura documentada, por isso fazemos re-fetch da
 * transação com as nossas credenciais antes de confiar em qualquer estado.
 * Responde sempre 2xx quando interpreta o pedido (o ProxyPay re-tenta em
 * caso contrário).
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const payload = parseMulticaixaTransaction(body);
  if (!payload) {
    return NextResponse.json({ error: "bad_payload" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "multicaixa")
    .eq("provider_ref", payload.id)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  if (!payment) return NextResponse.json({ ok: true, ignored: true });
  if (payment.status === "completed") {
    return NextResponse.json({ ok: true, idempotent: true });
  }
  if (payment.status !== "pending") {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  // Fonte de verdade: re-fetch autenticado junto do ProxyPay.
  const transaction = await fetchMulticaixaTransaction(payload.id);
  if (!transaction) return NextResponse.json({ ok: true, ignored: true });

  if (transaction.status === "accepted") {
    if (!amountsMatch(transaction.amount, payment.amount)) {
      await failOnlinePayment(admin, {
        provider: "multicaixa",
        providerRef: payload.id,
        reason: "amount_mismatch",
      });
      return NextResponse.json({ ok: true });
    }
    await completeOnlinePayment(admin, {
      provider: "multicaixa",
      providerRef: payload.id,
    });
    return NextResponse.json({ ok: true });
  }

  if (transaction.status === "rejected") {
    await failOnlinePayment(admin, {
      provider: "multicaixa",
      providerRef: payload.id,
      reason: transaction.statusReason ?? "rejected",
    });
  }

  return NextResponse.json({ ok: true });
}
