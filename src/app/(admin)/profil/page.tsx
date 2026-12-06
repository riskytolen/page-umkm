import type { Metadata } from "next";
import {
  BadgeCheck,
  Fingerprint,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { connection } from "next/server";
import { Avatar } from "@/components/jams/avatar";
import { PageHeader, Panel } from "@/components/jams/panel";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/auth/permissions";
import { requireAdminProfile } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Profil saya",
};

export const instant = false;

export default async function ProfilePage() {
  await connection();
  const profile = await requireAdminProfile();

  return (
    <>
      <PageHeader
        title="Profil saya"
        description="Identitas akun yang sedang digunakan pada panel admin."
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-4 border-b border-line pb-5">
          <Avatar name={profile.fullName} size="xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[18px] font-semibold tracking-[-0.4px]">
              {profile.fullName}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-muted">{profile.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
              <ShieldCheck className="size-3" />
              {ROLE_LABELS[profile.role]}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ccebdd] bg-[#eefaf4] px-2.5 py-1 text-[10px] font-semibold text-[#258b68]">
            <BadgeCheck className="size-3.5" />
            Akun aktif
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <InfoRow
            icon={<Mail className="size-4" />}
            label="Email"
            value={profile.email}
          />
          <InfoRow
            icon={<ShieldCheck className="size-4" />}
            label="Role"
            value={ROLE_LABELS[profile.role]}
            description={ROLE_DESCRIPTIONS[profile.role]}
          />
          <InfoRow
            icon={<UserRound className="size-4" />}
            label="Status akun"
            value="Aktif"
          />
          <InfoRow
            icon={<Fingerprint className="size-4" />}
            label="ID pengguna"
            value={profile.id}
            mono
          />
        </div>

        <p className="mt-5 rounded-xl border border-line bg-[#f8fbfa] px-3.5 py-3 text-[10px] leading-relaxed text-ink-muted">
          Perubahan nama, role, dan status akun dilakukan oleh Super Admin
          melalui Supabase. Hubungi Super Admin jika data di atas tidak sesuai.
        </p>
      </Panel>
    </>
  );
}

function InfoRow({
  icon,
  label,
  value,
  description,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  description?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-line bg-[#fbfcfc] px-3.5 py-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-ink-soft ring-1 ring-line">
        {icon}
      </span>
      <div className="min-w-0">
        <span className="block text-[10px] font-medium tracking-[0.2px] text-ink-muted">
          {label}
        </span>
        <b
          className={
            mono
              ? "mt-0.5 block truncate font-mono text-[11px] font-medium text-ink"
              : "mt-0.5 block truncate text-[12px] font-medium text-ink"
          }
        >
          {value}
        </b>
        {description ? (
          <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
