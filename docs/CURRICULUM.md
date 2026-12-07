# Lộ trình chủ đề (v1.8)

Nội dung học có sẵn trong app: 15 chủ đề IELTS hay gặp, mỗi chủ đề 4 trình độ.

## Trình độ

| CEFR | Band IELTS | Bậc trong app | Tên |
|---|---|---|---|
| A2 | 3.0–3.5 | 0–3 | Sơ cấp |
| B1 | 4.0–5.0 | 4–6 | Trung cấp |
| B2 | 5.5–6.5 | 7–8 | Trung cao cấp |
| C1 | 7.0–8.5 | 9–10 | Cao cấp |

CEFR là khung mà các kỳ thi Cambridge (KET A2, PET B1, FCE B2, CAE C1) dùng. Bảng quy đổi sang band là ước lượng để gợi ý, không phải điểm chính thức.

## Mỗi chủ đề × trình độ
- 8 từ vựng: từ, IPA, từ loại, nghĩa, câu ví dụ, nghĩa câu ví dụ, hình minh hoạ.
- 5 collocation: cụm, nghĩa, ví dụ, nghĩa ví dụ, hình minh hoạ.
- Một số trình độ có 1 bài đọc hoặc 1 bài nghe ngắn (3 câu hỏi trắc nghiệm).

Mọi câu, bài đọc, bài nghe đều soạn mới, không chép từ sách hay đề có bản quyền. Hình minh hoạ là emoji.

## Sửa hoặc thêm nội dung
1. Sửa tệp trong `tools/curriculum/src/` (mỗi chủ đề một tệp `NN-id.txt`).
2. Chạy `node tools/curriculum/build.mjs`. Công cụ kiểm tra số trường, đáp án, từ trùng, rồi ghi `data/curriculum/<id>.json` và `index.json`.
3. Tăng `VERSION` trong `sw.js` và `APP_VERSION` trong `app.js`.

Định dạng tệp nguồn:
```
# id: travel
# vi: Du lịch
# en: Travel & Tourism
# emoji: ✈️
# color: #f08a3c
@ A2
v word | /ipa/ | pos | nghĩa | example | nghĩa ví dụ | 🖼️
c phrase | nghĩa | example | nghĩa ví dụ | 🖼️
R Tiêu đề bài đọc        (L cho bài nghe)
T Nội dung bài
Q Câu hỏi | lựa chọn A ; B ; C ; D | số thứ tự đáp án (từ 0)
```

Cột hình nhận emoji hoặc đường dẫn ảnh (`./img/vocab/x.webp`). App tự hiện `<img>` khi là đường dẫn.

## Trong app
Kho bài → "Lộ trình chủ đề IELTS" → chọn trình độ → chọn chủ đề → "Thêm vào bài học của tôi". Thẻ được nhập như một bài học bình thường (tên bài `<Chủ đề> · <CEFR>`), nhập lại không mất tiến độ ôn. `index.json` được lưu sẵn để dùng offline; tệp chủ đề lưu khi mở lần đầu.
