import { useCallback, useEffect, useState } from 'react';
import './UserManagement.css';

const ROLE_LABELS = { admin: 'Quản trị viên', teacher: 'Giáo viên' };
const initialForm = () => ({ email: '', password: '', confirm: '', role: 'teacher', alertsEnabled: true });
const initialDraft = user => ({ role: user.role, active: user.active, alertsEnabled: user.alertsEnabled });
function errorMessage(error) {
  return error?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

function AccountCard({ user, currentUserId, onSave }) {
  const [draft, setDraft] = useState(() => initialDraft(user));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isSelf = user.id === currentUserId;
  const changed = draft.role !== user.role || draft.active !== user.active || draft.alertsEnabled !== user.alertsEnabled;

  async function save(event) {
    event.preventDefault();
    if (busy || !changed) return;
    if (!draft.active && user.active && !window.confirm('Khóa tài khoản này? Người dùng sẽ bị đăng xuất ngay.')) return;
    if (draft.role === 'admin' && user.role !== 'admin' && !window.confirm('Cấp quyền Admin cho tài khoản này? Tài khoản sẽ có quyền quản lý người dùng khác.')) return;
    setBusy(true);
    setError('');
    try {
      await onSave(user.id, draft);
    } catch (error) {
      setError(errorMessage(error));
    } finally { setBusy(false); }
  }

  return (
    <form className="cm-user-card" onSubmit={save}>
      <div className="cm-user-heading">
        <div className="cm-user-avatar" aria-hidden="true">{user.email.slice(0, 1).toUpperCase()}</div>
        <div className="cm-user-identity">
          <strong>{user.email}</strong>
          <span>{ROLE_LABELS[user.role]}{isSelf ? ' · Tài khoản của bạn' : ''}</span>
        </div>
        <span className={user.active ? 'cm-status active' : 'cm-status locked'}>{user.active ? 'Hoạt động' : 'Đã khóa'}</span>
      </div>
      <div className="cm-field-grid">
        <label>
          Vai trò
          <select value={draft.role} disabled={busy || isSelf}
            onChange={e => setDraft(old => ({ ...old, role: e.target.value }))}>
            <option value="teacher">Giáo viên</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </label>
        <label>
          Trạng thái truy cập
          <select value={draft.active ? 'active' : 'locked'} disabled={busy || isSelf}
            onChange={e => setDraft(old => ({ ...old, active: e.target.value === 'active' }))}>
            <option value="active">Hoạt động</option>
            <option value="locked">Khóa tài khoản</option>
          </select>
        </label>
      </div>
      <label className="cm-check">
        <input type="checkbox" checked={draft.alertsEnabled} disabled={busy}
          onChange={e => setDraft(old => ({ ...old, alertsEnabled: e.target.checked }))} />
        Nhận email cảnh báo
      </label>
      {isSelf && <span className="cm-help">Không thể tự khóa hoặc đổi quyền của tài khoản đang đăng nhập.</span>}
      {error && <p className="cm-error" role="alert">{error}</p>}
      <div className="cm-row-actions">
        <button className="cm-secondary" type="button" disabled={busy || !changed}
          onClick={() => { setDraft(initialDraft(user)); setError(''); }}>Hủy thay đổi</button>
        <button className="cm-primary" type="submit" disabled={busy || !changed}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
      </div>
    </form>
  );
}

export default function UserManagement({ apiFetch, currentUserId }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [emailStatus, setEmailStatus] = useState(null);

  const loadUsers = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/admin/users', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không lấy được danh sách tài khoản.');
      if (!signal?.aborted) setUsers(data);
      // Nếu SMTP chưa cấu hình, vẫn giữ nguyên khả năng quản lý tài khoản.
      try {
        const emailRes = await apiFetch('/api/admin/email/status', { signal });
        if (emailRes.ok && !signal?.aborted) setEmailStatus(await emailRes.json());
        else if (!signal?.aborted) setEmailStatus(null);
      } catch {
        if (!signal?.aborted) setEmailStatus(null);
      }
    } catch (error) {
      if (!signal?.aborted) setError(errorMessage(error));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers]);

  async function create(event) {
    event.preventDefault();
    setCreateError('');
    setMessage('');
    if (form.password !== form.confirm) { setCreateError('Mật khẩu nhập lại không khớp.'); return; }
    if (form.role === 'admin' && !window.confirm('Tạo tài khoản có toàn quyền quản trị?')) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/admin/users', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password, role: form.role, alertsEnabled: form.alertsEnabled }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Không thể tạo tài khoản.');
      setUsers(old => [...old.filter(u => u.id !== result.user.id), result.user].sort((a, b) => a.id - b.id));
      setMessage('Đã cấp tài khoản cho ' + result.user.email + '.');
      setForm(initialForm());
      setShowCreate(false);
    } catch (error) {
      setCreateError(errorMessage(error));
    } finally { setCreating(false); }
  }

  async function saveUser(id, draft) {
    setMessage('');
    const res = await apiFetch('/api/admin/users/' + id, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Không thể lưu thay đổi.');
    setUsers(old => old.map(u => u.id === id ? result.user : u));
    setMessage('Đã cập nhật ' + result.user.email + '.');
  }

  return (
    <section className="cm-users">
      <div className="cm-section-header">
        <div>
          <h2>Quản lý tài khoản</h2>
          <p>Cấp quyền sử dụng ClassMonitor cho người phụ trách phòng học.</p>
        </div>
        <button type="button" className="cm-primary" disabled={loading || creating || Boolean(error)} onClick={() => {
          setShowCreate(old => !old); setForm(initialForm()); setCreateError('');
        }}>{showCreate ? 'Đóng biểu mẫu' : '+ Cấp tài khoản'}</button>
      </div>
      {message && <p className="cm-success" role="status">{message}</p>}
      <div className="cm-create-card" style={{ marginTop: 16 }}>
        <div className="cm-section-header">
          <strong>Gửi email cảnh báo MQ135</strong>
          <span className={'cm-status ' + (emailStatus?.automaticEnabled ? 'active' : 'locked')}>
            {emailStatus?.automaticEnabled ? 'Đã cấu hình SMTP' : emailStatus?.isMock ? 'Chế độ MOCK' : 'Chưa bật'}
          </span>
        </div>
        <p className="cm-help" style={{ marginTop: 8 }}>
          {emailStatus
            ? emailStatus.isMock ? 'Không gửi cảnh báo tự động từ dữ liệu mô phỏng. Có thể dùng lệnh gửi thử trên Backend.'
              : emailStatus.reason
            : 'Chưa lấy được trạng thái SMTP. Bấm Làm mới để kiểm tra.'}
        </p>
        <p className="cm-help" style={{ marginTop: 6 }}>
          {users.filter(u => u.active && u.alertsEnabled).length} tài khoản được bật nhận email · Nhắc lại mỗi 5 phút nếu ALERT vẫn còn.
        </p>
      </div>
      {showCreate && (
        <form className="cm-create-card" onSubmit={create}>
          <h3>Cấp tài khoản mới</h3>
          <div className="cm-field-grid">
            <label>
              Email
              <input type="email" placeholder="giaovien@example.com" required maxLength={254} autoComplete="off"
                value={form.email} onChange={e => setForm(old => ({ ...old, email: e.target.value }))} disabled={creating} />
            </label>
            <label>
              Vai trò
              <select value={form.role} onChange={e => setForm(old => ({ ...old, role: e.target.value }))} disabled={creating}>
                <option value="teacher">Giáo viên</option>
                <option value="admin">Quản trị viên</option>
              </select>
            </label>
            <label>
              Mật khẩu (tối thiểu 10 ký tự)
              <input type="password" minLength={10} maxLength={128} required autoComplete="new-password"
                value={form.password} onChange={e => setForm(old => ({ ...old, password: e.target.value }))} disabled={creating} />
            </label>
            <label>
              Nhập lại mật khẩu
              <input type="password" minLength={10} maxLength={128} required autoComplete="new-password"
                value={form.confirm} onChange={e => setForm(old => ({ ...old, confirm: e.target.value }))} disabled={creating} />
            </label>
          </div>
          <label className="cm-check">
            <input type="checkbox" checked={form.alertsEnabled} disabled={creating}
              onChange={e => setForm(old => ({ ...old, alertsEnabled: e.target.checked }))} />
            Nhận email cảnh báo
          </label>
          {createError && <p className="cm-error" role="alert">{createError}</p>}
          <div className="cm-row-actions">
            <button className="cm-secondary" type="button" disabled={creating} onClick={() => {
              setShowCreate(false); setForm(initialForm()); setCreateError('');
            }}>Hủy</button>
            <button className="cm-primary" type="submit" disabled={creating}>{creating ? 'Đang cấp…' : 'Tạo tài khoản'}</button>
          </div>
        </form>
      )}
      <div className="cm-list-header">
        <strong>Danh sách tài khoản{!loading && !error ? ' (' + users.length + ')' : ''}</strong>
        <button className="cm-secondary" type="button" onClick={() => loadUsers()} disabled={loading || creating}>Làm mới</button>
      </div>
      {loading ? <p role="status">Đang tải danh sách…</p> : error ? <p className="cm-error" role="alert">{error}</p> : (
        <div className="cm-user-list">
          {users.map(u => <AccountCard key={JSON.stringify([u.id, u.role, u.active, u.alertsEnabled])}
            user={u} currentUserId={currentUserId} onSave={saveUser} />)}
          {!users.length && <p>Chưa có tài khoản.</p>}
        </div>
      )}
      <p className="cm-help">Chỉ tài khoản đang hoạt động và bật nhận email mới nhận cảnh báo. Không cần giữ đăng nhập website.</p>
    </section>
  );
}
