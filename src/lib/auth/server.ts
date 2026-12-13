import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole, type AdminProfile } from "./permissions";

export const getAdminProfile = cache(async (): Promise<AdminProfile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) return null;
  if (!isAdminRole(profile.role)) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
    isActive: profile.is_active,
  };
});

/**
 * Guard server-side untuk seluruh route admin. Jika session ada tetapi profil
 * hilang/nonaktif, session dibersihkan agar tidak terjadi redirect loop.
 */
export const requireAdminProfile = cache(async (): Promise<AdminProfile> => {
  const profile = await getAdminProfile();
  if (profile) return profile;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await supabase.auth.signOut();
    redirect("/login?error=akses");
  }

  redirect("/login");
});
