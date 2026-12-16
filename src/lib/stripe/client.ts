import Stripe from "stripe";

let cached: Stripe | null = null;

/**
 * Cliente partilhado do Stripe (API key do servidor).
 * Criado de forma lazy para não depender das env vars em build-time.
 * Apenas importado de Server Actions / Route Handlers.
 */
export function getStripeClient(): Stripe {
  if (!cached) {
    cached = new Stripe(process.env.STRIPE_SECRET_KEY!);
  }
  return cached;
}
