# Audit Band 4–5 × Complete IELTS Workbook (v3.30.2)

Ngày: 2026-12-25 · Nguồn đối chiếu: `COMPLETE IELTS (BAND 4-5) - WORKBOOK.pdf` (78 trang scan, không có lớp chữ; sách trang 6–83).

## 1. Cấu trúc workbook (mỗi Unit ~6 trang)
Reading 1 · Reading 2 · Listening · Vocabulary (+ Key vocabulary) · Grammar · Spelling · Writing (Task 1 xen kẽ Task 2). Cuối sách: Recording scripts (tr. 66–73), Answer key (tr. 75–83).

## 2. Hiện trạng codebase (`data/band45/uNN.json`)
Mỗi Unit có: vocabulary (cards + 8 bài tập), grammar (theory + 8 bài tập: fill/mcq/spot/sort), reading (1–2 bài), listening (1–3 phần có audio), writing (đề, bài mẫu, outline), boss; thêm `uNN-pro` (Writing 7.0+) và `uNN-speak`.
Nguồn ghi "SB+WB" nhưng các bài đọc/nghe hiện có là bài của **Student's Book** (Freya Stark, Mau Piailug, Rubik's Cube...), không phải bài của Workbook.

## 3. Bảng thiếu hụt theo Unit (WB so với app)
| Unit | WB Reading 1 | WB Reading 2 | WB Listening | WB Grammar / Vocab / Spelling chưa có |
|---|---|---|---|---|
| 1 Great places | The best cities in the world (Table completion) | (xem tr. 3–5) | Spelling/numbers form | Comparatives/present simple, Spelling |
| 2 People's lives | Patrick Malone (Flow-chart) | Sylvia Earle (T/F/NG) | Note completion, phỏng vấn | Past simple, word-building, Spelling -ed |
| 3 Getting from A to B | The Boeing 787 (Labelling diagram) | Pedestrians only (Matching headings) | Thông báo tàu: MC + diagram | Comparison, make/cause, Spelling -er/-est |
| 4 It was all new once | The ballpoint pen (MC) | Marcel Bich (Summary completion) | Pick from a list (Joe & điện thoại) | Present perfect for/since, Spelling đôi phụ âm |
| 5 Animal world | The honey badger (Sentence completion) | On the trail of the honey badger (Pick from a list) | Table + Labelling a plan | Countable/uncountable, word endings |
| 6 Being human | Breaking the habit (Y/N/NG) | Fighting fear using VR (Summary + box) | Matching + Pick from list | Zero/1st conditional, Spelling suffix |
| 7 Literacy skills | Graphic novels (Matching information) | — (table completion) | Form completion + MC (book fair) | Prepositions mô tả biểu đồ, raise/rise |
| 8 Tourist attractions | Tribal tourism (Summary completion) | List of people (Matching features) | Sentence completion + Table | Relative pronouns, tourism/tourist |
| 9 Every drop counts | The rain makers (Matching headings, Pick from list) | — | Flow-chart + Matching | Passive, effect/benefit/advantage |
| 10 Building design | Le Corbusier (MC, Matching endings) | Y/N/NG + Notes (sân vận động) | Note completion (Bird's Nest) | Modal verbs, word choice |

Tổng thiếu: **~17 bài đọc**, **10 bài nghe** (+ audio), **~60 bài ngữ pháp/từ vựng/chính tả** dạng bài tập WB. Khớp tồn đọng `Phase 41E`, nhưng quy mô lớn hơn ghi chú cũ (15 Đọc + 10 Nghe).

## 4. Rủi ro / ràng buộc
- **Bản quyền:** `CLAUDE.md` và SPEC cấm dùng đề có bản quyền. Không chép nguyên văn bài đọc/nghe của workbook. Cách làm: tự soạn bài mới cùng chủ đề, cùng dạng câu hỏi, cùng độ khó Band 4–5.
- **Audio nghe:** cần tạo mp3 (`assets/audio/band45/`), thêm vào `ASSETS` trong `sw.js`.
- Phải tăng `VERSION` (`sw.js`) và `APP_VERSION` (`js/balance.js`) cùng lúc, cập nhật SPEC/PLAN, thêm test.

## 5. Đề xuất triển khai (3 đợt, mỗi đợt một phiên bản)
1. **Đợt A (U1–U4):** 7 bài đọc, 4 bài nghe, bài tập ngữ pháp/vựng/chính tả WB.
2. **Đợt B (U5–U8).**
3. **Đợt C (U9–U10 + rà soát chéo + test).**
