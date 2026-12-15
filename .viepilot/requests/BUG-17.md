# BUG: Test trình duyệt lỗi thời, test:all chỉ chạy 5/10 bộ

## Meta
- **ID**: BUG-17
- **Type**: Bug
- **Status**: done (v3.2.1 · 38/38 bộ đạt; chang2-play chờ theo khung hình thay vì 40 ms cố định)
- **Priority**: medium
- **Created**: 2026-12-13
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
smoke.mjs và settings-hub.mjs vẫn đòi 5 mục Cài đặt (app đã có thêm mục `sync`) nên thất bại; path-play.mjs đạt 11/12 (bước 'bước hiện tại là bài ngữ pháp 1' không còn khớp, chưa xác định test cũ hay lỗi hành vi). `npm run test:all` bỏ sót phase25a, 26a, 26b, 27a, 27bc.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-13
- **Affected files**: tests/smoke.mjs, tests/settings-hub.mjs, tests/path-play.mjs, package.json

## Acceptance Criteria
- [ ] smoke, settings-hub, path-play đạt trên bản hiện tại
- [ ] test:all chạy đủ các bộ phase*.mjs

## Re-detected · vp-audit 2026-12-15 (v3.2.0)
- tests/write-build-play.mjs thất bại 0/2 cả trên bản trước thay đổi: vẫn coi "🧱 Từng bước" là tab Viết mặc định (mặc định đã là "🌱 Viết từ gốc").
- phase23a, 27bc, 28, 29, 30 ghim số bản cũ; band45 không thấy #tdStudyNow; smoke/settings-hub thiếu mục Cài đặt mới.
- Bộ mới đạt: read-path 10/10, read-path-stages 12/12, matching-ladder 17/17, write-path, read-path-play, listening-play, write-path-play.
