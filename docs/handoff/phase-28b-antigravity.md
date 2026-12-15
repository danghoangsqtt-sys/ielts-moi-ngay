# Giao việc Phase 28B cho Antigravity (Gemini): Matching từ gốc Nấc 4–5 + tra từ cho bài đọc
> ⛔ **ĐÃ LỖI THỜI (2026-12-15), ĐỪNG DÁN FILE NÀY.** Phase 28B đã gộp vào Phase 29E (xem `.viepilot/ROADMAP.md`, commit 867d51c), làm sau 29A–29D và có thêm "thi chặng". Viết lại bản giao việc khi tới 29E.

Dán toàn bộ file này vào ô chat của Antigravity. Làm trên nhánh `feat/world3d`; KHÔNG push, KHÔNG merge vào `main`.

## Đọc trước
- `CLAUDE.md`, `docs/SPEC.md` mục 4.49, `.viepilot/phases/28a-matching-tu-goc/SPEC.md`
- Mã đã có: `js/match-core.js` (hàm thuần), `js/match-ladder.js` (giao diện), `js/tap-lookup.js` (tra từ), `data/reading/matching-ladder.json` (nấc 1–3)
- Nghiên cứu dạng đề: `docs/brainstorm/session-2026-12-15-matching-info-ladder.md` mục 6

## Luật bắt buộc
- Nội dung TỰ VIẾT ở mức B1 (từ vựng thường ngày). Không chép câu chữ của Cambridge, youpass hay bất kỳ đề có bản quyền nào.
- EXP / vàng chỉ cộng khi xong cả màn (đã có sẵn trong `finishRound`); không thêm chỗ cộng điểm nào khác.
- Không đổi schema IndexedDB. Giao diện tiếng Việt, kiểu Notion sáng, khung 390×844.
- Tăng `APP_VERSION` trong `js/balance.js` lên `2.3.0` và `VERSION` trong `sw.js` lên `ielts-v161`.

## Việc 1: Dữ liệu nấc 4 và 5 trong `data/reading/matching-ladder.json`
Thay 2 mục `"soon": true` của level 4 và level 5 bằng dữ liệu thật (bỏ trường `soon`). Giữ nguyên `em`, `name`, `goal`, thêm `tip` tiếng Việt.

**Nấc 4 · Bốn căn phòng: 6 màn, id `m4-01`…`m4-06`**
- 4 đoạn A–D, mỗi đoạn 3–4 câu, khoảng 50 từ. Chủ đề quen thuộc (sức khỏe, du lịch, công nghệ, môi trường…).
- 5 manh mối; ít nhất 1 đoạn là đáp án của 2 manh mối.
- Manh mối mở đầu bằng loại thông tin giống đề thật: "a reason why…", "an example of…", "a comparison between…", "a description of…", "the way…", "a problem…".

**Nấc 5 · Vụ án mini IELTS: 6 màn, id `m5-01`…`m5-06`**
- 5 đoạn A–E, mỗi đoạn 60–80 từ. 5 hoặc 6 manh mối. Đúng 1 đoạn không là đáp án nào; ít nhất 1 đoạn dùng 2 lần.
- Mỗi màn có đúng 1 manh mối mang bẫy "nhắc lướt": ý đó được nhắc qua ở một đoạn khác, nhưng chỉ đoạn đáp án nói chi tiết. Ghi bằng trường mới:
  `"trap": { "letter": "A", "sentence": "<câu nguyên văn ở đoạn nhắc lướt>", "explain": "<vì sao đoạn này chỉ nhắc lướt>" }`

Mỗi manh mối có đủ trường như nấc 1–3: `text`, `type` (một khóa trong `CLUE_TYPES`), `answer`, `evidence` (đúng nguyên văn 1 câu của đoạn đáp án), `keyPair` [cụm trong manh mối, cụm trong câu bằng chứng], `explain` tiếng Việt.

## Việc 2: Kiểm tra dữ liệu trong `js/match-core.js`
Mở rộng `validateLadder`:
- level 4: đúng 4 đoạn, 5 manh mối, có đoạn dùng ≥ 2 lần.
- level 5: đúng 5 đoạn, 5–6 manh mối, đúng 1 đoạn không dùng, có đoạn dùng ≥ 2 lần, đúng 1 manh mối có `trap`; `trap.letter` khác `answer`, và `trap.sentence` là nguyên văn 1 câu của đoạn `trap.letter`.

## Việc 3: Giao diện trong `js/match-ladder.js`
- Nút chọn đoạn đã tự sinh A–E theo `round.paragraphs`; chỉ cần kiểm tra lưới `.ml-opts` hiển thị đẹp với 4–5 nút (thêm CSS ba cột nếu cần, trong `styles.css` khối `Matching từ gốc`).
- Khi người học chọn đúng `trap.letter` ở bước chọn đoạn: vẫn tính sai (`firstWrong++`), nhưng thông báo riêng: "Đoạn X có nhắc tới ý này, nhưng chỉ lướt qua. Tìm đoạn nói chi tiết."
- Trong `explainHTML`, nếu manh mối có `trap`: thêm dòng "⚠️ Bẫy nhắc lướt: đoạn X — “trap.sentence”" và `trap.explain`.
- Nấc 4–5 không hiện thẻ loại manh mối trước khi trả lời xong (để luyện tự nhận ra); nấc 3 giữ như cũ.

## Việc 4: Tra từ chạm-là-hiện cho bài đọc thường
Trong `app.js`, hàm `viewText` (khoảng dòng 1404): thêm nút bật/tắt `🔍 Tra từ` cạnh bài đọc (chỉ khi `t.kind === 'reading'`). Khi bật: vẽ từng đoạn bằng `wordsHTML(p)` từ `js/tap-lookup.js` (thay cho `highlight`) và gọi `attachTapLookup(khungBàiĐọc, { lesson: 'Từ tra khi đọc' })`. Khi tắt: giữ nguyên cách tô từ cũ. Không cộng điểm.

## Việc 5: Kiểm thử và tài liệu
- Thêm test vào `tests/matching-ladder.mjs`: nấc 4 và 5 mỗi nấc 6 màn; `validateLadder` 0 lỗi; mỗi màn nấc 5 có 1 đoạn không dùng và 1 bẫy; sửa test 28A.2 (nấc 4–5 không còn `soon`) và test 28A.4 (version mới).
- Trong `tests/matching-ladder-play.mjs`: đổi kỳ vọng bản đồ thành 30 màn, 0 nấc "Sắp có".
- Chạy bằng PowerShell: `node tests/matching-ladder.mjs` (phải PASS hết) và `node tests/matching-ladder-play.mjs` (cần chạy `python -m http.server 8080` trước).
- Cập nhật `docs/SPEC.md` mục 4.49 (thêm nấc 4–5, bẫy, tra từ ở bài đọc), `CHANGELOG.md` (mục `2.3.0`), `docs/PLAN.md`, `.viepilot/TRACKER.md` (Phase 28B 100%).
- Commit một lần với thông điệp `feat(reading): Matching từ gốc nấc 4–5 + bẫy nhắc lướt + tra từ trong bài đọc (v2.3.0)`. Không push.

## Xong khi
- `node tests/matching-ladder.mjs` PASS hết, `node tests/matching-ladder-play.mjs` PASS.
- Mở http://localhost:8080 ở khung 390×844: Luyện tập → Đọc → Matching từ gốc có 30 màn, chơi được 1 màn nấc 5 có bẫy.
