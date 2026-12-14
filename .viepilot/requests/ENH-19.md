# ENH: Band 4–5 — thêm module Đọc (Reading) & Nghe (Listening) cho 10 Units

## Meta
- **ID**: ENH-19
- **Type**: Enhancement
- **Status**: done (v1.92.0 · 10/10 Units + IELTS Practice Test + 23 audio MP3 + 9 hình WebP)
- **Priority**: medium
- **Created**: 2026-12-14
- **Reporter**: vp-audit (theo yêu cầu người học)
- **Assignee**: AI

## Summary
Khóa "Ôn Tập Trung Band 4–5" (`js/band45.js`, `data/band45/u01..u10.json`) hiện chỉ có 4 tab:
Từ vựng · Ngữ pháp · Viết · Boss. Không Unit nào có `lesson.reading` hay `lesson.listening`,
trong khi giáo trình gốc mỗi Unit đều có phần Reading và Listening. Cần thêm 2 tab mới.

## Quyền sử dụng nội dung & Phương án triển khai (đã xác nhận 2026-12-14)
- Người dùng xác nhận **có đầy đủ quyền sử dụng** nội dung sách, hình ảnh sơ đồ/bản đồ và file audio Class Audio CD1/CD2 của *Complete IELTS Bands 4–5* để đưa vào ứng dụng.
- **Audio**: Nén 23 track chuẩn từ CD1/CD2 sang 48kbps mono (`assets/audio/band45/*.mp3`), lưu đệm theo nhu cầu qua `BAND45_AUDIO_CACHE` trong `sw.js` (`serveRange`).
- **Hình ảnh / Sơ đồ**: Trích xuất & nén WebP vào `img/band45/` (sơ đồ xe điện U3, sơ đồ tàu U3, bản đồ sở thú U5, nhà Samoa U10, hình đề thi thử).
- **Nội dung**: Đầy đủ Reading (R1 + R2) & Listening chuẩn sách cho cả **10 Units** + **IELTS Practice Test** (Listening 4 Section + Reading 3 Passage) kèm transcript nguyên văn, đáp án chuẩn Answer Key và giải thích tiếng Việt chi tiết.

## Đề xuất dữ liệu (mỗi Unit, migration-free: chỉ thêm khóa mới)
```json
"reading": {
  "title": "...", "skill": "Skimming / Scanning / T-F-NG ...",
  "strategy": [{ "heading": "...", "tip": "..." }],
  "passages": [{ "id": "u01-r1", "lettered": true, "min": 12, "text": "...",
                 "glossary": [{ "w": "...", "vi": "..." }],
                 "questions": [{ "type": "tfng|mcq|short|match|heading", "q": "...", "options": [], "answer": 0, "explain": "..." }] }]
},
"listening": {
  "title": "...", "section": 1, "skill": "Form completion / spelling / numbers ...",
  "strategy": [...],
  "parts": [{ "id": "u01-l1", "speakers": { "A": "m", "B": "f" }, "lines": ["A: ..."],
              "questions": [{ "type": "short|mcq|map", "note": "ONE WORD AND/OR A NUMBER", "q": "...", "answer": "...", "accept": [], "explain": "..." }] }]
}
```
- Quy mô gợi ý: mỗi Unit 1 bài đọc 350–550 từ (10–13 câu) + 1 bài nghe 2 phần (10 câu).
- Dạng câu hỏi trải đều Section 1→4 và các dạng Reading Band 4–5 (T/F/NG, matching headings,
  sentence/summary completion, MCQ, short answer).

## Code
- `js/band45.js`: thêm `reading`, `listening` vào `MODULE_META`; renderer tái dùng logic của
  `viewText` trong `app.js` (chọn đáp án, ô nhập, chấm `norm`, ẩn/hiện lời nghe, tốc độ TTS).
- Thưởng chỉ khi nộp bài có ≥1 câu đúng, mỗi bài một lần/ngày (theo quy tắc chống farm).
- Boss Fight: có thể thêm 1–2 câu Reading/Listening ngắn.
- `index.json`: thêm `counts.readingQ`, `counts.listeningQ`; `getBand45Summary` tính tiến độ 6 module.
- Tăng `VERSION` (`sw.js`) + `APP_VERSION`; cập nhật SPEC/PLAN; mở rộng `tests/band45.mjs`.

## Acceptance
- [x] 10/10 Unit có tab Đọc & Nghe đầy đủ chuẩn sách Complete IELTS Bands 4–5 + Practice Test cuối sách
- [x] Nghe bằng 23 file audio MP3 gốc (`BAND45_AUDIO_CACHE` offline), có tua ±5s, chỉnh tốc độ, ẩn/hiện transcript gốc
- [x] 9 sơ đồ/bản đồ WebP sắc nét có Lightbox phóng to + đủ dạng bài (`tfng`/`ynng`/`heading`/`label`/`multi`/`wordBox`)
- [x] Mọi câu (321 câu) có `explain` tiếng Việt dẫn về câu trong bài
- [x] Tiến độ cũ trong `meta.band45` giữ nguyên
