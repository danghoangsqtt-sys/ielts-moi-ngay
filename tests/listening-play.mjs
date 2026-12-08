// Chạy thử Gói Nghe (v1.34) trong Chrome headless: 30 bài A2–B2 ở Luyện tập › Nghe không cần nhập,
// lời bài ẩn khi mới mở, hội thoại đọc bằng 2 giọng (hoặc 2 cao độ), nút nghe từng câu chép chính tả,
// chép đúng (không cần dấu câu, hoa thường) được tính điểm, nộp bài cộng 1 bài nghe, không lỗi JS.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/listening-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-lis-'));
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

  const answerAll = (mode = 'ok') => c.eval(`(async () => {
    const p = window.__lp;
    p.questions.forEach((q, i) => { if (q.options) document.querySelector('button[data-q="' + i + '"][data-o="' + q.answer + '"]').click(); });
    p.questions.forEach((q, i) => {
      if (q.options) return; const inp = document.querySelector('input[data-q="' + i + '"]');
      inp.value = q.type === 'dict' ? (${JSON.stringify('${mode}')} === 'ok' ? q.answer.toLowerCase().replace(/[.,?!]/g, '') : 'hello world') : q.answer;
      inp.dispatchEvent(new Event('input'));
    });
    return p.questions.length;
  })()`.replace('${mode}', mode));
  const result = () => until(`[...document.querySelectorAll('.card p')].map((p) => p.innerText).find((t) => /Kết quả/.test(t))`);

  await load();
  // 1. Luyện tập › Nghe: Gói Nghe 3 trình độ × 10 bài
  await tab('Luyện tập'); await until(`!!document.querySelector('[data-k="listening"]')`); await click('[data-k="listening"]');
  const sec = await until(`document.querySelectorAll('[data-open^="ls-"]').length >= 30 && [...document.querySelectorAll('.section')].map((s) => s.innerText).join(' | ')`);
  check(!!sec && /Gói Nghe A2/.test(sec) && /B1/.test(sec) && /B2/.test(sec), 'Gói Nghe có 30 bài, chia A2 / B1 / B2', sec || '');
  await shot('danh-sach-nghe');

  // 2. Mở bài A2 đầu: lời bài ẩn, có nút nghe, 2 câu chép chính tả có nút nghe từng câu
  await click('[data-open="ls-a2-01"]'); await until(`!!document.querySelector('#play')`);
  await c.eval(`fetch('./data/listening/a2.json').then((r) => r.json()).then((d) => { window.__lp = d.passages[0]; return 1; })`);
  const v = await c.eval(`({ hidden: !document.querySelector('.passage'), say: document.querySelectorAll('[data-dict]').length, types: [...document.querySelectorAll('.qtype')].map((x) => x.innerText) })`);
  check(v.hidden && v.say === 2 && v.types.some((t) => /Chép chính tả/.test(t)), 'Lời bài ẩn khi mới mở, có 2 câu chép chính tả', v.types.join(' / '));
  await shot('bai-nghe');

  // 3. Nghe: hội thoại đọc từng câu, 2 người nói khác giọng hoặc khác cao độ; nút nghe câu đọc đúng câu
  await c.eval(`window.__said = []; speechSynthesis.speak = (u) => { window.__said.push([u.text, u.pitch, u.voice ? u.voice.name : '']); setTimeout(() => u.onend && u.onend(), 5); }; 1`);
  await click('#play'); await sleep(400);
  const said = await c.eval(`window.__said`);
  const kinds = new Set(said.map((x) => x[1] + '|' + x[2]));
  check(said.length >= 10 && kinds.size >= 2 && !said.some((x) => /^(Waiter|Lan):/.test(x[0])), 'Hội thoại đọc từng câu bằng 2 giọng, không đọc tên người nói', `${said.length} câu · ${kinds.size} giọng`);
  await c.eval(`window.__said = []; document.querySelector('[data-dict]').click(); 1`); await sleep(200);
  const one = await c.eval(`window.__said.map((x) => x[0]).join(' ')`);
  check(/book a table/.test(one), 'Nút "Nghe câu" đọc đúng câu cần chép', one);

  // 4. Làm đúng hết (chép chính tả không dấu câu, chữ thường) → 6/6, cộng 1 bài nghe
  const before = await db(`async (m) => { const u = await import('./js/utils.js'); return ((await m.getMeta('log', {}))[u.dstr()] || {}).listening || 0; }`);
  await answerAll('ok'); await click('#submit');
  const r1 = await result();
  check(/6\/6/.test(r1 || ''), 'Đúng hết (chép không cần dấu câu) được 6/6', r1 || '');
  await sleep(800);
  const after = await db(`async (m) => { const u = await import('./js/utils.js'); const t = await m.get('texts', 'ls-a2-01'); return { log: ((await m.getMeta('log', {}))[u.dstr()] || {}).listening || 0, best: t?.best }; }`);
  check(after.log === before + 1 && after.best === 6, 'Nộp bài: ghi điểm tốt nhất, tính 1 bài nghe hôm nay', JSON.stringify(after));
  const spk = await c.eval(`[...document.querySelectorAll('.passage .who')].map((x) => x.innerText).slice(0, 2).join(' ')`);
  check(/Waiter:/.test(spk) && /Lan:/.test(spk), 'Sau khi nộp hiện lời bài, tên người nói in đậm', spk);
  await shot('ket-qua-nghe');

  // 5. Chép sai bị chấm sai
  await click('#redo'); await answerAll('bad'); await click('#submit');
  const r2 = await result();
  check(/4\/6/.test(r2 || ''), 'Chép sai bị chấm sai', r2 || '');

  // 6. Bài nghe tiếp theo là bài chưa làm; bài B2 có 8 câu
  const nx = await c.eval(`Promise.all([import('./js/reading.js'), import('./js/db.js')]).then(async ([r, d]) => (await r.packNext('listening', await d.all('texts')))?.id)`);
  check(nx === 'ls-a2-02', 'Bài nghe tiếp theo là bài chưa làm', nx);
  await click('#backBtn'); await until(`!!document.querySelector('[data-open="ls-b2-02"]')`);
  await click('[data-open="ls-b2-02"]'); await until(`!!document.querySelector('#play')`);
  const b2 = await c.eval(`document.querySelectorAll('.q').length`);
  check(b2 === 8, 'Bài B2 (thảo luận 3 người) có 8 câu', String(b2));
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'LISTENING_PASS' : 'LISTENING_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
