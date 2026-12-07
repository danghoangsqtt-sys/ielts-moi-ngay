<!-- crystallize_version: 3.12.2 -->
# IELTS Mỗi Ngày - Project Context

<domain_knowledge>
## What This System Does

PWA tĩnh chạy trên điện thoại giúp một người học ôn thi IELTS trong khoảng 1 năm (12/2026 → ~11/2027). App biến bài học trên lớp (Claude chuyển từ ảnh sang JSON) thành thẻ ôn ngắt quãng, game từ vựng, bài tập liên kết và bài luyện 4 kỹ năng. Động lực kiểu game (nhiệm vụ, vàng, nhân vật, chỉ số) chỉ phản ánh việc đã làm thật. App đo tiến bộ bằng kiểm tra đầu vào, 5 ải Band, thi thử, rồi xuất báo cáo dạng chữ để người học gửi Claude điều chỉnh lộ trình.

Nguồn đặc tả gốc: `docs/SPEC.md` (đặc tả 1.0, app v1.3). Lý do quyết định: `docs/brainstorm/session-2026-12-07.md`.

## Key Concepts

| Term | Definition |
|------|------------|
| Thẻ (card) | Một mục cần nhớ: từ vựng, collocation hoặc câu ngữ pháp; lưu ở kho `cards` |
| Bài học (lesson) | JSON Claude trả về từ ảnh bài: vocab, collocations, grammar, reading/listening, `bank` tuỳ chọn |
| Lặp lại ngắt quãng (SRS) | Bước học 1 và 10 phút, sau đó thang 1-3-7-14-30-60-120-240 ngày |
| `markWeak` | Sai ở bất kỳ đâu → thẻ về ôn hôm nay; quên 3 lần → tự đánh dấu từ khó |
| Bài tập liên kết | Điền từ vào đoạn, ghép collocation, viết câu nối chủ đề, xếp từ theo chủ đề |
| Kỹ năng trọng tâm | 2 kỹ năng yếu nhất theo kiểm tra đầu vào, thưởng x1,5 |
| Ải Band | 5 ải (4.0, 5.0, 5.5, 6.5, 7.5), 22 câu, qua khi đúng 70%, mở tuần tự |
| Band ước tính | Điểm app tự tính, luôn ghi "ước tính", không phải điểm thi thật |
| Báo cáo cho Claude | Văn bản sao chép gồm chỉ số, kết quả thi, 7 ngày gần nhất, từ hay sai |
| `bank` | Câu hỏi bổ sung cho bộ đề, cùng cấu trúc `data/tests.json` |

## Business Rules

1. EXP, chỉ số, vàng, kim cương chỉ được cộng khi người học làm xong việc. Không có nút tự tick hay tự cộng điểm.
2. Thưởng theo độ khó: Dễ 10 EXP/10 vàng; Vừa 20/25; Khó 45/60; Thử thách 90/120 + 1 kim cương. Kỹ năng trọng tâm x1,5.
3. Xong hết nhiệm vụ ngày: +1 rương, +100 vàng.
4. Chỉ số kỹ năng = điểm khởi đầu (kiểm tra đầu vào) + `1 + floor(sqrt(EXP_kỹ_năng / 6))`.
5. Thẻ mới luôn kèm 1 bài tập ngay sau thẻ.
6. App tự mở phần Ôn tập khi có thẻ đến hạn; nút "Học tiếp" luôn chỉ bước tiếp theo.
7. Kiểm tra đầu vào làm lại sau 30 ngày. Ải sau chỉ mở khi qua ải trước.
8. Không hứa thông báo đẩy trên iPhone khi chưa có Web Push server.

## Data Relationships

- `cards` ↔ bài học: mỗi thẻ gắn với bài nguồn; `texts` giữ bài đọc/nghe của bài học.
- `meta.log[ngày]` ghi số việc đã làm → nguồn cho nhiệm vụ, thành tích, báo cáo.
- `meta.hero.xp` (theo kỹ năng) + `meta.hero.base` (từ `meta.placement`) → chỉ số và hình nhân vật.
- `meta.tests` + `data/tests.json` + `meta.bankExtra` → ải Band và thi thử.
Chi tiết: `.viepilot/schemas/indexeddb-schema.md`.
</domain_knowledge>

<product_vision>
## Product vision & phased scope

### Project scope

Một người học, một máy, không tài khoản. Phát triển tiếp từ app v1.3 đang chạy: làm cho ổn định và kiểm thử được, rồi mở rộng nội dung kiểm tra, thêm tiêu chí Nói/Viết, khép vòng lặp với Claude. Máy chủ chỉ là lựa chọn ở phase cuối.

### Phase overview
| Phase | Goals | Key features |
|-------|-------|--------------|
| Phase 1 (v1.4) | Ổn định, kiểm thử, dễ bảo trì | Kiểm thử khói Playwright, `migrate()` + `schemaVersion`, thông báo bản mới, gom hằng số cân bằng, tách `app.js` thành module |
| Phase 2 (v1.5) | Bộ đề đủ lớn để không học thuộc | Bộ đề x3, Matching headings / Sentence completion / Form completion, không lặp câu đúng trong 14 ngày, `bank` theo bài |
| Phase 3 (v1.6) | Nói và Viết có tiêu chí | Writing Task 1/2 tự chấm 4 tiêu chí, Speaking Part 1/2/3 có giờ và ghi âm, báo cáo kèm bài viết |
| Phase 4 (v1.7) | Vòng lặp tuần với Claude | Nhập kế hoạch tuần JSON, lịch sử báo cáo + biểu đồ Band ước tính |
| Phase 5 (v2.0) | Tuỳ chọn, cần đồng ý chi phí | Web Push iPhone, đồng bộ nhiều máy, chấm Nói/Viết bằng API Claude, bộ hình nhân vật mới |

### Anti-goals & explicit non-scope

- Đăng nhập, nhiều người dùng, bảng xếp hạng.
- Đồng bộ đám mây, Web Push, chấm AI trong app (trước Phase 5 và trước khi người học đồng ý).
- Chế độ tối, framework, bước build.
- Hình ảnh, nhân vật, đề thi có bản quyền (MapleStory, anime, đề IELTS thật).
- Bất kỳ cơ chế cộng điểm không gắn với việc đã làm.

### Câu hỏi còn mở (chưa xác nhận)
| Câu hỏi | Giả định hiện tại |
|---|---|
| Band mục tiêu | 6.5 |
| Academic hay General | Academic |
| Số giờ học mỗi ngày | 1,5 giờ |
| Ngày thi | tháng 11/2027 |
| Máy chủ nhỏ cho Web Push / báo cáo tự động | chưa làm |
| Hình nhân vật: làm bộ mới khi nào | hướng đã chọn: nam, chibi pixel ngầu, nét mịn, tự vẽ (task 5.4); thời điểm chưa xác nhận |
</product_vision>

<conventions>
## Naming Conventions

### Code
- Hàm, biến: camelCase (`markWeak`, `weightedPick`, `viewToday`)
- Hằng số: UPPER_SNAKE_CASE (`DIFF`, `VERSION`, `ASSETS`)
- View: tiền tố `view` (`viewReview`, `viewShop`); dựng HTML: hậu tố `HTML` (`exerciseHTML`)
- File module (Phase 1): chữ thường, ngắn: `db.js`, `srs.js`, `games.js`, `economy.js`, `tests.js`, `views/*.js`

### Project Specific
- Chữ hiển thị: tiếng Việt, ngắn, giọng trực tiếp. Thuật ngữ IELTS giữ tiếng Anh (Band, Task 2, Part 1).
- Mỗi thay đổi tăng `VERSION` trong `sw.js` (`ielts-vN`).

## Code Patterns

### Preferred Patterns
- ES module gốc, không bundler.
- Ghi IndexedDB qua hàm `tx()` / `db()` sẵn có.
- Phần thưởng chỉ qua `award()` / `earn()` được gọi từ chỗ ghi nhận việc đã làm (`logAdd`, `finishTest`, `endGame`).
- Hằng số cân bằng ở một nơi (sau task 1.4).

### Anti-patterns to Avoid
- Thêm thư viện chạy trong app, CDN ngoài.
- Nút tick tay, nút cộng EXP/vàng.
- Xoá hoặc ghi đè khoá `meta` cũ khi đổi cấu trúc.
- Hứa thông báo đúng giờ trên iPhone.
</conventions>

<constraints>
## Must Have

- Chạy offline sau lần mở đầu (service worker cache-first, đủ `ASSETS`).
- Giao diện Notion sáng, icon nét mảnh, emoji làm biểu tượng trang; vừa khung 390×844.
- Sao lưu / khôi phục toàn bộ dữ liệu ra JSON.
- Migration khi đổi cấu trúc dữ liệu.

## Must NOT

- Không máy chủ, không đăng nhập, không gọi API AI từ app (trước Phase 5).
- Không dùng tài sản có bản quyền.
- Không cộng điểm khi chưa làm xong việc.
- Không đẩy lên `main` khi chưa hỏi người học.

## Performance Requirements

- Mở app và hiện "Hôm nay" dưới 1 giây trên điện thoại tầm trung khi đã cache.
- Không lỗi console trong kiểm thử khói.

## Security Requirements

- Dữ liệu chỉ ở IndexedDB trên máy; không gửi đi đâu.
- `X-Content-Type-Options: nosniff`; `sw.js` không cache phía CDN.
- Không lưu khoá API trong mã (kể cả Phase 5: khoá chỉ nằm ở biến môi trường máy chủ).
</constraints>

<external_dependencies>
## Third-party Services

| Service | Purpose | Documentation |
|---------|---------|---------------|
| Vercel (static) | Host, tự triển khai khi đẩy `main` | https://vercel.com/docs |
| Claude (ngoài app) | Soạn bài JSON từ ảnh, đọc báo cáo, soạn kế hoạch tuần | dự án Claude của người học |
| Google Calendar (link) | Nhắc học lặp lại | link `calendar.google.com/render` |

## Libraries & Frameworks

| Library | Version | Purpose |
|---------|---------|---------|
| (không có trong app) | – | JS thuần, API trình duyệt: IndexedDB, Cache Storage, Web Speech (TTS + nhận giọng), MediaRecorder |
| Playwright (chỉ máy phát triển) | bản cài sẵn | Kiểm thử khói Phase 1 |
</external_dependencies>

## Skills

| Skill | Source | Required | Phases | Rationale |
|-------|--------|----------|--------|-----------|
| *(none yet)* | — | — | — | — |

## Admin & Governance

Không áp dụng: một người dùng, không tài khoản, không vai trò quản trị.

## Content Management

| Content Type | Created By | Lifecycle | Key Fields | Phase |
|-------------|-----------|-----------|-----------|-------|
| Bài học | Claude (từ ảnh), người học dán | nhập → dùng → xoá ở Kho bài | lesson, vocab, collocations, grammar, reading, listening, bank | 0 |
| Bộ đề kiểm tra | Claude soạn, đóng gói `data/tests.json` | phát hành theo bản app | level, type, q, options, answer, explain | 0, 2 |
| Đề Nói/Viết | Claude soạn | phát hành theo bản app | task, prompt, outline, rubric | 3 |
| Kế hoạch tuần | Claude soạn, người học dán | nhập → hiệu lực 1 tuần | week, focus, quests, lessons | 4 |

### Localization
| Locales | Fallback |
|---------|---------|
| vi (giao diện), en (nội dung học) | vi |

## Admin Entity Management

Không áp dụng.

## User Data Management

| Capability | Supported | Notes |
|-----------|-----------|-------|
| Profile editing | Có | Tên, kiểu tóc nhân vật, cài đặt |
| Notification preferences | Một phần | Giờ nhắc, file .ics / Google Calendar |
| Data export | Có | Sao lưu JSON |
| Right to erasure | Có | Xoá bài / xoá dữ liệu trình duyệt |
| Connected accounts, sessions, 2FA | Không | Không có tài khoản |
