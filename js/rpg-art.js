// Bộ vẽ đồ hoạ 2D phong cách MapleStory × Ghost Online × Pokémon (HTML5 Canvas thuần, sắc nét retina, 0 KB ảnh thêm).

const WEAPON_PALETTES = [
  { name: 'Thô sơ', blade: '#cbd5e1', edge: '#f8fafc', hilt: '#8d6e63', glow: null },
  { name: 'Thép rèn', blade: '#94a3b8', edge: '#e2e8f0', hilt: '#b45309', glow: null },
  { name: 'Bạc ánh trăng', blade: '#bae6fd', edge: '#ffffff', hilt: '#3b82f6', glow: 'rgba(125,211,252,.55)' },
  { name: 'Hoàng kim', blade: '#fde047', edge: '#fef9c3', hilt: '#d97706', glow: 'rgba(250,204,21,.65)' },
  { name: 'Tinh thạch lam', blade: '#67e8f9', edge: '#ecfeff', hilt: '#7c3aed', glow: 'rgba(103,232,249,.75)' },
  { name: 'Thần khí rực lửa', blade: '#fda4af', edge: '#fff1f2', hilt: '#f59e0b', glow: 'rgba(244,63,94,.85)' },
];

export const WEAPON_TIERS = WEAPON_PALETTES;

export function evoStageOf(lv = 1) {
  return lv >= 8 ? 3 : lv >= 4 ? 2 : 1;
}

// Vẽ bóng elip mềm dưới chân nhân vật / quái / nhà
function drawShadow(ctx, x, y, rx, ry = 4, alpha = 0.28) {
  ctx.save();
  ctx.fillStyle = `rgba(15,20,35,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- 1. NỀN PARALLAX ĐA LỚP KIỂU MAPLESTORY / GHOST ONLINE ----
export function drawBackdrop(ctx, zone, camX, CW, CH, t, particles) {
  // Bầu trời 3 dải mượt
  const sky = ctx.createLinearGradient(0, 0, 0, CH);
  sky.addColorStop(0, zone.sky[0]);
  sky.addColorStop(0.62, zone.sky[1]);
  sky.addColorStop(1, zone.sky[2] || zone.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CW, CH);

  // Mặt trời + tia nắng / Trăng + sao
  if (zone.theme === 'night' || zone.theme === 'temple') {
    // Sao lấp lánh
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 73) % CW);
      const sy = 12 + ((i * 41) % 92);
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.003 + i * 1.7));
      ctx.fillStyle = `rgba(255,250,220,${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.3, i % 3 === 0 ? 2 : 1.3);
    }
    // Trăng lưỡi liềm phát sáng (Ghost Online)
    const mx = CW - 66, my = 46;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 44);
    mg.addColorStop(0, zone.theme === 'temple' ? 'rgba(216,180,254,.55)' : 'rgba(254,243,199,.55)');
    mg.addColorStop(1, 'rgba(254,243,199,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = zone.theme === 'temple' ? '#e9d5ff' : '#fef3c7';
    ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.fill();
    if (zone.theme === 'night') {
      ctx.fillStyle = zone.sky[0];
      ctx.beginPath(); ctx.arc(mx + 6, my - 3, 13, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Mặt trời rạng rỡ + tia sáng god-rays
    const sx = zone.theme === 'sunset' ? CW - 84 : 76;
    const sy = zone.theme === 'sunset' ? 58 : 44;
    const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 68);
    sg.addColorStop(0, zone.theme === 'sunset' ? 'rgba(255,190,118,.85)' : 'rgba(255,250,210,.9)');
    sg.addColorStop(0.5, zone.theme === 'sunset' ? 'rgba(255,130,90,.24)' : 'rgba(255,245,190,.2)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = zone.theme === 'sunset' ? '#ffd180' : '#fffde7';
    ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();

    // Mây bồng bềnh MapleStory
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 118 - camX * 0.1 + t * 0.006) % (CW + 110)) - 55;
      const cy = 24 + (i % 3) * 18;
      ctx.fillStyle = zone.theme === 'sunset' ? 'rgba(255,224,194,.6)' : 'rgba(255,255,255,.82)';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy - 5, 16, 0, Math.PI * 2);
      ctx.arc(cx + 30, cy - 2, 13, 0, Math.PI * 2);
      ctx.arc(cx + 40, cy + 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = zone.theme === 'sunset' ? 'rgba(230,150,120,.25)' : 'rgba(186,220,255,.35)';
      ctx.fillRect(cx - 8, cy + 5, 52, 5);
    }
  }

  // Lớp núi xa (parallax 0.16)
  ctx.fillStyle = zone.hill[0];
  ctx.beginPath(); ctx.moveTo(0, CH);
  for (let x = 0; x <= CW + 48; x += 48) {
    const wx = x + camX * 0.16;
    const h = 136 + Math.sin(wx * 0.009) * 26 + Math.cos(wx * 0.021) * 10;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(CW, CH); ctx.closePath(); ctx.fill();

  // Đỉnh tuyết / viền sáng trên núi xa
  if (zone.theme === 'day' || zone.theme === 'meadow') {
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(0, CH);
    for (let x = 0; x <= CW + 48; x += 48) {
      const wx = x + camX * 0.16;
      ctx.lineTo(x, 146 + Math.sin(wx * 0.009) * 26);
    }
    ctx.lineTo(CW, CH); ctx.closePath(); ctx.fill();
  }

  // Lớp đồi trung (parallax 0.34) + bóng cây mờ kiểu MapleStory
  ctx.fillStyle = zone.hill[1];
  ctx.beginPath(); ctx.moveTo(0, CH);
  for (let x = 0; x <= CW + 28; x += 28) {
    const wx = x + camX * 0.34;
    ctx.lineTo(x, 174 + Math.cos(wx * 0.015) * 16 + Math.sin(wx * 0.032) * 5);
  }
  ctx.lineTo(CW, CH); ctx.closePath(); ctx.fill();

  // Rặng cây / tường thành trung cảnh (parallax 0.52)
  const step = 64;
  const startI = Math.floor((camX * 0.52) / step) - 1;
  for (let i = startI; i < startI + 9; i++) {
    const bx = i * step - camX * 0.52;
    if (zone.theme === 'sunset') {
      // Tháp thành cổ xa
      ctx.fillStyle = 'rgba(72,42,60,.45)';
      ctx.fillRect(bx + 10, 142 + (i % 2) * 14, 28, 90);
      ctx.fillRect(bx + 6, 136 + (i % 2) * 14, 10, 8);
      ctx.fillRect(bx + 24, 136 + (i % 2) * 14, 10, 8);
    } else if (zone.theme === 'temple') {
      // Trụ đá cổ & pha lê
      ctx.fillStyle = 'rgba(30,24,62,.65)';
      ctx.fillRect(bx + 16, 132 + (i % 2) * 18, 18, 110);
      ctx.fillStyle = 'rgba(139,92,246,.35)';
      ctx.fillRect(bx + 22, 146 + (i % 2) * 18, 6, 18);
    } else if (zone.theme === 'night') {
      // Rừng thông sương mù Ghost Online
      ctx.fillStyle = 'rgba(26,38,60,.62)';
      ctx.beginPath();
      ctx.moveTo(bx + 24, 128 + (i % 2) * 14);
      ctx.lineTo(bx + 4, 210);
      ctx.lineTo(bx + 44, 210);
      ctx.closePath(); ctx.fill();
    } else {
      // Bụi cây tròn MapleStory
      ctx.fillStyle = 'rgba(76,145,92,.36)';
      ctx.beginPath();
      ctx.arc(bx + 24, 188 + (i % 2) * 8, 22, 0, Math.PI * 2);
      ctx.arc(bx + 44, 194 + (i % 2) * 8, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lớp sương mù mỏng đáy núi
  const mist = ctx.createLinearGradient(0, 155, 0, CH);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(1, zone.mist || 'rgba(255,255,255,.16)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 155, CW, CH - 155);

  // Hạt không khí (cánh hoa đào / đom đóm / lá thu / tro phép)
  if (particles) {
    for (const p of particles) {
      const px = ((p.x - camX * 0.7 + t * p.vx) % (CW + 40) + CW + 40) % (CW + 40) - 20;
      const py = ((p.y + t * p.vy + Math.sin(t * 0.002 + p.ph) * 8) % (CH - 20) + CH - 20) % (CH - 20);
      if (zone.theme === 'night') {
        const a = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.005 + p.ph));
        ctx.fillStyle = `rgba(134,239,172,${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(134,239,172,${(a * 0.25).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      } else if (zone.theme === 'temple') {
        const a = 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.006 + p.ph));
        ctx.fillStyle = `rgba(192,132,252,${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (zone.theme === 'sunset') {
        ctx.save(); ctx.translate(px, py); ctx.rotate(t * 0.002 + p.ph);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // Cánh hoa hồng / trắng bay nhẹ kiểu Henesys
        ctx.save(); ctx.translate(px, py); ctx.rotate(t * 0.0018 + p.ph);
        ctx.fillStyle = p.ph > 3 ? 'rgba(255,192,203,.85)' : 'rgba(255,255,255,.8)';
        ctx.beginPath(); ctx.ellipse(0, 0, 3, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
}

// ---- 2. TẦNG NỀN MAPLESTORY (CỎ UỐN LƯỢN + GẠCH ĐẤT + ĐÁ RÊU) ----
export function drawPlatform(ctx, pf, zone) {
  const { x, y, w, h, main } = pf;
  const isStone = zone.theme === 'sunset' || zone.theme === 'temple';

  // Thân bệ đất / đá
  const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
  bodyG.addColorStop(0, zone.ground[1]);
  bodyG.addColorStop(1, zone.ground[2] || '#3e2723');
  ctx.fillStyle = bodyG;
  if (main) {
    ctx.fillRect(x, y + 6, w, h - 6);
  } else {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 5, w - 4, h - 4, [0, 0, 7, 7]);
    ctx.fill();
  }

  // Hoạ tiết đá/gạch chìm trên thân nền
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  for (let bx = x + 10; bx < x + w - 16; bx += 26) {
    ctx.fillRect(bx, y + 11, 14, 5);
    if (h > 24) ctx.fillRect(bx + 10, y + 22, 16, 6);
  }
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  for (let bx = x + 12; bx < x + w - 18; bx += 38) {
    ctx.fillRect(bx, y + 10, 10, 2);
  }

  // Lớp cỏ / đá phủ mặt trên có viền gợn sóng kiểu MapleStory!
  const topG = ctx.createLinearGradient(0, y - 1, 0, y + 10);
  topG.addColorStop(0, zone.ground[0]);
  topG.addColorStop(1, isStone ? zone.ground[1] : '#2e7d32');
  ctx.fillStyle = topG;
  ctx.beginPath();
  ctx.roundRect(x, y - 1, w, 9, [4, 4, 2, 2]);
  ctx.fill();

  // Viền sáng trên cùng
  ctx.fillStyle = 'rgba(255,255,255,.32)';
  ctx.fillRect(x + 3, y, w - 6, 2);

  // Rìa cỏ rủ / răng cưa đá
  ctx.fillStyle = isStone ? zone.ground[0] : '#388e3c';
  for (let gx = x + 6; gx < x + w - 8; gx += 12) {
    const drop = (gx % 24 === 0) ? 5 : 3;
    ctx.beginPath();
    ctx.arc(gx, y + 7, drop, 0, Math.PI);
    ctx.fill();
  }

  // Ngọn cỏ nhỏ & bông hoa li ti trên nền cỏ
  if (!isStone) {
    for (let gx = x + 14; gx < x + w - 14; gx += 34) {
      ctx.fillStyle = zone.ground[0];
      ctx.fillRect(gx, y - 4, 2, 4);
      ctx.fillRect(gx + 3, y - 3, 2, 3);
      if (gx % 68 === 14) {
        ctx.fillStyle = zone.theme === 'night' ? '#7dd3fc' : '#fde047';
        ctx.fillRect(gx + 10, y - 4, 3, 3);
      }
    }
  }
}

// ---- 3. THANG GỖ & DÂY THỪNG MAPLESTORY ----
export function drawLadder(ctx, ld) {
  const { x, y1, y2 } = ld;
  ctx.save();
  // Bóng thang
  ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 7, y1 + 1); ctx.lineTo(x - 7, y2);
  ctx.moveTo(x + 9, y1 + 1); ctx.lineTo(x + 9, y2);
  ctx.stroke();
  // 2 thanh dọc gỗ ấm
  ctx.strokeStyle = '#9a6332'; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x - 8, y1); ctx.lineTo(x - 8, y2);
  ctx.moveTo(x + 8, y1); ctx.lineTo(x + 8, y2);
  ctx.stroke();
  ctx.strokeStyle = '#d4a373'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 9, y1); ctx.lineTo(x - 9, y2);
  ctx.moveTo(x + 7, y1); ctx.lineTo(x + 7, y2);
  ctx.stroke();
  // Bậc thang ngang
  for (let y = y1 + 8; y < y2 - 2; y += 11) {
    ctx.fillStyle = '#c68b59';
    ctx.fillRect(x - 8, y, 16, 3.2);
    ctx.fillStyle = '#e6ccb2';
    ctx.fillRect(x - 7, y, 14, 1);
  }
  ctx.restore();
}

// ---- 4. CÔNG TRÌNH & CẢNH VẬT KIỂU MAPLESTORY / GHOST ONLINE ----
export function drawProp(ctx, p, t) {
  ctx.save();
  const { kind, x, y } = p;
  if (kind === 'mushroom_house') {
    // Nhà Nấm Henesys kinh điển của MapleStory!
    drawShadow(ctx, x + 38, y + 72, 36, 6, 0.25);
    // Thân nhà màu kem
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.roundRect(x + 12, y + 32, 52, 40, [8, 8, 4, 4]); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.6; ctx.stroke();
    // Cửa gỗ vòm
    ctx.fillStyle = '#92400e';
    ctx.beginPath(); ctx.roundRect(x + 30, y + 48, 16, 24, [8, 8, 0, 0]); ctx.fill();
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(x + 42, y + 60, 1.8, 0, Math.PI * 2); ctx.fill();
    // Cửa sổ sáng ấm
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(x + 21, y + 48, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.2; ctx.stroke();
    // Mái nấm cam đỏ chấm trắng
    const rg = ctx.createLinearGradient(x, y + 4, x, y + 38);
    rg.addColorStop(0, '#f97316'); rg.addColorStop(1, '#dc2626');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 36);
    ctx.quadraticCurveTo(x + 38, y - 6, x + 74, y + 36);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 1.6; ctx.stroke();
    // Chấm tròn trắng trên mái nấm
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(x + 24, y + 22, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 48, y + 18, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 60, y + 28, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'timber_house') {
    // Nhà gỗ châu Âu / Thợ rèn mái ngói xanh
    drawShadow(ctx, x + 40, y + 72, 38, 6, 0.25);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(x + 10, y + 28, 60, 44);
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2;
    ctx.strokeRect(x + 10, y + 28, 60, 44);
    // Dầm gỗ chữ X
    ctx.beginPath(); ctx.moveTo(x + 10, y + 46); ctx.lineTo(x + 70, y + 46); ctx.stroke();
    // Cửa & cửa sổ
    ctx.fillStyle = '#5d4037'; ctx.fillRect(x + 20, y + 48, 16, 24);
    ctx.fillStyle = '#bae6fd'; ctx.fillRect(x + 44, y + 34, 18, 10);
    ctx.strokeRect(x + 44, y + 34, 18, 10);
    // Mái ngói xanh lam
    ctx.fillStyle = '#3b6ea5';
    ctx.beginPath(); ctx.moveTo(x + 3, y + 31); ctx.lineTo(x + 40, y + 4); ctx.lineTo(x + 77, y + 31); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (kind === 'torii') {
    // Cổng Đền Thanh Âm Quan kiểu Ghost Online!
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + 12, y + 16, 7, 56);
    ctx.fillRect(x + 51, y + 16, 7, 56);
    ctx.fillRect(x + 6, y + 22, 58, 6);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(x, y + 14); ctx.quadraticCurveTo(x + 35, y + 8, x + 70, y + 14);
    ctx.lineTo(x + 66, y + 20); ctx.lineTo(x + 4, y + 20); ctx.closePath(); ctx.fill();
    // Bùa giấy vàng treo giữa cổng
    const sway = Math.sin(t * 0.004 + x) * 2;
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 32 + sway * 0.4, y + 27, 6, 12);
  } else if (kind === 'maple_tree') {
    // Cây tán rậm MapleStory (lá xanh hoặc lá phong đỏ cam!)
    const col1 = p.autumn ? '#ea580c' : '#2e7d32';
    const col2 = p.autumn ? '#f97316' : '#43a047';
    const col3 = p.autumn ? '#fdba74' : '#81c784';
    drawShadow(ctx, x + 32, y + 74, 24, 5, 0.22);
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath(); ctx.roundRect(x + 26, y + 40, 12, 34, 3); ctx.fill();
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(x + 28, y + 42, 4, 30);
    ctx.fillStyle = col1;
    ctx.beginPath(); ctx.arc(x + 32, y + 28, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col2;
    ctx.beginPath(); ctx.arc(x + 20, y + 32, 16, 0, Math.PI * 2); ctx.arc(x + 44, y + 32, 16, 0, Math.PI * 2); ctx.arc(x + 32, y + 20, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col3;
    ctx.beginPath(); ctx.arc(x + 26, y + 16, 8, 0, Math.PI * 2); ctx.arc(x + 40, y + 24, 6, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'pine_tree') {
    drawShadow(ctx, x + 26, y + 74, 20, 5, 0.24);
    ctx.fillStyle = '#4e342e'; ctx.fillRect(x + 22, y + 54, 8, 20);
    const cols = ['#1b4332', '#2d6a4f', '#40916c'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.moveTo(x + 26, y + 6 + i * 15);
      ctx.lineTo(x + 6 + i * 2, y + 34 + i * 14);
      ctx.lineTo(x + 46 - i * 2, y + 34 + i * 14);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'lantern') {
    // Đèn lồng treo phát sáng ấm (Ghost Online & MapleStory)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 8, y + 4, 4, 38);
    ctx.fillRect(x + 8, y + 4, 14, 3);
    const gl = 0.8 + 0.2 * Math.sin(t * 0.008 + x);
    const lg = ctx.createRadialGradient(x + 20, y + 16, 2, x + 20, y + 16, 26 * gl);
    lg.addColorStop(0, 'rgba(253,224,71,.75)');
    lg.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + 20, y + 16, 26 * gl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.roundRect(x + 15, y + 9, 10, 13, 4); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2; ctx.stroke();
  } else if (kind === 'rune_pillar') {
    // Trụ cổ phát sáng phép ở Thành Cổ / Đền Bóng Tối
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(x + 6, y + 8, 20, 58, [4, 4, 0, 0]); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4; ctx.stroke();
    const glow = 0.55 + 0.45 * Math.sin(t * 0.005 + x);
    ctx.fillStyle = `rgba(167,139,250,${glow.toFixed(2)})`;
    ctx.fillRect(x + 13, y + 18, 6, 12);
    ctx.fillRect(x + 13, y + 36, 6, 10);
  } else if (kind === 'signpost') {
    ctx.fillStyle = '#78350f'; ctx.fillRect(x + 14, y + 12, 4, 26);
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 6, 28, 12, 3); ctx.fill();
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(x + 6, y + 10, 16, 2); ctx.fillRect(x + 6, y + 14, 12, 1.5);
  }
  ctx.restore();
}

// ---- 5. CỔNG DỊCH CHUYỂN MAPLESTORY ĐA LỚP ----
export function drawPortal(ctx, pt, t) {
  const pulse = 1 + Math.sin(t * 0.006) * 0.08;
  ctx.save();
  ctx.translate(pt.x, pt.y + 24);
  const og = ctx.createRadialGradient(0, 0, 4, 0, 0, 34 * pulse);
  og.addColorStop(0, 'rgba(186,230,253,.9)');
  og.addColorStop(0.5, 'rgba(56,189,248,.45)');
  og.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.ellipse(0, 0, 26 * pulse, 34 * pulse, 0, 0, Math.PI * 2); ctx.fill();

  // Vòng xoáy quay
  ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 14 * pulse, 23 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
  const rot = (t * 0.004) % (Math.PI * 2);
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 17, 0, rot, rot + Math.PI * 1.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.beginPath(); ctx.ellipse(0, 2, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Biển tên cổng
  ctx.save();
  ctx.font = 'bold 8.5px sans-serif';
  const tw = Math.max(72, ctx.measureText(pt.label).width + 14);
  ctx.fillStyle = 'rgba(15,23,42,.82)';
  ctx.beginPath(); ctx.roundRect(pt.x - tw / 2, pt.y - 20, tw, 15, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(125,211,252,.6)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#e0f2fe'; ctx.textAlign = 'center';
  ctx.fillText(pt.label, pt.x, pt.y - 9.5);
  ctx.restore();
}

// ---- 6. RƯƠNG KHO BÁU SÁNG LẤP LÁNH ----
export function drawChest(ctx, ch, opened, t) {
  ctx.save();
  drawShadow(ctx, ch.x + 15, ch.y + 29, 14, 3.5, 0.25);
  if (opened) ctx.globalAlpha = 0.45;
  // Thân rương gỗ viền vàng
  ctx.fillStyle = '#92400e';
  ctx.beginPath(); ctx.roundRect(ch.x + 2, ch.y + 8, 26, 20, 4); ctx.fill();
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
  // Nắp rương cong
  ctx.fillStyle = '#b45309';
  ctx.beginPath(); ctx.roundRect(ch.x + 1, ch.y + 5, 28, 10, [6, 6, 2, 2]); ctx.fill();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6; ctx.stroke();
  // Ổ khoá vàng
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ch.x + 12, ch.y + 13, 6, 7);
  if (!opened) {
    const sy = ch.y - 2 + Math.sin(t * 0.007) * 3;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(ch.x + 15, sy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- 7. NHÂN VẬT CHIBI MAPLESTORY × GHOST ONLINE (CÓ VŨ KHÍ THEO CẤP RÈN!) ----
export function drawHero(ctx, x, y, dir, cls, weaponLv, walkT, moving, jumping, t, tier, showTag = true) {
  const wp = WEAPON_PALETTES[Math.min(WEAPON_PALETTES.length - 1, weaponLv || 0)];
  const bob = moving && !jumping ? Math.abs(Math.sin(walkT)) * -3.5 : Math.sin(t * 0.004) * 1.2;
  const leg = moving && !jumping ? Math.sin(walkT) * 4 : 0;
  const blink = (Math.floor(t / 140) % 28) === 0;

  drawShadow(ctx, x + 16, y + 40, jumping ? 10 : 14, 3.8, jumping ? 0.16 : 0.3);

  ctx.save();
  ctx.translate(x + 16, y + 20 + bob);
  ctx.scale(dir < 0 ? -1 : 1, 1);

  // Áo choàng bay nhẹ phía sau (rất MapleStory/Ghost Online!)
  const capeColor = cls === 'mage' ? '#7c3aed' : cls === 'ranger' ? '#15803d' : '#dc2626';
  const flutter = Math.sin(t * 0.008 + walkT) * 3;
  ctx.fillStyle = capeColor;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-16, 8 + flutter, -14, 18 + flutter * 0.5);
  ctx.lineTo(-2, 14);
  ctx.closePath(); ctx.fill();

  // Chân đi bộ
  ctx.fillStyle = '#334155';
  ctx.beginPath(); ctx.roundRect(-6 + leg * 0.5, 13, 5, 7, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(1 - leg * 0.5, 13, 5, 7, 2); ctx.fill();

  // Thân áo giáp / áo choàng
  const bodyColor = cls === 'mage' ? '#3b82f6' : cls === 'ranger' ? '#22c55e' : '#e2e8f0';
  ctx.fillStyle = bodyColor;
  ctx.beginPath(); ctx.roundRect(-8, 1, 16, 14, 5); ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4; ctx.stroke();
  // Thắt lưng vàng
  ctx.fillStyle = '#f59e0b'; ctx.fillRect(-7, 9, 14, 2.5);

  // Đầu chibi to đặc trưng MapleStory!
  ctx.fillStyle = '#ffedd5';
  ctx.beginPath(); ctx.arc(0, -8, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.3; ctx.stroke();

  // Má hồng dễ thương
  ctx.fillStyle = 'rgba(251,113,133,.35)';
  ctx.beginPath(); ctx.ellipse(-5, -5, 2.3, 1.3, 0, 0, Math.PI * 2); ctx.ellipse(7, -5, 2.3, 1.3, 0, 0, Math.PI * 2); ctx.fill();

  // Mắt anime to long lanh (chớp mắt)
  if (blink) {
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(-1, -8); ctx.moveTo(3, -8); ctx.lineTo(7, -8); ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(-2.5, -8, 2, 2.8, 0, 0, Math.PI * 2); ctx.ellipse(5, -8, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-3, -9.2, 0.9, 0, Math.PI * 2); ctx.arc(4.5, -9.2, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // Tóc & Mũ theo lớp nhân vật
  const hairCol = cls === 'mage' ? '#312e81' : cls === 'ranger' ? '#713f12' : '#1e293b';
  ctx.fillStyle = hairCol;
  ctx.beginPath(); ctx.arc(0, -11, 11.8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  // Tóc mái nhọn
  ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-4, -7); ctx.lineTo(0, -11); ctx.lineTo(4, -7); ctx.lineTo(10, -12); ctx.fill();
  if (cls === 'mage') {
    // Mũ phù thuỷ chóp nhọn
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath(); ctx.moveTo(-14, -15); ctx.lineTo(0, -30); ctx.lineTo(13, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(-10, -17, 20, 3);
  } else if (cls === 'ranger') {
    // Băng đô xanh lá + lông vũ
    ctx.fillStyle = '#16a34a'; ctx.fillRect(-11, -16, 22, 3.5);
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-14, -25); ctx.lineTo(-5, -19); ctx.closePath(); ctx.fill();
  } else {
    // Băng đô đỏ chiến binh + đỉnh giáp
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-11, -16, 22, 3);
  }

  // Vũ khí trên tay — đổi màu & phát hào quang theo cấp rèn (0 → 5)!
  ctx.save();
  ctx.translate(9, 7);
  ctx.rotate(moving ? Math.sin(walkT) * 0.18 - 0.35 : -0.32);
  if (wp.glow) {
    ctx.shadowColor = wp.glow;
    ctx.shadowBlur = 8;
  }
  if (cls === 'mage') {
    ctx.fillStyle = wp.hilt; ctx.fillRect(-1.5, -16, 3, 24);
    ctx.fillStyle = wp.blade;
    ctx.beginPath(); ctx.arc(0, -17, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.5, -18.5, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (cls === 'ranger') {
    ctx.strokeStyle = wp.blade; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-2, -4, 11, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(3, -14); ctx.lineTo(3, 6); ctx.stroke();
  } else {
    // Thanh kiếm MapleStory
    ctx.fillStyle = wp.blade;
    ctx.beginPath(); ctx.moveTo(-2.5, -20); ctx.lineTo(0, -25); ctx.lineTo(2.5, -20); ctx.lineTo(2.5, 0); ctx.lineTo(-2.5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wp.edge; ctx.fillRect(-0.8, -21, 1.4, 20);
    ctx.fillStyle = wp.hilt; ctx.fillRect(-5, 0, 10, 3); ctx.fillRect(-1.5, 3, 3, 5);
  }
  ctx.restore();
  ctx.restore();

  // Nhãn tên + Bậc + cấp vũ khí kiểu MapleStory
  if (showTag) {
    ctx.save();
    const tag = `Bậc ${tier || 0}${weaponLv ? ` · +${weaponLv}` : ''}`;
    ctx.font = 'bold 8px sans-serif';
    const tw = ctx.measureText(tag).width + 10;
    ctx.fillStyle = 'rgba(30,58,138,.88)';
    ctx.beginPath(); ctx.roundRect(x + 16 - tw / 2, y + 42, tw, 12, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(tag, x + 16, y + 50.5);
    ctx.restore();
  }
}

// ---- 8. NPC CHIBI SỐNG ĐỘNG ----
export function drawNpc(ctx, npc, t) {
  const bob = Math.sin(t * 0.0035 + npc.x) * 1.4;
  drawShadow(ctx, npc.x + 18, npc.y + 40, 14, 3.8, 0.25);
  ctx.save();
  ctx.translate(npc.x + 18, npc.y + 20 + bob);
  // Thân áo NPC
  const robe = npc.role === 'quest' ? '#1e40af' : npc.role === 'shop' ? '#b45309' : '#374151';
  ctx.fillStyle = robe;
  ctx.beginPath(); ctx.roundRect(-9, 1, 18, 18, 6); ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.3; ctx.stroke();
  // Đầu chibi
  ctx.fillStyle = '#ffedd5';
  ctx.beginPath(); ctx.arc(0, -8, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2; ctx.stroke();
  // Mắt cười thân thiện
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(-3.5, -8, 1.7, 0, Math.PI * 2); ctx.arc(3.5, -8, 1.7, 0, Math.PI * 2); ctx.fill();
  if (npc.role === 'quest') {
    // Râu trắng + mũ trưởng làng + dấu chấm than vàng nhiệm vụ!
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(0, 7); ctx.lineTo(6, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.arc(0, -14, 10, Math.PI, Math.PI * 2); ctx.fill();
    // Icon ! nổi kiểu MapleStory
    const qy = -32 + Math.sin(t * 0.007) * 2.5;
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, qy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#854d0e'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#713f12'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', 0, qy + 3.5);
  } else if (npc.role === 'shop') {
    // Khăn thương nhân & túi vàng
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, -18, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    // Thợ rèn: băng đô + búa rèn
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-10, -15, 20, 3.5);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(8, -10, 8, 5);
    ctx.fillStyle = '#78350f'; ctx.fillRect(11, -5, 2.5, 13);
  }
  ctx.restore();

  // Nhãn NPC vàng kiểu MapleStory
  ctx.save();
  ctx.font = 'bold 8px sans-serif';
  const tw = ctx.measureText(npc.name).width + 12;
  ctx.fillStyle = 'rgba(254,249,195,.94)';
  ctx.beginPath(); ctx.roundRect(npc.x + 18 - tw / 2, npc.y + 42, tw, 12, 4); ctx.fill();
  ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#713f12'; ctx.textAlign = 'center';
  ctx.fillText(npc.name, npc.x + 18, npc.y + 50.5);
  ctx.restore();
}

// ---- 9. 10 LOÀI QUÁI & LINH THÚ CHIBI (HỖ TRỢ 3 CẤP TIẾN HOÁ KIỂU POKÉMON!) ----
export function drawMobArt(ctx, mobId, cx, cy, scale = 1, dir = 1, t = 0, evoStage = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir * scale, scale);

  // Hào quang tiến hoá (Bậc 2: vòng sáng lam/vàng; Bậc 3: hào quang hoàng kim + vương miện!)
  if (evoStage >= 2) {
    const a = 0.25 + 0.18 * Math.sin(t * 0.006);
    ctx.fillStyle = evoStage >= 3 ? `rgba(250,204,21,${a})` : `rgba(96,165,250,${a})`;
    ctx.beginPath(); ctx.arc(0, 0, evoStage >= 3 ? 23 : 19, 0, Math.PI * 2); ctx.fill();
  }

  const squish = 1 + Math.sin(t * 0.008) * 0.06;

  if (mobId === 'slime') {
    // Slime Xanh trong suốt bóng bẩy kinh điển của MapleStory!
    ctx.scale(1 / squish, squish);
    const sg = ctx.createRadialGradient(-4, -6, 2, 0, 2, 18);
    sg.addColorStop(0, evoStage >= 3 ? '#fef08a' : '#86efac');
    sg.addColorStop(0.65, evoStage >= 2 ? '#10b981' : '#22c55e');
    sg.addColorStop(1, '#15803d');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(-15, 11); ctx.quadraticCurveTo(-16, -12, 0, -13); ctx.quadraticCurveTo(16, -12, 15, 11);
    ctx.quadraticCurveTo(0, 15, -15, 11); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.4; ctx.stroke();
    // Bóng sáng trong suốt + chỏm lá
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(-6, -5, 4, 2.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-4, 2, 2, 0, Math.PI * 2); ctx.arc(5, 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-5, 0.8, 1.2, 1.2); ctx.fillRect(4, 0.8, 1.2, 1.2);
  } else if (mobId === 'bat') {
    const flap = Math.sin(t * 0.016) * 7;
    ctx.fillStyle = evoStage >= 2 ? '#6d28d9' : '#4c1d95';
    // Cánh dơi vỗ nhịp
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-20, -8 + flap); ctx.lineTo(-16, 6 + flap * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(20, -8 + flap); ctx.lineTo(16, 6 + flap * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c3aed';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-3.5, -1, 2.2, 0, Math.PI * 2); ctx.arc(3.5, -1, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (mobId === 'kd-crab') {
    ctx.fillStyle = evoStage >= 2 ? '#ea580c' : '#f97316';
    ctx.beginPath(); ctx.ellipse(0, 3, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.4; ctx.stroke();
    // 2 càng cua giơ cao
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(-14, -5, 5, 0.3, Math.PI * 1.8); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -5, 5, 0.3, Math.PI * 1.8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-5, -4, 3, 0, Math.PI * 2); ctx.arc(5, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-5, -4, 1.4, 0, Math.PI * 2); ctx.arc(5, -4, 1.4, 0, Math.PI * 2); ctx.fill();
  } else if (mobId === 'goblin') {
    // Yêu tinh xanh cầm chùy
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-17, -10); ctx.lineTo(-7, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(17, -10); ctx.lineTo(7, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -3, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.roundRect(-8, 6, 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-3.5, -4, 2.2, 0, Math.PI * 2); ctx.arc(4, -4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#991b1b'; ctx.fillRect(-3.8, -4.5, 1.2, 1.5); ctx.fillRect(3.7, -4.5, 1.2, 1.5);
  } else if (mobId === 'kd-spider') {
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(-8, i * 3); ctx.lineTo(-17, i * 6 + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, i * 3); ctx.lineTo(17, i * 6 + 4); ctx.stroke();
    }
    ctx.fillStyle = '#0f766e'; ctx.beginPath(); ctx.ellipse(0, 1, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(-4, -1, 2, 0, Math.PI * 2); ctx.arc(4, -1, 2, 0, Math.PI * 2); ctx.arc(0, -4, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (mobId === 'skeleton') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(0, -5, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillRect(-5, 3, 10, 5);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-3.5, -5, 2.5, 0, Math.PI * 2); ctx.arc(3.5, -5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(-3.5, -5, 1, 0, Math.PI * 2); ctx.arc(3.5, -5, 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569'; ctx.fillRect(-7, 8, 14, 8);
  } else if (mobId === 'kd-ghost') {
    // U Hồn Thanh Âm kinh điển của Ghost Online (thân ma lơ lửng + lá bùa vàng trên trán!)
    const sway = Math.sin(t * 0.008) * 2;
    const gg = ctx.createLinearGradient(0, -14, 0, 15);
    gg.addColorStop(0, evoStage >= 2 ? '#c4b5fd' : '#e0f2fe');
    gg.addColorStop(1, evoStage >= 2 ? 'rgba(124,58,237,.55)' : 'rgba(56,189,248,.5)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, -3, 12, Math.PI, Math.PI * 2);
    ctx.lineTo(12, 12);
    ctx.quadraticCurveTo(6, 7 + sway, 0, 13);
    ctx.quadraticCurveTo(-6, 7 - sway, -12, 12);
    ctx.closePath(); ctx.fill();
    // Lá bùa vàng Ghost Online trên trán
    ctx.fillStyle = '#fde047'; ctx.fillRect(-3.5, -13, 7, 9);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-1.5, -11, 3, 5);
    // Đôi mắt xanh lam phát sáng
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-4.5, -1, 2, 0, Math.PI * 2); ctx.arc(4.5, -1, 2, 0, Math.PI * 2); ctx.fill();
  } else if (mobId === 'kd-ogre') {
    // Thủ Lĩnh Ogre (to lớn, sừng, rìu chiến)
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-14, -10, 28, 25, 8); ctx.fill();
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6; ctx.stroke();
    // Sừng trắng
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.moveTo(-11, -9); ctx.lineTo(-16, -18); ctx.lineTo(-6, -11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, -9); ctx.lineTo(16, -18); ctx.lineTo(6, -11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-5, -2, 2.5, 0, Math.PI * 2); ctx.arc(5, -2, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (mobId === 'dark-knight') {
    // Hiệp Sĩ Bóng Tối Thành Cổ B2
    ctx.fillStyle = '#312e81';
    ctx.beginPath(); ctx.roundRect(-11, -11, 22, 24, 6); ctx.fill();
    ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(-8, -6, 16, 5);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(-5, -4.5, 3, 2); ctx.fillRect(2, -4.5, 3, 2);
  } else {
    // Rồng Cổ Đại Boss (boss-dragon — cánh lớn vỗ + sừng vàng + lửa!)
    const wf = Math.sin(t * 0.012) * 6;
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-26, -16 + wf); ctx.lineTo(-20, 4 + wf * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(26, -16 + wf); ctx.lineTo(20, 4 + wf * 0.5); ctx.closePath(); ctx.fill();
    const dg = ctx.createLinearGradient(0, -14, 0, 14);
    dg.addColorStop(0, '#ef4444'); dg.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(-11, -21); ctx.lineTo(-3, -13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -11); ctx.lineTo(11, -21); ctx.lineTo(3, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-4.5, -2, 2.5, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // Vương miện tiến hoá Bậc 3
  if (evoStage >= 3) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-7, -15); ctx.lineTo(-5, -22); ctx.lineTo(0, -17); ctx.lineTo(5, -22); ctx.lineTo(7, -15);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1; ctx.stroke();
  }

  ctx.restore();
}

// Render preview dataURL gọn cho Sổ Linh Thú & màn chiến đấu (dùng cùng 1 nét vẽ đồng bộ 100%!)
const previewCache = new Map();
export function mobPreviewURL(mobId, evoStage = 1) {
  const key = `${mobId}:${evoStage}`;
  if (previewCache.has(key)) return previewCache.get(key);
  const c = document.createElement('canvas');
  c.width = 72; c.height = 72;
  const x = c.getContext('2d');
  drawMobArt(x, mobId, 36, 40, 1.25, 1, 0, evoStage);
  const url = c.toDataURL();
  previewCache.set(key, url);
  return url;
}

export function heroPreviewURL(cls, weaponLv = 0) {
  const key = `hero:${cls}:${weaponLv}`;
  if (previewCache.has(key)) return previewCache.get(key);
  const c = document.createElement('canvas');
  c.width = 76; c.height = 76;
  const x = c.getContext('2d');
  x.scale(1.25, 1.25);
  drawHero(x, 14, 14, 1, cls, weaponLv, 0, false, false, 0, 0, false);
  const url = c.toDataURL();
  previewCache.set(key, url);
  return url;
}
