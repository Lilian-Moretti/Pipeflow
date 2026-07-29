import { notFound } from "next/navigation";

import { MetricCards } from "@/components/dashboard/metric-cards";
import { SalesFunnelChart } from "@/components/dashboard/sales-funnel-chart";
import { UpcomingDealsTable } from "@/components/dashboard/upcoming-deals-table";
import {
  computeDashboardMetrics,
  computeFunnelData,
  getUpcomingDeals,
} from "@/lib/dashboard-metrics";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/supabase/members";
import { getDeals } from "@/lib/supabase/deals";
import { getLeads } from "@/lib/supabase/leads";

export default async function DashboardPage({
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

  const [leads, deals, members] = await Promise.all([
    getLeads(workspace.id),
    getDeals(workspace.id),
    getWorkspaceMembers(workspace.id),
  ]);

  const leadsById = new Map(leads.map((lead) => [lead.id, lead]));
  const membersById = new Map(members.map((member) => [member.id, member]));

  const metrics = computeDashboardMetrics(leads, deals);
  const funnelData = computeFunnelData(deals);
  const upcomingDeals = getUpcomingDeals(deals);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Dashboard
        </h1>
        <p className="text-muted-foreground">
          Visão geral de vendas do workspace.
        </p>
      </div>

      <MetricCards metrics={metrics} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SalesFunnelChart data={funnelData} />
        <UpcomingDealsTable
          deals={upcomingDeals}
          leadsById={leadsById}
          membersById={membersById}
        />
      </div>
    </div>
  );
}
