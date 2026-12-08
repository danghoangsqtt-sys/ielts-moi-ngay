// Vẽ biểu đồ SVG thuần gọn nhẹ (không thư viện) cho IELTS Writing Task 1 (Task 3.1).
import { esc } from './utils.js';

export function chartSVG(ch) {
  if (!ch || !Array.isArray(ch.series) || !ch.series.length) return '';
  const W = 340, H = 200, padL = 34, padR = 14, padT = 26, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const allVals = ch.series.flatMap((s) => s.values);
  const maxV = Math.max(10, Math.ceil(Math.max(...allVals) / 10) * 10);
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
