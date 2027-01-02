// Gmail SMTP; chỉ chạy trên Backend. Không trả thông tin xác thực ra API.
const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

function configFromFile() {
  let local = {};
  try {
    local = dotenv.parse(fs.readFileSync(path.join(__dirname, 'email.env')));
  } catch (error) {
    if (error.code !== 'ENOENT') return { error: 'Không đọc được email.env. Kiểm tra quyền truy cập file.' };
  }
  return {
    enabled: String(process.env.MAIL_ENABLED ?? local.MAIL_ENABLED ?? 'false').trim().toLowerCase() === 'true',
    user: String(process.env.SMTP_USER ?? local.SMTP_USER ?? '').trim(),
    password: String(process.env.SMTP_APP_PASSWORD ?? local.SMTP_APP_PASSWORD ?? '').replace(/\s/g, ''),
    port: Number(process.env.SMTP_PORT ?? local.SMTP_PORT ?? 465),
  };
}
function errorCode(error) {
  // Không log SMTP password, nội dung giao thức hay địa chỉ người nhận.
  const code = String(error?.code || 'SMTP_ERROR').replace(/[^A-Z0-9_]/gi, '').slice(0, 40);
  const response = Number(error?.responseCode);
  return code + (Number.isInteger(response) && response >= 400 && response < 600 ? ' / SMTP ' + response : '');
}
function createMailer() {
  const config = configFromFile();
  if (config.error) return { ready: false, reason: config.error };
  if (!config.enabled) return { ready: false, reason: 'Chưa bật MAIL_ENABLED trong email.env.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.user) || !/^[a-zA-Z0-9]{16}$/.test(config.password)) {
    return { ready: false, reason: 'Cần SMTP_USER và mật khẩu ứng dụng Google (16 ký tự) trong email.env.' };
  }
  if (![465, 587].includes(config.port)) return { ready: false, reason: 'SMTP_PORT chỉ hỗ trợ 465 hoặc 587.' };
  let nodemailer;
  try { nodemailer = require('nodemailer'); }
  catch { return { ready: false, reason: 'Chưa cài Nodemailer. Chạy npm.cmd install nodemailer trong backend.' }; }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port === 587,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 25000,
    dnsTimeout: 10000,
  });
  return {
    ready: true,
    reason: 'Đã nạp cấu hình SMTP; kết nối thực tế được kiểm tra bằng node test-email.js.',
    verify: () => transporter.verify(),
    async send(to, content) {
      const info = await transporter.sendMail({
        from: { name: 'ClassMonitor', address: config.user },
        to: { address: to, name: '' },
        subject: content.subject,
        text: content.text,
      });
      if (!Array.isArray(info.accepted) || !info.accepted.some(address => String(address).toLowerCase() === to.toLowerCase())) {
        throw Object.assign(new Error('SMTP không chấp nhận người nhận'), { code: 'RECIPIENT_REJECTED' });
      }
      return info;
    },
  };
}
module.exports = { createMailer, errorCode };
