# SPEC · IELTS Mỗi Ngày

Phiên bản đặc tả: 1.0 · cập nhật 30/12/2026 · ứng với app v3.34.1 (service worker `ielts-v218`, gói hình `ielts-assets-v10`)

### Tiến độ trong Thế giới game
Thú đi luyện lấy từ ô đang chọn trong spiritPets. Giữ nguyên bộ sưu tập Phiêu lưu. Mỗi trận Phiêu lưu thắng hoặc bắt được thú và mỗi ván Thủ thành kết thúc đủ điều kiện chỉ tính một lần thưởng luyện cho thú đã tham gia. Thưởng nhiệm vụ tính riêng. Solo giữ bảng thưởng bãi săn. Band gợi ý theo cấp câu hỏi nội bộ, có thông báo nếu phải dùng đề hỗn hợp.

## 1. Vấn đề và mục tiêu

Người học có 1 năm (12/2026 → khoảng 11/2027) để thi IELTS, lâu không dùng tiếng Anh, học theo bài trên lớp và cần một công cụ trên điện thoại để:

1. Nhớ lâu từ vựng, collocation, ngữ pháp từ chính bài học của mình (không phải bộ từ có sẵn).
2. Luyện đủ 4 kỹ năng mỗi ngày, có người "dẫn đường" để không phải tự nghĩ hôm nay học gì.
3. Có động lực như chơi game: nhiệm vụ, phần thưởng, chỉ số nhân vật phản ánh đúng năng lực thật.
4. Đo được tiến bộ (ước tính Band) và gửi dữ liệu cho Claude để điều chỉnh lộ trình.

**Thước đo thành công**

| Chỉ số | Mục tiêu |
|---|---|
| Số ngày học / tuần | ≥ 5 |
| Thẻ "nhớ chắc" (giữ ≥ 14 ngày) | tăng đều mỗi tuần |
| Ải Band vượt qua | 5.0 trước tháng 4, 5.5 trước tháng 6, 6.5 trước tháng 10/2027 |
| Báo cáo gửi Claude | 1 lần / tuần |

## 2. Người dùng

Một người học duy nhất, dùng điện thoại (Android hoặc iPhone), giao diện tiếng Việt. Dữ liệu chỉ nằm trên máy người học.

## 3. Ràng buộc bắt buộc

- **Kỹ thuật:** PWA tĩnh, JavaScript thuần (ES module), không có bước build, không framework. Dữ liệu ở IndexedDB. Chạy offline bằng service worker. Host tĩnh trên Vercel.
- **Không có máy chủ:** không đăng nhập, không đồng bộ đám mây, không gọi API AI từ app.
- **Thiết kế:** phong cách tối giản kiểu Notion, chỉ chế độ sáng, icon nét mảnh, emoji làm biểu tượng trang.
- **Bản quyền:** mọi hình ảnh, nhân vật, đề thi đều tự làm. Không dùng tài sản của MapleStory, anime hay đề IELTS thật.
- **Trung thực:** không hứa thông báo đẩy trên iPhone khi chưa có Web Push server. Mọi điểm Band trong app ghi rõ là "ước tính". Thanh "đang học cùng / lượt truy cập" chỉ hiện số đo thật từ `/api/pulse` (v3.2.1 bỏ số nền và số ngẫu nhiên); số online quá 3 phút hiện "—".
- **Chỉ số không cộng tay:** EXP, chỉ số, vàng chỉ đến từ việc đã làm xong. Ô nhiệm vụ chỉ tự đánh dấu.

## 4. Chức năng (hiện có ở v1.3)

### 4.1 Nhập bài học
- Người học chụp ảnh bài → Claude trả JSON → dán vào ⚙︎ "Thêm bài học".
- Định dạng: `{lesson, vocab[word, ipa, pos, meaning, example, example_vi], collocations[phrase, meaning, example], grammar[title, rule, examples, quiz[q, a, explain]], reading/listening[title, text, audio?, questions[q, options?, answer, explain]], bank?}`.
- Khoá `bank` (tuỳ chọn) bổ sung câu hỏi cho bộ đề kiểm tra, cùng cấu trúc `data/tests.json`. Câu được nhận diện theo loại + cấp + nội dung: nhập lại bài đã sửa thì thay câu cũ, không tạo bản trùng.
- Sao lưu / khôi phục toàn bộ dữ liệu ra file JSON. Khôi phục kiểm tra tệp trước, tự xuất bản hiện tại (`…-truoc-khoi-phuc.json`), rồi thay dữ liệu trong một transaction: tệp hỏng không làm mất gì.

### 4.2 Lặp lại ngắt quãng
- Bước học [1, 10] phút, sau đó thang [1, 3, 7, 14, 30, 60, 120, 240] ngày.
- Thẻ mới luôn kèm 1 bài tập ngay sau thẻ.
- Sai ở bất kỳ đâu (game, kiểm tra, khởi động) → `markWeak` đưa thẻ đã học về ôn hôm nay, tối đa 1 lần mỗi ngày mỗi thẻ (thẻ chưa học không bị ghi). Sai 3 ngày → tự đánh dấu từ khó. Lật cặp không gọi `markWeak` (lật sai là nhớ vị trí). Trả lời đúng (`markRight`, 1 lần/ngày) hoặc ôn Được/Dễ giảm `weak` 1; thẻ lên bậc 3 thì `weak = 0` (v1.36).
- App tự mở phần Ôn tập khi có thẻ đến hạn. Nút "Học tiếp" luôn chỉ bước tiếp theo.

### 4.3 Game từ vựng
Thẻ ghi nhớ, Trắc nghiệm, Ghép từ, Nghe & viết, Đúng hay Sai 60 giây, Xếp chữ, Lật cặp, Đánh boss, Luyện ngữ pháp, Tháp thử thách (mục 4.10). Bài tập liên kết: Điền từ vào đoạn, Ghép collocation, Viết câu nối chủ đề, Xếp từ theo chủ đề. Game ưu tiên từ yếu (`weightedPick`).

### 4.4 Luyện kỹ năng
Nghe (TTS hoặc audio), Đọc (tô sáng từ đã học), Phát âm (nhận giọng nói của trình duyệt), IPA, **Nói Part 1/2/3** (`data/speaking.json`, thẻ đề theo Part, đồng hồ 1 phút chuẩn bị + 2 phút nói có âm báo cho Part 2, ghi âm cục bộ bằng MediaRecorder nghe lại & nút xoá, lưu `meta.speakings`), **Viết Task 1/2 & Nhật ký** (`data/writing.json`, biểu đồ tự vẽ SVG cho Task 1, dàn ý mẫu, tối thiểu 150/250 từ mới nộp được, bảng tự chấm 4 tiêu chí TR/CC/LR/GRA ước tính, lưu `meta.writings` và tự đính kèm bài viết gần nhất vào báo cáo gửi Claude).

### 4.5 Kinh tế game
| Độ khó | EXP | Vàng | Kim cương |
|---|---|---|---|
| Dễ | 10 | 10 | – |
| Vừa | 20 | 25 | – |
| Khó | 35 | 60 | – |
| Thử thách | 60 | 120 | 1 |

- Kỹ năng trọng tâm (2 kỹ năng yếu nhất theo bài kiểm tra) được thưởng x1,5.
- Thưởng theo kết quả: game cho vàng/EXP theo tỉ lệ đúng (0 đúng = không thưởng, không tính nhiệm vụ); 8 lượt game đầu mỗi ngày đủ thưởng, 8 lượt sau một nửa, sau đó không thưởng. Thẻ ghi nhớ chỉ có thưởng khi đã ôn lại thẻ "Chưa nhớ".
- Đọc/Nghe: 4 EXP mỗi câu đúng, mỗi bài được thưởng một lần mỗi ngày. Nói: cần ≥ 30 giây và, khi máy nhận được giọng nói, ≥ 25 từ.
- Mọi thay đổi số đếm trong `meta` (EXP, vàng, vật phẩm, nhật ký) đi qua `updateMeta` (đọc và ghi trong một transaction).
- Mỗi ngày giữ ôn 20 lượt và chọn 6 mục trong kho đủ điều kiện. Mỗi tuần giữ học 5 ngày và chọn 5 mục khác, trừ khi có kế hoạch nhập đang hiệu lực. Xét tối đa 6 kỳ gần nhất cùng kỹ năng trọng tâm. Tránh lặp 3 thử thách kỳ trước nếu đủ lựa chọn. Thành tích gồm 7 loại.
- IndexedDB lưu bộ đã chọn tại questDay, questWeek và chal. Nâng cấp giữa kỳ có thưởng thì giữ bộ mặc định cũ tới kỳ sau. Nhật ký vẫn cộng hoạt động từ các nguồn học hợp lệ. Bài trên thẻ là gợi ý, ưu tiên bài chưa nộp và tránh 7 lần gợi ý gần nhất khi có thể. Nói Part 2 cần 60 giây, Part 1 và 3 cần 30 giây.
- Xong hết nhiệm vụ ngày: +35 EXP, +1 rương, +100 vàng. Nhiệm vụ tuần 50–75 EXP, thành tích 20 EXP × bậc, ải Band lần đầu 60 EXP × số ải, thi thử 80 EXP × tỉ lệ đúng (v1.6 giảm khoảng một nửa so với trước).
- Bình EXP: +50% trong 30 phút, giá 200 vàng.
- Vàng thưởng nhân theo bậc: × (1 + 0,1 × bậc). Thử thách thăng bậc đỗ: 200 × bậc mới vàng (nhân hệ số bậc mới), bậc mới kim cương, 1 rương, không EXP.
- Vật phẩm: Rương, Bùa giữ chuỗi (tự dùng), Bình EXP x2 (30 phút), Thẻ gợi ý, Bình máu. Thú cưng và danh hiệu mua bằng vàng hoặc kim cương.

### 4.6 Nhân vật và chỉ số
- 7 kỹ năng: Từ vựng, Ngữ pháp, Nghe, Đọc, Nói, Viết, Phát âm.
- Chỉ số = điểm khởi đầu từ kiểm tra đầu vào + `1 + floor(sqrt(EXP_kỹ_năng / 6))`.
- **Bậc và chỉ số. Chi tiết: `docs/RANK.md`.**
  - 11 bậc: bậc 0 Tân binh (Band 0) → bậc 10 God (Band 8.5); Band theo bậc: 0 / 2.0 / 3.0 / 3.5 / 4.0 / 4.5 / 5.0 / 5.5 / 6.5 / 7.5 / 8.5.
  - Mỗi bậc, 7 chỉ số (Từ vựng, Ngữ pháp, Nghe, Đọc, Nói, Viết, Phát âm) đi từ 0 tới 100. Làm xong việc của kỹ năng nào thì chỉ số đó tăng: điểm = EXP ÷ giá bậc (2, 4, 7, 11, 16, 23, 32, 45, 65, 95 EXP/điểm).
  - Đủ 100 cả 7 chỉ số mới được thi **Thử thách thăng bậc**: có giờ, trộn từ vựng, ngữ pháp, đọc, nghe, từ của người học; từ bậc 3 có phần Viết (60 → 280 từ). Cấp đề, số câu, giây/câu và % cần đạt (60% → 88%) tăng theo bậc. Trượt: mai mới thi lại, không mất chỉ số. Đỗ: lên bậc, chỉ số về 0.
  - 10 ảnh nhân vật cho 11 bậc: bậc 9 (Band 7.5) dùng ảnh bậc 8 thêm hào quang, chờ `hero-11.webp`.
  - Khi chưa có `meta.rank`: tạo ở bậc 0, chỉ số khởi đầu = EXP đã có ÷ 2 (tối đa 100), không xoá dữ liệu.
  - Kiểm tra đầu vào lần đầu thưởng tối đa 150 EXP (tính theo tỷ lệ làm đúng) phân bổ vào chỉ số 4 kỹ năng đã thi (`voc`, `gra`, `rea`, `lis`), cùng 150 vàng và 1 rương; làm lại chỉ nhận 40 vàng (không farm EXP).
- Biểu tượng app: God of Lang (dạng 10) trên nền xanh đêm.

### 4.7 Kiểm tra và lộ trình
- **Kiểm tra đầu vào**: 10 từ vựng, 10 ngữ pháp, 2 bài đọc, 2 bài nghe (cấp 2 và 4), 3 câu tự đánh giá. Ra Band ước tính từng kỹ năng, đặt điểm chỉ số khởi đầu, chọn kỹ năng trọng tâm. Làm lại sau 30 ngày.
- **Ải thi lên Band**: 5 ải (4.0, 5.0, 5.5, 6.5, 7.5), mỗi ải 22 câu, qua khi đúng 70%, qua ải trước mới mở ải sau. Bộ đề gốc `data/tests.json` có ≥ 18 từ vựng, ≥ 18 ngữ pháp, ≥ 3 bài đọc và ≥ 3 bài nghe mỗi cấp; hỗ trợ thêm dạng IELTS **Matching headings**, **Sentence completion** (đọc) và **Form completion** (nghe, chấm điền từ không phân biệt hoa thường/khoảng trắng thừa/mạo từ). Câu/bài đã làm đúng được ghi vào `meta.seenCorrect` và không lặp lại trong 14 ngày nếu còn đủ đề.
- **Thi thử tổng hợp**: trộn mọi cấp và từ của người học.
- **Lộ trình**: 4 giai đoạn (tháng 1–2, 3–5, 6–9, 10–12), Band mục tiêu chỉnh được.
- **Báo cáo cho Claude & Lịch sử tuần (v1.14)**: nút sao chép báo cáo dạng chữ (gồm chỉ số, kết quả thi, 7 ngày gần nhất, từ hay sai, bài viết gần nhất kèm tự chấm) đồng thời tự lưu bản tóm tắt tuần vào `meta.reports` (tối đa 26 tuần, đi kèm bản sao lưu). Trang Lộ trình vẽ biểu đồ đường SVG nét mảnh kiểu Notion hiển thị **Band ước tính** theo tuần và so sánh 7 kỹ năng.
- **Nhập kế hoạch tuần JSON từ Claude (v1.14)**: dán JSON `{week, note, focus[], quests[], lessons[]}` ở Cài đặt hoặc Lộ trình (mẫu `data/sample-weekplan.json`). App kiểm tra hợp lệ trước khi lưu vào `meta.weekPlan`; trong tuần đó `focus[]` thay thế kỹ năng trọng tâm (thưởng x1,5) và `quests[]` thay thế nhiệm vụ tuần mặc định. Phần thưởng nhiệm vụ tuần lấy cố định theo độ khó (`WEEKLY_REWARD`), không nhận EXP/vàng tuỳ ý, chỉ tự đánh dấu từ nhật ký học thật, và hết tuần tự quay về mặc định.

### 4.8 Nhắc học
File .ics hoặc link Google Calendar (tin cậy). `periodicSync` trên Android (không đảm bảo). Huy hiệu số thẻ đến hạn.

### 4.9 Gói hình game (v1.4)
- Phong cách **fantasy Âu Mỹ**, tự thiết kế; lấy cảm hứng từ game nhập vai pixel nhưng không dùng tên, hệ thống hay hình của game nào.
- `assets/<module>/`: characters, npcs, monsters, weapons, items, map-tiles, plants, architecture (town, countryside, village, hermitage), quests, decorations. Mô tả ở `assets/README.md`.
- Hình pixel viết dạng lưới chữ `.px`, dựng ra `.svg` bằng `node tools/pixel/build.mjs` (chỉ khi sửa hình; app vẫn không có bước build). Nhân vật và NPC sẽ thay bằng ảnh làm từ VRoid Studio (`assets/VROID.md`).
- Thêm 26 hình CC0 từ Kenney Tiny Dungeon (`kd-*.png`, tệp `.px` cùng tên chỉ giữ tên và nguồn; ghi ở `assets/LICENSES.md`). Thư viện và kho hình đã khảo sát: `docs/GAME-LIBS.md`.
- Ngân sách cả gói ≤ 600 KB (hiện 72 hình, 52 KB). Hình lưu trên máy người học ở kho cache riêng `ielts-assets-v2` (gồm cả mô hình 3D `assets/w3d/*.glb`), không bị xoá khi app cập nhật mã. Sửa hay thay bất kỳ tệp nào trong `assets/` thì phải tăng số kho này ở cả `sw.js` và `js/balance.js`.
- Mỗi hình có tên tiếng Anh làm từ vựng; Cài đặt → "Gói hình game" xem toàn bộ, bấm để nghe đọc, lưu cả gói về máy.

### 4.10 Tháp thử thách (v1.5)
- Leo tầng bằng câu hỏi: mỗi tầng một quái, đúng 3 câu là hạ (boss tầng 10, 20, 30… cần 6 câu). 3 tim, sai mất 1 tim và từ đó được đánh dấu yếu; hết tim là hết lượt.
- Dạng câu theo tầng: nghĩa của từ (từ tầng 1), từ của nghĩa (từ tầng 11), nghe chọn từ và ngữ pháp (từ tầng 21).
- Điểm lưu: lượt mới bắt đầu ở tầng đầu của nhóm 5 tầng chứa tầng cao nhất (cao nhất 9 → bắt đầu tầng 6).
- Thưởng chỉ khi vượt tầng **mới** (cao hơn kỷ lục): `4 + ceil(tầng/3)` vàng và 4 EXP Từ vựng; boss mới: 30+tầng EXP, 40+2·tầng vàng, 1 kim cương, 1 rương. Leo lại tầng cũ không có thưởng. Không cần thư viện game, hình lấy từ `assets/monsters/`.
- Lưu ở `meta` khoá `tower` `{best, runs, last}`.
- Đồ hoạ (v1.5.1, chỉ CSS + hình có sẵn, 0 KB thêm): tường gạch, 2 đèn lồng có ánh sáng, cờ, bụi sáng bay; màu nền theo nhóm tầng (1–10 nâu, 11–20 xanh, 21+ tím), boss có viền và bóng đỏ. Đúng: hiệp sĩ lao tới, vệt chém, số sát thương; hạ quái: quái tan, "Hạ gục!", xu bay (chỉ khi tầng mới). Sai: quái lao vào, màn rung, mất tim. Máu quái hiện bằng ô. Tắt chuyển động nếu máy bật "giảm chuyển động".

### 4.11 Hộp chúc mừng (v1.6)
- Một hộp dùng chung `celebrate()` có hàng đợi (không chồng nhau): khung vàng, tia sáng xoay, hoa giấy; tím khi tiến hoá, xanh khi thông báo.
- Dùng cho: thăng bậc (ảnh dạng mới + huy hiệu Band), đủ 100 chỉ số (mời đi thi), giới thiệu hành trình 11 bậc, mở rương (rương rung rồi bật quà), xong hết nhiệm vụ ngày, nhiệm vụ tuần, thành tích, hạ boss Tháp. Một chỉ số đầy 100 chỉ báo bằng thông báo nhỏ.

### 4.12 Lộ trình chủ đề (v1.8)
- Kho bài → "Lộ trình chủ đề IELTS": 15 chủ đề IELTS hay gặp (gia đình, giáo dục, công việc, công nghệ, môi trường, sức khoẻ, du lịch, ẩm thực, thành phố, truyền thông, pháp luật, tiền bạc, khoa học, văn hoá, thể thao).
- 4 trình độ theo khung CEFR mà các kỳ thi Cambridge dùng, quy đổi sang band: A2 (3.0–3.5, bậc 0–3), B1 (4.0–5.0, bậc 4–6), B2 (5.5–6.5, bậc 7–8), C1 (7.0–8.5, bậc 9–10). App gợi ý trình độ theo bậc hiện tại.
- Mỗi chủ đề × trình độ: 8 từ vựng + 5 collocation (IPA, từ loại, nghĩa, ví dụ Anh–Việt, hình minh hoạ), một số có bài đọc hoặc bài nghe ngắn kèm 3 câu hỏi. Tổng 780 mục.
- Trang chủ đề: thẻ bìa màu theo chủ đề, xem từng từ (bấm nghe), nút "Thêm vào bài học của tôi" nhập đúng định dạng bài học (4.1). Thêm vào không cộng EXP hay vàng; EXP và chỉ số chỉ tăng khi ôn và làm bài.
- Hình minh hoạ là emoji (không bản quyền, 0 KB). Trường `img` của thẻ cũng nhận đường dẫn ảnh (`./img/...`) để thay bằng ảnh thật sau này.
- Nội dung soạn mới hoàn toàn, nguồn ở `tools/curriculum/src/*.txt`, chạy `node tools/curriculum/build.mjs` để tạo `data/curriculum/*.json` (xem `docs/CURRICULUM.md`).

### 4.13 Kho từ tự động (v1.9)
- Khoảng 8.600 từ A1 → C2 (danh sách CEFR-J 1.5 và Octanove C1/C2, ghi nguồn) cùng vài nghìn collocation, mỗi mục có IPA, nghĩa, ví dụ Anh–Việt và emoji.
- App tự giữ đủ thẻ mới mỗi ngày: số thẻ chưa học < "Số thẻ mới mỗi ngày" (mặc định 40) thì lấy tiếp theo thứ tự CEFR. Không nút nhập, không cộng điểm khi nhập.
- Cài đặt: chọn trình độ bắt đầu, xem đang ở phần nào. Chi tiết trong `docs/VOCAB.md`.

### 4.14 Kỷ luật học tập & Kiểm tra trí nhớ (v1.10)
- **3 phiên học/ngày**: chia 3 khung cố định Sáng (`<12h`), Chiều (`12h–18h`), Tối (`≥18h`), tự đánh dấu khi làm xong hoạt động học (không tự tick). Nhắc học 3 lần/ngày bằng tệp lịch `.ics` (3 sự kiện lặp hằng ngày) và 3 link Google Calendar; chỉnh được 3 khung giờ trong Cài đặt.
- **Phạt thiếu phiên & Chế độ kỷ luật**: hỗ trợ 3 mức (Nhẹ / Nghiêm vừa / Rất gắt) chỉnh trong Cài đặt. Mặc định Nghiêm vừa: ngày có học nhưng thiếu phiên trừ 15 EXP và 20 vàng mỗi phiên thiếu.
- **Bỏ ≥ 1 ngày không học & không làm quest**: trừ 30 EXP, 60 vàng, 5 điểm mỗi chỉ số (ngày liên tiếp thứ 2: -8 điểm, ngày 3+: -10 điểm/ngày) và bật **Bài kiểm tra trí nhớ bắt buộc** (10 câu, ưu tiên từ đã học, đạt ≥ 70%), đồng thời **tạm khoá thưởng mới** cho tới khi nộp bài. Trượt bị phạt nặng thêm: -15% chỉ số hiện tại (tối thiểu -5 điểm), -50 vàng, -40 EXP và đưa toàn bộ từ sai về ôn ngay (`markWeak`). Xem được lịch sử kỷ luật 30 ngày ngay trên màn Hôm nay.
- **Tụt bậc**: khi 7 chỉ số tụt về trung bình 0 và đang ở bậc > 0, tự động tụt bậc (`rank.tier` giảm, đổi Band & ảnh nhân vật; sàn bậc 0, không âm).
- **Bùa giữ chuỗi (`freeze`)**: ngày được đóng băng được miễn phạt vắng mặt và không kích hoạt bài kiểm tra trí nhớ. Không phạt hồi tố ngày trước khi bật tính năng.

### 4.15 Ngữ pháp nền tảng (v1.27)
- Kho bài → "Ngữ pháp nền tảng": khoá 20 bài tự soạn, 3 chương (Câu đơn và các thì hiện tại; Thì quá khứ, tương lai và động từ; Mở rộng câu và nối ý), trình độ A1 → B1. Nội dung ở `data/grammar/ch1.json`, `ch2.json`, `ch3.json`; mã ở `js/grammar.js`.
- Mỗi bài: mục tiêu, 2–4 phần lý thuyết tiếng Việt kèm công thức, ví dụ Anh–Việt (bấm nghe), lỗi hay gặp (sai → đúng → vì sao), mẹo IELTS, 8 câu luyện (trắc nghiệm, điền từ, xếp cụm thành câu) có giải thích.
- Học theo thứ tự: đúng từ 6/8 câu thì qua bài và mở bài sau; lần qua đầu tiên thêm các câu điền từ vào Ôn tập (bài "Ngữ pháp nền tảng").
- EXP: mỗi câu đúng +2 EXP Ngữ pháp và ghi `log.grammar`, chỉ ở lượt làm đầu tiên trong ngày của mỗi bài. Đọc lý thuyết không cộng gì.
- Từ v1.28: bài học là các thẻ trượt ngắn (vuốt hoặc bấm Tiếp): thẻ đầu là **hình ghi nhớ + mẹo nhớ** (`memo`, `visual`), mỗi thẻ lý thuyết có thể có hình riêng (`theory[].v`), ví dụ tô màu theo vai trò trong câu (`[S:…]`, `[V:…]`…), lỗi hay gặp chạm để lật. Hình vẽ bằng SVG từ dữ liệu (`js/grammar-art.js`: đoàn tàu câu, rổ phân loại, cây quyết định, trục thời gian).
- Dạng bài tập thêm: **Tìm lỗi sai** (`spot`: chạm từ sai rồi chọn cách sửa) và **Phân loại** (`sort`: xếp từng cụm vào nhóm). Qua bài khi đúng từ 75% số câu.
- **Game phân loại thần tốc** (`game`): mỗi thẻ có đồng hồ đếm ngược, 3 tim, đúng liên tiếp nhân điểm tới x5, lưu kỷ lục ở `gcourse.games`. Lượt đầu trong ngày mỗi bài được +1 EXP Ngữ pháp mỗi thẻ đúng (tối đa 8), ghi `gcourse.gpaid`.
- Từ v1.29 cả 20 bài theo mẫu mới: mỗi bài có hình ghi nhớ + mẹo nhớ, 10 câu luyện (thêm Tìm lỗi sai và Phân loại) và game 16–18 thẻ. Các bài về thì dùng trục thời gian (chấm = một lần, đoạn = kéo dài tới nay, sóng = đang diễn ra, chuỗi chấm = lặp lại). Chữ trong rổ tự thu nhỏ cho vừa, nhãn trục thời gian không tràn khung.
- Tham khảo cách trình bày của các khoá IELTS nền tảng phổ biến (trình tự ngữ pháp gắn với Writing, lỗi hay gặp, mẹo), toàn bộ câu chữ tự soạn, không chép đề có bản quyền.

- Từ v1.31 khoá có **38 bài, 6 chương, A1 → C1**: thêm chương 4 *Câu phức cho Nói và Viết* (quá khứ tiếp diễn/hoàn thành, câu tường thuật, điều kiện loại 3 + hỗn hợp + wish, mệnh đề danh từ, rút gọn mệnh đề, ôn tập), chương 5 *Ngữ pháp cho Writing Task 1 và Task 2* (tả xu hướng, so sánh số liệu, bị động tường thuật, nói giảm mức chắc chắn, đối lập nâng cao, nhân – quả), chương 6 *Band 7+* (danh từ hoá, câu chẻ, đảo ngữ, mạo từ nâng cao, tương lai hoàn thành/tiếp diễn, từ quy chiếu). Cùng mẫu: hình ghi nhớ, mẹo nhớ, 10 câu luyện, game 16 thẻ. Dữ liệu `data/grammar/ch4–6.json`.

### 4.16 Lộ trình học liền mạch (v1.30)
- Một con đường duy nhất theo trình độ A2 → B1 → B2 → C1 (`js/path.js`), xen kẽ 15 chủ đề mỗi trình độ (từ vựng, collocation, bài đọc/nghe trong `data/curriculum`) và 38 bài Ngữ pháp nền tảng (bài 1–10 ở A2, 11–20 ở B1, 21–32 ở B2, 33–38 ở C1). Tổng 98 bước khi bắt đầu từ A2.
- **Không cần bấm Thêm**: chủ đề tới lượt tự vào phần Ôn tập, giữ số thẻ mới chưa học của lộ trình ≤ "Số thẻ mới mỗi ngày". Thẻ của lộ trình có `pri = 1` và được học trước thẻ khác. Kho từ tự động (4.13) chỉ chạy khi lộ trình đã thêm hết chủ đề.
- Chủ đề xong khi mọi thẻ của nó đã học ít nhất một lần; bài ngữ pháp xong khi qua bài (`gcourse.done`). "Bước tiếp theo" ở Hôm nay đưa tới bài ngữ pháp kế tiếp khi mọi chủ đề đứng trước nó đã được thêm (sau phần ôn thẻ và bài kiểm tra đầu vào). Hết việc thì gợi ý mở Lộ trình học.
- Kho bài có banner **Lộ trình học IELTS** (số bước đã xong, bước tiếp theo) và màn Lộ trình học: các trình độ gập/mở, bước hiện tại tô xanh, chọn trình độ bắt đầu (mặc định theo bậc; chỉ cố định sau bài kiểm tra đầu vào). Chủ đề chưa tới lượt có nút "Học trước". Nút quay lại từ chủ đề hoặc bài ngữ pháp mở từ lộ trình thì về Lộ trình học.
- Lộ trình chỉ thêm thẻ, không cộng EXP, vàng hay chỉ số.

### 4.17 Gói Đọc (v1.32)
- 30 bài đọc soạn sẵn, nội dung tự viết (`data/reading/a2.json`, `b1.json`, `b2.json`, đọc qua `js/reading.js`): 10 bài A2 (~130 từ, 6 câu), 10 bài B1 (~160 từ, 4 đoạn A–D, 7 câu), 10 bài B2 (~240 từ, 5 đoạn A–E, 8 câu). Mỗi bài có mẹo làm bài (`tip`), thời gian gợi ý (`min`) và lời giải tiếng Việt trích câu trong bài.
- Bốn dạng câu (`type`): `mcq` chọn đáp án, `tfng` True/False/Not Given, `short` trả lời ngắn (gõ chữ, có giới hạn số từ `note`, nhận các cách viết trong `accept`, không phân biệt hoa thường), `match` đoạn nào chứa thông tin (đoạn đánh chữ A–E khi `lettered`). Lựa chọn ngắn (A–E, True/False) xếp một hàng.
- Hiện sẵn ở Luyện tập › Đọc theo trình độ, không cần nhập; bài đã làm có dấu ✓. Bài tự nhập vẫn ở mục "Bài của bạn". "Bước tiếp theo" gợi ý bài chưa làm đầu tiên theo thứ tự A2 → B2; nhiệm vụ "Đọc 1 bài" luôn mở được.
- Bài chỉ được ghi vào kho `texts` (cùng `id`, ví dụ `rd-a2-01`) khi nộp bài, để giữ điểm tốt nhất và ngày nhận thưởng; nội dung luôn lấy từ gói. Thưởng như bài đọc cũ: có ít nhất 1 câu đúng, mỗi bài một lần mỗi ngày.

### 4.18 Viết từng bước (v1.33)
- Mục Luyện tập › Viết mở sẵn tab **🧱 Từng bước** (`js/write-build.js`, đề ở `data/writing/build.json`): 6 đề Task 1 (3 biểu đồ cột, 3 biểu đồ đường) và 8 đề Task 2 chia 4 dạng: Opinion, Discussion, Advantages/Disadvantages, Problem/Solution (mỗi dạng 2 đề, có mô tả cấu trúc 4 đoạn). Các tab viết tự do Task 1, Task 2, Nhật ký giữ nguyên.
- Mỗi đề đi qua 4 bước (Task 1: Mở bài, Tổng quan, Thân bài 1, Thân bài 2; Task 2: Mở bài, Thân bài 1, Thân bài 2, Kết bài) rồi bước Nộp bài. Mỗi bước có mục tiêu, ý gợi ý riêng cho đề, khung câu và cụm từ hay (chạm để chèn vào ô viết), số từ tối thiểu của bước.
- **Đoạn mẫu khoá** tới khi người học tự viết đủ số từ của bước; không nhảy tới bước sau khi bước trước chưa đủ. Bước Nộp bài ghép 4 đoạn để sửa lại; chỉ nộp được khi đủ 150 từ (Task 1) / 250 từ (Task 2). Sau khi nộp mới hiện bài mẫu đầy đủ (mọi bài mẫu đạt tối thiểu số từ của IELTS) và nút sao chép gửi Claude.
- Nháp lưu ở meta `wbuild` (`{ id: { step, parts[] } }`), xoá khi nộp. Bài nộp vào `writings` với trường `build` (id đề), tính số từ vào nhật ký và cộng EXP Viết như viết tự do: `min(45, số từ / 4)`.

### 4.19 Gói Nghe (v1.34)
- 30 bài nghe tự soạn (`data/listening/a2.json`, `b1.json`, `b2.json`, cùng module `js/reading.js`): 10 bài A2 (hội thoại đời sống ~80 từ, 6 câu), 10 bài B1 (điền phiếu, thông báo, ~100 từ, 7 câu), 10 bài B2 (bài giảng, phỏng vấn, thảo luận 2–3 người, ~140 từ, 8 câu). Lời bài ở `lines` dạng `Tên: câu nói`, `speakers` ghi giọng nữ/nam.
- Nút ▶ Nghe đọc hội thoại từng câu bằng `speakDialog` (`js/speech.js`): mỗi người nói một giọng nếu máy có ≥ 2 giọng tiếng Anh, nếu không thì đổi cao độ; không đọc tên người nói. Lời bài ẩn khi mới mở, hiện sau khi nộp hoặc khi người học bấm "Hiện lời"; tên người nói in đậm.
- Dạng câu: chọn đáp án, trả lời ngắn / điền phiếu (nhận cách viết khác trong `accept`) và **chép chính tả** (`dict`, 2 câu mỗi bài): nút "▶ Nghe câu" đọc riêng câu đó, chấm đúng khi khớp sau khi bỏ dấu câu và hoa thường. Câu chép luôn là câu có thật trong lời bài.
- Hiện sẵn ở Luyện tập › Nghe theo trình độ; "Bước tiếp theo" gợi ý bài nghe chưa làm đầu tiên; nhiệm vụ "Nghe 1 bài" luôn mở được. Lưu tiến độ và thưởng giống Gói Đọc (4.17).

### 4.20 Gói Nói (v1.35)
- Luyện tập › Nói có thẻ **📘 Gói mẫu**: 12 chủ đề tự soạn (`data/speaking/pack.json`): 5 Part 1, 4 Part 2, 3 Part 3, mức B1–B2.
- Mỗi chủ đề có câu hỏi (Part 2 kèm gợi ý cue card), 5 cụm từ song ngữ (chạm 🔊 để nghe; cụm đã dùng chuyển xanh khi bật Chuyển chữ) và hội thoại mẫu song ngữ Giám khảo / Thí sinh, nghe được bằng 2 giọng (`speakDialog`).
- Bài mẫu đóng sẵn, ghi chú "nên tự nói trước"; tự mở sau khi nói xong. Ghi âm, chuẩn bị 1 phút Part 2, thời gian tối thiểu (30 / 60 giây) và EXP Nói dùng chung đường cũ: chỉ cộng khi nói đủ thời gian.
- Nói đủ thời gian thì chủ đề được ✓, lưu ở meta `spkpack` (`{ id: { sec, date } }`, giữ số giây dài nhất). Nút ↻ chuyển sang chủ đề kế trong gói.

### 4.21 Gói bài trong kiểm tra và Thế giới 3D (v1.36)
- `packTestBank` (js/reading.js) đổi Gói Đọc/Nghe thành đề cùng dạng `data/tests.json`: A2 → cấp 2, B1 → cấp 3, B2 → cấp 4 (5 bài sau → cấp 5); mỗi bài tối đa 5 câu chọn đáp án / TFNG / trả lời ngắn (bỏ "Đoạn nào?" và chép chính tả).
- Dùng trong kiểm tra đầu vào (3 câu mỗi bài), thi thử, ải Band, thử thách lên bậc và trận Đọc/Nghe ở Thế giới 3D. Bài đã luyện trong 7 ngày không vào đề kiểm tra. Bài nghe hội thoại đọc 2 giọng.
- Thử thách lên bậc 8–10 (≥ 200 từ) dùng ngẫu nhiên một đề Task 2 trong `data/writing/build.json`.
- Nhiệm vụ Nghe/Đọc mở thẳng bài kế tiếp trong gói; nhiệm vụ Nói mở chủ đề Gói mẫu chưa ✓.
- Thông báo nền (`sw.js`) đếm thẻ đến hạn + thẻ mới còn lại trong ngày (`newPerDay` trừ `newToday`), như màn Hôm nay.

### 4.22 Thế giới 3D Chặng 2 và cốt truyện (v1.37)
- Bản đồ kéo dài về phía bắc tới z −117: sau Rừng Trúc Sương là **Thành Cổ B2–C1** (tường thành có cổng ở z −62, tháp canh, phế tích, cờ, đuốc; đất khô và ánh hoàng hôn cam) rồi **Đền Bóng Tối C1–C2** (cổng đá ở z −89, hàng cột, lư lửa tím, tượng đá, sương tím, tàn lửa bay; đấu trường tròn ở giữa đền). Hang Đá Cổ dời từ z −130 sang z −200.
- Quái mới: Hiệp Sĩ Bóng Tối (nhân vật KayKit đổi màu), Vệ Binh Thành Cổ, Pháp Sư Lửa Tím (KayKit Skeletons, chỉ có ở 3D, không thu phục). Thêm 3 hòm đồ (2 ở Thành Cổ, 1 hòm báu khó ở Đền).
- **Boss Rồng Cổ Đại** ở đấu trường: mô hình tự dựng bằng hình khối Three.js (`js/w3d/dragon.js`), thở, vỗ cánh, quẫy đuôi, phun lửa khi phản đòn. Mỗi đòn tối đa 20% máu (cần ít nhất 5 câu đúng, câu hỏi cấp 5). Dưới 50% máu thì nổi giận: đòn phản công mạnh hơn 30%. Thắng lần đầu mỗi ngày thêm 2 🔮 và 3 💠 (`meta.rpg.dragonDay`). Hồi sinh sau 3 phút.
- **Linh thú đánh phụ**: Linh thú đang đi theo đánh thêm một đòn nhỏ (4 + 2 × cấp, tối đa 12% máu quái) sau mỗi 3 câu đúng liên tiếp. Không thêm EXP hay vàng.
- **Cốt truyện 9 chương** (`js/w3d/story.js`) do Trưởng làng giao, mỗi chương có một câu tiếng Anh kèm nghĩa, nghe được bằng 🔊. Mục tiêu các chương lần lượt: thắng trận ở Đồng Cỏ, hiểu đúng câu dân làng nói, thu phục Linh thú, thắng trận ở Rừng Sương, giải đố mở hòm, cường hoá đồ, thắng trận ở Thành Cổ, thắng trận ở Đền Bóng Tối, hạ Rồng. Tiến độ chỉ tăng khi người học làm xong việc. Nút nhận thưởng chỉ hiện khi đủ tiến độ. Thưởng là vàng, 🔮, 💠; không cộng EXP hay chỉ số. Lưu ở `meta.rpg.story = { ch, prog, done }`, là trường mới có mặc định nên không cần migration. Thanh theo dõi hiện 📜 tiến độ chương.
- 4 nút kỹ năng xếp đều trên cung tròn quanh nút ĐÁNH, không còn đè lên nhau.
- Bỏ các tên mượn từ game khác trong dữ liệu và chú thích cũ của Thế giới 2D.

### 4.23 Thế giới 3D: 10 map theo 10 bậc, boss riêng, cách đánh theo vũ khí, dấu nhiệm vụ (v1.38)
- **10 map ứng với 10 bậc**, mỗi map một nền văn hoá và một boss riêng (`js/w3d/realms.js`, `MAPS`). Map k mở khi đạt Bậc k−1.
  | Map | Tên | Nền văn hoá | Boss |
  |---|---|---|---|
  | 1 | Đồng Cỏ | Làng quê Việt | Vua Slime Hoàng Kim |
  | 2 | Rừng Trúc Sương | Rừng trúc Đông Á | Thủ Lĩnh Rừng Sương |
  | 3 | Thành Cổ | Lâu đài châu Âu trung cổ | Vua Xương Thành Cổ |
  | 4 | Đền Bóng Tối | Đền đá Đông Nam Á cổ | Xà Vương Ba Đầu |
  | 5 | Sa Mạc Kim Tự Tháp | Ai Cập cổ đại | Nhân Sư Đá |
  | 6 | Rừng Mưa Ngọc Bích | Maya cổ đại | Báo Thần Mặt Trời |
  | 7 | Vịnh Băng Phương Bắc | Bắc Âu (Viking) | Khổng Lồ Băng |
  | 8 | Thành Đá Trắng | Hy Lạp cổ đại | Khổng Lồ Đồng |
  | 9 | Cao Nguyên Lửa Thiêng | Ba Tư cổ đại | Phượng Hoàng Lửa |
  | 10 | Thiên Cung Mây | Cung điện trên mây Đông Á | Rồng Cổ Đại |
- Map 1–4 là con đường chính. Từ v1.39, map 5–10 nối tiếp phía bắc Đền Bóng Tối thành một đại thế giới liền mạch (mỗi vùng dài 58 m, z −129 → −463), dựng dần khi đi tới gần. Mỗi vùng có đất, cây, công trình, hạt bay, màu trời riêng, 3 loại quái riêng (7 chỗ) và đấu trường boss.
- **Cổng Thời Không** (ngay ngoài cổng bắc của làng và ở mỗi vùng xa): danh sách 10 map; map chưa đủ bậc bị khoá 🔒. Từ v1.39 cổng chỉ là lối đi nhanh: đi bộ tới vùng nào cũng được, vào vùng cao hơn bậc thì có cảnh báo.
- **Boss** (10 con): mỗi đòn tối đa 20% máu, nổi giận dưới 50% máu (phản đòn +30%), hồi sinh sau 3 phút, thắng lần đầu mỗi ngày thêm 2 🔮 và 3 💠 (`meta.rpg.bossDay[id]`). Boss có miệng (rồng, rắn, chim, thú) phun lửa/phép màu riêng khi phản đòn. Chương 9 cốt truyện đổi thành hạ Xà Vương; Rồng Cổ Đại dời lên map 10.
- **Quái và boss tự dựng low-poly** (`js/w3d/beasts.js`, thay `dragon.js`): mặt phẳng góc cạnh kiểu xếp giấy. Rồng vẽ lại: ngực to, cổ chữ S, đầu nhiều góc với sừng cong, cánh màng dơi nhiều tấm có xương ngón, đuôi gai. Thêm thú bốn chân (sói, báo đốm, nhân sư), rắn ba đầu, chim lửa/hạc, người đá/băng. Quái thường dùng lại mô hình cũ đổi màu (`makeCreature` có `tint`).
- **Cách đánh theo vũ khí** (hiện trong trận và ở màn xem vũ khí):
  - Cận chiến (kiếm, rìu, dao): áp sát 2,6 m, sát thương +15%, chịu trọn phản đòn.
  - Tầm xa (nỏ): tự lùi ra 6 m, 30% né được phản đòn khi trả lời sai.
  - Phép thuật (gậy, đũa): đứng 4,5 m, sát thương 95%, mỗi câu đúng hồi 6% máu.
- **NPC nhiệm vụ của từng map** (10 người, `MAP_NPC`): 2 nhiệm vụ nối tiếp, hạ 4 quái thường của map rồi hạ boss của map. Dấu trên đầu: **!** vàng là có nhiệm vụ mới, **?** xám là đang làm, **?** vàng là đã xong, quay lại báo cáo. Trưởng làng cũng có dấu theo chương cốt truyện (! khi chưa xem chương). Thưởng (vàng, 🔮, 💠) chỉ trao khi bấm báo cáo lúc đã đủ tiến độ; không cộng EXP hay chỉ số. Lưu `meta.rpg.mq[mapId] = { step, acc, prog }`, `meta.rpg.story.seen`: trường mới có mặc định, không cần migration.

### 4.24 Thế giới 3D: đại thế giới liền mạch, khai thác, xây khối, câu đố đồ chơi, túi đồ dạng lưới (v1.39)
- **Đại thế giới liền mạch**: 10 map là một con đường dài từ làng (z 11) tới Thiên Cung (z −463), không bắt buộc đi qua cổng. Chỗ nối giữa hai vùng pha màu đất dần sang nhau. Hang đá dời tới z −1000.
- **Hiệu ứng môi trường** (`js/w3d/ambient.js`): tia nắng mờ ban ngày; cỏ, hoa, bụi rạp sang hai bên khi nhân vật đi qua (shader `swayMat`, đồng phục `U.hero`); dấu chân in trên cát (Sa Mạc, bãi suối) và tuyết (Vịnh Băng), mờ dần sau 7 giây; lá và cát bắn lên khi lội cỏ, cát. Chạy vụt sát quái thì quái giật mình (dấu ❗, nhảy lùi rồi chạy ra xa); boss thì gầm lên.
- **Khai thác** (`js/w3d/sandbox.js`): khoảng 90 điểm tài nguyên rải dọc đại thế giới theo vùng. Cây cho 🪵 gỗ (chặt 3 nhát), đá cho 🪨 đá (đập 3 nhát), khối pha lê cho 🔷 pha lê (4 nhát), bụi cỏ thuốc cho 🌿 lá thuốc (1 nhát). Đứng cạnh thì nút chính đổi thành CHẶT / ĐẬP / ĐÀO / HÁI. Nhặt xong đọc to tên tiếng Anh (wood, stone, crystal, herb). Mọc lại sau 4 phút.
- **Xây khối**: đã gỡ ở v1.43 (xem 4.28). Nguyên liệu khai thác giờ chỉ để chế vật phẩm. Dữ liệu `meta.rpg.sb.blocks` vẫn còn (không xoá) nhưng không dùng nữa.
- **Ném đá trong trận** (🪨): tốn 1 đá, quái mất 10% máu, tối đa 3 lần mỗi trận. Không bao giờ hạ gục quái và không cho thưởng: muốn thắng vẫn phải trả lời đúng.
- **Vật phẩm dùng được** (`meta.rpg.bag`):
  - 💨 Thuốc chạy nhanh: chạy ×1,6 trong 60 giây, có vệt gió.
  - 🔆 Đá phát sáng: quả cầu sáng bay quanh vai 3 phút, soi đường trong hang và ban đêm.
  - 🔯 Cuộn vòng phép: vòng rune xoay dưới chân 2 phút, sát thương +10%.
  - 🧪 Thuốc hồi máu: hồi 50% máu, dùng được trong trận.
  - 🪬 Bùa đá: giảm 30% sát thương nhận vào trong 2 phút.

  Có được bằng hai cách: chế từ nguyên liệu (mỗi lần chế phải trả lời đúng một câu từ vựng; sai thì không mất nguyên liệu) hoặc mua bằng vàng ở Thương nhân. Bùa đang chạy hiện dưới nút "Về app".
- **Túi đồ dạng lưới** với 4 thẻ:
  - Trang bị: nhân vật 3D ở giữa (từ v1.39.1, cầm đúng vũ khí và khiên đang mặc; vuốt để xoay, chạm để vung vũ khí), 3 ô trang bị hai bên, chỉ số, lưới 30 ô hành trang theo màu độ hiếm, dấu E là đang mặc.
  - Vật phẩm: lưới vật phẩm, chạm để dùng.
  - Nguyên liệu: tên tiếng Anh, bấm 🔊 để nghe.
  - Chế tạo: công thức, ô xanh/đỏ cho biết đủ hay thiếu.
- **Câu đố đồ chơi** (`js/w3d/puzzles.js`), có trong hòm đồ và ở 🎲 Bàn đố vui trong làng (-3,6; 1,6):
  - Đẩy đá chữ: Sokoban 3 màn tự soạn (đã kiểm tra giải được); đẩy đá chữ tiếng Anh vào ô ghi nghĩa tiếng Việt.
  - Rút gỗ: tháp 6 tầng; rút đúng thanh mang nghĩa được hỏi; sai 3 lần hoặc làm tầng mất cân bằng thì tháp đổ; rút đủ 5 thanh là thắng.
  - Lắp ghép câu: 12 câu tự soạn; ghép các viên gạch chữ đúng thứ tự câu tiếng Anh.
  - Ô chữ (v1.43): hai từ tiếng Anh giao nhau tại một chữ chung; điền chữ từ kho chữ theo nghĩa tiếng Việt (ngang và dọc); sai thì xoá và thử lại.
  - Câu cá chữ (v1.43): đọc nghĩa tiếng Việt rồi chạm đúng con cá mang từ tiếng Anh trước khi thanh giờ hết; bắt đủ 4 con là thắng, hụt quá 2 lần là thua.

  Từ lấy từ thẻ của người học, thiếu thì dùng danh sách tự soạn. Ở Bàn đố vui, thắng lần đầu mỗi ngày mỗi trò được +2 nguyên liệu (`meta.rpg.toys`). Không có EXP, vàng hay chỉ số.
- Dữ liệu mới: `meta.rpg.sb = { cut: { id: thời điểm }, blocks: [[x, z, tầng, loại]] }`, `meta.rpg.bag`, `meta.rpg.toys`, `adv.mats` thêm `stone`, `crystal`, `herb`. Mọi trường mới đều có mặc định nên không cần migration.

### 4.25 Tác giả, bản quyền, giấy phép và ghi công (v1.40)
- Tác giả: **Lê Bá Đăng Hoàng · DHsystem**, liên hệ 0343019101. Ứng dụng là trang học tập phục vụ cộng đồng và giải trí. Bản quyền trí tuệ và ý tưởng thuộc về tác giả (`LICENSE`).
- Thông tin dùng chung ở `js/about.js` (`AUTHOR`, `CREDITS`, `OWNERSHIP`, `TRADEMARK`, `aboutHtml()`). Hiện ở:
  - Cài đặt của app: mục "ℹ️ Giới thiệu, giấy phép & ghi công" và dòng cuối trang.
  - Thế giới 3D: màn hình chờ, Cài đặt trong game, biển gỗ ở cổng nam làng.
- Giao diện chỉ hiện thông tin tác giả, quyền sở hữu và câu miễn trừ nhãn hiệu IELTS; không liệt kê thư viện hay nguồn tài nguyên. Giấy phép của thành phần bên thứ ba giữ ở các tệp `LICENSE` tương ứng trong mã nguồn.
- Chống sao chép (an toàn, không phá kết cấu PWA): chữ ký tác giả ẩn trong `index.html` (meta `author`/`copyright`, chú thích HTML) và `js/about.js` (`SIGNATURE`, mã `DHSYS-LBDH-2026-IMND-7F3A9C`) làm bằng chứng tác giả; `printBanner()` in dòng bản quyền ra Console lúc khởi động. Lưu ý: PWA chạy trên trình duyệt nên không thể ngăn hẳn việc đọc mã; bảo vệ pháp lý (đăng ký bản quyền) mới là chính.

### 4.26 Giao diện máy tính bảng nằm ngang (v1.41)
- Chỉ bằng CSS trong `styles.css`, một media query `@media (min-width:840px) and (orientation:landscape)` — không đổi JS, không đổi dữ liệu.
- Thanh tab (`.tabs`) chuyển từ cố định đáy sang cột dọc cạnh trái rộng 84px; `body` chừa `padding-left` tương ứng; nút tab to hơn, tab đang chọn có nền nhạt.
- `main` rộng tối đa 860px, canh giữa vùng còn lại; toast và thanh cập nhật dịch theo để canh giữa nội dung.
- Bản điện thoại dọc (mặc định, hướng dọc) không đổi. Thế giới 3D là lớp phủ toàn màn hình, HUD neo theo góc nên tự hợp màn hình ngang.
- v1.42: `.list` thành lưới 2 cột khi tablet ngang; loại trừ `.toggle .list`, `.pathlv .list`, `.cbox/.lvbox .list` và `.list.one-col` (lộ trình tháng) để giữ thứ tự đọc.

### 4.28 Thế giới 3D: gỡ xây khối, bản đồ thế giới, ô chữ & câu cá, cửa hàng và lò rèn (v1.43)
- **Gỡ hệ xây/đặt khối**: bỏ nút 🧱, thanh xây và toàn bộ việc đặt/gỡ khối (gây rối tầm nhìn, ít tác dụng). Khai thác tài nguyên, vật phẩm và bàn đố vui vẫn giữ.
- **Bản đồ thế giới** (`openWorldMap`): chạm minimap (góc phải, có biểu tượng 🗺️) mở bảng toàn cảnh — canvas vẽ các vùng nối liền phía bắc (Làng, Đồng Cỏ, Rừng Trúc, Thành Cổ, Đền Bóng Tối) kèm đường đi, suối, NPC, quái, vị trí người chơi. Danh sách "Vùng gần" chạm để **dịch chuyển** tới (đặt lại vị trí nhân vật trên đường đi của vùng đó); "Vùng xa" dùng lại Cổng Thời Không (mở theo bậc).
- **Hai câu đố mới** ở Bàn đố vui (xem 4.24): Ô chữ (hai từ giao nhau) và Câu cá chữ (chạm đúng con cá theo nghĩa, có thanh giờ). Thưởng như các trò khác: +2 nguyên liệu cho lần thắng đầu trong ngày.
- **Cửa hàng và lò rèn 3D**: Thương nhân (4,4; 0,8) có quầy hàng mái sọc đỏ–kem, mặt bàn bày hàng và thùng hàng; Thợ rèn (5,0; 4,3) có lò đá, ống khói, cửa lò than hồng (đèn ấm), đe và thùng nước. Bảng Cửa hàng/Lò rèn thêm thanh đầu đề riêng cho đặc trưng. Mọi hình tự vẽ bằng code.

### 4.27 Giọng đọc và âm thanh (v1.42.2)
- `js/speech.js`: `enRanked()` xếp hạng giọng tiếng Anh theo chất giọng đã cài + ưu tiên giọng tự nhiên; `pickVoice()` lấy giọng tốt nhất. `voiceFor(key, gender)` cho mỗi "key" (id nhân vật/người nói) một giọng ổn định, khác nhau khi máy có nhiều giọng, đổi cao độ nếu chỉ một giọng.
- `speak(text, rate, opt)` nhận `opt` = chuỗi key hoặc `{ key, gender, voice }`. `speakDialog` gán mỗi người nói một giọng riêng.
- Thế giới 3D: `closeSheet` và `answer` gọi `speechSynthesis.cancel()` để dừng bài nghe khi đóng bảng/trả lời. Bài nghe hội thoại (có `speakers`) đọc bằng `speakDialog`; mỗi NPC truyền `key` riêng.

### 4.29 Nâng cấp Trang Cài đặt: Hub Menu 6 nhóm, Studio Hình nền Từ vựng (6 bước) & Đồng hồ Pomodoro Lofi dọc (v1.64.0)
- **Hub Cài đặt gọn kiểu Notion (`app.js` · `viewMore`)**: Tái cấu trúc từ trang cuộn dài thành Hub gồm Thẻ Hồ sơ (`profileName`, `studyGoal`), 2 thẻ nổi bật (**🖼️ Hình nền từ vựng** & **🍅 Đồng hồ Pomodoro**) và 5 mục con điều hướng qua `state.sub` (`passive`, `study`, `discipline`, `import`, `backup`).
- **Hồ sơ & Cài đặt học tập nâng cao (`meta.settings`)**: thêm `profileName`, `studyGoal`, giới hạn thẻ ôn tối đa/ngày (`maxReviewPerDay`, áp dụng trong `queueInfo()` của `js/srs.js` ưu tiên từ yếu & quá hạn lâu nhất), tùy chọn bài tập kèm thẻ mới (`newCardExercise`), 4 nút chọn nhanh tốc độ đọc (`0.7× / 0.85× / 1.0× / 1.15×`), công tắc Âm thanh hiệu ứng (`sfx`) và Rung (`haptic`).
- **Studio Hình nền Từ vựng 6 bước (`js/wallpaper.js`)**: Render PNG độ phân giải điện thoại (`≥ 1080px` ngang) hoàn toàn offline bằng HTML5 Canvas 2D + font viết tay tiếng Việt SIL OFL cục bộ (`assets/fonts/patrick-hand-*.woff2`), mặc định hiển thị `Từ + IPA + Nghĩa 1 dòng`, 4 kiểu vẽ (`Bình thường`, `Vẽ nguệch ngoạc`, `Tô sáng`, `Sổ ô ly`), lớp đệm dễ đọc, 6 màu nền + chọn ảnh từ máy (nén lưu ở `meta.wallpaperBg`, loại khỏi file sao lưu JSON), 3 vị trí trong vùng an toàn màn hình khóa, nút **⚡ Tạo nhanh 1 chạm** (`meta.wallpaperCfg`) và công tắc nhắc đổi `07:00` mở deep-link `./?tab=more&wallpaper=quick`.
- **Đồng hồ Pomodoro Lofi dọc `9:16` (`js/pomodoro.js`, `js/pomo-audio.js`)**: Overlay toàn màn hình dọc dùng ảnh/video nhân vật chính hoodie xám cài bút chì + chú Shiba ngồi bàn học (`img/pomodoro/study-poster.webp` + cho phép chọn video/GIF dọc từ máy), lớp Canvas 60fps (ánh đèn ấm, hơi trà, 5 chế độ thời tiết: Tắt / Mưa / Tuyết / Lá rơi / Đom đóm), đồng hồ vòng tròn `Pomodoro | Giờ`, chỉnh nhanh `-5/+1/+5/+10` & preset `15/25/35/45/60p`, nhạc nền tổng hợp 100% offline bằng Web Audio API (0 KB: Lofi Piano, Mưa, Lửa trại, Tiếng ồn nâu) + chọn MP3 cá nhân, thẻ mini góc xem Mục tiêu hoặc lật nhanh từ yếu lúc nghỉ, `Wake Lock`, lưu thống kê `meta.pomodoro`.
- **Nguyên tắc kỷ luật**: Tạo hình nền từ vựng và chạy đồng hồ Pomodoro **không cộng EXP, vàng hay chỉ số**.

### 4.30 Từ điển & Tra cứu Từ vựng Thông minh (v1.65.0)
- **Mở nhanh toàn cục (`index.html`, `app.js`, `js/dict.js`)**: Nút kính lúp `🔍` (`#dictBtn`) trên thanh trên cùng (kèm phím tắt `Ctrl+K`) mở overlay Từ điển từ bất kỳ màn hình nào mà không làm mất bài đang học, cộng thêm thẻ lối tắt ở đầu tab **Kho bài**.
- **Tra cứu 2 tầng tự động (Offline + Trực tuyến không cần API key)**:
  - **Offline tức thì (< 15ms)**: Kho `data/dict.json` (16.250 mục biên dịch từ `data/vocab/*.json`, 25 chủ đề Deep Vocab & Unit 1–4, cache 1 lần vào `ASSET_CACHE`) kết hợp thẻ cá nhân IndexedDB và cache tra mạng; hỗ trợ 3 chiều tra (`Tự động`, `Anh → Việt`, `Việt → Anh`).
  - **Tự động tra trên mạng**: Khi không có kết quả khớp chính xác (hoặc bấm *Tra ngay trên mạng*), gọi `api/dict.js` (Vercel Serverless, không cần API key, không lưu dữ liệu người dùng) hoặc fallback CORS trực tiếp (`dictionaryapi.dev` + `MyMemory`), tự lưu đệm tối đa 200 từ vào `meta.dictCache`.
- **Thẻ sổ tay Notion & Lưu SRS 1 chạm**: Chip lọc từ loại động (`Tất cả / động từ / danh từ / tính từ / trạng từ / cụm từ / thành ngữ`), huy hiệu từ loại + CEFR + IPA, tô vàng từ khóa, nghĩa & giải thích, ví dụ song ngữ tô xanh, nút `🎧` nghe từ & nghe ví dụ (Neural HD), nút `🔖` lưu 1 chạm vào bài `"Từ điển đã lưu"`, lịch sử 20 từ gần nhất (`meta.dictHistory`), form tự tạo thẻ mới trong *"Không thấy đúng từ bạn cần?"*.
- **Nguyên tắc kỷ luật**: Tra từ & lưu thẻ từ điển **không cộng EXP hay vàng**.
- **Điện thoại (v1.86.0)**: màn hình ≤ 679px mở Từ điển toàn màn hình (`.dict-full`), cao bằng `visualViewport.height` (biến `--dict-vh`, `--dict-top`) nên luôn nằm trên bàn phím; tra (🔍/Enter) thì `blur()` để hạ bàn phím; nút – thu thành thanh tra ở đầu màn hình. Mở kèm từ thì không tự bật bàn phím.
- **Máy tính bảng & máy tính (v1.93.0)**: màn hình ≥ 680px mở Từ điển thành bảng cạnh phải (rộng `min(480px, 48vw)`, 540px khi ≥ 1280px), cao trọn màn hình theo `--dict-vh`/`--dict-top`, nền đặc, cuộn trong khung; trang bên trái vẫn bấm được. Nút – thu thành thanh tra ở góc trên phải. Xoay máy khi đang mở thì tự đổi giữa toàn màn hình và bảng cạnh.
- **Mở từ ngoài app (v1.86.0)**: `./?dict=1` (lối tắt "Tra từ điển" trong manifest) và `share_target` GET `./?q=<chữ>` (chia sẻ chữ từ app khác khi đã cài PWA). `sharedDictQuery` bỏ link, dấu câu đầu/cuối, giữ tối đa 6 từ / 60 ký tự; địa chỉ được dọn về `/` sau khi đọc.

### 4.31 Thảo Nguyên Linh Thú: bố cục cân đối & đồng cỏ tự nhiên (v1.81.0)
- **Thẻ Linh Thú**: 4 nút chăm sóc (Ăn, Uống, Tắm, Chơi) một hàng; 2 nút rộng **🌿 Thảo Nguyên** và **⚔️ Đấu** hàng dưới, mỗi nút nửa thẻ.
- **Đồng cỏ trải tới chân trời**: mặt đất 260 m, làng phẳng, ngoài làng đồi thoải; ~150 cây rừng thưa (InstancedMesh) bao quanh; sương cùng màu trời che phần xa nên không còn lộ mép bản đồ. Ánh nắng ấm chiếu xiên; cỏ hoang đổi sang màu tự nhiên (rừng xanh rêu, đỉnh núi cỏ khô), bụi cỏ mọc lộn xộn trên mảng đất mép mềm.
- **Bố cục làng**: Cổng Đấu, khán đài và Trọng Tài nằm cuối trục Bắc–Nam (`PVP_GATE` trong `js/pet-world-art.js`); bỏ tinh thể giữa làng và đồ vật lẻ.
- **Biển tên**: cỡ cố định trên màn hình (cao 27 px, chữ ~14 px); chỉ hiện trong ~15 m quanh nhân vật, mờ dần ở rìa; biển nào đè biển gần hơn, nằm dưới thanh HUD hoặc lệch ra ngoài màn hình thì ẩn.
- **Điều khiển**: thanh dưới 4 nút (Vườn & Bếp, Trạm, Tìm thú, Đấu; giữ nguyên `id`); cần điều khiển bên trái; **nút hành động theo chỗ đứng** bên phải: gần vườn "🥕 Vườn" / "🧺 Thu N", gần bàn bếp "🍳 Nấu ăn", gần trạm "💖 Khám", trong bụi cỏ "🌿 Tìm thú", gần cổng "⚔️ Đấu"; ở chỗ khác thì ẩn. Nút đổi góc nhìn 🔭 và Ngày/Đêm 🌙 thành nút tròn nhỏ trên thanh đầu.

### 4.32 Thảo Nguyên mở rộng: Nông Trại, Trang Trại Heo & HUD một màu (v1.82.0)
- **Bản đồ 3 vùng nối đường** (80 × 36 m đi lại được): Làng ở giữa · **🌾 Nông Trại Nắng** phía Đông (12 luống, Bàn Chế Biến, cối xay gió, nhà kho) · **🐷 Trang Trại Heo** phía Tây (chuồng 4 con có hàng rào chắn) + **🐗 Đồi Heo Rừng** phía Bắc chuồng. Toạ độ ở `FARM_FIELD`, `COOK_SPOT`, `RANCH_PEN`, `PIG_FIELD`, `WORLD_BOUNDS` (`js/pet-world-art.js`). Hồ nước mép cong có bờ cát; bóng nắng đi theo nhân vật.
- **Trồng trọt ngay trên ruộng** (`js/pet-farm-core.js`): mỗi luống đi qua Cỏ → ⛏️ Cuốc → 🌱 Gieo (hạt đang chọn, đổi ở nút 🌱 trên cùng) → 💧 Tưới (bắt đầu lớn) → Mầm / Cây non / Ra hoa / Chín → 🧺 Thu. Sau khi thu đất vẫn tơi. **📖 Bón phân** = trả lời 2 câu từ vựng, đúng ≥ 1 câu rút 60% thời gian còn lại (lần 2 chín ngay) — luật cũ của "tưới tăng tốc". Vòng sáng trắng chỉ luống đang nhắm.
- **Chăn nuôi heo**: heo rừng đi lang thang, thấy người thì chạy (chậm hơn người, bị dồn ở mép đồi). Áp sát → **Bắt** → đúng 1 câu từ vựng thì heo về chuồng, sai thì heo vùng chạy. Tối đa 2 con/ngày, chuồng 4 con. Cho ăn 1 rau củ/ngày (tự chọn loại nhiều nhất); đủ 3 ngày heo lớn; heo lớn mỗi ngày ủi ra 1 **🌰 Nấm cục** → món mới **🍲 Súp Nấm Cục** (1 nấm cục + 1 cà rốt → 2 Tiệc Linh Quả). Không có cách đổi heo/nông sản lấy vàng.
- **Dữ liệu** `meta.petFarm`: `plots` 12 ô (`null` = cỏ, `{tilled}`, `{tilled, seedId, plantedAt: 0}` = đã gieo chưa tưới); thêm `selSeed`, `ranch: { pigs[{id, kind, name, caughtAt, feeds, lastFed, lastDig}], catchDay, caught }`, `crops.truffle`. Migration trong `normalizeFarm`: 6 luống cũ giữ ở ô 1–6, luống cũ có `plantedAt` coi như đã tưới, không xoá gì.
- **HUD một bảng màu**: nền trắng, chữ xám, một màu nhấn xanh lá rừng `#1f7a4d` (nút hành động, cần điều khiển, mục đang đứng). Thanh dưới 5 nút **icon nét đơn sắc**: Nông trại · Trang trại · Trạm · Bụi cỏ · Đấu = **đi nhanh** tới vùng đó (màn mờ 0,3 s); badge đỏ báo luống chín / việc ở chuồng. Nút ← thoát tròn gọn, thanh trên không còn tràn.

### 4.33 Bản đồ mượt hơn, vào trận nhanh & 30 Linh Thú hoang dã (v1.83.0)
- Hiệu năng: độ phân giải vẽ tối đa 1.5× (trước 2×); bóng đổ vẽ lại cách 1 khung hình; không vẽ bản đồ 3D khi màn đấu đang che kín; cỏ cao mỗi bãi gộp thành 1 khối, gió lay & cỏ rạp tính trong shader (`createGrassField`); nhà, cây, đá, rào đứng yên gộp theo ô 26 m (`batchStaticMeshes`). Lệnh vẽ mỗi khung giảm từ ~625 xuống ~267.
- Vào trận: chọn đối thủ, tải & giải mã ảnh hai bên song song với dấu "!" (tối đa 1.2 s); kho câu hỏi đọc ngầm khi mở bản đồ, làm mới sau 2 phút. Màn đấu hiện sau ~0.45 s, ảnh đối thủ có ngay.
- 30 loài hoang dã (`js/pet-wild-species.js`), 10 loài mỗi bãi cỏ, có tên, hệ, độ hiếm, hệ số máu và bộ chiêu theo hệ mở dần theo cấp. Mỗi loài mượn dáng một loài gốc có sẵn ảnh và đổi màu bằng `hue-rotate`, không thêm ảnh mới. 70% đụng độ là loài hoang dã, 30% là 1 trong 20 loài nuôi được. Loài hoang dã chỉ để đánh Solo, không bắt về nuôi (giữ quyết định D2).
- v1.83.1: các đoạn đường xếp độ cao lệch 6 mm (hết nhấp nháy ở chỗ giao nhau), camera near 1 m, vùng bóng đổ chỉ dời khi nhân vật đi xa > 8 m.
- Sổ tay hoang dã: `meta.wildDex` ghi ngày gặp lần đầu từng loài, trận gặp loài mới hiện "🆕 Loài mới! · Sổ tay x/30". Chỉ ghi nhận, không cộng điểm.

### 4.34 Vào trong nhà & sửa nước hồ (v1.84.0)
- 5 ngôi nhà vào được (`js/pet-world-interior.js`): Nhà của bạn, Thư viện làng, Nhà nghỉ, Kho nông trại, Chuồng ngủ heo. Phòng dựng tại `INTERIOR_ORIGIN` (0, 170), 3 tường + mặt trước mở về camera, sàn gỗ, đèn ấm, đồ đạc low-poly. Đứng trong bán kính `r + 1.5` quanh nhà → nút 🚪 Vào nhà (Trạm Linh Thú giữ nút Khám như cũ). Trong phòng: giới hạn đi lại & vật cản riêng, camera gần hơn; thảm cửa → Ra ngoài (về chỗ đã đứng). Bấm thanh đi nhanh cũng tự ra khỏi nhà.
- Đồ vật tương tác: Ngủ (đổi ngày ↔ đêm), Đọc sách (3 câu từ vựng, mỗi câu đúng +6 EXP Linh Thú và tính lượt học), Rương / Kho hạt (bảng nông trại), Bếp lò (tab nấu ăn), Ổ rơm (bảng chuồng heo). Không có hành động nào tự cộng điểm.
- Nước hồ: y = 0.052 ± 0.004 (bờ cát 0.03, mặt đường ≥ 0.06), hết chìm dưới cát gây nhấp nháy.

### 4.35 Nông trại kiểu game thật (v1.85.0)
- Cây ruộng (`FIELD_SEED_IDS`, 10 loại, nhóm `rau` / `cu` / `qua` / `nam`): Cuốc → Gieo → Tưới → (Bón phân 2 câu) → Thu hoạch. Luống lưu `grownMs`, `tickAt`, `wetUntil`: cây chỉ lớn khi đất ẩm và không có sâu. Tưới 1 lần/ngày, đất ẩm tới 0h. Luống cũ không có `tickAt` vẫn lớn liên tục như trước.
- Sâu bọ: `rollPests` chạy khi mở bản đồ, mỗi luống tung 1 lần/ngày (`PEST_CHANCE` 0.35, chỉ khi cây đã lớn ≥ 10%). Bắt sâu → `crops.bug`.
- Vườn cây ăn trái (`ORCHARD_SLOTS` 4, `ORCHARD_SPOTS` ở z 11.6): trồng cây giống rơi ở Rừng Sương Mù / Đỉnh Bão Tố, tưới mỗi ngày; đủ `growDays` ngày tưới thì trưởng thành, ngày nào tưới thì hái được 1 lứa quả (+12 EXP Linh Thú).
- Vật nuôi (`ANIMALS`): heo (bắt ở Đồi Heo Rừng, tối đa 4), gà (`COOP`, tối đa 6, ăn sâu/ngô, 2 ngày lớn, đẻ trứng), bò (`PASTURE`, tối đa 3, ăn 2 rau củ/bữa, 4 ngày lớn, cho sữa). Gà con / bê đổi bằng nông sản rau củ quả, không dùng vàng.
- Sức khỏe: `ranchDaily` chạy 1 lần/ngày khi mở bản đồ; mỗi ngày bị bỏ đói −25, dưới 50 là ốm, thêm 6% ốm ngẫu nhiên. Con ốm không lớn, không cho sản phẩm, không xuất chuồng. Chữa: 2 câu từ vựng, đúng ≥ 1 câu → khỏi, sức khỏe 100. Cho ăn +10 sức khỏe.
- Xuất chuồng (`butcherAnimal`): chỉ con trưởng thành, khỏe mạnh, cần bấm xác nhận; nhận thịt heo ×3 / thịt gà ×2 / thịt bò ×4.
- Bếp: 17 công thức (`COOK_RECIPES`); món mới trong `PET_ITEMS` có `farmOnly: true`, ẩn khỏi cửa hàng, chỉ hiện trong túi khi đang có.
- Không hành động nào tự cộng điểm: EXP chỉ đến từ thu hoạch, hái quả và câu trả lời đúng.

### 4.36 Thảo Nguyên 3D bước 1: góc máy sa bàn, chất liệu hoạt hình, trời chuyển màu (v1.87.0)
- **Góc máy**: góc nhìn 36° (trước 54°), máy lùi xa theo hệ số `CAM_K` để khung hình giữ nguyên độ rộng; vật xa và gần ít méo, cảnh trông như sa bàn thu nhỏ. Góc "Rộng" mặc định gần hơn trước để nhân vật to rõ. Sương lùi ra 50–112 m.
- **Chất liệu**: nhân vật, linh thú, gia súc, cây ăn trái dùng `MeshToonMaterial` 3 nấc bóng + viền sáng quanh mép (dùng chung một chương trình shader), mặt bo tròn thay vì góc cạnh. Rẻ hơn chất liệu Standard trên điện thoại.
- **Ánh sáng & trời**: phía đất của ánh sáng bán cầu ngả xanh lam-lục (bóng có màu, không xám); vòm trời chuyển màu từ đỉnh xuống chân trời, khớp màu sương, đổi theo ngày/đêm Starglade.
- Không đổi dữ liệu người học. Phân tích đầy đủ và các bước tiếp theo: `docs/brainstorm/session-2026-12-14-meadow-3d.md`.

### 4.37 Thảo Nguyên 3D bước 2: bậc thang vách đất, đường đất, cỏ lá thật (v1.88.0)
- **Địa hình** (`js/pet-world-terrain.js`, thuần JS): vùng đi lại (`WORLD_BOUNDS`) vẫn phẳng y = 0; bên ngoài là 4 bậc thang cao 2,2 m mỗi bậc, mép lượn sóng, vách đất sọc tầng có viền cỏ, cầu thang gỗ ở 3 lối ra Bắc · Đông · Tây (trang trí, không đi lên được). Rừng bao quanh mọc trên mặt bậc (`meadowHeight`). Mỗi bậc 2 lệnh vẽ.
- **Đường đi**: 8 đoạn đường vẽ lên một tấm nền chung (canvas 1024×512): viền đất ẩm răng cưa, lòng đường sáng giữa, sỏi nhỏ. Thay 8 khối hộp lát đá; ngã tư liền mạch, không còn tranh mặt.
- **Cỏ cao**: mỗi bụi 9 lá thon gốc sẫm ngọn sáng, cả bãi là 1 `InstancedMesh` 72 bụi; gió lay và rạp theo bước chân trong shader như trước. Bãi Đỉnh Bão Tố cỏ vàng úa, Rừng xanh rêu.
- **Ngày/đêm**: đường, bậc thang, cỏ lá và mảng đất dưới bãi cỏ đều tối & ngả lam khi chuyển Starglade.
- Mây dời ra chân trời phía Bắc (máy quay mới cao hơn mây nên trước đó mây che làng). Nút ở tab Trò chơi đổi thành "Vào Thảo Nguyên 3D".

### 4.38 Thảo Nguyên 3D bước 3: viền đen mảnh, mắt to, bóng tròn (v1.89.0)
- **Viền** (`js/pet-world-3d-models.js`): nhân vật chính, 3 linh thú 3D và trứng có viền nâu đen kiểu "vỏ lộn ngược" (mặt sau phình theo pháp tuyến 0,032). Đỉnh trùng được hàn để viền khối hộp không hở góc. Viền của mọi khối cùng một khớp gộp thành 1 khối (mỗi khớp 1 lệnh vẽ); khối tự cử động (áo choàng, chóp đuôi Hỏa Hồ) có viền riêng đi theo. Bỏ qua khối nhỏ (mắt, đốm). Khoảng +40 lệnh vẽ cho cả làng. Gia súc và cây chưa có viền.
- **Mắt to**: cầu dẹt không nhận ánh sáng, mặt trước vẽ canvas (tròng màu theo loài, 2 đốm sáng). Nhân vật xanh xám, Quang Khuyển nâu, Hỏa Hồ hổ phách, Thủy Long xanh ngọc.
- **Bóng tròn**: vệt tối mềm dưới chân nhân vật và linh thú (vẽ trên lớp đường đất), để nhân vật bám đất cả ở chỗ không có bóng đổ thật.

### 4.39 Thảo Nguyên 3D bước 4: sân đấu 3D ngay trên bãi cỏ (v1.90.0)
- **Sân đấu** (`js/pet-world-arena.js`): gặp thú hoang thì trận diễn ra ngay chỗ nhân vật đứng. Linh Thú của mình (bản 3D, phóng to 1,5 lần; chưa có thì dùng tranh) đứng trước, nhân vật đứng sau bên trái, đối thủ (tranh pixel, giữ bộ lọc màu của loài) đứng phía trước. Dưới chân hai bên có vòng sân màu theo hệ, xoay chậm. Cỏ lá thật trong bán kính 4,2 rạp sát đất để không che con nào.
- **Máy quay**: lướt từ góc sa bàn tới sau lưng Linh Thú, thấp ngang vai. Khung hình dời lên để sân đấu nằm giữa nửa trên màn hình (phần không bị bảng câu hỏi che). Rời trận thì máy trượt về góc cũ. HUD bản đồ ẩn trong trận.
- **Hiệu ứng**: mỗi lượt trả lời, bên đánh lao tới, bắn quả cầu sáng theo hệ (có đuôi hạt); trúng thì toé hạt, vòng sóng loang và máy rung nhẹ. Quang có cột sáng, Lôi có tia sét, Hỏa/Mộc có hạt bay lên, Thủy có sóng loang rộng. Bên thua mờ dần (đối thủ) hoặc nghiêng ngã (Linh Thú mình). Toàn bộ dùng bể đối tượng tạo sẵn (56 hạt, 3 vòng, 2 cầu, 1 cột, 1 sét), không tạo rác mỗi lượt.
- **Giữ nguyên**: khung câu hỏi IELTS, kỹ năng, đồng hồ, thẻ máu, số sát thương và thẻ kết quả vẫn là HTML. Cách tính sát thương, phần thưởng và EXP không đổi: chỉ cộng sau khi trả lời xong trận (`finishBattle`). Sân đấu chỉ là phần hình ảnh.

### 4.40 Band 4–5: thêm phần Đọc & Nghe, làm thử Unit 1 (v1.91.0)
- **Module tùy chọn** (`js/band45.js`): `MODULE_META` có thêm `reading` (📖 Đọc, kỹ năng `rea`) và `listening` (🎧 Nghe, kỹ năng `lis`). Tab chỉ hiện ở Unit có `lesson.reading` / `lesson.listening`; ở trang 10 Unit, `index.json` báo qua `counts.readingQ` / `counts.listeningQ`. Tiến độ ("x/y mục") tính theo số module thật của từng Unit.
- **Dữ liệu** (`data/band45/uXX.json`): `reading = { title, skill, timeMins, strategy[], passages[{ id, title, lettered, text, glossary[], questions[] }] }`, `listening = { ..., parts[{ id, title, section, speakers, text, audio?, questions[] }] }`. Câu hỏi: `tfng` / `match` / `mcq` có `options` + `answer` (chỉ số); `short` có `answer` + `accept[]`, chấm bằng `norm`. Mọi câu có `explain` tiếng Việt trích câu trong bài.
- **Cách làm**: làm hết câu trên một trang rồi Nộp bài. Bài nghe phát bằng `speakDialog` (giọng theo `speakers`, chọn tốc độ 0,7–1,1×), lời bài nghe ẩn cho tới khi bấm Hiện hoặc nộp bài; nếu phần nghe có `audio` thì phát file đó. Đạt ≥ 60% là xong mục.
- **Thưởng**: qua `onQuestDone` như các module khác (giảm dần theo lượt Band 4–5 trong ngày); có ≥ 1 câu đúng thì ghi 1 bài đọc/nghe vào nhiệm vụ ngày (`recordStudy`, nguồn `band45`). Không có câu đúng thì không thưởng.
- **Nội dung**: bài đọc, kịch bản nghe và câu hỏi đều tự soạn theo chủ đề Unit, không chép bài, lời thoại, hình hay file nghe của giáo trình. Unit 1: 1 bài đọc 6 đoạn A–F (12 câu: T/F/NG, Đoạn nào, điền ≤ 2 từ) + 2 phần nghe (Section 1 điền form 6 câu, Section 2 trắc nghiệm 4 câu). Unit 2–10 chưa có.

### 4.41 Band 4–5 trọn bộ Reading & Listening chuẩn sách + IELTS Practice Test (v1.92.0)
- **Nội dung chuẩn sách** (`data/band45/u01..u10.json` + `data/band45/practice-test.json`): theo xác nhận đầy đủ quyền sử dụng từ người học, toàn bộ 10/10 Units có đầy đủ Reading (R1 + R2, tổng 131 câu) và Listening (112 câu) cùng đề **IELTS Practice Test** trọn bộ cuối sách (Listening 4 Sections · 40 câu + Reading 3 Passages · 38 mục / 40 điểm), kèm Recording Scripts nguyên văn, Answer Key chuẩn và giải thích tiếng Việt trích dẫn chứng.
- **Audio gốc & Cache offline** (`assets/audio/band45/*.mp3`, `sw.js`): 23 track từ Class Audio CD1/CD2 nén 48kbps mono (31,1 MB), phát qua `<audio>` kèm nút tua `±5s` và chỉnh tốc độ `0.75×–1.25×`, lưu đệm theo nhu cầu ở `BAND45_AUDIO_CACHE` (`ielts-b45-audio-v1`) qua `serveRange` (không làm nặng precache lúc cài PWA).
- **Hình ảnh / Sơ đồ & Dạng bài đầy đủ** (`js/band45.js`, `img/band45/*.webp`): 9 hình sơ đồ/bản đồ WebP (chạm phóng to `.b45-lightbox`), hỗ trợ `wordBox`, `table`, `ynng`, `heading`, `label`, và `multi` (chọn nhiều đáp án Pick from a list).

### 4.42 Câu hỏi trong các thế giới trò chơi phong phú, ít lặp (v1.94.0)
- **Lỗi đã sửa**: bộ câu Đấu Linh Thú (đấu hoang dã, Đấu trường, câu đố trang trại) lọc thẻ theo `term/vi` và đề theo `opts/ans`, trong khi kho thẻ dùng `front/back` và `data/tests.json` dùng `options/answer` → chỉ còn 14 câu dự phòng lặp mãi. Tháp Pháo (Thủ Thành) cùng lỗi nên không có câu ngữ pháp.
- **Module chung `js/game-quiz.js`**: `normCard`, `normBankQ` chuẩn hoá hai kiểu dữ liệu; trí nhớ câu vừa hỏi chung mọi trò (`meta.gameRecent`, 300 khoá, cửa sổ né ≤ 70% cỡ kho để kho nhỏ không cạn); `extraWords` lấy từ bổ sung quanh trình độ người học (bậc theo Band tổng bài kiểm tra đầu vào, mặc định A2, ± 1 bậc) từ `data/dict.json`.
- **Từ bổ sung** (`id: null`, `extra: true`) trộn ≈ 1/3 vào câu hỏi & đáp án nhiễu; trả lời sai không ghi SRS (`markWeak` bỏ qua thẻ không id). Thẻ của người học vẫn được ưu tiên (thẻ khó/yếu nặng ký hơn).
- **Đấu Linh Thú**: bộ câu trộn đều Từ vựng (Anh→Việt, Việt→Anh), Nghe chọn từ, Ngữ pháp, Đọc & Nghe đoạn ngắn (đoạn ≤ 520 / 330 ký tự) từ ngân hàng đề; câu dự phòng chỉ dùng khi kho chưa đủ; cộng giây cho đoạn dài. Cùng seed vẫn ra cùng bộ câu (đấu online gửi bộ câu qua mạng).
- **Thế giới 3D**: chọn từ/câu ví dụ/đoạn đọc–nghe né câu vừa hỏi; đoạn đọc–nghe nới ± 1 bậc khi vùng có < 5 đoạn. **Thủ Thành**: không còn giới hạn 48 thẻ đầu, chọn nghiêng về thẻ yếu nhưng né câu vừa hỏi.
- Kiểm thử `tests/game-quiz.mjs` (7/7).

### 4.43 Bộ từ vựng bài đọc "Cork" – Cambridge IELTS 12 (v1.95.0)
- **Dữ liệu** `data/cork-c12-vocab.json`: 65 từ và cụm từ nền tảng (mức `Basic (Band 2.0-3.5)`) theo trình tự bài đọc, bài `Cambridge IELTS 12 · Reading: Cork`. Mỗi từ có đủ trường người học yêu cầu (`word`, `pos`, `ipa`, `meaning_vi`, `synonyms`, `context_en`, `context_vi`, `level`) và các trường thẻ sâu của app (`posVi`, `meaning`, `usage`, `ieltsUse`, `pitfall`, 2 `examples`, `collocs`, `family`, `img`).
- **Bản quyền**: câu ngữ cảnh là câu tự soạn về gỗ bần, không chép nguyên văn sách. Câu trích từ sách chỉ nằm trong tệp nhập riêng của người học (không đưa lên kho mã).
- **Ưu tiên ôn tập (v1.96.0)**: bài có `pri: 2`; `importLesson` chép `pri` (của từ hoặc của bài) vào thẻ, hàng thẻ mới xếp `pri` giảm dần nên 65 từ này học trước thẻ Lộ trình (`pri: 1`) và mọi thẻ khác, theo trình tự bài đọc, trong giới hạn thẻ mới mỗi ngày.
- **Nạp tự động 1 lần** lúc mở app (`meta.corkC12SeededV2`, V2 để thẻ đã nạp ở v1.95.0 nhận `pri`) qua `importLesson`, giống `sprint-u14-vocab.json`; thẻ đã có giữ nguyên lịch ôn SRS. Thẻ mới đi vào hàng chờ học như mọi thẻ, kèm bài tập ngay sau thẻ và các trò chơi từ vựng.

### 4.44 Band 4–5: lộ trình từ vựng có dẫn dắt (v1.97.0)
- **Vấn đề**: tab Từ vựng cũ đưa cả 23–32 thẻ một lượt rồi đến bài tập 8 câu, người học không biết bắt đầu từ đâu và không thấy kết quả nhỏ.
- **Chặng** (`js/b45-vocab-path.js`): `chunkSteps` chia đều thẻ của Unit thành chặng ≤ 7 từ (32 từ → 7·7·6·6·6). Một chặng gồm: 👀 Làm quen (thẻ giới thiệu: emoji, IPA, nghe, nghĩa, 1 ví dụ song ngữ, collocation, lỗi hay gặp) → 🎯 Nhận diện (từ → nghĩa) → 💬 Nhớ lại (nghĩa → từ) → ✍️ Dùng trong câu (khoét từ trong câu ví dụ; không khoét được thì 👂 nghe & chọn). Mỗi câu 4 lựa chọn lấy từ cùng chặng trước rồi cả Unit, bỏ các lựa chọn chứa nhau (access / have access to). Đúng thì tự sang câu sau (~0,75 s), sai thì hiện giải thích và câu đó quay lại cuối chặng.
- **Kết quả**: chỉ khi xong chặng. Mức nắm từ = số dạng bài đúng ngay lần đầu (0–3), chỉ tăng; từ đạt ≥ 2 được đánh dấu thuộc (`fc`). Sao chặng: ≥ 90% đúng lần đầu = 3★, ≥ 70% = 2★, còn lại 1★. Thưởng qua `onQuestDone` với `qKey: 'vstep'` (vàng/EXP cơ sở 8 khi đạt ≥ 60%, 4 khi chưa đạt, nhân tỉ lệ đúng và giảm dần theo lượt Band 4–5 trong ngày), ghi `reviews` vào nhiệm vụ ngày.
- **Dẫn dắt**: tab Từ vựng có nút duy nhất "Học tiếp Chặng k/n" (hết chặng → Bài tập tổng hợp Unit → ôn chặng yếu nhất); danh sách chặng có trạng thái ✓ / Tiếp theo / sao. Trang 10 Unit có thẻ "Việc tiếp theo của bạn" ở đầu (Unit đầu tiên chưa hạ Boss: chặng từ vựng kế tiếp, rồi kỹ năng chưa qua). Flashcard 4 tầng và danh sách từ vẫn giữ để tra cứu.
- **Dữ liệu** `meta.band45` thêm (không cần migration, thiếu thì coi là rỗng): `wm[unitId][word] = 0..3`, `vstep[unitId][k] = { done, stars, ts }`, `vday = { date, words, steps }`.

### 4.45 Band 4–5: từ vựng trong ngữ cảnh Đọc · Nghe · Viết · Ngữ pháp (v1.98.0)
- **Nguồn ngữ cảnh** (`contextIndex` trong `js/b45-vocab-path.js`): câu (≥ 25 ký tự) từ `reading.passages[].text` (📖 Bài Đọc), `listening.parts[].text` bỏ tên người nói (🎧 Bài Nghe), `writing.modelAnswer.paragraphs[].text` (✍️ Bài mẫu Viết), `grammar.theory[].rules[].good` (🛠️ Ví dụ Ngữ pháp); giữ câu trước/sau để xem lại cả đoạn. Không có câu nào trong Unit thì dùng câu ví dụ của thẻ.
- **Khớp từ** (`matchWord`): các dạng trong `word` (tách theo `→`, `/`, `vs.`; bỏ `+ …`, `(…)`, something/someone) cộng đuôi chia có quy tắc (-s/-es/-ed/-d/-ing/-er, bỏ e, y→ies/ied, gấp đôi phụ âm cuối). Không khớp bên trong từ ghép có gạch nối (mid-income).
- **Chặng 5 bước**: Làm quen → Nhận diện → Nhớ lại → 🧩 Từ loại → 📖 Ngữ cảnh. Từ loại: có họ từ (`family`, dạng "accessible (adj)") thì chọn đúng dạng điền chỗ trống trong câu; không có thì hỏi từ in đậm là Danh/Động/Tính/Trạng từ (theo `pos`). Sau câu Từ loại hiện bảng họ từ kèm từ loại; sau câu Ngữ cảnh hiện cả đoạn văn có từ (tô vàng). Mức nắm từ = làm tròn (số dạng đúng ngay lần đầu × 3 / số dạng của từ).
- **Tô từ trong bài** (`markVocab`, `bindVocabMarks`): bài Đọc, lời bài Nghe (khi hiện transcript) và ví dụ ✅ trong lý thuyết Ngữ pháp bọc từ của Unit trong `mark.vp-w`; đầu bài liệt kê các từ Unit có trong bài. Chạm → thẻ nổi đáy màn hình: nghĩa, từ loại, họ từ, lỗi hay gặp, phát âm, mức nắm từ.
- **Viết**: dưới ô viết đếm số từ của Unit đã dùng (mục tiêu ≥ 5), liệt kê từ đã dùng và gợi ý 6 từ chưa dùng (ưu tiên từ đã nắm). Không cộng điểm, chỉ để nhắc.

### 4.46 Band 4–5: từ vựng từ bài viết của người học (v1.99.0)
- Thẻ có trường `grp` tạo thành nhóm chặng riêng sau các chặng gốc (`chunkSteps` chia đều từng nhóm, số thứ tự chặng gốc không đổi nên tiến độ `vstep` cũ vẫn đúng). Nhóm có `grp` được học trước (`stepOrder`); `index.json` ghi `counts.steps` và `counts.priFrom` để trang Band 4–5 chỉ đúng chặng tiếp theo.
- `lesson.writing.studentEssays[]` (`author`, `title`, `paragraphs[{role,text}]`) là nguồn ngữ cảnh "📝 Bài viết của bạn"; thẻ có `grp` ưu tiên câu trong bài viết này.
- Bài đầu tiên: "Children's lives in the past" (Unit 2), 48 từ. Bản SRS ở `data/essay-children-past-vocab.json`, nạp một lần (`meta.essayChildrenPastSeeded`) với `pri: 3`.

### 4.47 Lộ trình Writing Task 1 từng bậc (v2.0.0)
- Tab Viết có thêm mục `t1path` (sau "Viết từ gốc"). Dữ liệu `data/writing/task1-path.json`: `charts` (A, C: cột; B: đường; số giả định), `tiers` (4 bậc), `steps` (9 chặng: `learn`, `frames`, `qs`), `frames` (20 khung câu).
- Câu hỏi: trắc nghiệm (`o`, `a`, `w`), ráp câu (`k: build`, `p`), tự viết (`k: write`, `need`, `model`, `noNum`). `checkWrite` chấm cục bộ: đủ cụm `need`, viết hoa đầu câu, dấu chấm cuối, overview không có số, nhắc dùng thì quá khứ.
- Câu sai được đưa lại cuối hàng một lần; sao: 0 câu sai ngay lần đầu = 3, ≤2 = 2, còn lại 1. Chặng i mở khi chặng i−1 có sao. Tiến độ ở meta `writeT1Path.done` (khoá mới, không cần migration).
- Thưởng qua `onComplete` khi xong chặng: lần đầu 10 + 2×sao vàng và EXP Viết; làm lại có sao cao hơn 4; làm lại 2. Band 4–5 truyền `ctx.openT1Path` để mở lộ trình từ tab Viết của Unit Task 1.

### 4.48 Thẻ tác giả và nhóm Zalo cộng đồng (v2.1.0)
- `AUTHOR` trong `js/about.js` có thêm `avatar` (ảnh tròn 320px) và `zalo` (link nhóm cộng đồng). `authorCardHtml()` là thẻ tác giả (ảnh, tên, DHsystem, số điện thoại) và khối mời vào nhóm Zalo góp ý (mở tab mới), hiện ở cuối trang Cài đặt (v2.1.1). `aboutHtml({ card })` thêm phần giới thiệu và bản quyền; mục con Sao lưu dùng `card: false`.

### 4.49 🧩 Matching từ gốc + Tra từ chạm-là-hiện (v2.2.0)
- **Vị trí**: Luyện tập → 📖 Đọc → thẻ `🧩 Matching từ gốc` ở đầu danh sách (`js/match-ladder.js`, lõi thuần `js/match-core.js`, dữ liệu tự soạn `data/reading/matching-ladder.json`).
- **Lộ trình 5 nấc** (nấc 4–5 có từ v2.7.0, mục 4.54): Nấc 1 *Săn từ khóa* (chạm từ đồng nghĩa trong 1 câu) · Nấc 2 *Câu bằng chứng* (chọn loại manh mối trong 9 loại: lý do, ví dụ, so sánh, định nghĩa, lợi ích, mô tả, cách làm, mục tiêu, vấn đề; rồi chạm câu bằng chứng) · Nấc 3 *Hai căn phòng* (chọn đoạn A/B rồi chạm câu bằng chứng). Mỗi nấc 6 màn, mở tự do; nấc sau có nhãn "Nên làm trước" khi nấc trước chưa xong một nửa.
- **Chấm sao** mỗi manh mối tối đa 3★: đúng bước đầu ngay lần đầu (nấc 1 tự có), đúng bằng chứng ngay lần đầu, không dùng gợi ý. Sai thì làm lại đến khi đúng; lời giải tiếng Việt trích câu bằng chứng và cặp "từ trong manh mối ↔ cách nói lại trong bài".
- **Thưởng** chỉ khi xong cả màn: lần đầu `6 + 6×tỉ lệ sao` EXP Đọc (`rea`) và `5 + 5×tỉ lệ sao` vàng; làm lại 3 EXP + 2 vàng. Cộng `log.reading` và `totals.games`. Bỏ dở không cộng gì. Tiến độ ở `meta.matchLadder = { done: { [roundId]: { stars, max, plays, at } } }` (giữ số sao cao nhất).
- **Tra từ chạm-là-hiện** (`js/tap-lookup.js`): trong màn chơi bật `🔍 Tra từ` để chạm từ trong bài; từ trong manh mối và lời giải luôn chạm tra được. Thẻ nổi có nghĩa Việt, IPA, loại từ, câu ví dụ, nút 🔊 và `🔖 Lưu vào thẻ ôn` (bài "Matching · Nấc N"). Tra bằng `lookupWord` trong `js/dict.js`: thử các dạng gốc (studies → study, watched → watch…), kho offline → `meta.dictCache` → mạng. Tôn trọng khóa từ điển khi đấu PvP. Tra và lưu **không cộng EXP / vàng**.
- **Nội dung**: 18 màn tự viết ở mức A2–B1. Đề youpass chỉ dùng để phân tích dạng đề (số đoạn, độ dài, kiểu câu hỏi, bẫy), không chép câu chữ.

### 4.50 📖 Đọc từ gốc + Chặng 1 Gap Filling (v2.3.0)
- **Vị trí**: Luyện tập → 📖 Đọc → thẻ `📖 Đọc từ gốc` ở đầu danh sách (thay thẻ 🧩 cũ). Giao diện `js/read-path.js`, lõi thuần `js/rp-core.js`, dữ liệu chặng 1 `data/reading/path/gap-fill.json`.
- **Bản đồ 8 chặng** theo thứ tự người học chọn: 1 Gap Filling · 2 Matching Headings · 3 Matching Features · 4 True/False/Not Given · 5 Matching Information · 6 Multiple Choice (1 đáp án) · 7 Các dạng còn lại · 8 🎓 Đề tổng hợp. Chặng chưa có bài hiện "Sắp có". Chặng có bài đầu tiên chưa đạt thi chặng được tô "Tiếp theo"; chặng có bài phía sau gắn "Nên làm trước: Chặng N". Mở tự do, không khóa cứng.
- **Chặng 5** mở 🧩 Matching từ gốc (mục 4.49) và tính tiến độ từ `meta.matchLadder` có sẵn (không chuyển, không xoá).
- **Chặng 1 Gap Filling**: 3 nấc × 6 màn × 3 câu. Nấc 1 *Chọn từ trong hộp* (4 lựa chọn: 1 đúng, 1 sai loại từ, 1 sai nghĩa) · Nấc 2 *Đoán loại từ rồi tìm* (chọn danh từ / động từ / tính từ / số rồi chạm đúng từ trong bài) · Nấc 3 *Tự gõ đúng luật* (tối đa 2 từ và/hoặc 1 con số).
- **Chấm câu tự gõ** (`checkTypeIn`): không phân biệt hoa thường và dấu câu; con số không tính là từ; quá số từ là sai với lý do rõ (mạo từ cũng tính là từ, nên "the mobile app" là 3 từ); gần đúng (lệch ≤ 2 ký tự) báo "sai chính tả"; bỏ mạo từ đầu nếu còn trong giới hạn; `accept[]` cho cách viết khác (3,000 / 3000).
- **Sao** dùng chung `clueStars`: câu 2 bước thì sai bước đầu mất ★1, sai bước cuối mất ★2; câu 1 bước chỉ mất ★2 khi sai; dùng gợi ý mất ★3. Gợi ý nấc 2 nêu dấu hiệu loại từ, các nấc khác tô vàng câu chứa đáp án.
- **🎓 Thi chặng**: note completion 6 chỗ trống trên đoạn văn 3 đoạn, đúng format IELTS, không gợi ý, không tra từ khi làm (bật lại khi xem lời giải). Đúng từ 60% (4/6) là đạt, ghi `meta.readPath.passed.gap` và chặng hiện "✅ Đã có kỹ năng".
- **Thưởng** chỉ khi xong cả màn (như 4.49) hoặc khi nộp bài thi: lần đầu đạt `10 + 10×tỉ lệ` EXP Đọc và vàng; thi lại hay chưa đạt `3 + 3×tỉ lệ` EXP, `2 + 2×tỉ lệ` vàng. Bỏ dở không cộng gì. Tiến độ `meta.readPath = { done: { [roundId]: { stars, max, plays, at } }, passed: { [chặng]: { score, total, at } }, exams: { [chặng]: { best, total, plays, at } } }`.
- **Nội dung**: tự viết A2–B1, không chép đề có bản quyền.

### 4.51 📖 Chặng 2 Matching Headings + bộ máy nhiều dạng (v2.4.0)
- **Bộ máy bước chung** (`js/rp-core.js`): `resolveStep` cho phép `options: "@khoá"` lấy danh sách dùng chung của màn (vd `@headings`) và `answer` ghi bằng chỉ số hay chính chữ. Kiểu bước: `choose` · `eliminate` (gạch `count` lựa chọn sai, gạch nhầm đáp án đúng là sai) · `pickAll` (chọn lần lượt đủ các đáp án đúng) · `tapWord` · `tapSentence` · `typeIn`. Bước `choose` có thể kèm `why: { chỉ số: lý do }` để nói vì sao lựa chọn đó là bẫy. Màn `unique: true` làm mờ lựa chọn đã là đáp án của câu khác.
- **Thi chặng nhiều phần**: `exam.sections[]` mỗi phần có `instruction`, danh sách `options [{key,text}]` dùng chung (hiện thành hộp danh sách + ô thả xuống) hoặc `options` riêng từng câu (nút chọn), câu `answers[]` là chọn 2 (tính 2 điểm, chọn thừa bị trừ). `gradeExamItem` chấm theo `key`; `validateStage` kiểm mọi chặng.
- **Chặng 2 Matching Headings** (`data/reading/path/headings.json`): Nấc 1 *Câu chủ đề* (chạm câu nêu ý chính của từng đoạn: đầu, cuối, sau However/But/In fact) · Nấc 2 *Một đoạn, ba tiêu đề* (chạm câu chủ đề rồi chọn 1 trong 3: đúng, quá hẹp, lạc đề) · Nấc 3 *Bốn đoạn, sáu tiêu đề* (2 tiêu đề thừa, mỗi tiêu đề dùng 1 lần). 🎓 Thi chặng: 5 đoạn, 7 tiêu đề, đạt từ 3/5.

### 4.52 📖 Chặng 3 Matching Features (v2.5.0)
- Dữ liệu `data/reading/path/features.json`, danh sách người dùng chung của màn `people` (bước `choose` với `@people`).
- Nấc 1 *Ai nói gì?* (2 người; chọn người rồi chạm động từ tường thuật bằng bước `tapWord`) · Nấc 2 *Ba người* (chọn người rồi chạm câu bằng chứng; 1 người dùng 2 lần; đại từ he/she nối về người vừa nhắc) · Nấc 3 *Kiểu IELTS* (4 người hoặc tổ chức, 3 đoạn, 5 ý kiến, có bẫy cùng chủ đề khác người). 🎓 Thi chặng: 5 đoạn, 5 người/tổ chức, 7 câu, ô thả xuống có tên người.

### 4.53 📖 Chặng 4 True / False / Not Given (v2.6.0)
- Dữ liệu `data/reading/path/tfng.json`; mỗi màn có `options` dùng chung (`True/False` ở nấc 1, `True/False/Not Given` từ nấc 2), bước `choose` với `@options`.
- Câu True/False có 2 bước (chọn → chạm câu bằng chứng); câu Not Given chỉ 1 bước, lời giải vẫn trích câu cùng chủ đề để chỉ ra bài “im lặng” về chi tiết được hỏi. Lựa chọn sai có `why` giải thích (vd chọn False cho câu Not Given).
- 🎓 Thi chặng: bài 4 đoạn, phần 1 năm câu TRUE/FALSE/NOT GIVEN, phần 2 hai câu YES/NO/NOT GIVEN (đoạn cuối là ý kiến tác giả “In my view”). Ô thả xuống, đạt từ 5/7.

### 4.54 📖 Chặng 5 Matching Information nấc 4–5 + thi chặng (v2.7.0)
- `data/reading/matching-ladder.json` thêm 12 màn: Nấc 4 *Bốn căn phòng* (4 đoạn A–D, 5 manh mối, ít nhất 1 đoạn chứa 2 manh mối) · Nấc 5 *Vụ án mini IELTS* (5 đoạn A–E, 5 manh mối, đúng 1 đoạn không dùng và chữ của đoạn đó đổi qua các màn; mỗi màn có bẫy “nhắc lướt”: đoạn có chữ trùng chủ đề nhưng không chứa loại thông tin được hỏi). Chơi bằng bộ máy cũ của mục 4.49 (chọn đoạn → chạm câu bằng chứng).
- Trang chặng 5 trong Đọc từ gốc: thẻ “Matching từ gốc · 5 nấc” (đếm từ `meta.matchLadder`, không chuyển, không xoá) + thẻ 🎓 Thi chặng từ `data/reading/path/matchinfo-exam.json` (6 đoạn, 7 câu, ô thả xuống A–F, đạt từ 5/7, ghi `meta.readPath.passed.matchinfo`). Nút quay lại của Matching từ gốc trở về trang chặng 5.

### 4.55 📖 Chặng 6 Multiple Choice (1 đáp án) (v2.8.0)
- Dữ liệu `data/reading/path/mcq.json`. Nấc 1 *Loại trừ*: bước `eliminate` (`count: 2`, gạch nhầm đáp án đúng là sai và mất ★1) rồi `choose` trong các lựa chọn còn lại (lựa chọn đã gạch bị mờ, không bấm được) · Nấc 2 *Bẫy chép chữ*: `choose` có `why` cho lựa chọn chép chữ của bài, rồi `tapSentence` · Nấc 3 *Kiểu IELTS*: 2 đoạn, 4 câu, câu cuối hỏi ý chính / tiêu đề và chạm câu nêu ý chính.
- 🎓 Thi chặng: 4 đoạn, 5 câu, mỗi câu có `options` riêng A–D hiển thị thành nút chọn, đạt từ 3/5.

### 4.56 📖 Chặng 7 Các dạng còn lại (v2.9.0)
- Dữ liệu `data/reading/path/others.json`. Nấc 1 *Chọn TWO*: bước `pickAll` (5 lựa chọn, `answers` 2 chỉ số; bấm sai mất ★, chọn đúng thì giữ màu) rồi `tapSentence` · Nấc 2 *Ghép đuôi câu*: màn có `endings` (5 đuôi) + `unique: true`; bước `choose` với `options: "@endings"`, đuôi đã dùng hiện mờ “(đã dùng)” · Nấc 3 *Trả lời ngắn*: `tapSentence` (tìm câu trước) rồi `typeIn` `maxWords: 3`, nhận các cách viết trong `accept[]`.
- 🎓 Thi chặng: 3 phần (Choose TWO bằng ô tick, tối đa 2, tính 2 điểm; Sentence endings bằng ô thả xuống A–E; Short-answer bằng ô gõ). Tổng 8 điểm, đạt từ 5.

### 4.57 📖 Chặng 8 Thi thử Reading (v3.0.0)
- Dữ liệu `data/reading/path/mock.json` = `{ id: 'mock', intro, tests: [3 × { id, title, minutes: 20, paragraphs, sections }] }`. Mỗi phần có `type` = id chặng (gap · headings · features · tfng · matchinfo · mcq · others) để thống kê; mỗi đề 13 điểm, ít nhất 3 dạng.
- Trang chặng 8 liệt kê 3 đề (điểm cao nhất, số lần làm). Khi làm: đồng hồ đếm ngược (đỏ khi còn dưới 2 phút), hết giờ tự nộp; rời giữa chừng phải xác nhận. Nộp xong: `meta.readPath.exams[mock-N]` lưu điểm cao nhất, `meta.readPath.weak[type]` cộng dồn số câu sai/tổng, đạt từ 8/13 ghi `passed.mock`. Thưởng qua `ctx.onComplete` như thi chặng.

### 4.58 🎧 Nghe từ gốc + Chặng 1 Numbers & Spelling (v3.1.0)
- Lối vào `#lpEntry` ở Luyện tập › Nghe mở `viewListenPath` (`js/listen-path.js`); logic thuần ở `js/lp-core.js` (`LP_STAGES` 7 chặng: numbers · form · mcq · matching · map · notes · mock), dùng lại cách chấm của `rp-core.js`. Tiến độ ở `meta.listenPath = {done, passed, exams, weak}` (cùng dạng `readPath`, khoá mới nên không cần migration).
- Dữ liệu `data/listening/path/<id>.json`: mỗi màn có `lines: [{who, g: f|m, text, say?}]`. `say` là câu cho máy đọc (ví dụ đánh vần “K, O, W”), phải có cùng số câu với `text`. Mỗi nấc có `transcript`: `show` (luôn hiện lời), `after` (ẩn, hiện ở bước chạm câu), `real` (ẩn tới khi xong). Xem lời trước khi trả lời mất ★3 câu đó.
- Thi chặng: `exam = {title, plays, scene, lines, sections}` hoặc `parts: [...]`; mỗi phần nghe tối đa `plays` lần (mặc định 2, thi thử 1), dừng giữa chừng mất lượt. Không hẹn giờ. Nộp xong hiện lời bài để nghe lại từng câu. Thưởng chỉ qua `ctx.onComplete` (xong màn, nộp bài) → `award('lis', …)`.

### 4.59 ✍️ Lộ trình Viết từng bậc: đủ 7 dạng Task 1 + Task 2 từng bậc (v3.2.0)
- **Task 1 từng bậc** (`data/writing/task1-path.json`) thêm **Bậc 5 · Đủ 7 dạng biểu đồ** (chặng 10–15): Nhận dạng 7 dạng (line, bar, pie, table, mixed, process, map) và chọn thì → Biểu đồ tròn (accounted for, a quarter/half) → Bảng số liệu (chọn số nổi bật, more than doubled) → Quy trình (hiện tại bị động, First/Next/Finally) → Bản đồ (was converted into, replaced by, vị trí) → Biểu đồ kết hợp (mỗi biểu đồ 1 ý overview, không đoán ngoài số liệu). Tổng 15 chặng, 120 câu, sổ tay 30 khung câu.
- Biểu đồ mới tự vẽ bằng SVG/HTML trong `js/write-t1path.js`: tròn (1–2 hình, chú thích chung), bảng, quy trình (các bước có mũi tên), bản đồ ô lưới trước/sau có hướng Bắc, kết hợp (ghép 2 kiểu). Số liệu là số giả định.
- **📝 Task 2 từng bậc** (tab mới ở Luyện tập › Viết, `data/writing/task2-path.json`, meta `writeT2Path`): 9 chặng · 3 bậc · 72 câu, đủ 5 dạng đề: Nhận dạng đề → Mở bài (paraphrase + thesis) → Opinion → Discussion → Advantages/Disadvantages (outweigh) → Problem/Solution (giải pháp khớp nguyên nhân) → Two-part question → Thân bài PEEL + từ nối → Kết bài và dàn ý 40 phút. Đề do app tự soạn, sổ tay 24 khung câu.
- Cùng một bộ máy cho cả hai lộ trình (ôn nhanh → chọn đáp án / ráp câu / tự viết 1 câu, câu sai làm lại cuối chặng, sao theo số câu đúng ngay lần đầu). Chấm câu tự viết: Task 1 nhắc thì quá khứ (trừ câu quy trình có `present`), Task 2 không nhắc.
- Thưởng chỉ cộng khi xong cả chặng (lần đầu 10 + 2×sao vàng và EXP Viết; làm lại 4 hoặc 2). Bỏ dở không cộng.
- Không cần migration: chặng mới nối vào cuối mảng, tiến độ `writeT1Path` theo số thứ tự giữ nguyên; người đã xong 9 chặng cũ thấy ngay Chặng 10 mở.
- Kiểm thử: `tests/write-path.mjs` (dữ liệu, câu mẫu qua bộ chấm), `tests/write-path-play.mjs` (Chrome 390×844).

### 4.60 🧹 Dọn nợ sau audit (v3.2.1)
- Practice Test Band 4–5 mở lại được: các đoạn đọc `unit.lesson.vocabulary` trong `js/band45.js` dùng `?.` vì đề thi thử không có `lesson`.
- `/api/pulse` và `js/pulse.js` chỉ trả và hiện số thật (xem mục 3 · Trung thực).
- `/api/push`: chỉ nhận endpoint của FCM, Mozilla, Windows (WNS), Apple; 20 lần/10 phút mỗi IP; bắn thử 1 lần/phút mỗi đăng ký; chặn `Sec-Fetch-Site: cross-site`. `/api/push-cron` trả 503 khi thiếu `CRON_SECRET`. `/api/dict` chỉ GET, không CORS, chặn cross-site.
- Kiểm thử: `tools/run-tests.mjs` (`npm run test:all` bộ không cần trình duyệt; `npm run test:play` thêm bộ Chrome, cần `python -m http.server 8080`).

### 4.61 🎧 Nghe từ gốc · Chặng 2 Form Completion (v3.3.0)
- Tệp `data/listening/path/form.json` (có tệp là chặng tự mở, bỏ nhãn "Sắp có"). Cùng khung với chặng 1 (mục 4.58): 3 nấc × 4 màn × 3 câu.
- Nấc 1 `show` · bước `choose`: 3 lựa chọn đều được nhắc trong bài, người học chọn cái người nói chốt. Nấc 2 `after` · `typeIn` + `tapSentence`: màn nào cũng có bẫy sửa lời. Nấc 3 `real` · `typeIn`: ONE WORD AND/OR A NUMBER, có tên đường được đánh vần (`say`).
- Giờ đọc bằng lời (“half past ten”) thì `text` ghi chữ số (10:30), `say` ghi cách đọc.
- Thi chặng: phiếu 9 ô (`notesTitle`), `plays: 2`. Không đổi dữ liệu người học (dùng chung `meta.listenPath`).
- Kiểm thử: `tests/listen-path.mjs` (30B.1–30B.3), `tests/listen-path-play.mjs` (Chrome 390×844: chọn sai mất sao, lời ẩn ở nấc 2, thi 9/9 có kỹ năng, vàng chỉ cộng khi xong).

### 4.62 🎧 Nghe từ gốc đủ 7 chặng (v3.4.0)
- Thêm `data/listening/path/` `mcq.json`, `matching.json`, `map.json`, `notes.json`, `mock.json`. Mỗi chặng 2–6: 3 nấc × 4 màn × 3 câu (`show` → `after` có `tapSentence` → `real`) + thi chặng nghe tối đa 2 lần. Toàn bộ hội thoại, bài giảng, sơ đồ tự soạn.
- Multiple Choice: nấc 1 `eliminate` (gạch 1) rồi `choose`; nấc 2 `choose` có `why` giải thích lựa chọn sai. Matching: danh sách dùng chung `list` (bước `options: "@list"`), có ý thừa; thi chặng `options` + `selectText`. Notes: `typeIn` tối đa 2 từ.
- Map: mỗi màn có `map` {w, h, shapes [{x, y, w, h, kind, label?, key?}], you, north}; 3 kiểu bố cục (ngã tư 8 toà, công viên quanh hồ, hành lang 6 phòng). Lựa chọn là chữ cái có trên sơ đồ; thi chặng `map` + `options` chữ cái, `hideList`.
- Thi thử: `tests` 3 đề × 4 `parts` (Part 1 `form`, Part 2–3 trộn `mcq` / `matching` / `map`, Part 4 `notes`), mỗi `section.type` là id chặng để bảng “Dạng bạn hay sai” dẫn về đúng chặng. Không có `plays` → nghe 1 lần.
- Không đổi dữ liệu người học. Kiểm thử: `tests/listen-path.mjs` (17 mục), `tests/listen-path-play.mjs`.

### 4.63 🗣️ Nói từ gốc (v3.5.0)
- Luyện tập › Nói có thẻ **🗣️ Nói từ gốc** (`js/speak-path.js`, lõi thuần `js/sp-core.js`). 7 chặng (`data/speaking/path/`): `chunks`, `short`, `extend`, `part1`, `part2`, `part3`, `mock`. Chặng 1–6: 3 nấc × 4 màn × 3–4 câu + thi chặng. Toàn bộ câu hỏi, câu mẫu, thẻ đề tự soạn.
- Nấc có `show`: `model` (câu mẫu hiện sẵn) · `keys` (từ khoá) · `audio` (chỉ nghe giọng mẫu) · rỗng (như thi thật). Thứ không hiện sẵn nằm sau nút 💡 (mất ★3).
- Bước của câu: `choose` (lựa chọn có `why` giải thích chỗ sai) · `build` (`chunks` xếp đúng thứ tự ra câu mẫu) · `say` (nói lại câu mẫu ≤ 30 từ, không chữ số) · `talk` (`min` giây, `words` từ, `max` giây tự dừng).
- Chấm `say`: máy nhận giọng nói (`SpeechRecognition`, 5 phương án) → tỉ lệ từ câu mẫu có trong câu nghe được (mở viết tắt I'm → i am); câu ≤ 2 từ cần đủ, dài hơn cần ≥ 70%. Từ nghe ra tô xanh, chưa nghe ra tô đỏ. Sau 2 lần chưa đạt có nút ghi âm thay.
- Chấm `talk`: đủ `min` giây và, khi máy nghe được chữ, đủ `words` từ. Máy không có nhận giọng nói hoặc báo lỗi (mạng, bị chặn): ghi âm, chỉ xét thời lượng (`say` cần ≈ 0,35 giây/từ, tối thiểu 1,5 giây).
- Sao mỗi câu như các lộ trình khác: ★ chọn/xếp đúng ngay · ★ nói đạt ngay lần đầu · ★ không mở câu mẫu. Thi chặng/thi thử: mỗi câu nói 1 lần, không câu mẫu; Part 2 có 1 phút chuẩn bị (ghi từ khoá) rồi nói tới 2 phút; đạt khi ≥ 60% số câu.
- Thưởng chỉ qua `onComplete` khi xong màn hoặc nộp bài: `award('spe')`, `bump('speak')`, vàng. Tiến độ `meta.speakPath` `{ done, passed, exams }`; thi thử đạt ghi `passed.mock`. Rời tab thì micro tắt (`stopSpeakMic`).
- Kiểm thử: `tests/speak-path.mjs`, `tests/speak-path-play.mjs` (micro giả `window.__spTest`).

### 4.64 🌌 Phong cách Starglade cho 3 thế giới game · Phase 1: Thảo Nguyên (v3.6.0)
- Nguồn: Starglade (`starglade-astra`, cùng nhóm tác giả, xem `assets/LICENSES.md` mục Starglade). Chỉ giao diện game đổi; phần học vẫn Notion sáng.
- **Cây cỏ, đá** (`tools/starglade/arbor.mjs` giải mã `art/arbor/district.bin.gz` bằng meshoptimizer): `assets/sg/nature.glb` (73 lưới: cỏ Sward, hoa Bellflower, dương xỉ Bracken, Hazel, lau sậy Reed, Veil, cây Ash/Fir/Larch/Rowan/Deepwillow, đá Gneiss/Prism/Scree/Shard), `assets/sg/city.glb` (44 công trình nhỏ, dùng ở Phase 2–3). Mỗi lưới cao 1 đơn vị, màu ở màu đỉnh, `_finish.y` là độ mềm thân cho gió. `js/sg/kit.js`: nạp gói, rải bằng InstancedMesh, lá rung theo gió, rạp quanh nhân vật, ẩn trong vùng đấu (`SG_UNIFORMS`). 1 m = 17 đơn vị Starglade (`SG_HEIGHT`).
- **Thảo Nguyên**: rừng bao quanh (Ash, Fir, Larch, lác đác Rowan và lá đỏ thu), bụi hoa ven bìa làng, lau sậy quanh hồ, đá trên bậc thang, cỏ dày ở bìa. Nhà, rào, núi vẫn KayKit. Thiếu gói Starglade thì tự dùng cây KayKit như cũ.
- **🧭 Lữ khách** (`js/sg/pilots.js`, `assets/sg/pilots/<id>.glb` + chân dung `.webp`): 8 nhân vật chibi 3D có xương, 4 hoạt ảnh (Idle, Walk, Run, Attack), viền nâu tím vỏ lộn ngược. Sola miễn phí; Kiri, Tavi 300 · Vela, Luma 450 · Tarn, Brin 600 · Orro 800 vàng. Chạm thẻ tên góc trên trái để chọn hoặc mở khoá. Vàng chỉ trừ khi bấm mua (dùng `spend('gold')` của app), không tự cộng. Dân làng: Ossa (Bác Ba), Eira (Cô Y Tá), Rook (Trọng Tài).
- **3 mức chất lượng tự động** (`js/sg/quality.js`): đoán theo bộ nhớ/số nhân máy (Thấp/Vừa/Cao: mật độ cây cỏ, độ phân giải, bóng); trung bình < 30 khung/giây trong 3 giây thì hạ 1 mức (Thấp tắt bóng).
- Gói `assets/sg/*` tải lười khi mở thế giới, lưu vào kho hình (`ASSET_CACHE`), không nạp sẵn lúc cài app. Thảo Nguyên dùng ≈ 4,3 MB cây cỏ + ≈ 1 MB mỗi nhân vật.
- Dữ liệu mới: `meta.rpg.pilot` (đang dùng, mặc định `sola`), `meta.rpg.pilots` (đã mở khoá). Trường mới có mặc định, không cần migration.

### 4.65 🌌 Thế giới 3D theo phong cách Starglade (v3.7.0)
- **Nhân vật chính** là Lữ khách đang chọn (`meta.rpg.pilot`, chọn ở Thảo Nguyên), thay Hiệp sĩ KayKit; nhân vật trong Túi đồ cũng vậy. Cánh bậc 8 và hào quang bậc 5 giữ nguyên. Lữ khách cầm vũ khí riêng của mình (gắn liền vào lưới), nên trang bị vẫn tính chỉ số nhưng không hiện mô hình vũ khí KayKit; độ hiếm Hiếm trở lên hoặc từ +7 làm nhân vật toả sáng nhẹ, hạt sáng ở tay cầm vẫn bám theo xương tay (`hand()` dò xương kéo nhóm đỉnh dài nhất). Động tác cũ (chém, phép, ném, ăn mừng) dùng hoạt ảnh Attack; bị đánh nháy đỏ (`setTint`). Lỗi tải thì dùng Hiệp sĩ như cũ.
- **Cây** 4 vùng đầu theo vùng: Làng, Đồng Cỏ: Ash xanh, Larch · Rừng Trúc Sương: Fir, Larch · Thành Cổ: Ash lá thu, gỗ đổ · Đền Bóng Tối: Ash tím, gỗ đổ, Deepwillow (`SgTrees` trong `js/w3d/scenery.js`). Gió dùng chung đồng hồ `SG_UNIFORMS`. Map 5–10, NPC, quái giữ nguyên (Phase 31B tiếp).

### 4.66 🏰 Thủ Thành 3D theo phong cách Starglade (v3.8.0)
- `assets/sg/court.glb` (2,2 MB, nén gzip 1,1 MB): Pylon, Relay, Core của phe Tide (xanh) và Ember (đỏ), lấy dáng nguyên vẹn từ `art/arcana/court.arc.gz` bằng `tools/starglade/arcana.mjs` (lượng tử hoá `KHR_mesh_quantization`, ảnh màu enamel webp gốc). Mỗi lưới cao 1 đơn vị.
- Thành chính là Lõi Tide cao 3,4 m (ẩn tinh thể cũ), hai Trụ Ember 2,3 m canh Cổng Quái. Tháp Cung = Tide Pylon, Tháp Băng = Tide Relay, Tháp Pháo = Ember Pylon; người canh là Lữ khách (Tavi, Vela, Brin) đứng trước tháp, quay theo quái. Đạn, chỉ số, giá không đổi. Thiếu tệp thì dùng mô hình cũ (`td_citadel`, `td_base_*`, KayKit).
- Quái vẫn là bộ xương KayKit (lính Legion của Starglade để Phase sau).

### 4.67 🦊 Linh thú Starglade ở Thảo Nguyên (v3.9.0)
- `assets/sg/spirits/{fox,shell,crown}.glb` (0,8–1,4 MB, nén gzip 0,2–0,37 MB): ba linh thú có xương + 4 hoạt ảnh (Idle, Walk, Attack, Hit), giải mã từ `art/wildlife/spirits.wld.gz` (WLD1) bằng `tools/starglade/wildlife.mjs`. Vị trí giữ số nguyên int16 gốc, pháp tuyến int8 (`KHR_mesh_quantization`); bỏ ảnh vân bút.
- `js/sg/spirits.js`: `makeSpirit(id, {height, fallback})` trả ngay đối tượng, lưới hiện khi tải xong; lỗi tải thì giữ mô hình cũ.
- Linh Thú đồng hành từ cấp 3 mang dáng theo hệ, **giữ nguyên loài, chỉ số, dữ liệu**: Hỏa, Thủy, Quang → Hồ Linh Lam (Fox) · Thảo, Thổ → Quy Hoa Thạch (Shell) · Lôi, Ám → Sư Vương Tử Tinh (Crown). Trứng (dưới cấp 3) giữ dáng cũ.
- Ba Linh Thú dạo quanh quảng trường là Fox, Shell, Crown.

### 4.68 ✨ Hiệu ứng chiêu thức Starglade + Thủ Thành có rừng (v3.10.0)
- `js/sg/vfx.js` (dùng chung 3 thế giới): `makeVfx(scene, {quality})` gồm hạt sáng (một Points, tối đa 900 hạt, máy yếu 45%), `burst`, `rise`, `spark`, `ring` (có phù văn), `sigil`, `pillar`, `beam` (sét gấp khúc), `spikes`, `slash`, `flash`, `explode`, `shield`, `bolt`, `aura`; màu theo hệ `ELEM_FX`. Tự huỷ khi hết giờ, `dispose()` khi rời màn.
- Thủ Thành: tháp bắn có chớp sáng ở đầu tháp, phù chú dưới chân (cấp 2+), đạn để vệt hạt; trúng đòn nổ hạt theo hệ; Tháp Băng gai băng, Tháp Pháo nổ lớn có cột lửa; tháp cấp 3/Overcharge toả hạt liên tục; Chiêu cuối là sét gấp khúc từ trời + cột sáng; quái chết tan thành hạt, boss chết có cột sáng.
- Kỹ năng quái (mới): Pháp sư dựng khiên bóng tối cho quái quanh 2,6 m (giảm 40% sát thương trong 2,6 s, mỗi 5,5 s) · Sát thủ lướt 1,6 m mỗi 4,2 s · Chiến binh hồi 20% máu một lần khi dưới 40% · Boss: dậm đất mỗi 6,5 s làm choáng tháp gần nhất 1,8 s; dưới 50% máu gọi 2 lính; dưới 30% cuồng nộ (nhanh hơn 35%).
- Bối cảnh: rừng Starglade theo chủ đề bản đồ (meadow, canyon, mist, frost), bụi thấp phía gần camera, hoa cỏ trong sân, đá; đèn Tide dọc đường, đèn Ember gần Cổng Quái; đạo cụ KayKit (nhà, cối xay, giếng, tháp, chùa…) đổi sang công trình Starglade (GlassCourt, Hothouse, Horologe, Seasons, Needle…), núi đồi giữ nguyên. Bảng câu hỏi nền rừng xanh có hoạ tiết lá.

### 4.69 🏙️ Thế giới 3D: làng Starglade, NPC Lữ khách, chiêu thức mới (v3.11.0)
- Làng: nhà trưởng làng = mái vòm GlassCourt, nhà buôn = Hothouse, tháp canh = Needle, nhà dân = Tenement, Hearth, GlassCourt, Hothouse; giếng = quả cầu Seasons; 4 đèn Tide ở góc sân; vườn kính SummerGarden, đàn ống ReedOrgan ngoài tường (va chạm tròn theo bề ngang thật). Đèn dọc đường lên bắc đổi theo vùng (Tide → Watch → Ember), cổng vòm Waygate đầu Rừng Trúc Sương. Thiếu tệp thì dùng nhà KayKit.
- NPC (trưởng làng, thương nhân, thợ rèn, lính gác, Cô Lan, Bác Tư, Nhạc công, Thợ săn) là Lữ khách Starglade (`makePilotNow`, tránh trùng Lữ khách người học); thợ rèn dùng động tác Work.
- Chiêu thức: `js/w3d/fx.js` chồng lớp `js/sg/vfx.js` lên mọi hiệu ứng cũ (vết chém theo hướng nhìn, vòng phù văn, cột sáng, sét gấp khúc, vệt hạt đạn phép, phù chú khi xoáy chữ). Phản công của quái có vết chém; boss có phù chú dưới chân, sóng phù văn, tia sét vào người chơi, cuồng nộ có hào quang đỏ và cột lửa. Sát thương không đổi.

### 4.70 🌾 Thảo Nguyên: công trình Starglade, chiêu Linh Thú (v3.12.0)
- Trạm Linh Thú = mái vòm GlassCourt; Nhà của bạn, chuồng heo = Hothouse; Thư viện = Tenement; Nhà nghỉ = GlassCourt; kho nông trại = Hearth; cối xay bìa làng = Horologe; giếng = Seasons; tháp Rừng Sương Mù = Needle; cờ Cổng PvP = đèn Ember; 6 đèn Tide quanh quảng trường, 2 đèn treo Watch phía bắc. Nhà có nội thất giữ nguyên toạ độ nên cửa vào vẫn đúng. Thiếu tệp thì dùng KayKit.
- Trận Linh Thú (`pet-world-arena.js`) chồng lớp `js/sg/vfx.js`: phù chú dưới chân đối thủ khi gặp, vòng phù văn dưới chân Linh Thú; mỗi đòn có vòng khởi chiêu, vệt hạt đạn phép và chiêu theo hệ (Hoả nổ lửa, Thuỷ gai băng + vòng phù văn, Mộc vòng phù văn + lá bay, Lôi sét gấp khúc, Quang cột sáng + phù chú). Linh thú Starglade (Lv ≥ 3) chơi động tác Attack khi ra đòn, Hit khi trúng đòn. Sát thương không đổi.

### 4.71 🤖 Thủ Thành: quái là Quân đoàn Starglade (v3.13.0)
- `js/sg/legion.js` giải mã gói `assets/sg/legion/company.lgr.gz` (Starglade, 539 KB): 4 loại lính (melee Crest, caster Vesper, siege Daybreak, guardian Citadel) × 2 phe (Tide lam, Ember đỏ). Hoạt ảnh chạy trên GPU (texture tư thế HalfFloat 1024×448), mỗi loại × phe là 1 InstancedMesh; men tráng phát sáng, nháy khi trúng đòn, sáng khi ra đòn, ngã rồi lún xuống đất khi chết.
- Mỗi lính gắn qua 1 `Object3D` (`u.obj`) đặt trong nhóm của quái; hệ thống đọc ma trận thế giới mỗi khung nên đường đi, hướng quay giữ nguyên. Tốc độ quyết định đứng, đi, chạy.
- Thủ Thành, phe Ember: Lính xương → melee, Sát thủ → caster, Chiến binh → siege, Pháp sư → caster phát sáng, Boss → guardian cao 2,9. Pháp sư dựng khiên và boss dậm đất có động tác ra đòn. Chỉ số, kỹ năng, phần thưởng giữ nguyên. Gói lỗi thì dùng xương KayKit.
- Thế giới 3D giữ quái cũ vì mỗi loài có tên, ngoại hình riêng (Slime, Cua Đá, Lính Xương…).

### 4.72 ⛰️ Thế giới 3D: cao nguyên sinh tự động, sông suối, bậc thang, thời tiết (v3.14.0)
- `js/w3d/terrain.js` `makeHighlands(seed, area)`: hai cao nguyên Đông, Tây dọc đường chính (|x| 18–46, z −111…8), sinh theo `rpg.worldSeed` (trường mới, tạo một lần, không đụng dữ liệu cũ). Mỗi bên 3 đỉnh núi có tên (đỉnh bằng, quả cầu bốn mùa, đèn), sông uốn khúc khoét lòng, suối từ sườn mỗi đỉnh chảy xuống sông, bậc thang đá có đèn treo từ mép đường lên tận đỉnh (cầu chỗ vượt sông), 2 bãi đá kê chân mỗi sông.
- Đi lại: `heightAt` theo địa hình, `canStep` chặn lội sông sâu và leo vách dốc quá 1,05 (trên bậc thang luôn đi được); máy quay, bóng nhân vật, quái, NPC theo độ cao. Màu đất: cỏ → đá theo độ cao, tuyết trên 10,2 m, cát ven sông.
- Cây, đá Starglade rải theo nhiễu trên sườn; mỗi vùng thêm 2 chỗ quái mỗi bên cao nguyên (cùng loài, cùng cấp của vùng). Ô vùng hiện "Vùng · Cao nguyên Đông/Tây" hoặc "⛰️ Tên đỉnh".
- `js/sg/weather.js` `makeWeather`: nắng, nhiều mây, mưa, giông (chớp, sấm), tuyết, sương mù, gió lá; đổi dần mỗi 70–140 giây theo thiên hướng vùng (Rừng Sương hay sương, Đền Bóng Tối hay giông, đỉnh núi gió và tuyết, Vịnh Băng tuyết, Sa Mạc nắng). Nhân hệ số lên sương và ánh sáng gốc của cảnh, trong hang tắt. Biểu tượng thời tiết ở ô vùng, đổi thời tiết báo trong nhật ký. Chỉ là hình ảnh.

### 4.73 🪜 Thảo Nguyên: mở rộng phía Bắc lên cao nguyên, thời tiết (v3.15.0)
- `pet-world-terrain.js`: lối Bắc (x −42…42) mở tới z −116. Ba cột cầu thang đá (x 0, ±22) qua 4 tầng vách đất (`TERRACE_STAIRS`, mỗi đoạn 3,36 m, cao 2,2 m); vách đất chỉ qua bằng cầu thang (`canWalk`). Trên tầng cao nhất (8,8 m) là cao nguyên sinh tự động `northHighlands(seed)` (dùng `makeHighlands` của Thế giới 3D, trục xoay u = −z, v = x): 3 đỉnh có tên, sông chảy ngang có bãi đá kê chân, suối, bậc thang đá có đèn lên đỉnh. `walkHeight` cho nhân vật, Linh Thú đồng hành, máy quay, nắng theo độ cao.
- Hạt giống riêng: meta `meadowSeed` (khoá mới, tạo một lần). Đồi núi KayKit, cây, đá trang trí cũ ở lối Bắc được bỏ để không chắn đường; cây, đá Starglade trồng lại trên mặt bậc và cao nguyên.
- Thanh trên cùng có ô thời tiết; thời tiết dùng `js/sg/weather.js` (cao nguyên hay sương, đỉnh núi gió, tuyết); trong nhà và trong trận tắt. Biển ngữ cảnh: "🪜 Bậc vách đất", "⛰️ Cao nguyên phía Bắc", "⛰️ Tên đỉnh".
- Không thêm bãi cỏ đụng độ mới (giữ cân bằng trận).

### 4.74 🐾 Linh Thú 3D đúng loài, màn tải 3 trò chơi (v3.16.0)
- `js/pet-3d-species.js`: 20 loài Linh Thú dựng 3D bằng khối (toon + viền), khớp tranh 2D của từng loài (cáo lửa, rồng nước, mèo lá, gà sét, shiba, rùa nham thạch, chim lửa, sư tử, cá voi mây, hải cẩu băng, cua san hô, nấm lùn, hươu rừng, ong mật, sóc gió, bồ câu mây, nhím điện, thỏ trăng, gấu pha lê, cú sao). 30 loài hoang dã mượn dáng loài gốc (`WILD_SPECIES.base`) và xoay màu theo `hue`. Bậc 1 thêm gai, Bậc 2 thêm hào quang hệ, Bậc Tối Thượng thêm vương miện. Hoạt ảnh: đứng thở, đi, cánh vỗ, đòn đánh, trúng đòn.
- Thay dáng Starglade theo hệ (Fox/Shell/Crown) của Linh Thú đồng hành; Linh Thú ở ô khác và đối thủ trong trận cũng là 3D đúng loài (thiếu dáng thì dùng tranh như cũ). Không đổi dữ liệu loài hay chỉ số.
- `js/game-loader.js`: màn tải chung (biểu tượng xoay, thanh tiến độ, bước đang làm, mẹo IELTS, tên tác giả) cho Thảo Nguyên, Thế giới 3D, Thủ Thành; tắt khi khung hình đầu đã vẽ / tài nguyên đã nạp, tối đa 40 giây.
- `tools/pet3d-gallery.html`: trang chạy thử ở máy xem cả 20 loài (`?stage=evo2`, `?wild=1`).

### 4.75 Sửa âm thanh nghe, cài đặt Giải trí, nút Đánh (v3.16.1)
- Mọi lối thoát trận (rời, trả lời, thắng, thua, đóng bảng, thoát game) gọi `stopSpeech()` (dừng cả giọng Neural lẫn giọng máy). Thế giới 3D, Thảo Nguyên, PvP.
- Thế giới 3D › Cài đặt: hàng "🎮 Kiểu chơi" đứng đầu, có dòng mô tả; `relax` giữ nguyên khoá cũ.
- Nút Đánh 92 px, biểu tượng SVG hai thanh kiếm, vòng sáng; nhãn ngữ cảnh (Nói, Chơi…) hiện biểu tượng cảm xúc trên nền xanh.

### 4.76 Chơi giải trí dùng chiêu Lữ khách Starglade (v3.17.0)
- `js/w3d/pilot-skills.js`: `PILOT_KITS` 8 Lữ khách × Q W E R (tên Việt + tên gốc Starglade, kiểu bolt/zone/heal/shield/vault/beam/circle/leap), `EN_MAX` 5, `ULT_NEED` 4.
- Chỉ khi `meta.w3d.relax`: trận có thanh ⚡ Năng lượng và 4 nút chiêu (hồi chiêu theo giây); câu đúng +1 ⚡ và +1 vạch R; tuyệt kỹ ◆ cũ tắt trong chế độ này.
- Chiêu không vượt giới hạn % máu quái mỗi đòn (`SKILL_CAP`, boss theo `BOSS_CAP`). Thưởng vẫn tính ở `finish()` như cũ (EXP theo câu đúng). Không đổi cấu trúc dữ liệu.

### 4.77 Icon chiêu Starglade, Lữ khách mở theo bậc IELTS (v3.18.0)
- `assets/sg/skills/<pilot>.webp`: dải 4 ô 96 px (Q W E R), cắt từ `art/start/moves.webp` (Lữ khách 0–9) và `flight.webp` (Tarn, Brin) của Starglade; `skillIconStyle(pilot, i)`.
- `PILOT_KITS` theo bộ chiêu thật trong `formation.js` của Starglade; Lữ khách `tavi` = nhân vật `pip` (Tavi). Thêm kiểu `bloom` (R hồi 35% máu + sát thương).
- `PILOTS[].tier` (chỉ số `TIERS`) thay `price`; `pilotOpen(p, rankTier, meta.rpg.pilots)`: đủ bậc hoặc đã mua ở bản cũ. Không đổi cấu trúc dữ liệu.
- Thế giới 3D: menu `pilot` (từ Cài đặt), chọn xong lưu `meta.rpg.pilot` rồi `host.reopen()` tải lại thế giới.

### 4.78 Chơi giải trí: câu đúng tự tung chiêu (v3.19.0)
- Thay mục 4.76 phần thanh chiêu: trận không hiện nút chiêu, không có Năng lượng/hồi chiêu. `answer()` đúng → `skillFx(chiêu)`: ngẫu nhiên Q/W/E, hoặc R khi `b.sp >= SKILL_MAX` (◆ như chế độ thường). Sát thương = đòn đánh thường (R nhân `SKILL_MUL`), chiêu chỉ thêm hiệu ứng và tác dụng phụ (`weak`, `shield`, `dodgeNext`, `critNext`, `stun`, hồi máu).
- Ngoài bản đồ vẫn hiện icon Q W E R của Lữ khách (chạm để xem chiêu).

### 4.79 Chơi giải trí đánh trên bản đồ (v3.20.0)
- `BASIC[pilot]` (pilot-skills.js): kiểu đánh thường + `range`, `as`, `windup` từ Starglade; `reach` mét trong Thế giới 3D. Mỗi chiêu có `p` (thông số effect Starglade) để vẽ hiệu ứng; thêm kiểu `land`, `barrage`.
- Khi `meta.w3d.relax`: trận không mở `#wSheet` mà mở khung `#wQp` (lớp `qp-on`, giữ cần điều khiển, nút Đánh, nút chiêu). `basicAttack()`, `castManual(i)` (hồi chiêu `cd` giây, R cần `b.sp ≥ SKILL_MAX`), `mobStrike()` mỗi 3,2–4,4 s, `hurtMob(dmg, finisher)`: không phải đòn từ câu đúng/R thì quái giữ ≥ 30% máu.
- Thưởng giữ nguyên ở `finish()`; không đổi cấu trúc dữ liệu.

### 4.80 Tự thêm từ và Sổ tay từ vựng (v3.21.0)
- `js/word-form.js` `openWordForm({ card?, type?, word?, lesson?, folder?, lookup, toast, onSaved })`: form thêm/sửa thẻ vocab/colloc, lưu qua `importLesson` (bài mặc định "Sổ từ của tôi"), đặt `mine = true`. Đổi chữ hoặc loại: chuyển các trường SRS + `nb`, `focus` sang thẻ mới rồi xoá thẻ cũ.
- `js/notebook.js`: `meta.nbFolders = [{ id, name, em, at }]` (mặc định `nb_main` "Chung"); thẻ thuộc sổ có `nb` (id thư mục) và `nbAt`. `viewNotebook(el, fid, ctx)` ở `library/nb` và `library/nb:<id>`; nguồn thêm: tự nhập, kho hệ thống (`all('cards')`), từ điển (`dict.searchDict` offline, `lookupWord` online). `pickFolder`, `setFolder(ids, fid|null)`, `setFocus(ids, on)`. Học thư mục qua `library/lmode:<mode>:nb:<id>`.
- Ưu tiên ôn: trường `focus` trên thẻ. `queueInfo()` xếp `focus` lên đầu cả thẻ đến hạn và thẻ mới (trước `pri` của Lộ trình); thẻ `focus` đến hạn trong 2 ngày tới được lấy vào hôm nay. `viewReview` xáo riêng nhóm `focus` rồi nhóm còn lại.
- Không cộng EXP/vàng khi thêm từ; chỉ thêm trường mới nên không cần migration.

### 4.81 Cách nói hàng ngày (v3.22.0)
- `data/expressions.json` `{ themes[{id, em, vi}], ideas[{id, theme, vi, tip, x[{en, reg, vi, ex, exVi, note?}]}] }`, `reg` ∈ slang | informal | neutral | formal. Nội dung tự biên soạn Sửa trực tiếp JSON.
- `js/expressions.js` `viewExpressions(el, sub, ctx)` ở `library/expr`, `library/expr:<theme>`, `library/expr:quiz`. Video là liên kết ngoài: `https://www.playphrase.me/#/search?q=…` và `youglishURL`. Không nhúng clip.
- Lưu thẻ: type `colloc`, `front` = biến thể đầu của `en` (bỏ "…" và dấu chấm cuối), `synonyms` = biến thể khác, `collocs` = các bậc khác của cùng ý, `register`, bài `Cách nói hàng ngày · <chủ đề>`; có thể đặt `nb` (Sổ tay).
- `exprFeed(perDay)` gọi trong `autoFeed`: mỗi ngày một lần (`meta.exprDaily.date`), thêm `settings.exprPerDay` (mặc định 3) cách nói chưa có thẻ, mỗi ý một cách, mỗi văn phong tối đa ⌈n/2⌉, gắn `xday` = hôm nay. `queueInfo()` xếp thẻ mới: `focus` → `xday` hôm nay → `pri` → ngày tạo.

### Trang trí Noel (v3.30.0)

Chỉ là lớp trang trí theo mùa (01/12 → 05/01): tuyết thưa, dải đèn, mũ Noel, lời chúc đóng được. Chỉ hiện ở trang Hôm nay; tự tắt khi làm bài hoặc mở lớp phủ; tôn trọng giảm chuyển động; không âm thanh; không cộng EXP, vàng hay chỉ số. Công tắc `meta.settings.xmas` (`auto` | `off`).

## 5. Dữ liệu (IndexedDB `cards`, `texts`, `meta`)

| Khoá `meta` | Nội dung |
|---|---|
| `corkC12SeededV2` | đã nạp 1 lần bộ 65 từ bài đọc Cork (`data/cork-c12-vocab.json`) |
| `settings` | newPerDay, maxReviewPerDay, newCardExercise, profileName, studyGoal, sfx, haptic, remindTime, remindTimes[3], disciplineMode, rate, accent, autoOpen, target |
| `wallpaperCfg`, `wallpaperBg` | cấu hình Studio Hình nền Từ vựng 6 bước và ảnh nền cá nhân đã nén (`wallpaperBg` không đưa vào file sao lưu JSON) |
| `pomodoro` | cấu hình & thống kê Pomodoro (`workMin`, `breakMin`, `scene`, `weather`, `track`, `volume`, `noteColor`, `sessionsTotal`, `minutesTotal`, `byDay`) |
| `dictHistory`, `dictCache` | lịch sử 20 từ khóa tra gần nhất và bộ đệm offline tối đa 200 kết quả tra từ trực tuyến |
| `schemaVersion` | số phiên bản cấu trúc dữ liệu hiện tại (`5`), quản lý bởi `js/migrate.js` |
| `seenCorrect` | bản đồ `id câu/bài → YYYY-MM-DD` đã làm đúng, tránh lặp trong 14 ngày |
| `writings`, `speakings` | danh sách bài viết (kèm bảng tự chấm 4 tiêu chí; bài Viết từng bước có `build`) và bản ghi luyện nói cục bộ |
| `wbuild` | nháp Viết từng bước theo đề: `{ id: { step, parts[] } }`, xoá khi nộp |
| `spkpack` | chủ đề Gói Nói đã nói đủ thời gian: `{ id: { sec, date } }` |
| `weekPlan`, `reports` | kế hoạch tuần từ Claude (`week`, `weekEnd`, `focus[]`, `quests[]`) và lịch sử báo cáo tuần (tối đa 26 tuần) |
| `rpg` | tiến độ phiêu lưu, đọc/ghi qua `js/rpg-store.js` (giữ nguyên các trường cũ của Thế giới 2D: `zone`, `heroCls`, `orbs`, `pets`, `seen`, `activePet`, `npcQuests`, `chests`, `defeated`; từ v1.37 thêm `story`, `dragonDay`; từ v3.6 thêm `pilot`, `pilots`) |
| `log` | theo ngày: reviews, games, grammar, linked, listening, reading, pron, ipa, speak, words, tfbest, boss, bossPerfect, mock, allq, frozen |
| `hero` | name, hair, xp{kỹ năng}, base{kỹ năng} |
| `wallet`, `inv`, `owned`, `equip`, `boost` | vàng/kim cương, vật phẩm, đồ đã mua, đồ đang dùng, hạn x2 EXP |
| `questsDone`, `chal`, `weeklyDone`, `achGot`, `totals` | tiến độ nhiệm vụ và thống kê |
| `discipline` | kỷ luật học tập: `enabledFrom`, `lastChecked`, `slots`, `absentStreak`, `pendingTest`, `history` |
| `feed`, `npd40` | Kho từ: trình độ bắt đầu và phần đang lấy; cờ đã đặt 40 thẻ mới/ngày một lần |
| `gcourse` | khoá Ngữ pháp nền tảng: `done{id: {best, day}}` bài đã qua, `paid{id: day}` ngày đã nhận EXP luyện tập, `games{id: điểm}` kỷ lục game, `gpaid{id: day}` ngày đã nhận EXP game (khoá mới, mặc định `{}`) |
| `path` | Lộ trình học: `{start}` trình độ bắt đầu (A2/B1/B2/C1); khoá mới, mặc định theo bậc. Thẻ của lộ trình có thêm trường `pri: 1` (trường mới, thẻ cũ không cần migration) |
| `placement`, `tests`, `bankExtra` | kết quả kiểm tra, ải Band, thi thử, câu hỏi bổ sung |

## 6. Ngoài phạm vi (quyết định cố định của người học)
100% chạy và lưu trữ trên tài nguyên điện thoại của người học (IndexedDB + Cache Storage). **Không dùng máy chủ backend, không lưu trữ đám mây, không kết nối API trả phí (kể cả API Claude).** Việc học cùng Claude thực hiện qua sao chép báo cáo & nhập kế hoạch/bài học JSON trực tiếp trong app.

## 7. Hướng phát triển kế tiếp
- **Phase 7 — Thế giới Phiêu lưu 2D (đã bỏ ở v1.22.0, chỉ còn Thế giới 3D; dữ liệu `meta.rpg` giữ nguyên)**: bản đồ cuộn ngang 2D nhiều tầng nền + thang leo + cổng dịch chuyển trên `<canvas>` thuần (chạy offline trên điện thoại), chiến đấu trả lời IELTS, thu phục & nuôi Linh thú đi theo nhân vật, NPC giao nhiệm vụ gắn bài học, rèn vũ khí.
- **Phase 9 — Thế giới Phiêu lưu 3D (v1.17.0, chức năng phụ)**: mở từ thẻ Trò chơi, giao diện chính giữ phong cách Notion. three.js r187 (MIT) đặt sẵn trong `vendor/three/`, không build. Cảnh 3D nhìn từ trên cao cho điện thoại dọc: Làng Khởi Nguyên → Đồng Cỏ A1–A2 → Rừng Trúc Sương B1–B2, từ v1.18.0 nhà, cây, đá, cầu, đồi núi là mô hình KayKit (CC0) đóng gói bằng Blender (`assets/w3d/world.glb`); nhân vật chính và 3 NPC là nhân vật 3D có xương, cử động tay chân khi đi, chạy, chém, vận phép, bị đánh, ăn mừng (`js/w3d/actors.js`, chọn 5 hình dạng: Hiệp sĩ, Chiến binh, Pháp sư, Lãng khách, Thích khách). Mặt đất, nước, đèn lồng, cỏ vẫn tạo bằng code. Không dùng mô hình hay hình có bản quyền. Từ v1.19.0 có **trang bị & cường hoá** (`js/w3d/gear.js`): 3 ô (Vũ khí, Tay trái, Bùa hộ mệnh), 16 món gốc, 5 độ hiếm (Thường, Tốt, Hiếm, Sử thi, Huyền thoại), cường hoá +0→+10 bằng vàng + 💠 Đá cường hoá + trả lời đúng 1–4 câu ôn từ (sai thì thẻ về Ôn tập, không mất phí; từ +5 có tỉ lệ thất bại nhưng không mất đồ, không tụt cấp), phân giải đồ thừa lấy đá. Vũ khí/khiên đang mặc hiện trên tay nhân vật 3D, đồ Hiếm trở lên phát sáng nhẹ. **Quái có cấp** theo vùng (A1 Lv1 → C2 Lv16+), 15% là Tinh anh (máu ×1,6, công ×1,25, thưởng ×1,5), Boss luôn rơi đồ. Mỗi đòn tối đa 40% máu quái nên luôn cần ít nhất 3 câu đúng để hạ một con. Đá và đồ chỉ rơi khi thắng trận, theo cùng mức giảm thưởng sau 12/24 trận mỗi ngày. Dữ liệu ở `meta.rpg.gear` (trường mới có mặc định, không cần migration; lần đầu tặng Kiếm + Khiên, Kiếm cộng sẵn cấp vũ khí đã rèn ở thế giới 2D). Cần điều khiển trôi một tay, chạm để tự đi tới quái/NPC, chiến đấu bằng câu hỏi 4 kỹ năng (từ v1.20.0): **📖 Đọc** (đoạn văn trong `data/tests.json`: trắc nghiệm, chọn tiêu đề, True/False/Not Given, điền từ), **🎧 Nghe** (máy đọc đoạn hội thoại, trắc nghiệm hoặc điền form), **✍️ Viết** (gõ từ/cụm từ của thẻ vào câu ví dụ hoặc dịch từ nghĩa tiếng Việt, từ ≥6 chữ được sai 1 chữ cái), **🗣️ Nói** (đọc to câu ví dụ, máy nghe đủ 70% số từ là đạt; chỉ hiện khi trình duyệt có nhận giọng nói). Độ khó bài đọc/nghe theo vùng của quái. Sai thì quái phản đòn, mất máu. **Thắng** cộng rất ít EXP vào đúng kỹ năng đã trả lời đúng: 1 (Tinh anh 2, Boss 3) + 1 cho mỗi 3 câu đúng, chỉ số tăng theo EXP như mọi bài khác, để người học cày mỗi ngày. **Thua** (hết máu) mất 1–3 EXP của kỹ năng đang dùng (không trừ chỉ số, không tụt bậc) và tỉnh lại ở làng với 40% máu. Vàng chỉ cộng khi thắng. Từ v1.21.0 **quái là mô hình 3D có hoạt ảnh**: Kỵ Sĩ Xương, U Hồn (trong suốt, lơ lửng), Lính Xương, Cung Thủ Xương lấy từ KayKit Skeletons (CC0); Yêu Tinh và Thủ Lĩnh Rừng Sương dùng nhân vật KayKit đổi màu; Slime, Dơi, Cua Đá, Nhện Sương tự dựng bằng Blender (`tools/blender/build_mobs_glb.py`) và cử động cánh, càng, chân bằng code. Quái gầm khi vào trận, bị đánh thì giật lùi, phản đòn có động tác, chết thì ngã rồi sống lại sau 20 giây. Lính Xương và Cung Thủ Xương chỉ có ở thế giới 3D, không thu phục được. **5 dân làng mới** (Lính gác Minh, Cô Lan, Bác Tư, Nhạc công An, Thợ săn Vy; `js/w3d/npcs.js`): có bảng tên, một số đi dạo, mỗi ngày nói một câu tiếng Anh tự soạn; chọn đúng nghĩa hoặc nói lại câu được +5 vàng và 1 EXP Nghe, mỗi người 1 lần/ngày (`meta.rpg.npcDay`, trường mới có mặc định). Ánh sáng: bóng đổ thật (tắt ở chất lượng thấp; trên điện thoại chỉ nhân vật và quái đổ bóng, máy chậm thì tự tắt), nắng mạnh hơn, ánh sáng trời yếu hơn, đèn hắt viền, màu cảnh đậm hơn, sương rừng mỏng hơn, viền tối nhẹ quanh khung hình. Dùng chung `meta.rpg` với thế giới 2D, cài đặt ở `meta.w3d` (không đổi cấu trúc, không cần migration). Mã: `js/world3d.js`, `js/w3d/scenery.js`, `js/w3d/input.js`, `world3d.css`; thiết kế: `docs/design/world3d.md`. Từ v1.24.0 nhân vật chính luôn là Hiệp sĩ full giáp sắt đội mũ giáp; giáp đổi màu và phát sáng theo bậc, có hào quang từ bậc 5 và cánh từ bậc 8 (`js/w3d/looks.js`). Từ v1.25.0 có **hiệu ứng đòn đánh và tuyệt kỹ** (`js/w3d/fx.js`, vẽ bằng code): vệt chém, tia lửa, vòng sóng tô màu theo độ hiếm vũ khí; Gậy phép/Đũa phép bắn cầu phép, Nỏ bắn tên; mỗi câu đúng tích 1 ◆, đủ 3 ◆ thì câu đúng tiếp theo tung **tuyệt kỹ** theo kỹ năng đang làm: 📖 Trảm Ngữ Nghĩa, 🎧 Sóng Âm Thanh, ✍️ Bút Lửa, 🗣️ Lôi Ngôn (sát thương ×1,8 nhưng vẫn tối đa 40% máu quái mỗi đòn, không cộng thêm EXP hay vàng). **8 món mới**: Rìu xương, Đao xương, Nỏ xương, Trượng xương, Khiên xương lớn, Khiên xương nhỏ (mô hình KayKit Skeletons CC0) và Bùa bút lông, Bùa tinh tú; rơi khi thắng trận như các món cũ. Bùa hộ mệnh đang đeo hiện thành viên ngọc bay quanh người; vũ khí Sử thi trở lên hoặc từ +7 toả hạt sáng ở tay cầm. Món mới chỉ thêm khoá vào `BASES`, dữ liệu cũ giữ nguyên, không cần migration. v1.26.0: hòm báu giải đố, bẫy chông, phi tiêu, chó rượt, ghép cầu vượt suối, Hang Đá Cổ cần đuốc, chế độ Thư giãn; phần thưởng phiêu lưu chỉ là đá và đồ (`meta.rpg.adv`).

