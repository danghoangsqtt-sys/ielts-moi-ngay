# Dựng mô hình 3D mặt cắt khoang miệng - họng - mũi cho Phòng Lab IPA 3D (v1.59.0) bằng Blender.
# Chạy: blender -b --factory-startup -P tools/blender/build_ipa_glb.py -- assets/ipa/vocal_tract.glb
# Hệ tọa độ Blender: -X = mặt/môi/răng trước, +X = họng/sau gáy, +Z = trên (mũi/vòm), -Z = dưới (cằm/khí quản).
# Khi xuất glTF sang Three.js: +Z Blender -> +Y Three.js, +Y Blender -> -Z Three.js.
import bpy
import bmesh
import math
import sys
import os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

MAT_CACHE = {}
def get_mat(name, hex_color, rough=0.55, metal=0.0, emit=0.0, alpha=1.0):
    if name in MAT_CACHE:
        return MAT_CACHE[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    r = ((hex_color >> 16) & 255) / 255.0
    g = ((hex_color >> 8) & 255) / 255.0
    b = (hex_color & 255) / 255.0
    lin = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    col = (lin(r), lin(g), lin(b), 1.0)
    bsdf.inputs['Base Color'].default_value = col
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit > 0 and 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = col
        bsdf.inputs['Emission Strength'].default_value = emit
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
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

def make_extruded_profile(name, pts_xz, depth=0.85, y_offset=0.0, mat=None, bevel=0.04, subsurf=1):
    """Tạo khối 3D từ đường viền 2D trên mặt phẳng XZ, đùn theo trục +Y (phía sau mặt cắt)."""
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

def make_tube_along(name, pts_xz, radii, segs=18, y_center=0.42, scale_y=1.0, mat=None):
    """Tạo ống 3D mượt dọc theo chuỗi điểm XZ với bán kính thay đổi."""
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
            vx = x + nx * ca * rad
            vz = z + nz * ca * rad
            vy = y_center + sa * rad * scale_y
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new((r0[s], r0[s2], r1[s2], r1[s]))
    # Đóng 2 đầu mượt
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
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.025, segments=3, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.materials.append(mat)
    smooth_obj(obj, subsurf=1)
    return obj

# ===== BẢNG VẬT LIỆU GIẢI PHẪU SẠCH (PHONG CÁCH Y KHOA HIỆN ĐẠI) =====
mat_skin   = get_mat('Skin', 0xebd7c8, rough=0.68)
mat_cavity = get_mat('Cavity', 0x6b3a44, rough=0.78)
mat_palate = get_mat('Palate', 0xe59a96, rough=0.52)
mat_velum  = get_mat('Velum', 0xd97d82, rough=0.48)
mat_lip    = get_mat('Lip', 0xd46f6a, rough=0.42)
mat_tooth  = get_mat('Tooth', 0xfafaf8, rough=0.18)
mat_gum    = get_mat('Gum', 0xd87f80, rough=0.50)
mat_tongue = get_mat('Tongue', 0xe05d68, rough=0.40)
mat_trach  = get_mat('Trachea', 0xc9b4b8, rough=0.60)
mat_vocal  = get_mat('VocalFolds', 0x9aa4b2, rough=0.35)

# 1. VỎ ĐẦU MẶT CẮT NGANG (phần nền phía sau + viền trán, mũi, gáy)
head_profile = [
    (-1.42, 0.42), (-1.45, 0.56), (-1.78, 0.64), (-1.82, 0.78),
    (-1.54, 1.18), (-1.48, 1.56), (-1.10, 1.92), (-0.20, 2.02),
    (0.85, 1.88), (1.42, 1.35), (1.48, 0.50), (1.28, -0.40),
    (1.18, -1.65), (0.65, -1.65), (0.68, -0.45), (0.72, 0.35),
    (0.56, 0.78), (0.15, 0.92), (-0.55, 0.96), (-1.15, 0.85),
    (-1.38, 0.68)
]
make_extruded_profile('HeadShell', head_profile, depth=0.72, y_offset=0.18, mat=mat_skin, bevel=0.04, subsurf=1)

# Nền khoang miệng & họng phía sau (tạo chiều sâu tương phản cho lưỡi, răng và luồng khí)
cavity_profile = [
    (-1.32, 0.40), (-1.30, 0.85), (-0.75, 1.18), (0.05, 1.24),
    (0.68, 1.02), (0.86, 0.42), (0.82, -1.55), (0.12, -1.55),
    (0.08, -0.62), (-0.58, -0.66), (-1.22, -0.46)
]
make_extruded_profile('CavityBack', cavity_profile, depth=0.14, y_offset=0.78, mat=mat_cavity, bevel=0.01, subsurf=0)

# 2. VÒM MIỆNG CỨNG & LỢI (Hard Palate + Alveolar Ridge rõ nét ngay sau răng trên)
palate_pts = [
    (-1.26, 0.34), (-1.16, 0.54), (-0.98, 0.68), (-0.65, 0.80),
    (-0.22, 0.82), (0.12, 0.72), (0.14, 0.86), (-0.30, 0.96),
    (-0.88, 0.92), (-1.28, 0.62)
]
make_extruded_profile('HardPalate', palate_pts, depth=0.74, y_offset=0.08, mat=mat_palate, bevel=0.03, subsurf=1)

# 3. NGẠC MỀM (Velum — khớp xoay tại (0.12, 0.44, 0.74) để đóng/mở đường lên khoang mũi)
velum_pivot = bpy.data.objects.new('VelumPivot', None)
velum_pivot.location = (0.12, 0.44, 0.74)
bpy.context.collection.objects.link(velum_pivot)
velum_pts = [
    (0.0, 0.04), (0.28, -0.02), (0.50, -0.18), (0.54, -0.34),
    (0.42, -0.38), (0.24, -0.18), (-0.02, -0.08)
]
velum = make_extruded_profile('Velum', velum_pts, depth=0.64, y_offset=-0.32, mat=mat_velum, bevel=0.025, subsurf=1)
velum.parent = velum_pivot

# 4. RĂNG CỬA TRÊN & MÔI TRÊN
upper_teeth_grp = bpy.data.objects.new('UpperTeeth', None)
bpy.context.collection.objects.link(upper_teeth_grp)
for idx, yy in enumerate([0.18, 0.34, 0.50, 0.66]):
    t = make_tooth(f'UTooth_{idx}', (-1.24, yy, 0.24), (0.11, 0.14, 0.24), mat_tooth)
    t.parent = upper_teeth_grp

upper_lip = make_tube_along('UpperLip', [(-1.46, 0.30), (-1.36, 0.36), (-1.32, 0.22)], [0.11, 0.12, 0.10], segs=16, y_center=0.42, scale_y=3.1, mat=mat_lip)
upper_lip.name = 'UpperLip'

# 5. HÀM DƯỚI (LowerJawPivot khớp bản lề tại (0.45, 0.42, -0.05) gồm Răng dưới, Môi dưới, Cằm)
jaw_pivot = bpy.data.objects.new('LowerJawPivot', None)
jaw_pivot.location = (0.45, 0.42, -0.05)
bpy.context.collection.objects.link(jaw_pivot)

for idx, yy in enumerate([-0.24, -0.08, 0.08, 0.24]):
    t = make_tooth(f'LTooth_{idx}', (-1.65, yy, -0.12), (0.10, 0.13, 0.21), mat_tooth)
    t.parent = jaw_pivot

lower_lip = make_tube_along('LowerLip', [(-1.86, -0.08), (-1.78, -0.16), (-1.70, -0.04)], [0.11, 0.12, 0.09], segs=16, y_center=0.0, scale_y=3.1, mat=mat_lip)
lower_lip.parent = jaw_pivot

chin_pts = [
    (-1.84, -0.22), (-1.82, -0.52), (-1.52, -0.68), (-0.88, -0.64),
    (-0.22, -0.54), (-0.24, -0.34), (-0.98, -0.40), (-1.62, -0.36)
]
chin = make_extruded_profile('ChinShell', chin_pts, depth=0.72, y_offset=-0.34, mat=mat_skin, bevel=0.04, subsurf=1)
chin.parent = jaw_pivot

# 6. LƯỠI 3D LIỀN MẠCH (24 lát dọc theo trục X từ gốc họng +0.46 tới đầu lưỡi -1.10 để biến hình mượt trong Three.js)
tongue_pts = []
tongue_rads = []
N_T = 24
for i in range(N_T):
    u = i / (N_T - 1)  # 0 = gốc lưỡi (+0.44, -0.78), 1 = đầu lưỡi (-1.05, 0.02)
    x = 0.44 * (1 - u) + (-1.05) * u
    z = -0.78 * (1 - u) ** 2 + 0.04 * (2 * u * (1 - u)) + 0.02 * (u ** 2)
    # Gốc dày, thân rộng, đầu lưỡi thon gọn tự nhiên
    rad = 0.22 * (1 - 0.58 * (u ** 1.7))
    tongue_pts.append((x, z))
    tongue_rads.append(rad)
tongue_mesh = make_tube_along('TongueMesh', tongue_pts, tongue_rads, segs=18, y_center=0.42, scale_y=1.65, mat=mat_tongue)

# 7. KHÍ QUẢN & CUỐNG HỌNG / DÂY THANH QUẢN (VocalFolds tại (0.46, 0.42, -1.16))
trachea_pts = [(0.48, -0.82), (0.48, -1.18), (0.48, -1.58)]
make_tube_along('Trachea', trachea_pts, [0.24, 0.25, 0.24], segs=20, y_center=0.42, scale_y=1.1, mat=mat_trach)

# Cặp dây thanh quản nổi bật ở giữa cuống họng (Three.js sẽ làm phát sáng đỏ cam + rung lắc khi voiced=true)
vf_pivot = bpy.data.objects.new('VocalFoldsPivot', None)
vf_pivot.location = (0.46, 0.42, -1.16)
bpy.context.collection.objects.link(vf_pivot)

for side, dy in [('L', -0.07), ('R', 0.07)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.055, depth=0.38, location=(0.0, dy, 0.0), rotation=(0.0, math.pi / 2, 0.0))
    band = bpy.context.active_object
    band.name = f'VocalCord_{side}'
    band.scale = (1.0, 0.75, 0.65)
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
print('IPA_3D_GLB_OK:', OUT, os.path.getsize(OUT), 'bytes')
