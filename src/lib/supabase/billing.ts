"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getStripeClient } from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/supabase/actions";

async function getOrigin() {
  const headerList = await headers();
  const host = headerList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function createCheckoutSession(
  workspaceId: string
): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "admin") {
    return { error: "Apenas administradores podem gerenciar o plano." };
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("slug, plan")
    .eq("id", workspaceId)
    .single();

  if (!workspace) {
    return { error: "Workspace não encontrado." };
  }

  if (workspace.plan === "pro") {
    return { error: "Este workspace já está no plano Pro." };
  }

  const { data: existingSubscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  const stripe = getStripeClient();
  const origin = await getOrigin();

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
      customer: existingSubscription?.stripe_customer_id ?? undefined,
      customer_email: existingSubscription?.stripe_customer_id
        ? undefined
        : (user.email ?? undefined),
      client_reference_id: workspaceId,
      subscription_data: {
        metadata: { workspace_id: workspaceId, user_id: user.id },
      },
      metadata: { workspace_id: workspaceId, user_id: user.id },
      success_url: `${origin}/${workspace.slug}/settings?checkout=sucesso`,
      cancel_url: `${origin}/${workspace.slug}/settings?checkout=cancelado`,
    });
  } catch {
    return { error: "Não foi possível iniciar o checkout. Tente novamente." };
  }

  if (!session.url) {
    return { error: "Não foi possível iniciar o checkout. Tente novamente." };
  }

  redirect(session.url);
}

export async function createPortalSession(
  workspaceId: string
): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "admin") {
    return { error: "Apenas administradores podem gerenciar o plano." };
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("id", workspaceId)
    .single();

  if (!workspace) {
    return { error: "Workspace não encontrado." };
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!subscription?.stripe_customer_id) {
    return { error: "Este workspace ainda não tem uma assinatura." };
  }

  const stripe = getStripeClient();
  const origin = await getOrigin();

  let session;
  try {
    session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: `${origin}/${workspace.slug}/settings`,
    });
  } catch {
    return { error: "Não foi possível abrir o portal de assinatura. Tente novamente." };
  }

  redirect(session.url);
}
