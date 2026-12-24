// Kiểm thử Phase 23A (v1.70.0) — Hệ thống Linh Thú, Asset, Kinh tế, Điểm danh 7 ngày.
// Chạy: node tests/phase23a.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DIFF, APP_VERSION, ASSET_CACHE } from '../js/balance.js';
import {
  PET_SPECIES, STARTER_IDS, ALL_SPECIES_LIST, PET_HABITATS,
  PET_ITEMS, PET_PROPS, DAILY_CHECKIN_REWARDS, PET_MAX_SLOTS,
} from '../js/pet-data.js';
import {
  petExpNeed, petStageOf, petVisualScale, petDisplayInfo, createPetInstance,
  RARE_EGG_RATES, applyTimeDecay, petDrainMultiplier, petPortionDivisor,
  computeCheckinState,
} from '../js/pet-engine.js';
import { DONATE_INFO, EXPECTED_QR_SHA256 } from '../js/donate-guard.js';

const ROOT = path.resolve(import.meta.dirname, '..');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

test('23A.1 Đủ 20/20 loài Linh Thú full pixel-art assets (80 sprite) & 3 kỹ năng chiến đấu riêng', () => {
  eq(ALL_SPECIES_LIST.length, 20, 'Tổng số loài');
  eq(STARTER_IDS.length, 20, 'Tất cả 20 loài đều đã có đủ asset');
  for (const id of STARTER_IDS) {
    const sp = PET_SPECIES[id];
    ok(sp.skills && sp.skills.length === 3, `${id} phải có 3 kỹ năng riêng`);
    for (const st of ['baby', 'evo1', 'evo2', 'evo3']) {
      const imgPath = path.join(ROOT, sp.stages[st].img.replace(/^\.\//, ''));
      ok(fs.existsSync(imgPath), `Thiếu file sprite ${sp.stages[st].img}`);
      ok(fs.statSync(imgPath).size > 2000, `File sprite quá nhỏ: ${sp.stages[st].img}`);
    }
  }
});

test('23A.1 Trứng Lv1/Lv2, Poop, Trứng Vàng & 24 Nền cảnh Habitat đều tồn tại trên ổ đĩa', () => {
  for (const [k, rel] of Object.entries(PET_PROPS)) {
    const p = path.join(ROOT, rel.replace(/^\.\//, ''));
    ok(fs.existsSync(p), `Thiếu prop ${k}: ${rel}`);
  }
  eq(PET_HABITATS.length, 24, 'Đủ 24 nền cảnh');
  for (const bg of PET_HABITATS) {
    const p = path.join(ROOT, bg.img.replace(/^\.\//, ''));
    ok(fs.existsSync(p), `Thiếu nền cảnh ${bg.id}: ${bg.img}`);
    ok(fs.statSync(p).size > 10000, `Nền cảnh quá nhỏ: ${bg.id}`);
  }
});

test('23A.2 Tái cân bằng kinh tế DIFF, vật phẩm chăm thú & Điểm danh 7 ngày', () => {
  eq([DIFF.de.gold, DIFF.vua.gold, DIFF.kho.gold, DIFF.tt.gold], [25, 50, 90, 160], 'Bảng vàng DIFF mới');
  eq(DAILY_CHECKIN_REWARDS.length, 7, 'Lịch điểm danh 7 ngày');
  ok(DAILY_CHECKIN_REWARDS[6].gold >= 200 && DAILY_CHECKIN_REWARDS[6].gems >= 2, 'Ngày 7 phải là mốc quà lớn');
  const cats = new Set(Object.values(PET_ITEMS).map((x) => x.cat));
  for (const c of ['food', 'water', 'bath', 'toy', 'egg']) ok(cats.has(c), `Thiếu nhóm vật phẩm ${c}`);
  // Tất cả 7 ngày điểm danh đều thưởng đồ ăn cho Linh Thú
  for (const r of DAILY_CHECKIN_REWARDS) {
    const hasFood = Object.keys(r.petItems || {}).some((id) => PET_ITEMS[id]?.cat === 'food');
    ok(hasFood, `Điểm danh Ngày ${r.day} phải có thưởng đồ ăn cho Linh Thú`);
  }
  // Bỏ lỡ ngày sẽ trừ chuỗi dần và về 0 (lửa xám)
  const ckYest = computeCheckinState({ streak: 5, lastDate: '2026-12-11', cycleDay: 5 }, '2026-12-12');
  eq([ckYest.streak, ckYest.missedDays, ckYest.isZero], [5, 0, false], 'Hôm qua vừa điểm danh -> giữ nguyên 5');
  const ckMiss1 = computeCheckinState({ streak: 5, lastDate: '2026-12-10', cycleDay: 5 }, '2026-12-12');
  eq([ckMiss1.streak, ckMiss1.missedDays, ckMiss1.decayedBy, ckMiss1.isZero], [4, 1, 1, false], 'Nghỉ 1 ngày -> trừ còn 4');
  const ckMiss3 = computeCheckinState({ streak: 5, lastDate: '2026-12-08', cycleDay: 5 }, '2026-12-12');
  eq([ckMiss3.streak, ckMiss3.missedDays, ckMiss3.decayedBy, ckMiss3.isZero], [2, 3, 3, false], 'Nghỉ 3 ngày -> trừ còn 2');
  const ckDead = computeCheckinState({ streak: 5, lastDate: '2026-12-05', cycleDay: 5 }, '2026-12-12');
  eq([ckDead.streak, ckDead.isZero], [0, true], 'Nghỉ lâu -> trừ về 0 (lửa xám)');
});

test('23A.3 Quy luật Nở trứng (Lv1→2→3) & 3 Bậc tiến hóa (Lv10, Lv30, Lv100)', () => {
  eq(petStageOf(1).key, 'egg_crack', 'Lv1 = trứng nứt');
  eq(petStageOf(2).key, 'egg_half', 'Lv2 = nở 1/2');
  eq(petStageOf(3).key, 'baby', 'Lv3 = con non');
  eq(petStageOf(9).key, 'baby', 'Lv9 = vẫn con non');
  eq(petStageOf(10).key, 'evo1', 'Lv10 = tiến hóa 1');
  eq(petStageOf(29).key, 'evo1', 'Lv29 = tiến hóa 1');
  eq(petStageOf(30).key, 'evo2', 'Lv30 = tiến hóa 2');
  eq(petStageOf(99).key, 'evo2', 'Lv99 = tiến hóa 2');
  eq(petStageOf(100).key, 'evo3', 'Lv100 = tiến hóa 3');
  eq(PET_MAX_SLOTS, 3, 'Tối đa 3 linh thú');
});

test('23A.3 Kích thước hiển thị (petVisualScale) lớn dần theo cấp độ', () => {
  ok(petVisualScale(3) < petVisualScale(6), 'Lv6 > Lv3');
  ok(petVisualScale(6) < petVisualScale(9), 'Lv9 > Lv6');
  ok(petVisualScale(10) < petVisualScale(25), 'Lv25 > Lv10');
  ok(petVisualScale(30) < petVisualScale(80), 'Lv80 > Lv30');
  ok(petVisualScale(80) < petVisualScale(100), 'Lv100 lớn nhất');
});

test('23A.3 petDisplayInfo mở khóa kỹ năng theo Lv, EXP khó hơn, Thiện cảm & Chết khi đói lâu', () => {
  const p = createPetInstance('quang_khuyen');
  eq(petDisplayInfo(p).unlockedSkills.length, 0, 'Lv1 (trứng) chưa mở skill');
  ok(petExpNeed(1) >= 180 && petExpNeed(2) >= 300, 'Ấp trứng Lv1->3 phải tốn nhiều EXP (>= 500 tổng)');
  p.lv = 3;
  eq(petDisplayInfo(p).unlockedSkills.length, 1, 'Lv3 mở 1 skill');
  p.lv = 10;
  eq(petDisplayInfo(p).unlockedSkills.length, 2, 'Lv10 mở 2 skill');
  p.lv = 30;
  eq(petDisplayInfo(p).unlockedSkills.length, 3, 'Lv30 mở đủ 3 skill');

  // Bỏ đói, khát nước, hoặc không tắm kéo dài -> đều chết + cấp cao nhanh đói & đòi ăn nhiều hơn
  ok(petDrainMultiplier(30) > petDrainMultiplier(1), 'Lv30 nhanh đói/khát hơn Lv1');
  ok(petPortionDivisor(30) > petPortionDivisor(1), 'Lv30 đòi ăn nhiều hơn Lv1');
  ok(Object.values(PET_ITEMS).filter((x) => x.cat === 'food').length >= 5, 'Có >= 5 món đồ ăn');
  ok(Object.values(PET_ITEMS).filter((x) => x.cat === 'water').length >= 4, 'Có >= 4 đồ uống riêng');
  ok(Object.values(PET_ITEMS).filter((x) => x.cat === 'bath').length >= 4, 'Có >= 4 nước tắm riêng');

  const now = Date.now();
  const simHunger = { slots: [{ ...createPetInstance('hoa_ho'), hunger: 5, thirst: 100, clean: 100, affection: 60, lastPatAt: now - 60 * 3600e3 }], lastTickAt: now - 60 * 3600e3 };
  applyTimeDecay(simHunger, now);
  ok(simHunger.slots[0].affection < 20, 'Không xoa đầu phải tụt Thiện cảm');
  ok(simHunger.slots[0].dead === false && simHunger.slots[0].mood === 0 && petDisplayInfo(simHunger.slots[0]).neglected === true, 'D3 nhẹ nhàng: đói kéo dài không chết, chỉ tụt tâm trạng & neglected');

  const simThirst = { slots: [{ ...createPetInstance('thuy_long'), hunger: 100, thirst: 0, clean: 100 }], lastTickAt: now - 26 * 3600e3 };
  applyTimeDecay(simThirst, now);
  ok(simThirst.slots[0].dead === false && simThirst.slots[0].mood === 0 && petDisplayInfo(simThirst.slots[0]).neglected === true, 'D3 nhẹ nhàng: khát kéo dài không chết, chỉ tụt tâm trạng');

  const simDirty = { slots: [{ ...createPetInstance('moc_mieu'), hunger: 100, thirst: 100, clean: 0 }], lastTickAt: now - 26 * 3600e3 };
  applyTimeDecay(simDirty, now);
  ok(simDirty.slots[0].dead === false && simDirty.slots[0].mood === 0 && petDisplayInfo(simDirty.slots[0]).neglected === true, 'D3 nhẹ nhàng: bẩn kéo dài không chết, chỉ tụt tâm trạng');

  ok(PET_ITEMS.revive_amulet && PET_ITEMS.revive_amulet.effect.revive, 'Phải có vật phẩm Trường Sinh Linh Giá');
});

test('23A.6 Đồng bộ APP_VERSION (1.90.0), SW (ielts-v144), Trứng giá siêu cao & Bảo mật Donate SHA-256 + CSP', () => {
  ok(APP_VERSION.localeCompare('1.90.0', undefined, { numeric: true }) >= 0, 'APP_VERSION ≥ 1.90.0');
  eq(ASSET_CACHE, 'ielts-assets-v10', 'ASSET_CACHE');
  ok(!PET_ITEMS.egg_choice, 'Không còn Trứng tự chọn');
  eq(PET_ITEMS.egg_mystery.price, 2500, 'Trứng bí ẩn giá siêu cao 2500 vàng');
  eq(PET_ITEMS.egg_gold.price, 25, 'Trứng hoàng kim giá 25 kim cương');
  ok(RARE_EGG_RATES.weekly > 0 && RARE_EGG_RATES.weekly <= 0.2, 'Tỷ lệ rớt trứng tuần thấp (hên xui)');
  ok(RARE_EGG_RATES.hard_test > 0 && RARE_EGG_RATES.hard_test <= 0.2, 'Tỷ lệ rớt trứng test khó thấp');

  // Bảo mật thông tin Donate & QR SHA-256
  ok(Object.isFrozen(DONATE_INFO), 'DONATE_INFO phải bị Object.freeze');
  eq(DONATE_INFO.accountNo, '052275580101', 'STK MB Bank chính chủ');
  eq(DONATE_INFO.phone, '0344.851.713', 'SĐT chính chủ');
  const qrBytes = fs.readFileSync(path.join(ROOT, 'img/donate-qr.jpg'));
  const actualHash = crypto.createHash('sha256').update(qrBytes).digest('hex');
  eq(actualHash, EXPECTED_QR_SHA256, 'SHA-256 của img/donate-qr.jpg phải khớp tuyệt đối');

  // Security headers trong vercel.json
  const vj = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8');
  ok(vj.includes('Content-Security-Policy') && vj.includes('X-Frame-Options') && vj.includes('Strict-Transport-Security'), 'vercel.json phải có đủ CSP/HSTS/X-Frame-Options');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  ok(+(sw.match(/const VERSION = 'ielts-v(\d+)'/) || [])[1] >= 144, 'sw.js phải từ ielts-v144 trở lên');
  ok(sw.includes("req.mode === 'navigate'") && sw.includes("cache: 'no-store'"), 'Trang HTML phải ưu tiên mạng để luôn nhận CSP mới');
  ok(sw.includes("const ASSET_CACHE = 'ielts-assets-v10'"), 'sw.js ASSET_CACHE phải khớp');
  const rem = fs.readFileSync(path.join(ROOT, 'js/reminders.js'), 'utf8');
  ok(rem.includes("updateViaCache: 'none'") && rem.includes('sw_auto_reloaded'), 'registerSWUpdate phải bỏ cache SW và tự reload 1 lần khi nâng cấp');
  const pulse = fs.readFileSync(path.join(ROOT, 'js/pulse.js'), 'utf8');
  ok(!/BASE_VISITS|ambientOnline/.test(pulse), 'v3.2.1: thanh cộng đồng chỉ hiện số thật, không còn số nền/số ngẫu nhiên');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  ok(css.includes('.today-bento-top{display:grid;grid-template-columns:minmax(0,1fr)'), 'today-bento-top dùng minmax(0,1fr) chống tràn ngang');
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  ok(!appSrc.includes('warmupHTML()') && appSrc.includes('buildCheckinWarmup'), '3 câu khởi động đã gộp vào điểm danh Streak, không còn ở cuối trang');
  for (const mod of ['./js/pet-data.js', './js/pet-engine.js', './js/donate-guard.js', './js/checkin-shop.js', './js/pet-widget.js', './img/donate-qr.jpg']) {
    ok(sw.includes(mod), `sw.js thiếu ${mod}`);
  }
});

console.log(`\nPhase 23A Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
