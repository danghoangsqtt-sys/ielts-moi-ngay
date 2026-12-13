# Brainstorm: Thảo Nguyên Linh Thú 2.5D (Pokémon 3D × Pokopia × IELTS)

- **Ngày:** 2026-12-13
- **Phiên bản nền:** `v1.77.0` (`ielts-v128`, đã lên `main` · `18352a0`)
- **workflow_version:** vp-brainstorm 1.1.0
- **Trạng thái:** ✅ Đã chốt D1–D4 + ràng buộc **Màn hình dọc (Portrait-first)** — sẵn sàng `/vp-evolve`

---

## 1. Phân tích 15 hình ảnh tham khảo & Mục tiêu người dùng

Người dùng cung cấp 2 nhóm ảnh mẫu rất rõ ràng và ăn khớp nhau:
1. **Nhóm ảnh 1–7 (*Pokémon 3D Mobile* — Thám hiểm + Bụi cỏ + Chiến đấu):**
   - Nhân vật chính di chuyển tự do bằng joystick ảo, **Linh Thú đồng hành chạy lon ton phía sau**.
   - **Bãi cỏ cao (Tall Grass)** nổi bật trên bản đồ: *"Đi qua lại trong khu vực bụi cỏ để gặp Linh Thú hoang dã"*.
   - **Màn hình chiến đấu góc nhìn 2.5D/3D**: Linh Thú nhà đứng góc trái dưới, Linh Thú địch đứng góc phải trên, hiệu ứng tung skill rực rỡ (sét, sóng nước, lửa), thanh HP, bảng kỹ năng, nút Túi đồ / Bắt / Chạy.
2. **Nhóm ảnh 8–15 (*Pokémon Pokopia* — Thế giới bậc thang ấm áp + Nông trại rau củ + Tương tác Linh Thú):**
   - Bản đồ bậc thang 3D tươi sáng (cỏ xanh, đất vàng, bậc đá, hàng rào gỗ, hồ nước, nhà Trung tâm).
   - **Vườn rau củ quả**: trồng, tưới nước, thu hoạch cà chua, cà rốt, berry...
   - Nhiều Linh Thú tụ tập sống cùng nhân vật, hỗ trợ chăm vườn / tương tác vui vẻ (hệ Thủy tưới cây, hệ Mộc làm cỏ mọc hoa...).

---

## 2. Đề xuất Kiến trúc "HD-2.5D Diorama" (Tái dùng 100% tài nguyên sẵn có, 60fps trên điện thoại)

| Thành phần | Công nghệ & Tài nguyên tái dùng | Lợi ích |
|---|---|---|
| **Thế giới & Nông trại 3D** | Three.js (`vendor/three/`) dựng địa hình bậc thang kiểu *Pokopia* (cỏ, đường đất, hàng rào, luống rau 3D, hồ nước, bụi cỏ cao rung gió, Trạm Linh Thú, Cổng PvP) | Rực rỡ như ảnh mẫu, không cần tải nặng hàng chục MB `.glb`, luôn lên màu đẹp |
| **Nhân vật & Linh Thú 2.5D** | **Billboard Sprite 2.5D đứng trong không gian 3D** có bóng đổ tròn mềm, nhún nhảy bước đi, lật trái/phải — tái dùng **ảnh Hero Bậc 0–10** (`img/hero/`) và **80 sprite pixel-art Linh Thú** (`assets/pets/`) | Khớp 100% nhân vật đại diện & 20 loài Linh Thú (cả tiến hóa Lv10/30/100) đã có, 60fps mượt trên mọi máy |
| **Điều khiển** | Tái dùng joystick ảo + chạm di chuyển + WASD (`js/w3d/input.js`), camera góc nghiêng 3/4 ấm áp (không chóng mặt) | Quen tay ngay trên điện thoại lẫn máy tính |
| **Chiến đấu & Học IELTS** | Nâng cấp giao diện trận đấu từ `js/pet-pvp-core.js` + `js/pet-pvp-ui.js` (Solo hoang dã + PvP 2 người WebRTC 4 số/QR) sang **sân đấu 2.5D** có hiệu ứng skill + câu hỏi IELTS đếm ngược | Trả lời đúng nhanh → ra đòn + hiệu ứng đẹp; trả lời sai/lụi → bị phản đòn; mọi câu hỏi cộng vào Bảng Nhiệm Vụ (`emitStudy`) |

---

## 3. Vòng lặp Lối chơi Chính (Cozy Farm × Tall Grass × Battle)

### A. Làng & Vườn Rau Củ (Khu an toàn — kiểu *Pokopia*)
- **6–9 luống đất trồng rau củ** (Cà rốt, Cà chua, Ngô ngọt, Dâu Linh Quả, Nấm Ánh Sáng...).
- **Gắn việc học vào làm nông:**
  - Trồng hạt giống (mua rẻ bằng vàng hoặc nhặt khi thắng trận hoang dã).
  - Tưới nước / Thu hoạch: có thể chờ lớn theo thời gian thực **hoặc trả lời nhanh 2 câu từ vựng để tăng tốc lớn ngay** (học thật = thu hoạch nhanh!).
  - Linh Thú đồng hành thả trong vườn tự động hỗ trợ (hệ Thủy giảm 25% thời gian chín, hệ Mộc +20% sản lượng).
- **Bàn Chế Tạo (Cooking Bench):** gộp rau củ thu hoạch thành **đồ ăn & nước uống cho Linh Thú** (`🍙 Cơm nắm`, `🍖 Thịt nướng`, `🍱 Tiệc Linh Quả`, `🥛 Sữa linh quả`), đưa thẳng vào `petBag` hiện tại!

### B. Bãi Cỏ Hoang Dã (Tall Grass — kiểu *Pokémon*)
- **3 khu bụi cỏ theo độ khó IELTS:**
  1. 🌿 **Thảo Nguyên Xanh** (Band 4.0–5.0 · Quái Lv.1–15)
  2. 🌲 **Rừng Sương Mù** (Band 5.5–6.5 · Quái Lv.15–45)
  3. ⚡ **Đỉnh Bão Tố** (Band 7.0+ · Quái Lv.45–100, tỷ lệ gặp Linh Thú hiếm cao hơn)
- Chạy vào bụi cỏ → cỏ lay động + hiệu ứng `!` → chuyển cảnh vào **Trận Solo 2.5D** với 1 trong 20 loài Linh Thú hoang dã!

### C. Màn Hình Chiến Đấu 2.5D (Solo Hoang Dã & PvP 2 Người)
- Góc nhìn 2.5D sống động: Linh Thú nhà góc trái dưới, Linh Thú địch góc phải trên, hiệu ứng skill theo 5 hệ (Sét giật, Sóng nước, Cầu lửa, Bão lá, Tia sáng) + rung màn hình + số sát thương bay lên.
- **Lối chơi hỏi đáp giữ nguyên độ công bằng:** chọn chiêu → trả lời câu hỏi IELTS (Từ vựng / Ngữ pháp / Nghe / Đọc) có đếm ngược → đúng ra đòn, sai/lụi bị phản sát thương.
- **Thưởng Solo hoang dã:** EXP Linh Thú + Hạt giống rau củ + Đồ ăn/Nước uống + tỷ lệ hên xui thấp rớt **Trứng Bí Ẩn** (chống cày vàng vô hạn, vẫn giữ giá trị học mỗi ngày!).
- **Cổng Đấu Trường PvP** ngay trong bản đồ: chạm vào để mở ghép phòng 4 số / QR WebRTC đấu 2 người gần nhau trên chính sân đấu 2.5D mới!

---

## 4. Vị trí đặt trong App (cần chốt)
- **Phương án 1 (Đề xuất):** Mở thành **Chế độ riêng "🐾 Thảo Nguyên Linh Thú 2.5D"** (vào được cả từ tab **Trò chơi** lẫn nút **"🌿 Ra Thảo Nguyên"** ngay trên Thẻ Linh Thú ở trang Hôm nay) — giữ nguyên Thế giới Phiêu lưu 3D & Thủ Thành 3D hiện có không bị rối/phá vỡ.
- **Phương án 2:** Gộp thẳng vào Thế giới Phiêu lưu 3D hiện tại (nặng hơn, trộn 2 phong cách chibi RPG hiệp sĩ và nông trại Pokémon).

---

## 5. Quyết định đã chốt (2026-12-13)

> **Ràng buộc giao diện bắt buộc:** **Màn hình dọc (Portrait-first 9:16)** trên điện thoại — cầm 1 tay chơi thoải mái, không bắt xoay ngang:
> - **Màn bản đồ 2.5D:** Nửa trên & giữa là không gian Thảo Nguyên 2.5D sáng rõ; góc trên là HUD mỏng (Avatar + Bậc + Vàng/Hạt giống + nút Thoát); góc dưới trái là Joystick ảo, góc dưới phải là nút Tương tác / Túi / Đấu trường.
> - **Màn chiến đấu 2.5D:** Nửa trên (~45% chiều cao) là sân đấu thảo nguyên 2.5D (Linh Thú nhà góc trái dưới, Linh Thú địch góc phải trên, hiệu ứng skill bùng nổ, thanh HP); nửa dưới (~55%) là khung câu hỏi IELTS đếm ngược + 4 đáp án + 3 nút chọn kỹ năng gọn gàng, bấm 1 tay cực tiện.

| # | Quyết định | Lý do |
|---|---|---|
| **D1** | Chế độ riêng **"🐾 Thảo Nguyên Linh Thú 2.5D"** (mở từ nút trên Thẻ Linh Thú ở Hôm nay & tab Trò chơi) | Không làm nặng hay phá vỡ Thế giới Phiêu lưu 3D & Thủ Thành 3D hiện có |
| **D2** | **Không bắt trực tiếp** — đánh thắng Linh Thú hoang dã thưởng **EXP Linh Thú + Hạt giống rau củ + Đồ ăn/Nước + tỷ lệ nhỏ hên xui rớt Trứng Bí Ẩn** | Giữ giá trị quý hiếm của 20 loài Linh Thú và động lực cày học mỗi ngày |
| **D3** | Vườn rau củ **lớn theo thời gian thực + trả lời nhanh 2 câu từ vựng để tưới nước/tăng tốc chín**, thu hoạch chế biến thành **đồ ăn & nước uống Linh Thú** | Gắn trực tiếp giải trí nông trại với ôn từ vựng và kinh tế nuôi Linh Thú |
| **D4** | Chia **3 phase gọn** (`27A → 27B → 27C`) | Kiểm chứng mượt 60fps & trải nghiệm dọc từng bước trước khi mở rộng |

---

## 6. Phases đã chốt (ENH-030)

| Phase | Nội dung |
|---|---|
| **Phase 27A** | Bản đồ **Thảo Nguyên Linh Thú 2.5D màn hình dọc** kiểu *Pokopia* (Three.js địa hình bậc thang tươi sáng + Hero Bậc 0–10 & Linh Thú đồng hành chạy theo sau + Joystick 1 tay / WASD) + 3 khu **Bụi Cỏ Hoang Dã (Tall Grass)** + Đụng độ **Solo hỏi đáp IELTS** (thưởng EXP Linh Thú + hạt giống + đồ ăn + tỷ lệ nhỏ rớt Trứng, cộng vào Bảng Nhiệm Vụ) |
| **Phase 27B** | **Vườn Rau Củ 3D** (6–9 luống đất ngay trong Thảo Nguyên: trồng, tưới, trả lời 2 câu từ vựng tăng tốc chín, thu hoạch) + Linh Thú trong vườn hỗ trợ theo hệ + **Bàn Chế Biến** rau củ thành đồ ăn/nước uống đưa thẳng vào `petBag` |
| **Phase 27C** | **Sân đấu 2.5D màn hình dọc** với hiệu ứng kỹ năng 5 nguyên tố rực rỡ (sét, sóng nước, cầu lửa, bão lá, tia sáng — áp dụng cho cả Solo hoang dã & **PvP 2 người WebRTC**) + **Cổng Đấu Trường PvP** & Trạm Hồi Phục ngay trong làng |

## 7. Bước tiếp theo
`/vp-evolve` để đưa Phase 27A–27C vào `ROADMAP.md` / `TRACKER.md`, rồi `/vp-auto` để bắt đầu triển khai **Phase 27A**.
