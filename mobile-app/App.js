// Simple parent app: shows one bus status + alerts

import React, { useEffect, useState } from 'react';
import { SafeAreaView, Text, View, FlatList, StyleSheet } from 'react-native';

const BACKEND_URL = 'http://YOUR_BACKEND_IP:4000'; // π.χ. http://192.168.1.10:4000
const BUS_ID = 'BUS-1';

export default function App() {
  const [bus, setBus] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/buses/${BUS_ID}`)
      .then(res => res.json())
      .then(setBus)
      .catch(console.error);

    fetch(`${BACKEND_URL}/api/alerts`)
      .then(res => res.json())
      .then(setAlerts)
      .catch(console.error);

    const ws = new WebSocket('ws://YOUR_BACKEND_IP:4000');

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'LOCATION_UPDATE' && msg.busId === BUS_ID) {
        setBus({ id: msg.busId, ...msg.data });
      }
      if (msg.type === 'ALERT' && msg.data.busId === BUS_ID) {
        setAlerts(prev => [...prev, msg.data]);
      }
    };

    return () => ws.close();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>School Bus Monitoring - Parent App</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Bus Status ({BUS_ID})</Text>
        {bus ? (
          <>
            <Text>Latitude: {bus.lat}</Text>
            <Text>Longitude: {bus.lng}</Text>
            <Text>Speed: {bus.speed} km/h</Text>
            <Text>Last Update: {bus.lastUpdate}</Text>
          </>
        ) : (
          <Text>No data yet.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recent Alerts</Text>
        <FlatList
          data={alerts.slice().reverse()}
          keyExtractor={(_, idx) => idx.toString()}
          renderItem={({ item }) => (
            <View style={styles.alertItem}>
              <Text style={styles.alertType}>{item.type}</Text>
              <Text>{item.message}</Text>
              <Text style={styles.alertTime}>{item.timestamp}</Text>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f5f5f5' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  card: { backgroundColor: '#fff', padding: 12, marginBottom: 16, borderRadius: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  alertItem: { marginBottom: 8, borderBottomWidth: 0.5, borderBottomColor: '#ccc', paddingBottom: 4 },
  alertType: { fontWeight: 'bold' },
  alertTime: { fontSize: 10, color: '#666' }
});