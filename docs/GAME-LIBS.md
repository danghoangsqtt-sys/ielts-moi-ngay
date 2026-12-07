# Thư viện game và kho hình mã nguồn mở

Khảo sát ngày 07/12/2026. Tiêu chí, theo SPEC mục 3: JavaScript thuần, không bước build, nhẹ trên điện thoại, chạy offline, giấy phép cho phép dùng lâu dài, và còn được bảo trì.

## 1. Thư viện game (số đo thật từ npm và jsDelivr, bản mới nhất)

| Thư viện | Bản | Giấy phép | Tệp ES module | Nén gzip | Còn bảo trì | Nhận xét |
|---|---|---|---|---|---|---|
| [Kaplay](https://github.com/kaplayjs/kaplay) | 3001.0.19 | MIT | `kaplay.mjs` 184 KB | 68 KB | cập nhật 06/12/2026 | Nhẹ nhất trong nhóm đủ tính năng; API đơn giản (sprite, va chạm, cảnh, âm thanh). Bản cộng đồng của Kaboom ([Kaboom gốc đã ngừng](https://www.pistack.xyz/posts/2026-08-18-phaser-vs-pixijs-vs-kaboom-javascript-game-engine-comparison/)). |
| [LittleJS](https://github.com/KilledByAPixel/LittleJS) | 1.31.4 | MIT | `littlejs.esm.min.js` 698 KB | 198 KB | cập nhật 05/12/2026 | Không cần build ([tài liệu](https://killedbyapixel.github.io/LittleJS/)). Bản 2026 đã lớn hơn nhiều so với tiếng "tiny" (thêm vật lý, 3D). |
| [PixiJS](https://pixijs.com) | 8.23.0 | MIT | `pixi.min.mjs` 892 KB | 249 KB | có | Chỉ là bộ vẽ, phải tự làm vòng lặp game, va chạm, cảnh ([so sánh](https://dev.to/ritza/phaser-vs-pixijs-for-making-2d-games-2j8c)). |
| [Phaser 4](https://phaser.io) | 4.2.1 | MIT | `phaser.esm.min.js` 1.345 KB | 345 KB | có | Đầy đủ nhất, tài liệu nhiều nhất, nhưng nặng nhất ([so sánh 04/2026](https://phaser.io/news/2026/04/phaser-vs-kaplay-vs-excalibur-2d-web-game-framework)). |

**Đề xuất**
- **Tháp thử thách, Rèn vũ khí, Bảng nhiệm vụ: không cần thư viện.** Các phần này là màn hình và lượt hỏi đáp, làm bằng HTML/CSS như phần còn lại của app, thêm 0 KB.
- **Bản đồ làng đi lại được: Kaplay.** Chép một tệp `vendor/kaplay.mjs` (184 KB, MIT), chỉ tải khi mở bản đồ (`import()` động), lưu trên máy như gói hình. Không làm chậm phần học.
- Phương án 0 phụ thuộc: tự viết bộ vẽ ô bản đồ trên `<canvas>` (khoảng 300 dòng: vẽ ô, di chuyển theo ô, chạm NPC). Hợp với bản đồ đơn giản theo ô 16×16.
- **Vẽ bản đồ**: dùng [Tiled](https://www.mapeditor.org) (miễn phí), xuất JSON ([định dạng](https://doc.mapeditor.org/en/stable/reference/json-map-format)), lưu ở `assets/maps/*.json`. Kaplay có sẵn plugin đọc Tiled do cộng đồng làm ([ví dụ](https://github.com/ahmutkadim/TiledImporter-Kaboom)). Bản đồ do mình tự vẽ trong Tiled thuộc về mình.

## 2. Kho hình CC0 (dùng tự do, kể cả thương mại, không bắt buộc ghi công)

Cùng cỡ ô 16×16 với gói hình hiện tại, ghép vào được ngay.

| Gói | Nội dung | Giấy phép |
|---|---|---|
| [Kenney · Tiny Town](https://kenney.nl/assets/tiny-town) | Nhà, đường, cây, hàng rào làng (130 tệp) | CC0 |
| [Kenney · Tiny Dungeon](https://opengameart.org/content/tiny-dungeon) | Nhân vật, quái, vũ khí, vật phẩm, hầm ngục | CC0 |
| [Kenney · 1-Bit Pack](https://kenney.nl/assets/1-bit-pack) | Hơn 1.000 hình một màu: nhân vật, đồ vật, biểu tượng | CC0 |
| [0x72 · µFantasy](https://0x72.itch.io/microfantasy) | Bộ ô fantasy đa năng (tác giả ghi đang làm tiếp) | CC0 |
| [GrafxKid · RPG character sprites](https://opengameart.org/content/rpg-character-sprites) | Nhân vật RPG nhỏ | CC0 |
| [Tiny fantasy RPG/strategy](https://chaoswitchnikol.itch.io/tiny-rpgrts) | Nhân vật, quái, ô bản đồ nhìn từ trên xuống | CC0 |
| [Debts in the Depths](https://reaktori.itch.io/debts-in-the-depths-asset-pack) | 24 quái có hoạt ảnh đi 4 khung, pháp sư, rồng | CC0 |

**Tránh hoặc phải ghi công**: gói [16x16 Fantasy RPG Portraits](https://cobgoblin.itch.io/16x16-fantasy-rpg-portraits) (CC BY-SA 4.0: bắt buộc chia sẻ lại cùng giấy phép), [8-Bit Fantasy](https://opengameart.org/content/8-bit-fantasy) (OGA-BY: bắt buộc ghi công). Luôn mở trang giấy phép của từng gói trước khi dùng.

**Cách đưa vào**: tải gói về, chọn đúng những hình cần (không chép cả gói), đặt vào `assets/<module>/` và ghi nguồn vào `assets/LICENSES.md`. Mỗi lần thêm, chạy `node tools/pixel/build.mjs` để kiểm tra ngân sách 600 KB.

## 3. Hugging Face

Không có kho hình game dùng được ngay. Các dataset pixel art trên Hugging Face chủ yếu để huấn luyện AI, giấy phép lẫn lộn (ví dụ [spraix](https://huggingface.co/datasets/pawkanarek/spraix_1024_best_96) là GPL-3.0) hoặc không ghi rõ, và có bộ là bản sao lại từ OpenGameArt ([thảo luận](https://lpc.opengameart.org/node/179468)). Lấy từ nguồn gốc (Kenney, OpenGameArt, itch.io) sẽ chắc chắn về giấy phép hơn.
