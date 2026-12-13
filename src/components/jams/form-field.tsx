"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldClass } from "./form-styles";

export function generateTemporaryPassword() {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes, (value) => alphabet[value % alphabet.length])
    .join("");

  // Pastikan selalu memenuhi aturan huruf dan angka.
  return `${body.slice(0, 10)}7A`;
}

export function FormField({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <span className="field-label">
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </span>
      {children}
      {error ? (
        <p className="mt-1 text-[10px] leading-snug text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[10px] leading-snug text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function PasswordField({
  value,
  onChange,
  placeholder = "Minimal 8 karakter",
  autoComplete = "new-password",
  disabled,
  required,
  name,
  id,
  onGenerate,
  hint,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  onGenerate?: () => void;
  hint?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(fieldClass, "pr-20 font-mono tracking-[0.4px]")}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
        />
        <div className="absolute top-1/2 right-1 flex -translate-y-1/2 items-center">
          {onGenerate ? (
            <button
              type="button"
              onClick={onGenerate}
              disabled={disabled}
              aria-label="Buat password otomatis"
              className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-[#f1f6f4] hover:text-ink disabled:opacity-50"
            >
              <RefreshCw className="size-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            disabled={disabled}
            aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
            className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-[#f1f6f4] hover:text-ink disabled:opacity-50"
          >
            {visible ? (
              <EyeOff className="size-3.5" />
            ) : (
              <Eye className="size-3.5" />
            )}
          </button>
        </div>
      </div>
      {hint ? (
        <p className="mt-1 text-[10px] leading-snug text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormSection({
  title,
  description,
  icon: Icon,
  children,
  className,
  tone = "brand",
}: {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
  className?: string;
  tone?: "brand" | "amber" | "blue";
}) {
  const tones = {
    brand: "bg-brand-soft text-brand-deep",
    amber: "bg-warn-soft text-[#a87a1c]",
    blue: "bg-info-soft text-info",
  } as const;

  return (
    <section
      className={cn(
        "rounded-xl border border-line bg-white p-3.5",
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        {Icon ? (
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg",
              tones[tone],
            )}
          >
            <Icon className="size-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="text-[11px] font-semibold text-ink">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}
