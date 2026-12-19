import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
} from "react-native";
import { addMedicine } from "../db/medicines";
import { parseISODate, toISODate } from "../utils/medicine";

export default function AddMedicine() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [stock, setStock] = useState("");
  const [threshold, setThreshold] = useState("5");
  const [expiry, setExpiry] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [showPicker, setShowPicker] = useState(false);

  const save = async () => {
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

    await addMedicine(db, {
      profile_id: 1,
      name: name.trim(),
      dose: dose.trim(),
      stock: stockNum,
      low_stock_threshold: thresholdNum,
      expiry_date: expiry,
      notes: notes.trim() || null,
    });

    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>Medicine name *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Paracetamol"
        />

        <Text style={styles.label}>Dose *</Text>
        <TextInput
          style={styles.input}
          value={dose}
          onChangeText={setDose}
          placeholder="e.g. 1 tablet, 500 mg"
        />

        <Text style={styles.label}>Tablets in stock</Text>
        <TextInput
          style={styles.input}
          value={stock}
          onChangeText={setStock}
          keyboardType="number-pad"
          placeholder="e.g. 30"
        />

        <Text style={styles.label}>Warn me when stock is at or below</Text>
        <TextInput
          style={styles.input}
          value={threshold}
          onChangeText={setThreshold}
          keyboardType="number-pad"
        />

        <Text style={styles.label}>Expiry date</Text>
        <Pressable style={styles.input} onPress={() => setShowPicker(true)}>
          <Text style={{ fontSize: 18, color: expiry ? "#111" : "#888" }}>
            {expiry ?? "Tap to choose a date"}
          </Text>
        </Pressable>
        {expiry && (
          <Pressable onPress={() => setExpiry(null)}>
            <Text style={styles.clear}>Clear date</Text>
          </Pressable>
        )}

        {showPicker && (
          <DateTimePicker
            value={expiry ? parseISODate(expiry) : new Date()}
            mode="date"
            onChange={(event, date) => {
              setShowPicker(false);
              if (event.type === "set" && date) setExpiry(toISODate(date));
            }}
          />
        )}

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: "top" }]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="e.g. take after food"
        />

        <Pressable style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveText}>Save medicine</Text>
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
  clear: { color: "#c0392b", marginTop: 6, fontSize: 15 },
  saveBtn: {
    backgroundColor: "#2f6fed",
    padding: 16,
    borderRadius: 12,
    marginTop: 28,
    alignItems: "center",
  },
  saveText: { color: "#fff", fontSize: 18, fontWeight: "700" },
});
