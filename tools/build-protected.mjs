// Pipeline đóng gói & bảo vệ Frontend cho bản Production trên Vercel (Phase 24B · v1.74.0)
// - Giữ nguyên mã nguồn gốc sạch sẽ trong repo để dễ bảo trì
// - Xuất thư mục dist/ đã nén minify + xóa sạch chú thích/sourcemap + mã hóa chuỗi nhạy cảm bằng String.fromCharCode
// Chạy: npm run build:prod

import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const BANNER = '/*! © 2026 Le Ba Dang Hoang - DHsystem | DHSYS-LBDH-2026-IMND-7F3A9C | Proprietary */\n';

const STATIC_FILES = ['manifest.webmanifest', 'robots.txt', 'LICENSE-PROPRIETARY.txt'];
const STATIC_DIRS = ['icons', 'img', 'assets', 'data', 'vendor'];
const CSS_FILES = ['styles.css', 'world3d.css', 'game-combat.css', 'game-farm.css'];
const SENSITIVE_MODULES = new Set(['js/anti-cheat.js', 'js/guard-ui.js', 'js/donate-guard.js']);
const OBFUSCATE_STRINGS = [
  'DHSYS-LBDH-2026-IMND-7F3A9C#v173',
  'DHSYS-LBDH-2026-IMND-7F3A9C',
  '052275580101',
  '0344.851.713',
  '11b3e1110213fc077c1f4dc245fd808b23ec10fba8599351a43dc513b9fbd6ff',
];

function encodeAsCharCodes(str) {
  const codes = Array.from(str).map((ch) => ch.charCodeAt(0)).join(',');
  return `String.fromCharCode(${codes})`;
}

function obfuscateSensitiveLiterals(code) {
  let out = code;
  for (const lit of OBFUSCATE_STRINGS) {
    const dq = JSON.stringify(lit);
    const sq = `'${lit}'`;
    const encoded = encodeAsCharCodes(lit);
    out = out.split(dq).join(encoded).split(sq).join(encoded);
  }
  return out;
}

function rewriteBareThreeImports(code, relPath) {
  const dir = path.posix.dirname(relPath.replace(/\\/g, '/'));
  let relThree = path.posix.relative(dir, 'vendor/three/three.module.min.js');
  if (!relThree.startsWith('.')) relThree = './' + relThree;
  let relAddons = path.posix.relative(dir, 'vendor/three/addons');
  if (!relAddons.startsWith('.')) relAddons = './' + relAddons;
  return code
    .replace(/from\s*["']three["']/g, `from"${relThree}"`)
    .replace(/from\s*["']three\/addons\/([^"']+)["']/g, (_, sub) => `from"${relAddons}/${sub}"`)
    .replace(/import\(\s*["']three["']\s*\)/g, `import("${relThree}")`)
    .replace(/import\(\s*["']three\/addons\/([^"']+)["']\s*\)/g, (_, sub) => `import("${relAddons}/${sub}")`);
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === 'tts_cache' || ent.name === 'promo' || ent.name === 'raw') continue;
    // Keep full scans for source verification only. Ship the individual figures.
    if (src === path.join(ROOT, 'assets', 'workbook45') && /^\d+\.webp$/.test(ent.name)) continue;
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function walkJs(dir, relBase = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
    if (ent.isDirectory()) out.push(...walkJs(full, rel));
    else if (ent.name.endsWith('.js')) out.push({ full, rel });
  }
  return out;
}

async function run() {
  const t0 = Date.now();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // 1) Static files & directories
  for (const f of STATIC_FILES) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(DIST, f));
  }
  for (const d of STATIC_DIRS) copyDir(path.join(ROOT, d), path.join(DIST, d));

  // 2) index.html (xóa comment thừa, giữ nguyên comment dấu bản quyền tác giả & meta cấu trúc)
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlClean = htmlSrc
    .replace(/<!--(?!\s*Dau ban quyen:)[\s\S]*?-->/g, '')
    .replace(/\n{2,}/g, '\n');
  fs.writeFileSync(path.join(DIST, 'index.html'), htmlClean, 'utf8');

  // 3) Minify CSS (0 comment, 0 sourcemap)
  let rawBytes = 0;
  let outBytes = 0;
  for (const cf of CSS_FILES) {
    const p = path.join(ROOT, cf);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8');
    rawBytes += Buffer.byteLength(src);
    const res = await transform(src, { loader: 'css', minify: true, legalComments: 'none' });
    const finalCss = BANNER + res.code;
    outBytes += Buffer.byteLength(finalCss);
    fs.writeFileSync(path.join(DIST, cf), finalCss, 'utf8');
  }

  // 4) Minify + Obfuscate tất cả module JS (app.js, sw.js, js/**/*.js)
  const jsFiles = [
    { full: path.join(ROOT, 'app.js'), rel: 'app.js' },
    { full: path.join(ROOT, 'sw.js'), rel: 'sw.js' },
    ...walkJs(path.join(ROOT, 'js'), 'js'),
  ];

  for (const { full, rel } of jsFiles) {
    const src = fs.readFileSync(full, 'utf8');
    rawBytes += Buffer.byteLength(src);
    const res = await transform(src, {
      loader: 'js',
      minify: true,
      legalComments: 'none',
      drop: ['debugger'],
      target: 'es2022',
      charset: 'utf8',
    });
    let code = rewriteBareThreeImports(res.code, rel);
    if (SENSITIVE_MODULES.has(rel)) {
      code = obfuscateSensitiveLiterals(code);
    }
    const finalJs = BANNER + code;
    outBytes += Buffer.byteLength(finalJs);
    const dst = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, finalJs, 'utf8');
  }

  // 5) Viết lại bare import 'three' trong dist/vendor/three/addons/**/*.js (để KHÔNG phụ thuộc importmap!)
  const addonJs = walkJs(path.join(DIST, 'vendor/three/addons'), 'vendor/three/addons');
  for (const { full, rel } of addonJs) {
    const src = fs.readFileSync(full, 'utf8');
    fs.writeFileSync(full, rewriteBareThreeImports(src, rel), 'utf8');
  }

  const savedPct = rawBytes ? Math.round((1 - outBytes / rawBytes) * 100) : 0;
  console.log(`Protected build complete in ${Date.now() - t0}ms:`);
  console.log(`  JS/CSS files protected: ${jsFiles.length + CSS_FILES.length}`);
  console.log(`  Size: ${(rawBytes / 1024).toFixed(1)} KB -> ${(outBytes / 1024).toFixed(1)} KB (-${savedPct}%)`);
  console.log(`  Sourcemaps: 0 (.map disabled)`);
}

run().catch((err) => {
  console.error('Protected build failed:', err);
  process.exit(1);
});
