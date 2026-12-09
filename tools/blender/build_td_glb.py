# Tạo bộ mô hình kiến trúc 3D riêng cho Thủ Thành 3D (Phase 8B · v1.51.0) bằng Blender.
# Chạy: blender -b --factory-startup -P tools/blender/build_td_glb.py -- assets/w3d/td_props.glb
# Phong cách: đồng bộ KayKit / Thế giới 3D (low-poly vát cạnh, màu pastel dịu mắt, gốc ở giữa đáy).
import bpy
import bmesh
import math
import sys
import os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]

bpy.ops.wm.read_factory_settings(use_empty=True)

MAT_CACHE = {}
def get_mat(name, hex_color, rough=0.82, metal=0.0, emit=0.0):
    if name in MAT_CACHE:
        return MAT_CACHE[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    r = ((hex_color >> 16) & 255) / 255.0
    g = ((hex_color >> 8) & 255) / 255.0
    b = (hex_color & 255) / 255.0
    # Chuyển sRGB -> Linear cho Blender
    lin = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    col = (lin(r), lin(g), lin(b), 1.0)
    bsdf.inputs['Base Color'].default_value = col
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit > 0 and 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = col
        bsdf.inputs['Emission Strength'].default_value = emit
    MAT_CACHE[name] = m
    return m

def add_box(parts, size, loc, rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat:
        o.data.materials.append(mat)
    parts.append(o)
    return o

def add_cyl(parts, r1, r2, depth, verts, loc, rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    if mat:
        o.data.materials.append(mat)
    parts.append(o)
    return o

def finalize_group(name, parts):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = name
    ob.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Đặt gốc ở giữa đáy (min Z = 0)
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for v in ob.data.vertices:
        mn.x = min(mn.x, v.co.x); mn.y = min(mn.y, v.co.y); mn.z = min(mn.z, v.co.z)
        mx.x = max(mx.x, v.co.x); mx.y = max(mx.y, v.co.y); mx.z = max(mx.z, v.co.z)
    off = Vector(((mn.x + mx.x) / 2.0, (mn.y + mx.y) / 2.0, mn.z))
    for v in ob.data.vertices:
        v.co -= off
    ob.location = (0, 0, 0)
    print(f'BUILT {name}: verts={len(ob.data.vertices)} size=({mx.x-mn.x:.2f},{mx.y-mn.y:.2f},{mx.z-mn.z:.2f})')
    return ob

# Bảng vật liệu đồng bộ KayKit / Thế giới 3D
m_stone      = get_mat('stone', 0xB8B5AD, 0.88)
m_stone_dark = get_mat('stone_dark', 0x6F6D69, 0.90)
m_stone_hi   = get_mat('stone_hi', 0xD8D4C8, 0.84)
m_wood       = get_mat('wood', 0x8D6242, 0.85)
m_wood_dark  = get_mat('wood_dark', 0x5C3E28, 0.88)
m_gold       = get_mat('gold', 0xE6B655, 0.35, 0.55)
m_iron       = get_mat('iron', 0x4A5568, 0.45, 0.7)
m_ice        = get_mat('ice', 0x7DD3FC, 0.2, 0.1, 0.85)
m_fire       = get_mat('fire', 0xFB923C, 0.25, 0.1, 0.9)
m_portal     = get_mat('portal', 0xA855F7, 0.15, 0.0, 1.4)
m_portal_in  = get_mat('portal_in', 0xF43F5E, 0.15, 0.0, 1.8)
m_banner_b   = get_mat('banner_b', 0x3B82F6, 0.78)
m_banner_r   = get_mat('banner_r', 0xD9534F, 0.78)

# 1. td_pad: Bệ xây tháp đá bát giác vát cạnh + viền đồng
p = []
add_cyl(p, 0.96, 0.88, 0.16, 8, (0, 0, 0.08), mat=m_stone_dark)
add_cyl(p, 0.82, 0.78, 0.10, 8, (0, 0, 0.21), mat=m_stone_hi)
for i in range(4):
    ang = i * math.pi / 2 + math.pi / 4
    add_box(p, (0.20, 0.20, 0.18), (math.cos(ang) * 0.72, math.sin(ang) * 0.72, 0.16), (0, 0, ang), mat=m_stone)
finalize_group('td_pad', p)

# 2. td_base_archer: Chòi gỗ vọng gác cho Tháp Cung (rogue đứng trên bệ gỗ)
p = []
add_cyl(p, 0.86, 0.76, 0.22, 8, (0, 0, 0.11), mat=m_stone)
for i in range(4):
    ang = i * math.pi / 2 + math.pi / 4
    add_box(p, (0.16, 0.16, 0.78), (math.cos(ang) * 0.50, math.sin(ang) * 0.50, 0.56), mat=m_wood_dark)
add_box(p, (1.28, 1.28, 0.14), (0, 0, 0.96), mat=m_wood)
# Lan can gỗ 4 mặt
for dx, dy, sx, sy in [(0, 0.58, 1.24, 0.08), (0, -0.58, 1.24, 0.08), (0.58, 0, 0.08, 1.12), (-0.58, 0, 0.08, 1.12)]:
    add_box(p, (sx, sy, 0.22), (dx, dy, 1.12), mat=m_wood)
# Cờ nhỏ xanh bên hông
add_box(p, (0.06, 0.06, 0.65), (0.56, 0.56, 1.32), mat=m_wood_dark)
add_box(p, (0.34, 0.04, 0.24), (0.72, 0.56, 1.50), mat=m_banner_b)
finalize_group('td_base_archer', p)

# 3. td_base_frost: Đài đá tinh thể băng cho Tháp Băng (mage đứng trên đài rune)
p = []
add_cyl(p, 0.90, 0.74, 0.34, 8, (0, 0, 0.17), mat=m_stone_dark)
add_cyl(p, 0.70, 0.62, 0.58, 8, (0, 0, 0.60), mat=m_stone_hi)
add_cyl(p, 0.78, 0.78, 0.14, 8, (0, 0, 0.95), mat=m_stone)
for i in range(4):
    ang = i * math.pi / 2
    add_cyl(p, 0.15, 0.02, 0.52, 5, (math.cos(ang) * 0.68, math.sin(ang) * 0.68, 0.95), (0.25 * math.sin(ang), -0.25 * math.cos(ang), 0), mat=m_ice)
finalize_group('td_base_frost', p)

# 4. td_base_cannon: Pháo đài đá rèn lửa cho Tháp Pháo (barbarian đứng trên pháo đài)
p = []
add_cyl(p, 0.94, 0.84, 0.86, 8, (0, 0, 0.43), mat=m_stone_dark)
add_cyl(p, 0.88, 0.88, 0.16, 8, (0, 0, 0.92), mat=m_iron)
for i in range(8):
    ang = i * math.pi / 4
    add_box(p, (0.24, 0.16, 0.26), (math.cos(ang) * 0.76, math.sin(ang) * 0.76, 1.10), (0, 0, ang + math.pi / 2), mat=m_stone)
# Lò than rực lửa phía trước
add_cyl(p, 0.22, 0.16, 0.20, 6, (0, 0.72, 1.05), mat=m_fire)
finalize_group('td_base_cannon', p)

# 5. td_portal: Cổng Bóng Tối nơi quái xuất phát
p = []
add_box(p, (0.70, 2.50, 0.24), (0, 0, 0.12), mat=m_stone_dark)
for dy in (-0.98, 0.98):
    add_box(p, (0.58, 0.52, 2.15), (0, dy, 1.18), mat=m_stone_dark)
    add_box(p, (0.68, 0.62, 0.22), (0, dy, 2.28), mat=m_stone)
    add_cyl(p, 0.18, 0.03, 0.45, 5, (0, dy, 2.60), mat=m_portal)
add_box(p, (0.62, 2.55, 0.36), (0, 0, 2.38), mat=m_stone_dark)
add_box(p, (0.14, 1.50, 1.90), (0, 0, 1.18), mat=m_portal_in)
finalize_group('td_portal', p)

# 6. td_citadel: Cổng Thành Cổ cần bảo vệ (có tường thành, 2 tháp canh mái xanh, cổng gỗ & tinh thể)
p = []
# Nền đá
add_box(p, (1.60, 3.10, 0.22), (0, 0, 0.11), mat=m_stone_dark)
# Tường giữa + cổng gỗ
add_box(p, (0.75, 1.75, 1.85), (0.12, 0, 1.12), mat=m_stone)
add_box(p, (0.16, 1.05, 1.35), (-0.24, 0, 0.88), mat=m_wood_dark)
for dy in (-0.52, 0.0, 0.52):
    add_box(p, (0.28, 0.24, 0.28), (0.12, dy, 2.18), mat=m_stone_hi)
# Hai tháp canh 2 bên
for dy in (-1.18, 1.18):
    add_cyl(p, 0.62, 0.56, 2.45, 8, (0, dy, 1.40), mat=m_stone_hi)
    add_cyl(p, 0.72, 0.68, 0.20, 8, (0, dy, 2.68), mat=m_stone_dark)
    add_cyl(p, 0.78, 0.04, 1.05, 8, (0, dy, 3.28), mat=m_banner_b)
    add_cyl(p, 0.08, 0.02, 0.35, 6, (0, dy, 3.88), mat=m_gold)
# Cờ đỏ treo mặt trước
add_box(p, (0.06, 0.36, 0.62), (-0.28, -1.18, 1.85), mat=m_banner_r)
add_box(p, (0.06, 0.36, 0.62), (-0.28, 1.18, 1.85), mat=m_banner_r)
finalize_group('td_citadel', p)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', use_selection=False, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=True, export_materials='EXPORT',
    export_animations=False, export_skins=False, export_morph=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print('WROTE', OUT, os.path.getsize(OUT))
