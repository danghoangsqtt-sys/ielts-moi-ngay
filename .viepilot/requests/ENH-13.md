# ENH: Bổ sung timeout rõ ràng và bảo vệ nguồn gọi cho Vercel Python TTS (`api/tts.py`)

## Meta
- **ID**: ENH-13
- **Type**: Enhancement
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-09
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
- `api/tts.py` gọi `edge_tts.Communicate(text, voice).stream()` chưa có `asyncio.wait_for(..., timeout=...)` tường minh; nếu upstream chậm, hàm Vercel có thể bị treo lâu trước khi client fallback sang Web Speech.
- Chưa có kiểm tra `Origin`/`Referer` nhẹ (cùng tên miền) để hạn chế bên thứ ba gọi ké `/api/tts` làm tốn quota Vercel serverless.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-09
- **Affected files**: `api/tts.py`

## Acceptance Criteria
- [ ] Bọc `_synthesize()` bằng `asyncio.wait_for` với timeout hợp lý (ví dụ 6–8 giây) để trả 503 nhanh cho client fallback
- [ ] Cân nhắc kiểm tra `Sec-Fetch-Site` / `Referer` nhẹ cho các yêu cầu trình duyệt
- [ ] Re-run vp-audit: this finding no longer appears

## Related
- Files: `api/tts.py`
- Dependencies: —

## Resolution
Đã bọc `_synthesize_once()` trong `api/tts.py` bằng `asyncio.wait_for(..., timeout=7.0)` và chặn `Sec-Fetch-Site: cross-site` (HTTP 403) vào ngày 2026-12-09.
