# Phase 7: Thế giới Phiêu lưu 2D (MapleStory × Ghost Online × Pokémon) — SPEC

## Mục tiêu
Xây dựng thế giới phiêu lưu 2D cuộn ngang ngay trong app (100% chạy offline trên điện thoại, lưu bằng IndexedDB + Cache Storage, 0 backend, 0 đám mây, 0 API) giúp người học vừa khám phá bản đồ, nói chuyện với NPC, chiến đấu theo lượt nhanh bằng câu hỏi IELTS thật, vừa thu phục & đem theo Linh thú kiểu Pokémon.

## Chặng 1 (`v1.15.0`, nhánh `feat/rpg-world`)
1. **Engine 2D cuộn ngang `<canvas>` thuần (`js/rpg-world.js`, `js/rpg-data.js`)**:
   - 3 bản đồ liên thông bằng Cổng dịch chuyển: **Làng Khởi Nguyên** (Town Hub kiểu Henesys / Thanh Âm Quan), **Đồng Cỏ A1–A2**, và **Rừng Sương B1–B2** (bầu trời chạng vạng đom đóm kiểu Ghost Online).
   - Nền parallax nhiều lớp + bệ đất nhiều tầng + thang leo lên/xuống + công trình/cây/đèn lồng lấy từ gói 72 pixel sprites `assets/`.
   - Điều khiển cảm ứng mượt trên khung dọc **390×844** (Trái / Phải / Nhảy / Leo / Nút Hành động theo ngữ cảnh) và bàn phím máy tính (Arrow / WASD / Space / E).
   - Linh thú đồng hành chạy/bay bám theo phía sau nhân vật trên bản đồ 2D.
2. **Chiến đấu IELTS trên nền 2D & Thu phục Linh thú kiểu Pokémon**:
   - Chạm quái tuần tra hoặc bấm **⚔️ Chiến đấu** mở bảng chiến đấu ngay trên nền cảnh 2D (thanh máu, Combo x3 chí mạng, số sát thương, hiệu ứng rung).
   - Câu hỏi lấy trực tiếp từ kho từ vựng / collocation / ngữ pháp thật của người học (trộn nhận nghĩa, chọn từ, nghe phát âm, hoàn thành collocation). Sai bị phản công và tự `markWeak()` đưa từ về hàng đợi Ôn tập.
   - Nút **🔮 Ném Linh Cầu**: tỉ lệ bắt cao khi máu quái thấp (≤ 40%); bắt thành công lưu vào **Sổ Linh Thú (`meta.rpg.pets`)**, chọn đem theo đi dạo bản đồ, và Linh thú lên cấp nhờ chiến thắng thật.
3. **NPC đối thoại tiếng Anh + Nhiệm vụ làng + Rương kho báu + Cửa hàng Linh Cầu**:
   - **Trưởng làng** (giao nhiệm vụ săn quái & thu phục Linh thú — chỉ tự tăng tiến độ khi làm thật), **Thương nhân** (bán Linh Cầu 🔮 bằng vàng kiếm từ học), **Thợ rèn** (xem trang bị & giới thiệu lò rèn Chặng 2).
   - **Rương kho báu** trên các bệ cao: phải nhảy/leo thang tới và trả lời đúng câu hỏi IELTS để mở (1 lần/ngày mỗi rương).
   - Tích hợp 100% với `award()`/`earn()`/`bump()`/kỷ luật 3 phiên/ngày & khóa thưởng khi nợ bài kiểm tra trí nhớ.

## Chặng 2 (kế tiếp · `v1.16.0`)
- Mở rộng thêm **Thành Cổ B2** & **Đền Bóng Tối C1–C2** + Boss vùng.
- Lò rèn vũ khí (rèn/cường hoá vũ khí đổi sprite trên tay nhân vật 2D bằng vàng + mini-test ngữ pháp).
- Tiến hoá Linh thú theo số từ đã ôn đúng và chuỗi cốt truyện nhiều chương.
