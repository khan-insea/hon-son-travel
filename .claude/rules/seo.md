# Quy tắc SEO

## Mục tiêu
Khách tìm "du lịch Hòn Sơn", "homestay Hòn Sơn", "tàu đi Hòn Sơn", "Bãi Bàng", "Hòn Sơn ăn gì"… tìm thấy website; AI (ChatGPT, Gemini, Perplexity) trích dẫn website khi nói về Hòn Sơn.

## Chọn skill
- Kiểm tra, chẩn đoán: `seo-audit` (chính).
- Dữ liệu có cấu trúc JSON-LD: `schema` (TouristDestination, LodgingBusiness, Restaurant, TouristAttraction, FAQPage, BreadcrumbList, Article).
- Cấu trúc trang, URL, liên kết nội bộ: `site-architecture`.
- Trang cho từng địa điểm/danh mục: `programmatic-seo`.
- Được AI trích dẫn: `ai-seo`. Kế hoạch bài viết: `content-strategy`. Backlink, danh bạ: `link-building`, `directory-submissions`. Đối thủ: `competitor-profiling`, `competitors`.

## Hạn chế hiện tại cần biết
- Website dùng **hash router** (`#/...`): Google gần như không lập chỉ mục từng trang con, hầu hết nội dung được render bằng JS. Đây là vấn đề SEO lớn nhất.
- Cách khắc phục (ví dụ: sinh sẵn trang HTML tĩnh cho từng địa điểm/danh mục/bài blog, đổi sang URL thật, thêm `sitemap.xml`) **là thay đổi kiến trúc**: phải đề xuất và chờ duyệt, giữ nguyên các link `#/` cũ hoạt động.

## Quy tắc nội dung
- Mỗi trang: 1 thẻ `h1`, `title` ≤ 60 ký tự, `meta description` ≤ 160 ký tự, tiếng Việt có dấu, có từ khoá tự nhiên ("Hòn Sơn", "Kiên Giang", tên bãi/khu vực).
- Ảnh có `alt` mô tả thật (ví dụ "Bãi Bàng Hòn Sơn lúc hoàng hôn").
- Không nhồi từ khoá, không tạo trang mỏng trùng nội dung, không viết đánh giá giả.
- Thông tin NAP (tên, địa chỉ, điện thoại) của địa điểm phải khớp nguồn trong danh bạ; không đưa số giả (`0900 000 000`) vào schema.
- Có `robots.txt`, `sitemap.xml`, thẻ `canonical`, Open Graph khi được duyệt làm.
