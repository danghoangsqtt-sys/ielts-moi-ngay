# BUG: Test trình duyệt lỗi thời, test:all chỉ chạy 5/10 bộ

## Meta
- **ID**: BUG-17
- **Type**: Bug
- **Status**: new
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
