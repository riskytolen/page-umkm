import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const base =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[15px]";

export const buttonStyles = {
  outline: cn(
    base,
    "border-line-strong bg-transparent text-[#485450] hover:bg-[#f2f8f6]",
  ),
  primary: cn(base, "border-forest bg-forest text-white hover:bg-[#173b34]"),
  subtle: cn(
    base,
    "border-transparent bg-brand-soft text-brand-deep hover:bg-[#e0f3ed]",
  ),
  ghost: cn(
    base,
    "border-transparent bg-transparent text-ink-soft hover:bg-[#f2f8f6]",
  ),
  danger: cn(
    base,
    "border-[#f3d3cb] bg-[#fdf0ed] text-danger hover:bg-[#fbe4de]",
  ),
} as const;

export type ButtonVariant = keyof typeof buttonStyles;

export function ActionButton({
  variant = "outline",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button className={cn(buttonStyles[variant], className)} {...props} />;
}

export function IconButton({
  className,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "grid size-[34px] place-items-center rounded-full bg-[#f6f8f8] text-[#53615e] transition-colors hover:bg-[#eef3f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&_svg]:size-[18px]",
        className,
      )}
      {...props}
    />
  );
}

export function LinkPill({
  className,
  variant = "outline",
  ...props
}: ComponentProps<"a"> & { variant?: ButtonVariant }) {
  return <a className={cn(buttonStyles[variant], className)} {...props} />;
}
