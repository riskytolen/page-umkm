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
import { fieldClass, textareaClass } from "./form-styles";
import { useJams } from "./store";
import type { P2HStatus, Vehicle } from "@/lib/jams/types";

const types: Vehicle["type"][] = ["Motor", "Van", "Pickup"];
const p2hOptions: P2HStatus[] = ["Lulus", "Perlu perbaikan", "Belum"];

export function CreateVehicleDialog({
  label = "Tambah unit",
  variant = "outline",
  className,
}: {
  label?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const { addVehicle } = useJams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [plate, setPlate] = useState("");
  const [type, setType] = useState<Vehicle["type"]>("Motor");
  const [capacityKg, setCapacityKg] = useState(25);
  const [coldChain, setColdChain] = useState(true);
  const [p2h, setP2h] = useState<P2HStatus>("Lulus");
  const [odometerKm, setOdometerKm] = useState(0);
  const [nextService, setNextService] = useState("");
  const [note, setNote] = useState("");

  function reset() {
    setPlate("");
    setType("Motor");
    setCapacityKg(25);
    setColdChain(true);
    setP2h("Lulus");
    setOdometerKm(0);
    setNextService("");
    setNote("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    startTransition(async () => {
      const vehicle = await addVehicle({
        plate,
        type,
        capacityKg,
        coldChain,
        p2h,
        odometerKm,
        nextService: nextService || undefined,
        note: note || undefined,
      });
      if (!vehicle) return;
      setOpen(false);
      reset();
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
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-[560px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="border-b border-line px-5 py-4">
            <DialogTitle className="text-[17px] font-semibold tracking-[-0.4px]">
              Tambah Kendaraan
            </DialogTitle>
            <DialogDescription className="text-[11px] text-ink-muted">
              Unit dan driver diperlukan agar order dapat masuk tahap pickup.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3.5 px-5 py-4 sm:grid-cols-2">
            <div>
              <span className="field-label">Plat nomor</span>
              <input
                value={plate}
                onChange={(event) => setPlate(event.target.value)}
                className={fieldClass}
                placeholder="B 1234 XYZ"
                required
                autoFocus
              />
            </div>
            <div>
              <span className="field-label">Tipe unit</span>
              <select
                value={type}
                onChange={(event) => setType(event.target.value as Vehicle["type"])}
                className={fieldClass}
              >
                {types.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="field-label">Kapasitas (kg)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={capacityKg}
                onChange={(event) => setCapacityKg(Number(event.target.value))}
                className={fieldClass}
                required
              />
            </div>
            <div>
              <span className="field-label">Odometer (km)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={odometerKm}
                onChange={(event) => setOdometerKm(Number(event.target.value))}
                className={fieldClass}
              />
            </div>
            <div>
              <span className="field-label">Status P2H</span>
              <select
                value={p2h}
                onChange={(event) => setP2h(event.target.value as P2HStatus)}
                className={fieldClass}
              >
                {p2hOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="field-label">Servis berikutnya</span>
              <input
                type="date"
                value={nextService}
                onChange={(event) => setNextService(event.target.value)}
                className={fieldClass}
              />
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-[11px] text-ink-soft sm:col-span-2">
              <input
                type="checkbox"
                checked={coldChain}
                onChange={(event) => setColdChain(event.target.checked)}
                className="size-4 accent-[#37bfa5]"
              />
              Unit memiliki box pendingin / cold chain
            </label>
            <div className="sm:col-span-2">
              <span className="field-label">Catatan (opsional)</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                className={textareaClass}
                placeholder="Kondisi khusus, jadwal servis, atau catatan unit"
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
              {pending ? "Menyimpan..." : "Simpan kendaraan"}
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
