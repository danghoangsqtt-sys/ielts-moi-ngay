# Nguồn và giấy phép hình

| Tệp | Nguồn | Giấy phép |
|---|---|---|
| `**/*.px`, `**/*.svg` không có tiền tố `kd-` | Tự vẽ cho dự án này | Thuộc dự án |
| `**/kd-*.png` | [Kenney · Tiny Dungeon 1.0](https://kenney.nl/assets/tiny-dungeon), tải từ kenney.nl ngày 07/12/2026 | CC0 1.0 ([LICENSE-kenney-tiny-dungeon.txt](LICENSE-kenney-tiny-dungeon.txt)) |
| `fonts/patrick-hand-*.woff2` | Patrick Hand (Patrick Wagesreiter · Google Fonts), tải ngày 11/12/2026 | SIL Open Font License 1.1 |
| `sg/*.glb`, `sg/*.json` | Starglade (`github.com/danghoangsqtt-sys/starglade-astra`, commit `e1ea604`), chuyển đổi bằng `tools/starglade/` ngày 16/12/2026 | Tài nguyên của cùng nhóm tác giả (xem mục Starglade bên dưới) |
| `audio/pomo/01..10-*.mp3` | [Open Lo-Fi (`btahir/open-lofi`)](https://github.com/btahir/open-lofi), tải ngày 11/12/2026 | CC0 1.0 Universal (Public Domain) |

Ghi công (không bắt buộc với CC0): hình hầm ngục, quái và vật phẩm `kd-*` của Kenney (www.kenney.nl).
Mỗi tệp `kd-*.px` ghi số ô gốc (`# source: … tile_NNNN`).

## Starglade

Người học (tác giả IELTS Mỗi Ngày) xác nhận ngày 16/12/2026: nhóm tác giả của Starglade dùng chung tên `kevintngo` / "Kevin Ngo"
(Kevin + tngo), và cho phép dùng, sửa, phân phối lại cây cỏ, đá, công trình, nhân vật, linh thú, texture của Starglade trong IELTS Mỗi Ngày.
Repo nguồn chưa có tệp LICENSE: nên thêm `LICENSE` hoặc `PERMISSION.md` vào starglade-astra ghi rõ quyền này.
Không dùng thư viện bên thứ ba đóng gói trong bản build Starglade (three.js, fflate, meshoptimizer là MIT; font Source Sans 3, Spectral là OFL).
