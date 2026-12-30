# IELTS Mỗi Ngày · Bàn giao giữa các AI

## 30/12/2026 · Thưởng chiến đấu và giá cửa hàng · v3.34.1 · ielts-v218

- Bản sửa cục bộ sau 7d63e33 trên main. js/db.js, pet-engine, pet-world, pet-pvp, pet-widget và app.js lưu và hiển thị thưởng. pet-data, balance và checkin-shop dùng giá tăng 50% làm tròn lên.
- Build và 35/35 bộ logic đạt. [Thử nghiệm trên hồ sơ riêng](.viepilot/debug/session-battle-loot-3341.json). Chưa thử PvP kết nối hai máy hoặc thiết bị thật. Không tự bù thưởng lịch sử.

## 30/12/2026 · Phase 48 · Thế giới game · v3.34.0 · ielts-v217

- BUG-19 và ENH-21–26 đã đẩy lên main tại 7d63e33.
- Sửa tiến độ linh thú, Solo, camera, nông trại, chuồng bò và bố cục ba game. [Hồ sơ kiểm thử và giới hạn](.viepilot/phases/phase-48-games/SUMMARY.md).
- Cần đo hiệu năng trên điện thoại thật và kiểm tra bản phát hành với API TTS, pulse.

## 30/12/2026 · Phase 47 · Nhiệm vụ theo tiến độ · v3.33.0 · ielts-v216

- ENH-20 và BUG-18 đã xong cục bộ. app.js, js/quest-plan.js, js/today-ui.js, styles.css, phiên bản, cache và tests đã cập nhật. Không xóa dữ liệu học.
- Build đạt, 31/31 bộ logic, 11/11 kiểm tra khói. [Chi tiết kiểm tra 28 ngày](.viepilot/phases/phase-47-quests/SUMMARY.md).
- Đã thử micro mô phỏng. Cần kiểm tra trên điện thoại thật khi phát hành. Chưa đẩy main hoặc triển khai.

## 27/12/2026 · Khôi phục Mắt · Lông mày · Miệng & Biểu cảm 3D Starglade (`v3.32.1` · `ielts-v215` · cục bộ)

- **Mục tiêu:** Sửa lỗi toàn bộ nhân vật 3D Starglade (`assets/sg/pilots/*.glb`) bị mất mắt, lông mày và miệng (do `GLTFExporter` bỏ qua custom shader `onBeforeCompile` + atlas `uFeatures` của `starglade-astra`), đồng thời đồng bộ lệch tài liệu/trạng thái ViePilot từ `/vp-audit`.
- **Tệp tạo mới / sửa:**
  - `js/sg/pilot-face.js` (mới): bảng màu khuôn mặt chuẩn 11 Lữ khách từ `starglade-astra`, sinh `CanvasTexture` sprite atlas (`uFeatures`, 8 mắt · 7 lông mày · 8 miệng · tròng mắt) và gắn fragment shader `onBeforeCompile` (`uParts`, `uLook`).
  - `js/sg/pilots.js`: bật `flipY = true` cho texture da nền `mesh 0`, gắn `attachFaceShader()` cho từng bản clone (`orro`/`brin` giữ mặt nạ 3D), thêm tự động chớp mắt (`blink`), biểu cảm chiến đấu/di chuyển (`grit`/`watch`/`wince`/`proud`) và API `setExpression(expr, opts)`.
  - `js/speak-avatar3d.js`: nối `pilot.setExpression()` để nhép miệng 4 mức (`mouth: 0/5/4/3`) + liếc mắt theo biên độ giọng TTS/micro ở 4 trạng thái (`idle`, `speaking`, `listening`, `celebrate`).
  - Đồng bộ `package.json` & `js/balance.js` (`3.32.1`), `sw.js` (`ielts-v215` + `./js/sg/pilot-face.js`), `tests/xmas.mjs`, `CHANGELOG.md`, `README.md`, `.viepilot/{TRACKER.md,HANDOFF.json,ROADMAP.md}`.
- **Đã kiểm:** `npm run build:prod` (135 tệp, 2.489 KB), `npm run test:all` (**30/30 đạt**), chụp ảnh render WebGL thực tế trên Chrome headless cho 4 nhân vật (`sola`, `eira`, `rook`, `tavi`) — mắt/tròng mắt/lông mày/miệng khớp hoàn hảo, **0 lỗi JS/WebGL**.
- **Bước kế tiếp:** Chờ người học xác nhận commit & đẩy `v3.32.1` lên `main` (triển khai Vercel).

## 26/12/2026 · Phase 46 — Phòng Luyện Nói 3D & Chẩn Đoán Phát Âm Sai (`v3.31.0` · `ielts-v211` · cục bộ)

- **Mục tiêu:** Nâng cấp `💬 Nói` & `🗣️ Phát âm` với nhân vật 3D Giám khảo/Coach nói & lắng nghe đồng bộ âm thanh, micro kép (ghi âm + chuyển chữ song song) và bộ soi phát âm sai từng từ nối Khẩu hình 3D.
- **Tệp tạo mới / sửa:**
  - `js/speak-diag.js` (mới) + `tests/speak-diag.mjs` (mới): căn chỉnh từng từ (LCS), 6 nhóm lỗi phát âm người Việt (`ending`, `/θ,ð/`, `/ʃ,tʃ/`, nguyên âm dài/ngắn, `/r,l/`, phụ âm cụm), phân tích WPM/filler/lặp/từ nghi ngờ phát âm chưa rõ.
  - `js/speak-avatar3d.js` (mới): sân khấu Three.js tái sử dụng `makePilot()` (`eira`, `rook`, `sola`, `tavi`), 4 trạng thái (`idle`, `speaking`, `listening`, `celebrate`), vòng sóng âm đồng bộ `onSpeechLevel`, fallback 2D `.webp`.
  - `js/speech.js`: thêm `onSpeechLevel()` (`AnalyserNode` cho Neural HD + envelope cho Web Speech) và `dualCapture()` (chạy song song `MediaRecorder` + sóng âm mic + `SpeechRecognition` + lọc `confidence < 0.74`).
  - `app.js`, `styles.css`: tích hợp Studio 3D 2 cột (Desktop ≥960px) / gọn (Mobile), thêm tab `🎯 Shadowing & Sửa lỗi`, nâng cấp Part 1/2/3/Gói mẫu & `viewPron` nối 1 chạm tới `ipa3d.js`.
  - Đồng bộ `package.json` & `js/balance.js` (`3.31.0`), `sw.js` (`ielts-v211`), `tests/xmas.mjs`, `CHANGELOG.md`, `.viepilot/{ROADMAP.md,TRACKER.md,HANDOFF.json,phases/46-speaking-studio-3d/*}`.
- **Đã kiểm:** `npm run build:prod` (133 tệp, 2.475 KB), `npm run test:all` (**30/30 đạt**), `node tests/speaking-play.mjs` (**11/11 bước đạt · 0 lỗi JS**).
- **Bổ sung `v3.32.0 / ielts-v212`:** Tích hợp 3 nhân vật **Live2D** từ `Aura_assistant` (`Haru 🌸`, `Hiyori 💖`, `Shizuku ✨`) trong `js/speak-live2d.js` (tải lười PIXI + Cubism Core, lip-sync `ParamMouthOpenY` khớp giọng Neural HD, đảo mắt `focus`, fallback tự động về 3D cục bộ khi offline). `npm run build:prod` (134 tệp, 2.481 KB), `30/30` unit test, `11/11` `speaking-play.mjs` đạt, 0 lỗi JS.
- **Bước kế tiếp:** Hỏi người học xác nhận commit & đẩy `v3.32.0` lên `main` (triển khai Vercel).

## 25/12/2026 · Hoàn tất số hóa Workbook Band 4–5 (tiếp quản Codex) · `v3.30.2` · `ielts-v209` · cục bộ

- **Mục tiêu:** Tiếp quản phần Codex bỏ dở do hết quota — chuyển Workbook Band 4–5 từ trang ảnh quét sang tài liệu điện tử có tra từ từng chữ, hình minh họa cắt riêng, lời thoại & đáp án dạng văn bản.
- **Tệp hoàn thiện / tạo mới:**
  - `js/wb45-text7.js` (mới): 18 trang Unit 7–9 (trang 42–59, 11 hình minh họa; Unit 7–8 biên tập trực tiếp, Unit 9 trích xuất bằng Windows OCR cục bộ trên ảnh quét).
  - `tools/crop-workbook45-figures.mjs` (mới) + `assets/workbook45/figures/` (26 ảnh WebP, 2.349 KB): cắt toàn bộ hình/biểu đồ từ trang quét bằng Chrome headless, khớp `tools/build-protected.mjs` (bỏ ảnh trang nguyên khi build).
  - `js/wb45-practice.js`: sửa lỗi tạo `<select>` cho câu hỏi chọn nhiều đáp án (`~`, ví dụ `A~C` ở trang 27, 31, 32, 38, 39) và sửa khôi phục giá trị đã lưu từ `values`.
  - `tests/b45-workbook.mjs`: bổ sung kiểm tra đủ 60 trang `lessons`, tọa độ & tệp ảnh `figures/`, khớp nhóm đáp án.
- **Đã kiểm:** `npm run build:prod` (131 tệp, 2.449 KB), `npm run test:all` (29/29 đạt), `node tests/band45.mjs` trên Chrome 390×844 (10/10 đạt, 60/60 trang Workbook, 0 tràn ngang trên 390/768/1280px, 0 lỗi console).
- **Bổ sung `ielts-v210`:** Tách tự động `.wb-pane-read` & `.wb-pane-tasks` trên 45/60 trang có bài đọc/hình (Desktop ≥960px chia 2 cột sticky IELTS CBT; Mobile/Tablet <960px đưa bài đọc lên đầu + thanh chuyển nhanh 3 chế độ, nút Chấm bài ở đầu trang, thu gọn Ghi chú). Đã đẩy `main`.

## 25/12/2026 · Ngữ pháp và lộ trình · cục bộ

- `js/grammar.js` khóa câu khi đang lưu EXP, tránh nhận hai lần và tránh vẽ lại câu cũ khi đổi màn hình.
- `tests/grammar-play.mjs` đợi phản hồi thực tế và chuyển thẻ. `tests/grammar-daily-play.mjs` kiểm tra bấm đúp. `tests/path-play.mjs` kiểm tra đúng thứ tự focus → xday hôm nay → pri theo SPEC và đợi nút có thể mở bài.
- Đạt 213/213 bước ngữ pháp, 6/6 ngữ pháp hằng ngày, 12/12 lộ trình, 29/29 bộ không cần trình duyệt và build production. Chưa xử lý play3d và world39.

## 25/12/2026 · Workbook Band 4–5 · ielts-v208 · cục bộ

- Thêm tab Workbook trong `js/band45.js`, `js/b45-workbook.js`, 78 ảnh ở `assets/workbook45`, cập nhật `sw.js` và mốc cache trong `tests/xmas.mjs`.
- Đối chiếu bằng `scripts/verify-workbook45.py` và `tests/b45-workbook.mjs`. Xem bảng trang và giới hạn tại `docs/workbook45-verification.md`.
- Đã nhập Track 01–23 từ Audio Complete IELTS.zip vào `assets/audio/band45/workbook`. Phiếu tương tác trong `js/wb45-practice.js` và `js/wb45-u*.js` có 1.204 ô tự chấm, 101 ô đối chiếu. Giao diện trong `styles.css`, kiểm thử thêm ở `tests/band45.mjs`. Bài lưu cục bộ. Cần thẩm định thêm các phương án tương đương và câu mâu thuẫn trang 31.

## Phiên 24/12/2026 — Đợt 5 (`v3.30.2` · `ielts-v207` · **chưa đẩy `main`**)

- **Mục tiêu:** Trang trí Noel không ảnh hưởng việc học (phiên brainstorm `docs/brainstorm/session-2026-12-24-noel-decor.md`).
- **Tệp:** `js/xmas.js` (mới), `styles.css` (khối `Trang trí Noel`), `app.js` (init, sync sau `render()`/`go()`, công tắc `#xmasToggle`), `js/balance.js` (`xmas:'auto'`, `3.30.0`), `sw.js` (`ielts-v205`, `ASSETS`), `package.json`, `tests/xmas.mjs`, `CHANGELOG.md`, `docs/{SPEC,PLAN}.md`.
- **Đã kiểm:** `node tools/run-tests.mjs` 28/28; thử trên Chrome khung 390×844: tuyết/đèn/mũ/banner hiện ở Hôm nay, `xmas-quiet` ở các tab khác, công tắc Cài đặt bật/tắt đúng.
- **Bước kế tiếp:** hỏi người học rồi đẩy lên `main` (tự triển khai Vercel). Chưa cập nhật `.viepilot/TRACKER.md`.

## Phiên 24/12/2026 — Đợt 4 (`v3.29.0` · `ielts-v204` · đã đẩy `main` & `codex/ielts-team`)

- **Mục tiêu:** Lột xác toàn diện phần `🧱 Viết từng bước` (vốn sơ sài và thiếu 5 dạng bài) thành hệ thống Cẩm nang Tổng hợp 12 Dạng bài (7 Task 1 + 5 Task 2) kèm Bài mẫu 7.0+ có phân tích, Chủ đề, Từ vựng gắn Từ loại + Lưu SRS, Cách áp dụng Từ nối + Dấu câu, Cách thành lập câu, Cách viết từng phần từng câu và mở rộng kho thực hành từ 16 → 22 đề đủ 12 dạng.
- **Tệp tạo mới / sửa:** `data/writing/formats-t1.json`, `data/writing/formats-t2.json`, `data/writing/build.json` (+6 đề mới: Pie, Process, Map, Mixed, Two-Part ×2), `js/chart.js` (vẽ Pie/Process/Map/Mixed), `js/write-build.js`, `styles.css`, `sw.js` (`ielts-v204`), `package.json`/`js/balance.js` (`3.29.0`), `tests/write-formats.mjs`, `tests/write-build-play.mjs`, `CHANGELOG.md`, `HANDOFF.md`, `.viepilot/{TRACKER.md,HANDOFF.json}`.
- **Đội AI thực chạy:** Antigravity (`Gemini Neon High` — Tech Lead + `chart.js` + `write-build.js` + tích hợp), Antigravity Subagents (`Flash` × 3 — song song biên soạn `formats-t1.json`, `formats-t2.json`, và mở rộng `build.json`), **Claude Code (`Sonnet`, chế độ `plan`)** kiểm toán độc lập (`APPROVED`). **Codex CLI** không gọi (giữ nguyên `17%` quota).
- **Bước kế tiếp:** Kiểm tra triển khai Vercel tự động từ `main` (`v3.29.0` / `ielts-v204`). Tồn đọng tùy chọn sau này: `Phase 41E`, `25B`, `25C`, `26C`.

## Phiên 24/12/2026 — Đợt 3 (`v3.28.0` · `ielts-v203` · đã đẩy `main` & `codex/ielts-team`)

- **Mục tiêu:** Giải quyết dứt điểm điểm yếu lớn nhất của người học ở **Writing Task 1 & Task 2** (Band 4.5–5.5 → 7.0+): xây dựng Bộ Soi & Chữa lỗi từng câu (Chính tả · Từ loại · Ngữ pháp · Cấu trúc · Nâng Band 5→7.0+), Sổ lỗi Viết cá nhân, Xưởng Lập ý (7 dạng Task 1 + 12 chủ đề Task 2 & Máy PEEL), 24 bài Dịch tư duy Việt→Anh + 16 bài Nâng Band 5→7.0+, và Phòng thi bấm giờ 20p/40p trong 1 Trung tâm Viết 7.0+ thống nhất.
- **Tệp tạo mới / sửa:** `js/write-doctor.js`, `js/write-coach.js`, `data/writing/coach.json`, `js/write-check.js`, `app.js`, `styles.css`, `sw.js` (`ielts-v203`), `package.json`/`js/balance.js` (`3.28.0`), `tests/write-coach.mjs`, `tests/write-coach-play.mjs`, `CHANGELOG.md`, `HANDOFF.md`, `.viepilot/{TRACKER.md,HANDOFF.json}`.
- **Đội AI thực chạy:** Antigravity (`Gemini Neon High` — Tech Lead + `write-doctor.js`/`write-coach.js`/tích hợp), Antigravity Subagent (`Flash` — biên soạn `data/writing/coach.json`), **Claude Code (`claude-sonnet-5-5`, chế độ `plan`)** kiểm toán độc lập (`APPROVED`). **Codex CLI** tiếp tục không gọi (giữ nguyên `17%` quota).
- **Bước kế tiếp:** Kiểm tra triển khai Vercel tự động từ `main` (`v3.28.0` / `ielts-v203`). Tồn đọng tùy chọn sau này: `Phase 41E` (15 Đọc + 10 Nghe thêm WB), `25B`, `25C`, `26C`.

## Phiên 24/12/2026 — Đợt 2 (`v3.27.0` · `ielts-v202` · cục bộ trên `codex/ielts-team`, chưa đẩy `main`)

- **Mục tiêu:** Khắc phục triệt để lỗi nhiệm vụ Ngữ pháp hằng ngày lặp lại đúng 8 câu điền từ mẫu; bổ sung trọn bộ ngữ pháp xác định Tiền tố/Hậu tố/Từ loại (Chương 7: 4 bài `g39`–`g42`), Xưởng học từ vựng theo Tiền tố · Hậu tố · 24 Họ từ (N/V/Adj/Adv) + 36 câu luyện, và tự động phân tích Tiền tố · Gốc · Hậu tố + Từ loại rõ ràng trên mọi thẻ từ vựng.
- **Tệp tạo mới / sửa:** `js/morphology.js`, `js/grammar-daily.js`, `js/affix-lab.js`, `data/grammar/ch7.json`, `data/vocab/affixes.json`, `js/vocab-card.js`, `js/grammar.js`, `js/path.js`, `app.js`, `styles.css`, `sw.js` (`ielts-v202`), `package.json`/`js/balance.js` (`3.27.0`), `tests/grammar-morphology.mjs`, `tests/grammar-daily-play.mjs`, `tests/grammar-play.mjs`, `CHANGELOG.md`, `HANDOFF.md`, `.viepilot/{TRACKER.md,HANDOFF.json}`.
- **Đội AI thực chạy:** Antigravity (`Gemini Neon High` — Tech Lead + `morphology.js`/`grammar-daily.js`/`affix-lab.js`/tích hợp), Antigravity Subagents (`Flash` × 2 — biên soạn `ch7.json` & `affixes.json`), **Claude Code (`claude-sonnet-5-5`, chế độ `plan`)** kiểm toán độc lập. **Codex CLI** không gọi (giữ nguyên `17%` quota).
- **Bước kế tiếp:** Chờ người dùng kiểm tra cục bộ (`v3.25.1` + `v3.26.0` + `v3.27.0`) trên `codex/ielts-team` trước khi quyết định commit/đẩy `main`.

## Phiên 24/12/2026 (`v3.26.0` · `ielts-v201` · cục bộ trên `codex/ielts-team`, chưa đẩy `main`)

- **Mục tiêu:** (1) Kiểm toán `/vp-audit` đa AI toàn codebase; (2) Vá toàn bộ điểm nóng (`Phase H1 · v3.25.1`); (3) Đối chiếu 269 trang 2 PDF gốc (*Complete IELTS Bands 4–5 Student's Book & Workbook*) và nâng cấp Kho bài Band 4–5 lên chuẩn **Band 7.0+** (`Phase 41A–41D · v3.26.0`).
- **Tệp tạo mới / sửa chính:**
  - *Phase H1 (Vá điểm nóng):* `js/srs.js` (export `SKIP_WORDS`), `app.js` (import `SKIP_WORDS`, `cleanupViewTimers()`, `render()` `try/finally`, `onProReward`), `js/anti-cheat.js` (`recordSeal` dùng `updateMeta` nguyên tử), `js/db.js` (`t.onabort` + reset `dbp`), `js/band45.js` (sửa chữ ký `vocab-card` + `esc(img)` + tích hợp 41B/41C/Ref Hub 4 tab), `js/pet-engine.js` (D3 không chết), `js/pet-world.js` (dọn GPU/timers, bỏ `shadowMap` churn), `js/world3d.js` (`#wHp` + khoá `__dbg` localhost), `api/dict.js` (`no-store` khi lỗi/rỗng), `vercel.json` (bỏ `esm.sh`), `tools/build-protected.mjs` (giữ comment bản quyền), `tests/hotfix-h1.mjs`, `tests/phase23a.mjs`, `tests/phase23b.mjs`, `tests/phase25a.mjs`.
  - *Phase 41A–41D (Band 4–5 → Band 7.0+ Mastery):* `js/write-check.js` (4 tiêu chí TA/TR·CC·LR·GRA + `mode: 'sentence'` + hedging/PEEL), `js/b45-vocab-path.js` (`prep`/`conj`), `js/b45-sentence-lab.js`, `js/b45-writing-pro.js`, `js/b45-speaking.js`, `data/band45/{index,writing-ref,speaking-ref,language-ref,u01..u10-pro,u01..u10-speak}.json`, `sw.js` (`ielts-v201`), `package.json`/`js/balance.js` (`3.26.0`), `tests/b45-pro.mjs`, `docs/brainstorm/session-2026-12-24-band45-mastery-and-hotfix.md`, `CHANGELOG.md`, `README.md`, `.viepilot/{TRACKER.md,ROADMAP.md,HANDOFF.json}`.
- **Đội AI thực chạy (bảo vệ quota Codex `17%`):** Antigravity (`Gemini Neon High` — Tech Lead), Antigravity Subagents (`Pro` × 2 dựng động cơ UI 41B/41C; `Flash` × 7 kiểm toán 269 trang PDF + biên soạn 25 tệp JSON dữ liệu), **Claude Code (`claude-sonnet-5-5`)** kiểm toán độc lập cổng đỏ H1 & 41A–41D. **Codex CLI (`gpt-6-luna`)** không tiêu tốn quota (giữ an toàn ở `17%` và do sandbox Windows chặn ổ `D:\`). **OpenCode Free** không gọi (Zero-Trust).
- **Bước kế tiếp:** Chờ người dùng kiểm tra cục bộ `v3.26.0` trên `codex/ielts-team` trước khi quyết định commit/đẩy `main`. Còn tồn: `Phase 41E` (15 Đọc + 10 Nghe thêm từ Workbook), `25B`, `25C`, `26C`.

## Phiên 22/12/2026

Đã thiết lập quy trình nhóm và chuẩn hóa hiến chương Multi-AI trên nhánh `codex/ielts-team`. Thay đổi gồm `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `scripts/brief.mjs`, `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md` và hiến chương chung `D:\Private\Projects\ai-command-center\docs\AI-TEAM-CHARTER.md`. Không đổi hành vi ứng dụng. Chưa nhận yêu cầu tính năng mới.

Đã đối chiếu `main` với GitHub (`origin/main`) tại `ec827c9` (`v3.22.1`, `APP_VERSION = 3.22.1`, `ielts-v194`). Node 26.15.1, build thành công, 20/20 bộ kiểm thử logic đạt. Chưa chạy 21 bộ trình duyệt hoặc xác minh Vercel. Chưa có lệnh `lint` trong `package.json`.

### Kết quả Vòng 1 (Part A · v3.22.2 · cục bộ, chưa commit/đẩy main)
- **Trạng thái:** ✅ Hoàn tất & đã xác minh cục bộ trên `codex/ielts-team` (`v3.22.2` · `ielts-v195`; `origin/main` vẫn ở `ec827c9` / `v3.22.1`).
- **Tệp đã sửa/thêm:** `app.js` (kiểm tra `r.ok` + ghi `seeded`/`sampleV2` trong khối `try` sau `importLesson`), `js/balance.js` (`3.22.2`), `package.json` (`3.22.2`), `sw.js` (`ielts-v195`), `tests/boot-sample-play.mjs` (mới), `docs/PLAN.md` (ghi chú `v3.22.2`), `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, `HANDOFF.md`, `D:\Private\Projects\ai-command-center\docs\AI-TEAM-CHARTER.md`.
- **AI thực tế đã chạy:**
  - **Codex (`gpt-6.3-astra`, 23.230 tok):** Triển khai đúng 5 tệp khóa; **sau đó ĐÓNG BĂNG** vì quota Codex xuống `4%` 5h. Từ nay mặc định đổi sang `gpt-6-luna` / `gpt-6.2-sol`.
  - **Claude Code (`claude-sonnet-5-5`, chế độ chỉ đọc `plan`):** Trả về `REJECTED` với nhận xét rất giá trị — duyệt `app.js`, đồng bộ `3.22.2`/`ielts-v195` và SW/IndexedDB; chỉ ra race condition ở `tests/boot-sample-play.mjs` (`nav button` có sẵn trong HTML), nguy cơ rò tiến trình con Chrome trên Windows, và thiếu ghi chú `docs/PLAN.md`.
  - **Antigravity (`Gemini Neon High`):** PM/Tech Lead; kiểm chứng `js/srs.js` (`importLesson` giữ nguyên `due/interval/ease/reps/lapses/seen/last/created` và tạo thẻ `type: 'vocab'` nên đã sửa tiền tố `word|` → `vocab|`), siết `waitBoot` bằng `npd40` + `blocked > 0`, thêm `Browser.close` + `taskkill /T /F /PID`, cập nhật `docs/PLAN.md` và chạy toàn bộ kiểm tra.
- **Kiểm tra đã chạy thật:** `npm run build:prod` PASS (`644ms`) · `npm run test:all` **`20/20`** PASS · `node tests/boot-sample-play.mjs` **`2/2`** PASS (`blocked=1, sample cards=12, learner preserved, 0 uncaught errors`) · `tests/smoke.mjs` **`11/11`** PASS (`390×844`, 0 lỗi console/network/overflow) · trong đợt `--play`: `audit-fixes.mjs` PASS (`3.2s`), `band45.mjs` PASS (`3.9s`), `boot-sample-play.mjs` PASS (`1.4s`), `dict.mjs` PASS (`7.5s`).
- **Chưa chạy / lỗi tồn ngoài phạm vi:** `chang2-play.mjs` lỗi `1/17 bước lỗi` (`55.0s`, bài test boss 3D không liên quan `boot()`). Dừng `--play` khi `grammar-play.mjs` chạy quá `4m` (do test đủ 38 bài chậm + nhiễu poll cổng `8080` của AI Command Center); 16 bộ trình duyệt còn lại chưa chạy trong vòng này.
- **Bước kế tiếp:** Chờ người dùng kiểm tra `v3.23.0` cục bộ trên `codex/ielts-team` trước khi quyết định commit/đẩy `main`.

### Kết quả Vòng 3 (Boost CAM 12 Academic Audit & Exercise Upgrade · v3.23.1 · ielts-v197 · đã đẩy `main`)
- **Trạng thái:** ✅ Hoàn tất, đã xác minh cục bộ và đẩy `main` theo yêu cầu người dùng.
- **Nội dung:** Kiểm toán toàn bộ 37 trang PDF gốc *Boost Your Vocabulary – Cambridge IELTS 12*; hiệu đính toàn bộ từ sai ngữ cảnh/từ loại (`brain stem`, `bring up`, `compensation`, `dull`, `dimension`, `dignify`, `boil`, `profit` ≠ `revenue`, `fund`, `standard`, `exotic`, `resonate`, `pick over`, `irrelevant`, `generalize`, `cure`, `spread`), bổ sung 4 từ sót (`celebrate`, `convey`, `pleasure`, `purpose`) nâng lên **450 từ trọng tâm**, thêm danh sách **từ học thuật AWL** chạm-tra cho cả 12 bài (`js/boost-cam12.js`), mở rộng **Luyện Reading** từ 72 lên **96 câu** (8 câu/Passage), đồng bộ `v3.23.1` / `ielts-v197` và siết kiểm thử hồi quy ngữ nghĩa trong `tests/boost-cam12.mjs`.

### Kết quả Vòng 4 (Tra từ toàn bộ Band 4–5 · v3.25.0 · ielts-v199 · đã đẩy main)
- **Trạng thái:** ✅ Hoàn tất, kiểm thử và đã đẩy lên `main` (`v3.25.0` / `ielts-v199`).
- **Tệp tạo/sửa:** `js/b45-lookup.js` (mới), `js/b45-vocab-path.js`, `js/band45.js`, `app.js`, `styles.css`, `sw.js` (`ielts-v199` + `./js/b45-lookup.js`), `js/balance.js` (`3.25.0`), `package.json` (`3.25.0`), `README.md`, `CHANGELOG.md`, `.viepilot/{TRACKER.md,HANDOFF.json}`, `tests/b45-lookup.mjs` (mới), `tests/band45.mjs` (Test 9), `HANDOFF.md`.
- **Bước kế tiếp:** Kiểm tra online trên Vercel sau khi `main` triển khai `v3.25.0`.

### Kết quả Vòng 3 (Boost CAM 12 Toàn văn · v3.24.0 · ielts-v198 · đã đẩy main)
- **Trạng thái:** ✅ Hoàn tất chuyển hóa sách điện tử toàn văn, đồng bộ kiểm toán `/vp-audit` Tier 1–3 và đã đẩy lên `main` (`v3.24.0` / `ielts-v198`).
- **Tệp đã sửa/thêm:** `tools/boost/cam12-seed.json`, `tools/boost/units-t{1..4}.mjs`, `tools/boost/build-cam12.mjs`, `data/boost-cam12/{index,test1..4}.json`, `js/boost-cam12.js`, `styles.css`, `app.js`, `js/balance.js` (`3.24.0`), `package.json` (`3.24.0`), `sw.js` (`ielts-v198`), `README.md`, `CHANGELOG.md`, `.viepilot/{TRACKER.md,HANDOFF.json,audit-report.md}`, `tests/boost-cam12.mjs`, `tests/boost-cam12-play.mjs`, `HANDOFF.md`.
- **Nội dung chính:** Toàn văn 12 Reading Passages từ PDF 37 trang (Đinh Thắng – Dương Nguyễn · IELTS Family), sửa 25+ lỗi OCR/chính tả, bộ tô sáng 2 lớp (Boost xanh/đậm + gạch chân đỏ 570 AWL) khớp 450/450 từ (gồm phrasal verbs & động từ bất quy tắc), 120 câu Reading (10/bài), 48 mẫu câu trích nguyên văn, nghe TTS từng đoạn/toàn bài, nhảy vị trí từ, bố cục 2 cột sticky trên desktop/tablet.
- **Bước kế tiếp:** Kiểm tra online trên Vercel sau khi `main` triển khai `v3.24.0`.

### Kết quả Vòng 2 (Part B · v3.23.0 · ielts-v196 · cục bộ, chưa commit/đẩy main)
- **Trạng thái:** ✅ Hoàn tất & đã xác minh cục bộ trên `codex/ielts-team`.
- **Part B1 — Writing Task 1 (2 tệp DOCX):** Mở rộng `js/chart.js` hỗ trợ `kind: 'table'` và trục `bar` giá trị lớn; mở rộng `js/write-build.js` hiển thị mẫu câu (`patterns`), từ vựng trọng tâm (`vocab`, kèm `🔊` & `🔖 Lưu`), `stepFrames`/`stepPhrases`, `dataNote`; thêm `wb1-consumer-2010` (Bar chart, hiệu đính số liệu UK Perfume `~£190,000` / `just under £200,000`) và `wb1-health-2002` (Table 5 nước 2002) vào `data/writing/build.json`, cùng Ngày 15 & Ngày 16 vào `data/writing/daily.json`.
- **Part B2 — Boost Your Vocabulary · CAM 12 (`js/boost-cam12.js`, `data/boost-cam12/`):** Tích hợp vào **Luyện tập › 📖 Đọc** với 4 Test × 12 bài đọc đồng hành tự soạn (bảo đảm an toàn bản quyền khi triển khai công khai; **không chép nguyên văn bài đọc Cambridge 12**), **445 từ vựng học thuật** (làm giàu tự động `317/445` từ `data/dict.json` + biên soạn `125` từ thiếu/đa nghĩa), **48 mẫu câu học thuật**, **72 câu Reading** (`tfng`/`mcq`/`fill`), chạm dịch Việt + đồng nghĩa Boost + dự phòng từ điển offline/online, thêm vào kho ôn SRS (`pri: 2`, 0 EXP), khung **Dán bài đọc cá nhân** lưu 100% cục bộ (`meta.boostCam12Texts`), và khóa thưởng chống bấm đúp/giới hạn 1 lượt/ngày/bài (`meta.boostCam12`).
- **Tệp mới/sửa:** `js/boost-cam12.js`, `js/chart.js`, `js/write-build.js`, `app.js`, `styles.css`, `js/balance.js` (`3.23.0`), `package.json` (`3.23.0`), `sw.js` (`ielts-v196` + 6 assets mới), `data/writing/build.json`, `data/writing/daily.json`, `data/boost-cam12/{index,test1,test2,test3,test4}.json`, `tools/boost/{build-cam12,units-t1..t4}.mjs`, `tests/boost-cam12.mjs`, `tests/boost-cam12-play.mjs`, `tests/write-build-play.mjs` (`t1: 6→8`).
- **AI thực tế & điều tiết quota:** **Codex** tiếp tục ĐÓNG BĂNG (`4%` 5h, 0 lệnh gọi); **OpenCode Free** (`deepseek-v4.1-flash-free`, `mimo-v2.6-flash-free`, `big-pickle`, `hy4-flash-free`) trả `HTTP 429 provider.free-limit` (`retryAfterMs: 4387000`, ~73 phút) → chuyển minh bạch sang làm giàu cục bộ `dict.json` + Antigravity biên soạn trực tiếp; **Claude Code (`claude-sonnet-5-5`, chế độ `plan`)** review độc lập phát hiện 2 lỗi thưởng thật (`firstToday` không kiểm tra trong `updateMeta`/không khoá nút khi bấm đúp, và điểm 0 Reading làm mất lượt thưởng ngày) + guard `renderSeq` — đã sửa triệt để cả 3; xác nhận 0 XSS, 0 EXP miễn phí, SW/IndexedDB an toàn.
- **Kiểm tra đã chạy thật:** `npm run build:prod` PASS (`533ms`, `110` tệp) · `npm run test:all` **`21/21`** PASS · `node tests/boost-cam12-play.mjs` **`15/15`** PASS · `node tests/write-build-play.mjs` **`12/12`** PASS · `node tests/boot-sample-play.mjs` PASS · `node tests/smoke.mjs` **`11/11`** PASS.

### Hợp đồng Vòng 1 (Part A · v3.22.2)
- **Mục tiêu:** Sửa `app.js` `boot()` (dòng 3937–3940) để chỉ ghi `seeded` và `sampleV2` khi `fetch('./data/sample-lesson.json')` trả `r.ok` và `importLesson(...)` thành công; giữ nguyên dữ liệu người học khi mở lại lúc có mạng.
- **Tiêu chí nghiệm thu:** (1) `if (r.ok)` và ghi cờ `seeded`/`sampleV2` trong khối `try` sau `importLesson`; (2) tăng đồng bộ `package.json` `version` → `3.22.2`, `js/balance.js` `APP_VERSION` → `'3.22.2'`, `sw.js` `VERSION` → `'ielts-v195'`; (3) thêm test hồi quy trình duyệt `tests/boot-sample-play.mjs` tái hiện chặn `*sample-lesson.json*` → kiểm tra cờ `false` → chèn thẻ người học giả → bỏ chặn & reload → cờ `true`, có thẻ bài mẫu, giữ nguyên thẻ người học, 0 lỗi JS uncaught; (4) Claude Code `APPROVED`; (5) `npm run build:prod`, `npm run test:all`, `npm run test:play` đều đạt và `node scripts/brief.mjs` thoát `0`.
- **Khóa tệp (`1 file = 1 chủ`):**
  - Core Implementer (**Codex `gpt-6.3-astra`**): `app.js`, `js/balance.js`, `sw.js`, `package.json`, `tests/boot-sample-play.mjs`.
  - Independent Reviewer (**Claude Code `claude-sonnet-5-5`**): chỉ đọc diff + test mới, không sửa file.
  - Tech Lead (**Antigravity Gemini Neon High**): `HANDOFF.md`, `.viepilot/TRACKER.md`, `.viepilot/HANDOFF.json`, `.viepilot/ROADMAP.md`, chạy build/test.
- **Phân tầng dữ liệu:** Sửa lỗi lõi nhỏ (< 5 tệp) — chỉ chạy đội Cloud (không gửi OpenCode Free).
- **Lệnh kiểm tra:** `npm run build:prod` · `npm run test:all` · `node tests/boot-sample-play.mjs` · `npm run test:play` (trên cổng `8080`) · `node scripts/brief.mjs`.

## Ghi đè Đội AI cho Dự án

- **Hiến chương chung:** `D:\Private\Projects\ai-command-center\docs\AI-TEAM-CHARTER.md` (6 vị trí chuẩn, SOP 5 bước, hàng rào Zero-Trust 3 lớp).
- **Trưởng nhóm luân phiên:** AI người dùng đang mở phiên trực tiếp (**Antigravity Gemini Neon High ↔ Codex `gpt-6.2-sol` / `gpt-6-luna`**).
- **Vai trò cốt lõi:** Codex (**mặc định `gpt-6-luna` / `gpt-6.2-sol`**; chỉ mở `gpt-6.3-astra` khi thật cần & quota ≥ 50% vì Astra tốn quota nhanh) triển khai lõi · Claude Code (**Sonnet** review chuẩn / **Opus** cho kiến trúc, migration, bảo mật, bất đồng khi quota ≥ 50%) kiểm toán độc lập · Antigravity (**Gemini Neon High**) điều phối & kiểm định UI/UX trực quan · OpenCode Free (ưu tiên `deepseek-v4.1-flash-free` qua `D:\Private\Projects\ai-command-center\scripts\opencode-free.mjs`) sinh nháp khối lượng lớn · Qwen3-8B / Qwen4-35B-A3B (`Start_AI_Stack.ps1`) & Hermes Agent lo việc riêng tư/local & dự phòng quota.
- **Cổng điều tiết Quota PM (`22/12 11:32`):** Luôn xem % 5h/7d + giờ hồi trước khi gọi AI (`≥ 50%` Xanh · `15%–49%` Vàng tiết kiệm · `< 15%` Đỏ **đóng băng**). Hiện tại: **Codex `4%` 5h / `32%` 7d → ĐÓNG BĂNG tới khi reset** · Gemini `31%` 5h / `79%` 7d (tiết kiệm) · Claude Usage `42%` 5h / `77%` 7d, hồi sau `3h28` (chỉ Sonnet review cổng đỏ gọn) · Antigravity Claude+GPT `100%`/`100%` (dự trữ dồi dào) · OpenCode Free `10 READY` (chủ lực cày nháp Public-Safe).
- **Vùng cấm gửi OpenCode Free:** `js/anti-cheat.js`, `tools/build-protected.mjs`, `middleware.js`, `.env*`, dữ liệu sao lưu/IndexedDB người học, bí mật/token và toàn bộ repo.
- **Vùng được phép gửi OpenCode Free (sau ẩn danh/trích schema):** dữ liệu học thuật IELTS (`data/`), khung test hàm thuần (`tests/`), nháp hàm thuần không chứa logic bảo vệ. Mọi output luôn là `UNTRUSTED DRAFT`, bắt buộc qua validator + review trước khi ghi vào repo.
- **Xung đột cổng `8080`:** `llama-server.exe` (Qwen local) dùng cổng `8080`, trùng với `python -m http.server 8080` của `npm run test:play`. Luôn tắt Qwen local (`D:\Private\Tools\Start_AI_Stack.ps1 -Model stop`) hoặc kiểm tra cổng `8080` trống trước khi chạy `npm run test:play`.
- **Lệnh kiểm tra bắt buộc:** `node scripts/brief.mjs` · `npm run build:prod` trước `npm run test:all` (vì `phase24b` cần `dist`) · phục vụ cổng `8080` trước `npm run test:play` · tăng đồng bộ `APP_VERSION` (`js/balance.js`) + `VERSION` (`sw.js`) + khai báo `ASSETS` cho file offline mới.
- **Hồ sơ kiểm tra mô hình:** Ghi rõ công cụ, model, kết quả thực nhận và phần chưa chạy. Nếu thiếu model hoặc hết quota (`D:\Private\Tools\ai-quota.ps1`), báo rõ và chuyển vai theo chuỗi ưu tiên; không tự thay model trong im lặng.

## Quy trình mỗi phiên

1. Trưởng nhóm chạy `node scripts/brief.mjs` chỉ đọc (kiểm tra cả `origin/main` cục bộ, lệch `HANDOFF.json` và tình trạng cổng `8080`). Khi cần xác nhận từ xa, chạy `git ls-remote origin refs/heads/main`. Đọc `.viepilot/AI-GUIDE.md`, SPEC và PLAN trong `docs/`, nhật ký mới nhất và diff đang dở. Giữ nguyên thay đổi của người khác.
2. Khi có hỗ trợ nhiều agent, giao hai phần chỉ đọc song song: một người đối chiếu nhật ký với Git, một người kiểm tra luồng liên quan bằng `codebase-memory-mcp` và mã nguồn. Trưởng nhóm tổng hợp bằng chứng, báo điểm mâu thuẫn và việc còn mở. Nếu chỉ có một AI, thực hiện tuần tự và ghi rõ. Khi chưa có yêu cầu, dừng ở báo cáo.
3. Khi có ý tưởng, trưởng nhóm ghi vào phần phiên hiện tại: mục tiêu, tiêu chí nghiệm thu, bảng khóa tệp (`1 file = 1 chủ`), phụ thuộc, giao diện/schema dùng chung, phân tầng dữ liệu (được/cấm gửi OpenCode Free) và lệnh kiểm tra. Chốt giao diện trước khi làm song song. Chỉ hỏi khi quyết định ảnh hưởng sản phẩm, có nguy cơ mất dữ liệu hoặc cần quyền ngoài phạm vi đã giao.
4. Người thực hiện báo diff, kết quả kiểm tra và rủi ro. Vị trí 3 (Claude Code — khác người viết) kiểm tra độc lập theo tiêu chí, ưu tiên migration IndexedDB, lịch ôn SRS, cache ngoại tuyến và luật không thưởng khi chưa làm xong việc. Trưởng nhóm xử lý bất đồng, sửa và kiểm tra lại. Chạy `npm run build:prod` trước `npm run test:all`; với thay đổi ứng dụng, kiểm tra cổng `8080` rồi chạy `npm run test:play` và kiểm tra giao diện đa thiết bị theo PLAN.
5. Sau từng mốc và trước khi đổi AI, cập nhật phần phiên hiện tại với nhánh, việc xong/dở, tệp, model đã dùng, kiểm tra đã chạy, lỗi và bước kế tiếp. Đồng bộ ViePilot (`TRACKER.md`, `HANDOFF.json`, `ROADMAP.md`) khi đổi tiến độ. AI tiếp quản đọc lại diff và xác minh phần dở trước khi tiếp tục. Luôn hỏi trước khi đẩy `main` hoặc triển khai Vercel.
