import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";

import { getStripeClient } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/supabase";
import type { WorkspacePlan } from "@/types/workspace";

type DbSubscriptionStatus = Database["public"]["Enums"]["subscription_status"];

function planForStatus(status: Stripe.Subscription.Status): WorkspacePlan {
  return status === "active" || status === "trialing" ? "pro" : "free";
}

// O enum do banco não tem "paused" (assinatura com cobrança pausada no
// Stripe) — trata como "unpaid", já que não está gerando receita.
function toDbStatus(status: Stripe.Subscription.Status): DbSubscriptionStatus {
  return status === "paused" ? "unpaid" : status;
}

async function syncSubscription(subscription: Stripe.Subscription) {
  const workspaceId = subscription.metadata.workspace_id;
  if (!workspaceId) return;

  const admin = createAdminClient();
  const currentPeriodEnd = subscription.items.data[0]?.current_period_end;

  await admin.from("subscriptions").upsert(
    {
      workspace_id: workspaceId,
      stripe_customer_id: subscription.customer as string,
      stripe_subscription_id: subscription.id,
      status: toDbStatus(subscription.status),
      current_period_end: currentPeriodEnd
        ? new Date(currentPeriodEnd * 1000).toISOString()
        : null,
      cancel_at_period_end: subscription.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id" }
  );

  await admin
    .from("workspaces")
    .update({ plan: planForStatus(subscription.status) })
    .eq("id", workspaceId);
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const body = await request.text();

  if (!signature) {
    return NextResponse.json({ error: "Assinatura ausente." }, { status: 400 });
  }

  const stripe = getStripeClient();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription" && session.subscription) {
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        );
        await syncSubscription(subscription);
      }
      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await syncSubscription(subscription);
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
