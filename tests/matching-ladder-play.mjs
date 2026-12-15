// Kiểm thử chuyên sâu Phase 28A (v2.2.0): chơi trọn màn Matching từ gốc trên khung 390x844 (Chrome ẩn, hồ sơ sạch).
// Chạy: node tests/matching-ladder-play.mjs [--url http://127.0.0.1:8080/]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const urlArg = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:8080/';
const CHROME = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge'); process.exit(2); }

const PORT = 9440 + Math.floor(Math.random() * 400);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-ml-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=390,844', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (cond, msg) => { if (!cond) throw new Error('FAIL: ' + msg); };

async function waitForCDP() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) {
        const page = (await r.json()).find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(250);
  }
  throw new Error('Không kết nối được Chrome DevTools');
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method) for (const fn of this.listeners) fn(msg.method, msg.params);
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(fn) { this.listeners.push(fn); }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ': ' + (r.exceptionDetails.exception?.description || ''));
    return r.result?.value;
  }
}

let ws;
let code = 0;
try {
  ws = new WebSocket(await waitForCDP());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  const errors = [];
  cdp.on((m, p) => {
    if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Page.navigate', { url: urlArg });
  await sleep(3500);
  const helpers = `
    window.__w = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__meta = (k) => new Promise((res) => { const rq = indexedDB.open('ielts-app'); rq.onsuccess = () => { const g = rq.result.transaction('meta').objectStore('meta').get(k); g.onsuccess = () => res(g.result?.v ?? g.result?.value ?? g.result); }; });
    window.__btn = (t) => [...document.querySelectorAll('button')].find((b) => b.innerText.trim().includes(t));
    true`;
  await cdp.eval(helpers);
  // Bỏ hướng dẫn mở đầu nếu có, vào Luyện tập → Đọc → Matching từ gốc
  await cdp.eval(`(async () => { __btn('Bỏ qua')?.click(); await __w(400); [...document.querySelectorAll('.tabs button, nav button')].find((b) => b.innerText.includes('Luyện tập'))?.click(); await __w(600); __btn('Đọc')?.click(); await __w(600); return true; })()`);
  assert(await cdp.eval(`!!document.querySelector('#mlEntry')`), 'Mục Đọc có thẻ 📖 Đọc từ gốc');
  await cdp.eval(`(async () => { document.querySelector('#mlEntry').click(); await __w(900); document.querySelector('[data-stage="matchinfo"]').click(); await __w(800); document.querySelector('.rp-ladder').click(); await __w(800); return true; })()`);
  const hub = await cdp.eval(`({ rounds: document.querySelectorAll('[data-r]').length, soon: document.querySelectorAll('.ml-level.soon').length })`);
  assert(hub.rounds === 30 && hub.soon === 0, `bản đồ có 30 màn, không còn nấc "Sắp có" (nhận ${JSON.stringify(hub)})`);

  const gold0 = await cdp.eval(`__meta('wallet').then((w) => w?.gold || 0)`);
  // Nấc 2: chọn sai loại manh mối 1 lần → manh mối đầu chỉ còn 2★
  const lv2 = await cdp.eval(`(async () => {
    document.querySelector('[data-r="m2-01"]').click(); await __w(400);
    const d = await (await fetch('./data/reading/matching-ladder.json')).json(); const r = d.levels[1].rounds[0];
    const stars = [];
    for (const [i, c] of r.clues.entries()) {
      if (i === 0) { [...document.querySelectorAll('[data-type]')].find((b) => b.dataset.type !== c.type).click(); await __w(500); }
      document.querySelector('[data-type="' + c.type + '"]').click(); await __w(300);
      [...document.querySelectorAll('.ts')].find((s) => s.dataset.s === c.evidence).click(); await __w(300);
      stars.push(document.querySelector('.ml-explain .ml-stars').innerText);
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { stars, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(lv2.stars[0] === '★★☆' && lv2.stars[1] === '★★★', `sao nấc 2 (nhận ${lv2.stars})`);
  assert(/5\/6/.test(lv2.result) && /EXP Đọc/.test(lv2.result), `kết quả nấc 2 có 5/6 sao và dòng thưởng (nhận ${lv2.result})`);
  const gold1 = await cdp.eval(`__meta('wallet').then((w) => w?.gold || 0)`);
  assert(gold1 > gold0, `vàng tăng sau khi xong màn (${gold0} → ${gold1})`);

  // Nấc 3: bỏ dở giữa chừng thì không cộng gì
  await cdp.eval(`(async () => { document.querySelector('.ml-map').click(); await __w(500); document.querySelector('[data-r="m3-01"]').click(); await __w(400); document.querySelector('[data-letter="A"]').click(); await __w(300); document.querySelector('.ml-exit').click(); await __w(500); return true; })()`);
  const gold2 = await cdp.eval(`__meta('wallet').then((w) => w?.gold || 0)`);
  assert(gold2 === gold1, `bỏ dở màn không cộng vàng (${gold1} → ${gold2})`);
  const prog = await cdp.eval(`__meta('matchLadder')`);
  assert(prog?.done?.['m2-01']?.stars === 5 && !prog?.done?.['m3-01'], `tiến độ chỉ lưu màn đã xong (${JSON.stringify(prog)})`);

  // Tra từ: bật 🔍, chạm 1 từ trong bài → thẻ nổi có nghĩa
  const pop = await cdp.eval(`(async () => {
    document.querySelector('[data-r="m3-01"]').click(); await __w(400);
    document.querySelector('[data-mode="look"]').click(); await __w(300);
    document.querySelector('.ml-passage .tw[data-w="classroom"]').click(); await __w(1500);
    return document.querySelector('.tl-pop')?.innerText || '';
  })()`);
  assert(/classroom/i.test(pop) && /Lưu vào thẻ ôn/.test(pop), `thẻ tra từ hiện nghĩa (nhận ${pop.slice(0, 80)})`);
  const gold3 = await cdp.eval(`__meta('wallet').then((w) => w?.gold || 0)`);
  assert(gold3 === gold2, 'tra từ không cộng vàng');
  const real = errors.filter((e) => !/501|Unsupported method|favicon|api\\//i.test(e || ''));
  assert(!real.length, `không lỗi console: ${real.join(' | ')}`);
  console.log('Matching từ gốc (trình duyệt 390×844): PASS');
} catch (e) {
  console.error(e.message); code = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
