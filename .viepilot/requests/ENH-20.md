# ENH-20 · Đổi nội dung nhiệm vụ ngày và tuần theo tiến độ

- **Status**: done · v3.33.0
- **Priority**: medium
- **Reporter**: vp-audit · 2026-12-30 · v3.32.1 · 09ea72b

## Kết quả kiểm tra

Trong app.js:269–301, màn hình Hôm nay lấy mục tiêu và ghép với nhật ký. js/today-ui.js:201–232 hiển thị tiêu đề có sẵn. Khi nhấn Làm, app.js:380 tra lại mẫu theo ID. Thẻ không giữ mã bài cụ thể.

- app.js:2009–2023,2067 lọc QUESTS theo kho thẻ. Có 0, 3 hoặc 4 thẻ ngoài ngữ pháp thì lần lượt có 8, 9 hoặc 10 mục. Nghe và Đọc luôn đủ điều kiện. Không dùng ngày, lịch sử hay kỹ năng yếu để thay bộ mục tiêu. Trọng tâm tác động gợi ý và thưởng ×1,5 (app.js:217,2089–2094).
- app.js:2037–2047,2068–2075 cộng tiến độ từ thứ Hai đến Chủ nhật. Sáu mục mặc định giữ nguyên trừ khi có kế hoạch còn hạn chứa quests (js/weekplan.js:294–324). Khi hết hạn, ứng dụng dùng lại bộ mặc định.
- app.js:2059–2066 chọn ba thử thách theo ngày, lưu vào chal. Không loại thử thách hôm trước. app.js:2095–2121 đổi kỳ ghi nhận thưởng và đọc nhật ký theo kỳ. Đổi kỳ không sinh mục tiêu mới.
- Ngữ pháp xoay chủ đề và ưu tiên câu chưa gặp (js/grammar-daily.js:27,146–147,266). Nghe và Đọc ưu tiên bài đầu tiên chưa có best (js/reading.js:27–30). Mở rồi thoát vẫn gặp bài đó. Nộp 0 điểm vẫn lưu best nhưng không tăng số bài đạt (app.js:1503–1509). Hết gói thì nút mở khu luyện tập (app.js:2139–2142).

## Cách kiểm chứng

Node 26.15.1, chạy các hàm chọn trực tiếp từ app.js với meta trong bộ nhớ, texts trống, 4 thẻ từ, không có kế hoạch. Đặt Date.now vào 12 giờ địa phương từng ngày 07/12/2026–03/01/2027. So sánh bộ theo thứ tự id, t, need và so sánh thử thách theo ID.

- 28 ngày có 1 bộ ngày, 4 tuần có 1 bộ tuần. Có 26 tổ hợp thử thách khi bỏ qua thứ tự. 16/27 cặp ngày liên tiếp trùng ít nhất một thử thách. Ngày 30/12 có c_rev, c_mock, c_tf đúng thứ tự ảnh.
- Với kế hoạch mẫu 04–10/01/2027, ngày 03 và 11 dùng mặc định, ngày 04 và 10 dùng kế hoạch.
- Đọc và Nghe đều có 30 bài. Khi thiếu best, packNext giữ bài A2 số 01. Với best bằng 0 chuyển sang 02. Khi mọi bài có best trả về null.
- Build thành công, npm run test:all đạt 30/30 bộ ngoài trình duyệt. Chưa kiểm tra dữ liệu cá nhân hoặc phiên web đang mở.

## Đề xuất nghiệm thu

- [x] Giữ ôn tập đến hạn. Luân phiên các mục còn lại theo lịch sử và kỹ năng ưu tiên. Hiện tên bài hoặc chủ đề trên thẻ, đánh dấu ôn lại khi hết bài mới.
- [x] Chốt bộ mục tiêu theo kỳ, dùng chung cho Hôm nay, Thành tích, Bước tiếp theo, nút Làm và checkQuests. Giữ tiến độ khi tải lại và tránh thưởng trùng. Không thay kế hoạch nhập đang hiệu lực.
- [x] Kiểm thử qua nửa đêm, Chủ nhật sang thứ Hai, hết kế hoạch, kho ít thẻ, hết bài và tải lại giữa kỳ. Hạn chế trùng thử thách liền ngày khi đủ lựa chọn.

[Kiểm chứng Phase 47](../phases/phase-47-quests/SUMMARY.md)
