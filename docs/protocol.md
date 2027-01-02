# ClassMonitor V6 — Giao thức và dữ liệu

## 1. MQTT

Mosquitto TCP 1884 trong LAN; ESP32 kết nối vào IPv4 của laptop, backend cùng máy dùng `mqtt://127.0.0.1:1884`. Broker yêu cầu tài khoản riêng cho thiết bị và backend, có ACL phân tách quyền đọc/ghi. **Giữ nguyên tên topic cũ** vì firmware, broker và backend sử dụng chung hợp đồng này; tên sản phẩm ClassMonitor không làm đổi topic. Bản demo dùng TCP không TLS.

| Topic | Bên gửi | Payload | QoS / Retain |
|---|---|---|---|
| `smartHome/ESP32_01/state` | ESP32 | JSON phẳng, khoảng 2 giây hoặc khi trạng thái thay đổi | 0 / Không |
| `smartHome/ESP32_01/status` | ESP32 hoặc broker qua LWT | `online` / `offline` | online QoS 0; LWT QoS 1 / Có |
| `smartHome/ESP32_01/control` | Backend | Chuỗi lệnh chữ hoa | 0 / Không |

### Hợp đồng bản tin

`v:1` là phiên bản **hợp đồng JSON**, không phải số phiên bản sản phẩm.

Ví dụ bản tin quan sát ở phiên bản trước (giữ nguyên để đối chiếu dữ liệu nền, không phải bản tin PIR V6):

```json
{"v":1,"deviceId":"ESP32_01","temperature":32.5,"humidity":63.8,"ldr":411,"dark":false,"mq135":null,"mq135Valid":false,"airSensorMode":"DIGITAL","airAlert":false,"airStatus":"HIGH","fan":false,"led":false,"mode":"MANUAL","uptime":612}
```

- `temperature` và `humidity` có thể là số hoặc null khi lỗi đọc; không đổi null thành 0.
- `ldr` là ADC 0–4095; `dark` là cờ tối/sáng. `led`, `fan` là boolean; `mode` là AUTO/MANUAL.
- `uptime` tính bằng giây từ lúc thiết bị khởi động; khác với thời gian nhận bản tin tại backend.
- DIGITAL dùng `airStatus` (HIGH/PENDING/ALERT/UNKNOWN) và `airAlert`. `mq135=null`, `mq135Valid=false` vì không đo nồng độ khí bằng analog. ALERT khi LOW liên tục đủ 5 giây.
- MQ135 không phụ thuộc PIR và không tự bật quạt khi cảnh báo.

### Trường mở rộng V6

| Trường | Kiểu và ý nghĩa |
|---|---|
| `pir` | boolean, mức tín hiệu chuyển động tức thời |
| `occupied` | boolean, trạng thái hiện diện suy luận |
| `presenceReady` | boolean, PIR đã ổn định sau 60 giây |
| `presenceRemainingSec` | số nguyên 0–180, thời gian hiện diện còn lại |
| `manualOverride` | boolean, MANUAL có thời hạn |
| `manualOverrideRemainingSec` | số nguyên 0–300, thời gian MANUAL còn lại |
| `energySaving` | boolean, bằng `mode === AUTO && !occupied` |

Backend kiểm tra hợp đồng cũ bằng `check.cjs`; `presence-state.cjs` kiểm tra nhóm trường V6. Nếu nhóm mở rộng thiếu/sai, không sử dụng dữ liệu PIR nhưng vẫn xử lý trạng thái nền và MQ135 hợp lệ. Dashboard báo chưa có PIR V6 thay vì suy diễn phòng trống từ bản tin thiếu.

### Lệnh điều khiển

| Lệnh | Yêu cầu |
|---|---|
| AUTO, MANUAL | Chuyển chế độ |
| LED_ON, LED_OFF | Bật/tắt đèn khi MANUAL |
| FAN_ON, FAN_OFF | Bật/tắt quạt khi MANUAL |

MQTT gửi nguyên chuỗi, không bọc JSON. REST gửi JSON chứa `command`. Backend chỉ nhận lệnh khi có trạng thái trực tuyến, không có lệnh đang chờ và tải chưa ở trạng thái đích. Khi gửi thành công API trả 202; chỉ khi nhận state phù hợp mới thông báo CONFIRMED, nếu không quá 5 giây sẽ TIMEOUT. Lệnh có thể CANCELLED khi mất kết nối hoặc thiết bị trở về AUTO. Xác nhận trạng thái logic cần đối chiếu tải vật lý khi kiểm thử.

## 2. Giao tiếp dashboard

Backend HTTP/Socket.IO mặc định cổng 3001, Vite cổng 5173. Frontend lấy hostname từ địa chỉ trang hiện tại; cố định device ID ESP32_01. Sau đăng nhập, REST dùng Bearer token; Socket.IO dùng token trong handshake.

| Phương thức | Đường dẫn | Quyền / chức năng |
|---|---|---|
| POST | /api/auth/login | Công khai; email và password |
| GET | /api/auth/me | Có phiên hợp lệ; kiểm tra tài khoản |
| POST | /api/auth/logout | Có phiên; thu hồi phiên |
| GET | /api/devices/ESP32_01 | Admin/Giáo viên; snapshot |
| POST | /api/devices/ESP32_01/commands | Admin/Giáo viên; gửi lệnh |
| GET | /api/devices/ESP32_01/history?limit=100 | Admin/Giáo viên; lịch sử |
| GET | /api/devices/ESP32_01/events?limit=20 | Admin/Giáo viên; sự kiện |
| GET | /api/admin/users | Admin; danh sách tài khoản |
| POST | /api/admin/users | Admin; cấp tài khoản |
| PATCH | /api/admin/users/:id | Admin; role, active, alertsEnabled |
| GET | /api/admin/email/status | Admin; trạng thái cấu hình email, không trả mật khẩu |

Socket.IO sử dụng các sự kiện `device:state`, `device:availability`, `command:result`. Nếu không nhận state hợp lệ mới quá 8 giây khi đang online, backend chuyển stale và không dùng dữ liệu cũ để gửi cảnh báo.

## 3. Lưu trữ, thống kê và email

- SQLite `smarthome.db` lưu mẫu cảm biến khoảng 30 giây/lần, sự kiện, nhật ký lệnh, tài khoản/phiên và trạng thái gửi mail.
- Các trường PIR thời gian thực nằm trong RAM và state Socket.IO; backend ghi sự kiện chuyển trạng thái PIR/tiết kiệm điện/MANUAL, **không lưu bộ đếm vào từng bản ghi readings**.
- Dashboard lấy tối đa 100 mẫu readings và 20 sự kiện, cập nhật truy vấn lịch sử khoảng 15 giây/lần. Trung bình nhiệt độ/độ ẩm tính riêng trên các giá trị hữu hạn từ chính 100 mẫu này (bỏ null), không phải trung bình cả ngày.
- Email tự động chỉ ở LIVE, SMTP đã cấu hình và state mới xác nhận DIGITAL + ALERT + airAlert=true. Gửi riêng cho tài khoản active và alerts_enabled; không cần đang đăng nhập. Nếu cảnh báo còn tiếp diễn, nhắc sau 5 phút kể từ lần gửi thành công gần nhất; lần lỗi có thể thử lại sau tối thiểu 60 giây nếu vẫn cảnh báo. HIGH kết thúc đợt; bỏ qua state retained khi xét gửi mail.
- SMTP có thể báo đã chấp nhận email nhưng không bảo đảm thông báo điện thoại xuất hiện ngay; cần kiểm tra hộp thư và cài đặt Gmail.

Tham chiếu: `firmware/ClassMonitor_V6/`, `backend-dashboard/Broker.ps1`, `backend-dashboard/backend/server.js`, `auth.js`, `db.js`, `email-alerts.js`, `presence-state.cjs` và `frontend/src/App.jsx`.
