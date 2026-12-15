// 🧩 Matching từ gốc (Phase 28A · v2.2.0): game "Thám tử tìm manh mối" luyện dạng Reading Matching Information.
// Nấc 1 săn từ đồng nghĩa · Nấc 2 loại manh mối + câu bằng chứng · Nấc 3 chọn đoạn A/B + câu bằng chứng.
// EXP / vàng chỉ cộng qua ctx.onComplete khi người học làm xong cả màn. Tra từ không cộng gì.
import { esc, haptic, toast } from './utils.js';
import { getMeta, setMeta } from './db.js';
import {
  CLUE_TYPES, splitSentences, isEvidenceWord, isEvidenceSentence, typeOptions, seedOf,
  firstStep, clueStars, roundReward, applyProgress, recommendBefore,
} from './match-core.js';
import { wordsHTML, openLookup, closeLookup, attachTapLookup } from './tap-lookup.js';

let DATA = null;
async function loadData() {
  if (DATA) return DATA;
  const r = await fetch('./data/reading/matching-ladder.json');
  if (!r.ok) throw new Error('Không tải được dữ liệu Matching từ gốc.');
  DATA = await r.json();
  return DATA;
}

let active = null; // { level, round, idx, cs[], mode, el, ctx, result }
export function resetMatchLadder() { active = null; closeLookup(); }

export async function viewMatchLadder(el, ctx = {}) {
  let data;
  try { data = await loadData(); } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  if (active) { active.el = el; return drawRound(); }
  const prog = (await getMeta('matchLadder', { done: {} })) || { done: {} };
  drawHub(el, data, prog, ctx);
}

const starStr = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));

function drawHub(el, data, prog, ctx) {
  const done = prog.done || {};
  const rounds = data.levels.flatMap((l) => l.rounds);
  const nDone = rounds.filter((r) => done[r.id]).length;
  const stars = rounds.reduce((s, r) => s + (done[r.id]?.stars || 0), 0);
  const maxStars = rounds.reduce((s, r) => s + r.clues.length * 3, 0);
  el.innerHTML = `
  <div class="card">
    <div class="row">
      ${ctx.onBack ? '<button class="btn ml-back" aria-label="Quay lại">‹</button>' : ''}
      <div class="grow">
        <h2 style="margin:0">🧩 ${esc(data.title)}</h2>
        <div class="muted small" style="margin-top:2px">${esc(data.subtitle)}</div>
      </div>
      <span class="tag blue">${nDone}/${rounds.length} màn</span>
    </div>
    <div class="progress" style="margin:10px 0 4px"><i style="width:${rounds.length ? Math.round((nDone / rounds.length) * 100) : 0}%"></i></div>
    <div class="muted small">⭐ ${stars}/${maxStars} sao · Mỗi manh mối tối đa 3★: chọn đúng bước đầu · đúng bằng chứng · không dùng gợi ý. Bật <b>🔍 Tra từ</b> trong màn để chạm vào từ và xem nghĩa.</div>
  </div>
  ${data.levels.map((lv) => {
    const rec = recommendBefore(data.levels, done, lv.level);
    const lvDone = lv.rounds.filter((r) => done[r.id]).length;
    return `<section class="ml-level${lv.soon ? ' soon' : ''}">
      <div class="ml-lhead">
        <div class="ml-lem">${lv.em}</div>
        <div class="grow">
          <div class="row" style="gap:6px;flex-wrap:wrap"><b>Nấc ${lv.level} · ${esc(lv.name)}</b>
            ${lv.soon ? '<span class="tag">Sắp có</span>' : `<span class="tag ${lvDone === lv.rounds.length ? 'green' : ''}">${lvDone}/${lv.rounds.length}</span>`}
            ${rec && !lv.soon ? `<span class="tag yellow">Nên làm trước: Nấc ${rec.level}</span>` : ''}
          </div>
          <div class="muted small">${esc(lv.goal)}</div>
        </div>
      </div>
      ${lv.rounds.length ? `<div class="ml-rounds">${lv.rounds.map((r, i) => {
        const d = done[r.id];
        return `<button class="ml-rbtn${d ? ' done' : ''}" data-lv="${lv.level}" data-r="${esc(r.id)}"><span class="ml-rn">${i + 1}</span><span class="grow ml-rt">${esc(r.title)}</span><span class="ml-rs">${d ? starStr(Math.round((d.stars / d.max) * 3)) : '›'}</span></button>`;
      }).join('')}</div>` : ''}
    </section>`;
  }).join('')}`;
  el.querySelector('.ml-back')?.addEventListener('click', () => ctx.onBack?.());
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    haptic(8);
    const lv = data.levels.find((l) => l.level === +b.dataset.lv);
    startRound(el, ctx, lv, lv.rounds.find((r) => r.id === b.dataset.r));
  });
}

function startRound(el, ctx, level, round) {
  active = {
    el, ctx, level, round, idx: 0, mode: 'pick', result: null, msg: '',
    cs: round.clues.map(() => ({ step: firstStep(level.level, round), firstWrong: 0, evidenceWrong: 0, hinted: false, para: null, feedback: '' })),
  };
  if (active.cs[0].step === 'auto') active.cs.forEach((c) => { c.step = 'evidence'; });
  drawRound();
}

/** Bọc cụm `phrase` trong câu `text` bằng <mark> (không phân biệt hoa thường). */
function markPhrase(text, phrase) {
  const i = String(text).toLowerCase().indexOf(String(phrase || '').toLowerCase());
  if (!phrase || i < 0) return esc(text);
  return esc(text.slice(0, i)) + `<mark>${esc(text.slice(i, i + phrase.length))}</mark>` + esc(text.slice(i + phrase.length));
}

function passageHTML(a) {
  const { level, round, idx, cs } = a;
  const clue = round.clues[idx];
  const st = cs[idx];
  if (level.level === 1) {
    return `<div class="ml-para single"><p class="ml-sent">${wordsHTML(clue.evidence)}</p></div>`;
  }
  const solvedEv = new Map();
  round.clues.forEach((c, i) => { if (cs[i].step === 'done') solvedEv.set(c.evidence, i + 1); });
  const showLetters = round.paragraphs.length > 1;
  return round.paragraphs.map((p) => {
    const chosen = st.para === p.letter || (!showLetters);
    const dim = showLetters && st.step === 'evidence' && st.para && st.para !== p.letter;
    const hintOn = st.hinted && showLetters && st.step === 'para' && p.letter === clue.answer;
    return `<div class="ml-para${chosen && showLetters && st.step === 'evidence' ? ' on' : ''}${dim ? ' dim' : ''}${hintOn ? ' hint' : ''}" data-para="${p.letter}">
      ${showLetters ? `<span class="ml-letter">${p.letter}</span>` : ''}
      <p>${splitSentences(p.text).map((s) => {
        const n = solvedEv.get(s);
        return `<span class="ts${n ? ' solved' : ''}" data-s="${esc(s)}" data-p="${p.letter}">${n ? `<sup class="ml-n">${n}</sup>` : ''}${wordsHTML(s)}</span>`;
      }).join(' ')}</p>
    </div>`;
  }).join('');
}

function promptHTML(a) {
  const { level, round, idx, cs } = a;
  const clue = round.clues[idx];
  const st = cs[idx];
  if (st.step === 'type') {
    const opts = typeOptions(clue, seedOf(`${round.id}#${idx}`));
    return `<div class="ml-ask">Manh mối này hỏi về <b>loại thông tin</b> nào?</div>
      <div class="ml-opts">${opts.map((k) => `<button class="btn ml-type" data-type="${k}">${CLUE_TYPES[k].em} ${CLUE_TYPES[k].vi}</button>`).join('')}</div>`;
  }
  if (st.step === 'para') {
    return `<div class="ml-ask">Thông tin này nằm ở <b>đoạn nào</b>?</div>
      <div class="ml-opts">${round.paragraphs.map((p) => `<button class="btn ml-pbtn" data-letter="${p.letter}">Đoạn ${p.letter}</button>`).join('')}</div>`;
  }
  if (st.step === 'evidence') {
    return level.level === 1
      ? `<div class="ml-ask">Chạm vào từ trong câu có nghĩa giống <mark>${esc(clue.keyPair[0])}</mark></div>`
      : `<div class="ml-ask">Chạm vào <b>câu</b> chứa thông tin${st.para ? ` trong đoạn ${st.para}` : ''}.</div>`;
  }
  return '';
}

function clueTextHTML(a) {
  const { level, round, idx, cs } = a;
  const clue = round.clues[idx];
  const st = cs[idx];
  const showKey = level.level === 1 || st.hinted || st.step === 'done';
  const text = showKey ? markPhrase(clue.text, clue.keyPair[0]) : esc(clue.text);
  const typeTag = level.level >= 3 || st.step === 'done' || (level.level === 2 && st.step !== 'type')
    ? `<span class="tag">${CLUE_TYPES[clue.type].em} ${CLUE_TYPES[clue.type].vi}</span>` : '';
  return `<div class="ml-clue"><div class="row" style="gap:6px"><b class="grow">🕵️ Manh mối ${idx + 1}/${round.clues.length}</b>${typeTag}</div><div class="ml-ctext">${text}</div></div>`;
}

function explainHTML(a) {
  const { round, idx, cs } = a;
  const clue = round.clues[idx];
  const st = cs[idx];
  const s = clueStars(st);
  return `<div class="callout ml-explain">
    <div class="ci">✅</div>
    <div class="grow small">
      <div class="row"><b class="grow">${round.paragraphs.length > 1 ? `Đoạn ${clue.answer} · ` : ''}Bằng chứng</b><span class="ml-stars">${starStr(s)}</span></div>
      <div class="ml-ev">“${markPhrase(clue.evidence, clue.keyPair[1])}”</div>
      <div class="ml-pair"><span>${esc(clue.keyPair[0])}</span> ↔ <mark>${esc(clue.keyPair[1])}</mark></div>
      <div>${esc(clue.explain)}</div>
    </div>
  </div>`;
}

function hintText(a) {
  const { level, round, idx, cs } = a;
  const clue = round.clues[idx];
  const st = cs[idx];
  if (st.step === 'type') return `Để ý chữ được tô trong manh mối. Gợi ý tiếng Anh: “${CLUE_TYPES[clue.type].en}”.`;
  if (st.step === 'para') return 'Đoạn chứa thông tin đang được viền vàng.';
  if (level.level === 1) return `Từ cần tìm bắt đầu bằng chữ “${clue.keyPair[1][0]}” và có ${clue.keyPair[1].split(/\s+/).length} chữ.`;
  return `Tìm câu có cụm mang nghĩa giống “${clue.keyPair[0]}”, bắt đầu bằng chữ “${clue.keyPair[1][0]}”.`;
}

function drawRound() {
  const a = active;
  if (!a) return;
  const { el, level, round, idx, cs } = a;
  if (a.result) return drawResult();
  const st = cs[idx];
  const earned = cs.reduce((s, c) => s + (c.step === 'done' ? clueStars(c) : 0), 0);
  const firstTip = idx === 0 && st.step !== 'done' && !st.firstWrong && !st.evidenceWrong;
  el.innerHTML = `
  <div class="ml-top">
    <button class="btn ml-exit" aria-label="Về bản đồ">‹</button>
    <div class="grow"><b>Nấc ${level.level} · ${esc(round.title)}</b><div class="muted small">⭐ ${earned}/${round.clues.length * 3}</div></div>
    <div class="ml-mode" role="group" aria-label="Chế độ chạm">
      <button class="${a.mode === 'pick' ? 'on' : ''}" data-mode="pick">🕵️ Chọn</button>
      <button class="${a.mode === 'look' ? 'on' : ''}" data-mode="look">🔍 Tra từ</button>
    </div>
  </div>
  <div class="ml-dots">${round.clues.map((_, i) => `<i class="${cs[i].step === 'done' ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
  ${firstTip && level.tip ? `<div class="callout blue ml-tip"><div class="ci">📌</div><div class="grow small">${esc(level.tip)}</div></div>` : ''}
  ${clueTextHTML(a)}
  <div class="ml-prompt">${promptHTML(a)}${st.feedback ? `<div class="ml-fb">${esc(st.feedback)}</div>` : ''}</div>
  <div class="ml-passage${a.mode === 'look' ? ' look' : ''}">${passageHTML(a)}</div>
  ${st.step === 'done' ? explainHTML(a) : ''}
  <div class="ml-foot">
    ${st.step === 'done'
      ? `<button class="btn primary ml-next">${idx + 1 < round.clues.length ? 'Manh mối tiếp ›' : 'Xem kết quả 🏁'}</button>`
      : `<button class="btn ml-hint" ${st.hinted ? 'disabled' : ''}>💡 ${st.hinted ? esc(hintText(a)) : 'Gợi ý (mất ★ thứ 3)'}</button>`}
  </div>`;

  el.querySelector('.ml-exit').onclick = () => { haptic(6); resetMatchLadder(); viewMatchLadder(el, a.ctx); };
  el.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
    a.mode = b.dataset.mode; haptic(6); closeLookup();
    if (a.mode === 'look') toast('🔍 Chạm vào từ bất kỳ để xem nghĩa');
    drawRound();
  });
  // Từ trong manh mối, phần hỏi và lời giải: luôn chạm để tra (không ảnh hưởng chấm điểm).
  attachTapLookup(el.querySelector('.ml-clue'), { lesson: `Matching · Nấc ${level.level}` });
  const ex = el.querySelector('.ml-explain');
  if (ex) attachTapLookup(ex, { lesson: `Matching · Nấc ${level.level}` });
  el.querySelectorAll('.ml-clue .ml-ctext, .ml-explain .ml-ev').forEach((n) => { n.innerHTML = wordsInHTML(n.innerHTML); });

  el.querySelectorAll('[data-type]').forEach((b) => b.onclick = () => answerType(b.dataset.type, b));
  el.querySelectorAll('[data-letter]').forEach((b) => b.onclick = () => answerPara(b.dataset.letter, b));
  el.querySelector('.ml-passage').addEventListener('click', onPassageTap);
  el.querySelector('.ml-hint')?.addEventListener('click', () => { st.hinted = true; haptic(8); drawRound(); });
  el.querySelector('.ml-next')?.addEventListener('click', nextClue);
  if (st.step === 'done') el.querySelector('.ml-explain')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/** Bọc từ trong HTML đã có <mark> (chỉ đổi phần chữ ngoài thẻ). */
function wordsInHTML(html) {
  return html.split(/(<[^>]+>)/).map((part) => (part.startsWith('<') ? part : wordsHTML(decode(part)))).join('');
}
function decode(s) { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; }

function wrong(st, msg, btn) {
  st.feedback = msg;
  haptic(30);
  btn?.classList.add('shake');
  setTimeout(drawRound, 260);
}

function answerType(type, btn) {
  const a = active; const st = a.cs[a.idx]; const clue = a.round.clues[a.idx];
  if (type !== clue.type) { st.firstWrong++; return wrong(st, `Chưa đúng. Manh mối này không hỏi về “${CLUE_TYPES[type].vi}”. Đọc lại chữ đầu manh mối nhé.`, btn); }
  haptic(10); st.feedback = ''; st.step = 'evidence'; drawRound();
}

function answerPara(letter, btn) {
  const a = active; const st = a.cs[a.idx]; const clue = a.round.clues[a.idx];
  if (letter !== clue.answer) { st.firstWrong++; return wrong(st, `Đoạn ${letter} chưa đúng. Tìm đoạn có chữ mang nghĩa giống từ khóa của manh mối.`, btn); }
  haptic(10); st.feedback = ''; st.para = letter; st.step = 'evidence'; drawRound();
}

function onPassageTap(ev) {
  const a = active; if (!a) return;
  const st = a.cs[a.idx]; const clue = a.round.clues[a.idx];
  const w = ev.target.closest('.tw');
  if (a.mode === 'look') { if (w) { haptic(6); openLookup(w, w.dataset.w, { lesson: `Matching · Nấc ${a.level.level}` }); } return; }
  if (st.step !== 'evidence') {
    if (st.step === 'type' || st.step === 'para') toast(st.step === 'type' ? 'Chọn loại manh mối trước nhé' : 'Chọn đoạn A/B trước nhé');
    return;
  }
  if (a.level.level === 1) {
    if (!w) return;
    if (!isEvidenceWord(clue, w.dataset.w)) { st.evidenceWrong++; w.classList.add('bad'); return wrong(st, `“${w.dataset.w}” chưa đúng. Tìm từ mang nghĩa giống “${clue.keyPair[0]}”.`); }
    return solveClue();
  }
  const s = ev.target.closest('.ts'); if (!s) return;
  if (st.para && s.dataset.p !== st.para) { toast(`Bạn đã chọn đoạn ${st.para}, hãy tìm câu trong đoạn đó`); return; }
  if (!isEvidenceSentence(clue, s.dataset.s)) { st.evidenceWrong++; s.classList.add('bad'); return wrong(st, 'Câu này chưa chứa đúng thông tin. Tìm câu có chữ mang nghĩa giống từ khóa của manh mối.'); }
  solveClue();
}

function solveClue() {
  const a = active; const st = a.cs[a.idx];
  st.step = 'done'; st.feedback = ''; haptic(14);
  drawRound();
}

function nextClue() {
  const a = active; haptic(8);
  if (a.idx + 1 < a.round.clues.length) { a.idx++; closeLookup(); drawRound(); return; }
  finishRound();
}

async function finishRound() {
  const a = active;
  const stars = a.cs.reduce((s, c) => s + clueStars(c), 0);
  const max = a.round.clues.length * 3;
  const prog = (await getMeta('matchLadder', { done: {} })) || { done: {} };
  const firstTime = !prog.done?.[a.round.id];
  await setMeta('matchLadder', applyProgress(prog, a.round.id, stars, max));
  const reward = roundReward(stars, max, firstTime);
  let msg = '';
  try { msg = (await a.ctx.onComplete?.({ round: a.round, level: a.level.level, stars, max, firstTime, ...reward })) || ''; } catch { msg = ''; }
  a.result = { stars, max, msg, firstTime };
  drawRound();
}

function drawResult() {
  const a = active; const { el, level, round, result } = a;
  const data = DATA;
  const lv = data.levels.find((l) => l.level === level.level);
  const i = lv.rounds.findIndex((r) => r.id === round.id);
  const next = lv.rounds[i + 1] || data.levels.find((l) => l.level === level.level + 1 && l.rounds.length)?.rounds[0];
  const nextLv = lv.rounds[i + 1] ? lv : data.levels.find((l) => l.rounds.includes(next));
  const pct = result.stars / result.max;
  el.innerHTML = `
  <div class="card ml-result">
    <div class="ml-big">${pct >= 0.85 ? '🏆' : pct >= 0.6 ? '🎉' : '💪'}</div>
    <h2 style="margin:4px 0">Xong màn “${esc(round.title)}”</h2>
    <div class="ml-stars big">⭐ ${result.stars}/${result.max}</div>
    ${result.msg ? `<div class="rwline">${esc(result.msg)}</div>` : ''}
    <div class="muted small" style="margin-top:6px">${pct >= 0.85 ? 'Thám tử xuất sắc! Bạn đã nhận ra cách đề nói lại ý bằng từ khác.' : 'Làm lại để lấy đủ sao: lần này thử tìm cặp từ đồng nghĩa trước khi chạm.'}</div>
    <div class="ml-foot" style="justify-content:center">
      <button class="btn ml-again">↻ Làm lại</button>
      ${next ? '<button class="btn primary ml-go">Màn tiếp ›</button>' : ''}
      <button class="btn ml-map">🗺️ Bản đồ</button>
    </div>
  </div>`;
  el.querySelector('.ml-again').onclick = () => startRound(el, a.ctx, level, round);
  el.querySelector('.ml-go')?.addEventListener('click', () => startRound(el, a.ctx, nextLv, next));
  el.querySelector('.ml-map').onclick = () => { resetMatchLadder(); viewMatchLadder(el, a.ctx); };
}
