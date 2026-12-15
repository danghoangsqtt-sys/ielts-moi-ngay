// Kiểm thử Lộ trình Viết từng bậc (v3.2.0): chơi trọn Chặng 1 Task 2 và mở 6 chặng biểu đồ mới của Task 1 trên khung 390x844 (Chrome ẩn, hồ sơ sạch).
// Chạy: node tests/write-path-play.mjs [--url http://127.0.0.1:8080/]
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
    true`);
  await cdp.eval(`(async () => { __btn('Bỏ qua')?.click(); await __w(400); [...document.querySelectorAll('.tabs button, nav button')].find((b) => b.innerText.includes('Luyện tập'))?.click(); await __w(600); __btn('Viết')?.click(); await __w(900); return true; })()`);
  assert(await cdp.eval(`!!document.querySelector('[data-wt="t2path"]')`), 'mục Viết có tab 📝 Task 2 từng bậc');
  await cdp.eval(`(async () => { document.querySelector('[data-wt="t2path"]').click(); await __w(900); return true; })()`);
  const hub = await cdp.eval(`({ nodes: document.querySelectorAll('.vp-node').length, locked: document.querySelectorAll('.vp-node.t1-locked').length, go: document.querySelector('#t1Go')?.innerText || '' })`);
  assert(hub.nodes === 9 && hub.locked === 8 && /Chặng 1/.test(hub.go), `bản đồ Task 2: 9 chặng, chỉ chặng 1 mở (nhận ${JSON.stringify(hub)})`);
  const gold0 = await cdp.eval(`__gold()`);

  // Chơi trọn Chặng 1 Task 2, cố ý sai câu 1 → câu đó được làm lại cuối chặng, còn ★★☆
  const run = await cdp.eval(`(async () => {
    const d = await (await fetch('./data/writing/task2-path.json')).json(); const st = d.steps[0];
    document.querySelector('#t1Go').click(); await __w(500);
    const prompts = document.querySelectorAll('.t2-prompt').length;
    document.querySelector('#t1Begin').click(); await __w(500);
    let guard = 0, wrongDone = false, retrySeen = false;
    while (document.querySelector('.t1-q') && guard++ < 20) {
      const sp = (x) => x.replace(/\\s+/g, ' ').trim();
      const qt = sp(document.querySelector('.t1-q').innerText);
      const optSet = [...document.querySelectorAll('.opt')].map((b) => b.innerText.trim()).sort().join('|');
      const Q = st.qs.find((q) => sp(q.q.replace('___', '?')) === qt && (!q.o || [...q.o].sort().join('|') === optSet));
      if (!Q) return { err: 'không tìm thấy câu: ' + qt };
      if (document.querySelector('.tag.red')) retrySeen = true;
      if (Q.k === 'build') {
        for (const piece of Q.p) { const b = [...document.querySelectorAll('#t1Pool button')].find((x) => x.innerText.trim() === piece.trim()); if (!b) return { err: 'thiếu mảnh ' + piece + ' | ' + [...document.querySelectorAll('#t1Pool button')].map((x) => x.innerText).join(' / ') }; b.click(); await __w(60); }
        document.querySelector('#t1Check').click();
      } else if (Q.k === 'write') {
        const ta = document.querySelector('#t1Txt'); ta.value = 'children cook'; document.querySelector('#t1Check').click(); await __w(200);
        if (!/Gần được rồi/.test(document.querySelector('#t1Feed').innerText)) return { err: 'câu viết thường không bị nhắc' };
        ta.value = Q.model; document.querySelector('#t1Check').click();
      } else {
        const btns = [...document.querySelectorAll('.opt')];
        const pick = !wrongDone ? btns.find((b) => b.innerText !== Q.o[Q.a]) : btns.find((b) => b.innerText === Q.o[Q.a]);
        if (!pick) return { err: 'không có nút đáp án: ' + qt + ' | ' + btns.map((b) => b.innerText).join(' / ') + ' | đúng: ' + Q.o[Q.a] };
        wrongDone = true; pick.click();
      }
      await __w(250);
      document.querySelector('#t1Next').click(); await __w(350);
    }
    await __w(800);
    return { prompts, retrySeen, stars: document.querySelector('.vp-stars')?.innerText, result: document.querySelector('.rwline')?.innerText || '', done: document.querySelector('.vp-done h2')?.innerText };
  })()`);
  assert(!run.err, run.err);
  assert(run.prompts >= 1 && run.retrySeen && run.stars === '★★☆', `chơi chặng 1 (nhận ${JSON.stringify(run)})`);
  assert(/EXP Viết/.test(run.result), `có dòng thưởng (nhận ${run.result})`);
  const gold1 = await cdp.eval(`__gold()`);
  assert(gold1 > gold0, `vàng tăng sau khi xong chặng (${gold0} → ${gold1})`);
  const prog = await cdp.eval(`__meta('writeT2Path')`);
  assert(prog?.done?.[0] >= 1 && !prog?.done?.[1], `tiến độ Task 2 lưu chặng 1 (${JSON.stringify(prog)})`);
  const hub2 = await cdp.eval(`(async () => { document.querySelector('#t1Back').click(); await __w(700); return { locked: document.querySelectorAll('.vp-node.t1-locked').length, go: document.querySelector('#t1Go')?.innerText || '' }; })()`);
  assert(hub2.locked === 7 && /Chặng 2/.test(hub2.go), `chặng 2 mở (nhận ${JSON.stringify(hub2)})`);

  // Bỏ dở chặng: không cộng vàng
  await cdp.eval(`(async () => { document.querySelector('#t1Go').click(); await __w(400); document.querySelector('#t1Begin').click(); await __w(300); document.querySelector('.opt').click(); await __w(200); document.querySelector('#t1Exit').click(); await __w(600); return true; })()`);
  assert(await cdp.eval(`__gold()`) === gold1, 'bỏ dở chặng không cộng vàng');

  // Task 1: tiến độ cũ 9 chặng giữ nguyên → 6 chặng biểu đồ mới mở dần; mỗi màn ôn nhanh vẽ đúng biểu đồ
  const t1 = await cdp.eval(`(async () => {
    const db = await import('./js/db.js');
    await db.setMeta('writeT1Path', { done: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3, 12: 3, 13: 3 } });
    document.querySelector('[data-wt="t1path"]').click(); await __w(900);
    const nodes = document.querySelectorAll('.vp-node').length, locked = document.querySelectorAll('.vp-node.t1-locked').length;
    const out = { nodes, locked, stages: [] };
    for (const i of [9, 10, 11, 12, 13, 14]) {
      document.querySelector('.vp-node[data-i="' + i + '"]').click(); await __w(450);
      out.stages.push({ i, tag: document.querySelector('.tag.blue')?.innerText, pie: document.querySelectorAll('.t1-pie path').length, tbl: document.querySelectorAll('.t1-tbl td').length,
        proc: document.querySelectorAll('.t1-proc li').length, map: document.querySelectorAll('.t1-map rect').length, bar: document.querySelectorAll('.t1-bar').length,
        wide: document.scrollingElement.scrollWidth });
      document.querySelector('#t1Exit').click(); await __w(500);
    }
    return out;
  })()`);
  assert(t1.nodes === 15 && t1.locked === 0, `Task 1 có 15 chặng, đều mở (nhận ${JSON.stringify({ n: t1.nodes, l: t1.locked })})`);
  const S = Object.fromEntries(t1.stages.map((s) => [s.i, s]));
  assert(S[10].pie === 8 && S[11].tbl === 9 && S[12].proc === 6 && S[13].map >= 14 && S[14].bar === 4 && S[14].pie === 4, `biểu đồ tròn/bảng/quy trình/bản đồ/kết hợp (nhận ${JSON.stringify(t1.stages)})`);
  assert(t1.stages.every((s) => s.wide <= 390 && s.tag === 'Chặng ' + (s.i + 1) + '/15'), `không tràn ngang, nhãn chặng /15 (nhận ${JSON.stringify(t1.stages.map((s) => [s.wide, s.tag]))})`);
  // Ảnh chụp chặng Tròn, Quy trình, Bản đồ để xem bằng mắt (gỡ hộp Tạo nhân vật của hồ sơ sạch)
  for (const i of [10, 12, 13]) {
    await cdp.eval(`(async () => { document.querySelector('#t1Exit')?.click(); await __w(400); document.querySelector('.vp-node[data-i="${i}"]').click(); await __w(500);
      [...document.querySelectorAll('div')].filter((d) => /Tạo nhân vật học IELTS/.test(d.innerText) && getComputedStyle(d).position === 'fixed').forEach((d) => d.remove());
      window.scrollTo(0, 0); return true; })()`);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 390, height: 1100, scale: 1 } });
    fs.writeFileSync(path.join(os.tmpdir(), `write-path-c${i + 1}.png`), Buffer.from(shot.data, 'base64'));
  }
  const real = errors.filter((e) => !/501|Unsupported method|favicon|api\//i.test(e || ''));
  assert(!real.length, `không lỗi console: ${real.join(' | ')}`);
  console.log('Viết từng bậc · Task 2 chặng 1 + Task 1 bậc 5 (trình duyệt 390×844): PASS');
} catch (e) {
  console.error(e.message); code = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
