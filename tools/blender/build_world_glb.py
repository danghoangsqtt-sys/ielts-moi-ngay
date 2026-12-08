# Đóng gói mô hình KayKit (CC0) cho Thế giới 3D.
# Chạy: blender -b --factory-startup -P tools/blender/build_world_glb.py -- <thư mục gltf KayKit> <tệp .glb ra>
# - Nhập các mô hình chọn sẵn, gộp mỗi mô hình thành 1 đối tượng tên ngắn, đặt gốc ở giữa đáy.
# - Dùng chung 1 vật liệu + 1 ảnh bảng màu (atlas) đã giảm độ rực cho hợp phong cách Notion, thu về 256 px.
# - Xuất 1 tệp .glb (mỗi mô hình là 1 nút gốc), game tự đặt và nhân bản.
import bpy, sys, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
ROOT, OUT = argv[0], argv[1]

MODELS = {
    # Làng
    'homeA': 'building_home_A_red', 'homeB': 'building_home_B_red', 'homeG': 'building_home_A_green',
    'homeBl': 'building_home_B_blue', 'tavern': 'building_tavern_red', 'market': 'building_market_red',
    'smith': 'building_blacksmith_red', 'well': 'building_well_red', 'tower': 'building_tower_A_red',
    'windmill': 'building_windmill_red', 'watermill': 'building_watermill_red', 'lumber': 'building_lumbermill_red',
    'wall': 'wall_straight', 'wallGate': 'wall_straight_gate', 'fenceW': 'fence_wood_straight', 'fenceS': 'fence_stone_straight',
    'tent': 'tent', 'barrel': 'barrel', 'crate': 'crate_A_big', 'crateL': 'crate_long_A', 'sack': 'sack',
    'wheel': 'wheelbarrow', 'rack': 'weaponrack', 'flag': 'flag_red', 'bucket': 'bucket_water',
    'logs': 'resource_lumber', 'stones': 'resource_stone', 'stage': 'building_stage_A',
    # Thiên nhiên
    'treeA': 'tree_single_A', 'treeB': 'tree_single_B', 'stump': 'tree_single_A_cut',
    'tAs': 'trees_A_small', 'tAm': 'trees_A_medium', 'tAl': 'trees_A_large',
    'tBs': 'trees_B_small', 'tBm': 'trees_B_medium', 'tBl': 'trees_B_large',
    'rockA': 'rock_single_A', 'rockB': 'rock_single_B', 'rockC': 'rock_single_C', 'rockD': 'rock_single_D', 'rockE': 'rock_single_E',
    'hillsA': 'hills_A_trees', 'hillsB': 'hills_B_trees', 'hillsC': 'hills_C_trees',
    'mtnA': 'mountain_A_grass_trees', 'mtnB': 'mountain_B_grass_trees', 'mtnC': 'mountain_C_grass',
    'lilyA': 'waterlily_A', 'lilyB': 'waterlily_B', 'plantA': 'waterplant_A', 'plantC': 'waterplant_C',
    'cloud': 'cloud_big', 'cloudS': 'cloud_small',
    # Rừng sương
    'pagoda': 'building_tower_B_green', 'mine': 'building_mine_green', 'ruin': 'building_destroyed', 'bridge': 'building_bridge_A',
}

bpy.ops.wm.read_factory_settings(use_empty=True)

def find(name):
    for dp, _, fs in os.walk(ROOT):
        if name + '.gltf' in fs: return os.path.join(dp, name + '.gltf')
    raise SystemExit('missing ' + name)

shared = None
for key, name in MODELS.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=find(name))
    objs = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in objs if o.type == 'MESH']
    extra = [o.name for o in objs if o.type != 'MESH']
    # áp mọi biến đổi rồi gộp
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for nm in extra:
        if nm in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[nm])
    ob.name = key; ob.data.name = key
    # cầu KayKit nằm chéo theo ô lục giác: xoay cho trục dài trùng trục Y (thành trục Z trong game)
    if key == 'bridge':
        P = np.array([(v.co.x, v.co.y) for v in ob.data.vertices])
        P = P - P.mean(0)
        w_, V = np.linalg.eigh(P.T @ P)
        ax = V[:, -1]
        ang = np.arctan2(ax[0], ax[1])
        from mathutils import Matrix
        ob.data.transform(Matrix.Rotation(ang, 4, 'Z'))
        print('BRIDGE rotated deg', np.degrees(ang))
    # gốc: giữa đáy (cầu giữ nguyên trục z vì có phần chìm dưới nước)
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for v in ob.data.vertices:
        mn = Vector(map(min, mn, v.co)); mx = Vector(map(max, mx, v.co))
    off = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, 0 if key == 'bridge' else mn.z))
    for v in ob.data.vertices: v.co -= off
    ob.location = (0, 0, 0)
    # một vật liệu chung
    for slot in ob.material_slots:
        if shared is None: shared = slot.material; shared.name = 'kaykit'
        slot.material = shared
    print(f'OBJ {key} verts={len(ob.data.vertices)} size=({mx.x-mn.x:.2f},{mx.y-mn.y:.2f},{mx.z-mn.z:.2f})')

for m in list(bpy.data.materials):
    if m != shared and m.users == 0: bpy.data.materials.remove(m)

# Bảng màu: giảm bão hoà ~5% (v1.21 tăng tương phản), thu nhỏ 256 px
img = next(n.image for n in shared.node_tree.nodes if n.type == 'TEX_IMAGE')
w, h = img.size
px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px)
px = px.reshape(-1, 4)
rgb = px[:, :3]
lum = (rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[:, None]
rgb = lum + (rgb - lum) * 0.95
rgb = rgb * 0.99 + 0.01
px[:, :3] = np.clip(rgb, 0, 1)
img.pixels.foreach_set(px.ravel())
img.scale(256, 256)
img.name = 'kaykit_palette'
img.pack()

bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', use_selection=False, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=True, export_tangents=False, export_materials='EXPORT',
    export_image_format='AUTO', export_animations=False, export_skins=False, export_morph=False,
    export_cameras=False, export_lights=False, export_extras=False)
print('WROTE', OUT, os.path.getsize(OUT))
