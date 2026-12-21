export type TemperatureStage = "awal" | "tiba";
export type TemperatureDecision = "Lanjut" | "Tolak";
export type OrderProofType = "pickup" | "dropoff";
export type CodCollectionPoint = "Pickup" | "Drop-off";

export type OrderStatus =
  | "Menunggu"
  | "Divalidasi"
  | "Pickup"
  | "Pengantaran"
  | "Selesai"
  | "Bermasalah"
  | "Dibatalkan";

export type ServiceType = "Frozen" | "Chilled";

export type PaymentMethod = "Transfer" | "QRIS" | "COD";

export type PaymentStatus =
  | "Belum bayar"
  | "Menunggu verifikasi"
  | "Lunas"
  | "Belum disetor";

export type DriverStatus = "Aktif" | "Istirahat" | "Off";
export type FitStatus = "Lulus" | "Menunggu" | "Tidak lulus" | "Belum";
export type P2HStatus = "Lulus" | "Perlu perbaikan" | "Belum";

export interface Customer {
  id: string;
  name: string;
  category: string;
  phone: string;
  area: string;
  pickupAddress: string;
  joinedAt: string;
  isActive?: boolean;
}

export interface Recipient {
  name: string;
  address: string;
  zone: string;
  distanceKm: number;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  area: string;
  status: DriverStatus;
  fit: FitStatus;
  vehicleId: string;
  rating: number;
  completedToday: number;
  isActive?: boolean;
  authUserId?: string;
  email?: string;
  accountActive?: boolean;
  mustChangePassword?: boolean;
  lastSeenAt?: string;
  archivedAt?: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  type: "Motor" | "Van" | "Pickup";
  capacityKg: number;
  coldChain: boolean;
  p2h: P2HStatus;
  odometerKm: number;
  nextService: string;
  note?: string;
  isActive?: boolean;
}

export interface TimelineEvent {
  at: string;
  label: string;
  detail: string;
  by: string;
}

export interface TemperatureCheck {
  id: string;
  orderId: string;
  driverId: string;
  service: ServiceType;
  stage: "Pickup" | "Drop-off";
  tempC: number;
  minC: number;
  maxC: number;
  checkedAt: string;
  status: "Sesuai" | "Menyimpang";
  note?: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  recipient: Recipient;
  status: OrderStatus;
  service: ServiceType;
  weightKg: number;
  actualWeightKg?: number;
  fare: number;
  method: PaymentMethod;
  paymentStatus: PaymentStatus;
  codCollectionPoint: CodCollectionPoint;
  driverId?: string;
  vehicleId?: string;
  createdAt: string;
  pickupWindow: string;
  notes?: string;
  timeline: TimelineEvent[];
}

export interface Payment {
  id: string;
  orderId: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  date: string;
  reference: string;
  paidAt?: string;
}

/** Data demo lama untuk tampilan ringkas yang belum dimigrasikan. */
export interface DriverCheck {
  id: string;
  driverId: string;
  checkedAt: string;
  temperatureC: number;
  bloodPressure: string;
  fatigue: "Baik" | "Cukup" | "Kurang";
  alcohol: "Negatif" | "Positif";
  status: FitStatus;
  note?: string;
}

export interface VehicleCheck {
  id: string;
  vehicleId: string;
  checkedAt: string;
  brakes: boolean;
  tires: boolean;
  lights: boolean;
  cooling: boolean;
  cleanliness: boolean;
  status: P2HStatus;
  note?: string;
}

export interface FitToWorkCheck {
  id: string;
  driverId: string;
  operationalDate: string;
  checkedAt: string;
  answers: Record<string, boolean>;
  passed: boolean;
  note?: string;
  formVersion: number;
}

export interface P2HCheckItem {
  code: string;
  label: string;
  critical: boolean;
  status: "Baik" | "Tidak baik" | "Tidak berlaku";
  note?: string;
  photoUrl?: string;
}

export interface P2HCheck {
  id: string;
  driverId: string;
  vehicleId: string;
  operationalDate: string;
  checkedAt: string;
  odometerKm: number;
  items: P2HCheckItem[];
  overallPhotoUrl?: string;
  note?: string;
  blocked: boolean;
  hasFindings: boolean;
  checklistVersion: number;
}

export interface TemperatureThreshold {
  id: string;
  service: ServiceType;
  minC: number;
  maxC: number;
  effectiveFrom: string;
  effectiveTo?: string;
  note?: string;
}

export interface TemperatureReading {
  id: string;
  orderId: string;
  driverId: string;
  service: ServiceType;
  stage: TemperatureStage;
  tempC: number;
  minC: number;
  maxC: number;
  thresholdId: string;
  isDeviation: boolean;
  decision?: TemperatureDecision;
  decisionNote?: string;
  decidedAt?: string;
  decidedBy?: string;
  checkedAt: string;
  photoUrl?: string;
}

export interface OrderProof {
  id: string;
  orderId: string;
  driverId: string;
  type: OrderProofType;
  photoUrl?: string;
  actualWeightKg?: number;
  recipientName?: string;
  note?: string;
  createdAt: string;
}

export interface DriverCashReceipt {
  id: string;
  orderId: string;
  driverId: string;
  amount: number;
  method: PaymentMethod;
  collectionPoint: CodCollectionPoint;
  note?: string;
  receivedAt: string;
  reconciledAt?: string;
}

export interface ZoneTariff {
  zone: string;
  perKg: number;
  minFare: number;
  eta: string;
  minDistanceKm: number;
  maxDistanceKm: number;
  coverageNote?: string;
  active: boolean;
}

export interface Promo {
  code: string;
  title: string;
  description: string;
  discount: string;
  period: string;
  usage: number;
  quota: number;
  active: boolean;
}

export interface Cutoff {
  label: string;
  time: string;
  description: string;
}

export interface TemplateMessage {
  key: string;
  label: string;
  body: string;
  enabled: boolean;
}

export interface NewOrderInput {
  customerId: string;
  service: ServiceType;
  weightKg: number;
  recipientName: string;
  dropoffAddress: string;
  zone: string;
  distanceKm: number;
  fare?: number;
  method: PaymentMethod;
  codCollectionPoint?: CodCollectionPoint;
  pickupWindow: string;
  notes?: string;
}

export interface NewCustomerInput {
  name: string;
  category: string;
  phone: string;
  area: string;
  pickupAddress: string;
}

export interface NewDriverInput {
  name: string;
  phone: string;
  area: string;
  status: DriverStatus;
  fit: FitStatus;
  vehicleId?: string;
  rating: number;
  account?: {
    email: string;
    password: string;
  };
}

export interface DriverAccountUpdateInput {
  driverId: string;
  name: string;
  phone: string;
  area: string;
  status: DriverStatus;
  fit: FitStatus;
  vehicleId?: string;
  rating: number;
  email: string;
}

export interface NewVehicleInput {
  plate: string;
  type: Vehicle["type"];
  capacityKg: number;
  coldChain: boolean;
  p2h: P2HStatus;
  odometerKm: number;
  nextService?: string;
  note?: string;
}

export interface JamsData {
  customers: Customer[];
  drivers: Driver[];
  vehicles: Vehicle[];
  orders: Order[];
  payments: Payment[];
  fitChecks: FitToWorkCheck[];
  p2hChecks: P2HCheck[];
  temperatureReadings: TemperatureReading[];
  temperatureThresholds: TemperatureThreshold[];
  orderProofs: OrderProof[];
  cashReceipts: DriverCashReceipt[];
  today: string;
  accountManagementReady: boolean;
}
