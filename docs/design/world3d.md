# Thiết kế lại thế giới game: 3D nhìn từ trên cao, điện thoại dọc

Ngày: 2026-12-08. Trạng thái: **bản đề xuất, chờ duyệt** (chưa tải thư viện hay mô hình nào).
Bản phác HUD: `.viepilot/ui-direction/2026-12-08-world3d/index.html`. Mở ở khung 390×844 và bấm "Bật/tắt: đánh quái" để xem bảng câu hỏi.

Tài liệu này thay hướng "Canvas 2D side-scroller" trong `docs/brainstorm/session-2026-12-08.md` (Phase 8A) bằng thế giới 3D nhìn nghiêng từ trên cao, giống phong cách ảnh tham khảo người học gửi. Đây là game nguyên bản cùng thể loại, không sao chép tên, nhân vật hay hình của game nào.

## 0. Phạm vi: game là chức năng phụ

Quyết định của người học (2026-12-08): thế giới game chỉ là **một chức năng phụ**. Ứng dụng chính giữ nguyên giao diện Notion sáng như bản cũ.

- **Không đổi gì ở ứng dụng chính:** năm tab Hôm nay, Ôn tập, Trò chơi, Luyện tập, Kho bài, cùng phong cách, màu sắc và bố cục.
- **Thế giới 3D chỉ mở từ banner trong tab Trò chơi** (`#openRpg`, như hiện tại). Nó chiếm toàn màn hình như một màn phủ.
- **Nút "Về app" luôn hiện ở góc trên** để quay lại đúng tab Trò chơi.
- **Màu tối (kính mờ) chỉ dùng bên trong màn game.** CSS của game gói gọn trong một lớp gốc `.w3d`, không đè lên `style.css` của app.
- **Thanh menu dưới của game chỉ chứa việc trong game** (Nhân vật, Túi, Linh thú, Bản đồ). Việc học chính vẫn làm ở các tab Notion.
- **Three.js và mô hình chỉ tải khi người học bấm vào game** (import động). App chính không nặng thêm khi mở.

## 1. Điều giữ lại

- Dữ liệu game `js/rpg-data.js`: quái, rèn, nhiệm vụ, vùng A1→C2, cửa hàng, giới hạn trận mỗi ngày.
- Host API app.js đưa cho thế giới: `getCards`, `getWallet`, `getRank`, `rewardBattle`, `onWrongCard`, `spendGold`, `celebrate`. Thế giới mới chỉ thay phần hiển thị và điều khiển.
- Ảnh nhân vật `img/hero/hero-01..10.webp` (480×480) theo bậc, dùng làm sprite đứng trong thế giới 3D.
- Luật dự án: EXP, chỉ số, vàng chỉ cộng khi làm xong câu hỏi; dữ liệu IndexedDB không đổi cấu trúc nên không cần migration.

## 2. Công nghệ

| Mục | Chọn | Lý do |
|---|---|---|
| Engine | three.js r187 (MIT), WebGL2 | Engine 3D nhỏ nhất: khoảng 195 KB gzip cho `three.core.min.js` + `three.module.min.js`. PlayCanvas khoảng 750 KB, Babylon khoảng 1,9 MB. |
| Nạp không build | import map nội tuyến trong `index.html`, chép thư viện vào `vendor/three/` | Giữ đúng ràng buộc "không build". Service worker precache toàn bộ để chạy offline. |
| Mô hình | GLTFLoader (khoảng 120 KB thô), không Draco, không KTX2 | Cảnh low-poly không cần nén Draco; bộ giải mã nặng hơn phần tiết kiệm được. |
| Nhân vật | Mặt phẳng billboard dùng ảnh webp, `alphaTest` 0,5, bóng tròn dưới chân | Giữ đúng nhân vật người học đã có; kiểu "sprite trên thế giới 3D" như HD-2D. Nhún, co giãn khi đi và đánh, lật trái phải bằng `scale.x`. |
| Vật liệu | `MeshLambertMaterial` hoặc `MeshToonMaterial`, màu đỉnh, một atlas bảng màu | Rẻ hơn PBR nhiều trên GPU điện thoại. |
| Ánh sáng | 1 Hemisphere + 1 Directional, không shadow map | Bóng giả bằng đĩa mờ, AO nướng vào màu đỉnh. |
| Cần điều khiển | Tự viết bằng Pointer Events (khoảng 80 dòng) | Cảm giác điều khiển là phần quan trọng nhất, nên tự kiểm soát hoàn toàn thay vì dùng nipplejs. |

## 3. Camera

- Phối cảnh FOV 35°, nghiêng 50°, khoảng cách cố định; trên điện thoại dọc nhân vật đặt ở khoảng 60% chiều cao màn hình để nhìn được phía trước nhiều hơn.
- Bám theo bằng `1 - exp(-8·dt)`, có vùng chết 0,6 m, nhìn trước 1,2 m theo hướng đi, kẹp **khung nhìn** trong biên bản đồ (không kẹp tâm).
- Rung màn hình cộng sau cùng (`trauma²`), có công tắc tắt rung trong Cài đặt.
- Khi đổi vùng hoặc hồi sinh thì cắt cảnh và đặt lại trạng thái làm mượt.

## 4. Điều khiển dọc một tay hai ngón

- **Nửa trái màn hình**: chạm ở đâu thì cần điều khiển hiện ở đó. Vòng 116 px, núm 50 px, bán kính kéo 56 px, vùng chết 15%. Kéo nhẹ là đi, kéo hết là chạy.
- **Góc phải dưới**: nút ĐÁNH 86 px và vòng cung 4 kỹ năng 54 px. Mỗi kỹ năng là một **dạng câu hỏi**: Từ vựng, Nghe, Cụm từ, Phát âm.
- **Chạm vào quái hoặc NPC** để tự đi tới và tương tác.
- Theo dõi `pointerId` để vừa giữ cần vừa bấm nút. `touch-action:none`, chặn menu nhấn giữ và pinch-zoom.
- Mọi lần bấm được nhớ 150 ms nên bấm hơi sớm vẫn tính.
- Tất cả HUD tính theo `env(safe-area-inset-*)` và `100dvh`.

## 5. HUD (xem bản phác)

| Vị trí | Thành phần |
|---|---|
| Trên trái | Ảnh đại diện (webp bậc hiện tại), huy hiệu Bậc, Band, thanh HP và EXP |
| Trên phải | Vàng, kim cương, đá triệu hồi; bản đồ nhỏ tròn và tên vùng kèm cấp CEFR |
| Cột trái | Ngày (điểm danh), Rương, Thăng bậc, Linh thú; có chấm đỏ khi có việc |
| Giữa trái | Bảng nhiệm vụ thu gọn được: thẻ đến hạn, việc trong ngày |
| Trên vòng kỹ năng | Dòng nhật ký học thay cho kênh chat |
| Dưới cùng | Nhân vật, Túi, Linh thú, Bản đồ, Cài đặt game; vạch EXP mảnh dưới đáy |
| Góc trên trái, trên ảnh đại diện | Nút "← Về app" |

Kính mờ tối (`rgba(16,20,32,.62)` + blur 8 px) để chữ nổi trên nền 3D sáng. Chỉ màn game dùng màu tối; app chính giữ giao diện Notion sáng (mục 0).
HUD cập nhật theo sự kiện (`hp`, `wallet`, `quest`), không đọc lại mỗi khung hình. Các màn phủ (Túi, Nhân vật, trận đánh) quản lý bằng ngăn xếp màn hình.

## 6. Vòng học trong game

1. **Quái mang thẻ.** Mỗi quái sinh ra giữ 3–5 thẻ SRS: ưu tiên thẻ đến hạn, rồi thẻ mới trong 40 từ/ngày. Cấp quái theo CEFR của vùng.
2. **Đánh là trả lời.** Chạm vào quái thì bảng câu hỏi trượt lên nửa dưới màn hình, nhân vật vẫn thấy ở nửa trên.
   - Đúng: chém và cộng combo. Combo nhân sát thương ×1,0 / 1,2 / 1,5.
   - Sai: quái phản đòn và gọi `onWrongCard`, đưa thẻ về hàng ôn lại.
   - Kết quả ghi vào SRS như phiên ôn bình thường.
3. **Kỹ năng là dạng câu hỏi**, mỗi dạng có hồi chiêu riêng để người học phải đổi dạng luyện:
   - Từ vựng: chọn nghĩa.
   - Nghe: TTS đọc, chọn từ.
   - Cụm từ: điền collocation.
   - Phát âm: nhận dạng giọng nói, nếu thiết bị hỗ trợ.
4. **NPC giao nhiệm vụ ngày**, gắn với việc học có thật: ôn hết thẻ đến hạn, học 40 từ mới, làm 1 bài Nghe. Thưởng chỉ trả khi việc học hoàn thành.
5. **Trùm vùng** là bài kiểm tra tổng hợp của cấp CEFR đó. Thắng thì mở vùng sau.
6. **Giới hạn**: giữ `RPG_DAILY_FULL_BATTLES`. Hết lượt vẫn đi dạo, nói chuyện NPC, ôn bài được, nhưng không nhận vàng.

## 6b. Chơi game lên EXP và chỉ số học

Game vừa để giải trí vừa để học: mỗi lần trả lời đúng trong game được tính như học thật, và cộng vào đúng kỹ năng đã luyện qua hàm `award(skill, n)` sẵn có. Hàm này đã cộng EXP, tăng chỉ số theo `STAT_COST` của bậc, và báo "ĐỦ CHỈ SỐ" khi lên 100.

Hiện game 2D đẩy mọi thứ vào Từ vựng (`sk || 'voc'`). Bản mới chia theo dạng câu hỏi:

| Việc trong game | Dạng câu hỏi | Chỉ số được cộng |
|---|---|---|
| Kỹ năng Từ vựng khi đánh quái | Chọn nghĩa, chọn từ theo nghĩa | 📚 Từ vựng (`voc`) |
| Kỹ năng Cụm từ | Điền collocation | 📚 Từ vựng, hoặc 📐 Ngữ pháp với thẻ ngữ pháp |
| Kỹ năng Nghe | TTS đọc câu, chọn từ hoặc chép chính tả | 🎧 Nghe (`lis`) |
| Kỹ năng Phát âm | Đọc to, nhận dạng giọng nói | 🗣️ Phát âm (`pro`) |
| Nhiệm vụ NPC "Thư cổ" | Đọc đoạn ngắn, trả lời câu hỏi | 📖 Đọc (`rea`) |
| Hội thoại NPC | Trả lời câu hỏi Speaking bằng giọng nói, đủ `SPEAK_MIN_WORDS` | 💬 Nói (`spe`) |
| Bảng tin làng | Viết 2–3 câu theo đề, tự chấm theo rubric | ✍️ Viết (`wri`) |
| Trùm vùng | Bài tổng hợp nhiều dạng | Chia đều cho các kỹ năng trong bài |

Luật giữ nguyên:
- Chỉ cộng khi trả lời xong. Đi dạo, mở rương, nói chuyện bình thường không cộng EXP.
- Quy tắc giảm thưởng sau `GAME_FULL_PER_DAY` trận vẫn áp dụng.
- Khi đang có bài thi lên bậc chờ làm (`PENDING_TEST`), game vẫn chơi được nhưng không cộng.
- Thẻ trả lời trong game cập nhật SRS như ôn ở tab Ôn tập, nên chơi game cũng là ôn bài.

## 6c. Đồ hoạ đẹp, sống động (không khô cứng)

Phong cách: **nhân vật pixel 2D trên thế giới 3D** (kiểu HD-2D). Thế giới có chiều sâu, ánh sáng, bóng; nhân vật và quái giữ nét pixel sắc như ảnh bậc hiện có.

**Nhân vật và quái là sprite pixel**
- **Nhân vật:** dùng ảnh `hero-XX.webp` theo bậc. Lớp hoạt ảnh vẽ thêm bằng code:
  - Nhún bước, nghiêng người theo hướng đi.
  - Co giãn khi bắt đầu chạy hay dừng.
  - Bụi dưới chân, vệt sáng khi chạy nhanh.
  - Thở nhẹ khi đứng yên.
- **Quái:** vẽ bằng `drawMobArt` có sẵn (đã có hoạt ảnh theo `t` và 3 cấp tiến hoá) lên `CanvasTexture`. Cùng phong cách với nhân vật, không cần tải bộ quái 3D.
- **NPC:** vẽ bằng `drawNpc` theo cách tương tự.

**Thế giới chuyển động**
- Cỏ, lá liễu, trúc đung đưa theo gió (dịch đỉnh trong shader, một draw call cho cả bụi cây).
- Cánh hoa anh đào rơi, đom đóm buổi tối, bụi sáng quanh cổng vùng: hạt `Points`, mỗi loại một draw call.
- Đèn lồng phát sáng (sprite cộng sáng), mặt nước gợn bằng UV trượt.
- Mây trôi in bóng lên mặt đất.

**Ánh sáng theo giờ thật**
- Sáng màu vàng nhạt, trưa sáng trong, chiều cam, tối xanh tím với đèn lồng bật.
- Chỉ đổi màu đèn và sương mù, gần như không tốn hiệu năng.
- Tone mapping ACES, màu sRGB, sương mù theo màu vùng, viền tối nhẹ bằng CSS.

**Đánh quái có cảm giác**
- Vệt chém hình vòng cung, quái chớp trắng.
- Dừng hình 0,06 s khi trúng đòn, số sát thương bật lên rồi rơi.
- Combo cao thì camera rung nhẹ và zoom gần.
- Trả lời sai thì màn hình viền đỏ, nhân vật lùi lại.
- Lên cấp hay đủ chỉ số thì có cột sáng, chữ chạy quanh nhân vật, mở bảng ăn mừng `celebrate` có sẵn.

**Giao diện mượt**
- Mọi bảng trượt hoặc nảy bằng easing, nút có hiệu ứng nhấn.
- Thanh HP và EXP chạy từ từ chứ không nhảy.

**Âm thanh**
- Tiếng chim, gió, bước chân, tiếng chém, tiếng đúng sai.
- Tất cả tạo bằng WebAudio, không dùng file có bản quyền. Có nút tắt.

**Giới hạn hiệu năng:** mọi hiệu ứng trên nằm trong ngân sách mục 9. Ở mức chất lượng Thấp sẽ tắt hạt, gió, mây.

## 7. Thế giới

- **Làng Khởi Nguyên (A1)**: sân đá, liễu, đèn lồng, hoa anh đào, nhà mái ngói. Có NPC Trưởng làng, Thợ rèn, Cửa hàng.
- **Rừng Trúc (A2–B1)**, **Đền Sương (B2)**, **Núi Rồng (C1–C2)**: mỗi vùng là một bản đồ khoảng 40×60 m, chuyển vùng qua cổng.
- Bản đồ khai báo bằng dữ liệu JSON (ô lưới + danh sách đạo cụ). Đạo cụ lặp lại dùng `InstancedMesh`.

## 8. Tài sản 3D (CC0, chưa tải)

> **Cập nhật v1.26.0 — Phiêu lưu:** `js/w3d/puzzles.js` (`pickPuzzle`, `runPuzzle` trả true/false/null), `js/w3d/advmap.js` (toạ độ vườn, chỗ vượt suối, hòm, vật liệu; cây cỏ tránh các chỗ này), `js/w3d/adventure.js` (`makeAdventure(ctx)`: cầu ván, hang ở (0,-130) với collider riêng có `bounds`, hòm, nhặt đồ, bẫy chông, phi tiêu, chó rượt). Công thức: Cầu ván = 3 gỗ + 2 dây, Đuốc = 1 gỗ + 1 dây. Bẫy không làm máu xuống dưới 1. Chế độ Thư giãn (`S.relax`) ép câu hỏi từ vựng và bỏ câu đố có chữ. Kiểm thử: `node tests/play3d.mjs --url http://127.0.0.1:8080/`.

> **Cập nhật v1.25.0 — Hiệu ứng đòn đánh, tuyệt kỹ, đồ mới:** `makeFx(scene, GLOW, {phone})` trong `js/w3d/fx.js` trả về `sparks / rise / slash / ring / pillar / lightning / bolt / swirl / update(dt)`; mọi đối tượng tạo sẵn trong bể (140 hạt, 70 trên điện thoại). `hitFx()` trong `world3d.js` chọn hiệu ứng theo kiểu đòn và trả về số ms đến lúc trúng để số sát thương khớp. Tuyệt kỹ: `battle.sp` 0→`SKILL_MAX` (3), câu đúng khi đầy thì nhân `SKILL_MUL` (1,8) rồi vẫn cắt ở 40% máu quái. `actor.hand(out)` cho vị trí tay cầm; `gearFx()` vẽ bùa bay quanh người (màu `BASES[x].color`) và hạt sáng ở vũ khí Sử thi/+7. Debug: `root.__dbg = { fx, hitFx, fight(i), battle(), answer }`.

> **Cập nhật v1.24.0 — Giáp theo bậc:** bỏ `stylist.js`. Mọi bậc dùng mẫu `knight` đội mũ giáp; `TIER_LOOK[i].parts` tô màu Helmet/Body/Arm/Leg/Cape trên bản xám của atlas, `glow` + `shine` cho phát quang, `wings` từ bậc 8, `aura` từ bậc 5.

> **(Đã thay ở v1.24.0)** **Cập nhật v1.23.0 — Làm đẹp nhân vật:** `styleHero(actor, { hair, hood })` trong `js/w3d/stylist.js` gắn tóc và mặt vào xương `head` (khung xương đầu KayKit: lên +Y, mặt +Z, đầu rộng ±0,55, cằm y≈-0,08, đỉnh ≈0,95, mắt cũ ở x ±0,17, y 0,30–0,43). Lọn tóc là ống dẹt theo đường Catmull-Rom, bề rộng nằm theo tiếp tuyến × hướng từ tâm đầu; mỗi lọn có nút xoay ở gốc để bay (nhóm `back`, `side`, `bang`, `spike`). Tỉ lệ đầu/chân đặt lại sau `mixer.update` mỗi khung vì hoạt ảnh có thể ghi đè scale. Màu da nằm ở `material.userData.em` để `setTint` không xoá.
>
> **Cập nhật v1.22.0 — Dáng theo bậc, HUD gọn:** `TIER_LOOK` trong `js/w3d/looks.js` (11 mục, khớp `TIERS`): `cls`, `hide` (Helmet/Hat/Cape), `parts` (màu nhân vào bản xám của atlas cho các lưới tên chứa Body/Arm/Leg/Cape), `glow`, `wings`, `aura`, `hair` (tô theo màu đỉnh đầu trong atlas, có sao chép hình học để không ảnh hưởng NPC), `headFrom` (ghép lưới đầu của mẫu khác vào cùng bộ xương). Nhãn tên: `placeTags` chạy mỗi khung sau `renderer.render`, `translate3d` số nguyên, chỉ ghi style khi đổi, ẩn khi nằm trong khung các bảng HUD (đo lại mỗi 0,5 giây).
>
> **Cập nhật v1.21.0 — Quái 3D, dân làng, ánh sáng:** `MOB3D` trong `js/world3d.js` gán mô hình cho từng loài: `cr` là sinh vật trong `creatures.glb` (nút `<loài>_body`, `_wingL/R`, `_clawL/R`, `_legN`, hoạt ảnh bằng code trong `makeCreature`), `cls` là nhân vật có xương (Adventurers hoặc Skeletons, chung bộ xương nên dùng chung `anims.glb` + `mobanims.glb`). Mỗi quái có ống trụ vô hình để chạm. Quái và dân làng xa hơn 30 m bị ẩn, không tính hoạt ảnh. Bóng: `DirectionalLight` 1024/2048 px phủ 34 m, bám theo tâm camera và làm tròn theo ô để không rung; mặt đất, cỏ, nước, sương không đổ bóng (`userData.noCast`). Bảng màu cảnh giảm bão hoà 5% (trước 20%), `mute()` giữ 90% độ bão hoà.
>
> **Cập nhật v1.20.0 — Đánh bằng 4 kỹ năng:** 4 nút kỹ năng là Đọc/Nghe/Viết/Nói (`MODES` trong `js/world3d.js`). Đọc và Nghe lấy một đoạn trong `data/tests.json` (lv 1–5, độ khó theo `PASS_LV` của vùng: A → 1–2, B1 → 2–3, B2 → 3–4, C1 → 4–5, C2 → 5) và hỏi lần lượt các câu của đoạn đó, hết câu thì sang đoạn mới. Dạng có `options` là trắc nghiệm, dạng điền từ thì gõ. Viết và Nói lấy từ thẻ của người học (câu ví dụ). EXP thắng trận = (1, Tinh anh 2, Boss 3) + ⌊số câu đúng / 3⌋, nhân hệ số giảm theo ngày, chia theo số câu đúng mỗi kỹ năng. Thua: mất 1 + ⌊cấp quái / 6⌋ (+1 nếu Boss) EXP của kỹ năng đang dùng qua `host.loseBattle`, hồi sinh 40% máu.
>
> **Cập nhật v1.19.0 — Trang bị & quái:** công thức trong `js/w3d/gear.js` (hàm thuần). Chỉ số món = gốc × độ hiếm (1; 1,3; 1,7; 2,2; 3) × (1 + 12% mỗi cấp). Sát thương = (15 + 2×bậc + Công + 3×combo) × 1,5 nếu chí mạng, chặn ở 40% máu quái. Quái gây (Công quái − Thủ) tối thiểu 1. Cường hoá: vàng 20×(cấp+1)×(1+0,5×độ hiếm), đá 1+⌊cấp/2⌋, số câu 1+⌊cấp/3⌋, tỉ lệ 100% đến +4 rồi 85/70/55/45/35%. Rơi đồ: thường 18%, Tinh anh 45%, Boss 100%; độ hiếm theo vùng. Vũ khí gắn vào xương `handslotr`/`handslotl` (GLTFLoader bỏ dấu chấm trong tên nút).
>
> **Cập nhật v1.18.0:** theo yêu cầu người học (cảnh dựng bằng code trông xấu), đã tải Blender 5.3 (bản portable) và hai bộ KayKit CC0 từ GitHub: Medieval Hexagon Pack và Character Pack Adventurers. `tools/blender/build_world_glb.py` chọn 57 mô hình, gộp mỗi mô hình thành 1 lưới, dùng chung 1 ảnh bảng màu 256 px đã giảm độ rực 20%, xoay cầu cho thẳng trục, xuất `assets/w3d/world.glb` (2,4 MB). `tools/blender/build_chars_glb.py` xuất 5 nhân vật chỉ lưới + xương (~0,33 MB mỗi tệp) và `anims.glb` 19 hoạt ảnh dùng chung (1,1 MB). Trong game: đồ tĩnh gộp theo khối 16 đơn vị để camera bỏ qua khối ngoài màn hình, cây là InstancedMesh có gió, nhân vật dùng `SkeletonUtils.clone` + `AnimationMixer`.
>
> **Cập nhật v1.17.0 (cũ):** không tải bộ CC0 nào. Trang tải của Kenney/itch cần phiên trình duyệt nên không tải tự động được; toàn bộ nhà, cây, đá, cầu, đèn lồng được dựng bằng code trong `js/w3d/scenery.js` (gộp thành một lưới màu theo đỉnh, cây cỏ dùng InstancedMesh có gió). Quái và NPC vẽ bằng `drawMobArt`/`drawNpc` sẵn có lên CanvasTexture. Bảng dưới giữ lại để tham khảo nếu sau này muốn thay bằng mô hình. Giao diện HUD đổi sang màu Notion (thẻ trắng, nút tối #37352f, xanh #2383e2) theo yêu cầu người học; màu thế giới giảm bão hoà ×0,72.

Không có bộ CC0 nào làm sẵn kiến trúc phương Đông, nên chọn bộ chung rồi đổi màu theo bảng wuxia (sơn đỏ, đá xám, ngọc bích, hồng anh đào) và ghép mái ngói:

| Ưu tiên | Bộ | Giấy phép | Dùng cho |
|---|---|---|---|
| 1 | Quaternius Stylized Nature MegaKit | CC0, glTF | Cây (đổi lá thành liễu, anh đào), đá, cỏ |
| 2 | KayKit Forest Nature Pack (bản Free, 6,1 MB) | CC0, glTF | Cây, bụi lấp đầy |
| 3 | Quaternius Medieval Village MegaKit | CC0, glTF | Nhà mô-đun, ghép lại thành mái ngói |
| 4 | Kenney Nature Kit, Fantasy Town Kit | CC0 | Đạo cụ phụ |

- Chùa, cổng torii, đèn lồng, trúc: tự dựng bằng hình khối three.js (ít đa giác, đúng bảng màu), không lấy từ Poly Pizza vì nhiều mẫu ở đó là CC-BY.
- Quái và NPC là sprite pixel vẽ bằng code có sẵn (mục 6c), nên không cần bộ quái 3D.
- Ước tính sau khi lọc và nén: **3–6 MB** cho làng và rừng.
- Mỗi bộ ghi nguồn trong `assets/3d/CREDITS.md`, dù CC0 không bắt buộc.

## 9. Ngân sách hiệu năng (thiết bị mục tiêu: Android tầm trung)

| Hạng mục | Mục tiêu | Trần |
|---|---|---|
| JS engine + game | ≈ 270 KB gzip | 350 KB |
| Tài sản tải lần đầu | ≤ 5 MB (làng) | 9 MB |
| Draw call | < 60 | 100 |
| Tam giác thấy được | < 50k | 100k |
| Texture | Một atlas 1024 | 2048 |
| Khung hình | 60 FPS, tự hạ 30 FPS khi đứng yên | không dưới 30 |
| Pixel ratio | 1,5, tự hạ về 1 khi chậm | 2 |

- Dừng vòng vẽ khi rời màn game, ẩn tab, hoặc đang mở bảng câu hỏi toàn màn hình.
- Xử lý `webglcontextlost` / `restored`.
- Cài đặt chất lượng gồm Thấp, Vừa, Cao.

## 10. Kế hoạch làm (Phase 9, trên nhánh `feat/world3d`)

1. **Nền tảng**: tải three.js vào `vendor/`, import map, service worker precache, cảnh rỗng, camera, cần điều khiển, sprite nhân vật. Đo FPS trên điện thoại thật.
2. **Làng A1**: ghép đạo cụ, NPC, nhiệm vụ ngày, HUD thật nối Host API.
3. **Trận đánh**: quái mang thẻ, bảng câu hỏi, combo, hiệu ứng (hit-stop 0,06 s, số sát thương, rung nhẹ).
4. **Vùng 2–4 và trùm**.
5. **Đánh bóng**: âm thanh, cài đặt chất lượng, smoke test, tăng `VERSION` và `APP_VERSION`.

Mỗi bước giữ thế giới 2D cũ làm phương án dự phòng: thiết bị không có WebGL2 sẽ tự mở thế giới 2D.

## 11. Cần người học duyệt trước khi làm

- **Tải three.js r187** (MIT) từ jsDelivr:
  - `three.core.min.js` 422 KB
  - `three.module.min.js` 392 KB
  - `GLTFLoader.js` 120 KB
- **Tải các bộ CC0 ở mục 8** (tổng tải thô khoảng 50–100 MB, chỉ giữ lại 3–6 MB mô hình đã chọn trong repo).
- Có mở thế giới 3D thay hẳn thế giới 2D, hay để hai lựa chọn song song một thời gian.
