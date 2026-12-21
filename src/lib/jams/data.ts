import type {
  Customer,
  Cutoff,
  Driver,
  DriverCheck,
  Order,
  OrderStatus,
  Payment,
  Promo,
  Recipient,
  ServiceType,
  TemperatureCheck,
  TimelineEvent,
  Vehicle,
  VehicleCheck,
  ZoneTariff,
} from "./types";
import {
  MAX_DISTANCE_KM,
  MINIMUM_FARE,
  PRICE_PER_KG,
  SAME_DAY_CUTOFF,
  calculateFare,
} from "./tariff";

const TZ = "+07:00";

function iso(date: string, time: string) {
  return `${date}T${time}:00${TZ}`;
}

function addMinutes(value: string, minutes: number) {
  return new Date(new Date(value).getTime() + minutes * 60_000).toISOString();
}

export const CUSTOMERS: Customer[] = [
  {
    id: "c1",
    name: "Dapur Beku Depok",
    category: "Frozen food",
    phone: "0812-1100-2201",
    area: "Depok",
    pickupAddress: "Jl. Margonda Raya No. 42, Depok",
    joinedAt: "2026-02-14",
  },
  {
    id: "c2",
    name: "Fresh Dairy",
    category: "Dairy & chilled",
    phone: "0813-2200-3312",
    area: "Jakarta Selatan",
    pickupAddress: "Jl. Kemang Raya No. 18, Jakarta Selatan",
    joinedAt: "2026-03-02",
  },
  {
    id: "c3",
    name: "Roti Lestari",
    category: "Bakery",
    phone: "0857-3311-4423",
    area: "Jakarta Selatan",
    pickupAddress: "Jl. Fatmawati No. 9, Jakarta Selatan",
    joinedAt: "2026-03-19",
  },
  {
    id: "c4",
    name: "Frozen Food Kita",
    category: "Frozen food",
    phone: "0811-4422-5534",
    area: "Jakarta Timur",
    pickupAddress: "Jl. Kalimalang No. 77, Jakarta Timur",
    joinedAt: "2026-04-08",
  },
  {
    id: "c5",
    name: "Dapur Nusa",
    category: "Katering",
    phone: "0821-5533-6645",
    area: "Jakarta Timur",
    pickupAddress: "Jl. Raya Bogor KM 24, Jakarta Timur",
    joinedAt: "2026-04-27",
  },
  {
    id: "c6",
    name: "Katering Sehat",
    category: "Katering",
    phone: "0812-6644-7756",
    area: "Jakarta Selatan",
    pickupAddress: "Jl. Tebet Barat Dalam No. 5, Jakarta Selatan",
    joinedAt: "2026-05-16",
  },
  {
    id: "c7",
    name: "Sambal Bu Yati",
    category: "Sambal & chilled",
    phone: "0896-7755-8867",
    area: "Jakarta Timur",
    pickupAddress: "Jl. Kramat Jati No. 12, Jakarta Timur",
    joinedAt: "2026-06-04",
  },
  {
    id: "c8",
    name: "Ayam Geprek Juara",
    category: "Frozen food",
    phone: "0813-8866-9978",
    area: "Depok",
    pickupAddress: "Jl. Margonda No. 88, Depok",
    joinedAt: "2026-06-22",
  },
  {
    id: "c9",
    name: "Es Krim Nusantara",
    category: "Frozen food",
    phone: "0858-9977-1089",
    area: "Depok",
    pickupAddress: "Jl. Cinere Raya No. 21, Depok",
    joinedAt: "2026-08-11",
  },
  {
    id: "c10",
    name: "Sayur Segar",
    category: "Sayur & chilled",
    phone: "0819-1088-2190",
    area: "Jakarta Timur",
    pickupAddress: "Jl. Cibubur No. 45, Jakarta Timur",
    joinedAt: "2026-09-03",
  },
];

export const RECIPIENTS: Recipient[] = [
  { name: "Ibu Ratna", address: "Jl. Melati No. 8, Beji, Depok", zone: "Depok", distanceKm: 6.4 },
  { name: "Toko Sinar Jaya", address: "Jl. Pasar Minggu Raya No. 21, Jakarta Selatan", zone: "Jakarta Selatan", distanceKm: 11.2 },
  { name: "Klinik Sehat", address: "Jl. Otista No. 88, Jakarta Timur", zone: "Jakarta Timur", distanceKm: 16.8 },
  { name: "Warung Bu Tini", address: "Jl. Raya Ciputat No. 45, Tangerang", zone: "Tangerang", distanceKm: 21.4 },
  { name: "Apartemen Breeze", address: "Tower A, BSD City, Tangerang", zone: "Tangerang", distanceKm: 24.6 },
  { name: "Resto Padang Sederhana", address: "Jl. Margonda No. 300, Depok", zone: "Depok", distanceKm: 4.1 },
  { name: "Kantor Kelurahan", address: "Jl. Cibubur No. 12, Jakarta Timur", zone: "Jakarta Timur", distanceKm: 18.2 },
  { name: "Ibu Wulan", address: "Jl. Tebet Timur No. 7, Jakarta Selatan", zone: "Jakarta Selatan", distanceKm: 12.9 },
  { name: "CV Maju Bersama", address: "Jl. Kalimalang No. 99, Bekasi", zone: "Bekasi", distanceKm: 19.7 },
  { name: "Hotel Grand Nusa", address: "Jl. Gatot Subroto No. 10, Jakarta Selatan", zone: "Jakarta Selatan", distanceKm: 14.5 },
  { name: "Bakery Oven", address: "Jl. Fatmawati No. 44, Jakarta Selatan", zone: "Jakarta Selatan", distanceKm: 10.3 },
  { name: "RS Bhakti", address: "Jl. Cinere No. 5, Depok", zone: "Depok", distanceKm: 8.8 },
  { name: "Toko Buah Segar", address: "Jl. Kramat Jati No. 18, Jakarta Timur", zone: "Jakarta Timur", distanceKm: 15.1 },
  { name: "Dapur Katering", address: "Jl. Cilandak No. 9, Jakarta Selatan", zone: "Jakarta Selatan", distanceKm: 13.7 },
];

export const DRIVERS: Driver[] = [
  { id: "d1", name: "Budi Santoso", phone: "0812-3001-1001", area: "Depok", status: "Aktif", fit: "Lulus", vehicleId: "v1", rating: 4.9, completedToday: 5 },
  { id: "d2", name: "Rina Wati", phone: "0813-3001-1002", area: "Jakarta Selatan", status: "Aktif", fit: "Lulus", vehicleId: "v2", rating: 4.8, completedToday: 4 },
  { id: "d3", name: "Agus Pratama", phone: "0857-3001-1003", area: "Jakarta Timur", status: "Aktif", fit: "Lulus", vehicleId: "v3", rating: 4.7, completedToday: 3 },
  { id: "d4", name: "Siti Aminah", phone: "0811-3001-1004", area: "Depok", status: "Aktif", fit: "Menunggu", vehicleId: "v4", rating: 4.9, completedToday: 2 },
  { id: "d5", name: "Joko Susilo", phone: "0821-3001-1005", area: "Bekasi", status: "Aktif", fit: "Lulus", vehicleId: "v5", rating: 4.6, completedToday: 4 },
  { id: "d6", name: "Hendra Gunawan", phone: "0812-3001-1006", area: "Tangerang", status: "Istirahat", fit: "Lulus", vehicleId: "v6", rating: 4.8, completedToday: 1 },
  { id: "d7", name: "Maya Sari", phone: "0896-3001-1007", area: "Bogor", status: "Aktif", fit: "Tidak lulus", vehicleId: "v5", rating: 4.7, completedToday: 1 },
  { id: "d8", name: "Fajar Nugroho", phone: "0813-3001-1008", area: "Jakarta Selatan", status: "Off", fit: "Belum", vehicleId: "v7", rating: 4.5, completedToday: 0 },
];

export const VEHICLES: Vehicle[] = [
  { id: "v1", plate: "B 1234 XYZ", type: "Motor", capacityKg: 25, coldChain: true, p2h: "Lulus", odometerKm: 24500, nextService: "2026-12-05" },
  { id: "v2", plate: "B 5678 ABC", type: "Motor", capacityKg: 20, coldChain: false, p2h: "Lulus", odometerKm: 31200, nextService: "2026-12-12" },
  { id: "v3", plate: "B 9012 DEF", type: "Van", capacityKg: 350, coldChain: true, p2h: "Perlu perbaikan", odometerKm: 68900, nextService: "2026-12-01", note: "Seal pintu box tidak rapat, suhu naik saat perjalanan jauh." },
  { id: "v4", plate: "B 3344 GHI", type: "Motor", capacityKg: 22, coldChain: true, p2h: "Lulus", odometerKm: 18750, nextService: "2026-12-18" },
  { id: "v5", plate: "B 4455 JKL", type: "Motor", capacityKg: 25, coldChain: true, p2h: "Lulus", odometerKm: 27300, nextService: "2026-12-09" },
  { id: "v6", plate: "B 7788 JKL", type: "Van", capacityKg: 500, coldChain: true, p2h: "Lulus", odometerKm: 45200, nextService: "2026-12-20" },
  { id: "v7", plate: "B 9900 MNO", type: "Pickup", capacityKg: 800, coldChain: false, p2h: "Belum", odometerKm: 92100, nextService: "2026-11-30", note: "P2H belum diisi untuk shift hari ini." },
];

const statusSteps: Record<OrderStatus, string[]> = {
  Menunggu: ["Pesanan dibuat"],
  Divalidasi: ["Pesanan dibuat", "Divalidasi admin"],
  Pickup: ["Pesanan dibuat", "Divalidasi admin", "Driver ditugaskan"],
  Pengantaran: ["Pesanan dibuat", "Divalidasi admin", "Driver ditugaskan", "Pickup selesai"],
  Selesai: ["Pesanan dibuat", "Divalidasi admin", "Driver ditugaskan", "Pickup selesai", "Diterima customer"],
  Bermasalah: ["Pesanan dibuat", "Divalidasi admin", "Driver ditugaskan", "Pickup selesai", "Kendala dilaporkan"],
  Dibatalkan: ["Pesanan dibuat", "Dibatalkan admin"],
};

const stepDetails: Record<string, { detail: string; by: string }> = {
  "Pesanan dibuat": { detail: "Order masuk dari aplikasi customer", by: "Customer" },
  "Divalidasi admin": { detail: "Tarif, alamat, dan jadwal telah diperiksa", by: "Admin Operasional" },
  "Driver ditugaskan": { detail: "Driver dan kendaraan ditetapkan", by: "Admin Operasional" },
  "Pickup selesai": { detail: "Barang diterima dan ditimbang di lokasi pickup", by: "Driver" },
  "Diterima customer": { detail: "Bukti serah terima dan pembayaran dicatat", by: "Driver" },
  "Kendala dilaporkan": { detail: "Kendala operasional perlu ditinjau admin", by: "Driver" },
  "Dibatalkan admin": { detail: "Order dibatalkan atas permintaan customer", by: "Admin Operasional" },
};

function buildTimeline(status: OrderStatus, createdAt: string, driverId?: string): TimelineEvent[] {
  const driverName = DRIVERS.find((d) => d.id === driverId)?.name ?? "Driver";
  const offsets = [0, 6, 14, 32, 41, 72, 96];
  return statusSteps[status].map((label, index) => {
    const base = stepDetails[label];
    return {
      at: addMinutes(createdAt, offsets[index]),
      label,
      detail: base.detail,
      by: label === "Driver ditugaskan" ? "Admin Operasional" : label === "Pickup selesai" || label === "Diterima customer" || label === "Kendala dilaporkan" ? driverName : base.by,
    };
  });
}

interface OrderSeed {
  id: string;
  customerId: string;
  status: OrderStatus;
  service: ServiceType;
  weightKg: number;
  actualWeightKg?: number;
  method: Order["method"];
  paymentStatus: Order["paymentStatus"];
  driverId?: string;
  vehicleId?: string;
  recipient: number;
  createdAt: string;
  pickupWindow: string;
  notes?: string;
}

const ORDER_SEEDS: OrderSeed[] = [
  { id: "SDD-0048", customerId: "c1", status: "Menunggu", service: "Frozen", weightKg: 4, method: "Transfer", paymentStatus: "Belum bayar", recipient: 0, createdAt: iso("2026-11-29", "07:12"), pickupWindow: "09:00 – 11:00" },
  { id: "SDD-0047", customerId: "c2", status: "Menunggu", service: "Chilled", weightKg: 3.5, method: "Transfer", paymentStatus: "Belum bayar", recipient: 1, createdAt: iso("2026-11-29", "07:40"), pickupWindow: "10:00 – 12:00" },
  { id: "SDD-0046", customerId: "c3", status: "Menunggu", service: "Chilled", weightKg: 2, method: "COD", paymentStatus: "Belum bayar", recipient: 7, createdAt: iso("2026-11-29", "08:05"), pickupWindow: "11:00 – 13:00" },
  { id: "SDD-0045", customerId: "c4", status: "Divalidasi", service: "Frozen", weightKg: 6, method: "Transfer", paymentStatus: "Belum bayar", recipient: 2, createdAt: iso("2026-11-29", "08:22"), pickupWindow: "10:00 – 12:00" },
  { id: "SDD-0044", customerId: "c5", status: "Pickup", service: "Chilled", weightKg: 8, method: "Transfer", paymentStatus: "Belum bayar", driverId: "d1", vehicleId: "v1", recipient: 6, createdAt: iso("2026-11-29", "08:45"), pickupWindow: "11:00 – 13:00", notes: "8 box katering, mohon diposisikan datar." },
  { id: "SDD-0043", customerId: "c6", status: "Pengantaran", service: "Frozen", weightKg: 5, method: "QRIS", paymentStatus: "Lunas", driverId: "d2", vehicleId: "v2", recipient: 9, createdAt: iso("2026-11-29", "09:02"), pickupWindow: "12:00 – 14:00" },
  { id: "SDD-0042", customerId: "c7", status: "Pengantaran", service: "Chilled", weightKg: 4, method: "COD", paymentStatus: "Belum bayar", driverId: "d3", vehicleId: "v3", recipient: 12, createdAt: iso("2026-11-29", "09:18"), pickupWindow: "12:00 – 14:00" },
  { id: "SDD-0041", customerId: "c8", status: "Menunggu", service: "Frozen", weightKg: 9, method: "Transfer", paymentStatus: "Belum bayar", recipient: 4, createdAt: iso("2026-11-29", "09:35"), pickupWindow: "13:00 – 15:00", notes: "Alamat di luar radius 20 km — perlu konfirmasi biaya tambahan." },
  { id: "SDD-0040", customerId: "c9", status: "Pickup", service: "Chilled", weightKg: 3, method: "Transfer", paymentStatus: "Belum bayar", driverId: "d4", vehicleId: "v4", recipient: 11, createdAt: iso("2026-11-29", "09:52"), pickupWindow: "12:00 – 14:00" },
  { id: "SDD-0039", customerId: "c10", status: "Divalidasi", service: "Chilled", weightKg: 5, method: "Transfer", paymentStatus: "Menunggu verifikasi", recipient: 13, createdAt: iso("2026-11-29", "10:05"), pickupWindow: "13:00 – 15:00" },
  { id: "SDD-0038", customerId: "c1", status: "Menunggu", service: "Frozen", weightKg: 7, method: "Transfer", paymentStatus: "Belum bayar", recipient: 5, createdAt: iso("2026-11-29", "10:21"), pickupWindow: "13:00 – 15:00" },
  { id: "SDD-0037", customerId: "c2", status: "Pengantaran", service: "Chilled", weightKg: 6, method: "Transfer", paymentStatus: "Menunggu verifikasi", driverId: "d5", vehicleId: "v5", recipient: 3, createdAt: iso("2026-11-29", "10:44"), pickupWindow: "13:00 – 15:00" },
  { id: "SDD-0036", customerId: "c3", status: "Pengantaran", service: "Chilled", weightKg: 1.5, method: "COD", paymentStatus: "Belum bayar", driverId: "d1", vehicleId: "v1", recipient: 10, createdAt: iso("2026-11-29", "11:03"), pickupWindow: "13:00 – 15:00" },
  { id: "SDD-0035", customerId: "c4", status: "Selesai", service: "Frozen", weightKg: 10, actualWeightKg: 10.4, method: "Transfer", paymentStatus: "Lunas", driverId: "d2", vehicleId: "v2", recipient: 8, createdAt: iso("2026-11-29", "11:26"), pickupWindow: "12:00 – 14:00" },
  { id: "SDD-0034", customerId: "c5", status: "Pickup", service: "Chilled", weightKg: 7, method: "COD", paymentStatus: "Belum disetor", driverId: "d6", vehicleId: "v6", recipient: 2, createdAt: iso("2026-11-29", "11:48"), pickupWindow: "14:00 – 16:00" },
  { id: "SDD-0033", customerId: "c6", status: "Menunggu", service: "Frozen", weightKg: 4, method: "Transfer", paymentStatus: "Belum bayar", recipient: 0, createdAt: iso("2026-11-29", "12:10"), pickupWindow: "14:00 – 16:00" },
  { id: "SDD-0032", customerId: "c7", status: "Pengantaran", service: "Chilled", weightKg: 5, method: "Transfer", paymentStatus: "Menunggu verifikasi", driverId: "d3", vehicleId: "v3", recipient: 1, createdAt: iso("2026-11-29", "12:35"), pickupWindow: "15:00 – 17:00" },
  { id: "SDD-0031", customerId: "c8", status: "Selesai", service: "Frozen", weightKg: 8, method: "QRIS", paymentStatus: "Lunas", driverId: "d4", vehicleId: "v4", recipient: 12, createdAt: iso("2026-11-29", "13:02"), pickupWindow: "14:00 – 16:00" },
  { id: "SDD-0030", customerId: "c9", status: "Divalidasi", service: "Frozen", weightKg: 3.5, method: "Transfer", paymentStatus: "Belum bayar", recipient: 11, createdAt: iso("2026-11-29", "13:25"), pickupWindow: "15:00 – 17:00" },
  { id: "SDD-0029", customerId: "c10", status: "Pengantaran", service: "Chilled", weightKg: 6, method: "COD", paymentStatus: "Belum disetor", driverId: "d5", vehicleId: "v5", recipient: 6, createdAt: iso("2026-11-29", "13:51"), pickupWindow: "15:00 – 17:00" },
  { id: "SDD-0028", customerId: "c1", status: "Selesai", service: "Frozen", weightKg: 5.5, method: "COD", paymentStatus: "Belum disetor", driverId: "d1", vehicleId: "v1", recipient: 3, createdAt: iso("2026-11-29", "14:10"), pickupWindow: "15:00 – 17:00" },
  { id: "SDD-0027", customerId: "c2", status: "Selesai", service: "Chilled", weightKg: 4.5, method: "Transfer", paymentStatus: "Lunas", driverId: "d2", vehicleId: "v2", recipient: 0, createdAt: iso("2026-11-28", "09:20"), pickupWindow: "11:00 – 13:00" },
  { id: "SDD-0026", customerId: "c3", status: "Selesai", service: "Chilled", weightKg: 3, method: "QRIS", paymentStatus: "Lunas", driverId: "d3", vehicleId: "v3", recipient: 7, createdAt: iso("2026-11-28", "10:15"), pickupWindow: "12:00 – 14:00" },
  { id: "SDD-0025", customerId: "c4", status: "Selesai", service: "Frozen", weightKg: 12, actualWeightKg: 12.6, method: "Transfer", paymentStatus: "Lunas", driverId: "d4", vehicleId: "v4", recipient: 8, createdAt: iso("2026-11-28", "11:05"), pickupWindow: "13:00 – 15:00" },
  { id: "SDD-0024", customerId: "c5", status: "Selesai", service: "Chilled", weightKg: 9, method: "COD", paymentStatus: "Belum disetor", driverId: "d5", vehicleId: "v5", recipient: 2, createdAt: iso("2026-11-28", "12:40"), pickupWindow: "14:00 – 16:00" },
  { id: "SDD-0023", customerId: "c6", status: "Selesai", service: "Frozen", weightKg: 6, method: "Transfer", paymentStatus: "Lunas", driverId: "d6", vehicleId: "v6", recipient: 10, createdAt: iso("2026-11-28", "13:55"), pickupWindow: "15:00 – 17:00" },
  { id: "SDD-0022", customerId: "c7", status: "Bermasalah", service: "Frozen", weightKg: 4, method: "COD", paymentStatus: "Belum bayar", driverId: "d7", vehicleId: "v5", recipient: 12, createdAt: iso("2026-11-28", "15:10"), pickupWindow: "16:00 – 18:00", notes: "Suhu box naik menjadi 8°C saat pengantaran. Customer menolak menerima barang." },
  { id: "SDD-0021", customerId: "c8", status: "Dibatalkan", service: "Chilled", weightKg: 2, method: "Transfer", paymentStatus: "Belum bayar", recipient: 13, createdAt: iso("2026-11-28", "16:02"), pickupWindow: "17:00 – 19:00", notes: "Customer membatalkan karena perubahan jadwal penerima." },
];

export const ORDERS: Order[] = ORDER_SEEDS.map((seed) => {
  const customer = CUSTOMERS.find((c) => c.id === seed.customerId)!;
  return {
    id: seed.id,
    customerId: seed.customerId,
    customerName: customer.name,
    recipient: RECIPIENTS[seed.recipient],
    status: seed.status,
    service: seed.service,
    weightKg: seed.weightKg,
    actualWeightKg: seed.actualWeightKg,
    fare: calculateFare(seed.actualWeightKg ?? seed.weightKg),
    method: seed.method,
    paymentStatus: seed.paymentStatus,
    codCollectionPoint: "Drop-off",
    driverId: seed.driverId,
    vehicleId: seed.vehicleId,
    createdAt: seed.createdAt,
    pickupWindow: seed.pickupWindow,
    notes: seed.notes,
    timeline: buildTimeline(seed.status, seed.createdAt, seed.driverId),
  };
});

export const PAYMENTS: Payment[] = ORDERS.map((order) => ({
  id: `PAY-${order.id.slice(-4)}`,
  orderId: order.id,
  customerName: order.customerName,
  amount: order.fare,
  method: order.method,
  status: order.paymentStatus,
  date: order.createdAt,
  reference:
    order.method === "COD"
      ? `COD-${order.id.slice(-4)}`
      : order.method === "QRIS"
        ? `QRS-${order.id.slice(-4)}`
        : `TRF-${order.id.slice(-4)}`,
}));

const TEMP_SEEDS: Array<{
  orderId: string;
  stage: TemperatureCheck["stage"];
  tempC: number;
  at: string;
  note?: string;
}> = [
  { orderId: "SDD-0043", stage: "Pickup", tempC: -19.2, at: iso("2026-11-29", "09:40") },
  { orderId: "SDD-0042", stage: "Pickup", tempC: 3.1, at: iso("2026-11-29", "09:58") },
  { orderId: "SDD-0037", stage: "Pickup", tempC: 2.4, at: iso("2026-11-29", "11:15") },
  { orderId: "SDD-0036", stage: "Drop-off", tempC: 26.5, at: iso("2026-11-29", "11:52") },
  { orderId: "SDD-0035", stage: "Pickup", tempC: -21.0, at: iso("2026-11-29", "11:58") },
  { orderId: "SDD-0035", stage: "Drop-off", tempC: -18.4, at: iso("2026-11-29", "13:22") },
  { orderId: "SDD-0034", stage: "Pickup", tempC: 1.8, at: iso("2026-11-29", "12:20") },
  { orderId: "SDD-0031", stage: "Drop-off", tempC: -19.6, at: iso("2026-11-29", "14:05") },
  { orderId: "SDD-0029", stage: "Pickup", tempC: 2.2, at: iso("2026-11-29", "14:25") },
  { orderId: "SDD-0029", stage: "Drop-off", tempC: -2.1, at: iso("2026-11-29", "15:48"), note: "Suhu mendekati batas bawah. Box pendingin perlu diganti." },
  { orderId: "SDD-0028", stage: "Drop-off", tempC: -18.2, at: iso("2026-11-29", "15:30") },
  { orderId: "SDD-0022", stage: "Drop-off", tempC: 8.0, at: iso("2026-11-28", "17:05"), note: "Di luar ambang frozen. Barang ditolak customer." },
];

function threshold(service: ServiceType) {
  if (service === "Frozen") return { minC: -25, maxC: -18 };
  if (service === "Chilled") return { minC: 0, maxC: 4 };
  return { minC: 18, maxC: 32 };
}

export const TEMPERATURE_CHECKS: TemperatureCheck[] = TEMP_SEEDS.map((seed, index) => {
  const order = ORDERS.find((o) => o.id === seed.orderId)!;
  const limit = threshold(order.service);
  return {
    id: `TMP-${String(index + 1).padStart(3, "0")}`,
    orderId: seed.orderId,
    driverId: order.driverId ?? "d1",
    service: order.service,
    stage: seed.stage,
    tempC: seed.tempC,
    minC: limit.minC,
    maxC: limit.maxC,
    checkedAt: seed.at,
    status: seed.tempC >= limit.minC && seed.tempC <= limit.maxC ? "Sesuai" : "Menyimpang",
    note: seed.note,
  };
});

export const DRIVER_CHECKS: DriverCheck[] = [
  { id: "FTW-0108", driverId: "d1", checkedAt: iso("2026-11-29", "06:20"), temperatureC: 36.5, bloodPressure: "118/76", fatigue: "Baik", alcohol: "Negatif", status: "Lulus" },
  { id: "FTW-0109", driverId: "d2", checkedAt: iso("2026-11-29", "06:28"), temperatureC: 36.4, bloodPressure: "112/74", fatigue: "Baik", alcohol: "Negatif", status: "Lulus" },
  { id: "FTW-0110", driverId: "d3", checkedAt: iso("2026-11-29", "06:35"), temperatureC: 36.7, bloodPressure: "124/80", fatigue: "Cukup", alcohol: "Negatif", status: "Lulus" },
  { id: "FTW-0111", driverId: "d4", checkedAt: iso("2026-11-29", "06:41"), temperatureC: 36.3, bloodPressure: "110/72", fatigue: "Baik", alcohol: "Negatif", status: "Menunggu", note: "Menunggu unggah foto surat izin sehat." },
  { id: "FTW-0112", driverId: "d5", checkedAt: iso("2026-11-29", "06:47"), temperatureC: 36.6, bloodPressure: "120/78", fatigue: "Baik", alcohol: "Negatif", status: "Lulus" },
  { id: "FTW-0113", driverId: "d6", checkedAt: iso("2026-11-29", "06:52"), temperatureC: 36.8, bloodPressure: "126/82", fatigue: "Cukup", alcohol: "Negatif", status: "Lulus" },
  { id: "FTW-0114", driverId: "d7", checkedAt: iso("2026-11-29", "06:58"), temperatureC: 37.9, bloodPressure: "130/86", fatigue: "Kurang", alcohol: "Negatif", status: "Tidak lulus", note: "Suhu tubuh 37,9°C. Driver tidak diizinkan bertugas hari ini." },
  { id: "FTW-0115", driverId: "d8", checkedAt: iso("2026-11-29", "07:05"), temperatureC: 36.5, bloodPressure: "116/74", fatigue: "Baik", alcohol: "Negatif", status: "Menunggu", note: "Belum check-in shift." },
];

export const VEHICLE_CHECKS: VehicleCheck[] = VEHICLES.map((vehicle, index) => ({
  id: `P2H-${String(index + 1).padStart(4, "0")}`,
  vehicleId: vehicle.id,
  checkedAt: iso("2026-11-29", `06:${String(10 + index * 5).padStart(2, "0")}`),
  brakes: vehicle.p2h !== "Belum",
  tires: vehicle.p2h !== "Belum",
  lights: vehicle.p2h !== "Belum",
  cooling: vehicle.p2h === "Lulus",
  cleanliness: vehicle.p2h === "Lulus",
  status: vehicle.p2h,
  note: vehicle.note,
}));

/**
 * Satu area layanan sesuai Spesifikasi Aplikasi SDD UMKM (Draft Diskusi):
 * semua tujuan dalam radius 20 km memakai tarif yang sama.
 */
export const SERVICE_AREA: ZoneTariff = {
  zone: "Area layanan",
  perKg: PRICE_PER_KG,
  minFare: MINIMUM_FARE,
  eta: "2–6 jam",
  minDistanceKm: 0,
  maxDistanceKm: MAX_DISTANCE_KM,
  active: true,
};

export const PROMOS: Promo[] = [
  { code: "UMKMHEBAT", title: "Diskon UMKM Baru", description: "Potongan Rp 10.000 untuk 3 order pertama customer baru.", discount: "Rp 10.000", period: "1 – 30 Nov 2026", usage: 42, quota: 100, active: true },
  { code: "FROZEN10", title: "Frozen Chain Week", description: "Diskon 10% untuk pengiriman frozen, maksimal Rp 15.000.", discount: "10%", period: "20 – 30 Nov 2026", usage: 18, quota: 50, active: true },
  { code: "LANGGANAN", title: "Langganan Bulanan", description: "Gratis biaya pickup untuk 20 order pertama setiap bulan.", discount: "Gratis pickup", period: "Sepanjang bulan", usage: 7, quota: 25, active: false },
];

export const SAME_DAY_CUTOFF_RULE: Cutoff = {
  label: "Cutoff order same day",
  time: SAME_DAY_CUTOFF,
  description: `Order setelah pukul ${SAME_DAY_CUTOFF} WIB dijadwalkan untuk pengiriman hari berikutnya. Berlaku untuk Frozen dan Chilled.`,
};

export const SERVICE_PRICING = [
  { service: "Chilled", temp: "0 – 4°C" },
  { service: "Frozen", temp: "≤ -18°C" },
] as const;

export function findCustomer(id: string) {
  return CUSTOMERS.find((c) => c.id === id);
}

export function findDriver(id?: string) {
  return DRIVERS.find((d) => d.id === id);
}

export function findVehicle(id?: string) {
  return VEHICLES.find((v) => v.id === id);
}

export function driverName(id?: string) {
  return findDriver(id)?.name ?? "Belum ditugaskan";
}

export function customerStats(customerId: string, orders: Order[] = ORDERS) {
  const list = orders.filter((o) => o.customerId === customerId);
  const completed = list.filter((o) => o.status === "Selesai");
  return {
    orders: list.length,
    completed: completed.length,
    spend: completed.reduce((sum, order) => sum + order.fare, 0),
    lastOrder: list[0]?.createdAt,
  };
}
