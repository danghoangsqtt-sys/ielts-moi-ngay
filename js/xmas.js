// Trang trí Noel (v3.30.0): tuyết nhẹ, dải đèn, mũ Noel, lời chúc. Chỉ là lớp trang trí:
// không đụng EXP/vàng/chỉ số, không âm thanh, không chặn chạm, tự tắt khi đang làm bài.
// Mùa: 01/12 → 05/01 (theo giờ máy). Cài đặt `xmas`: 'auto' (mặc định) | 'off'.

export const XMAS_START = { m: 11, d: 1 };  // 1 tháng 12 (tháng tính từ 0)
export const XMAS_END = { m: 0, d: 5 };     // 5 tháng 1

/** Ngày `date` có nằm trong mùa Noel (01/12 → 05/01) không. */
export function isXmasSeason(date = new Date()) {
  const m = date.getMonth(), d = date.getDate();
  return m === XMAS_START.m || (m === XMAS_END.m && d <= XMAS_END.d);
}

/** Có nên trang trí không: công tắc `off` luôn thắng; còn lại theo mùa. */
export function xmasEnabled(mode, date = new Date()) {
  return mode !== 'off' && isXmasSeason(date);
}

/** Màn hình nào được hiện hiệu ứng động: chỉ trang Hôm nay (không vào bài con). */
export function isCalmScreen(tab, sub) {
  return tab === 'today' && !sub;
}

/** Màn hub được trang trí nút/khung: mọi tab trừ Ôn tập, và không đang ở bài con. */
export function isHubScreen(tab, sub) {
  return !sub && tab !== 'review';
}

/** Số bông tuyết theo độ rộng màn hình: thưa trên điện thoại. */
export function snowCount(width) {
  return width < 600 ? 22 : 38;
}

const OVERLAYS = '.onb-wrap,.pomo-overlay,.wp-modal-backdrop,.wp-overlay,.pet-modal-backdrop,.dict-overlay';
let st = { on: false, mode: 'auto', tab: 'today', sub: null, canvas: null, raf: 0, flakes: [], w: 0, h: 0, n: 0, io: null, deps: null };

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = () => !!(typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

function quiet() {
  const b = document.body;
  return !isCalmScreen(st.tab, st.sub) || b.classList.contains('zen') || !!document.querySelector(OVERLAYS);
}

function applyClasses() {
  const b = document.body;
  b.classList.toggle('xmas', st.on);
  b.classList.toggle('xmas-quiet', st.on && quiet());
  b.classList.toggle('xmas-still', st.on && (reduced() || saveData()));
  // Trang trí tĩnh (nút, khung): màn hub (Hôm nay, Trò chơi, Luyện tập, Kho bài, Cài đặt); không ở Ôn tập, bài con, zen, lớp phủ.
  b.classList.toggle('xmas-deco', st.on && isHubScreen(st.tab, st.sub) && !b.classList.contains('zen') && !document.querySelector(OVERLAYS));
}

function initFlakes() {
  st.w = innerWidth; st.h = innerHeight; st.n = snowCount(st.w);
  const c = st.canvas, r = Math.min(devicePixelRatio || 1, 2);
  c.width = Math.round(st.w * r); c.height = Math.round(st.h * r);
  c.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
  st.flakes = Array.from({ length: st.n }, () => ({
    x: Math.random() * st.w, y: Math.random() * st.h,
    r: 1 + Math.random() * 2.2, v: 0.25 + Math.random() * 0.55, s: Math.random() * 6.28, a: 0.35 + Math.random() * 0.4,
  }));
}

function frame(t) {
  st.raf = 0;
  if (!st.on || document.hidden) return;
  const hidden = quiet();
  applyClasses();
  if (hidden || reduced() || saveData()) { if (st.canvas) st.canvas.getContext('2d').clearRect(0, 0, st.w, st.h); return; }
  const g = st.canvas.getContext('2d');
  g.clearRect(0, 0, st.w, st.h);
  g.fillStyle = '#9ec9ec';
  for (const f of st.flakes) {
    f.y += f.v; f.x += Math.sin(t / 1800 + f.s) * 0.25;
    if (f.y > st.h + 4) { f.y = -4; f.x = Math.random() * st.w; }
    g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill();
  }
  g.globalAlpha = 1;
  st.raf = requestAnimationFrame(frame);
}

function wake() {
  if (!st.on || st.raf || document.hidden || reduced() || saveData() || quiet()) return;
  st.raf = requestAnimationFrame(frame);
}

function mountCanvas() {
  if (st.canvas) return;
  const c = document.createElement('canvas');
  c.id = 'xmasSnow'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  st.canvas = c; initFlakes();
}

function unmountCanvas() {
  cancelAnimationFrame(st.raf); st.raf = 0;
  st.canvas?.remove(); st.canvas = null;
}

/** Gọi một lần lúc khởi động. deps = { getMeta, setMeta } (để module không phụ thuộc IndexedDB khi test). */
export function initXmas(deps = null) {
  st.deps = deps;
  if (typeof document === 'undefined' || st.io) return;
  st.io = true;
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', () => { if (st.canvas) initFlakes(); });
  if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => { applyClasses(); wake(); });
  // Lớp phủ (Pomodoro, Hình nền, Từ điển…) mở/đóng: cập nhật trạng thái yên tĩnh.
  new MutationObserver(() => { if (st.on) { applyClasses(); wake(); } }).observe(document.body, { childList: true });
}

/** Đồng bộ theo màn hình hiện tại + cài đặt. Gọi sau mỗi lần vẽ. */
export function syncXmas({ tab, sub, mode, date } = {}) {
  if (typeof document === 'undefined') return false;
  st.tab = tab ?? st.tab; st.sub = sub ?? null; st.mode = mode ?? st.mode;
  const on = xmasEnabled(st.mode, date || new Date());
  if (on !== st.on) { st.on = on; if (on) mountCanvas(); else unmountCanvas(); }
  applyClasses();
  if (on) wake();
  return on;
}

/** Lời chúc nhỏ ở đầu trang Hôm nay; đóng lại thì ẩn đến hết ngày. */
export async function mountXmasBanner(el) {
  if (!st.on || !isCalmScreen(st.tab, st.sub) || !el || el.querySelector('#xmasBanner')) return;
  const gm = st.deps?.getMeta;
  if (gm && (await gm('xmasDismissed', '')) === today()) return;
  const b = document.createElement('div');
  b.id = 'xmasBanner'; b.className = 'xmas-banner'; b.setAttribute('role', 'note');
  b.innerHTML = '<span class="xmas-banner-ic" aria-hidden="true">🎄</span><span class="xmas-banner-tx">Giáng sinh an lành! Hôm nay học một bài nhỏ nhé.</span><button type="button" class="xmas-banner-x" aria-label="Đóng lời chúc">×</button>';
  b.querySelector('button').onclick = async () => { b.remove(); try { await st.deps?.setMeta?.('xmasDismissed', today()); } catch { /* bỏ qua */ } };
  el.prepend(b);
}

const SCENE = `<svg viewBox="0 0 360 118" role="img" aria-label="Cây thông Noel và ông già Noel đang vẫy tay chào">
<ellipse cx="180" cy="113" rx="172" ry="7" fill="#e9f0f5"/>
<rect x="64" y="94" width="12" height="16" fill="#8a5a3b"/>
<polygon points="70,50 18,98 122,98" fill="#2d7a4b"/><polygon points="70,32 26,76 114,76" fill="#36895a"/><polygon points="70,14 36,56 104,56" fill="#43a06b"/>
<polygon points="70,4 72.2,9.5 78,9.8 73.5,13.5 75,19 70,16 65,19 66.5,13.5 62,9.8 67.8,9.5" fill="#f2c230"/>
<g><circle class="tw" cx="62" cy="40" r="3.2" fill="#d44c47"/><circle class="tw" cx="80" cy="46" r="3" fill="#f2c230"/><circle class="tw" cx="50" cy="68" r="3.2" fill="#f2c230"/><circle class="tw" cx="72" cy="64" r="3.2" fill="#d44c47"/><circle class="tw" cx="94" cy="70" r="3.2" fill="#4a90d9"/><circle class="tw" cx="36" cy="90" r="3.2" fill="#4a90d9"/><circle class="tw" cx="62" cy="88" r="3.2" fill="#d44c47"/><circle class="tw" cx="102" cy="90" r="3.2" fill="#f2c230"/><circle class="tw" cx="84" cy="88" r="3" fill="#fff"/></g>
<rect x="130" y="86" width="26" height="22" rx="2" fill="#d44c47"/><rect x="141" y="86" width="4" height="22" fill="#fff"/><rect x="130" y="95" width="26" height="4" fill="#fff"/><circle cx="143" cy="84" r="4" fill="none" stroke="#fff" stroke-width="2.4"/>
<rect x="160" y="94" width="22" height="14" rx="2" fill="#4a90d9"/><rect x="169" y="94" width="4" height="14" fill="#fff"/>
<rect x="230" y="104" width="16" height="7" rx="2" fill="#2b2b2b"/><rect x="254" y="104" width="16" height="7" rx="2" fill="#2b2b2b"/>
<path d="M228 70 Q214 80 220 92" stroke="#d44c47" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="220" cy="93" r="5.5" fill="#fff"/>
<path d="M222 106 L228 64 Q250 52 272 64 L278 106 Z" fill="#d44c47"/><rect x="247" y="62" width="6" height="44" fill="#fff"/><rect x="225" y="82" width="50" height="7" fill="#2b2b2b"/><rect x="244" y="80.5" width="12" height="10" rx="1.5" fill="#f2c230"/><rect x="247" y="83.5" width="6" height="4" fill="#2b2b2b"/>
<g class="wave"><path d="M272 68 Q292 58 290 42" stroke="#d44c47" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="290" cy="39" r="5.5" fill="#fff"/></g>
<circle cx="250" cy="44" r="14" fill="#f7d6b8"/><circle cx="242" cy="48" r="2.6" fill="#f0a39a" opacity=".7"/><circle cx="258" cy="48" r="2.6" fill="#f0a39a" opacity=".7"/>
<path d="M236 44 Q238 71 250 73 Q262 71 264 44 Q250 54 236 44Z" fill="#fff"/><ellipse cx="244" cy="49" rx="6" ry="3" fill="#fff"/><ellipse cx="256" cy="49" rx="6" ry="3" fill="#fff"/><circle cx="250" cy="46" r="2.4" fill="#e9a58a"/>
<circle cx="244" cy="40" r="1.5" fill="#333"/><circle cx="256" cy="40" r="1.5" fill="#333"/>
<path d="M235 37 Q237 12 262 17 Q262 28 265 37 Z" fill="#d44c47"/><rect x="232" y="32" width="36" height="8" rx="4" fill="#fff"/><circle cx="264" cy="16" r="5" fill="#fff"/>
<text x="300" y="22" font-size="12" font-weight="700" fill="#d44c47">Ho ho ho!</text>
<text x="300" y="38" font-size="10" fill="#9b9a97">Chúc học vui</text>
</svg>`;

/** Cây thông + ông già Noel ở đầu trang Hôm nay (chỉ trang trí, bấm xuyên qua được). */
export function mountXmasScene(el) {
  if (!st.on || !isCalmScreen(st.tab, st.sub) || !el || el.querySelector('#xmasScene')) return;
  const d = document.createElement('div');
  d.id = 'xmasScene'; d.className = 'xmas-scene'; d.innerHTML = SCENE;
  el.prepend(d);
}
