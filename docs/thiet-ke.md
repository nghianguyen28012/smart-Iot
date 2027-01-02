# ClassMonitor V6 — Phân tích yêu cầu và thiết kế IoT

## 1. Phạm vi và vai trò

Hệ thống giám sát môi trường **một phòng học**, điều khiển đèn và quạt làm mát, cảnh báo tín hiệu MQ135 và tiết kiệm điện dựa trên hiện diện suy luận từ PIR. Không mở rộng thành quản lý nhiều phòng.

- **Quản trị viên:** đăng nhập, theo dõi dữ liệu, điều khiển, tra cứu lịch sử, cấp tài khoản, thay đổi vai trò/trạng thái truy cập/quyền nhận email. Không thể tự khóa hoặc đổi vai trò của tài khoản đang sử dụng.
- **Giáo viên:** đăng nhập, giám sát, xem lịch sử và điều khiển thiết bị theo chế độ; không có chức năng quản lý tài khoản.
- **Người vận hành:** cài đặt ESP32, broker, backend và dashboard; khởi động và theo dõi nhật ký dịch vụ.
- **Thiết bị ESP32:** chạy logic cục bộ; dữ liệu/lệnh được truyền qua MQTT.

## 2. Yêu cầu theo mã nguồn V6

Giữ mã và liên hệ ca thử cũ để truy vết. Bảng là đặc tả thiết kế, không phải biên bản PASS/FAIL mới.

| Yêu cầu | Tiêu chí đối chiếu | Liên hệ hồ sơ cũ |
|---|---|---|
| FR01 Giám sát | Điện thoại hiển thị nhiệt độ, độ ẩm, ADC, trạng thái khí | TC01, TC02, TC09, TC10 |
| FR02 AUTO | Đèn/quạt theo vùng trễ khi có hiện diện; tắt khi hết hiện diện | TC03–TC06 kiểm tra logic ngưỡng trước PIR |
| FR03 MANUAL | Nút nhấn và web điều khiển tải trong MANUAL | TC07, TC08, TC11, TC12 |
| FR04 Lịch sử | Tra cứu bản ghi/sự kiện SQLite | TC17 |
| FR05 Biểu đồ | Tối đa 100 mẫu và 20 sự kiện | TC19 |
| FR06 Hiện diện | PIR ổn định 60 giây, giữ 180 giây và làm mới khi có HIGH | Chức năng V6 |
| FR07 Tiết kiệm điện / MANUAL | AUTO phòng trống tắt tải; MANUAL khởi đầu khi trống có hạn 300 giây | Chức năng V6 |
| FR08 Đăng nhập và phân quyền | Admin/Giáo viên; kiểm tra quyền tại API; cấp tài khoản, khóa và quyền nhận mail | Chức năng xác thực bổ sung |
| FR09 Email | Cảnh báo được xác nhận ở LIVE; gửi tới tài khoản đang hoạt động và bật mail | Chức năng email bổ sung |
| FR10 Thống kê | Trung bình nhiệt độ/độ ẩm của mẫu hợp lệ cùng tập biểu đồ | Chức năng V6 |
| NFR01 Phục hồi | Điều khiển cục bộ khi mất mạng; kết nối lại | TC13, TC14 |
| NFR02 Bảo mật | Broker xác thực/ACL; xác thực API và Socket.IO; không công khai bí mật | TC16 chỉ phản ánh broker trong hồ sơ cũ |
| NFR03 Quan sát | Dữ liệu mới khoảng 2 giây; hiển thị lỗi/thiếu dữ liệu | TC02, TC15 |
| NFR04 Triển khai | Một laptop chạy các dịch vụ; truy cập điện thoại trong LAN | TC01, TC18 |

Không suy rộng kết quả ca thử cũ sang các chức năng bổ sung. Xem hồ sơ không sửa tại [kiem-thu.md](kiem-thu.md), [ket-qua.csv](ket-qua.csv), [do-tre.csv](do-tre.csv).

## 3. Kiến trúc

```mermaid
flowchart LR
 subgraph MODEL["Mô hình lớp học"]
  DHT[DHT11] --> E[ESP32]
  LDR[LDR] --> E
  GAS[MQ135 DO] --> E
  PIR[HC-SR501] --> E
  BTN[Nút nhấn] --> E
  E --> R[Relay đèn và quạt]
  E --> Z[Buzzer]
 end
 subgraph LAPTOP["Máy chủ Windows"]
  M[Mosquitto] <-->|MQTT| B[Backend Node.js]
  B <--> S[(SQLite)]
  V[Vite / React]
 end
 E <-->|MQTT 1884| M
 V -->|HTTP 5173| P[Web điện thoại / máy tính]
 P <-->|HTTP và Socket.IO 3001| B
 B --> SM[Gmail SMTP]
 SM --> EMAIL[Email tài khoản nhận cảnh báo]
```

ESP32 tự điều khiển tại chỗ. Backend tiếp nhận/kiểm tra state, lưu dữ liệu, xử lý lệnh, tài khoản và email. Frontend không kết nối broker trực tiếp. Nếu laptop hoặc Wi-Fi không hoạt động, điều khiển tại chỗ vẫn được thiết kế hoạt động; dashboard, lịch sử mới từ thiết bị và email có thể gián đoạn.

## 4. Luồng xử lý firmware

```mermaid
flowchart TD
 A["Khởi động AUTO, đèn/quạt tắt"] --> B["Vòng lặp: xử lý PIR, nút, DHT11, LDR và D0"]
 B --> C{"PIR đã ổn định 60 giây?"}
 C -->|Chưa| D["Chưa ghi nhận hiện diện"]
 C -->|Rồi| E{"PIR HIGH?"}
 E -->|Có| F["occupied = true; làm mới 180 giây"]
 E -->|Không| G{"Hết 180 giây từ HIGH cuối?"}
 G -->|Có| H["occupied = false"]
 G -->|Không| I["Giữ trạng thái hiện diện"]
 D --> J{"Chế độ hiện tại?"}
 F --> J
 H --> J
 I --> J
 J -->|AUTO| K{"Có hiện diện?"}
 K -->|Có| L["Điều khiển đèn/quạt theo ngưỡng"]
 K -->|Không| M["Tắt đèn và quạt"]
 J -->|MANUAL| N{"MANUAL có thời hạn?"}
 N -->|Có| O{"Đủ 300 giây?"}
 N -->|Không| P{"Đã mất hiện diện?"}
 O -->|Có| Q["Trở về AUTO"]
 O -->|Chưa| R["Chấp nhận lệnh tay hợp lệ"]
 P -->|Có| Q
 P -->|Không| R
 Q --> K
 L --> S["Báo cáo state khi thay đổi hoặc đến kỳ"]
 M --> S
 R --> S
 S --> B
```

Nút giữ 3 giây hoặc lệnh MQTT đổi AUTO/MANUAL. Khi yêu cầu MANUAL lúc phòng trống hoặc PIR chưa ổn định, ESP32 bắt đầu thời hạn 300 giây. Nếu có chuyển động trở lại trong thời hạn này, bộ đếm MANUAL vẫn tiếp tục đến hạn. Khi MANUAL bắt đầu trong trạng thái có hiện diện thì không có thời hạn 300 giây riêng; chuyển sang AUTO khi mất hiện diện. Tác vụ MQTT độc lập với vòng lặp.

```mermaid
flowchart LR
 A[Đọc MQ135 DO qua ADC] --> B{"LOW liên tục đủ 5 giây?"}
 B -->|Không| C["HIGH / PENDING / UNKNOWN"]
 B -->|Có| D["ALERT và buzzer"]
 D --> E["State MQTT mới"]
 E --> F{"LIVE, SMTP sẵn sàng, state hợp lệ?"}
 F -->|Có| G["Tài khoản active + nhận cảnh báo"]
 G --> H["Gửi email riêng, nhắc lại đối với cảnh báo kéo dài"]
 F -->|Không| I["Không gửi email tự động"]
```

Luồng MQ135 luôn được xử lý độc lập với hiện diện và chế độ điều khiển. Quạt AUTO dựa vào hiện diện và nhiệt độ, không tự bật vì MQ135.

## 5. Mô hình thông tin và bảo mật

SQLite sử dụng các nhóm bảng thực tế sau:

| Bảng | Vai trò |
|---|---|
| readings | Mẫu cảm biến, tải, chế độ, uptime và thời gian nhận |
| events | Cảnh báo, lệnh/chế độ thay đổi, hiện diện, trạng thái kết nối và email |
| command_log | Mã yêu cầu, người gửi, lệnh, thời điểm và kết quả |
| users | Email, password_hash, role, active, alerts_enabled |
| auth_sessions | Token băm, liên kết users, thời hạn phiên |
| mail_alert_episodes | Đợt cảnh báo theo thiết bị |
| mail_alert_delivery | Theo dõi lần gửi/thử gửi theo thiết bị và người nhận |

Không thay đổi cơ sở dữ liệu cũ; trạng thái PIR mở rộng là dữ liệu thời gian thực, chỉ các biến cố được ghi vào events. Thời gian cho biểu đồ được hiển thị theo giờ Việt Nam; thống kê tính trên các mẫu hợp lệ, không suy diễn giá trị thiếu thành 0.

Mật khẩu tài khoản được băm dùng scrypt, phiên token ngẫu nhiên 12 giờ; backend băm token trước khi lưu và kiểm tra phiên trên REST/Socket.IO. Admin đổi quyền/trạng thái sẽ thu hồi phiên liên quan. API đăng nhập giới hạn lần thử theo IP. MQTT dùng tài khoản và ACL riêng. Bản demo LAN chưa có HTTPS/TLS cho HTTP/MQTT; không coi đây là dịch vụ công khai sẵn sàng triển khai Internet.

## 6. Liên kết tài liệu

- [BOM, GPIO và ngưỡng](bom-spec.md)
- [MQTT, API và dữ liệu](protocol.md)
- [Hướng dẫn vận hành](van-hanh.md)
- [Hồ sơ kiểm thử đã có](kiem-thu.md)

Các sơ đồ trên mô tả thiết kế đối chiếu từ code V6, không phải minh chứng thử nghiệm hay sơ đồ dây thi công.
