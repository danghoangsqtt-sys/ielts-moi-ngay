# Brainstorm Session: Nâng Cấp Bố Cục & Hệ Thống Thiết Kế Toàn App (Notion Light Bento · Phase 21)

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.68.0` (`ielts-v105`)

## 1. Mục tiêu
Đồng bộ toàn bộ 5 màn hình chính (**Hôm nay · Ôn tập · Trò chơi · Luyện tập · Kho bài**) và khung điều hướng Desktop/Tablet/Mobile theo hệ thống thiết kế **Notion Light Bento** tinh tế, giàu chiều sâu nền–thẻ, không còn các dải gradient cầu vồng gắt hay thẻ kéo bè ngang 1.000px.

## 2. Quyết định đã chốt (Decisions & Rationale)
1. **Tông thẩm mỹ chủ đạo**: **Notion Light tinh tế** — nền workspace tổng `#f7f7f5` (trên màn hình rộng), thẻ nổi `#ffffff` viền mảnh `rgba(55,53,47,.09)` + đổ bóng siêu nhẹ `0 1px 3px rgba(15,18,26,.04)`, điểm nhấn pastel dịu (xanh dương / xanh lá / cam / tím nhạt), bỏ hoàn toàn các dải gradient cầu vồng chói.
2. **Màn hình Ôn tập (`review`)**: **Focus Stage căn giữa 680px** trên Desktop/Tablet (như Anki/Notion), thêm thanh tiến độ phiên ôn rõ ràng trên đầu, nâng cỡ chữ từ khóa, nút lật thẻ & chấm 4 mức cân đối.
3. **Sidebar Desktop (≥ 1240px)**: Giữ 5 tab chính phía trên và bổ sung **khối Lối tắt nhanh ở đáy Sidebar** (`⏱️ Pomodoro Lofi`, `🖼️ Hình nền từ vựng`, `⚙️ Cài đặt`) tận dụng khoảng trống 75% phía dưới Sidebar; giữ đủ nút thanh trên cùng cho Mobile/Tablet. Chuyển hộp `.sw-update` ("Có bản mới") sang góc dưới-phải trên màn hình rộng để không che tiêu đề trang.
4. **Kho bài (`library`)**: Tái thiết kế 4 banner xếp dọc thành **Bento Hub 2 hàng**:
   - Hàng 1 (2 cột lớn): **🎯 Ôn Tập Trung Band 4–5 (10 Units · thanh tiến độ)** · **🧭 Lộ trình học IELTS (thanh tiến độ)**.
   - Hàng 2 (3 cột gọn): **🗺️ 25 Chủ đề (10★)** · **📐 Ngữ pháp (38 bài)** · **🔍 Từ điển (16.250+ từ & Online)**.
5. **Trò chơi (`games`)**: Xếp **Thế giới Phiêu lưu 3D** và **Thủ Thành 3D** thành **Bento 2 cột song song** (màu bề mặt tinh tế, bộ chọn bản đồ/nguồn từ tích hợp gọn bên trong thẻ Thủ Thành 3D), nâng cấp 9 mini-game + 4 bài liên kết thành **lưới thẻ Bento 3 cột (Desktop) / 2 cột (Tablet)**.
6. **Luyện tập (`practice`)**: Phân cấp rõ 2 tầng điều hướng — Hàng 1 là **Segmented Skill Bar** (nền xám mềm, thẻ đang chọn nổi trắng), Hàng 2 là **Sub-mode tabs** tinh gọn bên dưới.

## 3. Phases
- **Phase 21 (`v1.68.0`)**:
  - Task 21.1: Global Notion Canvas + Desktop Sidebar Quick Tools + Non-overlapping `.sw-update` pill.
  - Task 21.2: Bento Hub cho Kho bài (`library`) & Bento 2-col 3D + 3-col Mini-game cho Trò chơi (`games`).
  - Task 21.3: Focus Stage 680px cho Ôn tập (`review`) & Segmented 2-tier Tabs cho Luyện tập (`practice`).
  - Task 21.4: Kiểm thử toàn bộ 4 bộ test tự động + chụp ảnh trực quan 3 thiết bị (`390×844`, `1024×768`, `1440×900`).

## 4. Project meta intake (FEAT-009)
- Đã có sẵn `.viepilot/PROJECT-META.md` → bỏ qua bước thu thập hồ sơ mới.
