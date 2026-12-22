import type { DriverStatus, FitStatus, Vehicle } from "@/lib/jams/types";
import type { AppSelectOption } from "./app-select";

export const DRIVER_STATUS_OPTIONS: Array<
  AppSelectOption & { value: DriverStatus }
> = [
  { value: "Aktif", label: "Aktif", description: "Siap menerima penugasan" },
  {
    value: "Istirahat",
    label: "Istirahat",
    description: "Sementara tidak ditugaskan",
  },
  { value: "Off", label: "Off", description: "Tidak masuk hari ini" },
];

export const DRIVER_FIT_OPTIONS: Array<AppSelectOption & { value: FitStatus }> =
  [
    {
      value: "Lulus",
      label: "Lulus",
      description: "Boleh ditugaskan ke order",
    },
    {
      value: "Menunggu",
      label: "Menunggu",
      description: "Menunggu pemeriksaan",
    },
    {
      value: "Tidak lulus",
      label: "Tidak lulus",
      description: "Tidak boleh ditugaskan",
    },
    { value: "Belum", label: "Belum", description: "Belum diperiksa" },
  ];

export function driverVehicleOptions(
  vehicles: Vehicle[],
  includeNone = true,
): AppSelectOption[] {
  return [
    ...(includeNone
      ? [
          {
            value: "__none",
            label: "Tanpa kendaraan",
            description: "Driver belum dapat ditugaskan sebelum unit diatur",
          },
        ]
      : []),
    ...vehicles
      .filter((vehicle) => vehicle.isActive !== false)
      .map((vehicle) => ({
        value: vehicle.id,
        label: `${vehicle.plate} · ${vehicle.type}`,
        description: `${vehicle.capacityKg} kg${
          vehicle.coldChain ? " · cold chain" : ""
        }`,
      })),
  ];
}
