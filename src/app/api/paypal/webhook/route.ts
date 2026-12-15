import { NextResponse } from "next/server";
import { OrderStatus } from "@paypal/paypal-server-sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  completeOnlinePayment,
  failOnlinePayment,
} from "@/lib/payments/complete";
import { amountsMatch, parsePayPalWebhook } from "@/lib/payments/rules";
import { getPayPalOrder, orderCaptureAmount } from "@/lib/paypal/orders";
import type { OnlinePayment } from "@/types/database";

/**
 * Webhook do PayPal. Nunca confia no corpo do evento: faz re-fetch da ordem
 * com as nossas credenciais e só conclui se o estado/valor confirmarem.
 * Responde sempre 2xx quando consegue interpretar o pedido (evita retries).
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const info = parsePayPalWebhook(body);
  if (!info || !info.orderId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "paypal")
    .eq("provider_ref", info.orderId)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  // Ordem que não pertence a este site — ignorar.
  if (!payment) return NextResponse.json({ ok: true, ignored: true });
  if (payment.status === "completed") {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  const order = await getPayPalOrder(info.orderId);
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  if (order.status === OrderStatus.Completed) {
    const amount = orderCaptureAmount(order);
    if (
      !amountsMatch(amount.value, payment.amount) ||
      (amount.currency ?? null) !== payment.currency
    ) {
      await failOnlinePayment(admin, {
        provider: "paypal",
        providerRef: info.orderId,
        reason: "amount_mismatch",
      });
      return NextResponse.json({ ok: true });
    }
    await completeOnlinePayment(admin, {
      provider: "paypal",
      providerRef: info.orderId,
    });
    return NextResponse.json({ ok: true });
  }

  if (info.denied || order.status === OrderStatus.Voided) {
    await failOnlinePayment(admin, {
      provider: "paypal",
      providerRef: info.orderId,
      reason: info.event,
    });
  }

  return NextResponse.json({ ok: true });
}
