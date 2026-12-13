/* Hòn Sơn Travel — ứng dụng 1 trang (không cần server, mở index.html là chạy) */
(function () {
  "use strict";
  const S = window.SITE, CATS = window.CATEGORIES, L = window.LISTINGS, POSTS = window.POSTS;
  const $ = (s, el = document) => el.querySelector(s);
  const app = $("#app");
  const catBy = Object.fromEntries(CATS.map(c => [c.slug, c]));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  const zaloUrl = n => "https://zalo.me/" + String(n || "").replace(/\D/g, "");
  const mapsUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
  const mapsEmbed = q => "https://www.google.com/maps?q=" + encodeURIComponent(q) + "&z=14&output=embed";
  const STATUS = {
    "Có nguồn chính chủ": { cls: "ok", label: "✔ Có nguồn chính chủ", rank: 0 },
    "Có hồ sơ địa điểm": { cls: "map", label: "📍 Có hồ sơ Google Maps", rank: 1 },
    "Có hồ sơ Maps": { cls: "map", label: "📍 Có hồ sơ Google Maps", rank: 1 },
    "Có nguồn công khai": { cls: "pub", label: "ⓘ Có nguồn công khai", rank: 2 },
    "Cần xác minh": { cls: "todo", label: "⏳ Cần xác minh", rank: 3 }
  };
  const st = it => STATUS[it.status] || STATUS["Cần xác minh"];
  const AREAS = [...new Set(L.map(x => x.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  const shortOf = it => it.short || `${it.type} tại ${it.area && !/Hòn Sơn/.test(it.area) ? it.area + ", " : ""}${it.cat === "cong-ty-tour" ? "tổ chức tour đảo Hòn Sơn" : "đảo Hòn Sơn"}.`;
  const phoneFmt = p => String(p || "").replace(/^(\d{4})(\d{3})(\d+)$/, "$1 $2 $3");
  const placeMaps = it => it.maps || mapsUrl(`${it.name} Hòn Sơn An Giang`);
  const fmtDate = d => new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

  /* ---------- Yêu thích (lưu trong trình duyệt) ---------- */
  const FKEY = "honson_favs";
  const getFavs = () => { try { return JSON.parse(localStorage.getItem(FKEY)) || []; } catch { return []; } };
  const setFavs = f => { localStorage.setItem(FKEY, JSON.stringify(f)); $("#fav-count").textContent = f.length; };
  const isFav = id => getFavs().includes(id);
  function toggleFav(id) {
    const f = getFavs(); const i = f.indexOf(id);
    i >= 0 ? f.splice(i, 1) : f.push(id); setFavs(f);
    toast(i >= 0 ? "Đã bỏ khỏi danh sách lưu" : "Đã lưu ❤️");
    return i < 0;
  }

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Thành phần giao diện ---------- */
  function cover(item, big) {
    const c = catBy[item.cat] || {};
    const inner = item.img
      ? `<img src="${esc(item.img)}" alt="${esc(item.name)}" loading="lazy">`
      : `<span class="cover__emoji">${item.emoji || c.icon || "🏝️"}</span><span class="cover__label">Ảnh minh hoạ</span>`;
    return `<div class="cover g-${esc(item.cat)}">${inner}
      ${big ? "" : `<div class="cover__tags">${item.hot ? '<span class="tag tag--hot">🔥 HOT</span>' : ""}<span class="tag tag--type">${esc(item.type)}</span></div>
      <button class="fav ${isFav(item.id) ? "on" : ""}" data-fav="${esc(item.id)}" title="Lưu">${isFav(item.id) ? "❤️" : "🤍"}</button>`}
    </div>`;
  }
  const ratingHtml = it => it.rating
    ? `<span class="rating">★ ${it.rating.toFixed(1)} <span class="muted">(${it.reviews})</span></span>`
    : `<span class="rating rating--none">Chưa có đánh giá</span>`;

  function card(it) {
    return `<article class="card">
      <a href="#/dia-diem/${esc(it.id)}">${cover(it)}</a>
      <div class="card__body">
        <div><span class="tag tag--st-${st(it).cls}">${st(it).label}</span></div>
        <h3 class="card__title"><a href="#/dia-diem/${esc(it.id)}">${esc(it.name)}</a></h3>
        <div class="card__meta">📍 ${esc(it.area || "Hòn Sơn")}${it.provider && it.provider !== it.name ? " · " + esc(it.provider) : ""}</div>
        <p class="card__short">${esc(shortOf(it))}</p>
        <div class="card__foot">
          ${it.phone ? `<a class="price" href="tel:${esc(it.phone)}">📞 ${esc(phoneFmt(it.phone))}</a>` : `<span class="muted" style="font-size:13px">Chưa có hotline</span>`}
          <a class="btn btn--ghost btn--sm" href="#/dia-diem/${esc(it.id)}">Xem chi tiết</a>
        </div>
      </div>
    </article>`;
  }

  function postCard(p) {
    return `<article class="card post-card">
      <a href="#/blog/${esc(p.slug)}"><div class="cover g-blog">${p.img ? `<img src="${esc(p.img)}" alt="">` : `<span class="cover__emoji">${p.cover}</span>`}</div></a>
      <div class="card__body">
        <div class="card__meta">🗓 ${fmtDate(p.date)} · ⏱ ${esc(p.read)} đọc</div>
        <h3 class="card__title"><a href="#/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
        <p class="card__short">${esc(p.excerpt)}</p>
        <div class="chips">${p.tags.map(t => `<span class="tag" style="background:var(--sea-l);color:var(--sea-d)">#${esc(t)}</span>`).join("")}</div>
      </div>
    </article>`;
  }

  const countIn = slug => L.filter(x => x.cat === slug).length;
  const catTile = c => `<a class="cat" href="#/danh-muc/${c.slug}"><span class="cat__icon">${c.icon}</span><b>${esc(c.name)}</b><small>${esc(c.desc)}</small><span class="count">${countIn(c.slug)} địa điểm</span></a>`;

  const heroArt = `
    <svg class="hero__island" viewBox="0 0 600 220" aria-hidden="true">
      <circle cx="470" cy="60" r="34" fill="#ffe2a8" opacity=".9"/>
      <path d="M20 200 L90 120 L130 150 L190 70 L240 130 L300 40 L360 120 L410 90 L460 140 L510 105 L580 200 Z" fill="#0f5c4a" opacity=".9"/>
      <path d="M60 200 L120 150 L170 170 L230 120 L290 165 L350 130 L420 170 L480 150 L560 200 Z" fill="#167a5d"/>
      <path d="M0 200 Q150 185 300 200 T600 200 V220 H0Z" fill="#f3e2b8"/>
    </svg>
    <svg class="hero__waves" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,64 C240,120 480,0 720,48 C960,96 1200,24 1440,64 L1440,120 L0,120 Z" fill="#fff"/>
    </svg>`;

  /* ---------- Trang chủ ---------- */
  function home() {
    const featured = L.filter(x => x.cat !== "checkin" && x.phone).sort((a, b) => st(a).rank - st(b).rank);
    const sectionFor = (slugs, title, eyebrow, desc, bg) => {
      const items = L.filter(x => slugs.includes(x.cat)).sort((a, b) => st(a).rank - st(b).rank || (b.phone ? 1 : 0) - (a.phone ? 1 : 0)).slice(0, 8);
      return `<section class="section ${bg || ""}"><div class="container">
        <div class="section__head"><div><div class="eyebrow">${eyebrow}</div><h2>${title}</h2><p>${desc}</p></div>
          <div class="chips">${slugs.map(s => `<a class="chip" href="#/danh-muc/${s}">${catBy[s].icon} ${esc(catBy[s].name)}</a>`).join("")}</div></div>
        <div class="grid">${items.map(card).join("")}</div>
      </div></section>`;
    };
    return `
    <section class="hero">${heroArt}
      <div class="container">
        <span class="hero__eyebrow">🏝️ Viên ngọc yên bình của biển Tây Nam</span>
        <h1>Khám phá đảo Hòn Sơn — ăn gì, ở đâu, chơi gì?</h1>
        <p class="lead">Hệ sinh thái du lịch Hòn Sơn: homestay, resort, nhà hàng hải sản, quán ăn, cà phê, điểm check-in, tour và dịch vụ — tất cả trong một nơi.</p>
        <form class="search" id="home-search">
          <input name="q" placeholder="Tìm homestay, quán hải sản, bãi biển…" aria-label="Từ khoá">
          <select name="cat" aria-label="Danh mục"><option value="">Tất cả danh mục</option>${CATS.map(c => `<option value="${c.slug}">${c.icon} ${esc(c.name)}</option>`).join("")}</select>
          <button class="btn btn--primary" type="submit">🔍 Tìm</button>
        </form>
        <div class="hero__quick">
          <a class="btn btn--light btn--sm" href="#/danh-muc/dich-vu">⛴️ Tàu ra đảo</a>
          <a class="btn btn--light btn--sm" href="#/danh-muc/homestay">🏡 Tìm chỗ ở</a>
          <a class="btn btn--light btn--sm" href="#/blog/lich-trinh-hon-son-2-ngay-1-dem">🗓️ Lịch trình 2N1Đ</a>
          <a class="btn btn--light btn--sm" href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">💬 Nhắn Zalo</a>
        </div>
      </div>
    </section>

    <section class="facts"><div class="container facts__grid">
      ${window.ISLAND_FACTS.map(f => `<div class="fact"><span class="fact__icon">${f.icon}</span><div><b>${esc(f.value)}</b><small>${esc(f.label)}</small></div></div>`).join("")}
    </div></section>

    <section class="section"><div class="container">
      <div class="section__head"><div><div class="eyebrow">Danh mục</div><h2>Bạn đang tìm gì ở Hòn Sơn?</h2><p>Chọn nhanh theo nhu cầu chuyến đi.</p></div></div>
      <div class="cats">${CATS.map(catTile).join("")}</div>
    </div></section>

    <section class="section section--sand"><div class="container">
      <div class="section__head"><div><div class="eyebrow">Nổi bật</div><h2>Được quan tâm nhiều nhất</h2><p>Các cơ sở có hotline công khai trong danh bạ Hòn Sơn.</p></div>
        <a class="btn btn--ghost" href="#/tim-kiem">Xem tất cả →</a></div>
      <div class="grid">${featured.slice(0, 8).map(card).join("")}</div>
    </div></section>

    <section class="section"><div class="container">
      <div class="section__head"><div><div class="eyebrow">Check-in</div><h2>7 đỉnh núi & 6 bãi biển</h2><p>Những góc đẹp nhất của Hòn Sơn — từ đỉnh Ma Thiên Lãnh đến bãi Bàng cát trắng.</p></div>
        <a class="btn btn--ghost" href="#/danh-muc/checkin">Tất cả điểm check-in →</a></div>
      <div class="grid">${L.filter(x => x.cat === "checkin").sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0)).slice(0, 8).map(card).join("")}</div>
    </div></section>

    ${sectionFor(["homestay", "khach-san", "resort"], "Lưu trú trên đảo", "Ở đâu", "Từ homestay nhà dân đến bungalow sát biển.", "section--sea")}
    ${sectionFor(["nha-hang", "quan-an", "cafe"], "Ăn uống & cà phê", "Ăn gì", "Hải sản tươi, món bản địa và quán cà phê view biển.")}
    ${sectionFor(["dich-vu", "cong-ty-tour", "tour"], "Vận chuyển, tour & trải nghiệm", "Chơi gì", "Hãng tàu, công ty tour, lặn ngắm san hô, câu mực, trekking.", "section--sand")}

    <section class="section"><div class="container">
      <div class="section__head"><div><div class="eyebrow">Di chuyển</div><h2>Đi Hòn Sơn như thế nào?</h2><p>4 bước đơn giản để ra đảo (thông tin tham khảo).</p></div></div>
      <div class="steps">
        <div class="step"><div class="step__icon">🚌</div><h3>Đến Rạch Giá</h3><p>Xe khách giường nằm từ TP.HCM ~5–6 giờ, hoặc bay đến sân bay Rạch Giá.</p></div>
        <div class="step"><div class="step__icon">⛴️</div><h3>Tàu cao tốc</h3><p>Rạch Giá → Hòn Sơn khoảng 1,5 giờ, giá tham khảo ~160.000đ/lượt.</p></div>
        <div class="step"><div class="step__icon">🛵</div><h3>Thuê xe máy</h3><p>Nhận xe ngay tại cảng Bãi Nhà, ~200.000đ/ngày, đi vòng đảo thoải mái.</p></div>
        <div class="step"><div class="step__icon">🏖️</div><h3>Tận hưởng</h3><p>Leo núi, tắm biển, ăn hải sản và ngắm hoàng hôn trên biển Tây.</p></div>
      </div>
    </div></section>

    <section class="section section--sea"><div class="container split">
      <div>
        <div class="eyebrow">Bản đồ</div><h2>Hòn Sơn ở đâu?</h2>
        <p>Hòn Sơn là hòn đảo yên bình ở vùng biển Tây Nam, thuộc <b>đặc khu Kiên Hải, tỉnh An Giang</b> (trước đây thuộc xã Lại Sơn, huyện Kiên Hải, tỉnh Kiên Giang). Đảo rộng khoảng <b>11,5 km²</b>, cách thành phố Rạch Giá khoảng <b>65 km</b> theo đường chim bay, nổi tiếng với vẻ đẹp hoang sơ, <b>7 đỉnh núi</b> và <b>6 bãi biển</b>.</p>
        <a class="btn btn--sea" href="#/gioi-thieu">Tìm hiểu thêm về đảo</a>
      </div>
      <div class="mapbox"><iframe src="${mapsEmbed(S.mapQuery)}" loading="lazy" title="Bản đồ Hòn Sơn" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    </div></section>

    <section class="section"><div class="container">
      <div class="section__head"><div><div class="eyebrow">Blog du lịch</div><h2>Cẩm nang Hòn Sơn</h2><p>Kinh nghiệm, lịch trình và ẩm thực từ người địa phương.</p></div>
        <a class="btn btn--ghost" href="#/blog">Tất cả bài viết →</a></div>
      <div class="grid">${POSTS.slice(0, 4).map(postCard).join("")}</div>
    </div></section>

    <section class="section" style="padding-top:0"><div class="container">
      <div class="cta"><div><h2>Bạn kinh doanh tại Hòn Sơn?</h2><p>Đưa homestay, quán ăn, dịch vụ của bạn đến hàng nghìn du khách. Gói cơ bản miễn phí.</p></div>
        <a class="btn btn--primary" href="#/doi-tac">Đăng ký gian hàng →</a></div>
    </div></section>

    <section class="section section--sand"><div class="container" style="max-width:820px">
      <div class="section__head"><div><div class="eyebrow">Hỏi đáp</div><h2>Câu hỏi thường gặp</h2></div></div>
      <div class="faq">${window.FAQS.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
    </div></section>`;
  }

  /* ---------- Danh mục / tìm kiếm ---------- */
  function listing(slug, params) {
    const c = slug ? catBy[slug] : null;
    if (slug && !c) return notFound();
    const title = c ? `${c.icon} ${c.name}` : "🔍 Tìm kiếm trên Hòn Sơn";
    const group = c ? CATS.filter(x => x.group === c.group) : [];
    return `
    <section class="page-hero ${c ? "g-" + c.slug : "g-checkin"}"><div class="container">
      <div class="crumbs"><a href="#/">Trang chủ</a> › ${c ? esc(c.name) : "Tìm kiếm"}</div>
      <h1>${esc(title)}</h1><p>${c ? esc(c.desc) : "Tìm trong tất cả địa điểm, dịch vụ trên đảo."}</p>
      ${group.length > 1 ? `<div class="chips" style="margin-top:10px">${group.map(g => `<a class="chip ${g.slug === slug ? "active" : ""}" href="#/danh-muc/${g.slug}">${g.icon} ${esc(g.name)}</a>`).join("")}</div>` : ""}
    </div></section>
    <div class="container" style="padding-top:40px">
      <div class="filters">
        <input class="input" id="f-q" placeholder="Tìm theo tên, khu vực, món ăn…" value="${esc(params.get("q") || "")}">
        <select class="select" id="f-area"><option value="">📍 Mọi khu vực</option>${AREAS.map(a => `<option ${params.get("area") === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
        <select class="select" id="f-sort">
          <option value="hot">Sắp xếp: Đã có nguồn trước</option><option value="phone">Có hotline trước</option><option value="name">Tên A → Z</option>
        </select>
        ${!c ? `<select class="select" id="f-cat" style="grid-column:1/-1"><option value="">Tất cả danh mục</option>${CATS.map(x => `<option value="${x.slug}" ${params.get("cat") === x.slug ? "selected" : ""}>${x.icon} ${esc(x.name)}</option>`).join("")}</select>` : ""}
      </div>
      <p class="muted" id="f-count"></p>
      <div class="notice">ℹ️ Thông tin lấy từ danh bạ khảo sát ngày 13/12/2026. Có nguồn hoặc hồ sơ không đồng nghĩa cơ sở đang hoạt động, vui lòng gọi xác nhận trước khi đến.</div>
      <div class="grid" id="results"></div>
      <div class="cta" style="margin:40px 0 10px"><div><h2>Chưa thấy cơ sở của bạn?</h2><p>Đăng ký gian hàng miễn phí để xuất hiện trong danh mục này.</p></div><a class="btn btn--primary" href="#/doi-tac">Đăng ký gian hàng</a></div>
    </div>`;
  }
  function bindListing(slug) {
    const run = () => {
      const q = norm($("#f-q").value), area = $("#f-area").value, sort = $("#f-sort").value;
      const cat = slug || ($("#f-cat") ? $("#f-cat").value : "");
      let r = L.filter(x => (!cat || x.cat === cat) && (!area || x.area === area) &&
        (!q || norm([x.name, x.code, x.type, x.area, x.provider, x.short, x.note, x.phone, (x.tags || []).join(" ")].join(" ")).includes(q)));
      if (sort === "phone") r.sort((a, b) => (b.phone ? 1 : 0) - (a.phone ? 1 : 0));
      else if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name, "vi"));
      else r.sort((a, b) => st(a).rank - st(b).rank || (b.hot ? 1 : 0) - (a.hot ? 1 : 0));
      $("#f-count").textContent = `Tìm thấy ${r.length} kết quả`;
      $("#results").innerHTML = r.length ? r.map(card).join("") : `<div class="empty" style="grid-column:1/-1"><span>🏝️</span>Không tìm thấy kết quả phù hợp. Thử từ khoá khác nhé!</div>`;
    };
    ["#f-q", "#f-area", "#f-sort", "#f-cat"].forEach(s => { const el = $(s); el && el.addEventListener("input", run); });
    run();
  }

  /* ---------- Chi tiết ---------- */
  function detail(id) {
    const it = L.find(x => x.id === id); if (!it) return notFound();
    const c = catBy[it.cat];
    const related = L.filter(x => x.cat === it.cat && x.id !== it.id)
      .sort((a, b) => (a.area === it.area && it.area ? -1 : 0) - (b.area === it.area && it.area ? -1 : 0) || st(a).rank - st(b).rank).slice(0, 4);
    const mapQ = `${it.name}, Hòn Sơn, Kiên Hải, An Giang`;
    const s = st(it);
    const links = [];
    if (it.website) links.push(`<a class="btn btn--ghost btn--block" href="${esc(it.website)}" target="_blank" rel="noopener">🌐 Website chính thức</a>`);
    if (it.booking) links.push(`<a class="btn btn--sea btn--block" href="${esc(it.booking)}" target="_blank" rel="noopener">🎫 Đặt trực tiếp</a>`);
    if (it.social) links.push(`<a class="btn btn--ghost btn--block" href="${esc(it.social)}" target="_blank" rel="noopener">📣 Fanpage / truyền thông</a>`);
    String(it.agent || "").split("|").map(u => u.trim()).filter(u => u && !u.includes("google.com/maps")).forEach(u => {
      let host = u; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (_) {}
      links.push(`<a class="btn btn--ghost btn--block" href="${esc(u)}" target="_blank" rel="noopener">🔗 Tham khảo: ${esc(host)}</a>`);
    });
    document.title = `${it.name} — ${S.name}`;
    return `<div class="container" style="padding:24px 0 10px">
      <div class="crumbs" style="color:var(--muted)"><a href="#/" style="color:var(--sea)">Trang chủ</a> › <a href="#/danh-muc/${c.slug}" style="color:var(--sea)">${esc(c.name)}</a> › ${esc(it.name)}</div>
      <div class="detail">
        <div>
          <div class="detail__cover">${cover(it, true)}</div>
          <div class="chips" style="margin-top:14px"><span class="tag tag--st-${s.cls}">${s.label}</span>${it.hot ? '<span class="tag tag--hot">🔥 HOT</span>' : ""}<span class="tag" style="background:var(--sea-l);color:var(--sea-d)">${c.icon} ${esc(it.type)}</span>${(it.tags || []).map(t => `<span class="tag" style="background:#f1f4f5">#${esc(t)}</span>`).join("")}</div>
          <h1>${esc(it.name)}</h1>
          <div class="card__meta" style="font-size:14px">📍 ${esc(it.area || "Đảo Hòn Sơn")}${it.code ? ` · Mã danh bạ: ${esc(it.code)}` : ""}</div>
          ${it.desc || it.short ? `<p class="detail__desc">${esc(it.desc || it.short)}</p>` : `<p class="detail__desc muted">Mô tả chi tiết đang được cập nhật.</p>`}
          <div class="notice">${s.cls === "todo" ? "⏳ <b>Cần xác minh:</b> mục này có trong danh sách khảo sát nhưng chưa được kiểm tra riêng." : "ℹ️ Có nguồn hoặc hồ sơ không đồng nghĩa cơ sở đang hoạt động."}${it.note ? ` Ghi chú: ${esc(it.note)}` : ""} Vui lòng liên hệ xác nhận trước khi sử dụng dịch vụ.</div>
          <h3>Vị trí</h3>
          <p class="muted" style="font-size:13px">${it.maps && it.maps.includes("query_place_id") ? "Hồ sơ Google Maps cụ thể (Place ID)." : "Bản đồ tìm theo tên, chưa phải toạ độ đã xác minh."}</p>
          <div class="mapbox"><iframe src="${mapsEmbed(mapQ)}" loading="lazy" title="Bản đồ"></iframe></div>
        </div>
        <aside class="side">
          <div class="muted" style="font-size:13px">Hotline công khai</div>
          <div class="price">${it.phone ? `<a href="tel:${esc(it.phone)}">${esc(phoneFmt(it.phone))}</a>` : "Chưa có"}</div>
          <ul class="info-list">
            ${it.provider ? `<li><span>🏢</span><span>Đơn vị: ${esc(it.provider)}</span></li>` : ""}
            <li><span>📍</span><span>${esc(it.area || "Đảo Hòn Sơn")}</span></li>
            <li><span>🏷️</span><span>${esc(c.name)}</span></li>
          </ul>
          <div style="display:grid;gap:8px">
            ${it.phone ? `<a class="btn btn--primary btn--block" href="tel:${esc(it.phone)}">📞 Gọi ${esc(phoneFmt(it.phone))}</a>
            <a class="btn btn--sea btn--block" href="${zaloUrl(it.phone)}" target="_blank" rel="noopener">💬 Nhắn Zalo</a>`
            : `<a class="btn btn--primary btn--block" href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">💬 Nhờ ${esc(S.name)} hỏi giúp</a>`}
            ${links.join("")}
            <a class="btn btn--ghost btn--block" href="${esc(placeMaps(it))}" target="_blank" rel="noopener">🗺️ Mở Google Maps</a>
            <button class="btn btn--ghost btn--block" data-fav="${esc(it.id)}" data-fav-big>${isFav(it.id) ? "❤️ Đã lưu" : "🤍 Lưu địa điểm"}</button>
            <button class="btn btn--ghost btn--block" id="share">🔗 Chia sẻ</button>
          </div>
        </aside>
      </div>
      ${related.length ? `<section class="section" style="padding-bottom:0"><div class="section__head"><h2>Gợi ý cùng danh mục</h2><a class="btn btn--ghost" href="#/danh-muc/${c.slug}">Xem tất cả →</a></div><div class="grid">${related.map(card).join("")}</div></section>` : ""}
    </div>`;
  }

  /* ---------- Blog ---------- */
  const blogList = () => `
    <section class="page-hero g-tour"><div class="container"><div class="crumbs"><a href="#/">Trang chủ</a> › Blog</div>
      <h1>📝 Blog du lịch Hòn Sơn</h1><p>Kinh nghiệm, lịch trình, ẩm thực và câu chuyện trên đảo.</p></div></section>
    <div class="container section"><div class="grid">${POSTS.map(postCard).join("")}</div>
      ${(window.MEDIA_LINKS || []).length ? `<div class="section" style="padding-bottom:0"><div class="section__head"><div><div class="eyebrow">Truyền thông</div><h2>Nguồn tham khảo về Hòn Sơn</h2><p>Website, blog và kênh video từ danh bạ (liên kết chưa được kiểm tra lại).</p></div></div>
      <div class="cats">${window.MEDIA_LINKS.map(m => `<a class="cat" href="${esc(m.url)}" target="_blank" rel="noopener"><span class="cat__icon">${/youtube/.test(m.url) ? "▶️" : "📰"}</span><b>${esc(m.name)}</b><small>${esc((m.url || "").replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</small></a>`).join("")}</div></div>` : ""}
    </div>`;
  function blogPost(slug) {
    const p = POSTS.find(x => x.slug === slug); if (!p) return notFound();
    document.title = `${p.title} — ${S.name}`;
    const more = POSTS.filter(x => x.slug !== slug).slice(0, 3);
    return `<section class="page-hero g-tour"><div class="container" style="max-width:820px">
        <div class="crumbs"><a href="#/">Trang chủ</a> › <a href="#/blog">Blog</a></div>
        <h1>${p.cover} ${esc(p.title)}</h1><p>🗓 ${fmtDate(p.date)} · ⏱ ${esc(p.read)} đọc</p></div></section>
      <div class="container section"><article class="article">${p.body}</article>
        <div class="section" style="padding-bottom:0"><h2>Bài viết khác</h2><div class="grid">${more.map(postCard).join("")}</div></div></div>`;
  }

  /* ---------- Đối tác ---------- */
  const partner = () => `
    <section class="page-hero g-dich-vu"><div class="container"><div class="crumbs"><a href="#/">Trang chủ</a> › Đối tác</div>
      <h1>🤝 Trở thành đối tác của ${esc(S.name)}</h1><p>Homestay, nhà hàng, quán ăn, café, tour, cho thuê xe… trên đảo Hòn Sơn đều có thể đăng ký.</p></div></section>
    <div class="container section">
      <div class="plans">${window.PLANS.map(p => `<div class="plan ${p.featured ? "plan--featured" : ""}"><h3>${esc(p.name)}</h3><div class="p">${esc(p.price)}</div><ul>${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul><a href="#dang-ky" class="btn ${p.featured ? "btn--primary" : "btn--ghost"}" data-plan="${esc(p.name)}">Chọn gói này</a></div>`).join("")}</div>
      <div class="split" style="margin-top:48px;align-items:start" id="dang-ky">
        <div><div class="eyebrow">Đăng ký gian hàng</div><h2>Gửi thông tin cơ sở của bạn</h2>
          <p class="muted">Chúng tôi sẽ liên hệ xác minh trong 24–48 giờ và đưa cơ sở của bạn lên web. Sau khi xác minh, trạng thái của cơ sở trên web sẽ được cập nhật.</p>
          <ul><li>Hiển thị trên danh mục và bản đồ</li><li>Nút gọi / Zalo trực tiếp cho khách</li><li>Được giới thiệu trong blog cẩm nang</li></ul></div>
        <form class="form" id="partner-form">
          <label>Tên cơ sở *<input class="input" name="name" required></label>
          <div class="form__row">
            <label>Loại hình *<select class="select" name="cat" required>${CATS.map(c => `<option value="${c.slug}">${esc(c.name)}</option>`).join("")}</select></label>
            <label>Khu vực<select class="select" name="area">${AREAS.map(a => `<option>${esc(a)}</option>`).join("")}</select></label>
          </div>
          <div class="form__row">
            <label>Người liên hệ *<input class="input" name="contact" required></label>
            <label>Số điện thoại / Zalo *<input class="input" name="phone" type="tel" required pattern="[0-9 +.]{9,15}"></label>
          </div>
          <label>Gói đăng ký<select class="select" name="plan">${window.PLANS.map(p => `<option>${esc(p.name)}</option>`).join("")}</select></label>
          <label>Giới thiệu ngắn<textarea class="input" name="note" rows="3"></textarea></label>
          <button class="btn btn--primary" type="submit">Gửi đăng ký</button>
          <small class="muted">Bản demo: form đang lưu tạm trong trình duyệt. Khi đưa web lên mạng, cần kết nối với Google Form / email / backend.</small>
        </form>
      </div>
    </div>`;
  function bindPartner() {
    document.querySelectorAll("[data-plan]").forEach(a => a.addEventListener("click", e => {
      e.preventDefault(); $("#partner-form [name=plan]").value = a.dataset.plan;
      $("#dang-ky").scrollIntoView({ behavior: "smooth" });
    }));
    $("#partner-form").addEventListener("submit", e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target)); data.time = new Date().toISOString();
      const all = JSON.parse(localStorage.getItem("honson_partners") || "[]"); all.push(data);
      localStorage.setItem("honson_partners", JSON.stringify(all));
      e.target.reset(); toast("✅ Đã gửi đăng ký! Chúng tôi sẽ liên hệ sớm.");
    });
  }

  /* ---------- Liên hệ / Giới thiệu / Yêu thích ---------- */
  const contact = () => `
    <section class="page-hero g-checkin"><div class="container"><div class="crumbs"><a href="#/">Trang chủ</a> › Liên hệ</div><h1>📬 Liên hệ</h1><p>Cần tư vấn lịch trình, đặt phòng, đặt tour? Nhắn cho chúng tôi.</p></div></section>
    <div class="container section split" style="align-items:start">
      <div>
        <ul class="info-list" style="font-size:16px">
          <li><span>📞</span><span>Hotline: <a href="tel:${esc(S.hotlineRaw)}">${esc(S.hotline)}</a></span></li>
          <li><span>💬</span><span>Zalo: <a href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">${esc(S.zalo)}</a></span></li>
          <li><span>✉️</span><span>Email: <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></span></li>
          <li><span>📍</span><span>${esc(S.address)}</span></li>
        </ul>
        <div class="mapbox"><iframe src="${mapsEmbed(S.mapQuery)}" loading="lazy" title="Bản đồ"></iframe></div>
      </div>
      <form class="form" id="contact-form">
        <h3>Gửi lời nhắn</h3>
        <div class="form__row"><label>Họ tên *<input class="input" name="name" required></label><label>Số điện thoại *<input class="input" name="phone" type="tel" required></label></div>
        <div class="form__row"><label>Ngày dự kiến<input class="input" name="date" type="date"></label><label>Số người<input class="input" name="people" type="number" min="1" value="2"></label></div>
        <label>Bạn cần hỗ trợ gì?<textarea class="input" name="msg" rows="4" placeholder="VD: Tư vấn homestay gần Bãi Bàng cho 4 người…"></textarea></label>
        <button class="btn btn--primary">Gửi yêu cầu</button>
      </form>
    </div>`;
  const about = () => `
    <section class="page-hero g-resort"><div class="container"><div class="crumbs"><a href="#/">Trang chủ</a> › Giới thiệu</div><h1>🏝️ Giới thiệu đảo Hòn Sơn</h1><p>Hòn đảo yên bình của vùng biển Tây Nam.</p></div></section>
    <div class="container section"><article class="article">
      <p>Hòn Sơn (còn gọi là Hòn Sơn Rái, đảo Lại Sơn) là hòn đảo yên bình nằm ở vùng biển Tây Nam, thuộc <b>đặc khu Kiên Hải, tỉnh An Giang</b> (trước đây thuộc xã Lại Sơn, huyện Kiên Hải, tỉnh Kiên Giang). Đảo có diện tích khoảng <b>11,5 km²</b>, cách thành phố Rạch Giá khoảng <b>65 km</b> theo đường chim bay.</p>
      <p>Hòn Sơn nổi tiếng với vẻ đẹp hoang sơ, <b>7 đỉnh núi</b> — trong đó cao nhất là <a href="#/dia-diem/dinh-ma-thien-lanh">Ma Thiên Lãnh</a> (khoảng 450 m) — và <b>6 bãi biển</b> trong xanh như Bãi Bàng, Bãi Nhà, Bãi Giếng, Bãi Bấc, Bãi Thiên Tuế. Cuộc sống người dân chủ yếu gắn với nghề biển, mang đến cho du khách những trải nghiệm làng chài mộc mạc và hải sản tươi ngon.</p>
      <h2>Sứ mệnh của ${esc(S.name)}</h2>
      <p>Xây dựng hệ sinh thái du lịch Hòn Sơn: giúp du khách dễ dàng tìm chỗ ở, quán ăn, dịch vụ và trải nghiệm; đồng thời giúp người dân, hộ kinh doanh trên đảo tiếp cận khách du lịch — phát triển du lịch bền vững, giữ gìn vẻ hoang sơ của đảo.</p>
      <div class="cats" style="margin-top:24px">${CATS.map(catTile).join("")}</div>
    </article></div>`;
  function favorites() {
    const f = getFavs(); const items = L.filter(x => f.includes(x.id));
    return `<section class="page-hero g-homestay"><div class="container"><div class="crumbs"><a href="#/">Trang chủ</a> › Đã lưu</div><h1>❤️ Địa điểm đã lưu</h1><p>Danh sách lưu trên trình duyệt của bạn.</p></div></section>
      <div class="container section"><div class="grid">${items.length ? items.map(card).join("") : `<div class="empty" style="grid-column:1/-1"><span>🤍</span>Bạn chưa lưu địa điểm nào. Bấm ♡ trên thẻ để lưu.</div>`}</div></div>`;
  }
  const notFound = () => `<div class="container empty" style="padding:100px 0"><span>🌊</span><h2>Không tìm thấy trang</h2><a class="btn btn--sea" href="#/">Về trang chủ</a></div>`;

  /* ---------- Router ---------- */
  function route() {
    const raw = location.hash.replace(/^#/, "") || "/";
    if (raw === "dang-ky") return; // neo trong trang
    const [path, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const parts = path.split("/").filter(Boolean);
    document.title = `${S.name} — ${S.tagline}`;
    let html, after, nav = "";
    switch (parts[0]) {
      case undefined: html = home(); nav = "home"; after = bindHome; break;
      case "danh-muc": html = listing(parts[1], params); after = () => bindListing(parts[1]);
        nav = (catBy[parts[1]] || {}).group === "luu-tru" ? "luu-tru" : (catBy[parts[1]] || {}).group === "an-uong" ? "an-uong" : parts[1] === "checkin" ? "checkin" : ""; break;
      case "tim-kiem": html = listing(null, params); after = () => bindListing(null); break;
      case "dia-diem": html = detail(parts[1]); after = bindDetail; break;
      case "blog": html = parts[1] ? blogPost(parts[1]) : blogList(); nav = "blog"; break;
      case "doi-tac": html = partner(); nav = "doi-tac"; after = bindPartner; break;
      case "lien-he": html = contact(); nav = "lien-he"; after = bindContact; break;
      case "gioi-thieu": html = about(); break;
      case "yeu-thich": html = favorites(); break;
      default: html = notFound();
    }
    app.innerHTML = html;
    document.querySelectorAll(".nav [data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === nav));
    $("#nav").classList.remove("open");
    window.scrollTo(0, 0);
    after && after();
  }
  function bindHome() {
    $("#home-search").addEventListener("submit", e => {
      e.preventDefault(); const f = new FormData(e.target);
      const q = encodeURIComponent(f.get("q") || ""), cat = f.get("cat");
      location.hash = cat ? `#/danh-muc/${cat}?q=${q}` : `#/tim-kiem?q=${q}`;
    });
  }
  function bindDetail() {
    const s = $("#share"); if (!s) return;
    s.addEventListener("click", async () => {
      const url = location.href;
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); toast("Đã sao chép liên kết"); } } catch (_) {}
    });
  }
  function bindContact() {
    $("#contact-form").addEventListener("submit", e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
      const text = `Xin chào, tôi là ${d.name} (${d.phone}). Ngày: ${d.date || "?"}, ${d.people} người. ${d.msg}`;
      navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {});
      toast("✅ Đã ghi nhận! Nội dung đã được sao chép, bạn có thể dán vào Zalo.");
      e.target.reset();
    });
  }

  /* ---------- Khởi tạo chung ---------- */
  function init() {
    $("#logo-name").textContent = S.name;
    document.querySelectorAll(".js-site-name").forEach(e => e.textContent = S.name);
    $("#year").textContent = new Date().getFullYear();
    const tel = "tel:" + S.hotlineRaw;
    $("#tb-hotline").href = tel; $("#tb-hotline").textContent = "📞 " + S.hotline;
    $("#fab-call").href = tel; $("#tb-zalo").href = $("#fab-zalo").href = zaloUrl(S.zalo);
    $("#nav-cats").innerHTML = CATS.map(c => `<a href="#/danh-muc/${c.slug}">${c.icon} ${esc(c.name)}</a>`).join("");
    $("#footer-cats").innerHTML = CATS.map(c => `<li><a href="#/danh-muc/${c.slug}">${c.icon} ${esc(c.name)}</a></li>`).join("");
    $("#footer-contact").innerHTML = `<li>📞 <a href="${tel}">${esc(S.hotline)}</a></li><li>💬 <a href="${zaloUrl(S.zalo)}" target="_blank" rel="noopener">Zalo ${esc(S.zalo)}</a></li><li>✉️ <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li><li>📍 ${esc(S.address)}</li><li><a href="${esc(S.facebook)}">Facebook</a> · <a href="${esc(S.tiktok)}">TikTok</a> · <a href="${esc(S.youtube)}">YouTube</a></li>`;
    setFavs(getFavs());

    $("#burger").addEventListener("click", () => $("#nav").classList.toggle("open"));
    document.querySelector(".nav__ddbtn").addEventListener("click", e => e.currentTarget.parentElement.classList.toggle("open"));
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-fav]"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const on = toggleFav(b.dataset.fav);
      if (b.hasAttribute("data-fav-big")) b.textContent = on ? "❤️ Đã lưu" : "🤍 Lưu địa điểm";
      else { b.textContent = on ? "❤️" : "🤍"; b.classList.toggle("on", on); }
    });
    const top = $("#to-top");
    window.addEventListener("scroll", () => top.classList.toggle("show", scrollY > 600), { passive: true });
    top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    window.addEventListener("hashchange", route);
    route();
  }
  init();
})();
