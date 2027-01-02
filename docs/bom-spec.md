# ClassMonitor V6 — Đặc tả phần cứng

Phạm vi: một phòng học. Bảng dưới đây giữ danh sách linh kiện của mô hình trước, bổ sung HC-SR501 và đối chiếu chân tín hiệu theo `firmware/ClassMonitor_V6/ClassMonitor_V6.ino`. Sơ đồ nối nguồn, thông số linh kiện và ảnh lắp ráp phải được đối chiếu với mô hình thật; đây không phải sơ đồ thi công đã được xác nhận.

| Linh kiện | SL | GPIO hoặc vai trò |
|---|---:|---|
| ESP32 DevKit V1 30 chân | 1 | Vi điều khiển trung tâm |
| DHT11 module | 1 | GPIO 4 — nhiệt độ và độ ẩm |
| LDR rời | 1 | GPIO 34 — ADC tại nút chia áp |
| MQ135 | 1 | GPIO 35 — đọc mức DO qua chia áp bằng ADC |
| HC-SR501 | 1 | OUT → GPIO 32 — đầu vào số INPUT_PULLDOWN |
| Relay 5 V một kênh | 2 | GPIO 25 điều khiển đèn; GPIO 26 điều khiển quạt |
| Đèn LED 5 V | 1 | Chiếu sáng |
| Quạt DC 12 V | 1 | Làm mát |
| Buzzer | 1 | GPIO 23 — âm báo |
| Nút nhấn | 1 | GPIO 27 — INPUT_PULLUP, nhấn mức LOW |
| Adapter DC 12 V 2 A | 1 | Nguồn mô hình (theo danh mục cũ) |
| LM2596 | 1 | Hạ nguồn 12 V xuống 5 V |
| Giắc DC ra domino | 1 | Đầu nguồn |
| Breadboard và dây | 1 bộ | Liên kết mạch |
| Điện trở chia áp MQ135 | 2 | Firmware ghi chú 10 kΩ/10 kΩ; đối chiếu thực tế |
| Điện trở chia áp LDR | 1 | Trị số cần xác nhận trên mạch thật |

## Kết nối và lưu ý

- Xem GPIO trực tiếp trong sketch V6. Nguồn, GND, mức tín hiệu và vị trí chân trên từng module cần đối chiếu sơ đồ và mạch thực tế trước khi lắp; giữ nguyên cấu hình phần cứng đã kiểm thử.
- HC-SR501 hoạt động độc lập với cảm biến MQ135. PIR không đếm người; vị trí đặt và hướng quét ảnh hưởng khả năng phát hiện chuyển động.
- Không suy ra giá trị nồng độ khí ppm hoặc AQI từ ngõ DO của MQ135. Mức LOW cũng có thể do lỗi đường dây; đây là mô hình giám sát, không phải thiết bị cảnh báo an toàn chuyên dụng.

## Ngưỡng và thời gian trong mã V6

| Thông số | Quy tắc |
|---|---|
| PIR ổn định sau cấp nguồn | 60 giây; AUTO chưa ghi nhận hiện diện trong thời gian này |
| Hiện diện | HIGH cập nhật mốc chuyển động; giữ 180 giây tính từ lần HIGH cuối |
| AUTO không hiện diện | Tắt đèn và quạt; ESP32 và các cảm biến tiếp tục làm việc |
| AUTO có hiện diện — nhiệt độ | ≥25 °C bật quạt; ≤24 °C tắt quạt; giữa hai ngưỡng giữ trạng thái |
| AUTO có hiện diện — LDR | ADC ≥700 là tối; ≤600 là sáng; giữa hai ngưỡng giữ trạng thái tối/sáng. Mẫu đầu khởi tạo tối nếu ADC ≥650 |
| MANUAL bắt đầu khi phòng trống/đang ổn định PIR | 300 giây; hết hạn về AUTO, kể cả nếu có chuyển động trở lại |
| MANUAL bắt đầu khi có hiện diện | Không có đếm ngược 300 giây; khi mất hiện diện tự về AUTO |
| MQ135 D0 | HIGH: ADC 1200–3600; LOW: 0–400; các mức khác UNKNOWN. LOW liên tục đủ 5 giây → ALERT; khoảng gián đoạn lấy mẫu >500 ms đặt lại xác nhận LOW |
| Lấy mẫu | DHT11 khoảng 2 giây; LDR và D0 khoảng 100 ms |
| Nút nhấn | Chống dội 50 ms, cửa sổ nhấn đôi 400 ms, giữ 3 giây đổi AUTO/MANUAL |
| Nút trong MANUAL | Nhấn đơn đảo đèn; nhấn đôi đảo quạt |
| Nút trong AUTO | Nhấn đơn phản hồi bằng còi |

Vòng xử lý tại chỗ đảm nhiệm cảm biến, nút, còi và tải. Tác vụ mạng chạy riêng, nhận lệnh MQTT qua hàng đợi; việc mất kết nối không chủ động dừng logic điều khiển tại chỗ.
