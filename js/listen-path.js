// 🎧 Nghe từ gốc (Phase 30A–30G): bản đồ 7 chặng Listening theo dạng câu hỏi → nấc → màn → 🎓 thi chặng.
// Âm thanh bằng giọng đọc của app (speakDialog: mỗi người nói 1 giọng), không dùng file nghe có bản quyền.
// Chấm bằng bộ máy bước chung của Đọc từ gốc (js/rp-core.js); lời bài ẩn/hiện theo nấc (js/lp-core.js).
// EXP / vàng chỉ cộng qua ctx.onComplete khi xong cả màn hoặc nộp bài thi. Nghe lại, tra từ không cộng gì.
import { esc, haptic, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { clueStars, roundReward, applyProgress, splitSentences } from './match-core.js';
import {
  stepsFor, resolveStep, checkStep, examScore, examReward, applyExam, stageStatus,
  examOptions, examKind, examMarks, gradeExamItem, weakTypes, mergeWeak, PASS_RATIO,
} from './rp-core.js';
import {
  LP_STAGES, LP_MODES, transcriptVisible, spokenLines, sayFor, examParts, flatExam, playsAllowed,
} from './lp-core.js';
import { speakDialog, stopSpeech } from './speech.js';
import { wordsHTML, openLookup, closeLookup, attachTapLookup } from './tap-lookup.js';

const cache = {};
async function loadJSON(key, url) {
  if (key in cache) return cache[key];
  try {
    const r = await fetch(url);
    cache[key] = r.ok ? await r.json() : null;
  } catch { cache[key] = null; }
  return cache[key];
}
const loadStage = (st) => (st.file ? loadJSON(st.id, st.file) : Promise.resolve(null));

let view = null; // { name: 'hub'|'stage'|'round'|'exam', stage, ... }
let el = null;
let ctx = {};
let audio = { token: 0, playing: '' }; // playing = khoá của đoạn đang phát ('' = im lặng)
let rate = 0.9;

export function resetListenPath() { view = null; stopAudio(); closeLookup(); }

const getProg = async () => (await getMeta('listenPath', null)) || { done: {}, passed: {}, exams: {} };
const starStr = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
const lessonOf = (st) => `Nghe từ gốc · ${st.name}`;

export async function viewListenPath(root, c = {}) {
  el = root; ctx = c;
  if (!view) view = { name: 'hub' };
  try {
    if (view.name === 'hub') return await drawHub();
    if (view.name === 'stage') return await drawStage();
    if (view.name === 'round') return drawRound();
    if (view.name === 'exam') return drawExam();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
  }
}
const go = (v) => { stopAudio(); closeLookup(); view = v; haptic(8); return viewListenPath(el, ctx); };

/* ---------------- Âm thanh ---------------- */
function stopAudio() { audio.token++; audio.playing = ''; stopSpeech(); }

/** Phát 1 đoạn hội thoại; `key` để biết nút nào đang phát. Trả về khi đọc xong hoặc bị dừng. */
async function play(key, lines) {
  stopAudio();
  const token = audio.token;
  audio.playing = key;
  syncBars();
  try { await speakDialog(spokenLines(lines), rate); } catch { /* máy không đọc được: bỏ qua */ }
  if (token !== audio.token) return;
  audio.playing = '';
  syncBars();
}

/** Thông số thanh nghe theo màn hình đang mở: màn chơi nghe tự do, thi giới hạn lượt mỗi phần. */
function barOpts(key) {
  const v = view;
  if (v?.name === 'round') return { plays: v.plays };
  if (v?.name === 'exam') {
    const pi = +key.replace('part', '');
    return v.result ? { plays: v.plays[pi], label: '▶ Nghe lại' } : { plays: v.plays[pi], max: v.max };
  }
  return {};
}
/** Chỉ vẽ lại thanh nghe (không vẽ lại cả trang, để không mất chữ đang gõ trong bài thi). */
function syncBars() {
  el?.querySelectorAll('.lp-audio').forEach((b) => { b.outerHTML = audioBarHTML(b.dataset.key, barOpts(b.dataset.key)); });
}
const boundRoots = new WeakSet();
function bindAudio() {
  if (!el || boundRoots.has(el)) return;
  boundRoots.add(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.lp-play, .lp-rate');
    const v = view;
    if (!b || !v) return;
    if (b.classList.contains('lp-rate')) { rate = rate < 0.85 ? 0.9 : 0.75; toast(rate < 0.85 ? '🐢 Đọc chậm' : '🎧 Tốc độ thường'); syncBars(); return; }
    const key = b.closest('.lp-audio').dataset.key;
    if (audio.playing === key) {
      if (v.name === 'exam' && !v.result && !confirm('Dừng lại sẽ mất lượt nghe này. Dừng?')) return;
      stopAudio(); syncBars(); return;
    }
    if (v.name === 'round') { v.plays++; play(key, v.round.lines); return; }
    if (v.name === 'exam') {
      const pi = +key.replace('part', '');
      if (!v.result && v.plays[pi] >= v.max) return;
      v.plays[pi]++;
      play(key, examParts(v.exam)[pi].lines);
    }
  });
}

function audioBarHTML(key, { plays = 0, max = 0, label = '▶ Nghe' } = {}) {
  const on = audio.playing === key;
  const left = max ? max - plays : Infinity;
  const can = on || left > 0;
  return `<div class="lp-audio" data-key="${esc(key)}">
    <button class="btn ${on ? '' : 'primary'} lp-play" ${can ? '' : 'disabled'}>${on ? '⏹ Dừng' : left <= 0 ? '🔇 Hết lượt nghe' : label}</button>
    <button class="btn lp-rate" aria-label="Tốc độ đọc">${rate < 0.85 ? '🐢 Chậm' : '🎧 Thường'}</button>
    <span class="muted small grow" style="text-align:right">${max ? `Còn ${Math.max(0, left)}/${max} lượt nghe` : plays ? `Đã nghe ${plays} lần` : 'Nghe bao nhiêu lần cũng được'}</span>
  </div>`;
}

/* ---------------- Sơ đồ (chặng Map) ---------------- */
const FILL = { building: '#f7f6f3', road: '#e9e9e7', water: '#dbeafe', park: '#dff3e4', path: '#efe7da', room: '#fbfbfa' };
export function mapSVG(map, picked) {
  if (!map) return '';
  const shapes = (map.shapes || []).map((s) => {
    const cx = s.x + s.w / 2; const cy = s.y + s.h / 2;
    const fill = FILL[s.kind] || FILL.building;
    const stroke = s.kind === 'road' || s.kind === 'path' ? 'none' : '#c9c7c2';
    const label = s.label ? `<text x="${cx}" y="${s.key ? cy + 15 : cy + 4}" text-anchor="middle" font-size="${s.small ? 9 : 10.5}" fill="#37352f">${esc(s.label)}</text>` : '';
    const key = s.key ? `<circle cx="${cx}" cy="${s.label ? cy - 5 : cy}" r="10" fill="${picked === s.key ? '#2383e2' : '#fff'}" stroke="#2383e2" stroke-width="1.5"/><text x="${cx}" y="${(s.label ? cy - 5 : cy) + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${picked === s.key ? '#fff' : '#2383e2'}">${esc(s.key)}</text>` : '';
    return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.kind === 'road' || s.kind === 'path' ? 0 : 4}" fill="${fill}" stroke="${stroke}"/>${label}${key}`;
  }).join('');
  const you = map.you ? `<circle cx="${map.you.x}" cy="${map.you.y}" r="6" fill="#e03e3e"/><text x="${map.you.x + 9}" y="${map.you.y + 4}" font-size="10" font-weight="600" fill="#e03e3e">${esc(map.you.label || 'You are here')}</text>` : '';
  const north = map.north !== false ? `<g transform="translate(${map.w - 18},18)"><path d="M0,-11 L6,5 L0,1 L-6,5 Z" fill="#37352f"/><text y="16" text-anchor="middle" font-size="9" font-weight="700">N</text></g>` : '';
  return `<div class="lp-map">${map.title ? `<div class="small"><b>${esc(map.title)}</b></div>` : ''}<svg viewBox="0 0 ${map.w} ${map.h}" role="img" aria-label="${esc(map.title || 'Sơ đồ')}">${shapes}${you}${north}</svg></div>`;
}

/* ---------------- Bản đồ chặng ---------------- */
async function stageIds(s) {
  const d = await loadStage(s);
  if (!d) return [];
  if (s.mock) return (d.tests || []).map((t) => t.id);
  return (d.levels || []).flatMap((l) => l.rounds.map((r) => r.id));
}

async function drawHub() {
  const prog = await getProg();
  const rounds = {};
  for (const s of LP_STAGES) rounds[s.id] = await stageIds(s);
  const examDone = Object.fromEntries(Object.keys(prog.exams || {}).map((k) => [k, 1]));
  const { list } = stageStatus(rounds, { ...(prog.done || {}), ...examDone }, prog.passed || {}, LP_STAGES);
  const ready = list.filter((s) => s.has);
  const skills = list.filter((s) => s.passed).length;
  el.innerHTML = `
  <div class="card">
    <div class="row">
      ${ctx.onBack ? '<button class="btn ml-back" aria-label="Quay lại">‹</button>' : ''}
      <div class="grow">
        <h2 style="margin:0">🎧 Nghe từ gốc</h2>
        <div class="muted small" style="margin-top:2px">Học lần lượt từng dạng câu hỏi IELTS Listening qua bài nghe ngắn. Qua 🎓 thi chặng là có kỹ năng làm dạng đó.</div>
      </div>
      <span class="tag blue">${skills}/${LP_STAGES.length} kỹ năng</span>
    </div>
    <div class="progress" style="margin:10px 0 4px"><i style="width:${Math.round((skills / LP_STAGES.length) * 100)}%"></i></div>
    <div class="muted small">Đeo tai nghe nếu được. Nấc 1 có lời bài để nhìn theo, nấc 2–3 chỉ nghe. Bấm <b>🐢 Chậm</b> nếu máy đọc nhanh quá.</div>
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
  <p class="muted small" style="margin:6px 2px 16px">${ready.length === LP_STAGES.length ? 'Học xong 6 chặng đầu thì làm 🎓 Thi thử: 4 phần, mỗi phần chỉ được nghe 1 lần như đề thật.' : `${ready.length}/${LP_STAGES.length} chặng đã có bài. Các chặng còn lại sẽ mở dần theo lộ trình.`}</p>`;
  el.querySelector('.ml-back')?.addEventListener('click', () => { resetListenPath(); ctx.onBack?.(); });
  el.querySelectorAll('[data-stage]').forEach((b) => b.onclick = () => go({ name: 'stage', stage: LP_STAGES.find((s) => s.id === b.dataset.stage) }));
}

/* ---------------- Trang 1 chặng: nấc → màn + thi chặng ---------------- */
const freshExam = (stage, exam, key) => ({
  name: 'exam', stage, exam, flat: flatExam(exam), key: key || stage.id, answers: {}, result: null, look: false,
  plays: examParts(exam).map(() => 0), max: playsAllowed(exam, stage.mock),
});

function examCardHTML(stage, exam, prog, key, label = 'Thi chặng') {
  const ex = prog.exams?.[key];
  const passed = stage.mock ? ex && ex.best / ex.total >= PASS_RATIO : prog.passed?.[stage.id];
  const flat = flatExam(exam);
  const marks = flat.sections.reduce((a, sec) => a + sec.items.reduce((b, it) => b + examMarks(it, sec), 0), 0);
  const parts = examParts(exam).length;
  const max = playsAllowed(exam, stage.mock);
  return `<section class="ml-level rp-exam-card">
    <div class="ml-lhead"><div class="ml-lem">🎓</div><div class="grow">
      <div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(label)}</b>${passed ? '<span class="tag green">✅ Đạt</span>' : ''}${ex ? `<span class="tag">Tốt nhất ${ex.best}/${ex.total}</span>` : ''}</div>
      <div class="muted small">${stage.mock ? `${esc(exam.title)} · ` : ''}${parts > 1 ? `${parts} phần · ` : ''}${marks} câu · mỗi phần nghe ${max === 1 ? 'đúng 1 lần như thi thật' : `tối đa ${max} lần`}, không gợi ý, không hiện lời khi làm. Đúng từ ${Math.ceil(marks * PASS_RATIO)} câu là đạt.</div></div></div>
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
        <div class="muted small">${esc(lv.goal)}</div>
        <div class="small lp-mode">${lv.transcript === 'show' ? '👀' : lv.transcript === 'after' ? '🙈' : '🎧'} ${esc(LP_MODES[lv.transcript] || '')}</div></div></div>
      <div class="ml-rounds">${lv.rounds.map((r, i) => {
        const d = done[r.id];
        return `<button class="ml-rbtn${d ? ' done' : ''}" data-lv="${lv.level}" data-r="${esc(r.id)}"><span class="ml-rn">${i + 1}</span><span class="grow ml-rt">${esc(r.title)}</span><span class="ml-rs">${d ? starStr(Math.round((d.stars / d.max) * 3)) : '›'}</span></button>`;
      }).join('')}</div>
    </section>`;
  }).join('')}
  ${data.exam ? examCardHTML(st, data.exam, prog, st.id) : ''}`;
  el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    const lv = data.levels.find((l) => l.level === +b.dataset.lv);
    startRound(st, data, lv, lv.rounds.find((r) => r.id === b.dataset.r));
  });
  el.querySelector('.rp-start-exam')?.addEventListener('click', () => go(freshExam(st, data.exam)));
}

function weakTableHTML(rows) {
  return `<div class="rp-weak">${rows.map(([type, v]) => {
    const s = LP_STAGES.find((x) => x.id === type);
    const pct = Math.round((v.wrong / v.total) * 100);
    return `<button class="rp-wrow" ${s ? `data-goto="${s.id}"` : 'disabled'}>
      <span class="grow">${s ? `${s.em} ${esc(s.name)}` : esc(type)}</span>
      <span class="rp-wbar"><i style="width:${pct}%"></i></span>
      <span class="small ${pct >= 40 ? 'rp-wbad' : 'muted'}">sai ${v.wrong}/${v.total}</span>
      ${s ? '<span class="muted">›</span>' : ''}</button>`;
  }).join('')}</div>`;
}
function bindWeak() {
  el.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => go({ name: 'stage', stage: LP_STAGES.find((s) => s.id === b.dataset.goto) }));
}

/* ---------------- Màn chơi ---------------- */
function startRound(stage, data, level, round) {
  stopAudio(); closeLookup();
  view = {
    name: 'round', stage, data, level, round, idx: 0, mode: 'pick', result: null, plays: 0,
    st: round.items.map((it) => ({
      steps: stepsFor(level.level, it, 'listen').map((s) => resolveStep(s, round)),
      si: 0, firstWrong: 0, evidenceWrong: 0, hinted: false, peek: false, done: false, feedback: '', typed: '', crossed: [], picked: [],
    })),
  };
  haptic(8);
  drawRound();
}

function markWrong(s) {
  if (s.steps.length > 1 && s.si === 0) s.firstWrong++;
  else s.evidenceWrong++;
}

const REASON = {
  empty: () => 'Bạn chưa trả lời.',
  tooMany: (r) => `Quá ${r.max} từ. Đề yêu cầu NO MORE THAN ${['', 'ONE WORD', 'TWO WORDS', 'THREE WORDS'][r.max] || `${r.max} WORDS`} AND/OR A NUMBER: gõ thừa từ là mất điểm dù đúng ý.`,
  spelling: () => 'Gần đúng nhưng sai chính tả. Bài nghe IELTS chấm cả chính tả: nghe lại phần đánh vần hoặc chép đúng từng chữ.',
  wrong: () => 'Chưa đúng. Nghe lại đoạn có đáp án, chú ý chỗ người nói sửa lại hoặc nhắc lần hai.',
};

function promptHTML(it, s) {
  if (!String(it.prompt).includes('___')) {
    return esc(it.prompt) + (s.done && it.showAnswer !== false ? ` <span class="rp-blank done">${esc(it.answer)}</span>` : '');
  }
  const parts = String(it.prompt).split('___');
  const fill = s.done ? `<span class="rp-blank done">${esc(it.answer)}</span>` : '<span class="rp-blank">&nbsp;</span>';
  return esc(parts[0]) + fill + esc(parts[1] || '');
}

const norm2 = (t) => String(t).toLowerCase().trim();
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

function stepHTML(v) {
  const s = v.st[v.idx];
  if (s.done) return '';
  const step = s.steps[s.si];
  const ask = step.ask ? esc(step.ask) : null;
  if (step.kind === 'choose' || step.kind === 'eliminate' || step.kind === 'pickAll') {
    const used = usedOptions(v, step);
    const q = ask || (step.kind === 'eliminate' ? `Gạch <b>${step.count} đáp án sai</b> trước (${s.crossed.length}/${step.count}).`
      : step.kind === 'pickAll' ? `Chọn <b>${step.answers.length} đáp án đúng</b> (${s.picked.length}/${step.answers.length}).`
        : 'Chọn đáp án bạn nghe được:');
    const long = step.options.some((o) => String(o).length > 24);
    return `<div class="ml-ask">${q}</div><div class="ml-opts${long ? ' rp-col' : ''}">${step.options.map((o, i) => {
      const crossed = s.crossed.includes(i); const picked = s.picked.includes(i); const isUsed = used.has(norm2(o));
      return `<button class="btn rp-opt${crossed ? ' crossed' : ''}${picked ? ' picked' : ''}${isUsed ? ' used' : ''}" data-o="${i}" ${crossed || picked ? 'disabled' : ''}>${esc(o)}${isUsed ? ' <span class="muted small">(đã dùng)</span>' : ''}</button>`;
    }).join('')}</div>`;
  }
  if (step.kind === 'tapSentence') return `<div class="ml-ask">${ask || 'Mở lời bài bên dưới và chạm vào <b>câu</b> bạn nghe thấy đáp án.'}</div>`;
  if (step.kind === 'typeIn') {
    return `<div class="ml-ask">${ask || `Gõ đáp án bạn nghe được: <b>tối đa ${step.maxWords || 2} từ và/hoặc 1 con số</b>.`}</div>
      <form class="rp-type"><input type="text" class="rp-input" value="${esc(s.typed)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Đáp án"><button class="btn primary" type="submit">Kiểm tra</button></form>`;
  }
  return '';
}

/** Lời bài: tên người nói + các câu (chạm được ở bước chạm câu, nghe lại từng câu bằng nút ▶). */
function transcriptHTML(lines, { evidence, solved = new Map(), tappable = false } = {}) {
  return `<div class="lp-lines">${lines.map((l) => `<div class="lp-line"><b class="lp-who ${l.g === 'm' ? 'm' : 'f'}">${esc(l.who)}</b><p>${splitSentences(l.text).map((sent) => {
    const n = solved.get(sent);
    const hint = evidence && sent === evidence;
    return `<span class="ts${n ? ' solved' : ''}${hint ? ' rp-hint' : ''}${tappable ? '' : ' lp-still'}" data-s="${esc(sent)}">${n ? `<sup class="ml-n">${n}</sup>` : ''}${wordsHTML(sent)}</span>`;
  }).join(' ')}</p></div>`).join('')}</div>`;
}

function explainHTML(it, stars, answerLabel) {
  return `<div class="callout ml-explain"><div class="ci">✅</div><div class="grow small">
    <div class="row"><b class="grow">Đáp án: ${esc(answerLabel ?? it.answer)}</b>${stars != null ? `<span class="ml-stars">${starStr(stars)}</span>` : ''}</div>
    ${it.evidence ? `<div class="ml-ev"><button class="btn lp-say" data-say="${esc(it.evidence)}" aria-label="Nghe lại câu này">🔊</button> “${markPhrase(it.evidence, [it.answer, it.keyPair?.[1]])}”</div>` : ''}
    ${it.keyPair ? `<div class="ml-pair"><span>${esc(it.keyPair[0])}</span> ↔ <mark>${esc(it.keyPair[1])}</mark></div>` : ''}
    <div>${esc(it.explain)}</div></div></div>`;
}
function markPhrase(text, phrases) {
  const lo = String(text).toLowerCase();
  for (const ph of phrases) {
    const i = ph ? lo.indexOf(String(ph).toLowerCase()) : -1;
    if (i >= 0) return esc(text.slice(0, i)) + `<mark>${esc(text.slice(i, i + ph.length))}</mark>` + esc(text.slice(i + ph.length));
  }
  return esc(text);
}

function drawRound() {
  const v = view;
  if (v.result) return drawRoundResult();
  const { level, round, idx } = v;
  const it = round.items[idx];
  const s = v.st[idx];
  const step = s.steps[s.si];
  const earned = v.st.reduce((a, x) => a + (x.done ? clueStars(x) : 0), 0);
  const first = idx === 0 && !s.done && !s.firstWrong && !s.evidenceWrong && s.si === 0 && !v.plays;
  const visible = transcriptVisible(level.transcript, s, step);
  const solved = new Map();
  round.items.forEach((x, i) => { if (v.st[i].done && x.evidence) solved.set(x.evidence, i + 1); });
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>Nấc ${level.level} · ${esc(round.title)}</b><div class="muted small">⭐ ${earned}/${round.items.length * 3}</div></div>
    ${visible ? `<div class="ml-mode" role="group" aria-label="Chế độ chạm">
      <button class="${v.mode === 'pick' ? 'on' : ''}" data-mode="pick">✍️ Làm bài</button>
      <button class="${v.mode === 'look' ? 'on' : ''}" data-mode="look">🔍 Tra từ</button>
    </div>` : ''}
  </div>
  <div class="ml-dots">${round.items.map((_, i) => `<i class="${v.st[i].done ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
  ${first && level.tip ? `<div class="callout blue ml-tip"><div class="ci">📌</div><div class="grow small">${esc(level.tip)}</div></div>` : ''}
  ${round.scene ? `<div class="rp-roundnote small">🎬 ${esc(round.scene)}</div>` : ''}
  ${audioBarHTML('round', { plays: v.plays })}
  ${mapSVG(round.map)}
  <div class="ml-clue"><div class="row" style="gap:6px"><b class="grow">${v.stage.em} Câu ${idx + 1}/${round.items.length}</b></div><div class="ml-ctext">${promptHTML(it, s)}</div></div>
  <div class="ml-prompt">${stepHTML(v)}${s.feedback ? `<div class="ml-fb">${esc(s.feedback)}</div>` : ''}</div>
  ${s.done ? explainHTML(it, clueStars(s)) : ''}
  <div class="ml-passage lp-script${v.mode === 'look' ? ' look' : ''}">${visible
    ? transcriptHTML(round.lines, { evidence: s.hinted && !s.done ? it.evidence : null, solved, tappable: step?.kind === 'tapSentence' && !s.done })
    : `<div class="lp-hidden"><div class="small">🙈 Lời bài đang ẩn. Hãy nghe và trả lời trước.</div><button class="btn lp-peek">👁 Hiện lời (mất ★3 câu này)</button></div>`}</div>
  <div class="ml-foot">${s.done
    ? `<button class="btn primary ml-next">${idx + 1 < round.items.length ? 'Câu tiếp ›' : 'Xem kết quả 🏁'}</button>`
    : `<button class="btn ml-hint">💡 ${s.hinted ? 'Nghe lại câu chứa đáp án' : 'Nghe lại câu chứa đáp án (mất ★3)'}</button>`}</div>`;

  el.querySelector('.ml-exit').onclick = () => go({ name: 'stage', stage: v.stage });
  el.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { v.mode = b.dataset.mode; closeLookup(); if (v.mode === 'look') toast('🔍 Chạm vào từ bất kỳ để xem nghĩa'); drawRound(); });
  bindAudio();
  const ex = el.querySelector('.ml-explain'); if (ex) attachTapLookup(ex, { lesson: lessonOf(v.stage) });
  el.querySelectorAll('.lp-say').forEach((b) => b.onclick = (e) => { e.stopPropagation(); play('say', [sayFor(round.lines, b.dataset.say)]); });
  el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => answer(+b.dataset.o, b));
  const f = el.querySelector('.rp-type');
  if (f) {
    const inp = f.querySelector('input');
    inp.oninput = () => { s.typed = inp.value; };
    f.onsubmit = (e) => { e.preventDefault(); answer(inp.value, f.querySelector('button')); };
  }
  el.querySelector('.lp-script').addEventListener('click', onScriptTap);
  el.querySelector('.lp-peek')?.addEventListener('click', () => { s.peek = true; s.hinted = true; haptic(8); drawRound(); });
  el.querySelector('.ml-hint')?.addEventListener('click', () => {
    s.hinted = true; haptic(8);
    drawRound();
    if (it.evidence) play('hint', [sayFor(round.lines, it.evidence)]);
  });
  el.querySelector('.ml-next')?.addEventListener('click', nextItem);
  if (s.done) el.querySelector('.ml-explain')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function wrongText(step, value) {
  const opt = step.options?.[value];
  if (step.why && step.why[value] != null) return `“${opt}”: ${step.why[value]}`;
  if (step.kind === 'eliminate') return `“${opt}” chính là đáp án đúng, đừng gạch nó! Gạch các lựa chọn người nói đã bỏ hoặc không nhắc tới.`;
  if (step.kind === 'tapSentence') return 'Câu này chưa chứa đáp án. Tìm câu có thông tin trả lời câu hỏi (thường sau chỗ người nói sửa lại).';
  return `“${opt ?? value}” chưa đúng. Nghe lại: người nói có thể nhắc 1 ý rồi đổi sang ý khác.`;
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

function onScriptTap(ev) {
  const v = view; if (!v || v.name !== 'round') return;
  const s = v.st[v.idx];
  const w = ev.target.closest('.tw');
  if (v.mode === 'look') { if (w) { haptic(6); openLookup(w, w.dataset.w, { lesson: lessonOf(v.stage) }); } return; }
  const t = ev.target.closest('.ts');
  if (!t) return;
  const step = s.steps[s.si];
  if (!s.done && step.kind === 'tapSentence') { answer(t.dataset.s, t); return; }
  play('say', [sayFor(v.round.lines, t.dataset.s)]); // chạm câu ngoài bước chạm = nghe lại câu đó
}

function nextItem() {
  const v = view; haptic(8);
  if (v.idx + 1 < v.round.items.length) { v.idx++; stopAudio(); closeLookup(); drawRound(); return; }
  finishRound();
}

async function finishRound() {
  const v = view;
  stopAudio();
  const stars = v.st.reduce((a, x) => a + clueStars(x), 0);
  const max = v.round.items.length * 3;
  const prog = await getProg();
  const firstTime = !prog.done?.[v.round.id];
  await setMeta('listenPath', { ...prog, ...applyProgress(prog, v.round.id, stars, max) });
  const reward = roundReward(stars, max, firstTime);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: `Nghe từ gốc: ${v.round.title}`, ...reward })) || ''; } catch { msg = ''; }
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
    <div class="muted small" style="margin-top:6px">${pct >= 0.85 ? 'Rất tốt! Tai bạn đã bắt được đáp án mà không cần nhìn lời.' : 'Làm lại để lấy đủ sao: đọc trước câu hỏi, đoán loại thông tin cần nghe (số, tên, nơi chốn) rồi mới bấm nghe.'}</div>
    <div class="ml-foot" style="justify-content:center">
      <button class="btn rp-again">↻ Làm lại</button>
      ${next ? '<button class="btn primary rp-go">Màn tiếp ›</button>' : data.exam ? '<button class="btn primary rp-exam">🎓 Thi chặng</button>' : ''}
      <button class="btn rp-back">Về chặng</button>
    </div>
  </div>`;
  el.querySelector('.rp-again').onclick = () => startRound(stage, data, level, round);
  el.querySelector('.rp-go')?.addEventListener('click', () => startRound(stage, data, nextLv, next));
  el.querySelector('.rp-exam')?.addEventListener('click', () => go(freshExam(stage, data.exam)));
  el.querySelector('.rp-back').onclick = () => go({ name: 'stage', stage });
}

/* ---------------- 🎓 Thi chặng / thi thử: nghe giới hạn lượt, không gợi ý, lời bài hiện sau khi nộp ---------------- */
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
  const parts = examParts(ex);
  const sections = v.flat.sections;
  let n = 1; const nums = sections.map((sec) => sec.items.map((it) => { const a = n; n += examMarks(it, sec); return a; }));
  const total = n - 1;
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>🎓 ${v.stage.mock ? esc(ex.title) : `Thi chặng ${v.stage.n} · ${esc(v.stage.name)}`}</b><div class="muted small">${done ? 'Xem lời giải · lời bài đã hiện · bật 🔍 để tra từ' : `${total} câu · đọc câu hỏi trước rồi mới bấm nghe · ${v.max === 1 ? 'mỗi phần nghe 1 lần' : `nghe tối đa ${v.max} lần`}`}</div></div>
    ${done ? `<div class="ml-mode" role="group"><button class="${v.look ? '' : 'on'}" data-look="0">📄 Bài</button><button class="${v.look ? 'on' : ''}" data-look="1">🔍 Tra từ</button></div>` : ''}
  </div>
  ${done ? resultBanner(v) : ''}
  ${v.stage.mock ? '' : `<div class="rp-exam-title"><b>${esc(ex.title)}</b></div>`}
  ${parts.map((p, pi) => `<section class="lp-part">
    ${p.title ? `<div class="rp-exam-title"><b>${esc(p.title)}</b></div>` : ''}
    ${p.scene ? `<div class="rp-roundnote small">🎬 ${esc(p.scene)}</div>` : ''}
    ${audioBarHTML(`part${pi}`, done ? { plays: v.plays[pi], label: '▶ Nghe lại' } : { plays: v.plays[pi], max: v.max })}
    ${mapSVG(p.map)}
    ${sections.map((sec, si) => (sec.part !== pi ? '' : `
      <div class="rp-instr">${sec.title ? `<div>${esc(sec.title)}</div>` : ''}${esc(sec.instruction || '')}</div>
      ${optionBoxHTML(sec)}
      ${sec.notesTitle ? `<div class="rp-exam-title"><b>${esc(sec.notesTitle)}</b></div>` : ''}
      <div class="rp-notes">${sec.items.map((it, i) => examQHTML(v, sec, it, si, i, nums[si][i])).join('')}</div>`)).join('')}
    ${done ? `<details class="lp-tdet"><summary class="small"><b>📜 Lời bài phần này</b> (chạm câu để nghe lại)</summary><div class="ml-passage lp-script${v.look ? ' look' : ''}" data-part="${pi}">${transcriptHTML(p.lines)}</div></details>` : ''}
  </section>`).join('')}
  <div class="ml-foot">${done
    ? '<button class="btn rp-retry">↻ Làm lại</button><button class="btn primary rp-back">Về chặng</button>'
    : '<button class="btn primary rp-submit" style="flex:1">Nộp bài</button>'}</div>`;
  el.querySelector('.ml-exit').onclick = () => {
    if (!done && (Object.keys(v.answers).length || v.plays.some(Boolean)) && !confirm('Thoát sẽ bỏ bài đang làm. Thoát?')) return;
    go({ name: 'stage', stage: v.stage });
  };
  bindAudio();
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
    el.querySelectorAll('.lp-script').forEach((box) => box.addEventListener('click', (e) => {
      const w = e.target.closest('.tw');
      if (v.look) { if (w) openLookup(w, w.dataset.w, { lesson: lessonOf(v.stage) }); return; }
      const t = e.target.closest('.ts');
      if (t) play('say', [sayFor(parts[+box.dataset.part].lines, t.dataset.s)]);
    }));
    el.querySelectorAll('details').forEach((d) => attachTapLookup(d, { lesson: lessonOf(v.stage) }));
    el.querySelectorAll('.lp-say').forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); play('say', [sayFor(parts.flatMap((p) => p.lines), b.dataset.say)]); });
    bindWeak();
  }
  el.querySelector('.rp-submit')?.addEventListener('click', submitExam);
  el.querySelector('.rp-retry')?.addEventListener('click', () => go(freshExam(v.stage, v.exam, v.key)));
  el.querySelector('.rp-back')?.addEventListener('click', () => go({ name: 'stage', stage: v.stage }));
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

async function submitExam() {
  const v = view; if (v.result) return;
  const sections = v.flat.sections;
  const empty = sections.reduce((a, sec, si) => a + sec.items.filter((it, i) => { const x = v.answers[`${si}.${i}`]; return !x || (Array.isArray(x) && !x.length) || !String(x).trim(); }).length, 0);
  if (empty && !confirm(`Còn ${empty} câu chưa làm. Vẫn nộp bài?`)) return;
  stopAudio();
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
  await setMeta('listenPath', next);
  const reward = examReward(score, firstPass);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: v.stage.mock ? `Thi thử Listening: ${v.exam.title}` : `Thi chặng nghe ${v.stage.n}: ${v.stage.name}`, ...reward })) || ''; } catch { msg = ''; }
  v.result = { results, score, msg, firstPass, weak };
  haptic(score.passed ? 20 : 10);
  drawExam();
  el.scrollIntoView?.({ block: 'start' });
}
