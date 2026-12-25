// Khoá Ngữ pháp nền tảng: 38 bài tự soạn (data/grammar/ch1–6.json, A1 → C1), học theo thứ tự.
// Bài học là các thẻ trượt ngắn: hình ghi nhớ + mẹo nhớ, lý thuyết có hình, ví dụ tô màu, lỗi hay gặp (chạm để lật).
// Luyện tập 8–10 câu: trắc nghiệm, điền từ, xếp câu, tìm lỗi sai, phân loại. Đúng từ 75% thì qua bài, mở bài sau.
// Game "phân loại thần tốc" kèm mỗi bài có trường game.
// EXP chỉ cộng khi trả lời đúng: luyện tập và game mỗi thứ một lần mỗi ngày mỗi bài.
// Tiến độ ở meta 'gcourse' = { done:{id:{best,day}}, paid:{id:day}, games:{id:best}, gpaid:{id:day} } (khoá mới, có mặc định).
import { esc, shuffle, norm, dstr, toast, spk } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { artSVG, roleText } from './grammar-art.js';

export const GC_FILES = [1, 2, 3, 4, 5, 6, 7].map((n) => `./data/grammar/ch${n}.json`);
const GC_EXP = 2; // EXP Ngữ pháp mỗi câu luyện đúng (lượt đầu trong ngày)
const GAME_EXP_MAX = 8; // trần EXP mỗi lượt game đầu trong ngày
export const passOf = (n) => Math.ceil(n * 0.75);

let COURSE = null;
export async function loadCourse() {
  if (COURSE) return COURSE;
  const chs = await Promise.all(GC_FILES.map(async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(r.status); return r.json(); }));
  const lessons = chs.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c.chapter, chTitle: c.title })));
  COURSE = { chapters: chs.map((c) => ({ n: c.chapter, title: c.title })), lessons };
  return COURSE;
}
const progOf = async () => { const p = await getMeta('gcourse', {}); return { done: {}, paid: {}, games: {}, gpaid: {}, ...p }; };
const unlocked = (C, P, i) => i === 0 || !!C.lessons[i]?.openEntry || !!P.done[C.lessons[i - 1].id];
const plain = (s) => String(s).replace(/\[(?:[SVOCPTMX]:)?([^\]]+)\]/g, '$1'); // bỏ đánh dấu màu để máy đọc

export async function courseSummary() {
  try { const C = await loadCourse(); const P = await progOf(); return { total: C.lessons.length, done: C.lessons.filter((l) => P.done[l.id]).length }; } catch { return null; }
}
const fail = (el) => { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được khoá ngữ pháp. Kiểm tra kết nối mạng rồi mở lại.</div></div>'; };
const $ = (el, s) => el.querySelector(s);

/* ---------- Danh sách bài ---------- */
export async function viewCourse(el, ctx) {
  let C; try { C = await loadCourse(); } catch { return fail(el); }
  const P = await progOf(); const nDone = C.lessons.filter((l) => P.done[l.id]).length;
  const next = C.lessons.findIndex((l, i) => !P.done[l.id] && unlocked(C, P, i));
  el.innerHTML = `<div class="callout blue"><div class="ci">📐</div><div class="grow small">Mỗi bài khoảng 10 phút: xem hình ghi nhớ, lướt vài thẻ ngắn, luyện tập rồi chơi game. Đúng từ 75% thì mở bài sau.</div></div>
  <div class="gc-prog"><b>${nDone}/${C.lessons.length}</b> bài đã qua<span class="t-bar"><i style="width:${Math.round((nDone / C.lessons.length) * 100)}%"></i></span></div>
  ${C.chapters.map((ch) => `<div class="section">Chương ${ch.n} · ${esc(ch.title)}</div><div class="list">${C.lessons.map((l, i) => {
    if (l.chapter !== ch.n) return '';
    const d = P.done[l.id]; const open = unlocked(C, P, i);
    return `<button class="item row gc-row ${open ? '' : 'locked'} ${i === next ? 'next' : ''}" data-l="${esc(l.id)}" ${open ? '' : 'disabled'}>
      <span class="gc-n">${d ? '✓' : open ? (l.memo?.em || i + 1) : '🔒'}</span>
      <span class="grow"><b>${esc(l.title)}</b><span class="muted small">${esc(l.en)} · ${esc(l.level)}${d ? ` · đúng ${d.best}/${l.quiz.length}` : ''}${l.game ? ' · 🎮' : ''}${P.games[l.id] ? ` ${P.games[l.id]}đ` : ''}</span></span>
      ${i === next ? '<span class="tag blue">Học tiếp</span>' : ''}</button>`;
  }).join('')}</div>`).join('')}`;
  el.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const l = C.lessons.find((x) => x.id === b.dataset.l); ctx.go('library', 'gram:' + l.id, l.title); });
}

/* ---------- Bài học: thẻ trượt ---------- */
function slidesOf(L) {
  const S = [];
  S.push(`<div class="gc-cover">${L.memo ? `<div class="gc-memo"><div class="gc-memo-h">${L.memo.em} ${esc(L.memo.title)}</div>${artSVG(L.visual)}<p>${esc(L.memo.text)}</p></div>` : ''}
    <p class="small gc-goal">🎯 ${esc(L.goal)}</p></div>`);
  for (const t of L.theory) S.push(`<div class="gc-h">${esc(t.h)}</div>${t.v ? artSVG(t.v) : ''}<p class="gc-p">${esc(t.p)}</p>${t.f ? `<div class="gc-f">${esc(t.f)}</div>` : ''}`);
  S.push(`<div class="gc-h">Ví dụ</div>${L.examples.map((x) => `<div class="gc-ex"><div class="ex">${roleText(x.en)} ${spk(plain(x.en))}</div><div class="muted small">${esc(x.vi)}</div></div>`).join('')}`);
  S.push(`<div class="gc-h">Lỗi hay gặp <span class="muted small">· chạm để xem đúng</span></div>${L.mistakes.map((m, k) => `<button class="gc-flip" data-flip="${k}"><span class="gc-wrong">✗ ${esc(m.wrong)}</span><span class="gc-back"><span class="gc-right">✓ ${esc(m.right)}</span><span class="muted small">${esc(m.why)}</span></span></button>`).join('')}`);
  S.push(`<div class="gc-h">💡 Mẹo IELTS</div><p class="gc-p">${esc(L.tip)}</p>
    <button class="btn primary block" id="gcGo">✍️ Luyện tập ${L.quiz.length} câu</button>
    ${L.game ? `<button class="btn block gc-gamebtn" id="gcGame">🎮 Chơi game: ${esc(L.game.title)}</button>` : ''}
    <p class="muted small">EXP Ngữ pháp chỉ cộng khi trả lời đúng, mỗi bài một lần mỗi ngày.</p>`);
  return S;
}

export async function viewLesson(el, id, ctx, at = 0) {
  let C; try { C = await loadCourse(); } catch { return fail(el); }
  const i = C.lessons.findIndex((l) => l.id === id); const L = C.lessons[i];
  if (!L) return fail(el);
  const P = await progOf();
  if (!unlocked(C, P, i)) { el.innerHTML = '<div class="callout yellow"><div class="ci">🔒</div><div class="grow small">Hoàn thành bài trước để mở bài này.</div></div>'; return; }
  const S = slidesOf(L); let k = Math.min(at, S.length - 1);
  const draw = () => {
    el.innerHTML = `<div class="gc-top"><span class="tag blue">Bài ${i + 1} · ${esc(L.level)}</span><span class="muted small">${k + 1}/${S.length}</span></div>
    <div class="gc-dots">${S.map((_, j) => `<i class="${j === k ? 'on' : j < k ? 'seen' : ''}" data-go="${j}"></i>`).join('')}</div>
    <div class="gc-slide">${S[k]}</div>
    ${k < S.length - 1 ? `<div class="row gc-nav">${k ? '<button class="btn grow" id="gcPrev">‹ Trước</button>' : ''}<button class="btn primary grow" id="gcNextS">Tiếp ›</button></div>
      <button class="gc-skip" id="gcSkip">Bỏ qua, vào luyện tập ›</button>` : '<div class="row gc-nav"><button class="btn grow" id="gcPrev">‹ Xem lại</button></div>'}`;
    $(el, '#gcPrev') && ($(el, '#gcPrev').onclick = () => { k--; draw(); });
    $(el, '#gcNextS') && ($(el, '#gcNextS').onclick = () => { k++; draw(); window.scrollTo(0, 0); });
    $(el, '#gcSkip') && ($(el, '#gcSkip').onclick = () => { k = S.length - 1; draw(); });
    el.querySelectorAll('[data-go]').forEach((d) => d.onclick = () => { k = +d.dataset.go; draw(); });
    el.querySelectorAll('[data-flip]').forEach((b) => b.onclick = () => b.classList.toggle('on'));
    $(el, '#gcGo') && ($(el, '#gcGo').onclick = () => runQuiz(el, C, i, ctx));
    $(el, '#gcGame') && ($(el, '#gcGame').onclick = () => runGame(el, C, i, ctx));
    const sl = $(el, '.gc-slide'); let x0 = null;
    sl.ontouchstart = (e) => { x0 = e.touches[0].clientX; };
    sl.ontouchend = (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) { k = Math.max(0, Math.min(S.length - 1, k + (dx < 0 ? 1 : -1))); draw(); } };
  };
  draw();
}

/* ---------- Luyện tập ---------- */
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fillOk = (q, v) => (Array.isArray(q.a) ? q.a : [q.a]).some((a) => norm(a) === norm(v));
const rightText = (q) => q.type === 'mcq' ? q.options[q.a] : q.type === 'fill' ? (Array.isArray(q.a) ? q.a[0] : q.a)
  : q.type === 'order' ? capFirst(q.a) : q.type === 'spot' ? `"${q.s.split(' ')[q.w]}" → ${q.fix[q.a]}` : 'xem các ô tô đỏ';
const TITLE = { mcq: '', fill: '', order: 'Sắp xếp thành câu đúng', spot: '🔍 Chạm vào chỗ SAI trong câu', sort: '' };

async function runQuiz(el, C, i, ctx) {
  const L = C.lessons[i]; const today = dstr();
  const P0 = await progOf(); const paid = P0.paid[L.id] === today; const N = L.quiz.length; const PASS = passOf(N);
  const items = L.quiz.map((q) => ({ ...q, pool: q.type === 'order' ? shuffle(q.words.map((w, k) => ({ w, k }))) : null, rows: q.type === 'sort' ? shuffle(q.items.map(([t, b], k) => ({ t, b, k }))) : null }));
  const st = { k: 0, score: 0, res: null, val: '', picked: [], choice: -1, tok: -1, put: {} };
  const reset = () => { st.res = null; st.val = ''; st.picked = []; st.choice = -1; st.tok = -1; st.put = {}; };
  const draw = () => {
    const q = items[st.k]; if (!q) return finish();
    let body = ''; let needBtn = true;
    if (q.type === 'mcq') { needBtn = !!st.res; body = `<div class="opts">${q.options.map((o, j) => `<button class="btn opt ${st.res ? (j === q.a ? 'right' : j === st.choice ? 'wrong' : '') : ''}" data-o="${j}" ${st.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`; }
    else if (q.type === 'fill') body = `<input type="text" id="gcAns" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ đáp án" value="${esc(st.val)}" ${st.res ? 'disabled' : ''}>`;
    else if (q.type === 'order') body = `<div class="gc-line">${st.picked.map((p) => `<button class="gc-tile on" data-un="${p.k}" ${st.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('') || '<span class="muted small">Chạm các cụm bên dưới theo đúng thứ tự</span>'}</div>
      <div class="gc-pool">${q.pool.filter((p) => !st.picked.includes(p)).map((p) => `<button class="gc-tile" data-pk="${p.k}" ${st.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('')}</div>`;
    else if (q.type === 'spot') {
      const toks = q.s.split(' ');
      needBtn = !!st.res;
      body = `<div class="gc-spot">${toks.map((t, j) => `<button class="gc-tok ${j === st.tok ? (j === q.w ? 'hit' : 'miss') : ''} ${st.res && j === q.w ? 'hit' : ''}" data-tk="${j}" ${st.tok >= 0 ? 'disabled' : ''}>${esc(t)}</button>`).join(' ')}</div>
        ${st.tok === q.w ? `<div class="muted small" style="margin:10px 0 6px">Đúng chỗ rồi! Sửa thành gì?</div><div class="opts">${q.fix.map((o, j) => `<button class="btn opt ${st.res ? (j === q.a ? 'right' : j === st.choice ? 'wrong' : '') : ''}" data-fx="${j}" ${st.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>` : ''}`;
    } else if (q.type === 'sort') {
      body = `${q.s ? `<div class="gc-sent">${esc(q.s)}</div>` : ''}<div class="gc-sort">${q.rows.map((r) => {
        const v = st.put[r.k]; const bad = st.res && v !== r.b;
        return `<div class="gc-srow ${bad ? 'bad' : st.res ? 'good' : ''}"><b>${esc(r.t)}</b><div class="gc-seg">${q.bins.map((b, j) => `<button class="${v === j ? 'on' : ''} ${st.res && j === r.b ? 'ans' : ''}" data-sr="${r.k}" data-sb="${j}" ${st.res ? 'disabled' : ''}>${esc(b)}</button>`).join('')}</div></div>`;
      }).join('')}</div>`;
    }
    el.innerHTML = `<div class="progress"><i style="width:${(st.k / N) * 100}%"></i></div>
    <div class="muted small" style="margin:8px 0 4px">${esc(L.title)} · câu ${st.k + 1}/${N}${paid ? ' · hôm nay đã nhận EXP bài này' : ''}</div>
    <div class="card" style="cursor:default"><div class="front gc-q">${esc(TITLE[q.type] || q.q || '')}</div>${body}
    ${st.res ? `<p style="font-weight:600;color:var(${st.res === 'ok' ? '--green' : '--red'})">${st.res === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(rightText(q))}</p><div class="explain">${esc(q.explain)}</div>` : ''}</div>
    ${needBtn ? `<button class="btn primary block" id="gcNext">${st.res ? (st.k + 1 < N ? 'Câu tiếp' : 'Xem kết quả') : 'Kiểm tra'}</button>` : ''}`;
    el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => { st.choice = +b.dataset.o; check(st.choice === q.a); });
    el.querySelectorAll('[data-pk]').forEach((b) => b.onclick = () => { st.picked.push(q.pool.find((p) => p.k === +b.dataset.pk)); draw(); });
    el.querySelectorAll('[data-un]').forEach((b) => b.onclick = () => { st.picked = st.picked.filter((p) => p.k !== +b.dataset.un); draw(); });
    el.querySelectorAll('[data-tk]').forEach((b) => b.onclick = () => { st.tok = +b.dataset.tk; if (st.tok !== q.w) return check(false); draw(); });
    el.querySelectorAll('[data-fx]').forEach((b) => b.onclick = () => { st.choice = +b.dataset.fx; check(st.choice === q.a); });
    el.querySelectorAll('[data-sr]').forEach((b) => b.onclick = () => { st.put[+b.dataset.sr] = +b.dataset.sb; draw(); });
    const inp = $(el, '#gcAns');
    if (inp && !st.res) { inp.focus(); inp.oninput = () => { st.val = inp.value; }; inp.onkeydown = (e) => { if (e.key === 'Enter') $(el, '#gcNext').click(); }; }
    const nx = $(el, '#gcNext');
    if (nx) nx.onclick = () => {
      if (st.res) { st.k++; reset(); window.scrollTo(0, 0); return draw(); }
      if (q.type === 'fill') { if (!st.val.trim()) return toast('Gõ đáp án trước'); return check(fillOk(q, st.val)); }
      if (q.type === 'sort') { if (Object.keys(st.put).length < q.rows.length) return toast('Xếp hết các ô trước'); return check(q.rows.every((r) => st.put[r.k] === r.b)); }
      if (st.picked.length < q.words.length) return toast('Xếp hết các cụm trước');
      check(norm(st.picked.map((p) => p.w).join(' ')) === norm(q.a));
    };
  };
  const check = async (ok) => {
    if (st.res) return;
    st.res = ok ? 'ok' : 'bad';
    // Keep the current question locked until its reward has been recorded.
    const question = $(el, '.gc-q');
    el.querySelectorAll('button, #gcAns').forEach(control => { control.disabled = true; });
    if (ok) {
      st.score++;
      if (!paid) {
        try { await ctx.bump('grammar'); await ctx.award('gra', GC_EXP); }
        catch { toast('Chưa lưu được tiến độ hoặc EXP của câu này.'); }
      }
    }
    if (question && el.contains(question)) draw();
  };
  const finish = async () => {
    const pass = st.score >= PASS; const first = !P0.done[L.id];
    await updateMeta('gcourse', (p) => {
      p.done = { ...(p.done || {}) }; p.paid = { ...(p.paid || {}), [L.id]: today };
      if (pass) p.done[L.id] = { best: Math.max(st.score, p.done[L.id]?.best || 0), day: today };
    }, {});
    let added = 0;
    if (pass && first) {
      const quiz = L.quiz.filter((q) => q.type === 'fill').map((q) => ({ q: q.q, a: Array.isArray(q.a) ? q.a[0] : q.a, explain: q.explain }));
      const r = await ctx.importLesson({ lesson: 'Ngữ pháp nền tảng', grammar: [{ title: L.title, rule: L.theory.map((t) => `${t.h}: ${t.p}`).join('\n'), examples: L.examples.map((x) => plain(x.en)), quiz }] });
      added = r.cards; ctx.updateBadge?.();
    }
    const nxt = C.lessons[i + 1];
    el.innerHTML = `<div class="card" style="cursor:default;text-align:center">
      <div style="font-size:2.4rem">${pass ? '🎉' : '💪'}</div>
      <div class="front" style="font-size:1.3rem">Đúng ${st.score}/${N}</div>
      <p class="small">${pass ? (nxt ? `Qua bài! Đã mở bài ${i + 2}: <b>${esc(nxt.title)}</b>.` : 'Bạn đã hoàn thành cả khoá Ngữ pháp nền tảng!') : `Cần đúng ${PASS}/${N} để qua bài. Xem lại thẻ "Lỗi hay gặp" rồi thử lại nhé.`}</p>
      ${added ? `<p class="muted small">Đã thêm ${added} câu điền từ vào Ôn tập để nhớ lâu.</p>` : ''}
      ${paid ? '<p class="muted small">Hôm nay bạn đã nhận EXP của bài này, lượt này chỉ để luyện thêm.</p>' : ''}</div>
    ${L.game ? `<button class="btn block gc-gamebtn" id="gcGame" style="margin-top:10px">🎮 Chơi game: ${esc(L.game.title)}</button>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn grow" id="gcBack">${pass ? 'Danh sách bài' : 'Xem lại bài'}</button>
    ${pass && nxt ? '<button class="btn primary grow" id="gcNx">Học bài tiếp</button>' : !pass ? '<button class="btn primary grow" id="gcRe">Làm lại</button>' : ''}</div>`;
    $(el, '#gcBack').onclick = () => pass ? ctx.go('library', 'gram', 'Ngữ pháp nền tảng') : viewLesson(el, L.id, ctx, 1);
    $(el, '#gcNx') && ($(el, '#gcNx').onclick = () => ctx.go('library', 'gram:' + nxt.id, nxt.title));
    $(el, '#gcRe') && ($(el, '#gcRe').onclick = () => runQuiz(el, C, i, ctx));
    $(el, '#gcGame') && ($(el, '#gcGame').onclick = () => runGame(el, C, i, ctx));
  };
  draw();
}

/* ---------- Game: phân loại thần tốc ---------- */
// Mỗi thẻ có thời gian đếm ngược; đúng liên tiếp tăng combo và rút ngắn thời gian; 3 tim.
export async function runGame(el, C, i, ctx) {
  const L = C.lessons[i]; const G = L.game; const today = dstr();
  const P0 = await progOf(); const paid = P0.gpaid[L.id] === today;
  const deck = shuffle(G.items.map(([t, b]) => ({ t, b })));
  const st = { k: 0, score: 0, right: 0, combo: 0, lives: 3, t0: 0, raf: 0, lock: false, flash: '' };
  const limit = () => Math.max(2.6, 5 - st.combo * 0.25);
  const intro = () => {
    el.innerHTML = `<div class="gc-game"><div class="gc-gtitle">🎮 ${esc(G.title)}</div><p class="small">${esc(G.how)}</p>
      <div class="gc-gbins">${G.bins.map((b, j) => `<span class="gc-gb b${j}">${esc(b)}</span>`).join('')}</div>
      <p class="muted small">${deck.length} thẻ · 3 ❤️ · đúng liên tiếp được nhân điểm${P0.games[L.id] ? ` · kỷ lục ${P0.games[L.id]}` : ''}</p>
      <button class="btn primary block" id="gStart">Bắt đầu</button></div>`;
    $(el, '#gStart').onclick = () => { st.t0 = performance.now(); draw(); tick(); };
  };
  const draw = () => {
    const c = deck[st.k];
    el.innerHTML = `<div class="gc-game"><div class="gc-ghud"><span>${'❤️'.repeat(st.lives)}${'🤍'.repeat(3 - st.lives)}</span><span>${st.combo > 1 ? `🔥 x${Math.min(st.combo, 5)}` : ''}</span><b>${st.score}đ</b></div>
      <div class="gc-gtime"><i id="gT"></i></div>
      <div class="gc-gcard"><span>${roleText(c.t)}</span></div>
      <div class="gc-gbtns n${G.bins.length}">${G.bins.map((b, j) => `<button class="gc-gbtn b${j}" data-b="${j}">${esc(b)}</button>`).join('')}</div>
      <div class="muted small" style="text-align:center">${st.k + 1}/${deck.length}</div></div>`;
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => answer(+b.dataset.b));
  };
  const tick = () => {
    cancelAnimationFrame(st.raf);
    st.raf = requestAnimationFrame(() => {
      if (!el.isConnected || !$(el, '#gT')) return;
      const left = 1 - (performance.now() - st.t0) / 1000 / limit();
      $(el, '#gT').style.width = Math.max(0, left * 100) + '%';
      if (left <= 0 && !st.lock) return answer(-1);
      tick();
    });
  };
  const answer = (j) => {
    if (st.lock) return; st.lock = true; cancelAnimationFrame(st.raf);
    const c = deck[st.k]; const ok = j === c.b;
    if (ok) { st.combo++; st.right++; st.score += 10 * Math.min(st.combo, 5); } else { st.combo = 0; st.lives--; }
    const btns = el.querySelectorAll('[data-b]');
    btns.forEach((b) => { if (+b.dataset.b === c.b) b.classList.add('ans'); else if (+b.dataset.b === j) b.classList.add('bad'); });
    $(el, '.gc-gcard').classList.add(ok ? 'ok' : 'no');
    setTimeout(() => {
      st.lock = false; st.k++;
      if (st.lives <= 0 || st.k >= deck.length) return end();
      st.t0 = performance.now(); draw(); tick();
    }, ok ? 380 : 900);
  };
  const end = async () => {
    const best = Math.max(st.score, P0.games[L.id] || 0); const rec = st.score > (P0.games[L.id] || 0);
    const exp = paid ? 0 : Math.min(GAME_EXP_MAX, st.right);
    await updateMeta('gcourse', (p) => { p.games = { ...(p.games || {}), [L.id]: best }; p.gpaid = { ...(p.gpaid || {}), [L.id]: today }; }, {});
    await ctx.bump('games');
    if (exp) await ctx.award('gra', exp, '🎮 ' + G.title);
    el.innerHTML = `<div class="gc-game" style="text-align:center"><div style="font-size:2.4rem">${st.lives > 0 ? '🏆' : '💥'}</div>
      <div class="gc-gtitle">${st.score} điểm${rec ? ' · Kỷ lục mới!' : ''}</div>
      <p class="small">Đúng ${st.right}/${deck.length}${st.lives <= 0 ? ' · hết tim rồi' : ''}</p>
      <p class="muted small">${exp ? `+${exp} EXP Ngữ pháp` : paid ? 'Hôm nay đã nhận EXP game của bài này.' : ''}</p>
      <div class="row"><button class="btn grow" id="gBack">Về bài học</button><button class="btn primary grow" id="gAgain">Chơi lại</button></div></div>`;
    $(el, '#gBack').onclick = () => viewLesson(el, L.id, ctx, 99);
    $(el, '#gAgain').onclick = () => runGame(el, C, i, ctx);
  };
  intro();
}
