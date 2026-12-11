# BUG: Lệch phiên bản trạng thái ViePilot & tài liệu (`v1.54.1` vs `v1.54.0` / `v1.53.0`)

## Meta
- **ID**: BUG-16
- **Type**: Bug
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-11
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 1 & Tier 2

## Summary
Mã nguồn thực tế (`js/balance.js`, `sw.js`, `CHANGELOG.md`, commit `f79f4ce`) đang ở phiên bản `1.54.1` (`ielts-v74`), nhưng một số tệp quản lý trạng thái và tài liệu chưa cập nhật đồng bộ:
- `.viepilot/TRACKER.md` và `.viepilot/HANDOFF.json` vẫn ghi `1.54.0` (`ielts-v73`).
- `.viepilot/ROADMAP.md` vẫn ghi `1.53.0` (chưa cập nhật Phase 9B `1.54.0` và `1.54.1`).
- `README.md` dòng 22 vẫn ghi `Bản hiện tại (1.53.0)`.
- `.viepilot/ARCHITECTURE.md` mục `event-flows` vẫn ghi `N/A — Không có hàng đợi, webhook, cron` dù Phase 9B đã bổ sung Vercel Cron (`/api/push-cron.js`) và Web Push (`/api/push.js`).

## Details
- **Tier**: 1, 2
- **Audit date**: 2026-12-11
- **Affected files**: `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, `README.md`, `.viepilot/ARCHITECTURE.md`

## Acceptance Criteria
- [ ] Đồng bộ phiên bản `1.54.1` (`ielts-v74`) ở `TRACKER.md`, `HANDOFF.json`, `ROADMAP.md`, `README.md`
- [ ] Cập nhật mục `event-flows` trong `.viepilot/ARCHITECTURE.md` phản ánh `api/push.js` và `api/push-cron.js`
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, `README.md`, `.viepilot/ARCHITECTURE.md`
- Dependencies: —
