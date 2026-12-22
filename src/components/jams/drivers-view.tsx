"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  CircleAlert,
  Clock3,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Star,
  Trash2,
  Truck,
  UserRound,
  Users,
} from "lucide-react";
import { Avatar } from "./avatar";
import { ActionButton } from "./buttons";
import { ConfirmDialog } from "./confirm-dialog";
import { CreateDriverDialog } from "./create-driver-dialog";
import { DriverAccountBadge } from "./driver-account-badge";
import { DriverAccountDialog } from "./driver-account-dialog";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { EmptyState, FilterTabs, SearchField, StatCard } from "./ui-kit";
import { useSessionProfile } from "./session-context";
import { useJams } from "./store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { can } from "@/lib/auth/permissions";
import { dateLabel, rupiah, timeLabel } from "@/lib/jams/format";
import { latestFitForDriver } from "@/lib/jams/readiness";
import type { Driver, DriverStatus } from "@/lib/jams/types";
import { cn } from "@/lib/utils";

const FIT_ANSWER_LABELS: Array<[string, string]> = [
  ["q1", "Cukup sehat untuk mengemudi"],
  ["q2", "Cukup waspada, tidak mengantuk berat"],
  ["q3", "Tidak di bawah pengaruh alkohol/zat"],
  ["q4", "Tidak ada keluhan mengganggu berkendara"],
  ["q5", "Memahami tugas dan prosedur hari ini"],
];

type DriverTab = DriverStatus | "Semua" | "Arsip";
type AccountMode = "link" | "reset" | "edit";
type ConfirmKind = "archive" | "delete" | "disable";

export function DriversView() {
  const {
    drivers,
    vehicles,
    orders,
    fitChecks,
    today,
    setDriverStatus,
    setDriverAccountActive,
    archiveDriver,
    restoreDriver,
    deleteDriver,
    accountManagementReady,
  } = useJams();
  const profile = useSessionProfile();
  const canManageAccounts =
    can(profile.role, "driver.account.manage") && accountManagementReady;
  const [tab, setTab] = useState<DriverTab>("Semua");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [accountDriverId, setAccountDriverId] = useState<string | null>(null);
  const [accountDialog, setAccountDialog] = useState<AccountMode | null>(null);
  const [confirm, setConfirm] = useState<{
    kind: ConfirmKind;
    driverId: string;
  } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const selected = drivers.find((driver) => driver.id === selectedId) ?? null;
  const accountDriver =
    drivers.find((driver) => driver.id === accountDriverId) ?? null;
  const confirmDriver =
    drivers.find((driver) => driver.id === confirm?.driverId) ?? null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return drivers.filter((driver) => {
      if (tab === "Arsip") {
        if (!driver.archivedAt) return false;
      } else {
        if (driver.archivedAt) return false;
        if (tab !== "Semua" && driver.status !== tab) return false;
      }

      if (!term) return true;
      const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
      return [
        driver.name,
        driver.area,
        driver.phone,
        driver.email ?? "",
        vehicle?.plate ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [drivers, vehicles, tab, query]);

  const activeAccounts = drivers.filter(
    (driver) => driver.accountActive && !driver.archivedAt,
  ).length;
  const activeDrivers = drivers.filter((driver) => !driver.archivedAt).length;
  const archivedCount = drivers.filter((driver) => driver.archivedAt).length;

  async function handleConfirm() {
    if (!confirm) return;
    setConfirmPending(true);
    try {
      if (confirm.kind === "archive") {
        const saved = await archiveDriver(confirm.driverId);
        if (saved) {
          setSelectedId(null);
          setConfirm(null);
        }
      } else if (confirm.kind === "delete") {
        const deleted = await deleteDriver(confirm.driverId);
        if (deleted) {
          setSelectedId(null);
          setConfirm(null);
        }
      } else {
        const saved = await setDriverAccountActive(confirm.driverId, false);
        if (saved) setConfirm(null);
      }
    } finally {
      setConfirmPending(false);
    }
  }

  async function handleRestore(driverId: string) {
    const saved = await restoreDriver(driverId);
    if (saved) setSelectedId(null);
  }

  async function handleEnable(driverId: string) {
    await setDriverAccountActive(driverId, true);
  }

  return (
    <>
      <PageHeader
        title="Driver"
        description="Kelola ketersediaan, akun aplikasi Android, hasil Fit to Work, dan performa driver."
        actions={<CreateDriverDialog />}
      />

      {can(profile.role, "driver.account.manage") &&
      !accountManagementReady ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-panel border border-[#f2dfb6] bg-[#fffaf0] px-3.5 py-3 text-[11px] leading-relaxed text-[#7c6425]">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <b className="font-semibold">Pengelolaan akun belum aktif.</b>{" "}
            Tambahkan{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            pada environment server dan jalankan migrasi driver{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">
              20261214000100–00300
            </code>
            . Data driver tetap dapat dikelola tanpa akun aplikasi.
          </div>
        </div>
      ) : null}

      <section className="mt-3 grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:mt-4 xl:gap-3">
        <StatCard
          label="Total driver"
          value={drivers.length}
          hint="Terdaftar di JAMS"
          icon={Users}
          tone="teal"
        />
        <StatCard
          label="Aktif hari ini"
          value={drivers.filter((driver) => driver.status === "Aktif").length}
          hint="Siap menerima order"
          icon={UserRound}
          tone="blue"
        />
        <StatCard
          label="Lolos Fit to Work"
          value={`${drivers.filter((driver) => latestFitForDriver(fitChecks, driver.id, today)?.passed).length}/${drivers.length}`}
          hint="Pemeriksaan hari ini"
          icon={ShieldCheck}
          tone="amber"
        />
        <StatCard
          label="Akun aplikasi"
          value={`${activeAccounts}/${activeDrivers}`}
          hint={`${activeDrivers - activeAccounts} belum aktif/tanpa akun`}
          icon={KeyRound}
          tone="grape"
        />
      </section>

      <Panel className="mt-3 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FilterTabs<DriverTab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "Semua", label: "Semua", count: drivers.length },
              {
                value: "Aktif",
                label: "Aktif",
                count: drivers.filter(
                  (driver) => !driver.archivedAt && driver.status === "Aktif",
                ).length,
              },
              {
                value: "Istirahat",
                label: "Istirahat",
                count: drivers.filter(
                  (driver) =>
                    !driver.archivedAt && driver.status === "Istirahat",
                ).length,
              },
              {
                value: "Off",
                label: "Off",
                count: drivers.filter(
                  (driver) => !driver.archivedAt && driver.status === "Off",
                ).length,
              },
              {
                value: "Arsip",
                label: "Arsip",
                count: archivedCount,
              },
            ]}
          />
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Cari nama, email, atau plat..."
          />
        </div>

        <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((driver) => {
            const vehicle = vehicles.find(
              (item) => item.id === driver.vehicleId,
            );
            const activeOrders = orders.filter(
              (order) =>
                order.driverId === driver.id &&
                !["Selesai", "Dibatalkan"].includes(order.status),
            );
            return (
              <article
                key={driver.id}
                className={cn(
                  "group rounded-2xl border bg-white p-3.5 transition-all hover:border-[#cfe3dc] hover:shadow-[0_8px_24px_-18px_rgba(16,42,37,0.5)]",
                  driver.archivedAt
                    ? "border-dashed border-[#dfe5e5] bg-[#fbfcfc]"
                    : "border-line",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <Avatar name={driver.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <b className="truncate text-[12px] font-semibold">
                        {driver.name}
                      </b>
                      <StatusBadge
                        value={driver.status}
                        kind="driver"
                        dot={false}
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-ink-muted">
                      {driver.area} · {driver.phone}
                    </p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-[#b1812a]">
                      <Star className="size-3 fill-[#f9bd35] text-[#f9bd35]" />
                      <b className="font-semibold">{driver.rating}</b>
                      <span className="text-ink-muted">
                        · {driver.completedToday} order hari ini
                      </span>
                    </div>
                  </div>
                </div>

                {canManageAccounts ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                    <DriverAccountBadge driver={driver} />
                    {driver.email ? (
                      <span className="flex min-w-0 items-center gap-1 text-[9px] text-ink-muted">
                        <Mail className="size-2.5 shrink-0" />
                        <span className="truncate">{driver.email}</span>
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-3 flex items-center justify-between rounded-lg bg-[#f8fbfa] px-2.5 py-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[10px] text-ink-soft">
                    <Truck className="size-3 shrink-0 text-ink-muted" />
                    <span className="truncate">
                      {vehicle?.plate
                        ? `${vehicle.plate} · ${vehicle.type}`
                        : "Tanpa kendaraan"}
                    </span>
                  </span>
                  <StatusBadge
                    value={
                      latestFitForDriver(fitChecks, driver.id, today)?.passed
                        ? "Lulus"
                        : "Belum"
                    }
                    kind="fit"
                  />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] text-ink-muted">
                    {activeOrders.length
                      ? `${activeOrders.length} order aktif`
                      : "Tidak ada order aktif"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {canManageAccounts && !driver.archivedAt ? (
                      <ActionButton
                        variant="subtle"
                        className="h-7 px-2 text-[10px]"
                        onClick={() => {
                          setAccountDriverId(driver.id);
                          setAccountDialog(
                            driver.authUserId ? "edit" : "link",
                          );
                        }}
                      >
                        <KeyRound />
                        Akun
                      </ActionButton>
                    ) : null}
                    <a
                      href={`tel:${driver.phone.replaceAll("-", "")}`}
                      className="grid size-7 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:bg-[#f2f8f6]"
                      aria-label={`Hubungi ${driver.name}`}
                    >
                      <Phone className="size-3" />
                    </a>
                    <ActionButton
                      variant="subtle"
                      className="h-7 px-2.5 text-[10px]"
                      onClick={() => setSelectedId(driver.id)}
                    >
                      Detail
                    </ActionButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!filtered.length ? (
          <EmptyState
            title={
              drivers.length
                ? "Driver tidak ditemukan"
                : "Belum ada driver"
            }
            description={
              drivers.length
                ? "Coba ubah filter status atau kata kunci pencarian."
                : "Tambahkan driver dan kendaraan agar order dapat masuk tahap pickup."
            }
            action={
              !drivers.length ? <CreateDriverDialog label="Tambah driver" /> : null
            }
          />
        ) : null}
      </Panel>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setAccountDialog(null);
          }
        }}
      >
        <SheetContent className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[470px]">
          <SheetTitle className="sr-only">
            Profil driver {selected?.name}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Data driver, akun aplikasi, kendaraan, Fit to Work, dan order aktif.
          </SheetDescription>
          {selected ? (
            <DriverDetail
              driver={selected}
              canManageAccounts={canManageAccounts}
              onChangeStatus={(status) => setDriverStatus(selected.id, status)}
              onOpenAccount={(mode) => {
                setAccountDriverId(selected.id);
                setAccountDialog(mode);
              }}
              onDisableAccount={() =>
                setConfirm({ kind: "disable", driverId: selected.id })
              }
              onEnableAccount={() => handleEnable(selected.id)}
              onArchive={() =>
                setConfirm({ kind: "archive", driverId: selected.id })
              }
              onRestore={() => handleRestore(selected.id)}
              onDelete={() =>
                setConfirm({ kind: "delete", driverId: selected.id })
              }
            />
          ) : null}
        </SheetContent>
      </Sheet>

      {accountDriver && accountDialog ? (
        <DriverAccountDialog
          driver={accountDriver}
          mode={accountDialog}
          open
          onOpenChange={(open) => {
            if (!open) {
              setAccountDialog(null);
              setAccountDriverId(null);
            }
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(confirm && confirmDriver)}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm?.kind === "delete"
            ? "Hapus driver permanen?"
            : confirm?.kind === "archive"
              ? "Arsipkan driver?"
              : "Nonaktifkan akun driver?"
        }
        description={
          confirm?.kind === "delete"
            ? "Driver dan akun login akan dihapus. Tindakan ini hanya boleh dilakukan jika belum ada riwayat order."
            : confirm?.kind === "archive"
              ? "Driver tidak dapat menerima order baru dan tidak dapat login. Riwayat operasional tetap tersimpan."
              : "Driver tidak dapat login ke aplikasi sampai akun diaktifkan kembali."
        }
        confirmLabel={
          confirm?.kind === "delete"
            ? "Hapus permanen"
            : confirm?.kind === "archive"
              ? "Arsipkan"
              : "Nonaktifkan akun"
        }
        tone={confirm?.kind === "disable" ? "primary" : "danger"}
        pending={confirmPending}
        requiredText={
          confirm?.kind === "delete" ? confirmDriver?.name : undefined
        }
        onConfirm={handleConfirm}
      >
        {confirm?.kind === "delete" ? (
          <span>
            Riwayat driver dan akun Supabase Auth akan dihapus. Jika driver
            sudah pernah menerima order, gunakan arsip agar audit tetap utuh.
          </span>
        ) : confirm?.kind === "archive" ? (
          <span>
            Driver masih dapat dipulihkan dari tab <b>Arsip</b> oleh Super
            Admin.
          </span>
        ) : (
          <span>
            Pastikan driver tidak sedang dalam perjalanan atau memiliki order
            aktif.
          </span>
        )}
      </ConfirmDialog>
    </>
  );
}

function DriverDetail({
  driver,
  canManageAccounts,
  onChangeStatus,
  onOpenAccount,
  onDisableAccount,
  onEnableAccount,
  onArchive,
  onRestore,
  onDelete,
}: {
  driver: Driver;
  canManageAccounts: boolean;
  onChangeStatus: (status: DriverStatus) => Promise<boolean> | void;
  onOpenAccount: (mode: AccountMode) => void;
  onDisableAccount: () => void;
  onEnableAccount: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const { orders, vehicles, fitChecks, today } = useJams();
  const [pending, startTransition] = useTransition();
  const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
  const todayFit = latestFitForDriver(fitChecks, driver.id, today);
  const assigned = orders.filter((order) => order.driverId === driver.id);
  const active = assigned.filter(
    (order) => !["Selesai", "Dibatalkan"].includes(order.status),
  );
  const archived = Boolean(driver.archivedAt);

  return (
    <div className="p-5">
      <div className="flex items-start gap-3">
        <Avatar name={driver.name} size="xl" />
        <div className="min-w-0 flex-1">
          <b className="text-[16px] font-semibold tracking-[-0.3px]">
            {driver.name}
          </b>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {driver.area} · {driver.phone}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <StatusBadge value={driver.status} kind="driver" />
            <StatusBadge
              value={
                todayFit ? (todayFit.passed ? "Lulus" : "Tidak lulus") : "Belum"
              }
              kind="fit"
            />
            {canManageAccounts ? <DriverAccountBadge driver={driver} /> : null}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniStat label="Order aktif" value={String(active.length)} />
        <MiniStat
          label="Selesai hari ini"
          value={String(driver.completedToday)}
        />
        <MiniStat label="Rating" value={driver.rating.toFixed(1)} />
      </div>

      {canManageAccounts ? (
        <section className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-ink-soft">
              Akun aplikasi
            </h3>
            <DriverAccountBadge driver={driver} />
          </div>

          <div className="mt-2 overflow-hidden rounded-xl border border-line">
            {driver.email ? (
              <>
                <div className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
                  <span className="grid size-7 place-items-center rounded-lg bg-brand-soft text-brand-deep">
                    <Mail className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[9px] text-ink-muted">
                      Email login
                    </span>
                    <b className="block truncate text-[11px] font-medium">
                      {driver.email}
                    </b>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 border-b border-line px-3 py-2.5 text-[9px] text-ink-muted">
                  <span className="flex items-center gap-1">
                    <Clock3 className="size-2.5" />
                    {driver.lastSeenAt
                      ? `Login ${timeLabel(driver.lastSeenAt)} · ${dateLabel(driver.lastSeenAt)}`
                      : "Belum pernah login"}
                  </span>
                  <span
                    className={cn(
                      "text-right font-medium",
                      driver.mustChangePassword
                        ? "text-[#946b19]"
                        : "text-brand-deep",
                    )}
                  >
                    {driver.mustChangePassword
                      ? "Password perlu diganti"
                      : "Password aktif"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 bg-[#fbfcfc] px-3 py-2.5">
                  {!archived ? (
                    <>
                      <ActionButton
                        variant="subtle"
                        className="h-7 px-2.5 text-[10px]"
                        onClick={() => onOpenAccount("edit")}
                      >
                        <Pencil />
                        Kelola
                      </ActionButton>
                      <ActionButton
                        variant="outline"
                        className="h-7 px-2.5 text-[10px]"
                        onClick={() => onOpenAccount("reset")}
                      >
                        <KeyRound />
                        Reset password
                      </ActionButton>
                      {driver.accountActive ? (
                        <ActionButton
                          variant="ghost"
                          className="h-7 px-2.5 text-[10px] text-danger"
                          onClick={onDisableAccount}
                        >
                          <ShieldOff />
                          Nonaktifkan
                        </ActionButton>
                      ) : (
                        <ActionButton
                          variant="subtle"
                          className="h-7 px-2.5 text-[10px]"
                          onClick={onEnableAccount}
                        >
                          <ShieldCheck />
                          Aktifkan
                        </ActionButton>
                      )}
                    </>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="p-3">
                <p className="text-[10px] leading-relaxed text-ink-muted">
                  Driver ini belum dapat login ke aplikasi Android. Buat akun
                  agar penugasan dan bukti pengantaran dapat diproses dari HP
                  driver.
                </p>
                {!archived ? (
                  <ActionButton
                    variant="primary"
                    className="mt-2.5 h-8 px-3 text-[10px]"
                    onClick={() => onOpenAccount("link")}
                  >
                    <KeyRound />
                    Buat akun driver
                  </ActionButton>
                ) : null}
              </div>
            )}
          </div>
        </section>
      ) : null}

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">Kendaraan</h3>
        <div className="mt-2 rounded-xl border border-line p-3">
          <div className="flex items-center justify-between">
            <b className="text-[12px]">{vehicle?.plate ?? "Belum diatur"}</b>
            <StatusBadge value={vehicle?.p2h ?? "Belum"} kind="p2h" />
          </div>
          <p className="mt-1 text-[10px] text-ink-muted">
            {vehicle
              ? `${vehicle.type} · kapasitas ${vehicle.capacityKg} kg · ${
                  vehicle.coldChain ? "cold chain" : "tanpa cold chain"
                }`
              : "Hubungkan kendaraan melalui menu kelola akun."}
          </p>
        </div>
      </section>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">
          Fit to Work hari ini
        </h3>
        <div className="mt-2 rounded-xl border border-line p-3">
          {todayFit ? (
            <>
              <div className="space-y-1.5 text-[10px]">
                {FIT_ANSWER_LABELS.map(([key, label]) => {
                  const answer = todayFit.answers[key];
                  return (
                    <CheckRow
                      key={key}
                      label={label}
                      value={
                        answer === true ? "Ya" : answer === false ? "Tidak" : "—"
                      }
                      ok={answer === true}
                    />
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[9px] text-ink-muted">
                <span>
                  {timeLabel(todayFit.checkedAt)} ·{" "}
                  {dateLabel(todayFit.checkedAt)}
                </span>
                <StatusBadge
                  value={todayFit.passed ? "Lulus" : "Tidak lulus"}
                  kind="fit"
                />
              </div>
              {todayFit.note ? (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#fffaf0] px-2.5 py-2 text-[10px] leading-snug text-[#8a6a22]">
                  <CircleAlert className="mt-0.5 size-3 shrink-0" />
                  {todayFit.note}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-[11px] text-ink-muted">
              Belum ada pemeriksaan hari ini.
            </p>
          )}
        </div>
      </section>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">
          Order aktif
        </h3>
        <div className="mt-2 space-y-2">
          {active.length ? (
            active.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between rounded-lg border border-line px-3 py-2"
              >
                <div>
                  <b className="block text-[11px]">{order.id}</b>
                  <span className="text-[9px] text-ink-muted">
                    {order.recipient.zone} · {rupiah(order.fare)}
                  </span>
                </div>
                <StatusBadge value={order.status} />
              </div>
            ))
          ) : (
            <p className="rounded-lg bg-[#f8fbfa] px-3 py-3 text-[10px] text-ink-muted">
              Tidak ada order aktif.
            </p>
          )}
        </div>
      </section>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        {archived ? (
          <>
            <ActionButton
              variant="primary"
              className="flex-1"
              onClick={onRestore}
            >
              <RotateCcw />
              Pulihkan driver
            </ActionButton>
            <ActionButton variant="danger" onClick={onDelete}>
              <Trash2 />
              Hapus permanen
            </ActionButton>
          </>
        ) : (
          <>
            <ActionButton
              variant={driver.status === "Aktif" ? "outline" : "primary"}
              className="flex-1"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await onChangeStatus(
                    driver.status === "Aktif" ? "Istirahat" : "Aktif",
                  );
                })
              }
            >
              {driver.status === "Aktif"
                ? "Set istirahat"
                : "Aktifkan driver"}
            </ActionButton>
            {canManageAccounts ? (
              <ActionButton
                variant="ghost"
                className="text-danger"
                onClick={onArchive}
              >
                <Archive />
                Arsipkan
              </ActionButton>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8fbfa] px-2.5 py-2 text-center">
      <b className="block text-[15px] font-semibold">{value}</b>
      <span className="mt-0.5 block text-[9px] text-ink-muted">{label}</span>
    </div>
  );
}

function CheckRow({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-1">
      <span className="text-ink-muted">{label}</span>
      <span
        className={
          ok ? "font-medium text-brand-deep" : "font-medium text-danger"
        }
      >
        {value}
      </span>
    </div>
  );
}
