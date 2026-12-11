// Phòng Lab Khẩu hình 3D cho 44 âm IPA (v1.59.0 · dùng mô hình Blender assets/ipa/vocal_tract.glb + Three.js).
// Mô phỏng thời gian thực: Lưỡi 3D biến dạng mượt, Răng & Môi, Ngạc mềm mở khoang mũi, Cuống họng rung/không rung & Luồng khí 3D.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { esc } from './utils.js';
import { speak } from './speech.js';
import { IPA_DATA, IPA_MAP } from './ipa-data.js';

let activeCleanup = null;
export function unmountIpa3d() {
  if (activeCleanup) { try { activeCleanup(); } catch {} activeCleanup = null; }
}

const CATS = [
  ['v', 'Nguyên âm đơn (12)'],
  ['d', 'Nguyên âm đôi (8 · trượt khẩu hình)'],
  ['c', 'Phụ âm (24)'],
];

export function mountIpa3d(el, initialSym = 'θ') {
  unmountIpa3d();
  let curSym = IPA_MAP[initialSym] ? initialSym : 'θ';
  let slowMode = false;
  let angleMode = 'side'; // 'side' | 'iso'

  el.innerHTML = `
  <div class="ipa3d-layout">
    <div class="ipa3d-left">
      <div class="ipa3d-stage" id="ipaStage">
        <canvas id="ipaCv"></canvas>
        <div class="ipa3d-badges">
          <span class="ipa3d-sym" id="ipaSymBadge">/${esc(curSym)}/</span>
          <span class="ipa3d-vbadge" id="ipaVoiceBadge">🔇 KHÔNG RUNG</span>
          <span class="ipa3d-abadge" id="ipaAirBadge">💨 Luồng khí</span>
        </div>
        <div class="ipa3d-hint">Kéo để xoay mô hình 3D</div>
        <div class="ipa3d-ctrls">
          <button class="btn primary" id="ipaPlay" style="min-height:34px;padding:4px 12px;font-size:.82rem">🔊 Nghe từ mẫu</button>
          <button class="btn" id="ipaSlow" style="min-height:34px;padding:4px 10px;font-size:.82rem">🐢 Chậm 0.5x</button>
          <button class="btn" id="ipaCam" style="min-height:34px;padding:4px 10px;font-size:.82rem">🎥 Góc 3/4</button>
        </div>
      </div>
      <div class="card ipa3d-info" id="ipaInfo"></div>
    </div>
    <div class="ipa3d-right">
      <div class="small muted" style="margin-bottom:6px">Chạm từng âm IPA để xem <b>lưỡi, răng, cuống họng & luồng khí 3D</b> chuyển động:</div>
      ${CATS.map(([k, title]) => `
        <div class="muted small" style="margin:8px 0 4px;font-weight:600">${title}</div>
        <div class="ipagrid">
          ${IPA_DATA.filter((x) => x.cat === k).map((x) => `
            <button class="ipa ${x.s === curSym ? 'on' : ''}" data-ipa="${esc(x.s)}">
              <b>${esc(x.s)}</b><span>${esc(x.w)}</span>
            </button>`).join('')}
        </div>`).join('')}
    </div>
  </div>`;

  const stage = el.querySelector('#ipaStage');
  const canvas = el.querySelector('#ipaCv');
  const symBadge = el.querySelector('#ipaSymBadge');
  const voiceBadge = el.querySelector('#ipaVoiceBadge');
  const airBadge = el.querySelector('#ipaAirBadge');
  const infoBox = el.querySelector('#ipaInfo');

  const AIR_LABELS = {
    oral: '💨 Khí ra miệng',
    fricative: '💨 Khí xát qua khe hẹp',
    plosive: '💥 Nén & bật hơi mạnh',
    nasal: '👃 Khí đi qua khoang mũi',
    lateral: '💨 Khí ra 2 bên lưỡi',
  };

  // Trạng thái nội suy mượt cho khẩu hình 3D
  let target = IPA_MAP[curSym];
  const curState = {
    open: target.open, round: target.round,
    lipsClosed: target.lipsClosed ? 1 : 0,
    labiodental: target.labiodental ? 1 : 0,
    velumOpen: target.velumOpen || 0,
    tongue: [...target.tongue],
  };

  function renderInfo(d) {
    symBadge.textContent = `/${d.s}/ · ${d.w}`;
    voiceBadge.textContent = d.voiced ? '🔊 Họng RUNG (Hữu thanh)' : '🔇 Họng KHÔNG rung (Vô thanh)';
    voiceBadge.className = `ipa3d-vbadge ${d.voiced ? 'voiced' : 'voiceless'}`;
    airBadge.textContent = AIR_LABELS[d.air] || '💨 Luồng khí';
    infoBox.innerHTML = `
      <div class="row" style="margin-bottom:6px">
        <b style="font-size:1.08rem">/${esc(d.s)}/</b>
        <span class="tag blue">Ví dụ: ${esc(d.ex)}</span>
        ${d.glide ? '<span class="tag purple">Âm trượt 2 vị trí</span>' : ''}
      </div>
      <div class="small" style="line-height:1.5">
        <div style="margin-bottom:4px"><b>👅 Lưỡi & Răng / Môi:</b> ${esc(d.mouth)}</div>
        <div style="margin-bottom:4px"><b>${d.voiced ? '🔴' : '⚪'} Cuống họng:</b> ${esc(d.throat)}</div>
        <div><b>💨 Luồng khí:</b> ${esc(d.airTip)}</div>
      </div>`;
  }
  renderInfo(target);

  el.querySelectorAll('[data-ipa]').forEach((btn) => {
    btn.onclick = () => {
      const sym = btn.dataset.ipa;
      const d = IPA_MAP[sym];
      if (!d) return;
      curSym = sym;
      target = d;
      el.querySelectorAll('[data-ipa]').forEach((x) => x.classList.toggle('on', x.dataset.ipa === sym));
      renderInfo(d);
      speak(d.w);
    };
  });

  el.querySelector('#ipaPlay').onclick = () => speak(target.w);
  el.querySelector('#ipaSlow').onclick = (e) => {
    slowMode = !slowMode;
    e.currentTarget.classList.toggle('primary', slowMode);
    e.currentTarget.textContent = slowMode ? '🐢 Đang chậm 0.5x' : '🐢 Chậm 0.5x';
  };

  // ===== KHỞI TẠO THREE.JS & NẠP MÔ HÌNH BLENDER =====
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    stage.innerHTML = `<div class="callout yellow" style="margin:12px"><div class="ci">⚠️</div><div class="grow small">Thiết bị không bật được WebGL 3D. Bạn vẫn có thể xem hướng dẫn đặt lưỡi, răng, cuống họng & luồng khí bên dưới.</div></div>`;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6f7fb);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  const rig = new THREE.Group();
  scene.add(rig);

  // Ánh sáng y khoa rõ khối
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc8b8c0, 1.35));
  const keyLight = new THREE.DirectionalLight(0xfff7f0, 1.45);
  keyLight.position.set(-2.5, 3.2, 4.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xbcd8ff, 0.65);
  rimLight.position.set(3.5, 1.5, -2.5);
  scene.add(rimLight);

  // Tham chiếu các khớp từ mô hình Blender
  let jawPivot = null;
  let velumPivot = null;
  let upperLip = null;
  let lowerLip = null;
  let vfPivot = null;
  let vfMats = [];
  let tongueMesh = null;
  let tongueBase = null; // mảng dữ liệu đỉnh gốc để biến dạng mượt

  // Vòng sóng rung cuống họng 3D (hiện khi voiced=true)
  const rippleGroup = new THREE.Group();
  rippleGroup.position.set(0.46, -1.16, -0.42); // Blender (0.46, 0.42, -1.16) -> Three (x, z, -y)
  rig.add(rippleGroup);
  const ripples = [];
  for (let i = 0; i < 2; i++) {
    const rm = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.018, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xff5722, transparent: true, opacity: 0.7 }),
    );
    rippleGroup.add(rm);
    ripples.push(rm);
  }

  // Hệ thống 36 hạt luồng khí 3D (chảy từ khí quản → miệng hoặc khoang mũi)
  const AIR_N = 36;
  const airMat = new THREE.MeshBasicMaterial({ color: 0x1d9bf0, transparent: true, opacity: 0.88 });
  const airGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const airParticles = [];
  const airGroup = new THREE.Group();
  rig.add(airGroup);
  for (let i = 0; i < AIR_N; i++) {
    const m = new THREE.Mesh(airGeo, airMat);
    airGroup.add(m);
    airParticles.push({ mesh: m, phase: i / AIR_N, zOff: ((i % 5) - 2) * 0.06 });
  }

  // Nạp file GLB do Blender tạo
  const loader = new GLTFLoader();
  loader.load('./assets/ipa/vocal_tract.glb', (gltf) => {
    const root = gltf.scene;
    rig.add(root);
    root.traverse((o) => {
      if (o.name === 'LowerJawPivot') jawPivot = o;
      else if (o.name === 'VelumPivot') velumPivot = o;
      else if (o.name === 'UpperLip') upperLip = o;
      else if (o.name === 'LowerLip') lowerLip = o;
      else if (o.name === 'VocalFoldsPivot') vfPivot = o;
      else if (o.name.startsWith('VocalCord_') && o.isMesh) {
        o.material = o.material.clone();
        vfMats.push(o.material);
      } else if (o.name === 'TongueMesh' && o.isMesh) {
        tongueMesh = o;
        const pos = o.geometry.attributes.position;
        const count = pos.count;
        const base = [];
        let minX = Infinity, maxX = -Infinity;
        for (let i = 0; i < count; i++) {
          const x = pos.getX(i);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
        const span = (maxX - minX) || 1;
        for (let i = 0; i < count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          // u = 0 ở gốc họng (maxX), u = 1 ở đầu lưỡi (minX)
          const u = Math.max(0, Math.min(1, (maxX - x) / span));
          const restCenterY = -0.78 * (1 - u) * (1 - u) + 0.04 * 2 * u * (1 - u) + 0.02 * u * u;
          const restCenterX = 0.44 * (1 - u) + (-1.05) * u;
          base.push({ u, dx: x - restCenterX, dy: y - restCenterY, z });
        }
        tongueBase = base;
      }
    });
  });

  // Điều khiển góc xoay 3D bằng kéo tay / chuột
  let yaw = 0.14;
  let pitch = 0.06;
  let targetYaw = 0.14;
  let targetPitch = 0.06;
  let dragging = false;
  let lastX = 0, lastY = 0;

  const onDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!dragging) return;
    targetYaw = Math.max(-0.95, Math.min(0.95, targetYaw + (e.clientX - lastX) * 0.008));
    targetPitch = Math.max(-0.45, Math.min(0.55, targetPitch + (e.clientY - lastY) * 0.007));
    lastX = e.clientX; lastY = e.clientY;
  };
  const onUp = () => { dragging = false; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  el.querySelector('#ipaCam').onclick = (e) => {
    angleMode = angleMode === 'side' ? 'iso' : 'side';
    if (angleMode === 'iso') { targetYaw = 0.56; targetPitch = 0.16; e.currentTarget.textContent = '🎥 Mặt cắt'; }
    else { targetYaw = 0.08; targetPitch = 0.04; e.currentTarget.textContent = '🎥 Góc 3/4'; }
  };

  function resize() {
    const w = stage.clientWidth || 340;
    const h = stage.clientHeight || 280;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  // Hàm lấy vị trí luồng khí theo pha p (0..1)
  function sampleAirPoint(p, airType, openAmt) {
    // 0..0.28: đi lên từ khí quản qua cuống họng
    if (p < 0.28) {
      const k = p / 0.28;
      return { x: 0.48, y: -1.55 + k * 0.88 };
    }
    if (airType === 'nasal') {
      // Rẽ nhánh lên khoang mũi rồi thoát ra lỗ mũi (-1.75, 0.72)
      const k = (p - 0.28) / 0.72;
      if (k < 0.45) {
        const j = k / 0.45;
        return { x: 0.48 - j * 0.52, y: -0.67 + j * 1.72 };
      }
      const j = (k - 0.45) / 0.55;
      return { x: -0.04 - j * 1.92, y: 1.05 - j * 0.34 };
    }
    // Đường miệng: đi lên họng rồi lượn qua trên lưng lưỡi ra ngoài môi (-1.95)
    const k = (p - 0.28) / 0.72;
    const mouthY = 0.18 - openAmt * 0.14;
    if (k < 0.35) {
      const j = k / 0.35;
      return { x: 0.48 - j * 0.52, y: -0.67 + j * 1.15 };
    }
    const j = (k - 0.35) / 0.65;
    return { x: -0.04 - j * 2.05, y: 0.48 * (1 - j) + mouthY * j + Math.sin(j * Math.PI) * 0.12 };
  }

  // Vòng lặp hoạt ảnh 60fps
  let rafId = 0;
  let clockT = 0;
  let lastNow = performance.now();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const speed = slowMode ? 0.45 : 1.0;
    clockT += dt * speed;

    // Xoay camera mượt quanh tâm khoang miệng
    yaw += (targetYaw - yaw) * 0.12;
    pitch += (targetPitch - pitch) * 0.12;
    const dist = 5.4;
    const cx = -0.18, cy = 0.08, cz = -0.42;
    camera.position.set(
      cx + Math.sin(yaw) * Math.cos(pitch) * dist,
      cy + Math.sin(pitch) * dist,
      cz + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.lookAt(cx, cy, cz);

    // Tính khẩu hình mục tiêu (có trượt cho nguyên âm đôi & bật mở cho âm bật hơi)
    let g = 0;
    if (target.glide) g = 0.5 - 0.5 * Math.cos(clockT * 2.1); // trượt mượt 0 -> 1 -> 0
    const burst = target.air === 'plosive' ? (Math.sin(clockT * 3.4) > 0.35 ? 1 : 0) : 0;

    const tOpen = (target.glide ? target.open * (1 - g) + target.glide.open * g : target.open) + burst * 0.24;
    const tRound = target.glide ? target.round * (1 - g) + target.glide.round * g : target.round;
    const tClosed = (target.lipsClosed && !burst) ? 1 : 0;
    const tLabio = target.labiodental ? 1 : 0;
    const tVelum = target.velumOpen || 0;
    const tTongue = target.glide
      ? target.tongue.map((v, i) => v * (1 - g) + target.glide.tongue[i] * g)
      : target.tongue.map((v, i) => (i === 1 && burst ? v - 0.34 : v));

    const lerp = Math.min(1, dt * 8 * speed);
    curState.open += (tOpen - curState.open) * lerp;
    curState.round += (tRound - curState.round) * lerp;
    curState.lipsClosed += (tClosed - curState.lipsClosed) * lerp;
    curState.labiodental += (tLabio - curState.labiodental) * lerp;
    curState.velumOpen += (tVelum - curState.velumOpen) * lerp;
    for (let i = 0; i < 4; i++) curState.tongue[i] += (tTongue[i] - curState.tongue[i]) * lerp;

    // 1. Hàm dưới & môi
    if (jawPivot) {
      jawPivot.rotation.z = curState.open * 0.32 - curState.lipsClosed * 0.08;
    }
    if (upperLip) {
      upperLip.position.x = -curState.round * 0.14;
      upperLip.position.y = -curState.lipsClosed * 0.07;
    }
    if (lowerLip) {
      lowerLip.position.x = -curState.round * 0.14 + curState.labiodental * 0.26;
      lowerLip.position.y = curState.lipsClosed * 0.08 + curState.labiodental * 0.16;
    }
    // 2. Ngạc mềm mở/đóng đường mũi
    if (velumPivot) {
      velumPivot.rotation.z = -curState.velumOpen * 0.44;
    }
    // 3. Biến dạng lưỡi 3D mượt theo 4 điểm cấu âm [tipX, tipY, midY, backY]
    if (tongueMesh && tongueBase) {
      const pos = tongueMesh.geometry.attributes.position;
      const [tipX, tipY, midY, backY] = curState.tongue;
      for (let i = 0; i < tongueBase.length; i++) {
        const b = tongueBase[i];
        const u = b.u;
        const u1 = 1 - u;
        // Nội suy Cubic Bezier từ gốc họng (0.44, -0.78) -> back -> mid -> tip
        const cxT = u1 * u1 * u1 * 0.44 + 3 * u1 * u1 * u * 0.18 + 3 * u1 * u * u * (-0.42) + u * u * u * tipX;
        const cyT = u1 * u1 * u1 * (-0.78) + 3 * u1 * u1 * u * backY + 3 * u1 * u * u * midY + u * u * u * tipY;
        pos.setXYZ(i, cxT + b.dx, cyT + b.dy, b.z);
      }
      pos.needsUpdate = true;
      tongueMesh.geometry.computeVertexNormals();
    }
    // 4. Cuống họng (Dây thanh quản rung đỏ cam khi voiced=true)
    const voiced = !!target.voiced;
    if (vfPivot) {
      vfPivot.position.x = 0.46 + (voiced ? Math.sin(clockT * 58) * 0.022 : 0);
    }
    for (const m of vfMats) {
      if (voiced) {
        m.color.setHex(0xff5a36);
        m.emissive.setHex(0xff3b1f);
        m.emissiveIntensity = 0.65 + 0.35 * Math.sin(clockT * 42);
      } else {
        m.color.setHex(0x8d99ae);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }
    rippleGroup.visible = voiced;
    if (voiced) {
      ripples.forEach((r, idx) => {
        const p = (clockT * 1.9 + idx * 0.5) % 1;
        const sc = 0.55 + p * 1.35;
        r.scale.set(sc, sc, sc);
        r.material.opacity = (1 - p) * 0.75;
      });
    }

    // 5. Hạt luồng khí 3D
    const airSpeed = target.air === 'fricative' ? 0.72 : target.air === 'plosive' ? (burst ? 1.15 : 0.18) : 0.48;
    airMat.color.setHex(target.air === 'nasal' ? 0x22c55e : target.air === 'plosive' ? 0xf59e0b : 0x1d9bf0);
    for (const pt of airParticles) {
      pt.phase = (pt.phase + dt * speed * airSpeed) % 1;
      const pos2 = sampleAirPoint(pt.phase, target.air, curState.open);
      const jitter = target.air === 'fricative' && pt.phase > 0.62 ? Math.sin(clockT * 40 + pt.phase * 20) * 0.04 : 0;
      pt.mesh.position.set(pos2.x, pos2.y + jitter, -0.42 + pt.zOff);
      const s = 0.6 + Math.sin(pt.phase * Math.PI) * 0.75;
      pt.mesh.scale.setScalar(s);
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(tick);

  activeCleanup = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    renderer.dispose();
  };
}
