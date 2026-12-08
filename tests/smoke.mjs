// Kiểm thử khói tự động cho IELTS Mỗi Ngày (Phase 1 · Task 1.1).
// Chạy: python -m http.server 8080 --bind 127.0.0.1  (ở cửa sổ khác hoặc truyền --url)
//       node tests/smoke.mjs [--url http://127.0.0.1:8080/]
// Thoát mã 0 nếu đạt toàn bộ, mã khác 0 nếu có lỗi console, lỗi mạng, tràn ngang hoặc sai logic.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const urlArg = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:8080/';
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const CHROME = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME) {
  console.error('Không tìm thấy Chrome/Edge. Đặt biến môi trường CHROME_PATH.');
  process.exit(2);
}

const PORT = 9240 + Math.floor(Math.random() * 400);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-smoke-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${userDir}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  '--window-size=390,844',
  'about:blank',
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
      } else if (msg.method) {
        for (const fn of this.listeners) fn(msg.method, msg.params);
      }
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
try {
  const wsUrl = await waitForCDP();
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);

  const consoleErrors = [];
  const pageErrors = [];
  const failedNet = [];
  cdp.on((method, params) => {
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') consoleErrors.push(params.args.map((a) => a.value ?? a.description).join(' '));
    if (method === 'Runtime.exceptionThrown') pageErrors.push(params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'exception');
    if (method === 'Network.responseReceived' && params.response.status >= 400) failedNet.push(`${params.response.status} ${params.response.url}`);
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  const idbMeta = () => cdp.eval(`(async () => {
    const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const meta = await new Promise((res) => { const q = d.transaction('meta').objectStore('meta').getAll(); q.onsuccess = () => res(q.result); });
    const cards = await new Promise((res) => { const q = d.transaction('cards').objectStore('cards').getAll(); q.onsuccess = () => res(q.result); });
    return { meta: Object.fromEntries(meta.map(m => [m.id, m.value])), cardsCount: cards.length };
  })()`);

  const idbSetMeta = (patch) => cdp.eval(`(async () => {
    const patch = ${JSON.stringify(patch)};
    const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => {
      const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta');
      for (const [id, value] of Object.entries(patch)) st.put({ id, value });
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  })()`);

  const checkNoOverflow = async (label) => {
    const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth`);
    assert(!ov, `Tràn ngang ở màn ${label}`);
  };

  // 1. Khởi động, migrate() + schemaVersion + autoFeed
  await cdp.send('Page.navigate', { url: urlArg });
  await sleep(2200);
  const st0 = await idbMeta();
  assert(st0.meta.schemaVersion === 1, 'schemaVersion phải là 1');
  assert(st0.cardsCount >= 40, 'autoFeed phải nạp đủ ≥ 40 thẻ, thực tế: ' + st0.cardsCount);
  await checkNoOverflow('Hôm nay');

  // 2. Đi qua mọi tab chính + Cài đặt
  for (const tab of ['review', 'games', 'practice', 'library', 'today']) {
    await cdp.eval(`document.querySelector('[data-tab="${tab}"]').click()`);
    await sleep(500);
    await checkNoOverflow('tab ' + tab);
  }
  await cdp.eval(`document.querySelector('#settingsBtn').click()`);
  await sleep(600);
  await checkNoOverflow('Cài đặt');
  const setCheck = await cdp.eval(`({ dmode: document.querySelector('#dmode')?.value, rtCount: ['#rt0','#rt1','#rt2'].filter(s => document.querySelector(s)).length })`);
  assert(setCheck.dmode === 'vua' && setCheck.rtCount === 3, 'Thiếu cài đặt kỷ luật / 3 giờ nhắc');

  // 3. Ôn 1 thẻ → ghi nhận phiên học
  await cdp.eval(`document.querySelector('[data-tab="review"]').click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('.flash')?.click()`);
  await sleep(250);
  await cdp.eval(`document.querySelector('.grades button:nth-child(3)')?.click()`);
  await sleep(500);

  // 4. Mở Cửa hàng, mua 1 món & mở rương trong Túi đồ
  await idbSetMeta({ wallet: { gold: 300, gems: 5 }, inv: { chest: 1, freeze: 0, potion: 0, hint: 0, heart: 0 } });
  await cdp.eval(`document.querySelector('[data-tab="today"]').click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('[data-sub="shop"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Cửa hàng');
  await cdp.eval(`document.querySelector('[data-buy="hint"]')?.click()`);
  await sleep(400);
  const afterBuy = await idbMeta();
  assert(afterBuy.meta.wallet.gold === 280 && afterBuy.meta.inv.hint === 1, 'Mua vật phẩm trong Cửa hàng thất bại');

  await cdp.eval(`document.querySelector('[data-sub="bag"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Túi đồ');
  await cdp.eval(`document.querySelector('[data-use="chest"]')?.click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('.lvup .cbtn')?.click()`);
  await sleep(300);
  const afterChest = await idbMeta();
  assert(afterChest.meta.inv.chest === 0, 'Mở rương không trừ số rương');

  // 5. Chơi thử 1 game (Trắc nghiệm)
  await cdp.eval(`document.querySelector('[data-tab="games"]').click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('[data-game="quiz"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Game Trắc nghiệm');
  await cdp.eval(`document.querySelector('.opts .opt')?.click()`);
  await sleep(300);

  // 6. Kỷ luật: kiểm tra bỏ ngày, khóa thưởng khi đang nợ test trí nhớ, và tụt bậc
  const relDay = (off) => cdp.eval(`(() => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() + (${off})); const p = n => String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })()`);
  const dM5 = await relDay(-5), dM10 = await relDay(-10);
  await idbSetMeta({
    wallet: { gold: 300, gems: 0 },
    hero: { name: 'Lin', xp: { voc: 300 } },
    rank: { tier: 2, st: { voc: 10, gra: 10, lis: 10, rea: 10, spe: 10, wri: 10, pro: 10 }, promo: {} },
    log: {},
    questsDone: { date: '', ids: [] },
    achGot: { streak: 10, mem: 10, quest: 10, game: 10, boss: 10, band: 10, rich: 10 },
    discipline: { enabledFrom: dM10, lastChecked: dM5, slots: {}, questsByDay: {}, absentStreak: 0, pendingTest: null, history: [] },
    rankSys: 3,
  });
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(1500);
  const stDemote = await idbMeta();
  assert(stDemote.meta.rank.tier === 1 && stDemote.meta.rank.st.voc === 57, 'Tụt bậc không khớp (tier=' + stDemote.meta.rank.tier + ', st=' + stDemote.meta.rank.st.voc + ')');
  assert(stDemote.meta.discipline.pendingTest?.active === true, 'Phải bật bài kiểm tra trí nhớ bắt buộc');

  // 7. Giả lập dữ liệu cũ v1.3 (không có schemaVersion, không có remindTimes, không có rank) -> migrate() nâng cấp an toàn
  await cdp.eval(`(async () => {
    const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => {
      const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta');
      st.clear();
      st.put({ id: 'seeded', value: true });
      st.put({ id: 'settings', value: { newPerDay: 20, remindTime: '21:30' } });
      st.put({ id: 'hero', value: { name: 'OldUser', xp: { voc: 40 } } });
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  })()`);
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(1500);
  const stMig = await idbMeta();
  assert(stMig.meta.schemaVersion === 1, 'Migration v1.3 -> schemaVersion 1 thất bại');
  assert(stMig.meta.settings.remindTimes?.[2] === '21:30', 'Migration giữ remindTime cũ thất bại');
  assert(stMig.meta.hero.name === 'OldUser' && stMig.meta.hero.xp.voc === 40, 'Migration làm mất dữ liệu hero cũ');
  assert(stMig.meta.rank && stMig.meta.rank.st.voc === 20, 'Migration tạo rank từ EXP cũ thất bại');

  assert(consoleErrors.length === 0, 'Console errors: ' + consoleErrors.join('; '));
  assert(pageErrors.length === 0, 'Page errors: ' + pageErrors.join('; '));
  assert(failedNet.length === 0, 'Failed network: ' + failedNet.join('; '));

  console.log('SMOKE_TEST_PASS: 7/7 checks passed (390x844, 0 console errors, 0 failed requests, 0 overflow)');
} catch (e) {
  console.error(e.message || e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
