import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CtaSection() {
  return (
    <section className="container py-20 md:py-28">
      <div className="flex flex-col items-center gap-6 rounded-2xl border border-border-subtle bg-secondary/40 px-6 py-16 text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
          Organize seu funil de vendas hoje mesmo
        </h2>
        <p className="max-w-xl text-muted-foreground md:text-lg">
          Crie seu workspace gratuito em menos de dois minutos, sem cartão de
          crédito.
        </p>
        <Button size="lg" asChild>
          <Link href="/cadastro">
            Começar grátis
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}
