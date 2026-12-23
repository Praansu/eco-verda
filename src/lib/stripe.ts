import Stripe from "stripe";

/**
 * Payments are enabled only when STRIPE_SECRET_KEY is set.
 * Without a key the app runs in demo mode: orders are saved as pending
 * and no payment is processed.
 */
export const paymentsEnabled = Boolean(process.env.STRIPE_SECRET_KEY);

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-03-31-basilisk" as any,
    });
  }
  return client;
}
