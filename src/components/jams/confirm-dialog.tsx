"use client";

import { useState, type ReactNode } from "react";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { ActionButton } from "./buttons";
import { AppDialog } from "./app-dialog";
import { FormField } from "./form-field";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  tone = "danger",
  pending = false,
  requiredText,
  children,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  pending?: boolean;
  requiredText?: string;
  children?: ReactNode;
  onConfirm: () => void;
}) {
  const [confirmation, setConfirmation] = useState("");
  const matches =
    !requiredText ||
    confirmation.trim().toLowerCase() === requiredText.trim().toLowerCase();

  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setConfirmation("");
        onOpenChange(next);
      }}
      title={title}
      description={description}
      icon={ShieldAlert}
      iconTone={tone === "danger" ? "danger" : "brand"}
      size="sm"
      contentClassName="z-[70]"
      overlayClassName="z-[60]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!matches || pending) return;
        onConfirm();
      }}
      footer={
        <>
          <ActionButton
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </ActionButton>
          <ActionButton
            type="submit"
            variant={tone === "danger" ? "danger" : "primary"}
            disabled={!matches || pending}
          >
            {pending ? <LoaderCircle className="animate-spin" /> : null}
            {pending ? "Memproses..." : confirmLabel}
          </ActionButton>
        </>
      }
    >
      {children ? (
        <div className="rounded-xl border border-[#f3ddd7] bg-[#fff8f5] p-3.5 text-[11px] leading-relaxed text-[#8b4a3b]">
          {children}
        </div>
      ) : null}
      {requiredText ? (
        <FormField
          label={`Ketik “${requiredText}” untuk melanjutkan`}
          hint="Tindakan ini tidak dapat dibatalkan."
          className="mt-3"
        >
          <input
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-danger focus:ring-2 focus:ring-danger/15"
            placeholder={requiredText}
            autoComplete="off"
            autoFocus
          />
        </FormField>
      ) : null}
    </AppDialog>
  );
}
