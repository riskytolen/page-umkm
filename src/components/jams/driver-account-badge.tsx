import { Archive, KeyRound, ShieldOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Driver } from "@/lib/jams/types";

export function DriverAccountBadge({
  driver,
  className,
}: {
  driver: Driver;
  className?: string;
}) {
  const archived = Boolean(driver.archivedAt);
  const hasAccount = Boolean(driver.authUserId);
  const active = hasAccount && driver.accountActive && !archived;

  const config = archived
    ? {
        label: "Diarsipkan",
        icon: Archive,
        className: "border-[#dfe5e5] bg-[#f4f6f6] text-ink-muted",
      }
    : active
      ? {
          label: "Akun aktif",
          icon: KeyRound,
          className: "border-[#ccece3] bg-brand-soft text-brand-deep",
        }
      : hasAccount
        ? {
            label: "Akun nonaktif",
            icon: ShieldOff,
            className: "border-[#f2dfb6] bg-warn-soft text-[#946b19]",
          }
        : {
            label: "Belum punya akun",
            icon: KeyRound,
            className: "border-dashed border-[#d5dfdc] bg-white text-ink-muted",
          };

  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-medium",
        config.className,
        className,
      )}
    >
      <Icon className="size-2.5" />
      {config.label}
    </span>
  );
}
