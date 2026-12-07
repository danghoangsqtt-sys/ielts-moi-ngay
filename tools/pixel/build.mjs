// Dựng hình pixel: assets/<module>/<tên>.px  →  <tên>.svg + index.json mỗi module + assets/manifest.json
// Chạy: node tools/pixel/build.mjs   (chỉ dùng khi sửa hình; app không cần bước build)
//
// Tệp .px:
//   # name: Slime xanh          ← tên hiển thị (tiếng Việt)
//   # en: Green slime           ← tên tiếng Anh (dùng làm từ vựng trong game)
//   # tags: monster, lv1        ← tuỳ chọn
//   # pal: x=#123456 z=#abcdef  ← màu riêng của hình, đè lên bảng màu chung
//   ................            ← lưới vuông, mỗi ký tự là 1 pixel, '.' là trong suốt
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const ASSETS = join(ROOT, 'assets');
const BUDGET_KB = 600; // cả gói hình nhẹ, tải một lần rồi lưu trên máy

// Bảng màu chung (dựa trên bảng Sweetie 16, bảng màu dùng tự do), thêm vài màu da, gỗ, vàng
const PAL = {
  k: '#1a1c2c', d: '#333c57', S: '#566c86', s: '#94b0c2', w: '#f4f4f4',
  p: '#5d275d', r: '#b13e53', R: '#ef7d57', y: '#ffcd75', o: '#c98b3a',
  l: '#a7f070', g: '#38b764', G: '#257179', b: '#29366f', B: '#3b5dc9', c: '#41a6f6', C: '#73eff7',
  t: '#f2c5a0', T: '#c88d66', n: '#8b5a2b', N: '#5a3820', P: '#a05ccf', m: '#e8e0c8',
};

function parse(file) {
  const meta = { pal: {} }; const rows = [];
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trimEnd();
    const m = line.match(/^#\s*(\w+):\s*(.*)$/);
    if (m) {
      if (m[1] === 'pal') for (const kv of m[2].split(/\s+/)) { const [k, v] = kv.split('='); if (k && v) meta.pal[k] = v; }
      else meta[m[1]] = m[2].trim();
    } else if (line && !line.startsWith('#')) rows.push(line.trim());
  }
  const size = Math.max(rows.length, ...rows.map((r) => r.length));
  if (size > 32) throw new Error(`${file}: hình quá lớn (${size}px), tối đa 32`);
  return { meta, rows, size };
}

function toSvg({ meta, rows, size }, file) {
  const pal = { ...PAL, ...meta.pal }; const byColor = {}; // mỗi màu một <path>: nhẹ hơn nhiều so với từng <rect>
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ch = row[x]; let w = 1;
      while (row[x + w] === ch) w++;
      if (ch !== '.' && ch !== ' ') {
        if (!pal[ch]) throw new Error(`${file}: ký tự màu "${ch}" chưa có trong bảng màu (dòng ${y + 1})`);
        (byColor[pal[ch]] ||= []).push(`M${x} ${y}h${w}v1h-${w}z`);
      }
      x += w;
    }
  });
  const paths = Object.entries(byColor).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><title>${(meta.en || meta.name || '').replace(/[<&]/g, '')}</title>${paths}</svg>\n`;
}

const manifest = { version: 1, built: new Date().toISOString().slice(0, 10), modules: {} }; let total = 0;
for (const mod of readdirSync(ASSETS).filter((d) => statSync(join(ASSETS, d)).isDirectory()).sort()) {
  const dir = join(ASSETS, mod); const items = [];
  const walk = (d) => readdirSync(d).sort().forEach((f) => {
    const p = join(d, f);
    if (statSync(p).isDirectory()) return walk(p);
    if (f.endsWith('.px')) {
      const sp = parse(p);
      if (!sp.rows.length) { // .px chỉ có phần đầu (tên, nguồn): mô tả cho ảnh .png/.webp cùng tên, ví dụ hình Kenney
        const raster = ['.webp', '.png'].map((e) => p.replace(/\.px$/, e)).find((x) => existsSync(x));
        if (!raster) throw new Error(`${p}: không có lưới pixel và cũng không có ảnh cùng tên`);
        items.push({ id: f.replace(/\.px$/, ''), file: relative(ASSETS, raster).replace(/\\/g, '/'), name: sp.meta.name || '', en: sp.meta.en || '', tags: (sp.meta.tags || '').split(',').map((s) => s.trim()).filter(Boolean), source: sp.meta.source || undefined, size: 16, bytes: statSync(raster).size });
        return;
      }
      const svg = toSvg(sp, p); const out = p.replace(/\.px$/, '.svg');
      writeFileSync(out, svg);
      const raster = ['.webp', '.png'].map((e) => p.replace(/\.px$/, e)).find((x) => existsSync(x)); // ảnh VRoid trùng tên thì dùng ảnh, .svg làm dự phòng
      const use = raster || out;
      items.push({ id: f.replace(/\.px$/, ''), file: relative(ASSETS, use).replace(/\\/g, '/'), fallback: raster ? relative(ASSETS, out).replace(/\\/g, '/') : undefined, name: sp.meta.name || '', en: sp.meta.en || '', tags: (sp.meta.tags || '').split(',').map((s) => s.trim()).filter(Boolean), size: sp.size, bytes: raster ? statSync(raster).size : Buffer.byteLength(svg) });
    } else if (/\.(webp|png)$/.test(f) && !existsSync(p.replace(/\.(webp|png)$/, '.px'))) {
      // Hình làm từ VRoid / công cụ khác: thả .webp vào thư mục module là được đưa vào manifest
      items.push({ id: f.replace(/\.(webp|png)$/, ''), file: relative(ASSETS, p).replace(/\\/g, '/'), name: '', en: '', tags: ['raster'], bytes: statSync(p).size });
    }
  });
  walk(dir);
  const bytes = items.reduce((a, x) => a + x.bytes, 0); total += bytes;
  writeFileSync(join(dir, 'index.json'), JSON.stringify({ module: mod, count: items.length, bytes, items }, null, 2) + '\n');
  manifest.modules[mod] = { count: items.length, bytes, index: `${mod}/index.json`, files: items.map((x) => x.file) };
}
manifest.totalBytes = total;
writeFileSync(join(ASSETS, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Đã dựng ${Object.values(manifest.modules).reduce((a, m) => a + m.count, 0)} hình, ${(total / 1024).toFixed(1)} KB (ngân sách ${BUDGET_KB} KB)`);
if (total > BUDGET_KB * 1024) { console.error('Vượt ngân sách dung lượng!'); process.exit(1); }
