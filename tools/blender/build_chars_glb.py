# Đóng gói nhân vật KayKit Adventurers (CC0) cho Thế giới 3D.
# Chạy: blender -b --factory-startup -P tools/blender/build_chars_glb.py -- <thư mục Characters/gltf> <thư mục ra>
# - Mỗi nhân vật xuất 1 .glb chỉ có lưới + xương (không hoạt ảnh) -> nhẹ.
# - Knight xuất thêm anims.glb chứa các hoạt ảnh cần dùng; mọi nhân vật chung bộ xương nên dùng chung được.
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
CHARS = ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded']
KEEP = ['Idle', 'Unarmed_Idle', 'Walking_A', 'Running_A', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal',
        '1H_Melee_Attack_Stab', '2H_Melee_Attack_Spin', 'Spellcast_Shoot', 'Spellcast_Raise', 'Spellcast_Long',
        'Hit_A', 'Death_A', 'Cheer', 'Interact', 'Block', 'Dodge_Forward', 'Throw', 'Use_Item']

def common():
    return dict(export_format='GLB', export_yup=True, export_apply=False, export_texcoords=True, export_normals=True,
                export_tangents=False, export_materials='EXPORT', export_image_format='AUTO', export_skins=True,
                export_morph=False, export_cameras=False, export_lights=False, export_extras=False)

for ch in CHARS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, ch + '.glb'))
    names = sorted(a.name for a in bpy.data.actions)
    if ch == 'Knight': print('ACTIONS', len(names), names[:6])
    # 1) lưới + xương, không hoạt ảnh
    for o in bpy.data.objects:
        if o.animation_data: o.animation_data.action = None
    out = os.path.join(OUT, ch.lower() + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_animations=False, **common())
    print('WROTE', out, os.path.getsize(out))
    # 2) bộ hoạt ảnh dùng chung (lấy từ Knight)
    if ch == 'Knight':
        keep = set()
        for a in list(bpy.data.actions):
            base = a.name.split('|')[-1]
            if base in KEEP or a.name in KEEP: keep.add(a.name)
            else: bpy.data.actions.remove(a)
        print('KEPT', sorted(keep))
        for o in bpy.data.objects:
            if o.type == 'MESH': o.hide_set(False)
        out = os.path.join(OUT, 'anims.glb')
        bpy.ops.export_scene.gltf(filepath=out, export_animations=True, export_animation_mode='ACTIONS',
                                  export_optimize_animation_size=True, export_force_sampling=True, **common())
        print('WROTE', out, os.path.getsize(out))
