// 📖 Đọc từ gốc (Phase 29A–29H): bản đồ 8 chặng Reading theo dạng câu hỏi → nấc → màn → 🎓 thi chặng.
// Mọi chặng chơi bằng bộ máy bước chung (js/rp-core.js): choose · eliminate · pickAll · tapWord · tapSentence · typeIn.
// Chặng 5 mở Matching từ gốc có sẵn (js/match-ladder.js); chặng 8 là đề tổng hợp hẹn giờ + bảng "Dạng bạn hay sai".
// EXP / vàng chỉ cộng qua ctx.onComplete khi xong cả màn hoặc nộp bài thi. Tra từ không cộng gì.
import { esc, haptic, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { splitSentences, clueStars, roundReward, applyProgress } from './match-core.js';
import {
  STAGES, POS, stepsFor, resolveStep, checkStep, examScore, examReward, applyExam, stageStatus,
  examSections, examOptions, examKind, examMarks, gradeExamItem, weakTypes, mergeWeak, PASS_RATIO,
} from './rp-core.js';
import { wordsHTML, openLookup, closeLookup, attachTapLookup } from './tap-lookup.js';
import { viewMatchLadder, resetMatchLadder } from './match-ladder.js';

const cache = {};
async function loadJSON(key, url) {
  if (key in cache) return cache[key];
  try {
    const r = await fetch(url);
    cache[key] = r.ok ? await r.json() : null;
  } catch { cache[key] = null; }
  return cache[key];
}
const loadStage = (st) => (!st.file || st.file === 'match-ladder' ? Promise.resolve(null) : loadJSON(st.id, st.file));
const loadMatch = async () => (await loadJSON('matchinfo', './data/reading/matching-ladder.json')) || { levels: [] };
const loadMatchExam = (st) => (st.exam ? loadJSON('matchinfo-exam', st.exam) : Promise.resolve(null));

let view = null; // { name: 'hub'|'stage'|'match'|'round'|'exam', stage, ... }
let el = null;
let ctx = {};
let timer = 0;
export function resetReadPath() { view = null; stopTimer(); closeLookup(); resetMatchLadder(); }

const getProg = async () => (await getMeta('readPath', null)) || { done: {}, passed: {}, exams: {} };
const starStr = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
const lessonOf = (st) => `Đọc từ gốc · ${st.name}`;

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
const go = (v) => { stopTimer(); closeLookup(); view = v; haptic(8); return viewReadPath(el, ctx); };

/** id màn (hoặc id đề) của 1 chặng, để bản đồ đếm tiến độ. */
async function stageIds(s) {
  if (s.file === 'match-ladder') return (await loadMatch()).levels.flatMap((l) => (l.rounds || []).map((r) => r.id));
  const d = await loadStage(s);
  if (!d) return [];
  if (s.mock) return (d.tests || []).map((t) => t.id);
  return (d.levels || []).flatMap((l) => l.rounds.map((r) => r.id));
}

/* ---------------- Bản đồ 8 chặng ---------------- */
async function drawHub() {
  const prog = await getProg();
  const ml = (await getMeta('matchLadder', null)) || { done: {} };
  const rounds = {};
  for (const s of STAGES) rounds[s.id] = await stageIds(s);
  const examDone = Object.fromEntries(Object.keys(prog.exams || {}).map((k) => [k, 1]));
  const { list } = stageStatus(rounds, { ...(ml.done || {}), ...(prog.done || {}), ...examDone }, prog.passed || {});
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
          ${!s.has ? '<span class="tag">Sắp có</span>' : s.passed ? '<span class="tag green">✅ Đã có kỹ năng</span>' : `<span class="tag">${s.done}/${s.total} ${s.mock ? 'đề' : 'màn'}</span>`}
          ${s.isNext ? '<span class="tag blue">Tiếp theo</span>' : ''}
          ${s.recommend ? `<span class="tag yellow">Nên làm trước: Chặng ${s.recommend.n}</span>` : ''}
        </span>
      </span>
      <span class="muted">${s.has ? '›' : ''}</span>
    </button>`).join('')}
  </div>
  <p class="muted small" style="margin:6px 2px 16px">${ready.length === STAGES.length ? 'Học xong 7 chặng đầu thì làm 🎓 Đề tổng hợp có hẹn giờ như đề thật.' : `${ready.length}/${STAGES.length} chặng đã có bài. Các chặng còn lại sẽ mở dần theo lộ trình.`}</p>`;
  el.querySelector('.ml-back')?.addEventListener('click', () => { resetReadPath(); ctx.onBack?.(); });
  el.querySelectorAll('[data-stage]').forEach((b) => b.onclick = () => {
    go({ name: 'stage', stage: STAGES.find((s) => s.id === b.dataset.stage) });
  });
}

/* ---------------- Chặng 5: Matching từ gốc có sẵn ---------------- */
function drawMatch() {
  viewMatchLadder(el, {
    onBack: () => { resetMatchLadder(); go({ name: 'stage', stage: view.stage }); },
    onComplete: ({ round, exp, gold }) => ctx.onComplete?.({ title: `Matching từ gốc: ${round.title}`, exp, gold }),
  });
}

/* ---------------- Trang 1 chặng: nấc → màn + thi chặng ---------------- */
const freshExam = (stage, exam, key) => ({
  name: 'exam', stage, exam, key: key || stage.id, answers: {}, result: null, look: false,
  endAt: stage.mock && exam.minutes ? Date.now() + exam.minutes * 60000 : 0,
});

function examCardHTML(stage, exam, prog, key, label = 'Thi chặng') {
  const ex = prog.exams?.[key];
  const passed = stage.mock ? ex && ex.best / ex.total >= PASS_RATIO : prog.passed?.[stage.id];
  const marks = examSections(exam).reduce((a, sec) => a + sec.items.reduce((b, it) => b + examMarks(it, sec), 0), 0);
  return `<section class="ml-level rp-exam-card">
    <div class="ml-lhead"><div class="ml-lem">🎓</div><div class="grow">
      <div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(label)}</b>${passed ? '<span class="tag green">✅ Đạt</span>' : ''}${ex ? `<span class="tag">Tốt nhất ${ex.best}/${ex.total}</span>` : ''}</div>
      <div class="muted small">${stage.mock ? `${esc(exam.title)} · ${marks} câu · hẹn giờ ${exam.minutes} phút` : `1 bài đúng format IELTS: ${marks} câu`}, không gợi ý, không tra từ khi làm. Đúng từ ${Math.ceil(marks * PASS_RATIO)} câu là đạt.</div></div></div>
    <button class="btn primary rp-start-exam" data-key="${esc(key)}" style="width:100%;margin-top:10px">${ex ? '↻ Làm lại' : stage.mock ? 'Bắt đầu làm đề' : 'Bắt đầu thi chặng'}</button>
  </section>`;
}

async function drawStage() {
  const st = view.stage;
  const prog = await getProg();
  const head = `<div class="ml-top">
    <button class="btn ml-exit" aria-label="Về bản đồ">‹</button>
    <div class="grow"><b>Chặng ${st.n} · ${esc(st.name)}</b><div class="muted small">${esc(st.vi)}</div></div>
  </div>`;

  if (st.file === 'match-ladder') {
    const ml = (await getMeta('matchLadder', null)) || { done: {} };
    const data = await loadMatch();
    const ids = data.levels.flatMap((l) => (l.rounds || []).map((r) => r.id));
    const n = ids.filter((id) => ml.done?.[id]).length;
    const exam = await loadMatchExam(st);
    el.innerHTML = `${head}
    <div class="callout blue"><div class="ci">💡</div><div class="grow small">Matching Information hỏi “đoạn nào chứa thông tin này?”. Bạn luyện qua 5 nấc của <b>🧩 Matching từ gốc</b>: săn từ khóa → câu bằng chứng → 2 đoạn → 4 đoạn → kiểu IELTS có bẫy.</div></div>
    <section class="ml-level"><div class="ml-lhead"><div class="ml-lem">🧩</div><div class="grow">
      <div class="row" style="gap:6px;flex-wrap:wrap"><b>Matching từ gốc · 5 nấc</b><span class="tag ${n === ids.length ? 'green' : ''}">${n}/${ids.length} màn</span></div>
      <div class="muted small">Tiến độ cũ của bạn được giữ nguyên.</div></div></div>
      <button class="btn primary rp-ladder" style="width:100%;margin-top:10px">Vào luyện ›</button>
    </section>
    ${exam ? examCardHTML(st, exam, prog, st.id) : ''}`;
    el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
    el.querySelector('.rp-ladder').onclick = () => go({ name: 'match', stage: st });
    el.querySelector('.rp-start-exam')?.addEventListener('click', () => go(freshExam(st, exam)));
    return;
  }

  const data = await loadStage(st);
  if (!data) { el.innerHTML = `${head}<div class="callout"><div class="ci">⏳</div><div class="grow small">Chặng này sắp có.</div></div>`; el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' }); return; }

  if (st.mock) {
    const weak = prog.weak || {};
    const rows = Object.entries(weak).filter(([, v]) => v.total).sort((a, b) => b[1].wrong / b[1].total - a[1].wrong / a[1].total);
    el.innerHTML = `${head}
    <div class="callout blue"><div class="ci">💡</div><div class="grow small">${esc(data.intro)}</div></div>
    ${data.tests.map((t, i) => examCardHTML(st, t, prog, t.id, `Đề ${i + 1}`)).join('')}
    ${rows.length ? `<section class="ml-level"><b>📊 Dạng bạn hay sai</b><div class="muted small" style="margin:2px 0 8px">Cộng dồn qua các lần làm đề. Bấm để quay lại ôn đúng chặng.</div>${weakTableHTML(rows)}</section>` : ''}`;
    el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
    el.querySelectorAll('.rp-start-exam').forEach((b) => b.onclick = () => go(freshExam(st, data.tests.find((t) => t.id === b.dataset.key), b.dataset.key)));
    bindWeak();
    return;
  }

  const done = prog.done || {};
  el.innerHTML = `${head}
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
  ${examCardHTML(st, data.exam, prog, st.id)}`;
  el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    const lv = data.levels.find((l) => l.level === +b.dataset.lv);
    startRound(st, data, lv, lv.rounds.find((r) => r.id === b.dataset.r));
  });
  el.querySelector('.rp-start-exam').onclick = () => go(freshExam(st, data.exam));
}

function weakTableHTML(rows) {
  return `<div class="rp-weak">${rows.map(([type, v]) => {
    const s = STAGES.find((x) => x.id === type);
    const pct = Math.round((v.wrong / v.total) * 100);
    return `<button class="rp-wrow" ${s ? `data-goto="${s.id}"` : 'disabled'}>
      <span class="grow">${s ? `${s.em} ${esc(s.name)}` : esc(type)}</span>
      <span class="rp-wbar"><i style="width:${pct}%"></i></span>
      <span class="small ${pct >= 40 ? 'rp-wbad' : 'muted'}">sai ${v.wrong}/${v.total}</span>
      ${s ? '<span class="muted">›</span>' : ''}</button>`;
  }).join('')}</div>`;
}
function bindWeak() {
  el.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => go({ name: 'stage', stage: STAGES.find((s) => s.id === b.dataset.goto) }));
}

/* ---------------- Màn chơi (bộ máy bước chung) ---------------- */
function startRound(stage, data, level, round) {
  closeLookup();
  view = {
    name: 'round', stage, data, level, round, idx: 0, mode: 'pick', result: null,
    st: round.items.map((it) => ({
      steps: stepsFor(level.level, it).map((s) => resolveStep(s, round)),
      si: 0, firstWrong: 0, evidenceWrong: 0, hinted: false, done: false, feedback: '', typed: '', crossed: [], picked: [],
    })),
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
  empty: () => 'Bạn chưa trả lời.',
  tooMany: (r) => `Quá ${r.max} từ. Đề yêu cầu NO MORE THAN ${['', 'ONE WORD', 'TWO WORDS', 'THREE WORDS'][r.max] || `${r.max} WORDS`} AND/OR A NUMBER: gõ thừa từ là mất điểm dù đúng ý (a / the cũng tính là từ).`,
  spelling: () => 'Gần đúng nhưng sai chính tả. Chép lại đúng từng chữ trong bài nhé: sai chính tả là mất điểm.',
  wrong: () => 'Chưa đúng. Tìm câu trong bài có cùng ý với câu hỏi, rồi lấy đúng chữ trong câu đó.',
};

function promptHTML(it, s) {
  if (!String(it.prompt).includes('___')) {
    return esc(it.prompt) + (s.done && it.showAnswer !== false ? ` <span class="rp-blank done">${esc(it.answer)}</span>` : '');
  }
  const parts = String(it.prompt).split('___');
  const fill = s.done ? `<span class="rp-blank done">${esc(it.answer)}</span>` : '<span class="rp-blank">&nbsp;</span>';
  return esc(parts[0]) + fill + esc(parts[1] || '');
}

/** Lựa chọn đã là đáp án của câu khác trong màn (màn `unique`: mỗi tiêu đề / nửa câu chỉ dùng 1 lần). */
function usedOptions(v, step) {
  if (!v.round.unique) return new Set();
  const used = new Set();
  v.st.forEach((x, i) => {
    if (i === v.idx || !x.done) return;
    const cs = x.steps.find((k) => k.kind === 'choose');
    if (cs) used.add(norm2(cs.options[cs.answer]));
  });
  return new Set([...used].filter((u) => step.options.some((o) => norm2(o) === u)));
}
const norm2 = (t) => String(t).toLowerCase().trim();

function stepHTML(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  if (s.done) return '';
  const step = s.steps[s.si];
  const ask = step.ask && step.ask !== 'pos' ? esc(step.ask) : null;
  if (step.kind === 'choose' || step.kind === 'eliminate' || step.kind === 'pickAll') {
    const used = usedOptions(v, step);
    const q = ask || (step.ask === 'pos' ? 'Chỗ trống cần <b>loại từ</b> nào?'
      : step.kind === 'eliminate' ? `Gạch <b>${step.count} đáp án sai</b> trước (${s.crossed.length}/${step.count}).`
        : step.kind === 'pickAll' ? `Chọn <b>${step.answers.length} đáp án đúng</b> (${s.picked.length}/${step.answers.length}).`
          : 'Chọn đáp án:');
    const long = step.options.some((o) => String(o).length > 24);
    return `<div class="ml-ask">${q}</div><div class="ml-opts${long ? ' rp-col' : ''}">${step.options.map((o, i) => {
      const crossed = s.crossed.includes(i); const picked = s.picked.includes(i); const isUsed = used.has(norm2(o));
      return `<button class="btn rp-opt${crossed ? ' crossed' : ''}${picked ? ' picked' : ''}${isUsed ? ' used' : ''}" data-o="${i}" ${crossed || picked ? 'disabled' : ''}>${esc(o)}${isUsed ? ' <span class="muted small">(đã dùng)</span>' : ''}</button>`;
    }).join('')}</div>`;
  }
  if (step.kind === 'tapWord') return `<div class="ml-ask">${ask || `Chạm vào <b>từ trong bài</b> điền được vào chỗ trống (${esc(POS[it.pos]?.vi || 'từ')}).`}</div>`;
  if (step.kind === 'tapSentence') return `<div class="ml-ask">${ask || 'Chạm vào <b>câu</b> trong bài làm bằng chứng.'}</div>`;
  if (step.kind === 'typeIn') {
    return `<div class="ml-ask">${ask || `Gõ đáp án: <b>tối đa ${step.maxWords || 2} từ và/hoặc 1 con số</b>, lấy từ trong bài.`}</div>
      <form class="rp-type"><input type="text" class="rp-input" value="${esc(s.typed)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án"><button class="btn primary" type="submit">Kiểm tra</button></form>`;
  }
  return '';
}

function hintText(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  const step = s.steps[s.si];
  if (step.kind === 'choose' && step.ask === 'pos') return `${POS[it.pos].vi}: ${POS[it.pos].tip}.`;
  if (it.hint) return it.hint;
  return 'Câu chứa đáp án đang được tô vàng trong bài.';
}

function passageHTML(v) {
  const it = v.round.items[v.idx];
  const s = v.st[v.idx];
  const solved = new Map();
  v.round.items.forEach((x, i) => { if (v.st[i].done && x.evidence) solved.set(x.evidence, i + 1); });
  const many = v.round.paragraphs.length > 1;
  return v.round.paragraphs.map((p) => `<div class="ml-para${many ? '' : ' single'}">${many ? `<span class="ml-letter">${esc(p.letter)}</span>` : ''}<p>${splitSentences(p.text).map((sent) => {
    const n = solved.get(sent);
    const hint = s.hinted && !s.done && sent === it.evidence;
    return `<span class="ts${n ? ' solved' : ''}${hint ? ' rp-hint' : ''}" data-s="${esc(sent)}">${n ? `<sup class="ml-n">${n}</sup>` : ''}${wordsHTML(sent)}</span>`;
  }).join(' ')}</p></div>`).join('');
}

function markPhrase(text, phrases) {
  const lo = String(text).toLowerCase();
  for (const ph of phrases) {
    const i = ph ? lo.indexOf(String(ph).toLowerCase()) : -1;
    if (i >= 0) return esc(text.slice(0, i)) + `<mark>${esc(text.slice(i, i + ph.length))}</mark>` + esc(text.slice(i + ph.length));
  }
  return esc(text);
}

function explainHTML(it, stars, answerLabel) {
  return `<div class="callout ml-explain"><div class="ci">✅</div><div class="grow small">
    <div class="row"><b class="grow">Đáp án: ${esc(answerLabel ?? it.answer)}</b>${stars != null ? `<span class="ml-stars">${starStr(stars)}</span>` : ''}</div>
    ${it.evidence ? `<div class="ml-ev">“${markPhrase(it.evidence, [it.answer, it.keyPair?.[1]])}”</div>` : ''}
    ${it.keyPair ? `<div class="ml-pair"><span>${esc(it.keyPair[0])}</span> ↔ <mark>${esc(it.keyPair[1])}</mark></div>` : ''}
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
  const tag = v.stage.id === 'gap' && s.steps.length > 1 && s.si > 0 && !s.done ? POS[it.pos]?.vi : null;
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
  ${round.note ? `<div class="rp-roundnote small">${esc(round.note)}</div>` : ''}
  <div class="ml-clue"><div class="row" style="gap:6px"><b class="grow">${v.stage.em} Câu ${idx + 1}/${round.items.length}</b>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div><div class="ml-ctext">${promptHTML(it, s)}</div></div>
  <div class="ml-prompt">${stepHTML(v)}${s.feedback ? `<div class="ml-fb">${esc(s.feedback)}</div>` : ''}</div>
  <div class="ml-passage${v.mode === 'look' ? ' look' : ''}">${passageHTML(v)}</div>
  ${s.done ? explainHTML(it, clueStars(s)) : ''}
  <div class="ml-foot">${s.done
    ? `<button class="btn primary ml-next">${idx + 1 < round.items.length ? 'Câu tiếp ›' : 'Xem kết quả 🏁'}</button>`
    : `<button class="btn ml-hint" ${s.hinted ? 'disabled' : ''}>💡 ${s.hinted ? esc(hintText(v)) : 'Gợi ý (mất ★ thứ 3)'}</button>`}</div>`;

  el.querySelector('.ml-exit').onclick = () => go({ name: 'stage', stage: v.stage });
  el.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { v.mode = b.dataset.mode; closeLookup(); if (v.mode === 'look') toast('🔍 Chạm vào từ bất kỳ để xem nghĩa'); drawRound(); });
  attachTapLookup(el.querySelector('.ml-clue'), { lesson: lessonOf(v.stage) });
  el.querySelectorAll('.ml-clue .ml-ctext').forEach((n) => { n.innerHTML = n.innerHTML.split(/(<[^>]+>)/).map((part) => (part.startsWith('<') ? part : wordsHTML(decode(part)))).join(''); });
  const ex = el.querySelector('.ml-explain'); if (ex) attachTapLookup(ex, { lesson: lessonOf(v.stage) });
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

function wrongText(step, value) {
  const opt = step.options?.[value];
  if (step.why && step.why[value] != null) return `“${opt}”: ${step.why[value]}`;
  if (step.ask === 'pos') return 'Chưa đúng. Nhìn chữ đứng ngay trước và sau chỗ trống để đoán loại từ.';
  if (step.kind === 'eliminate') return `“${opt}” chính là đáp án đúng, đừng gạch nó! Gạch các lựa chọn mà bài nói ngược lại hoặc không nhắc tới.`;
  if (step.kind === 'tapSentence') return 'Câu này chưa phải bằng chứng. Tìm câu nói cùng ý với câu hỏi bằng từ khác.';
  return `“${opt ?? value}” chưa đúng. Tìm câu trong bài có cùng ý với câu hỏi.`;
}

function answer(value, btn) {
  const v = view; const it = v.round.items[v.idx]; const s = v.st[v.idx];
  const step = s.steps[s.si];
  const r = checkStep(step, it, value);
  if (!r.ok) {
    markWrong(s);
    s.feedback = step.kind === 'typeIn' ? REASON[r.reason || 'wrong'](r) : wrongText(step, value);
    haptic(30); btn?.classList.add('shake');
    setTimeout(drawRound, 260);
    return;
  }
  haptic(12); s.feedback = '';
  if (step.kind === 'eliminate') {
    if (!s.crossed.includes(+value)) s.crossed.push(+value);
    if (s.crossed.length < step.count) { drawRound(); return; }
  }
  if (step.kind === 'pickAll') {
    if (!s.picked.includes(+value)) s.picked.push(+value);
    if (s.picked.length < step.answers.length) { drawRound(); return; }
  }
  if (s.si + 1 < s.steps.length) { s.si++; drawRound(); return; }
  s.done = true; drawRound();
}

function onPassageTap(ev) {
  const v = view; if (!v) return;
  const s = v.st[v.idx]; const it = v.round.items[v.idx];
  const w = ev.target.closest('.tw');
  if (v.mode === 'look') { if (w) { haptic(6); openLookup(w, w.dataset.w, { lesson: lessonOf(v.stage) }); } return; }
  if (s.done) return;
  const step = s.steps[s.si];
  if (step.kind === 'tapWord') {
    if (!w) return;
    if (!checkStep(step, it, w.dataset.w).ok) { markWrong(s); s.feedback = `“${w.dataset.w}” chưa đúng. Tìm từ ${POS[it.pos]?.vi.toLowerCase() || ''} trong câu có cùng ý với câu hỏi.`; w.classList.add('bad'); haptic(30); setTimeout(drawRound, 260); return; }
    return answer(w.dataset.w);
  }
  if (step.kind === 'tapSentence') { const t = ev.target.closest('.ts'); if (t) answer(t.dataset.s, t); return; }
  toast(step.kind === 'typeIn' ? 'Gõ đáp án vào ô phía trên nhé' : 'Bấm 1 lựa chọn phía trên nhé');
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
    <div class="muted small" style="margin-top:6px">${pct >= 0.85 ? 'Rất tốt! Bạn đã tìm đúng câu bằng chứng và nhận ra cách bài nói lại ý bằng từ khác.' : 'Làm lại để lấy đủ sao: tìm cặp từ đồng nghĩa giữa câu hỏi và bài trước khi trả lời.'}</div>
    <div class="ml-foot" style="justify-content:center">
      <button class="btn rp-again">↻ Làm lại</button>
      ${next ? '<button class="btn primary rp-go">Màn tiếp ›</button>' : '<button class="btn primary rp-exam">🎓 Thi chặng</button>'}
      <button class="btn rp-back">Về chặng</button>
    </div>
  </div>`;
  el.querySelector('.rp-again').onclick = () => startRound(stage, data, level, round);
  el.querySelector('.rp-go')?.addEventListener('click', () => startRound(stage, data, nextLv, next));
  el.querySelector('.rp-exam')?.addEventListener('click', () => go(freshExam(stage, data.exam)));
  el.querySelector('.rp-back').onclick = () => go({ name: 'stage', stage });
}

/* ---------------- 🎓 Thi chặng / đề tổng hợp: đúng format IELTS, không gợi ý, không tra từ khi làm ---------------- */
function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
const mmss = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/** Đánh số câu như đề thật: câu chọn 2 chiếm 2 số. */
function numbering(sections) {
  let n = 1;
  return sections.map((sec) => sec.items.map((it) => { const a = n; n += examMarks(it, sec); return a; }));
}

function optionBoxHTML(sec) {
  if (!sec.options || sec.hideList) return '';
  return `<div class="rp-optbox">${sec.optionsTitle ? `<b class="small">${esc(sec.optionsTitle)}</b>` : ''}${sec.options.map((o) => `<div class="small"><b>${esc(o.key)}</b>${o.text ? ` ${esc(o.text)}` : ''}</div>`).join('')}</div>`;
}

function examQHTML(v, sec, it, si, i, num) {
  const key = `${si}.${i}`;
  const val = v.answers[key];
  const done = !!v.result;
  const rs = v.result?.results[si]?.[i];
  const allOk = rs && rs.every((r) => r.ok);
  const kind = examKind(it, sec);
  const opts = examOptions(it, sec);
  const marks = examMarks(it, sec);
  const label = marks > 1 ? `${num}–${num + marks - 1}` : `${num}`;
  let body = '';
  if (kind === 'typeIn') {
    const parts = String(it.prompt).split('___');
    body = `${esc(parts[0])}<input type="text" class="rp-ein" data-k="${key}" value="${esc(val || '')}" ${done ? 'disabled' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">${esc(parts[1] || '')}`;
  } else if (kind === 'choose' && !it.options) {
    body = `${esc(it.prompt)}<div><select class="rp-sel" data-k="${key}" ${done ? 'disabled' : ''}><option value="">— chọn —</option>${opts.map((o) => `<option value="${esc(o.key)}" ${val === o.key ? 'selected' : ''}>${esc(o.key)}${sec.selectText && o.text ? ` · ${esc(o.text)}` : ''}</option>`).join('')}</select></div>`;
  } else {
    const multi = kind === 'pickTwo';
    const chosen = multi ? (val || []) : [val];
    body = `${esc(it.prompt)}<div class="rp-radios">${opts.map((o) => `<label class="rp-radio${chosen.includes(o.key) ? ' on' : ''}${done && (multi ? it.answers.includes(o.key) : it.answer === o.key) ? ' right' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="q${key}" data-k="${key}" value="${esc(o.key)}" ${chosen.includes(o.key) ? 'checked' : ''} ${done ? 'disabled' : ''}><b>${esc(o.key)}</b> ${esc(o.text || '')}</label>`).join('')}</div>`;
  }
  const answerLabel = kind === 'pickTwo' ? it.answers.join(', ') : it.answer;
  const firstBad = rs?.find((r) => !r.ok);
  return `<div class="rp-note${rs ? (allOk ? ' ok' : ' bad') : ''}">
    <span class="rp-qn${marks > 1 ? ' wide' : ''}">${label}</span>
    <div class="grow">${body}
      ${firstBad ? `<div class="small rp-why">${kind === 'typeIn' ? esc(REASON[firstBad.reason || 'wrong'](firstBad)) : firstBad.reason === 'empty' ? 'Bạn bỏ trống câu này.' : 'Chưa đúng.'} Đáp án: <b>${esc(answerLabel)}</b></div>` : ''}
      ${rs ? `<details class="small"><summary>Lời giải</summary>${explainHTML(it, null, answerLabel)}</details>` : ''}
    </div></div>`;
}

function drawExam() {
  const v = view; const ex = v.exam; const done = !!v.result;
  const sections = examSections(ex);
  const nums = numbering(sections);
  const total = nums.length ? sections.reduce((a, sec) => a + sec.items.reduce((b, it) => b + examMarks(it, sec), 0), 0) : 0;
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>🎓 ${v.stage.mock ? esc(ex.title) : `Thi chặng ${v.stage.n} · ${esc(v.stage.name)}`}</b><div class="muted small">${done ? 'Xem lời giải · bật 🔍 để tra từ' : `${total} câu · ${v.endAt ? 'hẹn giờ' : `khoảng ${ex.minutes || 8} phút`} · không gợi ý · không tra từ`}</div></div>
    ${done ? `<div class="ml-mode" role="group"><button class="${v.look ? '' : 'on'}" data-look="0">📄 Bài</button><button class="${v.look ? 'on' : ''}" data-look="1">🔍 Tra từ</button></div>`
    : v.endAt ? `<span class="rp-timer" aria-live="polite">⏱ ${mmss(v.endAt - Date.now())}</span>` : ''}
  </div>
  ${done ? resultBanner(v) : ''}
  ${v.stage.mock ? '' : `<div class="rp-exam-title"><b>${esc(ex.title)}</b></div>`}
  <div class="ml-passage${v.look ? ' look' : ''}">${ex.paragraphs.map((p) => `<div class="ml-para${ex.paragraphs.length > 1 || p.letter ? '' : ' single'}">${p.letter ? `<span class="ml-letter">${esc(p.letter)}</span>` : ''}<p>${done ? wordsHTML(p.text) : esc(p.text)}</p></div>`).join('')}</div>
  ${sections.map((sec, si) => `
    <div class="rp-instr">${sec.title ? `<div>${esc(sec.title)}</div>` : ''}${esc(sec.instruction || '')}</div>
    ${optionBoxHTML(sec)}
    ${sec.notesTitle ? `<div class="rp-exam-title"><b>${esc(sec.notesTitle)}</b></div>` : ''}
    <div class="rp-notes">${sec.items.map((it, i) => examQHTML(v, sec, it, si, i, nums[si][i])).join('')}</div>`).join('')}
  <div class="ml-foot">${done
    ? '<button class="btn rp-retry">↻ Làm lại</button><button class="btn primary rp-back">Về chặng</button>'
    : '<button class="btn primary rp-submit" style="flex:1">Nộp bài</button>'}</div>`;
  el.querySelector('.ml-exit').onclick = () => {
    if (!done && Object.keys(v.answers).length && !confirm('Thoát sẽ bỏ bài đang làm. Thoát?')) return;
    go({ name: 'stage', stage: v.stage });
  };
  el.querySelectorAll('.rp-ein, .rp-sel').forEach((inp) => { inp.oninput = inp.onchange = () => { v.answers[inp.dataset.k] = inp.value; }; });
  el.querySelectorAll('.rp-radio input').forEach((inp) => inp.onchange = () => {
    const k = inp.dataset.k;
    if (inp.type === 'radio') v.answers[k] = inp.value;
    else {
      const it = sections[+k.split('.')[0]].items[+k.split('.')[1]];
      let cur = (v.answers[k] || []).filter((x) => x !== inp.value);
      if (inp.checked) cur = [...cur, inp.value].slice(-it.answers.length);
      v.answers[k] = cur;
    }
    el.querySelectorAll(`.rp-radio input[data-k="${k}"]`).forEach((x) => {
      x.checked = inp.type === 'radio' ? x.value === v.answers[k] : v.answers[k].includes(x.value);
      x.closest('.rp-radio').classList.toggle('on', x.checked);
    });
  });
  el.querySelectorAll('[data-look]').forEach((b) => b.onclick = () => { v.look = b.dataset.look === '1'; closeLookup(); drawExam(); });
  if (done) {
    el.querySelector('.ml-passage').addEventListener('click', (e) => { const w = e.target.closest('.tw'); if (v.look && w) openLookup(w, w.dataset.w, { lesson: lessonOf(v.stage) }); });
    el.querySelectorAll('details').forEach((d) => attachTapLookup(d, { lesson: lessonOf(v.stage) }));
    bindWeak();
  }
  el.querySelector('.rp-submit')?.addEventListener('click', () => submitExam(false));
  el.querySelector('.rp-retry')?.addEventListener('click', () => go(freshExam(v.stage, v.exam, v.key)));
  el.querySelector('.rp-back')?.addEventListener('click', () => go({ name: 'stage', stage: v.stage }));
  if (!done && v.endAt && !timer) {
    timer = setInterval(() => {
      const left = v.endAt - Date.now();
      const t = el.querySelector('.rp-timer');
      if (t) { t.textContent = `⏱ ${mmss(left)}`; t.classList.toggle('low', left < 120000); }
      if (left <= 0 && view === v && !v.result) { stopTimer(); toast('⏰ Hết giờ! Bài được nộp tự động.'); submitExam(true); }
    }, 1000);
  }
}

function resultBanner(v) {
  const { score, msg, firstPass, weak } = v.result;
  const rows = weak ? Object.entries(weak).filter(([, x]) => x.total) : [];
  return `<div class="card ml-result">
    <div class="ml-big">${score.passed ? '🎓' : '💪'}</div>
    <h2 style="margin:4px 0">${score.correct}/${score.total} câu đúng</h2>
    <div class="muted small">${score.passed ? (firstPass ? `Chúc mừng! Bạn đã có kỹ năng ${esc(v.stage.name)}.` : 'Đạt rồi! Làm lại để giữ phong độ.') : `Cần đúng từ ${Math.ceil(score.total * PASS_RATIO)} câu để đạt. Ôn lại nấc 3 rồi làm lại nhé.`}</div>
    ${msg ? `<div class="rwline">${esc(msg)}</div>` : ''}
    ${rows.length ? `<div style="text-align:left;margin-top:10px"><b class="small">📊 Dạng bạn hay sai trong đề này</b>${weakTableHTML(rows)}</div>` : ''}
  </div>`;
}

async function submitExam(auto) {
  const v = view; if (v.result) return;
  const sections = examSections(v.exam);
  if (!auto) {
    const empty = sections.reduce((a, sec, si) => a + sec.items.filter((it, i) => { const x = v.answers[`${si}.${i}`]; return !x || (Array.isArray(x) && !x.length) || !String(x).trim(); }).length, 0);
    if (empty && !confirm(`Còn ${empty} câu chưa làm. Vẫn nộp bài?`)) return;
  }
  stopTimer();
  const results = sections.map((sec, si) => sec.items.map((it, i) => gradeExamItem(it, sec, v.answers[`${si}.${i}`])));
  const score = examScore(results.flat(2));
  const prog = await getProg();
  const firstPass = score.passed && !prog.passed?.[v.stage.id];
  let next = applyExam(prog, v.key, score);
  let weak = null;
  if (v.stage.mock) {
    weak = weakTypes(sections, results);
    next = { ...next, weak: mergeWeak(prog.weak, weak) };
    if (score.passed && !next.passed[v.stage.id]) next.passed = { ...next.passed, [v.stage.id]: { score: score.correct, total: score.total, at: Date.now() } };
  }
  await setMeta('readPath', next);
  const reward = examReward(score, firstPass);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: v.stage.mock ? `Đề tổng hợp: ${v.exam.title}` : `Thi chặng ${v.stage.n}: ${v.stage.name}`, ...reward })) || ''; } catch { msg = ''; }
  v.result = { results, score, msg, firstPass, weak };
  haptic(score.passed ? 20 : 10);
  drawExam();
  el.scrollIntoView?.({ block: 'start' });
}
