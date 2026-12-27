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
import { getTodayDoses, markDose, undoDose, type TodayDose } from "../db/doses";
import {
  deleteMedicine,
  getExpiryNotificationIds,
  getMedicines,
} from "../db/medicines";
import { getNotificationIds, getTimesForProfile } from "../db/schedules";
import { cancelReminders } from "../services/notifications";
import { type Medicine } from "../types";
import {
  formatTime12,
  getExpiryStatus,
  toHHmm,
  toISODate,
} from "../utils/medicine";

export default function Home() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [items, setItems] = useState<Medicine[]>([]);
  const [times, setTimes] = useState<Record<number, string[]>>({});
  const [doses, setDoses] = useState<TodayDose[]>([]);

  const today = toISODate(new Date());

  const load = useCallback(async () => {
    setItems(await getMedicines(db, 1));

    const rows = await getTimesForProfile(db, 1);
    const map: Record<number, string[]> = {};
    for (const r of rows) {
      (map[r.medicine_id] ??= []).push(r.time);
    }
    setTimes(map);

    setDoses(await getTodayDoses(db, 1, toISODate(new Date())));
  }, [db]);

  // Reload every time this screen comes back into view
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleMark = async (d: TodayDose, status: "taken" | "skipped") => {
    const res = await markDose(db, d.medicine_id, `${today}T${d.time}`, status);
    await load();
    if (status === "taken" && res?.low) {
      Alert.alert(
        "Running low",
        `${d.name}: only ${res.stock} left. Time to refill.`,
      );
    }
  };

  const handleUndo = async (d: TodayDose) => {
    await undoDose(db, d.medicine_id, `${today}T${d.time}`);
    await load();
  };

  const confirmDelete = (m: Medicine) => {
    Alert.alert("Delete medicine", `Delete ${m.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const ids = await getNotificationIds(db, m.id);
          await cancelReminders(ids);
          await cancelReminders(await getExpiryNotificationIds(db, m.id));
          await deleteMedicine(db, m.id);
          await load();
        },
      },
    ]);
  };

  const nowHHmm = toHHmm(new Date());

  const header = (
    <View>
      <Text style={styles.sectionTitle}>Today’s doses</Text>

      {doses.length === 0 ? (
        <Text style={styles.muted}>
          No doses yet. Add a reminder time to a medicine and it will show up
          here.
        </Text>
      ) : (
        doses.map((d) => {
          const overdue = !d.status && d.time < nowHHmm;
          return (
            <View
              key={`${d.schedule_id}`}
              style={[styles.doseCard, overdue && styles.doseOverdue]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.doseTime}>
                  {formatTime12(d.time)}
                  {overdue ? "  · overdue" : ""}
                </Text>
                <Text style={styles.doseName}>
                  {d.name} · {d.dose}
                </Text>
              </View>

              {d.status ? (
                <View style={styles.doneBox}>
                  <Text
                    style={[
                      styles.doneText,
                      d.status === "taken"
                        ? styles.takenColor
                        : styles.skippedColor,
                    ]}
                  >
                    {d.status === "taken" ? "✓ Taken" : "Skipped"}
                  </Text>
                  <Pressable onPress={() => handleUndo(d)}>
                    <Text style={styles.undo}>Undo</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.btnCol}>
                  <Pressable
                    style={styles.takenBtn}
                    onPress={() => handleMark(d, "taken")}
                  >
                    <Text style={styles.takenBtnText}>Taken</Text>
                  </Pressable>
                  <Pressable
                    style={styles.skipBtn}
                    onPress={() => handleMark(d, "skipped")}
                  >
                    <Text style={styles.skipBtnText}>Skip</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })
      )}

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
        All medicines
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No medicines yet.{"\n"}Tap “+ Add” to create one.
          </Text>
        }
        ListFooterComponent={
          <Text style={styles.disclaimer}>
            This app is a reminder tool and not medical advice. Always follow
            your doctor’s instructions.
          </Text>
        }
        renderItem={({ item }) => {
          const { status, days } = getExpiryStatus(item.expiry_date);
          const lowStock = item.stock <= item.low_stock_threshold;
          const itemTimes = times[item.id] ?? [];

          return (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.dose}>{item.dose}</Text>

              {itemTimes.length > 0 && (
                <Text style={styles.times}>
                  ⏰ {itemTimes.map(formatTime12).join("  ·  ")}
                </Text>
              )}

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

              <View style={styles.actionRow}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/edit",
                      params: { id: String(item.id) },
                    })
                  }
                >
                  <Text style={styles.edit}>Edit / Refill</Text>
                </Pressable>
                <Pressable onPress={() => confirmDelete(item)}>
                  <Text style={styles.delete}>Delete</Text>
                </Pressable>
              </View>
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111",
    marginBottom: 10,
  },
  muted: { fontSize: 16, color: "#666", marginBottom: 8 },
  empty: { textAlign: "center", marginTop: 40, fontSize: 18, color: "#666" },
  disclaimer: {
    textAlign: "center",
    color: "#777",
    fontSize: 14,
    marginTop: 16,
    marginBottom: 8,
  },

  doseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
  },
  doseOverdue: { borderLeftWidth: 5, borderLeftColor: "#e67e22" },
  doseTime: { fontSize: 18, fontWeight: "800", color: "#1f4fb8" },
  doseName: { fontSize: 17, color: "#222", marginTop: 2 },
  btnCol: { gap: 8 },
  takenBtn: {
    backgroundColor: "#1e9e4a",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  takenBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  skipBtn: {
    backgroundColor: "#eceff4",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  skipBtnText: { color: "#444", fontSize: 15, fontWeight: "600" },
  doneBox: { alignItems: "flex-end" },
  doneText: { fontSize: 17, fontWeight: "800" },
  takenColor: { color: "#1b6b34" },
  skippedColor: { color: "#7a7a7a" },
  undo: {
    color: "#2f6fed",
    fontSize: 16,
    marginTop: 6,
    paddingVertical: 6,
    fontWeight: "600",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  name: { fontSize: 22, fontWeight: "700", color: "#111" },
  dose: { fontSize: 18, color: "#444", marginTop: 2 },
  times: { fontSize: 17, color: "#1f4fb8", marginTop: 8, fontWeight: "600" },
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
  actionRow: { flexDirection: "row", gap: 24 },
  edit: {
    color: "#2f6fed",
    fontSize: 16,
    marginTop: 12,
    paddingVertical: 8,
    fontWeight: "600",
  },
  delete: {
    color: "#c0392b",
    fontSize: 16,
    marginTop: 12,
    paddingVertical: 8,
    fontWeight: "600",
  },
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
