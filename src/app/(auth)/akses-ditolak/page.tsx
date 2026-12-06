import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LogOut, ShieldX } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { signOut } from "@/lib/auth/actions";

export const metadata: Metadata = {
  title: "Akses ditolak",
};

export default function AccessDeniedPage() {
  return (
    <AuthShell
      badge="Akses terbatas"
      title="Akses ditolak"
      description="Role akun Anda tidak memiliki izin untuk membuka halaman ini."
    >
      <div className="rounded-xl border border-[#f3d3cb] bg-[#fdf0ed] p-4">
        <div className="flex items-start gap-2.5">
          <ShieldX className="mt-0.5 size-4 shrink-0 text-[#b34c37]" />
          <p className="text-[11px] leading-relaxed text-[#8f3b2b]">
            Hubungi Super Admin jika Anda memerlukan akses tambahan. Setiap
            halaman admin tetap diperiksa di server, bukan hanya disembunyikan
            dari menu.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-2">
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#173b34]"
        >
          <ArrowLeft className="size-4" />
          Kembali ke dashboard
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[12px] font-medium text-ink-soft transition-colors hover:bg-[#f2f8f6]"
          >
            <LogOut className="size-4" />
            Masuk dengan akun lain
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
