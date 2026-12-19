import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { deleteMedicine, getMedicines } from "../db/medicines";
import { type Medicine } from "../types";
import { getExpiryStatus } from "../utils/medicine";

export default function Home() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [items, setItems] = useState<Medicine[]>([]);

  const load = useCallback(async () => {
    setItems(await getMedicines(db, 1));
  }, [db]);

  // Reload every time this screen comes back into view
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmDelete = (m: Medicine) => {
    Alert.alert("Delete medicine", `Delete ${m.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteMedicine(db, m.id);
          await load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No medicines yet.{"\n"}Tap “+ Add” to create one.
          </Text>
        }
        renderItem={({ item }) => {
          const { status, days } = getExpiryStatus(item.expiry_date);
          const lowStock = item.stock <= item.low_stock_threshold;

          return (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.dose}>{item.dose}</Text>

              <View style={styles.badgeRow}>
                <Text
                  style={[styles.badge, lowStock ? styles.bad : styles.good]}
                >
                  Stock: {item.stock}
                  {lowStock ? " (low)" : ""}
                </Text>

                {status === "expired" && (
                  <Text style={[styles.badge, styles.bad]}>Expired</Text>
                )}
                {status === "soon" && (
                  <Text style={[styles.badge, styles.warn]}>
                    Expires in {days} day{days === 1 ? "" : "s"}
                  </Text>
                )}
                {status === "ok" && (
                  <Text style={[styles.badge, styles.good]}>
                    Exp: {item.expiry_date}
                  </Text>
                )}
              </View>

              <Pressable onPress={() => confirmDelete(item)}>
                <Text style={styles.delete}>Delete</Text>
              </Pressable>
            </View>
          );
        }}
      />

      <Pressable style={styles.fab} onPress={() => router.push("/add")}>
        <Text style={styles.fabText}>+ Add</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f6fa", padding: 16 },
  empty: { textAlign: "center", marginTop: 80, fontSize: 18, color: "#666" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  name: { fontSize: 22, fontWeight: "700", color: "#111" },
  dose: { fontSize: 18, color: "#444", marginTop: 2 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  badge: {
    fontSize: 15,
    fontWeight: "600",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  good: { backgroundColor: "#e3f6e8", color: "#1b6b34" },
  warn: { backgroundColor: "#fff1d6", color: "#8a5a00" },
  bad: { backgroundColor: "#fde2e2", color: "#a12626" },
  delete: { color: "#c0392b", fontSize: 16, marginTop: 12, fontWeight: "600" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    backgroundColor: "#2f6fed",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 30,
    elevation: 4,
  },
  fabText: { color: "#fff", fontSize: 18, fontWeight: "700" },
});
