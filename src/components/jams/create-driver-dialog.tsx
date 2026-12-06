"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ActionButton, type ButtonVariant } from "./buttons";
import { fieldClass } from "./form-styles";
import { useJams } from "./store";
import type { Driver, DriverStatus, FitStatus } from "@/lib/jams/types";

const statuses: DriverStatus[] = ["Aktif", "Istirahat", "Off"];
const fitStatuses: FitStatus[] = ["Lulus", "Menunggu", "Tidak lulus", "Belum"];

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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<ActionButton variant={variant} className={className} type="button" />}
      >
        <Plus />
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-[540px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="border-b border-line px-5 py-4">
            <DialogTitle className="text-[17px] font-semibold tracking-[-0.4px]">
              Tambah Driver
            </DialogTitle>
            <DialogDescription className="text-[11px] text-ink-muted">
              Driver dengan status Aktif dan Fit to Work Lulus dapat ditugaskan
              ke order.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3.5 px-5 py-4 sm:grid-cols-2">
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
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as DriverStatus)
                }
                className={fieldClass}
              >
                {statuses.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="field-label">Fit to Work</span>
              <select
                value={fit}
                onChange={(event) => setFit(event.target.value as FitStatus)}
                className={fieldClass}
              >
                {fitStatuses.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="field-label">Kendaraan</span>
              <select
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                className={fieldClass}
              >
                <option value="">Tanpa kendaraan</option>
                {vehicles
                  .filter((vehicle) => vehicle.isActive !== false)
                  .map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.plate} · {vehicle.type}
                    </option>
                  ))}
              </select>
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
          </div>

          <DialogFooter className="flex-row justify-end gap-2 border-t border-line px-5 py-3.5">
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
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
