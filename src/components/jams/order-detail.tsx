"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  CircleAlert,
  Clock3,
  MapPin,
  Package,
  Phone,
  Snowflake,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { Avatar } from "./avatar";
import { ActionButton } from "./buttons";
import { StatusBadge } from "./status-badge";
import { useSessionProfile } from "./session-context";
import { useJams } from "./store";
import { can } from "@/lib/auth/permissions";
import { dateTimeLabel, kg, rupiah, timeLabel } from "@/lib/jams/format";
import type { Order } from "@/lib/jams/types";
import { cn } from "@/lib/utils";

export function OrderDetail({ order }: { order: Order }) {
  const profile = useSessionProfile();
  const canManageOrders = can(profile.role, "order.manage");
  const canManagePayments = can(profile.role, "payment.manage");
  const {
    customers,
    drivers,
    vehicles,
    assignOrder,
    setOrderStatus,
    verifyPayment,
    settleCash,
  } = useJams();
  const [pending, startTransition] = useTransition();
  const [driverId, setDriverId] = useState(order.driverId ?? "");
  const effectiveDriverId = driverId || order.driverId || "";

  const customer = customers.find((item) => item.id === order.customerId);
  const driver = drivers.find((item) => item.id === order.driverId);
  const vehicle = vehicles.find((item) => item.id === order.vehicleId);
  const availableDrivers = drivers.filter(
    (item) => item.fit === "Lulus" && item.status !== "Off",
  );
  const canAssign = ["Divalidasi", "Pickup", "Pengantaran"].includes(
    order.status,
  );
  const active = ["Menunggu", "Divalidasi", "Pickup", "Pengantaran"].includes(
    order.status,
  );

  return (
    <div className="flex min-h-full flex-col">
      <div className="border-b border-line px-5 pt-5 pr-12 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-[19px] font-semibold tracking-[-0.5px]">{order.id}</b>
          <StatusBadge value={order.status} />
          <StatusBadge value={order.paymentStatus} kind="payment" />
        </div>
        <p className="mt-1 text-[11px] text-ink-muted">
          Dibuat {dateTimeLabel(order.createdAt)} · Pickup {order.pickupWindow}
        </p>
      </div>

      <div className="flex-1 space-y-5 px-5 py-4">
        <section className="rounded-xl border border-line p-3.5">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
              <Package className="size-3.5" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-medium tracking-[0.4px] text-ink-muted uppercase">
                Pickup
              </span>
              <b className="mt-0.5 block text-[12px] font-semibold">{order.customerName}</b>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                {customer?.pickupAddress ?? order.recipient.address}
              </p>
            </div>
          </div>
          <div className="my-2.5 ml-3.5 h-5 border-l border-dashed border-[#cfe0da]" />
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#eaf2ff] text-[#3974d9]">
              <MapPin className="size-3.5" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-medium tracking-[0.4px] text-ink-muted uppercase">
                Drop-off
              </span>
              <b className="mt-0.5 block text-[12px] font-semibold">{order.recipient.name}</b>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                {order.recipient.address}
              </p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#f4f6f9] px-2 py-0.5 text-[10px] text-ink-soft">
                <MapPin className="size-2.5" /> {order.recipient.distanceKm} km · {order.recipient.zone}
              </span>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2.5">
          <InfoTile label="Layanan" value={order.service} tone="service" />
          <InfoTile
            label="Berat"
            value={kg(order.actualWeightKg ?? order.weightKg)}
            hint={order.actualWeightKg ? `Dipesan ${kg(order.weightKg)}` : undefined}
          />
          <InfoTile label="Tarif" value={rupiah(order.fare)} hint={order.method} />
          <InfoTile
            label="Pembayaran"
            value={order.paymentStatus}
            hint={order.method}
          />
        </section>

        <section className="rounded-xl bg-[#f8fbfa] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-ink-soft">Driver & kendaraan</span>
            {driver ? <StatusBadge value={driver.fit} kind="fit" /> : null}
          </div>
          {driver ? (
            <div className="mt-2.5 flex items-center gap-2.5">
              <Avatar name={driver.name} size="sm" />
              <div className="min-w-0 flex-1">
                <b className="block text-[12px] font-semibold">{driver.name}</b>
                <small className="mt-0.5 block text-[10px] text-ink-muted">
                  {vehicle ? `${vehicle.plate} · ${vehicle.type}` : "Kendaraan belum ditetapkan"}
                  {vehicle?.coldChain ? " · Cold chain" : ""}
                </small>
              </div>
              <a
                href={`tel:${driver.phone.replaceAll("-", "")}`}
                className="grid size-8 place-items-center rounded-full border border-line bg-white text-ink-soft"
                aria-label={`Hubungi ${driver.name}`}
              >
                <Phone className="size-3.5" />
              </a>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-ink-muted">Belum ada driver yang ditugaskan.</p>
          )}

          {canAssign && canManageOrders ? (
            <div className="mt-3 flex gap-2">
              <select
                value={effectiveDriverId}
                onChange={(event) => setDriverId(event.target.value)}
                className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-white px-2 text-[11px] outline-none focus:border-brand"
                aria-label="Pilih driver"
                disabled={pending}
              >
                <option value="">Pilih driver…</option>
                {availableDrivers.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.area}
                  </option>
                ))}
              </select>
              <ActionButton
                variant="subtle"
                className="h-8 px-3 text-[11px]"
                disabled={!effectiveDriverId || pending}
                onClick={() =>
                  startTransition(async () => {
                    await assignOrder(order.id, effectiveDriverId);
                  })
                }
              >
                Tugaskan
              </ActionButton>
            </div>
          ) : null}
        </section>

        {order.notes ? (
          <section className="rounded-xl border border-[#f3e4c2] bg-[#fffaf0] p-3.5">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.4px] text-[#a87a1c] uppercase">
              <CircleAlert className="size-3" /> Catatan order
            </span>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#7a6329]">{order.notes}</p>
          </section>
        ) : null}

        <section>
          <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
            <Clock3 className="size-3.5" /> Riwayat status
          </h3>
          <ol className="space-y-3">
            {[...order.timeline].reverse().map((event, index) => (
              <li key={`${event.at}-${event.label}`} className="flex gap-2.5">
                <span className="relative flex w-3 shrink-0 justify-center">
                  <span
                    className={cn(
                      "z-10 mt-1 size-2 rounded-full",
                      index === 0 ? "bg-brand" : "bg-[#cfe0da]",
                    )}
                  />
                  {index < order.timeline.length - 1 ? (
                    <span className="absolute top-3 bottom-[-14px] w-px bg-line" />
                  ) : null}
                </span>
                <div className="min-w-0 pb-0.5">
                  <b className="block text-[11px] font-semibold">{event.label}</b>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink-muted">{event.detail}</p>
                  <span className="mt-0.5 block text-[9px] text-[#a5aeac]">
                    {timeLabel(event.at)} · {event.by}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex items-center justify-between rounded-xl border border-line px-3.5 py-3">
          <div className="flex items-center gap-2 text-[11px] text-ink-muted">
            <Snowflake className="size-3.5 text-[#3974d9]" />
            {order.service === "Frozen"
              ? "Suhu target ≤ -18°C"
              : "Suhu target 0 – 4°C"}
          </div>
          <Link
            href="/laporan-suhu"
            className="text-[10px] font-semibold text-brand-deep hover:underline"
          >
            Lihat log
          </Link>
        </section>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white px-5 py-3.5">
        {canManageOrders ? (
          <>
            {order.status === "Menunggu" ? (
              <div className="flex gap-2">
                <ActionButton
                  variant="primary"
                  className="flex-1"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await setOrderStatus(order.id, "Divalidasi");
                    })
                  }
                >
                  <Check /> Validasi order
                </ActionButton>
                <ActionButton
                  variant="danger"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await setOrderStatus(
                        order.id,
                        "Dibatalkan",
                        "Dibatalkan dari detail order",
                      );
                    })
                  }
                >
                  <X /> Batalkan
                </ActionButton>
              </div>
            ) : null}
            {order.status === "Divalidasi" ? (
              order.driverId ? (
                <ActionButton
                  variant="primary"
                  className="w-full"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await setOrderStatus(order.id, "Pickup");
                    })
                  }
                >
                  <Truck /> Siap dijemput driver
                </ActionButton>
              ) : (
                <p className="rounded-lg bg-[#f8fbfa] px-3 py-2 text-center text-[10px] text-ink-muted">
                  Tugaskan driver di atas untuk memulai pickup.
                </p>
              )
            ) : null}
            {order.status === "Pickup" ? (
              <ActionButton
                variant="primary"
                className="w-full"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await setOrderStatus(order.id, "Pengantaran");
                  })
                }
              >
                <Truck /> Tandai pickup selesai
              </ActionButton>
            ) : null}
            {order.status === "Pengantaran" ? (
              <ActionButton
                variant="primary"
                className="w-full"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await setOrderStatus(order.id, "Selesai");
                  })
                }
              >
                <Check /> Tandai terkirim
              </ActionButton>
            ) : null}
            {active && order.status !== "Menunggu" ? (
              <ActionButton
                variant="outline"
                className="w-full"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await setOrderStatus(
                      order.id,
                      "Bermasalah",
                      "Kendala dilaporkan melalui panel admin",
                    );
                  })
                }
              >
                <CircleAlert /> Tandai bermasalah
              </ActionButton>
            ) : null}
          </>
        ) : null}
        {canManagePayments &&
        order.status === "Selesai" &&
        order.paymentStatus !== "Lunas" ? (
          <ActionButton
            variant="primary"
            className="w-full"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                if (order.paymentStatus === "Belum disetor") {
                  await settleCash(order.id);
                } else {
                  await verifyPayment(order.id);
                }
              })
            }
          >
            <Wallet />
            {order.paymentStatus === "Belum disetor"
              ? "Konfirmasi setoran COD"
              : "Verifikasi pembayaran"}
          </ActionButton>
        ) : null}
        {!canManageOrders && !canManagePayments ? (
          <p className="rounded-lg bg-[#f8fbfa] px-3 py-2 text-center text-[10px] text-ink-muted">
            Mode lihat: role Anda tidak dapat mengubah order ini.
          </p>
        ) : null}
        <p className="text-center text-[9px] text-[#a5aeac]">
          Setiap perubahan status tercatat pada audit log order.
        </p>
      </div>
    </div>
  );
}

function InfoTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "service";
}) {
  return (
    <div className="rounded-xl border border-line px-3 py-2.5">
      <span className="text-[10px] text-ink-muted">{label}</span>
      <div className="mt-1">
        {tone === "service" ? (
          <StatusBadge value={value} kind="service" />
        ) : (
          <b className="text-[12px] font-semibold">{value}</b>
        )}
      </div>
      {hint ? <span className="mt-0.5 block text-[9px] text-[#a5aeac]">{hint}</span> : null}
    </div>
  );
}
