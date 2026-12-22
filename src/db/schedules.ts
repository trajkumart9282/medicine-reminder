import { type SQLiteDatabase } from "expo-sqlite";

export async function addSchedule(
  db: SQLiteDatabase,
  medicineId: number,
  time: string,
  notificationId: string | null,
) {
  await db.runAsync(
    "INSERT INTO schedules (medicine_id, time, notification_id) VALUES (?, ?, ?)",
    medicineId,
    time,
    notificationId,
  );
}

export async function getNotificationIds(
  db: SQLiteDatabase,
  medicineId: number,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ notification_id: string | null }>(
    "SELECT notification_id FROM schedules WHERE medicine_id = ?",
    medicineId,
  );
  return rows.map((r) => r.notification_id).filter((x): x is string => !!x);
}

export async function getTimesForProfile(
  db: SQLiteDatabase,
  profileId: number,
) {
  return db.getAllAsync<{ medicine_id: number; time: string }>(
    `SELECT s.medicine_id, s.time
       FROM schedules s
       JOIN medicines m ON m.id = s.medicine_id
      WHERE m.profile_id = ?
      ORDER BY s.time`,
    profileId,
  );
}

export async function getTimesForMedicine(
  db: SQLiteDatabase,
  medicineId: number,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ time: string }>(
    "SELECT time FROM schedules WHERE medicine_id = ? ORDER BY time",
    medicineId,
  );
  return rows.map((r) => r.time);
}

export async function deleteSchedulesForMedicine(
  db: SQLiteDatabase,
  medicineId: number,
) {
  await db.runAsync("DELETE FROM schedules WHERE medicine_id = ?", medicineId);
}
