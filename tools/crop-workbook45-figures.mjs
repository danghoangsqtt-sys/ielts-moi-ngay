// Cắt hình minh họa Workbook Band 4–5 từ trang quét assets/workbook45/<trang>.webp
// theo ô {figure:[x,y,w,h]} trong js/wb45-text*.js → assets/workbook45/figures/<trang>-<vị trí>.webp.
// Bản build chỉ phát hành hình đã cắt (tools/build-protected.mjs bỏ qua trang quét nguyên).
// Chạy: node tools/crop-workbook45-figures.mjs [--check]   (cần Chrome/Edge; không thêm thư viện)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets', 'workbook45');
const OUT = path.join(SRC, 'figures');
const PAGE_W = 1650, PAGE_H = 2126;

export async function figureList() {
  const list = [];
  for (const name of ['wb45-text1.js', 'wb45-text4.js', 'wb45-text7.js', 'wb45-text10.js']) {
    const lessons = (await import(pathToFileURL(path.join(ROOT, 'js', name)).href)).default;
    for (const [page, parts] of Object.entries(lessons))
      parts.forEach((part, pos) => { if (part?.figure) list.push({ page: Number(page), pos, box: part.figure }); });
  }
  return list;
}

const list = await figureList();
const bad = list.filter(({ box: [x, y, w, h] }) => !(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= PAGE_W && y + h <= PAGE_H));
if (bad.length) { console.error('Ô hình vượt trang:', bad.map(f => f.page + '-' + f.pos).join(', ')); process.exit(1); }

if (process.argv.includes('--check')) {
  const missing = list.filter(f => !fs.existsSync(path.join(OUT, `${f.page}-${f.pos}.webp`)));
  console.log(`${list.length} hình · thiếu ${missing.length}`, missing.map(f => f.page + '-' + f.pos).join(' '));
  process.exit(missing.length ? 1 : 0);
}

const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find(p => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge. Đặt CHROME_PATH.'); process.exit(2); }
const PORT = 9400 + Math.floor(Math.random() * 300);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb45-crop-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let ws;
try {
  let url;
  for (let i = 0; i < 40 && !url; i++) {
    try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch { }
    if (!url) await sleep(250);
  }
  if (!url) throw new Error('Không nối được Chrome');
  ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const evaluate = expression => new Promise((res, rej) => {
    pend.set(++id, m => m.error || m.result?.exceptionDetails ? rej(new Error(m.error?.message || m.result.exceptionDetails.exception?.description)) : res(m.result.result.value));
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  });
  fs.mkdirSync(OUT, { recursive: true });
  const keep = new Set();
  for (const page of [...new Set(list.map(f => f.page))]) {
    const data = 'data:image/webp;base64,' + fs.readFileSync(path.join(SRC, page + '.webp')).toString('base64');
    const boxes = list.filter(f => f.page === page);
    const out = await evaluate(`(async () => {
      const img = new Image(); img.src = ${JSON.stringify(data)}; await img.decode();
      return ${JSON.stringify(boxes.map(f => f.box))}.map(([x, y, w, h]) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
        return c.toDataURL('image/webp', 0.82).split(',')[1];
      });
    })()`);
    boxes.forEach((f, i) => {
      const name = `${f.page}-${f.pos}.webp`; keep.add(name);
      fs.writeFileSync(path.join(OUT, name), Buffer.from(out[i], 'base64'));
    });
  }
  for (const name of fs.readdirSync(OUT)) if (!keep.has(name)) fs.rmSync(path.join(OUT, name));
  const bytes = [...keep].reduce((s, n) => s + fs.statSync(path.join(OUT, n)).size, 0);
  console.log(`Đã cắt ${keep.size} hình · ${(bytes / 1024).toFixed(0)} KB → assets/workbook45/figures`);
} finally {
  ws?.close(); chrome.kill();
  await sleep(300); try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { }
}
