# Phòng thông minh sử dụng ESP32 điều khiển quạt theo nhiệt độ và đèn theo ánh sáng

**Nhóm 2 · Hệ thống nhúng thông minh và IoT · 076275**

Người dùng theo dõi nhiệt độ, độ ẩm, ánh sáng và trạng thái cảnh báo khí trên điện thoại. ESP32 điều khiển thiết bị tại phòng ngay cả khi mất kết nối với máy chủ. Dashboard hoạt động trong cùng mạng WiFi với laptop chạy Mosquitto và ứng dụng web.

## Chức năng của mô hình V4

| Chế độ | Hoạt động |
|---|---|
| AUTO | Quạt bật từ 25 °C, tắt ở 24 °C trở xuống. Đèn bật khi ADC ≥ 700, tắt khi ADC ≤ 600. Giữa hai ngưỡng, thiết bị giữ trạng thái trước. |
| MANUAL | Điều khiển đèn và quạt qua web hoặc nút vật lý. Nhấn đơn để đảo đèn, nhấn đôi để đảo quạt. |
| Cả hai | Giữ nút 3 giây để đổi chế độ. MQ135 D0 kích hoạt liên tục 5 giây sẽ phát cảnh báo độc lập. |

Quạt ở chế độ AUTO chỉ phụ thuộc nhiệt độ. Tín hiệu MQ135 không biểu thị nồng độ CO₂ hoặc bụi mịn.

## Tài liệu kỹ thuật

- [Thành viên và phạm vi phụ trách](docs/thanh-vien.md)
- [Yêu cầu, kiến trúc và các mô hình thiết kế](docs/thiet-ke.md)
- [Danh sách linh kiện và phân bổ GPIO](docs/bom-spec.md)
- [Giao tiếp MQTT và dữ liệu dashboard](docs/protocol.md)
- [Cấu hình và vận hành bản demo](docs/van-hanh.md)
- [Phương pháp kiểm thử](docs/kiem-thu.md) · [19 ca kiểm thử](docs/ket-qua.csv) · [Phiếu đo độ trễ](docs/do-tre.csv)
- [Nhật ký sử dụng AI](docs/AI_log.md)

## Biểu đồ và lịch sử gần đây

ESP32 gửi trạng thái khoảng 2 giây một lần và khi có thay đổi. Backend lưu mẫu cảm biến vào SQLite khoảng 30 giây một lần khi nhận dữ liệu. Dashboard lấy tối đa 100 mẫu gần nhất cho biểu đồ nhiệt độ và độ ẩm, cùng 20 sự kiện mới nhất. Giao diện làm mới lịch sử định kỳ mỗi 15 giây.
