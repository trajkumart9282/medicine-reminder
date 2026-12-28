import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import {
  getExpiryNotificationIds,
  getMedicine,
  setExpiryNotificationIds,
  updateMedicine,
} from "../db/medicines";
import {
  addSchedule,
  deleteSchedulesForMedicine,
  getNotificationIds,
  getTimesForMedicine,
} from "../db/schedules";
import {
  cancelReminders,
  scheduleDoseReminder,
  scheduleExpiryReminders,
  setupNotifications,
} from "../services/notifications";
import { scanExpiryFromCamera } from "../services/scanner";
import {
  formatTime12,
  parseISODate,
  toHHmm,
  toISODate,
} from "../utils/medicine";

export default function EditMedicine() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const medId = Number(id);

  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [stock, setStock] = useState("0");
  const [threshold, setThreshold] = useState("5");
  const [expiry, setExpiry] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [times, setTimes] = useState<string[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const m = await getMedicine(db, medId);
      if (!m) {
        router.back();
        return;
      }
      setName(m.name);
      setDose(m.dose);
      setStock(String(m.stock));
      setThreshold(String(m.low_stock_threshold));
      setExpiry(m.expiry_date);
      setNotes(m.notes ?? "");
      setTimes(await getTimesForMedicine(db, medId));
      setLoaded(true);
    })();
  }, [db, medId, router]);

  const refill = (amount: number) => {
    const current = parseInt(stock || "0", 10);
    setStock(String((isNaN(current) ? 0 : current) + amount));
  };

  const scanExpiry = async () => {
    try {
      setScanning(true);
      const res = await scanExpiryFromCamera();
      if (!res) return;

      const found = res.date;
      if (found) {
        Alert.alert(
          "Expiry date found",
          `Detected: ${found}\n\nUse this date?`,
          [
            { text: "No", style: "cancel" },
            { text: "Use it", onPress: () => setExpiry(found) },
          ],
        );
      } else {
        Alert.alert(
          "No date found",
          "Try again with the EXP line close, flat, and well lit, or pick the date by hand.",
        );
      }
    } catch (e: any) {
      if (e?.message === "CAMERA_DENIED") {
        Alert.alert(
          "Camera is off",
          "Allow camera access in your phone settings to scan.",
        );
      } else {
        Alert.alert(
          "Scanner not available",
          "The scanner could not start on this device. Please pick the date by hand.",
        );
      }
    } finally {
      setScanning(false);
    }
  };

  const doSave = async () => {
    if (!name.trim() || !dose.trim()) {
      Alert.alert("Missing info", "Please enter the medicine name and dose.");
      return;
    }
    const stockNum = parseInt(stock || "0", 10);
    const thresholdNum = parseInt(threshold || "0", 10);
    if (
      isNaN(stockNum) ||
      stockNum < 0 ||
      isNaN(thresholdNum) ||
      thresholdNum < 0
    ) {
      Alert.alert("Invalid number", "Stock and alert level must be 0 or more.");
      return;
    }

    // 1. Cancel every old reminder for this medicine
    const oldIds = [
      ...(await getNotificationIds(db, medId)),
      ...(await getExpiryNotificationIds(db, medId)),
    ];
    await cancelReminders(oldIds);
    await deleteSchedulesForMedicine(db, medId);

    // 2. Save the changes
    await updateMedicine(db, medId, {
      name: name.trim(),
      dose: dose.trim(),
      stock: stockNum,
      low_stock_threshold: thresholdNum,
      expiry_date: expiry,
      notes: notes.trim() || null,
    });

    // 3. Schedule the new reminders
    const allowed =
      times.length > 0 || expiry ? await setupNotifications() : false;

    for (const t of times) {
      const nid = allowed
        ? await scheduleDoseReminder(name.trim(), dose.trim(), t)
        : null;
      await addSchedule(db, medId, t, nid);
    }

    const expiryIds =
      allowed && expiry
        ? await scheduleExpiryReminders(name.trim(), expiry)
        : [];
    await setExpiryNotificationIds(db, medId, expiryIds);

    router.back();
  };

  // Locks the button while saving and shows a message if anything fails
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await doSave();
    } catch {
      Alert.alert(
        "Something went wrong",
        "Your changes could not be saved. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ fontSize: 18, color: "#666" }}>Loading…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>Medicine name *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        <Text style={styles.label}>Dose *</Text>
        <TextInput style={styles.input} value={dose} onChangeText={setDose} />

        <Text style={styles.label}>Tablets in stock</Text>
        <TextInput
          style={styles.input}
          value={stock}
          onChangeText={setStock}
          keyboardType="number-pad"
        />
        <View style={styles.refillRow}>
          {[10, 30, 60].map((n) => (
            <Pressable
              key={n}
              style={styles.refillBtn}
              onPress={() => refill(n)}
            >
              <Text style={styles.refillText}>+{n}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Warn me when stock is at or below</Text>
        <TextInput
          style={styles.input}
          value={threshold}
          onChangeText={setThreshold}
          keyboardType="number-pad"
        />

        <Text style={styles.label}>Expiry date</Text>
        <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={{ fontSize: 18, color: expiry ? "#111" : "#888" }}>
            {expiry ?? "Tap to choose a date"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.scanBtn}
          onPress={scanExpiry}
          disabled={scanning}
        >
          <Text style={styles.scanText}>
            {scanning ? "Reading…" : "📷 Scan expiry date"}
          </Text>
        </Pressable>

        {expiry && (
          <Pressable onPress={() => setExpiry(null)}>
            <Text style={styles.clear}>Clear date</Text>
          </Pressable>
        )}
        {showDatePicker && (
          <DateTimePicker
            value={expiry ? parseISODate(expiry) : new Date()}
            mode="date"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (event.type === "set" && date) setExpiry(toISODate(date));
            }}
          />
        )}

        <Text style={styles.label}>Reminder times (every day)</Text>
        <View style={styles.timeRow}>
          {times.map((t) => (
            <Pressable
              key={t}
              style={styles.timeChip}
              onPress={() => setTimes(times.filter((x) => x !== t))}
            >
              <Text style={styles.timeChipText}>{formatTime12(t)} ✕</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          style={styles.addTimeBtn}
          onPress={() => setShowTimePicker(true)}
        >
          <Text style={styles.addTimeText}>+ Add reminder time</Text>
        </Pressable>
        {showTimePicker && (
          <DateTimePicker
            value={new Date()}
            mode="time"
            onChange={(event, date) => {
              setShowTimePicker(false);
              if (event.type === "set" && date) {
                const t = toHHmm(date);
                if (!times.includes(t)) setTimes([...times, t].sort());
              }
            }}
          />
        )}

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: "top" }]}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Pressable
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={save}
          disabled={saving}
        >
          <Text style={styles.saveText}>
            {saving ? "Saving…" : "Save changes"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 60 },
  label: { fontSize: 16, fontWeight: "600", marginTop: 16, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 14,
    fontSize: 18,
    backgroundColor: "#fff",
  },
  scanBtn: {
    borderWidth: 1,
    borderColor: "#1e9e4a",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 10,
  },
  scanText: { color: "#1e9e4a", fontSize: 17, fontWeight: "600" },
  refillRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  refillBtn: {
    backgroundColor: "#e3f6e8",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 10,
  },
  refillText: { color: "#1b6b34", fontSize: 17, fontWeight: "700" },
  clear: {
    color: "#c0392b",
    marginTop: 6,
    paddingVertical: 8,
    fontSize: 16,
  },
  timeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  timeChip: {
    backgroundColor: "#e8f0ff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  timeChipText: { fontSize: 17, color: "#1f4fb8", fontWeight: "600" },
  addTimeBtn: {
    borderWidth: 1,
    borderColor: "#2f6fed",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
  addTimeText: { color: "#2f6fed", fontSize: 17, fontWeight: "600" },
  saveBtn: {
    backgroundColor: "#2f6fed",
    padding: 16,
    borderRadius: 12,
    marginTop: 28,
    alignItems: "center",
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: "#fff", fontSize: 18, fontWeight: "700" },
});
