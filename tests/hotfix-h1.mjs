// Kiểm thử hồi quy Phase H1 (v3.25.1 · ielts-v200):
// - SKIP_WORDS export & import trong app.js (vá ReferenceError ở cmatch)
// - recordSeal() dùng updateMeta nguyên tử (không mất seal khi ghi song song)
// - db.js tx() có onabort & db() reset dbp khi mở lỗi
// - api/dict.js chỉ cache s-maxage=86400 khi thành công có dữ liệu (no-store khi lỗi/rỗng)
// - vercel.json CSP không còn esm.sh; build-protected.mjs giữ comment bản quyền index.html
// - app.js render() bọc try/finally & go() gọi cleanupViewTimers()
// - js/band45.js sửa chữ ký cardToolsHTML/deepCardSectionsHTML & esc(deepCard.img)
// - js/pet-world.js dọn WebGL scene/forceContextLoss & bỏ shadowMap mỗi 2 frame
// - js/world3d.js sửa #wHp & giới hạn root.__dbg cho localhost
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SKIP_WORDS } from '../js/srs.js';
import dictHandler from '../api/dict.js';

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✅ ${name}`);
  } catch (err) {
    failed++;
    console.error(`❌ ${name}: ${err.message}`);
  }
}

await test('H1.1 SKIP_WORDS được export từ js/srs.js và import vào app.js', () => {
  assert.equal(SKIP_WORDS instanceof Set, true);
  assert.equal(SKIP_WORDS.has('the'), true);
  assert.equal(SKIP_WORDS.has('curriculum'), false);
  const appSrc = readFileSync('app.js', 'utf8');
  assert.match(appSrc, /import\s*\{[^}]*\bSKIP_WORDS\b[^}]*\}\s*from\s*'\.\/js\/srs\.js'/);
});

await test('H1.2 recordSeal() dùng updateMeta nguyên tử chống race condition', () => {
  const src = readFileSync('js/anti-cheat.js', 'utf8');
  assert.match(src, /import\s*\{[^}]*\bupdateMeta\b[^}]*\}\s*from\s*'\.\/db\.js'/);
  const fnBody = src.slice(src.indexOf('export async function recordSeal'), src.indexOf('export async function verifyAndHealProtectedData'));
  assert.match(fnBody, /\bupdateMeta\s*\(\s*SEAL_KEY/);
  assert.doesNotMatch(fnBody, /\bsetMeta\s*\(\s*SEAL_KEY/);
});

await test('H1.3 js/db.js có onabort cho tx() và reset dbp=null khi open lỗi', () => {
  const src = readFileSync('js/db.js', 'utf8');
  assert.match(src, /r\.onerror\s*=\s*\(\)\s*=>\s*\{\s*dbp\s*=\s*null;/);
  assert.match(src, /t\.onabort\s*=\s*\(\)\s*=>\s*rej/);
});

await test('H1.4 app.js render() bọc try/finally & go() dọn timers/mic', () => {
  const src = readFileSync('app.js', 'utf8');
  assert.match(src, /function cleanupViewTimers\(\)/);
  assert.match(src, /function go\([^)]*\)\s*\{\s*cleanupViewTimers\(\);/);
  assert.match(src, /try\s*\{\s*await view\(el\);\s*\}\s*finally\s*\{\s*el\.inert = false;\s*mo\.disconnect\(\);\s*\}/);
});

await test('H1.5 js/band45.js truyền đúng object cho vocab-card và thoát HTML deepCard.img', () => {
  const src = readFileSync('js/band45.js', 'utf8');
  assert.match(src, /cardToolsHTML\(deepCard,\s*\{\s*accent:\s*'en-GB'\s*\}\)/);
  assert.match(src, /deepCardSectionsHTML\(deepCard,\s*\{\s*pool:\s*\[\],\s*masked:\s*false\s*\}\)/);
  assert.match(src, /<div class="pic big">\$\{esc\(deepCard\.img\)\}<\/div>/);
});

await test('H1.6 js/pet-world.js & js/world3d.js dọn GPU, bỏ shadowMap churn và khoá __dbg localhost', () => {
  const pw = readFileSync('js/pet-world.js', 'utf8');
  assert.doesNotMatch(pw, /frameNo % 2 === 0\) renderer\.shadowMap\.needsUpdate = true/);
  assert.match(pw, /scene\.traverse\(/);
  assert.match(pw, /renderer\.forceContextLoss\?\.\(\)/);
  const w3 = readFileSync('js/world3d.js', 'utf8');
  assert.doesNotMatch(w3, /if \(!zoneChanged\) \{ mapT = 0\.2; return; \}/);
  assert.match(w3, /if \(\/\^\(localhost\|127\\\.0\\\.0\\\.1\)\$\/\.test\(location\.hostname\)\)/);
});

await test('H1.7 api/dict.js đặt Cache-Control no-store khi lỗi hoặc rỗng, chỉ cache 24h khi có kết quả', async () => {
  const origFetch = globalThis.fetch;
  const makeRes = () => {
    const headers = {};
    return {
      headers,
      statusCode: 0,
      body: null,
      setHeader(k, v) { headers[k.toLowerCase()] = v; },
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; },
    };
  };
  try {
    // 1) Upstream fail -> no-store
    globalThis.fetch = async () => ({ ok: false, status: 503 });
    const rFail = makeRes();
    await dictHandler({ method: 'GET', headers: {}, query: { q: 'testword', dir: 'en' } }, rFail);
    assert.equal(rFail.headers['cache-control'], 'no-store');
    assert.equal(rFail.body.entries.length, 0);

    // 2) Upstream success -> s-maxage=86400
    globalThis.fetch = async (url) => {
      if (String(url).includes('translate.googleapis.com')) {
        return { ok: true, json: async () => [[['thử nghiệm', 'test']], [['noun', ['thử nghiệm']]]] };
      }
      return { ok: true, json: async () => [{ phonetic: '/test/', meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'a procedure', example: 'Take a test.' }] }] }] };
    };
    const rOk = makeRes();
    await dictHandler({ method: 'GET', headers: {}, query: { q: 'test', dir: 'en' } }, rOk);
    assert.match(rOk.headers['cache-control'], /s-maxage=86400/);
    assert.equal(rOk.body.entries.length > 0, true);
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('H1.8 vercel.json không còn esm.sh & build-protected.mjs giữ comment bản quyền', () => {
  const vj = readFileSync('vercel.json', 'utf8');
  assert.doesNotMatch(vj, /esm\.sh/);
  const bp = readFileSync('tools/build-protected.mjs', 'utf8');
  assert.match(bp, /Dau ban quyen:/);
});

console.log(`\nKết quả hotfix-h1: ${passed} đạt, ${failed} lỗi`);
if (failed) process.exit(1);
