// Từ điển & Tra cứu Từ vựng thông minh (Offline 16.250+ mục + Tự động tra mạng không cần API key, Phase 19 · v1.65.0).
import { all, getMeta, setMeta } from './db.js';
import { importLesson, updateBadge } from './srs.js';
import { speak } from './speech.js';
import { esc, norm, toast, haptic } from './utils.js';
import { emitStudy } from './study-src.js';

const HAS_VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const POS_VI_MAP = {
  v: 'động từ', 'be-verb': 'động từ', modal: 'động từ',
  n: 'danh từ',
  adj: 'tính từ',
  adv: 'trạng từ',
  prep: 'giới từ', conj: 'liên từ', pron: 'đại từ', det: 'hạn định từ', interj: 'thán từ',
  colloc: 'cụm từ', 'phr v': 'cụm từ', phrase: 'cụm từ',
  idiom: 'thành ngữ',
};
const FILTER_CHIPS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'v', label: 'động từ' },
  { id: 'n', label: 'danh từ' },
  { id: 'adj', label: 'tính từ' },
  { id: 'adv', label: 'trạng từ' },
  { id: 'colloc', label: 'cụm từ' },
  { id: 'idiom', label: 'thành ngữ' },
];
const QUICK_SAMPLES = ['love', 'resilient', 'mitigate', 'take action', 'fall in love', 'bền vững'];

let activeRoot = null;
let dictRows = null;
let dictPromise = null;

function escRe(s) { return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function classifyPosTags(posRaw, kind) {
  const tags = new Set();
  const s = String(posRaw || '').toLowerCase();
  if (kind === 'i' || /idiom/.test(s)) tags.add('idiom');
  if (kind === 'c' || /colloc|phr/.test(s)) tags.add('colloc');
  for (const tok of s.split(/[,/;]+/).map((x) => x.trim().replace(/\s*\[.*?\]/g, ''))) {
    if (tok === 'v' || tok === 'verb' || tok === 'be-verb' || tok === 'modal') tags.add('v');
    else if (tok === 'n' || tok === 'noun') tags.add('n');
    else if (tok === 'adj' || tok === 'adjective') tags.add('adj');
    else if (tok === 'adv' || tok === 'adverb') tags.add('adv');
    else if (tok === 'colloc' || tok === 'phr v' || tok === 'phrase') tags.add('colloc');
    else if (tok === 'idiom') tags.add('idiom');
  }
  if (!tags.size) tags.add(kind === 'c' ? 'colloc' : 'n');
  return [...tags];
}

function posBadgeLabel(posRaw, kind) {
  if (kind === 'i' || /idiom/i.test(posRaw || '')) return 'thành ngữ';
  if (kind === 'c' || /colloc|phr/i.test(posRaw || '')) return 'cụm từ';
  const first = String(posRaw || '').split(/[,/;]/)[0].trim().replace(/\s*\[.*?\]/g, '').toLowerCase();
  return POS_VI_MAP[first] || (first || 'từ vựng');
}

function highlightQuery(text, query) {
  const raw = String(text || '');
  const q = String(query || '').trim();
  if (!q || q.length < 2) return esc(raw);
  try {
    const re = new RegExp(`(${escRe(q)})`, 'ig');
    return raw.split(re).map((part, i) => (i % 2 === 1 ? `<mark class="dict-hl">${esc(part)}</mark>` : esc(part))).join('');
  } catch {
    return esc(raw);
  }
}

function highlightExample(exEn, term) {
  const raw = String(exEn || '');
  const t = String(term || '').trim();
  if (!raw || !t) return esc(raw);
  try {
    const words = t.split(/\s+/).filter(Boolean);
    const pat = words.map((w) => escRe(w.length > 3 ? w.slice(0, -1) : w) + "[\\w']*").join('\\s+');
    const re = new RegExp(`(\\b${pat}\\b)`, 'i');
    const m = raw.match(re);
    if (!m) return esc(raw);
    const idx = m.index;
    return `${esc(raw.slice(0, idx))}<span class="dict-ex-hl">${esc(m[0])}</span>${esc(raw.slice(idx + m[0].length))}`;
  } catch {
    return esc(raw);
  }
}

async function loadOfflineDict() {
  if (dictRows) return dictRows;
  if (!dictPromise) {
    dictPromise = fetch('./data/dict.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        dictRows = Array.isArray(j?.d) ? j.d.map((r) => ({
          word: r[0] || '',
          pos: r[1] || '',
          ipa: r[2] || '',
          meaning: r[3] || '',
          usage: r[4] || '',
          exEn: r[5] || '',
          exVi: r[6] || '',
          level: r[7] || '',
          kind: r[8] || 'w',
          nw: norm(r[0]),
          nm: norm(r[3]),
        })) : [];
        return dictRows;
      })
      .catch(() => { dictRows = []; return dictRows; });
  }
  return dictPromise;
}

function searchPool(query, dir, pool) {
  const qRaw = String(query || '').trim();
  const qn = norm(qRaw);
  if (!qn) return [];
  const wantVi = dir === 'vi' || (dir === 'auto' && HAS_VI.test(qRaw));
  const wantEn = dir === 'en' || !wantVi;
  const wordRe = new RegExp(`(?:^| )${escRe(qn)}(?: |$)`);
  const scored = [];

  for (const e of pool) {
    let sc = 0;
    if (wantEn || dir === 'auto') {
      if (e.nw === qn) sc = 1000 + (e.kind === 'w' ? 40 : 0) + (e.usage ? 20 : 0);
      else if (e.nw.startsWith(qn + ' ')) sc = 760;
      else if (wordRe.test(e.nw)) sc = 680 + (e.kind === 'i' ? 20 : 0);
      else if (e.nw.startsWith(qn)) sc = 560 - Math.min(80, e.nw.length - qn.length);
      else if (qn.length >= 3 && e.nw.includes(qn)) sc = 360;
    }
    if ((wantVi || dir === 'auto') && sc < 450) {
      if (e.nm === qn) sc = Math.max(sc, 820);
      else if (wordRe.test(e.nm)) sc = Math.max(sc, 440);
      else if (qn.length >= 2 && e.nm.includes(qn)) sc = Math.max(sc, 290);
    }
    if (sc > 0) scored.push({ e, sc });
  }

  scored.sort((a, b) => (b.sc - a.sc) || (a.e.word.length - b.e.word.length));
  const seen = new Set();
  const out = [];
  for (const { e } of scored) {
    const k = `${e.nw}|${posBadgeLabel(e.pos, e.kind)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
    if (out.length >= 42) break;
  }
  return out;
}

async function fetchOnlineDirect(rawQ, dir) {
  const isVi = dir === 'vi' || (dir === 'auto' && HAS_VI.test(rawQ));
  const fetchJson = async (url) => {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), 4500);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      return r.ok ? await r.json() : null;
    } catch { return null; }
    finally { clearTimeout(tm); }
  };
  const mmTrans = async (text, pair) => {
    const j = await fetchJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${pair}`);
    const t = j?.responseData?.translatedText || '';
    return t && t.toLowerCase() !== text.toLowerCase() ? t : '';
  };

  let enQ = rawQ;
  let viMean = '';
  if (isVi) {
    enQ = await mmTrans(rawQ, 'vi|en');
    viMean = rawQ;
    if (!enQ) return [];
  }

  const isSingle = !enQ.includes(' ');
  const [dictRes, trVi] = await Promise.all([
    enQ.split(/\s+/).length <= 3 ? fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(enQ.toLowerCase())}`) : Promise.resolve(null),
    viMean ? Promise.resolve(viMean) : mmTrans(enQ, 'en|vi'),
  ]);

  const out = [];
  const d0 = Array.isArray(dictRes) ? dictRes[0] : null;
  const ipa = d0?.phonetic || (d0?.phonetics || []).find((p) => p?.text)?.text || '';
  if (d0?.meanings?.length) {
    for (const m of d0.meanings.slice(0, 3)) {
      const df = (m.definitions || [])[0];
      if (!df) continue;
      out.push({
        word: enQ, pos: m.partOfSpeech || '', ipa,
        meaning: trVi || df.definition,
        usage: df.definition,
        exEn: df.example || '', exVi: '',
        level: '', kind: isSingle ? 'w' : 'c', online: true,
      });
    }
  } else if (trVi) {
    out.push({
      word: enQ, pos: isSingle ? '' : 'colloc', ipa,
      meaning: trVi,
      usage: isVi ? `Tra ngược từ tiếng Việt: “${rawQ}”` : 'Kết quả dịch trực tuyến theo cụm từ',
      exEn: '', exVi: '', level: '', kind: isSingle ? 'w' : 'c', online: true,
    });
  }
  return out;
}

async function lookupOnline(rawQ, dir) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return [];
  const isLocal = /^(127\.0\.0\.1|localhost)$/i.test(location.hostname);
  if (!isLocal) {
    try {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(`./api/dict?q=${encodeURIComponent(rawQ)}&dir=${encodeURIComponent(dir)}`, { signal: ctl.signal });
      clearTimeout(tm);
      if (r.ok) {
        const j = await r.json();
        if (Array.isArray(j?.entries) && j.entries.length) return j.entries;
      }
    } catch {}
  }
  return fetchOnlineDirect(rawQ, dir);
}

/** v3.22.1: dọn bộ đệm tra mạng: bỏ cụm gõ dở (vd "shot taken from abov" khi đã có "shot taken from above"). Chạy một lần. */
export async function cleanDictCache() {
  if (await getMeta('dictCacheClean1', false)) return 0;
  const cache = (await getMeta('dictCache', [])) || [];
  const ws = cache.map((e) => norm(e.word));
  const keep = cache.filter((e, i) => !(ws[i].includes(' ') && ws.some((w, k) => k !== i && w.length > ws[i].length && w.length - ws[i].length <= 3 && w.startsWith(ws[i]))));
  if (keep.length !== cache.length) await setMeta('dictCache', keep);
  await setMeta('dictCacheClean1', true);
  return cache.length - keep.length;
}

async function saveOnlineToCache(entries) {
  if (!entries?.length) return;
  const prev = (await getMeta('dictCache', [])) || [];
  const map = new Map(prev.map((x) => [`${norm(x.word)}|${x.pos || ''}`, x]));
  for (const e of entries) map.set(`${norm(e.word)}|${e.pos || ''}`, { ...e, online: true });
  const list = [...map.values()].slice(-200);
  await setMeta('dictCache', list);
}

async function pushHistory(q) {
  const clean = String(q || '').trim();
  if (clean.length < 2) return;
  const prev = (await getMeta('dictHistory', [])) || [];
  const next = [clean, ...prev.filter((x) => norm(x) !== norm(clean))].slice(0, 20);
  await setMeta('dictHistory', next);
}

// ── Tra nhanh 1 từ cho thẻ chạm-là-hiện (js/tap-lookup.js · Phase 28A) ──
/** Các dạng gốc có thể của 1 từ: studies → study, watched → watch, running → run. */
export function lemmaCandidates(raw) {
  const w = norm(raw);
  if (!w) return [];
  const out = [w];
  const add = (x) => { if (x && x.length >= 2 && !out.includes(x)) out.push(x); };
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3)); }
  if (w.endsWith('ing')) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4)); }
  if (w.endsWith('ly')) add(w.slice(0, -2));
  if (w.endsWith('er')) add(w.slice(0, -2));
  if (w.endsWith('est')) add(w.slice(0, -3));
  return out;
}

/** Tìm 1 mục khớp đúng trong kho offline rồi bộ đệm; `online` thì tra mạng khi không có. Trả { entry, source } hoặc null. */
export async function lookupWord(raw, { online = true } = {}) {
  await cleanDictCache().catch(() => {});
  const cands = lemmaCandidates(raw);
  if (!cands.length) return null;
  const pool = await loadOfflineDict();
  for (const c of cands) {
    const hits = pool.filter((e) => e.nw === c);
    if (hits.length) {
      hits.sort((a, b) => (a.kind === 'w' ? 0 : 1) - (b.kind === 'w' ? 0 : 1) || (b.usage ? 1 : 0) - (a.usage ? 1 : 0));
      return { entry: hits[0], source: 'offline' };
    }
  }
  const cache = (await getMeta('dictCache', [])) || [];
  for (const c of cands) {
    const hit = cache.find((e) => norm(e.word) === c);
    if (hit) return { entry: hit, source: 'cache' };
  }
  if (!online) return null;
  const res = await lookupOnline(cands[0], 'en');
  if (res?.length) { await saveOnlineToCache(res); return { entry: res[0], source: 'online' }; }
  return null;
}

/** Lưu 1 mục từ điển vào thẻ ôn (bài `lesson`). Trả false nếu từ đã có sẵn. Không cộng EXP / vàng. */
export async function saveEntryToDeck(item, lesson = 'Từ điển đã lưu') {
  const cards = await all('cards');
  const key = norm(item.word);
  if (cards.some((c) => norm(c.front) === key)) return false;
  const isCol = item.kind === 'c' || item.kind === 'i';
  const payload = isCol
    ? { lesson, collocations: [{ phrase: item.word, meaning: item.meaning, example: item.exEn || '', example_vi: item.exVi || '', ipa: item.ipa || '', usage: item.usage || '' }] }
    : { lesson, vocab: [{ word: item.word, pos: item.pos || '', ipa: item.ipa || '', meaning: item.meaning, example: item.exEn || '', example_vi: item.exVi || '', usage: item.usage || '', level: item.level || '' }] };
  await importLesson(payload);
  emitStudy('dictSaved', 1, 'dict');
  updateBadge();
  return true;
}

export const posLabelVi = posBadgeLabel;
/** v3.21.0: tìm trong kho từ điển offline (Anh hoặc Việt), cho Sổ tay từ vựng. */
export async function searchDict(q, n = 20) { return searchPool(q, 'auto', await loadOfflineDict()).slice(0, n); }

let dictLocked = false;
let dictLockReason = '';

export function isDictLocked() { return dictLocked; }

export function setDictLocked(locked, reason = '🔒 Không được tra từ điển khi đang Chiến Đấu Linh Thú!') {
  dictLocked = !!locked;
  dictLockReason = locked ? reason : '';
  if (dictLocked) closeDict();
  if (typeof document !== 'undefined') {
    const btn = document.getElementById('dictBtn');
    if (btn) {
      btn.classList.toggle('is-locked', dictLocked);
      btn.setAttribute('aria-disabled', dictLocked ? 'true' : 'false');
      btn.title = dictLocked ? dictLockReason : 'Từ điển Anh ↔ Việt (Ctrl+K)';
    }
  }
}

let vvCleanup = null; // gỡ theo dõi bàn phím khi đóng Từ điển

export function closeDict() {
  if (vvCleanup) { vvCleanup(); vvCleanup = null; }
  if (activeRoot) {
    activeRoot.remove();
    activeRoot = null;
  }
}

// v1.93.0: tablet/máy tính → bảng cạnh phải cao trọn màn hình (styles.css).
// v1.86.0: điện thoại → Từ điển chiếm trọn phần màn hình phía trên bàn phím.
// Chrome Android chỉ thu "visual viewport" khi bàn phím bật nên khung position:fixed vẫn nằm sau bàn phím;
// đo visualViewport để đặt chiều cao & vị trí đúng phần còn nhìn thấy.
const isPhone = () => matchMedia('(max-width: 679px)').matches;
function trackKeyboard(root) {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  let raf = 0;
  const apply = () => {
    raf = 0;
    root.style.setProperty('--dict-vh', `${Math.round(vv.height)}px`);
    root.style.setProperty('--dict-top', `${Math.round(vv.offsetTop)}px`);
    // bàn phím đang mở khi phần nhìn thấy ngắn hơn hẳn cửa sổ
    root.classList.toggle('kb-open', vv.height < window.innerHeight * 0.82);
    // xoay máy / đổi cỡ cửa sổ khi đang mở: điện thoại = toàn màn hình, tablet/máy tính = bảng cạnh phải
    root.classList.toggle('dict-full', isPhone());
  };
  const onChange = () => { if (!raf) raf = requestAnimationFrame(apply); };
  apply();
  vv.addEventListener('resize', onChange);
  vv.addEventListener('scroll', onChange);
  window.addEventListener('resize', onChange);
  return () => { vv.removeEventListener('resize', onChange); vv.removeEventListener('scroll', onChange); window.removeEventListener('resize', onChange); if (raf) cancelAnimationFrame(raf); };
}

export async function openDict({ initialQuery = '', onSaved } = {}) {
  if (dictLocked) {
    toast(dictLockReason || '🔒 Không được tra từ điển khi đang Chiến Đấu Linh Thú!', 2600);
    return;
  }
  closeDict();

  const root = document.createElement('div');
  root.className = `dict-overlay dict-floating${isPhone() ? ' dict-full' : ''}`;
  root.id = 'dictOverlay';
  root.innerHTML = `
  <div class="dict-shell">
    <div class="dict-top">
      <div class="dict-search">
        <button type="button" class="dict-dir" id="dictDirBtn" title="Đổi chiều tra cứu (Tự động / Anh→Việt / Việt→Anh)">🌐</button>
        <input type="search" id="dictInput" autocomplete="off" spellcheck="false" placeholder="Nhập từ hoặc cụm từ để tra cứu…" value="${esc(initialQuery)}">
        <button type="button" class="dict-go" id="dictGoBtn" aria-label="Tra cứu">🔍</button>
      </div>
      <button type="button" class="wp-x" id="dictMiniBtn" title="Thu gọn / Mở rộng" aria-label="Thu gọn">–</button>
      <button type="button" class="wp-x" id="dictCloseBtn" aria-label="Đóng từ điển">✕</button>
    </div>

    <div class="dict-bar" id="dictBar" hidden>
      <div class="dict-bar-row">
        <b class="dict-res-lbl" id="dictResLbl">Kết quả</b>
        <button type="button" class="dict-help-link" id="dictHelpBtn">Không thấy đúng từ bạn cần?</button>
      </div>
      <div class="dict-chips" id="dictChips"></div>
    </div>

    <div class="dict-help-box" id="dictHelpBox" hidden>
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <b class="small">Mở rộng tra cứu hoặc tự tạo thẻ</b>
        <button type="button" class="btn primary small" id="dictOnlineNowBtn">🌐 Tra ngay trên mạng</button>
      </div>
      <details class="toggle" id="dictAddDet" style="margin:0"><summary class="small">➕ Tự thêm từ/cụm từ mới vào Kho SRS</summary>
        <div class="dict-add-form">
          <input type="text" id="daWord" placeholder="Từ hoặc cụm từ tiếng Anh (vd: serendipity)">
          <div class="row">
            <select id="daType" class="grow"><option value="vocab">Từ vựng</option><option value="colloc">Cụm từ / Collocation</option></select>
            <input type="text" id="daIpa" class="grow" placeholder="IPA (tuỳ chọn)">
          </div>
          <input type="text" id="daMean" placeholder="Nghĩa tiếng Việt *">
          <input type="text" id="daEx" placeholder="Câu ví dụ tiếng Anh (tuỳ chọn)">
          <button type="button" class="btn primary block small" id="daSaveBtn">🔖 Lưu vào bài “Từ điển đã lưu”</button>
        </div>
      </details>
    </div>

    <div class="dict-body" id="dictBody">
      <div class="dict-loading muted small center">Đang nạp kho 16.250+ mục từ điển…</div>
    </div>
  </div>`;

  document.body.appendChild(root);
  activeRoot = root;
  vvCleanup = trackKeyboard(root);

  const $r = (s) => root.querySelector(s);
  const input = $r('#dictInput');
  let dir = 'auto'; // auto | en | vi
  let activeChip = 'all';
  let curQuery = initialQuery.trim();
  let curResults = [];
  let onlineLoading = false;
  let onlineFetchedFor = '';
  let helpOpen = false;
  let debounceTm = 0;

  const myCards = (await all('cards')).filter((c) => c.type !== 'grammar' && c.front && c.back);
  const savedSet = new Set(myCards.map((c) => norm(c.front)));
  let cacheRows = ((await getMeta('dictCache', [])) || []).map((x) => ({ ...x, nw: norm(x.word), nm: norm(x.meaning) }));
  const personalRows = myCards.map((c) => ({
    word: c.front, pos: c.pos || (c.type === 'colloc' ? 'colloc' : ''),
    ipa: c.ipa || '', meaning: c.back, usage: c.usage || c.note || '',
    exEn: (c.examples && c.examples[0]?.en) || c.example || '',
    exVi: (c.examples && c.examples[0]?.vi) || c.exampleVi || '',
    level: c.level || '', kind: c.type === 'colloc' ? 'c' : 'w',
    inDeck: true, nw: norm(c.front), nm: norm(c.back),
  }));

  const offlineDict = await loadOfflineDict();
  const combinedPool = () => [...personalRows, ...cacheRows, ...offlineDict];

  async function renderEmpty() {
    $r('#dictBar').hidden = true;
    $r('#dictHelpBox').hidden = true;
    const hist = (await getMeta('dictHistory', [])) || [];
    $r('#dictBody').innerHTML = `
    <div class="dict-empty">
      <div class="dict-stat-pill">📚 <b>${offlineDict.length.toLocaleString('vi')}</b> mục offline sẵn sàng · 🌐 Tự động tra mạng khi cần</div>
      ${hist.length ? `
        <div class="dict-sec-row"><span class="small muted"><b>Tra gần đây</b></span><button type="button" class="dict-clr-btn" id="dictClrHist">Xoá</button></div>
        <div class="dict-sug-chips">${hist.map((h) => `<button type="button" class="pill-opt" data-sq="${esc(h)}">🕒 ${esc(h)}</button>`).join('')}</div>` : ''}
      <div class="dict-sec-row" style="margin-top:14px"><span class="small muted"><b>Thử tra nhanh (Anh hoặc Việt)</b></span></div>
      <div class="dict-sug-chips">${QUICK_SAMPLES.map((s) => `<button type="button" class="pill-opt" data-sq="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <p class="small muted center" style="margin-top:18px">Gõ bất kỳ từ, cụm từ, thành ngữ tiếng Anh hoặc nghĩa tiếng Việt nào. Bấm <b>🔖</b> để lưu ngay vào Kho ôn SRS.</p>
    </div>`;
    $r('#dictClrHist')?.addEventListener('click', async () => { await setMeta('dictHistory', []); renderEmpty(); });
    root.querySelectorAll('[data-sq]').forEach((b) => {
      b.onclick = () => { input.value = b.dataset.sq; runSearch(true); };
    });
  }

  function renderResults() {
    if (!curQuery) { renderEmpty(); return; }
    $r('#dictBar').hidden = false;
    $r('#dictHelpBox').hidden = !helpOpen;
    if (helpOpen) $r('#daWord').value = curQuery;

    // Tính số lượng từng chip từ loại
    const counts = { all: curResults.length };
    for (const r of curResults) {
      for (const tag of classifyPosTags(r.pos, r.kind)) counts[tag] = (counts[tag] || 0) + 1;
    }
    if (activeChip !== 'all' && !counts[activeChip]) activeChip = 'all';

    $r('#dictResLbl').textContent = `Kết quả (${curResults.length})`;
    $r('#dictChips').innerHTML = FILTER_CHIPS
      .filter((c) => c.id === 'all' || counts[c.id])
      .map((c) => `<button type="button" class="dict-chip ${activeChip === c.id ? 'active' : ''}" data-dc="${c.id}">${c.label}${c.id === 'all' ? '' : ` (${counts[c.id]})`}</button>`)
      .join('');

    root.querySelectorAll('[data-dc]').forEach((b) => {
      b.onclick = () => { activeChip = b.dataset.dc; haptic(6); renderResults(); };
    });

    const filtered = activeChip === 'all'
      ? curResults
      : curResults.filter((r) => classifyPosTags(r.pos, r.kind).includes(activeChip));

    const onlineBanner = onlineLoading
      ? `<div class="dict-online-note">🌐 Đang tra thêm trên mạng cho “<b>${esc(curQuery)}</b>”…</div>`
      : '';

    if (!filtered.length) {
      $r('#dictBody').innerHTML = `${onlineBanner}
      <div class="card center" style="padding:20px 14px">
        <p class="small" style="margin:0 0 10px">Chưa thấy kết quả cho <b>“${esc(curQuery)}”</b> trong kho offline.</p>
        <div class="row" style="justify-content:center">
          <button type="button" class="btn primary small" id="dictTryOnline">🌐 Tra trên mạng ngay</button>
          <button type="button" class="btn small" id="dictTryAdd">➕ Tự tạo thẻ</button>
        </div>
      </div>`;
      $r('#dictTryOnline')?.addEventListener('click', () => triggerOnline(true));
      $r('#dictTryAdd')?.addEventListener('click', () => { helpOpen = true; renderResults(); $r('#dictAddDet').open = true; });
      return;
    }

    $r('#dictBody').innerHTML = onlineBanner + filtered.map((r, i) => {
      const posTxt = posBadgeLabel(r.pos, r.kind);
      const isSaved = savedSet.has(norm(r.word));
      return `
      <article class="dict-card" data-di="${i}">
        <div class="dict-holes" aria-hidden="true"><span></span><span></span><span></span></div>
        <div class="dict-card-head">
          <div class="dict-badges">
            <span class="dict-pos-tag">${esc(posTxt)}</span>
            ${r.level ? `<span class="tag blue">${esc(r.level)}</span>` : ''}
            ${r.ipa ? `<span class="dict-ipa-tag">${esc(r.ipa)}</span>` : ''}
            ${r.online ? `<span class="tag purple">🌐 Trực tuyến</span>` : ''}
          </div>
          <div class="dict-acts">
            <button type="button" class="dict-round-btn" data-dsay="${esc(r.word)}" title="Nghe phát âm" aria-label="Nghe phát âm">🎧</button>
            <button type="button" class="dict-round-btn ${isSaved ? 'saved' : ''}" data-dsave="${i}" title="${isSaved ? 'Đã lưu trong Kho ôn' : 'Lưu vào Kho ôn SRS'}" aria-label="Lưu vào Kho ôn">${isSaved ? '✓' : '🔖'}</button>
          </div>
        </div>
        <div class="dict-word">${highlightQuery(r.word, curQuery)}</div>
        <div class="dict-mean">• ${esc(r.meaning)}</div>
        ${r.usage ? `<div class="dict-usage">${esc(r.usage)}</div>` : ''}
        ${r.exEn ? `
          <div class="dict-ex-wrap">
            <div class="dict-ex-head">
              <div class="grow">
                <div class="dict-ex-lbl">CÂU VÍ DỤ</div>
                <div class="dict-ex-en">${highlightExample(r.exEn, r.word)}</div>
              </div>
              <button type="button" class="dict-round-btn" data-dsay="${esc(r.exEn)}" title="Nghe câu ví dụ" aria-label="Nghe câu ví dụ">🎧</button>
            </div>
            ${r.exVi ? `<div class="dict-ex-vi">${esc(r.exVi)}</div>` : ''}
          </div>` : ''}
      </article>`;
    }).join('');

    root.querySelectorAll('[data-dsay]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); haptic(6); speak(b.dataset.dsay); };
    });
    root.querySelectorAll('[data-dsave]').forEach((b) => {
      b.onclick = async () => {
        const item = filtered[+b.dataset.dsave];
        if (!item) return;
        const key = norm(item.word);
        if (savedSet.has(key)) { toast(`“${item.word}” đã có sẵn trong Kho ôn của bạn ✓`); return; }
        const isCol = item.kind === 'c' || item.kind === 'i';
        const payload = isCol
          ? { lesson: 'Từ điển đã lưu', collocations: [{ phrase: item.word, meaning: item.meaning, example: item.exEn || '', example_vi: item.exVi || '', ipa: item.ipa || '', usage: item.usage || '' }] }
          : { lesson: 'Từ điển đã lưu', vocab: [{ word: item.word, pos: item.pos || '', ipa: item.ipa || '', meaning: item.meaning, example: item.exEn || '', example_vi: item.exVi || '', usage: item.usage || '', level: item.level || '' }] };
        await importLesson(payload);
        savedSet.add(key);
        emitStudy('dictSaved', 1, 'dict');
        b.classList.add('saved');
        b.textContent = '✓';
        haptic(12);
        updateBadge();
        onSaved?.();
        toast(`🔖 Đã lưu “${item.word}” vào bài “Từ điển đã lưu”`);
      };
    });
  }

  async function triggerOnline(force = false) {
    const q = curQuery;
    if (!q || q.length < 2) return;
    if (!force && onlineFetchedFor === `${dir}|${norm(q)}`) return;
    onlineFetchedFor = `${dir}|${norm(q)}`;
    onlineLoading = true;
    renderResults();
    const fetched = await lookupOnline(q, dir);
    onlineLoading = false;
    if (curQuery !== q || !activeRoot) return;
    if (fetched.length) {
      await saveOnlineToCache(fetched);
      const normFetched = fetched.map((x) => ({ ...x, nw: norm(x.word), nm: norm(x.meaning) }));
      const map = new Map(cacheRows.map((x) => [`${x.nw}|${x.pos || ''}`, x]));
      normFetched.forEach((x) => map.set(`${x.nw}|${x.pos || ''}`, x));
      cacheRows = [...map.values()].slice(-200);
      // Chèn kết quả online lên đầu nếu chưa có khớp chính xác ở offline
      const existingKeys = new Set(curResults.map((x) => `${x.nw}|${posBadgeLabel(x.pos, x.kind)}`));
      const freshOnline = normFetched.filter((x) => !existingKeys.has(`${x.nw}|${posBadgeLabel(x.pos, x.kind)}`));
      curResults = [...freshOnline, ...curResults].slice(0, 45);
      if (force) toast(`🌐 Đã tìm thấy ${fetched.length} kết quả trực tuyến`);
    } else if (force) {
      toast('Không tìm thấy thêm trên mạng (hoặc đang ngoại tuyến). Bạn có thể tự tạo thẻ bên dưới.', 3200);
    }
    renderResults();
  }

  // Phase 25A: đếm 1 lượt tra cứu khi người học dừng gõ ≥ 1,2 giây (mỗi từ chỉ tính 1 lần/lần mở)
  const countedQueries = new Set();
  let lookupTimer = null;
  function countLookupLater(explicit) {
    clearTimeout(lookupTimer);
    const q = norm(curQuery);
    if (q.length < 2 || countedQueries.has(q)) return;
    lookupTimer = setTimeout(() => {
      if (norm(curQuery) !== q || countedQueries.has(q) || !curResults.length) return;
      countedQueries.add(q);
      emitStudy('lookups', 1, 'dict');
    }, explicit ? 0 : 1200);
  }

  async function runSearch(explicit = false) {
    curQuery = input.value.trim();
    activeChip = 'all';
    if (!curQuery) { curResults = []; renderEmpty(); return; }
    if (explicit) pushHistory(curQuery);
    if (explicit && root.classList.contains('is-minimized')) { root.classList.remove('is-minimized'); $r('#dictMiniBtn').textContent = '–'; $r('#dictMiniBtn').setAttribute('aria-label', 'Thu gọn'); }
    curResults = searchPool(curQuery, dir, combinedPool());
    renderResults();
    $r('.dict-shell').scrollTop = 0;
    countLookupLater(explicit);

    const qn = norm(curQuery);
    const hasExact = curResults.some((r) => r.nw === qn || r.nm === qn);
    if (!hasExact && curQuery.length >= 2 && (explicit || curResults.length < 3)) {
      triggerOnline(false);
    }
  }

  $r('#dictCloseBtn').onclick = () => closeDict();
  $r('#dictMiniBtn').onclick = () => {
    const mini = root.classList.toggle('is-minimized');
    $r('#dictMiniBtn').textContent = mini ? '⤢' : '–';
    $r('#dictMiniBtn').setAttribute('aria-label', mini ? 'Mở rộng' : 'Thu gọn');
    if (mini) input.blur();
  };
  $r('#dictDirBtn').onclick = () => {
    const order = ['auto', 'en', 'vi'];
    dir = order[(order.indexOf(dir) + 1) % order.length];
    const meta = { auto: ['🌐', 'Tự động Anh ↔ Việt'], en: ['🇬🇧', 'Anh → Việt'], vi: ['🇻🇳', 'Việt → Anh'] }[dir];
    $r('#dictDirBtn').textContent = meta[0];
    toast('Chiều tra cứu: ' + meta[1], 1800);
    haptic(8);
    if (curQuery) runSearch(false);
  };
  // Bấm tra (🔍 / Enter) trên điện thoại → hạ bàn phím để đọc trọn kết quả
  const doneTyping = () => { if (isPhone() || matchMedia('(pointer: coarse)').matches) input.blur(); };
  $r('#dictGoBtn').onclick = () => { haptic(8); runSearch(true); doneTyping(); };
  $r('#dictHelpBtn').onclick = () => { helpOpen = !helpOpen; renderResults(); };
  $r('#dictOnlineNowBtn').onclick = () => { haptic(8); triggerOnline(true); };

  $r('#daSaveBtn').onclick = async () => {
    const w = $r('#daWord').value.trim();
    const m = $r('#daMean').value.trim();
    const tp = $r('#daType').value;
    const ipa = $r('#daIpa').value.trim();
    const ex = $r('#daEx').value.trim();
    if (!w || !m) return toast('Cần nhập đủ Từ tiếng Anh và Nghĩa tiếng Việt');
    const payload = tp === 'colloc'
      ? { lesson: 'Từ điển đã lưu', collocations: [{ phrase: w, meaning: m, ipa, example: ex }] }
      : { lesson: 'Từ điển đã lưu', vocab: [{ word: w, meaning: m, ipa, example: ex }] };
    await importLesson(payload);
    savedSet.add(norm(w));
    personalRows.unshift({ word: w, pos: tp === 'colloc' ? 'colloc' : '', ipa, meaning: m, usage: '', exEn: ex, exVi: '', level: '', kind: tp === 'colloc' ? 'c' : 'w', inDeck: true, nw: norm(w), nm: norm(m) });
    $r('#daMean').value = ''; $r('#daEx').value = ''; $r('#daIpa').value = '';
    helpOpen = false;
    haptic(12);
    updateBadge();
    onSaved?.();
    toast(`✅ Đã tạo thẻ “${w}” trong bài “Từ điển đã lưu”`);
    runSearch(false);
  };

  input.oninput = () => {
    clearTimeout(debounceTm);
    debounceTm = setTimeout(() => runSearch(false), 180);
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(debounceTm); runSearch(true); doneTyping(); }
    else if (e.key === 'Escape') closeDict();
  };

  if (curQuery) await runSearch(true);
  else await renderEmpty();
  // Mở kèm từ (chia sẻ từ app khác / lối tắt) → hiện ngay nghĩa, không bật bàn phím che kết quả
  if (!curQuery) setTimeout(() => input.focus(), 80);
}
