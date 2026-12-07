# IELTS Mỗi Ngày - System Rules

## Table of Contents
1. [Architecture Rules](#architecture_rules)
2. [Coding Rules](#coding_rules)
3. [Comment Standards](#comment_standards)
4. [Versioning](#versioning)
5. [Git Conventions](#git_conventions)
6. [Changelog Standards](#changelog_standards)
7. [Quality Gates](#quality_gates)
8. [Forbidden Patterns](#do_not)

---

<architecture_rules>
## Architecture Rules

### Layer Structure (đích sau Phase 1, task 1.5)
```
/
├── index.html, styles.css, manifest.webmanifest, sw.js, vercel.json
├── app.js            # boot, router (go/render), toast, modal
├── js/
│   ├── db.js         # IndexedDB: db, tx, đọc/ghi meta
│   ├── migrate.js    # migrate() + schemaVersion
│   ├── balance.js    # hằng số cân bằng (DIFF, giá, ngưỡng ải, thang SRS)
│   ├── srs.js        # lịch ôn, markWeak, weightedPick
│   ├── speech.js     # TTS, nhận giọng, ghi âm
│   ├── games.js      # game + bài tập liên kết
│   ├── economy.js    # EXP, vàng, vật phẩm, nhiệm vụ, thành tích
│   ├── tests.js      # kiểm tra đầu vào, ải Band, thi thử
│   └── views/*.js    # mỗi màn hình một file
├── data/             # sample-lesson.json, tests.json
├── icons/
└── tests/            # smoke.mjs (chỉ chạy trên máy phát triển)
```
Đường dẫn `js/` là đề xuất; task 1.5 chốt cấu trúc cuối và cập nhật mục này.

### Dependency Rules
- `views/*` → logic (`srs`, `games`, `economy`, `tests`) → `db` (không ngược lại).
- `balance.js` không import gì.
- Không vòng phụ thuộc. Logic không chạm DOM trừ hàm dựng HTML có hậu tố `HTML`.

### Service Boundaries
Một ứng dụng phía trình duyệt. Mọi trao đổi với Claude là văn bản/JSON do người học chuyển tay.
</architecture_rules>

<coding_rules>
## Coding Rules

### General
- JavaScript thuần, ES module gốc. Không framework, không bước build, không CDN.
- Tên rõ nghĩa, hàm ngắn, một việc.
- Chữ hiển thị tiếng Việt; thuật ngữ IELTS giữ tiếng Anh.
- Giao diện Notion sáng, icon nét mảnh, khung 390×844. Không chế độ tối.

### Dữ liệu
- Đổi cấu trúc `meta`/`cards`/`texts` → thêm bước vào `migrate()`, tăng `schemaVersion`. Không xoá dữ liệu cũ.
- Khoá JSON nhập mới luôn tuỳ chọn, tương thích ngược.

### Phần thưởng
- EXP, chỉ số, vàng, kim cương chỉ cộng khi việc đã hoàn thành và được ghi vào `meta.log` / kết quả. Không nút tick tay, không nút cộng điểm.
- Con số cân bằng chỉ đọc từ `balance.js` (sau task 1.4).

### Service worker
- Mỗi thay đổi tăng `VERSION` trong `sw.js`.
- Mỗi file mới cần chạy offline phải vào `ASSETS`.

### Testing
- `tests/smoke.mjs` (Playwright, khung 390×844, `python -m http.server 8080`) phải đạt 0 lỗi console trước khi gộp.
- Tính năng mới thêm bước vào kiểm thử khói.
</coding_rules>

<comment_standards>
## Comment Standards

- Viết chú thích giải thích **vì sao** (quy tắc nghiệp vụ, giới hạn trình duyệt), không lặp lại mã.
- Ghi rõ giới hạn nền tảng (vd. iOS không có Web Push khi chưa có máy chủ).
- Không để mã chết bị comment.
</comment_standards>

<versioning>
## Versioning

- Bản app theo PLAN: v1.4, v1.5, v1.6, v1.7, v2.0 (mỗi phase ViePilot = một bản).
- Cache: `ielts-vN` trong `sw.js`, tăng mỗi lần thay đổi bất kỳ.
- `schemaVersion` dữ liệu độc lập với bản app.
</versioning>

<git_conventions>
## Git Conventions

- Nhánh: `feat/<tên>`, `fix/<tên>`.
- Commit ngắn, mô tả việc đã làm.
- `main` tự triển khai trên Vercel: **luôn hỏi người học trước khi đẩy hay gộp vào `main`.**
</git_conventions>

<changelog_standards>
## Changelog Standards

- Ghi thay đổi người học thấy được vào `README.md` (mục theo bản) và đánh dấu `docs/PLAN.md`.
- Đổi hành vi → cập nhật `docs/SPEC.md`.
</changelog_standards>

<quality_gates>
## Quality Gates

Trước khi coi một task là xong:
1. `tests/smoke.mjs` đạt, 0 lỗi console (khi đã có, từ task 1.1).
2. `VERSION` trong `sw.js` đã tăng; file mới có trong `ASSETS`.
3. Mở app với dữ liệu cũ (file sao lưu mẫu) không mất dữ liệu.
4. SPEC/PLAN và `.viepilot/ROADMAP.md` cập nhật.
</quality_gates>

<do_not>
## Forbidden Patterns

- Không máy chủ, đăng nhập, gọi API AI từ app (trước Phase 5 và trước khi người học đồng ý).
- Không dùng hình, nhân vật, đề có bản quyền (MapleStory, anime, đề IELTS thật).
- Không nút tự tick, không tự cộng điểm.
- Không xoá dữ liệu người học khi đổi cấu trúc.
- Không hứa thông báo đẩy trên iPhone.
- Không gọi điểm trong app là Band thật: luôn "ước tính".
- Không đẩy lên `main` khi chưa hỏi.
</do_not>
