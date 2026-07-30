import { notFound, redirect } from "next/navigation";

import { PlanComparison } from "@/components/settings/plan-comparison";
import { PlanSettings } from "@/components/settings/plan-settings";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { createClient } from "@/lib/supabase/server";

export default async function BillingSettingsPage({
  params,
}: {
  params: { workspace: string };
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, plan")
    .eq("slug", params.workspace)
    .maybeSingle();

  if (!workspace) notFound();

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspace.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) notFound();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", workspace.id)
    .maybeSingle();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground">
          Colaboradores, plano e dados do workspace.
        </p>
      </div>

      <SettingsTabs workspaceSlug={workspace.slug} />

      <PlanSettings
        workspaceId={workspace.id}
        plan={workspace.plan}
        currentUserRole={membership.role}
        hasStripeCustomer={Boolean(subscription?.stripe_customer_id)}
      />

      <PlanComparison />
    </div>
  );
}
