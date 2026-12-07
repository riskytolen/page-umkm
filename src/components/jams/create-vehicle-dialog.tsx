"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Plus, Truck } from "lucide-react";
import { ActionButton, type ButtonVariant } from "./buttons";
import { AppDatePicker } from "./app-date-picker";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { fieldClass, textareaClass } from "./form-styles";
import { useJams } from "./store";
import { Switch } from "@/components/ui/switch";
import type { P2HStatus, Vehicle } from "@/lib/jams/types";

const typeOptions = [
  { value: "Motor", label: "Motor", description: "Lincah untuk area padat" },
  { value: "Van", label: "Van", description: "Kapasitas menengah" },
  { value: "Pickup", label: "Pickup", description: "Muatan lebih besar" },
];
const p2hOptions: Array<{
  value: P2HStatus;
  label: string;
  description: string;
}> = [
  { value: "Lulus", label: "Lulus", description: "Siap beroperasi" },
  {
    value: "Perlu perbaikan",
    label: "Perlu perbaikan",
    description: "Belum boleh ditugaskan",
  },
  { value: "Belum", label: "Belum", description: "Belum diperiksa" },
];

export function CreateVehicleDialog({
  label = "Tambah unit",
  variant = "outline",
  className,
}: {
  label?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const { addVehicle, today } = useJams();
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
    <AppDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <ActionButton variant={variant} className={className} type="button">
          <Plus />
          {label}
        </ActionButton>
      }
      title="Tambah Kendaraan"
      description="Lengkapi identitas unit, kapasitas, dan kesiapan operasional."
      icon={Truck}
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
            {pending ? "Menyimpan..." : "Simpan kendaraan"}
          </ActionButton>
        </>
      }
    >
      <div>
        <span className="field-label">Plat nomor</span>
        <input
          value={plate}
          onChange={(event) => setPlate(event.target.value.toUpperCase())}
          className={`${fieldClass} font-semibold tracking-[0.4px] uppercase`}
          placeholder="B 1234 XYZ"
          required
          autoFocus
        />
      </div>
      <div>
        <span className="field-label">Tipe unit</span>
        <AppSelect
          value={type}
          onChange={(next) => setType(next as Vehicle["type"])}
          options={typeOptions}
          aria-label="Tipe unit"
        />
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
        <AppSelect
          value={p2h}
          onChange={(next) => setP2h(next as P2HStatus)}
          options={p2hOptions}
          aria-label="Status P2H"
        />
      </div>
      <div>
        <span className="field-label">Servis berikutnya</span>
        <AppDatePicker
          value={nextService}
          onChange={setNextService}
          min={today}
          today={today}
          placeholder="Pilih tanggal servis"
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#fbfcfc] px-3.5 py-3 sm:col-span-2">
        <div className="min-w-0">
          <b className="block text-[11px] font-semibold text-ink">
            Box pendingin / cold chain
          </b>
          <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
            Aktifkan jika unit memiliki pendingin untuk Frozen atau Chilled.
          </p>
        </div>
        <Switch
          checked={coldChain}
          onCheckedChange={setColdChain}
          aria-label="Cold chain"
          className="data-checked:bg-brand data-unchecked:bg-[#dce5e2]"
        />
      </div>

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
    </AppDialog>
  );
}
