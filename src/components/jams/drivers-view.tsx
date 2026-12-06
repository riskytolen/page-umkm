"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CircleAlert,
  Phone,
  ShieldCheck,
  Star,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "./avatar";
import { ActionButton } from "./buttons";
import { CreateDriverDialog } from "./create-driver-dialog";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { EmptyState, FilterTabs, SearchField, StatCard } from "./ui-kit";
import { useJams } from "./store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { DRIVER_CHECKS } from "@/lib/jams/data";
import { dateLabel, rupiah, timeLabel } from "@/lib/jams/format";
import type { Driver, DriverStatus } from "@/lib/jams/types";

export function DriversView() {
  const { drivers, vehicles, orders, setDriverStatus } = useJams();
  const [tab, setTab] = useState<DriverStatus | "Semua">("Semua");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = drivers.find((driver) => driver.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return drivers.filter((driver) => {
      if (tab !== "Semua" && driver.status !== tab) return false;
      if (!term) return true;
      const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
      return [driver.name, driver.area, driver.phone, vehicle?.plate ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [drivers, vehicles, tab, query]);

  const avgRating =
    drivers.reduce((sum, driver) => sum + driver.rating, 0) / Math.max(drivers.length, 1);

  return (
    <>
      <PageHeader
        title="Driver"
        description="Status ketersediaan, hasil Fit to Work, dan performa driver mitra."
        actions={<CreateDriverDialog />}
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Total driver" value={drivers.length} hint="Terdaftar di JAMS" icon={Users} tone="teal" />
        <StatCard
          label="Aktif hari ini"
          value={drivers.filter((driver) => driver.status === "Aktif").length}
          hint="Siap menerima order"
          icon={UserRound}
          tone="blue"
        />
        <StatCard
          label="Lolos Fit to Work"
          value={`${drivers.filter((driver) => driver.fit === "Lulus").length}/${drivers.length}`}
          hint="Pemeriksaan pagi"
          icon={ShieldCheck}
          tone="amber"
        />
        <StatCard
          label="Rating rata-rata"
          value={avgRating.toFixed(1)}
          hint="Dari order selesai"
          icon={Star}
          tone="grape"
        />
      </section>

      <Panel className="mt-3 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FilterTabs<DriverStatus | "Semua">
            value={tab}
            onChange={setTab}
            items={[
              { value: "Semua", label: "Semua", count: drivers.length },
              { value: "Aktif", label: "Aktif", count: drivers.filter((d) => d.status === "Aktif").length },
              { value: "Istirahat", label: "Istirahat", count: drivers.filter((d) => d.status === "Istirahat").length },
              { value: "Off", label: "Off", count: drivers.filter((d) => d.status === "Off").length },
            ]}
          />
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Cari nama, area, atau plat..."
          />
        </div>

        <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((driver) => {
            const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
            const activeOrders = orders.filter(
              (order) => order.driverId === driver.id && !["Selesai", "Dibatalkan"].includes(order.status),
            );
            return (
              <article
                key={driver.id}
                className="rounded-xl border border-line p-3.5 transition-all hover:border-[#cfe3dc] hover:shadow-[0_8px_24px_-18px_rgba(16,42,37,0.5)]"
              >
                <div className="flex items-start gap-2.5">
                  <Avatar name={driver.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <b className="truncate text-[12px] font-semibold">{driver.name}</b>
                      <StatusBadge value={driver.status} kind="driver" dot={false} />
                    </div>
                    <p className="mt-0.5 text-[10px] text-ink-muted">
                      {driver.area} · {driver.phone}
                    </p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-[#b1812a]">
                      <Star className="size-3 fill-[#f9bd35] text-[#f9bd35]" />
                      <b className="font-semibold">{driver.rating}</b>
                      <span className="text-ink-muted">· {driver.completedToday} order hari ini</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-lg bg-[#f8fbfa] px-2.5 py-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[10px] text-ink-soft">
                    <Truck className="size-3 shrink-0 text-ink-muted" />
                    <span className="truncate">
                      {vehicle?.plate} · {vehicle?.type}
                    </span>
                  </span>
                  <StatusBadge value={driver.fit} kind="fit" />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] text-ink-muted">
                    {activeOrders.length
                      ? `${activeOrders.length} order aktif`
                      : "Tidak ada order aktif"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${driver.phone.replaceAll("-", "")}`}
                      className="grid size-7 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:bg-[#f2f8f6]"
                      aria-label={`Hubungi ${driver.name}`}
                    >
                      <Phone className="size-3" />
                    </a>
                    <ActionButton
                      variant="subtle"
                      className="h-7 px-2.5 text-[10px]"
                      onClick={() => setSelectedId(driver.id)}
                    >
                      Detail
                    </ActionButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!filtered.length ? (
          <EmptyState
            title={drivers.length ? "Driver tidak ditemukan" : "Belum ada driver"}
            description={
              drivers.length
                ? "Coba ubah filter status atau kata kunci pencarian."
                : "Tambahkan driver dan kendaraan agar order dapat masuk tahap pickup."
            }
          />
        ) : null}
      </Panel>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[460px]">
          <SheetTitle className="sr-only">Profil driver {selected?.name}</SheetTitle>
          <SheetDescription className="sr-only">
            Data driver, kendaraan, Fit to Work, dan order aktif.
          </SheetDescription>
          {selected ? (
            <DriverDetail
              driver={selected}
              onChangeStatus={(status) => setDriverStatus(selected.id, status)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function DriverDetail({
  driver,
  onChangeStatus,
}: {
  driver: Driver;
  onChangeStatus: (status: DriverStatus) => Promise<boolean> | void;
}) {
  const { orders, vehicles } = useJams();
  const [pending, startTransition] = useTransition();
  const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
  const check = DRIVER_CHECKS.find((item) => item.driverId === driver.id);
  const assigned = orders.filter((order) => order.driverId === driver.id);
  const active = assigned.filter(
    (order) => !["Selesai", "Dibatalkan"].includes(order.status),
  );

  return (
    <div className="p-5">
      <div className="flex items-start gap-3">
        <Avatar name={driver.name} size="xl" />
        <div className="min-w-0 flex-1">
          <b className="text-[16px] font-semibold tracking-[-0.3px]">{driver.name}</b>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {driver.area} · {driver.phone}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <StatusBadge value={driver.status} kind="driver" />
            <StatusBadge value={driver.fit} kind="fit" />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniStat label="Order aktif" value={String(active.length)} />
        <MiniStat label="Selesai hari ini" value={String(driver.completedToday)} />
        <MiniStat label="Rating" value={driver.rating.toFixed(1)} />
      </div>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">Kendaraan</h3>
        <div className="mt-2 rounded-xl border border-line p-3">
          <div className="flex items-center justify-between">
            <b className="text-[12px]">{vehicle?.plate}</b>
            <StatusBadge value={vehicle?.p2h ?? "Belum"} kind="p2h" />
          </div>
          <p className="mt-1 text-[10px] text-ink-muted">
            {vehicle?.type} · kapasitas {vehicle?.capacityKg} kg ·{" "}
            {vehicle?.coldChain ? "cold chain" : "tanpa cold chain"}
          </p>
        </div>
      </section>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">Fit to Work hari ini</h3>
        <div className="mt-2 rounded-xl border border-line p-3">
          {check ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <CheckRow label="Suhu tubuh" value={`${check.temperatureC}°C`} ok={check.temperatureC < 37.5} />
                <CheckRow label="Tekanan darah" value={check.bloodPressure} ok />
                <CheckRow label="Tingkat kelelahan" value={check.fatigue} ok={check.fatigue !== "Kurang"} />
                <CheckRow label="Alkohol" value={check.alcohol} ok={check.alcohol === "Negatif"} />
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[9px] text-ink-muted">
                <span>{timeLabel(check.checkedAt)} · {dateLabel(check.checkedAt)}</span>
                <StatusBadge value={check.status} kind="fit" />
              </div>
              {check.note ? (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#fffaf0] px-2.5 py-2 text-[10px] leading-snug text-[#8a6a22]">
                  <CircleAlert className="mt-0.5 size-3 shrink-0" />
                  {check.note}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-[11px] text-ink-muted">Belum ada pemeriksaan hari ini.</p>
          )}
        </div>
      </section>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">Order aktif</h3>
        <div className="mt-2 space-y-2">
          {active.length ? (
            active.map((order) => (
              <div key={order.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                <div>
                  <b className="block text-[11px]">{order.id}</b>
                  <span className="text-[9px] text-ink-muted">
                    {order.recipient.zone} · {rupiah(order.fare)}
                  </span>
                </div>
                <StatusBadge value={order.status} />
              </div>
            ))
          ) : (
            <p className="rounded-lg bg-[#f8fbfa] px-3 py-3 text-[10px] text-ink-muted">
              Tidak ada order aktif.
            </p>
          )}
        </div>
      </section>

      <div className="mt-5 flex gap-2 border-t border-line pt-4">
        <ActionButton
          variant={driver.status === "Aktif" ? "outline" : "primary"}
          className="flex-1"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await onChangeStatus(
                driver.status === "Aktif" ? "Istirahat" : "Aktif",
              );
            })
          }
        >
          {driver.status === "Aktif" ? "Set istirahat" : "Aktifkan driver"}
        </ActionButton>
        <ActionButton
          variant="outline"
          onClick={() =>
            toast.success("Pesan dikirim", {
              description: `Pengingat jadwal dikirim ke ${driver.name}.`,
            })
          }
        >
          Kirim pesan
        </ActionButton>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8fbfa] px-2.5 py-2 text-center">
      <b className="block text-[15px] font-semibold">{value}</b>
      <span className="mt-0.5 block text-[9px] text-ink-muted">{label}</span>
    </div>
  );
}

function CheckRow({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-1">
      <span className="text-ink-muted">{label}</span>
      <span className={ok ? "font-medium text-brand-deep" : "font-medium text-danger"}>
        {value}
      </span>
    </div>
  );
}
