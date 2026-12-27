// Khuôn mặt biểu cảm 3D cho Lữ khách Starglade (mắt, tròng mắt, lông mày, miệng + chớp mắt + nhép miệng).
// Dựng lại cơ chế 2 lớp của starglade-astra: bảng sprite CanvasTexture (uFeatures) + shader onBeforeCompile
// trộn lên lớp da nền có sẵn trong assets/sg/pilots/<id>.glb mà không cần xuất lại tệp .glb.
import * as THREE from 'three';

// Bảng màu khuôn mặt chuẩn từ starglade-astra (face: 3 là dạng mặt nạ 3D riêng như orro/brin)
export const PILOT_FACES = {
  sola: { face: 0, skin: 0xffc292, hair: 0x251b0a, iris: 0x92532d },
  kiri: { face: 2, skin: 0xbe805e, hair: 0xe4c48b, iris: 0x378558 },
  tavi: { face: 5, skin: 0xe59b69, hair: 0x953d22, iris: 0x428cc6 },
  vela: { face: 4, skin: 0xffd3aa, hair: 0xb7adcc, iris: 0x755f99 },
  luma: { face: 8, skin: 0xf3bf99, hair: 0x211923, iris: 0x8c4fda },
  tarn: { face: 2, skin: 0xf1ba8b, hair: 0x993c23, iris: 0x8b5018 },
  brin: { face: 3, skin: 0x905039, hair: 0x213c48, iris: 0x85ffea },
  orro: { face: 3, skin: 0xe8e1cb, hair: 0x151e38, iris: 0x88e8eb },
  ossa: { face: 7, skin: 0x853b3b, hair: 0xa99d99, iris: 0xbda36a },
  eira: { face: 6, skin: 0x754331, hair: 0xe5eff7, iris: 0x8beafe, eyeAspect: 1.04 },
  rook: { face: 6, skin: 0x7e4823, hair: 0x17172a, iris: 0xc89155 },
};

// 13 biểu cảm gốc Starglade: [mắt, lông mày, miệng]
export const EXPRESSIONS = {
  calm:     [0, 0, 0],
  watch:    [0, 2, 0],
  focus:    [1, 1, 1],
  call:     [6, 1, 3],
  grit:     [1, 4, 2],
  wince:    [5, 4, 2],
  startled: [4, 3, 4],
  tired:    [2, 5, 5],
  proud:    [7, 6, 6],
  rest:     [3, 0, 0],
  loss:     [2, 5, 7],
  half:     [2, 0, 0],
  blink:    [3, 0, 0],
};

const EYE_ASPECT = [1, 0.78, 1.012, 1, 1.025, 1.038, 0.812, 0.78, 0.867, 0.81];
const INK = '#211524';
const ATLAS_W = 2048;
const ATLAS_H = 720;
const atlasCache = new Map();

const scaleHex = (hex, k) => {
  const c = new THREE.Color(hex).multiplyScalar(k);
  return '#' + c.getHex().toString(16).padStart(6, '0');
};
const hexStr = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');

function buildFeatureAtlas(cfg, scale = 0.5) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = Math.round(ATLAS_W * scale);
  cv.height = Math.round(ATLAS_H * scale);
  const s = cv.getContext('2d');
  if (!s) return null;
  s.scale(scale, scale);

  const draw = (d, col, lw) => {
    s.strokeStyle = col; s.lineWidth = lw; s.lineJoin = s.lineCap = 'round';
    s.stroke(new Path2D(d));
  };
  const shape = (d, col) => { s.fillStyle = col; s.fill(new Path2D(d)); };
  const oval = (x, y, rx, ry, col) => {
    s.beginPath(); s.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    s.fillStyle = col; s.fill();
  };
  const cell = (colIdx, y, fn) => { s.save(); s.translate(128 + 256 * colIdx, y); fn(); s.restore(); };

  const n = cfg.face;
  const heavy = n === 7 || n === 1;
  const noLash = heavy || n === 6 || n === 9 || n === 8;
  const browCol = n === 7 ? '#ffe7cf' : n === 2 ? '#855937' : n === 1 ? '#512127' : scaleHex(cfg.hair, 0.56);
  const mouthCol = n === 7 || n === 1 || n === 6 ? '#250e18' : '#401d26';

  // Hàng 1 (y = 100): 8 kiểu mắt
  [[-6, -56, -47, 58, 13], [9, -28, -41, 37, 17], [6, -6, -5, 41, 13], [0, 0, 0, 0, 0],
    [-8, -74, -46, 65, 10], [0, 0, 0, 0, 0], [4, -55, -58, 55, 18], [-4, -41, -39, 36, 15]]
    .forEach(([y0, y1, y2, bot, lash], m) => cell(m, 100, () => {
      if (m === 3 || m === 5) {
        const w = m === 5;
        draw(w ? 'M-69 9 Q-19 -6 62 -42 M-60 10 Q2 9 69 14' : 'M-64 3 Q-3 42 71 -12', INK, w ? 12 : 11);
        draw(w ? 'M-24 21 Q17 25 40 33' : 'M-51 -9 Q-18 4 26 -5', scaleHex(cfg.skin, 0.48), 3.4);
        if (!noLash) shape(w ? 'M33 9 L87 9 L47 20Z' : 'M36 2 L86 -19 L57 10Z', INK);
        return;
      }
      const top = `M-66 ${y0} Q-24 ${y1} 70 ${y2}`;
      const sclera = top + ` C72 ${bot * 0.48} 52 ${bot} -3 ${bot} Q-57 ${bot} -66 ${y0}Z`;
      const g = s.createLinearGradient(0, y2, 0, bot);
      g.addColorStop(0, '#988399'); g.addColorStop(0.39, '#fbebe0'); g.addColorStop(0.72, '#fffdf6');
      shape(sclera, g);
      draw(`M-30 ${bot - 4} Q-10 ${bot + 3} 21 ${bot - 3}`, mouthCol, 3.3);
      draw(`M-47 ${y0 - 29} Q-12 ${y1 - 21} 50 ${y2 - 17}`, scaleHex(cfg.skin, 0.5), 3.4);
      shape(top + ` L${76 + lash} ${y2 - lash} L70 ${y2 + 12} Q-12 ${y1 + 4} -66 ${y0 + 7}Z`, INK);
      draw(top, INK, heavy ? 9 : 10);
      if (!noLash || n === 8) shape(`M55 ${y2} L99 ${y2 - 4} L63 ${y2 + 18}Z`, INK);
    }));

  // Hàng 2 (y = 280): 7 kiểu lông mày
  [
    'M-79 20 Q-26 -7 38 -19 L73 -13 C9 -14 -36 20 -79 20',
    'M-83 31 Q-56 24 27 -22 L70 -20 Q-1 -6 -58 36Z',
    'M-78 8 Q-11 -28 41 -15 L74 -4 Q11 -17 -78 18',
    'M-75 11 Q-13 -43 50 -23 L81 -4 Q12 -31 -60 20Z',
    'M-81 26 L-62 30 L26 -25 L73 -19 C12 -12 -38 43 -73 41Z',
    'M-76 -25 Q-58 -5 36 3 L78 23 Q-72 7 -76 -25',
    'M-79 12 Q-21 -22 40 -15 L72 -2 Q23 -13 -71 23Z',
  ].forEach((d, i) => cell(i, 280, () => {
    shape(d, browCol);
    draw(d, browCol, heavy ? 9 : n === 6 ? 6 : 3);
    if (i === 4 || i === 1) draw('M-83 34 L-74 44', scaleHex(cfg.skin, 0.41), 4);
    if (heavy) draw('M-38 10 l10 -4', i === 5 ? browCol : scaleHex(cfg.skin, 0.88), 3);
  }));

  // Hàng 3 (y = 440): 8 kiểu miệng
  const openMouth = (outer, teeth, tongue) => {
    shape(outer, '#5d1b30');
    s.save(); s.clip(new Path2D(outer));
    shape(teeth, '#fff6dc'); shape(tongue, '#ed8376');
    s.restore();
    draw(outer, mouthCol, 5.35);
  };
  const calmLine = n === 5 || n === 2 ? 'M-36 -4 Q3 18 45 -13' : 'M-36 4 Q2 -5 36 4';
  cell(0, 440, () => draw(calmLine, mouthCol, 6));
  cell(1, 440, () => draw('M-45 8 Q-18 -6 17 -4 L43 -1', mouthCol, 7));
  cell(2, 440, () => {
    const d = 'M-54 9 Q-44 -19 -5 -19 Q37 -20 53 -5 L56 14 Q23 4 -1 9 L-39 18 Q-55 22 -54 9Z';
    shape(d, '#fff4dc'); draw('M-44 1 Q-30 -1 -24 0 M37 -2 L50 -2', '#c79688', 3); draw(d, mouthCol, 5);
  });
  cell(3, 440, () => openMouth(
    'M-52 14 Q-47 -35 -12 -39 C25 -46 49 -21 52 5 L53 25 Q35 20 14 31 Q-10 40 -47 27 Q-55 26 -52 14Z',
    'M-58 -49 L55 -50 L54 -11 Q9 -24 -58 -6Z',
    'M-52 48 Q-3 -15 47 37 L21 52Z',
  ));
  cell(4, 440, () => openMouth(
    'M-27 10 Q-29 -21 -3 -25 Q23 -28 28 7 Q24 22 1 19 Q-23 22 -27 10Z',
    'M-25 -24 L30 -35 L30 -21 L-26 -17Z',
    'M-28 21 Q-4 -2 24 17 L20 34Z',
  ));
  cell(5, 440, () => openMouth(
    'M-39 7 Q-18 -16 15 -9 Q30 -9 38 3 Q1 11 -39 7Z',
    'M-31 -17 L31 -18 L33 -8 L-28 -5Z',
    'M-19 11 L21 11 L11 4Z',
  ));
  cell(6, 440, () => {
    if (n === 5 || n === 2) {
      openMouth('M-47 -7 Q-2 3 54 -16 Q24 26 -11 20 Q-30 20 -47 -7Z', 'M-56 -20 L60 -25 L48 -2 Q0 10 -50 0Z', 'M-24 26 Q1 3 30 22Z');
    } else {
      draw('M-46 -3 Q-7 18 34 -2 L55 -16', mouthCol, 6.4);
    }
  });
  cell(7, 440, () => draw('M-32 9 Q-4 -11 29 4 L42 12', mouthCol, 6));

  // Hàng 4 (y = 620): Tròng mắt & mống mắt
  cell(0, 620, () => {
    const g = s.createLinearGradient(0, -50, 0, 55);
    g.addColorStop(0, INK); g.addColorStop(0.5, hexStr(cfg.iris)); g.addColorStop(0.938, scaleHex(cfg.iris, 2.2));
    oval(0, 0, 44, 63, INK);
    oval(0, 0, 38, 59, g);
    for (let i = 0; i < 11; i++) {
      const a = (0.145 + 0.071 * i) * Math.PI;
      draw(`M${Math.cos(a) * 27} ${Math.sin(a) * 34} l${Math.cos(a) * 6} ${Math.sin(a) * 12}`, '#fff1b929', 2.6);
    }
    oval(0, -4, n === 9 ? 7 : 19, 38, INK);
    draw('M-29 22 Q-13 50 21 35', '#fff4c790', 5);
    oval(-17, -17, 9.5, 10.1, '#ffffed');
    oval(17, 21, 4.2, 4.4, '#fff9c5');
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function getFaceAtlas(id) {
  const cfg = PILOT_FACES[id];
  if (!cfg || cfg.face === 3) return null;
  if (!atlasCache.has(id)) atlasCache.set(id, buildFeatureAtlas(cfg, 0.5));
  return atlasCache.get(id);
}

const FACE_HEADER = `
uniform sampler2D uFeatures;
uniform vec4 uParts;
uniform vec4 uLook;
vec4 sgPlate(vec2 xy, float col, float row, float r) {
  vec2 corner = vec2(116., r);
  vec2 uv = vec2(128. + 256. * col, row) + clamp(xy, -corner, corner);
  vec4 pix = texture2D(uFeatures, vec2(uv.x / 2048., 1. - uv.y / 720.));
  pix.a *= step(abs(xy.x), corner.x) * step(abs(xy.y), corner.y);
  return pix;
}
`;

const FACE_FRAG = `
  #include <map_fragment>
  vec2 uvFace = vec2((vMapUv.x - .5) * 1536., (1. - vMapUv.y) * 640. - 16.);
  float sideEye = sign(uvFace.x);
  vec2 eyePos = vec2(abs(uvFace.x) - 111., (uvFace.y - 334.) / uLook.w);
  vec4 eyeInk = sgPlate(eyePos, uParts.x, 100., 91.);
  vec2 gaze = vec2(sideEye * (eyePos.x + 7.), eyePos.y + 6.) - uLook.xy;
  vec4 pupil = sgPlate(gaze / uParts.w, 0., 620., 84.);
  float white = smoothstep(.045, .215, dot(eyeInk.rgb, vec3(.3, .61, .09)));
  eyeInk.rgb = mix(eyeInk.rgb, pupil.rgb, white * pupil.a);
  vec2 browPos = vec2(eyePos.x, uvFace.y - 250. - uLook.z);
  if (uParts.y == 6. || uParts.y == 2.) browPos.y -= sideEye * 11.;
  vec4 browInk = sgPlate(browPos, uParts.y, 280., 67.);
  vec4 mouthInk = sgPlate(uvFace - vec2(0., 455.), uParts.z, 440., 68.);
  diffuseColor.rgb = mix(diffuseColor.rgb, eyeInk.rgb, eyeInk.a);
  diffuseColor.rgb = mix(diffuseColor.rgb, browInk.rgb, browInk.a);
  diffuseColor.rgb = mix(diffuseColor.rgb, mouthInk.rgb, mouthInk.a);
`;

/** Gắn shader khuôn mặt lên vật liệu MeshPhongMaterial của mesh đầu nhân vật */
export function attachFaceShader(material, id) {
  const cfg = PILOT_FACES[id];
  const atlas = getFaceAtlas(id);
  if (!cfg || !atlas) return null;
  const aspect = cfg.eyeAspect || EYE_ASPECT[cfg.face] || 1;
  const browBase = cfg.face === 2 ? 6 : cfg.face === 4 ? 3 : 0;
  const uParts = new THREE.Vector4(0, 0, 0, 1);
  const uLook = new THREE.Vector4(0, 0, browBase, aspect);

  material.customProgramCacheKey = () => 'sg-pilot-face-1';
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uFeatures = { value: atlas };
    sh.uniforms.uParts = { value: uParts };
    sh.uniforms.uLook = { value: uLook };
    sh.fragmentShader = FACE_HEADER + sh.fragmentShader.replace('#include <map_fragment>', FACE_FRAG);
  };
  material.needsUpdate = true;

  function setPose(expr = 'calm', { lookX = 0, lookY = 0, browY = 0, eye, brow, mouth } = {}) {
    const [e0, b0, m0] = EXPRESSIONS[expr] || EXPRESSIONS.calm;
    const pupilScale = expr === 'startled' ? 0.632 : expr === 'call' ? 0.872 : 1;
    uParts.set(eye ?? e0, brow ?? b0, mouth ?? m0, pupilScale);
    uLook.set(lookX, lookY, browBase + browY, aspect);
  }
  setPose('calm');
  return { setPose };
}
