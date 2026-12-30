# Nhật ký thay đổi

Chi tiết từng bản ở `docs/PLAN.md` (mục "Đã xong"); đặc tả ở `docs/SPEC.md`.

## 3.34.1 · 2026-12-30

- Lưu thưởng Solo và PvP ngay khi phân thắng thua. Thắng Solo trong 12 lượt thưởng mỗi ngày luôn có đồ ăn, có thể nhận thêm nước. Hiện tổng trước và sau theo từng loại trong túi.
- Sửa hiệu ứng đòn đánh PvP. Giá hàng bán bằng vàng hoặc kim cương tăng 50%, làm tròn lên. Nền miễn phí và món chỉ tự nấu giữ nguyên.

## 3.34.0 · 2026-12-30

- Chọn linh thú Hôm nay để luyện cùng trong Phiêu lưu và Thủ thành. Trận đủ điều kiện có dòng EXP riêng cho thú. Thảo nguyên hiển thị cấp và EXP thực nhận, báo khi cần chăm thú.
- Bản đồ cho xem trước đối thủ và Band ở ba bãi săn. Kỹ năng Solo có hồi chiêu, trạng thái và hiệu ứng theo hệ.
- Chạm luống để cuốc, gieo và tưới. Giao 3 rau củ mỗi ngày để nhận hạt và mở thêm 4 luống trong ba lần đầu. Đến Đồi cỏ, cắt cỏ, dụ bê tại Bãi bê rồi về Chuồng bò để nuôi và lấy sữa.
- Chỉnh cảnh vật và giao diện ba game, sửa va chạm khi qua cầu ván.

## 3.33.0 · 2026-12-30

- Luân phiên 7 mục tiêu ngày, 6 mục tiêu tuần và 3 thử thách. Ưu tiên kỹ năng trọng tâm, giữ kế hoạch tuần đã nhập và ghi nhận thưởng một lần theo kỳ.
- Thẻ Đọc, Nghe, Nói mở đúng bài gợi ý, có nhãn ôn lại khi hết bài mới. Thẻ Ngữ pháp hiện chủ đề trong ngày. Thời lượng Nói theo Part khớp với điều kiện tính lượt.

## 3.32.1 · 2026-12-27

- 😊 **Khôi phục đầy đủ Mắt, Lông mày, Miệng & Biểu cảm cho toàn bộ Nhân vật 3D Starglade (`js/sg/pilot-face.js`, `js/sg/pilots.js`, `js/speak-avatar3d.js`):**
  - Dựng lại cơ chế shader 2 lớp chuẩn của `starglade-astra` (`uFeatures` CanvasTexture atlas + `onBeforeCompile` fragment shader với `uParts`/`uLook`) bị `GLTFExporter` bỏ qua khi xuất `.glb`, áp dụng cho cả 11 Lữ khách (`sola`, `kiri`, `tavi`, `vela`, `luma`, `tarn`, `ossa`, `eira`, `rook`, giữ nguyên mặt nạ 3D của `orro`/`brin`).
  - Tự động **chớp mắt (`blink`)**, đổi biểu cảm theo hành động chiến đấu/di chuyển (`grit`/`watch`/`wince`/`proud`), và **nhép miệng 4 mức + liếc mắt đồng bộ giọng đọc TTS** ngay cả khi offline ở Phòng Luyện Nói 3D (`Thầy Rook`, `Cô Eira`, `Sola`, `Tavi`).
  - Khai báo `./js/sg/pilot-face.js` vào `sw.js` (`ielts-v215`), đồng bộ tài liệu & trạng thái ViePilot (`TRACKER.md`, `HANDOFF.json`, `ROADMAP.md`, `README.md`).

## 3.32.0 · 2026-12-26

- 🌸 **Nhân vật Live2D từ `Aura_assistant` cho Phòng Luyện Nói (`js/speak-live2d.js`, `js/speak-avatar3d.js`, `app.js`, `styles.css`):**
  - Tích hợp 3 gia sư Live2D (**Haru 🌸 · UK**, **Hiyori 💖 · US**, **Shizuku ✨ · UK**) tải lười PIXI + Cubism Core chỉ khi mở tab `💬 Nói`, vẫn giữ tùy chọn nhân vật 3D (**Thầy Rook 3D**, **Sola 3D**).
  - **Lip-sync miệng thật (`ParamMouthOpenY`)** khớp biên độ giọng đọc Neural HD (`onSpeechLevel`), đảo mắt theo con trỏ (`focus`), gật đầu mỉm cười khi lắng nghe micro và biểu cảm vui mừng khi phát âm chuẩn ≥ 80%.
  - Tự động fallback tức thì về nhân vật 3D cục bộ khi mất mạng hoặc lỗi CDN; nâng khung sân khấu bán thân (`240px` mobile / `310px` desktop). Các bản vá `ielts-v213` (mở CSP Live2D/WASM trên Vercel) và `ielts-v214` (vendor SDK Live2D cục bộ + timeout tải model).

## 3.31.0 · 2026-12-26

- 🗣️ **Phase 46 — Phòng Luyện Nói 3D & Chẩn Đoán Phát Âm Sai (`js/speak-avatar3d.js`, `js/speak-diag.js`, `js/speech.js`, `app.js`, `styles.css`):**
  - **Nhân vật 3D Giám khảo / Coach (`js/speak-avatar3d.js`):** Tái sử dụng `Three.js` + 4 nhân vật 3D (`Cô Eira · UK`, `Thầy Rook · IELTS`, `Sola · US`, `Tavi · AU`) từ `assets/sg/pilots/*.glb`, đồng bộ chuyển động & vòng sóng âm theo biên độ giọng Neural HD (`onSpeechLevel`) và micro người học (4 trạng thái: *Idle · Speaking · Listening · Celebrate*), tự fallback 2D nhẹ nếu máy yếu.
  - **Micro kép (`dualCapture` trong `js/speech.js`):** Hợp nhất **Ghi âm nghe lại + Chuyển chữ thời gian thực + Thanh sóng âm mic** vào 1 nút bấm duy nhất.
  - **Bộ chẩn đoán phát âm sai (`js/speak-diag.js` + `tests/speak-diag.mjs`):**
    - Thêm tab **🎯 Shadowing & Sửa lỗi**: căn chỉnh từng từ (LCS), tô màu 🟢 Chuẩn / 🟡 Thiếu âm cuối / 🔴 Đọc sai thành từ khác, bắt 6 nhóm lỗi phát âm người Việt (`ending sounds`, `/θ, ð/`, `/ʃ, tʃ/`, nguyên âm dài/ngắn, `/r, l/`, phụ âm cụm), chạm từng từ để nghe mẫu và nhảy 1 chạm sang **Khẩu hình 3D (`ipa3d.js`)**.
    - Tự động phân tích bài nói tự do Part 1/2/3/Gói mẫu: tốc độ nói (WPM), từ ngập ngừng, từ lặp và gắn cờ từ nghi ngờ phát âm chưa rõ (`confidence < 74%`).
    - Nâng cấp tab **🗣️ Phát âm** chỉ rõ lỗi cụ thể + nút mở Khẩu hình 3D tương ứng.
  - Bố cục Studio 2 cột (nhân vật 3D ghim bên trái trên Desktop ≥960px, gọn trên Mobile). `ielts-v211`.

## 3.30.2 (`ielts-v210`) · 2026-12-25

- 📐 **Bố cục Workbook đa thiết bị chuẩn IELTS CBT (`js/wb45-practice.js`, `js/b45-workbook.js`, `styles.css`):**
  - Tự động tách **Bài đọc / Hình minh họa** (`.wb-pane-read`) khỏi **Câu hỏi & Phiếu làm bài** (`.wb-pane-tasks`) trên toàn bộ 45/60 trang có tài liệu đọc hoặc biểu đồ — khắc phục triệt để lỗi câu hỏi đè lên trên làm bài đọc tụt xuống giữa/đáy trang.
  - **Desktop & Tablet ngang (`≥ 960px`):** Mở rộng bố cục chia **2 cột song song** (cột trái bài đọc ghim cố định cuộn riêng, cột phải câu hỏi cuộn riêng).
  - **Điện thoại & Tablet dọc (`< 960px`):** Bài đọc luôn đặt lên đầu với khung giấy tách biệt + thanh chuyển nhanh ghim trên đầu (`📑 Đọc + Làm bài` · `📖 Bài đọc` · `✏️ Câu hỏi`), đưa nút `Chấm bài` lên thanh tiến độ trên cùng và thu gọn ô `Ghi chú`. `ielts-v210`.

## 3.30.2 (`ielts-v209`) · 2026-12-25

- 📘 **Workbook Band 4–5 điện tử hoàn chỉnh (`js/b45-workbook.js`, `js/wb45-practice.js`, `js/wb45-text1/4/7/10.js`, `js/wb45-reference.js`):**
  - Chuyển toàn bộ **10 Unit / 60 trang bài tập** từ ảnh quét sang văn bản điện tử tương tác (chạm tra từ từng chữ, chỉnh cỡ chữ A−/A+, làm bài trực tiếp dưới từng câu hỏi, tự động lưu nháp & chấm điểm 1.204 ô tự chấm + 101 ô đối chiếu).
  - Tích hợp **Lời thoại (22 track)** và **Đáp án (10 Unit)** dạng văn bản (`js/wb45-reference.js`), đồng bộ cùng trình phát Track 01–23.
  - Cắt riêng **26 hình minh họa / biểu đồ / sơ đồ** vào `assets/workbook45/figures/` (`tools/crop-workbook45-figures.mjs`); bản build production bỏ qua ảnh trang nguyên để giảm dung lượng gói phát hành.
  - Vá lỗi dựng `<select>` cho câu hỏi chọn nhiều đáp án (`~`, trang 27, 31, 32, 38, 39) và mở rộng kiểm thử `tests/b45-workbook.mjs`, `tests/band45.mjs` (60/60 trang đạt trên Chrome 390×844). `ielts-v209`.

## 3.30.2 · 2026-12-24

- 🎁 **Noel lan sang các màn hub:** nút chính đỏ có tuyết phủ và khung trang trí giờ có ở Hôm nay, Trò chơi, Luyện tập, Kho bài, Cài đặt (thẻ có sọc kẹo; ô game, thẻ kho bài, thẻ đấu trường có viền trên đỏ/xanh thông xen kẽ như hộp quà). Ôn tập, bên trong bài học, `zen` và lớp phủ giữ nguyên. Thanh bên máy tính đổi biểu tượng thành 🎄. `ielts-v207`.

## 3.30.1 · 2026-12-24

- 🎅 **Noel đậm hơn, vẫn yên khi học:** thanh tab có sọc kẹo đỏ-trắng, tab đang chọn màu đỏ; nút chính đỏ có tuyết phủ viền trên; khung `.card`/`.hero` có sọc kẹo mảnh (chỉ ở màn yên, màn học giữ nguyên); mũ Noel trên nhân vật ở màn bảo vệ bản quyền; thêm **cây thông Noel + ông già Noel vẫy tay** (SVG, đèn nhấp nháy nhẹ) ở đầu trang Hôm nay. `ielts-v206`.

## 3.30.0 · 2026-12-24

- 🎄 **Trang trí Noel (`js/xmas.js`, `styles.css`, `app.js`):** tuyết rơi thưa (canvas, 22 bông trên điện thoại), dải đèn mảnh dưới thanh tiêu đề, mũ Noel nhỏ trên biểu tượng trang Hôm nay và lời chúc có thể đóng (ẩn đến hết ngày). Tự bật 01/12 → 05/01 theo giờ máy, tự tắt sau đó.
  - **Không ảnh hưởng việc học:** chỉ hiện hiệu ứng ở trang Hôm nay; vào bài, Ôn tập, Trò chơi, Luyện tập, Kho bài, Cài đặt, chế độ `zen`, Pomodoro, Hình nền, Từ điển, màn chào lần đầu thì tuyết và đèn tự tắt. Lớp phủ nằm dưới nội dung, `pointer-events:none`, dừng khi tab ẩn, tôn trọng `prefers-reduced-motion` và tiết kiệm dữ liệu. Không âm thanh, không cộng EXP/vàng/chỉ số.
  - **Công tắc:** Cài đặt → Hồ sơ, Học tập & Giọng đọc → `🎄 Trang trí Noel` (`meta.settings.xmas`: `auto` mặc định | `off`), không cần migration.
  - Thêm `tests/xmas.mjs`; `sw.js` → `ielts-v205`, thêm `js/xmas.js` vào `ASSETS`.

## 3.29.0 · 2026-12-24

- 📚 **Phase 44 — Lột xác toàn diện phần "Viết từng bước" & Cẩm nang Tổng hợp Trọn bộ 12 Dạng bài IELTS Writing (`7 Task 1 + 5 Task 2`):**
  - **Cẩm nang 12 Dạng bài đầy đủ (`data/writing/formats-t1.json`, `data/writing/formats-t2.json`):** Bao phủ 100% 7 dạng Task 1 (*Line, Bar, Pie, Table, Process, Map, Mixed*) và 5 dạng Task 2 (*Opinion, Discussion, Advantages/Disadvantages, Problem/Solution, Two-Part*). Mỗi dạng có đủ 6 phần chuyên sâu: (1) Nhận diện đề & Chủ đề thường gặp, (2) Cấu trúc bài viết chuẩn 4 đoạn, (3) Cách viết từng phần từng câu + lỗi cần tránh, (4) Cách thành lập câu Band 7.0+ (công thức + ví dụ + phát âm), (5) Cách áp dụng Từ nối & quy tắc dấu câu, (6) 8 Từ vựng cần học gắn Từ loại (`N/V/Adj/Adv`) + Collocation + Lưu SRS & Bài mẫu hoàn chỉnh Band 7.0–7.5 có phân tích, kèm nút nhảy thẳng sang thực hành đúng dạng đó.
  - **Mở rộng kho đề `🧱 Từng bước` từ 16 → 22 đề (`data/writing/build.json`, `js/chart.js`):** Bổ sung thêm 4 đề Task 1 (*Pie Chart, Process Diagram 6 bước, Map 1995→2025, Mixed Bar+Table*) + 2 đề Task 2 dạng *Two-Part Question*, đồng thời nâng cấp `chartSVG()` vẽ trực tiếp cả 7 dạng biểu đồ/quy trình/bản đồ không thư viện ngoài.
  - **Lột xác hướng dẫn trong từng bước viết (`js/write-build.js`):** Mọi đề trong cả 22 đề nay đều có trong từng bước (1→4): hướng dẫn viết từng câu, bảng Từ nối kèm quy tắc dấu câu chạm-là-chèn, Công thức thành lập câu, Từ vựng gắn Từ loại + Lưu SRS, nút **🩺 Soi lỗi đoạn này** kiểm tra Chính tả/Từ loại/Ngữ pháp ngay khi đang viết từng đoạn, và liên kết nhanh mở Cẩm nang & Bài mẫu của đúng dạng đó.
  - **Kiểm thử & Offline PWA:** Thêm `tests/write-formats.mjs`, cập nhật `tests/write-build-play.mjs` (12 Task 1 + 10 Task 2), đồng bộ `sw.js` (`ielts-v204`).
- `ielts-v204`.

## 3.28.0 · 2026-12-24

- ✍️ **Phase 43 — Trung tâm Luyện Viết Chuyên Sâu Task 1 & Task 2 (Band 4.5–5.5 → 7.0+):**
  - **Bộ Soi & Chữa Lỗi Từng Câu (`js/write-doctor.js`, tích hợp vào `js/write-check.js`):** Tự động gạch chân từng câu và chỉ cách sửa chuẩn cho 6 nhóm lỗi trọng yếu của người Việt: **Chính tả & danh từ không đếm được** (60+ cặp hay sai), **Sai Từ loại & Word Formation** (`percent/percentage`, `modal + to-V`, `be + V-base`, `very + V`, `economy growth → economic growth`, `make + O + Adj`, so sánh kép), **Ngữ pháp chuyển ngữ Việt→Anh** (`although… but`, `because… so`, S–V số nhiều, `there is/are`, `a/an`, thừa giới từ), **Cấu trúc câu** (`comma splice`, câu quá dài/cụt, lặp từ), **Văn phong Band 5.0 → 7.0+**, và **Lỗi đặc thù Task 1** (chèn ý kiến cá nhân, `go up/down`); đồng thời tích lũy **Sổ lỗi Viết cá nhân** (`meta.writeErrorLog`).
  - **Trung tâm Luyện Viết 7.0+ 5 tab (`js/write-coach.js`, `data/writing/coach.json`):** Đặt làm cửa vào mặc định của mục **Luyện tập → ✍️ Viết** (giữ nguyên đủ 8 tab Viết hiện có):
    1. **🧭 Lộ trình & Sổ lỗi:** Bản đồ 4 bước chữa bệnh Viết (kết nối toàn bộ các công cụ Viết trong app) + bảng Top 6 lỗi hay mắc nhất của chính người học.
    2. **🩺 Soi & Chữa từng câu:** Dán/gõ bài Task 1 hoặc Task 2, có bài mẫu lỗi Band 5.0 để thử soi, chấm 4 tiêu chí + gửi AI Gemini 1 chạm.
    3. **🧠 Lập ý & Nhóm số liệu:** Task 1 đủ **7 dạng biểu đồ** (công thức Overview 2 ý không số + chiến thuật nhóm Body 1/2 + từ vựng gắn rõ Từ loại N/V/Adj/Adv + khung dàn ý 4 đoạn); Task 2 gồm **12 chủ đề nóng** (2 luồng ý PEEL + 6 từ học thuật kèm Từ loại/Collocation) + **Máy dựng đoạn PEEL 4 câu hỏi** ghép tự động sang Soi lỗi.
    4. **🔄 Dịch Việt→Anh & Nâng 7.0+:** **24 bài Dịch tư duy Việt → Anh học thuật** (chỉ rõ bẫy dịch word-by-word Band 5.0) & **16 bài Chữa lỗi + Nâng Band 5.0 → 7.0+** (có trần EXP ngày nguyên tử).
    5. **⏱️ Phòng thi bấm giờ (20p / 40p):** 12 đề chuẩn Task 1 & Task 2, đồng hồ chia 3 chặng (Lập ý → Viết → Soát lỗi), nhắc Top lỗi từ Sổ lỗi cá nhân trước giờ viết, lưu bài & dọn timer sạch khi chuyển màn.
  - **Kiểm thử & Offline PWA:** Thêm `tests/write-coach.mjs` & `tests/write-coach-play.mjs`, đồng bộ `sw.js` (`ielts-v203`).
- `ielts-v203`.

## 3.27.0 · 2026-12-24

- 🧬 **Khắc phục lỗi Nhiệm vụ Ngữ pháp lặp lại 1 dạng mỗi ngày & Bổ sung hệ sinh thái Tiền tố · Hậu tố · Xác định Từ loại:**
  - **Nhiệm vụ Ngữ pháp hằng ngày xoay vòng 6 chủ đề (`js/grammar-daily.js`):** Thay thế hoàn toàn `GAMES.gquiz` cũ (trước đây chỉ lặp lại đúng 8 câu điền động từ/so sánh mẫu từ `sample-lesson.json`) bằng động cơ xoay vòng tự động theo ngày qua **6 chủ đề** (*Tiền tố & Hậu tố · Xác định Từ loại · Thì & Động từ · Câu phức & Từ nối · Săn lỗi sai IELTS · Hỗn hợp*), trộn đủ **5 dạng bài** (`mcq`, `fill`, `spot`, `sort`, `order`) từ ngân hàng >500 câu (`ch1–ch7`, `affixes.json`, `tests.json`, thẻ SRS cá nhân), kèm bộ nhớ chống lặp 120 câu gần nhất (`meta.gramDaily.seen`) và trần thưởng ngày nguyên tử.
  - **Chương 7 Ngữ pháp nền tảng (`data/grammar/ch7.json` · nâng từ 38 → 42 bài):** 4 bài học mới (`g39`–`g42`, mở trực tiếp từ `g39` qua `openEntry: true` không cần chờ qua 38 bài trước): *Xác định rõ 8 Từ loại & Vị trí trong câu*, *Tiền tố phủ định & đổi nghĩa*, *Hậu tố nhìn đuôi đoán Từ loại + bẫy `-ly`*, và *Biến đổi Từ loại thực chiến IELTS*, mỗi bài kèm SVG trực quan, 10 câu 5 dạng và 16 thẻ game phân loại thần tốc.
  - **Xưởng Học Từ vựng qua Tiền tố, Hậu tố & Từ loại (`js/affix-lab.js`, `data/vocab/affixes.json`):** Mở trực tiếp từ **Kho bài** (`#openAffix`) hoặc từ màn Nhiệm vụ Ngữ pháp, gồm 3 tab: **14 Tiền tố + 16 Hậu tố chia 4 từ loại N/V/Adj/Adv** (120 từ IELTS tách sẵn Tiền tố · Gốc · Hậu tố + nút `🔖 Lưu SRS`), **24 Họ từ trọng tâm IELTS dạng bảng 4 cột N·V·Adj·Adv**, và **36 câu luyện tập 3 chế độ** (cộng nhiệm vụ Ngữ pháp & EXP có trần ngày).
  - **Phân tích Cấu tạo từ & Từ loại rõ ràng trên mọi Thẻ từ vựng (`js/morphology.js`, `js/vocab-card.js`):** Tự động tách `Tiền tố + Gốc + Hậu tố`, gắn nhãn rõ cả tiếng Việt lẫn ký hiệu tiếng Anh (`Danh từ (N)`, `Động từ (V)`, `Tính từ (Adj)`, `Trạng từ (Adv)`, `Giới từ (Prep)`, `Liên từ (Conj)`), ghi rõ vị trí trong câu và cảnh báo bẫy `-ly` trên toàn bộ Ôn tập, Kho bài và Band 4–5 Flashcard.
  - **Kiểm thử & Offline PWA:** Thêm `tests/grammar-morphology.mjs` (unit + toàn vẹn dữ liệu) & `tests/grammar-daily-play.mjs` (Chrome E2E 390×844), cập nhật `tests/grammar-play.mjs` (42 bài), đồng bộ `sw.js` (`ielts-v202`).
- `ielts-v202`.

## 3.26.0 · 2026-12-24

- 🚀 **Phase 41A–41D — Nâng cấp toàn diện Kho bài Band 4–5 lên chuẩn Band 7.0+ (đối chiếu 269 trang 2 PDF gốc Complete IELTS Student's Book & Workbook):**
  - **Xưởng Lập Câu 3 tầng (`js/b45-sentence-lab.js`):** Kết hợp 6 từ loại (`N / V / Adj / Adv / Prep / Conj`) + Collocation Unit → Tầng 1 (Câu đơn chuẩn) → Tầng 2 (Câu ghép/phức: mệnh đề quan hệ, nhượng bộ, phân từ, danh từ hóa) → Tầng 3 (Câu Band 7.0+ giàu sắc thái, hedging & cảm xúc kèm đối chiếu Band 5 → 7.5); bổ sung mục điểm nhấn SB/WB (collocations, `percent/percentage`, so sánh 2 sơ đồ Unit 9, lỗi chính tả/word-formation).
  - **Viết Tự Do (PEEL) & Song song Task 1 + Task 2 cho cả 10 Units (`js/b45-writing-pro.js`):** Mỗi Unit nay luyện đầy đủ cả **Task 1 lẫn Task 2** (giữ đề chính + thêm đề song hành kèm bảng số liệu/dàn bài tương tác/bài mẫu), kèm **Viết tự do theo khung PEEL** (liên kết 5–8 từ vựng chính của Unit) và **hộp nâng cấp bài mẫu chính lên Band 7.5**.
  - **Speaking Studio cho 10/10 Units (`js/b45-speaking.js`):** Tab mới **`🗣️ Nói`** ngay trong mỗi Unit gồm 4 phần: Trọng tâm **Pronunciation** gốc Student's Book (*Sentence stress 1–3, `-ed`, Word stress 1–2, Chunking 1–2, Intonation 1–2*) + cụm tự nhiên/cảm xúc Band 7.0+, **Part 1**, **Part 2 Cue Card** (đồng hồ chuẩn bị 60s + nói 75–120s), **Part 3 Thảo luận**, nhận giọng nói + ghi âm dự phòng, đếm từ Unit đã nói (`matchWord`), nút **Gemini Live Speaking** và dọn micro tự động (`stopB45Mic`).
  - **Trung tâm Reference 4 tab (`speaking-ref.json`, `language-ref.json`, nâng cấp `writing-ref.json`):** Bổ sung trọn bộ **Speaking Reference** (4 tiêu chí FC/LR/GRA/PR + Useful Language), **Language Reference** (Bản đồ 6 từ loại POS, 6 bảng Word Formation, 5 công thức lập câu, quy tắc dấu phẩy & 67 động từ bất quy tắc), và **7 hướng dẫn dạng bài + 8 cặp nâng cấp Band 7.5** cho Writing Reference.
  - **Nâng cấp bộ đánh giá viết cục bộ (`js/write-check.js`):** Tách rõ 4 chỉ số con `TA/TR · CC · LR · GRA`, bổ sung chế độ `mode: 'sentence'`, kiểm tra cấu trúc phức/danh từ hóa/hedging/sắc thái/mạch PEEL và mục tiêu `Band 7.0+` cho Gemini Grader.
  - **Dữ liệu & Offline PWA:** Thêm 22 tệp JSON lazy-load (`u01..u10-pro.json`, `u01..u10-speak.json`, `speaking-ref.json`, `language-ref.json`) + 3 module JS vào `sw.js` (`ielts-v201`), bảo toàn 100% tiến độ `meta['band45']` cũ, bổ sung bộ test `tests/b45-pro.mjs`.
- `ielts-v201`.

## 3.25.1 · 2026-12-24

- 🛠️ **Phase H1 — Vá toàn bộ điểm nóng từ kiểm toán đa AI (`/vp-audit`):**
  - **Sửa lỗi sập (`CRITICAL`):** Export `SKIP_WORDS` từ `js/srs.js` và import vào `app.js` để vá `ReferenceError` khi mở trò chơi `cmatch` (*Ghép collocation*).
  - **Bảo vệ thưởng & dữ liệu (`HIGH`):** Chuyển `recordSeal()` (`js/anti-cheat.js`) sang `updateMeta()` nguyên tử để chống race condition làm lệch `__seals__` khi `wallet` và `rank` ghi đồng thời; thêm `t.onabort` và tự reset `dbp = null` khi lỗi mở DB trong `js/db.js`.
  - **Ổn định giao diện, Micro & WebGL (`HIGH`):** Bọc `try/finally` trong `render()` (`app.js`) chống kẹt `inert = true`; thêm `cleanupViewTimers()` trong `go()` dọn đồng hồ/MediaRecorder Speaking, `GAMES.tfTimer`, `viewTest.tick`; sửa chữ ký `cardToolsHTML`/`deepCardSectionsHTML` và thoát HTML `deepCard.img` trong `js/band45.js`; dọn sạch `scene.traverse`/`forceContextLoss`/`indoor.dispose`/timers và bỏ cập nhật `shadowMap` thừa mỗi 2 khung trong `js/pet-world.js`; sửa lỗi bỏ qua thanh máu `#wHp` và giới hạn `root.__dbg` cho `localhost` trong `js/world3d.js`.
  - **Chế độ Linh Thú D3 (`js/pet-engine.js`):** Đồng bộ về thiết kế nhẹ nhàng D3 (*không bao giờ chết*, chỉ tụt tâm trạng & `neglected` khi bỏ bê quá 24h; tự hồi phục dịu nhẹ cho thú cũ nếu từng gắn `dead`).
  - **API & Bảo mật Production:** `api/dict.js` chỉ đặt `Cache-Control: s-maxage=86400` khi trả kết quả thành công có dữ liệu (`no-store` khi lỗi/rỗng); gỡ `https://esm.sh` thừa khỏi CSP (`vercel.json`); bảo toàn comment dấu bản quyền tác giả trong `dist/index.html` (`tools/build-protected.mjs`); bổ sung bộ kiểm thử hồi quy `tests/hotfix-h1.mjs`.
- `ielts-v200`.

## 3.25.0 · 2026-12-22

- 🔍 **Tra từ chạm-là-hiện cho toàn bộ Kho bài → Ôn Tập Trung Band 4–5 (`/vp-auto`):**
  - Thêm helper thuần, an toàn XSS [`js/b45-lookup.js`](js/b45-lookup.js) (`wrapEnglish`, `wrapMixed`, `wrapSmart`, `wrapDomLookup`): bọc mọi từ tiếng Anh để chạm tra nhanh, không cắt từ tiếng Việt có dấu, không bọc số thuần hay từ nối tiếng Việt không dấu phổ biến.
  - Phủ **100% nội dung** Band 4–5: cả **10 Units** (Lộ trình chặng từ vựng, danh sách tra cứu từ, Flashcard 4 tầng đã lật mà không vô tình lật ngược thẻ, Lý thuyết & ví dụ Ngữ pháp, bài Đọc + bảng + từ khó + chiến thuật + câu hỏi + giải thích, lời bài Nghe, Đề/Phân tích/Bài mẫu highlight/Checklist/Từ gợi ý trong Writing Studio, câu hỏi & giải thích Boss Fight), **Writing Reference** (*Useful Language* + *Checklist Task 1 & 2*) và **IELTS Practice Test** (4 Listening Sections + 3 Reading Passages).
  - Nâng cấp thẻ nổi từ vựng Unit `.vp-pop` ([`js/b45-vocab-path.js`](js/b45-vocab-path.js)): thêm nút **`🔖 Lưu thẻ ôn`** (0 EXP) & **`📖 Từ điển`**, tự đóng chống chồng chéo với `.tl-pop`.
  - Thêm nút **`🔍 Tra từ`** nhanh trên Hub, Unit, Writing Reference, Practice Test, Flashcard và **`🔍 Tra cụm này`** trong ghi chú highlight bài mẫu Viết; thêm công tắc **`🔒 Chế độ thi (tắt tra từ)`** cho Đọc / Nghe / Practice Test.
  - Khai báo `./js/b45-lookup.js` trong `sw.js` `ASSETS`; thêm unit test `tests/b45-lookup.mjs` và mở rộng Test 9 trong `tests/band45.mjs`.
- `ielts-v199`.

## 3.24.0 · 2026-12-22

- 📘 **Chuyển hóa toàn văn sách điện tử Boost Your Vocabulary · Cambridge IELTS 12 (`/vp-audit`):**
  - Thay thế toàn bộ 12 bài tóm tắt đồng hành bằng **toàn văn 12 Reading Passages** từ PDF gốc 37 trang của tác giả (Đinh Thắng – Dương Nguyễn · IELTS Family), chuẩn hóa tiêu đề, phụ đề, nhãn đoạn `[A]–[I]` và hướng dẫn sử dụng sách từ trang 1–6.
  - Sửa triệt để **25+ lỗi chính tả/OCR** trong PDF gốc (tiêu biểu: `repealing`→`revealing`, `Me wants`→`He wants`, `copipunity`→`community`, `archtophilist`→`arctophilist`, `A massing`→`Amassing`, `surely to much`→`surely be put to much`, `sealed then`→`sealed their`, `founders motto`→`founder's motto`, `(i.,`→`(i.e.,`, `can grew`→`can grow`, `of lack thereof`→`or lack thereof`, 4 lần `modem`→`modern`, `tassel led`→`tasselled`, `has,left`→`has left`, `knock-on t`→`knock-on effect`, `short¬ term`→`short-term`, `1,8`/`4,5`→`1.8`/`4.5`, bổ sung các dấu ngoặc đơn/chấm câu bị thiếu).
  - Nâng cấp **bộ tô sáng 2 lớp** trong `js/boost-cam12.js`: sửa lỗi không khớp cụm động từ/động từ bất quy tắc (`fled`, `brought up`, `carried out`, `picked over`, `resulted in`, `came across`, `took up`, `dealt with`, `fulfillment`…) đảm bảo khớp **100% (450/450)** từ vựng trong toàn văn, và thêm lớp **gạch chân đỏ 570 AWL** trực tiếp trong bài (chạm tra từ điển nhanh, có công tắc bật/tắt).
  - Nâng cấp **🎯 Luyện Reading** từ 96 lên **120 câu hỏi chuẩn IELTS** (**10 câu/Passage**, đa dạng TFNG/YNNG, Multiple Choice, Matching Information, Sentence/Note/Summary Completion, Vocabulary in Context, kèm giải thích dẫn chứng nguyên văn) và bố cục **2 cột sticky** trên màn hình ≥ 820px; viết lại **48 mẫu câu học thuật** lấy trực tiếp từ toàn văn sách.
  - Thêm nghe TTS **từng đoạn / toàn bài tuần tự**, nhảy mượt tới vị trí từ trong bài từ cột từ điển bên phải, và đồng bộ toàn diện Tier 1–2 (`README.md`, `TRACKER.md`, `HANDOFF.json`, `.viepilot/audit-report.md`).
- `ielts-v198`.

## 3.23.1 · 2026-12-22

- 🔬 **Kiểm định học thuật & nâng cấp Boost Your Vocabulary · CAM 12 (`/vp-audit`):**
  - Hiệu đính toàn diện ngữ cảnh, từ loại (POS), phiên âm IPA và nghĩa tiếng Việt cho các từ dễ gây hiểu nhầm theo đúng ngữ cảnh bài đọc gốc: `brain stem` (bổ sung *thân não* bị thiếu ở T2–P3), `bring up` (vận chuyển lên cao, bỏ nghĩa *nuôi nấng*), `compensation` (lương thưởng CEO, bỏ nghĩa *tiền bồi thường*), `dull` (thời tiết âm u, bỏ *boring*), `dimension` (kích thước đo đạc), `dignify` (tôn vinh, bỏ *distinguish*), `boil` (đun sôi khử trùng, bỏ *wash*), `profit` (lợi nhuận, tách khỏi *revenue*), `fund` (danh từ *quỹ*), `standard` (tính từ), `exotic` (loài ngoại lai), `resonate`, `pick over`, `irrelevant`, `generalize`, `cure`, `spread`, và bổ sung 4 từ in đậm bị sót (`celebrate`, `convey`, `pleasure`, `purpose`) → tổng **450 từ trọng tâm**.
  - Bổ sung danh sách **từ học thuật AWL (570 Academic Word List)** cho cả 12 bài đọc với mục thu gọn chạm-tra trực tiếp trong tab **📖 Đọc & Dịch từ**.
  - Nâng cấp hệ thống bài tập **🎯 Luyện Reading** từ 72 lên **96 câu hỏi** (**8 câu/Passage** × 12 bài, bổ sung 24 câu Paraphrase / Inference / Từ vựng theo ngữ cảnh kèm giải thích dẫn chứng).
  - Bổ sung khẳng định hồi quy chống lỗi ngữ nghĩa/từ loại vào `tests/boost-cam12.mjs` và cập nhật `tests/boost-cam12-play.mjs`.
- `ielts-v197`.

## 3.23.0 · 2026-12-22

- 🐛 **Sửa lỗi khởi động `boot()` (`app.js`, gộp từ `v3.22.2`):** chỉ ghi cờ `seeded` và `sampleV2` khi `fetch('./data/sample-lesson.json')` trả `r.ok` và `importLesson(...)` thành công; giữ nguyên dữ liệu người học khi thử lại lúc có mạng. Thêm kiểm thử hồi quy `tests/boot-sample-play.mjs`.
- ✍️ **Writing Task 1 — 2 đề mẫu từ DOCX (`js/chart.js`, `js/write-build.js`, `data/writing/build.json`, `data/writing/daily.json`):**
  - Hỗ trợ vẽ **bảng số liệu (`kind: 'table'`)** và tự nới lề trục trái cho biểu đồ cột giá trị lớn (`k£`).
  - Hiển thị thêm 2 mục thu gọn ngay trên ô viết: **🧩 Mẫu câu & Cấu trúc ăn điểm** (chạm chèn khung, `🔊 Nghe mẫu`) và **📚 Từ vựng trọng tâm của đề** (`🔊 Nghe`, `🔖 Lưu` vào kho ôn, không cộng EXP), kèm `stepFrames`/`stepPhrases` riêng theo từng đề và ghi chú `dataNote`.
  - Thêm `wb1-consumer-2010` (*Chi tiêu hàng tiêu dùng · Pháp & Anh 2010*, Bar chart, hiệu đính số liệu UK Perfume `~£190,000` / *just under £200,000*), `wb1-health-2002` (*Chi tiêu cho y tế tại 5 quốc gia 2002*, Table), và **Ngày 15–16** trong tab **Luyện viết hằng ngày**.
- 📘 **Boost Your Vocabulary · CAM 12 (`js/boost-cam12.js`, `data/boost-cam12/`):**
  - Thêm vào **Luyện tập › 📖 Đọc**: **4 Test · 12 bài đọc đồng hành tự biên soạn · 445 từ vựng học thuật** (giữ nguyên tinh thần sách Đinh Thắng – Dương Nguyễn · IELTS Family, không chép nguyên văn bài đọc Cambridge 12), **48 mẫu câu học thuật** và **72 câu Reading** (`tfng`/`mcq`/`fill`).
  - 4 tab mỗi bài: **📖 Đọc & Dịch từ** (tô sáng từ Boost chạm dịch Việt + đồng nghĩa + IPA + `🔊` + `🔖 Lưu`, dự phòng từ điển offline/online, thêm cả bài vào kho ôn SRS `pri: 2`, khung **Dán bài đọc cá nhân** lưu 100% cục bộ IndexedDB), **🔤 Bài tập Từ vựng** (10 câu), **🎯 Luyện Reading** (6 câu + Chế độ thi tắt dịch từ), **🧩 Mẫu câu học thuật** (4 câu thực hành).
  - Siết chống nhận thưởng đôi khi bấm nhanh (kiểm tra `date` trong `updateMeta` và khoá nút ngay) và không làm mất lượt thưởng ngày khi đạt 0 điểm Reading.
- `ielts-v196`.

## 3.22.1 · 2026-12-17

- 🔬 Kiểm toán toàn diện (`/vp-audit`) về mã nguồn, tính học thuật IELTS và bố cục đa thiết bị:
  - **Chuẩn hoá học thuật IELTS Writing**:
    - Sửa lỗi sai số liệu thực tế trong bài mẫu Task 1 (`data/writing/build.json`): `wb1-water` (65 so với 38+26=64 là *slightly more*, không phải *considerably more*) và `wb1-internet` (32% → 60% là *nearly doubling*, không phải *doubling*; 5% → 15% là *remained low, rising modestly*).
    - Sửa sai mốc thời gian dàn ý `t1_energy` (`data/writing.json`): điện mặt trời vượt than trong giai đoạn 2015–2020 (36% vs 32% năm 2020), không phải "sau năm 2020".
    - Bổ sung ghi chú học thuật thì hiện tại hoàn thành bị động (`has been built / converted into`) cho dạng bản đồ *Quá khứ → Now* trong `data/writing/task1-path.json`.
    - Tách rõ bảng tự chấm **TA (Task Achievement)** cho Task 1 và **TR (Task Response)** cho Task 2 (`js/balance.js`, `app.js`), cập nhật trực tiếp bộ đếm từ gợi ý khi đang gõ; nâng cấp `js/write-check.js` kiểm tra riêng cho Task 1 (phát hiện thiếu tín hiệu Overview, cảnh báo dùng ý kiến cá nhân / `In conclusion`).
  - **Nâng chuẩn thời lượng IELTS Speaking Part 2**: mở rộng 4 bài mẫu Part 2 trong `data/speaking/pack.json` từ ~125 từ lên ~180–200 từ (đúng nhịp nói 1,5–2 phút chuẩn phòng thi).
  - **Sửa bố cục đa thiết bị (`styles.css`)**:
    - Sửa lỗi vỡ thanh điều hướng `nav.tabs` trên màn hình dọc rộng (iPad Pro Portrait `1024×1366`, màn hình desktop xoay dọc `1280×1600`, split-screen `900×1200`) bằng cách bỏ ràng buộc thừa `and (orientation:landscape)` khỏi breakpoint `min-width:840px` / `1160px`.
    - Điều chỉnh `.nb-bar` sát đáy (`bottom: 16px`) trên màn rộng `≥840px`, tối ưu lưới `.ex-ladder` (4 cột) và `.ex-themes` (3–4 cột), nâng vùng chạm `.vc-colp` lên `32px`, dùng `80dvh` cho `.nb-pick`.
  - **Tối ưu Sổ tay & Từ điển**: chỉ tra mạng trong Sổ tay khi bấm Enter hoặc nút "Tra mạng" (`seq` chặn ghi đè kết quả cũ), tự dọn cụm gõ dở trong `dictCache` (`js/dict.js`, `js/notebook.js`).
  - **Đồng bộ hồ sơ ViePilot & tài liệu**: cập nhật `TRACKER.md`, `HANDOFF.json`, `README.md`, `SPEC.md`, `PLAN.md`, `audit-report.md`.
- `ielts-v194`.

## 3.22.0 · 2026-12-17

- 🗣️ Cách nói hàng ngày (Kho bài → Cách nói hàng ngày, và tab 🗣️ Cách nói trong danh sách Kho bài): 54 ý, 216 cách nói, 12 chủ đề.
  - Mỗi ý là một bậc thang văn phong: 🛹 tiếng lóng → 😊 thân mật → 🙂 thông dụng → 🎩 trang trọng. Có nghĩa, câu ví dụ kèm nghĩa, ghi chú (idiom, Anh-Anh/Anh-Mỹ, nên tránh khi nào) và mẹo dùng trong IELTS.
  - Lọc theo văn phong, tìm theo tiếng Anh hoặc tiếng Việt, nghe phát âm.
  - 🎬 Cảnh phim: mở trang tìm kiếm PlayPhrase.me; ▶ YouTube: mở YouGlish. App không lưu hay nhúng clip phim có bản quyền.
  - Lưu một hoặc nhiều cách nói (tích ô, hoặc Chọn cả ý) thành thẻ ôn và vào thư mục Sổ tay.
  - 🔁 Luyện đổi văn phong: nhìn một cách nói, chọn cách nói cùng ý ở văn phong được hỏi. Không cộng EXP hay vàng.
- Mỗi ngày tự xen vài cách nói ngẫu nhiên (khác ý, trộn văn phong) vào hàng thẻ mới, xếp ngay sau từ 🎯 ưu tiên. Chỉnh số lượng ở Cài đặt → Số thẻ mới (Tắt, 2, 3, 5, 8; mặc định 3).
- Nội dung do app tự biên soạn. Dữ liệu: `data/expressions.json`; thẻ mới có `xday`, `register: slang`; `meta.exprDaily`, `settings.exprPerDay`. Không cần migration.
- Thanh "Đã chọn" của Sổ tay và Cách nói nằm trên thanh tab.
- `ielts-v193`.

## 3.21.0 · 2026-12-17

- ✍️ Tự thêm từ vựng và collocation: form "Thêm từ của tôi" ở Kho bài (nút ＋ Thêm từ vựng/collocation của tôi, nút ＋ Từ ở mỗi bài, nút ✏️ Sửa thẻ ở mỗi từ).
  - Có: từ hoặc cụm từ, nghĩa tiếng Việt, từ loại (n, v, adj…; collocation có dạng cụm adj + n, v + n…), IPA, trình độ A1–C2, văn phong, 2 câu ví dụ kèm nghĩa.
  - Thông tin kèm theo: collocation đi kèm, đồng nghĩa, trái nghĩa, họ từ, cách dùng, dùng trong IELTS, lỗi hay gặp, ghi chú riêng.
  - Nút 🔍 Điền từ điển điền sẵn nghĩa, IPA, từ loại, trình độ, ví dụ (không ghi đè ô đã gõ). Báo khi từ đã có trong kho thẻ.
  - Thẻ mới vào hàng ôn như thẻ khác. Sửa thẻ (kể cả đổi chữ) giữ nguyên tiến độ ôn.
- 📒 Sổ tay từ vựng (Kho bài → Sổ tay từ vựng):
  - Tạo, đổi tên, chọn biểu tượng, xoá thư mục (xoá thì từ về thư mục Chung).
  - Thêm từ bằng ba nguồn: ✍️ tự nhập, 📚 kho hệ thống (thẻ đã có trong app), 🔍 từ điển (16.000+ từ offline, không có thì tra mạng). Chọn nhiều từ một lần.
  - Chuyển từ giữa các thư mục (từng từ hoặc chọn nhiều), bỏ khỏi sổ (thẻ vẫn còn, giữ tiến độ). Nút 📒 Lưu vào sổ tay ở mỗi từ trong Kho bài.
  - Học riêng một thư mục: Học thẻ, Bài tập, Nghe viết.
  - 🎯 Ưu tiên ôn: đánh dấu từng từ, nhiều từ hoặc cả thư mục; phần Ôn tập cho các từ này lên đầu (thẻ đến hạn và thẻ mới học trước; từ ưu tiên sắp đến hạn trong 2 ngày được ôn sớm).
- Dữ liệu: chỉ thêm trường mới (`nb`, `nbAt`, `focus`, `mine` trên thẻ; `meta.nbFolders`), không cần migration, không đụng dữ liệu cũ. Không cộng EXP hay vàng khi thêm từ.
- `ielts-v192`.

## 3.20.0 · 2026-12-17

- ⚔️ Chơi giải trí (Thế giới 3D) đánh ngay trên bản đồ: nút ĐÁNH là đòn đánh thường của Lữ khách, nút Q W E là chiêu, không còn mở bảng câu hỏi che màn hình.
  - Đòn đánh thường theo chỉ số Starglade của từng nhân vật: tầm đánh (range), nhịp đánh (attackSpeed), thời gian vung (windup). Sola đâm thương tầm trung, Kiri và Tarn chém cận chiến, Brin và Orro nện, Tavi bắn pháo hiệu, Vela ném vòng, Luma phóng phi tiêu.
  - Hiệu ứng từng chiêu theo thông số effect của Starglade: bán kính và độ trễ vòng phép, số nhịp tia, ba lông vũ xoè của Orro, vòng bay về của Vela, xoáy kéo quái của Brin, chuông rơi, bẫy tơ giữ chân, chiêu nhảy (nhân vật bật lên rồi đáp). Tavi E và Vela E là chiêu nhảy làm choáng; Tavi R là ba quả pháo nổ dọc đường.
  - Nút chiêu có vòng hồi chiêu và số giây; R sáng lên khi đủ ◆◆◆.
  - Câu hỏi nằm trong khung nhỏ phía trên, trận đấu hiện ở nửa dưới (thấy quái và thanh máu trên đầu quái). Quái đánh trả theo nhịp.
  - Đánh thường và Q W E chỉ đưa quái về 30% máu; muốn hạ gục (và nhận thưởng) phải trả lời đúng: mỗi câu đúng tự tung một chiêu, đủ ◆◆◆ thì R.
  - Đi xa quá 11 m là rời trận.
- `ielts-v191`.

## 3.19.0 · 2026-12-17

- 🎮 Chơi giải trí (Thế giới 3D): bỏ thanh chiêu và ⚡ Năng lượng trong trận để người học tập trung vào câu hỏi. Mỗi câu trả lời đúng tự tung một chiêu ngẫu nhiên (Q, W hoặc E) của Lữ khách, kèm hiệu ứng và tác dụng (làm chậm, khiên, lướt né, hồi máu); đủ ◆◆◆ thì câu đúng tiếp theo tung chiêu R.
- Sát thương vẫn tính theo câu trả lời đúng như chế độ học 4 kỹ năng; thưởng không đổi.
- `ielts-v190`.

## 3.18.0 · 2026-12-17

- 🎴 Icon chiêu thật của Starglade: 4 nút kỹ năng (Chơi giải trí) và thanh chiêu trong trận dùng icon Q W E R cắt từ `art/start/moves.webp` và `flight.webp` của Starglade (`assets/sg/skills/<id>.webp`).
- ⚔️ Bộ chiêu đúng của từng Lữ khách theo dữ liệu Starglade (Kiri: Lưỡi Gió, Gió Ngược, Vượt Sườn Núi, Phá Bão; Tavi: Pháo Hiệu…; Luma có chiêu R hồi máu Cánh Én Về Nhà).
- 🧭 Lữ khách mở khoá theo cấp bậc IELTS: Sola có sẵn, Kiri bậc Học việc từ vựng (Band 2), Tavi Band 3, Vela 3.5, Luma 4, Tarn 4.5, Brin 5, Orro 5.5. Không còn mua bằng vàng; Lữ khách đã mua ở bản cũ vẫn giữ.
- Thế giới 3D › Cài đặt có hàng "🧭 Lữ khách" để đổi nhân vật (thế giới tải lại với Lữ khách mới). Thảo Nguyên dùng cùng luật mở khoá, thẻ Lữ khách có icon 4 chiêu.
- `ielts-v189`.

## 3.17.0 · 2026-12-17

- 🎮 Thế giới 3D › Chơi giải trí dùng bộ chiêu Q W E R của Lữ khách Starglade (8 Lữ khách, mỗi người 4 chiêu riêng: Sola có Tia Lumen, Mặt Trời Ban Trưa, Lướt Sáng, Giáo Bình Minh…).
  - Trả lời đúng câu từ vựng nạp ⚡ Năng lượng (tối đa 5); Q tốn 1, W và E tốn 2, có thời gian hồi chiêu như Starglade.
  - Đủ 4 câu đúng trong trận mở chiêu R (tuyệt kỹ): tia lớn, đập vòng hay nhảy bổ, quái choáng bỏ lượt phản công.
  - Hiệu ứng chiêu: làm chậm (đòn phản công yếu đi), khiên chặn trọn một đòn rồi nổ trả, lướt né đòn kế tiếp và câu đúng sau chắc chắn chí mạng, vòng hồi máu.
  - Ngoài bản đồ, cụm nút kỹ năng đổi thành Q W E R của Lữ khách; chạm để xem chiêu.
  - Không có chiêu nào tự cộng điểm: Năng lượng chỉ đến từ câu trả lời đúng, EXP vẫn tính theo số câu đúng.
- `ielts-v188`.

## 3.16.1 · 2026-12-16

- 🔇 Sửa: bài nghe không còn đọc tiếp sau khi rời trận, trả lời xong hoặc trận kết thúc (Thế giới 3D, Thảo Nguyên, Đấu PvP).
- 🎮 Cài đặt Thế giới 3D: "Kiểu chơi" lên đầu, đổi tên "📚 Học 4 kỹ năng" / "🎮 Chơi giải trí", các nút xuống dòng trên màn hình hẹp (trước đây nút Giải trí bị đẩy ra ngoài).
- ⚔️ Nút Đánh mới: to hơn, biểu tượng hai thanh kiếm vẽ SVG, vòng sáng nhấp nháy; đổi màu xanh khi là nút Nói / Chơi.
- `ielts-v187`.

## 3.16.0 · 2026-12-16

- 🐾 **Linh Thú 3D đúng loài**: 20 loài có dáng 3D riêng khớp tranh (gà sét vẫn là gà sét trong Thảo Nguyên). Linh Thú hoang trong trận cũng là 3D.
- ✨ Màn tải mới cho cả 3 trò chơi 3D.
- `ielts-v186`.

## 3.15.0 · 2026-12-16

- 🪜 **Thảo Nguyên mở rộng phía Bắc**: leo cầu thang đá qua 4 tầng vách đất lên cao nguyên sinh tự động có núi, đỉnh tuyết, sông, suối, bãi đá qua sông, bậc thang lên đỉnh.
- 🌦️ Thời tiết cho Thảo Nguyên (ô thời tiết trên thanh trên cùng).
- `ielts-v185`.

## 3.14.0 · 2026-12-16

- ⛰️ **Thế giới 3D rộng gấp ba**: hai cao nguyên sinh tự động theo từng người học, có núi, đỉnh tuyết, sông uốn khúc, suối, bậc thang đá leo lên đỉnh, cầu và bãi đá qua sông, thêm quái ở cao nguyên.
- 🌦️ **Thời tiết**: nắng, mây, mưa, giông có chớp, tuyết, sương mù, gió lá, đổi theo vùng.
- `ielts-v184`.

## 3.13.0 · 2026-12-16

- 🤖 **Thủ Thành 3D**: quái là Quân đoàn Starglade phe Ember (lính cận chiến, pháp sư, cỗ máy công thành, hộ vệ khổng lồ làm boss), chạy, đánh, trúng đòn, ngã có hoạt ảnh riêng. Chỉ số quái không đổi.
- `ielts-v183`.

## 3.12.0 · 2026-12-16

- 🌾 **Thảo Nguyên**: làng dựng lại bằng công trình Starglade (Trạm Linh Thú mái vòm, nhà kính, tháp, quả cầu bốn mùa, đèn quanh quảng trường). Trận Linh Thú có chiêu theo hệ đẹp hơn; linh thú Starglade ra đòn và trúng đòn có động tác riêng.
- `ielts-v182`.

## 3.11.0 · 2026-12-16

- 🏙️ **Thế giới 3D**: làng dựng lại bằng công trình Starglade (mái vòm, tháp, quả cầu thiên văn, đèn), đèn dọc đường lên bắc, cổng vòm vào Rừng Trúc Sương. NPC là Lữ khách Starglade. Đòn đánh, tuyệt kỹ, phản công của quái và boss có hiệu ứng mới.
- `ielts-v181`.

## 3.10.0 · 2026-12-16

- ✨ **Hiệu ứng chiêu thức mới** (dùng chung): vòng phù văn, cột sáng, sét, gai băng, nổ lửa, khiên, vệt hạt.
- 🏰 **Thủ Thành 3D**: rừng Starglade bao quanh sân, hoa cỏ, đèn dọc đường; tháp bắn đẹp hơn. Quái có kỹ năng: Pháp sư dựng khiên, Sát thủ lướt, Chiến binh hồi máu; Boss dậm đất làm choáng tháp, gọi đệ, cuồng nộ. Bảng câu hỏi mang nền rừng.
- `ielts-v180`.

## 3.9.0 · 2026-12-16

- 🦊 **Thảo Nguyên**: Linh Thú đồng hành từ cấp 3 mang dáng linh thú Starglade theo hệ (Hồ Linh Lam, Quy Hoa Thạch, Sư Vương Tử Tinh), loài và chỉ số giữ nguyên. Quảng trường có ba linh thú này dạo chơi.
- `ielts-v179`.

## 3.8.0 · 2026-12-16

- 🏰 **Thủ Thành 3D**: thành chính là Lõi Tide Starglade, Cổng Quái có hai Trụ Ember canh. Tháp Cung, Băng, Pháo là Pylon và Relay Starglade, mỗi tháp có một Lữ khách canh.
- `ielts-v178`.

## 3.7.0 · 2026-12-16

- 🌌 **Thế giới 3D**: nhân vật chính là Lữ khách bạn chọn ở Thảo Nguyên (cánh và hào quang theo bậc vẫn còn). Cây Starglade theo vùng: Làng và Đồng Cỏ xanh mát, Rừng Trúc Sương thông xanh lam, Thành Cổ lá thu, Đền Bóng Tối cây tím và gỗ đổ.
- `ielts-v177`.

## 3.6.0 · 2026-12-16

- 🌌 **Thảo Nguyên Linh Thú theo phong cách Starglade**: rừng cây Ash, Fir, Larch, Rowan; bụi hoa, dương xỉ, lau sậy quanh hồ; đá và pha lê trên bậc thang. Lá rung theo gió, cỏ rạp khi nhân vật đi qua.
- 🧭 **Lữ khách**: 8 nhân vật chibi 3D có hoạt ảnh đi, chạy, đánh. Sola miễn phí, các bạn khác mở khoá bằng vàng (chạm thẻ tên góc trên trái). Dân làng cũng là nhân vật chibi mới.
- ⚙️ Tự chọn mức chất lượng theo máy và tự hạ khi giật (dưới 30 khung/giây).
- Bộ chuyển đổi tài nguyên Starglade ở `tools/starglade/`.
- `ielts-v176`.

## 3.5.0 · 2026-12-16

- 🗣️ **Nói từ gốc**: lộ trình Speaking mới trong Luyện tập › Nói, 7 chặng × 3 nấc (có câu mẫu → từ khoá → như phòng thi), mỗi chặng 12 màn tự soạn và một bài thi chặng.
  - 🔊 **Words & Chunks**: nói lại 32 câu ngắn dùng được ở Part 1 (nhìn → chỉ nghe → nhớ từ nghĩa tiếng Việt).
  - 🧱 **Short Answers**: chọn câu trả lời đúng (có giải thích lựa chọn sai), xếp cụm thành câu, rồi nói.
  - ➕ **Extend Your Answer**: công thức Trả lời → Lý do → Ví dụ, nói 8 → 12 giây.
  - 🗂️ **Part 1 Topics**: 12 chủ đề × 3 câu liền nhau, 10 → 15 giây mỗi câu.
  - 🃏 **Part 2 Cue Card**: 12 thẻ đề, đi từ câu mở đầu → 2 gạch đầu dòng → nói trọn bài 45 → 75 giây; thi chặng có 1 phút chuẩn bị, nói tới 2 phút.
  - 💬 **Part 3 Discussion**: 36 câu hỏi ý kiến, từ nối (however, on the other hand, as a result), 15 → 25 giây.
  - 🎓 **Thi thử Speaking**: 3 đề đủ Part 1–2–3.
- Chấm: máy nhận giọng nói của trình duyệt cho biết nghe ra bao nhiêu % từ (cần ≥ 70%), tô xanh/đỏ từng từ; bài tự nói cần đủ giây và đủ số từ. Máy không có nhận giọng nói (hoặc lỗi mạng): tự chuyển sang ghi âm, tính bằng thời lượng nói.
- EXP Nói và vàng chỉ cộng khi xong cả màn hoặc nộp bài thi. Tiến độ lưu ở `meta.speakPath`, không đổi dữ liệu cũ.
- 🧪 `tests/speak-path.mjs` (14 mục), `tests/speak-path-play.mjs` (chơi trên Chrome với micro giả).
- `ielts-v175`.

## 3.4.0 · 2026-12-16

- 🎧 **Nghe từ gốc đủ 7 chặng**: mở thêm 5 chặng, mỗi chặng 12 màn tự soạn theo 3 nấc (nghe có lời → lời ẩn, chạm câu → như đề thật) và một bài thi chặng.
  - 🔘 **Multiple Choice**: gạch lựa chọn người nói đã bỏ rồi chọn; chọn sai có lời giải thích vì sao sai; bẫy “nhắc rồi bỏ”, đổi ý, paraphrase.
  - 🔗 **Matching**: nối người hoặc nơi với danh sách dùng chung, có ý thừa; thi chặng 6 phòng với 7 hoạt động.
  - 🗺️ **Map / Plan Labelling**: 13 sơ đồ tự vẽ (đường phố, công viên, mặt bằng toà nhà), có “You are here” và hướng Bắc; từ chỉ vị trí opposite, between, on the corner, north-west…
  - 🗒️ **Note & Sentence Completion**: 12 bài giảng ngắn (ong mật, núi lửa, rác nhựa…), gõ NO MORE THAN TWO WORDS; thi chặng 8 ô ghi chú.
  - 🎓 **Thi thử Listening**: 3 đề × 4 phần (Part 1 phiếu, Part 2 độc thoại, Part 3 hai sinh viên, Part 4 bài giảng), mỗi phần chỉ nghe 1 lần, bảng “Dạng bạn hay sai” dẫn về đúng chặng.
- 🧪 `tests/listen-path.mjs` thêm kiểm thử chặng 3–7; `tests/listen-path-play.mjs` chơi thêm 1 màn sơ đồ và làm trọn Đề 1 thi thử.
- `ielts-v174`.

## 3.3.0 · 2026-12-15

- 🎧 **Nghe từ gốc · Chặng 2 Form Completion** mở: 12 màn gọi điện tự soạn (đặt phòng, phòng tập, báo mất đồ, khám răng, thuê nhà, giao hàng…) theo 3 nấc: 👀 nghe có lời rồi chọn ô → 🙈 lời ẩn, tự gõ rồi chạm câu, màn nào cũng có bẫy sửa lời (“sorry”, “actually”, “I made a mistake”) → 🎧 như đề thật, có tên đường được đánh vần.
- 🎓 Thi chặng: phiếu đăng ký khoá bơi 9 ô, ONE WORD AND/OR A NUMBER, nghe tối đa 2 lần.
- 🧪 `tests/listen-path-play.mjs` chơi thử chặng 2 trên Chrome 390×844.
- `ielts-v173`.

## 3.2.1 · 2026-12-15

- 🩹 Sửa: **IELTS Practice Test** trong Ôn Tập Trung Band 4–5 không mở được từ v1.98.0 (bấm vào báo lỗi, không hiện 4 phần nghe).
- 👥 Thanh "đang học cùng / lượt truy cập" chỉ hiện **số đo thật** (bỏ số nền 241, số tăng đều theo giờ và số online ngẫu nhiên 3–7). Số online quá 3 phút hiện "—".
- 🔒 Máy chủ: `/api/push` chỉ nhận địa chỉ của dịch vụ push trình duyệt thật, giới hạn 20 lần/10 phút mỗi IP và bắn thử 1 lần/phút; `/api/push-cron` bắt buộc `CRON_SECRET`; `/api/dict` bỏ CORS `*`, chặn trang khác gọi vào.
- 🧹 Xoá `js/sprint.js` và `data/sprint-u14.json` (không còn dùng).
- 🧪 Sửa 10 bộ kiểm thử lỗi thời hoặc chập chờn; `npm run test:all` chạy mọi bộ không cần trình duyệt, `npm run test:play` chạy thêm các bộ chơi thử trên Chrome.
- `ielts-v172`.

## 3.2.0 · 2026-12-15

- 📊 **Task 1 từng bậc** đủ **7 dạng biểu đồ**: thêm Bậc 5 với 6 chặng (Nhận dạng 7 dạng, Biểu đồ tròn, Bảng số liệu, Quy trình, Bản đồ, Biểu đồ kết hợp), tổng 15 chặng. Biểu đồ tròn, bảng, quy trình, bản đồ tự vẽ, số liệu giả định. Sổ tay lên 30 khung câu. Tiến độ cũ giữ nguyên.
- 📝 Tab mới **Task 2 từng bậc**: 9 chặng đủ 5 dạng đề (Opinion, Discussion, Advantages/Disadvantages, Problem/Solution, Two-part question) cùng mở bài, thân bài PEEL, kết bài và chia 40 phút. Đề tự soạn, sổ tay 24 khung câu.
- `ielts-v171`.

## 3.1.1 · 2026-12-15

- 🩹 Sửa bố cục trên điện thoại: danh sách màn ở các trang chặng (Đọc từ gốc, Matching từ gốc, Nghe từ gốc) chia 2 cột đều, tên dài xuống dòng thay vì đẩy cột phải ra ngoài màn hình; hàng nút Từ điển · Hướng dẫn · Cài đặt không còn tràn mép phải (2 nút sau chỉ còn biểu tượng khi màn hẹp).
- `ielts-v170`.

## 3.1.0 · 2026-12-15

- 🎧 **Nghe từ gốc** (Luyện tập › Nghe): lộ trình 7 chặng theo dạng câu hỏi IELTS Listening, giống Đọc từ gốc. Máy đọc hội thoại bằng 2 giọng nam/nữ, có nút 🐢 đọc chậm.
- Mỗi chặng 3 nấc lời bài: 👀 nghe có lời → 🙈 trả lời rồi mở lời, chạm câu chứa đáp án → 🎧 chỉ nghe như đề thật. Gợi ý = nghe lại câu chứa đáp án (mất ★3).
- **Chặng 1 Numbers & Spelling**: 12 màn tự soạn (giá tiền, giờ, ngày, số điện thoại, mã bưu điện, tên đánh vần, bẫy 13/30 và người nói sửa lại số) + thi chặng dạng điền form, nghe tối đa 2 lần.
- `ielts-v169`.

## 3.0.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 8 Thi thử Reading**: 3 đề tổng hợp tự soạn, mỗi đề 1 bài đọc + 13 câu trộn 4 dạng (Headings, T/F/NG, Multiple Choice, Matching Information, Features, Choose TWO, Sentence endings, Note completion), hẹn giờ 20 phút, tự nộp khi hết giờ.
- 📊 Bảng **Dạng bạn hay sai** cộng dồn qua các lần làm đề, bấm vào dạng để quay về đúng chặng ôn lại.
- 🎉 Đủ 8 chặng Đọc từ gốc: từ điền từ đến thi thử, 126 màn luyện + 7 bài thi chặng + 3 đề tổng hợp.
- `ielts-v168`.

## 2.9.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 7 Các dạng còn lại** đủ 18 màn: **Chọn TWO** (chọn đủ 2 trong 5 lựa chọn rồi chạm câu bằng chứng) → **Ghép đuôi câu** (danh sách đuôi dùng chung, mỗi đuôi 1 lần, có đuôi thừa và bẫy sai ngữ pháp) → **Trả lời ngắn** (chạm câu chứa đáp án rồi gõ không quá 3 từ, số không tính là từ).
- 🎓 Thi chặng 7 gồm 3 phần như đề thật: Choose TWO letters (2 điểm) · Sentence endings (ô thả xuống) · Short-answer (gõ chữ).
- `ielts-v167`.

## 2.8.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 6 Multiple Choice (1 đáp án)** đủ 18 màn: gạch 2 lựa chọn sai trước rồi chọn (gạch nhầm đáp án đúng bị nhắc) → bẫy chép chữ (lựa chọn sai dùng y nguyên chữ của bài, có lời nhắc vì sao sai) → kiểu IELTS 2 đoạn, có câu hỏi ý chính / tiêu đề.
- 🎓 Thi chặng 6: 5 câu A–D (nút chọn như đề máy tính), có 1 câu hỏi mục đích của cả bài.
- `ielts-v166`.

## 2.7.0 · 2026-12-15

- 🧩 Matching từ gốc đủ 5 nấc: **Nấc 4 Bốn căn phòng** (4 đoạn, 5 manh mối, có đoạn dùng 2 lần) và **Nấc 5 Vụ án mini IELTS** (5 đoạn như đề thật, bẫy “nhắc lướt”, 1 đoạn không dùng và đoạn đó thay đổi qua từng màn).
- 📖 Đọc từ gốc · Chặng 5 nay có trang riêng: vào luyện 5 nấc (giữ nguyên tiến độ cũ) + 🎓 thi chặng 6 đoạn, 7 câu “Which paragraph contains…? NB You may use any letter more than once”.
- `ielts-v165`.

## 2.6.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 4 True / False / Not Given** đủ 18 màn: chỉ True/False (bẫy trái nghĩa, “not / never”, đổi số, all ↔ some) → thêm Not Given (bẫy “trùng chữ nhưng bài không nói”, lời nhắc riêng khi chọn FALSE cho câu bài im lặng) → kiểu IELTS 2 đoạn 5 câu.
- True / False phải chạm câu bằng chứng; Not Given thì không cần.
- 🎓 Thi chặng 4: 5 câu TRUE/FALSE/NOT GIVEN + 2 câu YES/NO/NOT GIVEN về ý kiến tác giả.
- `ielts-v164`.

## 2.5.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 3 Matching Features** đủ 18 màn: chọn người rồi chạm động từ tường thuật (says, argues, found, warns…) → 3 người, chọn người rồi chạm câu bằng chứng (có người dùng 2 lần) → kiểu IELTS 4 người/tổ chức, đoạn văn dài, có bẫy “người nhắc cùng chủ đề nhưng không nói ý đó”.
- 🎓 Thi chặng 3: 5 người/tổ chức, 7 câu, “NB You may use any letter more than once”.
- `ielts-v163`.

## 2.4.0 · 2026-12-15

- 📖 Đọc từ gốc · **Chặng 2 Matching Headings** đủ 18 màn: chạm câu chủ đề (đầu đoạn, cuối đoạn, sau “However”) → tìm câu chủ đề rồi chọn 1 trong 3 tiêu đề (bẫy “quá hẹp” có lời nhắc riêng) → nối 4 đoạn với 6 tiêu đề, tiêu đề đã dùng bị mờ.
- 🎓 Thi chặng 2: 5 đoạn, danh sách 7 tiêu đề (List of Headings), chọn bằng ô thả xuống như đề máy tính.
- Bộ máy chung của Đọc từ gốc nay chơi được mọi dạng: danh sách lựa chọn dùng chung của màn, gạch đáp án sai, chọn nhiều đáp án, thi chặng nhiều phần.
- `ielts-v162`.

## 2.3.0 · 2026-12-15

- Luyện tập → Đọc: thẻ 🧩 thay bằng **📖 Đọc từ gốc**, lộ trình 8 chặng theo dạng câu hỏi Reading (Gap Filling → Matching Headings → Matching Features → True/False/Not Given → Matching Information → Multiple Choice → các dạng còn lại → Đề tổng hợp). Matching từ gốc thành chặng 5, giữ nguyên tiến độ.
- **Chặng 1 Gap Filling** đủ 18 màn: chọn từ trong hộp → đoán loại từ rồi chạm vào từ trong bài → tự gõ theo luật "NO MORE THAN TWO WORDS AND/OR A NUMBER" (báo rõ quá số từ hay sai chính tả).
- **🎓 Thi chặng**: 6 chỗ trống đúng format IELTS, không gợi ý, không tra từ khi làm; đúng từ 4/6 là "✅ Đã có kỹ năng". EXP Đọc và vàng chỉ cộng khi xong màn hoặc nộp bài.
- `ielts-v161`.

## 2.2.0 · 2026-12-15

- Luyện tập → Đọc: thêm **🧩 Matching từ gốc**, game thám tử làm quen dạng Reading Matching Information cho người mới (band 2–4). 18 màn tự soạn chia 3 nấc: săn từ đồng nghĩa → loại manh mối + câu bằng chứng → chọn đoạn A/B + câu bằng chứng. Mỗi manh mối tối đa 3★, lời giải tiếng Việt chỉ rõ cặp từ đồng nghĩa. Thưởng EXP Đọc và vàng chỉ khi xong cả màn.
- **Tra từ chạm-là-hiện**: bật 🔍 Tra từ trong màn để chạm vào từ bất kỳ, xem nghĩa, IPA, nghe và lưu vào thẻ ôn. Tra từ không cộng điểm.
- `ielts-v160`.

## 2.1.2 · 2026-12-15

- Sửa: khung "Nội dung được bảo vệ bản quyền" không còn tách chữ "Ngày" xuống dòng; tên tác giả một dòng, "IELTS Mỗi Ngày" một dòng riêng. Biểu tượng tấm khiên được thay bằng hình chibi cậu bé ôm chó Shiba (`img/guard-chibi.webp`).

## 2.1.1 · 2026-12-15

- Thẻ tác giả (ảnh, số điện thoại, nút nhóm Zalo) chuyển ra mục "👤 Tác giả & Cộng đồng" ở cuối trang Cài đặt, không còn nằm trong mục con. Mục "Sao lưu, Gói hình & Giới thiệu" chỉ giữ phần giới thiệu và bản quyền.

## 2.1.0 · 2026-12-15

- Thông tin tác giả: ảnh đại diện tròn (`img/author-dhsystem.webp`), tên, DHsystem, số điện thoại 0343019101 và lời mời vào nhóm Zalo cộng đồng để góp ý giúp app tốt hơn mỗi ngày. Mục tác giả trong Cài đặt mở sẵn; World 3D dùng cùng khối giới thiệu.

## 2.0.0 · 2026-12-15

- Luyện tập → Viết: thêm mục **📊 Task 1 từng bậc** (`js/write-t1path.js`, `data/writing/task1-path.json`). 9 chặng chia 4 bậc từ Band 2 lên Band 7: was/were/the → 5 câu đơn giản → nâng cấp từ học thuật → mẹo that of → mở bài và overview → thân bài → chart tăng giảm → câu Band 7 → sửa câu gượng.
- Mỗi chặng: ôn nhanh quy tắc, khung câu liên quan và biểu đồ mẫu, rồi trắc nghiệm, ráp câu và tự viết 1 câu (chấm ngay: thiếu cụm nào, viết hoa, dấu chấm, overview không có số; có câu mẫu để so).
- Câu sai được làm lại ở cuối chặng thay vì mất lượt; sao tính theo số câu đúng ngay lần đầu. Chặng sau mở khi xong chặng trước. Sổ tay 20 khung câu kèm ví dụ và nghĩa.
- EXP Viết và vàng chỉ cộng khi xong chặng (lần đầu thưởng đủ, làm lại thưởng nhỏ). Band 4–5: tab Viết của Unit Task 1 có nút mở lộ trình này.
- Sửa (1.98.1): nút "Gửi tệp qua Zalo" không mở bảng chia sẻ trên Android. Tệp chuyển máy đổi sang .txt (Chrome chặn chia sẻ .json), thử lại không kèm chữ, vẫn lỗi thì tự tải tệp về. Máy nhận đọc cả .txt và .json.

## 1.99.0 · 2026-12-15

- Từ vựng bóc từ bài viết Task 2 của người học ("Children's lives in the past", Unit 2): 48 từ và cụm từ, mỗi từ có nghĩa, phiên âm, từ loại, họ từ, collocation, lỗi hay gặp và 2 câu ví dụ (một câu lấy từ chính bài viết).
- Band 4–5 · Unit 2: thêm nhóm 7 chặng "📝 Từ trong bài viết của bạn", học trước các chặng gốc; thẻ "Việc tiếp theo" ưu tiên nhóm này. Bước 📖 Ngữ cảnh dùng câu trong bài viết của bạn và cho đọc lại cả đoạn.
- Ôn tập hằng ngày: 48 thẻ mới được nạp với ưu tiên cao nhất (`pri: 3`), học trước cả bộ Cork.

## 1.98.0 · 2026-12-14
- **Từ vựng Band 4–5 gắn với bài Đọc, Nghe, Viết, Ngữ pháp của chính Unit**:
  - Mỗi chặng thêm 2 bước: **🧩 Từ loại** (chọn đúng dạng từ trong họ từ cho chỗ trống, hoặc nhận ra từ loại) và **📖 Ngữ cảnh** (điền từ vào câu thật trong bài Đọc / Nghe / bài mẫu Viết / ví dụ Ngữ pháp, rồi đọc lại cả đoạn có từ đó).
  - Thẻ Làm quen hiện họ từ kèm từ loại và câu thật trong Unit có chứa từ.
  - Bài Đọc, lời bài Nghe và ví dụ Ngữ pháp tô xanh các từ vựng của Unit; chạm để xem nghĩa, từ loại, họ từ, nghe phát âm và mức nắm từ.
  - Tab Viết đếm số từ vựng của Unit đã dùng trong bài (mục tiêu ≥ 5) và gợi ý từ nên dùng thêm.

## 1.97.0 · 2026-12-14
- **Từ vựng Band 4–5 thành lộ trình có dẫn dắt**: mỗi Unit chia thành 4–5 chặng ngắn (~7 từ, ~5 phút). Mỗi chặng đi 4 bước: Làm quen → Nhận diện → Nhớ lại → Dùng trong câu. Câu sai quay lại cuối chặng. Học xong chặng thấy ngay số sao, số từ đã nắm (●●○) và phần thưởng nhỏ.
- Trang Band 4–5 có thẻ **"Việc tiếp theo của bạn"** ở đầu trang, mở thẳng chặng cần học. Mỗi Unit hiện số chặng đã xong; tab Từ vựng hiện số từ đã nắm hôm nay.

## 1.96.0 · 2026-12-14
- **Bộ từ bài đọc "Cork" được ưu tiên ôn tập**: 65 từ mới lên đầu hàng thẻ mới ở Ôn tập, theo trình tự bài đọc, trước cả thẻ của Lộ trình học.

## 1.95.0 · 2026-12-14
- **Bộ từ vựng bài đọc "Cork" (Cambridge IELTS 12)**: 65 từ và cụm từ nền tảng (Band 2.0–3.5) tự nạp vào kho thẻ khi mở app. Mỗi từ có nghĩa, IPA, từ đồng nghĩa, cách dùng, ứng dụng trong IELTS, lỗi hay gặp, 2 câu ví dụ có dịch, collocation và họ từ. Thẻ mới kèm bài tập ngay sau thẻ và đưa vào các trò chơi từ vựng.

## 1.92.0 · 2026-12-14
- **Hoàn thiện trọn bộ Đọc & Nghe chuẩn sách Complete IELTS Bands 4–5 (10/10 Units + IELTS Practice Test)**:
  - Đủ 10/10 Units có đủ 6 mục (`Từ vựng · Ngữ pháp · Đọc · Nghe · Viết · Boss Fight`) với **131 câu Reading** (đủ R1 + R2) và **112 câu Listening** nguyên văn sách & Answer Key kèm giải thích tiếng Việt chi tiết.
  - **23 file audio MP3 gốc** từ Class Audio CD1/CD2 nén tối ưu 48kbps mono (`assets/audio/band45/*.mp3`, 31,1 MB) kèm trình phát có nút tua `±5s`, chỉnh tốc độ `0.75×–1.25×` và cache offline theo nhu cầu (`BAND45_AUDIO_CACHE` dùng `serveRange`).
  - **9 hình sơ đồ/bản đồ WebP sắc nét** trích từ sách (`img/band45/*.webp`: sơ đồ trạm đổi pin xe điện & boong tàu U3, bản đồ Sở thú U5, lưu đồ khử mặn U9, ảnh Pompidou & nhà Samoa U10, bản đồ & biểu đồ Practice Test) hỗ trợ chạm phóng to Lightbox.
  - Bổ sung thẻ **🎓 IELTS Practice Test** trọn bộ cuối sách ngay trong Hub Band 4–5 (**40 câu Listening** 4 Sections CD2 Tr 31–34 + **40 điểm Reading** 3 Passages).
  - Hỗ trợ thêm các dạng bài IELTS chuẩn: `ynng` (Yes/No/Not Given), `heading` (Matching Headings), `label` (Labelling a diagram/map), `multi` (Pick from a list), `wordBox`, `table`.

## 1.91.0 · 2026-12-14
- **Band 4–5 có thêm phần Đọc & Nghe**: Unit 1 có bài đọc "Why some cities feel like home" (12 câu: True/False/Not Given, Đoạn nào, điền tối đa 2 từ) và bài nghe 2 phần (gọi điện thuê phòng, giới thiệu khu phố; 10 câu), kèm chiến thuật làm bài và giải thích tiếng Việt cho từng câu.
- Bài nghe phát bằng giọng đọc, chỉnh tốc độ, ẩn lời cho tới khi nghe xong. Nội dung tự soạn theo chủ đề Unit. Unit 2–10 sẽ bổ sung sau.

## 1.90.0 · 2026-12-14
- **Sân đấu 3D (`js/pet-world-arena.js`)**: gặp thú hoang thì trận diễn ra ngay trên bãi cỏ. Máy quay lướt tới sau lưng Linh Thú, đối thủ đứng phía trước, vòng sân màu theo hệ dưới chân, cỏ rạp quanh sân.
- **Hiệu ứng đòn đánh**: lao tới, quả cầu sáng theo hệ bay sang, trúng thì toé hạt, vòng sóng, cột sáng hoặc tia sét, máy rung nhẹ; bên thua mờ dần hoặc ngã.
- Khung câu hỏi IELTS, thẻ máu và thẻ kết quả vẫn là HTML; EXP và phần thưởng tính như cũ, chỉ sau khi đánh xong trận.
- Kiểm thử: `tests/phase30.mjs` mục 13.

## 1.89.0 · 2026-12-14
- **Viền hoạt hình (`js/pet-world-3d-models.js`)**: nhân vật chính, Quang Khuyển, Hỏa Hồ, Thủy Long và trứng có viền nâu đen mảnh, liền mạch ở góc; viền đi theo tay chân, áo choàng và đuôi khi chạy.
- **Mắt to**: mắt tròn bóng vẽ bằng canvas, tròng màu theo loài, 2 đốm sáng long lanh.
- **Bóng tròn dưới chân**: nhân vật và linh thú luôn có vệt bóng mềm, kể cả khi đứng trên đường đất.
- Kiểm thử: `tests/phase30.mjs` mục 12.

## 1.88.0 · 2026-12-14
- **Bậc thang quanh làng (`js/pet-world-terrain.js`, `js/pet-world-art.js`)**: thay đồi thoải bằng 4 bậc thang có vách đất sọc tầng, viền cỏ trên mép và cầu thang gỗ ở 3 lối ra. Vùng đi lại vẫn phẳng nên nhân vật, vật nuôi, NPC đứng như cũ.
- **Đường đất mép mềm**: các con đường vẽ lên một tấm nền chung, có viền đất ẩm, vệt sáng giữa đường và sỏi nhỏ; ngã tư liền mạch, hết nhấp nháy do các khối đường chồng nhau.
- **Cỏ cao lá thật**: mỗi bụi là 9 lá thon, gốc sẫm ngọn sáng, mọc dày thành bãi; vẫn lay theo gió và rạp khi đi qua. Cả bãi vẽ một lần (InstancedMesh).
- Ban đêm, đường, bậc thang, cỏ và mảng đất dưới bãi cỏ cùng tối lại. Mây dời ra chân trời để không che làng. Tên trong app đổi thành "Thảo Nguyên 3D".
- Kiểm thử: `tests/phase30.mjs` mục 11.

## 1.87.0 · 2026-12-14
- **Thảo Nguyên 3D, bước 1 (`js/pet-world.js`, `js/pet-world-3d-models.js`)**: góc máy hẹp 36° và lùi xa nên cảnh trông như sa bàn thu nhỏ, ít méo; góc "Rộng" gần hơn để nhân vật to rõ.
- Nhân vật, linh thú, gia súc và cây ăn trái đổi sang chất liệu hoạt hình: bóng 3 nấc, viền sáng quanh mép, bề mặt bo tròn.
- Bóng ngả xanh lam-lục thay vì xám; bầu trời chuyển màu từ xanh đậm trên đỉnh xuống màu sương ở chân trời, ban đêm đổi theo.
- Kiểm thử: `tests/phase30.mjs` mục 10.

## 1.86.0 · 2026-12-13
- **Từ điển trên điện thoại (`js/dict.js`, `styles.css`)**: thay khung nổi nhỏ ở đáy (bị bàn phím che, lộ trang phía sau) bằng màn hình tra từ riêng, nền đặc; chiều cao bám theo phần còn nhìn thấy phía trên bàn phím (đo `visualViewport`). Ô tìm ghim trên cùng, kết quả cuộn bên dưới, chữ nghĩa to hơn. Bấm 🔍 / Enter thì bàn phím tự hạ để đọc trọn kết quả.
- Nút **–** thu Từ điển thành thanh tra từ nhỏ ở đầu màn hình để vẫn nhìn bài phía sau; bấm tra là tự mở rộng lại. Máy tính giữ khung nổi như cũ.
- **Tra khi làm bài ở app khác (`manifest.webmanifest`, `app.js`)**: nhấn giữ biểu tượng app → **Tra từ điển**; hoặc bôi đen chữ ở app khác → **Chia sẻ** → IELTS Mỗi Ngày, app mở thẳng Từ điển với từ đó (bỏ link, dấu câu, tối đa 6 từ). Cần cài app ra màn hình chính.

## 1.85.0 · 2026-12-13
- **Cây trồng (`js/pet-world-core.js`, `js/pet-farm-core.js`)**: 10 loại cây ruộng chia nhóm rau (cải thìa, rau muống), củ (cà rốt, hành tây, khoai tây), quả (cà chua, ngô, dâu rừng, bí ngô) và nấm; mỗi loại có thời gian chín và sản lượng riêng. Thêm 3 cây ăn trái (táo, cam, xoài) trồng ở **Vườn Cây Ăn Trái** phía Nam ruộng.
- **Tưới hằng ngày**: đất ẩm tới hết ngày; sang ngày mới đất khô, cây úa vàng và ngừng lớn tới khi tưới lại. Gieo trên đất đã tưới thì hạt nảy mầm ngay. Cây ăn trái tưới đủ 2–3 ngày thì trưởng thành, sau đó mỗi ngày tưới là có một lứa quả để hái.
- **Sâu bọ**: mỗi ngày một luống đang lớn có thể bị sâu; luống có sâu ngừng lớn và hiện sâu xanh bò trên lá. Bấm 🐛 Bắt sâu để cây lớn tiếp; sâu bắt được cất vào kho làm thức ăn cho gà.
- **Chăn nuôi gia súc**: thêm 🐔 Chuồng Gà (Nam đường lớn phía Tây) và 🐄 Đồng Cỏ Bò (Nam chuồng heo), có mô hình 3D gà, gà con, bò, bê đi lại trong rào. Gà ăn sâu hoặc ngô và đẻ trứng; bò ăn 2 rau củ mỗi bữa và cho sữa. Đổi nông sản lấy gà con (3) hoặc bê (6).
- **Sức khỏe**: heo, gà, bò có thanh sức khỏe; mỗi ngày bỏ đói mất 25 điểm, dưới 50 là ốm (con ốm không lớn, không cho sản phẩm). Chữa bằng 2 câu từ vựng, đúng ít nhất 1 câu là khỏi.
- **Xuất chuồng lấy thịt**: con trưởng thành, khỏe mạnh được xuất chuồng (bấm 2 lần để xác nhận): heo → 3 thịt heo, gà → 2 thịt gà, bò → 4 thịt bò.
- **Bếp 17 món**: thêm salad, rau xào, trứng chiên, súp bí ngô sữa, thịt heo kho, gà nướng, bít tết bò, sữa tươi, nước ép táo / cam, sinh tố xoài… Món nấu xong vào Túi Linh Thú; các món chỉ tự nấu được, cửa hàng không bán.
- Bảng Trang Trại có 3 tab Heo / Gà / Bò; huy hiệu thanh dưới đếm việc của cả 3 loài. Mở bản đồ đầu ngày có thông báo con ốm và luống bị sâu.
- Dữ liệu cũ (`meta.petFarm`) được giữ nguyên và bổ sung trường mới khi mở. Kiểm thử: `tests/phase30.mjs`.

## 1.84.0 · 2026-12-13
- **Vào trong nhà (`js/pet-world-interior.js`, `js/pet-world.js`)**: 5 ngôi nhà có phòng riêng kiểu nhà búp bê — 🏠 Nhà của bạn (giường Ngủ đổi ngày ↔ đêm, giá sách Đọc sách 3 câu từ vựng → EXP Linh Thú theo số câu đúng, rương đồ), 📚 Thư viện làng, 🛏️ Nhà nghỉ, 🧺 Kho nông trại (kho hạt, bếp lò nấu ăn), 🐷 Chuồng ngủ heo (xem đàn heo). Đứng trước nhà bấm 🚪 Vào nhà, xuống thảm cửa bấm Ra ngoài; ra ngoài về đúng chỗ đã đứng.
- **Sửa nước hồ nhấp nháy**: mặt nước trước đây nhấp nhô xuống dưới bờ cát nửa thời gian; nay luôn nằm trên bờ cát và dưới mặt đường.

## 1.83.1 · 2026-12-13
- **Sửa đường nhấp nháy ở ngã tư làng (`js/pet-world.js`)**: các đoạn đường chồng nhau có mặt trên cùng độ cao nên tranh nhau hiện khi camera di chuyển; nay mỗi đoạn cao hơn đoạn trước 6 mm, camera near 1 m. Vùng bóng đổ chỉ dời khi nhân vật đi xa hơn 8 m nên mép bóng không còn rung theo bước chạy.

## 1.83.0 · 2026-12-13
- **Bản đồ Thảo Nguyên mượt hơn (`js/pet-world.js`, `js/pet-world-art.js`)**: độ phân giải vẽ tối đa 1.5×, bóng đổ vẽ lại cách khung, không vẽ bản đồ khi đang đấu; cỏ cao gộp 1 khối mỗi bãi (gió lay trong shader), nhà/cây/đá/rào gộp theo ô. Lệnh vẽ mỗi khung ~625 → ~267.
- **Vào trận nhanh**: đối thủ và ảnh được tải trong lúc hiện dấu "!", kho câu hỏi đọc ngầm từ trước. Màn đấu hiện sau ~0.45 s, Linh Thú đối thủ có ngay.
- **30 Linh Thú hoang dã mới (`js/pet-wild-species.js`)**: 10 loài mỗi bãi cỏ, tên, hệ, chiêu riêng, đổi màu từ loài gốc; Sổ tay hoang dã ghi loài gặp lần đầu.
- Kiểm thử `tests/phase29.mjs`; `sw.js` ielts-v136.

## 1.82.0 · 2026-12-13
- **Thảo Nguyên giai đoạn 2: bản đồ rộng, trồng trọt & chăn nuôi (`js/pet-world.js`, `js/pet-world-art.js`, `js/pet-farm-core.js`, `js/pet-world-3d-models.js`, `styles.css`, `sw.js`)**:
  - Bản đồ gấp đôi chiều ngang: Làng · 🌾 Nông Trại Nắng (Đông) · 🐷 Trang Trại Heo + 🐗 Đồi Heo Rừng (Tây), nối bằng đường lát đá; hồ nước mép cong có bờ cát.
  - Ruộng 12 luống làm trực tiếp trong thế giới: ⛏️ Cuốc → 🌱 Gieo → 💧 Tưới → cây lớn 4 giai đoạn → 🧺 Thu; 📖 Bón phân bằng 2 câu từ vựng.
  - Heo rừng chạy trốn; áp sát + đúng 1 câu từ vựng để bắt (2 con/ngày, chuồng 4 con); cho ăn rau 3 ngày heo lớn, mỗi ngày tìm 1 🌰 Nấm cục → món 🍲 Súp Nấm Cục.
  - HUD một màu nhấn xanh lá: thanh dưới 5 nút icon nét đơn sắc để đi nhanh giữa các vùng, nút hành động theo chỗ đứng, thanh trên gọn không tràn.
  - Migration `petFarm`: 6 luống cũ giữ nguyên trong 12 luống mới, thêm `ranch` và `selSeed`; không xoá dữ liệu.
  - Kiểm thử mới `tests/phase28.mjs` (6/6); SW `ielts-v135`.

## 1.81.0 · 2026-12-13
- **Thảo Nguyên giai đoạn 1: bố cục cân đối & cảnh tự nhiên (`js/pet-world.js`, `js/pet-world-art.js`, `styles.css`, `sw.js`)**:
  - Thẻ Linh Thú trên điện thoại: 4 nút chăm sóc một hàng + 2 nút rộng Thảo Nguyên / Đấu (hết cảnh nút "Đấu" đứng lẻ một hàng).
  - Đồng cỏ 260 m có đồi thoải và rừng thưa bao quanh, sương cùng màu trời: không còn tấm đất vuông lơ lửng giữa trời xanh.
  - Nắng ấm chiếu xiên; cỏ hoang màu tự nhiên (bỏ tím và xanh ngọc), bụi cỏ mọc lộn xộn trên mảng đất mép mềm; đom đóm chỉ hiện ban đêm.
  - Cổng Đấu dời về cuối trục Bắc–Nam; bỏ tinh thể giữa làng.
  - Biển tên cỡ cố định (chữ ~14 px), tự ẩn khi xa, khi đè nhau hoặc lệch ra ngoài màn hình.
  - Thay 6 nút viên thuốc bên phải bằng thanh dưới 4 nút + nút hành động theo chỗ đứng (Vườn / Thu / Nấu ăn / Khám / Tìm thú / Đấu); nút góc nhìn và Ngày/Đêm lên thanh đầu.
  - SW `ielts-v134`.

## 1.69.0 · 2026-12-12
- **Phase 22 · Sửa lỗi từ tester (`js/rank-sync.js` mới, `js/weekplan.js`, `app.js`, `js/wallpaper.js`, `styles.css`, `sw.js`)**:
  - **Kiểm tra đầu vào đặt bậc nhân vật**: Band ước tính 5.5 → nhân vật lên thẳng **Bậc 7 · Kiếm thánh đa ngữ** (bậc cao nhất có Band ≤ kết quả, chỉ nâng không hạ). 7 chỉ số STAT đồng bộ theo band từng kỹ năng (mạnh ~90, yếu ~10) nên chỉ số thấp nhất trùng "Trọng tâm". Người đã làm kiểm tra trước bản này được đặt bậc bù 1 lần kèm hộp **"Nhân vật thức tỉnh"**.
  - **Thi thử cộng chỉ số**: mỗi phần Từ vựng/Ngữ pháp/Đọc/Nghe cộng tới 12 điểm theo % đúng, trần 15 điểm/kỹ năng/ngày (chống cày); màn hình kết quả hiện số điểm vừa cộng.
  - **Thẻ nhân vật thống nhất Band**: thêm dòng "🧭 Ước tính kiểm tra: Band X (ngày)" hoặc gợi ý làm Kiểm tra đầu vào; báo cáo gửi AI dùng số liệu đã đồng bộ.
  - **Hợp đồng JSON cho mọi AI**: báo cáo tự kèm khối "LUẬT TRẢ VỀ JSON" sinh từ mã nguồn (mã kỹ năng, 13 chỉ số + trần `need`, 4 độ khó, cấu trúc `lessons`, ví dụ hợp lệ theo trọng tâm người học) + nút **"📜 Chỉ sao chép luật JSON"**.
  - **Nhập kế hoạch tuần thông minh**: tự lọc khối JSON trong câu trả lời của AI, tự sửa lỗi phổ biến (`medium`→`vua`, `hard`→`kho`, `writing_words`→`words`, `need` vượt trần, `week` sai), `lessons` dạng chuỗi "Unit N" → nút **"📘 Học Unit N · Band 4–5"**; báo **tất cả** lỗi cùng lúc + nút **"📋 Sao chép lỗi để gửi lại AI"**.
  - **Studio Hình nền**: sửa ô lựa chọn bị khung mô phỏng đè (flex co khối điều khiển); khung điện thoại tự co theo chiều cao màn hình — đã kiểm tra `360×640`, `412×892`, `768×1024` × 6 bước.
  - Kiểm thử mới `tests/phase22.mjs` (13/13) + 4 bộ cũ PASS; SW `ielts-v108`.

## 1.68.2 · 2026-12-11
- **Tái thiết kế trang Ôn tập dễ hiểu 100% & sửa quy luật 4 nút chấm SRS (`js/srs.js`, `js/vocab-card.js`, `app.js`, `styles.css`, `sw.js`)**:
  - **Sửa lỗi trùng thời gian 4 nút chấm**: Trên thẻ mới, nút **`Khó`** giờ hẹn **`5 phút`** thay vì trùng `1 phút` với nút **`Quên`** → cả 4 nút luôn tăng dần rạch ròi (`Quên 1 phút` · `Khó 5 phút` · `Được 10 phút` · `Dễ 3 ngày`), tô màu phân cấp 4 sắc thái rõ ràng (đỏ · cam · xanh dương · xanh lá), bố cục 2×2 trên điện thoại / 4 cột trên máy tính kèm hộp **`❓ Quy luật 4 nút`** giải thích dễ hiểu bằng tiếng Việt.
  - **Dọn gọn thanh trên thẻ thành 1 hàng duy nhất**: Gỡ icon `🧘` và `☆` bí ẩn; giữ **`☆ Từ khó`** (có chữ rõ) + **`⚙️ Tùy chọn`** mở panel gọn chứa đủ 3 chế độ có nhãn tiếng Việt (`Chiều học`, `Tập gõ từ`, `Ẩn thanh menu`), đổi `còn 40` → `Thẻ 1/40`.
  - **Cân xứng 4 nút công cụ thẻ & 3 nút câu ví dụ**: Lưới 2×2 đều tăm tắp trên điện thoại / 1 hàng 4 nút trên máy tính (`🔊 Nghe chuẩn`, `🐢 Nghe chậm`, `🎙️ Đọc thử`, `🎬 Xem bản xứ`); 3 nút trên mỗi câu ví dụ có nhãn chữ rõ (`🔊 Nghe · 🐢 Chậm · 🎙️ Đọc theo`).

## 1.68.1 · 2026-12-11
- **Tinh gọn nút hành động chính trên thẻ Từ vựng trang Hôm nay (`js/today-ui.js`, `app.js`, `styles.css`, `js/intro-tour.js`, `sw.js`)**:
  - Gỡ nút phụ `Ôn Band 4–5` khỏi thẻ Từ vựng trang **Hôm nay** (Band 4–5 đặt tập trung tại **Kho bài**) và thay bằng 1 nút chính toàn chiều rộng **`🚀 Khởi động học từ vựng ngay!`** dẫn thẳng vào phiên ôn SRS (`v1.68.1`, `ielts-v106`).

## 1.68.0 · 2026-12-11
- **Nâng cấp toàn diện bố cục & hệ thống thiết kế Notion Light Bento cho 3 thiết bị (Phase 21 · `index.html`, `styles.css`, `app.js`, `js/balance.js`, `sw.js`)**:
  - **Nền & Khung ứng dụng**: Nền workspace ấm `#f7f7f5` trên Tablet/Desktop làm nổi bật thẻ trắng `#ffffff` viền mảnh & bóng nhẹ; bỏ các dải gradient cầu vồng gắt; chuyển thông báo `"Có bản mới"` (`.sw-update`) xuống góc dưới-phải không còn che tiêu đề trang.
  - **Sidebar Desktop (`212px`)**: Nền trắng tinh sạch, mục đang chọn nhấn xanh pastel dịu, bổ sung nhóm **Tiện ích nhanh** cố định ở đáy Sidebar (`⏱️ Pomodoro Lofi`, `🖼️ Hình nền từ vựng`, `⚙️ Cài đặt`).
  - **Kho bài**: Tái thiết kế 4 banner xếp dọc thành **Bento Hub 2 hàng** (Hàng 1: `🎯 Ôn Tập Trung Band 4–5` & `🧭 Lộ trình IELTS` kèm thanh tiến độ; Hàng 2: `🗺️ 25 Chủ đề`, `📐 Ngữ pháp`, `🔍 Từ điển`), danh sách từ vựng bọc trong panel trắng sắc nét.
  - **Trò chơi**: Xếp 2 Game 3D (*Thế giới Phiêu lưu 3D* & *Thủ Thành 3D*) thành **Bento 2 cột song song** (gọn bộ chọn Bản đồ/Nguồn từ trong thẻ Thủ Thành), nâng cấp 10 mini-games & 4 bài liên kết thành **lưới thẻ Bento 3 cột (Desktop) / 2 cột (Tablet)**.
  - **Ôn tập & Luyện tập**: Căn giữa thẻ Flashcard vào **Focus Stage `680px`** (thanh tiến độ `6px`, từ khóa lớn sắc nét, nút chấm cân đối); nâng cấp thanh chọn 6 kỹ năng ở Luyện tập thành **Segmented Skill Bar** tách bạch rõ 2 cấp điều hướng.

## 1.67.1 · 2026-12-11
- **Chuyển Khóa Ôn Tập Trung Band 4–5 sang tab Kho bài (`app.js`, `js/today-ui.js`, `js/balance.js`, `sw.js`)**:
  - Gỡ banner Ôn Tập Trung Band 4–5 khỏi tab **Trò chơi** và đặt trang trọng ngay đầu tab **Kho bài** (`#openBand45Lib`), đồng bộ nút quay lại về Kho bài; cập nhật nhãn nút trên trang Hôm nay thành **`🎯 Ôn Band 4–5 0/40`** (`v1.67.1`, `ielts-v104`).

## 1.67.0 · 2026-12-11
- **Hoàn thiện trọn bộ 10 Units Khóa Ôn Tập Trung Band 4–5 (Phase 20B · `data/band45/u05.json`–`u10.json`, `data/band45/index.json`, `app.js`, `js/today-ui.js`, `js/balance.js`, `sw.js`)**:
  - Biên soạn đầy đủ **6 Units còn lại (Unit 5–10)** đối chiếu từ 4 cuốn *Complete IELTS (Bands 4–5) SB/WB*, *Cambridge Grammar for IELTS* & *Cambridge Vocabulary for IELTS*:
    - **Unit 5 (*Animal world*)**: 28 thẻ sâu · Countable/Uncountable & Giới từ thời gian · Task 1 So sánh 2 Biểu đồ (Ong & Mật ong).
    - **Unit 6 (*Being human*)**: 28 thẻ sâu · Zero & First Conditionals (`if/unless`) & Chính tả hậu tố · Task 2 Opinion (Hard work vs. Talent).
    - **Unit 7 (*Literacy skills*)**: 28 thẻ sâu · `rise vs. raise`, Giới từ xu hướng (`in/of/by/from...to/at`) & Danh từ hóa · Task 1 Line Graph SVG (Starmouth School Library).
    - **Unit 8 (*Tourist attractions*)**: 28 thẻ sâu · Opinion/Fact Adjectives & Relative Pronouns (`who, which, that, where`) · Task 2 Two-part Question (Resorts vs. Local Culture).
    - **Unit 9 (*Every drop counts*)**: Tách riêng chuẩn sách — 28 thẻ sâu · **The Passive (Câu bị động)** & Sequencers · Task 1 Process Diagram 4 bước (Hệ thống thu & lọc nước mưa).
    - **Unit 10 (*Building design*)**: 28 thẻ sâu · Paraphrase nâng Band, **Modal Verbs**, Quy tắc Dấu phẩy & Proofreading · Task 2 Discuss Both Views + Opinion.
  - Tổng khóa học đạt **281 thẻ từ vựng sâu 8 chiều**, **20 chuyên đề Lý thuyết Ngữ pháp**, **300 câu bài tập tương tác có giải thích tiếng Việt**, **10 Writing Studios** (bài mẫu highlight + phân tích cục bộ & Gemini Grader) + **Writing Reference**, đồng bộ SRS theo từng Unit.
  - Mở khóa đủ `10/10 Units` (`0/40 mục`), đăng ký cache offline `sw.js` (`ielts-v103`), nâng `APP_VERSION = '1.67.0'`, sửa chuẩn 4 chỉ số từ lỗi `spot` qua kiểm toán tự động; vượt `tests/band45.mjs` (6/6 quét đủ cả 10 Units) & `tests/smoke.mjs` (11/11).

## 1.66.0 · 2026-12-11
- **Khóa học Ôn Tập Trung Band 4–5 (Complete IELTS Bands 4–5 · Phase 20A · `js/band45.js`, `data/band45/*`, `app.js`, `js/today-ui.js`, `js/intro-tour.js`, `styles.css`, `sw.js`)**:
  - Thay thế hoàn toàn "Ôn Cấp Tốc Unit 1–4" bằng khóa học cấu trúc chuẩn **10 Units độc lập** (`data/band45/index.json` + lazy-load từng Unit `u01.json`…`u04.json`, tách riêng Unit 9 *The Passive + Diagram* và Unit 10 *Modal Verbs + Discuss Both Views* cho Phase 20B).
  - Bổ sung **Writing Reference Drawer** (`data/band45/writing-ref.json`): 8 nhóm *Useful Language* có nút chép 1 chạm + *Checklist tự chấm Task 1 & Task 2*.
  - Nâng cấp trọn bộ **Unit 1–4** với 4 tab/Unit: **Từ vựng** (kế thừa 113 thẻ sâu 4 tầng + danh sách nghe nhanh + 8 bài tập/Unit + đồng bộ SRS từng Unit), **Ngữ pháp** (Lý thuyết tóm tắt tiếng Việt đối chiếu *Cambridge Grammar for IELTS* + 8 câu sửa lỗi kinh điển/Unit), **Viết 4 bước** (Biểu đồ SVG/Bảng + Phân tích đề + Dàn bài tương tác + Bài mẫu có highlight giải thích nâng Band + Tự viết lưu nháp + Checklist + Phân tích cục bộ & Chấm AI Gemini), và **Boss Fight 10 câu**.
  - Tự động di trú tiến độ cũ từ `meta['sprintU14']` → `meta['band45']` không mất dữ liệu; cập nhật `APP_VERSION = '1.66.0'`, `sw.js` `ielts-v102`.

## 1.65.1 · 2026-12-11
- **Nâng cấp 3 nút thanh trên cùng thành nút viên thuốc có nhãn chữ rõ ràng (`index.html`, `styles.css`, `app.js`, `js/intro-tour.js`, `sw.js`)**:
  - Thay 3 icon xám mờ không nhãn bằng 3 nút trực quan trên mọi thiết bị (Điện thoại · Tablet · Máy tính): **`🔍 Từ điển`** (nổi bật xanh nhẹ, kèm nhãn `Ctrl K` trên máy tính), **`❓ Hướng dẫn`** và **`⚙️ Cài đặt`** (đổi icon thanh trượt gây nhầm thành bánh răng chuẩn + tô đậm trạng thái khi đang ở Cài đặt).
  - Cập nhật bước 6 của Hướng dẫn Spotlight khoanh trọn cụm `.top-actions`.

## 1.65.0 · 2026-12-11
- **Từ điển & Tra cứu Từ vựng thông minh (Offline 16.250+ mục + Tự động tra mạng · `js/dict.js`, `data/dict.json`, `api/dict.js`, `index.html`, `app.js`, `styles.css`, `sw.js`)**:
  - Thêm nút kính lúp `🔍` (`#dictBtn`) ngay trên thanh trên cùng (kèm phím tắt `Ctrl+K`) để mở Từ điển tức thì từ mọi màn hình mà không làm mất bài đang học, cùng thẻ lối tắt đầu tab **Kho bài**.
  - Biên dịch kho từ điển offline `data/dict.json` (**16.250 mục song ngữ Anh–Việt** hợp nhất từ kho CEFR A1–C2, 25 chủ đề Deep Vocab & Unit 1–4), tìm 2 chiều Anh↔Việt `< 15ms` + tự động tra trên mạng miễn phí không cần API key (`api/dict.js` + fallback CORS trực tiếp, lưu đệm offline 200 từ).
  - Giao diện thẻ sổ tay Notion: lọc từ loại động (`động từ / danh từ / tính từ / trạng từ / cụm từ / thành ngữ`), tô vàng từ khóa, tô xanh cụm trong ví dụ song ngữ, nút `🎧` nghe từ & nghe câu ví dụ Neural HD, nút `🔖` lưu 1 chạm vào bài `"Từ điển đã lưu"` (không cộng EXP/vàng), lịch sử tra cứu & form tự thêm thẻ nhanh.

## 1.64.4 · 2026-12-11
- **Video Pomodoro khổ ngang 16:9 riêng cho Máy tính bảng ngang & Máy tính (`img/pomodoro/study-land-loop.mp4`, `study-land-night-loop.mp4`, `js/pomodoro.js`, `styles.css`, `sw.js`)**:
  - Tối ưu 2 video khổ ngang 10s (`3.72 MB` & `3.80 MB`) xuống **`461 KB`** (Ban ngày) và **`434 KB`** (Buổi tối) kèm poster WebP (`41 KB` & `39 KB`), bỏ luồng tiếng thừa `-an`.
  - Tự động chọn video **dọc `9:16`** trên điện thoại và **ngang `16:9`** trên máy tính bảng xoay ngang / máy tính (tự chuyển mượt khi xoay màn hình hoặc đổi kích thước cửa sổ); bố cục HUD ngang gọn 2 góc đáy để lộ trọn cảnh học tập.
  - Lưu đệm on-demand trong `ASSET_CACHE` (hỗ trợ `Range / 206` trong `sw.js` `ielts-v99`) để điện thoại không tải thừa video ngang.

## 1.64.3 · 2026-12-11
- **Chế độ Cảnh Sáng / Buổi Tối / Tự Động cho Đồng hồ Pomodoro (`img/pomodoro/study-night-loop.mp4`, `img/pomodoro/study-night-poster.webp`, `js/pomodoro.js`, `sw.js`)**:
  - Nén tối ưu `video buoi toi poromodo.gif` (`3.26 MB`) → **`study-night-loop.mp4` (`146 KB`, giảm 95.5%)** + poster WebP (`43 KB`), cache offline 100% trong `sw.js` (`ielts-v98`).
  - Mặc định **`🌓 Tự động`** theo giờ máy (`06:00–17:59` cảnh nắng sáng, `18:00–05:59` cảnh ánh trăng buổi tối), kèm nút chuyển nhanh **`🌓 / ☀️ / 🌙`** ngay trên thanh hiệu ứng Pomodoro.

## 1.64.2 · 2026-12-11
- **Thư viện 10 bản nhạc Lofi/Piano/Mưa (3–6 phút · CC0 Public Domain) + Tiếng ồn trắng cho Pomodoro (`assets/audio/pomo/*.mp3`, `js/pomo-audio.js`, `js/pomodoro.js`, `sw.js`)**:
  - Bổ sung 10 bản nhạc nền chất lượng cao 100% CC0 từ *Open Lo-Fi* (chuẩn hoá `-16 LUFS`, 64 kbps stereo, dài 3:04–5:55): *Phím Đàn Buổi Sáng, Cơn Mưa Sau Giờ Học, Vở Ghi Chép & Cà Phê, Góc Thư Viện Yên Tĩnh, Đèn Lồng & Mưa Đêm, Tách Trà Sương Sớm, Bên Lò Sưởi Ấm, Những Giờ Trôi Nhẹ, Ánh Đèn Bàn Đêm Khuya, Mùa Thu Ngoài Cửa Sổ*.
  - Bổ sung thêm kênh **⚪ Tiếng Ồn Trắng Dịu (White Noise)** bên cạnh *Tiếng mưa thuần*, *Lửa trại thuần*, *Tiếng ồn nâu* (Web Audio 0 KB offline).
  - Thêm bảng chọn danh sách 14 bài ngay trong thanh nhạc Pomodoro kèm nút **`🔁 Chuyển bài / 🔂 Lặp 1 bài`**.
  - Kho đệm riêng `POMO_AUDIO_CACHE` (`ielts-pomo-audio-v1`, `sw.js` `ielts-v97`) tự lưu đệm offline từng bài sau lần nghe đầu tiên (không làm nặng lần cài app ban đầu) và hỗ trợ `Range / 206` cho iOS Safari.

## 1.64.1 · 2026-12-11
- **Tích hợp 2 hoạt ảnh chính thức cho Màn hình Loading & Đồng hồ Pomodoro (`img/splash-loop.webp`, `img/pomodoro/study-loop.mp4`, `js/intro-tour.js`, `js/pomodoro.js`, `sw.js`, `README.md`)**:
  - Chuyển đổi tối ưu `video for loading.gif` (`1.99 MB`) → **`img/splash-loop.webp` (`199 KB`, giảm 90%)**, xử lý sạch nền xám `#EAEAEA → #FFFFFF` hòa liền mạch vào màn hình mở màn, chạy tức thì 100% mọi máy (kể cả iOS Chế độ nguồn điện thấp).
  - Chuyển đổi tối ưu `vidoe for pomodoro.gif` (`3.69 MB`) → **`img/pomodoro/study-loop.mp4` (`173 KB`, H.264 Main `faststart`, giảm 95.3%)** phát lặp mặc định trong Pomodoro dọc `9:16` kèm `poster="./img/pomodoro/study-poster.webp"`.
  - Bổ sung hỗ trợ **RFC 7233 `Range / 206 Partial Content`** trong `sw.js` (`ielts-v96`, `ielts-assets-v6`) để video MP4 phát lặp mượt offline trên cả iOS Safari lẫn Android Chrome; cập nhật phiên bản `README.md`.

## 1.64.0 · 2026-12-11
- **Tái cấu trúc Hub Trang Cài đặt 6 nhóm kiểu Notion + Hồ sơ & Cài đặt học nâng cao (`app.js`, `js/srs.js`, `js/speech.js`, `js/utils.js`, `js/balance.js`, `styles.css`)**:
  - Chuyển trang Cài đặt thành Hub gọn gồm Hồ sơ (`profileName`, `studyGoal`), 2 thẻ nổi bật (*Hình nền từ vựng* & *Đồng hồ Pomodoro*) và 5 mục con điều hướng sạch qua `#backBtn`.
  - Bổ sung giới hạn thẻ ôn tối đa mỗi ngày (`maxReviewPerDay`), công tắc bài tập kèm thẻ mới (`newCardExercise`), 4 nút chọn nhanh tốc độ đọc (`0.7× / 0.85× / 1.0× / 1.15×`), công tắc Âm thanh hiệu ứng (`sfx`) & Rung (`haptic`).
- **Studio Hình nền Từ vựng 6 bước + Tạo nhanh 1 chạm (`js/wallpaper.js`, `assets/fonts/patrick-hand-*.woff2`, `sw.js`)**:
  - Wizard 6 bước phong cách Notion sáng kèm khung xem trước màn hình khóa `9:41`, Canvas 2D offline 100%, font viết tay tiếng Việt cục bộ (~35 KB, SIL OFL), mặc định có IPA, 4 kiểu vẽ (`Bình thường`, `Vẽ nguệch ngoạc`, `Tô sáng`, `Sổ ô ly`), xuất PNG ≥ 1080px, Chia sẻ/Tải xuống & nhắc đổi `07:00` (`?tab=more&wallpaper=quick`).
- **Đồng hồ Pomodoro Lofi dọc `9:16` (`js/pomodoro.js`, `js/pomo-audio.js`, `img/pomodoro/study-poster.webp`)**:
  - Màn hình tập trung dọc dùng nhân vật chính hoodie xám cài bút chì + chú Shiba ngồi bàn học (kèm hỗ trợ chọn thêm video/GIF dọc từ máy), lớp Canvas 60fps ánh đèn ấm/hơi trà + 5 chế độ thời tiết (`Tắt / Mưa / Tuyết / Lá / Đom đóm`), đồng hồ vòng tròn `-5/+1/+5/+10` & preset, nhạc nền Web Audio API 0 KB offline (`Lofi Piano`, `Mưa`, `Lửa trại`, `Tiếng ồn nâu`) + chọn MP3 cá nhân, thẻ mini Mục tiêu / Từ yếu, `Wake Lock`, lưu thống kê tập trung (không cộng EXP/vàng).

## 1.63.0 · 2026-12-11
- **Tối ưu bố cục Bento Dashboard trang Hôm nay cho 3 thiết bị: Điện thoại · Máy tính bảng · Máy tính (`js/today-ui.js`, `app.js`, `styles.css`, `sw.js`)**:
  - **Điện thoại (`< 640px`)**: Gọn 4 ô KPI từ vựng trên 1 hàng + 2 nút hành động song song; Nhật ký GitHub tự khít **14 tuần không cuộn ngang** (có nút đổi `14T ⇄ 20T`); đưa Bảng Nhiệm Vụ lên ngay sau Nhật ký kèm thu gọn Top 5 việc ưu tiên (giảm ~45% chiều dài cuộn).
  - **Máy tính bảng dọc & ngang (`640px–1239px`)**: Tablet dọc chia 2 cột cân bằng; Tablet ngang ghép Bento Tầng 1 (Từ vựng song song Nhật ký GitHub) và cột trái `sticky` (Nhân vật + Ví hợp nhất + 3 Phiên + Dải tiện ích nhanh) chống mảng trắng lệch cột.
  - **Máy tính (`≥ 1240px`)**: Mở rộng sidebar trái `196px` kiểu Notion có nhãn rõ ràng bên cạnh icon, mở rộng nội dung `1280px` và chia Bảng Nhiệm Vụ dạng **lưới 2 cột thẻ** nhìn trọn Dashboard không phải cuộn nhiều.

## 1.62.2 · 2026-12-11
- **Hiển thị màn hình Loading mở màn mỗi khi mở/tải lại web (`js/intro-tour.js`, `sw.js`)**: Gỡ giới hạn `sessionStorage` từng khiến tải lại trang không hiện hoạt ảnh mở màn; chạy tua nhanh gọn ~1.28s (chạm để bỏ qua ngay).

## 1.62.1 · 2026-12-11
- **Tinh chỉnh Loading mở màn & Hướng dẫn 6 bước (`index.html`, `js/intro-tour.js`, `app.js`, `styles.css`, `img/splash-boy.webp`, `img/splash-shiba.webp`)**:
  - Đưa nút Hướng dẫn (`?`) lên thẳng thanh trên cùng bên cạnh nút Cài đặt (`#tourBtn`), gọn gàng trên cả điện thoại lẫn máy tính bảng.
  - Xóa nền sạch sẽ ảnh nhân vật chibi & chú chó Shiba ngoạm sổ người học gửi, xuất sprite WebP trong suốt thu nhỏ (`~18.8 KB`) và ghép chạy tua nhanh trên màn hình mở màn.
  - Sửa triệt để lỗi chữ bị che ở Bước 3/6 (*Nhiệm vụ Ngày · Tuần · Tháng*): giới hạn chiều cao vùng khoét spotlight (`36–44%` màn hình) và thêm thẻ kính mờ tối `.tour-card` để chữ luôn đọc rõ 100%.

## 1.62.0 · 2026-12-11
- **Màn hình Loading mở màn hoạt hình + Hướng dẫn Spotlight 6 bước (`js/intro-tour.js`, `app.js`, `styles.css`, `sw.js`)**:
  - Thêm màn hình **Splash Loading mở màn tua nhanh (~1.38s)** vẽ bằng Canvas 2D Hi-DPI 60fps (chạy mượt cả ngoại tuyến, chạm bất kỳ đâu để bỏ qua ngay, phát 1 lần/phiên): nhân vật chính chibi cài bút chì trên tai, đeo balo nâu chạy đuổi theo chú chó Shiba Inu vàng đang ngoạm cuốn sổ học gáy xoắn kèm hiệu ứng bụi chân và thanh tiến độ.
  - Thêm **Hướng dẫn sử dụng Spotlight 6 bước** (overlay tối khoét khung viền trắng ôm sát từng phần tử thật + mũi tên cong vẽ tay chỉ vào mục tiêu + *Bước X/6* + *"Chạm màn hình để tiếp tục"*): giới thiệu lần lượt Bài học & Từ vựng → Nhật ký GitHub → Bảng Nhiệm vụ Game → Nhân vật & 3 Phiên → Thanh điều hướng 5 khu vực → Cài đặt & Tiện ích.
  - Tự kích hoạt hướng dẫn sau khi người mới tạo nhân vật, kèm nút **`❓ Hướng dẫn`** ngay đầu trang Hôm nay và mục **📖 Hướng dẫn & Giới thiệu nhanh** (xem lại Tour 6 bước & hoạt ảnh mở màn) trong Cài đặt.

## 1.61.0 · 2026-12-11
- **Nâng cấp trang Hôm nay: Tổng quan Từ vựng trên cùng + GitHub Green Heatmap + Bảng Nhiệm vụ Game Ngày/Tuần/Tháng (`js/today-ui.js`, `app.js`, `styles.css`, `sw.js`)**:
  - Đưa khối **📚 Bài học & Từ vựng của bạn** lên ngay đầu trang Hôm nay (thẻ cần ôn, thẻ đã nhớ chắc, đang làm quen, từ khó ⭐, thanh tiến độ tổng kho, nút *Ôn ngay* & *Ôn Cấp Tốc U1–4*).
  - Bổ sung **🟩 Nhật ký cường độ học tập kiểu GitHub** (20 tuần gần nhất × 7 hàng T2–CN, 5 cấp xanh lá `#ebedf0 → #216e39`, tổng số ngày đã học, chuỗi `🔥 streak`, chạm từng ô xem chi tiết hoạt động ngày đó).
  - Thiết kế lại **⚔️ Bảng Nhiệm Vụ kiểu Game RPG** (nền sáng Notion kết hợp viền vàng ấm) gồm 3 tab **☀️ Ngày · 📅 Tuần · 🏆 Tháng** (thêm 5 nhiệm vụ Tháng tự tính & tự thưởng), **Thanh mốc 5 Rương báu vật (`20..100 điểm`)**, huy hiệu khiên điểm, thanh tiến độ và nút `Đi làm →`.

## 1.60.2 · 2026-12-11
- **Viết lại thủ công 100% nội dung chuyên sâu cho đủ 113 thẻ từ vựng Complete IELTS Unit 1–4 (`data/sprint-u14-vocab.json`, `app.js`, `sw.js`)**:
  - Loại bỏ toàn bộ câu giải thích khuôn mẫu chung chung (trước đó 95/113 thẻ bị lặp mẫu).
  - Mỗi thẻ trong cả 113 thẻ đều có riêng: emoji đặc trưng, **Giải thích sắc thái & cấu trúc dùng thực tế**, **Ứng dụng IELTS cụ thể**, **Lưu ý bẫy hay nhầm**, **2 câu ví dụ song ngữ** (cơ bản + Band 6.5–7.0), **2 cụm Collocation kèm nghĩa**, **Đồng nghĩa** và **Họ từ**; tự động cập nhật lại vào Kho SRS (`sprintU14SeededV3`).

## 1.60.1 · 2026-12-11
- **Đồng bộ 100% Flashcard Unit 1–4 với hệ thống Deep Vocab v2 4 tầng (`js/sprint.js`, `data/sprint-u14-vocab.json`, `app.js`, `sw.js`)**:
  - Chuyển toàn bộ giao diện Flashcard trong Chiến dịch Unit 1–4 sang dùng chung trực tiếp `cardMetaBadgesHTML`, `cardToolsHTML`, `deepCardSectionsHTML` và `bindDeepCard` từ `js/vocab-card.js`.
  - Bổ sung đầy đủ cho cả **113 thẻ**: **🔊 Nghe / 🐢 Chậm 0.75x / 🎬 Video YouGlish / 🎙️ Luyện phát âm micro tại chỗ**, **💡 Giải thích & Cách dùng**, **🎯 Ứng dụng IELTS**, **⚠️ Lưu ý hay nhầm**, **📖 Ngữ cảnh tô đậm (kèm Shadowing)** và **🔗 Collocation · Đồng nghĩa · Họ từ**.
  - Tự động nâng cấp toàn bộ 113 thẻ trong IndexedDB (`sprintU14SeededV2`), giữ nguyên lịch ôn SRS cũ.

## 1.60.0 · 2026-12-11
- **Flashcard từ vựng từng Unit 1–4 & Tích hợp 113 từ vào Hệ thống SRS của web (`data/sprint-u14-vocab.json`, `js/sprint.js`, `app.js`, `sw.js`)**:
  - Bổ sung chế độ **🃏 Flashcard Từ vựng** ngay đầu mỗi Unit trong **Chiến dịch Ôn Cấp Tốc (Unit 1–4)**: lật thẻ xem IPA, từ loại, phát âm Neural HD (`🔊 Nghe`), nghĩa tiếng Việt, ví dụ song ngữ, đồng nghĩa/paraphrase và ghi chú bẫy; hỗ trợ lọc *Chưa thuộc*, *Trộn thẻ* và phím tắt bàn phím tablet (`Space` lật · `←` ôn lại · `→` đã thuộc).
  - Tự động nạp 1 lần toàn bộ **113 thẻ từ vựng cốt lõi** (chia thành 4 bài `Complete IELTS · Unit 1..4`, không trùng lặp, giữ nguyên lịch ôn cũ) vào Kho thẻ SRS (`cards`) của web để dùng luôn trong **Ôn tập**, **Kho bài**, **Tất cả trò chơi**, **Thủ Thành 3D**, **Thế giới 3D** và **Nhắc màn hình khóa**, kèm nút **📥 Đồng bộ Kho SRS**.

## 1.59.5 · 2026-12-11
- **Nâng cấp Phòng Lab Khẩu hình 44 âm IPA sang minh họa giải phẫu vector mượt Hi-DPI (`js/ipa3d.js`, `styles.css`, `sw.js`)**:
  - Thiết kế lại chuẩn theo giải phẫu mặt cắt dọc: **Lưỡi cơ vòm tròn dày** có vân cơ hình rẻ quạt + chấm vàng đầu lưỡi + vòng phát sáng điểm chạm; **Răng cửa trên/dưới** cắm gọn vào xương hàm & lợi; **Môi trên/dưới** bo tròn nối liền mặt & cằm; **Vòm cứng + Ngạc mềm (Uvula)** đóng mở khoang mũi rõ nét; **Cuống họng** rung đỏ cam + vòng sóng âm (`🔴 Họng RUNG` / `⚪ Họng TĨNH`); **Luồng khí** mượt 60fps và nhãn chú thích HTML sắc nét (`Mũi`, `Vòm trên`, `Môi`, `Răng`, `Lưỡi`, `Họng`).

## 1.59.2 · 2026-12-11
- **Chuyển mô phỏng khẩu hình 44 âm IPA sang phong cách Hoạt hình Pixel điểm ảnh nhỏ (`js/ipa3d.js`, `styles.css`, `sw.js`)**:
  - Thiết kế lại hoàn toàn thành hoạt hình **Chibi Pixel sắc nét (`180×136`, `image-rendering: pixelated`)** thân thiện, dễ nhìn, đồng bộ phong cách game của app (bỏ cảm giác giải phẫu 3D "hơi ghê").
  - Thể hiện chuẩn xác từng pixel: **Vòm trên** (lợi + vòm cứng), **Vòm dưới**, **Răng trên/dưới** đúng khớp cắn, **Môi trên/dưới**, **Lưỡi** uốn mượt 4 đốt, **Ngạc mềm** mở khoang mũi (`/m, n, ŋ/`), **Cuống họng** rung đỏ cam + vòng sóng âm (`Họng RUNG` / `Họng TĨNH`), **Luồng khí pixel** bay ra miệng hoặc khoang mũi và nút bật/tắt **🏷️ Nhãn chú thích**.

## 1.59.1 · 2026-12-11
- **Chỉnh chuẩn giải phẫu mô hình 3D IPA V2 bằng Blender 5.3 (`tools/blender/build_ipa_glb.py`, `assets/ipa/vocal_tract.glb`, `js/ipa3d.js`, `sw.js`)**:
  - Dựng lại tỷ lệ chuẩn giải phẫu cho **Vòm trên** (Lợi + Gờ lợi + Vòm cứng), **Vòm dưới** (Lợi dưới + Sàn miệng + Cằm nối liền), **Răng trên/dưới** (khớp cắn tự nhiên) và **Môi trên/dưới** (cộng offset tương đối từ vị trí khớp gốc).
  - Khoét rỗng hoàn toàn **Khoang mũi** để luồng khí xanh lá ở `/m, n, ŋ/` chảy rõ nét qua khoang mũi thoát ra lỗ mũi.
  - Lùi camera (`dist = 6.45`, `cy = -0.18`) để **Cuống họng & vòng sóng rung đỏ cam** hiển thị trọn vẹn phía trên thanh nút điều khiển; căn lại luồng khí miệng thoát đúng khe giữa 2 hàm răng/môi và tăng độ chạm khít cho `/f, v, k, g, ŋ/`.

## 1.59.0 · 2026-12-11
- **Phòng Lab Khẩu hình 3D cho đủ 44 âm IPA dựng bằng Blender 5.3 (`assets/ipa/vocal_tract.glb`, `tools/blender/build_ipa_glb.py`, `js/ipa-data.js`, `js/ipa3d.js`, `app.js`, `styles.css`, `sw.js`)**:
  - Dựng mô hình 3D mặt cắt khoang miệng – họng – mũi bằng **Blender 5.3** (`HeadShell`, `HardPalate`, `VelumPivot`, `UpperTeeth`, `UpperLip`, `LowerJawPivot`, `TongueMesh`, `Trachea`, `VocalFoldsPivot`) và tích hợp Three.js chạy 100% offline.
  - Biến dạng mượt **lưỡi 3D**, chuyển động **răng/môi/hàm**, **ngạc mềm hạ mở khoang mũi** cho `/m, n, ŋ/`, trượt liên tục 2 khẩu hình cho **8 nguyên âm đôi**.
  - Mô phỏng **cuống họng (dây thanh quản)** phát sáng đỏ cam + rung lắc + vòng sóng rung (hữu thanh) vs tĩnh (vô thanh) và **36 hạt luồng khí 3D** (chảy miệng, xát khe hẹp, nén bật hơi, rẽ nhánh qua khoang mũi).
  - Đặt tab **`👄 Khẩu hình 3D (44 âm)`** làm tab mặc định trong **Luyện tập → IPA** (Tablet ngang 2 cột · hỗ trợ kéo xoay 3D, nút `🔊 Nghe`, `🐢 Chậm 0.5x`, `🎥 Góc 3/4`).

## 1.58.1 · 2026-12-11
- **Luyện nói giao tiếp trực tiếp với Google Gemini (`js/write-check.js`, `app.js`, `sw.js`)**:
  - Thêm nút **`🗣️ Luyện nói giao tiếp trực tiếp với Google Gemini`** ngay trong mục **Luyện tập → Nói** (Part 1, Part 2, Part 3 & Gói mẫu): tự sao chép kịch bản đóng vai giám khảo IELTS Speaking (kèm câu hỏi, ý gợi ý, 3 từ vựng mục tiêu và bản ghi chữ nếu có) rồi mở thẳng `https://gemini.google.com/app` để người học dán và bật **Gemini Live** trò chuyện 2 chiều.

## 1.58.0 · 2026-12-11
- **Luyện Viết Hằng Ngày nâng dần 14 ngày & Chấm bài 1 chạm với Google Gemini (`js/write-daily.js`, `data/writing/daily.json`, `js/write-check.js`, `js/write-build.js`, `app.js`, `sw.js`)**:
  - Thêm tab **`📆 Hằng ngày`** gồm **14 ngày luyện viết nâng dần** qua 3 chặng: *Chặng 1 Khởi động (Band 4.5–5.5 · 70–110 từ)* → *Chặng 2 Vào khung IELTS (Band 5.5–6.5 · 150–220 từ, có Process)* → *Chặng 3 Thực chiến (Band 6.5–7.5 · 150–250 từ, có Map, Discussion, Problem–Solution, Two-Part)*. Tự đề xuất bài hôm nay, lưu nháp tự động, tô xanh từ khóa/từ nối khi gõ trúng, cộng EXP Viết + 🪙 vàng khi nộp.
  - Bổ sung nút **`✨ Chấm bài với Google Gemini`** trên toàn bộ mục Viết (*Hằng ngày, Từng bước, Task 1, Task 2*): tự đóng gói đề + bài viết + lệnh chấm giám khảo IELTS 4 tiêu chí vào clipboard và điều hướng thẳng sang `https://gemini.google.com/app` để người học dán là nhận điểm Band & sửa chi tiết từng câu.

## 1.57.0 · 2026-12-11
- **Nâng cao Paragraphing, Phân biệt Dạng đề & Máy đánh giá chất lượng bài viết (`js/write-check.js`, `data/writing/ladder.json`, `js/write-ladder.js`, `js/write-build.js`, `app.js`, `sw.js`)**:
  - Mở rộng **`🌱 Viết từ gốc`** lên **6 Tầng (17 nhiệm vụ · 41 bước)**:
    - **Tầng 5 · Kết nối tự nhiên & Paragraphing nâng cao**: Cai bệnh lạm dụng từ nối bằng Referencing (`This expansion`, `Such measures`, `Doing so`), dùng đúng ngữ pháp/sắc thái (`Although` vs `Despite`, `Because` vs `Due to`, `Whereas`), và *Phẫu thuật đoạn văn* Band 5.0 → 7.0.
    - **Tầng 6 · Phân biệt Dạng đề & Tập làm Giám khảo**: Phân biệt đủ 5 dạng Task 2, 6 dạng Task 1 (gồm Process bị động & Map biến đổi không gian), và tập chấm đoạn tốt vs chưa tốt theo 4 tiêu chí TR · CC · LR · GRA.
  - Bổ sung công cụ **`🔍 Đánh giá chất lượng bài viết`** (`js/write-check.js`, 100% cục bộ) vào cả **Viết từ gốc**, **Từng bước** và **Task 1 / Task 2**: tự chấm điểm kỹ thuật `/100`, đo số đoạn, độ dài câu TB, tỷ lệ câu phức, Referencing & cảnh báo lạm dụng từ nối, phát hiện lặp từ & từ văn nói, liệt kê rõ **✅ Điểm mạnh** & **⚠️ Nên sửa ngay**.

## 1.56.0 · 2026-12-11
- **Lộ trình Viết từ gốc 4 Tầng cho người mới (`js/write-ladder.js`, `data/writing/ladder.json`, `app.js`, `styles.css`, `sw.js`)**:
  - Thêm tab **`🌱 Viết từ gốc`** làm tab đầu tiên trong mục **Viết**, mở khóa tự do cả 4 Tầng (gắn nhãn *Nên làm trước* cho Tầng 1), mỗi nhiệm vụ chỉ 2–4 phút và thưởng EXP Viết + 🪙 vàng ngay khi hoàn thành:
    - **Tầng 1 · Viết câu chuẩn**: xếp khối từ S–V–O–P–T, điền khung câu học thuật, sửa 4 lỗi câu kinh điển.
    - **Tầng 2 · Nối câu & Paraphrase**: nối câu với `while / so / although / However,` và tự viết lại mở bài (có cảnh báo nếu chép quá giống đề gốc).
    - **Tầng 3 · Paragraphing (PEEL)**: xếp đoạn chuẩn Point→Explain→Example→Link, lọc câu lạc đề (Unity Check), và tự viết đoạn đầu tiên theo 3 ô nhỏ `[Câu chủ đề]` + `[Giải thích]` + `[Ví dụ]` tự ghép thành đoạn văn hoàn chỉnh.
    - **Tầng 4 · Làm quen 4 dạng IELTS (Micro-Tasks)**: viết đoạn ngắn 50–80 từ cho Pie/Table Overview, So sánh bảng giao thông, và Mở bài + phản biện Task 2 Opinion trước khi chuyển sang tab `🧱 Từng bước`.

## 1.55.1 · 2026-12-11
- **Sửa dứt điểm lỗi WebAPK trên máy tính bảng Android bị khóa dọc (`manifest.webmanifest`, `index.html`, `sw.js`, `app.js`)**:
  - Bỏ hẳn trường `"orientation"` trong `manifest.webmanifest` để Android WebAPK dùng `SCREEN_ORIENTATION_UNSPECIFIED` (xoay tự do theo cảm biến & bàn phím ngang).
  - Chuyển `manifest.webmanifest` sang chiến lược **Network-First** trong `sw.js` (`ielts-v76`) và đổi link trong `index.html` thành `./manifest.webmanifest?v=2` để phá cache WebAPK cũ.
  - Gọi an toàn `screen.orientation?.unlock?.()` lúc khởi động `boot()`.

## 1.55.0 · 2026-12-11
- **Mở khóa xoay ngang & Tối ưu giao diện Máy tính bảng (`manifest.webmanifest`, `styles.css`, `world3d.css`, `js/world3d.js`, `app.js`)** (`BUG-15`, `ENH-14`):
  - Đổi `"orientation": "portrait"` → `"orientation": "any"` trong `manifest.webmanifest` để PWA cài trên máy tính bảng Android xoay ngang tự nhiên.
  - Nâng cấp bố cục tablet ngang (`≥ 840px`): trang **Hôm nay** chia Dashboard 2 cột (`max-width: 1120px`), mở rộng lưới chủ đề 3–4 cột, lưới bậc nhân vật / thẻ nhớ / IPA nhiều cột hơn, thêm trạng thái `:hover` cho bàn phím/chuột, sửa lệch `#toast` ở chế độ Zen và tối ưu HUD/joystick/sheet trong **Thế giới 3D**.
- **Chiến dịch Ôn Cấp Tốc Complete IELTS (Bands 4–5) — Unit 1–4 (`js/sprint.js`, `data/sprint-u14.json`, `app.js`, `sw.js`)**:
  - 4 Chương mở khóa tự do × 5 Nhiệm vụ = 20 Quest: **Vocab Quest** (ghép đồng nghĩa/paraphrase, `cause` vs `make`, `equipment`), **Grammar Bug-Fix** (chạm sửa lỗi stative verbs, số nhiều, quá khứ đơn, linkers, so sánh, `for/since`), **Pronunciation Sort** (trọng âm câu, đuôi `-ed` `/t/ /ɪd/ /d/`, trọng âm từ, ngắt cụm Chunking kèm Neural HD TTS), **Writing Analyzer** (bảng số liệu Task 1, lọc ý Relevant/Irrelevant & xếp dàn bài Task 2) và **Boss Fight 10 câu** (HP Boss + 3 Tim, giải thích tiếng Việt ngay khi sai).

## 1.54.1 · 2026-12-10
- **Tinh chỉnh thanh cộng đồng (`api/pulse.js`, `js/pulse.js`)**: đặt nền lượt truy cập `+241` và nền người học cùng dao động tự nhiên `3–7` người theo khung 3 phút (cộng thêm người thật khi có nhiều người online) để tạo động lực học tập.

## 1.54.0 · 2026-12-10
- **Phase 9B — Web Push đúng giờ 6 lần/ngày trên Vercel + Upstash Redis (`api/push.js`, `api/push-cron.js`, `tools/gen-vapid.mjs`, `sw.js`, `js/reminders.js`, `app.js`)**:
  - Xây dựng hệ thống **Web Push VAPID (RFC 8292 ES256)** thuần `node:crypto` (**0 thư viện ngoài**) dùng chung Upstash Redis với `api/pulse.js`: chỉ lưu `PushSubscription` & 3 khung giờ nhắc — **không lưu từ vựng hay tiến độ học lên server**.
  - `api/push-cron.js` tự động bắn tín hiệu đánh thức theo **6 mốc/ngày** (3 phiên Sáng/Chiều/Tối của người học + 3 mốc thẻ từ xen kẽ `10:30`, `15:30`, `21:15` trong `07:00–22:00`, chống bắn lặp theo ngày/mốc, tự dọn subscription hết hạn `404/410`).
  - `sw.js` lắng nghe sự kiện `push` → tự đánh thức trên cả **Android & iOS 16.4+**, đọc IndexedDB trên máy để dựng thông báo **Từ vựng + Nhiệm vụ** cá nhân hoá kèm icon `badge-96.png` và nút `🔄 Từ khác` / `✅ Đã nhớ`.
  - Thêm nút **🚀 Bật Web Push đúng giờ (6 lần/ngày)** + **⚡ Thử Push** trong mục Nhắc học và script `tools/gen-vapid.mjs` sinh nhanh cặp khóa VAPID + `CRON_SECRET`.

## 1.53.0 · 2026-12-09
- **Phase 9 — Từ Vựng Màn Hình Khóa, Sửa Icon Badge & Thông Báo Thông Minh (`icons/badge-96.png`, `tools/gen-badge-icon.py`, `sw.js`, `js/reminders.js`, `app.js`)**:
  - Tạo biểu tượng monochrome nền trong suốt **`icons/badge-96.png`** (hình **cuốn sách mở + chữ `I`** trắng trên nền alpha) thay cho `icon-192.png` nền đặc → khắc phục dứt điểm lỗi hiển thị **ô vuông trắng** trên thanh trạng thái Android.
  - Nâng cấp **`sw.js`** đọc trực tiếp IndexedDB dựng thông báo **Thẻ Từ Vựng Màn Hình Khóa** (*Từ + IPA + Trình độ + Nghĩa + Ví dụ ngắn* xen kẽ *Nhắc Phiên Sáng/Chiều/Tối & số thẻ đến hạn*), kèm 2 nút tương tác ngay trên màn hình khóa: **`🔄 Từ khác`** (đổi từ mới lập tức không cần mở app) và **`✅ Đã nhớ`**.
  - Thêm nút **📌 Ghim thẻ từ vựng lên màn hình khóa** (`requireInteraction: true`) trong mục **Nhắc học**, giảm chu kỳ `periodicSync` từ 12 giờ xuống **3 giờ** (khung `07:00–22:00`), và tự làm mới thông báo theo phiên khi mở app.

## 1.52.0 · 2026-12-09
- **Nâng cấp chiều sâu Thủ Thành 3D (`js/td/map.js`, `js/td3d.js`, `app.js`, `styles.css`)**:
  - **Đếm lùi tự động giữa các đợt**: tự động thả đợt sau 14s (Đợt 1) / 10s (các đợt sau), kèm nút gọi sớm thưởng `+15 🪙`.
  - **4 bản đồ 3D có chủ đề & hình dạng đường khác nhau**: *🌿 Làng Khởi Nguyên (chữ S)* · *🏜️ Hẻm Núi Hoàng Hôn (Zic-Zắc chữ M)* · *🌙 Rừng Sương Đêm (Xoắn Ốc)* · *❄️ Thành Cổ Băng Giá (chữ U)* — chọn trực tiếp hoặc tự chuyển màn tiếp theo khi thắng.
  - **Nâng cấp Tháp 1 chạm, giá tăng động & Hiệu ứng Skill 3D**: chạm thẳng mô hình tháp hoặc bấm nút `⬆️ Nâng` để nâng `Lv.1 → Lv.3` (có sao quay 3D trên đầu tháp); giá tháp tăng theo số lượng cùng hệ & số đợt; bổ sung **Liên Hoàn Tiễn** (Cung), **Trụ băng chồi đất + Đóng băng** (Băng), **Cầu lửa parabol + Cột lửa AOE** (Pháo).
  - **5 loại Bẫy & Đạo cụ chiến trường (`💣 Bẫy`)**: 🕸️ Bẫy Chậm (`30 🪙`), 🧊 Bẫy Đóng Băng (`45 🪙`), 🕳️ Bẫy Sập mất 45% máu (`55 🪙`), 💣 Bom Lửa AOE (`60 🪙`), 🪨 **Đá Lăn** ngược từ Cổng Thành nghiền nát cả đường đi (`75 🪙`).
  - **Sửa triệt để Chiêu cuối Phát âm**: đọc trực tiếp `rec.done.alts` (tối đa 5 phương án) kèm timeout an toàn 6s, hiển thị rõ **✅ Chuẩn / ❌ Chưa đúng + từ máy nghe được** hoặc thông báo thiếu quyền Micro để chuyển nhanh sang Gõ từ.

## 1.51.0 · 2026-12-09
- **Đại tu Đồ hoạ 3D cho Thủ Thành 3D (`assets/w3d/td_props.glb`, `tools/blender/build_td_glb.py`, `js/td/map.js`, `js/td3d.js`)**:
  - Dựng bằng **Blender 5.3** bộ 6 công trình kiến trúc Thủ Thành (`td_props.glb`, 85 KB): bệ đá bát giác `td_pad`, chòi vọng gác `td_base_archer`, đài tinh thể băng `td_base_frost`, pháo đài lò lửa `td_base_cannon`, cổng bóng tối `td_portal` và thành trì 2 tháp `td_citadel`.
  - Tái sử dụng toàn bộ **tài nguyên KayKit từ Thế giới 3D (`world.glb`, `rogue/mage/barbarian.glb`, `skel_*.glb`, `weapons.glb`, `anims.glb`, `mobanims.glb`)**: bầu trời xanh pastel ban ngày, mây trôi, núi đồi, rừng cây, Làng Khởi Nguyên phía sau thành trì, đổ bóng mềm `PCFSoftShadowMap`, bóng tròn tiếp đất `blobTex()` và đạn hào quang `glowTex()`.
  - Sửa lỗi gọi `.obj` của `makeActor()` để **100% Tháp & Quái hiển thị nhân vật KayKit 3D thật có vũ khí (`2H_Crossbow`, `2H_Staff`, `2H_Axe`, `Skeleton_Axe/Shield/Crossbow/Staff`) và hoạt ảnh tấn công / di chuyển thật**.

## 1.50.1 · 2026-12-09
- **Sửa lỗi thanh thông báo cập nhật (`.sw-update` trong `styles.css`)**: khắc phục lỗi thu hẹp 50% khiến dòng chữ `"Có bản mới của ứng dụng"` và nút `"Tải lại"` bị rớt xuống 2 dòng và tụt xuống che tiêu đề trang trên điện thoại (`width: max-content`, `white-space: nowrap`, `top: calc(8px + var(--safe-t))`).

## 1.50.0 · 2026-12-09
- **Phase 8 — Dòng game 3D thứ hai: Thủ Thành 3D · Ngôn Ngữ (`js/td3d.js`, `js/td/map.js`, `js/td/quiz.js`, `tests/td3d-play.mjs`)**:
  - Sân khấu 3D Isometric góc nghiêng 45° tối ưu 1 tay trên `390×844` (54% sân khấu 3D trên + 46% bảng câu hỏi/xây tháp dưới, hỗ trợ cả tablet ngang), bản đồ chữ S với 8 ô xây tháp, cổng quái và Cổng Thành 10 tim.
  - 3 hệ tháp (`Lv1–3`) tận dụng mô hình KayKit sẵn có: 🏹 **Tháp Cung** (Từ vựng/Collocation), ❄️ **Tháp Băng** (Nghe Neural HD TTS làm chậm 40%), 🔥 **Tháp Pháo** (Ngữ pháp điền từ nổ lan AOE) chặn **5 đợt quái `skel_*` & Boss Đợt 5** (tốc độ `1x/2x`).
  - Vòng lặp **Hybrid**: trả lời đúng kiếm `+25 🪙` chiến trường + kích **Overcharge** tháp cùng hệ + nạp **⚡ Chiêu cuối** (Phát âm Micro kèm nút chuyển nhanh sang **Gõ 1 từ không gợi ý** cho nơi yên tĩnh); trả lời sai tăng tốc quái 2s và tự động `markWeak()` vào SRS.
  - Chọn trực tiếp nguồn từ từ **Thẻ yếu/Đến hạn** hoặc bất kỳ chủ đề nào trong **25 chủ đề IELTS** ngay tại mục Trò chơi; thưởng EXP/Vàng tuân thủ `GAME_FULL_PER_DAY`.

## 1.49.0 · 2026-12-09
- **Giai đoạn 4 — Hoàn tất hệ thống 25 chủ đề IELTS chuẩn Deep Vocab v2 (1.300 mục từ & collocation)**:
  - Biên soạn mới **10 chủ đề IELTS trọng tâm** (`data/curriculum/{transport,weather,animals,fashion,psychology,globalisation,government,history,language,energy}.json`) gồm **520 mục từ & collocation chuẩn 8 chiều** cùng **10 bài Đọc/Nghe có câu hỏi trắc nghiệm** (nâng tổng giáo trình chủ đề lên **25 chủ đề × 4 bậc `A2–C1` = 1.300 mục, 710 cảnh báo lỗi hay nhầm**, kiểm định 0 lỗi qua `tools/vocab/validate-deep.mjs`).
  - Cập nhật `data/curriculum/index.json` (version 2), hiển thị đủ `25 chủ đề · 10★/bài` trong Kho bài và cập nhật tài liệu hướng dẫn (`README.md`, `docs/SPEC-VOCAB-V2.md`).

## 1.48.0 · 2026-12-09
- **Giai đoạn 3 — Chuẩn hóa toàn bộ 15 chủ đề IELTS (780 mục từ & collocation) lên Deep Vocab v2 (`data/curriculum/*.json`, `tools/vocab/validate-deep.mjs`)**:
  - Biên soạn mới 100% và bổ sung đầy đủ **8 chiều kiến thức** cho cả 15 chủ đề (*Family, Education, Work, Technology, Environment, Health, Travel, Food, Cities, Media, Crime, Economy, Science, Culture, Sport* — mỗi chủ đề 4 bậc `A2–C1`, tổng **480 từ vựng + 300 collocation = 780 mục**): từ loại tiếng Việt chi tiết (`posVi`), cấp độ CEFR, văn phong (`register`), giải thích ngữ pháp & sắc thái (`usage`), ứng dụng IELTS Writing/Speaking (`ieltsUse`), **408 cảnh báo lỗi hay nhầm** (`pitfall`), **2 câu ví dụ chuẩn IELTS** có dịch Việt, cụm **Collocation** đi kèm và mạng lưới **Đồng nghĩa / Trái nghĩa / Họ từ**.
  - Thêm công cụ kiểm định tự động `tools/vocab/validate-deep.mjs` (`0 lỗi` trên cả 15 tệp) và cơ chế tự đồng bộ 1 lần (`curriculumV2`) giúp người học cũ nhận ngay dữ liệu 8 chiều cho các thẻ đã nạp mà không mất lịch ôn SRS.

## 1.47.0 · 2026-12-09
- **Giọng đọc tiếng Anh chuẩn bản xứ Neural HD (`api/tts.py`, `requirements.txt`, `js/speech.js`, Schema v7)**:
  - Kế thừa bộ 8 giọng **Microsoft Edge Neural TTS** chất lượng phòng thu từ `Daily_Intel_English`: Anh–Anh (`Sonia`, `Ryan`, `Libby`), Anh–Mỹ (`Jenny`, `Guy`, `Aria`), Anh–Úc (`Natasha`, `William`), khắc phục tình trạng giọng Web Speech trên điện thoại bị rè hoặc phát âm thiếu chuẩn.
  - Tự động lưu đệm MP3 vào `Cache API` (`ielts-tts-v1`, giữ bền vững qua bản cập nhật SW `ielts-v65`) kết hợp CDN cache 1 năm: nghe lại **0ms** kể cả khi mất mạng, phát chậm `🐢 0.75x` giữ nguyên tông giọng tự nhiên, đọc hội thoại tự tách cặp giọng Nam/Nữ, và tự động fallback mượt sang giọng thiết bị nếu mất mạng ở từ chưa tải.
  - Thêm bộ chọn **Nguồn giọng đọc (Neural HD / Giọng máy)** và **Người đọc cụ thể** ngay trong **Cài đặt học**.
- **Giai đoạn 2 — Vòng học 4 chế độ 10★, Thi vượt cấp & Duyệt/Xuất toàn bộ thẻ (`js/lesson-loop.js`)**:
  - Mỗi chủ đề & bài học nay có **Hub Làm chủ 10★** gồm 4 chế độ: ① **Học thẻ 4 tầng (`1★`)**; ② **Bài tập 3 mức (`3★`: Trắc nghiệm · Điền ngữ cảnh `•••` · Gõ từ không gợi ý)**; ③ **Nghe viết Dictation 3 mức (`3★`, giới hạn `3 → 2 → 1` lượt nghe)**; ④ **Phát âm 3 mức (`3★`, ngưỡng `70% / 80% / 85%` + Checklist "Trước khi đọc")**.
  - Thêm **⚡ Thi vượt cấp chủ đề (`≥85%`)** để người đã nắm vững bỏ qua bài dễ mà vẫn được ghi nhận tiến độ & đẩy lịch SRS sang 7 ngày.
  - Thêm **📋 Trình duyệt toàn bộ thẻ & Xuất CSV (Excel UTF-8) / TSV (Anki, Quizlet)** trong cả trang Chủ đề và Kho bài.

## 1.46.0 · 2026-12-09
- **Giai đoạn 1 — Hệ thống Từ vựng Chuyên sâu 4 tầng (`js/vocab-card.js`, Schema v6, `docs/SPEC-VOCAB-V2.md`)**:
  - Mặt sau thẻ **Ôn tập** & chi tiết từ trong **Kho bài** nay hiển thị đầy đủ 4 tầng: ① Nghĩa + IPA + Loại từ tiếng Việt + `🔊 Nghe` / `🐢 Chậm 0.75x` / `▶ Video YouGlish` / **🎙️ Đọc thử phát âm ngay trên thẻ** (cộng `+1 EXP Phát âm` khi đọc chuẩn); ② **`💡 Giải thích & Cách dùng`** (`usage`, `ieltsUse`, cảnh báo lỗi hay nhầm `pitfall`); ③ **2 câu ngữ cảnh IELTS** tô đậm từ khóa kèm nghe & shadowing từng câu; ④ **Collocation · Đồng nghĩa · Trái nghĩa · Họ từ** chạm để nghe ngay.
  - Thêm chế độ **Gợi nhớ chủ động gõ từ che `•••`** (có `💡 Gợi ý`), nút **đảo chiều `Anh ↔ Việt`**, chế độ tập trung **🧘 Zen** và **phím tắt bàn phím** (`Space`, `A`, `S`, `1–4`).
  - Làm giàu trọn bộ **20 mục từ & collocation** trong `data/sample-lesson.json` đạt chuẩn 8 chiều (tự cập nhật giữ nguyên tiến độ SRS cũ) và tự gắn collocation sẵn có từ `data/vocab/` vào thẻ từ.

## 1.45.0 · 2026-12-09
- Thêm **Hồ sơ nhân vật đầy đủ**: đổi tên (kèm gợi ý tên theo giới tính), chọn giới tính **Nam / Nữ**, chọn **3 hình mẫu nhân vật** phù hợp từng giới tính (*Chiến binh / Nữ hiệp · Pháp sư / Nữ pháp sư · Xạ thủ / Nữ cung thủ*), khẩu hiệu mục tiêu và màn hình tạo nhân vật cho người mới.
- Bổ sung trọn bộ **10 ảnh tiến hóa nhân vật Nữ** (`img/hero/female/hero-01.webp` → `hero-10.webp`) đồng bộ phong cách pixel-art chibi với bản Nam, tự động đồng bộ danh hiệu bậc, báo cáo tuần và ảnh đại diện + lớp nhân vật trong **Thế giới Phiêu lưu 3D**.

## 1.44.2 · 2026-12-09
- Sửa lỗi **Kiểm tra đầu vào** không cộng EXP và chỉ số kỹ năng như thông báo: lần thi đầu nay cộng thật tối đa **150 EXP** (theo tỷ lệ câu trả lời đúng) phân bổ vào 4 kỹ năng đã kiểm tra (`Từ vựng`, `Ngữ pháp`, `Đọc`, `Nghe`), kèm cơ chế cộng bù tự động 1 lần cho người học đã hoàn thành kiểm tra đầu vào trước bản này.

## 1.44.1 · 2026-12-09
- Thiết kế lại phần đầu trang gọn và khoa học hơn: đưa biểu tượng nằm ngang cùng tiêu đề + ngày tháng; trên tab **Hôm nay** ghép cùng hàng với thanh nhịp cộng đồng (tiết kiệm hơn 100px chiều dọc để thấy ngay thẻ nhân vật, ví và lộ trình).

## 1.44.0 · 2026-12-09
- Thêm **thanh nhịp cộng đồng** ở màn hình **Hôm nay** (`js/pulse.js` + Vercel Serverless `api/pulse.js` nối Upstash Redis): hiển thị số người đang học online (cửa sổ 90 giây) và tổng lượt truy cập, tự ẩn gọn khi ngoại tuyến hoặc chưa cấu hình Redis.

## 1.43.0 · 2026-12-09
- Thế giới 3D: **gỡ tính năng xây/đặt khối** (nút 🧱) vì gây rối tầm nhìn và ít tác dụng; vẫn giữ khai thác tài nguyên, vật phẩm và bàn đố vui.
- Thêm **Bản đồ thế giới**: chạm minimap để mở toàn cảnh các vùng và **dịch chuyển nhanh** tới vùng gần (hoặc vùng xa qua Cổng Thời Không).
- Thêm hai câu đố học từ ở Bàn đố vui: **Ô chữ** (hai từ giao nhau) và **Câu cá chữ** (chạm đúng con cá theo nghĩa trước khi hết giờ).
- **Làm đẹp Cửa hàng và Lò rèn**: Thương nhân có quầy hàng mái sọc, Thợ rèn có lò đá + ống khói + than hồng + đe, mỗi nơi một đặc trưng.

## 1.42.2 · 2026-12-09
- Sửa lỗi Thế giới 3D: bài nghe không còn phát tiếp khi người chơi chạy hoặc đã đánh xong quái — audio dừng ngay khi đóng bảng hoặc khi trả lời.
- Giọng đọc rõ hơn (cả app, mọi bài tập): chọn giọng tiếng Anh đúng chất giọng đã cài (Anh/Mỹ/Úc), ưu tiên giọng tự nhiên (Google/Microsoft/Natural), tránh giọng máy thô.
- Phân biệt người nói: bài nghe hội thoại (trong luyện tập và trong game) nay mỗi người một giọng theo giới tính; mỗi NPC trong game cũng có giọng riêng.

## 1.42.1 · 2026-12-09
- Thêm khối ghi chú ở mục "Gói hình game" (Cài đặt): nói rõ bấm lưu để chơi khi không có mạng, chỉ ~52 KB, lưu một lần, cập nhật app không phải tải lại.

## 1.42.0 · 2026-12-09
- Tinh chỉnh tablet nằm ngang: các danh sách bài học và trò chơi chia 2 cột cho đỡ trống, dễ nhìn hơn. Giữ 1 cột cho lịch sử, bản ghi, hộp thưởng và lộ trình tháng (danh sách có thứ tự).

## 1.41.0 · 2026-12-09
- Giao diện cho máy tính bảng đặt nằm ngang (tablet landscape, từ 840px rộng + hướng ngang):
  - Thanh điều hướng chuyển từ đáy lên cạnh trái, xếp dọc, nút to hơn và làm nổi tab đang chọn.
  - Nội dung rộng hơn (tối đa 860px) và canh giữa phần còn lại; bỏ khoảng trống chừa cho thanh dưới.
  - Thông báo canh giữa vùng nội dung. Bản điện thoại dọc giữ nguyên; chỉ thêm, không sửa bố cục cũ.
- Thế giới 3D vốn hợp màn hình ngang nên giữ nguyên HUD.

## 1.40.0 · 2026-12-09
- Tác giả, bản quyền và ghi công:
  - Cài đặt của app và Cài đặt trong Thế giới 3D có mục giới thiệu tác giả Lê Bá Đăng Hoàng · DHsystem (liên hệ 0343019101). Ứng dụng là trang học tập phục vụ cộng đồng và giải trí.
  - Ghi rõ bản quyền trí tuệ và ý tưởng thuộc về tác giả; câu miễn trừ về nhãn hiệu IELTS. Giao diện chỉ hiện thông tin tác giả, không liệt kê thư viện hay nguồn tài nguyên.
- Màn hình chờ của game ghi tên tác giả; cổng làng có biển gỗ "Làng Khởi Nguyên" ghi tên tác giả.
- Thêm tệp `LICENSE`.
- Chống sao chép (an toàn): giấu chữ ký tác giả trong mã (thẻ meta, chú thích HTML, hằng `SIGNATURE` ẩn, mã định danh `DHSYS-LBDH-2026-IMND-7F3A9C`) làm bằng chứng nếu bị sao chép; dòng bản quyền hiện trong Console khi mở Công cụ lập trình.

## 1.39.2 · 2026-12-09
- Rà soát trước khi triển khai: vùng đất ở xa (khuất trong sương) tự ẩn để không tốn lượt vẽ trên điện thoại; câu hỏi khi chế đồ có nút Thôi.

## 1.39.1 · 2026-12-09
- Túi đồ: ô giữa thẻ Trang bị hiện nhân vật 3D thật thay cho ảnh tĩnh. Mặc vũ khí hay khiên nào thì thấy ngay trên tay; vuốt để xoay, chạm để nhân vật vung vũ khí.

## 1.39.0 · 2026-12-09
- Đại thế giới liền mạch: 10 map nối thành một con đường từ làng tới Thiên Cung, đi bộ được, Cổng Thời Không thành lối đi nhanh.
- Hiệu ứng môi trường:
  - Tia nắng ban ngày.
  - Cỏ và bụi rạp khi đi qua.
  - Dấu chân trên cát và tuyết; lá, cát bắn lên khi lội.
  - Chạy vụt sát quái thì quái giật mình.
- Khai thác và xây dựng:
  - Chặt cây 🪵, đập đá 🪨, đào pha lê 🔷, hái lá thuốc 🌿; tên tiếng Anh được đọc to.
  - Nút 🧱 xây khối 1 m bằng 5 loại khối điểm ảnh tự vẽ.
  - Ném đá trong trận: trừ 10% máu quái, không bao giờ hạ gục.
- Câu đố đồ chơi: Đẩy đá chữ (Sokoban), Rút gỗ, Lắp ghép câu. Có trong hòm đồ và ở 🎲 Bàn đố vui trong làng.
- Túi đồ dạng lưới:
  - 4 thẻ: Trang bị (hình nhân vật và ô đồ), Vật phẩm, Nguyên liệu, Chế tạo.
  - 5 vật phẩm dùng được: chạy nhanh, đá phát sáng, vòng phép, thuốc hồi máu, bùa đá.
  - Vật phẩm chế từ nguyên liệu (kèm một câu từ vựng) hoặc mua bằng vàng.

## 1.38.0 · 2026-12-09
- Thế giới 3D có 10 map ứng với 10 bậc, mỗi map một nền văn hoá và một boss riêng:
  - Đồng Cỏ (làng quê Việt), Rừng Trúc Sương (Đông Á), Thành Cổ (châu Âu trung cổ), Đền Bóng Tối (Đông Nam Á cổ).
  - 6 vùng mới qua Cổng Thời Không: Sa Mạc Kim Tự Tháp (Ai Cập), Rừng Mưa Ngọc Bích (Maya), Vịnh Băng (Bắc Âu), Thành Đá Trắng (Hy Lạp), Cao Nguyên Lửa Thiêng (Ba Tư), Thiên Cung Mây.
  - Map k mở khi đạt Bậc k−1; mỗi vùng mới có 3 loại quái riêng.
- Rồng Cổ Đại vẽ lại theo kiểu low-poly góc cạnh, dời lên Thiên Cung (map 10). Thêm Nhân Sư, Báo Thần, Khổng Lồ Băng, Xà Vương ba đầu, Phượng Hoàng Lửa.
- Cả 10 boss: mỗi đòn tối đa 20% máu, nổi giận dưới 50% máu, thưởng lần đầu mỗi ngày.
- Vũ khí đánh khác nhau: cận chiến áp sát và mạnh hơn, nỏ đứng xa và có thể né, gậy phép đứng giữa và hồi máu.
- NPC nhiệm vụ ở mỗi map: dấu ! khi có nhiệm vụ, ? xám khi đang làm, ? vàng khi xong cần báo cáo.

## 1.37.0 · 2026-12-09
- Thế giới 3D Chặng 2: Thành Cổ B2–C1 và Đền Bóng Tối C1–C2 phía bắc Rừng Trúc Sương, 3 loại quái mới, 3 hòm đồ mới.
- Boss Rồng Cổ Đại ở đấu trường Đền Bóng Tối:
  - Cần ít nhất 5 câu đúng để hạ (mỗi đòn tối đa 20% máu).
  - Nổi giận khi còn dưới 50% máu và phun lửa khi phản đòn.
  - Thắng lần đầu mỗi ngày thêm 🔮 và 💠.
- Linh thú đi theo đánh thêm một đòn sau mỗi 3 câu đúng liên tiếp.
- Cốt truyện 9 chương do Trưởng làng giao. Thưởng chương là vàng, Linh Cầu, đá; tiến độ chỉ tăng khi làm xong việc thật.
- Giao diện: 4 nút kỹ năng cách đều, không đè nhau; ô nhập 16px để iPhone không tự phóng to.
- Bỏ các tên mượn từ game khác trong dữ liệu cũ.

## 1.36.0 · 2026-12-09
- Sửa BUG-4: Lật cặp không còn hạ bậc thẻ khi lật sai vị trí; mỗi thẻ chỉ bị ghi "yếu" và hạ bậc tối đa 1 lần/ngày; trả lời đúng giảm "yếu", lên bậc 3 thì xoá; thẻ chưa học không bị ghi.
- Sửa BUG-6: thông báo nền đếm thẻ theo cùng công thức với app (thẻ đến hạn + thẻ mới còn lại trong ngày); mở IndexedDB không kèm số phiên bản.
- ENH-10: Gói Đọc/Nghe thành đề cho kiểm tra đầu vào, thi thử, ải Band, thử thách lên bậc và trận Đọc/Nghe ở Thế giới 3D; bài vừa luyện trong 7 ngày không vào đề; thử thách bậc 8–10 dùng đề Task 2 của gói Viết; bài nghe hội thoại đọc 2 giọng.
- ENH-11: nhiệm vụ Nghe/Đọc mở thẳng bài kế tiếp trong gói, nhiệm vụ Nói mở chủ đề Gói mẫu chưa ✓.
- Tài liệu: README, TRACKER, HANDOFF cập nhật tới bản hiện tại; thêm tệp này.

## 1.35.0 · Gói Nói 12 chủ đề Part 1/2/3: cụm từ và hội thoại mẫu song ngữ
## 1.34.0 · Gói Nghe 30 bài A2–B2: hội thoại hai giọng, điền phiếu, chép chính tả
## 1.33.0 · Viết từng bước: 6 đề Task 1 + 8 đề Task 2, khung câu, cụm từ, đoạn mẫu
## 1.32.0 · Gói Đọc 30 bài A2–B2
## 1.31.0 · Ngữ pháp chương 4–6 vào lộ trình
## 1.30.0 · Lộ trình học liền mạch, xen kẽ ngữ pháp
## 1.27.0–1.29.0 · Khoá Ngữ pháp nền tảng 20 bài, học bằng hình ghi nhớ và game
## 1.22.0–1.26.0 · Thế giới 3D thay Thế giới 2D: nhân vật 3D theo 11 bậc, hòm giải đố, hang động, chế độ thư giãn
## 1.17.0–1.21.2 · Thế giới 3D (tính năng phụ ở thẻ Trò chơi): đánh quái bằng câu hỏi 4 kỹ năng, trang bị, dân làng
## 1.15.0–1.16.0 · Thế giới 2D (đã bỏ ở 1.22.0)
## 1.10.0–1.14.0 · Kỷ luật 3 phiên/ngày, bộ đề, Viết/Nói có tiêu chí, kế hoạch tuần từ Claude
## 1.6.0–1.9.0 · Band 0 → 8.5, bậc 0 → 10, chỉ số theo kỹ năng, lộ trình chủ đề, kho từ A1–C2
## 1.0.0–1.5.1 · Bản đầu: ôn tập ngắt quãng, trò chơi, nghe/đọc, nhiệm vụ, vàng, Tháp thử thách
