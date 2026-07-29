import { Percent, TrendingUp, Users, Wallet } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { DashboardMetrics } from "@/lib/dashboard-metrics";

export function MetricCards({ metrics }: { metrics: DashboardMetrics }) {
  const cards = [
    {
      label: "Total de Leads",
      value: metrics.totalLeads.toLocaleString("pt-BR"),
      icon: Users,
    },
    {
      label: "Negócios Abertos",
      value: metrics.openDeals.toLocaleString("pt-BR"),
      icon: TrendingUp,
    },
    {
      label: "Valor do Pipeline",
      value: formatCurrency(metrics.pipelineValue),
      icon: Wallet,
    },
    {
      label: "Taxa de Conversão",
      value: `${metrics.conversionRate.toFixed(0)}%`,
      icon: Percent,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.label}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl font-bold tracking-tight">
              {card.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
