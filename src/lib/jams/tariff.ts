import type { ZoneTariff } from "./types";

/**
 * Tarif mengikuti Spesifikasi Aplikasi SDD UMKM:
 * Rp15.000/kg, minimum 1 kg (Rp15.000/pengiriman), jangkauan maksimal 20 km.
 * Frozen dan Chilled memakai tarif yang sama; biaya cold chain sudah termasuk.
 */
export const PRICE_PER_KG = 15_000;
export const MINIMUM_WEIGHT_KG = 1;
export const MINIMUM_FARE = PRICE_PER_KG * MINIMUM_WEIGHT_KG;
export const MAX_DISTANCE_KM = 20;
export const SAME_DAY_CUTOFF = "11.30";

export function calculateFare(
  weightKg: number,
  pricePerKg = PRICE_PER_KG,
  minimumFare = MINIMUM_FARE,
) {
  const billableWeight = Math.max(Math.max(weightKg, 0), MINIMUM_WEIGHT_KG);
  return Math.max(Math.round(billableWeight * pricePerKg), minimumFare);
}

export function formatZoneRange(
  zone: Pick<ZoneTariff, "minDistanceKm" | "maxDistanceKm">,
) {
  return `${zone.minDistanceKm}–${zone.maxDistanceKm} km`;
}
