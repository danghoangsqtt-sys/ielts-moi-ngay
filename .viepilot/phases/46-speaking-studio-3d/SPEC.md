# Phase 46 — Phòng Luyện Nói 3D & Chẩn Đoán Phát Âm Sai (`v3.31.0`)

## Mục tiêu
Nâng cấp toàn diện tính năng luyện Speaking (`💬 Nói` & `🗣️ Phát âm`) từ giao diện tĩnh rời rạc thành **Phòng Luyện Nói 3D tương tác** chạy 100% cục bộ trên trình duyệt:
1. **Nhân vật 3D Giám khảo / Coach** (`Three.js` + `assets/sg/pilots/*.glb`) nói đồng bộ biên độ giọng Neural HD, lắng nghe theo độ lớn micro và biểu cảm phản hồi.
2. **Micro kép (Ghi âm + Chuyển chữ song song)** trong 1 nút duy nhất — vừa nghe lại giọng mình vừa thấy văn bản thời gian thực và sóng âm.
3. **Bộ chẩn đoán phát âm sai từng từ** (LCS word alignment + 6 nhóm lỗi phát âm người Việt + độ tin cậy STT + WPM/filler + liên kết 1 chạm tới Khẩu hình 3D `ipa3d.js`).

## Paths
- `js/speak-diag.js`
- `js/speak-avatar3d.js`
- `js/speech.js`
- `app.js`
- `styles.css`
- `sw.js`
- `package.json`
- `js/balance.js`
- `tests/speak-diag.mjs`
- `tools/run-tests.mjs`
- `tests/xmas.mjs`

## Tasks
- **46.1** `js/speak-diag.js` + `tests/speak-diag.mjs`: căn chỉnh từng từ (LCS), phát hiện 6 nhóm lỗi phát âm người Việt (ending sounds, `/θ,ð/`, `/ʃ,tʃ/`, nguyên âm dài/ngắn, `/r,l/`, phụ âm cụm), phân tích bài nói tự do (WPM, filler, từ lặp, từ STT độ tin cậy thấp).
- **46.2** `js/speech.js`: thêm `onSpeechLevel(fn)` (Web Audio `AnalyserNode` cho Neural HD + envelope cho Web Speech) và `dualCapture()` (chạy song song `MediaRecorder` + `SpeechRecognition` + mức âm mic thời gian thực, fallback an toàn).
- **46.3** `js/speak-avatar3d.js`: sân khấu Three.js tái sử dụng `makePilot()` (`eira`, `rook`, `sola`, `tavi`), 4 trạng thái (`idle`, `speaking`, `listening`, `celebrate`), vòng sóng âm đồng bộ `level`, fallback 2D `.webp` khi máy yếu/tắt WebGL, `unmountSpeakAvatar()` giải phóng sạch WebGL.
- **46.4** `app.js` + `styles.css`: tích hợp sân khấu 3D Coach vào `viewSpeak` (2 cột trên Desktop ≥960px, gọn trên Mobile), thêm chế độ **🎯 Shadowing & Sửa phát âm**, nâng cấp micro kép + thẻ chẩn đoán phát âm cho Part 1/2/3/Gói mẫu và `viewPron`, giữ nguyên 100% tương thích `tests/speaking-play.mjs`.
- **46.5** Đóng gói `v3.31.0` (`ielts-v211`), chạy `npm run build:prod`, `npm run test:all`, `tests/speaking-play.mjs`, kiểm tra giao diện mobile/desktop.
