# Phase 8: 3D Tower Defense — Thủ Thành Ngôn Ngữ (`v1.50.0`)

## Goal
Xây dựng **Vertical Slice** của dòng game 3D thứ hai — **3D Tower Defense (Thủ Thành Ngôn Ngữ)** — tích hợp trực tiếp trong thẻ **Trò chơi** của IELTS Mỗi Ngày, tận dụng 100% `vendor/three/` và `assets/w3d/*.glb` sẵn có, gắn chặt 4 kỹ năng IELTS vào vòng lặp chiến thuật **Hybrid** và tuân thủ tuyệt đối luật học thật.

## Nguồn
- `docs/brainstorm/session-2026-12-09.md` (Scope Locked)
- `.viepilot/ARCHITECTURE.md`

## Architecture Compatibility
- **Không thêm thư viện ngoài**: dùng lại `vendor/three/` (`three.module.min.js`, `GLTFLoader.js`, `SkeletonUtils.js`) và kho mô hình `assets/w3d/*.glb`.
- **Không đổi `SCHEMA_VERSION`**: tái sử dụng `cards`, `meta.settings`, `meta.log`, `meta.hero`, `meta.wallet` qua các hàm sẵn có (`markWeak()`, `speak()`, `recognize()`, `GAME_FULL_PER_DAY`).
- **Tách module gọn**: đặt toàn bộ mã TD trong `js/td3d.js` + `js/td/` (`map.js`, `quiz.js`), chỉ gắn nút mở & callback thưởng trong `app.js`, đăng ký tệp mới vào `sw.js` `ASSETS`.

## Scope (4 Tasks)
| Task | Tên | Độ phức tạp | Deliverables chính |
|---|---|---|---|
| **8.1** | Khung sân khấu 3D Isometric & Bản đồ chữ S | M | `js/td/map.js`, `js/td3d.js` (scene, camera 45°, bản đồ `world.glb`, 8 ô tháp raycast chạm 1 tay, HUD `390×844`) |
| **8.2** | Hệ thống 3 loại Tháp, 5 đợt Quái & Boss 3D | L | `js/td3d.js` (Tháp Cung/Băng/Pháo `Lv1–3`, đường đi `skel_*` + Boss Đợt 5, đạn/hiệu ứng, tốc độ `1x/2x`, tim cổng thành) |
| **8.3** | Vòng lặp Hybrid IELTS 4 kỹ năng & Chiêu cuối | L | `js/td/quiz.js`, `js/td3d.js` (Từ vựng/Collocation, Nghe Neural HD TTS, Ngữ pháp, Chiêu cuối Micro + fallback Gõ từ, Overcharge, `markWeak()`) |
| **8.4** | Tích hợp mục Trò chơi, Thưởng, SW & Kiểm thử `390×844` | M | `app.js`, `styles.css`, `js/balance.js`, `sw.js`, `tests/td3d-play.mjs`, `CHANGELOG.md`, `README.md` |

## Verification Criteria
- [ ] Mở **3D Tower Defense** từ mục **Trò chơi**, chọn được nguồn từ (1 trong 25 chủ đề hoặc Thẻ yếu/đến hạn).
- [ ] Chạy mượt trên `390×844` (58% sân khấu 3D trên, 42% bảng câu hỏi/xây tháp dưới, 0 tràn ngang, 0 lỗi console).
- [ ] Xây & nâng cấp đủ 3 loại tháp (`🏹 Cung`, `❄️ Băng`, `🔥 Pháo`), bắn trúng quái 5 đợt + Boss.
- [ ] Trả lời đúng cộng Vàng chiến trường + kích Overcharge + nạp Chiêu cuối; trả lời sai tăng tốc quái 2s + gọi `markWeak()`.
- [ ] Chiêu cuối ⚡ chạy được cả chế độ Micro lẫn nút chuyển nhanh sang **Gõ 1 từ không gợi ý**.
- [ ] Thưởng EXP/Vàng vào hồ sơ chỉ cộng khi kết thúc trận theo độ chính xác & tim còn lại, tuân thủ `GAME_FULL_PER_DAY`.
- [ ] `node tests/td3d-play.mjs` và `node tests/smoke.mjs` đều đạt 100%, `sw.js` `ASSETS` không thiếu tệp.
