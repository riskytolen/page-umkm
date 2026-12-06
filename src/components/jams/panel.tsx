import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section className={cn("rounded-panel bg-white p-[18px] xl:p-[22px]", className)} {...props}>
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.25px]">{title}</h2>
        {description ? (
          <p className="mt-1 text-[11px] text-ink-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className="mt-[22px] mb-[16px] flex flex-wrap items-center justify-between gap-3 sm:mt-[26px] sm:mb-[18px]">
      <div className="min-w-0">
        {eyebrow}
        <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.9px] sm:text-[25px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-xs text-ink-muted">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-3 pt-4 pb-2 text-[10px] font-semibold tracking-[1.2px] text-[#a1a9a8] uppercase">
      {children}
    </div>
  );
}
