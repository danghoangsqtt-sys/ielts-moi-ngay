# Dựng mô hình 3D mặt cắt giải phẫu khoang miệng - họng - mũi CHUẨN TỶ LỆ cho Phòng Lab IPA 3D (v1.59.1) bằng Blender 5.3.
# Chạy: blender -b --factory-startup -P tools/blender/build_ipa_glb.py -- assets/ipa/vocal_tract.glb
# Hệ tọa độ Blender: -X = Trước (Mũi/Môi/Răng), +X = Sau (Họng/Gáy), +Z = Trên (Khoang mũi/Vòm trên), -Z = Dưới (Hàm dưới/Khí quản).
# Khi xuất glTF (Y-up) sang Three.js: (x, y, z)_Blender -> (x, z, -y)_Three.js.
import bpy
import bmesh
import math
import sys
import os

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

MAT_CACHE = {}
def get_mat(name, hex_color, rough=0.52, metal=0.0):
    if name in MAT_CACHE:
        return MAT_CACHE[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    r = ((hex_color >> 16) & 255) / 255.0
    g = ((hex_color >> 8) & 255) / 255.0
    b = (hex_color & 255) / 255.0
    lin = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    bsdf.inputs['Base Color'].default_value = (lin(r), lin(g), lin(b), 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    MAT_CACHE[name] = m
    return m

def smooth_obj(obj, subsurf=0):
    if subsurf > 0:
        mod = obj.modifiers.new(name='Subsurf', type='SUBSURF')
        mod.levels = subsurf
        mod.render_levels = subsurf
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for p in obj.data.polygons:
        p.use_smooth = True

def make_profile(name, pts_xz, depth=0.68, y_offset=0.10, mat=None, bevel=0.025, subsurf=1):
    """Đùn mặt cắt 2D (XZ) theo trục +Y tạo khối 3D giải phẫu sạch."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    verts = [bm.verts.new((x, y_offset, z)) for (x, z) in pts_xz]
    face = bm.faces.new(verts)
    bm.faces.ensure_lookup_table()
    ret = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [g for g in ret['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ext_verts, vec=(0.0, depth, 0.0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    if mat:
        obj.data.materials.append(mat)
    smooth_obj(obj, subsurf=subsurf)
    return obj

def make_tube(name, pts_xz, radii, segs=20, y_center=0.44, scale_y=1.0, mat=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    rings = []
    n = len(pts_xz)
    for i, (x, z) in enumerate(pts_xz):
        if i == 0:
            dx, dz = pts_xz[1][0] - x, pts_xz[1][1] - z
        elif i == n - 1:
            dx, dz = x - pts_xz[i - 1][0], z - pts_xz[i - 1][1]
        else:
            dx, dz = pts_xz[i + 1][0] - pts_xz[i - 1][0], pts_xz[i + 1][1] - pts_xz[i - 1][1]
        L = math.hypot(dx, dz) or 1.0
        nx, nz = -dz / L, dx / L
        rad = radii[i]
        ring = []
        for s in range(segs):
            a = 2.0 * math.pi * s / segs
            ca, sa = math.cos(a), math.sin(a)
            ring.append(bm.verts.new((x + nx * ca * rad, y_center + sa * rad * scale_y, z + nz * ca * rad)))
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new((r0[s], r0[s2], r1[s2], r1[s]))
    c0 = bm.verts.new((pts_xz[0][0], y_center, pts_xz[0][1]))
    c1 = bm.verts.new((pts_xz[-1][0], y_center, pts_xz[-1][1]))
    for s in range(segs):
        s2 = (s + 1) % segs
        bm.faces.new((rings[0][s2], rings[0][s], c0))
        bm.faces.new((rings[-1][s], rings[-1][s2], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    if mat:
        obj.data.materials.append(mat)
    smooth_obj(obj, subsurf=0)
    return obj

def make_tooth(name, pos, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=pos)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.018, segments=3, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.materials.append(mat)
    smooth_obj(obj, subsurf=1)
    return obj

# ===== BẢNG VẬT LIỆU GIẢI PHẪU Y KHOA RÕ TƯƠNG PHẢN =====
mat_skin   = get_mat('Skin',   0xf0dfd2, rough=0.68)
mat_cavity = get_mat('Cavity', 0x5c2c38, rough=0.82)
mat_nasal  = get_mat('Nasal',  0x7a3b4c, rough=0.78)
mat_palate = get_mat('Palate', 0xe89c98, rough=0.48)
mat_velum  = get_mat('Velum',  0xd46a76, rough=0.45)
mat_lip    = get_mat('Lip',    0xd16562, rough=0.38)
mat_gum    = get_mat('Gum',    0xde8385, rough=0.46)
mat_tooth  = get_mat('Tooth',  0xffffff, rough=0.14)
mat_tongue = get_mat('Tongue', 0xe35262, rough=0.36)
mat_trach  = get_mat('Trachea',0xbfa7ad, rough=0.58)
mat_vocal  = get_mat('VocalFolds', 0x8e9aab, rough=0.32)

# 1. NỀN KHOANG MŨI + KHOANG MIỆNG + HỌNG (mặt cắt tối phía sau y=0.72..0.84 để làm nổi bật lưỡi, răng & luồng khí)
cavity_bg = [
    (-1.42, 0.88), (-1.00, 1.30), (-0.10, 1.38), (0.62, 1.18),
    (0.74, 0.55), (0.72, -1.58), (0.14, -1.58), (0.12, -0.78),
    (-0.85, -0.68), (-1.34, -0.30), (-1.34, 0.36)
]
make_profile('CavityBack', cavity_bg, depth=0.14, y_offset=0.72, mat=mat_cavity, bevel=0.01, subsurf=0)

# 2. VỎ ĐẦU TRÊN (Trán -> Sống mũi -> Chóp mũi -> Khoang trên -> Gáy -> Thành sau họng -> Cổ sau)
# Không cắt ngang khoang mũi hay khoang miệng!
upper_head = [
    (-1.58, 0.84), (-1.84, 0.92), (-1.56, 1.34), (-1.42, 1.72),
    (-0.98, 2.02), (-0.12, 2.10), (0.82, 1.92), (1.36, 1.34),
    (1.42, 0.45), (1.22, -0.55), (1.16, -1.62), (0.66, -1.62),
    (0.66, -0.45), (0.66, 0.68), (0.52, 1.14), (-0.08, 1.34),
    (-0.92, 1.26), (-1.36, 0.96)
]
make_profile('HeadUpper', upper_head, depth=0.66, y_offset=0.10, mat=mat_skin, bevel=0.035, subsurf=1)

# 3. VÒM MIỆNG TRÊN (Nhân trung + Lợi trên + Gờ lợi Alveolar Ridge + Vòm miệng cứng Hard Palate)
# Tạo vòm cong giải phẫu chính xác phía trên khoang miệng và phía dưới khoang mũi!
palate_arch = [
    (-1.46, 0.68), (-1.46, 0.36), (-1.30, 0.28), (-1.18, 0.34),
    (-1.04, 0.50), (-0.72, 0.72), (-0.28, 0.78), (0.06, 0.72),
    (0.06, 0.86), (-0.34, 0.94), (-0.88, 0.90), (-1.34, 0.74)
]
make_profile('HardPalate', palate_arch, depth=0.64, y_offset=0.11, mat=mat_palate, bevel=0.02, subsurf=1)

# 4. NGẠC MỀM (VelumPivot tại (0.04, 0.43, 0.75) — đóng kín vào thành sau họng x=0.66 khi âm miệng, hạ xuống mở đường mũi cho /m, n, ŋ/)
velum_pivot = bpy.data.objects.new('VelumPivot', None)
velum_pivot.location = (0.04, 0.43, 0.75)
bpy.context.collection.objects.link(velum_pivot)
velum_pts = [
    (-0.02, 0.08), (0.28, 0.04), (0.56, -0.08), (0.60, -0.22),
    (0.46, -0.24), (0.24, -0.08), (-0.02, -0.04)
]
velum = make_profile('Velum', velum_pts, depth=0.58, y_offset=-0.29, mat=mat_velum, bevel=0.02, subsurf=1)
velum.parent = velum_pivot

# 5. MÔI TRÊN & RĂNG CỬA TRÊN (gắn khít vào Lợi trên, mép răng dưới ở z = +0.06)
upper_lip_pivot = bpy.data.objects.new('UpperLip', None)
upper_lip_pivot.location = (-1.42, 0.43, 0.26)
bpy.context.collection.objects.link(upper_lip_pivot)
ul_mesh = make_profile('UpperLipMesh', [
    (-0.08, 0.22), (-0.16, 0.06), (-0.12, -0.10), (0.04, -0.12), (0.12, 0.04), (0.06, 0.22)
], depth=0.62, y_offset=-0.31, mat=mat_lip, bevel=0.03, subsurf=1)
ul_mesh.parent = upper_lip_pivot

upper_teeth = bpy.data.objects.new('UpperTeeth', None)
bpy.context.collection.objects.link(upper_teeth)
for idx, yy in enumerate([0.22, 0.36, 0.50, 0.64]):
    t = make_tooth(f'UTooth_{idx}', (-1.24, yy, 0.18), (0.09, 0.12, 0.24), mat_tooth)
    t.parent = upper_teeth

# 6. HÀM DƯỚI (LowerJawPivot khớp xoay bản lề tại (0.40, 0.43, -0.06))
# Gồm: Răng cửa dưới (mép trên ở z = -0.04), Lợi dưới + Sàn miệng dưới (vòm dưới), Môi dưới, Cằm & Cổ trước
jaw_pivot = bpy.data.objects.new('LowerJawPivot', None)
jaw_pivot.location = (0.40, 0.43, -0.06)
bpy.context.collection.objects.link(jaw_pivot)

# Môi dưới (khớp riêng để có thể kéo vào dưới răng trên cho /f, v/ và chu tròn cho /uː, ɔː, w/)
lower_lip_pivot = bpy.data.objects.new('LowerLip', None)
lower_lip_pivot.location = (-1.82, 0.0, -0.08)  # world (-1.42, 0.43, -0.14)
lower_lip_pivot.parent = jaw_pivot
bpy.context.collection.objects.link(lower_lip_pivot)
ll_mesh = make_profile('LowerLipMesh', [
    (-0.10, 0.12), (-0.16, -0.02), (-0.08, -0.18), (0.08, -0.16), (0.12, 0.02), (0.04, 0.12)
], depth=0.62, y_offset=-0.31, mat=mat_lip, bevel=0.03, subsurf=1)
ll_mesh.parent = lower_lip_pivot

# Răng cửa dưới (world x = -1.21, hơi lùi sau răng trên 0.03 chuẩn khớp cắn tự nhiên; mép trên world z = -0.02)
for idx, yy in enumerate([-0.21, -0.07, 0.07, 0.21]):
    t = make_tooth(f'LTooth_{idx}', (-1.61, yy, -0.06), (0.085, 0.115, 0.20), mat_tooth)
    t.parent = jaw_pivot

# Vòm dưới khoang miệng (Lợi dưới + Sàn khoang miệng + Cằm nối liền mạch)
lower_floor = make_profile('LowerFloor', [
    (-1.76, -0.14), (-1.84, -0.36), (-1.70, -0.60), (-1.20, -0.74),
    (-0.42, -0.74), (-0.28, -0.58), (-0.98, -0.54), (-1.54, -0.24)
], depth=0.64, y_offset=-0.32, mat=mat_skin, bevel=0.03, subsurf=1)
lower_floor.parent = jaw_pivot

lower_gum = make_profile('LowerGum', [
    (-1.68, -0.14), (-1.54, -0.14), (-1.50, -0.34), (-1.68, -0.30)
], depth=0.58, y_offset=-0.29, mat=mat_gum, bevel=0.018, subsurf=1)
lower_gum.parent = jaw_pivot

# Thành trước cổ (nối từ dưới cằm xuống khí quản, cố định để không bị hở cổ khi mở hàm)
neck_front = [
    (-0.32, -0.76), (0.16, -0.78), (0.16, -1.62), (-0.18, -1.62), (-0.22, -1.00)
]
make_profile('NeckFront', neck_front, depth=0.64, y_offset=0.11, mat=mat_skin, bevel=0.03, subsurf=1)

# 7. LƯỠI 3D LIỀN MẠCH (28 lát từ gốc họng (0.34, -0.78) tới đầu lưỡi (-1.04, -0.06))
# Nằm gọn trong khoang miệng giữa vòm trên và vòm dưới!
tongue_pts = []
tongue_rads = []
N_T = 28
for i in range(N_T):
    u = i / (N_T - 1)  # 0 = gốc lưỡi ở họng, 1 = đầu lưỡi
    x = 0.34 * (1 - u) + (-1.04) * u
    z = -0.78 * (1 - u) ** 2 + (-0.08) * (2 * u * (1 - u)) + (-0.06) * (u ** 2)
    rad = 0.21 * (1 - 0.64 * (u ** 1.65))
    tongue_pts.append((x, z))
    tongue_rads.append(rad)
make_tube('TongueMesh', tongue_pts, tongue_rads, segs=20, y_center=0.43, scale_y=1.45, mat=mat_tongue)

# 8. KHÍ QUẢN & CUỐNG HỌNG / DÂY THANH QUẢN (VocalFoldsPivot tại (0.41, 0.43, -1.18))
make_tube('Trachea', [(0.41, -0.82), (0.41, -1.18), (0.41, -1.60)], [0.22, 0.23, 0.22], segs=20, y_center=0.43, scale_y=1.05, mat=mat_trach)

vf_pivot = bpy.data.objects.new('VocalFoldsPivot', None)
vf_pivot.location = (0.41, 0.43, -1.18)
bpy.context.collection.objects.link(vf_pivot)

for side, dy in [('L', -0.065), ('R', 0.065)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.052, depth=0.34, location=(0.0, dy, 0.0), rotation=(0.0, math.pi / 2, 0.0))
    band = bpy.context.active_object
    band.name = f'VocalCord_{side}'
    band.scale = (1.0, 0.72, 0.62)
    bpy.ops.object.transform_apply(scale=True)
    band.data.materials.append(mat_vocal)
    smooth_obj(band, subsurf=0)
    band.parent = vf_pivot

# Xuất GLB chuẩn glTF 2.0 (Y-up tự động cho Three.js)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_yup=True,
    export_materials='EXPORT',
    export_normals=True,
    export_apply=True,
)
print('IPA_3D_GLB_V2_OK:', OUT, os.path.getsize(OUT), 'bytes')
