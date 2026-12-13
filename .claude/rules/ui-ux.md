# Quy tắc UI/UX và nội dung hiển thị

## Giai đoạn hiện tại
**Chưa thay đổi giao diện website** trừ khi chủ dự án yêu cầu rõ trong lần làm việc đó. Được phép: đánh giá, đề xuất, làm bản nháp trên nhánh riêng có Preview.

## Định hướng thiết kế (bắt buộc)
- **Authentic Local Experience** (ưu tiên 1): ảnh và thông tin thật của Hòn Sơn; không dùng ảnh stock nước ngoài giả làm Hòn Sơn; không bịa giá, đánh giá, số sao. Nhãn trạng thái xác minh (chính chủ / hồ sơ Maps / công khai / cần xác minh) luôn hiển thị.
- **Modern Island Tourism**: giữ bảng màu hiện có trong `:root` của `style.css` (`--sea`, `--sea-d`, `--sea-l`, `--coral`, `--sand`, `--ink`, `--muted`). Thêm màu mới thì khai báo biến CSS, không viết mã màu rời rạc.
- **Premium Editorial Design**: thứ bậc chữ rõ (font "Be Vietnam Pro", hỗ trợ đầy đủ dấu tiếng Việt), ảnh lớn, khoảng trắng rộng, tối đa 2 kiểu nút chính (`btn--primary` cho hành động chính như Gọi/Đặt, `btn--sea` cho phụ).
- Mobile-first: phần lớn khách xem bằng điện thoại trên tàu hoặc trên đảo, mạng yếu. Nút Gọi/Zalo/Chỉ đường luôn dễ bấm (vùng chạm ≥ 44px).

## Chọn skill thiết kế
- Quyết định thiết kế (phong cách, bố cục, màu, font): **`ui-ux-pro-max`** là skill chính.
- Viết mã giao diện: **`frontend-design`** bổ trợ.
- Soát lỗi, đánh giá, đánh bóng: **`impeccable`**; kiểm tra tuân thủ chuẩn web và accessibility: **`web-design-guidelines`**.
- Token màu/khoảng cách: **`design-system`**, nhưng xuất ra **biến CSS thuần** trong `style.css`, không thêm file build.
- Logo/banner/ảnh mạng xã hội: `design`, `banner-design`, `brand`, `image`.

## Xử lý hướng dẫn trùng lặp hoặc xung đột
Nhiều skill thiết kế đưa ra lời khuyên khác nhau. Áp dụng theo thứ tự:
1. Yêu cầu của chủ dự án và file này thắng mọi skill.
2. **Công nghệ**: website là HTML/CSS/JS thuần, không có build. Bỏ qua mọi hướng dẫn yêu cầu Tailwind, shadcn/ui, React, Next.js, npm package hay framework (từ một phần `ui-ux-pro-max`, `frontend-design`, `impeccable`).
3. **Thương hiệu**: bỏ qua `brand-guidelines` có sẵn của Claude (thương hiệu Anthropic, đã gỡ khỏi repo) và các theme có sẵn của `theme-factory`; màu và font lấy từ `style.css`.
4. **Phong cách**: khi skill gợi ý phong cách "táo bạo", "nghệ thuật", brutalist, neon, glassmorphism nặng… mà trái với ba trụ cột ở trên, giữ ba trụ cột.
5. **Hiệu ứng**: chỉ dùng chuyển động nhẹ (≤ 300ms), tôn trọng `prefers-reduced-motion`; không thêm thư viện animation.
6. Khi `ui-ux-pro-max` và `impeccable` mâu thuẫn: `ui-ux-pro-max` quyết định hướng thiết kế, `impeccable` chỉ dùng để tìm lỗi và đánh bóng.
7. Không chạy `design-taste-frontend` trừ khi được gọi tên.

## Nội dung chữ
- Tiếng Việt có dấu, giọng thân thiện, ngắn gọn, đúng sự thật. Skill chính: `copywriting`; sửa câu chữ: `copy-editing`.
- Không đổi tên, số điện thoại, mã danh bạ, trạng thái của địa điểm khi "sửa câu chữ".
