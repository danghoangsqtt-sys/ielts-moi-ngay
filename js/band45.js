// Khóa học Ôn Tập Trung Band 4–5 (Complete IELTS Bands 4–5 · 10 Units + Writing Reference · Phase 20A v1.66.0).
// Kiến trúc Lazy-load theo Unit (data/band45/index.json + writing-ref.json + u01..u10.json).
// 3 module bắt buộc (Từ vựng 4 tầng + bài tập · Ngữ pháp Lý thuyết + sửa lỗi · Viết 4 bước + bài mẫu highlight + Gemini Grader) + Boss Fight 10 câu.
import { mountWorkbook } from './b45-workbook.js';
import { esc, shuffle, norm, wordsOf, toast, dstr } from './utils.js';
import { getMeta, setMeta, updateMeta } from './db.js';
import { speak, speakDialog, stopSpeech } from './speech.js';
import { chartSVG } from './chart.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';
import { cardMetaBadgesHTML, cardToolsHTML, deepCardSectionsHTML, bindDeepCard, stopInlineMic } from './vocab-card.js';
import { chunkSteps, stepCount, stepOrder, nextStepIdx, starsStr, newStepSession, renderStep, markVocab, bindVocabMarks, closeVocabPop, matchWord } from './b45-vocab-path.js';
import { attachTapLookup, openLookup, closeLookup } from './tap-lookup.js';
import { wrapEnglish, wrapMixed, wrapSmart, wrapDomLookup } from './b45-lookup.js';
import { renderSentenceLabHTML, bindSentenceLab } from './b45-sentence-lab.js';
import {
  renderWritingProSubnavHTML, renderFreeWritingHTML, bindFreeWriting,
  renderBand7UpgradeBoxHTML, bindBand7UpgradeBox,
  renderCompanionWritingHTML, bindCompanionWriting,
} from './b45-writing-pro.js';
import { renderSpeakingTabHTML, bindSpeakingTab, stopB45Mic } from './b45-speaking.js';

const MODULE_META = [
  { key: 'vocab', icon: '📚', label: 'Từ vựng', sk: 'voc' },
  { key: 'grammar', icon: '🛠️', label: 'Ngữ pháp', sk: 'gra' },
  { key: 'reading', icon: '📖', label: 'Đọc', sk: 'rea', optional: true },
  { key: 'listening', icon: '🎧', label: 'Nghe', sk: 'lis', optional: true },
  { key: 'writing', icon: '✍️', label: 'Viết', sk: 'wri' },
  { key: 'speaking', icon: '🗣️', label: 'Nói', sk: 'spe', optional: true },
  { key: 'boss', icon: '👹', label: 'Boss Fight', sk: 'all' },
];
// v1.91 → v3.29: Đọc, Nghe & Nói là module tùy chọn theo metadata Unit để tiến độ cũ luôn nhất quán.
function modsFor(u, unitMeta = null) {
  return MODULE_META.filter((m) => {
    if (!m.optional) return true;
    if (m.key === 'speaking') return !!(unitMeta?.speakFile || u?.speakFile || unitMeta?.counts?.spk || u?.counts?.spk || u?.lesson?.speaking);
    if (u?.lesson) return !!u.lesson[m.key];
    return !!u?.counts?.[m.key === 'reading' ? 'readingQ' : 'listeningQ'];
  });
}

const LEGACY_MAP = { u1: 'u01', u2: 'u02', u3: 'u03', u4: 'u04' };

let INDEX = null;
let WREF = null;
let SREF = null;
let LREF = null;
let PTEST = null;
const UNIT_CACHE = new Map();
const PRO_CACHE = new Map();
const SPK_CACHE = new Map();

function stopAllAudio(root) {
  stopB45Mic();
  stopSpeech();
  (root || document).querySelectorAll?.('audio').forEach((a) => {
    try { a.pause(); } catch { /* noop */ }
  });
}

async function loadPracticeTest() {
  if (!PTEST) {
    const idx = await loadBand45Index();
    const r = await fetch(idx.practiceTestFile || './data/band45/practice-test.json');
    if (!r.ok) throw new Error('Không tải được IELTS Practice Test.');
    PTEST = await r.json();
  }
  return PTEST;
}

export async function loadBand45Index() {
  if (!INDEX) {
    const r = await fetch('./data/band45/index.json');
    if (!r.ok) throw new Error('Không tải được danh mục Ôn Tập Trung Band 4–5.');
    INDEX = await r.json();
  }
  return INDEX;
}

async function loadWritingRef() {
  if (!WREF) {
    const idx = await loadBand45Index();
    const r = await fetch(idx.writingRefFile || './data/band45/writing-ref.json');
    if (!r.ok) throw new Error('Không tải được Writing Reference.');
    WREF = await r.json();
  }
  return WREF;
}

async function loadSpeakingRef() {
  if (!SREF) {
    const idx = await loadBand45Index();
    const r = await fetch(idx.speakingRefFile || './data/band45/speaking-ref.json');
    if (!r.ok) throw new Error('Không tải được Speaking Reference.');
    SREF = await r.json();
  }
  return SREF;
}

async function loadLanguageRef() {
  if (!LREF) {
    const idx = await loadBand45Index();
    const r = await fetch(idx.languageRefFile || './data/band45/language-ref.json');
    if (!r.ok) throw new Error('Không tải được Language Reference.');
    LREF = await r.json();
  }
  return LREF;
}

async function loadBand45Pro(unitMeta) {
  const file = unitMeta?.proFile || `./data/band45/${unitMeta?.id}-pro.json`;
  if (!unitMeta?.id) return null;
  if (PRO_CACHE.has(unitMeta.id)) return PRO_CACHE.get(unitMeta.id);
  try {
    const r = await fetch(file);
    if (!r.ok) return null;
    const data = await r.json();
    PRO_CACHE.set(unitMeta.id, data);
    return data;
  } catch {
    return null;
  }
}

async function loadBand45Speak(unitMeta) {
  const file = unitMeta?.speakFile || `./data/band45/${unitMeta?.id}-speak.json`;
  if (!unitMeta?.id) return null;
  if (SPK_CACHE.has(unitMeta.id)) return SPK_CACHE.get(unitMeta.id);
  try {
    const r = await fetch(file);
    if (!r.ok) return null;
    const data = await r.json();
    SPK_CACHE.set(unitMeta.id, data);
    return data;
  } catch {
    return null;
  }
}

export async function loadBand45Unit(unitMeta) {
  if (UNIT_CACHE.has(unitMeta.id)) return UNIT_CACHE.get(unitMeta.id);
  const r = await fetch(unitMeta.file);
  if (!r.ok) throw new Error(`Không tải được dữ liệu Unit ${unitMeta.num}.`);
  const data = await r.json();
  UNIT_CACHE.set(unitMeta.id, data);
  return data;
}

// Di trú 1 lần tiến độ cũ từ meta['sprintU14'] → meta['band45'] (không xóa khóa cũ)
export async function getBand45Prog() {
  const cur = await getMeta('band45', null);
  if (cur && cur.migratedFromSprint) return cur;
  const old = await getMeta('sprintU14', null);
  const seeded = await getMeta('sprintU14SeededV3', false);
  const base = {
    migratedFromSprint: true,
    done: { ...(cur?.done || {}) },
    fc: { ...(cur?.fc || {}) },
    srsUnits: { ...(cur?.srsUnits || {}) },
    writingDrafts: { ...(cur?.writingDrafts || {}) },
  };
  if (seeded) {
    for (const id of ['u01', 'u02', 'u03', 'u04']) base.srsUnits[id] = true;
  }
  if (old && typeof old === 'object') {
    for (const [k, v] of Object.entries(old.done || {})) {
      const [oldUid, qKey] = k.split(':');
      const newUid = LEGACY_MAP[oldUid] || oldUid;
      if (['vocab', 'grammar', 'writing', 'boss'].includes(qKey) && !base.done[`${newUid}:${qKey}`]) {
        base.done[`${newUid}:${qKey}`] = v;
      }
    }
    for (const [oldUid, wordMap] of Object.entries(old.fc || {})) {
      const newUid = LEGACY_MAP[oldUid] || oldUid;
      base.fc[newUid] = { ...(wordMap || {}), ...(base.fc[newUid] || {}) };
    }
  }
  await setMeta('band45', base);
  return base;
}

// Tóm tắt nhanh tiến độ cho Trang Hôm nay & Banner Trò chơi
export async function getBand45Summary() {
  const prog = await getBand45Prog();
  const doneMap = prog.done || {};
  let readyUnits = 4;
  let totalUnits = 10;
  let totalSlots = 16;
  try {
    const idx = await loadBand45Index();
    totalUnits = idx.units.length;
    const ready = idx.units.filter((u) => u.ready);
    readyUnits = ready.length;
    totalSlots = ready.reduce((n, u) => n + modsFor(u).length, 0);
  } catch { /* fallback 4/10 */ }
  const doneCount = Object.entries(doneMap).filter(([k, v]) => {
    const mod = k.split(':')[1];
    return MODULE_META.some((m) => m.key === mod) && v && v.pass;
  }).length;
  const bossCount = Object.entries(doneMap).filter(([k, v]) => k.endsWith(':boss') && v && v.pass).length;
  return { doneCount, totalSlots, bossCount, readyUnits, totalUnits };
}

// Trạng thái điều hướng cục bộ bên trong khóa học Band 4–5
let ui = {
  view: 'hub',       // 'hub' | 'unit' | 'ref' | 'pt' | 'quiz' | 'fc'
  unitId: null,
  unitTab: 'vocab',  // 'vocab' | 'grammar' | 'reading' | 'listening' | 'writing' | 'speaking' | 'boss'
  wSub: 'primary',   // 'slab' | 'free' | 'primary' | 'companion'
  ptTab: 'listening',
  prevView: 'hub',   // để nút đóng Reference quay lại đúng nơi trước đó
  refTab: 'lang',    // 'lang' | 'check' | 'speak' | 'gram'
  showModel: false,
  showWords: false,
  examLock: false,
  activeHighlight: null,
  draftSaveT: 0,
  proState: {},
};
let activeRun = null;
let activeFc = null;
let activeStep = null; // v1.97: phiên học 1 chặng từ vựng có dẫn dắt
let detachTap = null;

function mountTapLookup(el, { enabled = () => true, lesson = 'Band 4–5' } = {}) {
  detachTap?.();
  detachTap = null;
  closeLookup();
  closeVocabPop();
  // Ensure clicking a .tw always dismisses .vp-pop first (avoid double popovers).
  const onTwPre = (ev) => {
    if (ev.target.closest?.('.tw') && enabled()) closeVocabPop();
  };
  el.addEventListener('click', onTwPre, true);
  const off = attachTapLookup(el, { enabled, lesson });
  detachTap = () => {
    el.removeEventListener('click', onTwPre, true);
    off();
  };
}

function clearFcKey() {
  stopInlineMic();
  if (activeFc?.onKey) {
    window.removeEventListener('keydown', activeFc.onKey);
    activeFc.onKey = null;
  }
}

export function resetBand45() {
  detachTap?.();
  detachTap = null;
  closeVocabPop();
  closeLookup();
  stopAllAudio();
  clearFcKey();
  clearTimeout(ui.draftSaveT);
  activeRun = null;
  activeFc = null;
  activeStep = null;
  ui.view = 'hub';
  ui.unitId = null;
  ui.unitTab = 'vocab';
  ui.wSub = 'primary';
  ui.ptTab = 'listening';
  ui.showModel = false;
  ui.showWords = false;
  ui.examLock = false;
  ui.activeHighlight = null;
  ui.proState = {};
}

export async function viewBand45(el, ctx) {
  let idx;
  try {
    idx = await loadBand45Index();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const prog = await getBand45Prog();
  PROG_CACHE = prog;
  closeVocabPop();
  if (ui.view === 'ref') return renderWritingRefView(el, idx, ctx);
  if (ui.view === 'pt') return renderPracticeTestView(el, idx, prog, ctx);
  if (ui.view === 'fc' && activeFc) return renderFlashcard(el, activeFc);
  if (ui.view === 'vstep' && activeStep) return renderStep(el, activeStep, stepHooks(el, activeStep));
  if (ui.view === 'quiz' && activeRun) return renderQuestion(el, activeRun);
  if (ui.view === 'unit' && ui.unitId) {
    const meta = idx.units.find((u) => u.id === ui.unitId);
    if (meta && meta.ready) return renderUnitView(el, idx, meta, prog, ctx);
    ui.view = 'hub';
  }
  return renderHub(el, idx, prog, ctx);
}

/* ---------------- 1. HUB 10 UNITS ---------------- */
function renderHub(el, idx, prog, ctx) {
  detachTap?.(); detachTap = null;
  clearFcKey();
  const doneMap = prog.done || {};
  const readyUnits = idx.units.filter((u) => u.ready);
  const totalMods = readyUnits.reduce((n, u) => n + modsFor(u).length, 0);
  const doneCount = readyUnits.reduce((acc, u) => (
    acc + modsFor(u).filter((m) => doneMap[`${u.id}:${m.key}`]?.pass).length
  ), 0);
  const bossCount = idx.units.filter((u) => doneMap[`${u.id}:boss`]?.pass).length;
  const pct = totalMods ? Math.round((doneCount / totalMods) * 100) : 0;
  // v1.97: luôn chỉ ra đúng 1 việc nên làm tiếp (chặng từ vựng kế tiếp → kỹ năng chưa qua của Unit đang học)
  const guide = (() => {
    // Ưu tiên chặng "Từ trong bài viết của bạn" (từ người học cần thuộc gấp) ở bất kỳ Unit nào
    for (const u of readyUnits) {
      const pf = u.counts?.priFrom;
      const n = u.counts?.steps || 0;
      if (pf == null || !n) continue;
      const k = nextStepIdx(prog.vstep?.[u.id], n, [...Array(n).keys()].slice(pf));
      if (k >= 0) return { u, tab: 'vocab', step: k, title: `Unit ${u.num} · 📝 Từ trong bài viết của bạn · Chặng ${k + 1}`, sub: `Còn ${[...Array(n).keys()].slice(pf).filter((i) => !prog.vstep?.[u.id]?.[i]?.done).length} chặng · ~7 từ · 5 phút` };
    }
    for (const u of readyUnits) {
      if (doneMap[`${u.id}:boss`]?.pass) continue;
      const n = u.counts?.steps || stepCount(u.counts?.cards || 0);
      const pf = u.counts?.priFrom; // chặng từ bài viết của người học (học trước)
      const k = nextStepIdx(prog.vstep?.[u.id], n, pf != null ? [...Array(n).keys()].slice(pf).concat([...Array(pf).keys()]) : null);
      if (k >= 0) return { u, tab: 'vocab', step: k, title: `Unit ${u.num} · Từ vựng Chặng ${k + 1}/${n}`, sub: `${k === 0 ? 'Bắt đầu Unit mới' : `Đã xong ${k}/${n} chặng`} · ~7 từ · 5 phút` };
      const m = modsFor(u).find((x) => x.key !== 'vocab' && !doneMap[`${u.id}:${x.key}`]?.pass) || (!doneMap[`${u.id}:vocab`]?.pass ? MODULE_META[0] : null);
      if (m) return { u, tab: m.key, title: `Unit ${u.num} · ${m.icon} ${m.key === 'vocab' ? 'Bài tập tổng hợp từ vựng' : m.label}`, sub: `Từ vựng xong rồi · làm tiếp ${m.label}` };
    }
    return null;
  })();

  el.innerHTML = `
  ${guide ? `
  <button class="card vp-guide" id="b45Guide">
    <span class="vp-guide-ic">${guide.u.em}</span>
    <span class="grow" style="min-width:0;text-align:left">
      <span class="muted small">Việc tiếp theo của bạn</span>
      <b>${esc(guide.title)}</b>
      <span class="muted small">${esc(guide.sub)}</span>
    </span>
    <span class="vp-guide-go">▶</span>
  </button>` : ''}
  <div class="card b45-hero">
    <div class="row" style="align-items:flex-start">
      <div class="grow">
        <div class="row" style="gap:6px;margin-bottom:4px">
          <span class="tag blue">Complete IELTS · Bands 4–5</span>
          <span class="tag">${readyUnits.length}/${idx.units.length} Unit sẵn sàng</span>
        </div>
        <h2 style="margin:0">🎯 ${esc(idx.title)}</h2>
        <div class="muted small" style="margin-top:3px">${esc(idx.subtitle)}</div>
      </div>
      <span class="tag green" style="flex:none">${doneCount}/${totalMods} mục</span>
    </div>
    <div class="progress" style="margin:10px 0 8px"><i style="width:${pct}%"></i></div>
    <div class="row small muted" style="gap:8px;flex-wrap:wrap">
      <span>🏆 Boss đã hạ: <b>${bossCount}/${idx.units.length}</b></span>
      <span>📚 5 kỹ năng/Unit: <b>Từ vựng · Ngữ pháp · Đọc · Nghe · Viết</b></span>
      <span class="grow"></span>
      <button class="btn" id="b45HubDict" style="min-height:32px;padding:4px 10px;font-size:.82rem">🔍 Tra từ</button>
      <button class="btn primary" id="b45OpenRef" style="min-height:32px;padding:4px 12px;font-size:.82rem">📖 Writing Reference</button>
    </div>
  </div>


  <div class="b45-grid">
    ${idx.units.map((u) => {
      const uMods = modsFor(u);
      const uDone = uMods.filter((m) => doneMap[`${u.id}:${m.key}`]?.pass).length;
      const bossWin = !!doneMap[`${u.id}:boss`]?.pass;
      const uKnown = Object.values(prog.fc?.[u.id] || {}).filter(Boolean).length;
      const srsSynced = !!prog.srsUnits?.[u.id];
      return `
      <button class="b45-ucard ${u.ready ? '' : 'is-soon'} ${bossWin ? 'is-boss' : ''}" data-open-unit="${u.id}">
        <div class="b45-uhead">
          <div class="sprint-uem">${u.em}</div>
          <div class="grow" style="min-width:0;text-align:left">
            <div class="row" style="gap:6px">
              <b style="font-size:.96rem">Unit ${u.num}: ${esc(u.title)}</b>
            </div>
            <div class="muted small">${esc(u.vi)}</div>
          </div>
          ${u.ready
            ? (bossWin ? '<span class="tag green" style="flex:none">🏆 Hạ Boss</span>' : `<span class="tag blue" style="flex:none">${uDone}/${uMods.length}</span>`)
            : '<span class="tag" style="flex:none">Phase 20B</span>'}
        </div>
        <div class="b45-usum">
          <div><b>Ngữ pháp:</b> ${esc(u.grammarSummary)}</div>
          <div><b>Viết:</b> ${esc(u.writingSummary)}</div>
        </div>
        <div class="b45-upills">
          ${u.ready ? uMods.map((m) => {
            const ok = !!doneMap[`${u.id}:${m.key}`]?.pass;
            return `<span class="b45-pill ${ok ? 'ok' : ''}">${ok ? '✓' : m.icon} ${m.label}</span>`;
          }).join('') : `<span class="b45-pill">🃏 ~${u.counts?.cards || 28} thẻ sâu</span><span class="b45-pill">🛠️ Lý thuyết + Sửa lỗi</span><span class="b45-pill">✍️ Bài mẫu highlight</span>`}
        </div>
        ${u.ready ? `<div class="b45-ufoot small muted">
          <span>🧠 ${uKnown}/${u.counts?.cards || 0} từ thuộc · ${Object.values(prog.vstep?.[u.id] || {}).filter((x) => x?.done).length}/${u.counts?.steps || stepCount(u.counts?.cards || 0)} chặng</span>
          <span>${srsSynced ? '✓ Đã nạp Kho SRS' : 'Chưa nạp SRS'}</span>
        </div>` : ''}
      </button>`;
    }).join('')}
  </div>
  ${idx.practiceTestFile ? (() => {
    const ptL = doneMap['pt:listening'];
    const ptR = doneMap['pt:reading'];
    const ptDone = (ptL?.pass ? 1 : 0) + (ptR?.pass ? 1 : 0);
    return `
    <button class="b45-ucard b45-ptcard" id="b45OpenPt">
      <div class="b45-uhead">
        <div class="sprint-uem">🎓</div>
        <div class="grow" style="min-width:0;text-align:left">
          <b style="font-size:.98rem">IELTS Practice Test · Đề thi thử trọn bộ</b>
          <div class="muted small">Complete IELTS Bands 4–5 · Listening 4 Sections (40 câu, audio gốc) · Reading 3 Passages (40 câu)</div>
        </div>
        <span class="tag ${ptDone === 2 ? 'green' : 'purple'}" style="flex:none">${ptDone}/2 phần</span>
      </div>
      <div class="b45-upills">
        <span class="b45-pill ${ptL?.pass ? 'ok' : ''}">${ptL?.pass ? '✓' : '🎧'} Listening${ptL ? ` (${ptL.best}/${ptL.total})` : ' · 4 Sections'}</span>
        <span class="b45-pill ${ptR?.pass ? 'ok' : ''}">${ptR?.pass ? '✓' : '📖'} Reading${ptR ? ` (${ptR.best}/${ptR.total})` : ' · 3 Passages'}</span>
      </div>
    </button>`;
  })() : ''}`;

  el.querySelector('#b45HubDict')?.addEventListener('click', () => ctx?.openDict?.(''));
  el.querySelector('#b45OpenRef').onclick = () => {
    ui.prevView = 'hub';
    ui.view = 'ref';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };
  el.querySelector('#b45Guide')?.addEventListener('click', async () => {
    ui.unitId = guide.u.id;
    ui.unitTab = guide.tab;
    ui.showModel = false;
    ui.showWords = false;
    ui.activeHighlight = null;
    if (guide.tab === 'vocab') {
      try { return startVocabStep(el, await loadBand45Unit(guide.u), guide.step, ctx); } catch (e) { toast(e.message, 3000); return; }
    }
    ui.view = 'unit';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  });
  el.querySelector('#b45OpenPt')?.addEventListener('click', () => {
    ui.view = 'pt';
    ui.ptTab = 'listening';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  });

  el.querySelectorAll('[data-open-unit]').forEach((btn) => {
    btn.onclick = () => {
      const uid = btn.dataset.openUnit;
      const meta = idx.units.find((x) => x.id === uid);
      if (!meta) return;
      if (!meta.ready) {
        toast(`Unit ${meta.num} (${meta.title}) nằm trong đợt Phase 20B tiếp theo — hiện đã mở đầy đủ Unit 1–4!`, 3200);
        return;
      }
      ui.unitId = uid;
      ui.unitTab = 'vocab';
      ui.showModel = false;
      ui.showWords = false;
      ui.activeHighlight = null;
      ui.view = 'unit';
      viewBand45(el, ctx);
      window.scrollTo?.(0, 0);
    };
  });
}

/* ---------------- 2. REFERENCE HUB (WRITING · SPEAKING · LANGUAGE 7.0+) ---------------- */
async function renderWritingRefView(el, idx, ctx) {
  let ref = null;
  let sref = null;
  let lref = null;
  try {
    if (ui.refTab === 'speak') sref = await loadSpeakingRef();
    else if (ui.refTab === 'gram') lref = await loadLanguageRef();
    else ref = await loadWritingRef();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }

  const headTitle = ui.refTab === 'speak' ? (sref?.title || 'Speaking Reference')
    : ui.refTab === 'gram' ? (lref?.title || 'Language Reference')
    : (ref?.title || 'Writing Reference');
  const headSub = ui.refTab === 'speak' ? (sref?.subtitle || '')
    : ui.refTab === 'gram' ? (lref?.subtitle || '')
    : (ref?.subtitle || '');

  let body = '';
  if (ui.refTab === 'lang' && ref) {
    body = `
    <div class="b45-ref-list">
      ${ref.usefulLanguage.map((g) => `
      <section class="card" style="margin-bottom:10px">
        <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">${g.em} ${wrapSmart(g.title)}</div>
        <div class="b45-phr-list">
          ${g.items.map((it) => `
          <div class="b45-phr-row">
            <div class="grow" style="min-width:0">
              <div class="b45-phr-main">${wrapEnglish(it.phrase)}</div>
              <div class="small muted">${wrapMixed(it.vi)}</div>
              <div class="small" style="margin-top:3px;color:var(--text)"><i>"${wrapEnglish(it.example)}"</i></div>
            </div>
            <button class="btn" data-copy-phr="${esc(it.phrase.replace(/\s*\.\.\./g, ''))}" style="min-height:30px;padding:3px 9px;font-size:.76rem;flex:none">📋 Chép</button>
          </div>`).join('')}
        </div>
      </section>`).join('')}
    </div>`;
  } else if (ui.refTab === 'check' && ref) {
    body = `
    <div class="b45-ref-checks">
      ${['task1', 'task2'].map((tk) => {
        const ck = ref.checklists[tk];
        return `
        <section class="card" style="margin-bottom:12px">
          <div class="row" style="margin-bottom:6px">
            <b style="font-size:1rem">${tk === 'task1' ? '📊' : '📝'} ${esc(ck.title)}</b>
            <span class="grow"></span>
            <span class="tag ${tk === 'task1' ? 'blue' : 'purple'}">${tk === 'task1' ? 'Task 1' : 'Task 2'}</span>
          </div>
          <div class="muted small" style="margin-bottom:10px">${esc(ck.meta)}</div>
          <ul class="b45-cklist">
            ${ck.items.map((line) => `<li><span>✓</span><div>${wrapSmart(line)}</div></li>`).join('')}
          </ul>
        </section>`;
      }).join('')}
      ${Array.isArray(ref.band7Upgrades) && ref.band7Upgrades.length ? `
      <section class="card" style="margin-bottom:12px">
        <div style="font-weight:700;font-size:.98rem;margin-bottom:8px">🚀 Bảng nâng cấp Band 5.0 → Band 7.5</div>
        ${ref.band7Upgrades.map((u) => `
        <div class="b45-rule" style="margin-bottom:8px">
          <div class="row" style="gap:6px;margin-bottom:4px"><span class="tag green">${esc(u.criterion || u.task || '7.0+')}</span><span class="small muted">${esc(u.why || u.note || '')}</span></div>
          <div class="b45-rex bad"><span>5.0</span><div>${wrapEnglish(u.b5 || u.band5 || '')}</div></div>
          <div class="b45-rex good"><span>7.5</span><div>${wrapEnglish(u.b7 || u.band7 || '')}</div></div>
        </div>`).join('')}
      </section>` : ''}
      ${Array.isArray(ref.sampleGuides) && ref.sampleGuides.length ? `
      <section class="card" style="margin-bottom:12px">
        <div style="font-weight:700;font-size:.98rem;margin-bottom:8px">🧭 Hướng dẫn 7 dạng đề chuẩn Complete IELTS (SB tr.112–117)</div>
        ${ref.sampleGuides.map((g) => `
        <details style="border-top:1px solid var(--line);padding:8px 0">
          <summary style="cursor:pointer;font-weight:600;font-size:.92rem">${esc(g.task || '')} · ${esc(g.type || g.title || '')}</summary>
          <div class="small muted" style="margin:6px 0">${wrapSmart(g.strategy || g.focus || '')}</div>
          ${g.miniModel ? `<div class="b45-prompt" style="margin-top:6px;font-size:.86rem">${wrapEnglish(g.miniModel)}</div>` : ''}
        </details>`).join('')}
      </section>` : ''}
      ${Array.isArray(ref.rubric) && ref.rubric.length ? `
      <section class="card">
        <div style="font-weight:700;font-size:.98rem;margin-bottom:8px">🎯 4 Tiêu chí chấm IELTS Writing (Band 5 vs Band 7.0+)</div>
        ${ref.rubric.map((r) => `
        <div class="b45-rule" style="margin-bottom:8px">
          <div class="b45-rlabel">${esc(r.code)} · ${esc(r.name)}</div>
          <div class="small muted" style="margin-top:3px"><b>Band 5:</b> ${wrapSmart(r.b5)}</div>
          <div class="small" style="margin-top:3px;color:var(--green)"><b>Band 7.0+:</b> ${wrapSmart(r.b7)}</div>
        </div>`).join('')}
      </section>` : ''}
    </div>`;
  } else if (ui.refTab === 'speak' && sref) {
    body = `
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:6px">📋 Cấu trúc 3 phần thi IELTS Speaking</div>
      <div class="b45-rules">
        ${(sref.parts || []).map((p) => `
        <div class="b45-rule">
          <div class="row" style="gap:6px"><b>${esc(p.part)}: ${esc(p.title)}</b><span class="tag blue">${esc(p.duration)}</span></div>
          <ul class="b45-cklist" style="margin:6px 0">${(p.tips || []).map((t) => `<li><span>•</span><div>${wrapSmart(t)}</div></li>`).join('')}</ul>
          ${p.band7Tip ? `<div class="small" style="color:var(--green)"><b>🚀 Mẹo Band 7.0+:</b> ${wrapSmart(p.band7Tip)}</div>` : ''}
        </div>`).join('')}
      </div>
    </section>
    ${(sref.usefulLanguage || []).map((g) => `
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">${g.em || '💬'} ${wrapSmart(g.title)} <span class="tag purple">${esc(g.part || '')}</span></div>
      <div class="b45-phr-list">
        ${(g.items || []).map((it) => `
        <div class="b45-phr-row">
          <div class="grow" style="min-width:0">
            <div class="b45-phr-main">${wrapEnglish(it.phrase)}</div>
            <div class="small muted">${wrapMixed(it.vi)}</div>
            <div class="small" style="margin-top:3px"><i>"${wrapEnglish(it.example)}"</i></div>
          </div>
          <button class="btn" data-say="${esc(it.example)}" style="min-height:30px;padding:3px 8px;font-size:.76rem;flex:none">🔊</button>
          <button class="btn" data-copy-phr="${esc(it.phrase.replace(/\s*\.\.\./g, ''))}" style="min-height:30px;padding:3px 9px;font-size:.76rem;flex:none">📋</button>
        </div>`).join('')}
      </div>
    </section>`).join('')}
    <section class="card">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">🎯 4 Tiêu chí chấm IELTS Speaking (Band 5 vs Band 7.0+)</div>
      ${(sref.criteria || []).map((c) => `
      <div class="b45-rule" style="margin-bottom:8px">
        <div class="b45-rlabel">${esc(c.code)} · ${esc(c.name)} (${esc(c.vi)})</div>
        <div class="small muted" style="margin-top:3px"><b>Band 5:</b> ${wrapSmart(c.b5)}</div>
        <div class="small" style="margin-top:3px;color:var(--green)"><b>Band 7.0+:</b> ${wrapSmart(c.b7)}</div>
      </div>`).join('')}
    </section>`;
  } else if (ui.refTab === 'gram' && lref) {
    body = `
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">🧱 Bản đồ 6 Từ loại (POS Blueprint — Ghép câu chuẩn Band 7.0+)</div>
      <div class="b45-rules">
        ${(lref.posBlueprint || []).map((p) => `
        <div class="b45-rule">
          <div class="row" style="gap:6px"><span class="tag blue">${esc(p.pos)}</span><b>${esc(p.name)}</b></div>
          <div class="small" style="margin-top:4px">${wrapSmart(p.roleVi)}</div>
          <div class="small muted" style="margin-top:3px">Đuôi/dấu hiệu: <b>${esc((p.endings || []).join(' · '))}</b></div>
          ${p.slotTip ? `<div class="small" style="margin-top:3px">💡 ${wrapSmart(p.slotTip)}</div>` : ''}
          ${p.example ? `<div class="b45-rex good" style="margin-top:4px"><span>✓</span><div>${wrapEnglish(p.example)}</div></div>` : ''}
        </div>`).join('')}
      </div>
    </section>
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">📐 5 Công thức Lập câu từ Tầng 1 → Band 7.0+</div>
      ${(lref.sentenceFormulas || []).map((f) => `
      <div class="b45-rule" style="margin-bottom:8px">
        <div class="b45-rlabel">${esc(f.level)}</div>
        <div class="b45-rform">${esc(f.formula)}</div>
        <div class="b45-rex good"><span>✓</span><div>${wrapEnglish(f.example)}<div class="small muted">${esc(f.vi)}</div></div></div>
      </div>`).join('')}
    </section>
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">🔄 Bảng Chuyển đổi Dạng từ (Word Formation · SB tr.120)</div>
      ${(lref.wordFormation || []).map((wf) => `
      <details style="border-top:1px solid var(--line);padding:7px 0">
        <summary style="cursor:pointer;font-weight:600;font-size:.9rem">${esc(wf.pair)}</summary>
        <div style="margin-top:6px">${(wf.rules || []).map((r) => `<div class="small" style="margin:4px 0"><span class="tag purple">${esc(r.suffix)}</span> ${wrapEnglish((r.examples || []).join(' · '))}</div>`).join('')}</div>
      </details>`).join('')}
    </section>
    <section class="card" style="margin-bottom:10px">
      <div style="font-weight:700;font-size:.96rem;margin-bottom:8px">⚖️ Từ nối Tương phản & Quy tắc Dấu phẩy (SB tr.122)</div>
      ${(lref.linkersAndCommas || []).map((lc) => `
      <div class="b45-rule" style="margin-bottom:8px">
        <div class="b45-rlabel">${wrapSmart(lc.rule)}</div>
        ${lc.good ? `<div class="b45-rex good"><span>✅</span><div>${wrapEnglish(lc.good)}</div></div>` : ''}
        ${lc.bad ? `<div class="b45-rex bad"><span>❌</span><div><s>${wrapEnglish(lc.bad)}</s></div></div>` : ''}
        ${lc.note ? `<div class="small muted" style="margin-top:3px">${wrapSmart(lc.note)}</div>` : ''}
      </div>`).join('')}
    </section>
    ${Array.isArray(lref.irregularVerbs) && lref.irregularVerbs.length ? `
    <section class="card">
      <details>
        <summary style="cursor:pointer;font-weight:700;font-size:.95rem">📚 Bảng ${lref.irregularVerbs.length} Động từ Bất quy tắc trọng tâm (SB tr.131)</summary>
        <div style="overflow-x:auto;margin-top:8px">
          <table class="sprint-table"><thead><tr><th>V1</th><th>V2 (Past)</th><th>V3 (PP)</th><th>Nghĩa</th></tr></thead>
          <tbody>${lref.irregularVerbs.map((row) => `<tr><td><b>${wrapEnglish(row[0])}</b></td><td>${wrapEnglish(row[1])}</td><td>${wrapEnglish(row[2])}</td><td>${esc(row[3])}</td></tr>`).join('')}</tbody></table>
        </div>
      </details>
    </section>` : ''}`;
  }

  el.innerHTML = `
  <div class="row" style="margin-bottom:10px;gap:8px">
    <button class="btn" id="refBack" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Quay lại</button>
    <span class="grow"></span>
    <button class="btn" id="refDict" style="min-height:34px;padding:4px 10px;font-size:.82rem">🔍 Tra từ</button>
    <span class="tag blue">Complete IELTS 4–5 → 7.0+</span>
  </div>
  <div class="card">
    <h2 style="margin:0 0 4px">📖 ${esc(headTitle)}</h2>
    <div class="muted small">${esc(headSub)} · Chạm từ tiếng Anh bất kỳ để tra từ điển</div>
    <div class="b45-tabs" style="margin-top:12px">
      <button class="${ui.refTab === 'lang' ? 'on' : ''}" data-reftab="lang">🔗 Từ nối Viết</button>
      <button class="${ui.refTab === 'check' ? 'on' : ''}" data-reftab="check">✅ Checklist & 7.0+</button>
      <button class="${ui.refTab === 'speak' ? 'on' : ''}" data-reftab="speak">🗣️ Speaking Ref</button>
      <button class="${ui.refTab === 'gram' ? 'on' : ''}" data-reftab="gram">🧩 POS & Lập câu</button>
    </div>
  </div>
  ${body}`;

  mountTapLookup(el, { lesson: 'Band 4–5 · Reference Hub' });
  el.querySelector('#refDict')?.addEventListener('click', () => ctx?.openDict?.(''));
  el.querySelector('#refBack').onclick = () => {
    ui.view = ui.prevView || 'hub';
    viewBand45(el, ctx);
  };
  el.querySelectorAll('[data-reftab]').forEach((b) => {
    b.onclick = () => {
      ui.refTab = b.dataset.reftab;
      renderWritingRefView(el, idx, ctx);
    };
  });
  el.querySelectorAll('[data-say]').forEach((b) => {
    b.onclick = () => speak(b.dataset.say);
  });
  el.querySelectorAll('[data-copy-phr]').forEach((b) => {
    b.onclick = async () => {
      const txt = b.dataset.copyPhr;
      try { await navigator.clipboard.writeText(txt); toast(`📋 Đã chép: "${txt}"`); }
      catch { toast(`Cụm từ: "${txt}"`); }
    };
  });
}

/* ---------------- 3. UNIT WORKSPACE (4 TABS) ---------------- */
async function renderUnitView(el, idx, unitMeta, prog, ctx) {
  clearFcKey();
  let unit;
  try {
    unit = await loadBand45Unit(unitMeta);
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }

  const doneMap = prog.done || {};
  const srsSynced = !!prog.srsUnits?.[unit.id];
  const uKnown = Object.values(prog.fc?.[unit.id] || {}).filter(Boolean).length;
  const vocab = unit.lesson.vocabulary;
  const gram = unit.lesson.grammar;
  const wri = unit.lesson.writing;
  const boss = unit.lesson.boss;

  let proData = null;
  let spkData = null;
  if (ui.unitTab === 'writing') proData = await loadBand45Pro(unitMeta);
  if (ui.unitTab === 'speaking') spkData = await loadBand45Speak(unitMeta);
  if (ui.unitTab === 'writing' && !proData && ui.wSub !== 'primary') ui.wSub = 'primary';

  const tabBtn = (m) => {
    const ok = m.key === 'speaking'
      ? Object.values(prog.spk?.[unit.id] || {}).some((x) => x?.done)
      : !!doneMap[`${unit.id}:${m.key}`]?.pass;
    return `<button class="${ui.unitTab === m.key ? 'on' : ''} ${ok ? 'done' : ''}" data-utab="${m.key}">${ok ? '✓' : m.icon} ${m.label}</button>`;
  };

  let bodyHTML = '';
  if (ui.unitTab === 'workbook') bodyHTML = '<div class="card" id="b45Workbook"></div>';
  else if (ui.unitTab === 'vocab') bodyHTML = renderVocabTabHTML(unit, vocab, doneMap[`${unit.id}:vocab`], uKnown, prog);
  else if (ui.unitTab === 'grammar') bodyHTML = renderGrammarTabHTML(unit, gram, doneMap[`${unit.id}:grammar`]);
  else if (ui.unitTab === 'writing') {
    const subnav = proData ? renderWritingProSubnavHTML(unit, wri.task, proData, ui.wSub) : '';
    if (ui.wSub === 'slab' && proData) bodyHTML = subnav + renderSentenceLabHTML(unit, proData, prog, ui.proState);
    else if (ui.wSub === 'free' && proData) bodyHTML = subnav + renderFreeWritingHTML(unit, proData, prog, ui.proState);
    else if (ui.wSub === 'companion' && proData?.writingCompanion) bodyHTML = subnav + renderCompanionWritingHTML(unit, proData.writingCompanion, prog, ui.proState);
    else bodyHTML = subnav + renderWritingTabHTML(unit, wri, doneMap[`${unit.id}:writing`], prog.writingDrafts?.[unit.id], proData?.primaryUpgrade);
  } else if (ui.unitTab === 'speaking') {
    bodyHTML = spkData
      ? renderSpeakingTabHTML(unit, spkData, prog, ui.proState)
      : '<div class="card muted">Dữ liệu Speaking của Unit này đang được tải...</div>';
  } else if (ui.unitTab === 'boss') bodyHTML = renderBossTabHTML(unit, boss, doneMap[`${unit.id}:boss`]);
  else if ((ui.unitTab === 'reading' || ui.unitTab === 'listening') && unit.lesson[ui.unitTab]) {
    bodyHTML = renderSkillTabHTML(unit, ui.unitTab, unit.lesson[ui.unitTab], doneMap[`${unit.id}:${ui.unitTab}`]);
  } else { ui.unitTab = 'vocab'; bodyHTML = renderVocabTabHTML(unit, vocab, doneMap[`${unit.id}:vocab`], uKnown, prog); }

  el.innerHTML = `
  <div class="row" style="margin-bottom:8px;gap:6px;flex-wrap:wrap">
    <button class="btn" id="b45BackHub" style="min-height:34px;padding:4px 10px;font-size:.84rem">← 10 Units</button>
    <span class="grow"></span>
    <button class="btn" id="b45UnitDict" style="min-height:34px;padding:4px 10px;font-size:.82rem">🔍 Tra từ</button>
    <button class="btn" id="b45UnitRef" style="min-height:34px;padding:4px 10px;font-size:.82rem">📖 Reference</button>
    ${ctx?.syncUnitToSRS ? `<button class="btn ${srsSynced ? '' : 'primary'}" id="b45SyncUnit" style="min-height:34px;padding:4px 10px;font-size:.82rem">${srsSynced ? '✓ Đã trong SRS' : '📥 Thêm vào SRS'}</button>` : ''}
  </div>

  <div class="card" style="padding:14px">
    <div class="row" style="gap:10px;align-items:center">
      <div class="sprint-uem">${unit.em}</div>
      <div class="grow" style="min-width:0">
        <div style="font-weight:700;font-size:1.02rem">Unit ${unit.num}: ${esc(unit.title)}</div>
        <div class="muted small">${esc(unit.vi)} · Mục tiêu Band ${esc(unit.targetBand || '4.0–5.0')} → <b>7.0+</b></div>
      </div>
    </div>
    <div class="b45-tabs" style="margin-top:12px">
      ${tabBtn({key: 'workbook', icon: '📘', label: 'Workbook'})}
      ${modsFor(unit, unitMeta).map(tabBtn).join('')}
    </div>
  </div>

  <div id="b45TabBody">${bodyHTML}</div>`;

  mountTapLookup(el, {
    enabled: () => !((ui.unitTab === 'reading' || ui.unitTab === 'listening') && ui.examLock),
    lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}`,
  });
  el.querySelector('#b45UnitDict')?.addEventListener('click', () => ctx?.openDict?.(''));
  el.querySelector('#b45BackHub').onclick = () => {
    stopAllAudio(el);
    ui.view = 'hub';
    ui.unitId = null;
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };
  el.querySelector('#b45UnitRef').onclick = () => {
    stopAllAudio(el);
    ui.prevView = 'unit';
    ui.refTab = ui.unitTab === 'speaking' ? 'speak' : ui.unitTab === 'grammar' ? 'gram' : 'lang';
    ui.view = 'ref';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };
  el.querySelector('#b45SyncUnit')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const payload = { lesson: vocab.lessonName, vocab: vocab.cards };
    const count = await ctx.syncUnitToSRS(payload, unit.id);
    await updateMeta('band45', (m) => ({
      ...(m || {}),
      srsUnits: { ...(m?.srsUnits || {}), [unit.id]: true },
    }), {});
    toast(`✅ Đã đồng bộ ${count || vocab.cards.length} thẻ Unit ${unit.num} vào Kho thẻ SRS!`, 3200);
    viewBand45(el, ctx);
  });
  el.querySelectorAll('[data-utab]').forEach((b) => {
    b.onclick = () => {
      stopAllAudio(el);
      ui.unitTab = b.dataset.utab;
      ui.activeHighlight = null;
      viewBand45(el, ctx);
    };
  });

  if (ui.unitTab === 'workbook') {
    mountWorkbook(el.querySelector('#b45Workbook'), unit.num);
    return;
  }
  const proCtx = {
    ...ctx,
    rerender: () => viewBand45(el, ctx),
    openLangRef: () => { stopAllAudio(el); ui.prevView = 'unit'; ui.refTab = 'gram'; ui.view = 'ref'; viewBand45(el, ctx); window.scrollTo?.(0, 0); },
    openSpeakRef: () => { stopAllAudio(el); ui.prevView = 'unit'; ui.refTab = 'speak'; ui.view = 'ref'; viewBand45(el, ctx); window.scrollTo?.(0, 0); },
    openWriteRef: () => { stopAllAudio(el); ui.prevView = 'unit'; ui.refTab = 'lang'; ui.view = 'ref'; viewBand45(el, ctx); window.scrollTo?.(0, 0); },
    startCompOutline: () => {
      const wc = proData?.writingCompanion;
      if (wc?.outlineExercises?.length) {
        startQuiz(el, unit, 'wcomp', { title: `Dàn bài · ${wc.title}`, sk: 'wri', items: wc.outlineExercises }, ctx);
      }
    },
  };

  if (ui.unitTab === 'writing') {
    el.querySelectorAll('[data-wsub]').forEach((b) => {
      b.onclick = () => {
        stopAllAudio(el);
        ui.wSub = b.dataset.wsub;
        ui.activeHighlight = null;
        viewBand45(el, ctx);
      };
    });
  }

  // Bind tab-specific handlers
  if (ui.unitTab === 'vocab') bindVocabTab(el, unit, vocab, prog, ctx);
  else if (ui.unitTab === 'grammar') bindGrammarTab(el, unit, gram, ctx);
  else if (ui.unitTab === 'writing') {
    if (ui.wSub === 'slab' && proData) bindSentenceLab(el, unit, proData, prog, ui.proState, proCtx);
    else if (ui.wSub === 'free' && proData) bindFreeWriting(el, unit, proData, prog, ui.proState, proCtx);
    else if (ui.wSub === 'companion' && proData?.writingCompanion) bindCompanionWriting(el, unit, proData.writingCompanion, prog, ui.proState, proCtx);
    else {
      bindWritingTab(el, unit, wri, prog, ctx);
      if (proData?.primaryUpgrade) bindBand7UpgradeBox(el, unit, ui.proState, proCtx);
    }
  } else if (ui.unitTab === 'speaking' && spkData) {
    bindSpeakingTab(el, unit, spkData, prog, ui.proState, proCtx);
  } else if (ui.unitTab === 'boss') bindBossTab(el, unit, boss, ctx);
  else if (ui.unitTab === 'reading' || ui.unitTab === 'listening') bindSkillTab(el, unit, ui.unitTab, unit.lesson[ui.unitTab], ctx);
}

/* ---- Tab 1: Vocabulary · Lộ trình có dẫn dắt (v1.97) ---- */
function unitMastery(prog, unitId) {
  const wm = prog.wm?.[unitId] || {};
  const fc = prog.fc?.[unitId] || {};
  return (c) => Math.max(wm[c.word] || 0, fc[c.word] ? 2 : 0);
}

function todayVocab(prog) {
  const v = prog.vday;
  return v && v.date === dstr() ? v : { date: dstr(), words: 0, steps: 0 };
}

function renderVocabTabHTML(unit, vocab, st, uKnown, prog) {
  const total = vocab.cards.length;
  const steps = chunkSteps(vocab.cards);
  const sdone = prog.vstep?.[unit.id] || {};
  const mOf = unitMastery(prog, unit.id);
  const strong = vocab.cards.filter((c) => mOf(c) >= 2).length;
  const order = stepOrder(steps);
  const next = nextStepIdx(sdone, steps.length, order);
  const today = todayVocab(prog);
  const allDone = next < 0;
  // Bước tiếp theo luôn chỉ rõ 1 việc: chặng kế tiếp → bài tổng hợp → ôn chặng yếu nhất
  let weakest = 0;
  if (allDone) {
    let worst = 9;
    steps.forEach((w, i) => { const avg = w.reduce((n, c) => n + mOf(c), 0) / Math.max(1, w.length); if (avg < worst) { worst = avg; weakest = i; } });
  }
  const cta = !allDone
    ? { id: 'b45VpGo', step: next, title: `▶ ${next === 0 && !Object.keys(sdone).length ? 'Bắt đầu' : 'Học tiếp'} Chặng ${next + 1}/${steps.length}`, sub: `${steps[next].length} từ mới · khoảng 4–5 phút` }
    : !st?.pass
      ? { id: 'b45VpQuiz', title: '🏁 Bài tập tổng hợp Unit', sub: `Đã xong ${steps.length} chặng: kiểm tra lại cả ${total} từ trong ${vocab.exercises.length} câu` }
      : { id: 'b45VpGo', step: weakest, title: `🔁 Ôn lại Chặng ${weakest + 1} (đang yếu nhất)`, sub: 'Làm lại để nâng các từ lên ●●●' };

  return `
  <div class="card vp-head">
    <div class="row" style="gap:8px;align-items:flex-start">
      <div class="grow">
        <b style="font-size:.98rem">🧭 Lộ trình từ vựng · Unit ${unit.num}</b>
        <div class="muted small">${steps.length} chặng ngắn, mỗi chặng ~7 từ: 👀 Làm quen → 🎯 Nhận diện → 💬 Nhớ lại → 🧩 Từ loại → 📖 Ngữ cảnh trong bài Đọc, Nghe, Viết của Unit</div>
      </div>
      <span class="tag ${strong >= total ? 'green' : 'blue'}" style="flex:none">${strong}/${total} từ</span>
    </div>
    <div class="progress" style="margin:10px 0 6px"><i style="width:${Math.round((strong / Math.max(1, total)) * 100)}%"></i></div>
    <div class="small muted">${today.words || today.steps ? `Hôm nay bạn đã nắm thêm <b>${today.words}</b> từ qua <b>${today.steps}</b> chặng. Giữ nhịp nhé!` : 'Mục tiêu hôm nay: xong 1 chặng (≈5 phút).'}</div>
    <button class="btn primary block vp-cta" id="${cta.id}" ${cta.step != null ? `data-step="${cta.step}"` : ''}>
      <span>${cta.title}</span><small>${esc(cta.sub)}</small>
    </button>
  </div>

  <div class="vp-path">
    ${order.map((i) => {
      const w = steps[i];
      const d = sdone[i];
      const sStrong = w.filter((c) => mOf(c) >= 2).length;
      const isNext = i === next;
      const prevW = steps[order[order.indexOf(i) - 1]];
      const grpHead = order[0] !== undefined && steps[order[0]].grp && (w.grp || '') !== (prevW ? prevW.grp || '' : null)
        ? `<div class="vp-grp">${esc(w.grp || '📘 Từ vựng gốc của Unit')}</div>` : '';
      return `${grpHead}
      <button class="vp-node ${d?.done ? 'done' : ''} ${isNext ? 'next' : ''}" data-step="${i}">
        <span class="vp-num">${d?.done ? '✓' : i + 1}</span>
        <span class="grow" style="min-width:0;text-align:left">
          <span><b>Chặng ${i + 1}</b>${isNext ? ' <span class="tag blue" style="margin-left:4px">Tiếp theo</span>' : ''}</span>
          <span class="vp-prev">${w.map((c) => esc(c.word)).join(' · ')}</span>
        </span>
        <span class="vp-side">${d?.done ? `<span class="vp-st">${starsStr(d.stars || 1)}</span>` : ''}<span class="muted small">${sStrong}/${w.length}</span></span>
      </button>`;
    }).join('')}
    <button class="vp-node final ${st?.pass ? 'done' : ''} ${allDone && !st?.pass ? 'next' : ''}" id="b45RunVocab">
      <span class="vp-num">${st?.pass ? '✓' : '🏁'}</span>
      <span class="grow" style="min-width:0;text-align:left">
        <b>${esc(vocab.title)}</b>
        <span class="vp-prev">${esc(vocab.desc || 'Paraphrase · Điền từ ngữ cảnh · Chính tả')}${allDone ? '' : ' · nên làm sau khi xong các chặng'}</span>
      </span>
      <span class="vp-side"><span class="tag ${st?.pass ? 'green' : ''}">${st ? `${st.best}/${st.total}` : `${vocab.exercises.length} câu`}</span></span>
    </button>
  </div>

  <div class="card">
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <div class="grow" style="min-width:180px">
        <b style="font-size:.92rem">📋 Tra cứu ${total} từ của Unit</b>
        <div class="muted small">Flashcard 4 tầng (cách dùng, collocation, lỗi hay gặp) hoặc danh sách nghe nhanh</div>
      </div>
      <button class="btn" id="b45StartFc" style="min-height:30px;padding:3px 10px;font-size:.8rem">🃏 Flashcard (${uKnown}/${total})</button>
      <button class="btn" id="b45ToggleWords" style="min-height:30px;padding:3px 10px;font-size:.8rem">${ui.showWords ? 'Thu gọn' : 'Danh sách'}</button>
    </div>
    ${ui.showWords ? `
    <div class="b45-wlist" style="margin-top:10px">
      ${vocab.cards.map((c) => {
        const m = mOf(c);
        return `
      <div class="b45-wrow">
        <button class="spk" data-say="${esc(c.word.split('→')[0].replace(/\s*\+.*$/, '').trim())}" aria-label="Nghe">🔊</button>
        <div class="grow" style="min-width:0">
          <div><b>${wrapEnglish(c.word)}</b> <span class="muted small">${esc(c.pos || '')} ${esc(c.ipa || '')}</span></div>
          <div class="small" style="color:var(--text)">${esc(c.meaning)}</div>
        </div>
        <span class="vp-m m${m}" title="Mức nắm từ ${m}/3">${'●'.repeat(m)}${'○'.repeat(3 - m)}</span>
      </div>`;
      }).join('')}
    </div>` : ''}
  </div>`;
}

function startVocabStep(el, unit, k, ctx) {
  detachTap?.(); detachTap = null;
  stopAllAudio(el);
  activeStep = newStepSession({ unit, cards: unit.lesson.vocabulary.cards, stepIdx: k, ctx });
  ui.view = 'vstep';
  renderStep(el, activeStep, stepHooks(el, activeStep));
  window.scrollTo?.(0, 0);
}

function stepHooks(el, S) {
  const ctx = S.ctx;
  const unit = S.unit;
  const backToVocab = () => {
    activeStep = null;
    ui.view = 'unit';
    ui.unitId = unit.id;
    ui.unitTab = 'vocab';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };
  return {
    onExit: backToVocab,
    onNextStep: (k) => {
      if (k >= S.steps.length) return backToVocab();
      startVocabStep(el, unit, k, ctx);
    },
    onUnitQuiz: () => {
      activeStep = null;
      ui.unitTab = 'vocab';
      const vocab = unit.lesson.vocabulary;
      startQuiz(el, unit, 'vocab', { title: vocab.title, sk: 'voc', items: vocab.exercises }, ctx);
    },
    onFinish: async (s) => {
      // Mức nắm từ = số dạng bài (nhận diện · nhớ lại · dùng) làm đúng ngay lần đầu; chỉ tăng, không giảm.
      const ratio = s.firstTotal ? s.firstOk / s.firstTotal : 0;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
      const mastery = {};
      let gained = 0;
      await updateMeta('band45', (m) => {
        const base = m || {};
        const wm = { ...(base.wm?.[unit.id] || {}) };
        const fc = { ...(base.fc?.[unit.id] || {}) };
        for (const c of s.words) {
          const res = Object.values(s.first[c.word] || {});
          const lv = res.length ? Math.min(3, Math.round((res.filter(Boolean).length * 3) / res.length)) : 0;
          const prev = Math.max(wm[c.word] || 0, fc[c.word] ? 2 : 0);
          const nv = Math.max(prev, lv);
          if (prev < 2 && nv >= 2) gained += 1;
          wm[c.word] = nv;
          mastery[c.word] = nv;
          if (nv >= 2) fc[c.word] = true;
        }
        const prevStep = base.vstep?.[unit.id]?.[s.stepIdx];
        const today = base.vday && base.vday.date === dstr() ? base.vday : { date: dstr(), words: 0, steps: 0 };
        return {
          ...base,
          migratedFromSprint: true,
          wm: { ...(base.wm || {}), [unit.id]: wm },
          fc: { ...(base.fc || {}), [unit.id]: fc },
          vstep: { ...(base.vstep || {}), [unit.id]: { ...(base.vstep?.[unit.id] || {}), [s.stepIdx]: { done: true, stars: Math.max(prevStep?.stars || 0, stars), ts: Date.now() } } },
          vday: { date: today.date, words: today.words + gained, steps: today.steps + 1 },
        };
      }, { done: {}, fc: {} });
      let rewardMsg = '';
      if (ctx?.onQuestDone) {
        rewardMsg = await ctx.onQuestDone({ unitId: unit.id, qKey: 'vstep', sk: 'voc', score: s.firstOk, total: s.firstTotal, isBoss: false, passed: ratio >= 0.6 });
      }
      if (gained) toast(`🧠 +${gained} từ mới đã thuộc!`, 2200);
      return { rewardMsg, mastery };
    },
  };
}

function bindVocabTab(el, unit, vocab, prog, ctx) {
  el.querySelectorAll('[data-step]').forEach((b) => {
    b.onclick = () => startVocabStep(el, unit, +b.dataset.step, ctx);
  });
  el.querySelector('#b45VpQuiz')?.addEventListener('click', () => {
    startQuiz(el, unit, 'vocab', { title: vocab.title, sk: 'voc', items: vocab.exercises }, ctx);
  });
  el.querySelector('#b45StartFc').onclick = () => {
    const knownSet = new Set(Object.keys(prog.fc?.[unit.id] || {}).filter((k) => prog.fc[unit.id][k]));
    activeFc = {
      unit,
      allCards: vocab.cards,
      queue: [...vocab.cards],
      idx: 0,
      flipped: false,
      onlyUnseen: false,
      knownSet,
      ctx,
      onKey: null,
    };
    ui.view = 'fc';
    renderFlashcard(el, activeFc);
    window.scrollTo?.(0, 0);
  };
  el.querySelector('#b45RunVocab').onclick = () => {
    startQuiz(el, unit, 'vocab', { title: vocab.title, sk: 'voc', items: vocab.exercises }, ctx);
  };
  el.querySelector('#b45ToggleWords').onclick = () => {
    ui.showWords = !ui.showWords;
    viewBand45(el, ctx);
  };
  el.querySelectorAll('[data-say]').forEach((b) => {
    b.onclick = () => speak(b.dataset.say);
  });
}

/* ---- Tab 2: Grammar (Theory + Exercises) ---- */
function renderGrammarTabHTML(unit, gram, st) {
  return `
  <div class="sprint-qlist" style="margin-bottom:12px">
    <button class="sprint-qcard ${st?.pass ? 'done' : ''}" id="b45RunGram" style="border-color:color-mix(in srgb,var(--blue) 35%,transparent);background:linear-gradient(90deg,var(--blue-bg),#fff)">
      <span style="font-size:1.35rem;flex:none">🛠️</span>
      <div class="grow" style="min-width:0">
        <div style="font-weight:700;font-size:.94rem;color:var(--blue-tx)">Luyện bài tập: ${esc(gram.title)}</div>
        <div class="muted" style="font-size:.78rem;margin-top:1px">${esc(gram.desc || 'Sửa lỗi sai kinh điển & trắc nghiệm có giải thích tiếng Việt')}</div>
      </div>
      <span class="tag ${st?.pass ? 'green' : 'blue'}" style="flex:none">${st ? `${st.best}/${st.total}` : `${gram.exercises.length} câu`}</span>
    </button>
  </div>

  ${(gram.theory || []).map((sec) => `
  <section class="card b45-theory">
    <h3 style="margin:0 0 6px;font-size:.98rem">📘 ${wrapSmart(sec.heading)}</h3>
    <div class="small" style="margin-bottom:10px;line-height:1.5">${wrapSmart(sec.summary)}</div>
    <div class="b45-rules">
      ${(sec.rules || []).map((r) => `
      <div class="b45-rule">
        <div class="b45-rlabel">${wrapSmart(r.label)}</div>
        <div class="b45-rform">${wrapSmart(r.formula)}</div>
        ${r.good ? `<div class="b45-rex good"><span>✅</span><div>${markVocab(r.good, unit.lesson?.vocabulary?.cards || [])}</div></div>` : ''}
        ${r.bad ? `<div class="b45-rex bad"><span>❌</span><div><s>${wrapEnglish(r.bad)}</s></div></div>` : ''}
      </div>`).join('')}
    </div>
    ${sec.tip ? `<div class="callout yellow" style="margin-top:10px;margin-bottom:0"><div class="ci">💡</div><div class="grow small">${wrapSmart(sec.tip)}</div></div>` : ''}
  </section>`).join('')}`;
}

function bindGrammarTab(el, unit, gram, ctx) {
  bindVocabMarks(el, unit.lesson?.vocabulary?.cards || [], levelOf(unit.id), { lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}` });
  el.querySelector('#b45RunGram').onclick = () => {
    startQuiz(el, unit, 'grammar', { title: gram.title, sk: 'gra', items: gram.exercises }, ctx);
  };
}

/* ---- Tab 3: Writing Studio (4 Steps) ---- */
function tableHTML(tbl, opts = {}) {
  if (!tbl || !tbl.headers) return '';
  const fmt = opts.plain ? esc : wrapSmart;
  return `<div style="overflow-x:auto"><table class="sprint-table"><thead><tr>${tbl.headers.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr></thead><tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function diagramStepsHTML(steps) {
  if (!Array.isArray(steps) || !steps.length) return '';
  return `<div class="b45-diagram">${steps.map((s, i) => `
    <div class="b45-dstep">
      <span class="b45-dnum">${i + 1}</span>
      <div class="grow"><b>${wrapSmart(s.title)}</b><div class="small muted">${wrapSmart(s.detail)}</div></div>
    </div>`).join('')}</div>`;
}

function highlightParagraphHTML(p, pIdx) {
  const text = p.text || '';
  const hls = p.highlights || [];
  if (!hls.length) return wrapEnglish(text);
  // Tìm vị trí không chồng lấn của từng cụm highlight
  const ranges = [];
  hls.forEach((h, hi) => {
    const pos = text.toLowerCase().indexOf(h.phrase.toLowerCase());
    if (pos >= 0) {
      const end = pos + h.phrase.length;
      if (!ranges.some((r) => pos < r.end && end > r.start)) {
        ranges.push({ start: pos, end, hi, note: h.note, phrase: text.slice(pos, end) });
      }
    }
  });
  ranges.sort((a, b) => a.start - b.start);
  let out = '';
  let last = 0;
  for (const r of ranges) {
    out += wrapEnglish(text.slice(last, r.start));
    const key = `${pIdx}:${r.hi}`;
    const isOn = ui.activeHighlight?.key === key;
    out += `<button type="button" class="b45-hl ${isOn ? 'on' : ''}" data-hl="${key}" data-hl-phrase="${esc(r.phrase)}" data-hl-note="${esc(r.note)}">${esc(r.phrase)}</button>`;
    last = r.end;
  }
  return out + wrapEnglish(text.slice(last));
}

function renderWritingTabHTML(unit, wri, st, draft, primaryUpgrade = null) {
  const txt = draft?.text || '';
  const checks = new Set(draft?.checks || []);
  const wc = wordsOf(txt).length;
  const enough = wc >= (wri.minWords || 150);
  const taskLabel = wri.task === 'task1' ? 'Task 1' : 'Task 2';

  return `
  ${wri.task === 'task1' ? `<button class="callout blue t1-link" id="b45T1Path" type="button">
    <span class="ci">📊</span><span class="grow small" style="text-align:left"><b>Mới học Task 1?</b> Đi <b>Lộ trình Task 1 từng bậc</b> trước: 9 chặng ngắn từ câu đơn giản (Band 2) đến câu Band 7, mỗi chặng 5–7 phút. →</span>
  </button>` : ''}
  <!-- Bước 1: Đề bài & Phân tích -->
  <section class="card">
    <div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">
      <span class="tag ${wri.task === 'task1' ? 'blue' : 'purple'}">${taskLabel} · ≥${wri.minWords} từ · ${wri.timeMins} phút</span>
      <span class="grow"></span>
      <span class="muted small">Bước 1/4 · Phân tích đề</span>
    </div>
    <h3 style="margin:0 0 6px;font-size:.98rem">✍️ ${wrapSmart(wri.title)}</h3>
    <div class="b45-prompt">${wrapEnglish(wri.prompt)}</div>
    ${wri.visual?.chart ? chartSVG(wri.visual.chart) : ''}
    ${wri.visual?.table ? tableHTML(wri.visual.table) : ''}
    ${wri.visual?.diagramSteps ? diagramStepsHTML(wri.visual.diagramSteps) : ''}
    <div class="b45-analysis">
      ${(wri.analysis || []).map((a) => `
      <div class="b45-astep">
        <b>${wrapSmart(a.label)}</b>
        <div class="small">${wrapSmart(a.detail)}</div>
      </div>`).join('')}
    </div>
  </section>

  <!-- Bước 2: Dàn bài tương tác -->
  <div class="sprint-qlist" style="margin-bottom:12px">
    <button class="sprint-qcard ${st?.pass ? 'done' : ''}" id="b45RunOutline">
      <span style="font-size:1.35rem;flex:none">🧩</span>
      <div class="grow" style="min-width:0">
        <div style="font-weight:700;font-size:.94rem">Bước 2/4 · Dàn bài tương tác (${wri.outlineExercises.length} câu)</div>
        <div class="muted" style="font-size:.78rem;margin-top:1px">Sắp xếp đoạn · Chọn từ nối / Overview · Lọc ý đúng trọng tâm</div>
      </div>
      <span class="tag ${st?.pass ? 'green' : 'blue'}" style="flex:none">${st ? `${st.best}/${st.total}` : `${wri.outlineExercises.length} câu`}</span>
    </button>
  </div>

  <!-- Bước 3: Bài mẫu có highlight -->
  <section class="card">
    <div class="row" style="margin-bottom:${ui.showModel ? '8px' : '0'}">
      <div class="grow">
        <b style="font-size:.95rem">🌟 Bước 3/4 · Bài mẫu có highlight từ khóa</b>
        <div class="muted small">Khoảng ${wri.modelAnswer?.wordCount || wri.minWords} từ · Chạm cụm tô vàng để xem giải thích nâng Band</div>
      </div>
      <button class="btn" id="b45ToggleModel" style="min-height:32px;padding:3px 10px;font-size:.82rem">${ui.showModel ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}</button>
    </div>
    ${ui.showModel && wri.modelAnswer ? `
    <div class="b45-model">
      ${wri.modelAnswer.paragraphs.map((p, pi) => `
      <div class="b45-mpara">
        <div class="b45-mrole">${esc(p.role)}</div>
        <p>${highlightParagraphHTML(p, pi)}</p>
      </div>`).join('')}
      ${ui.activeHighlight ? `
      <div class="callout blue" style="margin:8px 0 0">
        <div class="ci">✨</div>
        <div class="grow small"><b>"${esc(ui.activeHighlight.phrase)}"</b>: ${wrapSmart(ui.activeHighlight.note)}<div><button type="button" class="btn b45-hl-dict" id="b45HlDict">🔍 Tra cụm này</button></div></div>
      </div>` : `<div class="muted small" style="margin-top:6px">👆 Chạm cụm tô vàng để đọc ghi chú nâng Band, hoặc chạm từ tiếng Anh bất kỳ để tra từ điển.</div>`}
    </div>` : ''}
  </section>
  ${primaryUpgrade ? renderBand7UpgradeBoxHTML(primaryUpgrade, !!ui.proState.showB7, ui.proState.b7Highlight || null) : ''}

  <!-- Bước 4: Tự viết + Checklist + Phân tích & Gemini -->
  <section class="card">
    <div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">
      <b style="font-size:.95rem">📝 Bước 4/4 · Tự viết & Tự kiểm tra</b>
      <span class="grow"></span>
      <button class="btn" id="b45WriOpenRef" style="min-height:28px;padding:2px 9px;font-size:.78rem">📖 Tra từ nối</button>
    </div>
    <textarea id="b45Draft" style="font-family:var(--serif);font-size:1rem;min-height:175px;line-height:1.65" placeholder="Viết bài ${taskLabel} của bạn tại đây (tối thiểu ${wri.minWords} từ, chia đoạn bằng dòng trống)...">${esc(txt)}</textarea>
    <div id="b45WVocab" class="vp-wvocab"></div>
    <div class="row small" style="margin-top:6px;gap:8px;flex-wrap:wrap">
      <span id="b45Wc" style="font-weight:700;color:${enough ? 'var(--green)' : 'var(--muted)'}">${wc}/${wri.minWords} từ</span>
      <span class="muted">· Tự lưu nháp</span>
      <span class="grow"></span>
      <button class="btn" id="b45Analyze" style="min-height:32px;padding:3px 10px;font-size:.8rem">📊 Phân tích cục bộ</button>
      <button class="btn" id="b45Gemini" style="min-height:32px;padding:3px 10px;font-size:.8rem">✨ Chấm AI Gemini</button>
    </div>
    <div id="b45Report"></div>

    <div class="b45-ckbox">
      <div class="small" style="font-weight:700;margin-bottom:6px">✅ Checklist tự kiểm tra trước khi nộp:</div>
      ${(wri.checklist || []).map((c, ci) => `
      <label class="b45-ckitem">
        <input type="checkbox" data-wck="${ci}" ${checks.has(ci) ? 'checked' : ''}>
        <span class="small">${wrapSmart(c)}</span>
      </label>`).join('')}
    </div>

    <button class="btn primary block" id="b45SubmitWri" style="margin-top:10px" ${enough ? '' : 'disabled'}>
      ${enough ? `✅ Nộp bài hoàn chỉnh (${wc} từ) & Lưu vào Nhật ký Viết` : `🔒 Viết đủ ${wri.minWords} từ để nộp bài (${wc}/${wri.minWords})`}
    </button>
  </section>`;
}

function bindWritingTab(el, unit, wri, prog, ctx) {
  const t1 = el.querySelector('#b45T1Path');
  if (t1) { if (ctx.openT1Path) t1.onclick = () => ctx.openT1Path(); else t1.remove(); }
  el.querySelector('#b45RunOutline').onclick = () => {
    startQuiz(el, unit, 'writing', { title: `Dàn bài · ${wri.title}`, sk: 'wri', items: wri.outlineExercises }, ctx);
  };
  el.querySelector('#b45ToggleModel').onclick = () => {
    ui.showModel = !ui.showModel;
    ui.activeHighlight = null;
    viewBand45(el, ctx);
  };
  el.querySelectorAll('[data-hl]').forEach((btn) => {
    btn.onclick = () => {
      ui.activeHighlight = {
        key: btn.dataset.hl,
        phrase: btn.dataset.hlPhrase,
        note: btn.dataset.hlNote,
      };
      viewBand45(el, ctx);
    };
  });
  el.querySelector('#b45HlDict')?.addEventListener('click', (ev) => {
    const phrase = String(ui.activeHighlight?.phrase || '').trim();
    if (!phrase) return;
    if (/\s/.test(phrase) && ctx?.openDict) ctx.openDict(phrase);
    else openLookup(ev.currentTarget, phrase, { lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}` });
  });
  el.querySelector('#b45WriOpenRef').onclick = () => {
    ui.prevView = 'unit';
    ui.view = 'ref';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };

  const ta = el.querySelector('#b45Draft');
  const wcEl = el.querySelector('#b45Wc');
  const subBtn = el.querySelector('#b45SubmitWri');
  const repEl = el.querySelector('#b45Report');

  const getChecks = () => [...el.querySelectorAll('[data-wck]:checked')].map((x) => Number(x.dataset.wck));
  const saveDraft = () => {
    clearTimeout(ui.draftSaveT);
    const text = ta.value;
    const checks = getChecks();
    ui.draftSaveT = setTimeout(() => {
      updateMeta('band45', (m) => ({
        ...(m || {}),
        writingDrafts: { ...(m?.writingDrafts || {}), [unit.id]: { text, checks, ts: Date.now() } },
      }), {});
    }, 350);
  };

  // v1.98: đếm từ vựng của Unit đã dùng trong bài viết + gợi ý từ nên dùng thêm (ưu tiên từ đã nắm)
  const vCards = unit.lesson?.vocabulary?.cards || [];
  const wvEl = el.querySelector('#b45WVocab');
  const lvOf = levelOf(unit.id);
  let wvT = 0;
  const updWVocab = () => {
    const text = ta.value;
    const used = vCards.filter((c) => matchWord(text, c));
    const usedSet = new Set(used);
    const sugg = vCards.filter((c) => !usedSet.has(c)).sort((a, b) => lvOf(b) - lvOf(a)).slice(0, 6);
    const goal = 5;
    wvEl.innerHTML = `
      <div class="small"><b>🧠 Từ vựng Unit ${unit.num} đã dùng: <span style="color:${used.length >= goal ? 'var(--green)' : 'var(--blue-tx)'}">${used.length}</span></b> <span class="muted">· mục tiêu ≥ ${goal} từ để nhớ lâu</span></div>
      ${used.length ? `<div class="vp-fam" style="margin-top:6px">${used.map((c) => `<span class="b45-pill ok">✓ ${wrapEnglish(c.word)}</span>`).join('')}</div>` : ''}
      ${sugg.length ? `<div class="vp-fam" style="margin-top:6px"><span class="muted small">Thử dùng:</span> ${sugg.map((c) => `<span class="b45-pill" title="${esc(c.meaning)}">${wrapEnglish(c.word)} · ${esc(c.meaning)}</span>`).join('')}</div>` : ''}`;
  };
  updWVocab();

  ta.oninput = () => {
    clearTimeout(wvT);
    wvT = setTimeout(updWVocab, 250);
    const wc = wordsOf(ta.value).length;
    const ok = wc >= (wri.minWords || 150);
    wcEl.textContent = `${wc}/${wri.minWords} từ`;
    wcEl.style.color = ok ? 'var(--green)' : 'var(--muted)';
    subBtn.disabled = !ok;
    subBtn.textContent = ok
      ? `✅ Nộp bài hoàn chỉnh (${wc} từ) & Lưu vào Nhật ký Viết`
      : `🔒 Viết đủ ${wri.minWords} từ để nộp bài (${wc}/${wri.minWords})`;
    saveDraft();
  };
  el.querySelectorAll('[data-wck]').forEach((cb) => { cb.onchange = saveDraft; });

  el.querySelector('#b45Analyze').onclick = () => {
    const text = ta.value.trim();
    if (wordsOf(text).length < 15) { toast('Hãy viết ít nhất 15 từ để phân tích nhé!'); return; }
    const matchedWords = vCards.filter((c) => matchWord(text, c)).map((c) => c.word);
    repEl.innerHTML = qualityReportHTML(text, { mode: 'essay', minWords: wri.minWords || 150, task: wri.task, targetBand: '7.0+', matchedWords });
  };
  el.querySelector('#b45Gemini').onclick = () => {
    const text = ta.value.trim();
    if (wordsOf(text).length < 20) { toast('Hãy viết ít nhất 20 từ trước khi gửi chấm Gemini nhé!'); return; }
    openGeminiGrader({
      task: wri.task === 'task1' ? 'Task 1' : 'Task 2',
      type: wri.title,
      level: 'Band 7.0+',
      prompt: wri.prompt,
      text,
    }, toast);
  };
  subBtn.onclick = async () => {
    const text = ta.value.trim();
    const wc = wordsOf(text).length;
    if (wc < (wri.minWords || 150)) { toast(`Cần tối thiểu ${wri.minWords} từ để nộp bài.`); return; }
    subBtn.disabled = true;
    if (ctx?.onWritingSubmit) {
      const msg = await ctx.onWritingSubmit({
        unitId: unit.id,
        title: `Band 4–5 · Unit ${unit.num}: ${wri.title}`,
        task: wri.task,
        prompt: wri.prompt,
        text,
        words: wc,
      });
      toast(msg || '✅ Đã lưu bài viết & ghi nhận EXP Viết!', 3400);
    } else {
      toast('✅ Đã lưu bài viết của bạn!', 2800);
    }
    subBtn.disabled = false;
  };
}

/* ---- Tab 4: Boss Fight ---- */
function renderBossTabHTML(unit, boss, st) {
  return `
  <div class="card center" style="padding:22px 16px">
    <div style="font-size:2.8rem;line-height:1">${st?.pass ? '🏆' : '👹'}</div>
    <h3 style="margin:8px 0 4px">${esc(boss.title)}</h3>
    <div class="muted small">${esc(boss.desc || '10 câu tổng hợp Từ vựng · Ngữ pháp · Chính tả · Phát âm · Viết')}</div>
    <div class="row center" style="justify-content:center;gap:8px;margin:12px 0">
      <span class="tag blue">${boss.items.length} câu hỏi</span>
      <span class="tag yellow">❤️❤️❤️ 3 Tim</span>
      <span class="tag ${st?.pass ? 'green' : ''}">Đạt ≥ ${Math.round((boss.passRate || 0.7) * 100)}%</span>
    </div>
    ${st ? `<div class="small" style="margin-bottom:12px">Kỷ lục tốt nhất: <b>${st.best}/${st.total}</b> ${st.pass ? '· ✅ Đã hạ Boss' : '· Chưa hạ Boss'}</div>` : ''}
    <button class="btn primary" id="b45StartBoss" style="min-width:210px">${st?.pass ? '⚔️ Đấu lại Boss Fight' : '⚔️ Bắt đầu Boss Fight →'}</button>
  </div>`;
}

function bindBossTab(el, unit, boss, ctx) {
  el.querySelector('#b45StartBoss').onclick = () => {
    startQuiz(el, unit, 'boss', { title: boss.title, sk: 'all', passRate: boss.passRate || 0.7, items: boss.items }, ctx);
  };
}

/* ---------------- 3B. READING & LISTENING TABS (v1.91 → v1.92) ---------------- */
// Đầy đủ bài đọc & bài nghe chuẩn Complete IELTS Bands 4–5 (audio MP3 gốc + hình/sơ đồ WebP + transcript gốc + đáp án & giải thích tiếng Việt).
const RL_TYPE = {
  tfng: 'True / False / Not Given',
  ynng: 'Yes / No / Not Given',
  match: 'Nối thông tin (Matching)',
  heading: 'Chọn tiêu đề đoạn (Matching Headings)',
  short: 'Điền từ / Trả lời ngắn',
  label: 'Gắn nhãn sơ đồ / bản đồ',
  mcq: 'Trắc nghiệm (Multiple Choice)',
  multi: 'Chọn nhiều đáp án (Pick from a list)',
};
let rl = null; // { k, picks, submitted, showText:{}, rate, score, reward }

function rlState(unit, key) {
  const k = `${unit.id}:${key}`;
  if (!rl || rl.k !== k) rl = { k, picks: {}, submitted: false, showText: {}, rate: 1, score: 0, reward: '' };
  return rl;
}
function rlBlocks(data) { return data.passages || data.parts || []; }
function rlQuestions(data) { return rlBlocks(data).flatMap((b) => b.questions || []); }
function rlCorrect(q, pick) {
  if (q.type === 'multi' && Array.isArray(q.answer)) {
    const chosen = Array.isArray(pick) ? [...pick].sort((a, b) => a - b) : [];
    const ans = [...q.answer].sort((a, b) => a - b);
    return chosen.length === ans.length && chosen.every((v, idx) => v === ans[idx]);
  }
  if (q.options) return pick === q.answer;
  return [q.answer, ...(q.accept || [])].some((a) => norm(pick) === norm(a));
}
function rlLines(block) {
  return String(block.text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^([A-Z][\w .'-]{0,24}):\s+(.*)$/);
    return m ? { who: m[1], text: m[2], g: block.speakers?.[m[1]] || 'f' } : { who: '', text: l, g: 'f' };
  });
}
function rlImagesHTML(b) {
  const list = Array.isArray(b.images) ? b.images : (b.image ? [typeof b.image === 'string' ? { src: b.image } : b.image] : []);
  if (!list.length) return '';
  return list.map((im) => `
    <figure class="b45-fig">
      <img src="${esc(im.src)}" alt="${esc(im.alt || im.caption || b.title || 'Minh họa')}" loading="lazy" data-zoom-src="${esc(im.src)}" data-zoom-cap="${esc(im.caption || im.alt || '')}">
      <figcaption class="b45-figcap">${im.caption ? `<span>${esc(im.caption)}</span>` : ''}<span>🔍 Chạm ảnh để phóng to</span></figcaption>
    </figure>`).join('');
}
function rlWordBoxHTML(wb, opts = {}) {
  if (!wb || !Array.isArray(wb.items) || !wb.items.length) return '';
  const fmt = opts.plain ? esc : wrapSmart;
  return `<div class="b45-wordbox"><div class="b45-wordbox-title">📋 ${fmt(wb.title || 'Bảng lựa chọn')}</div><div class="b45-wordbox-grid">${wb.items.map((it) => `<div>${fmt(it)}</div>`).join('')}</div></div>`;
}
function openLightbox(src, caption) {
  document.querySelector('.b45-lightbox')?.remove();
  const ov = document.createElement('div');
  ov.className = 'b45-lightbox';
  ov.innerHTML = `<img src="${esc(src)}" alt="${esc(caption || '')}"><div class="b45-lightbox-bar"><span>${esc(caption || '')}</span><button type="button" class="btn" id="b45LbClose">✕ Đóng</button></div>`;
  ov.onclick = (e) => { if (e.target === ov || e.target.id === 'b45LbClose') ov.remove(); };
  document.body.appendChild(ov);
}

async function renderPracticeTestView(el, idx, prog, ctx) {
  clearFcKey();
  let pt;
  try {
    pt = await loadPracticeTest();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const doneMap = prog.done || {};
  const fakeUnit = { id: 'pt', num: 0, title: pt.title || 'IELTS Practice Test' };
  const tab = ui.ptTab === 'reading' ? 'reading' : 'listening';
  const data = pt[tab];
  const bodyHTML = data ? renderSkillTabHTML(fakeUnit, tab, data, doneMap[`pt:${tab}`]) : '<div class="card muted">Đang cập nhật.</div>';
  el.innerHTML = `
  <div class="row" style="margin-bottom:8px;gap:6px">
    <button class="btn" id="b45PtBack" style="min-height:34px;padding:4px 10px;font-size:.84rem">← 10 Units</button>
    <span class="grow"></span>
    <button class="btn" id="b45PtDict" style="min-height:34px;padding:4px 10px;font-size:.82rem">🔍 Tra từ</button>
    <span class="tag purple">Complete IELTS 4–5 · Practice Test</span>
  </div>
  <div class="card" style="padding:14px">
    <div class="row" style="gap:10px;align-items:center">
      <div class="sprint-uem">🎓</div>
      <div class="grow" style="min-width:0">
        <div style="font-weight:700;font-size:1.02rem">${esc(pt.title || 'IELTS Practice Test')}</div>
        <div class="muted small">${esc(pt.subtitle || 'Đề thi thử trọn bộ cuối sách Complete IELTS Bands 4–5')}</div>
      </div>
    </div>
    <div class="b45-tabs" style="margin-top:12px">
      <button class="${tab === 'listening' ? 'on' : ''} ${doneMap['pt:listening']?.pass ? 'done' : ''}" data-pttab="listening">${doneMap['pt:listening']?.pass ? '✓' : '🎧'} Listening</button>
      <button class="${tab === 'reading' ? 'on' : ''} ${doneMap['pt:reading']?.pass ? 'done' : ''}" data-pttab="reading">${doneMap['pt:reading']?.pass ? '✓' : '📖'} Reading</button>
    </div>
  </div>
  <div id="b45TabBody">${bodyHTML}</div>`;
  mountTapLookup(el, { enabled: () => !ui.examLock, lesson: 'Band 4–5 · IELTS Practice Test' });
  el.querySelector('#b45PtDict')?.addEventListener('click', () => ctx?.openDict?.(''));
  el.querySelector('#b45PtBack').onclick = () => {
    stopAllAudio(el);
    ui.view = 'hub';
    viewBand45(el, ctx);
    window.scrollTo?.(0, 0);
  };
  el.querySelectorAll('[data-pttab]').forEach((b) => {
    b.onclick = () => {
      stopAllAudio(el);
      ui.ptTab = b.dataset.pttab;
      viewBand45(el, ctx);
      window.scrollTo?.(0, 0);
    };
  });
  if (data) bindSkillTab(el, fakeUnit, tab, data, ctx);
}

// Mức nắm từ dùng chung cho các tab (Đọc/Nghe/Ngữ pháp/Viết)
let PROG_CACHE = null;
const levelOf = (unitId) => (c) => {
  const p = PROG_CACHE || {};
  return Math.max(p.wm?.[unitId]?.[c.word] || 0, p.fc?.[unitId]?.[c.word] ? 2 : 0);
};

function renderSkillTabHTML(unit, key, data, done) {
  const st = rlState(unit, key);
  const vCards = unit.lesson?.vocabulary?.cards || [];
  const isLis = key === 'listening';
  const locked = !!ui.examLock;
  const fmt = locked ? esc : wrapSmart;
  const qs = rlQuestions(data);
  let n = 0;
  const blocksHTML = rlBlocks(data).map((b, bi) => {
    const show = !isLis || st.showText[bi] || st.submitted;
    const paras = String(b.text || '').split('\n').filter((p) => p.trim());
    const used = new Set();
    const renderLine = (txt) => (locked ? esc(txt) : markVocab(txt, vCards, used, { wrapOther: true }));
    const textHTML = paras.map((p, k) => {
      const m = isLis && p.match(/^([A-Z][\w .'-]{0,24}):\s+(.*)$/);
      return `<p>${b.lettered ? `<b class="plet">${String.fromCharCode(65 + k)}</b> ` : ''}${m ? `<b class="who">${esc(m[1])}:</b> ${renderLine(m[2])}` : renderLine(p)}</p>`;
    }).join('');
    const usedHTML = !locked && used.size ? `<div class="vp-inpass small"><b>🧠 ${used.size} từ vựng Unit ${unit.num} trong bài</b> · chạm từ <mark class="vp-w">tô xanh</mark> để xem nghĩa & từ loại, chạm từ khác để tra từ điển<div class="vp-fam" style="margin-top:6px">${[...used].map((i) => `<span class="b45-pill">${wrapEnglish(vCards[i].word)}</span>`).join('')}</div></div>` : '';
    const qHTML = (b.questions || []).map((q, qi) => {
      const i = n++;
      const pick = st.picks[i];
      const ok = st.submitted && rlCorrect(q, pick);
      const prevType = qi > 0 ? b.questions[qi - 1].type : null;
      const head = (q.type !== prevType || q.note) ? `<div class="qtype">${esc(RL_TYPE[q.type] || 'Câu hỏi')}${q.note ? ` · ${fmt(q.note)}` : ''}</div>` : '';
      let body = '';
      if (q.type === 'multi' && Array.isArray(q.options)) {
        const chosen = Array.isArray(pick) ? pick : [];
        const ansArr = Array.isArray(q.answer) ? q.answer : [];
        body = `<div class="opts">${q.options.map((o, k) => {
          const isPicked = chosen.includes(k);
          const isRight = ansArr.includes(k);
          const cls = !st.submitted ? (isPicked ? 'sel' : '') : isRight ? 'right' : isPicked ? 'wrong' : '';
          return `<button class="btn opt ${cls}" data-rmq="${i}" data-rmo="${k}" data-rmax="${q.pickCount || ansArr.length || 2}" ${st.submitted ? 'disabled' : ''}>${esc(o)}</button>`;
        }).join('')}</div>`;
      } else if (q.options) {
        body = `<div class="opts${q.options.every((o) => String(o).length <= 9) ? ' inline' : ''}">${q.options.map((o, k) => {
          const cls = !st.submitted ? (pick === k ? 'sel' : '') : k === q.answer ? 'right' : pick === k ? 'wrong' : '';
          return `<button class="btn opt ${cls}" data-rq="${i}" data-ro="${k}" ${st.submitted ? 'disabled' : ''}>${esc(o)}</button>`;
        }).join('')}</div>`;
      } else {
        body = `<input type="text" data-rq="${i}" value="${esc(pick || '')}" ${st.submitted ? 'disabled' : ''} placeholder="Nhập câu trả lời..." autocomplete="off" autocapitalize="off" spellcheck="false">${st.submitted && !ok ? `<div class="small" style="color:var(--red)">Đáp án: ${esc(q.answer)}</div>` : ''}`;
      }
      return `<div class="q">${head}<div><b>${i + 1}.</b> ${fmt(q.q)}${st.submitted ? (ok ? ' ✅' : ' ❌') : ''}</div>${body}${st.submitted && q.explain ? `<div class="explain">${fmt(q.explain)}</div>` : ''}</div>`;
    }).join('');
    return `
    <div class="card">
      <div class="row" style="gap:8px;align-items:center">
        <div style="font-size:1.4rem">${b.em || (isLis ? '🎧' : '📖')}</div>
        <div class="grow" style="min-width:0">
          <b>${fmt(b.title || '')}</b>
          ${b.subtitle ? `<div class="muted small">${fmt(b.subtitle)}</div>` : ''}
          ${b.section ? `<div class="muted small">IELTS Listening · Section ${b.section}${b.track ? ` · ${esc(b.track)}` : ''}</div>` : ''}
        </div>
      </div>
      ${isLis ? (b.audio
        ? `<div class="b45-audio-box">
            <audio controls preload="metadata" src="${esc(b.audio)}" data-raudio="${bi}"></audio>
            <div class="b45-audio-ctrl">
              <button type="button" class="btn" data-rseek="${bi}" data-delta="-5">⏪ -5s</button>
              <button type="button" class="btn" data-rseek="${bi}" data-delta="5">⏩ +5s</button>
              <span class="grow"></span>
              <span class="muted small">Tốc độ:</span>
              <select data-raudiorate="${bi}">${[0.75, 0.85, 1, 1.15, 1.25].map((r) => `<option ${r === st.rate ? 'selected' : ''} value="${r}">${r}×</option>`).join('')}</select>
            </div>
          </div>`
        : `<div class="row" style="margin-top:10px;gap:6px">
            <button class="btn primary" data-rplay="${bi}">▶ Nghe</button>
            <button class="btn" data-rstop="${bi}" aria-label="Dừng">⏹</button>
            <select data-rrate style="width:auto">${[0.7, 0.8, 0.9, 1, 1.1].map((r) => `<option ${r === st.rate ? 'selected' : ''} value="${r}">${r}×</option>`).join('')}</select>
          </div>`)
        + (st.submitted ? '' : `<button class="btn block" style="margin-top:8px" data-rtog="${bi}">${show ? 'Ẩn lời bài nghe (Transcript)' : 'Hiện lời bài nghe (nên nghe trước, xem sau)'}</button>`) : ''}
      ${rlImagesHTML(b)}
      ${b.table ? tableHTML(b.table, { plain: locked }) : ''}
      ${b.wordBox ? rlWordBoxHTML(b.wordBox, { plain: locked }) : ''}
      ${show && textHTML ? `${usedHTML}<div class="passage" style="margin-top:12px">${textHTML}</div>` : ''}
      ${!isLis && b.glossary?.length ? `<details style="margin-top:4px"><summary class="small" style="cursor:pointer;font-weight:600">📒 Từ khó trong bài (${b.glossary.length})</summary><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">${b.glossary.map((g) => `<span class="tag">${locked ? esc(g.w) : wrapEnglish(g.w)} · ${esc(g.vi)}</span>`).join('')}</div></details>` : ''}
    </div>
    <div class="card"><h3 style="margin:0 0 6px">Câu hỏi${b.qTitle ? ` · ${fmt(b.qTitle)}` : ''}</h3>${qHTML}</div>`;
  }).join('');

  const total = qs.length;
  return `
  <div class="card" style="padding:14px">
    <div class="row" style="align-items:flex-start;gap:8px">
      <div class="grow" style="min-width:0">
        <b>${fmt(data.title)}</b>
        <div class="muted small" style="margin-top:2px">${esc(data.skill || '')}</div>
      </div>
      <span class="tag ${done?.pass ? 'green' : 'blue'}" style="flex:none">${done ? `${done.best}/${done.total}` : `${total} câu`}</span>
    </div>
    <div class="row small" style="margin-top:6px;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center">
      <span class="muted">⏱️ Khoảng ${data.timeMins || 15} phút · Đạt ≥ 60% để hoàn thành</span>
      <label class="row small b45-lk-tog"><input type="checkbox" id="b45ExamLock" ${locked ? 'checked' : ''}> 🔒 Chế độ thi (tắt tra từ)</label>
    </div>
    ${locked ? '' : `<div class="muted" style="font-size:.76rem;margin-top:4px">💡 Chạm bất kỳ từ tiếng Anh nào trong bài đọc, transcript, bảng hoặc câu hỏi để tra từ điển (0 EXP).</div>`}
    ${data.strategy?.length ? `<details style="margin-top:8px"><summary class="small" style="cursor:pointer;font-weight:600">💡 Chiến thuật làm bài (${data.strategy.length})</summary>
      ${data.strategy.map((s) => `<div class="note" style="margin-top:8px"><b>${fmt(s.heading)}</b><br>${fmt(s.tip)}</div>`).join('')}</details>` : ''}
  </div>
  ${blocksHTML}
  <div class="card">
    ${st.submitted
      ? `<p style="font-weight:700;margin:0 0 6px">Kết quả: ${st.score}/${total} (${Math.round((st.score / (total || 1)) * 100)}%)</p>${st.reward ? `<div class="rwline">${esc(st.reward)}</div>` : ''}<button class="btn block" id="b45RlRedo" style="margin-top:10px">Làm lại</button>`
      : `<button class="btn primary block" id="b45RlSubmit">Nộp bài (${total} câu)</button>`}
  </div>`;
}

function bindSkillTab(el, unit, key, data, ctx) {
  bindVocabMarks(el, unit.lesson?.vocabulary?.cards || [], levelOf(unit.id), {
    enabled: () => !ui.examLock,
    lesson: unit.id === 'pt' ? 'Band 4–5 · IELTS Practice Test' : `Band 4–5 · Unit ${unit.num}: ${unit.title}`,
  });
  const st = rlState(unit, key);
  const qs = rlQuestions(data);
  const blocks = rlBlocks(data);
  const redraw = () => viewBand45(el, ctx);
  el.querySelector('#b45ExamLock')?.addEventListener('change', (e) => {
    ui.examLock = e.target.checked;
    closeLookup();
    closeVocabPop();
    redraw();
  });
  el.querySelectorAll('audio[data-raudio]').forEach((a) => {
    a.playbackRate = st.rate || 1;
    a.addEventListener('play', () => {
      el.querySelectorAll('audio[data-raudio]').forEach((other) => { if (other !== a) other.pause(); });
    });
  });
  el.querySelectorAll('[data-rseek]').forEach((b) => {
    b.onclick = () => {
      const a = el.querySelector(`audio[data-raudio="${b.dataset.rseek}"]`);
      if (a) a.currentTime = Math.max(0, Math.min(a.duration || 1e9, (a.currentTime || 0) + Number(b.dataset.delta || 0)));
    };
  });
  el.querySelectorAll('[data-raudiorate]').forEach((s) => {
    s.onchange = (e) => {
      st.rate = Number(e.target.value) || 1;
      const a = el.querySelector(`audio[data-raudio="${s.dataset.raudiorate}"]`);
      if (a) a.playbackRate = st.rate;
    };
  });
  el.querySelectorAll('[data-zoom-src]').forEach((im) => {
    im.onclick = () => openLightbox(im.dataset.zoomSrc, im.dataset.zoomCap);
  });
  el.querySelectorAll('[data-rplay]').forEach((b) => {
    b.onclick = () => speakDialog(rlLines(blocks[+b.dataset.rplay]), st.rate);
  });
  el.querySelectorAll('[data-rstop]').forEach((b) => { b.onclick = () => stopAllAudio(el); });
  el.querySelectorAll('[data-rrate]').forEach((s) => { s.onchange = (e) => { st.rate = +e.target.value; }; });
  el.querySelectorAll('[data-rtog]').forEach((b) => {
    b.onclick = () => { st.showText[b.dataset.rtog] = !st.showText[b.dataset.rtog]; redraw(); };
  });
  el.querySelectorAll('button[data-ro]').forEach((b) => {
    b.onclick = () => {
      st.picks[b.dataset.rq] = +b.dataset.ro;
      b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b));
    };
  });
  el.querySelectorAll('button[data-rmo]').forEach((b) => {
    b.onclick = () => {
      const qi = b.dataset.rmq;
      const opt = +b.dataset.rmo;
      const max = +b.dataset.rmax || 2;
      const cur = Array.isArray(st.picks[qi]) ? [...st.picks[qi]] : [];
      const pos = cur.indexOf(opt);
      if (pos >= 0) cur.splice(pos, 1);
      else if (cur.length < max) cur.push(opt);
      else { toast(`Chỉ chọn tối đa ${max} đáp án cho câu này.`); return; }
      st.picks[qi] = cur;
      b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', cur.includes(+x.dataset.rmo)));
    };
  });
  el.querySelectorAll('input[data-rq]').forEach((inp) => { inp.oninput = () => { st.picks[inp.dataset.rq] = inp.value; }; });
  el.querySelector('#b45RlRedo')?.addEventListener('click', () => {
    stopAllAudio(el);
    rl = null;
    redraw();
    window.scrollTo?.(0, 0);
  });
  el.querySelector('#b45RlSubmit')?.addEventListener('click', async (e) => {
    const unanswered = qs.filter((q, i) => {
      if (q.type === 'multi') return !Array.isArray(st.picks[i]) || !st.picks[i].length;
      return q.options ? st.picks[i] === undefined : !norm(st.picks[i]);
    }).length;
    if (unanswered === qs.length) { toast('Bạn chưa trả lời câu nào. Làm bài trước rồi nộp nhé!'); return; }
    if (st.submitted) return;
    e.currentTarget.disabled = true;
    stopAllAudio(el);
    st.submitted = true;
    const score = qs.reduce((n, q, i) => n + (rlCorrect(q, st.picks[i]) ? 1 : 0), 0);
    const total = qs.length;
    const passed = total ? score / total >= 0.6 : false;
    st.score = score;
    const dkey = `${unit.id}:${key}`;
    await updateMeta('band45', (m) => {
      const prev = m?.done?.[dkey];
      return {
        ...(m || {}),
        migratedFromSprint: true,
        done: { ...(m?.done || {}), [dkey]: { best: Math.max(prev?.best || 0, score), total, pass: !!(prev?.pass || passed), ts: Date.now() } },
      };
    }, { done: {} });
    if (ctx?.onQuestDone) {
      const meta = MODULE_META.find((m) => m.key === key);
      st.reward = await ctx.onQuestDone({ unitId: unit.id, qKey: key, sk: meta?.sk || 'rea', score, total, isBoss: false, passed }) || '';
    }
    redraw();
  });
}

/* ---------------- 4. INTERACTIVE QUIZ RUNNER (7 TYPES) ---------------- */
function startQuiz(el, unit, qKey, quest, ctx) {
  activeRun = {
    unit,
    qKey,
    quest,
    idx: 0,
    score: 0,
    hearts: qKey === 'boss' ? 3 : 99,
    maxHearts: 3,
    answered: false,
    ctx,
  };
  ui.view = 'quiz';
  renderQuestion(el, activeRun);
  window.scrollTo?.(0, 0);
}

function renderQuestion(el, run) {
  const { unit, qKey, quest, idx } = run;
  const total = quest.items.length;
  const isBoss = qKey === 'boss';
  if (idx >= total || (isBoss && run.hearts <= 0)) return finishRun(el, run);

  const it = quest.items[idx];
  run.answered = false;
  const bossHpLeft = Math.max(0, total - run.score);
  const heartsStr = '❤️'.repeat(Math.max(0, run.hearts)) + '🖤'.repeat(Math.max(0, run.maxHearts - run.hearts));

  el.innerHTML = `
  <div class="row" style="margin-bottom:8px">
    <button class="btn" id="spExit" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Về Unit ${unit.num}</button>
    <span class="grow"></span>
    <span class="tag blue">Unit ${unit.num} · ${idx + 1}/${total}</span>
  </div>
  <div class="progress"><i style="width:${Math.round((idx / total) * 100)}%"></i></div>
  ${isBoss ? `
  <div class="sprint-boss-hud">
    <div>
      <div style="font-weight:700;font-size:.92rem">👹 ${esc(quest.title)}</div>
      <div class="hpbar" style="width:160px"><i style="width:${Math.round((bossHpLeft / total) * 100)}%"></i></div>
      <div class="muted" style="font-size:.74rem">HP Boss: ${bossHpLeft}/${total}</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:1.05rem">${heartsStr}</div>
      <div class="muted" style="font-size:.74rem">Đúng: <b>${run.score}</b>/${idx}</div>
    </div>
  </div>` : ''}
  <div class="card">
    <div class="row" style="margin-bottom:8px;align-items:flex-start">
      <div class="grow" style="font-weight:600;font-size:1rem;line-height:1.4">${isBoss ? esc(it.q) : wrapSmart(it.q)}</div>
      ${it.speak ? `<button class="btn" id="spSpeak" style="min-height:34px;padding:4px 10px;font-size:.84rem" aria-label="Nghe phát âm">🔊 Nghe</button>` : ''}
    </div>
    ${it.table ? tableHTML(it.table, { plain: isBoss }) : ''}
    <div id="spBody"></div>
    <div id="spFeed"></div>
  </div>`;

  mountTapLookup(el, {
    enabled: () => !isBoss || run.answered,
    lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}`,
  });
  el.querySelector('#spExit').onclick = () => {
    activeRun = null;
    ui.view = 'unit';
    viewBand45(el, run.ctx);
  };
  el.querySelector('#spSpeak')?.addEventListener('click', () => speak(it.speak));

  const body = el.querySelector('#spBody');
  const feed = el.querySelector('#spFeed');

  const doneOne = (ok, customMsg = '') => {
    if (run.answered) return;
    run.answered = true;
    if (ok) run.score += 1;
    else if (isBoss) run.hearts = Math.max(0, run.hearts - 1);
    const dead = isBoss && run.hearts <= 0;
    const explainText = it.explanation || it.explain || '';
    feed.innerHTML = `
      <div class="explain" style="border-left-color:${ok ? 'var(--green)' : 'var(--red)'};background:${ok ? 'var(--green-bg)' : 'var(--red-bg)'}">
        <b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng'}</b>${customMsg ? ` · ${esc(customMsg)}` : ''}<br>
        ${wrapSmart(explainText)}
      </div>
      <button class="btn primary block" id="spNext" style="margin-top:10px">
        ${dead ? 'Xem kết quả trận Boss →' : idx + 1 >= total ? 'Hoàn thành bài luyện →' : 'Câu tiếp theo →'}
      </button>`;
    const nextBtn = feed.querySelector('#spNext');
    nextBtn.onclick = () => {
      run.idx += 1;
      renderQuestion(el, run);
    };
    nextBtn.focus?.();
  };

  if (it.type === 'mcq') renderMcq(body, it, doneOne);
  else if (it.type === 'fill') renderFill(body, it, doneOne);
  else if (it.type === 'spot') renderSpot(body, it, doneOne);
  else if (it.type === 'match') renderMatch(body, it, doneOne);
  else if (it.type === 'sort') renderSort(body, it, doneOne);
  else if (it.type === 'multi') renderMulti(body, it, doneOne);
  else if (it.type === 'order') renderOrder(body, it, doneOne);
}

function renderMcq(body, it, doneOne) {
  const indexed = shuffle(it.opts.map((text, i) => ({ text, ok: i === it.a })));
  body.innerHTML = `<div class="opts">${indexed.map((o, i) => `<button class="btn opt" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`;
  const btns = [...body.querySelectorAll('button')];
  btns.forEach((b, i) => {
    b.onclick = () => {
      btns.forEach((x, j) => {
        x.disabled = true;
        if (indexed[j].ok) x.classList.add('right');
      });
      if (!indexed[i].ok) b.classList.add('wrong');
      doneOne(indexed[i].ok);
    };
  });
}

function renderFill(body, it, doneOne) {
  body.innerHTML = `
    <div class="row" style="margin-top:6px">
      <input type="text" id="spInp" placeholder="Nhập đáp án..." autocomplete="off" autocapitalize="none" spellcheck="false" class="grow">
      <button class="btn primary" id="spChk">Kiểm tra</button>
    </div>`;
  const inp = body.querySelector('#spInp');
  const chk = body.querySelector('#spChk');
  const submit = () => {
    const val = norm(inp.value);
    if (!val) { toast('Hãy nhập đáp án trước nhé'); return; }
    const ok = it.a.some((ans) => norm(ans) === val);
    inp.disabled = true; chk.disabled = true;
    doneOne(ok, ok ? '' : `Đáp án đúng: ${it.a[0]}`);
  };
  chk.onclick = submit;
  inp.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
  inp.focus?.();
}

function renderSpot(body, it, doneOne) {
  const words = it.s.split(/\s+/);
  let picked = false;
  body.innerHTML = `
    <div class="muted small" style="margin-bottom:4px">Bước 1: Chạm vào từ bị SAI trong câu</div>
    <div class="sprint-words">${words.map((w, i) => `<button class="sprint-wbtn" data-wi="${i}">${esc(w)}</button>`).join('')}</div>
    <div id="spFix"></div>`;
  const wbtns = [...body.querySelectorAll('[data-wi]')];
  const fixBox = body.querySelector('#spFix');
  wbtns.forEach((b) => {
    b.onclick = () => {
      if (picked) return;
      const wi = Number(b.dataset.wi);
      if (wi !== it.w) {
        b.classList.add('bad');
        toast('Chưa phải từ này — thử chạm từ khác nhé!');
        return;
      }
      picked = true;
      wbtns.forEach((x) => { x.disabled = true; });
      b.classList.add('sel');
      const opts = shuffle(it.fix.map((text, i) => ({ text, ok: i === it.a })));
      fixBox.innerHTML = `<div class="muted small" style="margin:8px 0 6px">Bước 2: Chọn cách sửa đúng cho "<b>${esc(words[wi])}</b>"</div>
        <div class="opts">${opts.map((o, i) => `<button class="btn opt" data-fi="${i}">${esc(o.text)}</button>`).join('')}</div>`;
      const fbtns = [...fixBox.querySelectorAll('[data-fi]')];
      fbtns.forEach((fb, i) => {
        fb.onclick = () => {
          fbtns.forEach((x, j) => { x.disabled = true; if (opts[j].ok) x.classList.add('right'); });
          if (!opts[i].ok) fb.classList.add('wrong');
          doneOne(opts[i].ok);
        };
      });
    };
  });
}

function renderMatch(body, it, doneOne) {
  const left = shuffle(it.pairs.map((p, i) => ({ id: i, text: p[0] })));
  const right = shuffle(it.pairs.map((p, i) => ({ id: i, text: p[1] })));
  let selL = null;
  let mistakes = 0;
  let solved = 0;

  body.innerHTML = `
    <div class="muted small" style="margin-bottom:6px">Chạm 1 ô bên trái rồi chạm nghĩa/đồng nghĩa tương ứng bên phải</div>
    <div class="match">
      <div style="display:flex;flex-direction:column;gap:6px">${left.map((x) => `<button class="btn" data-ml="${x.id}">${esc(x.text)}</button>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${right.map((x) => `<button class="btn" data-mr="${x.id}">${esc(x.text)}</button>`).join('')}</div>
    </div>`;

  const lBtns = [...body.querySelectorAll('[data-ml]')];
  const rBtns = [...body.querySelectorAll('[data-mr]')];

  lBtns.forEach((b) => {
    b.onclick = () => {
      if (b.classList.contains('gone')) return;
      lBtns.forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      selL = b;
    };
  });
  rBtns.forEach((rb) => {
    rb.onclick = () => {
      if (!selL || rb.classList.contains('gone')) return;
      if (selL.dataset.ml === rb.dataset.mr) {
        selL.classList.remove('sel');
        selL.classList.add('gone');
        rb.classList.add('gone');
        selL = null;
        solved += 1;
        if (solved >= it.pairs.length) {
          doneOne(mistakes <= 2, mistakes === 0 ? 'Ghép chuẩn 100%!' : `Nhầm ${mistakes} lần`);
        }
      } else {
        mistakes += 1;
        rb.classList.add('shake');
        setTimeout(() => rb.classList.remove('shake'), 320);
      }
    };
  });
}

function renderSort(body, it, doneOne) {
  const rows = shuffle(it.items.map((x, i) => ({ id: i, text: x[0], ans: x[1] })));
  const picks = new Array(rows.length).fill(-1);

  body.innerHTML = `
    <div class="gc-sort">
      ${rows.map((r, ri) => `
      <div class="gc-srow" data-sr="${ri}">
        <div class="row" style="justify-content:space-between">
          <span style="font-weight:500">${esc(r.text)}</span>
          ${/^[a-zA-Z\s()'-]+$/.test(r.text) && r.text.length <= 24 ? `<button class="spk" data-say="${esc(r.text.replace(/\s*\(.*?\)/g, ''))}" aria-label="Nghe">🔊</button>` : ''}
        </div>
        <div class="gc-seg">
          ${it.bins.map((b, bi) => `<button data-pick="${ri}:${bi}">${esc(b)}</button>`).join('')}
        </div>
      </div>`).join('')}
    </div>
    <button class="btn primary block" id="spSortChk" style="margin-top:10px">Kiểm tra phân loại</button>`;

  body.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => speak(b.dataset.say); });
  body.querySelectorAll('[data-pick]').forEach((b) => {
    b.onclick = () => {
      const [ri, bi] = b.dataset.pick.split(':').map(Number);
      picks[ri] = bi;
      const rowEl = body.querySelector(`[data-sr="${ri}"]`);
      rowEl.querySelectorAll('[data-pick]').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
    };
  });
  body.querySelector('#spSortChk').onclick = (e) => {
    if (picks.includes(-1)) { toast('Hãy chọn nhóm cho tất cả các mục nhé'); return; }
    e.currentTarget.disabled = true;
    let rightN = 0;
    rows.forEach((r, ri) => {
      const rowEl = body.querySelector(`[data-sr="${ri}"]`);
      const ok = picks[ri] === r.ans;
      if (ok) rightN += 1;
      rowEl.classList.add(ok ? 'good' : 'bad');
      rowEl.querySelectorAll('[data-pick]').forEach((x) => {
        x.disabled = true;
        const bi = Number(x.dataset.pick.split(':')[1]);
        if (bi === r.ans) x.classList.add('ans');
      });
    });
    doneOne(rightN === rows.length, `Đúng ${rightN}/${rows.length} mục`);
  };
}

function renderMulti(body, it, doneOne) {
  const sel = new Set();
  body.innerHTML = `
    <div class="muted small" style="margin-bottom:4px">Chạm để chọn (hoặc bỏ chọn) tất cả các từ cần nhấn mạnh:</div>
    <div class="sprint-words">${it.words.map((w, i) => `<button class="sprint-wbtn" data-mi="${i}">${esc(w)}</button>`).join('')}</div>
    <button class="btn primary block" id="spMultiChk" style="margin-top:8px">Kiểm tra (${it.a.length} từ)</button>`;

  const btns = [...body.querySelectorAll('[data-mi]')];
  btns.forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.mi);
      if (sel.has(i)) { sel.delete(i); b.classList.remove('sel'); }
      else { sel.add(i); b.classList.add('sel'); }
    };
  });
  body.querySelector('#spMultiChk').onclick = (e) => {
    if (!sel.size) { toast('Hãy chọn ít nhất 1 từ nhé'); return; }
    e.currentTarget.disabled = true;
    const ansSet = new Set(it.a);
    const exact = sel.size === ansSet.size && [...sel].every((x) => ansSet.has(x));
    btns.forEach((b) => {
      const i = Number(b.dataset.mi);
      b.disabled = true;
      b.classList.remove('sel');
      if (ansSet.has(i)) b.classList.add('ok');
      else if (sel.has(i)) b.classList.add('bad');
    });
    doneOne(exact, exact ? '' : `Các từ cần nhấn: ${it.a.map((i) => it.words[i]).join(', ')}`);
  };
}

function renderOrder(body, it, doneOne) {
  const pool = shuffle(it.steps.map((text, i) => ({ id: i, text })));
  const picked = [];

  const redraw = () => {
    body.innerHTML = `
      <div class="muted small" style="margin-bottom:4px">Thứ tự bạn chọn (chạm vào mục đã chọn để bỏ ra):</div>
      <div class="sprint-order-slot">
        ${picked.length ? picked.map((p, idx) => `<button class="sprint-order-chip" data-rm="${idx}"><b>${idx + 1}.</b><span>${esc(p.text)}</span></button>`).join('') : '<span class="muted small">Chạm các khối bên dưới theo đúng thứ tự từ Mở bài → Kết bài...</span>'}
      </div>
      <div class="sprint-order-list">
        ${pool.map((p) => {
          const used = picked.some((x) => x.id === p.id);
          return `<button class="sprint-order-item ${used ? 'picked' : ''}" data-add="${p.id}" ${used ? 'disabled' : ''}>${esc(p.text)}</button>`;
        }).join('')}
      </div>
      <button class="btn primary block" id="spOrdChk" style="margin-top:8px" ${picked.length < pool.length ? 'disabled' : ''}>Kiểm tra dàn bài</button>`;

    body.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => {
        const item = pool.find((x) => x.id === Number(b.dataset.add));
        if (item) { picked.push(item); redraw(); }
      };
    });
    body.querySelectorAll('[data-rm]').forEach((b) => {
      b.onclick = () => { picked.splice(Number(b.dataset.rm), 1); redraw(); };
    });
    const chk = body.querySelector('#spOrdChk');
    if (chk) chk.onclick = () => {
      const ok = picked.every((p, idx) => p.id === idx);
      chk.disabled = true;
      body.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      doneOne(ok, ok ? 'Xếp chuẩn dàn bài!' : 'Thứ tự chuẩn: ' + it.steps.map((s, i) => `${i + 1}) ${s.split(':')[0]}`).join(' → '));
    };
  };
  redraw();
}

async function finishRun(el, run) {
  const { unit, qKey, quest, score, ctx } = run;
  const total = quest.items.length;
  const isBoss = qKey === 'boss';
  const ratio = total ? score / total : 0;
  const passed = isBoss ? (run.hearts > 0 && ratio >= (quest.passRate || 0.7)) : ratio >= 0.6;
  const key = `${unit.id}:${qKey}`;

  await updateMeta('band45', (m) => {
    const prev = m?.done?.[key];
    const best = Math.max(prev?.best || 0, score);
    return {
      ...(m || {}),
      migratedFromSprint: true,
      done: {
        ...(m?.done || {}),
        [key]: { best, total, pass: !!(prev?.pass || passed), ts: Date.now() },
      },
    };
  }, { done: {} });

  let rewardMsg = '';
  if (ctx?.onQuestDone) {
    rewardMsg = await ctx.onQuestDone({ unitId: unit.id, qKey, sk: quest.sk || 'voc', score, total, isBoss, passed });
  }

  activeRun = null;
  el.innerHTML = `
  <div class="card center" style="padding:24px 18px">
    <div style="font-size:3rem;line-height:1">${passed ? (isBoss ? '🏆' : '🎉') : '💪'}</div>
    <h2 style="margin:10px 0 4px">${passed ? (isBoss ? `Hạ gục ${esc(quest.title)}!` : 'Hoàn thành Bài luyện!') : 'Chưa đạt mốc — Thử lại nhé!'}</h2>
    <div class="muted">Unit ${unit.num}: ${esc(unit.title)} · <b>${score}/${total}</b> câu đúng (${Math.round(ratio * 100)}%)</div>
    ${rewardMsg ? `<div class="rwline">${esc(rewardMsg)}</div>` : ''}
    <div class="row" style="margin-top:16px;justify-content:center">
      <button class="btn primary" id="spBackUnit">← Về Unit ${unit.num}</button>
      <button class="btn" id="spRetry">Làm lại bài này</button>
    </div>
  </div>`;

  el.querySelector('#spBackUnit').onclick = () => {
    ui.view = 'unit';
    viewBand45(el, ctx);
  };
  el.querySelector('#spRetry').onclick = () => {
    startQuiz(el, unit, qKey, quest, ctx);
  };
}

/* ---------------- 5. DEEP 4-LAYER FLASHCARD VIEW ---------------- */
function renderFlashcard(el, fc) {
  clearFcKey();
  const { unit, allCards, queue, idx, flipped, onlyUnseen, knownSet, ctx } = fc;
  const totalAll = allCards.length;
  const knownCount = knownSet.size;
  const card = queue[idx];

  const header = `
  <div class="row" style="margin-bottom:8px;gap:6px">
    <button class="btn" id="fcExit" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Unit ${unit.num}</button>
    <span class="grow"></span>
    <button class="btn" id="fcDict" style="min-height:32px;padding:3px 9px;font-size:.78rem">🔍 Tra từ</button>
    <button class="btn ${onlyUnseen ? 'primary' : ''}" id="fcFilter" style="min-height:32px;padding:3px 9px;font-size:.78rem">${onlyUnseen ? 'Chỉ thẻ chưa thuộc' : 'Tất cả thẻ'}</button>
    <button class="btn" id="fcShuffle" style="min-height:32px;padding:3px 9px;font-size:.78rem">🔀 Trộn</button>
  </div>
  <div class="row small muted" style="margin-bottom:4px">
    <span>🃏 <b>Unit ${unit.num}: ${esc(unit.title)}</b></span>
    <span class="grow"></span>
    <span>Đã thuộc: <b>${knownCount}/${totalAll}</b></span>
  </div>
  <div class="progress"><i style="width:${Math.round((knownCount / Math.max(1, totalAll)) * 100)}%"></i></div>`;

  const backToUnit = () => {
    activeFc = null;
    ui.view = 'unit';
    viewBand45(el, ctx);
  };

  if (!card) {
    el.innerHTML = `${header}
    <div class="card center" style="padding:26px 18px">
      <div style="font-size:3rem;line-height:1">🎉</div>
      <h2 style="margin:10px 0 4px">Hoàn thành lượt Flashcard Unit ${unit.num}!</h2>
      <div class="muted">Bạn đã đánh dấu thuộc <b>${knownCount}/${totalAll}</b> từ vựng cốt lõi.</div>
      <div class="row" style="margin-top:16px;justify-content:center">
        <button class="btn primary" id="fcBack">← Về Unit ${unit.num}</button>
        <button class="btn" id="fcRestart">Ôn lại từ đầu</button>
      </div>
    </div>`;
    el.querySelector('#fcExit').onclick = backToUnit;
    el.querySelector('#fcBack').onclick = backToUnit;
    el.querySelector('#fcRestart').onclick = () => {
      fc.onlyUnseen = false; fc.queue = [...allCards]; fc.idx = 0; fc.flipped = false;
      renderFlashcard(el, fc);
    };
    el.querySelector('#fcFilter').onclick = () => {
      fc.onlyUnseen = !fc.onlyUnseen;
      fc.queue = fc.onlyUnseen ? allCards.filter((c) => !knownSet.has(c.word)) : [...allCards];
      fc.idx = 0; fc.flipped = false;
      renderFlashcard(el, fc);
    };
    el.querySelector('#fcShuffle').onclick = () => {
      fc.queue = shuffle(fc.onlyUnseen ? allCards.filter((c) => !knownSet.has(c.word)) : [...allCards]);
      fc.idx = 0; fc.flipped = false;
      renderFlashcard(el, fc);
    };
    return;
  }

  const isKnown = knownSet.has(card.word);
  const speakWord = card.word.split('→')[0].replace(/\s*\+.*$/, '').trim();
  const deepCard = {
    type: 'vocab',
    front: speakWord,
    back: card.meaning,
    ipa: card.ipa || '',
    pos: card.pos || '',
    posVi: card.posVi || '',
    level: card.level || 'B1',
    register: card.register || 'neutral',
    img: card.img || unit.em || '📘',
    usage: card.usage || '',
    ieltsUse: card.ieltsUse || '',
    pitfall: card.pitfall || card.note || '',
    examples: Array.isArray(card.examples) && card.examples.length ? card.examples : (card.example ? [{ en: card.example, vi: card.example_vi || '' }] : []),
    collocs: card.collocs || [],
    synonyms: card.synonyms || [],
    antonyms: card.antonyms || [],
    family: card.family || [],
  };

  el.innerHTML = `${header}
  <div class="card flash ${flipped ? 'vc-open' : ''}" id="fcCard" style="min-height:260px;text-align:left;cursor:pointer">
    <div class="row" style="margin-bottom:8px">
      <span class="tag">${idx + 1}/${queue.length}</span>
      ${isKnown ? '<span class="tag green">✓ Đã thuộc</span>' : ''}
      <span class="grow"></span>
      ${cardMetaBadgesHTML(deepCard)}
    </div>
    <div class="center">
      <div class="front">${esc(card.word)}</div>
      ${deepCard.ipa ? `<div class="vc-ipa">${esc(deepCard.ipa)}</div>` : ''}
      ${cardToolsHTML(deepCard, { accent: 'en-GB' })}
    </div>
    ${flipped ? `
      ${deepCard.img ? `<div class="pic big">${esc(deepCard.img)}</div>` : ''}
      <div class="back center" style="font-weight:700;color:var(--blue-tx);margin:10px 0 8px">${esc(card.meaning)}</div>
      ${deepCardSectionsHTML(deepCard, { pool: [], masked: false })}
    ` : `<div class="muted small center" style="margin-top:16px">Nghĩ ra câu trả lời trước, rồi chạm hoặc bấm <b>Space</b> để xem</div>`}
  </div>
  ${flipped ? `
  <div class="row" style="margin-top:10px">
    <button class="btn grow" id="fcAgain" style="border-color:var(--red);color:var(--red)">🔁 Cần ôn lại (←)</button>
    <button class="btn primary grow" id="fcGood">✅ Đã thuộc (→)</button>
  </div>` : `
  <button class="btn primary block" id="fcFlipBtn" style="margin-top:10px">Lật thẻ xem giải thích 4 tầng</button>`}`;

  const fcCardEl = el.querySelector('#fcCard');
  bindDeepCard(fcCardEl, deepCard);
  if (flipped) wrapDomLookup(fcCardEl, '.vc-exen, .vc-txt, .vc-ielts, .vc-pit');
  mountTapLookup(el, { lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}` });
  el.querySelector('#fcDict')?.addEventListener('click', (ev) => {
    if (ctx?.openDict) ctx.openDict(speakWord);
    else openLookup(ev.currentTarget, speakWord, { lesson: `Band 4–5 · Unit ${unit.num}: ${unit.title}` });
  });

  const saveKnown = async (word, val) => {
    if (val) knownSet.add(word);
    else knownSet.delete(word);
    await updateMeta('band45', (m) => ({
      ...(m || {}),
      migratedFromSprint: true,
      fc: { ...(m?.fc || {}), [unit.id]: { ...(m?.fc?.[unit.id] || {}), [word]: val } },
    }), { done: {}, fc: {} });
  };

  const doFlip = () => { fc.flipped = !fc.flipped; renderFlashcard(el, fc); };
  const doAgain = async () => {
    await saveKnown(card.word, false);
    fc.queue.push(card); fc.idx += 1; fc.flipped = false;
    renderFlashcard(el, fc);
  };
  const doGood = async () => {
    await saveKnown(card.word, true);
    fc.idx += 1; fc.flipped = false;
    renderFlashcard(el, fc);
  };

  el.querySelector('#fcExit').onclick = backToUnit;
  el.querySelector('#fcCard').onclick = (e) => {
    if (e.target.closest('button, a, .tw')) return;
    doFlip();
  };
  el.querySelector('#fcFlipBtn')?.addEventListener('click', doFlip);
  el.querySelector('#fcAgain')?.addEventListener('click', doAgain);
  el.querySelector('#fcGood')?.addEventListener('click', doGood);
  el.querySelector('#fcFilter').onclick = () => {
    fc.onlyUnseen = !fc.onlyUnseen;
    fc.queue = fc.onlyUnseen ? allCards.filter((c) => !knownSet.has(c.word)) : [...allCards];
    fc.idx = 0; fc.flipped = false;
    renderFlashcard(el, fc);
  };
  el.querySelector('#fcShuffle').onclick = () => {
    fc.queue = shuffle(fc.onlyUnseen ? allCards.filter((c) => !knownSet.has(c.word)) : [...allCards]);
    fc.idx = 0; fc.flipped = false;
    renderFlashcard(el, fc);
  };

  fc.onKey = (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); doFlip(); }
    else if (fc.flipped && e.key === 'ArrowLeft') { e.preventDefault(); doAgain(); }
    else if (fc.flipped && e.key === 'ArrowRight') { e.preventDefault(); doGood(); }
  };
  window.addEventListener('keydown', fc.onKey);
}
