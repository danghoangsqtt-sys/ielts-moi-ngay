// Màn hình tải mở màn (nhân vật chính đuổi theo chú chó Shiba ngoạm cuốn sổ từ ảnh gốc đã xóa nền) & Hướng dẫn Spotlight 6 bước (v1.62.1).
import { getMeta, setMeta } from './db.js';

/* ================= 1. MÀN HÌNH LOADING MỞ MÀN (TUA NHANH) ================= */
const SPLASH_KEY = 'ieltsSplashSeen_v1';

export function showSplashLoader(force = false) {
  if (document.getElementById('ieltsSplash')) return Promise.resolve();
  if (!force) {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return Promise.resolve();
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch { }
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const DURATION = reduced ? 480 : 1420; // tua nhanh ~1.4s cho sinh động, không làm chờ lâu

  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.id = 'ieltsSplash';
    wrap.className = 'splash-wrap';
    wrap.setAttribute('role', 'status');
    wrap.setAttribute('aria-label', 'Đang mở IELTS Mỗi Ngày');
    wrap.innerHTML = `
      <div class="splash-stage">
        <div class="splash-track${reduced ? ' reduced' : ''}" aria-hidden="true">
          <div class="splash-wind w1"></div>
          <div class="splash-wind w2"></div>
          <div class="splash-wind w3"></div>
          <div class="splash-runner" id="splashRunner">
            <img class="splash-boy" src="./img/splash-boy.webp" alt="" width="76" height="120" decoding="async">
            <span class="splash-dust d1"></span>
            <span class="splash-dust d2"></span>
            <img class="splash-shiba" src="./img/splash-shiba.webp" alt="" width="110" height="76" decoding="async">
          </div>
          <div class="splash-ground"></div>
        </div>
        <div class="splash-brand">IELTS Mỗi Ngày</div>
        <div class="splash-sub">Đuổi kịp cuốn sổ từ vựng nào! 🐾📓</div>
        <div class="splash-bar"><i id="splashFill"></i></div>
        <div class="splash-skip">Chạm để bỏ qua ›</div>
      </div>
    `;
    document.body.appendChild(wrap);

    const fill = wrap.querySelector('#splashFill');
    const runner = wrap.querySelector('#splashRunner');
    let raf = 0;
    let closed = false;
    const t0 = performance.now();

    const close = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); resolve(); }, 250);
    };

    wrap.addEventListener('click', close);

    const tick = (now) => {
      if (closed) return;
      const p = Math.min(1, (now - t0) / DURATION);
      if (fill) fill.style.width = `${Math.round(p * 100)}%`;
      if (runner && !reduced) {
        // Tua nhanh mượt từ trái qua phải (vào khung → lướt giữa → vút ra nhẹ)
        const tx = -42 + p * 84;
        runner.style.transform = `translate3d(${tx}%, 0, 0)`;
      }
      if (p >= 1) close();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}

/* ================= 2. HƯỚNG DẪN SPOTLIGHT 6 BƯỚC ================= */
const TOUR_STEPS = [
  {
    selector: '.td-vocab-top',
    title: 'Bài học & Từ vựng hôm nay',
    desc: 'Xem nhanh số thẻ đến hạn, số từ đã nhớ chắc và chạm Ôn ngay hoặc Ôn Cấp Tốc Unit 1–4 để vào học liền.',
    pad: 8,
    radius: 18,
    maxRatio: 0.42,
  },
  {
    selector: '.gh-card',
    title: 'Nhật ký cường độ học',
    desc: 'Mỗi ô xanh lá ghi lại chuỗi ngày và độ chăm chỉ của bạn giống GitHub. Chạm vào từng ô để xem chi tiết.',
    pad: 8,
    radius: 16,
    maxRatio: 0.42,
  },
  {
    selector: '.gq-board',
    title: 'Nhiệm vụ Ngày · Tuần · Tháng',
    desc: 'Chuyển tab để xem nhiệm vụ và chạm từng mục mở bài tập. Hoàn thành để mở 5 mốc Rương thưởng tự động.',
    pad: 8,
    radius: 18,
    alignTop: true,
    maxRatio: 0.36, // chỉ khoét phần đầu + 3 tab + 5 mốc Rương để chừa chỗ rộng cho chữ giải thích
  },
  {
    selector: '.herocard',
    title: 'Nhân vật & Lộ trình Band',
    desc: 'Theo dõi bậc nhân vật, 7 chỉ số kỹ năng và duy trì 3 phiên học Sáng – Chiều – Tối để lên cấp nhanh.',
    pad: 8,
    radius: 16,
    maxRatio: 0.42,
  },
  {
    selector: '.tabs',
    title: '5 khu vực học chính',
    desc: 'Chuyển nhanh giữa Hôm nay, Ôn tập SRS, Trò chơi, Luyện tập (IPA 3D, Viết & Nói Gemini) và Kho bài.',
    pad: 4,
    radius: 14,
  },
  {
    selector: '#settingsBtn',
    title: 'Cài đặt & Tiện ích',
    desc: 'Chọn giọng đọc AI, đặt nhắc học 3 phiên, sao lưu dữ liệu và xem lại hướng dẫn này bất cứ lúc nào.',
    pad: 6,
    radius: 999,
  },
];

let activeTourCleanup = null;

function buildArrowSVG(dir, align) {
  if (dir === 'up-right') {
    return `<svg class="tour-arrow" width="52" height="40" viewBox="0 0 54 44" aria-hidden="true">
      <path d="M8 38 C 22 34, 34 24, 42 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M33 10 L43 6 L46 16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  if (dir === 'down') {
    const flip = align === 'right' ? ' style="transform:scaleX(-1)"' : '';
    return `<svg class="tour-arrow" width="42" height="40" viewBox="0 0 46 46" aria-hidden="true"${flip}>
      <path d="M28 6 C 14 14, 14 28, 22 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M13 34 L22 41 L29 31" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  const flip = align === 'right' ? ' style="transform:scaleX(-1)"' : '';
  return `<svg class="tour-arrow" width="42" height="40" viewBox="0 0 46 46" aria-hidden="true"${flip}>
    <path d="M28 40 C 14 32, 14 18, 22 6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M13 13 L22 5 L29 15" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export async function startTour({ force = false, ensureToday = null, onDone = null } = {}) {
  if (!force && (await getMeta('tourDone', false))) return false;
  if (activeTourCleanup) activeTourCleanup();

  if (ensureToday) {
    await ensureToday();
    await new Promise((r) => setTimeout(r, 120));
  }

  const steps = TOUR_STEPS.filter((s) => document.querySelector(s.selector));
  if (!steps.length) return false;

  const root = document.createElement('div');
  root.className = 'tour-root';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Hướng dẫn sử dụng IELTS Mỗi Ngày');
  root.innerHTML = `
    <div class="tour-hole" id="tourHole"></div>
    <div class="tour-bar">
      <button type="button" class="tour-pill" id="tourPrev" hidden>‹ Trước</button>
      <button type="button" class="tour-pill" id="tourSkip">Bỏ qua ✕</button>
    </div>
    <div class="tour-tip" id="tourTip"></div>
  `;
  document.body.appendChild(root);

  const hole = root.querySelector('#tourHole');
  const tip = root.querySelector('#tourTip');
  const prevBtn = root.querySelector('#tourPrev');
  const skipBtn = root.querySelector('#tourSkip');

  let idx = 0;

  const finish = async () => {
    cleanup();
    await setMeta('tourDone', true);
    onDone?.();
  };

  const positionStep = () => {
    const step = steps[idx];
    const target = document.querySelector(step.selector);
    if (!target) return;

    const r = target.getBoundingClientRect();
    const pad = step.pad ?? 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const safeTop = 58; // tránh đè lên thanh điều khiển tour-bar ở trên cùng

    const left = Math.max(6, r.left - pad);
    const rawTop = r.top - pad;
    const top = step.selector === '#settingsBtn' ? Math.max(4, rawTop) : Math.max(safeTop, rawTop);
    const width = Math.min(vw - 12, r.width + pad * 2);

    // Giới hạn chiều cao khung khoét sáng tối đa 36–44% chiều cao màn hình để KHÔNG BAO GIỜ che chữ giải thích
    const maxH = step.maxRatio ? Math.round(vh * step.maxRatio) : Math.round(vh * 0.44);
    const rawH = r.height + pad * 2;
    const height = Math.max(44, Math.min(rawH, maxH, vh - top - 16));
    const radius = step.radius ?? 16;

    hole.style.left = `${left}px`;
    hole.style.top = `${top}px`;
    hole.style.width = `${width}px`;
    hole.style.height = `${height}px`;
    hole.style.borderRadius = `${radius}px`;

    const isLast = idx === steps.length - 1;
    const spaceBelow = vh - (top + height);
    const spaceAbove = top - safeTop;
    const isTopRightCorner = step.selector === '#settingsBtn';

    const placeBelow = isTopRightCorner || spaceBelow >= 210 || spaceBelow >= spaceAbove;
    const arrowDir = isTopRightCorner ? 'up-right' : (placeBelow ? 'up' : 'down');
    const centerX = left + width / 2;
    const alignRight = isTopRightCorner || centerX > vw * 0.62;

    tip.className = `tour-tip ${placeBelow ? 'below' : 'above'} ${isTopRightCorner ? 'corner-tr' : ''}`;
    tip.innerHTML = `
      ${placeBelow ? `<div class="tour-arrow-wrap ${alignRight ? 'right' : ''}">${buildArrowSVG(arrowDir, alignRight ? 'right' : 'left')}</div>` : ''}
      <div class="tour-card">
        <div class="tour-step">Bước ${idx + 1}/${steps.length}</div>
        <div class="tour-title">${step.title}</div>
        <div class="tour-desc">${step.desc}</div>
        <div class="tour-tap">${isLast ? 'Chạm màn hình để hoàn tất' : 'Chạm màn hình để tiếp tục'}</div>
      </div>
      ${!placeBelow ? `<div class="tour-arrow-wrap ${alignRight ? 'right' : ''}">${buildArrowSVG(arrowDir, alignRight ? 'right' : 'left')}</div>` : ''}
    `;

    const tipW = Math.min(348, vw - 28);
    tip.style.width = `${tipW}px`;
    if (isTopRightCorner) {
      tip.style.left = `${Math.max(14, vw - tipW - 18)}px`;
      tip.style.top = `${Math.min(vh - 235, top + height + 6)}px`;
      tip.style.bottom = 'auto';
    } else {
      const idealLeft = Math.max(14, Math.min(vw - tipW - 14, centerX - tipW / 2));
      tip.style.left = `${idealLeft}px`;
      if (placeBelow) {
        tip.style.top = `${Math.min(vh - 230, top + height + 8)}px`;
        tip.style.bottom = 'auto';
      } else {
        tip.style.top = 'auto';
        tip.style.bottom = `${Math.min(vh - 230, vh - top + 8)}px`;
      }
    }

    prevBtn.hidden = idx === 0;
  };

  const goStep = (nextIdx) => {
    if (nextIdx < 0) return;
    if (nextIdx >= steps.length) { finish(); return; }
    idx = nextIdx;
    const step = steps[idx];
    const target = document.querySelector(step.selector);
    if (target && step.selector !== '.tabs' && step.selector !== '#settingsBtn') {
      const rect = target.getBoundingClientRect();
      const offsetTop = step.alignTop ? 70 : Math.max(76, Math.round((window.innerHeight - Math.min(rect.height, window.innerHeight * 0.42)) * 0.22));
      const targetY = Math.max(0, window.scrollY + rect.top - offsetTop);
      window.scrollTo(0, targetY);
      positionStep();
    } else {
      positionStep();
    }
  };

  const onResize = () => positionStep();
  const onKey = (e) => {
    if (e.key === 'Escape') finish();
    else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goStep(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goStep(idx - 1); }
  };

  const cleanup = () => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onResize, true);
    document.removeEventListener('keydown', onKey);
    root.remove();
    activeTourCleanup = null;
  };
  activeTourCleanup = cleanup;

  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onResize, true);
  document.addEventListener('keydown', onKey);

  skipBtn.onclick = (e) => { e.stopPropagation(); finish(); };
  prevBtn.onclick = (e) => { e.stopPropagation(); goStep(idx - 1); };
  root.onclick = () => goStep(idx + 1);

  goStep(0);
  return true;
}
