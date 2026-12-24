// Lộ trình học liền mạch: một con đường theo trình độ (A2 → C1), xen kẽ chủ đề và bài ngữ pháp.
// - Chủ đề (từ vựng + collocation + bài đọc/nghe trong data/curriculum) tự vào phần Ôn tập khi tới lượt,
//   giữ số thẻ mới chưa học của lộ trình ≤ "số thẻ mới mỗi ngày". Người học không phải bấm Thêm.
// - Kho từ tự động (js/vocab-feed.js) chỉ chạy khi lộ trình đã thêm hết chủ đề.
// - Bài ngữ pháp là các bước trong lộ trình; "Bước tiếp theo" dẫn tới khi các bước trước đã xong.
// Không cộng EXP, vàng hay chỉ số ở đây: chỉ thêm thẻ. EXP chỉ cộng khi ôn thẻ và làm bài.
// Dữ liệu: meta 'path' = { start: 'A2' } (khoá mới, có mặc định). Thẻ của lộ trình có thêm trường pri = 1
// để được học trước thẻ của Kho từ (trường mới, thẻ cũ không cần migration).
import { all, getMeta, setMeta, putMany, settings } from './db.js';
import { importLesson } from './srs.js';
import { loadCourse } from './grammar.js';
import { esc } from './utils.js';
import { lessonStarTotal } from './lesson-loop.js';

let IDX = null; const TOPICS = {};
export async function curIndex() { if (!IDX) { const r = await fetch('./data/curriculum/index.json'); if (!r.ok) throw new Error(r.status); IDX = await r.json(); } return IDX; }
export async function curTopic(t) { if (!TOPICS[t.id]) { const r = await fetch(t.file); if (!r.ok) throw new Error(r.status); TOPICS[t.id] = await r.json(); } return TOPICS[t.id]; }
export const lessonName = (t, lv) => `${t.en} · ${lv}`;
const suggest = (idx, tier) => Object.keys(idx.levels).find((k) => (tier || 0) <= idx.levels[k].ranks[1]) || 'C1';
const GRAM_SPLIT = { A2: [0, 10], B1: [10, 20], B2: [20, 32], C1: [32, 42] }; // bài ngữ pháp theo trình độ (chương 1–3: A2–B1, 4–5: B2, 6–7: C1 + Cấu tạo từ/Từ loại); trình độ bị bỏ qua thì dồn sang trình độ bắt đầu

// Trình độ bắt đầu: người học chọn, hoặc theo bậc hiện tại. Chỉ lưu cố định sau bài kiểm tra đầu vào,
// để bậc tăng dần về sau không làm lộ trình nhảy cóc bỏ qua chủ đề.
export async function pathStart(tier = 0) {
  const p = await getMeta('path', null); if (p?.start) return p.start;
  const s = suggest(await curIndex(), tier);
  if (await getMeta('placement', null)) await setMeta('path', { start: s });
  return s;
}
export const setPathStart = (lv) => setMeta('path', { start: lv });

export async function buildPath(tier = 0) {
  const idx = await curIndex(); let C = null; try { C = await loadCourse(); } catch { /* không tải được ngữ pháp: lộ trình chỉ có chủ đề */ }
  const start = await pathStart(tier); const lvs = Object.keys(idx.levels); const s0 = Math.max(0, lvs.indexOf(start));
  const P = { done: {}, ...(await getMeta('gcourse', {})) };
  const starMap = (await getMeta('lessonStars', {})) || {};
  const by = {}; for (const c of await all('cards')) (by[c.lesson] ||= []).push(c);
  const steps = []; let carry = [];
  lvs.forEach((lv, li) => {
    const [a, b] = GRAM_SPLIT[lv] || [0, 0];
    const g = [...carry, ...(C ? C.lessons.slice(a, b) : [])]; carry = [];
    if (li < s0) { carry = g; return; }
    const topics = idx.topics.filter((t) => t.levels[lv]); const ratio = g.length / Math.max(1, topics.length); let gi = 0;
    const gram = (L) => ({ kind: 'gram', key: 'g:' + L.id, lv, id: L.id, title: L.title, em: '📐', no: C.lessons.indexOf(L) + 1, done: !!P.done[L.id] });
    topics.forEach((t, ti) => {
      while (gi < g.length && gi < Math.round((ti + 1) * ratio)) steps.push(gram(g[gi++]));
      const m = t.levels[lv]; const name = lessonName(t, lv); const cs = by[name] || [];
      const total = m.vocab + m.colloc; const learned = cs.filter((c) => c.seen).length;
      const stars = lessonStarTotal(starMap[name]);
      steps.push({ kind: 'topic', key: `t:${t.id}:${lv}`, lv, t, name, title: t.vi, em: t.emoji, total, have: cs.length, learned, stars, done: (cs.length >= total && learned >= total) || !!starMap[name]?.skipped });
    });
    while (gi < g.length) steps.push(gram(g[gi++]));
  });
  const ci = steps.findIndex((s) => !s.done); if (ci >= 0) steps[ci].cur = true;
  return { idx, start, steps, cur: ci >= 0 ? steps[ci] : null, curN: ci >= 0 ? ci + 1 : steps.length, doneN: steps.filter((s) => s.done).length };
}

// Thêm một chủ đề vào thẻ ôn (dùng cho cả lộ trình tự thêm và nút "Học trước")
export async function addTopic(L) {
  const r = await importLesson(L);
  const cs = (await all('cards')).filter((c) => c.lesson === L.lesson && !c.pri);
  if (cs.length) await putMany('cards', cs.map((c) => ({ ...c, pri: 1 })));
  return r;
}

// Tự thêm chủ đề tới lượt. Trả về { added, exhausted } — exhausted = lộ trình đã thêm hết chủ đề (khi đó Kho từ mới chạy).
let feeding = false;
export async function pathFeed(tier = 0) {
  if (feeding) return { added: 0, exhausted: false }; feeding = true;
  try {
    const s = await settings(); const path = await buildPath(tier);
    const tsteps = path.steps.filter((x) => x.kind === 'topic'); const names = new Set(tsteps.map((x) => x.name));
    const cards = await all('cards');
    const unmark = cards.filter((c) => names.has(c.lesson) && !c.pri); // chủ đề đã thêm tay trước bản này
    if (unmark.length) await putMany('cards', unmark.map((c) => ({ ...c, pri: 1 })));
    const pending = tsteps.filter((x) => x.have < x.total);
    let unseen = cards.filter((c) => !c.seen && (c.pri || names.has(c.lesson))).length; let added = 0;
    for (const st of pending) {
      if (!s.newPerDay || unseen >= s.newPerDay) break;
      const L = (await curTopic(st.t)).lessons.find((l) => l.level === st.lv); if (!L) continue;
      const r = await addTopic(L); unseen += r.cards || 0; added += r.cards || 0;
    }
    return { added, exhausted: pending.length === 0 };
  } finally { feeding = false; }
}

// Bài ngữ pháp cần làm tiếp theo: bài ngữ pháp chưa qua đầu tiên, khi mọi chủ đề đứng trước nó đã được thêm vào Ôn tập
// (không đợi học hết từ, để thẻ mới mỗi ngày không chặn ngữ pháp)
export async function pathNext(tier = 0) {
  const p = await buildPath(tier); const i = p.steps.findIndex((x) => x.kind === 'gram' && !x.done); if (i < 0) return null;
  if (p.steps.slice(0, i).some((x) => x.kind === 'topic' && x.have < x.total)) return null;
  return { ...p.steps[i], n: i + 1, total: p.steps.length };
}
export async function pathSummary(tier = 0) {
  try { const p = await buildPath(tier); return { done: p.doneN, total: p.steps.length, cur: p.cur, curN: p.curN }; } catch { return null; }
}

const stepSub = (s) => s.kind === 'gram' ? `Ngữ pháp · bài ${s.no}`
  : s.have ? `${s.total} từ và cụm · đã học ${Math.min(s.learned, s.total)}/${s.total}${s.stars ? ` · ★${s.stars}/10` : ''}` : `${s.total} từ và cụm · tự thêm khi tới lượt${s.stars ? ` · ★${s.stars}/10` : ''}`;
const stepTag = (s) => s.done ? '<span class="tag green">✓ Xong</span>' : s.cur ? '<span class="tag blue">Đang học</span>' : s.have ? '<span class="tag">Đã thêm</span>' : '';

// Màn Lộ trình học. ctx = { go, state, tier }
export async function viewPath(el, ctx) {
  let p; try { p = await buildPath(ctx.tier); } catch { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được lộ trình. Kiểm tra kết nối mạng rồi mở lại.</div></div>'; return; }
  const s = await settings(); const lvs = Object.keys(p.idx.levels); const s0 = lvs.indexOf(p.start);
  const pct = Math.round((p.doneN / Math.max(1, p.steps.length)) * 100);
  const sec = lvs.slice(s0).map((lv) => {
    const st = p.steps.filter((x) => x.lv === lv); const d = st.filter((x) => x.done).length; const L = p.idx.levels[lv];
    return `<details class="pathlv" ${st.some((x) => x.cur) ? 'open' : ''}><summary><b>${lv}</b> · ${esc(L.vi)} · Band ${esc(L.band)}<span class="grow"></span><span class="muted small">${d}/${st.length}</span></summary>
      <div class="list">${st.map((x) => `<button class="item row pstep ${x.done ? 'done' : ''} ${x.cur ? 'cur' : ''}" data-k="${esc(x.key)}"><span class="ps-em">${x.em}</span>
        <span class="grow"><b>${esc(x.title)}</b><span class="muted small">${esc(stepSub(x))}</span></span>${stepTag(x)}</button>`).join('')}</div></details>`;
  }).join('');
  el.innerHTML = `<div class="callout blue"><div class="ci">🧭</div><div class="grow small">Lộ trình tự dẫn bạn đi: chủ đề mới tự vào phần <b>Ôn tập</b> (tối đa ${s.newPerDay} thẻ mới mỗi ngày, đổi ở Cài đặt), xen kẽ bài ngữ pháp. Không cần bấm Thêm. EXP và chỉ số chỉ tăng khi bạn ôn và làm bài.</div></div>
  <div class="pathprog"><div class="small"><b>${p.doneN}/${p.steps.length}</b> bước đã xong${p.cur ? ` · đang ở: <b>${esc(p.cur.title)}</b>` : ' · bạn đã đi hết lộ trình 🎉'}</div><span class="t-bar"><i style="width:${pct}%"></i></span></div>
  <label for="pst" style="margin-top:6px">Bắt đầu từ trình độ</label>
  <select id="pst">${lvs.map((lv) => `<option value="${lv}" ${lv === p.start ? 'selected' : ''}>${lv} · Band ${esc(p.idx.levels[lv].band)}</option>`).join('')}</select>
  <div class="muted small" style="margin:4px 2px 8px">Bài ngữ pháp luôn nằm trong lộ trình. Đổi trình độ không xoá thẻ đã có.</div>
  ${sec}
  <div class="row" style="margin-top:12px"><button class="btn grow" id="pCur">🗺️ Xem theo chủ đề</button><button class="btn grow" id="pGram">📐 Khoá ngữ pháp</button></div>`;
  el.querySelector('#pst').onchange = async (e) => { await setPathStart(e.target.value); await ctx.feed?.(); viewPath(el, ctx); };
  el.querySelector('#pCur').onclick = () => { ctx.state.from = null; ctx.go('library', 'cur', 'Lộ trình chủ đề'); };
  el.querySelector('#pGram').onclick = () => { ctx.state.from = null; ctx.go('library', 'gram', 'Ngữ pháp nền tảng'); };
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
    const x = p.steps.find((y) => y.key === b.dataset.k); ctx.state.from = 'path';
    if (x.kind === 'gram') return ctx.go('library', 'gram:' + x.id, x.title);
    ctx.state.curLv = x.lv; ctx.go('library', 'cur:' + x.t.id, x.title);
  });
}
