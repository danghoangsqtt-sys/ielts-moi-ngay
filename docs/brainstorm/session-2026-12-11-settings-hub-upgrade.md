# Brainstorm Session · 2026-12-11 — Nâng Cấp Toàn Diện Trang Cài Đặt: Hub Menu Gọn, Studio Hình Nền Từ Vựng (6 Bước) & Đồng Hồ Pomodoro Lofi Dọc (`v1.64.0`)

- **Date**: 2026-12-11
- **Workflow Version**: `2.19.0` (`vp-brainstorm v1.1.0`)
- **Status**: Scope Locked — Phiên tổng hợp (gộp trọn bộ [session-2026-12-11-vocab-wallpaper.md](./session-2026-12-11-vocab-wallpaper.md) + Nâng cấp Cài đặt & Pomodoro), sẵn sàng chuyển sang `/vp-evolve` / `/vp-crystallize` để lập kế hoạch triển khai chung một lần.
- **Workspace Mode**: Text-only
- **Target Version**: `v1.64.0` (`sw.js`: `ielts-v95`, `ASSET_CACHE`: `ielts-assets-v5`)

---

## 1. Bối cảnh & Phân tích 25 Ảnh Tham Khảo (2 Đợt)

Tổng hợp phân tích từ 25 ảnh chụp tham khảo (ứng dụng EngDaily) đối chiếu với kiến trúc PWA tĩnh của **IELTS Mỗi Ngày** (`app.js`, `js/db.js`, `js/srs.js`, `sw.js`, `img/splash-boy.webp`, `img/splash-shiba.webp`):

| Trụ cột | Nguồn ảnh | Tính năng đưa vào đợt nâng cấp | Ghi chú ràng buộc PWA / SPEC |
|---|---|---|---|
| **1. Tái cấu trúc Hub Cài đặt dạng Menu nhóm** | Đợt 2 (Ảnh 6) | Chuyển trang `viewMore()` dài hiện tại thành **Menu mục lục gọn theo nhóm kiểu Notion** (bấm vào từng mục mở sub-view dùng sẵn cơ chế `state.sub` + nút quay lại `#backBtn`). | Giữ giao diện sáng tối giản (light-only), không mất bất kỳ chức năng cũ nào. |
| **2. Studio Hình nền Từ vựng (6 bước + 1 chạm)** | Đợt 1 (Ảnh 1–6, 8, 12, 14, 15) | Trình tạo hình nền màn hình khóa PNG bằng **HTML5 Canvas 2D offline 100%**, font viết tay tiếng Việt SIL OFL, mặc định có **IPA**, lưu cấu hình tạo nhanh 1 chạm + nhắc đổi `07:00` mở deep-link `?tab=more&wallpaper=quick`. | Trung thực trên PWA: không tự ghi đè wallpaper ngầm; dùng Tải ảnh / Chia sẻ (`Web Share`) + 1 chạm tạo lại bộ từ mới. |
| **3. Đồng hồ Pomodoro Lofi dọc (`9:16`)** | Đợt 2 (Ảnh 10) | Màn hình tập trung toàn màn hình dọc với **nhân vật chính áo hoodie xám cài bút chì + chú Shiba ngồi học** (minh họa 9:16 hoạt ảnh nhẹ `< 400 KB` + hạt thời tiết 60fps bằng Canvas), đồng hồ vòng tròn chỉnh nhanh `-5 / +1 / +5 / +10`, nhạc nền **Web Audio API 0 KB offline** + chọn MP3 từ máy, thẻ mini góc xem Mục tiêu hoặc lật từ yếu. | Lưu thống kê phiên & phút tập trung (`meta.pomodoro`), **không cộng EXP/vàng** để tuân thủ tuyệt đối nguyên tắc không farm điểm khi treo máy (`CLAUDE.md`). |
| **4. Hồ sơ & Cài đặt học tập nâng cao** | Đợt 2 (Ảnh 7, 8, 9) | Hồ sơ ngắn (**Tên + Mục tiêu IELTS**), **Giới hạn số thẻ ôn/ngày** (`maxReviewPerDay`), **Tắt/bật bài tập kèm thẻ mới** (`newCardExercise`), **Nút chọn nhanh tốc độ đọc** (`0.7× / 0.85× / 1.0× / 1.15×`), **Công tắc Âm thanh hiệu ứng & Rung (Haptic)**. | Lưu thẳng vào `meta.settings` (có giá trị mặc định, không cần migration DB). |
| **Ngoài phạm vi / Để Phase 2** | Đợt 1 (Ảnh 9–11, 13); Đợt 2 (Ảnh 2–4) | **Phase 2**: Ảnh thẻ Widget 5 từ vẽ tay & Widget Streak (cho Photo Widget iOS/Android) + hướng dẫn 3 bước.<br>**Bỏ qua**: Đa ngôn ngữ dịch, Bảng xếp hạng online (không có tài khoản/server), Đổi quà & Bộ từ (đã có sẵn trong Cửa hàng & Kho bài). | Tránh trùng lặp chức năng và giữ đúng tính chất PWA cá nhân offline. |

---

## 2. Quyết định đã chốt (Decisions & Rationale)

| # | Quyết định | Lý do |
|---|---|---|
| 1 | **Tái cấu trúc `viewMore()` thành Hub Cài đặt 6 nhóm** (dùng `state.sub`: `more` → `more:passive`, `more:study`, `more:discipline`, `more:import`, `more:backup` + mở nhanh overlay `Pomodoro` & `Wallpaper`) | Giải quyết triệt để tình trạng trang Cài đặt quá dài, khó tìm; giúp 2 tính năng mới (Hình nền từ vựng & Pomodoro) nổi bật ngay ở màn đầu. |
| 2 | **Studio Hình nền Từ vựng 6 bước (`js/wallpaper.js`)**: Canvas 2D offline + font viết tay tiếng Việt SIL OFL (`assets/fonts/`, ~30 KB) + mặc định hiển thị `Từ + IPA + Nghĩa 1 dòng` | Đẹp chuẩn như ảnh mẫu trên mọi máy Android/iOS kể cả khi mất mạng; tối ưu cho ôn thi IELTS. |
| 3 | **Đồng hồ Pomodoro dọc 9:16 (`js/pomodoro.js`)**: Minh họa riêng nhân vật chính hoodie xám + Shiba ngồi học (Animated WebP / đa khung nhẹ `< 400 KB`) + Canvas thời tiết 60fps (`Tắt / Mưa / Tuyết / Lá rơi / Đom đóm`) | Tạo bản sắc riêng của *IELTS Mỗi Ngày*, nhẹ chuẩn PWA (thay vì GIF gốc nặng hàng chục MB), chạy mượt trên điện thoại dọc. |
| 4 | **Âm thanh Pomodoro**: Tổng hợp 100% offline bằng **Web Audio API** (0 KB: 🎹 Lofi Piano êm, 🌧️ Mưa rơi, 🔥 Lửa trại, 🌊 Tiếng ồn nâu) + nút nạp file `.mp3` cục bộ từ máy | Zero dung lượng tải thêm, không phụ thuộc mạng hay bản quyền nhạc, vẫn cho phép người học tự mở playlist MP3 yêu thích. |
| 5 | **Thẻ mini góc Pomodoro**: Hiển thị **Mục tiêu IELTS** từ Hồ sơ cá nhân, có nút chuyển sang **lướt nhanh 1 từ yếu** trong lúc nghỉ | Gắn kết hồ sơ cá nhân + kho từ yếu vào trải nghiệm tập trung, không làm phân tâm lúc đang chạy giờ học. |
| 6 | **Hồ sơ & Cài đặt học mới** (`profileName`, `studyGoal`, `maxReviewPerDay`, `newCardExercise`, `sfx`, `haptic`, nút nhanh tốc độ đọc) | Bổ sung các tinh chỉnh hữu ích nhất từ Ảnh 7–9, toàn bộ lưu an toàn trong `meta.settings` có giá trị mặc định. |
| 7 | **Tuyệt đối không cộng EXP / Vàng / Chỉ số** cho cả Hình nền từ vựng lẫn Pomodoro | Giữ trọn kỷ luật sản phẩm (`CLAUDE.md`): phần thưởng chỉ đến từ làm bài thực chất; Pomodoro chỉ lưu thống kê phiên & phút tập trung. |

---

## 3. Đặc tả Kiến trúc & Tính năng Chi tiết (Đợt Triển Khai Chung — Phase 1 · `v1.64.0`)

### Trụ cột A — Hub Trang Cài Đặt Mới (`app.js` · `viewMore`)

Khi vào tab `more` (`state.sub === null`), hiển thị giao diện **Hub Cài đặt kiểu Notion** gọn gàng:
1. **Thẻ Hồ sơ nhanh trên cùng**: Avatar nhân vật hiện tại (theo bậc) + **Tên người học** (mặc định *"Bạn học IELTS"*) + dòng **Mục tiêu học** (VD: *"Đạt IELTS 6.5 trước tháng 10/2027"*) + nút chỉnh sửa nhanh → mở `more:study`.
2. **2 Thẻ Nổi Bật (Công cụ Học Tập)**:
   - **🖼️ Hình nền từ vựng** (`NEW`) — Tóm tắt cấu hình hiện tại + 2 lối tắt ngay trên thẻ: **`⚡ Tạo nhanh 1 chạm`** & **`🎨 6 bước`**.
   - **🍅 Đồng hồ Pomodoro** (`NEW`) — Hiển thị thống kê hôm nay (VD: `Hôm nay: 2 phiên · 50 phút`) + nút **`▶ Bắt đầu tập trung`** (mở overlay toàn màn hình dọc).
3. **Danh sách Menu theo nhóm (mỗi dòng có icon, tiêu đề, mô tả ngắn trạng thái & mũi tên `›`)**:
   - **🎯 Tiện ích & Học thụ động** (`more:passive`) → Hình nền từ vựng, Công tắc nhắc đổi `07:00`, Ghim thẻ từ màn hình khóa, Web Push 6 lần/ngày.
   - **⚙️ Hồ sơ, Học tập & Giọng đọc** (`more:study`) → Tên & Mục tiêu IELTS, Số thẻ mới/ngày, Giới hạn thẻ ôn/ngày, Bài tập kèm thẻ mới, Tự mở ôn tập, Nguồn & Chất giọng Neural HD, **Nút chọn nhanh tốc độ đọc (`0.7× / 0.85× / 1.0× / 1.15×`)**, Công tắc **Âm thanh hiệu ứng** & **Rung (Haptic)**, Kho từ tự động.
   - **⏰ Kỷ luật & Nhắc học 3 phiên** (`more:discipline`) → Chế độ kỷ luật, 3 khung giờ Sáng/Chiều/Tối, xuất lịch `.ics` & Google Calendar.
   - **📥 Nhập bài học & Kế hoạch tuần** (`more:import`) → Dán JSON, chọn tệp `.json`, gõ nhanh `từ | nghĩa | ví dụ`.
   - **💾 Sao lưu, Gói hình & Giới thiệu** (`more:backup`) → Cài app PWA, Gói hình game offline, Xuất/Khôi phục/Xoá dữ liệu, Hướng dẫn 6 bước, Giới thiệu tác giả & giấy phép.

---

### Trụ cột B — Studio Hình Nền Từ Vựng 6 Bước (`js/wallpaper.js`)

*(Giữ nguyên toàn bộ đặc tả chi tiết đã chốt ở [session-2026-12-11-vocab-wallpaper.md](./session-2026-12-11-vocab-wallpaper.md)):*
- **6 bước Wizard** (nền sáng Notion, live preview khung điện thoại `9:41` + vùng an toàn đồng hồ & đèn pin/camera):
  1. `1/6 Chọn nguồn thẻ`: 🔥 Từ yếu (`weak > 0`) · ⏰ Đến hạn hôm nay · 📚 Theo bài học · ✍️ Tự chọn tay (tối đa 15 từ).
  2. `2/6 Số từ mỗi ngày`: `5` · `8` · `10` · `15` + công tắc **Hiện IPA** (mặc định Bật).
  3. `3/6 Chọn ảnh nền`: `Chọn ảnh từ máy` (cắt center-crop 9:19.5, nén `< 150 KB` lưu ở `meta.wallpaperBg`) + 6 màu nền chuẩn (Kem giấy, Trắng, Xanh lá dịu, Xanh dương, Tím nhạt, Đen nhám).
  4. `4/6 Chọn màu chữ`: Đen / Trắng (tự gợi ý tương phản).
  5. `5/6 Chọn kiểu hiển thị`: `Bình thường` · `Vẽ nguệch ngoạc` (font viết tay tiếng Việt offline + Canvas khoanh oval/gạch chân sóng/mũi tên/ngôi sao theo seed cố định) · `Tô sáng` · `Sổ ô ly` + Lớp đệm (`Bình thường` / `Nền mờ tối`).
  6. `6/6 Chọn vị trí hiển thị`: `Trên` · `Giữa` · `Dưới` → `Xác nhận` → Modal **Đã xong** (`⬇️ Tải ảnh xuống` + `📤 Chia sẻ / Đặt hình nền`).
- **Tạo nhanh 1 chạm & Nhắc `07:00`**: lưu cấu hình ở `meta.wallpaperCfg`; deep-link `./?tab=more&wallpaper=quick` sinh ngay PNG bộ từ hôm nay.

---

### Trụ cột C — Đồng Hồ Pomodoro Lofi Dọc (`js/pomodoro.js` + `js/pomo-audio.js`)

#### 1. Trải nghiệm & Bố cục Toàn Màn Hình Dọc (`9:16`)
- Mở dạng overlay toàn màn hình (`position: fixed; inset: 0; z-index: 60`), tôn trọng `viewport-fit=cover` (`env(safe-area-inset-*)`).
- **Lớp nền động dọc (`9:16`)**:
  - Ảnh minh họa riêng của *IELTS Mỗi Ngày* (tạo mới hoàn toàn không bản quyền): **Nhân vật chính cậu bé áo hoodie xám cài bút chì vàng** (`splash-boy`) đang ngồi học IELTS dưới đèn bàn ấm áp, bên cạnh là **chú chó Shiba** (`splash-shiba`) nằm ngủ/trông bên cửa sổ nhìn ra phố đêm nhẹ nhàng.
  - **Cơ chế chuyển động nhẹ `< 400 KB` (100% offline)**: Bộ khung hoạt ảnh nhẹ (Animated WebP hoặc 2–4 khung hình chuyển mượt: chớp mắt, tay ghi chép, đuôi/nhịp thở Shiba) kết hợp **Canvas Overlay 60fps** vẽ ánh đèn bàn ấm thở nhẹ, làn khói tách trà bốc lên và lớp thời tiết theo nút chọn.
- **Thanh trên cùng**:
  - **Góc trái — Trình phát nhạc nền mini**: Biểu tượng đĩa/sóng nhạc + tên kênh đang phát (`Lofi Piano`, `Mưa đêm`, `Lửa trại`, `Tiếng ồn nâu`, hoặc tên file MP3 cá nhân) + nút `▶/⏸`, `⏭ Chuyển kênh`, `🎚️ Âm lượng`, `📁 Chọn MP3`.
  - **Góc phải — Nút đóng `✕`**: Hỏi xác nhận nhẹ nếu đồng hồ đang chạy để tránh bấm nhầm mất phiên.
- **Khu vực trung tâm — Đồng hồ vòng tròn**:
  - Vòng tròn SVG progress mượt mà theo giây còn lại.
  - Công tắc chế độ bên trên số giờ: **`Pomodoro`** (Học / Nghỉ ngắn) | **`Giờ`** (xem đồng hồ thực kiểu Desk Clock).
  - Số đếm ngược lớn sắc nét: **`25:00`** (nhấn vào số để chọn nhanh preset `15 / 25 / 35 / 45 / 60 phút` hoặc chỉnh thời gian nghỉ `5 / 10 / 15 phút`).
  - Hàng nút điều chỉnh nhanh: **`-5`** · **`+1`** · **`+5`** · **`+10`** (giới hạn an toàn `1` → `120` phút).
  - Hàng nút điều khiển: **`↺ Đặt lại`** · **`▶ Bắt đầu / ⏸ Tạm dừng`** (nút chính nổi bật) · **`⏭ Sang Nghỉ / Sang Học`**.
  - Hiển thị nhỏ trạng thái phiên phía dưới (VD: `Phiên tập trung · Hôm nay: 2 phiên (50 phút)`).
- **Khu vực đáy màn hình**:
  - **Hàng nút Hiệu ứng thời tiết (5 nút tròn giống Ảnh 10)**:
    1. `🚫 Tắt`
    2. `💧 Mưa rơi` (hạt mưa rơi chéo + tùy chọn hòa tiếng mưa)
    3. `❄️ Tuyết rơi` (bông tuyết rơi chậm lượn sóng)
    4. `🍃 Lá rơi` (lá thu bay nhẹ)
    5. `✨ Đom đóm` (hạt sáng vàng trôi ấm áp)
  - **Thẻ Mini góc (collapsible/toggleable)**:
    - Chế độ 1 — **🎯 Mục tiêu học**: Hiện dòng mục tiêu từ Hồ sơ (VD: *"Band 6.5 trước 10/2027"*), chọn màu giấy note (kem / xanh lá / hồng nhạt / trắng).
    - Chế độ 2 — **📘 Lướt 1 từ yếu** (gợi ý tự mở khi sang phiên *Nghỉ ngắn*): Hiện 1 từ yếu kèm IPA & nghĩa, nút `↻ Từ khác` và `🔊 Nghe` (tự tạm nhỏ nhạc nền lúc đọc).

#### 2. Âm thanh Web Audio API Offline (`js/pomo-audio.js`)
- **0 KB asset âm thanh bắt buộc**, hoạt động 100% offline:
  - **🎹 Lofi Piano / Rhodes**: Bộ tổng hợp hợp âm 7th (Cmaj7 – Am7 – Fmaj7 – G7 / Dm9) bằng oscillator sóng sine/triangle qua low-pass filter ấm + vinyl crackle cực nhẹ.
  - **🌧️ Mưa rơi**: Pink noise qua bộ lọc bandpass thay đổi chậm tạo cảm giác tiếng mưa ngoài cửa sổ.
  - **🔥 Lửa trại**: Brown noise nền ấm + tiếng lách tách ngẫu nhiên mềm.
  - **🌊 Tiếng ồn nâu (Deep Focus)**: Brown noise lọc êm cho tập trung sâu.
  - **🔔 Chuông hết phiên**: Âm thanh 2 nốt chuông êm dịu (chỉ phát khi không tắt âm) + rung nhẹ nếu bật Haptic.
- **Hỗ trợ MP3 cá nhân**: `<input type="file" accept="audio/*">` tạo `URL.createObjectURL(file)` phát qua `<audio loop>` (không lưu file lớn vào IndexedDB để tránh đầy bộ nhớ; tự giải phóng objectURL khi đóng).
- **Kỹ thuật giữ đồng hồ chính xác & không tắt màn**:
  - Tính thời gian còn lại theo mốc `endAt = Date.now() + remainingMs` (chính xác tuyệt đối kể cả khi chuyển tab hoặc màn hình bị throttle).
  - Gọi `navigator.wakeLock?.request('screen')` khi đang chạy phiên tập trung và tự thả khi tạm dừng/thoát.

#### 3. Cấu trúc Dữ liệu (IndexedDB `meta` — Không cần migration)
- `meta['pomodoro']`:
  ```json
  {
    "workMin": 25,
    "breakMin": 5,
    "weather": "rain",
    "track": "lofi",
    "volume": 0.45,
    "noteColor": "cream",
    "sessionsTotal": 0,
    "minutesTotal": 0,
    "byDay": { "2026-12-11": { "sessions": 2, "minutes": 50 } }
  }
  ```

---

### Trụ cột D — Hồ Sơ & Cài Đặt Học Tập Nâng Cao (`meta.settings`)

Bổ sung các trường tùy chọn vào `DEFAULTS` (`js/balance.js`) — tự tương thích 100% với dữ liệu cũ:
- `profileName: ''` (Tên hiển thị trong Hồ sơ Cài đặt)
- `studyGoal: ''` (Mục tiêu IELTS, hiện ở Hồ sơ Cài đặt & Thẻ mini Pomodoro)
- `maxReviewPerDay: 0` (`0` = không giới hạn; hoặc chọn `20 / 30 / 50 / 80 / 100` — áp dụng trong `queueInfo()` của `js/srs.js` để cắt danh sách `due` mỗi lượt ôn trong ngày mà vẫn ưu tiên từ yếu & quá hạn lâu nhất)
- `newCardExercise: true` (mặc định `true` như hiện tại; khi tắt `false`, dòng `buildExercise` cho thẻ mới trong `app.js` được bỏ qua để lướt nhanh thẻ mới)
- `sfx: true` (bật/tắt âm thanh hiệu ứng `beep()` trong `js/speech.js` & chuông Pomodoro)
- `haptic: true` (bật/tắt `navigator.vibrate?.()` nhẹ khi chạm nút/trả lời)
- **Tốc độ đọc (`rate`)**: Đổi từ thanh `<input type="range">` sang nhóm **4 nút bấm nhanh** (`0.7×` · `0.85×` · `1.0×` · `1.15×`), vẫn lưu đúng vào `S.rate`.

---

### E. Danh sách Tệp Dự Kiến Tạo Mới / Cập Nhật
- **Tạo mới**:
  - `js/wallpaper.js` — Studio Hình nền Từ vựng 6 bước + Canvas 2D renderer + Tạo nhanh 1 chạm + Modal kết quả.
  - `js/pomodoro.js` — Đồng hồ Pomodoro dọc toàn màn hình + lớp Canvas hiệu ứng thời tiết + thẻ mini Mục tiêu / Từ yếu + `Wake Lock`.
  - `js/pomo-audio.js` — Bộ tổng hợp nhạc Lofi & âm thanh thiên nhiên 100% offline bằng Web Audio API + phát MP3 cá nhân.
  - `assets/fonts/patrick-hand-vi.woff2` — Font viết tay hỗ trợ đầy đủ tiếng Việt (SIL OFL, ~25–35 KB).
  - `img/pomodoro/study-loop.webp` (hoặc bộ khung nhẹ `< 400 KB`) — Minh họa dọc 9:16 nhân vật chính hoodie xám + Shiba ngồi bàn học (tạo gốc không bản quyền).
- **Cập nhật**:
  - `app.js` — Tái cấu trúc `viewMore()` thành Hub Menu 6 nhóm dùng `state.sub`, gắn lối tắt Wallpaper & Pomodoro, xử lý deep-link `?wallpaper=quick` & `?pomodoro=1`, nối `newCardExercise`.
  - `js/srs.js` — Áp dụng `maxReviewPerDay` trong `queueInfo()`.
  - `js/speech.js` & `js/utils.js` — Tôn trọng `S.sfx` (cho `beep`) và helper `haptic()` tôn trọng `S.haptic`.
  - `js/balance.js` — Thêm defaults mới, tăng `APP_VERSION` (`1.63.0` → `1.64.0`), `ASSET_CACHE` (`ielts-assets-v4` → `ielts-assets-v5`).
  - `styles.css` — CSS cho Hub Cài đặt kiểu Notion, Wizard Hình nền 6 bước, và Pomodoro dọc toàn màn hình.
  - `sw.js` — Thêm `./js/wallpaper.js`, `./js/pomodoro.js`, `./js/pomo-audio.js` vào `ASSETS`, cache ảnh Pomodoro & font vào `ASSET_CACHE`, tăng `VERSION` (`ielts-v94` → `ielts-v95`), nối thông báo `07:00` mở `?tab=more&wallpaper=quick`.
  - `js/about.js` & `docs/SPEC.md` — Ghi nguồn giấy phép SIL OFL font + cập nhật đặc tả tính năng mới.

---

## Phases

### Phase 1 — Đợt Nâng Cấp Toàn Diện Cài Đặt (`v1.64.0`) — Triển khai chung 1 kế hoạch
1. **Task 1A — Tái cấu trúc Hub Cài đặt & Hồ sơ/Tùy chọn học mới**: Menu 6 nhóm (`viewMore` + `state.sub`), Hồ sơ (`profileName`, `studyGoal`), `maxReviewPerDay`, `newCardExercise`, nút nhanh tốc độ đọc, `sfx` & `haptic`.
2. **Task 1B — Studio Hình nền Từ vựng 6 bước + Tạo nhanh 1 chạm**: Font viết tay tiếng Việt offline (`assets/fonts/`), `js/wallpaper.js` (Wizard 6 bước, Canvas 2D 4 phong cách, nén ảnh nền cá nhân, Modal tải/chia sẻ, nhắc `07:00`).
3. **Task 1C — Đồng hồ Pomodoro Lofi dọc (`9:16`)**: Minh họa dọc hoạt ảnh nhân vật chính + Shiba (`< 400 KB`), `js/pomo-audio.js` (Web Audio offline + MP3 cá nhân), `js/pomodoro.js` (vòng tròn tiến độ, `-5/+1/+5/+10`, 5 chế độ thời tiết Canvas, thẻ mini Mục tiêu / Từ yếu, `Wake Lock`, thống kê `meta.pomodoro`).
4. **Task 1D — Đồng bộ SW, Kiểm thử & Tài liệu**: Cập nhật `sw.js`, `js/balance.js`, `js/about.js`, `docs/SPEC.md`; kiểm thử offline & giao diện mobile `390×844` (không tràn chữ, không rò rỉ bộ nhớ/AudioContext).

### Phase 2 — Tiện ích Màn hình chính mở rộng (Đợt sau)
- Ảnh thẻ Widget **5 từ vẽ tay + IPA** (`2×1`) và **Widget Streak + Nhân vật** (`1×1`) dùng cho Photo Widget mặc định iOS/Android + hướng dẫn cài 3 bước (Ảnh 9–11 đợt 1).
- Thêm 2–3 cảnh nền phòng học ấm phụ cho Pomodoro (Cửa sổ mưa, Thư viện chiều) dùng chung làm ảnh nền mẫu cho Hình nền từ vựng.

---

## Open Questions
- Khi triển khai ảnh minh họa dọc 9:16 cho Pomodoro (`img/pomodoro/`): dùng **Animated WebP 2–4 khung hình** hay **ảnh nền chính WebP + lớp sprite chớp mắt/tay viết** để dung lượng tối ưu nhất dưới 400 KB (sẽ kiểm tra dung lượng thực tế ngay bước tạo tài nguyên).
- Kiểm tra trên iOS Safari: `AudioContext` cần được `resume()` đúng trong sự kiện chạm nút `▶ Bắt đầu` / `▶ Nhạc` để nhạc Lofi Web Audio phát ngay không bị chặn autoplay.

---

## Action Items
- [ ] Chạy `/vp-evolve` (hoặc `/vp-crystallize`) dựa trên phiên tổng hợp này để lập kế hoạch chi tiết thực hiện chung cả 4 gói công việc trong `v1.64.0`.
- [ ] Triển khai lần lượt qua `/vp-auto` và nghiệm thu trực quan trên khung `390×844`.
- [ ] Hỏi xác nhận người học trước khi đẩy lên `main` (Vercel auto-deploy).

---

## Project meta intake (FEAT-009)
- **Status**: Skipped (dự án đã có `.viepilot/PROJECT-META.md` hợp lệ).
