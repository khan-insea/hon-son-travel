/* Hòn Sơn Travel: ứng dụng 1 trang (không cần server, mở index.html là chạy) */
(function () {
  "use strict";
  const S = window.SITE, POSTS = window.POSTS;
  // Lưu trú (danh mục hidden) và địa điểm trong HIDDEN_LISTINGS không hiển thị ở bất kỳ đâu trên web
  const CATS = window.CATEGORIES.filter(c => !c.hidden);
  const HIDDEN_IDS = new Set(window.HIDDEN_LISTINGS || []);
  const L = window.LISTINGS.filter(x => CATS.some(c => c.slug === x.cat) && !HIDDEN_IDS.has(x.id));
  const isHiddenId = id => !L.some(x => x.id === id) && window.LISTINGS.some(x => x.id === id);
  const isHiddenCat = slug => window.CATEGORIES.some(c => c.slug === slug && c.hidden);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app");
  const catBy = Object.fromEntries(CATS.map(c => [c.slug, c]));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  const zaloUrl = n => "https://zalo.me/" + String(n || "").replace(/\D/g, "");
  const mapsUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
  const mapsEmbed = q => "https://www.google.com/maps?q=" + encodeURIComponent(q) + "&z=14&output=embed";
  const ico = (id, cls = "") => `<svg class="ico ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const catIco = (slug, cls = "") => ico("c-" + (catBy[slug] ? slug : "checkin"), cls);
  const CONTACT_OK = !!S.contactReady;           // false = số hotline/Zalo của site còn là số giả
  const realLink = u => u && u !== "#";
  // Bảo mật: chỉ nhận link http(s) từ dữ liệu, chặn javascript:, data:… (trả về "" nếu không hợp lệ)
  const safeUrl = u => { const s = String(u || "").trim(); try { return /^https?:$/.test(new URL(s).protocol) ? s : ""; } catch (_) { return ""; } };
  const STATUS = {
    "Có nguồn chính chủ": { cls: "ok", icon: "i-check", label: "Có nguồn chính chủ", rank: 0 },
    "Có hồ sơ địa điểm": { cls: "map", icon: "i-pin", label: "Có hồ sơ Google Maps", rank: 1 },
    "Có hồ sơ Maps": { cls: "map", icon: "i-pin", label: "Có hồ sơ Google Maps", rank: 1 },
    "Có nguồn công khai": { cls: "pub", icon: "i-info", label: "Có nguồn công khai", rank: 2 },
    "Cần xác minh": { cls: "todo", icon: "i-clock", label: "Cần xác minh", rank: 3 }
  };
  const STATUS_HELP = {
    ok: "Thông tin lấy từ website, fanpage hoặc hotline của chính cơ sở.",
    map: "Cơ sở có hồ sơ trên Google Maps; thông tin chưa được chủ cơ sở xác nhận.",
    pub: "Thông tin từ đại lý, báo chí hoặc trang tổng hợp công khai.",
    todo: "Có trong danh bạ khảo sát nhưng chưa kiểm tra riêng. Hãy gọi xác nhận trước khi đến."
  };
  const st = it => STATUS[it.status] || STATUS["Cần xác minh"];
  const stTag = it => `<span class="tag tag--st-${st(it).cls}">${ico(st(it).icon)}${st(it).label}</span>`;
  const OFF_ISLAND = /Rạch Giá|Cần Thơ|Long Xuyên|TP\.HCM|Ngọc Chúc|Nam Du|Tiên Hải/;
  const offIsland = it => OFF_ISLAND.test(it.area || "");
  const AREAS = [...new Set(L.map(x => x.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  const phoneFmt = p => String(p || "").replace(/^(\d{4})(\d{3})(\d+)$/, "$1 $2 $3");
  const placeMaps = it => safeUrl(it.maps) || mapsUrl(`${it.name} Hòn Sơn An Giang`);
  const fmtDate = d => new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
  const byRank = (a, b) => st(a).rank - st(b).rank || (b.phone ? 1 : 0) - (a.phone ? 1 : 0);
  const GROUPS = window.SECTIONS;
  const SOS = window.SUPPORT_PHONES || [];
  const countIn = slug => L.filter(x => x.cat === slug).length;
  // URL thật (trang tĩnh cho SEO) của địa điểm, dùng khi chia sẻ
  const listingUrl = id => location.origin + "/dia-diem/" + id + "/";
  // Trang tĩnh /dia-diem/<id>/, /danh-muc/<slug>/, /blog/... mở đúng nội dung khi chưa có #/
  const pathRoute = () => { const p = location.pathname.replace(/\/+$/, ""); return /^\/(dia-diem|danh-muc|blog|khu-vuc|ho-tro)(\/|$)/.test(p) ? p : ""; };
  // Khu vực trên đảo (data.js AREA_GUIDE): gom địa điểm theo trường area
  const AG = window.AREA_GUIDE || [];
  const hubOf = it => it && it.area && !offIsland(it) ? AG.find(h => h.match.some(m => it.area.includes(m))) : null;
  const inHub = h => L.filter(x => hubOf(x) === h && x.id !== h.spot).sort(byRank);
  // Đặt chỗ: soạn sẵn tin nhắn, website không lưu (không có hỏi phòng: web không giới thiệu lưu trú)
  const BOOK = { "ve-tau": "ticket", "nha-hang": "table", "quan-an": "table", tour: "tour", "cong-ty-tour": "tour", "dich-vu": "svc" };
  const BOOK_TXT = { ticket: ["Hỏi vé tàu", "vé tàu", "Ngày đi", "Ngày về"], table: ["Đặt bàn", "đặt bàn", "Ngày đến", ""], tour: ["Hỏi lịch tour", "tour", "Ngày khởi hành", "Ngày về"], svc: ["Hỏi dịch vụ", "dịch vụ", "Ngày cần", "Đến ngày"] };

  /* ---------- Tiêu đề và mô tả trang ---------- */
  const DEFAULT_DESC = $('meta[name="description"]').getAttribute("content");
  function setMeta(title, desc) {
    document.title = title;
    $('meta[name="description"]').setAttribute("content", desc || DEFAULT_DESC);
  }

  /* ---------- Yêu thích (lưu trong trình duyệt) ---------- */
  const FKEY = "honson_favs";
  const getFavs = () => { try { return JSON.parse(localStorage.getItem(FKEY)) || []; } catch { return []; } };
  const setFavs = f => { localStorage.setItem(FKEY, JSON.stringify(f)); $("#fav-count").textContent = f.length; };
  const isFav = id => getFavs().includes(id);
  function toggleFav(id) {
    const f = getFavs(); const i = f.indexOf(id);
    i >= 0 ? f.splice(i, 1) : f.push(id); setFavs(f);
    return i < 0;
  }
  function syncFavButtons(id, on) {
    $$(`[data-fav="${CSS.escape(id)}"]`).forEach(b => {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (b.hasAttribute("data-fav-big")) b.querySelector("span").textContent = on ? "Đã lưu" : "Lưu";
    });
  }

  function toast(msg, actionLabel, action) {
    const t = $("#toast");
    t.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button">${esc(actionLabel)}</button>` : ""}`;
    if (actionLabel) t.querySelector("button").addEventListener("click", () => { t.classList.remove("show"); action(); });
    t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), actionLabel ? 5000 : 2600);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { return false; }
  }

  /* ---------- Thành phần giao diện ---------- */
  function cover(item) {
    if (item.img) return `<div class="cover"><img src="${esc(item.img)}" alt="${esc(item.name)}" width="800" height="600" loading="lazy" decoding="async"></div>`;
    return `<div class="cover cover--empty">${catIco(item.cat)}<span class="cover__note">Chưa có ảnh</span></div>`;
  }
  const favBtn = it => {
    const on = isFav(it.id);
    return `<button type="button" class="fav" data-fav="${esc(it.id)}" aria-pressed="${on}" aria-label="Lưu ${esc(it.name)}">${ico("i-heart")}</button>`;
  };

  function card(it) {
    const c = catBy[it.cat] || {};
    return `<article class="card">
      ${cover(it)}${favBtn(it)}
      <div class="card__body">
        <div class="tags">${stTag(it)}${offIsland(it) ? '<span class="tag tag--off">Ngoài đảo</span>' : ""}</div>
        <span class="card__type">${esc(it.type || c.name)}</span>
        <h3 class="card__title"><a href="#/dia-diem/${esc(it.id)}">${esc(it.name)}</a></h3>
        ${it.area ? `<div class="card__meta">${ico("i-pin")}${esc(it.area)}</div>` : ""}
        <div class="card__foot">
          ${it.phone ? `<a class="card__call" href="tel:${esc(it.phone)}" aria-label="Gọi ${esc(it.name)}: ${esc(phoneFmt(it.phone))}">${ico("i-phone", "ico--sm")}${esc(phoneFmt(it.phone))}</a>` : `<span class="card__nophone">Chưa có số công khai</span>`}
        </div>
      </div>
    </article>`;
  }

  // Ảnh bài viết: bản 640px cho thẻ, 1200px cho màn hình lớn; alt rỗng ở thẻ vì tiêu đề đã đi kèm
  function postImg(p, sizes, lead) {
    const set = p.imgSm ? `${esc(p.imgSm)} 640w, ${esc(p.img)} 1200w` : "";
    return `<img src="${esc(p.imgSm || p.img)}"${set ? ` srcset="${set}" sizes="${sizes}"` : ""} alt="${lead ? esc(p.imgAlt || "") : ""}" width="1200" height="675" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }
  // Ảnh đầu bài kèm ghi nguồn (bắt buộc với ảnh giấy phép CC BY / CC BY-SA)
  function postFig(p) {
    if (!p.img) return "";
    const c = p.credit || {}, src = safeUrl(c.url);
    return `<figure class="article__fig">${postImg(p, "(max-width: 860px) 100vw, 820px", true)}
      ${c.caption ? `<figcaption>Ảnh minh hoạ (không phải Hòn Sơn): ${esc(c.caption)}. Ảnh: ${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${esc(c.author)}</a>` : esc(c.author)}, ${esc(c.license)}${c.license === "CC0" ? "" : ", đã cắt và nén"}.</figcaption>` : ""}</figure>`;
  }
  function postCard(p, lg) {
    return `<article class="post-card ${lg ? "post-card--lg" : ""}">
      <div class="post-card__cover ${p.img ? "" : "post-card__cover--empty"}">${p.img ? postImg(p, lg ? "(max-width: 640px) 100vw, 720px" : "(max-width: 640px) 100vw, 400px") : ico("i-book")}</div>
      <div class="card__body">
        <div class="post-meta"><span>${ico("i-cal", "ico--sm")}${fmtDate(p.date)}</span><span>${ico("i-clock", "ico--sm")}${esc(p.read)} đọc</span></div>
        <h3><a href="#/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
        <p class="muted" style="margin:0;font-size:var(--fs-2)">${esc(p.excerpt)}</p>
      </div>
    </article>`;
  }

  const catTile = c => `<a class="cat" href="#/danh-muc/${c.slug}">${catIco(c.slug)}<span><b>${esc(c.name)}</b><small>${countIn(c.slug)} địa điểm</small></span></a>`;
  const groupCard = g => { const cs = CATS.filter(c => c.group === g.key); return `<div class="pgroup"><h3><a href="${g.href}">${esc(g.name)}</a></h3><p>${esc(g.desc)}</p><ul>${cs.length ? cs.map(c => `<li><a href="#/danh-muc/${c.slug}">${catIco(c.slug)}${esc(c.name)}<small>${countIn(c.slug)}</small></a></li>`).join("") : SOS.map(p => `<li><a href="tel:${p.num}">${ico("i-phone")}${esc(p.name)}<small>${p.num}</small></a></li>`).join("")}</ul></div>`; };
  const ridge = `<svg class="hero__ridge" viewBox="0 0 640 200" aria-hidden="true"><path d="M0 200 L70 140 L120 160 L190 80 L250 140 L320 40 L390 130 L440 100 L500 150 L560 120 L640 170 V200 Z" fill="currentColor"/></svg>`;
  const sectionHead = (kicker, title, desc, more) => `<div class="section__head"><div><span class="kicker">${kicker}</span><h2>${title}</h2>${desc ? `<p>${desc}</p>` : ""}</div>${more || ""}</div>`;
  const moreLink = (href, label) => `<a class="link-more" href="${href}">${label}${ico("i-arrow", "ico--sm")}</a>`;

  /* ---------- Trang chủ ---------- */
  function home() {
    const pick = slugs => L.filter(x => slugs.includes(x.cat) && !offIsland(x)).sort(byRank).slice(0, 8);
    const checkins = L.filter(x => x.cat === "checkin").sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0)).slice(0, 8);
    const stCount = cls => L.filter(x => st(x).cls === cls).length;
    const [p0, ...pRest] = POSTS;
    return `
    <section class="hero">${ridge}
      <div class="container hero__inner">
        <p class="hero__kicker">Đảo Hòn Sơn · vùng biển Tây Nam</p>
        <h1>Hòn Sơn: ăn gì, chơi gì, đi lại thế nào?</h1>
        <p class="lead">Cẩm nang và danh bạ ${L.length} địa điểm trên đảo: vé tàu, quán ăn, trải nghiệm, thuê xe, điểm chụp ảnh và số cứu hộ. Mỗi địa điểm ghi rõ nguồn thông tin.</p>
        <form class="search" id="home-search" role="search">
          <label class="sr-only" for="hs-q">Từ khoá</label>
          <input id="hs-q" name="q" placeholder="Tìm quán hải sản, bãi biển, lặn san hô…" autocomplete="off">
          <label class="sr-only" for="hs-cat">Danh mục</label>
          <select id="hs-cat" name="cat"><option value="">Tất cả danh mục</option>${CATS.map(c => `<option value="${c.slug}">${esc(c.name)}</option>`).join("")}</select>
          <button class="btn btn--primary" type="submit">${ico("i-search")}Tìm</button>
        </form>
        <div class="hero__quick">
          <a class="btn btn--on-dark btn--sm" href="#/danh-muc/ve-tau">${catIco("ve-tau", "ico--sm")}Vé tàu</a>
          <a class="btn btn--on-dark btn--sm" href="#/danh-muc/nha-hang">${catIco("nha-hang", "ico--sm")}Ăn gì</a>
          <a class="btn btn--on-dark btn--sm" href="#/ho-tro">${ico("i-phone", "ico--sm")}Số cứu hộ</a>
          <a class="btn btn--on-dark btn--sm" href="#/blog/lich-trinh-hon-son-2-ngay-1-dem">${ico("i-cal", "ico--sm")}Lịch trình 2N1Đ</a>
        </div>
        <div class="facts">${window.ISLAND_FACTS.map(f => `<div class="fact"><b>${esc(f.value)}</b><small>${esc(f.label)}</small></div>`).join("")}</div>
      </div>
    </section>

    <section class="section"><div class="container">
      ${sectionHead("Lên kế hoạch", "Bạn đang tìm gì ở Hòn Sơn?", "")}
      <div class="plan-grid">${GROUPS.map(groupCard).join("")}</div>
    </div></section>

    <section class="section section--sand"><div class="container">
      ${sectionHead("Chụp ảnh · Check-in", "7 đỉnh núi và 6 bãi biển", "Từ đỉnh Ma Thiên Lãnh đến bãi Bàng cát trắng.", moreLink("#/danh-muc/checkin", `Tất cả ${countIn("checkin")} điểm check-in`))}
      <div class="rail">${checkins.map(card).join("")}</div>
      <p style="margin:var(--s-4) 0 0">${moreLink("#/khu-vuc", "Xem ăn, chơi gần từng bãi biển")}</p>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead("Giải trí", "Chơi gì ở Hòn Sơn?", "Lặn ngắm san hô, câu mực đêm, trekking, tour làng chài.", moreLink("#/danh-muc/tour", "Xem trải nghiệm và công ty tour"))}
      <div class="rail">${pick(["tour"]).map(card).join("")}</div>
    </div></section>

    <section class="section section--sand"><div class="container">
      ${sectionHead("Ăn uống", "Hải sản, quán nhà và cà phê", "Nhum, tôm tích, gỏi cá trích, bún nghệ buổi sáng.", moreLink("#/danh-muc/nha-hang", "Xem nhà hàng, quán ăn, cà phê"))}
      <div class="rail">${pick(["nha-hang", "quan-an", "cafe"]).map(card).join("")}</div>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead("Vé tàu · Đi lại", "Ra đảo Hòn Sơn như thế nào?", "Bốn bước, thông tin tham khảo. Kiểm tra lịch tàu trước chuyến đi.", moreLink("#/danh-muc/ve-tau", "Hãng tàu và nơi đặt vé"))}
      <ol class="steps">
        <li class="step"><h3>Đến Rạch Giá</h3><p>Xe khách giường nằm từ TP.HCM khoảng 5–6 giờ, hoặc bay đến sân bay Rạch Giá.</p></li>
        <li class="step"><h3>Tàu cao tốc</h3><p>Rạch Giá đến Hòn Sơn khoảng 1,5 giờ, giá tham khảo khoảng 160.000đ/lượt.</p></li>
        <li class="step"><h3><a href="#/danh-muc/dich-vu">Thuê xe máy</a></h3><p>Nhận xe tại cảng Bãi Nhà, khoảng 200.000đ/ngày, đi vòng đảo.</p></li>
        <li class="step"><h3>Tận hưởng</h3><p>Leo núi, tắm biển, ăn hải sản, ngắm hoàng hôn trên biển Tây.</p></li>
      </ol>
    </div></section>

    <section class="section section--sand"><div class="container">
      ${sectionHead("Cứu hộ · Hỗ trợ", "Gặp sự cố trên đảo, gọi ngay", "Số khẩn cấp toàn quốc, miễn phí, gọi được 24/7.", moreLink("#/ho-tro", "Xem trang cứu hộ và hỗ trợ"))}
      ${sosList()}
    </div></section>

    <section class="section section--sea"><div class="container trust">
      <div><span class="kicker">Minh bạch</span><h2>Mỗi địa điểm đều ghi rõ nguồn</h2>
        <p>Danh bạ khảo sát ngày 13/12/2026. Chúng tôi không tự đặt giá, số sao hay đánh giá. Có nguồn không có nghĩa cơ sở chắc chắn đang mở cửa, nên hãy gọi xác nhận trước khi đến.</p>
        ${moreLink("#/tim-kiem", `Xem cả ${L.length} địa điểm`)}</div>
      <ul class="trust__list">${["ok", "map", "pub", "todo"].map(k => { const s = Object.values(STATUS).find(x => x.cls === k); return `<li><span class="tag tag--st-${k}">${ico(s.icon)}${s.label}</span><span class="muted">${STATUS_HELP[k]}</span><b>${stCount(k)}</b></li>`; }).join("")}</ul>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead("Cẩm nang", "Kinh nghiệm du lịch Hòn Sơn", "", moreLink("#/blog", "Tất cả bài viết"))}
      <div class="posts">${p0 ? postCard(p0, true) : ""}<div class="posts__side">${pRest.slice(0, 2).map(p => postCard(p)).join("")}</div></div>
    </div></section>

    <section class="section section--sand"><div class="container" style="max-width:820px">
      ${sectionHead("Hỏi đáp", "Câu hỏi thường gặp", "")}
      <div class="faq">${window.FAQS.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
    </div></section>

    <section class="section"><div class="container">
      <div class="cta"><div><h2>Bạn kinh doanh tại Hòn Sơn?</h2><p>Đưa quán ăn, dịch vụ, trải nghiệm của bạn đến du khách. Gói cơ bản miễn phí.</p></div>
        <a class="btn btn--primary" href="#/doi-tac">Đăng ký gian hàng${ico("i-arrow", "ico--sm")}</a></div>
    </div></section>`;
  }

  /* ---------- Danh mục / tìm kiếm ---------- */
  const FLAGS = [
    { key: "phone", label: "Có số điện thoại", test: x => !!x.phone },
    { key: "src", label: "Đã có nguồn", test: x => st(x).rank < 3 },
    { key: "dao", label: "Trên đảo", test: x => !offIsland(x) }
  ];
  function listing(slug, params) {
    const c = slug ? catBy[slug] : null;
    if (slug && isHiddenCat(slug)) return noLodging();
    if (slug && !c) return notFound();
    const group = c ? CATS.filter(x => x.group === c.group) : [];
    const flags = (params.get("f") || "").split(",").filter(Boolean);
    const sort = params.get("sort") || "hot";
    return `
    <section class="page-hero"><div class="container">
      <nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › ${c ? esc(c.name) : "Tìm kiếm"}</nav>
      <h1>${c ? catIco(c.slug, "ico--lg") + esc(c.name) : "Tìm trên Hòn Sơn"}</h1><p>${c ? esc(c.desc) : "Tìm trong tất cả địa điểm, dịch vụ trên đảo."}</p>
      ${group.length > 1 ? `<div class="chips chips--on-dark" style="margin-top:var(--s-4)">${group.map(g => `<a class="chip ${g.slug === slug ? "active" : ""}" href="#/danh-muc/${g.slug}" ${g.slug === slug ? 'aria-current="page"' : ""}>${catIco(g.slug, "ico--sm")}${esc(g.name)}</a>`).join("")}</div>` : ""}
    </div></section>
    <div class="container">
      <div class="filters" role="search">
        <div class="filters__q"><label class="sr-only" for="f-q">Từ khoá</label><input class="input" id="f-q" type="search" placeholder="Tìm theo tên, khu vực, món ăn…" value="${esc(params.get("q") || "")}" autocomplete="off"></div>
        <div><label class="sr-only" for="f-area">Khu vực</label><select class="select" id="f-area"><option value="">Mọi khu vực</option>${AREAS.map(a => `<option ${params.get("area") === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
        <div><label class="sr-only" for="f-sort">Sắp xếp</label><select class="select" id="f-sort">
          <option value="hot" ${sort === "hot" ? "selected" : ""}>Sắp xếp: có nguồn trước</option><option value="phone" ${sort === "phone" ? "selected" : ""}>Có số điện thoại trước</option><option value="name" ${sort === "name" ? "selected" : ""}>Tên A → Z</option>
        </select></div>
        ${!c ? `<div class="filters__cat"><label class="sr-only" for="f-cat">Danh mục</label><select class="select" id="f-cat"><option value="">Tất cả danh mục</option>${CATS.map(x => `<option value="${x.slug}" ${params.get("cat") === x.slug ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>` : ""}
      </div>
      <div class="chips" id="f-flags" aria-label="Lọc nhanh">${FLAGS.map(f => `<button type="button" class="chip" data-flag="${f.key}" aria-pressed="${flags.includes(f.key)}">${esc(f.label)}</button>`).join("")}</div>
      <div class="result-bar"><p id="f-count" aria-live="polite"></p></div>
      <details class="legend"><summary>${ico("i-info")}Nhãn nguồn thông tin nghĩa là gì?</summary>
        <ul>${["ok", "map", "pub", "todo"].map(k => { const s = Object.values(STATUS).find(x => x.cls === k); return `<li><span class="tag tag--st-${k}">${ico(s.icon)}${s.label}</span><span>${STATUS_HELP[k]}</span></li>`; }).join("")}</ul></details>
      <div class="grid" id="results"></div>
      <div class="cta" style="margin:var(--s-7) 0 var(--s-2)"><div><h2>Chưa thấy cơ sở của bạn?</h2><p>Đăng ký gian hàng miễn phí để xuất hiện trong danh mục này.</p></div><a class="btn btn--primary" href="#/doi-tac">Đăng ký gian hàng</a></div>
    </div>`;
  }
  function bindListing(slug) {
    if (!$("#f-q")) return; // trang "chỗ ở không còn trên web" không có bộ lọc
    const run = () => {
      const qRaw = $("#f-q").value, q = norm(qRaw), area = $("#f-area").value, sort = $("#f-sort").value;
      const cat = slug || ($("#f-cat") ? $("#f-cat").value : "");
      const flags = $$("#f-flags [data-flag]").filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.dataset.flag);
      let r = L.filter(x => (!cat || x.cat === cat) && (!area || x.area === area) &&
        flags.every(k => FLAGS.find(f => f.key === k).test(x)) &&
        (!q || norm([x.name, x.code, x.type, x.area, x.provider, x.short, x.note, x.phone, (x.tags || []).join(" ")].join(" ")).includes(q)));
      if (sort === "phone") r.sort((a, b) => (b.phone ? 1 : 0) - (a.phone ? 1 : 0));
      else if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name, "vi"));
      else r.sort((a, b) => st(a).rank - st(b).rank || (b.hot ? 1 : 0) - (a.hot ? 1 : 0));
      $("#f-count").textContent = `${r.length} kết quả`;
      $("#results").innerHTML = r.length ? r.map(card).join("") : `<div class="empty"><p>Không tìm thấy kết quả phù hợp.</p><p>Thử từ khoá khác, hoặc bỏ bớt bộ lọc.</p></div>`;
      // Ghi bộ lọc vào URL để chia sẻ được và giữ khi bấm Back
      const p = new URLSearchParams();
      if (qRaw) p.set("q", qRaw); if (area) p.set("area", area); if (sort !== "hot") p.set("sort", sort);
      if (!slug && cat) p.set("cat", cat); if (flags.length) p.set("f", flags.join(","));
      const base = slug ? `#/danh-muc/${slug}` : "#/tim-kiem";
      const next = base + (p.toString() ? "?" + p.toString() : "");
      if (location.hash !== next) history.replaceState(null, "", next);
    };
    ["#f-q", "#f-area", "#f-sort", "#f-cat"].forEach(s => { const el = $(s); el && el.addEventListener("input", run); });
    $$("#f-flags [data-flag]").forEach(b => b.addEventListener("click", () => { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); run(); }));
    run();
  }

  /* ---------- Đặt chỗ (soạn tin nhắn Zalo/SMS, không lưu) ---------- */
  function bookBox(it) {
    const kind = BOOK[it.cat];
    if (!kind || (!it.phone && !CONTACT_OK)) return "";
    const t = BOOK_TXT[kind], today = new Date().toISOString().slice(0, 10);
    const via = it.phone ? `Tin nhắn gửi thẳng tới ${esc(it.name)} (${esc(phoneFmt(it.phone))}).` : `Cơ sở chưa có số công khai: tin nhắn gửi tới ${esc(S.name)} để nhờ hỏi giúp.`;
    return `<section class="book" aria-labelledby="book-h">
      <h2 id="book-h">${ico("i-cal")}${t[0]}</h2>
      <p class="muted">Điền nhanh, chúng tôi soạn sẵn tin nhắn để bạn gửi qua Zalo${it.phone ? " hoặc SMS" : ""}. ${via} Website không lưu thông tin này.</p>
      <form class="form book__form" id="book-form" novalidate>
        <div class="form__row">
          <label>${t[2]}<input type="date" name="from" min="${today}" required></label>
          ${t[3] ? `<label>${t[3]} <small>(không bắt buộc)</small><input type="date" name="to" min="${today}"></label>` : `<label>Giờ đến <small>(không bắt buộc)</small><input type="time" name="time"></label>`}
        </div>
        <div class="form__row">
          <label>Số người<input type="number" name="people" min="1" max="200" value="2" inputmode="numeric" required></label>
          <label>Ghi chú <small>(không bắt buộc)</small><input name="note" maxlength="200" placeholder="VD: đi cùng trẻ nhỏ"></label>
        </div>
        <p class="book__err" id="book-err" role="alert"></p>
        <div class="book__btns">
          <button class="btn btn--primary" type="submit" data-via="zalo">${ico("i-chat")}Nhắn qua Zalo</button>
          ${it.phone ? `<button class="btn btn--sea" type="submit" data-via="sms">${ico("i-phone")}Gửi SMS</button>` : ""}
        </div>
        <output class="book__preview" id="book-preview" aria-live="polite"></output>
      </form>
    </section>`;
  }
  function bindBook(it) {
    const f = $("#book-form"); if (!f) return;
    const kind = BOOK[it.cat], t = BOOK_TXT[kind];
    const dmy = v => v.split("-").reverse().join("/");
    let via = "zalo";
    $$("button[data-via]", f).forEach(b => b.addEventListener("click", () => { via = b.dataset.via; }));
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f)), err = $("#book-err");
      const people = parseInt(d.people, 10);
      if (!d.from) { err.textContent = `Vui lòng chọn ${t[2].toLowerCase()}.`; f.from.focus(); return; }
      if (d.to && d.to < d.from) { err.textContent = `${t[3]} phải sau ${t[2].toLowerCase()}.`; f.to.focus(); return; }
      if (!(people >= 1)) { err.textContent = "Vui lòng nhập số người."; f.people.focus(); return; }
      err.textContent = "";
      let when = dmy(d.from);
      if (d.to) { const n = Math.round((new Date(d.to) - new Date(d.from)) / 864e5); when += ` đến ${dmy(d.to)}` + (kind === "room" && n > 0 ? ` (${n} đêm)` : ""); }
      if (d.time) when += ` lúc ${d.time}`;
      const who = it.phone ? `Chào ${it.name}, tôi xem thông tin trên ${S.name}.` : `Chào ${S.name}, nhờ bạn hỏi giúp ${it.name}${it.code ? " (mã " + it.code + ")" : ""}.`;
      const text = `${who} Tôi muốn hỏi ${t[1]} ngày ${when}, cho ${people} người.${d.note ? " Ghi chú: " + d.note.trim() + "." : ""} Xin báo giúp tình trạng và giá. Cảm ơn!`;
      $("#book-preview").textContent = text;
      if (via === "sms" && it.phone) { location.href = `sms:${it.phone}?&body=${encodeURIComponent(text)}`; return; }
      const copied = await copyText(text);
      toast(copied ? "Đã sao chép tin nhắn. Hãy dán vào Zalo." : "Hãy sao chép tin nhắn bên dưới và gửi qua Zalo.");
      window.open(zaloUrl(it.phone || S.zalo), "_blank", "noopener");
    });
  }

  /* ---------- Khu vực ---------- */
  function areas(params) {
    const noArea = L.filter(x => !offIsland(x) && !hubOf(x) && x.cat !== "cong-ty-tour").length;
    const blocks = AG.map(h => {
      const spot = L.find(x => x.id === h.spot), items = inHub(h);
      return `<section class="area" id="kv-${h.key}" aria-labelledby="kv-${h.key}-h">
        <div class="section__head"><div><span class="kicker">${items.length} địa điểm ghi khu vực này</span><h2 id="kv-${h.key}-h">${esc(h.name)}</h2>${spot && (spot.desc || spot.short) ? `<p>${esc(spot.desc || spot.short)}</p>` : ""}</div>
          <div class="area__links">${spot ? `<a class="btn btn--ghost btn--sm" href="#/dia-diem/${spot.id}">Chi tiết</a><a class="btn btn--ghost btn--sm" href="${esc(placeMaps(spot))}" target="_blank" rel="noopener">${ico("i-nav", "ico--sm")}Google Maps</a>` : ""}</div></div>
        ${items.length ? `<div class="grid grid--rail">${items.map(card).join("")}</div>` : `<p class="muted">Danh bạ chưa có cơ sở nào ghi khu vực này. Xem thêm ở <a href="#/danh-muc/quan-an">Quán ăn</a> hoặc <a href="#/danh-muc/tour">Trải nghiệm</a>.</p>`}
      </section>`;
    }).join("");
    return `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Khu vực</nav>
      <h1>${ico("i-pin", "ico--lg")}Khám phá Hòn Sơn theo khu vực</h1><p>Ăn, chơi, chụp ảnh gần từng bãi biển và đỉnh Ma Thiên Lãnh.</p></div></section>
      <div class="container section">
        <nav class="chips" aria-label="Chọn khu vực">${AG.map(h => `<a class="chip" href="#/khu-vuc?k=${h.key}" data-k="${h.key}">${esc(h.name)}</a>`).join("")}</nav>
        <div class="notice notice--info">${ico("i-info")}<span>Khu vực lấy theo danh bạ khảo sát. Toạ độ chính xác đang được thu thập, nên bản đồ hiện mở Google Maps theo tên. Còn ${noArea} địa điểm trên đảo chưa ghi khu vực, bạn có thể xem theo <a href="#/tim-kiem">danh mục</a>.</span></div>
        ${blocks}
      </div>`;
  }
  function bindAreas(params) {
    const k = params.get("k"), el = k && document.getElementById("kv-" + k);
    if (el) requestAnimationFrame(() => el.scrollIntoView());
  }

  /* ---------- Chi tiết ---------- */
  function detail(id) {
    const it = L.find(x => x.id === id); if (!it) return isHiddenId(id) ? noLodging() : notFound();
    const c = catBy[it.cat];
    const related = L.filter(x => x.cat === it.cat && x.id !== it.id)
      .sort((a, b) => (a.area === it.area && it.area ? -1 : 0) - (b.area === it.area && it.area ? -1 : 0) || st(a).rank - st(b).rank).slice(0, 4);
    const s = st(it);
    const links = [];
    if (safeUrl(it.website)) links.push(`<a href="${esc(safeUrl(it.website))}" target="_blank" rel="noopener">${ico("i-globe")}Website chính thức${ico("i-ext", "ico--sm")}</a>`);
    if (safeUrl(it.booking)) links.push(`<a href="${esc(safeUrl(it.booking))}" target="_blank" rel="noopener">${ico("i-cal")}Đặt trực tiếp${ico("i-ext", "ico--sm")}</a>`);
    if (safeUrl(it.social)) links.push(`<a href="${esc(safeUrl(it.social))}" target="_blank" rel="noopener">${ico("i-chat")}Fanpage / truyền thông${ico("i-ext", "ico--sm")}</a>`);
    String(it.agent || "").split("|").map(safeUrl).filter(u => u && !u.includes("google.com/maps")).forEach(u => {
      let host = u; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (_) {}
      links.push(`<a href="${esc(u)}" target="_blank" rel="noopener">${ico("i-link")}Tham khảo: ${esc(host)}${ico("i-ext", "ico--sm")}</a>`);
    });
    const callBtns = it.phone
      ? `<a class="btn btn--primary" href="tel:${esc(it.phone)}">${ico("i-phone")}Gọi</a><a class="btn btn--zalo" href="${zaloUrl(it.phone)}" target="_blank" rel="noopener">${ico("i-chat")}Zalo</a>`
      : (CONTACT_OK ? `<a class="btn btn--sea" href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">${ico("i-chat")}Nhờ hỏi giúp</a>` : "");
    const mapBtn = `<a class="btn btn--ghost" href="${esc(placeMaps(it))}" target="_blank" rel="noopener">${ico("i-nav")}Bản đồ</a>`;
    const hub = hubOf(it);
    const near = hub ? inHub(hub).filter(x => x.id !== it.id && x.cat !== it.cat).slice(0, 4) : [];
    setMeta(`${it.name}, Hòn Sơn | ${S.name}`, `${it.type || c.name}${it.area ? " tại " + it.area : ""}, đảo Hòn Sơn. ${s.label}.${it.phone ? " Hotline " + phoneFmt(it.phone) + "." : ""}`.slice(0, 160));
    return `<div class="container" style="padding:var(--s-5) 0 var(--s-2)">
      <nav class="crumbs crumbs--light" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › <a href="#/danh-muc/${c.slug}">${esc(c.name)}</a> › ${esc(it.name)}</nav>
      <div class="detail">
        <div class="detail__head">
          <div class="detail__cover">${cover(it)}</div>
          <div class="tags" style="margin-top:var(--s-4)">${stTag(it)}<span class="tag">${catIco(c.slug)}${esc(it.type || c.name)}</span>${offIsland(it) ? '<span class="tag tag--off">Ngoài đảo</span>' : ""}</div>
          <h1>${esc(it.name)}</h1>
          <div class="card__meta">${ico("i-pin")}${esc(it.area || "Đảo Hòn Sơn")}${it.code ? ` · Mã danh bạ ${esc(it.code)}` : ""}</div>
          <div class="detail__tools">
            <button type="button" class="btn btn--ghost btn--sm" data-fav="${esc(it.id)}" data-fav-big aria-pressed="${isFav(it.id)}">${ico("i-heart", "ico--sm")}<span>${isFav(it.id) ? "Đã lưu" : "Lưu"}</span></button>
            <button type="button" class="btn btn--ghost btn--sm" id="share">${ico("i-share", "ico--sm")}Chia sẻ</button>
          </div>
        </div>
        <aside class="side" aria-label="Liên hệ">
          <div class="side__label">Hotline công khai</div>
          ${it.phone ? `<a class="side__phone" href="tel:${esc(it.phone)}">${esc(phoneFmt(it.phone))}</a>` : `<p class="side__phone" style="font-size:var(--fs-4)">Chưa có số công khai</p>`}
          <div class="side__actions">${callBtns}${mapBtn.replace("Bản đồ", "Mở Google Maps")}</div>
          <ul class="info-list">
            ${it.provider && it.provider !== it.name ? `<li>${ico("i-store")}<span>Đơn vị: ${esc(it.provider)}</span></li>` : ""}
            <li>${ico("i-pin")}<span>${esc(it.area || "Đảo Hòn Sơn")}</span></li>
            <li>${catIco(c.slug)}<span>${esc(c.name)}</span></li>
          </ul>
          ${links.length ? `<div class="links">${links.join("")}</div>` : ""}
        </aside>
        <div class="detail__body">
          ${it.desc || it.short ? `<p class="detail__desc">${esc(it.desc || it.short)}</p>` : ""}
          <div class="notice">${ico(s.icon)}<span><b>${s.label}.</b> ${STATUS_HELP[s.cls]}${it.note ? ` Ghi chú: ${esc(it.note)}` : ""} Vui lòng liên hệ xác nhận trước khi sử dụng dịch vụ.</span></div>
          ${bookBox(it)}
          <h2 style="font-size:var(--fs-5);margin-top:var(--s-5)">Vị trí</h2>
          <p class="muted" style="font-size:var(--fs-2);margin:0">${it.maps && it.maps.includes("query_place_id") ? "Hồ sơ Google Maps cụ thể (Place ID)." : "Bản đồ tìm theo tên, chưa phải toạ độ đã xác minh."}</p>
          <div class="mapbox" id="mapbox"><div class="map-load">${ico("i-pin", "ico--lg")}<span>Bản đồ chỉ tải khi bạn cần, để trang mở nhanh hơn trên mạng yếu.</span><button type="button" class="btn btn--ghost btn--sm" id="load-map" data-q="${esc(`${it.name}, Hòn Sơn, Kiên Hải, An Giang`)}">Hiện bản đồ</button></div></div>
        </div>
      </div>
      ${near.length ? `<section class="section" style="padding-bottom:0">${sectionHead("Cùng khu vực", `Ăn, chơi gần ${esc(hub.name)}`, "", moreLink(`#/khu-vuc?k=${hub.key}`, "Xem cả khu vực"))}<div class="grid grid--rail">${near.map(card).join("")}</div></section>` : ""}
      ${related.length ? `<section class="section" style="padding-bottom:0">${sectionHead("Cùng danh mục", "Gợi ý gần đó", "", moreLink(`#/danh-muc/${c.slug}`, "Xem tất cả"))}<div class="grid grid--rail">${related.map(card).join("")}</div></section>` : ""}
    </div>
    <div class="actionbar" aria-label="Liên hệ nhanh">${callBtns}${mapBtn}</div>`;
  }
  function bindDetail() {
    const did = (location.hash.replace(/^#/, "") || pathRoute()).split("?")[0].split("/")[2];
    bindBook(L.find(x => x.id === did) || {});
    const s = $("#share");
    s && s.addEventListener("click", async () => {
      const id = (location.hash.replace(/^#/, "") || pathRoute()).split("?")[0].split("/")[2];
      const url = id ? listingUrl(id) : location.href;
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else if (await copyText(url)) toast("Đã sao chép liên kết"); } catch (_) {}
    });
    const m = $("#load-map");
    m && m.addEventListener("click", () => {
      $("#mapbox").innerHTML = `<iframe src="${mapsEmbed(m.dataset.q)}" title="Bản đồ vị trí" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    });
  }

  /* ---------- Blog ---------- */
  const POST_CATS = { "an-gi-o-hon-son": ["nha-hang", "quan-an"], "6-bai-bien-hon-son": ["checkin"], "lich-trinh-hon-son-2-ngay-1-dem": ["tour", "dich-vu"], "kinh-nghiem-du-lich-hon-son-tu-tuc": ["ve-tau", "dich-vu"] };
  const blogList = () => `
    <section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Cẩm nang</nav>
      <h1>${ico("i-book", "ico--lg")}Cẩm nang du lịch Hòn Sơn</h1><p>Kinh nghiệm, lịch trình, ẩm thực và câu chuyện trên đảo.</p></div></section>
    <div class="container section"><div class="grid">${POSTS.map(p => postCard(p)).join("")}</div>
      ${(window.MEDIA_LINKS || []).length ? `<div class="section" style="padding-bottom:0">${sectionHead("Nguồn khác", "Bài viết và video về Hòn Sơn", "Website, blog và kênh video từ danh bạ (liên kết chưa được kiểm tra lại).")}
      <div class="cats">${window.MEDIA_LINKS.filter(m => safeUrl(m.url)).map(m => `<a class="cat" href="${esc(m.url)}" target="_blank" rel="noopener">${ico(/youtube/.test(m.url) ? "i-ext" : "i-link")}<span><b>${esc(m.name)}</b><small>${esc((m.url || "").replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</small></span></a>`).join("")}</div></div>` : ""}
    </div>`;
  function blogPost(slug) {
    const p = POSTS.find(x => x.slug === slug); if (!p) return notFound();
    setMeta(`${p.title} | ${S.name}`, p.excerpt);
    const more = POSTS.filter(x => x.slug !== slug).slice(0, 3);
    const rel = L.filter(x => (POST_CATS[slug] || []).includes(x.cat) && !offIsland(x)).sort(byRank).slice(0, 4);
    return `<section class="page-hero"><div class="container" style="max-width:820px">
        <nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › <a href="#/blog">Cẩm nang</a></nav>
        <h1>${esc(p.title)}</h1>
        <div class="byline"><span>${S.name} biên tập</span><span>${ico("i-cal", "ico--sm")}${fmtDate(p.date)}</span><span>${ico("i-clock", "ico--sm")}${esc(p.read)} đọc</span></div></div></section>
      <div class="container section"><article class="article">${postFig(p)}${p.body}
        <p class="note">Giá vé, giờ tàu và giá thuê xe trong bài chỉ mang tính tham khảo. Vui lòng kiểm tra lại với hãng tàu, cơ sở trước chuyến đi.</p></article>
        ${rel.length ? `<div class="section" style="padding-bottom:0">${sectionHead("Trong bài", "Địa điểm liên quan", "")}<div class="grid grid--rail">${rel.map(card).join("")}</div></div>` : ""}
        <div class="section" style="padding-bottom:0">${sectionHead("Đọc tiếp", "Bài viết khác", "")}<div class="grid">${more.map(x => postCard(x)).join("")}</div></div></div>`;
  }

  /* ---------- Đối tác ---------- */
  const partner = () => `
    <section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Đối tác</nav>
      <h1>${ico("i-store", "ico--lg")}Trở thành đối tác của ${esc(S.name)}</h1><p>Nhà hàng, quán ăn, cà phê, tour, trải nghiệm, cho thuê xe… trên đảo Hòn Sơn đều có thể đăng ký.</p></div></section>
    <div class="container section">
      <div class="plans">${window.PLANS.map(p => `<div class="plan ${p.featured ? "plan--featured" : ""}"><h3>${esc(p.name)}</h3><div class="p">${esc(p.price)}</div><ul>${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul><a href="#dang-ky" class="btn ${p.featured ? "btn--primary" : "btn--ghost"}" data-plan="${esc(p.name)}">Chọn gói này</a></div>`).join("")}</div>
      <div class="split" style="margin-top:var(--s-7);align-items:start" id="dang-ky">
        <div><span class="kicker">Đăng ký gian hàng</span><h2 style="font-family:var(--font-display);font-weight:600">Gửi thông tin cơ sở của bạn</h2>
          <p class="muted">Sau khi xác minh, cơ sở của bạn được cập nhật nhãn nguồn trên web.</p>
          <ul><li>Hiển thị trong danh mục</li><li>Nút gọi / Zalo trực tiếp cho khách</li><li>Được giới thiệu trong cẩm nang</li></ul></div>
        <form class="form" id="partner-form">
          <label>Tên cơ sở *<input class="input" name="name" required maxlength="120" autocomplete="organization"></label>
          <div class="form__row">
            <label>Loại hình *<select class="select" name="cat" required>${CATS.map(c => `<option value="${c.slug}">${esc(c.name)}</option>`).join("")}</select></label>
            <label>Khu vực<select class="select" name="area">${AREAS.map(a => `<option>${esc(a)}</option>`).join("")}</select></label>
          </div>
          <div class="form__row">
            <label>Người liên hệ *<input class="input" name="contact" required maxlength="80" autocomplete="name"></label>
            <label>Số điện thoại / Zalo *<input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" required pattern="[0-9 +.]{9,15}"></label>
          </div>
          <label>Gói đăng ký<select class="select" name="plan">${window.PLANS.map(p => `<option>${esc(p.name)}</option>`).join("")}</select></label>
          <label>Giới thiệu ngắn<textarea class="input" name="note" rows="3" maxlength="1000"></textarea></label>
          <button class="btn btn--primary" type="submit">Gửi đăng ký</button>
          <small class="muted">Hiện form chỉ lưu trên trình duyệt của bạn và sao chép nội dung để bạn ${CONTACT_OK ? "dán gửi qua Zalo cho chúng tôi" : "gửi cho chúng tôi khi kênh liên hệ được công bố"}. Kênh nhận đăng ký tự động đang được thiết lập.</small>
        </form>
      </div>
    </div>`;
  function bindPartner() {
    $$("[data-plan]").forEach(a => a.addEventListener("click", e => {
      e.preventDefault(); $("#partner-form [name=plan]").value = a.dataset.plan;
      $("#dang-ky").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      $("#partner-form [name=name]").focus({ preventScroll: true });
    }));
    $("#partner-form").addEventListener("submit", async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target)); data.time = new Date().toISOString();
      // Bảo mật (L2): chỉ giữ bản đăng ký gần nhất trong phiên trình duyệt, không lưu lâu dài trên máy
      try { sessionStorage.setItem("honson_partner_last", JSON.stringify(data)); } catch (_) {}
      const text = `Đăng ký gian hàng Hòn Sơn Travel: ${data.name} (${(catBy[data.cat] || {}).name || data.cat}, ${data.area || ""}). Liên hệ: ${data.contact}, ${data.phone}. Gói: ${data.plan}. ${data.note || ""}`;
      const copied = await copyText(text);
      e.target.reset();
      if (CONTACT_OK) toast(copied ? "Đã lưu và sao chép. Hãy dán vào Zalo để gửi cho chúng tôi." : "Đã lưu trên máy này. Hãy nhắn Zalo để chúng tôi xác minh.", "Mở Zalo", () => window.open(zaloUrl(S.zalo), "_blank", "noopener"));
      else toast(copied ? "Đã lưu trên máy này và sao chép nội dung. Kênh nhận đăng ký sẽ sớm được công bố." : "Đã lưu trên máy này. Kênh nhận đăng ký sẽ sớm được công bố.");
    });
  }

  /* ---------- Liên hệ / Giới thiệu / Yêu thích ---------- */
  const contact = () => `
    <section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Liên hệ</nav><h1>${ico("i-mail", "ico--lg")}Liên hệ</h1><p>Cần tư vấn lịch trình, vé tàu, đặt tour? Nhắn cho chúng tôi.</p></div></section>
    <div class="container section split" style="align-items:start">
      <div>
        ${CONTACT_OK ? `<ul class="info-list" style="font-size:var(--fs-3)">
          <li>${ico("i-phone")}<span>Hotline: <a href="tel:${esc(S.hotlineRaw)}">${esc(S.hotline)}</a></span></li>
          <li>${ico("i-chat")}<span>Zalo: <a href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">${esc(S.zalo)}</a></span></li>
          <li>${ico("i-mail")}<span>Email: <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></span></li>
          <li>${ico("i-pin")}<span>${esc(S.address)}</span></li>
        </ul>` : `<div class="notice notice--info">${ico("i-info")}<span>Hotline, Zalo và email của ${esc(S.name)} đang được cập nhật. Trong lúc chờ, bạn có thể gọi trực tiếp các cơ sở có số công khai trong <a href="#/tim-kiem?f=phone">danh bạ</a>.</span></div>
        <ul class="info-list" style="font-size:var(--fs-3)"><li>${ico("i-pin")}<span>${esc(S.address)}</span></li></ul>`}
        <div class="mapbox"><iframe src="${mapsEmbed(S.mapQuery)}" loading="lazy" title="Bản đồ đảo Hòn Sơn" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      </div>
      <form class="form" id="contact-form">
        <h2 style="font-size:var(--fs-5)">Soạn lời nhắn</h2>
        <div class="form__row"><label>Họ tên *<input class="input" name="name" required maxlength="80" autocomplete="name"></label><label>Số điện thoại *<input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" required pattern="[0-9 +.]{9,15}"></label></div>
        <div class="form__row"><label>Ngày dự kiến<input class="input" name="date" type="date"></label><label>Số người<input class="input" name="people" type="number" min="1" max="200" value="2" inputmode="numeric"></label></div>
        <label>Bạn cần hỗ trợ gì?<textarea class="input" name="msg" rows="4" maxlength="1000" placeholder="VD: Tư vấn tour lặn ngắm san hô cho 4 người…"></textarea></label>
        <button class="btn btn--primary" type="submit">${CONTACT_OK ? "Sao chép và mở Zalo" : "Sao chép lời nhắn"}</button>
        <small class="muted">Form không tự gửi đi: nội dung được sao chép để bạn dán vào Zalo${CONTACT_OK ? "" : " khi kênh liên hệ được công bố"}.</small>
      </form>
    </div>`;
  const about = () => `
    <section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Giới thiệu</nav><h1>${ico("i-mountain", "ico--lg")}Giới thiệu đảo Hòn Sơn</h1><p>Hòn đảo yên bình của vùng biển Tây Nam.</p></div></section>
    <div class="container section"><article class="article">
      <p>Hòn Sơn (còn gọi là Hòn Sơn Rái, đảo Lại Sơn) là hòn đảo yên bình nằm ở vùng biển Tây Nam, thuộc <b>đặc khu Kiên Hải, tỉnh An Giang</b> (trước đây thuộc xã Lại Sơn, huyện Kiên Hải, tỉnh Kiên Giang). Đảo có diện tích khoảng <b>11,5 km²</b>, cách thành phố Rạch Giá khoảng <b>65 km</b> theo đường chim bay.</p>
      <p>Hòn Sơn nổi tiếng với vẻ đẹp hoang sơ, <b>7 đỉnh núi</b>, trong đó cao nhất là <a href="#/dia-diem/dinh-ma-thien-lanh">Ma Thiên Lãnh</a> (khoảng 450 m), và <b>6 bãi biển</b> trong xanh như Bãi Bàng, Bãi Nhà, Bãi Giếng, Bãi Bấc, Bãi Thiên Tuế. Cuộc sống người dân chủ yếu gắn với nghề biển, mang đến cho du khách những trải nghiệm làng chài mộc mạc và hải sản tươi ngon.</p>
      <h2>Sứ mệnh của ${esc(S.name)}</h2>
      <p>Giúp du khách dễ dàng tìm vé tàu, quán ăn, dịch vụ và trải nghiệm; đồng thời giúp người dân, hộ kinh doanh trên đảo tiếp cận khách du lịch, phát triển du lịch bền vững, giữ gìn vẻ hoang sơ của đảo.</p>
      <div class="mapbox"><iframe src="${mapsEmbed(S.mapQuery)}" loading="lazy" title="Bản đồ đảo Hòn Sơn" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    </article>
    <div class="section" style="padding-bottom:0">${sectionHead("Danh mục", "Khám phá theo nhu cầu", "")}<div class="cats">${CATS.map(catTile).join("")}</div></div></div>`;
  function favorites() {
    const f = getFavs(); const items = L.filter(x => f.includes(x.id));
    const head = `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Đã lưu</nav><h1>${ico("i-heart", "ico--lg")}Chuyến đi của tôi</h1><p>Các địa điểm bạn đã lưu, chỉ nằm trên trình duyệt này.</p></div></section>`;
    if (!items.length) return head + `<div class="container section"><div class="empty"><p>Bạn chưa lưu địa điểm nào.</p><p>Bấm biểu tượng trái tim trên thẻ địa điểm để lưu.</p><a class="btn btn--sea" href="#/tim-kiem">Xem danh bạ</a></div></div>`;
    return head + `<div class="container section">
      <div class="trip-tools">
        <button type="button" class="btn btn--sea btn--sm" id="trip-share">${ico("i-share", "ico--sm")}Gửi danh sách</button>
        <button type="button" class="btn btn--ghost btn--sm" id="trip-copy">${ico("i-copy", "ico--sm")}Sao chép</button>
        <button type="button" class="btn btn--ghost btn--sm" id="trip-clear">${ico("i-trash", "ico--sm")}<span>Xoá tất cả</span></button>
      </div>
      ${GROUPS.map(g => { const gi = items.filter(x => (catBy[x.cat] || {}).group === g.key); return gi.length ? `<section class="trip-group"><h2>${catIco(gi[0].cat)}${esc(g.name)} <small class="muted">(${gi.length})</small></h2><div class="grid">${gi.map(card).join("")}</div></section>` : ""; }).join("")}
    </div>`;
  }
  function bindFavorites() {
    const items = () => L.filter(x => getFavs().includes(x.id));
    const text = () => `Chuyến đi Hòn Sơn của tôi (${S.name}):\n` + items().map(x => `• ${x.name}${x.area ? " (" + x.area + ")" : ""}${x.phone ? " – " + phoneFmt(x.phone) : ""}\n  ${listingUrl(x.id)}`).join("\n");
    const sh = $("#trip-share");
    if (!sh) return;
    sh.addEventListener("click", async () => {
      try { if (navigator.share) { await navigator.share({ title: "Chuyến đi Hòn Sơn", text: text() }); return; } } catch (_) { return; }
      toast((await copyText(text())) ? "Đã sao chép danh sách, hãy dán vào Zalo hoặc Messenger." : "Không sao chép được, hãy thử lại.");
    });
    $("#trip-copy").addEventListener("click", async () => toast((await copyText(text())) ? "Đã sao chép danh sách." : "Không sao chép được, hãy thử lại."));
    const clr = $("#trip-clear");
    clr.addEventListener("click", () => {
      if (clr.dataset.confirm) { const old = getFavs(); setFavs([]); route(); toast("Đã xoá danh sách lưu", "Hoàn tác", () => { setFavs(old); route(); }); return; }
      clr.dataset.confirm = "1"; clr.querySelector("span").textContent = "Bấm lần nữa để xoá";
      setTimeout(() => { if (clr.isConnected) { delete clr.dataset.confirm; clr.querySelector("span").textContent = "Xoá tất cả"; } }, 4000);
    });
  }
  /* ---------- Cứu hộ · Hỗ trợ ---------- */
  function sosList() {
    return `<ul class="sos">${SOS.map(p => `<li><a class="sos__btn" href="tel:${p.num}"><b>${p.num}</b><span><strong>${esc(p.name)}</strong><small>${esc(p.desc)}</small></span></a></li>`).join("")}${CONTACT_OK ? `<li class="sos__site"><a class="sos__btn sos__btn--site" href="tel:${esc(S.hotlineRaw)}"><b>${ico("i-phone")}</b><span><strong>Hỗ trợ du khách: <span class="nowrap">${esc(S.hotline)}</span></strong><small>Hỏi đường, tàu, quán ăn, dịch vụ trên đảo. Không phải số cấp cứu.</small></span></a></li>` : ""}</ul>`;
  }
  function support() {
    return `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="#/">Trang chủ</a> › Cứu hộ · Hỗ trợ</nav>
      <h1>${ico("i-phone", "ico--lg")}Số điện thoại cứu hộ, hỗ trợ ở Hòn Sơn</h1><p>Lưu sẵn trước khi ra đảo. Các số khẩn cấp miễn phí, gọi được 24/7 từ mọi mạng di động.</p></div></section>
    <div class="container section" style="padding-bottom:0">${sosList()}</div>
    <div class="container" style="max-width:820px;padding-bottom:var(--s-8)">
      <div class="notice notice--info">${ico("i-info")}<span>Số của trạm y tế, đồn biên phòng và cảng trên đảo đang được thu thập. Chúng tôi chỉ đăng khi có nguồn chính thức.</span></div>
      <h2>Mẹo an toàn trên đảo</h2>
      <ul>
        <li>Báo cho chủ nhà hoặc người quen lịch trình khi leo Ma Thiên Lãnh hoặc đi bãi vắng; mang theo nước và điện thoại đầy pin.</li>
        <li>Không tắm biển khi có sóng lớn, cờ báo nguy hiểm hoặc sau khi uống rượu bia.</li>
        <li>Mùa mưa bão (khoảng tháng 6–10) tàu có thể huỷ chuyến: hỏi <a href="#/danh-muc/ve-tau">hãng tàu</a> trước 1 ngày.</li>
        <li>Mang tiền mặt dự phòng vì ATM trên đảo rất hạn chế.</li>
      </ul>
    </div>`;
  }
  // Link cũ tới chỗ ở (homestay, khách sạn, resort): web không còn giới thiệu lưu trú
  const noLodging = () => { setMeta(`Hòn Sơn Travel không giới thiệu chỗ ở | ${S.name}`); return `<div class="container empty" style="padding:var(--s-9) 0"><h1 style="font-family:var(--font-display)">Mục chỗ ở không còn trên web</h1><p>Hòn Sơn Travel chỉ giới thiệu ăn uống, vui chơi, vé tàu và tiện ích trên đảo. Bạn vui lòng liên hệ và đặt phòng trực tiếp với chủ homestay, nhà nghỉ.</p><a class="btn btn--sea" href="#/">Về trang chủ</a></div>`; };
  const notFound = () => { setMeta(`Không tìm thấy trang | ${S.name}`); return `<div class="container empty" style="padding:var(--s-9) 0"><h1 style="font-family:var(--font-display)">Không tìm thấy trang</h1><p>Liên kết có thể đã thay đổi.</p><a class="btn btn--sea" href="#/">Về trang chủ</a></div>`; };

  /* ---------- Router ---------- */
  let firstRoute = true;
  function route() {
    const raw = location.hash.replace(/^#/, "") || pathRoute() || "/";
    if (raw === "dang-ky" || raw === "app") return; // neo trong trang
    const [path, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const parts = path.split("/").filter(Boolean);
    setMeta(`${S.name}: cẩm nang và danh bạ du lịch đảo Hòn Sơn`);
    let html, after, nav = "";
    switch (parts[0]) {
      case undefined: html = home(); nav = "home"; after = bindHome; break;
      case "danh-muc": {
        const c = catBy[parts[1]];
        if (c) setMeta(`${c.name} Hòn Sơn | ${S.name}`, `${c.name} trên đảo Hòn Sơn: ${countIn(c.slug)} địa điểm, ghi rõ nguồn và số điện thoại công khai. ${c.desc}.`);
        html = listing(parts[1], params); after = () => bindListing(parts[1]);
        nav = c ? c.group : ""; break;
      }
      case "tim-kiem": setMeta(`Tìm địa điểm trên đảo Hòn Sơn | ${S.name}`); html = listing(null, params); after = () => bindListing(null); break;
      case "dia-diem": html = detail(parts[1]); after = bindDetail; break;
      case "blog": if (!parts[1]) setMeta(`Cẩm nang du lịch Hòn Sơn | ${S.name}`, "Kinh nghiệm du lịch Hòn Sơn tự túc, lịch trình 2 ngày 1 đêm, ăn gì, 6 bãi biển đẹp."); html = parts[1] ? blogPost(parts[1]) : blogList(); nav = "blog"; break;
      case "doi-tac": setMeta(`Đăng ký gian hàng | ${S.name}`, "Đưa quán ăn, dịch vụ, trải nghiệm tại Hòn Sơn lên danh bạ du lịch. Gói cơ bản miễn phí."); html = partner(); nav = "doi-tac"; after = bindPartner; break;
      case "lien-he": setMeta(`Liên hệ | ${S.name}`); html = contact(); nav = "lien-he"; after = bindContact; break;
      case "gioi-thieu": setMeta(`Giới thiệu đảo Hòn Sơn | ${S.name}`, "Hòn Sơn thuộc đặc khu Kiên Hải, An Giang: 11,5 km², 7 đỉnh núi, 6 bãi biển, cách Rạch Giá khoảng 65 km."); html = about(); break;
      case "yeu-thich": setMeta(`Địa điểm đã lưu | ${S.name}`); html = favorites(); after = bindFavorites; break;
      case "ho-tro": setMeta(`Số điện thoại cứu hộ, hỗ trợ ở Hòn Sơn | ${S.name}`, "Số khẩn cấp khi du lịch Hòn Sơn: 112 tìm kiếm cứu nạn, 113 công an, 114 cứu hộ, 115 cấp cứu, và hotline hỗ trợ du khách."); html = support(); nav = "ho-tro"; break;
      case "khu-vuc": setMeta(`Hòn Sơn theo khu vực: Bãi Nhà, Bãi Bấc, Bãi Bàng | ${S.name}`, "Ăn, chơi, chụp ảnh gần từng bãi biển trên đảo Hòn Sơn: Bãi Nhà, Bãi Bấc, Bãi Giếng, Bãi Bàng, Bãi Xếp, Bãi Thiên Tuế và núi Ma Thiên Lãnh."); html = areas(params); after = () => bindAreas(params); break;
      default: html = notFound();
    }
    app.innerHTML = html;
    document.body.classList.toggle("is-detail", parts[0] === "dia-diem");
    $$(".nav [data-nav]").forEach(a => { const on = a.dataset.nav === nav; a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    closeNav();
    window.scrollTo(0, 0);
    if (!firstRoute) app.focus({ preventScroll: true });
    firstRoute = false;
    after && after();
  }
  function bindHome() {
    $("#home-search").addEventListener("submit", e => {
      e.preventDefault(); const f = new FormData(e.target);
      const q = encodeURIComponent(f.get("q") || ""), cat = f.get("cat");
      location.hash = cat ? `#/danh-muc/${cat}?q=${q}` : `#/tim-kiem?q=${q}`;
    });
  }
  function bindContact() {
    $("#contact-form").addEventListener("submit", async e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      const text = `Xin chào, tôi là ${d.name} (${d.phone}). Ngày: ${d.date || "?"}, ${d.people} người. ${d.msg}`;
      const copied = await copyText(text);
      if (CONTACT_OK) { toast(copied ? "Đã sao chép lời nhắn. Hãy dán vào Zalo." : "Hãy nhắn nội dung này qua Zalo."); window.open(zaloUrl(S.zalo), "_blank", "noopener"); }
      else toast(copied ? "Đã sao chép lời nhắn. Kênh liên hệ của chúng tôi sẽ sớm được công bố." : "Không sao chép được, hãy thử lại.");
    });
  }

  /* ---------- Menu ---------- */
  function closeNav() {
    $("#nav").classList.remove("open"); document.body.classList.remove("nav-open");
    $("#burger").setAttribute("aria-expanded", "false"); $("#burger").setAttribute("aria-label", "Mở menu");
    const dd = $(".nav__dd"); dd.classList.remove("open"); $(".nav__ddbtn").setAttribute("aria-expanded", "false");
  }

  /* ---------- Khởi tạo chung ---------- */
  function init() {
    $("#logo-name").textContent = S.name;
    $$(".js-site-name").forEach(e => e.textContent = S.name);
    $("#year").textContent = new Date().getFullYear();
    const tel = "tel:" + S.hotlineRaw;
    if (CONTACT_OK) {
      $("#topbar-contact").innerHTML = `<a href="${tel}">${ico("i-phone", "ico--sm")}${esc(S.hotline)}</a><a href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">${ico("i-chat", "ico--sm")}Zalo</a>`;
      $("#fab-call").href = tel; $("#fab-zalo").href = zaloUrl(S.zalo);
    } else {
      $("#fab-call").remove(); $("#fab-zalo").remove();
    }
    $("#nav-cats").innerHTML = CATS.map(c => `<a href="#/danh-muc/${c.slug}">${catIco(c.slug)}${esc(c.name)}<small>${countIn(c.slug)}</small></a>`).join("")
      + `<a href="#/khu-vuc">${ico("i-pin")}Theo khu vực<small>${AG.length}</small></a>`;
    $("#footer-cats").innerHTML = CATS.map(c => `<li><a href="#/danh-muc/${c.slug}">${esc(c.name)}</a></li>`).join("");
    const socials = [["Facebook", S.facebook], ["TikTok", S.tiktok], ["YouTube", S.youtube]].filter(x => realLink(x[1]) && safeUrl(x[1]));
    $("#footer-contact").innerHTML = (CONTACT_OK ? `<li><a href="${tel}">${esc(S.hotline)}</a></li><li><a href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">Zalo ${esc(S.zalo)}</a></li><li><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li>` : `<li>Hotline và Zalo đang được cập nhật</li>`)
      + `<li>${esc(S.address)}</li>` + socials.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${n}</a></li>`).join("");
    setFavs(getFavs());
    try { localStorage.removeItem("honson_partners"); } catch (_) {} // xoá dữ liệu form đối tác cũ (L2)

    $("#burger").addEventListener("click", () => {
      const open = !$("#nav").classList.contains("open");
      if (!open) return closeNav();
      $("#nav").classList.add("open"); document.body.classList.add("nav-open");
      $("#burger").setAttribute("aria-expanded", "true"); $("#burger").setAttribute("aria-label", "Đóng menu");
    });
    $(".nav__ddbtn").addEventListener("click", e => {
      const dd = e.currentTarget.parentElement; const open = dd.classList.toggle("open");
      e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") { const wasOpen = $("#nav").classList.contains("open"); closeNav(); if (wasOpen) $("#burger").focus(); } });
    document.addEventListener("click", e => {
      if (!e.target.closest(".nav__dd")) { $(".nav__dd").classList.remove("open"); $(".nav__ddbtn").setAttribute("aria-expanded", "false"); }
      const b = e.target.closest("[data-fav]"); if (!b) return;
      e.preventDefault();
      const id = b.dataset.fav, on = toggleFav(id);
      syncFavButtons(id, on);
      b.classList.remove("pop"); void b.offsetWidth; if (on) b.classList.add("pop");
      if (on) toast("Đã lưu vào Chuyến đi của tôi");
      else toast("Đã bỏ khỏi danh sách lưu", "Hoàn tác", () => { toggleFav(id); syncFavButtons(id, true); if (location.hash.startsWith("#/yeu-thich")) route(); });
      if (!on && location.hash.startsWith("#/yeu-thich")) route();
    });
    const top = $("#to-top");
    window.addEventListener("scroll", () => top.classList.toggle("show", scrollY > 600), { passive: true });
    top.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); $("#app").focus({ preventScroll: true }); });

    window.addEventListener("hashchange", route);
    route();
  }
  init();
})();
