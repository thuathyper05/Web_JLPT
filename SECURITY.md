# Chính sách bảo mật

## Báo cáo vấn đề

Sử dụng chức năng **Report a vulnerability** trong tab **Security** nếu có. Nếu chức năng này chưa bật, liên hệ riêng với người bảo trì dự án. Gửi phiên bản hoặc commit liên quan, mô tả ảnh hưởng và cách tái hiện bằng dữ liệu thử nghiệm. Hãy che mã xác thực, thông tin cá nhân và dữ liệu giao dịch trong chứng cứ.

## Bảo vệ thông tin xác thực

- Dùng `.env.example` để mô tả cấu hình công khai. Đặt giá trị thật trong biến môi trường tại máy chủ hoặc kho bí mật của nền tảng triển khai.
- Kiểm tra cả tệp mới và nội dung thay đổi trước khi commit. Chỉ đưa vào thư mục tài nguyên công khai những tệp được phép tải trực tiếp từ trình duyệt.
- Khi phát hiện khóa hoặc mật khẩu đã xuất hiện công khai, thu hồi hoặc thay mới thông tin đó và cập nhật cấu hình triển khai.
