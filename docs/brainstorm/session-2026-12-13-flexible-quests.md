# Brainstorm: Nhiệm vụ linh hoạt — tính mọi hoạt động học, kể cả học ngoài app

- **Ngày:** 2026-12-13
- **Phiên bản hiện tại:** `v1.74.7` (`ielts-v125`)
- **workflow_version:** vp-brainstorm 1.1.0
- **Trạng thái:** ✅ Đã chốt phạm vi (D1–D4) — sẵn sàng `/vp-evolve`

---

## 1. Vấn đề người dùng nêu

> "Hệ thống hơi cứng vì để hoàn thành nhiệm vụ tôi bắt buộc học hệ thống từ vựng và bài học sẵn có. Tự học từ vựng bên ngoài không được tính. Ví dụ học tài liệu Ôn Tập Trung Band 4–5 cũng không được tính, học thêm nội dung khác cũng không được tính."

## 2. Kết quả khảo sát code (nguyên nhân gốc)

Bảng Nhiệm vụ đọc các bộ đếm trong `log[ngày]` (`reviews`, `games`, `grammar`, `linked`, `listening`, `reading`, `pron`, `ipa`, `speak`, `words`). **Chỉ một số màn hình gọi `bump()` để tăng bộ đếm**, nên rất nhiều hoạt động học thật không được tính:

| Hoạt động học | Hiện tại tăng bộ đếm nào | Hệ quả |
|---|---|---|
| Ôn thẻ ở tab **Ôn tập** | `reviews` | ✅ Tính "Ôn 20 lượt thẻ" |
| **Band 4–5 · Từ vựng** (flashcard, điền từ, paraphrase, sửa chính tả) | chỉ `games` | ❌ Không tính "Ôn 20 lượt thẻ", không tính "Bài tập liên kết" |
| **Band 4–5 · Ngữ pháp** (trắc nghiệm, sửa lỗi) | chỉ `games` | ❌ Không tính "Đúng 5 câu ngữ pháp" |
| **Band 4–5 · Boss Unit** | chỉ `games` | ❌ Không tính "Hạ 1 boss" |
| **Band 4–5 · Viết** | `words` | ✅ Tính "Viết 50 từ" |
| **Kho bài → học theo bài** (`mountLessonMode`: lật thẻ, chọn nghĩa, gõ từ…) | không gọi `bump` (chỉ `award` EXP) | ❌ Không tính gì cả |
| **Kho bài → Toàn bộ kho từ** (`mountDeckBrowser`) | chỉ phát âm | ❌ Không tính ôn thẻ |
| **Từ điển Anh ↔ Việt** (tra, nghe, lưu từ) | không có | ❌ Không tính gì |
| **Pomodoro** (học tập trung 25 phút) | không có | ❌ Không tính gì |
| **Tự học ngoài app** (sách giấy, PDF Band 4–5, YouTube, lớp học thêm) | không có cách khai báo | ❌ Không tính gì |

→ Kết luận: vấn đề **không phải** người dùng học sai chỗ, mà do **nhiệm vụ gắn chặt với màn hình** chứ không gắn với **kỹ năng đã luyện**.

## 3. Nguyên tắc thiết kế mới

1. **Nhiệm vụ đo kỹ năng, không đo màn hình**: "Ôn 20 lượt từ vựng" = 20 lượt ở *bất kỳ đâu* (Ôn tập, Band 4–5, Kho bài, Từ điển, game).
2. **Học ngoài app vẫn được ghi nhận** nhưng phải có **bằng chứng nhẹ** (nhập từ đã học / dán đoạn đã viết / trả lời câu kiểm tra nhanh) và có **trần thưởng** để chống gian lận.
3. **Người học được chọn** một phần nhiệm vụ trong ngày theo mục tiêu riêng (ví dụ đang tập trung Band 4–5).
4. Giữ nguyên kinh tế thưởng hiện tại (EXP, vàng, rương, Linh Thú) và lớp chống gian lận `anti-cheat.js`.

## 4. Đề xuất giải pháp

### A. Hợp nhất bộ đếm — "Học ở đâu cũng tính" (gốc rễ, bắt buộc)
- Tạo 1 hàm chung `recordStudy(kind, n, source)` thay cho các `bump()` rời rạc, kèm `source` (`review`, `band45`, `lesson`, `dict`, `pomo`, `self`) để thống kê.
- Ánh xạ:
  - Band 4–5 Từ vựng → `reviews` (mỗi câu đã làm) + `linked` (khi xong 1 bài điền từ/paraphrase).
  - Band 4–5 Ngữ pháp → `grammar` (số câu đúng).
  - Band 4–5 Boss → `boss` (+ `bossPerfect` nếu không sai).
  - Kho bài học theo bài & Toàn bộ kho từ → `reviews` (mỗi thẻ đã trả lời).
  - Từ điển → `lookups` (mới); lưu từ vào kho → thành thẻ SRS, ôn sau sẽ tính `reviews`.
  - Pomodoro hoàn thành 1 phiên → `focus` (số phút, mới).
- Đổi chữ nhiệm vụ cho rõ: "Ôn 20 lượt từ vựng (Ôn tập, Band 4–5, Kho bài…)".

### B. Nhật ký "Tự học ngoài app" có kiểm chứng
- Nút **＋ Ghi nhận tự học** trên Bảng Nhiệm vụ → chọn loại: Từ vựng · Ngữ pháp · Nghe · Đọc · Viết · Nói, nguồn (Sách / PDF / YouTube / Lớp học / Khác), số phút.
- **Bằng chứng nhẹ theo loại** (không làm phiền nhưng không "khai khống" được):
  - Từ vựng: nhập ≥ 5 từ đã học (tự tra nghĩa bằng Từ điển) → tự thành thẻ SRS + **3 câu kiểm tra nhanh** ngay → tính `reviews` theo số câu đúng.
  - Viết: dán đoạn đã viết → đếm từ thật → tính `words`.
  - Nghe/Đọc: ghi tên bài + 1–2 câu tóm tắt tiếng Anh (≥ 15 từ) → tính `listening`/`reading`.
  - Ngữ pháp: chọn chủ điểm → làm 3 câu nhanh cùng chủ điểm trong ngân hàng app → tính `grammar`.
  - Nói: ghi âm 30 giây tại chỗ (đã có sẵn bộ nói) → tính `speak`.
- **Trần chống gian lận:** tối đa 3 lần ghi nhận / ngày, thưởng vàng 50% so với học trong app, không tính vào Bảng xếp hạng/Thi thử.

### C. Nhiệm vụ tự chọn theo mục tiêu
- Mỗi ngày giữ **5 nhiệm vụ cốt lõi** (tự động theo điểm yếu) + **cho người học chọn thêm 5** từ danh sách 10 + **1 lượt đổi nhiệm vụ**.
- Chế độ **"Đang tập trung Band 4–5"**: nhiệm vụ ưu tiên gợi ý các mục Band 4–5 (Unit đang học, Writing Ref).

### D. Nhiệm vụ "Học tập trung" gắn Pomodoro
- Nhiệm vụ ngày mới: "Học tập trung 25 phút" (đếm phút Pomodoro, bất kể đang học gì — kể cả học sách ngoài).

## 5. Quyết định cần chốt

- **D1 · Phạm vi đợt 1:** A (hợp nhất bộ đếm) bắt buộc; có làm luôn B, C, D trong cùng đợt không?
- **D2 · Học ngoài app — mức kiểm chứng:** bằng chứng nhẹ + 3 câu kiểm tra (đề xuất) / chỉ khai báo phút / không cho tính.
- **D3 · Trần thưởng tự học:** 3 lần/ngày, 50% vàng (đề xuất) / không giới hạn / 1 lần/ngày.
- **D4 · Nhiệm vụ tự chọn:** 5 cố định + chọn 5 + 1 lượt đổi (đề xuất) / giữ nguyên 10 cố định nhưng tính mọi nguồn.

## 5b. Quyết định đã chốt (2026-12-13)

| # | Quyết định | Lý do |
|---|---|---|
| **D1** | Làm đủ **A + B + C + D** (Phase 25A → 25B → 25C) | Giải quyết triệt để: mọi màn hình trong app được tính, học ngoài app được ghi nhận, nhiệm vụ theo mục tiêu riêng |
| **D2** | Học ngoài app cần **bằng chứng nhẹ** (nhập từ / dán đoạn viết / tóm tắt / ghi âm) + **3 câu kiểm tra nhanh** | Linh hoạt nhưng không khai khống được; từ học ngoài thành thẻ SRS để ôn tiếp |
| **D3** | Tối đa **3 lần ghi nhận/ngày**, vàng **50%**, **không** tính Bảng xếp hạng/Thi thử | Giữ cân bằng kinh tế và công bằng xếp hạng |
| **D4** | **5 nhiệm vụ cốt lõi** theo điểm yếu + **tự chọn thêm 5** + **1 lượt đổi/ngày** | Vẫn có định hướng, nhưng người học chủ động theo trọng tâm (ví dụ Band 4–5) |

## 6. Phases (ENH-030)

| Phase | Nội dung | Ghi chú |
|---|---|---|
| **Phase 25A** | Hợp nhất bộ đếm `recordStudy()` cho Band 4–5, Kho bài, Toàn bộ kho từ, Từ điển, Pomodoro + đổi chữ nhiệm vụ + test | Sửa gốc rễ, rủi ro thấp |
| **Phase 25B** | Nhật ký "Tự học ngoài app" có kiểm chứng + trần chống gian lận + nhiệm vụ "Học tập trung 25 phút" | Phụ thuộc 25A |
| **Phase 25C** | Nhiệm vụ tự chọn (5 + 5 + đổi 1 lần) + chế độ "Đang tập trung Band 4–5" | Phụ thuộc 25A |

## 7. Câu hỏi mở
- Có muốn hiển thị "nguồn" trên từng nhiệm vụ (ví dụ "12/20 · 8 từ Band 4–5, 4 từ Ôn tập") để người học thấy rõ được tính không?
- Học ngoài app có được cộng chuỗi điểm danh / Nhật ký cường độ học không? (đề xuất: **có** cộng Nhật ký cường độ, điểm danh vẫn qua 3 câu khởi động)

## 8. Bước tiếp theo
Sau khi chốt D1–D4 → `/vp-evolve` thêm Phase 25A–25C vào `ROADMAP.md` / `TRACKER.md` → `/vp-auto` triển khai.
