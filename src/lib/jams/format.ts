const numberFormat = new Intl.NumberFormat("id-ID");

export function rupiah(value: number) {
  return `Rp ${numberFormat.format(Math.round(value))}`;
}

export function rupiahCompact(value: number) {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    const formatted = millions.toLocaleString("id-ID", {
      maximumFractionDigits: millions >= 10 ? 0 : 1,
    });
    return `Rp ${formatted} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${numberFormat.format(Math.round(value / 1_000))} rb`;
  }
  return `Rp ${numberFormat.format(value)}`;
}

export function timeLabel(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
    hour12: false,
  })
    .format(new Date(value))
    .replace(".", ":");
}

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function jakartaDateKey(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(typeof value === "string" ? new Date(value) : value);
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function dateTimeLabel(value: string) {
  return `${dateLabel(value)} · ${timeLabel(value)}`;
}

export function dayLabel(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

/**
 * Tanggal acuan demo. Nilai tetap agar render server dan client konsisten
 * (menghindari `new Date()` saat prerender). Ganti dengan tanggal request
 * ketika data sudah terhubung ke API.
 */
export const DEMO_TODAY = "2026-11-29";

export function isToday(value: string, today = DEMO_TODAY) {
  return jakartaDateKey(value) === today;
}

export function relativeDay(value: string, today = DEMO_TODAY) {
  return isToday(value, today) ? "Hari ini" : shortDate(value);
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function percent(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function kg(value: number) {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`;
}

export function temp(value: number) {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}°C`;
}
