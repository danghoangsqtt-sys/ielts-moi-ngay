# ENH: Tối ưu giao diện Responsive cho máy tính bảng (Landscape & Portrait + World 3D)

## Meta
- **ID**: ENH-14
- **Type**: Enhancement
- **Status**: done
- **Priority**: medium
- **Created**: 2026-12-11
- **Reporter**: vp-audit (auto-logged)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Dù `styles.css` đã có khung thanh tab bên trái cho tablet ngang (`v1.41–v1.42`), giao diện trên máy tính bảng vẫn chưa tối ưu không gian rộng và chế độ gắn bàn phím:
1. `main` giới hạn `860px` và trang `Hôm nay` vẫn xếp 1 cột dọc dài, bỏ trống nhiều khoảng trắng hai bên.
2. Lưới chủ đề (`.topicgrid`), lưới bậc nhân vật (`.tiergrid`), game lật thẻ (`.mem`), bảng IPA (`.ipagrid`) cố định số cột mobile.
3. Màn hình Đọc (Reading) và Viết (Writing) chưa chia 2 cột cạnh nhau trên màn hình rộng (rất cần khi dùng tablet kèm bàn phím).
4. `world3d.css` chưa có rule responsive cho tablet ngang: `.w3d-sheet` kéo dài 100% chiều ngang màn hình, `.w3d-joy` đặt `left: 24%` bị đẩy quá xa cạnh trái.
5. Breakpoint không đồng nhất (`840px` app shell, `860px` Tower Defense, `820px` World 3D) và `#toast`/`.sw-update` lệch `+42px` khi ở chế độ `body.zen`.

## Details
- **Tier**: 3
- **Audit date**: 2026-12-11
- **Affected files**: `styles.css`, `world3d.css`, `app.js`, `js/world3d.js`, `js/td3d.js`

## Acceptance Criteria
- [ ] Trang `Hôm nay` chia bố cục 2 cột hợp lý trên tablet ngang (`≥ 900px`), tận dụng bề rộng màn hình (tối đa ~1120px)
- [ ] `.topicgrid` mở rộng 3–4 cột, `.tiergrid` / `.mem` / `.ipagrid` tự co giãn theo bề rộng tablet
- [ ] Reading và Writing hỗ trợ bố cục chia 2 cột cạnh nhau trên tablet ngang (đề/bài đọc bên trái, câu hỏi/khung viết bên phải)
- [ ] `world3d.css` tối ưu cho tablet ngang: giới hạn chiều rộng `.w3d-sheet`, đặt lại vị trí `.w3d-joy` theo `px`/safe-area gần cạnh trái, đồng bộ breakpoint
- [ ] Sửa lệch `#toast` / `.sw-update` trong `body.zen` và bổ sung trạng thái `:hover` cho bàn phím/chuột/trackpad
- [ ] Kiểm thử Playwright trên cả `390×844` (mobile) và `1180×820` (tablet landscape) đạt 0 lỗi console, 0 tràn ngang

## Related
- Files: `styles.css`, `world3d.css`, `app.js`, `js/world3d.js`, `manifest.webmanifest`
- Dependencies: `BUG-15`
