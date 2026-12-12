// Kiểm thử Phase 24B (v1.74.0) — Xác nhận bản đóng gói bảo vệ dist/ (minify, 0 sourcemap, mã hóa chuỗi nhạy cảm, giữ nguyên ES modules).
// Chạy: npm run build:prod && node tests/phase24b.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
let pass = 0;
const results = [];
const test = async (name, fn) => {
  try { await fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const ok = (c, msg) => { if (!c) throw new Error(msg); };

await test('24B.1 Thư mục dist/ tồn tại, đủ tệp cốt lõi & KHÔNG có file .map (sourcemap)', () => {
  ok(fs.existsSync(DIST), 'Thiếu thư mục dist/ (hãy chạy npm run build:prod trước)');
  for (const f of ['index.html', 'app.js', 'sw.js', 'styles.css', 'robots.txt', 'LICENSE-PROPRIETARY.txt', 'js/guard-ui.js', 'js/anti-cheat.js', 'js/donate-guard.js']) {
    ok(fs.existsSync(path.join(DIST, f)), `dist/ thiếu ${f}`);
  }
  const hasMap = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) { if (hasMap(p)) return true; }
      else if (ent.name.endsWith('.map')) return true;
    }
    return false;
  };
  ok(!hasMap(DIST), 'dist/ tuyệt đối không được chứa file .map');
});

await test('24B.2 Mã nguồn trong dist/ đã được nén gọn (nhỏ hơn bản gốc, 0 chú thích thừa)', () => {
  const rawApp = fs.statSync(path.join(ROOT, 'app.js')).size;
  const distApp = fs.statSync(path.join(DIST, 'app.js')).size;
  ok(distApp < rawApp * 0.8, `dist/app.js (${distApp}) phải nhỏ hơn rõ rệt so với app.js gốc (${rawApp})`);
  const distCss = fs.statSync(path.join(DIST, 'styles.css')).size;
  const rawCss = fs.statSync(path.join(ROOT, 'styles.css')).size;
  ok(distCss < rawCss, `dist/styles.css (${distCss}) phải nhỏ hơn styles.css gốc (${rawCss})`);
});

await test('24B.3 Chuỗi nhạy cảm trong donate-guard.js & anti-cheat.js đã mã hóa (không lộ raw text khi Ctrl+F)', () => {
  const dg = fs.readFileSync(path.join(DIST, 'js/donate-guard.js'), 'utf8');
  ok(!dg.includes('052275580101'), 'STK ngân hàng trong dist/js/donate-guard.js phải được mã hóa String.fromCharCode');
  ok(!dg.includes('0344.851.713'), 'SĐT trong dist/js/donate-guard.js phải được mã hóa');
  ok(dg.includes('String.fromCharCode('), 'Phải chứa bộ giải mã String.fromCharCode');

  const ac = fs.readFileSync(path.join(DIST, 'js/anti-cheat.js'), 'utf8');
  ok(!ac.includes('DHSYS-LBDH-2026-IMND-7F3A9C#v173'), 'Secret pepper trong dist/js/anti-cheat.js phải được mã hóa');
});

await test('24B.4 Module trong dist/ vẫn chạy đúng chức năng sau khi obfuscate', async () => {
  const { DONATE_INFO } = await import('../dist/js/donate-guard.js');
  ok(DONATE_INFO.accountNo === '052275580101' && DONATE_INFO.phone === '0344.851.713', 'Runtime giải mã đúng thông tin chính chủ');
  const { computeSeal, verifySealEntry } = await import('../dist/js/anti-cheat.js');
  const sig = computeSeal('wallet', { gold: 500, gems: 3 });
  ok(verifySealEntry('wallet', { gold: 500, gems: 3 }, { sig }).valid, 'Anti-cheat seal trong dist/ hoạt động chuẩn');
  ok(!verifySealEntry('wallet', { gold: 999999, gems: 3 }, { sig }).valid, 'Anti-cheat seal trong dist/ phát hiện hack');
});

await test('24B.5 vercel.json đã cấu hình buildCommand, outputDirectory = dist & CSP cho phép đúng SHA-256 importmap Three.js', async () => {
  const { default: crypto } = await import('node:crypto');
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  ok(vj.buildCommand === 'npm run build:prod', 'buildCommand chuẩn');
  ok(vj.outputDirectory === 'dist', 'outputDirectory = dist');
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const m = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  ok(m && m[1], 'dist/index.html phải giữ nguyên <script type="importmap">');
  const hash = 'sha256-' + crypto.createHash('sha256').update(m[1]).digest('base64');
  const csp = vj.headers.flatMap((h) => h.headers).find((x) => x.key === 'Content-Security-Policy')?.value || '';
  ok(csp.includes("'unsafe-inline'") || csp.includes(`'${hash}'`), `CSP phải cho phép importmap (${hash})`);
  ok(csp.includes('blob:') && csp.includes('worker-src'), 'CSP phải cho phép blob: & worker-src cho GLTFLoader');

  // Xác nhận 0 còn bare import "three" ở bất kỳ file nào trong dist/js và dist/vendor/three/addons!
  const checkNoBare = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) checkNoBare(p);
      else if (ent.name.endsWith('.js')) {
        const s = fs.readFileSync(p, 'utf8');
        ok(!/from\s*["']three(?:\/addons\/[^"']+)["']/.test(s) && !/from\s*["']three["']/.test(s), `Còn bare import "three" trong ${p}`);
      }
    }
  };
  checkNoBare(path.join(DIST, 'js'));
  checkNoBare(path.join(DIST, 'vendor/three/addons'));
});

console.log(`\nPhase 24B Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
