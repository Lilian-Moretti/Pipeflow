import { notFound, redirect } from "next/navigation";

import { MembersSettings } from "@/components/settings/members-settings";
import { PlanSettings } from "@/components/settings/plan-settings";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/supabase/members";
import { getPendingInvites } from "@/lib/supabase/invites";

export default async function SettingsPage({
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
    .select("id, slug, name, plan")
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

  const [members, invites] = await Promise.all([
    getWorkspaceMembers(workspace.id),
    membership.role === "admin"
      ? getPendingInvites(workspace.id)
      : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground">
          Colaboradores, plano e dados do workspace.
        </p>
      </div>

      <PlanSettings
        workspaceId={workspace.id}
        plan={workspace.plan}
        currentUserRole={membership.role}
      />

      <MembersSettings
        workspaceId={workspace.id}
        workspacePlan={workspace.plan}
        currentUserId={user.id}
        currentUserRole={membership.role}
        members={members}
        invites={invites}
      />
    </div>
  );
}
