const FALLBACK_PATH = "/";

/**
 * Hanya izinkan path internal agar parameter `next` tidak menjadi open redirect.
 */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) {
    return null;
  }
  return value;
}

export function redirectTarget(value: unknown): string {
  return safeRedirectPath(value) ?? FALLBACK_PATH;
}
