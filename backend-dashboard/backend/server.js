require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const crypto = require('crypto');
const { Server } = require('socket.io');
const mqtt = require('mqtt');
const { valid } = require('./check.cjs');
const db = require('./db');

// 1. Đọc cấu hình từ file .env
const PORT = Number(process.env.PORT || 3001);
const DEVICE_ID = process.env.DEVICE_ID || 'ESP32_01';
const DATA_SOURCE = process.env.DATA_SOURCE || 'mock'; // 'mock' hoặc 'live'
const IS_MOCK = DATA_SOURCE === 'mock';

const TOPIC_STATE = `smartHome/${DEVICE_ID}/state`;
const TOPIC_STATUS = `smartHome/${DEVICE_ID}/status`;
const TOPIC_CONTROL = `smartHome/${DEVICE_ID}/control`;
const ALLOWED_COMMANDS = ['AUTO', 'MANUAL', 'LED_ON', 'LED_OFF', 'FAN_ON', 'FAN_OFF'];

// 2. Khởi tạo Express + HTTP Server + Socket.IO
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// 3. Biến lưu trạng thái hiện tại trong RAM
let currentState = null;
let receivedAt = null;
let lastValidMs = 0;
let lastSavedMs = 0;
let brokerConnected = false;
let availability = 'waiting'; // waiting | online | offline | stale | broker_disconnected
let pendingCommand = null;    // Lệnh đang chờ ESP32 xác nhận
let mqttClient = null;

function emitAvailability() {
  io.emit('device:availability', { brokerConnected, availability, isMock: IS_MOCK });
}

function clearPendingCommand(result, message) {
  if (!pendingCommand) return;
  clearTimeout(pendingCommand.timer);
  const { requestId, command } = pendingCommand;
  pendingCommand = null;
  db.updateCommandResult(requestId, result);
  io.emit('command:result', { requestId, command, result, message });
}

// 4. Hàm trung tâm xử lý mọi bản tin state đi vào (dù là Mock hay MQTT thật)
function handleIncomingState(payload) {
console.log('[STATE RAW]', payload.airSensorMode, payload.airStatus, payload.airAlert);
  // Kiểm tra đúng 15 trường V4 bằng hàm valid() trong check.cjs
  if (!valid(payload)) {
    console.warn('[STATE INVALID] Bỏ qua bản tin sai định dạng:', payload);
    return;
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const prevState = currentState;

  currentState = payload;
  receivedAt = nowIso;
  lastValidMs = nowMs;

  if (availability !== 'online') {
    availability = 'online';
    db.logEvent(DEVICE_ID, 'availability', 'online', nowIso);
    emitAvailability();
  }

  // Ghi vào bảng events nếu có thay đổi
if (prevState) {
  ['mode', 'led', 'fan', 'airStatus'].forEach((k) => {
    if (prevState[k] !== payload[k]) {
      db.logEvent(DEVICE_ID, k, `${prevState[k]} -> ${payload[k]}`, nowIso);

      // Nếu mode đổi từ nút nhấn vật lý (không có lệnh pending từ web) thì vẫn báo lên UI
      if (k === 'mode' && !pendingCommand) {
        io.emit('command:result', {
          requestId: crypto.randomUUID(),
          command: payload.mode,
          result: 'CONFIRMED',
          message: 'Đã xác nhận từ thiết bị'
        });
      }
    }
  });
}
  

  // Lưu 1 mẫu vào SQLite mỗi 30 giây
  if (nowMs - lastSavedMs >= 30000) {
    lastSavedMs = nowMs;
    db.saveReading(payload, nowIso);
  }

  // So khớp để xác nhận lệnh đang chờ (nếu có)
  if (pendingCommand) {
    const cmd = pendingCommand.command;
    const isDeviceCmd = ['LED_ON', 'LED_OFF', 'FAN_ON', 'FAN_OFF'].includes(cmd);

    if (isDeviceCmd && payload.mode === 'AUTO') {
      clearPendingCommand('CANCELLED', 'Thiết bị đã chuyển về AUTO');
    } else if (nowIso > pendingCommand.prevReceivedAt) {
      const matched =
        (cmd === 'AUTO' && payload.mode === 'AUTO') ||
        (cmd === 'MANUAL' && payload.mode === 'MANUAL') ||
        (cmd === 'LED_ON' && payload.led === true) ||
        (cmd === 'LED_OFF' && payload.led === false) ||
        (cmd === 'FAN_ON' && payload.fan === true) ||
        (cmd === 'FAN_OFF' && payload.fan === false);

      if (matched) {
        clearPendingCommand('CONFIRMED', 'Đã xác nhận từ thiết bị');
      }
    }
  }

  // Đẩy dữ liệu thời gian thực lên mọi tab React đang mở
  io.emit('device:state', { state: currentState, receivedAt, isMock: IS_MOCK });
}

// 5. Bộ đếm kiểm tra dữ liệu cũ mỗi 1 giây (>8 giây không có state mới -> stale)
setInterval(() => {
  if (availability === 'online' && Date.now() - lastValidMs > 8000) {
    availability = 'stale';
    db.logEvent(DEVICE_ID, 'availability', 'stale');
    clearPendingCommand('CANCELLED', 'Mất dữ liệu mới (>8s)');
    emitAvailability();
  }
}, 1000);

// 6. Chế độ MOCK (chạy khi chưa có ESP32) hoặc LIVE (kết nối MQTT thật)
if (IS_MOCK) {
  const samples = require('./samples.json').filter((s) => s.accept);
  let mockIdx = 0;
  let mockState = { ...samples[0].payload };
  brokerConnected = true;
  availability = 'online';

  console.log('[MOCK] Đang chạy bằng dữ liệu mẫu từ samples.json');
  handleIncomingState({ ...mockState });

  setInterval(() => {
    mockState.uptime += 2;
    if (Math.random() < 0.15) {
      const s = samples[mockIdx++ % samples.length].payload;
      mockState.temperature = s.temperature;
      mockState.humidity = s.humidity;
      mockState.ldr = s.ldr;
      mockState.dark = s.dark;
      mockState.airStatus = s.airStatus;
      mockState.airAlert = s.airAlert;
    }
    handleIncomingState({ ...mockState });
  }, 2000);

  global.__applyMockCommand = (command) => {
    setTimeout(() => {
      if (command === 'AUTO') mockState.mode = 'AUTO';
      if (command === 'MANUAL') mockState.mode = 'MANUAL';
      if (command === 'LED_ON') mockState.led = true;
      if (command === 'LED_OFF') mockState.led = false;
      if (command === 'FAN_ON') mockState.fan = true;
      if (command === 'FAN_OFF') mockState.fan = false;
      mockState.uptime += 1;
      handleIncomingState({ ...mockState });
    }, 300);
  };
} else {
  mqttClient = mqtt.connect(process.env.MQTT_URL, {
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
    clientId: process.env.MQTT_CLIENT_ID || 'web-backend-01',
    queueQoSZero: false,
    reconnectPeriod: 3000,
  });

  mqttClient.on('connect', () => {
    brokerConnected = true;
    availability = 'waiting';
    console.log('[MQTT] Đã kết nối broker:', process.env.MQTT_URL);
    mqttClient.subscribe([TOPIC_STATE, TOPIC_STATUS], { qos: 0 }, (err, granted) => {
      if (err) console.error('[MQTT] Subscribe lỗi:', err.message);
      else console.log('[MQTT] Subscribed:', granted.map((g) => g.topic));
    });
    emitAvailability();
  });

  mqttClient.on('close', () => {
    brokerConnected = false;
    availability = 'broker_disconnected';
    clearPendingCommand('CANCELLED', 'Mất kết nối MQTT broker');
    emitAvailability();
  });

  mqttClient.on('message', (topic, message) => {
    const raw = message.toString('utf8').trim();
    if (topic === TOPIC_STATUS) {
      if (raw === 'offline') {
        availability = 'offline';
        db.logEvent(DEVICE_ID, 'availability', 'offline');
        clearPendingCommand('CANCELLED', 'Thiết bị offline');
        emitAvailability();
      } else if (raw === 'online' && availability !== 'online') {
        availability = 'waiting';
        emitAvailability();
      }
      return;
    }

    if (topic === TOPIC_STATE) {
      try {
        handleIncomingState(JSON.parse(raw));
      } catch (e) {
        console.warn('[STATE JSON ERROR]', e.message);
      }
    }
  });
}

// 7. Các REST API cho Frontend gọi
app.get(`/api/devices/${DEVICE_ID}`, (req, res) => {
  res.json({
    deviceId: DEVICE_ID,
    state: currentState,
    receivedAt,
    brokerConnected,
    availability,
    isMock: IS_MOCK,
    pendingCommand: pendingCommand
      ? { requestId: pendingCommand.requestId, command: pendingCommand.command, startedAt: pendingCommand.startedAt }
      : null,
  });
});

app.post(`/api/devices/${DEVICE_ID}/commands`, (req, res) => {
  const command = req.body?.command;
  if (!ALLOWED_COMMANDS.includes(command)) {
    return res.status(400).json({ error: 'Lệnh không hợp lệ' });
  }
  if (!brokerConnected || availability !== 'online' || !currentState) {
    return res.status(503).json({ error: 'Thiết bị chưa sẵn sàng hoặc mất kết nối' });
  }
  if (pendingCommand) {
    return res.status(409).json({ error: 'Đang chờ xử lý lệnh trước đó' });
  }
  const isDeviceCmd = ['LED_ON', 'LED_OFF', 'FAN_ON', 'FAN_OFF'].includes(command);
  if (isDeviceCmd && currentState.mode !== 'MANUAL') {
    return res.status(409).json({ error: 'Chỉ điều khiển đèn/quạt khi ở chế độ MANUAL' });
  }
  const alreadyMatches =
    (command === 'AUTO' && currentState.mode === 'AUTO') ||
    (command === 'MANUAL' && currentState.mode === 'MANUAL') ||
    (command === 'LED_ON' && currentState.led === true) ||
    (command === 'LED_OFF' && currentState.led === false) ||
    (command === 'FAN_ON' && currentState.fan === true) ||
    (command === 'FAN_OFF' && currentState.fan === false);
  if (alreadyMatches) {
    return res.status(409).json({ error: 'Thiết bị đã ở trạng thái đích' });
  }

  const requestId = crypto.randomUUID();
  const prevReceivedAt = receivedAt;

  const timer = setTimeout(() => {
    clearPendingCommand('TIMEOUT', 'Chưa xác nhận (quá 5 giây)');
  }, 5000);

  pendingCommand = { requestId, command, startedAt: new Date().toISOString(), prevReceivedAt, timer };
  db.logCommand(requestId, DEVICE_ID, 'web', command, 'PENDING');

  if (IS_MOCK) {
    global.__applyMockCommand(command);
  } else {
    mqttClient.publish(TOPIC_CONTROL, command, { qos: 0, retain: false });
  }

  return res.status(202).json({ requestId, command });
});

app.get(`/api/devices/${DEVICE_ID}/history`, (req, res) => {
  const { from, to, limit } = req.query;
  res.json(db.getHistory(DEVICE_ID, from, to, Math.min(Number(limit || 500), 1000)));
});

app.get(`/api/devices/${DEVICE_ID}/events`, (req, res) => {
  res.json(db.getEvents(DEVICE_ID, Math.min(Number(req.query.limit || 50), 200)));
});

// Khi trình duyệt vừa mở kết nối Socket.IO -> gửi ngay trạng thái mới nhất
io.on('connection', (socket) => {
  socket.emit('device:availability', { brokerConnected, availability, isMock: IS_MOCK });
  if (currentState) {
    socket.emit('device:state', { state: currentState, receivedAt, isMock: IS_MOCK });
  }
});

server.listen(PORT, () => {
  console.log(`Backend SmartHome chạy tại http://localhost:${PORT} (mode: ${DATA_SOURCE})`);
});