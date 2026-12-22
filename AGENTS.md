# Project Rules (AGENTS.md)

Trưởng nhóm đầu phiên đọc HANDOFF.md, chạy `node scripts/brief.mjs` và phân vai theo hướng dẫn. Agent được giao việc chỉ xử lý phần được phân công.

## 1. Stack & Runtime
- Khai bao ro runtime, phien ban, lenh build/test/lint va bien moi truong (khong hardcode secret).

## 2. Cay thu muc chuan (Chong phinh / chong roi)
- Tach ro `src/` (nghiep vu), `tests/` (kiem thu), `docs/` (tai lieu), `scripts/` (tu dong hoa).
- Khong tao file tam, ban copy `*-old`, `*-v2`, hay script le loi trong thu muc goc.
- Moi module/component chi nen giu 1 trach nhiem ro rang; uu tien tai su dung ham/hook/helper da co truoc khi viet moi.

## 3. Quy trinh & Ban giao (HANDOFF.md)
- **Plan -> Diff -> Verify:** Chot pham vi file truoc khi sua; kiem tra `git diff` theo caller/callee; chay test/build truoc khi bao hoan tat.
- **Bao mat:** Khong lo key/token, khong dung insecure defaults, kiem tra dependency moi truoc khi them.
- **Ban giao:** Khi chuyen giao giua Hermes / Antigravity / Claude Code / Codex, cap nhat ngan: Muc tieu - File da sua - Rui ro/loi con ton - Buoc tiep theo.

## Skill Auto-Routing Matrix (ViePilot Primary + Domain Specialists)

1. **Primary Driver — ViePilot (`/vp-*`, Codex: `$vp-*`):**
   - ViePilot is the #1 workflow for project lifecycle, planning, state tracking, and task execution (`/vp-brainstorm`, `/vp-crystallize`, `/vp-auto`, `/vp-status`, `/vp-audit`, `/vp-debug`, `/vp-evolve`, `/vp-pause`/`/vp-resume`). Never override ViePilot with another workflow framework.
2. **Auto-Activate Domain Specialists (without waiting to be named):**
   - **Explore / before reading or editing code** -> `codebase-memory` + MCP `codebase-memory-mcp` (symbol/call-graph first).
   - **UI / React / Tailwind** (or during `/vp-design`, `/vp-ui-components`) -> `impeccable` + `vercel-react-best-practices` + `vercel-composition-patterns` + `web-design-guidelines`.
   - **Live web testing & UI/Console/Network bugs** (or during `/vp-qa`, `/vp-debug`) -> `webapp-testing` + MCP `playwright` (user flows) + MCP `chrome-devtools` (Console/Network).
   - **Diff review & security/dependency audit** (or during `/vp-audit`) -> `ponytail-review` + `differential-review` + `supply-chain-risk-auditor`.
   - **Major refactor / architecture & PR diagrams** -> `archify` / `archify-pr`.
   - **Milestone acceptance with visual HTML report for PM** -> `100x` / `100x-report` (keep preset `lite` locked).
   - **Lightweight technical 3D modeling** -> MCP `sculta` (CPU-only; never use GPU VRAM).
   - **Vercel deploy / English prose polish** -> `deploy-to-vercel` / `humanizer`.
3. **Quota Hygiene & `caveman` Exceptions:**
   - Default to concise, diff/result/action-first replies in the spirit of `caveman` to conserve quota.
   - **Mandatory exceptions (disable caveman tone):** structured outputs (JSON/YAML/scripts), Vietnamese documentation/reports, or architectural analyses requiring high clarity.
