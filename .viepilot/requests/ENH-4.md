# ENH: Thư mục trên máy không phải bản clone git; tài liệu máy và GitHub lệch nhau

## Meta
- **ID**: ENH-4
- **Type**: Enhancement
- **Status**: done
- **Priority**: high
- **Created**: 2026-12-07
- **Reporter**: vp-audit (auto-logged, lần 2)
- **Assignee**: AI
- **Source**: auto-logged by vp-audit Tier 1–2

## Summary
`D:\DataAdmin\Ielts-moi-ngay` không có `.git`. Mã nguồn trùng khớp `github.com/danghoangsqtt-sys/Ielts-moi-ngay` @78b7f22 (chỉ khác CRLF), nhưng:
- `docs/SPEC.md`, `docs/PLAN.md`, `docs/character-prompts.md` trên máy là bản CŨ hơn GitHub (GitHub đã ghi nhân vật 10 dạng ảnh pixel, v1.3.1).
- `.viepilot/`, `.claude/`, `docs/art/`, `docs/brainstorm/`, `icons/god-*.png`, `icons/icon.svg` chỉ có trên máy.
- Không có `.gitattributes` → mỗi lần chép tay đổi hết kiểu xuống dòng.
Hệ quả: không đẩy được thay đổi lên Vercel, dễ ghi đè bản mới bằng bản cũ, không có tag `vp-p{N}-complete`.

## Acceptance Criteria
- [ ] Thư mục trên máy thành bản clone theo dõi `origin/main` mà không mất tệp nào chỉ có trên máy
- [ ] Lấy docs bản GitHub (mới hơn) làm chuẩn, giữ dòng God of Lang trong SPEC
- [ ] Thêm `.gitattributes` (`* text=auto eol=lf`, ảnh là binary)
- [ ] TRACKER/SPEC ghi đúng `ielts-v8`; Cài đặt hiện đúng số bản (gộp BUG-7)

## Related
- Dependencies: làm TRƯỚC mọi ENH khác (cần git để đẩy lên web)

## Resolution
Xong 2026-12-07 trên nhánh `chore/enh-4-git-sync`.
