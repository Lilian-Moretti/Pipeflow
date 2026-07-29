import { pipelineStageLabels, pipelineStageOrder } from "@/components/kanban/pipeline-stage";
import type { Deal, DealStage } from "@/types/deal";
import type { Lead } from "@/types/lead";

const CLOSED_STAGES: DealStage[] = ["fechado_ganho", "fechado_perdido"];

export interface DashboardMetrics {
  totalLeads: number;
  openDeals: number;
  pipelineValue: number;
  conversionRate: number;
}

export function computeDashboardMetrics(
  leads: Lead[],
  deals: Deal[],
): DashboardMetrics {
  const openDealsList = deals.filter((deal) => !CLOSED_STAGES.includes(deal.stage));
  const wonDeals = deals.filter((deal) => deal.stage === "fechado_ganho").length;
  const closedDeals = deals.filter((deal) => CLOSED_STAGES.includes(deal.stage)).length;

  return {
    totalLeads: leads.length,
    openDeals: openDealsList.length,
    pipelineValue: openDealsList.reduce((sum, deal) => sum + deal.value, 0),
    conversionRate: closedDeals === 0 ? 0 : (wonDeals / closedDeals) * 100,
  };
}

export interface FunnelStageData {
  stage: DealStage;
  label: string;
  count: number;
}

export function computeFunnelData(deals: Deal[]): FunnelStageData[] {
  return pipelineStageOrder.map((stage) => ({
    stage,
    label: pipelineStageLabels[stage],
    count: deals.filter((deal) => deal.stage === stage).length,
  }));
}

export function getUpcomingDeals(deals: Deal[], limit = 5): Deal[] {
  return deals
    .filter((deal) => !CLOSED_STAGES.includes(deal.stage) && deal.dueDate)
    .slice()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, limit);
}
