# Hòn Sơn Travel — Hệ sinh thái du lịch đảo Hòn Sơn

Website tĩnh (HTML + CSS + JavaScript thuần), không cần cài đặt, không cần server.

## Cách xem web
- **Cách nhanh nhất:** bấm đúp vào `index.html` để mở bằng Chrome / Edge.
- **Hoặc chạy server cục bộ** (nếu máy có Python): mở terminal trong thư mục này, chạy
  `python -m http.server 8000` rồi vào http://localhost:8000
- **Hoặc** dùng VS Code + tiện ích *Live Server* → chuột phải `index.html` → *Open with Live Server*.

## Cấu trúc
```
index.html            Khung trang (header, footer, nút Zalo/Gọi)
assets/css/style.css  Giao diện
assets/js/data.js      Thông tin liên hệ, danh mục, blog, FAQ, gói đối tác
assets/js/directory.js Danh bạ địa điểm (tạo từ file Excel)
tools/import_excel.py  Script chuyển Excel -> directory.js
assets/js/app.js      Logic: điều hướng, tìm kiếm, lọc, lưu yêu thích, form
assets/img/           Đặt ảnh thật ở đây
```

## Các trang
| Đường dẫn | Nội dung |
|---|---|
| `#/` | Trang chủ: tìm kiếm, thông tin đảo, danh mục, nổi bật, check-in, lưu trú, ăn uống, tour, cách di chuyển, bản đồ, blog, FAQ |
| `#/danh-muc/homestay` … | Danh sách theo danh mục, lọc theo khu vực, sắp xếp |
| `#/tim-kiem?q=...` | Tìm kiếm toàn site (gõ không dấu vẫn tìm được) |
| `#/dia-diem/<id>` | Trang chi tiết: mô tả, tiện ích, bản đồ, nút Gọi / Zalo / Chỉ đường / Lưu / Chia sẻ |
| `#/blog`, `#/blog/<slug>` | Blog du lịch |
| `#/doi-tac` | Gói đối tác + form đăng ký gian hàng |
| `#/lien-he`, `#/gioi-thieu`, `#/yeu-thich` | Liên hệ, giới thiệu đảo, địa điểm đã lưu |

## Danh bạ địa điểm (từ file Excel)
- Toàn bộ địa điểm nằm trong `assets/js/directory.js`, tạo từ file `Danh_ba_du_lich_Hon_Son_cap_nhat.xlsx`.
- Mỗi mục có: mã danh bạ (`code`), khu vực, đơn vị, hotline, link Google Maps, website, fanpage, booking, trạng thái và ghi chú.
- Web hiện nhãn theo trạng thái: ✔ Có nguồn chính chủ · 📍 Có hồ sơ Google Maps · ⓘ Có nguồn công khai · ⏳ Cần xác minh.
- Khi cập nhật file Excel, chạy lại (cần Python):
  `pip install openpyxl` rồi `python tools/import_excel.py "duong-dan/file.xlsx"`.
  Mô tả, emoji và id cố định cho từng mã nằm trong `OVERRIDES` ở đầu script.

## Việc cần làm trước khi đưa lên mạng
1. Sửa `SITE` trong `assets/js/data.js`: hotline, Zalo, email, mạng xã hội (hiện là số giả `0900 000 000`).
2. Gọi xác minh các mục "Cần xác minh" và bổ sung hotline, khu vực, mô tả trong Excel rồi chạy lại script.
3. Thêm ảnh thật: chép vào `assets/img/` và thêm `img: "assets/img/ten-anh.jpg"` cho địa điểm / bài blog.
4. Form đăng ký đối tác & liên hệ hiện chỉ lưu tạm trong trình duyệt: cần nối với Google Form, email (Formspree…) hoặc backend.
5. Đưa lên mạng miễn phí: Netlify / Vercel / GitHub Pages (chỉ cần kéo thả cả thư mục).

## Thêm một địa điểm bằng tay
Trong `assets/js/directory.js`, thêm vào mảng `LISTINGS`:
```js
{ "id": "ten-khong-dau", "code": "HS03-025", "cat": "homestay", "name": "Tên cơ sở", "type": "Homestay",
  "area": "Bãi Bàng", "provider": "Tên đơn vị", "phone": "09xxxxxxxx", "maps": "https://maps...",
  "website": "", "social": "", "booking": "", "status": "Có hồ sơ địa điểm", "note": "",
  "short": "Mô tả ngắn", "desc": "Mô tả chi tiết", "img": "assets/img/anh.jpg" },
```
`cat` phải là một trong: checkin, homestay, khach-san, resort, nha-hang, quan-an, cafe, dich-vu, tour, cong-ty-tour.

## Trang tĩnh cho SEO

Mỗi địa điểm, danh mục và bài cẩm nang có một trang HTML thật (`/dia-diem/<id>/`, `/danh-muc/<slug>/`, `/blog/<slug>/`) để Google lập chỉ mục, kèm `sitemap.xml` và `robots.txt`. Các trang này được sinh tự động, đừng sửa tay. Sau khi cập nhật dữ liệu, chạy:

```
node tools/build_static.js
```

Link cũ dạng `#/...` vẫn hoạt động như trước.

## Admin Dashboard (`/admin/`)
Trang quản trị có mật khẩu, gom tình trạng hoạt động, uptime, deploy, số địa điểm, bảo mật, lượt truy cập, tốc độ và SEO vào một nơi.
- Mã: `admin/` (giao diện), `api/admin/*` (Vercel Functions, Node, không thư viện ngoài), `.github/workflows/uptime.yml` (kiểm tra website mỗi 15 phút).
- Biến môi trường cần đặt trong Vercel > Settings > Environment Variables (không bao giờ commit):
  - `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`: tạo bằng `node tools/hash_admin_password.js`.
  - `VERCEL_TOKEN`: token Vercel giới hạn team khan-inseas-projects, cho phần Lượt truy cập (Vercel Web Analytics API).
  - `PSI_API_KEY`: khoá Google Cloud chỉ cho PageSpeed Insights API, cho phần Tốc độ.
  - Phần SEO (chọn một): `GSC_OAUTH_CLIENT_ID`, `GSC_OAUTH_CLIENT_SECRET`, `GSC_OAUTH_REFRESH_TOKEN` (OAuth bằng tài khoản Google của chủ dự án, phạm vi webmasters.readonly, được ưu tiên), hoặc `GSC_CREDENTIALS` (file JSON service account, quyền Restricted trong Search Console).
  - `GITHUB_TOKEN`: fine-grained token chỉ đọc cho repo này (Actions, Commit statuses, Contents, Administration, Dependabot alerts, Secret scanning alerts, Metadata: read).
- Trang và API có `noindex`, không nằm trong sitemap; mọi `/api/admin/*` (trừ đăng nhập) bắt buộc cookie phiên ký HMAC.
