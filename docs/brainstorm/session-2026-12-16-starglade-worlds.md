# Ba thế giới game theo phong cách Starglade (16/12/2026)

workflow_version: 2.19.0 · trạng thái: **Completed** (chờ `/vp-crystallize`)

Nguồn: `github.com/danghoangsqtt-sys/starglade-astra` (bản phát hành đã biên dịch, three.js r187, cùng bản three
với `vendor/three/`). Người học cho biết mình là đồng tác giả; tên `kevintngo` / "Kevin Ngo" là tên chung của nhóm tác giả
(Kevin + tngo). Người học cho phép sao chép và nâng cấp tài nguyên.

## Điều kiện trước khi chép tệp (bắt buộc)

Repo starglade-astra **không có tệp LICENSE**; mọi commit ghi "Kevin Ngo". Vì IELTS Mỗi Ngày tự triển khai công khai trên
Vercel và CLAUDE.md cấm hình có bản quyền, **trước bước đầu tiên đưa tài nguyên vào repo**:

1. Thêm tệp `LICENSE` hoặc `PERMISSION.md` vào starglade-astra (do tài khoản kevintngo/danghoangsqtt-sys commit) ghi rõ:
   tài nguyên được phép dùng, sửa, phân phối lại trong IELTS Mỗi Ngày.
2. Chép nội dung đó vào `assets/LICENSES.md` mục "Starglade", kèm commit hash nguồn.
3. Không chép tài nguyên bên thứ ba bên trong bản build (font Source Sans 3 / Spectral là OFL — nếu dùng thì kèm tệp OFL).

## Khảo sát kỹ thuật

| Nhóm | Tệp | Nội dung | Thô |
|---|---|---|---|
| Cây cỏ & đá | `art/arbor/district.bin.gz` | 119 mesh. Đầu tệp: u32 độ dài + JSON `{tên:{group,n,u,n1,n2,v,i,l}}`, sau đó khối nhị phân. Nhóm: lawn 24 (Bellflower, Bracken, Hazel, Reed, Sward, Veil, Pool), tree 17 (Ash, Fir, Larch, Fallen), mineral 27 (Gneiss, Prism, Scree, Shard), city 42, sylvan 5, air 4 | 2,9 MB |
| Bố trí | `art/arbor/plots.bin.gz` | `place` (số lượng mỗi loại) + `climate` theo vùng | 0,5 MB |
| Kiến trúc | `art/arcana/*.arc.gz` | JSON `{version:2, forms[{name,count,indices,blocks,tri,parts,path,frames:234}], maps}` + nhị phân. Pylon/Relay/Core 2 phe Tide (ngọc) – Ember (hổ phách), có hoạt ảnh đỉnh 234 khung | 2,5 MB |
| Nhân vật | `art/legion/company.lgr.gz` | Định dạng `LGR1` riêng: chibi 3D dùng chung khung, 200 Pilot × 3 trang phục (Reach/Palma/Jackpot) | 1,5 MB |
| Linh thú | `art/wildlife/spirits.wld.gz` + `walk.png`, `water.png` | Định dạng `WLD1` | 0,4 MB |
| Texture | `art/surface/*.webp|avif` | sward, earth, beach, paths, motes, aurora, wind, irradiance… | 3,7 MB |
| Chân dung | `art/start|palma|jackpot/*.webp` | 180×180 + bảng biểu cảm, là ảnh render của nhân vật 3D | ~42 MB |

**Rủi ro chính**: không định dạng nào three.js đọc thẳng. Cần **bộ chuyển đổi chạy ngoài app** (`tools/starglade/`, Node,
chỉ đọc) giải mã theo bộ nạp trong bundle đã nén (`assets/game-*.js`), xuất `.glb` nén meshopt (decoder MIT đã có trong
bản build). App không chứa mã giải mã — chỉ nạp `.glb` như KayKit hiện tại.

Phong cách: chibi anime, thiên giới — vàng kim, ngọc lam (Tide), hổ phách/lửa (Ember), tháp nhọn lơ lửng, vòng thiên cầu,
mây hồng tím.

## Quyết định

| # | Quyết định | Lý do |
|---|---|---|
| D1 | Dùng cả 4 nhóm: arbor, arcana, legion, wildlife + texture (chân dung chỉ chọn lọc) | Người học chọn |
| D2 | **Chuyển hẳn sang phong cách Starglade** cho cả 3 thế giới; giao diện học vẫn Notion sáng | Một bản sắc thống nhất; game là chức năng phụ (memory: game-is-side-feature) |
| D3 | Phase 1 = **Thảo Nguyên Linh Thú** | Bản đồ nhỏ 80×36 m, nhiều cây cỏ → thử bộ chuyển đổi arbor rủi ro thấp nhất |
| D4 | Ngân sách **≤ 8 MB mỗi thế giới**, tải lười khi mở, lưu kho hình riêng (không gắn `VERSION`) | PWA offline trên điện thoại |
| D5 | **Pilot mở khoá bằng vàng**. Có 1 Pilot mặc định miễn phí; vàng vẫn chỉ cộng khi làm xong việc | Người học chọn; giữ luật EXP/vàng của CLAUDE.md |
| D6 | Linh thú: **cả hai** — loài cũ giữ id, đổi hình sang Spirit tương ứng; Spirit dư thành loài hoang mới | Không đổi cấu trúc dữ liệu cũ |
| D7 | **3 mức chất lượng tự động** (Thấp/Vừa/Cao): mật độ cỏ, khoảng vẽ, bóng; tự hạ khi < 30 FPS; InstancedMesh cho cỏ/cây | Máy tầm trung |
| D8 | Bỏ tên riêng tiếng Anh của Starglade trong giao diện (Pilot, Tide/Ember, Aster Reach) → tên Việt riêng của app | Giữ giọng app tiếng Việt |

## Ánh xạ vào 3 thế giới

| Thế giới | Cây cỏ (arbor) | Kiến trúc (arcana) | Nhân vật (legion) | Khác |
|---|---|---|---|---|
| 🌾 Thảo Nguyên Linh Thú (`js/pet-world*.js`) | Thay cỏ lá code + cây quanh bậc thang bằng lawn/tree/mineral; giữ shader gió & rạp cỏ | Trạm Linh Thú, Cổng Đấu dùng Relay/Core làm điểm nhấn | Nhân vật chính + dân làng chibi | Spirits cho loài linh thú; texture sward/earth/paths cho nền |
| ⚔️ Thế giới 3D (`js/world3d.js`, `js/w3d/*`) | 10 vùng mỗi vùng một tổ hợp arbor theo `climate` | Đền, Thành Cổ, Thiên Cung dùng tháp + thiên cầu | Thay Hiệp sĩ KayKit; NPC, quái người | Hào quang bậc 5, cánh bậc 8 giữ nguyên; vũ khí gear gắn tay chibi |
| 🏰 Thủ Thành 3D (`js/td3d.js`, `js/td/*`) | Viền đường đi | **Pylon/Relay/Core làm tháp và nhà chính** (đường đi giống lane) | Lính địch chibi | Hoạt ảnh 234 khung khi tháp bắn/vỡ |

## Phases

### Phase 1 — Nền móng + Thảo Nguyên Linh Thú
- Điều kiện giấy phép (mục trên) hoàn tất.
- `tools/starglade/`: bộ chuyển đổi arbor → `.glb` (+ meshopt), arcana → `.glb` có morph/khung, texture → webp nhỏ. Báo cáo dung lượng, chặn khi vượt 8 MB.
- `tools/starglade/` chuyển legion → `.glb` có xương; bắt đầu với 6–8 Pilot.
- Thảo Nguyên: nền + cỏ + cây + đá mới, nhân vật chính & dân làng chibi, Spirits cho loài cũ (giữ id).
- Mức chất lượng tự động dùng chung (`js/w3d/quality.js` hoặc tương đương) cho cả 3 thế giới.
- Kho Pilot: chọn Pilot, mở khoá bằng vàng (`meta.rpg.pilots`, trường mới có mặc định, không migration).

### Phase 2 — Thế giới 3D
- 10 vùng đổi sang arbor theo `climate`, công trình arcana, hero/NPC chibi.
- Gắn gear (vũ khí, khiên, bùa) vào xương tay chibi; giữ tiến hoá theo bậc (hào quang, cánh).
- Trang phục Reach/Palma/Jackpot mở theo bậc.

### Phase 3 — Thủ Thành 3D + mở rộng
- Tháp/nhà chính = Pylon/Relay/Core có hoạt ảnh; lính chibi.
- Spirit dư thành loài hoang mới ở Thảo Nguyên.
- Thêm Pilot theo ngân sách.

## Coverage

| Tính năng Phase 1 | Tệp chạm | Kiểm tra |
|---|---|---|
| Bộ chuyển đổi | `tools/starglade/*.mjs` | Xuất glb mở được trong three.js, báo dung lượng |
| Cảnh Thảo Nguyên mới | `js/pet-world-art.js`, `js/pet-world-3d-models.js`, `js/pet-world-terrain.js` | 390×844, ≤ 150 lệnh vẽ, ≥ 30 FPS mức Vừa |
| Linh thú → Spirit | `js/pet-data.js`, `js/pet-world-3d-models.js` | Dữ liệu `meta` cũ mở bình thường |
| Kho Pilot | `js/rpg-store.js`, UI Thảo Nguyên | Vàng chỉ trừ khi mua, không tự cộng |
| Giấy phép | `assets/LICENSES.md` | Có mục Starglade trước commit tài nguyên đầu tiên |

## Câu hỏi mở

1. Tên tiếng Việt cho "Pilot" (gợi ý: *Lữ khách*, *Hiệp khách*) và cho 2 phe Tide/Ember trong Thủ Thành.
2. Giá vàng mỗi Pilot và Pilot mặc định nào.
3. Bảng ánh xạ loài linh thú cũ → Spirit cụ thể (cần xem Spirits sau khi chuyển đổi).
4. Nhạc/giọng (`art/score`, `art/reach/*.mp3`): ngoài phạm vi phiên này; có muốn dùng không?

## Việc tiếp theo

- [ ] Người học thêm LICENSE/PERMISSION vào starglade-astra.
- [ ] `/vp-crystallize` phiên này → phase mới trong ROADMAP.
- [ ] Spike: giải mã 1 mesh arbor (`Sward0`) → glb để xác nhận khả thi trước khi cam kết Phase 1.

## Project meta intake (FEAT-009)

Bỏ qua: dự án đã có `.viepilot/PROJECT-META.md` (tác giả Lê Bá Đăng Hoàng · DHsystem), các phiên trước cũng dùng tệp này.
