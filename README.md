# IELTS Mỗi Ngày (web app cài lên điện thoại)

Web app tĩnh (HTML + JS, không cần máy chủ, không cần build). Dữ liệu học lưu trong IndexedDB trên chính điện thoại. Chạy offline sau lần mở đầu tiên.

## Có gì trong bản 1.0
- **Hôm nay**: số thẻ cần học, chuỗi ngày học, danh sách việc trong ngày (ôn thẻ, 1 trò chơi, 1 bài nghe, 1 bài đọc).
- **Ôn tập ngắt quãng**: từ vựng, collocation, câu luyện ngữ pháp. Bấm Quên / Khó / Được / Dễ, app tự hẹn ngày ôn lại. Mặc định 15 thẻ mới mỗi ngày (đổi trong Cài đặt).
- **Trò chơi**: Thẻ ghi nhớ, Trắc nghiệm, Ghép từ, Nghe & viết. Lọc theo từng bài.
- **Nghe · Đọc**: bài đọc có câu hỏi TRUE/FALSE/NOT GIVEN, trắc nghiệm, điền từ. Bài nghe dùng giọng đọc có sẵn của máy (hoặc tệp âm thanh nếu có link), ẩn lời bài để nghe trước.
- **Kho bài**: tra cứu từ, xem chủ điểm ngữ pháp, xoá bài.
- **Nhắc học**: tệp lịch .ics / Google Calendar lặp lại hằng ngày, thông báo nền trên Android (không đảm bảo giờ), số thẻ trên biểu tượng app.
- **Sao lưu / khôi phục** ra tệp JSON.

## Bản 1.2: nhắc lại, liên kết, nhân vật
- Ôn tập: thẻ mới/thẻ quên được hỏi lại trong buổi (1 và 10 phút), rồi giãn 1-3-7-14-30-60-120-240 ngày. Mỗi thẻ mới kèm 1 bài tập. Từ sai ở bất kỳ đâu quay lại phần ôn. Đánh dấu ⭐ từ khó.
- Bài tập liên kết: điền từ vào đoạn, ghép collocation, viết câu nối chủ đề, xếp từ theo chủ đề. Luyện ngữ pháp gõ đáp án.
- Luyện tập: Nghe, Đọc (tô sáng từ đã học), Phát âm (nhận giọng nói của trình duyệt hoặc ghi âm), IPA (bảng 44 âm), Nói (đề Part 1-2-3, đếm giờ), Viết (đề nhật ký và Task 2, đếm từ).
- Nhân vật: 7 chỉ số kỹ năng, EXP, cấp độ, trang bị mở theo cấp và theo chỉ số. 9 nhiệm vụ hằng ngày chỉ tự tick khi app ghi nhận đã làm.

Tác giả: **Lê Bá Đăng Hoàng · DHsystem** (0343019101). Trang học tập phục vụ cộng đồng và giải trí. Bản quyền trí tuệ và ý tưởng thuộc về tác giả, xem [LICENSE](LICENSE).

## Bản hiện tại (3.34.0) · Thế giới game
- Chọn linh thú Hôm nay để luyện cùng trong Phiêu lưu và Thủ thành. Trận đủ điều kiện có dòng EXP riêng cho thú. Thảo nguyên hiển thị cấp và EXP thực nhận, báo khi cần chăm thú.
- Bản đồ cho xem trước đối thủ và Band ở ba bãi săn. Kỹ năng Solo có hồi chiêu, trạng thái và hiệu ứng theo hệ.
- Chạm luống để cuốc, gieo và tưới. Giao 3 rau củ mỗi ngày để nhận hạt và mở thêm 4 luống trong ba lần đầu. Đến Đồi cỏ, cắt cỏ, dụ bê tại Bãi bê rồi về Chuồng bò để nuôi và lấy sữa.
- Chỉnh cảnh vật và giao diện ba game, sửa va chạm khi qua cầu ván.

- **Nhiệm vụ ngày và tuần** luân phiên theo lịch sử và kỹ năng trọng tâm. Thẻ Nghe, Đọc và Nói ghi rõ bài được gợi ý. Part 2 cần 60 giây, Part 1 và 3 cần 30 giây. Kế hoạch tuần nhập riêng vẫn được ưu tiên.
- **😊 Nhân vật 3D Starglade có đầy đủ mắt, lông mày, miệng & biểu cảm (v3.32.1 · `ielts-v215`):** Khôi phục shader khuôn mặt 2 lớp chuẩn `starglade-astra` (`js/sg/pilot-face.js`, `js/sg/pilots.js`), tự động chớp mắt, biểu cảm chiến đấu và nhép miệng 4 mức đồng bộ giọng đọc TTS trong Phòng Luyện Nói 3D.
- **🌸 Phòng Luyện Nói Live2D + 3D & Chẩn đoán Phát âm sai (v3.31.0–3.32.0 · Phase 46):** Tích hợp 3 gia sư Live2D (`Haru`, `Hiyori`, `Shizuku` lip-sync thật, vendor SDK cục bộ) + 4 nhân vật 3D fallback offline, micro kép ghi âm + chuyển chữ song song, bộ soi 6 nhóm lỗi phát âm người Việt nối Khẩu hình 3D.
- **📘 Workbook Band 4–5 điện tử 60 trang + Cẩm nang 12 Dạng Writing (v3.27.0–3.30.2):** Số hóa toàn bộ 60 trang Workbook Band 4–5 (2 cột IELTS CBT, 1.204 ô tự chấm, Track 01–23), Trung tâm Viết 7.0+ đủ 12 dạng bài + Bộ soi lỗi từng câu, Xưởng Tiền tố/Hậu tố & Họ từ.
- **🚀 Nâng cấp Kho bài Band 4–5 lên chuẩn Band 7.0+ (v3.26.0 · Phase 41A–41D):** Đối chiếu trọn bộ 269 trang *Complete IELTS Bands 4–5 Student's Book & Workbook*; bổ sung **Xưởng Lập Câu 3 tầng** (ghép 6 từ loại POS + Collocation → Câu đơn → Câu phức → Band 7.0+ giàu cảm xúc & hedging), **Viết Tự Do theo khung luận điểm PEEL**, **đủ cả Task 1 + Task 2 cho mọi Unit** kèm bài mẫu Band 7.5 đối chiếu, **Speaking Studio cho 10/10 Units** (Pronunciation gốc SB + Part 1/2/3 + đồng hồ 60s/120s + ghi âm/nhận giọng nói + Gemini Live), **Reference Hub 4 tab** (Writing · Speaking · POS/Word Formation/Irregular Verbs), và bộ chấm cục bộ 4 tiêu chí `TA/TR · CC · LR · GRA`.
- **🛠️ Vá toàn bộ điểm nóng kiểm toán đa AI (v3.25.1 · Phase H1):** Vá crash `SKIP_WORDS` ở `cmatch`, `recordSeal()` nguyên tử chống mất thưởng, `render()` `try/finally`, dọn timer/micro khi chuyển tab, dọn GPU WebGL `pet-world.js`, pet D3 không chết, chống cache lỗi 24h ở `api/dict.js`, siết CSP bỏ `esm.sh`.
- **🔍 Tra từ toàn bộ Kho bài Tập trung Band 4–5 (v3.25.0):** chạm bất kỳ từ tiếng Anh nào trong cả 10 Units (Lộ trình từ vựng, Flashcard 4 tầng, Ngữ pháp, Đọc, Nghe, Viết, Nói, Boss Fight), Reference Hub và IELTS Practice Test để tra từ điển tức thì (0 EXP).
- **📘 Boost Your Vocabulary · CAM 12 toàn văn (v3.23.0–3.24.0)**: chuyển hóa trọn bộ 4 Test (12 bài đọc toàn văn từ sách Đinh Thắng – Dương Nguyễn · IELTS Family, đã hiệu đính 25+ lỗi OCR/chính tả và ngữ cảnh từ vựng), 450 từ học thuật trọng tâm, lớp gạch chân đỏ 570 từ AWL trực tiếp trong bài, nghe từng đoạn/toàn bài, nhảy vị trí từ, **120 câu luyện đọc chuẩn IELTS** (10 câu/bài) và **48 mẫu câu học thuật**.
- **✍️ Writing Task 1 — 2 đề mẫu từ DOCX (v3.23.0)**: hỗ trợ bảng số liệu (`table`), biểu đồ cột giá trị lớn, mẫu câu & từ vựng trọng tâm của đề, cùng Ngày 15–16 trong tab Luyện viết hằng ngày.
- **🔬 Kiểm toán & chuẩn hoá học thuật + đa thiết bị (v3.22.1)**: tách rõ tiêu chí **TA (Task 1)** và **TR (Task 2)** kèm bộ phân tích cục bộ phát hiện thiếu Overview / ý kiến cá nhân trong Task 1; sửa số liệu mẫu Task 1; mở rộng bài mẫu Speaking Part 2 đạt chuẩn 1,5–2 phút (~180–200 từ); sửa vỡ thanh điều hướng trên tablet/desktop xoay dọc (`1024×1366`, `1280×1600`) và tối ưu Sổ tay/Từ điển.
- **🗣️ Cách nói hàng ngày & 📒 Sổ tay từ vựng (v3.21–3.22)**: 54 ý / 216 cách nói theo 4 bậc văn phong (slang → formal) tự xen vào ôn hằng ngày; tự thêm từ vựng/collocation, chia thư mục Sổ tay, 🎯 ưu tiên ôn.
- **🌌 Thế giới 3D · Thảo Nguyên · Thủ Thành phong cách Starglade (v3.6–3.20)**: 8 Lữ khách mở theo bậc IELTS, 20 loài Linh Thú 3D + 30 loài hoang, thời tiết/địa hình cao nguyên, Chơi giải trí đánh trực tiếp trên bản đồ.
- **📖 Đọc từ gốc (v2.3–3.0)**: 8 chặng theo dạng câu hỏi IELTS Reading (Gap Filling → Headings → Features → T/F/NG → Matching Information → Multiple Choice → các dạng còn lại → thi thử), có tra từ chạm-là-hiện ngay trong bài đọc.
- **🎧 Nghe từ gốc (v3.1–3.4)**: đủ 7 chặng Listening theo dạng câu hỏi: Số & đánh vần, Form, Multiple Choice, Matching, Map, Note Completion và 🎓 Thi thử 3 đề × 4 phần; máy đọc hội thoại 2 giọng.
- **🗣️ Nói từ gốc (v3.5)**: 7 chặng Speaking: nói theo cụm từ, trả lời ngắn Part 1, mở rộng câu trả lời, Part 1 theo chủ đề, Part 2 thẻ đề, Part 3 thảo luận và 🎓 Thi thử; máy nhận giọng nói cho biết nghe ra từ nào, máy không hỗ trợ thì ghi âm.
- **✍️ Viết từng bậc (v3.2)**: Task 1 15 chặng đủ 7 dạng biểu đồ (đường, cột, tròn, bảng, kết hợp, quy trình, bản đồ); Task 2 9 chặng đủ 5 dạng đề (Opinion, Discussion, Lợi/hại, Vấn đề/giải pháp, Đề 2 câu hỏi).
- **Kiểm thử**: `npm run test:all` (không cần trình duyệt), `npm run test:play` (Chrome, cần `python -m http.server 8080`).

## Bản 1.65.0: Từ điển Anh ↔ Việt (16.250+ mục & Tra mạng tự động), Hub Cài đặt 6 nhóm, Hình nền Từ vựng 6 bước & Pomodoro Lofi
- **Từ điển & Tra cứu Từ vựng thông minh (v1.65.0)**: Nút `🔍` trên thanh trên cùng (`Ctrl+K`) và đầu tab Kho bài; tra 2 chiều Anh↔Việt tức thì từ **16.250 mục offline** kết hợp **tự động tra trên mạng miễn phí (không cần API key)** cho mọi từ/cụm từ/thành ngữ; thẻ sổ tay tô vàng từ khóa, ví dụ song ngữ tô xanh, nghe Neural HD & lưu 1 chạm vào Kho ôn SRS.
- **Trang Cài đặt gọn kiểu Notion & Học thụ động (v1.64.0–1.64.1)**: Hub 6 nhóm kèm Hồ sơ học tập (tên, mục tiêu IELTS), giới hạn thẻ ôn/ngày, nút chọn nhanh tốc độ đọc, công tắc âm thanh/rung; **Studio Hình nền Từ vựng 6 bước** (Canvas 2D offline 100%, font viết tay tiếng Việt SIL OFL, mặc định có IPA, 4 kiểu vẽ, nút tạo nhanh 1 chạm & nhắc `07:00`); **Đồng hồ Pomodoro Lofi dọc `9:16`** (video lặp nhân vật chính + chú Shiba ngồi học nén gọn 173 KB, 5 hiệu ứng thời tiết 60fps, nhạc nền Web Audio offline 0 KB + chọn MP3 cá nhân, thẻ mini Mục tiêu / Từ yếu).
- **Màn hình Loading mở màn hoạt ảnh & Hướng dẫn Spotlight 6 bước**: hoạt ảnh WebP nhân vật chính đuổi theo chú chó Shiba ngoạm cuốn sổ (`199 KB`, chạy mượt mọi máy kể cả iOS tiết kiệm pin).
- **Từ vựng Màn hình khóa & Thông báo thông minh**: biểu tượng monochrome nền trong suốt (`icons/badge-96.png` hình cuốn sách mở + chữ `I`), hiển thị trực tiếp từ vựng (IPA, nghĩa, ví dụ) xen kẽ nhắc 3 phiên học Sáng/Chiều/Tối ngay trên màn hình khóa kèm nút **`🔄 Từ khác`**, **`✅ Đã nhớ`** và chế độ **📌 Ghim thẻ từ màn hình khóa**.
- **Thủ Thành 3D · Ngôn Ngữ (Tower Defense 3D)**: mở ngay trong mục Trò chơi (chọn Thẻ yếu SRS hoặc 1 trong 25 chủ đề IELTS). Xây/nâng 3 hệ tháp 3D (`🏹 Cung` Từ vựng · `❄️ Băng` Nghe Neural HD · `🔥 Pháo` Ngữ pháp) chặn 5 đợt quái & Boss Đợt 5 theo vòng lặp Hybrid (trả lời đúng kiếm Vàng + Overcharge + nạp ⚡ Chiêu cuối Phát âm/Gõ từ; sai tự `markWeak()` vào kho ôn).
- **Hệ thống Từ vựng Chuyên sâu 4 tầng (Deep Vocab v2)**: 25 chủ đề IELTS (`A2 → C1`, **1.300 mục từ & collocation chuẩn 8 chiều**) với giải thích ngữ pháp, ứng dụng IELTS, cảnh báo lỗi hay nhầm, 2 câu ngữ cảnh tô đậm từ khóa, collocation/đồng nghĩa/trái nghĩa/họ từ, chế độ gõ che từ `•••`, luyện phát âm ngay trên thẻ và **Vòng học 4 chế độ 10★** (*Học thẻ · Bài tập 3 mức · Nghe viết Dictation 3→2→1 lượt · Phát âm 3 mức + Checklist*) kèm **Thi vượt cấp** & **Xuất CSV/TSV**.
- **Giọng đọc tiếng Anh bản xứ Neural HD**: tích hợp 8 giọng Microsoft Edge Neural (Anh–Anh `Sonia/Ryan/Libby`, Anh–Mỹ `Jenny/Guy/Aria`, Anh–Úc `Natasha/William`) qua `/api/tts`, tự lưu đệm offline trên máy (`Cache API`) và tự fallback mượt sang giọng máy khi ngoại tuyến.
- **Lộ trình học**: 25 chủ đề từ vựng theo trình độ, xen kẽ 38 bài ngữ pháp (A2 → C1); thẻ mới tự vào Ôn tập mỗi ngày.
- **Luyện tập có sẵn bài, không cần nhập**:
  - Gói Đọc: 30 bài A2–B2 (chọn đáp án, True/False/Not Given, trả lời ngắn, đoạn nào).
  - Gói Nghe: 30 bài hội thoại/bài nói, đọc bằng 2 giọng, có chép chính tả.
  - Viết từng bước: 6 đề Task 1 + 8 đề Task 2, khung câu, cụm từ, đoạn mẫu mở sau khi tự viết.
  - Gói Nói: 12 chủ đề Part 1/2/3, cụm từ và hội thoại mẫu song ngữ, ghi âm có tính giờ.
- **Bậc 0 → 10 (Band 0 → 8.5)**: làm xong việc mới cộng EXP và chỉ số của kỹ năng đó; đủ 100 cả 7 chỉ số thì thi Thử thách lên bậc. Đề thi lấy từ ngân hàng đề và 4 gói, bậc càng cao càng khó.
- **Thế giới 3D** (thẻ Trò chơi, tính năng phụ): đánh quái bằng câu hỏi Đọc/Nghe/Viết/Nói, thắng cộng ít EXP. Có 10 map ứng với 10 bậc, mỗi map một nền văn hoá và một boss riêng; 10 map nối liền thành một đại thế giới đi bộ được. Chặt cây, đập đá, xây khối như đồ chơi lắp ghép; câu đố Đẩy đá chữ, Rút gỗ, Lắp ghép câu; túi đồ dạng lưới với vật phẩm chạy nhanh, phát sáng, vòng phép. Kiếm, nỏ, gậy phép đánh khác nhau; NPC nhiệm vụ có dấu ! và ?; Linh thú đánh phụ; cốt truyện 9 chương.
- Các bản chi tiết: xem `CHANGELOG.md`.

## Giới hạn cần biết
- Web app không có máy chủ thì **không thể báo đúng giờ**. Cách chắc chắn: thêm lịch nhắc vào ứng dụng Lịch (nút trong app).
- iPhone: thông báo web chỉ có từ iOS 16.4, khi đã "Thêm vào MH chính", và cần máy chủ gửi (Web Push). Bản này chưa có máy chủ.
- Dữ liệu chỉ nằm trên một máy. Xoá app hoặc xoá dữ liệu Safari/Chrome là mất, nên thỉnh thoảng bấm **Xuất dữ liệu**. iOS có thể xoá dữ liệu của trang web không mở trong nhiều tuần nếu chưa cài vào màn hình chính.
- Giọng đọc phụ thuộc giọng tiếng Anh có trên máy.

## Đưa lên Vercel (miễn phí)
Cách A: qua GitHub (dễ nhất, cập nhật về sau tự động)
1. Đưa thư mục này lên một repo GitHub (Claude có thể làm giúp nếu bạn đồng ý).
2. Vào https://vercel.com/signup → **Continue with GitHub**.
3. Bấm **Add New… → Project** → chọn repo → **Import**.
4. Framework Preset: **Other**. Không cần Build Command. Bấm **Deploy**.
5. Sau ~30 giây bạn có địa chỉ dạng `https://ten-repo.vercel.app`.

Cách B: dòng lệnh (cần cài Node.js trên máy tính)
```
cd ielts-app
npx vercel        # đăng nhập lần đầu, trả lời mặc định
npx vercel --prod
```

## Cài lên điện thoại
- **iPhone**: mở địa chỉ bằng Safari → nút Chia sẻ → **Thêm vào MH chính**.
- **Android**: mở bằng Chrome → menu ⋮ → **Cài đặt ứng dụng**.

## Thêm bài học mới
Gửi ảnh bài học cho Claude trong dự án "Ôn thi Ielts". Claude trả lại JSON theo mẫu dưới; vào ⚙︎ → dán vào ô **Thêm bài học** → **Nhập**. Nhập lại cùng một từ sẽ cập nhật nội dung mà giữ nguyên tiến độ ôn.

```json
{
  "lesson": "Unit 2 - Education",
  "vocab": [
    { "word": "curriculum", "ipa": "/kəˈrɪkjələm/", "pos": "n", "meaning": "chương trình học",
      "example": "The school changed its curriculum.", "example_vi": "Trường đã đổi chương trình học." }
  ],
  "collocations": [
    { "phrase": "meet a deadline", "meaning": "kịp hạn chót", "example": "I worked late to meet the deadline." }
  ],
  "grammar": [
    { "title": "Câu bị động", "rule": "be + V3", "examples": ["The test was cancelled."],
      "quiz": [ { "q": "The report ___ (write) yesterday.", "a": "was written", "explain": "Quá khứ bị động" } ] }
  ],
  "reading": [
    { "title": "Tên bài", "text": "Đoạn văn…",
      "questions": [ { "q": "Câu hỏi", "options": ["TRUE", "FALSE", "NOT GIVEN"], "answer": 0, "explain": "Giải thích" },
                     { "q": "Câu điền từ", "answer": "đáp án" } ] }
  ],
  "listening": [
    { "title": "Tên bài", "text": "Lời bài nghe…", "audio": "(tuỳ chọn) link mp3", "questions": [] }
  ]
}
```
`answer` của câu trắc nghiệm là số thứ tự đáp án, bắt đầu từ 0 (hoặc ghi đúng chữ của đáp án). Có thể dán nhiều bài một lần: `{ "lessons": [ {...}, {...} ] }`.

Gõ nhanh không cần JSON: mỗi dòng `từ | nghĩa | ví dụ`.

## Cấu trúc
```
index.html  styles.css  app.js     giao diện và logic
sw.js                              chạy offline, nhắc nền
manifest.webmanifest  icons/       thông tin cài đặt
data/sample-lesson.json            bài mẫu nạp lần đầu
vercel.json                        cấu hình Vercel
```
Khi sửa mã, đổi `VERSION` trong `sw.js` để điện thoại tải bản mới.

## Nhiệm vụ, vàng, vật phẩm, kiểm tra (v1.3)
- Vàng 🪙 và kim cương 💎 nhận từ nhiệm vụ ngày (Dễ/Vừa), thử thách (Khó/Thử thách), nhiệm vụ tuần, thành tích, game, ải Band và thi thử. Càng khó thưởng càng cao.
- Chỉ số = điểm khởi đầu từ bài kiểm tra đầu vào + EXP từ nhiệm vụ của đúng kỹ năng. Không cộng tay.
- Kiểm tra đầu vào (35 câu), 5 ải thi lên Band (4.0 → 7.5, qua khi đúng 70%), thi thử tổng hợp. Đề gốc ở `data/tests.json`.
- Thêm câu hỏi cho bộ đề: trong JSON bài học thêm khoá `bank` cùng cấu trúc `data/tests.json` (`vocab`/`grammar`: `{lv, q, options, answer, explain}`; `reading`/`listening`: `{lv, title, text, questions:[...]}` — hỗ trợ thêm dạng `match_heading`, `sentence_completion`, `form_completion`).
- "Gửi tiến độ cho Claude": nút trong Lộ trình sao chép báo cáo để dán vào dự án Claude (app không có máy chủ nên không tự gửi).

### Mẫu lời nhắn gửi Claude soạn bài học kèm `bank` (v1.12)
```text
Soạn giúp tôi JSON bài học cho app IELTS Mỗi Ngày từ ảnh/chủ đề sau: [DÁN CHỦ ĐỀ / GỬI ẢNH].
Yêu cầu:
- Trả về đúng 1 khối JSON gồm: lesson, vocab (8–12 từ có ipa/pos/posVi/level/register/meaning/usage/ieltsUse/pitfall/examples/collocs/synonyms/family), collocations (5–8 cụm chuẩn 8 chiều), grammar (1–2 điểm có quiz), reading (1 bài), listening (1 bài), và khoá "bank" (4–6 câu theo đúng chủ đề: 2 vocab, 2 grammar, kèm 1 đoạn reading có match_heading hoặc sentence_completion, và 1 đoạn listening có form_completion).
- Tất cả ví dụ và bài đọc/nghe tự soạn mới, không chép đề có bản quyền.
```

### Nhập kế hoạch tuần JSON từ Claude (v1.14)
Sau khi dán báo cáo tuần cho Claude, Claude có thể trả về 1 khối JSON kế hoạch tuần (mẫu xem `data/sample-weekplan.json`) để dán vào **Lộ trình → Nhập kế hoạch tuần JSON** hoặc **Cài đặt → Thêm bài học & Kế hoạch tuần**:
```json
{
  "week": "2026-12-07",
  "note": "Ưu tiên kéo Nghe và Viết trong tuần này.",
  "focus": ["lis", "wri"],
  "quests": [
    { "title": "Học đều 5 ngày trong tuần", "metric": "days", "need": 5, "d": "vua" },
    { "title": "Hoàn thành 4 bài Nghe", "metric": "listening", "need": 4, "d": "kho" }
  ],
  "lessons": []
}
```
Chỉ số hợp lệ cho `metric`: `days`, `reviews`, `games`, `grammar`, `listening`, `reading`, `lr`, `speak`, `words`, `pron`, `ipa`, `boss`, `allq`. Độ khó `d`: `de`, `vua`, `kho`, `tt` (thưởng cố định theo bảng `WEEKLY_REWARD`, hết Chủ nhật tự quay về mặc định).
