# NV7 • Biên bản thử nghiệm

Các cột kết quả để trống cho đến khi thực hiện. N là Nghĩa, K là Khoa và G là Gấm. Ghi ngày, commit, thiết bị, trạng thái ban đầu và tên bằng chứng vào ket-qua.csv. Mỗi ca cần điều kiện phù hợp, ví dụ thử MANUAL trước khi điều khiển bằng tay. TC15 mô phỏng chỉ xác minh xử lý dữ liệu ở lớp được thử. Muốn kết luận về firmware cần thử lỗi đọc riêng. Ca chưa thử để trống. Thầy yêu cầu tối thiểu 5 ca có kết quả và 1 chỉ số định lượng có bằng chứng.

## Đo độ trễ đầu cuối

N đặt đèn và màn hình điện thoại trong cùng khung hình, K thao tác ở MANUAL bắt đầu khi đèn tắt, G ghi 10 lần vào do-tre.csv. Chờ tải ổn định giữa các lần. Dùng video tốc độ khung hình cố định. Đánh dấu khung đầu ngón tay chạm nút và khung đầu đèn đổi trạng thái. Độ trễ ms = 1000 × (khung đèn đổi − khung nhấn) / FPS. Với video 30 FPS, mỗi khung khoảng 33,3 ms. Nếu tốc độ thay đổi, dùng chênh lệch mốc thời gian video. Ghi riêng lần không phản hồi trong cửa sổ quan sát đã chọn. Không tính lỗi thành 0 ms. Báo cáo số lần thành công trên tổng số lần thử và trung bình, nhỏ nhất, lớn nhất của các lần phản hồi.

## Dữ liệu đã quan sát để đối chiếu

Ảnh MQTT cho thấy uptime tăng từng 2 giây trong đoạn 612–628. Ảnh thử D0 có PENDING ở 348 và ALERT ở 353. Đây là mốc uptime, không phải độ trễ điều khiển điện thoại. Gắn ảnh gốc đã che thông tin riêng vào hồ sơ. Khoảng 30 giây khôi phục WiFi là quan sát sơ bộ.
