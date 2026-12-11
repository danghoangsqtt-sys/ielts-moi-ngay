# Brainstorm Session · 2026-12-11 — Studio Hình Nền Từ Vựng (6 Bước) trong Cài Đặt (`v1.64.0`)

> **Lưu ý gộp phiên**: Nội dung phiên này đã được bổ sung và gộp trọn bộ vào phiên tổng hợp [session-2026-12-11-settings-hub-upgrade.md](./session-2026-12-11-settings-hub-upgrade.md) (gồm Hub Cài Đặt 6 nhóm + Studio Hình Nền Từ Vựng 6 bước + Đồng Hồ Pomodoro Lofi dọc + Hồ sơ & Cài đặt học nâng cao) để lập kế hoạch triển khai chung một lần.

- **Date**: 2026-12-11
- **Workflow Version**: `2.19.0` (`vp-brainstorm v1.1.0`)
- **Status**: Scope Locked — Sẵn sàng chuyển sang `/vp-evolve` (hoặc `/vp-crystallize`) để triển khai Phase 1 (`v1.64.0`)
- **Workspace Mode**: Text-only (user selected skip HTML prototypes)
- **Target Version**: `v1.64.0` (`sw.js`: `ielts-v95`, `ASSET_CACHE`: `ielts-assets-v5`)

---

## 1. Bối cảnh & Phân tích 15 Ảnh Tham Khảo

Người học cung cấp 15 ảnh chụp tham khảo từ ứng dụng **EngDaily** (nhóm tính năng **Học thụ động — Passive Learning**) với mục tiêu phát triển thêm tính năng phù hợp và đưa vào mục **Cài đặt** của **IELTS Mỗi Ngày**.

### Phân loại 4 cụm tính năng từ bộ ảnh
1. **Hub "Tiện ích / Học thụ động" (Ảnh 12, 15)**:
   - Gom 3 tiện ích: **Hình nền từ vựng (`NEW`)**, **Widget streak**, **Từ vựng màn hình chính (5 từ/giờ vẽ tay)**.
2. **Wizard 6 bước "Hình nền từ vựng" (Ảnh 1–6, 8, 14)**:
   - `1/6 Chọn bộ thẻ` → `2/6 Số từ mỗi ngày (Tự chọn / 5 / 10 / 15)` → `3/6 Chọn ảnh nền (từ máy / màu nền)` → `4/6 Chọn màu chữ (Đen / Trắng)` → `5/6 Chọn kiểu hiển thị (Bình thường / Vẽ nguệch ngoạc / Tô sáng / ... + lớp nền Bình thường / Nền đen)` → `6/6 Chọn vị trí hiển thị (Trên / Giữa / Dưới)`.
   - Khung điện thoại xem trước trực tiếp (đồng hồ `9:41`, né cụm giờ phía trên và 2 nút đèn pin/camera phía dưới) → Popup **Đã xong** kèm nút **Tải ảnh xuống** và tuỳ chọn lịch đổi `07:00`.
3. **Hướng dẫn cài Widget màn hình chính 3 bước (Ảnh 9, 10, 11)**:
   - Minh họa kéo thả Native Widget (Streak & 5 từ vẽ tay).
4. **Ngữ cảnh khác (Ảnh 7, 13)**:
   - Trang chủ EngDaily (Ảnh 7) và Chọn ngôn ngữ dịch (Ảnh 13 — ngoài phạm vi vì *IELTS Mỗi Ngày* phục vụ người học tiếng Việt).

### Đối chiếu với ràng buộc PWA của IELTS Mỗi Ngày
- **Làm được 100% offline**: Render PNG sắc nét độ phân giải điện thoại trực tiếp bằng **HTML5 Canvas 2D**, lấy từ trực tiếp từ IndexedDB (`cards`).
- **Giới hạn OS cần trung thực (`docs/SPEC.md`)**: PWA không thể tự ghi đè Lockscreen Wallpaper ngầm (`WallpaperManager`) và không có Native Home Widget. Giải pháp thay thế: lưu sẵn cấu hình để bấm **1 chạm tạo ảnh hôm nay** + tận dụng Web Push/thông báo `07:00` mở deep-link tạo nhanh; phần ảnh Widget 5 từ/Streak tách sang Phase 2 (dùng qua Photo Widget mặc định của iOS/Android).

---

## 2. Quyết định đã chốt (Decisions & Rationale)

| # | Quyết định | Lý do |
|---|---|---|
| 1 | **Phase 1 tập trung trọn bộ Studio Hình nền Từ vựng 6 bước + Tạo nhanh 1 chạm**; tách Ảnh thẻ Widget 5 từ & Streak sang **Phase 2**; bỏ đa ngôn ngữ (Ảnh 13) | Giữ phạm vi tinh gọn, ra giá trị lớn nhất ngay lập tức, phù hợp định hướng PWA tiếng Việt 1 người dùng. |
| 2 | **Vị trí trong Cài đặt (`viewMore`)**: đặt thành khối **🎯 Học thụ động · Hình nền & Màn hình khóa** (ghép liền mạch với Nhắc học & Ghim thẻ từ Lockscreen sẵn có) | Gom toàn bộ trải nghiệm học thụ động về 1 nơi trực quan, không phân tán. |
| 3 | **Phong cách Notion sáng của app** cho toàn bộ Wizard 6 bước, giữ đủ các phong cách ảnh vẽ tay (`Bình thường`, `Vẽ nguệch ngoạc`, `Tô sáng`, `Sổ ô ly`) | Đồng nhất 100% với ngôn ngữ thiết kế light-only của *IELTS Mỗi Ngày*, đồng thời giữ trọn nét thẩm mỹ thủ công hấp dẫn của ảnh xuất ra. |
| 4 | **Kèm sẵn 1 font viết tay tiếng Việt nhẹ offline** trong `assets/fonts/` (~30 KB `.woff2`, giấy phép SIL OFL, vd `Patrick Hand` hoặc `Mali`) | Trình duyệt mobile không có font viết tay hỗ trợ đủ dấu tiếng Việt; đóng gói cục bộ giúp kiểu **Vẽ nguệch ngoạc** đẹp đồng đều trên Android & iOS kể cả khi ngoại tuyến. |
| 5 | **Thông tin mỗi mục từ**: `Từ tiếng Anh` + `IPA` (tuỳ chọn bật/tắt, mặc định **Bật**) + `Nghĩa tiếng Việt` gọn 1 dòng | Tối ưu cho mục tiêu học IELTS (nhớ cả mặt chữ, phiên âm lẫn nghĩa) mà không làm rối bố cục 2 cột. |
| 6 | **Xử lý đổi ảnh hằng ngày `07:00` trung thực trên PWA**: lưu `meta.wallpaperCfg` + nút **⚡ Tạo nhanh bộ từ hôm nay (1 chạm)** + công tắc **Nhắc đổi hình nền 07:00** mở deep-link `./?tab=more&wallpaper=quick` | Trung thực với giới hạn trình duyệt, giảm thao tác hằng ngày xuống đúng 2 chạm (Mở thông báo → Tải/Chia sẻ ảnh). |
| 7 | **Không cộng EXP, vàng hay chỉ số** khi tạo/tải hình nền | Tuân thủ tuyệt đối nguyên tắc trong `CLAUDE.md`: chỉ thưởng khi hoàn thành hoạt động học thật. |

---

## 3. Đặc tả Kỹ thuật & Kiến trúc (Phase 1 · `v1.64.0`)

### A. Giao diện trong Cài đặt (`app.js` · `viewMore`)
- Ghép khối **🎯 Học thụ động · Hình nền & Màn hình khóa** gần/cùng mục Nhắc học:
  - Card **🖼️ Hình nền từ vựng** (huy hiệu `NEW`):
    - Khi chưa thiết lập: mô tả ngắn *"Ôn từ yếu & từ đến hạn ngay trên màn hình khóa mỗi ngày"* + nút **`🎨 Thiết lập hình nền (6 bước)`**.
    - Khi đã thiết lập (`meta.wallpaperCfg` tồn tại): hiển thị tóm tắt nhanh (VD: `Từ yếu · 10 từ · Vẽ nguệch ngoạc · Có IPA`) + 2 nút:
      - **`⚡ Tạo nhanh ảnh hôm nay`** (1 chạm sinh ngay PNG với bộ từ mới nhất → mở Modal `Đã xong`).
      - **`🎨 Tuỳ chỉnh (6 bước)`** (mở lại Wizard với cấu hình đang lưu).
  - Công tắc **⏰ Nhắc đổi hình nền lúc 07:00** (gắn vào `meta.wallpaperCfg.remind07`, phối hợp cùng hệ thống thông báo/Web Push sẵn có).
  - Giữ ngay bên dưới các nút **📌 Ghim thẻ từ màn hình khóa** & **🚀 Web Push** hiện có để tạo thành 1 trung tâm Học thụ động hoàn chỉnh.

### B. Luồng Wizard 6 Bước (`js/wallpaper.js`)
Mở dạng overlay toàn màn hình (`position: fixed; inset: 0`), nền sáng Notion, thanh trên gồm tiêu đề bước (`1/6` → `6/6`), công tắc nhanh nhắc `07:00` và nút đóng `✕`; phần giữa là thanh chọn tuỳ chọn + **khung điện thoại xem trước trực tiếp (Canvas Live Preview)** có ngày/thứ thực tế, đồng hồ `9:41` và 2 nút giả lập đèn pin/camera ở đáy; thanh dưới là `[Quay lại]` | `[Tiếp theo / Xác nhận]`.

1. **Bước `1/6 · Chọn nguồn thẻ`**:
   - 🔥 **Từ yếu / hay sai** (`weak > 0`, tự bổ sung từ đến hạn nếu ít hơn số từ yêu cầu)
   - ⏰ **Đến hạn & mới hôm nay** (theo hàng đợi `queueInfo()`)
   - 📚 **Theo bài học / chủ đề** (dropdown danh sách `lesson` từ `cards`)
   - ✍️ **Tự chọn tay** (ô tìm kiếm + danh sách tick từng từ, tối đa 15 từ)
   - *Empty state*: nếu người học chưa có đủ thẻ trong nguồn chọn → hiển thị gợi ý chuyển nguồn hoặc fallback từ kho hiện có, không crash.
2. **Bước `2/6 · Số từ mỗi ngày`**:
   - Chips: `5` · `8` · `10` (mặc định) · `15` (nếu Bước 1 chọn `Tự chọn tay` thì hiển thị số từ đã tick).
   - Công tắc bật/tắt **Hiện phiên âm IPA** (mặc định: **Bật**).
3. **Bước `3/6 · Chọn ảnh nền`**:
   - Nút **`🖼️ Chọn ảnh từ máy`** (`<input type="file" accept="image/*">`, tự động center-crop tỷ lệ dọc & nén JPEG/WebP ≤ 1080px lưu vào `meta.wallpaperBg`).
   - 6 bảng màu nền đặt sẵn: Kem giấy `#FCFBF5` (mặc định), Trắng `#FFFFFF`, Xanh lá dịu `#EEF5E6`, Xanh dương `#EAF2FB`, Tím nhạt `#F2EEFA`, Đen nhám `#191B1F`.
4. **Bước `4/6 · Chọn màu chữ`**:
   - 2 lựa chọn chính: **Chữ đen (`#1F2328`)** và **Chữ trắng (`#FFFFFF`)**.
   - Tự động gợi ý chuyển sang chữ trắng khi chọn nền Đen nhám (người học vẫn đổi tay được).
5. **Bước `5/6 · Chọn kiểu hiển thị`**:
   - **Kiểu nét (4 chế độ)**:
     - `Bình thường`: chữ gọn gàng kiểu Notion (system sans), khoảng cách thoáng.
     - `Vẽ nguệch ngoạc` *(mặc định)*: font viết tay tiếng Việt + họa tiết vẽ tay bằng Canvas Path (khoanh bầu dục không hoàn hảo, gạch chân lượn sóng, mũi tên nhỏ, ngôi sao — chọn ngẫu nhiên có seed theo `card.id` nên không nhấp nháy khi đổi bước).
     - `Tô sáng`: dải bút highlight pastel sau mỗi từ tiếng Anh.
     - `Sổ ô ly`: nền lưới vuông mờ kiểu vở ghi chép + nhấn nhẹ đầu mục.
   - **Lớp đệm chữ (2 chế độ)**:
     - `Bình thường` (chữ trực tiếp lên nền)
     - `Nền mờ / Nền tối` (khung bo góc bán trong suốt phía sau khối từ để chữ luôn rõ trên ảnh chụp nhiều chi tiết).
6. **Bước `6/6 · Chọn vị trí hiển thị`**:
   - Chips: `Trên` · `Giữa` (mặc định) · `Dưới` — tính toán theo **vùng an toàn màn hình khóa** (chừa ít nhất ~26% trên cùng cho đồng hồ Lockscreen và ~12% dưới cùng cho 2 nút đèn pin/camera).
   - Bấm **`Xác nhận`** → lưu `meta.wallpaperCfg`, render PNG độ phân giải cao → hiện **Modal Đã xong**:
     - Xem nhanh ảnh vừa xuất + ghi chú trung thực (*"Mở ảnh vừa tải → Đặt làm Màn hình khóa. Lần sau chỉ cần bấm Tạo nhanh 1 chạm để đổi bộ từ mới."*).
     - Nút **`⬇️ Tải ảnh xuống`** (`ielts-wallpaper-YYYY-MM-DD.png`).
     - Nút **`📤 Chia sẻ / Đặt hình nền`** (ẩn nếu trình duyệt không hỗ trợ `navigator.canShare({ files })`).

### C. Cấu trúc Dữ liệu (IndexedDB `meta` — Không cần migration)
- `meta['wallpaperCfg']`:
  ```json
  {
    "source": "weak",
    "lesson": "",
    "customIds": [],
    "count": 10,
    "showIpa": true,
    "bgType": "preset",
    "bgPreset": "cream",
    "textColor": "dark",
    "style": "doodle",
    "backdrop": "none",
    "position": "center",
    "remind07": false,
    "updatedAt": 0
  }
  ```
- `meta['wallpaperBg']`: Chuỗi DataURL ảnh nền cá nhân đã nén (tách riêng khỏi `settings`; loại trừ hoặc giữ gọn `< 150 KB` khi `exportBackup()`).

### D. Canvas 2D & Xử lý Edge Cases
- **Độ phân giải xuất ảnh**: Tính từ thiết bị (`Math.max(1080, Math.round(screen.width * dpr))` × tỷ lệ màn hình, chặn trần `1440×3200` để không tràn RAM mobile).
- **Nạp font offline**: Dùng `FontFace` API nạp `./assets/fonts/<font>.woff2` trước khi vẽ Canvas; nếu lỗi mạng/cache vẫn fallback mượt về font hệ thống.
- **Chống tràn chữ (2 cột)**:
  - Cụm từ/collocation dài tự co cỡ chữ hoặc xuống tối đa 2 dòng.
  - Nghĩa tiếng Việt dài lấy phần nghĩa chính trước dấu `;` / `,` và cắt gọn kèm `…` nếu vượt chiều rộng cột.
  - Bố cục 2 cột so le nhẹ giống Ảnh 5 khi chọn `Vẽ nguệch ngoạc` (với 5 từ có thể xếp 1 cột lớn hoặc 2 cột cân đối).
- **Deep-link nhắc `07:00`**:
  - Khi mở `./?tab=more&wallpaper=quick` → `app.js` điều hướng sang `more` và gọi ngay chế độ tạo nhanh 1 chạm của `js/wallpaper.js`.
  - Trong `sw.js`: khi nhận thông báo buổi sáng (~07:00) và `wallpaperCfg.remind07 === true`, bổ sung thông điệp hoặc hành động mở thẳng tạo nhanh hình nền hôm nay.

### E. Danh sách Tệp dự kiến Thay đổi / Tạo mới
- **Tạo mới**: `js/wallpaper.js` (Canvas renderer, bộ chọn thẻ, Wizard 6 bước, Quick-generate & Modal kết quả).
- **Tạo mới**: `assets/fonts/<handwriting-vi>.woff2` (font viết tay tiếng Việt SIL OFL ~25–35 KB).
- **Sửa**: `app.js` (tích hợp khối Học thụ động vào `viewMore`, xử lý `?wallpaper=quick`).
- **Sửa**: `styles.css` (CSS cho card trong Cài đặt, Wizard 6 bước, chips, khung điện thoại preview, modal Đã xong).
- **Sửa**: `sw.js` (thêm `./js/wallpaper.js` vào `ASSETS`, tăng `VERSION` → `ielts-v95`, tăng `ASSET_CACHE` → `ielts-assets-v5`, xử lý nhắc `07:00`).
- **Sửa**: `js/balance.js` (`APP_VERSION` → `'1.64.0'`, `ASSET_CACHE` → `'ielts-assets-v5'`).
- **Sửa**: `js/about.js` (ghi nguồn giấy phép SIL OFL cho font viết tay).
- **Sửa**: `docs/SPEC.md` (cập nhật mục tính năng mới).

---

## Phases

### Phase 1 — Studio Hình nền Từ vựng 6 bước trong Cài đặt (`v1.64.0`)
- Khối **🎯 Học thụ động · Hình nền & Màn hình khóa** trong trang Cài đặt (`app.js`).
- Module `js/wallpaper.js` hoàn chỉnh: Wizard 6 bước, live preview khung điện thoại, 4 kiểu hiển thị (`Bình thường`, `Vẽ nguệch ngoạc`, `Tô sáng`, `Sổ ô ly`), lớp đệm chữ, 3 vị trí (`Trên`/`Giữa`/`Dưới`), tuỳ chọn hiện IPA, chọn ảnh nền từ máy (nén & lưu cục bộ).
- Font viết tay hỗ trợ đầy đủ tiếng Việt chạy 100% offline (`assets/fonts/`).
- Nút **⚡ Tạo nhanh ảnh hôm nay (1 chạm)** + Modal **Đã xong** (Tải PNG / Chia sẻ) + công tắc nhắc `07:00` qua deep-link `?tab=more&wallpaper=quick`.
- Cập nhật `sw.js`, `js/balance.js`, `js/about.js`, `docs/SPEC.md` và kiểm thử trên khung `390×844` (kể cả offline).

### Phase 2 — Ảnh thẻ Widget màn hình chính (Mở rộng sau)
- Xuất ảnh thẻ **5 từ vẽ tay + IPA** (tỷ lệ `2×1`) và **Widget Streak + Nhân vật/Linh vật** (tỷ lệ `1×1`) để gắn vào **Widget Ảnh mặc định** của iOS (Photos Widget) / Android (Gallery Widget).
- Màn hình **Hướng dẫn 3 bước cài Widget** minh họa wireframe trực quan (tham khảo Ảnh 9–11).

---

## Open Questions
- Chọn cụ thể font viết tay SIL OFL tiếng Việt ở bước triển khai: **`Patrick Hand`** (gọn, nét bút bi gần giống Ảnh 5 nhất, ~26 KB subset Vietnamese+Latin) hay **`Mali`** (tròn, dễ thương hơn) — khuyến nghị ưu tiên `Patrick Hand`.
- Kiểm thử thực tế nút `navigator.share({ files })` trên Chrome Android và Safari iOS để đảm bảo fallback về tải trực tiếp (`<a download>`) trơn tru nếu thiết bị không cho share file.

---

## Action Items
- [ ] Chạy `/vp-evolve` (hoặc `/vp-crystallize`) từ phiên brainstorm này để lập kế hoạch triển khai Phase 1 (`v1.64.0`).
- [ ] Triển khai Phase 1 qua `/vp-auto` và kiểm thử kỹ trên khung `390×844` (offline + các bộ từ dài/ngắn + ảnh chụp thật).
- [ ] Chỉ đẩy lên `main` (auto-deploy Vercel) sau khi hỏi xác nhận người học (`CLAUDE.md`).

---

## Project meta intake (FEAT-009)
- **Status**: Skipped (dự án đã có `.viepilot/PROJECT-META.md` hợp lệ).
