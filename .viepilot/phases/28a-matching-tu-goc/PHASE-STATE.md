# Phase 28A · State

| Task | Status | Ghi chú |
|---|---|---|
| 28A.1 Tra từ chạm-là-hiện | done | `js/tap-lookup.js`, `lookupWord` / `saveEntryToDeck` / `lemmaCandidates` trong `js/dict.js` |
| 28A.2 Dữ liệu nấc 1–3 | done | `data/reading/matching-ladder.json`: 18 màn, 48 manh mối, `validateLadder` 0 lỗi |
| 28A.3 Lõi game | done | `js/match-core.js` (thuần) + `js/match-ladder.js` (giao diện) |
| 28A.4 Tích hợp + version | done | Thẻ trong Luyện tập → Đọc; `APP_VERSION` 2.2.0; `ielts-v160`; SPEC 4.49; CHANGELOG |
| 28A.5 Kiểm thử | done | `tests/matching-ladder.mjs` 16/16; `tests/matching-ladder-play.mjs` PASS (Chrome ẩn 390×844) |

Các bộ test cũ: phase22–27, band45 cho kết quả giống trước khi sửa. 3 lỗi có sẵn từ trước: phase23a/27bc ghim `APP_VERSION` 1.90.0; band45 không thấy `#tdStudyNow`.
