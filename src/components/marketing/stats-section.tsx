const stats = [
  { value: "+47%", label: "taxa de conversão" },
  { value: "3.2x", label: "leads qualificados" },
  { value: "-62%", label: "ciclo de venda" },
  { value: "1200+", label: "times usando o PipeFlow" },
];

export function StatsSection() {
  return (
    <section className="border-y border-border-subtle bg-secondary/40 py-12">
      <div className="container grid grid-cols-2 gap-8 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center gap-1 text-center">
            <p className="font-display text-3xl font-extrabold tracking-tight text-primary md:text-4xl">
              {stat.value}
            </p>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
