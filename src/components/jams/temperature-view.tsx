"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CircleAlert,
  CircleCheck,
  Clock3,
  History,
  Snowflake,
  Thermometer,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { EvidencePhoto } from "./evidence-photo";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import {
  DataTable,
  EmptyState,
  FilterTabs,
  SearchField,
  StatCard,
  tdClass,
} from "./ui-kit";
import { useJams } from "./store";
import { dateTimeLabel, percent, temp, timeLabel } from "@/lib/jams/format";
import type {
  ServiceType,
  TemperatureDecision,
  TemperatureReading,
  TemperatureThreshold,
} from "@/lib/jams/types";

type ReadingFilter = "Semua" | "Sesuai" | "Menyimpang" | "Menunggu";

const fieldClass =
  "h-10 w-full rounded-xl border border-input bg-white px-3 text-[12px] text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20";

export function TemperatureView() {
  const {
    temperatureReadings,
    temperatureThresholds,
    drivers,
    orders,
    saveTemperatureThreshold,
    decideTemperature,
  } = useJams();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<ReadingFilter>("Semua");
  const [service, setService] = useState<"Semua" | ServiceType>("Semua");
  const [query, setQuery] = useState("");
  const [thresholdService, setThresholdService] = useState<ServiceType | null>(
    null,
  );
  const [minC, setMinC] = useState("");
  const [maxC, setMaxC] = useState("");
  const [thresholdNote, setThresholdNote] = useState("");
  const [decisionTarget, setDecisionTarget] = useState<{
    reading: TemperatureReading;
    decision: TemperatureDecision;
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState("");

  const activeThresholds = useMemo(() => {
    const map = new Map<ServiceType, TemperatureThreshold>();
    for (const threshold of temperatureThresholds) {
      if (!threshold.effectiveTo) map.set(threshold.service, threshold);
    }
    return map;
  }, [temperatureThresholds]);

  const driverName = (id: string) =>
    drivers.find((driver) => driver.id === id)?.name ?? "Driver";

  const compliant = temperatureReadings.filter((item) => !item.isDeviation).length;
  const deviations = temperatureReadings.filter((item) => item.isDeviation).length;
  const pendingDecisions = temperatureReadings.filter(
    (item) => item.isDeviation && !item.decision,
  ).length;
  const compliance = percent(compliant, temperatureReadings.length);
  const missingServices = (["Frozen", "Chilled"] as ServiceType[]).filter(
    (item) => !activeThresholds.has(item),
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return temperatureReadings.filter((check) => {
      if (tab === "Sesuai" && check.isDeviation) return false;
      if (tab === "Menyimpang" && !check.isDeviation) return false;
      if (tab === "Menunggu" && (!check.isDeviation || check.decision)) return false;
      if (service !== "Semua" && check.service !== service) return false;
      if (!term) return true;
      const order = orders.find((item) => item.id === check.orderId);
      return [
        check.orderId,
        order?.customerName ?? "",
        drivers.find((driver) => driver.id === check.driverId)?.name ?? "Driver",
        check.decision ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [temperatureReadings, orders, drivers, tab, service, query]);

  function openThreshold(serviceType: ServiceType) {
    const active = activeThresholds.get(serviceType);
    setThresholdService(serviceType);
    setMinC(active ? String(active.minC) : "");
    setMaxC(active ? String(active.maxC) : "");
    setThresholdNote(active?.note ?? "");
  }

  function submitThreshold(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!thresholdService) return;
    const min = Number(minC);
    const max = Number(maxC);
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      toast.error("Isi suhu minimum dan maksimum dengan angka.");
      return;
    }
    if (min >= max) {
      toast.error("Suhu minimum harus lebih kecil dari suhu maksimum.");
      return;
    }
    startTransition(async () => {
      const ok = await saveTemperatureThreshold({
        service: thresholdService,
        minC: min,
        maxC: max,
        note: thresholdNote.trim() || undefined,
      });
      if (ok) setThresholdService(null);
    });
  }

  function openDecision(
    reading: TemperatureReading,
    decision: TemperatureDecision,
  ) {
    setDecisionTarget({ reading, decision });
    setDecisionNote("");
  }

  function submitDecision(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decisionTarget) return;
    const note = decisionNote.trim();
    if (!note) {
      toast.error("Alasan keputusan wajib diisi.");
      return;
    }
    startTransition(async () => {
      const ok = await decideTemperature(
        decisionTarget.reading.id,
        decisionTarget.decision,
        note,
      );
      if (ok) setDecisionTarget(null);
    });
  }

  return (
    <>
      <PageHeader
        title="Laporan Suhu"
        description="Log pemeriksaan cold chain, ambang aktif, dan keputusan penyimpangan."
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard
          label="Total pemeriksaan"
          value={temperatureReadings.length}
          hint="Suhu awal dan tiba"
          icon={Thermometer}
          tone="teal"
        />
        <StatCard
          label="Sesuai ambang"
          value={compliant}
          hint="Tidak ada penyimpangan"
          icon={CircleCheck}
          tone="blue"
        />
        <StatCard
          label="Menyimpang"
          value={deviations}
          hint="Di luar ambang saat diukur"
          icon={CircleAlert}
          tone={deviations ? "danger" : "amber"}
        />
        <StatCard
          label="Menunggu keputusan"
          value={pendingDecisions}
          hint={`Kepatuhan ${compliance}%`}
          icon={Clock3}
          tone={pendingDecisions ? "amber" : "teal"}
        />
      </section>

      {missingServices.length ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-panel border border-[#f3e4c2] bg-[#fffaf0] px-4 py-3 xl:mt-4">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#b1812a]" />
          <div className="text-[11px] leading-relaxed text-[#7a6329]">
            <b className="font-semibold">Batas suhu belum lengkap.</b> Layanan{" "}
            {missingServices.join(" dan ")} belum memiliki ambang aktif. Driver
            belum dapat mencatat suhu layanan tersebut sampai admin mengaturnya.
          </div>
        </div>
      ) : null}

      <section className="mt-3 grid gap-3 xl:mt-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.9fr)]">
        <Panel className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.25px]">
                Ambang suhu layanan
              </h2>
              <p className="mt-1 max-w-[520px] text-[10px] leading-relaxed text-ink-muted">
                Batas dapat diubah admin yang berwenang. Pengukuran baru memakai
                batas aktif; hasil dan penilaian lama tidak berubah.
              </p>
            </div>
            <StatusBadge value="Cold chain" kind="service" dot={false} />
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {(["Frozen", "Chilled"] as ServiceType[]).map((item) => {
              const active = activeThresholds.get(item);
              return (
                <div key={item} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={item} kind="service" dot={false} />
                    <Snowflake className="size-3.5 text-ink-muted" />
                  </div>
                  {active ? (
                    <>
                      <b className="mt-2 block text-[18px] font-semibold tracking-[-0.4px]">
                        {temp(active.minC)} – {temp(active.maxC)}
                      </b>
                      <span className="mt-0.5 block text-[9px] text-ink-muted">
                        Aktif sejak {dateTimeLabel(active.effectiveFrom)}
                      </span>
                      {active.note ? (
                        <p className="mt-1.5 line-clamp-2 text-[10px] leading-relaxed text-ink-soft">
                          {active.note}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <b className="mt-2 block text-[15px] font-semibold text-[#a87a1c]">
                        Belum diatur
                      </b>
                      <span className="mt-0.5 block text-[9px] text-ink-muted">
                        Driver belum dapat mencatat suhu {item}.
                      </span>
                    </>
                  )}
                  <ActionButton
                    variant="outline"
                    className="mt-3 h-8 w-full text-[10px]"
                    onClick={() => openThreshold(item)}
                  >
                    {active ? "Ubah batas" : "Atur batas"}
                  </ActionButton>
                </div>
              );
            })}
          </div>

          {temperatureThresholds.length ? (
            <div className="mt-4 border-t border-line pt-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.4px] text-ink-muted uppercase">
                <History className="size-3" /> Riwayat perubahan
              </div>
              <div className="mt-2 space-y-1.5">
                {temperatureThresholds.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f8fbfa] px-2.5 py-2 text-[10px]"
                  >
                    <span className="font-medium text-ink-soft">{item.service}</span>
                    <span className="text-ink">
                      {temp(item.minC)} – {temp(item.maxC)}
                    </span>
                    <span className="text-ink-muted">
                      {dateTimeLabel(item.effectiveFrom)}
                      {item.effectiveTo
                        ? ` → ${dateTimeLabel(item.effectiveTo)}`
                        : " · Aktif"}
                    </span>
                    {item.note ? (
                      <span className="w-full truncate text-[9px] text-ink-muted">
                        {item.note}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Panel>

        <Panel>
          <h2 className="text-[15px] font-semibold tracking-[-0.25px]">
            Kepatuhan per layanan
          </h2>
          <div className="mt-3 space-y-3">
            {(["Frozen", "Chilled"] as ServiceType[]).map((item) => {
              const checks = temperatureReadings.filter(
                (check) => check.service === item,
              );
              const ok = checks.filter((check) => !check.isDeviation).length;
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
            Suhu di luar ambang tidak otomatis dianggap aman. Admin perlu
            mencatat keputusan lanjut atau tolak beserta alasannya.
          </p>
        </Panel>
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "Semua", label: "Semua", count: temperatureReadings.length },
              { value: "Sesuai", label: "Sesuai", count: compliant },
              { value: "Menyimpang", label: "Menyimpang", count: deviations },
              { value: "Menunggu", label: "Menunggu", count: pendingDecisions },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <AppSelect
              value={service}
              onChange={(next) => setService(next as "Semua" | ServiceType)}
              aria-label="Filter layanan"
              options={[
                { value: "Semua", label: "Semua layanan" },
                { value: "Frozen", label: "Frozen" },
                { value: "Chilled", label: "Chilled" },
              ]}
              size="sm"
              className="w-auto border-line-strong"
            />
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Cari order, driver, customer..."
            />
          </div>
        </div>

        <DataTable
          head={[
            "Waktu",
            "Order",
            "Driver",
            "Layanan",
            "Tahap",
            "Suhu",
            "Ambang",
            "Status",
            "Keputusan admin",
            "Bukti",
            "Aksi",
          ]}
          minWidth={1200}
        >
          {filtered.map((check) => {
            const order = orders.find((item) => item.id === check.orderId);
            const isPending = check.isDeviation && !check.decision;
            return (
              <tr
                key={check.id}
                className={
                  check.isDeviation
                    ? "bg-[#fffaf8] hover:bg-[#fff5f2]"
                    : "hover:bg-[#f8fbfa]"
                }
              >
                <td className={tdClass}>
                  <span className="block font-medium">
                    {timeLabel(check.checkedAt)}
                  </span>
                  <span className="mt-0.5 block text-[9px] text-ink-muted">
                    {dateTimeLabel(check.checkedAt)}
                  </span>
                </td>
                <td className={tdClass}>
                  <span className="block font-semibold text-[#34433f]">
                    {check.orderId}
                  </span>
                  <span className="mt-0.5 block text-[9px] text-ink-muted">
                    {order?.customerName ?? "-"}
                  </span>
                </td>
                <td className={tdClass}>{driverName(check.driverId)}</td>
                <td className={tdClass}>
                  <StatusBadge value={check.service} kind="service" dot={false} />
                </td>
                <td className={tdClass}>
                  {check.stage === "awal" ? "Awal" : "Tiba"}
                </td>
                <td className={tdClass}>
                  <b
                    className={
                      check.isDeviation
                        ? "font-semibold text-danger"
                        : "font-semibold text-brand-deep"
                    }
                  >
                    {temp(check.tempC)}
                  </b>
                </td>
                <td className={tdClass}>
                  <span className="text-[10px] text-ink-muted">
                    {temp(check.minC)} – {temp(check.maxC)}
                  </span>
                </td>
                <td className={tdClass}>
                  <span
                    className={
                      check.isDeviation
                        ? "inline-flex rounded-full bg-danger-soft px-2 py-1 text-[10px] font-medium text-danger"
                        : "inline-flex rounded-full bg-[#e2f6ef] px-2 py-1 text-[10px] font-medium text-[#24967d]"
                    }
                  >
                    {check.isDeviation ? "Menyimpang" : "Sesuai"}
                  </span>
                </td>
                <td className={`${tdClass} max-w-[200px]`}>
                  {check.isDeviation ? (
                    check.decision ? (
                      <>
                        <span
                          className={
                            check.decision === "Lanjut"
                              ? "inline-flex rounded-full bg-[#e2f6ef] px-2 py-1 text-[10px] font-medium text-[#24967d]"
                              : "inline-flex rounded-full bg-danger-soft px-2 py-1 text-[10px] font-medium text-danger"
                          }
                        >
                          {check.decision}
                        </span>
                        <span className="mt-1 block text-[9px] leading-relaxed text-ink-muted">
                          {check.decisionNote}
                        </span>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#a87a1c]">
                        <Clock3 className="size-3" /> Menunggu
                      </span>
                    )
                  ) : (
                    <span className="text-[10px] text-ink-muted">—</span>
                  )}
                </td>
                <td className={tdClass}>
                  <EvidencePhoto
                    url={check.photoUrl}
                    label={`Foto termometer ${check.orderId} ${check.stage}`}
                  />
                </td>
                <td className={tdClass}>
                  {isPending ? (
                    <div className="flex items-center gap-1.5">
                      <ActionButton
                        variant="subtle"
                        className="h-7 px-2 text-[10px]"
                        disabled={pending}
                        onClick={() => openDecision(check, "Lanjut")}
                      >
                        Lanjut
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        className="h-7 px-2 text-[10px]"
                        disabled={pending}
                        onClick={() => openDecision(check, "Tolak")}
                      >
                        Tolak
                      </ActionButton>
                    </div>
                  ) : (
                    <span className="text-[10px] text-ink-muted">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </DataTable>
        {!filtered.length ? (
          <EmptyState
            title={
              temperatureReadings.length
                ? "Pemeriksaan tidak ditemukan"
                : "Belum ada pemeriksaan suhu"
            }
            description={
              temperatureReadings.length
                ? "Ubah filter status, layanan, atau kata kunci pencarian."
                : "Catatan suhu awal dan tiba dari aplikasi driver akan tampil di sini."
            }
          />
        ) : null}
      </Panel>

      <AppDialog
        open={Boolean(thresholdService)}
        onOpenChange={(open) => {
          if (!open) setThresholdService(null);
        }}
        title={`Atur batas suhu ${thresholdService ?? ""}`}
        description="Batas baru berlaku untuk pengukuran berikutnya. Hasil dan keputusan historis tetap memakai ambang saat diukur."
        icon={Thermometer}
        onSubmit={submitThreshold}
        footer={
          <>
            <ActionButton
              type="button"
              variant="outline"
              onClick={() => setThresholdService(null)}
            >
              Batal
            </ActionButton>
            <ActionButton type="submit" variant="primary" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan batas"}
            </ActionButton>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="field-label">Suhu minimum (°C)</span>
            <input
              type="number"
              step="0.1"
              value={minC}
              onChange={(event) => setMinC(event.target.value)}
              className={fieldClass}
              placeholder="Contoh: -20"
              required
            />
          </div>
          <div>
            <span className="field-label">Suhu maksimum (°C)</span>
            <input
              type="number"
              step="0.1"
              value={maxC}
              onChange={(event) => setMaxC(event.target.value)}
              className={fieldClass}
              placeholder="Contoh: -18"
              required
            />
          </div>
        </div>
        <div className="mt-3">
          <span className="field-label">Catatan acuan SOP (opsional)</span>
          <textarea
            value={thresholdNote}
            onChange={(event) => setThresholdNote(event.target.value)}
            rows={3}
            maxLength={500}
            className="w-full resize-none rounded-xl border border-input bg-white px-3 py-2 text-[12px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            placeholder="Contoh: Acuan SOP cold chain untuk produk beku"
          />
        </div>
      </AppDialog>

      <AppDialog
        open={Boolean(decisionTarget)}
        onOpenChange={(open) => {
          if (!open) setDecisionTarget(null);
        }}
        title={
          decisionTarget?.decision === "Lanjut"
            ? "Lanjutkan pengukuran menyimpang?"
            : "Tolak pengukuran menyimpang?"
        }
        description={
          decisionTarget
            ? `${decisionTarget.reading.orderId} · ${decisionTarget.reading.service} · tahap ${
                decisionTarget.reading.stage === "awal" ? "awal" : "tiba"
              } · ${temp(decisionTarget.reading.tempC)} (ambang ${temp(decisionTarget.reading.minC)} – ${temp(decisionTarget.reading.maxC)}).`
            : ""
        }
        icon={CircleAlert}
        iconTone={decisionTarget?.decision === "Tolak" ? "danger" : "amber"}
        onSubmit={submitDecision}
        footer={
          <>
            <ActionButton
              type="button"
              variant="outline"
              onClick={() => setDecisionTarget(null)}
            >
              Batal
            </ActionButton>
            <ActionButton
              type="submit"
              variant={decisionTarget?.decision === "Tolak" ? "danger" : "primary"}
              disabled={pending}
            >
              {pending ? "Menyimpan..." : "Simpan keputusan"}
            </ActionButton>
          </>
        }
      >
        <span className="field-label">Alasan keputusan (wajib)</span>
        <textarea
          value={decisionNote}
          onChange={(event) => setDecisionNote(event.target.value)}
          rows={4}
          maxLength={500}
          className="w-full resize-none rounded-xl border border-input bg-white px-3 py-2 text-[12px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          placeholder="Jelaskan pertimbangan operasional dan tindak lanjutnya..."
          required
        />
        <p className="mt-2 text-[10px] leading-relaxed text-ink-muted">
          Nilai suhu dan ambang yang tercatat tidak dapat diubah. Keputusan ini
          hanya dicatat sekali dan tercatat di riwayat order.
        </p>
      </AppDialog>
    </>
  );
}
