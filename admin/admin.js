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
    var l = el("p", "adm-tile__label"); var dot = el("span", "adm-dot " + (state ? "is-" + state : "")); dot.setAttribute("aria-hidden", "true");
    l.appendChild(dot); l.appendChild(document.createTextNode(label));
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
      var notes = [];
      if (h.body.uptime && !h.body.uptime.ok && /GITHUB_TOKEN/.test(h.body.uptime.reason || "")) notes.push("Chưa kết nối GitHub: thêm GITHUB_TOKEN (chỉ đọc) trên Vercel để xem uptime, deploy và bảo mật.");
      $("notice").hidden = !notes.length; $("notice").textContent = notes.join(" ");
      $("updated").textContent = "Cập nhật " + fmtTime(new Date().toISOString());
    } catch (_) {
      $("loading").hidden = false; $("loading").textContent = "Không tải được dữ liệu. Bấm Làm mới để thử lại.";
    } finally { $("refresh").disabled = false; }
  }

  load();
})();
