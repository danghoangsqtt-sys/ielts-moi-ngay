# ENH: Siết các endpoint serverless công khai

## Meta
- **ID**: ENH-16
- **Type**: Enhancement
- **Status**: done (v3.2.1 · push chỉ nhận máy chủ push đã biết + 20 lần/10 phút mỗi IP + bắn thử 1 lần/phút; cron bắt buộc CRON_SECRET; dict bỏ CORS *, chặn cross-site, chỉ GET. tts.py giữ nguyên: đã chặn cross-site, giới hạn 420 ký tự, danh sách giọng cố định)
- **Priority**: medium
- **Created**: 2026-12-13
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
api/push.js nhận mọi endpoint https và gửi POST tới đó khi test (không giới hạn tần suất, không kiểm tra máy chủ push hợp lệ). api/push-cron.js mở nếu thiếu CRON_SECRET. api/dict.js đặt CORS '*' và chuyển tiếp dịch vụ dịch không chính thức. api/tts.py chỉ chặn Sec-Fetch-Site: cross-site.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-13
- **Affected files**: api/push.js, api/push-cron.js, api/dict.js, api/tts.py

## Acceptance Criteria
- [ ] push chỉ nhận endpoint của dịch vụ push đã biết
- [ ] cron từ chối khi thiếu CRON_SECRET
- [ ] có giới hạn tần suất
