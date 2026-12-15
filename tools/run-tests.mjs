// Chạy toàn bộ bộ kiểm thử (BUG-17 · v3.2.1).
//   node tools/run-tests.mjs          → các bộ không cần trình duyệt (dữ liệu, logic, phase*.mjs)
//   node tools/run-tests.mjs --play   → thêm các bộ chơi thử trên Chrome ẩn (cần `python -m http.server 8080` đang chạy)
// Bộ nào có mã thoát khác 0 là thất bại; cuối cùng in bảng tổng kết.
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../tests');
const play = process.argv.includes('--play');
const isBrowser = (f) => /remote-debugging-port|new WebSocket\(/.test(readFileSync(path.join(dir, f), 'utf8'));
const files = readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort();
const pure = files.filter((f) => !isBrowser(f));
const browser = files.filter(isBrowser);
const run = play ? [...pure, ...browser] : pure;

const rows = [];
for (const f of run) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8', timeout: 10 * 60_000 });
  const ok = r.status === 0;
  const last = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').filter(Boolean).pop() || '';
  rows.push({ f, ok, s: ((Date.now() - t0) / 1000).toFixed(1), last });
  console.log(`${ok ? '✅' : '❌'} ${f} (${rows.at(-1).s}s) ${ok ? '' : '→ ' + last.slice(0, 200)}`);
}
const bad = rows.filter((r) => !r.ok);
console.log(`\n${rows.length - bad.length}/${rows.length} bộ đạt${play ? '' : ` · bỏ qua ${browser.length} bộ trình duyệt (thêm --play để chạy)`}`);
process.exit(bad.length ? 1 : 0);
