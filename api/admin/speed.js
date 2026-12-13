/* GET /api/admin/speed : điểm Lighthouse từ Google PageSpeed Insights API (cần đăng nhập).
   Biến môi trường: PSI_API_KEY (khoá Google Cloud, chỉ cho phép PageSpeed Insights API). Không có khoá thì Google
   thường từ chối vì hạn mức dùng chung đã hết. Mỗi lần đo mất 15 đến 40 giây nên kết quả được giữ 6 giờ. */
"use strict";
const { send, guard, timedFetch, cached, SITE_URL } = require("./_lib");

const TARGETS = [
  { label: "Trang chủ", path: "/", strategy: "mobile" },
  { label: "Trang chủ", path: "/", strategy: "desktop" },
  { label: "Trang địa điểm", path: "/dia-diem/fly-up-resort/", strategy: "mobile" }
];

async function run(t) {
  const qs = new URLSearchParams({ url: SITE_URL + t.path, strategy: t.strategy, locale: "vi" });
  for (const c of ["performance", "accessibility", "best-practices", "seo"]) qs.append("category", c);
  if (process.env.PSI_API_KEY) qs.set("key", process.env.PSI_API_KEY);
  try {
    const { r } = await timedFetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs}`, {}, 55000);
    if (!r.ok) {
      return { ...t, ok: false, reason: r.status === 429 ? "Google báo hết hạn mức: cần PSI_API_KEY." : r.status === 400 || r.status === 403 ? "Google từ chối khoá PSI_API_KEY." : `Google trả ${r.status}.` };
    }
    const d = await r.json(), lh = d.lighthouseResult || {}, cat = lh.categories || {}, au = lh.audits || {};
    const score = k => cat[k] && cat[k].score != null ? Math.round(cat[k].score * 100) : null;
    const num = k => au[k] && au[k].numericValue != null ? au[k].numericValue : null;
    const field = (d.loadingExperience || {}).metrics || null;
    const fp = k => field && field[k] ? field[k].percentile : null;
    return {
      ...t, ok: true, at: lh.fetchTime || new Date().toISOString(),
      scores: { performance: score("performance"), accessibility: score("accessibility"), bestPractices: score("best-practices"), seo: score("seo") },
      lab: { lcpMs: num("largest-contentful-paint"), cls: num("cumulative-layout-shift"), tbtMs: num("total-blocking-time"), fcpMs: num("first-contentful-paint") },
      field: field ? { lcpMs: fp("LARGEST_CONTENTFUL_PAINT_MS"), inpMs: fp("INTERACTION_TO_NEXT_PAINT"), cls: fp("CUMULATIVE_LAYOUT_SHIFT_SCORE") != null ? fp("CUMULATIVE_LAYOUT_SHIFT_SCORE") / 100 : null } : null
    };
  } catch (_) { return { ...t, ok: false, reason: "Đo quá lâu hoặc không gọi được Google." }; }
}

async function all() {
  const results = await Promise.all(TARGETS.map(run));
  return { checkedAt: new Date().toISOString(), hasKey: !!process.env.PSI_API_KEY, results };
}

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  send(res, 200, await cached("speed", 6 * 3600e3, all));
};
