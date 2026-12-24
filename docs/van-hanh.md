# Vận hành bản demo trên Windows

## Cấu hình ban đầu

1. Kết nối laptop và ESP32 vào cùng điểm phát WiFi 2,4 GHz. Máy chạy demo dùng Mosquitto, Node.js và npm. Dự án dùng SQLite qua better-sqlite3.
2. Tạo secrets.h cạnh sketch theo [mẫu firmware](../firmware/secrets.example.h). Đặt MQTT_HOST bằng IPv4 WiFi của laptop. Đặt thông tin tài khoản esp32 khớp broker.
3. Tạo .env cạnh server.js theo [mẫu backend](../backend-dashboard/.env.example). Tài khoản web có mật khẩu riêng. DATA_SOURCE=live dùng thiết bị thật. Khi backend và broker cùng laptop, MQTT_URL=mqtt://127.0.0.1:1884.
4. Giữ Broker.ps1, Start-SmartHome-V4.bat và hai thư mục backend, frontend cùng cấp trên máy demo. Lần đầu cần Internet để cài thư viện. Nếu phải biên dịch better-sqlite3, kiểm tra Python, MSVC x64 và Windows SDK.

## Mỗi lần trình diễn

1. Bật điểm phát và mô hình. Kiểm tra IPv4 WiFi của laptop bằng ipconfig. Khi địa chỉ thay đổi, trong Serial Monitor V4 chọn 115200 baud và New Line. Gửi IP, dấu cách và địa chỉ mới, sau đó gửi SHOW để kiểm tra.
2. Mở Start-SmartHome-V4.bat một lần. Kiểm tra broker cổng 1884, backend live cổng 3001, Vite cổng 5173. Tránh chạy hai backend cùng mã máy khách.
3. Mở địa chỉ Network của Vite trên điện thoại. Kiểm tra uptime tăng và so sánh với trạng thái thực sau khi điều khiển trong MANUAL.
4. Khi kết thúc, dừng từng dịch vụ bằng Ctrl+C.

## Phân biệt lỗi

|Hiện tượng|Kiểm tra|
|---|---|
|Laptop mở được trang nhưng điện thoại không mở được|Địa chỉ Network, kết nối LAN và quyền truy cập cổng web|
|Web chạy nhưng dữ liệu đứng yên|Chế độ live, cổng 3001, kết nối broker và bản tin state mới|
|MQ135 hiển thị thiếu dữ liệu|Kiểm tra airSensorMode, airStatus và airAlert. Kênh analog bị bỏ trống trong DIGITAL.|

Chỉ đưa cấu hình mẫu lên Git. Các mật khẩu thật và cơ sở dữ liệu cục bộ được giữ riêng.
