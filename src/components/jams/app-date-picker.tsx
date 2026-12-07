"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { dateLabel, jakartaDateKey } from "@/lib/jams/format";
import { cn } from "@/lib/utils";

const weekdays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

function makeDateKey(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function monthFromValue(value: string) {
  const { year, month } = parseDateKey(value);
  return { year, month };
}

function displayDate(value: string) {
  return dateLabel(`${value}T12:00:00+07:00`);
}

function fullDateLabel(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T12:00:00+07:00`));
}

export function AppDatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  min,
  max,
  today: todayProp,
  disabled = false,
  clearable = true,
  id,
  name,
  className,
  triggerClassName,
  "aria-label": ariaLabel,
  invalid = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  today?: string;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
  name?: string;
  className?: string;
  triggerClassName?: string;
  "aria-label"?: string;
  invalid?: boolean;
}) {
  const todayKey = todayProp ?? jakartaDateKey(new Date());
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() =>
    monthFromValue(value || todayKey),
  );

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(Date.UTC(view.year, view.month - 1, 15, 5)));

  const firstWeekday = new Date(
    Date.UTC(view.year, view.month - 1, 1, 5),
  ).getUTCDay();
  const leadingBlanks = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(
    Date.UTC(view.year, view.month, 0, 5),
  ).getUTCDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  function moveMonth(delta: number) {
    setView((current) => {
      const next = new Date(
        Date.UTC(current.year, current.month - 1 + delta, 15, 5),
      );
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
    });
  }

  function handleOpenChange(next: boolean) {
    if (next) setView(monthFromValue(value || todayKey));
    setOpen(next);
  }

  function selectDate(dateKey: string) {
    if ((min && dateKey < min) || (max && dateKey > max)) return;
    onChange(dateKey);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <div className={cn("relative", className)}>
        <PopoverTrigger
          render={
            <button
              type="button"
              id={id}
              aria-label={ariaLabel}
              data-invalid={invalid || undefined}
              disabled={disabled}
              className={cn(
                "flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-white px-3 text-left text-[12px] text-ink transition-colors outline-none hover:border-[#cbd9d4] focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15",
                invalid && "border-danger",
                value && clearable ? "pr-9" : "pr-3",
                triggerClassName,
              )}
            />
          }
        >
          <CalendarDays className="size-3.5 shrink-0 text-ink-muted" />
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              !value && "text-[#a5aeac]",
            )}
          >
            {value ? displayDate(value) : placeholder}
          </span>
          {value && clearable ? null : (
            <ChevronDown className="size-3.5 shrink-0 text-ink-muted" />
          )}
        </PopoverTrigger>

        {value && clearable ? (
          <button
            type="button"
            aria-label="Hapus tanggal"
            disabled={disabled}
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="absolute top-1/2 right-2 grid size-5 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-[#eef4f1] hover:text-ink disabled:opacity-50"
          >
            <X className="size-3" />
          </button>
        ) : null}

        {name ? <input type="hidden" name={name} value={value} /> : null}
      </div>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[300px] max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-white p-3 shadow-[0_18px_50px_-18px_rgba(18,53,45,0.35)] ring-0"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={() => moveMonth(-1)}
            className="grid size-7 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-[#f1f7f5] hover:text-ink"
          >
            <ChevronLeft className="size-4" />
          </button>
          <b className="text-[12px] font-semibold capitalize text-ink">
            {monthLabel}
          </b>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={() => moveMonth(1)}
            className="grid size-7 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-[#f1f7f5] hover:text-ink"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1">
          {weekdays.map((day) => (
            <span
              key={day}
              className="grid h-7 place-items-center text-[9px] font-medium text-[#a5aeac]"
            >
              {day}
            </span>
          ))}
          {cells.map((day, index) => {
            if (day === null) {
              return <span key={`blank-${index}`} className="h-8" />;
            }

            const dateKey = makeDateKey(view.year, view.month, day);
            const isSelected = dateKey === value;
            const isToday = dateKey === todayKey;
            const isDisabled =
              (min ? dateKey < min : false) || (max ? dateKey > max : false);

            return (
              <button
                key={dateKey}
                type="button"
                aria-label={fullDateLabel(dateKey)}
                aria-pressed={isSelected}
                disabled={isDisabled}
                onClick={() => selectDate(dateKey)}
                className={cn(
                  "grid h-8 place-items-center rounded-lg text-[11px] font-medium transition-colors",
                  isSelected
                    ? "bg-brand text-white shadow-[0_2px_6px_rgba(31,107,90,0.22)]"
                    : "text-ink-soft hover:bg-[#f1f7f5] hover:text-ink",
                  isToday && !isSelected && "ring-1 ring-brand/30",
                  isDisabled &&
                    "cursor-not-allowed text-[#c6cfcc] line-through hover:bg-transparent",
                )}
              >
                {day}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
          <button
            type="button"
            onClick={() => selectDate(todayKey)}
            className="rounded-lg px-2 py-1 text-[10px] font-semibold text-brand-deep transition-colors hover:bg-brand-soft"
          >
            Hari ini
          </button>
          {clearable ? (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="rounded-lg px-2 py-1 text-[10px] font-medium text-ink-muted transition-colors hover:bg-[#f3f6f5] hover:text-ink"
            >
              Hapus
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
