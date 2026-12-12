// Studio Hình nền Từ vựng 6 bước & Tạo nhanh 1 chạm (HTML5 Canvas 2D offline 100%, Phase 18 · v1.64.0).
import { all, getMeta, setMeta, updateMeta } from './db.js';
import { queueInfo } from './srs.js';
import { esc, dstr, toast, haptic } from './utils.js';

export const WP_DEFAULT = {
  source: 'weak', // weak | due | lesson | custom
  lesson: '',
  customIds: [],
  count: 10, // 5 | 8 | 10 | 15
  showIpa: true,
  bgType: 'preset', // preset | photo
  bgPreset: 'cream',
  textColor: 'dark', // dark | light
  style: 'doodle', // normal | doodle | highlight | grid
  backdrop: 'none', // none | dark
  position: 'center', // top | center | bottom
  remind07: false,
  updatedAt: 0,
};

const BG_PRESETS = [
  { id: 'cream', name: 'Kem giấy', hex: '#FCFBF5', dark: false },
  { id: 'white', name: 'Trắng', hex: '#FFFFFF', dark: false },
  { id: 'sage', name: 'Xanh dịu', hex: '#EEF5E6', dark: false },
  { id: 'sky', name: 'Xanh trời', hex: '#EAF2FB', dark: false },
  { id: 'lavender', name: 'Tím nhạt', hex: '#F2EEFA', dark: false },
  { id: 'dark', name: 'Đen nhám', hex: '#191B1F', dark: true },
];

const FALLBACK_CARDS = [
  { id: 'fb1', front: 'resilient', ipa: '/rɪˈzɪl.jənt/', back: 'kiên cường, bền bỉ' },
  { id: 'fb2', front: 'mitigate', ipa: '/ˈmɪt.ɪ.ɡeɪt/', back: 'giảm nhẹ, làm dịu' },
  { id: 'fb3', front: 'coherent', ipa: '/kəʊˈhɪə.rənt/', back: 'mạch lạc, chặt chẽ' },
  { id: 'fb4', front: 'sustainable', ipa: '/səˈsteɪ.nə.bəl/', back: 'bền vững' },
  { id: 'fb5', front: 'ubiquitous', ipa: '/juːˈbɪk.wɪ.təs/', back: 'phổ biến khắp nơi' },
  { id: 'fb6', front: 'advocate', ipa: '/ˈæd.və.keɪt/', back: 'ủng hộ, đề xướng' },
  { id: 'fb7', front: 'pragmatic', ipa: '/præɡˈmæt.ɪk/', back: 'thực tế, thực dụng' },
  { id: 'fb8', front: 'catalyst', ipa: '/ˈkæt.əl.ɪst/', back: 'chất xúc tác' },
  { id: 'fb9', front: 'eloquent', ipa: '/ˈel.ə.kwənt/', back: 'hùng biện, lưu loát' },
  { id: 'fb10', front: 'nuance', ipa: '/ˈnjuː.ɑːns/', back: 'sắc thái tinh tế' },
];

let activeRoot = null;
let fontLoaded = false;

async function ensureHandFont() {
  if (fontLoaded) return;
  try {
    if (document.fonts) {
      await Promise.all([
        document.fonts.load('400 32px "PatrickHandVN"', 'Tiếng Việt abcdef'),
        document.fonts.load('400 32px "PatrickHandVN"', 'kindness học tập'),
      ]);
      await document.fonts.ready;
    }
    fontLoaded = true;
  } catch { /* fallback mượt về font hệ thống */ }
}

function hashStr(s) {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function loadImage(src) {
  return new Promise((res) => {
    if (!src) return res(null);
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

function shortMeaning(raw) {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const parts = s.split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
  s = parts[0] || s;
  if (s.length > 32) {
    const comma = s.split(',')[0].trim();
    if (comma.length >= 6 && comma.length <= 32) s = comma;
  }
  return s;
}

function fitText(ctx, text, maxW) {
  const s = String(text || '');
  if (ctx.measureText(s).width <= maxW) return s;
  let lo = 1; let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, Math.max(1, lo)).trimEnd() + '…';
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawHandOval(ctx, cx, cy, rx, ry, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 36;
  for (let i = 0; i <= steps + 2; i++) {
    const a = (i / steps) * Math.PI * 2 - 0.25;
    const wobble = 1 + Math.sin(a * 3 + 0.7) * 0.035 + Math.cos(a * 2) * 0.02;
    const px = cx + Math.cos(a) * rx * wobble;
    const py = cy + Math.sin(a) * ry * (1 + Math.cos(a * 3) * 0.04);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWavyUnderline(ctx, cx, y, width, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  const x0 = cx - width * 0.52;
  const x1 = cx + width * 0.52;
  ctx.beginPath();
  ctx.moveTo(x0, y + 1);
  ctx.quadraticCurveTo(cx - width * 0.15, y - 3.5, cx, y + 0.5);
  ctx.quadraticCurveTo(cx + width * 0.22, y + 3, x1, y - 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawTinyArrow(ctx, x, y, len, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + len * 0.5, y - len * 0.14, x + len, y);
  ctx.moveTo(x + len * 0.72, y - len * 0.26);
  ctx.lineTo(x + len, y);
  ctx.lineTo(x + len * 0.74, y + len * 0.24);
  ctx.stroke();
  ctx.restore();
}

function drawTinyStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.44;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function loadWallpaperCfg() {
  const saved = await getMeta('wallpaperCfg', null);
  return { ...WP_DEFAULT, ...(saved || {}) };
}

export async function pickWallpaperCards(cfg) {
  const allCards = (await all('cards')).filter((c) => c.front && c.back);
  const vocabOnly = allCards.filter((c) => c.type !== 'grammar');
  const pool = vocabOnly.length ? vocabOnly : allCards;
  if (!pool.length) return { cards: FALLBACK_CARDS.slice(0, cfg.count || 10), fallback: true, allCards: pool };

  const count = Math.max(1, Math.min(15, Number(cfg.count) || 10));
  let picked = [];

  if (cfg.source === 'custom' && Array.isArray(cfg.customIds) && cfg.customIds.length) {
    const map = new Map(pool.map((c) => [c.id, c]));
    picked = cfg.customIds.map((id) => map.get(id)).filter(Boolean).slice(0, 15);
  } else if (cfg.source === 'lesson' && cfg.lesson) {
    picked = pool.filter((c) => c.lesson === cfg.lesson);
    picked.sort((a, b) => ((b.weak || 0) - (a.weak || 0)) || ((a.order || 0) - (b.order || 0)));
    picked = picked.slice(0, count);
  } else if (cfg.source === 'due') {
    const q = await queueInfo();
    const seen = new Set();
    for (const c of [...q.due, ...q.fresh]) {
      if (c.type === 'grammar' || seen.has(c.id)) continue;
      seen.add(c.id);
      picked.push(c);
      if (picked.length >= count) break;
    }
  } else {
    // weak (mặc định): ưu tiên từ yếu/khó/hay sai, tự bù thêm từ đến hạn & đã học
    const ranked = pool.slice().sort((a, b) => {
      const sa = (a.hard ? 10 : 0) + (a.weak || 0) * 5 + (a.lapses || 0) * 3 + (a.seen ? 1 : 0);
      const sb = (b.hard ? 10 : 0) + (b.weak || 0) * 5 + (b.lapses || 0) * 3 + (b.seen ? 1 : 0);
      return (sb - sa) || ((a.due || 0) - (b.due || 0));
    });
    picked = ranked.slice(0, count);
  }

  if (picked.length < Math.min(count, pool.length) && cfg.source !== 'custom') {
    const ids = new Set(picked.map((c) => c.id));
    for (const c of pool) {
      if (!ids.has(c.id)) {
        ids.add(c.id);
        picked.push(c);
        if (picked.length >= count) break;
      }
    }
  }
  if (!picked.length) return { cards: FALLBACK_CARDS.slice(0, count), fallback: true, allCards: pool };
  return { cards: picked, fallback: false, allCards: pool };
}

export async function renderWallpaperCanvas(canvas, cfg, cards, bgImg = null, forExport = false) {
  await ensureHandFont();
  const dpr = Math.min(3, window.devicePixelRatio || 2);
  const ratio = Math.min(21 / 9, Math.max(16 / 9, (screen.height && screen.width && screen.height > screen.width) ? (screen.height / screen.width) : (19.5 / 9)));
  const W = forExport
    ? Math.min(1440, Math.max(1080, Math.round((Math.min(screen.width || 390, screen.height || 844)) * dpr)))
    : 540;
  const H = Math.round(W * ratio);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const sc = W / 1080;

  // 1. Vẽ nền (màu preset hoặc ảnh cá nhân center-crop)
  const preset = BG_PRESETS.find((p) => p.id === cfg.bgPreset) || BG_PRESETS[0];
  ctx.fillStyle = preset.hex;
  ctx.fillRect(0, 0, W, H);
  if (cfg.bgType === 'photo' && bgImg) {
    const ir = bgImg.width / bgImg.height;
    const cr = W / H;
    let sx = 0, sy = 0, sw = bgImg.width, sh = bgImg.height;
    if (ir > cr) { sw = bgImg.height * cr; sx = (bgImg.width - sw) / 2; }
    else { sh = bgImg.width / cr; sy = (bgImg.height - sh) / 2; }
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
  }

  const isLightText = cfg.textColor === 'light';
  const mainInk = isLightText ? '#FFFFFF' : '#1F2328';
  const subInk = isLightText ? 'rgba(255,255,255,0.78)' : 'rgba(31,35,40,0.72)';
  const ipaInk = isLightText ? 'rgba(255,255,255,0.62)' : 'rgba(31,35,40,0.52)';
  const strokeInk = isLightText ? 'rgba(255,255,255,0.76)' : 'rgba(31,35,40,0.78)';

  // 2. Nền ô ly nếu chọn kiểu 'grid'
  if (cfg.style === 'grid') {
    const step = 46 * sc;
    ctx.save();
    ctx.strokeStyle = isLightText ? 'rgba(255,255,255,0.09)' : 'rgba(31,35,40,0.065)';
    ctx.lineWidth = Math.max(1, 1.3 * sc);
    ctx.beginPath();
    for (let x = step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Tính bố cục 2 cột (hoặc 1 cột lớn khi ≤ 5 từ) trong vùng an toàn màn hình khóa
  const list = (cards || []).slice(0, 15);
  const n = list.length;
  const cols = n <= 5 ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const safeTop = H * 0.285;
  const safeBot = H * 0.875;
  const safeH = safeBot - safeTop;
  const padX = W * 0.085;
  const innerW = W - padX * 2;
  const colW = cols === 1 ? innerW * 0.86 : (innerW - 28 * sc) / 2;

  const dense = rows >= 7 ? 0.84 : rows >= 6 ? 0.92 : n <= 5 ? 1.12 : 1;
  const wordSize = Math.round(54 * sc * dense);
  const ipaSize = Math.round(27 * sc * dense);
  const meanSize = Math.round(31 * sc * dense);
  const showIpa = cfg.showIpa !== false;
  const rowGap = Math.round((showIpa ? 176 : 152) * sc * dense);
  const blockH = Math.min(safeH - 24 * sc, rows * rowGap);
  const actualGap = blockH / Math.max(1, rows);

  let startY;
  if (cfg.position === 'top') startY = safeTop + 18 * sc;
  else if (cfg.position === 'bottom') startY = safeBot - blockH - 18 * sc;
  else startY = safeTop + (safeH - blockH) / 2;
  startY = Math.max(safeTop, Math.min(safeBot - blockH, startY));

  // 4. Lớp đệm nền (Backdrop) giúp chữ luôn dễ đọc trên ảnh chụp nhiều chi tiết
  if (cfg.backdrop === 'dark') {
    ctx.save();
    ctx.fillStyle = isLightText ? 'rgba(15, 18, 26, 0.62)' : 'rgba(255, 255, 255, 0.82)';
    roundRectPath(ctx, padX - 24 * sc, startY - 26 * sc, innerW + 48 * sc, blockH + 44 * sc, 36 * sc);
    ctx.fill();
    ctx.strokeStyle = isLightText ? 'rgba(255,255,255,0.16)' : 'rgba(31,35,40,0.08)';
    ctx.lineWidth = 2 * sc;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Vẽ từng mục từ
  const isHand = cfg.style === 'doodle';
  const wordFontFam = isHand ? '"PatrickHandVN", "Comic Sans MS", cursive' : 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const bodyFontFam = isHand ? '"PatrickHandVN", "Segoe UI", sans-serif' : 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const hlPalette = isLightText
    ? ['rgba(250,204,21,0.34)', 'rgba(134,239,172,0.30)', 'rgba(147,197,253,0.32)', 'rgba(249,168,212,0.30)']
    : ['#e9f5b8', '#fef08a', '#dbeafe', '#fce7f3'];

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  list.forEach((card, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const hVal = hashStr(card.id || card.front || idx);

    // So le nhẹ theo hàng kiểu doodle (như Ảnh 5)
    let stagger = 0;
    if (cols === 2 && cfg.style === 'doodle') {
      const inward = r % 2 === 1 ? 1 : -1;
      stagger = (c === 0 ? 1 : -1) * inward * 34 * sc;
    }

    const cx = cols === 1
      ? W / 2
      : padX + (c === 0 ? colW / 2 : innerW - colW / 2) + stagger;
    const cellTop = startY + r * actualGap;
    const wordY = cellTop + actualGap * (showIpa ? 0.30 : 0.36);

    // Tự co cỡ chữ nếu từ/collocation dài
    let fSize = wordSize;
    const wordTxt = String(card.front || '').trim();
    ctx.font = `${isHand ? '400' : '700'} ${fSize}px ${wordFontFam}`;
    while (fSize > 28 * sc && ctx.measureText(wordTxt).width > colW * 0.92) {
      fSize -= 3 * sc;
      ctx.font = `${isHand ? '400' : '700'} ${fSize}px ${wordFontFam}`;
    }
    const drawnWord = fitText(ctx, wordTxt, colW * 0.96);
    const wordW = ctx.measureText(drawnWord).width;

    // Tô sáng (Highlight)
    if (cfg.style === 'highlight') {
      ctx.save();
      ctx.fillStyle = hlPalette[idx % hlPalette.length];
      roundRectPath(ctx, cx - wordW / 2 - 14 * sc, wordY - fSize * 0.48, wordW + 28 * sc, fSize * 0.96, 14 * sc);
      ctx.fill();
      ctx.restore();
    }

    // Vẽ từ tiếng Anh
    ctx.fillStyle = mainInk;
    ctx.font = `${isHand ? '400' : '700'} ${fSize}px ${wordFontFam}`;
    ctx.fillText(drawnWord, cx, wordY);

    // Khoanh bầu dục doodle (~30% số từ)
    const deco = hVal % 4;
    if (cfg.style === 'doodle' && deco === 0) {
      drawHandOval(ctx, cx, wordY + 2 * sc, wordW * 0.58 + 20 * sc, fSize * 0.62 + 8 * sc, strokeInk, 3.2 * sc);
    }

    // Phiên âm IPA (mặc định Bật)
    let meanY = wordY + fSize * 0.72;
    if (showIpa && card.ipa) {
      const ipaY = wordY + fSize * 0.62;
      ctx.fillStyle = ipaInk;
      ctx.font = `400 ${ipaSize}px ui-sans-serif, -apple-system, "Segoe UI", sans-serif`;
      ctx.fillText(fitText(ctx, card.ipa, colW * 0.94), cx, ipaY);
      meanY = ipaY + ipaSize * 1.18;
    }

    // Nghĩa tiếng Việt 1 dòng gọn
    const meanRaw = shortMeaning(card.back);
    ctx.fillStyle = subInk;
    ctx.font = `400 ${meanSize}px ${bodyFontFam}`;
    const drawnMean = fitText(ctx, meanRaw, colW * 0.94);
    const meanW = ctx.measureText(drawnMean).width;
    ctx.fillText(drawnMean, cx, meanY);

    // Họa tiết doodle dưới nghĩa (gạch chân sóng / mũi tên / ngôi sao)
    if (cfg.style === 'doodle') {
      if (deco === 1) {
        drawWavyUnderline(ctx, cx, meanY + meanSize * 0.62, Math.min(meanW + 18 * sc, colW * 0.75), strokeInk, 2.8 * sc);
      } else if (deco === 2) {
        drawTinyArrow(ctx, cx + meanW * 0.25, meanY + meanSize * 0.56, 36 * sc, strokeInk, 2.6 * sc);
      } else if (deco === 3) {
        drawTinyStar(ctx, cx + meanW * 0.48 + 12 * sc, meanY + meanSize * 0.34, 11 * sc, strokeInk);
      }
    }
  });

  // Dấu ấn cực mảnh góc đáy (trong vùng an toàn thấp)
  ctx.save();
  ctx.fillStyle = isLightText ? 'rgba(255,255,255,0.28)' : 'rgba(31,35,40,0.22)';
  ctx.font = `500 ${20 * sc}px ui-sans-serif, sans-serif`;
  ctx.fillText('IELTS Mỗi Ngày', W / 2, H * 0.945);
  ctx.restore();
}

async function compressBgFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    if (!img) throw new Error('Không đọc được ảnh');
    const c = document.createElement('canvas');
    const targetW = 900;
    const targetH = Math.round(targetW * (19.5 / 9));
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext('2d');
    const ir = img.width / img.height;
    const cr = targetW / targetH;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
    else { sh = img.width / cr; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return c.toDataURL('image/jpeg', 0.76);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function lockDateLabel() {
  const days = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const now = new Date();
  return `${days[now.getDay()]}, ${now.getDate()} tháng ${now.getMonth() + 1}`;
}

export function closeWallpaper() {
  if (activeRoot) {
    activeRoot.remove();
    activeRoot = null;
  }
}

async function showDoneModal(cfg, cards, bgImg, onChange) {
  const expCanvas = document.createElement('canvas');
  await renderWallpaperCanvas(expCanvas, cfg, cards, bgImg, true);
  const blob = await new Promise((res) => expCanvas.toBlob(res, 'image/png'));
  const dataUrl = expCanvas.toDataURL('image/png');
  const fileName = `ielts-wallpaper-${dstr()}.png`;

  let canShareFile = false;
  let shareFile = null;
  if (blob && typeof File !== 'undefined') {
    shareFile = new File([blob], fileName, { type: 'image/png' });
    try { canShareFile = !!navigator.canShare?.({ files: [shareFile] }); } catch {}
  }

  closeWallpaper();
  const root = document.createElement('div');
  root.className = 'wp-modal-backdrop';
  root.id = 'wpDoneModal';
  root.innerHTML = `
  <div class="wp-done-card" role="dialog" aria-modal="true" aria-label="Đã tạo hình nền từ vựng">
    <button class="wp-x" id="wpDoneClose" aria-label="Đóng">✕</button>
    <div class="wp-done-badge">✨ Đã xong</div>
    <h3>Hình nền từ vựng đã sẵn sàng!</h3>
    <p class="small muted" style="margin:0 0 12px">Gồm <b>${cards.length} từ</b> (${expCanvas.width}×${expCanvas.height}px). Tải xuống rồi mở ảnh đặt làm <b>Màn hình khóa</b>. Lần sau chỉ cần bấm <b>⚡ Tạo nhanh 1 chạm</b> để đổi bộ từ mới.</p>
    <div class="wp-done-prev"><img src="${dataUrl}" alt="Xem trước hình nền từ vựng"></div>
    <div class="row" style="margin-top:12px">
      <button class="btn primary grow" id="wpDlBtn">⬇️ Tải ảnh xuống</button>
      ${canShareFile ? '<button class="btn grow" id="wpShareBtn">📤 Chia sẻ / Đặt nền</button>' : ''}
    </div>
    <label class="row small" style="margin-top:10px;justify-content:center;color:var(--muted);cursor:pointer">
      <input type="checkbox" id="wpDoneRem07" ${cfg.remind07 ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--blue)">
      <span>Nhắc đổi hình nền mới lúc 07:00 hằng ngày</span>
    </label>
  </div>`;
  document.body.appendChild(root);
  activeRoot = root;

  const triggerDownload = () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    haptic(14);
    toast('Đã tải hình nền từ vựng xuống máy ✓');
  };

  root.querySelector('#wpDlBtn').onclick = triggerDownload;
  root.querySelector('#wpShareBtn')?.addEventListener('click', async () => {
    try { await navigator.share({ files: [shareFile], title: 'Hình nền từ vựng IELTS Mỗi Ngày' }); }
    catch { triggerDownload(); }
  });
  root.querySelector('#wpDoneRem07').onchange = async (e) => {
    await updateMeta('wallpaperCfg', (x) => ({ ...(x || cfg), remind07: e.target.checked }), cfg);
    onChange?.();
    toast(e.target.checked ? 'Đã bật nhắc đổi hình nền lúc 07:00' : 'Đã tắt nhắc 07:00');
  };
  root.querySelector('#wpDoneClose').onclick = () => { closeWallpaper(); onChange?.(); };
  root.addEventListener('click', (e) => { if (e.target === root) { closeWallpaper(); onChange?.(); } });
}

export async function quickGenerateWallpaper({ onChange } = {}) {
  const cfg = await loadWallpaperCfg();
  const bgData = cfg.bgType === 'photo' ? await getMeta('wallpaperBg', '') : '';
  const bgImg = bgData ? await loadImage(bgData) : null;
  const { cards } = await pickWallpaperCards(cfg);
  cfg.updatedAt = Date.now();
  await setMeta('wallpaperCfg', cfg);
  await showDoneModal(cfg, cards, bgImg, onChange);
}

export async function openWallpaperWizard({ onChange } = {}) {
  closeWallpaper();
  const cfg = await loadWallpaperCfg();
  let bgData = await getMeta('wallpaperBg', '');
  let bgImg = bgData ? await loadImage(bgData) : null;
  let step = 1;
  let searchQ = '';

  const allCardsRaw = (await all('cards')).filter((c) => c.front && c.back);
  const vocabCards = allCardsRaw.filter((c) => c.type !== 'grammar');
  const pool = vocabCards.length ? vocabCards : allCardsRaw;
  const lessons = [...new Set(pool.map((c) => c.lesson).filter(Boolean))].sort();
  if (!cfg.lesson && lessons.length) cfg.lesson = lessons[0];

  const root = document.createElement('div');
  root.className = 'wp-overlay';
  root.id = 'wpWizard';
  document.body.appendChild(root);
  activeRoot = root;

  const STEP_TITLES = [
    '',
    '1/6 Chọn nguồn thẻ từ',
    '2/6 Số từ mỗi ngày',
    '3/6 Chọn ảnh nền',
    '4/6 Chọn màu chữ',
    '5/6 Chọn kiểu hiển thị',
    '6/6 Chọn vị trí hiển thị',
  ];

  async function renderStep() {
    const { cards, fallback } = await pickWallpaperCards(cfg);

    let controls = '';
    if (step === 1) {
      const srcs = [
        { id: 'weak', label: '🔥 Từ yếu / hay sai' },
        { id: 'due', label: '⏰ Đến hạn hôm nay' },
        { id: 'lesson', label: '📚 Theo bài học' },
        { id: 'custom', label: '✍️ Tự chọn tay' },
      ];
      controls = `
      <div class="wp-chips">${srcs.map((s) => `<button type="button" class="pill-opt ${cfg.source === s.id ? 'active' : ''}" data-src="${s.id}">${s.label}</button>`).join('')}</div>
      ${cfg.source === 'lesson' ? `<div style="margin-top:8px"><select id="wpLessonSel">${lessons.length ? lessons.map((l) => `<option value="${esc(l)}" ${cfg.lesson === l ? 'selected' : ''}>${esc(l)}</option>`).join('') : '<option value="">Chưa có bài học nào</option>'}</select></div>` : ''}
      ${cfg.source === 'custom' ? `
        <div class="wp-pick-box">
          <input type="search" id="wpSearch" placeholder="Tìm từ tiếng Anh hoặc nghĩa..." value="${esc(searchQ)}">
          <div class="wp-pick-list" id="wpPickList">
            ${pool.filter((c) => !searchQ || (c.front + ' ' + c.back).toLowerCase().includes(searchQ.toLowerCase())).slice(0, 60).map((c) => {
              const on = (cfg.customIds || []).includes(c.id);
              return `<button type="button" class="wp-pick-item ${on ? 'on' : ''}" data-cid="${esc(c.id)}"><b>${esc(c.front)}</b><span>${esc(shortMeaning(c.back))}</span></button>`;
            }).join('')}
          </div>
          <div class="small muted" style="margin-top:4px">Đã chọn <b>${(cfg.customIds || []).length}/15</b> từ</div>
        </div>` : ''}
      ${fallback ? '<div class="small muted center" style="margin-top:6px">Đang dùng bộ từ mẫu IELTS để xem trước.</div>' : ''}`;
    } else if (step === 2) {
      controls = `
      <div class="wp-chips">
        ${[5, 8, 10, 15].map((n) => `<button type="button" class="pill-opt ${cfg.count === n ? 'active' : ''}" data-cnt="${n}">${n} từ</button>`).join('')}
      </div>
      <label class="row small" style="justify-content:center;margin-top:8px;cursor:pointer">
        <input type="checkbox" id="wpIpa" ${cfg.showIpa !== false ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--blue)">
        <span>Hiển thị phiên âm <b>IPA</b> dưới mỗi từ</span>
      </label>`;
    } else if (step === 3) {
      controls = `
      <div class="wp-bg-row">
        <label class="btn small ${cfg.bgType === 'photo' ? 'primary' : ''}" style="margin:0;cursor:pointer">🖼️ Chọn ảnh từ máy<input type="file" id="wpPhotoIn" accept="image/*" hidden></label>
        <div class="wp-swatches">
          ${BG_PRESETS.map((p) => `<button type="button" class="wp-swatch ${cfg.bgType === 'preset' && cfg.bgPreset === p.id ? 'active' : ''}" data-bg="${p.id}" title="${esc(p.name)}" style="background:${p.hex}"></button>`).join('')}
        </div>
      </div>`;
    } else if (step === 4) {
      controls = `
      <div class="wp-chips">
        <button type="button" class="pill-opt ${cfg.textColor === 'dark' ? 'active' : ''}" data-tc="dark"><span class="wp-dot" style="background:#1F2328"></span> Chữ đen</button>
        <button type="button" class="pill-opt ${cfg.textColor === 'light' ? 'active' : ''}" data-tc="light"><span class="wp-dot" style="background:#fff;border:1px solid #cbd5e1"></span> Chữ trắng</button>
      </div>`;
    } else if (step === 5) {
      const styles = [
        { id: 'normal', label: 'Bình thường' },
        { id: 'doodle', label: 'Vẽ nguệch ngoạc' },
        { id: 'highlight', label: 'Tô sáng' },
        { id: 'grid', label: 'Sổ ô ly' },
      ];
      controls = `
      <div class="wp-chips">${styles.map((s) => `<button type="button" class="pill-opt ${cfg.style === s.id ? 'active' : ''}" data-st="${s.id}">${s.label}</button>`).join('')}</div>
      <div class="wp-chips" style="margin-top:8px">
        <button type="button" class="pill-opt ${cfg.backdrop === 'none' ? 'active' : ''}" data-bd="none">Nền trong suốt</button>
        <button type="button" class="pill-opt ${cfg.backdrop === 'dark' ? 'active' : ''}" data-bd="dark">Lớp đệm dễ đọc</button>
      </div>`;
    } else if (step === 6) {
      const pos = [
        { id: 'top', label: 'Trên' },
        { id: 'center', label: 'Giữa' },
        { id: 'bottom', label: 'Dưới' },
      ];
      controls = `<div class="wp-chips">${pos.map((p) => `<button type="button" class="pill-opt ${cfg.position === p.id ? 'active' : ''}" data-pos="${p.id}">${p.label}</button>`).join('')}</div>`;
    }

    root.innerHTML = `
    <div class="wp-shell">
      <div class="wp-top">
        <button type="button" class="wp-rem-pill ${cfg.remind07 ? 'on' : ''}" id="wpRemBtn">⏰ Nhắc đổi 07:00: <b>${cfg.remind07 ? 'Bật' : 'Tắt'}</b></button>
        <button type="button" class="wp-x" id="wpCloseBtn" aria-label="Đóng">✕</button>
      </div>
      <h2 class="wp-title">${STEP_TITLES[step]}</h2>
      <div class="wp-ctrl">${controls}</div>
      <div class="wp-stage">
        <div class="wp-phone">
          <canvas id="wpPrevCanvas"></canvas>
          <div class="wp-lock-hud ${cfg.textColor === 'light' ? 'light' : ''}">
            <div class="wp-lock-date">${esc(lockDateLabel())}</div>
            <div class="wp-lock-time">9:41</div>
          </div>
          <div class="wp-lock-btns" aria-hidden="true"><span>🔦</span><span>📷</span></div>
        </div>
      </div>
      <div class="wp-foot">
        <button type="button" class="btn grow" id="wpBackBtn" ${step === 1 ? 'disabled' : ''}>Quay lại</button>
        <button type="button" class="btn primary grow" id="wpNextBtn">${step === 6 ? 'Xác nhận & Tạo ảnh' : 'Tiếp theo'}</button>
      </div>
    </div>`;

    // Phase 22.5: khung mô phỏng co theo chiều cao còn lại sau khối điều khiển (không đè ô lựa chọn)
    const ctrlEl = root.querySelector('.wp-ctrl');
    if (ctrlEl) root.style.setProperty('--wp-ctrl-h', `${Math.ceil(ctrlEl.getBoundingClientRect().height)}px`);

    const cv = root.querySelector('#wpPrevCanvas');
    await renderWallpaperCanvas(cv, cfg, cards, bgImg, false);

    root.querySelector('#wpCloseBtn').onclick = () => closeWallpaper();
    root.querySelector('#wpRemBtn').onclick = async () => {
      cfg.remind07 = !cfg.remind07;
      haptic(8);
      renderStep();
    };
    root.querySelector('#wpBackBtn').onclick = () => { if (step > 1) { step--; haptic(8); renderStep(); } };
    root.querySelector('#wpNextBtn').onclick = async () => {
      haptic(10);
      if (step < 6) { step++; renderStep(); return; }
      cfg.updatedAt = Date.now();
      await setMeta('wallpaperCfg', cfg);
      const { cards: finalCards } = await pickWallpaperCards(cfg);
      await showDoneModal(cfg, finalCards, bgImg, onChange);
    };

    root.querySelectorAll('[data-src]').forEach((b) => {
      b.onclick = () => { cfg.source = b.dataset.src; haptic(8); renderStep(); };
    });
    root.querySelector('#wpLessonSel')?.addEventListener('change', (e) => { cfg.lesson = e.target.value; renderStep(); });
    root.querySelector('#wpSearch')?.addEventListener('input', (e) => { searchQ = e.target.value; renderStep(); });
    root.querySelectorAll('[data-cid]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.cid;
        const arr = new Set(cfg.customIds || []);
        if (arr.has(id)) arr.delete(id);
        else if (arr.size < 15) arr.add(id);
        else toast('Tối đa 15 từ để hình nền dễ đọc nhất');
        cfg.customIds = [...arr];
        haptic(6);
        renderStep();
      };
    });
    root.querySelectorAll('[data-cnt]').forEach((b) => {
      b.onclick = () => { cfg.count = +b.dataset.cnt; haptic(8); renderStep(); };
    });
    root.querySelector('#wpIpa')?.addEventListener('change', (e) => { cfg.showIpa = e.target.checked; renderStep(); });
    root.querySelectorAll('[data-bg]').forEach((b) => {
      b.onclick = () => {
        cfg.bgType = 'preset';
        cfg.bgPreset = b.dataset.bg;
        const pr = BG_PRESETS.find((x) => x.id === cfg.bgPreset);
        if (pr) cfg.textColor = pr.dark ? 'light' : 'dark';
        haptic(8);
        renderStep();
      };
    });
    root.querySelector('#wpPhotoIn')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        bgData = await compressBgFile(f);
        await setMeta('wallpaperBg', bgData);
        bgImg = await loadImage(bgData);
        cfg.bgType = 'photo';
        if (cfg.backdrop === 'none') cfg.backdrop = 'dark';
        toast('Đã chọn ảnh nền từ máy ✓');
        renderStep();
      } catch (err) { toast('Không xử lý được ảnh: ' + (err?.message || err)); }
    });
    root.querySelectorAll('[data-tc]').forEach((b) => {
      b.onclick = () => { cfg.textColor = b.dataset.tc; haptic(8); renderStep(); };
    });
    root.querySelectorAll('[data-st]').forEach((b) => {
      b.onclick = () => { cfg.style = b.dataset.st; haptic(8); renderStep(); };
    });
    root.querySelectorAll('[data-bd]').forEach((b) => {
      b.onclick = () => { cfg.backdrop = b.dataset.bd; haptic(8); renderStep(); };
    });
    root.querySelectorAll('[data-pos]').forEach((b) => {
      b.onclick = () => { cfg.position = b.dataset.pos; haptic(8); renderStep(); };
    });
  }

  await renderStep();
}
