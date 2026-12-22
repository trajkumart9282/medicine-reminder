import { type SQLiteDatabase } from "expo-sqlite";

export type TodayDose = {
  schedule_id: number;
  time: string;
  medicine_id: number;
  name: string;
  dose: string;
  stock: number;
  low_stock_threshold: number;
  status: "taken" | "skipped" | null;
};

// All of today's scheduled doses, with their status if already logged
export async function getTodayDoses(
  db: SQLiteDatabase,
  profileId: number,
  today: string, // 'YYYY-MM-DD'
) {
  return db.getAllAsync<TodayDose>(
    `SELECT s.id AS schedule_id, s.time, m.id AS medicine_id, m.name, m.dose,
            m.stock, m.low_stock_threshold, d.status
       FROM schedules s
       JOIN medicines m ON m.id = s.medicine_id
       LEFT JOIN dose_logs d
         ON d.medicine_id = m.id AND d.scheduled_at = ? || 'T' || s.time
      WHERE m.profile_id = ?
      ORDER BY s.time`,
    today,
    profileId,
  );
}

// Logs a dose. If taken, stock goes down by 1. Returns the new stock info.
export async function markDose(
  db: SQLiteDatabase,
  medicineId: number,
  scheduledAt: string, // 'YYYY-MM-DDTHH:mm'
  status: "taken" | "skipped",
): Promise<{ stock: number; low: boolean } | null> {
  let result: { stock: number; low: boolean } | null = null;

  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync(
      "SELECT id FROM dose_logs WHERE medicine_id = ? AND scheduled_at = ?",
      medicineId,
      scheduledAt,
    );
    if (existing) return; // already logged, ignore double taps

    await db.runAsync(
      "INSERT INTO dose_logs (medicine_id, scheduled_at, status) VALUES (?, ?, ?)",
      medicineId,
      scheduledAt,
      status,
    );

    if (status === "taken") {
      await db.runAsync(
        "UPDATE medicines SET stock = MAX(stock - 1, 0) WHERE id = ?",
        medicineId,
      );
    }

    const m = await db.getFirstAsync<{
      stock: number;
      low_stock_threshold: number;
    }>(
      "SELECT stock, low_stock_threshold FROM medicines WHERE id = ?",
      medicineId,
    );
    if (m) result = { stock: m.stock, low: m.stock <= m.low_stock_threshold };
  });

  return result;
}

// Removes a log entry. If it was "taken", the tablet is added back.
export async function undoDose(
  db: SQLiteDatabase,
  medicineId: number,
  scheduledAt: string,
) {
  await db.withTransactionAsync(async () => {
    const log = await db.getFirstAsync<{ id: number; status: string }>(
      "SELECT id, status FROM dose_logs WHERE medicine_id = ? AND scheduled_at = ?",
      medicineId,
      scheduledAt,
    );
    if (!log) return;

    await db.runAsync("DELETE FROM dose_logs WHERE id = ?", log.id);
    if (log.status === "taken") {
      await db.runAsync(
        "UPDATE medicines SET stock = stock + 1 WHERE id = ?",
        medicineId,
      );
    }
  });
}
