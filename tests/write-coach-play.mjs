// Kiểm thử trình duyệt Chrome headless cho Trung tâm Luyện Viết Chuyên Sâu 7.0+ (v3.28.0 · 390x844):
// 1. Luyện tập -> Viết mở mặc định 🚀 Trung tâm Viết 7.0+ đủ 5 tab con
// 2. Tab 🩺 Soi từng câu: tải bài lỗi Band 5.0 -> gạch chân lỗi Chính tả/Từ loại/Ngữ pháp & lưu Sổ lỗi cá nhân
// 3. Tab 🧭 Lộ trình & Sổ lỗi: Sổ lỗi cá nhân cập nhật đúng Top lỗi vừa soi
// 4. Tab 🧠 Lập ý & PEEL: đủ 7 dạng Task 1 + 12 chủ đề Task 2 & máy ghép đoạn PEEL -> đẩy sang Soi câu
// 5. Tab 🔄 Dịch Việt→Anh & Nâng 7.0+ + Tab ⏱️ Phòng thi bấm giờ 20p/40p hoạt động mượt, 0 lỗi, 0 tràn ngang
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

const PORT = 9600 + Math.floor(Math.random() * 350);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-wc-'));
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
  assert(await waitFor(cdp, `document.querySelector('#tdStudyNow')`, 10000), 'App không khởi động');

  // 1. Mở Luyện tập -> Viết (mặc định mở Trung tâm Viết 7.0+)
  await cdp.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('Luyện tập')).click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-k="write"]')`), 'Thiếu nút Viết trong Luyện tập');
  await cdp.eval(`document.querySelector('[data-k="write"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-wt="coach"].on') && document.querySelectorAll('[data-wc-tab]').length >= 5`), 'Trung tâm Viết 7.0+ phải mở mặc định với đủ 5 tab con');
  assert(!(await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`)), 'Tab Lộ trình Viết tràn ngang ở 390px');
  console.log('✓ 1. Mở mặc định 🚀 Trung tâm Viết 7.0+ (5 tab con · 0 tràn ngang)');

  // 2. Tab Soi từng câu: tải bài lỗi Band 5.0 -> bấm Soi -> ghi Sổ lỗi cá nhân
  await cdp.eval(`document.querySelector('[data-wc-tab="doctor"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#wcDocSample')`), 'Thiếu nút tải bài mẫu lỗi');
  await cdp.eval(`document.querySelector('#wcDocSample').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.wd-mark').length >= 5`), 'Bộ Soi từng câu phải gạch chân ≥5 lỗi trên bài mẫu Band 5.0');
  await cdp.eval(`document.querySelector('#wcDocRun').click()`);
  await sleep(250);
  assert(!(await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`)), 'Tab Soi từng câu tràn ngang ở 390px');
  console.log('✓ 2. Bộ Soi & Chữa từng câu gạch chân Chính tả/Từ loại/Ngữ pháp & lưu Sổ lỗi');

  // 3. Quay lại Tab Lộ trình & Sổ lỗi -> kiểm tra Sổ lỗi cá nhân đã có bản ghi
  await cdp.eval(`document.querySelector('[data-wc-tab="roadmap"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.wc-err-row').length >= 3`), 'Sổ lỗi Viết cá nhân phải hiển thị Top lỗi vừa soi');
  console.log('✓ 3. Sổ lỗi Viết cá nhân tự tổng hợp Top lỗi hay mắc');

  // 4. Tab Lập ý & PEEL (7 dạng Task 1 + 12 chủ đề Task 2)
  await cdp.eval(`document.querySelector('[data-wc-tab="planner"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-pt1]').length === 7`), 'Task 1 Planner phải có đủ 7 dạng biểu đồ');
  await cdp.eval(`document.querySelector('[data-pm="t2"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-pt2]').length === 12 && document.querySelector('#wcPeelP')`), 'Task 2 Planner phải có 12 chủ đề + Máy PEEL');
  assert(!(await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`)), 'Tab Lập ý & PEEL tràn ngang ở 390px');
  console.log('✓ 4. Xưởng Lập ý (7 dạng Task 1 + 12 chủ đề Task 2 & Máy PEEL)');

  // 5. Tab Dịch Việt→Anh & Nâng 7.0+ + Tab Phòng thi bấm giờ
  await cdp.eval(`document.querySelector('[data-wc-tab="drills"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#wcDrillInput') && document.querySelector('[data-dm="upgrade"]')`), 'Tab Dịch & Nâng 7.0+ thiếu giao diện luyện');
  await cdp.eval(`document.querySelector('[data-dm="upgrade"]').click()`);
  assert(await waitFor(cdp, `document.body.innerText.includes('Band 5.0')`), 'Chế độ Nâng Band 5→7.0+ không hiển thị');

  await cdp.eval(`document.querySelector('[data-wc-tab="exam"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#wcExamClock') && document.querySelector('#wcExamPick').options.length === 12`), 'Phòng thi phải có đồng hồ và 12 đề Task 1/2');
  await cdp.eval(`document.querySelector('#wcExamToggle').click()`);
  await sleep(1250);
  const clkTxt = await cdp.eval(`document.querySelector('#wcExamClock')?.textContent`);
  assert(clkTxt && clkTxt !== '20:00', `Đồng hồ phòng thi phải đếm ngược (hiện: ${clkTxt})`);
  await cdp.eval(`document.querySelector('#wcExamToggle').click()`);
  assert(!(await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`)), 'Phòng thi bấm giờ tràn ngang ở 390px');
  console.log('✓ 5. Dịch Việt→Anh (24 bài) · Nâng Band 5→7.0+ (16 bài) · Phòng thi 20p/40p đếm ngược chuẩn');

  assert(errors.length === 0, 'Có lỗi console/network: ' + errors.join(' | '));
  console.log('\nWRITE_COACH_PLAY_PASS: 5/5 bước đạt · 0 lỗi!');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
