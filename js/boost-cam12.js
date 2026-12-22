// Boost Your Vocabulary · Cambridge IELTS 12 (v3.23.0).
// 4 Test × 12 bài đọc đồng hành tự soạn kèm 445 từ vựng học thuật, dịch nghĩa Anh–Việt,
// chạm dịch từ trực tiếp (ưu tiên từ điển Boost → dự phòng dict offline/online), khung dán bài đọc cá nhân lưu 100% cục bộ,
// bài tập từ vựng, luyện Reading (TFNG/MCQ/Fill) và mẫu câu học thuật.
// Mở trang, tra từ, lưu thẻ và nhập từ vào kho ôn KHÔNG cộng EXP hay vàng.
import { esc, norm, shuffle, toast, haptic, dstr } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { importLesson } from './srs.js';
import { speak, stopSpeech } from './speech.js';
import { saveEntryToDeck, posLabelVi, isDictLocked } from './dict.js';
import { openLookup, closeLookup } from './tap-lookup.js';

const INDEX_URL = './data/boost-cam12/index.json';
const META_KEY = 'boostCam12';
const TEXTS_KEY = 'boostCam12Texts';

let INDEX = null;
const TEST_CACHE = new Map();
let renderSeq = 0;
let active = { test: 0, id: null, tab: 'read', showVi: true, q: '', examLock: false, pasteOpen: false, quiz: null, patAns: {}, patDone: false, readPicks: {}, readDone: false };
let pop = null;
let popAnchor = null;

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// --- Pure helpers (exported for unit tests) ---

/** Build word-boundary regexes matching headword + common English inflections. */
export function highlightBoostText(text, vocabList = []) {
  const src = String(text || '');
  const ranges = [];
  const sorted = vocabList
    .map((v, idx) => ({ v, idx, w: String(v.word || '').trim() }))
    .filter((x) => x.w.length >= 2)
    .sort((a, b) => b.w.length - a.w.length);

  for (const item of sorted) {
    const parts = item.w.split(/\s+/).filter(Boolean);
    const pat = parts.map((p, i) => {
      const base = p.toLowerCase();
      if (i === parts.length - 1 && base.length >= 4 && !/[-']/.test(base)) {
        const stem = /(?:e|y)$/.test(base) ? base.slice(0, -1) : base;
        return escRe(stem) + "[a-z']{0,4}";
      }
      return escRe(base);
    }).join('\\s+');
    const re = new RegExp(`\\b${pat}\\b`, 'gi');
    let m;
    while ((m = re.exec(src))) {
      const s = m.index;
      const e = s + m[0].length;
      if (!ranges.some((r) => s < r.e && e > r.s)) {
        ranges.push({ s, e, idx: item.idx });
      }
    }
  }
  ranges.sort((a, b) => a.s - b.s);

  const wrapPlain = (chunk) => chunk.split(/([A-Za-z][A-Za-z'’-]*)/g).map((tok, i) =>
    i % 2 === 1 ? `<span class="tw" data-w="${esc(tok)}">${esc(tok)}</span>` : esc(tok)
  ).join('');

  let out = '';
  let pos = 0;
  for (const r of ranges) {
    out += wrapPlain(src.slice(pos, r.s));
    out += `<mark class="bc-w" data-bi="${r.idx}">${esc(src.slice(r.s, r.e))}</mark>`;
    pos = r.e;
  }
  out += wrapPlain(src.slice(pos));
  return out;
}

/** Build a 10-question vocabulary quiz mixing Vietnamese meaning, Boost synonym, and context fill. */
export function buildVocabQuiz(passage, count = 10) {
  const vocab = Array.isArray(passage?.vocab) ? passage.vocab : [];
  if (vocab.length < 4) return [];
  const text = (passage.paragraphs || []).join(' ');
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 30);
  const pool = shuffle(vocab.map((v, i) => ({ ...v, _i: i }))).slice(0, Math.min(count, vocab.length));
  return pool.map((target, idx) => {
    const others = shuffle(vocab.filter((x) => norm(x.word) !== norm(target.word))).slice(0, 3);
    const mode = idx % 3;
    if (mode === 2) {
      const re = new RegExp(`\\b${escRe(target.word.split(' ')[0])}[a-z']*\\b`, 'i');
      const sent = sentences.find((s) => re.test(s));
      if (sent) {
        const blank = sent.replace(re, '______');
        const opts = shuffle([target.word, ...others.map((o) => o.word)]);
        return { kind: 'ctx', prompt: `Chọn từ phù hợp điền vào chỗ trống:`, sub: blank, answer: opts.indexOf(target.word), opts, word: target.word, vi: target.vi, boost: target.boost };
      }
    }
    if (mode === 1 && target.boost) {
      const opts = shuffle([target.boost, ...others.map((o) => o.boost || o.vi)]);
      return { kind: 'syn', prompt: `“${target.word}” gần nghĩa / được giải thích đúng nhất là:`, sub: target.ipa || '', answer: opts.indexOf(target.boost), opts, word: target.word, vi: target.vi, boost: target.boost };
    }
    const opts = shuffle([target.vi, ...others.map((o) => o.vi)]);
    return { kind: 'vi', prompt: `Nghĩa tiếng Việt của “${target.word}” là:`, sub: target.ipa || '', answer: opts.indexOf(target.vi), opts, word: target.word, vi: target.vi, boost: target.boost };
  });
}

/** Grade a Reading question (tfng, mcq, or fill with article stripping). */
export function gradeReadingAnswer(q, userVal) {
  if (!q) return false;
  if (q.type === 'mcq') return Number(userVal) === Number(q.answer);
  if (q.type === 'tfng') return String(userVal || '').trim().toUpperCase() === String(q.answer || '').trim().toUpperCase();
  const stripArt = (s) => norm(String(s || '')).replace(/^(?:a|an|the)\s+/, '');
  const u = stripArt(userVal);
  if (!u) return false;
  const accepted = [q.answer, ...(Array.isArray(q.accept) ? q.accept : [])];
  return accepted.some((a) => stripArt(a) === u);
}

// --- Data loading ---

async function loadIndex() {
  if (INDEX) return INDEX;
  const r = await fetch(INDEX_URL);
  if (!r.ok) throw new Error('Không tải được danh mục Boost CAM 12.');
  INDEX = await r.json();
  return INDEX;
}

async function loadTest(testNum) {
  if (TEST_CACHE.has(testNum)) return TEST_CACHE.get(testNum);
  const idx = await loadIndex();
  const meta = idx.tests.find((t) => t.test === testNum);
  if (!meta) throw new Error(`Không tìm thấy Test ${testNum}.`);
  const r = await fetch(meta.file);
  if (!r.ok) throw new Error(`Không tải được dữ liệu ${meta.title}.`);
  const data = await r.json();
  TEST_CACHE.set(testNum, data);
  return data;
}

export function resetBoostCam12() {
  closeBoostPop();
  closeLookup();
  stopSpeech();
  active = { test: active.test || 0, id: null, tab: 'read', showVi: active.showVi, q: '', examLock: false, pasteOpen: false, quiz: null, patAns: {}, patDone: false, readPicks: {}, readDone: false };
}

// --- Floating translation popover for Boost highlighted terms ---

function closeBoostPop() {
  pop?.remove(); pop = null;
  popAnchor?.classList.remove('bc-on'); popAnchor = null;
  document.removeEventListener('pointerdown', onPopOutside, true);
  window.removeEventListener('scroll', closeBoostPop, true);
  window.removeEventListener('resize', closeBoostPop);
}

function onPopOutside(e) {
  if (pop && !pop.contains(e.target) && e.target !== popAnchor) closeBoostPop();
}

function placePop(anchor) {
  if (!pop) return;
  const r = anchor.getBoundingClientRect();
  const w = Math.min(316, window.innerWidth - 16);
  pop.style.width = `${w}px`;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  pop.style.left = `${left}px`;
  const h = pop.offsetHeight;
  const below = r.bottom + 8;
  pop.style.top = `${below + h > window.innerHeight - 8 && r.top - h - 8 > 8 ? r.top - h - 8 : below}px`;
}

function openBoostPop(anchor, v, passageTitle) {
  closeLookup();
  closeBoostPop();
  if (isDictLocked()) { toast('🔒 Đang khóa từ điển lúc này'); return; }
  popAnchor = anchor;
  anchor.classList.add('bc-on');
  pop = document.createElement('div');
  pop.className = 'tl-pop bc-pop';
  pop.setAttribute('role', 'dialog');
  pop.innerHTML = `<div class="tl-head"><b>${esc(v.word)}</b>${v.ipa ? `<span class="tl-ipa">${esc(v.ipa)}</span>` : ''}<button class="tl-x" aria-label="Đóng">✕</button></div>
    <div class="tl-meta"><span class="tag blue">📘 Boost CAM 12</span>${v.pos ? `<span class="tag">${esc(posLabelVi(v.pos))}</span>` : ''}</div>
    <div class="tl-mean">${esc(v.vi)}</div>
    ${v.boost ? `<div class="bc-boost-def"><b>Đồng nghĩa / giải thích:</b> ${esc(v.boost)}</div>` : ''}
    <div class="tl-act"><button class="btn bc-say">🔊 Nghe</button><button class="btn primary bc-save">🔖 Lưu thẻ ôn</button></div>`;
  document.body.appendChild(pop);
  placePop(anchor);
  pop.querySelector('.tl-x').onclick = closeBoostPop;
  pop.querySelector('.bc-say').onclick = () => { haptic(6); speak(v.word); };
  pop.querySelector('.bc-save').onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    const added = await saveEntryToDeck({ word: v.word, ipa: v.ipa || '', pos: v.pos || '', meaning: v.vi, exEn: v.boost || '' }, `Boost CAM 12 · ${passageTitle}`);
    haptic(12);
    b.textContent = added ? '✓ Đã lưu' : '✓ Đã có';
    toast(added ? `🔖 Đã lưu “${v.word}” vào kho ôn` : `“${v.word}” đã có trong kho ôn`);
  };
  setTimeout(() => {
    document.addEventListener('pointerdown', onPopOutside, true);
    window.addEventListener('scroll', closeBoostPop, true);
    window.addEventListener('resize', closeBoostPop);
  }, 0);
}

// --- Views ---

export async function viewBoostCam12(el, ctx) {
  const mySeq = ++renderSeq;
  closeBoostPop();
  closeLookup();
  let idx;
  try {
    idx = await loadIndex();
  } catch (e) {
    if (mySeq !== renderSeq) return;
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const prog = (await getMeta(META_KEY, {})) || {};
  if (mySeq !== renderSeq) return;
  if (!active.id) return renderHub(el, idx, prog, ctx);

  let found = null;
  for (const t of idx.tests) {
    const m = t.passages.find((p) => p.id === active.id);
    if (m) {
      const data = await loadTest(t.test);
      found = data.passages.find((p) => p.id === active.id);
      break;
    }
  }
  if (mySeq !== renderSeq) return;
  if (!found) { active.id = null; return renderHub(el, idx, prog, ctx); }
  const customTexts = (await getMeta(TEXTS_KEY, {})) || {};
  if (mySeq !== renderSeq) return;
  renderPassage(el, found, prog[found.id] || {}, customTexts[found.id] || '', ctx);
}

function renderHub(el, idx, prog, ctx) {
  const allMeta = idx.tests.flatMap((t) => t.passages.map((p) => ({ ...p, test: t.test })));
  const doneRead = allMeta.filter((p) => prog[p.id]?.reading?.best > 0).length;
  const doneVoc = allMeta.filter((p) => prog[p.id]?.vocab?.passed).length;
  const donePat = allMeta.filter((p) => prog[p.id]?.patterns?.passed).length;
  const totalVoc = allMeta.reduce((s, p) => s + p.vocabCount, 0);
  const shownTests = active.test ? idx.tests.filter((t) => t.test === active.test) : idx.tests;

  el.innerHTML = `
  <div class="card">
    <div class="row" style="gap:8px;align-items:flex-start">
      <div class="grow">
        <div class="small muted">📘 ${esc(idx.book.authors)}</div>
        <h2 style="margin:2px 0 4px">${esc(idx.book.title)}</h2>
        <div class="small muted">${esc(idx.book.description)}</div>
      </div>
      <button class="btn" id="bcBack" style="flex:none;min-height:32px;padding:2px 10px;font-size:.84rem">← Đọc</button>
    </div>
    <div class="bc-stats">
      <span class="tag blue">📚 ${totalVoc} từ học thuật</span>
      <span class="tag green">📖 Đọc ${doneRead}/12</span>
      <span class="tag purple">🔤 Từ ${doneVoc}/12</span>
      <span class="tag">🧩 Mẫu câu ${donePat}/12</span>
    </div>
    <div class="progress" style="margin-top:8px"><i style="width:${Math.round(((doneRead + doneVoc + donePat) / 36) * 100)}%"></i></div>
  </div>
  <div class="chips" style="margin:8px 0">
    <button class="chip ${active.test === 0 ? 'on' : ''}" data-bt="0">Tất cả (4 Test)</button>
    ${idx.tests.map((t) => `<button class="chip ${active.test === t.test ? 'on' : ''}" data-bt="${t.test}">${esc(t.title)}</button>`).join('')}
  </div>
  ${shownTests.map((t) => `
    <div class="section">📘 ${esc(t.title)}</div>
    <div class="bc-hub-grid">
      ${t.passages.map((p) => {
        const st = prog[p.id] || {};
        return `<button class="bc-card" data-bp="${esc(p.id)}">
          <div class="row" style="justify-content:space-between;gap:6px">
            <span class="tag">${esc(p.level)} · P${p.num}</span>
            <span class="muted small">${p.vocabCount} từ</span>
          </div>
          <div class="bc-card-t">${esc(p.title)}</div>
          <div class="muted small">${esc(p.subtitle)}</div>
          <div class="bc-card-tags">
            <span class="tag ${st.reading?.best > 0 ? 'green' : ''}">📖 ${st.reading?.best != null ? `${st.reading.best}/${st.reading.total}` : 'Đọc'}</span>
            <span class="tag ${st.vocab?.passed ? 'green' : ''}">🔤 ${st.vocab?.best != null ? `${st.vocab.best}%` : 'Từ'}</span>
            <span class="tag ${st.patterns?.passed ? 'green' : ''}">🧩 ${st.patterns?.best != null ? `${st.patterns.best}/4` : 'Câu'}</span>
          </div>
        </button>`;
      }).join('')}
    </div>
  `).join('')}`;

  el.querySelector('#bcBack').onclick = () => { resetBoostCam12(); ctx.onBack?.(); };
  el.querySelectorAll('[data-bt]').forEach((b) => b.onclick = () => { active.test = +b.dataset.bt; viewBoostCam12(el, ctx); });
  el.querySelectorAll('[data-bp]').forEach((b) => b.onclick = () => {
    haptic(6);
    active.id = b.dataset.bp;
    active.tab = 'read';
    active.quiz = null;
    active.patAns = {};
    active.patDone = false;
    active.readPicks = {};
    active.readDone = false;
    active.examLock = false;
    active.pasteOpen = false;
    viewBoostCam12(el, ctx);
    el.scrollIntoView?.({ block: 'start' });
  });
}

function renderPassage(el, p, pProg, customText, ctx) {
  const tabs = [
    ['read', '📖 Đọc & Dịch từ'],
    ['vocab', '🔤 Bài tập Từ vựng'],
    ['reading', '🎯 Luyện Reading'],
    ['patterns', '🧩 Mẫu câu học thuật'],
  ];
  el.innerHTML = `
  <div class="card">
    <div class="row" style="gap:8px;align-items:center">
      <button class="btn" id="bcToHub" style="min-height:32px;padding:2px 10px;font-size:.84rem;flex:none">← Danh sách</button>
      <div class="grow" style="min-width:0">
        <div class="small muted">Test ${p.test} · Passage ${p.num} · ${esc(p.level)}</div>
        <h2 style="margin:0;font-size:1.05rem">${esc(p.title)}</h2>
      </div>
    </div>
    <div class="chips bc-tabs" style="margin:10px 0 0">
      ${tabs.map(([k, lb]) => `<button class="chip ${active.tab === k ? 'on' : ''}" data-bctab="${k}">${lb}</button>`).join('')}
    </div>
  </div>
  <div id="bcBody"></div>`;

  el.querySelector('#bcToHub').onclick = () => { stopSpeech(); active.id = null; viewBoostCam12(el, ctx); };
  el.querySelectorAll('[data-bctab]').forEach((b) => b.onclick = () => {
    stopSpeech();
    closeBoostPop();
    closeLookup();
    active.tab = b.dataset.bctab;
    viewBoostCam12(el, ctx);
  });

  const body = el.querySelector('#bcBody');
  if (active.tab === 'read') return renderReadTab(body, el, p, customText, ctx);
  if (active.tab === 'vocab') return renderVocabTab(body, el, p, pProg, ctx);
  if (active.tab === 'reading') return renderReadingTab(body, el, p, pProg, ctx);
  return renderPatternsTab(body, el, p, pProg, ctx);
}

function bindPassageLookup(container, p, allow = () => true) {
  container.addEventListener('click', (ev) => {
    if (!allow()) return;
    const bm = ev.target.closest?.('.bc-w');
    if (bm && container.contains(bm)) {
      const v = p.vocab[+bm.dataset.bi];
      if (v) { ev.stopPropagation(); haptic(6); openBoostPop(bm, v, p.title); }
      return;
    }
    const tw = ev.target.closest?.('.tw');
    if (tw && container.contains(tw)) {
      ev.stopPropagation();
      haptic(6);
      openLookup(tw, tw.dataset.w, { lesson: `Boost CAM 12 · ${p.title}` });
    }
  });
}

function renderReadTab(body, rootEl, p, customText, ctx) {
  const usingCustom = !!customText.trim();
  const paras = usingCustom
    ? customText.split(/\n{2,}|\r?\n/).map((s) => s.trim()).filter(Boolean)
    : p.paragraphs;
  const qNorm = norm(active.q);
  const filtered = p.vocab.filter((v) => !qNorm || norm(v.word).includes(qNorm) || norm(v.vi).includes(qNorm) || norm(v.boost).includes(qNorm));

  body.innerHTML = `
  <div class="bc-layout">
    <div class="card bc-passage-col">
      <div class="row" style="justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <span class="tag ${usingCustom ? 'purple' : 'blue'}">${usingCustom ? '📋 Bài đọc cá nhân (lưu cục bộ)' : '📝 Bài đọc đồng hành tự soạn'}</span>
        <div class="row" style="gap:6px">
          <button class="btn" id="bcReadAll" style="min-height:28px;padding:2px 9px;font-size:.78rem">🔊 Nghe đoạn A</button>
          <button class="btn" id="bcPasteToggle" style="min-height:28px;padding:2px 9px;font-size:.78rem">📋 ${usingCustom ? 'Sửa bản dán' : 'Dán bài gốc của bạn'}</button>
        </div>
      </div>
      ${active.pasteOpen ? `<div class="bc-paste-box">
        <div class="small muted" style="margin-bottom:6px">Dán đoạn văn từ sách/PDF cá nhân để app tự tô sáng &amp; chạm dịch từ Boost CAM 12. Dữ liệu chỉ lưu cục bộ trên máy bạn (IndexedDB), không gửi lên máy chủ.</div>
        <textarea id="bcPasteTxt" rows="6" placeholder="Dán văn bản tiếng Anh vào đây…">${esc(customText)}</textarea>
        <div class="row" style="margin-top:6px;gap:6px">
          <button class="btn primary" id="bcPasteSave">Áp dụng &amp; Tô sáng từ</button>
          ${usingCustom ? '<button class="btn" id="bcPasteClear">Quay về bài mẫu</button>' : ''}
        </div>
      </div>` : ''}
      <div class="bc-text" id="bcText">
        ${paras.map((para) => `<p>${highlightBoostText(para, p.vocab)}</p>`).join('')}
      </div>
      <div class="muted" style="font-size:.76rem;margin-top:10px;border-top:1px solid var(--line);padding-top:8px">
        💡 Chạm <mark class="bc-w bc-sample">từ được tô sáng</mark> để xem dịch tiếng Việt + đồng nghĩa Boost CAM; chạm từ khác để tra từ điển. Tra từ không cộng điểm.
      </div>
      ${Array.isArray(p.awl) && p.awl.length ? `<details class="toggle" style="margin-top:8px">
        <summary>🎓 Từ học thuật AWL trong bài (${p.awl.length} từ — chạm để tra)</summary>
        <div class="row" id="bcAwlList" style="flex-wrap:wrap;gap:6px;margin-top:8px">
          ${p.awl.map((w) => `<span class="tag tw" data-w="${esc(w)}" style="cursor:pointer">${esc(w)}</span>`).join('')}
        </div>
      </details>` : ''}
      <div class="muted" style="font-size:.74rem;margin-top:6px">${esc(p.sourceNote || '')}</div>
    </div>
    <div class="card bc-gloss-col">
      <div class="row" style="justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <b>📚 Từ vựng Boost (${filtered.length}/${p.vocab.length})</b>
        <label class="row small" style="gap:4px;cursor:pointer"><input type="checkbox" id="bcShowVi" ${active.showVi ? 'checked' : ''} style="width:auto;margin:0"> Hiện dịch Việt</label>
      </div>
      <div class="row" style="gap:6px;margin-bottom:8px">
        <input id="bcSearch" type="search" placeholder="Tìm từ / nghĩa…" value="${esc(active.q)}">
        <button class="btn primary" id="bcImportAll" style="flex:none;white-space:nowrap">📥 Lưu kho ôn</button>
      </div>
      <div class="bc-gloss-list">
        ${filtered.map((v) => `<div class="bc-gitem">
          <div class="grow" style="min-width:0">
            <div class="row" style="gap:5px;flex-wrap:wrap">
              <b>${esc(v.word)}</b>
              ${v.ipa ? `<span class="muted small">${esc(v.ipa)}</span>` : ''}
              ${v.pos ? `<span class="tag">${esc(posLabelVi(v.pos))}</span>` : ''}
            </div>
            ${active.showVi ? `<div class="small bc-vi">${esc(v.vi)}</div>` : ''}
            <div class="muted" style="font-size:.78rem">${esc(v.boost)}</div>
          </div>
          <div class="row" style="gap:4px;flex:none">
            <button class="btn" data-bcsay="${esc(v.word)}" aria-label="Nghe ${esc(v.word)}" style="min-height:28px;padding:2px 7px">🔊</button>
            <button class="btn" data-bcsave="${esc(v.word)}" aria-label="Lưu ${esc(v.word)}" style="min-height:28px;padding:2px 7px">🔖</button>
          </div>
        </div>`).join('')}
      </div>
    </div>
  </div>`;

  bindPassageLookup(body.querySelector('#bcText'), p);
  const awlBox = body.querySelector('#bcAwlList');
  if (awlBox) bindPassageLookup(awlBox, p);
  body.querySelector('#bcReadAll').onclick = () => { haptic(6); speak(paras[0] || ''); };
  body.querySelector('#bcPasteToggle').onclick = () => { active.pasteOpen = !active.pasteOpen; viewBoostCam12(rootEl, ctx); };
  body.querySelector('#bcPasteSave')?.addEventListener('click', async () => {
    const val = body.querySelector('#bcPasteTxt').value.trim();
    await updateMeta(TEXTS_KEY, (m) => ({ ...(m || {}), [p.id]: val }), {});
    active.pasteOpen = false;
    toast(val ? '✅ Đã áp dụng bài đọc cá nhân (chỉ lưu trên máy)' : 'Đã quay về bài đọc mẫu');
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelector('#bcPasteClear')?.addEventListener('click', async () => {
    await updateMeta(TEXTS_KEY, (m) => { const n = { ...(m || {}) }; delete n[p.id]; return n; }, {});
    active.pasteOpen = false;
    toast('Đã xoá bản dán, quay về bài đọc đồng hành');
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelector('#bcShowVi').onchange = (e) => { active.showVi = e.target.checked; viewBoostCam12(rootEl, ctx); };
  body.querySelector('#bcSearch').oninput = (e) => {
    active.q = e.target.value;
    clearTimeout(renderReadTab._t);
    renderReadTab._t = setTimeout(() => {
      const pos = e.target.selectionStart || 0;
      viewBoostCam12(rootEl, ctx).then(() => {
        const inp = rootEl.querySelector('#bcSearch');
        inp?.focus(); inp?.setSelectionRange(pos, pos);
      });
    }, 180);
  };
  body.querySelector('#bcImportAll').onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    await importLesson({
      lesson: `Boost CAM 12 · ${p.title}`,
      level: p.level,
      pri: 2,
      vocab: p.vocab.map((v) => ({
        word: v.word, ipa: v.ipa, pos: v.pos, meaning: v.vi,
        usage: `Boost synonym/gloss: ${v.boost}`,
        synonyms: v.synonyms,
      })),
    });
    haptic(12);
    b.textContent = '✓ Đã thêm';
    toast(`📥 Đã thêm ${p.vocab.length} từ vào kho ôn SRS (không cộng EXP)`);
  };
  body.querySelectorAll('[data-bcsay]').forEach((b) => b.onclick = () => { haptic(6); speak(b.dataset.bcsay); });
  body.querySelectorAll('[data-bcsave]').forEach((b) => b.onclick = async () => {
    const v = p.vocab.find((x) => x.word === b.dataset.bcsave);
    if (!v) return;
    b.disabled = true;
    const added = await saveEntryToDeck({ word: v.word, ipa: v.ipa || '', pos: v.pos || '', meaning: v.vi, exEn: v.boost || '' }, `Boost CAM 12 · ${p.title}`);
    b.textContent = '✓';
    toast(added ? `🔖 Đã lưu “${v.word}”` : `“${v.word}” đã có trong kho ôn`);
  });
}

function renderVocabTab(body, rootEl, p, pProg, ctx) {
  if (!active.quiz || active.quiz.forId !== p.id) {
    active.quiz = { forId: p.id, items: buildVocabQuiz(p, 10), i: 0, picks: {}, rewardMsg: '' };
  }
  const qz = active.quiz;
  const total = qz.items.length;
  if (qz.i >= total) {
    const right = qz.items.filter((it, k) => qz.picks[k] === it.answer).length;
    const pct = total ? Math.round((right / total) * 100) : 0;
    const passed = pct >= 60;
    body.innerHTML = `<div class="card">
      <h3 style="margin:0 0 6px">${passed ? '🎉 Hoàn thành bài tập từ vựng!' : '💪 Cố thêm chút nữa nhé'}</h3>
      <div style="font-size:1.25rem;font-weight:700;margin-bottom:4px">${right}/${total} câu đúng (${pct}%)</div>
      <div class="small muted" style="margin-bottom:10px">${qz.rewardMsg || (passed ? 'Cần ≥ 60% để ghi nhận hoàn thành và nhận thưởng (tối đa 1 lượt/ngày/bài).' : 'Đạt từ 60% trở lên mới được cộng EXP Từ vựng và vàng.')}</div>
      <div class="row" style="gap:8px"><button class="btn primary grow" id="bcQuizRetry">Làm bộ câu mới</button><button class="btn grow" id="bcQuizToRead">Qua Luyện Reading →</button></div>
    </div>`;
    body.querySelector('#bcQuizRetry').onclick = () => { active.quiz = null; viewBoostCam12(rootEl, ctx); };
    body.querySelector('#bcQuizToRead').onclick = () => { active.tab = 'reading'; viewBoostCam12(rootEl, ctx); };
    return;
  }

  const it = qz.items[qz.i];
  const pick = qz.picks[qz.i];
  const answered = pick !== undefined;
  body.innerHTML = `<div class="card">
    <div class="row" style="justify-content:space-between;margin-bottom:8px">
      <span class="tag blue">${it.kind === 'ctx' ? 'Điền ngữ cảnh' : it.kind === 'syn' ? 'Đồng nghĩa Boost' : 'Dịch Việt'}</span>
      <span class="small muted">Câu ${qz.i + 1}/${total}</span>
    </div>
    <div class="progress" style="margin-bottom:12px"><i style="width:${Math.round(((qz.i + (answered ? 1 : 0)) / total) * 100)}%"></i></div>
    <div style="font-weight:600;margin-bottom:4px">${esc(it.prompt)}</div>
    ${it.sub ? `<div class="${it.kind === 'ctx' ? 'bc-ctx' : 'muted small'}" style="margin-bottom:10px">${esc(it.sub)}</div>` : ''}
    <div class="opts">${it.opts.map((o, k) => {
      const cls = !answered ? '' : k === it.answer ? 'right' : k === pick ? 'wrong' : '';
      return `<button class="btn opt ${cls}" data-bqo="${k}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`;
    }).join('')}</div>
    ${answered ? `<div class="explain" style="margin-top:10px"><b>${esc(it.word)}</b>: ${esc(it.vi)}${it.boost ? `<div class="muted small">Boost: ${esc(it.boost)}</div>` : ''}</div>
      <div class="row" style="margin-top:10px;gap:8px"><button class="btn" id="bcQSay">🔊 Nghe từ</button><button class="btn primary grow" id="bcQNext">${qz.i === total - 1 ? 'Xem kết quả' : 'Câu tiếp →'}</button></div>` : ''}
  </div>`;

  body.querySelectorAll('[data-bqo]').forEach((b) => b.onclick = async () => {
    if (qz.picks[qz.i] !== undefined || qz.busy) return;
    qz.busy = true;
    body.querySelectorAll('[data-bqo]').forEach((x) => { x.disabled = true; });
    const k = +b.dataset.bqo;
    qz.picks[qz.i] = k;
    haptic(k === it.answer ? 10 : 18);
    if (qz.i === total - 1) {
      const right = qz.items.filter((x, j) => qz.picks[j] === x.answer).length;
      const pct = Math.round((right / total) * 100);
      if (pct >= 60) {
        const today = dstr();
        let firstToday = false;
        await updateMeta(META_KEY, (m) => {
          const prev = m?.[p.id] || {};
          if (prev.vocab?.date !== today) firstToday = true;
          return { ...(m || {}), [p.id]: { ...prev, vocab: { best: Math.max(prev.vocab?.best || 0, pct), passed: true, date: today } } };
        }, {});
        if (firstToday && ctx.onComplete) {
          qz.rewardMsg = await ctx.onComplete({ skill: 'voc', title: `Boost CAM 12 · Từ vựng: ${p.title}`, exp: 12, gold: 15 });
        } else {
          qz.rewardMsg = 'Đã ghi nhận kỷ lục (lượt hôm nay đã nhận thưởng rồi).';
        }
      }
    }
    qz.busy = false;
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelector('#bcQSay')?.addEventListener('click', () => speak(it.word));
  body.querySelector('#bcQNext')?.addEventListener('click', () => { qz.i++; viewBoostCam12(rootEl, ctx); });
}

function renderReadingTab(body, rootEl, p, pProg, ctx) {
  const qs = p.questions || [];
  let right = 0;
  if (active.readDone) {
    qs.forEach((q, i) => { if (gradeReadingAnswer(q, active.readPicks[i])) right++; });
  }
  body.innerHTML = `
  <div class="card">
    <div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">
      <b>🎯 Luyện Reading (${qs.length} câu)</b>
      <label class="row small" style="gap:4px;cursor:pointer"><input type="checkbox" id="bcExamLock" ${active.examLock ? 'checked' : ''} style="width:auto;margin:0"> 🔒 Chế độ thi (tắt dịch từ)</label>
    </div>
    <details class="toggle" style="margin-top:8px" ${active.readDone ? '' : 'open'}>
      <summary>📖 Mở / thu gọn bài đọc đồng hành</summary>
      <div class="bc-text" id="bcReadText" style="margin-top:8px">${p.paragraphs.map((para) => `<p>${active.examLock ? esc(para) : highlightBoostText(para, p.vocab)}</p>`).join('')}</div>
    </details>
  </div>
  <div class="card">
    ${qs.map((q, i) => {
      const pick = active.readPicks[i];
      const ok = active.readDone && gradeReadingAnswer(q, pick);
      return `<div class="q">
        <div class="qtype">${q.type === 'tfng' ? 'True / False / Not Given' : q.type === 'mcq' ? 'Multiple Choice' : 'Sentence Completion'}</div>
        <div><b>${i + 1}.</b> ${esc(q.q)}</div>
        ${q.type === 'tfng' ? `<div class="opts inline">${['TRUE', 'FALSE', 'NOT GIVEN'].map((o) => {
          const cls = !active.readDone ? (pick === o ? 'sel' : '') : o === q.answer ? 'right' : pick === o ? 'wrong' : '';
          return `<button class="btn opt ${cls}" data-brq="${i}" data-brv="${o}" ${active.readDone ? 'disabled' : ''}>${o}</button>`;
        }).join('')}</div>` : q.type === 'mcq' ? `<div class="opts">${q.options.map((o, k) => {
          const cls = !active.readDone ? (Number(pick) === k ? 'sel' : '') : k === q.answer ? 'right' : Number(pick) === k ? 'wrong' : '';
          return `<button class="btn opt ${cls}" data-brq="${i}" data-brv="${k}" ${active.readDone ? 'disabled' : ''}>${esc(o)}</button>`;
        }).join('')}</div>` : `<input type="text" data-brin="${i}" value="${esc(pick || '')}" ${active.readDone ? 'disabled' : ''} placeholder="Nhập đáp án…" autocomplete="off" autocapitalize="off" spellcheck="false">${active.readDone && !ok ? `<div class="small" style="color:var(--red);margin-top:4px">Đáp án: ${esc(q.answer)}</div>` : ''}`}
        ${active.readDone ? `<div class="explain">${esc(q.explain)}</div>` : ''}
      </div>`;
    }).join('')}
    ${active.readDone
      ? `<div class="callout ${right > 0 ? 'green' : ''}" style="margin-top:10px"><div class="ci">${right > 0 ? '✅' : 'ℹ️'}</div><div class="grow small"><b>${right}/${qs.length} câu đúng.</b> ${active.readReward || ''}</div></div>
         <div class="row" style="margin-top:8px"><button class="btn grow" id="bcReadRetry">Làm lại</button><button class="btn primary grow" id="bcToPat">Qua Mẫu câu →</button></div>`
      : `<button class="btn primary block" id="bcReadSubmit" style="margin-top:10px">Nộp bài Reading</button>`}
  </div>`;

  if (!active.examLock) bindPassageLookup(body.querySelector('#bcReadText'), p, () => !active.examLock);
  body.querySelector('#bcExamLock').onchange = (e) => { active.examLock = e.target.checked; closeBoostPop(); closeLookup(); viewBoostCam12(rootEl, ctx); };
  body.querySelectorAll('[data-brq]').forEach((b) => b.onclick = () => {
    const i = +b.dataset.brq;
    active.readPicks[i] = b.dataset.brv;
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelectorAll('[data-brin]').forEach((inp) => inp.oninput = () => { active.readPicks[+inp.dataset.brin] = inp.value; });
  body.querySelector('#bcReadSubmit')?.addEventListener('click', async (ev) => {
    if (active.readDone) return;
    active.readDone = true;
    ev.currentTarget.disabled = true;
    const score = qs.filter((q, i) => gradeReadingAnswer(q, active.readPicks[i])).length;
    const today = dstr();
    let firstToday = false;
    if (score > 0) {
      await updateMeta(META_KEY, (m) => {
        const prev = m?.[p.id] || {};
        if (prev.reading?.date !== today) firstToday = true;
        return { ...(m || {}), [p.id]: { ...prev, reading: { best: Math.max(prev.reading?.best || 0, score), total: qs.length, date: today } } };
      }, {});
      if (firstToday && ctx.onComplete) {
        active.readReward = await ctx.onComplete({ skill: 'rea', title: `Boost CAM 12 · Reading: ${p.title}`, exp: score * 4, gold: score * 3 });
      } else {
        active.readReward = 'Lượt hôm nay đã nhận thưởng.';
      }
    } else {
      active.readReward = '0 câu đúng nên chưa cộng điểm (không mất lượt thưởng hôm nay).';
    }
    haptic(12);
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelector('#bcReadRetry')?.addEventListener('click', () => { active.readPicks = {}; active.readDone = false; active.readReward = ''; viewBoostCam12(rootEl, ctx); });
  body.querySelector('#bcToPat')?.addEventListener('click', () => { active.tab = 'patterns'; viewBoostCam12(rootEl, ctx); });
}

function renderPatternsTab(body, rootEl, p, pProg, ctx) {
  const pats = p.patterns || [];
  let right = 0;
  if (active.patDone) {
    pats.forEach((pt, i) => { if (norm(active.patAns[i]) === norm(pt.answer)) right++; });
  }
  body.innerHTML = `
  <div class="card">
    <h3 style="margin:0 0 6px">🧩 Mẫu câu học thuật nổi bật (${pats.length})</h3>
    <div class="muted small" style="margin-bottom:10px">Học cấu trúc câu rồi hoàn thành bài tập điền từ bên dưới để nhận EXP Viết (cần đúng ≥ 3/4, tối đa 1 lượt/ngày/bài).</div>
    ${pats.map((pt, i) => {
      const ok = active.patDone && norm(active.patAns[i]) === norm(pt.answer);
      return `<div class="wb-pat" style="margin-bottom:10px">
        <div class="wb-pat-f">${esc(pt.formula)}</div>
        <div class="small" style="margin-top:4px">“${esc(pt.example)}”</div>
        <div class="muted small" style="margin-top:2px">${esc(pt.vi)}</div>
        ${pt.note ? `<div class="note small" style="margin-top:5px">💡 ${esc(pt.note)}</div>` : ''}
        <div class="row" style="margin-top:6px;gap:6px"><button class="btn" data-bcpsay="${i}" style="min-height:28px;padding:2px 9px;font-size:.78rem">🔊 Nghe mẫu</button></div>
        <div style="border-top:1px dashed var(--line);margin-top:8px;padding-top:8px">
          <div class="small" style="margin-bottom:4px"><b>Điền từ còn thiếu:</b> ${esc(pt.blank)}</div>
          <input type="text" data-bcpin="${i}" value="${esc(active.patAns[i] || '')}" ${active.patDone ? 'disabled' : ''} placeholder="Gõ 1 từ…" autocomplete="off" autocapitalize="off" spellcheck="false">
          ${active.patDone ? `<div class="small" style="margin-top:4px;color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓ Chính xác!' : `✘ Đáp án: ${esc(pt.answer)}`}</div>` : ''}
        </div>
      </div>`;
    }).join('')}
    ${active.patDone
      ? `<div class="callout ${right >= 3 ? 'green' : ''}" style="margin-top:6px"><div class="ci">${right >= 3 ? '🎉' : 'ℹ️'}</div><div class="grow small"><b>${right}/${pats.length} mẫu đúng.</b> ${active.patReward || ''}</div></div>
         <button class="btn primary block" id="bcPatRetry" style="margin-top:8px">Luyện lại</button>`
      : `<button class="btn primary block" id="bcPatCheck">Kiểm tra &amp; Chấm điểm</button>`}
  </div>`;

  body.querySelectorAll('[data-bcpsay]').forEach((b) => b.onclick = () => { const pt = pats[+b.dataset.bcpsay]; if (pt) speak(pt.example); });
  body.querySelectorAll('[data-bcpin]').forEach((inp) => inp.oninput = () => { active.patAns[+inp.dataset.bcpin] = inp.value; });
  body.querySelector('#bcPatCheck')?.addEventListener('click', async (ev) => {
    if (active.patDone) return;
    active.patDone = true;
    ev.currentTarget.disabled = true;
    const score = pats.filter((pt, i) => norm(active.patAns[i]) === norm(pt.answer)).length;
    if (score >= 3) {
      const today = dstr();
      let firstToday = false;
      await updateMeta(META_KEY, (m) => {
        const prev = m?.[p.id] || {};
        if (prev.patterns?.date !== today) firstToday = true;
        return { ...(m || {}), [p.id]: { ...prev, patterns: { best: Math.max(prev.patterns?.best || 0, score), passed: true, date: today } } };
      }, {});
      if (firstToday && ctx.onComplete) {
        active.patReward = await ctx.onComplete({ skill: 'wri', title: `Boost CAM 12 · Mẫu câu: ${p.title}`, exp: 12, gold: 12 });
      } else {
        active.patReward = 'Lượt hôm nay đã nhận thưởng.';
      }
    } else {
      active.patReward = 'Cần đúng tối thiểu 3/4 mẫu để nhận thưởng.';
    }
    haptic(12);
    viewBoostCam12(rootEl, ctx);
  });
  body.querySelector('#bcPatRetry')?.addEventListener('click', () => { active.patAns = {}; active.patDone = false; active.patReward = ''; viewBoostCam12(rootEl, ctx); });
}
