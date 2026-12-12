// Kiểm thử Phase 24A (v1.73.0) — Bảo vệ bản quyền, Anti-Bot, Domain Lock, Anti-Cheat & Khóa Từ điển PvP.
// Chạy: node tests/phase24a.mjs
import fs from 'node:fs';
import path from 'node:path';
globalThis.window = globalThis.window || {};
import { isAllowedHost, COPYRIGHT_ID } from '../js/guard-ui.js';
import { computeSeal, verifySealEntry, PROTECTED_META_KEYS } from '../js/anti-cheat.js';
const { isDictLocked, setDictLocked } = await import('../js/dict.js');
import middleware from '../middleware.js';

const ROOT = path.resolve(import.meta.dirname, '..');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

test('24A.1 Domain Lock: cho phép localhost & ielts-moi-ngay*.vercel.app, chặn domain clone lạ', () => {
  ok(isAllowedHost('localhost'), 'localhost OK');
  ok(isAllowedHost('127.0.0.1'), '127.0.0.1 OK');
  ok(isAllowedHost('ielts-moi-ngay.vercel.app'), 'vercel chính chủ OK');
  ok(isAllowedHost('ielts-moi-ngay-preview123.vercel.app'), 'vercel preview OK');
  ok(!isAllowedHost('fake-clone-ielts.com'), 'domain lạ phải bị chặn');
  ok(!isAllowedHost('evil.vercel.app'), 'vercel của người khác phải bị chặn');
  ok(COPYRIGHT_ID.includes('DHSYS-LBDH-2026'), 'Giữ mã bản quyền DHsystem');
});

test('24A.2 Anti-Cheat Seal: phát hiện sửa tay Vàng / Linh Thú trong IndexedDB', () => {
  ok(PROTECTED_META_KEYS.includes('wallet') && PROTECTED_META_KEYS.includes('spiritPets'), 'Bảo vệ wallet & spiritPets');
  const orig = { gold: 150, gems: 2 };
  const sig = computeSeal('wallet', orig);
  ok(verifySealEntry('wallet', { gems: 2, gold: 150 }, { sig }).valid, 'Cùng giá trị khác thứ tự khóa vẫn hợp lệ');
  ok(!verifySealEntry('wallet', { gold: 999999, gems: 2 }, { sig }).valid, 'Sửa tay vàng thành 999999 phải bị phát hiện!');
});

test('24A.3 Anti-Bot Middleware & robots.txt & LICENSE-PROPRIETARY.txt', () => {
  ok(fs.existsSync(path.join(ROOT, 'robots.txt')), 'Có robots.txt');
  ok(fs.existsSync(path.join(ROOT, 'LICENSE-PROPRIETARY.txt')), 'Có LICENSE-PROPRIETARY.txt');
  const botReq = new Request('https://ielts-moi-ngay.vercel.app/', { headers: { 'user-agent': 'HTTrack 3.49' } });
  const botRes = middleware(botReq);
  ok(botRes && botRes.status === 403, 'HTTrack phải bị chặn 403');
  const hotlinkReq = new Request('https://ielts-moi-ngay.vercel.app/data/tests.json', {
    headers: { 'user-agent': 'Mozilla/5.0 Chrome/120', 'sec-fetch-site': 'cross-site' },
  });
  const hlRes = middleware(hotlinkReq);
  ok(hlRes && hlRes.status === 403, 'Cross-site scraping /data/*.json phải bị chặn 403');
  const normalReq = new Request('https://ielts-moi-ngay.vercel.app/', {
    headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15' },
  });
  eq(middleware(normalReq), undefined, 'Trình duyệt người học bình thường đi qua bình thường');
});

test('24A.4 Khóa Từ điển khi vào PvP và mở lại khi thoát trận', () => {
  eq(isDictLocked(), false, 'Mặc định Từ điển mở bình thường khi học');
  setDictLocked(true);
  eq(isDictLocked(), true, 'Trong trận PvP phải khóa Từ điển');
  setDictLocked(false);
  eq(isDictLocked(), false, 'Thoát PvP phải mở lại Từ điển');
});

test('24A.5 Service Worker precache guard-ui.js & anti-cheat.js, CSS có @media print & dict-floating', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  ok(sw.includes('./js/guard-ui.js') && sw.includes('./js/anti-cheat.js'), 'sw.js phải cache guard-ui & anti-cheat');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  ok(css.includes('@media print') && css.includes('.dict-overlay.dict-floating') && css.includes('.dh-curtain'), 'styles.css đủ lớp bảo vệ & từ điển nổi');
});

console.log(`\nPhase 24A Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
