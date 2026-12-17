# Báo cáo vp-audit · 2026-12-17 · v3.22.0 → v3.22.1 (`ielts-v194`)

## Tổng quan kiểm toán
Kiểm toán toàn diện 4 chiều trên toàn bộ 106 tệp JS frontend, 5 Vercel API/Edge endpoints, 128 tệp dữ liệu JSON, CSS đa thiết bị (kiểm chứng thực tế trên 7 kích thước màn hình bằng Chrome headless), và đồng bộ hồ sơ ViePilot/Tài liệu.

## Tier 1 · Hồ sơ ViePilot (Đã khắc phục ✅)
- **Phát hiện (MEDIUM)**: `.viepilot/TRACKER.md` và `.viepilot/HANDOFF.json` dừng ở `v3.5.0` / `ielts-v175` trong khi mã nguồn đã lên `v3.22.0` (`ielts-v193`, 17 phiên bản chênh lệch).
- **Đã sửa**: Cập nhật đồng bộ `TRACKER.md`, `HANDOFF.json` lên `v3.22.1` (`ielts-v194`).

## Tier 2 · Tài liệu dự án (Đã khắc phục ✅)
- **Phát hiện (LOW/MEDIUM)**: `README.md` và đầu `docs/SPEC.md` còn ghi `v3.5.0`; `docs/PLAN.md` vẫn để `[ ]` cho 30B–30G dù đã hoàn tất ở v3.3–3.4.
- **Đã sửa**: Đồng bộ `README.md`, `docs/SPEC.md`, `docs/PLAN.md`, `CHANGELOG.md`, `package.json`, `js/balance.js`, `sw.js` về `v3.22.1` / `ielts-v194`.

## Tier 3 · Mã nguồn, Học thuật IELTS & Bố cục đa thiết bị (Đã khắc phục ✅)

### 1. Tính học thuật nội dung IELTS (128 tệp JSON + logic chấm)
| Mức | Nội dung phát hiện | Vị trí | Trạng thái |
|---|---|---|---|
| **HIGH** | Sai số liệu thực tế trong bài mẫu Task 1 `wb1-water`: năm 2020 Agriculture = 65, Industry (38) + Homes (26) = 64 nhưng viết *"considerably more than the other two sectors combined"* | `data/writing/build.json` | ✅ Đã sửa thành *slightly more (65 billion compared with a combined total of 64 billion)* |
| **HIGH** | Sai diễn đạt số liệu trong `wb1-internet`: Country C từ 32% → 60% viết *"doubling"* (32×2=64) và 5% → 15% (tăng gấp 3) viết *"showed little change"* | `data/writing/build.json` | ✅ Đã sửa thành *nearly doubling* & *remained low, rising modestly* |
| **HIGH** | Sai mốc thời gian dàn ý `t1_energy`: biểu đồ năm 2020 Solar 36% > Coal 32%, nhưng dàn ý viết *"vượt than sau năm 2020"* | `data/writing.json` | ✅ Đã sửa thành *trong giai đoạn 2015–2020* |
| **HIGH** | Bảng tự chấm Writing & prompt gửi Claude dùng chung nhãn `TR` cho cả Task 1 (đúng chuẩn IELTS Task 1 phải là **TA — Task Achievement**); bộ phân tích cục bộ `analyzeWriting()` chưa kiểm tra thiếu **Overview** và lỗi đưa ý kiến cá nhân trong Task 1 | `js/balance.js`, `js/write-check.js`, `app.js`, `js/write-build.js`, `js/write-daily.js`, `js/band45.js` | ✅ Đã tách `WRITING_RUBRIC_T1` (TA) vs `WRITING_RUBRIC` (TR), thêm kiểm tra Task 1 Overview/Opinion/In conclusion, sửa cập nhật trực tiếp bộ đếm từ gợi ý |
| **MEDIUM** | 4 bài mẫu IELTS Speaking Part 2 chỉ dài 123–131 từ (~50 giây, ngắn hơn chuẩn 1,5–2 phút) | `data/speaking/pack.json` | ✅ Đã mở rộng lên 180–200 từ song ngữ tự nhiên |
| **LOW** | Bài Map Past → Now trong `task1-path.json` chỉ nêu quá khứ bị động (`was built`), thiếu lưu ý thì hiện tại hoàn thành bị động (`has been built`) chuẩn Band 7+ | `data/writing/task1-path.json` | ✅ Đã bổ sung giải thích & khung học |
| **PASS** | 8.648 từ kho CEFR (`data/vocab/`), 1.300 mục Chủ đề (`data/curriculum/`), 216 Cách nói (`data/expressions.json`), 38 bài Ngữ pháp (380 câu + 610 thẻ game), 30 bài Đọc + 8 chặng Đọc từ gốc, 30 bài Nghe + 7 chặng Nghe từ gốc, 44 âm IPA (`js/ipa-data.js`), Band 4–5 (10 Units + Practice Test), `data/tests.json` | Toàn bộ `data/` | ✅ 0 lỗi JSON, 0 lỗi IPA, 0 đáp án vượt biên, 0 mâu thuẫn TFNG/YNNG |

### 2. Bố cục & Tính năng đa thiết bị (Chrome headless: 320×568, 390×844, 768×1024, 1024×768, 1024×1366, 1280×1600, 1440×900)
| Mức | Vấn đề phát hiện | Vị trí | Trạng thái |
|---|---|---|---|
| **HIGH** | **Vỡ thanh điều hướng `nav.tabs`** trên màn hình dọc rộng (`Tall Desktop 1280×1600`: thanh nav rơi thành hộp ngang `212×248px` ở đáy trái, cột trái bỏ trống `212px`; `iPad Pro Portrait 1024×1366` bị rơi về bố cục mobile `720px`) do `@media (min-width:840px) and (orientation:landscape)` xung đột với `@media (min-width:1240px)` | `styles.css` | ✅ Đã bỏ ràng buộc thừa `and (orientation:landscape)` khỏi các breakpoint `840px` / `1160px` (giữ riêng cho Pomodoro & TD3D) |
| **MEDIUM** | Thanh `.nb-bar` (Sổ tay / Cách nói) nổi cách đáy `66px` cả trên Tablet/Desktop khi không còn thanh tab đáy; lưới `.ex-themes` trên 1440px bị giãn thành 2 cột quá rộng (`570px`/thẻ); `.ex-ladder` chỉ hiện 2 cột | `styles.css` | ✅ Đã đặt `.nb-bar{bottom:16px}` trên `≥840px`, `.ex-ladder` 4 cột trên `≥840px`, `.ex-themes` 3–4 cột trên màn rộng |
| **MEDIUM** | 448 nút collocation `.vc-colp` trong Kho bài có chiều cao `27px` (< ngưỡng chạm thoải mái); modal `.nb-pick` dùng `80vh` dễ bị che trên iOS Safari | `styles.css` | ✅ Nâng `.vc-colp` lên `min-height:32px`, `.nb-pick` dùng `max-height:80dvh` |
| **MEDIUM** | Sổ tay gọi tra mạng ở mỗi phím gõ gây kết quả cũ đè kết quả mới và lưu cụm gõ dở vào `dictCache` | `js/notebook.js`, `js/dict.js` | ✅ Chỉ tra mạng khi bấm Enter/nút Tra mạng, thêm `seq` chống race condition & `cleanDictCache()` |

### 3. Kiến trúc, Bảo mật & Hiệu năng
- **Service Worker**: 219/219 tài nguyên trong `ASSETS` tồn tại, 0 tệp JS ngoài cache, đã tăng `VERSION = 'ielts-v194'`.
- **Bảo mật API & Client**: 0 broken import, 0 missing asset ref, 0 `eval`/`new Function`, 0 `target="_blank"` thiếu `noopener`; `/api/dict`, `/api/tts`, `/api/push`, `/api/push-cron`, `/api/pulse` và `middleware.js` đã kiểm tra origin/rate-limit/secret đúng chuẩn.

## Tier 4
Bỏ qua (không phải repo framework ViePilot).
