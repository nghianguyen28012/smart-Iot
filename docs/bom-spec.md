
# TÀI LIỆU ĐẶC TẢ PHẦN CỨNG SMART RACK

**Tên dự án:** IoT Smart Rack Environmental Monitoring & Control System  
**Nhóm:** Smart IoT  
**Phụ trách tài liệu:** G  
**Trạng thái:** Nhóm xác nhận  
**Ngày cập nhật:** 15/12/2026


## 1. Mục tiêu

Tài liệu mô tả danh sách linh kiện phần cứng (BOM) và sơ đồ chân GPIO dự kiến cho hệ thống Smart room.

Hệ thống có nhiệm vụ:
- Giám sát nhiệt độ và độ ẩm bên trong phòng..
- Phát hiện ánh sáng bên trong tủ.
- Điều khiển quạt tản nhiệt và đèn chiếu sáng tự động.
- Phát cảnh báo bằng còi khi phát hiện điều kiện bất thường.
- Hỗ trợ điều khiển tại chỗ và kết nối Wi-Fi để gửi dữ liệu lên Dashboard.

## 2. Danh sách linh kiện phần cứng (BOM)

| STT | Linh kiện | Mã / Loại linh kiện | Số lượng | Chức năng |
|---|---|---|---|---|
| 1 | Vi điều khiển | ESP32 DevKit V1 (30 chân) | 1 | Điều khiển trung tâm và kết nối Wi-Fi |
| 2 | Cảm biến nhiệt độ, độ ẩm | DHT11 | 1 | Đo nhiệt độ và độ ẩm môi trường |
| 3 | Cảm biến ánh sáng | Cảm biến quang trở (LDR) hoặc BH1750 | 1 | Đo cường độ ánh sáng |
| 4 | Mạch đóng ngắt (Relay) | Relay 2 kênh 5V có cách ly quang | 1 | Bật/tắt quạt và đèn 12V |
| 5 | Quạt tản nhiệt | Quạt DC 12V (8x8cm hoặc 12x12cm) | 1 | Làm mát, thông gió |
| 6 | Đèn LED | Đèn LED 12V | 1 | Chiếu sáng mô hình |
| 7 | Còi cảnh báo | Còi chíp chủ động (Active Buzzer 3.3V/5V) | 1 | Phát âm thanh cảnh báo |
| 8 | Nút nhấn | Nút nhấn 4 chân (Push Button) | 1 | Chuyển đổi chế độ Tự động / Thủ công |
| 9 | Nguồn điện chính | Bộ nguồn Adapter DC 12V - 2A | 1 | Cấp nguồn cho toàn bộ hệ thống |
| 10 | Mạch hạ áp | Mạch giảm áp DC-DC LM2596 (12V xuống 5V) | 1 | Hạ điện áp 12V xuống 5V nuôi ESP32 và Relay |
| 11 | Giắc nguồn | Giắc cái DC 5.5x2.1mm ra domino bắt vít | 1 | Chia dây nguồn 12V an toàn, không cần cắt dây |
| 12 | Phụ kiện đấu nối | Bảng cắm test (Breadboard), dây cắm, domino | Theo nhu cầu | Kết nối các linh kiện với nhau |
| 13 | Cảm biến khí CO2 | MQ-135 (hoặc MQ-2) | 1 | đo nông độ co2 |

## 3. Sơ đồ nối chân ESP32

Sử dụng bo mạch **ESP32 DevKit V1 (30 chân)** làm bộ điều khiển trung tâm. Các chân nối dây được bố trí như sau:

| STT | Thiết bị | Chân trên thiết bị | Chân trên ESP32 | Kiểu tín hiệu | Ghi chú đấu nối |
|---|---|---|---|---|---|
| 1 | Cảm biến DHT22 | Chân tín hiệu (DATA) | GPIO 4 | Tín hiệu số (Digital) | Cấp nguồn 3.3V và nối chung cực âm (GND) |
| 2 | Cảm biến ánh sáng LDR | Chân tín hiệu tương tự (AO) | GPIO 34 | Tín hiệu tương tự (ADC) | Cấp nguồn 3.3V và nối chung cực âm (GND) |
| 3 | Cảm biến ánh sáng BH1750 *(nếu dùng thay LDR)* | Chân dữ liệu (SDA) | GPIO 21 | Giao tiếp I2C | Cấp nguồn 3.3V và nối chung cực âm (GND) |
| 4 | Cảm biến ánh sáng BH1750 *(nếu dùng thay LDR)* | Chân xung nhịp (SCL) | GPIO 22 | Giao tiếp I2C | Cấp nguồn 3.3V và nối chung cực âm (GND) |
| 5 | Relay kênh 1 (Quạt 12V) | Chân điều khiển (IN1) | GPIO 25 | Ngõ ra số (Digital Output) | Cấp nguồn 5V cho mạch Relay, nối chung cực âm (GND) |
| 6 | Relay kênh 2 (Đèn 12V) | Chân điều khiển (IN2) | GPIO 26 | Ngõ ra số (Digital Output) | Tải 12V đấu qua tiếp điểm thường mở (COM - NO) |
| 7 | Còi cảnh báo | Chân tín hiệu (+) | GPIO 27 | Ngõ ra số (Digital Output) | Chân còn lại (-) nối về cực âm (GND) |
| 8 | Nút nhấn chế độ | 1 chân bất kỳ của nút | GPIO 33 | Ngõ vào số (Digital Input) | Chân đối diện nối về cực âm (GND), bật trở kéo lên trong code |
| 9 | Cảm biến khí CO2 | Chân tín hiệu tương tự (AO) | GPIO 35 | Tín hiệu tương tự (ADC) | Cấp nguồn 5V, nối chung GND, dùng cầu chia áp về mức tối đa 3.3V |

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
- Kiểm tra cực tính và điện áp trước khi cấp nguồn.
- Không đấu nối hoặc tháo linh kiện khi hệ thống đang cấp điện.

## 5. Kết luận

BOM và sơ đồ GPIO trên là phương án thiết kế ban đầu cho hệ thống Smart Rack.

Tài liệu cần được các thành viên phụ trách phần Firmware và Backend xác nhận trước khi triển khai phần cứng thực tế.

Các thay đổi về model cảm biến, GPIO, nguồn cấp hoặc cơ cấu chấp hành phải được cập nhật lại trong tài liệu này.
