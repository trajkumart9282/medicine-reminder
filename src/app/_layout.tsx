import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { migrateDb } from "../db/schema";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="medicines.db" onInit={migrateDb}>
      <Stack />
    </SQLiteProvider>
  );
}
