// Xưởng Lập Câu 3 Tầng (Sentence Lab · Band 7.0+) cho Ôn Tập Trung Band 4–5 (Phase 41B).
// 3 tầng: Câu đơn (POS & Collocation) → Câu ghép/phức → Band 7.0+ Sắc thái, Hedging & Cảm xúc.
// Tự kiểm tra bằng analyzeWriting (write-check.js); thưởng EXP chỉ khi vượt Tầng 3 lần đầu (0 EXP khi xem mẫu).
import { esc, wordsOf, toast } from './utils.js';
import { updateMeta } from './db.js';
import { speak } from './speech.js';
import { analyzeWriting, qualityReportHTML } from './write-check.js';
import { matchWord, posVi } from './b45-vocab-path.js';
import { wrapEnglish, wrapSmart } from './b45-lookup.js';
import { openLookup } from './tap-lookup.js';

const POS_STYLE = {
  n: 'background:var(--blue-bg);color:var(--blue-tx);border:1px solid color-mix(in srgb,var(--blue) 35%,transparent)',
  v: 'background:var(--green-bg);color:var(--green);border:1px solid color-mix(in srgb,var(--green) 35%,transparent)',
  adj: 'background:var(--purple-bg);color:var(--purple-tx);border:1px solid color-mix(in srgb,var(--purple-tx) 30%,transparent)',
  adv: 'background:var(--yellow-bg);color:var(--yellow-tx);border:1px solid color-mix(in srgb,var(--yellow-tx) 35%,transparent)',
  prep: 'background:var(--gray-bg);color:var(--text);border:1px solid var(--line-2)',
  conj: 'background:var(--red-bg);color:var(--red);border:1px solid color-mix(in srgb,var(--red) 30%,transparent)',
};

const LV_SHORT = {
  1: 'Tầng 1 · Câu đơn',
  2: 'Tầng 2 · Câu ghép/phức',
  3: 'Tầng 3 · Band 7.0+',
};

function ensureState(state) {
  if (!state || typeof state !== 'object') return { slIdx: 0, slLv: 1, showModel: false, showSpotlights: false, draft: {}, reports: {} };
  if (typeof state.slIdx !== 'number') state.slIdx = 0;
  if (typeof state.slLv !== 'number') state.slLv = 1;
  if (typeof state.showModel !== 'boolean') state.showModel = false;
  if (typeof state.showSpotlights !== 'boolean') state.showSpotlights = false;
  if (!state.draft || typeof state.draft !== 'object') state.draft = {};
  if (!state.reports || typeof state.reports !== 'object') state.reports = {};
  return state;
}

function posChipStyle(pos) {
  const key = String(pos || '').toLowerCase().trim().split(/[\s/[(]/)[0];
  return POS_STYLE[key] || POS_STYLE.prep;
}

function insertToken(raw) {
  const first = String(raw || '').split(/\s*\/\s*/)[0].trim();
  return first || String(raw || '').trim();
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

function matchedUnitWords(text, unit, sl) {
  const vCards = unit?.lesson?.vocabulary?.cards || [];
  const used = vCards.filter((c) => matchWord(text, c));
  const usedLabels = used.map((c) => c.word);
  if (!used.length && Array.isArray(sl?.seedWords) && sl.seedWords.length) {
    const fallback = sl.seedWords.filter((w) => matchWord(text, { word: w }));
    return { used: fallback.map((w) => ({ word: w, meaning: '' })), matchedWords: fallback };
  }
  return { used, matchedWords: usedLabels };
}

function draftKeyOf(unitId, slId, lvNum) {
  return `${unitId}:${slId}:${lvNum}`;
}

function getDraftText(state, unitId, slId, lvNum) {
  return String(state.draft?.[draftKeyOf(unitId, slId, lvNum)] || '');
}

function setDraftText(state, unitId, slId, lvNum, val) {
  state.draft[draftKeyOf(unitId, slId, lvNum)] = val;
}

function unlockedMaxLv(prog, unitId, slId) {
  const rec = prog?.slab?.[unitId]?.[slId];
  if (rec?.passed) return 3;
  return Math.max(1, Math.min(3, Number(rec?.maxLv) || 1));
}

function unitVocabSummaryHTML(text, unit, sl) {
  const { used } = matchedUnitWords(text, unit, sl);
  const seeds = Array.isArray(sl?.seedWords) ? sl.seedWords : [];
  const unusedSeeds = seeds.filter((w) => !matchWord(text, { word: w }));
  return `
    <div class="small">
      <b>🧠 Từ vựng Unit ${esc(unit?.num ?? '')} đã dùng: <span style="color:${used.length ? 'var(--green)' : 'var(--blue-tx)'}">${used.length}</span></b>
      ${seeds.length ? '<span class="muted"> · chạm từ gợi ý để chèn nhanh</span>' : ''}
    </div>
    ${used.length ? `<div class="vp-fam" style="margin-top:5px">${used.slice(0, 10).map((c) => `<span class="b45-pill ok">✓ ${wrapEnglish(c.word)}</span>`).join('')}</div>` : ''}
    ${unusedSeeds.length ? `<div class="vp-fam" style="margin-top:5px"><span class="muted small">Gợi ý Unit:</span> ${unusedSeeds.map((w) => `<button type="button" class="b45-pill" style="cursor:pointer" data-sl-insert="${esc(insertToken(w))}" title="Chèn '${esc(w)}' vào câu">+ ${esc(w)}</button>`).join('')}</div>` : ''}`;
}

function spotlightsHTML(spotlights, isOpen) {
  if (!Array.isArray(spotlights) || !spotlights.length) return '';
  return `
  <section class="card" style="margin-top:10px">
    <div class="row" style="gap:8px;align-items:center">
      <div class="grow">
        <b style="font-size:.94rem">📘 Điểm nóng Collocation &amp; Ngữ pháp từ sách</b>
        <div class="muted small">${spotlights.length} chuyên đề rút trích từ SB/WB (giới từ, collocation, lỗi hay nhầm)</div>
      </div>
      <button type="button" class="btn" id="slToggleSpot" style="min-height:32px;padding:3px 10px;font-size:.82rem">${isOpen ? 'Thu gọn' : 'Xem ghi chú'}</button>
    </div>
    ${isOpen ? spotlights.map((sp) => `
      <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">
        <div style="font-weight:700;font-size:.88rem;color:var(--blue-tx);margin-bottom:6px">${wrapSmart(sp.title)}</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${(sp.items || []).map((it) => `
            <div class="b45-rule" style="padding:8px 10px">
              <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                <b style="font-size:.88rem">${wrapEnglish(it.phrase)}</b>
                ${it.pos ? `<span class="tag blue" style="font-size:.7rem">${esc(it.pos)}</span>` : ''}
                <span class="grow"></span>
                ${it.ex ? `<button type="button" class="btn" data-sl-say="${esc(it.ex)}" aria-label="Nghe ví dụ" style="min-height:26px;padding:1px 7px;font-size:.76rem">🔊</button>` : ''}
              </div>
              <div class="small muted" style="margin-top:2px">${wrapSmart(it.vi)}</div>
              ${it.ex ? `<div class="small" style="margin-top:4px;font-family:var(--serif)">${wrapEnglish(it.ex)}</div>` : ''}
            </div>`).join('')}
        </div>
      </div>`).join('') : ''}
  </section>`;
}

/**
 * Render giao diện Xưởng Lập Câu 3 Tầng (Sentence Lab).
 * @param {object} unit Dữ liệu Unit Band 4–5
 * @param {object} proData Dữ liệu *-pro.json của Unit
 * @param {object} prog Tiến độ meta['band45']
 * @param {object} state Trạng thái UI có thể biến đổi: { slIdx, slLv, showModel, showSpotlights, draft, reports }
 */
export function renderSentenceLabHTML(unit, proData, prog, state) {
  const st = ensureState(state);
  const sets = Array.isArray(proData?.sentenceLab) ? proData.sentenceLab : [];
  if (!sets.length) {
    return `<div class="b45-slab-root" data-slab-root="1">
      <div class="card center" style="padding:20px 14px">
        <div style="font-size:2rem;line-height:1">🧱</div>
        <b style="display:block;margin-top:8px">Unit ${esc(unit?.num ?? '')} chưa có Xưởng Lập Câu</b>
        <div class="muted small" style="margin-top:4px">Hãy chuyển sang tab Task 1 / Task 2 để luyện viết bài chính của Unit.</div>
      </div>
    </div>`;
  }

  const idx = Math.max(0, Math.min(sets.length - 1, st.slIdx));
  st.slIdx = idx;
  const sl = sets[idx];
  const levels = Array.isArray(sl.levels) ? sl.levels : [];
  const unitId = unit?.id || 'u00';
  const slabProg = prog?.slab?.[unitId] || {};
  const maxUnlock = unlockedMaxLv(prog, unitId, sl.id);
  const doneCount = sets.filter((s) => slabProg[s.id]?.passed).length;

  let curLvNum = Math.max(1, Math.min(3, st.slLv));
  if (curLvNum > maxUnlock) curLvNum = maxUnlock;
  st.slLv = curLvNum;
  const lv = levels.find((x) => Number(x.lv) === curLvNum) || levels[0];
  if (!lv) return `<div class="b45-slab-root" data-slab-root="1"><div class="card">Dữ liệu tầng câu chưa đầy đủ.</div></div>`;

  const lvNum = Number(lv.lv) || 1;
  const txt = getDraftText(st, unitId, sl.id, lvNum);
  const wc = wordsOf(txt).length;
  const minW = lv.minWords || (lvNum === 1 ? 10 : lvNum === 2 ? 15 : 20);
  const enough = wc >= minW;
  const rec = slabProg[sl.id];
  const isSetPassed = !!rec?.passed;
  const reportKey = draftKeyOf(unitId, sl.id, lvNum);
  const lastRes = st.reports?.[reportKey] || null;
  const modelText = lv.band75 || lv.model || '';
  const hasModel = !!(modelText || lv.band5);
  const { matchedWords } = matchedUnitWords(txt, unit, sl);

  return `
  <div class="b45-slab-root" data-slab-root="1">
    <!-- Header + nút mở Language Reference -->
    <section class="card">
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <div class="grow" style="min-width:190px">
          <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
            <b style="font-size:.98rem">🧱 Xưởng Lập Câu · 3 Tầng (Band 7.0+)</b>
            <span class="tag ${doneCount === sets.length ? 'green' : 'blue'}">${doneCount}/${sets.length} bộ đạt</span>
          </div>
          <div class="muted small" style="margin-top:2px">Lắp ghép từ loại (POS) → câu đơn → câu phức → câu sắc thái &amp; hedging. Vượt Tầng 3 lần đầu mới nhận EXP (xem mẫu: 0 EXP).</div>
        </div>
        <button type="button" class="btn" id="slOpenRef" style="min-height:32px;padding:3px 10px;font-size:.8rem">📖 Language Reference</button>
      </div>

      <!-- Set switcher pills (sl1..sl4) -->
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">
        ${sets.map((s, i) => {
          const passed = !!slabProg[s.id]?.passed;
          const active = i === idx;
          return `<button type="button" class="btn ${active ? 'primary' : ''}" data-sl-idx="${i}" style="min-height:32px;padding:4px 10px;font-size:.8rem;${passed && !active ? 'background:var(--green-bg);color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,transparent)' : ''}">
            ${passed ? '✓ ' : ''}Bộ ${i + 1}
          </button>`;
        }).join('')}
      </div>
      <div class="small" style="margin-top:8px;font-weight:600;color:var(--text)">🎯 ${wrapSmart(sl.theme || `Bộ ${idx + 1}`)}</div>
    </section>

    <!-- POS Blueprint Strip -->
    <section class="card">
      <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
        <b style="font-size:.9rem">🧩 Khung Từ Loại (POS Blueprint)</b>
        <span class="muted small">· chạm thẻ để chèn tại vị trí con trỏ</span>
        <span class="grow"></span>
        ${sl.colloc ? `
          <span class="b45-pill ok" style="display:inline-flex;align-items:center;gap:4px">
            <button type="button" style="border:0;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:0" data-sl-insert="${esc(sl.colloc)}" title="Chèn collocation vào câu">${esc(sl.colloc)}</button>
            <button type="button" style="border:0;background:none;color:inherit;cursor:pointer;padding:0;line-height:1" data-sl-say="${esc(sl.colloc)}" aria-label="Nghe collocation">🔊</button>
          </span>` : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${(sl.posSlots || []).map((slot) => {
          const viPos = posVi(slot.pos);
          return `<button type="button" data-sl-insert="${esc(insertToken(slot.word))}" title="${esc(`${slot.pos}${viPos ? ` (${viPos})` : ''}: ${slot.vi || ''} — chạm để chèn`)}"
            style="${posChipStyle(slot.pos)};border-radius:10px;padding:6px 10px;cursor:pointer;text-align:left;font:inherit;display:inline-flex;flex-direction:column;gap:1px;min-width:96px">
            <span style="display:flex;align-items:center;gap:5px;font-size:.72rem;font-weight:800;letter-spacing:.02em">${esc(slot.pos)}${viPos ? ` <span style="font-weight:500;opacity:.82">· ${esc(viPos)}</span>` : ''}</span>
            <span style="font-size:.86rem;font-weight:700;color:var(--text)">${esc(slot.word)}</span>
            ${slot.vi ? `<span style="font-size:.71rem;color:var(--muted);line-height:1.25">${esc(slot.vi)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </section>

    <!-- 3-Level Stepper + Editor -->
    <section class="card">
      <div class="b45-tabs" style="margin-bottom:10px">
        ${levels.map((l) => {
          const num = Number(l.lv) || 1;
          const locked = num > maxUnlock;
          const cleared = (rec?.passed && num <= 3) || (Number(rec?.passedLv) >= num);
          const on = num === lvNum;
          return `<button type="button" class="${on ? 'on' : cleared ? 'done' : ''}" data-sl-lv="${num}" aria-disabled="${locked ? 'true' : 'false'}" style="${locked ? 'opacity:.55' : ''}">
            ${locked ? '🔒 ' : cleared ? '✓ ' : ''}${esc(LV_SHORT[num] || `Tầng ${num}`)}
          </button>`;
        }).join('')}
      </div>

      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
        <span class="tag ${lvNum === 3 ? 'purple' : lvNum === 2 ? 'blue' : 'green'}">${esc(lv.label || LV_SHORT[lvNum] || `Tầng ${lvNum}`)}</span>
        <span class="tag">≥ ${minW} từ</span>
        ${lvNum === 3 && isSetPassed ? '<span class="tag green">✓ Đã đạt Bộ này</span>' : ''}
      </div>

      <div class="b45-prompt">${wrapSmart(lv.promptVi || '')}</div>

      ${lv.formula ? `<div class="b45-rform" style="margin-bottom:8px">📐 <b>Công thức:</b> ${wrapEnglish(lv.formula)}</div>` : ''}

      <div class="row small" style="gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center">
        ${(lv.mustInclude || []).length ? `<span class="muted">Bắt buộc có:</span>${lv.mustInclude.map((m) => {
          const hit = txt.toLowerCase().includes(String(m).toLowerCase());
          return `<button type="button" class="b45-pill ${hit ? 'ok' : ''}" style="cursor:pointer" data-sl-insert="${esc(m)}" title="Chạm để chèn '${esc(m)}'">${hit ? '✓ ' : ''}${esc(m)}</button>`;
        }).join('')}` : ''}
        ${(lv.hedging || []).length ? `<span class="muted" style="margin-left:4px">Hedging:</span>${lv.hedging.map((h) => `<button type="button" class="b45-pill" style="cursor:pointer" data-sl-insert="${esc(h)}" title="Chạm để chèn hedging">${esc(h)}</button>`).join('')}` : ''}
      </div>

      ${lv.tips && lvNum < 3 ? `<div class="callout blue" style="margin-bottom:8px;padding:9px 11px"><span class="ci">💡</span><div class="small grow">${wrapSmart(lv.tips)}</div></div>` : ''}

      <textarea id="slInput" style="font-family:var(--serif);font-size:1rem;min-height:98px;line-height:1.6" placeholder="Tự viết ${lvNum === 1 ? '1 câu đơn chuẩn POS & collocation' : lvNum === 2 ? '1 câu ghép / câu phức mạch lạc' : '1 câu sắc thái sâu chuẩn Band 7.0+'} tại đây...">${esc(txt)}</textarea>

      <div id="slVocab" class="vp-wvocab">${unitVocabSummaryHTML(txt, unit, sl)}</div>

      <div class="row small" style="margin-top:8px;gap:8px;flex-wrap:wrap;align-items:center">
        <span id="slWc" style="font-weight:700;color:${enough ? 'var(--green)' : 'var(--muted)'}">${wc}/${minW} từ</span>
        <span class="grow"></span>
        <button type="button" class="btn" id="slToggleModel" style="min-height:32px;padding:3px 10px;font-size:.8rem" ${hasModel ? '' : 'disabled'}>${st.showModel ? 'Ẩn câu mẫu' : '👁️ Xem câu mẫu Band 7.0+'}</button>
        <button type="button" class="btn primary" id="slCheck" style="min-height:34px;padding:4px 12px;font-size:.82rem">🔍 Kiểm tra câu (Chuẩn Band 7.0+)</button>
      </div>

      <div id="slReport">${lastRes ? qualityReportHTML(txt, {
        mode: 'sentence', minWords: minW, expectedLevel: lvNum,
        mustInclude: lv.mustInclude || [], matchedWords,
        register: lv.register || 'academic', targetBand: lvNum >= 3 ? '7.0+' : lvNum === 2 ? '6.0+' : '5.5+',
      }) : ''}</div>

      ${lastRes?.passed ? (
        lvNum < 3
          ? `<div class="callout green" style="margin-top:8px;align-items:center;padding:10px 12px">
              <span class="ci">🎉</span>
              <div class="grow small"><b>Đạt Tầng ${lvNum}!</b> Đã mở khóa <b>${esc(LV_SHORT[lvNum + 1] || `Tầng ${lvNum + 1}`)}</b>.</div>
              <button type="button" class="btn primary" id="slNextLv" style="min-height:32px;padding:3px 12px;font-size:.82rem">Sang Tầng ${lvNum + 1} →</button>
            </div>`
          : `<div class="callout green" style="margin-top:8px;align-items:center;padding:10px 12px">
              <span class="ci">🏆</span>
              <div class="grow small"><b>Xuất sắc! Đã vượt Tầng 3 (Band 7.0+)</b> cho Bộ ${idx + 1}.</div>
              ${idx < sets.length - 1 ? `<button type="button" class="btn primary" id="slNextSet" style="min-height:32px;padding:3px 12px;font-size:.82rem">Bộ ${idx + 2} →</button>` : ''}
            </div>`
      ) : ''}

      ${st.showModel && hasModel ? `
        <div class="b45-model" style="margin-top:10px">
          <div class="small muted">📖 Tham khảo (xem mẫu không cộng EXP — hãy tự viết lại bằng ý của bạn):</div>
          ${lv.band5 ? `<div class="b45-rex bad" style="padding:8px 10px"><span style="flex:none;font-weight:700">B5</span><span class="grow">${wrapEnglish(lv.band5)}</span></div>` : ''}
          ${modelText ? `
            <div class="b45-mpara">
              <div class="row" style="align-items:center;gap:6px;margin-bottom:4px">
                <span class="b45-mrole">${lvNum === 3 ? 'Câu mẫu Band 7.5' : 'Câu mẫu chuẩn'}</span>
                <span class="grow"></span>
                <button type="button" class="btn" data-sl-say="${esc(modelText)}" style="min-height:26px;padding:1px 8px;font-size:.76rem">🔊 Nghe mẫu</button>
                <button type="button" class="btn" data-sl-lookup="${esc(insertToken(sl.colloc || lv.mustInclude?.[0] || ''))}" style="min-height:26px;padding:1px 8px;font-size:.76rem">🔍 Tra cụm</button>
              </div>
              <p>${wrapEnglish(modelText)}</p>
            </div>` : ''}
          ${lv.nuanceNote ? `<div class="callout blue" style="margin:2px 0 0;padding:8px 10px"><span class="ci">✨</span><div class="small grow">${wrapSmart(lv.nuanceNote)}</div></div>` : ''}
        </div>` : ''}
    </section>

    ${spotlightsHTML(proData?.wbSpotlights, st.showSpotlights)}
  </div>`;
}

/**
 * Gắn sự kiện tương tác cho Xưởng Lập Câu 3 Tầng.
 */
export function bindSentenceLab(el, unit, proData, prog, state, ctx = {}) {
  const st = ensureState(state);
  const root = el?.querySelector?.('[data-slab-root="1"]') || el;
  if (!root) return;
  const sets = Array.isArray(proData?.sentenceLab) ? proData.sentenceLab : [];
  if (!sets.length) return;

  const rerender = () => {
    if (typeof ctx.rerender === 'function') {
      ctx.rerender();
      return;
    }
    const cur = el.querySelector('[data-slab-root="1"]');
    if (!cur) return;
    cur.outerHTML = renderSentenceLabHTML(unit, proData, prog, st);
    bindSentenceLab(el, unit, proData, prog, st, ctx);
  };

  const idx = Math.max(0, Math.min(sets.length - 1, st.slIdx));
  const sl = sets[idx];
  const unitId = unit?.id || 'u00';
  const maxUnlock = unlockedMaxLv(prog, unitId, sl.id);
  const lvNum = Math.max(1, Math.min(maxUnlock, st.slLv));
  const levels = Array.isArray(sl.levels) ? sl.levels : [];
  const lv = levels.find((x) => Number(x.lv) === lvNum) || levels[0];
  if (!lv) return;
  const minW = lv.minWords || (lvNum === 1 ? 10 : lvNum === 2 ? 15 : 20);
  const ta = root.querySelector('#slInput');
  const wcEl = root.querySelector('#slWc');
  const vocEl = root.querySelector('#slVocab');
  const repEl = root.querySelector('#slReport');

  root.querySelector('#slOpenRef')?.addEventListener('click', () => {
    if (typeof ctx.openLangRef === 'function') ctx.openLangRef();
    else toast('Mục Language Reference chưa được gắn trong màn hình này.');
  });

  root.querySelectorAll('[data-sl-idx]').forEach((btn) => {
    btn.onclick = () => {
      const next = Number(btn.dataset.slIdx);
      if (Number.isNaN(next) || next === st.slIdx) return;
      st.slIdx = next;
      const nextSl = sets[next];
      st.slLv = Math.min(unlockedMaxLv(prog, unitId, nextSl.id), 1);
      st.showModel = false;
      rerender();
    };
  });

  root.querySelectorAll('[data-sl-lv]').forEach((btn) => {
    btn.onclick = () => {
      const want = Number(btn.dataset.slLv);
      if (want > maxUnlock) {
        toast(`🔒 Hãy vượt Tầng ${maxUnlock} trước để mở khóa Tầng ${want} nhé!`);
        return;
      }
      if (want === st.slLv) return;
      st.slLv = want;
      st.showModel = false;
      rerender();
    };
  });

  root.querySelectorAll('[data-sl-insert]').forEach((btn) => {
    btn.onclick = () => {
      const tok = btn.dataset.slInsert || '';
      if (!ta || !tok) return;
      insertAtCursor(ta, tok);
    };
  });

  root.querySelectorAll('[data-sl-say]').forEach((btn) => {
    btn.onclick = () => {
      const phrase = btn.dataset.slSay || '';
      if (phrase) speak(phrase);
    };
  });

  root.querySelectorAll('[data-sl-lookup]').forEach((btn) => {
    btn.onclick = (ev) => {
      const phrase = (btn.dataset.slLookup || '').trim();
      if (!phrase) return;
      if (/\s/.test(phrase) && typeof ctx.openDict === 'function') ctx.openDict(phrase);
      else openLookup(ev.currentTarget, phrase, { lesson: `Band 4–5 · Unit ${unit?.num ?? ''}: ${unit?.title || ''}` });
    };
  });

  root.querySelector('#slToggleModel')?.addEventListener('click', () => {
    st.showModel = !st.showModel;
    rerender();
  });

  root.querySelector('#slToggleSpot')?.addEventListener('click', () => {
    st.showSpotlights = !st.showSpotlights;
    rerender();
  });

  root.querySelector('#slNextLv')?.addEventListener('click', () => {
    st.slLv = Math.min(3, lvNum + 1);
    st.showModel = false;
    rerender();
  });

  root.querySelector('#slNextSet')?.addEventListener('click', () => {
    st.slIdx = Math.min(sets.length - 1, idx + 1);
    st.slLv = 1;
    st.showModel = false;
    rerender();
  });

  let vocT = 0;
  if (ta) {
    ta.oninput = () => {
      const key = draftKeyOf(unitId, sl.id, lvNum);
      setDraftText(st, unitId, sl.id, lvNum, ta.value);
      if (st.reports?.[key]) delete st.reports[key];
      const wc = wordsOf(ta.value).length;
      if (wcEl) {
        wcEl.textContent = `${wc}/${minW} từ`;
        wcEl.style.color = wc >= minW ? 'var(--green)' : 'var(--muted)';
      }
      clearTimeout(vocT);
      vocT = setTimeout(() => {
        if (vocEl) vocEl.innerHTML = unitVocabSummaryHTML(ta.value, unit, sl);
        vocEl?.querySelectorAll('[data-sl-insert]').forEach((b) => {
          b.onclick = () => insertAtCursor(ta, b.dataset.slInsert || '');
        });
      }, 200);
    };
  }

  root.querySelector('#slCheck')?.addEventListener('click', async () => {
    const text = (ta?.value || '').trim();
    setDraftText(st, unitId, sl.id, lvNum, ta?.value || '');
    const wc = wordsOf(text).length;
    if (wc < 4) {
      toast('Hãy viết ít nhất 4 từ để hệ thống phân tích câu nhé!');
      return;
    }
    const { matchedWords } = matchedUnitWords(text, unit, sl);
    const opts = {
      mode: 'sentence',
      minWords: minW,
      expectedLevel: lvNum,
      mustInclude: lv.mustInclude || [],
      matchedWords,
      register: lv.register || 'academic',
      targetBand: lvNum >= 3 ? '7.0+' : lvNum === 2 ? '6.0+' : '5.5+',
    };
    const res = analyzeWriting(text, opts);
    const key = draftKeyOf(unitId, sl.id, lvNum);
    st.reports[key] = res;

    if (res.passed) {
      let firstClear = false;
      try {
        const nextMeta = await updateMeta('band45', (m) => {
          const base = m || {};
          const slabAll = base.slab || {};
          const slabU = slabAll[unitId] || {};
          const cur = slabU[sl.id] || {};
          const wasPassed = !!cur.passed;
          const passedNow = lvNum >= 3 ? true : wasPassed;
          firstClear = lvNum >= 3 && !wasPassed;
          const nextMax = Math.max(Number(cur.maxLv) || 1, lvNum < 3 ? Math.min(3, lvNum + 1) : 3);
          const nextPassedLv = Math.max(Number(cur.passedLv) || 0, lvNum);
          return {
            ...base,
            slab: {
              ...slabAll,
              [unitId]: {
                ...slabU,
                [sl.id]: { maxLv: nextMax, passedLv: nextPassedLv, passed: passedNow, ts: Date.now() },
              },
            },
          };
        }, {});
        if (prog && typeof prog === 'object' && nextMeta?.slab) prog.slab = nextMeta.slab;
      } catch {
        toast('Không lưu được tiến độ Xưởng Lập Câu, hãy thử lại.');
      }
      if (firstClear && typeof ctx.onProReward === 'function') {
        try {
          await ctx.onProReward({
            qKey: 'slab',
            sk: 'wri',
            unitId,
            itemId: sl.id,
            title: `Xưởng Lập Câu · Unit ${unit?.num ?? ''} · Bộ ${idx + 1}`,
          });
        } catch { /* noop */ }
      }
      rerender();
      return;
    }

    if (repEl) repEl.innerHTML = qualityReportHTML(text, opts);
  });
}
