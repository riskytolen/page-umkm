"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Gauge,
  Snowflake,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { Avatar } from "./avatar";
import { CreateVehicleDialog } from "./create-vehicle-dialog";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, EmptyState, FilterTabs, SearchField, StatCard, tdClass } from "./ui-kit";
import { useJams } from "./store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { VEHICLE_CHECKS } from "@/lib/jams/data";
import { dateLabel } from "@/lib/jams/format";
import type { Vehicle } from "@/lib/jams/types";

export function VehiclesView() {
  const { vehicles, drivers, orders } = useJams();
  const [tab, setTab] = useState<"Semua" | "Lulus" | "Perlu perbaikan" | "Belum">("Semua");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = vehicles.find((vehicle) => vehicle.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      if (tab !== "Semua" && vehicle.p2h !== tab) return false;
      if (!term) return true;
      const driver = drivers.find((item) => item.vehicleId === vehicle.id);
      return [vehicle.plate, vehicle.type, driver?.name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [vehicles, drivers, tab, query]);

  return (
    <>
      <PageHeader
        title="Kendaraan"
        description="Armada, kapasitas, kesiapan P2H, dan jadwal perawatan."
        actions={<CreateVehicleDialog />}
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Total unit" value={vehicles.length} hint="Motor, van, pickup" icon={Truck} tone="teal" />
        <StatCard
          label="Cold chain"
          value={vehicles.filter((vehicle) => vehicle.coldChain).length}
          hint="Box berpendingin"
          icon={Snowflake}
          tone="blue"
        />
        <StatCard
          label="P2H lulus"
          value={vehicles.filter((vehicle) => vehicle.p2h === "Lulus").length}
          hint="Siap beroperasi"
          icon={Check}
          tone="amber"
        />
        <StatCard
          label="Perlu perbaikan"
          value={vehicles.filter((vehicle) => vehicle.p2h !== "Lulus").length}
          hint="Termasuk P2H belum diisi"
          icon={Wrench}
          tone="danger"
        />
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "Semua", label: "Semua", count: vehicles.length },
              { value: "Lulus", label: "Lulus", count: vehicles.filter((v) => v.p2h === "Lulus").length },
              { value: "Perlu perbaikan", label: "Perlu perbaikan", count: vehicles.filter((v) => v.p2h === "Perlu perbaikan").length },
              { value: "Belum", label: "Belum P2H", count: vehicles.filter((v) => v.p2h === "Belum").length },
            ]}
          />
          <SearchField value={query} onChange={setQuery} placeholder="Cari plat, tipe, driver..." />
        </div>

        <DataTable head={["Unit", "Tipe", "Kapasitas", "Cold chain", "P2H", "Odometer", "Servis berikutnya", "Driver", ""]} minWidth={980}>
          {filtered.map((vehicle) => {
            const driver = drivers.find((item) => item.vehicleId === vehicle.id);
            const activeOrders = orders.filter(
              (order) => order.vehicleId === vehicle.id && !["Selesai", "Dibatalkan"].includes(order.status),
            ).length;
            return (
              <tr
                key={vehicle.id}
                className="cursor-pointer hover:bg-[#f8fbfa]"
                onClick={() => setSelectedId(vehicle.id)}
              >
                <td className={tdClass}>
                  <span className="block font-semibold text-[#34433f]">{vehicle.plate}</span>
                  <span className="mt-0.5 block text-[10px] text-ink-muted">{activeOrders} order aktif</span>
                </td>
                <td className={tdClass}>{vehicle.type}</td>
                <td className={tdClass}>{vehicle.capacityKg} kg</td>
                <td className={tdClass}>
                  {vehicle.coldChain ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#3974d9]">
                      <Snowflake className="size-3" /> Ya
                    </span>
                  ) : (
                    <span className="text-[10px] text-ink-muted">Tidak</span>
                  )}
                </td>
                <td className={tdClass}>
                  <StatusBadge value={vehicle.p2h} kind="p2h" />
                </td>
                <td className={tdClass}>
                  <span className="flex items-center gap-1 text-[11px]">
                    <Gauge className="size-3 text-ink-muted" />
                    {vehicle.odometerKm.toLocaleString("id-ID")} km
                  </span>
                </td>
                <td className={tdClass}>
                  <span className="text-[11px]">
                    {vehicle.nextService ? dateLabel(vehicle.nextService) : "-"}
                  </span>
                </td>
                <td className={tdClass}>
                  {driver ? (
                    <span className="flex items-center gap-1.5">
                      <Avatar name={driver.name} size="xs" />
                      <span className="text-[11px]">{driver.name}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#a5aeac]">Belum ada</span>
                  )}
                </td>
                <td className={tdClass}>
                  <ActionButton
                    variant="ghost"
                    className="h-7 px-2 text-[10px]"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedId(vehicle.id);
                    }}
                  >
                    Detail
                  </ActionButton>
                </td>
              </tr>
            );
          })}
        </DataTable>
        {!filtered.length ? (
          <EmptyState
            title={vehicles.length ? "Kendaraan tidak ditemukan" : "Belum ada kendaraan"}
            description={
              vehicles.length
                ? "Ubah filter P2H atau kata kunci pencarian."
                : "Tambahkan unit agar driver dapat ditugaskan ke order."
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
        <SheetContent className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[440px]">
          <SheetTitle className="sr-only">Detail kendaraan {selected?.plate}</SheetTitle>
          <SheetDescription className="sr-only">
            Informasi unit, checklist P2H, dan jadwal servis.
          </SheetDescription>
          {selected ? <VehicleDetail vehicle={selected} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function VehicleDetail({ vehicle }: { vehicle: Vehicle }) {
  const { drivers } = useJams();
  const check = VEHICLE_CHECKS.find((item) => item.vehicleId === vehicle.id);
  const driver = drivers.find((item) => item.vehicleId === vehicle.id);
  const items = [
    { label: "Sistem rem", ok: check?.brakes },
    { label: "Kondisi ban", ok: check?.tires },
    { label: "Lampu & klakson", ok: check?.lights },
    { label: "Mesin pendingin", ok: check?.cooling },
    { label: "Kebersihan bak", ok: check?.cleanliness },
  ];

  return (
    <div className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <b className="text-[18px] font-semibold tracking-[-0.4px]">{vehicle.plate}</b>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {vehicle.type} · kapasitas {vehicle.capacityKg} kg
          </p>
        </div>
        <StatusBadge value={vehicle.p2h} kind="p2h" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Tile label="Odometer" value={`${vehicle.odometerKm.toLocaleString("id-ID")} km`} />
        <Tile
          label="Servis berikutnya"
          value={vehicle.nextService ? dateLabel(vehicle.nextService) : "-"}
        />
        <Tile label="Cold chain" value={vehicle.coldChain ? "Box pendingin" : "Tidak ada"} />
        <Tile label="Driver" value={driver?.name ?? "Belum ditetapkan"} />
      </div>

      <section className="mt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold text-ink-soft">Checklist P2H</h3>
          {check ? <span className="text-[9px] text-ink-muted">{dateLabel(check.checkedAt)}</span> : null}
        </div>
        <div className="mt-2 divide-y divide-line rounded-xl border border-line">
          {items.map((item) => (
            <div key={item.label} className="flex items-center justify-between px-3 py-2.5">
              <span className="text-[11px]">{item.label}</span>
              {item.ok ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-brand-deep">
                  <Check className="size-3" /> Baik
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-danger">
                  <X className="size-3" /> Periksa
                </span>
              )}
            </div>
          ))}
        </div>
        {vehicle.note ? (
          <p className="mt-2 rounded-lg bg-[#fffaf0] px-3 py-2 text-[10px] leading-snug text-[#8a6a22]">
            {vehicle.note}
          </p>
        ) : null}
      </section>

      <div className="mt-5 flex gap-2 border-t border-line pt-4">
        <ActionButton
          variant="primary"
          className="flex-1"
          onClick={() =>
            toast.success("Servis dijadwalkan", {
              description: `${vehicle.plate} masuk antrean perawatan bengkel mitra.`,
            })
          }
        >
          <Wrench /> Jadwalkan servis
        </ActionButton>
        <ActionButton
          variant="outline"
          onClick={() =>
            toast.info("P2H diminta ulang", {
              description: `Pengingat dikirim ke ${driver?.name ?? "driver penanggung jawab"}.`,
            })
          }
        >
          Minta P2H
        </ActionButton>
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8fbfa] px-3 py-2.5">
      <span className="block text-[9px] text-ink-muted">{label}</span>
      <b className="mt-0.5 block truncate text-[11px] font-semibold">{value}</b>
    </div>
  );
}
