# Phase 20A: Ôn Tập Trung Band 4–5 — Kiến Trúc, Writing Reference & Unit 1–4 (`v1.66.0`)

## Paths
- `data/band45/index.json`
- `data/band45/writing-ref.json`
- `data/band45/u01.json`
- `data/band45/u02.json`
- `data/band45/u03.json`
- `data/band45/u04.json`
- `js/band45.js`
- `js/today-ui.js`
- `js/balance.js`
- `app.js`
- `styles.css`
- `sw.js`
- `tests/band45.mjs`

## Scope
- Thay thế toàn bộ "Ôn Cấp Tốc Unit 1–4" bằng **"Ôn Tập Trung Band 4–5"** (Complete IELTS Bands 4–5 · 10 Units + Writing Reference).
- Xây dựng Data Schema lazy-load theo Unit (`data/band45/index.json`, `writing-ref.json`, `u01.json`–`u04.json`), kế thừa trọn vẹn 113 thẻ sâu 8 chiều từ `data/sprint-u14-vocab.json`.
- Xây dựng engine `js/band45.js` gồm Hub 10 Units, Writing Reference Drawer, 4 tab trong mỗi Unit (**Từ vựng**, **Ngữ pháp [Lý thuyết + Sửa lỗi]**, **Viết [Phân tích · Dàn bài tương tác · Bài mẫu highlight · Tự viết + Checklist + Phân tích cục bộ & Gemini Grader]**, **Boss Fight 10 câu**).
- Tự động di trú tiến độ người học từ `meta['sprintU14']` → `meta['band45']` không mất dữ liệu.
- Giữ nguyên quy tắc gamification: chỉ cộng EXP/Vàng khi hoàn thành bài tập/Boss/bài viết đạt chuẩn.
