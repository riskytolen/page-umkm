"use client";

import { useState } from "react";
import {
  BadgePercent,
  CircleDollarSign,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  Snowflake,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import {
  DataTable,
  FilterTabs,
  StatCard,
  tdClass,
} from "./ui-kit";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PROMOS, SAME_DAY_CUTOFF_RULE, SERVICE_AREA, SERVICE_PRICING } from "@/lib/jams/data";
import {
  MAX_DISTANCE_KM,
  MINIMUM_FARE,
  MINIMUM_WEIGHT_KG,
  PRICE_PER_KG,
  SAME_DAY_CUTOFF,
  formatZoneRange,
} from "@/lib/jams/tariff";
import { rupiah } from "@/lib/jams/format";
import type { Promo, ZoneTariff } from "@/lib/jams/types";

type Tab = "Tarif & jangkauan" | "Layanan" | "Promo" | "Cutoff";

const fieldClass =
  "h-9 w-full rounded-lg border border-input bg-white px-2.5 text-[12px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function TariffView({ initialTab = "Tarif & jangkauan" }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [tariffs, setTariffs] = useState<ZoneTariff[]>([SERVICE_AREA]);
  const [promos, setPromos] = useState<Promo[]>(PROMOS);
  const [editing, setEditing] = useState<ZoneTariff | null>(null);
  const [promoOpen, setPromoOpen] = useState(false);

  const perKg = tariffs[0]?.perKg ?? PRICE_PER_KG;

  return (
    <>
      <PageHeader
        title="Tarif & Promo"
        description="Atur tarif per kg, jangkauan layanan, promo, dan batas waktu order."
        actions={
          <ActionButton variant="primary" onClick={() => setPromoOpen(true)}>
            <Plus /> Buat promo
          </ActionButton>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Jangkauan layanan" value={`${MAX_DISTANCE_KM} km`} hint="Dari titik jemput" icon={MapPin} tone="teal" />
        <StatCard label="Tarif per kg" value={rupiah(perKg)} hint={`Minimum ${MINIMUM_WEIGHT_KG} kg · ${rupiah(MINIMUM_FARE)}`} icon={CircleDollarSign} tone="blue" />
        <StatCard label="Promo aktif" value={promos.filter((promo) => promo.active).length} hint={`${promos.length} promo terdaftar`} icon={Tag} tone="amber" />
        <StatCard label="Cutoff same day" value={SAME_DAY_CUTOFF} hint="WIB · order setelahnya H+1" icon={Clock3} tone="grape" />
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "Tarif & jangkauan", label: "Tarif & jangkauan" },
              { value: "Layanan", label: "Layanan" },
              { value: "Promo", label: "Promo", count: promos.filter((p) => p.active).length },
              { value: "Cutoff", label: "Cutoff" },
            ]}
          />
        </div>

        {tab === "Tarif & jangkauan" ? (
          <>
            <DataTable head={["Area layanan", "Jangkauan", "Per kg", "Minimum", "Estimasi", "Status", ""]} minWidth={900}>
              {tariffs.map((tariff) => (
                <tr key={tariff.zone} className="hover:bg-[#f8fbfa]">
                  <td className={tdClass}>
                    <b className="block font-semibold text-[#34433f]">{tariff.zone}</b>
                    <span className="mt-0.5 block text-[9px] text-ink-muted">
                      {tariff.coverageNote ?? "Same day delivery"}
                    </span>
                  </td>
                  <td className={tdClass}>{formatZoneRange(tariff)}</td>
                  <td className={tdClass}>
                    <b className="font-medium">{rupiah(tariff.perKg)}</b>
                  </td>
                  <td className={tdClass}>{rupiah(tariff.minFare)}</td>
                  <td className={tdClass}>{tariff.eta}</td>
                  <td className={tdClass}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-[5px] text-[10px] font-medium ${
                        tariff.active
                          ? "bg-[#e2f6ef] text-[#24967d]"
                          : "bg-[#f1f3f3] text-[#78837f]"
                      }`}
                    >
                      <i className="size-[5px] rounded-full bg-current" />
                      {tariff.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className={tdClass}>
                    <ActionButton
                      variant="ghost"
                      className="h-7 px-2 text-[10px]"
                      onClick={() => setEditing(tariff)}
                    >
                      <Pencil className="size-3" /> Ubah
                    </ActionButton>
                  </td>
                </tr>
              ))}
            </DataTable>
            <div className="flex items-start gap-2 border-t border-line bg-[#f8fbfa] px-4 py-3 text-[10px] text-ink-muted">
              <Snowflake className="mt-0.5 size-3.5 shrink-0 text-[#3974d9]" />
              Tarif sesuai spesifikasi: {rupiah(PRICE_PER_KG)}/kg, minimum{" "}
              {MINIMUM_WEIGHT_KG} kg ({rupiah(MINIMUM_FARE)}/pengiriman), satu area
              layanan 0–{MAX_DISTANCE_KM} km dari titik jemput. Frozen dan Chilled memakai
              tarif yang sama.
            </div>
          </>
        ) : null}

        {tab === "Layanan" ? (
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {SERVICE_PRICING.map((item) => (
              <div key={item.service} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <b className="text-[13px] font-semibold">{item.service}</b>
                    <p className="mt-0.5 text-[10px] text-ink-muted">{item.temp}</p>
                  </div>
                  <span className="grid size-8 place-items-center rounded-full bg-[#f4f6f9] text-ink-soft">
                    <Snowflake className="size-4" />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <b className="text-[18px] font-semibold tracking-[-0.4px]">
                    {rupiah(PRICE_PER_KG)}
                  </b>
                  <span className="text-[9px] text-ink-muted">
                    /kg · minimum {MINIMUM_WEIGHT_KG} kg
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between rounded-lg bg-[#f8fbfa] px-3 py-2 text-[10px]">
                    <span className="text-ink-muted">Biaya cold chain</span>
                    <b className="font-medium">Termasuk</b>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#f8fbfa] px-3 py-2 text-[10px]">
                    <span className="text-ink-muted">Pemeriksaan suhu</span>
                    <b className="font-medium">Wajib</b>
                  </div>
                </div>
                <ActionButton
                  variant="outline"
                  className="mt-3 h-8 w-full text-[10px]"
                  onClick={() => toast.info(`Pengaturan layanan ${item.service}`)}
                >
                  Atur layanan
                </ActionButton>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "Promo" ? (
          <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
            {promos.map((promo) => (
              <div key={promo.code} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-2 py-1 text-[10px] font-semibold tracking-[0.5px] text-brand-deep">
                      <BadgePercent className="size-3" /> {promo.code}
                    </span>
                    <b className="mt-2 block text-[12px] font-semibold">{promo.title}</b>
                    <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
                      {promo.description}
                    </p>
                  </div>
                  <Switch
                    checked={promo.active}
                    onCheckedChange={(checked) => {
                      setPromos((current) =>
                        current.map((item) =>
                          item.code === promo.code ? { ...item, active: checked } : item,
                        ),
                      );
                      toast.success(`${promo.code} ${checked ? "diaktifkan" : "dinonaktifkan"}`);
                    }}
                    aria-label={`Aktifkan promo ${promo.code}`}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-[#24967d]">{promo.discount}</span>
                  <span className="text-ink-muted">{promo.period}</span>
                </div>
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[9px] text-ink-muted">
                    <span>Pemakaian</span>
                    <span>
                      {promo.usage}/{promo.quota}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eef3f1]">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{
                        width: `${Math.min(100, Math.round((promo.usage / promo.quota) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "Cutoff" ? (
          <div className="px-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-warn-soft text-[#a87a1c]">
                  <Clock3 className="size-4" />
                </span>
                <div>
                  <b className="block text-[12px] font-semibold">
                    {SAME_DAY_CUTOFF_RULE.label}
                  </b>
                  <p className="mt-0.5 max-w-[520px] text-[10px] leading-relaxed text-ink-muted">
                    {SAME_DAY_CUTOFF_RULE.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold">
                  {SAME_DAY_CUTOFF_RULE.time} WIB
                </span>
                <ActionButton
                  variant="ghost"
                  className="h-7 px-2 text-[10px]"
                  onClick={() =>
                    toast.info("Ubah cutoff", {
                      description: `Cutoff same day saat ini pukul ${SAME_DAY_CUTOFF_RULE.time} WIB.`,
                    })
                  }
                >
                  <Pencil className="size-3" /> Ubah
                </ActionButton>
              </div>
            </div>
          </div>
        ) : null}
      </Panel>

      <EditTariffDialog
        tariff={editing}
        onClose={() => setEditing(null)}
        onSave={(updated) => {
          setTariffs((current) =>
            current.map((item) => (item.zone === updated.zone ? updated : item)),
          );
          setEditing(null);
          toast.success("Tarif layanan diperbarui");
        }}
      />

      <Dialog open={promoOpen} onOpenChange={setPromoOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">Buat promo baru</DialogTitle>
            <DialogDescription className="text-[11px] text-ink-muted">
              Promo akan langsung aktif setelah disimpan.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const code = String(data.get("code") ?? "").toUpperCase().replaceAll(" ", "");
              if (!code) return;
              const promo: Promo = {
                code,
                title: String(data.get("title") ?? "Promo baru"),
                description: String(data.get("description") ?? ""),
                discount: String(data.get("discount") ?? "Rp 10.000"),
                period: String(data.get("period") ?? "Desember 2026"),
                usage: 0,
                quota: 50,
                active: true,
              };
              setPromos((current) => [promo, ...current]);
              setPromoOpen(false);
              toast.success(`Promo ${code} dibuat`);
            }}
          >
            <div>
              <span className="field-label">Kode promo</span>
              <input name="code" className={fieldClass} placeholder="HEMAT UMKM" required />
            </div>
            <div>
              <span className="field-label">Nama promo</span>
              <input name="title" className={fieldClass} placeholder="Diskon pelanggan baru" required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="field-label">Besaran diskon</span>
                <input name="discount" className={fieldClass} placeholder="Rp 10.000" />
              </div>
              <div>
                <span className="field-label">Periode</span>
                <input name="period" className={fieldClass} placeholder="Des 2026" />
              </div>
            </div>
            <div>
              <span className="field-label">Deskripsi</span>
              <input name="description" className={fieldClass} placeholder="Syarat singkat promo" />
            </div>
            <DialogFooter className="mt-1 flex-row justify-end gap-2">
              <ActionButton type="button" variant="outline" onClick={() => setPromoOpen(false)}>
                Batal
              </ActionButton>
              <ActionButton type="submit" variant="primary">
                Simpan promo
              </ActionButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function EditTariffDialog({
  tariff,
  onClose,
  onSave,
}: {
  tariff: ZoneTariff | null;
  onClose: () => void;
  onSave: (tariff: ZoneTariff) => void;
}) {
  if (!tariff) return null;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="text-[16px]">Ubah tarif layanan</DialogTitle>
          <DialogDescription className="text-[11px] text-ink-muted">
            Perubahan berlaku untuk order baru setelah disimpan.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            onSave({
              ...tariff,
              perKg: Number(data.get("perKg") ?? tariff.perKg),
              minFare: Number(data.get("min") ?? tariff.minFare),
            });
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="field-label">Per kg (Rp)</span>
              <input name="perKg" type="number" min={0} defaultValue={tariff.perKg} className={fieldClass} />
            </div>
            <div>
              <span className="field-label">Minimum (Rp)</span>
              <input name="min" type="number" min={0} defaultValue={tariff.minFare} className={fieldClass} />
            </div>
          </div>
          <DialogFooter className="mt-1 flex-row justify-end gap-2">
            <ActionButton type="button" variant="outline" onClick={onClose}>
              Batal
            </ActionButton>
            <ActionButton type="submit" variant="primary">
              Simpan tarif
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
