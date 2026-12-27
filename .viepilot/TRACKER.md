# IELTS Mỗi Ngày - Tracker

## Current State
- **Milestone**: Phòng Luyện Nói Live2D/3D & Khuôn mặt Biểu cảm 3D · v3.32.1
- **Current Phase**: Phase 46 (`v3.32.1` · `ielts-v215` · cục bộ)
- **Current Task**: Khôi phục shader khuôn mặt 2 lớp chuẩn `starglade-astra` (`js/sg/pilot-face.js`, `js/sg/pilots.js`, `js/speak-avatar3d.js`) cho toàn bộ nhân vật 3D (mắt, tròng mắt, lông mày, miệng, chớp mắt, biểu cảm chiến đấu & nhép miệng đồng bộ TTS) + đồng bộ tài liệu ViePilot. Tồn đọng tùy chọn: Phase 25B, 25C, 26C.
- **Last Activity**: 2026-12-27 · Khôi phục khuôn mặt 3D Starglade (`v3.32.1` · `ielts-v215`)
- **Main**: `v3.32.0` (`ielts-v214`, `codex/ielts-team` đồng bộ Live2D SDK cục bộ).

## Progress Overview
```
Phase 1: Ổn định và kiểm thử          [██████████] 100%
Phase 2: Nội dung kiểm tra            [██████████] 100%
Phase 3: Nói và Viết có tiêu chí      [██████████] 100%
Phase 4: Vòng lặp với Claude          [██████████] 100%
Phase 5: Máy chủ tuỳ chọn             [CANCELLED ] (100% local, không backend/API)
Phase 6: Kỷ luật học tập (FEAT-1)     [██████████] 100%
Phase 7: Thế giới Phiêu lưu 2D (RPG)  [██████████] 100% (đã thay bằng Thế giới 3D ở v1.22.0)
Phase 8: 3D Tower Defense (v1.50–1.52) [██████████] 100% (4/4 tasks · ielts-vp-p8-complete)
Phase 9: Từ Vựng Màn Hình Khóa (1.53)  [██████████] 100% (3/3 tasks · ielts-vp-p9-complete)
Phase 10–17: Web Push → Bento (1.63)   [██████████] 100% (v1.54.0 → v1.63.0)
Phase 18: Cài Đặt · Hình Nền · Pomo    [██████████] 100% (4/4 tasks · v1.64.0–1.64.4)
Phase 19: Từ Điển & Tra Cứu Từ Vựng    [██████████] 100% (3/3 tasks · v1.65.0–1.65.1 · main a37ba2b)
Phase 20A: Band 4–5 Core + Unit 1–4    [██████████] 100% (4/4 tasks · v1.66.0)
Phase 20B: Band 4–5 Unit 5–10          [██████████] 100% (3/3 tasks · v1.67.0–1.67.1)
Phase 21: Notion Light Bento Redesign  [██████████] 100% (4/4 tasks · v1.68.0)
Phase 22: Tester Feedback Fixes        [██████████] 100% (6/6 tasks · v1.69.0)
Phase 23A–24B: Linh Thú · PvP · Bảo vệ [██████████] 100% (v1.70.0 → v1.74.7)
Phase 25A: Nhiệm vụ linh hoạt        [██████████] 100% (6/6 tasks · v1.75.0)
Phase 25B: Tự học ngoài app          [░░░░░░░░░░] 0%   (0/5 tasks · sau Phase 26)
Phase 25C: Nhiệm vụ tự chọn           [░░░░░░░░░░] 0%   (0/4 tasks · sau Phase 26)
Phase 26A: Bảo mật + Chuyển máy P2P    [██████████] 100% (6/6 tasks · v1.76.0)
Phase 26B: Gửi Zalo PIN + Hướng dẫn   [██████████] 100% (5/5 tasks · v1.77.0)
Phase 26C: Ghép đôi + Gộp thông minh  [░░░░░░░░░░] 0%   (0/4 tasks · sau Phase 27)
Phase 27A: Thảo Nguyên Linh Thú 2.5D  [██████████] 100% (5/5 tasks · v1.78.0)
Phase 27B: Vườn Rau Củ + Chế biến     [██████████] 100% (4/4 tasks · v1.79.0)
Phase 27C: Sân Đấu 2.5D PvP + 5 Hệ    [██████████] 100% (4/4 tasks · v1.79.0)
Phase 28A: Matching từ gốc Nấc 1–3   [██████████] 100% (5/5 tasks · v2.2.0)
Phase 29A: Đọc từ gốc + Gap Filling   [██████████] 100% (5/5 tasks · v2.3.0)
Phase 29B: Chặng 2 Matching Headings  [██████████] 100% (4/4 tasks · v2.4.0)
Phase 29C: Chặng 3 Matching Features  [██████████] 100% (4/4 tasks · v2.5.0)
Phase 29D: Chặng 4 True/False/Not Given[██████████] 100% (4/4 tasks · v2.6.0)
Phase 29E: Chặng 5 Matching Info 4–5  [██████████] 100% (4/4 tasks · v2.7.0)
Phase 29F: Chặng 6 Multiple Choice    [██████████] 100% (4/4 tasks · v2.8.0)
Phase 29G: Chặng 7 Các dạng còn lại   [██████████] 100% (3/3 tasks · v2.9.0)
Phase 29H: Chặng 8 Thi thử            [██████████] 100% (4/4 tasks · v3.0.0)
Phase 30A: Nghe từ gốc + Số & đánh vần [██████████] 100% (5/5 tasks · v3.1.0–3.1.1)
Phase 30B: Nghe từ gốc · Form          [██████████] 100% (3/3 tasks · v3.3.0)
Phase 30C–G: Nghe từ gốc chặng 3–7    [██████████] 100% (16/16 tasks · v3.4.0)
Phase 33: Nói từ gốc 7 chặng          [██████████] 100% (9/9 tasks · v3.5.0)
Phase 31: Viết từng bậc đủ dạng       [██████████] 100% (4/4 tasks · v3.2.0)
Phase 32: Dọn nợ sau audit            [██████████] 100% (6/6 tasks · v3.2.1)
─────────────────────────────────────────────────────
Overall (đã lên kế hoạch):               [█████████░] còn Phase 25B, 25C, 26C
```

## Version Info

### Current Version
```
3.32.1 (service worker ielts-v215; APP_VERSION trong js/balance.js; package.json 3.32.1)
```

### Version History
| Version | Date | Milestone | Notes |
|---------|------|-----------|-------|
| 1.0–1.3 | 12/2026 | Phase 0 | Xem docs/PLAN.md mục "Đã xong" |
| 2.2.0–3.0.0 | 2026-12-15 | Phase 28A–29H | Matching từ gốc, 📖 Đọc từ gốc 8 chặng |
| 3.1.0–3.1.1 | 2026-12-15 | Phase 30A | 🎧 Nghe từ gốc chặng 1; đã lên main 49488a3 |
| 3.2.0 | 2026-12-15 | Phase 31 | Viết từng bậc: Task 1 đủ 7 dạng, Task 2 từng bậc 5 dạng |
| 3.2.1 | 2026-12-15 | Phase 32 | Sửa Practice Test Band 4–5; BUG-17, ENH-15–18 |
| 3.3.0 | 2026-12-15 | Phase 30B | 🎧 Nghe từ gốc chặng 2 Form Completion |
| 3.4.0 | 2026-12-16 | Phase 30C–30G | 🎧 Nghe từ gốc chặng 3–7 + Thi thử |
| 3.5.0 | 2026-12-16 | Phase 33 | 🗣️ Nói từ gốc 7 chặng |
| 3.6.0–3.20.0 | 2026-12-16–17 | Phase 31–38 | Starglade 3D Worlds, Linh Thú 3D, Chơi giải trí trên bản đồ |
| 3.21.0–3.22.0 | 2026-12-17 | Phase 39–40 | Tự thêm từ, Sổ tay thư mục, 216 Cách nói hàng ngày theo văn phong |
| 3.22.1 | 2026-12-17 | Audit & Fix | Chuẩn hoá học thuật Writing/Speaking, sửa layout màn dọc rộng, tối ưu Từ điển/Sổ tay |
| 3.22.2 | 2026-12-22 | Round 1 Fix | Sửa `boot()` chỉ ghi `seeded`/`sampleV2` khi `sample-lesson.json` tải thành công (`ielts-v195`), thêm `tests/boot-sample-play.mjs` |
| 3.23.0 | 2026-12-22 | Round 2 Feat | Task 1 DOCX ×2 (`wb1-consumer-2010`, `wb1-health-2002`, Ngày 15–16) + `Boost CAM 12` (4 Test, 12 bài, 445 từ, 48 mẫu câu, 72 câu Reading, dán cục bộ) |
| 3.23.1 | 2026-12-22 | Round 2 Audit | Hiệu đính ngữ cảnh 450 từ `Boost CAM 12` (`brain stem`, `bring up`, `compensation`…), AWL 12 bài, 96 câu Reading (`ielts-v197`, `db85eb3`) |
| 3.24.0 | 2026-12-22 | Round 3 Book | Chuyển hóa **toàn văn** PDF 37 trang `Boost CAM 12`: 12 bài đọc đầy đủ (sửa 25+ lỗi OCR/chính tả), 2 lớp tô sáng (Boost + gạch chân đỏ AWL), khớp 450/450 từ, 120 câu Reading (10/bài), 48 mẫu câu, TTS toàn bài/từng đoạn (`ielts-v198`) |
| 3.25.0 | 2026-12-22 | Band 4–5 Dict | Tra từ chạm-là-hiện cho 100% nội dung Kho bài → Ôn Tập Trung Band 4–5 (`js/b45-lookup.js`, 10 Units, Flashcard 4 tầng, Writing Ref, Practice Test, chế độ thi tắt tra từ, `.vp-pop` Lưu thẻ/Từ điển, `ielts-v199`) |

### Next Version
```
Chưa chốt. Ứng viên: Phase 25B/25C/26C còn tồn.
```

## Decision Log

| Date | Decision | Rationale | Phase |
|------|----------|-----------|-------|
| 2026-12-07 | Giữ PWA tĩnh, JS thuần, không build, không máy chủ | Ràng buộc SPEC mục 3 | Tất cả |
| 2026-12-07 | Kiểm thử khói trước khi tách module | Lưới an toàn cho refactor app.js 1.802 dòng | 1 |
| 2026-12-07 | Đổi dữ liệu qua migrate() + schemaVersion | Không mất dữ liệu người học | 1 |
| 2026-12-07 | Phần thưởng chỉ khi làm xong việc | Yêu cầu trực tiếp của người học | Tất cả |
| 2026-12-07 | Phase 5 bị chặn đến khi người học đồng ý | Có chi phí và cần tài khoản | 5 |
| 2026-12-07 | BUG-1 auto-logged by vp-audit Tier 3: Bấm đúp nút chấm điểm trong Ôn tập cộng EXP 2 lần và bỏ qua thẻ | `vp-audit` | Backlog |
| 2026-12-07 | BUG-2 auto-logged by vp-audit Tier 3: Mất cập nhật dữ liệu meta (log, hero, wallet) do đọc-sửa-ghi qua nhiều transaction | `vp-audit` | Backlog |
| 2026-12-07 | BUG-3 auto-logged by vp-audit Tier 3: Khôi phục sao lưu xoá sạch dữ liệu trước khi ghi, file hỏng là mất hết | `vp-audit` | Backlog |
| 2026-12-07 | BUG-4 auto-logged by vp-audit Tier 3: Game Lật cặp và Ghép từ hạ bậc thẻ sai; điểm "yếu" không bao giờ giảm | `vp-audit` | Backlog |
| 2026-12-07 | BUG-5 auto-logged by vp-audit Tier 3: Phần thưởng game và luyện nói không phụ thuộc kết quả, có thể cày vô hạn | `vp-audit` | Backlog |
| 2026-12-07 | BUG-6 auto-logged by vp-audit Tier 3: Service worker đếm sai số thẻ và sẽ hỏng khi nâng phiên bản IndexedDB | `vp-audit` | Backlog |
| 2026-12-07 | BUG-7 auto-logged by vp-audit Tier 2: Lệch phiên bản trong tài liệu và giao diện | `vp-audit` | Backlog |
| 2026-12-07 | ENH-1 auto-logged by vp-audit Tier 3: Hiệu năng: đọc toàn bộ thẻ nhiều lần mỗi thao tác | `vp-audit` | Backlog |
| 2026-12-07 | ENH-2 auto-logged by vp-audit Tier 3: Thuật toán ôn tập: tính thời gian quá hạn, rải ngày ôn, chọn từ cho game | `vp-audit` | Backlog |
| 2026-12-07 | ENH-3 auto-logged by vp-audit Tier 3: Giao diện và trợ năng trên điện thoại | `vp-audit` | Backlog |
| 2026-12-07 | vp-audit lần 2: BUG-1 sửa một phần (78b7f22); thêm BUG-8, ENH-4 (git/docs lệch), ENH-5 (kho bài tự nhận), ENH-6 (kết nối Claude máy tính), ENH-7 (luyện 4 kỹ năng) | `vp-audit` | Backlog |
| 2026-12-07 | ENH-4 xong: thư mục máy là bản clone git, docs lấy bản GitHub; BUG-7 xong; task 5.4 đã xong từ v1.3.1 | `vp-audit` | 5 |
| 2026-12-07 | BUG-1/2/3/5/8 xong (v1.3.3). Thử trên trình duyệt: 20 lần cộng song song đủ 20 (cách cũ còn 1); khôi phục tệp hỏng không đổi dữ liệu; nhập bank 2 lần còn 1 câu; Đọc 0 đúng không thưởng, làm lại trong ngày không cộng; Thẻ ghi nhớ bấm nhanh không thưởng; 0 lỗi console | `vp-auto` | Backlog |
| 2026-12-08 | vp-audit lần 3 (feat/world3d v1.21.1): thêm BUG-9 (kho hình 3D không làm mới), BUG-10 (trận 3D lỗi khi chưa có thẻ), BUG-11 (rời 3D không dừng giọng đọc), ENH-8 (hồ sơ theo dõi dừng ở Phase 7), ENH-9 (README/SPEC cho Thế giới 2D/3D); ENH-3 phát hiện lại ở HUD 3D | `vp-audit` | Backlog |
| 2026-12-07 | Game theo phong cách fantasy Âu Mỹ (không tu tiên). Gói hình theo module trong assets/, pixel .px → .svg, VRoid chỉ cho nhân vật/NPC; cache riêng ielts-assets-v1 | người học | v1.4 |
| 2026-12-07 | Tháp thử thách làm bằng HTML/CSS, không thư viện; hình Kenney Tiny Dungeon (CC0). Kaplay + Tiny Town để dành cho bản đồ làng | người học | v1.5.0 |
| 2026-12-08 | Cấp độ đổi thành Band hạng 0 → 8.5, theo 4 kỹ năng, chặn bởi ải và thi thử; giảm EXP thưởng lớn để lên Band chậm như thực tế | người học | v1.6.0 |
| 2026-12-08 | Kho từ tự động: khung từ CEFR-J 1.5 + Octanove C1/C2 (giấy phép mở, ghi nguồn), Claude soạn nghĩa/ví dụ/collocation; tự thêm 40 thẻ mới mỗi ngày | người học | v1.9.0 |
| 2026-12-08 | Lộ trình nội dung theo CEFR (A2–C1) quy đổi band, 15 chủ đề, hình minh hoạ bằng emoji để không vướng bản quyền; nhập vào không cộng điểm | người học | v1.8.0 |
| 2026-12-08 | Thay Band hạng bằng 11 bậc (0 Tân binh → 10 God): 7 chỉ số 0–100 mỗi bậc theo đúng kỹ năng đã làm, đủ 100 thì thi Thử thách thăng bậc có giờ, khó dần; vàng nhân theo bậc | người học | v1.7.0 |
| 2026-12-08 | FEAT-1 logged by `/vp-request`: Hệ thống kỷ luật học tập — 3 phiên/ngày, nhắc 3 lần, trừ EXP/vàng/chỉ số, tụt bậc và bài kiểm tra trí nhớ bắt buộc (chờ trước khi đẩy `main`) | người học | Backlog |
| 2026-12-09 | BUG-12 auto-logged by vp-audit Tier 1: TRACKER/HANDOFF/ROADMAP lệch trạng thái (v1.40–1.43 vs git v1.45 & working tree v1.48/25 chủ đề) | `vp-audit` | Backlog |
| 2026-12-09 | BUG-13 auto-logged by vp-audit Tier 2: README (1.43.0) lệch phiên bản; thiếu mục v1.49.0 (10 chủ đề mới) trong CHANGELOG/APP_VERSION | `vp-audit` | Backlog |
| 2026-12-09 | ENH-12 auto-logged by vp-audit Tier 2: ARCHITECTURE.md chưa phản ánh cấu trúc ES modules và Vercel API hiện tại | `vp-audit` | Backlog |
| 2026-12-09 | BUG-14 auto-logged by vp-audit Tier 3: Thư mục log cục bộ `data/tts_cache/logs/` chưa có trong `.gitignore` | `vp-audit` | Backlog |
| 2026-12-09 | ENH-13 auto-logged by vp-audit Tier 3: `api/tts.py` thiếu timeout tường minh và kiểm tra nguồn gọi Vercel | `vp-audit` | Backlog |
| 2026-12-09 | Lập Phase 8 (`v1.50.0`): 3D Tower Defense Vertical Slice (4 tasks: 8.1–8.4) từ `docs/brainstorm/session-2026-12-09.md` | `vp-evolve` | 8 |
| 2026-12-09 | Lập Phase 9 (`v1.53.0`): Từ Vựng Màn Hình Khóa, Sửa Icon Badge (`badge-96.png`) & Thông Báo Thông Minh (3 tasks: 9.1–9.3) từ `docs/brainstorm/session-2026-12-09-lockscreen-vocab.md` | `vp-evolve` | 9 |
| 2026-12-11 | Lập Phase 18 (`v1.64.0`): Nâng Cấp Toàn Diện Trang Cài Đặt (Hub 6 nhóm, Hồ sơ/Học tập, Studio Hình nền Từ vựng 6 bước, Pomodoro Lofi dọc dùng video nhân vật chính + Shiba của người học) — 4 tasks (18.1–18.4) từ `docs/brainstorm/session-2026-12-11-settings-hub-upgrade.md` | `vp-evolve` | 18 |
| 2026-12-11 | Lập & hoàn tất Phase 19 (`v1.65.0`): Từ Điển & Tra Cứu Từ Vựng (16.250 mục offline + tự động tra mạng không API key qua `api/dict.js` & CORS fallback) — 3 tasks (19.1–19.3) | `vp-evolve` + `vp-auto` | 19 |
| 2026-12-12 | Lập Phase 22 (`v1.69.0`, 6 tasks 22.1–22.6) từ `docs/brainstorm/session-2026-12-12-tester-feedback.md`: D1 Kiểm tra đầu vào đặt bậc nhân vật (Band ≤ ước tính, chỉ nâng) + đồng bộ 7 STAT; D2 Thi thử cộng STAT theo phần có trần/ngày; D3 Hợp đồng JSON gắn báo cáo + validator tự sửa alias + báo đủ lỗi; sửa layout Studio Hình nền (flex-shrink) | `vp-evolve` | 22 |
| 2026-12-12 | Hoàn tất & đẩy Phase 22 (`v1.69.0`) lên `main`. Lập Phase 23A–23C (`v1.70.0`→`v1.72.0`) từ `docs/brainstorm/session-2026-12-12-spirit-pets-economy.md` (D1 Pixel-art viền đậm, D2 PvP WebRTC 4 số + QR + AI Bot, D3 Chăm sóc nhẹ nhàng, D4 3 Phase); bắt đầu triển khai Phase 23A | `vp-evolve` + `vp-auto` | 23A |
| 2026-12-13 | Lập Phase 27A–27C (`v1.78.0`→`v1.80.0`, 13 tasks) từ `docs/brainstorm/session-2026-12-13-pet-world-25d.md`: Thảo Nguyên Linh Thú HD-2.5D màn hình dọc (Pokopia × Pokémon 3D), không bắt trực tiếp (D2), vườn rau củ học từ vựng tăng tốc chín (D3), 3 phase gọn (D4). Bắt đầu triển khai Phase 27A | `vp-evolve` + `vp-auto` | 27A |
| 2026-12-13 | Lập Phase 26A–26C (`v1.76.0`→`v1.78.0`, 14 tasks) từ `docs/brainstorm/session-2026-12-13-device-sync.md`: chuyển máy thuần frontend (P2P mã 6 số + QR quét trong app, không relay máy chủ), so sánh 2 máy + Hoàn tác 7 ngày; bảo mật S1 tệp Zalo mã hóa PIN, S2 vá lỗ hổng nhập tệp thiếu niêm phong, S3 đóng gói cục bộ PeerJS/QR. 25B–25C dời sau Phase 26. Bắt đầu Phase 26A | `vp-evolve` + `vp-auto` | 26A |
| 2026-12-13 | Lập Phase 25A–25C (`v1.75.0`→`v1.77.0`, 15 tasks) từ `docs/brainstorm/session-2026-12-13-flexible-quests.md`: D1 làm đủ A+B+C+D; D2 tự học ngoài app cần bằng chứng nhẹ + 3 câu kiểm tra; D3 tối đa 3 lần/ngày, vàng 50%, không tính xếp hạng; D4 5 nhiệm vụ cốt lõi + tự chọn 5 + 1 lượt đổi. Bắt đầu triển khai Phase 25A | `vp-evolve` + `vp-auto` | 25A |
| 2026-12-11 | Lập Phase 20A (`v1.66.0`, 4 tasks) & Phase 20B (`v1.67.0`, 3 tasks): Ôn Tập Trung Band 4–5 (10 Units độc lập tách riêng U9 The Passive/Diagram & U10 Modal Verbs/Discuss Both Views + Writing Reference + Lazy-load `data/band45/` + đồng bộ SRS thông minh) từ `docs/brainstorm/session-2026-12-11-band45-course.md` | `vp-evolve` | 20A–20B |

## Backlog

### Pending Requests
| ID | Type | Title | Priority | Status |
|----|------|-------|----------|--------|
| FEAT-1 | ✨ | Hệ thống kỷ luật học tập (3 phiên/ngày, suy giảm EXP/chỉ số, tụt bậc, test trí nhớ) | high | done (v1.10.0) |

## Blockers
- Phase 5: cần người học đồng ý chi phí/tài khoản.
- Câu hỏi mở chưa xác nhận: Band mục tiêu, Academic/General, giờ/ngày, ngày thi (không chặn Phase 1).

## Next Action
**Bản `v3.30.2` (`ielts-v209`) đã hoàn tất Workbook Band 4–5 điện tử (60 trang, 26 hình, 22 track lời thoại, 10 bộ đáp án) và đẩy lên `main` để triển khai Vercel.**
