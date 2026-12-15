// Kiểm thử Phase 26B (v1.77.0) — Tệp chuyển máy mã hóa PIN, chia sẻ Zalo, kéo-thả, hướng dẫn có hình.
// Chạy: node tests/phase26b.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  genPin, isValidPin, encryptToFile, decryptFile, parseSyncFileText, isSyncFile,
  createPinLimiter, syncFileName, shareText, KDF_ITER, PIN_MAX_TRIES, PIN_LOCK_MS,
} from '../js/sync-file.js';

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
const rejects = async (p, re, msg) => { try { await p; } catch (e) { if (!re || re.test(e.message)) return; throw new Error(`${msg}: lỗi sai "${e.message}"`); } throw new Error(msg); };

const pkg = {
  app: 'ielts-app-backup', version: 1, schemaVersion: 9, exported: '2026-12-13',
  cards: Array.from({ length: 200 }, (_, i) => ({ id: `w|word${i}`, type: 'word', front: `word${i}`, back: `nghĩa ${i}`, seen: true, interval: i % 14 })),
  texts: [],
  meta: [{ id: 'hero', value: { name: 'Đăng Hoàng' } }, { id: 'log', value: { '2026-12-12': { reviews: 40 } } }],
};
const FAST = { iter: 100000 }; // kiểm thử nhanh hơn; app dùng 600.000 vòng

await test('26B.1 PIN 6 số ngẫu nhiên & PBKDF2 ≥ 600.000 vòng mặc định', () => {
  for (let i = 0; i < 40; i++) ok(isValidPin(genPin()), 'PIN 6 số');
  ok(KDF_ITER >= 600000, 'KDF_ITER ≥ 600.000 (khuyến nghị OWASP)');
});

await test('26B.1 Khứ hồi đúng PIN; tệp KHÔNG chứa PIN hay dữ liệu rõ', async () => {
  const pin = '482913';
  const txt = await encryptToFile(pkg, pin, { ...FAST, summary: { name: 'Đăng Hoàng', cards: 200 } });
  ok(!txt.includes(pin), 'Tệp không được chứa PIN');
  ok(!txt.includes('word5') && !txt.includes('Hoàng'), 'Tệp không được lộ dữ liệu rõ');
  const obj = parseSyncFileText(txt);
  ok(isSyncFile(obj), 'Nhận dạng tệp chuyển máy');
  eq(obj.hint, { name: 'Đ***', cards: 200 }, 'Gợi ý chỉ tên viết tắt + số thẻ');
  eq(await decryptFile(obj, pin), pkg, 'Giải mã khứ hồi');
});

await test('26B.1 Sai PIN / tệp bị sửa / sai định dạng đều bị từ chối', async () => {
  const obj = parseSyncFileText(await encryptToFile(pkg, '111222', FAST));
  await rejects(decryptFile(obj, '111223'), /Sai mã PIN/, 'Sai PIN phải bị từ chối');
  const ct = Buffer.from(obj.ct, 'base64'); ct[20] ^= 1;
  await rejects(decryptFile({ ...obj, ct: ct.toString('base64') }, '111222'), /Sai mã PIN hoặc tệp đã bị thay đổi/, 'Sửa 1 byte phải bị từ chối');
  await rejects(decryptFile({ ...obj, kdf: { ...obj.kdf, iter: 10 } }, '111222'), /không hợp lệ/, 'Hạ số vòng KDF phải bị từ chối');
  await rejects(decryptFile({ app: 'khac' }, '111222'), /không phải tệp chuyển máy/, 'Tệp lạ');
  await rejects(decryptFile(obj, '12ab'), /6 chữ số/, 'PIN sai định dạng');
  let threw = false; try { parseSyncFileText('{khong-phai-json'); } catch { threw = true; } ok(threw, 'JSON hỏng');
});

await test('26B.1 Khóa thử 30 giây sau 5 lần sai PIN liên tiếp', () => {
  let t = 0; const lim = createPinLimiter(() => t);
  for (let i = 0; i < PIN_MAX_TRIES - 1; i++) { lim.fail(); ok(lim.check().ok, `Lần sai ${i + 1} vẫn được thử`); }
  lim.fail();
  ok(!lim.check().ok, 'Sai 5 lần → bị khóa');
  t += PIN_LOCK_MS + 1;
  ok(lim.check().ok, 'Hết 30 giây → thử lại được');
});

await test('26B.2 Chia sẻ Zalo: nội dung chia sẻ không chứa PIN, tên tệp dễ nhận', () => {
  ok(!/\d{6}/.test(shareText()), 'shareText không có dãy 6 số');
  ok(/^IELTS-chuyen-may-\d{4}-\d{2}-\d{2}\.txt$/.test(syncFileName(new Date(2026, 11, 13))), 'Tên tệp');
  const ui = read('js/sync-ui.js');
  ok(ui.includes('navigator.share(data)') && ui.includes('{ files: [file], title') && ui.includes('text: shareText()'), 'Dùng navigator.share tệp với shareText');
  ok(ui.includes('syncDlBtn'), 'Có nút tải tệp dự phòng');
});

await test('26B.3 Nhận bằng tệp: kéo-thả toàn trang + chọn tệp + nhập PIN + lọc an toàn & Hoàn tác', () => {
  const ui = read('js/sync-ui.js');
  ok(ui.includes('export function installSyncDropZone') && ui.includes('sync-dropall'), 'Lớp phủ kéo-thả toàn trang');
  ok(ui.includes('id="syncFileInp"') && ui.includes('showPinEntry'), 'Chọn tệp + nhập PIN');
  ok(ui.includes("applyReceivedPackage(pkg, { from: `Tệp ${fname}` })"), 'Dùng chung bộ lọc an toàn + Hoàn tác');
  ok(ui.includes('pinLimiter.check()'), 'Áp dụng khóa thử PIN');
  ok(read('app.js').includes("SYNCUI.installSyncDropZone((f) => openSyncMod(null, { file: f }))"), 'app.js gắn kéo-thả trên máy có chuột');
});

await test('26B.4 Hướng dẫn 3 bước có hình (2 cách) + nút thay thế khi P2P lỗi', () => {
  const ui = read('js/sync-ui.js');
  ok(ui.includes('const GUIDE = {') && ui.includes('code: [') && ui.includes('file: ['), 'Có 2 cách hướng dẫn');
  ok((ui.match(/svg: /g) || []).length >= 6, 'Mỗi bước có hình SVG');
  ok(ui.includes('📤 Gửi qua Zalo thay thế') && ui.includes('📥 Nhận bằng tệp thay thế'), 'Màn lỗi có nút dùng tệp thay thế');
  const css = read('styles.css');
  ok(css.includes('.sg-step') && css.includes('.sync-drop') && css.includes('.sync-dropall'), 'CSS hướng dẫn + kéo-thả');
});

await test('26B.5 SW precache sync-file.js', () => {
  ok(read('sw.js').includes("'./js/sync-file.js'"), 'SW precache sync-file.js');
});

console.log(`\nPhase 26B Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
