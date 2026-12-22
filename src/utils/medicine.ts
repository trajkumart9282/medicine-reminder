export type ExpiryStatus = "expired" | "soon" | "ok" | "none";

// Converts a Date to 'YYYY-MM-DD' using the phone's local time
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Parses 'YYYY-MM-DD' as a local date
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getExpiryStatus(expiry: string | null): {
  status: ExpiryStatus;
  days: number | null;
} {
  if (!expiry) return { status: "none", days: null };

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round(
    (parseISODate(expiry).getTime() - today.getTime()) / 86400000,
  );

  if (days < 0) return { status: "expired", days };
  if (days <= 30) return { status: "soon", days };
  return { status: "ok", days };
}

// Date -> 'HH:mm' (24-hour, for storing)
export function toHHmm(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

// 'HH:mm' -> '8:05 PM' (for showing)
export function formatTime12(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}
