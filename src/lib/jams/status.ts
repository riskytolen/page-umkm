import type {
  DriverStatus,
  FitStatus,
  OrderStatus,
  P2HStatus,
  PaymentStatus,
  ServiceType,
} from "./types";

export const orderStatusStyle: Record<OrderStatus, string> = {
  Menunggu: "bg-[#fff5dc] text-[#a87a1c]",
  Divalidasi: "bg-[#f1e9ff] text-[#7c4bd8]",
  Pickup: "bg-[#e2f6ef] text-[#1f9d86]",
  Pengantaran: "bg-[#eaf2ff] text-[#3974d9]",
  Selesai: "bg-[#e2f6ef] text-[#24967d]",
  Bermasalah: "bg-[#fdeae6] text-[#c2553f]",
  Dibatalkan: "bg-[#f1f3f3] text-[#78837f]",
};

export const paymentStatusStyle: Record<PaymentStatus, string> = {
  "Belum bayar": "bg-[#f1f3f3] text-[#78837f]",
  "Menunggu verifikasi": "bg-[#fff5dc] text-[#a87a1c]",
  Lunas: "bg-[#e2f6ef] text-[#24967d]",
  "Belum disetor": "bg-[#eaf2ff] text-[#3974d9]",
};

export const driverStatusStyle: Record<DriverStatus, string> = {
  Aktif: "bg-[#e2f6ef] text-[#24967d]",
  Istirahat: "bg-[#fff5dc] text-[#a87a1c]",
  Off: "bg-[#f1f3f3] text-[#78837f]",
};

export const fitStatusStyle: Record<FitStatus, string> = {
  Lulus: "bg-[#e2f6ef] text-[#24967d]",
  Menunggu: "bg-[#fff5dc] text-[#a87a1c]",
  "Tidak lulus": "bg-[#fdeae6] text-[#c2553f]",
  Belum: "bg-[#f1f3f3] text-[#78837f]",
};

export const p2hStatusStyle: Record<P2HStatus, string> = {
  Lulus: "bg-[#e2f6ef] text-[#24967d]",
  "Perlu perbaikan": "bg-[#fff5dc] text-[#a87a1c]",
  Belum: "bg-[#f1f3f3] text-[#78837f]",
};

export const serviceStyle: Record<ServiceType, string> = {
  Frozen: "bg-[#eaf2ff] text-[#3974d9]",
  Chilled: "bg-[#e2f6ef] text-[#1f9d86]",
};

export const chartColors = {
  brand: "#42c1a6",
  brandSoft: "#b3e7dc",
  brandStrong: "#53c7ac",
  blue: "#3983f9",
  amber: "#f9bd35",
  danger: "#ef8f6b",
  grape: "#9360ee",
};

export const serviceTemperature: Record<ServiceType, string> = {
  Frozen: "≤ -18°C",
  Chilled: "0 – 4°C",
};

export const orderFlow: OrderStatus[] = [
  "Menunggu",
  "Divalidasi",
  "Pickup",
  "Pengantaran",
  "Selesai",
];
