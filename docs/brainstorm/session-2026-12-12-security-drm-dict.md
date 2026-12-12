# Brainstorm Session — Bảo Mật Nhiều Lớp, Chống Chụp/Sao Chép Web, Chống Hack/Gian Lận & Từ Điển Không Che UI (Khóa Khi PvP)

- **Ngày:** 2026-12-12
- **Phiên bản nền:** `v1.72.1` (`ielts-v116`)
- **Chủ sở hữu bản quyền:** Lê Bá Đăng Hoàng · DHsystem (`DHSYS-LBDH-2026-IMND-7F3A9C`)

---

## 1. Thực tế kỹ thuật trung thực (Để quyết định đúng, không hứa ảo)

Vì **IELTS Mỗi Ngày** chạy dạng **Web App / PWA trên trình duyệt** (Chrome, Safari iOS, Android, Edge):
- **Giới hạn bất khả kháng của mọi trình duyệt web:** Không một trang web nào (kể cả Netflix hay ngân hàng trên trình duyệt thường) có thể khóa cứng phím chụp màn hình hệ điều hành (nút Nguồn + Âm lượng trên iPhone/Android, hoặc phần mềm quay màn hình ngoài OS). Chỉ ứng dụng native đóng gói riêng (Android `FLAG_SECURE` / iOS DRM) mới làm được điều đó ở tầng hệ điều hành.
- **Giải pháp thực tế tốt nhất trên Web:** Kết hợp **6 lớp phòng thủ thực chiến** dưới đây giúp ngăn chặn **~95%+** người dùng phổ thông, công cụ clone web, bot cào dữ liệu, học sinh sửa vàng trong DevTools và tạo bằng chứng pháp lý bản quyền rõ ràng!

---

## 2. Kiến trúc 4 Trụ Cột Đề Xuất

### Trụ cột A — Chống Chụp Ảnh Màn Hình, Chống Capture & Chống Sao Chép Nội Dung (`js/guard-ui.js`)
1. **Chặn thao tác sao chép & phím tắt máy tính:**
   - Chặn `PrintScreen` (xóa clipboard ngay + nháy màn che), `Ctrl+P` (in trang → CSS `@media print { body { display: none !important; } }`), `Ctrl+S` (lưu HTML), `Ctrl+U` (xem mã nguồn), `F12` / `Ctrl+Shift+I/J/C` (DevTools).
   - Chặn chuột phải (`contextmenu`), kéo ảnh (`dragstart`), chọn chữ (`user-select: none`) trên toàn bộ nội dung bài học/game — **nhưng giữ nguyên quyền gõ & sao chép** tại các ô hợp lệ (`input`, `textarea`, nút "Sao chép báo cáo cho Claude", nút "Sao chép STK Donate").
2. **Màn che Bảo Mật tức thì (Privacy Curtain):**
   - Khi trình duyệt mất tiêu điểm đột ngột (`window.blur` / `visibilitychange` — ví dụ mở Snipping Tool trên Windows, kéo thanh công cụ quay màn hình trên điện thoại), lập tức làm mờ giao diện (`blur(18px)`) + phủ thẻ *"🛡️ Nội dung được bảo vệ bản quyền — DHsystem"*; tự mở lại ngay khi chạm quay lại trang học.
   - *(Có thể chọn mức độ: chỉ bật khi đang làm bài thi/xem nội dung nhạy cảm, hoặc bật toàn trang).*
3. **Thủy vân Bản quyền Động (Dynamic Forensic Watermark):**
   - Phủ lớp watermark chéo siêu mờ (`opacity: 0.035`, `pointer-events: none`, không mỏi mắt) ghi `© DHsystem · IELTS Mỗi Ngày · [Tên người học]` — nếu ai cố chụp bằng điện thoại khác hoặc quay màn hình, dấu bản quyền vẫn gắn chặt trên ảnh/video.

### Trụ cột B — Bọc Frontend Chống Clone Web, Chống Robot Cào & Bảo Vệ Bản Quyền Thương Mại
1. **Chống Robot / Bot cào & Clone web (`robots.txt` + `middleware.js` trên Vercel Edge):**
   - `robots.txt` chặn toàn bộ crawler/scraper/AI bot (`HTTrack`, `WebCopier`, `Scrapy`, `GPTBot`, `CCBot`, `Bytespider`, `ClaudeBot`, `AhrefsBot`, `SemrushBot`...).
   - `middleware.js` (Vercel Edge) chặn trực tiếp User-Agent của công cụ tải toàn trang (`HTTrack`, `wget`, `curl`, `python-requests`, `Go-http-client`) và chặn hotlink file dữ liệu `/data/*.json` từ domain lạ (kiểm tra `Referer` / `Sec-Fetch-Site`).
2. **Bọc & Làm rối mã nguồn Frontend + Khóa Tên Miền (Domain Lock):**
   - Pipeline build bảo vệ (`tools/build-protected.mjs` với `esbuild` + obfuscation) khi phát hành lên Vercel: nén gọn, mã hóa chuỗi, làm rối luồng điều khiển JS, **không xuất `.map` sourcemap**.
   - **Domain Lock:** Kiểm tra `location.hostname` lúc khởi động — chỉ chạy bình thường trên tên miền chính chủ của bạn (`*.vercel.app` chính chủ / domain riêng + `127.0.0.1`/`localhost` khi dev). Ai tải mã về up lên trang khác sẽ bị khóa màn hình & hiện thông báo vi phạm bản quyền `© Lê Bá Đăng Hoàng · DHsystem`.
3. **Hồ sơ Bản quyền Thương mại:**
   - Thêm tệp `LICENSE-PROPRIETARY.txt` ghi rõ bản quyền thương mại độc quyền của **Lê Bá Đăng Hoàng · DHsystem** và mã định danh `DHSYS-LBDH-2026-IMND-7F3A9C`.

### Trụ cột C — Chống Hack Dữ Liệu Người Dùng & Chống Gian Lận (`js/anti-cheat.js`)
1. **Niêm phong toàn vẹn IndexedDB (SHA-256 Integrity Seal):**
   - Các dữ liệu nhạy cảm (`wallet`, `rank`, `spiritPets`, `petBag`, `checkin`, `inv`) được gắn chữ ký SHA-256 bí mật cùng bản sao lưu hợp lệ gần nhất (`_verifiedSnap`).
   - Nếu người dùng mở DevTools tự sửa Vàng thành `999999` hoặc sửa Linh Thú lên `Lv.100`, hệ thống phát hiện sai chữ ký → **tự động khôi phục về bản hợp lệ gần nhất** và hiện cảnh báo chống gian lận!
2. **Chống tua đồng hồ máy (Anti-Clock-Tampering):**
   - Ghi nhận mốc thời gian tối đa đã thấy (`lastRealTs`): nếu đồng hồ bị chỉnh lùi/tới bất thường để ăn gian Điểm danh 7 ngày hoặc bỏ qua hồi chiêu, tự động chặn nhận thưởng.
3. **Chống gian lận tốc độ trong Game & PvP:**
   - Cảnh báo nếu phát hiện tốc độ bấm bất thường lặp lại (`< 250ms` liên tục).

### Trụ cột D — Từ Điển Nổi Không Che UI Khi Học & KHÓA TỪ ĐIỂN Khi Đấu Linh Thú PvP
1. **Chế độ Từ điển Mini không che nội dung (`js/dict.js` + `styles.css`):**
   - Khi đang ôn thẻ, làm bài luyện tập hoặc chơi game (không phải PvP), bấm `🔍 Từ điển` (hoặc `Ctrl+K`) sẽ mở **bảng tra cứu nổi gọn nhẹ (Floating Drawer / Bottom Sheet cao ~42% màn hình trên mobile hoặc góc phải `360px` trên PC, KHÔNG có màn đen che kín phía sau!)**.
   - Người học vẫn **nhìn thấy rõ câu hỏi / thẻ từ / màn hình game** song song với khung Từ điển, tra xong bấm `✕` hoặc tiếp tục thao tác học mượt mà không bị ngắt mạch!
2. **Khóa cứng Từ điển trong Đấu Trường Linh Thú PvP (`window.__PVP_LOCK_DICT__`):**
   - Ngay khi bước vào trận đấu Linh Thú (cả **Đấu Máy AI** lẫn **Đấu 2 Người**):
     - Tự động đóng ngay khung Từ điển nếu đang mở.
     - Vô hiệu hóa nút `🔍 Từ điển` trên thanh tiêu đề (đổi trạng thái khóa `🔒`) và chặn phím tắt `Ctrl+K`.
     - Nếu người chơi bấm vào, hiện thông báo: *"🔒 Không được tra từ điển khi đang Chiến Đấu Linh Thú!"*.
   - Tự động mở khóa lại ngay khi kết thúc hoặc rời khỏi Đấu Trường!

---

## Phases

### Phase 24A — Bảo vệ Nội dung, Chống Gian lận & Từ điển Không che (Khóa khi PvP) (`v1.73.0`)
1. `js/guard-ui.js`: Chống chuột phải/chọn chữ/PrintScreen/Ctrl+P/Ctrl+S/DevTools + Privacy Curtain + Watermark bản quyền siêu mờ.
2. `js/anti-cheat.js`: Niêm phong SHA-256 cho `wallet / rank / spiritPets / petBag / checkin` + chống chỉnh đồng hồ.
3. `robots.txt`, `LICENSE-PROPRIETARY.txt`, `middleware.js` (Vercel Edge chặn bot clone/scraper & hotlink `/data/*.json`) + Domain Lock.
4. Nâng cấp `js/dict.js` sang giao diện **Floating Drawer không che bài học/game** + **Khóa cứng Từ điển trong suốt trận PvP** (`js/pet-pvp-ui.js`).

### Phase 24B — Đóng gói Obfuscate Frontend tự động khi deploy (`v1.74.0`)
- Thêm `tools/build-protected.mjs` (làm rối JS + xóa comment/sourcemap khi Vercel build lên production mà vẫn giữ mã nguồn gốc sạch sẽ trên repo để dễ bảo trì).

---

## Quyết định đã chốt (Locked Decisions)
- **D1 — Chống chụp màn hình:** Bật **Privacy Curtain** (tự động che mờ khi mất focus / mở công cụ chụp màn hình) + **Watermark bản quyền siêu mờ** toàn trang + chặn phím tắt/chuột phải/in trang.
- **D2 — Xử lý gian lận IndexedDB (Anti-Cheat):** Phát hiện sai chữ ký SHA-256 → **tự động khôi phục về bản chụp hợp lệ gần nhất** + cảnh báo (an toàn, không oan).
- **D3 — Lộ trình 2 Phase:** Triển khai **Phase 24A (`v1.73.0`)** trước (Chống copy/capture + Anti-cheat + Chặn bot/Domain Lock + Từ điển nổi không che & khóa khi PvP), sau đó **Phase 24B (`v1.74.0`)** (Obfuscate build).
- **D4 — Khóa Tên Miền (Domain Lock):** Cho phép chạy trên các tên miền `*.vercel.app` chính chủ của dự án (`ielts-moi-ngay*.vercel.app`) + `localhost` / `127.0.0.1`; tự động khóa nếu bị clone lên domain lạ khác.
