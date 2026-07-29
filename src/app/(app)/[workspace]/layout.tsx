import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";

import { Header } from "@/components/app-shell/header";
import { Sidebar } from "@/components/app-shell/sidebar";
import { createClient } from "@/lib/supabase/server";
import type { AuthUser, Workspace } from "@/types/workspace";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { workspace: string };
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, name, plan")
    .eq("slug", params.workspace)
    .maybeSingle();

  if (!workspace) {
    notFound();
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspace.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    redirect("/onboarding");
  }

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspaces(id, slug, name, plan)")
    .eq("user_id", user.id);

  const workspaces: Workspace[] = (memberships ?? [])
    .map((row) => row.workspaces)
    .filter((value): value is Workspace => Boolean(value));

  const authUser: AuthUser = {
    id: user.id,
    name: (user.user_metadata?.name as string | undefined) ?? user.email ?? "",
    email: user.email ?? "",
    role: membership.role,
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar workspaceSlug={params.workspace} workspaces={workspaces} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          workspaceSlug={params.workspace}
          workspaces={workspaces}
          user={authUser}
        />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
