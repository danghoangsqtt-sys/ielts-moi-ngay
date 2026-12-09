// Chơi thử bản v1.39 trong Chrome headless: đại thế giới liền mạch, khai thác tài nguyên, xây khối, ném đá, túi đồ dạng lưới,
// vật phẩm dùng được, chế tạo, Bàn đố vui (Đẩy đá chữ, Rút gỗ, Lắp ghép câu), quái giật mình.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/world39-play.mjs [--url ...] [--shots thư_mục]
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
  const wait = (ms) => sleep(ms);
  const mats = () => c.eval(`${D}.rpg().adv.mats`);

  // 2. Đại thế giới liền mạch: đi bộ từ Đền sang Sa Mạc, không qua cổng
  await c.eval(`${R}.__tp(6, -110)`); await wait(500);
  const walked = await c.eval(`(async () => { const r = ${R}; for (let i = 0; i < 60; i++) { const p = r.__info().P; r.__tp(p.x, p.z - 0.4); await new Promise((q) => setTimeout(q, 40)); } return r.__info().P; })()`);
  check(walked.z < -125, 'Đi bộ từ Đền Bóng Tối sang Sa Mạc, không cần cổng', JSON.stringify(walked));
  check((await c.eval(`${D}.realm()`)) === 'desert', 'Vào vùng Sa Mạc theo toạ độ');
  await c.eval(`${R}.__tp(2, -420)`); await wait(1500);
  check((await c.eval(`${D}.realm()`)) === 'skypalace', 'Đi tới tận Thiên Cung ở cuối đại thế giới');
  await shot('thien-cung');

  // 3. Khai thác: chặt cây, đập đá
  const nodeCount = await c.eval(`${D}.sb.nodes.filter((n) => !n.gone).length`);
  check(nodeCount > 60, 'Rải tài nguyên dọc đại thế giới', `${nodeCount} điểm`);
  for (const kind of ['tree', 'rock']) {
    // chọn điểm mà đứng cạnh thì nút hiện đúng động từ (không bị NPC, hòm đồ gần đó chiếm nút)
    const list = await c.eval(`${D}.sb.nodes.filter((n) => n.kind === '${kind}' && !n.cutAt && !n.gone && n.z < -14 && n.z > -110).map((n) => ({ x: n.x, z: n.z }))`);
    let n = null, lbl = '';
    for (const cand of list.slice(0, 12)) {
      await c.eval(`(() => { const P = ${D}.P; P.x = ${cand.x} + 1.1; P.z = ${cand.z}; P.vx = P.vz = 0; })()`); await wait(450);
      lbl = await c.eval(`document.querySelector('#wAtkTx').textContent`);
      if (lbl === (kind === 'tree' ? 'CHẶT' : 'ĐẬP')) { n = { ...cand, mat: kind === 'tree' ? 'wood' : 'stone' }; break; }
    }
    if (!n) { check(false, `Tìm thấy ${kind} để khai thác`, lbl); continue; }
    const before = (await mats())[n.mat] || 0;
    for (let i = 0; i < 3; i++) { await click('#wAtk'); await wait(450); }
    await wait(700);
    const after = (await mats())[n.mat] || 0;
    check(after === before + 2, `${kind === 'tree' ? '🪓 Chặt cây' : '⛏️ Đập đá'}: nút hiện "${lbl}", +2 nguyên liệu`, `${before} → ${after}`);
    if (kind === 'tree') await shot('chat-cay');
  }

  // 4. Xây khối
  await c.eval(`${D}.setRpg((r) => { r.adv.mats.wood = 5; r.adv.mats.stone = 6; r.adv.mats.crystal = 3; r.adv.mats.herb = 6; })`);
  await c.eval(`(() => { const P = ${D}.P; P.x = 10; P.z = -20; })()`); await wait(400);
  await click('#wBuild'); await wait(300);
  check(await c.eval(`!document.querySelector('#wBuildBar').hidden`), 'Bấm 🧱 mở thanh xây');
  const b0 = await c.eval(`${D}.sb.blocks().length`);
  await click('[data-bk="brick"]'); await click('[data-ba="place"]'); await wait(400);
  await click('[data-ba="place"]'); await wait(400);
  const b1 = await c.eval(`${D}.sb.blocks().length`), st1 = (await mats()).stone;
  check(b1 === b0 + 2 && st1 === 2, 'Đặt 2 khối gạch chồng lên nhau, trừ 4 đá', `${b0} → ${b1}, đá ${st1}`);
  const top = await c.eval(`(() => { const b = ${D}.sb.blocks(); return Math.max(...b.map((x) => x[2])); })()`);
  check(top === 1, 'Khối thứ hai chồng lên khối đầu', `tầng ${top}`);
  const colN = await c.eval(`${D}.col().boxes.filter((b) => b.maxX - b.minX === 1).length`);
  check(colN >= 1, 'Cột khối là vật cản', `${colN} hộp`);
  await shot('xay-khoi');
  await click('[data-ba="remove"]'); await wait(400);
  check((await c.eval(`${D}.sb.blocks().length`)) === b0 + 1 && (await mats()).stone === 4, 'Gỡ khối trả lại nguyên liệu');
  await click('[data-ba="close"]'); await wait(200);

  // 5. Túi đồ dạng lưới + chế tạo + dùng vật phẩm
  await click('[data-menu="bag"]'); await wait(700);
  check((await c.eval(`document.querySelectorAll('.w3d-tabs button').length`)) === 4, 'Túi đồ có 4 thẻ: Trang bị, Vật phẩm, Nguyên liệu, Chế tạo');
  check(await c.eval(`!!document.querySelector('.w3d-doll') && document.querySelectorAll('.w3d-grid .w3d-cell').length >= 10`), 'Thẻ Trang bị: hình nhân vật, ô trang bị, lưới hành trang');
  await wait(900);
  const px = await c.eval(`(() => { const cv = document.querySelector('.w3d-doll-cv'); if (!cv) return -1; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; })()`);
  check(px > 3000, 'Nhân vật 3D hiện trong túi đồ (vẽ thật, không phải ảnh tĩnh)', `${px} điểm ảnh`);
  await shot('tui-trang-bi');
  await click('[data-tab="mats"]'); await wait(300);
  await shot('tui-nguyen-lieu');
  await click('[data-tab="craft"]'); await wait(300);
  await shot('tui-che-tao');
  let crafted = false;
  for (let i = 0; i < 16 && !crafted; i++) {
    await click('[data-craft="heal"]'); await wait(500);
    const quiz = await c.eval(`document.querySelectorAll('.w3d-opts [data-k]').length`);
    if (quiz) await c.eval(`document.querySelectorAll('.w3d-opts [data-k]')[${i % 4}].click()`);
    await wait(600);
    crafted = ((await c.eval(`${D}.rpg().bag?.heal`)) || 0) > 0;
    if (!crafted) await c.eval(`${D}.openBag('craft')`);
  }
  check(crafted, '⚒️ Chế Thuốc hồi máu (trả lời đúng câu từ vựng)');
  await c.eval(`${D}.setRpg((r) => { r.bag = { ...(r.bag || {}), speed: 1, glow: 1, circle: 1, shield: 1 }; })`);
  await c.eval(`${D}.openBag('items')`); await wait(400);
  await shot('tui-vat-pham');
  for (const k of ['speed', 'glow', 'circle', 'shield']) { await click(`.w3d-item [data-use="${k}"]`); await wait(350); }
  const on = await c.eval(`['speed', 'glow', 'circle', 'shield'].filter((k) => ${D}.sb.on(k))`);
  check(on.length === 4, 'Dùng 4 vật phẩm: chạy nhanh, phát sáng, vòng phép, bùa đá', on.join(','));
  await click('#dClose'); await wait(300);
  check((await c.eval(`document.querySelectorAll('#wBuffs .w3d-buff').length`)) === 4, 'Biểu tượng bùa đang chạy hiện trên màn hình');
  await c.eval(`${D}.S.hour = 22`).catch(() => {});
  await shot('vong-phep-phat-sang');

  // 6. Ném đá trong trận: chỉ trừ máu, không bao giờ hạ gục
  const mi = await c.eval(`${D}.mobs.findIndex((m) => m.alive && m.zoneId === 'meadow')`);
  await c.eval(`(() => { const m = ${D}.mobs[${mi}]; const P = ${D}.P; P.x = m.x + 2; P.z = m.z; })()`); await wait(300);
  await c.eval(`${D}.fight(${mi})`);
  await until(`!!${D}.battle()`, 8000);
  await wait(800);
  const hp0 = await c.eval(`${D}.battle().hp`);
  for (let i = 0; i < 4; i++) { await click('#bStone'); await wait(500); }
  const bs = await c.eval(`({ hp: ${D}.battle().hp, max: ${D}.battle().maxHp, thrown: ${D}.battle().thrown, dis: document.querySelector('#bStone')?.disabled })`);
  check(bs.hp < hp0 && bs.hp >= 1 && bs.thrown === 3 && bs.dis, '🪨 Ném đá: trừ máu quái, tối đa 3 lần, không hạ gục', JSON.stringify(bs));
  await shot('nem-da');
  await click('#bRun'); await wait(500);

  log('trạng thái', JSON.stringify(await c.eval(`({ info: ${R}.__info(), lost: document.querySelector('.w3d-cv').getContext('webgl2')?.isContextLost(), hidden: document.hidden })`)));
  await wait(1000);
  log('sau 1s', JSON.stringify(await c.eval(`${R}.__info()`)));
  // 7. Quái giật mình khi chạy vụt qua
  const sm = await c.eval(`${D}.mobs.findIndex((m) => m.alive && m.cool <= 0 && m.zoneId === 'meadow' && !(m.startle > 0))`);
  // tự chạy (như kéo cần hết cỡ) từ phía sau, lướt sát qua con quái
  await c.eval(`(() => { const m = ${D}.mobs[${sm}]; const P = ${D}.P; m.wait = 9; P.x = m.x + 1.4; P.z = m.z + 4; ${D}.goTo({ x: m.x + 1.4, z: m.z - 30 }); })()`);
  await until(`${D}.mobs[${sm}].startle > 0`, 4000, 50);
  await c.eval(`${D}.goTo(null)`);
  log('quái', JSON.stringify(await c.eval(`(() => { const m = ${D}.mobs[${sm}], P = ${D}.P; return { d: Math.hypot(m.x - P.x, m.z - P.z).toFixed(2), st: m.startle, busy: m.view.busy(), dlg: !!document.querySelector('.w3d-sheet.open') }; })()`)));
  check(!!(await c.eval(`${D}.mobs[${sm}].startle > 0`)), 'Chạy vụt qua sát quái: quái giật mình');

  // 8. Bàn đố vui ở làng
  await c.eval(`(() => { const P = ${D}.P; P.x = -3.6; P.z = 0.2; P.vx = P.vz = 0; })()`); await wait(500);
  check((await c.eval(`document.querySelector('#wAtkTx').textContent`)) === 'CHƠI', 'Đứng cạnh Bàn đố vui: nút đổi thành CHƠI');
  await click('#wAtk'); await wait(400);
  for (const [k, sel] of [['sokoban', '.w3d-soko'], ['jenga', '.w3d-jenga'], ['lego', '.w3d-lego.tray']]) {
    await click(`[data-toy="${k}"]`); await wait(500);
    check(await c.eval(`!!document.querySelector('${sel}')`), `Mở trò ${k}`);
    await shot(`do-vui-${k}`);
    if (k === 'sokoban') { const before = await c.eval(`document.querySelector('.w3d-soko').innerHTML`); for (const d of ['0,-1', '1,0', '0,1', '-1,0']) { await click(`[data-mv="${d}"]`); await wait(80); } check((await c.eval(`document.querySelector('.w3d-soko')?.innerHTML`)) !== before, 'Đẩy đá: bấm mũi tên thì nhân vật di chuyển'); }
    if (k === 'jenga') {
      const ask = await c.eval(`document.querySelector('.w3d-pz .k b').textContent`);
      await c.eval(`(() => { const bs = [...document.querySelectorAll('.w3d-jenga button:not([disabled])')]; bs[0].click(); })()`); await wait(300);
      log('rút gỗ hỏi', ask);
    }
    if (k === 'lego') {
      // lắp đúng thứ tự câu tiếng Anh (lấy từ bảng câu tự soạn qua nghĩa tiếng Việt)
      const won = await c.eval(`(async () => {
        const src = await (await fetch('./js/w3d/puzzles.js')).text();
        const vi = document.querySelector('.w3d-pz .k b').textContent;
        const m = src.match(new RegExp("\\\\['([^']+)', '" + vi.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&') + "'\\\\]"));
        const words = m[1].replace(/[.,!?]/g, '').split(' ');
        for (const w of words) { const b = [...document.querySelectorAll('.w3d-lego.tray button:not([disabled])')].find((x) => x.textContent === w); b.click(); await new Promise((q) => setTimeout(q, 60)); }
        return !!document.querySelector('.w3d-pzres.ok');
      })()`);
      check(won, '🧱 Lắp ghép câu: ghép đúng thứ tự thì thắng');
      await shot('lap-ghep-thang');
      await wait(1800);
      const got = await c.eval(`${D}.rpg().toys?.won?.lego`);
      check(!!got, 'Thắng lần đầu trong ngày: được thưởng nguyên liệu');
      continue;
    }
    await click('[data-pz="skip"]'); await wait(600);
  }
  await click('#dClose'); await wait(300);

  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
} catch (e) { check(false, 'Lỗi', e.message); } finally { try { ws?.close(); } catch { } chrome.kill(); const bad = results.filter((r) => !r.ok).length; console.log(`${results.length - bad}/${results.length}`, bad ? 'W39_FAIL' : 'W39_PASS'); process.exit(bad ? 1 : 0); }
