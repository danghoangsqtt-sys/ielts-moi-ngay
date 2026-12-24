// Writing Pro Engine (Phase 41B): Sub-nav 4 chế độ · Viết Tự Do (PEEL) · Hộp nâng cấp Band 7.5 · Task song hành (Task 1 & Task 2).
// Dùng chung analyzeWriting / qualityReportHTML / openGeminiGrader (write-check.js) và chartSVG (chart.js).
import { esc, wordsOf, toast } from './utils.js';
import { updateMeta } from './db.js';
import { speak } from './speech.js';
import { chartSVG } from './chart.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';
import { matchWord } from './b45-vocab-path.js';
import { wrapEnglish, wrapSmart } from './b45-lookup.js';
import { openLookup } from './tap-lookup.js';

const PEEL_META = [
  { key: 'claim', badge: 'P', label: 'Point · Luận điểm', color: 'var(--blue-bg)', tx: 'var(--blue-tx)' },
  { key: 'reason', badge: 'E', label: 'Explain · Giải thích', color: 'var(--green-bg)', tx: 'var(--green)' },
  { key: 'evidence', badge: 'E', label: 'Example · Ví dụ', color: 'var(--purple-bg)', tx: 'var(--purple-tx)' },
  { key: 'impact', badge: 'L', label: 'Link & Emotion · Kết nối / Sắc thái', color: 'var(--yellow-bg)', tx: 'var(--yellow-tx)' },
];

const CRIT_COLOR = {
  TA: 'blue',
  TR: 'blue',
  CC: 'purple',
  LR: 'green',
  GRA: 'yellow',
};

function tableHTML(tbl, opts = {}) {
  if (!tbl || !Array.isArray(tbl.headers)) return '';
  const fmt = opts.plain ? esc : wrapSmart;
  return `<div style="overflow-x:auto"><table class="sprint-table"><thead><tr>${tbl.headers.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr></thead><tbody>${(tbl.rows || []).map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function diagramStepsHTML(steps) {
  if (!Array.isArray(steps) || !steps.length) return '';
  return `<div class="b45-diagram">${steps.map((s, i) => `
    <div class="b45-dstep">
      <span class="b45-dnum">${i + 1}</span>
      <div class="grow"><b>${wrapSmart(s.title)}</b><div class="small muted">${wrapSmart(s.detail)}</div></div>
    </div>`).join('')}</div>`;
}

function highlightParagraphHTML(p, pIdx, activeKey, attrName) {
  const text = p?.text || '';
  const hls = p?.highlights || [];
  if (!hls.length) return wrapEnglish(text);
  const ranges = [];
  hls.forEach((h, hi) => {
    if (!h?.phrase) return;
    const pos = text.toLowerCase().indexOf(h.phrase.toLowerCase());
    if (pos >= 0) {
      const end = pos + h.phrase.length;
      if (!ranges.some((r) => pos < r.end && end > r.start)) {
        ranges.push({ start: pos, end, hi, note: h.note || '', phrase: text.slice(pos, end) });
      }
    }
  });
  ranges.sort((a, b) => a.start - b.start);
  let out = '';
  let last = 0;
  for (const r of ranges) {
    out += wrapEnglish(text.slice(last, r.start));
    const key = `${pIdx}:${r.hi}`;
    const isOn = activeKey === key;
    out += `<button type="button" class="b45-hl ${isOn ? 'on' : ''}" ${attrName}="${key}" data-hl-phrase="${esc(r.phrase)}" data-hl-note="${esc(r.note)}">${esc(r.phrase)}</button>`;
    last = r.end;
  }
  return out + wrapEnglish(text.slice(last));
}

function insertAtCursor(ta, text) {
  if (!ta || !text) return;
  const start = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
  const end = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : start;
  const before = ta.value.slice(0, start);
  const after = ta.value.slice(end);
  const lead = before && !/[\s([{"'“‘]$/.test(before) ? ' ' : '';
  const trail = after && !/^[\s,.;:!?)\]}"'”’]/.test(after) ? ' ' : '';
  const chunk = `${lead}${text}${trail}`;
  ta.value = before + chunk + after;
  const caret = before.length + chunk.length;
  try {
    ta.focus();
    ta.setSelectionRange(caret, caret);
  } catch { /* noop */ }
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}

function unitVocabMatches(text, unit, fallbackWords = []) {
  const vCards = unit?.lesson?.vocabulary?.cards || [];
  const used = vCards.filter((c) => matchWord(text, c));
  if (used.length || vCards.length) return { used, vCards };
  const fbCards = (fallbackWords || []).map((w) => ({ word: w, meaning: '' }));
  return { used: fbCards.filter((c) => matchWord(text, c)), vCards: fbCards };
}

function vocabCounterHTML(text, unit, goalMin = 5, fallbackWords = []) {
  const { used, vCards } = unitVocabMatches(text, unit, fallbackWords);
  const usedSet = new Set(used.map((c) => c.word));
  const sugg = vCards.filter((c) => !usedSet.has(c.word)).slice(0, 6);
  return `
    <div class="small"><b>🧠 Từ vựng Unit ${esc(unit?.num ?? '')} đã dùng: <span style="color:${used.length >= goalMin ? 'var(--green)' : 'var(--blue-tx)'}">${used.length}</span></b> <span class="muted">· mục tiêu ≥ ${goalMin} từ</span></div>
    ${used.length ? `<div class="vp-fam" style="margin-top:6px">${used.map((c) => `<span class="b45-pill ok">✓ ${wrapEnglish(c.word)}</span>`).join('')}</div>` : ''}
    ${sugg.length ? `<div class="vp-fam" style="margin-top:6px"><span class="muted small">Thử dùng:</span> ${sugg.map((c) => `<button type="button" class="b45-pill" style="cursor:pointer" data-wp-insert="${esc(c.word)}" title="${esc(c.meaning || c.word)}">${esc(c.word)}${c.meaning ? ` · ${esc(c.meaning)}` : ''}</button>`).join('')}</div>` : ''}`;
}

function taskLabel(task) {
  return task === 'task1' ? '📊 Task 1' : '📝 Task 2';
}

/* ---- 1. Sub-nav 4 chế độ trong tab ✍️ Viết ---- */
/**
 * Render thanh điều hướng 4 chế độ trong tab Viết của Unit.
 * Đảm bảo mỗi Unit luôn hiển thị rõ cả 📊 Task 1 và 📝 Task 2.
 */
export function renderWritingProSubnavHTML(unit, primaryTask, proData, subMode = 'primary') {
  const pTask = primaryTask || unit?.lesson?.writing?.task || 'task1';
  const cTask = proData?.writingCompanion?.task || (pTask === 'task1' ? 'task2' : 'task1');
  const hasPro = !!proData;
  const hasSlab = Array.isArray(proData?.sentenceLab) && proData.sentenceLab.length > 0;
  const hasFree = !!proData?.freeWriting;
  const hasComp = !!proData?.writingCompanion;
  const items = [
    { key: 'slab', label: '🧱 Xưởng Lập Câu', ready: hasPro && hasSlab },
    { key: 'free', label: '🌿 Viết Tự Do (PEEL)', ready: hasPro && hasFree },
    { key: 'primary', label: taskLabel(pTask), ready: true },
    { key: 'companion', label: taskLabel(cTask), ready: hasPro && hasComp },
  ];
  return `
  <nav class="b45-tabs" aria-label="Chế độ luyện viết" style="margin-bottom:10px">
    ${items.map((it) => `
      <button type="button" class="${subMode === it.key ? 'on' : ''}" data-wsub="${it.key}" ${it.ready ? '' : 'disabled style="opacity:.5" title="Đang cập nhật cho Unit này"'}>
        ${esc(it.label)}
      </button>`).join('')}
  </nav>`;
}

/* ---- 2. Viết Tự Do (PEEL) ---- */
/**
 * Render màn hình Viết Tự Do (PEEL) với mục tiêu từ vựng Unit & chấm 4 tiêu chí Band 7.0+.
 */
export function renderFreeWritingHTML(unit, proData, prog, state) {
  const fw = proData?.freeWriting;
  if (!fw) {
    return `<div class="b45-fw-root" data-fw-root="1">
      <div class="card center" style="padding:20px 14px">
        <div style="font-size:2rem;line-height:1">🌿</div>
        <b style="display:block;margin-top:8px">Unit ${esc(unit?.num ?? '')} chưa có bài Viết Tự Do (PEEL)</b>
      </div>
    </div>`;
  }
  const st = state && typeof state === 'object' ? state : {};
  const unitId = unit?.id || 'u00';
  const saved = prog?.fw?.[unitId];
  const txt = typeof st.fwDrafts?.[unitId] === 'string' ? st.fwDrafts[unitId] : (saved?.text || '');
  const minW = fw.minWords || 90;
  const vGoalMin = fw.vocabGoal?.min || 5;
  const vGoalMax = fw.vocabGoal?.max || 8;
  const wc = wordsOf(txt).length;
  const { used } = unitVocabMatches(txt, unit, fw.recommendedWords || []);
  const canDone = wc >= minW && used.length >= vGoalMin;
  const showModel = !!st.fwShowModel;
  const showCmp = st.fwShowCmp !== false;

  return `
  <div class="b45-fw-root" data-fw-root="1">
    <!-- Đề bài & mục tiêu -->
    <section class="card">
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
        <span class="tag green">🌿 PEEL · ≥${minW} từ</span>
        <span class="tag blue">Mục tiêu ${vGoalMin}–${vGoalMax} từ Unit ${esc(unit?.num ?? '')}</span>
        ${saved?.done ? '<span class="tag green">✓ Đã hoàn thành</span>' : ''}
        <span class="grow"></span>
        <button type="button" class="btn" id="fwOpenRef" style="min-height:28px;padding:2px 9px;font-size:.78rem">📖 Language Reference</button>
      </div>
      <h3 style="margin:0 0 6px;font-size:.98rem">${wrapSmart(fw.title || 'Viết tự do (PEEL)')}</h3>
      <div class="b45-prompt">${wrapEnglish(fw.prompt || '')}</div>

      ${(fw.recommendedWords || []).length ? `
        <div class="small" style="font-weight:700;margin:8px 0 5px">💡 Từ khóa gợi ý (chạm để chèn · 🔍 để tra nhanh):</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${fw.recommendedWords.map((w) => {
            const hit = !!matchWord(txt, { word: w });
            return `<span class="b45-pill ${hit ? 'ok' : ''}" style="display:inline-flex;align-items:center;gap:4px">
              <button type="button" style="border:0;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer;padding:0" data-fw-insert="${esc(w)}" title="Chèn '${esc(w)}' vào bài">${hit ? '✓ ' : '+ '}${esc(w)}</button>
              <button type="button" style="border:0;background:none;color:inherit;cursor:pointer;padding:0;font-size:.75rem;line-height:1" data-fw-lookup="${esc(w)}" aria-label="Tra từ ${esc(w)}">🔍</button>
            </span>`;
          }).join('')}
        </div>` : ''}
    </section>

    <!-- PEEL Idea & Argument Builder -->
    ${fw.peelGuide ? `
    <section class="card">
      <b style="font-size:.94rem;display:block;margin-bottom:8px">🧭 Khung Lập Luận PEEL (4 bước triển khai đoạn Band 7.0+)</b>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
        ${PEEL_META.filter((p) => fw.peelGuide[p.key]).map((p, i) => `
          <details class="b45-rule" ${i === 0 ? 'open' : ''} style="margin:0;background:${p.color}">
            <summary style="cursor:pointer;font-weight:700;font-size:.86rem;color:${p.tx};list-style:none;display:flex;align-items:center;gap:7px">
              <span style="width:22px;height:22px;border-radius:6px;background:#fff;color:${p.tx};display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex:none">${p.badge}</span>
              <span class="grow">${esc(p.label)}</span>
              <span class="small muted">▾</span>
            </summary>
            <div class="small" style="margin-top:6px;line-height:1.45;color:var(--text)">${wrapSmart(fw.peelGuide[p.key])}</div>
          </details>`).join('')}
      </div>
    </section>` : ''}

    <!-- Band 5 vs Band 7.5 comparison -->
    ${Array.isArray(fw.band5Vs7) && fw.band5Vs7.length ? `
    <section class="card">
      <div class="row" style="gap:8px;align-items:center">
        <b style="font-size:.94rem" class="grow">⚖️ So sánh nâng cấp: Band 5 → Band 7.5</b>
        <button type="button" class="btn" id="fwToggleCmp" style="min-height:28px;padding:2px 9px;font-size:.78rem">${showCmp ? 'Ẩn' : 'Xem'}</button>
      </div>
      ${showCmp ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
        ${fw.band5Vs7.map((c) => `
          <div class="b45-rule" style="padding:9px 10px">
            <div class="b45-rex bad"><span style="flex:none;font-weight:700">B5</span><span class="grow">${wrapEnglish(c.b5)}</span></div>
            <div class="b45-rex good"><span style="flex:none;font-weight:700">B7.5</span><span class="grow">${wrapEnglish(c.b7)}</span></div>
            ${c.why ? `<div class="small muted" style="margin-top:4px">💡 ${wrapSmart(c.why)}</div>` : ''}
          </div>`).join('')}
      </div>` : ''}
    </section>` : ''}

    <!-- Đoạn văn mẫu Band 7.0+ (0 EXP khi xem) -->
    ${fw.modelB7 ? `
    <section class="card">
      <div class="row" style="gap:8px;align-items:center">
        <div class="grow">
          <b style="font-size:.94rem">🌟 Đoạn văn mẫu Band 7.0+</b>
          <div class="muted small">Chạm từ bất kỳ để tra từ điển (xem mẫu: 0 EXP)</div>
        </div>
        ${showModel ? `<button type="button" class="btn" id="fwSayModel" style="min-height:30px;padding:2px 9px;font-size:.78rem">🔊 Nghe</button>` : ''}
        <button type="button" class="btn" id="fwToggleModel" style="min-height:30px;padding:2px 10px;font-size:.8rem">${showModel ? 'Ẩn mẫu' : 'Xem mẫu'}</button>
      </div>
      ${showModel ? `<div class="b45-mpara" style="margin-top:8px"><div class="b45-mrole">Model Band 7.0+</div><p>${wrapEnglish(fw.modelB7)}</p></div>` : ''}
    </section>` : ''}

    <!-- Trình soạn thảo & chấm 4 tiêu chí -->
    <section class="card">
      <div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">
        <b style="font-size:.95rem">✍️ Bài viết tự do của bạn</b>
        <span class="grow"></span>
        <span class="muted small">Tự lưu nháp</span>
      </div>
      <textarea id="fwDraft" style="font-family:var(--serif);font-size:1rem;min-height:150px;line-height:1.65" placeholder="Viết 1 đoạn văn PEEL mạch lạc (${minW}–140 từ), vận dụng ít nhất ${vGoalMin} từ vựng Unit ${esc(unit?.num ?? '')}...">${esc(txt)}</textarea>
      <div id="fwVocab" class="vp-wvocab">${vocabCounterHTML(txt, unit, vGoalMin, fw.recommendedWords || [])}</div>
      <div class="row small" style="margin-top:8px;gap:8px;flex-wrap:wrap;align-items:center">
        <span id="fwWc" style="font-weight:700;color:${wc >= minW ? 'var(--green)' : 'var(--muted)'}">${wc}/${minW} từ</span>
        <span id="fwVc" style="font-weight:700;color:${used.length >= vGoalMin ? 'var(--green)' : 'var(--muted)'}">· ${used.length}/${vGoalMin} từ Unit</span>
        <span class="grow"></span>
        <button type="button" class="btn" id="fwAnalyze" style="min-height:32px;padding:3px 10px;font-size:.8rem">📊 Phân tích 4 tiêu chí (Band 7.0+)</button>
        <button type="button" class="btn" id="fwGemini" style="min-height:32px;padding:3px 10px;font-size:.8rem">✨ Chấm AI Gemini (Band 7.0+)</button>
      </div>
      <div id="fwReport"></div>
      <button type="button" class="btn primary block" id="fwSubmit" style="margin-top:10px" ${canDone ? '' : 'disabled'}>
        ${canDone ? `✅ Hoàn thành Viết tự do (${wc} từ · ${used.length} từ Unit)` : `🔒 Cần ≥ ${minW} từ (${wc}/${minW}) & ≥ ${vGoalMin} từ Unit (${used.length}/${vGoalMin})`}
      </button>
    </section>
  </div>`;
}

/**
 * Gắn sự kiện tương tác cho Viết Tự Do (PEEL).
 */
export function bindFreeWriting(el, unit, proData, prog, state, ctx = {}) {
  const fw = proData?.freeWriting;
  const root = el?.querySelector?.('[data-fw-root="1"]') || el;
  if (!fw || !root) return;
  const st = state && typeof state === 'object' ? state : {};
  const unitId = unit?.id || 'u00';
  const minW = fw.minWords || 90;
  const vGoalMin = fw.vocabGoal?.min || 5;

  const rerender = () => {
    if (typeof ctx.rerender === 'function') {
      ctx.rerender();
      return;
    }
    const cur = el.querySelector('[data-fw-root="1"]');
    if (!cur) return;
    cur.outerHTML = renderFreeWritingHTML(unit, proData, prog, st);
    bindFreeWriting(el, unit, proData, prog, st, ctx);
  };

  const ta = root.querySelector('#fwDraft');
  const wcEl = root.querySelector('#fwWc');
  const vcEl = root.querySelector('#fwVc');
  const vocEl = root.querySelector('#fwVocab');
  const subBtn = root.querySelector('#fwSubmit');
  const repEl = root.querySelector('#fwReport');

  root.querySelector('#fwOpenRef')?.addEventListener('click', () => {
    if (typeof ctx.openLangRef === 'function') ctx.openLangRef();
    else toast('Mục Language Reference chưa được gắn.');
  });
  root.querySelector('#fwToggleCmp')?.addEventListener('click', () => {
    st.fwShowCmp = st.fwShowCmp === false;
    rerender();
  });
  root.querySelector('#fwToggleModel')?.addEventListener('click', () => {
    st.fwShowModel = !st.fwShowModel;
    rerender();
  });
  root.querySelector('#fwSayModel')?.addEventListener('click', () => {
    if (fw.modelB7) speak(fw.modelB7);
  });

  const bindInsertBtns = (scope) => {
    scope?.querySelectorAll('[data-fw-insert], [data-wp-insert]').forEach((btn) => {
      btn.onclick = () => {
        const w = btn.dataset.fwInsert || btn.dataset.wpInsert || '';
        if (ta && w) insertAtCursor(ta, w);
      };
    });
  };
  bindInsertBtns(root);

  root.querySelectorAll('[data-fw-lookup]').forEach((btn) => {
    btn.onclick = (ev) => {
      const phrase = (btn.dataset.fwLookup || '').trim();
      if (!phrase) return;
      if (/\s/.test(phrase) && typeof ctx.openDict === 'function') ctx.openDict(phrase);
      else openLookup(ev.currentTarget, phrase, { lesson: `Band 4–5 · Unit ${unit?.num ?? ''}: ${unit?.title || ''}` });
    };
  });

  const saveDraft = (text) => {
    clearTimeout(st.fwSaveT);
    st.fwSaveT = setTimeout(() => {
      updateMeta('band45', (m) => {
        const base = m || {};
        const fwAll = base.fw || {};
        const prev = fwAll[unitId] || {};
        const { used } = unitVocabMatches(text, unit, fw.recommendedWords || []);
        return {
          ...base,
          fw: { ...fwAll, [unitId]: { ...prev, text, words: wordsOf(text).length, usedCount: used.length, ts: Date.now() } },
        };
      }, {});
    }, 350);
  };

  let vocT = 0;
  if (ta) {
    ta.oninput = () => {
      if (!st.fwDrafts || typeof st.fwDrafts !== 'object') st.fwDrafts = {};
      st.fwDrafts[unitId] = ta.value;
      const wc = wordsOf(ta.value).length;
      const { used } = unitVocabMatches(ta.value, unit, fw.recommendedWords || []);
      const ok = wc >= minW && used.length >= vGoalMin;
      if (wcEl) {
        wcEl.textContent = `${wc}/${minW} từ`;
        wcEl.style.color = wc >= minW ? 'var(--green)' : 'var(--muted)';
      }
      if (vcEl) {
        vcEl.textContent = `· ${used.length}/${vGoalMin} từ Unit`;
        vcEl.style.color = used.length >= vGoalMin ? 'var(--green)' : 'var(--muted)';
      }
      if (subBtn) {
        subBtn.disabled = !ok;
        subBtn.textContent = ok
          ? `✅ Hoàn thành Viết tự do (${wc} từ · ${used.length} từ Unit)`
          : `🔒 Cần ≥ ${minW} từ (${wc}/${minW}) & ≥ ${vGoalMin} từ Unit (${used.length}/${vGoalMin})`;
      }
      clearTimeout(vocT);
      vocT = setTimeout(() => {
        if (vocEl) {
          vocEl.innerHTML = vocabCounterHTML(ta.value, unit, vGoalMin, fw.recommendedWords || []);
          bindInsertBtns(vocEl);
        }
        root.querySelectorAll('[data-fw-insert]').forEach((btn) => {
          const hit = !!matchWord(ta.value, { word: btn.dataset.fwInsert });
          btn.parentElement?.classList.toggle('ok', hit);
          btn.textContent = `${hit ? '✓ ' : '+ '}${btn.dataset.fwInsert}`;
        });
      }, 220);
      saveDraft(ta.value);
    };
  }

  root.querySelector('#fwAnalyze')?.addEventListener('click', () => {
    const text = (ta?.value || '').trim();
    if (wordsOf(text).length < 12) { toast('Hãy viết ít nhất 12 từ để phân tích 4 tiêu chí nhé!'); return; }
    const { used } = unitVocabMatches(text, unit, fw.recommendedWords || []);
    if (repEl) {
      repEl.innerHTML = qualityReportHTML(text, {
        mode: 'paragraph', minWords: minW, targetBand: '7.0+', matchedWords: used.map((c) => c.word),
      });
    }
  });

  root.querySelector('#fwGemini')?.addEventListener('click', () => {
    const text = (ta?.value || '').trim();
    if (wordsOf(text).length < 15) { toast('Hãy viết ít nhất 15 từ trước khi gửi chấm Gemini nhé!'); return; }
    openGeminiGrader({
      task: 'IELTS Paragraph / Free Writing',
      type: fw.title || 'Viết tự do (PEEL)',
      level: 'Band 7.0+',
      prompt: fw.prompt || '',
      text,
    }, toast);
  });

  subBtn?.addEventListener('click', async () => {
    const text = (ta?.value || '').trim();
    const wc = wordsOf(text).length;
    const { used } = unitVocabMatches(text, unit, fw.recommendedWords || []);
    if (wc < minW || used.length < vGoalMin) {
      toast(`Cần tối thiểu ${minW} từ và ${vGoalMin} từ vựng Unit.`);
      return;
    }
    subBtn.disabled = true;
    let firstClear = false;
    try {
      await updateMeta('band45', (m) => {
        const base = m || {};
        const fwAll = base.fw || {};
        firstClear = !fwAll[unitId]?.done;
        return {
          ...base,
          fw: { ...fwAll, [unitId]: { text, words: wc, usedCount: used.length, done: true, ts: Date.now() } },
        };
      }, {});
      if (prog && typeof prog === 'object') {
        prog.fw = { ...(prog.fw || {}), [unitId]: { text, words: wc, usedCount: used.length, done: true, ts: Date.now() } };
      }
      if (typeof ctx.onWritingSubmit === 'function') {
        const msg = await ctx.onWritingSubmit({
          unitId,
          title: `Band 4–5 · Unit ${unit?.num ?? ''}: ${fw.title || 'Viết tự do (PEEL)'}`,
          task: 'free',
          prompt: fw.prompt || '',
          text,
          words: wc,
          isFree: true,
          firstClear,
        });
        toast(msg || '✅ Đã hoàn thành bài Viết tự do & ghi nhận EXP!', 3400);
      } else {
        toast('✅ Đã lưu bài Viết tự do của bạn!', 2800);
      }
      rerender();
    } catch {
      toast('Không lưu được bài Viết tự do, vui lòng thử lại.');
      subBtn.disabled = false;
    }
  });
}

/* ---- 3. Hộp nâng cấp Band 5 → Band 7.5 cho bài viết chính ---- */
/**
 * Render bảng đối chiếu nâng cấp Band 5 → Band 7.5 + bài mẫu Band 7.5 có highlight.
 */
export function renderBand7UpgradeBoxHTML(primaryUpgrade, showB7 = false, activeHl = null) {
  if (!primaryUpgrade) return '';
  const upgrades = Array.isArray(primaryUpgrade.upgrades) ? primaryUpgrade.upgrades : [];
  const model = primaryUpgrade.band7Model;
  const activeKey = activeHl?.key || '';
  return `
  <section class="card" style="margin-top:12px;border-color:color-mix(in srgb,var(--purple-tx) 28%,transparent)">
    <div class="row" style="gap:8px;align-items:center;margin-bottom:${showB7 ? '10px' : '0'}">
      <div class="grow">
        <b style="font-size:.95rem">🚀 ${wrapSmart(primaryUpgrade.title || 'Nâng cấp Band 5 → Band 7.5')}</b>
        <div class="muted small">So sánh từng câu theo 4 tiêu chí + bài mẫu Band 7.5 có highlight (xem mẫu: 0 EXP)</div>
      </div>
      <button type="button" class="btn" id="b45B7Toggle" style="min-height:32px;padding:3px 10px;font-size:.82rem">${showB7 ? 'Ẩn Band 7.5' : 'Xem Band 7.5'}</button>
    </div>

    ${showB7 ? `
      ${upgrades.length ? `
      <div style="overflow-x:auto;margin-bottom:10px">
        <table class="sprint-table">
          <thead><tr><th style="width:62px">Tiêu chí</th><th>Band 5 (Cơ bản)</th><th>Band 7.5 (Nâng cấp)</th></tr></thead>
          <tbody>
            ${upgrades.map((u) => {
              const tagCls = CRIT_COLOR[String(u.criterion || '').toUpperCase()] || 'blue';
              return `<tr>
                <td><span class="tag ${tagCls}">${esc(u.criterion || 'LR')}</span></td>
                <td class="muted">${wrapEnglish(u.b5 || '')}</td>
                <td>${wrapEnglish(u.b7 || '')}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>` : ''}

      ${model?.paragraphs?.length ? `
      <div class="b45-model">
        <div class="small muted"><b>Bài mẫu Band 7.5 đầy đủ</b> (~${model.wordCount || 0} từ) · Chạm cụm tô vàng để đọc giải thích nâng Band.</div>
        ${model.paragraphs.map((p, pi) => `
          <div class="b45-mpara">
            <div class="b45-mrole">${esc(p.role || `Đoạn ${pi + 1}`)}</div>
            <p>${highlightParagraphHTML(p, pi, activeKey, 'data-b7-hl')}</p>
          </div>`).join('')}
        ${activeHl ? `
          <div class="callout blue" style="margin:6px 0 0">
            <div class="ci">✨</div>
            <div class="grow small"><b>"${esc(activeHl.phrase)}"</b>: ${wrapSmart(activeHl.note)}
              <div><button type="button" class="btn b45-hl-dict" id="b7HlDict">🔍 Tra cụm này</button></div>
            </div>
          </div>` : ''}
      </div>` : ''}
    ` : ''}
  </section>`;
}

/**
 * Gắn sự kiện tùy chọn cho hộp nâng cấp Band 7.5 trong màn hình bài viết chính.
 */
export function bindBand7UpgradeBox(el, unit, state, ctx = {}) {
  const st = state && typeof state === 'object' ? state : {};
  const rerender = () => ctx.rerender?.();
  el?.querySelector('#b45B7Toggle')?.addEventListener('click', () => {
    st.showB7 = !st.showB7;
    st.b7Highlight = null;
    rerender();
  });
  el?.querySelectorAll('[data-b7-hl]').forEach((btn) => {
    btn.onclick = () => {
      st.b7Highlight = { key: btn.dataset.b7Hl, phrase: btn.dataset.hlPhrase, note: btn.dataset.hlNote };
      rerender();
    };
  });
  el?.querySelector('#b7HlDict')?.addEventListener('click', (ev) => {
    const phrase = String(st.b7Highlight?.phrase || '').trim();
    if (!phrase) return;
    if (/\s/.test(phrase) && typeof ctx.openDict === 'function') ctx.openDict(phrase);
    else openLookup(ev.currentTarget, phrase, { lesson: `Band 4–5 · Unit ${unit?.num ?? ''}: ${unit?.title || ''}` });
  });
}

/* ---- 4. Task song hành (Task 1 hoặc Task 2 companion studio) ---- */
/**
 * Render studio viết đầy đủ cho bài Task song hành (Task 1 hoặc Task 2).
 */
export function renderCompanionWritingHTML(unit, wcomp, prog, state) {
  if (!wcomp) {
    return `<div class="b45-wcomp-root" data-wcomp-root="1">
      <div class="card center" style="padding:20px 14px">
        <div style="font-size:2rem;line-height:1">📝</div>
        <b style="display:block;margin-top:8px">Unit ${esc(unit?.num ?? '')} chưa có bài viết song hành</b>
      </div>
    </div>`;
  }
  const st = state && typeof state === 'object' ? state : {};
  const unitId = unit?.id || 'u00';
  const saved = prog?.wcomp?.[unitId];
  const txt = typeof st.wcDrafts?.[unitId] === 'string' ? st.wcDrafts[unitId] : (saved?.text || '');
  const checks = new Set(Array.isArray(st.wcChecksByUnit?.[unitId]) ? st.wcChecksByUnit[unitId] : (saved?.checks || []));
  const isTask1 = wcomp.task === 'task1';
  const minW = wcomp.minWords || (isTask1 ? 150 : 250);
  const wc = wordsOf(txt).length;
  const enough = wc >= minW;
  const label = isTask1 ? 'Task 1' : 'Task 2';
  const outlineDone = prog?.done?.[unitId]?.wcompOutline || prog?.wcompOutline?.[unitId];
  const outlineLen = Array.isArray(wcomp.outlineExercises) ? wcomp.outlineExercises.length : 0;
  const showModel = !!st.wcShowModel;
  const activeHl = st.wcHighlight || null;

  return `
  <div class="b45-wcomp-root" data-wcomp-root="1">
    <!-- Bước 1: Đề bài & Phân tích -->
    <section class="card">
      <div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">
        <span class="tag ${isTask1 ? 'blue' : 'purple'}">${label} · ≥${minW} từ · ${wcomp.timeMins || (isTask1 ? 20 : 40)} phút</span>
        <span class="tag green">Band 7.0+ Song hành</span>
        <span class="grow"></span>
        <span class="muted small">Bước 1/${outlineLen ? 4 : 3} · Phân tích đề</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:.98rem">${isTask1 ? '📊' : '📝'} ${wrapSmart(wcomp.title || `${label} Song hành`)}</h3>
      <div class="b45-prompt">${wrapEnglish(wcomp.prompt || '')}</div>
      ${wcomp.visual?.chart ? chartSVG(wcomp.visual.chart) : ''}
      ${wcomp.visual?.table ? tableHTML(wcomp.visual.table) : ''}
      ${wcomp.visual?.diagramSteps ? diagramStepsHTML(wcomp.visual.diagramSteps) : ''}
      ${(wcomp.analysis || []).length ? `
        <div class="b45-analysis">
          ${wcomp.analysis.map((a) => `
            <div class="b45-astep">
              <b>${wrapSmart(a.label)}</b>
              <div class="small">${wrapSmart(a.detail)}</div>
            </div>`).join('')}
        </div>` : ''}
    </section>

    <!-- Bước 2: Dàn bài tương tác -->
    ${outlineLen ? `
    <div class="sprint-qlist" style="margin-bottom:12px">
      <button type="button" class="sprint-qcard ${outlineDone?.pass ? 'done' : ''}" id="wcRunOutline">
        <span style="font-size:1.35rem;flex:none">🧩</span>
        <div class="grow" style="min-width:0">
          <div style="font-weight:700;font-size:.94rem">Bước 2/4 · Dàn bài tương tác (${outlineLen} câu)</div>
          <div class="muted" style="font-size:.78rem;margin-top:1px">Luận điểm · Phân loại ý · Hedging &amp; Collocation chuẩn Band 7.0+</div>
        </div>
        <span class="tag ${outlineDone?.pass ? 'green' : 'blue'}" style="flex:none">${outlineDone ? `${outlineDone.best}/${outlineDone.total}` : `${outlineLen} câu`}</span>
      </button>
    </div>` : ''}

    <!-- Bước 3: Bài mẫu có highlight -->
    ${wcomp.modelAnswer?.paragraphs?.length ? `
    <section class="card">
      <div class="row" style="margin-bottom:${showModel ? '8px' : '0'}">
        <div class="grow">
          <b style="font-size:.95rem">🌟 Bước ${outlineLen ? '3/4' : '2/3'} · Bài mẫu Band 7.5 có highlight</b>
          <div class="muted small">Khoảng ${wcomp.modelAnswer.wordCount || minW} từ · Chạm cụm tô vàng để đọc ghi chú nâng Band (0 EXP)</div>
        </div>
        <button type="button" class="btn" id="wcToggleModel" style="min-height:32px;padding:3px 10px;font-size:.82rem">${showModel ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}</button>
      </div>
      ${showModel ? `
        <div class="b45-model">
          ${wcomp.modelAnswer.paragraphs.map((p, pi) => `
            <div class="b45-mpara">
              <div class="b45-mrole">${esc(p.role || `Đoạn ${pi + 1}`)}</div>
              <p>${highlightParagraphHTML(p, pi, activeHl?.key || '', 'data-wc-hl')}</p>
            </div>`).join('')}
          ${activeHl ? `
            <div class="callout blue" style="margin:8px 0 0">
              <div class="ci">✨</div>
              <div class="grow small"><b>"${esc(activeHl.phrase)}"</b>: ${wrapSmart(activeHl.note)}
                <div><button type="button" class="btn b45-hl-dict" id="wcHlDict">🔍 Tra cụm này</button></div>
              </div>
            </div>` : `<div class="muted small" style="margin-top:6px">👆 Chạm cụm tô vàng để đọc ghi chú, hoặc chạm từ tiếng Anh bất kỳ để tra từ điển.</div>`}
        </div>` : ''}
    </section>` : ''}

    <!-- Bước 4: Tự viết + Phân tích 4 tiêu chí + Gemini + Checklist -->
    <section class="card">
      <div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">
        <b style="font-size:.95rem">📝 Bước ${outlineLen ? '4/4' : '3/3'} · Tự viết &amp; Tự kiểm tra (${label})</b>
        <span class="grow"></span>
        <button type="button" class="btn" id="wcOpenRef" style="min-height:28px;padding:2px 9px;font-size:.78rem">📖 Language Reference</button>
      </div>
      <textarea id="wcDraft" style="font-family:var(--serif);font-size:1rem;min-height:185px;line-height:1.65" placeholder="Viết bài ${label} của bạn tại đây (tối thiểu ${minW} từ, chia đoạn bằng dòng trống)...">${esc(txt)}</textarea>
      <div id="wcVocab" class="vp-wvocab">${vocabCounterHTML(txt, unit, 5)}</div>
      <div class="row small" style="margin-top:6px;gap:8px;flex-wrap:wrap;align-items:center">
        <span id="wcWc" style="font-weight:700;color:${enough ? 'var(--green)' : 'var(--muted)'}">${wc}/${minW} từ</span>
        <span class="muted">· Tự lưu nháp</span>
        <span class="grow"></span>
        <button type="button" class="btn" id="wcAnalyze" style="min-height:32px;padding:3px 10px;font-size:.8rem">📊 Phân tích 4 tiêu chí (Band 7.0+)</button>
        <button type="button" class="btn" id="wcGemini" style="min-height:32px;padding:3px 10px;font-size:.8rem">✨ Chấm AI Gemini (Band 7.0+)</button>
      </div>
      <div id="wcReport"></div>

      ${(wcomp.checklist || []).length ? `
        <div class="b45-ckbox">
          <div class="small" style="font-weight:700;margin-bottom:6px">✅ Checklist tự kiểm tra chuẩn Band 7.0+:</div>
          ${wcomp.checklist.map((c, ci) => `
            <label class="b45-ckitem">
              <input type="checkbox" data-wcomp-ck="${ci}" ${checks.has(ci) ? 'checked' : ''}>
              <span class="small">${wrapSmart(c)}</span>
            </label>`).join('')}
        </div>` : ''}

      <button type="button" class="btn primary block" id="wcSubmit" style="margin-top:10px" ${enough ? '' : 'disabled'}>
        ${enough ? `✅ Nộp bài ${label} (${wc} từ) & Lưu vào Nhật ký Viết` : `🔒 Viết đủ ${minW} từ để nộp bài (${wc}/${minW})`}
      </button>
    </section>
  </div>`;
}

/**
 * Gắn sự kiện tương tác cho Task song hành (Task 1 / Task 2).
 */
export function bindCompanionWriting(el, unit, wcomp, prog, state, ctx = {}) {
  const root = el?.querySelector?.('[data-wcomp-root="1"]') || el;
  if (!wcomp || !root) return;
  const st = state && typeof state === 'object' ? state : {};
  const unitId = unit?.id || 'u00';
  const isTask1 = wcomp.task === 'task1';
  const minW = wcomp.minWords || (isTask1 ? 150 : 250);
  const label = isTask1 ? 'Task 1' : 'Task 2';

  const rerender = () => {
    if (typeof ctx.rerender === 'function') {
      ctx.rerender();
      return;
    }
    const cur = el.querySelector('[data-wcomp-root="1"]');
    if (!cur) return;
    cur.outerHTML = renderCompanionWritingHTML(unit, wcomp, prog, st);
    bindCompanionWriting(el, unit, wcomp, prog, st, ctx);
  };

  root.querySelector('#wcRunOutline')?.addEventListener('click', () => {
    if (typeof ctx.startCompOutline === 'function') ctx.startCompOutline();
    else toast('Bài tập dàn bài chưa được gắn.');
  });
  root.querySelector('#wcToggleModel')?.addEventListener('click', () => {
    st.wcShowModel = !st.wcShowModel;
    st.wcHighlight = null;
    rerender();
  });
  root.querySelectorAll('[data-wc-hl]').forEach((btn) => {
    btn.onclick = () => {
      st.wcHighlight = { key: btn.dataset.wcHl, phrase: btn.dataset.hlPhrase, note: btn.dataset.hlNote };
      rerender();
    };
  });
  root.querySelector('#wcHlDict')?.addEventListener('click', (ev) => {
    const phrase = String(st.wcHighlight?.phrase || '').trim();
    if (!phrase) return;
    if (/\s/.test(phrase) && typeof ctx.openDict === 'function') ctx.openDict(phrase);
    else openLookup(ev.currentTarget, phrase, { lesson: `Band 4–5 · Unit ${unit?.num ?? ''}: ${unit?.title || ''}` });
  });
  root.querySelector('#wcOpenRef')?.addEventListener('click', () => {
    if (typeof ctx.openLangRef === 'function') ctx.openLangRef();
    else toast('Mục Language Reference chưa được gắn.');
  });

  const ta = root.querySelector('#wcDraft');
  const wcEl = root.querySelector('#wcWc');
  const vocEl = root.querySelector('#wcVocab');
  const subBtn = root.querySelector('#wcSubmit');
  const repEl = root.querySelector('#wcReport');

  const getChecks = () => [...root.querySelectorAll('[data-wcomp-ck]:checked')].map((x) => Number(x.dataset.wcompCk));
  const saveDraft = () => {
    clearTimeout(st.wcSaveT);
    const text = ta?.value || '';
    const checks = getChecks();
    if (!st.wcDrafts || typeof st.wcDrafts !== 'object') st.wcDrafts = {};
    if (!st.wcChecksByUnit || typeof st.wcChecksByUnit !== 'object') st.wcChecksByUnit = {};
    st.wcDrafts[unitId] = text;
    st.wcChecksByUnit[unitId] = checks;
    st.wcSaveT = setTimeout(() => {
      updateMeta('band45', (m) => {
        const base = m || {};
        return {
          ...base,
          wcomp: { ...(base.wcomp || {}), [unitId]: { text, checks, ts: Date.now() } },
        };
      }, {});
    }, 350);
  };

  const bindInsertBtns = (scope) => {
    scope?.querySelectorAll('[data-wp-insert]').forEach((btn) => {
      btn.onclick = () => {
        if (ta && btn.dataset.wpInsert) insertAtCursor(ta, btn.dataset.wpInsert);
      };
    });
  };
  bindInsertBtns(root);

  let vocT = 0;
  if (ta) {
    ta.oninput = () => {
      const wc = wordsOf(ta.value).length;
      const ok = wc >= minW;
      if (wcEl) {
        wcEl.textContent = `${wc}/${minW} từ`;
        wcEl.style.color = ok ? 'var(--green)' : 'var(--muted)';
      }
      if (subBtn) {
        subBtn.disabled = !ok;
        subBtn.textContent = ok
          ? `✅ Nộp bài ${label} (${wc} từ) & Lưu vào Nhật ký Viết`
          : `🔒 Viết đủ ${minW} từ để nộp bài (${wc}/${minW})`;
      }
      clearTimeout(vocT);
      vocT = setTimeout(() => {
        if (vocEl) {
          vocEl.innerHTML = vocabCounterHTML(ta.value, unit, 5);
          bindInsertBtns(vocEl);
        }
      }, 240);
      saveDraft();
    };
  }
  root.querySelectorAll('[data-wcomp-ck]').forEach((cb) => { cb.onchange = saveDraft; });

  root.querySelector('#wcAnalyze')?.addEventListener('click', () => {
    const text = (ta?.value || '').trim();
    if (wordsOf(text).length < 15) { toast('Hãy viết ít nhất 15 từ để phân tích 4 tiêu chí nhé!'); return; }
    const { used } = unitVocabMatches(text, unit);
    if (repEl) {
      repEl.innerHTML = qualityReportHTML(text, {
        mode: 'essay', minWords: minW, task: wcomp.task, targetBand: '7.0+', matchedWords: used.map((c) => c.word),
      });
    }
  });

  root.querySelector('#wcGemini')?.addEventListener('click', () => {
    const text = (ta?.value || '').trim();
    if (wordsOf(text).length < 20) { toast('Hãy viết ít nhất 20 từ trước khi gửi chấm Gemini nhé!'); return; }
    openGeminiGrader({
      task: label,
      type: wcomp.title || label,
      level: 'Band 7.0+',
      prompt: wcomp.prompt || '',
      text,
    }, toast);
  });

  subBtn?.addEventListener('click', async () => {
    const text = (ta?.value || '').trim();
    const wc = wordsOf(text).length;
    if (wc < minW) { toast(`Cần tối thiểu ${minW} từ để nộp bài ${label}.`); return; }
    subBtn.disabled = true;
    let firstClear = false;
    try {
      await updateMeta('band45', (m) => {
        const base = m || {};
        const wcompAll = base.wcomp || {};
        firstClear = !wcompAll[unitId]?.submitted;
        return {
          ...base,
          wcomp: { ...wcompAll, [unitId]: { text, checks: getChecks(), submitted: true, ts: Date.now() } },
        };
      }, {});
      if (typeof ctx.onWritingSubmit === 'function') {
        const msg = await ctx.onWritingSubmit({
          unitId,
          title: `Band 4–5 · Unit ${unit?.num ?? ''}: ${wcomp.title || label}`,
          task: wcomp.task,
          prompt: wcomp.prompt || '',
          text,
          words: wc,
          isCompanion: true,
          firstClear,
        });
        toast(msg || `✅ Đã lưu bài ${label} & ghi nhận EXP Viết!`, 3400);
      } else {
        toast(`✅ Đã lưu bài ${label} của bạn!`, 2800);
      }
    } catch {
      toast('Không lưu được bài viết, vui lòng thử lại.');
    }
    subBtn.disabled = false;
  });
}
