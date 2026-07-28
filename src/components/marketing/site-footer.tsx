import { Logo } from "@/components/shared/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle py-8">
      <div className="container flex flex-col items-center justify-between gap-4 sm:flex-row">
        <Logo size="sm" />
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} PipeFlow CRM. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
