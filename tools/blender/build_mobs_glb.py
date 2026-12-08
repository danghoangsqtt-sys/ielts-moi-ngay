# Quái cho Thế giới 3D.
# 1) KayKit Skeletons (CC0, Kay Lousberg): 4 bộ xương người, chung bộ xương với nhân vật Adventurers,
#    xuất lưới + xương (không hoạt ảnh) và mobanims.glb chứa hoạt ảnh riêng của quái xương.
# 2) Sinh vật tự dựng bằng Blender (slime, dơi, cua, nhện): khối đơn giản, mỗi bộ phận cử động là 1 nút riêng
#    (cánh, càng, chân) để three.js làm hoạt ảnh bằng code. Mặt quay về -Y của Blender (= +Z trong three.js).
# Chạy: blender -b --factory-startup -P tools/blender/build_mobs_glb.py -- <thư mục Characters/gltf của Skeletons> <thư mục ra>
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
SKELS = ['Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'Skeleton_Mage']
KEEP = ['Walking_D_Skeletons', 'Skeletons_Awaken_Standing', 'Death_C_Skeletons', 'Taunt', 'Idle_Combat',
        'Unarmed_Melee_Attack_Punch_A', '1H_Melee_Attack_Slice_Horizontal', '2H_Melee_Attack_Chop', 'Spellcasting',
        '1H_Ranged_Shoot', 'Hit_B', '2H_Melee_Idle']

def common():
    return dict(export_format='GLB', export_yup=True, export_apply=False, export_texcoords=True, export_normals=True,
                export_tangents=False, export_materials='EXPORT', export_image_format='AUTO', export_skins=True,
                export_morph=False, export_cameras=False, export_lights=False, export_extras=False)

for ch in SKELS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, ch + '.glb'))
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and not o.parent: bpy.data.objects.remove(o)  # quả cầu thừa trong tệp gốc
    for o in bpy.data.objects:
        if o.animation_data: o.animation_data.action = None
    # gộp các mảnh lưới (cùng 1 vật liệu) thành 1 lưới có da -> 1 lần vẽ mỗi con quái
    ms = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = ch + '_Mesh'
    out = os.path.join(OUT, ch.lower().replace('skeleton_', 'skel_') + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_animations=False, **common())
    print('WROTE', out, os.path.getsize(out))
    if ch == 'Skeleton_Minion':
        for a in list(bpy.data.actions):
            if a.name.split('|')[-1] not in KEEP: bpy.data.actions.remove(a)
        print('KEPT', sorted(a.name for a in bpy.data.actions))
        out = os.path.join(OUT, 'mobanims.glb')
        bpy.ops.export_scene.gltf(filepath=out, export_animations=True, export_animation_mode='ACTIONS',
                                  export_optimize_animation_size=True, export_force_sampling=True, **common())
        print('WROTE', out, os.path.getsize(out))

# ---------------- Sinh vật dựng tay ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {}
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
def mat(hexc, rough=0.75):
    if hexc in MATS: return MATS[hexc]
    m = bpy.data.materials.new('c' + hexc.lstrip('#')); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(hexc), 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0
    MATS[hexc] = m; return m
def done(o, m, smooth=True):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.data.materials.append(m)
    if smooth: bpy.ops.object.shade_smooth()
    return o
def sphere(r, loc, sc=(1, 1, 1), m='#ffffff', seg=16, rings=10, smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object; o.scale = sc; return done(o, mat(m), smooth)
def cone(r1, r2, h, loc, rot=(0, 0, 0), m='#ffffff', v=8, smooth=False):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    return done(bpy.context.active_object, mat(m), smooth)
def rod(p1, p2, r, m, v=6):
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d.length, location=(p1 + p2) / 2)
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    return done(o, mat(m), False)
def poly(name, pts, m, thick=0.02):
    me = bpy.data.meshes.new(name); n = len(pts)
    verts = [(x, y, z) for x, y, z in pts] + [(x, y, z - thick) for x, y, z in pts]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat(m)); return o
def join(name, objs, origin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o
def root(name):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); return e
def kid(o, p):
    o.parent = p
EYE, PUPIL = '#fdfcf7', '#1d1d22'
def eyes(x, y, z, r, col=EYE, pup=PUPIL):
    out = []
    for s in (-1, 1):
        out.append(sphere(r, (s * x, y, z), m=col, seg=10, rings=6))
        out.append(sphere(r * 0.55, (s * x, y - r * 0.62, z + r * 0.1), m=pup, seg=8, rings=5))
    return out

# Slime: giọt thạch xanh, mắt to, má hồng
R = root('slime')
body = sphere(0.5, (0, 0, 0.5), (1, 1, 0.78), '#58b86a', seg=20, rings=12)
for v in body.data.vertices:
    if v.co.z < 0: v.co.z *= 0.35  # đáy bẹt
mn = min(v.co.z for v in body.data.vertices)
for v in body.data.vertices: v.co.z -= mn + 0.5  # đáy chạm đất, tâm ở z = 0.14, cao 0.53
shine = sphere(0.1, (-0.2, -0.3, 0.42), (1, 0.6, 0.7), '#c9f2c9', seg=8, rings=6)
parts = [body, shine] + eyes(0.15, -0.42, 0.3, 0.09) + [sphere(0.055, (s * 0.28, -0.42, 0.2), (1, 0.5, 0.6), '#f09aa0', seg=8, rings=5) for s in (-1, 1)]
b = join('slime_body', parts, (0, 0, 0)); kid(b, R)

# Dơi: thân tím than, tai nhọn, mắt vàng; cánh trái/phải là nút riêng gốc ở vai
R = root('bat')
parts = [sphere(0.32, (0, 0, 1.3), (1, 0.9, 1.05), '#4a3d5c'), sphere(0.22, (0, -0.12, 1.62), m='#55476a'),
         cone(0.08, 0, 0.24, (-0.12, -0.1, 1.86), (0.2, -0.3, 0), '#55476a'), cone(0.08, 0, 0.24, (0.12, -0.1, 1.86), (0.2, 0.3, 0), '#55476a'),
         sphere(0.13, (0, -0.24, 1.18), (1, 0.6, 1.2), '#8a7aa0')] + eyes(0.08, -0.28, 1.66, 0.06, '#ffd35a', '#3a1d0a')
parts.append(cone(0.025, 0, 0.07, (-0.05, -0.32, 1.53), (math.pi, 0, 0), '#ffffff')); parts.append(cone(0.025, 0, 0.07, (0.05, -0.32, 1.53), (math.pi, 0, 0), '#ffffff'))
b = join('bat_body', parts, (0, 0, 0)); kid(b, R)
for s, nm in ((-1, 'bat_wingL'), (1, 'bat_wingR')):
    pts = [(0, 0, 0), (0.35, 0.02, 0.28), (0.75, 0.05, 0.36), (1.0, 0.06, 0.18), (0.82, 0.05, 0.02), (0.68, 0.04, -0.14), (0.5, 0.03, -0.04), (0.32, 0.02, -0.2), (0.15, 0.01, -0.08)]
    w = poly(nm, [(s * x, y, z) for x, y, z in pts], '#3a2f4a', 0.025)
    w.location = (s * 0.22, 0, 1.36); kid(w, R)

# Cua đá: mai cam đất, mắt trên cuống, 2 càng, 6 chân
R = root('crab')
parts = [sphere(0.5, (0, 0, 0.45), (1.25, 0.95, 0.55), '#d36a3a'), sphere(0.32, (0, 0.05, 0.62), (1.2, 0.9, 0.4), '#e88a52'),
         rod((-0.14, -0.3, 0.55), (-0.17, -0.38, 0.82), 0.035, '#d36a3a'), rod((0.14, -0.3, 0.55), (0.17, -0.38, 0.82), 0.035, '#d36a3a')]
parts += eyes(0.17, -0.38, 0.86, 0.075)
b = join('crab_body', parts, (0, 0, 0)); kid(b, R)
for s, nm in ((-1, 'crab_clawL'), (1, 'crab_clawR')):
    base = Vector((s * 0.52, -0.32, 0.42))
    c = [rod(base, base + Vector((s * 0.22, -0.2, 0.05)), 0.07, '#c45e32'),
         sphere(0.2, tuple(base + Vector((s * 0.3, -0.38, 0.08))), (1, 1.2, 0.8), '#e07a45'),
         cone(0.09, 0.0, 0.26, tuple(base + Vector((s * 0.24, -0.62, 0.14))), (math.radians(-90), 0, 0), '#f3a070', 6),
         cone(0.08, 0.0, 0.22, tuple(base + Vector((s * 0.38, -0.58, 0.02))), (math.radians(-100), 0, 0), '#f3a070', 6)]
    k = join(nm, c, tuple(base)); kid(k, R)
for i, s in enumerate((-1, -1, -1, 1, 1, 1)):
    yy = (-0.12, 0.1, 0.3)[i % 3]
    a = Vector((s * 0.48, yy, 0.38)); kn = Vector((s * 0.78, yy + 0.05, 0.42)); ft = Vector((s * 0.92, yy + 0.08, 0.02))
    l = join(f'crab_leg{i}', [rod(a, kn, 0.045, '#b85730'), rod(kn, ft, 0.035, '#b85730')], tuple(a)); kid(l, R)

# Nhện sương: bụng tròn xanh rêu có hoa văn, đầu nhỏ, mắt đỏ, 8 chân 2 khúc
R = root('spider')
parts = [sphere(0.48, (0, 0.38, 0.62), (1, 1.15, 0.9), '#2d4f4c'), sphere(0.16, (0, 0.38, 1.08), (1.4, 1.4, 0.4), '#5fb3a1'),
         sphere(0.28, (0, -0.22, 0.55), (1, 1, 0.85), '#365e5a')]
for x, z, r in ((-0.1, 0.62, 0.06), (0.1, 0.62, 0.06), (-0.2, 0.56, 0.04), (0.2, 0.56, 0.04), (-0.05, 0.7, 0.035), (0.05, 0.7, 0.035)):
    parts.append(sphere(r, (x, -0.45, z), m='#e2483f', seg=8, rings=5))
parts += [cone(0.04, 0.0, 0.14, (s * 0.07, -0.47, 0.42), (math.pi, 0, 0), '#d9d2c0', 6) for s in (-1, 1)]
b = join('spider_body', parts, (0, 0, 0)); kid(b, R)
for i in range(8):
    s = -1 if i < 4 else 1; k = i % 4
    yy = (-0.35, -0.15, 0.08, 0.3)[k]; spread = (-0.55, -0.2, 0.2, 0.55)[k]
    a = Vector((s * 0.22, yy, 0.55)); kn = Vector((s * 0.72, yy + spread * 0.6, 0.95)); ft = Vector((s * 1.05, yy + spread, 0.02))
    l = join(f'spider_leg{i}', [rod(a, kn, 0.045, '#22403d'), rod(kn, ft, 0.035, '#22403d'), sphere(0.06, tuple(kn), m='#2d4f4c', seg=8, rings=5)], tuple(a)); kid(l, R)

for o in bpy.data.objects:
    if o.type == 'MESH': print('PART', o.name, len(o.data.vertices), [round(x, 2) for x in o.dimensions])
out = os.path.join(OUT, 'creatures.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False,
                          export_normals=True, export_tangents=False, export_materials='EXPORT', export_animations=False,
                          export_skins=False, export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
print('WROTE', out, os.path.getsize(out))
