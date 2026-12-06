"use client";

import { useId, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordField({
  name = "password",
  label = "Password",
  autoComplete = "current-password",
  error,
  disabled,
}: {
  name?: string;
  label?: string;
  autoComplete?: string;
  error?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <Label
        htmlFor={id}
        className="mb-1.5 text-[11px] font-semibold text-ink-soft"
      >
        {label}
      </Label>
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#9aa5a2]" />
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="Masukkan password"
          className="h-11 rounded-xl border-line-strong bg-[#fbfcfc] pr-11 pl-10 text-[13px] shadow-none placeholder:text-[#a5aeac] focus-visible:border-brand focus-visible:ring-brand/20 md:text-[13px]"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          disabled={disabled}
          className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-[#f2f8f6] hover:text-ink disabled:pointer-events-none disabled:opacity-50"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[11px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
