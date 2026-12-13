# Skills cho Claude Code

Thư mục này chứa các skill dùng cho Claude Code khi làm việc trong repo này.
Vercel bỏ qua thư mục này (xem `.vercelignore`), nên website không phục vụ các file ở đây.

Nguồn (từ thư mục `file skill` của chủ dự án):
- `agent-skills-main.zip` (Vercel agent-skills): 9 skill
- `marketingskills-main.zip` (Corey Haines, MIT, xem LICENSE-marketingskills): 53 skill
- `skills-main.zip` (Anthropic skills): 19 skill
- `impeccable-main.zip`: 1 skill (impeccable)
- `taste-skill-main.zip`: 1 skill (design-taste-frontend)
- `ui-ux-pro-max-skill-main.zip`: 7 skill (ui-ux-pro-max, design, design-system, ui-styling, brand, banner-design, slides)

## Đã gỡ 13/12/2026 (14 skill không hợp với website tĩnh)

`brand-guidelines`, `ui-styling`, `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-react-view-transitions`, `vercel-react-native-skills`, `aso`, `paywalls`, `churn-prevention`, `revops`, `onboarding`, `claude-api`, `web-artifacts-builder`, `mcp-builder`. Số skill còn lại: 82 (76 chung + 6 bảo mật). Các số đếm theo nguồn ở trên là lúc cài ban đầu. Giấy phép của các nguồn vẫn giữ vì còn skill khác từ cùng nguồn.

Mỗi skill là một thư mục `<tên>/SKILL.md` kèm file phụ trợ.

## Security Skills (thêm 13/12/2026)

Nguồn: thư mục `Security Skills` của chủ dự án (5 file ZIP). Đã đọc toàn bộ SKILL.md, scripts, hooks, references trước khi cài; không chạy script nào. Chọn 6 skill, loại 29 skill trùng lặp hoặc không hợp với website tĩnh. Quy tắc dùng: `.claude/rules/security.md`.

| Skill | Nguồn (ZIP, SHA-256 rút gọn) | Giấy phép |
|---|---|---|
| `owasp-security` | `claude-security-skills-main.zip` (`13578a3c…`), gốc agamm/claude-code-owasp | MIT (`owasp-security/LICENSE`) |
| `security-audit` | `claude-security-skills-main.zip`, gốc cloudflare/security-audit-skill | MIT (`security-audit/LICENSE`) |
| `secure-builder` | `secure-builder-claude-skill-main.zip` (`6fd7da60…`), HenrikBrehm | MIT (`secure-builder/LICENSE`) |
| `skill-supply-chain-audit` | `agent-security-skills-main.zip` (`a41f3ffd…`), howardhsieh v0.2.2 | Apache-2.0 (`LICENSE` trong thư mục skill) |
| `agent-config-audit` | như trên | Apache-2.0 |
| `agent-incident-response` | như trên | Apache-2.0 |

Bản phân phối `claude-security-skills-main.zip`: `LICENSE-claude-security-skills`, `THIRD_PARTY_NOTICES-claude-security-skills.md`.

Đã bỏ khi cài (không đưa vào repo):
- `secure-builder/scripts/` (`bootstrap-private-repo.sh` tạo repo GitHub, commit, push, đổi ruleset; `install-pre-commit.sh` có thể tải gitleaks từ mạng), cùng `docs/`, `.github/`.
- `security-audit/*.test.cjs` (test nội bộ của tác giả).
- Hook `agentsec-guard` và hook Stop của Trail of Bits `fp-check`: không cài hook nào.
