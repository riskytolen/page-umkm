import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { isDriverAccountSchemaReady } from "@/lib/supabase/admin";
import type {
  CodCollectionPoint,
  Customer,
  Driver,
  DriverCashReceipt,
  FitToWorkCheck,
  JamsData,
  Order,
  OrderProof,
  P2HCheck,
  P2HCheckItem,
  Payment,
  TemperatureReading,
  TemperatureThreshold,
  TimelineEvent,
  Vehicle,
} from "./types";

type CustomerRow = Database["public"]["Tables"]["customers"]["Row"];
type DriverRow = Database["public"]["Tables"]["drivers"]["Row"];
type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"];
type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
type PaymentRow = Database["public"]["Tables"]["payments"]["Row"];
type OrderEventRow = Database["public"]["Tables"]["order_events"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type FitCheckRow = Database["public"]["Tables"]["fit_to_work_checks"]["Row"];
type ThresholdRow = Database["public"]["Tables"]["temperature_thresholds"]["Row"];

export function mapCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    phone: row.phone,
    area: row.area,
    pickupAddress: row.pickup_address,
    joinedAt: row.created_at,
    isActive: row.is_active,
  };
}

export function mapDriver(row: DriverRow, profile?: ProfileRow): Driver {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    area: row.area,
    status: row.status,
    fit: row.fit,
    vehicleId: row.vehicle_id ?? "",
    rating: Number(row.rating),
    completedToday: row.completed_today,
    isActive: row.is_active,
    authUserId: row.auth_user_id ?? undefined,
    email: profile?.email,
    accountActive: profile ? profile.is_active && !profile.disabled_at : undefined,
    mustChangePassword: profile?.must_change_password,
    lastSeenAt: profile?.last_seen_at ?? undefined,
    archivedAt: row.archived_at ?? undefined,
  };
}

export function mapVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    plate: row.plate,
    type: row.type,
    capacityKg: Number(row.capacity_kg),
    coldChain: row.cold_chain,
    p2h: row.p2h,
    odometerKm: row.odometer_km,
    nextService: row.next_service ?? "",
    note: row.note ?? undefined,
    isActive: row.is_active,
  };
}

export function mapOrder(row: OrderRow, events: OrderEventRow[]): Order {
  const timeline: TimelineEvent[] = events.length
    ? events.map((event) => ({
        at: event.created_at,
        label: event.label,
        detail: event.detail ?? "",
        by: event.actor_name,
      }))
    : [
        {
          at: row.created_at,
          label: "Pesanan dibuat",
          detail: "Order tercatat di database",
          by: "Sistem",
        },
      ];

  return {
    id: row.code,
    customerId: row.customer_id,
    customerName: row.customer_name,
    recipient: {
      name: row.recipient_name,
      address: row.recipient_address,
      zone: row.recipient_zone,
      distanceKm: Number(row.distance_km),
    },
    status: row.status,
    service: row.service,
    weightKg: Number(row.weight_kg),
    actualWeightKg: row.actual_weight_kg
      ? Number(row.actual_weight_kg)
      : undefined,
    fare: row.fare,
    method: row.method,
    paymentStatus: row.payment_status,
    codCollectionPoint:
      row.cod_collection_point === "Pickup"
        ? ("Pickup" as CodCollectionPoint)
        : ("Drop-off" as CodCollectionPoint),
    driverId: row.driver_id ?? undefined,
    vehicleId: row.vehicle_id ?? undefined,
    createdAt: row.created_at,
    pickupWindow: row.pickup_window,
    notes: row.notes ?? undefined,
    timeline,
  };
}

export function mapPayment(
  row: PaymentRow,
  order: Pick<OrderRow, "code" | "customer_name"> | undefined,
): Payment {
  return {
    id: row.id,
    orderId: order?.code ?? "",
    customerName: order?.customer_name ?? "Customer",
    amount: row.amount,
    method: row.method,
    status: row.status,
    date: row.created_at,
    reference: row.reference,
    paidAt: row.paid_at ?? undefined,
  };
}

function booleanAnswers(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, boolean> = {};
  for (const [key, answer] of Object.entries(value)) {
    if (typeof answer === "boolean") result[key] = answer;
  }
  return result;
}

export function mapFitCheck(row: FitCheckRow): FitToWorkCheck {
  return {
    id: row.id,
    driverId: row.driver_id,
    operationalDate: row.operational_date,
    checkedAt: row.checked_at,
    answers: booleanAnswers(row.answers),
    passed: row.passed,
    note: row.note ?? undefined,
    formVersion: row.form_version,
  };
}

export function mapThreshold(row: ThresholdRow): TemperatureThreshold {
  return {
    id: row.id,
    service: row.service,
    minC: Number(row.min_c),
    maxC: Number(row.max_c),
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to ?? undefined,
    note: row.note ?? undefined,
  };
}

async function signEvidencePaths(
  supabase: SupabaseClient<Database>,
  paths: Array<string | null | undefined>,
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  const result = new Map<string, string>();
  if (!unique.length) return result;

  try {
    const { data, error } = await supabase.storage
      .from("jams-evidence")
      .createSignedUrls(unique, 60 * 60);
    if (error || !data) return result;
    for (const item of data) {
      if (item.path && item.signedUrl) result.set(item.path, item.signedUrl);
    }
  } catch {
    // Foto tetap tersimpan privat meskipun tautan sementara gagal dibuat.
  }
  return result;
}

function parseP2HItems(
  value: unknown,
  photos: Map<string, string>,
): P2HCheckItem[] {
  if (!Array.isArray(value)) return [];
  const items: P2HCheckItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const status =
      item.status === "Baik" ||
      item.status === "Tidak baik" ||
      item.status === "Tidak berlaku"
        ? item.status
        : "Tidak baik";
    const photoPath = typeof item.photo_path === "string" ? item.photo_path : null;
    items.push({
      code: typeof item.code === "string" ? item.code : "",
      label: typeof item.label === "string" ? item.label : "Item pemeriksaan",
      critical: item.critical === true,
      status,
      note:
        typeof item.note === "string" && item.note.trim()
          ? item.note.trim()
          : undefined,
      photoUrl: photoPath ? photos.get(photoPath) : undefined,
    });
  }
  return items;
}

export function todayJakarta() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function fetchJamsData(
  supabase: SupabaseClient<Database>,
): Promise<JamsData> {
  const [
    customersResult,
    vehiclesResult,
    driversResult,
    ordersResult,
    eventsResult,
    paymentsResult,
    profilesResult,
    fitChecksResult,
    p2hChecksResult,
    temperatureResult,
    thresholdsResult,
    proofsResult,
    cashReceiptsResult,
  ] = await Promise.all([
    supabase.from("customers").select("*").order("name"),
    supabase.from("vehicles").select("*").order("plate"),
    supabase.from("drivers").select("*").order("name"),
    supabase.from("orders").select("*").order("created_at", { ascending: false }),
    supabase
      .from("order_events")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("*"),
    supabase
      .from("fit_to_work_checks")
      .select("*")
      .order("checked_at", { ascending: false })
      .limit(300),
    supabase
      .from("p2h_checks")
      .select("*")
      .order("checked_at", { ascending: false })
      .limit(300),
    supabase
      .from("temperature_readings")
      .select("*")
      .order("checked_at", { ascending: false })
      .limit(500),
    supabase
      .from("temperature_thresholds")
      .select("*")
      .order("effective_from", { ascending: false }),
    supabase
      .from("order_proofs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("driver_cash_receipts")
      .select("*")
      .order("received_at", { ascending: false })
      .limit(500),
  ]);

  const error =
    customersResult.error ||
    vehiclesResult.error ||
    driversResult.error ||
    ordersResult.error ||
    eventsResult.error ||
    paymentsResult.error ||
    profilesResult.error ||
    fitChecksResult.error ||
    p2hChecksResult.error ||
    temperatureResult.error ||
    thresholdsResult.error ||
    proofsResult.error ||
    cashReceiptsResult.error;

  if (error) {
    throw new Error(`Gagal memuat data operasional: ${error.message}`);
  }

  const eventsByOrder = new Map<string, OrderEventRow[]>();
  for (const event of eventsResult.data ?? []) {
    const list = eventsByOrder.get(event.order_id) ?? [];
    list.push(event);
    eventsByOrder.set(event.order_id, list);
  }

  const profileById = new Map(
    (profilesResult.data ?? [])
      .filter((profile) => profile.role === "driver")
      .map((profile) => [profile.id, profile]),
  );

  const orderRows = ordersResult.data ?? [];
  const orders = orderRows.map((row) =>
    mapOrder(row, eventsByOrder.get(row.id) ?? []),
  );
  const orderById = new Map(orderRows.map((row) => [row.id, row]));

  const payments = (paymentsResult.data ?? []).map((row) =>
    mapPayment(row, orderById.get(row.order_id)),
  );

  const p2hRows = p2hChecksResult.data ?? [];
  const temperatureRows = temperatureResult.data ?? [];
  const proofRows = proofsResult.data ?? [];

  const photoPaths: Array<string | null | undefined> = [
    ...p2hRows.flatMap((row) => [
      row.overall_photo_path,
      ...(Array.isArray(row.items)
        ? row.items.map((item) =>
            item && typeof item === "object" && !Array.isArray(item)
              ? ((item as Record<string, unknown>).photo_path as string | undefined)
              : undefined,
          )
        : []),
    ]),
    ...temperatureRows.map((row) => row.photo_path),
    ...proofRows.map((row) => row.photo_path),
  ];
  const photoUrls = await signEvidencePaths(supabase, photoPaths);

  const fitChecks = (fitChecksResult.data ?? []).map(mapFitCheck);
  const p2hChecks: P2HCheck[] = p2hRows.map((row) => ({
    id: row.id,
    driverId: row.driver_id,
    vehicleId: row.vehicle_id,
    operationalDate: row.operational_date,
    checkedAt: row.checked_at,
    odometerKm: row.odometer_km,
    items: parseP2HItems(row.items, photoUrls),
    overallPhotoUrl: row.overall_photo_path
      ? photoUrls.get(row.overall_photo_path)
      : undefined,
    note: row.note ?? undefined,
    blocked: row.blocked,
    hasFindings: row.has_findings,
    checklistVersion: row.checklist_version,
  }));

  const temperatureReadings: TemperatureReading[] = temperatureRows.flatMap(
    (row) => {
      const order = orderById.get(row.order_id);
      if (!order) return [];
      return [
        {
          id: row.id,
          orderId: order.code,
          driverId: row.driver_id,
          service: order.service,
          stage: row.stage,
          tempC: Number(row.temp_c),
          minC: Number(row.min_c),
          maxC: Number(row.max_c),
          thresholdId: row.threshold_id,
          isDeviation: row.is_deviation,
          decision: row.decision ?? undefined,
          decisionNote: row.decision_note ?? undefined,
          decidedAt: row.decided_at ?? undefined,
          decidedBy: row.decided_by ?? undefined,
          checkedAt: row.checked_at,
          photoUrl: photoUrls.get(row.photo_path),
        },
      ];
    },
  );

  const orderProofs: OrderProof[] = proofRows.flatMap((row) => {
    const order = orderById.get(row.order_id);
    if (!order) return [];
    return [
      {
        id: row.id,
        orderId: order.code,
        driverId: row.driver_id,
        type: row.proof_type,
        photoUrl: photoUrls.get(row.photo_path),
        actualWeightKg:
          row.actual_weight_kg != null ? Number(row.actual_weight_kg) : undefined,
        recipientName: row.recipient_name ?? undefined,
        note: row.note ?? undefined,
        createdAt: row.created_at,
      },
    ];
  });

  const cashReceipts: DriverCashReceipt[] = (
    cashReceiptsResult.data ?? []
  ).flatMap((row) => {
    const order = orderById.get(row.order_id);
    if (!order) return [];
    return [
      {
        id: row.id,
        orderId: order.code,
        driverId: row.driver_id,
        amount: row.amount,
        method: row.method,
        collectionPoint:
          row.collection_point === "Pickup" ? "Pickup" : "Drop-off",
        note: row.note ?? undefined,
        receivedAt: row.received_at,
        reconciledAt: row.reconciled_at ?? undefined,
      },
    ];
  });

  return {
    customers: (customersResult.data ?? []).map(mapCustomer),
    drivers: (driversResult.data ?? []).map((row) =>
      mapDriver(
        row,
        row.auth_user_id ? profileById.get(row.auth_user_id) : undefined,
      ),
    ),
    vehicles: (vehiclesResult.data ?? []).map(mapVehicle),
    orders,
    payments,
    fitChecks,
    p2hChecks,
    temperatureReadings,
    temperatureThresholds: (thresholdsResult.data ?? []).map(mapThreshold),
    orderProofs,
    cashReceipts,
    today: todayJakarta(),
    accountManagementReady: await isDriverAccountSchemaReady(),
  };
}

export async function fetchOrderBundle(
  supabase: SupabaseClient<Database>,
  code: string,
): Promise<{ order: Order; payment: Payment | null } | null> {
  const { data: row, error } = await supabase
    .from("orders")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!row) return null;

  const [eventsResult, paymentResult] = await Promise.all([
    supabase
      .from("order_events")
      .select("*")
      .eq("order_id", row.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .eq("order_id", row.id)
      .maybeSingle(),
  ]);

  if (eventsResult.error) throw new Error(eventsResult.error.message);
  if (paymentResult.error) throw new Error(paymentResult.error.message);

  return {
    order: mapOrder(row, eventsResult.data ?? []),
    payment: paymentResult.data ? mapPayment(paymentResult.data, row) : null,
  };
}
