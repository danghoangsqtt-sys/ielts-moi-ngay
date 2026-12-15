// Lộ trình Writing từng bậc (v3.2.0): dùng chung cho Task 1 (15 chặng · đủ 7 dạng biểu đồ) và Task 2 (9 chặng · đủ 5 dạng đề).
// Mỗi chặng: Ôn nhanh (quy tắc + khung câu) → trắc nghiệm, ráp câu, tự viết 1 câu → kết quả.
// Câu sai được làm lại ở cuối chặng (không mất lượt); sao tính theo số câu đúng ngay lần đầu.
// Chặng sau mở khi xong chặng trước. Tiến độ ở meta `writeT1Path` / `writeT2Path` = { done: { [chặng]: sao } }.
// Chặng mới chỉ nối thêm vào cuối mảng steps, nên tiến độ cũ (theo số thứ tự) giữ nguyên, không cần migration.
import { esc, shuffle, norm, wordsOf, haptic } from './utils.js';
import { getMeta, updateMeta } from './db.js';

const PATHS = {
  t1: { file: './data/writing/task1-path.json', meta: 'writeT1Path', data: null, active: null, book: false },
  t2: { file: './data/writing/task2-path.json', meta: 'writeT2Path', data: null, active: null, book: false },
};
let cur = PATHS.t1;

async function loadData(P) {
  if (P.data) return P.data;
  const r = await fetch(P.file);
  if (!r.ok) throw new Error('Không tải được dữ liệu lộ trình Viết.');
  P.data = await r.json();
  return P.data;
}

export function resetT1Path() { PATHS.t1.active = null; }
export function resetT2Path() { PATHS.t2.active = null; }

const isOpen = (done, i) => i === 0 || (done[i - 1] || 0) > 0;
const starsStr = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
const nextIdx = (data, done) => data.steps.findIndex((_, i) => !(done[i] > 0));

export function viewT1Path(el, ctx) { return viewPath(PATHS.t1, el, ctx); }
export function viewT2Path(el, ctx) { return viewPath(PATHS.t2, el, ctx); }

async function viewPath(P, el, ctx) {
  cur = P;
  let data;
  try {
    data = await loadData(P);
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const prog = (await getMeta(P.meta, null)) || { done: {} };
  if (P.active) return renderSession(el, data, P.active, ctx);
  renderHub(el, data, prog, ctx);
}

/* ---------- Biểu đồ mẫu (số giả định, tự vẽ) ---------- */
// Các kiểu: bar, line, pie, table, process, map, mixed (ghép 2 kiểu), prompt (đề Task 2).
const COLS = ['#2383e2', '#d44c47', '#448361', '#cb912f', '#9065b0', '#787774'];
function chartHTML(data, key) {
  const ch = data.charts?.[key];
  if (!ch) return '';
  if (ch.type === 'prompt') {
    return `<div class="t2-prompt"><div class="t2-pk">${esc(ch.kind || 'Đề Task 2')}</div>${esc(ch.text)}</div>`;
  }
  return `<figure class="t1-chart" aria-label="${esc(ch.title)}"><figcaption>${esc(ch.title)}</figcaption>${drawChart(ch)}</figure>`;
}

function drawChart(ch) {
  if (ch.type === 'bar') {
    const mx = Math.max(...ch.rows.map((r) => r[1]));
    const u = ch.unit ?? '%';
    return ch.rows.map(([n, v]) => `<div class="t1-bar"><span class="t1-bn">${esc(n)}</span><span class="t1-bt"><i class="${v === mx ? 't1-max' : ''}" style="width:${(v / mx) * 100}%">${v}${esc(u)}</i></span></div>`).join('');
  }
  if (ch.type === 'line') {
    const W = 350, H = 150, x = (i) => 34 + i * 56, y = (v) => 130 - v * 1.4;
    return `<svg viewBox="0 0 ${W} ${H + 14}" role="img">
      ${[0, 40, 80].map((t) => `<line x1="28" x2="${W - 84}" y1="${y(t)}" y2="${y(t)}" stroke="rgba(55,53,47,.12)"/><text x="24" y="${y(t) + 4}" font-size="10" text-anchor="end" fill="rgba(55,53,47,.55)">${t}</text>`).join('')}
      ${ch.years.map((yr, i) => `<text x="${x(i)}" y="${H + 8}" font-size="10" text-anchor="middle" fill="rgba(55,53,47,.55)">${yr}</text>`).join('')}
      ${ch.series.map(([n, vals], k) => `<polyline fill="none" stroke="${COLS[k]}" stroke-width="2.5" points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/><text x="${x(vals.length - 1) + 6}" y="${y(vals[vals.length - 1]) + 4}" font-size="11" font-weight="600" fill="${COLS[k]}">${esc(n)}</text>`).join('')}
    </svg>`;
  }
  if (ch.type === 'pie') {
    // Một hoặc hai hình tròn (vd. 2 năm) cạnh nhau, chú thích chung bên dưới.
    const pies = ch.pies || [{ label: '', rows: ch.rows }];
    const names = pies[0].rows.map((r) => r[0]);
    const one = (pie) => {
      const tot = pie.rows.reduce((t, r) => t + r[1], 0) || 1;
      let ang = -Math.PI / 2;
      const segs = pie.rows.map(([, v], k) => {
        const a0 = ang, a1 = ang + (v / tot) * Math.PI * 2; ang = a1;
        const big = a1 - a0 > Math.PI ? 1 : 0;
        const P = (a, r = 52) => `${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`;
        const mid = (a0 + a1) / 2;
        const [lx, ly] = P(mid, 34).split(',');
        return `<path d="M60,60 L${P(a0)} A52,52 0 ${big} 1 ${P(a1)} Z" fill="${COLS[k % COLS.length]}" stroke="#fff" stroke-width="1.5"/>${v >= 6 ? `<text x="${lx}" y="${+ly + 4}" font-size="10" font-weight="600" text-anchor="middle" fill="#fff">${v}%</text>` : ''}`;
      }).join('');
      return `<div class="t1-pie"><svg viewBox="0 0 120 120" role="img">${segs}</svg>${pie.label ? `<div class="small muted center">${esc(pie.label)}</div>` : ''}</div>`;
    };
    return `<div class="t1-pies">${pies.map(one).join('')}</div>
      <div class="t1-legend">${names.map((n, k) => `<span><i style="background:${COLS[k % COLS.length]}"></i>${esc(n)}</span>`).join('')}</div>`;
  }
  if (ch.type === 'table') {
    return `<div class="t1-tbl-wrap"><table class="t1-tbl"><thead><tr>${ch.head.map((h) => `<th>${esc(String(h))}</th>`).join('')}</tr></thead>
      <tbody>${ch.rows.map((r) => `<tr>${r.map((c, j) => (j ? `<td>${esc(String(c))}</td>` : `<th>${esc(String(c))}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  if (ch.type === 'process') {
    return `<ol class="t1-proc">${ch.steps.map((st, k) => `<li><span class="t1-pn">${k + 1}</span><span><b>${esc(st[0])}</b>${st[1] ? `<span class="muted small"> · ${esc(st[1])}</span>` : ''}</span></li>`).join('')}</ol>`;
  }
  if (ch.type === 'map') {
    // Hai bản đồ ô lưới cùng khung: mỗi địa điểm là [cột, hàng, rộng, cao, tên, loại].
    const one = (m) => `<div class="t1-map"><div class="small muted center" style="margin-bottom:2px">${esc(m.label)}</div>
      <svg viewBox="0 0 160 132" role="img"><rect x="1" y="1" width="158" height="118" rx="6" fill="#f7f6f3" stroke="rgba(55,53,47,.2)"/>
      ${(m.places || []).map(([c, r, w, h, name, kind]) => {
        const fill = { road: '#e3e2e0', water: '#d3e5ef', green: '#dbeddb', new: '#fdecc8' }[kind] || '#ffffff';
        return `<rect x="${4 + c * 19}" y="${4 + r * 14.5}" width="${w * 19 - 2}" height="${h * 14.5 - 2}" rx="3" fill="${fill}" stroke="rgba(55,53,47,.35)"/><text x="${4 + c * 19 + (w * 19 - 2) / 2}" y="${4 + r * 14.5 + (h * 14.5 - 2) / 2 + 3}" font-size="7.5" text-anchor="middle" fill="#37352f">${esc(name)}</text>`;
      }).join('')}
      ${m.n !== false ? '<text x="156" y="130" font-size="9" font-weight="700" text-anchor="end" fill="rgba(55,53,47,.6)">↑ N (Bắc)</text>' : ''}</svg></div>`;
    return `<div class="t1-maps">${ch.maps.map(one).join('')}</div>`;
  }
  if (ch.type === 'mixed') {
    return ch.parts.map((part) => `<div class="t1-part"><div class="small muted" style="margin:6px 0 4px">${esc(part.title || '')}</div>${drawChart(part)}</div>`).join('');
  }
  return '';
}

const frameById = (data, id) => {
  for (const g of data.frames) for (const f of g.items) if (f[0] === id) return f;
  return null;
};
const frameHTML = (f) => `<details class="t1-frame"><summary><span class="t1-fnum">Khung ${f[0]}</span> ${esc(f[1])}</summary><div class="t1-fex">${esc(f[2])}<div class="muted small">${esc(f[3])}</div></div></details>`;

/* ---------- Trang lộ trình ---------- */
function renderHub(el, data, prog, ctx) {
  const done = prog.done || {};
  const n = data.steps.length;
  const passed = data.steps.filter((_, i) => done[i] > 0).length;
  const stars = Object.values(done).reduce((a, b) => a + (b || 0), 0);
  const nx = nextIdx(data, done);
  const cta = nx >= 0
    ? `<button class="btn primary block vp-cta" id="t1Go" data-i="${nx}"><span>▶ ${passed ? 'Học tiếp' : 'Bắt đầu'} Chặng ${nx + 1}: ${esc(data.steps[nx].t)}</span><small>${data.steps[nx].qs.length} câu · khoảng 5–7 phút</small></button>`
    : `<div class="callout blue" style="margin:10px 0 0"><div class="ci">🏔️</div><div class="grow small">Bạn đã đi hết ${n} chặng! ${data.endMsg || ''}</div></div>`;

  el.innerHTML = `
  <div class="card vp-head">
    <div class="row" style="gap:8px;align-items:flex-start">
      <div class="grow">
        <b style="font-size:.98rem">${data.em || '📊'} ${esc(data.title)}</b>
        <div class="muted small">${esc(data.subtitle)}. Mỗi chặng: ôn nhanh quy tắc → luyện câu → tự viết 1 câu.</div>
      </div>
      <span class="tag ${passed >= n ? 'green' : 'blue'}" style="flex:none">${passed}/${n} chặng</span>
    </div>
    <div class="progress" style="margin:10px 0 6px"><i style="width:${Math.round((passed / n) * 100)}%"></i></div>
    <div class="small muted">⭐ ${stars}/${n * 3} sao · Câu sai được làm lại ở cuối chặng, không bị loại.</div>
    ${cta}
  </div>

  ${data.tiers.map((t) => `
    <div class="vp-grp">${esc(t.title)} <span class="muted" style="font-weight:400">· ${esc(t.desc)}</span></div>
    <div class="vp-path">
      ${t.steps.map((i) => {
        const s = data.steps[i];
        const ok = isOpen(done, i);
        const st = done[i] || 0;
        const isNext = i === nx;
        return `<button class="vp-node ${st ? 'done' : ''} ${isNext ? 'next' : ''} ${ok ? '' : 't1-locked'}" data-i="${i}" ${ok ? '' : 'aria-disabled="true"'}>
          <span class="vp-num">${st ? '✓' : ok ? i + 1 : '🔒'}</span>
          <span class="grow" style="min-width:0;text-align:left">
            <span><b>${s.em} Chặng ${i + 1}: ${esc(s.t)}</b>${isNext ? ' <span class="tag blue" style="margin-left:4px">Tiếp theo</span>' : ''}</span>
            <span class="vp-prev">${ok ? `${esc(s.d)} · ${s.qs.length} câu` : `Xong Chặng ${i} để mở`}</span>
          </span>
          <span class="vp-side">${st ? `<span class="vp-st">${starsStr(st)}</span>` : ''}</span>
        </button>`;
      }).join('')}
    </div>`).join('')}

  <div class="card" style="margin-top:14px">
    <button class="btn block" id="t1Book" aria-expanded="${cur.book}">📒 ${esc(data.bookTitle || 'Sổ tay khung câu')} ${cur.book ? '▴' : '▾'}</button>
    ${cur.book ? `<div class="muted small" style="margin:8px 0 4px">Chạm từng khung để xem ví dụ và nghĩa. Học xong bậc dưới rồi mới sang bậc trên.</div>
      ${data.frames.map((g) => `<div class="vp-grp" style="margin-top:10px">${esc(g.tier)}</div>${g.items.map(frameHTML).join('')}`).join('')}` : ''}
  </div>
  <div class="muted small" style="margin:10px 2px">${esc(data.note)}</div>`;

  const start = (i) => { if (!isOpen(done, i)) return; cur.active = newSession(data, i, done); renderSession(el, data, cur.active, ctx); window.scrollTo(0, 0); };
  el.querySelector('#t1Go')?.addEventListener('click', (e) => start(+e.currentTarget.dataset.i));
  el.querySelectorAll('.vp-node[data-i]').forEach((b) => { b.onclick = () => start(+b.dataset.i); });
  el.querySelector('#t1Book').onclick = () => { cur.book = !cur.book; renderHub(el, data, prog, ctx); };
}

/* ---------- Một chặng ---------- */
function newSession(data, i, done) {
  const step = data.steps[i];
  return {
    i, step, prevStars: done[i] || 0, phase: 'learn',
    queue: step.qs.map((q) => ({ ...q, oo: q.o ? shuffle(q.o) : null })),
    qi: 0, miss: 0, firstOk: 0, words: 0, result: null,
  };
}

function topBar(S, extra = '') {
  return `<div class="row" style="gap:8px;margin-bottom:8px">
    <button class="btn" id="t1Exit">← Lộ trình</button><span class="grow"></span>${extra}
    <span class="tag blue">Chặng ${S.i + 1}/${cur.data.steps.length}</span>
  </div>`;
}

function renderSession(el, data, S, ctx) {
  if (S.phase === 'learn') return renderLearn(el, data, S, ctx);
  if (S.phase === 'done') return renderDone(el, data, S, ctx);
  return renderQ(el, data, S, ctx);
}

function exit(el, ctx) { cur.active = null; viewPath(cur, el, ctx); window.scrollTo(0, 0); }

function renderLearn(el, data, S, ctx) {
  const s = S.step;
  const charts = [...new Set(s.qs.map((q) => q.c).filter(Boolean))];
  el.innerHTML = `
  ${topBar(S)}
  <div class="card">
    <span class="tag yellow">Ôn nhanh trước khi luyện</span>
    <h2 style="margin:8px 0 6px;font-size:1.15rem">${s.em} ${esc(s.t)}</h2>
    <ul class="t1-learn">${s.learn.map((x) => `<li>${x}</li>`).join('')}</ul>
  </div>
  ${s.frames?.length ? `<div class="card"><div class="muted small" style="margin-bottom:6px">📒 Khung câu dùng trong chặng này (chạm để xem ví dụ)</div>${s.frames.map((id) => frameById(data, id)).filter(Boolean).map(frameHTML).join('')}</div>` : ''}
  ${charts.length ? `<div class="card"><div class="muted small" style="margin-bottom:6px">${esc(data.chartsLabel || '📊 Biểu đồ dùng trong chặng (số giả định)')}</div>${charts.map((c) => chartHTML(data, c)).join('')}</div>` : ''}
  <button class="btn primary block" id="t1Begin" style="margin-top:4px">Bắt đầu luyện · ${s.qs.length} câu</button>`;
  el.querySelector('#t1Exit').onclick = () => exit(el, ctx);
  el.querySelector('#t1Begin').onclick = () => { S.phase = 'quiz'; renderSession(el, data, S, ctx); window.scrollTo(0, 0); };
}

function renderQ(el, data, S, ctx) {
  if (S.qi >= S.queue.length) { S.phase = 'done'; return finish(el, data, S, ctx); }
  const Q = S.queue[S.qi];
  const total = S.step.qs.length;
  const pct = Math.round((Math.min(S.qi, S.queue.length) / S.queue.length) * 100);
  const kind = Q.k === 'build' ? '🧩 Ráp câu' : Q.k === 'write' ? '✍️ Tự viết' : '🎯 Chọn đáp án';
  const qText = esc(Q.q).replace('___', '<span class="vp-blank">?</span>');
  let body = '';
  if (Q.k === 'build') {
    S.pick = []; S.pool = shuffle(Q.p.map((t, j) => ({ t, j })));
    body = `<div class="t1-slot" id="t1Slot"></div><div class="t1-chips" id="t1Pool"></div>
      <button class="btn primary block" id="t1Check" style="margin-top:10px">Kiểm tra</button>`;
  } else if (Q.k === 'write') {
    body = `<textarea id="t1Txt" class="t1-txt" rows="3" placeholder="Viết câu tiếng Anh của bạn ở đây…" autocapitalize="sentences" spellcheck="false"></textarea>
      <div class="muted small" style="margin-top:4px">Gợi ý: viết hoa chữ đầu, kết thúc bằng dấu chấm.</div>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary grow" id="t1Check">Kiểm tra</button><button class="btn" id="t1Model">Xem câu mẫu</button></div>`;
  } else {
    body = `<div class="opts" style="margin-top:12px">${Q.oo.map((o, j) => `<button class="btn opt" data-j="${j}">${esc(o)}</button>`).join('')}</div>`;
  }
  el.innerHTML = `
  ${topBar(S)}
  <div class="progress"><i style="width:${pct}%"></i></div>
  <div class="card" style="margin-top:10px">
    <div class="muted small" style="margin-bottom:8px">${kind} · Câu ${Math.min(S.qi + 1, total)}/${total}${Q.retry ? ' <span class="tag red" style="margin-left:4px">Làm lại</span>' : ''}</div>
    ${Q.c ? chartHTML(data, Q.c) : ''}
    <div class="t1-q">${qText}</div>
    ${body}
    <div id="t1Feed"></div>
  </div>`;
  el.querySelector('#t1Exit').onclick = () => exit(el, ctx);
  if (Q.k === 'build') bindBuild(el, data, S, ctx, Q);
  else if (Q.k === 'write') bindWrite(el, data, S, ctx, Q);
  else bindChoice(el, data, S, ctx, Q);
}

function feedback(el, data, S, ctx, ok, html, { requeue = true } = {}) {
  const Q = S.queue[S.qi];
  if (!Q.retry && !Q.counted) { Q.counted = true; if (ok) S.firstOk += 1; else S.miss += 1; }
  if (!ok && requeue && !Q.retry) S.queue.push({ ...Q, retry: true, counted: true, oo: Q.o ? shuffle(Q.o) : null });
  if (ok) haptic?.(10);
  const feed = el.querySelector('#t1Feed');
  feed.innerHTML = `<div class="t1-fb ${ok ? 'ok' : 'bad'}"><b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng'}</b><div>${html}</div>${!ok && requeue && !Q.retry ? '<div class="muted small" style="margin-top:4px">Câu này sẽ được làm lại ở cuối chặng.</div>' : ''}</div>
    <button class="btn primary block" id="t1Next" style="margin-top:10px">Tiếp tục →</button>`;
  const nb = feed.querySelector('#t1Next');
  nb.onclick = () => { S.qi += 1; renderSession(el, data, S, ctx); };
  nb.focus?.();
}

function bindChoice(el, data, S, ctx, Q) {
  const right = Q.o[Q.a];
  const btns = [...el.querySelectorAll('.opt')];
  btns.forEach((b) => {
    b.onclick = () => {
      const ok = Q.oo[+b.dataset.j] === right;
      btns.forEach((x) => { x.disabled = true; if (Q.oo[+x.dataset.j] === right) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      feedback(el, data, S, ctx, ok, Q.w || '');
    };
  });
}

function bindBuild(el, data, S, ctx, Q) {
  const slot = el.querySelector('#t1Slot');
  const pool = el.querySelector('#t1Pool');
  const draw = () => {
    slot.innerHTML = S.pick.map((p, k) => `<button class="btn t1-chip on" data-k="${k}">${esc(p.t)}</button>`).join('') || '<span class="muted small">Chạm các mảnh bên dưới theo đúng thứ tự</span>';
    pool.innerHTML = S.pool.map((p, k) => `<button class="btn t1-chip" data-k="${k}">${esc(p.t)}</button>`).join('');
    slot.querySelectorAll('button').forEach((b) => { b.onclick = () => { S.pool.push(S.pick.splice(+b.dataset.k, 1)[0]); draw(); }; });
    pool.querySelectorAll('button').forEach((b) => { b.onclick = () => { S.pick.push(S.pool.splice(+b.dataset.k, 1)[0]); draw(); }; });
  };
  draw();
  el.querySelector('#t1Check').onclick = () => {
    if (S.pool.length) { el.querySelector('#t1Feed').innerHTML = '<div class="t1-fb bad">Bạn chưa dùng hết các mảnh.</div>'; return; }
    const ok = S.pick.map((p) => p.t).join(' ') === Q.p.join(' ');
    el.querySelector('#t1Check').remove();
    slot.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    pool.innerHTML = '';
    feedback(el, data, S, ctx, ok, `Câu đúng: <b>${esc(Q.p.join(' '))}</b>`);
  };
}

// Chấm câu tự viết: đủ các cụm bắt buộc, viết hoa đầu câu, có dấu chấm cuối, overview không có số.
// past: lộ trình Task 1 (số liệu năm đã qua → nhắc thì quá khứ), trừ câu có Q.present (quy trình, bản đồ tương lai).
export function checkWrite(text, Q, { past = true } = {}) {
  const t = String(text || '').trim();
  const nt = ` ${norm(t)} `;
  const miss = (Q.need || []).filter((k) => !nt.includes(` ${norm(k)} `));
  const tips = [];
  if (!t) return { ok: false, miss: Q.need || [], tips: ['Bạn chưa viết gì.'] };
  if (Q.noNum && /\d/.test(t)) tips.push('Overview không ghi con số.');
  if (!/^[A-Z]/.test(t)) tips.push('Viết hoa chữ cái đầu câu.');
  if (!/[.!]$/.test(t)) tips.push('Kết thúc câu bằng dấu chấm.');
  if (past && !Q.present && /\b(is|are)\b/i.test(t) && !/\bwas\b|\bwere\b|accounted|rose|fell|went|ranked|came|made/i.test(t)) tips.push('Số liệu năm đã qua → dùng thì quá khứ (was/were…).');
  return { ok: !miss.length && !tips.length, miss, tips };
}

function bindWrite(el, data, S, ctx, Q) {
  const ta = el.querySelector('#t1Txt');
  let tries = 0;
  const reveal = (okMsg) => {
    el.querySelector('#t1Check')?.remove();
    el.querySelector('#t1Model')?.remove();
    ta.readOnly = true;
    S.words += wordsOf(ta.value).length;
    return okMsg;
  };
  el.querySelector('#t1Check').onclick = () => {
    const r = checkWrite(ta.value, Q, { past: !!data.past });
    if (r.ok) {
      const html = reveal(`${tries ? 'Bạn đã sửa đúng. ' : ''}Câu của bạn đạt yêu cầu. Câu mẫu để so sánh: <b>${esc(Q.model)}</b>`);
      // Sửa đúng sau khi được nhắc vẫn báo đúng (đã tính là chưa đúng ngay lần đầu ở lần kiểm tra trước)
      return feedback(el, data, S, ctx, true, html, { requeue: false });
    }
    tries += 1;
    if (!Q.counted) { Q.counted = true; S.miss += 1; }
    el.querySelector('#t1Feed').innerHTML = `<div class="t1-fb bad"><b>Gần được rồi, sửa thêm chút nhé</b>
      ${r.miss.length ? `<div>Còn thiếu: ${r.miss.map((m) => `<code>${esc(m)}</code>`).join(' · ')}</div>` : ''}
      ${r.tips.map((x) => `<div>• ${esc(x)}</div>`).join('')}</div>`;
  };
  el.querySelector('#t1Model').onclick = () => {
    if (!Q.counted) { Q.counted = true; S.miss += 1; }
    const html = reveal(`Câu mẫu: <b>${esc(Q.model)}</b><div class="muted small" style="margin-top:4px">Chép lại câu mẫu một lần vào vở để nhớ khung câu.</div>`);
    feedback(el, data, S, ctx, false, html, { requeue: false });
  };
}

async function finish(el, data, S, ctx) {
  const stars = S.miss === 0 ? 3 : S.miss <= 2 ? 2 : 1;
  S.stars = stars;
  let first = false;
  await updateMeta(cur.meta, (p) => {
    const done = { ...(p?.done || {}) };
    first = !(done[S.i] > 0);
    if (stars > (done[S.i] || 0)) done[S.i] = stars;
    return { ...(p || {}), done, last: Date.now() };
  }, { done: {} });
  try {
    S.result = await ctx.onComplete?.({ step: S.step, idx: S.i, stars, first, better: stars > S.prevStars, words: S.words, total: S.step.qs.length, firstOk: S.firstOk });
  } catch { S.result = ''; }
  renderDone(el, data, S, ctx);
}

function renderDone(el, data, S, ctx) {
  const last = S.i + 1 >= data.steps.length;
  el.innerHTML = `
  ${topBar(S)}
  <div class="card center vp-done">
    <div class="vp-stars">${starsStr(S.stars || 1)}</div>
    <h2 style="margin:6px 0 2px">${last ? '🏔️ Bạn đã lên tới đỉnh!' : `Xong Chặng ${S.i + 1}!`}</h2>
    <div class="muted">Đúng ngay lần đầu <b>${S.firstOk}/${S.step.qs.length}</b> câu${S.miss ? ` · ${S.miss} câu chưa đúng ngay lần đầu` : ' · không sai câu nào'}</div>
    ${S.result ? `<div class="rwline">${esc(S.result)}</div>` : ''}
    <div class="muted small" style="margin-top:8px">${S.stars < 3 ? 'Làm lại chặng để lấy đủ 3 sao: sai rồi sửa là cách nhớ lâu nhất.' : 'Tuyệt vời! Khung câu của chặng này đã nằm trong tay bạn.'}</div>
    <div class="row" style="margin-top:14px;justify-content:center;flex-wrap:wrap;gap:8px">
      ${last ? '' : `<button class="btn primary" id="t1NextStep">▶ Chặng ${S.i + 2}: ${esc(data.steps[S.i + 1].t)}</button>`}
      <button class="btn" id="t1Back">Về lộ trình</button>
      <button class="btn" id="t1Retry">Làm lại chặng này</button>
    </div>
  </div>`;
  el.querySelector('#t1Exit').onclick = () => exit(el, ctx);
  el.querySelector('#t1Back').onclick = () => exit(el, ctx);
  const restart = async (i) => {
    const prog = (await getMeta(cur.meta, null)) || { done: {} };
    cur.active = newSession(data, i, prog.done || {});
    renderSession(el, data, cur.active, ctx);
    window.scrollTo(0, 0);
  };
  el.querySelector('#t1NextStep')?.addEventListener('click', () => restart(S.i + 1));
  el.querySelector('#t1Retry').onclick = () => restart(S.i);
}
