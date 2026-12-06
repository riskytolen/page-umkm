import { cn } from "@/lib/utils";
import type {
  DriverStatus,
  FitStatus,
  OrderStatus,
  P2HStatus,
  PaymentStatus,
  ServiceType,
} from "@/lib/jams/types";
import {
  driverStatusStyle,
  fitStatusStyle,
  orderStatusStyle,
  p2hStatusStyle,
  paymentStatusStyle,
  serviceStyle,
} from "@/lib/jams/status";

type Kind = "order" | "payment" | "driver" | "fit" | "p2h" | "service";

const styles: Record<Kind, Record<string, string>> = {
  order: orderStatusStyle as Record<string, string>,
  payment: paymentStatusStyle as Record<string, string>,
  driver: driverStatusStyle as Record<string, string>,
  fit: fitStatusStyle as Record<string, string>,
  p2h: p2hStatusStyle as Record<string, string>,
  service: serviceStyle as Record<string, string>,
};

export function StatusBadge({
  value,
  kind = "order",
  dot = true,
  className,
}: {
  value:
    | OrderStatus
    | PaymentStatus
    | DriverStatus
    | FitStatus
    | P2HStatus
    | ServiceType
    | string;
  kind?: Kind;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-[5px] text-[10px] leading-none font-medium whitespace-nowrap",
        styles[kind][value] ?? "bg-[#f1f3f3] text-[#78837f]",
        className,
      )}
    >
      {dot ? <i className="size-[5px] shrink-0 rounded-full bg-current" /> : null}
      {value}
    </span>
  );
}

export function Dot({ className }: { className?: string }) {
  return <i className={cn("inline-block size-1.5 rounded-full bg-current", className)} />;
}
