# Đóng gói vũ khí/khiên KayKit Adventurers (CC0) thành 1 tệp: mỗi món là 1 nút gốc tên ngắn, giữ trục gốc
# (gốc = chỗ cầm, khớp xương handslot của nhân vật).
# Chạy: blender -b --factory-startup -P tools/blender/build_weapons_glb.py -- <thư mục Assets/gltf> <tệp .glb ra> [tên1,tên2,... nếu khác bộ mặc định]
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
ITEMS = argv[2].split(',') if len(argv) > 2 else ['sword_1handed', 'sword_2handed', 'axe_1handed', 'axe_2handed', 'dagger', 'staff', 'wand',
         'crossbow_1handed', 'shield_round', 'shield_square', 'shield_spikes', 'shield_badge', 'spellbook_open']

bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ITEMS:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.gltf'))
    objs = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in objs if o.type == 'MESH']
    extra = [o.name for o in objs if o.type != 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for nm in extra:
        if nm in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[nm])
    ob.name = name; ob.data.name = name
    dims = ob.dimensions
    print(f'ITEM {name} verts={len(ob.data.vertices)} dims=({dims.x:.2f},{dims.y:.2f},{dims.z:.2f}) mats={[s.material.name for s in ob.material_slots]}')

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True,
                          export_normals=True, export_tangents=False, export_materials='EXPORT', export_image_format='AUTO',
                          export_animations=False, export_skins=False, export_morph=False, export_cameras=False,
                          export_lights=False, export_extras=False)
print('WROTE', OUT, os.path.getsize(OUT))
