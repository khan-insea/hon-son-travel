/* GET /api/admin/health : tình trạng hoạt động (cần đăng nhập).
   - Kiểm tra trực tiếp: trang chủ, sitemap, số địa điểm trong directory.js đang chạy.
   - Uptime: lịch sử workflow "uptime" của GitHub Actions (chạy mỗi 15 phút).
   - Deploy: trạng thái Vercel ghi lên commit mới nhất của main (= bản production). */
"use strict";
const vm = require("vm");
const { send, guard, timedFetch, gh, cached, SITE_URL } = require("./_lib");

const EXPECTED_LISTINGS = 171;

async function probe(path) {
  try {
    const { r, ms } = await timedFetch(SITE_URL + path, { headers: { "User-Agent": "hon-son-admin-health" } });
    const text = r.ok ? await r.text() : "";
    return { path, status: r.status, ok: r.ok, ms, text };
  } catch (_) { return { path, status: 0, ok: false, ms: null, text: "" }; }
}

function countListings(src) {
  try {
    const box = { window: {} };
    vm.runInNewContext(src, box, { timeout: 1000 });
    const L = box.window.LISTINGS || [];
    return { total: L.length, unique: new Set(L.map(x => x.id)).size };
  } catch (_) { return null; }
}

async function live() {
  const [home, sitemap, dir] = await Promise.all([probe("/"), probe("/sitemap.xml"), probe("/assets/js/directory.js")]);
  const listings = dir.ok ? countListings(dir.text) : null;
  return {
    checkedAt: new Date().toISOString(),
    home: { status: home.status, ok: home.ok && /Hòn Sơn/.test(home.text), ms: home.ms },
    sitemap: { status: sitemap.status, ok: sitemap.ok, urls: (sitemap.text.match(/<loc>/g) || []).length },
    listings: listings ? { ...listings, expected: EXPECTED_LISTINGS, ok: listings.total === EXPECTED_LISTINGS && listings.unique === listings.total } : { ok: false }
  };
}

async function uptime() {
  const wf = "/actions/workflows/uptime.yml/runs";
  const since = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const count = async (status, days) => {
    const r = await gh(`${wf}?status=${status}&created=%3E%3D${since(days)}&per_page=1`);
    return r.ok ? r.data.total_count : null;
  };
  const recent = await gh(`${wf}?per_page=48`);
  if (!recent.ok) return { ok: false, reason: recent.reason };
  const [s7, f7, s30, f30] = await Promise.all([count("success", 7), count("failure", 7), count("success", 30), count("failure", 30)]);
  const pct = (s, f) => (s == null || f == null || s + f === 0) ? null : Math.round((s / (s + f)) * 10000) / 100;
  const runs = recent.data.workflow_runs
    .filter(x => x.status === "completed")
    .map(x => ({ at: x.run_started_at || x.created_at, ok: x.conclusion === "success", conclusion: x.conclusion }));
  return {
    ok: true,
    last: runs[0] || null,
    pct7: pct(s7, f7), pct30: pct(s30, f30), checks7: (s7 || 0) + (f7 || 0),
    runs: runs.slice(0, 48).reverse(),
    url: "https://github.com/" + (process.env.GITHUB_REPO || "khan-insea/hon-son-travel") + "/actions/workflows/uptime.yml"
  };
}

/* Vercel ghi trạng thái deploy lên commit dưới tên "Vercel"; commit mới nhất của main = bản production. */
async function deploy() {
  const [list, status] = await Promise.all([gh("/commits?sha=main&per_page=1"), gh("/commits/main/status")]);
  if (!list.ok || !list.data[0]) return { ok: false, reason: list.reason || "Không đọc được commit main." };
  const commit = { data: list.data[0] };
  const v = status.ok ? (status.data.statuses || []).find(x => /^vercel/i.test(x.context)) : null;
  return {
    ok: true,
    state: v ? v.state : "unknown",
    at: v ? v.updated_at : commit.data.commit.committer.date,
    sha: String(commit.data.sha).slice(0, 7),
    message: String(commit.data.commit.message).split("\n")[0].slice(0, 120),
    commitUrl: commit.data.html_url
  };
}

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  const [l, u, d] = await Promise.all([
    cached("live", 60e3, live),
    cached("uptime", 5 * 60e3, uptime),
    cached("deploy", 2 * 60e3, deploy)
  ]);
  send(res, 200, { live: l, uptime: u, deploy: d });
};
