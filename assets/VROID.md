# Làm nhân vật và NPC bằng VRoid Studio

## VRoid làm được gì
- Tạo **nhân vật hình người** 3D (tóc, mặt, quần áo), xuất tệp `.vrm`. Miễn phí, chạy trên Windows/Mac.
- **Không** làm được quái, vũ khí rời, bản đồ, nhà cửa, cây cối. Các loại này giữ hình pixel trong thư mục module.
- Nét mặc định là anime. Để hợp phong cách fantasy Âu Mỹ: tỉ lệ đầu nhỏ hơn, mắt nhỏ, áo giáp/áo choàng/da thuộc, tông màu trầm.

## Điều khoản cần kiểm tra
- Lưới, kết cấu và đồ mặc có sẵn trong VRoid Studio được dùng cho mục đích thương mại ([hướng dẫn VRoid Studio](https://vroid.com/en/studio/guidelines)).
- Mẫu tóc, áo, kết cấu tải từ người khác (BOOTH, VRoid Hub) có **điều khoản riêng từng mẫu**: chỉ dùng mẫu cho phép dùng trong game, ghi công nếu họ yêu cầu ([điều kiện sử dụng VRM](https://developer.vroid.com/en/guidelines/conditions_of_use.html)).
- Chưa thấy điều khoản nào nói riêng về việc chụp mô hình ra ảnh 2D cho game: giữ mô hình tự làm từ đồ có sẵn của VRoid là an toàn nhất.

## Quy trình ra ảnh cho app (mỗi nhân vật ~15 phút)
1. VRoid Studio → tạo nhân vật → **Export VRM** (VRM 1.0).
2. Chụp ảnh nền trong suốt, chọn một trong hai:
   - **Photo Booth** trong VRoid: chọn tư thế, nền một màu (trắng hoặc xanh lá), chụp. Photo Booth chưa xuất được nền trong suốt, nên phải xoá nền bằng trình sửa ảnh (chọn theo màu → xoá).
   - **Blender** (miễn phí) + add-on *VRM Add-on for Blender*: nhập `.vrm`, camera vuông góc (orthographic), Film → Transparent, render PNG 512×512.
3. Thu nhỏ còn 128×128 hoặc 256×256. Muốn hợp với hình pixel: thu nhỏ xuống 64×64 rồi phóng lại 128×128 kiểu "nearest neighbor".
4. Xuất `.webp` chất lượng 80, ≤ 25 KB. Đặt tên trùng hình pixel cần thay, ví dụ `characters/knight.webp`, `npcs/blacksmith.webp`.
5. Chạy `node tools/pixel/build.mjs`, tăng `ASSET_VERSION` trong `sw.js`.

## Danh sách cần làm bằng VRoid
| Tệp | Mô tả |
|---|---|
| `characters/knight.webp` | Hiệp sĩ trẻ, giáp bạc, áo choàng đỏ |
| `characters/mage.webp` | Pháp sư, áo choàng xanh dương, mũ nhọn tím, gậy pha lê |
| `characters/ranger.webp` | Cung thủ, áo choàng xanh rừng, mũ trùm |
| `npcs/village-elder.webp` | Trưởng làng râu trắng, áo choàng tím |
| `npcs/blacksmith.webp` | Thợ rèn, tạp dề da, búa |
| `npcs/merchant.webp` | Thương nhân, áo đỏ viền vàng, túi tiền |
