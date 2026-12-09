"""Sinh biểu tượng monochrome nền trong suốt icons/badge-96.png cho thanh trạng thái Android (Task 9.1).
Hình: Cuốn sách mở + chữ I sắc nét ở giữa, màu trắng (#FFFFFF) trên nền alpha trong suốt (0).
Không phụ thuộc thư viện ngoài (dùng thuần struct + zlib với khử răng cưa 4×4).
"""
import math
import os
import struct
import zlib

W = H = 96
SS = 4  # supersampling 4x4 cho viền mượt


def in_rect(x, y, x0, y0, x1, y1):
    return x0 <= x <= x1 and y0 <= y <= y1


def in_round_rect(x, y, x0, y0, x1, y1, r):
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def pixel_alpha(px, py):
    # Toạ độ chuẩn hoá 0..96
    x, y = px, py
    # Vẽ cuốn sách mở cân đối trong vùng an toàn [12..84]
    # 1. Trang trái (cong nhẹ xuống ở gáy giữa x=48)
    left_outer = in_round_rect(x, y, 12, 24, 46, 74, 5)
    left_inner = in_round_rect(x, y, 19, 31, 41, 66, 3)
    # 2. Trang phải
    right_outer = in_round_rect(x, y, 50, 24, 84, 74, 5)
    right_inner = in_round_rect(x, y, 55, 31, 77, 66, 3)
    # 3. Gáy sách nối ở giữa đáy
    spine = in_round_rect(x, y, 43, 62, 53, 76, 3)
    # 4. Ba dòng chữ nhỏ trang trái
    l1 = in_round_rect(x, y, 22, 37, 38, 41, 1.5)
    l2 = in_round_rect(x, y, 22, 46, 38, 50, 1.5)
    l3 = in_round_rect(x, y, 22, 55, 35, 59, 1.5)
    # 5. Chữ "I" (IELTS) đậm nét ở trang phải
    i_top = in_round_rect(x, y, 59, 36, 73, 41, 1.8)
    i_stem = in_round_rect(x, y, 63.5, 38, 68.5, 59, 1.5)
    i_bot = in_round_rect(x, y, 59, 56, 73, 61, 1.8)

    book_outline = (left_outer and not left_inner) or (right_outer and not right_inner) or spine
    details = l1 or l2 or l3 or i_top or i_stem or i_bot
    return 1.0 if (book_outline or details) else 0.0


def build_rgba():
    raw = bytearray()
    for y in range(H):
        raw.append(0)  # PNG filter type 0 (None)
        for x in range(W):
            acc = 0.0
            for sy in range(SS):
                for sx in range(SS):
                    acc += pixel_alpha(x + (sx + 0.5) / SS, y + (sy + 0.5) / SS)
            a = int(round((acc / (SS * SS)) * 255))
            raw.extend((255, 255, 255, a))
    return bytes(raw)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path):
    raw = build_rgba()
    ihdr = struct.pack(">IIBBBBB", W, H, 8, 6, 0, 0, 0)  # 8-bit RGBA
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)
    # Kiểm chứng nhanh tỷ lệ trong suốt
    alphas = [raw[y * (1 + W * 4) + 1 + x * 4 + 3] for y in range(H) for x in range(W)]
    trans = sum(1 for a in alphas if a == 0)
    solid = sum(1 for a in alphas if a > 200)
    print(f"WROTE {path} ({len(png)} B) · {W}x{H} RGBA · transparent={trans}/{W*H}, white={solid}/{W*H}")


if __name__ == "__main__":
    write_png("icons/badge-96.png")
