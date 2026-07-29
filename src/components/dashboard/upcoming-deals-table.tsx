import { pipelineStageClasses, pipelineStageLabels } from "@/components/kanban/pipeline-stage";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCurrency } from "@/lib/utils";
import type { WorkspaceMember } from "@/types/workspace";
import type { Deal } from "@/types/deal";
import type { Lead } from "@/types/lead";

function formatDueDate(dueDate: string) {
  return new Date(`${dueDate}T00:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

export function UpcomingDealsTable({
  deals,
  leadsById,
  membersById,
}: {
  deals: Deal[];
  leadsById: Map<string, Lead>;
  membersById: Map<string, WorkspaceMember>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Negócios com prazo próximo</CardTitle>
      </CardHeader>
      <CardContent>
        {deals.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum negócio aberto no momento.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Negócio</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Prazo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deals.map((deal) => (
                <TableRow key={deal.id}>
                  <TableCell className="font-medium">{deal.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {leadsById.get(deal.leadId)?.company ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {membersById.get(deal.ownerId)?.name ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("border-transparent", pipelineStageClasses[deal.stage].bgSoft, pipelineStageClasses[deal.stage].text)}
                    >
                      {pipelineStageLabels[deal.stage]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(deal.value)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatDueDate(deal.dueDate)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
