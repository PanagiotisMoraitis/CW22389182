// Cyber-Physical Systems Project: Backend Server
// Features: MQTT bridge, REST API, WebSocket push

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mqtt = require('mqtt');
const http = require('http');
const WebSocket = require('ws');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// In-memory storage (για την εργασία αρκεί)
let buses = {};      // { busId: { lat, lng, speed, lastUpdate } }
let alerts = [];     // [{ type, message, busId, timestamp }]

// MQTT configuration
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://test.mosquitto.org';
const MQTT_PORT = process.env.MQTT_PORT || 1883;

const mqttClient = mqtt.connect(`${MQTT_BROKER_URL}:${MQTT_PORT}`);

mqttClient.on('connect', () => {
  console.log('Connected to MQTT broker');

  // Topics από ESP32
  mqttClient.subscribe('bus/location');
  mqttClient.subscribe('bus/alerts');
  mqttClient.subscribe('bus/violations');
});

mqttClient.on('message', (topic, message) => {
  try {
    if (topic === 'bus/location') {
      const payload = JSON.parse(message.toString());
      const busId = payload.busId || 'BUS-1';

      buses[busId] = {
        lat: payload.lat,
        lng: payload.lng,
        speed: payload.speed,
        lastUpdate: new Date().toISOString()
      };

      broadcastWS({
        type: 'LOCATION_UPDATE',
        busId,
        data: buses[busId]
      });
    }

    if (topic === 'bus/alerts') {
      const text = message.toString();
      const alert = {
        type: 'ACCIDENT',
        message: text,
        busId: 'BUS-1',
        timestamp: new Date().toISOString()
      };
      alerts.push(alert);
      broadcastWS({ type: 'ALERT', data: alert });
    }

    if (topic === 'bus/violations') {
      const text = message.toString();
      const alert = {
        type: 'VIOLATION',
        message: text,
        busId: 'BUS-1',
        timestamp: new Date().toISOString()
      };
      alerts.push(alert);
      broadcastWS({ type: 'ALERT', data: alert });
    }
  } catch (err) {
    console.error('Error handling MQTT message:', err);
  }
});

// REST API

// Όλα τα λεωφορεία (για web app)
app.get('/api/buses', (req, res) => {
  const list = Object.keys(buses).map(id => ({
    id,
    ...buses[id]
  }));
  res.json(list);
});

// Alerts (για web & mobile)
app.get('/api/alerts', (req, res) => {
  res.json(alerts.slice(-50)); // τελευταία 50
});

// Τρέχουσα θέση συγκεκριμένου λεωφορείου (για mobile)
app.get('/api/buses/:id', (req, res) => {
  const id = req.params.id;
  if (!buses[id]) {
    return res.status(404).json({ error: 'Bus not found' });
  }
  res.json({ id, ...buses[id] });
});

// HTTP + WebSocket server
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let wsClients = [];

wss.on('connection', (ws) => {
  wsClients.push(ws);
  console.log('WebSocket client connected');

  ws.on('close', () => {
    wsClients = wsClients.filter(c => c !== ws);
  });
});

function broadcastWS(payload) {
  const data = JSON.stringify(payload);
  wsClients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });
}

server.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});