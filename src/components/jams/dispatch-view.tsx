"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarDays, MapPin, PackageCheck, Truck, UserRound, Zap } from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { AppSelect } from "./app-select";
import { CreateOrderDialog } from "./create-order-dialog";
import { OrderDetail } from "./order-detail";
import { PageHeader, Panel } from "./panel";
import { StatCard } from "./ui-kit";
import { StatusBadge } from "./status-badge";
import { Avatar } from "./avatar";
import { useJams } from "./store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { kg, rupiah, timeLabel } from "@/lib/jams/format";
import type { Order, OrderStatus } from "@/lib/jams/types";

const columns: Array<{ status: OrderStatus; title: string; hint: string }> = [
  { status: "Menunggu", title: "Perlu validasi", hint: "Cek tarif & alamat" },
  { status: "Divalidasi", title: "Siap ditugaskan", hint: "Belum ada driver" },
  { status: "Pickup", title: "Dalam pickup", hint: "Driver menuju lokasi" },
  { status: "Pengantaran", title: "Drop-off", hint: "Menuju penerima" },
];

export function DispatchView() {
  const {
    orders,
    drivers,
    vehicles,
    fitChecks,
    p2hChecks,
    today,
    assignOrder,
    setOrderStatus,
  } = useJams();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = orders.find((order) => order.id === selectedId) ?? null;

  const grouped = useMemo(() => {
    return columns.map((column) => ({
      ...column,
      orders: orders.filter((order) => order.status === column.status),
    }));
  }, [orders]);

  const latestFitByDriver = useMemo(() => {
    const map = new Map<string, (typeof fitChecks)[number]>();
    for (const check of fitChecks) {
      if (check.operationalDate === today && !map.has(check.driverId)) {
        map.set(check.driverId, check);
      }
    }
    return map;
  }, [fitChecks, today]);
  const latestP2hByVehicle = useMemo(() => {
    const map = new Map<string, (typeof p2hChecks)[number]>();
    for (const check of p2hChecks) {
      if (check.operationalDate === today && !map.has(check.vehicleId)) {
        map.set(check.vehicleId, check);
      }
    }
    return map;
  }, [p2hChecks, today]);

  function readiness(driver: (typeof drivers)[number]) {
    const fit = latestFitByDriver.get(driver.id);
    const p2h = driver.vehicleId
      ? latestP2hByVehicle.get(driver.vehicleId)
      : undefined;
    if (!fit) return { ready: false, label: "Belum Fit to Work" };
    if (!fit.passed) return { ready: false, label: "Fit to Work gagal" };
    if (!driver.vehicleId) return { ready: false, label: "Tanpa kendaraan" };
    if (!p2h) return { ready: false, label: "Belum P2H" };
    if (p2h.blocked) return { ready: false, label: "P2H diblokir" };
    return { ready: true, label: "Siap bertugas" };
  }

  const activeDrivers = drivers.filter((driver) => driver.status === "Aktif");
  const readyDrivers = activeDrivers.filter((driver) => readiness(driver).ready);
  const activeVehicles = vehicles.filter((vehicle) => vehicle.isActive !== false);
  const readyVehicles = activeVehicles.filter((vehicle) => {
    const check = latestP2hByVehicle.get(vehicle.id);
    return Boolean(check && !check.blocked);
  });
  const unassigned = orders.filter(
    (order) => order.status === "Divalidasi" && !order.driverId,
  ).length;

  function autoAssign() {
    const candidates = orders.filter((order) => order.status === "Divalidasi");
    const available = readyDrivers;
    if (!candidates.length) {
      toast.info("Tidak ada order yang perlu ditugaskan");
      return;
    }
    if (!available.length) {
      toast.error("Belum ada driver yang siap bertugas hari ini", {
        description: "Driver harus lulus Fit to Work dan P2H kendaraan.",
      });
      return;
    }

    startTransition(async () => {
      const results = await Promise.all(
        candidates.map((order, index) =>
          assignOrder(order.id, available[index % available.length].id, {
            silent: true,
          }),
        ),
      );
      const assigned = results.filter(Boolean).length;
      if (assigned) {
        toast.success(`${assigned} order ditugaskan otomatis`, {
          description: `Driver dipilih bergiliran dari ${available.length} driver aktif.`,
        });
      }
    });
  }

  return (
    <>
      <PageHeader
        title="Dispatch"
        description="Papan penugasan driver dan pemantauan pengiriman hari ini."
        actions={
          <>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line-strong px-3.5 text-xs text-[#485450] transition-colors hover:bg-[#f2f8f6]">
              <CalendarDays className="size-[15px]" />
              <span className="text-[11px]">29 Nov 2026</span>
            </label>
            <ActionButton variant="outline" onClick={autoAssign} disabled={pending}>
              <Zap /> Auto-assign
            </ActionButton>
            <CreateOrderDialog label="Order baru" />
          </>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard
          label="Perlu validasi"
          value={orders.filter((order) => order.status === "Menunggu").length}
          hint="Order masuk hari ini"
          icon={PackageCheck}
          tone="amber"
        />
        <StatCard
          label="Belum ditugaskan"
          value={unassigned}
          hint="Sudah divalidasi"
          icon={UserRound}
          tone="blue"
        />
        <StatCard
          label="Driver aktif"
          value={`${activeDrivers.length}/${drivers.length}`}
          hint={`${readyDrivers.length} siap bertugas hari ini`}
          icon={Truck}
          tone="teal"
        />
        <StatCard
          label="Unit siap"
          value={`${readyVehicles.length}/${activeVehicles.length}`}
          hint="P2H hari ini tidak diblokir"
          icon={Truck}
          tone="grape"
        />
      </section>

      <Panel className="mt-3 xl:mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Driver & unit tersedia</h2>
          <span className="text-[10px] text-ink-muted">Geser untuk melihat semua</span>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {drivers.map((driver) => {
            const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
            const active = orders.filter(
              (order) => order.driverId === driver.id && order.status !== "Selesai",
            ).length;
            const state = readiness(driver);
            return (
              <div
                key={driver.id}
                className="flex w-[236px] shrink-0 items-start gap-2.5 rounded-xl border border-line px-3 py-2.5"
              >
                <Avatar name={driver.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[11px] font-semibold">{driver.name}</b>
                  <small className="mt-0.5 block text-[9px] text-ink-muted">
                    {vehicle?.plate ?? "Tanpa kendaraan"} · {active} order aktif
                  </small>
                  <span
                    className={
                      state.ready
                        ? "mt-1 inline-block text-[9px] font-medium text-brand-deep"
                        : "mt-1 inline-block text-[9px] font-medium text-danger"
                    }
                  >
                    {state.label}
                  </span>
                </div>
                <StatusBadge value={driver.status} kind="driver" dot={false} />
              </div>
            );
          })}
        </div>
      </Panel>

      <section className="mt-3 grid gap-3 md:grid-cols-2 xl:mt-4 xl:grid-cols-4">
        {grouped.map((column) => (
          <Panel key={column.status} className="flex flex-col p-3 xl:p-3.5">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[12px] font-semibold">{column.title}</h2>
                <p className="mt-0.5 text-[9px] text-ink-muted">{column.hint}</p>
              </div>
              <span className="rounded-full bg-[#f1f4f3] px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                {column.orders.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {column.orders.map((order) => (
                <DispatchCard
                  key={order.id}
                  order={order}
                  onOpen={() => setSelectedId(order.id)}
                  onAssign={(driverId) => assignOrder(order.id, driverId)}
                  onValidate={() => setOrderStatus(order.id, "Divalidasi")}
                />
              ))}
              {!column.orders.length ? (
                <div className="rounded-xl border border-dashed border-[#e3e9e7] px-3 py-8 text-center text-[10px] text-[#a5aeac]">
                  Tidak ada order di tahap ini
                </div>
              ) : null}
            </div>
          </Panel>
        ))}
      </section>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[520px]"
        >
          <SheetTitle className="sr-only">Detail order {selected?.id}</SheetTitle>
          <SheetDescription className="sr-only">
            Rincian order dan penugasan driver.
          </SheetDescription>
          {selected ? <OrderDetail key={selected.id} order={selected} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function DispatchCard({
  order,
  onOpen,
  onAssign,
  onValidate,
}: {
  order: Order;
  onOpen: () => void;
  onAssign: (driverId: string) => Promise<unknown> | void;
  onValidate: () => Promise<unknown> | void;
}) {
  const { drivers } = useJams();
  const [pending, startTransition] = useTransition();
  const available = drivers.filter(
    (driver) => driver.status === "Aktif" && driver.fit === "Lulus",
  );
  const driver = drivers.find((item) => item.id === order.driverId);

  return (
    <article
      onClick={onOpen}
      className="cursor-pointer rounded-xl border border-line p-3 transition-all hover:border-[#cfe3dc] hover:shadow-[0_6px_18px_-12px_rgba(16,42,37,0.4)]"
    >
      <div className="flex items-center justify-between gap-2">
        <b className="text-[11px] font-semibold">{order.id}</b>
        <StatusBadge value={order.service} kind="service" dot={false} />
      </div>
      <p className="mt-1.5 truncate text-[11px] font-medium">{order.customerName}</p>
      <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-ink-muted">
        <MapPin className="size-2.5 shrink-0" />
        {order.recipient.zone} · {order.recipient.distanceKm} km
      </p>
      <div className="mt-2 flex items-center justify-between text-[10px] text-ink-muted">
        <span>{timeLabel(order.createdAt)}</span>
        <span className="font-medium text-ink">{rupiah(order.fare)}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[9px] text-[#a5aeac]">
        <span>Pickup {order.pickupWindow}</span>
        <span>{kg(order.weightKg)}</span>
      </div>

      {driver ? (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2">
          <Avatar name={driver.name} size="xs" />
          <span className="truncate text-[10px] text-ink-soft">
            {driver.name}
          </span>
        </div>
      ) : (
        <div className="mt-2.5 border-t border-line pt-2" onClick={(event) => event.stopPropagation()}>
          {order.status === "Menunggu" ? (
            <ActionButton
              variant="subtle"
              className="h-7 w-full text-[10px]"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await onValidate();
                })
              }
            >
              Validasi order
            </ActionButton>
          ) : (
            <AppSelect
              aria-label={`Tugaskan driver untuk ${order.id}`}
              value=""
              disabled={pending}
              onChange={(driverId) => {
                if (!driverId) return;
                startTransition(async () => {
                  await onAssign(driverId);
                });
              }}
              options={available.map((item) => ({
                value: item.id,
                label: item.name,
                description: item.area,
              }))}
              placeholder="Tugaskan driver…"
              size="xs"
              className="h-7 w-full rounded-lg"
            />
          )}
        </div>
      )}
    </article>
  );
}
