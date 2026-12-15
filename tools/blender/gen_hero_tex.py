# Sinh kết cấu khuôn mặt anime 1024x1024 cho nhân vật 3D (bám sát img/hero/hero-01.webp).
# Chạy bằng Python hệ thống có Pillow trước khi chạy tools/blender/build_hero_glb.py.
import sys, os
from PIL import Image, ImageDraw, ImageFilter

out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'hero_face_tex.png')
W, H = 1024, 1024

# Nền da ấm sáng đồng nhất (fair warm skin, sạch mịn không bị vệt tối dưới cằm)
img = Image.new('RGBA', (W, H), (251, 224, 200, 255))
draw = ImageDraw.Draw(img, 'RGBA')

# Phấn má hồng đào nhẹ hai bên má (mềm mịn bằng GaussianBlur)
blush = Image.new('RGBA', (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(blush, 'RGBA')
bd.ellipse([235, 555, 395, 635], fill=(244, 148, 138, 72))
bd.ellipse([629, 555, 789, 635], fill=(244, 148, 138, 72))
blush = blush.filter(ImageFilter.GaussianBlur(24))
img = Image.alpha_composite(img, blush)
draw = ImageDraw.Draw(img, 'RGBA')

# Hàm vẽ 1 mắt anime xanh dương đậm có chiều sâu (side: -1 trái ảnh = mắt phải nhân vật, +1 phải ảnh)
def draw_eye(cx, cy, side):
    ew, eh = 82, 74
    # Bóng mi trên nhẹ lên da
    draw.ellipse([cx - ew - 4, cy - eh - 6, cx + ew + 4, cy + eh - 10], fill=(210, 170, 152, 75))
    # Tròng trắng sáng
    draw.ellipse([cx - ew, cy - eh + 8, cx + ew, cy + eh], fill=(252, 253, 255, 255))
    # Bóng xám xanh nhẹ phần trên tròng trắng
    draw.pieslice([cx - ew, cy - eh + 8, cx + ew, cy + eh], 185, 355, fill=(218, 226, 240, 255))

    # Mống mắt anime xanh dương đậm -> xanh ngọc sáng phía dưới
    iw, ih = 52, 62
    ix = cx - side * 4
    iy = cy + 6
    iris = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    idraw = ImageDraw.Draw(iris, 'RGBA')
    idraw.ellipse([ix - iw, iy - ih, ix + iw, iy + ih], fill=(24, 38, 82, 255))
    # Dải chuyển màu mống mắt
    for k in range(18):
        t = k / 17
        r = int(20 + t * 56)
        g = int(34 + t * 94)
        b = int(76 + t * 145)
        y0 = int(iy - ih + t * (2 * ih * 0.78))
        y1 = int(iy + ih - 4)
        pad = int(6 + (1 - t) * 4)
        if y0 < y1:
            idraw.ellipse([ix - iw + pad, y0, ix + iw - pad, y1], fill=(r, g, b, 110))
    # Vòng sáng lưỡi liềm đáy mống mắt
    idraw.arc([ix - iw + 12, iy - ih + 16, ix + iw - 12, iy + ih - 10], 25, 155, fill=(142, 198, 255, 235), width=11)
    # Đồng tử tối
    idraw.ellipse([ix - 22, iy - 26, ix + 22, iy + 24], fill=(12, 16, 34, 255))
    # Chấm sáng anime chính & phụ
    idraw.ellipse([ix - 34, iy - 38, ix - 8, iy - 12], fill=(255, 255, 255, 255))
    idraw.ellipse([ix + 14, iy + 18, ix + 28, iy + 32], fill=(235, 246, 255, 235))
    # Viền mống mắt sắc nét
    idraw.ellipse([ix - iw, iy - ih, ix + iw, iy + ih], outline=(16, 20, 42, 255), width=5)

    # Cắt mống mắt trong khung tròng trắng
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).ellipse([cx - ew + 2, cy - eh + 10, cx + ew - 2, cy + eh - 2], fill=255)
    img.paste(iris, (0, 0), mask)

    # Đường mi trên dày kiểu anime nam tự tin + đuôi mi hất nhẹ
    pts_top = [
        (cx - ew - 8, cy + 4 if side < 0 else cy + 12),
        (cx - ew * 0.5, cy - eh + 4),
        (cx + ew * 0.5, cy - eh + 4),
        (cx + ew + 8, cy + 12 if side < 0 else cy + 4),
    ]
    draw.arc([cx - ew - 6, cy - eh + 2, cx + ew + 6, cy + eh + 8], 192, 348, fill=(20, 24, 38, 255), width=18)
    # Đuôi mắt sắc nét hướng ra ngoài
    if side < 0:
        draw.line([(cx - ew - 4, cy - 6), (cx - ew - 20, cy - 16)], fill=(20, 24, 38, 255), width=11)
    else:
        draw.line([(cx + ew + 4, cy - 6), (cx + ew + 20, cy - 16)], fill=(20, 24, 38, 255), width=11)
    # Mi dưới mảnh
    draw.arc([cx - ew + 14, cy - eh + 14, cx + ew - 14, cy + eh + 2], 24, 156, fill=(75, 58, 58, 175), width=5)
    # Nếp mí trên nhẹ
    draw.arc([cx - ew + 10, cy - eh - 18, cx + ew - 10, cy + eh - 14], 208, 332, fill=(138, 98, 84, 180), width=4)

    # Chân mày đậm nam tính (như hero-01.webp)
    by = cy - eh - 34
    if side < 0:
        draw.polygon([
            (cx - ew - 8, by + 6), (cx + ew - 6, by + 18),
            (cx + ew - 8, by + 36), (cx - ew - 4, by + 20),
        ], fill=(26, 30, 44, 255))
    else:
        draw.polygon([
            (cx + ew + 8, by + 6), (cx - ew + 6, by + 18),
            (cx - ew + 8, by + 36), (cx + ew + 4, by + 20),
        ], fill=(26, 30, 44, 255))

draw_eye(378, 498, -1)
draw_eye(646, 498, +1)

# Bóng mũi nhỏ thanh tú
draw.polygon([(507, 566), (518, 594), (504, 600)], fill=(210, 162, 138, 155))
draw.line([(506, 598), (518, 595)], fill=(176, 122, 98, 190), width=4)

# Vết sẹo nhỏ trên má phải nhân vật (trái ảnh, bám sát hero-01.webp!)
draw.line([(336, 586), (376, 616)], fill=(198, 112, 96, 215), width=6)
draw.line([(340, 584), (378, 613)], fill=(255, 224, 206, 130), width=2)

# Nụ cười thân thiện tự tin (hơi nhếch nhẹ kiểu anime)
draw.arc([448, 624, 576, 682], 14, 164, fill=(132, 72, 62, 240), width=8)
# Bóng môi dưới nhỏ
draw.arc([488, 668, 536, 692], 15, 165, fill=(214, 154, 134, 150), width=5)

os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
img.convert('RGB').save(out_path, 'PNG')
print('WROTE_FACE_TEX', out_path, img.size)
