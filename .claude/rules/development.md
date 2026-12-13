# Quy tắc phát triển và deploy

## Kiến trúc (không tự ý thay đổi)
- Website tĩnh, **không build, không npm, không framework**. Không thêm bundler, TypeScript, React, Tailwind… trừ khi chủ dự án duyệt.
- Router dạng hash trong `assets/js/app.js`: `#/`, `#/danh-muc/<slug>`, `#/dia-diem/<id>`, `#/tim-kiem?q=`, `#/blog`, `#/blog/<slug>`, `#/doi-tac`, `#/lien-he`, `#/gioi-thieu`, `#/yeu-thich`. Không đổi, xoá hay đổi tên route (link đã chia sẻ sẽ hỏng).
- **Business logic không tự ý đổi**: cấu trúc object trong `LISTINGS`, danh sách `cat` (checkin, homestay, khach-san, resort, nha-hang, quan-an, cafe, dich-vu, tour, cong-ty-tour), giá trị `status`, khoá `localStorage` của mục yêu thích và form, cách tìm kiếm không dấu. Chưa có API hay database; không tự thêm backend.
- Cần thay đổi những thứ trên: viết đề xuất (lý do, ảnh hưởng, cách lùi lại), chờ duyệt.

## Dữ liệu 171 địa điểm
- Nguồn: file Excel danh bạ → `python tools/import_excel.py "<file.xlsx>"` → `assets/js/directory.js`. Sửa hàng loạt thì sửa Excel hoặc `OVERRIDES`, rồi chạy lại script; không sửa tay hàng loạt trong `directory.js`.
- Giữ nguyên `id` của địa điểm (là URL `#/dia-diem/<id>` và trang tĩnh `/dia-diem/<id>/`).
- Sau mọi thay đổi `data.js`, `directory.js` hoặc `index.html`: chạy `node tools/build_static.js` để sinh lại trang tĩnh SEO, `sitemap.xml`, `robots.txt` và phần SEO của `index.html`. Không sửa tay các thư mục `dia-diem/`, `danh-muc/`, `blog/`.
- Sau mọi thay đổi chạm tới dữ liệu, đếm lại và so với trước:
  `node -e "global.window=globalThis;eval(require('fs').readFileSync('assets/js/directory.js','utf8'));const L=window.LISTINGS;console.log(L.length,new Set(L.map(x=>x.id)).size)"`
  Hai số in ra phải bằng nhau và bằng **171** (hoặc đúng con số chủ dự án yêu cầu); số thứ hai là số `id` không trùng.
- Không xoá địa điểm "Cần xác minh"; chỉ cập nhật khi có nguồn.
- Trước khi mở PR: chạy `node tools/security_check.js` (dữ liệu, link, secret, security headers, khoá SHA-256 của skill). GitHub Actions `security-check` chạy lại script này trên mỗi PR. Thêm hoặc cập nhật skill: kiểm tra bằng `skill-supply-chain-audit`, rồi chạy `node tools/security_check.js --update-skills-lock` (gỡ skill thì thêm `--prune`).

## Git và deploy
- `main` = **production** (Vercel tự deploy). Không push, merge, force-push vào `main` khi chưa được duyệt rõ ràng trong lần làm việc đó.
- Làm trên nhánh mới, mở PR, gửi link **Preview** của Vercel để chủ dự án xem.
- Skill: `deploy-to-vercel` (quy trình deploy), `vercel-optimize` (tốc độ, chi phí), `vercel-cli-with-tokens` (chỉ khi có token do chủ dự án cung cấp qua biến môi trường, không commit token).
- Giữ `.vercelignore` loại trừ `.claude` và `CLAUDE.md`.

## Mã nguồn
- JS thuần ES2017+, không thư viện ngoài nếu không cần; CSS dùng biến trong `:root`.
- Thay đổi nhỏ, có mục đích rõ; không định dạng lại cả file.
- Đo lường (`analytics`, `conversion-tracking`): chỉ thêm script theo dõi khi chủ dự án cung cấp ID và đồng ý; ghi chú quyền riêng tư.
