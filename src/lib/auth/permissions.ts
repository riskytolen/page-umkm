export const APP_ROLES = ["super_admin", "operator", "finance"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS = {
  super_admin: "Super Admin",
  operator: "Operator",
  finance: "Finance",
} as const satisfies Record<AppRole, string>;

export const ROLE_DESCRIPTIONS = {
  super_admin: "Akses penuh ke seluruh modul, pengguna, dan pengaturan sistem.",
  operator: "Mengelola order, dispatch, driver, kendaraan, dan pemeriksaan operasional.",
  finance: "Mengelola pembayaran, tarif, laporan, serta melihat order dan customer.",
} as const satisfies Record<AppRole, string>;

export const ADMIN_PERMISSIONS = [
  "dashboard.view",
  "order.view",
  "order.manage",
  "dispatch.manage",
  "driver.manage",
  "driver.account.manage",
  "vehicle.manage",
  "p2h.manage",
  "temperature.manage",
  "customer.view",
  "customer.manage",
  "payment.manage",
  "tariff.manage",
  "report.view",
  "settings.manage",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

const rolePermissions: Record<AppRole, readonly AdminPermission[]> = {
  super_admin: ADMIN_PERMISSIONS,
  operator: [
    "dashboard.view",
    "order.view",
    "order.manage",
    "dispatch.manage",
    "driver.manage",
    "vehicle.manage",
    "p2h.manage",
    "temperature.manage",
    "customer.view",
    "customer.manage",
  ],
  finance: [
    "dashboard.view",
    "order.view",
    "customer.view",
    "payment.manage",
    "tariff.manage",
    "report.view",
  ],
};

export type AdminProfile = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  isActive: boolean;
};

export function permissionsForRole(role: AppRole): readonly AdminPermission[] {
  return rolePermissions[role];
}

export function isAdminRole(role: string): role is AppRole {
  return (APP_ROLES as readonly string[]).includes(role);
}

export function can(role: AppRole, permission: AdminPermission) {
  return rolePermissions[role].includes(permission);
}

export function hasPermission(
  permissions: readonly AdminPermission[],
  permission: AdminPermission,
) {
  return permissions.includes(permission);
}

const routePermissions: ReadonlyArray<{
  path: string;
  permission: AdminPermission;
}> = [
  { path: "/", permission: "dashboard.view" },
  { path: "/profil", permission: "dashboard.view" },
  { path: "/order", permission: "order.view" },
  { path: "/dispatch", permission: "dispatch.manage" },
  { path: "/driver", permission: "driver.manage" },
  { path: "/kendaraan", permission: "vehicle.manage" },
  { path: "/p2h", permission: "p2h.manage" },
  { path: "/laporan-suhu", permission: "temperature.manage" },
  { path: "/customer", permission: "customer.view" },
  { path: "/pembayaran", permission: "payment.manage" },
  { path: "/tarif-promo", permission: "tariff.manage" },
  { path: "/laporan", permission: "report.view" },
  { path: "/pengaturan", permission: "settings.manage" },
];

/**
 * Permission minimum untuk sebuah path admin. `null` berarti cukup login.
 * Dipakai oleh layout server agar akses langsung via URL tetap ditolak.
 */
export function permissionForPath(pathname: string): AdminPermission | null {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  for (const rule of routePermissions) {
    if (rule.path === "/") {
      if (normalized === "/") return rule.permission;
      continue;
    }

    if (normalized === rule.path || normalized.startsWith(`${rule.path}/`)) {
      return rule.permission;
    }
  }

  return null;
}
