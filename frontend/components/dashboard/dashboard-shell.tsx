import { cn } from "@/lib/utils";

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DashboardShell({
  title,
  subtitle,
  actions,
  children,
  className,
}: Readonly<DashboardShellProps>) {
  return (
    <section className={cn("mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8", className)}>
      <header className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-card/80 p-6 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary/70">Care workspace</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
            {subtitle ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </header>
      {children}
    </section>
  );
}
