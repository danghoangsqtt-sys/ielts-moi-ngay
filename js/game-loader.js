// ============================================================
// GAME-LOADER.JS (v3.16.0): màn tải chung cho 3 trò chơi 3D (Thảo Nguyên, Thế giới 3D, Thủ Thành).
// app.js gọi gameLoader.show(kind) trước khi nạp mô-đun; trò chơi gọi gameLoader.done() khi khung hình đầu đã vẽ.
// Thanh tiến độ chạy dần tới 92% trong lúc chờ, done() lấp đầy rồi mờ dần. Tự tắt sau 40 giây để không kẹt.
// Chỉ là hình ảnh: không cộng EXP, vàng hay chỉ số nào.
// ============================================================
import { AUTHOR } from './about.js';

const KINDS = {
  petworld: {
    title: 'Thảo Nguyên Linh Thú', em: '🐾', orbit: ['🦊', '🐉', '🐱', '🐥', '🐶', '🐢'],
    steps: ['Trải thảm cỏ, dựng làng Starglade…', 'Gọi Linh Thú đồng hành…', 'Rải bụi cỏ có Linh Thú hoang…', 'Xây cầu thang đá lên cao nguyên…'],
  },
  w3d: {
    title: 'Thế Giới Phiêu Lưu 3D', em: '⚔️', orbit: ['🗡️', '🛡️', '🐉', '👑', '💎', '🔮'],
    steps: ['Nhào nặn núi non, sông suối…', 'Thả quái vật vào từng vùng…', 'Thắp đèn đường làng…', 'Xem trời hôm nay nắng hay mưa…'],
  },
  td3d: {
    title: 'Thủ Thành Ngôn Ngữ 3D', em: '🏰', orbit: ['🏹', '🔥', '❄️', '⚡', '🛡️', '💣'],
    steps: ['Dựng pháo đài và trụ phép…', 'Điểm danh Quân đoàn Starglade…', 'Trồng cây quanh đường hành quân…', 'Nạp thẻ từ cho đợt quái…'],
  },
};
const TIPS = [
  'Mẹo: ôn lại từ sai trong vòng 24 giờ giúp nhớ lâu gấp đôi.',
  'Mẹo: đọc to câu ví dụ, tai và miệng cùng ghi nhớ.',
  'Mẹo: mỗi ngày 3 phiên ngắn tốt hơn 1 phiên dài.',
  'Mẹo: Writing Task 2 nên có 4 đoạn: mở, 2 thân, kết.',
  'Mẹo: Listening, đọc trước câu hỏi để đoán loại từ cần điền.',
  'Mẹo: học từ theo cụm (collocation): "make a decision", "take a break".',
  'Mẹo: Speaking, kéo dài câu trả lời bằng lý do và ví dụ.',
];

let cur = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const gameLoader = {
  show(kind = 'petworld') {
    this.done(true);
    const K = KINDS[kind] || KINDS.petworld;
    const el = document.createElement('div');
    el.className = `gl-root gl-${kind}`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="gl-sky"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="gl-center">
        <div class="gl-emblem">
          <div class="gl-ring"></div><div class="gl-ring gl-ring2"></div>
          <div class="gl-orbit">${K.orbit.map((e, i) => `<span style="--i:${i};--n:${K.orbit.length}">${e}</span>`).join('')}</div>
          <div class="gl-core">${K.em}</div>
        </div>
        <div class="gl-title">${esc(K.title)}</div>
        <div class="gl-step" id="glStep">${esc(K.steps[0])}</div>
        <div class="gl-bar"><b id="glFill"></b></div>
        <div class="gl-pct" id="glPct">0%</div>
        <div class="gl-tip" id="glTip">${esc(TIPS[Math.floor(Math.random() * TIPS.length)])}</div>
      </div>
      <div class="gl-by">Trò chơi của ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}</div>`;
    document.body.appendChild(el);
    const fill = el.querySelector('#glFill'), pct = el.querySelector('#glPct'), step = el.querySelector('#glStep'), tip = el.querySelector('#glTip');
    const t0 = performance.now();
    let p = 0, si = 0, ti = 0;
    const tick = setInterval(() => {
      // tiến tới 92% nhanh lúc đầu, chậm dần
      const sec = (performance.now() - t0) / 1000;
      p = Math.max(p, 92 * (1 - Math.exp(-sec / 4)));
      fill.style.width = `${p.toFixed(1)}%`;
      pct.textContent = `${Math.floor(p)}%`;
      const nsi = Math.min(K.steps.length - 1, Math.floor(sec / 2.2));
      if (nsi !== si) { si = nsi; step.textContent = K.steps[si]; }
      if (Math.floor(sec / 5) !== ti) { ti = Math.floor(sec / 5); tip.textContent = TIPS[(ti + 3) % TIPS.length]; }
      if (sec > 40) gameLoader.done();
    }, 120);
    cur = { el, tick, fill, pct };
  },
  done(instant = false) {
    if (!cur) return;
    const { el, tick, fill, pct } = cur;
    cur = null;
    clearInterval(tick);
    if (instant) { el.remove(); return; }
    fill.style.width = '100%'; pct.textContent = '100%';
    el.classList.add('gl-out');
    setTimeout(() => el.remove(), 650);
  },
};
