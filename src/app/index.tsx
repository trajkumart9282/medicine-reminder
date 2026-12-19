import { useCallback, useEffect, useState } from 'react';
import { Button, FlatList, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { addMedicine, getMedicines, deleteMedicine } from '../db/medicines';
import { type Medicine } from '../types';

export default function Home() {
  const db = useSQLiteContext();
  const [items, setItems] = useState<Medicine[]>([]);

  const load = useCallback(async () => {
    setItems(await getMedicines(db, 1));
  }, [db]);

  useEffect(() => {
    load();
  }, [load]);

  const addTest = async () => {
    await addMedicine(db, {
      profile_id: 1,
      name: 'Paracetamol',
      dose: '500 mg',
      stock: 10,
      low_stock_threshold: 3,
      expiry_date: '2027-08-31',
      notes: null,
    });
    await load();
  };

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 64 }}>
      <Button title="Add test medicine" onPress={addTest} />
      <Button title="Reload list" onPress={load} />
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        renderItem={({ item }) => (
          <Text
            style={{ fontSize: 18, marginTop: 12 }}
            onPress={async () => {
              await deleteMedicine(db, item.id);
              await load();
            }}
          >
            {item.name} · {item.dose} · stock {item.stock} (tap to delete)
          </Text>
        )}
      />
    </View>
  );
}