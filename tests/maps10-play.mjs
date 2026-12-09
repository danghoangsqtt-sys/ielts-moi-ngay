// Chơi thử 10 map của Thế giới 3D (v1.38) trong Chrome headless: Cổng Thời Không mở map theo bậc, 6 vùng đất xa có quái và boss riêng,
// NPC nhiệm vụ có dấu ! (nhận) ? xám (đang làm) ? vàng (báo cáo), cách đánh khác nhau của vũ khí cận chiến, tầm xa, phép.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/maps10-play.mjs [--url ...] [--shots thư_mục]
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
  const answerWrong = async () => {
    const st = await c.eval(`(() => { const b = ${D}.battle(); if (!b || b.done) return null; const q = b.q; return { kind: q.kind, right: q.right, c: q.c ? q.c.front : null, opts: q.opts ? q.opts.map((o) => (o && o.front) || o) : null }; })()`);
    if (!st) return;
    if (st.kind === 'write' || st.kind === 'gap') await c.eval(`(() => { document.querySelector('#bIn').value = 'zzzz'; document.querySelector('#bW').requestSubmit(); })()`);
    else if (st.kind === 'speak') { await c.eval(`document.querySelector('.w3c[data-m="read"]')?.click()`); await sleep(250); return answerWrong(); }
    else { const k = st.right != null ? st.right : st.opts.indexOf(st.c); await c.eval(`document.querySelectorAll('.w3d-opts button')[${k === 0 ? 1 : 0}].click()`); }
    await sleep(800);
  };
  const waitNext = async () => { await until(`(() => { const b = ${D}.battle(); return !b || b.done || b.ans == null; })()`, 5000, 150); };
  const marks = async () => Object.fromEntries(await c.eval(`${D}.marks()`));
  const G = `(await import('./js/w3d/gear.js'))`;

  // 2. Làng: Cổng Thời Không, dấu ! trên Trưởng làng và NPC nhiệm vụ Đồng Cỏ
  await sleep(500);
  let mk = await marks();
  check(mk.elder === 'avail' && mk['mq-meadow'] === 'avail', 'Trưởng làng và NPC Đồng Cỏ có dấu ! (nhiệm vụ mới)', JSON.stringify(mk));
  await c.eval(`${R}.__tp(2.6, -11)`); await sleep(700);
  await shot('cong-thoi-khong');
  await c.eval(`${D}.openNpc('portal-village')`); await sleep(500);
  const rows = await c.eval(`[...document.querySelectorAll('[data-go]')].map((b) => [b.dataset.go, b.disabled, b.querySelector('.p').textContent])`);
  const locked = rows.filter((r) => r[2].includes('🔒')).length;
  check(rows.length === 10 && !rows[0][1] && locked === 9, 'Cổng có 10 map, Bậc 0 chỉ mở map 1', `${rows.length} map · khoá ${locked}`);
  await shot('cong-danh-sach');
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(200);

  // 3. Elder: xem chương thì dấu đổi thành ? xám
  await c.eval(`${D}.openNpc('elder')`); await sleep(500);
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(400);
  mk = await marks();
  check(mk.elder === 'prog', 'Đã xem chương: Trưởng làng đổi sang dấu ? xám', mk.elder);

  // 4. Sáu vùng đất xa: dựng khi đến, có quái riêng và boss riêng
  const BOSS = { desert: 'boss-sphinx', jungle: 'boss-jaguar', fjord: 'boss-frost', marble: 'boss-titan', fireland: 'boss-phoenix', skypalace: 'boss-dragon' };
  const NAME = { desert: 'Sa Mạc', jungle: 'Rừng Mưa', fjord: 'Vịnh Băng', marble: 'Thành Đá Trắng', fireland: 'Cao Nguyên Lửa', skypalace: 'Thiên Cung' };
  for (const id of Object.keys(BOSS)) {
    await c.eval(`${D}.travel('${id}')`); await sleep(1600);
    const info = await c.eval(`(() => { const ms = ${R}.__mobs().filter((m) => m.zone === '${id}'); return { realm: ${D}.realm(), zone: document.querySelector('#wZone').textContent, n: ms.length, kinds: [...new Set(ms.map((m) => m.id))], boss: ms.some((m) => m.id === '${BOSS[id]}') }; })()`);
    check(info.realm === id && info.zone.includes(NAME[id]) && info.n >= 8 && info.kinds.length >= 4 && info.boss, `Vùng ${NAME[id]}: quái riêng + boss ${BOSS[id]}`, `${info.zone} · ${info.n} quái · ${info.kinds.join(',')}`);
    await shot(`vung-${id}`);
    const bi = await c.eval(`${R}.__mobs().findIndex((m) => m.id === '${BOSS[id]}')`);
    await c.eval(`(() => { const m = ${R}.__mobs()[${bi}]; ${R}.__tp(m.x, m.z + 7); })()`); await sleep(900);
    await shot(`boss-${id}`);
  }

  // 5. Nhiệm vụ map ở Sa Mạc: nhận (!) → đang làm (?) → đủ (? vàng) → báo cáo nhận thưởng → bước 2 (!)
  await c.eval(`${D}.travel('desert')`); await sleep(900);
  mk = await marks();
  check(mk['mq-desert'] === 'avail', 'NPC Sa Mạc có dấu !', mk['mq-desert']);
  await c.eval(`${R}.__tp(304.2, 6.6)`); await sleep(600);
  await shot('npc-sa-mac');
  await c.eval(`${D}.openNpc('mq-desert')`); await sleep(500);
  await shot('nhiem-vu-sa-mac');
  const acc = await click('#dAcc'); await sleep(700);
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(400);
  mk = await marks();
  check(acc && mk['mq-desert'] === 'prog', 'Nhận nhiệm vụ: dấu đổi thành ? xám', mk['mq-desert']);

  // 6. Vũ khí tầm xa (nỏ): đứng lùi ra xa quái; hạ 1 quái thường thì nhiệm vụ tăng tiến độ
  check((await c.eval(`${D}.style()`)) === 'melee', 'Tay không / kiếm: cách đánh cận chiến');
  await c.eval(`(async () => { const g = ${G}; await ${D}.setRpg((r) => { const it = g.newItem(g.ensureGear(r), 'crossbow', 1, 0); g.equip(r.gear, it.uid); }); })()`);
  check((await c.eval(`${D}.style()`)) === 'ranged', 'Trang bị nỏ: cách đánh tầm xa');
  const di = await c.eval(`${D}.mobsOf('desert').find((i) => !${R}.__mobs()[i].id.startsWith('boss-') && ${R}.__mobs()[i].alive)`);
  await c.eval(`(() => { const m = ${R}.__mobs()[${di}]; ${R}.__tp(m.x, m.z + 2.2); ${D}.fight(${di}); })()`);
  await until(`!!${D}.battle()`, 8000); await sleep(1800);
  const dist = await c.eval(`(() => { const b = ${D}.battle(); const p = ${R}.__info().P; return +Math.hypot(p.x - b.m.x, p.z - b.m.z).toFixed(1); })()`);
  check(dist >= 4.8, 'Tầm xa: nhân vật lùi ra đứng cách quái ~6 m', `${dist} m`);
  await shot('tam-xa');
  // trả lời sai vài lần: có lúc né được (30%), ít nhất là trừ máu hoặc né
  let dodged = false, hurt = false;
  for (let t = 0; t < 2 && !dodged; t++) { await answerWrong(); const m2 = await c.eval(`${D}.battle()?.msg || ''`); if (m2.includes('Né được')) dodged = true; else if (m2.includes('❤️')) hurt = true; await waitNext(); if (await c.eval(`${D}.battle()?.done`)) break; }
  check(dodged || hurt, 'Tầm xa: trả lời sai thì bị đánh hoặc né được', dodged ? 'đã né' : 'bị đánh');
  for (let t = 0; t < 30; t++) { const r = await answerRight(); if (r.done || r.gone) break; if (await c.eval(`${D}.battle()?.done`)) break; }
  await until(`${D}.battle()?.done`, 6000);
  const q1 = await c.eval(`${D}.rpg().mq?.desert`);
  check(q1?.prog === 1, 'Hạ quái Sa Mạc: nhiệm vụ 1/4', JSON.stringify(q1));
  await c.eval(`document.querySelectorAll('.cbtn').forEach((b) => b.click())`); await click('#bOk'); await sleep(300);

  // 7. Vũ khí phép (gậy): đứng ~4,5 m, câu đúng hồi máu
  await c.eval(`(async () => { const g = ${G}; await ${D}.setRpg((r) => { const it = g.newItem(g.ensureGear(r), 'staff', 1, 0); g.equip(r.gear, it.uid); }); })()`);
  check((await c.eval(`${D}.style()`)) === 'magic', 'Trang bị gậy phép: cách đánh phép thuật');
  const di2 = await c.eval(`${D}.mobsOf('desert').find((i) => !${R}.__mobs()[i].id.startsWith('boss-') && ${R}.__mobs()[i].alive)`);
  await c.eval(`(() => { const m = ${R}.__mobs()[${di2}]; ${R}.__tp(m.x, m.z + 2.2); ${D}.fight(${di2}); })()`);
  await until(`!!${D}.battle()`, 8000); await sleep(1500);
  const dist2 = await c.eval(`(() => { const b = ${D}.battle(); const p = ${R}.__info().P; return +Math.hypot(p.x - b.m.x, p.z - b.m.z).toFixed(1); })()`);
  let healed = false;
  for (let t = 0; t < 4 && !healed; t++) { await answerWrong(); await waitNext(); const r = await answerRight(); if (r.done) break; const m3 = await c.eval(`${D}.battle()?.msg || ''`); if (m3.includes('hồi')) healed = true; await waitNext(); if (await c.eval(`${D}.battle()?.done`)) break; }
  check(dist2 >= 3.4 && dist2 <= 5.4 && healed, 'Phép thuật: đứng ~4,5 m, câu đúng hồi máu', `${dist2} m · hồi ${healed}`);
  await shot('phep-thuat');
  for (let t = 0; t < 30; t++) { const r = await answerRight(); if (r.done || r.gone) break; if (await c.eval(`${D}.battle()?.done`)) break; }
  await until(`${D}.battle()?.done`, 6000);
  await c.eval(`document.querySelectorAll('.cbtn').forEach((b) => b.click())`); await click('#bOk'); await sleep(300);

  // 8. Đủ tiến độ: dấu ? vàng, báo cáo nhận thưởng, sang nhiệm vụ boss (lại dấu !)
  await c.eval(`${D}.setRpg((r) => { r.mq.desert.prog = 4; })`); await sleep(400);
  mk = await marks();
  check(mk['mq-desert'] === 'ready', 'Đủ 4/4: dấu ? vàng', mk['mq-desert']);
  await c.eval(`${R}.__tp(304.2, 6.6)`); await sleep(500);
  await shot('dau-hoi-vang');
  const orb0 = await c.eval(`${D}.rpg().orbs || 0`);
  await c.eval(`${D}.openNpc('mq-desert')`); await sleep(500);
  const done = await click('#dDone'); await sleep(900);
  const q2 = await c.eval(`${D}.rpg().mq.desert`), orb1 = await c.eval(`${D}.rpg().orbs || 0`);
  await c.eval(`document.querySelector('#dClose')?.click()`); await sleep(400);
  mk = await marks();
  check(done && q2.step === 1 && !q2.acc && orb1 === orb0 + 1 && mk['mq-desert'] === 'avail', 'Báo cáo: nhận thưởng, sang nhiệm vụ 2 (dấu ! lại hiện)', `${JSON.stringify(q2)} orbs ${orb0}→${orb1} ${mk['mq-desert']}`);
  // nhiệm vụ boss: quái thường không tính
  await c.eval(`${D}.setRpg((r) => { r.mq.desert = { step: 1, acc: true, prog: 0 }; })`);
  const di3 = await c.eval(`${D}.mobsOf('desert').find((i) => !${R}.__mobs()[i].id.startsWith('boss-') && ${R}.__mobs()[i].alive)`);
  await c.eval(`(() => { const m = ${R}.__mobs()[${di3}]; ${R}.__tp(m.x, m.z + 2.2); ${D}.fight(${di3}); })()`);
  await until(`!!${D}.battle()`, 8000);
  for (let t = 0; t < 30; t++) { const r = await answerRight(); if (r.done || r.gone) break; if (await c.eval(`${D}.battle()?.done`)) break; }
  await until(`${D}.battle()?.done`, 6000);
  check((await c.eval(`${D}.rpg().mq.desert.prog`)) === 0, 'Nhiệm vụ boss: hạ quái thường không tính');
  await c.eval(`document.querySelectorAll('.cbtn').forEach((b) => b.click())`); await click('#bOk'); await sleep(300);

  // 9. Về làng qua cổng
  await c.eval(`${D}.travel('village')`); await sleep(800);
  check((await c.eval(`${D}.realm()`)) === null && (await c.eval(`document.querySelector('#wZone').textContent`)).includes('Làng'), 'Về làng qua Cổng Thời Không');

  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) {
  check(false, 'Lỗi khi chạy thử', e.message);
} finally {
  try { ws?.close(); } catch { }
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
  const bad = results.filter((r) => !r.ok).length;
  console.log(bad ? `MAPS10_FAIL: ${bad}/${results.length} bước lỗi` : `MAPS10_PASS: ${results.length}/${results.length} bước đạt`);
  process.exit(bad ? 1 : 0);
}
