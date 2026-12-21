"use server";

import { z } from "zod";
import type { AdminPermission, AdminProfile } from "@/lib/auth/permissions";
import { can } from "@/lib/auth/permissions";
import { getAdminProfile } from "@/lib/auth/server";
import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  fetchOrderBundle,
  mapCustomer,
  mapDriver,
  mapThreshold,
  mapVehicle,
} from "./queries";
import type {
  Customer,
  Driver,
  DriverAccountUpdateInput,
  DriverStatus,
  NewCustomerInput,
  NewDriverInput,
  NewOrderInput,
  NewVehicleInput,
  Order,
  Payment,
  TemperatureDecision,
  TemperatureThreshold,
  Vehicle,
} from "./types";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

type OrderBundle = {
  order: Order;
  payment: Payment | null;
};

function failure(message: string): ActionResult<never> {
  return { ok: false, error: message };
}

function databaseFailure(
  error: { message?: string } | null,
  fallback: string,
): ActionResult<never> {
  const message = error?.message ?? "";

  if (message.includes("Akses ditolak")) {
    return failure("Anda tidak memiliki izin untuk tindakan ini.");
  }
  if (message.includes("Berat minimum")) {
    return failure("Berat minimum 1 kg.");
  }
  if (message.includes("Jarak harus")) {
    return failure("Jarak harus 0,1–20 km dari titik jemput.");
  }
  if (message.includes("Validasi order")) {
    return failure("Validasi order sebelum menugaskan driver.");
  }
  if (message.includes("Driver harus")) {
    return failure("Driver harus aktif dan lolos Fit to Work.");
  }
  if (message.includes("Kendaraan driver")) {
    return failure("Kendaraan driver tidak tersedia.");
  }
  if (message.includes("Transisi status")) {
    return failure("Perubahan status order tidak valid.");
  }
  if (message.includes("Tugaskan driver")) {
    return failure("Tugaskan driver sebelum memulai pickup.");
  }
  if (message.includes("vehicles_plate_key")) {
    return failure("Plat kendaraan sudah terdaftar.");
  }
  if (message.includes("duplicate key")) {
    return failure("Data sudah terdaftar.");
  }
  if (message.includes("Batas suhu layanan belum diatur")) {
    return failure("Batas suhu layanan belum diatur admin.");
  }
  if (message.includes("Rentang suhu tidak valid")) {
    return failure("Rentang suhu tidak valid. Pastikan suhu minimum lebih kecil dari maksimum.");
  }
  if (message.includes("Alasan keputusan wajib diisi")) {
    return failure("Alasan keputusan wajib diisi.");
  }
  if (message.includes("Keputusan untuk pengukuran ini sudah dicatat")) {
    return failure("Keputusan untuk pengukuran ini sudah dicatat.");
  }
  if (message.includes("Bukti pickup")) {
    return failure("Bukti pickup belum lengkap untuk melanjutkan.");
  }
  if (message.includes("Bukti drop-off")) {
    return failure("Bukti drop-off belum lengkap untuk menyelesaikan order.");
  }
  if (message.includes("Suhu awal") || message.includes("Suhu tiba")) {
    return failure("Pemeriksaan suhu belum memenuhi syarat.");
  }
  if (message.includes("Titik penagihan COD")) {
    return failure("Titik penagihan COD tidak valid.");
  }

  return failure(fallback);
}

async function authorize(permission: AdminPermission) {
  const profile = await getAdminProfile();
  if (!profile || !can(profile.role, permission)) return null;
  return profile;
}

const orderInputSchema = z.object({
  customerId: z.string().uuid("Customer tidak valid."),
  service: z.enum(["Frozen", "Chilled"]),
  weightKg: z.coerce
    .number()
    .min(1, "Berat minimum 1 kg.")
    .max(500, "Berat maksimal 500 kg."),
  recipientName: z
    .string()
    .trim()
    .min(1, "Nama penerima wajib diisi.")
    .max(120, "Nama penerima terlalu panjang."),
  dropoffAddress: z
    .string()
    .trim()
    .min(1, "Alamat pengantaran wajib diisi.")
    .max(500, "Alamat terlalu panjang."),
  zone: z
    .string()
    .trim()
    .min(1, "Area tujuan wajib diisi.")
    .max(120, "Area tujuan terlalu panjang."),
  distanceKm: z.coerce
    .number()
    .gt(0, "Jarak harus lebih dari 0 km.")
    .max(20, "Jarak maksimal 20 km."),
  method: z.enum(["Transfer", "QRIS", "COD"]),
  codCollectionPoint: z.enum(["Pickup", "Drop-off"]).default("Drop-off"),
  pickupWindow: z
    .string()
    .trim()
    .min(1, "Jadwal pickup wajib diisi.")
    .max(60, "Jadwal pickup terlalu panjang."),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const customerInputSchema = z.object({
  name: z.string().trim().min(1, "Nama customer wajib diisi.").max(160),
  category: z.string().trim().min(1).max(80).default("UMKM"),
  phone: z.string().trim().min(1, "Nomor telepon wajib diisi.").max(40),
  area: z.string().trim().min(1, "Area wajib diisi.").max(120),
  pickupAddress: z
    .string()
    .trim()
    .min(1, "Alamat pickup wajib diisi.")
    .max(500),
});

const vehicleInputSchema = z.object({
  plate: z.string().trim().min(1, "Plat kendaraan wajib diisi.").max(20),
  type: z.enum(["Motor", "Van", "Pickup"]),
  capacityKg: z.coerce
    .number()
    .gt(0, "Kapasitas harus lebih dari 0 kg.")
    .max(10000, "Kapasitas terlalu besar."),
  coldChain: z.boolean().default(false),
  p2h: z.enum(["Lulus", "Perlu perbaikan", "Belum"]).default("Belum"),
  odometerKm: z.coerce.number().min(0, "Odometer tidak valid.").max(2_000_000),
  nextService: z.string().trim().optional().nullable(),
  note: z.string().trim().max(1000).optional().nullable(),
});

const accountCredentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Email akun tidak valid.")
    .max(200, "Email terlalu panjang."),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(72, "Password maksimal 72 karakter.")
    .regex(/[A-Za-z]/, "Password harus mengandung huruf.")
    .regex(/[0-9]/, "Password harus mengandung angka."),
});

const driverInputSchema = z.object({
  name: z.string().trim().min(1, "Nama driver wajib diisi.").max(160),
  phone: z.string().trim().min(1, "Nomor telepon wajib diisi.").max(40),
  area: z.string().trim().min(1, "Area wajib diisi.").max(120),
  status: z.enum(["Aktif", "Istirahat", "Off"]).default("Aktif"),
  fit: z.enum(["Lulus", "Menunggu", "Tidak lulus", "Belum"]).default("Lulus"),
  vehicleId: z.string().uuid("Kendaraan tidak valid.").optional().nullable(),
  rating: z.coerce.number().min(0).max(5).default(5),
  account: accountCredentialsSchema.optional(),
});

const driverAccountUpdateSchema = z.object({
  driverId: z.string().uuid("Driver tidak valid."),
  name: z.string().trim().min(1, "Nama driver wajib diisi.").max(160),
  phone: z.string().trim().min(1, "Nomor telepon wajib diisi.").max(40),
  area: z.string().trim().min(1, "Area wajib diisi.").max(120),
  status: z.enum(["Aktif", "Istirahat", "Off"]),
  fit: z.enum(["Lulus", "Menunggu", "Tidak lulus", "Belum"]),
  vehicleId: z.string().uuid("Kendaraan tidak valid.").optional().nullable(),
  rating: z.coerce.number().min(0).max(5),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Email akun tidak valid.")
    .max(200, "Email terlalu panjang."),
});

export async function createCustomer(
  input: NewCustomerInput,
): Promise<ActionResult<Customer>> {
  const profile = await authorize("customer.manage");
  if (!profile) return failure("Anda tidak memiliki izin menambah customer.");

  const parsed = customerInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data customer tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({
      name: parsed.data.name,
      category: parsed.data.category,
      phone: parsed.data.phone,
      area: parsed.data.area,
      pickup_address: parsed.data.pickupAddress,
    })
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal menyimpan customer.");
  }

  return { ok: true, data: mapCustomer(data) };
}

export async function createVehicle(
  input: NewVehicleInput,
): Promise<ActionResult<Vehicle>> {
  const profile = await authorize("vehicle.manage");
  if (!profile) return failure("Anda tidak memiliki izin menambah kendaraan.");

  const parsed = vehicleInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data kendaraan tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      plate: parsed.data.plate.toUpperCase(),
      type: parsed.data.type,
      capacity_kg: parsed.data.capacityKg,
      cold_chain: parsed.data.coldChain,
      p2h: parsed.data.p2h,
      odometer_km: parsed.data.odometerKm,
      next_service: parsed.data.nextService || null,
      note: parsed.data.note || null,
    })
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal menyimpan kendaraan.");
  }

  return { ok: true, data: mapVehicle(data) };
}

type AdminClient = ReturnType<typeof createAdminClient>;

function authFailure(
  error: { message?: string } | null,
  fallback: string,
): ActionResult<never> {
  const message = error?.message ?? "";
  if (/already|registered|exists/i.test(message)) {
    return failure("Email sudah digunakan akun lain.");
  }
  if (/password/i.test(message)) {
    return failure("Password tidak memenuhi ketentuan keamanan.");
  }
  if (/rate limit|too many/i.test(message)) {
    return failure("Terlalu banyak permintaan. Coba lagi beberapa saat lagi.");
  }
  return failure(fallback);
}

async function authorizeAccountManager(): Promise<AdminProfile | null> {
  const profile = await getAdminProfile();
  if (!profile || !can(profile.role, "driver.account.manage")) return null;
  return profile;
}

function jsonValue(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

async function writeDriverAudit(
  admin: AdminClient,
  actor: AdminProfile,
  entry: {
    action: string;
    driverId: string;
    previous?: unknown;
    next?: unknown;
  },
) {
  const { error } = await admin.from("admin_audit_logs").insert({
    actor_id: actor.id,
    actor_name: actor.fullName,
    action: entry.action,
    target_type: "driver",
    target_id: entry.driverId,
    previous_data: entry.previous ? jsonValue(entry.previous) : null,
    new_data: entry.next ? jsonValue(entry.next) : null,
  });

  if (error) {
    console.error("Gagal menulis audit akun driver:", error.message);
  }
}

async function upsertDriverProfile(
  admin: AdminClient,
  authUserId: string,
  email: string,
  fullName: string,
) {
  return admin
    .from("profiles")
    .upsert({
      id: authUserId,
      email,
      full_name: fullName,
      role: "driver",
      is_active: true,
      disabled_at: null,
      must_change_password: true,
    })
    .select("*")
    .single();
}

async function deleteAuthUserQuietly(admin: AdminClient, userId: string) {
  try {
    await admin.auth.admin.deleteUser(userId);
  } catch {
    // Akun Auth yatim dapat dibersihkan manual dari dashboard Supabase.
  }
}

async function loadDriverWithProfile(admin: AdminClient, driverId: string) {
  const { data: driver, error } = await admin
    .from("drivers")
    .select("*")
    .eq("id", driverId)
    .maybeSingle();

  if (error || !driver) {
    return { driver: null, profile: null, error: error ?? null };
  }

  if (!driver.auth_user_id) {
    return { driver, profile: null, error: null };
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("*")
    .eq("id", driver.auth_user_id)
    .maybeSingle();

  return {
    driver,
    profile: profile ?? null,
    error: profileError ?? null,
  };
}


export async function createDriver(
  input: NewDriverInput,
): Promise<ActionResult<Driver>> {
  const profile = await authorize("driver.manage");
  if (!profile) return failure("Anda tidak memiliki izin menambah driver.");

  const parsed = driverInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data driver tidak valid.");
  }

  if (parsed.data.account) {
    const manager = await authorizeAccountManager();
    if (!manager) {
      return failure("Hanya Super Admin yang dapat membuat akun driver.");
    }
    if (!isAdminClientConfigured()) {
      return failure(
        "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
      );
    }

    const admin = createAdminClient();
    const authResult = await admin.auth.admin.createUser({
      email: parsed.data.account.email,
      password: parsed.data.account.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.name,
        role: "driver",
      },
    });

    if (authResult.error || !authResult.data.user) {
      return authFailure(authResult.error, "Gagal membuat akun login driver.");
    }

    const authUser = authResult.data.user;
    const profileResult = await upsertDriverProfile(
      admin,
      authUser.id,
      parsed.data.account.email,
      parsed.data.name,
    );

    if (profileResult.error || !profileResult.data) {
      await deleteAuthUserQuietly(admin, authUser.id);
      return databaseFailure(
        profileResult.error,
        "Gagal menyiapkan profil driver.",
      );
    }

    const { data, error } = await admin
      .from("drivers")
      .insert({
        name: parsed.data.name,
        phone: parsed.data.phone,
        area: parsed.data.area,
        status: parsed.data.status,
        fit: parsed.data.fit,
        vehicle_id: parsed.data.vehicleId || null,
        rating: parsed.data.rating,
        auth_user_id: authUser.id,
      })
      .select("*")
      .single();

    if (error || !data) {
      await deleteAuthUserQuietly(admin, authUser.id);
      return databaseFailure(error, "Gagal menyimpan data driver.");
    }

    await writeDriverAudit(admin, manager, {
      action: "driver_account.create",
      driverId: data.id,
      next: {
        ...data,
        email: parsed.data.account.email,
      },
    });

    return { ok: true, data: mapDriver(data, profileResult.data) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("drivers")
    .insert({
      name: parsed.data.name,
      phone: parsed.data.phone,
      area: parsed.data.area,
      status: parsed.data.status,
      fit: parsed.data.fit,
      vehicle_id: parsed.data.vehicleId || null,
      rating: parsed.data.rating,
    })
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal menyimpan driver.");
  }

  return { ok: true, data: mapDriver(data) };
}

export async function createDriverAccount(
  driverId: string,
  email: string,
  password: string,
): Promise<ActionResult<Driver>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat membuat akun driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsed = accountCredentialsSchema.safeParse({ email, password });
  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  if (!parsed.success || !parsedId.success) {
    return failure(
      parsed.success
        ? "Driver tidak valid."
        : (parsed.error.issues[0]?.message ?? "Data akun tidak valid."),
    );
  }

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }
  if (bundle.driver.auth_user_id) {
    return failure("Driver ini sudah memiliki akun login.");
  }
  if (!bundle.driver.is_active || bundle.driver.archived_at) {
    return failure("Aktifkan kembali driver sebelum membuat akun.");
  }

  const authResult = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: bundle.driver.name,
      role: "driver",
    },
  });

  if (authResult.error || !authResult.data.user) {
    return authFailure(authResult.error, "Gagal membuat akun login driver.");
  }

  const authUser = authResult.data.user;
  const profileResult = await upsertDriverProfile(
    admin,
    authUser.id,
    parsed.data.email,
    bundle.driver.name,
  );

  if (profileResult.error || !profileResult.data) {
    await deleteAuthUserQuietly(admin, authUser.id);
    return databaseFailure(
      profileResult.error,
      "Gagal menyiapkan profil driver.",
    );
  }

  const { data, error } = await admin
    .from("drivers")
    .update({ auth_user_id: authUser.id })
    .eq("id", bundle.driver.id)
    .select("*")
    .single();

  if (error || !data) {
    await deleteAuthUserQuietly(admin, authUser.id);
    return databaseFailure(error, "Gagal menghubungkan akun ke driver.");
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.link",
    driverId: data.id,
    previous: { auth_user_id: null },
    next: { auth_user_id: authUser.id, email: parsed.data.email },
  });

  return { ok: true, data: mapDriver(data, profileResult.data) };
}

export async function setDriverStatus(
  driverId: string,
  status: DriverStatus,
): Promise<ActionResult<Driver>> {
  const profile = await authorize("driver.manage");
  if (!profile) return failure("Anda tidak memiliki izin mengubah driver.");

  const parsedId = z.string().uuid().safeParse(driverId);
  const parsedStatus = z.enum(["Aktif", "Istirahat", "Off"]).safeParse(status);
  if (!parsedId.success || !parsedStatus.success) {
    return failure("Data driver tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("drivers")
    .update({ status: parsedStatus.data })
    .eq("id", parsedId.data)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return databaseFailure(error, "Gagal memperbarui status driver.");
  }

  return { ok: true, data: mapDriver(data) };
}

export async function updateDriverAccount(
  input: DriverAccountUpdateInput,
): Promise<ActionResult<Driver>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat mengubah akun driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsed = driverAccountUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data akun tidak valid.");
  }

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsed.data.driverId);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }
  if (!bundle.profile || !bundle.driver.auth_user_id) {
    return failure("Driver belum memiliki akun login. Buat akun terlebih dahulu.");
  }
  if (bundle.driver.archived_at) {
    return failure("Pulihkan driver dari arsip sebelum mengubah akun.");
  }

  const authResult = await admin.auth.admin.updateUserById(
    bundle.driver.auth_user_id,
    {
      email: parsed.data.email,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.name,
        role: "driver",
      },
    },
  );

  if (authResult.error) {
    return authFailure(authResult.error, "Gagal memperbarui email akun driver.");
  }

  const profileResult = await admin
    .from("profiles")
    .update({
      email: parsed.data.email,
      full_name: parsed.data.name,
    })
    .eq("id", bundle.driver.auth_user_id)
    .select("*")
    .single();

  if (profileResult.error || !profileResult.data) {
    return databaseFailure(
      profileResult.error,
      "Gagal memperbarui profil driver.",
    );
  }

  const { data, error } = await admin
    .from("drivers")
    .update({
      name: parsed.data.name,
      phone: parsed.data.phone,
      area: parsed.data.area,
      status: parsed.data.status,
      fit: parsed.data.fit,
      vehicle_id: parsed.data.vehicleId || null,
      rating: parsed.data.rating,
    })
    .eq("id", parsed.data.driverId)
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal memperbarui data driver.");
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.update",
    driverId: data.id,
    previous: {
      driver: bundle.driver,
      profile: bundle.profile,
    },
    next: {
      driver: data,
      profile: profileResult.data,
    },
  });

  return { ok: true, data: mapDriver(data, profileResult.data) };
}

async function activeOrderCount(admin: AdminClient, driverId: string) {
  const { data, error } = await admin
    .from("orders")
    .select("id")
    .eq("driver_id", driverId)
    .in("status", ["Menunggu", "Divalidasi", "Pickup", "Pengantaran"]);

  return { count: data?.length ?? 0, error };
}

export async function setDriverAccountActive(
  driverId: string,
  active: boolean,
): Promise<ActionResult<Driver>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat mengubah status akun driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  if (!parsedId.success) return failure("Driver tidak valid.");

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }
  if (!bundle.profile || !bundle.driver.auth_user_id) {
    return failure("Driver belum memiliki akun login.");
  }
  if (bundle.driver.archived_at) {
    return failure("Driver berada di arsip. Pulihkan terlebih dahulu.");
  }

  if (!active) {
    const activeOrders = await activeOrderCount(admin, bundle.driver.id);
    if (activeOrders.error) {
      return databaseFailure(
        activeOrders.error,
        "Gagal memeriksa order aktif driver.",
      );
    }
    if (activeOrders.count > 0) {
      return failure(
        "Driver masih memiliki order aktif. Selesaikan atau pindahkan order terlebih dahulu.",
      );
    }
  }

  const authResult = await admin.auth.admin.updateUserById(
    bundle.driver.auth_user_id,
    { ban_duration: active ? "none" : "876000h" },
  );
  if (authResult.error) {
    return authFailure(authResult.error, "Gagal mengubah akses login driver.");
  }

  const profileResult = await admin
    .from("profiles")
    .update({
      is_active: active,
      disabled_at: active ? null : new Date().toISOString(),
    })
    .eq("id", bundle.driver.auth_user_id)
    .select("*")
    .single();

  if (profileResult.error || !profileResult.data) {
    return databaseFailure(
      profileResult.error,
      "Gagal memperbarui status akun driver.",
    );
  }

  const { data, error } = await admin
    .from("drivers")
    .update({
      is_active: active,
      status: active
        ? bundle.driver.status === "Off"
          ? "Aktif"
          : bundle.driver.status
        : "Off",
    })
    .eq("id", bundle.driver.id)
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal memperbarui status driver.");
  }

  await writeDriverAudit(admin, manager, {
    action: active ? "driver_account.enable" : "driver_account.disable",
    driverId: data.id,
    previous: {
      is_active: bundle.driver.is_active,
      profile_active: bundle.profile.is_active,
    },
    next: {
      is_active: data.is_active,
      profile_active: profileResult.data.is_active,
    },
  });

  return { ok: true, data: mapDriver(data, profileResult.data) };
}

export async function archiveDriverAccount(
  driverId: string,
): Promise<ActionResult<Driver>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat mengarsipkan driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  if (!parsedId.success) return failure("Driver tidak valid.");

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }

  const activeOrders = await activeOrderCount(admin, bundle.driver.id);
  if (activeOrders.error) {
    return databaseFailure(
      activeOrders.error,
      "Gagal memeriksa order aktif driver.",
    );
  }
  if (activeOrders.count > 0) {
    return failure(
      "Driver masih memiliki order aktif. Selesaikan atau pindahkan order terlebih dahulu.",
    );
  }

  if (bundle.driver.auth_user_id) {
    const authResult = await admin.auth.admin.updateUserById(
      bundle.driver.auth_user_id,
      { ban_duration: "876000h" },
    );
    if (authResult.error) {
      return authFailure(authResult.error, "Gagal menonaktifkan akses login.");
    }
  }

  if (bundle.driver.auth_user_id) {
    const profileResult = await admin
      .from("profiles")
      .update({
        is_active: false,
        disabled_at: new Date().toISOString(),
      })
      .eq("id", bundle.driver.auth_user_id);

    if (profileResult.error) {
      return databaseFailure(
        profileResult.error,
        "Gagal menonaktifkan profil driver.",
      );
    }
  }

  const { data, error } = await admin
    .from("drivers")
    .update({
      is_active: false,
      archived_at: new Date().toISOString(),
      status: "Off",
    })
    .eq("id", bundle.driver.id)
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal mengarsipkan driver.");
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.archive",
    driverId: data.id,
    previous: bundle.driver,
    next: data,
  });

  return { ok: true, data: mapDriver(data, bundle.profile ?? undefined) };
}

export async function restoreDriverAccount(
  driverId: string,
): Promise<ActionResult<Driver>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat memulihkan driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  if (!parsedId.success) return failure("Driver tidak valid.");

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }

  let profile = bundle.profile;
  if (bundle.driver.auth_user_id) {
    const authResult = await admin.auth.admin.updateUserById(
      bundle.driver.auth_user_id,
      { ban_duration: "none" },
    );
    if (authResult.error) {
      return authFailure(authResult.error, "Gagal memulihkan akses login.");
    }

    const profileResult = await admin
      .from("profiles")
      .update({ is_active: true, disabled_at: null })
      .eq("id", bundle.driver.auth_user_id)
      .select("*")
      .single();

    if (profileResult.error || !profileResult.data) {
      return databaseFailure(
        profileResult.error,
        "Gagal memulihkan profil driver.",
      );
    }
    profile = profileResult.data;
  }

  const { data, error } = await admin
    .from("drivers")
    .update({
      is_active: true,
      archived_at: null,
      status: "Aktif",
    })
    .eq("id", bundle.driver.id)
    .select("*")
    .single();

  if (error || !data) {
    return databaseFailure(error, "Gagal memulihkan driver.");
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.restore",
    driverId: data.id,
    previous: bundle.driver,
    next: data,
  });

  return { ok: true, data: mapDriver(data, profile ?? undefined) };
}

export async function resetDriverPassword(
  driverId: string,
  password: string,
): Promise<ActionResult<boolean>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat mereset password driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  const parsedPassword = accountCredentialsSchema.shape.password.safeParse(
    password,
  );
  if (!parsedId.success || !parsedPassword.success) {
    return failure(
      parsedPassword.success
        ? "Driver tidak valid."
        : (parsedPassword.error.issues[0]?.message ?? "Password tidak valid."),
    );
  }

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }
  if (!bundle.driver.auth_user_id || !bundle.profile) {
    return failure("Driver belum memiliki akun login.");
  }

  const authResult = await admin.auth.admin.updateUserById(
    bundle.driver.auth_user_id,
    { password: parsedPassword.data },
  );
  if (authResult.error) {
    return authFailure(authResult.error, "Gagal mereset password driver.");
  }

  const profileResult = await admin
    .from("profiles")
    .update({ must_change_password: true, is_active: true })
    .eq("id", bundle.driver.auth_user_id)
    .select("*")
    .single();

  if (profileResult.error || !profileResult.data) {
    return databaseFailure(
      profileResult.error,
      "Password berubah tetapi status profil gagal diperbarui.",
    );
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.reset_password",
    driverId: bundle.driver.id,
    previous: { must_change_password: bundle.profile.must_change_password },
    next: { must_change_password: true },
  });

  return { ok: true, data: true };
}

export async function deleteDriverAccount(
  driverId: string,
): Promise<ActionResult<boolean>> {
  const manager = await authorizeAccountManager();
  if (!manager) {
    return failure("Hanya Super Admin yang dapat menghapus driver.");
  }
  if (!isAdminClientConfigured()) {
    return failure(
      "Pengelolaan akun belum aktif. Tambahkan SUPABASE_SERVICE_ROLE_KEY di server.",
    );
  }

  const parsedId = z.string().uuid("Driver tidak valid.").safeParse(driverId);
  if (!parsedId.success) return failure("Driver tidak valid.");

  const admin = createAdminClient();
  const bundle = await loadDriverWithProfile(admin, parsedId.data);
  if (bundle.error || !bundle.driver) {
    return databaseFailure(bundle.error, "Driver tidak ditemukan.");
  }

  const { count, error: orderError } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("driver_id", bundle.driver.id);

  if (orderError) {
    return databaseFailure(orderError, "Gagal memeriksa riwayat driver.");
  }

  if ((count ?? 0) > 0) {
    return failure(
      "Driver memiliki riwayat order dan tidak dapat dihapus permanen. Gunakan arsip.",
    );
  }

  await writeDriverAudit(admin, manager, {
    action: "driver_account.delete",
    driverId: bundle.driver.id,
    previous: {
      driver: bundle.driver,
      profile: bundle.profile,
    },
  });

  if (bundle.driver.auth_user_id) {
    const authResult = await admin.auth.admin.deleteUser(
      bundle.driver.auth_user_id,
    );
    if (authResult.error) {
      return authFailure(authResult.error, "Gagal menghapus akun login driver.");
    }
  }

  const { error } = await admin
    .from("drivers")
    .delete()
    .eq("id", bundle.driver.id);

  if (error) {
    return databaseFailure(error, "Akun login terhapus tetapi data driver gagal dihapus.");
  }

  return { ok: true, data: true };
}


async function loadOrderBundle(
  supabase: Awaited<ReturnType<typeof createClient>>,
  code: string,
): Promise<ActionResult<OrderBundle>> {
  const bundle = await fetchOrderBundle(supabase, code);
  if (!bundle) {
    return failure("Order tersimpan tetapi gagal dimuat ulang.");
  }
  return { ok: true, data: bundle };
}

export async function createOrder(
  input: NewOrderInput,
): Promise<ActionResult<OrderBundle>> {
  const profile = await authorize("order.manage");
  if (!profile) return failure("Anda tidak memiliki izin membuat order.");

  const parsed = orderInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data order tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_order", {
    p_customer_id: parsed.data.customerId,
    p_service: parsed.data.service,
    p_weight_kg: parsed.data.weightKg,
    p_recipient_name: parsed.data.recipientName,
    p_recipient_address: parsed.data.dropoffAddress,
    p_recipient_zone: parsed.data.zone,
    p_distance_km: parsed.data.distanceKm,
    p_method: parsed.data.method,
    p_pickup_window: parsed.data.pickupWindow,
    p_notes: parsed.data.notes || undefined,
    p_cod_collection_point: parsed.data.codCollectionPoint,
  });

  if (error || !data) {
    return databaseFailure(error, "Gagal menyimpan order.");
  }

  return loadOrderBundle(supabase, data.code);
}

export async function assignDriver(
  orderCode: string,
  driverId: string,
): Promise<ActionResult<OrderBundle>> {
  const profile = await authorize("order.manage");
  if (!profile) return failure("Anda tidak memiliki izin menugaskan driver.");

  const parsedCode = z.string().trim().min(1).safeParse(orderCode);
  const parsedDriver = z.string().uuid().safeParse(driverId);
  if (!parsedCode.success || !parsedDriver.success) {
    return failure("Order atau driver tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("assign_driver", {
    p_order_code: parsedCode.data,
    p_driver_id: parsedDriver.data,
  });

  if (error || !data) {
    return databaseFailure(error, "Gagal menugaskan driver.");
  }

  return loadOrderBundle(supabase, data.code);
}

export async function transitionOrder(
  orderCode: string,
  status: Order["status"],
  note?: string,
): Promise<ActionResult<OrderBundle>> {
  const profile = await authorize("order.manage");
  if (!profile) return failure("Anda tidak memiliki izin mengubah order.");

  const parsed = z
    .object({
      code: z.string().trim().min(1),
      status: z.enum([
        "Menunggu",
        "Divalidasi",
        "Pickup",
        "Pengantaran",
        "Selesai",
        "Bermasalah",
        "Dibatalkan",
      ]),
      note: z.string().trim().max(1000).optional().nullable(),
    })
    .safeParse({ code: orderCode, status, note });

  if (!parsed.success) {
    return failure("Data perubahan status tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("transition_order", {
    p_order_code: parsed.data.code,
    p_status: parsed.data.status,
    p_note: parsed.data.note || undefined,
  });

  if (error || !data) {
    return databaseFailure(error, "Gagal mengubah status order.");
  }

  return loadOrderBundle(supabase, data.code);
}

async function changePayment(
  orderCode: string,
  action: "verify" | "settle",
): Promise<ActionResult<OrderBundle>> {
  const profile = await authorize("payment.manage");
  if (!profile) return failure("Anda tidak memiliki izin memproses pembayaran.");

  const parsedCode = z.string().trim().min(1).safeParse(orderCode);
  if (!parsedCode.success) return failure("Order tidak valid.");

  const supabase = await createClient();
  const { data, error } =
    action === "verify"
      ? await supabase.rpc("verify_payment", {
          p_order_code: parsedCode.data,
        })
      : await supabase.rpc("settle_cash", {
          p_order_code: parsedCode.data,
        });

  if (error || !data) {
    return databaseFailure(error, "Gagal memproses pembayaran.");
  }

  return loadOrderBundle(supabase, parsedCode.data);
}

export async function verifyPayment(
  orderCode: string,
): Promise<ActionResult<OrderBundle>> {
  return changePayment(orderCode, "verify");
}

export async function settleCash(
  orderCode: string,
): Promise<ActionResult<OrderBundle>> {
  return changePayment(orderCode, "settle");
}

const temperatureThresholdSchema = z.object({
  service: z.enum(["Frozen", "Chilled"]),
  minC: z.coerce
    .number()
    .min(-100, "Suhu minimum tidak valid.")
    .max(100, "Suhu minimum tidak valid."),
  maxC: z.coerce
    .number()
    .min(-100, "Suhu maksimum tidak valid.")
    .max(100, "Suhu maksimum tidak valid."),
  note: z.string().trim().max(500).optional().nullable(),
});

export async function setTemperatureThreshold(input: {
  service: "Frozen" | "Chilled";
  minC: number;
  maxC: number;
  note?: string;
}): Promise<ActionResult<TemperatureThreshold[]>> {
  const profile = await authorize("temperature.manage");
  if (!profile) return failure("Anda tidak memiliki izin mengatur batas suhu.");

  const parsed = temperatureThresholdSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Batas suhu tidak valid.");
  }
  if (parsed.data.minC >= parsed.data.maxC) {
    return failure("Suhu minimum harus lebih kecil dari suhu maksimum.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_temperature_threshold", {
    p_service: parsed.data.service,
    p_min_c: parsed.data.minC,
    p_max_c: parsed.data.maxC,
    p_note: parsed.data.note || undefined,
  });
  if (error) {
    return databaseFailure(error, "Gagal menyimpan batas suhu.");
  }

  const { data, error: listError } = await supabase
    .from("temperature_thresholds")
    .select("*")
    .order("effective_from", { ascending: false });
  if (listError || !data) {
    return databaseFailure(listError, "Batas suhu tersimpan tetapi gagal dimuat ulang.");
  }

  return { ok: true, data: data.map(mapThreshold) };
}

export async function decideTemperatureReading(
  readingId: string,
  decision: TemperatureDecision,
  note: string,
): Promise<
  ActionResult<{
    id: string;
    decision: TemperatureDecision;
    decisionNote: string;
    decidedAt: string;
    decidedBy: string | null;
    decidedByName: string;
  }>
> {
  const profile = await authorize("temperature.manage");
  if (!profile) return failure("Anda tidak memiliki izin memutuskan penyimpangan suhu.");

  const parsed = z
    .object({
      readingId: z.string().uuid("Pengukuran suhu tidak valid."),
      decision: z.enum(["Lanjut", "Tolak"]),
      note: z
        .string()
        .trim()
        .min(1, "Alasan keputusan wajib diisi.")
        .max(500, "Alasan keputusan terlalu panjang."),
    })
    .safeParse({ readingId, decision, note });
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Keputusan tidak valid.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_decide_temperature_reading", {
    p_reading_id: parsed.data.readingId,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note,
  });
  if (error || !data) {
    return databaseFailure(error, "Gagal menyimpan keputusan suhu.");
  }

  return {
    ok: true,
    data: {
      id: data.id,
      decision: data.decision ?? parsed.data.decision,
      decisionNote: data.decision_note ?? parsed.data.note,
      decidedAt: data.decided_at ?? new Date().toISOString(),
      decidedBy: data.decided_by,
      decidedByName: profile.fullName,
    },
  };
}
