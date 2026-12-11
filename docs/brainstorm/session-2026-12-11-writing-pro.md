# Brainstorm Session: Nâng cao Paragraphing, Phân biệt Dạng đề & Tự đánh giá Chất lượng Viết (`v1.57.0`)

- **Date**: 2026-12-11
- **Status**: Scope Locked — Approved for Immediate Implementation
- **Workflow Version**: 2.19.0
- **Branch**: `feat/world3d`
- **Target Version**: `v1.57.0` (`ielts-v78`)

## 1. Mục tiêu
Giúp người học sau khi qua Tầng 1–4 cơ bản có thể:
1. Viết đoạn văn chặt chẽ hơn, kết nối câu tự nhiên bằng **Referencing** (`this trend`, `such measures`, `doing so`) thay vì lạm dụng từ nối máy móc, và dùng đúng sắc thái/ngữ pháp từ nối (`Although` vs `Despite`, `Because` vs `Due to`, `However,` vs `Whereas`).
2. Phân biệt chính xác **5 dạng Task 2** và **6 dạng Task 1** (bao gồm Process & Map) để không lệch dạng, không sót vế câu hỏi.
3. **Tự đánh giá được chất lượng bài viết của chính mình** qua công cụ phân tích 5 chỉ số 100% offline (`js/write-check.js`) gắn vào toàn bộ mục Viết.

## 2. Thành phần triển khai
- **`js/write-check.js`**: Bộ phân tích chất lượng viết thuần JS (`analyzeWriting`, `qualityReportHTML`) đo:
  - Bố cục & Paragraphing (số từ, số đoạn, phát hiện đoạn cụt <25 từ hoặc tường chữ >120 từ)
  - Đa dạng câu — GRA (độ dài câu TB 14–22 từ, tỷ lệ câu phức/ghép)
  - Kết nối tự nhiên — CC (từ nối học thuật + Referencing + cảnh báo lạm dụng từ nối máy móc)
  - Từ vựng & Văn phong học thuật — LR (tỷ lệ từ không lặp, từ lặp ≥4 lần, cảnh báo văn nói/viết tắt)
  - Đánh giá tổng quan rõ ràng (**✅ Điểm mạnh** & **⚠️ Cần sửa ngay**).
- **`data/writing/ladder.json`**: Mở rộng lên **6 Tầng** (thêm Tầng 5: Cohesion & Paragraph Surgery · Tầng 6: Phân biệt dạng IELTS & Tập làm Giám khảo).
- **Tích hợp UI**: Gắn `qualityReportHTML` vào `js/write-ladder.js`, `js/write-build.js` và `app.js` (`Task 1 / Task 2`).
