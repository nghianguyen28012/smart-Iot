const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const { db } = require('./db');

const SESSION_MS = 12 * 60 * 60 * 1000;
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const DUMMY_SALT = '00000000000000000000000000000000';

db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    alerts_enabled INTEGER NOT NULL DEFAULT 1 CHECK (alerts_enabled IN (0, 1)),
    role TEXT NOT NULL DEFAULT 'teacher' CHECK (role IN ('admin', 'teacher')),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS auth_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);
`);

// Migration tại chỗ từ V5 Login: giữ nguyên ID, email và password_hash.
// Tài khoản cũ đầu tiên được cấp quyền Admin đúng một lần.
db.transaction(() => {
  const columns = db.pragma('table_info(users)').map(column => column.name);
  let migrated = false;
  if (!columns.includes('role')) {
    db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'teacher' CHECK (role IN ('admin', 'teacher'))");
    db.prepare("UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users)").run();
    migrated = true;
  }
  if (!columns.includes('active')) {
    db.exec('ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))');
    migrated = true;
  }
  if (migrated) db.prepare('DELETE FROM auth_sessions').run();
})();

const ROLES = ['admin', 'teacher'];
class AuthError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Bạn không có quyền quản lý tài khoản.' });
  }
  next();
}
function assertAdmin(actorId) {
  const actor = db.prepare('SELECT role, active FROM users WHERE id = ?').get(actorId);
  if (!actor || actor.role !== 'admin' || !actor.active) throw new AuthError('Bạn không có quyền quản lý tài khoản.', 403);
}
function listUsers() {
  return db.prepare('SELECT id, email, role, active, alerts_enabled, created_at FROM users ORDER BY id ASC').all().map(publicUser);
}
function listAlertRecipients() {
  // Dành cho module email cảnh báo ở bước tiếp theo; không phụ thuộc phiên đăng nhập.
  return db.prepare('SELECT email FROM users WHERE active = 1 AND alerts_enabled = 1 ORDER BY id').all().map(row => row.email);
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}
function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validPassword(password) {
  return typeof password === 'string' && password.length >= 10 && password.length <= 128;
}
function publicUser(user) {
  return {
    id: user.id, email: user.email, role: user.role,
    active: Boolean(user.active), alertsEnabled: Boolean(user.alerts_enabled),
    createdAt: user.created_at,
  };
}

async function derive(password, salt) {
  return scrypt(password, salt, 64, SCRYPT_OPTIONS);
}
async function prepareNewUser(emailInput, password, role, alertsEnabled) {
  const email = normalizeEmail(emailInput);
  if (!validEmail(email)) throw new AuthError('Địa chỉ email không hợp lệ.');
  if (!validPassword(password)) throw new AuthError('Mật khẩu phải có từ 10 đến 128 ký tự.');
  if (!ROLES.includes(role)) throw new AuthError('Vai trò không hợp lệ.');
  if (typeof alertsEnabled !== 'boolean') throw new AuthError('Trạng thái nhận cảnh báo không hợp lệ.');
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) throw new AuthError('Email này đã có tài khoản.', 409);
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await derive(password, salt)).toString('hex');
  return { email, passwordHash: salt + ':' + hash, role, alertsEnabled };
}
function insertUser(data) {
  try {
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, role, active, alerts_enabled, created_at)
      VALUES (?, ?, ?, 1, ?, ?)
    `).run(data.email, data.passwordHash, data.role, Number(data.alertsEnabled), new Date().toISOString());
    return publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid));
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new AuthError('Email này đã có tài khoản.', 409);
    throw error;
  }
}
async function bootstrapAdmin(email, password) {
  if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
    throw new AuthError('Hệ thống đã có tài khoản. Hãy đăng nhập Admin để tạo tài khoản mới.', 409);
  }
  const data = await prepareNewUser(email, password, 'admin', true);
  return db.transaction(() => {
    if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) throw new AuthError('Hệ thống đã có tài khoản.', 409);
    return insertUser(data);
  })();
}
async function createUser(actorId, email, password, role = 'teacher', alertsEnabled = true) {
  assertAdmin(actorId);
  const data = await prepareNewUser(email, password, role, alertsEnabled);
  return db.transaction(() => {
    // Kiểm tra lại sau scrypt để tránh tạo tài khoản bằng quyền vừa bị thu hồi.
    assertAdmin(actorId);
    return insertUser(data);
  })();
}
function updateUser(actorId, userId, changes) {
  if (!Number.isSafeInteger(userId) || userId < 1) throw new AuthError('Tài khoản không hợp lệ.');
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw new AuthError('Dữ liệu không hợp lệ.');
  const keys = Object.keys(changes);
  if (!keys.length || keys.some(key => !['role', 'active', 'alertsEnabled'].includes(key))) {
    throw new AuthError('Chỉ được cập nhật vai trò, trạng thái và nhận cảnh báo.');
  }
  if ('role' in changes && !ROLES.includes(changes.role)) throw new AuthError('Vai trò không hợp lệ.');
  if ('active' in changes && typeof changes.active !== 'boolean') throw new AuthError('Trạng thái không hợp lệ.');
  if ('alertsEnabled' in changes && typeof changes.alertsEnabled !== 'boolean') throw new AuthError('Trạng thái nhận cảnh báo không hợp lệ.');

  return db.transaction(() => {
    assertAdmin(actorId);
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!existing) throw new AuthError('Không tìm thấy tài khoản.', 404);
    const role = changes.role ?? existing.role;
    const active = changes.active ?? Boolean(existing.active);
    const alerts = changes.alertsEnabled ?? Boolean(existing.alerts_enabled);
    if (actorId === userId && (role !== existing.role || active !== Boolean(existing.active))) {
      throw new AuthError('Không thể tự khóa hoặc thay đổi quyền của tài khoản đang đăng nhập.');
    }
    const revoke = role !== existing.role || active !== Boolean(existing.active);
    db.prepare('UPDATE users SET role = ?, active = ?, alerts_enabled = ? WHERE id = ?').run(role, Number(active), Number(alerts), userId);
    if (revoke) db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').run(userId);
    return { user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userId)), revoke };
  })();
}

function hashToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  return crypto.createHash('sha256').update(token).digest('hex');
}
async function login(emailInput, password) {
  const email = normalizeEmail(emailInput);
  if (!validEmail(email) || !validPassword(password)) return null;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const [salt, expected] = user ? user.password_hash.split(':') : [DUMMY_SALT, '0'.repeat(128)];
  const candidate = await derive(password, salt);
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (!user || expectedBuffer.length !== candidate.length || !crypto.timingSafeEqual(candidate, expectedBuffer)) return null;
  // Trạng thái có thể đổi trong lúc scrypt đang chạy.
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ? AND active = 1').get(user.id);
  if (!freshUser) return null;
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_MS;
  db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(hashToken(token), user.id, expiresAt);
  return { token, expiresAt, user: publicUser(freshUser) };
}
function getSession(token) {
  const tokenHash = hashToken(token);
  if (!tokenHash) return null;
  const row = db.prepare(`
    SELECT u.id, u.email, u.role, u.active, u.alerts_enabled, u.created_at, s.expires_at
    FROM auth_sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1
  `).get(tokenHash, Date.now());
  return row ? { tokenHash, expiresAt: row.expires_at, user: publicUser(row) } : null;
}
function revokeSession(tokenHash) {
  db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(tokenHash);
}
function requireAuth(req, res, next) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(req.get('Authorization') || '');
  const session = getSession(match?.[1]);
  if (!session) return res.status(401).json({ error: 'Vui lòng đăng nhập lại.' });
  req.session = session;
  req.user = session.user;
  next();
}

// Chống thử mật khẩu liên tục từ cùng IP (10 lần / 15 phút).
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
function loginLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  for (const [ip, item] of attempts) if (item.until <= now) attempts.delete(ip);
  let item = attempts.get(key);
  if (!item) {
    if (attempts.size >= 10000) return res.status(429).json({ error: 'Hãy thử lại sau.' });
    item = { count: 0, until: now + WINDOW_MS };
    attempts.set(key, item);
  }
  if (item.count >= 10) {
    res.setHeader('Retry-After', String(Math.ceil((item.until - now) / 1000)));
    return res.status(429).json({ error: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau 15 phút.' });
  }
  item.count++;
  next();
}

module.exports = { bootstrapAdmin, createUser, updateUser, listUsers, listAlertRecipients, AuthError, requireAdmin, login, getSession, revokeSession, requireAuth, loginLimit };
