# IELTS Mỗi Ngày - AI Navigation Guide

> **Đọc file này trước mọi task.** Cùng với `CLAUDE.md` ở gốc dự án.

## Quick Lookup

| Cần... | Đọc file | Mục |
|--------|----------|-----|
| App làm gì | `PROJECT-CONTEXT.md` | `<domain_knowledge>` |
| Tầm nhìn, phạm vi theo phase, câu hỏi mở | `PROJECT-CONTEXT.md` | `<product_vision>` |
| Đặc tả gốc của người học | `docs/SPEC.md` | toàn bộ |
| Phase và task | `ROADMAP.md` | phase đang `In Progress` |
| Chi tiết một phase | `phases/NN-*/SPEC.md`, `tasks/*.md` | |
| Công nghệ, sơ đồ, tách module | `ARCHITECTURE.md` | `## Technology Decisions`, `### Module Dependencies` |
| Quy tắc viết mã | `SYSTEM-RULES.md` | `<coding_rules>` |
| Điều cấm | `SYSTEM-RULES.md` | `<do_not>` |
| Cấu trúc IndexedDB, JSON nhập bài | `schemas/indexeddb-schema.md` | |
| Đang ở đâu | `TRACKER.md` | `## Current State` |
| Tiếp tục việc dở | `HANDOFF.json` | |
| Lý do các quyết định | `docs/brainstorm/session-2026-12-07.md` | |

## Context Loading Strategy

### Minimal (sửa nhỏ)
1. `AI-GUIDE.md`, `CLAUDE.md`
2. `TRACKER.md` → Current State
3. File liên quan

### Standard (viết mã)
1. `AI-GUIDE.md`, `CLAUDE.md`
2. `TRACKER.md`
3. `PROJECT-CONTEXT.md` → `<product_vision>`, `<constraints>`
4. `ROADMAP.md` → task hiện tại
5. `SYSTEM-RULES.md`
6. `schemas/indexeddb-schema.md` nếu chạm dữ liệu

## Ba quy tắc không được quên
1. Tăng `VERSION` trong `sw.js`, thêm file mới vào `ASSETS`.
2. Phần thưởng chỉ khi làm xong việc; không nút tự tick.
3. Đổi dữ liệu qua `migrate()`; hỏi người học trước khi đẩy `main`.

## Commands Reference

| Command | Khi nào |
|---------|---------|
| `/vp-status` | Xem tiến độ |
| `/vp-auto` | Chạy task tiếp theo |
| `/vp-pause`, `/vp-resume` | Dừng / tiếp tục |
| `/vp-evolve` | Thêm tính năng, mở milestone mới |
