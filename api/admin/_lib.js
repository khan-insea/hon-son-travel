/* Thư viện dùng chung cho API quản trị (Vercel Functions, Node, chỉ thư viện chuẩn).
   File bắt đầu bằng "_" nên Vercel không biến nó thành endpoint.
   Biến môi trường (đặt trong Vercel > Settings > Environment Variables, không commit):
     ADMIN_PASSWORD_HASH   bản băm scrypt của mật khẩu quản trị (tạo bằng: node tools/hash_admin_password.js)
     ADMIN_SESSION_SECRET  chuỗi ngẫu nhiên ≥ 32 ký tự để ký cookie phiên
     GITHUB_TOKEN          fine-grained token CHỈ ĐỌC cho repo (Actions, Commit statuses, Contents, Dependabot alerts,
                           Secret scanning alerts, Administration, Metadata: read)
     VERCEL_TOKEN          token Vercel của team (analytics.js); PSI_API_KEY khoá Google PageSpeed (speed.js);
                           GSC_OAUTH_* hoặc GSC_CREDENTIALS cho Search Console (seo.js)
     GITHUB_REPO           (tuỳ chọn) mặc định khan-insea/hon-son-travel
     SITE_URL              (tuỳ chọn) mặc định https://hon-son-travel.vercel.app */
"use strict";
const crypto = require("crypto");

const COOKIE = "hs_admin";
const SESSION_DAYS = 7;
const SITE_URL = (process.env.SITE_URL || "https://hon-son-travel.vercel.app").replace(/\/+$/, "");
const REPO = process.env.GITHUB_REPO || "khan-insea/hon-son-travel";

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end(JSON.stringify(body));
}

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET || "";
  return s.length >= 32 ? s : null;
}

function sign(payload) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/* Cookie phiên: "<hết hạn (ms)>.<chữ ký HMAC>". Không chứa thông tin cá nhân. */
function makeSession() {
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  return `${exp}.${sign("v1." + exp)}`;
}

function readCookie(req, name) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

function isAuthed(req) {
  if (!secret()) return false;
  const v = readCookie(req, COOKIE);
  const m = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(v);
  if (!m || Number(m[1]) < Date.now()) return false;
  return safeEqual(m[2], sign("v1." + m[1]));
}

function sessionCookie(value, maxAgeSec) {
  return `${COOKIE}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSec}`;
}

/* Chặn gọi API từ trang của domain khác (chống CSRF; cookie đã SameSite=Strict). */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return req.method === "GET";
  try { return new URL(origin).host === req.headers.host; } catch (_) { return false; }
}

/* Bắt buộc đăng nhập. Trả về true nếu đã trả lỗi cho client. */
function guard(req, res) {
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); send(res, 405, { error: "method" }); return true; }
  if (!sameOrigin(req)) { send(res, 403, { error: "origin" }); return true; }
  if (!secret()) { send(res, 503, { error: "not_configured", message: "Chưa đặt ADMIN_SESSION_SECRET trên Vercel." }); return true; }
  if (!isAuthed(req)) { send(res, 401, { error: "unauthorized" }); return true; }
  return false;
}

/* fetch có giới hạn thời gian */
async function timedFetch(url, opts = {}, ms = 8000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  const t0 = Date.now();
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal, redirect: "manual" });
    return { r, ms: Date.now() - t0 };
  } finally { clearTimeout(t); }
}

/* Gọi GitHub REST API bằng token chỉ đọc. Không bao giờ trả token hay lỗi thô ra client. */
async function gh(path) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { ok: false, reason: "Chưa đặt GITHUB_TOKEN trên Vercel." };
  try {
    const { r } = await timedFetch(`https://api.github.com/repos/${REPO}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "hon-son-admin" }
    });
    if (r.status === 401) return { ok: false, reason: "GitHub từ chối token (sai hoặc hết hạn)." };
    if (r.status === 403 || r.status === 404) return { ok: false, reason: `GitHub trả ${r.status}: token thiếu quyền hoặc tính năng chưa bật.` };
    if (!r.ok) return { ok: false, reason: `GitHub trả ${r.status}.` };
    return { ok: true, data: await r.json() };
  } catch (_) { return { ok: false, reason: "Không gọi được GitHub." }; }
}

/* Bộ nhớ đệm ngắn trong một instance để không gọi API quá nhiều. */
const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await fn();
  cache.set(key, { value, until: Date.now() + ttlMs });
  return value;
}

module.exports = { COOKIE, SESSION_DAYS, SITE_URL, REPO, send, secret, safeEqual, makeSession, isAuthed, sessionCookie, sameOrigin, guard, timedFetch, gh, cached };
