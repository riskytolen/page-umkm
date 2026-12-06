"use client";

import { useState } from "react";
import {
  CircleAlert,
  ClipboardCheck,
  HeartPulse,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, FilterTabs, StatCard, tdClass } from "./ui-kit";
import { DRIVER_CHECKS, DRIVERS, VEHICLE_CHECKS, VEHICLES } from "@/lib/jams/data";
import { timeLabel } from "@/lib/jams/format";
import type { DriverCheck } from "@/lib/jams/types";

type Tab = "Driver" | "Kendaraan";

export function ComplianceView() {
  const [tab, setTab] = useState<Tab>("Driver");
  const [selected, setSelected] = useState<DriverCheck | null>(null);

  const driverPassed = DRIVER_CHECKS.filter((check) => check.status === "Lulus").length;
  const vehiclePassed = VEHICLE_CHECKS.filter((check) => check.status === "Lulus").length;

  return (
    <>
      <PageHeader
        title="P2H & Fit to Work"
        description="Pemeriksaan kesehatan driver dan kelayakan kendaraan sebelum beroperasi."
        actions={
          <ActionButton
            variant="outline"
            onClick={() =>
              toast.success("Pengingat dikirim", {
                description: "Driver dan PIC kendaraan diminta melengkapi pemeriksaan.",
              })
            }
          >
            <ClipboardCheck /> Minta pemeriksaan
          </ActionButton>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard
          label="Driver lulus"
          value={`${driverPassed}/${DRIVER_CHECKS.length}`}
          hint="Fit to Work hari ini"
          icon={HeartPulse}
          tone="teal"
        />
        <StatCard
          label="Driver perlu tinjauan"
          value={DRIVER_CHECKS.filter((check) => check.status !== "Lulus").length}
          hint="Termasuk belum check-in"
          icon={CircleAlert}
          tone="danger"
        />
        <StatCard
          label="Kendaraan lulus P2H"
          value={`${vehiclePassed}/${VEHICLE_CHECKS.length}`}
          hint="Siap beroperasi"
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Unit perlu perbaikan"
          value={VEHICLE_CHECKS.filter((check) => check.status === "Perlu perbaikan").length}
          hint="Tidak boleh jalan"
          icon={ShieldCheck}
          tone="amber"
        />
      </section>

      <div className="mt-3 flex items-start gap-2.5 rounded-panel border border-[#f3e4c2] bg-[#fffaf0] px-4 py-3 xl:mt-4">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#b1812a]" />
        <div className="text-[11px] leading-relaxed text-[#7a6329]">
          <b className="font-semibold">2 temuan perlu ditindaklanjuti.</b> Maya Sari tidak lolos
          Fit to Work (suhu 37,9°C) dan unit B 9012 DEF memerlukan perbaikan seal pintu box.
        </div>
        <ActionButton
          variant="ghost"
          className="ml-auto hidden h-7 shrink-0 px-2 text-[10px] sm:inline-flex"
          onClick={() => toast.info("Temuan dibuka pada daftar pemeriksaan")}
        >
          Tinjau
        </ActionButton>
      </div>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "Driver", label: "Fit to Work", count: DRIVER_CHECKS.length },
              { value: "Kendaraan", label: "P2H Kendaraan", count: VEHICLE_CHECKS.length },
            ]}
          />
        </div>

        {tab === "Driver" ? (
          <DataTable head={["Driver", "Waktu", "Suhu", "Tekanan darah", "Kelelahan", "Alkohol", "Status", "Catatan"]} minWidth={900}>
            {DRIVER_CHECKS.map((check) => {
              const driver = DRIVERS.find((item) => item.id === check.driverId);
              return (
                <tr
                  key={check.id}
                  className="cursor-pointer hover:bg-[#f8fbfa]"
                  onClick={() => setSelected(check)}
                >
                  <td className={tdClass}>
                    <b className="block font-semibold text-[#34433f]">{driver?.name}</b>
                    <span className="mt-0.5 block text-[9px] text-ink-muted">{check.id}</span>
                  </td>
                  <td className={tdClass}>{timeLabel(check.checkedAt)}</td>
                  <td className={tdClass}>
                    <span
                      className={
                        check.temperatureC >= 37.5
                          ? "font-medium text-danger"
                          : "font-medium text-brand-deep"
                      }
                    >
                      {check.temperatureC}°C
                    </span>
                  </td>
                  <td className={tdClass}>{check.bloodPressure}</td>
                  <td className={tdClass}>{check.fatigue}</td>
                  <td className={tdClass}>{check.alcohol}</td>
                  <td className={tdClass}>
                    <StatusBadge value={check.status} kind="fit" />
                  </td>
                  <td className={`${tdClass} max-w-[220px]`}>
                    <span className="block truncate text-[10px] text-ink-muted">
                      {check.note ?? "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : (
          <DataTable head={["Unit", "Waktu", "Rem", "Ban", "Lampu", "Pendingin", "Kebersihan", "Status", "Catatan"]} minWidth={980}>
            {VEHICLE_CHECKS.map((check) => {
              const vehicle = VEHICLES.find((item) => item.id === check.vehicleId);
              return (
                <tr key={check.id} className="hover:bg-[#f8fbfa]">
                  <td className={tdClass}>
                    <b className="block font-semibold text-[#34433f]">{vehicle?.plate}</b>
                    <span className="mt-0.5 block text-[9px] text-ink-muted">
                      {vehicle?.type} · {check.id}
                    </span>
                  </td>
                  <td className={tdClass}>{timeLabel(check.checkedAt)}</td>
                  {[check.brakes, check.tires, check.lights, check.cooling, check.cleanliness].map(
                    (ok, index) => (
                      <td key={index} className={tdClass}>
                        <span
                          className={
                            ok
                              ? "inline-flex items-center gap-1 text-[10px] font-medium text-brand-deep"
                              : "inline-flex items-center gap-1 text-[10px] font-medium text-danger"
                          }
                        >
                          {ok ? "Baik" : "Periksa"}
                        </span>
                      </td>
                    ),
                  )}
                  <td className={tdClass}>
                    <StatusBadge value={check.status} kind="p2h" />
                  </td>
                  <td className={`${tdClass} max-w-[200px]`}>
                    <span className="block truncate text-[10px] text-ink-muted">
                      {check.note ?? "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Panel>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#182a2750] p-4">
          <div className="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <b className="text-[15px]">Detail Fit to Work</b>
              <StatusBadge value={selected.status} kind="fit" />
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              {DRIVERS.find((driver) => driver.id === selected.driverId)?.name} ·{" "}
              {timeLabel(selected.checkedAt)}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
              <DetailTile label="Suhu tubuh" value={`${selected.temperatureC}°C`} />
              <DetailTile label="Tekanan darah" value={selected.bloodPressure} />
              <DetailTile label="Kelelahan" value={selected.fatigue} />
              <DetailTile label="Alkohol" value={selected.alcohol} />
            </div>
            {selected.note ? (
              <p className="mt-3 rounded-lg bg-[#fffaf0] px-3 py-2.5 text-[10px] leading-relaxed text-[#7a6329]">
                {selected.note}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <ActionButton variant="outline" onClick={() => setSelected(null)}>
                Tutup
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={() => {
                  toast.success("Pemeriksaan ditandai selesai ditinjau");
                  setSelected(null);
                }}
              >
                Tandai ditinjau
              </ActionButton>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function DetailTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#f8fbfa] px-3 py-2">
      <span className="block text-[9px] text-ink-muted">{label}</span>
      <b className="mt-0.5 block text-[11px] font-semibold">{value}</b>
    </div>
  );
}
