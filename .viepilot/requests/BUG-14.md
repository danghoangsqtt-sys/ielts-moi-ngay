# BUG: Tệp log cục bộ `data/tts_cache/logs/` chưa được bỏ qua trong `.gitignore`

## Meta
- **ID**: BUG-14
- **Type**: Bug
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Thư mục `data/tts_cache/logs/` chứa 4 tệp log worker cục bộ (`vieneu_worker_*.log`) đang ở trạng thái untracked và `.gitignore` chưa có quy tắc bỏ qua `data/tts_cache/` hoặc `*.log`. Nguy cơ commit nhầm tệp log/cache cục bộ vào git và triển khai lên Vercel.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-09
- **Affected files**: `.gitignore`, `data/tts_cache/`

## Acceptance Criteria
- [ ] Thêm `data/tts_cache/` và `*.log` vào `.gitignore` và dọn tệp log rác nếu không cần
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `.gitignore`, `data/tts_cache/`
- Dependencies: —

## Resolution
Đã bổ sung `data/tts_cache/` và `*.log` vào `.gitignore` vào ngày 2026-12-09.
