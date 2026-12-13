# Hòn Sơn Travel: hướng dẫn cho Claude

Website du lịch đảo Hòn Sơn (Kiên Giang). Chủ dự án viết yêu cầu bằng **tiếng Việt**: luôn trả lời bằng tiếng Việt, câu đầy đủ, dễ hiểu với người không chuyên kỹ thuật.

## Dự án
- Website tĩnh, không có bước build: `index.html`, `assets/css/style.css`, `assets/js/data.js` (thông tin site, danh mục, blog, FAQ, gói đối tác), `assets/js/directory.js` (171 địa điểm, sinh từ Excel), `assets/js/app.js` (router dạng `#/...`, tìm kiếm, lọc, yêu thích, form).
- `tools/import_excel.py` chuyển file Excel danh bạ thành `directory.js` (có `OVERRIDES` cho id, mô tả, emoji).
- Deploy: GitHub `main` → Vercel **tự deploy production** (https://hon-son-travel.vercel.app). Nhánh khác chỉ tạo bản Preview.
- `.claude/` và `CLAUDE.md` không được đưa lên website (đã có trong `.vercelignore`).

## Quy tắc bắt buộc (ưu tiên cao nhất)
1. **Không deploy production khi chưa được duyệt**: không push, merge hay commit thẳng vào `main`. Làm trên nhánh riêng, mở PR, gửi link Preview, chờ chủ dự án đồng ý.
2. **Bảo toàn dữ liệu 171 địa điểm** trong `directory.js` và mọi chức năng hiện có (tìm kiếm, lọc, yêu thích, các route, nút Gọi/Zalo/Chỉ đường, form). Chi tiết: `.claude/rules/development.md`.
3. **Không tự ý đổi API, database, business logic** (cấu trúc dữ liệu `LISTINGS`, danh mục `cat`, trạng thái xác minh, cách router hoạt động, nơi form lưu dữ liệu). Cần đổi thì đề xuất trước, chờ duyệt.
4. **Chưa thay đổi giao diện website** trong giai đoạn hiện tại, trừ khi chủ dự án yêu cầu rõ ràng trong lần làm việc đó.
5. Sau mỗi thay đổi lớn: chạy kiểm tra trong `.claude/rules/quality-assurance.md` (responsive, accessibility, SEO, hiệu suất, số địa điểm) và báo kết quả.
6. Không ghi API key, token, mật khẩu vào repo. Số điện thoại/Zalo thật chỉ lấy từ chủ dự án.
7. Việc liên quan bảo mật theo `.claude/rules/security.md`: không kiểm thử phá hoại trên production, không chạy script bên thứ ba khi chưa được duyệt, không làm hỏng Google Maps, Zalo, mạng xã hội, đặt phòng.

## Định hướng thương hiệu
Ba trụ cột, theo thứ tự ưu tiên khi phải chọn:
1. **Authentic Local Experience**: con người, ẩm thực, nghề biển và địa danh thật của Hòn Sơn; thông tin đúng, có nguồn; không bịa đặt địa điểm, giá, đánh giá.
2. **Modern Island Tourism**: sạch, sáng, nhiều khoảng thở; màu biển (`--sea`), san hô (`--coral`), cát (`--sand`); thao tác nhanh trên điện thoại.
3. **Premium Editorial Design**: typography rõ thứ bậc, ảnh lớn chất lượng thật, bố cục kiểu tạp chí du lịch; tránh vẻ template rẻ tiền và hiệu ứng thừa.

## Skill Routing
Có 96 skill trong `.claude/skills/` (90 skill chung + 6 skill bảo mật, xem mục Security Skill Routing). **Không dùng tất cả cùng lúc.** Với mỗi yêu cầu:
1. Xác định yêu cầu thuộc nhóm nào trong bảng dưới (có thể 1–2 nhóm).
2. Dùng **1 skill chính** của nhóm; thêm tối đa **2 skill bổ trợ** khi thật sự cần. Tổng cộng không quá 3 skill cho một yêu cầu.
3. Đọc file rule của nhóm trước khi làm.
4. Khi bắt đầu, nói ngắn gọn bằng tiếng Việt skill nào đang dùng và vì sao.
5. Skill ở mục "Không dùng" hoặc "Chỉ khi được yêu cầu" thì không tự kích hoạt.

| Nhóm | Ví dụ yêu cầu tiếng Việt | Skill chính | Skill bổ trợ | Rule |
|---|---|---|---|---|
| Thiết kế giao diện / UX | "làm đẹp trang chủ", "thiết kế lại trang địa điểm", "đổi màu, font" | `ui-ux-pro-max` | `frontend-design`, `impeccable`, `web-design-guidelines`, `design-system` | ui-ux.md |
| Đánh giá / soát lỗi giao diện | "kiểm tra giao diện", "trang này có ổn không" | `impeccable` | `web-design-guidelines` | ui-ux.md, quality-assurance.md |
| Logo, banner, ảnh quảng cáo | "làm banner Facebook", "thiết kế logo" | `banner-design` hoặc `design` | `brand`, `image` | ui-ux.md |
| Giọng văn, nhận diện thương hiệu | "viết slogan", "bộ nhận diện" | `brand` | `copywriting` | ui-ux.md |
| Sửa lỗi, thêm tính năng (JS/HTML/CSS) | "nút lưu không chạy", "thêm bộ lọc giá" | (không cần skill, theo development.md) | `webapp-testing` | development.md |
| Cập nhật dữ liệu địa điểm từ Excel | "cập nhật danh bạ", "thêm 10 homestay" | `xlsx` | — | development.md |
| Deploy, tối ưu Vercel | "đưa lên mạng", "web chậm" | `deploy-to-vercel` | `vercel-optimize`, `vercel-cli-with-tokens` | development.md |
| SEO kỹ thuật, kiểm tra SEO | "web không lên Google", "audit SEO" | `seo-audit` | `schema`, `site-architecture` | seo.md |
| Schema / dữ liệu có cấu trúc | "thêm schema", "rich snippet" | `schema` | `seo-audit` | seo.md |
| Xuất hiện trên AI (ChatGPT, Perplexity) | "để AI giới thiệu Hòn Sơn Travel" | `ai-seo` | `schema`, `content-strategy` | seo.md |
| Trang SEO hàng loạt cho địa điểm | "mỗi homestay một trang SEO" | `programmatic-seo` | `site-architecture`, `schema` | seo.md |
| Chiến lược nội dung, blog | "lên kế hoạch blog", "viết bài cẩm nang" | `content-strategy` | `copywriting`, `ai-seo` | seo.md |
| Backlink, đăng ký danh bạ | "tăng backlink", "đăng web lên các trang du lịch" | `link-building` | `directory-submissions` | seo.md |
| Đối thủ | "so sánh với các web du lịch khác" | `competitor-profiling` | `competitors`, `reverse-engineer-marketing` | seo.md |
| Viết / sửa nội dung | "viết mô tả", "sửa lại câu chữ" | `copywriting` | `copy-editing`, `writing-guidelines` | ui-ux.md |
| Mạng xã hội, video | "lên lịch đăng Facebook/TikTok" | `social` | `video`, `image` | — |
| Quảng cáo trả phí | "chạy quảng cáo Facebook/Google" | `ads` | `ad-creative` | — |
| Kế hoạch marketing | "kế hoạch marketing mùa hè" | `marketing-plan` | `marketing-ideas`, `marketing-psychology` | — |
| Đối tác, bán gói gian hàng | "tìm thêm đối tác", "tài liệu chào đối tác" | `sales-enablement` | `pricing`, `offers`, `prospecting`, `cold-email` | — |
| Tăng chuyển đổi, form | "tăng lượt gọi/Zalo", "form đăng ký ít người điền" | `cro` | `popups`, `signup`, `ab-testing` | quality-assurance.md |
| Đo lường | "gắn Google Analytics", "đo lượt bấm gọi" | `analytics` | `conversion-tracking`, `attribution` | development.md |
| Email, SMS, Zalo marketing | "gửi email cho khách" | `emails` | `sms`, `lead-magnets` | — |
| Sự kiện, PR, KOL | "lễ hội", "mời KOL", "báo chí" | `events` | `public-relations`, `influencer-marketing`, `co-marketing`, `community-marketing` | — |
| Kiểm thử website | "test lại toàn bộ web" | `webapp-testing` | `web-design-guidelines` | quality-assurance.md |
| Tài liệu Word/PDF/PowerPoint/Excel | "xuất báo cáo PDF", "làm slide" | `docx` / `pdf` / `pptx` / `xlsx` | `doc-coauthoring` | — |

### Security Skill Routing
Đọc `.claude/rules/security.md` trước. Vẫn giữ giới hạn 1 skill chính + tối đa 2 bổ trợ. Website tĩnh nên phần Backend/API/Database/Auth chỉ dùng khi đã được duyệt thêm backend.

| Nhóm | Ví dụ yêu cầu tiếng Việt | Skill chính | Skill bổ trợ |
|---|---|---|---|
| Rà soát code theo OWASP, XSS, frontend | "web có lỗ hổng không", "kiểm tra bảo mật app.js" | `owasp-security` | `/security-review` (lệnh có sẵn) |
| Audit bảo mật toàn bộ dự án, báo cáo | "audit bảo mật toàn bộ", "pen test mã nguồn" | `security-audit` | `owasp-security` |
| Rà soát thay đổi trước khi mở PR | "PR này có an toàn không" | `/security-review` (lệnh có sẵn) | `owasp-security` |
| Thêm backend, form gửi đi, API, đăng nhập, secret, CI | "form gửi email cho tôi", "thêm GitHub Actions", "thêm biến môi trường" | `secure-builder` | `owasp-security` |
| Security headers, CSP, cấu hình Vercel/GitHub | "thêm header bảo mật", "bật bảo vệ nhánh main" | `owasp-security` | `secure-builder`, `deploy-to-vercel` |
| Dependency, script/CDN bên ngoài | "thêm thư viện", "gắn script của bên thứ ba" | `secure-builder` | `skill-supply-chain-audit` |
| Cài hoặc cập nhật skill/plugin/MCP | "cài skill mới", "skill này có an toàn không" | `skill-supply-chain-audit` | `agent-config-audit` |
| Kiểm tra cấu hình Claude Code (`.claude/`, hook, MCP, quyền) | "kiểm tra cấu hình Claude", "hook này có nguy hiểm không" | `agent-config-audit` | — |
| Sự cố: lộ token, skill độc hại, agent làm việc lạ | "tôi lỡ dán token", "skill này đã chạy lệnh lạ" | `agent-incident-response` | `agent-config-audit` |

### Skill dùng khi phù hợp (ít gặp)
`launch`, `referrals`, `free-tools`, `customer-research`, `product-marketing`, `marketing-council`, `marketing-loops`, `slides`, `internal-comms`, `doc-coauthoring`, `skill-creator` (khi muốn tạo/sửa skill).

### Chỉ khi được yêu cầu đích danh
- `design-taste-frontend`: có hook tự chạy Node + Chrome khi kết thúc lượt; nặng, chỉ dùng khi chủ dự án gọi tên.
- `canvas-design`, `algorithmic-art`, `theme-factory`, `slack-gif-creator`: tạo tác phẩm/ảnh riêng, không áp vào website.
- `web-artifacts-builder`, `mcp-builder`, `claude-api`: công cụ cho nhà phát triển, không liên quan website.
- `academy-guide`, `discernment-nudge`: hướng dẫn chung về Claude.

### Không dùng cho dự án này
- `brand-guidelines`: là nhận diện thương hiệu **Anthropic**, xung đột với thương hiệu Hòn Sơn Travel.
- `ui-styling`: dựa trên shadcn/ui + Tailwind; website dùng CSS thuần.
- `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-react-view-transitions`, `vercel-react-native-skills`: dành cho React/Next.js/React Native; website không dùng React.
- `aso`, `paywalls`, `churn-prevention`, `revops`, `onboarding`: dành cho ứng dụng di động và SaaS. (`prospecting` và `cold-email` chỉ dùng để tìm, liên hệ đối tác địa phương.)

### Khi các skill mâu thuẫn
Thứ tự ưu tiên: **yêu cầu của chủ dự án > CLAUDE.md > `.claude/rules/*` > skill chính > skill bổ trợ**. Chi tiết xử lý trùng lặp hướng dẫn thiết kế nằm trong `.claude/rules/ui-ux.md`.
