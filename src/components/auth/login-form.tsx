"use client";

import { useActionState } from "react";
import { CircleAlert, LoaderCircle, LogIn, Mail } from "lucide-react";
import { signIn, type LoginState } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField } from "./password-field";

const initialState: LoginState = {};

export function LoginForm({
  next,
  initialError,
}: {
  next: string;
  initialError?: string | null;
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    signIn,
    initialState,
  );

  const error = state.error ?? initialError ?? null;
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#f3d3cb] bg-[#fdf0ed] px-3 py-2.5 text-[11px] leading-relaxed text-[#8f3b2b]"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div>
        <Label
          htmlFor="email"
          className="mb-1.5 text-[11px] font-semibold text-ink-soft"
        >
          Email
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#9aa5a2]" />
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            disabled={pending}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
            placeholder="nama@jams.id"
            className="h-11 rounded-xl border-line-strong bg-[#fbfcfc] pl-10 text-[13px] shadow-none placeholder:text-[#a5aeac] focus-visible:border-brand focus-visible:ring-brand/20 md:text-[13px]"
          />
        </div>
        {emailError ? (
          <p id="email-error" className="mt-1.5 text-[11px] text-danger">
            {emailError}
          </p>
        ) : null}
      </div>

      <PasswordField error={passwordError} disabled={pending} />

      <button
        type="submit"
        disabled={pending}
        className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#173b34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-70"
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <LogIn className="size-4" />
        )}
        {pending ? "Memeriksa akses..." : "Masuk ke dashboard"}
      </button>

      <p className="text-center text-[10px] leading-relaxed text-ink-faint">
        Pendaftaran publik dinonaktifkan. Akun admin dibuat oleh Super Admin.
      </p>
    </form>
  );
}
