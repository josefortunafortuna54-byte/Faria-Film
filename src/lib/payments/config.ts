import type { OnlineProvider } from "./rules";

/** true quando existem credenciais PayPal configuradas (server-side). */
export function isPaypalConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET,
  );
}

/** true quando existem credenciais ProxyPay (Multicaixa OPG) configuradas. */
export function isMulticaixaConfigured(): boolean {
  return Boolean(process.env.MULTICAIXA_TOKEN && process.env.MULTICAIXA_POS_ID);
}

/** true quando existe chave secreta Stripe configurada (server-side). */
export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function isProviderConfigured(provider: OnlineProvider): boolean {
  if (provider === "paypal") return isPaypalConfigured();
  if (provider === "stripe") return isStripeConfigured();
  return isMulticaixaConfigured();
}

/** URL base do site para callbacks (webhooks). */
export function siteBaseUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export function multicaixaCallbackUrl(): string {
  return `${siteBaseUrl()}/api/multicaixa/callback`;
}
