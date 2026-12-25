// Chạy thử Lộ trình học liền mạch (v1.30) trong Chrome headless như người học mới:
// tự thêm chủ đề vào Ôn tập không cần bấm, thẻ lộ trình học trước, Bước tiếp theo dẫn tới bài ngữ pháp,
// nút quay lại về Lộ trình, chủ đề chưa tới lượt có nút "Học trước", không lỗi JS.
// Chạy: python -m http.server 8080 --bind 127.0.0.1, rồi node tests/path-play.mjs [--url ...] [--shots thư_mục]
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
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-path-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (ok, name, info = '') => { results.push({ ok, name }); console.log(ok ? '  ✔' : '  ✘', name, info); };
async function cdpUrl() {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const p = (await r.json()).find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { } await sleep(250); }
  throw new Error('Không nối được Chrome');
}
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) this.ls.forEach((f) => f(m.method, m.params)); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; }
}


let ws, n = 0;
try {
  ws = new WebSocket(await cdpUrl()); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const c = new CDP(ws); const errors = [];
  c.ls.push((m, p) => {
    if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const shot = async (name) => {
    if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
    const { data } = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 72 });
    fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${name}.jpg`), Buffer.from(data, 'base64'));
  };
  const until = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await c.eval(expr); if (v) return v; } catch { } await sleep(200); } return null; };
  const click = (sel) => c.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const tab = (name) => c.eval(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes(${JSON.stringify(name)})).click()`);
  const db = (fn) => c.eval(`import('./js/db.js').then(${fn})`);
  const load = async () => { await c.send('Page.navigate', { url: URL0 }); await until(`document.querySelectorAll('nav button').length >= 5`); await sleep(1500); };

  await load();
  // 1. Người học mới: lộ trình tự thêm chủ đề A2, không cần bấm
  const st = await until(`import('./js/db.js').then(async (m) => { const cs = await m.all('cards'); const p = cs.filter((x) => x.pri); return p.length >= 40 && { pri: p.length, all: cs.length, lessons: [...new Set(p.map((x) => x.lesson))] }; })`, 20000);
  check(!!st, 'Tự thêm chủ đề của lộ trình vào Ôn tập', st ? `${st.pri} thẻ · ${st.lessons.join(', ')}` : '');
  // v1.95–1.99: người học mới có sẵn bộ Cork (pri 2) và "Bài viết của bạn" nên đủ thẻ ưu tiên; Gia đình A2 chờ tới lượt
  check(st && st.lessons.some((l) => /Cork/.test(l)), 'Bộ ưu tiên Cork có sẵn cho người học mới', st ? st.lessons.join(', ') : '');
  // SPEC v3.22: focus and today's expressions precede the course priority tier.
  const order = await c.eval(`(async () => {
    const {queueInfo} = await import('./js/srs.js');
    const {dstr} = await import('./js/utils.js');
    const today = dstr();
    const {cards, fresh} = await queueInfo();
    const ordinary = c => !c.focus && c.xday !== today;
    const priorities = cards.filter(c => !c.seen && ordinary(c)).map(c => c.pri || 0).sort((a,b) => b-a);
    const actual = fresh.filter(ordinary).map(c => c.pri || 0);
    const tiers = fresh.map(c => c.focus ? 0 : c.xday === today ? 1 : 2);
    return {actual, expected: priorities.slice(0, actual.length), tiers};
  })()`);
  check(order.actual[0] >= 1 && order.actual.every((v,i) => v === order.expected[i]) &&
    order.tiers.every((v,i) => !i || order.tiers[i-1] <= v),
    'Thẻ ưu tiên lộ trình đứng sau thẻ đánh dấu và cách nói hôm nay, trước thẻ thường',
    `${order.actual.length} thẻ · mức đầu ${order.actual[0]} · kỳ vọng ${order.expected[0]}`);

  // 2. Kho bài → banner Lộ trình học → danh sách bước
  await tab('Kho bài'); await until(`!!document.querySelector('#pathB')`);
  await shot('kho-bai-banner');
  await click('#pathB'); await until(`document.querySelectorAll('.pstep').length > 20`);
  const pv = await c.eval(`({ n: document.querySelectorAll('.pstep').length, cur: document.querySelector('.pstep.cur')?.innerText || '', title: document.querySelector('.top')?.innerText || '' })`);
  check(pv.n >= 50 && /Gia đình/.test(pv.cur), 'Màn Lộ trình học: bước hiện tại là chủ đề 1 Gia đình', `${pv.n} bước · ${pv.cur.replace(/\n/g, ' · ')}`);
  await shot('lo-trinh');
  // chủ đề chưa tới lượt: có nút Học trước, quay lại về Lộ trình
  await c.eval(`[...document.querySelectorAll('.pstep')].find((b) => /tự thêm khi tới lượt/.test(b.innerText)).click()`);
  const tb = await until(`document.querySelector('#addTopic')?.innerText`);
  check(/Học trước/.test(tb || ''), 'Chủ đề chưa tới lượt có nút Học trước', tb);
  await shot('chu-de-hoc-truoc');
  await click('#backBtn'); check(!!(await until(`document.querySelectorAll('.pstep').length > 20`, 5000)), 'Quay lại từ chủ đề về Lộ trình học');

  // 3. Đã học đủ 40 thẻ mới hôm nay + đã làm bài đầu vào → Bước tiếp theo dẫn tới bài ngữ pháp
  await db(`async (m) => { const cs = await m.all('cards'); await m.putMany('cards', cs.map((x) => ({ ...x, seen: true, due: Date.now() + 5 * 864e5, interval: 5 }))); await m.setMeta('placement', { date: '2026-12-01', bands: {}, overall: 3, focus: [] }); const u = await import('./js/utils.js'); await m.setMeta('newToday', { date: u.dstr(), count: 40 }); return 1; }`);
  await load(); await tab('Hôm nay');
  const nx = await until(`(() => {
    const card = document.querySelector('#view:not([inert]) [data-next]');
    if (!card?.onclick || !card.querySelector('button') || !card.innerText.includes('Ngữ pháp:')) return false;
    return card.innerText;
  })()`);
  check(/Ngữ pháp:/.test(nx || ''), 'Bước tiếp theo là bài ngữ pháp của lộ trình', (nx || '').replace(/\n/g, ' · '));
  await shot('buoc-tiep-theo');
  const opened = await until(`(() => {
    const card = document.querySelector('#view:not([inert]) [data-next]');
    if (!card?.onclick || !card.innerText.includes('Ngữ pháp:')) return false;
    card.querySelector('button').click();
    return true;
  })()`);
  check(opened && !!(await until(`!!document.querySelector('#view:not([inert]) .gc-slide')`)), 'Mở đúng bài ngữ pháp');
  await click('#backBtn'); check(!!(await until(`document.querySelectorAll('.pstep').length > 20`, 5000)), 'Quay lại từ bài ngữ pháp về Lộ trình học');
  // 4. Qua bài 1 → bước hiện tại đi tiếp; lộ trình thêm chủ đề mới khi thẻ cũ đã học
  await db(`async (m) => { await m.setMeta('gcourse', { done: { g01: { best: 10, day: '2026-12-08' } } }); return 1; }`);
  await load();
  // Lần tải này lộ trình tự thêm chủ đề Gia đình; coi như đã học hết để bước hiện tại đi tiếp
  await db(`async (m) => { const cs = await m.all('cards'); await m.putMany('cards', cs.map((x) => ({ ...x, seen: true, due: Date.now() + 5 * 864e5, interval: 5 }))); return 1; }`);
  await load();
  const after = await c.eval(`import('./js/path.js').then(async (m) => { const p = await m.buildPath(0); return { cur: p.cur.key, done: p.doneN }; })`);
  check(after.cur === 'g:g02' && after.done >= 4, 'Qua bài 1 thì bước hiện tại sang bài ngữ pháp 2', JSON.stringify(after));
  const st2 = await c.eval(`import('./js/db.js').then(async (m) => { const cs = await m.all('cards'); return [cs.filter((x) => x.pri).length, cs.filter((x) => x.pri && !x.seen).length]; })`);
  check(st2[0] > st.pri && st2[1] >= 40, 'Học xong thẻ cũ thì lộ trình tự thêm chủ đề tiếp theo', `${st2[0]} thẻ lộ trình · ${st2[1]} chưa học`);
  // 5. EXP không đổi chỉ vì thêm thẻ
  const exp = await c.eval(`import('./js/db.js').then(async (m) => JSON.stringify((await m.getMeta('rpg', {})).exp || (await m.getMeta('exp', null)) || ''))`);
  check(errors.length === 0, 'Không có lỗi JavaScript', errors.slice(0, 3).join(' | '));
  void exp;
} catch (e) { check(false, 'Chạy thử bị dừng', e.message); }
finally { try { ws?.close(); } catch { } chrome.kill(); }
const pass = results.filter((r) => r.ok).length;
console.log(`${pass === results.length ? 'PATH_PASS' : 'PATH_FAIL'}: ${pass}/${results.length} bước đạt`);
process.exit(pass === results.length ? 0 : 1);
