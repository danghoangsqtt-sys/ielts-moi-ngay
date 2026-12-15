// Chơi thử Chặng 2 của Thế giới 3D (v1.37, cập nhật v1.38) trong Chrome headless: Thành Cổ, Đền Bóng Tối, boss Xà Vương
// (giới hạn sát thương, nổi giận, thưởng ngày), Linh thú đánh phụ, chuỗi cốt truyện do Trưởng làng giao.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/chang2-play.mjs [--url ...] [--shots thư_mục]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:8080/');
const SHOTS = arg('--shots', null);
const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge. Đặt CHROME_PATH.'); process.exit(2); }

const PORT = 9700 + Math.floor(Math.random() * 300);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-play-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('·', ...a);
const results = [];
const check = (ok, name, info = '') => { results.push({ ok, name }); console.log(ok ? '  ✔' : '  ✘', name, info); };

async function cdpUrl() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const p = (await r.json()).find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { }
    await sleep(250);
  }
  throw new Error('Không nối được Chrome');
}
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) this.ls.forEach((f) => f(m.method, m.params)); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; }
}

let ws, n = 0;
try {
  ws = new WebSocket(await cdpUrl());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const c = new CDP(ws);
  const errors = [];
  c.ls.push((m, p) => {
    if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await c.send('Page.navigate', { url: URL0 });
  const shot = async (name) => {
    await c.eval(`document.querySelectorAll('.cbtn').forEach((b) => b.click())`); await sleep(350);
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
    fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${name}.jpg`), Buffer.from(data, 'base64'));
  };
  const until = async (expr, ms = 15000, step = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await c.eval(expr); if (v) return v; } catch { } await sleep(step); } return null; };
  const R = `document.querySelector('.w3d')`;
  const D = `${R}.__dbg`;
  const click = (sel) => c.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);

  // 1. Mở app, vào thẻ Trò chơi, mở Thế giới 3D
  await until(`document.querySelectorAll('nav button').length >= 5`);
  await sleep(1500);
  await c.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('Trò chơi')).click()`);
  await until(`!!document.querySelector('#openW3d')`);
  await click('#openW3d');
  const loaded = await until(`!!(${R}?.__dbg) && !document.querySelector('.w3d-load')`, 60000, 500);
  check(!!loaded, 'Mở được Thế giới 3D');
  await sleep(1500);
  const fps = await c.eval(`${R}.__info()`);
  log('khung hình', JSON.stringify(fps));
  await shot('lang');


  // Trả lời đúng một lượt (bỏ qua Nói, chuyển sang Đọc)
  const answerRight = async () => {
    const st = await c.eval(`(() => { const b = ${D}.battle(); if (!b) return { gone: true }; if (b.done) return { done: b.done }; const q = b.q; return { kind: q.kind, right: q.right, ans: b.ans, c: q.c ? q.c.front : null, gapAns: q.ans || null, opts: q.opts ? q.opts.map((o) => (o && o.front) || o) : null }; })()`);
    if (st.gone || st.done) return st;
    if (st.ans != null) { await click('#bNext'); await sleep(250); return st; }
    if (st.kind === 'write' || st.kind === 'gap') {
      const v = st.kind === 'gap' ? st.gapAns : st.c;
      await c.eval(`(() => { const i = document.querySelector('#bIn'); i.value = ${JSON.stringify('__V__')}.replace('__V__', ${JSON.stringify(v || 'x')}); document.querySelector('#bW').requestSubmit(); })()`);
    } else if (st.kind === 'speak') {
      await c.eval(`document.querySelector('.w3c[data-m="read"]')?.click()`); await sleep(250); return st;
    } else {
      const k = st.right != null ? st.right : st.opts.indexOf(st.c);
      await c.eval(`document.querySelectorAll('.w3d-opts button')[${Math.max(0, k)}].click()`);
    }
    await sleep(700);
    return st;
  };
  const fightIdx = async (pred) => c.eval(`(() => { const ms = ${R}.__mobs(); const i = ms.findIndex(${pred}); if (i < 0) return -1; ${R}.__tp(ms[i].x, ms[i].z + 2.2); ${D}.fight(i); return i; })()`);

  // 2. Bản đồ dài thêm: đủ quái ở hai vùng mới, có Xà Vương ở đấu trường
  const ms = await c.eval(`${R}.__mobs()`);
  const zc = (z) => ms.filter((m) => m.zone === z).length;
  check(zc('oldcastle') >= 6 && zc('darktemple') >= 5, 'Thành Cổ và Đền Bóng Tối có quái', `castle ${zc('oldcastle')} · temple ${zc('darktemple')}`);
  const dragon = ms.find((m) => m.id === 'boss-naga');
  check(!!dragon && dragon.z < -100, 'Xà Vương nằm ở đấu trường Đền Bóng Tối', JSON.stringify(dragon));

  // 3. Đi tới Thành Cổ: tên vùng đổi, không bị kẹt ngoài biên cũ (z −61)
  await c.eval(`${R}.__tp(${'pathX'.length ? 0.7 : 0}, -60)`); await sleep(300);
  await c.eval(`${R}.__tp(0.6, -70)`); await sleep(900);
  const z1 = await c.eval(`document.querySelector('#wZone')?.textContent || ''`);
  const p1 = await c.eval(`${R}.__info().P`);
  check(z1.includes('Thành Cổ') && p1.z < -65, 'Vào được Thành Cổ', `${z1} z=${p1.z}`);
  await shot('thanh-co');
  // tường thành chặn, chỉ qua được ở cổng
  await c.eval(`${R}.__tp(-9, -60.6)`); await sleep(200);
  await c.eval(`(() => { const r = ${R}; const D2 = r.__dbg; let p = { x: -9, z: -60.6 }; })()`);
  // mỗi bước chờ 2 khung hình để va chạm kịp đẩy lại (máy chậm thì 40 ms cố định dồn nhiều bước, nhảy qua tường)
  const wallHold = await c.eval(`(async () => { const r = ${R}; for (let i = 0; i < 20; i++) { const p = r.__info().P; r.__tp(p.x, p.z - 0.25); await new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))); } return r.__info().P.z; })()`);
  check(wallHold > -62.5, 'Tường Thành Cổ chặn lối, phải đi qua cổng', `z=${wallHold} ` + JSON.stringify(await c.eval(`(() => { const col = ${R}.__dbg.col(); return { boxes: col.boxes.filter((b) => b.minZ < -61 && b.maxZ > -63 && b.minX < -8 && b.maxX > -10).length, total: col.boxes.length, adv: !!${R}.__dbg.adv.colliders(), P: ${R}.__info().P }; })()`)));
  await c.eval(`${R}.__tp(0.5, -96)`); await sleep(900);
  const z2 = await c.eval(`document.querySelector('#wZone')?.textContent || ''`);
  check(z2.includes('Đền Bóng Tối'), 'Vào được Đền Bóng Tối', z2);
  await shot('den-bong-toi');

  // 4. Linh thú đánh phụ: cho slime cấp 3 đi theo, 3 câu đúng liên tiếp thì Linh thú ra đòn
  await c.eval(`${D}.setRpg((r) => { r.pets = { ...(r.pets || {}), slime: { id: 'slime', lv: 3, count: 1 } }; r.activePet = 'slime'; r.story = { ch: 0, prog: 0, done: [] }; })`);
  await sleep(300);
  // boss Vua Xương ở Thành Cổ (mỗi đòn tối đa 20% máu) nên sống qua 3 đòn
  await fightIdx(`(m) => m.alive && m.id === 'boss-boneking'`);
  await until(`!!${D}.battle()`, 8000);
  let petHit = false, k = 0, res = null;
  while (k++ < 30) {
    res = await answerRight();
    if (res.done || res.gone) break;
    const msg = await c.eval(`${D}.battle()?.msg || ''`);
    if (msg.includes('🐾')) petHit = true;
  }
  check(petHit, 'Linh thú đánh thêm sau 3 câu đúng liên tiếp');
  await until(`${D}.battle()?.done`, 5000);
  const st0 = await c.eval(`${D}.rpg().story`);
  check(st0?.prog === 0, 'Thắng ở Thành Cổ không tính cho chương Đồng Cỏ', JSON.stringify(st0));
  await click('#bOk'); await sleep(300);
  await fightIdx(`(m) => m.alive && m.zone === 'meadow' && !m.id.startsWith('boss-')`);
  await until(`!!${D}.battle()`, 8000);
  for (k = 0; k < 30; k++) { res = await answerRight(); if (res.done || res.gone) break; if (await c.eval(`${D}.battle()?.done`)) break; }
  await until(`${D}.battle()?.done`, 5000);
  const st1 = await c.eval(`${D}.rpg().story`);
  check(st1?.prog === 1, 'Thắng trận ở Đồng Cỏ thì chương 1 cốt truyện tăng tiến độ', JSON.stringify(st1));
  await click('#bOk'); await sleep(300);

  // 5. Trưởng làng: chưa đủ thì chưa có nút nhận; đủ thì nhận được thưởng và sang chương 2
  await c.eval(`${R}.__tp(-3, -2.6)`); await sleep(300);
  await c.eval(`${D}.openNpc('elder')`); await sleep(500);
  const noBtn = await c.eval(`!document.querySelector('#dStory') && !!document.querySelector('.w3d-story')`);
  check(noBtn, 'Chương chưa xong thì không có nút nhận thưởng');
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(200);
  await c.eval(`${D}.setRpg((r) => { r.story = { ch: 0, prog: 3, done: [] }; })`);
  const orbs0 = await c.eval(`${D}.rpg().orbs || 0`);
  const gold0 = await c.eval(`(async () => (await import('./js/db.js')).getMeta('wallet', {}).then((w) => w.gold || 0))()`);
  await c.eval(`${D}.openNpc('elder')`); await sleep(500);
  await shot('truong-lang-chuong');
  const hasBtn = await click('#dStory'); await sleep(900);
  const st2 = await c.eval(`${D}.rpg().story`);
  const orbs1 = await c.eval(`${D}.rpg().orbs || 0`);
  const gold1 = await c.eval(`(async () => (await import('./js/db.js')).getMeta('wallet', {}).then((w) => w.gold || 0))()`);
  check(hasBtn && st2.ch === 1 && st2.prog === 0 && st2.done.includes('s1') && orbs1 === orbs0 + 1, 'Nhận thưởng chương 1, sang chương 2', `${JSON.stringify(st2)} orbs ${orbs0}→${orbs1} gold ${gold0}→${gold1}`);
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(200);

  // 6. Boss Rồng: mỗi đòn ≤ 20% máu, dưới 50% thì nổi giận, thắng thì có thưởng ngày và tiến độ chương 9
  await c.eval(`${D}.setRpg((r) => { r.story = { ch: 8, prog: 0, done: [] }; r.activePet = null; r.bossDay = {}; })`);
  const iD = await fightIdx(`(m) => m.alive && m.id === 'boss-naga'`);
  await until(`!!${D}.battle()`, 8000);
  await shot('rong-vao-tran');
  const maxHp = await c.eval(`${D}.battle().maxHp`);
  let worst = 0, enraged = false, hits = 0, prevHp = maxHp;
  for (let t = 0; t < 40; t++) {
    const r = await answerRight();
    if (r.done || r.gone) break;
    const b = await c.eval(`(() => { const b = ${D}.battle(); return b ? { hp: b.hp, en: !!b.enraged, done: b.done } : null; })()`);
    if (!b) break;
    if (b.hp < prevHp) { worst = Math.max(worst, prevHp - b.hp); hits++; prevHp = b.hp; }
    if (b.en && !enraged) { enraged = true; await sleep(700); await shot('rong-noi-gian'); }
    if (b.done) break;
  }
  await until(`${D}.battle()?.done`, 6000);
  await shot('ha-rong');
  check(worst <= Math.ceil(maxHp * 0.2) && hits >= 5, 'Mỗi đòn vào Xà Vương tối đa 20% máu, cần ≥ 5 câu đúng', `max ${worst}/${maxHp} · ${hits} đòn`);
  check(enraged, 'Xà Vương nổi giận khi còn dưới 50% máu');
  const done = await c.eval(`${D}.battle()?.done`);
  const r2 = await c.eval(`${D}.rpg()`);
  const today = await c.eval(`(async () => (await import('./js/utils.js')).dstr())()`);
  check(done === 'win' && r2.bossDay?.['boss-naga'] === today && r2.story.prog === 1, 'Hạ Xà Vương: có thưởng ngày, chương 9 đạt tiến độ', `${done} ${JSON.stringify(r2.bossDay)} ${JSON.stringify(r2.story)}`);
  const msg = await c.eval(`${D}.battle()?.msg || ''`);
  check(msg.includes('Thưởng hạ boss'), 'Kết quả trận ghi thưởng hạ boss', msg.slice(0, 120));
  await c.eval(`document.querySelectorAll('.cbtn').forEach((b) => b.click())`);
  await click('#bOk'); await sleep(300);
  const dAlive = await c.eval(`${R}.__mobs()[${iD}].alive`);
  check(dAlive === false, 'Boss không hồi sinh ngay (3 phút)');

  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) {
  check(false, 'Lỗi khi chạy thử', e.message);
} finally {
  try { ws?.close(); } catch { }
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
  const bad = results.filter((r) => !r.ok).length;
  console.log(bad ? `CHANG2_FAIL: ${bad}/${results.length} bước lỗi` : `CHANG2_PASS: ${results.length}/${results.length} bước đạt`);
  process.exit(bad ? 1 : 0);
}
