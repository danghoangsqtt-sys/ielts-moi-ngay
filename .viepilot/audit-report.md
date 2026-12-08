# Audit · 2026-12-08 (lần 2) · nhánh feat/world3d (v1.21.1, ielts-v32)

Phạm vi: mã giao diện chung (app.js, styles.css, index.html, sw.js, js/*.js) và các tính năng, nhất là Thế giới 3D mới.
Smoke test `tests/smoke.mjs`: 11/11 PASS (390×844, 0 lỗi console). 68 tệp trong `ASSETS` đều tồn tại; 20 module JS đều có trong `ASSETS`.

## Tier 1 · Trạng thái ViePilot
- ⚠️ TRACKER, HANDOFF, ROADMAP dừng ở Phase 7 / v1.16 (TRACKER còn ghi bản 1.14.0, "next 1.10.0"). Thực tế v1.21.1. → ENH-8
- ⚠️ Phase 8 (bản mẫu đồ hoạ) và Phase 9 (Thế giới 3D) không có trong ROADMAP và `phases/`, chưa có tag. → ENH-8
- ⚠️ Phase 5: PHASE-STATE `not_started (blocked)`, còn TRACKER/HANDOFF ghi đã huỷ. → ENH-8
- ℹ️ Tag p1–p4, p6, p7 khớp. main = origin/main = v1.14.0. `feat/world3d` hơn main 8 commit và chứa trọn `feat/rpg-world`; chỉ cần gộp một nhánh này.
- ℹ️ Chưa commit: `docs/brainstorm/session-2026-12-08.md`, `icons/god-*.png`, `icons/icon.svg`, `.agents/`.

## Tier 2 · Tài liệu
- ⚠️ README không có mục Thế giới 2D/3D (dừng ở v1.14). → ENH-9
- 🟢 SPEC dòng 160 (Phase 9) là một đoạn rất dài, trùng `docs/design/world3d.md`. → ENH-9
- ℹ️ Không có CHANGELOG.md, lịch sử nằm ở PLAN "Đã xong". Không có URL giữ chỗ.

## Tier 3 · Mã và tính năng (PWA tĩnh, ES module, three.js r187)
- 🔴 Cao · BUG-9: kho hình `ielts-assets-v1` không đổi tên khi `assets/w3d/world.glb` đổi ở v1.21.0, nên máy đã mở 3D giữ bản cũ mãi. 14 tệp .glb (~7,7 MB) còn nằm trong `ASSETS` theo VERSION, mỗi lần tăng VERSION lại hỏi mạng 14 tệp.
- 🟠 Vừa · BUG-10: chưa có thẻ từ mà chọn Viết/Nói trong trận 3D thì `buildQ` trả null, bảng trận văng TypeError.
- 🟡 Thấp · BUG-11: rời Thế giới 3D không dừng giọng đọc đoạn Nghe; hẹn giờ trận (finish/lose/hit) không bị huỷ.
- 🟡 Vừa · ENH-3 (phát hiện lại): HUD 3D ở 375 px che bảng tên quái; chữ 8.5–11 px; nút kỹ năng thiếu `aria-label`.
- ℹ️ Vẫn mở từ lần trước, chưa kiểm lại trong lần này: BUG-4 (Lật cặp/Ghép từ hạ bậc thẻ), BUG-6 (sw `countDue` tính mọi thẻ mới), ENH-1 (đọc toàn bộ thẻ nhiều lần; app.js 2.394 dòng), ENH-2, ENH-5, ENH-6, ENH-7.
- ✅ Đã kiểm: chèn HTML dùng `esc()` ở các chỗ có nội dung người học; toast dùng textContent; IndexedDB vẫn v1 (`cards`, `texts`, `meta`), trường mới `meta.rpg.gear`, `npcDay` có mặc định nên không cần migration; thưởng 3D chỉ cộng khi trả lời đúng/thắng; dọn WebGL, sự kiện, AudioContext khi rời 3D.

## Rào chắn cho /vp-auto
- Mỗi thay đổi: tăng `VERSION` (sw.js) và `APP_VERSION` (js/balance.js); **sửa tệp trong `assets/` thì tăng `ASSET_CACHE` ở cả sw.js và js/balance.js**.
- Chạy `node tests/smoke.mjs --url http://127.0.0.1:8080/`; với 3D thử ở khung 375×812 và xem `root.__info()` (tam giác vẽ mỗi khung ≤ ~170k trên điện thoại).
- Không đẩy main khi chưa hỏi. Không cộng điểm khi chưa làm xong việc. 100% chạy trên máy.
