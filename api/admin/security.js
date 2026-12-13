/* GET /api/admin/security : tình trạng bảo mật (cần đăng nhập). Chỉ đọc, không quét chủ động production.
   - security-check gần nhất trên main, cảnh báo Dependabot, cảnh báo lộ secret (chỉ đếm, không trả giá trị),
     ruleset bảo vệ nhánh main, các security header đang chạy trên trang chủ. */
"use strict";
const { send, guard, timedFetch, gh, cached, SITE_URL } = require("./_lib");

const WANT_HEADERS = [
  ["strict-transport-security", "HSTS"],
  ["x-content-type-options", "X-Content-Type-Options"],
  ["x-frame-options", "X-Frame-Options"],
  ["referrer-policy", "Referrer-Policy"],
  ["permissions-policy", "Permissions-Policy"]
];

async function checkRun() {
  const r = await gh("/actions/workflows/security.yml/runs?branch=main&per_page=1");
  if (!r.ok) return { ok: false, reason: r.reason };
  const run = r.data.workflow_runs[0];
  if (!run) return { ok: false, reason: "Chưa có lần chạy nào trên main." };
  return { ok: true, conclusion: run.conclusion || run.status, at: run.run_started_at || run.created_at, sha: String(run.head_sha).slice(0, 7), url: run.html_url };
}

async function alerts(path) {
  const r = await gh(`${path}?state=open&per_page=100`);
  if (!r.ok) return { ok: false, reason: r.reason };
  const bySeverity = {};
  for (const a of r.data) {
    const sev = (a.security_advisory && a.security_advisory.severity) || (a.secret_type_display_name ? "secret" : "unknown");
    bySeverity[sev] = (bySeverity[sev] || 0) + 1;
  }
  return { ok: true, open: r.data.length, bySeverity };
}

async function rulesets() {
  const r = await gh("/rulesets");
  if (!r.ok) return { ok: false, reason: r.reason };
  const list = await Promise.all(r.data.map(async s => {
    const d = await gh(`/rulesets/${s.id}`);
    const rules = d.ok ? (d.data.rules || []).map(x => x.type) : [];
    const checks = d.ok ? (d.data.rules || []).filter(x => x.type === "required_status_checks")
      .flatMap(x => ((x.parameters || {}).required_status_checks || []).map(c => c.context)) : [];
    return { name: s.name, enforcement: s.enforcement, rules, checks };
  }));
  const active = list.find(s => s.enforcement === "active" && s.rules.includes("pull_request"));
  return {
    ok: true,
    rulesets: list,
    mainProtected: !!active,
    requiresSecurityCheck: !!(active && active.checks.includes("security-check")),
    blocksForcePush: !!(active && active.rules.includes("non_fast_forward")),
    blocksDeletion: !!(active && active.rules.includes("deletion"))
  };
}

async function repoSettings() {
  const r = await gh("");
  if (!r.ok) return { ok: false, reason: r.reason };
  const s = r.data.security_and_analysis || {};
  const on = k => (s[k] && s[k].status) || "unknown";
  return { ok: true, visibility: r.data.visibility, secretScanning: on("secret_scanning"), pushProtection: on("secret_scanning_push_protection"), dependabotUpdates: on("dependabot_security_updates") };
}

async function headers() {
  try {
    const { r } = await timedFetch(SITE_URL + "/", { method: "HEAD", headers: { "User-Agent": "hon-son-admin-security" } });
    const present = WANT_HEADERS.map(([k, label]) => ({ label, ok: r.headers.has(k) }));
    const csp = r.headers.has("content-security-policy") ? "enforce" : r.headers.has("content-security-policy-report-only") ? "report-only" : "missing";
    return { ok: true, status: r.status, present, csp };
  } catch (_) { return { ok: false, reason: "Không đọc được header trang chủ." }; }
}

async function all() {
  const [run, dependabot, secrets, rules, repo, hdr] = await Promise.all([
    checkRun(), alerts("/dependabot/alerts"), alerts("/secret-scanning/alerts"), rulesets(), repoSettings(), headers()
  ]);
  return { checkedAt: new Date().toISOString(), securityCheck: run, dependabot, secretScanning: secrets, rulesets: rules, repo, headers: hdr };
}

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  send(res, 200, await cached("security", 5 * 60e3, all));
};
