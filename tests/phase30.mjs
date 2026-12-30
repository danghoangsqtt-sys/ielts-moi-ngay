// Phase 30 (v1.86.0): nông trại kiểu game thật — cây trồng nhiều loại, tưới hằng ngày, sâu bọ,
// vườn cây ăn trái, chăn nuôi heo/gà/bò có sức khỏe, xuất chuồng lấy thịt, bếp nhiều món
import { readFileSync } from 'node:fs';
import { FARM_SEEDS, GRASS_ZONES } from '../js/pet-world-core.js';
import { PET_ITEMS } from '../js/pet-data.js';
import * as F from '../js/pet-farm-core.js';

let pass = 0; let fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗', m); } };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
// Mốc giờ trưa địa phương để "hết ngày" luôn còn xa
const noon = (d) => new Date(`${d}T12:00:00`).getTime();
const D1 = '2026-12-13'; const D2 = '2026-12-14'; const D3 = '2026-12-15'; const D4 = '2026-12-16';
const T1 = noon(D1);

console.log('1. Danh mục cây trồng');
const cats = new Set(Object.values(FARM_SEEDS).map((s) => s.cat));
for (const c of ['rau', 'cu', 'qua', 'nam', 'tree']) ok(cats.has(c), `Có nhóm ${c}`);
ok(Object.keys(FARM_SEEDS).length >= 13, '≥ 13 loại hạt/cây giống');
ok(F.FIELD_SEED_IDS.every((id) => FARM_SEEDS[id].growMin > 0) && F.TREE_SEED_IDS.every((id) => FARM_SEEDS[id].growDays > 0 && F.cropInfo(FARM_SEEDS[id].fruit).em), 'Thời gian lớn & quả hợp lệ');
ok(GRASS_ZONES.every((z) => z.seeds.every((id) => FARM_SEEDS[id])), 'Hạt rơi từ bãi cỏ đều có thật');
ok(F.TREE_SEED_IDS.every((id) => GRASS_ZONES.some((z) => z.seeds.includes(id))), 'Cây giống ăn trái có nguồn rơi');

console.log('2. Tưới hằng ngày: sang ngày mới đất khô, cây ngừng lớn');
{
  const f = F.normalizeFarm(null, D1);
  f.seeds.potato = 1;
  F.tillPlot(f, 0);
  // Tưới lúc 23:50 → 10 phút sau là ngày mới, đất khô khi cây mới lớn được 10/22 phút
  const TL = new Date(`${D1}T23:50:00`).getTime();
  ok(F.sowPlot(f, 0, 'potato', { now: TL }).ok, 'Gieo khoai');
  ok(!F.sowPlot(f, 1, 'tree_apple', { now: TL }).ok, 'Không gieo cây ăn trái lên luống');
  ok(F.waterPlot(f, 0, TL).ok, 'Tưới');
  ok(!F.waterPlot(f, 0, TL + 1000).ok, 'Một ngày tưới 1 lần');
  const st = F.plotStatus(f.plots[0], TL + 5 * 60000);
  ok(st.state === 'growing' && !st.thirsty, 'Đang lớn, đất ẩm');
  const nextDay = noon(D2);
  const dry = F.plotStatus(f.plots[0], nextDay);
  ok(dry.thirsty && F.nextPlotStep(f.plots[0], nextDay) === 'water', 'Sang ngày mới đất khô → cần tưới');
  const dry2 = F.plotStatus(f.plots[0], nextDay + 3600000);
  ok(dry2.leftMs === dry.leftMs, 'Đất khô thì cây không lớn thêm');
  ok(F.waterPlot(f, 0, nextDay).ok, 'Tưới lại ngày hôm sau');
  ok(F.plotStatus(f.plots[0], nextDay + 60000).leftMs < dry.leftMs, 'Tưới xong cây lớn tiếp');
  const h = F.harvestPlot(f, 0, { now: nextDay + 30 * 60000, rng: () => 0.99 });
  ok(h.ok && h.qty === 3, 'Khoai thu được 2–3 củ');
  ok(F.plotStatus(f.plots[0], nextDay + 30 * 60000 + 1).wet, 'Đất sau thu vẫn ẩm trong ngày');
  f.seeds.bokchoy = 1;
  ok(F.sowPlot(f, 0, 'bokchoy', { now: nextDay + 31 * 60000 }).sprouted, 'Gieo trên đất ẩm → nảy mầm ngay');
}

console.log('3. Sâu bọ');
{
  const f = F.normalizeFarm(null, D1);
  F.plantOnPlot(f, 0, 'carrot', { now: T1 });
  ok(F.rollPests(f, T1 + 60000, () => 0.01).length === 0, 'Cây mới gieo (<10%) chưa bị sâu');
  const f2 = F.normalizeFarm(null, D1);
  F.plantOnPlot(f2, 0, 'carrot', { now: T1 });
  const hit = F.rollPests(f2, T1 + 4 * 60000, () => 0.01);
  ok(hit.length === 1 && f2.plots[0].bugs >= 1, 'Luống đang lớn bị sâu');
  ok(F.rollPests(f2, T1 + 5 * 60000, () => 0.01).length === 0, 'Mỗi ngày tung 1 lần');
  ok(F.nextPlotStep(f2.plots[0], T1 + 5 * 60000) === 'pest', 'Có sâu → bắt sâu');
  const before = F.plotStatus(f2.plots[0], T1 + 5 * 60000).leftMs;
  ok(F.plotStatus(f2.plots[0], T1 + 8 * 60000).leftMs === before, 'Có sâu thì cây ngừng lớn');
  const n = f2.plots[0].bugs;
  const c = F.catchBugs(f2, 0, T1 + 8 * 60000);
  ok(c.ok && f2.crops.bug === n && !f2.plots[0].bugs, 'Bắt sâu → cất vào kho');
  ok(F.plotStatus(f2.plots[0], T1 + 9 * 60000).leftMs < before, 'Hết sâu cây lớn tiếp');
}

console.log('4. Vườn cây ăn trái');
{
  const f = F.normalizeFarm(null, D1);
  ok(f.orchard.length === F.ORCHARD_SLOTS, 'Có 4 hố trồng');
  ok(!F.plantTree(f, 0, 'tree_apple', D1).ok, 'Chưa có cây giống thì không trồng');
  f.seeds.tree_apple = 1;
  ok(F.plantTree(f, 0, 'tree_apple', D1).ok, 'Trồng táo');
  ok(F.nextTreeStep(f.orchard[0], D1) === 'water', 'Cần tưới');
  F.waterTree(f, 0, D1);
  ok(!F.waterTree(f, 0, D1).ok, 'Mỗi ngày tưới 1 lần');
  ok(!F.pickFruit(f, 0, D1).ok, 'Cây non chưa có quả');
  const w2 = F.waterTree(f, 0, D2);
  ok(w2.grewUp && w2.fruiting, 'Đủ 2 ngày tưới → trưởng thành & ra quả');
  const p = F.pickFruit(f, 0, D2, () => 0);
  ok(p.ok && f.crops.apple === 2, 'Hái được táo');
  ok(!F.pickFruit(f, 0, D2).ok, 'Mỗi ngày hái 1 lứa');
  ok(!F.pickFruit(f, 0, D3).ok && F.nextTreeStep(f.orchard[0], D3) === 'water', 'Ngày mới phải tưới mới ra quả');
}

console.log('5. Chăn nuôi gà & bò, sức khỏe, xuất chuồng');
{
  const f = F.normalizeFarm(null, D1);
  ok(!F.buyAnimal(f, 'chicken', T1).ok, 'Không đủ nông sản thì không đổi được gà con');
  f.crops.carrot = 5; f.crops.bokchoy = 6;
  ok(F.buyAnimal(f, 'chicken', T1).ok && f.ranch.chickens.length === 1, 'Đổi 3 nông sản lấy gà con');
  ok(F.buyAnimal(f, 'cow', T1 + 1).ok && f.ranch.cows.length === 1, 'Đổi 6 nông sản lấy bê');
  ok(f.crops.carrot + f.crops.bokchoy === 2, 'Trừ đúng 9 nông sản');
  ok(!F.feedAnimal(f, 'chicken', 0, D1).ok, 'Gà không ăn rau — cần sâu hoặc ngô');
  f.crops.bug = 3;
  ok(F.feedAnimal(f, 'chicken', 0, D1).ok && f.crops.bug === 2, 'Gà ăn sâu');
  ok(F.feedAnimal(f, 'chicken', 0, D2).grewUp, 'Gà lớn sau 2 ngày');
  ok(F.collectProduct(f, 'chicken', 0, D2).ok && f.crops.egg === 1, 'Gà đẻ trứng');
  ok(!F.collectProduct(f, 'chicken', 0, D2).ok, 'Mỗi ngày 1 trứng');
  f.crops.carrot = 0; f.crops.bokchoy = 1;
  ok(!F.feedAnimal(f, 'cow', 0, D1).ok, 'Bò cần 2 món rau mỗi bữa');
  f.crops.spinach = 8;
  for (const d of [D1, D2, D3, D4]) F.feedAnimal(f, 'cow', 0, d);
  ok(F.animalIsAdult('cow', f.ranch.cows[0]) && f.crops.spinach === 0, 'Bò lớn sau 4 ngày, ăn 2 rau/bữa');
  ok(F.collectProduct(f, 'cow', 0, D4).ok && f.crops.milk === 1, 'Vắt sữa');
  // Bỏ đói 2 ngày → ốm, không cho sản phẩm, chữa thì khỏi
  const g = F.normalizeFarm(JSON.parse(JSON.stringify(f)), D4);
  g.ranch.healthDay = D4;
  const r = F.ranchDaily(g, '2026-12-19', () => 0.9);
  ok(g.ranch.chickens[0].sick && r.sickNew.length >= 1, 'Bỏ đói nhiều ngày thì ốm');
  ok(!F.collectProduct(g, 'chicken', 0, '2026-12-19').ok, 'Con ốm không đẻ trứng');
  ok(!F.butcherAnimal(g, 'chicken', 0).ok, 'Con ốm không xuất chuồng');
  ok(F.treatAnimal(g, 'chicken', 0).ok && !g.ranch.chickens[0].sick && g.ranch.chickens[0].health === 100, 'Chữa khỏi');
  const b = F.butcherAnimal(g, 'cow', 0);
  ok(b.ok && g.crops.beef === 4 && g.ranch.cows.length === 0, 'Xuất chuồng bò → 4 thịt bò');
  const k = F.butcherAnimal(g, 'chicken', 0);
  ok(k.ok && g.crops.chicken === 2, 'Xuất chuồng gà → 2 thịt gà');
  const h = F.normalizeFarm(null, D1);
  F.catchPig(h, 'pink', T1);
  ok(!F.butcherAnimal(h, 'pig', 0).ok, 'Heo con chưa xuất chuồng được');
  h.crops.carrot = 3;
  F.feedPig(h, 0, D1); F.feedPig(h, 0, D2); F.feedPig(h, 0, D3);
  ok(F.butcherAnimal(h, 'pig', 0).ok && h.crops.pork === 3, 'Heo lớn xuất chuồng → 3 thịt heo');
  ok(F.ranchDaily(h, D1).sickNew.length === 0, 'Khám sức khỏe mỗi ngày 1 lần');
}

console.log('6. Migration giữ dữ liệu cũ');
{
  const old = { starterGiven: true, seeds: { carrot: 3 }, crops: { tomato: 2, truffle: 1 }, plots: [{ seedId: 'carrot', plantedAt: T1, growMs: 60000 }], ranch: { pigs: [{ id: 'p1', kind: 'tan', name: 'Bơ', feeds: 3, lastFed: D1, lastDig: '' }], catchDay: D1, caught: 1 } };
  const f = F.normalizeFarm(old, D1);
  ok(f.seeds.carrot === 3 && f.crops.truffle === 1 && f.plots[0].seedId === 'carrot', 'Hạt, nông sản, luống cũ còn nguyên');
  ok(f.ranch.pigs[0].name === 'Bơ' && f.ranch.pigs[0].health === 100 && !f.ranch.pigs[0].sick, 'Heo cũ có thêm sức khỏe');
  ok(Array.isArray(f.ranch.chickens) && Array.isArray(f.ranch.cows) && f.orchard.length === 4, 'Thêm chuồng gà, đồng bò, vườn trái');
  ok(F.plotStatus(f.plots[0], T1 + 1000).state === 'growing', 'Luống cũ vẫn đang lớn');
}

console.log('7. Bếp & món mới');
for (const r of F.COOK_RECIPES) {
  ok(!!PET_ITEMS[r.outItem], `Món ${r.outItem} có trong PET_ITEMS`);
  ok(Object.keys(r.need).every((k) => F.cropInfo(k).em !== '🌱'), `Nguyên liệu ${r.id} hợp lệ`);
}
ok(F.COOK_RECIPES.length >= 15, '≥ 15 món');
for (const m of ['pork', 'chicken', 'beef', 'egg', 'milk', 'apple', 'orange', 'mango']) ok(F.COOK_RECIPES.some((r) => r.need[m]), `Có món dùng ${m}`);
const farmOnly = Object.values(PET_ITEMS).filter((it) => it.farmOnly);
ok(farmOnly.length >= 6, 'Có món chỉ tự nấu được');
const shop = read('js/checkin-shop.js');
ok(shop.includes('it.cat === g.cat && !it.farmOnly') && shop.includes('(!it.farmOnly || (petBag[it.id] || 0) > 0)'), 'Cửa hàng không bán món tự nấu, túi đồ vẫn hiện khi có');
const core = read('js/pet-farm-core.js');
ok(!/gold|addGold|vang\b/i.test(core), 'Lõi nông trại không cộng tiền');

console.log('8. Bản đồ & giao diện');
const world = read('js/pet-world.js');
const art = read('js/pet-world-art.js');
ok(art.includes('export const ORCHARD_SPOTS') && art.includes('export const COOP') && art.includes('export const PASTURE'), 'Có vị trí vườn trái, chuồng gà, đồng bò');
ok(world.includes("rollPests(farmMeta, Date.now())") && world.includes('ranchDaily(farmMeta, dstr())'), 'Mở bản đồ thì tung sâu & khám sức khỏe');
for (const t of ["'Bắt sâu'", "'Hái quả'", "'Tưới cây'", "'Chữa bệnh'", "Xuất chuồng", "data-rtab"]) ok(world.includes(t), `Giao diện có ${t}`);
ok(read('js/pet-world-3d-models.js').includes('export function createChicken3D') && read('js/pet-world-3d-models.js').includes('export function createCow3D'), 'Có mô hình gà & bò');
ok((read('js/balance.js').match(/APP_VERSION = '([\d.]+)'/) || [])[1].localeCompare('1.90.0', undefined, { numeric: true }) >= 0 && +(read('sw.js').match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 144, 'Phiên bản ≥ 1.90.0 / ≥ v144');

console.log('9. Từ điển trên điện thoại (v1.86.0)');
{
  const dict = read('js/dict.js');
  const css = read('styles.css');
  const app = read('app.js');
  const man = JSON.parse(read('manifest.webmanifest'));
  ok(dict.includes('visualViewport') && dict.includes("'--dict-vh'") && dict.includes('vvCleanup()'), 'Đo bàn phím bằng visualViewport & gỡ khi đóng');
  ok(css.includes('.dict-overlay.dict-floating.dict-full') && css.includes('height: var(--dict-vh, 100dvh)'), 'Điện thoại: Từ điển toàn màn hình phía trên bàn phím');
  ok(css.includes('.dict-overlay.dict-full.is-minimized .dict-shell'), 'Thu gọn thành thanh tra từ ở đầu màn hình');
  ok(dict.includes('input.blur()') && dict.includes('if (!curQuery) setTimeout(() => input.focus()'), 'Tra xong hạ bàn phím · mở kèm từ không bật bàn phím');
  ok(man.shortcuts.some((s) => s.url === './?dict=1') && man.share_target?.params?.text === 'q', 'Lối tắt Tra từ điển & nhận chữ chia sẻ');
  ok(app.includes('function sharedDictQuery') && app.includes("qs.get('dict') === '1'"), 'App mở thẳng Từ điển từ lối tắt / chia sẻ');
}

console.log('10. Thảo Nguyên 3D bước 1: góc máy, toon, trời (v1.87.0)');
{
  const world = read('js/pet-world.js');
  const models = read('js/pet-world-3d-models.js');
  ok(world.includes('const CAM_FOV = 36;') && world.includes('* CAM_K'), 'Góc nhìn hẹp 36° và máy lùi theo CAM_K');
  ok(world.includes('skyDome') && world.includes('skyUniforms.uTop.value.setHex'), 'Vòm trời chuyển màu, đổi theo ngày/đêm');
  ok(world.includes('hemiGround: 0x5a8a78'), 'Bóng ngả xanh lam-lục');
  ok(models.includes('const mat = toonMat;') && models.includes('MeshToonMaterial') && !models.includes('MeshStandardMaterial'), 'Nhân vật & linh thú dùng chất liệu toon');
  ok(models.includes("customProgramCacheKey = () => 'pw-toon-rim'"), 'Viền sáng dùng chung 1 chương trình shader');
}

console.log('11. Thảo Nguyên 3D bước 2: bậc thang, đường đất, cỏ lá thật (v1.88.0)');
{
  const world = read('js/pet-world.js');
  const art = read('js/pet-world-art.js');
  const { meadowHeight, terraceLevel, TERRACE_H } = await import('../js/pet-world-terrain.js');
  const WORLD_BOUNDS = { minX: -40, maxX: 40, minZ: -22, maxZ: 14 };
  ok(art.includes('WORLD_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -22, maxZ: 14 })'), 'Giới hạn đi lại không đổi');
  ok(read('sw.js').includes('./js/pet-world-terrain.js'), 'sw.js lưu offline pet-world-terrain.js');
  // Cả vùng đi lại phẳng (y = 0): nhân vật, NPC, vật nuôi vẫn đứng trên mặt đất
  let flat = true;
  for (let x = WORLD_BOUNDS.minX; x <= WORLD_BOUNDS.maxX; x += 2) for (let z = WORLD_BOUNDS.minZ; z <= WORLD_BOUNDS.maxZ; z += 2) if (meadowHeight(x, z) !== 0) flat = false;
  ok(flat, 'Vùng đi lại hoàn toàn phẳng');
  ok(terraceLevel(0, -80) >= 3 && meadowHeight(0, -80) === terraceLevel(0, -80) * TERRACE_H, 'Ngoài xa là bậc cao, chiều cao theo bậc');
  ok(terraceLevel(60, 0) >= 1 && terraceLevel(-60, 0) >= 1, 'Bậc thang bao cả Đông lẫn Tây');
  ok(art.includes('export function createTerraces') && world.includes('createTerraces(\'day\')'), 'Có bậc thang vách đất & cầu thang');
  ok(art.includes('new THREE.InstancedMesh(geo, mat, tufts.length)') && art.includes("'pw-blade'"), 'Cỏ lá thật 1 InstancedMesh mỗi bãi');
  ok(world.includes('g.setMode?.(mode)') && world.includes('paths.retexture(mode)') && world.includes('terraces.retexture(mode)'), 'Ngày/đêm đổi cả đường, bậc thang, cỏ');
  ok(!world.includes('buildPokopiaWorld'), 'Đổi tên hàm dựng cảnh');
}

console.log('12. Thảo Nguyên 3D bước 3: viền, mắt to, bóng tròn (v1.89.0)');
{
  const models = read('js/pet-world-3d-models.js');
  ok(models.includes("customProgramCacheKey = () => 'pw-outline'") && models.includes('side: THREE.BackSide'), 'Viền vỏ lộn ngược, 1 chương trình shader dùng chung');
  ok(models.includes('mergeGeometries(geos, false)') && models.includes('byParent'), 'Viền gộp theo khớp (mỗi khớp 1 lệnh vẽ)');
  ok(models.includes('cape.userData.pwAnim = true') && models.includes('tTip.userData.pwAnim = true'), 'Khối tự cử động có viền riêng đi theo');
  ok((models.match(/finishActor\(root, 0\./g) || []).length === 5, 'Nhân vật + 3 linh thú + trứng có viền & bóng tròn');
  ok((models.match(/cuteEye\(0\.0/g) || []).length === 4, 'Mắt to vẽ canvas cho nhân vật & 3 linh thú');
  ok(models.includes('m.renderOrder = 2;'), 'Bóng tròn vẽ trên lớp đường đất');
}

console.log('13. Thảo Nguyên 3D bước 4: sân đấu 3D (v1.90.0)');
{
  const world = read('js/pet-world.js');
  const arena = read('js/pet-world-arena.js');
  const css = read('styles.css');
  ok(read('sw.js').includes('./js/pet-world-arena.js'), 'sw.js lưu offline pet-world-arena.js');
  ok(world.includes("from './pet-world-arena.js'") && world.includes('createArena(scene, quality)'), 'Thế giới dựng sân đấu 3D');
  ok(world.includes('beginArena(player, enemy)') && world.includes('endArena()'), 'Vào trận dựng sân, rời trận dọn sân');
  ok(world.includes('inBattle && !battleEl.hidden && !arena.active'), 'Trong trận 3D vẫn vẽ cảnh (không bỏ khung hình)');
  ok(world.includes('arena.attack(turn.actor, atkElem, turn.skill.effect)'), 'Mỗi lượt trả lời có hiệu ứng 3D');
  ok(world.includes('arena.camPose(arenaCam, arenaLook)') && world.includes('camera.setViewOffset('), 'Máy quay lướt vào sau lưng Linh Thú, căn giữa nửa trên');
  ok(css.includes('.pwb-overlay.is-3d { background: transparent; }'), 'Nửa trên trong suốt để thấy cảnh 3D');
  ok(!arena.includes('awardActivePetExp') && !arena.includes('emitStudy') && !arena.includes('addPetItem'), 'Sân đấu chỉ là hình ảnh: không tự cộng EXP / vật phẩm');
  ok(read('js/pet-world-art.js').includes('uClear'), 'Cỏ rạp quanh sân đấu');
  const { ARENA_LAYOUT } = await import('../js/pet-world-arena.js').catch(() => ({}));
  if (ARENA_LAYOUT) ok(ARENA_LAYOUT.enemy.z < ARENA_LAYOUT.player.z && ARENA_LAYOUT.cam.z > ARENA_LAYOUT.player.z, 'Máy quay sau lưng Linh Thú, đối thủ phía trước');
}

console.log(`\nPhase 30: ${pass} đạt, ${fail} lỗi`);
if (fail) process.exit(1);
