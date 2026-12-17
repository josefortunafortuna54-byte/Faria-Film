import type Stripe from "stripe";
import type { Locale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { siteBaseUrl } from "@/lib/payments/config";
import { stripeMinorUnits } from "@/lib/payments/rules";
import { getStripeClient } from "./client";

/** Cria uma Checkout Session do Stripe (modo pagamento) e devolve id + URL. */
export async function createStripeCheckoutSession(input: {
  amount: number;
  currency: string;
  description: string;
  locale: Locale;
  planId: string;
}): Promise<{ id: string; url: string }> {
  const checkoutPath = localePath(input.locale, `/premium/checkout/${input.planId}`);
  const baseUrl = siteBaseUrl();

  const session = await getStripeClient().checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: input.currency.toLowerCase(),
          product_data: {
            name: input.description.slice(0, 120),
            // Managed Payments exige um tax code elegível (digital/streaming).
            tax_code: "txcd_10402200",
          },
          unit_amount: stripeMinorUnits(input.amount),
        },
        quantity: 1,
      },
    ],
    success_url: `${baseUrl}${checkoutPath}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}${checkoutPath}`,
  });

  if (!session.id || !session.url) {
    throw new Error("Stripe checkout session creation failed: missing id/url");
  }
  return { id: session.id, url: session.url };
}

/** Re-fetch de uma sessão com as nossas credenciais (fonte de verdade). */
export async function retrieveStripeCheckoutSession(
  sessionId: string,
): Promise<Stripe.Checkout.Session | null> {
  try {
    return await getStripeClient().checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }
}
