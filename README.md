# HYPER JP

Nền tảng học tiếng Nhật và luyện thi JLPT từ N5 đến N1 dành cho người học Việt Nam.

## Tính năng

- Học từ vựng, kanji và ngữ pháp theo cấp độ.
- Ôn tập với flashcard, bài luyện nghe, câu hỏi trắc nghiệm và đề thi thử JLPT.
- Theo dõi tiến độ học tập và tra cứu kiến thức với trợ lý AI khi được cấu hình.

## Chạy trên máy cá nhân

Yêu cầu Node.js 22 và npm. Sao chép `.env.example` thành `.env`, sau đó cấu hình các dịch vụ cần dùng.

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
```

Mở [giao diện tại localhost:5173](http://localhost:5173). Để kiểm tra trước khi phát hành, chạy `npm run build` và `npm test` trên nhánh có cấu hình kiểm tra.

| Thư mục | Nội dung |
| --- | --- |
| `frontend/` | Giao diện React, cấu hình Vite và tài nguyên công khai |
| `backend/` | API Express, dữ liệu học và tích hợp dịch vụ |
| `database/` | Định nghĩa cấu trúc cơ sở dữ liệu |

## Đóng góp và bảo mật

Mở pull request với mô tả thay đổi và kết quả kiểm tra. Với báo cáo bảo mật, xem [chính sách bảo mật](SECURITY.md) để biết cách liên hệ riêng.

## Email đặt lại mật khẩu

Trên Render Free, đặt `RESEND_API_KEY` và `OTP_FROM_EMAIL` trong biến môi trường của dịch vụ. Dùng địa chỉ người gửi thuộc tên miền đã xác minh trong Resend. Trên máy chủ có hỗ trợ SMTP, có thể cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` và địa chỉ người gửi tương ứng. Mẫu cấu hình trong `.env.example` chỉ liệt kê tên biến.

Cũng có thể dùng Gmail qua HTTPS trên Render Free. Bật Gmail API trong Google Cloud, cấp OAuth ngoại tuyến cho hộp thư gửi với phạm vi `https://www.googleapis.com/auth/gmail.send`, rồi nhập `GMAIL_OTP_CLIENT_ID`, `GMAIL_OTP_CLIENT_SECRET`, `GMAIL_OTP_REFRESH_TOKEN` và `OTP_FROM_EMAIL` vào biến môi trường của dịch vụ. `OTP_FROM_EMAIL` phải là địa chỉ của hộp thư đã cấp quyền hoặc bí danh người gửi hợp lệ. Khi chọn Gmail, bỏ cấu hình `RESEND_API_KEY` để tránh ưu tiên kênh Resend.

## Đăng nhập quản trị

Mở mục Tài khoản trên trang chính và đăng nhập bằng tài khoản quản trị đã cấu hình trên máy chủ. Website sẽ chuyển đến `/admin` sau khi xác thực. Truy cập trực tiếp khi chưa có phiên hợp lệ sẽ nhận HTTP 404. Phiên quản trị hết hạn sau hai giờ.
