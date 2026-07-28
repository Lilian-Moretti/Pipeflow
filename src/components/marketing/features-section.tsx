import {
  BarChart3,
  Building2,
  Clock,
  Kanban,
  UserPlus,
  Users,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: Kanban,
    title: "Pipeline Kanban",
    description:
      "Arraste negócios entre as etapas do funil — Novo Lead até Fechado Ganho — e visualize o andamento de cada venda.",
  },
  {
    icon: Users,
    title: "Gestão de Leads e Contatos",
    description:
      "Cadastro completo de leads com nome, e-mail, telefone, empresa e cargo, com busca e filtros por status.",
  },
  {
    icon: Clock,
    title: "Timeline de Atividades",
    description:
      "Ligações, e-mails, reuniões e notas registrados em uma linha do tempo cronológica em cada lead.",
  },
  {
    icon: BarChart3,
    title: "Dashboard de Métricas",
    description:
      "Total de leads, negócios abertos, valor do pipeline e taxa de conversão em cards e gráfico de funil.",
  },
  {
    icon: Building2,
    title: "Multi-empresa",
    description:
      "Cada workspace isola os dados de uma empresa ou time, com troca rápida entre workspaces.",
  },
  {
    icon: UserPlus,
    title: "Colaboração em equipe",
    description:
      "Convide colaboradores por e-mail e defina papéis de Admin ou Membro para cada um.",
  },
];

export function FeaturesSection() {
  return (
    <section id="funcionalidades" className="container py-20 md:py-28">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
          Tudo que o seu time de vendas precisa
        </h2>
        <p className="text-muted-foreground md:text-lg">
          Sem excesso de configuração — só o que importa para vender mais.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader className="gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <feature.icon className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
