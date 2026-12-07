"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Clock3, UserRound } from "lucide-react";
import { dateLabel, timeLabel } from "@/lib/jams/format";
import { cn } from "@/lib/utils";

export type TimelineTone = "latest" | "completed" | "warning" | "error";

export interface TimelineItem {
  id?: string;
  title: string;
  description?: string;
  timestamp: string;
  actor?: string;
  tone?: TimelineTone;
  badge?: string;
}

const toneStyles: Record<
  TimelineTone,
  { dot: string; card: string; badge: string }
> = {
  latest: {
    dot: "bg-brand ring-4 ring-brand/15",
    card: "border-brand/15 bg-[#f7fbfa] shadow-[0_1px_2px_rgba(23,61,52,0.04)]",
    badge: "bg-brand-soft text-brand-deep",
  },
  completed: {
    dot: "bg-[#c9d9d4]",
    card: "border-transparent bg-transparent",
    badge: "bg-[#f1f5f3] text-ink-muted",
  },
  warning: {
    dot: "bg-[#d89a2b] ring-4 ring-[#f7e7bf]/70",
    card: "border-[#f0dfb8] bg-[#fffbf2]",
    badge: "bg-[#fdf0cf] text-[#8a6416]",
  },
  error: {
    dot: "bg-[#cf5c46] ring-4 ring-[#f7d9d2]/70",
    card: "border-[#f1d0c8] bg-[#fdf6f4]",
    badge: "bg-[#fbe4de] text-[#a84330]",
  },
};

export function Timeline({
  items,
  title = "Riwayat status",
  description,
  initialVisible = 4,
  collapsible = true,
  className,
}: {
  items: TimelineItem[];
  title?: string;
  description?: string;
  initialVisible?: number;
  collapsible?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [items],
  );
  const canCollapse = collapsible && sorted.length > initialVisible;
  const visible = canCollapse && !expanded ? sorted.slice(0, initialVisible) : sorted;

  return (
    <section
      className={cn(
        "rounded-xl border border-line bg-white p-3.5",
        className,
      )}
      aria-label={title}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
            <Clock3 className="size-3.5" /> {title}
          </h3>
          {description ? (
            <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full bg-[#f3f7f5] px-2 py-0.5 text-[9px] font-medium text-ink-muted">
          {sorted.length} event
        </span>
      </div>

      {sorted.length ? (
        <ol className="mt-3">
          {visible.map((item, index) => {
            const tone =
              item.tone === "warning" || item.tone === "error"
                ? item.tone
                : index === 0
                  ? "latest"
                  : "completed";
            const styles = toneStyles[tone];
            const isLatest = index === 0;

            return (
              <li
                key={item.id ?? `${item.timestamp}-${item.title}-${index}`}
                className="flex gap-3"
                aria-current={isLatest ? "step" : undefined}
              >
                <span className="relative flex w-4 shrink-0 justify-center">
                  {index < visible.length - 1 ? (
                    <span className="absolute top-3.5 bottom-0 w-px bg-[#e3ebe8]" />
                  ) : null}
                  <span
                    className={cn(
                      "z-10 mt-1.5 size-2.5 rounded-full transition-colors",
                      styles.dot,
                    )}
                  />
                </span>

                <div
                  className={cn(
                    "min-w-0 flex-1",
                    index < visible.length - 1 && "pb-3.5",
                  )}
                >
                  <div
                    className={cn(
                      "rounded-xl border px-3 py-2.5 transition-colors",
                      styles.card,
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <b className="text-[11px] font-semibold text-ink">
                        {item.title}
                      </b>
                      {isLatest ? (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[8px] font-semibold tracking-wide uppercase",
                            styles.badge,
                          )}
                        >
                          Terbaru
                        </span>
                      ) : null}
                      {item.badge ? (
                        <span className="rounded-full bg-[#f1f5f3] px-1.5 py-0.5 text-[8px] font-medium text-ink-muted">
                          {item.badge}
                        </span>
                      ) : null}
                    </div>

                    {item.description ? (
                      <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
                        {item.description}
                      </p>
                    ) : null}

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-[#98a39f]">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-2.5" />
                        {timeLabel(item.timestamp)} WIB
                      </span>
                      <span>{dateLabel(item.timestamp)}</span>
                      {item.actor ? (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <UserRound className="size-2.5 shrink-0" />
                          <span className="truncate">{item.actor}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed border-line px-3 py-4 text-center text-[10px] text-ink-muted">
          Belum ada riwayat status.
        </p>
      )}

      {canCollapse ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-ink-soft transition-colors hover:bg-[#f7faf9]"
        >
          {expanded
            ? "Tampilkan lebih sedikit"
            : `Lihat semua (${sorted.length})`}
          <ChevronDown
            className={cn(
              "size-3 transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
      ) : null}
    </section>
  );
}
