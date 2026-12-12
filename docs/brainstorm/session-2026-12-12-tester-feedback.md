# Brainstorm Session — Tester Feedback 2026-12-12 (3 lỗi đồng bộ & UX)

- **Session ID:** `session-2026-12-12-tester-feedback`
- **workflow_version:** ViePilot 1.1.0 (fw 2.19.0)
- **App version tại thời điểm test:** `v1.68.2` (ielts-v107)
- **Nguồn:** 8 ảnh chụp màn hình từ tester (điện thoại Android, Chrome PWA)
- **Trạng thái:** ✅ Đã chốt D1–D3 (12/12/2026) — sẵn sàng `/vp-evolve` tạo Phase 22

---

## 1. Phân tích ảnh chụp (bằng chứng)

| # | Ảnh | Quan sát | Kết luận |
|---|-----|----------|----------|
| A1 | Studio Hình nền · Bước 1/6 | Ô chọn `Bài mẫu · Family & Daily life` bị khung điện thoại mô phỏng **đè mất nửa dưới**; 2 hàng chip nguồn thẻ vẫn thấy | Lỗi layout flex (mục 4) |
| A2 | Lộ trình · Nhập kế hoạch JSON | JSON tối giản `{"week","focus","quests":[{"d":"kho"}]}` — mẫu chỉ ghi `{week, focus, quests, lessons}` | Hướng dẫn trong app **không có luật chi tiết** |
| A3, A6, A7 | 3 toast lỗi liên tiếp | ① `"d"` không hợp lệ (AI viết `medium`/`hard`) ② metric `"writing_words"` không hợp lệ ③ `lessons #1` không đúng định dạng (AI gửi **chuỗi** `"Complete IELTS · Unit 3: Getting from A to B"`) | Mỗi lần chỉ báo **1 lỗi đầu tiên** → tester phải gửi lại AI nhiều vòng |
| A4 | Nhân vật | `Bậc 0 · Band 0.0 · Tân binh`, `Chỉ số 6%`, Từ vựng 14 · Ngữ pháp 19 · Nghe 9.5 | Không phản ánh kết quả kiểm tra |
| A5 | Lộ trình · Ước tính | `Band 5.5`, kỹ năng 4.5 → 6.5 (đo 12/12/2026) | Cùng thời điểm với A4 → **mâu thuẫn trực tiếp** |
| A8 | Hôm nay | Thẻ nhân vật `Bậc 0 · Band 0.0` ngay trên ô `Band 5.5 → 6.5` | Người dùng thấy 2 con số Band khác nhau trên cùng 1 màn hình |

---

## 2. Vấn đề 1 — Kiểm tra đầu vào / Thi thử không cập nhật nhân vật

### Nguyên nhân gốc (đã đọc mã nguồn)
- `finishTest()` (`app.js` ~L2102) với `kind === 'placement'` **chỉ ghi `meta.placement`** (bands, overall, focus) + thưởng EXP lần đầu. **Không chạm `meta.rank`.**
- `meta.rank.tier` chỉ tăng qua **Thử thách thăng bậc** (`kind === 'promo'`) khi đủ 7 chỉ số = 100.
- `meta.rank.st` (0–100) = tiến độ *trong bậc hiện tại*, tăng theo `EXP / STAT_COST[tier]` — không liên quan Band thật.
- Thi thử (`mock`) chỉ lưu `%` + EXP/vàng, cũng **không chạm rank**.
- Kết quả: tồn tại **2 hệ "Band" song song không đồng bộ**:
  1. `placement.overall` / `bands[k]` → hiển thị ở Lộ trình (Band 5.5, kỹ năng 4.5–6.5)
  2. `TIERS[rank.tier].band` → hiển thị ở Nhân vật & Hôm nay (Band 0.0)

### Đề xuất giải pháp (chờ chốt D1, D2)
1. **Đặt bậc khởi điểm theo kết quả kiểm tra (Placement Seeding)**
   - Sau placement: `tier = max index TIERS có band ≤ overall` (5.5 → Bậc 7 · Kiếm thánh đa ngữ).
   - **Chỉ nâng, không hạ** (nếu đã cao hơn do tự cày thì giữ nguyên).
   - Có màn hình chúc mừng "Nhân vật thức tỉnh → Bậc 7" + ghi lịch sử `rank.seededFrom = { date, overall }`.
2. **Đồng bộ 7 chỉ số STAT theo band từng kỹ năng**
   - `st[k] = clamp(50 + (bands[k] − overall) × 40, 10, 90)` → kỹ năng mạnh (Nghe 6.5) ≈ 90, yếu (Đọc 4.5) ≈ 10, đúng với "trọng tâm".
   - Kỹ năng thấp nhất trên thẻ nhân vật khớp với "Trọng tâm" ở Lộ trình.
3. **Thi thử góp chỉ số** (mock): mỗi phần đúng ≥ 70% cộng `+5…+15` điểm chỉ số kỹ năng tương ứng (có trần/ngày, chống farm).
4. **Một nguồn sự thật cho "Band hiển thị"**: thẻ nhân vật hiện `Bậc 7 · Band 5.5` + dòng phụ "Ước tính kiểm tra: 5.5 (12/12)"; nếu chưa làm kiểm tra → gợi ý CTA "Làm kiểm tra đầu vào để đặt bậc".
5. **Báo cáo gửi AI** dùng cùng số liệu đã đồng bộ (không còn "Bậc 0 · Band 0" cạnh "Band 5.5").

---

## 3. Vấn đề 2 — AI ngoài phải tạo JSON kế hoạch tuần nhiều lần

### Nguyên nhân gốc
- `reportText()` (`app.js` ~L2312) kết thúc bằng 1 câu chung chung: *"trả về kế hoạch tuần dạng JSON {week, note, focus[], quests[], lessons[]}"* — **không có**:
  - danh sách mã hợp lệ của `focus` (`voc, gra, lis, rea, spe, wri, pro`)
  - danh sách `metric` hợp lệ + giới hạn `need` (`days≤7, reviews≤500, words≤3000…`)
  - giá trị `d` hợp lệ (`de, vua, kho, tt`)
  - cấu trúc object của `lessons` (`{lesson, vocab[], collocations[]}`)
  - ví dụ JSON mẫu hoàn chỉnh, quy tắc "chỉ trả về 1 khối JSON"
- Validator `validateWeekPlan()` (`js/weekplan.js`) **quá cứng & dừng ở lỗi đầu tiên** → tester sửa 1 lỗi lại gặp lỗi kế tiếp (A6 → A7 → A3).

### Đề xuất giải pháp (chờ chốt D3)
1. **Hợp đồng JSON cho AI (AI Contract) gắn kèm báo cáo**
   - Thêm khối `=== LUẬT TRẢ VỀ JSON (BẮT BUỘC) ===` cuối báo cáo: schema đầy đủ, bảng enum, giới hạn số, 1 ví dụ hợp lệ sinh động theo đúng trọng tâm của người học, quy tắc "chỉ trả 1 khối ```json, không giải thích, không thêm trường lạ".
   - Sinh tự động từ `STATS`, `WEEKLY_METRICS`, `DIFF` → luôn khớp mã nguồn, không lệch khi nâng cấp.
   - Thêm nút phụ **"📜 Chỉ sao chép luật JSON"** cho người đã gửi báo cáo trước đó.
2. **Validator thông minh, tự sửa lỗi phổ biến**
   - Bảng alias: `easy/dễ→de`, `medium/normal/vừa→vua`, `hard/khó→kho`, `challenge/thử thách→tt`; `writing_words/write_words/writing→words`, `listen→listening`, `review/flashcards→reviews`, `speaking→speak`, `pronunciation→pron`…
   - `need` vượt trần → kẹp về trần (cảnh báo nhẹ, không chặn).
   - `lessons` là **chuỗi** → không chặn; nhận diện "Complete IELTS · Unit N" → gắn link mở **Unit N trong Ôn tập trung Band 4–5**, chuỗi khác → bỏ qua kèm cảnh báo.
   - `week` sai/thiếu → tự lấy thứ Hai tuần hiện tại.
3. **Báo TẤT CẢ lỗi một lần + xem trước trước khi áp dụng**
   - Hộp xem trước: ✅ đã tự sửa (vàng) · ❌ còn lỗi (đỏ) · danh sách nhiệm vụ sẽ áp dụng.
   - Nút **"📋 Sao chép lỗi để gửi lại AI"** → tạo sẵn câu nhắc sửa đúng chỗ.

---

## 4. Vấn đề 3 — Studio Hình nền: ô lựa chọn bị khung mô phỏng che

### Nguyên nhân gốc (CSS)
- `.wp-shell` là `flex-direction:column; min-height:100%`, `.wp-stage{flex:1}`.
- `.wp-ctrl{min-height:44px}` **ghi đè `min-height:auto` mặc định của flex item** → khi màn hình thấp, flexbox **co `.wp-ctrl` xuống còn 44px** dù nội dung (2 hàng chip + ô chọn ≈ 150px) cao hơn → nội dung tràn ra ngoài và `.wp-stage` (vẽ sau trong DOM) **đè lên** ô chọn.
- Khung điện thoại cố định `min(242px, 62vw)` không tính chiều cao màn hình còn lại.

### Đề xuất giải pháp
1. `.wp-shell > *{flex-shrink:0}` + `.wp-stage{flex:1 0 auto}` → các ô điều khiển không bao giờ bị co/đè.
2. Khung mô phỏng co theo chiều cao khả dụng: `width:min(242px, 62vw, calc((100dvh − chiều_cao_điều_khiển) × 9/19.5))`.
3. `.wp-ctrl{position:relative; z-index:2}` làm lớp an toàn.
4. Bước có danh sách dài (Tự chọn tay) → khung mô phỏng thu nhỏ còn ~70% hoặc chuyển thành nút "👁 Xem trước".
5. Test tự động: kiểm tra `ctrl.bottom ≤ stage.top` ở viewport 360×640, 412×892, 768×1024 cho cả 6 bước.

---

## 5. Quyết định cần chốt

| ID | Câu hỏi | Quyết định đã chốt |
|----|---------|---------|
| D1 | Kiểm tra đầu vào đặt bậc nhân vật thế nào? | ✅ Đặt đúng bậc có Band ≤ ước tính (5.5 → Bậc 7 Kiếm thánh đa ngữ), chỉ nâng không hạ, đồng bộ 7 STAT theo band từng kỹ năng |
| D2 | Thi thử có cộng chỉ số STAT không? | ✅ Có — theo % đúng từng phần (Nghe/Đọc/Từ vựng/Ngữ pháp), có trần mỗi ngày |
| D3 | Cách xử lý JSON từ AI ngoài | ✅ Hợp đồng JSON đầy đủ gắn báo cáo + validator tự sửa alias + báo đủ lỗi 1 lần + nút sao chép lỗi gửi lại AI |

---

## Phases

### Phase 22 — Tester Feedback Fixes (`v1.69.0`)
- **22.1** Placement Seeding: đặt bậc + đồng bộ 7 STAT theo band kỹ năng; màn hình "Thức tỉnh"; lịch sử seed.
- **22.2** Mock test → cộng STAT theo phần (có trần); thẻ nhân vật hiển thị Band thống nhất + dòng ước tính.
- **22.3** AI JSON Contract: sinh luật từ `STATS/WEEKLY_METRICS/DIFF`, gắn cuối báo cáo + nút "Chỉ sao chép luật JSON".
- **22.4** Validator thông minh: alias, kẹp trần, lessons chuỗi → link Unit Band 4–5, báo đủ lỗi + xem trước + "Sao chép lỗi gửi lại AI".
- **22.5** Sửa layout Studio Hình nền (flex-shrink, khung co theo dvh, z-index) + test viewport 3 kích thước × 6 bước.
- **22.6** Kiểm thử: `tests/placement-sync.mjs`, `tests/weekplan-contract.mjs`, `tests/wallpaper-layout.mjs`; chạy lại 4 suite cũ.

## Open questions
- Có cho phép người học **tự hạ bậc** về theo kết quả kiểm tra (nếu tự cày vượt quá thực lực)? → đề xuất: Không (chỉ hiện cảnh báo).
- Có giới hạn số lần đặt bậc qua kiểm tra (1 lần / 30 ngày như hiện tại)? → đề xuất: Giữ 30 ngày.

## Project meta intake (FEAT-009)
- Đã bind từ các phiên trước (IELTS Mỗi Ngày · DHsystem) — bỏ qua intake.

## Next step
Chốt D1–D3 → `/vp-evolve` tạo Phase 22 vào ROADMAP/TRACKER → `/vp-auto`.
