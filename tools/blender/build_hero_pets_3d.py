# Sinh bộ mô hình 3D Low-Poly Nhân vật Huấn luyện viên & 3 Linh Thú (Quang Khuyển, Hỏa Hồ, Thủy Long) bằng Blender
# Xuất chuẩn glTF Binary (.glb, Y-Up, PBR Principled BSDF) tương thích trực tiếp với CẢ Three.js (Web) lẫn Unity (glTFast).
# Chạy: blender -b --factory-startup -P tools/blender/build_hero_pets_3d.py -- assets/w3d/
import bpy, sys, os, math

out_dir = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'assets/w3d'
os.makedirs(out_dir, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, rgba, rough=0.62, metal=0.08, emit=(0, 0, 0, 1), emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        if 'Emission Color' in bsdf.inputs:
            bsdf.inputs['Emission Color'].default_value = emit
            bsdf.inputs['Emission Strength'].default_value = emit_str
    return m

def sphere(loc, r, mat, scale=(1, 1, 1), segs=12, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return o

def cyl(loc, r1, r2, depth, mat, rot=(0, 0, 0), verts=8):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r1, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o

def cone(loc, r1, r2, depth, mat, rot=(0, 0, 0), verts=6):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o

def box(loc, size, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return o

def export_glb(filename):
    fp = os.path.join(out_dir, filename)
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_materials='EXPORT', export_yup=True)
    print('Exported:', fp)

# 1. NHÂN VẬT CHÍNH CHIBI TRAINER (hero_trainer_3d.glb)
reset()
m_skin  = make_mat('skin',  (1.00, 0.84, 0.70, 1.0))
m_tunic = make_mat('tunic', (0.94, 0.27, 0.27, 1.0))
m_trim  = make_mat('trim',  (0.98, 0.80, 0.08, 1.0), rough=0.35, metal=0.25)
m_pants = make_mat('pants', (0.12, 0.23, 0.37, 1.0))
m_pack  = make_mat('pack',  (0.57, 0.25, 0.05, 1.0))
m_dark  = make_mat('eye',   (0.07, 0.09, 0.15, 1.0), rough=0.2)
cyl((0, 0, 0.72), 0.30, 0.34, 0.56, m_tunic)
box((0, -0.28, 0.76), (0.38, 0.22, 0.42), m_pack)
sphere((0, 0, 1.32), 0.36, m_skin)
sphere((0, 0, 1.40), 0.38, m_tunic, scale=(1.02, 1.02, 0.65))
box((0, 0.32, 1.42), (0.44, 0.30, 0.06), m_trim)
for sx in (-0.13, 0.13):
    sphere((sx, 0.33, 1.30), 0.055, m_dark)
    cyl((sx * 2.8, 0, 0.76), 0.09, 0.08, 0.38, m_tunic)
    cyl((sx * 1.15, 0, 0.26), 0.10, 0.09, 0.36, m_pants)
export_glb('hero_trainer_3d.glb')

# 2. LINH THÚ #1: QUANG KHUYỂN SHIBA 3D (pet_shiba_3d.glb)
reset()
m_fur   = make_mat('shiba_fur',   (0.96, 0.62, 0.04, 1.0))
m_cream = make_mat('shiba_cream', (0.99, 0.95, 0.78, 1.0))
m_red   = make_mat('shiba_scarf', (0.94, 0.27, 0.27, 1.0))
m_dark  = make_mat('shiba_eye',   (0.12, 0.16, 0.22, 1.0), rough=0.2)
box((0, 0, 0.46), (0.56, 0.84, 0.44), m_fur)
box((0, 0.02, 0.32), (0.46, 0.72, 0.20), m_cream)
cyl((0, 0.30, 0.64), 0.29, 0.31, 0.12, m_red)
sphere((0, 0.38, 0.86), 0.32, m_fur)
box((0, 0.64, 0.79), (0.26, 0.24, 0.18), m_cream)
for sx in (-0.14, 0.14):
    sphere((sx, 0.66, 0.91), 0.048, m_dark)
    cone((sx * 1.45, 0.38, 1.16), 0.11, 0.01, 0.24, m_fur)
for lx, ly in ((-0.18, 0.26), (0.18, 0.26), (-0.18, -0.26), (0.18, -0.26)):
    cyl((lx, ly, 0.16), 0.08, 0.075, 0.30, m_fur)
export_glb('pet_shiba_3d.glb')

# 3. LINH THÚ #2: HỎA HỒ 3D (pet_firefox_3d.glb)
reset()
m_coat  = make_mat('fox_coat',  (0.98, 0.45, 0.09, 1.0))
m_ruby  = make_mat('fox_ruby',  (0.86, 0.15, 0.15, 1.0))
m_flame = make_mat('fox_flame', (0.99, 0.94, 0.54, 1.0), emit=(0.98, 0.45, 0.09, 1.0), emit_str=1.2)
m_dark  = make_mat('fox_eye',   (0.12, 0.16, 0.22, 1.0), rough=0.2)
sphere((0, 0, 0.45), 0.36, m_coat, scale=(0.85, 1.32, 0.78))
sphere((0, 0.36, 0.84), 0.29, m_coat)
cone((0, 0.62, 0.79), 0.13, 0.02, 0.28, m_coat, rot=(-math.pi / 2, 0, 0))
cone((0, -0.58, 0.74), 0.22, 0.04, 0.62, m_ruby, rot=(0.95, 0, 0))
sphere((0, -0.82, 0.96), 0.18, m_flame)
for sx in (-0.13, 0.13):
    sphere((sx, 0.61, 0.88), 0.045, m_dark)
    cone((sx * 1.5, 0.34, 1.16), 0.11, 0.01, 0.34, m_ruby)
for lx, ly in ((-0.17, 0.24), (0.17, 0.24), (-0.17, -0.24), (0.17, -0.24)):
    cyl((lx, ly, 0.14), 0.075, 0.065, 0.28, m_ruby)
export_glb('pet_firefox_3d.glb')

# 4. LINH THÚ #3: THỦY LONG 3D (pet_waterdragon_3d.glb)
reset()
m_aqua  = make_mat('drg_aqua',  (0.05, 0.65, 0.91, 1.0))
m_belly = make_mat('drg_belly', (0.88, 0.95, 0.99, 1.0))
m_fin   = make_mat('drg_fin',   (0.18, 0.83, 0.75, 1.0), emit=(0.05, 0.58, 0.53, 1.0), emit_str=0.4)
m_horn  = make_mat('drg_horn',  (0.99, 0.88, 0.28, 1.0))
m_dark  = make_mat('drg_eye',   (0.06, 0.09, 0.16, 1.0), rough=0.2)
sphere((0, 0, 0.50), 0.36, m_aqua, scale=(0.92, 0.95, 1.15))
sphere((0, 0.18, 0.46), 0.29, m_belly, scale=(0.85, 0.65, 1.05))
sphere((0, 0.14, 1.02), 0.31, m_aqua)
box((0, 0.40, 0.96), (0.28, 0.22, 0.16), m_aqua)
cone((0, -0.56, 0.40), 0.16, 0.03, 0.64, m_aqua, rot=(1.25, 0, 0))
for sx in (-1, 1):
    sphere((sx * 0.13, 0.41, 1.06), 0.05, m_dark)
    cone((sx * 0.15, 0.12, 1.32), 0.065, 0.01, 0.22, m_horn)
    box((sx * 0.50, -0.20, 0.72), (0.46, 0.05, 0.28), m_fin)
    box((sx * 0.16, 0.06, 0.08), (0.16, 0.24, 0.14), m_aqua)
export_glb('pet_waterdragon_3d.glb')
