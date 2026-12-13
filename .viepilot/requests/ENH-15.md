# ENH: Tài liệu và hồ sơ theo dõi lệch xa so với bản hiện tại

## Meta
- **ID**: ENH-15
- **Type**: Enhancement
- **Status**: new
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
