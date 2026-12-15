# Dựng nhân vật 3D Bậc 0 (Tân binh — hero_t0.glb) bằng Blender 5.3 theo docs/prompts/nhan-vat-3d.md.
# Gắn trực tiếp lên bộ xương KayKit Rig từ assets/w3d/rogue.glb để dùng chung toàn bộ 19 hoạt ảnh trong anims.glb
# và hệ thống gắn vũ khí vào xương handslot.r / handslot.l!
# Chạy: blender -b --factory-startup -P tools/blender/build_hero_glb.py -- <face_tex.png> <out_glb> [render_out.png]
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
FACE_TEX = argv[0]
OUT_GLB = argv[1]
RENDER_OUT = argv[2] if len(argv) > 2 else None
ROGUE_GLB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'w3d', 'rogue.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ROGUE_GLB)

# Giữ lại bộ xương Rig chuẩn, xoá toàn bộ lưới KayKit cũ
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
for o in list(bpy.data.objects):
    if o != arm:
        bpy.data.objects.remove(o, do_unlink=True)
if arm.animation_data:
    arm.animation_data.action = None
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)

# ---- Vật liệu toon/stylized sạch (1 màu gốc + roughness chuẩn cho điện thoại) ----
MATS = {}
def srgb_to_lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

def mk_mat(name, hexc, rough=0.72, metal=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*srgb_to_lin(hexc), 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.28
    MATS[name] = m
    return m

def mk_face_mat(tex_path):
    m = bpy.data.materials.new('Hero_Face')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.78
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.18
    tex = nt.nodes.new('ShaderNodeTexImage')
    img = bpy.data.images.load(tex_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return m

M_SKIN = mk_mat('Hero_Skin', '#fbe0c8', 0.78)
M_FACE = mk_face_mat(FACE_TEX)
M_HAIR = mk_mat('Hero_Hair', '#1e2538', 0.55)
M_HOODIE = mk_mat('Hero_Hoodie', '#8e95a3', 0.85)
M_HOODIE_DARK = mk_mat('Hero_HoodieDark', '#626978', 0.88)
M_WHITE = mk_mat('Hero_White', '#f4f6fa', 0.80)
M_JEANS = mk_mat('Hero_Jeans', '#3d5580', 0.88)
M_JEANS_CUFF = mk_mat('Hero_JeansCuff', '#2c3f63', 0.90)
M_SHOE_NAVY = mk_mat('Hero_ShoeNavy', '#25324d', 0.72)
M_SOLE = mk_mat('Hero_Sole', '#eef0f4', 0.65)
M_PACK = mk_mat('Hero_Backpack', '#8c5e3c', 0.84)
M_PACK_DARK = mk_mat('Hero_PackDark', '#5c3c24', 0.86)
M_BRASS = mk_mat('Hero_Brass', '#d9a441', 0.35, 0.75)
M_PENCIL_ORG = mk_mat('Hero_PencilOrange', '#f59e0b', 0.48)
M_PENCIL_WOOD = mk_mat('Hero_PencilWood', '#e8c49a', 0.75)
M_PENCIL_LEAD = mk_mat('Hero_PencilLead', '#232733', 0.5)
M_PENCIL_PINK = mk_mat('Hero_PencilPink', '#f28b99', 0.72)
M_PENCIL_METAL = mk_mat('Hero_PencilMetal', '#d1d5db', 0.3, 0.85)

# Danh sách các mảnh mesh + quy tắc gán trọng số xương
PARTS = []  # (obj, weight_fn)

def add_part(obj, mat, weight_fn, smooth=True, subdiv=0):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if subdiv > 0:
        mod = obj.modifiers.new('Sub', 'SUBSURF')
        mod.levels = subdiv
        mod.render_levels = subdiv
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if smooth:
        bpy.ops.object.shade_smooth()
    PARTS.append((obj, weight_fn))
    return obj

def w_const(bone):
    return lambda co: {bone: 1.0}

def w_blend_z(b0, z0, b1, z1):
    def fn(co):
        t = max(0.0, min(1.0, (co.z - z0) / max(1e-5, z1 - z0)))
        if t <= 0.001: return {b0: 1.0}
        if t >= 0.999: return {b1: 1.0}
        return {b0: 1.0 - t, b1: t}
    return fn

def w_blend_x(b0, x0, b1, x1):
    def fn(co):
        t = max(0.0, min(1.0, (co.x - x0) / max(1e-5, x1 - x0)))
        if t <= 0.001: return {b0: 1.0}
        if t >= 0.999: return {b1: 1.0}
        return {b0: 1.0 - t, b1: t}
    return fn

# Helper: tạo ống/lọn uốn cong theo danh sách điểm [(x,y,z), ...] + bán kính [(rx,ry), ...]
def make_tube(name, pts, radii, segs=10, cap_start=True, cap_end=True):
    bm = bmesh.new()
    rings = []
    n = len(pts)
    for i, (p, (rx, ry)) in enumerate(zip(pts, radii)):
        P = Vector(p)
        if i == 0:
            tan = (Vector(pts[1]) - P).normalized()
        elif i == n - 1:
            tan = (P - Vector(pts[-2])).normalized()
        else:
            tan = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tan.z) < 0.92 else Vector((0, -1, 0))
        side = tan.cross(up).normalized()
        norm = side.cross(tan).normalized()
        ring = []
        for j in range(segs):
            a = (j / segs) * math.tau
            v = P + side * (math.cos(a) * rx) + norm * (math.sin(a) * ry)
            ring.append(bm.verts.new(v))
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(segs):
            jn = (j + 1) % segs
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    if cap_start:
        bm.faces.new(list(reversed(rings[0])))
    if cap_end:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o

# =========================================================================
# 1. ĐẦU ANIME CHIBI + KHUÔN MẶT UV + TAI + CỔ (gắn xương 'head')
# =========================================================================
HEAD_C = Vector((0.0, -0.01, 1.50))
bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.222, location=HEAD_C)
head_obj = bpy.context.active_object
head_obj.name = 'Hero_Head'
# Lưu ý: v.co của UV sphere mới tạo đang ở hệ toạ độ cục bộ (tâm 0,0,0)!
for v in head_obj.data.vertices:
    p = v.co.copy()
    p.z *= 1.05
    if p.z < 0:
        t = min(1.0, abs(p.z) / 0.23)
        p.x *= (1.0 - 0.24 * (t ** 1.3))
        p.y *= (1.0 - 0.14 * (t ** 1.2))
        if p.y < 0:
            p.y += 0.025 * (t ** 1.5)
    # Mũi anime nhỏ nhắn ở giữa mặt trước (-Y)
    if p.y < -0.15 and abs(p.x) < 0.026 and -0.048 < p.z < 0.012:
        nx = 1.0 - abs(p.x) / 0.026
        nz = 1.0 - abs(p.z + 0.018) / 0.03
        p.y -= 0.016 * max(0.0, nx * nz)
    v.co = p

# Ghi đè trực tiếp UVMap đang active của quả cầu -> hiển thị đủ 2 mắt, chân mày, cười & vết sẹo!
uv_layer = head_obj.data.uv_layers.active or head_obj.data.uv_layers.new(name='UVMap')
for poly in head_obj.data.polygons:
    for li in poly.loop_indices:
        vi = head_obj.data.loops[li].vertex_index
        p = head_obj.data.vertices[vi].co
        if p.y < -0.02:
            # Mẫu số lớn hơn -> ảnh mặt phóng to hơn trên đầu -> đôi mắt anime to biểu cảm đúng tỷ lệ Genshin!
            u = 0.5 + (p.x / 0.56)
            v_uv = 0.44 + (p.z / 0.58)
            u = max(0.03, min(0.97, u))
            v_uv = max(0.03, min(0.97, v_uv))
        else:
            u, v_uv = 0.05, 0.95
        uv_layer.data[li].uv = (u, v_uv)
add_part(head_obj, M_FACE, w_const('head'), smooth=True)

# Hai tai nhỏ hai bên đầu
for sx in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.042, location=(sx * 0.212, 0.005, 1.48))
    ear = bpy.context.active_object
    ear.scale = (0.45, 0.72, 1.08)
    add_part(ear, M_SKIN, w_const('head'), smooth=True)

# Cổ gọn nối đầu với cổ áo hoodie
neck = make_tube('Hero_Neck', [(0, 0.0, 1.21), (0, 0.0, 1.32)], [(0.068, 0.068), (0.064, 0.064)], segs=14)
add_part(neck, M_SKIN, w_blend_z('chest', 1.22, 'head', 1.31), smooth=True)

# =========================================================================
# 2. TÓC ANIME ĐEN DỰNG PHỒNG ÔM SỌ + MÁI LỆCH + CHỎM NHỌN (khớp hero-01.webp)
# =========================================================================
DZ = -0.06  # khớp với HEAD_C.z = 1.50
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.244, location=(0.0, 0.015, 1.605 + DZ))
hcap = bpy.context.active_object
for v in hcap.data.vertices:
    p = v.co.copy()
    p.z *= 1.04
    if p.y < -0.04 and p.z < 0.05:
        p.y += 0.12
        p.z += 0.04
    v.co = p
add_part(hcap, M_HAIR, w_const('head'), smooth=True)

def hair_strand(name, pts, w0, t0):
    pts = [(x, y, z + DZ) for (x, y, z) in pts]
    radii = []
    n = len(pts)
    for i in range(n):
        f = i / max(1, n - 1)
        taper = (1.0 - f) ** 0.68 * (0.9 + 0.2 * math.sin(math.pi * min(1.0, f * 1.2)))
        radii.append((max(0.005, w0 * taper), max(0.004, t0 * taper)))
    o = make_tube(name, pts, radii, segs=8, cap_start=True, cap_end=True)
    return add_part(o, M_HAIR, w_const('head'), smooth=True)

# 9 lọn mái ôm sát trán, rủ lệch mềm (không che mắt anime)
bang_specs = [
    (-0.18, 0.015, 1.57), (-0.13, 0.025, 1.61), (-0.08, 0.035, 1.63),
    (-0.02, 0.040, 1.62), (0.04, 0.040, 1.63), (0.10, 0.035, 1.61),
    (0.15, 0.025, 1.58), (0.19, 0.015, 1.55), (-0.04, 0.030, 1.65),
]
for i, (bx, sw, tip_z) in enumerate(bang_specs):
    pts = [
        (bx * 0.6, -0.02, 1.80),
        (bx * 0.90 + sw * 0.3, -0.182, 1.74),
        (bx + sw * 0.7, -0.218, 1.67),
        (bx + sw, -0.208, tip_z),
    ]
    hair_strand(f'Hair_Bang_{i}', pts, 0.056, 0.026)

# Tóc mai hai bên dày ôm má
for s in (-1, 1):
    hair_strand(f'Hair_SideA_{s}', [(s*0.16, -0.03, 1.76), (s*0.232, -0.09, 1.64), (s*0.23, -0.10, 1.52), (s*0.19, -0.105, 1.43)], 0.048, 0.024)
    hair_strand(f'Hair_SideB_{s}', [(s*0.19, 0.04, 1.75), (s*0.248, 0.02, 1.62), (s*0.242, 0.015, 1.50), (s*0.215, 0.03, 1.42)], 0.054, 0.028)

# 8 chỏm tóc dựng dày ôm đỉnh đầu (tự nhiên như hero-01.webp)
spikes = [
    (-0.18, -0.04, 1.83, -0.08, 0.04), (-0.08, -0.04, 1.89, -0.04, 0.06),
    (0.03, -0.04, 1.90, 0.03, 0.05), (0.15, -0.02, 1.85, 0.09, 0.05),
    (-0.22, 0.06, 1.77, -0.09, 0.06), (0.21, 0.06, 1.79, 0.09, 0.06),
    (-0.09, 0.10, 1.86, -0.04, 0.09), (0.09, 0.10, 1.86, 0.05, 0.09),
]
for i, (sx, sy, sz, lx, ly) in enumerate(spikes):
    pts = [
        (sx * 0.42, sy * 0.42 + 0.02, 1.74),
        (sx * 0.85 + lx * 0.4, sy * 0.85 + ly * 0.4, (1.74 + sz) * 0.52),
        (sx + lx, sy + ly, sz),
    ]
    hair_strand(f'Hair_Spike_{i}', pts, 0.078, 0.042)

# 9 lọn tóc sau gáy dày mượt ôm gáy
for i in range(9):
    t = -1.0 + i * 0.25
    x = t * 0.19
    pts = [
        (x * 0.65, 0.10, 1.76),
        (x * 0.98, 0.232, 1.64),
        (x * 1.06, 0.242, 1.50),
        (x * 1.12 + (0.015 if t >= 0 else -0.015), 0.212, 1.39 + (0.015 if i % 2 else -0.015)),
    ]
    hair_strand(f'Hair_Back_{i}', pts, 0.066, 0.034)

# =========================================================================
# 3. BÚT CHÌ CAM GÀI SAU TAI PHẢI (-X) — CHI TIẾT ĐẶC TRƯNG NHÂN VẬT!
# =========================================================================
p_dir = Vector((-0.09, -0.82, 0.56)).normalized()
p_mid = Vector((-0.246, -0.015, 1.605 + DZ))
p_shaft = make_tube('Pencil_Shaft', [p_mid - p_dir * 0.085, p_mid + p_dir * 0.09], [(0.013, 0.013), (0.013, 0.013)], segs=6)
add_part(p_shaft, M_PENCIL_ORG, w_const('head'), smooth=False)
p_wood = make_tube('Pencil_Wood', [p_mid + p_dir * 0.09, p_mid + p_dir * 0.132], [(0.013, 0.013), (0.004, 0.004)], segs=6)
add_part(p_wood, M_PENCIL_WOOD, w_const('head'), smooth=False)
p_lead = make_tube('Pencil_Lead', [p_mid + p_dir * 0.132, p_mid + p_dir * 0.152], [(0.004, 0.004), (0.001, 0.001)], segs=6)
add_part(p_lead, M_PENCIL_LEAD, w_const('head'), smooth=False)
p_fer = make_tube('Pencil_Ferrule', [p_mid - p_dir * 0.105, p_mid - p_dir * 0.085], [(0.0135, 0.0135), (0.0135, 0.0135)], segs=8)
add_part(p_fer, M_PENCIL_METAL, w_const('head'), smooth=False)
p_era = make_tube('Pencil_Eraser', [p_mid - p_dir * 0.13, p_mid - p_dir * 0.105], [(0.0125, 0.0125), (0.0125, 0.0125)], segs=8)
add_part(p_era, M_PENCIL_PINK, w_const('head'), smooth=True)

# =========================================================================
# 4. ÁO HOODIE XÁM + MŨ TRÙM CỔ + TÚI KANGAROO + DÂY RÚT + ÁO TRẮNG TRONG
# =========================================================================
# Thân hoodie thon gọn từ hông (Z=0.52) tới vai (Z=1.24)
torso_pts = [(0, 0, 0.54), (0, 0, 0.68), (0, 0, 0.88), (0, 0, 1.08), (0, 0, 1.22)]
torso_rad = [(0.195, 0.138), (0.188, 0.135), (0.182, 0.130), (0.210, 0.136), (0.178, 0.118)]
torso = make_tube('Hero_HoodieBody', torso_pts, torso_rad, segs=18)
def w_torso(co):
    if co.z < 0.62: return {'hips': 0.7, 'spine': 0.3}
    if co.z < 0.94: return {'spine': 1.0}
    if co.z < 1.04:
        t = (co.z - 0.94) / 0.10
        return {'spine': 1.0 - t, 'chest': t}
    return {'chest': 1.0}
add_part(torso, M_HOODIE, w_torso, smooth=True)

# Bo gấu áo hoodie xám đậm + vạt áo thun trắng lấp ló bên dưới
hem = make_tube('Hoodie_Hem', [(0, 0, 0.515), (0, 0, 0.565)], [(0.192, 0.136), (0.198, 0.140)], segs=18)
add_part(hem, M_HOODIE_DARK, w_const('hips'), smooth=True)
shirt_hem = make_tube('Shirt_Hem', [(0, 0, 0.485), (0, 0, 0.522)], [(0.186, 0.132), (0.188, 0.134)], segs=16)
add_part(shirt_hem, M_WHITE, w_const('hips'), smooth=True)

# Túi kangaroo phía trước bụng hoodie (rộng gọn, ôm sát thân áo)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.122, 0.645))
pocket = bpy.context.active_object
pocket.scale = (0.28, 0.045, 0.13)
add_part(pocket, M_HOODIE_DARK, w_const('spine'), smooth=True, subdiv=1)

# Mũ hoodie xếp quanh cổ & vai sau
bpy.ops.mesh.primitive_torus_add(major_radius=0.145, minor_radius=0.048, major_segments=20, minor_segments=10, location=(0.0, 0.032, 1.225), rotation=(0.32, 0, 0))
hood_collar = bpy.context.active_object
hood_collar.scale = (1.15, 1.18, 0.92)
add_part(hood_collar, M_HOODIE_DARK, w_const('chest'), smooth=True)

# Hai dây rút màu trắng trước ngực
for sx in (-1, 1):
    lace = make_tube(f'Hoodie_Lace_{sx}', [(sx*0.055, -0.118, 1.18), (sx*0.062, -0.145, 1.05), (sx*0.058, -0.142, 0.91)], [(0.009, 0.009), (0.008, 0.008), (0.009, 0.009)], segs=6)
    add_part(lace, M_WHITE, w_const('chest'), smooth=True)

# =========================================================================
# 5. HAI TAY ÁO HOODIE + BÀN TAY MỞ (KHÔNG CẦM VŨ KHÍ, GẮN KHỚP handslot.l/r)
# =========================================================================
for side, sx in (('l', 1.0), ('r', -1.0)):
    # Vai + tay trên + cẳng tay theo đúng trục xương KayKit Z=1.107
    arm_pts = [
        (sx * 0.17, 0.0, 1.115),
        (sx * 0.34, 0.0, 1.110),
        (sx * 0.46, 0.008, 1.107),
        (sx * 0.62, 0.004, 1.107),
        (sx * 0.72, 0.0, 1.107),
    ]
    arm_rad = [(0.088, 0.086), (0.074, 0.074), (0.066, 0.066), (0.060, 0.060), (0.052, 0.052)]
    sleeve = make_tube(f'Hero_Arm_{side}', arm_pts, arm_rad, segs=12)
    def mk_w_arm(s=side, sg=sx):
        def fn(co):
            ax = co.x * sg
            if ax < 0.24: return {'chest': 0.45, f'upperarm.{s}': 0.55}
            if ax < 0.41: return {f'upperarm.{s}': 1.0}
            if ax < 0.50:
                t = (ax - 0.41) / 0.09
                return {f'upperarm.{s}': 1.0 - t, f'lowerarm.{s}': t}
            return {f'lowerarm.{s}': 1.0}
        return fn
    add_part(sleeve, M_HOODIE, mk_w_arm(), smooth=True)

    # Bo cổ tay áo xám đậm
    cuff = make_tube(f'Hero_Cuff_{side}', [(sx * 0.69, 0, 1.107), (sx * 0.75, 0, 1.107)], [(0.055, 0.055), (0.048, 0.048)], segs=12)
    add_part(cuff, M_HOODIE_DARK, w_const(f'lowerarm.{side}'), smooth=True)

    # Bàn tay mở gọn gàng (lòng bàn tay + ngón cái + khối ngón tay mở)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.056, location=(sx * 0.815, 0.0, 1.104))
    palm = bpy.context.active_object
    palm.scale = (1.28, 0.82, 0.66)
    add_part(palm, M_SKIN, w_const(f'hand.{side}'), smooth=True)
    # Ngón cái
    thumb = make_tube(f'Hero_Thumb_{side}', [(sx*0.795, -0.02, 1.10), (sx*0.84, -0.062, 1.095)], [(0.018, 0.016), (0.013, 0.012)], segs=6)
    add_part(thumb, M_SKIN, w_const(f'hand.{side}'), smooth=True)

# =========================================================================
# 6. BA LÔ NÂU TRÊN LƯNG (ôm sát lưng áo hoodie, không tách rời)
# =========================================================================
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.185, 0.90))
pack = bpy.context.active_object
pack.scale = (0.31, 0.155, 0.37)
add_part(pack, M_PACK, w_blend_z('spine', 0.72, 'chest', 1.04), smooth=True, subdiv=2)

# Nắp trên ba lô & túi nhỏ ôm liền thân
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.195, 1.045))
flap = bpy.context.active_object
flap.scale = (0.32, 0.15, 0.105)
add_part(flap, M_PACK_DARK, w_const('chest'), smooth=True, subdiv=1)

bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.245, 0.80))
pouch = bpy.context.active_object
pouch.scale = (0.21, 0.055, 0.14)
add_part(pouch, M_PACK_DARK, w_const('spine'), smooth=True, subdiv=1)

# 2 khóa đồng + 2 quai ba lô ôm sát vai & ngực
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * 0.085, 0.268, 0.985))
    bk = bpy.context.active_object
    bk.scale = (0.030, 0.024, 0.042)
    add_part(bk, M_BRASS, w_const('chest'), smooth=False)
    strap = make_tube(f'Pack_Strap_{sx}', [
        (sx*0.10, 0.175, 1.07), (sx*0.142, 0.02, 1.195), (sx*0.145, -0.118, 1.11),
        (sx*0.152, -0.130, 0.92), (sx*0.155, 0.02, 0.79), (sx*0.105, 0.175, 0.76),
    ], [(0.024, 0.011)] * 6, segs=6)
    add_part(strap, M_PACK_DARK, w_blend_z('spine', 0.76, 'chest', 1.04), smooth=True)

# =========================================================================
# 7. QUẦN JEAN XANH & GIÀY THỂ THAO TRẮNG-NAVY (khớp chính xác xương chân KayKit)
# =========================================================================
# Khối hông quần jean (nối mượt giữa bo gấu áo và 2 ống quần)
bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.185, location=(0.0, 0.0, 0.48))
pelvis = bpy.context.active_object
pelvis.scale = (1.16, 0.78, 0.72)
add_part(pelvis, M_JEANS, w_const('hips'), smooth=True)

for side, sx in (('l', 1.0), ('r', -1.0)):
    lx = sx * 0.145
    leg_pts = [(sx * 0.115, 0.0, 0.50), (lx, -0.004, 0.39), (lx, -0.008, 0.29), (lx, 0.006, 0.19), (lx, 0.010, 0.10)]
    leg_rad = [(0.088, 0.088), (0.084, 0.084), (0.072, 0.072), (0.065, 0.065), (0.056, 0.056)]
    leg = make_tube(f'Hero_Leg_{side}', leg_pts, leg_rad, segs=14)
    def mk_w_leg(s=side):
        def fn(co):
            if co.z > 0.45: return {'hips': 0.35, f'upperleg.{s}': 0.65}
            if co.z > 0.33: return {f'upperleg.{s}': 1.0}
            if co.z > 0.25:
                t = (0.33 - co.z) / 0.08
                return {f'upperleg.{s}': 1.0 - t, f'lowerleg.{s}': t}
            return {f'lowerleg.{s}': 1.0}
        return fn
    add_part(leg, M_JEANS, mk_w_leg(), smooth=True)

    # Gấu quần jean xắn nhẹ trên cổ giày
    jcuff = make_tube(f'Hero_JeanCuff_{side}', [(lx, 0.010, 0.105), (lx, 0.010, 0.145)], [(0.064, 0.064), (0.064, 0.064)], segs=12)
    add_part(jcuff, M_JEANS_CUFF, w_const(f'lowerleg.{side}'), smooth=True)

    # Cổ chân tất trắng nối vào giày
    sock = make_tube(f'Hero_Sock_{side}', [(lx, 0.005, 0.07), (lx, 0.008, 0.12)], [(0.048, 0.052), (0.048, 0.052)], segs=10)
    add_part(sock, M_WHITE, w_const(f'foot.{side}'), smooth=True)

    # Giày thể thao (đế trắng phẳng chạm Z=0.0 + thân xanh navy + mũi trắng)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, -0.055, 0.024))
    sole = bpy.context.active_object
    sole.scale = (0.140, 0.285, 0.048)
    add_part(sole, M_SOLE, w_const(f'foot.{side}'), smooth=True, subdiv=1)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, -0.042, 0.078))
    shoe_up = bpy.context.active_object
    shoe_up.scale = (0.128, 0.235, 0.082)
    add_part(shoe_up, M_SHOE_NAVY, w_const(f'foot.{side}'), smooth=True, subdiv=1)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.065, location=(lx, -0.145, 0.058))
    toe_cap = bpy.context.active_object
    toe_cap.scale = (0.96, 1.12, 0.60)
    add_part(toe_cap, M_WHITE, w_const(f'toes.{side}'), smooth=True)

# =========================================================================
# 8. GÁN TRỌNG SỐ XƯƠNG, GỘP MESH SẠCH & XUẤT GLB
# =========================================================================
# Đưa toàn bộ mảnh về gốc toạ độ thế giới (0,0,0) trước khi gán trọng số và gộp!
for obj, wfn in PARTS:
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for v in obj.data.vertices:
        ws = wfn(v.co)
        for bname, w in ws.items():
            vg = obj.vertex_groups.get(bname) or obj.vertex_groups.new(name=bname)
            vg.add([v.index], w, 'REPLACE')

# Gộp toàn bộ thành 1 lưới duy nhất (tối ưu 1 draw call trên điện thoại!)
bpy.ops.object.select_all(action='DESELECT')
for obj, _ in PARTS:
    obj.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0][0]
bpy.ops.object.join()
hero = bpy.context.view_layer.objects.active
hero.name = 'Hero_T0_Mesh'
hero.data.name = 'Hero_T0_Mesh'
hero.location = (0, 0, 0)

# Kiểm tra chân chạm đúng mặt đất Z=0
min_z = min(v.co.z for v in hero.data.vertices)
max_z = max(v.co.z for v in hero.data.vertices)
if abs(min_z) > 0.002:
    for v in hero.data.vertices:
        v.co.z -= min_z
    max_z -= min_z

# Gắn Armature Modifier + parent vào Rig
hero.parent = arm
mod = hero.modifiers.new('Armature', 'ARMATURE')
mod.object = arm

# Đếm tam giác thực tế
deps = bpy.context.evaluated_depsgraph_get()
ev_me = hero.evaluated_get(deps).to_mesh()
ev_me.calc_loop_triangles()
tri_count = len(ev_me.loop_triangles)
hero.evaluated_get(deps).to_mesh_clear()
print(f'HERO_T0_STATS: tris={tri_count}, height={max_z:.3f}m, mats={len(hero.data.materials)}, bones={len(arm.data.bones)}')

# Xuất .glb chuẩn glTF 2.0
os.makedirs(os.path.dirname(os.path.abspath(OUT_GLB)), exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
hero.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    export_yup=True,
    export_apply=False,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_materials='EXPORT',
    export_image_format='AUTO',
    export_skins=True,
    export_animations=False,
    export_morph=False,
    export_cameras=False,
    export_lights=False,
    use_selection=True,
)
print('WROTE_GLB', OUT_GLB, os.path.getsize(OUT_GLB))

# =========================================================================
# 9. RENDER 4 GÓC NHÌN STUDIO (FRONT / 3-4 / SIDE / BACK) TRONG BLENDER EEVEE
# =========================================================================
if RENDER_OUT:
    # Đặt tư thế A-pose nhẹ tự nhiên cho ảnh xem trước (xoay trục X cục bộ của xương vai KayKit)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    for s, sg in (('l', 1), ('r', -1)):
        pb = arm.pose.bones.get(f'upperarm.{s}')
        if pb:
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (-0.75, 0.0, 0.0)
        pb2 = arm.pose.bones.get(f'lowerarm.{s}')
        if pb2:
            pb2.rotation_mode = 'XYZ'
            pb2.rotation_euler = (0.0, 0.0, sg * 0.15)
    bpy.ops.object.mode_set(mode='OBJECT')

    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 512
    scene.render.resolution_y = 768
    scene.render.film_transparent = False
    scene.view_settings.view_transform = 'Standard'

    # Nền studio xám lam dịu
    world = bpy.data.worlds.new('Studio')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.85, 0.89, 0.94, 1.0)
    bg.inputs['Strength'].default_value = 0.55

    # 3 đèn studio dịu để không cháy da mặt
    def add_light(name, kind, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
        ld = bpy.data.lights.new(name, type=kind)
        ld.energy = energy; ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc; lo.rotation_euler = rot
        bpy.context.collection.objects.link(lo)
    add_light('Key', 'SUN', (2, -4, 4), 1.65, (1.0, 0.97, 0.93), (0.85, 0.25, 0.45))
    add_light('Fill', 'AREA', (-2.5, -2.5, 2.0), 55, (0.88, 0.93, 1.0), (1.1, 0, -0.7))
    add_light('Rim', 'AREA', (1.8, 3.0, 2.6), 115, (0.78, 0.88, 1.0), (-1.1, 0, 2.6))

    # Đế tròn studio
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.65, depth=0.04, location=(0, 0, -0.02))
    ped = bpy.context.active_object
    ped.data.materials.append(mk_mat('Pedestal', '#cbd5e1', 0.6))

    # Camera Orthographic sạch không méo hình (đúng chuẩn turnaround sheet)
    cam_d = bpy.data.cameras.new('Cam')
    cam_d.type = 'ORTHO'
    cam_d.ortho_scale = 2.35
    cam = bpy.data.objects.new('Cam', cam_d)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    target = Vector((0, 0, 0.98))
    views = [
        ('front', Vector((0, -3.5, 1.02))),
        ('threeq', Vector((-2.1, -2.9, 1.10))),
        ('side', Vector((-3.5, 0.0, 1.02))),
        ('back', Vector((0, 3.5, 1.02))),
    ]
    out_dir = os.path.dirname(os.path.abspath(RENDER_OUT))
    os.makedirs(out_dir, exist_ok=True)
    for tag, pos in views:
        cam.location = pos
        direction = target - pos
        cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(out_dir, f'hero_t0_{tag}.png')
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        print('RENDERED', p)
