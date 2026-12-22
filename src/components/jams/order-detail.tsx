"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  CircleAlert,
  MapPin,
  Package,
  Phone,
  Snowflake,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { Avatar } from "./avatar";
import { AppSelect } from "./app-select";
import { ActionButton } from "./buttons";
import { EvidencePhoto } from "./evidence-photo";
import { StatusBadge } from "./status-badge";
import { useSessionProfile } from "./session-context";
import { useJams } from "./store";
import { Timeline, type TimelineItem, type TimelineTone } from "./timeline";
import { can } from "@/lib/auth/permissions";
import { dateTimeLabel, kg, rupiah } from "@/lib/jams/format";
import {
  evaluateDriverReadiness,
  latestFitForDriver,
} from "@/lib/jams/readiness";
import type { Order, TemperatureReading } from "@/lib/jams/types";

export function OrderDetail({ order }: { order: Order }) {
  const profile = useSessionProfile();
  const canManageOrders = can(profile.role, "order.manage");
  const canManagePayments = can(profile.role, "payment.manage");
  const {
    customers,
    drivers,
    vehicles,
    orderProofs,
    temperatureReadings,
    temperatureThresholds,
    cashReceipts,
    fitChecks,
    p2hChecks,
    today,
    assignOrder,
    setOrderStatus,
    verifyPayment,
    settleCash,
  } = useJams();
  const [pending, startTransition] = useTransition();
  const [driverId, setDriverId] = useState(order.driverId ?? "");
  const [issueNote, setIssueNote] = useState("");
  const effectiveDriverId = driverId || order.driverId || "";

  const customer = customers.find((item) => item.id === order.customerId);
  const driver = drivers.find((item) => item.id === order.driverId);
  const vehicle = vehicles.find((item) => item.id === order.vehicleId);
  const pickupProof = orderProofs.find(
    (proof) => proof.orderId === order.id && proof.type === "pickup",
  );
  const dropoffProof = orderProofs.find(
    (proof) => proof.orderId === order.id && proof.type === "dropoff",
  );
  const initialTemperature = temperatureReadings.find(
    (reading) => reading.orderId === order.id && reading.stage === "awal",
  );
  const arrivalTemperature = temperatureReadings.find(
    (reading) => reading.orderId === order.id && reading.stage === "tiba",
  );
  const activeThreshold = temperatureThresholds.find(
    (threshold) => threshold.service === order.service && !threshold.effectiveTo,
  );
  const cashReceipt = cashReceipts.find(
    (receipt) => receipt.orderId === order.id,
  );
  const availableDrivers = drivers
    .map((item) => ({
      driver: item,
      readiness: evaluateDriverReadiness({
        driver: item,
        vehicles,
        fitChecks,
        p2hChecks,
        today,
      }),
    }))
    .filter(({ readiness }) => readiness.ready);
  const driverOptions = availableDrivers.map(({ driver: item, readiness }) => ({
    value: item.id,
    label: item.name,
    description: [item.area, readiness.vehicle?.plate]
      .filter(Boolean)
      .join(" · "),
  }));
  const issueResumeTarget: Order["status"] | null =
    order.status !== "Bermasalah"
      ? null
      : pickupProof && !dropoffProof
        ? "Pengantaran"
        : !pickupProof && order.driverId
          ? "Pickup"
          : !pickupProof
            ? "Divalidasi"
            : null;
  const canAssign = ["Divalidasi", "Pickup", "Pengantaran"].includes(
    order.status,
  );
  const active = ["Menunggu", "Divalidasi", "Pickup", "Pengantaran"].includes(
    order.status,
  );
  const timelineItems: TimelineItem[] = [...order.timeline]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .map((event, index) => {
      const label = event.label.toLowerCase();
      const tone: TimelineTone = label.includes("batal")
        ? "error"
        : label.includes("kendala") || label.includes("bermasalah")
          ? "warning"
          : index === 0
            ? "latest"
            : "completed";

      return {
        id: `${event.at}-${event.label}-${index}`,
        title: event.label,
        description: event.detail,
        timestamp: event.at,
        actor: event.by,
        tone,
      };
    });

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
            {driver ? (
              <StatusBadge
                value={
                  latestFitForDriver(fitChecks, driver.id, today)?.passed
                    ? "Lulus"
                    : "Belum"
                }
                kind="fit"
              />
            ) : null}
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
              <AppSelect
                value={effectiveDriverId}
                onChange={setDriverId}
                options={driverOptions}
                placeholder={
                  driverOptions.length
                    ? "Pilih driver…"
                    : "Belum ada driver siap hari ini"
                }
                size="sm"
                aria-label="Pilih driver"
                disabled={pending}
                className="h-8 min-w-0 flex-1 rounded-lg"
              />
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

        <section className="rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-ink-soft">
              Bukti &amp; pemeriksaan lapangan
            </span>
            {order.actualWeightKg != null &&
            Math.abs(order.actualWeightKg - order.weightKg) > 0.001 ? (
              <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[9px] font-medium text-[#a87a1c]">
                Selisih berat
              </span>
            ) : null}
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <EvidenceTile
              title="Bukti pickup"
              photoUrl={pickupProof?.photoUrl}
              lines={
                pickupProof
                  ? [
                      `Berat aktual ${kg(pickupProof.actualWeightKg ?? 0)}`,
                      `Dipesan ${kg(order.weightKg)}`,
                      dateTimeLabel(pickupProof.createdAt),
                      ...(pickupProof.note ? [pickupProof.note] : []),
                    ]
                  : ["Belum ada bukti pickup dari driver."]
              }
            />
            <EvidenceTile
              title="Bukti drop-off"
              photoUrl={dropoffProof?.photoUrl}
              lines={
                dropoffProof
                  ? [
                      `Diterima oleh ${dropoffProof.recipientName ?? "-"}`,
                      dateTimeLabel(dropoffProof.createdAt),
                      ...(dropoffProof.note ? [dropoffProof.note] : []),
                    ]
                  : ["Belum ada bukti serah terima dari driver."]
              }
            />
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <TemperatureSummary
              label="Suhu awal"
              reading={initialTemperature}
            />
            <TemperatureSummary
              label="Suhu tiba"
              reading={arrivalTemperature}
            />
          </div>

          {cashReceipt ? (
            <div className="mt-2.5 rounded-lg bg-[#f8fbfa] px-3 py-2.5 text-[10px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-ink-soft">
                  Uang diterima driver
                </span>
                <b className="text-[11px]">{rupiah(cashReceipt.amount)}</b>
              </div>
              <p className="mt-1 text-ink-muted">
                Titik {cashReceipt.collectionPoint} · {dateTimeLabel(cashReceipt.receivedAt)}
                {cashReceipt.amount !== order.fare
                  ? ` · selisih ${rupiah(Math.abs(cashReceipt.amount - order.fare))}`
                  : " · sesuai tagihan"}
                {cashReceipt.reconciledAt ? " · sudah direkonsiliasi Finance" : ""}
              </p>
              {cashReceipt.note ? (
                <p className="mt-1 text-ink-muted">{cashReceipt.note}</p>
              ) : null}
            </div>
          ) : null}
        </section>

        <Timeline
          items={timelineItems}
          title="Riwayat status"
          description="Jejak audit setiap perubahan order, driver, dan pembayaran."
        />

        <section className="flex items-center justify-between rounded-xl border border-line px-3.5 py-3">
          <div className="flex items-center gap-2 text-[11px] text-ink-muted">
            <Snowflake className="size-3.5 text-[#3974d9]" />
            {activeThreshold
              ? `Ambang ${order.service} ${activeThreshold.minC} s.d. ${activeThreshold.maxC}°C`
              : `Batas suhu ${order.service} belum diatur admin`}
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
              <p className="rounded-lg bg-[#f8fbfa] px-3 py-2 text-center text-[10px] leading-relaxed text-ink-muted">
                Driver mengonfirmasi pickup dengan foto barang, berat aktual,
                dan suhu awal dari aplikasi. Admin tidak dapat melewati bukti.
              </p>
            ) : null}
            {order.status === "Pengantaran" ? (
              <p className="rounded-lg bg-[#f8fbfa] px-3 py-2 text-center text-[10px] leading-relaxed text-ink-muted">
                Driver mengonfirmasi drop-off dengan foto serah terima, nama
                penerima, dan suhu tiba dari aplikasi.
              </p>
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
            {order.status === "Bermasalah" ? (
              <div className="rounded-xl border border-[#f3e4c2] bg-[#fffaf0] p-3">
                <p className="text-[10px] leading-relaxed font-medium text-[#7a6329]">
                  Tinjau kendala sebelum melanjutkan. Tuliskan alasan
                  peninjauan; status tidak dapat dipulihkan tanpa catatan.
                </p>
                <textarea
                  value={issueNote}
                  onChange={(event) => setIssueNote(event.target.value)}
                  rows={2}
                  maxLength={1000}
                  className="mt-2 w-full resize-none rounded-lg border border-[#e8d5a8] bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  placeholder="Alasan peninjauan kendala (wajib)"
                />
                <div className="mt-2 flex flex-col gap-2">
                  {issueResumeTarget ? (
                    <ActionButton
                      variant="primary"
                      className="w-full"
                      disabled={pending || !issueNote.trim()}
                      onClick={() =>
                        startTransition(async () => {
                          const ok = await setOrderStatus(
                            order.id,
                            issueResumeTarget,
                            issueNote.trim(),
                          );
                          if (ok) setIssueNote("");
                        })
                      }
                    >
                      <Truck /> Lanjutkan ke{" "}
                      {issueResumeTarget === "Pengantaran"
                        ? "pengantaran"
                        : issueResumeTarget === "Pickup"
                          ? "pickup"
                          : "validasi"}
                    </ActionButton>
                  ) : null}
                  <ActionButton
                    variant="danger"
                    className="w-full"
                    disabled={pending || !issueNote.trim()}
                    onClick={() =>
                      startTransition(async () => {
                        const ok = await setOrderStatus(
                          order.id,
                          "Dibatalkan",
                          issueNote.trim(),
                        );
                        if (ok) setIssueNote("");
                      })
                    }
                  >
                    <X /> Batalkan order
                  </ActionButton>
                </div>
              </div>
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
                if (order.method === "COD") {
                  await settleCash(order.id);
                } else {
                  await verifyPayment(order.id);
                }
              })
            }
          >
            <Wallet />
            {order.method === "COD"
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

function EvidenceTile({
  title,
  photoUrl,
  lines,
}: {
  title: string;
  photoUrl?: string;
  lines: string[];
}) {
  return (
    <div className="rounded-lg bg-[#f8fbfa] p-2.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-semibold text-ink-soft">{title}</span>
        <EvidencePhoto url={photoUrl} label={title} />
      </div>
      <div className="mt-1.5 space-y-0.5 text-[10px] leading-relaxed text-ink-muted">
        {lines.map((line, index) => (
          <p key={`${line}-${index}`}>{line}</p>
        ))}
      </div>
    </div>
  );
}

function TemperatureSummary({
  label,
  reading,
}: {
  label: string;
  reading?: TemperatureReading;
}) {
  if (!reading) {
    return (
      <div className="rounded-lg border border-dashed border-line px-3 py-2 text-[10px] text-ink-muted">
        {label}: belum dicatat
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#f8fbfa] px-3 py-2.5 text-[10px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-ink-soft">{label}</span>
        <div className="flex items-center gap-1.5">
          <b className={reading.isDeviation ? "text-danger" : "text-brand-deep"}>
            {reading.tempC}°C
          </b>
          <EvidencePhoto
            url={reading.photoUrl}
            label={`Foto termometer ${label}`}
            className="size-7"
          />
        </div>
      </div>
      <p className="mt-1 text-ink-muted">
        Ambang {reading.minC} s.d. {reading.maxC}°C ·{" "}
        {reading.isDeviation ? "Menyimpang" : "Sesuai"}
        {reading.decision
          ? ` · ${reading.decision} admin`
          : reading.isDeviation
            ? " · menunggu keputusan"
            : ""}
      </p>
      {reading.decisionNote ? (
        <p className="mt-1 text-ink-muted">Catatan admin: {reading.decisionNote}</p>
      ) : null}
    </div>
  );
}
