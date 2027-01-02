// Chạy bằng node create-admin.js trên máy chạy Backend. Không có đăng ký công khai.
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');
const { bootstrapAdmin } = require('./auth');
const { db } = require('./db');

let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  }
});
output.isTTY = process.stdout.isTTY;
output.columns = process.stdout.columns;
const rl = readline.createInterface({
  input: process.stdin, output, terminal: Boolean(process.stdin.isTTY)
});
async function hiddenQuestion(prompt) {
  process.stdout.write(prompt);
  muted = true;
  try { return await rl.question(''); }
  finally { muted = false; process.stdout.write('\n'); }
}
rl.on('SIGINT', () => { rl.close(); process.stdout.write('\nĐã hủy.\n'); process.exit(1); });

(async () => {
  try {
    if (!process.stdin.isTTY) throw new Error('Hãy chạy lệnh này trực tiếp trong CMD hoặc Terminal.');
    if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
      console.log('Hệ thống đã có tài khoản. Hãy đăng nhập Admin để tạo tài khoản mới.');
      return;
    }
    console.log('\n=== TẠO TÀI KHOẢN ADMIN CLASSMONITOR ===');
    const email = await rl.question('Email nhận cảnh báo: ');
    const password = await hiddenQuestion('Mật khẩu (từ 10 ký tự, không hiển thị): ');
    const confirm = await hiddenQuestion('Nhập lại mật khẩu: ');
    if (password !== confirm) throw new Error('Hai mật khẩu không trùng khớp.');
    const user = await bootstrapAdmin(email, password);
    console.log('Tạo tài khoản thành công: ' + user.email);
    console.log('Hãy đăng nhập bằng email và mật khẩu vừa đặt.');
  } catch (error) {
    console.error('Không thể tạo tài khoản: ' + error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    db.close();
  }
})();
