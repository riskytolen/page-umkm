"use server";

import { z } from "zod";
import type { AdminPermission } from "@/lib/auth/permissions";
import { can } from "@/lib/auth/permissions";
import { getAdminProfile } from "@/lib/auth/server";
import { createClient } from "@/lib/supabase/server";
import {
  fetchOrderBundle,
  mapCustomer,
  mapDriver,
  mapVehicle,
} from "./queries";
import type {
  Customer,
  Driver,
  DriverStatus,
  NewCustomerInput,
  NewDriverInput,
  NewOrderInput,
  NewVehicleInput,
  Order,
  Payment,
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

const driverInputSchema = z.object({
  name: z.string().trim().min(1, "Nama driver wajib diisi.").max(160),
  phone: z.string().trim().min(1, "Nomor telepon wajib diisi.").max(40),
  area: z.string().trim().min(1, "Area wajib diisi.").max(120),
  status: z.enum(["Aktif", "Istirahat", "Off"]).default("Aktif"),
  fit: z.enum(["Lulus", "Menunggu", "Tidak lulus", "Belum"]).default("Lulus"),
  vehicleId: z.string().uuid("Kendaraan tidak valid.").optional().nullable(),
  rating: z.coerce.number().min(0).max(5).default(5),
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

export async function createDriver(
  input: NewDriverInput,
): Promise<ActionResult<Driver>> {
  const profile = await authorize("driver.manage");
  if (!profile) return failure("Anda tidak memiliki izin menambah driver.");

  const parsed = driverInputSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Data driver tidak valid.");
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
