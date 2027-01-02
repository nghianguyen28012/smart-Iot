# ClassMonitor – Hệ thống giám sát chất lượng không khí lớp học

**Phiên bản: V6.0 Final**  
**Nhóm 2 · Hệ thống nhúng thông minh và IoT · 076275**

## 1. Giới thiệu

ClassMonitor là mô hình IoT sử dụng ESP32 để giám sát các thông số môi trường trong lớp học, hỗ trợ điều khiển tự động đèn và quạt, cảnh báo khí qua email và tiết kiệm điện dựa trên tín hiệu chuyển động.

Người dùng có thể theo dõi dữ liệu và điều khiển thiết bị thông qua dashboard trên máy tính hoặc điện thoại trong cùng mạng với máy chủ. Phạm vi triển khai của đồ án là một phòng học.

## 2. Chức năng chính

| Chức năng | Mô tả |
|---|---|
| Giám sát môi trường | Nhiệt độ, độ ẩm, ánh sáng, trạng thái cảnh báo MQ135 |
| Thống kê | Biểu đồ và giá trị nhiệt độ, độ ẩm trung bình |
| Điều khiển tự động | Điều khiển đèn theo ánh sáng và quạt theo nhiệt độ |
| Điều khiển thủ công | Bật/tắt đèn và quạt từ dashboard trong chế độ MANUAL |
| Phát hiện hiện diện | HC-SR501; duy trì trạng thái hiện diện 180 giây |
| Tiết kiệm điện | Tắt đèn và quạt ở chế độ AUTO khi hết thời gian duy trì hiện diện |
| MANUAL có thời hạn | Cho phép điều khiển trong 300 giây khi phòng trống, sau đó tự trở về AUTO |
| Cảnh báo | Buzzer và email tự động khi MQ135 xác nhận vượt ngưỡng |
| Bảo mật | Đăng nhập, phân quyền Quản trị viên/Giáo viên và quản lý quyền nhận email |
| Giao diện | Dashboard hỗ trợ máy tính và điện thoại |

## 3. Phần cứng

| Linh kiện | Chức năng |
|---|---|
| ESP32 DevKit | Vi điều khiển trung tâm |
| DHT11 | Đo nhiệt độ và độ ẩm |
| MQ135 | Phát tín hiệu cảnh báo ngưỡng qua ngõ ra DO |
| LDR | Đo ánh sáng tương đối |
| HC-SR501 | Phát hiện chuyển động |
| Relay | Điều khiển đèn và quạt |
| Buzzer | Cảnh báo âm thanh |
| Nút nhấn | Chuyển đổi chế độ điều khiển |
| Quạt DC 12 V | Làm mát |
| Đèn | Chiếu sáng |
| LM2596 | Hạ điện áp nguồn |

## 4. Kiến trúc hệ thống

```mermaid
flowchart LR
    S["DHT11, LDR, MQ135, PIR"] --> E[ESP32]
    E --> A["Đèn, quạt, buzzer"]
    E <-->|MQTT| B[Mosquitto Broker]
    B <--> N[Backend Node.js]
    N <--> D[(SQLite)]
    N <--> W[React Dashboard]
    W <--> U["Quản trị viên / Giáo viên"]
    N --> M[Gmail SMTP]
    M --> P[Email trên điện thoại]
```

## 5. Công nghệ sử dụng

- Firmware: Arduino IDE, C/C++, ESP32.
- Kết nối: Wi-Fi, MQTT, Mosquitto Broker.
- Backend: Node.js, Express, SQLite.
- Frontend: React, Vite.
- Thông báo: Gmail SMTP.

## 6. Nguyên lý hoạt động

### 6.1. Chế độ AUTO

Khi PIR phát hiện chuyển động, ESP32 duy trì trạng thái hiện diện trong 180 giây. Mỗi tín hiệu chuyển động mới làm mới bộ đếm.

Khi phòng được xác định có hiện diện, hệ thống tự động điều khiển:

| Thiết bị | Điều kiện bật | Điều kiện tắt |
|---|---|---|
| Quạt | Nhiệt độ ≥ 25°C | Nhiệt độ ≤ 24°C |
| Đèn | LDR ≥ 700 ADC | LDR ≤ 600 ADC |

Khi hết thời gian duy trì hiện diện mà không ghi nhận chuyển động mới, chế độ AUTO tắt đèn và quạt để tiết kiệm điện.

### 6.2. Chế độ MANUAL

Người dùng có quyền điều khiển thiết bị có thể bật hoặc tắt đèn và quạt từ dashboard. Khi phòng không có hiện diện, chế độ MANUAL có thời hạn 300 giây rồi tự trở về AUTO.

### 6.3. Cảnh báo MQ135

ESP32 theo dõi trạng thái ngõ ra DO của MQ135. Khi đạt điều kiện cảnh báo, hệ thống phát âm thanh và backend gửi email cho các tài khoản được phép nhận cảnh báo.

Việc giám sát MQ135 và cảnh báo email không phụ thuộc vào trạng thái hiện diện PIR. Hệ thống không cắt toàn bộ nguồn giám sát khi phòng trống.

### 6.4. Quản lý tài khoản

- Quản trị viên cấp tài khoản, quản lý vai trò, trạng thái truy cập và quyền nhận email.
- Giáo viên sử dụng dashboard theo các quyền được cấp.
- Tài khoản nhận cảnh báo được lựa chọn trong phần quản lý tài khoản.

## 7. Cấu trúc repository

```text
.
├── firmware/
│   ├── secrets.example.h
│   └── SmartHome_V4/
│       ├── SmartHome_V4.ino
│       ├── PresenceV6.h
│       ├── NetworkV4.h
│       ├── AirD0.h
│       └── Actions.h
├── backend-dashboard/
│   ├── backend/
│   ├── frontend/
│   ├── Broker.ps1
│   └── Start-SmartHome-V4.bat
├── docs/
├── .gitignore
└── README.md
```

Các tên thư mục và file từ các phiên bản trước được giữ nguyên để duy trì tính tương thích. Phiên bản chức năng hiện tại là ClassMonitor V6.

## 8. Cài đặt và khởi động

### 8.1. Yêu cầu

- Arduino IDE, bộ board ESP32 và các thư viện được sử dụng trong firmware.
- Node.js và npm tương thích với các thư viện của dự án.
- Mosquitto MQTT Broker.
- ESP32, máy chủ và thiết bị truy cập dashboard kết nối mạng phù hợp.

### 8.2. Firmware ESP32

1. Mở `firmware/SmartHome_V4/SmartHome_V4.ino` trong Arduino IDE.
2. Sao chép `firmware/secrets.example.h` thành `firmware/SmartHome_V4/secrets.h`.
3. Điền cấu hình Wi-Fi và MQTT riêng, đồng thời đối chiếu sơ đồ chân với mã nguồn.
4. Chọn board và cổng serial phù hợp, sau đó nạp chương trình.

### 8.3. Backend và dashboard

1. Cấu hình MQTT Broker, tài khoản MQTT và quyền truy cập phù hợp.
2. Tạo `.env` trong thư mục backend theo file cấu hình mẫu và thiết lập của hệ thống.
3. Tạo `email.env` từ `email.env.example`, điền cấu hình Gmail SMTP và mật khẩu ứng dụng riêng.
4. Tạo tài khoản quản trị viên bằng `backend-dashboard/backend/create-admin.js` theo cách sử dụng được khai báo trong script.
5. Chạy file `backend-dashboard/Start-SmartHome-V4.bat` trên Windows sau khi cấu hình môi trường.

Có thể kiểm tra cài đặt email bằng `node test-email.js` từ thư mục backend sau khi cấu hình email và tài khoản nhận cảnh báo.

### 8.4. Truy cập dashboard

- Trên máy chạy dashboard: `http://localhost:5173`
- Trên điện thoại cùng mạng: `http://IP-MAY-CHU:5173`

Thay `IP-MAY-CHU` bằng IPv4 thực tế của máy chạy dashboard. Đăng nhập bằng tài khoản đã được cấp.

## 9. Bảo mật và dữ liệu

Không đưa mật khẩu Wi-Fi, MQTT, Gmail, file cấu hình riêng hoặc database chứa tài khoản và dữ liệu thực lên repository công khai. Các thông tin cấu hình phải được tạo riêng trên máy triển khai. File mẫu chỉ sử dụng giá trị minh họa.

## 10. Phạm vi và hạn chế

- Mô hình được thiết kế và kiểm thử cho một phòng học.
- HC-SR501 phát hiện chuyển động, không đếm số người và không bảo đảm nhận biết người ngồi bất động trong thời gian dài. Trạng thái hiện diện là kết quả suy luận từ tín hiệu PIR và bộ đếm thời gian.
- MQ135 sử dụng tín hiệu DO để cảnh báo theo ngưỡng thiết lập; mô hình không cung cấp nồng độ khí chính xác theo ppm hoặc chỉ số AQI đã hiệu chuẩn.
- Việc tiết kiệm điện tập trung vào điều khiển đèn và quạt, không ngắt toàn bộ nguồn cảm biến và ESP32.

## 11. Phiên bản chính thức

ClassMonitor V6.0 Final tích hợp giám sát môi trường, điều khiển thiết bị, phân quyền, cảnh báo email, phát hiện hiện diện, tiết kiệm điện và dashboard hỗ trợ điện thoại.

Đây là phiên bản được chọn để trình diễn và báo cáo đồ án.
