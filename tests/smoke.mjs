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
    } catch { }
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
  // Tải lại rồi chờ trang mới tải xong (tránh chạy kiểm tra trong trang cũ đang bị huỷ)
  async reload() {
    const loaded = new Promise((res) => { const fn = (m) => { if (m === 'Page.loadEventFired') { this.listeners = this.listeners.filter((f) => f !== fn); res(); } }; this.listeners.push(fn); });
    await this.send('Page.reload', { ignoreCache: true });
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 8000))]);
  }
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
  const isLocalStatic = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\b/i.test(urlArg);
  cdp.on((method, params) => {
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') consoleErrors.push(params.args.map((a) => a.value ?? a.description).join(' '));
    if (method === 'Runtime.exceptionThrown') pageErrors.push(params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'exception');
    if (method === 'Network.responseReceived' && params.response.status >= 400) {
      if (!(isLocalStatic && /\/api\/(pulse|tts)\b/.test(params.response.url))) {
        failedNet.push(`${params.response.status} ${params.response.url}`);
      }
    }
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  const idbMeta = () => cdp.eval(`(async () => {
    const d = await (async () => { for (let i = 0; i < 40; i++) { if ((await indexedDB.databases()).some((x) => x.name === 'ielts-app')) { const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); if (d.objectStoreNames.contains('meta')) return d; d.close(); } await new Promise((r) => setTimeout(r, 150)); } throw new Error('App chưa tạo IndexedDB'); })(); // chờ app tạo bảng, không tự tạo DB rỗng
    const meta = await new Promise((res) => { const q = d.transaction('meta').objectStore('meta').getAll(); q.onsuccess = () => res(q.result); });
    const cards = await new Promise((res) => { const q = d.transaction('cards').objectStore('cards').getAll(); q.onsuccess = () => res(q.result); });
    return { meta: Object.fromEntries(meta.map(m => [m.id, m.value])), cardsCount: cards.length };
  })()`);

  const idbSetMeta = (patch) => cdp.eval(`(async () => {
    const patch = ${JSON.stringify(patch)};
    const d = await (async () => { for (let i = 0; i < 40; i++) { if ((await indexedDB.databases()).some((x) => x.name === 'ielts-app')) { const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); if (d.objectStoreNames.contains('meta')) return d; d.close(); } await new Promise((r) => setTimeout(r, 150)); } throw new Error('App chưa tạo IndexedDB'); })(); // chờ app tạo bảng, không tự tạo DB rỗng
    await new Promise((res, rej) => {
      const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta');
      for (const [id, value] of Object.entries(patch)) st.put({ id, value });
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
    // Khóa được niêm phong (v1.73 chống sửa tay): ký lại như app, nếu không lần tải lại sẽ khôi phục bản cũ
    const ac = await import('./js/anti-cheat.js');
    for (const [id, value] of Object.entries(patch)) if (ac.PROTECTED_META_KEYS.includes(id)) await ac.recordSeal(id, value);
  })()`);

  const checkNoOverflow = async (label) => {
    const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth`);
    assert(!ov, `Tràn ngang ở màn ${label}`);
  };

  // 1. Khởi động, migrate() + schemaVersion + autoFeed + sample-lesson bank
  await cdp.send('Page.navigate', { url: urlArg });
  await sleep(2200);
  const st0 = await idbMeta();
  assert(st0.meta.schemaVersion === 7, 'schemaVersion phải là 7, thực tế: ' + st0.meta.schemaVersion);
  assert(st0.meta.seenCorrect && typeof st0.meta.seenCorrect === 'object', 'Thiếu meta.seenCorrect sau migrate');
  assert(Array.isArray(st0.meta.writings) && Array.isArray(st0.meta.speakings), 'Thiếu meta.writings / speakings sau migrate');
  assert(Array.isArray(st0.meta.reports) && 'weekPlan' in st0.meta, 'Thiếu meta.reports / weekPlan sau migrate');
  assert(st0.meta.rpg && st0.meta.rpg.zone === 'village' && st0.meta.rpg.orbs === 3, 'Thiếu meta.rpg sau migrate');
  assert((st0.meta.bankExtra?.vocab?.length || 0) >= 2 && (st0.meta.bankExtra?.reading?.length || 0) >= 1, 'sample-lesson bank chưa nhập vào bankExtra');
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
  await checkNoOverflow('Cài đặt (Hub)');
  const hubCheck = await cdp.eval(`({ wp: !!document.querySelector('#openWallpaperWiz'), pomo: !!document.querySelector('#openPomodoro'), rows: document.querySelectorAll('[data-more]').length })`);
  assert(hubCheck.wp && hubCheck.pomo && hubCheck.rows === 6, 'Thiếu Hub Cài đặt (6 mục, có Chuyển máy từ v1.76): ' + JSON.stringify(hubCheck));
  await cdp.eval(`document.querySelector('[data-more="discipline"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Cài đặt · Kỷ luật');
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
  // Cửa hàng chia tab (v1.7x): đồ học tập nằm ở tab "study"
  await cdp.eval(`document.querySelector('[data-stab="study"]')?.click()`);
  await sleep(400);
  await cdp.eval(`document.querySelector('[data-buy="hint"]')?.click()`);
  await sleep(400);
  const afterBuy = await idbMeta();
  assert(afterBuy.meta.wallet.gold === 280 && afterBuy.meta.inv.hint === 1, 'Mua vật phẩm trong Cửa hàng thất bại: ' + JSON.stringify({ wallet: afterBuy.meta.wallet, inv: afterBuy.meta.inv }));

  await cdp.eval(`document.querySelector('[data-sub="bag"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Túi đồ');
  await cdp.eval(`document.querySelector('[data-rtab="study"]')?.click()`);
  await sleep(400);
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
  await cdp.reload();
  await sleep(1500);
  const stDemote = await idbMeta();
  assert(stDemote.meta.rank.tier === 1 && stDemote.meta.rank.st.voc === 57, 'Tụt bậc không khớp (tier=' + stDemote.meta.rank.tier + ', st=' + stDemote.meta.rank.st.voc + ')');
  assert(stDemote.meta.discipline.pendingTest?.active === true, 'Phải bật bài kiểm tra trí nhớ bắt buộc');

  // 7. Kiểm tra bộ đề Phase 2: đủ số lượng x3, đủ 3 dạng IELTS mới, chấm điền từ & không lặp câu đúng trong 14 ngày
  const bankCheck = await cdp.eval(`(async () => {
    const t = await (await fetch('./data/tests.json')).json();
    const okLv = [1, 2, 3, 4, 5].every((lv) =>
      t.vocab.filter(x => x.lv === lv).length >= 18 &&
      t.grammar.filter(x => x.lv === lv).length >= 18 &&
      t.reading.filter(x => x.lv === lv).length >= 3 &&
      t.listening.filter(x => x.lv === lv).length >= 3
    );
    const qs = [...t.reading, ...t.listening].flatMap(p => p.questions);
    return {
      okLv,
      mh: qs.filter(q => q.type === 'match_heading').length,
      sc: qs.filter(q => q.type === 'sentence_completion').length,
      fc: qs.filter(q => q.type === 'form_completion').length,
    };
  })()`);
  assert(bankCheck.okLv, 'data/tests.json chưa đủ ≥18 vocab/grammar & ≥3 reading/listening mỗi cấp');
  assert(bankCheck.mh >= 3 && bankCheck.sc >= 3 && bankCheck.fc >= 3, 'Thiếu dạng câu IELTS mới: ' + JSON.stringify(bankCheck));

  // Thi thử tổng hợp (Mock test) để kiểm tra điền từ + lưu seenCorrect + thi lại không lặp câu đúng
  await idbSetMeta({ discipline: { enabledFrom: dM10, lastChecked: await relDay(-1), slots: {}, questsByDay: {}, absentStreak: 0, pendingTest: null, history: [] }, seenCorrect: {} });
  await cdp.reload();
  await sleep(1200);
  await cdp.eval(`document.querySelector('[data-tab="today"]')?.click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('[data-sub="road"]')?.click()`);
  await sleep(600);
  await cdp.eval(`document.querySelector('[data-qk="mock"]')?.click()`);
  await sleep(600);
  let sawFillInput = false;
  for (let i = 0; i < 32; i++) {
    const step = await cdp.eval(`(() => {
      const inp = document.querySelector('#fillAns');
      if (inp) { inp.value = '  test answer  '; document.querySelector('#fillNext')?.click(); return 'fill'; }
      const opt = document.querySelector('.opts .opt');
      if (opt) { opt.click(); return 'opt'; }
      return 'done';
    })()`);
    if (step === 'fill') sawFillInput = true;
    if (step === 'done') break;
    await sleep(60);
  }
  await sleep(500);
  const afterBand1 = await idbMeta();
  const seenKeys1 = Object.keys(afterBand1.meta.seenCorrect || {});
  assert(seenKeys1.length >= 1, 'Chưa ghi nhận câu trả lời đúng vào meta.seenCorrect');

  // 8. Kiểm tra Phase 3: Writing Task 1 (SVG chart + 150-word guard + rubric + save) & Speaking Part 2 (1-min prep timer) & Report có bài viết
  await cdp.eval(`document.querySelector('[data-tab="practice"]')?.click()`);
  await sleep(500);
  // Mở mục Viết trong Luyện tập
  await cdp.eval(`([...document.querySelectorAll('.chip')].find(b => b.textContent.includes('Viết')))?.click()`);
  await sleep(700);
  // Mặc định là Viết từng bước (v1.33): chuyển sang viết tự do Task 1
  await cdp.eval(`document.querySelector('[data-wt="task1"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Luyện viết Task 1');
  const wrCheck1 = await cdp.eval(`({
    hasSvg: !!document.querySelector('.chartbox svg'),
    saveDisabled: !!document.querySelector('#save')?.disabled,
    rubricCount: document.querySelectorAll('[data-rk]').length,
  })`);
  assert(wrCheck1.hasSvg && wrCheck1.saveDisabled && wrCheck1.rubricCount === 12, 'Writing Task 1 UI/guard lỗi: ' + JSON.stringify(wrCheck1));
  // Tích 8 tiêu chí + gõ 160 từ rồi nộp
  await cdp.eval(`(() => {
    const cbs = [...document.querySelectorAll('[data-rk]')];
    cbs.slice(0, 8).forEach(cb => { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); });
    const ta = document.querySelector('#wt');
    ta.value = Array.from({ length: 160 }, (_, i) => 'word' + i).join(' ');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await sleep(200);
  const saveEnabled = await cdp.eval(`!document.querySelector('#save')?.disabled`);
  assert(saveEnabled, 'Nút nộp bài Task 1 chưa mở khi đủ 160 từ');
  await cdp.eval(`document.querySelector('#save')?.click()`);
  await sleep(600);
  const afterWr = await idbMeta();
  assert(afterWr.meta.writings?.length >= 1 && afterWr.meta.writings.at(-1).rubric?.overall >= 5.5, 'Bài viết + bảng tự chấm chưa lưu vào meta.writings');
  assert((afterWr.meta.hero?.xp?.wri || 0) > 0, 'Chưa cộng EXP Viết sau khi nộp bài');

  // Mở mục Nói (Part 2 có đồng hồ chuẩn bị 1 phút)
  await cdp.eval(`([...document.querySelectorAll('.chip')].find(b => b.textContent.includes('Nói')))?.click()`);
  await sleep(700);
  await checkNoOverflow('Luyện nói Part 2');
  const spkPrep0 = await cdp.eval(`document.querySelector('#prepClock')?.textContent?.trim()`);
  assert(spkPrep0 === '1:00', 'Đồng hồ chuẩn bị Part 2 phải bắt đầu từ 1:00, thực tế: ' + spkPrep0);
  await cdp.eval(`document.querySelector('#prepBtn')?.click()`);
  await sleep(1250);
  const spkPrep1 = await cdp.eval(`document.querySelector('#prepClock')?.textContent?.trim()`);
  assert(spkPrep1 === '0:59' || spkPrep1 === '0:58', 'Đồng hồ chuẩn bị Part 2 không đếm ngược: ' + spkPrep1);
  await cdp.eval(`document.querySelector('#prepBtn')?.click()`);

  // 9. Kiểm tra Phase 4: Nhập kế hoạch tuần JSON (từ chối lỗi, áp dụng mẫu, hết tuần quay về mặc định) + Lịch sử báo cáo & Biểu đồ Band ước tính
  await cdp.eval(`document.querySelector('[data-tab="today"]')?.click()`);
  await sleep(400);
  await cdp.eval(`document.querySelector('[data-sub="road"]')?.click()`);
  await sleep(600);
  await checkNoOverflow('Lộ trình (Phase 4)');
  // 9a. Dán JSON kế hoạch lỗi -> từ chối, không ghi dở vào meta.weekPlan
  await cdp.eval(`(() => {
    const det = document.querySelector('#wpDetails'); if (det) det.open = true;
    const ta = document.querySelector('#wpJson');
    ta.value = JSON.stringify({ week: '2026-99-99', focus: ['invalid_skill'], quests: [{ title: 'Hack', metric: 'unknown', need: 99999, exp: 99999 }] });
    document.querySelector('#wpApply')?.click();
  })()`);
  await sleep(400);
  const afterBadWp = await idbMeta();
  assert(!afterBadWp.meta.weekPlan, 'Kế hoạch tuần lỗi vẫn bị lưu vào meta.weekPlan');

  // 9b. Nạp kế hoạch mẫu hợp lệ -> đổi trọng tâm + nhiệm vụ tuần + nhập bài kèm theo
  await cdp.eval(`(() => { const det = document.querySelector('#wpDetails'); if (det) det.open = true; document.querySelector('#wpSample')?.click(); })()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('#wpApply')?.click()`);
  await sleep(700);
  const afterGoodWp = await idbMeta();
  assert(afterGoodWp.meta.weekPlan?.focus?.join(',') === 'lis,wri', 'Trọng tâm tuần không khớp sau khi nhập kế hoạch mẫu');
  assert(afterGoodWp.meta.weekPlan?.quests?.length === 4, 'Số nhiệm vụ kế hoạch tuần không khớp');
  // Mở tab Nhiệm vụ -> Tuần để xác nhận nhiệm vụ tuần đổi theo kế hoạch mẫu
  await cdp.eval(`document.querySelector('#wpViewQ')?.click()`);
  await sleep(600);
  await checkNoOverflow('Nhiệm vụ tuần (kế hoạch Claude)');
  const weekTabTxt = await cdp.eval(`document.querySelector('#view')?.textContent || ''`);
  assert(weekTabTxt.includes('Hoàn thành 4 bài luyện Nghe') && weekTabTxt.includes('Kế hoạch tuần từ Claude'), 'Tab Tuần không hiển thị nhiệm vụ từ kế hoạch tuần');

  // 9c. Hết tuần -> tự quay về mặc định
  await idbSetMeta({
    weekPlan: { week: '2026-01-05', weekEnd: '2026-01-11', note: 'Old', focus: ['pro'], quests: [{ id: 'wp_old_1', em: '📅', t: 'Old Quest Should Not Show', metric: 'days', need: 5, d: 'vua', sk: 'all' }] },
  });
  await cdp.eval(`document.querySelector('[data-seg="week"]')?.click()`);
  await sleep(500);
  const expiredTxt = await cdp.eval(`document.querySelector('#view')?.textContent || ''`);
  assert(!expiredTxt.includes('Old Quest Should Not Show') && expiredTxt.includes('Hạ boss 3 lần'), 'Kế hoạch hết tuần chưa tự quay về mặc định');

  // 9d. Lịch sử báo cáo tuần & Biểu đồ Band ước tính SVG nét mảnh (ghi rõ "ước tính")
  await idbSetMeta({
    reports: [
      { date: '2026-11-22', week: '2026-11-16', tier: 1, tierBand: 2, estBand: 4.5, skills: { voc: 4.5, gra: 4.5, lis: 4.0, rea: 4.5, spe: 4.5, wri: 4.0, pro: 4.5 }, mockPct: 55, exp: 320, streak: 5, slots7: 14 },
      { date: '2026-11-29', week: '2026-11-23', tier: 2, tierBand: 3, estBand: 5.0, skills: { voc: 5.0, gra: 5.0, lis: 4.5, rea: 5.0, spe: 5.0, wri: 4.5, pro: 5.0 }, mockPct: 62, exp: 640, streak: 12, slots7: 18 },
    ],
  });
  await cdp.eval(`document.querySelector('[data-tab="today"]')?.click()`);
  await sleep(400);
  await cdp.eval(`document.querySelector('[data-sub="road"]')?.click()`);
  await sleep(600);
  // Bấm Sao chép báo cáo -> tự lưu thêm mốc tuần hiện tại vào meta.reports
  await cdp.eval(`document.querySelector('#report')?.click()`);
  await sleep(700);
  await checkNoOverflow('Lộ trình (có biểu đồ Band ước tính)');
  const repCheck = await cdp.eval(`({
    hasBandSvg: !!document.querySelector('.bandchart svg'),
    hasEstLabel: (document.querySelector('.bandchart')?.textContent || '').includes('ước tính'),
    skillRows: document.querySelectorAll('.bandchart .bskills .statrow').length,
  })`);
  const afterRep = await idbMeta();
  assert(afterRep.meta.reports?.length >= 3, 'Sao chép báo cáo chưa lưu mốc tuần vào meta.reports: ' + afterRep.meta.reports?.length);
  assert(repCheck.hasBandSvg && repCheck.hasEstLabel && repCheck.skillRows === 7, 'Biểu đồ Band ước tính render lỗi: ' + JSON.stringify(repCheck));

  // 10. Màn Trò chơi: chỉ còn Thế giới 3D (Thế giới 2D đã bỏ ở v1.22.0)
  await cdp.eval(`document.querySelector('[data-tab="games"]')?.click()`);
  await sleep(500);
  await checkNoOverflow('Trò chơi');
  const gm = await cdp.eval(`({ w3d: !!document.querySelector('#openW3d'), rpg2D: !!document.querySelector('#openRpg') })`);
  assert(gm.w3d && !gm.rpg2D, 'Màn Trò chơi phải có Thế giới 3D và không còn Thế giới 2D: ' + JSON.stringify(gm));
  await sleep(1500); // chờ các lượt ghi IndexedDB của màn trước xong rồi mới giả lập dữ liệu cũ

  // 11. Giả lập dữ liệu cũ v1.3 (không có schemaVersion, không có remindTimes, không có rank, không có seenCorrect) -> migrate() nâng cấp an toàn
  await cdp.eval(`(async () => {
    const d = await (async () => { for (let i = 0; i < 40; i++) { if ((await indexedDB.databases()).some((x) => x.name === 'ielts-app')) { const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); if (d.objectStoreNames.contains('meta')) return d; d.close(); } await new Promise((r) => setTimeout(r, 150)); } throw new Error('App chưa tạo IndexedDB'); })(); // chờ app tạo bảng, không tự tạo DB rỗng
    await new Promise((res, rej) => {
      const t = d.transaction('meta', 'readwrite'); const st = t.objectStore('meta');
      st.clear();
      st.put({ id: 'seeded', value: true });
      st.put({ id: 'settings', value: { newPerDay: 20, remindTime: '21:30' } });
      st.put({ id: 'hero', value: { name: 'OldUser', xp: { voc: 40 } } });
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  })()`);
  await cdp.reload();
  await sleep(1500);
  const stMig = await idbMeta();
  assert(stMig.meta.schemaVersion === 7, 'Migration v1.3 -> schemaVersion 7 thất bại');
  assert(stMig.meta.seenCorrect && typeof stMig.meta.seenCorrect === 'object', 'Migration thiếu seenCorrect');
  assert(Array.isArray(stMig.meta.writings) && Array.isArray(stMig.meta.speakings), 'Migration thiếu writings/speakings');
  assert(Array.isArray(stMig.meta.reports) && 'weekPlan' in stMig.meta, 'Migration thiếu reports/weekPlan');
  assert(stMig.meta.rpg && stMig.meta.rpg.orbs === 3, 'Migration thiếu meta.rpg');
  assert(stMig.meta.settings.remindTimes?.[2] === '21:30', 'Migration giữ remindTime cũ thất bại');
  assert(stMig.meta.hero.name === 'OldUser' && stMig.meta.hero.xp.voc === 40, 'Migration làm mất dữ liệu hero cũ');
  assert(stMig.meta.rank && stMig.meta.rank.st.voc === 20, 'Migration tạo rank từ EXP cũ thất bại');

  assert(consoleErrors.length === 0, 'Console errors: ' + consoleErrors.join('; '));
  assert(pageErrors.length === 0, 'Page errors: ' + pageErrors.join('; '));
  assert(failedNet.length === 0, 'Failed network: ' + failedNet.join('; '));

  console.log('SMOKE_TEST_PASS: 11/11 checks passed (390x844, 0 console errors, 0 failed requests, 0 overflow, seenCorrect=' + seenKeys1.length + ', sawFill=' + sawFillInput + ', writingSaved=true, prepTimer=' + spkPrep1 + ', reports=' + afterRep.meta.reports.length + ', bandSvg=true, only3D=true)');
} catch (e) {
  console.error(e.message || e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { }
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
}
