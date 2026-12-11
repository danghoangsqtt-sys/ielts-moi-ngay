# Brainstorm Session: Mô phỏng 3D Khẩu hình 44 âm IPA (`v1.59.0`)

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation & Auto-Deploy
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.59.0` (`ielts-v81`)

## 1. Mục tiêu
Giúp người học nhìn thấy trực quan bằng mô hình 3D mặt cắt khoang miệng – họng – mũi cho đủ **44 âm IPA tiếng Anh**:
- Vị trí đặt **lưỡi** (đầu lưỡi, thân lưỡi, gốc lưỡi) & **răng / môi / ngạc mềm**.
- Mô phỏng **cuống họng (dây thanh quản)** rung đỏ cam + vòng sóng rung (hữu thanh) hay tĩnh không rung (vô thanh).
- Mô phỏng **luồng khí 3D** chảy ra miệng, lách qua khe răng/lưỡi (âm xát), nén rồi bật mạnh (âm bật hơi), hoặc rẽ lên khoang mũi (âm mũi `/m, n, ŋ/`).
- Chuyển động trượt liên tục từ vị trí 1 → vị trí 2 cho **8 nguyên âm đôi**.

## 2. Kiến trúc
- `js/ipa-data.js`: Bảng thông số giải phẫu 3D + hướng dẫn tiếng Việt (Lưỡi & Răng · Cuống họng · Luồng khí) cho đủ 44 âm IPA.
- `js/ipa3d.js`: Sân khấu Three.js nhẹ (dùng sẵn `vendor/three`), hỗ trợ xoay 3D bằng chạm/kéo, nút `🔊 Nghe`, `🐢 Chậm 0.5x`, đổi góc nhìn `Mặt cắt / 3/4`, dọn sạch WebGL khi chuyển tab.
- `app.js` (`viewIPA`): Đặt tab **`👄 Khẩu hình 3D (44 âm)`** mặc định đầu tiên, cạnh tab **`🎯 Trắc nghiệm IPA`**. Tablet ngang hiển thị 2 cột (3D bên trái · Bảng 44 âm bên phải).
