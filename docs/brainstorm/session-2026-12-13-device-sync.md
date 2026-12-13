# Brainstorm: Chuyển & đồng bộ kết quả học giữa điện thoại ↔ máy tính / máy tính bảng (thân thiện người ít rành công nghệ)

- **Ngày:** 2026-12-13
- **Phiên bản nền:** `v1.75.0` (`ielts-v126`, đã lên `main` · `1e51abb`)
- **workflow_version:** vp-brainstorm 1.1.0
- **Trạng thái:** ✅ Đã chốt D1–D4 (ràng buộc: **chỉ frontend, không backend lưu/trung chuyển dữ liệu**) — sẵn sàng `/vp-evolve`

---

## 1. Vấn đề

Người học thường học trên **điện thoại**, nhưng muốn mở tiếp trên **máy tính / máy tính bảng** (màn lớn để viết, làm Band 4–5, thi thử). Hiện tại:
- Dữ liệu học **100% lưu trong trình duyệt của từng máy** (IndexedDB) — không tài khoản, không máy chủ lưu dữ liệu học (quyết định cũ: Phase 5 huỷ).
- Cách duy nhất để chuyển là **Cài đặt → Xuất dữ liệu** (tải tệp `ielts-sao-luu-YYYY-MM-DD.json`) rồi **Nhập** trên máy kia.
- Với người ít rành công nghệ, cách này **gần như không dùng được**:
  - Không biết tệp tải về nằm ở đâu (đặc biệt iPhone: thư mục "Tệp", Safari tải xuống).
  - Không biết cách đưa tệp từ điện thoại sang máy tính (cáp, Zalo, email…).
  - Sợ bấm "Khôi phục" sẽ mất dữ liệu; không biết máy nào đang có dữ liệu mới hơn.
  - Trên iPhone, **ứng dụng đã "Thêm vào MH chính" (PWA) và Safari có kho dữ liệu riêng** → quét QR bằng Camera sẽ mở Safari, *không* phải app đang chứa dữ liệu (bẫy rất dễ gặp).

## 2. Hạ tầng sẵn có có thể tái dùng

| Thành phần | Đang dùng ở | Tái dùng cho đồng bộ |
|---|---|---|
| `exportBackup()` / `restoreBackup()` (`js/srs.js`) — kiểm tra hợp lệ, tự sao lưu trước khi khôi phục, `migrate()` | Cài đặt | Định dạng gói dữ liệu + an toàn khôi phục |
| WebRTC P2P qua PeerJS + **Phòng 4 số** + **QR** (`js/pet-pvp-net.js`) | Đấu Linh Thú PvP | Truyền **trực tiếp máy ↔ máy**, không lưu trên máy chủ |
| Vercel Functions + Upstash Redis (`api/pulse.js`) | Đếm người online | Kênh **trung chuyển tạm thời có mã hóa** khi P2P không kết nối được |
| Niêm phong anti-cheat nằm trong `meta` (`__seals__`) | Chống sửa vàng | Đi kèm gói dữ liệu → khôi phục không bị coi là gian lận |

## 3. Nguyên tắc thiết kế cho người ít rành công nghệ
1. **Không cần biết "tệp" là gì**: không tải, không tìm thư mục, không gửi tệp.
2. **Chỉ cần nhìn và gõ 6 chữ số** (như mã OTP ngân hàng) — ai cũng quen.
3. **Luôn hiển thị so sánh 2 máy** trước khi chuyển: "Điện thoại: Bậc 7 · 1.240 thẻ · 🔥 12 ngày · học lần cuối hôm nay" vs "Máy tính: Bậc 0 · 0 thẻ" → khó chọn nhầm chiều.
4. **Không bao giờ mất dữ liệu**: tự sao lưu bản cũ trên máy nhận, có nút "Hoàn tác" trong 7 ngày.
5. **Dữ liệu học không đi qua máy chủ nào**: chỉ truyền trực tiếp máy ↔ máy hoặc qua tệp người dùng tự gửi.
6. **Hướng dẫn bằng hình + chữ to**, 3 bước, có nút "Tôi cần trợ giúp" (video ngắn / ảnh minh họa).

## 4. Các hướng giải pháp

### Hướng A — "Chuyển máy bằng mã 6 số" (đề xuất làm chính)
**Luồng (máy tính là máy NHẬN):**
1. Trên **máy tính**: mở web → banner/Cài đặt → **"📲 Nhận dữ liệu từ điện thoại"** → hiện **mã 6 số to** + QR (cho Android) + đếm ngược 10 phút.
2. Trên **điện thoại** (ngay trong app đang học): **"💻 Gửi sang máy khác"** → gõ 6 số → thấy **màn so sánh 2 máy** → bấm **"Gửi"**.
3. Máy tính hiện thanh tiến trình → "✅ Đã nhận! Chào Đăng Hoàng — Bậc 7, 1.240 thẻ" → tải lại giao diện.

**Kỹ thuật:**
- Ưu tiên **WebRTC P2P** (tái dùng PeerJS phòng PvP): dữ liệu đi thẳng máy ↔ máy, chia khúc 64KB, nén gzip (`CompressionStream`).
- ~~**Dự phòng relay mã hóa qua `api/sync` (Redis)**~~ — **đã bỏ** vì hệ thống chỉ có frontend. Khi P2P không thông → gợi ý cùng Wi-Fi hoặc **Gửi qua Zalo** (Hướng B).
- Mã 6 số dùng 1 lần, giới hạn thử sai (5 lần) chống dò mã.

### Hướng B — Gửi tệp qua Zalo / Messenger / Email (dự phòng ngoại tuyến)
- Nút **"Gửi bản sao qua Zalo…"** dùng `navigator.share({ files })` → mở bảng chia sẻ của điện thoại → chọn **Zalo "Cloud của tôi"** (người Việt rất quen).
- Trên máy tính: kéo-thả tệp vào **ô "Thả tệp vào đây"** lớn trong app (không cần tìm nút Nhập).
- Dùng khi không có mạng cùng lúc hoặc chuyển sau.

### Hướng C — "Ghép đôi thiết bị" đồng bộ định kỳ (giai đoạn sau)
- Sau lần chuyển đầu, 2 máy nhớ nhau (khóa ghép đôi lưu cục bộ). Mỗi khi mở app trên máy này mà máy kia **mới học hơn**, hiện nhắc nhẹ: "Điện thoại có tiến độ mới (hôm nay 13:20). Đồng bộ ngay?" → 1 chạm.
- Cần **gộp thông minh** thay vì ghi đè: thẻ SRS lấy bản ôn mới hơn; nhật ký học cộng theo ngày (lấy max); vàng/kim cương/vật phẩm theo **sổ giao dịch** để không nhân đôi.
- Phức tạp hơn và đụng chạm kinh tế game → để Phase sau, sau khi A ổn định.

### Hướng D — Tài khoản đám mây (Google) — **không đề xuất**
- Trái nguyên tắc "100% local, không tài khoản" đã chốt; tốn chi phí, rủi ro dữ liệu cá nhân. Ghi lại để tham khảo.

## 5. Điểm chạm giúp người học tự phát hiện tính năng
- **Máy mới, dữ liệu trống** (chưa có thẻ đã học, chưa điểm danh): banner trên Hôm nay — *"Bạn đã học trên điện thoại? 📲 Chuyển dữ liệu sang máy này trong 30 giây"*.
- **Cài đặt → nhóm mới "Thiết bị & Đồng bộ"** với 2 nút lớn: *Nhận dữ liệu* / *Gửi sang máy khác*.
- **Nhắc định kỳ** trên điện thoại sau 7 ngày học: *"Sao lưu tiến độ để không mất khi đổi máy"*.

## 6. Rủi ro & lưu ý kỹ thuật
- **iPhone PWA vs Safari tách kho dữ liệu** → không dựa vào quét QR mở link; luôn có đường **gõ mã trong app**.
- **Chọn nhầm chiều** (ghi đè dữ liệu tốt bằng dữ liệu trống) → màn so sánh + chặn mặc định nếu máy gửi ít tiến độ hơn hẳn máy nhận (yêu cầu xác nhận lần 2).
- **Đồng hồ chống tua giờ** (`checkClockIntegrity`) có thể báo nhầm nếu đồng hồ 2 máy lệch → khi nhận gói cần đặt lại mốc thời gian theo máy nhận.
- **Kích thước gói**: thẻ + nhật ký + linh thú thường < 2–3 MB, nén còn ~20–30% → P2P vài giây; relay chia khúc.
- **Hình nền Studio (`wallpaperBg`)** đã bị loại khỏi sao lưu → giữ nguyên.

## 7. Quyết định đã chốt (2026-12-13)

> **Ràng buộc người dùng:** hệ thống chỉ có frontend → **bỏ hoàn toàn kênh trung chuyển qua máy chủ (`api/sync` + Redis)**. Dữ liệu học chỉ đi **trực tiếp máy ↔ máy** hoặc qua tệp người dùng tự gửi.

| # | Quyết định |
|---|---|
| **D1** | **Mã 6 số / QR → truyền thẳng P2P (WebRTC)**, dự phòng **Gửi qua Zalo** + kéo-thả tệp. Không relay máy chủ. |
| **D2** | Chuyển **1 chiều**, màn **so sánh 2 máy**, tự sao lưu máy nhận, **Hoàn tác 7 ngày** |
| **D3** | **Ghép đôi thiết bị** đồng bộ định kỳ — làm ở phase sau |
| **D4** | Banner máy mới trên Hôm nay · Nhóm Cài đặt "Thiết bị & Đồng bộ" · Trang hướng dẫn 3 bước có hình · **Quét mã QR từ điện thoại** |

### Ghi chú kỹ thuật "thuần frontend"
- **P2P WebRTC qua PeerJS** đã dùng sẵn ở Đấu Linh Thú: máy chủ công cộng `0.peerjs.com` chỉ làm **bắt tay (signaling)** để 2 máy tìm thấy nhau; **dữ liệu học không đi qua và không lưu** trên máy chủ nào. Không cần viết backend.
- **Giới hạn thật:** với một số mạng chặt (4G nhà mạng, Wi-Fi công ty/trường) P2P có thể không thông vì không có máy chủ TURN → app tự gợi ý: *"Nối 2 máy cùng một Wi-Fi"* rồi thử lại, hoặc chuyển sang **Gửi qua Zalo**.
- **Quét QR từ điện thoại — có làm được:**
  - Máy tính hiện **QR + mã 6 số**; điện thoại bấm **"📷 Quét mã" ngay trong app** (không dùng app Camera của máy) → tránh bẫy iPhone PWA/Safari tách kho dữ liệu.
  - Trình quét trong app: `getUserMedia` + `BarcodeDetector` (Android Chrome) / thư viện `jsQR` tải động từ `esm.sh` (iPhone Safari chưa có `BarcodeDetector`).
  - **Cần sửa CSP:** `vercel.json` đang đặt `Permissions-Policy: camera=()` (chặn camera) → đổi thành `camera=(self)`.
  - QR chỉ dùng để **ghép phòng**, dữ liệu vẫn đi qua P2P (QR không chứa nổi vài MB dữ liệu). Không quét được → gõ 6 số.

## 7b. Bảo mật — phải có TRƯỚC khi lập kế hoạch (bổ sung 2026-12-13)

> Nguyên tắc trung thực: hệ thống **chỉ frontend** nên không thể chống tuyệt đối người cố tình bẻ khóa mã nguồn trên máy của chính họ. Mục tiêu: **(1) không ai lấy trộm/ghi đè được dữ liệu của người khác**, **(2) không lộ dữ liệu khi truyền**, **(3) nâng rào cản gian lận vàng/linh thú qua đường nhập dữ liệu** lên mức người dùng phổ thông không vượt qua được.

### 7b.1 Lỗ hổng sẵn có cần vá trước (phát hiện khi khảo sát)
- **Nhập tệp sao lưu đang là "cửa sau" gian lận:** `restoreBackup()` ghi nguyên `meta` từ tệp. Người dùng có thể sửa `wallet` (vàng) trong tệp JSON rồi **xóa mục niêm phong `__seals__`** → `verifySealEntry()` coi là "chưa niêm phong" = hợp lệ → **vàng/linh thú tùy ý**.
- **Vá:** khi nhập (tệp hoặc P2P), mọi khóa được bảo vệ (`wallet`, `rank`, `spiritPets`, `petBag`, `checkin`, `inv`) **bắt buộc có niêm phong hợp lệ**; thiếu/sai → **giữ giá trị của máy nhận** (hoặc về mặc định) và báo rõ "Một số dữ liệu không hợp lệ nên không được nhập".

### 7b.2 Mô hình mối đe dọa & biện pháp cho chuyển máy P2P

| # | Mối đe dọa | Biện pháp |
|---|---|---|
| T1 | **Dò mã 6 số** để chen vào phòng, nhận trộm dữ liệu hoặc đẩy dữ liệu giả | Mã **dùng 1 lần**, hết hạn **5 phút**; phòng chỉ nhận **người kết nối đầu tiên** rồi khóa; mã QR mang thêm **bí mật 128-bit** (không đoán được); sai mã quá 5 lần → hủy phòng, tạo mã mới |
| T2 | **Nhầm/bị lừa gửi sang máy lạ** (kẻ gian đưa mã của họ để lấy dữ liệu) | **Xác nhận 2 phía**: cả 2 màn hình hiện cùng **mã xác minh 4 ký tự/biểu tượng** (suy ra từ khóa phiên) + thông tin máy kia (loại máy, trình duyệt); máy nhận phải bấm **"Chấp nhận"**; cảnh báo chữ to *"Chỉ gửi sang máy của chính bạn đang ở trước mặt — không ai được phép xin mã này"* |
| T3 | **Nghe lén khi truyền** | WebRTC đã mã hóa DTLS; thêm **mã hóa lớp ứng dụng AES-GCM** bằng khóa phiên (ECDH P-256 trao đổi trong kênh + gắn với bí mật QR/mã 6 số) → máy chủ bắt tay `0.peerjs.com` không thể đọc hay giả mạo |
| T4 | **Gói dữ liệu độc hại / sửa đổi** (XSS qua chuỗi, gói khổng lồ làm treo máy) | Kiểm tra lược đồ chặt (danh sách trắng store/khóa meta, kiểu dữ liệu, độ dài chuỗi); giới hạn **≤ 25 MB sau giải nén**, ≤ 2.000 khúc, quá **60 giây** thì hủy; **HMAC/SHA-256 toàn gói** kiểm tra toàn vẹn; mọi chuỗi hiển thị vẫn qua `esc()` |
| T5 | **Gian lận vàng/linh thú qua đường nhập** | Áp dụng vá 7b.1; niêm phong được **kiểm tra lại sau khi nhập**; ghi nhật ký `syncLog` (thời điểm, chiều, số thẻ, thay đổi vàng) để phát hiện bất thường |
| T6 | **Lộ thông tin riêng của thiết bị** | Không gửi: đăng ký Web Push, cài đặt thông báo, mã phiên/online, mốc chống tua giờ `__clock__`, hình nền `wallpaperBg`; máy nhận **tự đặt lại mốc giờ** theo đồng hồ của mình (tránh báo nhầm tua giờ) |
| T7 | **Rủi ro chuỗi cung ứng** (PeerJS, trình quét QR tải động từ `esm.sh`) | **Đóng gói cục bộ** vào `vendor/` (phiên bản cố định, kiểm tra SHA-256 khi build) → bỏ phụ thuộc CDN lúc chạy; CSP không cần mở thêm nguồn |
| T8 | **Quyền camera bị lạm dụng** | `Permissions-Policy: camera=(self)` (chỉ trang của app); chỉ bật khi bấm "📷 Quét mã", **tắt ngay** khi quét xong/đóng; không ghi hình, không lưu ảnh |
| T9 | **Tệp gửi qua Zalo bị người khác nhặt được** | Tệp xuất **mã hóa AES-GCM bằng mã PIN 6 số** hiện trên màn hình lúc xuất (PBKDF2 ≥ 200.000 vòng); không có PIN thì không mở được |
| T10 | **Bản sao lưu Hoàn tác** chiếm dung lượng / bị lấy khi dùng chung máy | Lưu cục bộ, tự xóa sau **7 ngày**; chỉ giữ **1 bản** gần nhất |

### 7b.3 Bổ sung vào ràng buộc thiết kế
- Mã hóa: **Web Crypto API** sẵn có trong trình duyệt (ECDH, AES-GCM, PBKDF2, SHA-256) — không thêm thư viện mã hóa ngoài.
- Kiểm thử bắt buộc: dò mã sai 6 lần, gói bị sửa 1 byte, gói thiếu niêm phong, gói 30 MB, chen người thứ 2 vào phòng, nhập tệp không PIN/sai PIN.

### 7b.4 Quyết định bảo mật đã chốt
| # | Quyết định |
|---|---|
| **S1** | Tệp gửi qua Zalo **bắt buộc mã hóa bằng PIN 6 số** hiển thị lúc xuất |
| **S2** | Vá lỗ hổng nhập tệp **trong Phase 26A**: thiếu/sai niêm phong → giữ vàng, linh thú, bậc của máy nhận |
| **S3** | **Đóng gói cục bộ** PeerJS + trình quét QR vào `vendor/` (áp dụng cả Đấu Linh Thú), bỏ tải từ `esm.sh` lúc chạy |

## 7c. Câu hỏi cần chốt (đã chốt ở mục 7)
- **D1 · Cách chuyển chính**
- **D2 · Khi đã có dữ liệu ở cả 2 máy**
- **D3 · Có làm "Ghép đôi đồng bộ định kỳ" không / khi nào**
- **D4 · Điểm chạm hướng dẫn người học**

## 8. Phases (ENH-030)

| Phase | Nội dung |
|---|---|
| **Phase 26A** | **Nền bảo mật trước:** vá nhập dữ liệu bắt buộc niêm phong (S2), lọc danh sách trắng + giới hạn kích thước, loại khóa riêng thiết bị, đóng gói `vendor/` PeerJS + jsQR (S3). **Sau đó:** chuyển máy P2P bằng mã 6 số + QR quét trong app (ECDH + AES-GCM, mã 1 lần 5 phút, khóa phòng, mã xác minh 2 phía), màn so sánh 2 máy, sao lưu & Hoàn tác 7 ngày, nhóm Cài đặt "Thiết bị & Đồng bộ", banner máy mới, CSP `camera=(self)` |
| **Phase 26B** | **Gửi qua Zalo** (`navigator.share`) với **tệp mã hóa PIN 6 số** (S1) + ô kéo-thả tệp trên máy tính + trang hướng dẫn 3 bước có hình, chữ to + gợi ý xử lý khi P2P không thông |
| **Phase 26C** | Ghép đôi thiết bị + gộp thông minh (SRS mới hơn, nhật ký max theo ngày, sổ giao dịch tiền tệ) |

## 9. Bước tiếp theo
`/vp-evolve` đưa Phase 26A–26C vào `ROADMAP.md` / `TRACKER.md` → `/vp-auto` triển khai Phase 26A.
