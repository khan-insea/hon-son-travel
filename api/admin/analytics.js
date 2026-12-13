/* GET /api/admin/analytics : lượt truy cập 28 ngày gần nhất từ Vercel Web Analytics API (cần đăng nhập).
   Biến môi trường: VERCEL_TOKEN (token của team, đặt Sensitive), tuỳ chọn VERCEL_PROJECT (mặc định hon-son-travel),
   VERCEL_TEAM_SLUG (mặc định khan-inseas-projects). Gói Hobby: dữ liệu 1 tháng, không có sự kiện tuỳ chỉnh. */
"use strict";
const { send, guard, timedFetch, cached } = require("./_lib");

const PROJECT = process.env.VERCEL_PROJECT || "hon-son-travel";
const TEAM = process.env.VERCEL_TEAM_SLUG || "khan-inseas-projects";
const DAYS = 28;

async function query(by, limit) {
  const until = new Date(), since = new Date(until.getTime() - DAYS * 864e5);
  const qs = new URLSearchParams({ projectId: PROJECT, slug: TEAM, by, since: since.toISOString(), until: until.toISOString() });
  if (limit) qs.set("limit", String(limit));
  const { r } = await timedFetch(`https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${qs}`, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}`, Accept: "application/json" }
  }, 10000);
  if (!r.ok) {
    const reason = r.status === 401 || r.status === 403 ? "Vercel từ chối token (sai, hết hạn hoặc không thuộc team)."
      : r.status === 404 ? "Chưa bật Web Analytics cho project trên Vercel."
      : r.status === 402 ? "Gói Vercel hiện tại không cho truy vấn dữ liệu này."
      : `Vercel trả ${r.status}.`;
    throw Object.assign(new Error(reason), { safe: true });
  }
  return (await r.json()).data || [];
}

const pick = (rows, key) => rows.map(x => ({ name: x[key] || "(không rõ)", pageviews: x.pageviews || 0, visitors: x.visitors || 0 }));

async function all() {
  if (!process.env.VERCEL_TOKEN) return { ok: false, reason: "Chưa đặt VERCEL_TOKEN trên Vercel." };
  try {
    const [daily, total, pages, refs, countries, devices] = await Promise.all([
      query("day"), query("year"), query("requestPath", 10), query("referrerHostname", 8), query("country", 8), query("deviceType", 5)
    ]);
    const sum = k => total.reduce((s, x) => s + (x[k] || 0), 0);
    return {
      ok: true, days: DAYS, checkedAt: new Date().toISOString(),
      pageviews: sum("pageviews"), visitors: sum("visitors"),
      daily: daily.map(x => ({ day: String(x.timestamp).slice(0, 10), pageviews: x.pageviews || 0, visitors: x.visitors || 0 })),
      pages: pick(pages, "requestPath"), referrers: pick(refs, "referrerHostname"),
      countries: pick(countries, "country"), devices: pick(devices, "deviceType")
    };
  } catch (e) { return { ok: false, reason: e.safe ? e.message : "Không gọi được Vercel." }; }
}

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  send(res, 200, await cached("analytics", 10 * 60e3, all));
};
