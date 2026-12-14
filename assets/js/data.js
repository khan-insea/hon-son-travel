/* =========================================================================
   HÒN SƠN TRAVEL — DỮ LIỆU WEBSITE
   -------------------------------------------------------------------------
   Toàn bộ nội dung của web nằm trong file này. Muốn thêm / sửa / xoá
   địa điểm, bài blog, thông tin liên hệ... chỉ cần sửa ở đây rồi tải lại trang.

   LƯU Ý QUAN TRỌNG:
   - Danh sách địa điểm nằm trong assets/js/directory.js (lấy từ danh bạ Excel).
     Mỗi mục có `status` (Có nguồn chính chủ / Có hồ sơ địa điểm / Có nguồn công khai /
     Cần xác minh) và web hiện nhãn tương ứng.
   - Ảnh: đặt ảnh vào thư mục assets/img/ rồi điền `img: "/assets/img/ten-anh.webp"` (có dấu / ở đầu).
     Nếu không có ảnh, web tự vẽ ảnh minh hoạ theo danh mục.
     Ảnh bài blog: img (1200px), imgSm (640px), imgAlt, credit (nguồn, tác giả, giấy phép).
     Chỉ dùng ảnh có giấy phép cho phép dùng lại và ghi nguồn; danh sách ở assets/img/CREDITS.md.
   ========================================================================= */

window.SITE = {
  name: "Hòn Sơn Travel",
  tagline: "Hệ sinh thái du lịch đảo Hòn Sơn",
  hotline: "0338 808 117",
  hotlineRaw: "0338808117",
  zalo: "0338808117",
  email: "insightads.vn@gmail.com",
  facebook: "#",
  tiktok: "#",
  youtube: "#",
  address: "Bãi Nhà, đặc khu Kiên Hải, tỉnh An Giang",
  mapQuery: "Hòn Sơn, Kiên Hải",
  // false = hotline/Zalo/email ở trên vẫn là số giả: web sẽ ẩn các nút gọi/nhắn của site.
  // Điền số thật rồi đổi thành true để hiện lại.
  contactReady: true
};

window.ISLAND_FACTS = [
  { icon: "🏝️", value: "≈11,5 km²", label: "Diện tích đảo" },
  { icon: "⛰️", value: "7 đỉnh núi", label: "Cao nhất: Ma Thiên Lãnh ~450 m" },
  { icon: "🏖️", value: "6 bãi biển", label: "Bãi Bàng, Bãi Nhà, Bãi Giếng…" },
  { icon: "⛴️", value: "≈65 km", label: "Từ Rạch Giá, tàu cao tốc ~1,5 giờ" }
];

/* Danh mục (thứ tự = thứ tự hiển thị). "group" = mục lớn trên web (xem SECTIONS bên dưới).
   Từ 14/12/2026 web KHÔNG hiển thị lưu trú (homestay, khách sạn, resort): khách tự liên hệ và
   đặt phòng trực tiếp với cơ sở. Các danh mục này có hidden: true, dữ liệu vẫn giữ trong directory.js
   (và file Excel) để có thể bật lại; muốn hiện lại thì xoá hidden: true rồi chạy node tools/build_static.js. */
window.CATEGORIES = [
  { slug: "ve-tau",    name: "Vé tàu ra đảo",   icon: "⛴️", group: "ve-tau",   desc: "Hãng tàu cao tốc Rạch Giá – Hòn Sơn và nơi đặt vé" },
  { slug: "nha-hang",  name: "Nhà hàng hải sản", icon: "🦐", group: "an-uong", desc: "Hải sản tươi, nhum, tôm tích, mực" },
  { slug: "quan-an",   name: "Quán ăn",         icon: "🍜", group: "an-uong",  desc: "Bún nghệ, cháo hàu, cơm nhà làm" },
  { slug: "cafe",      name: "Cà phê · Bar",    icon: "☕", group: "an-uong",  desc: "Cà phê view biển, ngắm hoàng hôn" },
  { slug: "tour",      name: "Trải nghiệm",     icon: "🤿", group: "giai-tri", desc: "Lặn ngắm san hô, câu mực, SUP, trekking, làng chài" },
  { slug: "cong-ty-tour", name: "Công ty tour", icon: "🧳", group: "giai-tri", desc: "Đơn vị tổ chức tour Hòn Sơn trọn gói" },
  { slug: "dich-vu",   name: "Thuê xe · Đưa đón", icon: "🛵", group: "tien-ich", desc: "Thuê xe máy, xe điện, xe ôm, đưa đón bến tàu, thuê tàu riêng" },
  { slug: "checkin",   name: "Chụp ảnh · Check-in", icon: "📸", group: "kham-pha", desc: "Đỉnh núi, bãi biển, góc chụp ảnh đẹp nhất đảo" },
  { slug: "homestay",  name: "Homestay",        icon: "🏡", group: "luu-tru",  hidden: true, desc: "Ở nhà dân, gần biển" },
  { slug: "khach-san", name: "Khách sạn · Nhà nghỉ", icon: "🏨", group: "luu-tru", hidden: true, desc: "Phòng gần cảng Bãi Nhà" },
  { slug: "resort",    name: "Resort · Bungalow", icon: "🌴", group: "luu-tru", hidden: true, desc: "Nghỉ dưỡng view biển" }
];
/* Địa điểm lẻ không hiển thị (theo id), ví dụ gói combo có kèm chỗ ở */
window.HIDDEN_LISTINGS = ["combo-ve-tau-luu-tru-thue-xe"];

/* 6 mục lớn của web (trang chủ, menu, trang đã lưu). "ho-tro" không có danh mục: trang #/ho-tro. */
window.SECTIONS = [
  { key: "ve-tau",   name: "Vé tàu",            desc: "Hãng tàu Rạch Giá – Hòn Sơn, nơi đặt vé, lịch tàu.", href: "#/danh-muc/ve-tau" },
  { key: "an-uong",  name: "Ăn uống",           desc: "Hải sản tươi, món bản địa, cà phê view biển.", href: "#/danh-muc/nha-hang" },
  { key: "giai-tri", name: "Giải trí",          desc: "Lặn ngắm san hô, câu mực, trekking, tour làng chài.", href: "#/danh-muc/tour" },
  { key: "tien-ich", name: "Tiện ích",          desc: "Thuê xe máy, xe điện, xe ôm, đưa đón bến tàu.", href: "#/danh-muc/dich-vu" },
  { key: "ho-tro",   name: "Cứu hộ · Hỗ trợ",   desc: "Số khẩn cấp 112, 113, 114, 115 và hotline hỗ trợ du khách.", href: "#/ho-tro" },
  { key: "kham-pha", name: "Chụp ảnh · Check-in", desc: "Đỉnh núi, bãi biển, góc ngắm hoàng hôn.", href: "#/danh-muc/checkin" }
];

/* Số điện thoại khẩn cấp toàn quốc (gọi miễn phí, 24/7). Chỉ thêm số địa phương khi có nguồn chính thức. */
window.SUPPORT_PHONES = [
  { num: "112", name: "Tìm kiếm cứu nạn", desc: "Gặp nạn trên biển hoặc trên núi, lạc đường, mất liên lạc, thiên tai." },
  { num: "113", name: "Công an", desc: "Mất cắp, gây rối, cần bảo vệ an ninh trật tự." },
  { num: "114", name: "Cứu hoả, cứu nạn cứu hộ", desc: "Cháy nổ, tai nạn cần cứu người, cứu tài sản." },
  { num: "115", name: "Cấp cứu y tế", desc: "Tai nạn, đuối nước, bệnh cấp tính cần xe cấp cứu." }
];

/* Khu vực dùng cho bộ lọc: tự lấy từ dữ liệu địa điểm (xem app.js) */

/* ĐỊA ĐIỂM / GIAN HÀNG: nằm trong assets/js/directory.js
   (tạo từ file Excel "Danh_ba_du_lich_Hon_Son_cap_nhat.xlsx" bằng tools/import_excel.py). */

/* -------------------------------------------------------------------------
   BLOG
   ------------------------------------------------------------------------- */
window.POSTS = [
  { slug: "kinh-nghiem-du-lich-hon-son-tu-tuc", title: "Kinh nghiệm du lịch Hòn Sơn tự túc từ A đến Z", cover: "🧭",
    img: "/assets/img/blog/tau-ca-kien-giang-1200.webp", imgSm: "/assets/img/blog/tau-ca-kien-giang-640.webp",
    imgAlt: "Tàu cá màu xanh đỏ neo trên biển xanh ngoài khơi Phú Quốc",
    credit: { caption: "Tàu cá ngoài khơi Phú Quốc, vùng biển Tây Nam", author: "Elmschrat", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Fishing_boat_Phu_Quoc.jpg" },
    date: "2026-12-01", read: "8 phút", tags: ["Kinh nghiệm", "Tự túc"],
    excerpt: "Đi tàu gì, ăn gì, đi đâu chơi, gặp sự cố gọi ai — mọi điều cần biết trước chuyến đi đảo Hòn Sơn.",
    body: `
<p>Hòn Sơn (còn gọi là Hòn Sơn Rái, đảo Lại Sơn) là hòn đảo yên bình ở vùng biển Tây Nam, nay thuộc <strong>đặc khu Kiên Hải, tỉnh An Giang</strong> (trước đây thuộc xã Lại Sơn, huyện Kiên Hải, tỉnh Kiên Giang). Đảo rộng khoảng 11,5 km², cách Rạch Giá khoảng 65 km, nổi tiếng với 7 đỉnh núi và 6 bãi biển còn hoang sơ.</p>
<h2>1. Thời điểm nên đi</h2>
<p>Đẹp nhất là <strong>từ tháng 11 đến tháng 5</strong>: biển lặng, trời trong, tàu chạy ổn định. Mùa mưa bão (khoảng tháng 6–10) biển có thể động, tàu dễ bị huỷ chuyến.</p>
<h2>2. Di chuyển ra đảo</h2>
<ul>
<li><strong>Đến Rạch Giá:</strong> từ TP.HCM đi xe khách giường nằm khoảng 5–6 giờ, hoặc bay đến sân bay Rạch Giá.</li>
<li><strong>Tàu cao tốc Rạch Giá – Hòn Sơn:</strong> khoảng 1,5 giờ, giá tham khảo ~160.000đ/lượt. Nên đi chuyến xe đêm để kịp tàu sáng.</li>
<li><strong>Trên đảo:</strong> thuê xe máy (~200.000đ/ngày), hoặc đi bộ quanh khu Bãi Nhà.</li>
</ul>
<h2>3. Chỗ ở</h2>
<p>Khu <strong>Bãi Nhà</strong> gần cảng, tiện ăn uống; <strong>Bãi Bàng</strong> gần bãi tắm đẹp; <strong>Bãi Giếng</strong> gần chợ hải sản. Bạn liên hệ và đặt phòng trực tiếp với chủ nhà; dịp lễ, cuối tuần nên đặt sớm.</p>
<h2>4. Ăn gì?</h2>
<p>Nhum nướng mỡ hành, tôm tích hấp, gỏi cá trích cuốn bánh tráng, canh chua cá rìa, cháo hàu và bún nghệ buổi sáng. Mẹo: ra chợ Bãi Giếng mua hải sản rồi nhờ quán chế biến.</p>
<h2>5. Lưu ý</h2>
<ul><li>Mang tiền mặt, ATM trên đảo rất hạn chế.</li><li>Giữ gìn vệ sinh, không xả rác ra biển.</li><li>Kiểm tra lịch tàu trước 1 ngày vì có thể thay đổi theo thời tiết.</li></ul>
<p class="note">Thông tin giá và lịch tàu mang tính tham khảo, vui lòng kiểm tra lại trước chuyến đi.</p>` },
  { slug: "lich-trinh-hon-son-2-ngay-1-dem", title: "Lịch trình Hòn Sơn 2 ngày 1 đêm cho nhóm bạn", cover: "🗓️",
    img: "/assets/img/blog/ben-ca-ba-hon-1200.webp", imgSm: "/assets/img/blog/ben-ca-ba-hon-640.webp",
    imgAlt: "Bến cá Ba Hòn với hàng tàu cá xanh đỏ và núi đá phía sau",
    credit: { caption: "Bến cá Ba Hòn, Kiên Lương", author: "Bùi Thụy Đào Nguyên", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:B%E1%BA%BFn_c%C3%A1_Ba_H%C3%B2n.jpg" },
    date: "2026-11-20", read: "5 phút", tags: ["Lịch trình"],
    excerpt: "Lịch trình gọn gàng, đủ leo núi, tắm biển, ăn hải sản và ngắm hoàng hôn.",
    body: `
<h2>Ngày 1: Bãi Nhà – Bãi Bàng – Hoàng hôn</h2>
<ul>
<li><strong>Sáng:</strong> Tàu cao tốc từ Rạch Giá, cập Bãi Nhà. Nhận xe máy, gửi đồ.</li>
<li><strong>Trưa:</strong> Ăn hải sản, nghỉ ngơi.</li>
<li><strong>Chiều:</strong> Tắm biển Bãi Bàng, ghé Cổng Trời chụp ảnh.</li>
<li><strong>Tối:</strong> Ngắm hoàng hôn ở Bãi Thiên Tuế, ăn tối nướng hải sản.</li>
</ul>
<h2>Ngày 2: Ma Thiên Lãnh – Chợ Bãi Giếng – Về đất liền</h2>
<ul>
<li><strong>4:30:</strong> Leo đỉnh Ma Thiên Lãnh đón bình minh.</li>
<li><strong>8:00:</strong> Ăn bún nghệ, dạo chợ Bãi Giếng mua quà.</li>
<li><strong>Trưa:</strong> Trả phòng, lên tàu về Rạch Giá.</li>
</ul>
<p>Muốn đi có người dẫn? Xem <a href="#/danh-muc/cong-ty-tour">các công ty tour</a> và <a href="#/danh-muc/tour">trải nghiệm</a> trên đảo.</p>` },
  { slug: "an-gi-o-hon-son", title: "Ăn gì ở Hòn Sơn? 8 món hải sản phải thử", cover: "🦀",
    img: "/assets/img/blog/hai-san-vn-1200.webp", imgSm: "/assets/img/blog/hai-san-vn-640.webp",
    imgAlt: "Đĩa nghêu hấp và tôm luộc trên đĩa sứ hoa xanh",
    credit: { caption: "Đĩa nghêu và tôm ở một quán ăn miền Trung", author: "Ji-Elle", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Coquillages_et_crevettes_au_Vietnam.jpg" },
    date: "2026-11-05", read: "4 phút", tags: ["Ẩm thực"],
    excerpt: "Từ nhum nướng mỡ hành đến gỏi cá trích — hương vị biển Tây đậm đà.",
    body: `
<ol>
<li><strong>Nhum nướng mỡ hành</strong> — béo, ngọt, thơm.</li>
<li><strong>Tôm tích hấp gừng</strong> — thịt chắc, ngọt.</li>
<li><strong>Gỏi cá trích cuốn bánh tráng</strong> — đặc sản biển Kiên Giang xưa.</li>
<li><strong>Canh chua cá rìa</strong> — thanh mát.</li>
<li><strong>Cá ba thú chiên</strong> — giòn rụm, chấm nước mắm me.</li>
<li><strong>Lẩu hải sản</strong> — hợp đi nhóm.</li>
<li><strong>Cháo hàu</strong> — ấm bụng buổi sáng.</li>
<li><strong>Bún nghệ</strong> — món điểm tâm quen thuộc của người dân đảo.</li>
</ol>
<p>Xem <a href="#/danh-muc/nha-hang">nhà hàng hải sản</a> và <a href="#/danh-muc/quan-an">quán ăn</a> trên đảo.</p>` },
  { slug: "6-bai-bien-hon-son", title: "Khám phá 6 bãi biển đẹp của đảo Hòn Sơn", cover: "🏖️",
    img: "/assets/img/blog/dao-nam-du-1200.webp", imgSm: "/assets/img/blog/dao-nam-du-640.webp",
    imgAlt: "Vịnh cát nhỏ sóng trắng dưới đồi dừa xanh ở đảo Nam Du",
    credit: { caption: "Một góc đảo Nam Du, đặc khu Kiên Hải", author: "Nguyenhai314", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Dao_Nam_Du.jpg" },
    date: "2026-10-18", read: "6 phút", tags: ["Check-in", "Bãi biển"],
    excerpt: "Bãi Bàng, Bãi Nhà, Bãi Giếng, Bãi Bấc, Bãi Thiên Tuế… mỗi bãi một vẻ.",
    body: `
<p>Hòn Sơn có 6 bãi biển, mỗi bãi mang một nét riêng:</p>
<ul>
<li><a href="#/dia-diem/bai-bang"><strong>Bãi Bàng</strong></a> — cát trắng, nước trong, đẹp nhất đảo.</li>
<li><a href="#/dia-diem/bai-nha"><strong>Bãi Nhà</strong></a> — cảng tàu, trung tâm sinh hoạt.</li>
<li><a href="#/dia-diem/bai-giuong"><strong>Bãi Giếng</strong></a> — chợ hải sản buổi sáng.</li>
<li><a href="#/dia-diem/bai-bac"><strong>Bãi Bấc</strong></a> — yên tĩnh, ít người.</li>
<li><a href="#/dia-diem/bai-thien-tue"><strong>Bãi Thiên Tuế</strong></a> — hoàng hôn tuyệt đẹp.</li>
<li><a href="#/dia-diem/bai-xep"><strong>Bãi Xếp</strong></a> — ghềnh đá xếp lớp, hoang sơ.</li>
</ul>
<p class="note">Tên gọi các bãi có thể khác nhau tuỳ nguồn; cập nhật lại theo cách gọi của người dân địa phương.</p>` }
];

window.FAQS = [
  { q: "Đi Hòn Sơn mùa nào đẹp nhất?", a: "Từ tháng 11 đến tháng 5: biển êm, trời nắng đẹp, tàu chạy ổn định." },
  { q: "Đi tàu ra Hòn Sơn mất bao lâu?", a: "Tàu cao tốc từ Rạch Giá mất khoảng 1,5 giờ. Nên đặt vé trước dịp lễ, cuối tuần." },
  { q: "Trên đảo có ATM không?", a: "Rất hạn chế. Bạn nên mang theo đủ tiền mặt; nhiều nơi nhận chuyển khoản." },
  { q: "Có thể mang xe máy ra đảo?", a: "Có thể gửi xe theo tàu (có phụ phí). Thuê xe trên đảo thường tiện và rẻ hơn." },
  { q: "Gặp sự cố trên đảo thì gọi ai?", a: "Gọi 112 (tìm kiếm cứu nạn), 113 (công an), 114 (cứu hoả, cứu hộ) hoặc 115 (cấp cứu). Các số này miễn phí, gọi được 24/7. Xem trang Cứu hộ và hỗ trợ." },
  { q: "Tôi muốn đưa cơ sở kinh doanh của mình lên web?", a: "Vào mục Đối tác, điền form đăng ký gian hàng. Gói Cơ bản miễn phí." }
];

window.PLANS = [
  { name: "Cơ bản", price: "Miễn phí", features: ["Hiển thị trong danh mục", "Thông tin liên hệ, giờ mở cửa", "1 ảnh đại diện"] },
  { name: "Nổi bật", price: "299.000đ/tháng", featured: true, features: ["Nhãn HOT & ưu tiên đầu danh mục", "Album tới 10 ảnh", "Xuất hiện trang chủ", "Nút gọi / Zalo trực tiếp"] },
  { name: "Đối tác chiến lược", price: "Liên hệ", features: ["Bài blog giới thiệu riêng", "Quảng bá trên mạng xã hội", "Nhận đặt chỗ qua web", "Báo cáo lượt xem"] }
];

/* Khu vực trên đảo (trang #/khu-vuc). "match": địa điểm có trường area chứa chuỗi này thuộc khu vực.
   "spot": id địa điểm check-in đại diện (lấy mô tả và link bản đồ). Chưa có toạ độ đã xác minh. */
window.AREA_GUIDE = [
  { key: "bai-nha", name: "Bãi Nhà", spot: "bai-nha", match: ["Bãi Nhà"] },
  { key: "bai-bac", name: "Bãi Bấc", spot: "bai-bac", match: ["Bãi Bấc"] },
  { key: "bai-gieng", name: "Bãi Giếng", spot: "bai-giuong", match: ["Bãi Giếng"] },
  { key: "bai-bang", name: "Bãi Bàng", spot: "bai-bang", match: ["Bãi Bàng"] },
  { key: "bai-xep", name: "Bãi Xếp", spot: "bai-xep", match: ["Bãi Xếp"] },
  { key: "bai-thien-tue", name: "Bãi Thiên Tuế", spot: "bai-thien-tue", match: ["Bãi Thiên Tuế"] },
  { key: "ma-thien-lanh", name: "Núi Ma Thiên Lãnh", spot: "dinh-ma-thien-lanh", match: ["Ma Thiên Lãnh"] }
];
