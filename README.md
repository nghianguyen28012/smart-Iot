# \# ClassMonitor – Hệ thống giám sát chất lượng không khí lớp học

# 

# \*\*Phiên bản: V6.0 Final\*\*

# 

# \## 1. Giới thiệu đề tài

# 

# ClassMonitor là hệ thống IoT sử dụng ESP32 để giám sát các thông số

# môi trường trong lớp học, hỗ trợ điều khiển thiết bị tự động,

# cảnh báo chất lượng không khí và tiết kiệm năng lượng.

# 

# Người dùng có thể theo dõi dữ liệu cảm biến và điều khiển thiết bị

# thông qua Dashboard trên máy tính hoặc điện thoại.

# 

# \## 2. Chức năng chính

# 

# \### Giám sát môi trường

# 

# \- Đo nhiệt độ và độ ẩm.

# \- Theo dõi cường độ ánh sáng.

# \- Giám sát tín hiệu cảnh báo khí từ cảm biến MQ135.

# \- Hiển thị dữ liệu cảm biến theo thời gian thực.

# \- Hiển thị biểu đồ nhiệt độ và độ ẩm.

# \- Thống kê nhiệt độ và độ ẩm trung bình.

# 

# \### Điều khiển thiết bị

# 

# \- Điều khiển đèn và quạt.

# \- Chế độ tự động (AUTO).

# \- Chế độ thủ công (MANUAL).

# \- Điều khiển trực tiếp từ Dashboard.

# 

# \### Phát hiện hiện diện và tiết kiệm điện

# 

# \- Sử dụng cảm biến chuyển động PIR HC-SR501.

# \- Duy trì trạng thái hiện diện trong 180 giây.

# \- Làm mới thời gian duy trì khi phát hiện chuyển động.

# \- Tắt đèn và quạt trong chế độ AUTO khi hết thời gian

# &#x20; duy trì hiện diện.

# \- Cho phép điều khiển MANUAL trong 300 giây khi phòng trống.

# \- Tự động trở về AUTO khi hết thời hạn MANUAL.

# 

# \### Cảnh báo chất lượng không khí

# 

# \- Phát hiện cảnh báo thông qua ngõ ra DO của MQ135.

# \- Phát cảnh báo bằng buzzer.

# \- Gửi email tự động đến tài khoản được phép nhận cảnh báo.

# \- Duy trì giám sát MQ135 ngay cả khi phòng không có người.

# 

# \### Quản lý tài khoản

# 

# \- Đăng nhập và xác thực người dùng.

# \- Phân quyền Quản trị viên và Giáo viên.

# \- Quản trị viên có thể cấp tài khoản và quản lý quyền truy cập.

# \- Thiết lập quyền nhận email cảnh báo cho từng tài khoản.

# 

# \## 3. Linh kiện phần cứng

# 

# | STT | Linh kiện | Chức năng |

# |---|---|---|

# | 1 | ESP32 DevKit | Vi điều khiển trung tâm |

# | 2 | DHT11 | Đo nhiệt độ và độ ẩm |

# | 3 | MQ135 | Phát hiện cảnh báo khí |

# | 4 | LDR | Đo cường độ ánh sáng |

# | 5 | HC-SR501 | Phát hiện chuyển động |

# | 6 | Relay | Điều khiển đèn và quạt |

# | 7 | Buzzer | Phát âm thanh cảnh báo |

# | 8 | Nút nhấn | Chuyển đổi chế độ điều khiển |

# | 9 | Quạt DC 12V | Làm mát |

# | 10 | Đèn | Chiếu sáng |

# | 11 | LM2596 | Hạ điện áp nguồn |

# 

# \## 4. Kiến trúc hệ thống

# 

# ```mermaid

# flowchart LR

# &#x20;   S\[DHT11 / LDR / MQ135 / PIR] --> E\[ESP32]

# &#x20;   E --> A\[Đèn / Quạt / Buzzer]

# &#x20;   E <-->|MQTT| B\[Mosquitto Broker]

# &#x20;   B <--> N\[Backend Node.js]

# &#x20;   N <--> D\[(SQLite)]

# &#x20;   N <--> W\[React Dashboard]

# &#x20;   N --> M\[Gmail SMTP]

# &#x20;   M --> P\[Email trên điện thoại]

# &#x20;   W <--> U\[Admin / Giáo viên]

# ```

# 

# \## 5. Công nghệ sử dụng

# 

# \- Arduino IDE và C/C++.

# \- ESP32 và Wi-Fi.

# \- MQTT và Mosquitto Broker.

# \- Node.js và Express.

# \- React và Vite.

# \- SQLite.

# \- Gmail SMTP.

# 

# \## 6. Nguyên lý hoạt động

# 

# \### Chế độ AUTO

# 

# Khi phát hiện chuyển động, hệ thống duy trì trạng thái

# có người trong phòng trong 180 giây.

# 

# Trong thời gian này:

# 

# \- Nhiệt độ từ 25°C trở lên: bật quạt.

# \- Nhiệt độ từ 24°C trở xuống: tắt quạt.

# \- Giá trị LDR từ 700 trở lên: bật đèn.

# \- Giá trị LDR từ 600 trở xuống: tắt đèn.

# 

# Khi không phát hiện thêm chuyển động trong thời gian

# duy trì, hệ thống tắt đèn và quạt để tiết kiệm điện.

# 

# \### Chế độ MANUAL

# 

# Người dùng có thể điều khiển đèn và quạt thông qua Dashboard.

# Khi phòng không có người, chế độ MANUAL được giới hạn

# trong 300 giây, sau đó hệ thống tự trở về AUTO.

# 

# Các chức năng giám sát và cảnh báo MQ135 vẫn được duy trì.

# 

# \## 7. Cấu trúc dự án

# 

# ```text

# smart-Iot/

# ├── firmware/

# │   ├── secrets.example.h

# │   └── SmartHome\_V4/

# │       ├── SmartHome\_V4.ino

# │       ├── PresenceV6.h

# │       ├── NetworkV4.h

# │       ├── AirD0.h

# │       └── Actions.h

# ├── backend-dashboard/

# │   ├── backend/

# │   ├── frontend/

# │   ├── Broker.ps1

# │   └── Start-SmartHome-V4.bat

# ├── docs/

# ├── .gitignore

# └── README.md

# ```

# 

# Tên một số thư mục và file được giữ từ các phiên bản

# trước nhằm duy trì tính tương thích của dự án.

# 

# \## 8. Cài đặt và khởi động

# 

# \### Yêu cầu môi trường

# 

# \- Arduino IDE và bộ thư viện ESP32.

# \- Node.js và npm.

# \- Mosquitto MQTT Broker.

# \- Các thiết bị kết nối cùng mạng Wi-Fi.

# 

# \### Cấu hình ESP32

# 

# 1\. Mở firmware/SmartHome\_V4/SmartHome\_V4.ino.

# 2\. Tạo secrets.h từ secrets.example.h trong thư mục firmware

# &#x20;  và đặt secrets.h cùng thư mục với file .ino.

# 3\. Cấu hình thông tin Wi-Fi và MQTT phù hợp.

# 4\. Chọn board ESP32 và nạp chương trình.

# 

# \### Cấu hình Backend

# 

# \- Tạo file .env theo cấu hình mẫu của dự án.

# \- Tạo email.env từ email.env.example.

# \- Cấu hình Gmail SMTP bằng mật khẩu ứng dụng.

# \- Tạo tài khoản quản trị viên bằng script create-admin.js

# &#x20; theo các tham số được khai báo trong script.

# 

# \### Khởi động hệ thống

# 

# Chạy Start-SmartHome-V4.bat trong thư mục backend-dashboard

# sau khi hoàn tất cấu hình MQTT và các file môi trường.

# 

# Truy cập Dashboard trên máy chủ:

# 

# http://localhost:5173

# 

# Truy cập từ điện thoại cùng mạng:

# 

# http://IP-MAY-CHU:5173

# 

# \## 9. Bảo mật

# 

# Repository không lưu trữ thông tin mật khẩu Wi-Fi,

# mật khẩu MQTT, mật khẩu ứng dụng Gmail hoặc cơ sở dữ liệu

# người dùng thực tế.

# 

# Người triển khai cần tự tạo các file cấu hình tương ứng.

# 

# \## 10. Phạm vi và hạn chế

# 

# \- Mô hình triển khai cho một phòng học.

# \- PIR phát hiện chuyển động, không đếm số người và

# &#x20; không bảo đảm phát hiện người ngồi bất động lâu.

# \- MQ135 sử dụng ngõ ra DO để phát hiện vượt ngưỡng

# &#x20; đã thiết lập, không đo chính xác nồng độ khí theo ppm.

# \- Chế độ tiết kiệm điện chủ yếu điều khiển đèn và quạt,

# &#x20; không ngắt nguồn toàn bộ hệ thống giám sát.

# 

# \## 11. Phiên bản chính thức

# 

# ClassMonitor V6.0 Final tích hợp giám sát môi trường,

# điều khiển thiết bị, quản lý tài khoản, cảnh báo email,

# phát hiện hiện diện và giao diện Dashboard hỗ trợ điện thoại.

# 

# 

