# ENH: Mã không còn dùng: js/sprint.js và data/sprint-u14.json

## Meta
- **ID**: ENH-18
- **Type**: Enhancement
- **Status**: done (v3.2.1 · đã xoá js/sprint.js và data/sprint-u14.json; data/sprint-u14-vocab.json vẫn dùng)
- **Priority**: low
- **Created**: 2026-12-13
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Không nơi nào import js/sprint.js nhưng nó vẫn được build vào dist/. (data/sprint-u14-vocab.json thì vẫn dùng.)

## Details
- **Tier**: 3
- **Audit date**: 2026-12-13
- **Affected files**: js/sprint.js, data/sprint-u14.json

## Acceptance Criteria
- [ ] Xoá hoặc nối lại, test vẫn đạt

## Re-detected · vp-audit 2026-12-15
- js/sprint.js vẫn không được import ở đâu; data/sprint-u14.json không có trong ASSETS của sw.js (chỉ sprint.js dùng).
