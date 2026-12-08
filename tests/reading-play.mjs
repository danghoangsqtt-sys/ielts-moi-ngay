// Chạy thử Gói Đọc (v1.32) trong Chrome headless: 30 bài A2–B2 hiện ở Luyện tập › Đọc không cần nhập,
// làm đúng hết thì chấm đủ điểm và cộng EXP một lần, trả lời ngắn nhận cách viết khác, B2 có đoạn A–E,
// bài tiếp theo là bài chưa làm, không lỗi JS.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/reading-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-read-'));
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

  const answerAll = (wrongShort = null) => c.eval(`(async () => {
    const p = window.__rp;
    p.questions.forEach((q, i) => {
      if (q.options) document.querySelector('button[data-q="' + i + '"][data-o="' + q.answer + '"]').click();
    });
    p.questions.forEach((q, i) => {
      if (!q.options) { const inp = document.querySelector('input[data-q="' + i + '"]'); inp.value = ${JSON.stringify(wrongShort)} === 'accept' ? (q.accept?.[0] || q.answer).toUpperCase() : ${JSON.stringify(wrongShort)} === 'wrong' ? 'xyz' : q.answer; inp.dispatchEvent(new Event('input')); }
    });
    return p.questions.length;
  })()`);

  await load();
  // 1. Luyện tập › Đọc: Gói Đọc có sẵn 3 trình độ × 10 bài
  await tab('Luyện tập'); await until(`!!document.querySelector('[data-k="reading"]')`); await click('[data-k="reading"]');
  const sec = await until(`document.querySelectorAll('[data-open^="rd-"]').length >= 30 && [...document.querySelectorAll('.section')].map((s) => s.innerText).join(' | ')`);
  check(!!sec && /A2/.test(sec) && /B1/.test(sec) && /B2/.test(sec), 'Gói Đọc có 30 bài, chia A2 / B1 / B2', sec || '');
  await shot('danh-sach-doc');

  // 2. Mở bài A2 đầu tiên: có mẹo, nhãn dạng câu, ô trả lời ngắn
  await click('[data-open="rd-a2-01"]'); await until(`!!document.querySelector('.passage')`);
  await c.eval(`fetch('./data/reading/a2.json').then((r) => r.json()).then((d) => { window.__rp = d.passages[0]; return 1; })`);
  const v = await c.eval(`({ tip: document.querySelector('.note')?.innerText || '', types: [...document.querySelectorAll('.qtype')].map((x) => x.innerText), inputs: document.querySelectorAll('input[data-q]').length })`);
  check(/💡/.test(v.tip) && v.types.length >= 3 && v.inputs === 2, 'Bài đọc có mẹo, nhãn dạng câu và ô trả lời ngắn', v.types.join(' / '));
  await shot('bai-a2'); await c.eval(`document.querySelector('.qtype')?.scrollIntoView()`); await sleep(300); await shot('cau-hoi-a2');

  // 3. Làm đúng hết → 6/6, cộng EXP Đọc một lần
  const before = await db(`async (m) => { const u = await import('./js/utils.js'); return ((await m.getMeta('log', {}))[u.dstr()] || {}).reading || 0; }`);
  await answerAll(); await click('#submit');
  const res = await until(`[...document.querySelectorAll('.card p')].map((p) => p.innerText).find((t) => /Kết quả/.test(t))`);
  check(/6\/6/.test(res || ''), 'Đúng hết thì được 6/6', res || '');
  await sleep(800);
  const after = await db(`async (m) => { const u = await import('./js/utils.js'); const t = await m.get('texts', 'rd-a2-01'); return { log: ((await m.getMeta('log', {}))[u.dstr()] || {}).reading || 0, best: t?.best, day: t?.rewardDay === u.dstr() }; }`);
  check(after.log === before + 1 && after.best === 6 && after.day, 'Nộp bài: ghi điểm tốt nhất, tính 1 bài đọc hôm nay', JSON.stringify(after));
  await shot('ket-qua');

  // 4. Làm lại: cách viết khác (chữ hoa, có/không mạo từ) vẫn đúng, câu sai bị chấm sai; không cộng thêm
  await click('#redo'); await answerAll('accept'); await click('#submit');
  const r2 = await until(`[...document.querySelectorAll('.card p')].map((p) => p.innerText).find((t) => /Kết quả/.test(t))`);
  check(/6\/6/.test(r2 || ''), 'Trả lời ngắn nhận cách viết khác', r2 || '');
  await click('#redo'); await answerAll('wrong'); await click('#submit');
  const r3 = await until(`[...document.querySelectorAll('.card p')].map((p) => p.innerText).find((t) => /Kết quả/.test(t))`);
  const log3 = await db(`async (m) => { const u = await import('./js/utils.js'); return ((await m.getMeta('log', {}))[u.dstr()] || {}).reading || 0; }`);
  check(/4\/6/.test(r3 || '') && log3 === before + 1, 'Trả lời sai bị chấm sai, làm lại không cộng thêm', `${r3} · log ${log3}`);

  // 5. Quay lại danh sách: bài đã làm có dấu ✓, A2 1/10
  await click('#backBtn'); const sec2 = await until(`document.querySelector('[data-open="rd-a2-01"] .tag.green') && document.querySelector('.section')?.innerText`);
  check(/1\/10/.test(sec2 || ''), 'Danh sách đánh dấu bài đã làm', sec2 || '');

  // 6. Bài B2 có đoạn A–E và câu hỏi "Đoạn nào?"
  await click('[data-open="rd-b2-01"]'); await until(`!!document.querySelector('.passage')`);
  const b2 = await c.eval(`({ lets: [...document.querySelectorAll('.plet')].map((x) => x.innerText).join(''), match: [...document.querySelectorAll('.qtype')].some((x) => /Đoạn nào/.test(x.innerText)) })`);
  check(b2.lets === 'ABCDE' && b2.match, 'Bài B2 có đoạn A–E và dạng Đoạn nào?', b2.lets);
  await shot('bai-b2'); await c.eval(`[...document.querySelectorAll('.qtype')].find((x) => /Đoạn/.test(x.innerText))?.scrollIntoView()`); await sleep(300); await shot('doan-nao-b2');

  // 7. Bài nên đọc tiếp theo là bài A2 thứ hai
  const nx = await c.eval(`Promise.all([import('./js/reading.js'), import('./js/db.js')]).then(async ([r, d]) => (await r.readingNext(await d.all('texts')))?.id)`);
  check(nx === 'rd-a2-02', 'Bài tiếp theo là bài chưa làm', nx);
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'READING_PASS' : 'READING_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
