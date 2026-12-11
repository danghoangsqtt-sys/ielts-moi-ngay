// Kiểm thử chuyên sâu Phase 19 (v1.65.0): Từ điển & Tra cứu từ vựng trên khung 390x844.
// Chạy: node tests/dict.mjs [--url http://127.0.0.1:8080/]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-dict-'));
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
try {
  ws = new WebSocket(await waitForCDP());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  const consoleErrors = [];
  const pageErrors = [];
  const failedNet = [];
  cdp.on((method, params) => {
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') consoleErrors.push(params.args.map((a) => a.value ?? a.description).join(' '));
    if (method === 'Runtime.exceptionThrown') pageErrors.push(params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'exception');
    if (method === 'Network.responseReceived' && params.response.status >= 400) {
      if (!/\/api\/(pulse|tts|dict)\b|dictionaryapi\.dev|mymemory\.translated\.net/.test(params.response.url)) {
        failedNet.push(`${params.response.status} ${params.response.url}`);
      }
    }
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  const checkNoOverflow = async (label) => {
    const ov = await cdp.eval(`document.documentElement.scrollWidth - window.innerWidth`);
    assert(ov <= 1, `Tràn ngang ${ov}px tại: ${label}`);
  };

  const idbState = () => cdp.eval(`(async () => {
    const d = await (async () => {
      for (let i = 0; i < 40; i++) {
        if ((await indexedDB.databases()).some((x) => x.name === 'ielts-app')) {
          const db = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
          if (db.objectStoreNames.contains('meta') && db.objectStoreNames.contains('cards')) return db;
          db.close();
        }
        await new Promise((r) => setTimeout(r, 150));
      }
      throw new Error('App chưa tạo IndexedDB');
    })();
    const getAll = (s) => new Promise((res, rej) => { const tx = d.transaction(s); const req = tx.objectStore(s).getAll(); req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const cards = await getAll('cards');
    const meta = Object.fromEntries((await getAll('meta')).map(x => [x.id, x.value]));
    d.close(); return { cards, meta };
  })()`);

  await cdp.send('Page.navigate', { url: urlArg });
  await sleep(2200);
  await cdp.eval(`document.querySelector('.splash-wrap')?.click(); document.querySelector('.onb-wrap .btn.primary')?.click();`);
  await sleep(400);
  const st0 = await idbState();
  await cdp.eval(`document.querySelector('[data-tab="library"]')?.click()`);
  await sleep(600);
  const gold0 = st0.meta.wallet?.gold || 0;
  const exp0 = Object.values(st0.meta.hero?.xp || {}).reduce((a, b) => a + b, 0);

  // 1. Kiểm tra lối tắt Từ điển trong Kho bài + nút kính lúp #dictBtn trên thanh top
  const hasEntry = await cdp.eval(`({ topBtn: !!document.querySelector('#dictBtn'), libBtn: !!document.querySelector('#openDictLib') })`);
  assert(hasEntry.topBtn && hasEntry.libBtn, 'Thiếu lối vào Từ điển: ' + JSON.stringify(hasEntry));

  await cdp.eval(`document.querySelector('#dictBtn').click()`);
  await sleep(900);
  await checkNoOverflow('Từ điển (màn chờ)');

  // 2. Tra từ tiếng Anh "love" -> có tô vàng, nhiều kết quả, lọc chip cụm từ
  await cdp.eval(`(() => { const i = document.querySelector('#dictInput'); i.value = 'love'; document.querySelector('#dictGoBtn').click(); })()`);
  await sleep(500);
  await checkNoOverflow('Từ điển · kết quả "love"');
  const loveCheck = await cdp.eval(`({
    cards: document.querySelectorAll('.dict-card').length,
    hl: document.querySelectorAll('.dict-hl').length,
    chips: [...document.querySelectorAll('.dict-chip')].map(b => b.dataset.dc),
    hasExHl: !!document.querySelector('.dict-ex-hl'),
  })`);
  assert(loveCheck.cards >= 3 && loveCheck.hl >= 3 && loveCheck.chips.includes('colloc'), 'Tra "love" thiếu kết quả/highlight/chip: ' + JSON.stringify(loveCheck));

  // Lọc theo chip "cụm từ"
  await cdp.eval(`document.querySelector('.dict-chip[data-dc="colloc"]')?.click()`);
  await sleep(250);
  const colCnt = await cdp.eval(`document.querySelectorAll('.dict-card').length`);
  assert(colCnt >= 1 && colCnt <= loveCheck.cards, 'Lọc chip cụm từ lỗi: ' + colCnt);

  // 3. Lưu 1 chạm vào bài "Từ điển đã lưu"
  await cdp.eval(`document.querySelector('[data-dsave="0"]')?.click()`);
  await sleep(400);
  const savedClass = await cdp.eval(`document.querySelector('[data-dsave="0"]')?.classList.contains('saved')`);
  assert(savedClass, 'Nút 🔖 Lưu 1 chạm chưa chuyển trạng thái đã lưu');

  // 4. Tra ngược tiếng Việt ("quả táo")
  await cdp.eval(`(() => { const i = document.querySelector('#dictInput'); i.value = 'quả táo'; document.querySelector('#dictGoBtn').click(); })()`);
  await sleep(500);
  const viTxt = await cdp.eval(`document.querySelector('#dictBody')?.textContent?.toLowerCase() || ''`);
  assert(viTxt.includes('apple'), 'Tra ngược tiếng Việt "quả táo" không ra "apple"');

  // 5. Tự thêm thẻ nhanh trong "Không thấy đúng từ bạn cần?"
  await cdp.eval(`document.querySelector('#dictHelpBtn')?.click()`);
  await sleep(250);
  await cdp.eval(`(() => {
    document.querySelector('#dictAddDet').open = true;
    document.querySelector('#daWord').value = 'serendipity';
    document.querySelector('#daMean').value = 'sự tình cờ may mắn';
    document.querySelector('#daIpa').value = '/ˌser.ənˈdɪp.ə.ti/';
    document.querySelector('#daSaveBtn').click();
  })()`);
  await sleep(500);

  // 6. Xác nhận lưu đúng vào IndexedDB, có lịch sử, KHÔNG cộng EXP/vàng
  const st1 = await idbState();
  const hasSavedCard = st1.cards.some((c) => c.lesson === 'Từ điển đã lưu' && c.front.toLowerCase() === 'serendipity');
  const hist = st1.meta.dictHistory || [];
  const gold1 = st1.meta.wallet?.gold || 0;
  const exp1 = Object.values(st1.meta.hero?.xp || {}).reduce((a, b) => a + b, 0);
  assert(hasSavedCard, 'Thẻ tự tạo chưa lưu vào bài Từ điển đã lưu');
  assert(hist.includes('love') && hist.includes('quả táo'), 'Thiếu lịch sử tra cứu: ' + JSON.stringify(hist));
  assert(gold1 === gold0 && exp1 === exp0, `Không được cộng EXP/vàng từ Từ điển (gold ${gold0}->${gold1}, exp ${exp0}->${exp1})`);

  await cdp.eval(`document.querySelector('#dictCloseBtn')?.click()`);
  await sleep(300);
  assert(await cdp.eval(`!document.querySelector('#dictOverlay')`), 'Không đóng sạch overlay Từ điển');
  assert(consoleErrors.length === 0, 'Console errors: ' + consoleErrors.join('; '));
  assert(pageErrors.length === 0, 'Page errors: ' + pageErrors.join('; '));
  assert(failedNet.length === 0, 'Failed net: ' + failedNet.join('; '));

  console.log(`DICT_TEST_PASS: 6/6 checks passed (390x844, loveCards=${loveCheck.cards}, collocCards=${colCnt}, viReverse=apple, customSaved=serendipity, hist=${hist.length}, 0 errors, 0 overflow, 0 illegal EXP/gold)`);
} catch (e) {
  console.error(e.message || e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
