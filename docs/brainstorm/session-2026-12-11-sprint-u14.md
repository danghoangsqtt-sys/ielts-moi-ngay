# Brainstorm Session: Chiến dịch Ôn Cấp Tốc Complete IELTS (Unit 1–4) & Tối ưu Máy tính bảng

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.55.0` (`ielts-v75`)

## 1. Mục tiêu & Bối cảnh
- Người học và bạn đang ôn cấp tốc bộ **Complete IELTS (Bands 4–5) — Unit 1, 2, 3, 4** (Từ vựng, Ngữ pháp, Phát âm, Viết Task 1 & Task 2).
- Đồng thời ứng dụng cài đặt trên máy tính bảng Android (gắn bàn phím ngang) đang bị khóa hướng dọc (`"orientation": "portrait"`) và chưa tối ưu bố cục màn hình rộng.

## 2. Quyết định đã chốt (Decisions)
1. **Phạm vi tích hợp Unit 1–4**: Xây dựng **Chế độ Chiến dịch 4 Chương × 5 Quest riêng** (`js/sprint.js` + `data/sprint-u14.json`), gắn nút truy cập nhanh ngay trang **Hôm nay** và đầu mục **Trò chơi**.
2. **Cơ chế mở khóa**: Mở khóa tự do cả 4 Unit để học/ôn gấp Unit nào trước cũng được; mỗi Unit vẫn có **Boss Fight (10 câu hỗn hợp, đạt ≥ 70%)** cấp huy hiệu hoàn thành Unit.
3. **Thứ tự triển khai**: Làm đồng thời trong cùng đợt `v1.55.0`:
   - **Phần A (`BUG-15`, `ENH-14`)**: Mở khóa xoay ngang PWA (`manifest.webmanifest` → `"orientation": "any"`) + nâng cấp bố cục responsive máy tính bảng (`styles.css`, `world3d.css`, `js/world3d.js`).
   - **Phần B (Chiến dịch Unit 1–4)**: Tạo dữ liệu đầy đủ `data/sprint-u14.json` (4 Unit × 5 Quest = 20 nhiệm vụ, mọi câu hỏi đều có `explain` tiếng Việt) + engine tương tác `js/sprint.js` tích hợp `app.js` (cộng EXP theo kỹ năng, cộng vàng, tính vào Nhiệm vụ hằng ngày & 3 phiên học/ngày).
   - **Phần C (`BUG-16`)**: Đồng bộ phiên bản ở `sw.js`, `js/balance.js`, `TRACKER.md`, `HANDOFF.json`, `ROADMAP.md`, `README.md`, `CHANGELOG.md`.

## 3. Phases
- **Phase 10 (`v1.55.0`)**:
  - Task 10.1: Mở khóa xoay ngang PWA + Tối ưu giao diện Responsive máy tính bảng (Dashboard 2 cột, lưới chủ đề/thẻ 3–4 cột, Reading/Writing chia 2 cột, World 3D tablet HUD, fix `body.zen` toast).
  - Task 10.2: Bộ dữ liệu `data/sprint-u14.json` đầy đủ Unit 1–4 (Vocab, Grammar Bug-Fix, Pronunciation Sort/Stress/Chunking, Writing Analyzer Task 1 & Task 2, Boss Fight 10 câu/Unit).
  - Task 10.3: Engine `js/sprint.js` + tích hợp `app.js` + `sw.js` (`ielts-v75`) + kiểm thử Playwright trên cả `390×844` (mobile) và `1180×820` (tablet landscape).

## 4. Kiến trúc dữ liệu (`data/sprint-u14.json`)
- Lưu tiến độ tại IndexedDB `meta['sprintU14']` (không thay đổi schemaVersion): `{ done: { 'u1:vocab': { best, total, ts }, ... }, boss: { u1: true, ... } }`.
- 5 loại Quest mỗi Unit:
  1. `vocab` (`match` ghép cặp đồng nghĩa/nghĩa, `mcq` chọn ngữ cảnh / `cause` vs `make`, `fill` điền từ).
  2. `grammar` (`spot` chạm đúng từ sai + chọn bản sửa, `fill` chính tả số nhiều & `-er/-est`, `mcq` thì & từ nối).
  3. `pronunciation` (`sort` phân loại `-ed` `/t/ /ɪd/ /d/`, `mcq` trọng âm từ kèm phát âm TTS, `multi` chọn content words / ngắt cụm chunking).
  4. `writing` (`mcq` chọn 3 key points / thì / Overview kèm bảng số liệu mini, `sort` lọc Relevant vs Irrelevant, `order` sắp xếp dàn bài).
  5. `boss` (10 câu hỗn hợp có thanh HP Boss + 3 Tim, đạt ≥ 70% nhận huy hiệu & thưởng vàng/EXP).
