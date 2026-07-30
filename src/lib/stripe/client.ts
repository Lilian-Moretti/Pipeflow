import Stripe from "stripe";

// Lazy: evita quebrar o build quando STRIPE_SECRET_KEY ainda não está
// configurada (mesmo padrão do client do Resend).
let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!);
  }
  return stripeClient;
}
