export function formatCountdown(value) {
  if (!Number.isInteger(value) || value < 0) return '–:––';
  return String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
}

export function presenceView(state, online, isMock = false) {
  const complete = state &&
    ['pir', 'occupied', 'presenceReady', 'manualOverride', 'energySaving'].every(k => typeof state[k] === 'boolean') &&
    Number.isInteger(state.presenceRemainingSec) && state.presenceRemainingSec >= 0 && state.presenceRemainingSec <= 180 &&
    Number.isInteger(state.manualOverrideRemainingSec) && state.manualOverrideRemainingSec >= 0 && state.manualOverrideRemainingSec <= 300;
  if (!online) return { kind: 'offline', title: 'Chưa có dữ liệu trực tuyến', hint: 'Chờ ESP32 kết nối và gửi dữ liệu mới.' };
  if (!complete) return { kind: 'missing', title: 'Chưa nhận được dữ liệu PIR V6',
    hint: isMock ? 'Đang dùng dữ liệu mẫu V5. Kết nối LIVE để kiểm tra ESP32 thật.' : 'Kiểm tra ESP32 đã nạp firmware V6 và gửi dữ liệu MQTT mới chưa.' };
  const warming = !state.presenceReady;
  const occupied = !warming && state.occupied;
  const holding = occupied && !state.pir;
  return {
    kind: warming ? 'warming' : occupied ? 'occupied' : 'empty',
    title: warming ? 'PIR đang khởi động' : occupied ? 'Có người' : 'Không có người',
    hint: warming ? 'Chờ cảm biến ổn định trong 60 giây sau khi cấp nguồn.'
      : occupied ? (holding ? 'Đang duy trì hiện diện sau lần chuyển động cuối.' : 'PIR đang ghi nhận chuyển động.')
      : 'Chưa ghi nhận chuyển động trong thời gian duy trì.',
    pir: warming ? 'Đang ổn định' : state.pir ? 'HIGH · Có chuyển động' : 'LOW · Không chuyển động',
    time: warming ? null : occupied ? state.presenceRemainingSec : 0,
    manual: state.mode === 'MANUAL',
    override: state.manualOverride,
    overrideTime: state.manualOverride ? state.manualOverrideRemainingSec : null,
    saving: state.energySaving,
  };
}
