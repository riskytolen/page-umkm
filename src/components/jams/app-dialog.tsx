"use client";

import type { FormEvent, ReactElement, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "sm:max-w-[460px]",
  md: "sm:max-w-[560px]",
  lg: "sm:max-w-[680px]",
  xl: "sm:max-w-[820px]",
} as const;

export function AppDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  icon: Icon,
  iconTone = "brand",
  size = "md",
  children,
  footer,
  onSubmit,
  hideHeader = false,
  bodyClassName,
  footerClassName,
  contentClassName,
  overlayClassName,
  className,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactElement;
  title: string;
  description?: string;
  icon?: LucideIcon;
  iconTone?: "brand" | "amber" | "danger";
  size?: keyof typeof sizeClasses;
  children: ReactNode;
  footer?: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  hideHeader?: boolean;
  bodyClassName?: string;
  footerClassName?: string;
  contentClassName?: string;
  overlayClassName?: string;
  className?: string;
}) {
  const body = (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4",
        bodyClassName,
      )}
    >
      {children}
    </div>
  );

  const footerNode = footer ? (
    <footer
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2 border-t border-line bg-[#fbfcfc] px-5 py-3.5 sm:flex-row sm:justify-end",
        footerClassName,
      )}
    >
      {footer}
    </footer>
  ) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent
        showCloseButton={false}
        overlayClassName={overlayClassName}
        className={cn(
          "max-h-[92dvh] gap-0 overflow-hidden border-0 bg-white p-0 shadow-[0_24px_80px_-24px_rgba(18,53,45,0.35)] ring-1 ring-[#dfe8e5]",
          sizeClasses[size],
          contentClassName,
          className,
        )}
      >
        <div className="flex max-h-[92dvh] min-h-0 flex-col">
          {hideHeader ? (
            <div className="sr-only">
              <DialogTitle>{title}</DialogTitle>
              {description ? (
                <DialogDescription>{description}</DialogDescription>
              ) : null}
            </div>
          ) : (
            <header className="shrink-0 border-b border-line px-5 py-4">
              <div className="flex items-start gap-3">
                {Icon ? (
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl",
                      iconTone === "danger"
                        ? "bg-danger-soft text-danger"
                        : iconTone === "amber"
                          ? "bg-warn-soft text-[#a87a1c]"
                          : "bg-brand-soft text-brand-deep",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                ) : null}
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-[17px] font-semibold tracking-[-0.4px] text-ink">
                    {title}
                  </DialogTitle>
                  {description ? (
                    <DialogDescription className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                      {description}
                    </DialogDescription>
                  ) : null}
                </div>
                <DialogClose
                  render={
                    <button
                      type="button"
                      aria-label="Tutup dialog"
                      className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-[#f0f5f3] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                    />
                  }
                >
                  <X className="size-4" />
                </DialogClose>
              </div>
            </header>
          )}

          {onSubmit ? (
            <form
              onSubmit={onSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              {body}
              {footerNode}
            </form>
          ) : (
            <>
              {body}
              {footerNode}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
