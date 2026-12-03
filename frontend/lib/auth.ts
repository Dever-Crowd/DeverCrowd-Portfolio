export const STORAGE_TOKEN_KEY = "admin_token";
export const ADMIN_SESSION_CHECK_EVENT = "admin:session-check";

export function getAdminCookie(key: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}

export function setAdminCookie(key: string , value: string | null): void {
  if (typeof window === "undefined") return;
  if (value) localStorage.setItem(key, value);
  else localStorage.removeItem(key);
}

export function clearAdminCookie(key: string): void {
  setAdminCookie(key, null);
}

export function clearAdminSession(): void {
  clearAdminCookie(STORAGE_TOKEN_KEY);
  clearAdminCookie("username");
}

export function getCurrentAdminId(): string | null {
  const token = getAdminCookie(STORAGE_TOKEN_KEY);
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { id?: unknown };
    return payload?.id ? String(payload.id) : null;
  } catch {
    return null;
  }
}

export function notifyAdminSessionCheck(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ADMIN_SESSION_CHECK_EVENT));
}