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
    if (m === 'Network.responseReceived' && p.response.status >= 400 && !/\/api\/(pulse|tts|dict)\b|api\.dictionaryapi\.dev\/api\/v2\/entries\//.test(p.response.url)) {
      errors.push(`NET ${p.response.status}: ${p.response.url}`);
    }
  });
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  await cdp.send('Page.navigate', { url: urlArg });
  const booted = await waitFor(cdp, `document.querySelector('#tdStudyNow')`, 10000);
  assert(booted, 'Trang Hôm nay không hiển thị nút #tdStudyNow | ' + errors.join(' ; '));

  // Test 1: Nút Hôm nay là "Khởi động học từ vựng ngay!", không còn nút Band 4–5 ở Hôm nay/Trò chơi, nằm gọn ở Kho bài
  const todayBtnText = await cdp.eval(`document.querySelector('#tdStudyNow')?.textContent?.trim()`);
  const hasOldTodayBandBtn = await cdp.eval(`Boolean(document.querySelector('#openSprintToday'))`);
  assert(todayBtnText.includes('Khởi động học từ vựng ngay!'), `Nút Hôm nay sai nhãn: ${todayBtnText}`);
  assert(!hasOldTodayBandBtn, 'Phải gỡ nút #openSprintToday khỏi trang Hôm nay');
  await cdp.eval(`document.querySelector('.tabs button[data-tab="games"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#openW3d')`, 4000), 'Tab Trò chơi không tải');
  const inGames = await cdp.eval(`Boolean(document.querySelector('#openSprint') || document.querySelector('#openBand45Lib'))`);
  assert(!inGames, 'Banner Band 4–5 không được nằm trong tab Trò chơi');
  await cdp.eval(`document.querySelector('.tabs button[data-tab="library"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#openBand45Lib')`, 4000), 'Tab Kho bài phải có banner #openBand45Lib');
  console.log('✓ 1. Nút Hôm nay:', todayBtnText, '· Band 4–5 nằm duy nhất ở Kho bài');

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

  // Mở Khóa học Band 4–5 từ tab Kho bài
  await cdp.eval(`document.querySelector('#openBand45Lib').click()`);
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
  await cdp.eval(`document.querySelector('[data-utab="workbook"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('.wb-practice input')`), 'Thiếu phiếu Workbook');
  const practice = await cdp.eval(`(() => {
    const root = document.querySelector('#b45Workbook');
    const find = s => root.querySelector(s);
    const [one,two] = root.querySelectorAll('.wb-practice input');
    one.value = 'E, D, A';
    two.value = '9';
    for (const field of [one,two]) field.dispatchEvent(new Event('input',{bubbles:true}));
    find('.wb-practice button').click();
    const score = find('.wb-practice [role=status]').textContent;
    const overflow = document.documentElement.scrollWidth > innerWidth + 2;
    find('[data-next]').click();
    const open = root.querySelectorAll('.wb-practice textarea').length;
    find('[data-prev]').click();
    return {score,overflow,open,saved:find('.wb-practice input').value};
  })()`);
  assert(practice.score.includes('Đúng 1/19 · Sai 1 · Trống 17') && !practice.overflow &&
    practice.open === 2 && practice.saved === 'E, D, A', JSON.stringify(practice));
  const failedPages = await cdp.eval(`(async () => {
    const {mountPractice,exercises} = await import('./js/wb45-practice.js');
    const board = document.createElement('div');
    board.className = 'wb-practice';
    document.querySelector('#b45Workbook').append(board);
    const failed = [];
    for (const [page, groups] of Object.entries(exercises)) {
      mountPractice(board, page, []);
      const fields = [...board.querySelectorAll('input,select,textarea')];
      const answers = groups.flatMap(g => g[1].split('|'));
      fields.forEach((field,i) => {
        const answer = answers[i].split('/')[0].replaceAll('~', ', ');
        field.value = field.tagName === 'SELECT'
          ? [...field.options].find(o => o.value.toLowerCase() === answer.toLowerCase())?.value : answer;
      });
      board.querySelector('button').click();
      if (fields.length !== answers.length || board.querySelector('[aria-invalid=true]') ||
        document.documentElement.scrollWidth > innerWidth + 2) failed.push(page);
    }
    board.remove();
    return failed;
  })()`);
  assert(!failedPages.length, 'Workbook trang lỗi ' + failedPages.join(', '));
  console.log('✓ Workbook 60 trang · lưu nháp, chấm điểm, hiển thị trên điện thoại');
  await cdp.eval(`document.querySelector('[data-utab="vocab"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45StartFc')`), 'Không quay lại từ Workbook');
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

  // Test 7 (v1.92 → v3.26): Toàn bộ 10/10 Units có đủ 7 mục (Từ vựng · Ngữ pháp · Đọc · Nghe · Viết · Nói · Boss) + IELTS Practice Test
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  for (let n = 1; n <= 10; n++) {
    const id = 'u' + String(n).padStart(2, '0');
    const pills = await cdp.eval(`document.querySelectorAll('[data-open-unit="${id}"] .b45-pill').length`);
    assert(pills === 7, `Hub ${id} phải có đủ 7 mục (hiện ${pills})`);
  }
  await cdp.eval(`document.querySelector('[data-open-unit="u01"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="reading"]') && document.querySelector('[data-utab="listening"]')`, 4000), 'Unit 1 thiếu tab Đọc/Nghe');
  await cdp.eval(`document.querySelector('[data-utab="reading"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage').length === 2 && document.querySelector('#b45RlSubmit')`, 3000), 'Bài đọc Unit 1 phải có 2 bài đọc chuẩn sách');
  // Trả lời đúng hết theo dữ liệu u01, nộp bài → 11/11
  const rAns = await cdp.eval(`fetch('./data/band45/u01.json').then(r=>r.json()).then(d=>d.lesson.reading.passages.flatMap(p=>p.questions).map(q=>q.options?{o:q.answer}:{t:q.answer}))`);
  for (let i = 0; i < rAns.length; i++) {
    const a = rAns[i];
    if (a.o !== undefined) await cdp.eval(`document.querySelector('button[data-rq="${i}"][data-ro="${a.o}"]').click()`);
    else await cdp.eval(`(()=>{const el=document.querySelector('input[data-rq="${i}"]');el.value=${JSON.stringify(a.t)};el.dispatchEvent(new Event('input'))})()`);
  }
  await cdp.eval(`document.querySelector('#b45RlSubmit').click()`);
  assert(await waitFor(cdp, `document.body.innerText.includes('Kết quả: ${rAns.length}/${rAns.length}')`, 4000), `Bài đọc đúng hết phải ra ${rAns.length}/${rAns.length}`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="reading"]').classList.contains('done')`, 3000), 'Tab Đọc phải đánh dấu xong');
  // Nghe: 3 audio MP3 gốc (warm-up 1, warm-up 2, main), lời bài ẩn trước khi bấm Hiện
  await cdp.eval(`document.querySelector('[data-utab="listening"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('audio[data-raudio]').length === 3 && !document.querySelector('.passage')`, 3000), 'Bài nghe Unit 1 phải có 3 audio MP3 gốc, lời ẩn');
  await cdp.eval(`document.querySelector('[data-rtog="2"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage').length === 1`, 3000), 'Bấm Hiện phải hiện lời phần nghe chính');
  const ov7 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov7, 'Tab Nghe Unit 1 bị tràn ngang ở 390px');
  console.log(`✓ 7. Đủ 10/10 Units 6 mục · Unit 1 Đọc (${rAns.length}/${rAns.length}) & Nghe (3 audio MP3 gốc, ẩn/hiện transcript)`);

  // Test 8: Kiểm tra sơ đồ Unit 3, bản đồ Sở thú Unit 5 & IELTS Practice Test (4 Sections Listening + 3 Passages Reading)
  await cdp.eval(`document.querySelector('#b45BackHub').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45OpenPt')`, 3000), 'Hub thiếu thẻ IELTS Practice Test');
  await cdp.eval(`document.querySelector('[data-open-unit="u05"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="listening"]')`, 3000), 'Unit 5 thiếu tab Nghe');
  await cdp.eval(`document.querySelector('[data-utab="listening"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('img[src*="u05-zoo-map.webp"]') && document.querySelectorAll('audio[data-raudio]').length === 2`, 3000), 'Unit 5 Nghe thiếu bản đồ Sở thú WebP hoặc 2 audio');
  await cdp.eval(`document.querySelector('img[src*="u05-zoo-map.webp"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('.b45-lightbox')`, 2000), 'Chạm ảnh bản đồ không mở lightbox phóng to');
  await cdp.eval(`document.querySelector('#b45LbClose').click()`);
  await cdp.eval(`document.querySelector('#b45BackHub').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45OpenPt')`, 3000), 'Không về Hub từ Unit 5');
  await cdp.eval(`document.querySelector('#b45OpenPt').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('audio[data-raudio]').length === 4`, 4000), 'Practice Test Listening phải có đủ 4 audio Sections: ' + JSON.stringify(await cdp.eval(`({ audio: document.querySelectorAll('audio').length, raudio: document.querySelectorAll('audio[data-raudio]').length, txt: (document.querySelector('#view')?.innerText || '').slice(0, 200) })`)) + ' | errors: ' + errors.join(' ; '));
  await cdp.eval(`document.querySelector('[data-pttab="reading"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage').length === 3`, 4000), 'Practice Test Reading phải có đủ 3 Passages');
  const ov8 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(ov8 === false, 'Practice Test bị tràn ngang ở 390px');
  console.log('✓ 8. Bản đồ Sở thú Unit 5 + Lightbox phóng to + IELTS Practice Test (4 Listening + 3 Reading) & 0 tràn ngang');

  // Test 9 (v3.25.0): Tra từ chạm-là-hiện trên toàn bộ nội dung Band 4–5 + Chế độ thi
  // 9a. Practice Test Reading (đang mở sẵn ở cuối Test 8)
  assert(await waitFor(cdp, `document.querySelectorAll('.passage .tw').length > 20`, 3000), 'Practice Test Reading thiếu .tw tra từ');
  await cdp.eval(`document.querySelector('.passage .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Practice Test Reading chạm từ không mở popup tra từ');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);

  // 9b. Writing Reference (Checklist tab đang mở sẵn từ Test 3, sau đó chuyển qua Useful Language)
  await cdp.eval(`document.querySelector('#b45PtBack').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45OpenRef')`, 3000), 'Không về Hub để thử Writing Ref');
  await cdp.eval(`document.querySelector('#b45OpenRef').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-reftab="lang"]')`, 4000), 'Writing Ref không mở');
  await cdp.eval(`document.querySelector('[data-reftab="lang"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.b45-phr-main .tw').length > 10`, 4000), 'Writing Ref thiếu .tw');
  await cdp.eval(`document.querySelector('.b45-phr-main .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Writing Ref chạm từ không mở popup');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);
  await cdp.eval(`document.querySelector('#refBack').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-open-unit="u01"]')`, 3000), 'Không về Hub từ Writing Ref');

  // 9c. Unit 1 Grammar (.vp-w popup có Lưu thẻ + Từ điển, và .b45-rex .tw popup)
  await cdp.eval(`document.querySelector('[data-open-unit="u01"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="grammar"]')`, 3000), 'Không mở được Unit 1');
  await cdp.eval(`document.querySelector('[data-utab="grammar"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('.b45-rex .tw')`, 3000), 'Grammar thiếu .tw');
  await cdp.eval(`document.querySelector('.b45-rex .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Grammar chạm .tw không mở popup');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);
  const hasVpW = await cdp.eval(`Boolean(document.querySelector('.b45-rex .vp-w'))`);
  if (hasVpW) {
    await cdp.eval(`document.querySelector('.b45-rex .vp-w').click()`);
    assert(await waitFor(cdp, `document.querySelector('.vp-pop [data-vpsave]') && document.querySelector('.vp-pop [data-vpdict]')`, 3000), '.vp-pop thiếu nút Lưu thẻ ôn hoặc Từ điển');
    await cdp.eval(`document.querySelector('.vp-pop [data-vpclose]')?.click()`);
  }

  // 9d. Unit 1 Reading + Chế độ thi tắt tra từ
  await cdp.eval(`document.querySelector('[data-utab="reading"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage .tw').length > 10 && document.querySelector('#b45ExamLock')`, 3000), 'Unit 1 Reading thiếu .tw hoặc nút #b45ExamLock');
  await cdp.eval(`document.querySelector('.passage .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Unit 1 Reading chạm .tw không mở popup');
  await cdp.eval(`document.querySelector('#b45ExamLock').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage .tw').length === 0`, 3000), 'Bật Chế độ thi phải ẩn toàn bộ .tw trong bài đọc');
  await cdp.eval(`document.querySelector('#b45ExamLock').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage .tw').length > 10`, 3000), 'Tắt Chế độ thi phải bật lại .tw');

  // 9e. Unit 1 Listening transcript
  await cdp.eval(`document.querySelector('[data-utab="listening"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-rtog="2"]')`, 3000), 'Unit 1 Listening thiếu nút hiện lời');
  await cdp.eval(`document.querySelector('[data-rtog="2"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('.passage .tw').length > 10`, 3000), 'Unit 1 Listening transcript thiếu .tw');
  await cdp.eval(`document.querySelector('.passage .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Unit 1 Listening chạm .tw không mở popup');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);

  // 9f. Unit 1 Writing Studio (.b45-hl note có #b45HlDict + .b45-model .tw)
  await cdp.eval(`document.querySelector('[data-utab="writing"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45ToggleModel')`, 3000), 'Unit 1 Writing thiếu nút xem bài mẫu');
  const modelOpen = await cdp.eval(`Boolean(document.querySelector('.b45-model'))`);
  if (!modelOpen) await cdp.eval(`document.querySelector('#b45ToggleModel').click()`);
  assert(await waitFor(cdp, `document.querySelector('.b45-hl') && document.querySelector('.b45-model .tw')`, 3000), 'Bài mẫu thiếu .b45-hl hoặc .tw');
  await cdp.eval(`document.querySelector('.b45-hl').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45HlDict')`, 3000), 'Ghi chú highlight bài mẫu thiếu nút #b45HlDict');
  await cdp.eval(`document.querySelector('.b45-model .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head')`, 4000), 'Bài mẫu chạm .tw không mở popup');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);

  // 9g. Unit 1 Flashcard 4 tầng (chạm .tw không lật ngược thẻ)
  await cdp.eval(`document.querySelector('[data-utab="vocab"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45StartFc')`, 3000), 'Không về được tab Từ vựng');
  await cdp.eval(`document.querySelector('#b45StartFc').click()`);
  assert(await waitFor(cdp, `document.querySelector('#fcFlipBtn')`, 3000), 'Không mở được Flashcard');
  await cdp.eval(`document.querySelector('#fcFlipBtn').click()`);
  assert(await waitFor(cdp, `document.querySelector('#fcGood') && document.querySelector('#fcCard .tw')`, 3000), 'Flashcard sau khi lật thiếu .tw');
  await cdp.eval(`document.querySelector('#fcCard .tw').click()`);
  assert(await waitFor(cdp, `document.querySelector('.tl-pop .tl-head') && document.querySelector('#fcGood')`, 4000), 'Chạm .tw trong Flashcard phải mở popup mà KHÔNG lật ngược thẻ');
  await cdp.eval(`document.querySelector('.tl-pop .tl-x')?.click()`);
  const ov9 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov9, 'Test 9 bị tràn ngang ở 390px');
  console.log('✓ 9. Tra từ toàn bộ Band 4–5 (Practice Test · Writing Ref · Grammar/.vp-pop · Reading + Exam Lock · Listening · Writing Model · Flashcard)');

  // Test 10 (v3.26.0 · Phase 41A–41D): Xưởng Lập Câu, Viết Tự Do PEEL, Song song Task 1/2, Speaking Studio & Reference Hub 4 tab
  await cdp.eval(`document.querySelector('#fcExit').click()`);
  assert(await waitFor(cdp, `document.querySelector('[data-utab="writing"]') && document.querySelector('[data-utab="speaking"]')`, 4000), 'Unit 1 phải có cả tab Viết & tab Nói');
  await cdp.eval(`document.querySelector('[data-utab="writing"]').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-wsub]').length === 4`, 4000), 'Tab Viết phải có đủ 4 sub-tab (Xưởng Câu · Viết Tự Do · Task 1 · Task 2)');
  await cdp.eval(`document.querySelector('[data-wsub="slab"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#slInput') && document.querySelector('#slOpenRef')`, 4000), 'Xưởng Lập Câu phải hiển thị #slInput & #slOpenRef');
  await cdp.eval(`document.querySelector('[data-wsub="free"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#fwDraft') && document.querySelector('#fwSubmit')`, 4000), 'Viết Tự Do PEEL phải hiển thị #fwDraft & #fwSubmit');
  await cdp.eval(`document.querySelector('[data-wsub="companion"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#wcDraft') && document.querySelector('#wcSubmit')`, 4000), 'Task song hành (Task 2 của U1) phải hiển thị #wcDraft & #wcSubmit');
  await cdp.eval(`document.querySelector('[data-utab="speaking"]').click()`);
  assert(await waitFor(cdp, `document.querySelector('#b45SpkOpenRef') && document.querySelectorAll('[data-spk-sub]').length === 4`, 4000), 'Speaking Studio phải có 4 sub-tab & #b45SpkOpenRef');
  await cdp.eval(`document.querySelector('#b45SpkOpenRef').click()`);
  assert(await waitFor(cdp, `document.querySelectorAll('[data-reftab]').length === 4`, 4000), 'Reference Hub phải có đủ 4 tab (Writing · Checklist 7.0+ · Speaking Ref · POS & Lập câu)');
  await cdp.eval(`document.querySelector('[data-reftab="gram"]').click()`);
  assert(await waitFor(cdp, `document.body.innerText.includes('POS Blueprint') && document.body.innerText.includes('Word Formation')`, 4000), 'Language Reference phải hiển thị POS Blueprint & Word Formation');
  const ov10 = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
  assert(!ov10, 'Test 10 (Phase 41 Band 7.0+) bị tràn ngang ở 390px');
  console.log('✓ 10. Phase 41 Band 7.0+ (Xưởng Lập Câu · Viết Tự Do PEEL · Song song Task 1/2 · Speaking Studio · Reference Hub 4 tab · 0 tràn ngang)');

  assert(errors.length === 0, 'Có lỗi console/runtime: ' + errors.join(' | '));
  console.log('\nALL PASS (10/10) · 0 console errors!');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
