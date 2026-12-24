// Lộ trình từ vựng có dẫn dắt cho Ôn Tập Trung Band 4–5 (v1.97.0).
// Mỗi Unit chia thành các "chặng" ~7 từ. Một chặng đi 5 bước ngắn (v1.98: thêm Từ loại & Ngữ cảnh bài học):
//   👀 Làm quen → 🎯 Nhận diện (từ → nghĩa) → 💬 Nhớ lại (nghĩa → từ) → 🧩 Từ loại (chọn đúng dạng từ trong câu)
//   → 📖 Ngữ cảnh (câu thật trong bài Đọc / Nghe / bài mẫu Viết / ví dụ Ngữ pháp của chính Unit, xem lại cả đoạn).
// Trả lời sai thì câu đó quay lại cuối hàng; điểm thưởng chỉ tính theo lần đúng ngay từ đầu, và chỉ trao khi học xong cả chặng.
import { esc, shuffle, haptic, toast } from './utils.js';
import { speak, stopSpeech } from './speech.js';
import { wrapEnglish, wrapMixed } from './b45-lookup.js';
import { attachTapLookup, openLookup, closeLookup } from './tap-lookup.js';
import { saveEntryToDeck } from './dict.js';

export const STEP_SIZE = 7;
const STAGES = {
  rec: { icon: '🎯', label: 'Nhận diện', hint: 'Nghĩa của từ này là gì?' },
  rcl: { icon: '💬', label: 'Nhớ lại', hint: 'Từ tiếng Anh nào mang nghĩa này?' },
  form: { icon: '🧩', label: 'Từ loại', hint: 'Câu cần dạng từ nào?' },
  pos: { icon: '🧩', label: 'Từ loại', hint: 'Từ in đậm trong câu là từ loại gì?' },
  ctx: { icon: '📖', label: 'Ngữ cảnh', hint: 'Chọn từ điền vào chỗ trống' },
  lis: { icon: '👂', label: 'Nghe & chọn', hint: 'Bạn vừa nghe từ nào?' },
};

export const stepCount = (n) => Math.max(1, Math.ceil((n || 0) / STEP_SIZE));

// Chia đều: 32 từ → 7·7·6·6·6 (không để chặng cuối chỉ 1–2 từ)
// Chia đều từng nhóm thẻ: thẻ gốc của Unit trước, rồi từng nhóm bổ sung (trường grp, vd. từ trong bài viết của bạn).
// Thứ tự chặng của thẻ gốc không đổi nên tiến độ cũ (vstep theo số thứ tự chặng) vẫn đúng.
function chunkEven(cards, grp) {
  const n = stepCount(cards.length);
  const out = [];
  let start = 0;
  for (let i = 0; i < n; i++) {
    const size = Math.floor(cards.length / n) + (i < cards.length % n ? 1 : 0);
    const part = cards.slice(start, start + size);
    part.grp = grp;
    out.push(part);
    start += size;
  }
  return out;
}

export function chunkSteps(cards) {
  const groups = new Map([['', []]]);
  for (const c of cards) {
    const g = c.grp || '';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(c);
  }
  const out = [];
  for (const [g, list] of groups) if (list.length || !g) out.push(...(list.length ? chunkEven(list, g) : []));
  return out.length ? out : [[]];
}

// Tổng số chặng của một danh sách thẻ (đúng với cách chia theo nhóm ở trên)
export const stepTotal = (cards) => chunkSteps(cards).length;

// Thứ tự học: nhóm bổ sung (từ trong bài viết của bạn, cần thuộc gấp) trước, rồi các chặng gốc của Unit
export const stepOrder = (steps) => [...steps.keys()].filter((i) => steps[i].grp).concat([...steps.keys()].filter((i) => !steps[i].grp));

export function nextStepIdx(doneMap, n, order) {
  for (const i of order || [...Array(n).keys()]) if (!doneMap?.[i]?.done) return i;
  return -1;
}

export const starsStr = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));

export function headword(c) {
  return String(c.word || '').split('→')[0].replace(/\s*\+.*$/, '').replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function candidates(c) {
  return String(c.word || '').split(/→|\/|\bvs\.?/).map((x) => x.replace(/\s*\+.*$/, '').replace(/\(.*?\)/g, ' ').replace(/\b(something|someone|sth|sb|do)\b/gi, ' ').replace(/\s+/g, ' ').trim()).filter((x) => x.length > 1);
}

// Các biểu thức tìm từ (kể cả dạng chia: research(es), grew up, consisted of…), dài trước ngắn sau
export function wordPatterns(c) {
  const pats = [];
  for (const cand of candidates(c)) {
    const parts = cand.split(' ');
    pats.push(parts.map(reEsc).join('\\s+'));
    // dạng chia có quy tắc của từ đầu: research(es), grew up (qua →), consumed, studying, studies…
    const w = parts[0].toLowerCase();
    const forms = [`${reEsc(w)}(?:s|es|ed|d|ing|er|ers)?`];
    if (/e$/.test(w)) forms.push(`${reEsc(w.slice(0, -1))}(?:ing|ed|er|ers)`);
    if (/[^aeiou]y$/.test(w)) forms.push(`${reEsc(w.slice(0, -1))}(?:ies|ied|ier)`);
    if (/[^aeiou][aeiou][bdgmnprt]$/.test(w) && w.length <= 6) forms.push(`${reEsc(w + w.slice(-1))}(?:ed|ing|er)`);
    pats.push([`(?:${forms.join('|')})`, ...parts.slice(1).map(reEsc)].join('\\s+'));
  }
  return pats;
}

// ranh giới từ không tính dấu gạch nối: "income" không khớp trong "mid-income"
const WB0 = "(?<![\\w'-])";
const WB1 = "(?![\\w-])";

export function matchWord(text, c) {
  for (const p of wordPatterns(c)) {
    const m = String(text || '').match(new RegExp(`${WB0}${p}${WB1}`, 'i'));
    if (m) return { index: m.index, text: m[0] };
  }
  return null;
}

/* ---- Từ loại ---- */
export function posVi(pos) {
  const t = String(pos || '').toLowerCase().trim().split(/[\s/[(]/)[0];
  if (/^(n|np|noun)$/.test(t)) return 'Danh từ';
  if (/^(v|vp|verb)$/.test(t)) return 'Động từ';
  if (/^(adj|adjp|adjective)$/.test(t)) return 'Tính từ';
  if (/^(adv|advp|adverb)$/.test(t)) return 'Trạng từ';
  if (/^(prep|preposition)$/.test(t)) return 'Giới từ';
  if (/^(conj|conjunction)$/.test(t)) return 'Liên từ';
  return '';
}

// "accessible (adj)" → { w: 'accessible', pos: 'adj', vi: 'Tính từ' }
export function familyOf(c) {
  return (c.family || []).map((f) => {
    const m = String(f).match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    const w = (m ? m[1] : String(f)).trim();
    const pos = m ? m[2].trim() : '';
    return { w, pos, vi: posVi(pos) };
  }).filter((x) => x.w && x.w.split(' ').length <= 3);
}

/* ---- Ngữ cảnh trong chính Unit: Đọc · Nghe · bài mẫu Viết · ví dụ Ngữ pháp ---- */
const splitSents = (t) => String(t || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z"'(])/).map((x) => x.trim()).filter((x) => x.length >= 25);

export function contextIndex(unit) {
  if (unit._vpCtx) return unit._vpCtx;
  const L = unit.lesson || {};
  const paras = [];
  for (const p of L.reading?.passages || []) {
    for (const para of String(p.text || '').split('\n')) paras.push({ src: 'read', label: '📖 Bài Đọc', title: p.title || '', sents: splitSents(para) });
  }
  for (const p of L.listening?.parts || []) {
    const lines = String(p.text || '').split('\n').map((l) => l.replace(/^[A-Z][\w .'-]{0,24}:\s+/, '').trim());
    paras.push({ src: 'listen', label: '🎧 Bài Nghe', title: p.title || '', sents: lines.flatMap((l) => splitSents(l)) });
  }
  for (const para of L.writing?.modelAnswer?.paragraphs || []) paras.push({ src: 'write', label: '✍️ Bài mẫu Viết', title: para.role || '', sents: splitSents(para.text) });
  for (const es of L.writing?.studentEssays || []) {
    for (const para of es.paragraphs || []) paras.push({ src: 'mine', label: '📝 Bài viết của bạn', title: para.role || '', sents: splitSents(para.text) });
  }
  for (const sec of L.grammar?.theory || []) {
    const goods = (sec.rules || []).map((r) => r.good).filter(Boolean);
    if (goods.length) paras.push({ src: 'gram', label: '🛠️ Ví dụ Ngữ pháp', title: sec.heading || '', sents: goods.map((g) => g.trim()) });
  }
  Object.defineProperty(unit, '_vpCtx', { value: paras.filter((x) => x.sents.length), enumerable: false });
  return unit._vpCtx;
}

// Mọi câu trong Unit có chứa từ, kèm câu trước/sau để xem lại cả đoạn
export function findContexts(c, unit) {
  const out = [];
  for (const para of contextIndex(unit)) {
    para.sents.forEach((sent, i) => {
      if (sent.length > 240) return;
      const m = matchWord(sent, c);
      if (m) out.push({ ...m, sent, label: para.label, title: para.title, src: para.src, before: para.sents[i - 1] || '', after: para.sents[i + 1] || '' });
    });
  }
  // Từ bóc từ bài viết của người học: ưu tiên câu trong chính bài viết đó
  if (c.grp) {
    const mine = out.filter((x) => x.src === 'mine');
    if (mine.length) return mine;
  }
  return out;
}

export function highlightHTML(sent, m) {
  return `${wrapEnglish(sent.slice(0, m.index))}<mark class="vp-hl">${wrapEnglish(m.text)}</mark>${wrapEnglish(sent.slice(m.index + m.text.length))}`;
}

const blankOf = (sent, m) => `${sent.slice(0, m.index)} _____ ${sent.slice(m.index + m.text.length)}`.replace(/\s+/g, ' ');
const blankHTML = (sent, m) => `${wrapEnglish(sent.slice(0, m.index))} <b class="vp-blank">_____</b> ${wrapEnglish(sent.slice(m.index + m.text.length))}`;

function exampleOf(c) {
  return (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
}

// Câu ví dụ của thẻ (dự phòng khi Unit không có câu nào chứa từ)
function exampleCtx(c) {
  const ex = exampleOf(c);
  if (!ex?.en) return null;
  const m = matchWord(ex.en, c);
  return m ? { ...m, sent: ex.en, vi: ex.vi || '', label: '💡 Câu ví dụ', title: '', src: 'ex', before: '', after: '' } : null;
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

function buildItems(words, pool, unit) {
  const rec = shuffle(words).map((c) => ({ type: 'rec', c, opts: pickOpts(c, words, pool, 'meaning'), ans: c.meaning }));
  const rcl = shuffle(words).map((c) => ({ type: 'rcl', c, opts: pickOpts(c, words, pool, 'word'), ans: c.word }));
  const form = [];
  const ctx = [];
  for (const c of shuffle(words)) {
    const unitCtx = shuffle(findContexts(c, unit));
    const exCtx = exampleCtx(c);
    // 📖 Ngữ cảnh: ưu tiên câu thật trong bài Đọc/Nghe/Viết/Ngữ pháp của Unit
    const cx = unitCtx[0] || exCtx;
    if (cx) ctx.push({ type: 'ctx', c, cx, opts: pickOpts(c, words, pool, 'word'), ans: c.word });
    else ctx.push({ type: 'lis', c, opts: pickOpts(c, words, pool, 'word'), ans: c.word });
    // 🧩 Từ loại: chọn đúng dạng từ (họ từ) cho chỗ trống; không có họ từ thì hỏi từ loại của từ in đậm
    const fx = (unitCtx[1] || exCtx || unitCtx[0]);
    const fam = familyOf(c).filter((f) => f.w.toLowerCase() !== (fx?.text || '').toLowerCase());
    if (fx && fam.length) {
      const ans = fx.text.toLowerCase();
      const opts = shuffle([...new Set([ans, ...shuffle(fam).slice(0, 3).map((f) => f.w.toLowerCase())])]);
      if (opts.length >= 2) form.push({ type: 'form', c, cx: fx, fam, opts, ans });
    } else if (fx && posVi(c.pos)) {
      form.push({ type: 'pos', c, cx: fx, opts: ['Danh từ', 'Động từ', 'Tính từ', 'Trạng từ'], ans: posVi(c.pos) });
    }
  }
  return [...rec, ...rcl, ...form, ...ctx];
}

export function newStepSession({ unit, cards, stepIdx, ctx }) {
  const steps = chunkSteps(cards);
  const words = steps[stepIdx] || [];
  return {
    unit, steps, stepIdx, words, pool: cards, ctx,
    phase: 'learn', li: 0,
    queue: buildItems(words, cards, unit), qi: 0,
    first: {}, // word → { rec, rcl, form, ctx } (true = đúng ngay lần đầu)
    combo: 0, bestCombo: 0, firstOk: 0, firstTotal: 0,
    result: null,
  };
}

let detachStepTap = null;
function mountStepTap(el, S) {
  detachStepTap?.();
  detachStepTap = null;
  closeLookup();
  closeVocabPop();
  detachStepTap = attachTapLookup(el, {
    enabled: () => true,
    lesson: `Band 4–5 · Unit ${S.unit.num}`,
  });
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
  const list = [['learn', '👀', 'Làm quen'], ['rec', '🎯', 'Nhận diện'], ['rcl', '💬', 'Nhớ lại'], ['form', '🧩', 'Từ loại'], ['ctx', '📖', 'Ngữ cảnh']];
  const order = list.map((x) => x[0]);
  const ai = order.indexOf(active === 'lis' ? 'ctx' : active === 'pos' ? 'form' : active);
  // chỉ bước đang học hiện chữ, các bước khác chỉ hiện biểu tượng cho vừa màn hình điện thoại
  return `<div class="vp-track">${list.map(([k, ic, lb], i) => `<span class="vp-stage ${i < ai ? 'ok' : i === ai ? 'on' : ''}" title="${lb}">${i < ai ? '✓' : ic}${i === ai ? ` ${lb}` : ''}</span>`).join('<i></i>')}</div>`;
}

function renderLearn(el, S, hooks) {
  const c = S.words[S.li];
  const total = S.words.length;
  const hw = headword(c);
  const ex = (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
  const collocs = (c.collocs || []).slice(0, 3);
  const tip = c.pitfall || c.note || '';
  const fam = familyOf(c);
  const ucs = findContexts(c, S.unit);
  const uc = ucs.find((x) => x.src !== 'gram') || ucs[0];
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
      <div class="vp-word">${wrapEnglish(c.word)}</div>
      ${c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
      <button class="btn" id="vpSay" style="min-height:34px;padding:4px 14px;margin-top:6px">🔊 Nghe phát âm</button>
      <div class="vp-mean">${esc(c.meaning)}</div>
    </div>
    ${ex ? `<div class="vp-ex"><div>${wrapEnglish(ex.en)}</div>${ex.vi ? `<div class="muted small">${esc(ex.vi)}</div>` : ''}</div>` : ''}
    ${fam.length ? `<div class="vp-fam"><span class="muted small">🧩 Họ từ:</span> <span class="b45-pill vp-self">${wrapEnglish(hw)} · ${esc(posVi(c.pos) || c.pos || '')}</span>${fam.map((f) => `<span class="b45-pill">${wrapEnglish(f.w)}${f.vi ? ` · ${esc(f.vi)}` : f.pos ? ` · ${esc(f.pos)}` : ''}</span>`).join('')}</div>` : ''}
    ${uc ? `<div class="vp-ctx"><div class="vp-src">${esc(uc.label)}${uc.title ? ` · ${esc(uc.title)}` : ''} <span class="muted">· gặp ${ucs.length} lần trong Unit</span></div><div>${highlightHTML(uc.sent, uc)}</div></div>` : ''}
    ${collocs.length ? `<div class="vp-chips">${collocs.map((k) => `<span class="b45-pill">${wrapEnglish(k.phrase || k)}${k.vi ? ` · ${esc(k.vi)}` : ''}</span>`).join('')}</div>` : ''}
    ${tip ? `<div class="callout yellow" style="margin-top:10px"><div class="ci">⚠️</div><div class="grow small">${wrapMixed(tip)}</div></div>` : ''}
  </div>
  <div class="row" style="margin-top:10px;gap:8px">
    ${S.li > 0 ? '<button class="btn" id="vpPrev">← Trước</button>' : ''}
    <button class="btn primary grow" id="vpNext">${S.li + 1 >= total ? `Đã xem ${total} từ · Bắt đầu luyện ▶` : 'Từ tiếp theo →'}</button>
  </div>
  <div class="muted small center" style="margin-top:8px">Chạm từ tiếng Anh bất kỳ để tra từ điển. Đọc to từ và câu ví dụ một lần rồi bấm luyện.</div>`;

  mountStepTap(el, S);
  el.querySelector('#vpExit').onclick = () => { detachStepTap?.(); detachStepTap = null; closeLookup(); closeVocabPop(); stopSpeech(); hooks.onExit(); };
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
    prompt = `<div class="center"><div class="vp-word">${wrapEnglish(c.word)}</div>${c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}<button class="btn" id="vpSay" style="min-height:32px;padding:3px 12px;margin-top:4px">🔊</button></div>`;
  } else if (it.type === 'rcl') {
    prompt = `<div class="center">${c.img ? `<div class="vp-emoji sm" aria-hidden="true">${esc(c.img)}</div>` : ''}<div class="vp-mean" style="margin-top:2px">${esc(c.meaning)}</div>${c.posVi ? `<div class="muted small">${esc(c.posVi)}</div>` : ''}</div>`;
  } else if (it.type === 'ctx' || it.type === 'form') {
    prompt = `<div class="vp-src">${esc(it.cx.label)}${it.cx.title ? ` · ${esc(it.cx.title)}` : ''}</div>
      <div class="vp-ex" style="margin-top:4px"><div style="font-size:1rem">${blankHTML(it.cx.sent, it.cx)}</div>${it.cx.vi ? `<div class="muted small">${esc(it.cx.vi)}</div>` : ''}</div>
      ${it.type === 'form' ? `<div class="muted small" style="margin-top:6px">Gợi ý nghĩa: <b>${esc(c.meaning)}</b>. Nhìn từ đứng trước và sau chỗ trống để chọn đúng từ loại.</div>` : ''}`;
  } else if (it.type === 'pos') {
    prompt = `<div class="vp-src">${esc(it.cx.label)}${it.cx.title ? ` · ${esc(it.cx.title)}` : ''}</div><div class="vp-ex" style="margin-top:4px"><div style="font-size:1rem">${highlightHTML(it.cx.sent, it.cx)}</div></div>`;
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

  mountStepTap(el, S);
  el.querySelector('#vpExit').onclick = () => { detachStepTap?.(); detachStepTap = null; closeLookup(); closeVocabPop(); stopSpeech(); hooks.onExit(); };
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
      const fk = it.type === 'lis' ? 'ctx' : it.type === 'pos' ? 'form' : it.type;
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
        const okLine = `<div class="vp-ok">✅ Chính xác!${S.combo >= 3 ? ` 🔥 ${S.combo} câu liên tiếp` : ''}</div>`;
        const more = learnMore(it);
        if (!more) { feed.innerHTML = okLine; setTimeout(go, 750); return; }
        // Từ loại & Ngữ cảnh: dừng lại xem họ từ / cả đoạn văn rồi mới đi tiếp
        feed.innerHTML = `${okLine}${more}<button class="btn primary block" id="vpGo" style="margin-top:10px">Tiếp tục →</button>`;
        feed.querySelector('#vpGo').onclick = go;
        feed.querySelector('#vpGo').focus?.();
      } else {
        S.combo = 0;
        haptic?.(30);
        S.queue.push({ ...it, retry: true, opts: shuffle(it.opts) }); // câu sai quay lại cuối chặng
        const ex = (Array.isArray(c.examples) && c.examples[0]) || (c.example ? { en: c.example, vi: c.example_vi || '' } : null);
        feed.innerHTML = `
        <div class="explain" style="border-left-color:var(--red);background:var(--red-bg)">
          <b>${wrapEnglish(c.word)}</b> ${c.ipa ? `<span class="muted small">${esc(c.ipa)}</span>` : ''} = <b>${esc(c.meaning)}</b>
          ${learnMore(it) || (ex ? `<div class="small" style="margin-top:4px">${wrapEnglish(ex.en)}</div>` : '')}
          <div class="muted small" style="margin-top:4px">Câu này sẽ quay lại ở cuối chặng để bạn làm lại.</div>
        </div>
        <button class="btn primary block" id="vpGo" style="margin-top:10px">Tiếp tục →</button>`;
        feed.querySelector('#vpGo').onclick = go;
        feed.querySelector('#vpGo').focus?.();
      }
    };
  });
}

// Phần học thêm sau câu Từ loại / Ngữ cảnh: bảng họ từ và đoạn văn có chứa từ
function learnMore(it) {
  const c = it.c;
  if (it.type === 'form' || it.type === 'pos') {
    const fam = familyOf(c);
    return `<div class="vp-more"><div class="small"><b>${wrapEnglish(it.cx.text)}</b> trong câu này là <b>${esc(posVi(c.pos) || c.pos || '')}</b>${c.posVi ? ` (${esc(c.posVi)})` : ''}.</div>
      ${fam.length ? `<div class="vp-fam" style="margin-top:6px"><span class="b45-pill vp-self">${wrapEnglish(headword(c))} · ${esc(posVi(c.pos) || c.pos || '')}</span>${fam.map((f) => `<span class="b45-pill">${wrapEnglish(f.w)}${f.vi ? ` · ${esc(f.vi)}` : f.pos ? ` · ${esc(f.pos)}` : ''}</span>`).join('')}</div>` : ''}</div>`;
  }
  if (it.type === 'ctx') {
    const cx = it.cx;
    return `<div class="vp-more"><div class="vp-src">${esc(cx.label)}${cx.title ? ` · ${esc(cx.title)}` : ''} · đọc lại cả đoạn</div>
      <div class="vp-para">${cx.before ? `<span class="muted">${wrapEnglish(cx.before)}</span> ` : ''}${highlightHTML(cx.sent, cx)}${cx.after ? ` <span class="muted">${wrapEnglish(cx.after)}</span>` : ''}</div>
      ${cx.vi ? `<div class="muted small">${esc(cx.vi)}</div>` : ''}</div>`;
  }
  return '';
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
  const ord = stepOrder(S.steps);
  const nextK = ord[ord.indexOf(S.stepIdx) + 1];
  const isLast = nextK == null;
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
        return `<div class="vp-wrow"><span class="grow" style="text-align:left"><b>${wrapEnglish(c.word)}</b> <span class="muted small">${esc(c.meaning)}</span></span><span class="vp-m m${m}" title="Mức nắm từ ${m}/3">${'●'.repeat(m)}${'○'.repeat(3 - m)}</span></div>`;
      }).join('')}
    </div>
    <div class="muted small" style="margin-top:6px">Mức nắm từ tính theo số dạng bài làm đúng ngay lần đầu (nhận diện · nhớ lại · từ loại · ngữ cảnh). Từ có từ ●● trở lên được tính là đã thuộc.</div>
    <div class="row" style="margin-top:14px;justify-content:center;flex-wrap:wrap;gap:8px">
      ${isLast
        ? '<button class="btn primary" id="vpUnitQuiz">🏁 Làm Bài tập tổng hợp Unit</button>'
        : `<button class="btn primary" id="vpNextStep">▶ Học tiếp Chặng ${nextK + 1}</button>`}
      <button class="btn" id="vpBack">Về lộ trình</button>
      <button class="btn" id="vpRetry">Làm lại chặng này</button>
    </div>
  </div>`;
  mountStepTap(el, S);
  const clean = (fn) => () => { detachStepTap?.(); detachStepTap = null; closeLookup(); closeVocabPop(); fn(); };
  el.querySelector('#vpExit').onclick = clean(hooks.onExit);
  el.querySelector('#vpBack').onclick = clean(hooks.onExit);
  el.querySelector('#vpNextStep')?.addEventListener('click', clean(() => hooks.onNextStep(nextK)));
  el.querySelector('#vpUnitQuiz')?.addEventListener('click', clean(hooks.onUnitQuiz));
  el.querySelector('#vpRetry').onclick = clean(() => hooks.onNextStep(S.stepIdx));
}

/* ---------------- Từ vựng Unit xuất hiện trong bài Đọc / Nghe / Ngữ pháp ---------------- */
// Trả HTML đã escape, các từ của Unit được bọc <mark class="vp-w" data-vw="i">; used (Set) nhận chỉ số thẻ đã gặp.
// Từ tiếng Anh còn lại ngoài Unit được bọc <span class="tw"> để chạm tra từ điển nhanh (tắt bằng { wrapOther: false }).
export function markVocab(text, cards, used, opts = {}) {
  const raw = String(text || '');
  const wrapOther = opts.wrapOther !== false;
  const plain = (s) => (wrapOther ? wrapEnglish(s) : esc(s));
  const order = (Array.isArray(cards) ? cards : []).map((c, i) => ({ c, i, len: Math.max(0, ...candidates(c).map((x) => x.length)) })).filter((x) => x.len >= 3).sort((a, b) => b.len - a.len);
  if (!order.length || !raw) return plain(raw);
  const re = new RegExp(order.map((o) => `${WB0}(${wordPatterns(o.c).join('|')})${WB1}`).join('|'), 'gi');
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(raw))) {
    if (!m[0]) { re.lastIndex += 1; continue; }
    const k = m.slice(1).findIndex((g) => g !== undefined);
    const ci = order[k]?.i;
    out += plain(raw.slice(last, m.index)) + `<mark class="vp-w" data-vw="${ci}">${esc(m[0])}</mark>`;
    used?.add(ci);
    last = m.index + m[0].length;
  }
  return out + plain(raw.slice(last));
}

// Chạm vào từ tô màu → thẻ nhỏ: nghĩa, từ loại, họ từ, nghe phát âm, lưu thẻ ôn & mở từ điển đầy đủ
let POP = null;
let POP_LISTEN = false;
export function closeVocabPop() { POP?.remove(); POP = null; }

export function bindVocabMarks(root, cards, levelOf = () => 0, opts = {}) {
  const enabled = opts.enabled || (() => true);
  const lesson = opts.lesson || 'Band 4–5';
  if (!POP_LISTEN) {
    POP_LISTEN = true;
    document.addEventListener('click', (e) => { if (POP && !POP.contains(e.target) && !e.target.closest?.('[data-vw]')) closeVocabPop(); }, { capture: true });
  }
  closeVocabPop();
  root.querySelectorAll('[data-vw]').forEach((mk) => {
    mk.onclick = (e) => {
      if (!enabled()) return;
      e.stopPropagation();
      const c = cards[+mk.dataset.vw];
      if (!c) return;
      closeLookup();
      closeVocabPop();
      const lv = levelOf(c);
      const fam = familyOf(c);
      const hw = headword(c);
      const exEn = (Array.isArray(c.examples) && c.examples[0]?.en) || c.example || '';
      POP = document.createElement('div');
      POP.className = 'vp-pop';
      POP.innerHTML = `
        <div class="row" style="gap:8px;align-items:flex-start">
          <div class="grow" style="min-width:0">
            <b style="font-size:1.05rem">${esc(c.word)}</b> <span class="muted small">${esc(c.ipa || '')}</span>
            <div class="small" style="margin-top:2px"><span class="tag purple">${esc(posVi(c.pos) || c.posVi || c.pos || '')}</span> <span class="vp-m m${lv}" title="Mức nắm từ">${'●'.repeat(lv)}${'○'.repeat(3 - lv)}</span></div>
          </div>
          <button class="btn" data-vpsay style="min-height:32px;padding:3px 10px" aria-label="Nghe">🔊</button>
          <button class="btn" data-vpclose style="min-height:32px;padding:3px 10px" aria-label="Đóng">✕</button>
        </div>
        <div class="vp-mean" style="margin-top:6px;font-size:1rem">${esc(c.meaning)}</div>
        ${fam.length ? `<div class="vp-fam" style="margin-top:6px"><span class="muted small">🧩 Họ từ:</span> ${fam.map((f) => `<span class="b45-pill">${wrapEnglish(f.w)}${f.vi ? ` · ${esc(f.vi)}` : ''}</span>`).join('')}</div>` : ''}
        ${c.pitfall ? `<div class="muted small" style="margin-top:6px">⚠️ ${wrapMixed(c.pitfall)}</div>` : ''}
        <div class="vp-pop-act">
          <button type="button" class="btn primary" data-vpsave style="min-height:32px;padding:3px 10px;font-size:.82rem">🔖 Lưu thẻ ôn</button>
          <button type="button" class="btn" data-vpdict style="min-height:32px;padding:3px 10px;font-size:.82rem">📖 Từ điển</button>
        </div>`;
      document.body.appendChild(POP);
      POP.querySelector('[data-vpsay]').onclick = () => speak(hw);
      POP.querySelector('[data-vpclose]').onclick = closeVocabPop;
      POP.querySelector('[data-vpsave]').onclick = async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        const added = await saveEntryToDeck({ word: hw, ipa: c.ipa || '', pos: c.pos || '', meaning: c.meaning, exEn }, lesson);
        haptic?.(12);
        b.textContent = added ? '✓ Đã lưu' : '✓ Đã có';
        toast?.(added ? `🔖 Đã lưu “${hw}” vào kho ôn` : `“${hw}” đã có trong kho ôn`);
      };
      POP.querySelector('[data-vpdict]').onclick = () => {
        closeVocabPop();
        openLookup(mk, hw, { lesson });
      };
      speak(hw);
    };
  });
}
