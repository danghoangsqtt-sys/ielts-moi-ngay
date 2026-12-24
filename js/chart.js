// Vẽ biểu đồ SVG thuần gọn nhẹ (không thư viện) cho IELTS Writing Task 1 (Task 3.1).
import { esc } from './utils.js';

export function chartSVG(ch) {
  if (!ch) return '';
  const PAL = ['#2383e2', '#448361', '#cb912f', '#9065b0', '#d44c47', '#0891b2'];
  if (ch.kind === 'table' && Array.isArray(ch.rows) && ch.rows.length) {
    const head = Array.isArray(ch.headers) && ch.headers.length
      ? `<thead><tr>${ch.headers.map((h) => `<th>${esc(String(h))}</th>`).join('')}</tr></thead>`
      : '';
    const body = ch.rows.map((r) => `<tr>${r.map((c, j) => (j ? `<td>${esc(String(c))}</td>` : `<th>${esc(String(c))}</th>`)).join('')}</tr>`).join('');
    return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:6px">${esc(ch.title || '')}</div>
      <div class="t1-tbl-wrap"><table class="t1-tbl">${head}<tbody>${body}</tbody></table></div></div>`;
  }
  if (ch.kind === 'pie' && Array.isArray(ch.pies) && ch.pies.length) {
    const names = (ch.pies[0]?.rows || []).map((r) => r[0]);
    const renderOne = (pie) => {
      const tot = (pie.rows || []).reduce((s, r) => s + Number(r[1] || 0), 0) || 1;
      let ang = -Math.PI / 2;
      const segs = (pie.rows || []).map(([, val], k) => {
        const v = Number(val || 0);
        const a0 = ang; const a1 = ang + (v / tot) * Math.PI * 2; ang = a1;
        const big = a1 - a0 > Math.PI ? 1 : 0;
        const pt = (a, r = 48) => `${(58 + r * Math.cos(a)).toFixed(1)},${(58 + r * Math.sin(a)).toFixed(1)}`;
        const mid = (a0 + a1) / 2;
        const [lx, ly] = pt(mid, 31).split(',');
        return `<path d="M58,58 L${pt(a0)} A48,48 0 ${big} 1 ${pt(a1)} Z" fill="${PAL[k % PAL.length]}" stroke="#fff" stroke-width="1.5"/>${v >= 6 ? `<text x="${lx}" y="${(+ly + 3.5).toFixed(1)}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${v}%</text>` : ''}`;
      }).join('');
      return `<div class="wb-pie-one"><svg viewBox="0 0 116 116" width="116" height="116" role="img" aria-label="${esc(pie.label || '')}">${segs}</svg>${pie.label ? `<div class="small muted center"><b>${esc(pie.label)}</b></div>` : ''}</div>`;
    };
    const legend = names.map((nm, k) => `<span class="cleg"><i style="background:${PAL[k % PAL.length]}"></i>${esc(nm)}</span>`).join('');
    return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:6px">${esc(ch.title || '')}</div>
      <div class="wb-pies">${ch.pies.map(renderOne).join('')}</div>
      <div class="row center" style="justify-content:center;gap:10px;margin-top:6px;flex-wrap:wrap">${legend}</div></div>`;
  }
  if (ch.kind === 'process' && Array.isArray(ch.steps) && ch.steps.length) {
    return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:8px">${esc(ch.title || '')}</div>
      <div class="wb-proc">${ch.steps.map((st, idx) => `<div class="wb-proc-step"><span class="tag blue">${idx + 1}</span><span>${esc(st.replace(/^\d+\.\s*/, ''))}</span></div>${idx < ch.steps.length - 1 ? '<div class="wb-proc-arr">↓</div>' : ''}`).join('')}</div></div>`;
  }
  if (ch.kind === 'map' && ch.before && ch.after) {
    const col = (side, cls) => `<div class="wb-map-col ${cls}"><div class="wb-map-yr">${esc(side.year || '')}</div><ul>${(side.zones || []).map((z) => `<li>${esc(z)}</li>`).join('')}</ul></div>`;
    return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:8px">${esc(ch.title || '')}</div>
      <div class="wb-map-grid">${col(ch.before, 'is-before')}${col(ch.after, 'is-after')}</div></div>`;
  }
  if (ch.kind === 'mixed' && ch.bar && ch.table) {
    const mx = Math.max(10, ...(ch.bar.values || [10]));
    const u = ch.bar.unit || '%';
    const bars = (ch.bar.labels || []).map((lb, i) => {
      const v = Number(ch.bar.values?.[i] || 0);
      return `<div class="t1-bar"><span class="t1-bn">${esc(lb)}</span><span class="t1-bt"><i style="width:${Math.round((v / mx) * 100)}%;background:${PAL[i % PAL.length]}">${v}${esc(u)}</i></span></div>`;
    }).join('');
    const head = `<thead><tr>${(ch.table.headers || []).map((h) => `<th>${esc(String(h))}</th>`).join('')}</tr></thead>`;
    const body = (ch.table.rows || []).map((r) => `<tr>${r.map((c, j) => (j ? `<td>${esc(String(c))}</td>` : `<th>${esc(String(c))}</th>`)).join('')}</tr>`).join('');
    return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:6px">${esc(ch.title || '')}</div>
      <div style="margin-bottom:10px">${bars}</div>
      <div class="t1-tbl-wrap"><table class="t1-tbl">${head}<tbody>${body}</tbody></table></div></div>`;
  }
  if (!Array.isArray(ch.series) || !ch.series.length) return '';
  const allVals = ch.series.flatMap((s) => s.values);
  const maxV = Math.max(10, Math.ceil(Math.max(...allVals) / 10) * 10);
  const padL = maxV >= 100 || (ch.unit || '').length >= 2 ? 44 : 34;
  const W = 340, H = 200, padR = 14, padT = 26, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yOf = (v) => padT + plotH - (v / maxV) * plotH;
  const n = ch.labels.length;

  // Đường lưới ngang (4 mốc)
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(maxV * f);
    const y = yOf(v);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(55,53,47,.1)" stroke-width="1"/>
      <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="rgba(55,53,47,.55)">${v}${esc(ch.unit || '')}</text>`;
  }).join('');

  let shapes = '';
  if (ch.kind === 'line') {
    const xOf = (i) => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    shapes = ch.series.map((s) => {
      const pts = s.values.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
      const dots = s.values.map((v, i) => `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(v).toFixed(1)}" r="3.2" fill="${esc(s.color)}"/><text x="${xOf(i).toFixed(1)}" y="${(yOf(v) - 6).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="${esc(s.color)}" font-weight="600">${v}</text>`).join('');
      return `<polyline fill="none" stroke="${esc(s.color)}" stroke-width="2.2" points="${pts}"/>${dots}`;
    }).join('');
    shapes += ch.labels.map((lb, i) => `<text x="${xOf(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="9.5" fill="rgba(55,53,47,.75)">${esc(lb)}</text>`).join('');
  } else {
    const groupW = plotW / n;
    const m = ch.series.length;
    const barW = Math.min(26, (groupW * 0.74) / m);
    shapes = ch.labels.map((lb, i) => {
      const gx = padL + i * groupW + (groupW - barW * m) / 2;
      const bars = ch.series.map((s, j) => {
        const v = s.values[i] || 0;
        const y = yOf(v); const h = Math.max(1, padT + plotH - y);
        const x = gx + j * barW;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(barW - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${esc(s.color)}"/>
          <text x="${(x + (barW - 2) / 2).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="rgba(55,53,47,.75)" font-weight="600">${v}</text>`;
      }).join('');
      return bars + `<text x="${(padL + i * groupW + groupW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="9.5" fill="rgba(55,53,47,.75)">${esc(lb)}</text>`;
    }).join('');
  }

  const legend = ch.series.map((s) => `<span class="cleg"><i style="background:${esc(s.color)}"></i>${esc(s.name)}</span>`).join('');
  return `<div class="chartbox"><div class="small muted center" style="font-weight:600;margin-bottom:4px">${esc(ch.title || '')}</div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:360px;margin:0 auto" role="img" aria-label="${esc(ch.title || 'Chart')}">${grid}${shapes}</svg>
    <div class="row center" style="justify-content:center;gap:12px;margin-top:4px">${legend}</div></div>`;
}

// Biểu đồ đường nét mảnh kiểu Notion cho Band ước tính theo tuần (Phase 4 · Task 4.2)
const shortWeek = (w) => (typeof w === 'string' && w.length >= 10 ? `${w.slice(8, 10)}/${w.slice(5, 7)}` : String(w || ''));
const fmtBand = (b) => (Number.isInteger(b) ? `${b}.0` : String(b));

export function bandChartSVG(reports = [], target = 6.5, skillsMeta = {}) {
  if (!Array.isArray(reports) || reports.length < 2) return '';
  const list = reports.slice(-10);
  const vals = list.map((r) => Number(r.estBand) || 0);
  const minV = Math.max(0, Math.floor(Math.min(...vals, target) - 0.5));
  const maxV = Math.min(9, Math.ceil(Math.max(...vals, target) + 0.5));
  const span = Math.max(1, maxV - minV);

  const W = 340, H = 176, padL = 32, padR = 16, padT = 22, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xOf = (i) => padL + (list.length === 1 ? plotW / 2 : (i / (list.length - 1)) * plotW);
  const yOf = (v) => padT + plotH - ((v - minV) / span) * plotH;

  // Đường lưới ngang nét mảnh
  const steps = Math.min(5, Math.max(3, Math.round(span)));
  const grid = Array.from({ length: steps + 1 }, (_, i) => {
    const v = +(minV + (span * i) / steps).toFixed(1);
    const y = yOf(v);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(55,53,47,.08)" stroke-width="1"/>
      <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="rgba(55,53,47,.5)">${fmtBand(v)}</text>`;
  }).join('');

  // Đường mục tiêu đứt nét
  const ty = yOf(target);
  const goalLine = target >= minV && target <= maxV
    ? `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${W - padR}" y2="${ty.toFixed(1)}" stroke="#4caf7d" stroke-width="1.1" stroke-dasharray="3 3"/>
       <text x="${W - padR}" y="${(ty - 4).toFixed(1)}" text-anchor="end" font-size="8" fill="#4caf7d">Mục tiêu ${fmtBand(target)}</text>`
    : '';

  // Đường nét mảnh + vùng tô nhẹ bên dưới
  const pts = list.map((r, i) => `${xOf(i).toFixed(1)},${yOf(Number(r.estBand) || 0).toFixed(1)}`).join(' ');
  const area = `${padL},${padT + plotH} ${pts} ${xOf(list.length - 1).toFixed(1)},${padT + plotH}`;
  const dots = list.map((r, i) => {
    const v = Number(r.estBand) || 0;
    const x = xOf(i).toFixed(1); const y = yOf(v).toFixed(1);
    const showVal = list.length <= 6 || i === 0 || i === list.length - 1 || i % 2 === 0;
    return `<circle cx="${x}" cy="${y}" r="2.8" fill="#fff" stroke="#2f6fd6" stroke-width="1.6"/>
      ${showVal ? `<text x="${x}" y="${(yOf(v) - 6).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="#37352f" font-weight="600">${fmtBand(v)}</text>` : ''}`;
  }).join('');

  const xLabels = list.map((r, i) => {
    const show = list.length <= 6 || i === 0 || i === list.length - 1 || i % 2 === 0;
    return show ? `<text x="${xOf(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="8.5" fill="rgba(55,53,47,.65)">${esc(shortWeek(r.week || r.date))}</text>` : '';
  }).join('');

  // So sánh 7 kỹ năng ước tính giữa tuần mới nhất và tuần trước đó
  const cur = list[list.length - 1];
  const prev = list[list.length - 2];
  const skKeys = Object.keys(skillsMeta);
  const skillBars = cur?.skills && skKeys.length
    ? `<div class="bskills">${skKeys.map((k) => {
      const v = Number(cur.skills[k] ?? 0);
      const pv = prev?.skills?.[k];
      const diff = pv != null ? +(v - Number(pv)).toFixed(1) : 0;
      const dTag = diff > 0 ? `<span class="bdelta up">+${diff}</span>` : diff < 0 ? `<span class="bdelta dn">${diff}</span>` : '<span class="bdelta">–</span>';
      return `<div class="statrow"><span class="sn">${skillsMeta[k].em} ${esc(skillsMeta[k].name)}</span><span class="sb"><i style="width:${Math.min(100, (v / 9) * 100)}%;background:${esc(skillsMeta[k].color)}"></i></span><b style="width:32px;text-align:right">${fmtBand(v)}</b>${dTag}</div>`;
    }).join('')}</div>`
    : '';

  return `<div class="chartbox bandchart">
    <div class="row" style="justify-content:space-between;margin-bottom:4px">
      <span class="small" style="font-weight:600">Band ước tính theo tuần</span>
      <span class="tag blue">ước tính</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:360px;margin:0 auto" role="img" aria-label="Biểu đồ Band ước tính theo tuần">
      ${grid}${goalLine}
      <polygon points="${area}" fill="rgba(47,111,214,.07)"/>
      <polyline fill="none" stroke="#2f6fd6" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/>
      ${dots}${xLabels}
    </svg>
    ${skillBars}
    <div class="muted small" style="margin-top:6px;font-size:.74rem">* Band ước tính từ bài kiểm tra đầu vào, thi thử và chỉ số tự học — không thay thế điểm thi IELTS thật.</div>
  </div>`;
}
