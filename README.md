# HYPER JP

Nền tảng học tiếng Nhật và luyện thi JLPT từ N5 đến N1 dành cho người học Việt Nam.

## Tính năng

- Học từ vựng, kanji và ngữ pháp theo cấp độ.
- Ôn tập với flashcard, luyện nghe, câu hỏi trắc nghiệm và đề thi thử.
- Theo dõi tiến độ và sử dụng trợ lý AI khi dịch vụ được cấu hình.

## Chạy dự án

Yêu cầu Node.js 22 và npm. Sao chép `.env.example` thành `.env` và cấu hình các dịch vụ cần dùng.

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
```

Mở [localhost:5173](http://localhost:5173). Chạy `npm run build` để kiểm tra bản dựng.

| Thư mục | Nội dung |
| --- | --- |
| `frontend/` | Giao diện React và tài nguyên công khai |
| `backend/` | API Express và dữ liệu học |
| `database/` | Cấu trúc cơ sở dữ liệu |

## Đóng góp và bảo mật

Mở pull request kèm mô tả thay đổi và cách kiểm tra. Giữ thông tin xác thực trong biến môi trường và báo cáo vấn đề bảo mật qua kênh riêng với người bảo trì.
