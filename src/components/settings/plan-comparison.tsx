import { Check, Minus } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const rows = [
  { label: "Preço", free: "R$ 0", pro: "R$ 49/mês" },
  { label: "Colaboradores", free: "Até 2", pro: "Ilimitados" },
  { label: "Leads", free: "Até 50", pro: "Ilimitados" },
  { label: "Pipeline Kanban", free: true, pro: true },
  { label: "Dashboard de métricas", free: true, pro: true },
  { label: "Suporte prioritário", free: false, pro: true },
];

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return <span>{value}</span>;
  return value ? (
    <Check className="h-4 w-4 text-primary" />
  ) : (
    <Minus className="h-4 w-4 text-muted-foreground" />
  );
}

export function PlanComparison() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Free vs Pro</CardTitle>
        <CardDescription>Compare os limites e recursos de cada plano.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead></TableHead>
                <TableHead>Free</TableHead>
                <TableHead>Pro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.label}>
                  <TableCell className="font-medium">{row.label}</TableCell>
                  <TableCell>
                    <Cell value={row.free} />
                  </TableCell>
                  <TableCell>
                    <Cell value={row.pro} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
