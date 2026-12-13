// Đóng gói cục bộ các thư viện chạy trên trình duyệt (Phase 26A · S3) — bỏ phụ thuộc CDN esm.sh lúc chạy.
// Chạy 1 lần khi nâng phiên bản thư viện:
//   npm install --no-save peerjs@1.5.4 qrcode@1.5.4 jsqr@1.4.0
//   node tools/vendor-libs.mjs
// Ghi `vendor/libs.manifest.json` (SHA-256) để kiểm thử phát hiện tệp bị thay đổi ngoài ý muốn.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { build } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const LIBS = [
  { name: 'peerjs', version: '1.5.4', out: 'vendor/peerjs/peerjs.esm.js', entry: "export { Peer, Peer as default } from 'peerjs';" },
  { name: 'qrcode', version: '1.5.4', out: 'vendor/qrcode/qrcode.esm.js', entry: "import QR from 'qrcode/lib/browser.js'; export const toDataURL = QR.toDataURL; export default QR;" },
  { name: 'jsqr', version: '1.4.0', out: 'vendor/jsqr/jsqr.esm.js', entry: "import jsQR from 'jsqr'; export default jsQR;" },
];

const manifest = { generated: new Date().toISOString(), libs: {} };
for (const lib of LIBS) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', lib.name, 'package.json'), 'utf8'));
  if (pkg.version !== lib.version) throw new Error(`${lib.name} cần ${lib.version}, đang có ${pkg.version}`);
  const outfile = path.join(ROOT, lib.out);
  fs.mkdirSync(path.dirname(outfile), { recursive: true });
  await build({
    stdin: { contents: lib.entry, resolveDir: ROOT, loader: 'js' },
    bundle: true, format: 'esm', minify: true, target: 'es2020', platform: 'browser',
    legalComments: 'inline', outfile, logLevel: 'error',
  });
  const buf = fs.readFileSync(outfile);
  manifest.libs[lib.name] = { version: lib.version, file: lib.out, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  console.log(`✓ ${lib.name}@${lib.version} → ${lib.out} (${(buf.length / 1024).toFixed(1)} KB)`);
}
fs.writeFileSync(path.join(ROOT, 'vendor/libs.manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('✓ vendor/libs.manifest.json');
