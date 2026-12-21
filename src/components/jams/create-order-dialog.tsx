"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CalendarDays,
  Check,
  Info,
  LoaderCircle,
  MapPin,
  PackagePlus,
  Plus,
  Snowflake,
  Thermometer,
} from "lucide-react";
import { toast } from "sonner";
import { SERVICE_PRICING } from "@/lib/jams/data";
import {
  MAX_DISTANCE_KM,
  MINIMUM_FARE,
  MINIMUM_WEIGHT_KG,
  PRICE_PER_KG,
  calculateFare,
} from "@/lib/jams/tariff";
import { rupiah } from "@/lib/jams/format";
import type {
  CodCollectionPoint,
  PaymentMethod,
  ServiceType,
} from "@/lib/jams/types";
import { AppDialog } from "./app-dialog";
import { AppSelect } from "./app-select";
import { ActionButton } from "./buttons";
import { CreateCustomerDialog } from "./create-customer-dialog";
import { useJams } from "./store";
import { cn } from "@/lib/utils";

const windows = [
  "09:00 – 11:00",
  "11:00 – 13:00",
  "13:00 – 15:00",
  "15:00 – 17:00",
  "17:00 – 19:00",
];

const fieldClass =
  "h-9 w-full rounded-lg border border-input bg-white px-2.5 text-[12px] text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20";

export function CreateOrderDialog({
  label = "Buat Order",
  variant = "primary",
  className,
}: {
  label?: string;
  variant?: "primary" | "outline";
  className?: string;
}) {
  const { addOrder, customers } = useJams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const activeCustomers = useMemo(
    () => customers.filter((customer) => customer.isActive !== false),
    [customers],
  );
  const [customerId, setCustomerId] = useState(activeCustomers[0]?.id ?? "");
  const [service, setService] = useState<ServiceType>("Frozen");
  const [weight, setWeight] = useState(1);
  const [area, setArea] = useState(activeCustomers[0]?.area ?? "");
  const [distance, setDistance] = useState(6.4);
  const [recipientName, setRecipientName] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Transfer");
  const [codCollectionPoint, setCodCollectionPoint] =
    useState<CodCollectionPoint>("Drop-off");
  const [window, setWindow] = useState(windows[1]);
  const [notes, setNotes] = useState("");

  const customer =
    activeCustomers.find((item) => item.id === customerId) ?? activeCustomers[0];
  const selectedCustomerId = customer?.id ?? "";
  const distanceInvalid = !Number.isFinite(distance) || distance <= 0;
  const distanceTooFar = Number.isFinite(distance) && distance > MAX_DISTANCE_KM;
  const distanceError = distanceInvalid || distanceTooFar;
  const weightInvalid = !Number.isFinite(weight) || weight < MINIMUM_WEIGHT_KG;

  const fare = useMemo(() => calculateFare(weight), [weight]);
  const customerOptions = useMemo(
    () =>
      activeCustomers.map((item) => ({
        value: item.id,
        label: item.name,
        description: `${item.category} · ${item.area}`,
      })),
    [activeCustomers],
  );
  const windowOptions = windows.map((item) => ({
    value: item,
    label: item,
    description: item === windows[1] ? "Slot paling sering dipilih" : undefined,
  }));

  function reset() {
    setCustomerId(activeCustomers[0]?.id ?? "");
    setService("Frozen");
    setWeight(1);
    setArea(activeCustomers[0]?.area ?? "");
    setDistance(6.4);
    setRecipientName("");
    setDropoff("");
    setMethod("Transfer");
    setCodCollectionPoint("Drop-off");
    setWindow(windows[1]);
    setNotes("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCustomerId) {
      toast.error("Customer belum dipilih", {
        description: "Tambahkan customer terlebih dahulu sebelum membuat order.",
      });
      return;
    }
    if (distanceError) {
      toast.error("Jarak tujuan belum valid", {
        description: `Isi jarak 0,1–${MAX_DISTANCE_KM} km dari titik jemput.`,
      });
      return;
    }
    if (weightInvalid) {
      toast.error("Berat belum valid", {
        description: `Berat minimum ${MINIMUM_WEIGHT_KG} kg.`,
      });
      return;
    }

    startTransition(async () => {
      const order = await addOrder({
        customerId: selectedCustomerId,
        service,
        weightKg: weight,
        recipientName: recipientName || "Penerima",
        dropoffAddress: dropoff || "Alamat penerima belum diisi",
        zone: area.trim(),
        distanceKm: distance,
        method,
        codCollectionPoint,
        pickupWindow: window,
        notes: notes || undefined,
      });
      if (!order) return;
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
      title="Buat Order Baru"
      description="Input manual untuk pesanan dari WhatsApp atau telepon. Tarif dihitung otomatis dari berat dan layanan."
      icon={PackagePlus}
      size="lg"
      onSubmit={handleSubmit}
      bodyClassName="grid gap-4 sm:grid-cols-2"
      footer={
        <>
          <ActionButton
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Batal
          </ActionButton>
          <ActionButton
            type="submit"
            variant="primary"
            disabled={
              distanceError || weightInvalid || !selectedCustomerId || pending
            }
          >
            {pending ? <LoaderCircle className="animate-spin" /> : <Check />}
            {pending ? "Menyimpan..." : "Simpan order"}
          </ActionButton>
        </>
      }
    >
      <div className="sm:col-span-2">
        <span className="field-label">Customer</span>
        {activeCustomers.length ? (
          <>
            <AppSelect
              value={selectedCustomerId}
              onChange={(id) => {
                setCustomerId(id);
                const next = activeCustomers.find((item) => item.id === id);
                if (next) setArea(next.area);
              }}
              options={customerOptions}
              placeholder="Pilih customer"
              aria-label="Customer"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <p className="flex min-w-0 items-start gap-1.5 text-[10px] leading-snug text-ink-muted">
                <Info className="mt-0.5 size-3 shrink-0" />
                Pickup: {customer?.pickupAddress ?? "-"}
              </p>
              <CreateCustomerDialog
                label="Customer baru"
                variant="ghost"
                className="h-7 px-2 text-[10px]"
                onCreated={(created) => {
                  setCustomerId(created.id);
                  setArea(created.area);
                }}
              />
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-[#dce5e2] bg-[#fbfcfc] p-3.5">
            <p className="text-[11px] leading-relaxed text-ink-muted">
              Belum ada customer. Tambahkan customer pertama untuk mulai membuat
              order.
            </p>
            <CreateCustomerDialog
              label="Tambah customer pertama"
              variant="subtle"
              className="mt-2.5 h-8 px-3 text-[11px]"
              onCreated={(created) => {
                setCustomerId(created.id);
                setArea(created.area);
              }}
            />
          </div>
        )}
      </div>

            <div className="sm:col-span-2">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-[0.01em] text-ink-muted">
                  Jenis layanan
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6fb] px-2 py-0.5 text-[9px] font-medium text-[#3974d9]">
                  <Snowflake className="size-2.5" />
                  Cold chain wajib
                </span>
              </div>
              <div role="group" aria-label="Jenis layanan" className="grid grid-cols-2 gap-2">
                {SERVICE_PRICING.map((item) => {
                  const active = service === item.service;
                  const Icon = item.service === "Frozen" ? Snowflake : Thermometer;
                  return (
                    <button
                      key={item.service}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setService(item.service)}
                      className={cn(
                        "group relative flex flex-col gap-2 rounded-xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-[#f3fbf8] ring-1 ring-brand/25 shadow-[0_6px_16px_-10px_rgba(53,157,133,0.55)]"
                          : "border-line bg-white hover:border-[#cfe0dc] hover:bg-[#fbfdfc]",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-lg transition-colors",
                              active
                                ? "bg-brand text-white"
                                : "bg-[#f2f6f5] text-ink-soft group-hover:bg-[#eaf3f0]",
                            )}
                          >
                            <Icon className="size-4" strokeWidth={1.9} />
                          </span>
                          <b className="truncate text-[12px] font-semibold text-ink">
                            {item.service}
                          </b>
                        </span>
                        <span
                          className={cn(
                            "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                            active
                              ? "border-brand bg-brand text-white"
                              : "border-line-strong text-transparent",
                          )}
                        >
                          <Check className="size-2.5" strokeWidth={3} />
                        </span>
                      </span>
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[10px] text-ink-muted">{item.temp}</span>
                        <span
                          className={cn(
                            "text-[9.5px] font-medium",
                            active ? "text-brand-deep" : "text-ink-muted",
                          )}
                        >
                          {rupiah(PRICE_PER_KG)}/kg
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[9.5px] leading-snug text-ink-muted">
                <Info className="mt-0.5 size-3 shrink-0" />
                Tarif sama untuk Frozen &amp; Chilled: {rupiah(PRICE_PER_KG)}/kg, minimum{" "}
                {MINIMUM_WEIGHT_KG} kg ({rupiah(MINIMUM_FARE)}). Biaya cold chain sudah
                termasuk.
              </p>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-[#dcefe7] bg-[#f4fbf8] p-3.5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-deep">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-[12px] font-semibold text-ink">
                      Cakupan layanan 0–{MAX_DISTANCE_KM} km
                    </b>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-medium text-brand-deep">
                      Satu area
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
                    Semua tujuan dalam radius {MAX_DISTANCE_KM} km memakai tarif yang sama.
                    Jarak dihitung dari titik jemput; di atas {MAX_DISTANCE_KM} km tidak
                    dilayani.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <span className="field-label">Berat (kg)</span>
              <input
                type="number"
                min={MINIMUM_WEIGHT_KG}
                step={0.5}
                value={weight}
                onChange={(event) => setWeight(Number(event.target.value))}
                className={cn(fieldClass, weightInvalid && "border-danger focus:border-danger")}
                required
              />
              <p
                className={cn(
                  "mt-1 text-[9px]",
                  weightInvalid ? "text-danger" : "text-ink-muted",
                )}
              >
                Minimum {MINIMUM_WEIGHT_KG} kg.
              </p>
            </div>
            <div>
              <span className="field-label">Jarak (km)</span>
              <input
                type="number"
                min={0.1}
                max={MAX_DISTANCE_KM}
                step={0.1}
                value={distance}
                onChange={(event) => setDistance(Number(event.target.value))}
                className={cn(fieldClass, distanceError && "border-danger focus:border-danger")}
                required
              />
              <p
                className={cn(
                  "mt-1 text-[9px]",
                  distanceError ? "text-danger" : "text-ink-muted",
                )}
              >
                {distanceTooFar
                  ? `Maksimal ${MAX_DISTANCE_KM} km dari titik jemput.`
                  : distanceInvalid
                    ? "Isi jarak lebih dari 0 km."
                    : `Dari titik jemput · maks. ${MAX_DISTANCE_KM} km.`}
              </p>
            </div>

            <div>
              <span className="field-label">Nama penerima</span>
              <input
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                className={fieldClass}
                placeholder="Contoh: Ibu Ratna"
                required
              />
            </div>
            <div>
              <span className="field-label">Jadwal pickup</span>
              <AppSelect
                value={window}
                onChange={setWindow}
                options={windowOptions}
                aria-label="Jadwal pickup"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                <div>
                  <span className="field-label">Alamat pengantaran</span>
                  <input
                    value={dropoff}
                    onChange={(event) => setDropoff(event.target.value)}
                    className={fieldClass}
                    placeholder="Jl. Contoh No. 10, Kelurahan"
                    required
                  />
                </div>
                <div>
                  <span className="field-label">Kota/area tujuan</span>
                  <input
                    value={area}
                    onChange={(event) => setArea(event.target.value)}
                    className={fieldClass}
                    placeholder="Contoh: Tangerang"
                    required
                  />
                </div>
              </div>
              <p className="mt-1 text-[9px] text-ink-muted">
                Kota/area hanya untuk alamat. Tarif tetap {rupiah(PRICE_PER_KG)}/kg.
              </p>
            </div>

            <div className="sm:col-span-2">
              <span className="field-label">Metode pembayaran</span>
              <div className="flex gap-1.5">
                {(["Transfer", "QRIS", "COD"] as PaymentMethod[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMethod(item)}
                    className={cn(
                      "h-8 flex-1 rounded-lg border text-[11px] font-medium transition-colors",
                      method === item
                        ? "border-brand bg-brand-soft text-brand-deep"
                        : "border-line text-ink-muted hover:border-[#d5dedd]",
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
              {method === "COD" ? (
                <div className="mt-3 rounded-xl border border-line bg-[#f8fbfa] p-3">
                  <span className="field-label">Titik penagihan COD</span>
                  <div className="flex gap-1.5">
                    {(["Pickup", "Drop-off"] as CodCollectionPoint[]).map(
                      (item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCodCollectionPoint(item)}
                          className={cn(
                            "h-8 flex-1 rounded-lg border text-[11px] font-medium transition-colors",
                            codCollectionPoint === item
                              ? "border-brand bg-brand-soft text-brand-deep"
                              : "border-line bg-white text-ink-muted hover:border-[#d5dedd]",
                          )}
                        >
                          {item === "Pickup" ? "Saat pickup" : "Saat drop-off"}
                        </button>
                      ),
                    )}
                  </div>
                  <p className="mt-1.5 text-[9px] leading-snug text-ink-muted">
                    Satu titik penagihan per order. Driver mencatat uang diterima;
                    Finance tetap memverifikasi setoran.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <span className="field-label">Catatan (opsional)</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                className="w-full resize-none rounded-lg border border-input bg-white px-2.5 py-2 text-[12px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                placeholder="Instruksi khusus, patokan alamat, atau pesan dari customer"
              />
            </div>

            <div className="rounded-xl border border-[#dcefe7] bg-[#f4fbf8] p-3.5 sm:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium tracking-[0.4px] text-brand-deep uppercase">
                      Estimasi tarif
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold text-ink-soft">
                      {service}
                    </span>
                  </div>
                  <b className="mt-1 block text-[20px] tracking-[-0.6px]">{rupiah(fare)}</b>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
                    {weight < MINIMUM_WEIGHT_KG
                      ? `Minimum ${MINIMUM_WEIGHT_KG} kg × ${rupiah(PRICE_PER_KG)}/kg`
                      : `${weight.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg × ${rupiah(PRICE_PER_KG)}/kg`}
                    {" · termasuk cold chain"}
                  </p>
                </div>
                <span className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-medium text-ink-soft">
                  <CalendarDays className="size-3" /> Pickup {window}
                </span>
              </div>
            </div>
    </AppDialog>
  );
}
