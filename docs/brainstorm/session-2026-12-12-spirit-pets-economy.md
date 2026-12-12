# Brainstorm Session — Hệ thống Linh Thú (20 Loài · 3 Bậc Tiến Hóa), Kinh Tế & Túi/Cửa Hàng RPG, Điểm Danh Ngày & Đấu Trường PvP 2 Người

- **Ngày:** 2026-12-12
- **Phiên bản nền:** `v1.69.0` (`SCHEMA_VERSION = 7`)
- **Định hướng tham khảo từ 5 ảnh người dùng cung cấp:**
  1. **Túi đồ hiện tại** (`media_1797040698968_1e2ded99.jpg`): Danh sách văn bản đơn điệu, chưa có lưới vật phẩm RPG, chưa có danh mục chăm sóc linh thú / nền cảnh / trứng.
  2. **EggEgg** (`media_1797041231085_040f92c4.jpg`): Pixel-art viền đậm cực dễ thương, sinh vật đi qua lại trên thảm cỏ, có thức ăn (burger, thịt), có phân cần dọn vệ sinh — nguồn cảm hứng hoàn hảo cho **Thẻ Linh Thú ngang ngay dưới Hero Card**.
  3. **Forest of Hope / Dragon Village** (`media_1797041246900_ebe90f5c.jpg`): Khu bảo tồn pixel sống động với nhiều tầng cảnh quan (hồ nước, nấm đỏ, cây táo) — cảm hứng cho **Nền cảnh Linh Thú (Habitat Backgrounds)** mua bằng vàng.
  4. **Bàn Long** (`media_1797041287703_9d8c7124.jpg`): Đường tiến hóa trực quan từ bậc thấp nhỏ nhắn → bậc cao rực rỡ, oai vệ.
  5. **Monster Battle** (`media_1797041324975_3734224a.jpg`): Sàn đấu 2D đối kháng trái–phải, thanh HP dọc hai bên, biểu tượng hệ nguyên tố (Lửa / Sét / Thảo…), hiệu ứng tung chiêu trực diện — cảm hứng trực tiếp cho **Đấu trường PvP 2 người**.

---

## 1. Tái cân bằng Kinh tế, Điểm danh hàng ngày & Thiết kế lại Túi đồ / Cửa hàng RPG

### 1.1. Tái cân bằng phần thưởng (Gold Earn vs Gold Sink)
Hiện tại (`js/balance.js`), người học kiếm vàng từ nhiệm vụ/game nhưng **thiếu chỗ tiêu thụ hằng ngày** (chỉ mua mấy vật phẩm cơ bản hoặc vài emoji pet tĩnh). Khi thêm hệ thống Linh Thú cần ăn, uống, tắm, chơi hằng ngày, vòng lặp kinh tế sẽ tự nhiên và có động lực cày học hơn rất nhiều:

| Nguồn kiếm vàng (Earn) | Hiện tại | Đề xuất tái cân bằng | Ghi chú |
|---|---:|---:|---|
| Ôn thẻ SRS (mỗi 10 thẻ đúng) | ~10 🪙 | **15 🪙 + 8 Pet EXP** | Khuyến khích ôn từ mỗi ngày để nuôi thú |
| Nhiệm vụ ngày (`de / vua / kho / tt`) | `10 / 25 / 60 / 120` 🪙 | **`25 / 50 / 90 / 160` 🪙** | Đủ mua thức ăn/nước cho 1–3 linh thú mỗi ngày |
| Hoàn thành game (8 lượt full/ngày) | ~15–30 🪙 | **`30–60` 🪙 + rớt ngẫu nhiên vật phẩm chăm thú** | Cày game = vừa luyện IELTS vừa kiếm đồ nuôi thú |
| Điểm danh hàng ngày (7 ngày lặp) | Chưa có | **Ngày 1–6: Vàng + Đồ ăn/Nước/Xà phòng; Ngày 7: 250 🪙 + 2 💎 + 1 Rương Linh Thú / Trứng hiếm** | Kéo giữ streak cực mạnh |
| Thắng PvP Linh Thú (tối đa 5 trận thưởng/ngày) | Chưa có | **+60 🪙 + 25 Pet EXP** (Thua vẫn có +20 🪙 + 10 Pet EXP khuyến khích) | Tránh farm vô hạn nhưng luôn vui |

**Mức tiêu thụ vàng hợp lý (Gold Sink / ngày cho 1–3 linh thú):**
- Thức ăn cơ bản (Cơm nắm / Bánh thịt): `15–35 🪙` (+30% → +65% No + Pet EXP)
- Nước uống (Nước suối / Sữa linh quả): `10–25 🪙` (+35% → +70% Khát)
- Vệ sinh (Xà phòng bọt / Sữa tắm thảo mộc): `15–30 🪙` (+50% → +100% Sạch sẽ, dọn sạch chất thải)
- Đồ chơi (Bóng len / Đĩa bay / Khối gỗ chữ): `25–50 🪙` (+40% Vui vẻ + Pet EXP)
- Nền cảnh Linh Thú (Habitat): `180–600 🪙` hoặc `5–12 💎` (mua 1 lần, đổi tự do)
- Trứng Linh Thú mới (để nuôi thêm ô 2, ô 3 hoặc sưu tầm 20 loài): `250–800 🪙` hoặc nhận thưởng mốc Band / Điểm danh ngày 7.

### 1.2. Điểm danh hàng ngày (Daily Check-in) & Quà tặng vật phẩm
- Hiển thị nút/banner **📅 Điểm danh** ngay đầu trang `Hôm nay` (có chấm đỏ khi chưa điểm danh) và mở modal **Bảng Điểm Danh 7 Ngày** theo phong cách thẻ game RPG:
  - **Ngày 1:** `50 🪙` + `2x 🍙 Cơm nắm Linh Thú`
  - **Ngày 2:** `60 🪙` + `2x 💧 Nước suối trong`
  - **Ngày 3:** `80 🪙` + `2x 🧼 Xà phòng bọt` + `1x 💡 Thẻ gợi ý`
  - **Ngày 4:** `100 🪙` + `2x 🍖 Thịt nướng thơm` + `1x 🎾 Bóng len`
  - **Ngày 5:** `120 🪙` + `1x ⚗️ Bình EXP x1.5` + `2x 🥛 Sữa linh quả`
  - **Ngày 6:** `150 🪙` + `1x 🧊 Bùa giữ chuỗi` + `1x 🎁 Rương thưởng`
  - **Ngày 7 (Mốc lớn):** `250 🪙` + `2 💎` + `1x 🥚 Trứng Linh Thú Ngẫu Nhiên` (hoặc `3x 🌟 Bánh Tiến Hóa` nếu đã full ô)
- Hỗ trợ **Hộp thư Quà tặng (Gift Box)**: tặng quà khởi đầu cho tân thủ (1 Trứng Linh Thú tự chọn trong 5 loài đầu + 3 đồ ăn + 3 nước + 2 xà phòng), quà lên Band, quà hoàn thành 7 ngày liên tiếp.

### 1.3. Thiết kế lại Túi đồ (Bag) & Cửa hàng (Shop) chuẩn RPG
Thay danh sách chữ dài hiện tại bằng giao diện **Game Inventory & RPG Shop**:
- **Thanh lọc danh mục (Tabs) rõ ràng:**
  - `🍖 Chăm thú` (Thức ăn, Nước, Tắm, Đồ chơi)
  - `🥚 Linh thú & Trứng` (Quản lý 3 ô đang nuôi + Kho sưu tầm 20 loài)
  - `🏞️ Nền cảnh` (Các phông nền habitat cho thẻ linh thú)
  - `🎒 Học tập` (Rương thưởng, Bùa giữ chuỗi, Bình EXP x1.5, Thẻ gợi ý, Bình máu)
  - `🏷️ Danh hiệu` (Giữ tương thích ngược 100% với `COSMETICS` cũ)
- **Thẻ vật phẩm dạng lưới (Grid 2–3 cột trên mobile, 4 cột trên desktop):**
  - Viền màu theo **Độ hiếm (Rarity)**: Xám/Lục (Thường) · Xanh lam (Hiếm) · Tím (Sử thi) · Vàng cam (Huyền thoại).
  - Huy hiệu số lượng góc phải (`x5`), thanh giá vàng/kim cương nổi bật, chạm vào mở **Bottom Sheet chi tiết** với nút **Dùng ngay cho Linh thú / Mua nhiều (x1 · x5)**.

---

## 2. Hệ thống Linh Thú (20 Loài · 3 Bậc Tiến Hóa · Tối đa 3 Linh Thú đang nuôi)

### 2.1. Quy luật Nở Trứng, Lớn lên & 3 Bậc Tiến Hóa
Đúng theo yêu cầu của bạn:
- **Lv 1:** 🥚 **Trứng nứt** (Cracked Egg — có vết nứt, rung lắc khi chạm vào, vẫn cần ủ ấm/chăm sóc để lên cấp).
- **Lv 2:** 🐣 **Nở 1/2** (Half-Hatched — vỏ trứng vỡ nửa, ló đôi mắt/tai tò mò cực dễ thương).
- **Lv 3 – Lv 9:** 🌱 **Nở hoàn toàn (Con non nhỏ — Baby Form)**. **Càng lên cấp, kích thước sprite càng lớn dần mượt mà** (ví dụ `scale` tăng dần theo cấp độ trong cùng giai đoạn, từ `0.78x` ở Lv3 lên `1.0x` ở Lv9).
- **Lv 10 – Lv 29:** ✨ **Tiến hóa lần 1 (Evo 1 — Thiếu niên)** — Đổi ngoại hình ngầu hơn, mở khóa **Kỹ năng 2**, tăng mạnh chỉ số chiến đấu.
- **Lv 30 – Lv 99:** 🔥 **Tiến hóa lần 2 (Evo 2 — Trưởng thành)** — Đổi ngoại hình uy nghi, có hào quang nguyên tố, mở khóa **Kỹ năng 3 (Tuyệt kỹ)**.
- **Lv 100:** 👑 **Tiến hóa lần 3 (Evo 3 — Thần Thú / Tối Thượng)** — Dạng tối thượng lấp lánh, mở khóa **Kỹ năng Tối Thượng (Ultimate)** & khung viền Huyền thoại!

> *Lưu ý thiết kế EXP thông minh:* Để người học thấy tiến triển rõ ngay từ ngày đầu (tránh nản), Lv 1 → Lv 3 lên rất nhanh (chỉ cần 1–2 ngày học + chăm sóc là nở trứng!), Lv 3 → Lv 10 mất khoảng ~1 tuần học đều, Lv 10 → Lv 30 mất ~3–4 tuần, và Lv 30 → Lv 100 là hành trình dài hạn song hành cùng lộ trình IELTS Band 4.0 → 8.5.

### 2.2. Chỉ số Chăm Sóc & Tương Tác (Care Loop)
Mỗi Linh Thú (tối đa **3 ô đang nuôi song song**) có:
1. **Thanh Kinh nghiệm (EXP)** & Cấp độ (`Lv 1 → Lv 100`).
2. **Thanh No đói (Hunger `0–100`)**: Giảm dần theo thời gian thực (~4–5 điểm/giờ, có giới hạn tối đa để qua đêm không bị tụt quá sốc). Cho ăn giúp đầy thanh + tăng Pet EXP.
3. **Thanh Khát nước (Thirst `0–100`)**: Cần cho uống nước thường xuyên; uống nước tăng tốc hồi thể lực & trạng thái vui vẻ.
4. **Thanh Sạch sẽ (Cleanliness `0–100`)**: Định kỳ sinh ra **chất thải (poop)** trên nền cỏ giống *EggEgg*; chạm dọn hoặc dùng **Xà phòng / Tắm rửa** sẽ có hiệu ứng bong bóng xà phòng siêu dễ thương + thưởng EXP.
5. **Thanh Vui vẻ (Mood `0–100`)**: Tăng khi chơi đồ chơi, vuốt ve (chạm trực tiếp vào linh thú), hoặc thắng trận PvP. Khi cả 4 thanh > 70%, Linh Thú vào trạng thái **Hưng phấn (+20% Pet EXP & +10% Sát thương PvP)**.

### 2.3. Bộ 5 Linh Thú Khởi Đầu (Tạo Asset đầy đủ trước tiên)
Tất cả thiết kế **100% nguyên bản** theo phong cách cute pixel-art lấy cảm hứng từ *EggEgg + Forest of Hope + Monster Battle* (không dùng tên hay hình Pokemon bản quyền):

| # | Mã loài | Hệ | Tên Gốc (Lv 3 Con non) | Tiến hóa 1 (Lv 10) | Tiến hóa 2 (Lv 30) | Tiến hóa 3 (Lv 100) | Bộ 3 Kỹ năng Chiến đấu riêng |
|---|---|---|---|---|---|---|---|
| 1 | `hoa_ho` | 🔥 Hỏa | **Tiểu Hỏa Hồ** *(Cáo Lửa Bé)* | **Xích Diệm Hồ** *(Cáo Hai Đuôi)* | **Cửu Vĩ Hỏa Linh** *(Hồ Ly Lửa)* | **Thái Dương Thần Hồ** *(Thần Cáo Mặt Trời)* | 1. *Tia Lửa Nhanh* (sát thương cơ bản) · 2. *Đuôi Lửa Quét* (gây Thiêu đốt 2 lượt) · 3. *Bão Lửa Mặt Trời* (nổ sát thương cực lớn) |
| 2 | `thuy_long` | 💧 Thủy | **Tiểu Thủy Long** *(Rồng Nước Bé)* | **Thanh Ba Long** *(Rồng Sóng Xanh)* | **Hải Vương Giao Long** *(Rồng Biển Sâu)* | **Thương Hải Thần Long** *(Thần Long Đại Dương)* | 1. *Bong Bóng Áp Lực* · 2. *Khiên Sóng Ngọc* (giảm 35% sát thương nhận) · 3. *Sóng Thần Cuốn Trôi* (xuyên giáp) |
| 3 | `moc_mieu` | 🌿 Thảo | **Mầm Miêu** *(Mèo Chồi Non)* | **Lục Diệp Miêu** *(Mèo Lá Rừng)* | **Linh Hoa Miêu Vương** *(Mèo Hoa Cổ Thụ)* | **Thánh Thụ Miêu Thần** *(Thần Mèo Rừng Xanh)* | 1. *Phi Tiêu Lá* · 2. *Hương Hoa Hồi Phục* (vừa đánh vừa hồi 15% HP) · 3. *Dây Leo Trói Buộc* (làm giảm 2s đồng hồ đối thủ lượt sau) |
| 4 | `loi_ung` | ⚡ Lôi | **Tia Chớp Non** *(Chim Sét Bé)* | **Lôi Dực Ưng** *(Ưng Cánh Sét)* | **Thiên Lôi Chiến Ưng** *(Đại Bàng Sấm)* | **Cửu Thiên Lôi Đế** *(Thần Ưng Sấm Sét)* | 1. *Mỏ Điện Xẹt* · 2. *Tốc Biến Tia Chớp* (ưu tiên chí mạng nếu trả lời < 4s) · 3. *Lôi Đình Giáng Thế* (sát thương cao + choáng nhẹ) |
| 5 | `quang_khuyen` | ✨ Quang | **Shiba Ánh Sáng** *(Cún Shiba Bé — Mascot App!)* | **Kim Giáp Khuyển** *(Shiba Khăn Đỏ)* | **Thánh Quang Chiến Khuyển** *(Shiba Giáp Vàng)* | **Nhật Nguyệt Thần Khuyển** *(Thần Khuyển Bảo Hộ)* | 1. *Cú Vồ Nắng Mai* · 2. *Hào Quang Tri Thức* (giảm 50% sát thương tự thương nếu trả lời sai 1 lần) · 3. *Thánh Kiếm Bình Minh* |

### 2.4. Lộ trình Đủ 20 Loài Linh Thú (Schema chuẩn sẵn từ đầu)
Ngoài 5 loài đầu tiên trên, schema `js/pet-data.js` khai báo sẵn cấu trúc cho **15 loài còn lại** để mở rộng mượt mà ở Phase 23C mà không đổi DB:
- **Hệ Hỏa (3 thêm):** `nham_quy` (Rùa Nham Thạch), `phuong_tieu` (Chim Lửa Nhỏ), `hoa_su` (Sư Tử Lửa)
- **Hệ Thủy (3 thêm):** `hai_tinh` (Cá Voi Mây Nước), `bang_hai_cau` (Hải Cẩu Băng), `ngoc_cua` (Cua San Hô)
- **Hệ Thảo (3 thêm):** `nam_lun` (Nấm Đỏ Tinh Nghịch), `loc_rung` (Hươu Rừng Ngọc), `ong_mat` (Ong Hoàng Kim)
- **Hệ Lôi / Gió (3 thêm):** `phong_thu` (Sóc Bay Gió), `van_dieu` (Diều Hâu Mây), `dien_thach` (Nhím Điện)
- **Hệ Quang / Ám / Thổ (3 thêm):** `nguyet_tho` (Thỏ Mặt Trăng), `thach_gau` (Gấu Pha Lê), `tinh_linh_cu` (Cú Sao Đêm)

### 2.5. Danh sách Asset Cần Tạo cho Đợt 1 (5 Loài + Trứng + Nền + Vật phẩm)
- **2 Trứng chung theo hệ** (hoặc 1 bộ 2 frame: `egg-crack.png` Lv1 + `egg-half.png` Lv2 có tint màu theo hệ nguyên tố).
- **5 Loài × 4 Dạng hình (`baby`, `evo1`, `evo2`, `evo3`) = 20 sprite pixel-art nền trong suốt** (được tách nền sạch sẽ, kiểm định QA theo skill `create-game-assets`, có animation idle/walk/eat/happy/attack bằng CSS/Canvas keyframe mượt mà).
- **4 Nền cảnh Linh Thú (Habitat Backgrounds) khổ ngang chuẩn pixel-art**:
  1. `meadow` — **Thảo Nguyên Nắng Sớm** (Mặc định miễn phí — cỏ xanh, đá tròn, cây táo, trời xanh như *EggEgg*).
  2. `mushroom` — **Rừng Nấm Cổ Tích** (Mua `220 🪙` — nấm đỏ chấm trắng, suối nhỏ, đom đóm như *Forest of Hope*).
  3. `coral` — **Bờ Biển San Hô** (Mua `320 🪙` — cát vàng, sóng biển lấp lánh, rặng san hô).
  4. `volcano_sky` — **Đền Mây Tinh Thể** (Mua `550 🪙` hoặc `8 💎` — đảo mây nổi, tinh thể phát sáng, cầu vồng).
- **Bộ icon pixel-art cho vật phẩm chăm thú**: Cơm nắm, Thịt nướng, Nước suối, Sữa linh quả, Xà phòng bọt, Bóng len, Chất thải (poop), Trứng bí ẩn.

---

## 3. Thẻ Linh Thú Ngang Ngay Dưới Thẻ Nhân Vật (`Hôm nay`)

Thiết kế gọn gàng, sinh động, **không làm rối hay kéo dài quá mức trang Hôm nay**:
- **Vị trí:** Nằm ngay bên dưới `.herocard` (Thẻ nhân vật) trên tab `Hôm nay`.
- **Bố cục 1 thẻ ngang nhỏ (~145–165px chiều cao):**
  - **Góc trái trên cùng:** Bộ nút đảo nhanh 3 ô Linh Thú cực gọn (`[1] [2] [3]` dạng pill/avatar mini — ô trống hiển thị `+ 🥚` để ấp trứng mới).
  - **Góc phải trên cùng:** Tên Linh Thú + `Lv.X` + huy hiệu hệ (🔥/💧/🌿/⚡/✨) + nút mở rộng chi tiết / đổi nền (`🎨`) / vào Đấu trường (`⚔️`).
  - **Khu vực sân chơi (Canvas/Scene ngang với nền cảnh đã chọn):**
    - Linh Thú tự động **đi qua đi lại**, nhún nhảy, dừng lại ngó quanh; khi chạm vào sẽ bật bong bóng tim 💕 hoặc lời thoại vui bằng tiếng Anh/Việt!
    - Khi đói hiện bong bóng 🍖, khi khát hiện 💧, khi bẩn xuất hiện 💩 trên cỏ (chạm vào 💩 dọn ngay được +5 🪙 +5 EXP!).
    - Khi bấm cho ăn/uống/tắm/chơi, có hiệu ứng đồ ăn rơi xuống / bong bóng xà phòng / bóng nảy trực tiếp trên sân!
  - **Dải đáy siêu gọn (2 hàng mảnh):**
    - Hàng 1: 4 thanh mini mượt (`EXP` · `🍖 No` · `💧 Nước` · `🧼 Sạch`).
    - Hàng 2: 5 nút tương tác 1 chạm: `🍖 Ăn` · `💧 Uống` · `🛁 Tắm` · `🎾 Chơi` · `⚔️ Đấu PvP`.

---

## 4. Hệ thống Chiến Đấu Linh Thú PvP 2 Người (Bluetooth / Wi-Fi Gần Nhau)

### 4.1. Thực tế kỹ thuật quan trọng cần chốt trước (PWA trên trình duyệt)
Vì **IELTS Mỗi Ngày** là ứng dụng web **PWA chạy trên trình duyệt (Safari iOS, Chrome Android, PC)** và không phải ứng dụng native APK/IPA riêng:
- **Giới hạn của Web Bluetooth (`navigator.bluetooth`):** Trình duyệt web **KHÔNG hỗ trợ** 2 điện thoại tự kết nối ngang hàng (P2P) qua Bluetooth (Web Bluetooth chỉ cho phép trình duyệt làm client đọc cảm biến/thiết bị BLE ngoại vi, và **iOS Safari hoàn toàn không hỗ trợ Web Bluetooth**).
- **Giải pháp thực tế tốt nhất cho 2 thiết bị ở gần nhau (cùng Wi-Fi hoặc khác mạng, chạy 100% trên cả iOS & Android & PC):**
  - **Phương án A (Khuyên dùng — Phòng 4 số + Mã QR qua WebRTC / Signaling miễn phí):**
    - Người chơi 1 bấm **Tạo phòng** → hiện **Mã phòng 4 số (VD: `4829`) + Mã QR** ngay trên màn hình.
    - Người chơi 2 ngồi cạnh chỉ cần **nhập 4 số hoặc quét QR** → kết nối trực tiếp trong ~1–2 giây!
    - Dùng **WebRTC DataChannel** (kết nối ngang hàng siêu nhanh trên cùng Wi-Fi, độ trễ < 20ms) với signaling nhẹ (PeerJS public cloud hoặc 1 Vercel serverless function miễn phí).
    - **Kèm luôn chế độ Đấu Máy (AI Bot Arena)** hoạt động 100% offline khi chơi một mình!
  - **Phương án B (Thuần Offline 100% không cần server — WebRTC bắt tay bằng QR 2 chiều):**
    - Không cần bất kỳ server nào, chạy kể cả chỉ có mạng nội bộ Wi-Fi không ra Internet.
    - Nhược điểm UX: cần quét QR 2 lượt qua lại (Máy 1 quét Máy 2 → Máy 2 quét lại Máy 1 mất ~10 giây).

### 4.2. Luật Chiến Đấu Linh Thú (Đúng chuẩn yêu cầu)
- **Màn hình Sàn đấu (lấy cảm hứng từ ảnh `Monster Battle`):**
  - Hai Linh Thú đứng đối diện nhau trên nền đấu trường; hai bên có **Thanh HP dọc**, **Hệ nguyên tố** (khắc chế nhẹ +15%: Hỏa > Thảo > Thủy > Hỏa; Lôi ↔ Quang cân bằng), cấp độ & nút chọn kỹ năng.
  - Phía dưới là **Khung câu hỏi IELTS chung** + **Thanh đếm ngược thời gian**.
- **Luật từng lượt (Real-time Speed Battle):**
  1. Cả 2 máy nhận **cùng 1 câu hỏi IELTS** (từ ngân hàng Từ vựng, Ngữ pháp, Nghe, Đọc theo Band mà 2 người chọn chung: `Band 4–5`, `Band 5–6.5`, `Tổng hợp`).
  2. **Thời gian đếm ngược tùy dạng câu hỏi:**
     - Từ vựng (chọn nghĩa / đồng nghĩa): **10 giây**
     - Ngữ pháp (điền từ / sửa lỗi): **14 giây**
     - Nghe nhanh (Audio TTS): **18 giây**
     - Đọc hiểu ngắn: **22 giây**
  3. **Ai trả lời ĐÚNG TRƯỚC → Linh Thú người đó ra đòn trước** bằng kỹ năng đang sẵn sàng (có hiệu ứng tung chiêu + rung màn hình + nhảy số sát thương). Nếu người còn lại cũng trả lời đúng sau đó, được phản công nhẹ (50% sát thương) hoặc phòng thủ tùy tốc độ.
  4. **Trả lời SAI hoặc Trả lời Lụi (bấm quá nhanh < 1.2s mà sai / chọn sai đáp án):** Tự động **bị phản sát thương (tự trừ HP)** do linh thú mất kiểm soát năng lượng! (Chống spam bấm bừa cực hiệu quả).
  5. **Hết giờ không trả lời:** Bỏ lỡ lượt, mất nhẹ 5% HP phòng thủ.
  6. Trận đấu kết thúc khi 1 bên về `0 HP` (hoặc hết 10 lượt ai nhiều % HP hơn thắng) → trao **Vàng + Pet EXP + thống kê câu sai để ôn lại**.

---

## 5. Kiến trúc Dữ liệu (Không ảnh hưởng tính năng cũ)
Lưu tách biệt trong IndexedDB `meta` để an toàn tuyệt đối cho người dùng cũ (`SCHEMA_VERSION` giữ tương thích ngược):
- `meta.spiritPets`: `{ activeIdx: 0, slots: [PetInstance | null, null, null], collection: ['hoa_ho', ...], activeBg: 'meadow', unlockedBgs: ['meadow'], lastTickAt: timestamp }`
- `meta.petBag`: `{ food_rice: 3, water_spring: 3, soap_foam: 2, toy_ball: 1, egg_random: 0, ... }`
- `meta.checkin`: `{ streak: 0, lastDate: 'YYYY-MM-DD', cycleDay: 0, claimedGifts: [] }`
- Các module JS mới gọn gàng:
  - `js/pet-data.js`: Dữ liệu 20 loài (5 loài đầy đủ asset & skill + 15 loài roadmap), 4 nền cảnh, vật phẩm chăm thú, lịch điểm danh 7 ngày.
  - `js/pet-engine.js`: Logic thời gian thực (no/khát/sạch/vui), nở trứng Lv1→2→3, scale theo Lv, tiến hóa Lv10/30/100, thưởng vàng/EXP.
  - `js/pet-widget.js`: Thẻ Linh Thú ngang dưới `.herocard` (animation đi lại, dọn 💩, cho ăn/uống/tắm/chơi, đảo 3 ô).
  - `js/checkin-shop.js`: Giao diện Điểm danh 7 ngày, Hộp quà, Túi đồ RPG & Cửa hàng RPG mới.
  - `js/pet-pvp.js`: Đấu trường PvP 2 người (WebRTC Room Code/QR + AI Bot Arena + engine câu hỏi đếm ngược).

---

## Phases

Để đảm bảo chất lượng mỹ thuật đẹp, chạy mượt, không lỗi và dễ kiểm thử từng chặng, đề xuất chia thành **3 Phase nối tiếp**:

### Phase 23A — Kinh tế RPG, Điểm danh, Túi/Cửa hàng mới & Hệ thống Linh Thú cốt lõi + 5 Bộ Asset đầu tiên (`v1.70.0`)
- Tạo trọn bộ asset pixel-art (5 loài × 4 dạng tiến hóa + Trứng Lv1/Lv2 + 4 Nền cảnh Habitat + Icon vật phẩm chăm thú) qua pipeline tách nền sạch.
- Tái cân bằng kinh tế vàng/EXP trong `js/balance.js`, xây dựng **Điểm danh 7 ngày** & **Quà tặng tân thủ**.
- Thiết kế lại hoàn toàn **Túi đồ (Bag)** & **Cửa hàng (Shop)** dạng lưới RPG có tab & độ hiếm.
- Xây dựng **Thẻ Linh Thú ngang** dưới thẻ nhân vật (đi qua đi lại, dọn 💩, ăn/uống/tắm/chơi, thanh EXP/No/Khát/Sạch, nút đảo 3 linh thú góc trái trên, đổi nền cảnh, quy luật nở trứng Lv1–3 & tiến hóa Lv10/30/100).

### Phase 23B — Đấu Trường Chiến Đấu Linh Thú PvP 2 Người (`v1.71.0`)
- Giao diện sàn đấu 2D đối kháng (phong cách *Monster Battle*) với thanh HP dọc, hiệu ứng kỹ năng riêng cho từng loài, hệ nguyên tố.
- Engine câu hỏi chung có đếm ngược theo dạng câu hỏi (Từ vựng 10s, Ngữ pháp 14s, Nghe 18s, Đọc 22s), ai đúng trước ra đòn trước, sai/lụi tự trừ HP.
- Kết nối 2 thiết bị (theo phương án kết nối bạn chọn ở câu hỏi bên dưới) + chế độ **Đấu Máy AI** offline.

### Phase 23C — Mở rộng đủ 20 Loài Linh Thú & Bách Khoa Linh Thú (`v1.72.0`)
- Bổ sung bộ asset pixel-art & kỹ năng riêng cho 15 loài còn lại.
- Mở tính năng **Bách Khoa Linh Thú (PetDex 20/20)** và Trứng hiếm theo mốc Band IELTS.

---

## Quyết định đã chốt (Locked Decisions)
- **D1 — Phong cách đồ họa:** **Pixel-art dễ thương viền đậm** (kiểu *EggEgg / Forest of Hope / Monster Battle*) cho 5 Linh Thú khởi đầu, Trứng Lv1–Lv2, 4 Nền cảnh Habitat và bộ icon vật phẩm chăm thú.
- **D2 — Cơ chế ghép nối PvP 2 thiết bị:** **Phòng 4 số + Quét QR (WebRTC P2P)** chạy mượt trên cả iOS Safari & Android Chrome qua Wi-Fi/4G, kèm chế độ **Đấu Máy AI** hoạt động 100% offline.
- **D3 — Xử lý khi quên chăm Linh Thú:** **Nhẹ nhàng** — linh thú buồn, tạm dừng tăng EXP và giảm nhẹ lực đánh PvP cho tới khi được cho ăn/uống/tắm (không bao giờ chết).
- **D4 — Lộ trình triển khai 3 Phase:**
  - **Phase 23A (`v1.70.0`):** Tái cân bằng kinh tế + Điểm danh 7 ngày + Túi đồ & Cửa hàng RPG + Hệ thống Linh Thú cốt lõi (3 ô, nở trứng Lv1–3, tiến hóa Lv10/30/100) + 5 bộ Asset Linh Thú + 4 Nền cảnh + Thẻ Linh Thú ngang dưới Hero Card.
  - **Phase 23B (`v1.71.0`):** Đấu trường PvP 2 người (Phòng 4 số + QR WebRTC P2P + AI Bot Arena + bộ câu hỏi đếm ngược theo dạng câu + kỹ năng riêng từng loài).
  - **Phase 23C (`v1.72.0`):** Mở rộng đủ 20 loài Linh Thú + Bách Khoa Linh Thú (PetDex 20/20).
