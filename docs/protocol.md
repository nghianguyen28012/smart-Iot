# TÀI LIỆU ĐẶC TẢ GIAO THỨC GIAO TIẾP (MQTT PROTOCOL)

- **Tên dự án:** IoT Smart Rack Environmental Monitoring & Control System
- **Nhóm:** Smart IoT
- **Phạm vi:** Giao tiếp giữa ESP32 (Firmware) và Backend / Dashboard thông qua MQTT Broker
- **Trạng thái:** Chốt định dạng giao tiếp
- **Ngày cập nhật:** 15/12/2026

---

## 1. Thông số kết nối MQTT chung

- **Giao thức:** MQTT v3.1.1 / v5.0 (TCP hoặc TLS)
- **Định dạng dữ liệu:** JSON (`UTF-8`)
- **Định danh thiết bị (`device_id`):** Chuỗi duy nhất cho mỗi tủ, mặc định cho mô hình demo là `rack-01`.
- **Tiền tố Topic (Prefix):** `smart-rack/{device_id}/...`

---

## 2. Danh sách MQTT Topics

| STT | Mục đích | Topic | Hướng truyền | QoS | Retain | Mô tả |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Dữ liệu cảm biến & trạng thái | `smart-rack/{device_id}/telemetry` | ESP32 $\rightarrow$ Backend | 0 | `false` | Gửi định kỳ thông số môi trường và trạng thái thiết bị chấp hành |
| 2 | Lệnh điều khiển từ Dashboard | `smart-rack/{device_id}/control` | Backend $\rightarrow$ ESP32 | 1 | `false` | Gửi lệnh bật/tắt quạt, đèn, còi hoặc chuyển chế độ AUTO/MANUAL |
| 3 | Trạng thái kết nối (Online/Offline) | `smart-rack/{device_id}/status` | ESP32 $\rightarrow$ Backend | 1 | `true` | Báo trạng thái hoạt động của ESP32 (hỗ trợ MQTT LWT) |

---

## 3. Cấu trúc gói tin JSON

### 3.1. Topic `telemetry` (ESP32 $\rightarrow$ Backend)
Gửi đầy đủ giá trị đọc từ các cảm biến (DHT11/DHT22, LDR/BH1750, MQ-135/MQ-2) và trạng thái thực tế của Relay, Còi, Nút nhấn chế độ.

```json
{
  "device_id": "rack-01",
  "timestamp": 1765804800,
  "sensors": {
    "temperature": 29.5,
    "humidity": 65.0,
    "light": 420,
    "co2": 580
  },
  "actuators": {
    "fan": "ON",
    "led": "OFF",
    "buzzer": "OFF"
  },
  "mode": "AUTO",
  "alert": false
}
