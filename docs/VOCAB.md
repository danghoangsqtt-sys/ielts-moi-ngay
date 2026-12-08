# Kho từ tự động (v1.9)

App có sẵn một kho khoảng 8.600 từ, chia theo trình độ CEFR từ A1 đến C2, kèm vài nghìn collocation. Kho đủ cho chặng từ band 0 lên 8.5. Mỗi ngày app tự đưa thẻ mới vào phần Ôn tập, người học không phải nhập tay.

## Cách hoạt động
- Mỗi lần mở app, và mỗi lần ôn xong một lượt, app đếm số thẻ chưa học. Nếu số này ít hơn "Số thẻ mới mỗi ngày" (mặc định 40), app lấy tiếp từ trong kho cho đủ.
- Từ được lấy theo thứ tự A1 → A2 → B1 → B2 → C1 → C2, bắt đầu từ trình độ chọn trong Cài đặt. Mặc định tính theo bậc lúc bắt đầu: bậc 0–1 lấy A1, 2–3 lấy A2, 4–6 lấy B1, 7–8 lấy B2, 9 lấy C1, 10 lấy C2.
- Thẻ được nhập như bài học thường, tên bài `Kho từ <CEFR> · phần N`. Từ đã có (kể cả từ trong Lộ trình chủ đề) không bị nhập lại.
- Nhập thẻ không cộng EXP hay vàng. Nhiệm vụ ngày (ôn thẻ, học từ mới) dùng chính các thẻ này.
- Kho được tải theo từng phần 250 từ, phần nào dùng tới mới tải. Phần đã tải chạy được khi không có mạng.

## Nguồn
- Danh sách từ và cấp CEFR:
  - **CEFR-J Wordlist 1.5** (A1–B2). Tono Laboratory, Tokyo University of Foreign Studies, http://www.cefr-j.org. Được dùng miễn phí, kể cả mục đích thương mại, với điều kiện ghi nguồn.
  - **Octanove Vocabulary Profile C1/C2 1.0**. Octanove Labs, giấy phép CC BY-SA 4.0.
  - Cả hai lấy từ https://github.com/openlanguageprofiles/olp-en-cefrj
- Nghĩa tiếng Việt, IPA, câu ví dụ, hình emoji, collocation: soạn mới cho app. Không chép từ điển hay sách có bản quyền.
- Phần dữ liệu C1/C2 (`data/vocab/C1-*.json`, `C2-*.json`) dựa trên danh sách CC BY-SA 4.0, nên được chia sẻ lại theo cùng giấy phép CC BY-SA 4.0.

## Sửa hoặc mở rộng
1. `node tools/vocab/prep.mjs`: đọc `tools/vocab/raw/*.csv` và chia thành các lô `tools/vocab/batches/NN-LV.txt`.
2. Soạn mỗi lô theo `tools/vocab/PROMPT.md`. Kết quả ghi vào `tools/vocab/gen/NN-LV-pK.tsv`, mỗi dòng 8 cột: từ, từ loại, IPA, nghĩa, ví dụ, nghĩa ví dụ, emoji, collocation (`cụm | nghĩa | ví dụ` hoặc để trống).
3. `node tools/vocab/build.mjs`: kiểm tra số cột, IPA, từ thiếu, rồi ghi `data/vocab/*.json` và `index.json`. Thêm `--partial` để vẫn ghi khi còn thiếu.
4. Tăng `VERSION` trong `sw.js` và `APP_VERSION` trong `app.js`.

Sửa một từ thì sửa dòng tương ứng trong `gen/*.tsv` rồi build lại. Thẻ người học đã có sẽ nhận nội dung mới vào lần nhập tiếp theo của phần đó; tiến độ ôn vẫn được giữ.
