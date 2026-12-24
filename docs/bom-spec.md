# Đặc tả phần cứng V4

Đối chiếu lần cuối với mô hình, bổ sung ảnh có nhãn và sơ đồ nguyên lý. Bảng này mô tả cấu hình đã trao đổi, chưa phải bản vẽ thi công.

|Linh kiện|SL|GPIO hoặc vai trò|
|---|---:|---|
|ESP32 DevKit V1 30 chân|1|Điều khiển trung tâm|
|DHT11 module|1|4 • nhiệt độ và độ ẩm|
|LDR rời|1|34 • ADC tại nút chia áp|
|MQ135|1|35 • D0 qua chia áp, đọc để phân loại hai mức|
|Relay 5V một kênh|2|25 điều khiển đèn, 26 điều khiển quạt|
|Đèn LED 12V|1|Chiếu sáng|
|Quạt DC 12V|1|Thông gió|
|Buzzer|1|23 • âm báo|
|Nút nhấn|1|27 • INPUT_PULLUP, nhấn mức thấp|
|Adapter DC 12V 2A|1|Nguồn mô hình|
|LM2596|1|Hạ 12V xuống 5V|
|Giắc DC ra domino|1|Đầu nguồn|
|Breadboard và dây|1 bộ|Liên kết mạch|
|Điện trở chia áp MQ135|2|Đối chiếu cặp 10 kΩ với mạch thực|
|Điện trở chia áp LDR|1|Bổ sung trị số sau khi kiểm tra|

## Hoạt động

Vòng xử lý tại chỗ đảm nhiệm nút, còi, cảm biến và relay. Tác vụ mạng nhận lệnh qua MQTT và chuyển qua hàng đợi. Khi mất mạng, kiểm tra điều khiển tại chỗ vẫn hoạt động. Đối chiếu lại mã V4 trước khi ký xác nhận.

|Đầu vào|Bật|Tắt|Khoảng giữ trạng thái|
|---|---|---|---|
|Nhiệt độ|≥25 °C|≤24 °C|24 < T < 25|
|LDR|≥700|≤600|600 < ADC < 700|

Hệ thống khởi tạo tối khi ADC ≥650. Nút chống dội 50 ms, cửa sổ nhấn đôi 400 ms, giữ 3 giây đổi chế độ. MANUAL nhấn đơn đảo đèn, nhấn đôi đảo quạt. AUTO nhấn đơn phản hồi bằng còi. MQ135 cảnh báo độc lập, không điều khiển quạt. D0 không cung cấp CO₂ ppm hoặc AQI. Kiểm tra ngưỡng bằng biến trở chỉ xác minh logic.

## Hồ sơ N cần đính kèm

Sơ đồ nguyên lý ghi đường nguồn, GND, hai mạch chia áp, đầu vào relay và tiếp điểm tải. Chụp ảnh toàn mô hình, ảnh GPIO và ghi phiên bản firmware đã nạp. Xác nhận hành vi khi cảm biến lỗi và khả năng phục hồi sau khi có dữ liệu hợp lệ.
