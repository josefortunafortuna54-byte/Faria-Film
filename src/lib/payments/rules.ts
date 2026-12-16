import type { Plan } from "@/types/database";

export type OnlineProvider = "paypal" | "multicaixa" | "stripe";

/** PayPal não suporta AOA: USD → PayPal, AOA → Multicaixa Express. Stripe aceita ambas. */
export function onlineProviderForPlan(
  plan: Pick<Plan, "currency">,
): OnlineProvider | null {
  if (plan.currency === "USD") return "paypal";
  if (plan.currency === "AOA") return "multicaixa";
  return null;
}

/** Todos os provedores online disponíveis para a moeda do plano (padrão primeiro). */
export function onlineProvidersForPlan(
  plan: Pick<Plan, "currency">,
): OnlineProvider[] {
  const primary = onlineProviderForPlan(plan);
  if (!primary) return [];
  return [primary, "stripe"];
}

/** USD e AOA são moedas de 2 decimais: converte unidades principais para centavos. */
export function stripeMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}

export function formatPaymentAmount(amount: number): string {
  return amount.toFixed(2);
}

/** Comparação monetária com tolerância de meio cêntimo. */
export function amountsMatch(
  a: number | string | null | undefined,
  b: number | string | null | undefined,
): boolean {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isFinite(na) || !Number.isFinite(nb)) return false;
  return Math.abs(na - nb) < 0.005;
}

/** Formato angolano: 9XXXXXXXX (9 dígitos, começa por 9). */
export function isValidAngolanMobile(mobile: string): boolean {
  return /^9\d{8}$/.test(mobile.replace(/[\s()-]/g, ""));
}

export function normalizeMobile(mobile: string): string {
  return mobile.replace(/[\s()-]/g, "");
}

// ---------------------------------------------------------------------------
// Payloads dos webhooks (parsing puro, testável)
// ---------------------------------------------------------------------------

export type PayPalWebhookInfo = {
  event: string;
  orderId: string | null;
  denied: boolean;
};

/** Extrai o order id e o tipo de evento de um webhook do PayPal. */
export function parsePayPalWebhook(body: unknown): PayPalWebhookInfo | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const event =
    typeof record.event_type === "string" ? record.event_type : null;
  if (!event) return null;

  const resource = record.resource;
  let orderId: string | null = null;

  if (typeof resource === "object" && resource !== null) {
    const res = resource as Record<string, unknown>;
    if (typeof res.id === "string" && event.startsWith("CHECKOUT.ORDER.")) {
      orderId = res.id;
    }
    const supplementary = res.supplementary_data;
    if (
      orderId === null &&
      typeof supplementary === "object" &&
      supplementary !== null
    ) {
      const related = (supplementary as Record<string, unknown>)
        .related_ids;
      if (typeof related === "object" && related !== null) {
        const relatedId = (related as Record<string, unknown>).order_id;
        if (typeof relatedId === "string") orderId = relatedId;
      }
    }
    if (orderId === null && typeof res.id === "string") {
      orderId = res.id;
    }
  }

  const denied =
    event.endsWith(".DENIED") ||
    event.endsWith(".REFUNDED") ||
    event.endsWith(".REVERSED");

  return { event, orderId, denied };
}

export type MulticaixaTransaction = {
  id: string;
  amount: string | null;
  status: "pending" | "accepted" | "rejected";
  statusReason: string | null;
};

/** Normaliza o payload de transação do ProxyPay OPG (callback ou GET). */
export function parseMulticaixaTransaction(
  body: unknown,
): MulticaixaTransaction | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id : null;
  if (!id) return null;

  const rawStatus = typeof record.status === "string" ? record.status : null;
  const status =
    rawStatus === "accepted"
      ? "accepted"
      : rawStatus === "rejected"
        ? "rejected"
        : "pending";

  const amount =
    typeof record.amount === "string"
      ? record.amount
      : typeof record.amount === "number"
        ? String(record.amount)
        : null;

  const statusReason =
    record.status_reason === null || record.status_reason === undefined
      ? null
      : String(record.status_reason);

  return { id, amount, status, statusReason };
}

export type StripeCheckoutEventInfo = {
  event: string;
  sessionId: string | null;
  paymentStatus: string | null;
  amountTotal: number | null;
  currency: string | null;
};

/** Extrai os dados da Checkout Session de um evento do webhook Stripe. */
export function parseStripeCheckoutEvent(
  body: unknown,
): StripeCheckoutEventInfo | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const event = typeof record.type === "string" ? record.type : null;
  if (!event) return null;

  const data = record.data;
  if (typeof data !== "object" || data === null) return null;
  const object = (data as Record<string, unknown>).object;
  if (typeof object !== "object" || object === null) return null;
  const session = object as Record<string, unknown>;

  const sessionId = typeof session.id === "string" ? session.id : null;
  if (!sessionId) return null;

  const paymentStatus =
    typeof session.payment_status === "string" ? session.payment_status : null;

  const amountTotal =
    typeof session.amount_total === "number" ? session.amount_total : null;

  const currency =
    typeof session.currency === "string"
      ? session.currency.toLowerCase()
      : null;

  return { event, sessionId, paymentStatus, amountTotal, currency };
}
