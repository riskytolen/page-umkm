"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Plus, UserRound } from "lucide-react";
import { ActionButton, type ButtonVariant } from "./buttons";
import { AppDialog } from "./app-dialog";
import { fieldClass } from "./form-styles";
import { useJams } from "./store";
import type { Customer } from "@/lib/jams/types";

const initialState = {
  name: "",
  category: "Frozen food",
  phone: "",
  area: "",
  pickupAddress: "",
};

export function CreateCustomerDialog({
  label = "Tambah customer",
  variant = "outline",
  className,
  onCreated,
}: {
  label?: string;
  variant?: ButtonVariant;
  className?: string;
  onCreated?: (customer: Customer) => void;
}) {
  const { addCustomer } = useJams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(initialState);

  function setField<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function reset() {
    setForm(initialState);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    startTransition(async () => {
      const customer = await addCustomer({
        name: form.name,
        category: form.category,
        phone: form.phone,
        area: form.area,
        pickupAddress: form.pickupAddress,
      });
      if (!customer) return;
      setOpen(false);
      reset();
      onCreated?.(customer);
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
      title="Tambah Customer"
      description="Data customer dibutuhkan sebelum order pertama dapat dibuat."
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
            {pending ? "Menyimpan..." : "Simpan customer"}
          </ActionButton>
        </>
      }
    >
      <div className="sm:col-span-2">
        <span className="field-label">Nama usaha</span>
        <input
          value={form.name}
          onChange={(event) => setField("name", event.target.value)}
          className={fieldClass}
          placeholder="Contoh: Dapur Beku Depok"
          required
          autoFocus
        />
      </div>
      <div>
        <span className="field-label">Kategori</span>
        <input
          value={form.category}
          onChange={(event) => setField("category", event.target.value)}
          className={fieldClass}
          placeholder="Frozen food"
          required
        />
      </div>
      <div>
        <span className="field-label">Nomor telepon</span>
        <input
          value={form.phone}
          onChange={(event) => setField("phone", event.target.value)}
          className={fieldClass}
          placeholder="0812-xxxx-xxxx"
          required
        />
      </div>
      <div>
        <span className="field-label">Area</span>
        <input
          value={form.area}
          onChange={(event) => setField("area", event.target.value)}
          className={fieldClass}
          placeholder="Depok"
          required
        />
      </div>
      <div className="sm:col-span-2">
        <span className="field-label">Alamat pickup</span>
        <input
          value={form.pickupAddress}
          onChange={(event) => setField("pickupAddress", event.target.value)}
          className={fieldClass}
          placeholder="Jl. Margonda Raya No. 42, Depok"
          required
        />
      </div>
    </AppDialog>
  );
}
