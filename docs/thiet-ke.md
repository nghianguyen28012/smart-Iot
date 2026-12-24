# G • Phân tích yêu cầu và thiết kế IoT

## Phạm vi

Người dùng giám sát môi trường một phòng trên điện thoại, điều khiển đèn và quạt tại chỗ hoặc qua mạng nội bộ. Người vận hành cấu hình broker, khởi động dịch vụ và xem lịch sử. Quạt AUTO chỉ dựa vào nhiệt độ DHT11. MQ135 điều khiển cảnh báo độc lập. SQLite lưu dữ liệu cảm biến và sự kiện để người dùng xem lại trên điện thoại. Nhóm đã được giảng viên đồng ý điều chỉnh phạm vi sang phòng thông minh.

|Yêu cầu|Tiêu chí kiểm tra|Ca thử|
|---|---|---|
|FR01 Giám sát môi trường|Điện thoại có nhiệt độ, độ ẩm, ADC và trạng thái khí|01,02,09,10|
|FR02 Điều khiển tự động|Có vùng trễ cho đèn và quạt|03–06|
|FR03 Điều khiển thủ công|Nút và web điều khiển đúng tải|07,08,11,12|
|FR04 Lịch sử|Đọc được bản ghi trước khi khởi động lại|17|
|NFR01 Phục hồi|Có điều khiển cục bộ, tự kết nối lại|13,14|
|NFR02 Xác thực|Broker từ chối tài khoản không hợp lệ|16|
|NFR03 Khả năng quan sát|Dữ liệu khoảng 2 giây, nhận biết lỗi đọc|02,15|
|NFR04 Triển khai|Khởi động một laptop, giao diện trên điện thoại|01,18|

|FR05 Biểu đồ và sự kiện|Hiển thị tối đa 100 mẫu nhiệt độ, độ ẩm gần nhất và 20 sự kiện mới nhất|19|

## Quy trình

```mermaid
flowchart TD
 A[Khởi tạo ESP32] --> B[Đọc cảm biến và nút]
 B --> C{Chế độ}
 C -->|AUTO| D[Áp dụng vùng trễ]
 C -->|MANUAL| E[Áp dụng lệnh hợp lệ]
 D --> F[Cập nhật tải và báo cáo]
 E --> F
 F --> B
 B --> G[Kiểm tra D0 độc lập]
 G --> H{Kích liên tục đủ 5 giây?}
 H -->|Có| I[Cảnh báo]
 H -->|Chưa| J[HIGH hoặc PENDING]
```

## Mô hình miền

```mermaid
erDiagram
 PHONG ||--|| ESP32 : "được giám sát bởi"
 ESP32 ||--|{ CAM_BIEN : "đọc"
 ESP32 ||--|{ THIET_BI : "điều khiển"
 ESP32 ||--o{ BAN_GHI : "phát"
 NGUOI_DUNG ||--o{ LENH : "gửi"
 ESP32 ||--o{ LENH : "nhận"
 BAN_GHI ||--o| CANH_BAO : "phản ánh"
```

## Mô hình thông tin và dịch vụ

Thiết bị được định danh bằng deviceId. Một bản ghi chứa cảm biến, trạng thái tải, cảnh báo, chế độ và uptime. Thời gian nhận tại máy chủ cần phân biệt với uptime. Chi tiết kiểu dữ liệu và lệnh trong protocol.md. Đây là mô hình khái niệm, Lược đồ lưu trữ phụ thuộc vào db.js.

|Dịch vụ|Đầu vào|Đầu ra|Trường hợp cần xử lý|
|---|---|---|---|
|Thu thập|DHT11, ADC, D0|state|Đọc lỗi, dữ liệu thiếu|
|Điều khiển|Nút hoặc control|Trạng thái mới|Lệnh tay ở AUTO|
|Cảnh báo|D0 và thời lượng|Còi và airStatus|Kích ngắn|
|Giám sát kết nối|status và thời gian nhận|Online/offline|Dữ liệu cũ|
|Tra cứu|Yêu cầu từ web|Lịch sử SQLite|Chưa có bản ghi|

## Kiến trúc và góc nhìn vận hành

```mermaid
flowchart LR
 subgraph MoHinh[Mô hình]
 S[Cảm biến] --> E[ESP32]
 E --> R[Relay và còi]
 end
 subgraph Laptop
 M[Mosquitto] <--> B[Node.js]
 B <--> D[(SQLite)]
 V[Vite]
 end
 E <-->|MQTT 1884| M
 V -->|5173| P[Web điện thoại]
 P <-->|HTTP và Socket.IO 3001| B
```

Góc nhìn chức năng gồm cảm nhận, xử lý tại chỗ, truyền tin, lưu trữ, trình bày và điều khiển. Điện thoại phát hotspot và mở web. Khi laptop dừng, các chức năng mạng và lịch sử gián đoạn. Khi đổi IP laptop, cập nhật địa chỉ broker trên ESP32 và URL web. Phân loại IoT Level cần đối chiếu slide Chương 3 với mô hình một nút xử lý cục bộ và một máy chủ LAN.
