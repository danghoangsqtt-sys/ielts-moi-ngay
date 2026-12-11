// Phòng Lab Khẩu hình Minh họa Giải phẫu 44 âm IPA (v1.59.5 · vector mượt Hi-DPI, lưỡi cơ hình vòm rõ nét).
// Thiết kế chuẩn theo giải phẫu mặt cắt dọc: Lưỡi vòm cơ có vân rẻ quạt nổi bật, Răng cắm vào xương hàm,
// Môi nối liền mặt/cằm, Vòm cứng + Ngạc mềm (Uvula), Khoang mũi, Cuống họng rung/tĩnh & Luồng khí 60fps.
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
  let showLabels = true;

  el.innerHTML = `
  <div class="ipa3d-layout">
    <div class="ipa3d-left">
      <div class="ipa3d-stage" id="ipaStage">
        <canvas id="ipaCv"></canvas>
        <div class="ipa-labels" id="ipaLabels">
          <span class="ipa-lbl" style="left:17%;top:27%">Mũi</span>
          <span class="ipa-lbl" style="left:50%;top:22%">Vòm trên</span>
          <span class="ipa-lbl" style="left:13%;top:46%">Môi</span>
          <span class="ipa-lbl" style="left:21%;top:62%">Răng</span>
          <span class="ipa-lbl tongue" style="left:45%;top:66%">Lưỡi</span>
          <span class="ipa-lbl" id="ipaLblThroat" style="left:75%;top:74%">⚪ Họng TĨNH</span>
        </div>
        <div class="ipa3d-badges">
          <span class="ipa3d-sym" id="ipaSymBadge">/${esc(curSym)}/</span>
          <span class="ipa3d-vbadge" id="ipaVoiceBadge">🔇 KHÔNG RUNG</span>
          <span class="ipa3d-abadge" id="ipaAirBadge">💨 Luồng khí</span>
        </div>
        <div class="ipa3d-ctrls">
          <button class="btn primary" id="ipaPlay" style="min-height:34px;padding:4px 12px;font-size:.82rem">🔊 Nghe từ mẫu</button>
          <button class="btn" id="ipaSlow" style="min-height:34px;padding:4px 10px;font-size:.82rem">🐢 Chậm 0.5x</button>
          <button class="btn primary" id="ipaLbl" style="min-height:34px;padding:4px 10px;font-size:.82rem">🏷️ Nhãn: Bật</button>
        </div>
      </div>
      <div class="card ipa3d-info" id="ipaInfo"></div>
    </div>
    <div class="ipa3d-right">
      <div class="small muted" style="margin-bottom:6px">Chạm từng âm IPA để quan sát <b>lưỡi, răng, môi, vòm miệng, cuống họng & luồng khí</b>:</div>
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
  const ctx = canvas.getContext('2d');
  const labelsBox = el.querySelector('#ipaLabels');
  const throatLbl = el.querySelector('#ipaLblThroat');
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

  let target = IPA_MAP[curSym];
  const cur = {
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
    if (throatLbl) {
      throatLbl.textContent = d.voiced ? '🔴 Họng RUNG' : '⚪ Họng TĨNH';
      throatLbl.className = `ipa-lbl ${d.voiced ? 'voiced' : ''}`;
    }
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
  el.querySelector('#ipaLbl').onclick = (e) => {
    showLabels = !showLabels;
    if (labelsBox) labelsBox.hidden = !showLabels;
    e.currentTarget.classList.toggle('primary', showLabels);
    e.currentTarget.textContent = showLabels ? '🏷️ Nhãn: Bật' : '🏷️ Nhãn: Tắt';
  };

  // Hệ tọa độ chuẩn 480×340 (scale mượt theo DPR & kích thước khung)
  const VW = 480, VH = 340;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stage.clientWidth || 480;
    const h = stage.clientHeight || 340;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  // Ánh xạ tọa độ cấu âm lưỡi (trong hệ 480×340):
  // Môi x≈128, Răng trên x≈156, Gờ lợi x≈184, Vòm cứng x≈232, Ngạc mềm x≈284, Thành sau họng x≈332
  const mapTX = (tx) => 296 + (tx + 0.4) * 144; // -1.42 -> 149 (kẹp rõ giữa 2 hàm răng!), -1.08 -> 198 (gờ lợi), -0.45 -> 289 (sau)
  const mapTY = (ty) => 176 - ty * 74;          // 0.64 -> 129 (chạm sát vòm!), 0.0 -> 176 (giữa), -0.38 -> 204 (hạ thấp)

  const AIR_N = 24;
  const airPhase = Array.from({ length: AIR_N }, (_, i) => i / AIR_N);

  function sampleAir(p, airType, jawDrop) {
    // 0..0.28: Khí quản -> Cuống họng (x=312, y=296 -> 212)
    if (p < 0.28) {
      const k = p / 0.28;
      return { x: 312, y: 296 - k * 84 };
    }
    if (airType === 'nasal') {
      // Lên khoang mũi (y=92) rồi thoát ra lỗ mũi (x=88, y=118)
      const k = (p - 0.28) / 0.72;
      if (k < 0.42) {
        const j = k / 0.42;
        return { x: 312 - j * 34, y: 212 - j * 118 };
      }
      const j = (k - 0.42) / 0.58;
      return { x: 278 - j * 204, y: 94 + j * 26 - Math.sin(j * Math.PI) * 10 };
    }
    // Đường miệng: đi lên họng -> lượn trên lưng lưỡi -> thoát qua khe giữa 2 hàm răng & môi
    const k = (p - 0.28) / 0.72;
    const exitY = 166 + jawDrop * 0.52;
    if (k < 0.34) {
      const j = k / 0.34;
      return { x: 312 - j * 44, y: 212 - j * 66 };
    }
    const j = (k - 0.34) / 0.66;
    return { x: 268 - j * 194, y: 146 * (1 - j) + exitY * j - Math.sin(j * Math.PI) * 7 };
  }

  let rafId = 0;
  let clockT = 0;
  let lastNow = performance.now();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const speed = slowMode ? 0.45 : 1.0;
    clockT += dt * speed;

    let g = 0;
    if (target.glide) g = 0.5 - 0.5 * Math.cos(clockT * 2.1);
    const burst = target.air === 'plosive' ? (Math.sin(clockT * 3.4) > 0.35 ? 1 : 0) : 0;

    const tOpen = (target.glide ? target.open * (1 - g) + target.glide.open * g : target.open) + burst * 0.22;
    const tRound = target.glide ? target.round * (1 - g) + target.glide.round * g : target.round;
    const tClosed = (target.lipsClosed && !burst) ? 1 : 0;
    const tLabio = target.labiodental ? 1 : 0;
    const tVelum = target.velumOpen || 0;
    const tTongue = target.glide
      ? target.tongue.map((v, i) => v * (1 - g) + target.glide.tongue[i] * g)
      : target.tongue.map((v, i) => (i === 1 && burst ? v - 0.32 : v));

    const lerp = Math.min(1, dt * 10 * speed);
    cur.open += (tOpen - cur.open) * lerp;
    cur.round += (tRound - cur.round) * lerp;
    cur.lipsClosed += (tClosed - cur.lipsClosed) * lerp;
    cur.labiodental += (tLabio - cur.labiodental) * lerp;
    cur.velumOpen += (tVelum - cur.velumOpen) * lerp;
    for (let i = 0; i < 4; i++) cur.tongue[i] += (tTongue[i] - cur.tongue[i]) * lerp;

    // Thiết lập khung vẽ vector mượt tự căn giữa
    const cw = canvas.width, ch = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    // Nền pastel xanh nhẹ giống ảnh minh họa y khoa thân thiện
    const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
    bgGrad.addColorStop(0, '#eef7ff');
    bgGrad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cw, ch);

    const scale = Math.min(cw / VW, ch / VH);
    const ox = (cw - VW * scale) / 2;
    const oy = (ch - VH * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const jY = cur.open * 34 - cur.lipsClosed * 7;
    const lipOut = cur.round * 16;
    const strokeCol = '#7c4a3e';

    // 1. MẶT CẮT ĐẦU & CỔ (màu da đào pastel ấm áp, bo cong tự nhiên như ảnh mẫu)
    ctx.beginPath();
    ctx.moveTo(148, 22);
    ctx.quadraticCurveTo(142, 68, 108, 108); // sống mũi -> chóp mũi
    ctx.quadraticCurveTo(100, 118, 114, 124); // cánh mũi
    ctx.quadraticCurveTo(132, 128, 134 - lipOut * 0.4, 140); // nhân trung
    ctx.quadraticCurveTo(120 - lipOut, 146, 122 - lipOut, 155 + cur.lipsClosed * 6); // MÔI TRÊN liền mạch!
    ctx.quadraticCurveTo(132 - lipOut * 0.5, 162 + cur.lipsClosed * 6, 146, 158 + cur.lipsClosed * 4);
    ctx.lineTo(146, 206 + jY);
    // MÔI DƯỚI & CẰM liền mạch!
    const llTipX = 122 - lipOut + cur.labiodental * 22;
    const llTipY = 176 + jY - cur.lipsClosed * 12 - cur.labiodental * 14;
    ctx.quadraticCurveTo(llTipX + 8, llTipY - 4, llTipX, llTipY + 6);
    ctx.quadraticCurveTo(llTipX + 2, llTipY + 18, 136, 226 + jY * 0.85); // lõm cằm
    ctx.quadraticCurveTo(136, 250 + jY * 0.7, 162, 260 + jY * 0.55); // cằm tròn
    ctx.quadraticCurveTo(212, 266 + jY * 0.35, 252, 256); // dưới hàm
    ctx.quadraticCurveTo(266, 272, 268, 326); // cổ trước
    ctx.lineTo(382, 326); // đáy cổ sau
    ctx.quadraticCurveTo(388, 210, 396, 110); // gáy
    ctx.quadraticCurveTo(392, 42, 336, 22);
    ctx.closePath();
    ctx.fillStyle = '#fbd3b6';
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 2. KHOANG MŨI & HỌNG SAU (hồng dịu sạch sẽ + 2 nếp xoăn mũi nhẹ như ảnh giải phẫu)
    ctx.beginPath();
    ctx.moveTo(122, 118);
    ctx.quadraticCurveTo(144, 72, 220, 68);
    ctx.quadraticCurveTo(306, 68, 332, 108);
    ctx.lineTo(334, 318);
    ctx.lineTo(290, 318);
    ctx.lineTo(288, 228);
    ctx.quadraticCurveTo(210, 232 + jY * 0.4, 152, 200 + jY * 0.7);
    ctx.lineTo(152, 136);
    ctx.closePath();
    const cavGrad = ctx.createLinearGradient(150, 70, 330, 290);
    cavGrad.addColorStop(0, '#f3b8c2');
    cavGrad.addColorStop(0.45, '#b85c6e');
    cavGrad.addColorStop(1, '#8c3b4c');
    ctx.fillStyle = cavGrad;
    ctx.fill();
    ctx.strokeStyle = '#9d4c5c';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Nếp xoăn mũi nhẹ (tạo chiều sâu khoang mũi như ảnh mẫu)
    ctx.strokeStyle = 'rgba(157, 76, 92, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(164, 92); ctx.quadraticCurveTo(222, 84, 274, 96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(156, 108); ctx.quadraticCurveTo(216, 102, 266, 110); ctx.stroke();

    // 3. KHOANG MIỆNG TỐI SÂU PHÍA SAU LƯỠI (tạo tương phản mạnh để thấy rõ dáng lưỡi!)
    ctx.beginPath();
    ctx.moveTo(148, 140);
    ctx.quadraticCurveTo(216, 114, 290, 128);
    ctx.quadraticCurveTo(316, 150, 310, 218);
    ctx.quadraticCurveTo(234, 228 + jY * 0.45, 154, 198 + jY * 0.75);
    ctx.closePath();
    ctx.fillStyle = '#582230';
    ctx.fill();

    // 4. VÒM MIỆNG TRÊN (Xương vòm cứng màu kem + niêm mạc hồng + Gờ lợi rõ nét sau răng trên)
    ctx.beginPath();
    ctx.moveTo(134, 134);
    ctx.quadraticCurveTo(148, 122, 180, 116);
    ctx.quadraticCurveTo(236, 108, 286, 120);
    ctx.lineTo(284, 133);
    ctx.quadraticCurveTo(234, 122, 192, 132); // Vòm cứng cong
    ctx.quadraticCurveTo(176, 138, 168, 148); // Gờ lợi (Alveolar Ridge)
    ctx.lineTo(148, 148);
    ctx.closePath();
    ctx.fillStyle = '#f5e1c8';
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Viền niêm mạc vòm trên
    ctx.beginPath();
    ctx.moveTo(168, 148);
    ctx.quadraticCurveTo(178, 136, 194, 132);
    ctx.quadraticCurveTo(236, 122, 284, 133);
    ctx.strokeStyle = '#e58390';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 5. NGẠC MỀM & LƯỠI GÀ (Velum / Uvula — xoay tại (284, 127): đóng sát vách sau 332 khi âm miệng, hạ mở đường mũi cho /m, n, ŋ/)
    const vAng = cur.velumOpen * 0.74;
    const vx1 = 284 + Math.cos(-0.08 + vAng) * 44;
    const vy1 = 127 + Math.sin(-0.08 + vAng) * 44;
    const vmx = 284 + Math.cos(-0.18 + vAng) * 26;
    const vmy = 127 + Math.sin(-0.18 + vAng) * 26;
    ctx.beginPath();
    ctx.moveTo(282, 121);
    ctx.quadraticCurveTo(vmx + 4, vmy - 4, vx1 + 3, vy1 - 2);
    ctx.quadraticCurveTo(vx1 + 4, vy1 + 7, vx1 - 6, vy1 + 8);
    ctx.quadraticCurveTo(vmx - 4, vmy + 6, 280, 133);
    ctx.closePath();
    ctx.fillStyle = '#e87a8a';
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 6. LƯỠI CƠ VÒM GIẢI PHẪU SIÊU RÕ NÉT (đúng dáng vòm cơ tròn dày + vân cơ hình rẻ quạt như ảnh mẫu!)
    const [tx, ty, my, by] = cur.tongue;
    const tipX = mapTX(tx);
    const tipY = mapTY(ty) + (ty < 0 ? jY * 0.35 : 0);
    const midX = 224;
    const midY = mapTY(my);
    const backX = 276;
    const backY = mapTY(by > 0.5 ? by + 0.14 : by);
    const floorY = 224 + jY * 0.42;
    const anchorX = 186; // điểm neo cơ lưỡi sau cằm

    // Đường lưng lưỡi mượt (từ gốc họng -> gốc lưỡi -> thân lưỡi -> đầu lưỡi tròn -> gầm lưỡi -> sàn miệng)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(294, 242); // gốc lưỡi sâu trong họng
    ctx.bezierCurveTo(300, backY + 26, backX + 16, backY, backX - 8, backY);
    ctx.bezierCurveTo(midX + 24, midY - 4, midX - 20, midY - 2, tipX + 16, tipY - 3);
    // Đầu lưỡi bo tròn tự nhiên (không bị nhọn hay dẹt)
    ctx.quadraticCurveTo(tipX - 5, tipY + 1, tipX + 2, tipY + 13);
    // Gầm lưỡi uốn gọn vào sàn miệng sau răng dưới
    ctx.quadraticCurveTo(tipX + 24, tipY + 22, anchorX, floorY - 12);
    ctx.quadraticCurveTo(222, floorY + 6, 286, 248);
    ctx.closePath();

    // Đổ màu gradient cơ lưỡi mềm mại, tươi và nổi bật
    const tGrad = ctx.createRadialGradient(midX, midY + 22, 12, midX + 8, midY + 38, 95);
    tGrad.addColorStop(0, '#ff9aa8');
    tGrad.addColorStop(0.5, '#f05d73');
    tGrad.addColorStop(1, '#c9364e');
    ctx.fillStyle = tGrad;
    ctx.fill();
    ctx.strokeStyle = '#6b1d2b';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Cắt trong hình lưỡi để vẽ vân cơ lưỡi hình rẻ quạt (giống hệt 3 ảnh giải phẫu bạn gửi!)
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 224, 230, 0.36)';
    ctx.lineWidth = 1.6;
    for (let f = 0; f < 7; f++) {
      const k = f / 6;
      const fx = tipX + 16 + k * (backX - tipX - 8);
      const fy = tipY + 10 + (midY - tipY) * Math.sin(k * Math.PI) + (backY - tipY) * k * 0.7;
      ctx.beginPath();
      ctx.moveTo(anchorX + 18, floorY + 2);
      ctx.quadraticCurveTo((anchorX + fx) * 0.5 + 8, (floorY + fy) * 0.5, fx, fy);
      ctx.stroke();
    }
    // Dải highlight bóng sáng dọc sống lưng lưỡi
    ctx.beginPath();
    ctx.moveTo(backX - 10, backY + 5);
    ctx.bezierCurveTo(midX + 20, midY + 2, midX - 20, midY + 4, tipX + 8, tipY + 4);
    ctx.strokeStyle = 'rgba(255, 238, 242, 0.72)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Chấm vàng nhỏ định vị ĐẦU LƯỠI để học viên dễ bám theo chuyển động
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(tipX + 6, tipY + 5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vòng phát sáng vàng tại ĐIỂM CHẠM / KHE XÁT CHÍNH
    const pulseA = 0.4 + 0.45 * Math.sin(clockT * 7.5);
    if (tx <= -1.35) {
      ctx.fillStyle = `rgba(250, 204, 21, ${pulseA})`;
      ctx.beginPath(); ctx.arc(158, 168, 11, 0, Math.PI * 2); ctx.fill();
    } else if (ty >= 0.42 && tx < -0.95) {
      ctx.fillStyle = `rgba(250, 204, 21, ${pulseA})`;
      ctx.beginPath(); ctx.arc(184, 138, 11, 0, Math.PI * 2); ctx.fill();
    } else if (by >= 0.55) {
      ctx.fillStyle = `rgba(250, 204, 21, ${pulseA})`;
      ctx.beginPath(); ctx.arc(276, 132, 11, 0, Math.PI * 2); ctx.fill();
    }

    // 7. XƯƠNG HÀM DƯỚI + RĂNG CỬA TRÊN & RĂNG CỬA DƯỚI CẮM KHÍT VÀO LỢI (giống ảnh giải phẫu!)
    // Xương hàm dưới màu kem nằm trong cằm
    ctx.beginPath();
    ctx.ellipse(166, 224 + jY * 0.82, 15, 22, -0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#f5e1c8';
    ctx.fill();
    ctx.strokeStyle = '#c49b76';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Răng cửa trên (hình răng thuôn nhẹ, chân cắm gọn trong lợi trên!)
    ctx.beginPath();
    ctx.moveTo(154, 140);
    ctx.lineTo(164, 142);
    ctx.quadraticCurveTo(165, 162, 158, 170);
    ctx.quadraticCurveTo(152, 162, 154, 140);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Răng cửa dưới (hơi lùi sau răng trên 4px đúng khớp cắn tự nhiên, chân cắm gọn vào xương hàm dưới!)
    const ltBaseY = 204 + jY * 0.9;
    ctx.beginPath();
    ctx.moveTo(159, ltBaseY);
    ctx.lineTo(169, ltBaseY - 2);
    ctx.quadraticCurveTo(167, ltBaseY - 20, 162, ltBaseY - 28);
    ctx.quadraticCurveTo(156, ltBaseY - 20, 159, ltBaseY);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tô viền sắc môi trên & môi dưới màu san hô dịu để phân biệt rõ môi với da mặt
    ctx.beginPath();
    ctx.moveTo(132 - lipOut * 0.4, 140);
    ctx.quadraticCurveTo(118 - lipOut, 148, 122 - lipOut, 156 + cur.lipsClosed * 6);
    ctx.quadraticCurveTo(134 - lipOut * 0.4, 162 + cur.lipsClosed * 6, 148, 156 + cur.lipsClosed * 4);
    ctx.quadraticCurveTo(146, 146, 132 - lipOut * 0.4, 140);
    ctx.fillStyle = '#f28482';
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(148, 180 + jY - cur.lipsClosed * 8 - cur.labiodental * 10);
    ctx.quadraticCurveTo(llTipX + 6, llTipY - 4, llTipX, llTipY + 6);
    ctx.quadraticCurveTo(llTipX + 4, llTipY + 17, 140, 200 + jY * 0.92);
    ctx.quadraticCurveTo(150, 194 + jY * 0.92, 148, 180 + jY - cur.lipsClosed * 8 - cur.labiodental * 10);
    ctx.fillStyle = '#f28482';
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (cur.labiodental > 0.5) {
      ctx.fillStyle = `rgba(250, 204, 21, ${pulseA})`;
      ctx.beginPath(); ctx.arc(156, 170, 10, 0, Math.PI * 2); ctx.fill();
    }

    // 8. CUỐNG HỌNG / DÂY THANH QUẢN (rõ nét trong ống khí quản tại x=312, y=262)
    const voiced = !!target.voiced;
    const vibX = voiced ? Math.sin(clockT * 60) * 3.2 : 0;
    if (voiced) {
      for (let i = 0; i < 2; i++) {
        const rp = (clockT * 1.8 + i * 0.5) % 1;
        const rad = 14 + rp * 26;
        ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - rp) * 0.85})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(312, 262, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = voiced ? '#ef4444' : '#94a3b8';
    ctx.strokeStyle = voiced ? '#991b1b' : '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(297 + vibX, 255, 30, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = voiced ? '#fef08a' : '#e2e8f0';
    ctx.fillRect(303 + vibX, 260, 18, 3);

    // 9. LUỒNG KHÍ CHUYỂN ĐỘNG MƯỢT (Xanh dương miệng · Cam bật hơi · Xanh lá khoang mũi)
    const airSpeed = target.air === 'fricative' ? 0.72 : target.air === 'plosive' ? (burst ? 1.2 : 0.16) : 0.5;
    const airCol = target.air === 'nasal' ? '#16a34a' : target.air === 'plosive' ? '#f59e0b' : '#0284c7';
    for (let i = 0; i < AIR_N; i++) {
      airPhase[i] = (airPhase[i] + dt * speed * airSpeed) % 1;
      const p = airPhase[i];
      const pt = sampleAir(p, target.air, jY);
      const jit = target.air === 'fricative' && p > 0.6 ? Math.sin(clockT * 45 + i) * 3.5 : 0;
      const rad = 2.6 + Math.sin(p * Math.PI) * 2.4;
      ctx.fillStyle = airCol;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + jit, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  rafId = requestAnimationFrame(tick);

  activeCleanup = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}
