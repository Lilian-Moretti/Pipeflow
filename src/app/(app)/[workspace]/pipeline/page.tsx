import { notFound } from "next/navigation";

import { PipelineBoard } from "@/components/kanban/pipeline-board";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/supabase/members";
import { getDeals } from "@/lib/supabase/deals";
import { getLeads } from "@/lib/supabase/leads";

export default async function PipelinePage({
  params,
}: {
  params: { workspace: string };
}) {
  const supabase = await createClient();

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug")
    .eq("slug", params.workspace)
    .maybeSingle();

  if (!workspace) notFound();

  const [deals, leads, members] = await Promise.all([
    getDeals(workspace.id),
    getLeads(workspace.id),
    getWorkspaceMembers(workspace.id),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Pipeline
        </h1>
        <p className="text-muted-foreground">
          Kanban de negócios por etapa de venda. Arraste os cards entre as
          colunas para atualizar a etapa.
        </p>
      </div>
      <PipelineBoard
        workspaceId={workspace.id}
        initialDeals={deals}
        leads={leads}
        members={members}
      />
    </div>
  );
}
