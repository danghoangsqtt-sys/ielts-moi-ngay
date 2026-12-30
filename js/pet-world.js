// Thảo Nguyên Linh Thú HD-2.5D Màn Hình Dọc (Phase 27A · v1.78.0)
// Thảo Nguyên 3D: làng phẳng giữa bậc thang vách đất, nhân vật & Linh Thú 3D chạy theo sau (v1.87.0)
// + 3 khu Bụi Cỏ Hoang Dã (Tall Grass) + Chiến đấu Solo 2.5D qua câu hỏi IELTS (tối ưu 1 tay màn dọc).
import * as THREE from '../vendor/three/three.module.min.js';
import { getMeta, setMeta, updateMeta, updateMetaGroup } from './db.js';
import { esc, dstr, toast as defaultToast, haptic } from './utils.js';
import { PET_ELEMENTS, PET_ITEMS } from './pet-data.js';
import { getPetState, petDisplayInfo, awardActivePetExp, activeCompanion, petRewardText, addPetItem, applyBattleLoot, lootText } from './pet-engine.js';
import { buildPvpDeck, makeFighter, PVP_TIMERS, PVP_TYPE_LABEL } from './pet-pvp-core.js';
import { emitStudy } from './study-src.js';
import { deckExtras, markDeck } from './game-quiz.js';
import { WILD_SPECIES } from './pet-wild-species.js';
import { houseAt, buildRoom } from './pet-world-interior.js';
import { startQuality, FpsGuard, DPR_OF } from './sg/quality.js';
import { makeSpirit } from './sg/spirits.js';
import { makeSpecies3D } from './pet-3d-species.js';
import { gameLoader } from './game-loader.js';
import { stopSpeech } from './speech.js';
import { makePilot, PILOTS, pilotById, pilotOpen } from './sg/pilots.js';
import { TIERS } from './balance.js';
import { skillIconStyle } from './w3d/pilot-skills.js';
import { getRpg, saveRpg } from './rpg-store.js';
import { createArena, ARENA_LAYOUT } from './pet-world-arena.js';
import { walkHeight, canWalk, NORTH, northHL } from './pet-world-terrain.js';
import { makeWeather } from './sg/weather.js';
import {
  GRASS_ZONES, FARM_SEEDS, detectGrassZone,
  rollWildEncounter, resolveWildTurn, rollWildReward, buildWildDeck, skillHint, wildStatus,
} from './pet-world-core.js';
import {
  COOK_RECIPES, MEADOW_QUESTS, normalizeFarm, farmBonusOfPets,
  plotStatus, waterBoostPlot, harvestPlot, canCookRecipe, cookRecipe,
  FARM_MAX_PLOTS, waterRow, deliverCrops, cutHay, lureCalf, settleCalf, HAY_CAP, CROP_STAGES, cropInfo, nextPlotStep, tillPlot, sowPlot,
  PIG_KINDS, RANCH_CAP, MAX_PIG_CATCH_PER_DAY, PIG_FEEDS_TO_ADULT,
  canCatchPig, catchPig, pigIsAdult, feedPig, digTruffle, ranchTodo,
  FIELD_SEED_IDS, TREE_SEED_IDS, PRODUCE_ORDER, ANIMALS, ANIMAL_IDS, ORCHARD_SLOTS, TREE_STAGES,
  rollPests, catchBugs, ranchDaily, treeStatus, nextTreeStep, plantTree, waterTree, pickFruit,
  animalIsAdult, feedAnimal, collectProduct, treatAnimal, butcherAnimal, buyAnimal, animalTodo,
} from './pet-farm-core.js';
import {
  makeCropTextures, createBladeField, populateKayKitWorld,
  createTerraces, createPathOverlay, populateStargladeDecor,
  createMeadowGround, makeSoftPatchTex, PVP_GATE,
  FARM_FIELD, COOK_SPOT, RANCH_PEN, PIG_FIELD, WORLD_BOUNDS, farmPlotPos,
  ORCHARD_SPOTS, COOP, PASTURE, NORTH_FIELD, CALF_FIELD, HAY_FIELD, buildDairy,
} from './pet-world-art.js';
import {
  createChibiHero3D, createPetModel3D,
  createShibaPet3D, createFireFoxPet3D, createWaterDragonPet3D, createPig3D,
  createChicken3D, createCow3D, createFruitTree3D,
} from './pet-world-3d-models.js';

// Icon nét đơn sắc cho thanh di chuyển (tự vẽ, stroke = currentColor)
const DOCK_ICONS = {
  farm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-9"/><path d="M12 12c0-4 3-6.5 7.5-6.5 0 4.2-3 6.5-7.5 6.5z"/><path d="M12 14.5c0-3.2-2.4-5.3-6.2-5.3 0 3.4 2.4 5.3 6.2 5.3z"/><path d="M6 21h12"/></svg>',
  ranch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 8.2 6 4.6l3.6 1.8"/><path d="M16.5 8.2 18 4.6l-3.6 1.8"/><circle cx="12" cy="13" r="7"/><ellipse cx="12" cy="15.2" rx="2.9" ry="2"/><path d="M11 15.2h.01M13 15.2h.01"/><path d="M9 11h.01M15 11h.01"/></svg>',
  heal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M12 11.5v5M9.5 14h5"/></svg>',
  hunt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c0-8.5 6-14.5 15-14.5 0 9-6 15-14.5 15"/><path d="M5 20l8-8"/></svg>',
  pvp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l10.5 10.5"/><path d="M20 4 9.5 14.5"/><path d="M6.5 13.5l4 4M17.5 13.5l-4 4"/><path d="M4.5 19.5l3-3M19.5 19.5l-3-3"/></svg>',
};

// Kết cấu đất luống có rãnh cày
function makeFurrowTex() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#8a5a35';
  g.fillRect(0, 0, 64, 64);
  for (let y = 4; y < 64; y += 16) {
    g.fillStyle = '#6b4226';
    g.fillRect(0, y, 64, 5);
    g.fillStyle = '#a06c42';
    g.fillRect(0, y + 6, 64, 3);
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 2 ? 'rgba(60,35,18,.35)' : 'rgba(190,140,95,.35)';
    g.fillRect((i * 37) % 64, (i * 23) % 64, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Thảm đất chưa cuốc có cụm cỏ và hoa dại. Chia sẻ một texture cho cả hai ruộng.
function makeFallowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const wash = g.createRadialGradient(64, 55, 5, 64, 64, 84);
  wash.addColorStop(0, '#9ac955');
  wash.addColorStop(1, '#5b913e');
  g.fillStyle = wash;
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 76; i++) {
    const x = (i * 73) % 126, y = (i * i * 11 + 33 * i) % 125;
    g.fillStyle = i % 3 ? '#547c36' : '#c5d761';
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x - 4, y - 7); g.lineTo(x + 1, y - 3);
    g.lineTo(x + 5, y - 8); g.lineTo(x + 3, y); g.fill();
    if (i % 12 === 2) { g.fillStyle = '#fff2b8'; g.fillRect(x, y - 8, 5, 5); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSeedDotsTex() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#f3e1b6';
    g.beginPath();
    g.arc(10 + (i % 3) * 22, 10 + Math.floor(i / 3) * 22, 3.2, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

// Biển tên 2D gắn trong không gian 3D (v1.81.0): cỡ CỐ ĐỊNH trên màn hình (cao LABEL_PX px, chữ ~14px),
// không thu nhỏ theo khoảng cách; luôn nổi trên cảnh. Ẩn/hiện theo khoảng cách & chống đè ở updateLabels().
const LABEL_PX = 27;
const LABEL_CANVAS_H = 76;
function makeSignSprite(text, bg = '#fff7ed', border = '#f59e0b', fg = '#7c2d12') {
  const font = 'bold 40px system-ui, -apple-system, "Segoe UI", sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const lines = text.split('\n');
  const w = Math.ceil(Math.max(...lines.map(line => probe.measureText(line).width))) + 52;
  const height = LABEL_CANVAS_H + (lines.length - 1) * 48;
  const c = document.createElement('canvas');
  c.width = w; c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.strokeStyle = border;
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(4, 4, w - 8, height - 8, (LABEL_CANVAS_H - 8) / 2);
  g.fill(); g.stroke();
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((line, i) => g.fillText(line, w / 2, LABEL_CANVAS_H / 2 + 2 + 48 * i));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false,
  }));
  sp.renderOrder = 20;
  sp.userData.label = { aspect: w / height, px: LABEL_PX * height / LABEL_CANVAS_H, alpha: 0 };
  sp.material.opacity = 0;
  return sp;
}
// Đổi kích thước biển tên khi đổi cỡ khung hình: với sizeAttenuation=false, scale.y = px * 2·tan(fov/2) / H
function sizeLabel(sp, camera, viewH) {
  const k = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(1, viewH);
  const h = sp.userData.label.px * k;
  sp.scale.set(h * sp.userData.label.aspect, h, 1);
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

// Dựng thế giới Thảo Nguyên 3D: làng phẳng giữa các bậc thang vách đất
function buildMeadowWorld(scene, makeSign = makeSignSprite) {
  const obstacles = []; // { x, z, r }
  const grassTufts = []; // v1.83.0: các khối cỏ gộp { mesh, uniforms }
  const waterMeshes = [];
  const padMats = []; // v1.87.0: mảng đất mép mềm tối lại ban đêm

  // 1. Đồng cỏ trải tới chân trời (v1.81.0): làng phẳng, ngoài làng đồi thoải, sương che phần xa
  const meadow = createMeadowGround('day');
  scene.add(meadow.mesh);
  const groundMat = meadow.mat;

  // 1b. v1.87.0: bậc thang vách đất bao quanh làng (thay đồi thoải) + cầu thang gỗ ở 3 lối ra
  const terraces = createTerraces('day');
  scene.add(terraces.group);

  // 2. v1.87.0: đường đất mép mềm vẽ lên 1 tấm nền (trước: 8 khối hộp lát đá chồng nhau ở ngã tư → nhấp nháy)
  const PATHS = [
    { x: 0, z: 2, w: 4.4, d: 22 },          // trục Bắc-Nam trung tâm
    { x: 0, z: -3.2, w: 22, d: 2.6 },       // trục ngang trước Trạm nối về 2 bãi cỏ (không cắt ngang bụi cỏ)
    { x: 0, z: 4.8, w: 17, d: 2.8 },        // trục ngang nối Hồ Nước ↔ đường Đông
    { x: 0, z: -11.5, w: 3.4, d: 5.5 },     // lối lên Đỉnh Bão Tố
    { x: 16.8, z: 4.8, w: 16.8, d: 2.8 },   // Đông → Nông Trại Nắng
    { x: -20.5, z: -3.2, w: 19, d: 2.6 },   // Tây → Trang Trại Heo
    { x: RANCH_PEN.x, z: -0.5, w: 2.6, d: 3.2 }, // nhánh xuống cổng chuồng heo
    { x: PIG_FIELD.x, z: -6.9, w: 2.4, d: 4.6 }, // nhánh lên Đồi Heo Rừng
  ];
  const paths = createPathOverlay(PATHS, 'day');
  scene.add(paths.mesh);

  // 3. Vòng đá cổ ngữ quảng trường + tinh thể lục giác phát sáng + đom đóm Starglade
  const sgDecor = populateStargladeDecor(scene, obstacles);

  // 4. Bảng chỉ dẫn Trạm Linh Thú (mô hình nhà KayKit tavern nạp ở populateKayKitWorld)
  const centerSign = makeSign('🏥 Trạm Linh Thú', '#fff1f2', '#fb7185', '#9f1239');
  centerSign.position.set(0, 5.6, -2.4);
  scene.add(centerSign);

  // 6. Hồ Nước Xanh bên trái (Tây quảng trường)
  // v1.82.0: hồ mép cong tự nhiên có bờ cát (thay tấm hộp vuông màu xanh)
  const blobShape = (r, wob, seed) => {
    const sh = new THREE.Shape();
    const N = 28;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rr = r * (1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.cos(a * 5 + seed * 2));
      const px = Math.cos(a) * rr * 1.22;
      const py = Math.sin(a) * rr;
      if (i === 0) sh.moveTo(px, py); else sh.lineTo(px, py);
    }
    return new THREE.ShapeGeometry(sh);
  };
  const shore = new THREE.Mesh(blobShape(3.45, 0.06, 1.3), new THREE.MeshLambertMaterial({ color: 0xd8c79a }));
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(-10.5, 0.03, 5.2);
  shore.receiveShadow = true;
  scene.add(shore);
  const pond = new THREE.Mesh(blobShape(3.0, 0.06, 1.3), new THREE.MeshLambertMaterial({ color: 0x4aa3c7, transparent: true, opacity: 0.92 }));
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-10.5, 0.052, 5.2);
  scene.add(pond);
  waterMeshes.push(pond);
  // Hoa súng & cầu gỗ 3D thật nạp từ Blender world.glb ở populateKayKitWorld
  obstacles.push({ x: -10.5, z: 5.2, r: 2.6 });

  // 7. NÔNG TRẠI NẮNG (Đông): 12 luống — cỏ → đất cày → hạt → mầm → cây non → ra hoa → chín
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const grassBedMat = new THREE.MeshLambertMaterial({ map: makeFallowTex() });
  const furrowTex = makeFurrowTex();
  const seedTex = makeSeedDotsTex();
  const cropTex = makeCropTextures();
  // v1.85.0: cây mới chưa có tranh vẽ riêng → vẽ biểu tượng cây lên canvas làm texture
  for (const id of FIELD_SEED_IDS) {
    if (cropTex[id]) continue;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g2 = c.getContext('2d');
    g2.fillStyle = '#3f8f45';
    g2.beginPath(); g2.ellipse(64, 108, 34, 10, 0, 0, Math.PI * 2); g2.fill();
    g2.font = '84px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(FARM_SEEDS[id].em, 64, 62);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    cropTex[id] = t;
  }
  const bugBodyMat = new THREE.MeshLambertMaterial({ color: 0xa3e635, emissive: 0x365314 });
  const bugHeadMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const bugGeo = new THREE.SphereGeometry(0.16, 7, 5);
  const bugHeadGeo = new THREE.SphereGeometry(0.09, 6, 4);
  const plotVisuals = [];
  for (let i = 0; i < FARM_MAX_PLOTS; i++) {
    const { x, z } = farmPlotPos(i);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 1.98), rimMat);
    rim.position.y = 0.07;
    rim.receiveShadow = true;
    g.add(rim);
    const grass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.78), grassBedMat);
    grass.position.y = 0.08;
    grass.rotation.y = i * Math.PI / 2;
    g.add(grass);
    const soilMat = new THREE.MeshLambertMaterial({ map: furrowTex });
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 1.78), soilMat);
    soil.position.y = 0.11;
    soil.receiveShadow = true;
    g.add(soil);
    const seeds = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: seedTex, transparent: true, depthWrite: false }));
    seeds.rotation.x = -Math.PI / 2;
    seeds.position.y = 0.23;
    g.add(seeds);
    const plantGroup = new THREE.Group();
    plantGroup.position.y = 0.22;
    const mat = new THREE.SpriteMaterial({ map: cropTex.sprout, transparent: true, alphaTest: 0.1 });
    const sprites = [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.4], [0.42, 0.4]].map(([sx, sz]) => {
      const sp = new THREE.Sprite(mat);
      sp.position.set(sx, 0.4, sz);
      plantGroup.add(sp);
      return sp;
    });
    g.add(plantGroup);
    // 🐛 Sâu bò trên lá (hiện khi luống bị sâu)
    const bugGroup = new THREE.Group();
    const bugs = [[-0.35, 0.2], [0.3, -0.25], [0.05, 0.4]].map(([bx, bz]) => {
      const b = new THREE.Group();
      const bb = new THREE.Mesh(bugGeo, bugBodyMat); bb.scale.set(1, 0.6, 1.5);
      const bh = new THREE.Mesh(bugHeadGeo, bugHeadMat); bh.position.z = 0.24;
      b.add(bb, bh);
      b.position.set(bx, 0.62, bz);
      b.userData.base = [bx, bz];
      bugGroup.add(b);
      return b;
    });
    bugGroup.visible = false;
    g.add(bugGroup);
    scene.add(g);
    plotVisuals.push({ x, z, group: g, grass, soil, soilMat, seeds, plantGroup, mat, sprites, cropTex, isReady: false, bugGroup, bugs });
  }
  const farmSign = makeSign('🌾 Nông Trại Nắng', '#ffffff', '#1f7a4d', '#14532d');
  farmSign.position.set(FARM_FIELD.x, 2.4, FARM_FIELD.z - 4.4);
  scene.add(farmSign);
  const cookSign = makeSign('🍳 Bàn Chế Biến', '#ffffff', '#1f7a4d', '#14532d');
  cookSign.position.set(COOK_SPOT.x, 3.2, COOK_SPOT.z);
  scene.add(cookSign);

  // 7b. TRANG TRẠI HEO (Tây) + ĐỒI HEO RỪNG: nền đất chuồng & bãi cỏ khô nơi heo rừng chạy
  const penGround = new THREE.Mesh(
    new THREE.PlaneGeometry(RANCH_PEN.hw * 2.3, RANCH_PEN.hd * 2.4),
    new THREE.MeshLambertMaterial({ map: makeSoftPatchTex('#a98157'), transparent: true, depthWrite: false }),
  );
  padMats.push(penGround.material);
  penGround.rotation.x = -Math.PI / 2;
  penGround.position.set(RANCH_PEN.x, 0.03, RANCH_PEN.z);
  scene.add(penGround);
  const fieldGround = new THREE.Mesh(
    new THREE.CircleGeometry(PIG_FIELD.r * 1.25, 40),
    new THREE.MeshLambertMaterial({ map: makeSoftPatchTex('#9bb35a'), transparent: true, depthWrite: false }),
  );
  padMats.push(fieldGround.material);
  fieldGround.rotation.x = -Math.PI / 2;
  fieldGround.position.set(PIG_FIELD.x, 0.03, PIG_FIELD.z);
  scene.add(fieldGround);
  const ranchSign = makeSign('🐷 Trang Trại Heo', '#ffffff', '#1f7a4d', '#14532d');
  ranchSign.position.set(RANCH_PEN.x, 2.4, RANCH_PEN.z + RANCH_PEN.hd + 0.6);
  scene.add(ranchSign);
  const fieldSign = makeSign('🐗 Đồi Heo Rừng', '#ffffff', '#1f7a4d', '#14532d');
  fieldSign.position.set(PIG_FIELD.x, 2.2, PIG_FIELD.z - PIG_FIELD.r + 1);
  scene.add(fieldSign);

  // 8. Bảng Cổng Đấu Trường PvP (cổng đá KayKit wallGate + flag nạp ở populateKayKitWorld)
  const pvpSign = makeSign('⚔️ Cổng Đấu PvP', '#eff6ff', '#3b82f6', '#1e3a8a');
  pvpSign.position.set(PVP_GATE.x, 4.6, PVP_GATE.z);
  scene.add(pvpSign);

  // 9. 3 Khu Bãi Cỏ Cao 2.5D Nhiều Lớp (Crossed-plane 2.5D Tall Grass) rung gió & rạp theo bước chân
  for (const zDef of GRASS_ZONES) {
    // Mảng đất mép mềm (không còn tấm vuông màu đặc) + bụi cỏ mọc lộn xộn tự nhiên, không xếp hàng như ruộng
    const padHex = { meadow: '#3f8a37', forest: '#2f6436', storm: '#8f7d3c' }[zDef.id] || '#3f8a37';
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(zDef.hw * 2.5, zDef.hd * 2.5),
      new THREE.MeshLambertMaterial({ map: makeSoftPatchTex(padHex), transparent: true, depthWrite: false }),
    );
    padMats.push(pad.material);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zDef.x, 0.03, zDef.z);
    scene.add(pad);

    let seed = zDef.id.length * 977 + 13;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const tufts = [];
    for (let i = 0; i < 260 && tufts.length < 72; i++) {
      const ux = rnd() * 2 - 1;
      const uz = rnd() * 2 - 1;
      if (ux * ux + uz * uz > 1) continue; // hình bầu dục, mép không thẳng
      tufts.push({ x: zDef.x + ux * (zDef.hw - 0.2), z: zDef.z + uz * (zDef.hd - 0.2), s: 0.85 + rnd() * 0.4, ry: rnd() * Math.PI * 2 });
    }
    // v1.87.0: bụi cỏ lá thật, cả bãi 1 InstancedMesh; gió lay & rạp cỏ trong shader như trước
    const field = createBladeField(zDef.id, tufts);
    scene.add(field.mesh);
    grassTufts.push(field);
    const danger = zDef.id === 'storm' ? '⚠' : zDef.em;
    const zSign = makeSign(`${danger} ${zDef.name}\n${zDef.band} · Lv.${zDef.lvMin}–${zDef.lvMax}`, '#122b30', zDef.color, '#ffffff');
    zSign.position.set(zDef.x, 1.5, zDef.z - zDef.hd * 0.55);
    scene.add(zSign);
  }

  return { obstacles, grassTufts, waterMeshes, plotVisuals, groundMat, paths, terraces, padMats, sgDecor, meadow };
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
  let activePet = activeCompanion(petSt);
  let activeInfo = activePet ? petDisplayInfo(activePet) : null;
  const companionCaption = () => activeInfo
    ? `Lv.${activePet.lv} · ${activePet.exp}/${activeInfo.need} EXP · ${activeInfo.name}`
    : `Bậc ${Number(rankData?.tier) || 0} · Chưa có thú`;
  const farmMeta = normalizeFarm(await getMeta('petFarm', null), dstr());
  // v1.85.0: mỗi ngày mới — khám sức khỏe đàn vật nuôi & sâu bọ có thể xuất hiện trên luống đang lớn
  const dailyNews = { sick: ranchDaily(farmMeta, dstr()).sickNew, pests: rollPests(farmMeta, Date.now()) };
  await setMeta('petFarm', farmMeta);
  const totalSeeds = () => Object.values(farmMeta.seeds || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  // Việc ở nông trại: luống chín / có sâu / khô cần tưới + cây ăn trái chờ tưới hoặc hái
  const readyPlotsCount = () => {
    const now = Date.now(); const today = dstr();
    const plots = farmMeta.plots.filter((p) => p?.seedId && ['harvest', 'pest', 'water'].includes(nextPlotStep(p, now))).length;
    const trees = farmMeta.orchard.filter((t) => t && ['water', 'pick'].includes(nextTreeStep(t, today))).length;
    return plots + trees;
  };

  hostEl.innerHTML = `
  <div class="pw-root" id="pwRoot">
    <canvas class="pw-canvas" id="pwCanvas"></canvas>

    <!-- HUD MỎNG PHÍA TRÊN (MÀN DỌC) -->
    <div class="pw-hud-top">
      <button type="button" class="pw-pill pw-back" id="pwBack" aria-label="Thoát khỏi Thảo Nguyên" title="Thoát">←</button>
      <button type="button" class="pw-pill pw-me" id="pwMeBtn" aria-label="Chọn Lữ khách" title="Lữ khách">
        <img src="${esc(heroImgUrl)}" alt="" class="pw-av" />
        <div>
          <b>${esc(heroData?.name || 'Bạn')}</b>
          <small id="pwPetProgress">${esc(companionCaption())}</small>
        </div>
      </button>
      <div class="pw-pill pw-seed-pill" id="pwSeedPill" title="Hạt giống rau củ thu thập được">🌱 <b id="pwSeedCnt">${totalSeeds()}</b></div>
      <div class="pw-pill pw-icon" id="pwWx" title="Thời tiết" aria-label="Thời tiết">☀️</div>
      <button type="button" class="pw-pill pw-icon" id="pwCamBtn" aria-label="Đổi góc nhìn: Rộng" title="Góc nhìn">🔭</button>
      <button type="button" class="pw-pill pw-icon" id="pwThemeBtn" aria-label="Chuyển sang Starglade (ban đêm)" title="Ngày / Đêm">🌙</button>
    </div>

    <!-- THANH TRẠNG THÁI KHU VỰC / BỤI CỎ -->
    <div class="pw-zone-banner" id="pwZoneBanner">🏡 Quảng trường Thảo Nguyên · Đi vào bụi cỏ để gặp Linh Thú!</div>

    <button type="button" id="pwAtlas" aria-label="Bản đồ và đường đi">🗺 Bản đồ</button>
    <!-- DẤU CHẤM THAN ! KHI ĐỤNG ĐỘ -->
    <div class="pw-exclaim" id="pwExclaim" hidden>!</div>

    <!-- ĐIỀU KHIỂN 1 TAY: cần trái + nút hành động theo chỗ đang đứng (phải) -->
    <div class="pw-hud-bot">
      <div class="pw-joy" id="pwJoy" aria-label="Cần điều khiển di chuyển">
        <div class="pw-joy-knob" id="pwKnob"></div>
      </div>
      <button type="button" class="pw-ctx" id="pwCtxBtn" hidden><span class="pw-ctx-ic" id="pwCtxIc">🌿</span><span class="pw-ctx-t" id="pwCtxT">Tìm thú</span></button>
    </div>

    <!-- THANH ĐIỀU HƯỚNG DƯỚI KIỂU GAME -->
    <nav class="pw-dock" aria-label="Đi nhanh tới khu vực">
      <button type="button" class="pw-dock-btn" id="pwFarmBtn" data-region="farm"><span class="pw-dock-ic">${DOCK_ICONS.farm}</span><span>Nông trại</span><span class="pw-badge" id="pwReadyBadge" hidden>0</span></button>
      <button type="button" class="pw-dock-btn" id="pwRanchBtn" data-region="ranch"><span class="pw-dock-ic">${DOCK_ICONS.ranch}</span><span>Trang trại</span><span class="pw-badge" id="pwRanchBadge" hidden>0</span></button>
      <button type="button" class="pw-dock-btn" id="pwHealBtn" data-region="heal"><span class="pw-dock-ic">${DOCK_ICONS.heal}</span><span>Trạm</span></button>
      <button type="button" class="pw-dock-btn" id="pwHuntBtn" data-region="hunt"><span class="pw-dock-ic">${DOCK_ICONS.hunt}</span><span>Bụi cỏ</span></button>
      <button type="button" class="pw-dock-btn" id="pwPvpBtn" data-region="pvp"><span class="pw-dock-ic">${DOCK_ICONS.pvp}</span><span>Đấu</span></button>
    </nav>
    <div class="pw-fade" id="pwFade"></div>

    <!-- LỚP TRẬN SOLO 2.5D MÀN HÌNH DỌC -->
    <div class="pwb-overlay" id="pwBattle" hidden></div>
    <!-- LỚP MODAL VƯỜN RAU / BẾP / TRẠM LINH THÚ -->
    <div class="pw-sheet-bd" id="pwSheet" hidden></div>
  </div>`;

  const root = hostEl.querySelector('#pwRoot');
  const canvas = root.querySelector('#pwCanvas');
  const zoneBanner = root.querySelector('#pwZoneBanner');
  const wxChip = root.querySelector('#pwWx');
  const exclaimEl = root.querySelector('#pwExclaim');
  const battleEl = root.querySelector('#pwBattle');
  const sheetEl = root.querySelector('#pwSheet');
  const seedCntEl = root.querySelector('#pwSeedCnt');
  const readyBadgeEl = root.querySelector('#pwReadyBadge');

  // Khởi tạo Three.js tối ưu cho màn hình dọc mobile 60fps
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // v1.83.0: giới hạn 1.5× (điện thoại DPR 3 trước đây vẽ gấp 4 lần số điểm ảnh cần thiết → giật)
  // v3.6.0: 3 mức chất lượng tự động (Thấp/Vừa/Cao), tự hạ khi dưới 30 khung/giây
  let quality = startQuality();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_OF[quality]));
  const fpsGuard = new FpsGuard(quality, (lv) => {
    quality = lv;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_OF[lv]));
    if (lv === 'low') renderer.shadowMap.enabled = false;
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // v1.83.0: vẽ lại bóng cách 1 khung hình (xem vòng lặp)

  const scene = new THREE.Scene();
  // v1.81.0: nền trời = màu sương ở chân trời, sương bắt đầu gần hơn để đồng cỏ tan dần vào xa (không lộ mép)
  // v1.87.0: bóng ngả xanh lam-lục (hemiGround) thay vì xám, trời chuyển màu từ đỉnh xuống chân trời
  const DAY = { sky: 0xcfe7ef, skyTop: 0x7fbfe8, fog: 0xd6ecef, hemiSky: 0xeaf6ff, hemiGround: 0x5a8a78, hemiI: 1.0, sun: 0xffe7c2, sunI: 1.45 };
  const SG = { sky: 0x0b1924, skyTop: 0x050c14, fog: 0x0d212e };
  scene.background = new THREE.Color(DAY.sky);
  // Máy quay xa hơn ~1,55 lần → sương cũng lùi ra tương ứng
  scene.fog = new THREE.Fog(DAY.fog, 50, 112);

  // v1.87.0: góc nhìn hẹp 36° (trước 54°), máy lùi xa: cảnh như sa bàn thu nhỏ, vật xa gần ít méo
  const CAM_FOV = 36;
  const CAM_K = Math.tan(THREE.MathUtils.degToRad(27)) / Math.tan(THREE.MathUtils.degToRad(CAM_FOV / 2));
  const camera = new THREE.PerspectiveCamera(CAM_FOV, 9 / 16, 1.5, 190); // near 1,5 m: tăng độ chính xác chiều sâu, bớt nhấp nháy mặt phẳng sát nhau
  camera.position.set(0, 21.5 * CAM_K, 24 * CAM_K);

  // Vòm trời chuyển màu: 1 lệnh vẽ, không nhận sương, đi theo máy quay
  const skyUniforms = { uTop: { value: new THREE.Color(DAY.skyTop) }, uHorizon: { value: new THREE.Color(DAY.fog) } };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(160, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uHorizon; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y, 0.0, 1.0); gl_FragColor = vec4(mix(uHorizon, uTop, pow(h, 0.6)), 1.0); }',
    }),
  );
  skyDome.renderOrder = -1;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemiI);
  scene.add(hemi);
  // Nắng xiên từ trước-trái: bóng đổ dài hơn về phía sau-phải, cảnh có chiều sâu
  const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunI);
  // v3.15.0: thời tiết Thảo Nguyên (chỉ là hình ảnh)
  const weather = makeWeather(scene, { quality });
  let lastWeather = '';
  sun.position.set(-15, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
  scene.add(sun);
  scene.add(sun.target); // bóng đổ đi theo nhân vật trên bản đồ rộng

  // Biển tên: cỡ cố định trên màn hình, chỉ hiện ở gần nhân vật và không đè nhau (updateLabels)
  const labels = [];
  const makeLabel = (...a) => { const sp = makeSignSprite(...a); labels.push(sp); return sp; };
  const { obstacles, grassTufts, waterMeshes, plotVisuals, paths, terraces, padMats, sgDecor, meadow } = buildMeadowWorld(scene, makeLabel);
  const STAGE_SCALE = [0.46, 0.7, 0.92, 1.08];
  const syncPlots3d = (now = Date.now()) => {
    for (let i = 0; i < plotVisuals.length; i++) {
      const pv = plotVisuals[i];
      pv.group.visible = i < farmMeta.plots.length;
      if (!pv.group.visible) continue;
      const pl = farmMeta.plots[i];
      const st = plotStatus(pl, now);
      const tilled = st.state !== 'empty';
      pv.grass.visible = !tilled;
      pv.soil.visible = tilled;
      pv.seeds.visible = st.state === 'dry';
      // Đất ướt sẫm màu sau khi tưới, đất khô sáng màu (v1.85: sang ngày mới đất khô lại)
      const wet = st.state === 'ready' || (st.state === 'growing' && !st.thirsty) || (st.state === 'tilled' && st.wet);
      pv.soilMat.color.setHex(wet ? 0x9c8a7e : 0xffffff);
      const growing = st.state === 'growing' || st.state === 'ready';
      pv.plantGroup.visible = growing;
      pv.isReady = st.state === 'ready';
      // Cây khát nước thì úa vàng · có sâu thì hiện sâu bò trên lá
      pv.mat.color.setHex(growing && st.thirsty ? 0xd9c27a : 0xffffff);
      pv.bugGroup.visible = growing && st.bugs > 0;
      pv.bugs.forEach((b, k) => { b.visible = k < (st.bugs || 0); });
      if (growing) {
        const wantTex = st.stage >= 2 ? (pv.cropTex[pl.seedId] || pv.cropTex.carrot) : pv.cropTex.sprout;
        if (pv.mat.map !== wantTex) { pv.mat.map = wantTex; pv.mat.needsUpdate = true; }
        const sc = STAGE_SCALE[st.stage] || 0.5;
        pv.sprites.forEach((sp) => { sp.scale.set(sc, sc, 1); sp.position.y = sc * 0.44; });
      }
    }
    const rCnt = readyPlotsCount();
    if (readyBadgeEl) {
      readyBadgeEl.hidden = rCnt <= 0;
      readyBadgeEl.textContent = String(rCnt);
    }
    // Việc ở trang trại: sản phẩm chờ nhặt + con đói có sẵn thức ăn + con ốm (cả heo, gà, bò)
    let rTodo = 0;
    for (const type of ANIMAL_IDS) {
      const t = animalTodo(farmMeta, type, dstr());
      rTodo += t.ready + (t.canFeed ? t.hungry : 0) + t.sick;
    }
    const rb = root.querySelector('#pwRanchBadge');
    if (rb) { rb.hidden = rTodo <= 0; rb.textContent = String(rTodo); }
  };
  syncPlots3d();
  const shadowTex = makeShadowTexture();

  // Nạp kiến trúc KayKit 3D thật, cây cối & 3 NPC từ Blender world.glb
  const clsMap = { warrior: 'knight', scholar: 'mage', speed: 'rogue', tank: 'barbarian' };
  const heroClass = clsMap[heroData?.profile] || 'knight';
  // v3.15.0: hạt giống cao nguyên phía bắc riêng của người học (khoá meta mới, không đụng dữ liệu cũ)
  let meadowSeed = Number(await getMeta('meadowSeed', 0)) || 0;
  if (!meadowSeed) { meadowSeed = 1 + Math.floor(Math.random() * 2147483000); await setMeta('meadowSeed', meadowSeed); }
  const kitWorld = await populateKayKitWorld(scene, obstacles, {
    seed: meadowSeed,
    heroClass,
    heroTier: Number(rankData?.tier) || 0,
    makeSign: makeLabel,
    quality,
  });
  // Thay nhân vật chính bằng Chiến binh / Huấn luyện viên Chibi 3D Low-Poly (khớp tay chân + ba lô + mũ + áo choàng)
  if (kitWorld.hero3d?.obj) scene.remove(kitWorld.hero3d.obj);
  // v3.6.0: Lữ khách Starglade người học đã chọn (meta.rpg.pilot); lỗi tải thì dùng Chibi tự dựng
  const pilotId = (await getRpg().catch(() => ({}))).pilot || 'sola';
  let hero3d = await makePilot(pilotId, { height: 2.1 }).catch((e) => {
    console.warn('pet-world: dùng nhân vật dự phòng', e);
    return createChibiHero3D({
      tier: Number(rankData?.tier) || 0,
      gender: heroData?.gender || 'male',
      profile: heroData?.profile || 'warrior',
    });
  });
  hero3d.obj.position.set(0, 0, 5.2);
  hero3d.play('Idle');
  scene.add(hero3d.obj);
  const npcs = kitWorld.npcs || [];
  const clouds = kitWorld.clouds || [];
  const grassFields = [...grassTufts, ...(kitWorld.grassFields || [])];

  // Nhân vật dự phòng 2.5D (ẩn vì đã dùng Chibi Hero 3D)
  const heroActor = makeBillboardActor(heroImgUrl, 2.35, shadowTex, { pixelArt: false, fallbackColor: '#3b82f6' });
  heroActor.group.position.set(0, 0, 5.2);
  heroActor.group.visible = false;
  scene.add(heroActor.group);
  let heroYaw = 0;

  // Linh Thú đồng hành 3D thật (Shiba / Hỏa Hồ / Thủy Long / Trứng 3D) hoặc sprite 2.5D cho loài khác
  let petActor = null;
  // v3.16.0: Linh Thú từ cấp 3 mang dáng 3D đúng loài (khớp tranh 2D ở trang chủ); trứng giữ dáng trứng
  const buildCompanion = () => activePet && (activePet.lv || 1) >= 3
    ? (makeSpecies3D(activePet.speciesId, { lv: activePet.lv, height: 1.0 }) || createPetModel3D(activePet, activeInfo))
    : createPetModel3D(activePet, activeInfo);
  let pet3d = buildCompanion();
  let pendingModel = false;
  function syncCompanionModel() {
    if (!pendingModel) return;
    const old = pet3d?.obj || petActor?.group;
    const pos = old?.position.clone() || heroActor.group.position.clone();
    if (pet3d) scene.remove(pet3d.obj);
    pet3d = buildCompanion();
    if (pet3d) {
      pet3d.obj.position.copy(pos);
      scene.add(pet3d.obj);
    }
    if (petActor) petActor.group.visible = !pet3d;
    pendingModel = false;
  }
  async function rewardCompanion(amount, pet = activePet) {
    const result = await awardActivePetExp(amount, { pet });
    return refreshCompanion(result);
  }
  async function refreshCompanion(result) {
    const current = activeCompanion(await getPetState());
    const info = current ? petDisplayInfo(current) : null;
    pendingModel ||= current?.uid !== activePet?.uid || info?.st.key !== activeInfo?.st.key;
    activePet = current;
    activeInfo = info;
    root.querySelector('#pwPetProgress').textContent = companionCaption();
    if (!arena.active) syncCompanionModel();
    return petRewardText(result);
  }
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
    { model: makeSpirit('fox', { height: 1.05, fallback: createFireFoxPet3D() }),       homeX: 3.6,  homeZ: 6.2, phase: 0.4, r: 1.5, name: '🦊 Hồ Linh Lam' },
    { model: makeSpirit('shell', { height: 1.0, fallback: createShibaPet3D() }),        homeX: -3.8, homeZ: 6.8, phase: 2.1, r: 1.6, name: '🐢 Quy Hoa Thạch' },
    { model: makeSpirit('crown', { height: 1.25, fallback: createWaterDragonPet3D() }), homeX: -6.8, homeZ: 4.8, phase: 4.0, r: 1.4, name: '🦁 Sư Vương Tử Tinh' },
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
    const homeX = idx === 1 ? 6.5 : -5.5;
    const homeZ = idx === 1 ? 4.2 : 3.4;
    // v3.16.0: Linh Thú ở ô khác cũng là 3D đúng loài (trứng vẫn là tranh)
    const m3 = (slotPet.lv || 1) >= 3 ? makeSpecies3D(slotPet.speciesId, { lv: slotPet.lv, height: 0.85 }) : null;
    if (m3) {
      m3.obj.position.set(homeX, 0, homeZ);
      scene.add(m3.obj);
      roamPets.push({ m3, homeX, homeZ, phase: idx * 2.4 });
      return;
    }
    const a = makeBillboardActor(inf.img, 1.55, shadowTex, { pixelArt: true });
    a.group.position.set(homeX, 0, homeZ);
    scene.add(a.group);
    roamPets.push({ actor: a, homeX, homeZ, phase: idx * 2.4 });
  });

  // ============================================================
  // v1.90.0: SÂN ĐẤU 3D NGAY TRÊN BÃI CỎ (bước 4) — nửa trên màn hình là cảnh 3D thật, nửa dưới là khung câu hỏi
  // ============================================================
  const arena = createArena(scene, quality);
  const arenaCam = new THREE.Vector3();
  const arenaLook = new THREE.Vector3();
  const camLookCur = new THREE.Vector3(0, 0.5, 0);
  let arenaBlend = 0;
  let arenaTemp = null;
  let arenaPet3 = null; // v3.16.0: Linh Thú 3D tạm cho trận khi chưa có Linh Thú 3D đồng hành // Linh Thú dự phòng (tranh) khi chưa có Linh Thú 3D / chưa nuôi con nào
  let arenaBack = null;
  // Dời khung hình lên để tâm sân đấu nằm giữa nửa trên (phần không bị bảng câu hỏi che)
  function fitBattleView() {
    const stage = battleEl.querySelector('#pwbStage');
    const stageH = stage ? stage.getBoundingClientRect().height : viewH * 0.43;
    const shift = Math.max(0, 0.5 - (stageH / 2) / Math.max(1, viewH));
    camera.setViewOffset(viewW, viewH, 0, viewH * shift, viewW, viewH);
  }
  function beginArena(player, enemy) {
    const hx = heroActor.group.position.x;
    const hz = heroActor.group.position.z;
    let playerObj = pet3d ? pet3d.obj : (petActor ? petActor.group : null);
    // v3.16.0: chưa có Linh Thú 3D (chưa nuôi / trứng) thì Linh Thú ra trận cũng là 3D đúng loài
    if (!pet3d && player.stage && !String(player.stage).startsWith('egg')) arenaPet3 = makeSpecies3D(player.speciesId, { stage: player.stage, height: 1.0 });
    if (arenaPet3) {
      if (petActor) petActor.group.visible = false;
      arenaPet3.obj.scale.setScalar(1.5);
      scene.add(arenaPet3.obj);
      playerObj = arenaPet3.obj;
    } else if (!playerObj && player.img) {
      arenaTemp = makeBillboardActor(player.img, 1.7, shadowTex, { pixelArt: true });
      scene.add(arenaTemp.group);
      playerObj = arenaTemp.group;
    }
    const pos = arena.begin({
      center: new THREE.Vector3(hx, 0, hz),
      enemyImg: enemy.img, enemyFilter: enemy.imgFilter || '',
      enemyModel: makeSpecies3D(enemy.speciesId, { lv: enemy.lv, stage: enemy.stage, height: 1.0 }),
      enemyElem: enemy.elem, playerElem: player.elem, playerObj, playerAnim: pet3d?.play ? pet3d : arenaPet3,
    });
    arenaBack = { hx, hz };
    const faceYaw = (from) => Math.atan2(pos.E.x - from.x, pos.E.z - from.z);
    if (hero3d) { hero3d.obj.position.copy(pos.H); hero3d.obj.rotation.y = faceYaw(pos.H); hero3d.play('Idle'); }
    if (pet3d) { pet3d.obj.rotation.y = faceYaw(pos.P); pet3d.obj.scale.setScalar(1.5); } // to hơn cho rõ trên sân
    if (arenaPet3) arenaPet3.obj.rotation.y = faceYaw(pos.P);
    root.classList.add('is-battle3d');
    for (const g of grassFields) g.uniforms.uClear?.value.set((pos.P.x + pos.E.x) / 2, (pos.P.z + pos.E.z) / 2, ARENA_LAYOUT.clearR);
    battleEl.classList.add('is-3d');
  }
  function endArena() {
    if (!arena.active) return;
    arena.end();
    for (const g of grassFields) g.uniforms.uClear?.value.set(0, 0, 0);
    if (arenaTemp) { scene.remove(arenaTemp.group); arenaTemp = null; }
    if (arenaPet3) { scene.remove(arenaPet3.obj); arenaPet3 = null; if (petActor && !pet3d) petActor.group.visible = true; }
    if (pet3d) pet3d.obj.scale.setScalar(1);
    syncCompanionModel();
    root.classList.remove('is-battle3d');
    if (hero3d && arenaBack) { hero3d.obj.position.set(arenaBack.hx, 0, arenaBack.hz); hero3d.obj.rotation.y = heroYaw; }
    arenaBack = null;
    battleEl.classList.remove('is-3d');
    camera.clearViewOffset();
    arenaBlend = 1;
  }

  // ============================================================
  // v1.82.0: HEO — heo rừng chạy trốn ở Đồi Heo Rừng, heo nuôi dạo trong chuồng
  // ============================================================
  const kindOf = (id) => PIG_KINDS.find((k) => k.id === id) || PIG_KINDS[0];
  const makePigModel = (kindId) => { const k = kindOf(kindId); return createPig3D(k.color, { spots: k.id === 'spot' }); };
  const wildPigs = [];
  const spawnWildPigs = () => {
    const want = Math.max(0, MAX_PIG_CATCH_PER_DAY - farmMeta.ranch.caught);
    while (wildPigs.length < want) {
      const kind = PIG_KINDS[Math.floor(Math.random() * PIG_KINDS.length)];
      const m = makePigModel(kind.id);
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * PIG_FIELD.r * 0.6;
      const p = { model: m, kind: kind.id, x: PIG_FIELD.x + Math.cos(a) * r, z: PIG_FIELD.z + Math.sin(a) * r, tx: 0, tz: 0, wait: 0, stun: 0, bolt: 0, spd: 0 };
      p.tx = p.x; p.tz = p.z;
      m.obj.position.set(p.x, 0, p.z);
      scene.add(m.obj);
      wildPigs.push(p);
    }
  };
  spawnWildPigs();
  const penPigs = [];
  const syncPenPigs = () => {
    for (const pp of penPigs) scene.remove(pp.model.obj);
    penPigs.length = 0;
    farmMeta.ranch.pigs.forEach((pig, i) => {
      const m = makePigModel(pig.kind);
      const x = RANCH_PEN.x + ((i % 2) - 0.5) * 3;
      const z = RANCH_PEN.z + (i < 2 ? -0.8 : 1.2);
      m.obj.position.set(x, 0, z);
      m.obj.scale.setScalar(pigIsAdult(pig) ? 1.05 : 0.7);
      scene.add(m.obj);
      penPigs.push({ model: m, pig, x, z, tx: x, tz: z, wait: Math.random() * 2 });
    });
  };
  syncPenPigs();

  // ============================================================
  // v1.85.0: VƯỜN CÂY ĂN TRÁI · CHUỒNG GÀ · ĐỒNG CỎ BÒ
  // ============================================================
  const orchardVis = ORCHARD_SPOTS.map((sp) => {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.12, 10), new THREE.MeshLambertMaterial({ color: 0x7a4f2e }));
    hole.position.set(sp.x, 0.06, sp.z);
    hole.receiveShadow = true;
    scene.add(hole);
    obstacles.push({ x: sp.x, z: sp.z, r: 0.55 });
    return { ...sp, hole, model: null, fruit: null };
  });
  const syncOrchard = () => {
    const today = dstr();
    orchardVis.forEach((ov, i) => {
      const t = farmMeta.orchard[i];
      const st = treeStatus(t, today);
      const fruit = t ? FARM_SEEDS[t.seedId]?.fruit : null;
      if (ov.model && ov.fruit !== fruit) { scene.remove(ov.model.obj); ov.model = null; }
      if (!t) { ov.hole.visible = true; return; }
      if (!ov.model) {
        ov.model = createFruitTree3D(fruit);
        ov.model.obj.position.set(ov.x, 0, ov.z);
        scene.add(ov.model.obj);
        ov.fruit = fruit;
      }
      ov.hole.visible = false;
      ov.model.set({ stage: st.stage, fruiting: st.fruiting, watered: st.watered });
    });
  };
  syncOrchard();
  const orchardSign = makeLabel('🍎 Vườn Cây Ăn Trái', '#ffffff', '#1f7a4d', '#14532d');
  orchardSign.position.set((ORCHARD_SPOTS[0].x + ORCHARD_SPOTS[3].x) / 2, 1.5, ORCHARD_SPOTS[0].z + 1.9);
  scene.add(orchardSign);
  const coopSign = makeLabel('🐔 Chuồng Gà', '#ffffff', '#1f7a4d', '#14532d');
  coopSign.position.set(COOP.x + 1.2, 2.2, COOP.z - COOP.hd);
  scene.add(coopSign);
  const pastureSign = makeLabel('🐄 Chuồng Bò', '#ffffff', '#1f7a4d', '#14532d');
  pastureSign.position.set(PASTURE.x + 1.5, 1.6, PASTURE.z + PASTURE.hd);
  scene.add(pastureSign);
  // Chòi gà nhỏ trong góc chuồng gà
  {
    const hut = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0xb07a45 });
    const roofM = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.0), wood);
    box.position.y = 0.75; box.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.6, 4), roofM);
    roof.position.y = 1.5; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    for (const [lx, lz] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), wood);
      leg.position.set(lx, 0.15, lz);
      hut.add(leg);
    }
    hut.add(box, roof);
    hut.position.set(COOP.x - 1.3, 0, COOP.z + 0.8);
    scene.add(hut);
    obstacles.push({ x: hut.position.x, z: hut.position.z, r: 0.8 });
  }
  const hayBlades = buildDairy(scene);
  const stray = createCow3D({ calf: true });
  stray.obj.position.set(CALF_FIELD.x, 0, CALF_FIELD.z);
  scene.add(stray.obj);
  for (const [point, text] of [[HAY_FIELD, 'Đồi cỏ · Cắt cỏ'], [CALF_FIELD, 'Bãi bê'], [NORTH_FIELD, 'Ruộng Bắc']]) {
    const sign = makeLabel(text, '#fffbeb', '#8d582c', '#45230c');
    sign.position.set(point.x, 1.6, point.z - (point === NORTH_FIELD ? 4.4 : 1.3));
    scene.add(sign);
  }
  const PEN_AREA = { chicken: COOP, cow: PASTURE };
  const penAnimals = { chicken: [], cow: [] };
  const syncPenAnimals = () => {
    for (const type of ['chicken', 'cow']) {
      for (const pa of penAnimals[type]) scene.remove(pa.model.obj);
      penAnimals[type].length = 0;
      const area = PEN_AREA[type];
      farmMeta.ranch[ANIMALS[type].listKey].forEach((a, i) => {
        const adult = animalIsAdult(type, a);
        const m = type === 'chicken' ? createChicken3D({ chick: !adult }) : createCow3D({ calf: !adult });
        const x = area.x + (((i * 37) % 7) / 6 - 0.5) * (area.hw * 1.4);
        const z = area.z + (((i * 53) % 5) / 4 - 0.5) * (area.hd * 1.2);
        m.obj.position.set(x, 0, z);
        scene.add(m.obj);
        penAnimals[type].push({ model: m, a, x, z, tx: x, tz: z, wait: Math.random() * 2 });
      });
    }
  };
  syncPenAnimals();

  // Vòng sáng chỉ luống / con heo đang nhắm tới
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1.16, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);

  // Hạt bụi đất / giọt nước / lấp lánh khi làm việc
  const bursts = [];
  const burstGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
  function burst(x, z, color, n = 14, up = 3.2) {
    const m = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(burstGeo, m);
      b.position.set(x + (Math.random() - 0.5) * 1.1, 0.35, z + (Math.random() - 0.5) * 1.1);
      scene.add(b);
      bursts.push({ b, vx: (Math.random() - 0.5) * 2, vy: up * (0.6 + Math.random() * 0.6), vz: (Math.random() - 0.5) * 2, life: 0.7 });
    }
  }

  // Resize chuẩn màn hình dọc / desktop
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    viewW = w; viewH = h;
    for (const sp of labels) sizeLabel(sp, camera, h);
    if (arena.active) fitBattleView();
  };
  let viewW = 1; let viewH = 1;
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

  // chỉ khi chạy thử ở máy (localhost): xem vị trí, dịch chuyển, đổi thời tiết
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__pw = { keys, hero: () => heroActor.group.position, tp: (x, z) => { heroActor.group.position.x = x; heroActor.group.position.z = z; if (hero3d) hero3d.obj.position.set(x, walkHeight(x, z), z); }, weather: (w) => weather.set(w), battle: (i = 0) => startWildBattle(GRASS_ZONES[i]) };
  const onKeyDown = (e) => { keys[e.code] = true; };
  const onKeyUp = (e) => { keys[e.code] = false; };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ============================================================
  // TRẬN SOLO 2.5D MÀN HÌNH DỌC KHI ĐỤNG ĐỘ TRONG BỤI CỎ
  // ============================================================
  let inBattle = false;
  let grassDist = 0;
  let battleTimer = null;

  async function saveFarmMeta() {
    await setMeta('petFarm', farmMeta);
    if (seedCntEl) seedCntEl.textContent = String(totalSeeds());
  }

  // v1.83.0: kho câu hỏi cho trận Solo đọc 1 lần khi vào bản đồ (đọc ngầm), làm mới sau mỗi trận
  let deckSrc = null;
  let deckSrcAt = 0;
  function loadDeckSource(force = false) {
    if (!deckSrc || force || Date.now() - deckSrcAt > 120000) {
      deckSrcAt = Date.now();
      deckSrc = Promise.all([
        ctx.getCards ? ctx.getCards().catch(() => []) : [],
        ctx.getTestBank ? ctx.getTestBank().catch(() => null) : null,
      ]).then(([cards, testBank]) => ({ cards, testBank }));
    }
    return deckSrc;
  }
  // Tải & giải mã ảnh trước khi dựng màn đấu (tối đa 1.2 s để không bị treo nếu mạng chậm)
  const imgCache = new Map();
  function preloadImg(src) {
    if (!src) return Promise.resolve();
    if (!imgCache.has(src)) {
      const im = new Image();
      im.src = src;
      imgCache.set(src, (im.decode ? im.decode() : Promise.resolve()).catch(() => {}));
    }
    return Promise.race([imgCache.get(src), new Promise((r) => setTimeout(r, 1200))]);
  }

  // Giữ đúng đối thủ đã báo trên bản đồ cho đến khi bắt đầu trận.
  const scouts = new Map();
  function scout(zone, lv) {
    if (!scouts.has(zone.id)) scouts.set(zone.id, rollWildEncounter(zone.id, lv));
    return scouts.get(zone.id);
  }

  async function startWildBattle(zone) {
    if (inBattle) return;
    inBattle = true;
    resetJoy();
    haptic?.(25);
    exclaimEl.hidden = false;

    // v1.83.0: chọn đối thủ & tải ảnh 2 bên NGAY trong lúc hiện dấu "!" (trước đây chờ xong dấu "!"
    // rồi mới đọc kho đề + tải ảnh → Linh Thú đối thủ hiện rất chậm)
    const latestPetSt = await getPetState();
    const myPet = activeCompanion(latestPetSt);
    const player = myPet
      ? makeFighter(myPet, heroData?.name || 'Bạn')
      : makeFighter({ speciesId: 'quang_khuyen', lv: 3 }, heroData?.name || 'Bạn');
    const enc = scout(zone, player.lv);
    scouts.delete(zone.id);
    const enemy = enc.fighter;
    const [{ cards, testBank }] = await Promise.all([
      loadDeckSource(),
      preloadImg(enemy.img),
      preloadImg(player.img),
      new Promise((r) => setTimeout(r, 420)),
    ]);
    exclaimEl.hidden = true;
    const gx = await deckExtras(cards);
    const { deck, note } = buildWildDeck(zone.id, { cards, testBank, ...gx });
    markDeck(deck);

    let qIdx = 0;
    let skillIdx = 0;
    let locked = false;
    let qStartAt = 0;
    let battleLog = `${zone.em} ${enc.info.name} hoang dã (Lv.${enemy.lv}) xuất hiện!`;
    // v1.83.0: Sổ tay hoang dã — ghi nhận loài mới gặp lần đầu (chỉ ghi tên đã thấy, không cộng điểm)
    if (enc.wild) {
      const dex = await getMeta('wildDex', {});
      if (!dex[enc.wild.id]) {
        dex[enc.wild.id] = dstr(new Date());
        await setMeta('wildDex', dex);
        battleLog = `🆕 Loài mới! ${battleLog} · Sổ tay ${Object.keys(dex).length}/${WILD_SPECIES.length}`;
      }
    }

    const closeBattle = () => {
      stopSpeech(); // rời trận: tắt luôn bài nghe đang đọc
      clearInterval(battleTimer); battleTimer = null;
      endArena();
      battleEl.hidden = true;
      battleEl.innerHTML = '';
      inBattle = false;
      grassDist = 0;
    };

    const renderBattle = () => {
      const q = deck[qIdx % deck.length];
      const limitSec = Math.max(5, (q.sec || PVP_TIMERS[q.type] || 12) - player.slowPenaltySec);
      if (player.cooldowns[skillIdx]) skillIdx = 0;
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
              <div class="pwb-hpnum">${enemy.hp}/${enemy.maxHp} HP ${wildStatus(enemy)}</div>
            </div>
            <div class="pwb-sprite-wrap is-enemy" id="pwbEnemySpr">
              <div class="pwb-pad"></div>
              <img class="pet-pixel-img pwb-spr" src="${esc(enemy.img)}" alt="${esc(enemy.name)}"${enemy.imgFilter ? ` style="filter:${esc(enemy.imgFilter)}"` : ''} />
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
              <div class="pwb-hpnum">${player.hp}/${player.maxHp} HP ${wildStatus(player)}</div>
            </div>
          </div>

          <div class="pwb-log" id="pwbLog">${esc(battleLog)}</div>
        </div>

        <!-- NỬA DƯỚI: CHỌN KỸ NĂNG + CÂU HỎI IELTS 1 TAY -->
        <div class="pwb-panel">
          <div class="pwb-skills">
            ${(player.skills || []).map((sk, i) => `
              <button type="button" class="pwb-sk ${i === skillIdx ? 'on' : ''}" data-sk="${i}" aria-pressed="${i === skillIdx}" ${player.cooldowns[i] ? 'disabled' : ''}>
                <b>${esc(sk.name)}</b><small>${player.cooldowns[i] ? 'Hồi ' + player.cooldowns[i] + ' lượt' : esc(skillHint(sk))}</small>
              </button>`).join('')}
          </div>

          ${note ? `<div class="pwb-deck-note">${esc(note)}</div>` : ''}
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
        b.onclick = () => {
          if (locked || b.disabled) return;
          skillIdx = Number(b.dataset.sk);
          // Chọn chiêu không dựng lại câu hỏi, đặt lại đồng hồ hoặc phát lại âm thanh.
          battleEl.querySelectorAll('[data-sk]').forEach(btn => {
            btn.classList.toggle('on', btn === b);
            btn.setAttribute('aria-pressed', String(btn === b));
          });
        };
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
      stopSpeech();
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
      battleEl.querySelector('#pwbFlee').disabled = true;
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
      arena.attack(turn.actor, atkElem, turn.skill.effect);
      if (turn.winner) setTimeout(() => arena.faint(turn.winner === 'player' ? 'enemy' : 'player'), 520);

      // Chốt thưởng ngay khi có kết quả, kể cả khi thoát trong hoạt ảnh cuối.
      const animation = new Promise(r => setTimeout(r, 950));
      if (turn.winner) return finishBattle(turn.winner === 'player', animation);
      await animation;
      if (!battleEl.isConnected || !inBattle) return;
      qIdx++;
      locked = false;
      renderBattle();
    };

    const finishBattle = async (won, animation) => {
      stopSpeech();
      const today = dstr();
      const rw = await updateMetaGroup(['petFarm', 'petBag', 'spiritPets'], meta => {
        const farm = meta.petFarm = normalizeFarm(meta.petFarm || farmMeta, today);
        const reward = rollWildReward(zone.id, won, { eggsToday: farm.wildEggs, winsToday: farm.wildWins });
        if (won) farm.wildWins++;
        if (reward.luckyEgg) farm.wildEggs++;
        for (const seed of reward.seeds) farm.seeds[seed.id] = (farm.seeds[seed.id] || 0) + seed.qty;
        const ids = [reward.foodId, reward.waterId, reward.luckyEgg && 'egg_mystery'].filter(Boolean);
        return { ...reward, farm, ...applyBattleLoot(meta, myPet, reward.petExp, ids) };
      }).catch(err => {
        console.error('Lưu thưởng Solo', err);
        if (battleEl.isConnected) {
          closeBattle();
          toast('Không lưu được thưởng Solo. Kiểm tra dung lượng lưu trữ của trình duyệt.', 4500);
        }
        return null;
      });
      if (!rw) return;
      Object.assign(farmMeta, rw.farm);
      if (seedCntEl) seedCntEl.textContent = String(totalSeeds());
      if (won) emitStudy('games', 1, 'game');
      await animation;
      if (!battleEl.isConnected || !inBattle) return;
      const rewardText = await refreshCompanion(rw.petReward);

      const seedTxt = rw.seeds.map((s) => `${FARM_SEEDS[s.id]?.em || '🌱'} +${s.qty} ${FARM_SEEDS[s.id]?.name || s.id}`).join(', ');
      const foodTxt = rw.items.filter(it => it.cat !== 'egg').map(lootText).join(' · ');
      battleEl.innerHTML = `
      <div class="pwb-res">
        <div class="pwb-res-card">
          <div class="pwb-res-ico">${won ? '🏆' : '💪'}</div>
          <h3>${won ? `Chiến thắng ${esc(enemy.name)}!` : 'Linh Thú đã thấm mệt!'}</h3>
          <p class="muted small">${won ? 'Trận Solo tuyệt vời — toàn bộ câu đúng đã cộng vào Bảng Nhiệm Vụ.' : 'Không sao cả, ôn thêm vài từ rồi quay lại phục thù nhé!'}</p>
          <div class="pwb-rw-list">
            <div>⭐ <b>${esc(rewardText)}</b></div>
            ${seedTxt ? `<div>${esc(seedTxt)} <i>(dùng cho Vườn Rau Củ)</i></div>` : ''}
            ${foodTxt ? `<div>${esc(foodTxt)} <i>(đã lưu vào túi ở Hôm nay)</i></div>` : ''}
            ${rw.capped ? '<div>Hết lượt nhận đồ ăn hôm nay · chỉ nhận hạt và EXP giảm.</div>' : ''}
            ${rw.luckyEgg ? '<div class="pwb-egg-hit">🥚 HÊN XUI RỚT THÊM 1 TRỨNG LINH THÚ BÍ ẨN!</div>' : ''}
          </div>
          <button type="button" class="btn primary block" id="pwbDoneBtn">🌿 Quay lại Thảo Nguyên</button>
        </div>
      </div>`;
      battleEl.querySelector('#pwbDoneBtn').onclick = closeBattle;
    };

    beginArena(player, enemy);
    renderBattle();
    fitBattleView();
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

  // v3.6.0: LỮ KHÁCH STARGLADE — chọn nhân vật, mở khoá bằng vàng kiếm được khi học (meta.rpg.pilot, meta.rpg.pilots)
  async function openPilotSheet() {
    if (inBattle && sheetEl.hidden) return;
    inBattle = true;
    resetJoy();
    const rpg = await getRpg();
    const owned = rpg.pilots || [];
    const active = rpg.pilot || 'sola';
    const rt = ctx.getRank?.()?.tier || 0;
    const cards = PILOTS.map((p) => {
      const has = pilotOpen(p, rt, owned);
      const act = p.id === active;
      const T = TIERS[p.tier] || TIERS[0];
      const btn = act ? '<span class="pw-pilot-on">Đang dùng</span>'
        : has ? `<button type="button" class="btn small" data-pick="${p.id}">Chọn</button>`
          : `<span class="pw-pilot-lock">🔒 ${esc(T.name)}<br>Band ${T.band}</span>`;
      return `<div class="pw-pilot${act ? ' on' : ''}${has ? '' : ' locked'}">
        <img src="./assets/sg/pilots/${p.id}.webp" alt="" loading="lazy" width="72" height="72">
        <b>${esc(p.name)}</b><small>${esc(p.title)}</small>
        <span class="pw-pilot-sk">${[0, 1, 2, 3].map((i) => `<i style="${skillIconStyle(p.id, i)}"></i>`).join('')}</span>${btn}
      </div>`;
    }).join('');
    sheetEl.hidden = false;
    sheetEl.innerHTML = `
    <div class="pw-sheet" role="dialog" aria-modal="true">
      <div class="pet-modal-head">
        <div>
          <div class="pet-modal-title">🧭 Lữ khách</div>
          <div class="muted small">Lữ khách mở khoá theo cấp bậc IELTS của bạn: học lên bậc mới là có thêm người đồng hành.</div>
        </div>
        <button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button>
      </div>
      <div class="pw-pilot-grid">${cards}</div>
    </div>`;
    sheetEl.querySelector('#pwSheetX').onclick = closeSheet;
    sheetEl.onclick = (e) => { if (e.target === sheetEl) closeSheet(); };
    const wear = async (id) => {
      await saveRpg((r) => { r.pilot = id; });
      try {
        const next = await makePilot(id, { height: 2.1 });
        next.obj.position.copy(hero3d.obj.position);
        next.obj.rotation.y = hero3d.obj.rotation.y;
        scene.remove(hero3d.obj);
        hero3d.dispose?.();
        hero3d = next;
        hero3d.play('Idle');
        scene.add(hero3d.obj);
      } catch (e) { console.warn('pet-world: không đổi được Lữ khách', e); }
      haptic?.(16);
      toast(`🧭 ${pilotById(id).name} lên đường cùng bạn!`, 2200);
      openPilotSheet();
    };
    sheetEl.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => wear(b.dataset.pick); });
  }

  async function openFarmSheet(tab = 'plots', selectedSeed = null) {
    if (inBattle && sheetEl.hidden) return;
    inBattle = true;
    resetJoy();
    const curPetSt = await getPetState();
    const bonus = farmBonusOfPets(curPetSt.slots);
    const seedList = FIELD_SEED_IDS.map((id) => FARM_SEEDS[id]);
    const activeSeed = selectedSeed || farmMeta.selSeed || seedList.find((s) => (farmMeta.seeds[s.id] || 0) > 0)?.id || 'carrot';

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
          <div class="pet-modal-title">🌾 Nông Trại &amp; Bàn Chế Biến</div>
          <div class="muted small">${bonusChips.length ? bonusChips.join(' · ') : 'Cuốc → Gieo → Tưới → Thu ngay trên ruộng; nấu rau thành đồ ăn Linh Thú.'}</div>
        </div>
        <button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button>
      </div>
      <div class="sg-tabs">
        <button type="button" class="${tab === 'plots' ? 'on' : ''}" data-ftab="plots">🌱 Hạt &amp; ${farmMeta.plots.length} luống</button>
        <button type="button" class="${tab === 'cook' ? 'on' : ''}" data-ftab="cook">🍳 Bếp (${COOK_RECIPES.length} món)</button>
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
      // Chọn hạt sẽ gieo + xem nhanh 12 luống (làm việc thật thì đi ra ruộng, dùng nút hành động)
      const stepTxt = { empty: 'Cỏ · cần cuốc', tilled: 'Đất tơi · gieo hạt', dry: 'Đã gieo · cần tưới' };
      body.innerHTML = `
        <div class="muted small" style="margin-bottom:6px">Chọn hạt để gieo:</div>
        <div class="pw-seed-bar">
          ${seedList.map((sd) => {
            const cnt = farmMeta.seeds[sd.id] || 0;
            return `<button type="button" class="pw-seed-chip ${activeSeed === sd.id ? 'on' : ''} ${cnt <= 0 ? 'zero' : ''}" data-pickseed="${sd.id}">
              <span>${sd.em}</span><b>${cnt}</b><small>${esc(sd.name.replace(/^Hạt |^Bào tử /, ''))}</small>
            </button>`;
          }).join('')}
        </div>
        <section class="pw-order">
          <b>Chợ làng · Giao 3 rau củ</b>
          <span>Nhận 4 hạt giống${farmMeta.fieldRows < 3 ? ' và mở thêm 4 luống ở Ruộng Bắc' : ''}. Mỗi ngày một đơn.</span>
          <button type="button" id="pwDeliver" ${farmMeta.deliveryDay === dstr() ? 'disabled' : ''}>${farmMeta.deliveryDay === dstr() ? 'Đã giao hôm nay' : 'Giao hàng'}</button>
          ${farmMeta.fieldRows ? '<button type="button" id="pwVisitNorth">Đến Ruộng Bắc</button>' : ''}
        </section>
        <div class="pw-plots-grid">
          ${farmMeta.plots.map((pl, idx) => {
            const st = plotStatus(pl);
            if (st.state === 'growing') {
              const flag = st.bugs ? `🐛 ${st.bugs} sâu` : st.thirsty ? '🥀 Đất khô' : '';
              return `<div class="pw-plot is-grow ${st.bugs ? 'is-bugs' : st.thirsty ? 'is-thirsty' : ''}">
                <div class="pw-plot-ico">${st.seed.em}</div>
                <b>${flag || `${CROP_STAGES[st.stage]} · ${fmtLeft(st.leftMs)}`}</b>
                <div class="pw-pbar"><i style="width:${st.pct}%"></i></div>
                <button type="button" class="btn small" data-water="${idx}">📖 Bón phân (2 câu)</button>
              </div>`;
            }
            if (st.state === 'ready') {
              return `<div class="pw-plot is-ready"><div class="pw-plot-ico">${st.seed.em}</div><b>Luống ${idx + 1} chín · ra ruộng thu</b></div>`;
            }
            return `<div class="pw-plot is-empty"><div class="pw-plot-ico">${st.state === 'empty' ? '🌿' : st.state === 'dry' ? '🫘' : '🟫'}</div><b>Luống ${idx + 1}</b><small class="muted">${stepTxt[st.state]}</small></div>`;
          }).join('')}
        </div>
        <div class="pw-tree-bar">🌳 Cây giống: ${TREE_SEED_IDS.map((id) => `${FARM_SEEDS[id].em} ${farmMeta.seeds[id] || 0}`).join(' · ')} — trồng ở <b>Vườn Cây Ăn Trái</b> phía Nam ruộng, tưới mỗi ngày để ra quả</div>
        <div class="muted small" style="margin-top:8px;text-align:center">Đi tới luống trên ruộng rồi bấm nút tròn bên phải. Mỗi ngày tưới 1 lần, thấy sâu thì bắt ngay. Hết hạt? Thắng trận ở <b>Bụi Cỏ</b> để nhận thêm.</div>`;

      body.querySelector('#pwDeliver').onclick = async () => {
        const result = deliverCrops(farmMeta, dstr());
        if (!result.ok) return toast(result.reason);
        syncPlots3d();
        await saveFarmMeta();
        toast(`+4 ${FARM_SEEDS[result.seed].name}${result.expanded ? ' · Mở thêm 4 luống ở Ruộng Bắc' : ''}`, 3000);
        openFarmSheet('plots', activeSeed);
      };
      const visit = body.querySelector('#pwVisitNorth');
      if (visit) visit.onclick = () => { closeSheet(); TRAVEL.northFarm(); };
      body.querySelectorAll('[data-pickseed]').forEach((b) => {
        b.onclick = async () => {
          farmMeta.selSeed = b.dataset.pickseed;
          await saveFarmMeta();
          ctxKey = null;
          openFarmSheet('plots', b.dataset.pickseed);
        };
      });
      body.querySelectorAll('[data-water]').forEach((b) => {
        b.onclick = () => boostPlotQuiz(Number(b.dataset.water), () => openFarmSheet('plots', activeSeed));
      });
      return;
    }

    // Tab Bàn Chế Biến
    const have = PRODUCE_ORDER.filter((id) => (farmMeta.crops[id] || 0) > 0);
    const cropSummary = have.length ? have.map((id) => `${cropInfo(id).em} ${farmMeta.crops[id]}`).join(' · ') : 'chưa có · thu hoạch, hái quả, nhặt trứng, vắt sữa để có nguyên liệu';
    body.innerHTML = `
      <div class="pw-crop-bar"><b>🧺 Nông sản đang có:</b> ${cropSummary}</div>
      <div class="pw-rec-list">
        ${[...COOK_RECIPES].sort((a, b) => canCookRecipe(farmMeta, b.id) - canCookRecipe(farmMeta, a.id)).map((rec) => {
          const ok = canCookRecipe(farmMeta, rec.id);
          const reqTxt = Object.entries(rec.need).map(([cid, q]) => `${cropInfo(cid).em} ${farmMeta.crops[cid] || 0}/${q}`).join(' + ');
          return `<div class="pw-rec ${ok ? 'can' : ''}">
            <div class="pw-rec-ico">${rec.em}</div>
            <div class="grow" style="min-width:0">
              <b>${esc(rec.name)}</b> <span class="muted small">→ ${PET_ITEMS[rec.outItem]?.em || ''} ×${rec.qty}</span>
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

  // Bộ câu hỏi từ vựng nhanh dùng chung (Bón phân cho luống, Bắt heo rừng). Câu đúng được tính là ôn tập.
  async function openQuizSheet({ title, tag, count = 1, onFinish }) {
    inBattle = true;
    resetJoy();
    const cards = ctx.getCards ? await ctx.getCards() : [];
    const gx = await deckExtras(cards);
    const deck = buildPvpDeck({ cards, topic: 'vocab', count: Math.max(4, count), seed: Date.now(), ...gx });
    markDeck(deck);
    let qi = 0; let okCnt = 0;
    sheetEl.hidden = false;
    sheetEl.onclick = null;
    const drawQ = () => {
      const q = deck[qi % deck.length];
      sheetEl.innerHTML = `
        <div class="pw-sheet" role="dialog" aria-modal="true">
          <div class="pet-modal-head">
            <div class="pet-modal-title">${title}</div>
            <span class="tag">${esc(tag)} · ${qi + 1}/${count}</span>
          </div>
          <div class="pwb-qtxt" style="margin:6px 0 10px">${esc(q.q)}</div>
          <div class="pwb-opts">
            ${(q.opts || []).map((o, k) => `<button type="button" class="pwb-opt" data-wq="${k}">${esc(o)}</button>`).join('')}
          </div>
        </div>`;
      sheetEl.querySelectorAll('[data-wq]').forEach((b) => {
        b.onclick = async () => {
          const picked = Number(b.dataset.wq);
          const right = picked === q.ans;
          sheetEl.querySelectorAll('[data-wq]').forEach((x) => {
            x.disabled = true;
            if (Number(x.dataset.wq) === q.ans) x.classList.add('right');
            else if (Number(x.dataset.wq) === picked) x.classList.add('wrong');
          });
          if (right) { okCnt++; emitStudy('reviews', 1, 'game'); }
          await new Promise((r) => setTimeout(r, 650));
          qi++;
          if (qi < count) return drawQ();
          closeSheet();
          await onFinish?.(okCnt);
        };
      });
    };
    drawQ();
  }

  // 📖 Bón phân: trả lời 2 câu, đúng ≥ 1 câu thì luống lớn nhanh (đúng D3, giữ luật cũ của "tưới tăng tốc")
  function boostPlotQuiz(idx, after) {
    return openQuizSheet({
      title: '📖 Bón phân cho luống', tag: 'Từ vựng', count: 2,
      onFinish: async (okCnt) => {
        if (okCnt >= 1) {
          const res = waterBoostPlot(farmMeta, idx);
          await saveFarmMeta();
          syncPlots3d();
          const pv = plotVisuals[idx];
          if (pv) burst(pv.x, pv.z, 0xfacc15, 12, 2.6);
          toast(res.ok ? (res.readyNow ? '🌟 Rau chín ngay — thu hoạch thôi!' : `🌱 Bón phân thành công (đúng ${okCnt}/2) · rút ngắn 60% thời gian`) : res.reason, 2600);
        } else {
          toast('Chưa đúng câu nào — thử lại nhé!', 2200);
        }
        ctxKey = null;
        after?.();
      },
    });
  }

  // v1.85.0: Bảng Trang Trại 3 loài — sức khỏe, lớn, sản phẩm; chữa bệnh (câu hỏi) · xuất chuồng · đổi con giống
  function openRanchSheet(type = 'pig', confirmIdx = -1) {
    inBattle = true;
    resetJoy();
    const today = dstr();
    const A = ANIMALS[type] || ANIMALS.pig;
    const list = farmMeta.ranch[A.listKey];
    const P = cropInfo(A.product);
    const M = cropInfo(A.meat);
    const tabs = ANIMAL_IDS.map((t) => {
      const X = ANIMALS[t];
      const c = farmMeta.ranch[X.listKey].length;
      const sick = animalTodo(farmMeta, t, today).sick;
      return `<button type="button" class="${t === type ? 'on' : ''}" data-rtab="${t}">${X.em} ${X.name} ${c}/${X.cap}${sick ? ' 💊' : ''}</button>`;
    }).join('');
    const rows = list.map((a, i) => {
      const adult = animalIsAdult(type, a);
      const hp = Math.round(a.health ?? 100);
      const fed = a.lastFed === today;
      const prodDone = (type === 'pig' ? a.lastDig : a.lastProduce) === today;
      const kindTxt = type === 'pig' ? ` · ${esc(kindOf(a.kind).name)}` : '';
      const status = a.sick ? '🤒 Đang ốm · không lớn, không cho sản phẩm'
        : adult ? (prodDone ? `Đã cho ${P.em} hôm nay` : `Sẵn sàng cho ${P.em} ${P.name.toLowerCase()}`)
          : `Lớn ${Math.min(a.feeds || 0, A.adultFeeds)}/${A.adultFeeds} ngày`;
      const hpCol = hp >= 70 ? '#1f7a4d' : hp >= 50 ? '#d97706' : '#dc2626';
      const btns = [];
      if (a.sick || hp < 100) btns.push(`<button type="button" class="btn small" data-treat="${i}">💊 Chữa (2 câu)</button>`);
      if (adult && !a.sick) {
        btns.push(confirmIdx === i
          ? `<button type="button" class="btn small danger" data-butcher="${i}">Xác nhận · +${A.meatQty} ${M.em}</button>`
          : `<button type="button" class="btn small" data-askbutcher="${i}">${M.em} Xuất chuồng</button>`);
      }
      return `<div class="pw-pig">
        <div class="pw-pig-ico">${adult ? A.adultEm : A.em}</div>
        <div class="grow" style="min-width:0">
          <b>${esc(a.name)}</b> <span class="muted small">${kindTxt} · ${fed ? 'đã no hôm nay' : 'đang đói'}</span>
          <div class="muted small">${status}</div>
          ${adult ? '' : `<div class="pw-pbar"><i style="width:${Math.round(((a.feeds || 0) / A.adultFeeds) * 100)}%"></i></div>`}
          <div class="pw-hp"><span>Sức khỏe</span><div class="pw-pbar"><i style="width:${hp}%;background:${hpCol}"></i></div><b style="color:${hpCol}">${hp}</b></div>
          ${btns.length ? `<div class="pw-pig-btns">${btns.join('')}</div>` : ''}
        </div>
      </div>`;
    }).join('');
    const empty = type === 'pig'
      ? 'Chuồng còn trống. Đi lên <b>🐗 Đồi Heo Rừng</b> phía Bắc, đuổi theo một chú heo rồi bấm <b>Bắt</b> và trả lời đúng 1 câu từ vựng.'
      : `Chưa có con nào. Đổi ${A.buyCost} nông sản rau củ quả lấy 1 ${type === 'chicken' ? 'gà con' : 'bê con'} ở nút bên dưới.`;
    const foot = type === 'pig'
      ? `Mỗi ngày bắt tối đa ${MAX_PIG_CATCH_PER_DAY} heo rừng. Heo lớn ủi ra ${P.em} Nấm cục mỗi ngày.`
      : `<button type="button" class="btn primary" id="pwBuyAnimal" ${list.length >= A.cap ? 'disabled' : ''}>🛒 Đổi ${A.buyCost} nông sản lấy 1 ${type === 'chicken' ? 'gà con' : 'bê con'}</button>`;
    sheetEl.hidden = false;
    sheetEl.innerHTML = `
    <div class="pw-sheet" role="dialog" aria-modal="true">
      <div class="pet-modal-head">
        <div>
          <div class="pet-modal-title">🏡 Trang Trại · ${A.em} ${A.name} ${list.length}/${A.cap}</div>
          <div class="muted small">Ăn ${A.food} mỗi ngày · ${A.adultFeeds} ngày thì lớn · lớn rồi cho ${P.em} ${P.name.toLowerCase()} mỗi ngày · bỏ đói thì mất sức khỏe, dưới 50 là ốm</div>
        </div>
        <button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button>
      </div>
      <div class="sg-tabs">${tabs}</div>
      ${type === 'cow' ? `<section class="pw-order"><b>Kho cỏ · ${farmMeta.crops.hay || 0}/${HAY_CAP}</b>
        <span>Đến Đồi cỏ cắt cỏ, đi về phía Bắc tìm bê và dẫn về đây. Bò ăn cỏ trước, thiếu mới ăn rau.</span>
        <button type="button" id="pwVisitHay">Đến Đồi cỏ</button></section>` : ''}
      <div class="pw-pig-list">${rows || `<div class="muted" style="text-align:center;padding:14px 6px">${empty}</div>`}</div>
      <div class="muted small" style="margin-top:10px;text-align:center">${foot}</div>
    </div>`;
    sheetEl.querySelector('#pwSheetX').onclick = closeSheet;
    sheetEl.onclick = (e) => { if (e.target === sheetEl) closeSheet(); };
    const hayBtn = sheetEl.querySelector('#pwVisitHay');
    if (hayBtn) hayBtn.onclick = () => { closeSheet(); TRAVEL.hay(); };
    sheetEl.querySelectorAll('[data-rtab]').forEach((b) => { b.onclick = () => openRanchSheet(b.dataset.rtab); });
    sheetEl.querySelectorAll('[data-askbutcher]').forEach((b) => { b.onclick = () => openRanchSheet(type, Number(b.dataset.askbutcher)); });
    sheetEl.querySelectorAll('[data-butcher]').forEach((b) => {
      b.onclick = async () => {
        const r = butcherAnimal(farmMeta, type, Number(b.dataset.butcher));
        if (!r.ok) return toast(r.reason, 2200);
        await saveFarmMeta();
        if (type === 'pig') syncPenPigs(); else syncPenAnimals();
        syncPlots3d();
        haptic?.(16);
        toast(`${M.em} ${r.name} đã xuất chuồng · +${r.qty} ${M.name} · nấu món ở Bếp`, 3000);
        openRanchSheet(type);
      };
    });
    sheetEl.querySelectorAll('[data-treat]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.treat);
        const name = list[idx]?.name || '';
        openQuizSheet({
          title: `💊 Khám bệnh cho ${name}`, tag: 'Từ vựng', count: 2,
          onFinish: async (okCnt) => {
            if (okCnt >= 1) {
              const r = treatAnimal(farmMeta, type, idx);
              await saveFarmMeta();
              syncPlots3d();
              toast(r.ok ? `💚 ${name} đã khỏe lại (đúng ${okCnt}/2)` : r.reason, 2600);
            } else {
              toast('Chưa đúng câu nào · thử chữa lại nhé', 2200);
            }
            ctxKey = null;
            openRanchSheet(type);
          },
        });
      };
    });
    const buyBtn = sheetEl.querySelector('#pwBuyAnimal');
    if (buyBtn) {
      buyBtn.onclick = async () => {
        const r = buyAnimal(farmMeta, type);
        if (!r.ok) return toast(r.reason, 2600);
        await saveFarmMeta();
        syncPenAnimals();
        syncPlots3d();
        haptic?.(16);
        toast(`${A.em} Chào mừng ${r.animal.name} về trang trại!`, 2600);
        openRanchSheet(type);
      };
    }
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
        await updateMeta('spiritPets', st => {
          const p = st?.slots?.[st.activeIdx];
          if (p && !p.dead) {
            p.mood = Math.min(100, (p.mood || 50) + 15);
            p.affection = Math.min(100, (p.affection || 50) + 15);
          }
        });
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
        const rewardText = await rewardCompanion(mq.petExp);
        await saveFarmMeta();
        haptic?.(20);
        toast(`🎁 Đã nhận +${mq.rewardQty} ${FARM_SEEDS[mq.rewardSeed]?.name || 'hạt giống'} · ${rewardText}`, 3000);
        openHealStation();
      };
    });
  }

  // Nút HUD
  root.querySelector('#pwMeBtn').onclick = () => openPilotSheet();
  root.querySelector('#pwBack').onclick = () => {
    stopPetWorld();
    ctx.goBack?.();
  };
  // Chuyển nhanh chế độ ánh sáng: ☀️ Ban ngày tươi sáng ↔ ✨ Starglade huyền ảo phát sáng
  let worldMode = 'day';
  const applyWorldTheme = (mode) => {
    worldMode = mode;
    const isSg = mode === 'starglade';
    scene.background.setHex(isSg ? SG.sky : DAY.sky);
    scene.fog.color.setHex(isSg ? SG.fog : DAY.fog);
    skyUniforms.uTop.value.setHex(isSg ? SG.skyTop : DAY.skyTop);
    skyUniforms.uHorizon.value.setHex(isSg ? SG.fog : DAY.fog);
    hemi.color.setHex(isSg ? 0x67e8f9 : DAY.hemiSky);
    hemi.groundColor.setHex(isSg ? 0x0f292e : DAY.hemiGround);
    hemi.intensity = isSg ? 0.78 : DAY.hemiI;
    sun.color.setHex(isSg ? 0xa5f3fc : DAY.sun);
    sun.intensity = isSg ? 0.85 : DAY.sunI;
    meadow.retexture(mode);
    paths.retexture(mode);
    terraces.retexture(mode);
    for (const g of grassTufts) g.setMode?.(mode);
    for (const pm of padMats) pm.color.setHex(isSg ? 0x3a4e58 : 0xffffff);
    sgDecor?.setMode(mode);
  };
  const themeBtn = root.querySelector('#pwThemeBtn');
  if (themeBtn) {
    themeBtn.onclick = () => {
      const next = worldMode === 'day' ? 'starglade' : 'day';
      applyWorldTheme(next);
      themeBtn.textContent = next === 'starglade' ? '☀️' : '🌙';
      themeBtn.setAttribute('aria-label', next === 'starglade' ? 'Chuyển sang ban ngày' : 'Chuyển sang Starglade (ban đêm)');
      haptic?.(12);
    };
  }

  // Chế độ góc nhìn Camera (Rộng / Toàn cảnh / Cận cảnh) tối ưu cho màn hình dọc 9:16
  const CAM_PRESETS = [
    { label: '🔭 Rộng',      y: 17.5 * CAM_K, dz: 15.4 * CAM_K, lookZ: 2.0 }, // v1.87.0: gần hơn, nhân vật to rõ như sa bàn
    { label: '🔭 Toàn cảnh', y: 27.5 * CAM_K, dz: 23.5 * CAM_K, lookZ: 2.0 },
    { label: '🔭 Cận cảnh',  y: 13.8 * CAM_K, dz: 11.4 * CAM_K, lookZ: 1.6 },
  ];
  let camIdx = 0;
  const camBtn = root.querySelector('#pwCamBtn');
  if (camBtn) {
    camBtn.onclick = () => {
      camIdx = (camIdx + 1) % CAM_PRESETS.length;
      camBtn.setAttribute('aria-label', `Đổi góc nhìn: ${CAM_PRESETS[camIdx].label.replace('🔭 ', '')}`);
      toast(CAM_PRESETS[camIdx].label, 1200);
      haptic?.(10);
    };
  }
  // ============================================================
  // v1.82.0: ĐI NHANH GIỮA CÁC VÙNG (thanh dưới) — màn mờ 0.3 s rồi đặt nhân vật tại cổng vùng
  // ============================================================
  const fadeEl = root.querySelector('#pwFade');
  const placeHero = (x, z) => {
    heroActor.group.position.set(x, 0, z);
    if (hero3d) hero3d.obj.position.set(x, 0, z);
    if (pet3d) pet3d.obj.position.set(x - 1.5, 0, z + 0.9);
    if (petActor) petActor.group.position.set(x - 1.5, 0, z + 0.9);
    const cp = indoor ? INDOOR_CAM : CAM_PRESETS[camIdx];
    camera.position.set(x, cp.y, z + cp.dz);
  };
  let traveling = false;
  // v1.84.0: đang ở trong nhà → { def, house, bounds, obstacles, spots, exit, dispose }
  let indoor = null;
  const INDOOR_CAM = { y: 10.5 * CAM_K, dz: 9.6 * CAM_K, lookZ: 1.3 };
  async function enterHouse(h) {
    if (inBattle || traveling || indoor) return;
    traveling = true;
    resetJoy();
    fadeEl.classList.add('on');
    await new Promise((r) => setTimeout(r, 300));
    const back = { x: heroActor.group.position.x, z: heroActor.group.position.z };
    indoor = buildRoom(scene, h.room);
    indoor.house = h;
    indoor.back = back; // ra ngoài thì về đúng chỗ đã đứng trước cửa
    placeHero(indoor.entry.x, indoor.entry.z);
    ctxKey = null;
    fadeEl.classList.remove('on');
    traveling = false;
    toast(`${indoor.def.name} · đi tới đồ vật rồi bấm nút tròn`, 2200);
  }
  async function exitHouse() {
    if (!indoor || traveling) return;
    traveling = true;
    resetJoy();
    fadeEl.classList.add('on');
    await new Promise((r) => setTimeout(r, 300));
    const back = indoor.back;
    indoor.dispose();
    indoor = null;
    placeHero(back.x, back.z);
    ctxKey = null;
    fadeEl.classList.remove('on');
    traveling = false;
  }
  function doIndoor(act) {
    if (act === 'sleep') {
      const next = worldMode === 'day' ? 'starglade' : 'day';
      applyWorldTheme(next);
      if (themeBtn) themeBtn.textContent = next === 'starglade' ? '☀️' : '🌙';
      haptic?.(12);
      return toast(next === 'starglade' ? '🌙 Chúc ngủ ngon · trời đã tối' : '☀️ Chào buổi sáng · trời đã sáng', 2200);
    }
    if (act === 'read') {
      return openQuizSheet({
        title: '📖 Đọc sách', tag: 'Từ vựng', count: 3,
        onFinish: async (okCnt) => {
          if (okCnt > 0) {
            const rewardText = await rewardCompanion(okCnt * 6);
            toast(`📖 Đúng ${okCnt}/3 câu · ${rewardText}`, 2400);
          } else {
            toast('📖 Chưa đúng câu nào · đọc lại lần sau nhé', 2200);
          }
          ctxKey = null;
        },
      });
    }
    if (act === 'bag' || act === 'seeds') return openFarmSheet('plots');
    if (act === 'cook') return openFarmSheet('cook');
    if (act === 'ranch') return openRanchSheet();
    return null;
  }
  async function travelTo(x, z, msg) {
    if (inBattle || traveling) return;
    traveling = true;
    resetJoy();
    fadeEl.classList.add('on');
    await new Promise((r) => setTimeout(r, 300));
    if (indoor) { indoor.dispose(); indoor = null; }
    placeHero(x, z);
    ctxKey = null;
    fadeEl.classList.remove('on');
    traveling = false;
    if (msg) toast(msg, 2200);
  }
  const TRAVEL = {
    farm: () => travelTo(FARM_FIELD.x - 5.4, FARM_FIELD.z + 0.6, 'Chạm luống để làm việc · Mở túi hạt để giao rau'),
    northFarm: () => travelTo(NORTH_FIELD.x - 5, NORTH_FIELD.z, 'Ruộng Bắc · Giao rau để mở thêm đất'),
    pasture: () => travelTo(PASTURE.x + 2, PASTURE.z, 'Chuồng Bò · Cho ăn, chăm sóc và vắt sữa'),
    hay: () => travelTo(HAY_FIELD.x, HAY_FIELD.z + 1.2, 'Cắt cỏ rồi đi về phía Bắc để tìm bê'),
    calf: () => travelTo(CALF_FIELD.x, CALF_FIELD.z + 1.4, 'Dùng 1 bó cỏ dụ bê · Trả lời đúng rồi dẫn về chuồng'),
    highland: () => travelTo(0, -66, 'Cao nguyên · Men theo suối và tìm lối lên đỉnh'),
    market: async () => { await travelTo(23, 4.7); openFarmSheet('plots'); },
    ranch: () => travelTo(RANCH_PEN.x + 1.6, -3.2, '🐷 Trang Trại Heo · Đồi Heo Rừng ở ngay phía Bắc'),
    heal: () => travelTo(0, 1.4),
    hunt: () => {
      const curZ = detectGrassZone(heroActor.group.position.x, heroActor.group.position.z);
      if (curZ && !inBattle) return startWildBattle(curZ);
      return travelTo(GRASS_ZONES[0].x + 2, GRASS_ZONES[0].z + 1.5, '🌿 Đi vài bước trong bụi cỏ để gặp Linh Thú');
    },
    pvp: () => travelTo(PVP_GATE.x, PVP_GATE.z - 2.6),
  };
  root.querySelector('#pwAtlas').onclick = () => {
    if (inBattle || busy || traveling) return;
    inBattle = true;
    resetJoy();
    const ranch = farmMeta.ranch;
    const routes = [
      ['highland', 'Cao nguyên', 'Phía Bắc · suối và đỉnh núi'],
      ['ranch', 'Đồi heo', 'Tây · bắt heo rừng'],
      ['heal', 'Trạm làng', 'Giữa làng · chăm thú'],
      ['farm', 'Nông Trại Nắng', 'Đông · 12 luống'],
      ['pasture', 'Chuồng bò', ranch.leadingCalf ? 'Đưa bê về đây' : `${ranch.cows.length}/${ANIMALS.cow.cap} con`],
      ['hay', 'Đồi cỏ', `${farmMeta.crops.hay || 0}/${HAY_CAP} bó đã trữ`],
      ['calf', 'Bãi bê', ranch.leadingCalf ? 'Bê đang đi theo' : ranch.calfDay === dstr() ? 'Mai quay lại' : 'Mang 1 bó cỏ'],
      ['market', 'Chợ làng', farmMeta.deliveryDay === dstr() ? 'Đã giao hôm nay' : 'Đơn 3 rau củ'],
      ['northFarm', 'Ruộng Bắc', farmMeta.fieldRows ? `${farmMeta.fieldRows * 4}/12 luống` : 'Giao rau để mở'],
      ['pvp', 'Đấu trường', 'Phía Nam · PvP'],
    ];
    const hunts = GRASS_ZONES.map(z => {
      const foe = scout(z, activePet?.lv || 3).fighter;
      return [z.id, z.name + ' · ' + z.band, foe.name + ' Lv.' + foe.lv + ' · +' + z.expWin + ' EXP'];
    });
    // Sơ đồ nén đoạn đường dài phía bắc, giữ cùng phép chiếu cho người và bãi săn.
    const mapX = x => Math.max(12, Math.min(308, 160 + x * 4.2));
    const mapY = z => Math.max(12, Math.min(154, z < -18 ? 46 + (z + 18) * .65 : 100 + z * 3));
    const pin = ([id, name], pos, icon) => `<button type="button" class="pw-pin" data-route="${id}" aria-label="${esc(name)}" title="${esc(name)}" style="left:${mapX(pos.x)/3.2}%;top:${mapY(pos.z)/1.66}%">${icon}</button>`;
    const here = heroActor.group.position;
    const tile = ([id, title, subtitle]) => `<button type="button" data-route="${id}"><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></button>`;
    sheetEl.hidden = false;
    sheetEl.innerHTML = `<div class="pw-sheet pw-atlas" role="dialog" aria-modal="true" aria-label="Bản đồ">
      <div class="pet-modal-head"><b>Thảo nguyên · Đi nhanh</b><button type="button" class="icon-btn" id="pwSheetX" aria-label="Đóng">✕</button></div>
      <div class="pw-chart">
        <svg viewBox="0 0 320 166" aria-hidden="true">
          <path fill="#385e48" d="M0 62Q85 -22 172 14T320 32V0H0Z M0 145Q85 114 160 147T320 131V166H0Z"/>
          <path d="M-4 72Q57 103 120 62T213 70T324 60" fill="none" stroke="#76bcc0" stroke-width="7"/>
          <path d="M160 12V139M34 134V112L160 100L290 112V61M160 100L120 77L78 54M160 100L200 75" fill="none" stroke="#e7d6a1" stroke-dasharray="4 3" stroke-width="3"/>
          <text x="12" y="20" fill="#fff4c4" font-size="12">↑ Bắc</text>
        </svg>
        ${pin(routes[0], {x:0,z:-66}, '⛰️')}${pin(routes[3], FARM_FIELD, '🌱')}${pin(routes[4], PASTURE, '🐄')}${pin(routes[5], HAY_FIELD, '🌾')}
        ${GRASS_ZONES.map((z,i) => pin(hunts[i], z, z.em)).join('')}
        <i aria-label="Vị trí của bạn" style="left:${mapX(here.x)/3.2}%;top:${mapY(here.z)/1.66}%"></i>
      </div>
      <h3>Điểm đến · 🔴 Bạn đang ở đây</h3>
      <div class="pw-route-grid">${routes.map(tile).join('')}</div>
      <h3>Bãi săn · EXP cơ bản</h3>
      <div class="pw-zones">${hunts.map(tile).join('')}</div>
    </div>`;
    sheetEl.querySelector('#pwSheetX').onclick = closeSheet;
    sheetEl.onclick = e => { if (e.target === sheetEl) closeSheet(); };
    sheetEl.querySelectorAll('[data-route]').forEach(b => b.onclick = () => {
      const id = b.dataset.route;
      closeSheet();
      const zone = GRASS_ZONES.find(z => z.id === id);
      if (zone) return travelTo(zone.x, zone.z + 1, zone.name + ' · ' + zone.band);
      TRAVEL[id]();
    });
  };
  const openPvp = () => {
    if (inBattle) return;
    stopPetWorld();
    ctx.onOpenPvp?.();
  };
  root.querySelectorAll('.pw-dock-btn').forEach((b) => {
    b.onclick = () => { haptic?.(10); TRAVEL[b.dataset.region]?.(); };
  });
  root.querySelector('#pwSeedPill').onclick = () => openFarmSheet('plots');

  // ============================================================
  // NÚT HÀNH ĐỘNG THEO CHỖ ĐANG ĐỨNG + DÒNG CHỮ KHU VỰC
  // ============================================================
  const ctxBtn = root.querySelector('#pwCtxBtn');
  const ctxIcEl = root.querySelector('#pwCtxIc');
  const ctxTEl = root.querySelector('#pwCtxT');
  const dockBtns = [...root.querySelectorAll('.pw-dock-btn')];
  let ctxKey = null;
  let ctxAct = null;
  let ctxCheckAt = 0;
  let ringTarget = null; // { x, z, s }
  let workUntil = 0;
  let busy = false;

  const pickSeed = () => {
    if ((farmMeta.seeds[farmMeta.selSeed] || 0) > 0) return farmMeta.selSeed;
    return FIELD_SEED_IDS.find((id) => (farmMeta.seeds[id] || 0) > 0) || null;
  };
  // Quay người về phía luống + vung tay làm việc 0.45 s
  async function heroWork(x, z) {
    const hx = heroActor.group.position.x;
    const hz = heroActor.group.position.z;
    heroYaw = Math.atan2(x - hx, z - hz);
    if (hero3d) { hero3d.obj.rotation.y = heroYaw; hero3d.play('Work'); }
    workUntil = performance.now() + 450;
    await new Promise((r) => setTimeout(r, 450));
  }
  const runAction = (fn) => async () => {
    if (busy) return;
    busy = true;
    try { await fn(); } finally { busy = false; ctxKey = null; }
  };

  const fieldNear = (pos) => [FARM_FIELD, NORTH_FIELD].find(f =>
    Math.abs(pos.x - f.x) < 6 && Math.abs(pos.z - f.z) < 4.5);
  const ray = new THREE.Raycaster();
  const plotPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);
  canvas.addEventListener('click', e => {
    if (busy || inBattle || traveling || indoor) return;
    const field = fieldNear(heroActor.group.position);
    if (!field) return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - b.left) * 2 / b.width - 1, y: 1 - (e.clientY - b.top) * 2 / b.height }, camera);
    const p = ray.ray.intersectPlane(plotPlane, new THREE.Vector3());
    if (!p || fieldNear(p) !== field) return;
    const idx = plotVisuals.findIndex(v => v.group.visible && Math.abs(v.x - p.x) < 1.1 && Math.abs(v.z - p.z) < 1.1);
    if (idx >= 0) runAction(() => doPlot(idx, nextPlotStep(farmMeta.plots[idx])))();
  });

  async function doPlot(idx, step) {
    const pv = plotVisuals[idx];
    if (step === 'till') {
      await heroWork(pv.x, pv.z);
      const r = tillPlot(farmMeta, idx);
      if (!r.ok) return toast(r.reason, 2000);
      burst(pv.x, pv.z, 0x7a4f2e, 16);
    } else if (step === 'sow') {
      const seedId = pickSeed();
      if (!seedId) return toast('Hết hạt giống. Thắng trận ở Bụi Cỏ để nhận thêm hạt!', 2600);
      await heroWork(pv.x, pv.z);
      const r = sowPlot(farmMeta, idx, seedId, { slots: (await getPetState()).slots });
      if (!r.ok) return toast(r.reason, 2200);
      burst(pv.x, pv.z, 0xf3e1b6, 8, 1.8);
      if (r.sprouted) toast('🌱 Đất đã tưới hôm nay · hạt nảy mầm ngay', 1800);
    } else if (step === 'water') {
      await heroWork(pv.x, pv.z);
      const wet = waterRow(farmMeta, idx);
      for (const i of wet) burst(plotVisuals[i].x, plotVisuals[i].z, 0x60a5fa, 12, 2.2);
      toast(`💧 Đã tưới ${wet.length} luống cùng hàng · ẩm tới hết hôm nay`, 2200);
    } else if (step === 'pest') {
      await heroWork(pv.x, pv.z);
      const r = catchBugs(farmMeta, idx);
      if (!r.ok) return toast(r.reason, 2000);
      burst(pv.x, pv.z, 0x65a30d, 14, 2.4);
      toast(`🐛 Bắt được ${r.n} con sâu · cây lớn tiếp · sâu để dành cho gà ăn`, 2400);
    } else if (step === 'boost') {
      return boostPlotQuiz(idx);
    } else if (step === 'harvest') {
      await heroWork(pv.x, pv.z);
      const r = harvestPlot(farmMeta, idx, { slots: (await getPetState()).slots });
      if (!r.ok) return toast(r.reason, 2000);
      const rewardText = await rewardCompanion(r.petExp);
      burst(pv.x, pv.z, 0xfacc15, 16, 3.6);
      toast(`${cropInfo(r.seedId).em} +${r.qty}${r.doubled ? ' (x2 nhờ hệ Thảo)' : ''} · ${rewardText}`, 2600);
    }
    await saveFarmMeta();
    syncPlots3d();
    haptic?.(12);
  }

  async function collectHay() {
    await heroWork(HAY_FIELD.x, HAY_FIELD.z);
    const result = cutHay(farmMeta);
    if (!result.ok) return toast(result.reason);
    await saveFarmMeta();
    burst(HAY_FIELD.x, HAY_FIELD.z, 0xe8be60);
    toast(`+${result.qty} bó cỏ · Bê ở phía Bắc · Cỏ mọc lại sau 5 phút`, 2600);
  }
  function catchCalf() {
    if (!farmMeta.crops.hay) return toast('Xuống Đồi cỏ phía Nam cắt cỏ trước nhé.');
    return openQuizSheet({
      title: 'Dụ bê bằng 1 bó cỏ', tag: 'Trả lời đúng để dẫn bê', count: 1,
      onFinish: async correct => {
        if (!correct) return toast('Bê còn dè chừng. Thử lại nhé, bạn vẫn giữ cỏ.');
        if (!lureCalf(farmMeta, dstr())) return toast('Kiểm tra chỗ trống và cỏ trong kho.');
        await saveFarmMeta();
        toast('Bê đi theo bạn · Mở Bản đồ → Chuồng bò để đưa bê về.', 3900);
      },
    });
  }
  async function bringCalfHome() {
    const calf = settleCalf(farmMeta, dstr());
    if (!calf) return;
    syncPenAnimals();
    syncPlots3d();
    await saveFarmMeta();
    toast(`Bê ${calf.name} đã về chuồng · Cho ăn mỗi ngày để lớn nhé!`, 3300);
  }

  function tryCatchPig(p) {
    const can = canCatchPig(farmMeta);
    if (!can.ok) { toast(can.reason, 2400); return; }
    p.stun = 999;
    openQuizSheet({
      title: '🐷 Bắt heo rừng', tag: 'Trả lời đúng để bắt', count: 1,
      onFinish: async (okCnt) => {
        if (okCnt >= 1) {
          const r = catchPig(farmMeta, p.kind);
          if (!r.ok) { p.stun = 0; return toast(r.reason, 2200); }
          scene.remove(p.model.obj);
          wildPigs.splice(wildPigs.indexOf(p), 1);
          await saveFarmMeta();
          syncPenPigs();
          syncPlots3d();
          burst(p.x, p.z, 0xf9a8d4, 16, 3);
          toast(`🐷 Bắt được ${r.pig.name}! Đã đưa về chuồng ở Trang Trại Heo`, 2800);
        } else {
          p.stun = 0;
          p.bolt = 1.6;
          toast('Heo vùng chạy mất! Đuổi theo rồi thử lại nhé', 2200);
        }
        ctxKey = null;
      },
    });
  }

  // v1.85.0: Vườn cây ăn trái — trồng · tưới hằng ngày · hái quả
  async function doOrchard(slot, step, seedId) {
    const ov = orchardVis[slot];
    const today = dstr();
    await heroWork(ov.x, ov.z);
    if (step === 'plant') {
      const r = plantTree(farmMeta, slot, seedId, today);
      if (!r.ok) return toast(r.reason, 2200);
      burst(ov.x, ov.z, 0x7a4f2e, 14, 2);
      toast(`🌱 Đã trồng ${FARM_SEEDS[seedId].name} · tưới mỗi ngày, ${FARM_SEEDS[seedId].growDays} ngày sau ra quả`, 2800);
    } else if (step === 'water') {
      const r = waterTree(farmMeta, slot, today);
      if (!r.ok) return toast(r.reason, 2000);
      burst(ov.x, ov.z, 0x60a5fa, 18, 2.6);
      toast(r.fruiting ? (r.grewUp ? '🌳 Cây đã trưởng thành và ra quả · hái thôi!' : '💧 Đã tưới · cây ra quả rồi, hái thôi!') : `💧 Đã tưới · còn ${r.left} ngày nữa cây ra quả`, 2600);
    } else if (step === 'pick') {
      const r = pickFruit(farmMeta, slot, today);
      if (!r.ok) return toast(r.reason, 2200);
      const rewardText = await rewardCompanion(r.petExp);
      burst(ov.x, ov.z, 0xfacc15, 16, 3.4);
      toast(`${cropInfo(r.fruit).em} +${r.qty} ${cropInfo(r.fruit).name} · ${rewardText}`, 2600);
    }
    await saveFarmMeta();
    syncOrchard();
    syncPlots3d();
    haptic?.(12);
  }

  // v1.85.0: Chuồng gà / đồng cỏ bò — cho ăn cả đàn · nhặt trứng / vắt sữa
  async function doAnimals(type, kind) {
    const A = ANIMALS[type];
    const today = dstr();
    const list = farmMeta.ranch[A.listKey];
    const area = type === 'chicken' ? COOP : PASTURE;
    let n = 0; let grew = 0;
    if (kind === 'feed') {
      list.forEach((_, i) => { const r = feedAnimal(farmMeta, type, i, today); if (r.ok) { n++; if (r.grewUp) grew++; } });
      burst(area.x, area.z, type === 'chicken' ? 0xfacc15 : 0x65a30d, 14, 2);
      toast(n ? `${A.em} Đã cho ${n} con ăn${grew ? ` · ${grew} con đã lớn!` : ''}` : `Chưa đủ ${A.food} để cho ăn.`, 2600);
    } else if (kind === 'collect') {
      list.forEach((_, i) => { if (collectProduct(farmMeta, type, i, today).ok) n++; });
      const P = cropInfo(A.product);
      burst(area.x, area.z, 0xfef3c7, 14, 2.6);
      toast(`${P.em} +${n} ${P.name} · dùng nấu món ở Bếp`, 2400);
    }
    await saveFarmMeta();
    if (grew) syncPenAnimals();
    syncPlots3d();
    haptic?.(12);
  }

  async function doRanch(kind) {
    const today = dstr();
    if (kind === 'dig') {
      let n = 0;
      farmMeta.ranch.pigs.forEach((_, i) => { if (digTruffle(farmMeta, i, today).ok) n++; });
      for (const pp of penPigs) burst(pp.model.obj.position.x, pp.model.obj.position.z, 0x8b5a2b, 6, 2);
      toast(`🌰 Heo ủi đất tìm được ${n} Nấm cục! Nấu Súp Nấm Cục ở Bàn Chế Biến`, 2600);
    } else if (kind === 'feed') {
      let n = 0; let grew = 0;
      farmMeta.ranch.pigs.forEach((_, i) => { const r = feedPig(farmMeta, i, today); if (r.ok) { n++; if (r.grewUp) grew++; } });
      toast(n ? `🥕 Đã cho ${n} con ăn${grew ? ` · ${grew} con đã lớn!` : ''}` : 'Không đủ rau củ để cho ăn.', 2600);
    }
    await saveFarmMeta();
    syncPenPigs();
    syncPlots3d();
    haptic?.(12);
  }

  const inRect = (x, z, cx, cz, hw, hd) => Math.abs(x - cx) <= hw && Math.abs(z - cz) <= hd;
  function regionOf(x, z) {
    if (x > 20) return 'farm';
    if (x < -20) return 'ranch';
    return 'village';
  }
  function updateContext(x, z) {
    if (indoor) return updateIndoorContext(x, z);
    const now = Date.now();
    const zone = detectGrassZone(x, z);
    const region = regionOf(x, z);
    let key = `none:${region}`; let ic = ''; let label = ''; let act = null; let dockOn = region === 'village' ? '' : region;
    let banner = region === 'farm' ? '🌾 Chạm luống · Mở túi hạt để giao rau và mở đất'
      : region === 'ranch' ? '🐷 Trang Trại Heo · Bắt heo ở Đồi Heo Rừng, nuôi trong chuồng'
        : '🏡 Làng Thảo Nguyên · Đông: Nông trại · Tây: Trang trại heo';
    ringTarget = null;

    // Luống gần nhất trên ruộng
    let plotIdx = -1; let plotD = 1.5;
    if (region === 'farm') {
      plotVisuals.forEach((pv, i) => { if (!pv.group.visible) return; const d = Math.hypot(x - pv.x, z - pv.z); if (d < plotD) { plotD = d; plotIdx = i; } });
    }
    // Heo rừng gần nhất
    let pig = null; let pigD = 2.0;
    for (const p of wildPigs) { const d = Math.hypot(x - p.x, z - p.z); if (d < pigD) { pigD = d; pig = p; } }
    const inField = Math.hypot(x - PIG_FIELD.x, z - PIG_FIELD.z) < PIG_FIELD.r + 1;
    const nearPen = inRect(x, z, RANCH_PEN.x, RANCH_PEN.z, RANCH_PEN.hw + 0.4, RANCH_PEN.hd + 0.4)
      || Math.hypot(x - RANCH_PEN.x, z - (RANCH_PEN.z - RANCH_PEN.hd)) < 2.2;
    // v1.85.0: hố cây ăn trái gần nhất · chuồng gà · đồng cỏ bò
    let treeIdx = -1; let treeD = 2.1;
    orchardVis.forEach((ov, i) => { const d = Math.hypot(x - ov.x, z - ov.z); if (d < treeD) { treeD = d; treeIdx = i; } });
    const penType = inRect(x, z, COOP.x, COOP.z, COOP.hw + 1.3, COOP.hd + 1.3) ? 'chicken'
      : inRect(x, z, PASTURE.x, PASTURE.z, PASTURE.hw + 1.3, PASTURE.hd + 1.3) ? 'cow' : null;

    if (zone) {
      key = `hunt:${zone.id}`; ic = '🌿'; label = 'Tìm thú'; dockOn = 'hunt';
      banner = `${zone.em} ${zone.name} (${zone.band}) · Đang rình Linh Thú hoang dã…`;
      act = () => startWildBattle(zone);
    } else if (Math.hypot(x - HAY_FIELD.x, z - HAY_FIELD.z) < 2.2) {
      const remaining = farmMeta.ranch.hayAt - now;
      key = 'hay:' + (remaining > 0);
      banner = `Đồi cỏ · Kho ${farmMeta.crops.hay || 0}/${HAY_CAP} · ${remaining > 0 ? 'Mọc lại sau ' + fmtLeft(remaining) : 'Bãi bê ở phía Bắc'}`;
      if (remaining <= 0) { ic = '🌾'; label = 'Cắt cỏ'; act = runAction(collectHay); }
    } else if (Math.hypot(x - CALF_FIELD.x, z - CALF_FIELD.z) < 2.4) {
      key = 'calf:' + stray.obj.visible + farmMeta.ranch.leadingCalf;
      if (farmMeta.ranch.leadingCalf) banner = 'Bê đang theo bạn · Đi về Chuồng bò';
      else if (!stray.obj.visible) banner = 'Bãi bê · Đã bắt hôm nay hoặc chuồng đầy';
      else {
        banner = 'Bãi bê · Dùng 1 bó cỏ và trả lời đúng 1 câu';
        ic = '🐮'; label = 'Dụ bê'; act = catchCalf;
      }
    } else if (penType === 'cow' && farmMeta.ranch.leadingCalf) {
      key = 'bring-calf'; banner = 'Đã tới chuồng · Đưa bê vào đàn';
      ic = '🐄'; label = 'Nhập đàn'; act = runAction(bringCalfHome);
    } else if (plotIdx >= 0) {
      const pl = farmMeta.plots[plotIdx];
      const st = plotStatus(pl, now);
      const step = nextPlotStep(pl, now);
      const pv = plotVisuals[plotIdx];
      ringTarget = { x: pv.x, z: pv.z, s: 1 };
      const seedId = pickSeed();
      const L = {
        till: ['⛏️', 'Cuốc đất', `Luống ${plotIdx + 1} · Cỏ mọc — cuốc đất để gieo hạt`],
        sow: ['🌱', seedId ? `Gieo ${cropInfo(seedId).em}` : 'Hết hạt', seedId ? `Luống ${plotIdx + 1} · Đất tơi — gieo ${FARM_SEEDS[seedId].name} (còn ${farmMeta.seeds[seedId]}) · chạm 🌱 trên cùng để đổi hạt` : 'Hết hạt giống · thắng trận ở Bụi Cỏ để nhận thêm'],
        water: ['💧', 'Tưới hàng', st.state === 'dry' ? `Luống ${plotIdx + 1} · Đã gieo — tưới nước để cây bắt đầu lớn` : `${st.seed?.em || ''} Luống ${plotIdx + 1} · Đất khô, cây ngừng lớn — tưới nước (mỗi ngày 1 lần)`],
        pest: ['🐛', 'Bắt sâu', `${st.seed?.em || ''} Luống ${plotIdx + 1} · ${st.bugs} con sâu đang ăn lá, cây ngừng lớn — bắt sâu ngay!`],
        boost: ['📖', 'Bón phân', st.seed ? `${st.seed.em} ${CROP_STAGES[st.stage]} · chín sau ${fmtLeft(st.leftMs)} · đất ẩm tới hết hôm nay · bón phân (2 câu) để lớn nhanh` : ''],
        harvest: ['🧺', 'Thu', st.seed ? `${st.seed.em} Luống ${plotIdx + 1} đã chín · thu hoạch!` : ''],
      }[step];
      key = `plot:${plotIdx}:${step}:${seedId}`; ic = L[0]; label = L[1]; banner = L[2];
      act = runAction(() => doPlot(plotIdx, step));
    } else if (treeIdx >= 0) {
      const today = dstr();
      const t = farmMeta.orchard[treeIdx];
      const st = treeStatus(t, today);
      const step = nextTreeStep(t, today);
      const ov = orchardVis[treeIdx];
      ringTarget = { x: ov.x, z: ov.z, s: 1.1 };
      dockOn = 'farm';
      if (step === 'plant') {
        const sid = TREE_SEED_IDS.find((id) => (farmMeta.seeds[id] || 0) > 0);
        key = `tree:${treeIdx}:plant:${sid}`;
        if (sid) { ic = FARM_SEEDS[sid].em; label = 'Trồng cây'; banner = `🕳️ Hố ${treeIdx + 1} · trồng ${FARM_SEEDS[sid].name} (còn ${farmMeta.seeds[sid]})`; act = runAction(() => doOrchard(treeIdx, 'plant', sid)); }
        else banner = `🕳️ Hố ${treeIdx + 1} trống · cần cây giống 🍎🍊🥭 (thắng trận ở Rừng Sương Mù / Đỉnh Bão Tố)`;
      } else {
        const name = `${st.seed.em} ${st.seed.crop}`;
        key = `tree:${treeIdx}:${step}`;
        if (step === 'pick') { ic = '🧺'; label = 'Hái quả'; banner = `${name} trĩu quả · hái thôi!`; act = runAction(() => doOrchard(treeIdx, 'pick')); }
        else if (step === 'water') { ic = '💧'; label = 'Tưới cây'; banner = st.stage < 2 ? `${name} · ${TREE_STAGES[st.stage]} · tưới thêm ${st.need - st.days} ngày nữa là ra quả` : `${name} · tưới hôm nay để cây ra quả`; act = runAction(() => doOrchard(treeIdx, 'water')); }
        else banner = st.stage < 2 ? `${name} · ${TREE_STAGES[st.stage]} · đã tưới hôm nay, mai tưới tiếp (${st.days}/${st.need} ngày)` : `${name} · đã hái hôm nay, mai tưới để ra lứa mới`;
      }
    } else if (penType) {
      const A = ANIMALS[penType];
      const td = animalTodo(farmMeta, penType, dstr());
      dockOn = 'ranch';
      const place = penType === 'chicken' ? '🐔 Chuồng Gà' : '🐄 Chuồng Bò';
      if (td.sick) { key = `pen2:${penType}:sick`; ic = '💊'; label = 'Chữa bệnh'; banner = `${place} · ${td.sick} con đang ốm — khám & chữa bằng câu từ vựng`; act = () => openRanchSheet(penType); }
      else if (td.ready) { key = `pen2:${penType}:collect`; ic = cropInfo(A.product).em; label = A.productVerb; banner = `${place} · ${td.ready} con có ${cropInfo(A.product).name.toLowerCase()}`; act = runAction(() => doAnimals(penType, 'collect')); }
      else if (td.canFeed) { key = `pen2:${penType}:feed`; ic = penType === 'chicken' ? '🌽' : '🥬'; label = 'Cho ăn'; banner = `${place} · ${td.hungry} con đang đói · ăn ${A.food}`; act = runAction(() => doAnimals(penType, 'feed')); }
      else if (!td.count) { key = `pen2:${penType}:buy`; ic = '🛒'; label = 'Con giống'; banner = `${place} trống · đổi ${A.buyCost} nông sản lấy 1 ${penType === 'chicken' ? 'gà con' : 'bê con'}`; act = () => openRanchSheet(penType); }
      else { key = `pen2:${penType}:view`; ic = A.em; label = 'Xem chuồng'; banner = `${place} ${td.count}/${A.cap} · ${td.hungry ? `cần ${A.food} để cho ăn` : 'đã no hôm nay'}`; act = () => openRanchSheet(penType); }
    } else if (Math.hypot(x - COOK_SPOT.x, z - COOK_SPOT.z) < 3) {
      key = 'cook'; ic = '🍳'; label = 'Nấu ăn';
      banner = '🍳 Bàn Chế Biến · Nấu rau và nấm cục thành đồ ăn Linh Thú';
      act = () => openFarmSheet('cook');
    } else if (pig) {
      ringTarget = { x: pig.x, z: pig.z, s: 0.8 };
      key = 'pig'; ic = '🐷'; label = 'Bắt'; dockOn = 'ranch';
      banner = `🐗 Áp sát rồi! Bấm Bắt và trả lời đúng 1 câu · chuồng ${farmMeta.ranch.pigs.length}/${RANCH_CAP}`;
      act = () => tryCatchPig(pig);
    } else if (inField) {
      dockOn = 'ranch';
      key = 'field';
      banner = wildPigs.length
        ? `🐗 Đồi Heo Rừng · Còn ${wildPigs.length} con · đuổi dồn heo vào góc để áp sát`
        : '🐗 Hôm nay đã bắt đủ heo · mai heo rừng lại về';
    } else if (nearPen) {
      const todo = ranchTodo(farmMeta, dstr());
      const pigSick = animalTodo(farmMeta, 'pig', dstr()).sick;
      dockOn = 'ranch';
      if (pigSick) { key = `pen:sick:${pigSick}`; ic = '💊'; label = 'Chữa bệnh'; banner = `🐷 ${pigSick} con heo đang ốm — khám & chữa bằng câu từ vựng`; act = () => openRanchSheet('pig'); }
      else if (todo.dig > 0) { key = `pen:dig:${todo.dig}`; ic = '🌰'; label = `Nhặt nấm`; banner = `🌰 ${todo.dig} con heo lớn đã ủi ra Nấm cục`; act = runAction(() => doRanch('dig')); }
      else if (todo.canFeed) { key = `pen:feed:${todo.hungry}`; ic = '🥕'; label = 'Cho ăn'; banner = `🐷 ${todo.hungry} con đang đói · mỗi con ăn 1 rau củ`; act = runAction(() => doRanch('feed')); }
      else { key = 'pen:view'; ic = '🐷'; label = 'Chuồng'; act = () => openRanchSheet('pig'); banner = farmMeta.ranch.pigs.length ? `🐷 Chuồng ${farmMeta.ranch.pigs.length}/${RANCH_CAP} · ${todo.hungry ? 'cần rau củ để cho ăn' : 'heo đã no hôm nay'}` : '🐷 Chuồng trống · lên Đồi Heo Rừng phía Bắc để bắt heo'; act = () => openRanchSheet(); }
    } else if (houseAt(x, z) && !(Math.hypot(x, z + 1.2) < 3.8)) {
      const h = houseAt(x, z);
      ringTarget = { x: h.x, z: h.z, s: 2.2 };
      key = `house:${h.id}`; ic = '🚪'; label = 'Vào nhà';
      banner = `${h.name} · bấm Vào nhà`;
      act = () => enterHouse(h);
    } else if (Math.hypot(x, z + 1.2) < 3.8) {
      key = 'heal'; ic = '💖'; label = 'Khám'; dockOn = 'heal';
      banner = '🏥 Trạm Linh Thú · Khám cho Linh Thú, nhận nhiệm vụ Thảo Nguyên';
      act = () => openHealStation();
    } else if (Math.hypot(x - PVP_GATE.x, z - (PVP_GATE.z - 0.8)) < 3.4) {
      key = 'pvp'; ic = '⚔️'; label = 'Đấu'; dockOn = 'pvp';
      banner = '⚔️ Cổng Đấu · Thách đấu Linh Thú với bạn bè';
      act = openPvp;
    } else if (z < -27.5 && !indoor) {
      const NH = northHL(), pk = NH && NH.peakAt(-z, x);
      key = pk ? `peak:${pk.name}` : 'north';
      banner = pk ? `⛰️ ${pk.name} · ngắm toàn cảnh Thảo Nguyên` : z < -64 ? '⛰️ Cao nguyên phía Bắc · theo bậc thang đá lên đỉnh, qua sông bằng bãi đá' : '🪜 Bậc vách đất · leo cầu thang đá lên cao nguyên phía Bắc';
    }
    if (farmMeta.ranch.leadingCalf && penType !== 'cow' && !zone) banner = '🐮 Bê đang theo bạn · Bản đồ → Chuồng bò';
    ctxAct = act;
    zoneBanner.textContent = banner;
    for (const b of dockBtns) b.classList.toggle('on', b.dataset.region === dockOn);
    if (key === ctxKey) return;
    ctxKey = key;
    ctxBtn.hidden = !act;
    if (act) {
      ctxIcEl.textContent = ic;
      ctxTEl.textContent = label;
      ctxBtn.classList.remove('pop'); void ctxBtn.offsetWidth; ctxBtn.classList.add('pop');
    }
  }
  function updateIndoorContext(x, z) {
    let key = `in:${indoor.house.id}`; let ic = ''; let label = ''; let act = null;
    let banner = `${indoor.def.name} · Đi xuống thảm cửa để ra ngoài`;
    ringTarget = null;
    let best = null; let bd = Infinity;
    for (const sp of indoor.spots) { const d = Math.hypot(x - sp.x, z - sp.z); if (d < sp.r && d < bd) { bd = d; best = sp; } }
    if (best) {
      ringTarget = { x: best.x, z: best.z, s: 1.2 };
      key = `in:${indoor.house.id}:${best.act}:${best.x}`; ic = best.ic; label = best.label; banner = best.hint;
      act = () => doIndoor(best.act);
    } else if (Math.hypot(x - indoor.exit.x, z - indoor.exit.z) < indoor.exit.r + 0.6) {
      key = `in:${indoor.house.id}:exit`; ic = '🚪'; label = 'Ra ngoài'; banner = `${indoor.def.name} · bấm Ra ngoài để về làng`;
      act = () => exitHouse();
    }
    ctxAct = act;
    zoneBanner.textContent = banner;
    for (const b of dockBtns) b.classList.remove('on');
    if (key === ctxKey) return;
    ctxKey = key;
    ctxBtn.hidden = !act;
    if (act) {
      ctxIcEl.textContent = ic;
      ctxTEl.textContent = label;
      ctxBtn.classList.remove('pop'); void ctxBtn.offsetWidth; ctxBtn.classList.add('pop');
    }
  }
  ctxBtn.onclick = () => { if (!inBattle && !busy && ctxAct) { haptic?.(14); ctxAct(); } };

  // Biển tên: chỉ hiện trong ~15 m quanh nhân vật, mờ dần ở rìa, không đè nhau, không nằm dưới thanh HUD
  const _lv = new THREE.Vector3();
  function updateLabels(dt) {
    const hx = heroActor.group.position.x;
    const hz = heroActor.group.position.z;
    const taken = [];
    const order = labels.map((sp) => ({ sp, d: Math.hypot(sp.position.x - hx, sp.position.z - hz) }))
      .sort((a, b) => a.d - b.d);
    for (const { sp, d } of order) {
      let want = d < 12 ? 1 : d < 15 ? (15 - d) / 3 : 0;
      if (want > 0) {
        _lv.copy(sp.position).project(camera);
        const cx = ((_lv.x + 1) / 2) * viewW;
        const cy = ((1 - _lv.y) / 2) * viewH;
        const h = sp.userData.label.px;
        const w = h * sp.userData.label.aspect;
        const r = { l: cx - w / 2 - 4, r: cx + w / 2 + 4, t: cy - h / 2 - 3, b: cy + h / 2 + 3 };
        if (_lv.z > 1 || cy < 96 || cy > viewH - 200 || r.l < 2 || r.r > viewW - 2) want = 0;
        else if (taken.some((o) => r.l < o.r && r.r > o.l && r.t < o.b && r.b > o.t)) want = 0;
        else taken.push(r);
      }
      const L = sp.userData.label;
      L.alpha += (want - L.alpha) * Math.min(1, dt * 8);
      sp.material.opacity = L.alpha;
      sp.visible = L.alpha > 0.02;
    }
  }

  // ============================================================
  // VÒNG LẶP 60FPS (DI CHUYỂN + LINH THÚ CHẠY THEO + CỎ RUNG GIÓ)
  // ============================================================
  let rafId = 0;
  let lastT = performance.now();
  let walkPhase = 0;
  let plotSyncAt = 0;
  let stopped = false;

  const SPEED = 7.4;
  const BOUNDS = WORLD_BOUNDS;

  let frameNo = 0;
  let sunCx = Infinity; let sunCz = Infinity;
  function loop(now) {
    if (stopped) return;
    rafId = requestAnimationFrame(loop);
    if (frameNo === 2) gameLoader.done(); // màn tải tắt khi cảnh đã vẽ vài khung
    fpsGuard.tick(now);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    // v1.83.0: màn đấu che kín bản đồ → không vẽ 3D để máy dành sức cho trận đấu
    if (inBattle && !battleEl.hidden && !arena.active) return;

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
        const B = indoor ? indoor.bounds : BOUNDS;
        const ox = heroActor.group.position.x, oz = heroActor.group.position.z;
        let tx = Math.max(B.minX, Math.min(B.maxX, ox + nx));
        // v3.15.0: phía bắc mở lên cao nguyên (trong dải x của NORTH)
        const minZ = !indoor && Math.abs(tx) < NORTH.maxX ? NORTH.minZ : B.minZ;
        let tz = Math.max(minZ, Math.min(B.maxZ, oz + nz));
        // Va chạm mềm với vật cản
        for (const o of (indoor ? indoor.obstacles : obstacles)) {
          const dx = tx - o.x; const dz = tz - o.z;
          const d = Math.hypot(dx, dz);
          if (d < o.r + 0.7 && d > 0.001) {
            tx = o.x + (dx / d) * (o.r + 0.7);
            tz = o.z + (dz / d) * (o.r + 0.7);
          }
        }
        // vách đất chỉ qua bằng cầu thang; trên cao nguyên không lội sông, không leo vách dốc
        if (!indoor && !canWalk(ox, oz, tx, tz)) {
          if (canWalk(ox, oz, tx, oz)) tz = oz; else if (canWalk(ox, oz, ox, tz)) tx = ox; else { tx = ox; tz = oz; }
        }
        const moved = Math.hypot(tx - heroActor.group.position.x, tz - heroActor.group.position.z);
        heroActor.group.position.x = tx;
        heroActor.group.position.z = tz;
        heroActor.setFlip(nx);
        walkPhase += dt * 11;
        heroActor.sprite.position.y = heroActor.size * 0.48 + Math.abs(Math.sin(walkPhase)) * 0.24;

        // Cập nhật vị trí, xoay hướng & hoạt ảnh tay chân chạy mượt cho Chiến binh Low-Poly 3D
        if (hero3d) {
          hero3d.obj.position.set(tx, indoor ? 0 : walkHeight(tx, tz), tz);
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
          grassDist += moved;
          if (grassDist >= 4.4) {
            grassDist = 0;
            startWildBattle(z);
          }
        }
      } else {
        heroActor.sprite.position.y += (heroActor.size * 0.48 - heroActor.sprite.position.y) * Math.min(1, dt * 10);
        if (hero3d) hero3d.play(performance.now() < workUntil ? 'Work' : 'Idle');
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
            petActor.group.position.set(curPos.x, indoor ? 0 : walkHeight(curPos.x, curPos.z), curPos.z);
            petActor.setFlip(dx);
            petActor.sprite.position.y = petActor.size * 0.48 + Math.abs(Math.sin(now * 0.013)) * 0.26;
          }
        } else if (petActor) {
          petActor.sprite.position.y = petActor.size * 0.48 + Math.sin(now * 0.004) * 0.07;
        }
        if (pet3d) { pet3d.obj.position.y = indoor ? 0 : walkHeight(curPos.x, curPos.z); pet3d.update(dt, petMoving); }
      }
      // độ cao nhân vật theo địa hình (bậc vách, cao nguyên)
      if (!indoor) heroActor.group.position.y = walkHeight(heroActor.group.position.x, heroActor.group.position.z);
      else heroActor.group.position.y = 0;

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

      // Heo rừng: đi lang thang, thấy người lại gần thì chạy trốn (chậm hơn người) trong phạm vi Đồi Heo Rừng
      for (const p of wildPigs) {
        const dxh = p.x - heroActor.group.position.x;
        const dzh = p.z - heroActor.group.position.z;
        const dh = Math.hypot(dxh, dzh);
        let vx = 0; let vz = 0; let spd = 0;
        if (p.stun > 0) {
          p.stun -= dt;
        } else if (p.bolt > 0 || dh < 5.2) {
          p.bolt = Math.max(0, p.bolt - dt);
          spd = p.bolt > 0 ? 8.2 : 4.5;
          const wob = Math.sin(now * 0.004 + p.x) * 0.55;
          vx = dxh / (dh || 1) + wob * (dzh / (dh || 1));
          vz = dzh / (dh || 1) - wob * (dxh / (dh || 1));
        } else {
          p.wait -= dt;
          if (p.wait <= 0) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * PIG_FIELD.r * 0.8;
            p.tx = PIG_FIELD.x + Math.cos(a) * r; p.tz = PIG_FIELD.z + Math.sin(a) * r;
            p.wait = 2.5 + Math.random() * 3;
          }
          const dx = p.tx - p.x; const dz = p.tz - p.z;
          if (Math.hypot(dx, dz) > 0.3) { vx = dx; vz = dz; spd = 1.3; }
        }
        const vm = Math.hypot(vx, vz);
        if (vm > 0.001 && spd > 0) {
          p.x += (vx / vm) * spd * dt;
          p.z += (vz / vm) * spd * dt;
          p.model.obj.rotation.y = Math.atan2(vx, vz);
        }
        // Không ra khỏi đồi: chạm mép thì bị dồn lại (người chơi dồn heo vào góc để bắt)
        const fx = p.x - PIG_FIELD.x; const fz = p.z - PIG_FIELD.z; const fd = Math.hypot(fx, fz);
        if (fd > PIG_FIELD.r) { p.x = PIG_FIELD.x + (fx / fd) * PIG_FIELD.r; p.z = PIG_FIELD.z + (fz / fd) * PIG_FIELD.r; }
        p.model.obj.position.set(p.x, 0, p.z);
        p.model.update(dt, vm > 0.001 ? spd : 0);
      }
      // Bê được lưu trong hành trình, tiếp tục đi theo sau khi tải lại.
      const ranch = farmMeta.ranch;
      hayBlades.scale.y = ranch.hayAt > Date.now() ? 0.15 : 1;
      stray.obj.visible = !indoor && (ranch.leadingCalf || (ranch.calfDay !== dstr() && ranch.cows.length < ANIMALS.cow.cap));
      if (stray.obj.visible) {
        const pos = stray.obj.position;
        const heroPos = heroActor.group.position;
        const tx = ranch.leadingCalf ? heroPos.x + 1.3 : CALF_FIELD.x + Math.sin(now * 0.0008) * 0.7;
        const tz = ranch.leadingCalf ? heroPos.z + 1 : CALF_FIELD.z;
        const dx = tx - pos.x, dz = tz - pos.z, distance = Math.hypot(dx, dz);
        const alpha = distance > 9 ? 1 : Math.min(dt * 3, 1);
        if (distance > 0.02) stray.obj.rotation.y = Math.atan2(dx, dz);
        pos.x += dx * alpha; pos.z += dz * alpha;
        pos.y = walkHeight(pos.x, pos.z);
        stray.update(dt, Math.min(2, distance));
      }
      // Heo nuôi dạo quanh chuồng
      for (const pp of penPigs) {
        pp.wait -= dt;
        if (pp.wait <= 0) {
          pp.tx = RANCH_PEN.x + (Math.random() * 2 - 1) * (RANCH_PEN.hw - 1);
          pp.tz = RANCH_PEN.z + (Math.random() * 2 - 1) * (RANCH_PEN.hd - 1);
          pp.wait = 3 + Math.random() * 4;
        }
        const dx = pp.tx - pp.x; const dz = pp.tz - pp.z; const d = Math.hypot(dx, dz);
        let spd = 0;
        if (d > 0.2) {
          spd = 0.9;
          pp.x += (dx / d) * spd * dt; pp.z += (dz / d) * spd * dt;
          pp.model.obj.rotation.y = Math.atan2(dx, dz);
        }
        pp.model.obj.position.set(pp.x, 0, pp.z);
        pp.model.update(dt, spd);
      }
      // v1.85.0: gà lăng xăng trong chuồng gà, bò thong thả gặm cỏ
      for (const type of ['chicken', 'cow']) {
        const area = PEN_AREA[type];
        const speedT = type === 'chicken' ? 1.4 : 0.6;
        for (const pa of penAnimals[type]) {
          pa.wait -= dt;
          if (pa.wait <= 0) {
            pa.tx = area.x + (Math.random() * 2 - 1) * (area.hw - 0.8);
            pa.tz = area.z + (Math.random() * 2 - 1) * (area.hd - 0.7);
            pa.wait = (type === 'chicken' ? 1.5 : 4) + Math.random() * 3;
          }
          const dx = pa.tx - pa.x; const dz = pa.tz - pa.z; const d = Math.hypot(dx, dz);
          let spd = 0;
          if (d > 0.15) {
            spd = speedT;
            pa.x += (dx / d) * spd * dt; pa.z += (dz / d) * spd * dt;
            pa.model.obj.rotation.y = Math.atan2(dx, dz);
          }
          pa.model.obj.position.set(pa.x, 0, pa.z);
          pa.model.update(dt, spd);
        }
      }
      for (const ov of orchardVis) ov.model?.update(dt);

      // Linh Thú trong làng đi dạo nhẹ nhàng
      for (const rp of roamPets) {
        const t = now * 0.0006 + rp.phase;
        const nx = rp.homeX + Math.cos(t) * 1.6;
        const nz = rp.homeZ + Math.sin(t * 1.3) * 1.2;
        if (rp.m3) {
          const o = rp.m3.obj, dx = nx - o.position.x, dz = nz - o.position.z;
          if (Math.hypot(dx, dz) > 1e-4) o.rotation.y = Math.atan2(dx, dz);
          o.position.set(nx, walkHeight(nx, nz), nz);
          rp.m3.update(dt, true);
          continue;
        }
        rp.actor.setFlip(nx - rp.actor.group.position.x);
        rp.actor.group.position.x = nx;
        rp.actor.group.position.z = nz;
        rp.actor.sprite.position.y = rp.actor.size * 0.48 + Math.abs(Math.sin(now * 0.006 + rp.phase)) * 0.14;
      }
    } else if (arena.active) {
      // v1.90.0: trong trận 3D — nhân vật & Linh Thú đứng thở, sân đấu chạy hiệu ứng
      if (hero3d) hero3d.update(dt);
      if (pet3d) pet3d.update(dt, false);
      arenaPet3?.update(dt, false);
      if (arenaTemp) arenaTemp.sprite.position.y = arenaTemp.size * 0.48 + Math.sin(now * 0.004) * 0.06;
      else if (petActor && !pet3d) petActor.sprite.position.y = petActor.size * 0.48 + Math.sin(now * 0.004) * 0.06;
      arena.update(dt);
    }

    // Cỏ 2.5D rung rinh trong gió + rạp nhẹ theo bước chân nhân vật + mây 3D trôi + rau chín nhún nhảy
    const wt = now * 0.003;
    for (const cl of clouds) {
      cl.mesh.position.x += cl.spd * dt;
      if (cl.mesh.position.x > 80) cl.mesh.position.x = -80;
    }
    const phx = heroActor.group.position.x;
    const phz = heroActor.group.position.z;
    for (const g of grassFields) {
      g.uniforms.uTime.value = now * 0.001;
      g.uniforms.uHero.value.set(phx, phz);
    }
    for (const pv of plotVisuals) {
      pv.plantGroup.position.y = pv.isReady ? 0.22 + Math.abs(Math.sin(wt * 1.4)) * 0.08 : 0.22;
      if (pv.bugGroup.visible) {
        pv.bugs.forEach((b, k) => {
          b.position.x = b.userData.base[0] + Math.sin(wt * 1.7 + k * 2) * 0.12;
          b.position.z = b.userData.base[1] + Math.cos(wt * 1.3 + k) * 0.1;
          b.rotation.y = wt * 1.5 + k;
        });
      }
    }
    // Hạt hiệu ứng làm việc
    for (let i = bursts.length - 1; i >= 0; i--) {
      const q = bursts[i];
      q.life -= dt;
      q.vy -= 9 * dt;
      q.b.position.x += q.vx * dt; q.b.position.y = Math.max(0.05, q.b.position.y + q.vy * dt); q.b.position.z += q.vz * dt;
      if (q.life <= 0) { scene.remove(q.b); bursts.splice(i, 1); }
    }
    // Vòng sáng chỉ mục tiêu đang nhắm
    if (ringTarget && !inBattle) {
      targetRing.visible = true;
      targetRing.position.set(ringTarget.x, 0.3, ringTarget.z);
      targetRing.scale.setScalar(ringTarget.s * (1 + Math.sin(now * 0.006) * 0.05));
    } else {
      targetRing.visible = false;
    }
    // Nắng & bóng đổ đi theo nhân vật (bản đồ rộng hơn vùng bóng 52 m)
    // v1.83.1: chỉ dời vùng bóng khi nhân vật đi xa > 8 m (trước đây dời từng khung → lưới bóng trượt, mép bóng rung)
    if (Math.abs(phx - sunCx) > 8 || Math.abs(phz - sunCz) > 8 || sunCx === Infinity) {
      sunCx = Math.round(phx / 4) * 4; sunCz = Math.round(phz / 4) * 4;
      sun.position.set(sunCx - 15, 24, sunCz + 16);
      sun.target.position.set(sunCx, heroActor.group.position.y, sunCz);
      sun.target.updateMatrixWorld();
      renderer.shadowMap.needsUpdate = true;
    }
    for (const w of waterMeshes) {
      // v1.83.2: nước luôn nằm giữa bờ cát (0.035) và mặt đường (≥ 0.06+) — trước đây chìm dưới cát nửa thời gian → nhấp nháy
      w.position.y = 0.052 + Math.sin(wt * 0.8) * 0.004;
    }
    if (sgDecor?.fireflies) {
      for (const f of sgDecor.fireflies) {
        f.sp.position.y = f.by + Math.sin(wt * 1.1 + f.phase) * 0.42;
        f.sp.position.x = f.bx + Math.cos(wt * 0.6 + f.phase) * 0.55;
      }
    }

    // Camera góc 3/4 rộng rãi chuẩn màn dọc 9:16 (chuyển đổi mượt giữa Rộng / Toàn cảnh / Cận cảnh)
    const cp = indoor ? INDOOR_CAM : CAM_PRESETS[camIdx];
    const field = !indoor && fieldNear(heroActor.group.position);
    const camTx = field ? field.x : heroActor.group.position.x;
    const camTz = field ? field.z + cp.dz : heroActor.group.position.z + cp.dz;
    if (arena.active) {
      // v1.90.0: máy quay lướt tới sau lưng Linh Thú, thấp ngang vai
      arena.camPose(arenaCam, arenaLook);
      // Giữ trọn hai linh thú khi khung nhìn dọc hẹp.
      if (camera.aspect < 0.62) arenaCam.lerp(arenaLook, -Math.min(0.5, 0.62 / camera.aspect - 1));
      camera.position.lerp(arenaCam, Math.min(1, dt * 4));
      camLookCur.lerp(arenaLook, Math.min(1, dt * 4));
    } else {
      camera.position.x += (camTx - camera.position.x) * Math.min(1, dt * 6);
      camera.position.z += (camTz - camera.position.z) * Math.min(1, dt * 6);
      const hy = heroActor.group.position.y;
      camera.position.y += (cp.y + hy - camera.position.y) * Math.min(1, dt * 6);
      arenaLook.set(camera.position.x, 0.5 + hy, field ? field.z : heroActor.group.position.z - cp.lookZ);
      // vừa đấu xong thì hướng nhìn trượt về từ từ, còn lại bám ngay như trước
      if (arenaBlend > 0) { arenaBlend = Math.max(0, arenaBlend - dt); camLookCur.lerp(arenaLook, Math.min(1, dt * 5)); } else camLookCur.copy(arenaLook);
    }
    camera.lookAt(camLookCur);
    skyDome.position.set(camera.position.x, 0, camera.position.z);
    weather.update(dt, { focus: heroActor.group.position, bias: heroActor.group.position.y > 13 ? 'peak' : heroActor.group.position.z < -64 ? 'mist' : 'default', fog: scene.fog, hemi, sun, indoor: !!indoor || arena.active });
    if (weather.state !== lastWeather) { lastWeather = weather.state; if (wxChip) { wxChip.textContent = weather.info.em; wxChip.title = `Thời tiết: ${weather.info.name}`; } }

    if (now - plotSyncAt > 3000) { plotSyncAt = now; syncPlots3d(); syncOrchard(); }
    if (!inBattle && now - ctxCheckAt > 220) {
      ctxCheckAt = now;
      updateContext(heroActor.group.position.x, heroActor.group.position.z);
    }
    updateLabels(dt);
    frameNo++;
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(loop);
  const bgTimers = [];
  bgTimers.push(setTimeout(() => { if (!stopped) loadDeckSource(); }, 1500)); // đọc ngầm kho câu hỏi để trận đầu tiên vào ngay
  // v1.85.0: tin nông trại đầu ngày (con ốm, luống bị sâu)
  {
    const news = [];
    if (dailyNews.sick.length) news.push(`🤒 ${dailyNews.sick.map((x) => x.name).join(', ')} bị ốm · vào Trang Trại chữa nhé`);
    if (dailyNews.pests.length) news.push(`🐛 Sâu xuất hiện ở ${dailyNews.pests.length} luống · ra ruộng bắt sâu`);
    if (news.length) bgTimers.push(setTimeout(() => { if (!stopped) toast(news.join(' · '), 4200); }, 2200));
  }

  activeCleanup = () => {
    stopped = true;
    bgTimers.forEach(clearTimeout);
    bgTimers.length = 0;
    stopSpeech();
    gameLoader.done(true);
    weather.dispose();
    cancelAnimationFrame(rafId);
    clearInterval(battleTimer);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    try { indoor?.dispose?.(); } catch { /* noop */ }
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => {
        x.map?.dispose?.();
        x.alphaMap?.dispose?.();
        x.dispose?.();
      });
    });
    renderer.dispose();
    renderer.forceContextLoss?.();
  };
}
