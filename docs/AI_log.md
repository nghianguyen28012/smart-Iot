# Nhật ký sử dụng AI hỗ trợ (AI Log)

Ghi nhận đầy đủ ngày, công cụ AI, mục đích sử dụng và cách nhóm tự kiểm tra/chỉnh sửa; không bịa số liệu kiểm thử.

| Ngày | Thành viên | Công cụ AI | Mục đích sử dụng | Cách kiểm tra & chỉnh sửa của nhóm |
| :--- | :--- | :--- | :--- | :--- |
| 09/12/2026 | N | Gemini | Khởi tạo cấu trúc repo, .gitignore, file mẫu cấu hình và nhật ký AI | Đã rà soát để đảm bảo không chứa mật khẩu/key thật trước khi đẩy lên Git |
| 15/12/2026 | G | ChatGPT | Hỗ trợ xây dựng tài liệu BOM phần cứng và sơ đồ GPIO dự kiến cho Smart Rack | Thành viên rà soát danh sách linh kiện, kiểm tra phân bổ GPIO, đối chiếu thông số kỹ thuật và cập nhật theo xác nhận của nhóm |
| 24/12/2026 | K | ChatGPT | Hỗ trợ tích hợp dịch vụ trên một laptop, xử lý lỗi cài đặt và đọc bản tin MQTT | Chạy BAT, kiểm tra backend live, đối chiếu nhiệt độ và độ ẩm trên MQTT và dashboard điện thoại |
| 24/12/2026 | N | ChatGPT | Rà soát tài liệu Git, đề xuất sửa BOM, giao thức, sơ đồ và ca kiểm thử cho phòng thông minh | Đã xác nhận quạt AUTO theo nhiệt độ. Các ca đo và sơ đồ cần nhóm kiểm chứng trước khi nộp. |

Tên Smart Rack trong mục ngày 15/12 phản ánh phạm vi ban đầu. Phiên bản hiện tại dùng đề tài phòng thông minh.


## Ghi chú cập nhật tài liệu V6 — 02/01/2027

ChatGPT hỗ trợ đối chiếu bản mã nguồn ClassMonitor V6 trong repository, sửa tài liệu phần cứng, giao thức, thiết kế, vận hành và README. Các mục lịch sử ở trên mô tả đúng phạm vi tại thời điểm ghi. Phạm vi hiện tại là giám sát môi trường một phòng học. Giữ nguyên các file kiểm thử và dữ liệu đo đã có; việc rà soát mã nguồn không thay thế kiểm thử thực tế. Nhóm cần kiểm tra thay đổi tài liệu trước khi commit.
