# PLAN phát triển · IELTS Mỗi Ngày

Cập nhật 30/12/2026. Đặc tả chi tiết ở [SPEC.md](SPEC.md).

## Quy trình mỗi lần thay đổi
1. Đọc SPEC, chọn đúng một mục trong PLAN, ghi rõ tiêu chí hoàn thành.
2. Làm trên nhánh `feat/<tên>`; giữ JavaScript thuần, không thêm bước build.
3. Tăng `VERSION` trong `sw.js`; thêm file mới vào `ASSETS` nếu cần chạy offline.
4. Chạy kiểm thử khói (mục v1.4) trên khung điện thoại 390×844: không có lỗi console.
5. Cập nhật SPEC (nếu đổi hành vi) và đánh dấu mục trong PLAN.
6. Gộp vào `main`. Vercel tự triển khai.

## Đã xong

- [x] Phase 48 · v3.34.0 · BUG-19 và ENH-21–26. [Tiến độ linh thú, chiến đấu và nông trại](../.viepilot/phases/phase-48-games/SUMMARY.md).
- [x] Phase 47 · v3.33.0 · ENH-20 và BUG-18. Đổi nhiệm vụ theo kỳ, giữ kế hoạch riêng, kiểm tra nút Làm và ngưỡng Nói. Xem [kết quả](../.viepilot/phases/phase-47-quests/SUMMARY.md).
- [x] v3.23.0 📘 **Boost CAM 12** (`js/boost-cam12.js`, `data/boost-cam12/`): 4 Test × 12 bài đọc đồng hành tự soạn, 445 từ vựng học thuật (chạm dịch Việt + đồng nghĩa Boost + dự phòng từ điển offline/online, thêm vào kho ôn SRS), khung **Dán bài đọc cá nhân** lưu 100% cục bộ (`IndexedDB`), bài tập từ vựng (10 câu), luyện Reading (72 câu TFNG/MCQ/Fill + Chế độ thi) và 48 mẫu câu học thuật. **Writing Task 1 DOCX ×2** (`wb1-consumer-2010` Bar chart + hiệu đính £190k UK Perfume, `wb1-health-2002` Table hỗ trợ trong `js/chart.js`), kèm mẫu câu, từ vựng trọng tâm và Ngày 15–16 ở Luyện viết hằng ngày (`ielts-v196`).
- [x] v3.22.2 Sửa lỗi `boot()` trong `app.js`: chỉ ghi cờ `seeded`/`sampleV2` khi tải `sample-lesson.json` thành công (`r.ok` + `importLesson`), giữ nguyên dữ liệu người học khi thử lại lúc có mạng; thêm kiểm thử hồi quy `tests/boot-sample-play.mjs` (`ielts-v195`).
- [x] v3.22.1 🔬 Kiểm toán toàn diện (`/vp-audit`): chuẩn hoá học thuật Writing (tách TA/TR, sửa số liệu Task 1 `wb1-water`/`wb1-internet`/`t1_energy`, bổ sung hiện tại hoàn thành bị động cho bản đồ Past→Now, bộ phân tích kiểm tra riêng Task 1 Overview/ý kiến cá nhân), mở rộng Speaking Part 2 đạt ~180–200 từ, sửa lỗi vỡ thanh điều hướng trên tablet/desktop dọc (`1024×1366`, `1280×1600`), tối ưu tra mạng Sổ tay & dọn `dictCache`, đồng bộ hồ sơ ViePilot/Docs (`ielts-v194`).
- [x] v3.5.0 🗣️ Nói từ gốc: 7 chặng Speaking (Words & Chunks, Short Answers, Extend, Part 1, Part 2 Cue Card, Part 3, Thi thử), máy nhận giọng nói chấm từng câu, ghi âm thay thế khi máy không hỗ trợ.
- [x] v3.4.0 🎧 Nghe từ gốc đủ 7 chặng: Multiple Choice, Matching, Map / Plan Labelling, Note & Sentence Completion (mỗi chặng 12 màn + thi chặng), 🎓 Thi thử 3 đề × 4 phần nghe 1 lần.
- [x] v3.3.0 🎧 Nghe từ gốc Chặng 2 Form Completion (`data/listening/path/form.json`): 12 màn gọi điện, 3 nấc chọn → gõ có bẫy sửa lời → như đề thật, thi chặng phiếu 9 ô.
- [x] v3.2.1 Dọn nợ sau audit: sửa Practice Test Band 4–5 không mở được (từ v1.98.0); thanh cộng đồng chỉ hiện số thật; siết `/api/push`, `/api/push-cron`, `/api/dict`; xoá `js/sprint.js`; sửa 9 bộ test lỗi thời và thêm `tools/run-tests.mjs` (`npm run test:all` / `test:play`).
- [x] v3.2.0 Lộ trình Viết từng bậc đủ dạng: Task 1 thêm Bậc 5 (6 chặng: nhận dạng, tròn, bảng, quy trình, bản đồ, kết hợp → đủ 7 dạng biểu đồ, 15 chặng); tab mới 📝 Task 2 từng bậc 9 chặng đủ 5 dạng đề (Opinion, Discussion, Adv/Dis, Problem/Solution, Two-part) + mở bài, PEEL, kết bài. Chung bộ máy `js/write-t1path.js`; dữ liệu `data/writing/task2-path.json`.
- [x] v2.1.2 Sửa chữ "IELTS Mỗi Ngày" bị tách dòng trong khung bảo vệ bản quyền.
- [x] v2.1.1 Thẻ tác giả và nhóm Zalo ra cuối trang Cài đặt cho dễ thấy.
- [x] v2.1.0 Thẻ tác giả có ảnh đại diện tròn, số điện thoại và lời mời vào nhóm Zalo cộng đồng góp ý.
- [x] v2.0.0 Lộ trình Writing Task 1 từng bậc (`js/write-t1path.js`): 9 chặng 4 bậc Band 2 → 7, ôn nhanh + trắc nghiệm + ráp câu + tự viết 1 câu (chấm ngay), sổ tay 20 khung câu, nút mở từ tab Viết của Band 4–5.
- [x] v1.99.0 Từ vựng từ bài viết của người học: 48 từ bài "Children's lives in the past" thành nhóm chặng "📝 Từ trong bài viết của bạn" ở Unit 2 (học trước, ngữ cảnh là câu trong bài viết) và 48 thẻ ưu tiên `pri: 3` trong Ôn tập hằng ngày.
- [x] v1.98.1 Sửa: nút "Gửi tệp qua Zalo" không mở bảng chia sẻ trên Android. Tệp chuyển máy đổi sang .txt (Chrome chặn chia sẻ .json), thử lại không kèm chữ, vẫn lỗi thì tự tải tệp về. Máy nhận đọc cả .txt và .json.
- [x] v1.98.0 Từ vựng Band 4–5 gắn với Đọc · Nghe · Viết · Ngữ pháp: thêm bước 🧩 Từ loại & 📖 Ngữ cảnh (câu thật trong Unit + đọc lại cả đoạn), tô từ vựng Unit trong bài Đọc/Nghe/ví dụ Ngữ pháp (chạm xem nghĩa & từ loại), đếm từ Unit đã dùng ở tab Viết.
- [x] v1.97.0 Từ vựng Band 4–5 thành lộ trình có dẫn dắt (`js/b45-vocab-path.js`): chặng ~7 từ, 4 bước Làm quen → Nhận diện → Nhớ lại → Dùng trong câu, câu sai lặp lại, kết quả từng chặng (sao, mức nắm từ ●●●), thẻ "Việc tiếp theo" ở trang Band 4–5.
- [x] v1.96.0 Bộ từ bài đọc "Cork" được ưu tiên ôn tập: `pri: 2` học trước mọi thẻ mới khác (`importLesson` hỗ trợ trường `pri`).
- [x] v1.95.0 Bộ 65 từ nền tảng bài đọc "Cork" (Cambridge IELTS 12) nạp thẳng vào kho thẻ (`data/cork-c12-vocab.json`, `meta.corkC12SeededV1`), mỗi từ có giải thích đầy đủ: cách dùng, ứng dụng IELTS, lỗi hay gặp, 2 ví dụ, collocation, họ từ.
- [x] v1.94.0 Câu hỏi trò chơi phong phú, ít lặp: sửa lỗi Đấu Linh Thú & trang trại bỏ sót toàn bộ thẻ và ngân hàng đề (chỉ còn 14 câu dự phòng), Tháp Pháo không có câu ngữ pháp; thêm `js/game-quiz.js` (trí nhớ câu vừa hỏi chung, từ bổ sung theo trình độ từ `data/dict.json`). Kiểm thử `tests/game-quiz.mjs` (7/7), `td3d-play` 5/5, `play3d` 20/20.
- [x] v1.93.0 Từ điển trên máy tính bảng & máy tính: bỏ khung nổi 380px nền trong suốt (chữ tràn đè lên trang), thay bằng bảng cạnh phải cao trọn màn hình, nền đặc, cuộn trong khung, chữ to như bản điện thoại; tự đổi chế độ khi xoay máy.
- [x] v1.92.0 Band 4–5 trọn bộ chuẩn sách Complete IELTS Bands 4–5 (ENH-19): đủ 10/10 Units Reading (131 câu) & Listening (112 câu) + IELTS Practice Test (40 Listening + 40 điểm Reading), 23 file audio MP3 gốc (`assets/audio/band45/` + `BAND45_AUDIO_CACHE`), 9 sơ đồ/bản đồ WebP (`img/band45/`) có Lightbox phóng to, đủ dạng bài IELTS (`tfng`/`ynng`/`heading`/`label`/`multi`/`wordBox`). Kiểm thử `tests/band45.mjs` (8/8).
- [x] v1.91.0 Band 4–5: thêm tab Đọc & Nghe (module tùy chọn trong `js/band45.js`), làm thử Unit 1 với bài đọc 12 câu + bài nghe 2 phần 10 câu, nội dung tự soạn. Kiểm thử `tests/band45.mjs`. **Tiếp theo:** người học duyệt Unit 1 rồi soạn Unit 2–10 cùng khuôn (yêu cầu ENH-19).
- [x] v1.89.0 Thảo Nguyên 3D bước 3: viền đen mảnh gộp theo khớp, mắt to vẽ canvas, bóng tròn dưới chân cho nhân vật & linh thú. Kiểm thử `tests/phase30.mjs` mục 12. 
- [x] v1.90.0 Thảo Nguyên 3D bước 4: sân đấu 3D ngay trên bãi cỏ (`js/pet-world-arena.js`), máy quay lướt tới sau lưng Linh Thú, đạn phép & hiệu ứng trúng đòn theo 5 hệ, cỏ rạp quanh sân; khung câu hỏi, thẻ máu, phần thưởng giữ HTML và luật cũ. Kiểm thử `tests/phase30.mjs` mục 13. Còn có thể làm: viền cho gia súc/cây, đo lệnh vẽ trên máy thật.
- [x] v1.88.0 Thảo Nguyên 3D bước 2: bậc thang vách đất + cầu thang quanh làng (`js/pet-world-terrain.js`), đường đất mép mềm vẽ lên 1 tấm nền, cỏ cao lá thật (InstancedMesh), ngày/đêm đồng bộ, mây dời ra chân trời. Kiểm thử `tests/phase30.mjs` mục 11. **Tiếp theo (bước 3):** viền đen mảnh cho nhân vật & linh thú, mắt to vẽ canvas, bóng tròn giả.
- [x] v1.87.0 Thảo Nguyên 3D bước 1 (`docs/brainstorm/session-2026-12-14-meadow-3d.md`): góc máy sa bàn 36°, chất liệu toon 3 nấc + viền sáng cho nhân vật & linh thú, bóng ngả màu, vòm trời chuyển màu. Kiểm thử `tests/phase30.mjs` mục 10. **Tiếp theo (bước 2):** địa hình bậc thang có vách đất & cầu thang, tấm nền trộn màu thay đường đá dạng hộp, cỏ cao dạng lá thật vẽ bằng `InstancedMesh`.
- [x] v1.86.0 Từ điển trên điện thoại không còn bị bàn phím che: màn hình tra từ riêng bám mép bàn phím, thu gọn thành thanh tra; mở thẳng từ lối tắt app hoặc Chia sẻ chữ từ app khác.
- [x] v1.85.0 Nông trại kiểu game thật: 10 cây ruộng + 3 cây ăn trái, tưới hằng ngày, sâu bọ, chuồng gà & đồng cỏ bò, sức khỏe vật nuôi (chữa bằng câu từ vựng), xuất chuồng lấy thịt, bếp 17 món. Kiểm thử `tests/phase30.mjs`.
- [x] v1.84.0 Vào trong 5 ngôi nhà (Nhà của bạn, Thư viện, Nhà nghỉ, Kho nông trại, Chuồng ngủ heo) với đồ vật tương tác; sửa nước hồ nhấp nháy. Kiểm thử `tests/phase29.mjs` mục 3c.
- [x] v1.83.1 Sửa đường nhấp nháy ở ngã tư làng (đoạn đường chồng cùng độ cao) và mép bóng rung khi chạy.
- [x] v1.83.0 Bản đồ Thảo Nguyên mượt hơn (DPR 1.5, gộp cỏ & vật đứng yên, bóng cách khung, dừng vẽ khi đấu: ~625 → ~267 lệnh vẽ), vào trận Solo nhanh (tải trước kho đề & ảnh), 30 Linh Thú hoang dã đổi màu từ loài gốc + Sổ tay hoang dã. Kiểm thử `tests/phase29.mjs`. **Tiếp theo:** nông trại thực tế (rau/củ/cây ăn trái, tưới hằng ngày, sâu bọ, gà/heo/bò có sức khỏe, xuất chuồng lấy thịt, bếp nhiều món).
- [x] v1.82.0 Thảo Nguyên giai đoạn 2: bản đồ 3 vùng (Làng · Nông Trại Nắng · Trang Trại Heo + Đồi Heo Rừng), trồng trọt trên ruộng 12 luống Cuốc → Gieo → Tưới → Bón phân → Thu, bắt heo bằng câu từ vựng → nuôi 3 ngày → Nấm cục → Súp Nấm Cục, HUD một màu nhấn + thanh đi nhanh 5 vùng. Kiểm thử `tests/phase28.mjs`. **Còn mở:** gom 11 bộ test vào `npm run test:all` (BUG-17).
- [x] v1.81.0 Thảo Nguyên giai đoạn 1 (`docs/brainstorm/session-2026-12-13-meadow-world-v2.md`): thẻ Linh Thú 4+2 nút, đồng cỏ tới chân trời + rừng bao, màu & ánh sáng tự nhiên, biển tên cỡ cố định, thanh dưới + nút hành động theo chỗ đứng. **Tiếp theo (giai đoạn 2):** làng + 3 vùng nối đường, trồng rau Cuốc → Gieo → Tưới → Thu, đuổi bắt heo + câu hỏi từ vựng rồi nuôi trong chuồng.
- [x] v1.0 PWA tĩnh, nhập bài JSON, ôn ngắt quãng, game, nghe/đọc, nhắc học .ics
- [x] v1.1 Giao diện Notion sáng, sửa giọng đọc "IELTS"
- [x] v1.2 Lặp lại dày, bài tập sau mỗi thẻ, bài tập liên kết, dẫn dắt "Học tiếp", nhân vật và chỉ số, nhiệm vụ tự đánh dấu, luyện phát âm/IPA/nói/viết
- [x] v1.3 Vàng, kim cương, vật phẩm, rương, cửa hàng; nhiệm vụ ngày/thử thách/tuần/thành tích theo độ khó; kiểm tra đầu vào; 5 ải Band; thi thử; lộ trình; báo cáo cho Claude; 4 game mới

- [x] v1.3.3 Sửa mất dữ liệu và phần thưởng: `updateMeta` (BUG-2), khôi phục an toàn (BUG-3), thưởng theo kết quả (BUG-5), `bank` không trùng + Đọc/Nghe + `endGame` (BUG-8)
- [x] v1.3.2 Thư mục máy tính thành bản clone git (`chore/enh-4-git-sync`), `.gitattributes` chuẩn LF, số bản hiện đúng trong Cài đặt (`APP_VERSION`)
- [x] v1.3.1 Nhân vật 10 dạng bằng ảnh pixel (thay SVG), mở theo cấp + ải Band; biểu tượng app God of Lang

## v1.4 · Game fantasy vừa học vừa chơi
- [x] v1.4.0 Gói hình game theo module (46 hình pixel, 47 KB), công cụ `tools/pixel/build.mjs`, cache riêng trên máy, xem trong Cài đặt; hướng dẫn VRoid
- [ ] Người học làm 3 nhân vật + 3 NPC bằng VRoid theo `assets/VROID.md`, gửi về để ghép
- [x] Khảo sát thư viện game và kho hình CC0 (`docs/GAME-LIBS.md`); tải Kenney Tiny Dungeon (26 hình)
- [x] v1.5.0 Tháp thử thách: leo tầng bằng câu hỏi, boss mỗi 10 tầng, điểm lưu mỗi 5 tầng, chỉ thưởng tầng mới (SPEC 4.10)
- [x] v1.5.1 Đồ hoạ Tháp: tường, đèn, màu theo tầng, hiệu ứng đánh, trúng đòn, hạ gục, xu bay
- [x] v1.6.0 Band hạng 0 → 8.5 thay cấp độ (khắc nghiệt, theo 4 kỹ năng, chặn bởi ải), giảm EXP thưởng lớn, hộp chúc mừng mới (SPEC 4.6, 4.11)
- [x] v1.7.0 Bậc 0 → 10 (Tân binh → God), 7 chỉ số 0–100 mỗi bậc, Thử thách thăng bậc có giờ + phần Viết, vàng nhân theo bậc (`docs/RANK.md`)
- [x] v1.8.0 Lộ trình 15 chủ đề × 4 trình độ CEFR (A2–C1), 780 từ và collocation có hình minh hoạ emoji, bài đọc/nghe kèm theo; nhập một chạm, không cộng điểm (SPEC 4.12, `docs/CURRICULUM.md`)
- [x] v1.9.0 Kho từ tự động ~8.600 từ A1–C2 + collocation, tự thêm 40 thẻ mới mỗi ngày theo CEFR, chọn trình độ bắt đầu (SPEC 4.13, `docs/VOCAB.md`)
- [x] v1.10.0 Kỷ luật học tập: 3 phiên học/ngày kèm nhắc học 3 khung giờ (`.ics` + Google Calendar), suy giảm EXP/vàng/7 chỉ số & tụt bậc khi bỏ học lâu, bài kiểm tra trí nhớ bắt buộc khi bỏ ≥ 1 ngày, miễn phạt ngày dùng Bùa giữ chuỗi (SPEC 4.14, `docs/RANK.md`)
- [x] Nội dung học: ~~gói Đọc~~ (xong v1.32.0), ~~gói Viết~~ (xong v1.33.0), ~~gói Nghe~~ (xong v1.34.0), ~~gói Nói~~ (xong v1.35.0)
- [ ] Kho từ: soát nghĩa và IPA theo mẫu ngẫu nhiên 2% mỗi trình độ, sửa trong `tools/vocab/gen`
- [ ] Lộ trình: thêm chủ đề (thời trang, động vật, giao thông, năng lượng, lịch sử, quan hệ quốc tế) và tăng lên 12–15 từ mỗi trình độ
- [ ] Lộ trình: thay emoji bằng ảnh minh hoạ tự vẽ hoặc CC0 cho các từ trừu tượng
- [ ] Theo dõi 2–4 tuần dữ liệu báo cáo để chỉnh `STAT_COST` và `PROMO` nếu quá nhanh hoặc quá chậm
- [ ] Claude soạn thêm đề cấp 4–5 cho thử thách bậc cao (hiện mỗi cấp 6 câu, 1 bài đọc, 1 bài nghe)
- [ ] Người học tạo ảnh `hero-11.webp` cho bậc 9 (Đại hiền giả thức tỉnh)
- [ ] Phần Nói trong thử thách thăng bậc (ghi âm ≥ N giây)
- [ ] Rèn vũ khí: dùng vàng + làm đúng bài để nâng vũ khí (không cần thư viện)
- [ ] Bảng nhiệm vụ: nhiệm vụ của NPC gắn với bài học (không cần thư viện)
- [ ] Bản đồ làng đi lại được: Kaplay (`vendor/kaplay.mjs`, tải khi mở) + Kenney Tiny Town, bản đồ vẽ bằng Tiled

## v1.4.x · Ổn định và kiểm thử (ưu tiên cao, ~1 tuần)
- [x] Script kiểm thử khói `tests/smoke.mjs`: mở mọi tab, ôn thẻ, game, mở rương, mua đồ, kỷ luật/tụt bậc, migrate dữ liệu cũ v1.3. Đạt: 7/7 checks, 0 lỗi console.
- [x] Hàm `migrate()` khi khởi động (`js/migrate.js`): đặt giá trị mặc định, nâng cấp `remindTimes`/rank/discipline, ghi `schemaVersion: 1`, idempotent.
- [x] Màn hình/thanh thông báo "Có bản mới, tải lại" khi service worker cập nhật (`sw.js` `SKIP_WAITING` + `js/reminders.js`).
- [x] Gom các hằng số cân bằng (`DIFF`, giá vật phẩm, ngưỡng ải, `STAT_COST`, `PROMO`, `DISCIPLINE_MODES`) vào `js/balance.js`.
- [x] Tách hạ tầng `app.js` thành 8 module ES gốc (`js/balance.js`, `utils.js`, `db.js`, `migrate.js`, `speech.js`, `srs.js`, `reminders.js`, `vocab-feed.js`), khai báo đủ trong `sw.js` `ASSETS`.

## v1.5 · Nội dung kiểm tra (~2 tuần, Claude soạn)
- [x] Tăng bộ đề lên ≥ 3 lần: mỗi cấp có 18 câu từ vựng, 18 câu ngữ pháp, 3 bài đọc, 3 bài nghe (`data/tests.json`, tổng 90 vocab, 90 grammar, 15 reading, 15 listening).
- [x] Thêm dạng câu IELTS: Matching headings (10 câu), Sentence completion (10 câu), Form completion (20 câu nghe), chấm điền từ không phân biệt hoa thường/khoảng trắng thừa/mạo từ.
- [x] Không lặp câu đã làm đúng trong 14 ngày gần nhất (`meta.seenCorrect`, `schemaVersion: 2`).
- [x] Quy ước `bank` theo bài: `data/sample-lesson.json` có `bank` 6 câu kèm các dạng mới; `README.md` có mẫu lời nhắn gửi Claude.

## v1.6 · Nói và Viết có tiêu chí (~2 tuần)
- [x] Writing Task 1/2: đề (`data/writing.json`, biểu đồ SVG tự vẽ cho Task 1), dàn ý mẫu, tối thiểu 150/250 từ, bảng tự chấm 4 tiêu chí (TR, CC, LR, GRA) có/không ước tính, lưu `meta.writings`.
- [x] Speaking Part 1/2/3: thẻ đề (`data/speaking.json`), đồng hồ 1 phút chuẩn bị + 2 phút nói có âm báo cho Part 2, ghi âm MediaRecorder nghe lại & nút xoá, lưu `meta.speakings`.
- [x] Báo cáo cho Claude (`reportText()`) tự đính kèm bài viết gần nhất, đề và bảng tự chấm 4 tiêu chí.

## v1.7 · Vòng lặp với Claude (~1 tuần)
- [x] Claude trả "kế hoạch tuần" dạng JSON `{week, focus[], quests[], lessons[]}` (`js/weekplan.js`, `data/sample-weekplan.json`): kiểm tra hợp lệ trước khi lưu `meta.weekPlan`, giới hạn thưởng theo `WEEKLY_REWARD`, tự đánh dấu theo hoạt động thật và hết tuần tự quay về mặc định.
- [x] Lịch sử báo cáo trong app (`meta.reports`, `schemaVersion: 4`, mang theo khi sao lưu) và biểu đồ SVG nét mảnh kiểu Notion cho Band ước tính theo tuần & từng kỹ năng (`js/chart.js` `bandChartSVG`).

## v2.0 · Đã huỷ (quyết định cố định: 100% trên điện thoại, không backend / không đám mây / không API)
- [~] ~~Máy chủ nhỏ (Vercel Functions) cho Web Push trên iPhone~~ (huỷ — không dùng backend)
- [~] ~~Đồng bộ dữ liệu nhiều máy~~ (huỷ — lưu hoàn toàn trên điện thoại)
- [~] ~~Chấm Nói/Viết bằng API Claude~~ (huỷ — không dùng API, học cùng Claude qua báo cáo/JSON)
- [x] Bộ hình nhân vật mới (xong ở v1.3.1).

## v1.15+ · Phase 7: Thế giới Phiêu lưu 2D (MapleStory × Ghost Online × Pokémon, 100% offline)
- [x] Chặng 1 (v1.15.0): Thế giới 2D cuộn ngang nhiều tầng nền (`<canvas>` thuần, `js/rpg-data.js` + `js/rpg-world.js`, 0 backend/API): Làng Khởi Nguyên + Đồng Cỏ A1–A2 + Rừng Sương B1–B2, di chuyển/nhảy/leo thang/cổng dịch chuyển, chạm quái mở chiến đấu IELTS ngay trên nền 2D, thu phục 8 loài Linh thú kiểu Pokémon vào Sổ Linh Thú & đem theo đi dạo, 3 NPC đối thoại tiếng Anh + 4 nhiệm vụ làng + cửa hàng Linh Cầu + rương kho báu trên bệ cao (`SCHEMA_VERSION = 5`, `ielts-v24`).
- [x] Chặng 2 (v1.16.0): Đại tu đồ hoạ 2D chuẩn MapleStory × Ghost Online (`js/rpg-art.js`: nhà nấm Henesys, cổng Torii bùa vàng, cây phong cam/xanh, nền cỏ uốn lượn, 3 lớp parallax, minimap, HUD MapleStory, nhân vật chibi chớp mắt áo choàng bay + vũ khí phát sáng), mở rộng đủ 5 vùng đất A1→C2 (**Thành Cổ B2**, **Đền Bóng Tối C1–C2**, **Rồng Cổ Đại Boss**), **Lò rèn vũ khí +1→+5**, **10 loài Linh thú tiến hoá 3 bậc** & **6 chương nhiệm vụ NPC** (`ielts-v25`).


## v1.17 · Phase 9: Thế giới Phiêu lưu 3D (chức năng phụ, nhánh `feat/world3d`)
- [x] Chặng 1 (v1.17.0, `ielts-v26`): cảnh 3D nhìn từ trên cao bằng three.js r187 nhúng sẵn, 3 vùng (Làng, Đồng Cỏ A1–A2, Rừng Trúc Sương B1–B2) dựng bằng code, ngày/đêm theo giờ thật, cần điều khiển trôi, chiến đấu IELTS 4 dạng, EXP chia theo kỹ năng, NPC trưởng làng (dẫn đi ôn thẻ), thương nhân, thợ rèn; menu Nhân vật/Túi/Linh thú/Cài đặt; màu và nút theo Notion. Khoảng 42 lệnh vẽ, 75 nghìn tam giác.
- [x] v1.18.0 (`ielts-v28`): thay cảnh dựng bằng code bằng mô hình KayKit CC0 (Blender đóng gói, `tools/blender/`), nhân vật chính + NPC 3D có hoạt ảnh (đi, chạy, chém theo kỹ năng, xoáy kiếm khi chí mạng, vận phép, trúng đòn, ăn mừng), chọn hình dạng trong menu Nhân vật, chia cảnh theo khối để bỏ qua phần ngoài màn hình. Tài sản 3D khoảng 5,2 MB, tải 2,4 giây trên máy tính.
- [x] v1.21.0 (`ielts-v31`): quái 3D có hoạt ảnh (KayKit Skeletons CC0 + sinh vật tự dựng trong Blender, `creatures.glb`), thêm Lính Xương và Cung Thủ Xương; 5 dân làng nói câu tiếng Anh mỗi ngày; bóng đổ thật, tăng tương phản và độ đậm màu.
- [x] v1.21.1 (`ielts-v32`): nhẹ hơn cho điện thoại: chỉ nhân vật và quái đổ bóng (nhà, cây không), bản đồ bóng 1024 px, độ phân giải tối đa 1,4, ẩn vật xa hơn 24 m, quái xa hơn 12 m tính hoạt ảnh cách khung; máy vẫn chậm (dưới ~33 khung/giây sau khi đã hạ độ phân giải) thì tự tắt bóng. Số tam giác vẽ mỗi khung trên điện thoại khoảng 160 nghìn (trước 336 nghìn).
- [x] v1.21.2 (`ielts-v33`, kho hình `ielts-assets-v2`): sửa 3 lỗi từ đợt kiểm tra. BUG-9: đổi tên kho hình để máy cũ tải lại mô hình 3D mới; 15 tệp .glb không còn nằm trong kho mã, bước cài chỉ tải tệp nào kho hình chưa có. BUG-10: chưa đủ thẻ từ mà chọn Viết/Nói trong trận thì máy ra câu Đọc/Nghe thay vì đứng bảng. BUG-11: rời Thế giới 3D thì dừng giọng đọc, tắt micro, huỷ mọi hẹn giờ của trận.
- [x] v1.22.0 (`ielts-v34`): bỏ Thế giới 2D (gỡ `js/rpg-world.js` và CSS 2D; phần đọc/ghi `meta.rpg` chuyển sang `js/rpg-store.js`, không mất dữ liệu). Máy không mở được 3D thì báo lỗi và quay về màn Trò chơi. Nhân vật 3D đổi trang phục theo 11 bậc giống tranh `img/hero` (`js/w3d/looks.js`): mẫu KayKit, tô lại áo/tay/chân/áo choàng, tóc đen, Hiệp sĩ mượn đầu Lãng khách cho giống cậu bé, cánh trang sách từ bậc Đại hiền giả, hào quang ở bậc 6, 7, 9, 10; bỏ nút chọn hình dạng. Nhãn tên đặt lại mỗi khung, làm tròn điểm ảnh nên hết rung, tự ẩn khi nằm dưới bảng HUD. Bảng Hôm nay gọn một dòng; bảng tin tối đa 2 dòng, mờ dần sau 6 giây, chuyển lên dưới bảng Hôm nay.
- [x] v1.23.0 (`ielts-v35`): làm đẹp nhân vật chính bằng code (`js/w3d/stylist.js`): tóc mới gồm mũ tóc và 31 lọn dẹt ôm da đầu (mái + chỏm gộp 1 khối, 17 lọn sau gáy và tóc mai tách riêng để bay), thon nhọn ở ngọn (mái lệch, chỏm vểnh như tranh, lọn sau gáy hất ngọn), lọn sau gáy và tóc mai bay theo tốc độ chạy; mắt anime và lông mày vẽ bằng canvas; mũi thu nhỏ; da sáng hơn; đầu nhỏ lại 10%, chân dài thêm 10% (nâng thân để chân vẫn chạm đất). Bậc đội mũ trùm chỉ đổi mặt, không thêm tóc. Khoảng 7 nghìn tam giác thêm.
- [x] v1.24.0 (`ielts-v36`): nhân vật chính dùng lại Hiệp sĩ KayKit full giáp sắt (đội mũ giáp) ở mọi bậc; giáp đổi màu và hiệu ứng theo bậc (`TIER_LOOK` trong `js/w3d/looks.js`): sắt mộc → thép → đồng thau → thép xanh → bạc viền vàng → ngọc lục bảo → lam ngọc → đen đỏ lửa → trắng vàng có cánh → phát sáng mạnh → đen vàng áo choàng sao. Độ sáng phát quang theo bậc (`shine`). Gỡ tóc và mặt dựng bằng code (`js/w3d/stylist.js`).
- [x] v1.28.0 (`ielts-v40`): làm lại cách học ngữ pháp, mẫu ở bài 1–3: thẻ trượt ít chữ, hình ghi nhớ vẽ bằng SVG (đoàn tàu câu, hai cái rổ, cây quyết định), mẹo nhớ, ví dụ tô màu theo vai trò, lỗi hay gặp chạm để lật; dạng bài mới Tìm lỗi sai và Phân loại (10 câu mỗi bài); game phân loại thần tốc kèm mỗi bài. Thêm `tests/grammar-play.mjs` (19 bước).
- [x] v1.30.0 (`ielts-v42`): **Lộ trình học liền mạch** (`js/path.js`): một con đường A2 → C1 xen kẽ chủ đề và bài ngữ pháp (80 bước); chủ đề tự vào Ôn tập theo số thẻ mới mỗi ngày, thẻ lộ trình học trước, Kho từ chỉ chạy khi hết chủ đề; Bước tiếp theo dẫn tới bài ngữ pháp; banner và màn Lộ trình học trong Kho bài, chủ đề chưa tới lượt có nút Học trước. Thêm `tests/path-play.mjs` (12 bước).
- [x] v1.31.0 (`ielts-v43`): ngữ pháp chương 4–6 (18 bài, g21–g38, B1 → C1): câu phức, ngữ pháp cho Writing Task 1/Task 2, band 7+; cùng mẫu hình ghi nhớ, 10 câu luyện, game 16 thẻ. Lộ trình học thêm bài ngữ pháp ở B2 (g21–g32) và C1 (g33–g38), tổng 98 bước. `tests/grammar-play.mjs` chạy cả 38 bài. Sửa lỗi: trang "Hôm nay" tải chậm có thể vẽ đè lên bài vừa mở; mỗi lần vẽ giờ dùng khung mới.
- [x] v1.32.0 (`ielts-v44`): Gói Đọc 30 bài A2–B2 tự soạn (`data/reading/`, `js/reading.js`), thêm dạng trả lời ngắn và nối đoạn (A–E), mẹo làm bài, lời giải tiếng Việt; hiện sẵn ở Luyện tập › Đọc, Bước tiếp theo gợi ý bài chưa làm. Sửa lỗi cũ từ v1.11: bài đọc/nghe có từ đã học bị lỗi `reEsc is not defined` nên không mở được. `tests/reading-play.mjs` 10 bước.
- [x] v1.33.0 (`ielts-v45`): Viết từng bước (`js/write-build.js`, `data/writing/build.json`): 6 đề Task 1 + 8 đề Task 2 theo 4 dạng, mỗi đoạn có ý gợi ý, khung câu, cụm từ chạm để chèn, đoạn mẫu khoá tới khi tự viết đủ, nháp giữ khi tải lại; nộp đủ 150/250 từ mới cộng EXP. `tests/write-build-play.mjs` 12 bước.
- [x] v1.34.0 (`ielts-v46`): Gói Nghe 30 bài A2–B2 tự soạn (`data/listening/`): hội thoại đọc 2 giọng (`speakDialog`), điền phiếu, chép chính tả từng câu; hiện sẵn ở Luyện tập › Nghe, Bước tiếp theo gợi ý bài chưa làm. `tests/listening-play.mjs` 11 bước.
- [x] v1.35.0 (`ielts-v47`): Gói Nói 12 chủ đề Part 1/2/3 tự soạn (`data/speaking/pack.json`): cụm từ song ngữ chạm để nghe, hội thoại mẫu song ngữ nghe 2 giọng, mở sau khi nói; ✓ chủ đề khi nói đủ thời gian (meta `spkpack`). `tests/speaking-play.mjs` 11 bước.
- [x] v1.38.0 (`ielts-v50`): Thế giới 3D 10 map.
- [x] v1.43.0 (`ielts-v59`): Thế giới 3D — gỡ xây khối; thêm Bản đồ thế giới (dịch chuyển); thêm câu đố Ô chữ & Câu cá chữ; làm đẹp Cửa hàng và Lò rèn (quầy mái sọc, lò rèn 3D).
- [x] v1.42.2 (`ielts-v58`): sửa audio bài nghe không tắt trong game; giọng đọc rõ hơn và phân biệt người nói (toàn app).
- [x] v1.42.1 (`ielts-v57`): ghi chú rõ gói hình game để chơi offline (Cài đặt).
- [x] v1.42.0 (`ielts-v56`): tinh chỉnh tablet — danh sách 2 cột (trừ danh sách có thứ tự).
- [x] v1.41.0 (`ielts-v55`): giao diện tablet nằm ngang — thanh điều hướng dọc bên trái, nội dung rộng canh giữa (`styles.css`, chỉ CSS).
- [x] v1.40.0 (`ielts-v54`): tác giả Lê Bá Đăng Hoàng · DHsystem, bản quyền, giấy phép và ghi công trong app và game (`js/about.js`, `LICENSE`, `CREDITS.md`).
- [x] v1.39.2 (`ielts-v53`): rà soát trước khi triển khai, ẩn vùng xa, nút Thôi khi chế đồ.
- [x] v1.39.1 (`ielts-v52`): nhân vật 3D trong túi đồ, thấy trang bị đang mặc.
- [x] v1.39.0 (`ielts-v51`): đại thế giới liền mạch, hiệu ứng môi trường, khai thác và xây khối, câu đố đồ chơi, túi đồ dạng lưới (SPEC 4.24).
  - 10 map ứng với 10 bậc, 10 nền văn hoá, 10 boss (`js/w3d/realms.js`); map 5–10 đi qua Cổng Thời Không, khoá theo bậc.
  - Rồng vẽ lại kiểu low-poly góc cạnh; thêm thú bốn chân, rắn ba đầu, chim lửa, người đá (`js/w3d/beasts.js`, bỏ `dragon.js`).
  - 18 quái thường mới cho 6 vùng xa; quy tắc boss (20%/đòn, nổi giận, thưởng ngày) áp cho cả 10 boss.
  - Cận chiến, tầm xa, phép thuật đánh khác nhau (khoảng cách, sát thương, né, hồi máu).
  - NPC nhiệm vụ mỗi map với dấu ! / ? xám / ? vàng; Trưởng làng có dấu theo chương.
  - Test mới `tests/maps10-play.mjs` (24 bước); `tests/chang2-play.mjs` đổi sang boss Xà Vương.
- [x] v1.37.0 (`ielts-v49`): Thế giới 3D Chặng 2.
  - Bản đồ tới z −117 với Thành Cổ (tường, cổng, tháp, hoàng hôn) và Đền Bóng Tối (cổng đá, hàng cột, lư lửa tím, đấu trường); Hang Đá Cổ dời sang z −200.
  - Quái Hiệp Sĩ Bóng Tối, Vệ Binh Thành Cổ, Pháp Sư Lửa Tím.
  - Boss Rồng Cổ Đại tự dựng bằng code (`js/w3d/dragon.js`): mỗi đòn tối đa 20% máu, nổi giận dưới 50% máu, phun lửa, thưởng ngày.
  - Linh thú đánh phụ sau 3 câu đúng liên tiếp.
  - Cốt truyện 9 chương do Trưởng làng giao (`js/w3d/story.js`, `meta.rpg.story`).
  - 4 nút kỹ năng cách đều nhau.
  - Ô nhập 16px trên điện thoại (ENH-3).
  - Bỏ tên mượn từ game khác.
  - Test mới `tests/chang2-play.mjs` (17 bước).
- [x] v1.36.0 (`ielts-v48`): sửa đợt vp-audit 2026-12-09. BUG-4: Lật cặp không hạ bậc thẻ, `markWeak` tối đa 1 lần/ngày và bỏ qua thẻ chưa học, `markRight` + ôn tốt giảm `weak`. BUG-6: `sw.js` đếm thẻ như `queueInfo`, mở DB không số phiên bản. ENH-10: `packTestBank` đưa Gói Đọc/Nghe vào mọi bài kiểm tra và Thế giới 3D (A2→cấp 2, B1→3, B2→4–5, bỏ bài luyện trong 7 ngày), thử thách bậc 8–10 dùng đề Task 2 của gói Viết. ENH-11: nhiệm vụ Nghe/Đọc/Nói mở thẳng bài kế tiếp. README, CHANGELOG, TRACKER, HANDOFF cập nhật.
- [x] v1.29.0 (`ielts-v41`): soạn lại bài 4–20 theo mẫu v1.28: hình ghi nhớ, mẹo nhớ, hình cho từng thẻ lý thuyết, thêm câu Tìm lỗi sai và Phân loại (10 câu mỗi bài), game 16 thẻ mỗi bài; trục thời gian cho các bài về thì. `tests/grammar-play.mjs` chạy cả 20 bài (103 bước).
- [x] v1.27.0 (`ielts-v39`): khoá **Ngữ pháp nền tảng** trong Kho bài: 20 bài tự soạn, 3 chương, A1 → B1, mỗi bài có lý thuyết, ví dụ, lỗi hay gặp, mẹo IELTS và 8 câu luyện (160 câu). Qua bài khi đúng 6/8, mở bài sau, thêm câu điền từ vào Ôn tập. EXP chỉ cộng khi trả lời đúng, mỗi bài một lần mỗi ngày. Dữ liệu `meta.gcourse` (khoá mới, không cần migration).
- [x] v1.26.0 (`ielts-v38`): phiêu lưu trong Thế giới 3D. Hòm báu phải giải câu đố mới mở (Xếp chữ, Nhớ rune, Lật cặp, Xoay khoá); bẫy chông, phi tiêu lao tới (nút NÉ!), chó rượt ngoài rừng (giải đố để thoát). Nhặt gỗ và dây để ghép Cầu ván vượt suối vào Vườn bí mật và làm Đuốc vào Hang Đá Cổ. Thêm chế độ Thư giãn (chỉ câu hỏi từ vựng nhanh, câu đố không có chữ). Phần thưởng chỉ là đá và đồ, không cộng EXP hay vàng. Dữ liệu ở `meta.rpg.adv`, có giá trị mặc định nên không cần migration. Thêm `tests/play3d.mjs` (playtest headless, 20 bước).
- [x] v1.25.0 (`ielts-v37`): hiệu ứng đòn đánh và tuyệt kỹ (`js/w3d/fx.js`: bể hạt sáng, vệt chém, vòng sóng, cột sáng, tia sét, cầu phép bay), màu theo độ hiếm vũ khí; thanh tuyệt kỹ 3 ◆ trong trận, 4 tuyệt kỹ theo kỹ năng (×1,8, giữ trần 40% máu quái); hiệu ứng khi quái ngã và khi ném Linh Cầu; 8 món mới (6 đồ xương KayKit + 2 bùa), bùa đeo bay quanh người, đồ Sử thi/+7 toả hạt sáng.
- [ ] Kiểm tra trên điện thoại thật (Android tầm trung, iPhone).
- [x] v1.20.0 (`ielts-v30`): đánh quái bằng câu hỏi Đọc, Nghe, Viết, Nói (bài đọc/nghe trong `data/tests.json` theo độ khó vùng, gõ đáp án cho dạng điền từ); thắng cộng 1–4 EXP + chỉ số đúng kỹ năng, thua mất máu và 1–3 EXP kỹ năng đó (`loseExp` trong app.js).
- [x] v1.19.0 (`ielts-v29`): hệ thống trang bị 3 ô, 16 món, 5 độ hiếm, cường hoá +10 gắn câu hỏi ôn từ, phân giải; quái có cấp, Tinh anh, Boss rơi đồ chắc chắn; vũ khí hiện trên tay nhân vật (`assets/w3d/weapons.glb`, 270 KB); Thợ rèn mở cường hoá, Thương nhân bán Đá cường hoá.
- [ ] Kiểm tra trên điện thoại thật (Android tầm trung, iPhone): FPS, nhiệt, pin. Hiện khoảng 80–90 lệnh vẽ, 135 nghìn tam giác: nếu chậm thì gộp lưới nhân vật và bớt cây.
- [ ] Quái vật vẫn là hình 2D: cân nhắc mô hình quái 3D CC0 (KayKit Skeletons) sau.
- [ ] Thử hết NPC, menu, chế độ Nói, vùng rừng, ban đêm.
- [x] Chặng 2 (v1.37.0): Thành Cổ B2–C1, Đền Bóng Tối C1–C2, boss Rồng Cổ Đại; Linh thú đánh phụ; cốt truyện 9 chương.
- [x] 10 map (v1.38.0): mỗi bậc một map, nền văn hoá và boss riêng; cách đánh theo vũ khí; dấu nhiệm vụ ! ?.
- [x] Đại thế giới và sandbox (v1.39.0): đi bộ từ làng tới Thiên Cung; nắng, cỏ rạp, dấu chân, quái giật mình; chặt cây, đập đá, xây khối, ném đá; Đẩy đá chữ, Rút gỗ, Lắp ghép câu; túi đồ lưới, 5 vật phẩm, chế tạo.
- [ ] Thử đại thế giới trên điện thoại thật (khung hình khi đứng giữa hai vùng, ánh sáng điểm của Đá phát sáng).
- [ ] Thêm nội dung riêng cho từng vùng xa (hòm đố, cốt truyện vùng), kiểm tra tốc độ khi dựng vùng xa trên điện thoại thật.
## v2.2 · 🧩 Matching từ gốc (Phase 28A)
- Nguồn: `docs/brainstorm/session-2026-12-15-matching-info-ladder.md`.
- **28A (v2.2.0)**: tra từ chạm-là-hiện (`js/tap-lookup.js`) + game Thám tử Matching Information nấc 1–3 (18 màn tự soạn) trong mục Đọc.
- 28B/28C: gộp vào Phase 29E / 29H (xem mục v2.3 → v3.0).
- ✅ 28A xong ở v2.2.0 (`ielts-v160`).

## Phase 29 · Lộ trình Reading theo từng dạng câu hỏi (cần brainstorm)
- Thứ tự người học chọn: Gap Filling → Matching Headings → Matching Features → True/False/Not Given → Matching Information → Multiple Choice (One Answer) → các dạng còn lại. Mỗi dạng một lộ trình game từ gốc, dùng chung lõi `js/match-core.js` và tra từ chạm-là-hiện; cuối cùng là đề tổng hợp nhiều dạng.

## v2.3 → v3.0 · 📖 Đọc từ gốc: lộ trình Reading theo dạng (Phase 29A–29H)
- Nguồn: `docs/brainstorm/session-2026-12-15-reading-path.md`. Thứ tự người học chốt: Gap Filling → Matching Headings → Matching Features → True/False/Not Given → Matching Information → Multiple Choice (1 đáp án) → các dạng còn lại → Đề tổng hợp.
- Mỗi chặng 3 nấc × 6 màn tự soạn + 🎓 Thi chặng đúng format IELTS (≥ 60% là "Đã có kỹ năng").
- **29A (v2.3.0)**: trang 📖 Đọc từ gốc + Chặng 1 Gap Filling. **29B–29G**: mỗi phase một chặng. **29H (v3.0.0)**: đề tổng hợp hẹn giờ 20 phút.
- Phase 28B/28C cũ gộp vào 29E (Matching Information nấc 4–5) và 29H.
- ✅ 29A xong ở v2.3.0 (`ielts-v161`): bản đồ 8 chặng, 18 màn Gap Filling + thi chặng, thẻ 🧩 chuyển vào chặng 5.
- ✅ 29B xong ở v2.4.0 (`ielts-v162`): bộ máy bước chung cho mọi dạng (chọn từ danh sách dùng chung, loại trừ, chọn nhiều, thi chặng nhiều dạng) + 18 màn Matching Headings + thi chặng 5 đoạn 7 tiêu đề; `tests/read-path-stages.mjs`.
- ✅ 29C xong ở v2.5.0 (`ielts-v163`): 18 màn Matching Features (động từ tường thuật → 3 người + câu bằng chứng → 4 người/tổ chức kiểu IELTS) + thi chặng 5 người 7 câu.
- ✅ 29D xong ở v2.6.0 (`ielts-v164`): 18 màn TFNG (True/False với bẫy trái nghĩa, số liệu, all↔some → thêm Not Given có lời nhắc “im lặng không phải nói ngược” → kiểu IELTS 2 đoạn 5 câu) + thi chặng 5 câu TFNG + 2 câu Yes/No/Not Given.
- ✅ 29E xong ở v2.7.0 (`ielts-v165`): Matching từ gốc đủ 5 nấc (nấc 4 Bốn căn phòng, nấc 5 Vụ án mini IELTS có bẫy nhắc lướt và đoạn không dùng) + thi chặng 6 đoạn 7 câu; trang chặng 5 trong Đọc từ gốc.
- ✅ 29F xong ở v2.8.0 (`ielts-v166`): 18 màn Multiple Choice (gạch 2 lựa chọn sai rồi chọn → bẫy chép chữ có lời giải thích → kiểu IELTS A–D có câu ý chính) + thi chặng 5 câu.
- ✅ 29G xong ở v2.9.0 (`ielts-v167`): 18 màn: Chọn TWO (chọn đủ 2 đáp án rồi chạm câu) → Ghép đuôi câu (danh sách đuôi dùng chung, có đuôi thừa, bẫy ngữ pháp) → Trả lời ngắn (chạm câu rồi gõ ≤ 3 từ). Thi chặng 3 phần, 8 điểm.
- ✅ 29H xong ở v3.0.0 (`ielts-v168`): 3 đề tổng hợp tự soạn (13 câu, 20 phút, 4 dạng mỗi đề), bảng “Dạng bạn hay sai” cộng dồn, bấm để quay về chặng. Hoàn tất Phase 29: 8 chặng Reading.
- ✅ Phase 29 xong (8 chặng Đọc từ gốc), đã lên main 2026-12-15 (`46044c1`).

## v3.1 → v3.7 · 🎧 Nghe từ gốc: lộ trình Listening theo dạng (Phase 30A–30G)
- Người học yêu cầu 2026-12-15: sau 8 chặng Reading, làm tiếp các dạng bài Listening. Dùng chung lõi chấm `js/rp-core.js` (bước choose · eliminate · pickAll · tapSentence · typeIn, thi chặng nhiều phần) và cách thưởng của Đọc từ gốc; tiến độ riêng `meta.listenPath`.
- Âm thanh: giọng đọc của app (`speakDialog` trong `js/speech.js`, mỗi người nói 1 giọng nam/nữ), không dùng file nghe có bản quyền. Dòng thoại có thể có `say` (cách đọc) khác `text` (chữ hiện), để đọc số điện thoại, đánh vần tên đúng như đề thật.
- Mỗi chặng 3 nấc × 4 màn tự soạn (hội thoại / độc thoại ngắn 50–110 từ, 3 câu mỗi màn) + 🎓 thi chặng (nghe tối đa 2 lần). Nấc 1 **nghe có lời** (lời bài hiện sẵn để làm quen), nấc 2 **lời ẩn**, trả lời xong mở lời và chạm câu chứa đáp án, nấc 3 **như đề thật** (lời chỉ hiện sau khi làm). Gợi ý = nghe lại đúng câu chứa đáp án (mất ★3).
- Thứ tự chặng: 1 Số & đánh vần → 2 Form Completion → 3 Multiple Choice (bẫy đổi ý) → 4 Matching → 5 Map / Plan Labelling (sơ đồ vẽ bằng SVG) → 6 Note & Sentence Completion + Short answer → 7 Thi thử (4 phần, mỗi phần chỉ nghe 1 lần).
- **30A (v3.1.0)**: trang 🎧 Nghe từ gốc + bộ máy nghe + Chặng 1. **30B–30F**: mỗi phase một chặng. **30G (v3.7.0)**: 3 đề thi thử.
- ✅ 30A xong ở v3.1.0 (`ielts-v169`): lộ trình 🎧 Nghe từ gốc (7 chặng, chỉ chặng 1 mở), máy đọc hội thoại 2 giọng, 3 chế độ lời bài (hiện / hiện sau khi trả lời / ẩn như đề thật), Chặng 1 Numbers & Spelling 12 màn + thi chặng (nghe tối đa 2 lần).
- ✅ v3.1.1 (`ielts-v170`): sửa tràn bố cục trên điện thoại (lưới màn `.ml-rounds` dùng `minmax(0,1fr)`, tên màn tối đa 2 dòng; nút Hướng dẫn/Cài đặt chỉ còn biểu tượng khi ≤480px).
- [x] 30B (v3.3.0): Chặng 2 Form Completion.
- [x] 30C (v3.4.0): Chặng 3 Multiple Choice.
- [x] 30D (v3.4.0): Chặng 4 Matching.
- [x] 30E (v3.4.0): Chặng 5 Map / Plan Labelling.
- [x] 30F (v3.4.0): Chặng 6 Note & Sentence Completion.
- [x] 30G (v3.4.0): Chặng 7 Thi thử Listening.

## v3.6 → v3.8 · 🌌 Phong cách Starglade cho 3 thế giới game (Phase 31)
- Brainstorm: `docs/brainstorm/session-2026-12-16-starglade-worlds.md`. Người học là đồng tác giả Starglade, cho phép dùng tài nguyên. Ngân sách ≤ 8 MB mỗi thế giới, tải lười.
- ✅ 31A (v3.6.0): bộ chuyển đổi `tools/starglade/` (arbor → glb; Pilot → glb có xương qua Chrome không giao diện), `js/sg/kit.js`, `js/sg/quality.js`, `js/sg/pilots.js`; Thảo Nguyên: cây cỏ, đá Starglade, 🧭 Lữ khách mở khoá bằng vàng, dân làng chibi.
- ✅ 31B phần 1 (v3.7.0): Lữ khách thay Hiệp sĩ (giữ cánh, hào quang; vũ khí riêng của Lữ khách, độ hiếm hiện bằng ánh sáng), cây Starglade theo 4 vùng đầu.
- [ ] 31B phần 2: map 5–10 (đá, pha lê Prism/Shard cho Vịnh Băng, Thiên Cung), NPC và dân làng chibi (cần xuất thêm Lữ khách, giữ ≤ 8 MB).
- ✅ 31C phần 1 (v3.8.0): Thủ Thành dùng Lõi, Pylon, Relay Starglade (court.glb 2,2 MB) và Lữ khách canh tháp.
- ✅ 32A (v3.10.0): `js/sg/vfx.js`, Thủ Thành có rừng + đèn + công trình Starglade, hiệu ứng tháp, kỹ năng quái và boss.
- ✅ 32B (v3.11.0): Thế giới 3D làng Starglade, đèn đường, NPC Lữ khách, hiệu ứng chiêu nhân vật, quái, boss.
- ✅ 32D (v3.13.0): Thủ Thành quái là Quân đoàn Starglade (js/sg/legion.js).
- ✅ 33A (v3.14.0): Thế giới 3D cao nguyên sinh tự động, sông suối, bậc thang, đỉnh núi, thời tiết.
- ✅ 33B (v3.15.0): Thảo Nguyên mở rộng phía Bắc (cầu thang qua vách, cao nguyên, sông, đỉnh), thời tiết.
- ✅ 34 (v3.16.0): Linh Thú 3D đúng 20 loài (+ 30 loài hoang), màn tải 3 trò chơi.
- ✅ 35 (v3.17.0): Chơi giải trí Thế giới 3D dùng chiêu Q W E R của Lữ khách Starglade (⚡ Năng lượng từ câu đúng, hồi chiêu, tuyệt kỹ R).
- ✅ 36 (v3.18.0): Icon chiêu thật của Starglade cho 8 Lữ khách, Lữ khách mở khoá theo cấp bậc IELTS (Thế giới 3D + Thảo Nguyên).
- ✅ 37 (v3.19.0): Chơi giải trí: mỗi câu đúng tự tung một chiêu ngẫu nhiên của Lữ khách, không cần bấm nút chiêu.
- ✅ 40 (v3.22.0): Cách nói hàng ngày: 216 cách nói theo bậc văn phong lóng → trang trọng, liên kết cảnh phim/YouTube, lưu nhiều vào Sổ tay, luyện đổi văn phong, tự xen vào ôn mỗi ngày.
- Gợi ý tiếp: thêm chủ đề cách nói (du lịch, công nghệ, thời tiết, phàn nàn, khen ngợi), nhập thêm từ bộ do người học tự soạn.
- ✅ 39 (v3.21.0): Tự thêm từ vựng/collocation (nghĩa, từ loại, IPA, ví dụ, thông tin kèm theo) và Sổ tay từ vựng có thư mục, chuyển thư mục, 🎯 ưu tiên ôn.
- ✅ 38 (v3.20.0): Chơi giải trí đánh trên bản đồ: đòn đánh thường và chiêu Q W E theo chỉ số, hiệu ứng Starglade; câu hỏi khung nhỏ phía trên.
- [ ] 33C: bãi cỏ đụng độ trên cao nguyên Thảo Nguyên, minimap cho vùng mới.
- ✅ 32C (v3.12.0): Thảo Nguyên công trình Starglade, đèn, hiệu ứng chiêu Linh Thú theo hệ, động tác Attack/Hit.
- [ ] 31C phần 2: lính Legion (LGR1) thay quái xương, hoạt ảnh vỡ tháp 234 khung khi thua.
- ✅ 31D phần 1 (v3.9.0): 3 linh thú Starglade (Fox, Shell, Crown) cho Linh Thú đồng hành theo hệ và 3 Linh Thú dạo quảng trường.
- [ ] 31D phần 2: linh thú trong trận Solo, Bãi Cỏ hoang dã (cần thêm dáng: Starglade chỉ có 3 linh thú).
- [ ] Nén meshopt cho `assets/sg/*.glb` (cần thêm bộ giải mã meshopt vào `vendor/`).

## v3.30 · 🎄 Trang trí Noel (Phase 45)

- [x] `js/xmas.js`: mùa 01/12 → 05/01, tuyết canvas, lời chúc, chế độ yên tĩnh (`xmas-quiet`) khi rời trang Hôm nay / `zen` / lớp phủ.
- [x] CSS dải đèn + mũ Noel + banner; công tắc trong Cài đặt (`meta.settings.xmas`).
- [x] `tests/xmas.mjs`; `ielts-v205`. Chưa đẩy `main`.
- [ ] Tuỳ chọn: banner mừng năm mới 01/01; tổng quát hoá thành `season.js` (Tết, Trung thu).

## Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Mất dữ liệu khi xoá trình duyệt | Nhắc sao lưu mỗi tuần; `navigator.storage.persist()` |
| Học thuộc đáp án ải Band | Mở rộng bộ đề (v1.5), xáo trộn, câu từ bài của người học |
| Ước tính Band lệch thực tế | Ghi rõ "ước tính"; đối chiếu với đề thi thử thật mỗi 2 tháng |
| Thưởng quá nhiều làm mất giá trị | Gom hằng số cân bằng (v1.4) và chỉnh theo dữ liệu báo cáo |
