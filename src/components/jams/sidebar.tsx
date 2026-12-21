"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Car,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  Tag,
  Thermometer,
  Truck,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  hasPermission,
  ROLE_LABELS,
  type AdminPermission,
  type AdminProfile,
} from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { Avatar } from "./avatar";
import { SectionLabel } from "./panel";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: AdminPermission;
  count?: boolean;
};

const navGroups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Workspace",
    items: [
      {
        label: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
        permission: "dashboard.view",
      },
      {
        label: "Order",
        href: "/order",
        icon: Package,
        permission: "order.view",
        count: true,
      },
      {
        label: "Dispatch",
        href: "/dispatch",
        icon: Truck,
        permission: "dispatch.manage",
      },
      {
        label: "Driver",
        href: "/driver",
        icon: UserRound,
        permission: "driver.manage",
      },
      {
        label: "Kendaraan",
        href: "/kendaraan",
        icon: Car,
        permission: "vehicle.manage",
      },
    ],
  },
  {
    label: "Manajemen",
    items: [
      {
        label: "Pembayaran",
        href: "/pembayaran",
        icon: Wallet,
        permission: "payment.manage",
      },
      {
        label: "Tarif & Promo",
        href: "/tarif-promo",
        icon: Tag,
        permission: "tariff.manage",
      },
      {
        label: "Customer",
        href: "/customer",
        icon: Users,
        permission: "customer.view",
      },
      {
        label: "P2H & Fit to Work",
        href: "/p2h",
        icon: ShieldCheck,
        permission: "p2h.manage",
      },
      {
        label: "Laporan Suhu",
        href: "/laporan-suhu",
        icon: Thermometer,
        permission: "temperature.manage",
      },
      {
        label: "Laporan",
        href: "/laporan",
        icon: BarChart3,
        permission: "report.view",
      },
      {
        label: "Pengaturan",
        href: "/pengaturan",
        icon: Settings,
        permission: "settings.manage",
      },
    ],
  },
];

export function Sidebar({
  profile,
  permissions,
  orderCount,
  onNavigate,
  className,
}: {
  profile: AdminProfile;
  permissions: readonly AdminPermission[];
  orderCount: number;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const groups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        hasPermission(permissions, item.permission),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside
      className={cn(
        "flex h-full flex-col rounded-panel bg-white px-[13px] py-[22px]",
        className,
      )}
    >
      <Brand />
      <nav className="no-scrollbar flex-1 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.label}>
            <SectionLabel>{group.label}</SectionLabel>
            <div className="flex flex-col gap-[5px]">
              {group.items.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-[11px] rounded-[8px] px-3 py-3 text-[13px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-brand font-semibold text-white shadow-[0_8px_18px_-8px_rgba(55,191,165,0.85)]"
                        : "text-[#52615e] hover:bg-[#f2f8f6]",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-[19px] shrink-0",
                        active ? "text-white" : "text-[#5d6d69]",
                      )}
                      strokeWidth={1.6}
                    />
                    {item.label}
                    {item.count && orderCount > 0 ? (
                      <span
                        className={cn(
                          "ml-auto rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-brand-soft text-brand-deep",
                        )}
                      >
                        {orderCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-auto flex items-center gap-2.5 border-t border-line px-1.5 pt-3.5">
        <Avatar name={profile.fullName} />
        <div className="min-w-0">
          <b className="block truncate text-[12px] font-semibold">
            {profile.fullName}
          </b>
          <small className="mt-1 block truncate text-[10px] text-ink-muted">
            {ROLE_LABELS[profile.role]}
          </small>
        </div>
      </div>
    </aside>
  );
}
