// Chỉ gửi thư TEST ghi rõ không phải cảnh báo thật. Chạy trực tiếp trên máy chủ.
const { createMailer, errorCode } = require('./mail-service');
const { listAlertRecipients } = require('./auth');
const { db } = require('./db');

(async () => {
  let failures = 0;
  try {
    const mailer = createMailer();
    if (!mailer.ready) throw new Error(mailer.reason);
    const recipients = listAlertRecipients();
    if (!recipients.length) throw new Error('Không có tài khoản đang hoạt động và bật nhận email cảnh báo.');
    console.log('[EMAIL TEST] Đang kiểm tra kết nối Gmail SMTP…');
    try { await mailer.verify(); }
    catch (error) {
      console.error('[EMAIL TEST] Không xác thực/kết nối được SMTP: ' + errorCode(error));
      process.exitCode = 1;
      return;
    }
    console.log('[EMAIL TEST] SMTP xác thực thành công. Gửi thư thử tới ' + recipients.length + ' tài khoản.');
    for (const email of recipients) {
      // Kiểm tra lại quyền nhận trước khi gửi riêng cho mỗi tài khoản.
      if (!listAlertRecipients().includes(email)) continue;
      try {
        await mailer.send(email, {
          subject: '[ClassMonitor] KIỂM TRA EMAIL – Không phải cảnh báo thật',
          text: 'Đây là thư kiểm tra kết nối email tự động của ClassMonitor.\nKhông phải cảnh báo MQ135 thực tế.\nThời gian: ' + new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) + ' (giờ Việt Nam).\nNếu bạn nhận được email này, chức năng nhận thông báo đã kết nối.',
        });
        console.log('[EMAIL TEST] SMTP đã chấp nhận thư cho ' + email);
      } catch (error) {
        failures++;
        console.error('[EMAIL TEST] Gửi thất bại: ' + errorCode(error));
      }
    }
    console.log(failures ? 'Có thư thất bại. Kiểm tra kết nối và cấu hình.' : 'Hoàn tất. Kiểm tra hộp thư đến, Spam và thông báo Gmail trên điện thoại.');
    if (failures) process.exitCode = 1;
  } catch (error) {
    console.error('[EMAIL TEST] ' + error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
})();
