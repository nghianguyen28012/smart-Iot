# Giao tiếp V4

Mosquitto TCP 1884 trong LAN. ESP32 dùng IPv4 laptop. Backend cùng máy dùng 127.0.0.1. Tên topic phân biệt chữ hoa. Không ghi nhận TLS trong bản demo.

|Topic|Bên gửi|Payload|Retain dự kiến|
|---|---|---|---|
|smartHome/ESP32_01/state|esp32|JSON phẳng, khoảng 2 giây và khi thay đổi|Không|
|smartHome/ESP32_01/status|esp32 hoặc broker qua LWT|online hoặc offline dạng văn bản|Có|
|smartHome/ESP32_01/control|web|Một lệnh chữ hoa|Không|

Ví dụ từ bản tin quan sát được

```json
{"v":1,"deviceId":"ESP32_01","temperature":32.5,"humidity":63.8,"ldr":411,"dark":false,"mq135":null,"mq135Valid":false,"airSensorMode":"DIGITAL","airAlert":false,"airStatus":"HIGH","fan":false,"led":false,"mode":"MANUAL","uptime":612}
```

- v là phiên bản JSON. uptime tính bằng giây. temperature và humidity là số °C và % hoặc null khi đọc lỗi. Không đổi null thành 0. ldr là ADC, dark là cờ tối.
- DIGITAL dùng airStatus và airAlert. mq135=null và mq135Valid=false phản ánh kênh analog không dùng. HIGH chưa kích, PENDING chờ, ALERT sau khoảng 5 giây kích liên tục. Khi thiếu dữ liệu, hiển thị chưa xác định. Không suy ra nồng độ khí.
- AUTO và MANUAL đổi chế độ. LED_ON, LED_OFF, FAN_ON, FAN_OFF áp dụng ở MANUAL. Gửi nguyên chuỗi, không bọc JSON. led và fan là boolean. Chỉ xác nhận sau bản tin state phù hợp, kiểm tra tải thực riêng.
- K kiểm tra QoS từng hướng, retain và LWT trên mã cuối. Backend Express và Socket.IO cổng 3001. React lấy hostname từ trang hiện tại. Vite cổng 5173. Đối chiếu API, tên sự kiện, bảng SQLite với server.js, App.jsx và db.js trước khi nộp.
