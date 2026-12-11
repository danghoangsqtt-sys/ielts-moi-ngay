// Kiểm thử chuyên sâu Phase 20A–20B (v1.67.0): Khóa Ôn Tập Trung Band 4–5 (Full 10 Units + Writing Reference).
// Chạy: node tests/band45.mjs [--url http://127.0.0.1:8080/]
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

const PORT = 9540 + Math.floor(Math.random() * 350);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-b45-'));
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
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
}

async function waitFor(cdp, expr, ms = 6000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await cdp.eval(`Boolean(${expr})`)) return true;
    await sleep(120);
  }
  return false;
}

let ws;
try {
  const wsUrl = await waitForCDP();
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  const errors = [];
  cdp.on((m, p) => {
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push('CONSOLE: ' + p.args.map((a) => a.value ?? a.description).join(' '));
    if (m === 'Runtime.exceptionThrown') errors.push('EXC: ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
    if (m === 'Network.responseReceived' && p.response.status >= 400 && !/\/api\/(pulse|tts|dict)\b/.test(p.response.url)) {
      errors.push(`NET ${p.response.status}: ${p.response.url}`);
    }
  });
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  await cdp.send('Page.navigate', { url: urlArg });
  const booted = await waitFor(cdp, `document.querySelector('#openSprintToday')`, 10000);
  assert(booted, 'Trang Hôm nay không hiển thị nút #openSprintToday');

  // Test 1: Nút Hôm nay, banner ở Kho bài & đã gỡ khỏi Trò chơi
  const todayBtnText = await cdp.eval(`document.querySelector('#openSprintToday')?.textContent?.trim()`);
  assert(todayBtnText.includes('Ôn Band 4–5') && !todayBtnText.includes('U1–4'), `Nút Hôm nay sai nhãn: ${todayBtnText}`);
  await cdp.eval(`document.querySelector('.tabs button[data-tab="games"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#openW3d')`, 4000), 'Tab Trò chơi không tải');
  const inGames = await cdp.eval(`Boolean(document.querySelector('#openSprint') || document.querySelector('#openBand45Lib'))`);
  assert(!inGames, 'Banner Band 4–5 không được nằm trong tab Trò chơi');
  await cdp.eval(`document.querySelector('.tabs button[data-tab="library"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#openBand45Lib')`, 4000), 'Tab Kho bài phải có banner #openBand45Lib');
  await cdp.eval(`document.querySelector('.tabs button[data-tab="today"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#openSprintToday')`, 4000), 'Không quay lại trang Hôm nay');
  console.log('✓ 1. Nút Hôm nay:', todayBtnText, '· Đã chuyển vào Kho bài & gỡ khỏi Trò chơi');

  // Test 2: Di trú tiến độ cũ sprintU14 → band45 không mất dữ liệu
  await cdp.eval(`(async () => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open('ielts-app');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    await new Promise((res, rej) => {
      const tx = db.transaction('meta', 'readwrite');
      tx.objectStore('meta').delete('band45');
      tx.objectStore('meta').put({ id: 'sprintU14', value: { done: { 'u2:vocab': { best: 6, total: 6, pass: true, ts: 1 }, 'u3:boss': { best: 9, total: 10, pass: true, ts: 1 } }, fc: { u1: { access: true } } } });
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    db.close();
  })()`);

  // Mở Khóa học Band 4–5 từ nút Hôm nay
  await cdp.eval(`document.querySelector('#openSprintToday').click()`);
  const hubReady = await waitFor(cdp, `document.querySelectorAll('[data-open-unit]').length === 10`, 6000);
  assert(hubReady, 'Hub Band 4–5 không hiển thị đủ 10 Units');
  const hubInfo = await cdp.eval(`(() => ({
    units: document.querySelectorAll('[data-open-unit]').length,
    ready: document.querySelectorAll('[data-open-unit]:not(.is-soon)').length,
    bossText: document.body.innerText.includes('Boss đã hạ: 1/10'),
    overflow: document.documentElement.scrollWidth > window.innerWidth + 2
  }))()`);
  assert(hubInfo.units === 10 && hubInfo.ready === 10, `Số Unit sai (cần 10/10 sẵn sàng): ${JSON.stringify(hubInfo)}`);
  assert(hubInfo.bossText, 'Tiến độ Boss cũ từ sprintU14 (u3:boss) không được migrate sang band45');
  assert(!hubInfo.overflow, 'Hub Band 4–5 bị tràn ngang trên 390×844');
  console.log('✓ 2. Hub 10 Units + Migrate tiến độ cũ sprintU14 → band45 chuẩn xác');

  // Test 3: Writing Reference Drawer (Useful Language + Checklists)
  await cdp.eval(`document.querySelector('#b45OpenRef').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-copy-phr]').length >= 20`, 4000), 'Writing Reference không nạp đủ cụm Useful Language');
  await cdp.eval(`document.querySelector('[data-reftab="check"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.b45-cklist li').length >= 10`, 3000), 'Writing Reference thiếu Checklist Task 1 & 2');
  await cdp.eval(`document.querySelector('#refBack').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-open-unit]').length === 10`, 3000), 'Không quay lại được Hub từ Writing Ref');
  console.log('✓ 3. Writing Reference (8 nhóm Useful Language + Checklist Task 1/2)');

  // Test 4: Unit 1 Workspace — Từ vựng (Flashcard 4 tầng) & Ngữ pháp (Lý thuyết + Bài tập)
  await cdp.eval(`document.querySelector('[data-open-unit="u01"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45StartFc')`, 4000), 'Không mở được Unit 1');
  await cdp.eval(`document.querySelector('#b45StartFc').click()`);
  assert(await waitFor(cdp, `document.querySelector('#fcFlipBtn')`, 3000), 'Không mở được Flashcard 4 tầng');
  await cdp.eval(`document.querySelector('#fcFlipBtn').click()`);
  assert(await waitFor(cdp, `document.querySelector('#fcGood')`, 3000), 'Lật thẻ Flashcard không hiển thị nút Đã thuộc');
  await cdp.eval(`document.querySelector('#fcExit').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="grammar"]')`, 3000), 'Không thoát Flashcard về Unit 1');

  await cdp.eval(`document.querySelector('[data-utab="grammar"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.b45-theory').length === 2`, 3000), 'Tab Ngữ pháp thiếu 2 khối lý thuyết');
  await cdp.eval(`document.querySelector('#b45RunGram').click()`);
  assert(await waitFor(cdp, `document.querySelector('.sprint-words')`, 3000), 'Không mở được bài tập Sửa lỗi Ngữ pháp');
  await cdp.eval(`document.querySelector('#spExit').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="writing"]')`, 3000), 'Không quay lại Unit 1 từ bài tập');
  console.log('✓ 4. Unit 1 Từ vựng (Flashcard 4 tầng) + Ngữ pháp (Lý thuyết & Sửa lỗi)');

  // Test 5: Unit 1 Writing Studio (SVG Chart + Table + Model Highlight + Local Analyzer + Guard < 150 từ)
  await cdp.eval(`document.querySelector('[data-utab="writing"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('.chartbox svg') && document.querySelector('.sprint-table')`, 3000), 'Tab Viết Unit 1 thiếu biểu đồ SVG hoặc bảng số liệu');
  await cdp.eval(`document.querySelector('#b45ToggleModel').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.b45-hl').length >= 5`, 3000), 'Bài mẫu Unit 1 thiếu cụm highlight tương tác');
  await cdp.eval(`document.querySelector('.b45-hl').click()`);
  assert(await waitFor(cdp, `document.querySelector('.b45-model .callout.blue')`, 3000), 'Chạm highlight bài mẫu không hiện giải thích');
  const wriCheck = await cdp.eval(`(() => {
    const ta = document.querySelector('#b45Draft');
    ta.value = 'The pie chart shows tourism in Nepal in 2008. Overall, Asia and Europe had the highest shares of visitors while Australia had the lowest.';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#b45Analyze').click();
    return {
      submitDisabled: document.querySelector('#b45SubmitWri').disabled,
      hasReport: document.querySelector('#b45Report').innerText.length > 30,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  })()`);
  assert(wriCheck.submitDisabled, 'Nút nộp bài phải khóa khi chưa đủ 150 từ');
  assert(wriCheck.hasReport, 'Phân tích bài viết cục bộ không hiển thị kết quả');
  assert(!wriCheck.overflow, 'Tab Viết Unit 1 bị tràn ngang trên 390×844');
  console.log('✓ 5. Unit 1 Writing Studio (Chart/Table · Highlight · Phân tích cục bộ · Khóa nộp <150 từ)');

  // Test 6: Quét đủ Unit 2 → Unit 10 (kể cả Line Graph U7, Process Diagram U9, đồng bộ SRS U5) trên Tablet 1024×768
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp.eval(`document.querySelector('#b45BackHub').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-open-unit]').length === 10`, 3000), 'Không về được Hub trên Tablet');
  for (const uid of ['u02', 'u03', 'u04', 'u05', 'u06', 'u07', 'u08', 'u09', 'u10']) {
    await cdp.eval(`document.querySelector('[data-open-unit="${uid}"]').click()`);
    assert(await waitFor(cdp, `document.querySelector('#b45StartFc')`, 4000), `Không mở được ${uid}`);
    if (uid === 'u05') {
      // Kiểm tra nút đồng bộ SRS theo từng Unit cho Unit 5–10
      await cdp.eval(`document.querySelector('#b45SyncUnit').click()`);
      assert(await waitFor(cdp, `document.querySelector('#b45SyncUnit')?.textContent?.includes('Đã trong SRS')`, 4000), 'Đồng bộ SRS cho Unit 5 thất bại');
    }
    await cdp.eval(`document.querySelector('[data-utab="grammar"]').click()`);
    assert(await waitFor(cdp, `document.querySelectorAll('.b45-theory').length >= 2`, 3000), `${uid} thiếu lý thuyết Ngữ pháp`);
    await cdp.eval(`document.querySelector('[data-utab="writing"]').click()`);
    assert(await waitFor(cdp, `document.querySelector('#b45ToggleModel')`, 3000), `${uid} thiếu tab Viết`);
    if (uid === 'u07') {
      assert(await waitFor(cdp, `document.querySelector('.chartbox svg polyline')`, 3000), 'Unit 7 thiếu biểu đồ đường Line Graph SVG');
    }
    if (uid === 'u09') {
      assert(await waitFor(cdp, `document.querySelectorAll('.b45-dstep').length === 4`, 3000), 'Unit 9 thiếu sơ đồ quy trình 4 bước Process Diagram');
    }
    await cdp.eval(`document.querySelector('[data-utab="boss"]').click()`);
    assert(await waitFor(cdp, `document.querySelector('#b45StartBoss')`, 3000), `${uid} thiếu tab Boss`);
    const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
    assert(!ov, `${uid} bị tràn ngang trên 1024×768`);
    await cdp.eval(`document.querySelector('#b45BackHub').click()`);
    await waitFor(cdp, `document.querySelectorAll('[data-open-unit]').length === 10`, 3000);
  }
  console.log('✓ 6. Toàn bộ 10 Units (U1–U10) đầy đủ 4 tab, SRS U5, Line Graph U7, Process Diagram U9 & 0 tràn ngang');

  assert(errors.length === 0, 'Có lỗi console/runtime: ' + errors.join(' | '));
  console.log('\nALL PASS (6/6) · 0 console errors!');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
