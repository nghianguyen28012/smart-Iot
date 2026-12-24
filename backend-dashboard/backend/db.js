const Database = require('better-sqlite3');
const path = require('path');

// Tạo (hoặc mở) file database tên smarthome.db ngay trong thư mục backend
const db = new Database(path.join(__dirname, 'smarthome.db'));
db.pragma('journal_mode = WAL'); // Tăng tốc độ đọc/ghi đồng thời

// Khởi tạo 3 bảng đúng theo thiết kế W06
db.exec(`
  CREATE TABLE IF NOT EXISTS readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deviceId TEXT NOT NULL,
    receivedAt TEXT NOT NULL,
    temperature REAL,
    humidity REAL,
    ldr INTEGER NOT NULL,
    dark INTEGER NOT NULL,
    mq135 INTEGER,
    mq135Valid INTEGER NOT NULL,
    airSensorMode TEXT,
    airStatus TEXT,
    airAlert INTEGER,
    fan INTEGER NOT NULL,
    led INTEGER NOT NULL,
    mode TEXT NOT NULL,
    uptime INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_readings_device_time ON readings(deviceId, receivedAt);

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deviceId TEXT NOT NULL,
    type TEXT NOT NULL,
    detail TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS command_log (
    requestId TEXT PRIMARY KEY,
    deviceId TEXT NOT NULL,
    sender TEXT,
    command TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    result TEXT NOT NULL
  );
`);

// Chuẩn bị sẵn câu lệnh SQL để chạy nhanh và chống lỗi SQL Injection
const insertReadingStmt = db.prepare(`
  INSERT INTO readings (
    deviceId, receivedAt, temperature, humidity, ldr, dark,
    mq135, mq135Valid, airSensorMode, airStatus, airAlert,
    fan, led, mode, uptime
  ) VALUES (
    @deviceId, @receivedAt, @temperature, @humidity, @ldr, @dark,
    @mq135, @mq135Valid, @airSensorMode, @airStatus, @airAlert,
    @fan, @led, @mode, @uptime
  )
`);

const insertEventStmt = db.prepare(`
  INSERT INTO events (deviceId, type, detail, createdAt)
  VALUES (?, ?, ?, ?)
`);

const insertCommandStmt = db.prepare(`
  INSERT INTO command_log (requestId, deviceId, sender, command, createdAt, result)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const updateCommandResultStmt = db.prepare(`
  UPDATE command_log SET result = ? WHERE requestId = ?
`);

module.exports = {
  db,
  saveReading(state, receivedAt) {
    insertReadingStmt.run({
      deviceId: state.deviceId,
      receivedAt,
      temperature: state.temperature,
      humidity: state.humidity,
      ldr: state.ldr,
      dark: state.dark ? 1 : 0, // SQLite lưu boolean dưới dạng 0 hoặc 1
      mq135: state.mq135,
      mq135Valid: state.mq135Valid ? 1 : 0,
      airSensorMode: state.airSensorMode ?? null,
      airStatus: state.airStatus ?? null,
      airAlert: state.airAlert ? 1 : 0,
      fan: state.fan ? 1 : 0,
      led: state.led ? 1 : 0,
      mode: state.mode,
      uptime: state.uptime,
    });
  },
  logEvent(deviceId, type, detail, createdAt = new Date().toISOString()) {
    insertEventStmt.run(deviceId, type, detail, createdAt);
  },
  logCommand(requestId, deviceId, sender, command, result = 'PENDING') {
    insertCommandStmt.run(requestId, deviceId, sender, command, new Date().toISOString(), result);
  },
  updateCommandResult(requestId, result) {
    updateCommandResultStmt.run(result, requestId);
  },
  getHistory(deviceId, from, to, limit = 500) {
    if (from && to) {
      return db.prepare(`
        SELECT * FROM readings
        WHERE deviceId = ? AND receivedAt >= ? AND receivedAt <= ?
        ORDER BY receivedAt ASC LIMIT ?
      `).all(deviceId, from, to, limit);
    }
    return db.prepare(`
      SELECT * FROM readings
      WHERE deviceId = ?
      ORDER BY receivedAt DESC LIMIT ?
    `).all(deviceId, limit).reverse();
  },
  getEvents(deviceId, limit = 50) {
    return db.prepare(`
      SELECT * FROM events
      WHERE deviceId = ?
      ORDER BY createdAt DESC LIMIT ?
    `).all(deviceId, limit);
  },
};