# Đặc tả Hệ thống Từ vựng Chuyên sâu — IELTS Mỗi Ngày (`v1.46+`)

> Tài liệu chuẩn hóa cho lộ trình 4 giai đoạn (`v1.46.0 → v1.49.0`). Kế thừa mô hình sư phạm của ForumFlashStudy (hồ sơ từ đa chiều, gợi nhớ chủ động che từ `•••`, vòng lặp 4 chế độ 10★, nghe viết & phát âm 3 mức) trên nền **100% dữ liệu tự biên soạn mới sạch bản quyền** của **Lê Bá Đăng Hoàng · DHsystem**.

## 1. Deep Vocab Schema v2 (`SCHEMA_VERSION = 6`)
Mỗi bản ghi từ vựng (`cards`, `type: 'vocab' | 'colloc'`) hỗ trợ đầy đủ 8 chiều kiến thức (các trường mới đều tùy chọn để tương thích ngược 100% với thẻ cũ):

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `front`, `back` | `string` | Từ/cụm tiếng Anh và nghĩa tiếng Việt cốt lõi |
| `ipa`, `pos`, `posVi` | `string` | Phiên âm IPA, mã từ loại (`n, v, adj...`) và nhãn tiếng Việt chi tiết (`Ngoại động từ`, `Danh từ không đếm được`…) |
| `level`, `register` | `string` | Trình độ CEFR (`A1`–`C2`) và văn phong (`formal` / `neutral` / `informal` / `academic`) |
| `usage` | `string` | Giải thích bản chất, sắc thái nghĩa, cấu trúc giới từ/động từ đi kèm |
| `ieltsUse` | `string` | Ứng dụng cụ thể trong IELTS (Writing Task 1/2, Speaking Part 1–3, cách nâng Band) |
| `pitfall` | `string` | Cảnh báo lỗi sai hoặc cặp từ người Việt hay nhầm |
| `examples` | `Array<{en, vi}>` | 1–2 câu ngữ cảnh chuẩn IELTS (ưu tiên hiển thị, fallback từ `example`/`exampleVi`) |
| `collocs` | `Array<{phrase, vi, ex?}>` | Cụm từ cố định đi kèm trực tiếp với từ đang học |
| `synonyms`, `antonyms`, `family` | `string[]` | Từ đồng nghĩa, trái nghĩa và họ từ phục vụ Paraphrase |

## 2. Giao diện Thẻ 4 Tầng & Gợi nhớ chủ động (`v1.46.0`)
- **Mặt trước:** Huy hiệu loại từ tiếng Việt + trình độ + văn phong; từ lớn + IPA; thanh công cụ nhanh (`🔊 Nghe`, `🐢 Chậm 0.75x`, `▶ Video` YouGlish bản xứ, `⭐ Từ khó`), nút đảo chiều `Anh ↔ Việt`, nút `Gõ từ` (che từ `•••`) và chế độ `Zen`.
- **Chế độ Gợi nhớ chủ động:** Khi đảo chiều `Việt → Anh` hoặc bật `Gõ từ`, từ khóa trong `CÁCH DÙNG` và câu ví dụ được che bằng `•••` kèm ô gõ, nút `💡 Gợi ý` và `Xem đáp án`. Khóa 4 nút chấm SRS khi chưa lật thẻ.
- **Mặt sau 4 tầng:**
  1. Nghĩa chính + **🎙️ Đọc thử ngay trên thẻ** (Web Speech Recognition sẵn có trong `js/speech.js`, chấm khớp tức thì & cộng `+1 EXP Phát âm` khi đọc chuẩn, tối đa 1 lần/thẻ/ngày).
  2. **💡 Giải thích & Cách dùng** (`usage`, `ieltsUse`, `⚠️ pitfall`).
  3. **📖 Ngữ cảnh sử dụng (`01`, `02`)** tô đậm từ khóa, dịch Việt, nghe từng câu (`🔊` & `🐢`) và shadowing (`🎙️`).
  4. **🔗 Collocation · Đồng nghĩa · Trái nghĩa · Họ từ** (chạm bất kỳ từ nào để nghe phát âm).
- **Phím tắt bàn phím:** `Space` lật thẻ, `A` nghe, `S` nghe chậm, `1–4` chấm Quên/Khó/Được/Dễ, `Enter` kiểm tra gõ.

## 3. Lộ trình 4 Giai đoạn (Đã hoàn tất 100%)
1. **`v1.46.0` (Giai đoạn 1 · ✅ Xong):** Schema v6 + `js/vocab-card.js` + Thẻ 4 tầng trong Ôn tập & Kho bài + Micro phát âm trên thẻ + Gõ che từ `•••` + Đảo chiều `Anh ↔ Việt` + Phím tắt + `Zen` + Làm giàu `data/sample-lesson.json`.
2. **`v1.47.0` (Giai đoạn 2 · ✅ Xong):** Schema v7 + Giọng tiếng Anh chuẩn bản xứ **Neural HD** (`api/tts.py`, `js/speech.js`, tự lưu offline `ielts-tts-v1`) + Vòng học 4 chế độ 10★ theo bài (*Học thẻ 1★ · Bài tập 3 mức 3★ · Nghe viết Dictation giới hạn lượt nghe 3→2→1 3★ · Phát âm 3 mức 70/80/85% kèm checklist "Trước khi đọc" 3★*) + Thi vượt cấp chủ đề + Xem toàn bộ thẻ & xuất CSV/TSV (`js/lesson-loop.js`).
3. **`v1.48.0` (Giai đoạn 3 · ✅ Xong):** Script kiểm định `tools/vocab/validate-deep.mjs` + Làm giàu sâu đủ 8 chiều cho toàn bộ 15 chủ đề IELTS hiện có (`data/curriculum/*.json`, 780 mục) + tự đồng bộ `curriculumV2` cho người học cũ.
4. **`v1.49.0` (Giai đoạn 4 · ✅ Xong):** Biên soạn mới 10 chủ đề IELTS trọng tâm (`transport`, `weather`, `animals`, `fashion`, `psychology`, `globalisation`, `government`, `history`, `language`, `energy` — đủ **25 chủ đề · 1.300 mục · 0 lỗi kiểm định**) + cập nhật `index.json`, `README.md`, `CHANGELOG.md`.
