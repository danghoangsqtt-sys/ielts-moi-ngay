# Phase 48 · Thế giới game · v3.34.0

Bản cục bộ trên codex/ielts-team, cache ielts-v217. Không đổi phụ thuộc.

## Nguyên nhân và cách sửa

- BUG-19, ENH-21. Thảo nguyên dùng ảnh chụp trạng thái đầu phiên, thông báo số dự kiến ngay cả khi thú cần chăm. Phiêu lưu lưu bộ sưu tập riêng, phần thưởng học cũng không bảo đảm EXP trực tiếp cho thú Hôm nay. pet-engine ghi theo mã thú, trả số thực nhận, trạng thái chăm sóc và cấp. Phiêu lưu và Thủ thành chốt thú tham gia và tính một lần khi đủ điều kiện. Mức cơ bản 6 + 3 mỗi câu đúng, tối đa 36 trước hệ số trận. Thưởng nhiệm vụ có thể cộng riêng.
- ENH-22, ENH-23. Ba bãi có biển Band, giới hạn cấp, dự báo đối thủ và thưởng. Đề lọc theo mức nội bộ 2–3, 4, 5. Band là gợi ý. Khi kho phù hợp rỗng có báo luyện hỗn hợp. Solo áp dụng trạng thái, hồi chiêu, hiệu ứng nguyên tố và phản hồi khi trúng đòn.
- ENH-24, ENH-25. Bản đồ có đi nhanh. Chạm đất, tưới theo hàng, giao rau mở tối đa 24 luống. Giữ dữ liệu 12 luống gốc. Cỏ mọc sau 5 phút, kho 24 bó. Một bê mỗi ngày, tối đa 3 bò. Có thể tiếp tục đổi bò và dùng rau.
- ENH-26. Điều chỉnh bố cục và vật liệu, thêm công trình, đường đi, bóng và hiệu ứng bằng mã với tài nguyên sẵn có. Chưa thay toàn bộ bộ hình. Sửa tìm vùng va chạm suối dưới cầu và tránh gắn nút vào màn hình đã chuyển đi.

## Kiểm chứng ngày 30/12/2026

- Node 26.15.1, npm run build:prod và npm run test:all đạt 34/34. Lượt npm run test:play ban đầu đạt 52/56. Đã chạy lại riêng các bộ trượt, gồm phase30, chang2-play, play3d và world39-play. Phiêu lưu 21/21, thế giới 27/27, td3d-play 5/5. Sửa kiểm thử chờ trạng thái sẵn sàng thay cho mốc ngủ cố định. Chưa chạy lại toàn bộ 25 bộ trình duyệt cùng lượt trên bản cuối.
- Chromium hồ sơ thử. Solo từ cấp 1 ở 175/180 lên cấp 2 ở 5/320, Hôm nay vẫn đúng sau tải lại. Nấm Đào Hồng cấp 5 khớp dự báo. Thử 390 × 844, 1024 × 720, chạm luống, cắt cỏ, dẫn bê, cho ăn, giao 3 rau mở 4 luống, chặn giao trùng và chuyển tab nhanh.
- Máy chủ HTTP tĩnh cục bộ thiếu API pulse và TTS. Chưa đo tốc độ khung hình hay bộ nhớ trên điện thoại thật. Chưa push hay triển khai.
