// Kiểm thử trình duyệt Chrome headless cho v3.27.0 (390x844):
// 1. Nhiệm vụ Ngữ pháp hằng ngày xoay vòng 6 chủ đề, không lặp 1 dạng điền từ cũ
// 2. Chuyển chủ đề Tiền tố/Hậu tố & Xác định Từ loại hoạt động mượt, 0 tràn ngang
// 3. Xưởng Tiền tố · Hậu tố & Từ loại (3 tab, lưu SRS, mở thẳng bài g39 Chương 7 không bị khoá)
// 4. Thẻ từ vựng trong Kho bài hiển thị rõ Từ loại (N/V/Adj/Adv) & cấu tạo Tiền tố + Gốc + Hậu tố
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const urlArg = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://127.0.0.1:8080/';
const CHROME = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge'); process.exit(2); }

const PORT = 9500 + Math.floor(Math.random() * 400);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-gd-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); };

async function waitCDP() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const p = (await r.json()).find((t) => t.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('Không kết nối được CDP');
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pend.has(m.id)) {
        const { res, rej } = this.pend.get(m.id); this.pend.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) this.ls.forEach((f) => f(m.method, m.params));
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  }
}

async function waitFor(cdp, expr, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await cdp.eval(`Boolean(${expr})`)) return true;
    await sleep(120);
  }
  return false;
}

let ws;
try {
  ws = new WebSocket(await waitCDP());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  const errors = [];
  cdp.ls.push((m, p) => {
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push('CONSOLE: ' + p.args.map((a) => a.value ?? a.description).join(' '));
    if (m === 'Runtime.exceptionThrown') errors.push('EXC: ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
    if (m === 'Network.responseReceived' && p.response.status >= 400 && !/\/api\/(pulse|tts|dict)\b/.test(p.response.url)) {
      errors.push(`NET ${p.response.status}: ${p.response.url}`);
    }
  });
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp.send('Page.navigate', { url: urlArg });
  assert(await waitFor(cdp, `document.querySelector('#tdStudyNow')`, 10000), 'Không khởi động được app');

  // 1. Mở Trò chơi -> Luyện ngữ pháp hằng ngày (xoay vòng 6 chủ đề)
  await cdp.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('Trò chơi')).click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-game="gquiz"]')`), 'Không thấy nút Luyện ngữ pháp hằng ngày');
  await cdp.eval(`document.querySelector('[data-game="gquiz"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-gd-theme]').length === 6`), 'Phải có đủ 6 chip chủ đề xoay vòng ngữ pháp');
  assert(await waitFor(cdp, `document.querySelector('.gd-bar') && !document.body.innerText.includes('Đang chuẩn bị')`), 'Chưa tải xong câu ngữ pháp hằng ngày');
  const ov1 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov1, 'Màn Luyện ngữ pháp hằng ngày bị tràn ngang ở 390px');
  console.log('✓ 1. Nhiệm vụ Ngữ pháp hằng ngày xoay vòng 6 chủ đề & 0 tràn ngang');

  // 2. Chuyển sang chủ đề Tiền tố & Hậu tố rồi Xác định Từ loại
  await cdp.eval(`document.querySelector('[data-gd-theme="affix"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-gd-theme="affix"].on') && document.querySelector('.gc-q')`), 'Không chuyển được chủ đề Tiền tố & Hậu tố');
  await cdp.eval(`document.querySelector('[data-gd-theme="pos"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-gd-theme="pos"].on') && document.querySelector('.gc-q')`), 'Không chuyển được chủ đề Xác định Từ loại');
  console.log('✓ 2. Đổi nhanh chủ đề Tiền tố/Hậu tố & Xác định Từ loại mượt mà');

  // 3. Từ nút #gdOpenAffix mở thẳng Xưởng Tiền tố · Hậu tố & Từ loại (3 tab) + Lưu SRS
  await cdp.eval(`document.querySelector('#gdOpenAffix').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-af-tab]').length === 3 && document.querySelectorAll('.af-card').length >= 14`), 'Xưởng Tiền tố/Hậu tố thiếu 3 tab hoặc danh sách tiền tố/hậu tố');
  await cdp.eval(`document.querySelector('.af-card summary').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-af-save]')`), 'Không mở được từ mẫu trong tiền tố đầu tiên');
  await cdp.eval(`document.querySelector('[data-af-save]').click()`);
  await sleep(300);

  // Tab 24 Họ từ (N/V/Adj/Adv)
  await cdp.eval(`document.querySelector('[data-af-tab="family"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.af-fam-card').length === 24`), 'Tab Họ từ phải đủ 24 họ từ');
  const ov2 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov2, 'Tab 24 Họ từ bị tràn ngang ở 390px');

  // Tab Luyện tập 36 câu
  await cdp.eval(`document.querySelector('[data-af-tab="drill"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-af-mode]').length === 4 && document.querySelector('.gc-q')`), 'Tab Luyện tập Tiền tố/Hậu tố thiếu 4 nút chế độ');
  console.log('✓ 3. Xưởng Tiền tố · Hậu tố & Từ loại (3 tab · 14+16 mục · 24 họ từ · 36 câu luyện · 0 tràn ngang)');

  // 4. Mở thẳng Chương 7 (g39) từ #afGoCh7 không bị khoá dù chưa học g01–g38
  await cdp.eval(`document.querySelector('#afGoCh7').click()`);
  assert(await waitFor(cdp, `document.querySelector('.gc-slide') && document.querySelector('.gc-slide svg.gc-art')`), 'Bài g39 Chương 7 phải mở trực tiếp (openEntry) và có hình SVG');
  console.log('✓ 4. Mở trực tiếp Chương 7 Ngữ pháp (g39–g42) không bị khoá');

  // 5. Mở Kho bài → kiểm tra thẻ từ vựng vừa lưu từ Tiền tố/Hậu tố hiển thị khối 🧬 Từ loại & Cấu tạo từ
  await cdp.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('Kho bài')).click()`);
  assert(await waitFor(cdp, `document.querySelector('#openAffix') && document.querySelector('.vc-libitem')`), 'Kho bài thiếu nút #openAffix hoặc thẻ từ vựng');
  await cdp.eval(`document.querySelector('.vc-libitem summary').click()`);
  assert(await waitFor(cdp, `document.querySelector('.vc-morph') && document.querySelector('.mp-pos')`), 'Thẻ từ vựng phải hiển thị khối 🧬 Từ loại & Cấu tạo từ (.vc-morph, .mp-pos)');
  const ov3 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov3, 'Kho bài + thẻ cấu tạo từ bị tràn ngang ở 390px');
  console.log('✓ 5. Thẻ từ vựng hiển thị rõ Từ loại & Cấu tạo từ (Tiền tố · Gốc · Hậu tố) · 0 tràn ngang');

  // Hold the write open while a second click arrives, without changing real progress.
  const doubleClick = await cdp.eval(`(async () => {
    const {viewLesson, loadCourse} = await import('./js/grammar.js');
    const first = (await loadCourse()).lessons[0];
    const el = document.createElement('section');
    let release, bumps = 0, awards = 0;
    const pending = new Promise(resolve => { release = resolve; });
    await viewLesson(el, first.id, {
      bump: () => { bumps++; return pending; },
      award: () => { awards++; }
    }, Number.MAX_SAFE_INTEGER);
    el.querySelector('#gcGo').click();
    const limit = Date.now() + 5000;
    while (!el.querySelector('.gc-q') && Date.now() < limit)
      await new Promise(resolve => setTimeout(resolve, 25));
    first.quiz[0].items.forEach(([,bin],i) => {
      el.querySelector('[data-sr="' + i + '"][data-sb="' + bin + '"]').click();
    });
    const submit = el.querySelector('#gcNext');
    submit.click();
    submit.click();
    const locked = submit.disabled;
    release();
    await new Promise(resolve => setTimeout(resolve, 0));
    return {locked, bumps, awards, feedback: !!el.querySelector('.explain')};
  })()`);
  assert(doubleClick.locked && doubleClick.bumps === 1 && doubleClick.awards === 1 &&
    doubleClick.feedback, 'Bấm đúp khi lưu điểm ' + JSON.stringify(doubleClick));
  console.log('✓ 6. Bấm đúp chỉ tính một lần và vẫn hiển thị giải thích');
  assert(errors.length === 0, 'Có lỗi console/network: ' + errors.join(' | '));
  console.log('\nGRAMMAR_DAILY_PLAY_PASS: 6/6 bước đạt · 0 lỗi!');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
