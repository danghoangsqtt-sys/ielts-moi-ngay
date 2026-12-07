# Gói hình game · fantasy Âu Mỹ

Mỗi module một thư mục. Hình nhẹ để web chạy lâu dài: app tải một lần rồi **lưu trên máy người học** (Cache Storage, kho `ielts-assets-v1`), dùng được khi không có mạng. Tiến độ chơi lưu trong IndexedDB như phần học.

| Thư mục | Nội dung | Nguồn hình |
|---|---|---|
| `characters/` | Nhân vật người chơi theo lớp (hiệp sĩ, pháp sư, cung thủ) | VRoid → ảnh 2D; tạm thời pixel |
| `npcs/` | Trưởng làng, thợ rèn, thương nhân… | VRoid → ảnh 2D; tạm thời pixel |
| `monsters/` | Quái thường và boss | Pixel (VRoid không làm được quái) |
| `weapons/` | Kiếm, gậy phép, cung, khiên | Pixel |
| `items/` | Bình máu, cuộn giấy, đá quý, vàng, chìa khoá, rương | Pixel |
| `map-tiles/` | Ô bản đồ 16×16: cỏ, đường, nước, nền đá | Pixel |
| `plants/` | Cây sồi, thông, bụi, hoa | Pixel |
| `architecture/town/` | Thành thị: nhà phố, tháp canh | Pixel |
| `architecture/countryside/` | Nông thôn: nhà nông trại, hàng rào | Pixel |
| `architecture/village/` | Làng mạc: nhà tranh, giếng | Pixel |
| `architecture/hermitage/` | Làng ẩn cư: lều ẩn sĩ, miếu đá | Pixel |
| `quests/` | Bảng nhiệm vụ, tờ nhiệm vụ, góc khung bảng (9 lát) | Pixel |
| `decorations/` | Đèn lồng, thùng, biển chỉ đường, cờ, thùng hàng | Pixel |

## Quy ước
- **Ngân sách**: cả gói ≤ 600 KB. Một hình pixel ≤ 3 KB; một ảnh từ VRoid ≤ 25 KB (`.webp`, tối đa 256×256).
- **Tên tệp**: tiếng Anh, chữ thường, gạch nối (`village-elder.svg`). Khoá `en` trong `.px` là **từ vựng** người học gặp trong game.
- **Hình pixel**: sửa tệp `.px` (lưới chữ, xem đầu `tools/pixel/build.mjs`), rồi chạy `node tools/pixel/build.mjs` để ra `.svg`, `index.json` từng module và `manifest.json`.
- **Ảnh VRoid**: thả `.webp` vào đúng thư mục rồi chạy lại lệnh trên; ảnh trùng tên với `.px` sẽ được dùng thay hình pixel. Quy trình ở [`VROID.md`](VROID.md).
- **Bản quyền**: mọi hình tự làm. Không lấy hình, tên, bản đồ của game khác (kể cả game dùng làm cảm hứng).
- Sửa hình: tăng `ASSET_VERSION` trong `sw.js` để máy người học tải lại.
