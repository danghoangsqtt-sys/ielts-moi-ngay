// Phase 29 (v1.83.1): hiệu năng bản đồ, vào trận nhanh, 30 loài Linh Thú hoang dã mới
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
ok(/setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, 1\.5\)\)/.test(world), 'Giới hạn DPR 1.5');
ok(world.includes('shadowMap.autoUpdate = false') && world.includes('shadowMap.needsUpdate = true'), 'Bóng vẽ lại cách khung');
ok(world.includes('if (inBattle && !battleEl.hidden) return;'), 'Không vẽ 3D khi màn đấu che kín');
ok(world.includes('createGrassField(gTex, tufts)') && !world.includes('createTallGrassMesh('), 'Cỏ cao gộp 1 khối mỗi bãi');
ok(art.includes('export function batchStaticMeshes') && art.includes('batchStaticMeshes(scene, staticKit'), 'Gộp vật đứng yên');
ok(world.includes('function loadDeckSource') && world.includes('preloadImg(enemy.img)'), 'Tải trước kho đề & ảnh đối thủ');
ok(!world.includes('__pwDbg'), 'Không còn móc gỡ lỗi');
ok(world.includes("getMeta('wildDex'"), 'Có Sổ tay hoang dã');

console.log('3b. v1.83.1: đường không nhấp nháy');
ok(world.includes('0.02 + pathLevel * 0.006'), 'Mỗi đoạn đường một độ cao riêng (hết tranh mặt ở ngã tư)');
ok(world.includes('PerspectiveCamera(54, 9 / 16, 1.0, 140)'), 'Near plane 1 m');
ok(world.includes('Math.abs(phx - sunCx) > 8'), 'Vùng bóng chỉ dời khi đi xa');

console.log('4. Phiên bản');
ok(read('js/balance.js').includes("APP_VERSION = '1.83.1'"), 'APP_VERSION 1.83.1');
ok(read('sw.js').includes("'ielts-v137'") && read('sw.js').includes('./js/pet-wild-species.js'), 'sw.js v136 + file mới');

console.log(`\nPhase 29: ${pass} đạt, ${fail} lỗi`);
if (fail) process.exit(1);
