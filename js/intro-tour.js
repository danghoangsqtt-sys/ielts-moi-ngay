// Màn hình tải mở màn (nhân vật chính đuổi theo chú chó Shiba ngoạm cuốn sổ) & Hướng dẫn Spotlight 6 bước (v1.62.0).
// Không dùng thư viện ngoài; chạy mượt 60fps ngay khi ngoại tuyến.
import { getMeta, setMeta } from './db.js';

/* ================= 1. MÀN HÌNH LOADING MỞ MÀN (TUA NHANH) ================= */
const SPLASH_KEY = 'ieltsSplashSeen_v1';

function drawRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Vẽ cậu bé chibi tóc đen cài bút chì trên tai, đeo balo nâu, áo hoodie xám, quần jeans đang chạy sang phải
function drawBoy(ctx, x, y, phase, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.abs(Math.sin(phase)) * -5.5;
  const stride = Math.sin(phase);
  const arm = Math.cos(phase);

  // Bóng đổ dưới chân
  ctx.fillStyle = 'rgba(30, 35, 45, 0.14)';
  ctx.beginPath();
  ctx.ellipse(2, 46, 26 - Math.abs(stride) * 4, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // --- Chân sau ---
  ctx.save();
  ctx.translate(-3, 18);
  ctx.rotate(-stride * 0.65 - 0.12);
  ctx.fillStyle = '#3f6282';
  ctx.strokeStyle = '#243447';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -6, 0, 12, 20, 5);
  ctx.fill(); ctx.stroke();
  // Giày sau
  ctx.fillStyle = '#37352f';
  drawRoundRect(ctx, -6, 17, 17, 8, 4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(-5, 22, 15, 2.5);
  ctx.restore();

  // --- Tay sau ---
  ctx.save();
  ctx.translate(6, -1);
  ctx.rotate(arm * 0.7 - 0.2);
  ctx.fillStyle = '#9ca3af';
  ctx.strokeStyle = '#2d3138';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -4, 0, 9, 15, 4.5);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fbd4b4';
  ctx.beginPath(); ctx.arc(1, 16, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // --- Balo nâu phía sau lưng ---
  ctx.save();
  ctx.translate(-17, -6 + Math.sin(phase * 2) * 1.4);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#9c6e44';
  ctx.strokeStyle = '#4a321d';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -11, 0, 20, 25, 7);
  ctx.fill(); ctx.stroke();
  // Ngăn phụ balo
  ctx.fillStyle = '#b48255';
  drawRoundRect(ctx, -9, 10, 13, 12, 4);
  ctx.fill(); ctx.stroke();
  // Khóa nhỏ
  ctx.fillStyle = '#f5d08a';
  ctx.fillRect(-5, 13, 5, 2.5);
  ctx.restore();

  // --- Chân trước ---
  ctx.save();
  ctx.translate(3, 18);
  ctx.rotate(stride * 0.72 + 0.08);
  ctx.fillStyle = '#4c759b';
  ctx.strokeStyle = '#243447';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -6, 0, 12, 20, 5);
  ctx.fill(); ctx.stroke();
  // Giày trước
  ctx.fillStyle = '#2f2d28';
  drawRoundRect(ctx, -5, 17, 18, 8, 4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, 22, 16, 2.5);
  ctx.restore();

  // --- Thân áo hoodie xám + gấu áo trắng ---
  ctx.save();
  ctx.rotate(0.14);
  // Gấu áo thun trắng lộ ra
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 1.6;
  drawRoundRect(ctx, -10, 14, 21, 7, 3);
  ctx.fill(); ctx.stroke();
  // Thân hoodie xám
  ctx.fillStyle = '#b0b5bc';
  ctx.strokeStyle = '#2d3138';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -12, -8, 24, 25, 8);
  ctx.fill(); ctx.stroke();
  // Mũ hoodie gập sau cổ
  ctx.fillStyle = '#9ca3af';
  ctx.beginPath();
  ctx.ellipse(-9, -6, 9, 5.5, -0.35, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Dây đeo balo trên vai
  ctx.strokeStyle = '#6f4b2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -7);
  ctx.quadraticCurveTo(2, 3, -5, 14);
  ctx.stroke();
  ctx.restore();

  // --- Tay trước vung về trước ---
  ctx.save();
  ctx.translate(2, 0);
  ctx.rotate(-arm * 0.78 - 0.55);
  ctx.fillStyle = '#b8bec5';
  ctx.strokeStyle = '#2d3138';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, -4, 0, 10, 16, 5);
  ctx.fill(); ctx.stroke();
  // Nắm tay hồng hào
  ctx.fillStyle = '#fbd4b4';
  ctx.beginPath(); ctx.arc(2, 17, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // --- Đầu chibi (nhìn nghiêng sang phải) ---
  ctx.save();
  ctx.translate(3, -24);
  ctx.rotate(0.06);

  // Khuôn mặt
  ctx.fillStyle = '#fde0c6';
  ctx.strokeStyle = '#3b2c26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, 2, 18, 17, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Má ửng hồng
  ctx.fillStyle = 'rgba(244, 134, 134, 0.34)';
  ctx.beginPath();
  ctx.ellipse(10, 8, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mắt quyết tâm nhìn về phía chú chó
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(11, 2, 3.3, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath();
  ctx.ellipse(11.3, 3.2, 1.8, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.2, 0.4, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // Lông mày hơi nghiêng hăng hái
  ctx.strokeStyle = '#1f242c';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6.5, -4.5);
  ctx.lineTo(14.5, -3);
  ctx.stroke();

  // Miệng cười hớn hở/gọi theo
  ctx.strokeStyle = '#7c4a3a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(13, 9.5, 4, 0.15, 1.45);
  ctx.stroke();

  // Mái tóc đen dựng chibi
  ctx.fillStyle = '#2d323b';
  ctx.strokeStyle = '#1a1d24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-17, -6);
  ctx.lineTo(-23, -13);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-12, -23);
  ctx.lineTo(-2, -18);
  ctx.lineTo(7, -23);
  ctx.lineTo(13, -16);
  ctx.lineTo(22, -12);
  ctx.lineTo(18, -5);
  ctx.lineTo(22, 0);
  ctx.lineTo(14, -2);
  ctx.lineTo(8, -7);
  ctx.lineTo(3, 2);
  ctx.lineTo(-1, -4);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Ánh bóng trên tóc
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(-2, -13, 9, 3.5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Tai nhỏ
  ctx.fillStyle = '#f8cca6';
  ctx.strokeStyle = '#3b2c26';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-4, 5, 4.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Bút chì vàng cài ngang tai (chi tiết biểu tượng nhân vật!)
  ctx.save();
  ctx.translate(-3, -1);
  ctx.rotate(-0.34);
  // Thân bút vàng
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  drawRoundRect(ctx, -13, -2.6, 22, 5.2, 1.5);
  ctx.fill(); ctx.stroke();
  // Tẩy hồng đuôi bút
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(-15, -2.4, 3.5, 4.8);
  // Đầu gỗ + ngòi chì
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(9, -2.6); ctx.lineTo(15, 0); ctx.lineTo(9, 2.6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(13, -1); ctx.lineTo(15.5, 0); ctx.lineTo(13, 1); ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore(); // end head
  ctx.restore(); // end boy
}

// Vẽ chú chó Shiba Inu vàng đang phóng nhanh và ngoạm cuốn sổ học màu nâu
function drawShiba(ctx, x, y, phase, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const hop = Math.abs(Math.sin(phase)) * -6.5;
  const gallop = Math.sin(phase);

  // Bóng đổ
  ctx.fillStyle = 'rgba(30, 35, 45, 0.13)';
  ctx.beginPath();
  ctx.ellipse(0, 36, 28 - Math.abs(gallop) * 5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, hop);
  ctx.rotate(Math.sin(phase) * 0.06);

  // --- Đuôi cuộn tròn kiểu Shiba ---
  ctx.save();
  ctx.translate(-22, 4);
  ctx.rotate(Math.sin(phase * 2) * 0.18);
  ctx.fillStyle = '#e8a864';
  ctx.strokeStyle = '#7a4b25';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-6, -7, 10.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath();
  ctx.arc(-5, -6, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Chân sau ---
  ctx.save();
  ctx.translate(-15, 16);
  ctx.rotate(-gallop * 0.55 + 0.3);
  ctx.fillStyle = '#e39e56';
  ctx.strokeStyle = '#7a4b25';
  ctx.lineWidth = 1.9;
  drawRoundRect(ctx, -4.5, 0, 9, 19, 4.5);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5e4';
  drawRoundRect(ctx, -4, 13, 8.5, 6.5, 3.5);
  ctx.fill();
  ctx.restore();

  // --- Thân chó Shiba ---
  ctx.fillStyle = '#eca960';
  ctx.strokeStyle = '#7a4b25';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 12, 23, 13, -0.05, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Bụng kem sáng
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath();
  ctx.ellipse(4, 17.5, 16, 6.2, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // --- Chân trước vươn tới ---
  ctx.save();
  ctx.translate(14, 15);
  ctx.rotate(gallop * 0.65 - 0.45);
  ctx.fillStyle = '#eca960';
  ctx.strokeStyle = '#7a4b25';
  ctx.lineWidth = 1.9;
  drawRoundRect(ctx, -4.5, 0, 9, 18, 4.5);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5e4';
  drawRoundRect(ctx, -4, 12, 8.5, 6.5, 3.5);
  ctx.fill();
  ctx.restore();

  // --- Đầu Shiba ---
  ctx.save();
  ctx.translate(18, -3);
  // Tai sau
  ctx.fillStyle = '#dd9448';
  ctx.strokeStyle = '#7a4b25';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(2, -11); ctx.lineTo(10, -21); ctx.lineTo(13, -8); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Đầu tròn
  ctx.fillStyle = '#eea95e';
  ctx.beginPath();
  ctx.ellipse(2, 0, 15.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Tai trước
  ctx.fillStyle = '#eca960';
  ctx.beginPath();
  ctx.moveTo(-7, -9); ctx.lineTo(-1, -21); ctx.lineTo(5, -10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fce0c4';
  ctx.beginPath();
  ctx.moveTo(-4, -10); ctx.lineTo(-0.5, -17); ctx.lineTo(2.5, -10.5); ctx.closePath();
  ctx.fill();

  // Má & mõm kem trắng
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath();
  ctx.ellipse(9, 4.5, 11.5, 8.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  // Chấm lông mày nhỏ đặc trưng Shiba
  ctx.beginPath();
  ctx.ellipse(10, -5.5, 2.3, 1.3, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Mắt đen long lanh
  ctx.fillStyle = '#1f1b18';
  ctx.beginPath();
  ctx.arc(8.5, -1.2, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(7.6, -2.1, 1, 0, Math.PI * 2);
  ctx.fill();

  // Mũi đen nhỏ
  ctx.fillStyle = '#231f20';
  ctx.beginPath();
  ctx.ellipse(19.5, 1.2, 2.6, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Cuốn sổ học màu nâu gáy xoắn ngoạm trong miệng ---
  ctx.save();
  ctx.translate(16, 7);
  ctx.rotate(0.46 + Math.sin(phase * 2) * 0.08);
  // Trang giấy trắng lộ cạnh
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#5c3c22';
  ctx.lineWidth = 1.6;
  drawRoundRect(ctx, -3, 1, 19, 22, 2.5);
  ctx.fill(); ctx.stroke();
  // Bìa sổ nâu
  ctx.fillStyle = '#b47d4b';
  drawRoundRect(ctx, -1, -1, 19, 22, 2.5);
  ctx.fill(); ctx.stroke();
  // Gáy xoắn lò xo
  ctx.strokeStyle = '#3b2a1a';
  ctx.lineWidth = 1.5;
  for (let k = 2; k <= 18; k += 4) {
    ctx.beginPath();
    ctx.arc(-1.5, k, 2.2, Math.PI * 0.4, Math.PI * 1.6);
    ctx.stroke();
  }
  // Nhãn nhỏ trên bìa sổ
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(4, 5, 10, 4.5);
  ctx.restore();

  ctx.restore(); // end head
  ctx.restore(); // end shiba
}

export function showSplashLoader(force = false) {
  if (document.getElementById('ieltsSplash')) return Promise.resolve();
  if (!force) {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return Promise.resolve();
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch { }
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const DURATION = reduced ? 480 : 1380; // tua nhanh ~1.38s cho sinh động, không làm chờ lâu

  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.id = 'ieltsSplash';
    wrap.className = 'splash-wrap';
    wrap.setAttribute('role', 'status');
    wrap.setAttribute('aria-label', 'Đang mở IELTS Mỗi Ngày');
    wrap.innerHTML = `
      <div class="splash-stage">
        <canvas class="splash-cv" width="460" height="200" aria-hidden="true"></canvas>
        <div class="splash-brand">IELTS Mỗi Ngày</div>
        <div class="splash-sub">Đuổi kịp cuốn sổ từ vựng nào! 🐾📓</div>
        <div class="splash-bar"><i id="splashFill"></i></div>
        <div class="splash-skip">Chạm để bỏ qua ›</div>
      </div>
    `;
    document.body.appendChild(wrap);

    const cv = wrap.querySelector('.splash-cv');
    const fill = wrap.querySelector('#splashFill');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 460, H = 200;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let closed = false;
    const t0 = performance.now();

    const dusts = Array.from({ length: 8 }, (_, i) => ({
      offset: i * 0.14,
      r: 3 + (i % 3) * 2.2,
      yOff: (i % 2) * 5,
    }));

    const close = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); resolve(); }, 260);
    };

    wrap.addEventListener('click', close);

    const drawFrame = (now) => {
      if (closed) return;
      const elapsed = now - t0;
      const p = Math.min(1, elapsed / DURATION);
      // Ease-out nhẹ ở đầu và vút nhanh về cuối
      const ease = p < 0.15 ? (p / 0.15) * 0.15 : p;
      if (fill) fill.style.width = `${Math.round(p * 100)}%`;

      ctx.clearRect(0, 0, W, H);

      // Nền đường chạy tối giản
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(26, 160);
      ctx.lineTo(W - 26, 160);
      ctx.stroke();

      // Vệt gió tốc độ chạy ngược sang trái
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const sx = ((W - ((elapsed * 0.55 + i * 92) % (W + 80))) + 40);
        const sy = 52 + (i % 4) * 26;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 24 - (i % 3) * 10, sy);
        ctx.stroke();
      }

      // Vị trí cậu bé & chú chó chạy vút từ trái qua phải (tua nhanh sinh động)
      const baseX = reduced ? 150 : (-55 + ease * (W + 65));
      const boyX = baseX;
      const shibaX = baseX + 148 + Math.sin(elapsed * 0.012) * 6;
      const phase = reduced ? 0.5 : elapsed * 0.022;

      // Bụi chân bay phía sau
      if (!reduced) {
        dusts.forEach((d, idx) => {
          const cyc = ((elapsed * 0.004 + d.offset) % 1);
          const ox = (idx % 2 === 0 ? boyX - 24 : shibaX - 28) - cyc * 34;
          const oy = 154 - cyc * 14 - d.yOff;
          ctx.fillStyle = `rgba(180, 188, 200, ${(1 - cyc) * 0.45})`;
          ctx.beginPath();
          ctx.arc(ox, oy, d.r * (0.6 + cyc * 0.8), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Ngôi sao lấp lánh nhỏ phía trước chú chó
      const spX = shibaX + 52;
      const spY = 128 + Math.sin(elapsed * 0.015) * 4;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.beginPath();
      ctx.moveTo(spX, spY - 7); ctx.lineTo(spX + 2.2, spY - 2.2);
      ctx.lineTo(spX + 7, spY); ctx.lineTo(spX + 2.2, spY + 2.2);
      ctx.lineTo(spX, spY + 7); ctx.lineTo(spX - 2.2, spY + 2.2);
      ctx.lineTo(spX - 7, spY); ctx.lineTo(spX - 2.2, spY - 2.2);
      ctx.closePath();
      ctx.fill();

      drawBoy(ctx, boyX, 114, phase, 1.02);
      drawShiba(ctx, shibaX, 124, phase + 1.1, 1.0);

      if (p >= 1) close();
      else raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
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
  },
  {
    selector: '.gh-card',
    title: 'Nhật ký cường độ học',
    desc: 'Mỗi ô xanh lá ghi lại chuỗi ngày và độ chăm chỉ của bạn giống GitHub. Chạm vào từng ô để xem chi tiết.',
    pad: 8,
    radius: 16,
  },
  {
    selector: '.gq-board',
    title: 'Nhiệm vụ Ngày · Tuần · Tháng',
    desc: 'Chuyển tab để xem nhiệm vụ và chạm từng mục mở bài tập. Hoàn thành để mở 5 mốc Rương thưởng tự động.',
    pad: 8,
    radius: 18,
  },
  {
    selector: '.herocard',
    title: 'Nhân vật & Lộ trình Band',
    desc: 'Theo dõi bậc nhân vật, 7 chỉ số kỹ năng và duy trì 3 phiên học Sáng – Chiều – Tối để lên cấp nhanh.',
    pad: 8,
    radius: 16,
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
  // Mũi tên nét vẽ tay màu trắng giống ảnh tham khảo
  if (dir === 'up-right') {
    return `<svg class="tour-arrow" width="54" height="44" viewBox="0 0 54 44" aria-hidden="true">
      <path d="M8 38 C 22 34, 34 24, 42 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M33 10 L43 6 L46 16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  if (dir === 'down') {
    const flip = align === 'right' ? ' style="transform:scaleX(-1)"' : '';
    return `<svg class="tour-arrow" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"${flip}>
      <path d="M28 6 C 14 14, 14 28, 22 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M13 34 L22 41 L29 31" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  // Mặc định: chỉ lên trên vào vùng spotlight
  const flip = align === 'right' ? ' style="transform:scaleX(-1)"' : '';
  return `<svg class="tour-arrow" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"${flip}>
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

  // Lọc các bước có phần tử tồn tại trên DOM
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

    const left = Math.max(4, r.left - pad);
    const top = Math.max(4, r.top - pad);
    const width = Math.min(vw - 8, r.width + pad * 2);
    const height = Math.min(vh - 8, r.height + pad * 2);
    const radius = step.radius ?? 16;

    hole.style.left = `${left}px`;
    hole.style.top = `${top}px`;
    hole.style.width = `${width}px`;
    hole.style.height = `${height}px`;
    hole.style.borderRadius = `${radius}px`;

    const isLast = idx === steps.length - 1;
    const spaceBelow = vh - (top + height);
    const spaceAbove = top;
    const isTopRightCorner = step.selector === '#settingsBtn';

    // Chọn vị trí đặt khối chữ để không bao giờ che vùng spotlight hoặc tràn màn hình
    const placeBelow = isTopRightCorner || spaceBelow >= 195 || spaceBelow >= spaceAbove;
    const arrowDir = isTopRightCorner ? 'up-right' : (placeBelow ? 'up' : 'down');
    const centerX = left + width / 2;
    const alignRight = isTopRightCorner || centerX > vw * 0.62;

    tip.className = `tour-tip ${placeBelow ? 'below' : 'above'} ${isTopRightCorner ? 'corner-tr' : ''}`;
    tip.innerHTML = `
      ${placeBelow ? `<div class="tour-arrow-wrap ${alignRight ? 'right' : ''}">${buildArrowSVG(arrowDir, alignRight ? 'right' : 'left')}</div>` : ''}
      <div class="tour-step">Bước ${idx + 1}/${steps.length}</div>
      <div class="tour-title">${step.title}</div>
      <div class="tour-desc">${step.desc}</div>
      <div class="tour-tap">${isLast ? 'Chạm màn hình để hoàn tất' : 'Chạm màn hình để tiếp tục'}</div>
      ${!placeBelow ? `<div class="tour-arrow-wrap ${alignRight ? 'right' : ''}">${buildArrowSVG(arrowDir, alignRight ? 'right' : 'left')}</div>` : ''}
    `;

    const tipW = Math.min(340, vw - 32);
    tip.style.width = `${tipW}px`;
    if (isTopRightCorner) {
      tip.style.left = `${Math.max(16, vw - tipW - 22)}px`;
      tip.style.top = `${Math.min(vh - 200, top + height + 8)}px`;
      tip.style.bottom = 'auto';
    } else {
      const idealLeft = Math.max(16, Math.min(vw - tipW - 16, centerX - tipW / 2));
      tip.style.left = `${idealLeft}px`;
      if (placeBelow) {
        tip.style.top = `${Math.min(vh - 190, top + height + 10)}px`;
        tip.style.bottom = 'auto';
      } else {
        tip.style.top = 'auto';
        tip.style.bottom = `${Math.min(vh - 190, vh - top + 10)}px`;
      }
    }

    prevBtn.hidden = idx === 0;
  };

  const goStep = (nextIdx) => {
    if (nextIdx < 0) return;
    if (nextIdx >= steps.length) { finish(); return; }
    idx = nextIdx;
    const target = document.querySelector(steps[idx].selector);
    positionStep();
    if (target && steps[idx].selector !== '.tabs' && steps[idx].selector !== '#settingsBtn') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(positionStep, 260);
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
