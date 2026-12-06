"use client";

import type { ComponentType, ReactNode } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export const thClass =
  "bg-[#f7f9f9] px-3 py-2.5 text-left text-[10px] font-medium tracking-[0.3px] whitespace-nowrap text-[#96a09d] uppercase first:rounded-l-md last:rounded-r-md";

export function FilterTabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar flex items-center gap-1 overflow-x-auto", className)}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onChange(item.value)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors",
            value === item.value
              ? "bg-forest text-white"
              : "text-ink-muted hover:bg-[#f2f8f6] hover:text-ink",
          )}
        >
          {item.label}
          {typeof item.count === "number" ? (
            <span
              className={cn(
                "rounded-full px-1.5 text-[9px]",
                value === item.value ? "bg-white/20" : "bg-[#f1f4f3] text-ink-muted",
              )}
            >
              {item.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Cari...",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex h-9 min-w-[190px] items-center gap-2 rounded-full border border-line-strong bg-white px-3",
        className,
      )}
    >
      <Search className="size-3.5 shrink-0 text-ink-muted" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-[11px] outline-none placeholder:text-[#a5aeac]"
      />
    </label>
  );
}

export const selectClass =
  "h-9 rounded-full border border-line-strong bg-white px-3 text-[11px] text-ink-soft outline-none transition-colors focus:border-brand";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "teal",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: "teal" | "blue" | "amber" | "grape" | "danger";
  className?: string;
}) {
  const palette = {
    teal: "bg-brand-soft text-brand-deep",
    blue: "bg-info-soft text-info",
    amber: "bg-warn-soft text-[#a87a1c]",
    grape: "bg-grape-soft text-grape",
    danger: "bg-danger-soft text-danger",
  } as const;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-panel bg-white p-3.5 xl:p-4",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full",
          palette[tone],
        )}
      >
        <Icon className="size-4" strokeWidth={1.7} />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-[10px] text-ink-muted">{label}</span>
        <b className="mt-0.5 block text-[18px] leading-tight font-semibold tracking-[-0.5px]">
          {value}
        </b>
        {hint ? (
          <span className="mt-0.5 block text-[9px] text-[#a5aeac]">{hint}</span>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="px-4 py-12 text-center">
      <p className="text-[12px] font-medium text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-[320px] text-[11px] leading-relaxed text-ink-muted">
        {description}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function DataTable({
  head,
  children,
  minWidth = 860,
}: {
  head: string[];
  children: ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full border-collapse text-[12px]"
        style={{ minWidth }}
      >
        <thead>
          <tr>
            {head.map((item) => (
              <th key={item || "actions"} className={thClass}>
                {item}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const tdClass = "border-b border-[#f0f2f2] px-3 py-3 align-middle";
