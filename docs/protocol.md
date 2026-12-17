
# TÀI LIỆU ĐẶC TẢ GIAO THỨC GIAO TIẾP (MQTT PROTOCOL)

* **Tên dự án:** IoT Smart Rack Environmental Monitoring & Control System
* **Nhóm:** Smart IoT
* **Phạm vi:** Giao tiếp giữa ESP32 DevKit V1 (Firmware) và Backend / Dashboard thông qua MQTT Broker
* **Trạng thái:** Đã đồng bộ theo phần cứng hiện tại
* **Ngày cập nhật:** 17/12/2026

---

## 1. Thông số kết nối MQTT chung

* **Giao thức:** MQTT v3.1.1 / v5.0 (TCP hoặc TLS)
* **Định dạng dữ liệu:** JSON (`UTF-8`)
* **Định danh thiết bị (`device_id`):** Chuỗi duy nhất cho mỗi phòng, mặc định cho mô hình demo là `rack-01`.
* **Tiền tố Topic (Prefix):** `smart-rack/{device_id}/...`

---

## 2. Danh sách MQTT Topics

| STT | Mục đích | Topic | Hướng truyền | QoS | Retain | Mô tả |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dữ liệu cảm biến & trạng thái | `smart-rack/{device_id}/telemetry` | ESP32 $\rightarrow$ Backend | 0 | `false` | Gửi định kỳ thông số môi trường và trạng thái thiết bị chấp hành |
| 2 | Lệnh điều khiển từ Dashboard | `smart-rack/{device_id}/control` | Backend $\rightarrow$ ESP32 | 1 | `false` | Gửi lệnh bật/tắt quạt, đèn, còi hoặc chuyển chế độ `AUTO` / `MANUAL` |
| 3 | Trạng thái kết nối (Online/Offline) | `smart-rack/{device_id}/status` | ESP32 $\rightarrow$ Backend | 1 | `true` | Báo trạng thái hoạt động của ESP32 (sử dụng MQTT LWT khi mất kết nối) |

---

## 3. Cấu trúc gói tin JSON

### 3.1. Topic `smart-rack/{device_id}/telemetry` (ESP32 $\rightarrow$ Backend)

Gửi định kỳ dữ liệu từ **DHT11** (`GPIO 4`), **MQ-135** (`GPIO 34`), **LDR** (`GPIO 35`) / **BH1750** (`GPIO 21/22`), trạng thái **Relay 1 / Relay 2** (`GPIO 26 / 25`), **Active Buzzer** (`GPIO 18`), chế độ từ **Push Button** (`GPIO 19`) / lệnh điều khiển, và cờ cảnh báo `alert`.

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

```

> **Ghi chú trường dữ liệu:**
> * `co2`: đọc từ cảm biến **MQ-135** (giá trị quy đổi ppm hoặc giá trị analog/chỉ số chất lượng không khí theo chuẩn thống nhất giữa Firmware và Backend).
> * `light`: giá trị lux (nếu dùng BH1750) hoặc giá trị ánh sáng quy đổi/ADC (nếu dùng module LDR).
> * `mode`: `"AUTO"` (tự động theo ngưỡng cảm biến) hoặc `"MANUAL"` (điều khiển tay từ Dashboard hoặc nút nhấn vật lý).
> 
> 

### 3.2. Topic `smart-rack/{device_id}/control` (Backend $\rightarrow$ ESP32)

Backend gửi lệnh điều khiển tới ESP32. Có thể gửi riêng từng trường muốn thay đổi để firmware chỉ cập nhật các khóa có mặt trong payload:

```json
{
  "mode": "MANUAL",
  "actuators": {
    "fan": "ON",
    "led": "ON",
    "buzzer": "OFF"
  }
}

```

### 3.3. Topic `smart-rack/{device_id}/status` (ESP32 $\rightarrow$ Backend)

Báo trạng thái kết nối của thiết bị với `retain: true`. Khi ESP32 kết nối thành công sẽ publish `"online"`; khi mất kết nối đột ngột, Broker tự phát Last Will and Testament (LWT) `"offline"`.

* **Khi kết nối / hoạt động bình thường:**

```json
{
  "device_id": "rack-01",
  "status": "online",
  "timestamp": 1765804800
}

```

* **Gói tin LWT khi rớt mạng / ngắt nguồn:**

```json
{
  "device_id": "rack-01",
  "status": "offline"
}

```

---

