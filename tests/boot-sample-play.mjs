// Kiem thu hoi quy boot() nap sample-lesson.json (v3.22.2):
// Chan rieng *sample-lesson.json* o lan mo dau -> co seeded/sampleV2 phai la false;
// Chen the nguoi hoc -> bo chan & reload -> co seeded/sampleV2 = true, nap du the mau, giu nguyen the nguoi hoc, 0 loi uncaught JS.
// Chay: python -m http.server 8080 --bind 127.0.0.1, roi node tests/boot-sample-play.mjs [--url ...]
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:8080/');
const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Khong tim thay Chrome/Edge. Dat CHROME_PATH.'); process.exit(2); }
const PORT = 9700 + Math.floor(Math.random() * 300);
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-boot-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function cdpUrl() {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const p = (await r.json()).find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { } await sleep(250); }
  throw new Error('Khong noi duoc Chrome');
}
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pend = new Map(); this.ls = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) this.ls.forEach((f) => f(m.method, m.params)); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; }
}

const sample = JSON.parse(fs.readFileSync(new URL('../data/sample-lesson.json', import.meta.url)));
const ids = sample.vocab.map(({ word }) => 'vocab|' + String(word).trim().toLowerCase());
const learner = { id: 'word|learner-keep-test', type: 'word', front: 'learner-keep-test', back: 'keep', seen: true, rung: 4 };
let ws, c, pass = false, blocked = 0;
try {
  ws = new WebSocket(await cdpUrl());
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  c = new CDP(ws);
  const errors = [];
  c.ls.push((method, params) => {
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Fetch.requestPaused') {
      blocked++;
      c.send('Fetch.failRequest', { requestId: params.requestId, errorReason: 'Failed' }).catch(console.error);
    }
  });
  const db = (fn) => c.eval(`import('./js/db.js').then(${fn})`);
  // Doi boot() thuc su chay qua khoi seed (npd40 chi duoc ghi o dong 3990 sau khoi seed)
  async function waitBoot(expected) {
    for (let i = 0; i < 150; i++) {
      const st = await c.eval(`(async () => {
        if (window.oldPage) return null;
        const d = await import('./js/db.js');
        const npd40 = await d.getMeta('npd40', false);
        if (!npd40) return null;
        return [await d.getMeta('seeded', false), await d.getMeta('sampleV2', false)];
      })()`).catch(() => null);
      if (st) {
        if (!expected) {
          if (blocked > 0) {
            assert.deepEqual(st, [false, false]);
            return;
          }
        } else if (st[0] === true && st[1] === true) {
          return;
        }
      }
      await sleep(200);
    }
    throw new Error(`Boot timeout (expected=${expected}, blocked=${blocked})`);
  }

  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Fetch.enable', { patterns: [{ urlPattern: '*sample-lesson.json*' }] });
  await c.send('Page.navigate', { url: URL0 });
  await waitBoot(false);
  assert.ok(blocked > 0, 'Sample request was never intercepted');
  await db(`d => d.put('cards', ${JSON.stringify(learner)})`);
  await c.eval('window.oldPage = true');
  await c.send('Fetch.disable');
  errors.length = 0;
  await c.send('Page.reload', { ignoreCache: true });
  await waitBoot(true);
  const cards = await db(`d => Promise.all(${JSON.stringify(ids)}.map(id => d.get('cards', id)))`);
  assert.ok(ids.length > 0, 'Sample vocab list is empty');
  assert.deepEqual(cards.map((card) => card?.id), ids);
  assert.deepEqual(await db((d) => d.get('cards', 'word|learner-keep-test')), learner);
  assert.deepEqual(errors, []);
  console.log(`PASS boot retry: blocked=${blocked}, sample cards=${ids.length}, learner preserved, 0 uncaught errors`);
  pass = true;
} catch (error) {
  console.error(error);
} finally {
  try { if (c) await Promise.race([c.send('Browser.close'), sleep(1500)]); } catch { }
  try { ws?.close(); } catch { }
  if (process.platform === 'win32' && chrome.pid) {
    try { spawnSync('taskkill', ['/T', '/F', '/PID', String(chrome.pid)], { stdio: 'ignore' }); } catch { }
  } else {
    try { chrome.kill(); } catch { }
  }
  await sleep(400);
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  catch (error) { console.warn('Cleanup warning:', error.message); }
}
process.exit(pass ? 0 : 1);
