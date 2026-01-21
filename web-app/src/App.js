import React, { useEffect, useState } from 'react';
import BusTable from './components/BusTable';

const BACKEND_URL = 'http://localhost:4000';

function App() {
  const [buses, setBuses] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/buses`)
      .then(res => res.json())
      .then(setBuses)
      .catch(console.error);

    fetch(`${BACKEND_URL}/api/alerts`)
      .then(res => res.json())
      .then(setAlerts)
      .catch(console.error);

    const ws = new WebSocket('ws://localhost:4000');

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'LOCATION_UPDATE') {
        setBuses(prev => {
          const others = prev.filter(b => b.id !== msg.busId);
          return [...others, { id: msg.busId, ...msg.data }];
        });
      }
      if (msg.type === 'ALERT') {
        setAlerts(prev => [...prev, msg.data]);
      }
    };

    return () => ws.close();
  }, []);

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>School Bus Monitoring - Admin Panel</h1>
      <h2>Fleet Status</h2>
      <BusTable buses={buses} />

      <h2>Recent Alerts</h2>
      <ul>
        {alerts.slice().reverse().map((a, idx) => (
          <li key={idx}>
            <strong>{a.type}</strong> - {a.message} ({a.busId}) [{a.timestamp}]
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;