# Phase 29A: 📖 Đọc từ gốc + Chặng 1 Gap Filling (`v2.3.0` · `ielts-v161`)

Nguồn: `docs/brainstorm/session-2026-12-15-reading-path.md` (R1–R7, mục 3 · Chặng 1)

## Paths
- `js/rp-core.js` (mới, hàm thuần)
- `js/read-path.js` (mới, giao diện)
- `data/reading/path/gap-fill.json` (mới)
- `js/match-ladder.js` (chỉ thêm lối mở từ chặng 5 nếu cần; không viết lại)
- `app.js` (thẻ 📖 Đọc từ gốc thay thẻ 🧩)
- `styles.css`
- `js/balance.js` (`APP_VERSION` 2.3.0), `sw.js` (`ielts-v161` + `ASSETS`)
- `tests/read-path.mjs` (mới)
- `docs/SPEC.md`, `docs/PLAN.md`, `CHANGELOG.md`

## Bản đồ chặng (thứ tự cố định)
1 Gap Filling · 2 Matching Headings · 3 Matching Features · 4 True/False/Not Given · 5 Matching Information · 6 Multiple Choice (1 đáp án) · 7 Các dạng còn lại · 8 🎓 Đề tổng hợp.
Chặng chưa có dữ liệu: "Sắp có". Chặng 5 mở màn Matching từ gốc có sẵn.

## Kiểu bước (`js/rp-core.js`)
| Bước | Dữ liệu | Chấm |
|---|---|---|
| `choose` | `options[]`, `answer` (chỉ số) | đúng chỉ số |
| `tapWord` | `answer` (cụm trong bài) | từ chạm thuộc cụm (`isEvidenceWord`) |
| `tapSentence` | `evidence` | `isEvidenceSentence` |
| `typeIn` | `answer`, `accept[]`, `maxWords`, `allowNumber` | `norm`, bỏ a/an/the đầu; quá số từ → sai với lý do "quá N từ"; sai chính tả → sai |

## Chặng 1 · dữ liệu (`gap-fill.json`)
Bước được sinh tự động theo nấc (`stepsFor`); một câu có thể ghi đè bằng `steps[]` riêng.
```json
{ "id": "gap", "name": "Gap Filling", "intro": "...", "levels": [ { "level": 1, "em": "📦", "name": "Chọn từ trong hộp", "goal": "...", "tip": "...", "rounds": [
  { "id": "g1-01", "title": "...", "paragraphs": [{ "letter": "A", "text": "..." }],
    "items": [ { "prompt": "Câu có ___ chỗ trống", "options": ["4 từ, có đáp án"], "pos": "noun|verb|adj|number (nấc 2)",
      "answer": "từ đáp án", "accept": ["cách viết khác (nấc 3)"], "evidence": "câu nguyên văn trong bài", "keyPair": ["cụm trong câu hỏi", "cụm trong bài"], "explain": "..." } ] } ] } ],
  "exam": { "title": "...", "instruction": "Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.", "min": 8, "paragraphs": [], "items": [] } }
```
- Nấc 1: bước `choose` (4 từ, 1 sai loại từ, 1 sai nghĩa).
- Nấc 2: `choose` loại từ (danh từ / động từ / tính từ / số) rồi `tapWord`.
- Nấc 3: `typeIn` với `maxWords: 2`, `allowNumber: true`.
- Thi chặng: 6 câu `typeIn`, không gợi ý, đạt ≥ 60% → `meta.readPath.passed.gap`.

## Rules
- EXP `rea` + vàng + `log.reading` chỉ cộng khi xong màn / xong thi chặng.
- `meta.readPath` mới; không đổi schema IndexedDB; không chuyển hay xoá `meta.matchLadder`.
- Nội dung tự viết A2–B1; không chép đề có bản quyền. Giao diện Notion sáng, khung 390×844.
