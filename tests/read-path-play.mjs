// Kiểm thử chuyên sâu Phase 29A (v2.3.0): chơi 📖 Đọc từ gốc chặng 1 Gap Filling trên khung 390x844 (Chrome ẩn, hồ sơ sạch).
// Chạy: node tests/read-path-play.mjs [--url http://127.0.0.1:8080/]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-rp-'));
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
  await cdp.eval(`
    window.__w = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__meta = (k) => new Promise((res) => { const rq = indexedDB.open('ielts-app'); rq.onsuccess = () => { const g = rq.result.transaction('meta').objectStore('meta').get(k); g.onsuccess = () => res(g.result?.v ?? g.result?.value ?? g.result); }; });
    window.__btn = (t) => [...document.querySelectorAll('button')].find((b) => b.innerText.trim().includes(t));
    window.__gold = () => __meta('wallet').then((w) => w?.gold || 0);
    window.__type = async (v) => { const i = document.querySelector('.rp-input'); i.value = v; i.dispatchEvent(new Event('input')); document.querySelector('.rp-type button').click(); await __w(450); };
    true`);
  await cdp.eval(`(async () => { __btn('Bỏ qua')?.click(); await __w(400); [...document.querySelectorAll('.tabs button, nav button')].find((b) => b.innerText.includes('Luyện tập'))?.click(); await __w(600); __btn('Đọc')?.click(); await __w(600); return true; })()`);
  assert(await cdp.eval(`/Đọc từ gốc/.test(document.querySelector('#mlEntry')?.innerText || '')`), 'Mục Đọc có thẻ 📖 Đọc từ gốc');
  await cdp.eval(`(async () => { document.querySelector('#mlEntry').click(); await __w(900); return true; })()`);
  const hub = await cdp.eval(`({ stages: document.querySelectorAll('.rp-stage').length, soon: document.querySelectorAll('.rp-stage.soon').length,
    next: document.querySelector('.rp-stage.next')?.dataset.stage, rec: document.querySelector('[data-stage="matchinfo"]').innerText })`);
  assert(hub.stages === 8 && hub.soon === 0 && hub.next === 'gap', `bản đồ 8 chặng, không còn "Sắp có", chặng 1 là tiếp theo (nhận ${JSON.stringify(hub)})`);
  assert(/Nên làm trước: Chặng 1/.test(hub.rec), 'chặng 5 gắn nhãn Nên làm trước');

  await cdp.eval(`(async () => { document.querySelector('[data-stage="gap"]').click(); await __w(800); return true; })()`);
  assert(await cdp.eval(`document.querySelectorAll('[data-r]').length`) === 18, 'chặng 1 có 18 màn');
  const gold0 = await cdp.eval(`__gold()`);
  const D = `await (await fetch('./data/reading/path/gap-fill.json')).json()`;

  // Nấc 1: chọn sai 1 lần ở câu 1 → ★★☆ (bước chọn là bước cuối)
  const l1 = await cdp.eval(`(async () => {
    const d = ${D}; const r = d.levels[0].rounds[0];
    document.querySelector('[data-r="g1-01"]').click(); await __w(400);
    const stars = [];
    for (const [i, it] of r.items.entries()) {
      const btns = [...document.querySelectorAll('.rp-opt')];
      if (i === 0) { btns.find((b) => b.innerText !== it.answer).click(); await __w(450); }
      [...document.querySelectorAll('.rp-opt')].find((b) => b.innerText === it.answer).click(); await __w(350);
      stars.push(document.querySelector('.ml-explain .ml-stars').innerText);
      if (!document.querySelector('.rp-blank.done')) return { err: 'không điền vào chỗ trống' };
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { stars, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(!l1.err && l1.stars.join() === '★★☆,★★★,★★★', `sao nấc 1 (nhận ${JSON.stringify(l1)})`);
  assert(/8\/9/.test(l1.result) && /EXP Đọc/.test(l1.result), `kết quả nấc 1 (nhận ${l1.result})`);
  const gold1 = await cdp.eval(`__gold()`);
  assert(gold1 > gold0, `vàng tăng khi xong màn (${gold0} → ${gold1})`);

  // Nấc 2: đoán sai loại từ (mất ★1) + chạm sai từ (mất ★2) ở câu 1
  const l2 = await cdp.eval(`(async () => {
    const d = ${D}; const r = d.levels[1].rounds[0]; const keys = ['noun','verb','adj','number'];
    document.querySelector('.rp-back').click(); await __w(600);
    document.querySelector('[data-r="g2-01"]').click(); await __w(400);
    const stars = [];
    for (const [i, it] of r.items.entries()) {
      if (i === 0) { document.querySelector('[data-o="' + ((keys.indexOf(it.pos) + 1) % 4) + '"]').click(); await __w(450); }
      document.querySelector('[data-o="' + keys.indexOf(it.pos) + '"]').click(); await __w(350);
      if (i === 0) { [...document.querySelectorAll('.ml-passage .tw')].find((w) => w.dataset.w === 'Bees').click(); await __w(450); }
      [...document.querySelectorAll('.ml-passage .tw')].find((w) => w.dataset.w === it.answer).click(); await __w(350);
      stars.push(document.querySelector('.ml-explain .ml-stars')?.innerText);
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { stars, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(l2.stars.join() === '★☆☆,★★★,★★★' && /7\/9/.test(l2.result), `sao nấc 2 (nhận ${JSON.stringify(l2)})`);

  // Nấc 3: gõ quá số từ / sai chính tả → báo lý do; gõ đúng thì xong
  const l3 = await cdp.eval(`(async () => {
    document.querySelector('.rp-back').click(); await __w(600);
    document.querySelector('[data-r="g3-01"]').click(); await __w(500);
    await __type('200'); document.querySelector('.ml-next').click(); await __w(800);
    await __type('the mobile app'); const tooMany = document.querySelector('.ml-fb')?.innerText || '';
    await __type('mobil app'); const spelling = document.querySelector('.ml-fb')?.innerText || '';
    await __type('Mobile App'); const star2 = document.querySelector('.ml-explain .ml-stars')?.innerText;
    document.querySelector('.ml-next').click(); await __w(800);
    await __type('electric bikes'); document.querySelector('.ml-next').click(); await __w(900);
    return { tooMany, spelling, star2, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(/Quá 2 từ/.test(l3.tooMany) && /chính tả/.test(l3.spelling) && l3.star2 === '★★☆' && /8\/9/.test(l3.result), `nấc 3 (nhận ${JSON.stringify(l3)})`);

  // Bỏ dở màn: không cộng gì, không lưu tiến độ
  const gold2 = await cdp.eval(`__gold()`);
  await cdp.eval(`(async () => { document.querySelector('.rp-back').click(); await __w(600); document.querySelector('[data-r="g3-02"]').click(); await __w(400); await __type('Wholemeal'); document.querySelector('.ml-exit').click(); await __w(600); return true; })()`);
  assert(await cdp.eval(`__gold()`) === gold2, 'bỏ dở màn không cộng vàng');
  const prog = await cdp.eval(`__meta('readPath')`);
  assert(prog?.done?.['g1-01']?.stars === 8 && prog?.done?.['g2-01'] && !prog?.done?.['g3-02'], `tiến độ chỉ lưu màn đã xong (${JSON.stringify(prog?.done)})`);

  // Thi chặng: không tra từ khi làm; 3/6 chưa đạt, 5/6 đạt → "Đã có kỹ năng"
  const ex = await cdp.eval(`(async () => {
    const d = ${D}; window.confirm = () => true;
    const run = async (n) => {
      document.querySelector('.rp-start-exam').click(); await __w(600);
      const noLook = !document.querySelector('.ml-passage .tw') && !document.querySelector('[data-look]');
      document.querySelectorAll('.rp-ein').forEach((inp, i) => { inp.value = i < n ? d.exam.items[i].answer : 'zzz'; inp.dispatchEvent(new Event('input')); });
      document.querySelector('.rp-submit').click(); await __w(900);
      const out = { noLook, head: document.querySelector('.ml-result h2')?.innerText, ok: document.querySelectorAll('.rp-note.ok').length, look: !!document.querySelector('[data-look]') };
      document.querySelector('.rp-back').click(); await __w(700);
      return out;
    };
    const a = await run(3); const g = await __gold(); const b = await run(5);
    return { a, b, goldMid: g, passed: (await __meta('readPath'))?.passed?.gap, tag: document.querySelector('.rp-exam-card')?.innerText };
  })()`);
  assert(ex.a.noLook && ex.a.ok === 3 && /3\/6/.test(ex.a.head) && ex.a.look, `thi lần 1 (nhận ${JSON.stringify(ex.a)})`);
  assert(ex.b.ok === 5 && ex.passed?.score === 5 && /✅ Đạt|Đã có kỹ năng/.test(ex.tag), `thi lần 2 đạt (nhận ${JSON.stringify(ex)})`);
  const gold3 = await cdp.eval(`__gold()`);
  assert(gold3 > ex.goldMid, 'thi đạt có thưởng');

  // Bản đồ: chặng 1 đã có kỹ năng, chặng 2 thành "Tiếp theo"; tra từ chạm-là-hiện không cộng vàng
  const hub2 = await cdp.eval(`(async () => { document.querySelector('.ml-exit').click(); await __w(900);
    return { passed: document.querySelector('[data-stage="gap"]').classList.contains('passed'), next: document.querySelector('.rp-stage.next')?.dataset.stage }; })()`);
  assert(hub2.passed && hub2.next === 'headings', `bản đồ sau khi đạt (nhận ${JSON.stringify(hub2)})`);
  const pop = await cdp.eval(`(async () => {
    document.querySelector('[data-stage="gap"]').click(); await __w(700);
    document.querySelector('[data-r="g1-02"]').click(); await __w(400);
    document.querySelector('[data-mode="look"]').click(); await __w(300);
    [...document.querySelectorAll('.ml-passage .tw')].find((w) => w.dataset.w === 'river').click(); await __w(1500);
    return document.querySelector('.tl-pop')?.innerText || '';
  })()`);
  assert(/river/i.test(pop) && /Lưu vào thẻ ôn/.test(pop), `thẻ tra từ (nhận ${pop.slice(0, 80)})`);
  assert(await cdp.eval(`__gold()`) === gold3, 'tra từ không cộng vàng');
  const real = errors.filter((e) => !/501|Unsupported method|favicon|api\//i.test(e || ''));
  assert(!real.length, `không lỗi console: ${real.join(' | ')}`);
  console.log('Đọc từ gốc · Gap Filling (trình duyệt 390×844): PASS');
} catch (e) {
  console.error(e.message); code = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
