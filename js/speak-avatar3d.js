// Sân khấu Nhân vật 3D Giám khảo / Coach IELTS Speaking (Phase 46 · v3.31.0).
// Tái sử dụng Three.js (vendor/three) + nhân vật 3D GLB có sẵn (assets/sg/pilots/*.glb qua js/sg/pilots.js).
// Tự đồng bộ chuyển động & vòng sóng âm theo biên độ giọng đọc mẫu (TTS) và micro người học.
// Tự fallback gọn sang ảnh chân dung .webp + vòng sóng CSS khi WebGL không sẵn hoặc prefers-reduced-motion.
import * as THREE from 'three';
import { makePilot } from './sg/pilots.js';
import { onSpeechLevel } from './speech.js';
import { LIVE2D_COACHES, mountLive2DAvatar } from './speak-live2d.js';

export const SPEAK_COACHES = [
  ...LIVE2D_COACHES,
  { id: 'rook', kind: '3d', name: 'Thầy Rook', role: 'Giám khảo IELTS Nam', accent: 'en-GB', gender: 'm', color: '#0f766e' },
  { id: 'eira', kind: '3d', name: 'Cô Eira', role: 'Giám khảo 3D Anh–Anh', accent: 'en-GB', gender: 'f', color: '#2563eb' },
  { id: 'sola', kind: '3d', name: 'Sola', role: 'Bạn đồng hành 3D Anh–Mỹ', accent: 'en-US', gender: 'f', color: '#7c3aed' },
  { id: 'tavi', kind: '3d', name: 'Tavi', role: 'Huấn luyện 3D Anh–Úc', accent: 'en-AU', gender: 'm', color: '#d97706' },
];

export const coachById = (id) => SPEAK_COACHES.find((c) => c.id === id) || SPEAK_COACHES[0];

let active = null;

export function unmountSpeakAvatar() {
  if (!active) return;
  try { active.dispose(); } catch {}
  active = null;
}

export function setSpeakAvatarState(state, level = 0) {
  active?.setState(state, level);
}

export async function mountSpeakAvatar(host, coachId = 'haru') {
  unmountSpeakAvatar();
  if (!host) return null;
  const coach = coachById(coachId);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  // Ưu tiên nhân vật Live2D (Haru / Hiyori / Shizuku) khi có mạng; lỗi CDN hoặc offline tự chuyển sang 3D cục bộ.
  if (coach.kind === 'live2d' && !reduced) {
    const token = {};
    active = { token, setState: () => {}, dispose: () => { token.dead = true; } };
    const ctrl = await mountLive2DAvatar(host, coach, {
      onFail: () => (token.dead ? null : mount3DPilot(host, coachById(coach.fallback3d || 'eira'), reduced)),
    });
    if (token.dead) { try { ctrl?.dispose?.(); } catch {} return null; }
    if (ctrl) { active = ctrl; return ctrl; }
  }
  return mount3DPilot(host, coach.kind === 'live2d' ? coachById(coach.fallback3d || 'eira') : coach, reduced);
}

function mount3DPilot(host, coach, reduced) {

  host.innerHTML = `
    <div class="spk3d-stage" data-state="idle" style="--coach:${coach.color}">
      <canvas class="spk3d-cv" aria-label="Nhân vật 3D ${coach.name}"></canvas>
      <div class="spk3d-fallback" hidden>
        <img src="./assets/sg/pilots/${coach.id}.webp" alt="${coach.name}" width="112" height="112">
      </div>
      <div class="spk3d-ring" aria-hidden="true"></div>
      <div class="spk3d-badge">
        <span class="spk3d-dot"></span>
        <span class="spk3d-status">${coach.name} · Sẵn sàng</span>
      </div>
    </div>`;

  const wrap = host.querySelector('.spk3d-stage');
  const cv = host.querySelector('.spk3d-cv');
  const fb = host.querySelector('.spk3d-fallback');
  const ring = host.querySelector('.spk3d-ring');
  const statusEl = host.querySelector('.spk3d-status');

  let mode = 'idle'; // 'idle' | 'speaking' | 'listening' | 'celebrate'
  let level = 0;
  let smooth = 0;
  let disposed = false;
  let raf = 0;
  let renderer = null;
  let pilot = null;
  let halo = null;

  const STATUS_TXT = {
    idle: `${coach.name} · Sẵn sàng`,
    speaking: `${coach.name} đang nói…`,
    listening: 'Đang lắng nghe bạn…',
    celebrate: 'Tuyệt vời! Phát âm rõ ràng',
  };

  const applyVisualState = (next, lv) => {
    if (disposed) return;
    if (next) mode = next;
    if (typeof lv === 'number') level = Math.max(0, Math.min(1, lv));
    wrap.dataset.state = mode;
    if (statusEl) statusEl.textContent = STATUS_TXT[mode] || STATUS_TXT.idle;
    if (ring) {
      const sc = 1 + level * 0.22;
      ring.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)})`;
      ring.style.opacity = mode === 'idle' ? '0.18' : String((0.35 + level * 0.55).toFixed(2));
    }
    if (mode === 'celebrate' && pilot) {
      try { pilot.play('Attack', { once: true, speed: 1.15, then: 'Idle' }); } catch {}
    }
  };

  const unsubTTS = onSpeechLevel(({ speaking, level: lv }) => {
    if (disposed || mode === 'listening') return;
    applyVisualState(speaking ? 'speaking' : 'idle', speaking ? lv : 0);
  });

  const showFallback = () => {
    if (cv) cv.hidden = true;
    if (fb) fb.hidden = false;
  };

  if (reduced) {
    showFallback();
  } else {
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
      camera.position.set(0, 1.52, 3.65);
      camera.lookAt(0, 1.18, 0);

      scene.add(new THREE.HemisphereLight('#eef6ff', '#d8cfc4', 1.9));
      const key = new THREE.DirectionalLight('#fff6e8', 2.2);
      key.position.set(2.4, 3.6, 3.2);
      scene.add(key);
      const rim = new THREE.DirectionalLight(coach.color, 1.1);
      rim.position.set(-2.5, 2.2, -1.8);
      scene.add(rim);

      // Đế studio + vòng sóng âm 3D quanh chân nhân vật
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.08, 32),
        new THREE.MeshPhongMaterial({ color: '#eef2f7', shininess: 20 }),
      );
      pad.position.y = -0.04;
      scene.add(pad);
      halo = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1.12, 40),
        new THREE.MeshBasicMaterial({ color: coach.color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.01;
      scene.add(halo);

      const resize = () => {
        if (disposed || !renderer) return;
        const w = Math.max(160, wrap.clientWidth || 240);
        const h = Math.max(160, wrap.clientHeight || 200);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      ro?.observe(wrap);

      makePilot(coach.id, { height: 2.05, outline: true }).then((p) => {
        if (disposed) return;
        pilot = p;
        pilot.obj.position.set(0, 0, 0);
        scene.add(pilot.obj);
      }).catch(() => { if (!disposed) showFallback(); });

      let last = performance.now();
      let phase = 0;
      const tick = (now) => {
        if (disposed) return;
        raf = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        phase += dt;
        smooth += (level - smooth) * Math.min(1, dt * 14);
        if (pilot) {
          pilot.update(dt * (mode === 'speaking' ? 1.25 : 1));
          const obj = pilot.obj;
          if (mode === 'speaking') {
            obj.position.y = smooth * 0.075 + Math.abs(Math.sin(phase * 11)) * smooth * 0.03;
            obj.rotation.y = Math.sin(phase * 3.1) * 0.14;
            obj.rotation.x = Math.sin(phase * 9.5) * smooth * 0.07;
            // Nhép miệng 4 mức khớp biên độ giọng đọc Neural HD / Web Speech
            const amp = smooth + Math.abs(Math.sin(phase * 13)) * smooth * 0.35;
            const mouth = amp > 0.42 ? 3 : amp > 0.24 ? 4 : amp > 0.11 ? 5 : 0;
            pilot.setExpression?.('watch', { mouth, lookX: Math.sin(phase * 1.3) * 8, lookY: -2, browY: smooth * 6 });
          } else if (mode === 'listening') {
            obj.position.y = Math.sin(phase * 2.4) * 0.018;
            obj.rotation.y = Math.sin(phase * 1.4) * 0.12;
            obj.rotation.x = 0.06 + Math.sin(phase * 4.2) * (0.03 + smooth * 0.05);
            pilot.setExpression?.('watch', { mouth: smooth > 0.18 ? 6 : 0, lookX: Math.sin(phase * 0.9) * 5, lookY: 2, browY: 4 + smooth * 5 });
          } else if (mode === 'celebrate') {
            obj.position.y = Math.abs(Math.sin(phase * 7)) * 0.14;
            obj.rotation.y = Math.sin(phase * 5) * 0.25;
            obj.rotation.x = 0;
            pilot.setExpression?.('proud', { lookX: 0, lookY: -3, browY: 6 });
          } else {
            obj.position.y = Math.sin(phase * 1.8) * 0.015;
            obj.rotation.y = Math.sin(phase * 0.7) * 0.18;
            obj.rotation.x = 0;
            pilot.setExpression?.('calm', { lookX: Math.sin(phase * 0.55) * 10, lookY: Math.sin(phase * 0.35) * 4 });
          }
        }
        if (halo) {
          const s = 1 + smooth * 0.32 + (mode !== 'idle' ? Math.sin(phase * 6) * 0.04 : 0);
          halo.scale.set(s, s, 1);
          halo.material.opacity = mode === 'idle' ? 0.28 : 0.45 + smooth * 0.5;
          halo.material.color.set(mode === 'listening' ? '#ef4444' : mode === 'celebrate' ? '#f59e0b' : coach.color);
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      active = {
        coach,
        setState: applyVisualState,
        dispose: () => {
          disposed = true;
          cancelAnimationFrame(raf);
          unsubTTS();
          ro?.disconnect();
          try { renderer.dispose(); } catch {}
          renderer = null;
          pilot = null;
        },
      };
      return active;
    } catch {
      showFallback();
    }
  }

  active = {
    coach,
    setState: applyVisualState,
    dispose: () => { disposed = true; unsubTTS(); },
  };
  return active;
}
