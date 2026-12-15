# Brainstorm Session: 🧩 Matching từ gốc: lộ trình game Matching Information cho band 2.0

- **Date**: 2026-12-15
- **Status**: Scope Locked: sẵn sàng /vp-crystallize
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Người học**: trình độ hiện tại khoảng band 2.0, thấy dạng Matching Information quá khó.

## 1. Mục tiêu
Biến dạng Reading **Matching Information** (nối thông tin với đoạn A–F) thành một game "Thám tử tìm manh mối" gồm 5 nấc, mỗi nấc 2–4 phút. Người học đi từ chỗ nhận ra từ đồng nghĩa trong một câu đến một bài mini đúng định dạng IELTS. Trong lúc đọc, người học chạm vào từ bất kỳ để tra nghĩa ngay.

## 2. Quyết định đã chốt
| # | Quyết định | Lý do |
|---|---|---|
| D1 | Lộ trình có **5 nấc** | Mỗi bước chỉ tăng một yếu tố khó (độ dài đoạn, số đoạn, số câu, bẫy) |
| D2 | Kiểu chơi **Thám tử tìm manh mối**: chọn đúng đoạn, rồi gạch chân câu bằng chứng | Dạy luôn kỹ năng cốt lõi của dạng bài: tìm câu chứa thông tin đã được paraphrase |
| D3 | **Chạm vào từ để mở thẻ nhỏ**: nghĩa Việt, IPA, nút nghe, nút "Lưu vào thẻ ôn" | Dùng từ điển 16.250+ từ có sẵn (offline trước, chỉ gọi mạng khi không có từ) |
| D4 | Đặt trong **mục Đọc**: thẻ `🧩 Matching từ gốc` | Giống lối `🌱 Viết từ gốc` bên Viết; giữ giao diện Notion sáng (xem memory: game chỉ là phần phụ) |
| D5 | Đề youpass chỉ dùng để **phân tích dạng đề**; nội dung game do mình tự viết | CLAUDE.md cấm dùng đề có bản quyền |
| D6 | **6 màn mỗi nấc** (30 màn tự soạn) | Người học muốn luyện kỹ trước khi lên nấc |

## 3. Năm nấc (bản nháp)
| Nấc | Tên | Người học làm gì | Độ dài |
|---|---|---|---|
| 1 | Săn từ khóa | Đọc 1 câu manh mối và 1 câu trong bài, chạm vào từ trong bài cùng nghĩa với từ khóa (ví dụ *cheap* ↔ *low-cost*) | 1 câu, khoảng 15 từ |
| 2 | Câu bằng chứng | Trong đoạn 3 câu, gạch chân câu khớp với manh mối | khoảng 40 từ |
| 3 | Hai căn phòng | Chọn manh mối thuộc đoạn A hay B, rồi gạch chân bằng chứng | 2 đoạn × 40 từ, 3 manh mối |
| 4 | Bốn căn phòng | 4 đoạn, 4 manh mối; manh mối gắn nhãn loại thông tin (lý do, ví dụ, con số, so sánh, vấn đề, mô tả) | 4 × 50 từ |
| 5 | Vụ án mini IELTS | 5 đoạn, 5–6 manh mối, có đoạn dùng 2 lần và có đoạn không dùng; ghi chú "NB: any letter more than once" | 5 × 60 từ |

- **Chấm sao** (mỗi manh mối): đúng đoạn được 1★, đúng câu bằng chứng thêm 1★, không dùng gợi ý thêm 1★.
- **Gợi ý**: tô từ khóa trong manh mối; tô đoạn nghi vấn. Mỗi lần dùng gợi ý mất ★ thứ 3.
- **Khi sai**: lời giải tiếng Việt trích câu bằng chứng, kèm cặp "từ trong câu hỏi ↔ cách nói lại trong bài".
- **Phần thưởng**: chỉ cộng khi làm xong màn: EXP kỹ năng `rea` + 🪙 vàng + `log.reading`. Tra từ và lưu thẻ **không** cộng gì.
- **Mở khóa**: tự do, nấc sau gắn nhãn "Nên làm trước: nấc N" (như Viết từ gốc).

## 4. Tra từ khi đọc: thành phần dùng chung
- Module mới `js/tap-lookup.js`: tách đoạn văn thành `<span>` từng từ; chạm vào thì hiện thẻ nổi neo dưới từ.
- Nguồn tra: dữ liệu offline của `js/dict.js` (cần thêm một hàm tra nhanh trả dữ liệu, hiện file chỉ có `openDict` mở cả modal), rồi đến `meta.dictCache`, cuối cùng mới gọi `api/dict.js`.
- "Lưu vào thẻ ôn" tạo thẻ trong store `cards`, nguồn ghi `Matching · Nấc N`.
- Sau này có thể bật cho cả `js/reading.js` và Band 4–5.

## 5. Dữ liệu
- `data/reading/matching-ladder.json` tự soạn: mỗi nấc 6 màn (tổng 30 màn). Mỗi màn có `{ id, level, title, paragraphs[{ letter, text }], clues[{ text, answer, evidence, keyPair[q, p], type, explain }] }`.
- Tiến độ lưu ở `meta.matchLadder` (không đổi schema IndexedDB).

## 6. Reference Research (youpass.vn, 2026-12-15)
Người học tự đăng nhập; đã mở 2 bài ở chế độ Luyện tập, không nộp bài. Chỉ ghi số liệu và quy luật, **không chép đoạn văn hay câu hỏi vào app**.

| | Bài 1: Lever Brothers / Sunlight Soap (Passage 1) | Bài 2: War of the Plants (Passage 2) |
|---|---|---|
| Số đoạn | 6 (A–F) | 6 (A–F) |
| Độ dài đoạn | khoảng 80–170 từ | 91–176 từ (trung bình khoảng 145) |
| Số câu Matching Info | 6 | 8 (nhiều hơn số đoạn, nên chắc chắn có đoạn dùng 2 lần) |
| Ghi chú đề | "NB You may use any letter more than once" | như bài 1 |
| Dạng đi kèm | Note completion | TFNG + MCQ ý chính |

**Quy luật rút ra (dùng để thiết kế game):**
1. **Mọi câu hỏi đều bắt đầu bằng một "danh từ loại thông tin"**: *a description of, the reason why, the way…, a comparison between, the benefits of, an example of, two examples of, a definition of, how…, the original goal*. Người học chỉ cần nhận ra **loại thông tin** cần tìm (ví dụ, lý do, định nghĩa, so sánh, lợi ích, mô tả, cách thức, mục tiêu) là đã thu hẹp được nhiều. Vì vậy cần thêm một **"Thẻ loại manh mối"** ngay từ nấc 2, không đợi đến nấc 4.
2. **Paraphrase ở cấp cụm từ, không phải từng từ**: *advertising methods* ↔ báo, tạp chí, poster, thẻ sưu tầm; *a location constructed for workers* ↔ *purpose-built factory and village… for its employees*; *previous soaps* ↔ *traditional soaps at the time*.
3. **Bẫy kinh điển: cùng chủ đề nằm ở 2 đoạn.** Ví dụ ý "thành công của sản phẩm dẫn tới tập đoàn lớn" được nhắc thoáng ở đoạn mở đầu, nhưng đáp án đúng là đoạn cuối, nơi nói chi tiết. Nấc 5 cần dạy luật "**đoạn nhắc lướt ≠ đoạn chứa thông tin**".
4. **Một đoạn chứa 2 đáp án, có đoạn không chứa đáp án nào**: gặp ở cả 2 bài.
5. **Thứ tự câu hỏi không theo thứ tự đoạn**: khác TFNG, nên không thể đọc lần lượt; phải quét theo loại thông tin.
6. **Giao diện youpass tách mỗi từ thành 1 phần tử để tra từ**: xác nhận hướng `tap-lookup.js` (D3) là hợp lý.

**Khoảng cách với trình độ 2.0:** đoạn đề thật dài 90–175 từ, nhiều từ C1 (*allelopathy, culminated, philanthropy*…). Nấc 5 của game nên dừng ở đoạn khoảng 60–80 từ, ở mức B1. Muốn tiến tới đề thật thì làm thêm một "Nấc 6: Cầu nối" ở Phase 3.

### Điều chỉnh lộ trình sau nghiên cứu
- **Nấc 2** thêm thẻ loại manh mối: trước khi tìm câu, người học chọn "Manh mối này hỏi về: ví dụ / lý do / so sánh / định nghĩa / lợi ích / mô tả / cách thức / mục tiêu".
- **Nấc 4**: số manh mối lớn hơn số đoạn (5 manh mối cho 4 đoạn), nên bắt buộc có 1 đoạn dùng 2 lần.
- **Nấc 5**: thêm 1 bẫy "nhắc lướt" trong mỗi màn, kèm lời giải so sánh đoạn nhắc lướt với đoạn chi tiết.
- **Phase 3**: Nấc 6 "Cầu nối": 6 đoạn × 100 từ, 7–8 manh mối, hẹn giờ 12 phút.

## Phases
- **Phase 1**: `tap-lookup.js` + nấc 1–3 (mỗi nấc 6 màn) + thẻ trong mục Đọc + chấm sao + lời giải.
- **Phase 2**: nấc 4–5, nhãn loại thông tin, gợi ý; bật tra từ cho các bài đọc cũ.
- **Phase 3**: chế độ hẹn giờ kiểu thi, thống kê loại bẫy hay sai.

## Open questions
- ~~Số màn mỗi nấc~~ → chốt **6 màn/nấc** (D6).
- Có cần hẹn giờ ở nấc 5 không?

## Project meta intake (FEAT-009)
- Đã có `.viepilot/PROJECT-META.md` (tác giả Lê Bá Đăng Hoàng · DHsystem), nên bỏ qua bước intake.

## Action items
1. `/vp-crystallize`: chuyển phiên này thành các task.
2. Soạn `data/reading/matching-ladder.json`: 30 màn tự viết theo quy luật ở mục 6. Không dùng câu chữ của youpass.
3. Viết `js/tap-lookup.js` và thêm hàm tra nhanh trong `js/dict.js`.
4. Tăng `VERSION` (`sw.js`) và `APP_VERSION` (`app.js`), thêm file mới vào `ASSETS`, cập nhật SPEC/PLAN.
