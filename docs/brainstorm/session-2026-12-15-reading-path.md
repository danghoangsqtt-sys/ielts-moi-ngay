# Brainstorm Session: 📖 Đọc từ gốc: lộ trình Reading theo từng dạng câu hỏi, học xong là làm được đề

- **Date**: 2026-12-15
- **Status**: Scope Locked: đã crystallize thành Phase 29A–29H
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Nối tiếp**: `session-2026-12-15-matching-info-ladder.md` (Phase 28A đã xong ở v2.2.0, `acc1af1`)
- **Người học**: band khoảng 2.0. Muốn học lần lượt từng dạng qua bài tập; học xong toàn bộ thì có kỹ năng làm đề.

## 1. Thứ tự lộ trình (người học chốt)
| Chặng | Dạng | Ghi chú |
|---|---|---|
| 1 | Gap Filling (Sentence / Note / Summary / Table completion) | Dạng dễ vào nhất: tìm từ trong bài, không phải hiểu cả đoạn |
| 2 | Matching Headings | Kỹ năng tìm ý chính đoạn |
| 3 | Matching Features | Nối người/tổ chức với ý kiến |
| 4 | True / False / Not Given (+ Yes / No / Not Given) | Phân biệt "sai" và "không nói" |
| 5 | Matching Information | **Đã có nấc 1–3** (Phase 28A); thêm nấc 4–5 |
| 6 | Multiple Choice: một đáp án | Loại trừ, bẫy chép chữ |
| 7 | Các dạng còn lại: Multiple Choice nhiều đáp án, Matching sentence endings, Short-answer | "…" trong yêu cầu của người học |
| 8 | 🎓 Đề tổng hợp | Passage thật trộn nhiều dạng, hẹn giờ |

## 2. Quyết định
| # | Quyết định | Lý do |
|---|---|---|
| R1 | Một trang chung **📖 Đọc từ gốc** thay cho thẻ 🧩 Matching từ gốc trong Luyện tập → Đọc. Bản đồ 8 chặng theo đúng thứ tự trên; Matching từ gốc thành **chặng 5**, giữ nguyên tiến độ `meta.matchLadder` | Người học thấy cả con đường, biết mình đang ở đâu |
| R2 | Mở tự do, nhưng chặng chưa tới lượt gắn nhãn **"Nên làm trước: chặng N"** và chặng kế tiếp được làm nổi bật | Giữ quy ước của app (Viết từ gốc, Matching từ gốc) mà vẫn có thứ tự rõ |
| R3 | Mỗi chặng: **3 nấc × 6 màn** (18 màn tự soạn) rồi **🎓 Thi chặng** | Cùng nhịp với Matching từ gốc người học đã quen |
| R4 | **Thi chặng** = 1 bài đúng format IELTS, không gợi ý, không chế độ chọn bước đầu; đạt ≥ 60% thì chặng được đánh dấu **"✅ Đã có kỹ năng"** | Đây là chỗ biến bài tập thành kỹ năng làm đề |
| R5 | Mọi chặng dùng chung lõi: tra từ chạm-là-hiện, chấm 3★, lời giải tiếng Việt trích câu bằng chứng + cặp paraphrase, thưởng EXP `rea` + vàng **chỉ khi xong màn** | Không viết lại; người học không phải học cách chơi mới |
| R6 | Nội dung tự soạn A2–B1 (nấc 1–2) lên B1–B2 (nấc 3, thi chặng); không chép đề có bản quyền | CLAUDE.md |
| R7 | Phase 28B/28C cũ gộp vào lộ trình: nấc 4–5 Matching Information thành 29E; "Cầu nối" có hẹn giờ thành chặng 8 (29H) | Tránh hai lộ trình song song |

## 3. Thiết kế từng chặng
Mỗi câu hỏi là một chuỗi **bước** dùng chung: `choose` (bấm 1 lựa chọn), `tapWord` (chạm từ), `tapSentence` (chạm câu), `typeIn` (tự gõ). Sao: ★1 bước đầu đúng ngay · ★2 bước bằng chứng đúng ngay · ★3 không gợi ý (giống `clueStars`).

### Chặng 1 · Gap Filling
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Chọn từ trong hộp | Câu có chỗ trống là câu nói lại ý của bài; chọn 1 trong 4 từ (có 1 từ sai loại từ, 1 từ đúng chủ đề nhưng sai nghĩa) |
| 2 | Đoán loại từ rồi tìm | Trước khi tìm: đoán chỗ trống cần **danh từ / động từ / tính từ / số**; rồi chạm vào từ đó trong bài |
| 3 | Tự gõ đúng luật | Gõ đáp án; app kiểm luật **"NO MORE THAN TWO WORDS AND/OR A NUMBER"**: quá số từ hay chép sai chính tả đều tính sai và nói rõ lý do |
| 🎓 | Thi chặng | Note completion 6 chỗ trống, 1 đoạn khoảng 200 từ |

### Chặng 2 · Matching Headings
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Câu chủ đề | Chạm câu nêu ý chính của đoạn (thường câu đầu, có khi câu cuối hoặc sau "However") |
| 2 | Một đoạn, ba tiêu đề | Chọn tiêu đề đúng trong 3: 1 đúng, 1 quá hẹp (chỉ nói 1 chi tiết), 1 lạc đề |
| 3 | Bốn đoạn, sáu tiêu đề | 2 tiêu đề thừa; mỗi tiêu đề dùng 1 lần |
| 🎓 | Thi chặng | 5 đoạn, 7 tiêu đề |

### Chặng 3 · Matching Features
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Ai nói gì? | 2 người; nhận ra tên + động từ tường thuật (*claims, argues, found, suggests*) |
| 2 | Ba người | Chọn người rồi chạm câu bằng chứng; có 1 người dùng 2 lần |
| 3 | Kiểu IELTS | 4 người/tổ chức, 6 câu, "NB You may use any letter more than once" |
| 🎓 | Thi chặng | 5 người, 7 câu |

### Chặng 4 · True / False / Not Given
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Đúng hay sai | Chỉ True/False: từ trái nghĩa, phủ định, đổi số liệu, "all ↔ some" |
| 2 | Bài có nói không? | Thêm Not Given: cùng chủ đề nhưng bài không nói tới chi tiết đó |
| 3 | Kiểu IELTS | 6 câu TFNG; True/False phải chạm câu bằng chứng, Not Given thì không |
| 🎓 | Thi chặng | 7 câu, có 2 câu Yes/No/Not Given (ý kiến tác giả) |

### Chặng 5 · Matching Information
- Nấc 1–3: đã có (Phase 28A).
- Nấc 4 "Bốn căn phòng" và nấc 5 "Vụ án mini IELTS" (bẫy "nhắc lướt", đoạn dùng 2 lần, đoạn không dùng) như thiết kế cũ.
- 🎓 Thi chặng: 6 đoạn, 7 câu.

### Chặng 6 · Multiple Choice (một đáp án)
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Loại trừ | Gạch 2 đáp án sai rõ ràng trước, rồi chọn trong 2 đáp án còn lại |
| 2 | Bẫy chép chữ | Đáp án sai chép y nguyên chữ trong bài nhưng sai nghĩa; đáp án đúng là paraphrase |
| 3 | Kiểu IELTS | A–D, chọn rồi chạm câu bằng chứng |
| 🎓 | Thi chặng | 5 câu, có 1 câu hỏi ý chính cả bài |

### Chặng 7 · Các dạng còn lại
| Nấc | Tên | Người học làm gì |
|---|---|---|
| 1 | Chọn HAI đáp án | Multiple Choice nhiều đáp án (chọn TWO trong A–E) |
| 2 | Nối nửa câu | Matching sentence endings: nửa đầu ↔ nửa sau, có 2 nửa sau thừa |
| 3 | Trả lời ngắn | Short-answer, gõ tối đa 3 từ |
| 🎓 | Thi chặng | Trộn 3 dạng trên |

### Chặng 8 · 🎓 Đề tổng hợp
- 3 đề, mỗi đề 1 passage khoảng 500–700 từ, 13 câu trộn 3 dạng (ví dụ Gap filling + TFNG + Matching headings), **hẹn giờ 20 phút**, chấm như đề thật (không gợi ý).
- Có bảng **"Dạng bạn hay sai"** để quay lại đúng chặng cần ôn.

## 4. Kiến trúc (giữ PWA tĩnh, không build)
- `js/read-path.js`: trang Đọc từ gốc (bản đồ chặng → nấc → màn → thi chặng), lưu tiến độ `meta.readPath = { done: { [roundId]: {...} }, passed: { [chặng]: { score, at } } }`. Chặng 5 đọc thêm `meta.matchLadder` (không chuyển dữ liệu cũ, không xoá).
- `js/rp-core.js`: hàm thuần cho 4 kiểu bước + chấm câu tự gõ (`norm`, bỏ mạo từ, `accept[]`, luật số từ); dùng lại `splitSentences`, `tokenize`, `clueStars`, `roundReward`, `applyProgress` của `js/match-core.js`.
- Mỗi chặng một tệp dữ liệu: `data/reading/path/gap-fill.json`, `headings.json`, `features.json`, `tfng.json`, `mcq.json`, `others.json`, `mock.json`; chặng 5 dùng `data/reading/matching-ladder.json`.
- Màn Matching Information cũ (`js/match-ladder.js`) được mở từ chặng 5; không viết lại.

## Phases
- **Phase 29A** (v2.3.0): khung Đọc từ gốc (bản đồ 8 chặng, thi chặng, 4 kiểu bước) + **Chặng 1 Gap Filling** đủ 18 màn + thi chặng; chuyển thẻ 🧩 vào chặng 5.
- **Phase 29B** (v2.4.0): Chặng 2 Matching Headings.
- **Phase 29C** (v2.5.0): Chặng 3 Matching Features.
- **Phase 29D** (v2.6.0): Chặng 4 True / False / Not Given.
- **Phase 29E** (v2.7.0): Chặng 5 Matching Information nấc 4–5 + thi chặng (thay Phase 28B cũ).
- **Phase 29F** (v2.8.0): Chặng 6 Multiple Choice một đáp án.
- **Phase 29G** (v2.9.0): Chặng 7 MCQ nhiều đáp án + Sentence endings + Short-answer.
- **Phase 29H** (v3.0.0): Chặng 8 Đề tổng hợp có hẹn giờ + bảng "Dạng bạn hay sai" (thay Phase 28C cũ).

## Open questions
- Thi chặng đạt 60% có nên mở khóa cứng chặng sau không? Hiện chốt: **không khóa**, chỉ gắn nhãn (R2).
- Đề tổng hợp có cần chế độ "Giao diện thi thật" (không tra từ) không? Đề xuất: tắt tra từ trong lúc làm, bật lại khi xem lời giải.

## Project meta intake (FEAT-009)
- Đã có `.viepilot/PROJECT-META.md`, nên bỏ qua bước intake.
