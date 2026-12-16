// Thời tiết dùng chung cho các thế giới 3D (v3.13.0): nắng, mây, mưa, giông, tuyết, sương mù, gió lá.
// Chỉ là hình ảnh: không đổi chỉ số, EXP hay vàng. Thời tiết đổi dần mỗi 70–140 giây theo thiên hướng của vùng.
// Cách dùng: const w = makeWeather(scene, { quality }); mỗi khung: w.update(dt, { focus, bias, fog, hemi, sun, indoor })
// fog/hemi/sun do cảnh tự đặt; thời tiết nhân thêm hệ số lên giá trị gốc nên không phá cài đặt ánh sáng có sẵn.
import * as THREE from 'three';

export const WEATHER = {
  clear: { name: 'Nắng', em: '☀️', fog: 1, light: 1 },
  cloudy: { name: 'Nhiều mây', em: '⛅', fog: 0.9, light: 0.86 },
  rain: { name: 'Mưa', em: '🌧️', fog: 0.7, light: 0.72, rain: 1 },
  storm: { name: 'Giông', em: '⛈️', fog: 0.58, light: 0.55, rain: 1.6, bolt: 1 },
  snow: { name: 'Tuyết', em: '🌨️', fog: 0.66, light: 0.9, snow: 1 },
  fog: { name: 'Sương mù', em: '🌫️', fog: 0.42, light: 0.85 },
  wind: { name: 'Gió', em: '🍃', fog: 0.95, light: 1, leaf: 1 },
};
// Thiên hướng mỗi vùng (trọng số)
export const BIAS = {
  default: { clear: 5, cloudy: 3, rain: 2, wind: 2, fog: 1, storm: 0.6 },
  mist: { fog: 5, cloudy: 2, rain: 2, clear: 1 },
  dark: { storm: 3, fog: 2, cloudy: 2, rain: 1 },
  snow: { snow: 5, cloudy: 2, clear: 1, fog: 1 },
  desert: { clear: 6, wind: 3, cloudy: 1 },
  jungle: { rain: 4, cloudy: 2, storm: 1, fog: 1, clear: 1 },
  peak: { wind: 3, snow: 2, cloudy: 2, clear: 2, fog: 1 },
};

const pickW = (bias, R = Math.random) => {
  const e = Object.entries(bias), tot = e.reduce((s, [, w]) => s + w, 0);
  let r = R() * tot;
  for (const [k, w] of e) { if ((r -= w) <= 0) return k; }
  return e[0][0];
};

export function makeWeather(scene, { quality = 'high', box = 26, height = 16 } = {}) {
  const lo = quality === 'low';
  // Mưa: các vạch ngắn (LineSegments), rơi xiên theo gió
  const NR = lo ? 500 : 1400;
  const rPos = new Float32Array(NR * 6), rv = new Float32Array(NR);
  const rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const rain = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: '#9fb8e0', transparent: true, opacity: 0, depthWrite: false }));
  rain.frustumCulled = false; rain.renderOrder = 8; scene.add(rain);
  // Tuyết, lá: điểm sáng
  const NS = lo ? 360 : 900;
  const sPos = new Float32Array(NS * 3), sv = new Float32Array(NS * 2);
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const flake = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const snowMat = new THREE.PointsMaterial({ size: 0.22, map: flake, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const snow = new THREE.Points(sGeo, snowMat); snow.frustumCulled = false; snow.renderOrder = 8; scene.add(snow);
  for (let i = 0; i < NR; i++) { rPos[i * 6] = (Math.random() - 0.5) * box * 2; rPos[i * 6 + 1] = Math.random() * height; rPos[i * 6 + 2] = (Math.random() - 0.5) * box * 2; rv[i] = 16 + Math.random() * 8; }
  for (let i = 0; i < NS; i++) { sPos[i * 3] = (Math.random() - 0.5) * box * 2; sPos[i * 3 + 1] = Math.random() * height; sPos[i * 3 + 2] = (Math.random() - 0.5) * box * 2; sv[i * 2] = Math.random() * 6; sv[i * 2 + 1] = 0.6 + Math.random() * 0.8; }
  // Tia chớp
  const boltLight = new THREE.HemisphereLight('#dfe8ff', '#556', 0); scene.add(boltLight);

  const st = { cur: 'clear', next: 'clear', k: 1, timer: 20 + Math.random() * 30, bias: 'default', boltT: 4, flash: 0, wind: 0.3, t: 0, base: null };
  const mix = { fog: 1, light: 1, rain: 0, snow: 0, leaf: 0, bolt: 0 };
  const val = (w, key, d) => (WEATHER[w][key] ?? d);
  let lastFog = null; // { near, far } do thời tiết đặt lần trước
  let lastLight = null;
  const api = {
    get state() { return st.next; },
    get info() { return WEATHER[st.next]; },
    set(w) { if (WEATHER[w]) { st.cur = st.next; st.next = w; st.k = 0; st.timer = 70 + Math.random() * 70; } },
    update(dt, { focus, bias = 'default', fog = null, hemi = null, sun = null, indoor = false, onBolt = null } = {}) {
      st.t += dt;
      if (bias !== st.bias) { st.bias = bias; if (!(BIAS[bias] || BIAS.default)[st.next]) st.timer = Math.min(st.timer, 3); }
      st.timer -= dt;
      if (st.timer <= 0) api.set(pickW(BIAS[bias] || BIAS.default));
      st.k = Math.min(1, st.k + dt / 6);
      for (const key of ['fog', 'light']) mix[key] = val(st.cur, key, 1) + (val(st.next, key, 1) - val(st.cur, key, 1)) * st.k;
      for (const key of ['rain', 'snow', 'leaf', 'bolt']) mix[key] = val(st.cur, key, 0) + (val(st.next, key, 0) - val(st.cur, key, 0)) * st.k;
      if (indoor) { mix.rain = mix.snow = mix.leaf = mix.bolt = 0; mix.fog = mix.light = 1; }
      st.wind = 0.3 + mix.rain * 0.9 + mix.leaf * 1.4;
      const fx = focus?.x || 0, fz = focus?.z || 0, fy = focus?.y || 0;
      // Mưa
      rain.visible = mix.rain > 0.02;
      if (rain.visible) {
        rain.material.opacity = Math.min(0.85, mix.rain * 0.62);
        const n = Math.floor(NR * Math.min(1, mix.rain));
        for (let i = 0; i < NR; i++) {
          let j = i * 6;
          if (i >= n) { rPos[j + 1] = rPos[j + 4] = -999; continue; }
          let y = rPos[j + 1] - rv[i] * dt;
          let x = rPos[j] + st.wind * 3 * dt, z = rPos[j + 2];
          if (y < fy - 2 || Math.abs(x - fx) > box || Math.abs(z - fz) > box) { y = fy + height * (0.6 + Math.random() * 0.4); x = fx + (Math.random() - 0.5) * box * 2; z = fz + (Math.random() - 0.5) * box * 2; }
          rPos[j] = x; rPos[j + 1] = y; rPos[j + 2] = z;
          rPos[j + 3] = x - st.wind * 0.18; rPos[j + 4] = y + 0.95; rPos[j + 5] = z;
        }
        rGeo.attributes.position.needsUpdate = true;
      }
      // Tuyết / lá bay
      const flakes = Math.max(mix.snow, mix.leaf * 0.5);
      snow.visible = flakes > 0.02;
      if (snow.visible) {
        snowMat.opacity = Math.min(0.95, flakes);
        snowMat.color.set(mix.leaf > mix.snow ? '#a7d36a' : '#ffffff');
        snowMat.size = mix.leaf > mix.snow ? 0.42 : 0.38;
        const n = Math.floor(NS * Math.min(1, flakes));
        for (let i = 0; i < NS; i++) {
          const j = i * 3;
          if (i >= n) { sPos[j + 1] = -999; continue; }
          sv[i * 2] += dt;
          let y = sPos[j + 1] - sv[i * 2 + 1] * dt * (mix.leaf > mix.snow ? 0.6 : 1.4);
          let x = sPos[j] + (Math.sin(sv[i * 2] * 1.3) * 0.6 + st.wind * 1.4) * dt, z = sPos[j + 2] + Math.cos(sv[i * 2]) * 0.4 * dt;
          if (y < fy - 1 || Math.abs(x - fx) > box || Math.abs(z - fz) > box) { y = fy + height * (0.5 + Math.random() * 0.5); x = fx + (Math.random() - 0.5) * box * 2; z = fz + (Math.random() - 0.5) * box * 2; }
          sPos[j] = x; sPos[j + 1] = y; sPos[j + 2] = z;
        }
        sGeo.attributes.position.needsUpdate = true;
      }
      // Sương mù: nhân hệ số lên giá trị gốc của cảnh (phát hiện khi cảnh tự đổi sương)
      if (fog) {
        if (!lastFog || Math.abs(fog.near - lastFog.near) > 1e-3 || Math.abs(fog.far - lastFog.far) > 1e-3) st.base = { near: fog.near, far: fog.far };
        fog.near = st.base.near * (0.4 + 0.6 * mix.fog); fog.far = st.base.far * mix.fog;
        lastFog = { near: fog.near, far: fog.far };
      }
      if (hemi && sun) {
        if (!lastLight || Math.abs(hemi.intensity - lastLight.h) > 1e-3 || Math.abs(sun.intensity - lastLight.s) > 1e-3) st.lbase = { h: hemi.intensity, s: sun.intensity };
        hemi.intensity = st.lbase.h * (0.3 + 0.7 * mix.light); sun.intensity = st.lbase.s * mix.light;
        lastLight = { h: hemi.intensity, s: sun.intensity };
      }
      // Chớp
      if (mix.bolt > 0.3) {
        st.boltT -= dt;
        if (st.boltT <= 0) { st.boltT = 5 + Math.random() * 9; st.flash = 1; onBolt?.(); }
      }
      st.flash = Math.max(0, st.flash - dt * 3.2);
      boltLight.intensity = st.flash > 0 ? (st.flash > 0.7 || (st.flash > 0.35 && st.flash < 0.5) ? 3.2 : 0.4) * st.flash : 0;
    },
    dispose() { for (const o of [rain, snow, boltLight]) scene.remove(o); rGeo.dispose(); sGeo.dispose(); rain.material.dispose(); snowMat.dispose(); flake.dispose(); },
  };
  return api;
}
