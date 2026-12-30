// Chơi thử tự động Thế giới 3D trong Chrome không giao diện (headless), như người chơi thật bấm nút:
// đánh 1 trận tới khi thắng, mở hòm bằng câu đố, nhặt nguyên liệu, ghép cầu ván rồi đi qua kênh,
// ghép đuốc vào Hang Đá Cổ, giẫm bẫy chông, né phi tiêu, bị chó rượt rồi giải đố, chế độ Thư giãn.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/play3d.mjs [--url ...] [--shots thư_mục]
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
  // Hồ sơ Chrome tạm của bài thử có một trứng sát ngưỡng lên cấp.
  await c.eval(`(async () => {
    const { adoptPet } = await import('./js/pet-engine.js');
    await adoptPet('quang_khuyen', { isStarter: true });
    const { updateMeta } = await import('./js/db.js');
    await updateMeta('spiritPets', s => { s.slots[0].exp = 179; });
  })()`);
  await click('#openW3d');
  const loaded = await until(`!!(${R}?.__dbg) && !document.querySelector('.w3d-load')`, 60000, 500);
  check(!!loaded, 'Mở được Thế giới 3D');
  await sleep(1500);
  const fps = await c.eval(`${R}.__info()`);
  log('khung hình', JSON.stringify(fps));
  await shot('lang');

  // 2. Đánh một trận thật: tới gần quái, bấm ĐÁNH, chọn đúng đáp án cho tới khi thắng
  // quái trong rừng: xa chỗ dân làng đi dạo (đứng gần NPC thì nút sẽ là NÓI)
  await c.eval(`(() => { const ms = ${R}.__mobs(); const i = ms.findIndex((m) => m.alive && m.z < -44); ${R}.__tp(ms[i].x, ms[i].z + 4); })()`);
  await sleep(400);
  await click('#wAtk');
  const inBattle = await until(`!!${D}.battle()`, 12000);
  check(!!inBattle, 'Bấm ĐÁNH thì tự chạy tới quái và vào trận');
  await shot('vao-tran');
  let turns = 0, won = false;
  while (inBattle && turns < 14) {
    const st = await c.eval(`(() => { const b = ${D}.battle(); if (!b) return { gone: true }; if (b.done) return { done: b.done }; const q = b.q; return { kind: q.kind, right: q.right, ans: b.ans, c: q.c ? q.c.front : null, gapAns: q.ans || null, opts: q.opts ? q.opts.map((o) => (o && o.front) || o) : null }; })()`);
    if (st.gone || st.done) { won = st.done === 'win' || st.done === 'caught'; break; }
    if (st.ans != null) { await click('#bNext'); await sleep(300); continue; }
    turns++;
    if (st.kind === 'write' || st.kind === 'gap') {
      const v = st.kind === 'gap' ? st.gapAns : st.c;
      await c.eval(`(() => { const i = document.querySelector('#bIn'); i.value = ${JSON.stringify(v || 'x')}; document.querySelector('#bW').requestSubmit(); })()`);
    } else if (st.kind === 'speak') {
      await c.eval(`document.querySelector('.w3c[data-m="read"]')?.click()`); turns--; await sleep(300); continue;
    } else {
      const k = st.right != null ? st.right : st.opts.indexOf(st.c);
      await c.eval(`document.querySelectorAll('.w3d-opts button')[${Math.max(0, k)}].click()`);
    }
    await sleep(turns === 3 ? 250 : 900);
    if (turns === 3 || turns === 4) await shot(`don-danh-${turns}`);
    await sleep(900);
  }
  won ||= !!(await until(`(${D}.battle()?.done === 'win') || [...document.querySelectorAll('.w3d-sheet .t')].some((e) => e.textContent.includes('Hạ gục'))`, 6000));
  check(won, 'Thắng trận bằng cách trả lời đúng', `${turns} câu`);
  const trained = await c.eval(`(async () => {
    const { getPetState } = await import('./js/pet-engine.js');
    const p = (await getPetState()).slots[0];
    return { lv: p.lv, exp: p.exp, msg: ${D}.battle()?.msg || '' };
  })()`);
  check(trained?.lv === 2 && trained.msg.includes('🐾') && trained.msg.includes('Lv.2'), 'Thú Hôm nay lên cấp và có thông báo EXP riêng', JSON.stringify(trained));
  await shot('thang-tran');
  await click('#bOk'); await sleep(500);

  // 3. Hòm đồ: tới gần, bấm MỞ, giải câu đố Xoay khoá
  const solveDials = `(async () => {
    const S = (s) => document.querySelector('.w3d-sheet ' + s);
    for (let k = 0; k < 20; k++) {
      const goal = [...document.querySelectorAll('.w3d-pzdial.goal span')].map((e) => e.textContent);
      const cur = [...document.querySelectorAll('.w3d-pzdial button')].map((e) => e.textContent);
      if (!goal.length) return true;
      const i = cur.findIndex((v, j) => v !== goal[j]);
      if (i < 0) return true;
      document.querySelectorAll('.w3d-pzdial button')[i].click();
      await new Promise((r) => setTimeout(r, 60));
    }
    return false;
  })()`;
  const stones0 = await c.eval(`(async () => (await import('./js/rpg-store.js')).getRpg().then((r) => r.gear?.stones || 0))()`);
  await c.eval(`${D}.adv.debug.dbg.kind = 'dials'`);
  await c.eval(`(() => { const e = ${D}.adv.debug.ents.find((x) => x.id === 'm1'); ${R}.__tp(e.x + 1.6, e.z + 0.6); })()`);
  await until(`document.querySelector('#wAtkTx').textContent === 'MỞ'`, 6000);
  const lab = await c.eval(`document.querySelector('#wAtkTx').textContent`);
  check(lab === 'MỞ', 'Nút hành động đổi thành MỞ khi đứng cạnh hòm', lab);
  await click('#wAtk');
  const pz = await until(`!!document.querySelector('.w3d-pzdial')`, 5000);
  check(!!pz, 'Mở hòm thì hiện câu đố');
  await shot('cau-do-hom');
  await c.eval(solveDials);
  const opened = await until(`[...document.querySelectorAll('.w3d-sheet .t')].some((e) => e.textContent.includes('Mở hòm thành công'))`, 6000);
  const stones1 = await c.eval(`(async () => (await import('./js/rpg-store.js')).getRpg().then((r) => r.gear?.stones || 0))()`);
  check(!!opened && stones1 > stones0, 'Giải xong thì hòm mở, nhận đá cường hoá', `${stones0} → ${stones1}`);
  await shot('hom-mo');
  await click('#advOk'); await sleep(300);

  // 4. Nhặt nguyên liệu: đi qua từng chỗ
  const picks = await c.eval(`${D}.adv.debug.picks.map((p) => [p.x, p.z])`);
  for (const [x, z] of picks) { await c.eval(`${R}.__tp(${x}, ${z})`); await sleep(450); }
  await sleep(600);
  const mats = await c.eval(`(async () => (await import('./js/rpg-store.js')).getRpg().then((r) => r.adv?.mats))()`);
  check(mats?.wood >= 4 && mats?.rope >= 3, 'Nhặt được gỗ và dây thừng', JSON.stringify(mats));

  // 5. Suối: chưa có cầu thì không qua được; ghép cầu ván xong thì đi qua vào Vườn Đá Bí Mật
  const isle = `${D}.adv.debug.ents.find((x) => x.id === 'isle')`;
  await c.eval(`${R}.__tp(-15.4, -37.6)`); await sleep(300);
  await c.eval(`${D}.goTo(${isle})`); await sleep(2500);
  const blocked = await c.eval(`${R}.__info().P.z`);
  check(blocked > -39.5, 'Chưa có cầu thì bị suối chặn', `z=${blocked}`);
  await c.eval(`(() => { const e = ${D}.adv.debug.ents.find((x) => x.kind === 'craft'); ${R}.__tp(e.x - 1, e.z + 0.3); })()`); await sleep(500);
  await click('#wAtk');
  const cs = await until(`!!document.querySelector('.w3d-craft')`, 4000);
  check(!!cs, 'Bấm GHÉP ở biển bờ suối thì hiện bảng chế tạo');
  for (const m of ['wood', 'rope', 'wood', 'wood', 'rope']) { await c.eval(`document.querySelector('.w3d-mats [data-m="${m}"]').click()`); await sleep(120); }
  await shot('che-tao-cau');
  await click('#cfGo'); await until(`${D}.adv.bridgeOn()`, 6000);
  await c.eval(`${R}.__tp(-15.4, -37.6)`); await sleep(300);
  await c.eval(`${D}.goTo(${isle})`); await sleep(700);
  await shot('qua-cau');
  const crossed = await until(`${R}.__info().P.z < -43`, 6000);
  check(!!crossed, 'Có cầu ván thì qua suối vào vườn bí mật');
  const pz2 = await until(`!!document.querySelector('.w3d-pzdial')`, 6000);
  await shot('vuon-bi-mat');
  await c.eval(solveDials);
  const big = await until(`[...document.querySelectorAll('.w3d-sheet .t')].some((e) => e.textContent.includes('Mở hòm thành công'))`, 6000);
  check(!!pz2 && !!big, 'Mở được hòm báu trong vườn bí mật', await c.eval(`document.querySelector('.w3d-sheet .m')?.textContent || ''`));
  await click('#advOk'); await sleep(400);

  // 6. Hang Đá Cổ: ghép đuốc ở cửa hang rồi vào, giẫm bẫy chông, ra lại
  await c.eval(`${R}.__tp(-13, -50)`); await sleep(500);
  await click('#wAtk');
  await until(`!!document.querySelector('.w3d-craft')`, 4000);
  for (const m of ['wood', 'rope']) { await c.eval(`document.querySelector('.w3d-mats [data-m="${m}"]').click()`); await sleep(120); }
  await click('#cfGo');
  const cave = await until(`${D}.adv.inCave`, 5000);
  await sleep(1200);
  const zoneTx = await c.eval(`document.querySelector('#wZone')?.textContent || ''`);
  check(!!cave && zoneTx.includes('Hang'), 'Ghép đuốc xong thì vào Hang Đá Cổ', zoneTx);
  await shot('hang-dong');
  const hp0 = await c.eval(`${D}.hp()[0]`);
  await c.eval(`(() => { const t = ${D}.adv.debug.traps.find((t) => t.z < -900); ${R}.__tp(t.x, t.z); })()`);
  await sleep(1100);
  const hp1 = await c.eval(`${D}.hp()[0]`);
  check(hp1 < hp0, 'Giẫm bẫy chông thì mất máu', `${Math.round(hp0)} → ${Math.round(hp1)}`);
  await shot('bay-chong');
  await c.eval(`${R}.__tp(0, -994.5)`); await sleep(500);
  await click('#wAtk');
  const out = await until(`!${D}.adv.inCave`, 4000);
  check(!!out, 'Bấm RA ở cổng sáng thì ra khỏi hang');

  // 7. Bẫy phi tiêu: lần 1 bấm NÉ, lần 2 đứng yên
  await c.eval(`${R}.__tp(-4, -32)`); await sleep(500);
  await c.eval(`${D}.adv.debug.forceDarts()`);
  const btn = await until(`!!document.querySelector('.w3d-dodge')`, 3000);
  await shot('phi-tieu');
  const hpA = await c.eval(`${D}.hp()[0]`);
  await click('.w3d-dodge'); await until(`${D}.adv.debug.T.st === 'none'`, 7000);
  const hpB = await c.eval(`${D}.hp()[0]`);
  check(!!btn && hpB >= hpA - 0.5, 'Bấm NÉ kịp thì không mất máu', `${Math.round(hpA)} → ${Math.round(hpB)}`);
  await c.eval(`${R}.__tp(-4, -32)`); await sleep(300);
  await c.eval(`${D}.adv.debug.forceDarts()`);
  await until(`!!document.querySelector('.w3d-dodge')`, 3000);
  const hpC = await c.eval(`${D}.hp()[0]`);
  await until(`${D}.adv.debug.T.st === 'none'`, 12000);
  const hpD = await c.eval(`${D}.hp()[0]`);
  check(hpD < hpC, 'Không né thì trúng phi tiêu', `${Math.round(hpC)} → ${Math.round(hpD)}`);

  // 8. Chó rượt: đứng ở đồng cỏ, chó lao tới, đuổi kịp thì hiện câu đố, giải xong chó hiền
  await c.eval(`${R}.__tp(3, -30)`); await sleep(300);
  await c.eval(`${D}.adv.debug.forceDog()`);
  const dogOn = await until(`${D}.adv.debug.D.st === 'chase'`, 3000);
  await sleep(900);
  await shot('cho-ruot');
  const caught = await until(`!!document.querySelector('.w3d-pzdial')`, 9000);
  check(!!dogOn && !!caught, 'Chó rượt đuổi kịp thì hiện câu đố');
  await c.eval(solveDials);
  const calm = await until(`${D}.adv.debug.D.st === 'calm'`, 5000);
  check(!!calm, 'Giải đố xong thì chó hiền lại');
  await sleep(500); await shot('cho-hien');

  // 9. Chế độ Thư giãn: câu hỏi nhanh một chạm, không đoạn văn
  await c.eval(`${D}.S.relax = true`);
  // bước này chỉ kiểm tra dạng câu hỏi, cách tới gần quái đã thử ở bước 2
  await c.eval(`(() => { const ms = ${R}.__mobs(); const i = ms.findIndex((m) => m.alive); ${R}.__tp(ms[i].x, ms[i].z + 2); ${D}.fight(i); })()`);
  await until(`!!${D}.battle()`, 12000);
  const rq = await c.eval(`${D}.battle()?.q?.kind`);
  check(['en2vi', 'vi2en'].includes(rq), 'Chế độ Thư giãn chỉ hỏi từ vựng chọn nhanh', rq);
  await shot('thu-gian');

  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) {
  check(false, 'Lỗi khi chạy thử', e.message);
} finally {
  try { ws?.close(); } catch { }
  chrome.kill();
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
  const bad = results.filter((r) => !r.ok).length;
  console.log(bad ? `PLAY3D_FAIL: ${bad}/${results.length} bước lỗi` : `PLAY3D_PASS: ${results.length}/${results.length} bước đạt`);
  process.exit(bad ? 1 : 0);
}
