import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/jams/admin-shell";
import { JamsProvider } from "@/components/jams/store";
import { signOut } from "@/lib/auth/actions";
import { can, permissionForPath } from "@/lib/auth/permissions";
import { requireAdminProfile } from "@/lib/auth/server";
import { getJamsData } from "@/lib/jams/server";

// Layout ini membaca cookie session dan header path, jadi diizinkan blocking.
export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();
  const profile = await requireAdminProfile();
  const headerStore = await headers();
  const pathname = headerStore.get("x-jams-pathname") ?? "/";
  const permission = permissionForPath(pathname);

  if (permission && !can(profile.role, permission)) {
    redirect("/akses-ditolak");
  }

  const data = await getJamsData();

  return (
    <JamsProvider initialData={data}>
      <AdminShell profile={profile} signOut={signOut}>
        {children}
      </AdminShell>
    </JamsProvider>
  );
}
