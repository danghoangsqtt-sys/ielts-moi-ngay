# Sinh gói mô hình 3D low-poly Vườn Rau & Đạo cụ Thảo Nguyên Linh Thú bằng Blender
# Xuất chuẩn glTF Binary (.glb) dùng chung cho CẢ Three.js (web app) lẫn Unity (glTFast / Import trực tiếp).
# Chạy: blender -b --factory-startup -P tools/blender/build_pet_meadow_glb.py -- assets/w3d/pet_meadow_props.glb
import bpy, sys, math

out_path = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'assets/w3d/pet_meadow_props.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, rgba, rough=0.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Roughness'].default_value = rough
    return m

M_ORANGE = make_mat('carrot_orange', (0.98, 0.45, 0.09, 1.0))
M_GREEN  = make_mat('leaf_green',    (0.13, 0.77, 0.37, 1.0))
M_RED    = make_mat('tomato_red',    (0.94, 0.27, 0.27, 1.0))
M_YELLOW = make_mat('corn_yellow',   (0.98, 0.80, 0.08, 1.0))
M_PINK   = make_mat('berry_pink',    (0.93, 0.28, 0.60, 1.0))
M_PURPLE = make_mat('shroom_purple', (0.58, 0.20, 0.92, 1.0))
M_CREAM  = make_mat('shroom_stem',   (0.99, 0.95, 0.78, 1.0))
M_WOOD   = make_mat('wood_warm',     (0.55, 0.35, 0.17, 1.0))

def join_as(name, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    return ob

def add_cone(loc, r1, r2, depth, mat, rot=(0, 0, 0), verts=8):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o

def add_sphere(loc, r, mat, scale=(1, 1, 1), segs=10, rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return o

# 1. Cà Rốt 3D low-poly (carrot_3d)
carrot_parts = [
    add_cone((0, 0, 0.28), 0.16, 0.03, 0.52, M_ORANGE, rot=(math.pi, 0, 0)),
    add_cone((-0.06, 0, 0.65), 0.08, 0.01, 0.32, M_GREEN, rot=(0, -0.25, 0)),
    add_cone((0.06, 0, 0.65), 0.08, 0.01, 0.32, M_GREEN, rot=(0, 0.25, 0)),
]
join_as('carrot_3d', carrot_parts)

# 2. Cà Chua 3D low-poly (tomato_3d)
tomato_parts = [
    add_sphere((0, 0, 0.26), 0.28, M_GREEN, scale=(1.1, 1.1, 0.85)),
    add_sphere((-0.14, 0.14, 0.34), 0.11, M_RED),
    add_sphere((0.15, -0.10, 0.30), 0.10, M_RED),
    add_sphere((0.02, 0.04, 0.48), 0.10, M_RED),
]
join_as('tomato_3d', tomato_parts)

# 3. Bắp Ngô 3D low-poly (corn_3d)
corn_parts = [
    add_sphere((0, 0, 0.42), 0.14, M_YELLOW, scale=(1, 1, 2.2)),
    add_cone((-0.14, 0, 0.30), 0.10, 0.01, 0.55, M_GREEN, rot=(0, -0.32, 0)),
    add_cone((0.14, 0, 0.30), 0.10, 0.01, 0.55, M_GREEN, rot=(0, 0.32, 0)),
]
join_as('corn_3d', corn_parts)

# 4. Dâu Tiên 3D low-poly (berry_3d)
berry_parts = [
    add_sphere((0, 0, 0.24), 0.26, M_GREEN, scale=(1.15, 1.15, 0.8)),
    add_sphere((-0.13, 0.13, 0.34), 0.09, M_PINK),
    add_sphere((0.14, 0.10, 0.32), 0.09, M_PINK),
    add_sphere((0, -0.14, 0.36), 0.09, M_PINK),
]
join_as('berry_3d', berry_parts)

# 5. Nấm Ma Thuật 3D low-poly (shroom_3d)
shroom_parts = [
    add_cone((0, 0, 0.22), 0.10, 0.08, 0.44, M_CREAM),
    add_sphere((0, 0, 0.46), 0.28, M_PURPLE, scale=(1.0, 1.0, 0.55)),
]
join_as('shroom_3d', shroom_parts)

# 6. Khung Luống Gỗ 3D (garden_bed_3d)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.12))
bed = bpy.context.active_object
bed.scale = (1.8, 1.4, 0.24)
bpy.ops.object.transform_apply(scale=True)
bed.data.materials.append(M_WOOD)
bed.name = 'garden_bed_3d'

bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', export_materials='EXPORT', export_yup=True)
print('Exported Pet Meadow 3D GLB ->', out_path)
