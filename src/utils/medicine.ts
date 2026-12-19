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
