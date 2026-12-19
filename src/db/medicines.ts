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
