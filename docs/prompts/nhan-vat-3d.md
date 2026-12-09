# Prompt tạo nhân vật 3D bằng AI khác

Quy trình gợi ý gồm 3 bước:
1. Tạo tranh xoay 3 mặt (trước, nghiêng, sau) bằng AI vẽ ảnh như ChatGPT, Midjourney hoặc Gemini. Đính kèm tranh `img/hero/hero-01.webp` … `hero-10.webp` làm ảnh tham khảo để giữ đúng khuôn mặt.
2. Đưa tranh trước (hoặc cả 3 mặt) vào AI dựng 3D từ ảnh như Meshy, Tripo, Hunyuan3D hoặc Rodin.
3. Gắn xương và thêm hoạt ảnh, bằng công cụ tự gắn xương của Meshy/Tripo hoặc bằng Mixamo. Xuất tệp `.glb`.

Prompt viết bằng tiếng Anh vì các công cụ này hiểu tiếng Anh tốt nhất.

---

## 1. Nhân vật gốc (dùng chung cho mọi bậc)

```
Stylized 3D game character, Vietnamese teenage boy around 16 years old, friendly confident smile,
large expressive dark blue anime eyes, clean soft face, small nose, fair warm skin.
Black messy spiky hair with soft flowing strands, long side-swept bangs over the forehead,
a few spikes on top, an orange pencil tucked behind his right ear (signature detail).
Slim athletic body, slightly chibi proportions (head about 1/4.5 of total height), long legs.
Art style: high-quality anime / Genshin-like toon shading, clean silhouette, readable from a top-down
camera on a phone screen. Hands open and empty (weapons will be attached separately).
Full body, A-pose, neutral background, character turnaround sheet: front view, side view, back view,
same character in all three views, orthographic, no perspective distortion, no text, no logo.
```

## 2. Trang phục theo bậc (ghép thêm vào cuối prompt gốc)

| Bậc | Tên | Thêm vào prompt |
|---|---|---|
| 0 | Tân binh | `wearing a grey hoodie, blue jeans, white sneakers, a brown backpack, holding nothing` |
| 1 | Học việc từ vựng | `navy academy jacket over white shirt, long red scarf flowing behind, dark jeans, fingerless gloves, tiny golden letters floating around one hand` |
| 2 | Cận vệ ngữ pháp | `brown leather armor engraved with glowing blue runes, short tattered brown cloak, leather boots and belts` |
| 3 | Kỹ sư ngôn ngữ sơ cấp | `teal long coat with brass mechanical gauntlets, steampunk goggles on forehead, small holographic blue letter panels floating nearby` |
| 4 | Hiệp sĩ từ điển | `polished silver plate armor with gold trim, royal blue cape, no helmet` |
| 5 | Xạ thủ cú pháp | `forest green hooded cloak (hood down, hair visible), brown leather ranger outfit, quiver on back` |
| 6 | Pháp sư hùng biện | `midnight blue mage robe with gold embroidery, silver shoulder guards, faint violet magic circle at feet` |
| 7 | Kiếm thánh đa ngữ | `black and crimson samurai-style armor, long red scarf, faint red flame aura` |
| 8 | Đại hiền giả ngôn từ | `white and gold holy armor, large feathered wings made of book pages, small golden quill crown` |
| 9 | Đại hiền giả thức tỉnh | `same as tier 8 plus a soft golden glowing aura and floating letters circling the body` |
| 10 | Thần ngôn ngữ | `black and gold divine armor, starry night-sky cape, large golden wings, radiant golden aura` |

Gợi ý: làm bậc 0 trước. Khi đã ưng khuôn mặt và kiểu tóc, dùng chính ảnh bậc 0 làm ảnh tham khảo cho các bậc sau để mọi bậc cùng một gương mặt.

## 3. Prompt cho công cụ dựng 3D từ ảnh

```
Convert this character into a game-ready 3D model. Keep the face, eyes and hair exactly as in the image.
Stylized toon look, clean topology, single mesh, one PBR base-color texture.
Symmetrical A-pose, feet flat on the ground, hands open and empty.
```

## 4. Yêu cầu kỹ thuật để gắn được vào game (quan trọng)

- **Định dạng:** `.glb` (glTF 2.0), một tệp cho mỗi bậc, như `hero_t0.glb` … `hero_t10.glb`.
- **Số tam giác:** 8.000–15.000 mỗi nhân vật (game chạy trên điện thoại). Cánh và áo choàng tính chung vào con số này.
- **Hình ảnh:** 1 tấm màu 1024×1024, tối đa 2048. Không cần bản đồ pháp tuyến (normal map).
- **Kích thước và hướng:** cao khoảng 1,8 m, chân đặt ở gốc toạ độ (0,0,0), trục Y hướng lên, mặt nhìn về +Z.
- **Xương:** bộ xương người kiểu Mixamo (`Hips`, `Spine`, `Head`, `LeftHand`, `RightHand`…). Meshy, Tripo và Mixamo đều tự gắn được.
- **Hoạt ảnh**, đặt đúng các tên sau trong cùng tệp .glb (hoặc một tệp `hero_anims.glb` dùng chung): `Idle`, `Walk`, `Run`, `Attack` (chém một tay), `Cast` (giơ tay niệm phép), `Hit` (bị đánh), `Death` (ngã), `Block` (đỡ đòn), `Cheer` (ăn mừng).
- **Vũ khí:** không gắn sẵn vào tay. Game tự gắn kiếm, khiên vào xương tay.
- **Bản quyền:** tranh gốc là của bạn. Chỉ dùng công cụ cho phép dùng thương mại kết quả tạo ra, và không mô phỏng nhân vật của game hay phim có bản quyền.

## 5. Sau khi có tệp

Đặt các tệp vào `assets/w3d/hero/`, rồi báo Claude. Claude sẽ:
- nạp bộ xương Mixamo và ánh xạ hoạt ảnh;
- gắn vũ khí vào xương tay;
- bỏ phần tóc và mặt dựng bằng code (`js/w3d/stylist.js`);
- tăng tên kho hình `ASSET_CACHE` để điện thoại tải bản mới.
