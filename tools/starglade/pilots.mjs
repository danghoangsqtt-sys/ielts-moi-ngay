// Xuất Lữ khách (Pilot) Starglade: lưới có xương + 4 hoạt ảnh Idle/Walk/Run/Attack → assets/sg/pilots/<id>.glb
// Chạy: node tools/starglade/pilots.mjs <thư mục starglade-astra> assets/sg/pilots Sola,Kiri,...
// Cách làm: mở trang chọn Pilot của Starglade trong Chrome, ghi lại tư thế xương từng khung (~30 khung/giây),
// cắt vòng lặp liền mạch, thu gọn thuộc tính (màu, trọng số uint8), xuất bằng GLTFExporter ngay trong trang.
// Cần cài tạm: npm i --no-save playwright-core three@0.187.0 (Chrome cài sẵn trên máy).
import { openStarglade } from './page.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [root, outDir, list] = process.argv.slice(2);
const names = (list || 'Sola').split(',');
await mkdir(outDir, { recursive: true });
const here = dirname(fileURLToPath(import.meta.url));
const threeDir = join(here, '..', '..', 'node_modules', 'three');
const { browser, page } = await openStarglade(root);
await page.route('http://sg.local/__x/**', async (route) => {
  const p = new URL(route.request().url()).pathname.replace('/__x/', '');
  let src;
  if (p === 'three.module.js') src = await readFile(join(threeDir, 'build', 'three.module.js'), 'utf8');
  else if (p === 'three.core.js') src = await readFile(join(threeDir, 'build', 'three.core.js'), 'utf8');
  else src = (await readFile(join(threeDir, 'examples', 'jsm', 'exporters', 'GLTFExporter.js'), 'utf8')).replace(/from 'three'/g, "from './three.module.js'");
  await route.fulfill({ status: 200, body: src, contentType: 'text/javascript' });
});
await page.waitForTimeout(3000);
await page.getByText('Play', { exact: true }).first().click();
await page.waitForTimeout(6000);

for (const name of names) {
  await page.getByRole('button', { name: `Choose ${name}`, exact: true }).click();
  await page.waitForTimeout(2500);
  const clips = {};
  for (const motion of ['Idle', 'Walk', 'Run', 'Attack']) {
    await page.getByRole('button', { name: motion, exact: true }).click();
    await page.waitForTimeout(motion === 'Attack' ? 30 : 600);
    const dur = { Idle: 4, Walk: 2.4, Run: 2, Attack: 2.2 }[motion];
    clips[motion] = await page.evaluate(async (dur) => {
      const scene = globalThis.__lastScene;
      let sk = null; scene.traverse((o) => { if (!sk && o.isSkinnedMesh && o.material.type === 'MeshPhongMaterial') sk = o; });
      let rootG = sk; while (rootG.parent && rootG.parent !== scene) rootG = rootG.parent;
      const nodes = []; rootG.traverse((o) => { if (o !== rootG && !o.isMesh) nodes.push(o); });
      const frames = [];
      const t0 = performance.now();
      await new Promise((res) => {
        const step = () => {
          const t = (performance.now() - t0) / 1000;
          frames.push({ t, n: nodes.map((o) => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()]) });
          if (t < dur) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
      return frames;
    }, dur);
  }
  // Cắt vòng lặp liền mạch (khung giống khung đầu nhất sau 0,45 s) và hạ còn ~30 khung/giây
  for (const [motion, frames] of Object.entries(clips)) {
    const dist = (a, b) => { let d = 0; for (let i = 0; i < a.n.length; i++) for (let k = 3; k < 7; k++) d += (a.n[i][k] - b.n[i][k]) ** 2; return d; };
    let end = frames.length - 1;
    if (motion !== 'Attack') {
      let best = Infinity;
      for (let i = 1; i < frames.length; i++) if (frames[i].t - frames[0].t > (motion === 'Idle' ? 1.2 : 0.45)) { const d = dist(frames[0], frames[i]); if (d < best) { best = d; end = i; } }
    }
    const kept = [];
    for (let i = 0; i <= end; i++) if (!kept.length || frames[i].t - kept[kept.length - 1].t >= 1 / 31 || i === end) kept.push(frames[i]);
    if (motion !== 'Attack') kept[kept.length - 1] = { t: kept[kept.length - 1].t, n: frames[0].n };
    clips[motion] = kept;
  }
  // Đặt tên nút, dựng clip, xuất glb
  const glb = await page.evaluate(async ({ clips, name }) => {
    const T = await import('http://sg.local/__x/three.module.js');
    const { GLTFExporter } = await import('http://sg.local/__x/GLTFExporter.js');
    const scene = globalThis.__lastScene;
    let sk = null; scene.traverse((o) => { if (!sk && o.isSkinnedMesh && o.material.type === 'MeshPhongMaterial') sk = o; });
    let rootG = sk; while (rootG.parent && rootG.parent !== scene) rootG = rootG.parent;
    const nodes = []; rootG.traverse((o) => { if (o !== rootG && !o.isMesh) nodes.push(o); });
    nodes.forEach((o, i) => { o.name = (o.isBone ? 'b' : 'g') + i; });
    rootG.name = name;
    const out = [];
    for (const [motion, frames] of Object.entries(clips)) {
      const times = new Float32Array(frames.map((f) => f.t - frames[0].t));
      const tracks = [];
      nodes.forEach((o, i) => {
        const P = [], Q = [], S = [];
        let moves = false;
        for (const f of frames) { const v = f.n[i]; P.push(v[0], v[1], v[2]); Q.push(v[3], v[4], v[5], v[6]); S.push(v[7], v[8], v[9]); }
        const varies = (a, k) => { for (let j = k; j < a.length; j++) if (Math.abs(a[j] - a[j % k]) > 1e-4) return true; return false; };
        if (varies(Q, 4)) tracks.push(new T.QuaternionKeyframeTrack(o.name + '.quaternion', times, Q));
        if (varies(P, 3)) tracks.push(new T.VectorKeyframeTrack(o.name + '.position', times, P));
        if (varies(S, 3)) tracks.push(new T.VectorKeyframeTrack(o.name + '.scale', times, S));
      });
      out.push(new T.AnimationClip(motion, times[times.length - 1], tracks));
    }
    // Bỏ lớp viền (vẽ lại trong app) để nhẹ tệp
    const drop = []; rootG.traverse((o) => { if (o.isSkinnedMesh && o.material.type !== 'MeshPhongMaterial') drop.push(o); });
    drop.forEach((o) => o.parent.remove(o));
    rootG.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      g.deleteAttribute('alloy');
      const c = g.attributes.color;
      if (c) { const a = new Uint8Array(c.count * 3); for (let i = 0; i < a.length; i++) a[i] = Math.round(Math.min(1, Math.max(0, c.array[i])) * 255); g.setAttribute('color', new T.BufferAttribute(a, 3, true)); }
      const w = g.attributes.skinWeight;
      if (w) {
        const a = new Uint8Array(w.count * 4);
        for (let v = 0; v < w.count; v++) { let sum = 0; for (let k = 0; k < 4; k++) { a[v * 4 + k] = Math.round(w.array[v * 4 + k] * 255); sum += a[v * 4 + k]; } a[v * 4] += 255 - sum; }
        g.setAttribute('skinWeight', new T.BufferAttribute(a, 4, true));
        const j = g.attributes.skinIndex; g.setAttribute('skinIndex', new T.BufferAttribute(Uint8Array.from(j.array), 4));
      }
    });
    const saved = rootG.parent; const pos = rootG.position.clone(); const rot = rootG.quaternion.clone();
    rootG.position.set(0, 0, 0); rootG.quaternion.identity();
    const buf = await new GLTFExporter().parseAsync(rootG, { binary: true, animations: out, onlyVisible: false });
    rootG.position.copy(pos); rootG.quaternion.copy(rot);
    drop.forEach((o) => sk.parent.add(o));
    const bytes = new Uint8Array(buf); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, { clips, name });
  const b = Buffer.from(glb, 'base64');
  await writeFile(join(outDir, `${name.toLowerCase()}.glb`), b);
  console.log(name, (b.length / 1024).toFixed(0), 'KB');
}
await browser.close();
