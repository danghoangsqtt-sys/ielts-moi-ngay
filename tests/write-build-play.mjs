// Chạy thử Viết từng bước (v1.33) trong Chrome headless: danh sách 6 đề Task 1 + 8 đề Task 2 (4 dạng),
// khung câu chèn được, đoạn mẫu khoá tới khi viết đủ, không nhảy cóc bước, nháp giữ sau khi tải lại,
// nộp cả bài đủ 150 từ mới lưu và cộng EXP, không lỗi JS.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/write-build-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-wb-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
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

  const words = (n, w = 'growth') => Array.from({ length: n }, (_, i) => w + i).join(' ');
  const typeIn = (txt) => c.eval(`(() => { const t = document.querySelector('#wbTxt') || document.querySelector('#wbAll'); t.value = ${JSON.stringify(txt)}; t.dispatchEvent(new Event('input')); return true; })()`);
  const openWrite = async () => { await tab('Luyện tập'); await until(`!!document.querySelector('[data-k="write"]')`); await c.eval(`(() => { const b = document.querySelector('[data-k="write"]'); if (!b.classList.contains('on')) b.click(); return 1; })()`);
    // Từ v1.56 tab Viết mặc định là "🌱 Viết từ gốc": bấm sang "🧱 Từng bước" trước khi kiểm tra
    await until(`!!document.querySelector('[data-wt="build"]')`); await c.eval(`(() => { const b = document.querySelector('[data-wt="build"]'); if (!b.classList.contains('on')) b.click(); return 1; })()`);
    return until(`document.querySelectorAll('[data-wb]').length >= 14`); };

  await load();
  // 1. Tab "Từng bước": 12 đề Task 1 (đủ 7 dạng) + 10 đề Task 2 (đủ 5 dạng) + Tab Cẩm nang 12 dạng
  await openWrite();
  const ls = await c.eval(`({ on: document.querySelector('[data-wt].on')?.dataset.wt, t1: document.querySelectorAll('[data-task="task1"]').length, t2: document.querySelectorAll('[data-task="task2"]').length, secs: [...document.querySelectorAll('.section')].length, modes: document.querySelectorAll('[data-wb-mode]').length })`);
  check(ls.on === 'build' && ls.t1 === 12 && ls.t2 === 10 && ls.secs === 6 && ls.modes === 2, 'Tab Từng bước: 12 đề Task 1 (7 dạng), 10 đề Task 2 (5 dạng) + Cẩm nang', JSON.stringify(ls));
  await shot('danh-sach');

  // 2. Mở đề biểu đồ: có biểu đồ, bước 1, nút Tiếp và Đoạn mẫu đang khoá
  await click('[data-wb="wb1-coffee"]'); await until(`!!document.querySelector('#wbTxt')`);
  const s1 = await c.eval(`({ svg: !!document.querySelector('.chartbox svg'), next: document.querySelector('#wbNext').disabled, model: document.querySelector('#wbModel').disabled, dots: document.querySelectorAll('.wbdot').length })`);
  check(s1.svg && s1.next && s1.model && s1.dots === 5, 'Bước 1: có biểu đồ, chưa viết thì khoá Tiếp và Đoạn mẫu', JSON.stringify(s1));
  await shot('buoc-1');

  // 3. Chạm khung câu → chèn vào ô viết; viết đủ thì mở Đoạn mẫu
  await click('#wbFrame');
  const fr = await c.eval(`document.querySelector('#wbTxt').value`);
  check(/compares/.test(fr), 'Chạm khung câu thì chèn vào ô viết', fr.slice(0, 60));
  await typeIn('The bar chart compares how many cups of coffee four age groups in one city drank each week in 2015 and 2025.');
  await click('#wbModel'); const mdl = await until(`document.querySelector('.wbmodel')?.innerText`);
  check(!!mdl && !(await c.eval(`document.querySelector('#wbNext').disabled`)), 'Viết đủ số từ thì mở Đoạn mẫu và nút Tiếp', (mdl || '').slice(0, 50));
  await shot('doan-mau');

  // 4. Không nhảy cóc: bấm bước 4 khi bước 2, 3 chưa viết thì vẫn ở bước 1
  await click('[data-go="3"]'); await sleep(300);
  const still = await c.eval(`document.querySelector('.card .small b, .card .small')?.innerText`);
  check(/Bước 1\/4/.test(await c.eval(`document.body.innerText`)), 'Không nhảy tới bước chưa mở', still);

  // 5. Viết đủ 4 bước → Xem lại → thiếu 150 từ thì khoá nộp → thêm đủ → nộp
  await click('#wbNext'); await until(`/Bước 2\/4/.test(document.body.innerText)`);
  await typeIn('Overall, ' + words(25)); await click('#wbNext'); await until(`/Bước 3\/4/.test(document.body.innerText)`);
  await typeIn(words(46, 'rose')); await click('#wbNext'); await until(`/Bước 4\/4/.test(document.body.innerText)`);
  await typeIn(words(46, 'fell')); await click('#wbNext'); await until(`!!document.querySelector('#wbAll')`);
  const rv = await c.eval(`({ n: document.querySelector('#wbAllN').innerText, send: document.querySelector('#wbSend').disabled, paras: document.querySelector('#wbAll').value.split(String.fromCharCode(10, 10)).length })`);
  check(rv.paras === 4 && rv.send === true, 'Xem lại ghép 4 đoạn; chưa đủ 150 từ thì khoá nộp', JSON.stringify(rv));
  await shot('xem-lai');
  const before = await db(`async (m) => { const u = await import('./js/utils.js'); return { w: ((await m.getMeta('log', {}))[u.dstr()] || {}).words || 0, n: ((await m.getMeta('writings', [])) || []).length }; }`);
  await c.eval(`(() => { const t = document.querySelector('#wbAll'); t.value += ' ' + ${JSON.stringify(words(20, 'extra'))}; t.dispatchEvent(new Event('input')); })()`);
  check(!(await c.eval(`document.querySelector('#wbSend').disabled`)), 'Đủ 150 từ thì mở nút Nộp');
  await click('#wbSend'); await until(`!!document.querySelector('#wbCopy')`);
  const after = await db(`async (m) => { const u = await import('./js/utils.js'); const ws = (await m.getMeta('writings', [])) || []; return { w: ((await m.getMeta('log', {}))[u.dstr()] || {}).words || 0, n: ws.length, build: ws.at(-1)?.build, task: ws.at(-1)?.task, draft: !!((await m.getMeta('wbuild', {})) || {})['wb1-coffee'] }; }`);
  check(after.n === before.n + 1 && after.build === 'wb1-coffee' && after.task === 'Task 1' && after.w >= before.w + 150 && !after.draft, 'Nộp bài: lưu vào bài viết, tính số từ, xoá nháp', JSON.stringify(after));
  const full = await c.eval(`document.querySelectorAll('.wbmodel p').length`);
  check(full === 4, 'Sau khi nộp hiện bài mẫu đầy đủ', String(full));
  await shot('da-nop');

  // 6. Nháp giữ sau khi tải lại trang
  await click('#wbBack'); await until(`!!document.querySelector('[data-wb="wb2-uniform"]')`);
  check(!!(await c.eval(`document.querySelector('[data-wb="wb1-coffee"] .tag.green')`)), 'Đề đã nộp có dấu ✓');
  await click('[data-wb="wb2-uniform"]'); await until(`!!document.querySelector('#wbTxt')`);
  await typeIn('Many schools ask students to wear a uniform. ' + words(10, 'keep')); await sleep(900);
  await load(); await openWrite();
  const dr = await until(`document.querySelector('#view:not([inert]) [data-wb="wb2-uniform"]')?.innerText`) || '';
  await click('#view:not([inert]) [data-wb="wb2-uniform"]'); const kept = await until(`document.querySelector('#wbTxt')?.value`);
  check(/viết dở/.test(dr) && /Many schools/.test(kept || ''), 'Nháp được giữ sau khi tải lại', dr.replace(/\n/g, ' · ') + ' | ' + String(kept).slice(0, 50) + ' | ' + (await c.eval(`document.querySelector('#wbTxt') ? 'txt' : document.querySelector('#view')?.innerText.slice(0, 80)`)));
  await shot('task2-buoc-1');
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'WRITE_PASS' : 'WRITE_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
