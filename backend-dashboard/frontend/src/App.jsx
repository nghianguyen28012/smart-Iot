import { useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import './Auth.css';
import UserManagement from './UserManagement';
import PresencePanel from './PresencePanel';
import { Icon, SensorOverview, ControlPanel } from './DashboardUI';
import { summarizeHistory } from './dashboard-stats.mjs';
import './DashboardV6.css';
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

const EVENT_LABEL = {
  occupied: 'Hiện diện',
  presenceReady: 'Khởi động PIR',
  energySaving: 'Tiết kiệm điện',
  manualOverride: 'MANUAL có thời hạn',
};

const AIR_STATUS_MAP = {
  HIGH: { text: 'Chưa kích hoạt cảnh báo', color: '#16a34a', bg: '#dcfce7' },
  PENDING: { text: 'Đang xác nhận tín hiệu', color: '#ca8a04', bg: '#fef9c3' },
  ALERT: { text: 'Cảnh báo tín hiệu khí hoặc lỗi đường dây', color: '#dc2626', bg: '#fee2e2' },
  UNKNOWN: { text: 'Tín hiệu không xác định', color: '#6b7280', bg: '#f3f4f6' },
};

function formatVNTime(iso) {
  if (!iso) return '--';
  return new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

function Dashboard({ user, token, onExpired, onLogout, loggingOut }) {
  const [state, setState] = useState(null);
  const [receivedAt, setReceivedAt] = useState(null);
  const [availability, setAvailability] = useState('waiting');
  const [isMock, setIsMock] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [pendingCmd, setPendingCmd] = useState(null);
  const [cmdMsg, setCmdMsg] = useState('');
  const [history, setHistory] = useState([]);
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState('dashboard');

  const apiFetch = useCallback(async (path, options = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) onExpired(token);
    if (res.status === 401) throw new Error('Phiên đăng nhập đã hết hạn');
    return res;
  }, [token, onExpired]);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/devices/${DEVICE_ID}`);
      const data = await res.json();
      if (data.state) setState(data.state);
      setReceivedAt(data.receivedAt);
      setAvailability(data.availability);
      setIsMock(data.isMock);
      setPendingCmd(data.pendingCommand);
    } catch {
      setSocketConnected(false);
    }
  }, [apiFetch]);

  const fetchHistoryAndEvents = useCallback(async () => {
    try {
      const [hRes, eRes] = await Promise.all([
        apiFetch(`/api/devices/${DEVICE_ID}/history?limit=100`),
        apiFetch(`/api/devices/${DEVICE_ID}/events?limit=20`),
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
  }, [apiFetch]);

  useEffect(() => {
    const t = setTimeout(() => {
    fetchSnapshot();
    fetchHistoryAndEvents();
    }, 0);

    const socket = io(API_BASE, { auth: { token } });
    socket.on('connect_error', (error) => {
      if (error.message === 'UNAUTHORIZED') onExpired(token);
      else setSocketConnected(false);
    });
    socket.on('connect', () => {
      setSocketConnected(true);
      fetchSnapshot();
    });
    socket.on('disconnect', (reason) => {
      setSocketConnected(false);
      setAvailability('waiting');
      if (reason === 'io server disconnect') fetchSnapshot();
    });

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
  }, [fetchSnapshot, fetchHistoryAndEvents, token, onExpired]);

  async function sendCommand(command) {
    setCmdMsg('');
    try {
      const res = await apiFetch(`/api/devices/${DEVICE_ID}/commands`, {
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

  const historySummary = summarizeHistory(history);
  const live = socketConnected && availability === 'online';
  const displayAvailability = !socketConnected && availability === 'online' ? AVAILABILITY_LABEL.waiting : availInfo;
  const range = historySummary.from && historySummary.to
    ? formatVNTime(historySummary.from) + ' – ' + formatVNTime(historySummary.to) : null;

  return (
    <main className="cm-dashboard">
      <header className="cm-dashboard-header">
        <div className="cm-heading-brand">
          <span className="cm-brand-symbol"><Icon name="monitor" size={27}/></span>
          <div><h1>ClassMonitor <span>V6</span></h1><div className="cm-heading-sub">{DEVICE_ID} · Giám sát môi trường phòng học</div></div>
        </div>
        <div className="cm-header-right">
          <div className="cm-header-badges">
            {isMock && <span className="cm-header-badge cm-mock">Dữ liệu mẫu</span>}
            <span className={'cm-header-badge'+(live ? ' cm-live' : ' cm-not-live')}><Icon name="wifi" size={16}/>{displayAvailability.text}</span>
            <span className="cm-header-badge">{state?.mode || '—'}</span>
          </div>
          <div className="cm-header-time"><Icon name="clock" size={14}/> {formatVNTime(receivedAt)} · Uptime: {state ? state.uptime+'s' : '—'}</div>
        </div>
      </header>
      <div className="account-bar cm-account-bar">
        <div className="account-info">
          <div className="cm-nav-actions"><span className="account-label">Tài khoản</span><span className="cm-role-pill">{user.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'}</span></div>
          <strong>{user.email}</strong>
        </div>
        <div className="cm-nav-actions cm-dashboard-nav">
          {user.role === 'admin' && <>
            <button className={'logout-button' + (page === 'dashboard' ? ' cm-nav-active' : '')} type="button" onClick={() => setPage('dashboard')}><Icon name="monitor" size={16}/> Dashboard</button>
            <button className={'logout-button' + (page === 'users' ? ' cm-nav-active' : '')} type="button" onClick={() => setPage('users')}><Icon name="users" size={16}/> Quản lý tài khoản</button>
          </>}
          <button className="logout-button" type="button" onClick={onLogout} disabled={loggingOut}><Icon name="logout" size={16}/>{loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</button>
        </div>
      </div>
      {page === 'users' && user.role === 'admin' ? (
        <UserManagement apiFetch={apiFetch} currentUserId={user.id} />
      ) : (
      <>
        <PresencePanel state={state} online={live} isMock={isMock} />
        <SensorOverview state={state} history={history} airInfo={airInfo} />
        <ControlPanel state={state} isManual={isManual} canControl={canControl} pendingCmd={pendingCmd} cmdMsg={cmdMsg} sendCommand={sendCommand} />
        <section className="cm-panel cm-history">
          <div className="cm-section-heading"><h2><Icon name="chart"/> Lịch sử nhiệt độ & độ ẩm</h2><span>Giờ Việt Nam · {historySummary.total} mẫu</span></div>
          {range && <div className="cm-history-range">{range}</div>}
          {history.length === 0 ? (
            <div className="cm-empty">Chưa có dữ liệu lịch sử (Backend lưu mỗi 30 giây).</div>
          ) : (
            <div className="cm-chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid stroke="#e4eaf1" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} minTickGap={35} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={42} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #dae4ee', color: '#20334a' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="temperature" name="Nhiệt độ (°C)" stroke="#e66b49" strokeWidth={2.5} connectNulls={false} dot={false} />
                  <Line type="monotone" dataKey="humidity" name="Độ ẩm (%)" stroke="#3479c9" strokeWidth={2.5} connectNulls={false} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
        <section className="cm-panel cm-events">
          <div className="cm-section-heading"><h2><Icon name="events"/> Lịch sử sự kiện</h2><span>{events.length} sự kiện gần đây</span></div>
          {events.length === 0 ? <div className="cm-empty">Chưa có sự kiện thay đổi nào.</div> : (
            <ul className="cm-event-list">
              {events.map(ev => (
                <li key={ev.id}><span className="cm-event-mark"/><div><strong>{EVENT_LABEL[ev.type] || ev.type}</strong><p>{ev.detail}</p></div><time>{formatVNTime(ev.createdAt)}</time></li>
              ))}
            </ul>
          )}
        </section>
      </>
      )}
    </main>
  );
}


const SESSION_KEY = 'classmonitor_session';
function loadToken() {
  try { return sessionStorage.getItem(SESSION_KEY) || ''; }
  catch { return ''; }
}
function saveToken(token) {
  try {
    if (token) sessionStorage.setItem(SESSION_KEY, token);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* Trình duyệt chặn lưu phiên: vẫn sử dụng được trong trang hiện tại. */ }
}

function LoginPage({ onLogin, message }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Không thể đăng nhập.');
      else onLogin(data);
    } catch {
      setError('Không kết nối được Backend. Hãy kiểm tra máy chủ đang chạy.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">CM</span>
          <span>ClassMonitor</span>
        </div>
        <h1>Đăng nhập</h1>
        <p className="auth-description">Hệ thống giám sát môi trường phòng học</p>
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="login-email">Địa chỉ email</label>
          <input id="login-email" type="email" autoComplete="username" placeholder="Email của bạn"
            value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} />
          <label htmlFor="login-password">Mật khẩu</label>
          <div className="password-field">
            <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              placeholder="Nhập mật khẩu" value={password} onChange={e => setPassword(e.target.value)}
              required maxLength={128} />
            <button type="button" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>{showPassword ? 'Ẩn' : 'Hiện'}</button>
          </div>
          {(error || message) && <p className="auth-error" role="alert">{error || message}</p>}
          <button className="login-button" type="submit" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function App() {
  const [token, setToken] = useState(loadToken);
  const currentToken = useRef(token);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(token));
  const [message, setMessage] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const onExpired = useCallback((expiredToken) => {
    if (currentToken.current !== expiredToken) return;
    currentToken.current = '';
    saveToken('');
    setToken('');
    setUser(null);
    setChecking(false);
    setMessage('Phiên đăng nhập đã hết hạn hoặc quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.');
  }, []);

  useEffect(() => {
    if (!token || user) return;
    const controller = new AbortController();
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async res => {
      if (res.status === 401) { onExpired(token); return; }
      if (!res.ok) throw new Error('Backend không phản hồi');
      const data = await res.json();
      setUser(data.user);
      setChecking(false);
    }).catch(error => {
      if (error.name === 'AbortError') return;
      currentToken.current = '';
      saveToken('');
      setToken('');
      setChecking(false);
      setMessage('Không kết nối được Backend. Vui lòng thử đăng nhập lại.');
    });
    return () => controller.abort();
  }, [token, user, onExpired]);

  function onLogin(data) {
    currentToken.current = data.token;
    saveToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setChecking(false);
    setMessage('');
  }

  async function onLogout() {
    setLoggingOut(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 401) throw new Error('Không thể hủy phiên');
      currentToken.current = '';
      saveToken('');
      setToken('');
      setUser(null);
      setMessage('');
    } catch {
      // Không báo đăng xuất thành công nếu Backend chưa thu hồi phiên.
      window.alert('Không thể đăng xuất vì mất kết nối Backend. Hãy kết nối lại rồi thử.');
    } finally {
      setLoggingOut(false);
    }
  }

  if (checking) return <main className="auth-page"><p>Đang kiểm tra phiên đăng nhập…</p></main>;
  if (!token || !user) return <LoginPage onLogin={onLogin} message={message} />;
  return <Dashboard user={user} token={token} onExpired={onExpired}
      onLogout={onLogout} loggingOut={loggingOut} />;
}
