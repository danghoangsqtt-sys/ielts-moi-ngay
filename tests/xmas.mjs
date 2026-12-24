// Kiểm thử trang trí Noel (v3.30.0). Chạy: node tests/xmas.mjs
import fs from 'node:fs';
import path from 'node:path';
import { isXmasSeason, xmasEnabled, isCalmScreen, isHubScreen, snowCount } from '../js/xmas.js';
import { APP_VERSION, DEFAULTS } from '../js/balance.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let pass = 0; const out = [];
const test = (name, fn) => { try { fn(); pass++; out.push(`  ✓ ${name}`); } catch (e) { out.push(`  ✗ ${name}\n      ${e.message}`); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const D = (y, m, d) => new Date(y, m - 1, d, 12);

test('Mùa Noel: 01/12 → 05/01, ngoài khoảng là tắt', () => {
  ok(isXmasSeason(D(2026, 12, 1)), '01/12 bật'); ok(isXmasSeason(D(2026, 12, 24)), '24/12 bật'); ok(isXmasSeason(D(2026, 12, 31)), '31/12 bật');
  ok(isXmasSeason(D(2027, 1, 1)), '01/01 bật'); ok(isXmasSeason(D(2027, 1, 5)), '05/01 bật');
  ok(!isXmasSeason(D(2027, 1, 6)), '06/01 tắt'); ok(!isXmasSeason(D(2026, 11, 30)), '30/11 tắt'); ok(!isXmasSeason(D(2026, 7, 4)), 'tháng 7 tắt');
});
test('Công tắc off luôn thắng mùa; auto theo mùa', () => {
  ok(!xmasEnabled('off', D(2026, 12, 24)), 'off tắt hẳn'); ok(xmasEnabled('auto', D(2026, 12, 24)), 'auto bật trong mùa');
  ok(xmasEnabled(undefined, D(2026, 12, 24)), 'chưa đặt = auto'); ok(!xmasEnabled('auto', D(2026, 3, 1)), 'auto tắt ngoài mùa');
});
test('Chỉ trang Hôm nay (không vào bài con) mới hiện hiệu ứng động', () => {
  ok(isCalmScreen('today', null), 'Hôm nay'); ok(!isCalmScreen('today', 'road'), 'bài con của Hôm nay yên tĩnh');
  for (const t of ['review', 'games', 'practice', 'library', 'more']) ok(!isCalmScreen(t, null), `${t} yên tĩnh`);
});
test('Trang trí nút/khung: mọi hub trừ Ôn tập và bài con', () => {
  for (const x of ['today', 'games', 'practice', 'library', 'more']) ok(isHubScreen(x, null), `${x} được trang trí`);
  ok(!isHubScreen('review', null), 'Ôn tập không'); ok(!isHubScreen('library', 'cur:x'), 'bài con không'); ok(!isHubScreen('today', 'road'), 'sub Hôm nay không');
  const css = read('styles.css'); ok(/body\.xmas-deco \.game-tile/.test(css) && /body\.xmas-deco \.lib-card/.test(css), 'CSS khung hub');
});
test('Số bông tuyết: thưa trên điện thoại', () => { ok(snowCount(390) < snowCount(1280), 'điện thoại ít hơn'); ok(snowCount(390) <= 24, '≤ 24'); });
test('Mặc định cài đặt xmas = auto', () => { ok(DEFAULTS.xmas === 'auto', `nhận ${DEFAULTS.xmas}`); });
test('Phiên bản 3.30.2 đồng bộ package/balance/sw và xmas.js nằm trong ASSETS', () => {
  ok(APP_VERSION === '3.30.2', 'APP_VERSION'); ok(JSON.parse(read('package.json')).version === '3.30.2', 'package.json');
  const sw = read('sw.js'); ok(/VERSION = 'ielts-v207'/.test(sw), 'VERSION sw'); ok(sw.includes("'./js/xmas.js'"), 'ASSETS có xmas.js');
});
test('Không đụng điểm: xmas.js không gọi award/EXP/vàng/âm thanh', () => {
  const src = read('js/xmas.js').replace(/\/\/.*$/gm, '');
  ok(!/award|exp\b|gold|updateMeta\('log'|AudioContext|new Audio|beep\(/i.test(src), 'xmas.js không được cộng điểm hay phát âm thanh');
});
test('CSS: lớp phủ không chặn chạm, nằm dưới nội dung, tôn trọng reduced-motion', () => {
  const css = read('styles.css'); const blk = css.slice(css.indexOf('Trang trí Noel (v3.30.0)'));
  ok(/#xmasSnow\{[^}]*pointer-events:none/.test(blk), 'snow pointer-events none'); ok(/#xmasSnow\{[^}]*z-index:-1/.test(blk), 'snow z-index -1');
  ok(/\.xmas \.top::after\{[^}]*pointer-events:none/.test(blk), 'đèn pointer-events none'); ok(/prefers-reduced-motion:reduce/.test(blk), 'reduced-motion');
  ok(/body\.xmas-quiet/.test(blk), 'có xmas-quiet');
});
test('Cây thông + ông già Noel + trang trí nút/khung/tab, chỉ ở màn yên', () => {
  const css = read('styles.css'); const src = read('js/xmas.js'); const a = read('app.js');
  ok(src.includes('export function mountXmasScene') && src.includes('Ho ho ho'), 'có cảnh cây thông + ông già Noel');
  ok(a.includes('mountXmasScene(el)'), 'app gắn cảnh vào Hôm nay');
  ok(css.includes('body.xmas-deco .btn.primary') && css.includes('body.xmas-deco .card'), 'nút và khung chỉ trang trí ở màn hub (xmas-deco)');
  ok(css.includes('body.xmas .tabs::after'), 'thanh tab có sọc kẹo');
  ok(/\.xmas-scene \.wave\{[^}]*animation/.test(css) && /prefers-reduced-motion:reduce\)\{\.xmas-scene/.test(css), 'cảnh động nhưng tắt khi reduced-motion');
});
test('app.js nối đủ: init, sync sau render, công tắc Cài đặt', () => {
  const a = read('app.js');
  ok(a.includes("from './js/xmas.js'") && a.includes('initXmas({ getMeta, setMeta })'), 'init'); ok(/syncXmas\(\{ tab: state\.tab, sub: state\.sub, mode: S\.xmas \}\)/.test(a), 'sync render');
  ok(a.includes('id="xmasToggle"') && a.includes("saveS({ xmas: e.target.checked ? 'auto' : 'off' })"), 'công tắc');
});

console.log(out.join('\n')); console.log(`\n${pass}/${out.length} đạt`);
process.exit(pass === out.length ? 0 : 1);
