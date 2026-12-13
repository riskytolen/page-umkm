"use client";

import { useState, useTransition } from "react";
import { KeyRound, LoaderCircle, Plus, UserRound } from "lucide-react";
import { ActionButton, type ButtonVariant } from "./buttons";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { fieldClass } from "./form-styles";
import {
  FormField,
  FormSection,
  PasswordField,
  generateTemporaryPassword,
} from "./form-field";
import {
  DRIVER_FIT_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  driverVehicleOptions,
} from "./driver-options";
import { useSessionProfile } from "./session-context";
import { useJams } from "./store";
import { Switch } from "@/components/ui/switch";
import { can } from "@/lib/auth/permissions";
import type { Driver, DriverStatus, FitStatus } from "@/lib/jams/types";

export function CreateDriverDialog({
  label = "Tambah driver",
  variant = "outline",
  className,
  onCreated,
}: {
  label?: string;
  variant?: ButtonVariant;
  className?: string;
  onCreated?: (driver: Driver) => void;
}) {
  const { addDriver, vehicles, accountManagementReady } = useJams();
  const profile = useSessionProfile();
  const canManageAccounts = can(profile.role, "driver.account.manage");
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [status, setStatus] = useState<DriverStatus>("Aktif");
  const [fit, setFit] = useState<FitStatus>("Lulus");
  const [vehicleId, setVehicleId] = useState("");
  const [rating, setRating] = useState(5);
  const [createAccount, setCreateAccount] = useState(accountManagementReady);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const vehicleOptions = driverVehicleOptions(vehicles);

  function reset() {
    setName("");
    setPhone("");
    setArea("");
    setStatus("Aktif");
    setFit("Lulus");
    setVehicleId("");
    setRating(5);
    setCreateAccount(accountManagementReady);
    setEmail("");
    setPassword("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    startTransition(async () => {
      const driver = await addDriver({
        name,
        phone,
        area,
        status,
        fit,
        vehicleId: vehicleId || undefined,
        rating,
        ...(canManageAccounts && createAccount
          ? { account: { email, password } }
          : {}),
      });
      if (!driver) return;
      setOpen(false);
      reset();
      onCreated?.(driver);
    });
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <ActionButton variant={variant} className={className} type="button">
          <Plus />
          {label}
        </ActionButton>
      }
      title="Tambah Driver"
      description={
        canManageAccounts
          ? "Lengkapi data operasional. Super Admin juga dapat langsung membuatkan akun aplikasi Android."
          : "Lengkapi data operasional driver. Akun aplikasi dibuat oleh Super Admin."
      }
      icon={UserRound}
      size={canManageAccounts ? "lg" : "md"}
      onSubmit={handleSubmit}
      bodyClassName="grid gap-3.5 sm:grid-cols-2"
      footer={
        <>
          <ActionButton
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Batal
          </ActionButton>
          <ActionButton type="submit" variant="primary" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Plus />}
            {pending ? "Menyimpan..." : "Simpan driver"}
          </ActionButton>
        </>
      }
    >
      <div className="sm:col-span-2">
        <span className="field-label">Nama driver</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={fieldClass}
          placeholder="Nama lengkap"
          required
          autoFocus
        />
      </div>
      <div>
        <span className="field-label">Nomor telepon</span>
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={fieldClass}
          placeholder="0812-xxxx-xxxx"
          required
        />
      </div>
      <div>
        <span className="field-label">Area</span>
        <input
          value={area}
          onChange={(event) => setArea(event.target.value)}
          className={fieldClass}
          placeholder="Depok"
          required
        />
      </div>
      <div>
        <span className="field-label">Status</span>
        <AppSelect
          value={status}
          onChange={(next) => setStatus(next as DriverStatus)}
          options={DRIVER_STATUS_OPTIONS}
          aria-label="Status driver"
        />
      </div>
      <div>
        <span className="field-label">Fit to Work</span>
        <AppSelect
          value={fit}
          onChange={(next) => setFit(next as FitStatus)}
          options={DRIVER_FIT_OPTIONS}
          aria-label="Fit to Work"
        />
      </div>
      <div>
        <span className="field-label">Kendaraan</span>
        <AppSelect
          value={vehicleId || "__none"}
          onChange={(next) => setVehicleId(next === "__none" ? "" : next)}
          options={vehicleOptions}
          aria-label="Kendaraan driver"
        />
      </div>
      <div>
        <span className="field-label">Rating awal</span>
        <input
          type="number"
          min={0}
          max={5}
          step={0.1}
          value={rating}
          onChange={(event) => setRating(Number(event.target.value))}
          className={fieldClass}
        />
      </div>

      {canManageAccounts ? (
        <FormSection
          title="Akun aplikasi driver"
          description="Buat akun login Supabase yang hanya dapat mengakses order milik driver ini."
          icon={KeyRound}
          className="sm:col-span-2"
          tone="blue"
        >
          {accountManagementReady ? (
            <>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#f8fbfa] px-3 py-2.5">
                <div>
                  <b className="block text-[11px] font-medium text-ink">
                    Buat akun sekarang
                  </b>
                  <p className="mt-0.5 text-[10px] text-ink-muted">
                    Driver wajib mengganti password saat login pertama.
                  </p>
                </div>
                <Switch
                  checked={createAccount}
                  onCheckedChange={setCreateAccount}
                  aria-label="Buat akun aplikasi driver"
                  className="data-checked:bg-brand data-unchecked:bg-[#dce5e2]"
                />
              </div>

              {createAccount ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <FormField
                    label="Email login"
                    hint="Gunakan email yang dapat diakses driver."
                    required
                  >
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={fieldClass}
                      placeholder="driver@jams.id"
                      autoComplete="off"
                      required
                    />
                  </FormField>
                  <FormField
                    label="Password awal"
                    hint="Minimal 8 karakter, huruf dan angka."
                    required
                  >
                    <PasswordField
                      value={password}
                      onChange={setPassword}
                      onGenerate={() =>
                        setPassword(generateTemporaryPassword())
                      }
                      autoComplete="new-password"
                      required
                    />
                  </FormField>
                </div>
              ) : null}
            </>
          ) : (
            <div className="rounded-lg border border-[#f2dfb6] bg-warn-soft/60 px-3 py-2.5 text-[10px] leading-relaxed text-[#8a6a22]">
              Akun driver belum dapat dibuat karena{" "}
              <code className="font-mono text-[10px]">
                SUPABASE_SERVICE_ROLE_KEY
              </code>{" "}
              belum dikonfigurasi atau migrasi akun driver belum dijalankan.
              Data driver tetap dapat disimpan tanpa akun.
            </div>
          )}
        </FormSection>
      ) : null}
    </AppDialog>
  );
}
