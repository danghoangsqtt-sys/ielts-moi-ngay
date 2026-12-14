# Thảo Nguyên: từ 2.5D lên 3D đẹp mà mượt (14/12/2026)

Nguồn: 14 ảnh tham khảo người học gửi (game thu thập linh thú 3D trên điện thoại và máy chơi game).
Chỉ học **kỹ thuật dựng hình** (góc máy, ánh sáng, địa hình, cỏ, hiệu ứng). Không chép nhân vật, linh thú,
bố cục làng hay giao diện của game nào. Hàm `buildPokopiaWorld` nên đổi tên thành `buildMeadowWorld`.

## Ba nhóm ảnh

| Nhóm | Học | Tránh |
|---|---|---|
| Cảnh sa bàn thu nhỏ | Đồi bậc thang có vách đất, bãi cỏ cao ranh giới rõ, nắng ấm, bóng mềm, màu tươi dịu | — |
| Màn đấu 3D | Máy sau lưng linh thú mình, đối thủ giữa-phải, vòng sáng dưới đất, cột sáng, vệt xoáy | — |
| Game mobile online | Cần điều khiển trôi, đường đất mép mềm | Giao diện chật nút nạp tiền/sự kiện; đi ngược hướng Notion tối giản (v1.81) |

## Vì sao trông "3D đẹp"

1. **Góc máy sa bàn**: góc nhìn hẹp ~30–36°, máy xa, cúi 45–50°.
2. **Địa hình tầng lớp**: mỗi vùng một bậc cao 1–2 m, vách đất sọc tầng, mép trên viền cỏ, cầu thang gỗ.
3. **Cỏ cao thành khối**: bụi lá dày, gốc sẫm ngọn sáng, xếp thành bãi rõ ràng.
4. **Chất liệu hoạt hình**: bóng 2–3 nấc ngả xanh, viền sáng quanh nhân vật, hình khối bo tròn.
5. **Không khí**: trời chuyển màu, sương ngả xanh, đốm sáng bay.
6. **Màn đấu trên bản đồ**: máy lướt tới sau lưng linh thú, hiệu ứng từ `js/w3d/fx.js`.

## Ngân sách mượt (390×844, DPR 1.5)

| Hạng mục | v1.83 | Mục tiêu |
|---|---|---|
| Lệnh vẽ | ~267 | ≤ 150 |
| Tam giác | — | ≤ 150 nghìn |
| Bóng | PCF 1024, cách khung | Giữ; nhân vật dùng bóng tròn giả |
| Chất liệu | Standard, Lambert | Toon, Lambert |
| Phòng hờ | — | Dưới 50 khung/giây trong 2 giây thì hạ DPR về 1.0 |

Không dùng bloom hay hậu kỳ.

## Lộ trình

1. **v1.87.0 (xong)**: góc nhìn 36° + `CAM_K`, toon 3 nấc + viền sáng (`toonMat` trong `js/pet-world-3d-models.js`), bóng ngả xanh, vòm trời chuyển màu.
2. **v1.88.0 (xong)** bước 2: bậc thang + vách đất + cầu thang; tấm nền trộn màu (cỏ/đất/hoa) thay đường đá dạng hộp; cỏ cao dạng lá thật vẽ bằng `InstancedMesh` (giữ shader gió & rạp cỏ).
3. **v1.89.0 (xong)** bước 3: viền đen mảnh (vỏ lộn ngược), mắt to vẽ canvas cho linh thú, bóng tròn giả.
4. **v1.90.0 (xong)** bước 4: sân đấu 3D, máy lướt vào, hiệu ứng `fx.js`; khung câu hỏi IELTS giữ HTML. EXP chỉ cộng khi làm xong việc.
