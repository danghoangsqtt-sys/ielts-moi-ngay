// Khoá Ngữ pháp nền tảng: 20 bài tự soạn (data/grammar/ch1–3.json), học theo thứ tự.
// Mỗi bài: lý thuyết, ví dụ, lỗi hay gặp, mẹo IELTS, 8 câu luyện (trắc nghiệm, điền từ, xếp câu).
// Đúng từ 6/8 câu thì qua bài và mở bài sau. EXP chỉ cộng khi trả lời đúng, mỗi bài một lần mỗi ngày.
// Tiến độ lưu ở meta 'gcourse' = { done: { id: { best, day } }, paid: { id: day } } (khoá mới, có mặc định).
import { esc, shuffle, norm, dstr, toast, spk } from './utils.js';
import { getMeta, updateMeta } from './db.js';

export const GC_FILES = ['./data/grammar/ch1.json', './data/grammar/ch2.json', './data/grammar/ch3.json'];
export const GC_PASS = 6; // số câu đúng tối thiểu trên 8
const GC_EXP = 2; // EXP Ngữ pháp mỗi câu đúng (lần đầu trong ngày)

let COURSE = null;
export async function loadCourse() {
  if (COURSE) return COURSE;
  const chs = await Promise.all(GC_FILES.map(async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(r.status); return r.json(); }));
  const lessons = chs.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c.chapter, chTitle: c.title })));
  COURSE = { chapters: chs.map((c) => ({ n: c.chapter, title: c.title })), lessons };
  return COURSE;
}
const progOf = async () => { const p = await getMeta('gcourse', {}); return { done: {}, paid: {}, ...p }; };
// bài i mở khi là bài đầu hoặc bài trước đã qua
const unlocked = (C, P, i) => i === 0 || !!P.done[C.lessons[i - 1].id];

export async function courseSummary() {
  try { const C = await loadCourse(); const P = await progOf(); return { total: C.lessons.length, done: C.lessons.filter((l) => P.done[l.id]).length }; } catch { return null; }
}

const fail = (el) => { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được khoá ngữ pháp. Kiểm tra kết nối mạng rồi mở lại.</div></div>'; };

// Danh sách bài theo chương
export async function viewCourse(el, ctx) {
  let C; try { C = await loadCourse(); } catch { return fail(el); }
  const P = await progOf(); const nDone = C.lessons.filter((l) => P.done[l.id]).length;
  const next = C.lessons.findIndex((l, i) => !P.done[l.id] && unlocked(C, P, i));
  el.innerHTML = `<div class="callout blue"><div class="ci">📐</div><div class="grow small">Khoá ngữ pháp cho người mới, đi từ câu đơn tới câu phức. Mỗi bài khoảng 10 phút: đọc lý thuyết, xem lỗi hay gặp, làm 8 câu luyện. Đúng từ ${GC_PASS}/8 câu thì mở bài sau và các câu điền từ được thêm vào Ôn tập.</div></div>
  <div class="gc-prog"><b>${nDone}/${C.lessons.length}</b> bài đã qua<span class="t-bar"><i style="width:${Math.round((nDone / C.lessons.length) * 100)}%"></i></span></div>
  ${C.chapters.map((ch) => `<div class="section">Chương ${ch.n} · ${esc(ch.title)}</div><div class="list">${C.lessons.map((l, i) => {
    if (l.chapter !== ch.n) return '';
    const d = P.done[l.id]; const open = unlocked(C, P, i);
    return `<button class="item row gc-row ${open ? '' : 'locked'} ${i === next ? 'next' : ''}" data-l="${esc(l.id)}" ${open ? '' : 'disabled'}>
      <span class="gc-n">${d ? '✓' : open ? i + 1 : '🔒'}</span>
      <span class="grow"><b>${esc(l.title)}</b><span class="muted small">${esc(l.en)} · ${esc(l.level)}${d ? ` · đúng ${d.best}/8` : ''}</span></span>
      ${i === next ? '<span class="tag blue">Học tiếp</span>' : ''}</button>`;
  }).join('')}</div>`).join('')}`;
  el.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const l = C.lessons.find((x) => x.id === b.dataset.l); ctx.go('library', 'gram:' + l.id, l.title); });
}

// Một bài: phần học rồi phần luyện
export async function viewLesson(el, id, ctx) {
  let C; try { C = await loadCourse(); } catch { return fail(el); }
  const i = C.lessons.findIndex((l) => l.id === id); const L = C.lessons[i];
  if (!L) return fail(el);
  const P = await progOf();
  if (!unlocked(C, P, i)) { el.innerHTML = '<div class="callout yellow"><div class="ci">🔒</div><div class="grow small">Hoàn thành bài trước để mở bài này.</div></div>'; return; }
  const d = P.done[L.id];
  el.innerHTML = `<div class="gc-head"><span class="tag blue">Bài ${i + 1} · ${esc(L.level)}</span> <span class="muted small">${esc(L.en)}</span>
    <p class="small" style="margin:8px 0 0">🎯 ${esc(L.goal)}</p></div>
  ${L.theory.map((t) => `<div class="section" style="font-size:1.05rem">${esc(t.h)}</div><p class="small" style="margin:0 0 6px">${esc(t.p)}</p>${t.f ? `<div class="gc-f">${esc(t.f)}</div>` : ''}`).join('')}
  <div class="section" style="font-size:1.05rem">Ví dụ</div>
  <div class="list">${L.examples.map((x) => `<div class="item"><div class="ex">${esc(x.en)} ${spk(x.en)}</div><div class="muted small">${esc(x.vi)}</div></div>`).join('')}</div>
  <div class="section" style="font-size:1.05rem">Lỗi hay gặp</div>
  <div class="list">${L.mistakes.map((m) => `<div class="item small"><div class="gc-wrong">✗ ${esc(m.wrong)}</div><div class="gc-right">✓ ${esc(m.right)}</div><div class="muted">${esc(m.why)}</div></div>`).join('')}</div>
  <div class="callout yellow" style="margin-top:14px"><div class="ci">💡</div><div class="grow small"><b>Mẹo IELTS:</b> ${esc(L.tip)}</div></div>
  <button class="btn primary block" id="gcGo">${d ? `Luyện lại 8 câu (đã đúng ${d.best}/8)` : 'Bắt đầu luyện 8 câu'}</button>
  <p class="muted small">EXP Ngữ pháp chỉ cộng khi trả lời đúng, mỗi bài một lần mỗi ngày.</p>`;
  $(el, '#gcGo').onclick = () => runQuiz(el, C, i, ctx);
}

const $ = (el, s) => el.querySelector(s);
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fillOk = (q, v) => (Array.isArray(q.a) ? q.a : [q.a]).some((a) => norm(a) === norm(v));
const rightText = (q) => q.type === 'mcq' ? q.options[q.a] : q.type === 'fill' ? (Array.isArray(q.a) ? q.a[0] : q.a) : capFirst(q.a);

async function runQuiz(el, C, i, ctx) {
  const L = C.lessons[i]; const today = dstr();
  const P0 = await progOf(); const paid = P0.paid[L.id] === today;
  const items = L.quiz.map((q) => ({ ...q, pool: q.type === 'order' ? shuffle(q.words.map((w, k) => ({ w, k }))) : null }));
  const st = { k: 0, score: 0, res: null, val: '', picked: [], choice: -1 };
  const draw = () => {
    const q = items[st.k];
    if (!q) return finish();
    let body = '';
    if (q.type === 'mcq') body = `<div class="opts">${q.options.map((o, j) => `<button class="btn opt ${st.res ? (j === q.a ? 'right' : j === st.choice ? 'wrong' : '') : ''}" data-o="${j}" ${st.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    else if (q.type === 'fill') body = `<input type="text" id="gcAns" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ đáp án" value="${esc(st.val)}" ${st.res ? 'disabled' : ''}>`;
    else body = `<div class="gc-line">${st.picked.map((p) => `<button class="gc-tile on" data-un="${p.k}" ${st.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('') || '<span class="muted small">Chạm các cụm bên dưới theo đúng thứ tự</span>'}</div>
      <div class="gc-pool">${q.pool.filter((p) => !st.picked.includes(p)).map((p) => `<button class="gc-tile" data-pk="${p.k}" ${st.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('')}</div>`;
    el.innerHTML = `<div class="progress"><i style="width:${(st.k / items.length) * 100}%"></i></div>
    <div class="muted small" style="margin:8px 0 4px">${esc(L.title)} · câu ${st.k + 1}/${items.length}${paid ? ' · hôm nay đã nhận EXP bài này' : ''}</div>
    <div class="card" style="cursor:default"><div class="front" style="font-size:1.15rem;margin-bottom:12px">${q.type === 'order' ? 'Sắp xếp thành câu đúng' : esc(q.q)}</div>${body}
    ${st.res ? `<p style="font-weight:600;color:var(${st.res === 'ok' ? '--green' : '--red'})">${st.res === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(rightText(q))}</p><div class="explain">${esc(q.explain)}</div>` : ''}</div>
    ${q.type === 'mcq' && !st.res ? '' : `<button class="btn primary block" id="gcNext">${st.res ? (st.k + 1 < items.length ? 'Câu tiếp' : 'Xem kết quả') : 'Kiểm tra'}</button>`}`;
    el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => { st.choice = +b.dataset.o; check(st.choice === q.a); });
    el.querySelectorAll('[data-pk]').forEach((b) => b.onclick = () => { st.picked.push(q.pool.find((p) => p.k === +b.dataset.pk)); draw(); });
    el.querySelectorAll('[data-un]').forEach((b) => b.onclick = () => { st.picked = st.picked.filter((p) => p.k !== +b.dataset.un); draw(); });
    const inp = $(el, '#gcAns');
    if (inp && !st.res) { inp.focus(); inp.oninput = () => { st.val = inp.value; }; inp.onkeydown = (e) => { if (e.key === 'Enter') $(el, '#gcNext').click(); }; }
    const nx = $(el, '#gcNext');
    if (nx) nx.onclick = () => {
      if (st.res) { st.k++; st.res = null; st.val = ''; st.picked = []; st.choice = -1; return draw(); }
      if (q.type === 'fill') { if (!st.val.trim()) return toast('Gõ đáp án trước'); return check(fillOk(q, st.val)); }
      if (st.picked.length < q.words.length) return toast('Xếp hết các cụm trước');
      check(norm(st.picked.map((p) => p.w).join(' ')) === norm(q.a));
    };
  };
  const check = async (ok) => {
    st.res = ok ? 'ok' : 'bad';
    if (ok) { st.score++; if (!paid) { await ctx.bump('grammar'); await ctx.award('gra', GC_EXP); } }
    draw();
  };
  const finish = async () => {
    const pass = st.score >= GC_PASS; const first = !P0.done[L.id];
    await updateMeta('gcourse', (p) => {
      p.done = { ...(p.done || {}) }; p.paid = { ...(p.paid || {}), [L.id]: today };
      if (pass) p.done[L.id] = { best: Math.max(st.score, p.done[L.id]?.best || 0), day: today };
    }, {});
    let added = 0;
    if (pass && first) {
      const quiz = L.quiz.filter((q) => q.type === 'fill').map((q) => ({ q: q.q, a: Array.isArray(q.a) ? q.a[0] : q.a, explain: q.explain }));
      const r = await ctx.importLesson({ lesson: 'Ngữ pháp nền tảng', grammar: [{ title: L.title, rule: L.theory.map((t) => `${t.h}: ${t.p}`).join('\n'), examples: L.examples.map((x) => x.en), quiz }] });
      added = r.cards; ctx.updateBadge?.();
    }
    const nxt = C.lessons[i + 1];
    el.innerHTML = `<div class="card" style="cursor:default;text-align:center">
      <div style="font-size:2.4rem">${pass ? '🎉' : '💪'}</div>
      <div class="front" style="font-size:1.3rem">Đúng ${st.score}/${items.length}</div>
      <p class="small">${pass ? (nxt ? `Qua bài! Đã mở bài ${i + 2}: <b>${esc(nxt.title)}</b>.` : 'Bạn đã hoàn thành cả khoá Ngữ pháp nền tảng!') : `Cần đúng ${GC_PASS}/8 để qua bài. Đọc lại phần lỗi hay gặp rồi thử lại nhé.`}</p>
      ${added ? `<p class="muted small">Đã thêm ${added} câu điền từ vào Ôn tập để nhớ lâu.</p>` : ''}
      ${paid ? '<p class="muted small">Hôm nay bạn đã nhận EXP của bài này, lượt này chỉ để luyện thêm.</p>' : ''}</div>
    <div class="row" style="margin-top:10px"><button class="btn grow" id="gcBack">${pass ? 'Danh sách bài' : 'Xem lại bài'}</button>
    ${pass && nxt ? '<button class="btn primary grow" id="gcNx">Học bài tiếp</button>' : !pass ? '<button class="btn primary grow" id="gcRe">Làm lại</button>' : ''}</div>`;
    $(el, '#gcBack').onclick = () => pass ? ctx.go('library', 'gram', 'Ngữ pháp nền tảng') : viewLesson(el, L.id, ctx);
    $(el, '#gcNx') && ($(el, '#gcNx').onclick = () => ctx.go('library', 'gram:' + nxt.id, nxt.title));
    $(el, '#gcRe') && ($(el, '#gcRe').onclick = () => runQuiz(el, C, i, ctx));
  };
  draw();
}
