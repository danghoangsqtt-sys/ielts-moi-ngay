// Lộ trình từ vựng có dẫn dắt cho Ôn Tập Trung Band 4–5 (v1.97.0).
// Mỗi Unit chia thành các "chặng" ~7 từ. Một chặng đi 4 bước ngắn:
//   👀 Làm quen (thẻ giới thiệu) → 🎯 Nhận diện (từ → nghĩa) → 💬 Nhớ lại (nghĩa → từ) → ✍️ Dùng trong câu (điền chỗ trống / nghe).
// Trả lời sai thì câu đó quay lại cuối hàng; điểm thưởng chỉ tính theo lần đúng ngay từ đầu, và chỉ trao khi học xong cả chặng.
import { esc, shuffle, haptic } from './utils.js';
import { speak, stopSpeech } from './speech.js';

export const STEP_SIZE = 7;
const STAGES = {
  rec: { icon: '🎯', label: 'Nhận diện', hint: 'Nghĩa của từ này là gì?' },
  rcl: { icon: '💬', label: 'Nhớ lại', hint: 'Từ tiếng Anh nào mang nghĩa này?' },
  ctx: { icon: '✍️', label: 'Dùng trong câu', hint: 'Chọn từ điền vào chỗ trống' },
  lis: { icon: '👂', label: 'Nghe & chọn', hint: 'Bạn vừa nghe từ nào?' },
};

export const stepCount = (n) => Math.max(1, Math.ceil((n || 0) / STEP_SIZE));

// Chia đều: 32 từ → 7·7·6·6·6 (không để chặng cuối chỉ 1–2 từ)
export function chunkSteps(cards) {
  const n = stepCount(cards.length);
  const out = [];
  let start = 0;
  for (let i = 0; i < n; i++) {
    const size = Math.floor(cards.length / n) + (i < cards.length % n ? 1 : 0);
    out.push(cards.slice(start, start + size));
    start += size;
  }
  return out;
}

export function nextStepIdx(doneMap, n) {
  for (let i = 0; i < n; i++) if (!doneMap?.[i]?.done) return i;
  return -1;
}

export const starsStr = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));

export function headword(c) {
  return String(c.word || '').split('→')[0].replace(/\s*\+.*$/, '').replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Tìm từ (hoặc dạng chia của nó) trong câu ví dụ để khoét chỗ trống. Không tìm được → null (dùng câu nghe thay thế).
function blankSentence(c) {
  const ex = (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
  if (!ex?.en) return null;
  const cands = String(c.word || '').split(/→|\/|\bvs\.?/).map((s) => s.replace(/\s*\+.*$/, '').replace(/\(.*?\)/g, ' ').replace(/\b(something|someone|sth|sb)\b/gi, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const cand of cands) {
    const parts = cand.split(' ');
    const pats = [parts.map(reEsc).join('\\s+')];
    // dạng chia: đuôi của từ đầu (hoặc từ duy nhất) có thể đổi — research(es), grew up, consisted of…
    const stem = parts[0].length > 4 ? parts[0].slice(0, parts[0].length - 2) : parts[0];
    pats.push([`${reEsc(stem)}[a-z]*`, ...parts.slice(1).map(reEsc)].join('\\s+'));
    for (const p of pats) {
      const m = ex.en.match(new RegExp(`\\b${p}\\b`, 'i'));
      if (m) return { text: ex.en.slice(0, m.index) + ' _____ ' + ex.en.slice(m.index + m[0].length), vi: ex.vi || '', answer: m[0] };
    }
  }
  return null;
}

function pickOpts(c, words, pool, key) {
  const val = (x) => (key === 'meaning' ? x.meaning : x.word);
  const seen = new Set([val(c)]);
  const out = [];
  for (const x of [...shuffle(words), ...shuffle(pool)]) {
    if (out.length >= 3) break;
    const v = val(x);
    if (!v || seen.has(v)) continue;
    // tránh 2 đáp án "cùng đúng": access / have access to, rise vs. raise…
    if (key !== 'meaning') { const a = headword(c).toLowerCase(); const b = headword(x).toLowerCase(); if (a.includes(b) || b.includes(a)) continue; }
    seen.add(v);
    out.push(v);
  }
  return shuffle([val(c), ...out]);
}

function buildItems(words, pool) {
  const mk = (type) => shuffle(words).map((c) => {
    if (type !== 'ctx') return { type, c };
    const b = blankSentence(c);
    return b ? { type: 'ctx', c, blank: b } : { type: 'lis', c };
  });
  return [...mk('rec'), ...mk('rcl'), ...mk('ctx')].map((it) => ({
    ...it,
    opts: pickOpts(it.c, words, pool, it.type === 'rec' ? 'meaning' : 'word'),
    ans: it.type === 'rec' ? it.c.meaning : it.c.word,
  }));
}

export function newStepSession({ unit, cards, stepIdx, ctx }) {
  const steps = chunkSteps(cards);
  const words = steps[stepIdx] || [];
  return {
    unit, steps, stepIdx, words, pool: cards, ctx,
    phase: 'learn', li: 0,
    queue: buildItems(words, cards), qi: 0,
    first: {}, // word → { rec, rcl, ctx } (true = đúng ngay lần đầu)
    combo: 0, bestCombo: 0, firstOk: 0, firstTotal: 0,
    result: null,
  };
}

/* ---------------- Render ---------------- */
// hooks: { onExit(), onFinish(S) → Promise<{ rewardMsg, mastery }>, onNextStep(k), onUnitQuiz() }
export function renderStep(el, S, hooks) {
  if (S.phase === 'learn') return renderLearn(el, S, hooks);
  if (S.phase === 'quiz') return renderQuiz(el, S, hooks);
  return renderDone(el, S, hooks);
}

function topBar(S, right = '') {
  return `
  <div class="row" style="margin-bottom:8px;gap:6px">
    <button class="btn" id="vpExit" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Lộ trình</button>
    <span class="grow"></span>
    ${right}
    <span class="tag blue">Unit ${S.unit.num} · Chặng ${S.stepIdx + 1}/${S.steps.length}</span>
  </div>`;
}

function stageTrack(active) {
  const list = [['learn', '👀', 'Làm quen'], ['rec', '🎯', 'Nhận diện'], ['rcl', '💬', 'Nhớ lại'], ['ctx', '✍️', 'Dùng']];
  const order = list.map((x) => x[0]);
  const ai = order.indexOf(active === 'lis' ? 'ctx' : active);
  return `<div class="vp-track">${list.map(([k, ic, lb], i) => `<span class="vp-stage ${i < ai ? 'ok' : i === ai ? 'on' : ''}">${i < ai ? '✓' : ic} ${lb}</span>`).join('<i></i>')}</div>`;
}

function renderLearn(el, S, hooks) {
  const c = S.words[S.li];
  const total = S.words.length;
  const hw = headword(c);
  const ex = (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
  const collocs = (c.collocs || []).slice(0, 3);
  const tip = c.pitfall || c.note || '';
  el.innerHTML = `
  ${topBar(S)}
  ${stageTrack('learn')}
  <div class="vp-dots">${S.words.map((_, i) => `<i class="${i < S.li ? 'ok' : i === S.li ? 'on' : ''}"></i>`).join('')}</div>
  <div class="card vp-learn">
    <div class="row" style="gap:6px;margin-bottom:6px">
      <span class="tag">Từ ${S.li + 1}/${total}</span>
      ${c.posVi || c.pos ? `<span class="tag purple">${esc(c.posVi || c.pos)}</span>` : ''}
      ${c.level ? `<span class="tag">${esc(c.level)}</span>` : ''}
    </div>
    <div class="center">
      ${c.img ? `<div class="vp-emoji" aria-hidden="true">${esc(c.img)}</div>` : ''}
      <div class="vp-word">${esc(c.word)}</div>
      ${c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
      <button class="btn" id="vpSay" style="min-height:34px;padding:4px 14px;margin-top:6px">🔊 Nghe phát âm</button>
      <div class="vp-mean">${esc(c.meaning)}</div>
    </div>
    ${ex ? `<div class="vp-ex"><div>${esc(ex.en)}</div>${ex.vi ? `<div class="muted small">${esc(ex.vi)}</div>` : ''}</div>` : ''}
    ${collocs.length ? `<div class="vp-chips">${collocs.map((k) => `<span class="b45-pill">${esc(k.phrase || k)}${k.vi ? ` · ${esc(k.vi)}` : ''}</span>`).join('')}</div>` : ''}
    ${tip ? `<div class="callout yellow" style="margin-top:10px"><div class="ci">⚠️</div><div class="grow small">${esc(tip)}</div></div>` : ''}
  </div>
  <div class="row" style="margin-top:10px;gap:8px">
    ${S.li > 0 ? '<button class="btn" id="vpPrev">← Trước</button>' : ''}
    <button class="btn primary grow" id="vpNext">${S.li + 1 >= total ? `Đã xem ${total} từ · Bắt đầu luyện ▶` : 'Từ tiếp theo →'}</button>
  </div>
  <div class="muted small center" style="margin-top:8px">Đọc to từ và câu ví dụ một lần. Chưa cần học thuộc: phần luyện ngay sau đây sẽ giúp bạn nhớ.</div>`;

  el.querySelector('#vpExit').onclick = () => { stopSpeech(); hooks.onExit(); };
  el.querySelector('#vpSay').onclick = () => speak(hw);
  el.querySelector('#vpPrev')?.addEventListener('click', () => { S.li -= 1; renderStep(el, S, hooks); });
  el.querySelector('#vpNext').onclick = () => {
    if (S.li + 1 >= total) { S.phase = 'quiz'; S.qi = 0; }
    else S.li += 1;
    renderStep(el, S, hooks);
    window.scrollTo?.(0, 0);
  };
  speak(hw);
}

function renderQuiz(el, S, hooks) {
  if (S.qi >= S.queue.length) { S.phase = 'done'; return renderStep(el, S, hooks); }
  const it = S.queue[S.qi];
  const st = STAGES[it.type];
  const c = it.c;
  const hw = headword(c);
  const pct = Math.round((S.qi / S.queue.length) * 100);
  let prompt = '';
  if (it.type === 'rec') {
    prompt = `<div class="center"><div class="vp-word">${esc(c.word)}</div>${c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}<button class="btn" id="vpSay" style="min-height:32px;padding:3px 12px;margin-top:4px">🔊</button></div>`;
  } else if (it.type === 'rcl') {
    prompt = `<div class="center">${c.img ? `<div class="vp-emoji sm" aria-hidden="true">${esc(c.img)}</div>` : ''}<div class="vp-mean" style="margin-top:2px">${esc(c.meaning)}</div>${c.posVi ? `<div class="muted small">${esc(c.posVi)}</div>` : ''}</div>`;
  } else if (it.type === 'ctx') {
    prompt = `<div class="vp-ex" style="margin-top:0"><div style="font-size:1rem">${esc(it.blank.text).replace('_____', '<b class="vp-blank">_____</b>')}</div>${it.blank.vi ? `<div class="muted small">${esc(it.blank.vi)}</div>` : ''}</div>`;
  } else {
    prompt = `<div class="center"><button class="btn primary" id="vpSay" style="min-height:52px;padding:8px 26px;font-size:1.1rem">🔊 Nghe lại</button></div>`;
  }
  el.innerHTML = `
  ${topBar(S, S.combo >= 2 ? `<span class="tag yellow">🔥 ${S.combo}</span>` : '')}
  ${stageTrack(it.type)}
  <div class="progress"><i style="width:${pct}%"></i></div>
  <div class="card" style="margin-top:10px">
    <div class="muted small" style="margin-bottom:8px">${st.icon} <b>${st.label}</b> · ${st.hint}${it.retry ? ' <span class="tag red" style="margin-left:4px">Ôn lại</span>' : ''}</div>
    ${prompt}
    <div class="opts" style="margin-top:12px">${it.opts.map((o, i) => `<button class="btn opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
    <div id="vpFeed"></div>
  </div>`;

  el.querySelector('#vpExit').onclick = () => { stopSpeech(); hooks.onExit(); };
  el.querySelector('#vpSay')?.addEventListener('click', () => speak(hw));
  if (it.type === 'rec' || it.type === 'lis') speak(hw);

  const btns = [...el.querySelectorAll('.opt')];
  let answered = false;
  const go = () => { S.qi += 1; renderStep(el, S, hooks); };
  btns.forEach((b) => {
    b.onclick = () => {
      if (answered) return;
      answered = true;
      const ok = it.opts[+b.dataset.i] === it.ans;
      btns.forEach((x) => { x.disabled = true; if (it.opts[+x.dataset.i] === it.ans) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const fk = it.type === 'lis' ? 'ctx' : it.type;
      if (!it.retry) {
        S.firstTotal += 1;
        if (ok) S.firstOk += 1;
        S.first[c.word] = { ...(S.first[c.word] || {}), [fk]: ok };
      }
      const feed = el.querySelector('#vpFeed');
      if (ok) {
        S.combo += 1;
        S.bestCombo = Math.max(S.bestCombo, S.combo);
        haptic?.(10);
        if (it.type !== 'rec' && it.type !== 'lis') speak(hw);
        feed.innerHTML = `<div class="vp-ok">✅ Chính xác!${S.combo >= 3 ? ` 🔥 ${S.combo} câu liên tiếp` : ''}</div>`;
        setTimeout(go, 750);
      } else {
        S.combo = 0;
        haptic?.(30);
        S.queue.push({ ...it, retry: true, opts: shuffle(it.opts) }); // câu sai quay lại cuối chặng
        const ex = (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
        feed.innerHTML = `
        <div class="explain" style="border-left-color:var(--red);background:var(--red-bg)">
          <b>${esc(c.word)}</b> ${c.ipa ? `<span class="muted small">${esc(c.ipa)}</span>` : ''} = <b>${esc(c.meaning)}</b>
          ${ex ? `<div class="small" style="margin-top:4px">${esc(ex.en)}</div>` : ''}
          <div class="muted small" style="margin-top:4px">Câu này sẽ quay lại ở cuối chặng để bạn làm lại.</div>
        </div>
        <button class="btn primary block" id="vpGo" style="margin-top:10px">Tiếp tục →</button>`;
        feed.querySelector('#vpGo').onclick = go;
        feed.querySelector('#vpGo').focus?.();
      }
    };
  });
}

async function renderDone(el, S, hooks) {
  stopSpeech();
  if (!S.result) {
    el.innerHTML = '<div class="card center muted" style="padding:28px">Đang lưu kết quả…</div>';
    S.result = await hooks.onFinish(S);
  }
  const { rewardMsg = '', mastery = {} } = S.result || {};
  const ratio = S.firstTotal ? S.firstOk / S.firstTotal : 0;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
  const strong = S.words.filter((c) => (mastery[c.word] || 0) >= 2).length;
  const isLast = S.stepIdx + 1 >= S.steps.length;
  el.innerHTML = `
  ${topBar(S)}
  <div class="card center vp-done">
    <div class="vp-stars">${starsStr(stars)}</div>
    <h2 style="margin:6px 0 2px">Xong Chặng ${S.stepIdx + 1}!</h2>
    <div class="muted">Bạn đã nắm <b>${strong}/${S.words.length}</b> từ mới · đúng ngay lần đầu <b>${S.firstOk}/${S.firstTotal}</b>${S.bestCombo >= 3 ? ` · 🔥 chuỗi dài nhất ${S.bestCombo}` : ''}</div>
    ${rewardMsg ? `<div class="rwline">${esc(rewardMsg)}</div>` : ''}
    <div class="vp-wres">
      ${S.words.map((c) => {
        const m = mastery[c.word] || 0;
        return `<div class="vp-wrow"><span class="grow" style="text-align:left"><b>${esc(c.word)}</b> <span class="muted small">${esc(c.meaning)}</span></span><span class="vp-m m${m}" title="Mức nắm từ ${m}/3">${'●'.repeat(m)}${'○'.repeat(3 - m)}</span></div>`;
      }).join('')}
    </div>
    <div class="muted small" style="margin-top:6px">● = một dạng bài làm đúng ngay lần đầu (nhận diện · nhớ lại · dùng trong câu). Từ có từ ●● trở lên được tính là đã thuộc.</div>
    <div class="row" style="margin-top:14px;justify-content:center;flex-wrap:wrap;gap:8px">
      ${isLast
        ? '<button class="btn primary" id="vpUnitQuiz">🏁 Làm Bài tập tổng hợp Unit</button>'
        : `<button class="btn primary" id="vpNextStep">▶ Học tiếp Chặng ${S.stepIdx + 2}</button>`}
      <button class="btn" id="vpBack">Về lộ trình</button>
      <button class="btn" id="vpRetry">Làm lại chặng này</button>
    </div>
  </div>`;
  el.querySelector('#vpExit').onclick = hooks.onExit;
  el.querySelector('#vpBack').onclick = hooks.onExit;
  el.querySelector('#vpNextStep')?.addEventListener('click', () => hooks.onNextStep(S.stepIdx + 1));
  el.querySelector('#vpUnitQuiz')?.addEventListener('click', hooks.onUnitQuiz);
  el.querySelector('#vpRetry').onclick = () => hooks.onNextStep(S.stepIdx);
}
