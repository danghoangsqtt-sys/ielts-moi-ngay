# Phase 19: Từ Điển & Tra Cứu Từ Vựng Thông Minh (Offline 15.000+ Mục + Tự Động Tra Mạng · `v1.65.0`)

## Goal
Xây dựng tính năng **Từ điển Anh ↔ Việt thông minh** mở tức thì từ mọi màn hình (nút `🔍` trên thanh trên cùng + phím tắt `Ctrl+K` + thẻ lối tắt đầu tab **Kho bài**), kết hợp **kho Offline hợp nhất ~15.000+ mục** (từ 8.648 từ A1–C2 + 5.660 collocations + Deep Vocab 8 chiều + thẻ cá nhân) với **tra cứu tự động trên mạng miễn phí không cần API key** (`api/dict.js` trên Vercel + fallback trực tiếp CORS khi chạy local) để tra được **mọi từ, cụm từ, thành ngữ và câu tiếng Việt bất kỳ**, tự lưu đệm offline và lưu 1 chạm vào Kho SRS.

## Nguồn
- `docs/brainstorm/session-2026-12-11-dictionary.md` (Scope Locked)
- `docs/SPEC.md` & `CLAUDE.md`

## Architecture Compatibility
- **100% PWA tĩnh + 1 endpoint serverless nhẹ tùy chọn (`api/dict.js`)**: Không yêu cầu API key, không lưu dữ liệu học của người dùng lên server; client vẫn chạy mượt khi chạy static local (fallback CORS trực tiếp `dictionaryapi.dev` + `MyMemory`) và khi offline 100%.
- **Không đổi `SCHEMA_VERSION` (`v7`)**: dùng 2 khoá `meta` mới (`dictHistory`, `dictCache`) tự có mặc định.
- **Không cộng EXP, vàng hay chỉ số** khi tra cứu hay lưu thẻ từ điển (`CLAUDE.md`).

## Scope (3 Tasks)
| Task | Tên | Độ phức tạp | Deliverables chính |
|---|---|---|---|
| **19.1** | Biên dịch kho Từ điển Offline (`data/dict.json`) & Serverless Proxy (`api/dict.js`) | M | `tools/build-dict.mjs`, `data/dict.json`, `api/dict.js` |
| **19.2** | Module Từ điển sổ tay Notion, Lọc từ loại, Tra mạng tự động & Lưu SRS 1 chạm | L | `js/dict.js`, `styles.css` |
| **19.3** | Tích hợp nút `🔍` toàn cục, Lối tắt Kho bài, Đồng bộ SW & Kiểm thử `390×844` | M | `index.html`, `app.js`, `sw.js`, `js/balance.js`, `docs/SPEC.md`, `CHANGELOG.md`, `README.md`, `tests/dict.mjs`, `tests/smoke.mjs` |

## Verification Criteria
- [ ] `data/dict.json` chứa ≥ 14.000 mục song ngữ hợp lệ, nạp nhanh và tra `< 15ms`.
- [ ] Nút `🔍` trên thanh trên cùng mở overlay Từ điển từ bất kỳ màn hình nào mà không làm mất trạng thái bài đang học; lối tắt đầu tab Kho bài hoạt động.
- [ ] Tra 2 chiều (Anh→Việt, Việt→Anh, Tự động), lọc chip từ loại (`Tất cả / Động từ / Danh từ / Tính từ / Trạng từ / Cụm từ / Thành ngữ`), tô vàng từ khóa, tô xanh cụm trong câu ví dụ, nghe từ & nghe ví dụ Neural HD, nút `🔖 Lưu 1 chạm` vào bài `"Từ điển đã lưu"` (không cộng EXP/vàng).
- [ ] Tra từ ngoài kho tự động gọi tra mạng (online) không cần API key, có form tự tạo thẻ mới trong *"Không thấy đúng từ bạn cần?"*, lưu lịch sử `meta.dictHistory`.
- [ ] `APP_VERSION = '1.65.0'`, `sw.js` `VERSION = 'ielts-v100'`, `ASSET_CACHE = 'ielts-assets-v7'`, `node tests/dict.mjs` và `node tests/smoke.mjs` đạt 100% trên `390×844` (0 lỗi console, 0 tràn ngang).
