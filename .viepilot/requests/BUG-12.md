# BUG: TRACKER.md, HANDOFF.json và ROADMAP.md lệch trạng thái thực tế (v1.40/v1.43 vs git v1.45 & working tree v1.48/25 chủ đề)

## Meta
- **ID**: BUG-12
- **Type**: Bug
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 1

## Summary
- `.viepilot/TRACKER.md` chứa 3 mốc lệch nhau trong cùng tệp (`Current Task: v1.40.0`, `Current Version: 1.43.0`, `Next Action: feat/vocab-bank v1.14.0`), trong khi git HEAD đang ở `v1.45.0` (`3df73cc`) và working tree đang ở `v1.48.0` (`ielts-v66`, 25 chủ đề).
- `.viepilot/HANDOFF.json` dừng ở `v1.43.0_deployed` (`ielts-v59`) và ràng buộc vẫn ghi "KHÔNG backend, KHÔNG API" dù đã có `api/pulse.js` và `api/tts.py`.
- `.viepilot/ROADMAP.md` chưa đánh dấu `✅` cho các phase đã hoàn tất (1, 2, 3, 4, 6, 7), `Status` vẫn là `Planned`, và `PHASE-STATE.md` của Phase 5 ghi `not_started (blocked)` thay vì `cancelled`.

## Details
- **Tier**: 1
- **Audit date**: 2026-12-09
- **Affected files**: `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, `.viepilot/phases/05-may-chu-tuy-chon/PHASE-STATE.md`

## Acceptance Criteria
- [ ] Đồng bộ `TRACKER.md`, `HANDOFF.json`, `ROADMAP.md` và `Phase 5 PHASE-STATE.md` khớp phiên bản và tiến độ thực tế
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, `.viepilot/phases/05-may-chu-tuy-chon/PHASE-STATE.md`
- Dependencies: —

## Resolution
Đã đồng bộ `TRACKER.md`, `HANDOFF.json`, `ROADMAP.md` và `Phase 5 PHASE-STATE.md` theo mốc `v1.49.0` (`ielts-v67`, Schema v7) vào ngày 2026-12-09.
