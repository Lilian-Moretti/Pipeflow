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

const KNOWN_DB_STATUSES: readonly DbSubscriptionStatus[] = [
  "trialing",
  "active",
  "past_due",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "unpaid",
];

// O enum do banco não cobre todo status possível do Stripe (ex.: "paused",
// de assinaturas com cobrança pausada, ou valores futuros que a lib tipa
// como OtherString) — qualquer status desconhecido vira "unpaid", já que
// significa que a assinatura não está gerando receita no momento.
function toDbStatus(status: Stripe.Subscription.Status): DbSubscriptionStatus {
  return (KNOWN_DB_STATUSES as readonly string[]).includes(status)
    ? (status as DbSubscriptionStatus)
    : "unpaid";
}

// Ativa/desativa o plano Pro a partir do estado real da assinatura no
// Stripe. workspace_id e user_id vêm do metadata setado em
// createCheckoutSession() (src/lib/supabase/billing.ts).
async function syncSubscription(subscription: Stripe.Subscription) {
  const { workspace_id: workspaceId, user_id: userId } = subscription.metadata;
  if (!workspaceId) return;

  console.info("[stripe-webhook] sincronizando assinatura", {
    workspaceId,
    userId,
    subscriptionId: subscription.id,
    status: subscription.status,
  });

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

// Registra a falha de cobrança sem tirar o acesso Pro imediatamente — dá
// tempo do cliente atualizar o cartão antes do Stripe cancelar a assinatura
// de fato (o que dispara customer.subscription.deleted, aí sim rebaixando
// pra Free).
async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionDetails = invoice.parent?.subscription_details;
  const workspaceId = subscriptionDetails?.metadata?.workspace_id;
  const userId = subscriptionDetails?.metadata?.user_id;
  if (!workspaceId) return;

  console.warn("[stripe-webhook] falha no pagamento da assinatura", {
    workspaceId,
    userId,
    invoiceId: invoice.id,
  });

  const admin = createAdminClient();
  await admin
    .from("subscriptions")
    .update({ status: "past_due", updated_at: new Date().toISOString() })
    .eq("workspace_id", workspaceId);
}

export async function POST(request: NextRequest) {
  // Body precisa ser lido como texto puro (não JSON) — a verificação de
  // assinatura do Stripe é feita sobre os bytes exatos recebidos.
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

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

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await syncSubscription(subscription);
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      await handlePaymentFailed(invoice);
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
