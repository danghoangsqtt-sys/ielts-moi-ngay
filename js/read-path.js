// 📖 Đọc từ gốc (Phase 29A · v2.3.0): bản đồ 8 chặng Reading theo dạng câu hỏi → nấc → màn → 🎓 thi chặng.
// Chặng 1 Gap Filling chơi bằng bộ máy bước chung (js/rp-core.js); chặng 5 mở Matching từ gốc có sẵn.
// EXP / vàng chỉ cộng qua ctx.onComplete khi xong cả màn hoặc nộp bài thi. Tra từ không cộng gì.
import { esc, haptic, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { splitSentences, clueStars, roundReward, applyProgress } from './match-core.js';
import {
  STAGES, POS, stepsFor, checkStep, fillPrompt, examScore, examReward, applyExam, stageStatus,
} from './rp-core.js';
import { wordsHTML, openLookup, closeLookup, attachTapLookup } from './tap-lookup.js';
import { viewMatchLadder, resetMatchLadder } from './match-ladder.js';

const cache = {};
async function loadStage(st) {
  if (!st.file || st.file === 'match-ladder') return null;
  if (cache[st.id]) return cache[st.id];
  const r = await fetch(st.file);
  if (!r.ok) throw new Error(`Không tải được dữ liệu chặng ${st.n}.`);
  cache[st.id] = await r.json();
  return cache[st.id];
}
async function loadMatch() {
  if (cache.matchinfo) return cache.matchinfo;
  const r = await fetch('./data/reading/matching-ladder.json');
  cache.matchinfo = r.ok ? await r.json() : { levels: [] };
  return cache.matchinfo;
}

let view = null; // { name: 'hub'|'stage'|'match'|'round'|'exam', stage, ... }
let el = null;
let ctx = {};
export function resetReadPath() { view = null; closeLookup(); resetMatchLadder(); }

const getProg = async () => (await getMeta('readPath', null)) || { done: {}, passed: {}, exams: {} };
const starStr = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));

export async function viewReadPath(root, c = {}) {
  el = root; ctx = c;
  if (!view) view = { name: 'hub' };
  try {
    if (view.name === 'hub') return await drawHub();
    if (view.name === 'stage') return await drawStage();
    if (view.name === 'match') return drawMatch();
    if (view.name === 'round') return drawRound();
    if (view.name === 'exam') return drawExam();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
  }
}
const go = (v) => { closeLookup(); view = v; haptic(8); return viewReadPath(el, ctx); };

/* ---------------- Bản đồ 8 chặng ---------------- */
async function drawHub() {
  const prog = await getProg();
  const ml = (await getMeta('matchLadder', null)) || { done: {} };
  const rounds = {};
  for (const s of STAGES) {
    if (s.file === 'match-ladder') rounds[s.id] = (await loadMatch()).levels.flatMap((l) => l.rounds.map((r) => r.id));
    else if (s.file) { const d = await loadStage(s); rounds[s.id] = d.levels.flatMap((l) => l.rounds.map((r) => r.id)); }
  }
  const { list } = stageStatus(rounds, { ...(ml.done || {}), ...(prog.done || {}) }, prog.passed || {});
  const ready = list.filter((s) => s.has);
  const skills = list.filter((s) => s.passed).length;
  el.innerHTML = `
  <div class="card">
    <div class="row">
      ${ctx.onBack ? '<button class="btn ml-back" aria-label="Quay lại">‹</button>' : ''}
      <div class="grow">
        <h2 style="margin:0">📖 Đọc từ gốc</h2>
        <div class="muted small" style="margin-top:2px">Học lần lượt từng dạng câu hỏi IELTS Reading qua bài tập nhỏ. Qua 🎓 thi chặng là có kỹ năng làm dạng đó.</div>
      </div>
      <span class="tag blue">${skills}/${STAGES.length} kỹ năng</span>
    </div>
    <div class="progress" style="margin:10px 0 4px"><i style="width:${Math.round((skills / STAGES.length) * 100)}%"></i></div>
    <div class="muted small">Mở tự do, nhưng nên đi đúng thứ tự. Trong màn chơi bật <b>🔍 Tra từ</b> để chạm vào từ và xem nghĩa.</div>
  </div>
  <div class="rp-stages">${list.map((s) => `
    <button class="rp-stage${s.isNext ? ' next' : ''}${s.has ? '' : ' soon'}${s.passed ? ' passed' : ''}" data-stage="${s.id}" ${s.has ? '' : 'disabled'}>
      <span class="rp-n">${s.passed ? '✓' : s.n}</span>
      <span class="grow" style="min-width:0">
        <b>${s.em} ${esc(s.name)}</b>
        <span class="muted small">${esc(s.vi)}</span>
        <span class="rp-tags">
          ${!s.has ? '<span class="tag">Sắp có</span>' : s.passed ? '<span class="tag green">✅ Đã có kỹ năng</span>' : `<span class="tag">${s.done}/${s.total} màn</span>`}
          ${s.isNext ? '<span class="tag blue">Tiếp theo</span>' : ''}
          ${s.recommend ? `<span class="tag yellow">Nên làm trước: Chặng ${s.recommend.n}</span>` : ''}
        </span>
      </span>
      <span class="muted">${s.has ? '›' : ''}</span>
    </button>`).join('')}
  </div>
  <p class="muted small" style="margin:6px 2px 16px">${ready.length}/${STAGES.length} chặng đã có bài. Các chặng còn lại sẽ mở dần theo lộ trình.</p>`;
  el.querySelector('.ml-back')?.addEventListener('click', () => { resetReadPath(); ctx.onBack?.(); });
  el.querySelectorAll('[data-stage]').forEach((b) => b.onclick = () => {
    const st = STAGES.find((s) => s.id === b.dataset.stage);
    go(st.file === 'match-ladder' ? { name: 'match', stage: st } : { name: 'stage', stage: st });
  });
}

/* ---------------- Chặng 5: Matching từ gốc có sẵn ---------------- */
function drawMatch() {
  viewMatchLadder(el, {
    onBack: () => { resetMatchLadder(); go({ name: 'hub' }); },
    onComplete: ({ round, exp, gold }) => ctx.onComplete?.({ title: `Matching từ gốc: ${round.title}`, exp, gold }),
  });
}

/* ---------------- Trang 1 chặng: nấc → màn + thi chặng ---------------- */
async function drawStage() {
  const st = view.stage;
  const data = await loadStage(st);
  const prog = await getProg();
  const done = prog.done || {};
  const ex = prog.exams?.[st.id];
  const passed = prog.passed?.[st.id];
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về bản đồ">‹</button>
    <div class="grow"><b>Chặng ${st.n} · ${esc(st.name)}</b><div class="muted small">${esc(st.vi)}</div></div>
  </div>
  <div class="callout blue"><div class="ci">💡</div><div class="grow small">${esc(data.intro)}</div></div>
  ${data.levels.map((lv) => {
    const n = lv.rounds.filter((r) => done[r.id]).length;
    const prev = data.levels.find((l) => l.level === lv.level - 1);
    const rec = prev && prev.rounds.filter((r) => done[r.id]).length * 2 < prev.rounds.length;
    return `<section class="ml-level">
      <div class="ml-lhead"><div class="ml-lem">${lv.em}</div><div class="grow">
        <div class="row" style="gap:6px;flex-wrap:wrap"><b>Nấc ${lv.level} · ${esc(lv.name)}</b><span class="tag ${n === lv.rounds.length ? 'green' : ''}">${n}/${lv.rounds.length}</span>${rec ? `<span class="tag yellow">Nên làm trước: Nấc ${prev.level}</span>` : ''}</div>
        <div class="muted small">${esc(lv.goal)}</div></div></div>
      <div class="ml-rounds">${lv.rounds.map((r, i) => {
        const d = done[r.id];
        return `<button class="ml-rbtn${d ? ' done' : ''}" data-lv="${lv.level}" data-r="${esc(r.id)}"><span class="ml-rn">${i + 1}</span><span class="grow ml-rt">${esc(r.title)}</span><span class="ml-rs">${d ? starStr(Math.round((d.stars / d.max) * 3)) : '›'}</span></button>`;
      }).join('')}</div>
    </section>`;
  }).join('')}
  <section class="ml-level rp-exam-card">
    <div class="ml-lhead"><div class="ml-lem">🎓</div><div class="grow">
      <div class="row" style="gap:6px;flex-wrap:wrap"><b>Thi chặng</b>${passed ? '<span class="tag green">✅ Đã có kỹ năng</span>' : ''}${ex ? `<span class="tag">Tốt nhất ${ex.best}/${ex.total}</span>` : ''}</div>
      <div class="muted small">1 bài đúng format IELTS: ${data.exam.items.length} câu, không gợi ý, không tra từ khi làm. Đúng từ ${Math.ceil(data.exam.items.length * 0.6)} câu là đạt.</div></div></div>
    <button class="btn primary rp-start-exam" style="width:100%;margin-top:10px">${ex ? '↻ Thi lại' : 'Bắt đầu thi chặng'}</button>
  </section>`;
  el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    const lv = data.levels.find((l) => l.level === +b.dataset.lv);
    startRound(st, data, lv, lv.rounds.find((r) => r.id === b.dataset.r));
  });
  el.querySelector('.rp-start-exam').onclick = () => go({ name: 'exam', stage: st, data, answers: data.exam.items.map(() => ''), result: null, look: false });
}

/* ---------------- Màn chơi (bộ máy bước chung) ---------------- */
function startRound(stage, data, level, round) {
  closeLookup();
  view = {
    name: 'round', stage, data, level, round, idx: 0, mode: 'pick', result: null,
    st: round.items.map((it) => ({ steps: stepsFor(level.level, it), si: 0, firstWrong: 0, evidenceWrong: 0, hinted: false, done: false, feedback: '', typed: '' })),
  };
  haptic(8);
  drawRound();
}

/** Ghi lỗi vào đúng ô sao: bước đầu của câu nhiều bước tính ★1, bước cuối tính ★2. */
function markWrong(s) {
  if (s.steps.length > 1 && s.si === 0) s.firstWrong++;
  else s.evidenceWrong++;
}

const REASON = {
  empty: () => 'Bạn chưa gõ gì.',
  tooMany: (r) => `Quá ${r.max} từ. Đề yêu cầu NO MORE THAN ${r.max === 1 ? 'ONE WORD' : 'TWO WORDS'} AND/OR A NUMBER: gõ thừa từ là mất điểm dù đúng ý (a / the cũng tính là từ).`,
  spelling: () => 'Gần đúng nhưng sai chính tả. Chép lại đúng từng chữ trong bài nhé: sai chính tả là mất điểm.',
  wrong: () => 'Chưa đúng. Tìm câu trong bài có cùng ý với câu hỏi, rồi lấy đúng chữ trong câu đó.',
};

function blankHTML(it, s) {
  const parts = String(it.prompt).split('___');
  const fill = s.done ? `<span class="rp-blank done">${esc(it.answer)}</span>` : '<span class="rp-blank">&nbsp;</span>';
  return esc(parts[0]) + fill + esc(parts[1] || '');
}

function stepHTML(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  if (s.done) return '';
  const step = s.steps[s.si];
  if (step.kind === 'choose') {
    const ask = step.ask === 'pos' ? 'Chỗ trống cần <b>loại từ</b> nào?' : 'Chọn từ điền vào chỗ trống:';
    return `<div class="ml-ask">${ask}</div><div class="ml-opts">${step.options.map((o, i) => `<button class="btn rp-opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
  }
  if (step.kind === 'tapWord') return `<div class="ml-ask">Chạm vào <b>từ trong bài</b> điền được vào chỗ trống (${esc(POS[it.pos]?.vi || 'từ')}).</div>`;
  if (step.kind === 'tapSentence') return '<div class="ml-ask">Chạm vào <b>câu</b> chứa thông tin.</div>';
  if (step.kind === 'typeIn') {
    return `<div class="ml-ask">Gõ đáp án: <b>tối đa ${step.maxWords || 2} từ và/hoặc 1 con số</b>, lấy từ trong bài.</div>
      <form class="rp-type"><input type="text" class="rp-input" value="${esc(s.typed)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án"><button class="btn primary" type="submit">Kiểm tra</button></form>`;
  }
  return '';
}

function hintText(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  const step = s.steps[s.si];
  if (step.kind === 'choose' && step.ask === 'pos') return `${POS[it.pos].vi}: ${POS[it.pos].tip}.`;
  return 'Câu chứa đáp án đang được tô vàng trong bài.';
}

function passageHTML(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  const solved = new Map();
  v.round.items.forEach((x, i) => { if (v.st[i].done) solved.set(x.evidence, i + 1); });
  return v.round.paragraphs.map((p) => `<div class="ml-para single"><p>${splitSentences(p.text).map((sent) => {
    const n = solved.get(sent);
    const hint = s.hinted && !s.done && sent === it.evidence;
    return `<span class="ts${n ? ' solved' : ''}${hint ? ' rp-hint' : ''}" data-s="${esc(sent)}">${n ? `<sup class="ml-n">${n}</sup>` : ''}${wordsHTML(sent)}</span>`;
  }).join(' ')}</p></div>`).join('');
}

function markPhrase(text, phrase) {
  const i = String(text).toLowerCase().indexOf(String(phrase || '').toLowerCase());
  if (!phrase || i < 0) return esc(text);
  return esc(text.slice(0, i)) + `<mark>${esc(text.slice(i, i + phrase.length))}</mark>` + esc(text.slice(i + phrase.length));
}

function explainHTML(it, stars) {
  return `<div class="callout ml-explain"><div class="ci">✅</div><div class="grow small">
    <div class="row"><b class="grow">Đáp án: ${esc(it.answer)}</b>${stars != null ? `<span class="ml-stars">${starStr(stars)}</span>` : ''}</div>
    <div class="ml-ev">“${markPhrase(it.evidence, it.answer)}”</div>
    <div class="ml-pair"><span>${esc(it.keyPair[0])}</span> ↔ <mark>${esc(it.keyPair[1])}</mark></div>
    <div>${esc(it.explain)}</div></div></div>`;
}

function drawRound() {
  const v = view;
  if (v.result) return drawRoundResult();
  const { level, round, idx } = v;
  const it = round.items[idx];
  const s = v.st[idx];
  const earned = v.st.reduce((a, x) => a + (x.done ? clueStars(x) : 0), 0);
  const first = idx === 0 && !s.done && !s.firstWrong && !s.evidenceWrong && s.si === 0;
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>Nấc ${level.level} · ${esc(round.title)}</b><div class="muted small">⭐ ${earned}/${round.items.length * 3}</div></div>
    <div class="ml-mode" role="group" aria-label="Chế độ chạm">
      <button class="${v.mode === 'pick' ? 'on' : ''}" data-mode="pick">✍️ Làm bài</button>
      <button class="${v.mode === 'look' ? 'on' : ''}" data-mode="look">🔍 Tra từ</button>
    </div>
  </div>
  <div class="ml-dots">${round.items.map((_, i) => `<i class="${v.st[i].done ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
  ${first && level.tip ? `<div class="callout blue ml-tip"><div class="ci">📌</div><div class="grow small">${esc(level.tip)}</div></div>` : ''}
  <div class="ml-clue"><div class="row" style="gap:6px"><b class="grow">✏️ Câu ${idx + 1}/${round.items.length}</b>${s.steps.length > 1 && s.si > 0 && !s.done ? `<span class="tag">${esc(POS[it.pos]?.vi || '')}</span>` : ''}</div><div class="ml-ctext">${blankHTML(it, s)}</div></div>
  <div class="ml-prompt">${stepHTML(v)}${s.feedback ? `<div class="ml-fb">${esc(s.feedback)}</div>` : ''}</div>
  <div class="ml-passage${v.mode === 'look' ? ' look' : ''}">${passageHTML(v)}</div>
  ${s.done ? explainHTML(it, clueStars(s)) : ''}
  <div class="ml-foot">${s.done
    ? `<button class="btn primary ml-next">${idx + 1 < round.items.length ? 'Câu tiếp ›' : 'Xem kết quả 🏁'}</button>`
    : `<button class="btn ml-hint" ${s.hinted ? 'disabled' : ''}>💡 ${s.hinted ? esc(hintText(v)) : 'Gợi ý (mất ★ thứ 3)'}</button>`}</div>`;

  el.querySelector('.ml-exit').onclick = () => go({ name: 'stage', stage: v.stage });
  el.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { v.mode = b.dataset.mode; closeLookup(); if (v.mode === 'look') toast('🔍 Chạm vào từ bất kỳ để xem nghĩa'); drawRound(); });
  attachTapLookup(el.querySelector('.ml-clue'), { lesson: `Đọc từ gốc · ${v.stage.name}` });
  el.querySelectorAll('.ml-clue .ml-ctext').forEach((n) => { n.innerHTML = n.innerHTML.split(/(<[^>]+>)/).map((part) => (part.startsWith('<') ? part : wordsHTML(decode(part)))).join(''); });
  const ex = el.querySelector('.ml-explain'); if (ex) attachTapLookup(ex, { lesson: `Đọc từ gốc · ${v.stage.name}` });
  el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => answer(+b.dataset.o, b));
  const f = el.querySelector('.rp-type');
  if (f) {
    const inp = f.querySelector('input');
    inp.oninput = () => { s.typed = inp.value; };
    f.onsubmit = (e) => { e.preventDefault(); answer(inp.value, f.querySelector('button')); };
    if (!s.feedback) setTimeout(() => inp.focus({ preventScroll: true }), 50);
  }
  el.querySelector('.ml-passage').addEventListener('click', onPassageTap);
  el.querySelector('.ml-hint')?.addEventListener('click', () => { s.hinted = true; haptic(8); drawRound(); });
  el.querySelector('.ml-next')?.addEventListener('click', nextItem);
  if (s.done) el.querySelector('.ml-explain')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function decode(str) { const t = document.createElement('textarea'); t.innerHTML = str; return t.value; }

function answer(value, btn) {
  const v = view; const it = v.round.items[v.idx]; const s = v.st[v.idx];
  const step = s.steps[s.si];
  const r = checkStep(step, it, value);
  if (!r.ok) {
    markWrong(s);
    s.feedback = step.kind === 'typeIn' ? REASON[r.reason || 'wrong'](r)
      : step.ask === 'pos' ? `Chưa đúng. Nhìn chữ đứng ngay trước và sau chỗ trống để đoán loại từ.`
        : `“${step.options?.[value] ?? value}” chưa đúng. Tìm câu trong bài có cùng ý với câu hỏi.`;
    haptic(30); btn?.classList.add('shake');
    setTimeout(drawRound, 260);
    return;
  }
  haptic(12); s.feedback = '';
  if (s.si + 1 < s.steps.length) { s.si++; drawRound(); return; }
  s.done = true; drawRound();
}

function onPassageTap(ev) {
  const v = view; if (!v) return;
  const s = v.st[v.idx]; const it = v.round.items[v.idx];
  const w = ev.target.closest('.tw');
  if (v.mode === 'look') { if (w) { haptic(6); openLookup(w, w.dataset.w, { lesson: `Đọc từ gốc · ${v.stage.name}` }); } return; }
  if (s.done) return;
  const step = s.steps[s.si];
  if (step.kind === 'tapWord') {
    if (!w) return;
    if (!checkStep(step, it, w.dataset.w).ok) { markWrong(s); s.feedback = `“${w.dataset.w}” chưa đúng. Tìm từ ${POS[it.pos]?.vi.toLowerCase() || ''} trong câu có cùng ý với câu hỏi.`; w.classList.add('bad'); haptic(30); setTimeout(drawRound, 260); return; }
    return answer(w.dataset.w);
  }
  if (step.kind === 'tapSentence') { const t = ev.target.closest('.ts'); if (t) answer(t.dataset.s, t); return; }
  if (step.kind === 'choose' || step.kind === 'typeIn') toast(step.kind === 'typeIn' ? 'Gõ đáp án vào ô phía trên nhé' : 'Bấm 1 lựa chọn phía trên nhé');
}

function nextItem() {
  const v = view; haptic(8);
  if (v.idx + 1 < v.round.items.length) { v.idx++; closeLookup(); drawRound(); return; }
  finishRound();
}

async function finishRound() {
  const v = view;
  const stars = v.st.reduce((a, x) => a + clueStars(x), 0);
  const max = v.round.items.length * 3;
  const prog = await getProg();
  const firstTime = !prog.done?.[v.round.id];
  await setMeta('readPath', { ...prog, ...applyProgress(prog, v.round.id, stars, max) });
  const reward = roundReward(stars, max, firstTime);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: `Đọc từ gốc: ${v.round.title}`, ...reward })) || ''; } catch { msg = ''; }
  v.result = { stars, max, msg };
  drawRound();
}

function drawRoundResult() {
  const v = view; const { level, round, result, data, stage } = v;
  const i = level.rounds.findIndex((r) => r.id === round.id);
  const nextLv = level.rounds[i + 1] ? level : data.levels.find((l) => l.level === level.level + 1);
  const next = level.rounds[i + 1] || nextLv?.rounds[0];
  const pct = result.stars / result.max;
  el.innerHTML = `
  <div class="card ml-result">
    <div class="ml-big">${pct >= 0.85 ? '🏆' : pct >= 0.6 ? '🎉' : '💪'}</div>
    <h2 style="margin:4px 0">Xong màn “${esc(round.title)}”</h2>
    <div class="ml-stars big">⭐ ${result.stars}/${result.max}</div>
    ${result.msg ? `<div class="rwline">${esc(result.msg)}</div>` : ''}
    <div class="muted small" style="margin-top:6px">${pct >= 0.85 ? 'Rất tốt! Bạn đã tìm đúng câu có cùng ý và lấy đúng chữ trong bài.' : 'Làm lại để lấy đủ sao: tìm cặp từ đồng nghĩa giữa câu hỏi và bài trước khi trả lời.'}</div>
    <div class="ml-foot" style="justify-content:center">
      <button class="btn rp-again">↻ Làm lại</button>
      ${next ? '<button class="btn primary rp-go">Màn tiếp ›</button>' : '<button class="btn primary rp-exam">🎓 Thi chặng</button>'}
      <button class="btn rp-back">Về chặng</button>
    </div>
  </div>`;
  el.querySelector('.rp-again').onclick = () => startRound(stage, data, level, round);
  el.querySelector('.rp-go')?.addEventListener('click', () => startRound(stage, data, nextLv, next));
  el.querySelector('.rp-exam')?.addEventListener('click', () => go({ name: 'exam', stage, data, answers: data.exam.items.map(() => ''), result: null, look: false }));
  el.querySelector('.rp-back').onclick = () => go({ name: 'stage', stage });
}

/* ---------------- 🎓 Thi chặng: đúng format IELTS, không gợi ý, không tra từ khi làm ---------------- */
function drawExam() {
  const v = view; const ex = v.data.exam; const done = !!v.result;
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>🎓 Thi chặng ${v.stage.n} · ${esc(v.stage.name)}</b><div class="muted small">${done ? 'Xem lời giải · bật 🔍 để tra từ' : `Khoảng ${ex.min || 8} phút · không gợi ý · không tra từ`}</div></div>
    ${done ? `<div class="ml-mode" role="group"><button class="${v.look ? '' : 'on'}" data-look="0">📄 Bài</button><button class="${v.look ? 'on' : ''}" data-look="1">🔍 Tra từ</button></div>` : ''}
  </div>
  ${done ? resultBanner(v) : ''}
  <div class="rp-exam-title"><b>${esc(ex.title)}</b></div>
  <div class="ml-passage${v.look ? ' look' : ''}">${ex.paragraphs.map((p) => `<div class="ml-para"><span class="ml-letter">${p.letter}</span><p>${done ? wordsHTML(p.text) : esc(p.text)}</p></div>`).join('')}</div>
  <div class="rp-instr">${esc(ex.instruction)}</div>
  <div class="rp-notes">${ex.items.map((it, i) => {
    const r = v.result?.results[i];
    const parts = String(it.prompt).split('___');
    return `<div class="rp-note${r ? (r.ok ? ' ok' : ' bad') : ''}">
      <span class="rp-qn">${i + 1}</span>
      <div class="grow">${esc(parts[0])}<input type="text" class="rp-ein" data-i="${i}" value="${esc(v.answers[i])}" ${done ? 'disabled' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">${esc(parts[1] || '')}
        ${r && !r.ok ? `<div class="small rp-why">${esc(REASON[r.reason || 'wrong'](r))} Đáp án: <b>${esc(it.answer)}</b></div>` : ''}
        ${r ? `<details class="small"><summary>Lời giải</summary>${explainHTML(it, null)}</details>` : ''}
      </div></div>`;
  }).join('')}</div>
  <div class="ml-foot">${done
    ? `<button class="btn rp-retry">↻ Thi lại</button><button class="btn primary rp-back">Về chặng</button>`
    : '<button class="btn primary rp-submit" style="flex:1">Nộp bài</button>'}</div>`;
  el.querySelector('.ml-exit').onclick = () => go({ name: 'stage', stage: v.stage });
  el.querySelectorAll('.rp-ein').forEach((inp) => { inp.oninput = () => { v.answers[+inp.dataset.i] = inp.value; }; });
  el.querySelectorAll('[data-look]').forEach((b) => b.onclick = () => { v.look = b.dataset.look === '1'; closeLookup(); drawExam(); });
  if (done) {
    el.querySelector('.ml-passage').addEventListener('click', (e) => { const w = e.target.closest('.tw'); if (v.look && w) openLookup(w, w.dataset.w, { lesson: `Đọc từ gốc · ${v.stage.name}` }); });
    el.querySelectorAll('details').forEach((d) => attachTapLookup(d, { lesson: `Đọc từ gốc · ${v.stage.name}` }));
  }
  el.querySelector('.rp-submit')?.addEventListener('click', submitExam);
  el.querySelector('.rp-retry')?.addEventListener('click', () => go({ name: 'exam', stage: v.stage, data: v.data, answers: v.data.exam.items.map(() => ''), result: null, look: false }));
  el.querySelector('.rp-back')?.addEventListener('click', () => go({ name: 'stage', stage: v.stage }));
}

function resultBanner(v) {
  const { score, msg, firstPass } = v.result;
  return `<div class="card ml-result">
    <div class="ml-big">${score.passed ? '🎓' : '💪'}</div>
    <h2 style="margin:4px 0">${score.correct}/${score.total} câu đúng</h2>
    <div class="muted small">${score.passed ? (firstPass ? `Chúc mừng! Bạn đã có kỹ năng ${esc(v.stage.name)}. Chặng tiếp theo đã sẵn sàng.` : 'Đạt rồi! Thi lại để giữ phong độ.') : `Cần đúng từ ${Math.ceil(score.total * 0.6)} câu để đạt. Ôn lại nấc 3 rồi thi lại nhé.`}</div>
    ${msg ? `<div class="rwline">${esc(msg)}</div>` : ''}
  </div>`;
}

async function submitExam() {
  const v = view; const ex = v.data.exam;
  const empty = v.answers.filter((a) => !String(a).trim()).length;
  if (empty && !confirm(`Còn ${empty} câu chưa điền. Vẫn nộp bài?`)) return;
  const results = ex.items.map((it, i) => checkStep({ kind: 'typeIn', maxWords: it.maxWords || 2, allowNumber: true }, it, v.answers[i]));
  const score = examScore(results);
  const prog = await getProg();
  const firstPass = score.passed && !prog.passed?.[v.stage.id];
  await setMeta('readPath', applyExam(prog, v.stage.id, score));
  const reward = examReward(score, firstPass);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: `Thi chặng ${v.stage.n}: ${v.stage.name}`, ...reward })) || ''; } catch { msg = ''; }
  v.result = { results, score, msg, firstPass };
  haptic(score.passed ? 20 : 10);
  drawExam();
  el.scrollIntoView?.({ block: 'start' });
}

