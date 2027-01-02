# ClassMonitor V6 — Vận hành bản demo trên Windows

## 1. Giữ nguyên mô hình đang chạy

Nếu đang vận hành V6 ổn định trên máy, không cần nạp lại ESP32, cài lại dependency, tạo lại Admin hay thay database chỉ vì cập nhật tài liệu GitHub. Các tên file nội bộ được giữ để tương thích. Sketch trong repository đã được đồng bộ tên thư mục và file .ino thành `ClassMonitor_V6`; nội dung code giữ nguyên.

## 2. Cấu hình lần đầu trên máy mới

1. Cài Arduino IDE, bộ board ESP32, thư viện DHT và PubSubClient theo mã nguồn; Mosquitto x64, Node.js và npm trên laptop. Kết nối ESP32 và thiết bị truy cập với mạng phù hợp.
2. Mở [sketch ClassMonitor_V6.ino](../firmware/ClassMonitor_V6/ClassMonitor_V6.ino); tạo `secrets.h` cạnh sketch từ [mẫu](../firmware/secrets.example.h). Đặt `MQTT_HOST` thành IPv4 Wi-Fi laptop, giữ MQTT user thiết bị `esp32`. So khớp thông tin broker. Chỉ nạp code khi cần.
3. Mở CMD tại `backend-dashboard`. Lần đầu có thể chạy broker bằng lệnh dưới đây trong một cửa sổ riêng. Script tạo hai tài khoản MQTT `esp32` và `web`, giữ cấu hình tại thư mục người dùng ngoài repo. Nhập mật khẩu riêng cho mỗi tài khoản. Nếu broker đã hoạt động và cấu hình đúng, dùng lại, không khởi động trùng.

```cmd
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ".\Broker.ps1"
```

Sau khi broker chạy, tiếp tục các bước còn lại ở CMD khác trong backend-dashboard.
4. Tạo cấu hình backend từ mẫu tại cấp `backend-dashboard`, không phải bên trong firmware:

```cmd
copy .env.example backend\.env
notepad backend\.env
```

Đặt `DATA_SOURCE=live`, `MQTT_URL=mqtt://127.0.0.1:1884` khi broker cùng máy, `MQTT_USERNAME=web`, mật khẩu tương ứng và giữ `DEVICE_ID=ESP32_01`. Backend mặc định cổng 3001. Đừng ghi thông tin thật lên Git.

5. Từ thư mục backend, chuẩn bị cấu hình email (tách riêng mật khẩu đăng nhập dashboard):

```cmd
cd backend
copy email.env.example email.env
notepad email.env
```

Điền `MAIL_ENABLED=true`, `SMTP_USER` và `SMTP_APP_PASSWORD` phù hợp, `SMTP_PORT=465` theo mẫu (code cũng hỗ trợ 587). Nếu chưa dùng email, tắt MAIL_ENABLED. Không commit email.env. Khi cài lại từ đầu, chạy `npm ci` trong backend để có dependencies; nếu better-sqlite3 cần biên dịch native, kiểm tra Python, MSVC và Windows SDK phù hợp.

6. **Chỉ khi database chưa có tài khoản**, tại backend chạy:

```cmd
node create-admin.js
```

Script hỏi email, mật khẩu (10–128 ký tự) và xác nhận tương tác trong CMD. Nếu database đã có người dùng, dùng Admin hiện hữu. Admin cấp các tài khoản sau trong mục Quản lý tài khoản, chọn vai trò, trạng thái Hoạt động và quyền nhận email.

7. Quay lại `backend-dashboard`, chạy `Start-SmartHome-V4.bat`. Tên script được giữ nguyên từ V4, nhưng khởi động mã nguồn V6 trong các thư mục backend/frontend hiện tại. Lần đầu cần Internet để cài thư viện từ package-lock.json. Script kiểm tra SQLite, broker 1884 và khởi động dashboard cổng 5173; không khởi động trùng.

## 3. Mỗi lần trình diễn

1. Bật điểm phát Wi-Fi và mô hình. Xem IPv4 Wi-Fi của laptop bằng `ipconfig` và dùng đúng địa chỉ hiển thị Network trong cửa sổ Vite. Nếu broker IP thay đổi, ESP32 có hỗ trợ Serial Monitor 115200 baud, New Line, lệnh `IP x.x.x.x`, `SHOW`, `RESETIP`. Chỉ thao tác với cổng Serial khi kết nối được USB phù hợp; không thay đổi dây/nguồn chỉ để mở Serial khi hệ thống đang chạy.
2. Chạy script khởi động một lần. Xác nhận các dịch vụ broker 1884, backend 3001, frontend 5173.
3. Trên laptop mở `http://localhost:5173`; trên điện thoại cùng mạng mở `http://IP-MAY-CHU:5173` bằng IPv4 hiện tại. Đăng nhập bằng tài khoản được cấp.
4. Kiểm tra trạng thái trực tuyến, dữ liệu cảm biến và bộ đếm PIR. Chờ PIR ổn định khoảng 60 giây sau khi cấp nguồn thiết bị.
5. AUTO: kiểm tra có chuyển động → giữ hiện diện 180 giây → quạt/đèn theo ngưỡng → khi hết hiện diện tắt tải. MANUAL: khi trống, hiển thị thời hạn 300 giây; hết hạn về AUTO. Màn hình thống kê sử dụng tối đa 100 mẫu lịch sử và loại giá trị thiếu.
6. MQ135: giám sát cả khi phòng trống. Xác nhận trạng thái ALERT và cảnh báo email từ tài khoản đã bật quyền nhận. Khi cần kiểm tra riêng SMTP, chạy `node test-email.js` ở backend (gửi thư TEST thật, không giả làm cảnh báo; chỉ chạy khi muốn gửi tới các tài khoản đang hoạt động được bật nhận email).
7. Khi kết thúc, dừng các dịch vụ đang chạy bằng Ctrl+C trong từng cửa sổ.

## 4. Xử lý lỗi

| Hiện tượng | Kiểm tra |
|---|---|
| Local mở được, Network không mở | IPv4 mới từ ipconfig và Vite; cùng mạng; quyền firewall đối với cổng 5173/3001. Không dùng lại IP cũ hoặc mở dịch vụ ra Internet |
| Mở web nhưng không đăng nhập được | Backend cổng 3001, tài khoản active, phiên cũ; Admin đã tồn tại chưa |
| Web có dữ liệu MOCK | Đặt DATA_SOURCE=live và khởi động lại backend; MOCK không gửi email tự động và dùng mẫu cũ thiếu PIR |
| Dữ liệu đứng yên | Broker, trạng thái ESP32, MQTT topic; quá 8 giây chưa có dữ liệu mới sẽ báo stale nếu trước đó online |
| PIR chưa sẵn sàng hoặc không thấy dữ liệu | Chờ 60 giây; kiểm tra firmware V6 và state MQTT đủ trường mở rộng; PIR LOW không ngay lập tức đồng nghĩa phòng trống |
| Đèn/quạt không nhận lệnh tay | Chuyển MANUAL, kiểm tra thiết bị online và không có lệnh đang chờ; khi hết thời hạn tự về AUTO |
| MQ135 hiển thị thiếu hoặc UNKNOWN | Kiểm tra airSensorMode/airStatus/airAlert, dây DO và ngưỡng trên mô hình; không dùng trường analog làm ppm |
| Không có email | LIVE, ALERT được xác nhận, state mới, cấu hình Gmail SMTP, tài khoản active + quyền nhận email; kiểm tra hộp thư/spam và log. Admin có thể xem trạng thái cấu hình; dùng test-email khi muốn gửi thử |
| npm ci lỗi native SQLite | Kiểm tra Python và công cụ MSVC/Windows SDK nếu quá trình cài yêu cầu biên dịch; giữ database hiện hữu |

Cấu hình riêng và database `smarthome.db` chỉ ở máy triển khai. Không dùng thư mục ZIP/repository công khai thay thế trực tiếp bản V6 đang chạy ổn định.
