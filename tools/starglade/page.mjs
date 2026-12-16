// Phục vụ tệp Starglade từ ổ đĩa cho Chromium không giao diện; móc WebGLRenderer.render để lấy scene đang vẽ.
// Dùng bởi tools/starglade/pilots.mjs. Cần cài tạm (không ghi vào package.json): npm i --no-save playwright-core three@0.187.0
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.gz': 'application/octet-stream', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

export async function openStarglade(root, { width = 900, height = 900, headless = true } = {}) {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.route('http://sg.local/**', async (route) => {
    const url = new URL(route.request().url());
    let p = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    if (p.endsWith('/')) p += 'index.html';
    try {
      let body = await readFile(join(root, p));
      if (/three-[\w-]+\.js$/.test(p)) {
        const s = body.toString('utf8').replace('this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0)', 'this.render=function(e,t){globalThis.__lastScene=e;globalThis.__lastCam=t;globalThis.__renderer=this;if(t!==void 0&&t.isCamera!==!0)');
        body = Buffer.from(s);
      }
      if (p === 'sw.js') body = Buffer.from('// tắt');
      await route.fulfill({ status: 200, body, contentType: MIME[extname(p)] || 'application/octet-stream' });
    } catch { await route.fulfill({ status: 404, body: 'nf' }); }
  });
  await page.goto('http://sg.local/index.html');
  return { browser, page };
}
