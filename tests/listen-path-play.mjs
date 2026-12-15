// Kiểm thử Phase 30B–30G (v3.3.0–3.4.0): chơi 🎧 Nghe từ gốc chặng 2 Form Completion, 1 màn Map, Đề 1 thi thử trên khung 390x844 (Chrome ẩn, hồ sơ sạch).
// Chạy: python -m http.server 8080, rồi node tests/listen-path-play.mjs [--url http://127.0.0.1:8080/]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-lp-'));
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
  await cdp.eval(`window.confirm = () => true; true`);
  await cdp.eval(`(async () => { __btn('Bỏ qua')?.click(); await __w(400); [...document.querySelectorAll('.tabs button, nav button')].find((b) => b.innerText.includes('Luyện tập'))?.click(); await __w(600); __btn('Nghe')?.click(); await __w(600); return true; })()`);
  assert(await cdp.eval(`!!document.querySelector('#lpEntry')`), 'Mục Nghe có thẻ 🎧 Nghe từ gốc');
  await cdp.eval(`(async () => { document.querySelector('#lpEntry').click(); await __w(1200); return true; })()`);
  const hub = await cdp.eval(`({ form: document.querySelector('[data-stage="form"]')?.disabled, soon: document.querySelector('[data-stage="form"]')?.classList.contains('soon'), txt: document.querySelector('[data-stage="form"]')?.innerText || '' })`);
  assert(hub.form === false && !hub.soon && /Form Completion/.test(hub.txt) && /0\/12/.test(hub.txt), `chặng 2 đã mở, 12 màn (nhận ${JSON.stringify(hub)})`);

  await cdp.eval(`(async () => { document.querySelector('[data-stage="form"]').click(); await __w(900); return true; })()`);
  assert(await cdp.eval(`document.querySelectorAll('[data-r]').length`) === 12, 'chặng 2 có 12 màn');
  const gold0 = await cdp.eval(`__gold()`);
  const D = `await (await fetch('./data/listening/path/form.json')).json()`;

  // Nấc 1 (lời hiện sẵn): chọn sai 1 lần ở câu 1 rồi chọn đúng
  const l1 = await cdp.eval(`(async () => {
    const d = ${D}; const r = d.levels[0].rounds[0];
    document.querySelector('[data-r="lf1-01"]').click(); await __w(500);
    const shown = !!document.querySelector('.lp-script .ts');
    const stars = [];
    for (const [i, it] of r.items.entries()) {
      const opts = it.steps[0].options; const k = opts.indexOf(it.answer);
      if (i === 0) { document.querySelector('[data-o="' + ((k + 1) % opts.length) + '"]').click(); await __w(450); }
      document.querySelector('[data-o="' + k + '"]').click(); await __w(400);
      stars.push(document.querySelector('.ml-explain .ml-stars')?.innerText);
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { shown, stars, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(l1.shown, 'nấc 1 hiện lời bài sẵn');
  assert(l1.stars.length === 3 && l1.stars[0] !== l1.stars[1], `chọn sai mất sao ở câu 1 (nhận ${JSON.stringify(l1.stars)})`);
  assert(/EXP Nghe/.test(l1.result), `kết quả nấc 1 có EXP Nghe (nhận ${l1.result.slice(0, 160)})`);
  const gold1 = await cdp.eval(`__gold()`);
  assert(gold1 > gold0, `vàng tăng khi xong màn (${gold0} → ${gold1})`);

  // Nấc 2 (lời ẩn): gõ số trước khi sửa lời (sai) → gõ đúng → chạm câu bằng chứng
  const l2 = await cdp.eval(`(async () => {
    const d = ${D}; const r = d.levels[1].rounds[0];
    document.querySelector('.rp-back').click(); await __w(700);
    document.querySelector('[data-r="lf2-01"]').click(); await __w(500);
    const hidden = !document.querySelector('.lp-script .ts');
    const out = [];
    for (const [i, it] of r.items.entries()) {
      if (i === 1) { await __type('3'); out.push('fb:' + (document.querySelector('.rp-why, .ml-feedback, .rp-fb')?.innerText || document.querySelector('.ml-ask')?.innerText || '').slice(0, 60)); }
      await __type(it.answer);
      const t = [...document.querySelectorAll('.lp-script .ts')].find((x) => x.dataset.s === it.evidence);
      if (!t) return { err: 'không thấy câu bằng chứng ' + it.evidence, out };
      t.click(); await __w(450);
      out.push(document.querySelector('.ml-explain .ml-stars')?.innerText);
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { hidden, out, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(!l2.err, l2.err + ' ' + JSON.stringify(l2.out));
  assert(l2.hidden, 'nấc 2 ẩn lời bài khi đang gõ');
  assert(/EXP Nghe/.test(l2.result), `xong nấc 2 (nhận ${l2.result.slice(0, 160)})`);

  // Thi chặng: gõ đúng hết → đạt, có kỹ năng
  const gold2 = await cdp.eval(`__gold()`);
  const ex = await cdp.eval(`(async () => {
    const d = ${D};
    document.querySelector('.rp-back').click(); await __w(700);
    document.querySelector('.rp-start-exam').click(); await __w(900);
    const ins = [...document.querySelectorAll('.rp-ein')];
    const items = d.exam.sections[0].items;
    if (ins.length !== items.length) return { err: 'số ô ' + ins.length };
    ins.forEach((inp, i) => { inp.value = items[i].answer; inp.dispatchEvent(new Event('input')); });
    document.querySelector('.rp-submit').click(); await __w(1200);
    return { result: document.querySelector('.ml-result, .rp-result')?.innerText || document.querySelector('.ml-top')?.nextElementSibling?.innerText || '' };
  })()`);
  assert(!ex.err, ex.err);
  assert(/9\/9/.test(ex.result), `thi chặng 9/9 (nhận ${ex.result.slice(0, 200)})`);
  const gold3 = await cdp.eval(`__gold()`);
  assert(gold3 > gold2, `nộp bài thi cộng vàng (${gold2} → ${gold3})`);
  const hub2 = await cdp.eval(`(async () => { document.querySelector('.rp-back').click(); await __w(700); document.querySelector('.ml-exit').click(); await __w(900);
    return { passed: document.querySelector('[data-stage="form"]').classList.contains('passed'), next: document.querySelector('.rp-stage.next')?.dataset.stage }; })()`);
  assert(hub2.passed, `qua thi chặng thì có kỹ năng Form Completion (nhận ${JSON.stringify(hub2)})`);

  // 30C–30G: đủ 7 chặng, chơi 1 màn sơ đồ, làm trọn Đề 1 thi thử (4 phần, nghe 1 lần)
  const hub3 = await cdp.eval(`({ stages: document.querySelectorAll('.rp-stage').length, soon: document.querySelectorAll('.rp-stage.soon').length })`);
  assert(hub3.stages === 7 && hub3.soon === 0, `đủ 7 chặng, không còn "Sắp có" (nhận ${JSON.stringify(hub3)})`);
  const mp = await cdp.eval(`(async () => {
    const d = await (await fetch('./data/listening/path/map.json')).json(); const r = d.levels[0].rounds[0];
    document.querySelector('[data-stage="map"]').click(); await __w(900);
    const n = document.querySelectorAll('[data-r]').length;
    document.querySelector('[data-r="mp1-01"]').click(); await __w(600);
    const keys = document.querySelectorAll('.lp-map svg circle').length;
    for (const it of r.items) { document.querySelector('[data-o="' + it.steps[0].options.indexOf(it.answer) + '"]').click(); await __w(400); document.querySelector('.ml-next').click(); await __w(900); }
    return { n, keys, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(mp.n === 12 && mp.keys >= 5, `chặng Map 12 màn, sơ đồ có chữ cái và chấm "You are here" (nhận ${JSON.stringify(mp)})`);
  assert(/EXP Nghe/.test(mp.result) && /9\/9/.test(mp.result), `xong màn sơ đồ đủ sao (nhận ${mp.result.slice(0, 160)})`);
  const gold4 = await cdp.eval(`__gold()`);
  const mk = await cdp.eval(`(async () => {
    const d = await (await fetch('./data/listening/path/mock.json')).json(); const t = d.tests[0];
    document.querySelector('.rp-back').click(); await __w(700); document.querySelector('.ml-exit').click(); await __w(900);
    document.querySelector('[data-stage="mock"]').click(); await __w(900);
    const cards = document.querySelectorAll('.rp-start-exam').length;
    document.querySelector('.rp-start-exam[data-key="lm-1"]').click(); await __w(1000);
    const parts = document.querySelectorAll('.lp-part').length;
    const secs = t.parts.flatMap((p) => p.sections);
    secs.forEach((sec, si) => sec.items.forEach((it, i) => {
      const k = si + '.' + i;
      const inp = document.querySelector('.rp-ein[data-k="' + k + '"]');
      const sel = document.querySelector('.rp-sel[data-k="' + k + '"]');
      if (inp) { inp.value = it.answer; inp.dispatchEvent(new Event('input')); }
      else if (sel) { sel.value = it.answer; sel.dispatchEvent(new Event('change')); }
      else { const r = document.querySelector('.rp-radio input[data-k="' + k + '"][value="' + it.answer + '"]'); r.checked = true; r.dispatchEvent(new Event('change')); }
    }));
    document.querySelector('.rp-submit').click(); await __w(1400);
    return { cards, parts, total: secs.reduce((a, s) => a + s.items.length, 0), result: document.querySelector('.ml-result, .rp-result')?.innerText || '' };
  })()`);
  assert(mk.cards === 3 && mk.parts === 4, `thi thử 3 đề, đề 1 có 4 phần (nhận ${JSON.stringify(mk)})`);
  assert(new RegExp(mk.total + '/' + mk.total).test(mk.result), `thi thử đúng ${mk.total}/${mk.total} (nhận ${mk.result.slice(0, 200)})`);
  assert(await cdp.eval(`__gold()`) > gold4, 'nộp đề thi thử cộng vàng');
  const real = errors.filter((e) => !/501|Unsupported method|favicon|api\/|speech/i.test(e || ''));
  assert(!real.length, `không lỗi console: ${real.join(' | ')}`);
  console.log('Nghe từ gốc · Form, Map, Thi thử (trình duyệt 390×844): PASS');
} catch (e) {
  console.error(e.message); code = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
