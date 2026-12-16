// Hiệu ứng chiêu thức kiểu Starglade dùng chung cho Thảo Nguyên, Thế giới 3D, Thủ Thành 3D.
// Một bộ VFX gắn vào scene: hạt sáng (một Points dùng chung), vòng sóng, cột sáng, tia, gai, vết chém, vệt đuôi.
// Mọi hiệu ứng tự huỷ khi hết thời gian; gọi vfx.update(dt) mỗi khung, vfx.dispose() khi rời màn.
import * as THREE from 'three';

// Màu theo hệ (khớp ELEMENTS trong pet-data.js) + màu phe Starglade
export const ELEM_FX = {
  fire: [0xff7a1a, 0xffe08a], water: [0x22b8ff, 0xb8f1ff], grass: [0x3ddc84, 0xd9ffb0], thunder: [0xffd21f, 0xfffbd0],
  light: [0xffc84a, 0xffffff], earth: [0xc08a3e, 0xffe2a8], shadow: [0x9b5cff, 0xf0d9ff], ice: [0x7dd3fc, 0xf0fbff],
  tide: [0x0bdbff, 0xd8f8ff], ember: [0xff2549, 0xffc46b], holy: [0xfacc15, 0xfffbe6], poison: [0x84cc16, 0xecfccb],
};
const lighten = (h) => { const c = new THREE.Color(h); return c.lerp(new THREE.Color(0xffffff), 0.6).getHex(); };
const elemColors = (e) => ELEM_FX[e] || (typeof e === 'number' ? [e, lighten(e)] : typeof e === 'string' && e[0] === '#' ? [parseInt(e.slice(1), 16), lighten(e)] : e?.isColor ? [e.getHex(), lighten(e)] : ELEM_FX.light);

let glowTexCache = null;
function glowTex() {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  r.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  glowTexCache = new THREE.CanvasTexture(c);
  glowTexCache.colorSpace = THREE.SRGBColorSpace;
  return glowTexCache;
}
// Vệt vòng có viền sáng mờ dần vào trong (cho sóng xung kích, phù chú)
let runeTexCache = null;
function runeTex() {
  if (runeTexCache) return runeTexCache;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 20, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0)');
  r.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  r.addColorStop(0.9, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { // khắc phù văn nhỏ quanh vòng
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a + 0.18) * 50, 64 + Math.sin(a + 0.18) * 50); g.stroke();
  }
  runeTexCache = new THREE.CanvasTexture(c);
  runeTexCache.colorSpace = THREE.SRGBColorSpace;
  return runeTexCache;
}

const add = (color, opacity = 1, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...extra });
const GEO = {};
const geo = (k, f) => (GEO[k] ||= f());

/**
 * @param {THREE.Scene} scene
 * @param {{max?: number, quality?: 'low'|'mid'|'high'}} opts
 */
export function makeVfx(scene, { max = 900, quality = 'high' } = {}) {
  const lowQ = quality === 'low';
  const MAXP = lowQ ? Math.round(max * 0.45) : max;
  // ---- Hạt sáng dùng chung ----
  const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pSize = new Float32Array(MAXP);
  const pVel = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pGrav = new Float32Array(MAXP), pS0 = new Float32Array(MAXP);
  const pBase = new Float32Array(MAXP * 3);
  let pHead = 0;
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('size', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
  const pm = new THREE.ShaderMaterial({
    uniforms: { map: { value: glowTex() }, scale: { value: 300 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC;
      uniform float scale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = size * scale / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.a, t.a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pg, pm);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);
  const tmpC = new THREE.Color();

  function emit(x, y, z, vx, vy, vz, color, size, life, grav = 0) {
    const i = pHead; pHead = (pHead + 1) % MAXP;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
    tmpC.set(color);
    pBase[i * 3] = tmpC.r; pBase[i * 3 + 1] = tmpC.g; pBase[i * 3 + 2] = tmpC.b;
    pS0[i] = size; pLife[i] = life; pMax[i] = life; pGrav[i] = grav;
  }

  // ---- Hiệu ứng lưới ----
  const live = [];
  function track(obj, dur, step, done) {
    scene.add(obj);
    live.push({ obj, t: 0, dur, step, done });
    return obj;
  }
  function kill(e) {
    scene.remove(e.obj);
    e.obj.traverse?.((o) => { if (o.material) o.material.dispose(); });
    e.done?.();
  }

  const api = {
    points,
    emit,
    colors: elemColors,

    /** Nổ hạt toả cầu: pos Vector3|{x,y,z} */
    burst(pos, { elem = 'light', count = 22, speed = 4, size = 0.35, life = 0.6, up = 1.2, grav = -6 } = {}) {
      const [a, b] = elemColors(elem);
      const n = lowQ ? Math.ceil(count * 0.5) : count;
      for (let k = 0; k < n; k++) {
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        const s = speed * (0.35 + Math.random() * 0.65);
        emit(pos.x, pos.y, pos.z, Math.sin(ph) * Math.cos(th) * s, Math.abs(Math.cos(ph)) * s * 0.6 + up, Math.sin(ph) * Math.sin(th) * s,
          Math.random() < 0.35 ? b : a, size * (0.6 + Math.random() * 0.7), life * (0.6 + Math.random() * 0.6), grav);
      }
    },
    /** Hạt bay lên quanh một điểm (hồi máu, buff, tụ lực) */
    rise(pos, { elem = 'light', count = 14, radius = 0.6, size = 0.3, life = 1.0, speed = 1.8 } = {}) {
      const [a, b] = elemColors(elem);
      const n = lowQ ? Math.ceil(count * 0.5) : count;
      for (let k = 0; k < n; k++) {
        const th = Math.random() * Math.PI * 2, r = radius * Math.sqrt(Math.random());
        emit(pos.x + Math.cos(th) * r, pos.y + Math.random() * 0.3, pos.z + Math.sin(th) * r, 0, speed * (0.6 + Math.random() * 0.6), 0,
          Math.random() < 0.4 ? b : a, size * (0.6 + Math.random() * 0.6), life * (0.7 + Math.random() * 0.5), 0);
      }
    },
    /** Một hạt đuôi (gọi mỗi khung khi đạn bay) */
    spark(pos, { elem = 'light', size = 0.3, life = 0.35, jitter = 0.4 } = {}) {
      const [a, b] = elemColors(elem);
      emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * jitter, (Math.random() - 0.3) * jitter, (Math.random() - 0.5) * jitter, Math.random() < 0.5 ? a : b, size, life, 0);
    },
    /** Vòng sóng nằm trên mặt đất, nở ra rồi tắt */
    ring(pos, { elem = 'light', radius = 2, life = 0.45, y = 0.08, width = 0.18, rune = false } = {}) {
      const [a] = elemColors(elem);
      const m = rune
        ? new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), add(a, 1, { map: runeTex() }))
        : new THREE.Mesh(geo('ring' + width, () => new THREE.RingGeometry(1 - width, 1, 48).rotateX(-Math.PI / 2)), add(a, 0.95));
      m.position.set(pos.x, (pos.y || 0) + y, pos.z);
      m.scale.setScalar(0.15 * radius);
      return track(m, life, (k) => { const e = 1 - (1 - k) ** 3; m.scale.setScalar(radius * (0.15 + 0.85 * e)); m.material.opacity = (1 - k) * 0.95; if (rune) m.rotation.y += 0.04; });
    },
    /** Phù chú xoay dưới chân trong `life` giây (tụ chiêu, khiên) */
    sigil(pos, { elem = 'light', radius = 1.2, life = 1.2, y = 0.06 } = {}) {
      const [a] = elemColors(elem);
      const m = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), add(a, 0.9, { map: runeTex() }));
      m.position.set(pos.x, (pos.y || 0) + y, pos.z);
      m.scale.setScalar(radius);
      return track(m, life, (k, dt) => { m.rotation.y += dt * 2.2; m.material.opacity = Math.min(1, k * 6) * (1 - k) * 1.3; });
    },
    /** Cột sáng từ đất lên trời */
    pillar(pos, { elem = 'light', radius = 0.7, height = 7, life = 0.55 } = {}) {
      const [a, b] = elemColors(elem);
      const g = new THREE.Group();
      const outer = new THREE.Mesh(geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0)), add(a, 0.55));
      const inner = new THREE.Mesh(GEO.cyl, add(b, 0.9));
      outer.scale.set(radius, height, radius); inner.scale.set(radius * 0.38, height, radius * 0.38);
      g.add(outer, inner);
      g.position.set(pos.x, pos.y || 0, pos.z);
      api.ring(pos, { elem, radius: radius * 2.6, life: life * 0.9 });
      api.burst({ x: pos.x, y: (pos.y || 0) + 0.3, z: pos.z }, { elem, count: 18, speed: 3, up: 3 });
      return track(g, life, (k) => {
        const w = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
        outer.scale.set(radius * (0.5 + w * 0.6), height, radius * (0.5 + w * 0.6)); inner.scale.x = inner.scale.z = radius * 0.38 * w;
        outer.material.opacity = 0.55 * w; inner.material.opacity = 0.95 * w;
      });
    },
    /** Tia thẳng giữa hai điểm (sét, laser) */
    beam(from, to, { elem = 'thunder', width = 0.16, life = 0.22, zig = 0 } = {}) {
      const [a, b] = elemColors(elem);
      const g = new THREE.Group();
      const A = new THREE.Vector3(from.x, from.y, from.z), B = new THREE.Vector3(to.x, to.y, to.z);
      const segs = zig ? 6 : 1;
      let prev = A.clone();
      for (let s = 1; s <= segs; s++) {
        const p = A.clone().lerp(B, s / segs);
        if (zig && s < segs) p.add(new THREE.Vector3((Math.random() - 0.5) * zig, (Math.random() - 0.5) * zig, (Math.random() - 0.5) * zig));
        const len = prev.distanceTo(p);
        for (const [c, w, o] of [[a, width, 0.6], [b, width * 0.4, 1]]) {
          const m = new THREE.Mesh(geo('bcyl', () => new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2)), add(c, o));
          m.scale.set(w, w, len);
          m.position.copy(prev).lerp(p, 0.5);
          m.lookAt(p);
          g.add(m);
        }
        prev = p;
      }
      api.burst(B, { elem, count: 10, speed: 3, size: 0.3, life: 0.35 });
      return track(g, life, (k) => { g.children.forEach((m, i) => { m.material.opacity = (i % 2 ? 1 : 0.6) * (1 - k); }); });
    },
    /** Gai mọc từ đất (băng, đất, pha lê) */
    spikes(pos, { elem = 'ice', count = 6, radius = 0.8, height = 1.1, life = 0.8 } = {}) {
      const [a, b] = elemColors(elem);
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: b, emissive: a, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.95, flatShading: true });
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2 + Math.random() * 0.4, r = radius * (0.35 + Math.random() * 0.65);
        const c = new THREE.Mesh(geo('spike', () => new THREE.ConeGeometry(0.17, 1, 5).translate(0, 0.5, 0)), mat);
        c.position.set(Math.cos(t) * r, 0, Math.sin(t) * r);
        c.rotation.set(Math.sin(t) * 0.35, 0, -Math.cos(t) * 0.35);
        c.userData.h = height * (0.6 + Math.random() * 0.6);
        g.add(c);
      }
      g.position.set(pos.x, pos.y || 0, pos.z);
      api.ring(pos, { elem, radius: radius * 1.8, life: 0.4 });
      return track(g, life, (k) => {
        const grow = Math.min(1, k / 0.18), fade = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        g.children.forEach((c) => c.scale.set(fade, c.userData.h * grow * fade, fade));
        mat.opacity = 0.95 * fade;
      }, () => mat.dispose());
    },
    /** Vết chém hình cung trước mặt (yaw = hướng nhìn) */
    slash(pos, yaw = 0, { elem = 'light', radius = 1.4, life = 0.28, tilt = 0.25 } = {}) {
      const [a, b] = elemColors(elem);
      const g = new THREE.Group();
      const m1 = new THREE.Mesh(geo('arc', () => new THREE.RingGeometry(0.72, 1, 28, 1, -Math.PI * 0.42, Math.PI * 0.84).rotateX(-Math.PI / 2)), add(a, 0.85));
      const m2 = new THREE.Mesh(GEO.arc, add(b, 0.95));
      m2.scale.setScalar(0.92);
      g.add(m1, m2);
      g.position.set(pos.x, pos.y ?? 1, pos.z);
      g.rotation.set(tilt, yaw + Math.PI / 2, 0, 'YXZ');
      return track(g, life, (k) => { g.scale.setScalar(radius * (0.6 + 0.6 * k)); m1.material.opacity = 0.85 * (1 - k); m2.material.opacity = 0.95 * (1 - k); g.rotation.y += 0.09; });
    },
    /** Quầng sáng lớn chớp nhanh (trúng đòn chí mạng, nổ) */
    flash(pos, { elem = 'light', size = 2.4, life = 0.25 } = {}) {
      const [a] = elemColors(elem);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.position.set(pos.x, pos.y, pos.z);
      return track(sp, life, (k) => { sp.scale.setScalar(size * (0.5 + k)); sp.material.opacity = 1 - k; });
    },
    /** Nổ lớn: chớp + vòng + hạt + cột thấp (đạn pháo, chiêu cuối) */
    explode(pos, { elem = 'fire', radius = 2 } = {}) {
      api.flash({ x: pos.x, y: (pos.y || 0) + 0.6, z: pos.z }, { elem, size: radius * 1.8, life: 0.3 });
      api.ring(pos, { elem, radius: radius * 1.15, life: 0.42 });
      api.ring(pos, { elem, radius: radius * 0.8, life: 0.6, rune: true });
      api.burst({ x: pos.x, y: (pos.y || 0) + 0.4, z: pos.z }, { elem, count: 34, speed: 5.5, size: 0.42, life: 0.75, up: 2.5 });
      if (!lowQ) api.pillar(pos, { elem, radius: radius * 0.32, height: radius * 1.6, life: 0.42 });
    },
    /** Khiên cầu quanh một vật (đi theo target.position) */
    shield(target, { elem = 'water', radius = 1.1, life = 1.6, y = 0.9 } = {}) {
      const [a] = elemColors(elem);
      const m = new THREE.Mesh(geo('sph', () => new THREE.IcosahedronGeometry(1, 2)), add(a, 0.35, { wireframe: false }));
      const w = new THREE.Mesh(GEO.sph, add(a, 0.6, { wireframe: true }));
      const g = new THREE.Group(); g.add(m, w);
      return track(g, life, (k) => {
        const p = target.position || target;
        g.position.set(p.x, p.y + y, p.z);
        const s = radius * (k < 0.15 ? k / 0.15 : 1) * (1 + Math.sin(k * 30) * 0.02);
        g.scale.setScalar(s); g.rotation.y += 0.03;
        const o = k > 0.8 ? (1 - k) / 0.2 : 1;
        m.material.opacity = 0.28 * o; w.material.opacity = 0.55 * o;
      });
    },
    /** Đạn phép bay theo đường cong từ `from` tới `to` rồi gọi onHit; trả về nhóm đang bay */
    bolt(from, to, { elem = 'light', speed = 14, size = 0.5, arc = 0.6, onHit = null } = {}) {
      const [a, b] = elemColors(elem);
      const g = new THREE.Group();
      const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      core.scale.setScalar(size * 0.6); halo.scale.setScalar(size * 1.6);
      g.add(halo, core);
      const A = new THREE.Vector3(from.x, from.y, from.z);
      const getB = () => new THREE.Vector3(to.x ?? to.position.x, (to.y ?? to.position.y + 0.9), to.z ?? to.position.z);
      const dist = A.distanceTo(getB());
      const dur = Math.max(0.12, dist / speed);
      return track(g, dur, (k) => {
        const B = getB();
        g.position.copy(A).lerp(B, k);
        g.position.y += Math.sin(k * Math.PI) * arc * dist * 0.25;
        api.spark(g.position, { elem, size: size * 0.55 });
        halo.material.rotation += 0.2;
      }, () => { const B = getB(); api.burst(B, { elem, count: 12, speed: 3.2, size: 0.32, life: 0.4 }); onHit?.(B); });
    },
    /** Hào quang xoay theo một đối tượng trong `life` giây (buff, cuồng nộ) */
    aura(target, { elem = 'fire', radius = 0.9, life = 2, rate = 30 } = {}) {
      let acc = 0;
      const dummy = new THREE.Object3D();
      return track(dummy, life, (k, dt) => {
        acc += dt * rate;
        const p = target.position || target;
        while (acc >= 1) {
          acc -= 1;
          const th = Math.random() * Math.PI * 2;
          const [a, b] = elemColors(elem);
          emit(p.x + Math.cos(th) * radius, p.y + 0.1 + Math.random() * 0.4, p.z + Math.sin(th) * radius, -Math.cos(th) * 0.3, 1.6 + Math.random(), -Math.sin(th) * 0.3, Math.random() < 0.5 ? a : b, 0.28, 0.7, 0);
        }
      });
    },
    update(dt) {
      // hạt
      for (let i = 0; i < MAXP; i++) {
        if (pLife[i] <= 0) { if (pSize[i] !== 0) pSize[i] = 0; continue; }
        pLife[i] -= dt;
        const k = Math.max(0, pLife[i] / pMax[i]);
        pVel[i * 3 + 1] += pGrav[i] * dt;
        const drag = 1 - dt * 1.6;
        pVel[i * 3] *= drag; pVel[i * 3 + 2] *= drag;
        pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        pSize[i] = pS0[i] * (k < 0.7 ? k / 0.7 : 1);
        pCol[i * 3] = pBase[i * 3] * k; pCol[i * 3 + 1] = pBase[i * 3 + 1] * k; pCol[i * 3 + 2] = pBase[i * 3 + 2] * k;
      }
      pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true;
      // lưới
      for (let i = live.length - 1; i >= 0; i--) {
        const e = live[i];
        e.t += dt;
        const k = Math.min(1, e.t / e.dur);
        e.step?.(k, dt);
        if (k >= 1) { live.splice(i, 1); kill(e); }
      }
    },
    /** Đặt cỡ hạt theo chiều cao khung hình (gọi khi đổi cỡ) */
    resize(h) { pm.uniforms.scale.value = h * 0.36; },
    clear() { while (live.length) kill(live.pop()); pLife.fill(0); },
    dispose() { api.clear(); scene.remove(points); pg.dispose(); pm.dispose(); },
  };
  return api;
}
