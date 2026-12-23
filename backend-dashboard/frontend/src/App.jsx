import { useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const API_BASE = `http://${window.location.hostname}:3001`;
const DEVICE_ID = 'ESP32_01';

const AVAILABILITY_LABEL = {
  waiting: { text: 'Đang chờ dữ liệu', color: '#6b7280', bg: '#f3f4f6' },
  online: { text: 'Trực tuyến', color: '#15803d', bg: '#dcfce7' },
  stale: { text: 'Dữ liệu cũ (>8s)', color: '#b45309', bg: '#fef3c7' },
  broker_disconnected: { text: 'Mất kết nối broker', color: '#b91c1c', bg: '#fee2e2' },
  offline: { text: 'Thiết bị offline', color: '#b91c1c', bg: '#fee2e2' },
};

const AIR_STATUS_MAP = {
  HIGH: { text: 'D0 chưa kích', color: '#15803d', bg: '#dcfce7' },
  PENDING: { text: 'Đang xác nhận tín hiệu', color: '#b45309', bg: '#fef3c7' },
  ALERT: { text: 'Cảnh báo D0 hoặc lỗi đường dây, kiểm tra cảm biến', color: '#b91c1c', bg: '#fee2e2' },
  UNKNOWN: { text: 'Tín hiệu không rõ, không hiển thị bình thường', color: '#4b5563', bg: '#e5e7eb' },
};

function formatVNTime(iso) {
  if (!iso) return '--';
  return new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

export default function App() {
  const [state, setState] = useState(null);
  const [receivedAt, setReceivedAt] = useState(null);
  const [availability, setAvailability] = useState('waiting');
  const [isMock, setIsMock] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [pendingCmd, setPendingCmd] = useState(null);
  const [cmdMsg, setCmdMsg] = useState('');
  const [history, setHistory] = useState([]);
  const [events, setEvents] = useState([]);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/devices/${DEVICE_ID}`);
      const data = await res.json();
      if (data.state) setState(data.state);
      setReceivedAt(data.receivedAt);
      setAvailability(data.availability);
      setIsMock(data.isMock);
      setPendingCmd(data.pendingCommand);
    } catch {
      setSocketConnected(false);
    }
  }, []);

  const fetchHistoryAndEvents = useCallback(async () => {
    try {
      const [hRes, eRes] = await Promise.all([
        fetch(`${API_BASE}/api/devices/${DEVICE_ID}/history?limit=100`),
        fetch(`${API_BASE}/api/devices/${DEVICE_ID}/events?limit=20`),
      ]);
      const hData = await hRes.json();
      const eData = await eRes.json();
      setHistory(
        hData.map((r) => ({
          ...r,
          time: new Date(r.receivedAt).toLocaleTimeString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        }))
      );
      setEvents(eData);
    } catch {
      // ignore fetch error
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
    fetchSnapshot();
    fetchHistoryAndEvents();
    }, 0);

    const socket = io(API_BASE);
    socket.on('connect', () => {
      setSocketConnected(true);
      fetchSnapshot();
    });
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('device:state', (payload) => {
      setState(payload.state);
      setReceivedAt(payload.receivedAt);
      setIsMock(payload.isMock);
    });

    socket.on('device:availability', (payload) => {
      setAvailability(payload.availability);
      setIsMock(payload.isMock);
    });

    socket.on('command:result', (payload) => {
      setPendingCmd(null);
      setCmdMsg(`${payload.command}: ${payload.message}`);
      fetchHistoryAndEvents();
    });

    const interval = setInterval(fetchHistoryAndEvents, 15000);
    return () => {
      clearTimeout(t);
      socket.disconnect();
      clearInterval(interval);
    };
  }, [fetchSnapshot, fetchHistoryAndEvents]);

  async function sendCommand(command) {
    setCmdMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/devices/${DEVICE_ID}/commands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCmdMsg(data.error || 'Lỗi gửi lệnh');
      } else {
        setPendingCmd({ requestId: data.requestId, command });
        setCmdMsg(`Đang chờ thiết bị xác nhận ${command}...`);
      }
    } catch {
      setCmdMsg('Không thể kết nối backend');
    }
  }

  const canControl = socketConnected && availability === 'online' && !pendingCmd;
  const isManual = state?.mode === 'MANUAL';
  const availInfo = AVAILABILITY_LABEL[availability] || AVAILABILITY_LABEL.waiting;
  const airInfo = AIR_STATUS_MAP[state?.airStatus] || AIR_STATUS_MAP.UNKNOWN;

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 1000, margin: '0 auto', padding: 16 }}>
      {/* Header */}
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20, borderBottom: '1px solid #e5e7eb', paddingBottom: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>SmartHome · {DEVICE_ID}</h1>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
            Cập nhật cuối: {formatVNTime(receivedAt)} | Uptime: {state ? `${state.uptime}s` : '--'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {isMock && (
            <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: '#dbeafe', color: '#1d4ed8' }}>
              DỮ LIỆU MẪU
            </span>
          )}
          <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, color: availInfo.color, background: availInfo.bg }}>
            {availInfo.text}
          </span>
          <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, background: '#f3f4f6', color: '#111827' }}>
            Chế độ: {state?.mode || '--'}
          </span>
        </div>
      </header>

      {/* 4 khu vực chính */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        {/* Nhiệt độ & Độ ẩm */}
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Nhiệt độ & Độ ẩm</h3>
          <div style={{ fontSize: 24, fontWeight: 700 }}>
            {state?.temperature !== null && state?.temperature !== undefined
              ? `${state.temperature.toFixed(1)} °C`
              : '--'}
          </div>
          <div style={{ fontSize: 15, color: '#4b5563', marginTop: 4 }}>
            Độ ẩm: {state?.humidity !== null && state?.humidity !== undefined ? `${state.humidity.toFixed(1)} %` : 'Chưa có dữ liệu'}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>Ngưỡng AUTO quạt: ≥25°C bật / ≤24°C tắt</div>
        </div>

        {/* Ánh sáng */}
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Ánh sáng (LDR)</h3>
          <div style={{ fontSize: 24, fontWeight: 700 }}>
            {state ? `${state.ldr} ADC` : '--'}
          </div>
          <div style={{ fontSize: 15, color: '#4b5563', marginTop: 4 }}>
            Trạng thái: <strong>{state ? (state.dark ? 'Tối' : 'Sáng') : '--'}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>Ngưỡng AUTO đèn: ≥700 tối / ≤600 sáng</div>
        </div>

        {/* Cảm biến khí D0 */}
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14, background: airInfo.bg }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Cảm biến khí D0 (MQ-135)</h3>
          <div style={{ fontSize: 16, fontWeight: 700, color: airInfo.color }}>
            {state?.airStatus || '--'}
          </div>
          <div style={{ fontSize: 13, color: airInfo.color, marginTop: 4 }}>
            {state ? airInfo.text : 'Chưa có tín hiệu hợp lệ'}
          </div>
        </div>

        {/* Điều khiển */}
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Điều khiển thiết bị</h3>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            <button disabled={!canControl || state?.mode === 'AUTO'} onClick={() => sendCommand('AUTO')}>AUTO</button>
            <button disabled={!canControl || state?.mode === 'MANUAL'} onClick={() => sendCommand('MANUAL')}>MANUAL</button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span>Đèn: <strong>{state ? (state.led ? 'BẬT' : 'TẮT') : '--'}</strong></span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button disabled={!canControl || !isManual || state?.led} onClick={() => sendCommand('LED_ON')}>Bật</button>
              <button disabled={!canControl || !isManual || !state?.led} onClick={() => sendCommand('LED_OFF')}>Tắt</button>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Quạt: <strong>{state ? (state.fan ? 'BẬT' : 'TẮT') : '--'}</strong></span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button disabled={!canControl || !isManual || state?.fan} onClick={() => sendCommand('FAN_ON')}>Bật</button>
              <button disabled={!canControl || !isManual || !state?.fan} onClick={() => sendCommand('FAN_OFF')}>Tắt</button>
            </div>
          </div>
          {cmdMsg && <div style={{ fontSize: 12, color: '#1d4ed8', marginTop: 8 }}>{cmdMsg}</div>}
        </div>
      </div>

      {/* Biểu đồ lịch sử */}
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14, marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Biểu đồ nhiệt độ & độ ẩm (giờ VN)</h3>
        {history.length === 0 ? (
          <div style={{ color: '#6b7280', fontSize: 14 }}>Chưa có dữ liệu lịch sử (backend tự lưu mỗi 30 giây).</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="temperature" name="Nhiệt độ (°C)" stroke="#ef4444" connectNulls={false} dot={false} />
              <Line type="monotone" dataKey="humidity" name="Độ ẩm (%)" stroke="#3b82f6" connectNulls={false} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Nhật ký sự kiện */}
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 14 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Lịch sử sự kiện gần đây</h3>
        {events.length === 0 ? (
          <div style={{ color: '#6b7280', fontSize: 14 }}>Chưa có sự kiện thay đổi nào.</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
            {events.map((ev) => (
              <li key={ev.id} style={{ marginBottom: 4 }}>
                <strong>{formatVNTime(ev.createdAt)}</strong> — [{ev.type}] {ev.detail}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
