"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  Bell,
  CircleCheck,
  Clock3,
  LogOut,
  Menu,
  Search,
  Settings,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "./avatar";
import { IconButton } from "./buttons";
import { StatusBadge } from "./status-badge";
import { useJams } from "./store";
import {
  hasPermission,
  ROLE_LABELS,
  type AdminPermission,
  type AdminProfile,
} from "@/lib/auth/permissions";
import { rupiah } from "@/lib/jams/format";
import { SAME_DAY_CUTOFF } from "@/lib/jams/tariff";
import { cn } from "@/lib/utils";

const quickLinks: Array<{
  label: string;
  href: string;
  permission: AdminPermission;
}> = [
  { label: "Order terbaru", href: "/order", permission: "order.view" },
  {
    label: "Papan dispatch",
    href: "/dispatch",
    permission: "dispatch.manage",
  },
  {
    label: "Rekonsiliasi pembayaran",
    href: "/pembayaran",
    permission: "payment.manage",
  },
  {
    label: "Laporan suhu",
    href: "/laporan-suhu",
    permission: "temperature.manage",
  },
  {
    label: "Laporan operasional",
    href: "/laporan",
    permission: "report.view",
  },
];

export function Topbar({
  onMenu,
  profile,
  permissions,
  onSignOut,
}: {
  onMenu: () => void;
  profile: AdminProfile;
  permissions: readonly AdminPermission[];
  onSignOut: () => Promise<void>;
}) {
  const router = useRouter();
  const { orders } = useJams();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const availableQuickLinks = quickLinks.filter((link) =>
    hasPermission(permissions, link.permission),
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return orders
      .filter((order) =>
        [order.id, order.customerName, order.recipient.name, order.recipient.zone]
          .join(" ")
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 6);
  }, [orders, query]);

  function go(href: string) {
    setSearchOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <header className="flex h-[61px] items-center justify-between gap-3 rounded-[12px] bg-white px-3 sm:px-[17px]">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton aria-label="Buka menu" onClick={onMenu} className="min-[850px]:hidden">
          <Menu />
        </IconButton>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full max-w-[280px] items-center gap-2 rounded-full border border-[#e4e9e9] px-3 text-left text-[12px] text-[#778381] transition-colors hover:border-[#d5dedd] hover:bg-[#fbfcfc]"
        >
          <Search className="size-4 shrink-0" />
          <span className="truncate">Cari order atau customer...</span>
          <kbd className="ml-auto hidden shrink-0 text-[10px] text-[#a5aeac] sm:inline">
            ⌘ K
          </kbd>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Notifications permissions={permissions} />
        {hasPermission(permissions, "settings.manage") ? (
          <IconButton
            aria-label="Pengaturan"
            className="hidden sm:grid"
            onClick={() => router.push("/pengaturan")}
          >
            <Settings />
          </IconButton>
        ) : null}
        <span className="hidden h-6 w-px bg-line sm:block" />
        <UserMenu
          profile={profile}
          permissions={permissions}
          onSignOut={onSignOut}
        />
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-[12%] max-w-[520px] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[520px]">
          <DialogTitle className="sr-only">Pencarian</DialogTitle>
          <DialogDescription className="sr-only">
            Cari order, customer, atau halaman.
          </DialogDescription>
          <div className="flex items-center gap-2.5 border-b border-line px-4 py-3.5">
            <Search className="size-4 text-ink-muted" />
            <input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari ID order, nama customer, atau wilayah..."
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-[#a5aeac]"
            />
            <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-[#a5aeac]">
              ESC
            </kbd>
          </div>
          <div className="max-h-[340px] overflow-y-auto p-2">
            {query.trim() ? (
              results.length ? (
                results.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => go(`/order/${order.id}`)}
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-[#f4f8f6]"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-deep">
                      <Search className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <b className="text-[12px] font-semibold">{order.id}</b>
                        <StatusBadge value={order.status} />
                      </span>
                      <small className="mt-0.5 block truncate text-[11px] text-ink-muted">
                        {order.customerName} → {order.recipient.name} · {order.recipient.zone}
                      </small>
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-ink-soft">
                      {rupiah(order.fare)}
                    </span>
                  </button>
                ))
              ) : (
                <div className="px-3 py-8 text-center text-[12px] text-ink-muted">
                  Tidak ada hasil untuk “{query}”.
                </div>
              )
            ) : (
              <>
                <p className="px-2.5 py-2 text-[10px] font-semibold tracking-[1.1px] text-[#a1a9a8] uppercase">
                  Akses cepat
                </p>
                {availableQuickLinks.map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => go(link.href)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[12px] text-ink-soft transition-colors hover:bg-[#f4f8f6]"
                  >
                    <Search className="size-3.5 text-ink-muted" />
                    {link.label}
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10px] text-ink-muted">
            <span>Cari di seluruh order dan customer</span>
            <span>⌘K untuk membuka</span>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}

type AlertItem = {
  icon: LucideIcon;
  tone: string;
  title: string;
  detail: string;
  time: string;
  href: string;
  permission: AdminPermission;
};

function Notifications({
  permissions,
}: {
  permissions: readonly AdminPermission[];
}) {
  const { orders, payments } = useJams();
  const pendingOrders = orders.filter(
    (order) => order.status === "Menunggu",
  ).length;
  const pendingPayments = payments.filter(
    (payment) =>
      payment.status === "Menunggu verifikasi" ||
      (payment.status === "Belum bayar" && payment.method !== "COD"),
  );
  const cashPending = payments.filter(
    (payment) => payment.status === "Belum disetor",
  );

  const alerts: AlertItem[] = [];

  if (pendingOrders && hasPermission(permissions, "order.view")) {
    alerts.push({
      icon: CircleCheck,
      tone: "text-brand-deep bg-brand-soft",
      title: `${pendingOrders} order menunggu validasi`,
      detail: `Validasi sebelum cutoff pukul ${SAME_DAY_CUTOFF}`,
      time: "Hari ini",
      href: "/order",
      permission: "order.view",
    });
  }

  if (pendingPayments.length && hasPermission(permissions, "payment.manage")) {
    alerts.push({
      icon: Clock3,
      tone: "text-[#a87a1c] bg-[#fff5dc]",
      title: `${pendingPayments.length} pembayaran menunggu verifikasi`,
      detail: `Total ${rupiah(
        pendingPayments.reduce((sum, payment) => sum + payment.amount, 0),
      )} dari transfer/QRIS`,
      time: "Hari ini",
      href: "/pembayaran",
      permission: "payment.manage",
    });
  }

  if (cashPending.length && hasPermission(permissions, "payment.manage")) {
    alerts.push({
      icon: Wallet,
      tone: "text-[#7c4bd8] bg-[#f1e9ff]",
      title: `${cashPending.length} setoran COD belum disetor`,
      detail: `Total ${rupiah(
        cashPending.reduce((sum, payment) => sum + payment.amount, 0),
      )} menunggu konfirmasi`,
      time: "Hari ini",
      href: "/pembayaran",
      permission: "payment.manage",
    });
  }

  const visibleAlerts = alerts.filter((alert) =>
    hasPermission(permissions, alert.permission),
  );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Notifikasi"
            className="relative grid size-[34px] place-items-center rounded-full bg-[#f6f8f8] text-[#53615e] transition-colors hover:bg-[#eef3f1]"
          />
        }
      >
        <Bell className="size-[18px]" />
        {visibleAlerts.length > 0 ? (
          <span className="absolute top-1.5 right-1.5 size-[9px] rounded-full border-2 border-white bg-[#ef9a57]" />
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[330px] gap-0 p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <b className="text-[13px] font-semibold">Notifikasi</b>
          <span className="rounded-full bg-[#fdeae6] px-2 py-0.5 text-[10px] font-semibold text-[#c2553f]">
            {visibleAlerts.length} baru
          </span>
        </div>
        <div className="max-h-[330px] overflow-y-auto">
          {visibleAlerts.length ? (
            visibleAlerts.map((alert) => {
              const Icon = alert.icon;
              return (
                <Link
                  key={alert.title}
                  href={alert.href}
                  className="flex gap-3 border-b border-line px-4 py-3 transition-colors last:border-0 hover:bg-[#f8fbfa]"
                >
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full",
                      alert.tone,
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <b className="block text-[12px] leading-snug font-semibold">
                      {alert.title}
                    </b>
                    <small className="mt-1 block text-[11px] leading-snug text-ink-muted">
                      {alert.detail}
                    </small>
                    <span className="mt-1 block text-[10px] text-[#a5aeac]">
                      {alert.time}
                    </span>
                  </span>
                </Link>
              );
            })
          ) : (
            <p className="px-4 py-8 text-center text-[12px] text-ink-muted">
              Tidak ada notifikasi untuk role Anda.
            </p>
          )}
        </div>
        <div className="border-t border-line px-4 py-2.5">
          <Link
            href="/order"
            className="text-[11px] font-semibold text-brand-deep hover:underline"
          >
            Lihat semua aktivitas →
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu({
  profile,
  permissions,
  onSignOut,
}: {
  profile: AdminProfile;
  permissions: readonly AdminPermission[];
  onSignOut: () => Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const tone =
    profile.role === "finance"
      ? "amber"
      : profile.role === "operator"
        ? "blue"
        : "mint";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button type="button" className="rounded-full" aria-label="Menu akun" />
        }
      >
        <Avatar name={profile.fullName} tone={tone} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <span className="block truncate text-[12px] font-semibold text-ink">
              {profile.fullName}
            </span>
            <span className="mt-0.5 block truncate text-[10px] font-normal text-ink-muted">
              {profile.email}
            </span>
            <span className="mt-1.5 inline-flex rounded-full bg-brand-soft px-1.5 py-0.5 text-[9px] font-semibold text-brand-deep">
              {ROLE_LABELS[profile.role]}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/profil")}>
          <UserRound className="size-4" /> Profil saya
        </DropdownMenuItem>
        {hasPermission(permissions, "settings.manage") ? (
          <DropdownMenuItem onClick={() => router.push("/pengaturan")}>
            <Settings className="size-4" /> Pengaturan
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await onSignOut();
            })
          }
        >
          <LogOut className="size-4" /> {pending ? "Keluar..." : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


