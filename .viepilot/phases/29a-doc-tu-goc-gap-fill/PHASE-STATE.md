# Phase 29A · State

| Task | Status | Ghi chú |
|---|---|---|
| 29A.1 Lõi bước dùng chung | done | `js/rp-core.js`: `STAGES`, `stepsFor`, `checkStep`, `checkTypeIn` (luật số từ, chính tả, mạo từ, `accept[]`), `examScore`/`applyExam`, `stageStatus`, `validateGapStage` |
| 29A.2 Trang Đọc từ gốc | done | `js/read-path.js`: bản đồ 8 chặng, trang chặng, màn chơi bước chung, thi chặng; chặng 5 mở `js/match-ladder.js` |
| 29A.3 Dữ liệu Gap Filling | done | `data/reading/path/gap-fill.json`: 18 màn × 3 câu + thi chặng 6 câu; `validateGapStage` 0 lỗi |
| 29A.4 Tích hợp + version | done | Thẻ 📖 thay 🧩 trong Luyện tập → Đọc; `APP_VERSION` 2.3.0; `ielts-v161`; SPEC 4.50; CHANGELOG |
| 29A.5 Kiểm thử | done | `tests/read-path.mjs` 10/10; `tests/read-path-play.mjs` PASS; `tests/matching-ladder*.mjs` PASS (đã bỏ ghim số bản) |

Các bộ test cũ cho kết quả giống trước khi sửa. Lỗi có sẵn: phase23a/27bc/28/29/30 ghim số bản cũ; band45 không thấy `#tdStudyNow`; settings-hub/smoke thiếu menu Hub Cài đặt.
