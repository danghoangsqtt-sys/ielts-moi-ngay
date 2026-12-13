// Kiểm thử Phase 26A (v1.76.0) — Bảo mật nhập dữ liệu + Chuyển máy P2P mã hóa.
// Chạy: node tests/phase26a.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { computeSeal } from '../js/anti-cheat.js';
import { sanitizePackage, packageProblem, DEVICE_META_KEYS, SYNC_LIMITS, reportText } from '../js/sync-guard.js';
import {
  genCode, genSecret, isValidCode, qrPayload, parseQrPayload, makeKeyPair, deriveSession,
  sealPayload, openPayload, splitChunks, joinChunks, summarizeData, isRiskyOverwrite, MAX_PLAIN_BYTES,
} from '../js/device-sync.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let pass = 0;
const results = [];
const test = async (name, fn) => {
  try { await fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const rejects = async (p, msg) => { try { await p; } catch { return; } throw new Error(msg); };

const sealOf = (key, value) => ({ sig: computeSeal(key, value), snap: value, at: 1 });
function makePkg({ gold = 500, sealGold = true, forgeGold = false, extraMeta = [] } = {}) {
  const wallet = { gold, gems: 3 };
  const seals = {};
  if (sealGold) seals.wallet = sealOf('wallet', forgeGold ? { gold: 10, gems: 3 } : wallet);
  return {
    app: 'ielts-app-backup', version: 1, schemaVersion: 9, exported: '2026-12-13',
    cards: [{ id: 'w|apple', type: 'word', front: 'apple', back: 'táo', seen: true, interval: 10 }],
    texts: [],
    meta: [
      { id: 'wallet', value: wallet },
      { id: '__seals__', value: seals },
      { id: 'notify', value: { on: true, webPush: true } },
      { id: '__clock__', value: { maxTs: 9e15 } },
      { id: 'log', value: { '2026-12-12': { reviews: 5 } } },
      ...extraMeta,
    ],
  };
}
const localMeta = [
  { id: 'wallet', value: { gold: 40, gems: 0 } },
  { id: '__seals__', value: { wallet: sealOf('wallet', { gold: 40, gems: 0 }) } },
  { id: 'notify', value: { on: false } },
  { id: '__clock__', value: { maxTs: 1 } },
];
const metaOf = (data, id) => data.meta.find((m) => m.id === id)?.value;

await test('26A.1 Gói hợp lệ có niêm phong đúng → nhận vàng của máy gửi', () => {
  const { data, report } = sanitizePackage(makePkg({ gold: 500 }), localMeta);
  eq(metaOf(data, 'wallet').gold, 500, 'Vàng từ gói hợp lệ');
  ok(report.protectedOk.includes('wallet'), 'wallet phải được xác minh');
});

await test('26A.1 (S2) Sửa vàng + XÓA niêm phong → giữ vàng máy nhận', () => {
  const { data, report } = sanitizePackage(makePkg({ gold: 999999, sealGold: false }), localMeta);
  eq(metaOf(data, 'wallet').gold, 40, 'Phải giữ vàng máy nhận');
  ok(report.protectedKept.includes('wallet'), 'Phải báo giữ wallet');
  ok(reportText(report).includes('vàng'), 'Thông báo dễ hiểu');
  eq(metaOf(data, '__seals__').wallet.sig, computeSeal('wallet', { gold: 40, gems: 0 }), 'Niêm phong phải là của máy nhận');
});

await test('26A.1 (S2) Sửa vàng nhưng giữ niêm phong cũ (sai chữ ký) → giữ vàng máy nhận', () => {
  const { data } = sanitizePackage(makePkg({ gold: 999999, forgeGold: true }), localMeta);
  eq(metaOf(data, 'wallet').gold, 40, 'Niêm phong sai → không tin');
});

await test('26A.1 Khóa riêng thiết bị (notify, __clock__) giữ của máy nhận', () => {
  const { data, report } = sanitizePackage(makePkg(), localMeta);
  eq(metaOf(data, 'notify'), { on: false }, 'notify của máy nhận');
  eq(metaOf(data, '__clock__'), { maxTs: 1 }, 'Mốc chống tua giờ của máy nhận');
  ok(report.deviceKept.includes('notify') && report.deviceKept.includes('__clock__'), 'Báo cáo khóa thiết bị');
  for (const k of ['notify', '__clock__', 'wallpaperBg']) ok(DEVICE_META_KEYS.includes(k), `Thiếu ${k}`);
});

await test('26A.1 Gói độc hại / sai định dạng bị từ chối, dữ liệu máy nhận không đổi', () => {
  ok(packageProblem(null), 'null');
  ok(packageProblem({ app: 'khac', cards: [], texts: [], meta: [] }), 'Sai app');
  ok(packageProblem({ ...makePkg(), cards: [{ id: '__proto__' }] }), 'id __proto__');
  ok(packageProblem({ ...makePkg(), cards: [{ noid: 1 }] }), 'thiếu id');
  ok(packageProblem({ ...makePkg(), cards: [{ id: 'x', big: 'a'.repeat(SYNC_LIMITS.maxRecordBytes + 10) }] }), 'Bản ghi quá lớn');
  let threw = false; try { sanitizePackage({ app: 'x' }, localMeta); } catch (e) { threw = /chưa bị thay đổi/.test(e.message); }
  ok(threw, 'Phải ném lỗi tiếng Việt an toàn');
});

await test('26A.3 Mã 6 số, bí mật QR & phân tích QR', () => {
  for (let i = 0; i < 50; i++) ok(isValidCode(genCode()), 'Mã phải đúng 6 số');
  const s = genSecret(); ok(s.length >= 20, 'Bí mật ≥ 128-bit');
  eq(parseQrPayload(qrPayload('012345', s, 'https://x.app/')), { code: '012345', secret: s }, 'QR khứ hồi');
  eq(parseQrPayload(' 654321 '), { code: '654321', secret: '' }, 'Gõ tay 6 số');
  eq(parseQrPayload('https://evil/#pvp=1234'), null, 'QR lạ → null');
});

await test('26A.3 ECDH: 2 máy ra cùng mã xác minh; sai bí mật QR → khác mã', async () => {
  const A = await makeKeyPair(); const B = await makeKeyPair();
  const sa = await deriveSession(A.kp, A.pubJwk, B.pubJwk, '123456', 'secretXYZsecretXYZ12');
  const sb = await deriveSession(B.kp, B.pubJwk, A.pubJwk, '123456', 'secretXYZsecretXYZ12');
  eq(sa.sas, sb.sas, 'SAS 2 phía phải trùng');
  ok(/^[A-Z0-9]{4}$/.test(sa.sas), 'SAS 4 ký tự');
  const sc = await deriveSession(B.kp, B.pubJwk, A.pubJwk, '123456', 'SAI-bi-mat-khac-0000');
  ok(sc.sas !== sa.sas, 'Sai bí mật → SAS khác');
  await rejects(deriveSession(A.kp, A.pubJwk, { kty: 'RSA' }, '123456'), 'Khóa máy kia sai định dạng phải bị từ chối');
});

await test('26A.3 Mã hóa khứ hồi + nén + chia khúc; sửa 1 byte bị từ chối; sai khóa bị từ chối', async () => {
  const A = await makeKeyPair(); const B = await makeKeyPair();
  const sa = await deriveSession(A.kp, A.pubJwk, B.pubJwk, '111111');
  const sb = await deriveSession(B.kp, B.pubJwk, A.pubJwk, '111111');
  const pkg = makePkg();
  const sealed = await sealPayload(pkg, sa.aesKey);
  const chunks = splitChunks(sealed.ct, 1024);
  const ct = joinChunks(chunks, sealed.ct.length);
  eq(await openPayload({ ...sealed, ct }, sb.aesKey), pkg, 'Khứ hồi');
  const bad = new Uint8Array(sealed.ct); bad[5] ^= 1;
  await rejects(openPayload({ ...sealed, ct: bad }, sb.aesKey), 'Sửa 1 byte phải bị từ chối');
  const C = await makeKeyPair();
  const sc = await deriveSession(C.kp, C.pubJwk, A.pubJwk, '111111');
  await rejects(openPayload(sealed, sc.aesKey), 'Kẻ chen giữa (khóa khác) không mở được');
  await rejects(sealPayload({ big: 'x'.repeat(MAX_PLAIN_BYTES + 1) }, sa.aesKey), 'Gói > 25MB phải bị từ chối');
});

await test('26A.4 Tóm tắt 2 máy & cảnh báo ghi đè rủi ro', () => {
  const s = summarizeData(makePkg());
  eq([s.cards, s.learned, s.studyDays, s.gold], [1, 1, 1, 500], 'Tóm tắt');
  ok(isRiskyOverwrite({ seen: 0, learned: 0, studyDays: 0, tier: 0 }, { seen: 300, learned: 80, studyDays: 20, tier: 5 }), 'Máy gửi trống → rủi ro');
  ok(!isRiskyOverwrite({ seen: 300, learned: 80, studyDays: 20, tier: 5 }, { seen: 0, learned: 0, studyDays: 0, tier: 0 }), 'Máy nhận trống → không rủi ro');
});

await test('26A.2 (S3) Thư viện đóng gói cục bộ, khớp SHA-256, không còn esm.sh cho PeerJS/QR', () => {
  const man = JSON.parse(read('vendor/libs.manifest.json'));
  for (const name of ['peerjs', 'qrcode', 'jsqr']) {
    const lib = man.libs[name]; ok(lib, `Thiếu ${name}`);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, lib.file))).digest('hex');
    eq(sha, lib.sha256, `SHA-256 ${name}`);
  }
  const net = read('js/pet-pvp-net.js');
  ok(!net.includes('esm.sh'), 'pet-pvp-net.js không còn tải esm.sh');
  ok(net.includes('../vendor/peerjs/peerjs.esm.js') && net.includes('../vendor/qrcode/qrcode.esm.js'), 'Dùng vendor cục bộ');
});

await test('26A.5 CSP camera=(self), nút Thiết bị & Đồng bộ, SW precache mô-đun mới', () => {
  const vj = read('vercel.json');
  ok(vj.includes('camera=(self)') && !vj.includes('camera=()'), 'Permissions-Policy camera=(self)');
  const sw = read('sw.js');
  for (const m of ['./js/sync-guard.js', './js/device-sync.js', './js/sync-apply.js', './js/sync-ui.js', './vendor/peerjs/peerjs.esm.js', './vendor/qrcode/qrcode.esm.js', './vendor/jsqr/jsqr.esm.js']) ok(sw.includes(m), `SW thiếu ${m}`);
  ok(read('js/srs.js').includes('sanitizePackage(b, await all(\'meta\'))'), 'restoreBackup phải lọc gói (S2)');
});

console.log(`\nPhase 26A Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
