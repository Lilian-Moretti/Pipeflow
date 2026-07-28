import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="container flex flex-col items-center gap-6 py-20 text-center md:py-28">
      <h1 className="animate-fade-slide-up font-display text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
        Feche mais negócios sem perder{" "}
        <span className="text-primary">o controle do funil</span>
      </h1>
      <p
        className="animate-fade-slide-up max-w-2xl text-balance text-lg text-muted-foreground md:text-xl"
        style={{ animationDelay: "0.1s" }}
      >
        O PipeFlow CRM organiza leads, negócios e atividades da sua equipe de
        vendas em um pipeline visual simples — sem a complexidade de um CRM
        enterprise.
      </p>
      <div
        className="animate-fade-slide-up flex flex-col gap-3 sm:flex-row"
        style={{ animationDelay: "0.2s" }}
      >
        <Button size="lg" asChild>
          <Link href="/cadastro">
            Começar grátis
            <ArrowRight />
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <a href="#planos">Ver planos</a>
        </Button>
      </div>
    </section>
  );
}
