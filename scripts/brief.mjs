import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createConnection } from 'node:net';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();
const probePort = (port, host = '127.0.0.1', timeoutMs = 300) => new Promise(resolve => {
  const socket = createConnection({ port, host });
  let done = false;
  const finish = inUse => {
    if (done) return;
    done = true;
    socket.destroy();
    resolve(inUse);
  };
  socket.setTimeout(timeoutMs);
  socket.once('connect', () => finish(true));
  socket.once('timeout', () => finish(false));
  socket.once('error', () => finish(false));
});
const state = read('.viepilot/TRACKER.md').split('## Current State')[1]?.split('## ')[0] ?? '';
const handoff = JSON.parse(read('.viepilot/HANDOFF.json'));
const version = JSON.parse(read('package.json')).version;
const app = read('js/balance.js').match(/export const APP_VERSION\s*=\s*['"]([^'"]+)/)?.[1];
const cache = read('sw.js').match(/^const VERSION\s*=\s*['"]([^'"]+)/m)?.[1];
console.log(git('status', '-sb'));
console.log(git('log', '-3', '--oneline'));
console.log({ version, app, cache });
console.log(state.trim());
console.log(handoff.next_action);
const portBusy = await probePort(8080);
console.log(portBusy
  ? 'port 8080: IN USE (kiem tra llama-server / http.server truoc khi chay test:play)'
  : 'port 8080: free');
const main = state.match(/\*\*Main\*\*:\s*`([a-f0-9]+)`/)?.[1];
const ref = git('branch', '-r', '--list', 'origin/main', '--format=%(objectname)');
if (!main || !ref.startsWith(main) || !handoff.main_commit?.startsWith(main) ||
    version !== app || !cache || !state.includes('v' + version) || !state.includes(cache)) {
  console.warn('Cần đối chiếu TRACKER, HANDOFF.json, phiên bản và origin/main cục bộ.');
  process.exitCode = 1;
}
