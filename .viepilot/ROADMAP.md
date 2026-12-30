# IELTS Mỗi Ngày - Roadmap

## Milestone: Từ v1.3 đến v2.0

### Overview
- **Version**: 1.3 → 2.0 (mỗi phase là một bản theo `docs/PLAN.md`)
- **Goal**: Ổn định app đang chạy, mở rộng nội dung kiểm tra, thêm tiêu chí Nói/Viết, khép vòng lặp tuần với Claude; máy chủ chỉ khi người học đồng ý.
- **Phases**: 9 (8 hoàn tất, Phase 5 huỷ) + Deep Vocab v2 (`v1.46.0 → v1.49.0`)
- **Status**: `v3.34.0` (`ielts-v217`, cục bộ trên nhánh `codex/ielts-team`) — hoàn tất [Phase 48 · Thế giới game](phases/phase-48-games/SUMMARY.md), [Phase 47 · Nhiệm vụ theo tiến độ](phases/phase-47-quests/SUMMARY.md) và Phase 41A–46 (Band 4–5 → Band 7.0+, Xưởng Tiền tố/Hậu tố, Trung tâm Viết 7.0+ & 12 Dạng bài, Workbook Band 4–5 điện tử 60 trang, Phòng Luyện Nói Live2D/3D + Chẩn đoán Phát âm sai + Khôi phục khuôn mặt biểu cảm 3D Starglade). Còn tồn tùy chọn: Phase `41E`, `25B`, `25C`, `26C`.
- **Nguồn**: `docs/PLAN.md`, `docs/SPEC.md`, `docs/brainstorm/session-2026-12-07.md`

> Đã xong trước milestone này (Phase 0): v1.0 → v1.3, xem `docs/PLAN.md` mục "Đã xong".

---

### Phase 1: Ổn định và kiểm thử (v1.4)
**Goal**: App có lưới kiểm thử, dữ liệu an toàn khi đổi cấu trúc, người học biết khi có bản mới, mã dễ sửa.
**Estimated Tasks**: 5 · **Thời lượng**: ~1 tuần
**Dependencies**: Không
**Phase dir**: `.viepilot/phases/01-on-dinh-kiem-thu/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 1.1 | Kiểm thử khói Playwright | Chạy được với `python -m http.server 8080` + `node tests/smoke.mjs`; Đi qua mọi tab, kiểm tra đầu vào, mỗi game 1 lượt, mở rương, mua 1 món; Thoát mã khác 0 khi có lỗi console hoặc lỗi trang; Đạt trên bản hiện tại | M |
| 1.2 | Hàm migrate() và schemaVersion | Dữ liệu v1.3 (không có schemaVersion) được nâng lên schemaVersion 1, không mất khoá nào; Chạy nhiều lần không đổi kết quả (idempotent); Sao lưu/khôi phục mang theo schemaVersion; Kiểm thử khói có bước khôi phục file sao lưu cũ | M |
| 1.3 | Thông báo "Có bản mới, tải lại" | Đổi VERSION rồi tải trang: thông báo xuất hiện; Bấm "Tải lại" chạy bản mới, không phải đóng app hai lần; Không hiện ở lần cài đầu | S |
| 1.4 | Gom hằng số cân bằng | Không còn con số cân bằng rải rác trong logic; Giá trị giữ nguyên như SPEC 4.5; Kiểm thử khói đạt | S |
| 1.5 | Tách app.js thành module ES | Mọi module mới có trong `ASSETS`, app chạy offline; Không vòng phụ thuộc; Hành vi không đổi: kiểm thử khói đạt; app.js chỉ còn boot + router | L |

**Verification**:
- [ ] `node tests/smoke.mjs` đạt, 0 lỗi console
- [ ] Khôi phục một file sao lưu v1.3 rồi mở app: không mất dữ liệu
- [ ] Chạy offline sau lần mở đầu

---

### Phase 2: Nội dung kiểm tra (v1.5)
**Goal**: Bộ đề đủ lớn và đa dạng để ải Band đo năng lực thật, không đo trí nhớ đáp án.
**Estimated Tasks**: 4 · **Thời lượng**: ~2 tuần, Claude soạn
**Dependencies**: Phase 1
**Phase dir**: `.viepilot/phases/02-noi-dung-kiem-tra/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 2.1 | Mở rộng bộ đề x3 | Đủ số câu mỗi cấp; Mỗi câu có giải thích; JSON hợp lệ, kiểm thử khói đạt | L |
| 2.2 | Dạng câu IELTS mới | Mỗi dạng có ≥ 3 câu trong bộ đề; Chấm điền từ không phân biệt hoa thường, bỏ khoảng trắng thừa; Kiểm thử khói có 1 câu mỗi dạng | M |
| 2.3 | Không lặp câu đúng trong 14 ngày | Migration thêm seenCorrect rỗng; Thi lại ngay: không trùng câu đã đúng khi đủ câu; Thiếu câu vẫn đủ 22 câu | S |
| 2.4 | Quy ước bank theo bài | sample-lesson có bank 4–6 câu; Nhập bài có bank: câu xuất hiện trong thi thử; README có mẫu lời nhắn gửi Claude | S |

**Verification**:
- [ ] Mỗi cấp có ≥ 18 từ vựng, 18 ngữ pháp, 3 đọc, 3 nghe
- [ ] Thi lại ải không gặp câu đã đúng trong 14 ngày (khi còn đủ câu)
- [ ] Kiểm thử khói đạt

---

### Phase 3: Nói và Viết có tiêu chí (v1.6)
**Goal**: Người học luyện Nói/Viết theo đúng định dạng thi và tự chấm theo tiêu chí, có bài để Claude chấm.
**Estimated Tasks**: 3 · **Thời lượng**: ~2 tuần
**Dependencies**: Phase 1
**Phase dir**: `.viepilot/phases/03-noi-viet-tieu-chi/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 3.1 | Writing Task 1/2 có bảng tự chấm | Đếm từ, tối thiểu 150/250 từ mới nộp được; Bảng tự chấm ra điểm ước tính từng tiêu chí; EXP Viết chỉ cộng khi nộp; Bài lưu lại và xem được | L |
| 3.2 | Speaking Part 1/2/3 có giờ và ghi âm | Đồng hồ chạy đúng, có âm báo; Ghi âm nghe lại được trên Android và iPhone (nếu trình duyệt hỗ trợ); Có nút xoá bản ghi; EXP Nói chỉ khi nói đủ thời gian | M |
| 3.3 | Báo cáo kèm bài viết gần nhất | Báo cáo có bài viết gần nhất; Độ dài báo cáo hợp lý để dán vào Claude | S |

**Verification**:
- [ ] Viết bài, tự chấm, thấy trong báo cáo
- [ ] Ghi âm Part 2 và nghe lại
- [ ] Kiểm thử khói đạt

---

### Phase 4: Vòng lặp với Claude (v1.7)
**Goal**: Mỗi tuần Claude đọc báo cáo và trả kế hoạch tuần mà app dùng trực tiếp; người học thấy tiến bộ theo tuần.
**Estimated Tasks**: 2 · **Thời lượng**: ~1 tuần
**Dependencies**: Phase 1 (migrate), Phase 3 (báo cáo)
**Phase dir**: `.viepilot/phases/04-vong-lap-claude/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 4.1 | Nhập kế hoạch tuần | Kiểm tra hợp lệ trước khi lưu; Nhiệm vụ từ kế hoạch vẫn chỉ tự đánh dấu; Hết tuần quay về mặc định | M |
| 4.2 | Lịch sử báo cáo và biểu đồ Band ước tính | Biểu đồ SVG nét mảnh, kiểu Notion; Ghi rõ "ước tính"; Sao lưu mang theo lịch sử | M |

**Verification**:
- [ ] Dán kế hoạch mẫu: trọng tâm và nhiệm vụ tuần đổi theo
- [ ] Lịch sử hiện ≥ 2 tuần với dữ liệu mẫu

---

### Phase 5: Máy chủ tuỳ chọn (v2.0)
**Goal**: Chỉ khi người học đồng ý: thêm phần máy chủ nhỏ để có thông báo trên iPhone, đồng bộ, chấm Nói/Viết bằng Claude, và bộ hình nhân vật mới.
**Estimated Tasks**: 4 · **Thời lượng**: chưa ước lượng
**Dependencies**: Phase 1–4; người học đồng ý chi phí và tài khoản
**Gate**: BLOCKED cho đến khi người học đồng ý rõ ràng (câu hỏi mở số 2 và 3 trong SPEC).
**Phase dir**: `.viepilot/phases/05-may-chu-tuy-chon/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 5.1 | Web Push trên iPhone | iOS ≥ 16.4 nhận thông báo đúng giờ; Tắt được trong cài đặt | L |
| 5.2 | Đồng bộ nhiều máy | Không mất dữ liệu khi hai máy cùng sửa; Có thể tắt đồng bộ | XL |
| 5.3 | Chấm Nói/Viết bằng API Claude | Ghi rõ "ước tính"; Giới hạn số lượt mỗi ngày để kiểm soát chi phí | L |
| 5.4 | Bộ hình nhân vật mới | Không dùng tài sản có bản quyền; Hình đổi rõ khi lên cấp | L |

**Verification**:
- [ ] Mỗi tính năng có công tắc tắt được
- [ ] Chi phí tháng được người học duyệt trước

---

### Phase 6: Kỷ luật học tập & Kiểm tra trí nhớ (v1.10.0 · FEAT-1)
**Goal**: Duy trì kỷ luật học 3 phiên/ngày kèm nhắc học 3 khung giờ, tự động trừ EXP/vàng/7 chỉ số và tụt bậc khi bỏ học lâu, kèm bài kiểm tra trí nhớ bắt buộc khi nghỉ ≥ 1 ngày.
**Estimated Tasks**: 4 · **Thời lượng**: ~1 ngày
**Dependencies**: Không (ưu tiên hoàn thành trên nhánh `feat/vocab-bank` trước khi gộp `main`)
**Phase dir**: `.viepilot/phases/06-ky-luat-hoc-tap/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 6.1 | 3 phiên học/ngày & nhắc học 3 khung giờ | Cài đặt 3 giờ nhắc (Sáng/Chiều/Tối); `.ics` 3 sự kiện lặp hằng ngày + 3 link Google Calendar; `Hôm nay` hiện 0/3→3/3 chỉ tự đánh dấu khi học xong | M |
| 6.2 | Suy giảm EXP/vàng/7 chỉ số & tụt bậc | `applyDiscipline()` chạy sau `applyFreeze()`, idempotent, không phạt hồi tố; thiếu phiên -15 EXP/-20 vàng; bỏ 1 ngày -30 EXP/-5 chỉ số/-60 vàng; bỏ lâu tụt 7 chỉ số và tụt bậc khi trung bình về 0; ngày `frozen` miễn phạt | M |
| 6.3 | Bài kiểm tra trí nhớ bắt buộc khi bỏ ngày | Bỏ ≥ 1 ngày (0 học, 0 quest, không `frozen`) bật `pendingTest`; đề 10 câu ưu tiên từ thẻ `seen`; đạt ≥ 70% gỡ khóa; trượt < 70% phạt -15% chỉ số, -50 vàng, -40 EXP & `markWeak` từ sai | M |
| 6.4 | Báo cáo Claude, tài liệu, nâng phiên bản & kiểm thử 390×844 | Cập nhật `reportText()`, `APP_VERSION = '1.10.0'`, `sw.js` `ielts-v19`, `SPEC.md`/`RANK.md`/`PLAN.md`; kiểm thử Chromium 390×844 đạt 0 lỗi console, 0 tràn ngang | S |

**Verification**:
- [ ] Kịch bản đủ 3 phiên, thiếu phiên, bỏ 1 ngày + test trí nhớ (đạt/trượt), bỏ lâu tụt bậc, và ngày `frozen` đều chạy đúng trên 390×844
- [ ] 0 lỗi console, 0 giá trị âm, idempotent khi tải lại trang

---

### Phase 8: 3D Tower Defense — Thủ Thành Ngôn Ngữ (`v1.50.0`)
**Goal**: Xây dựng Vertical Slice dòng game 3D thứ hai tích hợp trong mục Trò chơi: bản đồ chữ S Isometric 3D (`world.glb`), 3 hệ tháp (`🏹 Cung`, `❄️ Băng`, `🔥 Pháo`), 5 đợt quái + Boss 3D, vòng lặp Hybrid gắn 4 kỹ năng IELTS và Chiêu cuối 🎙️ Phát âm (có fallback gõ từ).
**Estimated Tasks**: 4 · **Thời lượng**: ~1–2 ngày
**Dependencies**: `v1.49.0` (Deep Vocab v2 + Neural HD TTS + `assets/w3d/`)
**Phase dir**: `.viepilot/phases/08-tower-defense-3d/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 8.1 | Khung sân khấu 3D Isometric & Bản đồ chữ S | Bản đồ chữ S + 6–8 ô tháp raycast chạm 1 tay trên `390×844`, HUD gọn, thoát sạch WebGL | M |
| 8.2 | Hệ thống 3 loại Tháp, 5 đợt Quái & Boss 3D | Xây/nâng (`Lv1–3`)/bán 3 hệ tháp (`rogue`/`mage`/`barbarian`), 5 đợt `skel_*` + Boss Đợt 5, `1x/2x` | L |
| 8.3 | Vòng lặp Hybrid IELTS 4 kỹ năng & Chiêu cuối | Từ vựng/Nghe Neural HD/Ngữ pháp cộng Vàng + Overcharge; sai `markWeak()`; Chiêu cuối Micro + fallback Gõ từ | L |
| 8.4 | Tích hợp mục Trò chơi, Thưởng, SW & Kiểm thử `390×844` | Mở từ Trò chơi (25 chủ đề/Thẻ yếu), thưởng theo `GAME_FULL_PER_DAY`, `sw.js` `ielts-v68`, `td3d-play.mjs` & `smoke.mjs` đạt | M |

**Verification**:
- [ ] `node tests/td3d-play.mjs` và `node tests/smoke.mjs` đạt 100% trên `390×844` (0 lỗi console, 0 tràn ngang)
- [ ] Đủ 3 hệ tháp, 5 đợt + Boss, Chiêu cuối Micro + fallback Gõ từ, `markWeak()` khi sai
- [ ] `sw.js` chứa đủ module mới, chạy offline sau lần mở đầu

---

### Phase 9: Từ Vựng Màn Hình Khóa & Thông Báo Thông Minh (`v1.53.0` · Chặng 1 Local)
**Goal**: Sửa lỗi icon thanh trạng thái "ô vuông trắng" bằng `icons/badge-96.png` (cuốn sách mở + chữ `I` nền trong suốt), nâng cấp `sw.js` dựng thông báo Thẻ Từ Vựng & Nhiệm vụ có nút `🔄 Từ khác` / `✅ Đã nhớ` ngay trên màn hình khóa, thêm nút **📌 Ghim thẻ từ màn hình khóa** và tăng nhịp `periodicSync` lên 3 giờ.
**Estimated Tasks**: 3 · **Thời lượng**: ~1 buổi
**Dependencies**: `v1.52.0`
**Phase dir**: `.viepilot/phases/09-tu-vung-man-hinh-khoa/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 9.1 | Tạo biểu tượng thanh trạng thái trong suốt (`icons/badge-96.png`) | PNG 96×96 trắng trên nền alpha trong suốt (cuốn sách mở + chữ `I`), rõ nét ở 24dp | S |
| 9.2 | Nâng cấp `sw.js` hiển thị Thẻ Từ Vựng & Nhiệm vụ kèm nút màn hình khóa | Đọc IndexedDB dựng thẻ từ + phiên/nhiệm vụ, `badge-96.png`, actions `🔄 Từ khác`/`✅ Đã nhớ`, khung 07:00–22:00 | M |
| 9.3 | Nút Ghim màn hình khóa, nhịp `periodicSync` 3 giờ, SW & kiểm thử | Nút Ghim trong `viewMore`/`viewToday`, `periodicSync` 3h, `sw.js` `ielts-v72`, `smoke.mjs` đạt 11/11 | M |

**Verification**:
- [ ] `icons/badge-96.png` là PNG 96×96 RGBA có nền trong suốt
- [ ] Mọi thông báo dùng `badge: './icons/badge-96.png'` và có nút `🔄 Từ khác` / `✅ Đã nhớ`
- [ ] `node tests/smoke.mjs` đạt 11/11 checks trên `390×844` (0 lỗi console)

---

### Phase 18: Nâng Cấp Toàn Diện Trang Cài Đặt — Hub Menu Gọn, Studio Hình Nền Từ Vựng (6 Bước) & Đồng Hồ Pomodoro Lofi Dọc (`v1.64.0`)
**Goal**: Tái cấu trúc trang Cài đặt thành Hub Menu 6 nhóm kiểu Notion, bổ sung Hồ sơ & Cài đặt học nâng cao, Studio Hình nền Từ vựng 6 bước (Canvas 2D + font viết tay tiếng Việt offline + 1 chạm + nhắc `07:00`) và Đồng hồ Pomodoro Lofi toàn màn hình dọc `9:16` dùng video nhân vật chính + Shiba ngồi học, hiệu ứng thời tiết Canvas 60fps & nhạc nền Web Audio offline.
**Estimated Tasks**: 4 · **Thời lượng**: ~1–2 buổi
**Dependencies**: `v1.63.0` (`ielts-v94`)
**Phase dir**: `.viepilot/phases/18-cai-dat-hinh-nen-pomodoro/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 18.1 | Tái cấu trúc Hub Cài đặt 6 nhóm + Hồ sơ & Cài đặt học tập nâng cao | `viewMore()` dùng `state.sub` (Hub + 5 mục con + 2 thẻ nổi bật), lưu `profileName`/`studyGoal`/`maxReviewPerDay`/`newCardExercise`/`sfx`/`haptic`, 4 nút tốc độ đọc | M |
| 18.2 | Studio Hình nền Từ vựng 6 bước + Font viết tay tiếng Việt offline + Tạo nhanh 1 chạm | Wizard 6 bước khung `9:41`, font SIL OFL offline, 4 kiểu vẽ, IPA mặc định, tải PNG/Chia sẻ, 1 chạm & deep-link `?tab=more&wallpaper=quick` | L |
| 18.3 | Đồng hồ Pomodoro Lofi dọc `9:16` (Video Nhân vật + Shiba & Web Audio offline) | Video nền dọc `<video autoplay loop muted playsinline>` + poster WebP, đồng hồ `-5/+1/+5/+10` + preset, 5 hiệu ứng thời tiết Canvas, Web Audio 4 kênh + MP3, thẻ mini Mục tiêu/Từ yếu, `Wake Lock`, không cộng EXP/vàng | L |
| 18.4 | Đồng bộ Service Worker, Nhắc `07:00`, Tài liệu & Kiểm thử toàn diện `390×844` | `APP_VERSION = '1.64.0'`, `sw.js` `ielts-v95`, `ASSET_CACHE` `ielts-assets-v5`, `docs/SPEC.md`, `CHANGELOG.md`, `tests/settings-hub.mjs` & `tests/smoke.mjs` đạt 100% | M |

**Verification**:
- [ ] Hub Cài đặt gọn kiểu Notion, đủ 5 trang con, bảo toàn 100% tính năng cũ
- [ ] Studio Hình nền xuất PNG sắc nét ≥ 1080px, font tiếng Việt offline chuẩn, 1 chạm hoạt động
- [ ] Pomodoro phát video nền dọc mượt, Web Audio offline không lỗi, không cộng EXP/vàng
- [ ] `node tests/settings-hub.mjs` và `node tests/smoke.mjs` đạt 100% trên `390×844` (0 lỗi console, 0 tràn ngang)

---

### Phase 19: Từ Điển & Tra Cứu Từ Vựng Thông Minh (`v1.65.0`)
**Goal**: Thêm tính năng Từ điển Anh ↔ Việt thông minh mở từ mọi màn hình (nút `🔍` thanh trên cùng + `Ctrl+K` + lối tắt Kho bài), kết hợp kho Offline hợp nhất ~15.000+ mục (`data/dict.json`) với tra cứu trực tuyến tự động không cần API key (`api/dict.js` + CORS fallback), thẻ kết quả sổ tay Notion, lọc từ loại, nghe phát âm từ & ví dụ, lưu 1 chạm vào Kho SRS và lịch sử tra cứu.
**Estimated Tasks**: 3 · **Thời lượng**: ~1 buổi
**Dependencies**: `v1.64.4` (`ielts-v99`)
**Phase dir**: `.viepilot/phases/19-tu-dien-tra-cuu/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 19.1 | Biên dịch kho Từ điển Offline (`data/dict.json`) & Serverless Proxy (`api/dict.js`) | `data/dict.json` ≥ 14.000 mục song ngữ hợp lệ, `api/dict.js` sạch cú pháp không cần API key | M |
| 19.2 | Module Từ điển sổ tay Notion, Lọc từ loại, Tra mạng tự động & Lưu SRS 1 chạm | Tra 2 chiều `< 15ms`, tự động tra mạng cho từ/cụm ngoài kho, tô vàng/xanh, nghe từ & ví dụ, `🔖 Lưu` không cộng EXP/vàng | L |
| 19.3 | Tích hợp nút `🔍` toàn cục, Lối tắt Kho bài, Đồng bộ SW & Kiểm thử `390×844` | Nút `#dictBtn`, `Ctrl+K`, lối tắt Kho bài, `v1.65.0` (`ielts-v100`), `tests/dict.mjs` & `tests/smoke.mjs` PASS 100% | M |

---

### Phase 20A: Ôn Tập Trung Band 4–5 — Kiến Trúc, Writing Reference & Unit 1–4 (`v1.66.0`)
**Goal**: Thay thế "Ôn Cấp Tốc Unit 1–4" bằng khóa học có cấu trúc chuẩn **"Ôn Tập Trung Band 4–5"** (Complete IELTS Bands 4–5 · 10 Units + Writing Reference), với kiến trúc lazy-load `data/band45/`, engine mới `js/band45.js` (Vocabulary 4 tầng + bài tập, Grammar Lý thuyết + sửa lỗi, Writing Studio 4 bước có bài mẫu highlight + phân tích cục bộ & Gemini Grader, Boss Fight 10 câu, Writing Reference Drawer), seed data đầy đủ Unit 1–4 (kế thừa 113 thẻ sâu + bảo toàn tiến độ cũ `sprintU14`), và kiểm thử Playwright.
**Estimated Tasks**: 4 · **Thời lượng**: ~1 buổi
**Dependencies**: `v1.65.1` (`ielts-v101`)
**Phase dir**: `.viepilot/phases/20a-band45-core/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 20A.1 | Khởi tạo `data/band45/index.json` (10 Units) & `data/band45/writing-ref.json` | JSON hợp lệ, đủ metadata 10 Units (tách riêng U9 The Passive/Diagram & U10 Modal Verbs/Discuss Both Views), Writing Reference đủ 8 nhóm Useful Language + Checklist Task 1/2 | M |
| 20A.2 | Seed data đầy đủ Unit 1–4 (`data/band45/u01.json` → `u04.json`) | Kế thừa trọn vẹn 113 thẻ sâu 8 chiều, thêm Grammar Theory đối chiếu Cambridge Grammar, bài tập Vocab/Grammar/Boss có `explanation` tiếng Việt, Writing Studio đầy đủ (bảng/biểu đồ, dàn bài tương tác, bài mẫu highlight, checklist) | L |
| 20A.3 | Engine `js/band45.js` + Giao diện responsive (`styles.css`) | Hub 10 Units + Writing Reference Drawer + 4 tab/Unit (Từ vựng · Ngữ pháp · Viết · Boss Fight) + đồng bộ SRS từng Unit + tích hợp `analyzeWriting()` & `openGeminiGrader()`, không lỗi tràn ngang mobile/tablet | L |
| 20A.4 | Thay thế điểm gắn Sprint U1–4, Migrate tiến độ & Kiểm thử Playwright | Thay nhãn ở Hôm nay (`js/today-ui.js`), Trò chơi (`app.js`), migrate `sprintU14` → `band45`, `v1.66.0` (`ielts-v102`), `tests/band45.mjs` & `tests/smoke.mjs` PASS 100% | M |

---

### Phase 20B: Ôn Tập Trung Band 4–5 — Seed Data Đầy Đủ Unit 5–10 (`v1.67.0`)
**Goal**: Hoàn thiện trọn bộ khóa học Complete IELTS (Bands 4–5) 10 Units bằng cách biên soạn seed data đầy đủ cho Unit 5–10 (Animal world, Being human, Literacy skills, Tourist attractions, Every drop counts [The Passive + Diagram], Building design [Modal Verbs + Commas + Discuss Both Views]) ~170+ thẻ sâu 8 chiều, Grammar Theory & Bug-Fix, Writing Studio, Boss Fight & cache offline.
**Estimated Tasks**: 3 · **Thời lượng**: ~1 buổi
**Dependencies**: Phase 20A (`v1.66.0`)
**Phase dir**: `.viepilot/phases/20b-band45-u5-10/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 20B.1 | Seed data đầy đủ Unit 5, 6, 7 (`u05.json`, `u06.json`, `u07.json`) | ~90 thẻ sâu 8 chiều, Grammar Theory (C/U nouns, Conditionals, Trend Prepositions & Nominalisation), Writing Studio (2 Charts, Opinion, Line Graph) + Boss Fight | L |
| 20B.2 | Seed data đầy đủ Unit 8, 9, 10 (`u08.json`, `u09.json`, `u10.json`) | ~90 thẻ sâu 8 chiều, Grammar Theory (Fact/Opinion adj & Relative pronouns, The Passive & Sequencers, Modal verbs & Commas), Writing Studio (Two-part, Diagram/Process, Discuss Both Views) + Boss Fight | L |
| 20B.3 | Kích hoạt đủ 10 Units, Cache Offline `sw.js` & Kiểm thử trọn bộ | `ready: true` cả 10 Units, `v1.67.0`, `docs/SPEC.md` & `CHANGELOG.md`, Playwright test quét hợp lệ toàn bộ 10 Units PASS 100% | M |

---

### Phase 21: Nâng Cấp Toàn Diện Bố Cục & Hệ Thống Thiết Kế Notion Light Bento (`v1.68.0`)
**Goal**: Chuẩn hóa toàn bộ 5 màn hình chính và Sidebar Desktop theo phong cách Notion Light tinh tế (nền `#f7f7f5`, thẻ nổi `#ffffff` viền mảnh, bỏ gradient cầu vồng gắt): Focus Stage `680px` cho Ôn tập, Bento Hub 2 hàng cho Kho bài (Band 4–5 + Lộ trình + 3 ô phụ), Bento 2 cột Game 3D + lưới 3 cột Mini-game cho Trò chơi, Segmented Skill Bar 2 cấp cho Luyện tập, và lối tắt nhanh ở đáy Sidebar Desktop.
**Estimated Tasks**: 4 · **Thời lượng**: ~1 buổi
**Dependencies**: `v1.67.1` (`ielts-v104`)
**Phase dir**: `.viepilot/phases/21-ui-bento-redesign/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 21.1 | Global Notion Canvas, Desktop Sidebar Quick Tools & vị trí `.sw-update` | Nền `#f7f7f5` + thẻ nổi `#fff`, đáy Sidebar Desktop có `Pomodoro · Hình nền · Cài đặt`, `.sw-update` góc dưới-phải không đè tiêu đề | M |
| 21.2 | Tái thiết kế Kho bài (Bento Hub 2 hàng) & Trò chơi (2-col 3D + 3-col Mini-game) | Không còn dải gradient cầu vồng 1000px; Band 4–5 nổi bật ở Kho bài; 2 Game 3D song song & mini-games lưới 3 cột Desktop | L |
| 21.3 | Focus Stage `680px` cho Ôn tập & Segmented 2-tier Tabs cho Luyện tập | Thẻ Flashcard căn giữa `680px` sắc nét, nút chấm cân đối; Luyện tập phân tách rõ hàng Kỹ năng chính vs Chế độ phụ | M |
| 21.4 | Kiểm thử 4 bộ test tự động & kiểm duyệt ảnh chụp 3 thiết bị (`390×844`, `1024×768`, `1440×900`) | `smoke.mjs`, `band45.mjs`, `dict.mjs`, `settings-hub.mjs` PASS 100%, 0 tràn ngang, 0 lỗi console | M |

---

### Phase 22: Sửa Lỗi Từ Tester — Đồng Bộ Nhân Vật, Hợp Đồng JSON Cho AI & Bố Cục Studio Hình Nền (`v1.69.0`)
**Goal**: Xóa mâu thuẫn "2 hệ Band" (Kiểm tra đầu vào Band 5.5 nhưng nhân vật Bậc 0 · Band 0.0), cho Thi thử góp chỉ số STAT, giúp AI ngoài trả về JSON kế hoạch tuần đúng ngay lần đầu (hợp đồng JSON + validator tự sửa + báo đủ lỗi), và sửa ô lựa chọn Studio Hình nền bị khung mô phỏng đè.
**Estimated Tasks**: 6 · **Thời lượng**: ~1 buổi
**Dependencies**: `v1.68.2` (`ielts-v107`)
**Source**: `docs/brainstorm/session-2026-12-12-tester-feedback.md` (D1–D3 đã chốt)
**Phase dir**: `.viepilot/phases/22-tester-feedback/`

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 22.1 | Placement Seeding: đặt bậc nhân vật theo Band ước tính + đồng bộ 7 STAT theo band từng kỹ năng | `tier = max i có TIERS[i].band ≤ overall` (5.5 → Bậc 7), chỉ nâng không hạ; `st[k] = clamp(50 + (bands[k] − overall)·40, 10, 90)` khi nâng bậc; ghi `rank.seededFrom`; màn hình kết quả báo "Nhân vật thức tỉnh → Bậc N" | M |
| 22.2 | Thi thử cộng STAT theo phần + Band hiển thị thống nhất | Mỗi phần Voc/Gra/Rea/Lis cộng `round(pct·12)` điểm STAT (trần 15 điểm/kỹ năng/ngày, lưu `rank.mockDay`); thẻ nhân vật kèm dòng "Ước tính kiểm tra: Band X"; chưa kiểm tra → CTA đặt bậc | M |
| 22.3 | Hợp đồng JSON cho AI gắn cuối báo cáo + nút "📜 Chỉ sao chép luật JSON" | Luật sinh tự động từ `STATS`, `WEEKLY_METRICS` (kèm `max`), `DIFF`; có schema `lessons {lesson, vocab[], collocations[]}`, 1 ví dụ hợp lệ theo trọng tâm người học; quy tắc "chỉ 1 khối ```json" | M |
| 22.4 | Validator kế hoạch tuần thông minh + xem trước + sao chép lỗi gửi lại AI | Alias `d` (easy/medium/hard/challenge, dễ/vừa/khó…) & `metric` (writing_words→words, listen→listening…); `need` vượt trần → kẹp; `week` sai → thứ Hai tuần này; `lessons` dạng chuỗi không chặn ("Complete IELTS · Unit N" → ghi chú link Unit N); báo **tất cả** lỗi một lần; nút "📋 Sao chép lỗi gửi lại AI" | L |
| 22.5 | Sửa bố cục Studio Hình nền 6 bước | `.wp-shell > *{flex-shrink:0}`, `.wp-stage{flex:1 0 auto}`, khung mô phỏng co theo `dvh`; đáy `.wp-ctrl` ≤ đỉnh `.wp-stage` ở `360×640`, `412×892`, `768×1024` cả 6 bước | S |
| 22.6 | Kiểm thử & phát hành `v1.69.0` | Bộ mới `tests/phase22.mjs` (seed bậc, STAT thi thử, contract, validator alias/đủ lỗi, layout wallpaper) PASS; 4 bộ cũ PASS; bump `APP_VERSION`, SW `ielts-v108`, CHANGELOG | M |

---

### Phase 23A: Kinh Tế RPG, Điểm Danh, Túi/Cửa Hàng Mới & Hệ Thống Linh Thú + 5 Bộ Asset Đầu Tiên (`v1.70.0`)
**Goal**: Tái cân bằng thưởng vàng/EXP, bổ sung Điểm danh 7 ngày & Hộp quà, thiết kế lại Túi đồ/Cửa hàng chuẩn RPG có tab & độ hiếm, tạo bộ asset pixel-art (5 loài × 4 dạng + trứng Lv1/Lv2 + 4 nền cảnh), và tích hợp Thẻ Linh Thú tương tác ngang ngay dưới Thẻ Nhân Vật (3 ô, đảo nhanh góc trái trên, ăn/uống/tắm/chơi, nở trứng Lv1–3, tiến hóa Lv10/30/100).
**Estimated Tasks**: 6 · **Dependencies**: `v1.69.0` (`ielts-v108`)
**Source**: `docs/brainstorm/session-2026-12-12-spirit-pets-economy.md` (D1–D4 đã chốt)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 23A.1 | Tạo bộ asset pixel-art (5 Linh Thú × 4 dạng + Trứng Lv1/Lv2 + 4 Nền cảnh Habitat) & tách nền sạch alpha | 20 sprite pet nền trong suốt sạch (`assets/pets/`), 2 sprite trứng (`egg-crack.png`, `egg-half.png`), 4 nền cảnh ngang (`assets/pets/bg/`), không dính nền giả | L |
| 23A.2 | Tái cân bằng kinh tế (`js/balance.js`) & `js/pet-data.js` (20 loài schema, 5 loài full asset/skills, vật phẩm chăm thú, điểm danh 7 ngày) | `DIFF` nâng lên `25/50/90/160 🪙`, danh mục thức ăn/nước/xà phòng/đồ chơi/trứng/nền cảnh đầy đủ | M |
| 23A.3 | Engine nuôi Linh Thú (`js/pet-engine.js`) | Quản lý tối đa 3 ô; thanh EXP/No/Khát/Sạch/Vui giảm mượt theo thời gian thực (chế độ nhẹ nhàng, không chết); Lv1 trứng nứt → Lv2 nở 1/2 → Lv3 con non lớn dần theo Lv → Lv10/30/100 tiến hóa; tương thích ngược `meta` | L |
| 23A.4 | Điểm danh 7 ngày, Hộp quà & Thiết kế lại Túi đồ / Cửa hàng RPG (`js/checkin-shop.js`, `app.js`) | Nút Điểm danh có chấm đỏ trên `Hôm nay`; modal 7 ngày tặng vàng + đồ ăn/nước/trứng; Túi đồ & Cửa hàng dạng lưới 5 tab với viền độ hiếm & mua x1/x5 | L |
| 23A.5 | Thẻ Linh Thú ngang tương tác ngay dưới Hero Card (`js/pet-widget.js`, `styles.css`, `app.js`) | Nằm ngay dưới `.herocard`; nút đảo nhanh `[1][2][3]` góc trái trên; linh thú đi qua đi lại, chạm tương tác, dọn 💩, ăn/uống/tắm/chơi có hiệu ứng, đổi nền cảnh | L |
| 23A.6 | Cập nhật SW (`ielts-v109`), `APP_VERSION` (`1.70.0`) & kiểm thử `tests/phase23a.mjs` | Suite `tests/phase23a.mjs` PASS + 4 suite cũ PASS, 0 lỗi console trên mobile/desktop | M |

### Phase 23B: Đấu Trường Chiến Đấu Linh Thú PvP 2 Người (`v1.71.0`)
**Goal**: Đấu trường 2D đối kháng phong cách *Monster Battle* cho 2 thiết bị gần nhau (Phòng 4 số + Mã QR qua WebRTC P2P chạy cả iOS & Android + Đấu Máy AI offline); chung bộ câu hỏi IELTS có đếm ngược theo dạng câu, đúng trước đánh trước, sai/lụi tự trừ HP, kỹ năng riêng từng loài.
**Estimated Tasks**: 4 · **Dependencies**: Phase 23A (`v1.70.0`)

### Phase 23C: Mở Rộng Đủ 20 Loài Linh Thú & Bách Khoa Linh Thú (`v1.72.0`)
**Goal**: Hoàn thiện bộ asset pixel-art & kỹ năng cho 15 loài còn lại và giao diện Bách Khoa Linh Thú (PetDex 20/20).
**Estimated Tasks**: 3 · **Dependencies**: Phase 23B (`v1.71.0`)

### Phase 24A: Bảo Vệ Bản Quyền, Chống Chụp/Sao Chép, Anti-Cheat & Từ Điển Nổi Khóa Khi PvP (`v1.73.0`)
**Goal**: Dựng hàng rào bảo vệ web nhiều lớp (Privacy Curtain + Watermark bản quyền + chặn phím tắt chụp/in/DevTools + Domain Lock + chống bot clone web `robots.txt`/`middleware.js`), niêm phong SHA-256 chống sửa tay IndexedDB + chống tua đồng hồ, và nâng cấp Từ điển sang dạng nổi không che bài học/game nhưng khóa cứng khi đang Chiến Đấu Linh Thú PvP.
**Estimated Tasks**: 5 · **Dependencies**: Phase 23C (`v1.72.1`)
**Source**: `docs/brainstorm/session-2026-12-12-security-drm-dict.md` (D1–D4 đã chốt)

### Phase 24B: Đóng Gói Obfuscate Frontend Tự Động Khi Deploy (`v1.74.0`)
**Goal**: Tạo script build `tools/build-protected.mjs` làm rối mã nguồn JS và loại bỏ sourcemap khi xuất bản production.
**Estimated Tasks**: 2 · **Dependencies**: Phase 24A (`v1.73.0`)

---

### Phase 25A: Nhiệm Vụ Linh Hoạt — "Học ở đâu trong app cũng tính" (`v1.75.0`)
**Goal**: Gỡ ràng buộc nhiệm vụ gắn chặt với màn hình. Mọi nơi học trong app (Ôn tập, Ôn Tập Trung Band 4–5, Kho bài học theo bài, Từ điển, Pomodoro) đều cộng vào cùng bộ đếm kỹ năng; mỗi nhiệm vụ hiển thị nguồn đã tính.
**Estimated Tasks**: 6 · **Dependencies**: `v1.74.7` (`ielts-v125`)
**Source**: `docs/brainstorm/session-2026-12-13-flexible-quests.md` (D1–D4 đã chốt)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 25A.1 | Bộ ghi học tập chung `recordStudy(kind, n, source)` + sổ nguồn `studySrc` theo ngày + cầu nối sự kiện `ielts:study` cho mô-đun độc lập | `bump()` cũ vẫn chạy (nguồn `core`); `studySrc[ngày][kind][source]` cộng dồn; sự kiện `window` `ielts:study` ghi đúng và gọi `checkQuests()` | M |
| 25A.2 | Band 4–5 tính đúng kỹ năng | Từ vựng → `reviews` (số câu) + `linked` (khi đạt); Ngữ pháp → `grammar` (số câu đúng); Boss → `boss`/`bossPerfect` + `games`; trần thưởng vàng/EXP dùng bộ đếm riêng `b45` | M |
| 25A.3 | Kho bài học theo bài (Thẻ 4 tầng, Bài tập 3 mức, Nghe viết) tính vào nhiệm vụ | `ctx.onStudy` trong `js/lesson-loop.js`: xong Thẻ → `reviews` += số thẻ; xong Bài tập → `reviews` += số câu (+`linked` khi đạt); xong Nghe viết → `reviews` += số câu | M |
| 25A.4 | Từ điển & Pomodoro ghi nhận học tập | Tra từ → `lookups`; lưu từ vào kho → `dictSaved`; xong 1 phiên Pomodoro → `focus` += số phút (chuẩn bị cho nhiệm vụ 25B) | S |
| 25A.5 | Giao diện Bảng Nhiệm vụ hiển thị nguồn & chữ "mọi nguồn" | Nhiệm vụ có dòng nguồn ví dụ "12/20 · 8 Band 4–5 · 4 Ôn tập"; tiêu đề "Ôn 20 lượt từ vựng", "Đúng 5 câu ngữ pháp" kèm gợi ý nơi học; không tràn ở 360px | M |
| 25A.6 | Kiểm thử & phát hành `v1.75.0` | Bộ mới `tests/phase25a.mjs` PASS + 5 bộ cũ PASS; bump `APP_VERSION`, SW `ielts-v126`; chụp kiểm chứng trình duyệt 0 lỗi console | M |

### Phase 25B: Ghi Nhận Tự Học Ngoài App Có Kiểm Chứng + Nhiệm Vụ "Học Tập Trung" (`v1.76.0`)
**Goal**: Nút "＋ Ghi nhận tự học" cho học ngoài app (sách, PDF Band 4–5, YouTube, lớp học) với bằng chứng nhẹ theo loại + 3 câu kiểm tra nhanh; từ học ngoài thành thẻ SRS; trần 3 lần/ngày, vàng 50%, không tính Bảng xếp hạng; thêm nhiệm vụ "Học tập trung 25 phút" (Pomodoro).
**Estimated Tasks**: 5 · **Dependencies**: Phase 25A (`v1.75.0`)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 25B.1 | Modal "＋ Ghi nhận tự học" (loại kỹ năng, nguồn, số phút) | 6 loại: Từ vựng · Ngữ pháp · Nghe · Đọc · Viết · Nói; 5 nguồn (Sách, PDF, YouTube, Lớp học, Khác) | M |
| 25B.2 | Bằng chứng theo loại + 3 câu kiểm tra | Từ vựng: ≥ 5 từ → thành thẻ SRS + 3 câu; Viết: đếm từ thật; Nghe/Đọc: tóm tắt ≥ 15 từ tiếng Anh; Ngữ pháp: 3 câu cùng chủ điểm; Nói: ghi âm 30s | L |
| 25B.3 | Trần chống gian lận & ghi sổ | Tối đa 3 lần/ngày; vàng 50%; nguồn `self` không tính Bảng xếp hạng/Thi thử; có cộng Nhật ký cường độ học | M |
| 25B.4 | Nhiệm vụ "Học tập trung 25 phút" | Đếm `focus` từ Pomodoro (kể cả khi học sách ngoài) | S |
| 25B.5 | Kiểm thử & phát hành `v1.76.0` | `tests/phase25b.mjs` PASS + bộ cũ PASS | M |

### Phase 25C: Nhiệm Vụ Tự Chọn Theo Mục Tiêu (`v1.77.0`)
**Goal**: Mỗi ngày 5 nhiệm vụ cốt lõi theo điểm yếu + người học tự chọn thêm 5 + 1 lượt đổi/ngày; chế độ "Đang tập trung Band 4–5" ưu tiên gợi ý mục Band 4–5.
**Estimated Tasks**: 4 · **Dependencies**: Phase 25A (`v1.75.0`)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 25C.1 | 5 nhiệm vụ cốt lõi tự động theo kỹ năng yếu | Chọn theo STAT thấp nhất, ổn định trong ngày | M |
| 25C.2 | Chọn thêm 5 nhiệm vụ + 1 lượt đổi/ngày | Lưu `questPick[ngày]`; không đổi nhiệm vụ đã xong | M |
| 25C.3 | Chế độ "Đang tập trung Band 4–5" | Nút "Làm →" mở thẳng Unit Band 4–5 đang học | M |
| 25C.4 | Kiểm thử & phát hành `v1.77.0` | `tests/phase25c.mjs` PASS + bộ cũ PASS | M |

---

### Phase 26A: Nền Bảo Mật Nhập Dữ Liệu + Chuyển Máy P2P Bằng Mã 6 Số / QR (`v1.76.0`)
**Goal**: Người ít rành công nghệ chuyển toàn bộ kết quả học từ điện thoại sang máy tính/máy tính bảng chỉ bằng **gõ 6 số hoặc quét QR trong app**, dữ liệu đi **thẳng máy ↔ máy (WebRTC)**, không backend, mã hóa đầu-cuối; đồng thời vá lỗ hổng gian lận qua đường nhập tệp.
**Estimated Tasks**: 6 · **Dependencies**: `v1.75.0` (`ielts-v126`)
**Source**: `docs/brainstorm/session-2026-12-13-device-sync.md` (D1–D4 + S1–S3 đã chốt; ràng buộc chỉ frontend)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 26A.1 | Bộ lọc gói dữ liệu an toàn `js/sync-guard.js` + vá `restoreBackup()` (S2) | Danh sách trắng store (`cards`,`texts`,`meta`), loại khóa riêng thiết bị (`notify`, `__clock__`, `wallpaperBg`…), giới hạn kích thước/chuỗi; khóa bảo vệ (`wallet`,`rank`,`spiritPets`,`petBag`,`checkin`,`inv`) thiếu/sai niêm phong → giữ giá trị & niêm phong máy nhận; đặt lại mốc chống tua giờ | M |
| 26A.2 | Đóng gói cục bộ PeerJS + QRCode + jsQR vào `vendor/` (S3) | `vendor/peerjs/`, `vendor/qrcode/`, `vendor/jsqr/` ESM 1 tệp; Đấu Linh Thú dùng bản cục bộ; không còn `import('https://esm.sh/...')` cho 3 thư viện này; SW precache | M |
| 26A.3 | Giao thức chuyển máy mã hóa `js/device-sync.js` | Mã 6 số dùng 1 lần, hết hạn 5 phút, khóa phòng sau người đầu tiên; QR mang thêm bí mật 128-bit; ECDH P-256 → HKDF → AES-GCM; mã xác minh 4 ký tự 2 phía; nén gzip, chia khúc 64KB, ≤ 25MB, timeout 60s; SHA-256 toàn gói | L |
| 26A.4 | Áp dụng gói an toàn + Hoàn tác 7 ngày | Tóm tắt 2 máy (tên, Bậc, số thẻ, nhớ chắc, chuỗi, lần học cuối); tự chụp bản cũ vào kho riêng trước khi ghi; nút Hoàn tác 7 ngày, tự xóa sau hạn; cảnh báo lần 2 khi máy gửi ít tiến độ hơn hẳn | M |
| 26A.5 | Giao diện: Cài đặt "Thiết bị & Đồng bộ", Nhận (mã to + QR + đếm ngược), Gửi (gõ 6 số / 📷 quét QR trong app), banner máy mới, CSP `camera=(self)` | Chữ to, 3 bước, cảnh báo "chỉ gửi sang máy của chính bạn"; camera tắt ngay khi quét xong; không tràn ở 360px | L |
| 26A.6 | Kiểm thử & phát hành `v1.76.0` | `tests/phase26a.mjs` (niêm phong thiếu/sai, gói bị sửa 1 byte, gói quá lớn, khóa riêng thiết bị, mã hóa/giải mã, mã xác minh trùng 2 phía) + bộ cũ PASS; thử chuyển thật giữa 2 trình duyệt | M |

### Phase 26B: Gửi Qua Zalo (Tệp Mã Hóa PIN) + Kéo-Thả + Hướng Dẫn Có Hình (`v1.77.0`)
**Goal**: Đường dự phòng khi P2P không thông: chia sẻ tệp qua Zalo/Messenger (`navigator.share`) mã hóa AES-GCM bằng PIN 6 số (PBKDF2 ≥ 200.000 vòng), ô kéo-thả trên máy tính, trang hướng dẫn 3 bước có hình, gợi ý cùng Wi-Fi.
**Estimated Tasks**: 5 · **Dependencies**: Phase 26A (`v1.76.0`)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 26B.1 | Định dạng tệp chuyển máy mã hóa `js/sync-file.js` (S1) | PIN 6 số ngẫu nhiên hiện to lúc xuất; PBKDF2-SHA256 600.000 vòng + muối 16 byte → AES-GCM; nén gzip; sai PIN bị từ chối; khóa thử sau 5 lần sai liên tiếp (chờ 30 giây) | M |
| 26B.2 | Gửi qua Zalo / Messenger (`navigator.share` tệp) + tải xuống dự phòng | Không bao giờ đưa PIN vào nội dung chia sẻ; máy không hỗ trợ chia sẻ tệp → tải tệp + hướng dẫn gửi Zalo "Cloud của tôi" | S |
| 26B.3 | Nhận bằng tệp: kéo-thả toàn màn hình + nút chọn tệp + nhập PIN | Kéo tệp vào cửa sổ hiện lớp phủ "Thả tệp vào đây"; nhận dạng tệp chuyển máy / tệp sao lưu cũ; dùng chung bộ lọc an toàn + Hoàn tác 7 ngày | M |
| 26B.4 | Trang hướng dẫn 3 bước có hình (SVG minh họa) + gợi ý khi P2P không thông | 2 cách (mã 6 số / qua Zalo), chữ to; màn lỗi P2P có nút "Gửi qua Zalo thay thế" | M |
| 26B.5 | Kiểm thử & phát hành `v1.77.0` | `tests/phase26b.mjs` (khứ hồi PIN, sai PIN, sửa tệp, không lộ PIN trong chia sẻ) + bộ cũ PASS; thử kéo-thả trong trình duyệt | M |

### Phase 26C: Ghép Đôi Thiết Bị + Gộp Thông Minh (`v1.78.0`)
**Goal**: 2 máy nhớ nhau sau lần chuyển đầu, tự nhắc đồng bộ khi máy kia có tiến độ mới; gộp SRS lấy bản mới hơn, nhật ký lấy max theo ngày, tiền tệ theo sổ giao dịch.
**Estimated Tasks**: 4 · **Dependencies**: Phase 26B (`v1.77.0`)

---

### Phase 27A: Thảo Nguyên Linh Thú HD-2.5D Màn Hình Dọc + Bụi Cỏ Hoang Dã Solo (`v1.78.0`)
**Goal**: Xây dựng chế độ riêng **"🐾 Thảo Nguyên Linh Thú 2.5D"** tối ưu **màn hình dọc 1 tay (9:16)** phong cách *Pokopia* × *Pokémon 3D*: bản đồ 3D bậc thang tươi sáng (Three.js), nhân vật đại diện của app + Linh Thú đồng hành chạy theo sau, 3 khu **Bụi Cỏ Hoang Dã (Tall Grass)** theo band IELTS, đụng độ Solo hỏi đáp IELTS (thưởng EXP Linh Thú + hạt giống rau củ + đồ ăn/nước + tỷ lệ hên xui rớt Trứng Bí Ẩn, cộng vào Bảng Nhiệm Vụ).
**Estimated Tasks**: 5 · **Dependencies**: `v1.77.0` (`ielts-v128`)
**Source**: `docs/brainstorm/session-2026-12-13-pet-world-25d.md` (D1–D4 + màn hình dọc đã chốt)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 27A.1 | Lõi dữ liệu Thảo Nguyên & Bụi Cỏ (`js/pet-world-core.js`) | 3 khu Bụi Cỏ (Thảo Nguyên Xanh Band 4–5 / Rừng Sương Mù Band 5.5–6.5 / Đỉnh Bão Tố Band 7+), hàm chọn Linh Thú hoang dã ngẫu nhiên từ 20 loài, phần thưởng (EXP, hạt giống, đồ ăn, trần 1 trứng/ngày) thuần hàm để test | M |
| 27A.2 | Thế giới 3D bậc thang kiểu *Pokopia* + Nhân vật & Linh Thú 2.5D chạy theo sau (`js/pet-world.js`) | Three.js địa hình bậc thang, cây tán tròn, hàng rào, hồ nước, Trạm Linh Thú, Cổng PvP, khu đất chờ Vườn Rau, 3 bãi cỏ cao rung gió; Hero Bậc 0–10 + Linh Thú đồng hành billboard 2.5D có bóng đổ & bước đi nhún nhảy; Joystick 1 tay + chạm di chuyển + WASD | L |
| 27A.3 | Cơ chế Bụi Cỏ Hoang Dã + Sân đấu Solo 2.5D Màn Hình Dọc | Chạy trong bãi cỏ → hiệu ứng `!` → mở trận Solo dọc (nửa trên sân đấu 2.5D có hiệu ứng skill 5 nguyên tố + HP, nửa dưới 3 nút chiêu + câu hỏi IELTS đếm ngược); thắng cộng EXP Linh Thú, hạt giống, đồ ăn, `emitStudy` | L |
| 27A.4 | Tích hợp điểm vào (Thẻ Linh Thú + Tab Trò chơi), CSS màn dọc, SW `ielts-v129`, `v1.78.0` | Nút `🌿 Thảo Nguyên` trên Thẻ Linh Thú; thẻ game nổi bật ở tab Trò chơi; Cổng PvP trong bản đồ mở thẳng PvP 2 người | M |
| 27A.5 | Kiểm thử `tests/phase27a.mjs` + Build `dist/` + Chụp kiểm chứng Chrome 390×844 | `tests/phase27a.mjs` PASS + 8 bộ cũ PASS; chụp xác minh bản đồ 2.5D & trận Solo dọc lên màu đầy đủ, 0 lỗi console | M |

### Phase 27B: Vườn Rau Củ 3D + Linh Thú Hỗ Trợ + Bàn Chế Biến Đồ Ăn (`v1.79.0`)
**Goal**: Kích hoạt 6–9 luống rau củ 3D ngay trong Thảo Nguyên: trồng hạt giống, lớn theo thời gian thực + trả lời nhanh 2 câu từ vựng để tưới nước/tăng tốc chín, Linh Thú trong vườn hỗ trợ theo hệ, Bàn Chế Biến rau củ thành đồ ăn/nước uống đưa vào `petBag`.
**Estimated Tasks**: 4 · **Dependencies**: Phase 27A (`v1.78.0`)

### Phase 27C: Sân Đấu 2.5D Nâng Cao Cho PvP 2 Người + Hiệu Ứng Skill 5 Hệ + Trạm Hồi Phục (`v1.80.0`)
**Goal**: Đưa sân đấu 2.5D hiệu ứng 5 nguyên tố rực rỡ vào cả PvP 2 người WebRTC (mở từ Cổng Đấu Trường trong Thảo Nguyên), bổ sung Trạm Hồi Phục & nhiệm vụ hàng ngày trong Thảo Nguyên.
**Estimated Tasks**: 4 · **Dependencies**: Phase 27B (`v1.79.0`)

### Phase 28A: 🧩 Matching từ gốc: Tra từ chạm-là-hiện + Nấc 1–3 (`v2.2.0` · `ielts-v160`) ✅ Done
**Goal**: Giúp người học band 2.0 làm quen dạng Reading **Matching Information** qua game "Thám tử tìm manh mối" (chọn đoạn rồi gạch chân câu bằng chứng, tối đa 3★ mỗi manh mối). Kèm thành phần **chạm vào từ để tra nghĩa** ngay trong bài đọc.
**Estimated Tasks**: 5 · **Dependencies**: `v2.1.2` (`ielts-v159`)
**Source**: `docs/brainstorm/session-2026-12-15-matching-info-ladder.md` (D1–D6 + quy luật rút từ 2 đề youpass, chỉ dùng số liệu)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 28A.1 | Tra từ chạm-là-hiện (`js/tap-lookup.js` + hàm `lookupWord` trong `js/dict.js`) | Tách đoạn văn thành `<span>` từng từ; chạm vào thì hiện thẻ nổi có nghĩa Việt, IPA, nút nghe, nút "Lưu vào thẻ ôn". Thứ tự tra: offline, `meta.dictCache`, rồi `api/dict.js`. Lưu thẻ ghi nguồn `Matching · Nấc N`; **không cộng EXP/vàng**; tôn trọng `isDictLocked()` | M |
| 28A.2 | Dữ liệu tự soạn `data/reading/matching-ladder.json`, nấc 1–3 (18 màn) | Nấc 1: 6 màn săn từ đồng nghĩa trong 1 câu. Nấc 2: 6 màn đoạn khoảng 40 từ, có loại manh mối. Nấc 3: 6 màn 2 đoạn × 40 từ, 3 manh mối. Mỗi manh mối có `answer`, `evidence`, `keyPair`, `type`, `explain` tiếng Việt. Từ vựng A2–B1, **không lấy câu chữ từ đề có bản quyền** | L |
| 28A.3 | Lõi game `js/match-ladder.js` (hàm thuần chấm sao + giao diện 3 kiểu màn) | Chấm: đúng đoạn 1★, đúng câu bằng chứng +1★, không gợi ý +1★. Thẻ "loại manh mối" (ví dụ/lý do/so sánh/định nghĩa/lợi ích/mô tả/cách thức/mục tiêu) từ nấc 2. Gợi ý tô từ khóa (mất ★3). Lời giải trích bằng chứng + cặp paraphrase. Thưởng EXP `rea` + vàng + `log.reading` **chỉ khi xong màn**. Tiến độ ở `meta.matchLadder`; mở khóa tự do, có nhãn "Nên làm trước" | L |
| 28A.4 | Tích hợp mục Đọc + CSS Notion sáng + version | Thẻ `🧩 Matching từ gốc` trong mục Đọc; bản đồ 5 nấc (nấc 4–5 hiện "Sắp có"); `APP_VERSION` 2.2.0, `VERSION` `ielts-v160`, file mới vào `ASSETS`; cập nhật SPEC/PLAN/CHANGELOG | M |
| 28A.5 | Kiểm thử `tests/phase28a.mjs` + chụp 390×844 | Test hàm chấm sao, dữ liệu hợp lệ (mỗi `evidence` có trong đoạn `answer`), thưởng chỉ khi xong; các bộ test cũ PASS; chụp màn chơi + thẻ tra từ, 0 lỗi console | M |

### ~~Phase 28B / 28C~~: gộp vào Phase 29 (nấc 4–5 Matching Information → 29E; "Cầu nối" hẹn giờ → 29H)

## 📖 Phase 29: Đọc từ gốc: lộ trình Reading theo từng dạng câu hỏi (`v2.3.0` → `v3.0.0`)
**Nguồn**: `docs/brainstorm/session-2026-12-15-reading-path.md` (R1–R7). Thứ tự chặng do người học chốt 2026-12-15. Mỗi chặng 3 nấc × 6 màn tự soạn + 🎓 Thi chặng đúng format IELTS (đạt ≥ 60% là "✅ Đã có kỹ năng"). Dùng chung lõi `js/match-core.js`, tra từ chạm-là-hiện, thưởng chỉ khi xong màn.

| Phase | Chặng | Bản | Nội dung | Tasks |
|---|---|---|---|---|
| 29A | 1 · Gap Filling | v2.3.0 | Khung 📖 Đọc từ gốc (bản đồ 8 chặng, 4 kiểu bước, thi chặng) + 18 màn Gap Filling (chọn từ hộp → đoán loại từ rồi chạm → tự gõ đúng luật số từ) + thi chặng; thẻ 🧩 chuyển vào chặng 5 | 5 |
| 29B | 2 · Matching Headings | v2.4.0 ✅ | Câu chủ đề → 1 đoạn 3 tiêu đề (bẫy quá hẹp) → 4 đoạn 6 tiêu đề + thi chặng | 4 |
| 29C | 3 · Matching Features | v2.5.0 ✅ | Ai nói gì (động từ tường thuật) → 3 người + bằng chứng → kiểu IELTS + thi chặng | 4 |
| 29D | 4 · True / False / Not Given | v2.6.0 ✅ | Đúng/Sai → thêm Not Given → kiểu IELTS có chạm bằng chứng + thi chặng (có Yes/No/Not Given) | 4 |
| 29E | 5 · Matching Information | v2.7.0 ✅ | Nấc 4–5 (bẫy "nhắc lướt", đoạn dùng 2 lần / không dùng) + thi chặng | 4 |
| 29F | 6 · Multiple Choice (1 đáp án) | v2.8.0 ✅ | Loại trừ → bẫy chép chữ → kiểu IELTS có bằng chứng + thi chặng | 4 |
| 29G | 7 · Các dạng còn lại | v2.9.0 ✅ | Chọn TWO → Matching sentence endings → Short-answer + thi chặng | 4 |
| 29H | 8 · 🎓 Đề tổng hợp | v3.0.0 ✅ | 3 đề passage 500–700 từ, 13 câu trộn dạng, hẹn giờ 20 phút, tắt tra từ khi làm; bảng "Dạng bạn hay sai" | 3 |

### Phase 29A: 📖 Đọc từ gốc + Chặng 1 Gap Filling (`v2.3.0` · `ielts-v161`) ✅ Done
**Goal**: Dựng trang chung của lộ trình và hoàn thành chặng đầu tiên, để người học band 2.0 bắt đầu từ dạng dễ nhất.
**Estimated Tasks**: 5 · **Dependencies**: Phase 28A (`v2.2.0`, `acc1af1`)

| Task | Description | Acceptance Criteria | Complexity |
|------|-------------|---------------------|------------|
| 29A.1 | Lõi bước dùng chung `js/rp-core.js` (hàm thuần) | 4 kiểu bước `choose` / `tapWord` / `tapSentence` / `typeIn`; chấm `typeIn` bằng `norm`, bỏ mạo từ đầu, `accept[]`, luật số từ (`maxWords`, `allowNumber`) trả lý do sai cụ thể; tái dùng `clueStars`, `roundReward`, `applyProgress`; `validatePath()` kiểm dữ liệu | M |
| 29A.2 | Trang 📖 Đọc từ gốc `js/read-path.js` | Bản đồ 8 chặng đúng thứ tự; chặng chưa có dữ liệu hiện "Sắp có"; nhãn "Nên làm trước" + làm nổi chặng kế tiếp; chặng 5 mở `js/match-ladder.js` và đọc `meta.matchLadder` (không chuyển, không xoá); tiến độ `meta.readPath`; thi chặng không gợi ý, đạt ≥ 60% ghi `passed` | L |
| 29A.3 | Dữ liệu tự soạn `data/reading/path/gap-fill.json` | Nấc 1 chọn từ hộp (6 màn), nấc 2 đoán loại từ + chạm từ (6 màn), nấc 3 tự gõ có luật số từ (6 màn), thi chặng note completion 6 chỗ trống; mỗi câu có đáp án nằm nguyên văn trong bài, lời giải tiếng Việt + cặp paraphrase; A2–B1, không chép đề có bản quyền | L |
| 29A.4 | Tích hợp + CSS + version | Thẻ `📖 Đọc từ gốc` thay thẻ 🧩 trong Luyện tập → Đọc; `APP_VERSION` 2.3.0, `VERSION` `ielts-v161`, file mới vào `ASSETS`; cập nhật SPEC/PLAN/CHANGELOG | M |
| 29A.5 | Kiểm thử `tests/read-path.mjs` + chụp 390×844 | Hàm chấm `typeIn` (quá số từ, sai chính tả, mạo từ, số), dữ liệu hợp lệ, thưởng chỉ khi xong màn, `tests/matching-ladder.mjs` vẫn PASS; chơi thử 1 màn mỗi nấc + thi chặng, 0 lỗi console | M |

## 🎧 Phase 30: Nghe từ gốc: lộ trình Listening theo từng dạng câu hỏi (`v3.1.0` → `v3.4.0` ✅ Done; 30C–30G làm gộp trong v3.4.0)
**Nguồn**: yêu cầu người học 2026-12-15 (“làm tiếp với các dạng bài nghe”). Cùng khung với Phase 29: mỗi chặng 3 nấc × 4 màn tự soạn + 🎓 thi chặng. Âm thanh bằng giọng đọc của app, không dùng file nghe có bản quyền. Tiến độ `meta.listenPath`, thưởng EXP Nghe chỉ khi xong màn / nộp bài.

| Phase | Chặng | Bản | Nội dung | Tasks |
|---|---|---|---|---|
| 30A | 1 · Số & đánh vần | v3.1.0 ✅ | Khung 🎧 Nghe từ gốc (bản đồ 7 chặng, thanh nghe, lời ẩn/hiện, chạm câu trong lời bài, thi chặng nghe tối đa 2 lần) + 12 màn số, ngày giờ, giá, đánh vần tên + thi chặng | 5 |
| 30B | 2 · Form Completion | v3.3.0 ✅ | Điền phiếu khi gọi điện: chọn từ → gõ có bẫy sửa lời → kiểu IELTS + thi chặng | 3 |
| 30C | 3 · Multiple Choice | v3.4.0 ✅ | Bẫy “nhắc rồi bỏ”, đổi ý; loại trừ → chọn + chạm câu → A–C như đề + thi chặng | 3 |
| 30D | 4 · Matching | v3.4.0 ✅ | Nối người / nơi với đặc điểm từ danh sách dùng chung + thi chặng | 3 |
| 30E | 5 · Map / Plan Labelling | v3.4.0 ✅ | Sơ đồ SVG tự vẽ, từ chỉ hướng (opposite, next to, turn left…) + thi chặng | 4 |
| 30F | 6 · Note & Sentence Completion | v3.4.0 ✅ | Bài giảng ngắn: ghi chú, hoàn thành câu, trả lời ngắn ≤ 3 từ + thi chặng | 3 |
| 30G | 7 · 🎓 Thi thử Listening | v3.4.0 ✅ | 3 đề × 4 phần (Part 1–4), mỗi phần chỉ nghe 1 lần, bảng “Dạng bạn hay sai” | 3 |

## ✍️ Phase 31: Lộ trình Viết từng bậc đủ dạng (`v3.2.0`) ✅ Done
**Nguồn**: yêu cầu người học 2026-12-15 (“làm tiếp phần writing, task 1 chưa đủ các loại, nghiên cứu thêm và áp dụng cho các phần còn lại của writing”). Đối chiếu cấu trúc đề IELTS Academic: Task 1 có 7 dạng, Task 2 có 5 dạng đề.

| Task | Nội dung | Kết quả |
|---|---|---|
| 31.1 | Bộ máy dùng chung `js/write-t1path.js` cho 2 lộ trình (meta `writeT1Path` / `writeT2Path`), vẽ biểu đồ tròn, bảng, quy trình, bản đồ, kết hợp | ✅ |
| 31.2 | Task 1 Bậc 5: 6 chặng mới (nhận dạng 7 dạng, tròn, bảng, quy trình, bản đồ, kết hợp) → 15 chặng, 120 câu, 30 khung câu; tiến độ cũ giữ nguyên | ✅ |
| 31.3 | Tab 📝 Task 2 từng bậc `data/writing/task2-path.json`: 9 chặng, 72 câu, đủ Opinion / Discussion / Adv-Dis / Problem-Solution / Two-part + mở bài, PEEL, kết bài | ✅ |
| 31.4 | Kiểm thử `tests/write-path.mjs`, `tests/write-path-play.mjs` (Chrome 390×844) | ✅ |

## 🧹 Phase 32: Dọn nợ kỹ thuật sau audit 2026-12-15 (`v3.2.1`) ✅ Done
| Task | Yêu cầu | Kết quả |
|---|---|---|
| 32.1 | BUG (mới) | Practice Test Band 4–5 không mở được từ v1.98.0 (`unit.lesson` không có ở đề thi thử) → sửa `js/band45.js` |
| 32.2 | BUG-17 | 9 bộ test lỗi thời sửa theo app hiện tại; `tools/run-tests.mjs` chạy mọi bộ (`npm run test:all`, `npm run test:play`) |
| 32.3 | ENH-16 | push chỉ nhận máy chủ push đã biết + giới hạn tần suất; cron bắt buộc `CRON_SECRET`; dict bỏ CORS `*` |
| 32.4 | ENH-17 | Thanh cộng đồng chỉ hiện số thật (ghi vào SPEC mục 3) |
| 32.5 | ENH-18 | Xoá `js/sprint.js`, `data/sprint-u14.json` (không dùng) |
| 32.6 | ENH-15 | TRACKER, HANDOFF, ROADMAP, `package.json` khớp v3.2.1 |

## 🗣️ Phase 33: Nói từ gốc: lộ trình Speaking theo bậc (`v3.5.0`) ✅ Done
| Task | Chặng | Kết quả |
|---|---|---|
| 33.1 | Khung | `js/sp-core.js` (chấm nói lại, tự nói, xếp cụm), `js/speak-path.js` (bản đồ, màn, thi), thẻ vào ở Luyện tập › Nói |
| 33.2 | 1 · Words & Chunks | 32 câu ngắn, nhìn → nghe → nhớ + thi 10 câu |
| 33.3 | 2 · Short Answers | Chọn, xếp cụm, nói 1 câu đủ ý + thi 6 câu |
| 33.4 | 3 · Extend Your Answer | Trả lời → Lý do → Ví dụ + thi 6 câu |
| 33.5 | 4 · Part 1 Topics | 12 chủ đề × 3 câu + thi 8 câu |
| 33.6 | 5 · Part 2 Cue Card | 12 thẻ đề, 45 → 75 giây + thi 3 thẻ (1 phút chuẩn bị) |
| 33.7 | 6 · Part 3 Discussion | 36 câu ý kiến, từ nối + thi 5 câu |
| 33.8 | 7 · 🎓 Thi thử | 3 đề Part 1–2–3 |
| 33.9 | Kiểm thử | `tests/speak-path.mjs`, `tests/speak-path-play.mjs` |

---

## Dependencies giữa các phase

- Phase 2, 3 cần Phase 1 (kiểm thử khói, migrate, module đã tách).
- Phase 4 cần migrate (Phase 1) và báo cáo mở rộng (Phase 3, task 3.3).
- Phase 5 cần Phase 1–4 và sự đồng ý của người học.

## Progress Summary

| Phase | Status | Tasks | Completed | Progress |
|-------|--------|-------|-----------|----------|
| 1. Ổn định và kiểm thử | ✅ Done (v1.11.0) | 5 | 5 | 100% |
| 2. Nội dung kiểm tra | ✅ Done (v1.12.0) | 4 | 4 | 100% |
| 3. Nói và Viết có tiêu chí | ✅ Done (v1.13.0) | 3 | 3 | 100% |
| 4. Vòng lặp với Claude | ✅ Done (v1.14.0) | 2 | 2 | 100% |
| 5. Máy chủ tuỳ chọn | ⛔ Cancelled (dữ liệu học 100% local) | 4 | 1 | 25% (5.4 xong; 5.1–5.3 huỷ) |
| 6. Kỷ luật học tập (FEAT-1) | ✅ Done (v1.10.0) | 4 | 4 | 100% |
| 7. Thế giới Phiêu lưu 2D (Maple × Pokémon) | ✅ Done (Chặng 1 + 2 · v1.16.0; thay bằng 3D từ v1.22.0) | 2 | 2 | 100% |
| Deep Vocab v2 (Giai đoạn 1–4) | ✅ Done (v1.46.0 → v1.49.0 · 25 chủ đề, 10★, Neural HD TTS) | 4 | 4 | 100% |
| 8. 3D Tower Defense — Thủ Thành Ngôn Ngữ | ✅ Done (`v1.50.0` → `v1.52.0`) | 4 | 4 | 100% |
| 9. Từ Vựng Màn Hình Khóa & Thông Báo Thông Minh | ✅ Done (`v1.53.0`) | 3 | 3 | 100% |
| 10–17. Web Push, IPA Lab, Writing, Sprint U1–4, Splash/Tour & Bento Dashboard | ✅ Done (`v1.54.0` → `v1.63.0`) | — | — | 100% |
| 18. Nâng Cấp Trang Cài Đặt (Hub · Hình Nền Từ Vựng · Pomodoro Lofi) | ✅ Done (`v1.64.0` → `v1.64.4`) | 4 | 4 | 100% |
| 19. Từ Điển & Tra Cứu Từ Vựng Thông Minh | ✅ Done (`v1.65.0`–`v1.65.1`) | 3 | 3 | 100% |
| 20A. Ôn Tập Trung Band 4–5 (Engine · Writing Ref · Unit 1–4) | ✅ Done (`v1.66.0`) | 4 | 4 | 100% |
| 20B. Ôn Tập Trung Band 4–5 (Seed Data Unit 5–10) | ✅ Done (`v1.67.0`) | 3 | 3 | 100% |
| 21. Nâng Cấp Bố Cục & Thiết Kế Notion Light Bento | ✅ Done (`v1.68.0`) | 4 | 4 | 100% |
| 22. Sửa Lỗi Tester (Đồng Bộ Nhân Vật · Hợp Đồng JSON · Studio Hình Nền) | ✅ Done (`v1.69.0`) | 6 | 6 | 100% |
| 23A. Kinh Tế RPG, Điểm Danh, Túi/Cửa Hàng Mới & Linh Thú (5 Bộ Asset) | ✅ Done (`v1.70.0`) | 6 | 6 | 100% |
| 23B. Đấu Trường Chiến Đấu Linh Thú PvP 2 Người (WebRTC QR + AI) | ✅ Done (`v1.71.0`) | 4 | 4 | 100% |
| 23C. Mở Rộng 20 Loài Linh Thú & PetDex | ✅ Done (`v1.72.0`) | 3 | 3 | 100% |
| 24A. Bảo Vệ Bản Quyền, Chống Chụp/Bot, Anti-Cheat & Từ Điển Nổi (Khóa PvP) | ✅ Done (`v1.73.0`) | 5 | 5 | 100% |
| 24B. Đóng Gói Obfuscate Frontend Production | ✅ Done (`v1.74.0`) | 2 | 2 | 100% |
| 25A. Nhiệm Vụ Linh Hoạt — Học Ở Đâu Trong App Cũng Tính | ✅ Done (`v1.75.0`) | 6 | 6 | 100% |
| 25B. Ghi Nhận Tự Học Ngoài App + Học Tập Trung | ⏳ Pending (sau Phase 26) | 5 | 0 | 0% |
| 25C. Nhiệm Vụ Tự Chọn Theo Mục Tiêu | ⏳ Pending (sau Phase 26) | 4 | 0 | 0% |
| 26A. Bảo Mật Nhập Dữ Liệu + Chuyển Máy P2P Mã 6 Số / QR | ✅ Done (`v1.76.0`) | 6 | 6 | 100% |
| 26B. Gửi Qua Zalo (PIN) + Kéo-Thả + Hướng Dẫn | ✅ Done (`v1.77.0`) | 5 | 5 | 100% |
| 26C. Ghép Đôi Thiết Bị + Gộp Thông Minh | ⏳ Pending (sau Phase 27) | 4 | 0 | 0% |
| 27A. Thảo Nguyên Linh Thú HD-2.5D Dọc + Bụi Cỏ Solo | ✅ Done (`v1.78.0`) | 5 | 5 | 100% |
| 27B. Vườn Rau Củ 3D + Bàn Chế Biến Đồ Ăn Linh Thú | ✅ Done (`v1.79.0`) | 4 | 4 | 100% |
| 27C. Sân Đấu 2.5D PvP + Hiệu Ứng 5 Hệ + Trạm Hồi Phục | ✅ Done (`v1.79.0`) | 4 | 4 | 100% |
| 28A. Matching từ gốc nấc 1–3 | ✅ Done (`v2.2.0`) | 5 | 5 | 100% |
| 29A–29H. 📖 Đọc từ gốc 8 chặng | ✅ Done (`v2.3.0` → `v3.0.0`) | 31 | 31 | 100% |
| 30A. 🎧 Nghe từ gốc + Số & đánh vần | ✅ Done (`v3.1.0`, sửa bố cục `v3.1.1`) | 5 | 5 | 100% |
| 30B. 🎧 Nghe từ gốc · Form Completion | ✅ Done (`v3.3.0`) | 3 | 3 | 100% |
| 30C–30G. 🎧 Nghe từ gốc chặng 3–7 + Thi thử | ✅ Done (`v3.4.0`, gộp 1 bản) | 16 | 16 | 100% |
| 33. 🗣️ Nói từ gốc 7 chặng | ✅ Done (`v3.5.0`) | 9 | 9 | 100% |
| 31. ✍️ Viết từng bậc đủ dạng (Task 1 7 dạng + Task 2 5 dạng) | ✅ Done (`v3.2.0`) | 4 | 4 | 100% |
| 32. 🧹 Dọn nợ sau audit (BUG-17, ENH-15–18, lỗi Practice Test) | ✅ Done (`v3.2.1`) | 6 | 6 | 100% |
| 34–40. 🌍 Starglade 3D Worlds, Linh Thú 3D, Tự thêm từ, Sổ tay thư mục & 216 Cách nói hàng ngày | ✅ Done (`v3.6.0` → `v3.22.0`) | — | — | 100% |
| Audit v3.22.1. 🔬 Kiểm toán học thuật IELTS, sửa bố cục đa thiết bị, tối ưu Sổ tay/Từ điển | ✅ Done (`v3.22.1` · `ielts-v194` · `ec827c9`) | — | — | 100% |
| 41–45. 📚 Boost CAM 12, Writing Mastery 12 Dạng bài, Noel & Workbook Band 4–5 điện tử | ✅ Done (`v3.23.0` → `v3.30.2` · `ielts-v210`) | — | — | 100% |
| 46. 🗣️ Phòng Luyện Nói 3D & Chẩn Đoán Phát Âm Sai (Avatar 3D · Micro kép · LCS + IPA 3D) | ✅ Done (`v3.31.0` · `ielts-v211`) | 5 | 5 | 100% |

---

## Câu hỏi mở (chưa xác nhận)
- Band mục tiêu (giả định 6.5), Academic hay General (giả định Academic), số giờ/ngày (giả định 1,5), ngày thi (giả định 11/2027).
- Có làm máy chủ nhỏ không (Phase 5).
- Hình nhân vật: hướng đã chọn (nam, chibi pixel ngầu, nét mịn, tự vẽ); thời điểm làm (Phase 5 hay sớm hơn) chưa xác nhận.

## Notes
- Created: 2026-12-07
- Last Updated: 2026-12-22
- Mỗi task xong: tăng `VERSION` trong `sw.js`, cập nhật SPEC/PLAN và bảng này.
