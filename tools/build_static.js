#!/usr/bin/env node
/* Sinh trang HTML tĩnh cho SEO: mỗi địa điểm, danh mục, bài cẩm nang có một URL thật
   (/dia-diem/<id>/, /danh-muc/<slug>/, /blog/, /blog/<slug>/) kèm title, mô tả, canonical,
   Open Graph, JSON-LD; cùng sitemap.xml và robots.txt. Cập nhật luôn phần SEO trong index.html.

   Cách chạy (sau mỗi lần sửa data.js, directory.js hoặc index.html):
       node tools/build_static.js
   Không cần cài thêm gì. Link #/... cũ vẫn hoạt động như trước. */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const BASE = "https://hon-son-travel.vercel.app";
const TODAY = new Date().toISOString().slice(0, 10);

/* ---------- Đọc dữ liệu ---------- */
global.window = {};
for (const f of ["assets/js/data.js", "assets/js/directory.js"]) {
  // eslint-disable-next-line no-eval
  (0, eval)(fs.readFileSync(path.join(ROOT, f), "utf8"));
}
const { SITE: S, POSTS } = window;
// Lưu trú (danh mục hidden: true trong data.js) và HIDDEN_LISTINGS không có trang thật, không vào sitemap
const CATS = window.CATEGORIES.filter(c => !c.hidden);
const HIDDEN_IDS = new Set(window.HIDDEN_LISTINGS || []);
const L = window.LISTINGS.filter(x => CATS.some(c => c.slug === x.cat) && !HIDDEN_IDS.has(x.id));
const HIDDEN_L = window.LISTINGS.filter(x => !L.includes(x));
const HIDDEN_CATS = window.CATEGORIES.filter(c => c.hidden);
const AG = window.AREA_GUIDE || [];
const catBy = Object.fromEntries(CATS.map(c => [c.slug, c]));
const SHELL = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

/* ---------- Tiện ích ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => { const s = String(u || "").trim(); try { return /^https?:$/.test(new URL(s).protocol) ? s : ""; } catch (_) { return ""; } };
const phoneFmt = p => String(p || "").replace(/^(\d{4})(\d{3})(\d+)$/, "$1 $2 $3");
const url = p => BASE + p;
const STATUS = {
  "Có nguồn chính chủ": ["Có nguồn chính chủ", "Thông tin lấy từ website, fanpage hoặc hotline của chính cơ sở.", 0],
  "Có hồ sơ địa điểm": ["Có hồ sơ Google Maps", "Cơ sở có hồ sơ trên Google Maps; thông tin chưa được chủ cơ sở xác nhận.", 1],
  "Có hồ sơ Maps": ["Có hồ sơ Google Maps", "Cơ sở có hồ sơ trên Google Maps; thông tin chưa được chủ cơ sở xác nhận.", 1],
  "Có nguồn công khai": ["Có nguồn công khai", "Thông tin từ đại lý, báo chí hoặc trang tổng hợp công khai.", 2],
  "Cần xác minh": ["Cần xác minh", "Có trong danh bạ khảo sát nhưng chưa kiểm tra riêng. Hãy gọi xác nhận trước khi đến.", 3]
};
const st = it => STATUS[it.status] || STATUS["Cần xác minh"];
const stCls = it => ["ok", "map", "pub", "todo"][st(it)[2]];
// Trang "mỏng": chưa xác minh và không có số, website, mô tả. Vẫn tạo trang (link chia sẻ được) nhưng noindex.
const isThin = it => it.status === "Cần xác minh" && !it.phone && !it.website && !it.social && !it.booking && !it.agent && !it.desc && !it.short;
const byRank = (a, b) => st(a)[2] - st(b)[2] || (b.phone ? 1 : 0) - (a.phone ? 1 : 0) || a.name.localeCompare(b.name, "vi");
const listingPath = it => `/dia-diem/${it.id}/`;
const catPath = slug => `/danh-muc/${slug}/`;
const postPath = slug => `/blog/${slug}/`;
// Đổi link #/... trong nội dung sang URL thật khi có trang tĩnh, còn lại về ứng dụng ở trang chủ
const realHref = h => {
  const m = h.match(/^#\/(dia-diem|danh-muc|blog)(?:\/([a-z0-9-]+))?$/);
  if (m && m[1] === "blog" && !m[2]) return "/blog/";
  if (/^#\/khu-vuc(\?|$)/.test(h)) return "/khu-vuc/";
  if (m && m[2] && (m[1] !== "dia-diem" || L.some(x => x.id === m[2]))) return `/${m[1]}/${m[2]}/`;
  return "/" + h;
};
// Khu vực (giống app.js): theo trường area, bỏ địa điểm ngoài đảo
const OFF_ISLAND = /Rạch Giá|Cần Thơ|Long Xuyên|TP\.HCM|Ngọc Chúc|Nam Du|Tiên Hải/;
const hubOf = it => it.area && !OFF_ISLAND.test(it.area) ? AG.find(h => h.match.some(m => it.area.includes(m))) : null;
const inHub = h => L.filter(x => hubOf(x) === h && x.id !== h.spot).sort(byRank);
const linkify = html => html.replace(/href="(#\/[^"]*)"/g, (_, h) => `href="${realHref(h)}"`);

/* ---------- Khung trang dùng chung (lấy từ index.html) ---------- */
function headSeo({ title, desc, canonical, type = "website", noindex, jsonld, image, imageAlt }) {
  return [
    "<!-- seo:start (tự sinh bởi tools/build_static.js, đừng sửa tay) -->",
    `<link rel="canonical" href="${esc(canonical)}">`,
    `<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="${esc(S.name)}">`,
    `<meta property="og:locale" content="vi_VN">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    ...(image ? [`<meta property="og:image" content="${esc(url(image))}">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="675">`,
      `<meta property="og:image:alt" content="${esc(imageAlt || title)}">`] : []),
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    ...(jsonld || []).map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
    "<!-- seo:end -->"
  ].join("\n  ");
}
function page({ title, desc, canonical, type, noindex, jsonld, body, image, imageAlt }) {
  let h = SHELL
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<!-- seo:start[\s\S]*?seo:end -->/, headSeo({ title, desc, canonical, type, noindex, jsonld, image, imageAlt }))
    .replace(/(href|src)="assets\//g, '$1="/assets/')
    .replace(/href="#\/"/g, 'href="/"')
    .replace(/href="(#\/[^"]*)"/g, (_, x) => `href="${realHref(x)}"`)
    .replace(/<main id="app" tabindex="-1">[\s\S]*?<\/main>/, `<main id="app" tabindex="-1">\n${body}\n  </main>`);
  return h;
}
function write(rel, html) {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

/* ---------- JSON-LD ---------- */
const ORG = { "@type": "Organization", name: S.name, url: BASE + "/", ...(S.contactReady ? { telephone: "+84" + String(S.hotlineRaw).replace(/^0/, ""), email: S.email } : {}) };
const crumbs = items => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(p) })) });
const SCHEMA_TYPE = { checkin: "TouristAttraction", homestay: "LodgingBusiness", "khach-san": "Hotel", resort: "Resort", "nha-hang": "Restaurant", "quan-an": "Restaurant", cafe: "CafeOrCoffeeShop", "dich-vu": "LocalBusiness", "ve-tau": "LocalBusiness", tour: "LocalBusiness", "cong-ty-tour": "TravelAgency" };
function listingLd(it) {
  const o = { "@context": "https://schema.org", "@type": SCHEMA_TYPE[it.cat] || "LocalBusiness", name: it.name, url: url(listingPath(it)) };
  const d = it.desc || it.short; if (d) o.description = d;
  if (it.phone) o.telephone = "+84" + String(it.phone).replace(/\D/g, "").replace(/^0/, "");
  o.address = { "@type": "PostalAddress", addressLocality: it.area || "Đảo Hòn Sơn", addressRegion: "An Giang", addressCountry: "VN" };
  if (it.maps) o.hasMap = it.maps;
  const same = [it.website, it.social].filter(Boolean); if (same.length) o.sameAs = same;
  if (it.cat === "checkin") { delete o.telephone; o.isAccessibleForFree = true; }
  return o;
}

/* ---------- Nội dung tĩnh (dự phòng khi chưa chạy JavaScript, và cho máy tìm kiếm) ---------- */
const listingItem = it => `<li><a href="${listingPath(it)}">${esc(it.name)}</a>${it.area ? ` · ${esc(it.area)}` : ""}${it.phone ? ` · <a href="tel:${esc(it.phone)}">${esc(phoneFmt(it.phone))}</a>` : ""} <small class="muted">(${st(it)[0]})</small></li>`;

function listingPage(it) {
  const c = catBy[it.cat];
  const s = st(it);
  const title = `${it.name}, Hòn Sơn | ${S.name}`;
  const desc = `${it.type || c.name}${it.area ? " tại " + it.area : ""}, đảo Hòn Sơn. ${s[0]}.${it.phone ? " Hotline " + phoneFmt(it.phone) + "." : ""}`.slice(0, 160);
  const rel = L.filter(x => x.cat === it.cat && x.id !== it.id).sort(byRank).slice(0, 12);
  const hub = hubOf(it), near = hub ? inHub(hub).filter(x => x.id !== it.id && x.cat !== it.cat).slice(0, 8) : [];
  const links = [];
  if (safeUrl(it.website)) links.push(`<li><a href="${esc(safeUrl(it.website))}" rel="noopener">Website chính thức</a></li>`);
  if (safeUrl(it.booking)) links.push(`<li><a href="${esc(safeUrl(it.booking))}" rel="noopener">Đặt trực tiếp</a></li>`);
  if (safeUrl(it.social)) links.push(`<li><a href="${esc(safeUrl(it.social))}" rel="noopener">Fanpage / truyền thông</a></li>`);
  links.push(`<li><a href="${esc(safeUrl(it.maps) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(it.name + " Hòn Sơn An Giang"))}" rel="noopener">Mở trên Google Maps</a></li>`);
  const body = `<div class="container" style="padding:var(--s-5) 0 var(--s-6)">
    <nav class="crumbs crumbs--light" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › <a href="${catPath(c.slug)}">${esc(c.name)}</a> › ${esc(it.name)}</nav>
    <article>
      <p class="tags"><span class="tag tag--st-${stCls(it)}">${s[0]}</span> <span class="tag">${esc(it.type || c.name)}</span></p>
      <h1>${esc(it.name)}</h1>
      <p class="card__meta">${esc(it.area || "Đảo Hòn Sơn")}${it.code ? ` · Mã danh bạ ${esc(it.code)}` : ""}</p>
      ${it.desc || it.short ? `<p class="detail__desc">${esc(it.desc || it.short)}</p>` : ""}
      <ul class="info-list">
        <li>Hotline công khai: ${it.phone ? `<a href="tel:${esc(it.phone)}">${esc(phoneFmt(it.phone))}</a>` : "chưa có"}</li>
        ${it.provider && it.provider !== it.name ? `<li>Đơn vị: ${esc(it.provider)}</li>` : ""}
        <li>Danh mục: <a href="${catPath(c.slug)}">${esc(c.name)}</a></li>
      </ul>
      <ul>${links.join("")}</ul>
      <p class="notice"><span><b>${s[0]}.</b> ${s[1]}${it.note ? ` Ghi chú: ${esc(it.note)}` : ""} Vui lòng liên hệ xác nhận trước khi sử dụng dịch vụ.</span></p>
    </article>
    ${near.length ? `<section><h2>Gần ${esc(hub.name)}</h2><ul>${near.map(listingItem).join("")}</ul><p><a href="/khu-vuc/">Xem theo khu vực</a></p></section>` : ""}
    ${rel.length ? `<section><h2>${esc(c.name)} khác trên Hòn Sơn</h2><ul>${rel.map(listingItem).join("")}</ul></section>` : ""}
  </div>`;
  return page({ title, desc, canonical: url(listingPath(it)), type: "place", noindex: isThin(it),
    jsonld: [listingLd(it), crumbs([["Trang chủ", "/"], [c.name, catPath(c.slug)], [it.name, listingPath(it)]])], body });
}

function categoryPage(c) {
  const items = L.filter(x => x.cat === c.slug).sort(byRank);
  const title = `${c.name} Hòn Sơn | ${S.name}`;
  const desc = `${c.name} trên đảo Hòn Sơn: ${items.length} địa điểm, ghi rõ nguồn và số điện thoại công khai. ${c.desc}.`.slice(0, 160);
  const group = CATS.filter(x => x.group === c.group && x.slug !== c.slug);
  const body = `<section class="page-hero"><div class="container">
      <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › ${esc(c.name)}</nav>
      <h1>${esc(c.name)} trên đảo Hòn Sơn</h1><p>${esc(c.desc)}. ${items.length} địa điểm.</p>
    </div></section>
    <div class="container section">
      ${group.length ? `<p>Xem thêm: ${group.map(g => `<a href="${catPath(g.slug)}">${esc(g.name)}</a>`).join(" · ")}</p>` : ""}
      <ul>${items.map(listingItem).join("")}</ul>
    </div>`;
  return page({ title, desc, canonical: url(catPath(c.slug)), noindex: false, body, jsonld: [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: title, description: desc, url: url(catPath(c.slug)),
      mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, url: url(listingPath(it)), name: it.name })) } },
    crumbs([["Trang chủ", "/"], [c.name, catPath(c.slug)]])] });
}

function blogIndex() {
  const title = `Cẩm nang du lịch Hòn Sơn | ${S.name}`;
  const desc = "Kinh nghiệm du lịch Hòn Sơn tự túc, lịch trình 2 ngày 1 đêm, ăn gì, 6 bãi biển đẹp.";
  const body = `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › Cẩm nang</nav>
      <h1>Cẩm nang du lịch Hòn Sơn</h1><p>Kinh nghiệm, lịch trình, ẩm thực và câu chuyện trên đảo.</p></div></section>
    <div class="container section"><ul>${POSTS.map(p => `<li><a href="${postPath(p.slug)}">${esc(p.title)}</a>: ${esc(p.excerpt)}</li>`).join("")}</ul></div>`;
  return page({ title, desc, canonical: url("/blog/"), body, jsonld: [
    { "@context": "https://schema.org", "@type": "Blog", name: title, url: url("/blog/"), publisher: ORG,
      blogPost: POSTS.map(p => ({ "@type": "BlogPosting", headline: p.title, url: url(postPath(p.slug)), datePublished: p.date })) },
    crumbs([["Trang chủ", "/"], ["Cẩm nang", "/blog/"]])] });
}

// Ảnh đầu bài + ghi nguồn (giống postFig trong app.js)
function postFig(p) {
  if (!p.img) return "";
  const c = p.credit || {}, src = safeUrl(c.url);
  const set = p.imgSm ? ` srcset="${esc(p.imgSm)} 640w, ${esc(p.img)} 1200w" sizes="(max-width: 860px) 100vw, 820px"` : "";
  return `<figure class="article__fig"><img src="${esc(p.imgSm || p.img)}"${set} alt="${esc(p.imgAlt || "")}" width="1200" height="675" fetchpriority="high" decoding="async">
      ${c.caption ? `<figcaption>Ảnh minh hoạ (không phải Hòn Sơn): ${esc(c.caption)}. Ảnh: ${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${esc(c.author)}</a>` : esc(c.author)}, ${esc(c.license)}${c.license === "CC0" ? "" : ", đã cắt và nén"}.</figcaption>` : ""}</figure>`;
}
function postPage(p) {
  const title = `${p.title} | ${S.name}`;
  const body = `<section class="page-hero"><div class="container" style="max-width:820px">
      <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › <a href="/blog/">Cẩm nang</a></nav>
      <h1>${esc(p.title)}</h1><p class="byline">${esc(S.name)} biên tập · ${p.date.split("-").reverse().join("/")} · ${esc(p.read)} đọc</p></div></section>
    <div class="container section"><article class="article">${postFig(p)}${linkify(p.body)}
      <p class="note">Giá vé, giờ tàu và giá thuê xe trong bài chỉ mang tính tham khảo. Vui lòng kiểm tra lại với hãng tàu, cơ sở trước chuyến đi.</p></article>
      <h2>Bài viết khác</h2><ul>${POSTS.filter(x => x.slug !== p.slug).map(x => `<li><a href="${postPath(x.slug)}">${esc(x.title)}</a></li>`).join("")}</ul></div>`;
  return page({ title, desc: p.excerpt, canonical: url(postPath(p.slug)), type: "article", body, image: p.img, imageAlt: p.imgAlt, jsonld: [
    { "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.excerpt, datePublished: p.date, dateModified: p.date,
      ...(p.img ? { image: url(p.img) } : {}),
      inLanguage: "vi", mainEntityOfPage: url(postPath(p.slug)), author: ORG, publisher: ORG },
    crumbs([["Trang chủ", "/"], ["Cẩm nang", "/blog/"], [p.title, postPath(p.slug)]])] });
}

function areasPage() {
  const title = `Hòn Sơn theo khu vực: Bãi Nhà, Bãi Bấc, Bãi Bàng | ${S.name}`;
  const desc = "Ăn, chơi, chụp ảnh gần từng bãi biển trên đảo Hòn Sơn: Bãi Nhà, Bãi Bấc, Bãi Giếng, Bãi Bàng, Bãi Xếp, Bãi Thiên Tuế và núi Ma Thiên Lãnh.";
  const body = `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › Khu vực</nav>
      <h1>Khám phá Hòn Sơn theo khu vực</h1><p>Ăn, chơi, chụp ảnh gần từng bãi biển và đỉnh Ma Thiên Lãnh.</p></div></section>
    <div class="container section">${AG.map(h => {
      const spot = L.find(x => x.id === h.spot), items = inHub(h);
      return `<section><h2>${esc(h.name)}</h2>${spot && (spot.desc || spot.short) ? `<p>${esc(spot.desc || spot.short)} <a href="${listingPath(spot)}">Xem chi tiết</a></p>` : ""}
        ${items.length ? `<ul>${items.map(listingItem).join("")}</ul>` : "<p>Danh bạ chưa có cơ sở nào ghi khu vực này.</p>"}</section>`;
    }).join("")}</div>`;
  return page({ title, desc, canonical: url("/khu-vuc/"), body, jsonld: [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: title, description: desc, url: url("/khu-vuc/"),
      about: AG.map(h => ({ "@type": "Place", name: h.name + ", đảo Hòn Sơn" })) },
    crumbs([["Trang chủ", "/"], ["Khu vực", "/khu-vuc/"]])] });
}

// Trang cứu hộ, hỗ trợ (/ho-tro/)
function supportPage() {
  const title = `Số điện thoại cứu hộ, hỗ trợ ở Hòn Sơn | ${S.name}`;
  const desc = "Số khẩn cấp khi du lịch Hòn Sơn: 112 tìm kiếm cứu nạn, 113 công an, 114 cứu hộ, 115 cấp cứu, và hotline hỗ trợ du khách.";
  const body = `<section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a> › Cứu hộ · Hỗ trợ</nav>
      <h1>Số điện thoại cứu hộ, hỗ trợ ở Hòn Sơn</h1><p>Các số khẩn cấp miễn phí, gọi được 24/7 từ mọi mạng di động.</p></div></section>
    <div class="container section"><ul>${(window.SUPPORT_PHONES || []).map(p => `<li><a href="tel:${p.num}"><b>${p.num}</b></a>: ${esc(p.name)}. ${esc(p.desc)}</li>`).join("")}
      ${S.contactReady ? `<li><a href="tel:${esc(S.hotlineRaw)}">${esc(S.hotline)}</a>: hỗ trợ du khách ${esc(S.name)} (không phải số cấp cứu).</li>` : ""}</ul></div>`;
  return page({ title, desc, canonical: url("/ho-tro/"), body, jsonld: [crumbs([["Trang chủ", "/"], ["Cứu hộ · Hỗ trợ", "/ho-tro/"]])] });
}

// Link cũ tới chỗ ở đã ẩn: trang ngắn, noindex, chỉ về trang chủ (không để Google gặp lỗi 404)
function removedPage(rel, name) {
  const body = `<div class="container empty" style="padding:var(--s-9) 0"><h1>${esc(name)}: không còn trên ${esc(S.name)}</h1>
    <p>${esc(S.name)} chỉ giới thiệu ăn uống, vui chơi, vé tàu và tiện ích trên đảo Hòn Sơn. Bạn vui lòng liên hệ và đặt phòng trực tiếp với chủ homestay, nhà nghỉ.</p>
    <p><a class="btn btn--sea" href="/">Về trang chủ</a></p></div>`;
  return page({ title: `${name} | ${S.name}`, desc: `${S.name} không giới thiệu chỗ ở. Xem vé tàu, ăn uống, vui chơi trên đảo Hòn Sơn.`, canonical: url(rel), noindex: true, body });
}

/* ---------- Chạy ---------- */
// Xoá trang cũ để không sót trang của địa điểm đã bị xoá
for (const d of ["dia-diem", "danh-muc", "blog", "khu-vuc", "ho-tro"]) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

L.forEach(it => write(`dia-diem/${it.id}/index.html`, listingPage(it)));
CATS.forEach(c => write(`danh-muc/${c.slug}/index.html`, categoryPage(c)));
write("blog/index.html", blogIndex());
POSTS.forEach(p => write(`blog/${p.slug}/index.html`, postPage(p)));
write("khu-vuc/index.html", areasPage());
write("ho-tro/index.html", supportPage());
HIDDEN_L.forEach(it => write(`dia-diem/${it.id}/index.html`, removedPage(listingPath(it), it.name)));
HIDDEN_CATS.forEach(c => write(`danh-muc/${c.slug}/index.html`, removedPage(catPath(c.slug), c.name)));

// Phần SEO của trang chủ (index.html)
const homeDesc = (SHELL.match(/<meta name="description" content="([^"]*)">/) || [])[1];
const homeTitle = (SHELL.match(/<title>([^<]*)<\/title>/) || [])[1];
const homeSeo = headSeo({ title: homeTitle, desc: homeDesc, canonical: BASE + "/", jsonld: [
  { "@context": "https://schema.org", "@type": "WebSite", name: S.name, url: BASE + "/", inLanguage: "vi", publisher: ORG },
  { "@context": "https://schema.org", "@type": "TouristDestination", name: "Đảo Hòn Sơn", alternateName: ["Hòn Sơn Rái", "Đảo Lại Sơn"],
    description: "Hòn đảo thuộc đặc khu Kiên Hải, tỉnh An Giang (trước đây thuộc huyện Kiên Hải, tỉnh Kiên Giang), rộng khoảng 11,5 km², có 7 đỉnh núi và 6 bãi biển, cách Rạch Giá khoảng 65 km.",
    url: BASE + "/", containedInPlace: { "@type": "AdministrativeArea", name: "Đặc khu Kiên Hải, An Giang, Việt Nam" },
    includesAttraction: L.filter(x => x.cat === "checkin" && !isThin(x)).map(x => ({ "@type": "TouristAttraction", name: x.name, url: url(listingPath(x)) })) }
] });
if (!/<!-- seo:start/.test(SHELL)) throw new Error("index.html thiếu đánh dấu <!-- seo:start --> ... <!-- seo:end -->");
fs.writeFileSync(path.join(ROOT, "index.html"), SHELL.replace(/<!-- seo:start[\s\S]*?seo:end -->/, homeSeo));

// sitemap.xml: chỉ các trang được lập chỉ mục
const entries = [["/", TODAY, "1.0"], ["/blog/", TODAY, "0.7"], ["/khu-vuc/", TODAY, "0.8"], ["/ho-tro/", TODAY, "0.7"], ["/chinh-sach-bao-mat/", "2026-12-13", "0.3"],
  ...CATS.map(c => [catPath(c.slug), TODAY, "0.8"]),
  ...POSTS.map(p => [postPath(p.slug), p.date, "0.7"]),
  ...L.filter(x => !isThin(x)).map(x => [listingPath(x), TODAY, "0.6"])];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(([p, d, pr]) => `  <url><loc>${url(p)}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);

const thin = L.filter(isThin).length;
console.log(`Ẩn ${HIDDEN_L.length} địa điểm và ${HIDDEN_CATS.length} danh mục lưu trú (trang noindex, không vào sitemap).`);
console.log(`Đã sinh ${L.length} trang địa điểm (${L.length - thin} lập chỉ mục, ${thin} noindex vì chưa đủ thông tin), ${CATS.length} trang danh mục, ${POSTS.length + 1} trang cẩm nang, 1 trang khu vực; sitemap ${entries.length} URL.`);
