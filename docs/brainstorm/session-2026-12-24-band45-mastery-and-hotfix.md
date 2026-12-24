# Brainstorm Session: Nâng cấp Kho bài Band 4–5 lên chuẩn Band 7.0+ (Đối chiếu 2 PDF Gốc) & Kế hoạch Vá Điểm nóng (`Phase H1`)

- **Date:** `2026-12-24`
- **Status:** Scope Locked — Approved by User (`A1: 41A–41D + tách 41E`, `A2: Bám sát 100% giáo trình PDF & biên soạn mới chuẩn 7.0+ an toàn bản quyền`, `A3: Pet D3 không chết`, `A4: Chạy H1 trước rồi nối tiếp 41A–41D`)
- **Workflow Version:** `2.19.0`
- **Branch:** `codex/ielts-team` (gốc `baa0b35` · `v3.25.0` · `ielts-v199`)
- **Tài liệu nguồn đối chiếu trực tiếp:**
  - `D:\Private\Projects\doc-for-ielts-moi-ngay\COMPLETE IELTS (BAND 4-5) - STUDENT'S BOOK.pdf` (`191` trang scan, lệch `PDF p. = Book p. - 7`)
  - `D:\Private\Projects\doc-for-ielts-moi-ngay\COMPLETE IELTS (BAND 4-5) - WORKBOOK.pdf` (`78` trang scan, lệch `PDF p. = Book p. - 5`)
- **Đội AI tham gia nghiên cứu phiên này (chế độ chỉ đọc):**
  - **Antigravity (`Gemini Neon High`)**: Trưởng nhóm, dựng contact sheets PyMuPDF cho 269 trang scan, kiểm chứng trực tiếp Reference pages & hợp nhất kế hoạch.
  - **Antigravity Subagent (`Gemini Flash` × 2 luồng song song)**: Đối chiếu trực quan từng trang **Units 1–5** và **Units 6–10 + References + Practice Test** của cả Student's Book & Workbook với `data/band45/u01..u10.json`, `writing-ref.json`, `practice-test.json`.
  - **Antigravity Subagent (`Gemini Pro`)**: Thiết kế kiến trúc mô-đun Band 4–5 → Band 7.0+ (`Sentence Lab`, `Free Writing`, `Dual Task 1/Task 2`, `Speaking Studio`, nâng cấp `js/write-check.js`).
  - **Claude Code CLI (`claude-sonnet-5-5`, `--permission-mode plan`)**: Lập Hợp đồng sửa lỗi điểm nóng (`Phase H1: 3.25.0 → 3.25.1`) & Bảng Khóa tệp `1 file = 1 chủ`.
  - **Codex CLI (`gpt-6-luna`, còn `17%` quota)**: Không tiêu tốn quota trong bước brainstorm; chỉ dự kiến giao **1 việc siêu nhẹ (~5 dòng)** ở `Phase H1` (hoặc chuyển Antigravity nếu xuống `< 16%`).

---

## 1. Kết quả Đối chiếu Nghiêm ngặt 2 PDF Gốc vs `data/band45/` Hiện tại

### 1.1. Tổng quan lỗ hổng mang tính hệ thống (10/10 Units)

| Nhóm nội dung trong 2 PDF gốc | Hiện trạng `data/band45/` (`v3.25.0`) | Mức độ thiếu hụt |
|---|---|---|
| **Student's Book · Reading & Listening** | Đủ 10/10 Units (U1–U6: 2 bài đọc; U7–U10: 1 bài đọc; đủ 10 bài nghe kèm audio & transcript) | ✅ Tốt (chỉ thiếu vài bài warm-up/matching từ đồng nghĩa đầu bài) |
| **Student's Book · Speaking (Parts 1, 2, 3)** | **0/10 Units** (`lesson.speaking` chưa tồn tại!) | 🔴 **Thiếu 100%** (`SB p.5–6, 13, 24–25, 33–34, 44, 54, 65–66, 75–76, 86–87, 95–96`) |
| **Student's Book · Pronunciation Syllabus** | Chỉ còn 1 câu MCQ rời trong Boss Fight mỗi Unit | 🔴 **Thiếu ~90%** (`Sentence stress 1/2/3`, `Verbs + -ed`, `Word stress 1/2`, `Chunking 1/2`, `Intonation 1/2`) |
| **Student's Book · Speaking Reference** (`SB p.101–104`) | Chưa có `speaking-ref.json` | 🔴 **Thiếu 100%** (4 trang: Part 1/2/3 Useful Language, 4 tiêu chí chấm Speaking, tips phòng thi) |
| **Student's Book · Writing Reference** (`SB p.105–112`) | `writing-ref.json` chỉ lấy 1 trang Useful Language + Checklist | 🟠 **Thiếu 7 bài mẫu có chú thích & biểu đồ** (`SB p.105–110`: Nepal pie+table, iPhone sales, Dubai weather, Earthquake buildings, Travel Adv/Disadv, Water control, Endangered animals) + rubric `p.112` |
| **Student's Book · Language Reference** (`SB p.113–124`) | Chưa có drawer tra cứu riêng; chỉ tóm lược một phần trong `grammar.theory` | 🟠 **Thiếu bảng Word Formation / POS / Prefixes-Suffixes (`p.116, 118, 120`), Contrast Linkers & Commas (`p.122`), Bảng Động từ bất quy tắc (`p.124`)** |
| **Student's Book · Vocabulary & Collocations / Reviews** | 28–32 thẻ/Unit (U2: 71 thẻ) | 🟠 **Thiếu** collocations/giới từ bài `SB p.5` (U1), bài tập Word-class/Affixes (`p.16, 30, 45`), `percent vs percentage` (`p.8`), 10 trang **Vocabulary & Grammar Review** (`p.19–20, 39–40, 59–60, 79–80, 99–100`) và ~15–20 mục lẻ trong Word Lists (`p.125–134`) |
| **Student's Book · Writing (Task 1 & Task 2)** | Mỗi Unit chỉ có **1 dạng** (Unit lẻ: Task 1; Unit chẵn: Task 2), mục tiêu Band 4.5–5.5 | 🟠 **Thiếu** đề viết thứ 2 ở nhiều Unit (`SB p.18, 38, 58, 78, 98`), thiếu **so sánh 2 sơ đồ Unit 9** (`SB p.89` *Swing basket vs Rope and bucket*), thiếu **bài tập chuẩn hoá câu** (`percent/percentage`, `There is/are`, `prepositions`), và **chưa có lộ trình viết câu + viết tự do + song song Task 1 & 2 chuẩn Band 7.0+** |
| **Workbook Units 1–10** (`WB p.1–60`, scripts `p.65–69`, key `p.74–78`) | **Thiếu ~98%** (chỉ có 2 câu dàn ý mượn *Edinburgh* ở U1) | 🔴 **Kho bài bổ trợ cực giàu chưa khai thác:** `15` bài Đọc thêm, `10` bài Nghe thêm + scripts, `10` bộ bài tập POS/Collocations/Key Vocab/Spelling/Grammar error-correction, `10` đề Viết kèm bài mẫu ở `WB p.74–78` |
| **Practice Test** (`SB p.135–145+`) | Đủ 40 câu Listening + 40 câu Reading | 🟡 Thiếu phần **Practice Test Writing & Speaking** (cần kiểm tra `SB p.145+`) |

### 1.2. Bản đồ đối chiếu chi tiết 10 Units (SB + WB)

| Unit | Chủ đề | SB PDF (Units + Review) | WB PDF (Unit + Key) | Mục Speaking & Pronunciation gốc SB (Thiếu 100%) | Mục Writing gốc SB + Đề bổ sung WB/SB |
|---|---|---|---|---|---|
| **U1** | Great places to be | `p.1–9` + Rev `p.19` | `p.1–6` | **Part 1:** Home, city/village, likes/dislikes (8 cụm cảm xúc) · **Pron:** *Sentence stress 1* (`p.5–6`) | SB: New Zealand pie/bar + `percent/percentage` (`p.7–9`); WB: Edinburgh pie & Casuarina Beach bar (`p.5–6`) |
| **U2** | People's lives | `p.10–18` + Rev `p.20` | `p.7–12` | **Part 1:** Childhood & school (Past simple) · **Pron:** *Verbs + `-ed`* `/t/ /d/ /ɪd/` (`p.13–14`) | SB: Large families + **Alt Task 2:** Small community vs city (`p.18`); WB: Staying in one place vs moving (`p.11–12`) |
| **U3** | Getting from A to B | `p.21–29` + Rev `p.39` | `p.13–18` | **Part 2:** A journey you made / learned sth new · **Pron:** *Word stress 1* (`p.24–25`) | SB: US city & Houston commuters table/bar (`p.27–28`); WB: Train/Bus/Taxi/Car time & cost (`p.17–18`) |
| **U4** | It was all new once | `p.30–38` + Rev `p.40` | `p.19–24` | **Part 2:** An electronic device you use often · **Pron:** *Chunking 1* (`p.33–34`) | SB: Electronic inventions vs health + **Alt Task 2:** Modern communication (`p.38`); WB: Simple inventions & Internet (`p.23–24`) |
| **U5** | Animal world | `p.41–49` + Rev `p.59` | `p.25–30` | **Part 1 & 2:** Animals + A place to see interesting animals · **Pron:** *Sentence stress 2* (`p.44`) | SB: Nboro Reserve + US honeybees 2 charts (`p.47–48`); WB: Westhaven fish & fishing boats (`p.29–30`) |
| **U6** | Being human | `p.50–58` + Rev `p.60` | `p.32–36` + `p.74` | **Part 3:** Memory, sleep & remembering methods · **Pron:** *Intonation 1* (`p.54–55`) | SB: Hard work vs talent + **Alt Task 2:** TV talent shows (`p.58`); WB: Happiness & money (`p.35–36`) |
| **U7** | Literacy skills | `p.61–69` + Rev `p.79` | `p.37–42` + `p.75` | **Part 2 & 3:** A book/article for studies + Adults/children reading · **Pron:** *Word stress 2* (`p.65–66`) | SB: Starmouth library + 6 biểu đồ mẫu (`p.66–69`); WB: Borderline bookshop & book clubs (`p.40–41`) |
| **U8** | Tourist attractions | `p.70–78` + Rev `p.80` | `p.43–48` + `p.76` | **Part 1 & 2:** Your city + Holiday you enjoyed / Perfect holiday · **Pron:** *Chunking 2* (`p.75–76`) | SB: All-inclusive resorts + **Alt Task 2:** Negative effects of tourism (`p.78`); WB: Travel & culture (`p.46–47`) |
| **U9** | Every drop counts | `p.81–89` + Rev `p.99` | `p.49–54` + `p.77` | **Part 2 & 3:** Activity in/near water + Water sports & attitudes · **Pron:** *Intonation 2* (`p.86–87`) | SB: Water Filter Assembly + **2-diagram comparison:** *Swing basket vs Rope and bucket* (`p.89`); WB: Solar still & Hydro/Wave (`p.53–54`) |
| **U10** | Building design | `p.90–98` + Rev `p.100` | `p.55–60` + `p.78` | **Part 2 & 3:** A building you enjoyed + Architects vs builders · **Pron:** *Sentence stress 3 (contrast)* (`p.95–96`) | SB: Durable vs cheap buildings + **Alt Task 2:** Impressive buildings vs schools/hospitals (`p.98`); WB: Modern vs older buildings (`p.59`) |

---

## 2. Thiết kế Nâng tầm Band 4–5 → Band 7.0+ (Gắn chặt từng Unit)

Mục tiêu sư phạm: Người học **không chỉ học thuộc từ lẻ**, mà đi trọn **chuỗi sản sinh ngôn ngữ (Output Pipeline)** ngay trong mỗi Unit để chạm chuẩn **IELTS Band 7.0+ (TA/TR · CC · LR · GRA · FC/PR)**:

```
Từ vựng Unit (POS + Collocation + Word Family)
   ↓
[1] Xưởng Lập Câu (Sentence Lab — 3 tầng)
    • Tầng 1 · Câu đơn chuẩn: Ghép POS (N + V + Adj + Adv + Prep) + Collocation Unit đúng giới từ/thì
    • Tầng 2 · Câu ghép & Câu phức: Liên kết 2–3 từ Unit bằng Mệnh đề quan hệ (which/where), Nhượng bộ (Although/Whereas/Despite), Nguyên nhân–Hệ quả, Mệnh đề phân từ (V-ing/V-ed), Danh từ hoá (Nominalisation)
    • Tầng 3 · Câu Band 7.0+ giàu ý nghĩa & cảm xúc: Hedging học thuật (tend to, arguably, largely), trạng từ đánh giá sắc thái (remarkably, undeniably, profoundly), nâng cấp trực tiếp Band 5.0 → Band 7.5 có phân tích từng từ loại
   ↓
[2] Viết Tự Do & Xây Luận Điểm (Free Writing + PEEL Idea Builder)
    • Kết nối 5–8 từ vựng của chính Unit thành 1 đoạn văn mạch lạc (90–130 từ)
    • Khung phát triển luận điểm PEEL: Point (Luận điểm) → Explain (Giải thích cơ chế) → Example (Dẫn chứng cụ thể) → Link / Impact (Hệ quả & cảm xúc/sắc thái)
    • Đếm trực tiếp từ Unit đã dùng (`matchWord`), chấm kỹ thuật cục bộ 4 tiêu chí + gợi ý nâng cấp Band 7.0+
   ↓
[3] Song song Writing Task 1 & Task 2 cho MỌI Unit (Dual Writing Studio)
    • Giữ nguyên đề chính từ Student's Book/Workbook + bổ sung Đề song hành (Unit lẻ thêm Task 2 cùng chủ đề; Unit chẵn thêm Task 1 có biểu đồ SVG/bảng/sơ đồ cùng chủ đề)
    • Bổ sung bài mẫu Band 7.0+ đối chiếu song song với bài mẫu Band 5.0 (chạm từng cụm highlight xem lý do đạt Band 7+ theo TA/TR, CC, LR, GRA)
    • Bổ sung kho đề Workbook & Alt Prompts của từng Unit + nâng cấp Writing Reference (7 bài mẫu chú thích từ `SB p.105–110`) & Language Reference (Word Formation/POS/Linkers/Irregular Verbs từ `SB p.113–124`)
   ↓
[4] Xưởng Luyện Speaking theo Unit (Speaking Studio · Part 1 · 2 · 3 + Pronunciation)
    • Bám sát đúng câu hỏi Part 1/2/3 & trọng tâm Pronunciation của Student's Book từng Unit (`Sentence stress`, `-ed`, `Word stress`, `Chunking`, `Intonation`) + Speaking Reference (`SB p.101–104`)
    • Bộ cụm diễn đạt tự nhiên, giàu cảm xúc & sắc thái Band 7.0+ (`expressions7`: hedging, nuance, idiomatic collocations)
    • Ghi âm / nhận dạng giọng nói trực tiếp (`js/speech.js`), đếm giờ chuẩn phòng thi (Part 2 có 1 phút chuẩn bị + 1,5–2 phút nói), tự động chấm số từ vựng Unit đã nói ra (`matchWord`) + nút gửi **Gemini Live Speaking** (`openGeminiSpeaking`)
```

### 2.1. Kiến trúc Module & Dữ liệu Tương thích ngược 100%

Không làm phình [js/band45.js](file:///d:/Private/Projects/ielts-moi-ngay/js/band45.js) (`2.017` dòng) và không làm nặng `u01..u10.json`:
- **3 module JS mới (tách biệt trách nhiệm, lazy-import từ `js/band45.js`):**
  1. `js/b45-sentence-lab.js` — Xưởng Lập Câu 3 tầng (POS slot builder, Word-Family combiner, Band 5 → 7.5 upgrade diffs, kiểm tra cục bộ `mustInclude` + cấu trúc câu phức/sắc thái).
  2. `js/b45-writing-pro.js` — Bộ chuyển chế độ trong tab Viết (`Xưởng Câu` | `Viết Tự Do PEEL` | `Task 1` | `Task 2` | `Bài tập WB`), hiển thị song song Band 5 vs Band 7.0+, gọi bộ đánh giá cục bộ nâng cấp.
  3. `js/b45-speaking.js` — Tab mới `🗣️ Nói` trong mỗi Unit (Pronunciation drills + Part 1 + Part 2 Cue Card + Part 3 + Band 7.0+ Expressions), tái sử dụng `js/speech.js` & `window.__spTest` seam, export `stopB45Mic()` nối vào `BAND45.resetBand45()` (`app.js:142`).
- **Tệp dữ liệu lazy-load mới (giữ nguyên `u01..u10.json` cho tải nhanh):**
  - `data/band45/u01-pro.json` … `u10-pro.json`: `sentenceLab`, `freeWriting`, `writingCompanion` (Task 1/Task 2 song hành), `primaryUpgrade` (bài mẫu Band 7.0+ & bảng nâng cấp), `wbExtras` (collocations/POS/spelling/review/WB prompts từ SB+WB).
  - `data/band45/u01-speak.json` … `u10-speak.json`: `pronunciation`, `expressions7`, `part1`, `part2`, `part3` đối chiếu chuẩn Student's Book + nâng cấp Band 7.0+.
  - `data/band45/speaking-ref.json` (từ `SB p.101–104`) & `data/band45/language-ref.json` (từ `SB p.113–124`: POS/Word Formation/Linkers/Commas/Irregular verbs) + mở rộng `writing-ref.json` thêm 7 bài mẫu chú thích (`SB p.105–110`).
- **Nâng cấp `js/write-check.js` (100% cục bộ, minh bạch "ước tính"):**
  - Trả về 4 chỉ số con `criteria: { ta, cc, lr, gra }` (0–100), nhận diện mệnh đề quan hệ/nhượng bộ/phân từ/bị động/danh từ hoá, đếm `unitCards` đã dùng, phát hiện hedging/sắc thái đánh giá/chiều sâu lập luận PEEL, hỗ trợ `mode: 'sentence'`, truyền đúng mục tiêu `Band 7.0+` vào `buildGeminiPrompt()`, sửa nhãn cũ `"Sao chép gửi Claude"` (`L192`).
- **Tiến độ & Chống farm (`meta['band45']`):**
  - Chỉ bổ sung khoá phụ `slab`, `fw`, `wcomp`, `spk` — giữ nguyên 100% `done`, `fc`, `wm`, `vstep`, `srsUnits`, `writingDrafts` (không cần migration phá vỡ).
  - 0 EXP khi xem bài mẫu/so sánh Band 5→7.5/tra từ/nghe TTS; chỉ cộng thưởng qua `ctx.onQuestDone` / `ctx.onWritingSubmit` khi hoàn tất đủ 3 tầng câu, nộp bài đạt đủ số từ + tối thiểu 5 từ Unit, hoặc nói đủ thời lượng tối thiểu (`minSec`).

---

## 3. Kế hoạch Thực thi Hợp nhất (Vá Điểm nóng trước → Nâng cấp Band 7.0+ sau)

### Nguyên tắc điều phối đa AI Model (Bảo vệ Quota Codex `17%`)
- **Antigravity (`Gemini Neon High`) — Tech Lead & Integrator:** Điều phối, cập nhật bản phát hành/SW/docs, kiểm định giao diện đa thiết bị (`390×844`, tablet, desktop) và chạy test cuối.
- **Antigravity Subagent (`Pro`) — Core Engineer (chủ lực thay Codex):** Triển khai mã nguồn lõi (`app.js`, `js/anti-cheat.js`, `js/db.js`, `js/band45.js`, `js/b45-*.js`, `js/write-check.js`, `js/pet-world.js`, `js/world3d.js`, `api/dict.js`).
- **Antigravity Subagent (`Flash`) — High-Accuracy PDF Extractor & Data Builder:** Render độ phân giải cao (`160–200 dpi`) đúng từng trang SB/WB mục tiêu và trích xuất/biên soạn dữ liệu `uXX-pro.json`, `uXX-speak.json`, `speaking-ref.json`, `language-ref.json` (kèm script validator kiểm JSON/số từ/POS/matchWord 100%).
- **Claude Code CLI (`claude-sonnet-5-5`, 7d `93%`) — Principal Reviewer & Security Gate (Vị trí 3):** Chỉ đọc diff độc lập theo tiêu chí (`APPROVED`/`REJECTED`), ưu tiên chống mất dữ liệu IndexedDB, race condition, XSS, SW cache và luật chống farm.
- **Codex CLI (`gpt-6-luna`, còn `17%` quota) — Nhiệm vụ siêu nhẹ duy nhất:** Chỉ giao **1 tệp nhỏ nhất** (`js/srs.js` — export `SKIP_WORDS` ~5 dòng) ở `Phase H1` *(nếu lúc chạy thực tế quota `< 16%` thì chuyển hẳn sang Antigravity, giữ nguyên đóng băng Codex theo Hiến chương)*.
- **OpenCode Free:** Chỉ dùng (nếu cần) cho dữ liệu công khai thuần túy qua `opencode-free.mjs` (không bao giờ gửi tệp bảo mật/lõi).

---

## 4. Lộ trình Phases (`## Phases`)

### Phase H1 (`v3.25.1` · `ielts-v200`) — Vá khẩn cấp Điểm nóng `/vp-audit` & Đồng bộ Tài liệu
> **Bắt buộc làm trước** để dọn sạch lỗi crash, lỗi mất thưởng do race condition và lỗi rò GPU/timer trước khi mở rộng Band 4–5.

| Task | Chủ sở hữu (1 file = 1 chủ) | Tệp khóa | Nội dung & Tiêu chí nghiệm thu |
|---|---|---|---|
| **H1.1** | **Codex (`gpt-6-luna`, nhẹ)** *(hoặc Antigravity nếu `<16%`)* | `js/srs.js` | Export `SKIP_WORDS` (`L207`) để vá `ReferenceError` ở `cmatch`. |
| **H1.2** | **Antigravity / Pro** | `js/anti-cheat.js`, `js/db.js`, `api/dict.js` | Serialise `recordSeal()` bằng `updateMeta()` chống race mất thưởng; thêm `t.onabort` + reset `dbp=null` trong `js/db.js`; chỉ đặt `s-maxage=86400` khi `api/dict.js` trả kết quả thành công có dữ liệu (`no-store` khi lỗi/rỗng). |
| **H1.3** | **Antigravity / Pro** | `app.js`, `js/band45.js`, `js/pet-world.js`, `js/world3d.js` | Import `SKIP_WORDS` trong `cmatch`; bọc `try/finally` cho `render()` (`L171–174`); dọn timer/MediaRecorder trong `go()`; sửa tham số `cardToolsHTML`/`deepCardSectionsHTML` & `esc(deepCard.img)` ở `js/band45.js:1944–1949`; dọn `scene.traverse` + `forceContextLoss()` + `indoor?.dispose()` + bỏ `shadowMap.needsUpdate` mỗi 2 frame ở `js/pet-world.js`; sửa `#wHp` early-return & giới hạn `root.__dbg` theo localhost ở `js/world3d.js`. |
| **H1.4** | **Antigravity (Config & Docs)** | `vercel.json`, `tools/build-protected.mjs`, `requirements.txt`, `tests/hotfix-h1.mjs` | Bỏ `https://esm.sh` khỏi CSP; giữ nguyên comment bản quyền `index.html:12` khi build; ghim bản cứng `edge-tts==...`; viết unit test hồi quy cho `recordSeal` đồng thời, `cmatch`, `db.tx` abort, `api/dict` cache header, `band45` card escape. |
| **H1.5** | **Claude Code (`Sonnet`)** → **Antigravity (Release)** | Review chỉ đọc → `package.json`, `js/balance.js`, `sw.js`, `CHANGELOG.md`, `ROADMAP.md`, `HANDOFF.json`, `HANDOFF.md`, `ARCHITECTURE.md` | Claude Sonnet kiểm định độc lập `APPROVED`; chạy `npm run build:prod` + `npm run test:all` + Playwright smoke/band45/petworld đạt 100%; đồng bộ Tier 1–2 (`v3.25.1` / `ielts-v200`). |

---

### Phase 41A (`v3.26.0` · `ielts-v201`) — Nền tảng Band 7.0+ (`write-check` + References từ PDF + Pilot Unit 1)
- **Tác vụ 41A.1:** Trích xuất độ phân giải cao các trang Reference từ Student's Book (`SB p.101–112`, `p.113–124`) → tạo `data/band45/speaking-ref.json`, `data/band45/language-ref.json` (POS/Word Formation/Linkers/Commas/Irregular Verbs), và nâng cấp `data/band45/writing-ref.json` (thêm 7 bài mẫu chú thích & rubric Band 7.0+).
- **Tác vụ 41A.2:** Nâng cấp `js/write-check.js` hỗ trợ đánh giá cục bộ 4 tiêu chí (`TA/TR`, `CC`, `LR`, `GRA`), `mode: 'sentence'`, kiểm tra `unitCards` + cấu trúc phức + hedging/cảm xúc + PEEL, và mục tiêu `Band 7.0+` cho Gemini Grader; mở rộng `posVi()` hỗ trợ `prep`/`conj`.
- **Tác vụ 41A.3:** Trích xuất kỹ lưỡng Unit 1 từ `SB p.1–9, 19` + `WB p.1–6` → biên soạn chuẩn mẫu `data/band45/u01-pro.json` & `data/band45/u01-speak.json` (bổ sung collocations/prepositions `SB p.5`, `percent/percentage`, Sentence Lab 3 tầng, Free Writing PEEL, Writing Task 2 song hành + nâng cấp Task 1 lên Band 7.0+, Speaking Part 1–2–3 + Pronunciation *Sentence stress 1*).
- **Tác vụ 41A.4:** Viết bộ kiểm thử dữ liệu & logic `tests/b45-pro.mjs` (xác thực schema, kiểm tra không vỡ `meta['band45']`, kiểm thử `analyzeWriting` Band 7.0+).

### Phase 41B (`v3.27.0` · `ielts-v202`) — Xây dựng Động cơ UI: Xưởng Lập Câu · Viết Tự Do · Song song Task 1/2
- **Tác vụ 41B.1:** Xây dựng `js/b45-sentence-lab.js` (Xưởng Lập Câu 3 tầng: ghép POS + Collocation → Câu đơn → Câu ghép/phức → Câu Band 7.0+ giàu cảm xúc & sắc thái, kèm so sánh Band 5 → 7.5 và tra từ chạm-là-hiện).
- **Tác vụ 41B.2:** Xây dựng `js/b45-writing-pro.js` (chuyển đổi mượt giữa `Xưởng Câu` · `Viết Tự Do PEEL` · `Task 1` · `Task 2` trong tab Viết; gắn Language Reference & Writing Reference nâng cấp; đếm từ Unit sống + đánh giá 4 tiêu chí cục bộ).
- **Tác vụ 41B.3:** Nối vào `js/band45.js` + `app.js` (thưởng chống farm `slab`/`fw`/`wcomp`), cập nhật `styles.css` (responsive `390×844` / tablet / desktop), kiểm thử Playwright `tests/b45-writing-pro-play.mjs` + Claude Sonnet review.

### Phase 41C (`v3.28.0` · `ielts-v203`) — Xây dựng Động cơ UI: Speaking Studio Unit (Part 1 · 2 · 3 · Pronunciation)
- **Tác vụ 41C.1:** Xây dựng `js/b45-speaking.js` (Pronunciation drills có nghe mẫu TTS, Part 1, Part 2 Cue Card có đồng hồ chuẩn bị 60s + nói 1,5–2 phút, Part 3 Discussion, thẻ cụm diễn đạt tự nhiên/cảm xúc Band 7.0+, tích hợp `Speaking Reference` drawer).
- **Tác vụ 41C.2:** Tích hợp `js/speech.js` (nhận dạng giọng nói + fallback ghi âm nghe lại), đếm từ vựng Unit đã nói ra (`matchWord`), kết nối `openGeminiSpeaking()`, nối `stopB45Mic()` vào `BAND45.resetBand45()` và thưởng chống farm `spk`.
- **Tác vụ 41C.3:** Kiểm thử Playwright `tests/b45-speaking-play.mjs` (cả nhánh SR qua `window.__spTest` lẫn nhánh ghi âm dự phòng), xác minh 0 rò micro/timer khi chuyển tab + Claude Sonnet review.

### Phase 41D (`v3.29.0` · `ielts-v204`) — Phủ nội dung toàn bộ Units 2–10 từ 2 PDF (SB + WB) & Hoàn thiện Offline PWA
- **Tác vụ 41D.1 (Đợt 1 — Units 2, 3, 4, 5):** Render high-DPI các trang Speaking, Writing, Vocab/Collocations, Review & Workbook U2–U5 → tạo `u02..u05-pro.json` & `u02..u05-speak.json` (phân song song cho các luồng Gemini Flash + validator tự động + Tech Lead kiểm tra học thuật Band 7.0+).
- **Tác vụ 41D.2 (Đợt 2 — Units 6, 7, 8, 9, 10):** Render high-DPI các trang Speaking, Writing (bao gồm **U9 so sánh 2 sơ đồ** `SB p.89`), Review & Workbook U6–U10 → tạo `u06..u10-pro.json` & `u06..u10-speak.json`.
- **Tác vụ 41D.3 (Bổ sung Workbook Reading/Listening/Practice Test Writing-Speaking — tùy chọn theo quyết định người dùng):** Tích hợp gói luyện thêm từ Workbook (`WB p.1–60`) và Practice Test Writing/Speaking (`SB p.145+`).
- **Tác vụ 41D.4:** Cập nhật `data/band45/index.json`, khai báo đầy đủ vào `sw.js` `ASSETS` + kiểm tra tự động 100% file tồn tại, chạy `npm run build:prod`, `npm run test:all` và bộ Playwright đầy đủ trên `390×844` + `1024×1366` + `1440×900`, Claude Sonnet review cuối.

---

## 5. Câu hỏi Mở cần Người dùng Chốt trước khi khóa Scope (`/vp-evolve` → `/vp-auto`)

1. **D-1 · Phạm vi bổ sung nội dung Workbook (`WB p.1–60`):**
   - **(Khuyến nghị — Gọn & Trọng tâm):** Bổ sung toàn bộ **Speaking + Pronunciation + Speaking/Writing/Language Reference + Collocations/POS/Word Formation + Đề Writing & bài tập lỗi chính tả/ngữ pháp cốt lõi** từ cả SB & WB vào `u01..u10-pro/speak.json`; riêng `15` bài Đọc thêm & `10` bài Nghe thêm trong Workbook tách thành Phase `41E` (tùy chọn sau) để không làm phình kích thước dữ liệu quá nhanh.
   - **Hay làm trọn gói 100%** (gồm cả `15` bài Đọc thêm & `10` bài Nghe thêm từ Workbook ngay trong đợt này)?
2. **D-2 · Nguyên tắc bản quyền khi trích xuất nội dung mới từ 2 PDF (do app triển khai trên Vercel):**
   - **(Khuyến nghị):** Bám sát **100% khung kiến thức, từ vựng, chủ đề, dạng bài, trọng tâm phát âm và cấu trúc câu hỏi** của 2 cuốn PDF, nhưng **biên soạn mới lời dẫn, câu luyện tập, biểu đồ song hành và bài mẫu Band 7.0+** (nhất quán với `session-2026-12-11` & an toàn khi deploy công khai).
   - **Hay chép nguyên văn** bài đọc/đề viết từ PDF (chỉ nên dùng nếu xác định bản cá nhân)?
3. **D-3 · Hai quyết định mở từ `/vp-audit` (độc lập với Phase H1):**
   - **Thú cưng (`js/pet-engine.js`):** Giữ cơ chế "chết sau 24h & hồi sinh bằng Trường Sinh Linh Giá" (và sửa lại tài liệu `ROADMAP.md`), hay đổi code về đúng D3 *"nhẹ nhàng, không bao giờ chết"*?
   - **Tệp chuyển máy Zalo (`js/sync-file.js`):** Giữ PIN 6 số cho dễ nhập hay nâng lên mã/cụm mật khẩu dài hơn (8–10 ký tự) để chống brute-force offline?

---

## 6. Project meta intake (FEAT-009)
- Đã tồn tại cấu hình dự án tại `.viepilot/PROJECT-META.md` → bỏ qua bước thu thập hồ sơ mới theo mặc định.

## 7. Action Items
- Chờ người dùng xác nhận 3 quyết định mở (`D-1`, `D-2`, `D-3`) và duyệt thứ tự ưu tiên: **Phase H1 (Vá điểm nóng `v3.25.1`) → Phase 41A–41D (Band 4–5 → Band 7.0+ Mastery & đồng bộ 2 PDF)**.
- Sau khi chốt → chạy `/vp-evolve` để đăng ký Phase `H1` + `41A–41D` vào `.viepilot/ROADMAP.md` & `TRACKER.md`, rồi triển khai bằng `/vp-auto` với đội hình đa AI đã phân công (bảo vệ quota Codex `17%`).
