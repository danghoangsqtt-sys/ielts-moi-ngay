// Chạy thử Gói Nói (v1.35) trong Chrome headless: thẻ "📘 Gói mẫu" ở Luyện tập › Nói có 12 chủ đề Part 1/2/3,
// mỗi chủ đề có cụm từ (chạm để nghe) và hội thoại mẫu song ngữ (nghe 2 giọng), nói đủ thời gian mới được ✓ và EXP Nói,
// nói quá ngắn không được gì, không lỗi JS. Micro giả của Chrome; đồng hồ được tua nhanh.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/speaking-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-spk-'));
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
  const fast = (ms) => c.eval(`(() => { if (!window.__si) window.__si = window.setInterval; window.setInterval = (f, t) => window.__si(f, t === 1000 ? ${ms} : t); return 1; })()`);
  const speakLog = () => db(`async (m) => { const u = await import('./js/utils.js'); return { n: ((await m.getMeta('log', {}))[u.dstr()] || {}).speak || 0, pk: await m.getMeta('spkpack', {}) }; }`);

  await load();
  // 1. Luyện tập › Nói › Gói mẫu: 12 chủ đề chia Part 1/2/3
  await tab('Luyện tập'); await until(`!!document.querySelector('[data-k="speak"]')`); await click('[data-k="speak"]');
  await until(`!!document.querySelector('[data-sp="pack"]')`); await click('[data-sp="pack"]');
  const sec = await until(`document.querySelectorAll('[data-spp]').length >= 12 && [...document.querySelectorAll('.section')].map((s) => s.innerText).join(' | ')`);
  check(!!sec && /Part 1/.test(sec) && /Part 2/.test(sec) && /Part 3/.test(sec), 'Gói mẫu có 12 chủ đề, chia Part 1 / 2 / 3', sec || '');
  await shot('goi-noi');

  // 2. Mở chủ đề: câu hỏi, cụm từ có nút nghe, bài mẫu song ngữ đóng sẵn
  await click('[data-spp="sp-p1-home"]'); await until(`!!document.querySelector('#spModel')`);
  const v = await c.eval(`({ q: document.querySelectorAll('.card ul li').length, ph: document.querySelectorAll('.card .list .spk').length, open: document.querySelector('#spModel').open, vi: document.querySelectorAll('#spModel .passage p .muted').length })`);
  check(v.q === 3 && v.ph === 5 && !v.open && v.vi === 6, 'Chủ đề có 3 câu hỏi, 5 cụm từ có nút nghe, bài mẫu 6 lượt song ngữ (đóng sẵn)', JSON.stringify(v));
  await shot('chu-de');

  // 3. Nghe bài mẫu: đọc lời tiếng Anh bằng 2 giọng, không đọc phần tiếng Việt
  await c.eval(`window.__said = []; speechSynthesis.speak = (u) => { window.__said.push([u.text, u.pitch, u.voice ? u.voice.name : '']); setTimeout(() => u.onend && u.onend(), 5); }; 1`);
  await click('#spModelPlay'); await sleep(400);
  const said = await c.eval(`window.__said`);
  const kinds = new Set(said.map((x) => x[1] + '|' + x[2]));
  check(said.length >= 6 && kinds.size >= 2 && !said.some((x) => /[ăơưđ]/.test(x[0])), 'Bài mẫu đọc tiếng Anh bằng 2 giọng', `${said.length} câu · ${kinds.size} giọng`);
  await c.eval(`window.__said = []; document.querySelector('.card .list .spk').click(); 1`); await sleep(200);
  const one = await c.eval(`window.__said.map((x) => x[0]).join(' ')`);
  check(/small flat/.test(one), 'Chạm cụm từ thì đọc cụm từ đó', one);

  // 4. Nói quá ngắn (5 giây): không cộng lượt nói, không ✓
  const b0 = await speakLog();
  await fast(1000); await click('#rec'); await until(`/Dừng/.test(document.querySelector('#rec')?.innerText)`); await sleep(5300); await click('#rec');
  await until(`!!document.querySelector('#newq2')`, 8000); await sleep(500);
  const b1 = await speakLog();
  check(b1.n === b0.n && !b1.pk['sp-p1-home'], 'Nói 5 giây: chưa tính lượt nói, chưa ✓', JSON.stringify(b1));

  // 5. Nói đủ 30 giây (đồng hồ tua nhanh): +1 lượt nói, ✓ chủ đề, bài mẫu tự mở
  await fast(20); await click('#rec'); await until(`/Dừng/.test(document.querySelector('#rec')?.innerText)`); await sleep(1500); await click('#rec');
  await until(`!!document.querySelector('#newq2')`, 8000); await sleep(800);
  const b2 = await speakLog();
  const op = await c.eval(`document.querySelector('#spModel')?.open`);
  check(b2.n === b0.n + 1 && b2.pk['sp-p1-home']?.sec >= 30 && op, 'Nói đủ 30 giây: +1 lượt nói, ✓ chủ đề, bài mẫu tự mở', JSON.stringify(b2));
  await shot('da-noi');

  // 6. Quay lại danh sách: chủ đề có ✓, đếm 1/12; Câu khác chuyển sang chủ đề kế
  await click('#spBack'); await until(`!!document.querySelector('[data-spp]')`);
  const lst = await c.eval(`({ tick: !!document.querySelector('[data-spp="sp-p1-home"] .tag.green'), txt: document.querySelector('.callout').innerText })`);
  check(lst.tick && /1\/12/.test(lst.txt), 'Danh sách hiện ✓ và 1/12', lst.txt);
  await click('[data-spp="sp-p2-teacher"]'); await until(`!!document.querySelector('#prepBtn')`);
  const p2 = await c.eval(`({ prep: !!document.querySelector('#prepBtn'), min: /tối thiểu 60/.test(document.body.innerText) })`);
  check(p2.prep && p2.min, 'Chủ đề Part 2 có 1 phút chuẩn bị, tối thiểu 60 giây', JSON.stringify(p2));
  await click('#newq'); await until(`/A journey/.test(document.body.innerText)`, 4000);
  check(await c.eval(`/A journey/.test(document.body.innerText)`), 'Nút ↻ chuyển sang chủ đề kế trong gói');
  // 7. Thẻ Part 1 thường vẫn hoạt động
  await click('[data-sp="part1"]'); await until(`!!document.querySelector('#rec') && !document.querySelector('#spModel')`);
  check(await c.eval(`!document.querySelector('#spModel') && !!document.querySelector('#rec')`), 'Thẻ Part 1 thường vẫn như cũ');
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'SPEAKING_PASS' : 'SPEAKING_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
