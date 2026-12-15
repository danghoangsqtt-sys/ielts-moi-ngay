# Phase 28A: 🧩 Matching từ gốc: Tra từ chạm-là-hiện + Nấc 1–3 (`v2.2.0` · `ielts-v160`)

Nguồn: `docs/brainstorm/session-2026-12-15-matching-info-ladder.md`

## Paths
- `js/tap-lookup.js` (mới)
- `js/dict.js` (thêm `lookupWord`)
- `js/match-ladder.js` (mới)
- `data/reading/matching-ladder.json` (mới)
- `app.js` (thẻ trong mục Đọc)
- `styles.css`
- `js/balance.js` (`APP_VERSION` 2.2.0), `sw.js` (`ielts-v160` + `ASSETS`)
- `tests/phase28a.mjs` (mới)
- `docs/SPEC.md`, `docs/PLAN.md`, `CHANGELOG.md`

## Scope
- **Tra từ chạm-là-hiện**: thẻ nổi có nghĩa Việt, IPA, nút nghe, nút lưu thẻ ôn. Không cộng điểm; khóa khi `isDictLocked()`.
- **Nấc 1 · Săn từ khóa**: 1 câu manh mối và 1 câu trong bài; chạm vào từ cùng nghĩa.
- **Nấc 2 · Câu bằng chứng**: chọn loại manh mối, rồi gạch chân 1 trong 3 câu của đoạn khoảng 40 từ.
- **Nấc 3 · Hai căn phòng**: 2 đoạn × 40 từ, 3 manh mối; chọn A/B rồi gạch chân bằng chứng.
- Mỗi nấc 6 màn; mỗi manh mối tối đa 3★.

## Data schema (`data/reading/matching-ladder.json`)
```json
{ "version": 1, "levels": [ { "level": 1, "name": "Săn từ khóa", "rounds": [
  { "id": "m1-01", "title": "...", "paragraphs": [ { "letter": "A", "text": "..." } ],
    "clues": [ { "text": "...", "type": "reason|example|comparison|definition|benefit|description|method|goal",
      "answer": "A", "evidence": "câu nguyên văn trong đoạn", "keyPair": ["cheap", "low-cost"],
      "explain": "Giải thích tiếng Việt" } ] } ] } ] }
```

## Rules
- EXP `rea` + vàng + `log.reading` chỉ cộng khi hoàn thành màn (mọi manh mối đã trả lời).
- Tiến độ `meta.matchLadder = { [roundId]: { stars, best, doneAt } }`; không đổi schema IndexedDB.
- Nội dung tự viết ở mức A2–B1; không chép câu chữ của đề youpass hay đề có bản quyền.
- Giao diện Notion sáng, khung 390×844.
