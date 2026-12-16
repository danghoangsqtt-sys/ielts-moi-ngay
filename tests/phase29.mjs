// Phase 29 (v1.86.0): hiệu năng bản đồ, vào trận nhanh, 30 loài Linh Thú hoang dã mới
import { readFileSync } from 'node:fs';
import { WILD_SPECIES, WILD_ELEM_SKILLS, wildSpeciesForZone, wildSkillsAt } from '../js/pet-wild-species.js';
import { PET_SPECIES, PET_ELEMENTS } from '../js/pet-data.js';
import { rollWildEncounter, GRASS_ZONES } from '../js/pet-world-core.js';

let pass = 0; let fail = 0;
const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log('  ✗', m); } };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

console.log('1. Danh mục 30 loài hoang dã hợp lệ');
ok(WILD_SPECIES.length === 30, 'Đúng 30 loài hoang dã');
ok(new Set(WILD_SPECIES.map((w) => w.id)).size === 30, 'id không trùng');
ok(WILD_SPECIES.every((w) => !PET_SPECIES[w.id]), 'Không trùng id với 20 loài nuôi');
ok(WILD_SPECIES.every((w) => PET_SPECIES[w.base]?.stages?.baby?.img), 'Loài gốc có ảnh sẵn');
ok(WILD_SPECIES.every((w) => PET_ELEMENTS[w.elem] && WILD_ELEM_SKILLS[w.elem]), 'Hệ hợp lệ & có bộ chiêu');
for (const z of GRASS_ZONES) ok(wildSpeciesForZone(z.id).length >= 8, `Bãi ${z.id} có ít nhất 8 loài hoang dã`);
ok(wildSkillsAt('fire', 1).length === 1 && wildSkillsAt('fire', 40).length === 3, 'Chiêu mở dần theo cấp');

console.log('2. Đụng độ có loài hoang dã đổi màu');
let wild = 0;
for (let i = 0; i < 300; i++) {
  const e = rollWildEncounter(GRASS_ZONES[i % 3].id, 20);
  ok(e.fighter.img && e.fighter.skills.length > 0 && e.fighter.hp > 0, 'Đối thủ đủ ảnh/chiêu/máu');
  if (e.wild) {
    wild++;
    ok(e.fighter.imgFilter.includes('hue-rotate'), 'Loài hoang dã có bộ lọc màu');
    ok(e.fighter.name === e.wild.name && e.elemMeta === PET_ELEMENTS[e.wild.elem], 'Tên & hệ theo loài hoang dã');
    ok(e.wild.zones.includes(e.zone.id), 'Loài hoang dã đúng bãi cỏ');
  }
}
ok(wild > 150 && wild < 270, `Khoảng 70% là loài hoang dã (${wild}/300)`);

console.log('3. Hiệu năng & vào trận nhanh');
const world = read('js/pet-world.js');
const art = read('js/pet-world-art.js');
ok(/setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, DPR_OF\[quality\]\)\)/.test(world) && /high: 1\.5/.test(read('js/sg/quality.js')), 'Giới hạn DPR 1.5 (v3.6.0: theo mức chất lượng, cao nhất 1.5)');
ok(world.includes('shadowMap.autoUpdate = false') && world.includes('shadowMap.needsUpdate = true'), 'Bóng vẽ lại cách khung');
ok(world.includes('if (inBattle && !battleEl.hidden && !arena.active) return;'), 'Không vẽ 3D khi màn đấu che kín (trừ sân đấu 3D v1.90.0)');
ok(world.includes('createBladeField(zDef.id, tufts)') && !world.includes('createTallGrassMesh('), 'Cỏ cao gộp 1 khối mỗi bãi (v1.88.0: InstancedMesh lá thật)');
ok(art.includes('export function batchStaticMeshes') && art.includes('batchStaticMeshes(scene, staticKit'), 'Gộp vật đứng yên');
ok(world.includes('function loadDeckSource') && world.includes('preloadImg(enemy.img)'), 'Tải trước kho đề & ảnh đối thủ');
ok(!world.includes('__pwDbg'), 'Không còn móc gỡ lỗi');
ok(world.includes("getMeta('wildDex'"), 'Có Sổ tay hoang dã');

console.log('3b. v1.86.0: đường không nhấp nháy');
ok(world.includes('createPathOverlay(PATHS') && !world.includes('BoxGeometry(w, 0.08, d)'), 'Đường vẽ lên 1 tấm nền, không còn hộp chồng nhau ở ngã tư (v1.88.0)');
ok(world.includes('PerspectiveCamera(CAM_FOV, 9 / 16, 1.5, 190)'), 'Near plane ≥ 1 m (v1.87.0: 1,5 m)');
ok(world.includes('Math.abs(phx - sunCx) > 8'), 'Vùng bóng chỉ dời khi đi xa');

console.log('3c. v1.86.0: nước hồ & vào nhà');
ok(world.includes('w.position.y = 0.052 + Math.sin(wt * 0.8) * 0.004'), 'Nước hồ luôn trên bờ cát (0.03)');
ok(world.includes('async function enterHouse') && world.includes('async function exitHouse'), 'Có vào/ra nhà');
ok(world.includes("label = 'Vào nhà'") && world.includes("label = 'Ra ngoài'"), 'Nút ngữ cảnh Vào nhà / Ra ngoài');
ok(world.includes('indoor ? indoor.bounds : BOUNDS') && world.includes('indoor ? indoor.obstacles : obstacles'), 'Giới hạn & vật cản trong phòng');
ok(world.includes('if (indoor) { indoor.dispose(); indoor = null; }'), 'Đi nhanh bằng thanh dưới thì tự ra khỏi nhà');
{
  const { HOUSES, ROOMS, houseAt, INTERIOR_ORIGIN } = await import('../js/pet-world-interior.js');
  ok(HOUSES.length === 5 && HOUSES.every((h) => ROOMS[h.room]), '5 ngôi nhà đều có phòng');
  ok(HOUSES.every((h) => houseAt(h.x, h.z + h.r + 0.8)?.id === h.id), 'Đứng trước nhà thì nhận đúng nhà');
  ok(houseAt(0, 5.2) === null, 'Quảng trường không phải cửa nhà');
  ok(INTERIOR_ORIGIN.z > 150, 'Phòng dựng xa làng');
  ok(art.includes("['homeG', FARM_FIELD.x + 1.0, FARM_FIELD.z - 7.4") && art.includes("['homeBl', RANCH_PEN.x - 8.2, RANCH_PEN.z + 0.4") && art.includes("placeSg('Hearth', FARM_FIELD.x + 1.0, FARM_FIELD.z - 7.4") && art.includes("placeSg('Hothouse', RANCH_PEN.x - 8.2, RANCH_PEN.z + 0.4"), 'Tọa độ kho & chuồng ngủ khớp bản đồ');
  const acts = new Set(Object.values(ROOMS).flatMap((r) => r.items.filter((i) => i.act).map((i) => i.act)));
  for (const a of ['sleep', 'read', 'bag', 'seeds', 'cook', 'ranch']) ok(acts.has(a) && world.includes(`act === '${a}'`), `Hành động ${a} có xử lý`);
}

console.log('4. Phiên bản');
ok((read('js/balance.js').match(/APP_VERSION = '([\d.]+)'/) || [])[1].localeCompare('1.90.0', undefined, { numeric: true }) >= 0, 'APP_VERSION ≥ 1.90.0');
ok(+(read('sw.js').match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 144 && read('sw.js').includes('./js/pet-wild-species.js') && read('sw.js').includes('./js/pet-world-interior.js'), 'sw.js ≥ v144 + file mới');

console.log(`\nPhase 29: ${pass} đạt, ${fail} lỗi`);
if (fail) process.exit(1);
