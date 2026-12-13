import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseUrl } from "./env";

/**
 * Service role hanya boleh dipakai di server action/server component.
 * Kunci ini tidak pernah dikirim ke browser atau aplikasi Flutter.
 */
export function isAdminClientConfigured() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi. Tambahkan service role key " +
        "ke environment server untuk mengelola akun driver.",
    );
  }

  return createClient<Database>(supabaseUrl, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Memastikan service role dan migrasi akun driver sudah siap. Pemeriksaan ini
 * mencegah UI menampilkan tombol akun yang pasti gagal di database lama.
 */
export async function isDriverAccountSchemaReady() {
  if (!isAdminClientConfigured()) return false;

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("admin_audit_logs")
      .select("id", { head: true, count: "exact" })
      .limit(1);

    return !error;
  } catch {
    return false;
  }
}
