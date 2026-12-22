import type {
  Driver,
  FitToWorkCheck,
  P2HCheck,
  Vehicle,
} from "./types";

function newer<T extends { checkedAt: string }>(
  current: T | undefined,
  candidate: T,
): T {
  if (!current) return candidate;
  return new Date(candidate.checkedAt).getTime() >
    new Date(current.checkedAt).getTime()
    ? candidate
    : current;
}

export function latestFitForDriver(
  checks: FitToWorkCheck[],
  driverId: string,
  today: string,
): FitToWorkCheck | undefined {
  let latest: FitToWorkCheck | undefined;
  for (const check of checks) {
    if (check.driverId !== driverId || check.operationalDate !== today) continue;
    latest = newer(latest, check);
  }
  return latest;
}

export function latestP2hForVehicle(
  checks: P2HCheck[],
  vehicleId: string,
  today: string,
): P2HCheck | undefined {
  let latest: P2HCheck | undefined;
  for (const check of checks) {
    if (check.vehicleId !== vehicleId || check.operationalDate !== today) continue;
    latest = newer(latest, check);
  }
  return latest;
}

export function latestP2hForDriverVehicle(
  checks: P2HCheck[],
  driverId: string,
  vehicleId: string,
  today: string,
): P2HCheck | undefined {
  let latest: P2HCheck | undefined;
  for (const check of checks) {
    if (
      check.driverId !== driverId ||
      check.vehicleId !== vehicleId ||
      check.operationalDate !== today
    ) {
      continue;
    }
    latest = newer(latest, check);
  }
  return latest;
}

export interface DriverReadiness {
  ready: boolean;
  label: string;
  fit?: FitToWorkCheck;
  p2h?: P2HCheck;
  vehicle?: Vehicle;
}

export function evaluateDriverReadiness({
  driver,
  vehicles,
  fitChecks,
  p2hChecks,
  today,
}: {
  driver: Driver;
  vehicles: Vehicle[];
  fitChecks: FitToWorkCheck[];
  p2hChecks: P2HCheck[];
  today: string;
}): DriverReadiness {
  if (driver.isActive === false || driver.archivedAt) {
    return { ready: false, label: "Driver tidak aktif" };
  }
  if (driver.status !== "Aktif") {
    return { ready: false, label: "Driver tidak berstatus aktif" };
  }

  const fit = latestFitForDriver(fitChecks, driver.id, today);
  if (!fit) return { ready: false, label: "Belum Fit to Work", fit };
  if (!fit.passed) {
    return { ready: false, label: "Fit to Work gagal", fit };
  }

  if (!driver.vehicleId) {
    return { ready: false, label: "Kendaraan belum diatur", fit };
  }
  const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
  if (!vehicle || vehicle.isActive === false) {
    return { ready: false, label: "Kendaraan tidak tersedia", fit };
  }
  if (!vehicle.coldChain) {
    return { ready: false, label: "Kendaraan tanpa cold chain", fit, vehicle };
  }

  const p2h = latestP2hForDriverVehicle(
    p2hChecks,
    driver.id,
    vehicle.id,
    today,
  );
  if (!p2h) return { ready: false, label: "Belum P2H", fit, vehicle };
  if (p2h.blocked) {
    return { ready: false, label: "P2H diblokir", fit, p2h, vehicle };
  }

  return { ready: true, label: "Siap bertugas", fit, p2h, vehicle };
}
