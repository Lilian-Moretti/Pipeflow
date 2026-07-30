import { notFound } from "next/navigation";

import { LeadsManager } from "@/components/leads/leads-manager";
import { createClient } from "@/lib/supabase/server";
import { canAddLead } from "@/lib/limits";
import { getWorkspaceMembers } from "@/lib/supabase/members";
import { getLeads } from "@/lib/supabase/leads";
import type { LeadStatus } from "@/types/lead";

export default async function LeadsPage({
  params,
  searchParams,
}: {
  params: { workspace: string };
  searchParams: { q?: string; status?: string; owner?: string };
}) {
  const supabase = await createClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug")
    .eq("slug", params.workspace)
    .maybeSingle();

  if (!workspace) notFound();

  const [leads, members, leadLimit] = await Promise.all([
    getLeads(workspace.id, {
      search: searchParams.q,
      status: (searchParams.status as LeadStatus | "todos" | undefined) ?? "todos",
      ownerId: searchParams.owner ?? "todos",
    }),
    getWorkspaceMembers(workspace.id),
    canAddLead(supabase, workspace.id),
  ]);

  return (
    <LeadsManager
      workspaceSlug={workspace.slug}
      workspaceId={workspace.id}
      leads={leads}
      members={members}
      leadLimit={leadLimit}
      filters={{
        q: searchParams.q ?? "",
        status: searchParams.status ?? "todos",
        owner: searchParams.owner ?? "todos",
      }}
    />
  );
}
