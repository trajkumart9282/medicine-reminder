import { type SQLiteDatabase } from "expo-sqlite";
import { type Medicine } from "../types";

export type NewMedicine = Omit<Medicine, "id">;

export async function addMedicine(db: SQLiteDatabase, m: NewMedicine) {
  const result = await db.runAsync(
    `INSERT INTO medicines
      (profile_id, name, dose, stock, low_stock_threshold, expiry_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    m.profile_id,
    m.name,
    m.dose,
    m.stock,
    m.low_stock_threshold,
    m.expiry_date,
    m.notes,
  );
  return result.lastInsertRowId;
}

export async function getMedicines(db: SQLiteDatabase, profileId: number) {
  return db.getAllAsync<Medicine>(
    "SELECT * FROM medicines WHERE profile_id = ? ORDER BY name",
    profileId,
  );
}

export async function deleteMedicine(db: SQLiteDatabase, id: number) {
  await db.runAsync("DELETE FROM medicines WHERE id = ?", id);
}

export async function getMedicine(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Medicine>("SELECT * FROM medicines WHERE id = ?", id);
}

export async function updateMedicine(
  db: SQLiteDatabase,
  id: number,
  m: Omit<NewMedicine, "profile_id">,
) {
  await db.runAsync(
    `UPDATE medicines
        SET name = ?, dose = ?, stock = ?, low_stock_threshold = ?,
            expiry_date = ?, notes = ?
      WHERE id = ?`,
    m.name,
    m.dose,
    m.stock,
    m.low_stock_threshold,
    m.expiry_date,
    m.notes,
    id,
  );
}

export async function setExpiryNotificationIds(
  db: SQLiteDatabase,
  id: number,
  ids: string[],
) {
  await db.runAsync(
    "UPDATE medicines SET expiry_notification_ids = ? WHERE id = ?",
    ids.length > 0 ? ids.join(",") : null,
    id,
  );
}

export async function getExpiryNotificationIds(
  db: SQLiteDatabase,
  id: number,
): Promise<string[]> {
  const row = await db.getFirstAsync<{ expiry_notification_ids: string | null }>(
    "SELECT expiry_notification_ids FROM medicines WHERE id = ?",
    id,
  );
  return row?.expiry_notification_ids ? row.expiry_notification_ids.split(",") : [];
}
