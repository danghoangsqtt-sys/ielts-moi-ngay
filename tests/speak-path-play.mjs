// Kiểm thử Phase 33 (v3.5.0): chơi 🗣️ Nói từ gốc trên khung 390x844 (Chrome ẩn, hồ sơ sạch).
// Micro giả: window.__spTest thay nhận giọng nói / ghi âm; đồng hồ tua nhanh bằng window.__skew (cộng vào Date.now).
// Chạy: python -m http.server 8080, rồi node tests/speak-path-play.mjs [--url http://127.0.0.1:8080/]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-sp-'));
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
  await cdp.eval(`window.confirm = () => true;
    const realNow = Date.now.bind(Date); window.__skew = 0; Date.now = () => realNow() + window.__skew;
    window.__heard = '';
    window.__spTest = { SR: true,
      recognize: ({ continuous, onText } = {}) => { let res; const done = new Promise((r) => { res = r; }); let t;
        if (!continuous) t = setTimeout(() => res({ alts: [window.__heard] }), 250);
        else setTimeout(() => onText?.(window.__heard), 150);
        return { stop: () => { clearTimeout(t); res(continuous ? { text: window.__heard } : { alts: [window.__heard] }); }, done }; },
      recorder: async () => ({ stop: async () => ({ url: '' }) }) };
    window.__say = async (txt) => { window.__heard = txt; document.querySelector('.sp-start').click(); await __w(700); };
    window.__talk = async (txt, sec) => { window.__heard = txt; document.querySelector('.sp-start').click(); await __w(400); window.__skew += sec * 1000; await __w(400); document.querySelector('.sp-stop').click(); await __w(600); };
    true`);
  await cdp.eval(`(async () => { __btn('Bỏ qua')?.click(); await __w(400); [...document.querySelectorAll('.tabs button, nav button')].find((b) => b.innerText.includes('Luyện tập'))?.click(); await __w(600); document.querySelector('[data-k="speak"]').click(); await __w(800); return true; })()`);
  assert(await cdp.eval(`!!document.querySelector('#spEntry')`), 'Mục Nói có thẻ 🗣️ Nói từ gốc');
  await cdp.eval(`(async () => { document.querySelector('#spEntry').click(); await __w(1300); return true; })()`);
  const hub = await cdp.eval(`({ n: document.querySelectorAll('.rp-stage').length, soon: document.querySelectorAll('.rp-stage.soon').length, first: document.querySelector('[data-stage="chunks"]')?.innerText || '' })`);
  assert(hub.n === 7 && hub.soon === 0 && /0\/12/.test(hub.first), `bản đồ đủ 7 chặng mở (nhận ${JSON.stringify(hub)})`);

  // Chặng 1: nói lại 4 câu; câu đầu nói thiếu → mất sao, có tô đỏ từ máy chưa nghe ra
  const gold0 = await cdp.eval(`__gold()`);
  const r1 = await cdp.eval(`(async () => {
    const d = await (await fetch('./data/speaking/path/chunks.json')).json(); const r = d.levels[0].rounds[0];
    document.querySelector('[data-stage="chunks"]').click(); await __w(900);
    document.querySelector('[data-r="sc1-01"]').click(); await __w(600);
    await __say('nice'); const miss = document.querySelectorAll('.sp-miss').length; const fb = document.querySelector('.ml-fb')?.innerText || '';
    for (const it of r.items) { if (!document.querySelector('.ml-next')) await __say(it.model); document.querySelector('.ml-next').click(); await __w(900); }
    return { miss, fb, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(r1.miss >= 2 && /cần 70%/.test(r1.fb), `nói thiếu: báo % và tô đỏ (nhận ${JSON.stringify(r1).slice(0, 200)})`);
  assert(/11\/12/.test(r1.result) && /EXP Nói/.test(r1.result), `xong màn 11/12 sao, cộng EXP Nói (nhận ${r1.result.slice(0, 160)})`);
  assert(await cdp.eval(`__gold()`) > gold0, 'xong màn cộng vàng');

  // Chặng 2: chọn sai 1 lần → xếp cụm → nói lại
  const r2 = await cdp.eval(`(async () => {
    const d = await (await fetch('./data/speaking/path/short.json')).json(); const r = d.levels[0].rounds[0];
    document.querySelector('.rp-back').click(); await __w(700); document.querySelector('.ml-exit').click(); await __w(900);
    document.querySelector('[data-stage="short"]').click(); await __w(900);
    document.querySelector('[data-r="ss1-01"]').click(); await __w(600);
    let why = '';
    for (const [i, it] of r.items.entries()) {
      const ch = it.steps[0];
      if (i === 0) { document.querySelector('[data-o="' + ((ch.answer + 1) % 3) + '"]').click(); await __w(450); why = document.querySelector('.ml-fb')?.innerText || ''; }
      document.querySelector('[data-o="' + ch.answer + '"]').click(); await __w(400);
      for (const c of it.steps[1].chunks) { [...document.querySelectorAll('[data-c]')].find((b) => !b.disabled && b.innerText.trim() === c).click(); await __w(120); }
      await __w(300); await __say(it.model);
      document.querySelector('.ml-next').click(); await __w(900);
    }
    return { why, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(r2.why.length > 20, `chọn sai có giải thích (nhận ${r2.why})`);
  assert(/8\/9/.test(r2.result), `màn Short Answers 8/9 sao (nhận ${r2.result.slice(0, 120)})`);

  // Chặng 4: tự nói; nói 5 giây → báo thiếu thời gian; nói đủ → qua
  const r4 = await cdp.eval(`(async () => {
    document.querySelector('.rp-back').click(); await __w(700); document.querySelector('.ml-exit').click(); await __w(900);
    document.querySelector('[data-stage="part1"]').click(); await __w(900);
    document.querySelector('[data-r="sp1-11"]').click(); await __w(600);
    const long = 'I usually have a small dinner with my family and my mum buys a cake for me every year';
    await __talk(long, 5); const fb = document.querySelector('.ml-fb')?.innerText || '';
    await __talk('yes', 12); const fbWords = document.querySelector('.ml-fb')?.innerText || '';
    for (let i = 0; i < 3; i++) { if (!document.querySelector('.ml-next')) await __talk(long, 12); document.querySelector('.ml-next').click(); await __w(900); }
    return { fb, fbWords, result: document.querySelector('.ml-result')?.innerText || '' };
  })()`);
  assert(/cần ít nhất 10 giây/.test(r4.fb), `nói thiếu giây bị nhắc (nhận ${r4.fb})`);
  assert(/nghe được 1 từ/.test(r4.fbWords), `nói thiếu từ bị nhắc (nhận ${r4.fbWords})`);
  assert(/8\/9/.test(r4.result), `màn Part 1 xong 8/9 sao (nói hỏng 2 lần cùng câu chỉ mất 1 sao) (nhận ${r4.result.slice(0, 120)})`);

  // Máy không có nhận giọng nói: nói lại bằng ghi âm, tính theo thời lượng
  const rec = await cdp.eval(`(async () => {
    window.__spTest.SR = false;
    document.querySelector('.rp-back').click(); await __w(700); document.querySelector('.ml-exit').click(); await __w(900);
    const note = document.querySelector('.card')?.innerText || '';
    document.querySelector('[data-stage="chunks"]').click(); await __w(900);
    document.querySelector('[data-r="sc1-02"]').click(); await __w(600);
    const label = document.querySelector('.sp-start')?.innerText || '';
    document.querySelector('.sp-start').click(); await __w(300); window.__skew += 3000; await __w(200);
    document.querySelector('.sp-stop').click(); await __w(700);
    const done = !!document.querySelector('.ml-next');
    window.__spTest.SR = true;
    document.querySelector('.ml-exit').click(); await __w(800); document.querySelector('.ml-exit').click(); await __w(900);
    return { note, label, done };
  })()`);
  assert(/không nhận giọng nói/.test(rec.note) && /Ghi âm/.test(rec.label) && rec.done, `chế độ ghi âm thay thế (nhận ${JSON.stringify(rec).slice(0, 200)})`);

  // 🎓 Thi chặng Part 2: 3 thẻ đề, chuẩn bị rồi nói đủ 1 phút → đạt, cộng vàng, chặng lên bậc
  const gold5 = await cdp.eval(`__gold()`);
  const ex = await cdp.eval(`(async () => {
    document.querySelector('[data-stage="part2"]').click(); await __w(900);
    document.querySelector('.rp-start-exam').click(); await __w(900);
    const card = !!document.querySelector('.sp-card');
    const words = 'I would like to talk about my hobby which is playing the guitar and I started when I was fourteen because my cousin taught me some songs and now I play three times a week in the evening with my friends and family because it helps me relax after school and I really enjoy it';
    for (let i = 0; i < 3; i++) {
      document.querySelector('.sp-prepgo').click(); await __w(300);
      const prep = !!document.querySelector('.sp-prep');
      document.querySelector('.sp-skip').click(); await __w(300);
      if (!prep) return { fail: 'không có đồng hồ chuẩn bị' };
      await __talk(words, i === 2 ? 30 : 70);
      document.querySelector('.sp-enext').click(); await __w(900);
    }
    return { card, result: document.querySelector('.sp-eresult')?.innerText || '', bad: document.querySelectorAll('.rp-note.bad').length };
  })()`);
  assert(ex.card && /2\/3/.test(ex.result) && /Đạt/.test(ex.result) && ex.bad === 1, `thi Part 2: 2/3 câu đạt (nhận ${JSON.stringify(ex).slice(0, 240)})`);
  assert(await cdp.eval(`__gold()`) > gold5, 'nộp bài thi cộng vàng');
  const passed = await cdp.eval(`__meta('speakPath').then((p) => !!p?.passed?.part2)`);
  assert(passed, 'chặng Part 2 được ghi là đã lên bậc');
  const real = errors.filter((e) => !/501|Unsupported method|favicon|api\/|speech/i.test(e || ''));
  assert(!real.length, `không lỗi console: ${real.join(' | ')}`);
  console.log('Nói từ gốc · nói lại, xếp câu, tự nói, ghi âm, thi Part 2 (trình duyệt 390×844): PASS');
} catch (e) {
  console.error(e.message); code = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
}
