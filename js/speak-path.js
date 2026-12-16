// 🗣️ Nói từ gốc (Phase 33 · v3.5.0): bản đồ 7 chặng Speaking → nấc → màn → 🎓 thi chặng / thi thử.
// Giọng mẫu bằng giọng đọc của app; nghe người học bằng nhận giọng nói của trình duyệt (SpeechRecognition).
// Máy không có nhận giọng nói (hoặc lỗi mạng, bị chặn) thì ghi âm: tính bằng thời lượng nói thật.
// EXP / vàng chỉ cộng qua ctx.onComplete khi xong cả màn hoặc nộp bài thi. Nghe mẫu, mở gợi ý không cộng gì.
import { esc, haptic, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import { clueStars, roundReward, applyProgress } from './match-core.js';
import { examScore, examReward, applyExam, stageStatus, PASS_RATIO } from './rp-core.js';
import {
  SP_STAGES, SP_SHOW, checkSay, checkTalk, checkBuild, shuffleChunks, recordMinSec, stepsForSpeak, examItems, sayTokens,
} from './sp-core.js';
import * as speech from './speech.js';
import { wordsHTML, closeLookup, attachTapLookup } from './tap-lookup.js';

// Cho phép bài kiểm thử trình duyệt thay micro bằng dữ liệu giả (window.__spTest = { SR, recognize, recorder }).
const io = () => window.__spTest || speech;

const cache = {};
async function loadStage(st) {
  if (st.id in cache) return cache[st.id];
  try { const r = await fetch(st.file); cache[st.id] = r.ok ? await r.json() : null; } catch { cache[st.id] = null; }
  return cache[st.id];
}

let view = null; // { name: 'hub'|'stage'|'round'|'exam', ... }
let el = null;
let ctx = {};
let mic = null; // { kind: 'say'|'talk', mode: 'sr'|'rec', sec, timer, text, h, stopped }
let srBroken = false; // nhận giọng nói lỗi (mạng, bị chặn): chuyển sang ghi âm cho cả phiên

/** Rời tab: tắt micro và đồng hồ chuẩn bị, giữ nguyên chỗ đang học. */
export function stopSpeakMic() { killMic(); if (view?.prepTimer) clearInterval(view.prepTimer); }
export function resetSpeakPath() { killMic(); view = null; speech.stopSpeech(); closeLookup(); }

const getProg = async () => (await getMeta('speakPath', null)) || { done: {}, passed: {}, exams: {} };
const starStr = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
const useSR = () => !!io().SR && !srBroken;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export async function viewSpeakPath(root, c = {}) {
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
const go = (v) => { killMic(); speech.stopSpeech(); closeLookup(); view = v; haptic(8); return viewSpeakPath(el, ctx); };
const redraw = () => (view?.name === 'exam' ? drawExam() : drawRound());

/* ---------------- Micro: nói lại 1 câu (say) · tự nói có giờ (talk) ---------------- */
function killMic() {
  if (!mic) return;
  clearInterval(mic.timer);
  mic.stopped = true;
  try { mic.h?.stop?.(); } catch {}
  mic = null;
}

function srFailed(err) {
  if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(err)) {
    srBroken = true;
    toast(err === 'network' ? 'Nhận giọng nói cần mạng. Chuyển sang ghi âm để tự so.' : 'Máy không cho nhận giọng nói. Chuyển sang ghi âm.', 3200);
    return true;
  }
  return false;
}

/** Nói lại 1 câu. Có nhận giọng nói: nghe 1 lượt rồi chấm chữ. Không có: ghi âm, chấm bằng thời lượng. */
async function startSay(target, onDone) {
  killMic(); speech.stopSpeech();
  const m = { kind: 'say', mode: useSR() ? 'sr' : 'rec', sec: 0, text: '' };
  mic = m;
  try {
    if (m.mode === 'sr') {
      m.h = io().recognize({ continuous: false });
      speech.beep(880, 90);
      redraw();
      const r = await m.h.done;
      if (mic !== m) return;
      mic = null;
      if (r.error && srFailed(r.error)) { redraw(); return; }
      onDone({ mode: 'sr', alts: r.alts || [], error: r.error });
      return;
    }
    m.h = await io().recorder();
    speech.beep(880, 90);
    m.t0 = Date.now();
    m.timer = setInterval(() => { m.sec = (Date.now() - m.t0) / 1000; const c = el?.querySelector('.sp-clock'); if (c) c.textContent = `${m.sec.toFixed(1)} giây`; if (m.sec > 30) stopSay(onDone); }, 100);
    m.onDone = onDone;
    redraw();
  } catch {
    mic = null; toast('Không mở được micro. Hãy cho phép app dùng micro rồi thử lại.', 3200); redraw();
  }
}
async function stopSay() {
  const m = mic; if (!m) return;
  if (m.mode === 'sr') { m.h.stop(); return; }
  clearInterval(m.timer); mic = null;
  const sec = (Date.now() - m.t0) / 1000;
  let url = '';
  try { url = (await m.h.stop()).url; } catch {}
  speech.beep(520, 90);
  m.onDone({ mode: 'rec', sec, url });
}

/** Tự nói có đồng hồ. Có nhận giọng nói thì vừa nói vừa hiện chữ (tự nghe lại nếu máy ngắt giữa chừng). */
async function startTalk(step, onDone) {
  killMic(); speech.stopSpeech();
  const m = { kind: 'talk', mode: useSR() ? 'sr' : 'rec', sec: 0, text: '', base: '', step, onDone };
  mic = m;
  const max = step.max || Math.max(step.min * 4, 60);
  try {
    if (m.mode === 'sr') {
      const listen = () => {
        m.h = io().recognize({ continuous: true, onText: (t) => { m.text = (m.base + ' ' + t).trim(); const lv = el?.querySelector('.sp-live'); if (lv) lv.textContent = m.text; } });
        m.h.done.then((r) => {
          if (mic !== m || m.stopped) return;
          if (r.error && srFailed(r.error)) { finishTalk(); return; }
          m.base = (m.base + ' ' + (r.text || '')).trim(); m.text = m.base;
          listen(); // máy tự ngắt khi im lặng: nghe tiếp tới khi người học bấm dừng
        });
      };
      listen();
    } else {
      m.h = await io().recorder();
    }
  } catch {
    mic = null; toast('Không mở được micro. Hãy cho phép app dùng micro rồi thử lại.', 3200); redraw(); return;
  }
  speech.beep(880, 120);
  m.t0 = Date.now();
  m.timer = setInterval(() => {
    m.sec = Math.floor((Date.now() - m.t0) / 1000);
    const c = el?.querySelector('.sp-clock'); if (c) c.textContent = fmt(m.sec);
    const b = el?.querySelector('.sp-stop'); if (b && m.sec >= step.min) b.classList.add('primary');
    if (m.sec === step.min) speech.beep(1040, 160);
    if (m.sec >= max) finishTalk();
  }, 250);
  redraw();
}
async function finishTalk() {
  const m = mic; if (!m || m.kind !== 'talk') return;
  m.stopped = true; clearInterval(m.timer); mic = null;
  const sec = Math.floor((Date.now() - m.t0) / 1000);
  let url = ''; let text = m.text;
  if (m.mode === 'sr') {
    try { m.h.stop(); const r = await m.h.done; text = (m.base + ' ' + (r.text || '')).trim() || m.text; } catch {}
  } else {
    try { url = (await m.h.stop()).url; } catch {}
  }
  speech.beep(520, 120);
  m.onDone({ mode: m.mode, sec, heard: m.mode === 'sr' ? text : null, url });
}

function micBtnHTML(kind) {
  const on = mic && mic.kind === kind;
  if (kind === 'say') {
    if (on && mic.mode === 'sr') return '<div class="sp-mic on"><span class="sp-dot"></span><b class="grow">Đang nghe… nói câu trên</b><button class="btn sp-stop">Xong</button></div>';
    if (on) return '<div class="sp-mic on"><span class="sp-dot"></span><b class="grow">Đang ghi âm <span class="sp-clock">0.0 giây</span></b><button class="btn primary sp-stop">⏹ Dừng</button></div>';
    return `<button class="btn primary sp-start" style="width:100%">🎙️ ${useSR() ? 'Bấm rồi nói' : 'Ghi âm câu nói'}</button>`;
  }
  if (on) {
    return `<div class="sp-mic on talk"><span class="sp-dot"></span><b class="sp-clock">${fmt(mic.sec)}</b><span class="muted small grow">tối thiểu ${fmt(mic.step.min)}${mic.step.words && mic.mode === 'sr' ? ` · ${mic.step.words} từ` : ''}</span><button class="btn sp-stop${mic.sec >= mic.step.min ? ' primary' : ''}">⏹ Dừng</button></div>
      ${mic.mode === 'sr' ? `<div class="note sp-live">${esc(mic.text) || '<span class="muted">Đang nghe giọng nói…</span>'}</div>` : ''}`;
  }
  return `<button class="btn primary sp-start" style="width:100%">🎙️ Bắt đầu nói</button>`;
}
function bindMic(onSay, onTalk, target, step) {
  el.querySelector('.sp-start')?.addEventListener('click', () => (onSay ? startSay(target, onSay) : startTalk(step, onTalk)));
  el.querySelector('.sp-stop')?.addEventListener('click', () => (mic?.kind === 'say' ? stopSay() : finishTalk()));
}

/** Câu mẫu: chữ (nếu được xem) + nút nghe. Với kết quả nói lại: tô xanh từ máy nghe ra. */
function modelHTML(text, { hit, hidden, audioOk = true } = {}) {
  const toks = String(text).split(/\s+/);
  let k = 0;
  const words = hit ? toks.map((w) => {
    const n = sayTokens(w).length; const ok = hit.slice(k, k + n).every(Boolean); k += n;
    return n ? `<span class="${ok ? 'sp-hit' : 'sp-miss'}">${esc(w)}</span>` : esc(w);
  }).join(' ') : esc(text);
  return `<div class="sp-model">${audioOk ? `<button class="btn sp-play" data-say="${esc(text)}" aria-label="Nghe câu mẫu">🔊</button>` : ''}<span class="grow">${hidden ? '<span class="muted">🙈 Câu mẫu đang ẩn</span>' : words}</span></div>`;
}
function bindPlay() {
  el.querySelectorAll('.sp-play').forEach((b) => b.onclick = (e) => { e.stopPropagation(); if (mic) return; speech.speak(b.dataset.say, view?.rate || 0.9); });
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
  for (const s of SP_STAGES) rounds[s.id] = await stageIds(s);
  const examDone = Object.fromEntries(Object.keys(prog.exams || {}).map((k) => [k, 1]));
  const { list } = stageStatus(rounds, { ...(prog.done || {}), ...examDone }, prog.passed || {}, SP_STAGES);
  const skills = list.filter((s) => s.passed).length;
  el.innerHTML = `
  <div class="card">
    <div class="row">
      ${ctx.onBack ? '<button class="btn ml-back" aria-label="Quay lại">‹</button>' : ''}
      <div class="grow">
        <h2 style="margin:0">🗣️ Nói từ gốc</h2>
        <div class="muted small" style="margin-top:2px">Đi từ nói theo từng cụm từ tới nói liền 2 phút như Part 2. Qua 🎓 thi chặng là lên bậc.</div>
      </div>
      <span class="tag blue">${skills}/${SP_STAGES.length} bậc</span>
    </div>
    <div class="progress" style="margin:10px 0 4px"><i style="width:${Math.round((skills / SP_STAGES.length) * 100)}%"></i></div>
    <div class="muted small">${io().SR ? 'Bấm 🎙️ rồi nói: máy nhận giọng nói (cần mạng) sẽ cho biết nó nghe ra những từ nào.' : 'Trình duyệt này không nhận giọng nói: app ghi âm để bạn nghe lại và so với giọng mẫu.'} Nói to, rõ, ở chỗ yên tĩnh.</div>
  </div>
  <div class="rp-stages">${list.map((s) => `
    <button class="rp-stage${s.isNext ? ' next' : ''}${s.has ? '' : ' soon'}${s.passed ? ' passed' : ''}" data-stage="${s.id}" ${s.has ? '' : 'disabled'}>
      <span class="rp-n">${s.passed ? '✓' : s.n}</span>
      <span class="grow" style="min-width:0">
        <b>${s.em} ${esc(s.name)}</b>
        <span class="muted small">${esc(s.vi)}</span>
        <span class="rp-tags">
          ${!s.has ? '<span class="tag">Sắp có</span>' : s.passed ? '<span class="tag green">✅ Đã lên bậc</span>' : `<span class="tag">${s.done}/${s.total} ${s.mock ? 'đề' : 'màn'}</span>`}
          ${s.isNext ? '<span class="tag blue">Tiếp theo</span>' : ''}
          ${s.recommend ? `<span class="tag yellow">Nên làm trước: Chặng ${s.recommend.n}</span>` : ''}
        </span>
      </span>
      <span class="muted">${s.has ? '›' : ''}</span>
    </button>`).join('')}
  </div>
  <p class="muted small" style="margin:6px 2px 16px">Máy chỉ biết bạn có nói đúng từ và đủ thời gian không, không chấm như giám khảo. Muốn chấm kỹ: dùng “Sao chép gửi Claude” ở mục Nói.</p>`;
  el.querySelector('.ml-back')?.addEventListener('click', () => { resetSpeakPath(); ctx.onBack?.(); });
  el.querySelectorAll('[data-stage]').forEach((b) => b.onclick = () => go({ name: 'stage', stage: SP_STAGES.find((s) => s.id === b.dataset.stage) }));
}

/* ---------------- Trang 1 chặng ---------------- */
function examCardHTML(stage, exam, prog, key, label = 'Thi chặng') {
  const ex = prog.exams?.[key];
  const passed = stage.mock ? ex && ex.best / ex.total >= PASS_RATIO : prog.passed?.[stage.id];
  const n = examItems(exam).length;
  return `<section class="ml-level rp-exam-card">
    <div class="ml-lhead"><div class="ml-lem">🎓</div><div class="grow">
      <div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(label)}</b>${passed ? '<span class="tag green">✅ Đạt</span>' : ''}${ex ? `<span class="tag">Tốt nhất ${ex.best}/${ex.total}</span>` : ''}</div>
      <div class="muted small">${stage.mock ? `${esc(exam.title)} · ` : ''}${n} câu · mỗi câu nói 1 lần, không câu mẫu, không gợi ý. Đạt từ ${Math.ceil(n * PASS_RATIO)} câu là qua.</div></div></div>
    <button class="btn primary rp-start-exam" data-key="${esc(key)}" style="width:100%;margin-top:10px">${ex ? '↻ Làm lại' : stage.mock ? 'Bắt đầu làm đề' : 'Bắt đầu thi chặng'}</button>
  </section>`;
}
const freshExam = (stage, exam, key) => ({ name: 'exam', stage, exam, key: key || stage.id, items: examItems(exam), idx: 0, results: [], phase: 'ask', prepLeft: 0, result: null });

async function drawStage() {
  const st = view.stage;
  const prog = await getProg();
  const data = await loadStage(st);
  const head = `<div class="ml-top"><button class="btn ml-exit" aria-label="Về bản đồ">‹</button>
    <div class="grow"><b>Chặng ${st.n} · ${esc(st.name)}</b><div class="muted small">${esc(st.vi)}</div></div></div>`;
  if (!data) { el.innerHTML = `${head}<div class="callout"><div class="ci">⏳</div><div class="grow small">Chặng này sắp có.</div></div>`; el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' }); return; }
  const done = prog.done || {};
  el.innerHTML = `${head}
  <div class="callout blue"><div class="ci">💡</div><div class="grow small">${esc(data.intro)}</div></div>
  ${st.mock ? data.tests.map((t, i) => examCardHTML(st, t, prog, t.id, `Đề ${i + 1}`)).join('') : data.levels.map((lv) => {
    const n = lv.rounds.filter((r) => done[r.id]).length;
    const prev = data.levels.find((l) => l.level === lv.level - 1);
    const rec = prev && prev.rounds.filter((r) => done[r.id]).length * 2 < prev.rounds.length;
    return `<section class="ml-level">
      <div class="ml-lhead"><div class="ml-lem">${lv.em}</div><div class="grow">
        <div class="row" style="gap:6px;flex-wrap:wrap"><b>Nấc ${lv.level} · ${esc(lv.name)}</b><span class="tag ${n === lv.rounds.length ? 'green' : ''}">${n}/${lv.rounds.length}</span>${rec ? `<span class="tag yellow">Nên làm trước: Nấc ${prev.level}</span>` : ''}</div>
        <div class="muted small">${esc(lv.goal)}</div>
        <div class="small lp-mode">${(lv.show || ['none']).map((k) => esc(SP_SHOW[k])).join(' ')}</div></div></div>
      <div class="ml-rounds">${lv.rounds.map((r, i) => {
        const d = done[r.id];
        return `<button class="ml-rbtn${d ? ' done' : ''}" data-lv="${lv.level}" data-r="${esc(r.id)}"><span class="ml-rn">${i + 1}</span><span class="grow ml-rt">${esc(r.title)}</span><span class="ml-rs">${d ? starStr(Math.round((d.stars / d.max) * 3)) : '›'}</span></button>`;
      }).join('')}</div></section>`;
  }).join('')}
  ${!st.mock && data.exam ? examCardHTML(st, data.exam, prog, st.id) : ''}`;
  el.querySelector('.ml-exit').onclick = () => go({ name: 'hub' });
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    const lv = data.levels.find((l) => l.level === +b.dataset.lv);
    startRound(st, data, lv, lv.rounds.find((r) => r.id === b.dataset.r));
  });
  el.querySelectorAll('.rp-start-exam').forEach((b) => b.onclick = () => go(freshExam(st, st.mock ? data.tests.find((t) => t.id === b.dataset.key) : data.exam, st.mock ? b.dataset.key : st.id)).then(askAloud));
}

/* ---------------- Màn chơi ---------------- */
function startRound(stage, data, level, round) {
  killMic(); speech.stopSpeech(); closeLookup();
  view = {
    name: 'round', stage, data, level, round, idx: 0, result: null, rate: 0.9,
    st: round.items.map((it, i) => ({
      steps: stepsForSpeak(it), si: 0, firstWrong: 0, evidenceWrong: 0, hinted: false, done: false,
      feedback: '', placed: [], order: null, seed: i + 7, last: null, fails: 0, recUrl: '',
    })),
  };
  haptic(8);
  drawRound();
}
const show = (v, k) => (v.level.show || []).includes(k);

function stepBodyHTML(v) {
  const it = v.round.items[v.idx]; const s = v.st[v.idx];
  if (s.done) return '';
  const step = s.steps[s.si];
  if (step.kind === 'choose') {
    return `<div class="ml-ask">${esc(step.ask || 'Chọn câu trả lời tự nhiên và đúng nhất:')}</div>
      <div class="ml-opts rp-col">${step.options.map((o, i) => `<button class="btn rp-opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
  }
  if (step.kind === 'build') {
    if (!s.order) s.order = shuffleChunks(step.chunks, s.seed);
    const used = new Set(s.placed.map((p) => p.i));
    return `<div class="ml-ask">${esc(step.ask || 'Chạm các cụm theo đúng thứ tự để thành câu trả lời:')}</div>
      <div class="sp-line">${s.placed.length ? s.placed.map((p) => `<span class="sp-chip on">${esc(step.chunks[p.i])}</span>`).join(' ') : '<span class="muted small">…</span>'}</div>
      <div class="sp-chips">${s.order.map((i) => `<button class="btn sp-chip" data-c="${i}" ${used.has(i) ? 'disabled' : ''}>${esc(step.chunks[i])}</button>`).join('')}</div>`;
  }
  if (step.kind === 'say') {
    const hideText = !show(v, 'model') && !s.hinted;
    const audioOk = show(v, 'model') || show(v, 'audio') || s.hinted;
    const last = s.last;
    return `<div class="ml-ask">${esc(step.ask || (hideText ? (audioOk ? 'Nghe câu mẫu rồi nói lại:' : 'Nói câu tiếng Anh có nghĩa như trên:') : 'Nghe rồi nói theo câu này:'))}</div>
      ${show(v, 'keys') && !s.hinted && it.keys ? `<div class="sp-keys">${it.keys.map((k) => `<span class="tag">${esc(k)}</span>`).join(' ')}</div>` : ''}
      ${hideText && !audioOk ? '' : modelHTML(step.text, { hidden: hideText, hit: last?.hit && !hideText ? last.hit : null, audioOk })}
      ${last?.heard != null ? `<div class="small sp-heard">Máy nghe ra: “${esc(last.heard || '…')}” · ${Math.round((last.ratio || 0) * 100)}% từ</div>` : ''}
      ${s.recUrl ? `<audio controls src="${s.recUrl}" class="sp-audio"></audio>` : ''}
      ${micBtnHTML('say')}
      ${s.fails >= 2 && useSR() && !mic ? '<button class="btn sp-rec-instead" style="width:100%;margin-top:6px">🎙️ Máy chưa nghe rõ: ghi âm để tự so</button>' : ''}`;
  }
  if (step.kind === 'talk') {
    return `<div class="ml-ask">${esc(step.ask || `Trả lời bằng giọng nói: ít nhất ${step.min} giây${step.words ? `, khoảng ${step.words} từ trở lên` : ''}.`)}</div>
      ${(show(v, 'keys') || show(v, 'model')) && it.keys ? `<div class="sp-keys">${it.keys.map((k) => `<span class="tag">${esc(k)}</span>`).join(' ')}</div>` : ''}
      ${show(v, 'model') || s.hinted ? modelHTML(it.model) : ''}
      ${s.recUrl ? `<audio controls src="${s.recUrl}" class="sp-audio"></audio>` : ''}
      ${micBtnHTML('talk')}`;
  }
  return '';
}

function explainHTML(it, s) {
  return `<div class="callout ml-explain"><div class="ci">✅</div><div class="grow small">
    <div class="row"><b class="grow">Câu mẫu</b><span class="ml-stars">${starStr(clueStars(s))}</span></div>
    ${modelHTML(it.model)}
    ${it.vi ? `<div class="muted">${esc(it.vi)}</div>` : ''}
    ${s.heardTalk ? `<div class="sp-heard">Bạn đã nói: “${esc(s.heardTalk)}”</div>` : ''}
    ${it.explain ? `<div style="margin-top:4px">${esc(it.explain)}</div>` : ''}</div></div>`;
}

function drawRound() {
  const v = view;
  if (!v || v.name !== 'round') return;
  if (v.result) return drawRoundResult();
  const { level, round, idx } = v;
  const it = round.items[idx]; const s = v.st[idx];
  const step = s.steps[s.si];
  const earned = v.st.reduce((a, x) => a + (x.done ? clueStars(x) : 0), 0);
  const first = idx === 0 && s.si === 0 && !s.done && !s.firstWrong && !s.evidenceWrong;
  const canHint = !s.done && !s.hinted && step && ['say', 'talk'].includes(step.kind) && !show(v, 'model');
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>Nấc ${level.level} · ${esc(round.title)}</b><div class="muted small">⭐ ${earned}/${round.items.length * 3}</div></div>
    <button class="btn sp-rate" aria-label="Tốc độ giọng mẫu">${v.rate < 0.85 ? '🐢 Chậm' : '🎧 Thường'}</button>
  </div>
  <div class="ml-dots">${round.items.map((_, i) => `<i class="${v.st[i].done ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
  ${first && level.tip ? `<div class="callout blue ml-tip"><div class="ci">📌</div><div class="grow small">${esc(level.tip)}</div></div>` : ''}
  ${round.scene ? `<div class="rp-roundnote small">🎬 ${esc(round.scene)}</div>` : ''}
  ${round.card ? cardHTML(round.card) : ''}
  <div class="ml-clue"><div class="row" style="gap:6px"><b class="grow">${v.stage.em} Câu ${idx + 1}/${round.items.length}</b>${it.say !== false ? `<button class="btn sp-play" data-say="${esc(it.q)}" aria-label="Nghe câu hỏi">🔊</button>` : ''}</div>
    <div class="ml-ctext sp-q">${it.say === false ? esc(it.q) : wordsHTML(it.q)}</div>${it.qvi ? `<div class="muted small">${esc(it.qvi)}</div>` : ''}</div>
  <div class="ml-prompt">${stepBodyHTML(v)}${s.feedback ? `<div class="ml-fb">${esc(s.feedback)}</div>` : ''}</div>
  ${s.done ? explainHTML(it, s) : ''}
  <div class="ml-foot">${s.done
    ? `<button class="btn primary ml-next">${idx + 1 < round.items.length ? 'Câu tiếp ›' : 'Xem kết quả 🏁'}</button>`
    : canHint ? '<button class="btn ml-hint">💡 Mở câu mẫu (mất ★3)</button>' : ''}</div>`;

  el.querySelector('.ml-exit').onclick = () => go({ name: 'stage', stage: v.stage });
  el.querySelector('.sp-rate').onclick = () => { v.rate = v.rate < 0.85 ? 0.9 : 0.75; toast(v.rate < 0.85 ? '🐢 Giọng mẫu đọc chậm' : '🎧 Tốc độ thường'); drawRound(); };
  attachTapLookup(el.querySelector('.ml-clue'), { lesson: `Nói từ gốc · ${v.stage.name}` });
  bindPlay();
  el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => choose(+b.dataset.o, b));
  el.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => build(+b.dataset.c, b));
  if (step?.kind === 'say') {
    bindMic((r) => onSaid(r), null, step.text);
    el.querySelector('.sp-rec-instead')?.addEventListener('click', () => { srBroken = true; toast('🎙️ Ghi âm câu nói, rồi nghe lại để so với giọng mẫu'); drawRound(); });
  }
  if (step?.kind === 'talk') bindMic(null, (r) => onTalked(r), null, step);
  el.querySelector('.ml-hint')?.addEventListener('click', () => { s.hinted = true; haptic(8); drawRound(); if (step.kind === 'say') speech.speak(step.text, v.rate); });
  el.querySelector('.ml-next')?.addEventListener('click', nextItem);
}

function advance(s) {
  s.feedback = ''; s.last = null; s.fails = 0;
  if (s.si + 1 < s.steps.length) s.si++;
  else s.done = true;
  haptic(12);
  drawRound();
}

function choose(i, btn) {
  const s = view.st[view.idx]; const step = s.steps[s.si];
  if (i === step.answer) return advance(s);
  s.firstWrong++;
  s.feedback = step.why?.[i] != null ? `“${step.options[i]}”: ${step.why[i]}` : `“${step.options[i]}” chưa ổn. Đọc lại câu hỏi: câu trả lời cần đúng thì và trả lời đúng điều được hỏi.`;
  haptic(30); btn?.classList.add('shake'); setTimeout(drawRound, 260);
}

function build(i, btn) {
  const s = view.st[view.idx]; const step = s.steps[s.si];
  const r = checkBuild(step.chunks, s.placed, step.chunks[i]);
  if (!r.ok) { s.firstWrong++; s.feedback = `Chưa đúng chỗ. Câu tiếng Anh thường theo thứ tự: ai/cái gì → làm gì → cái gì/ở đâu → khi nào.`; haptic(30); btn?.classList.add('shake'); setTimeout(drawRound, 260); return; }
  // cụm trùng chữ: đặt vào đúng vị trí, giữ chỉ số đã bấm để làm mờ nút đó
  s.placed.push({ i });
  s.feedback = '';
  haptic(8);
  if (s.placed.length === step.chunks.length) { speech.speak(step.chunks.join(' '), view.rate); return advance(s); }
  drawRound();
}

function onSaid(r) {
  const v = view; if (!v || v.name !== 'round') return;
  const s = v.st[v.idx]; const step = s.steps[s.si];
  if (r.mode === 'rec') {
    s.recUrl = r.url || '';
    const need = recordMinSec(step.text);
    if (r.sec >= need) { s.feedback = ''; toast('🎧 Nghe lại bản ghi và so với giọng mẫu'); return advance(s); }
    s.evidenceWrong++; s.feedback = `Bản ghi mới ${r.sec.toFixed(1)} giây, ngắn quá so với câu này (cần khoảng ${need} giây). Nói đủ cả câu nhé.`;
    return drawRound();
  }
  if (r.error === 'no-speech' || !r.alts.length) { s.feedback = 'Máy chưa nghe thấy gì. Bấm 🎙️ rồi nói to hơn một chút, gần micro hơn.'; return drawRound(); }
  const res = checkSay(step.text, r.alts);
  s.last = res;
  if (res.ok) { toast(`✅ Máy nghe ra ${Math.round(res.ratio * 100)}% từ`); s.heardTalk = ''; return advance(s); }
  s.evidenceWrong = Math.min(s.evidenceWrong + 1, 3); s.fails++;
  s.feedback = `Máy mới nghe ra ${Math.round(res.ratio * 100)}% từ (cần ${Math.round(res.need * 100)}%). Từ màu đỏ là từ máy chưa nghe rõ: nghe mẫu 🔊, nói chậm và rõ từng từ.`;
  drawRound();
}

function onTalked(r) {
  const v = view; if (!v || v.name !== 'round') return;
  const s = v.st[v.idx]; const step = s.steps[s.si];
  s.recUrl = r.url || '';
  const res = checkTalk(step, r.sec, r.heard);
  if (res.ok) { s.heardTalk = r.heard || ''; return advance(s); }
  s.evidenceWrong++;
  s.feedback = res.reason === 'short' ? `Bạn mới nói ${r.sec} giây, cần ít nhất ${step.min} giây. Thêm 1 câu lý do hoặc ví dụ rồi mới dừng.`
    : `Máy mới nghe được ${res.words} từ, cần khoảng ${step.words} từ. Nói thêm 1–2 câu (because…, for example…).`;
  drawRound();
}

function nextItem() {
  const v = view; haptic(8);
  if (v.idx + 1 < v.round.items.length) { v.idx++; killMic(); speech.stopSpeech(); closeLookup(); drawRound(); return; }
  finishRound();
}

async function finishRound() {
  const v = view;
  killMic();
  const stars = v.st.reduce((a, x) => a + clueStars(x), 0);
  const max = v.round.items.length * 3;
  const prog = await getProg();
  const firstTime = !prog.done?.[v.round.id];
  await setMeta('speakPath', { ...prog, ...applyProgress(prog, v.round.id, stars, max) });
  const reward = roundReward(stars, max, firstTime);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: `Nói từ gốc: ${v.round.title}`, ...reward })) || ''; } catch { msg = ''; }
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
    <div class="muted small" style="margin-top:6px">${pct >= 0.85 ? 'Rất tốt! Nói lại màn này vào ngày mai để các câu thành phản xạ.' : 'Làm lại để lấy đủ sao: nghe mẫu trước, nói chậm, rõ từng từ, đừng sợ sai.'}</div>
    <div class="ml-foot" style="justify-content:center">
      <button class="btn rp-again">↻ Làm lại</button>
      ${next ? '<button class="btn primary rp-go">Màn tiếp ›</button>' : data.exam ? '<button class="btn primary rp-exam">🎓 Thi chặng</button>' : ''}
      <button class="btn rp-back">Về chặng</button>
    </div>
  </div>`;
  el.querySelector('.rp-again').onclick = () => startRound(stage, data, level, round);
  el.querySelector('.rp-go')?.addEventListener('click', () => startRound(stage, data, nextLv, next));
  el.querySelector('.rp-exam')?.addEventListener('click', () => go(freshExam(stage, data.exam)).then(askAloud));
  el.querySelector('.rp-back').onclick = () => go({ name: 'stage', stage });
}

const cardHTML = (c) => `<div class="sp-card"><b>${esc(c.topic)}</b><div class="small" style="margin-top:4px">You should say:</div><ul class="small">${c.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>${c.end ? `<div class="small">${esc(c.end)}</div>` : ''}</div>`;

/* ---------------- 🎓 Thi chặng / thi thử: mỗi câu nói 1 lần, không câu mẫu ---------------- */
function examItemHTML(v) {
  const it = v.items[v.idx];
  const partTitle = it.title ? `<div class="rp-exam-title"><b>${esc(it.title)}</b></div>` : '';
  if (it.card) {
    return `${partTitle}${cardHTML(it.card)}
      ${v.phase === 'prep' ? `<div class="sp-mic"><b class="grow">⏱️ Chuẩn bị: <span class="sp-prep">${fmt(v.prepLeft)}</span></b><button class="btn sp-skip">Nói luôn ›</button></div>
        <textarea class="sp-notes" rows="3" placeholder="Ghi vài từ khoá (không bắt buộc)">${esc(v.notes || '')}</textarea>` : ''}
      ${v.phase === 'ask' ? `<button class="btn primary sp-prepgo" style="width:100%">▶ Bắt đầu 1 phút chuẩn bị</button>` : ''}
      ${v.phase === 'talk' ? `${v.notes ? `<div class="note small">📝 ${esc(v.notes)}</div>` : ''}${micBtnHTML('talk')}` : ''}`;
  }
  if (it.kind === 'say') {
    return `${partTitle}<div class="ml-clue"><div class="small muted">Nói câu tiếng Anh có nghĩa:</div><div class="ml-ctext">${esc(it.q)}</div></div>${micBtnHTML('say')}`;
  }
  return `${partTitle}<div class="ml-clue"><div class="row"><b class="grow">Giám khảo hỏi</b><button class="btn sp-play" data-say="${esc(it.q)}" aria-label="Nghe lại câu hỏi">🔊</button></div><div class="ml-ctext">${esc(it.q)}</div></div>
    <div class="muted small" style="margin:4px 0 8px">Nói ít nhất ${it.min} giây${it.words ? `, khoảng ${it.words} từ` : ''}.</div>${micBtnHTML('talk')}`;
}

function drawExam() {
  const v = view;
  if (!v || v.name !== 'exam') return;
  if (v.result) return drawExamResult();
  const it = v.items[v.idx];
  const last = v.results[v.idx];
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về chặng">‹</button>
    <div class="grow"><b>🎓 ${v.stage.mock ? esc(v.exam.title) : `Thi chặng ${v.stage.n} · ${esc(v.stage.name)}`}</b><div class="muted small">Câu ${v.idx + 1}/${v.items.length} · mỗi câu nói 1 lần</div></div>
  </div>
  <div class="ml-dots">${v.items.map((_, i) => `<i class="${v.results[i] ? 'done' : i === v.idx ? 'on' : ''}"></i>`).join('')}</div>
  ${v.idx === 0 && !last && v.exam.intro ? `<div class="callout blue"><div class="ci">📌</div><div class="grow small">${esc(v.exam.intro)}</div></div>` : ''}
  ${last ? `<div class="callout ${last.ok ? '' : 'red'}"><div class="ci">${last.ok ? '✅' : '⚠️'}</div><div class="grow small">${esc(last.note)}</div></div>
    <div class="ml-foot"><button class="btn primary sp-enext">${v.idx + 1 < v.items.length ? 'Câu tiếp ›' : 'Nộp bài 🏁'}</button></div>` : examItemHTML(v)}`;
  el.querySelector('.ml-exit').onclick = () => { if (v.results.length && !confirm('Thoát sẽ bỏ bài thi đang làm. Thoát?')) return; go({ name: 'stage', stage: v.stage }); };
  bindPlay();
  el.querySelector('.sp-enext')?.addEventListener('click', () => { if (v.idx + 1 < v.items.length) { v.idx++; v.phase = 'ask'; v.notes = ''; drawExam(); askAloud(); } else submitExam(); });
  if (last) return;
  if (it.card) {
    el.querySelector('.sp-prepgo')?.addEventListener('click', () => startPrep(it));
    el.querySelector('.sp-skip')?.addEventListener('click', () => { clearInterval(v.prepTimer); v.phase = 'talk'; drawExam(); });
    const ta = el.querySelector('.sp-notes'); if (ta) ta.oninput = () => { v.notes = ta.value; };
    if (v.phase === 'talk') bindMic(null, (r) => examTalked(r, it), null, it);
    return;
  }
  if (it.kind === 'say') bindMic((r) => examSaid(r, it), null, it.text);
  else bindMic(null, (r) => examTalked(r, it), null, it);
}
function askAloud() { const it = view?.items?.[view.idx]; if (it && !it.card && it.kind !== 'say') speech.speak(it.q, 0.9); }

function startPrep(it) {
  const v = view; v.phase = 'prep'; v.prepLeft = it.prep || 60; speech.beep(660, 120);
  v.prepTimer = setInterval(() => {
    if (view !== v) { clearInterval(v.prepTimer); return; }
    v.prepLeft--; const p = el.querySelector('.sp-prep'); if (p) p.textContent = fmt(v.prepLeft);
    if (v.prepLeft <= 0) { clearInterval(v.prepTimer); speech.beep(980, 240); toast('⏰ Hết giờ chuẩn bị: bấm 🎙️ và nói!', 3000); v.phase = 'talk'; drawExam(); }
  }, 1000);
  drawExam();
}

function examSaid(r, it) {
  const v = view;
  if (r.mode === 'rec') {
    const need = recordMinSec(it.text); const ok = r.sec >= need;
    v.results[v.idx] = { ok, note: `${ok ? 'Đã ghi âm đủ câu.' : 'Bản ghi ngắn quá.'} Câu mẫu: “${it.text}”`, url: r.url };
  } else if (r.error === 'no-speech' || !r.alts.length) { toast('Máy chưa nghe thấy gì, bấm 🎙️ nói lại (không tính lượt).', 2800); return drawExam(); }
  else {
    const res = checkSay(it.text, r.alts);
    v.results[v.idx] = { ok: res.ok, note: `Máy nghe ra ${Math.round(res.ratio * 100)}% từ: “${res.heard}”. Câu mẫu: “${it.text}”`, heard: res.heard };
  }
  drawExam();
}

function examTalked(r, it) {
  const v = view;
  const res = checkTalk(it, r.sec, r.heard);
  const words = res.words != null ? `, khoảng ${res.words} từ` : '';
  v.results[v.idx] = {
    ok: res.ok, heard: r.heard || '', url: r.url,
    note: res.ok ? `Đã nói ${fmt(r.sec)}${words}. Tốt!` : res.reason === 'short' ? `Mới nói ${fmt(r.sec)}, chưa đủ ${fmt(it.min)}. Phòng thi thật: nói tới khi giám khảo ngắt lời.` : `Máy chỉ nghe được ${res.words} từ (cần ${it.words}). Nói thêm ý, đừng dừng lâu.`,
  };
  drawExam();
}

async function submitExam() {
  const v = view;
  killMic();
  const score = examScore(v.results);
  const prog = await getProg();
  const firstPass = score.passed && !(v.stage.mock ? (prog.exams?.[v.key]?.best || 0) / score.total >= PASS_RATIO : prog.passed?.[v.stage.id]);
  const next = applyExam(prog, v.key, score);
  if (v.stage.mock && score.passed) next.passed = { ...(next.passed || {}), mock: next.passed?.mock || { score: score.correct, total: score.total, at: Date.now() } };
  if (v.stage.mock && v.key !== 'mock') delete next.passed[v.key];
  await setMeta('speakPath', next);
  const reward = examReward(score, firstPass);
  let msg = '';
  try { msg = (await ctx.onComplete?.({ title: `Nói từ gốc: ${v.stage.mock ? v.exam.title : `thi chặng ${v.stage.name}`}`, ...reward })) || ''; } catch { msg = ''; }
  v.result = { score, msg };
  drawExam();
}

function drawExamResult() {
  const v = view; const { score, msg } = v.result;
  el.innerHTML = `
  <div class="card ml-result sp-eresult">
    <div class="ml-big">${score.passed ? '🏆' : '💪'}</div>
    <h2 style="margin:4px 0">${score.passed ? 'Đạt rồi!' : 'Chưa đạt, thử lại nhé'}</h2>
    <div class="ml-stars big">${score.correct}/${score.total} câu</div>
    ${msg ? `<div class="rwline">${esc(msg)}</div>` : ''}
    <div class="muted small" style="margin-top:6px">${score.passed ? (v.stage.mock ? 'Bạn đã nói đủ 3 phần như phòng thi. Ghi âm lại và gửi Claude để được chấm theo 4 tiêu chí.' : 'Chặng này đã lên bậc. Sang chặng tiếp theo trên bản đồ.') : `Cần đạt ${Math.ceil(score.total * PASS_RATIO)} câu. Quay lại các màn nấc 2–3 để luyện nói không nhìn mẫu.`}</div>
  </div>
  <div class="rp-notes">${v.items.map((it, i) => { const r = v.results[i] || {}; return `<div class="rp-note ${r.ok ? 'ok' : 'bad'}"><span class="rp-qn">${i + 1}</span><div class="grow small">
    <b>${esc(it.card ? it.card.topic : it.q)}</b>
    ${r.heard ? `<div class="sp-heard">Bạn nói: “${esc(r.heard)}”</div>` : ''}${r.url ? `<audio controls src="${r.url}" class="sp-audio"></audio>` : ''}
    <div class="muted">${esc(r.note || 'Bỏ qua')}</div>
    ${it.model ? `<details><summary>Câu trả lời mẫu</summary>${modelHTML(it.model)}</details>` : ''}</div></div>`; }).join('')}</div>
  <div class="ml-foot" style="justify-content:center"><button class="btn rp-again">↻ Làm lại</button><button class="btn primary rp-back">Về chặng</button></div>`;
  bindPlay();
  el.querySelector('.rp-again').onclick = () => go(freshExam(v.stage, v.exam, v.key)).then(askAloud);
  el.querySelector('.rp-back').onclick = () => go({ name: 'stage', stage: v.stage });
}
