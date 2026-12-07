# Báo cáo vp-audit · IELTS Mỗi Ngày

Ngày 07/12/2026 · app v1.3.1 (`ielts-v7`) · phạm vi: mã nguồn, giao diện, thuật toán ôn tập, hệ thống thưởng.
Cách làm: đọc toàn bộ `app.js` (1.802 dòng), `sw.js`, `styles.css`, `data/tests.json`; chạy app tại khung 390×844 và thử lại các lỗi nghi ngờ.

## Tóm tắt

| Tầng | Trạng thái | Ghi chú |
|---|---|---|
| 1 · Trạng thái ViePilot | ✅ khớp, 1 lệch nhỏ | 5 phase đều `not_started`, ROADMAP/HANDOFF/TRACKER khớp nhau. TRACKER ghi `ielts-v6`, thực tế `ielts-v7`. Chưa là kho git nên không kiểm tra được tag. |
| 2 · Tài liệu | ⚠️ 3 lệch | Cài đặt ghi "bản 1.1"; README thiếu bản 1.3; quy trình nhánh trong PLAN cần git. |
| 3 · Mã nguồn và thuật toán | ⚠️ 5 lỗi mức cao | Xem bảng dưới. |
| 4 · Framework | bỏ qua | Không phải kho ViePilot. |

Console khi chạy: 0 lỗi. Giao diện ở 390×844 hiển thị đúng, không tràn ngang.

## Lỗi đã xác nhận trên app

Bấm đúp nút **Dễ** ở một thẻ mới trong Ôn tập:
- EXP Từ vựng tăng 4 thay vì 2 (thưởng 2 lần);
- hàng đợi bị bỏ qua 1 thẻ chưa chấm;
- `log.reviews` và `newToday` chỉ tăng 1 (hai luồng ghi đè nhau).

Lần thử này chứng minh cả BUG-1 (không chặn bấm lại) và BUG-2 (mất cập nhật khi đọc-sửa-ghi).

## Danh sách vấn đề

| ID | Mức | Vấn đề | Vị trí |
|---|---|---|---|
| BUG-1 | cao | Bấm đúp nút chấm điểm: cộng thưởng 2 lần, mất thẻ; `endGame` có thể lỗi khi đổi tab giữa chừng | app.js:436, 395, 532 |
| BUG-2 | cao | `getMeta` + `setMeta` là 2 transaction; `checkQuests` chạy song song với `award/logAdd` → mất EXP, vàng, lượt ôn | app.js:28-43, 929, 1063-1069, 1181 |
| BUG-3 | cao | Khôi phục sao lưu xoá 3 kho trước, ghi sau, không kiểm tra file → file hỏng là mất toàn bộ dữ liệu | app.js:187-192 |
| BUG-4 | cao | Lật cặp hạ bậc thẻ khi lật sai vị trí; `weak` chỉ tăng; thẻ chưa học bị gắn "từ khó" | app.js:93-99, 555, 744, 795 |
| BUG-5 | cao | Thưởng cuối game không theo kết quả (đúng 0/10 vẫn +8 vàng +8 EXP, cày vô hạn); nói im lặng 30 giây vẫn tính | app.js:532-535, 580, 1629 |
| BUG-6 | thấp | SW đếm mọi thẻ chưa học (không theo `newPerDay`); SW mở IndexedDB v1 cứng, sẽ hỏng khi migrate | sw.js:23-35 |
| BUG-7 | thấp | Lệch phiên bản: "bản 1.1" trong Cài đặt, TRACKER `ielts-v6`, README thiếu 1.3 | app.js:1754 |
| ENH-1 | vừa | Mỗi thao tác gọi `getAll(cards)` 4–6 lần; `highlight` dựng regex cho từng thẻ; Kho bài dựng mọi thẻ | app.js:109, 857, 1181, 1672 |
| ENH-2 | vừa | Thang ôn cố định: không tính quá hạn, không rải ngày (thẻ dồn cùng ngày), game lấy cả thẻ chưa học | app.js:64-107 |
| ENH-3 | thấp | iOS phóng to ô dán JSON (13px); div bấm được không có role; thiếu `:focus-visible`, `prefers-reduced-motion` | styles.css:105-107 |

Mỗi mục có file yêu cầu riêng trong `.viepilot/requests/` với tiêu chí hoàn thành.

## Đã có trong lộ trình, không ghi trùng

- **Ải Band luôn ra cùng đề.** Bộ đề có đúng 6 câu từ vựng, 6 câu ngữ pháp và 1 bài đọc, 1 bài nghe cho mỗi cấp. Ải lấy 6 + 6 + 1 + 1, nên mọi lần thi lại chỉ đổi thứ tự. Phase 2 task 2.1 (mở rộng ×3) và 2.3 (không lặp câu đúng 14 ngày) đã xử lý; nên làm sớm.
- Service worker phục vụ bản cũ trước, bản mới chỉ có ở lần mở sau (task 1.3).
- Hằng số cân bằng nằm rải rác (task 1.4). BUG-5 nên làm cùng task này.
- `app.js` một file (task 1.5).

## Điểm làm tốt

- `weightedPick` dùng cách lấy mẫu có trọng số Efraimidis–Spirakis, đúng và gọn.
- Bước học 1 và 10 phút, xen thẻ mới giữa thẻ ôn, đảo chiều hỏi ở bậc lẻ: hợp với cách học ngắt quãng.
- Mọi chuỗi từ dữ liệu đều qua `esc()` trước khi chèn HTML; không thấy chỗ chèn chưa thoát.
- Đề kiểm tra dùng `seededShuffle` theo ngày, thử thách ổn định trong ngày.
- Ghi rõ "ước tính" ở mọi điểm Band, đúng ràng buộc trung thực.

## Thứ tự đề xuất

1. **BUG-3, BUG-1, BUG-2** trước: đều về mất dữ liệu hoặc sai điểm, sửa nhỏ, rủi ro thấp. BUG-2 dùng một hàm `updateMeta(id, fn)` đọc và ghi trong cùng transaction.
2. **BUG-4, BUG-5** cùng task 1.4 (hằng số cân bằng), vì đổi cách tính thưởng và trọng số.
3. Task 1.1 (kiểm thử khói) nên có thêm ca bấm đúp và ca khôi phục file hỏng.
4. **ENH-1** cùng task 1.5 (tách module): cache thẻ trong bộ nhớ nằm tự nhiên trong `db.js`.
5. **ENH-2, ENH-3, BUG-6, BUG-7** sau.

## Hướng dẫn cho vp-auto (guardrails)

- Handler async có cộng điểm phải chặn bấm lại trước `await` đầu tiên.
- Không đọc-sửa-ghi meta bằng `getMeta` rồi `setMeta`; dùng `updateMeta`.
- Thao tác xoá rồi ghi lại nhiều kho phải nằm trong một transaction.
- Thưởng phải phụ thuộc kết quả đo được, không chỉ việc bấm "Xong".
- Đổi cấu trúc IndexedDB thì sửa cả `sw.js` (đang mở phiên bản 1 cứng).

---

# Lần 2 · 07/12/2026 · so với GitHub `danghoangsqtt-sys/Ielts-moi-ngay` @78b7f22 (`ielts-v8`)

| Tầng | Trạng thái | Ghi chú |
|---|---|---|
| 1 · Trạng thái | ⚠️ | Thư mục máy không phải bản clone git → không đẩy được, không có tag. TRACKER đã sửa thành `ielts-v8`. |
| 2 · Tài liệu | ⚠️ | Mã máy = GitHub (chỉ khác CRLF). `docs/SPEC.md`, `PLAN.md`, `character-prompts.md` trên máy CŨ hơn GitHub. Cài đặt vẫn ghi "bản 1.1". |
| 3 · Mã | ⚠️ | BUG-1 sửa ở Ôn tập; BUG-2…7, ENH-1…3 còn nguyên. Mới: BUG-8. |
| 4 · Framework | bỏ qua | |

Yêu cầu mới: BUG-8 (bank trùng, Đọc/Nghe cày EXP, endGame), ENH-4 (git + docs), ENH-5 (kho bài tự nhận trên web), ENH-6 (kết nối Claude máy tính), ENH-7 (luyện 4 kỹ năng có dữ liệu từng câu).

Thứ tự đề xuất: ENH-4 → BUG-3, BUG-2, BUG-8, BUG-5 → ENH-5 → ENH-6 → ENH-7 → phần còn lại theo ROADMAP.
