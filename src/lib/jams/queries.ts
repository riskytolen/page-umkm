import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { isDriverAccountSchemaReady } from "@/lib/supabase/admin";
import type {
  Customer,
  Driver,
  JamsData,
  Order,
  Payment,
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
  ]);

  const error =
    customersResult.error ||
    vehiclesResult.error ||
    driversResult.error ||
    ordersResult.error ||
    eventsResult.error ||
    paymentsResult.error ||
    profilesResult.error;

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
