# FEAT: Hệ thống kỷ luật học tập — 3 phiên/ngày, suy giảm EXP/chỉ số, tụt bậc và bài kiểm tra trí nhớ

## Meta
- **ID**: FEAT-1
- **Type**: Feature
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-08
- **Reporter**: User
- **Assignee**: AI

## Summary
Thêm cơ chế kỷ luật nghiêm khắc để buộc duy trì thói quen học IELTS hằng ngày:
1. Người học phải hoàn thành **3 phiên học mỗi ngày** (có nhắc học 3 lần/ngày); mỗi phiên bị thiếu sẽ trừ EXP và vàng.
2. **Bỏ 1 ngày không học và không hoàn thành nhiệm vụ nào** → bị trừ điểm và **bắt buộc làm bài kiểm tra trí nhớ** kiến thức đã học; nếu không đạt sẽ bị phạt nặng tay.
3. **Bỏ học lâu ngày** → tự động trừ dần EXP và 7 chỉ số kỹ năng (`stats`), khi chỉ số/EXP cạn sẽ **tụt bậc** (`rank.tier` / Band / dạng nhân vật).

## Details

### 1. Học 3 phiên/ngày & Nhắc học 3 lần/ngày
- Cấu hình 3 khung giờ học/nhắc trong Cài đặt (mặc định ví dụ: Sáng `08:00`, Chiều `13:00`, Tối `20:00`).
- Mỗi phiên chỉ được đánh dấu hoàn thành khi người học **thực sự làm xong hoạt động học** trong khung giờ/phiên đó (ôn thẻ, game, nghe/đọc/nói/viết/phát âm) — giữ nguyên ràng buộc SPEC mục 3: không có nút tự tick điểm danh.
- Nhắc học 3 lần/ngày:
  - Xuất tệp lịch `.ics` gồm **3 sự kiện lặp lại hằng ngày** (Sáng/Chiều/Tối) và 3 link Google Calendar (đảm bảo báo đúng giờ trên cả iPhone & Android vì PWA không có Web Push server, đúng SPEC mục 3 & 4.8).
  - Bổ sung thông báo trong app / Notification API (nếu trình duyệt cho phép) khi đến khung giờ chưa học.
- Phạt thiếu phiên: khi đối chiếu ngày hôm trước (trừ ngày mới cài app hoặc ngày có Bùa giữ chuỗi nếu được áp dụng), **mỗi phiên thiếu trong 3 phiên** trừ EXP và vàng theo mức cân bằng.

### 2. Bỏ 1 ngày (không học, không làm quest) → Trừ điểm & Bắt buộc làm bài kiểm tra trí nhớ
- Nếu phát hiện ≥ 1 ngày liền trước không có hoạt động học và `questsDone` của ngày đó rỗng:
  - Trừ điểm cơ bản (EXP, chỉ số, vàng) và tạo cờ `pendingRetentionTest` trong `meta.discipline`.
  - Khi mở app, hiện hộp/banner yêu cầu làm **Bài kiểm tra trí nhớ** (lấy từ thẻ `seen` đã học của người học + ngữ pháp/đề cấp tương ứng; fallback về bộ đề cơ bản nếu chưa đủ thẻ đã học).
  - Trong lúc chưa hoàn thành bài kiểm tra trí nhớ: hướng người học làm bài trước (có thể khóa nhận thưởng mới cho tới khi làm xong).
  - **Chấm kết quả**:
    - Đạt ngưỡng (vd ≥ 70%): gỡ cờ bắt buộc, không phạt thêm.
    - Không đạt (< 70%): **phạt nặng tay** (trừ mạnh EXP, 7 chỉ số, vàng; mọi từ trả lời sai gọi `markWeak()` đưa về ôn hôm nay; có thể tụt bậc nếu chỉ số chạm sàn).

### 3. Bỏ học lâu ngày → Suy giảm EXP, Chỉ số (7 stats) và Tụt bậc (Level Down)
- Tính số ngày vắng liên tiếp kể từ ngày hoạt động gần nhất (không tính lại các ngày đã xử lý — đảm bảo **idempotent** qua `lastPenaltyDate`).
- Càng bỏ lâu, mức trừ EXP và 7 chỉ số (`meta.rank.st[voc..pro]`) càng tăng theo số ngày vắng.
- **Tụt bậc (`demote`)**:
  - Khi đang ở `tier > 0` và chỉ số bị trừ về 0 (vượt ngưỡng chịu đựng của bậc hiện tại), hệ thống tự động hạ `meta.rank.tier` xuống `tier - 1` (có thể tụt nhiều bậc nếu bỏ quá lâu, sàn là Bậc 0).
  - Cập nhật Band và hình dạng nhân vật theo bậc mới; đặt chỉ số bậc dưới tương ứng phần trừ dư (không âm).
  - Hiển thị hộp tổng kết rõ ràng một lần khi quay lại (số ngày vắng, số phiên thiếu, lượng EXP/vàng/chỉ số bị trừ, thông báo tụt bậc nếu có).

### 4. Ràng buộc kỹ thuật & Bảo toàn dữ liệu
- Giữ PWA tĩnh, JS thuần (ES module), không máy chủ, lưu trong IndexedDB (`meta.discipline`) qua `updateMeta`.
- Không làm âm vàng (`>= 0`), EXP (`>= 0`), chỉ số (`>= 0`), bậc (`>= 0`).
- Người học mới ngày đầu (hoặc vừa cập nhật lên bản mới) không bị phạt hồi tố cho các ngày trước khi tính năng có hiệu lực.
- Tương tác với **Bùa giữ chuỗi (`freeze`)**: cần chốt rõ trong `/vp-evolve` xem bùa có miễn phạt ngày vắng hay không.
- Ghi tóm tắt kỷ luật/phạt vào báo cáo gửi Claude (`reportText`).
- Tăng `VERSION` trong `sw.js` và `APP_VERSION` trong `app.js`; cập nhật `docs/SPEC.md`, `docs/RANK.md`, `docs/PLAN.md`.

## Acceptance Criteria
- [ ] Cài đặt cho phép chỉnh 3 khung giờ học/nhắc mỗi ngày; tải `.ics` tạo đủ 3 lịch lặp hằng ngày và có link Google Calendar tương ứng.
- [ ] Màn `Hôm nay` hiển thị tiến độ **3 phiên học trong ngày** (0/3 → 3/3) chỉ tự đánh dấu khi người học thực sự hoàn thành hoạt động học.
- [ ] Thiếu phiên của ngày hôm trước bị trừ đúng EXP + vàng cho từng phiên thiếu (idempotent, mở app nhiều lần không trừ đúp).
- [ ] Bỏ ≥ 1 ngày không học & không xong quest nào sẽ bị trừ điểm và kích hoạt **Bài kiểm tra trí nhớ** bắt buộc lấy từ kiến thức đã học.
- [ ] Làm bài kiểm tra trí nhớ không đạt (< ngưỡng) bị trừ nặng EXP, chỉ số và vàng; các từ sai được đánh dấu yếu (`markWeak`).
- [ ] Bỏ học nhiều ngày làm tụt EXP + 7 chỉ số và **tụt bậc** (`rank.tier` giảm, đổi Band & ảnh nhân vật, không âm, không tụt dưới bậc 0), kèm hộp thông báo tổng kết rõ ràng.
- [ ] Không phạt hồi tố ngày trước khi cài đặt/nâng cấp; không có lỗi console trên khung điện thoại 390×844.

## Related
- Phase: `06-ky-luat-hoc-tap` (Phase 6 · v1.10.0)
- Files: `app.js`, `styles.css`, `sw.js`, `docs/SPEC.md`, `docs/RANK.md`, `docs/PLAN.md`
- Dependencies: `meta.rank` (v1.7.0), `applyFreeze` / `meta.log` / `QUESTS` / `startTest`

## Discussion
- Các thông số cân bằng cần chốt khi chạy `/vp-evolve`:
  1. **Định nghĩa 1 phiên học**: tính theo 3 khung giờ cố định (Sáng/Chiều/Tối) hay 3 lượt cách nhau ≥ N tiếng? Cần bao nhiêu thao tác để tính 1 phiên (vd ≥ 5 thẻ ôn hoặc 1 bài/game)?
  2. **Mức phạt cụ thể**: thiếu 1 phiên trừ bao nhiêu EXP & vàng? Bỏ 1 ngày trừ bao nhiêu? Trượt bài kiểm tra trí nhớ trừ bao nhiêu (% chỉ số / EXP / vàng)?
  3. **Ngưỡng tụt bậc**: bỏ mấy ngày thì bắt đầu trừ chỉ số và khi nào tụt 1 bậc (vd chỉ số trung bình về 0 hoặc vắng ≥ 3–5 ngày)?
  4. **Bùa giữ chuỗi (`freeze`)**: có chặn phạt vắng mặt & kiểm tra trí nhớ không, hay chỉ giữ chuỗi ngày?

## Resolution
Đã hoàn thành ở Phase 6 (`v1.10.0`, `sw.js` `ielts-v19`) trên nhánh `feat/vocab-bank`, đạt 6/6 kịch bản kiểm thử Chromium 390×844 (0 lỗi console). Đang chờ người học đồng ý trước khi đẩy lên `main`.
