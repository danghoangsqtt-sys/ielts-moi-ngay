# Brainstorm Session · 2026-12-11 — Từ Điển & Tra Cứu Từ Vựng Thông Minh (Offline 15.000+ Mục + Online Fallback · `v1.65.0`)

- **Date**: 2026-12-11
- **Workflow Version**: `2.19.0` (`vp-brainstorm v1.1.0`)
- **Status**: Scope Locked — Sẵn sàng chuyển sang `/vp-evolve` để lập Phase 19 (`v1.65.0`) và triển khai qua `/vp-auto`
- **Workspace Mode**: Text-only
- **Target Version**: `v1.65.0` (`sw.js`: `ielts-v100`, `ASSET_CACHE`: `ielts-assets-v7`)

---

## 1. Bối cảnh & Phân tích 4 Ảnh Tham Khảo

Từ 4 ảnh chụp màn hình Từ điển tham khảo (EngDaily):
- **Thanh tìm kiếm nổi trên cùng**: Biểu tượng ngôn ngữ + ô `"Nhập từ hoặc cụm từ để tra cứu"` + nút kính lúp `🔍`.
- **Thanh lọc từ loại & Trợ giúp**: Tiêu đề `Kết quả`, liên kết **`Không thấy đúng từ bạn cần?`**, hàng chip lọc nhanh (`động từ` · `danh từ` · `cụm từ` · `thành ngữ`).
- **Thẻ kết quả kiểu trang sổ tay**:
  - Hàng đầu: Huy hiệu **từ loại** + **IPA** + 2 nút tròn bên phải (**🎧 Nghe từ** & **🔖 Lưu từ**).
  - **Từ / Cụm từ lớn** có **tô sáng vàng** phần khớp từ khóa đang tìm (VD: gõ `love` → tô vàng `love` trong `love`, `love to eat and play`, `fall in love`, `true love`).
  - **Nghĩa chính đậm** + khung **giải thích sắc thái / cách dùng**.
  - Đường kẻ nét đứt ngăn cách phần **CÂU VÍ DỤ**: câu tiếng Anh **tô xanh lá cụm từ khóa** + nút **🎧 Nghe câu ví dụ** ngay bên cạnh + hộp **dịch tiếng Việt** có vạch xanh bên trái.

---

## 2. Quyết định đã chốt (Decisions & Rationale)

| # | Quyết định | Lý do |
|---|---|---|
| 1 | **Lối vào toàn cục + Kho bài**: Nút kính lúp **`🔍` (`#dictBtn`)** trên thanh trên cùng `.top` (mở overlay từ mọi màn hình mà không mất bài Đọc/Nghe/Viết/Ôn đang làm, hỗ trợ phím tắt `Ctrl+K`) + thẻ lối tắt nổi bật đầu tab **Kho bài** | Cho phép tra từ tức thì khi đang luyện kỹ năng mà không bị gián đoạn luồng học. |
| 2 | **Kiến trúc Hybrid Tự Động (Online + Offline không phụ thuộc kho sẵn)**: Tầng 1 **Offline tức thì (< 15ms)** từ `data/dict.json` (~15.000 mục có sẵn + thẻ cá nhân); Tầng 2 **Tự động tra trên mạng không cần API key** cho mọi từ/cụm từ/thành ngữ bất kỳ (kể cả gõ tiếng Việt → Anh) qua serverless proxy nhẹ `api/dict.js` (Free Dictionary API + Datamuse cụm từ liên quan + dịch song ngữ Anh–Việt) kèm fallback trực tiếp CORS trên client (`dictionaryapi.dev` + `MyMemory`) khi chạy static local, tự lưu đệm vào `meta.dictCache` (200 từ) | Tra được **mọi từ, cụm từ và thành ngữ trên thế giới** (không bị giới hạn trong 15.000 từ sẵn có), không cần API key, không lỗi CORS trên Vercel, vẫn chạy mượt khi rớt mạng. |
| 3 | **Thẻ kết quả phong cách Notion sáng + kiểu sổ tay gọn** | Đồng nhất hệ thiết kế light-only của *IELTS Mỗi Ngày*, giữ đầy đủ yếu tố trực quan từ 4 ảnh mẫu: từ loại + CEFR + IPA, tô vàng từ khóa, nghĩa & giải thích, ví dụ song ngữ tô xanh, nút 🎧 nghe từ & nghe câu ví dụ. |
| 4 | **Nút `🔖 Lưu 1 chạm` vào Kho SRS + Form tự thêm thẻ nhanh** | Lưu ngay từ/cụm từ vào bài `"Từ điển đã lưu"` trong IndexedDB `cards` (tự nhận diện nếu đã có trong kho để hiện `✓ Đã lưu`); bấm *"Không thấy đúng từ bạn cần?"* cho phép vừa **Tra thêm online** vừa **+ Tự tạo thẻ mới**. |
| 5 | **Lịch sử tra cứu (`meta.dictHistory`)** | Lưu tối đa 20 từ vừa tra gần nhất để xem lại nhanh bằng 1 chạm (có nút xoá lịch sử). |
| 6 | **Không cộng EXP, vàng hay chỉ số** khi tra từ hoặc bấm `🔖 Lưu` | Tuân thủ tuyệt đối nguyên tắc `CLAUDE.md`: chỉ thưởng khi hoàn thành ôn thẻ thật trong SRS. |

---

## 3. Đặc tả Kỹ thuật & Kiến trúc (Phase 19 · `v1.65.0`)

### A. Bộ chỉ mục Từ điển Offline (`tools/build-dict.mjs` → `data/dict.json`)
- Script biên dịch 1 lần bằng Node (app chạy runtime vẫn không có bước build):
  - Đọc 37 tệp `data/vocab/*.json` (**8.648 từ + 5.660 collocations**, A1–C2).
  - Làm giàu thêm `usage` (giải thích sắc thái), `ieltsUse`, `synonyms` từ `data/curriculum/*.json` (25 chủ đề) & `data/sprint-u14-vocab.json` (113 từ Unit 1–4) nếu trùng khóa từ.
  - Chuẩn hoá dạng mảng gọn `[word, pos, ipa, meaning, usage, exEn, exVi, level, kind]` (`kind`: `'word' | 'colloc' | 'idiom'`) → lưu thành `data/dict.json` (~2.0 MB nguyên bản, ~650 KB gzip; cache 1 lần vào `ASSET_CACHE` khi người dùng mở Từ điển lần đầu).
- **Thuật toán tìm kiếm tức thì (< 15ms)**:
  - Hỗ trợ 3 chế độ chiều tra (nút cờ/biểu tượng trong ô tìm kiếm): **`🌐 Tự động`** (mặc định — tự nhận dấu tiếng Việt hoặc tìm đồng thời cả Anh & Việt), **`🇬🇧 Anh → Việt`**, **`🇻🇳 Việt → Anh`**.
  - Trộn kết quả từ **thẻ cá nhân IndexedDB (`cards`)** + **`data/dict.json`** + **`meta.dictCache`** (chống trùng lặp theo `norm(front) + pos`).
  - Thứ tự ưu tiên: ① Khớp chính xác từ/cụm → ② Bắt đầu bằng từ khóa → ③ Cụm từ / Collocation / Thành ngữ chứa trọn từ khóa (word boundary) → ④ Chứa chuỗi con / Khớp nghĩa tiếng Việt.
  - Giới hạn hiển thị thông minh (tối đa 40 thẻ khớp tốt nhất + chip lọc từ loại trực tiếp).

### B. Bộ lọc từ loại & Thẻ kết quả (`js/dict.js`)
- **Hàng chip lọc từ loại**: `Tất cả`, `Động từ` (`v`), `Danh từ` (`n`), `Tính từ` (`adj`), `Trạng từ` (`adv`), `Cụm từ` (`colloc`, `phr v`), `Thành ngữ` (`idiom`) — hiển thị số kết quả từng nhóm và ẩn chip không có kết quả.
- **Bố cục Thẻ kết quả kiểu sổ tay Notion**:
  - Mép trên có 3 chấm gáy sổ tinh tế.
  - Hàng huy hiệu: Tag từ loại (màu dịu), Tag cấp CEFR (`A1`..`C2`, nếu có), Tag **IPA** (`/lʌv/`).
  - Góc phải: Nút **🎧 Nghe từ** (gọi `speak(entry.word)` giọng Neural HD) và nút **🔖 Lưu vào Kho ôn** (`✓` nếu đã tồn tại trong IndexedDB `cards`, bấm để gọi `importLesson({ lesson: 'Từ điển đã lưu', vocab/collocations: [...] })` — không cộng EXP/vàng).
  - Tiêu đề từ/cụm từ lớn: dùng `<mark class="dict-hl">` tô vàng đúng từ khóa đang tra.
  - Nghĩa chính (`• ...`) + khung giải thích sắc thái/ứng dụng IELTS (nếu có).
  - Đường kẻ nét đứt + mục **CÂU VÍ DỤ**: câu tiếng Anh có `<span class="dict-ex-hl">` tô xanh lá cụm từ khóa + nút **🎧 Nghe câu ví dụ** ngay bên phải + hộp dịch tiếng Việt có vạch xanh bên trái.

### C. Tra cứu Trên Mạng Tự Động (Không phụ thuộc kho từ sẵn · Không cần API key)
- **Tự động kích hoạt khi có mạng**:
  - Ngay khi người học dừng gõ (~380ms debounce) hoặc nhấn `Enter` / nút `🔍`:
    1. Kết quả từ **kho Offline (~15.000 mục)** & `meta.dictCache` hiện ngay tức thì (`< 15ms`).
    2. Nếu **không có kết quả khớp chính xác** (hoặc khi người học bấm **`🌐 Tra thêm trên mạng`** / **`Không thấy đúng từ bạn cần?`**), app **tự động tra trên mạng** mà không cần thao tác thừa!
  - **2 lớp nguồn miễn phí, không cần API key**:
    - **Trên Vercel (`api/dict.js` — Serverless không lưu dữ liệu người dùng, giống `api/tts.py`)**: gọi song song `api.dictionaryapi.dev` (IPA, từ loại, nhiều tầng nghĩa, ví dụ, đồng nghĩa) + `api.datamuse.com` (gợi ý cụm từ liên quan) + dịch song ngữ Anh ↔ Việt sạch sẽ, không vướng CORS.
    - **Fallback trực tiếp trên trình duyệt (khi chạy `http.server` cục bộ hoặc không có `/api/dict`)**: gọi trực tiếp `api.dictionaryapi.dev` + `api.mymemory.translated.net` (cả 2 đều hỗ trợ CORS sẵn).
  - Hỗ trợ **tra mọi từ đơn, cụm từ dài, thành ngữ và câu tiếng Việt → tiếng Anh**, gắn nhãn nhẹ `🌐 Trực tuyến` và tự lưu vào `meta.dictCache` (tối đa 200 từ gần nhất) để lần sau xem offline ngay + bấm **`🔖 Lưu 1 chạm`** vào Kho học SRS!
- **➕ Tự tạo thẻ mới vào Kho SRS**: Form gọn bên trong mục *"Không thấy đúng từ bạn cần?"* (*Từ/Cụm từ*, *Loại*, *IPA*, *Nghĩa tiếng Việt*, *Câu ví dụ*) → lưu thẳng vào bài `"Từ điển đã lưu"`.

### D. Dữ liệu IndexedDB (Không cần migration)
- `meta['dictHistory']`: mảng tối đa 20 chuỗi từ khóa tra gần nhất (`string[]`).
- `meta['dictCache']`: mảng tối đa 100 mục kết quả tra online đã lưu đệm offline.

### E. Danh sách Tệp Dự Kiến Tạo Mới / Cập Nhật
- **Tạo mới**:
  - `api/dict.js` — Serverless proxy nhẹ trên Vercel (không cần API key, không lưu dữ liệu người dùng) gom kết quả Free Dictionary + dịch Anh↔Việt + cụm từ liên quan, không vướng CORS.
  - `tools/build-dict.mjs` — Script biên dịch `data/dict.json` từ kho từ sẵn có.
  - `data/dict.json` — Kho từ điển offline hợp nhất (~15.000+ mục song ngữ).
  - `js/dict.js` — Module Từ điển toàn màn hình (tìm kiếm 2 chiều, lọc từ loại, thẻ sổ tay, nghe từ/ví dụ, lưu SRS 1 chạm, tra online fallback, tự tạo thẻ, lịch sử).
  - `tests/dict.mjs` — Kiểm thử Playwright trên `390×844` (tra Anh→Việt, Việt→Anh, lọc từ loại, tô sáng từ khóa, lưu SRS 1 chạm không cộng EXP/vàng, lịch sử tra cứu, 0 lỗi console, 0 tràn ngang).
- **Cập nhật**:
  - `index.html` — Thêm nút kính lúp `#dictBtn` cạnh `#tourBtn` & `#settingsBtn` trên thanh `.top`.
  - `app.js` — Gắn sự kiện `#dictBtn`, phím tắt `Ctrl+K`, thẻ lối tắt Từ điển đầu tab `library`, đóng sạch overlay khi chuyển tab.
  - `styles.css` — CSS phong cách Notion sáng cho overlay Từ điển, thẻ sổ tay, tô vàng/xanh từ khóa, chip lọc.
  - `sw.js` (`ielts-v100`, `ielts-assets-v7`) — Thêm `./js/dict.js` vào `ASSETS`, cache `data/dict.json` on-demand vào `ASSET_CACHE`.
  - `js/balance.js` (`APP_VERSION = '1.65.0'`, `ASSET_CACHE = 'ielts-assets-v7'`), `docs/SPEC.md`, `CHANGELOG.md`, `README.md`.

---

## Phases

### Phase 19 — Từ Điển & Tra Cứu Từ Vựng Thông Minh (`v1.65.0`)
1. **Task 19.1 — Biên dịch Kho Từ điển Offline (`tools/build-dict.mjs` → `data/dict.json`)**: Hợp nhất 14.308+ mục từ/collocation A1–C2 + làm giàu giải thích Deep Vocab & Unit 1–4, kiểm tra dung lượng & chất lượng chỉ mục.
2. **Task 19.2 — Module Từ điển & Overlay Tra cứu (`js/dict.js`, `styles.css`)**: Tìm kiếm 2 chiều tức thì, lọc từ loại động, thẻ sổ tay Notion tô vàng/xanh, nghe từ & nghe câu ví dụ Neural HD, nút `🔖 Lưu 1 chạm` vào Kho SRS, lịch sử tra cứu, tra online miễn phí + form tự thêm thẻ.
3. **Task 19.3 — Tích hợp toàn app (`index.html`, `app.js`), Đồng bộ SW & Kiểm thử `390×844` (`sw.js`, `tests/dict.mjs`, `tests/smoke.mjs`, `docs/SPEC.md`)**: Nút `🔍` thanh top, `Ctrl+K`, lối tắt tab Kho bài, nâng `v1.65.0` (`ielts-v100`), kiểm thử đạt 100%.

### Phase 20 (Mở rộng sau nếu cần)
- Chạm giữ / bấm trực tiếp vào bất kỳ từ tiếng Anh nào trong bài **Đọc** hoặc **Nghe** để mở popup tra nhanh từ đó ngay tại chỗ.

---

## Open Questions
- Kiểm thử thực tế tốc độ mở lần đầu `data/dict.json` trên mobile giả lập để đảm bảo nạp mượt (có trạng thái *"Đang nạp kho 15.000 từ…"* ngắn gọn ở lần đầu tiên).

---

## Action Items
- [ ] Chạy `/vp-evolve` để tạo Phase 19 (`v1.65.0`) và 3 task chi tiết (`19.1–19.3`).
- [ ] Triển khai trọn bộ Phase 19 qua `/vp-auto` và kiểm thử trên `390×844` (và chạy thử ngay tại `http://127.0.0.1:8080/`).
- [ ] Hỏi xác nhận người học trước khi đẩy lên `main` (Vercel auto-deploy).

---

## Project meta intake (FEAT-009)
- **Status**: Skipped (dự án đã có `.viepilot/PROJECT-META.md` hợp lệ).
