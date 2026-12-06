"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  CircleDollarSign,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  Package,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import { StatCard } from "./ui-kit";
import { useJams } from "./store";
import { customerStats } from "@/lib/jams/data";
import { percent, rupiah, rupiahCompact } from "@/lib/jams/format";
import { chartColors } from "@/lib/jams/status";

const revenue7 = [
  { day: "Sen", value: 820_000 },
  { day: "Sel", value: 760_000 },
  { day: "Rab", value: 910_000 },
  { day: "Kam", value: 680_000 },
  { day: "Jum", value: 1_120_000 },
  { day: "Sab", value: 1_340_000 },
  { day: "Min", value: 980_000 },
];

const revenue30 = [
  { day: "Minggu 1", value: 4_850_000 },
  { day: "Minggu 2", value: 5_320_000 },
  { day: "Minggu 3", value: 4_980_000 },
  { day: "Minggu 4", value: 6_120_000 },
];

export function ReportsView() {
  const { orders, payments, customers } = useJams();
  const [period, setPeriod] = useState("7");

  const received = payments
    .filter((payment) => payment.status === "Lunas")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const completed = orders.filter((order) => order.status === "Selesai");
  const avgOrder = completed.length
    ? Math.round(completed.reduce((sum, order) => sum + order.fare, 0) / completed.length)
    : 0;

  const serviceMix = (["Frozen", "Chilled"] as const).map((service, index) => ({
    name: service,
    value: orders.filter((order) => order.service === service).length,
    color: [chartColors.blue, chartColors.brand][index],
  }));

  const topCustomers = [...customers]
    .map((customer) => ({ customer, stats: customerStats(customer.id, orders) }))
    .sort((a, b) => b.stats.spend - a.stats.spend)
    .slice(0, 5);

  const data = period === "7" ? revenue7 : revenue30;

  return (
    <>
      <PageHeader
        title="Laporan"
        description="Ringkasan performa operasional dan rekap siap ekspor."
        actions={
          <>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              aria-label="Periode laporan"
              className="h-9 rounded-full border border-line-strong bg-white px-3 text-[11px] text-ink-soft outline-none focus:border-brand"
            >
              <option value="7">7 hari terakhir</option>
              <option value="30">30 hari terakhir</option>
            </select>
            <ActionButton
              variant="primary"
              onClick={() =>
                toast.success("Laporan disiapkan", {
                  description: "Ringkasan operasional siap diunduh dalam format PDF.",
                })
              }
            >
              <Download /> Unduh laporan
            </ActionButton>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Pendapatan diterima" value={rupiah(received)} hint={`${payments.filter((p) => p.status === "Lunas").length} transaksi lunas`} icon={CircleDollarSign} tone="teal" />
        <StatCard label="Total order" value={orders.length} hint="Semua status" icon={Package} tone="blue" />
        <StatCard label="Rata-rata order" value={rupiah(avgOrder)} hint="Order selesai" icon={TrendingUp} tone="amber" />
        <StatCard label="Tingkat keberhasilan" value={`${percent(completed.length, orders.length)}%`} hint="Order selesai" icon={BarChart3} tone="grape" />
      </section>

      <section className="mt-3 grid gap-3 xl:mt-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)]">
        <Panel className="min-w-0">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Tren pendapatan</h2>
              <p className="mt-0.5 text-[10px] text-ink-muted">
                Nilai tagihan order yang tercatat
              </p>
            </div>
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-semibold text-brand-deep">
              {rupiahCompact(data.reduce((sum, item) => sum + item.value, 0))}
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartColors.brand} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={chartColors.brand} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#eef2f1" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#8e9996" }}
                  dy={6}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tick={{ fontSize: 10, fill: "#98a39e" }}
                  tickFormatter={(value) => rupiahCompact(Number(value)).replace("Rp ", "")}
                />
                <Tooltip
                  formatter={(value) => [rupiah(Number(value)), "Pendapatan"]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #edf0f1",
                    fontSize: 11,
                    boxShadow: "0 8px 24px rgba(16,42,37,0.08)",
                  }}
                  cursor={{ stroke: "#cfe0da" }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={chartColors.brand}
                  strokeWidth={2.5}
                  fill="url(#reportArea)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Komposisi layanan</h2>
          <p className="mt-0.5 text-[10px] text-ink-muted">Distribusi order berdasarkan suhu</p>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-[150px] w-[150px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={serviceMix}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="62%"
                    outerRadius="92%"
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={2}
                    stroke="#fff"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {serviceMix.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} order`, ""]}
                    contentStyle={{ borderRadius: 10, border: "1px solid #edf0f1", fontSize: 11 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {serviceMix.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <i className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <div>
                    <span className="block text-[10px] text-ink-muted">{item.name}</span>
                    <b className="text-[12px]">{item.value} order</b>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </section>

      <section className="mt-3 grid gap-3 xl:mt-4 xl:grid-cols-2">
        <Panel>
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Customer teratas</h2>
          <div className="mt-3 space-y-2.5">
            {topCustomers.map(({ customer, stats }, index) => (
              <div key={customer.id} className="flex items-center gap-2.5">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f4f6f9] text-[10px] font-semibold text-ink-soft">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[11px] font-medium">{customer.name}</b>
                  <span className="text-[9px] text-ink-muted">
                    {stats.completed} order selesai · {customer.area}
                  </span>
                </div>
                <b className="text-[11px]">{rupiah(stats.spend)}</b>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-0">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Katalog laporan</h2>
            <p className="mt-0.5 text-[10px] text-ink-muted">
              Unduh rekap operasional sesuai kebutuhan
            </p>
          </div>
          <div className="divide-y divide-line">
            {[
              { icon: FileText, title: "Rekap order harian", detail: "Order, tarif, status, dan driver", tone: "bg-brand-soft text-brand-deep" },
              { icon: CircleDollarSign, title: "Rekonsiliasi pembayaran", detail: "Transfer, QRIS, dan setoran COD", tone: "bg-info-soft text-info" },
              { icon: ClipboardList, title: "Fit to Work & P2H", detail: "Hasil pemeriksaan driver dan unit", tone: "bg-warn-soft text-[#a87a1c]" },
              { icon: FileSpreadsheet, title: "Log suhu cold chain", detail: "Riwayat pemeriksaan dan penyimpangan", tone: "bg-grape-soft text-grape" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-2.5 px-4 py-3">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${item.tone}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-[11px] font-medium">{item.title}</b>
                    <span className="block truncate text-[9px] text-ink-muted">{item.detail}</span>
                  </div>
                  <ActionButton
                    variant="ghost"
                    className="h-7 px-2 text-[10px]"
                    onClick={() =>
                      toast.success(`${item.title} diunduh`, {
                        description: "Prototype: file contoh tidak benar-benar dibuat.",
                      })
                    }
                  >
                    <Download className="size-3" /> Unduh
                  </ActionButton>
                </div>
              );
            })}
          </div>
        </Panel>
      </section>
    </>
  );
}
