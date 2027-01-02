// The V4/V5 contract is still valid. V6 telemetry is optional and additive.
const keys = ['pir', 'occupied', 'presenceReady', 'presenceRemainingSec',
  'manualOverride', 'manualOverrideRemainingSec', 'energySaving'];
const boolKeys = ['pir', 'occupied', 'presenceReady', 'manualOverride', 'energySaving'];
function validPresence(p) {
  return !!p && boolKeys.every(k => typeof p[k] === 'boolean') &&
    Number.isInteger(p.presenceRemainingSec) && p.presenceRemainingSec >= 0 && p.presenceRemainingSec <= 180 &&
    Number.isInteger(p.manualOverrideRemainingSec) && p.manualOverrideRemainingSec >= 0 && p.manualOverrideRemainingSec <= 300 &&
    (!p.occupied || p.presenceReady) &&
    (p.occupied || p.presenceRemainingSec === 0) &&
    (!p.manualOverride || p.mode === 'MANUAL') &&
    (p.manualOverride || p.manualOverrideRemainingSec === 0) &&
    p.energySaving === (p.mode === 'AUTO' && !p.occupied);
}
function splitPresence(p) {
  const legacy = { ...p };
  keys.forEach(k => delete legacy[k]);
  // Always process legacy data and gas alerts, even if optional PIR fields are missing/invalid.
  const extended = validPresence(p);
  const presence = extended ? Object.fromEntries(keys.map(k => [k, p[k]])) : {};
  return { legacy, state: { ...legacy, ...presence }, extended,
    invalidExtension: !extended && keys.some(k => Object.hasOwn(p, k)) };
}
function presenceEvents(prev, next) {
  if (!validPresence(prev) || !validPresence(next)) return [];
  const events = [];
  if (prev.presenceReady !== next.presenceReady) {
    events.push(['presenceReady', next.presenceReady ? 'PIR đã ổn định' : 'PIR đang khởi động']);
  }
  if (next.presenceReady && (!prev.presenceReady || prev.occupied !== next.occupied)) {
    events.push(['occupied', next.occupied ? 'Có người (phát hiện chuyển động)' : 'Không ghi nhận hiện diện']);
  }
  if (prev.energySaving !== next.energySaving) {
    events.push(['energySaving', next.energySaving ? 'Kích hoạt tiết kiệm điện' : 'Thoát tiết kiệm điện']);
  }
  if (prev.manualOverride !== next.manualOverride) {
    events.push(['manualOverride', next.manualOverride ? 'Bắt đầu MANUAL có thời hạn (5 phút)' : 'Kết thúc MANUAL có thời hạn']);
  }
  return events;
}
module.exports = { validPresence, splitPresence, presenceEvents };
