# Tài liệu ClassMonitor V6

## Tài liệu thiết kế và vận hành hiện tại
- [Đặc tả phần cứng, GPIO và tham số](bom-spec.md)
- [Phân tích yêu cầu, kiến trúc và lưu đồ](thiet-ke.md)
- [MQTT, REST API, Socket.IO và dữ liệu](protocol.md)
- [Hướng dẫn cài đặt, trình diễn và xử lý lỗi](van-hanh.md)
- [README toàn dự án](../README.md)

## Hồ sơ kiểm thử và lịch sử được bảo tồn
- [Biên bản và quy trình đo](kiem-thu.md)
- [Kết quả các ca thử](ket-qua.csv)
- [Số liệu độ trễ](do-tre.csv)
- [Nhật ký hỗ trợ AI](AI_log.md)
- [Phân công thành viên](thanh-vien.md)

Các ca thử, kết quả và số liệu đo được giữ nguyên theo thời điểm thực hiện. Chúng không tự động chứng minh chức năng bổ sung của V6. Khi báo cáo, tách kết quả cũ với minh chứng chức năng V6 đã thử trên mô hình thật. Không sử dụng bản tin JSON minh họa, số liệu mẫu MOCK hoặc kiểm tra mã nguồn thay cho số liệu đo thực tế.

Các điểm V6 cần có minh chứng riêng nếu chưa đính kèm: PIR khởi động 60 giây, giữ 180 giây và tắt đèn/quạt ở AUTO khi hết hiện diện; MANUAL 300 giây khi phòng trống; giới hạn tài khoản và phân quyền; email khi MQ135 xác nhận ALERT; trung bình nhiệt độ và độ ẩm. Đây là danh mục đối chiếu, không phải kết quả thử mới.
