import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { migrateDb } from "../db/schema";
import "../services/notifications";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="medicines.db" onInit={migrateDb}>
      <Stack>
        <Stack.Screen name="index" options={{ title: "My Medicines" }} />
        <Stack.Screen name="add" options={{ title: "Add Medicine" }} />
        <Stack.Screen name="edit" options={{ title: "Edit Medicine" }} />
      </Stack>
    </SQLiteProvider>
  );
}
