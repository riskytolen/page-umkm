"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CircleCheck,
  Download,
  Package,
  Thermometer,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { CreateOrderDialog } from "@/components/jams/create-order-dialog";
import { AppDatePicker } from "@/components/jams/app-date-picker";
import { StatusDonut, PaymentTrend } from "@/components/jams/dashboard-charts";
import { ActionButton } from "@/components/jams/buttons";
import { MetricCard } from "@/components/jams/metric-card";
import { PageHeader, Panel, PanelHeader } from "@/components/jams/panel";
import { StatusBadge } from "@/components/jams/status-badge";
import { useSessionProfile } from "@/components/jams/session-context";
import { useJams } from "@/components/jams/store";
import { can } from "@/lib/auth/permissions";
import { TEMPERATURE_CHECKS } from "@/lib/jams/data";
import { jakartaDateKey, percent, rupiah, rupiahCompact, timeLabel } from "@/lib/jams/format";
import {
  latestFitForDriver,
  latestP2hForVehicle,
} from "@/lib/jams/readiness";

export default function DashboardPage() {
  const { orders, drivers, vehicles, payments, fitChecks, p2hChecks, today } =
    useJams();
  const profile = useSessionProfile();
  const canCreateOrder = can(profile.role, "order.manage");
  const [date, setDate] = useState(today);

  const scopedOrders = orders.filter(
    (order) => jakartaDateKey(order.createdAt) === date,
  );
  const inDelivery = scopedOrders.filter(
    (order) => order.status === "Pickup" || order.status === "Pengantaran",
  );
  const completed = scopedOrders.filter((order) => order.status === "Selesai");
  const received = payments
    .filter(
      (payment) =>
        payment.status === "Lunas" && jakartaDateKey(payment.date) === date,
    )
    .reduce((sum, payment) => sum + payment.amount, 0);

  const chartSlices = (source: typeof orders) => [
    {
      name: "Selesai",
      value: source.filter((order) => order.status === "Selesai").length,
      color: "#42c1a6",
    },
    {
      name: "Dalam proses",
      value: source.filter((order) =>
        ["Divalidasi", "Pickup", "Pengantaran"].includes(order.status),
      ).length,
      color: "#3983f9",
    },
    {
      name: "Menunggu",
      value: source.filter((order) => order.status === "Menunggu").length,
      color: "#f9bd35",
    },
    {
      name: "Bermasalah",
      value: source.filter((order) =>
        ["Bermasalah", "Dibatalkan"].includes(order.status),
      ).length,
      color: "#ef8f6b",
    },
  ];

  const latest = (scopedOrders.length ? scopedOrders : orders).slice(0, 5);

  const fitPassed = drivers.filter(
    (driver) => latestFitForDriver(fitChecks, driver.id, today)?.passed,
  ).length;
  const p2hPassed = vehicles.filter((vehicle) => {
    const check = latestP2hForVehicle(p2hChecks, vehicle.id, today);
    return Boolean(check && !check.blocked);
  }).length;
  const liveOrderIds = new Set(orders.map((order) => order.id));
  const temperatureChecks = TEMPERATURE_CHECKS.filter((check) =>
    liveOrderIds.has(check.orderId),
  );
  const tempPassed = temperatureChecks.filter(
    (check) => check.status === "Sesuai",
  ).length;
  const tempTotal = temperatureChecks.length;
  const coldPercent = percent(tempPassed, tempTotal);

  return (
    <>
      <PageHeader
        title="Dashboard Overview"
        description="Ringkasan operasional Same Day Delivery UMKM."
        actions={
          <>
            <AppDatePicker
              value={date}
              onChange={setDate}
              today={today}
              aria-label="Tanggal laporan"
              className="w-[152px]"
              triggerClassName="rounded-full border-line-strong"
            />
            <ActionButton
              variant="outline"
              onClick={() =>
                toast.success("Export dimulai", {
                  description: `Ringkasan operasional ${date} disiapkan sebagai file Excel.`,
                })
              }
            >
              <Download />
              Export
            </ActionButton>
            {canCreateOrder ? <CreateOrderDialog /> : null}
          </>
        }
      />

      <section className="grid grid-cols-2 gap-[10px] min-[850px]:grid-cols-4 xl:gap-4">
        <MetricCard
          label="Total order"
          value={scopedOrders.length}
          trend="↗ 12%"
          trendLabel="vs kemarin"
          tone="teal"
          icon={Package}
        />
        <MetricCard
          label="Dalam pengantaran"
          value={inDelivery.length}
          trend={`${drivers.filter((driver) => driver.status === "Aktif").length} aktif`}
          trendLabel="driver"
          tone="blue"
          icon={Truck}
        />
        <MetricCard
          label="Order selesai"
          value={completed.length}
          trend="↗ 8%"
          trendLabel="vs kemarin"
          tone="amber"
          icon={CircleCheck}
        />
        <MetricCard
          label="Pembayaran diterima"
          value={rupiahCompact(received)}
          trend="↗ 15%"
          trendLabel="vs kemarin"
          tone="grape"
          icon={Wallet}
        />
      </section>

      <section className="mt-3 grid gap-3 min-[850px]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] xl:mt-4 xl:grid-cols-[minmax(285px,0.92fr)_minmax(0,1.65fr)] xl:gap-4">
        <StatusDonut todaySlices={chartSlices(scopedOrders)} weekSlices={chartSlices(orders)} />
        <PaymentTrend orders={orders} payments={payments} today={today} />
      </section>

      <section className="mt-3 grid gap-3 min-[1100px]:grid-cols-[minmax(0,1.65fr)_minmax(250px,0.92fr)] xl:mt-4 xl:gap-4">
        <Panel>
          <PanelHeader
            title="Order Terbaru"
            action={
              <Link
                href="/order"
                className="text-[12px] font-semibold text-brand-deep hover:underline"
              >
                Lihat semua →
              </Link>
            }
            className="mb-1"
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px] whitespace-nowrap">
              <thead>
                <tr>
                  {["ID Order", "Customer", "Tarif", "Status"].map((head, index) => (
                    <th
                      key={head}
                      className={`bg-[#f7f9f9] px-2.5 py-2.5 text-left text-[11px] font-medium text-[#96a09d] ${
                        index === 0 ? "rounded-l-md" : ""
                      } ${index === 3 ? "rounded-r-md" : ""}`}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {latest.map((order) => (
                  <tr key={order.id} className="border-b border-[#f0f2f2] last:border-0">
                    <td className="px-2.5 py-3.5">
                      <Link
                        href={`/order/${order.id}`}
                        className="font-semibold text-[#34433f] hover:text-brand-deep"
                      >
                        {order.id}
                      </Link>
                      <span className="mt-0.5 block text-[10px] font-normal text-ink-muted">
                        {timeLabel(order.createdAt)}
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5">
                      <span className="block font-medium">{order.customerName}</span>
                      <span className="mt-0.5 block text-[10px] text-ink-muted">
                        {order.recipient.zone}
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5 font-medium">{rupiah(order.fare)}</td>
                    <td className="px-2.5 py-3.5">
                      <StatusBadge value={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Kesiapan Operasional"
            action={<span className="text-[11px] text-ink-muted">Hari ini</span>}
            className="mb-1"
          />
          <HealthRow
            icon={<UserRound className="size-[18px]" />}
            title="Fit to Work"
            detail="Driver lolos pemeriksaan"
            value={`${fitPassed}/${drivers.length}`}
          />
          <HealthRow
            icon={<Truck className="size-[18px]" />}
            title="P2H Kendaraan"
            detail="Unit siap beroperasi"
            value={`${p2hPassed}/${vehicles.length}`}
          />
          <HealthRow
            icon={<Thermometer className="size-[18px]" />}
            title="Cold Chain"
            detail="Pemeriksaan suhu sesuai batas"
            value={`${tempPassed}/${tempTotal}`}
          />
          <div className="mt-1 border-t border-line pt-3 text-[11px] leading-relaxed text-[#8b9692]">
            {tempTotal ? (
              <>
                <b className="text-[#b1812a]">
                  {tempTotal - tempPassed} pemeriksaan suhu perlu ditinjau.
                </b>
                <br />
                Periksa detail pada menu{" "}
                <Link href="/laporan-suhu" className="font-medium text-brand-deep hover:underline">
                  Laporan Suhu
                </Link>
                .
              </>
            ) : (
              <>
                Belum ada pemeriksaan suhu untuk order yang tercatat. Modul{" "}
                <Link href="/laporan-suhu" className="font-medium text-brand-deep hover:underline">
                  Laporan Suhu
                </Link>{" "}
                masih berupa demo.
              </>
            )}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#f8fbfa] px-3 py-2.5 text-[10px] text-ink-muted">
            <ArrowUpRight className="size-3.5 text-brand-deep" />
            {tempTotal
              ? `Kepatuhan cold chain ${coldPercent}% hari ini`
              : "Cold chain menunggu data pemeriksaan"}
          </div>
        </Panel>
      </section>
    </>
  );
}

function HealthRow({
  icon,
  title,
  detail,
  value,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  value: string;
}) {
  return (
    <div className="my-3.5 flex items-center gap-2.5">
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#eff8f4] text-[#319e83]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <b className="text-[12px] font-semibold">{title}</b>
        <small className="mt-1 block text-[10px] text-ink-muted">{detail}</small>
      </div>
      <strong className="text-[13px] font-semibold">{value}</strong>
    </div>
  );
}
