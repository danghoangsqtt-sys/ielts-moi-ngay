// Chạy thử khoá Ngữ pháp nền tảng trong Chrome headless như người học thật:
// mở lần lượt cả 38 bài, lướt hết các thẻ, làm toàn bộ câu luyện (trả lời đúng, riêng bài 1 cố ý sai 1 câu), chơi game, kiểm tra mở bài và lỗi JS.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/grammar-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-gram-'));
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

// Trong trang: trả lời câu hiện tại theo dữ liệu bài (đúng hoặc cố ý sai)
const ANSWER = `async (q, right) => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms)); const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)];
  if (q.type === 'mcq') { $('[data-o="' + (right ? q.a : (q.a + 1) % q.options.length) + '"]').click(); }
  else if (q.type === 'fill') { const i = $('#gcAns'); i.value = right ? (Array.isArray(q.a) ? q.a[0] : q.a) : 'zzz'; i.dispatchEvent(new Event('input')); $('#gcNext').click(); }
  else if (q.type === 'order') { let rest = q.a.toLowerCase(); while (rest.trim()) { const b = $$('[data-pk]').find((b) => rest.trim().startsWith(b.textContent.toLowerCase())); if (!b) break; rest = rest.trim().slice(b.textContent.length); b.click(); await w(20); } $('#gcNext').click(); }
  else if (q.type === 'spot') { $('[data-tk="' + q.w + '"]').click(); await w(60); $('[data-fx="' + (right ? q.a : (q.a + 1) % q.fix.length) + '"]').click(); }
  else if (q.type === 'sort') { q.items.forEach(([t, b], k) => { const btn = $$('[data-sr]').find((x) => x.closest('.gc-srow').querySelector('b').textContent === t && +x.dataset.sb === (right || k ? b : (b + 1) % q.bins.length)); btn.click(); }); await w(40); $('#gcNext').click(); }
  const deadline = Date.now() + 10000;
  while (!$('.gc-q')?.parentElement.querySelector('.explain')) {
    if (Date.now() > deadline) throw new Error('Không thấy phản hồi cho ' + q.type);
    await w(25);
  }
  return $('.gc-q').parentElement.querySelector('p').textContent;
}`;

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
  await c.send('Page.navigate', { url: URL0 });
  const shot = async (name) => {
    if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
    const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
    fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${name}.jpg`), Buffer.from(data, 'base64'));
  };
  const until = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await c.eval(expr); if (v) return v; } catch { } await sleep(200); } return null; };
  const click = (sel) => c.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);

  await until(`document.querySelectorAll('nav button').length >= 5`); await sleep(1200);
  await c.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('Kho bài')).click()`);
  await until(`!!document.querySelector('#gram')`); await click('#gram');
  check(!!(await until(`document.querySelectorAll('[data-l]').length === 42`)), 'Danh sách 42 bài');
  await shot('danh-sach');
  const data = { lessons: (await c.eval(`Promise.all(['ch1','ch2','ch3','ch4','ch5','ch6','ch7'].map((f) => fetch('./data/grammar/' + f + '.json').then((r) => r.json())))`)).flatMap((ch) => ch.lessons) };
  const SHOT_L = new Set(['g01', 'g02', 'g04', 'g09', 'g14', 'g16', 'g19', 'g21', 'g27', 'g35', 'g37']); const snap = (L, name) => (SHOT_L.has(L.id) ? shot(name) : null);

  for (const [li, L] of data.lessons.entries()) {
    await c.eval(`document.querySelector('[data-l="${L.id}"]').click()`);
    await until(`!!document.querySelector('.gc-slide')`);
    const nS = await c.eval(`document.querySelectorAll('.gc-dots i').length`);
    const svg = await c.eval(`!!document.querySelector('.gc-slide svg.gc-art')`);
    check(svg, `${L.id}: thẻ đầu có hình ghi nhớ`, `${nS} thẻ`);
    await snap(L, `${L.id}-hinh-ghi-nho`);
    for (let k = 1; k < nS; k++) {
      await click('#gcNextS');
      if (k === nS - 2) await c.eval(`document.querySelector('[data-flip]')?.click()`);
      if (SHOTS) await sleep(250);
      await snap(L, `${L.id}-the-${k + 1}`);
    }
    check(!!(await c.eval(`!!document.querySelector('#gcGo') && !!document.querySelector('#gcGame')`)), `${L.id}: thẻ cuối có nút Luyện tập và Game`);
    await click('#gcGo');
    let okN = 0;
    for (const [k, q] of L.quiz.entries()) {
      if (!await until(`!!document.querySelector('.gc-q') && !document.querySelector('.gc-q').parentElement.querySelector('.explain')`))
        throw new Error(`${L.id}: chưa mở câu ${k+1}`);
      const right = !(li === 0 && k === 1);
      if (q.type === 'spot' || q.type === 'sort') { /* chụp trước khi trả lời */ await snap(L, `${L.id}-cau-${k + 1}-${q.type}`); }
      const res = await c.eval(`(${ANSWER})(${JSON.stringify(q)}, ${right})`);
      if (res.includes('Chính xác') === right) okN++; else console.log('    lệch', L.id, k + 1, q.type, res);
      if ((q.type === 'spot' || q.type === 'sort') && SHOT_L.has(L.id)) await shot(`${L.id}-cau-${k + 1}-${q.type}-ket-qua`);
      await click('#gcNext');
    }
    check(okN === L.quiz.length, `${L.id}: chấm đúng cả ${L.quiz.length} câu`, `${okN}/${L.quiz.length}`);
    const endTxt = await until(`document.querySelector('main').innerText.includes('Đúng ') && document.querySelector('main').innerText`);
    check(/Qua bài|hoàn thành cả khoá/.test(endTxt || ''), `${L.id}: qua bài, mở bài sau`);
    if (li === 0) await shot(`${L.id}-ket-qua`);
    // Game: chơi hết, trả lời đúng
    await click('#gcGame'); await until(`!!document.querySelector('#gStart')`);
    await snap(L, `${L.id}-game-gioi-thieu`);
    await click('#gStart');
    const deckN = L.game.items.length; let g = 0;
    for (; g < deckN; g++) {
      await until(`!!document.querySelector('.gc-gcard') && !document.querySelector('.gc-gcard.ok,.gc-gcard.no')`, 4000);
      const [txt, hl] = await c.eval(`[document.querySelector('.gc-gcard').textContent.trim(), document.querySelector('.gc-gcard .gc-hl')?.textContent || '']`);
      const it = L.game.items.find(([t]) => t.replace(/\[(?:[SVOCPTMX]:)?([^\]]+)\]/g, '$1') === txt && (!hl || t.includes('[' + hl + ']')));
      if (!it) { console.log('    không thấy thẻ', txt); break; }
      if (g === 3) await snap(L, `${L.id}-game-dang-choi`);
      await c.eval(`(async () => {
        const card = document.querySelector('.gc-gcard');
        document.querySelector('[data-b="${it[1]}"]').click();
        const deadline = Date.now() + 5000;
        while (card.isConnected) {
          if (Date.now() > deadline) throw new Error('Game không chuyển thẻ ${L.id}');
          await new Promise(resolve => setTimeout(resolve, 25));
        }
      })()`);
    }
    const gEnd = await until(`!!document.querySelector('#gAgain') && document.querySelector('.gc-game').innerText`, 5000);
    check(/điểm/.test(gEnd || '') && /Đúng (\d+)\/\1/.test(gEnd || ''), `${L.id}: game chơi hết, đúng tất cả`, (gEnd || '').split('\n').slice(1, 3).join(' · '));
    if (li === 0) await shot(`${L.id}-game-ket-qua`);
    await c.eval(`(async () => { const m = await import('./js/db.js'); return 1; })()`);
    await c.eval(`document.querySelector('#backBtn').click()`); await until(`document.querySelectorAll('[data-l]').length === 42`);
  }
  const gs = await c.eval(`import('./js/db.js').then((m) => m.getMeta('gcourse', {}))`);
  check(Object.keys(gs.done || {}).length === 42 && Object.keys(gs.games || {}).length === 42, 'Lưu tiến độ và điểm game', JSON.stringify(gs.games));
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'GRAMMAR_PASS' : 'GRAMMAR_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
