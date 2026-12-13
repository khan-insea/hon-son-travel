/* Admin Dashboard Hòn Sơn Travel. Chỉ gọi /api/admin/* cùng domain; mọi chữ đưa vào trang qua textContent (không innerHTML). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var TZ = { timeZone: "Asia/Ho_Chi_Minh" };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtTime(iso) {
    if (!iso) return "chưa rõ";
    var d = new Date(iso);
    return isNaN(d) ? "chưa rõ" : d.toLocaleString("vi-VN", Object.assign({ hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }, TZ));
  }
  function ago(iso) {
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (!isFinite(m)) return "";
    if (m < 1) return "vừa xong";
    if (m < 60) return m + " phút trước";
    if (m < 48 * 60) return Math.round(m / 60) + " giờ trước";
    return Math.round(m / 1440) + " ngày trước";
  }
  function safeHref(u) { try { var x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch (_) { return null; } }

  async function api(path, opts) {
    var r = await fetch(path, Object.assign({ credentials: "same-origin", headers: { Accept: "application/json" } }, opts || {}));
    var body = {};
    try { body = await r.json(); } catch (_) {}
    return { status: r.status, body: body };
  }

  /* ---------- Đăng nhập ---------- */
  function showLogin(msg) {
    $("loading").hidden = true; $("dash").hidden = true; $("top-actions").hidden = true;
    $("login").hidden = false; $("login-error").textContent = msg || "";
    $("pw").focus();
  }

  $("login-form").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var btn = ev.target.querySelector("button"), pw = $("pw").value;
    if (!pw) { $("login-error").textContent = "Nhập mật khẩu."; return; }
    btn.disabled = true; $("login-error").textContent = "";
    try {
      var r = await api("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ password: pw }) });
      if (r.status === 200) { $("pw").value = ""; load(); }
      else $("login-error").textContent = r.body.message || "Không đăng nhập được (mã " + r.status + ").";
    } catch (_) { $("login-error").textContent = "Lỗi mạng, thử lại."; }
    btn.disabled = false;
  });

  $("logout").addEventListener("click", async function () {
    await api("/api/admin/login", { method: "DELETE" }).catch(function () {});
    showLogin("Đã đăng xuất.");
  });
  $("refresh").addEventListener("click", function () { load(); });

  /* ---------- Tình trạng hoạt động ---------- */
  function tile(label, value, sub, state) {
    var t = el("div", "adm-tile");
    var l = el("p", "adm-tile__label");
    if (state) { var dot = el("span", "adm-dot is-" + state); dot.setAttribute("aria-hidden", "true"); l.appendChild(dot); }
    l.appendChild(document.createTextNode(label));
    t.appendChild(l); t.appendChild(el("p", "adm-tile__value", value)); if (sub) t.appendChild(el("p", "adm-tile__sub", sub));
    return t;
  }

  function renderHealth(h) {
    var box = $("health-tiles"); box.textContent = "";
    var live = h.live || {}, up = h.uptime || {}, dep = h.deploy || {};
    var home = live.home || {}, lst = live.listings || {}, sm = live.sitemap || {};
    box.appendChild(tile("Website", home.ok ? "Đang chạy" : "Lỗi", home.ok ? "Phản hồi " + home.ms + " ms" : "Mã " + (home.status || "không kết nối"), home.ok ? "ok" : "bad"));
    box.appendChild(tile("Uptime 7 ngày", up.ok && up.pct7 != null ? up.pct7 + "%" : "Chưa có", up.ok ? (up.checks7 + " lần kiểm tra · 30 ngày: " + (up.pct30 != null ? up.pct30 + "%" : "chưa có")) : (up.reason || ""), !up.ok || up.pct7 == null ? "warn" : up.pct7 >= 99.5 ? "ok" : up.pct7 >= 98 ? "warn" : "bad"));
    var depState = dep.state === "success" ? "ok" : dep.state === "failure" || dep.state === "error" ? "bad" : "warn";
    box.appendChild(tile("Deploy gần nhất", dep.ok ? ({ success: "Thành công", pending: "Đang build", failure: "Lỗi", error: "Lỗi" }[dep.state] || "Chưa rõ") : "Chưa có", dep.ok ? ago(dep.at) + " · " + dep.sha + (dep.message ? " · " + dep.message : "") : (dep.reason || ""), dep.ok ? depState : "warn"));
    box.appendChild(tile("Địa điểm", lst.total != null ? String(lst.total) : "?", lst.ok ? "Khớp mốc " + lst.expected + ", không trùng id" : "Cần kiểm tra (mốc " + (lst.expected || 171) + ")", lst.ok ? "ok" : "bad"));
    box.appendChild(tile("Sitemap", sm.ok ? sm.urls + " trang" : "Lỗi", sm.ok ? "sitemap.xml đọc được" : "Mã " + sm.status, sm.ok ? "ok" : "bad"));

    var bars = $("uptime-bars"); bars.textContent = "";
    var runs = up.ok ? up.runs : [];
    var nBad = 0;
    for (var i = 0; i < 48; i++) {
      var r = runs[i - (48 - runs.length)];
      var s = el("span", r ? (r.ok ? "is-ok" : "is-bad") : "");
      if (r) { s.title = fmtTime(r.at) + (r.ok ? ": hoạt động" : ": lỗi"); if (!r.ok) nBad++; }
      bars.appendChild(s);
    }
    bars.setAttribute("aria-label", runs.length ? runs.length + " lần kiểm tra gần nhất, " + nBad + " lần lỗi" : "Chưa có dữ liệu uptime");
    $("uptime-note").textContent = up.ok
      ? (up.last ? "Lần kiểm tra gần nhất: " + fmtTime(up.last.at) + " (" + ago(up.last.at) + "). GitHub kiểm tra khoảng 15 phút một lần và gửi email khi website lỗi." : "Workflow uptime chưa chạy lần nào.")
      : (up.reason || "");
    var link = safeHref(up.url); if (link) $("uptime-link").href = link; else $("uptime-link").removeAttribute("href");

    var allOk = home.ok && lst.ok && sm.ok && (!dep.ok || depState === "ok");
    var pill = $("health-pill"); pill.className = "adm-pill " + (allOk ? "is-ok" : "is-bad"); pill.textContent = allOk ? "Bình thường" : "Cần chú ý";
  }

  /* ---------- Bảo mật ---------- */
  function check(state, title, detail, href) {
    var li = el("li"); var dot = el("span", "adm-dot is-" + state); dot.setAttribute("aria-hidden", "true");
    var body = el("div"); var t = el("strong", null, title);
    body.appendChild(t);
    if (detail) body.appendChild(el("span", "adm-muted", detail));
    var link = href && safeHref(href);
    if (link) { var a = el("a", null, " Xem"); a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer"; body.appendChild(a); }
    li.appendChild(dot); li.appendChild(body);
    body.insertBefore(el("span", "sr-only", (state === "ok" ? "Đạt" : state === "warn" ? "Cần xem" : "Lỗi") + ": "), t);
    return li;
  }

  function renderSecurity(s) {
    var ul = $("sec-list"); ul.textContent = "";
    var worst = "ok"; function note(st) { if (st === "bad" || (st === "warn" && worst === "ok")) worst = st; return st; }

    var sc = s.securityCheck || {};
    var scState = sc.ok ? (sc.conclusion === "success" ? "ok" : sc.conclusion === "failure" ? "bad" : "warn") : "warn";
    ul.appendChild(check(note(scState), "Kiểm tra security-check trên main", sc.ok ? (sc.conclusion === "success" ? "Đạt" : sc.conclusion) + " · " + ago(sc.at) + " · " + sc.sha : sc.reason, sc.url));

    var rs = s.rulesets || {};
    var rsState = !rs.ok ? "warn" : rs.mainProtected && rs.requiresSecurityCheck && rs.blocksForcePush && rs.blocksDeletion ? "ok" : "bad";
    ul.appendChild(check(note(rsState), "Bảo vệ nhánh main (production)", rs.ok
      ? [rs.mainProtected ? "bắt buộc PR" : "KHÔNG bắt buộc PR", rs.requiresSecurityCheck ? "bắt buộc security-check" : "không bắt buộc security-check", rs.blocksForcePush ? "chặn force-push" : "cho force-push", rs.blocksDeletion ? "chặn xoá" : "cho xoá"].join(" · ")
      : rs.reason));

    var ss = s.secretScanning || {};
    ul.appendChild(check(note(!ss.ok ? "warn" : ss.open ? "bad" : "ok"), "Cảnh báo lộ secret (GitHub)", ss.ok ? (ss.open ? ss.open + " cảnh báo đang mở: xử lý ngay" : "Không có cảnh báo") : ss.reason));

    var db = s.dependabot || {};
    var dbDetail = db.ok ? (db.open ? db.open + " cảnh báo: " + Object.keys(db.bySeverity).map(function (k) { return k + " " + db.bySeverity[k]; }).join(", ") : "Không có cảnh báo (website không dùng thư viện npm)") : db.reason;
    ul.appendChild(check(note(!db.ok ? "warn" : db.open ? "warn" : "ok"), "Cảnh báo Dependabot", dbDetail));

    var rp = s.repo || {};
    if (rp.ok) {
      var on = function (v) { return v === "enabled" ? "bật" : v === "disabled" ? "TẮT" : "chưa rõ"; };
      ul.appendChild(check(note(rp.secretScanning === "enabled" && rp.pushProtection === "enabled" ? "ok" : "warn"), "Quét secret khi push",
        "Secret scanning: " + on(rp.secretScanning) + " · Push protection: " + on(rp.pushProtection) + " · Repo: " + (rp.visibility === "public" ? "công khai" : rp.visibility)));
    }

    var hd = s.headers || {};
    if (hd.ok) {
      var missing = hd.present.filter(function (h) { return !h.ok; }).map(function (h) { return h.label; });
      ul.appendChild(check(note(missing.length ? "bad" : "ok"), "Security headers trên trang chủ", missing.length ? "Thiếu: " + missing.join(", ") : "Đủ 5 header (HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy)"));
      ul.appendChild(check(note(hd.csp === "enforce" ? "ok" : hd.csp === "report-only" ? "warn" : "bad"), "Content-Security-Policy",
        hd.csp === "enforce" ? "Đang bật chính thức" : hd.csp === "report-only" ? "Đang ở chế độ thử (Report-Only), chưa chặn thật" : "Chưa có CSP"));
    } else ul.appendChild(check(note("warn"), "Security headers", hd.reason));

    var pill = $("sec-pill"); pill.className = "adm-pill is-" + worst; pill.textContent = worst === "ok" ? "Tốt" : worst === "warn" ? "Cần xem" : "Có vấn đề";
  }

  /* ---------- Lượt truy cập ---------- */
  var nf = new Intl.NumberFormat("vi-VN");
  var COUNTRY = { VN: "Việt Nam", US: "Mỹ", SG: "Singapore", KR: "Hàn Quốc", JP: "Nhật Bản", CN: "Trung Quốc", TW: "Đài Loan", TH: "Thái Lan", KH: "Campuchia", AU: "Úc", DE: "Đức", FR: "Pháp", GB: "Anh" };
  var DEVICE = { mobile: "Điện thoại", desktop: "Máy tính", tablet: "Máy tính bảng" };

  function listCard(title, rows, nameFn) {
    var c = el("div", "adm-card"); var h = el("div", "adm-card__head"); h.appendChild(el("h3", null, title)); c.appendChild(h);
    var ul = el("ul", "adm-list");
    if (!rows.length) ul.appendChild(el("li", "adm-muted", "Chưa có dữ liệu"));
    rows.forEach(function (r) { var li = el("li"); li.appendChild(el("span", null, nameFn ? nameFn(r.name) : r.name)); li.appendChild(el("span", null, nf.format(r.pageviews))); ul.appendChild(li); });
    c.appendChild(ul); return c;
  }

  function renderTraffic(a) {
    var tiles = $("traffic-tiles"), lists = $("traffic-lists"), chart = $("traffic-chart");
    tiles.textContent = ""; lists.textContent = ""; chart.textContent = "";
    var pill = $("traffic-pill");
    if (!a.ok) {
      pill.className = "adm-pill is-warn"; pill.textContent = "Chưa kết nối";
      $("traffic-note").textContent = a.reason || "";
      return;
    }
    pill.className = "adm-pill is-ok"; pill.textContent = a.days + " ngày qua";
    $("traffic-note").textContent = "Nguồn: Vercel Web Analytics (không dùng cookie). Gói miễn phí giữ dữ liệu 1 tháng, chưa đếm được lượt bấm Gọi/Zalo.";
    var top = a.pages[0];
    tiles.appendChild(tile("Lượt xem trang", nf.format(a.pageviews), "trong " + a.days + " ngày", null));
    tiles.appendChild(tile("Khách", nf.format(a.visitors), a.visitors ? (a.pageviews / a.visitors).toFixed(1).replace(".", ",") + " trang mỗi khách" : "", null));
    var mobile = a.devices.filter(function (d) { return d.name === "mobile"; })[0];
    var devTotal = a.devices.reduce(function (s, d) { return s + d.pageviews; }, 0);
    tiles.appendChild(tile("Xem bằng điện thoại", devTotal ? Math.round((mobile ? mobile.pageviews : 0) / devTotal * 100) + "%" : "–", "tỉ lệ lượt xem", null));
    tiles.appendChild(tile("Trang xem nhiều nhất", top ? nf.format(top.pageviews) : "–", top ? top.name : "", null));

    var max = a.daily.reduce(function (m, d) { return Math.max(m, d.pageviews); }, 0);
    a.daily.forEach(function (d) {
      var b = el("span", d.pageviews ? "" : "is-zero");
      b.style.height = max ? Math.max(2, Math.round(d.pageviews / max * 100)) + "%" : "2px";
      b.title = new Date(d.day + "T00:00:00").toLocaleDateString("vi-VN") + ": " + nf.format(d.pageviews) + " lượt xem, " + nf.format(d.visitors) + " khách";
      chart.appendChild(b);
    });
    chart.setAttribute("aria-label", "Lượt xem theo ngày, cao nhất " + nf.format(max) + " lượt một ngày");
    var dfmt = function (x) { return x ? new Date(x + "T00:00:00").toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : ""; };
    $("chart-from").textContent = dfmt(a.daily[0] && a.daily[0].day); $("chart-to").textContent = dfmt(a.daily.length && a.daily[a.daily.length - 1].day);

    lists.appendChild(listCard("Trang được xem nhiều", a.pages));
    lists.appendChild(listCard("Khách đến từ", a.referrers, function (n) { return n === "(không rõ)" || n === "" ? "Gõ trực tiếp / không rõ" : n; }));
    lists.appendChild(listCard("Quốc gia", a.countries, function (n) { return COUNTRY[n] || n; }));
    lists.appendChild(listCard("Thiết bị", a.devices, function (n) { return DEVICE[n] || n; }));
  }

  /* ---------- Tốc độ ---------- */
  function scoreCell(v) {
    var td = el("td");
    if (v == null) { td.textContent = "–"; return td; }
    td.appendChild(el("span", "adm-score " + (v >= 90 ? "is-ok" : v >= 50 ? "is-warn" : "is-bad"), String(v)));
    return td;
  }

  function renderSpeed(sp) {
    var body = $("speed-rows"); body.textContent = "";
    var worst = "ok", fails = [];
    sp.results.forEach(function (r) {
      var tr = el("tr"); var th = el("th", null, r.label + " · " + (r.strategy === "mobile" ? "điện thoại" : "máy tính")); th.scope = "row"; tr.appendChild(th);
      if (!r.ok) { var td = el("td", "adm-muted", r.reason); td.colSpan = 6; tr.appendChild(td); fails.push(r.reason); worst = "warn"; body.appendChild(tr); return; }
      ["performance", "accessibility", "bestPractices", "seo"].forEach(function (k) {
        tr.appendChild(scoreCell(r.scores[k]));
        if (r.scores[k] != null && r.scores[k] < 90 && worst === "ok") worst = "warn";
        if (r.scores[k] != null && r.scores[k] < 50) worst = "bad";
      });
      var lcp = r.field && r.field.lcpMs != null ? r.field.lcpMs : r.lab.lcpMs, cls = r.field && r.field.cls != null ? r.field.cls : r.lab.cls;
      tr.appendChild(el("td", null, lcp != null ? (lcp / 1000).toFixed(1).replace(".", ",") + " s" : "–"));
      tr.appendChild(el("td", null, cls != null ? cls.toFixed(2).replace(".", ",") : "–"));
      body.appendChild(tr);
    });
    var okOne = sp.results.filter(function (r) { return r.ok; })[0];
    $("speed-note").textContent = okOne ? "Đo lúc " + fmtTime(okOne.at) + ", kết quả giữ 6 giờ. Mục tiêu: mỗi điểm từ 90 trở lên, LCP dưới 2,5 s, CLS dưới 0,1." : (fails[0] || "Chưa đo được.");
    var pill = $("speed-pill"); pill.className = "adm-pill is-" + (okOne ? worst : "warn"); pill.textContent = !okOne ? "Chưa đo được" : worst === "ok" ? "Tốt" : worst === "warn" ? "Cần cải thiện" : "Chậm";
  }

  /* ---------- SEO ---------- */
  var VERDICT = { PASS: ["ok", "Đã lập chỉ mục"], NEUTRAL: ["warn", "Chưa lập chỉ mục"], PARTIAL: ["warn", "Lập chỉ mục một phần"], FAIL: ["bad", "Lỗi lập chỉ mục"], VERDICT_UNSPECIFIED: ["warn", "Google chưa biết trang này"] };
  function pct(x) { return (x * 100).toFixed(1).replace(".", ",") + "%"; }
  function delta(now, before, lowerIsBetter) {
    if (!before) return "";
    var d = (now - before) / before * 100; if (!isFinite(d)) return "";
    var up = d >= 0; var good = lowerIsBetter ? !up : up;
    return (up ? "▲ " : "▼ ") + Math.abs(d).toFixed(0) + "% so với 28 ngày trước" + (Math.abs(d) >= 1 ? (good ? " (tốt)" : " (giảm)") : "");
  }

  function seoList(title, rows, isQuery) {
    var c = el("div", "adm-card"); var h = el("div", "adm-card__head"); h.appendChild(el("h3", null, title)); c.appendChild(h);
    var ul = el("ul", "adm-list");
    if (!rows.length) ul.appendChild(el("li", "adm-muted", "Chưa có dữ liệu"));
    rows.forEach(function (r) {
      var li = el("li", "adm-list__stack"); li.appendChild(el("span", null, r.key));
      li.appendChild(el("span", "adm-muted", nf.format(r.clicks) + " lượt bấm · " + nf.format(r.impressions) + " hiển thị · vị trí " + (r.position || 0).toFixed(1).replace(".", ",")));
      ul.appendChild(li);
    });
    c.appendChild(ul); return c;
  }

  function renderSeo(d) {
    var g = d.gsc || {}, o = d.onpage || {};
    var tiles = $("seo-tiles"), lists = $("seo-lists"); tiles.textContent = ""; lists.textContent = "";
    var pill = $("seo-pill"), state = "ok";
    if (!g.ok) {
      state = "warn"; $("seo-note").textContent = "Search Console: " + (g.reason || "chưa kết nối.");
      $("seo-chart-card").hidden = true;
    } else {
      $("seo-note").textContent = "Nguồn: Google Search Console, " + g.from.split("-").reverse().join("/") + " đến " + g.to.split("-").reverse().join("/") + " (Google cập nhật chậm khoảng 2 ngày).";
      var T = g.totals, P = g.previous;
      tiles.appendChild(tile("Lượt bấm từ Google", nf.format(T.clicks), delta(T.clicks, P.clicks), null));
      tiles.appendChild(tile("Lượt hiển thị", nf.format(T.impressions), delta(T.impressions, P.impressions), null));
      tiles.appendChild(tile("Tỉ lệ bấm (CTR)", T.impressions ? pct(T.ctr) : "–", "lượt bấm / lượt hiển thị", null));
      tiles.appendChild(tile("Vị trí trung bình", T.position ? T.position.toFixed(1).replace(".", ",") : "–", T.position && P.position ? delta(T.position, P.position, true) : "càng nhỏ càng tốt", null));

      $("seo-chart-card").hidden = false;
      var chart = $("seo-chart"); chart.textContent = "";
      var max = g.daily.reduce(function (m, x) { return Math.max(m, x.clicks); }, 0);
      g.daily.forEach(function (x) {
        var b = el("span", x.clicks ? "" : "is-zero"); b.style.height = max ? Math.max(2, Math.round(x.clicks / max * 100)) + "%" : "2px";
        b.title = x.day.split("-").reverse().join("/") + ": " + nf.format(x.clicks) + " lượt bấm, " + nf.format(x.impressions) + " lượt hiển thị";
        chart.appendChild(b);
      });
      chart.setAttribute("aria-label", "Lượt bấm từ Google theo ngày, cao nhất " + nf.format(max));
      $("seo-from").textContent = g.daily.length ? g.daily[0].day.split("-").reverse().slice(0, 2).join("-") : "";
      $("seo-to").textContent = g.daily.length ? g.daily[g.daily.length - 1].day.split("-").reverse().slice(0, 2).join("-") : "";

      lists.appendChild(seoList("Từ khoá khách tìm", g.queries, true));
      lists.appendChild(seoList("Trang hiện trên Google", g.pages));

      var c = el("div", "adm-card"); var h = el("div", "adm-card__head"); h.appendChild(el("h3", null, "Sitemap và lập chỉ mục")); c.appendChild(h);
      var ul = el("ul", "adm-checks");
      if (!g.sitemaps.length) { ul.appendChild(check(state = "warn", "Chưa nộp sitemap", "Vào Search Console > Sitemaps, nhập sitemap.xml rồi bấm Gửi.")); }
      g.sitemaps.forEach(function (s) {
        var st = s.errors ? "bad" : s.warnings || s.pending ? "warn" : "ok"; if (st !== "ok") state = st === "bad" ? "bad" : state === "bad" ? "bad" : "warn";
        ul.appendChild(check(st, s.path, nf.format(s.submitted) + " URL đã gửi · Google đọc " + (s.lastDownloaded ? ago(s.lastDownloaded) : "chưa đọc") + (s.errors ? " · " + s.errors + " lỗi" : "") + (s.warnings ? " · " + s.warnings + " cảnh báo" : "")));
      });
      g.inspections.forEach(function (x) {
        if (x.error) { ul.appendChild(check("warn", x.path, x.error)); return; }
        var v = VERDICT[x.verdict] || ["warn", x.verdict];
        ul.appendChild(check(v[0], x.path + ": " + v[1], (x.coverage || "") + (x.lastCrawl ? " · Google ghé " + ago(x.lastCrawl) : "")));
      });
      c.appendChild(ul); lists.appendChild(c);
    }

    var op = $("onpage-list"); op.textContent = "";
    if (!o.ok) { $("onpage-note").textContent = o.reason || ""; }
    else {
      $("onpage-note").textContent = "Đã kiểm tra " + o.checked + "/" + o.sitemapUrls + " trang trong sitemap (title ≤ 60, description ≤ 160, canonical, h1, JSON-LD), lúc " + fmtTime(o.checkedAt) + ".";
      if (!o.pages.length) op.appendChild(check("ok", "Không phát hiện lỗi", ""));
      o.pages.forEach(function (p) {
        var hard = p.issues.some(function (i) { return /thiếu|lỗi|trả mã|không tải/.test(i); });
        if (hard) state = "bad"; else if (state === "ok") state = "warn";
        op.appendChild(check(hard ? "bad" : "warn", p.path, p.issues.join(" · ")));
      });
    }
    pill.className = "adm-pill is-" + state; pill.textContent = state === "ok" ? "Tốt" : state === "warn" ? "Cần xem" : "Có vấn đề";
  }

  /* ---------- Tải dữ liệu ---------- */
  async function load() {
    $("refresh").disabled = true;
    try {
      var h = await api("/api/admin/health");
      if (h.status === 401) return showLogin("");
      if (h.status === 503) return showLogin(h.body.message || "Admin chưa được cấu hình trên Vercel.");
      if (h.status !== 200) throw new Error(String(h.status));
      $("login").hidden = true; $("loading").hidden = true; $("dash").hidden = false; $("top-actions").hidden = false;
      renderHealth(h.body);
      var s = await api("/api/admin/security");
      if (s.status === 200) renderSecurity(s.body);
      var a = await api("/api/admin/analytics");
      if (a.status === 200) renderTraffic(a.body);
      api("/api/admin/seo").then(function (r) { if (r.status === 200) renderSeo(r.body); else $("seo-note").textContent = "Không tải được (mã " + r.status + ")."; });
      loadSpeed();
      var notes = [];
      if (h.body.uptime && !h.body.uptime.ok && /GITHUB_TOKEN/.test(h.body.uptime.reason || "")) notes.push("Chưa kết nối GitHub: thêm GITHUB_TOKEN (chỉ đọc) trên Vercel để xem uptime, deploy và bảo mật.");
      $("notice").hidden = !notes.length; $("notice").textContent = notes.join(" ");
      $("updated").textContent = "Cập nhật " + fmtTime(new Date().toISOString());
    } catch (_) {
      $("loading").hidden = false; $("loading").textContent = "Không tải được dữ liệu. Bấm Làm mới để thử lại.";
    } finally { $("refresh").disabled = false; }
  }

  var speedLoading = false;
  async function loadSpeed() {
    if (speedLoading) return; speedLoading = true;
    try { var sp = await api("/api/admin/speed"); if (sp.status === 200) renderSpeed(sp.body); else $("speed-note").textContent = "Không đo được (mã " + sp.status + ")."; }
    catch (_) { $("speed-note").textContent = "Không đo được, bấm Làm mới để thử lại."; }
    speedLoading = false;
  }

  load();
})();
