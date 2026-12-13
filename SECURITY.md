# Chính sách bảo mật

Hòn Sơn Travel là website tĩnh (https://hon-son-travel.vercel.app): không có tài khoản người dùng, không có máy chủ riêng, không có cơ sở dữ liệu. Form trên web không gửi dữ liệu đi đâu.

## Báo cáo lỗ hổng
- Dùng mục **Security → Report a vulnerability** của repo này trên GitHub (báo cáo riêng tư), hoặc email insightads.vn@gmail.com với tiêu đề "Bảo mật Hòn Sơn Travel".
- Vui lòng mô tả cách tái hiện, trang bị ảnh hưởng và mức độ ảnh hưởng. Không công khai lỗi trước khi được khắc phục.
- Không thực hiện kiểm thử phá hoại, quét tự động số lượng lớn hay tấn công từ chối dịch vụ vào website.

## Phạm vi
- Mã nguồn trong repo này và website trên tên miền `hon-son-travel.vercel.app`.
- Ngoài phạm vi: dịch vụ bên thứ ba (Google Maps, Zalo, Facebook, website của các cơ sở trong danh bạ).

## Kiểm tra tự động
Mỗi Pull Request vào `main` chạy `tools/security_check.js` (dữ liệu, link, secret, security headers, khoá SHA-256 của skill) qua GitHub Actions.
