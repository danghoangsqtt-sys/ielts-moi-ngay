// 🗣️ Speaking Studio cho Ôn Tập Trung Band 4–5 (Phase 41C).
// 4 tab con: Phát âm & Cụm 7.0+ · Part 1 · Part 2 Cue Card · Part 3 Thảo luận.
// Hỗ trợ micro kép (SpeechRecognition + fallback MediaRecorder), test seam window.__spTest,
// đếm từ vựng Unit nói được (matchWord), chống cày thưởng (anti-farm) và Gemini Live.
import { esc, haptic, toast, wordsOf } from './utils.js';
import { updateMeta } from './db.js';
import * as speech from './speech.js';
import { openGeminiSpeaking } from './write-check.js';
import { wrapEnglish, wrapSmart } from './b45-lookup.js';
import { matchWord } from './b45-vocab-path.js';

// Cho phép bài kiểm thử trình duyệt thay micro bằng dữ liệu giả (window.__spTest = { SR, recognize, recorder }).
const io = () => window.__spTest || speech;
const canSR = () => !!io().SR && !srBroken;

const SUB_TABS = [
  { key: 'pron', icon: '🎵', label: 'Phát âm & Cụm 7.0+' },
  { key: 'p1', icon: '💬', label: 'Part 1' },
  { key: 'p2', icon: '🃏', label: 'Part 2 Cue Card' },
  { key: 'p3', icon: '🧠', label: 'Part 3 Thảo luận' },
];

const AREA_META = {
  cause: { label: 'Nguyên nhân & Hệ quả', cls: 'yellow' },
  comparison: { label: 'So sánh & Đối chiếu', cls: 'blue' },
  speculation: { label: 'Dự đoán tương lai', cls: 'purple' },
  evaluation: { label: 'Đánh giá & Quan điểm', cls: 'green' },
};

const FN_CLS = {
  natural: 'blue',
  opener: 'blue',
  discourse: 'blue',
  filler: 'blue',
  emotional: 'purple',
  attitude: 'purple',
  feeling: 'purple',
  hedging: 'yellow',
  nuance: 'yellow',
  concession: 'yellow',
  idiom: 'green',
  collocation: 'green',
  lexical: 'green',
};

const STYLE_ID = 'b45SpkStyle';
const CSS = `
.b45-spk{display:flex;flex-direction:column;gap:12px;min-width:0}
.b45-spk-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
.b45-spk-title{margin:0;font-size:1.02rem;font-weight:700;line-height:1.3}
.b45-spk-pbar{height:5px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:8px}
.b45-spk-pbar i{display:block;height:100%;background:var(--green);transition:width .25s ease}
.b45-spk-subtabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.b45-spk-subtabs::-webkit-scrollbar{display:none}
.b45-spk-subtabs button{flex:1 0 auto;min-height:38px;padding:6px 10px;border-radius:999px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--muted);font-size:.82rem;font-weight:600;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.b45-spk-subtabs button.on{background:var(--blue);border-color:var(--blue);color:#fff}
.b45-spk-subtabs button.done:not(.on){background:var(--green-bg);border-color:color-mix(in srgb,var(--green) 35%,transparent);color:var(--green)}
.b45-spk-qnav{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.b45-spk-qpill{min-height:34px;padding:4px 10px;border-radius:999px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);font-size:.8rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.b45-spk-qpill.on{background:var(--blue);border-color:var(--blue);color:#fff}
.b45-spk-qpill.done:not(.on){background:var(--green-bg);border-color:color-mix(in srgb,var(--green) 40%,transparent);color:var(--green)}
.b45-spk-list{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.b45-spk-drill{padding:10px 12px;border-radius:10px;background:var(--bg-2);border:1px solid var(--line);display:flex;flex-direction:column;gap:6px}
.b45-spk-drill-txt{font-family:var(--serif);font-size:.98rem;line-height:1.5;color:var(--text)}
.b45-spk-expr-grid{display:grid;grid-template-columns:1fr;gap:8px}
@media (min-width:720px){.b45-spk-expr-grid{grid-template-columns:1fr 1fr}}
.b45-spk-expr{padding:10px 12px;border-radius:10px;background:var(--bg-2);border:1px solid var(--line);display:flex;flex-direction:column;gap:5px;min-width:0}
.b45-spk-expr-h{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}
.b45-spk-expr-en{font-weight:700;font-size:.92rem;color:var(--blue-tx);line-height:1.35}
.b45-spk-qbox{padding:11px 13px;border-radius:10px;background:var(--bg-2);border-left:3px solid var(--blue);font-family:var(--serif);font-size:1.02rem;line-height:1.55;margin-bottom:8px}
.b45-spk-words{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.b45-spk-box{padding:12px;border-radius:10px;border:1px solid var(--line-2);background:#fbfbfa;display:flex;flex-direction:column;gap:8px}
.b45-spk-box.on{border-color:#e03e3e;background:#fff6f6}
.b45-spk-timer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.b45-spk-clock{font-variant-numeric:tabular-nums;font-weight:700;font-size:1.08rem}
.b45-spk-clock.ok{color:var(--green)}
.b45-spk-acts{display:flex;flex-wrap:wrap;gap:7px}
.b45-spk-acts .btn{min-height:38px;padding:6px 11px;font-size:.84rem;flex:1 1 auto}
.b45-spk-live{padding:9px 11px;border-radius:8px;background:#fff;border:1px solid var(--line);font-size:.92rem;line-height:1.55;min-height:48px;white-space:pre-wrap;word-break:break-word}
.b45-spk-prep{padding:10px 12px;border-radius:10px;background:var(--yellow-bg);border:1px solid color-mix(in srgb,var(--yellow-tx) 25%,transparent);display:flex;flex-direction:column;gap:8px}
.b45-spk-prep.done{background:var(--green-bg);border-color:color-mix(in srgb,var(--green) 35%,transparent)}
.b45-spk-model-box{padding:11px 13px;border-radius:10px;background:#fcfbf7;border:1px solid #ebe6d5;display:flex;flex-direction:column;gap:8px}
.b45-spk-model-txt{font-family:var(--serif);font-size:.96rem;line-height:1.65;color:var(--text);white-space:pre-line}
.b45-spk-seg{display:inline-flex;border:1px solid var(--line-2);border-radius:8px;overflow:hidden;background:var(--bg)}
.b45-spk-seg button{border:0;background:none;padding:5px 10px;min-height:32px;font-size:.8rem;font-weight:600;color:var(--muted);cursor:pointer}
.b45-spk-seg button.on{background:var(--blue);color:#fff}
.b45-spk-sm{min-height:32px;padding:3px 9px;font-size:.78rem}
@media (max-width:420px){
  .b45-spk-acts .btn{flex:1 1 calc(50% - 4px)}
  .b45-spk-acts .btn.b45-spk-wide{flex:1 1 100%}
}
`;

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const st = document.createElement('style');
  st.id = STYLE_ID;
  st.textContent = CSS;
  document.head.appendChild(st);
}

/* ---- Trạng thái runtime micro & bộ đếm ---- */
let rec = null; // { itemKey, unitId, itemId, mode, t0, sec, text, base, minSec, maxSec, timer, h, stopped, hitMin, hitMax }
let prep = null; // { itemKey, tEnd, left, total, timer, done }
let srBroken = false;
const audioUrls = new Map(); // itemKey -> blob:/data: URL mới nhất
const lastAttempts = new Map(); // itemKey -> { mode, sec, transcript, audioUrl, usedCount, wc, passed, reason, saved, wasDone, ts }

function safeAudioUrl(url) {
  const s = String(url || '');
  return (s.startsWith('blob:') || s.startsWith('data:audio/')) ? s : '';
}

function setItemAudioUrl(key, url) {
  const next = safeAudioUrl(url);
  const prev = audioUrls.get(key);
  if (prev && prev !== next && prev.startsWith('blob:')) {
    try { URL.revokeObjectURL(prev); } catch { /* noop */ }
  }
  if (next) audioUrls.set(key, next);
  else audioUrls.delete(key);
  return next;
}

/** Tắt sạch đồng hồ chuẩn bị, bộ đếm ghi âm, SpeechRecognition, MediaRecorder và TTS. An toàn khi gọi lặp lại. */
export function stopB45Mic() {
  if (prep) {
    if (prep.timer) { clearInterval(prep.timer); prep.timer = null; }
    prep = null;
  }
  if (rec) {
    const m = rec;
    rec = null;
    m.stopped = true;
    if (m.timer) { clearInterval(m.timer); m.timer = null; }
    try {
      const p = m.h?.stop?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch { /* noop */ }
  }
  try { speech.stopSpeech(); } catch { /* noop */ }
}

function srFailed(err) {
  if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(err)) {
    srBroken = true;
    toast(
      err === 'network'
        ? 'Nhận giọng nói cần mạng. Đã chuyển sang chế độ Ghi âm (Mọi máy).'
        : 'Máy không cho phép nhận giọng nói. Đã chuyển sang chế độ Ghi âm.',
      3400,
    );
    return true;
  }
  return false;
}

/* ---- Helpers chuẩn hóa dữ liệu Speaking ---- */
const fmtClock = (s) => {
  const v = Math.max(0, Math.floor(Number(s) || 0));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

const modelStr = (v) => (typeof v === 'string' ? v : (v?.text || v?.answer || v?.en || ''));
const modelNote = (v) => (typeof v === 'object' && v?.note ? String(v.note) : '');

function getModel5(item) {
  const raw = item?.band5 ?? item?.model5 ?? item?.modelBand5 ?? item?.models?.band5 ?? item?.models?.b5 ?? '';
  return { text: modelStr(raw), note: modelNote(raw) };
}

function getModel7(item) {
  const raw = item?.band7 ?? item?.model7 ?? item?.modelBand7 ?? item?.models?.band7 ?? item?.models?.b7 ?? '';
  return { text: modelStr(raw), note: modelNote(raw) };
}

function getPartList(spkData, sub) {
  if (!spkData) return [];
  if (sub === 'p1') return (Array.isArray(spkData.part1) ? spkData.part1 : []).map((it, i) => ({ ...it, id: it?.id || `p1_${i + 1}`, part: 'Part 1', minSec: Number(it?.minSec) > 0 ? Number(it.minSec) : 15, maxSec: Number(it?.maxSec) > 0 ? Number(it.maxSec) : 45 }));
  if (sub === 'p2') {
    const arr = Array.isArray(spkData.part2) ? spkData.part2 : (spkData.part2 ? [spkData.part2] : []);
    return arr.map((it, i) => ({ ...it, id: it?.id || `p2_${i + 1}`, part: 'Part 2', minSec: Number(it?.minSec) > 0 ? Number(it.minSec) : 75, maxSec: Number(it?.maxSec) > 0 ? Number(it.maxSec) : 120, prepSec: Number(it?.prepSec) > 0 ? Number(it.prepSec) : 60 }));
  }
  if (sub === 'p3') return (Array.isArray(spkData.part3) ? spkData.part3 : []).map((it, i) => ({ ...it, id: it?.id || `p3_${i + 1}`, part: 'Part 3', minSec: Number(it?.minSec) > 0 ? Number(it.minSec) : 35, maxSec: Number(it?.maxSec) > 0 ? Number(it.maxSec) : 75 }));
  return [];
}

function allGradableItems(spkData) {
  return [...getPartList(spkData, 'p1'), ...getPartList(spkData, 'p2'), ...getPartList(spkData, 'p3')];
}

function targetWordsOf(item) {
  const list = item?.targetWords || item?.keywords || [];
  return (Array.isArray(list) ? list : []).map((w) => String(w || '').trim()).filter(Boolean);
}

function vocabCandidatesFor(unit, item) {
  const seen = new Set();
  const out = [];
  for (const w of targetWordsOf(item)) {
    const k = w.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push({ word: w, target: true }); }
  }
  const cards = Array.isArray(unit?.lesson?.vocabulary?.cards) ? unit.lesson.vocabulary.cards : [];
  for (const c of cards) {
    const w = String(c?.word || '').trim();
    if (!w) continue;
    const k = w.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push({ ...c, target: false }); }
  }
  return out;
}

function matchStats(text, candidates, targetWords) {
  const src = String(text || '').trim();
  const targetHit = new Set();
  const allMatched = [];
  if (src) {
    for (const c of candidates) {
      if (matchWord(src, c)) {
        allMatched.push(c.word);
        if (c.target) targetHit.add(c.word.toLowerCase());
      }
    }
    for (const tw of targetWords) {
      if (!targetHit.has(tw.toLowerCase()) && matchWord(src, { word: tw })) {
        targetHit.add(tw.toLowerCase());
      }
    }
  }
  return { targetHit, allMatched, usedCount: allMatched.length };
}

function itemKeyOf(unit, item) {
  return `${unit?.id || 'u'}:${item?.id || 'item'}`;
}

function ensureState(st) {
  const s = st && typeof st === 'object' ? st : {};
  if (!SUB_TABS.some((t) => t.key === s.spkSub)) s.spkSub = 'pron';
  if (typeof s.spkP1Idx !== 'number' || s.spkP1Idx < 0) s.spkP1Idx = 0;
  if (typeof s.spkP2Idx !== 'number' || s.spkP2Idx < 0) s.spkP2Idx = 0;
  if (typeof s.spkP3Idx !== 'number' || s.spkP3Idx < 0) s.spkP3Idx = 0;
  if (!s.spkNotes || typeof s.spkNotes !== 'object') s.spkNotes = {};
  if (!s.spkModelOpen || typeof s.spkModelOpen !== 'object') s.spkModelOpen = {};
  if (!s.spkModelBand || typeof s.spkModelBand !== 'object') s.spkModelBand = {};
  return s;
}

function idxKeyFor(sub) {
  return sub === 'p1' ? 'spkP1Idx' : (sub === 'p2' ? 'spkP2Idx' : 'spkP3Idx');
}

function spkDoneMap(prog, unitId) {
  return prog?.spk?.[unitId] || {};
}

function fnBadgeClass(fn) {
  const s = String(fn || '').toLowerCase();
  for (const [k, cls] of Object.entries(FN_CLS)) {
    if (s.includes(k)) return cls;
  }
  return 'blue';
}

function rulesArray(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
  return [];
}

function drillTextOf(d) {
  if (typeof d === 'string') return d;
  return String(d?.text || d?.sentence || d?.phrase || d?.en || d?.word || '').trim();
}

/* ---- Render HTML từng tab ---- */
function renderTargetPillsHTML(targetWords, hitSet) {
  if (!targetWords.length) return '';
  return `<div class="b45-spk-words" data-spk-targets>
    ${targetWords.map((w) => {
      const hit = hitSet?.has(w.toLowerCase());
      return `<span class="b45-pill ${hit ? 'ok' : ''}" data-tw-pill="${esc(w.toLowerCase())}">${hit ? '✓ ' : ''}${wrapEnglish(w)}</span>`;
    }).join('')}
  </div>`;
}

function renderModelHTML(item, itemKey, st) {
  const m5 = getModel5(item);
  const m7 = getModel7(item);
  if (!m5.text && !m7.text) return '';
  const open = !!st.spkModelOpen[itemKey];
  const defaultBand = item.part === 'Part 1' && m5.text ? 'b5' : (m7.text ? 'b7' : 'b5');
  let active = st.spkModelBand[itemKey] || defaultBand;
  if (active === 'b5' && !m5.text) active = 'b7';
  if (active === 'b7' && !m7.text) active = 'b5';
  const cur = active === 'b5' ? m5 : m7;
  const wc = wordsOf(cur.text).length;
  const btnLabel = item.part === 'Part 2' ? 'Band 7.0+ (~180–200 từ)' : 'Câu trả lời mẫu';

  return `<section class="card">
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:${open ? '8px' : '0'}">
      <div class="grow" style="min-width:0">
        <b style="font-size:.92rem">🌟 ${open ? (active === 'b5' ? 'Mẫu Band 5' : 'Mẫu Band 7.0+') : btnLabel}</b>
        <div class="muted small">Xem &amp; nghe mẫu để học ý (không cộng điểm).</div>
      </div>
      <button type="button" class="btn b45-spk-sm" data-spk-model-tog="${esc(itemKey)}">${open ? 'Ẩn mẫu' : 'Xem mẫu'}</button>
    </div>
    ${open ? `
    <div class="b45-spk-model-box">
      <div class="row" style="gap:6px;flex-wrap:wrap">
        ${m5.text && m7.text ? `
        <div class="b45-spk-seg" role="tablist" aria-label="Chọn band mẫu">
          <button type="button" class="${active === 'b5' ? 'on' : ''}" data-spk-band="b5">Band 5</button>
          <button type="button" class="${active === 'b7' ? 'on' : ''}" data-spk-band="b7">Band 7.0+</button>
        </div>` : `<span class="tag ${active === 'b5' ? 'yellow' : 'green'}">${active === 'b5' ? 'Band 5' : 'Band 7.0+'}</span>`}
        <span class="tag">${wc} từ</span>
        <span class="grow"></span>
        <button type="button" class="btn b45-spk-sm" data-spk-say="${esc(cur.text)}">🔊 Nghe mẫu</button>
        <button type="button" class="btn b45-spk-sm" data-spk-slow="${esc(cur.text)}">🐢 Chậm</button>
      </div>
      <div class="b45-spk-model-txt">${wrapEnglish(cur.text)}</div>
      ${cur.note ? `<div class="muted small">💡 ${wrapSmart(cur.note)}</div>` : ''}
    </div>` : ''}
  </section>`;
}

function renderSpeakingBoxHTML(unit, item, savedRec, st) {
  const key = itemKeyOf(unit, item);
  const isRec = rec && rec.itemKey === key;
  const last = lastAttempts.get(key) || null;
  const srOk = canSR();
  const curSec = isRec ? rec.sec : (last?.sec || 0);
  const liveText = isRec && rec.mode === 'sr' ? rec.text : (last?.mode === 'sr' ? last.transcript : '');
  const showLive = (isRec && rec.mode === 'sr') || (!isRec && last?.mode === 'sr');
  const tWords = targetWordsOf(item);
  const cands = vocabCandidatesFor(unit, item);
  const mStats = matchStats(liveText, cands, tWords);
  const wc = wordsOf(liveText).length;
  const audioUrl = safeAudioUrl(audioUrls.get(key));

  return `<section class="card">
    <div class="b45-spk-box ${isRec ? 'on' : ''}" data-spk-box="${esc(key)}">
      <div class="b45-spk-timer">
        <div class="row" style="gap:7px">
          ${isRec ? '<span class="sp-dot" aria-hidden="true"></span>' : '<span aria-hidden="true">🎙️</span>'}
          <b style="font-size:.9rem">${isRec ? (rec.mode === 'sr' ? 'Đang nghe giọng nói…' : 'Đang ghi âm…') : 'Phòng luyện nói'}</b>
        </div>
        <span class="b45-spk-clock sp-clock ${curSec >= item.minSec ? 'ok' : ''}" data-spk-clock>${fmtClock(curSec)} / mục tiêu ${item.minSec}–${item.maxSec}s</span>
      </div>

      ${isRec ? `
      <div class="b45-spk-acts">
        <button type="button" class="btn ${curSec >= item.minSec ? 'primary' : ''} sp-stop b45-spk-wide" data-spk-stop>⏹️ Dừng &amp; Lưu</button>
      </div>` : `
      <div class="b45-spk-acts">
        ${srOk ? `<button type="button" class="btn primary sp-start" data-spk-start="sr">🎙️ Nói (Nhận giọng nói)</button>` : ''}
        <button type="button" class="btn ${srOk ? '' : 'primary sp-start'}" data-spk-start="rec">⏺️ Ghi âm (Mọi máy)</button>
        <button type="button" class="btn b45-spk-wide" data-spk-gemini>✨ Luyện nói Gemini Live</button>
      </div>`}

      ${!srOk && !isRec ? `<div class="muted small">Trình duyệt chưa hỗ trợ nhận giọng nói (hoặc lỗi mạng) — hãy dùng <b>Ghi âm (Mọi máy)</b> để thu âm, nghe lại và tự đánh giá.</div>` : ''}

      ${showLive ? `
      <div>
        <div class="row small" style="justify-content:space-between;margin-bottom:4px">
          <span class="muted">Nội dung máy nghe được</span>
          <span data-spk-stats><b>${wc} từ</b> · <b style="color:${mStats.usedCount > 0 ? 'var(--green)' : 'var(--blue-tx)'}">${mStats.usedCount} từ Unit</b></span>
        </div>
        <div class="b45-spk-live sp-live" data-spk-live>${liveText ? esc(liveText) : '<span class="muted">Hãy bắt đầu nói tiếng Anh rõ ràng, chữ sẽ hiện tại đây…</span>'}</div>
        ${mStats.allMatched.length ? `<div class="b45-spk-words" data-spk-used>${mStats.allMatched.slice(0, 12).map((w) => `<span class="b45-pill ok">✓ ${esc(w)}</span>`).join('')}</div>` : '<div class="b45-spk-words" data-spk-used></div>'}
      </div>` : ''}

      ${!isRec && audioUrl ? `
      <div>
        <div class="muted small" style="margin-bottom:3px">🔊 Nghe lại bản ghi âm vừa thu:</div>
        <audio class="sp-audio" controls src="${esc(audioUrl)}"></audio>
      </div>` : ''}

      ${!isRec && last ? (last.passed
        ? `<div class="callout" style="background:var(--green-bg);margin:0"><div class="ci">✅</div><div class="grow small"><b>Đã lưu hoàn thành!</b> ${last.sec}s · ${last.mode === 'sr' ? `${last.wc} từ nói · ${last.usedCount} từ Unit` : 'Ghi âm tự kiểm'}${last.wasDone ? ' (đã ghi nhận trước đó — không cộng thưởng lặp).' : ' · Đủ điều kiện nhận thưởng.'}</div></div>`
        : `<div class="callout yellow" style="margin:0"><div class="ci">⏳</div><div class="grow small"><b>Chưa đủ điều kiện lưu:</b> ${esc(last.reason)}</div></div>`) : ''}

      ${!isRec && savedRec?.done && !last ? `<div class="small" style="color:var(--green);font-weight:600">✓ Đã hoàn thành · ${savedRec.sec}s · ${savedRec.mode === 'sr' ? `Nhận giọng nói (${savedRec.usedCount || 0} từ Unit)` : 'Ghi âm'}</div>` : ''}

      <div class="muted small">💡 Điều kiện hoàn thành: nói tối thiểu <b>${item.minSec} giây</b>${srOk ? ' (và ≥ 10 từ khi dùng Nhận giọng nói)' : ''}. Nghe mẫu hoặc dừng sớm không cộng thưởng.</div>
    </div>
  </section>`;
}

function renderPronTabHTML(spkData) {
  const pron = spkData?.pronunciation || {};
  const rules = rulesArray(pron.rulesVi);
  const drills = Array.isArray(pron.drills) ? pron.drills : [];
  const exprs = Array.isArray(spkData?.expressions7) ? spkData.expressions7 : [];

  return `
  <section class="card">
    <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
      <span class="tag blue">SB Pronunciation</span>
      <h3 style="margin:0;font-size:.96rem">🎵 ${wrapSmart(pron.focus || 'Trọng âm & ngữ điệu trọng tâm')}</h3>
    </div>
    ${rules.length ? `<ul class="b45-cklist" style="margin-bottom:10px">${rules.map((r) => `<li><span>•</span><div>${wrapSmart(r)}</div></li>`).join('')}</ul>` : ''}
    ${drills.length ? `<div class="b45-spk-list">
      ${drills.map((d) => {
        const txt = drillTextOf(d);
        if (!txt) return '';
        const sayTxt = String(d?.say || txt).replace(/[ˈˌ/]/g, '').trim() || txt;
        return `<div class="b45-spk-drill">
          <div class="b45-spk-drill-txt">${wrapEnglish(txt)}</div>
          ${d?.ipa ? `<div class="muted small">${esc(d.ipa)}</div>` : ''}
          ${d?.vi || d?.meaning ? `<div class="small">${esc(d.vi || d.meaning)}</div>` : ''}
          ${d?.tip ? `<div class="small" style="color:var(--blue-tx)">💡 ${wrapSmart(d.tip)}</div>` : ''}
          <div class="row" style="gap:6px">
            <button type="button" class="btn b45-spk-sm" data-spk-say="${esc(sayTxt)}">🔊 Nghe mẫu</button>
            <button type="button" class="btn b45-spk-sm" data-spk-slow="${esc(sayTxt)}">🐢 Nghe chậm</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : '<div class="muted small">Chưa có bài tập phát âm cho Unit này.</div>'}
  </section>

  <section class="card">
    <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
      <h3 style="margin:0;font-size:.96rem">✨ Cụm diễn đạt tự nhiên Band 7.0+</h3>
      <span class="tag purple">${exprs.length} cụm</span>
    </div>
    ${exprs.length ? `<div class="b45-spk-expr-grid">
      ${exprs.map((ex) => {
        const phrase = String(ex?.expr || ex?.phrase || ex?.text || ex?.en || '').trim();
        const fn = String(ex?.fn || ex?.func || ex?.category || '').trim();
        const vi = String(ex?.vi || ex?.meaning || '').trim();
        const example = String(ex?.example || ex?.ex || '').trim();
        return `<div class="b45-spk-expr">
          <div class="b45-spk-expr-h">
            <div class="b45-spk-expr-en">${wrapEnglish(phrase)}</div>
            ${fn ? `<span class="tag ${fnBadgeClass(fn)}">${esc(fn)}</span>` : ''}
          </div>
          ${vi ? `<div class="small">${esc(vi)}</div>` : ''}
          ${ex?.note ? `<div class="muted small">${wrapSmart(ex.note)}</div>` : ''}
          ${example ? `<div class="small ex" style="color:var(--text)">“${wrapEnglish(example)}”</div>` : ''}
          ${(example || phrase) ? `<div class="row" style="margin-top:2px;gap:6px">
            <button type="button" class="btn b45-spk-sm" data-spk-say="${esc(example || phrase)}">🔊 Nghe</button>
          </div>` : ''}
        </div>`;
      }).join('')}
    </div>` : '<div class="muted small">Chưa có cụm từ 7.0+ cho Unit này.</div>'}
  </section>`;
}

function renderQuestionTabHTML(unit, spkData, prog, st, sub) {
  const list = getPartList(spkData, sub);
  if (!list.length) {
    return `<div class="card muted small">Chưa có câu hỏi ${sub === 'p1' ? 'Part 1' : (sub === 'p2' ? 'Part 2' : 'Part 3')} cho Unit này.</div>`;
  }
  const idxKey = idxKeyFor(sub);
  const idx = Math.min(Math.max(0, st[idxKey] || 0), list.length - 1);
  st[idxKey] = idx;
  const item = list[idx];
  const doneMap = spkDoneMap(prog, unit.id);
  const savedRec = doneMap[item.id] || null;
  const key = itemKeyOf(unit, item);
  const tWords = targetWordsOf(item);
  const liveText = (rec && rec.itemKey === key && rec.mode === 'sr')
    ? rec.text
    : (lastAttempts.get(key)?.mode === 'sr' ? lastAttempts.get(key).transcript : '');
  const { targetHit } = matchStats(liveText, vocabCandidatesFor(unit, item), tWords);

  const pillsHTML = list.length > 1 ? `<div class="b45-spk-qnav">
    ${list.map((it, i) => {
      const ok = !!doneMap[it.id]?.done;
      const lbl = sub === 'p2' ? `Cue Card ${i + 1}` : `Câu ${i + 1}`;
      return `<button type="button" class="b45-spk-qpill ${i === idx ? 'on' : ''} ${ok ? 'done' : ''}" data-spk-idx="${i}">${ok ? '✓ ' : ''}${lbl}</button>`;
    }).join('')}
  </div>` : '';

  let promptCard = '';
  if (sub === 'p1') {
    promptCard = `<section class="card">
      ${pillsHTML}
      <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <span class="tag blue">Part 1 · Câu ${idx + 1}/${list.length}</span>
        ${savedRec?.done ? '<span class="tag green">✓ Đã hoàn thành</span>' : `<span class="tag">Tối thiểu ${item.minSec}s</span>`}
      </div>
      <div class="b45-spk-qbox">${wrapEnglish(item.q || '')}</div>
      ${item.vi ? `<div class="muted small" style="margin-bottom:6px">${esc(item.vi)}</div>` : ''}
      ${item.emotionTip ? `<div class="callout blue" style="margin:6px 0"><div class="ci">😊</div><div class="grow small"><b>Gợi ý ngữ điệu &amp; cảm xúc:</b> ${wrapSmart(item.emotionTip)}</div></div>` : ''}
      ${tWords.length ? `<div class="small muted">Từ mục tiêu (tự tô xanh khi bạn nói ra):</div>${renderTargetPillsHTML(tWords, targetHit)}` : ''}
    </section>`;
  } else if (sub === 'p2') {
    const prepSec = item.prepSec || 60;
    const isPrep = prep && prep.itemKey === key;
    const prepDone = isPrep && prep.done;
    const prepLeft = isPrep ? prep.left : prepSec;
    const bullets = Array.isArray(item.bullets) ? item.bullets : [];
    const noteVal = st.spkNotes[key] || '';

    promptCard = `<section class="card">
      ${pillsHTML}
      <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <span class="tag purple">Part 2 · Cue Card</span>
        ${item.topic ? `<span class="tag">${esc(item.topic)}</span>` : ''}
        ${savedRec?.done ? '<span class="tag green">✓ Đã hoàn thành</span>' : `<span class="tag">Nói ${item.minSec}–${item.maxSec}s</span>`}
      </div>
      <div class="sp-card">
        <div class="sp-q" style="font-family:var(--serif);font-size:1.02rem;line-height:1.5;margin-bottom:6px">${wrapEnglish(item.q || '')}</div>
        ${bullets.length ? `<div class="small muted" style="margin-bottom:2px">You should say:</div>
          <ul>${bullets.map((b) => `<li class="small" style="line-height:1.5">${wrapEnglish(b)}</li>`).join('')}</ul>` : ''}
      </div>
      ${item.structureTip || item.emotionTip ? `<div class="callout blue" style="margin:6px 0"><div class="ci">🧭</div><div class="grow small">${wrapSmart(item.structureTip || item.emotionTip)}</div></div>` : ''}
      ${tWords.length ? `<div class="small muted">Từ mục tiêu (tự tô xanh khi nói ra):</div>${renderTargetPillsHTML(tWords, targetHit)}` : ''}

      <div class="b45-spk-prep ${prepDone ? 'done' : ''}" style="margin-top:8px">
        <div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div class="small"><b>${prepDone ? '⏰ Hết giờ chuẩn bị — bắt đầu nói ngay!' : `⏱️ Chuẩn bị ${Math.round(prepSec / 60)} phút (${prepSec}s)`}</b></div>
          <span class="b45-spk-clock" data-spk-prep-clock>${fmtClock(prepLeft)}</span>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="btn b45-spk-sm ${isPrep && !prepDone ? '' : 'primary'}" data-spk-prep="${prepSec}">${isPrep && !prepDone ? '⏹️ Dừng đếm' : (prepDone ? '🔄 Đếm lại 1 phút' : '⏱️ Chuẩn bị 1 phút')}</button>
        </div>
        <textarea class="sp-notes" data-spk-notes="${esc(key)}" rows="3" placeholder="Ghi nhanh 3–5 ý từ khóa cho từng gạch đầu dòng (chỉ để nhìn khi nói, không tính là từ đã nói)...">${esc(noteVal)}</textarea>
      </div>
    </section>`;
  } else {
    const areaKey = String(item.area || '').toLowerCase();
    const areaMeta = AREA_META[areaKey] || { label: item.area || 'Thảo luận', cls: 'blue' };
    promptCard = `<section class="card">
      ${pillsHTML}
      <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <span class="tag ${areaMeta.cls}">${esc(areaMeta.label)}</span>
        <span class="tag">Part 3 · Câu ${idx + 1}/${list.length}</span>
        ${savedRec?.done ? '<span class="tag green">✓ Đã hoàn thành</span>' : `<span class="tag">Tối thiểu ${item.minSec}s</span>`}
      </div>
      <div class="b45-spk-qbox">${wrapEnglish(item.q || '')}</div>
      ${item.vi ? `<div class="muted small" style="margin-bottom:6px">${esc(item.vi)}</div>` : ''}
      <div class="callout blue" style="margin:6px 0"><div class="ci">🧠</div><div class="grow small"><b>Cấu trúc trả lời:</b> ${wrapSmart(item.structureTip || 'Luận điểm → Giải thích → Nhượng bộ nhẹ (while / although / to some extent).')}</div></div>
      ${tWords.length ? `<div class="small muted">Từ mục tiêu (tự tô xanh khi nói ra):</div>${renderTargetPillsHTML(tWords, targetHit)}` : ''}
    </section>`;
  }

  return `${promptCard}${renderSpeakingBoxHTML(unit, item, savedRec, st)}${renderModelHTML(item, key, st)}`;
}

/**
 * Render HTML cho toàn bộ tab 🗣️ Nói trong Unit Band 4–5.
 */
export function renderSpeakingTabHTML(unit, spkData, prog, state) {
  ensureStyles();
  const st = ensureState(state);
  if (!spkData) {
    return `<div class="b45-spk" id="b45SpkRoot"><div class="callout yellow"><div class="ci">🗣️</div><div class="grow small">Unit này chưa có dữ liệu Speaking Studio.</div></div></div>`;
  }

  const allItems = allGradableItems(spkData);
  const doneMap = spkDoneMap(prog, unit?.id);
  const doneCount = allItems.filter((it) => doneMap[it.id]?.done).length;
  const totalCount = allItems.length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  const tabCountText = (key) => {
    if (key === 'pron') return '';
    const lst = getPartList(spkData, key);
    if (!lst.length) return '';
    const d = lst.filter((it) => doneMap[it.id]?.done).length;
    return ` (${d}/${lst.length})`;
  };
  const tabIsDone = (key) => {
    if (key === 'pron') return false;
    const lst = getPartList(spkData, key);
    return lst.length > 0 && lst.every((it) => doneMap[it.id]?.done);
  };

  let body = '';
  if (st.spkSub === 'pron') body = renderPronTabHTML(spkData);
  else body = renderQuestionTabHTML(unit, spkData, prog, st, st.spkSub);

  return `<div class="b45-spk" id="b45SpkRoot">
    <section class="card" style="margin-bottom:0">
      <div class="b45-spk-head">
        <div class="grow" style="min-width:0">
          <h2 class="b45-spk-title">🗣️ ${wrapSmart(spkData.title || `Speaking Studio · Unit ${unit?.num || ''}`)}</h2>
          <div class="small muted" style="margin-top:2px">Hoàn thành: <b style="color:${doneCount === totalCount && totalCount > 0 ? 'var(--green)' : 'var(--text)'}">${doneCount}/${totalCount} câu</b> đã hoàn thành</div>
        </div>
        <button type="button" class="btn b45-spk-sm" id="b45SpkOpenRef">📖 Speaking Reference</button>
      </div>
      <div class="b45-spk-pbar" aria-hidden="true"><i style="width:${pct}%"></i></div>
    </section>

    <div class="b45-spk-subtabs" role="tablist" aria-label="Phần Speaking">
      ${SUB_TABS.map((t) => `<button type="button" role="tab" aria-selected="${st.spkSub === t.key ? 'true' : 'false'}" class="${st.spkSub === t.key ? 'on' : ''} ${tabIsDone(t.key) ? 'done' : ''}" data-spk-sub="${t.key}">${tabIsDone(t.key) ? '✓' : t.icon} ${esc(t.label)}${esc(tabCountText(t.key))}</button>`).join('')}
    </div>

    ${body}
  </div>`;
}

/* ---- Cập nhật live DOM khi đang nghe / đếm giờ ---- */
function updateLiveUI(el, unit, item, m) {
  const root = el?.querySelector('#b45SpkRoot');
  if (!root) return;
  const clk = root.querySelector('[data-spk-clock]');
  if (clk) {
    clk.textContent = `${fmtClock(m.sec)} / mục tiêu ${item.minSec}–${item.maxSec}s`;
    clk.classList.toggle('ok', m.sec >= item.minSec);
  }
  const stopBtn = root.querySelector('[data-spk-stop]');
  if (stopBtn) stopBtn.classList.toggle('primary', m.sec >= item.minSec);

  if (m.mode === 'sr') {
    const tWords = targetWordsOf(item);
    const stats = matchStats(m.text, m.cands, tWords);
    const wc = wordsOf(m.text).length;
    const liveEl = root.querySelector('[data-spk-live]');
    if (liveEl) {
      liveEl.textContent = m.text || 'Hãy bắt đầu nói tiếng Anh rõ ràng, chữ sẽ hiện tại đây…';
    }
    const statsEl = root.querySelector('[data-spk-stats]');
    if (statsEl) {
      statsEl.innerHTML = `<b>${wc} từ</b> · <b style="color:${stats.usedCount > 0 ? 'var(--green)' : 'var(--blue-tx)'}">${stats.usedCount} từ Unit</b>`;
    }
    const usedEl = root.querySelector('[data-spk-used]');
    if (usedEl) {
      usedEl.innerHTML = stats.allMatched.slice(0, 12).map((w) => `<span class="b45-pill ok">✓ ${esc(w)}</span>`).join('');
    }
    root.querySelectorAll('[data-tw-pill]').forEach((pill) => {
      const w = pill.dataset.twPill;
      const hit = stats.targetHit.has(w);
      if (pill.classList.contains('ok') !== hit) {
        pill.classList.toggle('ok', hit);
        const orig = tWords.find((x) => x.toLowerCase() === w) || w;
        pill.innerHTML = `${hit ? '✓ ' : ''}${wrapEnglish(orig)}`;
      }
    });
  }
}

/**
 * Gắn toàn bộ sự kiện tương tác cho tab 🗣️ Nói.
 */
export function bindSpeakingTab(el, unit, spkData, prog, state, ctx = {}) {
  ensureStyles();
  const root = el?.querySelector('#b45SpkRoot');
  if (!root || !spkData) return;
  const st = ensureState(state);

  const redraw = () => {
    const curRoot = el?.querySelector('#b45SpkRoot');
    if (!curRoot) return;
    curRoot.outerHTML = renderSpeakingTabHTML(unit, spkData, prog, st);
    bindSpeakingTab(el, unit, spkData, prog, st, ctx);
  };

  // Header: Speaking Reference
  root.querySelector('#b45SpkOpenRef')?.addEventListener('click', () => {
    stopB45Mic();
    haptic(6);
    if (typeof ctx?.openSpeakRef === 'function') ctx.openSpeakRef();
    else toast('Speaking Reference chưa được gắn trong phiên này.');
  });

  // Sub-tabs
  root.querySelectorAll('[data-spk-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.spkSub;
      if (next === st.spkSub) return;
      stopB45Mic();
      st.spkSub = next;
      haptic(6);
      redraw();
    });
  });

  // Audio playback buttons (nghe mẫu / chậm) — không cộng điểm
  root.querySelectorAll('[data-spk-say]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const txt = btn.dataset.spkSay;
      if (txt) { haptic(5); speech.speak(txt, 0.96); }
    });
  });
  root.querySelectorAll('[data-spk-slow]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const txt = btn.dataset.spkSlow;
      if (txt) { haptic(5); speech.speak(txt, 0.72); }
    });
  });

  if (st.spkSub === 'pron') return;

  const list = getPartList(spkData, st.spkSub);
  if (!list.length) return;
  const idxKey = idxKeyFor(st.spkSub);
  const idx = Math.min(Math.max(0, st[idxKey] || 0), list.length - 1);
  const item = list[idx];
  const key = itemKeyOf(unit, item);
  const tWords = targetWordsOf(item);
  const cands = vocabCandidatesFor(unit, item);

  // Selector pills
  root.querySelectorAll('[data-spk-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextIdx = Number(btn.dataset.spkIdx);
      if (nextIdx === idx) return;
      stopB45Mic();
      st[idxKey] = nextIdx;
      haptic(6);
      redraw();
    });
  });

  // Toggle model answer & Band 5 / Band 7.0+
  root.querySelector('[data-spk-model-tog]')?.addEventListener('click', () => {
    st.spkModelOpen[key] = !st.spkModelOpen[key];
    haptic(6);
    redraw();
  });
  root.querySelectorAll('[data-spk-band]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.spkModelBand[key] = btn.dataset.spkBand;
      haptic(5);
      redraw();
    });
  });

  // Part 2 Prep notes
  const noteEl = root.querySelector('[data-spk-notes]');
  if (noteEl) {
    noteEl.addEventListener('input', () => {
      st.spkNotes[key] = noteEl.value;
    });
  }

  // Part 2 Prep 60s timer
  const prepBtn = root.querySelector('[data-spk-prep]');
  if (prepBtn) {
    prepBtn.addEventListener('click', () => {
      const prepSec = Number(prepBtn.dataset.spkPrep) || 60;
      if (prep && prep.itemKey === key && !prep.done) {
        clearInterval(prep.timer);
        prep = null;
        redraw();
        return;
      }
      if (prep?.timer) clearInterval(prep.timer);
      speech.stopSpeech();
      const p = { itemKey: key, tEnd: Date.now() + prepSec * 1000, left: prepSec, total: prepSec, done: false, timer: null };
      prep = p;
      speech.beep(880, 120);
      haptic(8);
      p.timer = setInterval(() => {
        if (prep !== p) { clearInterval(p.timer); return; }
        p.left = Math.max(0, Math.ceil((p.tEnd - Date.now()) / 1000));
        const clk = el?.querySelector('[data-spk-prep-clock]');
        if (clk) clk.textContent = fmtClock(p.left);
        if (p.left <= 0) {
          clearInterval(p.timer);
          p.timer = null;
          p.done = true;
          speech.beep(1040, 220);
          toast('⏰ Hết 1 phút chuẩn bị! Bắt đầu nói Part 2 nhé.', 3000);
          redraw();
        }
      }, 250);
      redraw();
    });
  }

  // Gemini Live button
  root.querySelector('[data-spk-gemini]')?.addEventListener('click', () => {
    const last = lastAttempts.get(key);
    const transcript = last?.mode === 'sr' ? last.transcript : '';
    openGeminiSpeaking(
      {
        part: item.part,
        topic: item.topic || unit?.title || '',
        q: item.q || '',
        bullets: Array.isArray(item.bullets) ? item.bullets : [],
        words: tWords,
        transcript,
      },
      toast,
    );
  });

  // Hoàn tất thu âm / nhận giọng nói + kiểm tra chống cày thưởng (anti-farm)
  const finishCapture = async () => {
    const m = rec;
    if (!m || m.itemKey !== key) return;
    rec = null;
    m.stopped = true;
    if (m.timer) { clearInterval(m.timer); m.timer = null; }
    const sec = Math.max(0, Math.floor((Date.now() - m.t0) / 1000));
    let transcript = m.text;
    let url = '';

    if (m.mode === 'sr') {
      try {
        m.h?.stop?.();
        const r = m.h?.done
          ? await Promise.race([m.h.done, new Promise((res) => setTimeout(() => res({ text: m.text }), 1200))])
          : null;
        transcript = `${m.base} ${r?.text || ''}`.trim() || m.text;
      } catch { /* keep transcript */ }
    } else {
      try {
        const out = await m.h?.stop?.();
        url = out?.url || out?.dataUrl || '';
      } catch { /* noop */ }
    }

    if (m.mode === 'rec') setItemAudioUrl(key, url);
    if (!m.hitMax) speech.beep(520, 120);

    const wc = m.mode === 'sr' ? wordsOf(transcript).length : 0;
    const stats = m.mode === 'sr' ? matchStats(transcript, m.cands, tWords) : { usedCount: 0, allMatched: [], targetHit: new Set() };
    const enoughTime = sec >= m.minSec;
    const enoughWords = m.mode === 'sr' ? wc >= 10 : true;
    const passed = enoughTime && enoughWords;

    const reasons = [];
    if (!enoughTime) reasons.push(`cần nói ít nhất ${m.minSec}s (hiện ${sec}s)`);
    if (m.mode === 'sr' && !enoughWords) reasons.push(`cần ít nhất 10 từ nhận diện được (hiện ${wc} từ)`);

    const prevRec = prog?.spk?.[unit.id]?.[item.id] || null;
    const wasDone = !!prevRec?.done;

    lastAttempts.set(key, {
      mode: m.mode,
      sec,
      transcript: m.mode === 'sr' ? transcript : '',
      audioUrl: safeAudioUrl(audioUrls.get(key)),
      usedCount: stats.usedCount,
      wc,
      passed,
      reason: reasons.join(' · '),
      wasDone,
      ts: Date.now(),
    });

    if (passed) {
      const savedEntry = { mode: m.mode, sec, usedCount: stats.usedCount, done: true, ts: Date.now() };
      if (prog && typeof prog === 'object') {
        if (!prog.spk || typeof prog.spk !== 'object') prog.spk = {};
        if (!prog.spk[unit.id] || typeof prog.spk[unit.id] !== 'object') prog.spk[unit.id] = {};
        prog.spk[unit.id][item.id] = savedEntry;
      }

      let firstDone = false;
      await updateMeta('band45', (meta) => {
        const prev = meta?.spk?.[unit.id]?.[item.id];
        firstDone = !prev?.done;
        return {
          ...(meta || {}),
          spk: {
            ...(meta?.spk || {}),
            [unit.id]: {
              ...(meta?.spk?.[unit.id] || {}),
              [item.id]: savedEntry,
            },
          },
        };
      }, {});

      if (firstDone) {
        try {
          await ctx.onProReward?.({ qKey: 'spk', sk: 'spe', unitId: unit.id, itemId: item.id, sec });
        } catch { /* noop */ }
      }
      toast(`✅ Đã lưu hoàn thành ${item.part} (${sec}s)!`, 2600);
    } else {
      toast(`⏳ Chưa lưu: ${reasons.join(' · ')}`, 3200);
    }

    redraw();
  };

  // Bắt đầu SR hoặc Recorder
  const startCapture = async (wantMode) => {
    stopB45Mic();
    const mode = wantMode === 'sr' && canSR() ? 'sr' : 'rec';
    const m = {
      itemKey: key,
      unitId: unit.id,
      itemId: item.id,
      mode,
      t0: Date.now(),
      sec: 0,
      text: '',
      base: '',
      minSec: item.minSec,
      maxSec: item.maxSec,
      cands,
      timer: null,
      h: null,
      stopped: false,
      hitMin: false,
      hitMax: false,
    };
    rec = m;

    try {
      if (mode === 'sr') {
        const listen = () => {
          const h = io().recognize({
            continuous: true,
            onText: (t) => {
              if (rec !== m || m.stopped) return;
              m.text = `${m.base} ${t || ''}`.trim();
              updateLiveUI(el, unit, item, m);
            },
          });
          m.h = h;
          if (h?.done && typeof h.done.then === 'function') {
            h.done.then((r) => {
              if (rec !== m || m.stopped) return;
              if (r?.error && srFailed(r.error)) {
                rec = null;
                m.stopped = true;
                clearInterval(m.timer);
                redraw();
                return;
              }
              m.base = `${m.base} ${r?.text || ''}`.trim();
              m.text = m.base;
              listen();
            }).catch(() => {});
          }
        };
        listen();
      } else {
        const h = await io().recorder();
        if (rec !== m || m.stopped) {
          try { h?.stop?.(); } catch { /* noop */ }
          return;
        }
        m.h = h;
      }
    } catch {
      if (rec === m) rec = null;
      m.stopped = true;
      toast('Không mở được micro. Hãy cho phép trình duyệt dùng micro rồi thử lại.', 3400);
      redraw();
      return;
    }

    speech.beep(880, 120);
    haptic(10);
    m.t0 = Date.now();
    m.timer = setInterval(() => {
      if (rec !== m || m.stopped) { clearInterval(m.timer); return; }
      m.sec = Math.max(0, Math.floor((Date.now() - m.t0) / 1000));
      if (m.sec >= m.minSec && !m.hitMin) {
        m.hitMin = true;
        speech.beep(1040, 160);
      }
      if (m.sec >= m.maxSec && !m.hitMax) {
        m.hitMax = true;
        speech.beep(660, 220);
        finishCapture();
        return;
      }
      updateLiveUI(el, unit, item, m);
    }, 250);
    redraw();
  };

  root.querySelectorAll('[data-spk-start]').forEach((btn) => {
    btn.addEventListener('click', () => startCapture(btn.dataset.spkStart));
  });
  root.querySelector('[data-spk-stop]')?.addEventListener('click', () => finishCapture());
}
