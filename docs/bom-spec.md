
# TÀI LIỆU ĐẶC TẢ PHẦN CỨNG SMART RACK

**Tên dự án:** IoT Smart Rack Environmental Monitoring & Control System  
**Nhóm:** Smart IoT  
**Phụ trách tài liệu:** G  
**Trạng thái:** Đề xuất thiết kế, chờ nhóm xác nhận  
**Ngày cập nhật:** 15/12/2026

---

## 1. Mục tiêu

Tài liệu mô tả danh sách linh kiện phần cứng (BOM) và sơ đồ chân GPIO dự kiến cho hệ thống Smart Rack.

Hệ thống có nhiệm vụ:
- Giám sát nhiệt độ và độ ẩm bên trong tủ rack.
- Phát hiện khói hoặc khí dễ cháy.
- Phát hiện trạng thái đóng/mở cửa.
- Phát hiện ánh sáng bên trong tủ.
- Điều khiển quạt tản nhiệt và đèn chiếu sáng tự động.
- Phát cảnh báo bằng còi khi phát hiện điều kiện bất thường.
- Hỗ trợ điều khiển tại chỗ và kết nối Wi-Fi để gửi dữ liệu lên Dashboard.

## 2. Danh sách linh kiện phần cứng (BOM)

| STT | Linh kiện | Model dự kiến | Số lượng | Chức năng |
|---|---|---|---|---|
| 1 | Vi điều khiển | ESP32 DevKit V1 (ESP-WROOM-32) | 1 | Điều khiển trung tâm, kết nối Wi-Fi |
| 2 | Cảm biến nhiệt độ, độ ẩm | DHT22 | 1 | Đo nhiệt độ và độ ẩm |
| 3 | Cảm biến khói, khí dễ cháy | MQ-2 | 1 | Phát hiện khói và khí dễ cháy |
| 4 | Công tắc từ cửa | MC-38 | 1 | Phát hiện cửa đóng/mở |
| 5 | Cảm biến ánh sáng | LDR module hoặc BH1750 | 1 | Phát hiện ánh sáng |
| 6 | Module Relay | Relay 2 kênh 5V có Opto | 1 | Điều khiển quạt và đèn |
| 7 | Quạt tản nhiệt | DC 12V, 8x8cm hoặc 12x12cm | 1 | Làm mát tủ rack |
| 8 | Đèn LED | LED 12V | 1 | Chiếu sáng bên trong tủ |
| 9 | Còi cảnh báo | Active Buzzer 5V/3.3V | 1 | Phát âm thanh cảnh báo |
| 10 | Nút nhấn | Push Button | 1 | Chuyển chế độ Auto/Manual |
| 11 | Màn hình | OLED 0.96 inch SSD1306 | 1 | Hiển thị thông số (tùy chọn) |
| 12 | Adapter | 12V - 2A | 1 | Cấp nguồn cho hệ thống |
| 13 | Mạch hạ áp | LM2596 | 1 | Hạ áp từ 12V xuống 5V |
| 14 | Phụ kiện | Breadboard, dây Dupont, domino | Theo nhu cầu | Kết nối linh kiện |

**Ghi chú:** Danh sách trên là BOM dự kiến. Nhóm cần xác nhận model, số lượng và khả năng tương thích trước khi mua và lắp ráp.

## 3. Sơ đồ chân GPIO ESP32 dự kiến

Sử dụng ESP32 DevKit V1 (30 chân) làm bộ điều khiển trung tâm.

| STT | Thiết bị | Chân thiết bị | GPIO ESP32 | Giao tiếp |
|---|---|---|---|---|
| 1 | DHT22 | DATA | GPIO 4 | Digital |
| 2 | MQ-2 | AO | GPIO 34 | ADC |
| 3 | MC-38 | Signal | GPIO 27 | Digital Input |
| 4 | LDR module | AO | GPIO 35 | ADC |
| 5 | Relay kênh 1 | IN1 | GPIO 26 | Digital Output |
| 6 | Relay kênh 2 | IN2 | GPIO 25 | Digital Output |
| 7 | Active Buzzer | Signal | GPIO 18 | Digital Output |
| 8 | Push Button | Signal | GPIO 19 | Digital Input |
| 9 | OLED SSD1306 | SDA | GPIO 21 | I2C |
| 10 | OLED SSD1306 | SCL | GPIO 22 | I2C |
| 11 | BH1750 (thay LDR) | SDA | GPIO 21 | I2C |
| 12 | BH1750 (thay LDR) | SCL | GPIO 22 | I2C |

**Lưu ý:**
- LDR và BH1750 là hai phương án thay thế, không bắt buộc sử dụng đồng thời.
- OLED và BH1750 có thể dùng chung bus I2C nếu địa chỉ thiết bị không xung đột.
- GPIO 34 và GPIO 35 chỉ sử dụng làm đầu vào, không xuất tín hiệu điều khiển.
- Sơ đồ GPIO cần được kiểm tra lại theo phiên bản board ESP32 thực tế.

## 4. Nguyên tắc cấp nguồn và an toàn

### 4.1. Nguồn cấp

- Adapter 12V - 2A cấp nguồn cho quạt 12V và mạch hạ áp.
- LM2596 chuyển đổi 12V xuống 5V để cấp cho các thiết bị phù hợp.
- ESP32 có thể được cấp nguồn qua chân 5V/VIN theo đúng thông số board.
- Cảm biến và thiết bị ngoại vi phải được cấp đúng điện áp hoạt động.

### 4.2. Lưu ý đấu nối

1. Không đưa trực tiếp tín hiệu 5V vào GPIO ESP32.
2. Ngõ ra analog AO của module MQ-2 có thể vượt mức điện áp cho phép của ESP32. Cần sử dụng mạch chia áp phù hợp trước khi nối GPIO 34.
3. Relay phải được cấp nguồn đúng thông số của module.
4. Quạt và đèn phải đi qua tiếp điểm relay phù hợp, không cấp tải trực tiếp từ GPIO.
5. Cần kiểm tra dòng tiêu thụ thực tế của toàn hệ thống để xác nhận adapter 12V - 2A đáp ứng đủ.
6. Nếu còi hoặc tải có dòng lớn, cần sử dụng tầng transistor/MOSFET điều khiển phù hợp.
7. Không sử dụng điện lưới 220V trong mô hình demo.

### 4.3. Nguyên tắc an toàn khi thử nghiệm

- Không đốt vật liệu để tạo khói trong lớp học.
- Chỉ sử dụng phương pháp mô phỏng khói an toàn được giảng viên cho phép.
- Kiểm tra cực tính và điện áp trước khi cấp nguồn.
- Không đấu nối hoặc tháo linh kiện khi hệ thống đang cấp điện.

## 5. Kết luận

BOM và sơ đồ GPIO trên là phương án thiết kế ban đầu cho hệ thống Smart Rack.

Tài liệu cần được các thành viên phụ trách phần Firmware và Backend xác nhận trước khi triển khai phần cứng thực tế.

Các thay đổi về model cảm biến, GPIO, nguồn cấp hoặc cơ cấu chấp hành phải được cập nhật lại trong tài liệu này.
