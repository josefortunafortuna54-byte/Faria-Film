"use server";

import { z } from "zod";
import { OrderStatus } from "@paypal/paypal-server-sdk";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getActivePlanById } from "@/lib/premium-data";
import { ensurePendingSubscription } from "@/lib/payments/subscriptions";
import {
  completeOnlinePayment,
  failOnlinePayment,
} from "@/lib/payments/complete";
import {
  isMulticaixaConfigured,
  isPaypalConfigured,
  isStripeConfigured,
  multicaixaCallbackUrl,
} from "@/lib/payments/config";
import {
  amountsMatch,
  formatPaymentAmount,
  isValidAngolanMobile,
  normalizeMobile,
  onlineProviderForPlan,
} from "@/lib/payments/rules";
import {
  capturePayPalOrder,
  createPayPalOrder,
  orderCaptureAmount,
} from "@/lib/paypal/orders";
import {
  createMulticaixaTransaction,
  fetchMulticaixaTransaction,
} from "@/lib/payments/multicaixa";
import {
  createStripeCheckoutSession,
  retrieveStripeCheckoutSession,
} from "@/lib/stripe/checkout";
import type { OnlinePayment } from "@/types/database";

type PaymentAction<T> = { ok: true; data: T } | { ok: false; error: string };

function resolveLocale(locale: string) {
  return isLocale(locale) ? locale : defaultLocale;
}

const startSchema = z.object({ planId: z.uuid(), locale: z.string() });
const captureSchema = z.object({
  orderId: z.string().min(1).max(100),
  locale: z.string(),
});
const multicaixaStartSchema = z.object({
  planId: z.uuid(),
  mobile: z.string().min(1).max(20),
  locale: z.string(),
});
const multicaixaStatusSchema = z.object({
  transactionId: z.string().min(1).max(64),
  locale: z.string(),
});
const stripeSessionSchema = z.object({
  sessionId: z.string().min(1).max(256),
  locale: z.string(),
});

// ---------------------------------------------------------------------------
// PayPal (planos USD)
// ---------------------------------------------------------------------------

export async function startPaypalPayment(input: {
  planId: string;
  locale: string;
}): Promise<PaymentAction<{ orderId: string }>> {
  const parsed = startSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) return { ok: false, error: dict.checkout.paymentFailed };
  if (!isPaypalConfigured()) {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const plan = await getActivePlanById(supabase, parsed.data.planId);
  if (!plan) return { ok: false, error: dict.premium.noPlans };
  if (onlineProviderForPlan(plan) !== "paypal") {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }

  const subscriptionId = await ensurePendingSubscription(
    supabase,
    user.id,
    plan.id,
  );

  let orderId: string;
  try {
    orderId = await createPayPalOrder({
      amount: plan.price,
      description: plan.name,
    });
  } catch {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("online_payments").insert({
    user_id: user.id,
    plan_id: plan.id,
    subscription_id: subscriptionId,
    provider: "paypal",
    provider_ref: orderId,
    amount: plan.price,
    currency: plan.currency,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      const { data: existing } = await admin
        .from("online_payments")
        .select("user_id")
        .eq("provider", "paypal")
        .eq("provider_ref", orderId)
        .limit(1)
        .maybeSingle<{ user_id: string }>();
      if (existing?.user_id === user.id) return { ok: true, data: { orderId } };
    }
    return { ok: false, error: dict.auth.genericError };
  }

  return { ok: true, data: { orderId } };
}

export async function capturePaypalPayment(input: {
  orderId: string;
  locale: string;
}): Promise<PaymentAction<{ subscriptionId: string | null }>> {
  const parsed = captureSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) return { ok: false, error: dict.checkout.paymentFailed };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "paypal")
    .eq("provider_ref", parsed.data.orderId)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  if (!payment || payment.user_id !== user.id) {
    return { ok: false, error: dict.errors.unauthorized };
  }
  if (payment.status === "completed") {
    return { ok: true, data: { subscriptionId: payment.subscription_id } };
  }

  let captured;
  try {
    captured = await capturePayPalOrder(parsed.data.orderId);
  } catch {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  if (captured.status !== OrderStatus.Completed) {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const amount = orderCaptureAmount(captured);
  if (
    !amountsMatch(amount.value, payment.amount) ||
    (amount.currency ?? null) !== payment.currency
  ) {
    await failOnlinePayment(admin, {
      provider: "paypal",
      providerRef: parsed.data.orderId,
      reason: "amount_mismatch",
    });
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const result = await completeOnlinePayment(admin, {
    provider: "paypal",
    providerRef: parsed.data.orderId,
  });

  if (result.outcome === "completed" || result.outcome === "already_completed") {
    return {
      ok: true,
      data: {
        subscriptionId:
          result.outcome === "completed"
            ? result.subscriptionId
            : payment.subscription_id,
      },
    };
  }
  return { ok: false, error: dict.checkout.paymentFailed };
}

// ---------------------------------------------------------------------------
// Multicaixa Express via ProxyPay OPG (planos AOA)
// ---------------------------------------------------------------------------

export async function startMulticaixaPayment(input: {
  planId: string;
  mobile: string;
  locale: string;
}): Promise<PaymentAction<{ transactionId: string }>> {
  const parsed = multicaixaStartSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) return { ok: false, error: dict.checkout.paymentFailed };
  if (!isMulticaixaConfigured()) {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }
  if (!isValidAngolanMobile(parsed.data.mobile)) {
    return { ok: false, error: dict.checkout.invalidPhone };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const plan = await getActivePlanById(supabase, parsed.data.planId);
  if (!plan) return { ok: false, error: dict.premium.noPlans };
  if (onlineProviderForPlan(plan) !== "multicaixa") {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }

  const subscriptionId = await ensurePendingSubscription(
    supabase,
    user.id,
    plan.id,
  );

  const transaction = await createMulticaixaTransaction({
    amount: formatPaymentAmount(plan.price),
    mobile: normalizeMobile(parsed.data.mobile),
    callbackUrl: multicaixaCallbackUrl(),
  });
  if (!transaction.ok) {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("online_payments").insert({
    user_id: user.id,
    plan_id: plan.id,
    subscription_id: subscriptionId,
    provider: "multicaixa",
    provider_ref: transaction.id,
    amount: plan.price,
    currency: plan.currency,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      const { data: existing } = await admin
        .from("online_payments")
        .select("user_id")
        .eq("provider", "multicaixa")
        .eq("provider_ref", transaction.id)
        .limit(1)
        .maybeSingle<{ user_id: string }>();
      if (existing?.user_id === user.id) {
        return { ok: true, data: { transactionId: transaction.id } };
      }
    }
    return { ok: false, error: dict.auth.genericError };
  }

  return { ok: true, data: { transactionId: transaction.id } };
}

export async function getMulticaixaPaymentStatus(input: {
  transactionId: string;
  locale: string;
}): Promise<PaymentAction<{ status: "pending" | "accepted" | "rejected" }>> {
  const parsed = multicaixaStatusSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "multicaixa")
    .eq("provider_ref", parsed.data.transactionId)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  if (!payment || payment.user_id !== user.id) {
    return { ok: false, error: dict.errors.unauthorized };
  }
  if (payment.status === "completed") {
    return { ok: true, data: { status: "accepted" } };
  }
  if (payment.status === "failed" || payment.status === "expired") {
    return { ok: true, data: { status: "rejected" } };
  }

  // Re-fetch com as nossas credenciais — única fonte de verdade.
  const transaction = await fetchMulticaixaTransaction(
    parsed.data.transactionId,
  );
  if (!transaction) return { ok: true, data: { status: "pending" } };

  if (transaction.status === "accepted") {
    if (!amountsMatch(transaction.amount, payment.amount)) {
      await failOnlinePayment(admin, {
        provider: "multicaixa",
        providerRef: parsed.data.transactionId,
        reason: "amount_mismatch",
      });
      return { ok: true, data: { status: "rejected" } };
    }
    const result = await completeOnlinePayment(admin, {
      provider: "multicaixa",
      providerRef: parsed.data.transactionId,
    });
    if (
      result.outcome === "completed" ||
      result.outcome === "already_completed"
    ) {
      return { ok: true, data: { status: "accepted" } };
    }
    if (result.outcome === "error") {
      return { ok: false, error: dict.auth.genericError };
    }
    return { ok: true, data: { status: "pending" } };
  }

  if (transaction.status === "rejected") {
    await failOnlinePayment(admin, {
      provider: "multicaixa",
      providerRef: parsed.data.transactionId,
      reason: transaction.statusReason ?? "rejected",
    });
    return { ok: true, data: { status: "rejected" } };
  }

  return { ok: true, data: { status: "pending" } };
}

// ---------------------------------------------------------------------------
// Stripe Checkout (planos AOA e USD)
// ---------------------------------------------------------------------------

export async function startStripePayment(input: {
  planId: string;
  locale: string;
}): Promise<PaymentAction<{ url: string }>> {
  const parsed = startSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) return { ok: false, error: dict.checkout.paymentFailed };
  if (!isStripeConfigured()) {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const plan = await getActivePlanById(supabase, parsed.data.planId);
  if (!plan) return { ok: false, error: dict.premium.noPlans };
  if (onlineProviderForPlan(plan) === null) {
    return { ok: false, error: dict.checkout.onlineUnavailable };
  }

  const subscriptionId = await ensurePendingSubscription(
    supabase,
    user.id,
    plan.id,
  );

  let session: { id: string; url: string };
  try {
    session = await createStripeCheckoutSession({
      amount: plan.price,
      currency: plan.currency,
      description: plan.name,
      locale,
      planId: plan.id,
    });
  } catch {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("online_payments").insert({
    user_id: user.id,
    plan_id: plan.id,
    subscription_id: subscriptionId,
    provider: "stripe",
    provider_ref: session.id,
    amount: plan.price,
    currency: plan.currency,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      const { data: existing } = await admin
        .from("online_payments")
        .select("user_id")
        .eq("provider", "stripe")
        .eq("provider_ref", session.id)
        .limit(1)
        .maybeSingle<{ user_id: string }>();
      if (existing?.user_id === user.id) return { ok: true, data: { url: session.url } };
    }
    return { ok: false, error: dict.auth.genericError };
  }

  return { ok: true, data: { url: session.url } };
}

export async function confirmStripePayment(input: {
  sessionId: string;
  locale: string;
}): Promise<PaymentAction<{ subscriptionId: string | null }>> {
  const parsed = stripeSessionSchema.safeParse(input);
  const locale = resolveLocale(
    parsed.success ? parsed.data.locale : input.locale,
  );
  const dict = await getDictionary(locale);
  if (!parsed.success) return { ok: false, error: dict.checkout.paymentFailed };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("online_payments")
    .select("*")
    .eq("provider", "stripe")
    .eq("provider_ref", parsed.data.sessionId)
    .limit(1)
    .maybeSingle<OnlinePayment>();

  if (!payment || payment.user_id !== user.id) {
    return { ok: false, error: dict.errors.unauthorized };
  }
  if (payment.status === "completed") {
    return { ok: true, data: { subscriptionId: payment.subscription_id } };
  }

  const session = await retrieveStripeCheckoutSession(parsed.data.sessionId);
  if (!session || session.payment_status !== "paid") {
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  if (
    session.amount_total === null ||
    !amountsMatch(session.amount_total / 100, payment.amount) ||
    (session.currency ?? null) !== payment.currency.toLowerCase()
  ) {
    await failOnlinePayment(admin, {
      provider: "stripe",
      providerRef: parsed.data.sessionId,
      reason: "amount_mismatch",
    });
    return { ok: false, error: dict.checkout.paymentFailed };
  }

  const result = await completeOnlinePayment(admin, {
    provider: "stripe",
    providerRef: parsed.data.sessionId,
  });

  if (result.outcome === "completed" || result.outcome === "already_completed") {
    return {
      ok: true,
      data: {
        subscriptionId:
          result.outcome === "completed"
            ? result.subscriptionId
            : payment.subscription_id,
      },
    };
  }
  return { ok: false, error: dict.checkout.paymentFailed };
}
