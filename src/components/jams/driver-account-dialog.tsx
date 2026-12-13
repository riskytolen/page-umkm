"use client";

import { useState, useTransition } from "react";
import {
  Check,
  Copy,
  KeyRound,
  LoaderCircle,
  Mail,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import { ActionButton } from "./buttons";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { FormField, FormSection, PasswordField, generateTemporaryPassword } from "./form-field";
import {
  DRIVER_FIT_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  driverVehicleOptions,
} from "./driver-options";
import { useJams } from "./store";
import type { Driver, DriverStatus, FitStatus } from "@/lib/jams/types";

type Mode = "link" | "reset" | "edit";

const modeConfig: Record<
  Mode,
  {
    title: string;
    description: string;
    submit: string;
    icon: typeof KeyRound;
  }
> = {
  link: {
    title: "Buat Akun Driver",
    description:
      "Akun ini dipakai driver untuk login ke aplikasi Android. Driver wajib mengganti password saat login pertama.",
    submit: "Buat akun",
    icon: KeyRound,
  },
  reset: {
    title: "Reset Password Driver",
    description:
      "Password baru akan langsung aktif. Sampaikan password sementara ini melalui kanal yang aman.",
    submit: "Simpan password",
    icon: ShieldCheck,
  },
  edit: {
    title: "Kelola Akun Driver",
    description:
      "Perbarui data operasional dan email login driver. Perubahan berlaku pada panel admin dan aplikasi Android.",
    submit: "Simpan perubahan",
    icon: Pencil,
  },
};

export function DriverAccountDialog({
  driver,
  mode,
  open,
  onOpenChange,
}: {
  driver: Driver;
  mode: Mode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!open) return null;

  return (
    <DriverAccountDialogContent
      key={`${mode}-${driver.id}`}
      driver={driver}
      mode={mode}
      onOpenChange={onOpenChange}
    />
  );
}

function DriverAccountDialogContent({
  driver,
  mode,
  onOpenChange,
}: {
  driver: Driver;
  mode: Mode;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    vehicles,
    addDriverAccount,
    updateDriverAccount,
    resetDriverPassword,
  } = useJams();
  const [pending, startTransition] = useTransition();
  const config = modeConfig[mode];

  const [email, setEmail] = useState(driver.email ?? "");
  const [password, setPassword] = useState(
    mode === "reset" ? generateTemporaryPassword() : "",
  );
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState(driver.name);
  const [phone, setPhone] = useState(driver.phone);
  const [area, setArea] = useState(driver.area);
  const [status, setStatus] = useState<DriverStatus>(driver.status);
  const [fit, setFit] = useState<FitStatus>(driver.fit);
  const [vehicleId, setVehicleId] = useState(driver.vehicleId || "__none");
  const [rating, setRating] = useState(driver.rating);

  const vehicleOptions = driverVehicleOptions(vehicles);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();

    startTransition(async () => {
      if (mode === "link") {
        const saved = await addDriverAccount(driver.id, email, password);
        if (saved) onOpenChange(false);
        return;
      }

      if (mode === "reset") {
        const saved = await resetDriverPassword(driver.id, password);
        if (saved) onOpenChange(false);
        return;
      }

      const saved = await updateDriverAccount({
        driverId: driver.id,
        name,
        phone,
        area,
        status,
        fit,
        vehicleId: vehicleId === "__none" ? undefined : vehicleId,
        rating,
        email,
      });
      if (saved) onOpenChange(false);
    });
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <AppDialog
      open
      onOpenChange={(next) => {
        if (!next) onOpenChange(false);
      }}
      title={config.title}
      description={config.description}
      icon={config.icon}
      size={mode === "edit" ? "lg" : "sm"}
      onSubmit={handleSubmit}
      bodyClassName="grid gap-3.5"
      contentClassName="z-[70]"
      overlayClassName="z-[60]"
      footer={
        <>
          <ActionButton
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Batal
          </ActionButton>
          <ActionButton type="submit" variant="primary" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Check />}
            {pending ? "Menyimpan..." : config.submit}
          </ActionButton>
        </>
      }
    >
      {mode !== "edit" ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#dcefe7] bg-[#f4fbf8] p-3">
          <span className="grid size-9 place-items-center rounded-full bg-white text-brand-deep">
            <KeyRound className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[12px] font-semibold text-ink">
              {driver.name}
            </b>
            <p className="truncate text-[10px] text-ink-muted">
              {driver.area} · {driver.phone}
            </p>
          </div>
          <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-medium text-brand-deep">
            {driver.email ? "Akun terhubung" : "Belum punya akun"}
          </span>
        </div>
      ) : null}

      {mode === "edit" ? (
        <>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <FormField label="Nama driver" required>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                placeholder="Nama lengkap"
                required
              />
            </FormField>
            <FormField
              label="Email login"
              hint="Email ini dipakai driver untuk masuk ke aplikasi."
              required
            >
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                placeholder="driver@jams.id"
                required
              />
            </FormField>
            <FormField label="Nomor telepon" required>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                placeholder="0812-xxxx-xxxx"
                required
              />
            </FormField>
            <FormField label="Area" required>
              <input
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                placeholder="Depok"
                required
              />
            </FormField>
            <FormField label="Status operasional">
              <AppSelect
                value={status}
                onChange={(next) => setStatus(next as DriverStatus)}
                options={DRIVER_STATUS_OPTIONS}
                aria-label="Status operasional driver"
              />
            </FormField>
            <FormField label="Fit to Work">
              <AppSelect
                value={fit}
                onChange={(next) => setFit(next as FitStatus)}
                options={DRIVER_FIT_OPTIONS}
                aria-label="Fit to Work driver"
              />
            </FormField>
            <FormField label="Kendaraan">
              <AppSelect
                value={vehicleId}
                onChange={setVehicleId}
                options={vehicleOptions}
                aria-label="Kendaraan driver"
              />
            </FormField>
            <FormField label="Rating">
              <input
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </FormField>
          </div>

          <FormSection
            title="Keamanan akun"
            description="Gunakan menu reset password bila driver lupa kata sandi."
            icon={ShieldCheck}
            tone="amber"
          >
            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#fbfcfc] px-3 py-2.5">
              <div className="min-w-0">
                <b className="block text-[11px] text-ink">
                  {driver.mustChangePassword
                    ? "Driver wajib mengganti password"
                    : "Password sudah diperbarui driver"}
                </b>
                <p className="mt-0.5 text-[10px] text-ink-muted">
                  Reset password tidak menghapus riwayat order driver.
                </p>
              </div>
              <span
                className={
                  driver.mustChangePassword
                    ? "rounded-full bg-warn-soft px-2 py-0.5 text-[9px] font-medium text-[#946b19]"
                    : "rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-medium text-brand-deep"
                }
              >
                {driver.mustChangePassword ? "Perlu diganti" : "Aman"}
              </span>
            </div>
          </FormSection>
        </>
      ) : (
        <>
          {mode === "link" ? (
            <FormField
              label="Email login"
              hint="Gunakan email aktif yang dapat diakses driver."
              required
            >
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-white pr-3 pl-9 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15"
                  placeholder="driver@jams.id"
                  autoComplete="off"
                  required
                />
              </div>
            </FormField>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-[#fbfcfc] px-3 py-2.5">
              <div className="min-w-0">
                <span className="block text-[10px] text-ink-muted">Email akun</span>
                <b className="block truncate text-[12px] font-medium text-ink">
                  {driver.email}
                </b>
              </div>
              <Mail className="size-4 shrink-0 text-ink-muted" />
            </div>
          )}

          <FormField
            label={mode === "reset" ? "Password sementara" : "Password awal"}
            hint="Minimal 8 karakter, mengandung huruf dan angka."
            required
          >
            <PasswordField
              value={password}
              onChange={setPassword}
              onGenerate={() => {
                setPassword(generateTemporaryPassword());
                setCopied(false);
              }}
              autoComplete="new-password"
              required
            />
          </FormField>

          {password ? (
            <button
              type="button"
              onClick={copyPassword}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#d5dfdc] px-3 py-2 text-[10px] font-medium text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft/40"
            >
              {copied ? (
                <Check className="size-3.5 text-brand-deep" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied ? "Password disalin" : "Salin password sementara"}
            </button>
          ) : null}
        </>
      )}
    </AppDialog>
  );
}
