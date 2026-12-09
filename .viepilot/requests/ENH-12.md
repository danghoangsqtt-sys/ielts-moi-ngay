# ENH: Cập nhật `.viepilot/ARCHITECTURE.md` phản ánh cấu trúc ES modules và Vercel API hiện tại

## Meta
- **ID**: ENH-12
- **Type**: Enhancement
- **Status**: done
- **Priority**: low
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 2

## Summary
`.viepilot/ARCHITECTURE.md` vẫn mô tả `app.js` là một tệp đơn 1.802 dòng và "không có API", trong khi mã nguồn hiện có 23 module ES trong `js/` + `js/w3d/` và 2 Vercel Serverless Functions (`api/pulse.js`, `api/tts.py`).

## Details
- **Tier**: 2
- **Audit date**: 2026-12-09
- **Affected files**: `.viepilot/ARCHITECTURE.md`, `.viepilot/architecture/system-overview.mermaid`, `.viepilot/architecture/module-dependencies.mermaid`

## Acceptance Criteria
- [ ] Cập nhật `ARCHITECTURE.md` và các tệp `.mermaid` tương ứng theo kiến trúc thực tế
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `.viepilot/ARCHITECTURE.md`, `.viepilot/architecture/system-overview.mermaid`, `.viepilot/architecture/module-dependencies.mermaid`
- Dependencies: —

## Resolution
Đã cập nhật `.viepilot/ARCHITECTURE.md` phản ánh đầy đủ 23 ES modules, `js/w3d/`, `/api/tts`, `/api/pulse` và 3 tầng Cache Storage vào ngày 2026-12-09.
