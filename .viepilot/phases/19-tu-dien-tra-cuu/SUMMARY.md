# Phase 19 Summary · `v1.65.0` (`ielts-v100`, `ielts-assets-v7`)

## Hoàn tất
- **Kho Từ điển Offline hợp nhất (`tools/build-dict.mjs` → `data/dict.json`)**: **16.250 mục song ngữ Anh–Việt** hợp nhất từ 37 tệp CEFR A1–C2, 25 chủ đề Deep Vocab & 113 thẻ Unit 1–4.
- **Tra cứu trực tuyến tự động không cần API key (`api/dict.js` + CORS fallback trong `js/dict.js`)**: Tra được mọi từ, cụm từ, thành ngữ tiếng Anh hoặc câu tiếng Việt bất kỳ; tự lưu đệm offline tối đa 200 từ trong `meta.dictCache`.
- **Trải nghiệm sổ tay Notion (`js/dict.js`, `styles.css`, `index.html`, `app.js`)**: Nút `🔍` (`#dictBtn`) trên thanh trên cùng + `Ctrl+K` mở từ mọi màn hình không làm mất bài đang làm + banner đầu tab Kho bài; lọc từ loại động, tô vàng từ khóa, ví dụ song ngữ tô xanh, nghe phát âm từ & câu ví dụ Neural HD, nút `🔖` lưu 1 chạm vào bài `"Từ điển đã lưu"`, lịch sử 20 từ gần nhất & form tự tạo thẻ (không cộng EXP/vàng).
- **Kiểm thử**: `tests/dict.mjs` **PASS 6/6**, `tests/smoke.mjs` **PASS 11/11** trên `390×844`.
