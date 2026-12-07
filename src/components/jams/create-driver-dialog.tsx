"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Plus, UserRound } from "lucide-react";
import { ActionButton, type ButtonVariant } from "./buttons";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { fieldClass } from "./form-styles";
import { useJams } from "./store";
import type { Driver, DriverStatus, FitStatus } from "@/lib/jams/types";

const statusOptions: Array<{
  value: DriverStatus;
  label: string;
  description: string;
}> = [
  { value: "Aktif", label: "Aktif", description: "Siap menerima penugasan" },
  {
    value: "Istirahat",
    label: "Istirahat",
    description: "Sementara tidak ditugaskan",
  },
  { value: "Off", label: "Off", description: "Tidak masuk hari ini" },
];

const fitOptions: Array<{
  value: FitStatus;
  label: string;
  description: string;
}> = [
  { value: "Lulus", label: "Lulus", description: "Boleh ditugaskan ke order" },
  { value: "Menunggu", label: "Menunggu", description: "Menunggu pemeriksaan" },
  {
    value: "Tidak lulus",
    label: "Tidak lulus",
    description: "Tidak boleh ditugaskan",
  },
  { value: "Belum", label: "Belum", description: "Belum diperiksa" },
];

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
  const { addDriver, vehicles } = useJams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [status, setStatus] = useState<DriverStatus>("Aktif");
  const [fit, setFit] = useState<FitStatus>("Lulus");
  const [vehicleId, setVehicleId] = useState("");
  const [rating, setRating] = useState(5);

  const vehicleOptions = [
    {
      value: "__none",
      label: "Tanpa kendaraan",
      description: "Driver tetap dapat ditugaskan tanpa unit",
    },
    ...vehicles
      .filter((vehicle) => vehicle.isActive !== false)
      .map((vehicle) => ({
        value: vehicle.id,
        label: `${vehicle.plate} · ${vehicle.type}`,
        description: `${vehicle.capacityKg} kg${vehicle.coldChain ? " · cold chain" : ""}`,
      })),
  ];

  function reset() {
    setName("");
    setPhone("");
    setArea("");
    setStatus("Aktif");
    setFit("Lulus");
    setVehicleId("");
    setRating(5);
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
      description="Driver dengan status Aktif dan Fit to Work Lulus dapat ditugaskan ke order."
      icon={UserRound}
      size="md"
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
          options={statusOptions}
          aria-label="Status driver"
        />
      </div>
      <div>
        <span className="field-label">Fit to Work</span>
        <AppSelect
          value={fit}
          onChange={(next) => setFit(next as FitStatus)}
          options={fitOptions}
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
    </AppDialog>
  );
}
