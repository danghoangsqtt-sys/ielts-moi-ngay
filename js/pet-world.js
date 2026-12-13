// Thảo Nguyên Linh Thú HD-2.5D Màn Hình Dọc (Phase 27A · v1.78.0)
// Phong cách Pokopia × Pokémon 3D: Địa hình bậc thang Three.js + Nhân vật & Linh Thú 2.5D chạy theo sau
// + 3 khu Bụi Cỏ Hoang Dã (Tall Grass) + Chiến đấu Solo 2.5D qua câu hỏi IELTS (tối ưu 1 tay màn dọc).
import * as THREE from '../vendor/three/three.module.min.js';
import { getMeta, setMeta } from './db.js';
import { esc, dstr, toast as defaultToast, haptic } from './utils.js';
import { PET_ELEMENTS, PET_ITEMS } from './pet-data.js';
import { getPetState, petDisplayInfo, awardActivePetExp, addPetItem } from './pet-engine.js';
import { buildPvpDeck, makeFighter, PVP_TIMERS, PVP_TYPE_LABEL } from './pet-pvp-core.js';
import { emitStudy } from './study-src.js';
import {
  GRASS_ZONES, FARM_SEEDS, detectGrassZone,
  rollWildEncounter, resolveWildTurn, rollWildReward,
} from './pet-world-core.js';

let activeCleanup = null;

export function stopPetWorld() {
  if (activeCleanup) {
    try { activeCleanup(); } catch { /* bỏ qua */ }
    activeCleanup = null;
  }
}

// Tạo bóng đổ tròn mềm dưới chân nhân vật / linh thú 2.5D
function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 4, 32, 32, 28);
  gr.addColorStop(0, 'rgba(15,23,42,0.42)');
  gr.addColorStop(1, 'rgba(15,23,42,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Tạo bảng chỉ dẫn 2D gắn trong không gian 3D
function makeSignSprite(text, bg = '#fff7ed', border = '#f59e0b', fg = '#7c2d12') {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 84;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.strokeStyle = border;
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(6, 6, 308, 72, 20);
  g.fill(); g.stroke();
  g.fillStyle = fg;
  g.font = 'bold 25px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 160, 43);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(3.8, 1.0, 1);
  return sp;
}

// Tạo nhân vật / linh thú 2.5D (Billboard Sprite đứng trên mặt đất + bóng đổ)
function makeBillboardActor(imgUrl, size, shadowTex, { pixelArt = false, fallbackColor = '#f59e0b' } = {}) {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 0.82, size * 0.48),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const mat = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.05 });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  sprite.position.y = size * 0.48;
  group.add(sprite);

  // Nạp ảnh thật (hỗ trợ lật trái/phải mượt mà)
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (pixelArt) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
    }
    tex.needsUpdate = true;
    mat.map = tex;
    mat.needsUpdate = true;
  };
  img.onerror = () => {
    // Dự phòng vẽ chấm tròn màu nếu ảnh lỗi
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = fallbackColor; ctx.beginPath(); ctx.arc(32, 32, 24, 0, Math.PI * 2); ctx.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex; mat.needsUpdate = true;
  };
  img.src = imgUrl;

  return {
    group,
    sprite,
    size,
    facing: 1,
    setFlip(dirX) {
      if (Math.abs(dirX) < 0.08) return;
      const next = dirX < 0 ? -1 : 1;
      if (next !== this.facing) {
        this.facing = next;
        sprite.scale.x = size * next;
      }
    },
  };
}

// Dựng thế giới Thảo Nguyên 3D bậc thang phong cách Pokopia
function buildPokopiaWorld(scene) {
  const obstacles = []; // { x, z, r }
  const grassTufts = []; // { mesh, baseX, phase, zoneId }
  const waterMeshes = [];

  // 1. Nền cỏ xanh mướt sáng nắng
  const lawnCanvas = document.createElement('canvas');
  lawnCanvas.width = 128; lawnCanvas.height = 128;
  const lg = lawnCanvas.getContext('2d');
  lg.fillStyle = '#7cd957'; lg.fillRect(0, 0, 128, 128);
  lg.fillStyle = '#70cf4c'; lg.fillRect(0, 0, 64, 64); lg.fillRect(64, 64, 64, 64);
  lg.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 18; i++) lg.fillRect((i * 29) % 120, (i * 47) % 120, 4, 4);
  const lawnTex = new THREE.CanvasTexture(lawnCanvas);
  lawnTex.colorSpace = THREE.SRGBColorSpace;
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping;
  lawnTex.repeat.set(16, 18);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 56),
    new THREE.MeshLambertMaterial({ map: lawnTex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Đường đất cát vàng nối Làng → 3 Bãi Cỏ → Vườn Rau → Cổng PvP
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xf2d79f });
  const addPath = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), pathMat);
    m.position.set(x, 0.02, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  addPath(0, 2, 4.4, 22);       // trục Bắc-Nam trung tâm
  addPath(0, -7.5, 22, 3.2);    // trục ngang nối Thảo Nguyên Xanh ↔ Rừng Sương Mù
  addPath(0, 4.5, 18, 3.0);     // trục ngang nối Hồ Nước ↔ Vườn Rau
  addPath(0, -13, 3.6, 8);      // lối lên Đỉnh Bão Tố

  // 3. Địa hình bậc thang kiểu Pokopia bao quanh viền thế giới
  const cliffMat = new THREE.MeshLambertMaterial({ color: 0xd9b382 });
  const capMat = new THREE.MeshLambertMaterial({ color: 0x62c445 });
  const addTerrace = (x, z, w, d, h) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cliffMat);
    body.position.set(x, h / 2, z);
    body.castShadow = true; body.receiveShadow = true;
    scene.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.34, d + 0.16), capMat);
    cap.position.set(x, h + 0.12, z);
    cap.receiveShadow = true;
    scene.add(cap);
  };
  addTerrace(0, -23.5, 42, 6, 3.4);
  addTerrace(-14, -21, 14, 5, 2.0);
  addTerrace(14, -21, 14, 5, 2.0);
  addTerrace(-21, -2, 6, 38, 2.6);
  addTerrace(21, -2, 6, 38, 2.6);
  addTerrace(0, 17, 42, 6, 1.8);

  // 4. Cây tán tròn kiểu Pokopia
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const leafMats = [
    new THREE.MeshLambertMaterial({ color: 0x3eb849 }),
    new THREE.MeshLambertMaterial({ color: 0x2ea043 }),
    new THREE.MeshLambertMaterial({ color: 0x52c45a }),
  ];
  const addTree = (x, z, s = 1) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.44 * s, 1.5 * s, 7), trunkMat);
    trunk.position.y = 0.75 * s; trunk.castShadow = true; g.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * s, 1), leafMats[Math.abs(Math.round(x + z)) % leafMats.length]);
    crown.position.y = 2.1 * s; crown.scale.y = 0.88; crown.castShadow = true; g.add(crown);
    g.position.set(x, 0, z);
    scene.add(g);
    obstacles.push({ x, z, r: 0.9 * s });
  };
  [
    [-15, 2, 1.15], [-15, 11, 1.0], [-7, 11.5, 0.95], [15, 11, 1.1],
    [15.5, -1, 1.05], [-16, -14, 1.2], [16, -15, 1.2], [-9, -18, 1.0], [9, -18, 1.0],
  ].forEach(([x, z, s]) => addTree(x, z, s));

  // 5. Trạm Linh Thú mái đỏ-trắng dễ thương (Bắc quảng trường)
  const center = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 3.6), new THREE.MeshLambertMaterial({ color: 0xfff8f0 }));
  wall.position.y = 1.2; wall.castShadow = true; wall.receiveShadow = true; center.add(wall);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.15, 4.2), new THREE.MeshLambertMaterial({ color: 0xef4444 }));
  roof.position.y = 2.9; roof.castShadow = true; center.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.15), new THREE.MeshLambertMaterial({ color: 0x38bdf8 }));
  door.position.set(0, 0.7, 1.82); center.add(door);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14), new THREE.MeshLambertMaterial({ color: 0xfef08a }));
  badge.rotation.x = Math.PI / 2; badge.position.set(0, 2.9, 2.12); center.add(badge);
  center.position.set(0, 0, -1.2);
  scene.add(center);
  obstacles.push({ x: 0, z: -1.2, r: 2.8 });
  const centerSign = makeSignSprite('🏥 Trạm Linh Thú', '#fff1f2', '#fb7185', '#9f1239');
  centerSign.position.set(0, 4.3, -1.2);
  scene.add(centerSign);

  // 6. Hồ Nước Xanh bên trái (Tây quảng trường)
  const pond = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.16, 4.8),
    new THREE.MeshLambertMaterial({ color: 0x38bdf8 }),
  );
  pond.position.set(-10.5, 0.03, 5.2);
  scene.add(pond);
  waterMeshes.push(pond);
  const lilyMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
  [[-11.8, 4.4], [-9.2, 6.0], [-10.6, 5.4]].forEach(([lx, lz]) => {
    const lily = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 10), lilyMat);
    lily.position.set(lx, 0.12, lz);
    scene.add(lily);
  });
  obstacles.push({ x: -10.5, z: 5.2, r: 2.7 });

  // 7. Vườn Rau Củ 3D bên phải (Đông quảng trường — sẵn sàng thu hoạch ở 27B)
  const fenceMat = new THREE.MeshLambertMaterial({ color: 0xb47b47 });
  const soilMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
  const sproutMat = new THREE.MeshLambertMaterial({ color: 0x4ade80 });
  const tomatoMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  const garden = new THREE.Group();
  garden.position.set(10.5, 0, 5.2);
  // 6 luống đất có mầm rau & cà chua trang trí
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const bx = (col - 1) * 2.1;
      const bz = (row - 0.5) * 2.0;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 1.3), soilMat);
      bed.position.set(bx, 0.11, bz);
      garden.add(bed);
      for (let k = -1; k <= 1; k++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 6), sproutMat);
        sp.position.set(bx + k * 0.42, 0.36, bz);
        garden.add(sp);
        if ((row + col + k) % 2 === 0) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), tomatoMat);
          fruit.position.set(bx + k * 0.42, 0.32, bz + 0.16);
          garden.add(fruit);
        }
      }
    }
  }
  // Hàng rào gỗ quanh vườn
  const addFence = (x, z, w, d) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.65, d), fenceMat);
    f.position.set(x, 0.32, z); f.castShadow = true; garden.add(f);
  };
  addFence(0, -2.2, 6.8, 0.22);
  addFence(0, 2.2, 6.8, 0.22);
  addFence(3.4, 0, 0.22, 4.4);
  scene.add(garden);
  const gardenSign = makeSignSprite('🥕 Vườn Rau Củ', '#fefce8', '#eab308', '#854d0e');
  gardenSign.position.set(10.5, 2.2, 2.6);
  scene.add(gardenSign);

  // 8. Cổng Đấu Trường PvP (Nam-Đông)
  const gate = new THREE.Group();
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 0.7), pillarMat); pL.position.set(-1.6, 1.4, 0); gate.add(pL);
  const pR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 0.7), pillarMat); pR.position.set(1.6, 1.4, 0); gate.add(pR);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 0.8), new THREE.MeshLambertMaterial({ color: 0x3b82f6 }));
  topBar.position.set(0, 2.95, 0); gate.add(topBar);
  gate.position.set(6.5, 0, 10.6);
  scene.add(gate);
  const pvpSign = makeSignSprite('⚔️ Cổng Đấu PvP', '#eff6ff', '#3b82f6', '#1e40af');
  pvpSign.position.set(6.5, 4.1, 10.6);
  scene.add(pvpSign);

  // 9. 3 Khu Bãi Cỏ Cao Hoang Dã (Tall Grass) rung gió
  const grassBladeGeo = new THREE.ConeGeometry(0.28, 0.92, 5);
  for (const zDef of GRASS_ZONES) {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(zDef.hw * 2, zDef.hd * 2),
      new THREE.MeshLambertMaterial({ color: zDef.id === 'storm' ? 0x4c1d95 : zDef.id === 'forest' ? 0x115e59 : 0x15803d }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zDef.x, 0.03, zDef.z);
    scene.add(pad);

    const tuftColor = zDef.id === 'storm' ? 0x8b5cf6 : zDef.id === 'forest' ? 0x14b8a6 : 0x22c55e;
    const tuftMat = new THREE.MeshLambertMaterial({ color: tuftColor });
    const cols = 7; const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gx = zDef.x - zDef.hw + 0.7 + (c / (cols - 1)) * (zDef.hw * 2 - 1.4) + ((r % 2) * 0.25 - 0.12);
        const gz = zDef.z - zDef.hd + 0.6 + (r / (rows - 1)) * (zDef.hd * 2 - 1.2);
        const tuft = new THREE.Mesh(grassBladeGeo, tuftMat);
        tuft.position.set(gx, 0.42, gz);
        scene.add(tuft);
        grassTufts.push({ mesh: tuft, baseX: gx, phase: (r * 1.3 + c * 0.9), zoneId: zDef.id });
      }
    }
    const zSign = makeSignSprite(`${zDef.em} ${zDef.name}`, '#ffffff', zDef.color, '#0f172a');
    zSign.position.set(zDef.x, 2.35, zDef.z - zDef.hd - 0.4);
    scene.add(zSign);
  }

  return { obstacles, grassTufts, waterMeshes };
}

// ============================================================
// GIAO DIỆN CHÍNH: THẢO NGUYÊN LINH THÚ 2.5D MÀN HÌNH DỌC
// ============================================================
export async function mountPetWorld(hostEl, ctx = {}) {
  stopPetWorld();
  const toast = ctx.toast || defaultToast;
  const heroData = await (ctx.getHero ? ctx.getHero() : Promise.resolve({ name: 'Bạn', gender: 'male' }));
  const rankData = ctx.getRank ? ctx.getRank() : { tier: 0 };
  const heroImgUrl = ctx.heroImgUrl || './img/hero/hero-01.webp';
  const petSt = await getPetState();
  const activePet = petSt.slots[petSt.activeIdx] || petSt.slots.find(Boolean) || null;
  const activeInfo = activePet ? petDisplayInfo(activePet) : null;
  const farmMeta = (await getMeta('petFarm', null)) || { seeds: {}, wildDay: '', wildWins: 0, wildEggs: 0 };
  const totalSeeds = () => Object.values(farmMeta.seeds || {}).reduce((a, b) => a + (Number(b) || 0), 0);

  hostEl.innerHTML = `
  <div class="pw-root" id="pwRoot">
    <canvas class="pw-canvas" id="pwCanvas"></canvas>

    <!-- HUD MỎNG PHÍA TRÊN (MÀN DỌC) -->
    <div class="pw-hud-top">
      <button type="button" class="pw-pill pw-back" id="pwBack">← Thoát</button>
      <div class="pw-pill pw-me">
        <img src="${esc(heroImgUrl)}" alt="" class="pw-av" />
        <div>
          <b>${esc(heroData?.name || 'Bạn')}</b>
          <small>Bậc ${Number(rankData?.tier) || 0}${activeInfo ? ` · ${esc(activeInfo.name)} Lv.${activePet.lv}` : ''}</small>
        </div>
      </div>
      <div class="pw-pill pw-seed-pill" id="pwSeedPill" title="Hạt giống rau củ thu thập được">🌱 <b id="pwSeedCnt">${totalSeeds()}</b></div>
    </div>

    <!-- THANH TRẠNG THÁI KHU VỰC / BỤI CỎ -->
    <div class="pw-zone-banner" id="pwZoneBanner">🏡 Quảng trường Thảo Nguyên · Đi vào bụi cỏ để gặp Linh Thú!</div>

    <!-- DẤU CHẤM THAN ! KHI ĐỤNG ĐỘ -->
    <div class="pw-exclaim" id="pwExclaim" hidden>!</div>

    <!-- ĐIỀU KHIỂN 1 TAY PHÍA DƯỚI -->
    <div class="pw-hud-bot">
      <div class="pw-joy" id="pwJoy" aria-label="Cần điều khiển di chuyển">
        <div class="pw-joy-knob" id="pwKnob"></div>
      </div>
      <div class="pw-actions">
        <button type="button" class="pw-act-btn is-hunt" id="pwHuntBtn">🌿 Tìm thú</button>
        <button type="button" class="pw-act-btn is-pvp" id="pwPvpBtn">⚔️ Đấu PvP</button>
      </div>
    </div>

    <!-- LỚP TRẬN SOLO 2.5D MÀN HÌNH DỌC -->
    <div class="pwb-overlay" id="pwBattle" hidden></div>
  </div>`;

  const root = hostEl.querySelector('#pwRoot');
  const canvas = root.querySelector('#pwCanvas');
  const zoneBanner = root.querySelector('#pwZoneBanner');
  const exclaimEl = root.querySelector('#pwExclaim');
  const battleEl = root.querySelector('#pwBattle');
  const seedCntEl = root.querySelector('#pwSeedCnt');

  // Khởi tạo Three.js tối ưu cho màn hình dọc mobile 60fps
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9be2ff);
  scene.fog = new THREE.Fog(0xbfeaff, 34, 68);

  const camera = new THREE.PerspectiveCamera(46, 9 / 16, 0.5, 110);
  camera.position.set(0, 14.5, 18);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x6ab04c, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7e0, 1.1);
  sun.position.set(16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
  scene.add(sun);

  const { obstacles, grassTufts, waterMeshes } = buildPokopiaWorld(scene);
  const shadowTex = makeShadowTexture();

  // Nhân vật chính 2.5D + Linh Thú đồng hành chạy theo sau
  const heroActor = makeBillboardActor(heroImgUrl, 2.35, shadowTex, { pixelArt: false, fallbackColor: '#3b82f6' });
  heroActor.group.position.set(0, 0, 5.2);
  scene.add(heroActor.group);

  let petActor = null;
  if (activeInfo?.img) {
    petActor = makeBillboardActor(activeInfo.img, 1.85, shadowTex, { pixelArt: true, fallbackColor: '#f59e0b' });
    petActor.group.position.set(-1.5, 0, 6.2);
    scene.add(petActor.group);
  }

  // Các Linh Thú ở ô khác dạo chơi quanh vườn
  const roamPets = [];
  petSt.slots.forEach((slotPet, idx) => {
    if (!slotPet || idx === petSt.activeIdx) return;
    const inf = petDisplayInfo(slotPet);
    if (!inf?.img) return;
    const a = makeBillboardActor(inf.img, 1.55, shadowTex, { pixelArt: true });
    const homeX = idx === 1 ? 6.5 : -5.5;
    const homeZ = idx === 1 ? 4.2 : 3.4;
    a.group.position.set(homeX, 0, homeZ);
    scene.add(a.group);
    roamPets.push({ actor: a, homeX, homeZ, phase: idx * 2.4 });
  });

  // Resize chuẩn màn hình dọc / desktop
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  // Điều khiển: Joystick ảo 1 tay + WASD/Arrows
  const joy = { x: 0, y: 0, active: false, id: null, cx: 0, cy: 0 };
  const keys = {};
  const joyEl = root.querySelector('#pwJoy');
  const knobEl = root.querySelector('#pwKnob');
  const JOY_R = 42;

  const updateJoy = (clientX, clientY) => {
    const dx = clientX - joy.cx;
    const dy = clientY - joy.cy;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(dist, JOY_R);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * cl;
    const ky = Math.sin(ang) * cl;
    knobEl.style.transform = `translate(${kx}px, ${ky}px)`;
    joy.x = kx / JOY_R;
    joy.y = ky / JOY_R;
  };
  const resetJoy = () => {
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    knobEl.style.transform = 'translate(0px, 0px)';
  };
  joyEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const r = joyEl.getBoundingClientRect();
    joy.active = true; joy.id = e.pointerId;
    joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
    joyEl.setPointerCapture?.(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyEl.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) updateJoy(e.clientX, e.clientY); });
  joyEl.addEventListener('pointerup', resetJoy);
  joyEl.addEventListener('pointercancel', resetJoy);

  const onKeyDown = (e) => { keys[e.code] = true; };
  const onKeyUp = (e) => { keys[e.code] = false; };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ============================================================
  // TRẬN SOLO 2.5D MÀN HÌNH DỌC KHI ĐỤNG ĐỘ TRONG BỤI CỎ
  // ============================================================
  let inBattle = false;
  let grassDist = 0;
  let lastZoneId = '';
  let battleTimer = null;

  async function saveFarmMeta() {
    await setMeta('petFarm', farmMeta);
    if (seedCntEl) seedCntEl.textContent = String(totalSeeds());
  }

  async function startWildBattle(zone) {
    if (inBattle) return;
    inBattle = true;
    resetJoy();
    haptic?.(25);
    exclaimEl.hidden = false;
    await new Promise((r) => setTimeout(r, 480));
    exclaimEl.hidden = true;

    const latestPetSt = await getPetState();
    const myPet = latestPetSt.slots[latestPetSt.activeIdx] || latestPetSt.slots.find(Boolean);
    const player = myPet
      ? makeFighter(myPet, heroData?.name || 'Bạn')
      : makeFighter({ speciesId: 'quang_khuyen', lv: 3 }, heroData?.name || 'Bạn');
    const enc = rollWildEncounter(zone.id, player.lv);
    const enemy = enc.fighter;

    const cards = ctx.getCards ? await ctx.getCards() : [];
    const testBank = ctx.getTestBank ? await ctx.getTestBank() : null;
    const deck = buildPvpDeck({ cards, testBank, topic: 'all', count: 14, seed: Date.now() });

    let qIdx = 0;
    let skillIdx = 0;
    let locked = false;
    let qStartAt = 0;
    let battleLog = `${zone.em} ${enc.info.name} hoang dã (Lv.${enemy.lv}) xuất hiện!`;

    const closeBattle = () => {
      clearInterval(battleTimer); battleTimer = null;
      battleEl.hidden = true;
      battleEl.innerHTML = '';
      inBattle = false;
      grassDist = 0;
    };

    const renderBattle = () => {
      const q = deck[qIdx % deck.length];
      const limitSec = PVP_TIMERS[q.type] || 12;
      const pPct = Math.max(0, Math.round((player.hp / Math.max(1, player.maxHp)) * 100));
      const ePct = Math.max(0, Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100));
      const eMeta = enc.elemMeta;

      battleEl.hidden = false;
      battleEl.innerHTML = `
      <div class="pwb-shell">
        <!-- NỬA TRÊN: SÂN ĐẤU THẢO NGUYÊN 2.5D -->
        <div class="pwb-stage is-${zone.id}">
          <div class="pwb-toprow">
            <span class="pwb-ztag">${zone.em} ${esc(zone.name)} · ${esc(zone.band)}</span>
            <button type="button" class="pwb-flee" id="pwbFlee">🏃 Rút lui</button>
          </div>

          <!-- ĐỊCH (PHẢI TRÊN) -->
          <div class="pwb-enemy-box">
            <div class="pwb-hpcard">
              <div class="pwb-hprow"><b>${esc(enemy.name)}</b><span class="pwb-lv">Lv.${enemy.lv}</span></div>
              <div class="pwb-el" style="background:${eMeta.bg};color:${eMeta.color}">${eMeta.em} ${esc(eMeta.name)}</div>
              <div class="pwb-hpbar"><i style="width:${ePct}%"></i></div>
              <div class="pwb-hpnum">${enemy.hp}/${enemy.maxHp} HP</div>
            </div>
            <div class="pwb-sprite-wrap is-enemy" id="pwbEnemySpr">
              <div class="pwb-pad"></div>
              <img class="pet-pixel-img pwb-spr" src="${esc(enemy.img)}" alt="${esc(enemy.name)}" />
              <div class="pwb-fx" id="pwbEnemyFx"></div>
            </div>
          </div>

          <!-- NHÀ (TRÁI DƯỚI) -->
          <div class="pwb-player-box">
            <div class="pwb-sprite-wrap is-player" id="pwbPlayerSpr">
              <div class="pwb-pad"></div>
              <img class="pet-pixel-img pwb-spr" src="${esc(player.img)}" alt="${esc(player.name)}" />
              <div class="pwb-fx" id="pwbPlayerFx"></div>
            </div>
            <div class="pwb-hpcard">
              <div class="pwb-hprow"><b>${esc(player.name)}</b><span class="pwb-lv">Lv.${player.lv}</span></div>
              <div class="pwb-hpbar is-me"><i style="width:${pPct}%"></i></div>
              <div class="pwb-hpnum">${player.hp}/${player.maxHp} HP</div>
            </div>
          </div>

          <div class="pwb-log" id="pwbLog">${esc(battleLog)}</div>
        </div>

        <!-- NỬA DƯỚI: CHỌN KỸ NĂNG + CÂU HỎI IELTS 1 TAY -->
        <div class="pwb-panel">
          <div class="pwb-skills">
            ${(player.skills || []).map((sk, i) => `
              <button type="button" class="pwb-sk ${i === skillIdx ? 'on' : ''}" data-sk="${i}">
                <b>${esc(sk.name)}</b><small>⚔️ ×${sk.power}</small>
              </button>`).join('')}
          </div>

          <div class="pwb-qmeta">
            <span>${PVP_TYPE_LABEL[q.type] || '📘 Câu hỏi'}</span>
            <div class="pwb-tbar"><i id="pwbTbar" style="width:100%"></i></div>
            <b id="pwbTnum">${limitSec}s</b>
          </div>

          <div class="pwb-qbox">
            <div class="grow" style="min-width:0">
              ${q.passage ? `<div class="pwb-pass">${esc(q.passage)}</div>` : ''}
              <div class="pwb-qtxt">${esc(q.q || q.prompt || '')}</div>
            </div>
            ${(q.audio || q.speakText) && ctx.speak ? '<button type="button" class="pwb-spk" id="pwbSpk">🔊 Nghe</button>' : ''}
          </div>

          <div class="pwb-opts">
            ${(q.opts || q.options || []).map((opt, idx) => `<button type="button" class="pwb-opt" data-opt="${idx}">${esc(opt)}</button>`).join('')}
          </div>
        </div>
      </div>`;

      battleEl.querySelector('#pwbFlee').onclick = closeBattle;
      battleEl.querySelectorAll('[data-sk]').forEach((b) => {
        b.onclick = () => { if (locked) return; skillIdx = Number(b.dataset.sk); renderBattle(); };
      });
      const spkBtn = battleEl.querySelector('#pwbSpk');
      const spkTxt = q.audio || q.speakText || '';
      if (spkBtn && spkTxt && ctx.speak) {
        spkBtn.onclick = () => ctx.speak(spkTxt);
        if (q.type === 'listening') ctx.speak(spkTxt);
      }

      // Đếm ngược câu hỏi
      clearInterval(battleTimer);
      qStartAt = Date.now();
      const limitMs = limitSec * 1000;
      const tbar = battleEl.querySelector('#pwbTbar');
      const tnum = battleEl.querySelector('#pwbTnum');
      battleTimer = setInterval(() => {
        const left = Math.max(0, limitMs - (Date.now() - qStartAt));
        if (tbar) tbar.style.width = `${(left / limitMs) * 100}%`;
        if (tnum) tnum.textContent = `${Math.ceil(left / 1000)}s`;
        if (left <= 0) {
          clearInterval(battleTimer);
          handleAnswer(-1, q, limitMs);
        }
      }, 120);

      battleEl.querySelectorAll('[data-opt]').forEach((b) => {
        b.onclick = () => handleAnswer(Number(b.dataset.opt), q, limitMs);
      });
    };

    const handleAnswer = async (picked, q, limitMs) => {
      if (locked) return;
      locked = true;
      clearInterval(battleTimer);
      const elapsedMs = Date.now() - qStartAt;
      const ansIdx = q.ans ?? q.answerIdx ?? 0;
      const correct = picked === ansIdx;

      // Tô màu đáp án ngay
      battleEl.querySelectorAll('[data-opt]').forEach((b) => {
        const idx = Number(b.dataset.opt);
        b.disabled = true;
        if (idx === ansIdx) b.classList.add('right');
        else if (idx === picked) b.classList.add('wrong');
      });

      // Cộng vào Bảng Nhiệm Vụ (Phase 25A)
      if (correct) {
        emitStudy(q.type === 'grammar' ? 'grammar' : 'reviews', 1, 'game');
      }

      const turn = resolveWildTurn({ player, enemy, skillIdx, correct, elapsedMs, limitMs });
      player.hp = turn.playerHp;
      enemy.hp = turn.enemyHp;
      battleLog = turn.log;

      const logEl = battleEl.querySelector('#pwbLog');
      if (logEl) logEl.textContent = battleLog;

      // Hiệu ứng rung + tung chiêu theo nguyên tố
      const hitTarget = battleEl.querySelector(turn.actor === 'player' ? '#pwbEnemySpr' : '#pwbPlayerSpr');
      const fxSlot = battleEl.querySelector(turn.actor === 'player' ? '#pwbEnemyFx' : '#pwbPlayerFx');
      const elMap = { fire: '🔥', water: '💧', wood: '🌿', thunder: '⚡', light: '✨' };
      const fxIco = elMap[turn.skill?.elem || (turn.actor === 'player' ? player.elem : enemy.elem)] || '💥';
      if (fxSlot) fxSlot.innerHTML = `<span class="pwb-boom">${fxIco} -${turn.dmg}</span>`;
      if (hitTarget) hitTarget.classList.add('is-hit');
      haptic?.(turn.actor === 'player' ? 16 : 30);

      await new Promise((r) => setTimeout(r, 950));
      if (turn.winner) return finishBattle(turn.winner === 'player');
      qIdx++;
      locked = false;
      renderBattle();
    };

    const finishBattle = async (won) => {
      const today = dstr();
      if (farmMeta.wildDay !== today) {
        farmMeta.wildDay = today;
        farmMeta.wildWins = 0;
        farmMeta.wildEggs = 0;
      }
      const rw = rollWildReward(zone.id, won, { eggsToday: farmMeta.wildEggs, winsToday: farmMeta.wildWins });
      if (won) farmMeta.wildWins++;
      if (rw.luckyEgg) {
        farmMeta.wildEggs++;
        await addPetItem('egg_mystery', 1);
      }
      for (const s of rw.seeds) {
        farmMeta.seeds[s.id] = (farmMeta.seeds[s.id] || 0) + s.qty;
      }
      if (rw.foodId) await addPetItem(rw.foodId, 1);
      if (rw.petExp > 0) await awardActivePetExp(rw.petExp);
      if (won) emitStudy('games', 1, 'game');
      await saveFarmMeta();

      const seedTxt = rw.seeds.map((s) => `${FARM_SEEDS[s.id]?.em || '🌱'} +${s.qty} ${FARM_SEEDS[s.id]?.name || s.id}`).join(', ');
      const foodTxt = rw.foodId && PET_ITEMS[rw.foodId] ? `${PET_ITEMS[rw.foodId].em} +1 ${PET_ITEMS[rw.foodId].name}` : '';
      battleEl.innerHTML = `
      <div class="pwb-res">
        <div class="pwb-res-card">
          <div class="pwb-res-ico">${won ? '🏆' : '💪'}</div>
          <h3>${won ? `Chiến thắng ${esc(enemy.name)}!` : 'Linh Thú đã thấm mệt!'}</h3>
          <p class="muted small">${won ? 'Trận Solo tuyệt vời — toàn bộ câu đúng đã cộng vào Bảng Nhiệm Vụ.' : 'Không sao cả, ôn thêm vài từ rồi quay lại phục thù nhé!'}</p>
          <div class="pwb-rw-list">
            <div>⭐ <b>+${rw.petExp} EXP</b> cho Linh Thú đồng hành</div>
            ${seedTxt ? `<div>${esc(seedTxt)} <i>(dùng cho Vườn Rau Củ)</i></div>` : ''}
            ${foodTxt ? `<div>${esc(foodTxt)} <i>(đã cất vào Túi Linh Thú)</i></div>` : ''}
            ${rw.luckyEgg ? '<div class="pwb-egg-hit">🥚 HÊN XUI RỚT THÊM 1 TRỨNG LINH THÚ BÍ ẨN!</div>' : ''}
          </div>
          <button type="button" class="btn primary block" id="pwbDoneBtn">🌿 Quay lại Thảo Nguyên</button>
        </div>
      </div>`;
      battleEl.querySelector('#pwbDoneBtn').onclick = closeBattle;
    };

    renderBattle();
  }

  // Nút HUD
  root.querySelector('#pwBack').onclick = () => {
    stopPetWorld();
    ctx.goBack?.();
  };
  root.querySelector('#pwPvpBtn').onclick = () => {
    if (inBattle) return;
    stopPetWorld();
    ctx.onOpenPvp?.();
  };
  root.querySelector('#pwHuntBtn').onclick = () => {
    if (inBattle) return;
    const curZ = detectGrassZone(heroActor.group.position.x, heroActor.group.position.z);
    if (curZ) return startWildBattle(curZ);
    // Nếu đang ở làng → dịch chuyển nhanh tới Thảo Nguyên Xanh gần nhất & báo nhẹ
    heroActor.group.position.set(GRASS_ZONES[0].x + 2, 0, GRASS_ZONES[0].z + 1.5);
    toast('🌿 Đã chạy vào Thảo Nguyên Xanh — đi thêm vài bước hoặc bấm Tìm thú!', 2400);
  };

  // ============================================================
  // VÒNG LẶP 60FPS (DI CHUYỂN + LINH THÚ CHẠY THEO + CỎ RUNG GIÓ)
  // ============================================================
  let rafId = 0;
  let lastT = performance.now();
  let walkPhase = 0;
  let stopped = false;

  const SPEED = 7.4;
  const BOUNDS = { minX: -17.2, maxX: 17.2, minZ: -19.5, maxZ: 13.2 };

  function loop(now) {
    if (stopped) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (!inBattle) {
      let mx = joy.x;
      let mz = joy.y;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
      if (keys.KeyW || keys.ArrowUp) mz -= 1;
      if (keys.KeyS || keys.ArrowDown) mz += 1;
      const mag = Math.hypot(mx, mz);
      if (mag > 0.08) {
        const nx = (mx / Math.max(1, mag)) * SPEED * dt;
        const nz = (mz / Math.max(1, mag)) * SPEED * dt;
        let tx = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, heroActor.group.position.x + nx));
        let tz = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, heroActor.group.position.z + nz));
        // Va chạm mềm với vật cản
        for (const o of obstacles) {
          const dx = tx - o.x; const dz = tz - o.z;
          const d = Math.hypot(dx, dz);
          if (d < o.r + 0.7 && d > 0.001) {
            tx = o.x + (dx / d) * (o.r + 0.7);
            tz = o.z + (dz / d) * (o.r + 0.7);
          }
        }
        const moved = Math.hypot(tx - heroActor.group.position.x, tz - heroActor.group.position.z);
        heroActor.group.position.x = tx;
        heroActor.group.position.z = tz;
        heroActor.setFlip(nx);
        walkPhase += dt * 11;
        heroActor.sprite.position.y = heroActor.size * 0.48 + Math.abs(Math.sin(walkPhase)) * 0.24;

        // Kiểm tra đi trong Bãi Cỏ Cao → kích hoạt đụng độ
        const z = detectGrassZone(tx, tz);
        if (z) {
          if (lastZoneId !== z.id) {
            lastZoneId = z.id;
            zoneBanner.textContent = `${z.em} ${z.name} (${z.band}) · Đang rình Linh Thú hoang dã…`;
          }
          grassDist += moved;
          if (grassDist >= 4.4) {
            grassDist = 0;
            startWildBattle(z);
          }
        } else if (lastZoneId !== '') {
          lastZoneId = '';
          const nearGarden = Math.hypot(tx - 10.5, tz - 5.2) < 4.5;
          const nearPvp = Math.hypot(tx - 6.5, tz - 10.6) < 3.2;
          zoneBanner.textContent = nearGarden
            ? `🥕 Vườn Rau Củ · Đang có ${totalSeeds()} hạt giống (mở trồng & thu hoạch ở bản kế tiếp)`
            : nearPvp
              ? '⚔️ Cổng Đấu Trường PvP · Bấm nút “⚔️ Đấu PvP” để thách đấu!'
              : '🏡 Quảng trường Thảo Nguyên · Đi vào bụi cỏ để gặp Linh Thú!';
        }
      } else {
        heroActor.sprite.position.y += (heroActor.size * 0.48 - heroActor.sprite.position.y) * Math.min(1, dt * 10);
      }

      // Linh Thú đồng hành chạy lon ton theo sau nhân vật
      if (petActor) {
        const dx = heroActor.group.position.x - petActor.group.position.x;
        const dz = heroActor.group.position.z - petActor.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.75) {
          const step = Math.min(dist - 1.55, SPEED * 0.96 * dt);
          petActor.group.position.x += (dx / dist) * step;
          petActor.group.position.z += (dz / dist) * step;
          petActor.setFlip(dx);
          petActor.sprite.position.y = petActor.size * 0.48 + Math.abs(Math.sin(now * 0.013)) * 0.26;
        } else {
          petActor.sprite.position.y = petActor.size * 0.48 + Math.sin(now * 0.004) * 0.07;
        }
      }

      // Linh Thú trong làng đi dạo nhẹ nhàng
      for (const rp of roamPets) {
        const t = now * 0.0006 + rp.phase;
        const nx = rp.homeX + Math.cos(t) * 1.6;
        const nz = rp.homeZ + Math.sin(t * 1.3) * 1.2;
        rp.actor.setFlip(nx - rp.actor.group.position.x);
        rp.actor.group.position.x = nx;
        rp.actor.group.position.z = nz;
        rp.actor.sprite.position.y = rp.actor.size * 0.48 + Math.abs(Math.sin(now * 0.006 + rp.phase)) * 0.14;
      }
    }

    // Cỏ rung rinh nhẹ trong gió + gợn nước
    const wt = now * 0.003;
    for (const g of grassTufts) {
      g.mesh.rotation.z = Math.sin(wt + g.phase) * 0.12;
    }
    for (const w of waterMeshes) {
      w.position.y = 0.03 + Math.sin(wt * 0.8) * 0.025;
    }

    // Camera góc 3/4 ấm áp theo sát nhân vật (màn dọc nhìn rộng lên phía trước)
    const camTx = heroActor.group.position.x;
    const camTz = heroActor.group.position.z + 11.2;
    camera.position.x += (camTx - camera.position.x) * Math.min(1, dt * 6);
    camera.position.z += (camTz - camera.position.z) * Math.min(1, dt * 6);
    camera.position.y = 13.8;
    camera.lookAt(camera.position.x, 0.4, heroActor.group.position.z - 2.2);

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(loop);

  activeCleanup = () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    clearInterval(battleTimer);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    renderer.dispose();
  };
}
