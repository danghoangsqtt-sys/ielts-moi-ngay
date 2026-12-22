# Báo cáo Kiểm toán `/vp-audit` — IELTS Mỗi Ngày (`v3.24.0`)

- **Ngày kiểm toán:** 2026-12-22
- **Nhánh:** `codex/ielts-team` (gốc `db85eb3` / `v3.23.1`)
- **Phiên bản sau nâng cấp:** `3.24.0` · `sw.js` `ielts-v198` · `data/boost-cam12/index.json` `version: 2`

## Tier 1 — Đồng nhất trạng thái ViePilot
| Hạng mục | Trước audit | Sau sửa |
|---|---|---|
| `.viepilot/TRACKER.md` (`Current Version`) | Lệch: ghi `3.23.0` (`ielts-v196`) trong khi `Current State` là `3.23.1` (`ielts-v197`) | ✅ Đồng bộ `3.24.0` / `ielts-v198` |
| `.viepilot/TRACKER.md` (`Version History` & `Next Action`) | Thiếu dòng `3.23.1`, `Next Action` kẹt ở `3.23.0` | ✅ Đã bổ sung `3.23.1` & `3.24.0`, cập nhật `Next Action` |
| `.viepilot/HANDOFF.json` | Ở `3.23.1` / `ielts-v197` | ✅ Đồng bộ `3.24.0` / `ielts-v198` |
| `package.json` / `js/balance.js` / `sw.js` | `3.23.1` / `ielts-v197` | ✅ Đồng bộ `3.24.0` / `ielts-v198` |

## Tier 2 — Đồng nhất tài liệu dự án
| Hạng mục | Trước audit | Sau sửa |
|---|---|---|
| `README.md` | Lệch: ghi `Bản hiện tại (3.22.1)`, thiếu mục Task 1 DOCX & Boost CAM 12 | ✅ Cập nhật `3.24.0`, bổ sung Boost CAM 12 toàn văn & Task 1 DOCX |
| `CHANGELOG.md` | Dừng ở `3.23.1` | ✅ Thêm mục `3.24.0` (`ielts-v198`) |
| `app.js` mô tả nút `#bcEntry` | Ghi `445 từ học thuật` | ✅ Cập nhật `12 bài đọc toàn văn · 450 từ học thuật · 120 câu Reading & mẫu câu` |
| `data/boost-cam12/index.json` `sourceNote` | Ghi bài đọc đồng hành tự soạn | ✅ Cập nhật phản ánh đúng bản điện tử toàn văn sách gốc đã hiệu đính |

## Tier 3 — Kiểm toán toàn diện PDF 37 trang & Mã nguồn Boost CAM 12

### A. Lỗi chất lượng dữ liệu & mã nguồn đã phát hiện (Severity: High)
1. **Nội dung chưa phải sách gốc:** Bản `v3.23.1` chỉ chứa 12 bài đọc đồng hành tóm tắt 4 đoạn/bài (~1.200 ký tự), tiêu đề rút gọn, thiếu hướng dẫn sử dụng sách (trang 1–6) và chưa có gạch chân đỏ 570 AWL trực tiếp trong bài đọc.
2. **Lỗi regex tô sáng từ (`js/boost-cam12.js`):** Hàm `highlightBoostText` trước đây chỉ biến đổi hình thái ở **từ cuối** của cụm từ → các cụm động từ (`resulted in`, `brought up`, `carried out`, `picked over`, `came across`, `took up`, `dealt with`, `signed up`, `narrowed down`) và động từ bất quy tắc (`fled`, `stripped`, `begged`, `fulfilling`, `levied`, `analysed`, `civilisation`, `mosquitoes`, `elasticity`, `reintroduced`) không được tô sáng trong bài gốc.
3. **Thiếu độ phủ bài tập & bố cục đọc:** Chỉ có 8 câu Reading/bài (96 câu) trên bài tóm tắt, chưa có bố cục 2 cột sticky cho màn hình rộng (≥ 820px), chưa có nghe toàn bài tuần tự hoặc nhảy tới vị trí từ từ cột từ điển bên phải.

### B. Bảng hiệu đính 25+ lỗi chính tả / OCR từ PDF gốc 37 trang
| Bài | Trang | Lỗi trong PDF gốc | Đã sửa chuẩn |
|---|---|---|---|
| T1P1 · Cork | 7–8 | `sealed then sarcophagi` | `sealed their sarcophagi` |
| T1P1 · Cork | 7 | `putting down deep root` | `putting down deep roots` |
| T1P1 · Cork | 8 | `topquality`, `corkstrippers` | `top-quality`, `cork-strippers` |
| T1P1 · Cork | 8 | `construction trade, Corkboard` | `construction trade. Corkboard` |
| T1P2 · Collecting | 9 | `an archtophilist`, `A massing` | `an arctophilist`, `Amassing` |
| T1P2 · Collecting | 9 | `could surely to much more productive use` | `could surely be put to much more productive use` |
| T1P2 · Collecting | 10–11 | `for it - Or, perhaps... collecting is`; `principles-perhaps`; `depict -people` | `for it - or, perhaps... collecting - is`; `principles - perhaps`; `depict - people` |
| T1P2 · Collecting | 11 | `fulfilment` (seed) vs `fulfillment` (text/right col) | Chuẩn hóa `fulfillment` |
| T1P3 · Knowledge | 11–13 | `the founders motto`, `the different university`, `Arson for Profit'?`, `end;hence` | `the founder’s motto`, `a different university`, `‘Arson for Profit’?`, `end; hence` |
| T2P1 · Agriculture | 14–16 | `Indentify`, `shortterm`, `community- based`, `copipunity-supported`, thiếu ngoặc đơn đóng ở E/G/H | `identify`, `short-term`, `community-based`, `community-supported`, đủ ngoặc đóng |
| T2P2 · Lost City | 18 | thiếu dấu `...` trong trích dẫn; `Vilcabamba the settlement`; `We now know, that` | Đủ `...`, `Vilcabamba, the settlement`, `We now know that` |
| T2P3 · Bilingual | 20–22 | `(i.,` (×2), ngắt dòng gãy `the infants / had to adjust` | `(i.e.,`, nối liền câu chuẩn |
| T3P1 · Tortoises | 23–24 | `1,8 metres`, `4,5 kilograms`, `high- grade`, thiếu `a` trong `work out more ambitious reintroduction` | `1.8 metres`, `4.5 kilograms`, `high-grade`, `work out a more ambitious reintroduction` |
| T3P2 · Health Geo | 25–26 | `mosquitos ... can grew`, `geographybased`, `availability (of lack thereof)` | `mosquitoes ... can grow`, `geography-based`, `availability (or lack thereof)` |
| T3P3 · Music | 28–29 | **`repealing the precise underpinnings`**, `Csharp`, **`Me wants to preserve`** | **`revealing the precise underpinnings`**, `C-sharp`, **`He wants to preserve`** |
| T4P1 · Glass | 30–32 | `glassmaking`, `Levi`, **`modem` (×4)**, `factory- owner`, `Owens- Illinois`, thiếu `.` sau `2,500 bottles per hour` | `glass-making`, `levy`, **`modern`/`Modern` (×4)**, `factory-owner`, `Owens-Illinois`, đủ `.` |
| T4P2 · Big Cats | 32–34 | `tassel led`, `9th- century`, thiếu `.` sau `retain them`, thiếu `'` cuối đoạn 6, `farming has,left` | `tasselled`, `9th-century`, đủ `.` & `'`, `farming has left` |
| T4P3 · Boards | 35–36 | **`The knock-on t`**, `nonexecutive`, `short¬ term` | **`The knock-on effect`**, `non-executive`, `short-term` |

### C. Kiểm tra bảo mật & ràng buộc dự án
- `highlightBoostText` thoát HTML (`esc`) toàn bộ văn bản trước khi gắn `<mark>` / `<u>` / `<span>` → 0 nguy cơ XSS (kể cả khi người dùng dán văn bản tùy chỉnh).
- Dữ liệu văn bản tùy chỉnh lưu 100% cục bộ (`IndexedDB` `boostCam12Texts`), không gửi máy chủ.
- Thưởng chống cày giữ nguyên: 0 EXP khi mở trang/tra từ/lưu kho ôn; tối đa 1 lượt thưởng/ngày/bài; `score === 0` không mất lượt thưởng; kiểm tra `firstToday` nguyên tử trong `updateMeta`.
