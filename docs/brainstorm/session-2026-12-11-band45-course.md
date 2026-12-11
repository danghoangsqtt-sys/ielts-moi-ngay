# Brainstorm Session: Ôn Tập Trung Band 4–5 (Complete IELTS 10 Units + Writing Reference)

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved by User
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Versions**: `v1.66.0` (Phase 20A) → `v1.67.0` (Phase 20B)

---

## 1. Mục tiêu & Bối cảnh
- Thay thế hoàn toàn chế độ **"Ôn Cấp Tốc Unit 1–4"** ([js/sprint.js](../../js/sprint.js), `data/sprint-u14.json`) bằng khóa học có cấu trúc đầy đủ **"Ôn Tập Trung Band 4–5"** bao phủ trọn bộ **Complete IELTS (Bands 4–5) — 10 Units + Writing Reference**.
- Kết hợp tham chiếu cấu trúc, ngữ pháp chuyên sâu và từ vựng học thuật từ **4 cuốn PDF** trong `C:\Users\Admin\Downloads\band 4-5` (đảm bảo nguyên tắc bản quyền: **100% câu ví dụ, bài tập, bảng số liệu và bài mẫu được biên soạn mới nguyên bản**, không sao chép văn bản hay hình ảnh sách).

---

## 2. Tổng hợp tham chiếu 4 cuốn PDF

| Nguồn | Số trang | Ánh xạ vào khóa học |
|---|---|---|
| `COMPLETE IELTS (BAND 4-5) - STUDENT'S BOOK.pdf` | 203 | Khung 10 Units, Word lists chuẩn 10 Units (~28–32 từ/Unit), Writing Reference (tr.112–119), Language Reference (tr.120–131), Pronunciation syllabus. |
| `COMPLETE IELTS (BAND 4-5) - WORKBOOK.pdf` | 83 | Mẫu bài tập error-correction, quy tắc chính tả theo từng Unit (plurals, `-ed`, `-er/-est`, double letters, small words, suffixes, adverbs, linkers, proofreading), sắp xếp đoạn Writing. |
| `CAMBRIDGE GRAMMAR FOR IELTS.pdf` | 272 | Đối chiếu lý thuyết & bẫy lỗi ngữ pháp: U1←CG U1/8, U2←CG U2/23 + App.1, U3←CG U11, U4←CG U3/23, U5←CG U7/19, U6←CG U17, U7←CG U19/25 (Nominalisation), U8←CG U10/20/9, U9←CG U22 (The Passive), U10←CG U13/14/24. |
| `CAMBRIDGE VOCABULARY FOR IELTS.pdf` | 178 | Làm giàu Collocations, Paraphrase và Writing Reference (đặc biệt Unit 21–24: Language building & Academic Writing Task 1/2). |

---

## 3. Quyết định đã chốt (Decisions & Rationale)

1. **Tách riêng chuẩn 10 Units độc lập (`u01` → `u10`)**:
   - **Unit 9 (*Every drop counts*)**: Từ vựng `filter, pressure, marine`, phân biệt `effect/benefit/advantage/disadvantage`, **Ngữ pháp: The Passive (Câu bị động) + Sequencers (`when, after, next, then`)**, **Writing Task 1: Summarising & comparing diagrams**.
   - **Unit 10 (*Building design*)**: Từ vựng & Paraphrase kiến trúc/nhà ở + Proofreading chính tả, **Ngữ pháp: Modal verbs + Dấu phẩy (Commas)**, **Writing Task 2: Discuss opposing views & give your opinion**.
   - *Lý do:* Bám sát 100% giáo trình Complete IELTS Bands 4–5 Student's Book & Workbook, không bỏ sót điểm ngữ pháp quan trọng bậc nhất cho Task 1 Process là *The Passive*.

2. **Đồng bộ SRS thông minh, không tràn hàng đợi ôn hằng ngày**:
   - Giữ tự động nạp Unit 1–4 (113 thẻ sâu sẵn có từ `sprint-u14-vocab.json` → nâng cấp sang `data/band45/u01..u04.json`).
   - Với Unit 5–10 (~170–185 thẻ mới): người học dùng Flashcard 4 tầng trực tiếp trong mục Band 4–5 và có nút **"📥 Thêm Unit này vào Kho SRS"** ngay trong mỗi Unit để chủ động đưa vào lịch lặp SRS khi bắt đầu học Unit đó.
   - *Lý do:* Tránh làm người mới bị quá tải 300 thẻ mới trong tab Ôn tập hằng ngày.

3. **Cấu trúc 3 module bắt buộc + Boss Fight trong mỗi Unit**:
   - **Module 1 — Vocabulary (`vocabulary`)**: Flashcard 4 tầng (tái sử dụng `js/vocab-card.js`: nghĩa, IPA, Neural TTS, YouGlish, micro phát âm, sắc thái, collocations, đồng nghĩa, họ từ) + Bài tập tương tác (điền từ `fill`, ghép Paraphrase `match`, trắc nghiệm ngữ cảnh / phân biệt dễ nhầm `mcq`, sửa chính tả).
   - **Module 2 — Grammar (`grammar`)**: **Lý thuyết tóm tắt tiếng Việt** (bảng công thức + so sánh Đúng/Sai + Mẹo tránh bẫy đối chiếu Cambridge Grammar) + Bài tập tương tác (`spot` chạm lỗi sai + sửa, `mcq`, `fill`) kèm `explanation` tiếng Việt cho mọi câu.
   - **Module 3 — Writing (`writing`)**: 4 bước hoàn chỉnh:
     1. *Đề bài & Phân tích đề* (có biểu đồ SVG `chartSVG` / bảng số liệu / sơ đồ quy trình).
     2. *Dàn bài tương tác* (`order` sắp xếp đoạn, `sort` lọc ý Relevant vs. Irrelevant, `mcq` chọn từ nối / Overview chuẩn).
     3. *Bài mẫu có highlight từ khóa* (chạm cụm highlight để xem giải thích nâng band) + **Writing Reference Drawer** (tra nhanh Useful Language & Checklist Task 1/2).
     4. *Tự viết & Chấm điểm*: Ô tập viết đếm từ (150+ / 250+ từ), **Checklist tự kiểm tra**, bộ phân tích cục bộ 5 chỉ số (`analyzeWriting` từ `js/write-check.js`) và nút chấm AI (`openGeminiGrader`).
   - **Boss Fight (`boss`)**: 10 câu tổng hợp (Vocab + Grammar + Spelling + Pronunciation + Writing), thanh HP Boss + 3 tim, đạt ≥ 70% cấp huy hiệu Unit & thưởng EXP/Vàng (chỉ thưởng khi hoàn thành bài làm thực sự, tuân thủ quy tắc chống farm).

4. **Kiến trúc dữ liệu Lazy-Load theo Unit & Di trú tiến độ không mất dữ liệu**:
   - Tách thư mục `data/band45/`: `index.json`, `writing-ref.json`, `u01.json`…`u10.json` (mỗi file ~45–70 KB, cache offline qua `sw.js` + on-demand cache).
   - Thay thế toàn bộ điểm vào cũ ("Ôn Cấp Tốc U1–4") ở Trang **Hôm nay** (`js/today-ui.js`), Trang **Trò chơi** (`app.js`), và `js/sprint.js` → `js/band45.js`.
   - Tự động migrate tiến độ người học từ `meta['sprintU14']` sang `meta['band45']` trong `js/migrate.js` / lần mở đầu (giữ nguyên các quest & flashcard đã hoàn thành ở Unit 1–4).

---

## 4. Data Schema chuẩn (`data/band45/`)

### 4.1. `data/band45/index.json`
```json
{
  "schemaVersion": 1,
  "courseId": "complete-ielts-4-5",
  "title": "Ôn Tập Trung Band 4–5",
  "subtitle": "Complete IELTS (Bands 4–5) · 10 Units · Từ vựng · Ngữ pháp · Viết & Boss Fight",
  "writingRefFile": "./data/band45/writing-ref.json",
  "units": [
    {
      "id": "u01",
      "num": 1,
      "title": "Great places to be",
      "vi": "Nơi ở & Lối sống",
      "em": "🏙️",
      "grammarSummary": "Present simple/continuous · Stative verbs · Plural nouns",
      "writingSummary": "Task 1 · Pie chart & Table (150+ từ)",
      "file": "./data/band45/u01.json",
      "ready": true,
      "counts": { "cards": 30, "vocabEx": 8, "grammarEx": 8, "outlineEx": 4, "boss": 10 }
    }
  ]
}
```

### 4.2. `data/band45/uXX.json`
```json
{
  "schemaVersion": 1,
  "courseId": "complete-ielts-4-5",
  "id": "u01",
  "num": 1,
  "title": "Great places to be",
  "vi": "Nơi ở & Lối sống",
  "em": "🏙️",
  "targetBand": "4.0–5.0",
  "lesson": {
    "vocabulary": {
      "title": "Từ vựng & Paraphrase Nơi ở",
      "lessonName": "Complete IELTS 4–5 · Unit 1: Great places to be",
      "cards": [
        {
          "word": "access", "ipa": "/ˈæk.ses/", "pos": "n [U]", "posVi": "Danh từ không đếm được",
          "level": "B1", "register": "academic", "img": "🔑",
          "meaning": "quyền tiếp cận, sự truy cập",
          "usage": "...", "ieltsUse": "...", "pitfall": "...",
          "examples": [{ "en": "...", "vi": "..." }],
          "collocs": [{ "phrase": "gain access to", "vi": "..." }],
          "synonyms": ["entry", "availability"], "antonyms": [], "family": ["accessible (adj)"]
        }
      ],
      "exercises": [
        { "id": "u01-v1", "type": "match|mcq|fill|sort", "q": "...", "explanation": "..." }
      ]
    },
    "grammar": {
      "title": "Present simple, Present continuous & Plural nouns",
      "theory": [
        {
          "heading": "1. Present simple vs. Present continuous",
          "summary": "...",
          "rules": [
            { "label": "Stative verbs", "formula": "...", "good": "...", "bad": "..." }
          ],
          "tip": "..."
        }
      ],
      "exercises": [
        { "id": "u01-g1", "type": "spot|mcq|fill|sort", "q": "...", "explanation": "..." }
      ]
    },
    "writing": {
      "task": "task1",
      "subType": "pie_table",
      "title": "Task 1 · Biểu đồ tròn & Bảng số liệu",
      "minWords": 150,
      "timeMins": 20,
      "prompt": "...",
      "visual": { "chart": null, "table": { "headers": [], "rows": [] }, "diagramSteps": [] },
      "analysis": [
        { "label": "Loại đề & Thì", "detail": "..." }
      ],
      "outlineExercises": [
        { "id": "u01-w1", "type": "order|sort|mcq", "q": "...", "explanation": "..." }
      ],
      "modelAnswer": {
        "wordCount": 165,
        "paragraphs": [
          { "role": "Introduction", "text": "...", "highlights": [{ "phrase": "...", "note": "..." }] }
        ]
      },
      "checklist": ["..."]
    },
    "boss": {
      "title": "Boss Fight Unit 1",
      "passRate": 0.7,
      "items": []
    }
  }
}
```

### 4.3. `data/band45/writing-ref.json`
- `usefulLanguage`: 7 nhóm chức năng chuẩn Band 4–5 (`Opinions`, `Other opinions`, `Reasons & Examples`, `Adding ideas`, `Comparing & Contrasting`, `Personal experience`, `Concluding`) + nhóm bổ sung `Task 1 Trends & Process` (từ Unit 7 & Unit 9 + Cambridge Vocab U23–24). Mỗi cụm có ví dụ mẫu + nghĩa tiếng Việt + nút chạm chép nhanh.
- `checklists`: Bộ tiêu chí chấm điểm chuẩn Task 1 (150+ từ, 20 phút) và Task 2 (250+ từ, 40 phút) dùng chung cho toàn khóa học.

### 4.4. Lưu tiến độ trong IndexedDB (`meta['band45']`)
```json
{
  "migratedFromSprint": true,
  "done": {
    "u01:vocab": { "best": 8, "total": 8, "pass": true, "ts": 1796990000000 },
    "u01:grammar": { "best": 8, "total": 8, "pass": true, "ts": 1796990000000 },
    "u01:writing": { "best": 4, "total": 4, "pass": true, "ts": 1796990000000 },
    "u01:boss": { "best": 9, "total": 10, "pass": true, "ts": 1796990000000 }
  },
  "fc": { "u01": { "access": true } },
  "srsUnits": { "u01": true, "u02": true, "u03": true, "u04": true },
  "writingDrafts": { "u01": { "text": "...", "checks": [0, 1], "ts": 1796990000000 } }
}
```

---

## 5. Phases

### Phase 20A (`v1.66.0`) — Kiến trúc Ôn Tập Trung Band 4–5 + Writing Reference + Seed Data Unit 1–4
- **Task 20A.1**: Tạo `data/band45/index.json` (đủ metadata 10 Units, `u01–u04 ready: true`, `u05–u10 ready: false` chờ 20B) + `data/band45/writing-ref.json` (Useful Language 8 nhóm + Checklist Task 1/2).
- **Task 20A.2**: Xây dựng seed data hoàn chỉnh `data/band45/u01.json` → `u04.json` (di trú & nâng cấp 113 thẻ từ sâu từ `sprint-u14-vocab.json`, bổ sung Grammar Theory chuẩn đối chiếu Cambridge Grammar, bài tập Vocab/Grammar/Boss, Writing Studio có bảng/biểu đồ + dàn bài tương tác + bài mẫu highlight + checklist).
- **Task 20A.3**: Xây dựng engine `js/band45.js` + CSS responsive mobile/tablet/desktop (`styles.css`): Hub 10 Units + Writing Reference Drawer + 4 tab trong mỗi Unit (Từ vựng · Ngữ pháp · Viết · Boss Fight) + tích hợp `analyzeWriting()` & `openGeminiGrader()` + nút đồng bộ SRS theo từng Unit.
- **Task 20A.4**: Thay thế toàn bộ điểm gắn "Ôn Cấp Tốc U1–4" (`app.js`, `js/today-ui.js`, `js/migrate.js`, `sw.js` bump version) + migrate tiến độ cũ `sprintU14` → `band45` + viết & chạy Playwright test `tests/band45.mjs` + `tests/smoke.mjs`.

### Phase 20B (`v1.67.0`) — Seed Data đầy đủ Unit 5–10 & Hoàn thiện Khóa học 10 Units
- **Task 20B.1**: Biên soạn seed data hoàn chỉnh `data/band45/u05.json`, `u06.json`, `u07.json` (Animal world, Being human, Literacy skills — ~90 thẻ từ sâu 8 chiều, Grammar Theory C/U nouns & Conditionals & Trend Prepositions/Nominalisation, Writing Studio 2 biểu đồ / Opinion / Line Graph + Boss Fight).
- **Task 20B.2**: Biên soạn seed data hoàn chỉnh `data/band45/u08.json`, `u09.json`, `u10.json` (Tourist attractions, Every drop counts [The Passive + Task 1 Diagram], Building design [Modal Verbs + Commas + Task 2 Discuss Both Views] — ~90 thẻ từ sâu 8 chiều + Boss Fight).
- **Task 20B.3**: Bật `ready: true` cho toàn bộ 10 Units trong `data/band45/index.json`, đăng ký cache offline trong `sw.js`, cập nhật tài liệu (`docs/SPEC.md`, `CHANGELOG.md`), chạy full suite Playwright kiểm thử cả 10 Units.

---

## 6. Open Questions
- Không còn câu hỏi mở. Toàn bộ Data Schema và phạm vi 2 Phase đã được người dùng phê duyệt.

## 7. Action Items
- Chuyển sang `/vp-evolve` để đăng ký Phase 20A (`v1.66.0`) & Phase 20B (`v1.67.0`) vào `ROADMAP.md` / `TRACKER.md`, sau đó chạy `/vp-auto` để triển khai lần lượt Phase 20A (Unit 1–4 + Engine + Writing Reference) và Phase 20B (Unit 5–10).

## 8. Project meta intake (FEAT-009)
- Đã tồn tại cấu hình dự án tại `.viepilot/PROJECT-META.md` → bỏ qua bước thu thập hồ sơ mới theo mặc định.
