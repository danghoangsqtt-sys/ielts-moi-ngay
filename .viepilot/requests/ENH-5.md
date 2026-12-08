# ENH: Luồng cập nhật bài học: kho bài trong repo, app tự nhận bài mới, kiểm tra và xem trước khi nhập

## Meta
- **ID**: ENH-5
- **Type**: Enhancement
- **Status**: wontfix
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged, lần 2)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 3

## Summary
Hiện bài học chỉ vào app bằng cách dán JSON trên từng máy. Không kiểm tra cấu trúc (thiếu `meaning` thì thẻ bị bỏ im lặng, báo "Đã nhập 0 thẻ"), không xem trước, không biết bài nào đã có, đổi điện thoại là phải dán lại.

## Đề xuất
- `data/lessons/<yyyy-mm-dd>-<slug>.json` + `data/lessons/index.json` (`[{id, title, date, hash}]`) trong repo.
- Khi mở app (có mạng) app đọc `index.json`, so với `meta.lessonsSeen`, hiện thẻ "📥 Có 2 bài mới từ Claude" → bấm để nhập (giữ nguyên tiến độ các thẻ đã có).
- `validateLesson(obj)` dùng chung cho dán tay, tệp, và kho bài: trả danh sách lỗi theo dòng ("vocab[3] thiếu meaning").
- Màn xem trước: số từ/collocation/ngữ pháp/bài đọc/nghe/câu bank, mục mới vs mục cập nhật.
- SW: `index.json` và bài học dùng mạng trước, cache sau.

## Lưu ý bản quyền
Repo/Vercel là công khai: chỉ đưa bài do Claude soạn lại theo chủ đề, không chép nguyên văn sách/đề có bản quyền. Nếu cần riêng tư: dùng repo private (Vercel vẫn triển khai được) hoặc giữ cách dán tay.

## Acceptance Criteria
- [ ] Thêm 1 tệp vào `data/lessons/` + index, đẩy lên: điện thoại mở app thấy thông báo bài mới, nhập 1 chạm
- [ ] Nhập lại bài đã sửa: nội dung cập nhật, tiến độ ôn giữ nguyên, không trùng `bank` (BUG-8)
- [ ] JSON sai: thông báo nêu đúng mục lỗi, không ghi gì vào IndexedDB
- [ ] Chạy offline vẫn mở được bài đã nhập

## Resolution (đánh giá lại 2026-12-09)
Bỏ. Từ v1.30–1.35 app đã có sẵn lộ trình, kho từ và 4 gói bài trong repo, cập nhật theo bản phát hành; dán JSON tay vẫn còn cho bài riêng.
