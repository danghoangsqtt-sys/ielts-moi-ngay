// Hiệu ứng môi trường của Thế giới 3D (v1.39): tia nắng xuyên xuống, dấu chân trên cát/tuyết, lá bay khi lội qua bụi cỏ.
// Cỏ rạp theo bước chân nằm trong shader swayMat (scenery.js, U.hero). Tất cả dựng bằng code, không dùng hình có bản quyền.
import * as THREE from 'three';
import { canvasTex } from './scenery.js';

// Tia nắng: dải sáng mờ dần từ trên xuống, cộng sáng (additive)
const shaftTex = () => canvasTex(64, (x, s) => {
  const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  const h = x.createLinearGradient(0, 0, s, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, s, s);
});
const printTex = () => canvasTex(64, (x) => { x.fillStyle = 'rgba(60,40,20,0.55)'; x.beginPath(); x.ellipse(32, 36, 11, 18, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(32, 12, 9, 7, 0, 0, 7); x.fill(); });

export function makeAmbient(scene, { phone = false } = {}) {
  // ---- tia nắng quanh tầm nhìn
  const NS = phone ? 4 : 7;
  const smat = new THREE.MeshBasicMaterial({ map: shaftTex(), color: '#fff1c4', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 });
  const sgeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const shafts = [];
  for (let i = 0; i < NS; i++) {
    const m = new THREE.Mesh(sgeo, smat.clone()); m.renderOrder = 2; m.frustumCulled = false;
    m.userData = { ph: Math.random() * 6.28, sp: 0.15 + Math.random() * 0.2, ox: (Math.random() - 0.5) * 22, oz: -6 - Math.random() * 16, w: 1.6 + Math.random() * 2.6 };
    m.scale.set(m.userData.w, 16, 1); m.rotation.set(0, 0.6, -0.55); scene.add(m); shafts.push(m);
  }
  // ---- dấu chân
  const NP = 36, ptex = printTex(), prints = [];
  const pgeo = new THREE.PlaneGeometry(0.22, 0.34).rotateX(-Math.PI / 2);
  for (let i = 0; i < NP; i++) { const m = new THREE.Mesh(pgeo, new THREE.MeshBasicMaterial({ map: ptex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.renderOrder = 1; scene.add(m); prints.push({ m, t: 0 }); }
  let pi = 0, side = 1, stepD = 0, lx = 0, lz = 0;
  // ---- lá/cát bay khi lội qua cỏ
  const NL = 40, lpos = new Float32Array(NL * 3), lv = [];
  for (let i = 0; i < NL; i++) { lpos[i * 3 + 1] = -9; lv.push({ x: 0, y: 0, z: 0, t: 1 }); }
  const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
  const lmat = new THREE.PointsMaterial({ size: 0.13, color: '#7fbf5a', transparent: true, depthWrite: false });
  const leaves = new THREE.Points(lgeo, lmat); leaves.frustumCulled = false; scene.add(leaves);
  let li = 0;
  const kick = (x, z, col, n) => {
    lmat.color.set(col);
    for (let k = 0; k < n; k++) { const v = lv[li++ % NL]; v.t = 0; v.x = (Math.random() - 0.5) * 2.2; v.y = 1.4 + Math.random() * 1.6; v.z = (Math.random() - 0.5) * 2.2; const j = (li - 1) % NL; lpos[j * 3] = x; lpos[j * 3 + 1] = 0.15; lpos[j * 3 + 2] = z; }
  };

  return {
    // surface: 'sand' | 'snow' | 'grass' | 'dirt' | 'stone'
    update(dt, t, P, { day = 1, surface = 'dirt', moving = false, yaw = 0, focus }) {
      // tia nắng: chỉ ban ngày, nhạt khi tối/hang
      for (const m of shafts) {
        const u = m.userData; u.ph += dt * u.sp;
        const a = Math.max(0, Math.sin(u.ph)) * 0.16 * day;
        m.material.opacity = a; m.visible = a > 0.005;
        if (Math.sin(u.ph) < 0.02) { u.ox = (Math.random() - 0.5) * 22; u.oz = -4 - Math.random() * 18; }
        m.position.set(focus.x + u.ox, 0, focus.z + u.oz);
      }
      // dấu chân: mỗi 0,55 m một dấu, trái phải xen kẽ
      if (moving && (surface === 'sand' || surface === 'snow')) {
        stepD += Math.hypot(P.x - lx, P.z - lz);
        if (stepD > 0.55) {
          stepD = 0; side = -side;
          const p = prints[pi++ % NP], c = Math.cos(yaw), s = Math.sin(yaw);
          p.m.position.set(P.x + c * 0.13 * side, 0.03, P.z - s * 0.13 * side); p.m.rotation.y = yaw; p.t = 0; p.m.visible = true;
          p.m.material.color.set(surface === 'snow' ? '#9fb6cc' : '#ffffff');
          if (Math.random() < 0.35) kick(P.x, P.z, surface === 'snow' ? '#ffffff' : '#e3c78f', 3);
        }
      } else if (moving && surface === 'grass') {
        stepD += Math.hypot(P.x - lx, P.z - lz);
        if (stepD > 1.3) { stepD = 0; kick(P.x, P.z, '#79b85a', 2); }
      }
      lx = P.x; lz = P.z;
      for (const p of prints) if (p.m.visible) { p.t += dt; p.m.material.opacity = Math.max(0, 0.8 - p.t / 9); if (p.t > 7.2) p.m.visible = false; }
      for (let i = 0; i < NL; i++) {
        const v = lv[i]; if (v.t >= 1) continue;
        v.t += dt * 0.9; v.y -= dt * 4.5;
        lpos[i * 3] += v.x * dt; lpos[i * 3 + 1] = Math.max(0.03, lpos[i * 3 + 1] + v.y * dt); lpos[i * 3 + 2] += v.z * dt;
        if (v.t >= 1) lpos[i * 3 + 1] = -9;
      }
      lgeo.attributes.position.needsUpdate = true;
    },
  };
}
