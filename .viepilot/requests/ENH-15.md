# ENH: Tài liệu và hồ sơ theo dõi lệch xa so với bản hiện tại

## Meta
- **ID**: ENH-15
- **Type**: Enhancement
- **Status**: done (v3.2.1 · TRACKER, HANDOFF, ROADMAP Phase 31–32, package.json 3.2.1)
- **Priority**: low
- **Created**: 2026-12-13
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 2

## Summary
Code ở v1.80.0; TRACKER 'Current Version' 1.69.0; HANDOFF.json dừng ở Phase 19 (v1.65.1); đầu SPEC.md ghi v1.37.0; PLAN.md ghi cập nhật 07/12; CHANGELOG.md dừng ở 1.69.0; README mô tả bản 1.x đầu. SPEC mục 3 và 6 ghi không máy chủ trong khi có 5 hàm serverless trong api/, Upstash Redis và chuyển máy P2P.

## Details
- **Tier**: 2
- **Audit date**: 2026-12-13
- **Affected files**: .viepilot/TRACKER.md, .viepilot/HANDOFF.json, docs/SPEC.md, docs/PLAN.md, CHANGELOG.md, README.md, CLAUDE.md

## Acceptance Criteria
- [ ] Phiên bản trong hồ sơ khớp APP_VERSION
- [ ] SPEC/CLAUDE.md mô tả đúng phần serverless

## Re-detected · vp-audit 2026-12-15 (v3.2.0 · ielts-v171)
- TRACKER "Current State" dừng ở Phase 30A v3.1.0, ghi "chưa đẩy main" (thực tế main đã có v3.1.1, merge 49488a3); "Version Info" vẫn 1.92.0 / ielts-v146; "Next Version" còn nói Band 4–5.
- HANDOFF.json: current_phase 30B, status phase_30a_done; không biết đến v3.1.1 và v3.2.0.
- Lộ trình Viết từng bậc v3.2.0 (Task 1 Bậc 5 + Task 2 từng bậc) chưa có phase trong ROADMAP/TRACKER.
- Phase 20A–27C, 29B–29H, 30A không có thư mục `.viepilot/phases/`; tag `vp-p*-complete` dừng ở p19.
- package.json "version" 1.92.0 trong khi APP_VERSION 3.2.0.
