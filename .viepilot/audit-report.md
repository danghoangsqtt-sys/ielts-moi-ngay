# Báo cáo vp-audit · 2026-12-09 · v1.35.0 (`ielts-v47`, main 8314014)

## Kết luận
Không có lỗi chặn. 7/7 bộ test đạt (smoke 11, path 12, grammar 193, reading 10, write 12, listening 11, speaking 11). Mọi đường cộng EXP đều qua `award()` sau khi làm xong việc. Còn 2 lỗi cũ chưa sửa và 2 chỗ nội dung mới đứng riêng, chưa nối vào phần thi/thế giới.

## Tier 1 · Hồ sơ ViePilot
- ⚠️ TRACKER.md / HANDOFF.json dừng ở Phase 7, v1.16.0 / ielts-v25 (thực tế v1.35.0 / ielts-v47) → ENH-8 (re-detected)
- 10 yêu cầu `new`: BUG-4, BUG-6, ENH-1, 2, 3, 5, 6, 7, 8, 9 (+ ENH-10, 11 mới)

## Tier 2 · Tài liệu
- ✅ SPEC.md, PLAN.md, sw.js `VERSION`, `APP_VERSION` khớp v1.35.0
- ⚠️ README không nhắc 4 gói (v1.32–1.35); không có CHANGELOG.md → ENH-9 (re-detected)
- ⚠️ PLAN.md dòng 34 "Nội dung học" đã xong cả 4 gói nhưng còn `[ ]`

## Tier 3 · Mã nguồn & độ thống nhất
| Mức | Vấn đề | Yêu cầu |
|---|---|---|
| high | Lật cặp gọi `markWeak` khi lật sai vị trí; `weak` không bao giờ giảm → thẻ bị hạ bậc oan | BUG-4 |
| medium | Thi đầu vào / thử thách lên bậc / Thế giới 3D chỉ dùng `tests.json` (15 đọc, 15 nghe); 4 gói mới không được dùng | ENH-10 |
| low | Bước tiếp theo không gợi ý Viết từng bước / Gói Nói; nhiệm vụ Nói/Nghe/Đọc chỉ mở danh sách | ENH-11 |
| low | `sw.js` mở IndexedDB phiên bản 1 cứng; đếm thẻ mới không theo `newPerDay` | BUG-6 |

Đã thống nhất: phần thưởng (một hàm `award`, 7 chỉ số), tiến độ gói (`texts`, `writings`, meta `wbuild`/`spkpack`), nhiệm vụ ngày phủ đủ 7 chỉ số, bậc/thử thách dùng chung `RANK`/`PROMO`.

## Tier 4
Bỏ qua (không phải repo framework).
