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
import {
  COOK_RECIPES, MEADOW_QUESTS, normalizeFarm, farmBonusOfPets,
  plotStatus, plantOnPlot, waterBoostPlot, harvestPlot, canCookRecipe, cookRecipe,
} from './pet-farm-core.js';
import {
  makeTallGrassTex, makeCropTextures, createTallGrassMesh, populateKayKitWorld,
  makeOrganicGrassTex, makeStonePathTex, populateStargladeDecor,
} from './pet-world-art.js';
import {
  createChibiHero3D, createPetModel3D,
  createShibaPet3D, createFireFoxPet3D, createWaterDragonPet3D,
} from './pet-world-3d-models.js';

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
  sp.scale.set(2.45, 0.64, 1);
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

  // 1. Nền cỏ hữu cơ dịu mắt (phong cách Starglade 2.5D — đổi mượt giữa Sáng & Huyền ảo)
  const groundMat = new THREE.MeshLambertMaterial({ map: makeOrganicGrassTex('day') });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 58), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Đường lát gạch đá cổ có viền sáng dẫn hướng (Starglade Cobble Path)
  const pathMat = new THREE.MeshLambertMaterial({ map: makeStonePathTex('day') });
  const addPath = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), pathMat);
    m.position.set(x, 0.02, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  addPath(0, 2, 4.4, 22);       // trục Bắc-Nam trung tâm
  addPath(0, -3.2, 22, 2.6);    // trục ngang trước Trạm nối về 2 bãi cỏ (không cắt ngang bụi cỏ)
  addPath(0, 4.8, 17, 2.8);     // trục ngang nối Hồ Nước ↔ Vườn Rau
  addPath(0, -11.5, 3.4, 5.5);  // lối lên Đỉnh Bão Tố

  // 3. Vòng đá cổ ngữ quảng trường + tinh thể lục giác phát sáng + đom đóm Starglade
  const sgDecor = populateStargladeDecor(scene, obstacles);

  // 4. Bảng chỉ dẫn Trạm Linh Thú (mô hình nhà KayKit tavern nạp ở populateKayKitWorld)
  const centerSign = makeSignSprite('🏥 Trạm Linh Thú', '#fff1f2', '#fb7185', '#9f1239');
  centerSign.position.set(0, 4.9, -2.2);
  scene.add(centerSign);

  // 6. Hồ Nước Xanh bên trái (Tây quảng trường)
  const pond = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.16, 4.8),
    new THREE.MeshLambertMaterial({ color: 0x38bdf8 }),
  );
  pond.position.set(-10.5, 0.03, 5.2);
  scene.add(pond);
  waterMeshes.push(pond);
  // Hoa súng & cầu gỗ 3D thật nạp từ Blender world.glb ở populateKayKitWorld
  obstacles.push({ x: -10.5, z: 5.2, r: 2.6 });

  // 7. Vườn Rau Củ 2.5D bên phải (6 luống sống vẽ 5 loại rau 2.5D sắc nét · Phase 27D)
  const soilMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const cropTex = makeCropTextures();
  const garden = new THREE.Group();
  garden.position.set(10.5, 0, 5.2);
  const plotVisuals = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const bx = (col - 1) * 2.15;
      const bz = (row - 0.5) * 2.15;
      // Khung gỗ + luống đất tơi
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 1.48), rimMat);
      rim.position.set(bx, 0.11, bz);
      rim.receiveShadow = true;
      garden.add(rim);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 1.26), soilMat);
      bed.position.set(bx, 0.13, bz);
      bed.receiveShadow = true;
      garden.add(bed);
      // 2 Sprite rau 2.5D sắc nét trên mỗi luống (mầm non → quả chín từng loại!)
      const plantGroup = new THREE.Group();
      plantGroup.position.set(bx, 0.26, bz);
      const mat = new THREE.SpriteMaterial({ map: cropTex.sprout, transparent: true, alphaTest: 0.1 });
      const spA = new THREE.Sprite(mat); spA.position.set(-0.34, 0.52, -0.1); spA.scale.set(0.95, 0.95, 1);
      const spB = new THREE.Sprite(mat); spB.position.set(0.34, 0.52, 0.14); spB.scale.set(0.95, 0.95, 1);
      plantGroup.add(spA, spB);
      garden.add(plantGroup);
      plotVisuals.push({ plantGroup, mat, sprites: [spA, spB], cropTex, isReady: false });
    }
  }
  // Hàng rào gỗ 3D thật (fenceW) nạp từ Blender world.glb ở populateKayKitWorld
  scene.add(garden);
  const gardenSign = makeSignSprite('🥕 Vườn Rau Củ', '#1e293b', '#e2b866', '#fef08a');
  gardenSign.position.set(10.5, 2.8, 2.1);
  scene.add(gardenSign);

  // 8. Bảng Cổng Đấu Trường PvP (cổng đá KayKit wallGate + flag nạp ở populateKayKitWorld)
  const pvpSign = makeSignSprite('⚔️ Cổng Đấu PvP', '#1e293b', '#60a5fa', '#e0f2fe');
  pvpSign.position.set(6.5, 4.4, 11.4);
  scene.add(pvpSign);

  // 9. 3 Khu Bãi Cỏ Cao 2.5D Nhiều Lớp (Crossed-plane 2.5D Tall Grass) rung gió & rạp theo bước chân
  for (const zDef of GRASS_ZONES) {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(zDef.hw * 2, zDef.hd * 2),
      new THREE.MeshLambertMaterial({ color: zDef.id === 'storm' ? 0x4c1d95 : zDef.id === 'forest' ? 0x115e59 : 0x166534 }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zDef.x, 0.03, zDef.z);
    scene.add(pad);

    const gTex = makeTallGrassTex(zDef.id);
    const cols = 6; const rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gx = zDef.x - zDef.hw + 0.85 + (c / (cols - 1)) * (zDef.hw * 2 - 1.7) + ((r % 2) * 0.35 - 0.17);
        const gz = zDef.z - zDef.hd + 0.75 + (r / (rows - 1)) * (zDef.hd * 2 - 1.5);
        const tuft = createTallGrassMesh(gTex, 1.7, 1.28);
        tuft.position.set(gx, 0.02, gz);
        scene.add(tuft);
        grassTufts.push({ mesh: tuft, baseX: gx, baseZ: gz, phase: (r * 1.3 + c * 0.9), zoneId: zDef.id });
      }
    }
    const zSign = makeSignSprite(`${zDef.em} ${zDef.name}`, '#ffffff', zDef.color, '#0f172a');
    zSign.position.set(zDef.x, 2.5, zDef.z - zDef.hd - 0.4);
    scene.add(zSign);
  }

  return { obstacles, grassTufts, waterMeshes, plotVisuals, groundMat, pathMat, sgDecor };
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
  const farmMeta = normalizeFarm(await getMeta('petFarm', null), dstr());
  await setMeta('petFarm', farmMeta);
  const totalSeeds = () => Object.values(farmMeta.seeds || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const readyPlotsCount = () => farmMeta.plots.filter((p) => p && plotStatus(p).state === 'ready').length;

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
        <button type="button" class="pw-act-btn is-theme" id="pwThemeBtn" style="background:rgba(15,23,42,.82);color:#7dd3fc;border:1.5px solid #e2b866">✨ Starglade</button>
        <button type="button" class="pw-act-btn is-cam" id="pwCamBtn" style="background:rgba(15,23,42,.82);color:#fef3c7;border:1.5px solid #e2b866">🔭 Rộng</button>
        <button type="button" class="pw-act-btn is-farm" id="pwFarmBtn">🥕 Vườn &amp; Bếp <span class="pw-badge" id="pwReadyBadge" hidden>0</span></button>
        <button type="button" class="pw-act-btn is-heal" id="pwHealBtn">🏥 Trạm</button>
        <button type="button" class="pw-act-btn is-hunt" id="pwHuntBtn">🌿 Tìm thú</button>
        <button type="button" class="pw-act-btn is-pvp" id="pwPvpBtn">⚔️ Đấu PvP</button>
      </div>
    </div>

    <!-- LỚP TRẬN SOLO 2.5D MÀN HÌNH DỌC -->
    <div class="pwb-overlay" id="pwBattle" hidden></div>
    <!-- LỚP MODAL VƯỜN RAU / BẾP / TRẠM LINH THÚ -->
    <div class="pw-sheet-bd" id="pwSheet" hidden></div>
  </div>`;

  const root = hostEl.querySelector('#pwRoot');
  const canvas = root.querySelector('#pwCanvas');
  const zoneBanner = root.querySelector('#pwZoneBanner');
  const exclaimEl = root.querySelector('#pwExclaim');
  const battleEl = root.querySelector('#pwBattle');
  const sheetEl = root.querySelector('#pwSheet');
  const seedCntEl = root.querySelector('#pwSeedCnt');
  const readyBadgeEl = root.querySelector('#pwReadyBadge');

  // Khởi tạo Three.js tối ưu cho màn hình dọc mobile 60fps
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9be2ff);
  scene.fog = new THREE.Fog(0xbfeaff, 46, 96);

  const camera = new THREE.PerspectiveCamera(54, 9 / 16, 0.5, 130);
  camera.position.set(0, 21.5, 24);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x6ab04c, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7e0, 1.1);
  sun.position.set(16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
  scene.add(sun);

  const { obstacles, grassTufts, waterMeshes, plotVisuals, groundMat, pathMat, sgDecor } = buildPokopiaWorld(scene);
  const syncPlots3d = (now = Date.now()) => {
    for (let i = 0; i < plotVisuals.length; i++) {
      const pv = plotVisuals[i];
      const pl = farmMeta.plots[i];
      const st = plotStatus(pl, now);
      if (st.state === 'empty') {
        pv.plantGroup.visible = false;
        pv.isReady = false;
      } else {
        pv.plantGroup.visible = true;
        pv.isReady = st.state === 'ready';
        const wantTex = (st.state === 'ready' || st.pct >= 65)
          ? (pv.cropTex[pl.seedId] || pv.cropTex.carrot)
          : pv.cropTex.sprout;
        if (pv.mat.map !== wantTex) { pv.mat.map = wantTex; pv.mat.needsUpdate = true; }
        const sc = st.state === 'ready' ? 1.16 : (0.55 + (st.pct / 100) * 0.52);
        pv.sprites.forEach((s) => { s.scale.set(sc, sc, 1); s.position.y = sc * 0.46; });
      }
    }
    const rCnt = readyPlotsCount();
    if (readyBadgeEl) {
      readyBadgeEl.hidden = rCnt <= 0;
      readyBadgeEl.textContent = String(rCnt);
    }
  };
  syncPlots3d();
  const shadowTex = makeShadowTexture();

  // Nạp kiến trúc KayKit 3D thật, cây cối & 3 NPC từ Blender world.glb
  const clsMap = { warrior: 'knight', scholar: 'mage', speed: 'rogue', tank: 'barbarian' };
  const heroClass = clsMap[heroData?.profile] || 'knight';
  const kitWorld = await populateKayKitWorld(scene, obstacles, {
    heroClass,
    heroTier: Number(rankData?.tier) || 0,
    makeSign: makeSignSprite,
  });
  // Thay nhân vật chính bằng Chiến binh / Huấn luyện viên Chibi 3D Low-Poly (khớp tay chân + ba lô + mũ + áo choàng)
  if (kitWorld.hero3d?.obj) scene.remove(kitWorld.hero3d.obj);
  const hero3d = createChibiHero3D({
    tier: Number(rankData?.tier) || 0,
    gender: heroData?.gender || 'male',
    profile: heroData?.profile || 'warrior',
  });
  hero3d.obj.position.set(0, 0, 5.2);
  hero3d.play('Idle');
  scene.add(hero3d.obj);
  const npcs = kitWorld.npcs || [];
  const clouds = kitWorld.clouds || [];

  // Nhân vật dự phòng 2.5D (ẩn vì đã dùng Chibi Hero 3D)
  const heroActor = makeBillboardActor(heroImgUrl, 2.35, shadowTex, { pixelArt: false, fallbackColor: '#3b82f6' });
  heroActor.group.position.set(0, 0, 5.2);
  heroActor.group.visible = false;
  scene.add(heroActor.group);
  let heroYaw = 0;

  // Linh Thú đồng hành 3D thật (Shiba / Hỏa Hồ / Thủy Long / Trứng 3D) hoặc sprite 2.5D cho loài khác
  let petActor = null;
  let pet3d = createPetModel3D(activePet, activeInfo);
  if (pet3d) {
    pet3d.obj.position.set(-1.7, 0, 6.0);
    scene.add(pet3d.obj);
  }
  if (activeInfo?.img) {
    petActor = makeBillboardActor(activeInfo.img, 1.85, shadowTex, { pixelArt: true, fallbackColor: '#f59e0b' });
    petActor.group.position.set(-1.7, 0, 6.0);
    petActor.group.visible = !pet3d;
    scene.add(petActor.group);
  }

  // 3 Linh Thú 3D tiêu biểu dạo chơi sống động quanh quảng trường (Quang Khuyển, Hỏa Hồ, Thủy Long)
  const roamPets3d = [
    { model: createShibaPet3D(),       homeX: 3.6,  homeZ: 6.2, phase: 0.4, r: 1.5, name: '🐕 Quang Khuyển 3D' },
    { model: createFireFoxPet3D(),     homeX: -3.8, homeZ: 6.8, phase: 2.1, r: 1.6, name: '🦊 Hỏa Hồ 3D' },
    { model: createWaterDragonPet3D(), homeX: -6.8, homeZ: 4.8, phase: 4.0, r: 1.4, name: '🐉 Thủy Long 3D' },
  ];
  for (const rp of roamPets3d) {
    rp.model.obj.position.set(rp.homeX, 0, rp.homeZ);
    scene.add(rp.model.obj);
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
        <div class="pwb-stage is-${zone.id}" id="pwbStage">
          <div class="pwb-stage-fx" id="pwbStageFx"></div>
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

      // Hiệu ứng 5 nguyên tố toàn sân đấu + lao tới + rung đòn (Phase 27C)
      const atkElem = turn.skill?.elem || (turn.actor === 'player' ? player.elem : enemy.elem) || 'light';
      const atkEl = battleEl.querySelector(turn.actor === 'player' ? '#pwbPlayerSpr' : '#pwbEnemySpr');
      const hitTarget = battleEl.querySelector(turn.actor === 'player' ? '#pwbEnemySpr' : '#pwbPlayerSpr');
      const fxSlot = battleEl.querySelector(turn.actor === 'player' ? '#pwbEnemyFx' : '#pwbPlayerFx');
      const stageFx = battleEl.querySelector('#pwbStageFx');
      const elMap = { fire: '🔥', water: '💧', wood: '🌿', thunder: '⚡', light: '✨' };
      const fxIco = elMap[atkElem] || '💥';
      if (atkEl) atkEl.classList.add('is-lunge');
      if (stageFx) {
        stageFx.className = `pwb-stage-fx is-on el-${atkElem}`;
        stageFx.innerHTML = `<span class="pwb-el-burst">${fxIco} ${fxIco} ${fxIco}</span>`;
      }
      if (fxSlot) fxSlot.innerHTML = `<span class="pwb-boom el-${atkElem}">${fxIco} -${turn.dmg}</span>`;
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

  // ============================================================
  // MODAL VƯỜN RAU CỦ 3D & BÀN CHẾ BIẾN ĐỒ ĂN (PHASE 27B)
  // ============================================================
  const fmtLeft = (ms) => {
    const m = Math.ceil(ms / 60000);
    return m <= 1 ? '< 1 phút' : `${m} phút`;
  };
  const closeSheet = () => {
    sheetEl.hidden = true;
    sheetEl.innerHTML = '';
    inBattle = false;
  };

  async function openFarmSheet(tab = 'plots', selectedSeed = null) {
    if (inBattle && sheetEl.hidden) return;
    inBattle = true;
    resetJoy();
    const curPetSt = await getPetState();
    const bonus = farmBonusOfPets(curPetSt.slots);
    const seedList = Object.values(FARM_SEEDS);
    const activeSeed = selectedSeed || seedList.find((s) => (farmMeta.seeds[s.id] || 0) > 0)?.id || 'carrot';

    const bonusChips = [
      bonus.hasWater ? '💧 Thủy: -25% thời gian chín' : '',
      bonus.hasWood ? '🌿 Thảo: +35% thu hoạch x2' : '',
      bonus.hasLight ? '✨ Quang: +15% EXP thu hoạch' : '',
    ].filter(Boolean);

    sheetEl.hidden = false;
    sheetEl.innerHTML = `
    <div class="pw-sheet" role="dialog" aria-modal="true">
      <div class="pet-modal-head">
        <div>
          <div class="pet-modal-title">🥕 Vườn Rau Củ &amp; Bàn Chế Biến</div>
          <div class="muted small">${bonusChips.length ? bonusChips.join(' · ') : 'Trồng rau, học từ vựng tăng tốc chín & nấu đồ ăn cho Linh Thú!'}</div>
        </div>
        <button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button>
      </div>
      <div class="sg-tabs">
        <button type="button" class="${tab === 'plots' ? 'on' : ''}" data-ftab="plots">🌱 6 Luống Rau</button>
        <button type="button" class="${tab === 'cook' ? 'on' : ''}" data-ftab="cook">🍳 Bàn Chế Biến</button>
      </div>
      <div id="pwFarmBody"></div>
    </div>`;

    sheetEl.querySelector('#pwSheetX').onclick = closeSheet;
    sheetEl.onclick = (e) => { if (e.target === sheetEl) closeSheet(); };
    sheetEl.querySelectorAll('[data-ftab]').forEach((b) => {
      b.onclick = () => openFarmSheet(b.dataset.ftab, activeSeed);
    });
    const body = sheetEl.querySelector('#pwFarmBody');

    if (tab === 'plots') {
      body.innerHTML = `
        <div class="pw-seed-bar">
          ${seedList.map((s) => {
            const cnt = farmMeta.seeds[s.id] || 0;
            return `<button type="button" class="pw-seed-chip ${activeSeed === s.id ? 'on' : ''} ${cnt <= 0 ? 'zero' : ''}" data-pickseed="${s.id}">
              <span>${s.em}</span><b>${cnt}</b><small>${esc(s.name.replace(/^Hạt |^Bào tử /, ''))}</small>
            </button>`;
          }).join('')}
        </div>
        <div class="pw-plots-grid">
          ${farmMeta.plots.map((pl, idx) => {
            const st = plotStatus(pl);
            if (st.state === 'empty') {
              return `<div class="pw-plot is-empty">
                <div class="pw-plot-ico">🟫</div>
                <b>Ô #${idx + 1} trống</b>
                <button type="button" class="btn small primary" data-plant="${idx}">🌱 Trồng ${FARM_SEEDS[activeSeed].em}</button>
              </div>`;
            }
            if (st.state === 'ready') {
              return `<div class="pw-plot is-ready">
                <div class="pw-plot-ico">${st.seed.em}</div>
                <b>${esc(st.seed.name.replace(/^Hạt |^Bào tử /, ''))} chín!</b>
                <button type="button" class="btn small primary" data-harv="${idx}">✨ Thu hoạch</button>
              </div>`;
            }
            return `<div class="pw-plot is-grow">
              <div class="pw-plot-ico">${st.seed.em}</div>
              <b>${st.pct}% · còn ${fmtLeft(st.leftMs)}</b>
              <div class="pw-pbar"><i style="width:${st.pct}%"></i></div>
              <button type="button" class="btn small" data-water="${idx}">💧 Tưới (2 câu)</button>
            </div>`;
          }).join('')}
        </div>
        <div class="muted small" style="margin-top:8px;text-align:center">Hết hạt giống? Chui vào <b>Bụi Cỏ</b> thắng trận Solo để săn thêm hạt giống!</div>`;

      body.querySelectorAll('[data-pickseed]').forEach((b) => { b.onclick = () => openFarmSheet('plots', b.dataset.pickseed); });
      body.querySelectorAll('[data-plant]').forEach((b) => {
        b.onclick = async () => {
          const res = plantOnPlot(farmMeta, Number(b.dataset.plant), activeSeed, { slots: curPetSt.slots });
          if (!res.ok) return toast(res.reason, 2400);
          await saveFarmMeta();
          syncPlots3d();
          haptic?.(12);
          openFarmSheet('plots', activeSeed);
        };
      });
      body.querySelectorAll('[data-harv]').forEach((b) => {
        b.onclick = async () => {
          const res = harvestPlot(farmMeta, Number(b.dataset.harv), { slots: curPetSt.slots });
          if (!res.ok) return toast(res.reason, 2200);
          await awardActivePetExp(res.petExp);
          await saveFarmMeta();
          syncPlots3d();
          haptic?.(18);
          toast(`${FARM_SEEDS[res.seedId]?.em || '🥕'} Thu hoạch +${res.qty}${res.doubled ? ' (x2 Thảo hệ!)' : ''} · +${res.petExp} EXP Linh Thú!`, 3000);
          openFarmSheet('plots', activeSeed);
        };
      });
      body.querySelectorAll('[data-water]').forEach((b) => {
        b.onclick = () => runWaterVocabQuiz(Number(b.dataset.water), activeSeed);
      });
      return;
    }

    // Tab Bàn Chế Biến
    const cropSummary = seedList.map((s) => `${s.em} ${farmMeta.crops[s.id] || 0}`).join(' · ');
    body.innerHTML = `
      <div class="pw-crop-bar"><b>🧺 Nông sản đang có:</b> ${cropSummary}</div>
      <div class="pw-rec-list">
        ${COOK_RECIPES.map((rec) => {
          const ok = canCookRecipe(farmMeta, rec.id);
          const reqTxt = Object.entries(rec.need).map(([cid, q]) => `${FARM_SEEDS[cid]?.em || '🌱'} ${farmMeta.crops[cid] || 0}/${q}`).join(' + ');
          return `<div class="pw-rec ${ok ? 'can' : ''}">
            <div class="pw-rec-ico">${rec.em}</div>
            <div class="grow" style="min-width:0">
              <b>${esc(rec.name)}</b>
              <div class="muted small">Cần: ${reqTxt}</div>
            </div>
            <button type="button" class="btn small ${ok ? 'primary' : ''}" data-cook="${rec.id}" ${ok ? '' : 'disabled'}>🍳 Nấu</button>
          </div>`;
        }).join('')}
      </div>`;
    body.querySelectorAll('[data-cook]').forEach((b) => {
      b.onclick = async () => {
        const res = cookRecipe(farmMeta, b.dataset.cook);
        if (!res.ok) return toast(res.reason, 2200);
        await addPetItem(res.outItem, res.qty);
        await saveFarmMeta();
        haptic?.(20);
        toast(`🍳 Đã nấu ${res.recipe.em} ${res.recipe.name} — cất vào Túi Linh Thú!`, 3000);
        openFarmSheet('cook', activeSeed);
      };
    });
  }

  // Trả lời nhanh 2 câu từ vựng để tưới tăng tốc chín luống rau (đúng D3)
  async function runWaterVocabQuiz(plotIdx, activeSeed) {
    const cards = ctx.getCards ? await ctx.getCards() : [];
    const deck = buildPvpDeck({ cards, topic: 'vocab', count: 4, seed: Date.now() });
    let qi = 0; let okCnt = 0;
    const drawQ = () => {
      const q = deck[qi % deck.length];
      const body = sheetEl.querySelector('#pwFarmBody');
      if (!body) return;
      body.innerHTML = `
        <div class="pw-wquiz">
          <div class="row" style="justify-content:space-between;margin-bottom:8px">
            <span class="tag blue">💧 Tưới tăng tốc · Câu ${qi + 1}/2</span>
            <button type="button" class="btn small" id="pwWqBack">← Về vườn</button>
          </div>
          <div class="pwb-qtxt" style="margin-bottom:10px">${esc(q.q)}</div>
          <div class="pwb-opts">
            ${(q.opts || []).map((o, k) => `<button type="button" class="pwb-opt" data-wq="${k}">${esc(o)}</button>`).join('')}
          </div>
        </div>`;
      body.querySelector('#pwWqBack').onclick = () => openFarmSheet('plots', activeSeed);
      body.querySelectorAll('[data-wq]').forEach((b) => {
        b.onclick = async () => {
          const picked = Number(b.dataset.wq);
          const right = picked === q.ans;
          body.querySelectorAll('[data-wq]').forEach((x) => {
            x.disabled = true;
            if (Number(x.dataset.wq) === q.ans) x.classList.add('right');
            else if (Number(x.dataset.wq) === picked) x.classList.add('wrong');
          });
          if (right) { okCnt++; emitStudy('reviews', 1, 'game'); }
          await new Promise((r) => setTimeout(r, 550));
          qi++;
          if (qi < 2) return drawQ();
          if (okCnt >= 1) {
            const res = waterBoostPlot(farmMeta, plotIdx);
            await saveFarmMeta();
            syncPlots3d();
            toast(res.readyNow ? '💧 Rau đã chín tức thì — thu hoạch ngay!' : `💧 Tưới thành công (đúng ${okCnt}/2) · rút ngắn 60% thời gian chín!`, 2800);
          } else {
            toast('Chưa đúng câu nào — thử tưới lại nhé!', 2200);
          }
          openFarmSheet('plots', activeSeed);
        };
      });
    };
    drawQ();
  }

  // ============================================================
  // MODAL TRẠM LINH THÚ & 3 NHIỆM VỤ THẢO NGUYÊN (PHASE 27C)
  // ============================================================
  async function openHealStation() {
    if (inBattle && sheetEl.hidden) return;
    inBattle = true;
    resetJoy();
    const today = dstr();
    const canHeal = farmMeta.healDay !== today;
    sheetEl.hidden = false;
    sheetEl.innerHTML = `
    <div class="pw-sheet" role="dialog" aria-modal="true">
      <div class="pet-modal-head">
        <div>
          <div class="pet-modal-title">🏥 Trạm Linh Thú &amp; Nhiệm Vụ Thảo Nguyên</div>
          <div class="muted small">Chăm sóc miễn phí mỗi ngày &amp; nhận hạt giống hiếm</div>
        </div>
        <button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button>
      </div>
      <div class="pw-heal-box">
        <div>
          <b>💖 Thăm khám &amp; Hồi phục hằng ngày</b>
          <div class="muted small">Tăng +15 Vui vẻ &amp; +15 Thiện cảm cho Linh Thú đang đồng hành (miễn phí 1 lần/ngày).</div>
        </div>
        <button type="button" class="btn small ${canHeal ? 'primary' : ''}" id="pwDoHeal" ${canHeal ? '' : 'disabled'}>${canHeal ? '✨ Hồi phục' : '✓ Đã khám'}</button>
      </div>
      <div class="section" style="margin:12px 0 6px">🌿 Nhiệm vụ Thảo Nguyên hôm nay</div>
      <div class="pw-rec-list">
        ${MEADOW_QUESTS.map((mq) => {
          const val = Math.min(mq.need, farmMeta[mq.key] || 0);
          const claimed = (farmMeta.claimedQuests || []).includes(mq.id);
          const ready = val >= mq.need && !claimed;
          const seed = FARM_SEEDS[mq.rewardSeed];
          return `<div class="pw-rec ${ready ? 'can' : ''}">
            <div class="pw-rec-ico">${mq.em}</div>
            <div class="grow" style="min-width:0">
              <b>${esc(mq.title)} (${val}/${mq.need})</b>
              <div class="muted small">Thưởng: ${seed?.em || '🌱'} +${mq.rewardQty} ${esc(seed?.name || '')} · +${mq.petExp} Pet EXP</div>
            </div>
            <button type="button" class="btn small ${ready ? 'primary' : ''}" data-mq="${mq.id}" ${ready ? '' : 'disabled'}>${claimed ? '✓ Xong' : ready ? '🎁 Nhận' : `${val}/${mq.need}`}</button>
          </div>`;
        }).join('')}
      </div>
    </div>`;
    sheetEl.querySelector('#pwSheetX').onclick = closeSheet;
    sheetEl.onclick = (e) => { if (e.target === sheetEl) closeSheet(); };
    const hb = sheetEl.querySelector('#pwDoHeal');
    if (hb && canHeal) {
      hb.onclick = async () => {
        const st = await getPetState();
        const p = st.slots[st.activeIdx];
        if (p && !p.dead) {
          p.mood = Math.min(100, (p.mood || 50) + 15);
          p.affection = Math.min(100, (p.affection || 50) + 15);
          await setMeta('spiritPets', st);
        }
        farmMeta.healDay = today;
        await saveFarmMeta();
        haptic?.(16);
        toast('💖 Linh Thú đã được thăm khám: +15 Vui vẻ & +15 Thiện cảm!', 2800);
        openHealStation();
      };
    }
    sheetEl.querySelectorAll('[data-mq]').forEach((b) => {
      b.onclick = async () => {
        const mq = MEADOW_QUESTS.find((x) => x.id === b.dataset.mq);
        if (!mq || (farmMeta.claimedQuests || []).includes(mq.id)) return;
        farmMeta.claimedQuests = [...(farmMeta.claimedQuests || []), mq.id];
        farmMeta.seeds[mq.rewardSeed] = (farmMeta.seeds[mq.rewardSeed] || 0) + mq.rewardQty;
        await awardActivePetExp(mq.petExp);
        await saveFarmMeta();
        haptic?.(20);
        toast(`🎁 Đã nhận +${mq.rewardQty} ${FARM_SEEDS[mq.rewardSeed]?.name || 'hạt giống'} & +${mq.petExp} Pet EXP!`, 3000);
        openHealStation();
      };
    });
  }

  // Nút HUD
  root.querySelector('#pwBack').onclick = () => {
    stopPetWorld();
    ctx.goBack?.();
  };
  // Chuyển nhanh chế độ ánh sáng: ☀️ Ban ngày tươi sáng ↔ ✨ Starglade huyền ảo phát sáng
  let worldMode = 'day';
  const applyWorldTheme = (mode) => {
    worldMode = mode;
    const isSg = mode === 'starglade';
    scene.background.setHex(isSg ? 0x0b1924 : 0x9be2ff);
    scene.fog.color.setHex(isSg ? 0x0d212e : 0xbfeaff);
    hemi.color.setHex(isSg ? 0x67e8f9 : 0xffffff);
    hemi.groundColor.setHex(isSg ? 0x0f292e : 0x5ca84f);
    hemi.intensity = isSg ? 0.78 : 1.05;
    sun.color.setHex(isSg ? 0xa5f3fc : 0xfff7e0);
    sun.intensity = isSg ? 0.85 : 1.1;
    groundMat.map = makeOrganicGrassTex(mode);
    groundMat.needsUpdate = true;
    pathMat.map = makeStonePathTex(mode);
    pathMat.needsUpdate = true;
    sgDecor?.setMode(mode);
  };
  const themeBtn = root.querySelector('#pwThemeBtn');
  if (themeBtn) {
    themeBtn.onclick = () => {
      const next = worldMode === 'day' ? 'starglade' : 'day';
      applyWorldTheme(next);
      themeBtn.textContent = next === 'starglade' ? '☀️ Ban ngày' : '✨ Starglade';
      haptic?.(12);
    };
  }

  // Chế độ góc nhìn Camera (Rộng / Toàn cảnh / Cận cảnh) tối ưu cho màn hình dọc 9:16
  const CAM_PRESETS = [
    { label: '🔭 Rộng',      y: 21.5, dz: 18.8, lookZ: 2.2 },
    { label: '🔭 Toàn cảnh', y: 27.5, dz: 23.5, lookZ: 2.0 },
    { label: '🔭 Cận cảnh',  y: 13.8, dz: 11.4, lookZ: 1.6 },
  ];
  let camIdx = 0;
  const camBtn = root.querySelector('#pwCamBtn');
  if (camBtn) {
    camBtn.onclick = () => {
      camIdx = (camIdx + 1) % CAM_PRESETS.length;
      camBtn.textContent = CAM_PRESETS[camIdx].label;
      haptic?.(10);
    };
  }
  root.querySelector('#pwFarmBtn').onclick = () => openFarmSheet('plots');
  root.querySelector('#pwSeedPill').onclick = () => openFarmSheet('plots');
  root.querySelector('#pwHealBtn').onclick = () => openHealStation();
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
    const gx = GRASS_ZONES[0].x + 2;
    const gz = GRASS_ZONES[0].z + 1.5;
    heroActor.group.position.set(gx, 0, gz);
    if (hero3d) hero3d.obj.position.set(gx, 0, gz);
    if (pet3d) pet3d.obj.position.set(gx - 1.5, 0, gz + 0.9);
    if (petActor) petActor.group.position.set(gx - 1.5, 0, gz + 0.9);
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

        // Cập nhật vị trí, xoay hướng & hoạt ảnh tay chân chạy mượt cho Chiến binh Low-Poly 3D
        if (hero3d) {
          hero3d.obj.position.set(tx, 0, tz);
          const targetYaw = Math.atan2(nx, nz);
          let diff = targetYaw - heroYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          heroYaw += diff * Math.min(1, dt * 14);
          hero3d.obj.rotation.y = heroYaw;
          const spd = moved / Math.max(0.001, dt);
          if (spd > 3.2) hero3d.play('Running_A', { speed: Math.min(1.5, spd / 5.2) });
          else hero3d.play('Walking_A', { speed: 1.0 });
        }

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
            ? `🥕 Vườn Rau Củ · Bấm “🥕 Vườn & Bếp” để trồng, tưới & nấu đồ ăn!`
            : nearPvp
              ? '⚔️ Cổng Đấu Trường PvP · Bấm nút “⚔️ Đấu PvP” để thách đấu!'
              : '🏡 Quảng trường Thảo Nguyên · Đi vào bụi cỏ để gặp Linh Thú!';
        }
      } else {
        heroActor.sprite.position.y += (heroActor.size * 0.48 - heroActor.sprite.position.y) * Math.min(1, dt * 10);
        if (hero3d) hero3d.play('Idle');
      }

      // Cập nhật xương hoạt ảnh cho Hero 3D & 3 NPC làng (vẫy chào khi lại gần)
      if (hero3d) hero3d.update(dt);
      const hx = heroActor.group.position.x;
      const hz = heroActor.group.position.z;
      for (const n of npcs) {
        n.act.update(dt);
        const nd = Math.hypot(hx - n.x, hz - n.z);
        if (nd < 3.4 && !n._greeted) {
          n._greeted = true;
          n.act.play('Cheer', { once: true, then: () => n.act.play('Idle') });
        } else if (nd > 5.0) {
          n._greeted = false;
        }
      }

      // Linh Thú đồng hành chạy lon ton theo sau nhân vật (3D thật hoặc sprite 2.5D)
      if (petActor || pet3d) {
        const curPos = pet3d ? pet3d.obj.position : petActor.group.position;
        const dx = heroActor.group.position.x - curPos.x;
        const dz = heroActor.group.position.z - curPos.z;
        const dist = Math.hypot(dx, dz);
        let petMoving = false;
        if (dist > 1.85) {
          petMoving = true;
          const step = Math.min(dist - 1.65, SPEED * 0.96 * dt);
          curPos.x += (dx / dist) * step;
          curPos.z += (dz / dist) * step;
          if (pet3d) pet3d.obj.rotation.y = Math.atan2(dx, dz);
          if (petActor) {
            petActor.group.position.set(curPos.x, 0, curPos.z);
            petActor.setFlip(dx);
            petActor.sprite.position.y = petActor.size * 0.48 + Math.abs(Math.sin(now * 0.013)) * 0.26;
          }
        } else if (petActor) {
          petActor.sprite.position.y = petActor.size * 0.48 + Math.sin(now * 0.004) * 0.07;
        }
        if (pet3d) pet3d.update(dt, petMoving);
      }

      // 3 Linh Thú 3D tiêu biểu dạo chơi quanh quảng trường
      for (const rp of roamPets3d) {
        const t = now * 0.00075 + rp.phase;
        const nx = rp.homeX + Math.cos(t) * rp.r;
        const nz = rp.homeZ + Math.sin(t * 1.25) * (rp.r * 0.8);
        const vx = nx - rp.model.obj.position.x;
        const vz = nz - rp.model.obj.position.z;
        rp.model.obj.position.set(nx, 0, nz);
        if (Math.hypot(vx, vz) > 0.001) rp.model.obj.rotation.y = Math.atan2(vx, vz);
        rp.model.update(dt, true);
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

    // Cỏ 2.5D rung rinh trong gió + rạp nhẹ theo bước chân nhân vật + mây 3D trôi + rau chín nhún nhảy
    const wt = now * 0.003;
    for (const cl of clouds) {
      cl.mesh.position.x += cl.spd * dt;
      if (cl.mesh.position.x > 26) cl.mesh.position.x = -26;
    }
    const phx = heroActor.group.position.x;
    const phz = heroActor.group.position.z;
    for (const g of grassTufts) {
      const dist = Math.hypot(phx - g.baseX, phz - g.baseZ);
      const bend = dist < 1.6 ? (1 - dist / 1.6) * 0.55 : 0;
      g.mesh.rotation.z = Math.sin(wt + g.phase) * 0.1 + bend * (phx < g.baseX ? -1 : 1);
      g.mesh.rotation.x = bend * (phz < g.baseZ ? 1 : -1) * 0.6;
    }
    for (const pv of plotVisuals) {
      if (pv.isReady) pv.plantGroup.position.y = 0.26 + Math.abs(Math.sin(wt * 1.4)) * 0.1;
      else pv.plantGroup.position.y = 0.26;
    }
    for (const w of waterMeshes) {
      w.position.y = 0.03 + Math.sin(wt * 0.8) * 0.025;
    }
    if (sgDecor?.fireflies) {
      for (const f of sgDecor.fireflies) {
        f.sp.position.y = f.by + Math.sin(wt * 1.1 + f.phase) * 0.42;
        f.sp.position.x = f.bx + Math.cos(wt * 0.6 + f.phase) * 0.55;
      }
    }

    // Camera góc 3/4 rộng rãi chuẩn màn dọc 9:16 (chuyển đổi mượt giữa Rộng / Toàn cảnh / Cận cảnh)
    const cp = CAM_PRESETS[camIdx];
    const camTx = heroActor.group.position.x;
    const camTz = heroActor.group.position.z + cp.dz;
    camera.position.x += (camTx - camera.position.x) * Math.min(1, dt * 6);
    camera.position.z += (camTz - camera.position.z) * Math.min(1, dt * 6);
    camera.position.y += (cp.y - camera.position.y) * Math.min(1, dt * 6);
    camera.lookAt(camera.position.x, 0.5, heroActor.group.position.z - cp.lookZ);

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
