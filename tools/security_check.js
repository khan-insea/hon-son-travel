#!/usr/bin/env node
/* Kiểm tra bảo mật và toàn vẹn dữ liệu cho Hòn Sơn Travel (chỉ dùng thư viện chuẩn của Node, không dùng mạng).
   Chạy: node tools/security_check.js            -> kiểm tra, thoát mã 1 nếu có lỗi
         node tools/security_check.js --update-skills-lock  -> ghi lại .claude/skills.lock.json sau khi đã duyệt skill
         thêm --prune                                     -> xoá khỏi khoá các skill đã gỡ khỏi repo
   Dùng trong GitHub Actions (.github/workflows/security.yml) và chạy tay trước khi mở PR. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..");
const MIN_LISTINGS = 171; // Không được giảm số địa điểm (CLAUDE.md). Thay đổi con số này phải được chủ dự án duyệt.
const errors = [], warns = [], oks = [];
const err = m => errors.push(m), warn = m => warns.push(m), ok = m => oks.push(m);
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

/* 1. Dữ liệu địa điểm */
const win = {};
new Function("window", read("assets/js/data.js") + "\n" + read("assets/js/directory.js"))(win);
const L = win.LISTINGS || [];
const ids = new Set(L.map(x => x.id));
if (L.length < MIN_LISTINGS) err(`Số địa điểm giảm: ${L.length} < ${MIN_LISTINGS}`);
else if (L.length !== MIN_LISTINGS) warn(`Số địa điểm là ${L.length} (mốc đã duyệt ${MIN_LISTINGS}); hãy chắc chủ dự án đã đồng ý.`);
if (ids.size !== L.length) err(`Có ${L.length - ids.size} id địa điểm bị trùng`);
if (!errors.length) ok(`Dữ liệu: ${L.length} địa điểm, ${ids.size} id không trùng`);

/* 2. Link trong dữ liệu chỉ được là http(s) */
const httpOk = u => { try { return /^https?:$/.test(new URL(String(u).trim()).protocol); } catch (_) { return false; } };
let nUrl = 0;
const checkUrl = (u, where) => { if (!u) return; nUrl++; if (!httpOk(u)) err(`Link không hợp lệ (${where}): ${String(u).slice(0, 60)}`); };
for (const x of L) {
  for (const k of ["website", "booking", "social", "maps", "img"]) checkUrl(x[k], `${x.id}.${k}`);
  String(x.agent || "").split("|").map(s => s.trim()).filter(Boolean).forEach(u => checkUrl(u, `${x.id}.agent`));
  if (x.phone && !/^[0-9+]+$/.test(x.phone)) err(`Số điện thoại lạ ở ${x.id}`);
}
(win.MEDIA_LINKS || []).forEach(m => checkUrl(m.url, `MEDIA_LINKS ${m.name}`));
const S = win.SITE || {};
for (const k of ["facebook", "tiktok", "youtube"]) if (S[k] && S[k] !== "#") checkUrl(S[k], `SITE.${k}`);
ok(`Link: đã kiểm tra ${nUrl} link trong dữ liệu`);

/* 3. Secret và file nhạy cảm trong các file được git theo dõi */
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT }).toString().split("\0").filter(Boolean);
const badName = /(^|\/)(\.env(\..*)?|.*\.pem|.*\.p12|.*\.key|id_rsa.*|.*credentials.*\.json|.*service-account.*\.json|.*\.xlsx|\.vercel\/.*)$/i;
tracked.filter(f => badName.test(f) && !f.endsWith(".env.example")).forEach(f => err(`File nhạy cảm bị commit: ${f}`));
const SECRET = [
  ["GitHub token", /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ["Vercel/API token gán trong mã", /\b(VERCEL_TOKEN|API_KEY|SECRET|PASSWORD)\s*[:=]\s*["'][A-Za-z0-9_\-]{16,}["']/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_\-]{35}\b/],
  ["Slack token", /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/],
  ["Stripe/OpenAI/Anthropic key", /\b(sk_live_[0-9A-Za-z]{20,}|sk-(proj-|ant-)?[A-Za-z0-9_\-]{32,})\b/],
  ["Khoá riêng (private key)", /-----BEGIN [A-Z ]*PRIVATE KEY-----/]
];
const PLACEHOLDER = /your|example|xxxx|placeholder|redacted|dummy|test/i;
let nScan = 0;
for (const f of tracked) {
  if (f.startsWith(".claude/skills/") || /\.(woff2|png|jpe?g|webp|gif|ico|pdf|zip)$/i.test(f)) continue; // tài liệu skill có chuỗi mẫu
  let t; try { t = read(f); } catch (_) { continue; }
  nScan++;
  for (const [name, re] of SECRET) { const m = t.match(re); if (m && !PLACEHOLDER.test(m[0])) err(`Nghi có ${name} trong ${f} (không in giá trị)`); }
}
ok(`Secret: đã quét ${nScan} file (trừ tài liệu skill)`);

/* 4. Security headers trong vercel.json */
const vj = JSON.parse(read("vercel.json"));
const H = {}; (vj.headers || []).filter(r => r.source === "/(.*)").forEach(r => r.headers.forEach(h => H[h.key.toLowerCase()] = h.value));
for (const k of ["strict-transport-security", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"]) if (!H[k]) warn(`vercel.json chưa có header ${k}`);
const csp = H["content-security-policy"] || H["content-security-policy-report-only"];
if (!csp) warn("vercel.json chưa có Content-Security-Policy");
else {
  if (/'unsafe-eval'/.test(csp)) err("CSP không được chứa 'unsafe-eval'");
  const scriptSrc = (csp.match(/script-src ([^;]*)/) || [])[1] || "";
  if (/(^|\s)(\*|https:|'unsafe-inline')(\s|$)/.test(scriptSrc)) err("CSP script-src quá rộng (*, https: hoặc 'unsafe-inline')");
  if (!/frame-ancestors/.test(csp) && !H["x-frame-options"]) err("Thiếu chống clickjacking (frame-ancestors / X-Frame-Options)");
  ok(H["content-security-policy"] ? "CSP: đang bật chính thức" : "CSP: đang ở chế độ Report-Only");
}

/* 5. Mã JS trang web không dùng eval / new Function / script ngoài */
for (const f of ["assets/js/app.js", "assets/js/data.js", "index.html", "admin/index.html", "admin/admin.js"]) {
  const t = read(f);
  if (/\beval\s*\(|new Function\s*\(/.test(t)) err(`${f} dùng eval/new Function`);
  if (/<script[^>]+src=["']https?:/i.test(t)) err(`${f} tải script từ domain ngoài (cần duyệt và SRI)`);
  if (/target="_blank"(?![^>]*rel="[^"]*noopener)/.test(t)) err(`${f} có link target="_blank" thiếu rel="noopener"`);
}
ok("Mã JS: không eval, không script ngoài, link mở tab mới có noopener");
if (/\.innerHTML\s*=/.test(read("admin/admin.js"))) err("admin/admin.js không được dùng innerHTML (dữ liệu từ API phải qua textContent)");

/* 5b. API quản trị: mọi endpoint phải kiểm tra đăng nhập, không trả token */
const apiDir = path.join(ROOT, "api", "admin");
if (fs.existsSync(apiDir)) {
  const eps = fs.readdirSync(apiDir).filter(f => f.endsWith(".js") && !f.startsWith("_"));
  for (const f of eps) {
    const t = fs.readFileSync(path.join(apiDir, f), "utf8");
    if (f !== "login.js" && !/if \(guard\(req, res\)\) return;/.test(t)) err(`api/admin/${f} không gọi guard() (thiếu kiểm tra đăng nhập)`);
  }
  ok(`API quản trị: ${eps.length} endpoint, đều kiểm tra đăng nhập`);
}

/* 6. Skills: khoá SHA-256 và hook */
const SK = path.join(ROOT, ".claude", "skills"), LOCK = path.join(ROOT, ".claude", "skills.lock.json");
const HOOK_ALLOW = ["design-taste-frontend"]; // hook đã được chủ dự án biết (xem báo cáo L4)
const hashDir = d => { const h = crypto.createHash("sha256"); const walk = p => fs.readdirSync(p, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach(e => { const q = path.join(p, e.name); if (e.isDirectory()) walk(q); else if (e.isFile()) { h.update(path.relative(d, q).split(path.sep).join("/") + "\0"); h.update(fs.readFileSync(q)); h.update("\0"); } }); walk(d); return h.digest("hex"); };
if (fs.existsSync(SK)) {
  const dirs = fs.readdirSync(SK, { withFileTypes: true }).filter(e => e.isDirectory() && fs.existsSync(path.join(SK, e.name, "SKILL.md"))).map(e => e.name).sort();
  const now = Object.fromEntries(dirs.map(d => [d, hashDir(path.join(SK, d))]));
  if (process.argv.includes("--update-skills-lock")) {
    const old = process.argv.includes("--prune") ? {} : fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, "utf8")).skills || {} : {};
    fs.writeFileSync(LOCK, JSON.stringify({ note: "SHA-256 của từng thư mục skill đã được duyệt. Chỉ cập nhật sau khi kiểm tra bằng skill-supply-chain-audit.", skills: { ...old, ...now } }, null, 1) + "\n");
    console.log(`Đã ghi khoá cho ${dirs.length} skill vào .claude/skills.lock.json`);
  }
  const lock = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, "utf8")).skills || {} : null;
  if (!lock) warn("Chưa có .claude/skills.lock.json");
  else {
    for (const d of dirs) { if (!lock[d]) err(`Skill mới chưa được duyệt: ${d} (kiểm tra rồi chạy --update-skills-lock)`); else if (lock[d] !== now[d]) err(`Skill đã bị thay đổi so với bản đã duyệt: ${d}`); }
    const missing = Object.keys(lock).filter(d => !now[d]); if (missing.length) warn(`${missing.length} skill trong khoá chưa có trên nhánh này: ${missing.join(", ")}`);
    ok(`Skills: ${dirs.length} skill khớp khoá SHA-256`);
  }
  for (const d of dirs) {
    const fm = (fs.readFileSync(path.join(SK, d, "SKILL.md"), "utf8").match(/^---\n([\s\S]*?)\n---/) || [])[1] || "";
    if (/^hooks:/m.test(fm) && !HOOK_ALLOW.includes(d)) err(`Skill ${d} khai báo hook tự chạy (chưa được duyệt)`);
  }
}
const cl = path.join(ROOT, ".claude");
for (const f of ["settings.json", "settings.local.json"]) { const p = path.join(cl, f); if (fs.existsSync(p) && /"hooks"\s*:/.test(fs.readFileSync(p, "utf8"))) err(`.claude/${f} có hook, cần duyệt`); }
if (fs.existsSync(path.join(ROOT, ".mcp.json"))) warn(".mcp.json có trong repo: kiểm tra MCP server bằng agent-config-audit");

/* 7. .vercelignore phải chặn tài liệu nội bộ */
const vi = read(".vercelignore");
for (const k of [".claude", "CLAUDE.md", "tools"]) if (!vi.split(/\r?\n/).includes(k)) err(`.vercelignore thiếu ${k}`);

console.log(oks.map(m => "OK    " + m).concat(warns.map(m => "CHÚ Ý " + m), errors.map(m => "LỖI   " + m)).join("\n"));
console.log(`\nKết quả: ${errors.length} lỗi, ${warns.length} chú ý.`);
process.exit(errors.length ? 1 : 0);
