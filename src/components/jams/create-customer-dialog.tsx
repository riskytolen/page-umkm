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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<ActionButton variant={variant} className={className} type="button" />}
      >
        <Plus />
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-[520px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="border-b border-line px-5 py-4">
            <DialogTitle className="text-[17px] font-semibold tracking-[-0.4px]">
              Tambah Customer
            </DialogTitle>
            <DialogDescription className="text-[11px] text-ink-muted">
              Data customer dibutuhkan sebelum order pertama dapat dibuat.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3.5 px-5 py-4 sm:grid-cols-2">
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
              {pending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Plus />
              )}
              {pending ? "Menyimpan..." : "Simpan customer"}
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
