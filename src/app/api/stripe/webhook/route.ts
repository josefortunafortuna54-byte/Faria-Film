import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  completeOnlinePayment,
  failOnlinePayment,
} from "@/lib/payments/complete";
import {
  amountsMatch,
  parseStripeCheckoutEvent,
} from "@/lib/payments/rules";
import { getStripeClient } from "@/lib/stripe/client";
import { retrieveStripeCheckoutSession } from "@/lib/stripe/checkout";
import type { OnlinePayment } from "@/types/database";

/**
 * Webhook do Stripe. Assinatura verificada com o corpo cru; depois faz
 * re-fetch da Checkout Session com as nossas credenciais e só conclui se
 * o estado/valor confirmarem. Responde sempre 2xx quando consegue
 * interpretar o pedido (evita retries).
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    return NextResponse.json({ error: "missing_config" }, { status: 500 });
  }

  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripeClient().webhooks.constructEvent(raw, signature, secret);
  } catch {
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  const info = parseStripeCheckoutEvent(event);
  if (!info || !info.sessionId) {
    return NextResponse.json({ ok: true, ignored: true });
  }
  if (!info.event.startsWith("checkout.session.")) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "stripe")
    .eq("provider_ref", info.sessionId)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  // Sessão que não pertence a este site — ignorar.
  if (!payment) return NextResponse.json({ ok: true, ignored: true });
  if (payment.status === "completed") {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  const session = await retrieveStripeCheckoutSession(info.sessionId);
  if (!session) return NextResponse.json({ ok: true, ignored: true });

  if (session.payment_status === "paid") {
    if (
      session.amount_total === null ||
      !amountsMatch(session.amount_total / 100, payment.amount) ||
      (session.currency ?? null) !== payment.currency.toLowerCase()
    ) {
      await failOnlinePayment(admin, {
        provider: "stripe",
        providerRef: info.sessionId,
        reason: "amount_mismatch",
      });
      return NextResponse.json({ ok: true });
    }
    await completeOnlinePayment(admin, {
      provider: "stripe",
      providerRef: info.sessionId,
    });
    return NextResponse.json({ ok: true });
  }

  if (
    info.event === "checkout.session.expired" ||
    info.event === "checkout.session.async_payment_failed"
  ) {
    await failOnlinePayment(admin, {
      provider: "stripe",
      providerRef: info.sessionId,
      reason: info.event,
    });
  }

  return NextResponse.json({ ok: true });
}
