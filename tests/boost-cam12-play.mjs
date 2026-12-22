// Kiem thu trinh duyet (390x844) cho Part B (v3.23.0): Writing Task 1 DOCX x2 + Boost CAM 12.
// Chay: python -m http.server 8080 --bind 127.0.0.1, roi node tests/boost-cam12-play.mjs [--url ...]
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:8080/');
const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Khong tim thay Chrome/Edge. Dat CHROME_PATH.'); process.exit(2); }
const PORT = 9700 + Math.floor(Math.random() * 300);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-bc12-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function cdpUrl() {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const p = (await r.json()).find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { } await sleep(250); }
  throw new Error('Khong noi duoc Chrome');
}
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) this.ls.forEach((f) => f(m.method, m.params)); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; }
}

const results = [];
const check = (ok, name, info = '') => { results.push({ ok, name }); console.log(ok ? '  ✔' : '  ✘', name, info); };

let ws, c;
try {
  ws = new WebSocket(await cdpUrl());
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  c = new CDP(ws);
  const errors = [];
  c.ls.push((m, p) => {
    if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const until = async (expr, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await c.eval(expr); if (v) return v; } catch { } await sleep(150); } return null; };
  const overflow = () => c.eval(`document.documentElement.scrollWidth - window.innerWidth`);

  await c.send('Page.navigate', { url: URL0 });
  const booted = await until(`import('./js/db.js').then(d => d.getMeta('npd40', false))`);
  check(!!booted, 'App khoi dong xong');

  // 1. Writing Task 1 DOCX x2 (Bar chart + Table + Patterns/Vocab + Daily N15/N16)
  await c.eval(`[...document.querySelectorAll('nav button')].find(b => b.textContent.includes('Luyện')).click()`);
  await until(`[...document.querySelectorAll('.chip')].some(b => b.dataset.k === 'write')`);
  await c.eval(`document.querySelector('.chip[data-k="write"]').click()`);
  await until(`document.querySelector('.chip[data-wt="build"]')`);
  await c.eval(`document.querySelector('.chip[data-wt="build"]').click()`);
  const hasBoth = await until(`!!document.querySelector('[data-wb="wb1-consumer-2010"]') && !!document.querySelector('[data-wb="wb1-health-2002"]')`);
  check(!!hasBoth, 'Writing Tung buoc hien du 2 de DOCX moi');

  await c.eval(`document.querySelector('[data-wb="wb1-consumer-2010"]').click()`);
  const barOk = await until(`!!document.querySelector('.chartbox svg') && document.querySelectorAll('.wb-pat').length >= 4 && document.querySelectorAll('.wb-voc').length >= 8`);
  check(!!barOk && (await overflow()) <= 1, 'DOCX #1 bar chart + 4 mau cau + 8 tu vung, khong tran ngang');

  await c.eval(`document.querySelector('#wbList').click()`);
  await until(`document.querySelector('[data-wb="wb1-health-2002"]')`);
  await c.eval(`document.querySelector('[data-wb="wb1-health-2002"]').click()`);
  const tblOk = await until(`!!document.querySelector('table.t1-tbl') && /11\\.4%/.test(document.body.innerText)`);
  check(!!tblOk && (await overflow()) <= 1, 'DOCX #2 table chart + 11.4%, khong tran ngang');

  await c.eval(`document.querySelector('.chip[data-wt="daily"]').click()`);
  const dOk = await until(`!!document.querySelector('[data-wday="15"]') && !!document.querySelector('[data-wday="16"]')`);
  check(!!dOk, 'Writing Hang ngay co du Ngay 15 va Ngay 16');

  // 2. Boost CAM 12 under Luyen tap -> Doc
  await c.eval(`document.querySelector('.chip[data-k="reading"]').click()`);
  const bcBtn = await until(`document.querySelector('#bcEntry')`);
  check(!!bcBtn, 'Tab Doc co nut Boost CAM 12');
  await c.eval(`document.querySelector('#bcEntry').click()`);
  const hubOk = await until(`document.querySelectorAll('.bc-card').length === 12 && !!document.querySelector('#bcGuide')`);
  check(!!hubOk && (await overflow()) <= 1, 'Boost CAM 12 Hub du 12 bai + Huong dan su dung, khong tran ngang');

  await c.eval(`document.querySelector('[data-bp="t1p1"]').click()`);
  const readOk = await until(`document.querySelector('#bcText') && document.querySelector('#bcText').innerText.length >= 3000 && document.querySelectorAll('#bcText mark.bc-w').length >= 25 && document.querySelectorAll('#bcText u.bc-awl').length >= 10`);
  check(!!readOk && (await overflow()) <= 1, 'Passage 1 (Cork) toan van >= 3000 ky tu + Boost >= 25 + AWL do >= 10, khong tran ngang');

  // Toggle AWL red underline off and back on
  await c.eval(`document.querySelector('#bcShowAwl').click()`);
  const awlOff = await until(`document.querySelectorAll('#bcText u.bc-awl').length === 0`);
  await c.eval(`document.querySelector('#bcShowAwl').click()`);
  const awlOn = await until(`document.querySelectorAll('#bcText u.bc-awl').length >= 10`);
  check(!!awlOff && !!awlOn, 'Cong tac gach chan do AWL hoat dong dung');

  // Tap Boost word -> Vietnamese + Boost popup
  await c.eval(`document.querySelector('#bcText mark.bc-w').click()`);
  const popOk = await until(`!!document.querySelector('.bc-pop .tl-mean') && !!document.querySelector('.bc-pop .bc-boost-def')`);
  check(!!popOk, 'Cham tu Boost hien popup dich Viet + giai thich Boost CAM');
  await c.eval(`document.querySelector('.bc-pop .tl-x').click()`);

  // Tap non-Boost word -> fallback dict lookup
  await c.eval(`document.querySelector('#bcText span.tw[data-w]').click()`);
  const fbOk = await until(`!!document.querySelector('.tl-pop:not(.bc-pop)')`);
  check(!!fbOk, 'Cham tu ngoai Boost mo tu dien du phong');

  // Test local paste reader highlighting Boost words
  await c.eval(`document.querySelector('#bcPasteToggle').click()`);
  await until(`document.querySelector('#bcPasteTxt')`);
  await c.eval(`document.querySelector('#bcPasteTxt').value = 'This sustainable material helps prevent desertification and insulates homes.'`);
  await c.eval(`document.querySelector('#bcPasteSave').click()`);
  const pasteOk = await until(`document.querySelectorAll('#bcText mark.bc-w').length >= 3 && /Văn bản tùy chỉnh/.test(document.body.innerText)`);
  check(!!pasteOk, 'Dan van ban tuy chinh tu to sang tu Boost & luu cuc bo');

  // Tab 2: Vocab quiz
  await c.eval(`document.querySelector('[data-bctab="vocab"]').click()`);
  const vOk = await until(`document.querySelectorAll('[data-bqo]').length === 4`);
  check(!!vOk && (await overflow()) <= 1, 'Tab Bai tap Tu vung hien 4 lua chon, khong tran ngang');

  // Tab 3: Reading quiz
  await c.eval(`document.querySelector('[data-bctab="reading"]').click()`);
  const rOk = await until(`!!document.querySelector('#bcReadSubmit') && document.querySelectorAll('#bcBody .q').length === 10`);
  check(!!rOk && (await overflow()) <= 1, 'Tab Luyen Reading du 10 cau, khong tran ngang');

  // Tab 4: Academic patterns
  await c.eval(`document.querySelector('[data-bctab="patterns"]').click()`);
  const pOk = await until(`!!document.querySelector('#bcPatCheck') && document.querySelectorAll('#bcBody [data-bcpin]').length === 4`);
  check(!!pOk && (await overflow()) <= 1, 'Tab Mau cau hoc thuat du 4 mau & 4 o dien, khong tran ngang');

  check(errors.length === 0, 'Khong co loi console/JS', errors.slice(0, 3).join(' | '));
} catch (e) {
  check(false, 'Chay thu dung do loi', e.message);
} finally {
  try { if (c) await Promise.race([c.send('Browser.close'), sleep(1500)]); } catch { }
  try { ws?.close(); } catch { }
  if (process.platform === 'win32' && chrome.pid) {
    try { spawnSync('taskkill', ['/T', '/F', '/PID', String(chrome.pid)], { stdio: 'ignore' }); } catch { }
  } else {
    try { chrome.kill(); } catch { }
  }
  await sleep(400);
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { }
}
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'BOOST_CAM12_PLAY_PASS' : 'BOOST_CAM12_PLAY_FAIL'}: ${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
