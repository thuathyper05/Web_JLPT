# HYPER JP

Nền tảng học tiếng Nhật và luyện thi JLPT từ N5 đến N1, với bài học, đề thi thử, trò chơi và trợ lý AI.

## Vận hành

- Cài dependencies và chạy `npm run build:frontend`, sau đó kiểm tra với
  `node --test backend/scripts/test_deploy_smoke.js`. Bài test dùng dữ liệu
  riêng, chạy không cần gọi Gemini và không ghi vào DB của dự án.
- Đặt `NODE_ENV=production` và cấu hình biến môi trường theo `.env.example`.
  Khóa JWT, khóa Gemini, mật khẩu SMTP, webhook SePay và hộp thư nội bộ chỉ
  cấu hình ở máy chủ. Thiết lập `TRUST_PROXY` theo địa chỉ hoặc CIDR của proxy.
- `/api/health` kiểm tra tiến trình. `/api/ready` kiểm tra kết nối PostgreSQL
  và cấu hình đường dẫn lưu thanh toán. Xác minh hai đường dẫn trước khi nhận lưu lượng.
- Hạn mức AI được cập nhật nguyên tử trong bảng `ai_weekly_usage`. Tài khoản
  DB cần quyền tạo bảng nếu bảng chưa tồn tại. Hệ thống tra cứu từ vựng
  trong bộ dữ liệu bài học. Cập nhật nguồn đã duyệt trong `backend/data` rồi
  build lại để bổ sung nội dung. Chat cá nhân không được dùng làm dữ liệu huấn luyện.
- Đặt `BILLING_SNAPSHOT_PATH` trên ổ bền vững và sao chép snapshot hiện có vào
  đúng vị trí trước khi đổi đường dẫn. Chạy một tiến trình ghi thanh toán trên snapshot.
  Dùng backup PostgreSQL và snapshot, đồng thời thử khôi phục trên staging.
  Quy mô nhiều bản sao ứng dụng cần chuyển đơn, voucher, gói và giao dịch sang
  kho dữ liệu dùng chung trước khi mở thanh toán trên các bản sao.
- Sau khi cấu hình, thử luồng đăng ký, tiến độ đa thiết bị, hỗ trợ, voucher,
  Google/Facebook, Gemini và webhook SePay trên staging bằng dữ liệu thử nghiệm.

## Thông báo ảnh

Quản trị viên vào **Thông báo ảnh** để tạo, chỉnh sửa, lọc hoặc tắt lịch.
Lịch dùng UTC+7. Ảnh PNG, JPEG và WebP tối đa 650 KB. Bản production lưu
ảnh và lựa chọn không hiện lại của tài khoản trong PostgreSQL.
Tài khoản DB cần quyền tạo hai bảng thông báo ở lần đầu sử dụng.
Chạy `node --test backend/scripts/test_announcement_popups.js` để kiểm tra
điều kiện lịch, người nhận, quyền tải ảnh và thao tác ẩn.
## Kiểm tra trước khi phát hành

Chạy `npm run build` và `npm test` từ thư mục gốc. GitHub Actions chạy hai bước kiểm tra này khi mở pull request hoặc cập nhật nhánh `main`.

Cấu hình môi trường theo `.env.example`. Giữ giá trị thật trong tệp `.env` cục bộ hoặc kho biến môi trường của nền tảng triển khai. Thông báo lỗ hổng và thông tin xác thực bị lộ qua kênh riêng với quản trị dự án.
