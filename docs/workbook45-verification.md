# Đối chiếu Workbook Complete IELTS Band 4–5

Nguồn là PDF Workbook 78 trang do người dùng cung cấp. Mã SHA-256 nằm trong `scripts/verify-workbook45.py`. Bản kiểm kê cũ thiếu trang 74 trong phần lời thoại. Unit 1 có bài đọc thứ hai “A city survey with a difference”. Unit 10 kết thúc bằng Grammar ở trang 65, không có mục Spelling riêng.

| Unit | Bài tập | Track | Lời thoại | Đáp án |
|---|---|---|---|---|
|1|6–11|02–04|66–67|75|
|2|12–17|05–07|67–68|75–76|
|3|18–23|08–09|68|76–77|
|4|24–29|10–11|68–69|77–78|
|5|30–35|12–13|70|78–79|
|6|36–41|14–15|70–71|79–80|
|7|42–47|16–17|71–72|80|
|8|48–53|18–19|72–73|80–81|
|9|54–59|20–21|73|82|
|10|60–65|22–23|74|82–83|

## Tích hợp

`app.js` tải `js/band45.js` khi vào Kho bài. Trong `renderUnitView`, tab Workbook gọi `mountWorkbook` và dùng số Unit để chọn trang. Giữ nguyên dữ liệu Student’s Book và mẫu số tiến độ trong `modsFor`. Bài làm tự lưu theo trang trong localStorage, dùng chung cho người dùng cùng hồ sơ trình duyệt. Đề bài vẫn ở dạng ảnh. Các trang chung có thể hiện cả phần của Unit kế bên.

## Phiếu trả lời

60 trang có 214 nhóm, gồm 1.204 ô chấm tự động và 101 ô tự đối chiếu. Mỗi ô chấm tự động có trọng số một điểm, kể cả ô cần nhiều ý. Điểm tính theo từng trang, không quy đổi sang band IELTS. Bài viết tự do, dự đoán, câu có nhiều cách diễn đạt và trường hợp nghi vấn ở trang 31 được tách ra để xem lại. Người học có thể mở đáp án trong khi làm bài nên chỉ dùng điểm cho tự luyện.

Trong bốn tệp dữ liệu `js/wb45-u*.js`, mỗi nhóm có tên, khóa đáp án, hướng dẫn và nhãn câu tùy chọn. Dấu `|` phân tách ô, `/` phân tách các phương án hợp lệ, `~` nối những ý bắt buộc không xét thứ tự và `?` đánh dấu ô không tính điểm. `gradeAnswer` chuẩn hóa Unicode NFC, dấu nháy đơn cong, hoa thường và khoảng trắng. Các dạng đúng ngoài danh sách vẫn có thể bị từ chối. Khi thay thứ tự ô cần giữ hoặc di chuyển dữ liệu lưu theo trang, nhóm và chỉ số ô.

`node tests/b45-workbook.mjs` kiểm tra cấu trúc và quy tắc chấm. Khi có webapp trên cổng 8080, `node tests/band45.mjs` kiểm tra giao diện. Kiểm thử bằng khóa đã nhập phát hiện lỗi tương tác và logic, không chứng minh từng đáp án đã được phiên âm chính xác.

Ảnh WebP lossless rộng 1.650 px, tổng 200.024.290 byte. Service worker v208 lưu mô-đun và tải ảnh theo nhu cầu. Bộ nhớ đệm có thể bị trình duyệt thu hồi. Tệp tĩnh đọc được qua URL khi triển khai. Chưa đưa bản này lên web công khai.

Nguồn âm thanh là `Audio Complete IELTS.zip`. Track 01 giới thiệu đúng Bands 4–5, Track 02–23 đọc số Unit và số track tương ứng với bảng trên. Đã giải mã toàn bộ bằng FFmpeg và so SHA-256 từng bản sao. Thư mục có tên Audio Workbook là bản Bands 6.5–7.5 nên được loại khỏi bộ này. MP3 trong `assets/audio/band45/workbook` tải theo yêu cầu. Track 23 đi với bài Grammar trang 65.

## Kiểm tra lại

Node 26.15.1 chạy `npm run test:all` và `npm run build:prod`. Dự án không có lệnh lint riêng. Kiểm tra ảnh bằng Python 3.12, PyMuPDF và Pillow với `python scripts/verify-workbook45.py "<đường dẫn PDF>"`. Script kiểm tra mã băm PDF, kích thước và từng pixel so với bản dựng PDF ở cùng độ rộng. Phép kiểm này không đánh giá lỗi có sẵn trong bản scan hoặc xác nhận đáp án của nhà xuất bản.
