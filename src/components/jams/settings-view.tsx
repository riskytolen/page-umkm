"use client";

import { useState } from "react";
import {
  Bell,
  KeyRound,
  MapPin,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { Avatar } from "./avatar";
import { PageHeader, Panel } from "./panel";
import { useSessionProfile } from "./session-context";
import { FilterTabs } from "./ui-kit";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { Switch } from "@/components/ui/switch";

type Tab = "Profil" | "Operasional" | "Notifikasi" | "Keamanan";

const fieldClass =
  "h-9 w-full rounded-lg border border-input bg-white px-2.5 text-[12px] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20";

export function SettingsView() {
  const profile = useSessionProfile();
  const [tab, setTab] = useState<Tab>("Profil");
  const [autoAssign, setAutoAssign] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);
  const [notifications, setNotifications] = useState({
    newOrder: true,
    payment: true,
    temperature: true,
    digest: false,
  });

  return (
    <>
      <PageHeader
        title="Pengaturan"
        description="Profil admin, aturan operasional, notifikasi, dan keamanan akun."
      />

      <Panel className="overflow-hidden p-0">
        <div className="border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "Profil", label: "Profil" },
              { value: "Operasional", label: "Operasional" },
              { value: "Notifikasi", label: "Notifikasi" },
              { value: "Keamanan", label: "Keamanan" },
            ]}
          />
        </div>

        {tab === "Profil" ? (
          <div className="max-w-[720px] p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
              <Avatar name={profile.fullName} size="xl" />
              <div className="min-w-0 flex-1">
                <b className="block text-[13px] font-semibold">Foto profil</b>
                <p className="mt-0.5 text-[10px] text-ink-muted">
                  Format JPG atau PNG, maksimal 2 MB.
                </p>
              </div>
              <ActionButton
                variant="outline"
                onClick={() => toast.info("Unggah foto", { description: "Prototype: pemilih file belum aktif." })}
              >
                Ganti foto
              </ActionButton>
            </div>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                toast.success("Profil diperbarui");
              }}
            >
              <div>
                <span className="field-label">Nama lengkap</span>
                <input className={fieldClass} defaultValue={profile.fullName} />
              </div>
              <div>
                <span className="field-label">Peran</span>
                <input
                  className={fieldClass}
                  defaultValue={ROLE_LABELS[profile.role]}
                  disabled
                />
              </div>
              <div>
                <span className="field-label">Email</span>
                <input
                  type="email"
                  className={fieldClass}
                  defaultValue={profile.email}
                />
              </div>
              <div>
                <span className="field-label">Nomor WhatsApp</span>
                <input className={fieldClass} defaultValue="0812-9000-1122" />
              </div>
              <div className="sm:col-span-2">
                <span className="field-label">Alamat kantor</span>
                <input className={fieldClass} defaultValue="Jl. Margonda Raya No. 10, Depok" />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <ActionButton type="submit" variant="primary">
                  Simpan perubahan
                </ActionButton>
              </div>
            </form>
          </div>
        ) : null}

        {tab === "Operasional" ? (
          <div className="max-w-[760px] p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="field-label">Jam operasional buka</span>
                <input type="time" className={fieldClass} defaultValue="06:00" />
              </div>
              <div>
                <span className="field-label">Jam operasional tutup</span>
                <input type="time" className={fieldClass} defaultValue="20:00" />
              </div>
              <div>
                <span className="field-label">Cutoff same day</span>
                <input type="time" className={fieldClass} defaultValue="11:30" />
              </div>
              <div>
                <span className="field-label">Radius layanan (km)</span>
                <input type="number" className={fieldClass} defaultValue={20} />
              </div>
              <div>
                <span className="field-label">Kapasitas order per hari</span>
                <input type="number" className={fieldClass} defaultValue={120} />
              </div>
            </div>

            <div className="mt-4 divide-y divide-line rounded-xl border border-line">
              <SettingSwitch
                icon={<MapPin className="size-4" />}
                title="Pembatasan radius otomatis"
                description="Order di luar radius 20 km masuk antrean konfirmasi admin."
                checked={autoAssign}
                onChange={setAutoAssign}
              />
              <SettingSwitch
                icon={<Settings className="size-4" />}
                title="Auto-assign driver"
                description="Driver aktif dengan beban paling rendah dipilih otomatis."
                checked={autoAssign}
                onChange={setAutoAssign}
              />
            </div>

            <div className="mt-4 flex justify-end">
              <ActionButton
                variant="primary"
                onClick={() =>
                  toast.success("Pengaturan operasional disimpan", {
                    description: "Perubahan berlaku untuk order baru.",
                  })
                }
              >
                Simpan pengaturan
              </ActionButton>
            </div>
          </div>
        ) : null}

        {tab === "Notifikasi" ? (
          <div className="max-w-[760px] p-4 sm:p-5">
            <div className="rounded-xl border border-line">
              {[
                {
                  key: "newOrder" as const,
                  icon: <Bell className="size-4" />,
                  title: "Order baru masuk",
                  description: "Notifikasi WhatsApp ketika ada order dari customer.",
                },
                {
                  key: "payment" as const,
                  icon: <ShieldCheck className="size-4" />,
                  title: "Pembayaran masuk",
                  description: "Pemberitahuan transfer atau QRIS yang perlu diverifikasi.",
                },
                {
                  key: "temperature" as const,
                  icon: <ShieldCheck className="size-4" />,
                  title: "Penyimpangan suhu",
                  description: "Peringatan segera ketika cold chain keluar ambang.",
                },
                {
                  key: "digest" as const,
                  icon: <Bell className="size-4" />,
                  title: "Ringkasan harian",
                  description: "Rekap operasional dikirim setiap pukul 20:00.",
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-start gap-3 border-b border-line px-3.5 py-3.5 last:border-0"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
                    {item.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <b className="block text-[11px] font-semibold">{item.title}</b>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
                      {item.description}
                    </p>
                  </div>
                  <Switch
                    checked={notifications[item.key]}
                    onCheckedChange={(checked) =>
                      setNotifications((current) => ({ ...current, [item.key]: checked }))
                    }
                    aria-label={item.title}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <ActionButton
                variant="primary"
                onClick={() => toast.success("Preferensi notifikasi disimpan")}
              >
                Simpan notifikasi
              </ActionButton>
            </div>
          </div>
        ) : null}

        {tab === "Keamanan" ? (
          <div className="max-w-[720px] p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-[12px] font-semibold">
              <KeyRound className="size-4 text-ink-muted" /> Ubah kata sandi
            </h3>
            <form
              className="mt-3 grid gap-3 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                toast.success("Kata sandi diperbarui");
              }}
            >
              <div className="sm:col-span-2">
                <span className="field-label">Kata sandi saat ini</span>
                <input type="password" className={fieldClass} placeholder="••••••••" />
              </div>
              <div>
                <span className="field-label">Kata sandi baru</span>
                <input type="password" className={fieldClass} placeholder="Minimal 8 karakter" />
              </div>
              <div>
                <span className="field-label">Konfirmasi kata sandi</span>
                <input type="password" className={fieldClass} placeholder="Ulangi kata sandi" />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <ActionButton type="submit" variant="primary">
                  Perbarui kata sandi
                </ActionButton>
              </div>
            </form>

            <div className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-line p-3.5">
              <div>
                <b className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <UserRound className="size-3.5" /> Autentikasi dua faktor
                </b>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
                  Gunakan kode OTP WhatsApp setiap kali login dari perangkat baru.
                </p>
              </div>
              <Switch
                checked={twoFactor}
                onCheckedChange={(checked) => {
                  setTwoFactor(checked);
                  toast.success(`2FA ${checked ? "diaktifkan" : "dinonaktifkan"}`);
                }}
                aria-label="Autentikasi dua faktor"
              />
            </div>

            <div className="mt-4">
              <h3 className="text-[11px] font-semibold text-ink-soft">Sesi aktif</h3>
              <div className="mt-2 space-y-2">
                {[
                  { device: "Chrome · Windows", location: "Depok, ID", current: true },
                  { device: "Safari · iPhone", location: "Jakarta, ID", current: false },
                ].map((session) => (
                  <div
                    key={session.device}
                    className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5"
                  >
                    <div>
                      <b className="block text-[11px] font-medium">{session.device}</b>
                      <span className="text-[9px] text-ink-muted">{session.location}</span>
                    </div>
                    {session.current ? (
                      <span className="rounded-full bg-brand-soft px-2 py-1 text-[9px] font-semibold text-brand-deep">
                        Perangkat ini
                      </span>
                    ) : (
                      <ActionButton
                        variant="ghost"
                        className="h-7 px-2 text-[10px]"
                        onClick={() => toast.success("Sesi diakhiri")}
                      >
                        Akhiri
                      </ActionButton>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Panel>
    </>
  );
}

function SettingSwitch({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3 px-3.5 py-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f4f6f9] text-ink-soft">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-[11px] font-semibold">{title}</b>
        <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}
