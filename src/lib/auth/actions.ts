"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "./permissions";
import { redirectTarget } from "./redirect";

export type LoginState = {
  error?: string;
  fieldErrors?: {
    email?: string[];
    password?: string[];
  };
};

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
  next: z.string().optional().nullable(),
});

export async function signIn(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();

  const authResult = await supabase.auth
    .signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    })
    .catch(() => null);

  if (!authResult || authResult.error || !authResult.data.user) {
    return {
      error: authResult
        ? "Email atau password salah."
        : "Tidak dapat terhubung ke server autentikasi. Coba lagi.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("is_active, role")
    .eq("id", authResult.data.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    await supabase.auth.signOut();
    return {
      error: "Akun ini tidak aktif. Hubungi Super Admin untuk akses.",
    };
  }

  if (!isAdminRole(profile.role)) {
    await supabase.auth.signOut();
    return {
      error:
        "Akun driver hanya dapat digunakan di aplikasi Android JAMS Driver.",
    };
  }

  revalidatePath("/", "layout");
  redirect(redirectTarget(parsed.data.next));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
