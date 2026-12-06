"use client";

import { useMemo, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  Download,
  Snowflake,
  Thermometer,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, EmptyState, FilterTabs, SearchField, StatCard, tdClass } from "./ui-kit";
import { useJams } from "./store";
import { DRIVERS, TEMPERATURE_CHECKS } from "@/lib/jams/data";
import { percent, temp, timeLabel } from "@/lib/jams/format";
import type { ServiceType } from "@/lib/jams/types";
import { serviceTemperature } from "@/lib/jams/status";

export function TemperatureView() {
  const { orders } = useJams();
  const [tab, setTab] = useState<"Semua" | "Sesuai" | "Menyimpang">("Semua");
  const [service, setService] = useState<"Semua" | ServiceType>("Semua");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return TEMPERATURE_CHECKS.filter((check) => {
      if (tab !== "Semua" && check.status !== tab) return false;
      if (service !== "Semua" && check.service !== service) return false;
      if (!term) return true;
      const driver = DRIVERS.find((item) => item.id === check.driverId);
      return [check.orderId, check.id, driver?.name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [tab, service, query]);

  const compliant = TEMPERATURE_CHECKS.filter((check) => check.status === "Sesuai").length;
  const deviations = TEMPERATURE_CHECKS.filter((check) => check.status === "Menyimpang").length;
  const coldChainOrders = orders.length;
  const compliance = percent(compliant, TEMPERATURE_CHECKS.length);

  return (
    <>
      <PageHeader
        title="Laporan Suhu"
        description="Log pemeriksaan cold chain pada pickup dan drop-off."
        actions={
          <ActionButton
            variant="outline"
            onClick={() =>
              toast.success("Log suhu diekspor", {
                description: `${filtered.length} pemeriksaan disiapkan sebagai CSV.`,
              })
            }
          >
            <Download /> Export log
          </ActionButton>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Total pemeriksaan" value={TEMPERATURE_CHECKS.length} hint={`${coldChainOrders} order cold chain`} icon={Thermometer} tone="teal" />
        <StatCard label="Sesuai ambang" value={compliant} hint="Tidak ada penyimpangan" icon={CircleCheck} tone="blue" />
        <StatCard label="Menyimpang" value={deviations} hint="Perlu tindak lanjut" icon={CircleAlert} tone="danger" />
        <StatCard label="Kepatuhan" value={`${compliance}%`} hint="Target minimal 95%" icon={Snowflake} tone="amber" />
      </section>

      <section className="mt-3 grid gap-3 xl:mt-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,0.9fr)]">
        <Panel className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Ambang suhu layanan</h2>
          <p className="mt-1 text-[10px] text-ink-muted">
            Pemeriksaan di luar ambang otomatis ditandai dan masuk antrean tinjauan admin.
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {(["Frozen", "Chilled"] as ServiceType[]).map((item) => (
              <div key={item} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between">
                  <StatusBadge value={item} kind="service" dot={false} />
                  <Snowflake className="size-3.5 text-ink-muted" />
                </div>
                <b className="mt-2 block text-[16px] font-semibold tracking-[-0.4px]">
                  {serviceTemperature[item]}
                </b>
                <span className="mt-0.5 block text-[9px] text-ink-muted">
                  {item === "Frozen" ? "Wajib box pendingin" : "Box dingin + ice gel"}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">Kepatuhan per layanan</h2>
          <div className="mt-3 space-y-3">
            {(["Frozen", "Chilled"] as ServiceType[]).map((item) => {
              const checks = TEMPERATURE_CHECKS.filter((check) => check.service === item);
              const ok = checks.filter((check) => check.status === "Sesuai").length;
              const value = percent(ok, checks.length);
              return (
                <div key={item}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-ink-soft">{item}</span>
                    <span className="font-medium">
                      {checks.length ? `${ok}/${checks.length} · ${value}%` : "Belum ada data"}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eef3f1]">
                    <div
                      className={`h-full rounded-full ${value >= 95 ? "bg-brand" : "bg-[#ef9a57]"}`}
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 border-t border-line pt-2.5 text-[10px] leading-relaxed text-ink-muted">
            Penyimpangan terbaru: SDD-0022 tercatat 8°C pada tahap drop-off (frozen).
          </p>
        </Panel>
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "Semua", label: "Semua", count: TEMPERATURE_CHECKS.length },
              { value: "Sesuai", label: "Sesuai", count: compliant },
              { value: "Menyimpang", label: "Menyimpang", count: deviations },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={service}
              onChange={(event) => setService(event.target.value as "Semua" | ServiceType)}
              aria-label="Filter layanan"
              className="h-9 rounded-full border border-line-strong bg-white px-3 text-[11px] text-ink-soft outline-none focus:border-brand"
            >
              <option value="Semua">Semua layanan</option>
              <option value="Frozen">Frozen</option>
              <option value="Chilled">Chilled</option>
            </select>
            <SearchField value={query} onChange={setQuery} placeholder="Cari order atau driver..." />
          </div>
        </div>

        <DataTable head={["Waktu", "Order", "Driver", "Layanan", "Tahap", "Suhu", "Ambang", "Status", "Catatan"]} minWidth={980}>
          {filtered.map((check) => {
            const driver = DRIVERS.find((item) => item.id === check.driverId);
            const isDeviation = check.status === "Menyimpang";
            return (
              <tr key={check.id} className={isDeviation ? "bg-[#fffaf8] hover:bg-[#fff5f2]" : "hover:bg-[#f8fbfa]"}>
                <td className={tdClass}>
                  <span className="block font-medium">{timeLabel(check.checkedAt)}</span>
                  <span className="mt-0.5 block text-[9px] text-ink-muted">{check.id}</span>
                </td>
                <td className={tdClass}>
                  <span className="font-semibold text-[#34433f]">{check.orderId}</span>
                </td>
                <td className={tdClass}>{driver?.name}</td>
                <td className={tdClass}>
                  <StatusBadge value={check.service} kind="service" dot={false} />
                </td>
                <td className={tdClass}>{check.stage}</td>
                <td className={tdClass}>
                  <b className={isDeviation ? "font-semibold text-danger" : "font-semibold text-brand-deep"}>
                    {temp(check.tempC)}
                  </b>
                </td>
                <td className={tdClass}>
                  <span className="text-[10px] text-ink-muted">
                    {temp(check.minC)} – {temp(check.maxC)}
                  </span>
                </td>
                <td className={tdClass}>
                  <StatusBadge value={check.status} kind={isDeviation ? "fit" : "p2h"} />
                </td>
                <td className={`${tdClass} max-w-[240px]`}>
                  <span className="block truncate text-[10px] text-ink-muted">
                    {check.note ?? "—"}
                  </span>
                </td>
              </tr>
            );
          })}
        </DataTable>
        {!filtered.length ? (
          <EmptyState
            title="Tidak ada pemeriksaan"
            description="Ubah filter status, layanan, atau kata kunci pencarian."
          />
        ) : null}
      </Panel>
    </>
  );
}
