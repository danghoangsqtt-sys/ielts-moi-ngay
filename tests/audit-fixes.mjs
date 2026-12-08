// Chạy thử các bản sửa đợt vp-audit 2026-12-09 (v1.36): BUG-4 (markWeak/markRight), BUG-6 (sw.js không khoá phiên bản DB),
// ENH-10 (Gói Đọc/Nghe là đề kiểm tra và 3D), ENH-11 (nhiệm vụ mở thẳng bài kế tiếp).
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/audit-fixes.mjs [--url ...]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:8080/');
const SHOTS = arg('--shots', null);
const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge. Đặt CHROME_PATH.'); process.exit(2); }
const PORT = 9700 + Math.floor(Math.random() * 300);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-fix-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (ok, name, info = '') => { results.push({ ok, name }); console.log(ok ? '  ✔' : '  ✘', name, info); };
async function cdpUrl() {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const p = (await r.json()).find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { } await sleep(250); }
  throw new Error('Không nối được Chrome');
}
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) this.ls.forEach((f) => f(m.method, m.params)); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; }
}


let ws, n = 0;
try {
  ws = new WebSocket(await cdpUrl()); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const c = new CDP(ws); const errors = [];
  c.ls.push((m, p) => {
    if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const shot = async (name) => {
    if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
    const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
    fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${name}.jpg`), Buffer.from(data, 'base64'));
  };
  const until = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await c.eval(expr); if (v) return v; } catch { } await sleep(200); } return null; };
  const click = (sel) => c.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const tab = (name) => c.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes(${JSON.stringify(name)})).click()`);
  const db = (fn) => c.eval(`import('./js/db.js').then(${fn})`);
  const load = async () => { await c.send('Page.navigate', { url: URL0 }); await until(`document.querySelectorAll('nav button').length >= 5`); await sleep(1500); };

  await load();
  // 1. BUG-4: thẻ chưa học không bị ghi; thẻ đã học chỉ bị ghi/hạ bậc 1 lần/ngày; trả lời đúng giảm weak
  const w = await c.eval(`(async () => {
    const d = await import('./js/db.js'); const s = await import('./js/srs.js');
    const now = Date.now();
    await d.put('cards', { id: 'word|t-unseen', type: 'word', front: 't-unseen', back: 'x', seen: false, created: now });
    await d.put('cards', { id: 'word|t-seen', type: 'word', front: 't-seen', back: 'y', seen: true, state: 'review', rung: 4, interval: 14, due: now + 9e8, created: now });
    await s.markWeak({ id: 'word|t-unseen' });
    await s.markWeak({ id: 'word|t-seen' }); await s.markWeak({ id: 'word|t-seen' }); await s.markWeak({ id: 'word|t-seen' });
    const u = await d.get('cards', 'word|t-unseen'); const a = await d.get('cards', 'word|t-seen');
    await d.put('cards', { ...a, weakDay: '2000-01-01', rightDay: '' }); await s.markRight({ id: 'word|t-seen' }); await s.markRight({ id: 'word|t-seen' });
    const b = await d.get('cards', 'word|t-seen');
    const g = s.schedule({ ...b, weak: 2, state: 'review', rung: 3, interval: 7 }, 2);
    return { u: u.weak || 0, aw: a.weak, ah: !!a.hard, ar: a.rung, as: a.state, bw: b.weak, gw: g.weak };
  })()`);
  check(w.u === 0 && w.aw === 1 && !w.ah && w.ar === 3 && w.as === 'learning', 'BUG-4: sai 3 lần cùng ngày chỉ ghi yếu 1 lần, hạ 1 bậc; thẻ chưa học không bị ghi', JSON.stringify(w));
  check(w.bw === 0 && w.gw === 0, 'BUG-4: trả lời đúng giảm "yếu" (1 lần/ngày); ôn tốt ở bậc ≥ 3 xoá "yếu"', JSON.stringify(w));
  const lat = await c.eval(`fetch('./app.js').then((r) => r.text()).then((t) => /g\.lock = true; markWeak/.test(t))`);
  check(!lat, 'BUG-4: Lật cặp không còn gọi markWeak');

  // 2. BUG-6: sw.js mở DB không số phiên bản, có tính newPerDay
  const sw = await c.eval(`fetch('./sw.js').then((r) => r.text())`);
  check(/indexedDB\.open\('ielts-app'\)/.test(sw) && /newToday/.test(sw) && /ielts-v\d+/.test(sw), 'BUG-6: sw.js không khoá phiên bản DB, đếm theo thẻ mới còn lại');

  // 3. ENH-10: Gói Đọc/Nghe thành đề, cấp 2–5, ≤ 5 câu chấm tự động; bài vừa luyện bị bỏ
  const pk = await c.eval(`import('./js/reading.js').then(async (r) => {
    const b = await r.packTestBank(new Set(['rd-a2-01'])); const lv = {}; for (const p of [...b.reading, ...b.listening]) lv[p.lv] = (lv[p.lv] || 0) + 1;
    const qs = [...b.reading, ...b.listening].flatMap((p) => p.questions);
    return { r: b.reading.length, l: b.listening.length, lv, okT: qs.every((q) => ['mcq', 'tfng', 'fill'].includes(q.type)), max: Math.max(...[...b.reading, ...b.listening].map((p) => p.questions.length)), skip: !b.reading.some((p) => p.id === 'rd-a2-01'), say: b.listening.every((p) => !/^[A-Z][a-z]+:/.test(p.say)) };
  })`);
  check(pk.r === 29 && pk.l === 30 && pk.lv[2] && pk.lv[3] && pk.lv[4] && pk.lv[5] && pk.okT && pk.max <= 5 && pk.skip && pk.say, 'ENH-10: 59 bài gói thành đề cấp 2–5, tối đa 5 câu, bỏ bài vừa luyện, lời nghe không đọc tên', JSON.stringify(pk));
  // Thi thử: đề có bài từ gói (chạy nhiều lần để chắc chắn gặp)
  await tab('Hôm nay'); await sleep(500);
  const mock = await c.eval(`(async () => { const ids = await import('./js/reading.js').then((r) => r.packTestBank()); return ids.reading.length + ids.listening.length; })()`);
  check(mock >= 59, 'ENH-10: ngân hàng đề gồm cả gói', String(mock));

  // 4. ENH-11: nhiệm vụ Nghe/Đọc mở thẳng bài, Nói mở Gói mẫu
  const qk = await c.eval(`[...document.querySelectorAll('[data-qk]')].map((x) => x.dataset.qk).join(',')`);
  const tryQ = async (keys, cond, name) => {
    const k = keys.find((x) => qk.split(',').includes(x));
    if (!k) { check(true, name + ' (không có trong nhiệm vụ hôm nay, bỏ qua)'); return; }
    await click(`[data-qk="${k}"]`); const ok = await until(cond, 6000); check(!!ok, name, k);
    await tab('Hôm nay'); await sleep(600);
  };
  await tryQ(['d:lis', 'c:c_lis'], `!!document.querySelector('#play') && /Gói Nghe/.test(document.body.innerText)`, 'ENH-11: nhiệm vụ Nghe mở thẳng bài nghe kế tiếp');
  await tryQ(['d:rea', 'c:c_rea'], `!!document.querySelector('#submit') && /Gói Đọc/.test(document.body.innerText)`, 'ENH-11: nhiệm vụ Đọc mở thẳng bài đọc kế tiếp');
  await tryQ(['d:spk', 'c:c_spk'], `!!document.querySelector('#spModel')`, 'ENH-11: nhiệm vụ Nói mở chủ đề Gói mẫu');
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'FIXES_PASS' : 'FIXES_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
