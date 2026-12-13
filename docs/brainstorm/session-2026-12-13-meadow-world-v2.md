# Brainstorm: Cân đối giao diện điện thoại & làm lại thế giới Thảo Nguyên

- **Ngày:** 2026-12-13
- **Phiên bản nền:** `v1.80.0` (`feat/world3d` · `921c3d2`)
- **workflow_version:** vp-brainstorm 1.1.0
- **Trạng thái:** ✅ Đã chốt hướng — sẵn sàng `/vp-crystallize` hoặc `/vp-evolve`
- **Ảnh người học gửi:** thẻ Linh Thú trên trang Hôm nay (điện thoại) và cảnh Thảo Nguyên nhìn toàn cảnh

---

## 1. Hiện trạng (đã đối chiếu mã)

| Vấn đề người học thấy | Nguyên nhân trong mã |
|---|---|
| Nút "⚔️ Đấu" nằm lẻ một mình ở hàng dưới thẻ Linh Thú | `js/pet-widget.js` có 6 nút nhưng `.pet-actions` trong `styles.css` là `grid-template-columns: repeat(5, 1fr)` |
| Bản đồ là tấm đất vuông lơ lửng giữa trời | `js/pet-world.js`: mặt đất `PlaneGeometry(54, 58)`, nền trời `0x9be2ff`, sương bắt đầu ở 46 m nên camera thấy mép đất |
| Map bó hẹp, không giống thế giới Pokémon | Chỉ một khu 54×58 m, không có đường dẫn ra vùng khác |
| Bố cục lộn xộn | Nhà, ruộng, ao, cổng PvP đặt rời rạc quanh ngã tư, không có khu chức năng |
| Màu và ánh sáng | Cỏ một màu phẳng; 2 ruộng cỏ tím và xanh ngọc chói; ít bóng và chiều sâu |
| Nhãn tên quá nhỏ | Biển tên NPC và khu vực gần như không đọc được trên điện thoại |
| Nút bên phải che map, nhìn như bản thử | 6 nút viên thuốc màu khác nhau xếp chồng ở cạnh phải |
| Chưa có quy trình nông trại thật | `js/pet-farm-core.js` có 6 luống, gieo rồi chờ theo `growMs`, tưới bằng 2 câu từ vựng; chưa có cuốc đất, chưa thấy cây qua từng cỡ, chưa có thu hoạch đúng nghĩa |
| Chưa có heo | Chưa có |

## 2. Quyết định

| # | Chủ đề | Quyết định | Lý do |
|---|---|---|---|
| D1 | Nút thẻ Linh Thú | Hàng 1: 4 nút chăm sóc (Ăn, Uống, Tắm, Chơi) đều nhau. Hàng 2: "🌿 Thảo Nguyên" và "⚔️ Đấu", mỗi nút rộng nửa thẻ | Hai nút đi chơi là hành động chính, cần to và cân đối |
| D2 | Kiểu cảnh | Đồng cỏ trải tới chân trời, sương che phần xa; không còn thấy mép đất | Bỏ cảm giác tấm thảm vuông |
| D3 | Độ rộng thế giới | Làng ở giữa + 3 vùng nối bằng đường mòn: Đồng cỏ hoang, Bờ suối, Bìa rừng. Khoảng gấp 4 lần hiện tại. Chỉ dựng vùng gần nhân vật | Cảm giác phiêu lưu như Pokémon mà điện thoại vẫn chạy mượt |
| D4 | Bố cục làng | Chia khu rõ ràng: quảng trường trung tâm, Vườn rau, Chuồng heo, Trạm Linh Thú, Bếp, Cổng đấu. Đường lát nối các khu; vùng hoang ở ngoài làng | Sửa bố cục lộn xộn |
| D5 | Màu và ánh sáng | Cỏ có dải màu và mảng đậm nhạt, bóng đổ mềm, ánh nắng ấm; bụi cỏ hoang dùng màu tự nhiên (xanh lá, vàng úa), bỏ tím và xanh ngọc chói | Cảnh tự nhiên dễ nhìn |
| D6 | Nhãn tên | Biển tên to hơn, chữ tối nhất 12 px trên màn hình, tự ẩn khi xa, không đè nhau | Đọc được trên điện thoại |
| D7 | Nút trong Thảo Nguyên | Bỏ 6 nút bên phải. Thanh dưới kiểu game 4–5 ô tròn icon to + nhãn ngắn; một nút hành động lớn đổi theo ngữ cảnh (Cuốc / Gieo / Tưới / Thu / Bắt / Nói chuyện) | Không che map, nhìn ra sản phẩm thật |
| D8 | Trồng rau | Cuốc → gieo → tưới → thu, mỗi bước có hoạt ảnh ngắn. Cây qua 4 cỡ nhìn thấy được (mầm, non, lớn, chín), lớn theo giờ thật. Tưới bằng câu từ vựng giúp lớn nhanh hơn | Giống game nông trại; giữ việc học là đường tăng tốc |
| D9 | Heo | Heo chạy trên đồng cỏ hoang; đuổi kịp rồi trả lời đúng 1 câu từ vựng mới bắt được. Mang về chuồng, cho ăn rau tự trồng, heo lớn qua 3 cỡ | Nối 3 vòng: học → trồng → nuôi |
| D10 | Phạm vi | Làm theo 2 giai đoạn (bên dưới) | Thấy thay đổi sớm, việc nặng làm sau |

## 3. Ràng buộc giữ nguyên
- Vàng, EXP, chỉ số chỉ cộng khi học xong. Trồng rau, nuôi heo, bắt heo **không** cộng EXP hay chỉ số; rau và heo chỉ dùng trong vòng Linh Thú (thức ăn, đồ chế biến).
- Màn hình dọc là chính (khung 390×844). Thế giới 3D vẫn là chức năng phụ, chỉ mở từ thẻ Linh Thú / tab Trò chơi; app chính giữ phong cách Notion sáng.
- Dữ liệu mới (heo, cỡ cây, luống đã cuốc) là trường mới có mặc định trong meta, không xoá dữ liệu vườn cũ; cần đọc được `farm.plots` cũ.
- Hình và mô hình tự làm hoặc CC0 (KayKit), không dùng tài sản Pokémon.
- Hiệu năng: giữ khung hình ổn trên Android tầm trung; vùng xa chỉ dựng khi tới gần.

## Phases

### Phase 1 — Sửa nhanh, thấy ngay
1. Thẻ Linh Thú: lưới 4 + 2 (D1), kiểm tra 360 / 390 / 412 px.
2. Thảo Nguyên: mặt đất kéo dài tới chân trời, sương kéo gần lại, màu trời hợp sương (D2).
3. Màu cỏ, ánh sáng, bỏ màu chói ở bụi cỏ hoang (D5).
4. Sắp lại các khu trong làng theo D4 với mô hình hiện có.
5. Nhãn tên to và tự ẩn (D6).
6. Thanh nút dưới + nút hành động theo ngữ cảnh, bỏ 6 nút bên phải (D7).

### Phase 2 — Thế giới và nông trại
1. 3 vùng mới nối đường mòn, dựng khi tới gần (D3).
2. Quy trình cuốc → gieo → tưới → thu, cây 4 cỡ, có migration đọc luống cũ (D8).
3. Heo: đuổi bắt + câu hỏi, chuồng heo, cho ăn rau, lớn 3 cỡ (D9).
4. Test tự động cho vòng trồng và nuôi (không cộng EXP/vàng sai luật).

## 4. Câu hỏi còn mở
- Heo đã lớn dùng để làm gì (đổi đồ ăn Linh Thú, bán lấy hạt giống, chỉ để sưu tầm)?
- Thời gian lớn của rau và heo (vài phút hay vài giờ)?
- Có giữ nút đổi giao diện Starglade (ban đêm) của v1.80.0 không?

## 5. Lưu ý thực hiện
- Một phiên Claude khác đang sửa `js/pet-world.js` và `js/pet-world-art.js` (bản v1.80.0 vừa commit). Cần xong hoặc dừng phiên đó trước khi làm Phase 1 để không ghi đè nhau.

## Project meta intake (FEAT-009)
Bỏ qua: dự án chưa có `.viepilot/META.md`, phiên này chỉ chốt thiết kế một tính năng. Có thể làm khi chạy `/vp-crystallize`.
