"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Panel, PanelHeader } from "./panel";
import { dayLabel, jakartaDateKey, rupiah, rupiahCompact } from "@/lib/jams/format";
import { chartColors } from "@/lib/jams/status";
import type { Order, Payment } from "@/lib/jams/types";

export interface StatusSlice {
  name: string;
  value: number;
  color: string;
}

export function StatusDonut({ todaySlices, weekSlices }: { todaySlices: StatusSlice[]; weekSlices: StatusSlice[] }) {
  const [period, setPeriod] = useState("today");
  const slices = period === "today" ? todaySlices : weekSlices;
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <Panel className="min-w-0">
      <PanelHeader
        title="Analisis Status"
        action={
          <select
            aria-label="Periode status"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="h-8 rounded-[22px] border border-[#e7ecea] bg-white px-2.5 text-[11px] text-[#7e8b87] outline-none focus:border-brand"
          >
            <option value="today">Hari ini</option>
            <option value="week">7 hari</option>
          </select>
        }
        className="mb-2"
      />
      <div className="flex min-h-[204px] items-center justify-between gap-3 xl:min-h-[235px]">
        <div className="relative aspect-square w-[52%] max-w-[207px] shrink-0 sm:w-[57%]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices.filter((slice) => slice.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius="68%"
                outerRadius="94%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={1.5}
                stroke="#ffffff"
                strokeWidth={2}
                isAnimationActive={false}
              >
                {slices
                  .filter((slice) => slice.value > 0)
                  .map((slice) => (
                    <Cell key={slice.name} fill={slice.color} />
                  ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`${value} order`, ""]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #edf0f1",
                  fontSize: 11,
                  boxShadow: "0 8px 24px rgba(16,42,37,0.08)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[25px] leading-none tracking-[-1px]">{total}</b>
            <span className="mt-1 text-[10px] text-ink-muted">Total order</span>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-4">
          {slices.map((slice) => (
            <div key={slice.name} className="flex items-start gap-2">
              <i
                className="mt-1 size-[9px] shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <div className="min-w-0">
                <small className="block text-[11px] whitespace-nowrap text-ink-muted">
                  {slice.name}
                </small>
                <b className="mt-0.5 block text-[14px] font-semibold">{slice.value}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00+07:00`);
  date.setUTCDate(date.getUTCDate() + days);
  return jakartaDateKey(date);
}

function buildPaymentSeries(
  orders: Order[],
  payments: Payment[],
  today: string,
  startOffset: number,
) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const key = shiftDate(today, startOffset + index);
    return {
      key,
      day: dayLabel(`${key}T12:00:00+07:00`),
      tagihan: 0,
      diterima: 0,
    };
  });
  const byDate = new Map(days.map((day) => [day.key, day]));

  for (const order of orders) {
    if (order.status === "Dibatalkan") continue;
    const bucket = byDate.get(jakartaDateKey(order.createdAt));
    if (bucket) bucket.tagihan += order.fare;
  }

  for (const payment of payments) {
    if (payment.status !== "Lunas") continue;
    const paidAt = payment.paidAt ?? payment.date;
    const bucket = byDate.get(jakartaDateKey(paidAt));
    if (bucket) bucket.diterima += payment.amount;
  }

  return days;
}

export function PaymentTrend({
  orders,
  payments,
  today,
}: {
  orders: Order[];
  payments: Payment[];
  today: string;
}) {
  const [period, setPeriod] = useState("current");
  const data = useMemo(
    () =>
      period === "current"
        ? buildPaymentSeries(orders, payments, today, -6)
        : buildPaymentSeries(orders, payments, today, -13),
    [orders, payments, today, period],
  );
  const totalBilled = useMemo(
    () => data.reduce((sum, item) => sum + item.tagihan, 0),
    [data],
  );

  return (
    <Panel className="min-w-0">
      <PanelHeader
        title="Tren Pembayaran"
        action={
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 text-[11px] text-ink-muted sm:flex">
              <span className="flex items-center gap-1.5">
                <i className="size-[9px] rounded-[2px] bg-[#b1e7da]" /> Tagihan
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-[9px] rounded-[2px] bg-[#5acbb2]" /> Diterima
              </span>
            </div>
            <select
              aria-label="Periode pembayaran"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="h-8 rounded-[22px] border border-[#e7ecea] bg-white px-2.5 text-[11px] text-[#7e8b87] outline-none focus:border-brand"
            >
              <option value="current">7 hari terakhir</option>
              <option value="previous">7 hari sebelumnya</option>
            </select>
          </div>
        }
        className="mb-3"
      />
      <div className="mb-1 flex items-baseline gap-2">
        <span className="text-[18px] font-semibold tracking-[-0.5px]">
          {rupiah(totalBilled)}
        </span>
        <span className="text-[10px] text-ink-muted">total tagihan periode ini</span>
      </div>
      <div className="h-[190px] w-full xl:h-[215px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={3} barCategoryGap="26%" margin={{ top: 8, left: 0, right: 0, bottom: 0 }}>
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
              width={46}
              tick={{ fontSize: 10, fill: "#98a39e" }}
              tickFormatter={(value) => rupiahCompact(Number(value)).replace("Rp ", "")}
            />
            <Tooltip
              cursor={{ fill: "#f7faf9" }}
              formatter={(value, name) => [
                rupiah(Number(value)),
                name === "tagihan" ? "Tagihan" : "Diterima",
              ]}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid #edf0f1",
                fontSize: 11,
                boxShadow: "0 8px 24px rgba(16,42,37,0.08)",
              }}
            />
            <Bar
              dataKey="tagihan"
              fill="#b3e7dc"
              radius={[8, 8, 2, 2]}
              maxBarSize={42}
              isAnimationActive={false}
            />
            <Bar
              dataKey="diterima"
              fill={chartColors.brandStrong}
              radius={[8, 8, 2, 2]}
              maxBarSize={42}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
