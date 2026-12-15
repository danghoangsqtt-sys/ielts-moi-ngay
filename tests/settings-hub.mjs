// Kiểm thử chuyên sâu Phase 18 (v1.64.0): Hub Cài đặt 6 nhóm, Hồ sơ/Học tập, Studio Hình nền Từ vựng 6 bước & Pomodoro Lofi dọc (390x844).
// Chạy: node tests/settings-hub.mjs [--url http://127.0.0.1:8080/]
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
].filter(Boolean);

const CHROME = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge'); process.exit(2); }

const PORT = 9340 + Math.floor(Math.random() * 400);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-p18-'));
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
      if (!/\/api\/(pulse|tts)\b/.test(params.response.url)) failedNet.push(`${params.response.status} ${params.response.url}`);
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

  const idbMeta = () => cdp.eval(`(async () => {
    const d = await new Promise((res, rej) => { const r = indexedDB.open('ielts-app'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const out = await new Promise((res, rej) => { const tx = d.transaction('meta'); const req = tx.objectStore('meta').getAll(); req.onsuccess = () => res(Object.fromEntries(req.result.map(x => [x.id, x.value]))); req.onerror = () => rej(req.error); });
    d.close(); return out;
  })()`);

  await cdp.send('Page.navigate', { url: urlArg + '?tab=more' });
  await sleep(2200);
  // Bỏ qua splash/onboarding nếu có
  await cdp.eval(`document.querySelector('.splash-wrap')?.click(); document.querySelector('.onb-wrap .btn.primary')?.click();`);
  await sleep(600);
  await cdp.eval(`document.querySelector('#settingsBtn')?.click()`);
  await sleep(700);

  // 1. Kiểm tra Hub Cài đặt + 5 trang con
  await checkNoOverflow('Hub Cài đặt');
  const hub = await cdp.eval(`({
    profile: !!document.querySelector('#setProfileCard'),
    wp: !!document.querySelector('#openWallpaperWiz'),
    pomo: !!document.querySelector('#openPomodoro'),
    menus: [...document.querySelectorAll('[data-more]')].map(b => b.dataset.more),
  })`);
  assert(hub.profile && hub.wp && hub.pomo && ['sync', 'passive', 'study', 'discipline', 'import', 'backup'].every((k) => hub.menus.includes(k)), 'Hub Cài đặt thiếu phần tử: ' + JSON.stringify(hub));

  for (const sub of hub.menus) {
    await cdp.eval(`document.querySelector('[data-more="${sub}"]')?.click()`);
    await sleep(450);
    await checkNoOverflow('Cài đặt · ' + sub);
    await cdp.eval(`document.querySelector('#backBtn')?.click()`);
    await sleep(350);
  }

  // 2. Kiểm tra Hồ sơ + Cài đặt học mới (study)
  await cdp.eval(`document.querySelector('[data-more="study"]')?.click()`);
  await sleep(500);
  await cdp.eval(`(() => {
    document.querySelector('#profName').value = 'Minh IELTS';
    document.querySelector('#profGoal').value = 'Đạt Band 7.0 trước 10/2027';
    document.querySelector('#saveProfBtn').click();
  })()`);
  await sleep(400);
  await cdp.eval(`document.querySelector('[data-cap="30"]')?.click()`);
  await cdp.eval(`document.querySelector('[data-rate="0.85"]')?.click()`);
  await cdp.eval(`(() => { const cb = document.querySelector('#newEx'); cb.checked = false; cb.dispatchEvent(new Event('change')); })()`);
  await sleep(400);
  const m1 = await idbMeta();
  assert(m1.settings?.profileName === 'Minh IELTS' && m1.settings?.studyGoal?.includes('Band 7.0'), 'Chưa lưu hồ sơ');
  assert(m1.settings?.maxReviewPerDay === 30 && m1.settings?.rate === 0.85 && m1.settings?.newCardExercise === false, 'Chưa lưu cài đặt học mới: ' + JSON.stringify(m1.settings));
  const goldBefore = m1.wallet?.gold || 0;
  const expBefore = Object.values(m1.hero?.xp || {}).reduce((a, b) => a + b, 0);

  // Quay lại Hub kiểm tra tên & mục tiêu hiện đúng
  await cdp.eval(`document.querySelector('#backBtn')?.click()`);
  await sleep(400);
  const profTxt = await cdp.eval(`document.querySelector('#setProfileCard')?.textContent || ''`);
  assert(profTxt.includes('Minh IELTS') && profTxt.includes('Band 7.0'), 'Hub chưa hiện tên & mục tiêu mới');

  // 3. Studio Hình nền Từ vựng 6 bước + Xuất PNG + Tạo nhanh 1 chạm
  await cdp.eval(`document.querySelector('#openWallpaperWiz')?.click()`);
  await sleep(700);
  await checkNoOverflow('Wallpaper Step 1/6');
  for (let s = 1; s <= 6; s++) {
    const title = await cdp.eval(`document.querySelector('.wp-title')?.textContent || ''`);
    assert(title.startsWith(`${s}/6`), `Sai tiêu đề bước ${s}: ${title}`);
    if (s === 2) await cdp.eval(`document.querySelector('[data-cnt="10"]')?.click()`);
    if (s === 3) await cdp.eval(`document.querySelector('[data-bg="sage"]')?.click()`);
    if (s === 5) await cdp.eval(`document.querySelector('[data-st="doodle"]')?.click()`);
    if (s === 6) await cdp.eval(`document.querySelector('[data-pos="center"]')?.click()`);
    await sleep(250);
    await cdp.eval(`document.querySelector('#wpNextBtn')?.click()`);
    await sleep(450);
  }
  const doneCheck = await cdp.eval(`(() => {
    const img = document.querySelector('#wpDoneModal .wp-done-prev img');
    return { open: !!document.querySelector('#wpDoneModal'), hasDataUrl: !!img?.src?.startsWith('data:image/png;base64,'), w: img?.naturalWidth || 0, h: img?.naturalHeight || 0 };
  })()`);
  assert(doneCheck.open && doneCheck.hasDataUrl && doneCheck.w >= 1080 && doneCheck.h >= 1920, 'Xuất PNG Hình nền thất bại: ' + JSON.stringify(doneCheck));
  await cdp.eval(`document.querySelector('#wpDoneClose')?.click()`);
  await sleep(400);

  // Nút Tạo nhanh 1 chạm xuất hiện sau khi đã lưu cấu hình
  const hasQuick = await cdp.eval(`!!document.querySelector('#quickWallpaperBtn')`);
  assert(hasQuick, 'Chưa hiện nút Tạo nhanh 1 chạm sau khi thiết lập');
  await cdp.eval(`document.querySelector('#quickWallpaperBtn')?.click()`);
  await sleep(600);
  const quickOpen = await cdp.eval(`!!document.querySelector('#wpDoneModal')`);
  assert(quickOpen, 'Tạo nhanh 1 chạm không mở Modal Đã xong');
  await cdp.eval(`document.querySelector('#wpDoneClose')?.click()`);
  await sleep(300);

  // 4. Đồng hồ Pomodoro Lofi dọc 9:16
  await cdp.eval(`document.querySelector('#openPomodoro')?.click()`);
  await sleep(700);
  await checkNoOverflow('Pomodoro Lofi dọc');
  const pomoInit = await cdp.eval(`(() => {
    const img = document.querySelector('#pomoPoster');
    const vid = document.querySelector('#pomoVid');
    return {
      open: !!document.querySelector('#pomoOverlay'),
      posterOk: !!img && img.complete && img.naturalWidth > 0,
      videoOk: !!vid && !vid.hidden && /study(-night)?-loop\.mp4/.test(vid.src) && !vid.error,
      time: document.querySelector('#pomoTimeBtn')?.textContent?.trim(),
      goal: document.querySelector('#pomoNoteBody')?.textContent || '',
    };
  })()`);
  assert(pomoInit.open && pomoInit.posterOk && pomoInit.videoOk && pomoInit.time === '25:00' && pomoInit.goal.includes('Band 7.0'), 'Pomodoro khởi tạo lỗi: ' + JSON.stringify(pomoInit));

  // Thử đổi cảnh Tự động -> Ban ngày -> Buổi tối (dọc 390x844)
  await cdp.eval(`document.querySelector('#pomoSceneBtn')?.click()`);
  await sleep(250);
  const daySrc = await cdp.eval(`document.querySelector('#pomoVid')?.src || ''`);
  assert(daySrc.includes('study-loop.mp4'), 'Đổi cảnh Ban ngày (dọc) lỗi: ' + daySrc);
  await cdp.eval(`document.querySelector('#pomoSceneBtn')?.click()`);
  await sleep(250);
  const nightSrc = await cdp.eval(`document.querySelector('#pomoVid')?.src || ''`);
  assert(nightSrc.includes('study-night-loop.mp4'), 'Đổi cảnh Buổi tối (dọc) lỗi: ' + nightSrc);

  // Kiểm tra tự chuyển sang video khổ ngang 16:9 trên Máy tính bảng/Máy tính (1024x640)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  await sleep(350);
  const landNight = await cdp.eval(`document.querySelector('#pomoVid')?.src || ''`);
  assert(landNight.includes('study-land-night-loop.mp4'), 'Chưa tự đổi sang video Buổi tối ngang: ' + landNight);
  await cdp.eval(`document.querySelector('#pomoSceneBtn')?.click(); document.querySelector('#pomoSceneBtn')?.click();`); // night -> auto -> day
  await sleep(300);
  const landDay = await cdp.eval(`document.querySelector('#pomoVid')?.src || ''`);
  assert(landDay.includes('study-land-loop.mp4'), 'Chưa tự đổi sang video Ban ngày ngang: ' + landDay);
  await checkNoOverflow('Pomodoro khổ ngang 1024x640');
  // Trả về khung điện thoại 390x844
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(250);

  // Chỉnh giờ +5 -> 30:00, đổi thời tiết, chuyển thẻ Từ yếu, bật nhạc offline, chạy 1s rồi dừng & đóng
  await cdp.eval(`document.querySelector('[data-adj="5"]')?.click()`);
  await sleep(200);
  const t30 = await cdp.eval(`document.querySelector('#pomoTimeBtn')?.textContent?.trim()`);
  assert(t30 === '30:00', 'Nút +5 không đổi thành 30:00: ' + t30);
  for (const w of ['rain', 'snow', 'leaf', 'firefly', 'off']) {
    await cdp.eval(`document.querySelector('[data-w="${w}"]')?.click()`);
    await sleep(120);
  }
  await cdp.eval(`document.querySelector('[data-ntab="vocab"]')?.click()`);
  await sleep(250);
  const vocTxt = await cdp.eval(`document.querySelector('#pomoNoteBody')?.textContent || ''`);
  assert(vocTxt.trim().length > 2, 'Thẻ Từ yếu trong Pomodoro trống');
  await cdp.eval(`document.querySelector('#pomoListBtn')?.click()`);
  await sleep(250);
  const plCount = await cdp.eval(`document.querySelectorAll('#pomoPlaylist [data-tid]').length`);
  assert(plCount === 14, 'Danh sách nhạc Pomodoro phải đủ 14 kênh (10 Lofi + 4 âm thanh): ' + plCount);
  await cdp.eval(`document.querySelector('[data-tid="02-after-school-rain"]')?.click()`);
  await sleep(300);
  await cdp.eval(`document.querySelector('#pomoListBtn')?.click()`);
  await sleep(200);
  await cdp.eval(`document.querySelector('[data-tid="white"]')?.click()`);
  await sleep(250);
  await cdp.eval(`document.querySelector('#pomoNextTrack')?.click()`);
  await sleep(250);
  await cdp.eval(`document.querySelector('#pomoClose')?.click()`);
  await sleep(400);
  const pomoClosed = await cdp.eval(`!document.querySelector('#pomoOverlay')`);
  assert(pomoClosed, 'Không đóng sạch Pomodoro');

  // 5. Xác nhận KHÔNG cộng EXP hay Vàng từ Hình nền & Pomodoro
  const m2 = await idbMeta();
  const goldAfter = m2.wallet?.gold || 0;
  const expAfter = Object.values(m2.hero?.xp || {}).reduce((a, b) => a + b, 0);
  assert(goldAfter === goldBefore && expAfter === expBefore, `Không được cộng EXP/vàng khi dùng Hình nền/Pomodoro (gold ${goldBefore}->${goldAfter}, exp ${expBefore}->${expAfter})`);

  assert(consoleErrors.length === 0, 'Console errors: ' + consoleErrors.join('; '));
  assert(pageErrors.length === 0, 'Page errors: ' + pageErrors.join('; '));
  assert(failedNet.length === 0, 'Failed network: ' + failedNet.join('; '));

  console.log(`SETTINGS_HUB_TEST_PASS: 5/5 checks passed (390x844, PNG=${doneCheck.w}x${doneCheck.h}, posterOk=true, 0 console errors, 0 failed net, 0 overflow, 0 illegal EXP/gold)`);
} catch (e) {
  console.error(e.message || e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
}
