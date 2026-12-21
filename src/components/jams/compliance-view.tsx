"use client";

import { useMemo, useState } from "react";
import {
  CircleAlert,
  ClipboardCheck,
  HeartPulse,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { ActionButton } from "./buttons";
import { EvidencePhoto } from "./evidence-photo";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, EmptyState, FilterTabs, StatCard, tdClass } from "./ui-kit";
import { useJams } from "./store";
import { dateTimeLabel, timeLabel } from "@/lib/jams/format";
import type { FitToWorkCheck, P2HCheck } from "@/lib/jams/types";

type Tab = "Driver" | "Kendaraan";

const FIT_QUESTIONS: Array<{ key: string; label: string }> = [
  { key: "q1", label: "Cukup sehat untuk mengemudi dan menangani barang" },
  { key: "q2", label: "Cukup waspada, tidak mengantuk berat/kelelahan" },
  { key: "q3", label: "Tidak di bawah pengaruh alkohol, obat, atau zat" },
  { key: "q4", label: "Tidak ada keluhan yang mengganggu berkendara" },
  { key: "q5", label: "Memahami tugas, kendaraan, dan prosedur hari ini" },
];

function latestToday<T extends { driverId: string; operationalDate: string; checkedAt: string }>(
  checks: T[],
  today: string,
): T[] {
  const latest = new Map<string, T>();
  for (const check of checks) {
    if (check.operationalDate !== today) continue;
    if (!latest.has(check.driverId)) latest.set(check.driverId, check);
  }
  return [...latest.values()];
}

export function ComplianceView() {
  const { fitChecks, p2hChecks, drivers, vehicles, today } = useJams();
  const [tab, setTab] = useState<Tab>("Driver");
  const [selectedFit, setSelectedFit] = useState<FitToWorkCheck | null>(null);
  const [selectedP2h, setSelectedP2h] = useState<P2HCheck | null>(null);

  const activeDrivers = useMemo(
    () => drivers.filter((driver) => driver.isActive !== false),
    [drivers],
  );
  const activeVehicles = useMemo(
    () => vehicles.filter((vehicle) => vehicle.isActive !== false),
    [vehicles],
  );
  const fitLatestToday = useMemo(
    () => latestToday(fitChecks, today),
    [fitChecks, today],
  );
  const p2hLatestToday = useMemo(
    () => latestToday(p2hChecks, today),
    [p2hChecks, today],
  );

  const fitPassed = fitLatestToday.filter((check) => check.passed);
  const fitFailed = fitLatestToday.filter((check) => !check.passed);
  const fitNotChecked = activeDrivers.length - fitLatestToday.length;
  const p2hBlocked = p2hLatestToday.filter((check) => check.blocked);
  const p2hReady = p2hLatestToday.filter((check) => !check.blocked);
  const findingsToday = p2hLatestToday.filter((check) => check.hasFindings);

  const driverName = (id: string) =>
    drivers.find((driver) => driver.id === id)?.name ?? "Driver";
  const vehicleLabel = (id: string) => {
    const vehicle = vehicles.find((item) => item.id === id);
    return vehicle ? `${vehicle.plate} · ${vehicle.type}` : "Kendaraan";
  };

  return (
    <>
      <PageHeader
        title="P2H & Fit to Work"
        description="Pemeriksaan kesehatan driver dan kelayakan kendaraan dari aplikasi driver."
        actions={
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-[10px] font-medium text-ink-soft">
            <ClipboardCheck className="size-3.5 text-brand-deep" /> Data pemeriksaan nyata
          </span>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard
          label="Driver lulus"
          value={`${fitPassed.length}/${activeDrivers.length}`}
          hint="Fit to Work hari ini"
          icon={HeartPulse}
          tone="teal"
        />
        <StatCard
          label="Perlu tinjauan"
          value={fitFailed.length + fitNotChecked}
          hint={`${fitFailed.length} gagal · ${fitNotChecked} belum periksa`}
          icon={CircleAlert}
          tone={fitFailed.length ? "danger" : "amber"}
        />
        <StatCard
          label="Kendaraan lulus P2H"
          value={`${p2hReady.length}/${activeVehicles.length}`}
          hint="Tidak diblokir hari ini"
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Unit diblokir"
          value={p2hBlocked.length}
          hint={`${findingsToday.length} unit dengan temuan`}
          icon={ShieldCheck}
          tone={p2hBlocked.length ? "danger" : "amber"}
        />
      </section>

      {fitFailed.length > 0 || p2hBlocked.length > 0 ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-panel border border-[#f3e4c2] bg-[#fffaf0] px-4 py-3 xl:mt-4">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#b1812a]" />
          <div className="text-[11px] leading-relaxed text-[#7a6329]">
            <b className="font-semibold">
              {fitFailed.length + p2hBlocked.length} blokir aktif hari ini.
            </b>{" "}
            {fitFailed.length
              ? `${fitFailed.map((check) => driverName(check.driverId)).join(", ")} belum lulus Fit to Work. `
              : ""}
            {p2hBlocked.length
              ? `${p2hBlocked.map((check) => vehicleLabel(check.vehicleId)).join(", ")} memerlukan perbaikan sebelum dipakai.`
              : ""}
          </div>
        </div>
      ) : null}

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "Driver", label: "Fit to Work", count: fitChecks.length },
              { value: "Kendaraan", label: "P2H Kendaraan", count: p2hChecks.length },
            ]}
          />
        </div>

        {tab === "Driver" ? (
          fitChecks.length ? (
            <DataTable
              head={["Driver", "Tanggal", "Waktu", "Status", "Jawaban tidak", "Catatan", ""]}
              minWidth={900}
            >
              {fitChecks.map((check) => {
                const noAnswers = FIT_QUESTIONS.filter(
                  (question) => check.answers[question.key] === false,
                );
                return (
                  <tr key={check.id} className="hover:bg-[#f8fbfa]">
                    <td className={tdClass}>
                      <b className="block font-semibold text-[#34433f]">
                        {driverName(check.driverId)}
                      </b>
                      <span className="mt-0.5 block text-[9px] text-ink-muted">
                        Form v{check.formVersion}
                      </span>
                    </td>
                    <td className={tdClass}>{check.operationalDate}</td>
                    <td className={tdClass}>{dateTimeLabel(check.checkedAt)}</td>
                    <td className={tdClass}>
                      <StatusBadge
                        value={check.passed ? "Lulus" : "Tidak lulus"}
                        kind="fit"
                      />
                    </td>
                    <td className={`${tdClass} max-w-[220px]`}>
                      <span className="block text-[10px] leading-relaxed text-ink-muted">
                        {noAnswers.length
                          ? noAnswers.map((item) => item.label).join("; ")
                          : "—"}
                      </span>
                    </td>
                    <td className={`${tdClass} max-w-[200px]`}>
                      <span className="line-clamp-2 text-[10px] text-ink-muted">
                        {check.note ?? "—"}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <ActionButton
                        variant="ghost"
                        className="h-7 px-2 text-[10px]"
                        onClick={() => setSelectedFit(check)}
                      >
                        Detail
                      </ActionButton>
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          ) : (
            <EmptyState
              title="Belum ada pemeriksaan Fit to Work"
              description="Hasil formulir driver akan muncul di sini setelah dikirim dari aplikasi Android."
            />
          )
        ) : p2hChecks.length ? (
          <DataTable
            head={["Unit", "Driver", "Tanggal", "Waktu", "Odometer", "Temuan", "Status", "Foto", ""]}
            minWidth={1080}
          >
            {p2hChecks.map((check) => {
              const findings = check.items.filter(
                (item) => item.status === "Tidak baik",
              );
              return (
                <tr key={check.id} className="hover:bg-[#f8fbfa]">
                  <td className={tdClass}>
                    <b className="block font-semibold text-[#34433f]">
                      {vehicleLabel(check.vehicleId)}
                    </b>
                    <span className="mt-0.5 block text-[9px] text-ink-muted">
                      Checklist v{check.checklistVersion}
                    </span>
                  </td>
                  <td className={tdClass}>{driverName(check.driverId)}</td>
                  <td className={tdClass}>{check.operationalDate}</td>
                  <td className={tdClass}>{timeLabel(check.checkedAt)}</td>
                  <td className={tdClass}>
                    {check.odometerKm.toLocaleString("id-ID")} km
                  </td>
                  <td className={`${tdClass} max-w-[220px]`}>
                    <span className="block text-[10px] leading-relaxed text-ink-soft">
                      {findings.length
                        ? findings.map((item) => item.label).join("; ")
                        : "Tidak ada temuan"}
                    </span>
                  </td>
                  <td className={tdClass}>
                    <StatusBadge
                      value={check.blocked ? "Perlu perbaikan" : "Lulus"}
                      kind="p2h"
                    />
                    {!check.blocked && check.hasFindings ? (
                      <span className="mt-1 block text-[9px] text-ink-muted">
                        Temuan non-kritis
                      </span>
                    ) : null}
                  </td>
                  <td className={tdClass}>
                    <EvidencePhoto
                      url={check.overallPhotoUrl}
                      label={`Foto P2H ${vehicleLabel(check.vehicleId)}`}
                    />
                  </td>
                  <td className={tdClass}>
                    <ActionButton
                      variant="ghost"
                      className="h-7 px-2 text-[10px]"
                      onClick={() => setSelectedP2h(check)}
                    >
                      Detail
                    </ActionButton>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : (
          <EmptyState
            title="Belum ada pemeriksaan P2H"
            description="Checklist kendaraan, temuan, dan foto dari driver akan tampil di sini."
          />
        )}
      </Panel>

      {selectedFit ? (
        <DetailModal
          title={`Fit to Work · ${driverName(selectedFit.driverId)}`}
          subtitle={`${dateTimeLabel(selectedFit.checkedAt)} · Form v${selectedFit.formVersion}`}
          status={
            <StatusBadge
              value={selectedFit.passed ? "Lulus" : "Tidak lulus"}
              kind="fit"
            />
          }
          onClose={() => setSelectedFit(null)}
        >
          <div className="space-y-2">
            {FIT_QUESTIONS.map((question) => {
              const answer = selectedFit.answers[question.key];
              return (
                <div
                  key={question.key}
                  className="flex items-start justify-between gap-3 rounded-lg bg-[#f8fbfa] px-3 py-2.5"
                >
                  <span className="text-[11px] leading-relaxed text-ink-soft">
                    {question.label}
                  </span>
                  <span
                    className={
                      answer === true
                        ? "shrink-0 text-[10px] font-semibold text-brand-deep"
                        : "shrink-0 text-[10px] font-semibold text-danger"
                    }
                  >
                    {answer === true ? "Ya" : answer === false ? "Tidak" : "—"}
                  </span>
                </div>
              );
            })}
          </div>
          {selectedFit.note ? (
            <p className="mt-3 rounded-lg bg-[#fffaf0] px-3 py-2.5 text-[10px] leading-relaxed text-[#7a6329]">
              {selectedFit.note}
            </p>
          ) : null}
        </DetailModal>
      ) : null}

      {selectedP2h ? (
        <DetailModal
          title={`P2H · ${vehicleLabel(selectedP2h.vehicleId)}`}
          subtitle={`${driverName(selectedP2h.driverId)} · ${dateTimeLabel(selectedP2h.checkedAt)} · ${selectedP2h.odometerKm.toLocaleString("id-ID")} km`}
          status={
            <StatusBadge
              value={selectedP2h.blocked ? "Perlu perbaikan" : "Lulus"}
              kind="p2h"
            />
          }
          onClose={() => setSelectedP2h(null)}
        >
          <div className="space-y-2">
            {selectedP2h.items.map((item) => (
              <div
                key={item.code}
                className="rounded-lg border border-line px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-ink">
                      {item.label}
                    </span>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-[9px] text-ink-muted">
                      {item.critical ? (
                        <span className="rounded-full bg-danger-soft px-1.5 py-0.5 font-medium text-danger">
                          Kritis
                        </span>
                      ) : null}
                      {item.status}
                    </span>
                  </div>
                  <EvidencePhoto
                    url={item.photoUrl}
                    label={`Foto temuan ${item.label}`}
                  />
                </div>
                {item.note ? (
                  <p className="mt-1.5 text-[10px] leading-relaxed text-ink-muted">
                    {item.note}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          {selectedP2h.overallPhotoUrl ? (
            <div className="mt-3 flex items-center justify-between rounded-lg bg-[#f8fbfa] px-3 py-2.5">
              <span className="text-[10px] text-ink-soft">
                Foto kondisi kendaraan/box
              </span>
              <EvidencePhoto
                url={selectedP2h.overallPhotoUrl}
                label="Foto kondisi kendaraan"
              />
            </div>
          ) : null}
          {selectedP2h.note ? (
            <p className="mt-3 rounded-lg bg-[#fffaf0] px-3 py-2.5 text-[10px] leading-relaxed text-[#7a6329]">
              {selectedP2h.note}
            </p>
          ) : null}
        </DetailModal>
      ) : null}
    </>
  );
}

function DetailModal({
  title,
  subtitle,
  status,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  status: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182a2750] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <b className="block text-[15px]">{title}</b>
            <p className="mt-1 text-[10px] text-ink-muted">{subtitle}</p>
          </div>
          {status}
        </div>
        <div className="mt-4">{children}</div>
        <div className="mt-4 flex justify-end">
          <ActionButton variant="outline" onClick={onClose}>
            Tutup
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
