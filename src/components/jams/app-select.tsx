"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface AppSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

const sizeClasses = {
  xs: "h-7 rounded-lg px-2 text-[10px]",
  sm: "h-8 rounded-full px-3 text-[11px]",
  md: "h-9 rounded-lg px-3 text-[12px]",
} as const;

export function AppSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih opsi",
  size = "md",
  disabled = false,
  id,
  name,
  className,
  contentClassName,
  "aria-label": ariaLabel,
  invalid = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: AppSelectOption[];
  placeholder?: string;
  size?: keyof typeof sizeClasses;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  contentClassName?: string;
  "aria-label"?: string;
  invalid?: boolean;
}) {
  const items = useMemo(
    () => options.map((option) => ({ label: option.label, value: option.value })),
    [options],
  );

  return (
    <Select
      value={value === "" ? null : value}
      onValueChange={(next) => onChange(next ?? "")}
      items={items}
      name={name}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex w-full items-center justify-between gap-2 border-input bg-white text-left font-normal whitespace-nowrap text-ink shadow-none transition-colors outline-none select-none hover:border-[#cbd9d4] focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60 data-[popup-open]:border-brand data-[popup-open]:ring-2 data-[popup-open]:ring-brand/15 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15",
          sizeClasses[size],
          invalid && "border-danger",
          className,
        )}
      >
        <SelectValue
          placeholder={
            <span className="truncate text-[#a5aeac]">{placeholder}</span>
          }
          className="min-w-0 flex-1 truncate"
        />
      </SelectTrigger>

      <SelectContent
        side="bottom"
        align="start"
        sideOffset={6}
        alignItemWithTrigger={false}
        className={cn(
          "max-h-[280px] min-w-[220px] max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-white p-1.5 text-ink shadow-[0_16px_48px_-18px_rgba(18,53,45,0.35)] ring-0",
          contentClassName,
        )}
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className="group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-ink outline-none select-none data-[highlighted]:bg-[#f1f7f5] data-[selected]:font-semibold data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate">{option.label}</span>
              {option.description ? (
                <span className="mt-0.5 truncate text-[10px] font-normal text-ink-muted">
                  {option.description}
                </span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
