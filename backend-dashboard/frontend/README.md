# ClassMonitor V6 — Dashboard

Giao diện React + Vite cho mô hình giám sát môi trường một phòng học.

## Chức năng

- Đăng nhập; Admin quản lý tài khoản, Giáo viên theo dõi và điều khiển.
- Cảm biến thời gian thực, trạng thái kết nối, biểu đồ, sự kiện và trung bình nhiệt độ/độ ẩm trên các mẫu hữu hạn từ tối đa 100 mẫu dữ liệu lịch sử.
- PIR HC-SR501: trạng thái ổn định, hiện diện duy trì 180 giây, tiết kiệm điện và MANUAL có thời hạn 300 giây khi phòng trống.
- Điều khiển AUTO/MANUAL, bật/tắt đèn và quạt; chỉ cho phép thao tác thích hợp khi dữ liệu trực tuyến và không chờ lệnh.
- Trạng thái MQ135 và trạng thái cấu hình email trong quản lý tài khoản.

Frontend dùng `http://<hostname-trang>:3001` cho REST và Socket.IO, thiết bị ESP32_01. Phiên đăng nhập được lưu bằng sessionStorage của tab; API và Socket.IO đều xác thực tại backend. Không lưu bí mật Wi-Fi, MQTT hoặc SMTP ở frontend.

## Chạy trong môi trường phát triển

Khởi động đầy đủ theo [hướng dẫn vận hành](../../docs/van-hanh.md). Nếu backend/broker đã chạy, từ thư mục frontend:

```cmd
npm ci
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

- Laptop: http://localhost:5173
- Điện thoại cùng LAN: dùng địa chỉ Network do Vite hiển thị.

Các lệnh package có sẵn: `npm run build` và `npm run lint`. Không commit node_modules hoặc dist.

## Thành phần chính

| File | Vai trò |
|---|---|
| App.jsx | Đăng nhập, phiên, kết nối API/Socket.IO, biểu đồ và sự kiện |
| DashboardUI.jsx / DashboardV6.css | Giao diện thẻ cảm biến và điều khiển |
| PresencePanel.jsx / presence-view.mjs | Trạng thái PIR và đếm ngược |
| dashboard-stats.mjs | Thống kê chỉ đọc trên history |
| UserManagement.jsx | Cấp tài khoản, quyền, trạng thái truy cập và nhận email |

Xem [README chính](../../README.md) và [giao thức](../../docs/protocol.md).
