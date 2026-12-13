# Quy tắc kiểm tra chất lượng (QA)

Chạy sau **mỗi thay đổi lớn** (giao diện, dữ liệu, router, SEO, thêm script). Báo kết quả cho chủ dự án bằng tiếng Việt: mục nào đạt, mục nào chưa, ảnh chụp màn hình nếu có.

## Cách chạy
- Server cục bộ: `python -m http.server 8000` rồi mở `http://localhost:8000`.
- Kiểm thử tự động: skill `webapp-testing` (Playwright). Soát giao diện: `impeccable`, `web-design-guidelines`.

## 1. Dữ liệu và chức năng (bắt buộc, không được giảm)
- Số địa điểm = 171 (lệnh đếm trong `development.md`), không trùng `id`.
- Mở được: trang chủ, mỗi danh mục, 3 trang địa điểm bất kỳ, tìm kiếm có dấu và không dấu ("bai bang"), blog, đối tác, liên hệ, giới thiệu, yêu thích.
- Lọc theo khu vực, sắp xếp, lưu/bỏ yêu thích, nút Gọi/Zalo/Chỉ đường/Chia sẻ, form đối tác và liên hệ vẫn hoạt động.
- Console trình duyệt không có lỗi mới.

## 2. Responsive
Kiểm tra ở chiều rộng 360, 390, 768, 1024, 1440 px: không tràn ngang, chữ không bị cắt, menu mở/đóng được, nút nổi Gọi/Zalo không che nội dung.

## 3. Accessibility (mục tiêu WCAG 2.2 AA)
- Độ tương phản chữ ≥ 4.5:1 (chữ lớn ≥ 3:1).
- Ảnh có `alt`; nút và link có tên rõ; dùng được bằng bàn phím, có viền focus; `lang="vi"`.
- Vùng chạm ≥ 44×44px; tôn trọng `prefers-reduced-motion`.

## 4. SEO
- `title`, `meta description`, `h1` hợp lệ; JSON-LD (nếu có) hợp lệ; không có link hỏng. Xem `seo.md`.

## 5. Hiệu suất
- Mục tiêu Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
- Ảnh nén WebP/AVIF, có `width`/`height`, `loading="lazy"` trừ ảnh đầu trang; không thêm thư viện JS/CSS nặng.
- LCP < 2.5s, CLS < 0.1 trên mạng 4G.

## 6. Trước khi đề nghị merge
- Thay đổi nằm trên nhánh riêng, có link Preview Vercel đã build xong (Ready).
- Liệt kê rõ những gì thay đổi và kết quả QA. **Không merge vào `main` khi chưa được duyệt.**
