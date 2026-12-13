/* POST /api/admin/login  {password}  -> đặt cookie phiên nếu đúng mật khẩu.
   DELETE /api/admin/login            -> đăng xuất (xoá cookie). */
"use strict";
const crypto = require("crypto");
const { send, secret, safeEqual, makeSession, sessionCookie, sameOrigin, SESSION_DAYS } = require("./_lib");

const MAX_FAILS = 5, WINDOW_MS = 15 * 60e3;
const fails = new Map(); // ip -> {n, since}; chỉ trong một instance, kết hợp độ trễ và scrypt để làm chậm dò mật khẩu

function clientIp(req) {
  return String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
}

function locked(ip) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.since > WINDOW_MS) { fails.delete(ip); return false; }
  return f.n >= MAX_FAILS;
}

function recordFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.since > WINDOW_MS) fails.set(ip, { n: 1, since: Date.now() });
  else f.n++;
  if (fails.size > 5000) fails.clear();
}

/* ADMIN_PASSWORD_HASH dạng scrypt$N$r$p$salt$hash (base64url), tạo bằng tools/hash_admin_password.js */
function verifyPassword(pw, stored) {
  const p = String(stored || "").split("$");
  if (p.length !== 6 || p[0] !== "scrypt") return Promise.resolve(false);
  const [N, r, q] = p.slice(1, 4).map(Number);
  if (!(N >= 16384 && N <= 1048576 && r >= 8 && r <= 32 && q >= 1 && q <= 4)) return Promise.resolve(false);
  const salt = Buffer.from(p[4], "base64url"), want = Buffer.from(p[5], "base64url");
  return new Promise(resolve => {
    crypto.scrypt(String(pw), salt, want.length, { N, r, p: q, maxmem: 256 * N * r }, (e, got) => {
      resolve(!e && got.length === want.length && crypto.timingSafeEqual(got, want));
    });
  });
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise(resolve => {
    let s = "";
    req.on("data", c => { s += c; if (s.length > 2048) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(s)); } catch (_) { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  if (!sameOrigin(req) || !req.headers.origin) return send(res, 403, { error: "origin" });

  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", sessionCookie("", 0));
    return send(res, 200, { ok: true });
  }
  if (req.method !== "POST") { res.setHeader("Allow", "POST, DELETE"); return send(res, 405, { error: "method" }); }
  if (!/^application\/json/i.test(req.headers["content-type"] || "")) return send(res, 415, { error: "content_type" });
  if (!secret() || !process.env.ADMIN_PASSWORD_HASH) {
    return send(res, 503, { error: "not_configured", message: "Chưa đặt ADMIN_PASSWORD_HASH và ADMIN_SESSION_SECRET trên Vercel." });
  }

  const ip = clientIp(req);
  if (locked(ip)) return send(res, 429, { error: "locked", message: "Sai quá nhiều lần. Thử lại sau 15 phút." });

  const body = await readBody(req);
  const pw = typeof body.password === "string" ? body.password : "";
  const good = pw.length >= 1 && pw.length <= 200 && await verifyPassword(pw, process.env.ADMIN_PASSWORD_HASH);
  if (!good) {
    recordFail(ip);
    await sleep(600);
    return send(res, 401, { error: "wrong_password", message: "Mật khẩu không đúng." });
  }
  fails.delete(ip);
  res.setHeader("Set-Cookie", sessionCookie(makeSession(), SESSION_DAYS * 86400));
  return send(res, 200, { ok: true });
};

module.exports._verifyPassword = verifyPassword; // dùng cho kiểm thử cục bộ
