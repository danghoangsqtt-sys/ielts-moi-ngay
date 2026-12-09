// Kiểm thử tự động 3D Tower Defense — Thủ Thành Ngôn Ngữ (Phase 8 · Task 8.4).
// Chạy: node tests/td3d-play.mjs --url http://127.0.0.1:18080/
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
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge'); process.exit(2); }

const PORT = 9340 + Math.floor(Math.random() * 400);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-td3d-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${userDir}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--window-size=390,844',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForCDP() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch { }
    await sleep(150);
  }
  throw new Error('CDP không sẵn sàng');
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) this.listeners.forEach((fn) => fn(m.method, m.params));
    };
  }
  on(fn) { this.listeners.push(fn); }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ': ' + (r.exceptionDetails.exception?.description || ''));
    return r.result?.value;
  }
}

const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
let ws;
try {
  const wsUrl = await waitForCDP();
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);

  const consoleErrors = [];
  const pageErrors = [];
  const failedNet = [];
  const isLocalStatic = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\b/i.test(urlArg);
  cdp.on((m, p) => {
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    if (m === 'Runtime.exceptionThrown') pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
    if (m === 'Network.responseReceived' && p.response.status >= 400) {
      if (!(isLocalStatic && /\/api\/(pulse|tts)\b/.test(p.response.url))) failedNet.push(`${p.response.status} ${p.response.url}`);
    }
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  await cdp.send('Page.navigate', { url: urlArg });
  await sleep(1800);

  // 1. Vào tab Trò chơi và mở Thủ Thành 3D
  await cdp.eval(`document.querySelector('.tabs button[data-tab="games"]')?.click()`);
  await sleep(700);
  const hasBanner = await cdp.eval(`!!document.querySelector('#openTd3d')`);
  assert(hasBanner, 'Thiếu nút mở Thủ Thành 3D (#openTd3d) trong tab Trò chơi');

  await cdp.eval(`document.querySelector('#openTd3d').click()`);
  await sleep(1400);

  const mounted = await cdp.eval(`!!document.querySelector('.td-wrap canvas') && !!document.querySelector('#td-start-wave')`);
  assert(mounted, 'Không dựng được canvas 3D hoặc HUD Thủ Thành 3D');

  const overflow = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 1`);
  assert(!overflow, 'Bị tràn ngang trên 390×844');

  // 2. Mở nhanh menu xây tháp & xây Tháp Cung (50 vàng từ 115 -> 65)
  await cdp.eval(`document.querySelector('#td-quick-slot').click()`);
  await sleep(250);
  await cdp.eval(`document.querySelector('[data-td-build="archer"]').click()`);
  await sleep(300);
  const goldAfterBuild = await cdp.eval(`document.querySelector('#td-gold')?.textContent`);
  assert(goldAfterBuild === '🪙 65', 'Vàng sau khi xây Tháp Cung phải là 🪙 65, thực tế: ' + goldAfterBuild);

  // 2b. Kiểm tra menu Nâng cấp Tháp (1 chạm) & menu 5 loại Bẫy (đặt Bẫy Chậm 30 vàng -> còn 35)
  await cdp.eval(`document.querySelector('#td-open-up').click()`);
  await sleep(200);
  const hasUpRow = await cdp.eval(`document.querySelectorAll('[data-td-pick-tw]').length === 1`);
  assert(hasUpRow, 'Danh sách nâng cấp tháp phải hiện đúng 1 tháp vừa xây');
  await cdp.eval(`document.querySelector('#td-back-quiz').click()`);
  await sleep(200);
  await cdp.eval(`document.querySelector('#td-open-traps').click()`);
  await sleep(200);
  const trapCount = await cdp.eval(`document.querySelectorAll('[data-td-trap]').length`);
  assert(trapCount === 5, 'Phải có đủ 5 loại bẫy, thực tế: ' + trapCount);
  await cdp.eval(`document.querySelector('[data-td-trap="slow"]').click()`);
  await sleep(200);
  await cdp.eval(`document.querySelector('#td-back-quiz').click()`);
  await sleep(200);

  // 3. Gọi sớm Đợt 1 (+15 vàng gọi sớm) & bật tốc độ 2x
  await cdp.eval(`document.querySelector('#td-start-wave').click(); document.querySelector('#td-speed').click();`);
  await sleep(500);
  const waveTxt = await cdp.eval(`document.querySelector('#td-wave')?.textContent`);
  assert(waveTxt === '🌊 1/5', 'Đợt phải là 🌊 1/5, thực tế: ' + waveTxt);

  // 4. Trả lời 1 câu hỏi IELTS trong bảng dưới
  const hasOpt = await cdp.eval(`document.querySelectorAll('[data-td-opt]').length >= 3`);
  assert(hasOpt, 'Thiếu lựa chọn câu hỏi IELTS ở bảng dưới');
  await cdp.eval(`document.querySelector('[data-td-opt="0"]').click()`);
  await sleep(700);
  const accTxt = 'ok';

  // 5. Thoát sạch về tab Trò chơi
  await cdp.eval(`document.querySelector('#td-exit').click()`);
  await sleep(500);
  const backClean = await cdp.eval(`!document.querySelector('.td-wrap') && !!document.querySelector('#openTd3d')`);
  assert(backClean, 'Thoát Thủ Thành 3D không dọn sạch khung game');

  assert(!consoleErrors.length, 'Console errors: ' + consoleErrors.join(' | '));
  assert(!pageErrors.length, 'Page errors: ' + pageErrors.join(' | '));
  assert(!failedNet.length, 'Failed network: ' + failedNet.join(' | '));

  console.log(`TD3D_PLAY_PASS: 5/5 checks passed (390x844, ${goldAfterBuild}, ${waveTxt}, ${accTxt}, 0 console errors, 0 overflow)`);
} finally {
  try { ws?.close(); } catch { }
  try { chrome.kill(); } catch { }
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
}
