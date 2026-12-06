import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { redirectTarget } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Masuk",
};

export const instant = false;

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  await connection();
  const params = await searchParams;
  const nextParam = Array.isArray(params.next) ? params.next[0] : params.next;
  const errorParam = Array.isArray(params.error)
    ? params.error[0]
    : params.error;
  const next = redirectTarget(nextParam);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect(next);

  const initialError =
    errorParam === "akses"
      ? "Sesi Anda tidak aktif atau profil admin tidak ditemukan. Hubungi Super Admin."
      : null;

  return (
    <AuthShell
      title="Masuk ke dashboard"
      description="Gunakan akun admin JAMS yang diberikan oleh Super Admin untuk mengakses panel operasional."
      footer={
        <div className="mt-4 rounded-xl border border-line bg-[#f8fbfa] px-3.5 py-3 text-center text-[10px] leading-relaxed text-ink-muted">
          Belum memiliki akses? Hubungi Super Admin JAMS untuk pembuatan akun
          dan penentuan role.
        </div>
      }
    >
      <LoginForm next={next} initialError={initialError} />
    </AuthShell>
  );
}
