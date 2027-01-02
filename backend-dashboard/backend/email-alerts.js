// Theo dõi cảnh báo đã xác nhận từ ESP32 và chống gửi lặp qua SQLite.
const { randomUUID } = require('node:crypto');
const { errorCode } = require('./mail-service');

const REMINDER_MS = 5 * 60 * 1000;
const RETRY_MS = 60 * 1000;
const MIN_GAP_MS = 60 * 1000;
const ALERT_SUBJECT = '[ClassMonitor] Cảnh báo chất lượng không khí phòng học';

function formatTime(ms) {
  return new Date(ms).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}
function buildMessage({ deviceId, episodeStartedAt, payload, now, reminder }) {
  const reading = Number.isFinite(payload.temperature) ? payload.temperature.toFixed(1) + ' °C' : 'Không có dữ liệu';
  const humidity = Number.isFinite(payload.humidity) ? payload.humidity.toFixed(1) + '%' : 'Không có dữ liệu';
  const subject = reminder ? '[ClassMonitor] Nhắc lại: cảnh báo MQ135 vẫn còn' : ALERT_SUBJECT;
  return {
    subject,
    text: [
      'CLASSMONITOR – GIÁM SÁT MÔI TRƯỜNG PHÒNG HỌC',
      '',
      reminder ? 'Tín hiệu cảnh báo MQ135 vẫn đang được xác nhận.' : 'Hệ thống đã nhận tín hiệu cảnh báo MQ135 (D0) được ESP32 xác nhận.',
      'Thiết bị: ' + deviceId,
      'Bắt đầu ghi nhận: ' + formatTime(episodeStartedAt) + ' (giờ Việt Nam)',
      'Thời điểm gửi: ' + formatTime(now) + ' (giờ Việt Nam)',
      'Trạng thái: ALERT',
      'Nhiệt độ: ' + reading,
      'Độ ẩm: ' + humidity,
      '',
      'Vui lòng kiểm tra phòng học và thiết bị theo quy trình an toàn của trường.',
      'MQ135 D0 là tín hiệu vượt ngưỡng hoặc có thể do lỗi đường dây; không xác định nồng độ khí hoặc loại khí, không thay thế thiết bị cảnh báo chuyên dụng.',
      '',
      'Email được gửi tự động tới tài khoản đã bật nhận cảnh báo trong ClassMonitor.',
    ].join('\n'),
  };
}

function createAlertMonitor({ db, listRecipients, send, enabled, log = () => {}, clock = Date.now }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mail_alert_episodes (
      device_id TEXT PRIMARY KEY,
      episode_id TEXT,
      started_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS mail_alert_delivery (
      device_id TEXT NOT NULL,
      recipient TEXT NOT NULL COLLATE NOCASE,
      episode_id TEXT NOT NULL,
      last_attempt_at INTEGER NOT NULL,
      last_success_at INTEGER,
      PRIMARY KEY (device_id, recipient)
    );
  `);
  const getEpisode = db.prepare('SELECT episode_id AS id, started_at AS startedAt FROM mail_alert_episodes WHERE device_id = ?');
  const startEpisode = db.prepare('INSERT INTO mail_alert_episodes (device_id, episode_id, started_at) VALUES (?, ?, ?) ON CONFLICT(device_id) DO UPDATE SET episode_id = excluded.episode_id, started_at = excluded.started_at');
  const endEpisode = db.prepare('UPDATE mail_alert_episodes SET episode_id = NULL, started_at = NULL WHERE device_id = ? AND episode_id IS NOT NULL');
  const getDelivery = db.prepare('SELECT episode_id AS episodeId, last_attempt_at AS attemptedAt, last_success_at AS sentAt FROM mail_alert_delivery WHERE device_id = ? AND recipient = ?');
  const recordAttempt = db.prepare(`
    INSERT INTO mail_alert_delivery (device_id, recipient, episode_id, last_attempt_at, last_success_at)
    VALUES (?, ?, ?, ?, NULL)
    ON CONFLICT(device_id, recipient) DO UPDATE SET
      last_success_at = CASE WHEN mail_alert_delivery.episode_id = excluded.episode_id THEN mail_alert_delivery.last_success_at ELSE NULL END,
      episode_id = excluded.episode_id,
      last_attempt_at = excluded.last_attempt_at
  `);
  const recordSuccess = db.prepare('UPDATE mail_alert_delivery SET last_success_at = ? WHERE device_id = ? AND recipient = ? AND episode_id = ?');
  const latest = new Map();
  const busy = new Set();

  const claimDelivery = db.transaction((deviceId, email, episodeId, now) => {
    const prior = getDelivery.get(deviceId, email);
    if (prior) {
      // Khoảng cách tối thiểu cả khi liên tục hết cảnh báo rồi lại cảnh báo.
      if (now - prior.attemptedAt < MIN_GAP_MS) return null;
      if (prior.episodeId === episodeId) {
        // Sau một lần lỗi SMTP, thử lại sau 60 giây; nếu đã gửi thành công,
        // chỉ nhắc lại khi đủ 5 phút tính từ lần gửi thành công gần nhất.
        if (now - prior.attemptedAt < RETRY_MS) return null;
        if (prior.sentAt !== null && now - prior.sentAt < REMINDER_MS) return null;
      }
    }
    const reminder = Boolean(prior?.episodeId === episodeId && prior.sentAt !== null);
    recordAttempt.run(deviceId, email, episodeId, now);
    return { reminder };
  });

  function stillAlerting(deviceId, episodeId) {
    const state = latest.get(deviceId);
    return state?.payload.airStatus === 'ALERT' && state.payload.airAlert === true &&
      getEpisode.get(deviceId)?.id === episodeId && clock() - state.receivedMs <= 8000;
  }
  async function deliver(deviceId, episode) {
    let sent = 0, failed = 0;
    try {
      for (const email of [...new Set(listRecipients())]) {
        if (!stillAlerting(deviceId, episode.id)) break;
        // Nếu Admin vừa tắt nhận email/khóa tài khoản trong lúc đang gửi danh sách.
        if (!listRecipients().includes(email)) continue;
        const now = clock();
        const claim = claimDelivery(deviceId, email, episode.id, now);
        if (!claim) continue;
        try {
          const state = latest.get(deviceId);
          await send(email, buildMessage({ deviceId, episodeStartedAt: episode.startedAt, payload: state.payload, now, reminder: claim.reminder }));
          recordSuccess.run(clock(), deviceId, email, episode.id);
          sent++;
        } catch (error) {
          failed++;
          log(deviceId, 'email_error', 'Gửi email thất bại (' + errorCode(error) + '). Sẽ thử lại nếu vẫn còn cảnh báo.');
        }
      }
      if (sent) log(deviceId, 'email_alert', 'SMTP đã chấp nhận email cảnh báo cho ' + sent + ' tài khoản.');
      if (failed) log(deviceId, 'email_alert', 'Có ' + failed + ' email chưa gửi thành công.');
    } finally {
      busy.delete(deviceId);
    }
  }

  function observe(payload, receivedMs = clock()) {
    if (!enabled || !payload || payload.airSensorMode !== 'DIGITAL') return Promise.resolve();
    const deviceId = payload.deviceId;
    if (typeof deviceId !== 'string' || !deviceId) return Promise.resolve();
    latest.set(deviceId, { payload: { ...payload }, receivedMs });
    if (payload.airStatus === 'HIGH' && payload.airAlert === false) {
      // Chỉ kết thúc đợt cảnh báo khi có trạng thái HIGH xác nhận.
      endEpisode.run(deviceId);
      return Promise.resolve();
    }
    if (payload.airStatus !== 'ALERT' || payload.airAlert !== true) return Promise.resolve();
    let episode = getEpisode.get(deviceId);
    if (!episode?.id) {
      episode = { id: randomUUID(), startedAt: receivedMs };
      startEpisode.run(deviceId, episode.id, episode.startedAt);
    }
    if (busy.has(deviceId)) return Promise.resolve();
    busy.add(deviceId);
    return deliver(deviceId, episode);
  }
  function invalidate(deviceId) {
    latest.delete(deviceId);
  }
  return { observe, invalidate };
}

module.exports = { createAlertMonitor, buildMessage, REMINDER_MS, RETRY_MS, MIN_GAP_MS };
