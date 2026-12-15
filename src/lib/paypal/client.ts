import { Client, Environment } from "@paypal/paypal-server-sdk";

let cached: Client | null = null;

/**
 * Cliente partilhado do PayPal Server SDK (OAuth2 automático).
 * Criado de forma lazy para não depender das env vars em build-time.
 * Apenas importado de Server Actions / Route Handlers.
 */
export function getPaypalClient(): Client {
  if (!cached) {
    cached = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!,
        oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET!,
      },
      environment:
        process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT === "production"
          ? Environment.Production
          : Environment.Sandbox,
    });
  }
  return cached;
}
