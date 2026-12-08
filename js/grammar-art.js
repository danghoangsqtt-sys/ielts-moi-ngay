// Hình minh hoạ cho khoá Ngữ pháp nền tảng, vẽ bằng SVG từ dữ liệu bài (không dùng hình có bản quyền).
// Các kiểu: train (câu là đoàn tàu), bins (rổ phân loại), tree (cây quyết định), timeline (trục thời gian).
import { esc } from './utils.js';

// Màu theo vai trò trong câu (dùng chung cho hình, bài tập và game)
export const ROLE = {
  S: { c: '#2f6fd6', bg: '#e6efff', vi: 'Chủ ngữ' },
  V: { c: '#d6453d', bg: '#fdeceb', vi: 'Động từ' },
  O: { c: '#2f9e5b', bg: '#e5f6ec', vi: 'Tân ngữ' },
  C: { c: '#8a4fd6', bg: '#f1eafd', vi: 'Bổ ngữ' },
  P: { c: '#d97a1f', bg: '#fdf0e2', vi: 'Nơi chốn' },
  T: { c: '#b8941a', bg: '#fbf5dc', vi: 'Thời gian' },
  M: { c: '#6b6b6b', bg: '#f1f1ef', vi: 'Mức độ' },
  X: { c: '#6b6b6b', bg: '#f1f1ef', vi: '' },
};
const BIN_C = ['#2f6fd6', '#d6453d', '#2f9e5b', '#8a4fd6'];
const tw = (s, px = 7.2) => String(s).length * px; // ước lượng độ rộng chữ
const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${esc(s)}</text>`;

// Câu là đoàn tàu: đầu máy + mỗi toa một thành phần, nhãn vai trò dưới toa
function train(v) {
  const cars = v.cars || [];
  let x = 70; const parts = [];
  for (const c of cars) {
    const R = ROLE[c.r] || ROLE.X; const w = Math.max(64, tw(c.t, 8.4) + 22);
    parts.push(`<g><rect x="${x}" y="26" width="${w}" height="40" rx="7" fill="${R.bg}" stroke="${R.c}" stroke-width="2"/>
      ${T(x + w / 2, 51, c.t, `text-anchor="middle" font-size="15" font-weight="700" fill="${R.c}"`)}
      <circle cx="${x + 14}" cy="72" r="6" fill="#3b3b3b"/><circle cx="${x + w - 14}" cy="72" r="6" fill="#3b3b3b"/>
      ${R.vi ? T(x + w / 2, 96, R.vi, `text-anchor="middle" font-size="11.5" fill="${R.c}" font-weight="600"`) : ''}</g>`);
    x += w + 10;
    if (c !== cars[cars.length - 1]) parts.push(`<line x1="${x - 10}" y1="56" x2="${x}" y2="56" stroke="#3b3b3b" stroke-width="3"/>`);
  }
  const W = Math.max(340, x + 4);
  const loco = `<g><rect x="6" y="18" width="52" height="48" rx="8" fill="#3b3b3b"/><rect x="14" y="26" width="20" height="16" rx="3" fill="#ffe8a3"/>
    <rect x="40" y="6" width="10" height="14" rx="2" fill="#3b3b3b"/><circle cx="20" cy="72" r="7" fill="#3b3b3b"/><circle cx="46" cy="72" r="7" fill="#3b3b3b"/>
    <line x1="58" y1="56" x2="70" y2="56" stroke="#3b3b3b" stroke-width="3"/></g>`;
  return { W, H: 106, body: `<line x1="0" y1="80" x2="${W}" y2="80" stroke="#cfcfcb" stroke-width="2" stroke-dasharray="6 5"/>${loco}${parts.join('')}` };
}

// Rổ phân loại: mỗi rổ một nhãn, emoji và vài từ ví dụ
function bins(v) {
  const n = v.bins.length; const W = 340; const bw = (W - 12 * (n + 1)) / n; const H = 40 + 26 + Math.max(...v.bins.map((b) => (b.items || []).length)) * 22 + 16;
  const body = v.bins.map((b, i) => {
    const x = 12 + i * (bw + 12); const c = b.color || BIN_C[i % 4];
    const fit = (t, max, k) => Math.min(max, (bw - 6) / (String(t).length * k)).toFixed(1); // chữ dài thì thu nhỏ cho vừa rổ
    return `<g><path d="M${x} 52 L${x + bw} 52 L${x + bw - 10} ${H - 6} L${x + 10} ${H - 6} Z" fill="${c}14" stroke="${c}" stroke-width="2"/>
      ${T(x + bw / 2, 22, b.em || '', 'text-anchor="middle" font-size="20"')}${T(x + bw / 2, 44, b.label, `text-anchor="middle" font-size="${fit(b.label, 13.5, 0.62)}" font-weight="700" fill="${c}"`)}
      ${(b.items || []).map((it, k) => T(x + bw / 2, 76 + k * 22, it, `text-anchor="middle" font-size="${fit(it, 13, 0.56)}" fill="#37352f"`)).join('')}</g>`;
  }).join('');
  return { W, H, body };
}

// Cây quyết định: mỗi tầng một câu hỏi; "Có" sang phải ra đáp án, "Không" đi xuống tầng dưới
function tree(v) {
  const rows = []; let n = v.root;
  while (n && n.q) { rows.push(n); n = n.no; }
  const last = n; const W = 340; const rh = 74; const qw = 196; const aw = 104;
  const body = rows.map((r, i) => {
    const y = 8 + i * rh; const yes = r.yes;
    return `<g><rect x="6" y="${y}" width="${qw}" height="46" rx="8" fill="#f7f6f3" stroke="#cfcfcb"/>
      ${wrapText(r.q, 6 + qw / 2, y + 19, 26, 'font-size="12.5" text-anchor="middle" fill="#37352f"')}
      <line x1="${6 + qw}" y1="${y + 23}" x2="${W - aw - 14}" y2="${y + 23}" stroke="#2f9e5b" stroke-width="2" marker-end="url(#ar)"/>
      ${T((6 + qw + W - aw - 10) / 2, y + 17, 'Có', 'text-anchor="middle" font-size="11" fill="#2f9e5b" font-weight="700"')}
      <rect x="${W - aw - 8}" y="${y + 3}" width="${aw}" height="40" rx="8" fill="${yes.c || '#2f6fd6'}"/>
      ${T(W - aw / 2 - 8, y + 28, yes.a, 'text-anchor="middle" font-size="15" font-weight="800" fill="#fff"')}
      <line x1="40" y1="${y + 46}" x2="40" y2="${y + rh - 2}" stroke="#d6453d" stroke-width="2" marker-end="url(#ar2)"/>
      ${T(48, y + 62, 'Không', 'font-size="11" fill="#d6453d" font-weight="700"')}</g>`;
  }).join('');
  const y = 8 + rows.length * rh;
  const end = last ? `<rect x="6" y="${y}" width="${aw + 40}" height="40" rx="8" fill="${last.c || '#6b6b6b'}"/>${T(6 + (aw + 40) / 2, y + 25, last.a, 'text-anchor="middle" font-size="15" font-weight="800" fill="#fff"')}` : '';
  const defs = '<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f9e5b"/></marker><marker id="ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d6453d"/></marker></defs>';
  return { W, H: y + 48, body: defs + body + end };
}
function wrapText(s, x, y, max, o) {
  const words = String(s).split(' '); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  lines.push(cur);
  const y0 = y - (lines.length - 1) * 7 + 4;
  return lines.map((l, i) => T(x, y0 + i * 15, l, o)).join('');
}

// Trục thời gian: quá khứ – bây giờ – tương lai, đánh dấu chấm (một lần), đoạn (kéo dài), sóng (đang diễn ra)
function timeline(v) {
  const W = 340; const H = 110; const X = (p) => (p === 'past' ? 70 : p === 'now' ? 190 : p === 'future' ? 300 : 30 + p * 280);
  const marks = (v.marks || []).map((m) => {
    const c = m.c || '#d6453d';
    if (m.kind === 'span') { const a = X(m.from), b = X(m.to); return `<rect x="${a}" y="42" width="${b - a}" height="12" rx="6" fill="${c}" opacity=".85"/>${m.label ? T((a + b) / 2, 34, m.label, `text-anchor="middle" font-size="12" font-weight="700" fill="${c}"`) : ''}`; }
    if (m.kind === 'wave') { const a = X(m.from ?? 'now') - 34, b = X(m.to ?? 'now') + 34; let d = `M${a} 48`; for (let x = a; x < b; x += 12) d += ` q6 -9 12 0`; return `<path d="${d}" fill="none" stroke="${c}" stroke-width="3"/>${m.label ? T((a + b) / 2, 30, m.label, `text-anchor="middle" font-size="12" font-weight="700" fill="${c}"`) : ''}`; }
    if (m.kind === 'repeat') return [0, 1, 2, 3, 4].map((k) => `<circle cx="${70 + k * 58}" cy="48" r="6" fill="${c}"/>`).join('') + (m.label ? T(190, 30, m.label, `text-anchor="middle" font-size="12" font-weight="700" fill="${c}"`) : '');
    const x = X(m.at); const lx = Math.min(Math.max(x, tw(m.label || '', 6.6) / 2 + 4), W - tw(m.label || '', 6.6) / 2 - 4); // nhãn không tràn khung
    return `<circle cx="${x}" cy="48" r="8" fill="${c}"/>${m.label ? T(lx, 30, m.label, `text-anchor="middle" font-size="12" font-weight="700" fill="${c}"`) : ''}`;
  }).join('');
  return { W, H, body: `<line x1="14" y1="48" x2="${W - 10}" y2="48" stroke="#9b9a97" stroke-width="2" marker-end="url(#tl)"/>
    <defs><marker id="tl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9b9a97"/></marker></defs>
    <line x1="190" y1="38" x2="190" y2="78" stroke="#37352f" stroke-width="2"/>
    ${T(70, 92, 'Quá khứ', 'text-anchor="middle" font-size="12" fill="#787774"')}${T(190, 92, 'Bây giờ', 'text-anchor="middle" font-size="12" font-weight="700" fill="#37352f"')}${T(300, 92, 'Tương lai', 'text-anchor="middle" font-size="12" fill="#787774"')}${marks}` };
}

const KINDS = { train, bins, tree, timeline };
export function artSVG(v) {
  if (!v || !KINDS[v.type]) return '';
  const { W, H, body } = KINDS[v.type](v);
  return `<svg class="gc-art" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(v.alt || 'Hình minh hoạ')}" font-family="inherit">${body}</svg>`;
}

// Câu có [từ] được tô màu theo vai trò: "She [V:reads] [O:books]"
export function roleText(s) {
  return esc(s).replace(/\[([SVOCPTMX]):([^\]]+)\]/g, (_, r, t) => `<b class="gc-role" style="--rc:${ROLE[r].c};--rb:${ROLE[r].bg}">${t}</b>`)
    .replace(/\[([^\]:]+)\]/g, '<b class="gc-hl">$1</b>');
}
