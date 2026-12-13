/* GET /api/admin/seo : SEO từ Google Search Console + kiểm tra on-page nội bộ (cần đăng nhập).
   Hai cách kết nối Google (đều chỉ đọc, phạm vi webmasters.readonly, đặt Sensitive trên Vercel):
   1) Ưu tiên: OAuth bằng tài khoản Google của chủ dự án: GSC_OAUTH_CLIENT_ID, GSC_OAUTH_CLIENT_SECRET,
      GSC_OAUTH_REFRESH_TOKEN (dùng khi Search Console không cho thêm service account).
   2) Dự phòng: GSC_CREDENTIALS = toàn bộ file JSON service account, được thêm vào Search Console quyền "Restricted".
   Tuỳ chọn GSC_SITE_URL (mặc định "<SITE_URL>/", property dạng URL-prefix). */
"use strict";
const crypto = require("crypto");
const { send, guard, timedFetch, cached, SITE_URL } = require("./_lib");

const SITE = process.env.GSC_SITE_URL || SITE_URL + "/";
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const INSPECT = ["/", "/khu-vuc/", "/dia-diem/fly-up-resort/"];
const ONPAGE_SAMPLE_LISTINGS = 6;

class SafeError extends Error {}

/* ---------- OAuth bằng service account (JWT RS256, chỉ thư viện chuẩn) ---------- */
function creds() {
  try {
    const c = JSON.parse(process.env.GSC_CREDENTIALS || "");
    if (c.type !== "service_account" || !c.client_email || !c.private_key) return null;
    return c;
  } catch (_) { return null; }
}

function oauthEnv() {
  const id = process.env.GSC_OAUTH_CLIENT_ID, secret = process.env.GSC_OAUTH_CLIENT_SECRET, refresh = process.env.GSC_OAUTH_REFRESH_TOKEN;
  return id && secret && refresh ? { id, secret, refresh } : null;
}
const mode = () => oauthEnv() ? "oauth" : process.env.GSC_CREDENTIALS ? "service_account" : null;

let tokenCache = null, tokenPending = null;
function accessToken() {
  if (tokenCache && tokenCache.until > Date.now()) return Promise.resolve(tokenCache.token);
  if (!tokenPending) tokenPending = (mode() === "oauth" ? fetchOauthToken() : fetchToken()).finally(() => { tokenPending = null; });
  return tokenPending;
}

/* Service account: tự ký JWT RS256. */
async function fetchToken() {
  const c = creds();
  const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({ iss: c.client_email, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
  let sig;
  try { sig = crypto.sign("RSA-SHA256", Buffer.from(unsigned), c.private_key).toString("base64url"); }
  catch (_) { throw new SafeError("Khoá trong GSC_CREDENTIALS không hợp lệ."); }
  const { r } = await timedFetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + sig })
  });
  if (!r.ok) throw new SafeError("Google từ chối service account (khoá đã bị xoá hoặc sai).");
  const j = await r.json();
  tokenCache = { token: j.access_token, until: Date.now() + 50 * 60e3 };
  return j.access_token;
}

/* OAuth: đổi refresh token của chủ dự án lấy access token (không lưu gì thêm). */
async function fetchOauthToken() {
  const o = oauthEnv();
  const { r } = await timedFetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: o.id, client_secret: o.secret, refresh_token: o.refresh })
  });
  if (!r.ok) {
    let err = ""; try { err = (await r.json()).error || ""; } catch (_) {}
    if (err === "invalid_grant") throw new SafeError("Refresh token hết hạn hoặc bị thu hồi: cần cấp quyền lại và cập nhật GSC_OAUTH_REFRESH_TOKEN.");
    if (err === "invalid_client" || err === "unauthorized_client") throw new SafeError("GSC_OAUTH_CLIENT_ID hoặc GSC_OAUTH_CLIENT_SECRET không đúng.");
    throw new SafeError(`Google từ chối đổi token (${r.status}).`);
  }
  const j = await r.json();
  tokenCache = { token: j.access_token, until: Date.now() + Math.max(60, (j.expires_in || 3600) - 300) * 1000 };
  return j.access_token;
}

async function google(url, body) {
  const token = await accessToken();
  const { r } = await timedFetch(url, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  }, 15000);
  if (r.status === 401) { tokenCache = null; throw new SafeError("Google từ chối token, thử lại sau ít phút."); }
  if (r.status === 403) throw new SafeError(mode() === "oauth"
    ? "Tài khoản Google chưa có quyền với property " + SITE + " (hoặc chưa cấp quyền webmasters.readonly)."
    : "Service account chưa được thêm vào Search Console, hoặc website chưa được xác minh.");
  if (r.status === 404) throw new SafeError("Không thấy property " + SITE + " trong Search Console.");
  if (r.status === 429) throw new SafeError("Google báo vượt hạn mức, thử lại sau.");
  if (!r.ok) throw new SafeError(`Google trả ${r.status}.`);
  return r.json();
}

/* ---------- Search Console ---------- */
const ymd = d => d.toISOString().slice(0, 10);
const site = encodeURIComponent(SITE);

async function searchAnalytics() {
  const end = new Date(Date.now() - 2 * 864e5), start = new Date(end.getTime() - 27 * 864e5);
  const pEnd = new Date(start.getTime() - 864e5), pStart = new Date(pEnd.getTime() - 27 * 864e5);
  const q = (body) => google(`https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, body);
  const range = { startDate: ymd(start), endDate: ymd(end) };
  const [tot, prev, byDate, queries, pages] = await Promise.all([
    q(range), q({ startDate: ymd(pStart), endDate: ymd(pEnd) }),
    q({ ...range, dimensions: ["date"], rowLimit: 100 }),
    q({ ...range, dimensions: ["query"], rowLimit: 10 }),
    q({ ...range, dimensions: ["page"], rowLimit: 10 })
  ]);
  const t = r => { const x = (r.rows || [])[0] || {}; return { clicks: x.clicks || 0, impressions: x.impressions || 0, ctr: x.ctr || 0, position: x.position || null }; };
  const row = x => ({ key: x.keys[0], clicks: x.clicks, impressions: x.impressions, ctr: x.ctr, position: x.position });
  return {
    from: range.startDate, to: range.endDate,
    totals: t(tot), previous: t(prev),
    daily: (byDate.rows || []).map(x => ({ day: x.keys[0], clicks: x.clicks, impressions: x.impressions })),
    queries: (queries.rows || []).map(row),
    pages: (pages.rows || []).map(x => { let k = x.keys[0]; try { k = new URL(k).pathname; } catch (_) {} return { ...row(x), key: k }; })
  };
}

async function sitemaps() {
  const j = await google(`https://www.googleapis.com/webmasters/v3/sites/${site}/sitemaps`);
  return (j.sitemap || []).map(s => ({
    path: (() => { try { return new URL(s.path).pathname; } catch (_) { return String(s.path); } })(), lastSubmitted: s.lastSubmitted || null, lastDownloaded: s.lastDownloaded || null,
    pending: !!s.isPending, errors: Number(s.errors || 0), warnings: Number(s.warnings || 0),
    submitted: (s.contents || []).reduce((n, c) => n + Number(c.submitted || 0), 0)
  }));
}

async function inspections() {
  return Promise.all(INSPECT.map(async p => {
    try {
      const j = await google("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { inspectionUrl: SITE_URL + p, siteUrl: SITE, languageCode: "vi" });
      const s = (j.inspectionResult || {}).indexStatusResult || {};
      return { path: p, verdict: s.verdict || "VERDICT_UNSPECIFIED", coverage: s.coverageState || "", lastCrawl: s.lastCrawlTime || null };
    } catch (e) { return { path: p, error: e instanceof SafeError ? e.message : "Không kiểm tra được." }; }
  }));
}

async function gsc() {
  const m = mode();
  if (!m) return { ok: false, reason: "Chưa kết nối: đặt GSC_OAUTH_CLIENT_ID, GSC_OAUTH_CLIENT_SECRET, GSC_OAUTH_REFRESH_TOKEN (hoặc GSC_CREDENTIALS) trên Vercel rồi deploy lại." };
  if (m === "service_account" && !creds()) return { ok: false, reason: "GSC_CREDENTIALS không phải file JSON service account hợp lệ." };
  try {
    const [sa, sm, ins] = await Promise.all([searchAnalytics(), sitemaps(), inspections()]);
    return { ok: true, site: SITE, mode: m, ...sa, sitemaps: sm, inspections: ins };
  } catch (e) { return { ok: false, reason: e instanceof SafeError ? e.message : "Không gọi được Google Search Console." }; }
}

/* ---------- Kiểm tra on-page nội bộ (vài GET thường tới chính website, giữ 12 giờ) ---------- */
const attr = (html, re) => { const m = html.match(re); return m ? m[1].trim() : null; };
const decode = s => s == null ? s : s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function auditPage(path, html) {
  const issues = [];
  const title = decode(attr(html, /<title>([\s\S]*?)<\/title>/i));
  const desc = decode(attr(html, /<meta name="description" content="([^"]*)"/i));
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/i);
  const robots = attr(html, /<meta name="robots" content="([^"]*)"/i) || "";
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  if (!title) issues.push("thiếu title"); else if ([...title].length > 60) issues.push(`title dài ${[...title].length} ký tự (> 60)`);
  if (!desc) issues.push("thiếu meta description"); else if ([...desc].length > 160) issues.push(`description dài ${[...desc].length} ký tự (> 160)`);
  if (!canonical) issues.push("thiếu canonical");
  if (h1 > 1) issues.push(`${h1} thẻ h1`);
  if (h1 === 0) issues.push("h1 chỉ có sau khi chạy JS");
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch (_) { issues.push("JSON-LD lỗi cú pháp"); }
  }
  return { path, noindex: /noindex/i.test(robots), issues };
}

async function onpage() {
  try {
    const { r } = await timedFetch(SITE_URL + "/sitemap.xml", { headers: { "User-Agent": "hon-son-admin-seo" } });
    if (!r.ok) return { ok: false, reason: `sitemap.xml trả ${r.status}.` };
    const xml = await r.text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => { try { return new URL(m[1].trim()).pathname; } catch (_) { return null; } }).filter(Boolean);
    const listings = urls.filter(u => u.startsWith("/dia-diem/"));
    const sample = urls.filter(u => !u.startsWith("/dia-diem/")).concat(listings.filter((_, i) => i % Math.max(1, Math.floor(listings.length / ONPAGE_SAMPLE_LISTINGS)) === 0).slice(0, ONPAGE_SAMPLE_LISTINGS));
    const results = [];
    for (let i = 0; i < sample.length; i += 4) { // tối đa 4 request cùng lúc
      results.push(...await Promise.all(sample.slice(i, i + 4).map(async p => {
        try {
          const { r: pr } = await timedFetch(SITE_URL + p, { headers: { "User-Agent": "hon-son-admin-seo" } });
          if (!pr.ok) return { path: p, noindex: false, issues: [`trả mã ${pr.status}`] };
          return auditPage(p, await pr.text());
        } catch (_) { return { path: p, noindex: false, issues: ["không tải được"] }; }
      })));
    }
    return { ok: true, checkedAt: new Date().toISOString(), sitemapUrls: urls.length, checked: results.length, pages: results.filter(x => x.issues.length) };
  } catch (_) { return { ok: false, reason: "Không đọc được sitemap.xml." }; }
}

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  const [g, o] = await Promise.all([cached("gsc", 30 * 60e3, gsc), cached("onpage", 12 * 3600e3, onpage)]);
  send(res, 200, { gsc: g, onpage: o });
};

module.exports._auditPage = auditPage; // dùng cho kiểm thử cục bộ
