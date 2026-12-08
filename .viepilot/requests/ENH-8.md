# ENH: Hồ sơ theo dõi ViePilot dừng ở Phase 7 / v1.16, thiếu Phase 8–9

## Meta
- **ID**: ENH-8
- **Type**: Enhancement
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-08
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 1

## Summary
TRACKER.md (Current Phase 7, Current Version 1.14.0, Next 1.10.0), HANDOFF.json (current_phase 7, chờ duyệt v1.16) và ROADMAP.md (6 phase, trạng thái Planned, không có Phase 7–9) lệch với thực tế: nhánh `feat/world3d` ở v1.21.1 / ielts-v32, gồm cả `feat/rpg-world`. Phase 8 (bản mẫu đồ hoạ) và Phase 9 (Thế giới 3D, PLAN v1.17–v1.21.1) chưa có thư mục `phases/`, chưa có tag. Phase 5: PHASE-STATE ghi `not_started (blocked)`, còn TRACKER và HANDOFF ghi đã huỷ. `docs/brainstorm/session-2026-12-08.md`, `icons/god-*.png`, `icons/icon.svg` vẫn chưa commit. main dừng ở v1.14.0; feat/world3d hơn main 8 commit.

## Details
- **Tier**: 1
- **Audit date**: 2026-12-08
- **Affected files**: .viepilot/TRACKER.md, .viepilot/HANDOFF.json, .viepilot/ROADMAP.md, .viepilot/phases/05-*/PHASE-STATE.md

## Acceptance Criteria
- [ ] TRACKER + HANDOFF ghi đúng phase, phiên bản, nhánh hiện tại
- [ ] ROADMAP thêm Phase 7, 8, 9 và bảng tiến độ đúng; Phase 5 thống nhất là đã huỷ
- [ ] Tạo `phases/09-the-gioi-3d/PHASE-STATE.md` ghi các bản v1.17–v1.21.1; tag `ielts-vp-p9-*` khi người học duyệt
- [ ] Quyết định commit hay bỏ các tệp chưa theo dõi
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: .viepilot/TRACKER.md, .viepilot/HANDOFF.json, .viepilot/ROADMAP.md, .viepilot/phases/05-*/PHASE-STATE.md
- Dependencies: —
- Report: .viepilot/audit-report.md


## Re-detected (vp-audit 2026-12-09)
Vẫn còn ở v1.35.0. TRACKER/HANDOFF vẫn ghi v1.16.0 / ielts-v25, thực tế v1.35.0 / ielts-v47 trên main.

## Resolution (v1.36.0, 2026-12-09)
Đã sửa ở v1.36.0 (`ielts-v48`). Kiểm thử: `tests/audit-fixes.mjs`. Chi tiết: docs/PLAN.md, CHANGELOG.md.
