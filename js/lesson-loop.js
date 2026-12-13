// Vòng học 4 chế độ 10★ (v1.47.0 · Giai đoạn 2):
// - Học thẻ chuyên sâu (1★)
// - Bài tập 3 mức Dễ / Trung bình / Khó (3★)
// - Nghe viết Dictation giới hạn lượt nghe 3 → 2 → 1 (3★)
// - Phát âm 3 mức 70% / 80% / 85% kèm checklist "Trước khi đọc" (3★)
// - Thi vượt cấp chủ đề (≥85%) & Trình duyệt toàn bộ thẻ + Xuất CSV / TSV
import { esc, norm, shuffle, toast, dstr } from './utils.js';
import { emitStudy } from './study-src.js';
import { getMeta, updateMeta } from './db.js';
import { speak, stopSpeech, prefetchSpeech, SR, recognize, recorder } from './speech.js';
import {
  cardMetaBadgesHTML, cardToolsHTML, deepCardSectionsHTML, bindDeepCard,
  stopInlineMic, highlightOrMask, examplesOf, matchSpeech, posLabelOf,
} from './vocab-card.js';

export const MAX_LESSON_STARS = 10;

export function lessonStarTotal(rec) {
  if (!rec) return 0;
  return (rec.flash ? 1 : 0) + Math.min(3, rec.quiz || 0) + Math.min(3, rec.dict || 0) + Math.min(3, rec.pron || 0);
}

export async function getLessonStars(lessonKey) {
  const all = await getMeta('lessonStars', {});
  return all?.[lessonKey] || { flash: 0, quiz: 0, dict: 0, pron: 0 };
}

export async function allLessonStars() {
  return (await getMeta('lessonStars', {})) || {};
}

async function saveStars(lessonKey, patch) {
  let updated = null;
  await updateMeta('lessonStars', (all) => {
    const map = { ...(all || {}) };
    const cur = { flash: 0, quiz: 0, dict: 0, pron: 0, ...(map[lessonKey] || {}) };
    updated = {
      ...cur,
      ...patch,
      flash: Math.max(cur.flash || 0, patch.flash || 0),
      quiz: Math.max(cur.quiz || 0, patch.quiz || 0),
      dict: Math.max(cur.dict || 0, patch.dict || 0),
      pron: Math.max(cur.pron || 0, patch.pron || 0),
      updatedAt: Date.now(),
    };
    map[lessonKey] = updated;
    return map;
  }, {});
  return updated;
}

// Chuyển đổi mục raw từ curriculum lesson sang chuẩn thẻ thống nhất để chạy vòng học ngay cả khi chưa thêm vào SRS
export function normalizeLessonCards(L, existingCards = []) {
  const byFront = new Map(existingCards.map((c) => [`${c.type}:${norm(c.front)}`, c]));
  const out = [];
  const push = (type, front, x) => {
    const hit = byFront.get(`${type}:${norm(front)}`);
    if (hit) { out.push(hit); return; }
    const examples = Array.isArray(x.examples) && x.examples.length
      ? x.examples
      : (x.example ? [{ en: x.example, vi: x.example_vi || x.exampleVi || '' }] : []);
    out.push({
      id: `tmp:${type}:${norm(front)}`,
      type,
      lesson: L.lesson,
      front,
      back: x.meaning || x.back || '',
      ipa: x.ipa || '',
      pos: x.pos || (type === 'colloc' ? 'colloc' : ''),
      posVi: x.posVi || x.pos_vi || '',
      level: x.level || L.level || '',
      register: x.register || '',
      usage: x.usage || '',
      ieltsUse: x.ieltsUse || x.ielts_use || '',
      pitfall: x.pitfall || '',
      examples,
      example: examples[0]?.en || x.example || '',
      exampleVi: examples[0]?.vi || x.example_vi || x.exampleVi || '',
      collocs: x.collocs || [],
      synonyms: x.synonyms || [],
      antonyms: x.antonyms || [],
      family: x.family || [],
      note: x.note || '',
      img: x.img || '',
    });
  };
  for (const v of L.vocab || []) push('vocab', v.word, v);
  for (const v of L.collocations || []) push('colloc', v.phrase, v);
  return out;
}

const starsBar = (n, max) => '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));

// Khối Hub 4 chế độ (10★) nhúng ngay đầu màn chủ đề
export function masteryHubHTML(lessonKey, rec, cardCount) {
  const st = rec || { flash: 0, quiz: 0, dict: 0, pron: 0 };
  const total = lessonStarTotal(st);
  const pct = Math.round((total / MAX_LESSON_STARS) * 100);
  const modes = [
    { id: 'flash', em: '🃏', name: 'Học thẻ 4 tầng', sub: 'Lật thẻ, giải thích & nghe mẫu', s: st.flash ? 1 : 0, max: 1 },
    { id: 'quiz', em: '✏️', name: 'Bài tập 3 mức', sub: 'Dễ · Ngữ cảnh · Gõ từ', s: st.quiz || 0, max: 3 },
    { id: 'dict', em: '🎧', name: 'Nghe viết Dictation', sub: 'Giới hạn 3 → 2 → 1 lượt nghe', s: st.dict || 0, max: 3 },
    { id: 'pron', em: '🎙️', name: 'Phát âm 3 mức', sub: 'Ngưỡng 70% → 80% → 85%', s: st.pron || 0, max: 3 },
  ];
  return `<div class="ml-hub" data-ml-lesson="${esc(lessonKey)}">
    <div class="ml-top">
      <div class="grow">
        <div class="ml-title">🏆 Làm chủ bài học · <b>${total}/${MAX_LESSON_STARS} ★</b>${st.skipped ? ' <span class="tag green">Đã vượt cấp</span>' : ''}</div>
        <div class="muted small">Hoàn thành đủ 4 chế độ để nhớ sâu từ vựng & nâng đều Từ vựng · Nghe · Phát âm</div>
      </div>
    </div>
    <div class="ml-pbar"><i style="width:${pct}%"></i></div>
    <div class="ml-grid">
      ${modes.map((m) => `<button type="button" class="ml-mode ${m.s >= m.max ? 'done' : ''}" data-ml-mode="${m.id}">
        <span class="ml-em">${m.em}</span>
        <div class="grow">
          <div class="ml-mname">${m.name}</div>
          <div class="muted small">${m.sub}</div>
          <div class="ml-stars ${m.s ? 'lit' : ''}">${starsBar(m.s, m.max)} <span class="muted">${m.s}/${m.max}★</span></div>
        </div>
      </button>`).join('')}
    </div>
    <div class="ml-actions">
      <button type="button" class="btn small grow" data-ml-mode="skip">⚡ Thi vượt cấp (≥85%)</button>
      <button type="button" class="btn small grow" data-ml-mode="deck">📋 Toàn bộ ${cardCount} thẻ & Xuất CSV</button>
    </div>
  </div>`;
}

// ---------- Xuất CSV / TSV (Excel / Anki / Quizlet) ----------
function csvCell(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",\t\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function tsvCell(v) {
  return String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim();
}
function downloadText(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 200);
}
export function exportCardsFile(cards, title = 'ielts-vocab', fmt = 'csv') {
  const slug = String(title).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'ielts-vocab';
  const headers = ['Word', 'IPA', 'POS', 'Level', 'Meaning', 'Usage', 'IELTS_Use', 'Example_1', 'Example_1_VI', 'Collocations', 'Synonyms'];
  const toRow = (c) => {
    const exs = examplesOf(c);
    return [
      c.front, c.ipa || '', posLabelOf(c), c.level || '', c.back || '',
      c.usage || c.note || '', c.ieltsUse || '',
      exs[0]?.en || '', exs[0]?.vi || '',
      (c.collocs || []).map((x) => x.phrase).join('; '),
      (c.synonyms || []).join(', '),
    ];
  };
  if (fmt === 'tsv') {
    const lines = [headers.join('\t'), ...cards.map((c) => toRow(c).map(tsvCell).join('\t'))];
    downloadText(`${slug}.tsv`, lines.join('\n'), 'text/tab-separated-values;charset=utf-8');
    toast(`Đã xuất ${cards.length} thẻ sang file .tsv (nhập trực tiếp vào Anki/Quizlet)`);
  } else {
    const lines = [headers.map(csvCell).join(','), ...cards.map((c) => toRow(c).map(csvCell).join(','))];
    downloadText(`${slug}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast(`Đã xuất ${cards.length} thẻ sang file .csv (mở chuẩn tiếng Việt trên Excel)`);
  }
}

// ---------- Trình duyệt toàn bộ thẻ (Full-Deck Browser) ----------
export function mountDeckBrowser(el, { title, cards, pool = cards, accent = 'en-GB', onBack, onPronPass }) {
  const st = { q: '', f: 'all' };
  const draw = () => {
    const list = cards.filter((c) => {
      if (st.f === 'vocab' && c.type !== 'vocab') return false;
      if (st.f === 'colloc' && c.type !== 'colloc') return false;
      if (st.f === 'hard' && !c.hard) return false;
      if (st.q && !norm(`${c.front} ${c.back} ${c.usage || ''}`).includes(norm(st.q))) return false;
      return true;
    }).sort((a, b) => a.front.localeCompare(b.front));

    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="dkBack">← Quay lại</button>
      <div class="grow"><b>📋 ${esc(title)}</b><div class="muted small">${list.length}/${cards.length} thẻ</div></div>
    </div>
    <div class="row" style="gap:6px;margin-bottom:10px">
      <button type="button" class="btn primary small grow" id="dkCsv">📥 Xuất CSV (Excel)</button>
      <button type="button" class="btn small grow" id="dkTsv">📥 Xuất TSV (Anki)</button>
    </div>
    <div class="chips" style="margin-bottom:8px">
      ${[['all', `Tất cả (${cards.length})`], ['vocab', 'Từ vựng'], ['colloc', 'Collocation'], ['hard', '⭐ Từ khó']].map(([k, lb]) => `<button type="button" class="chip ${st.f === k ? 'on' : ''}" data-dkf="${k}">${lb}</button>`).join('')}
    </div>
    <input type="search" id="dkQ" placeholder="Lọc nhanh từ, nghĩa hoặc cách dùng…" value="${esc(st.q)}" style="margin-bottom:10px">
    <div class="list">${list.length ? list.map((c, idx) => `<details class="item vc-libitem" data-dk-i="${idx}">
      <summary class="row" style="flex-wrap:nowrap">
        <button type="button" class="vc-mini" data-dk-say="${esc(c.front)}" title="Nghe phát âm" style="flex:none">🔊</button>
        <span class="grow"><b>${esc(c.front)}</b> ${c.ipa ? `<span class="muted small">${esc(c.ipa)}</span>` : ''}<div class="muted small">${esc(c.back)}</div></span>
        ${c.level ? `<span class="vc-badge lv">${esc(c.level)}</span>` : ''}
      </summary>
      <div class="vc-libbody">
        <div class="row small" style="gap:6px;margin-top:8px">${cardMetaBadgesHTML(c)}</div>
        ${cardToolsHTML(c, { accent, masked: false, showMic: true })}
        ${deepCardSectionsHTML(c, { pool, masked: false, compact: true })}
      </div>
    </details>`).join('') : '<p class="muted">Không có thẻ nào khớp bộ lọc.</p>'}</div>`;

    el.querySelector('#dkBack').onclick = () => { stopSpeech(); stopInlineMic(); onBack?.(); };
    el.querySelector('#dkCsv').onclick = () => exportCardsFile(list.length ? list : cards, title, 'csv');
    el.querySelector('#dkTsv').onclick = () => exportCardsFile(list.length ? list : cards, title, 'tsv');
    el.querySelectorAll('[data-dkf]').forEach((b) => b.onclick = () => { st.f = b.dataset.dkf; draw(); });
    el.querySelector('#dkQ').oninput = (e) => {
      st.q = e.target.value;
      clearTimeout(mountDeckBrowser._t);
      mountDeckBrowser._t = setTimeout(() => { draw(); const i = el.querySelector('#dkQ'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }, 180);
    };
    el.querySelectorAll('[data-dk-say]').forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); speak(b.dataset.dkSay); });
    el.querySelectorAll('.vc-libitem').forEach((det) => {
      const c = list[+det.dataset.dkI];
      if (c) bindDeepCard(det, c, { onPronPass });
    });
  };
  draw();
}

// ---------- Màn kết quả dùng chung cho 4 chế độ & Thi vượt cấp ----------
function renderSummary(el, { icon, title, subtitle, detail, starEarned, maxStar, onRetry, onNextTier, nextTierLabel, onBack }) {
  el.innerHTML = `<div class="card center" style="padding:26px 18px">
    <div style="font-size:2.8rem">${icon}</div>
    <h2 style="margin:8px 0 4px">${esc(title)}</h2>
    <div class="muted">${esc(subtitle)}</div>
    ${maxStar ? `<div class="ml-bigstars">${starsBar(starEarned, maxStar)}</div>` : ''}
    ${detail ? `<div class="callout blue" style="text-align:left;margin-top:14px"><div class="ci">💡</div><div class="grow small">${detail}</div></div>` : ''}
    <div class="row" style="gap:8px;margin-top:16px">
      ${onRetry ? '<button type="button" class="btn grow" id="mlRetry">Làm lại</button>' : ''}
      ${onNextTier ? `<button type="button" class="btn primary grow" id="mlNext">${esc(nextTierLabel || 'Lên mức tiếp theo ›')}</button>` : ''}
    </div>
    <button type="button" class="btn ${onNextTier ? '' : 'primary'} block" id="mlDone" style="margin-top:8px">← Quay lại bài học</button>
  </div>`;
  el.querySelector('#mlRetry') && (el.querySelector('#mlRetry').onclick = onRetry);
  el.querySelector('#mlNext') && (el.querySelector('#mlNext').onclick = onNextTier);
  el.querySelector('#mlDone').onclick = onBack;
}

// ---------- Helper chống farm EXP: mỗi chế độ/bài chỉ thưởng EXP 1 lần/ngày ----------
async function rewardOncePerDay(lessonKey, modeKey, awardFn) {
  const today = dstr();
  const cur = await getLessonStars(lessonKey);
  const days = { ...(cur.rewardDays || {}) };
  if (days[modeKey] === today) return false;
  days[modeKey] = today;
  await saveStars(lessonKey, { rewardDays: days });
  await awardFn();
  return true;
}

// ---------- MODE 1: Học thẻ chuyên sâu 4 tầng (1★) ----------
function runFlashMode(el, ctx) {
  const st = { queue: [...ctx.cards], total: ctx.cards.length, done: 0, shown: false, again: 0 };
  const draw = () => {
    stopInlineMic();
    const c = st.queue[0];
    if (!c) {
      return (async () => {
        await saveStars(ctx.lessonKey, { flash: 1 });
        emitStudy('reviews', st.total, 'lesson');
        const paid = await rewardOncePerDay(ctx.lessonKey, 'flash', () => ctx.award('voc', 10, `Học thẻ · ${ctx.title}`));
        renderSummary(el, {
          icon: '🌟',
          title: 'Hoàn thành Học thẻ 4 tầng!',
          subtitle: `Đã đi hết ${st.total} thẻ${st.again ? ` (${st.again} lượt xem lại)` : ''} · Đạt 1/1 ★`,
          detail: paid
            ? 'Đã cộng <b>+10 EXP Từ vựng</b>. Bước tiếp theo nên làm <b>Bài tập 3 mức</b> hoặc <b>Nghe viết Dictation</b> để khóa trí nhớ dài hạn!'
            : 'Bạn đã nhận EXP Học thẻ bài này hôm nay. Luyện thêm để nhớ sâu hơn!',
          starEarned: 1, maxStar: 1,
          onRetry: () => runFlashMode(el, ctx),
          onNextTier: () => runQuizMode(el, ctx, 1),
          nextTierLabel: 'Sang Bài tập (Dễ) ›',
          onBack: ctx.onBack,
        });
      })();
    }
    prefetchSpeech([c.front, st.queue[1]?.front].filter(Boolean));
    const pct = Math.round((st.done / Math.max(1, st.total)) * 100);
    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="mlBack">← Thoát</button>
      <div class="grow"><b>🃏 Học thẻ · ${esc(ctx.title)}</b><div class="muted small">Đã hiểu ${st.done}/${st.total} · còn ${st.queue.length} thẻ</div></div>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="card flash vc-card" id="mlCard">
      <div class="vc-head"><span class="muted small">Nghĩa & cách dùng là gì?</span><div class="vc-badges">${cardMetaBadgesHTML(c)}</div></div>
      <div class="front">${esc(c.front)}</div>
      ${c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
      ${cardToolsHTML(c, { accent: ctx.accent, masked: false, showMic: true })}
      ${st.shown ? `<div class="vc-ans"><div class="back">${esc(c.back)}</div></div>${deepCardSectionsHTML(c, { pool: ctx.pool, masked: false })}`
        : '<div class="muted small center" style="margin-top:16px">Tự nhẩm nghĩa & nghe phát âm, rồi chạm để xem trọn bộ 4 tầng kiến thức</div>'}
    </div>
    ${st.shown
      ? `<div class="row" style="gap:8px">
           <button type="button" class="btn grow" id="mlAgain">🔄 Cần xem lại</button>
           <button type="button" class="btn primary grow" id="mlGot">✓ Đã hiểu rõ</button>
         </div>`
      : '<button type="button" class="btn primary block" id="mlFlip">Xem giải thích 4 tầng</button>'}`;

    bindDeepCard(el, c, { onPronPass: ctx.onPronPass });
    el.querySelector('#mlBack').onclick = () => { stopSpeech(); stopInlineMic(); ctx.onBack(); };
    if (!st.shown) {
      const flip = () => { st.shown = true; speak(c.front); draw(); };
      el.querySelector('#mlFlip').onclick = flip;
      el.querySelector('#mlCard').onclick = (e) => { if (!e.target.closest('button, a, input')) flip(); };
    } else {
      el.querySelector('#mlAgain').onclick = () => {
        st.again++;
        const cur = st.queue.shift();
        st.queue.splice(Math.min(st.queue.length, 3), 0, cur);
        st.shown = false; draw();
      };
      el.querySelector('#mlGot').onclick = () => {
        st.queue.shift(); st.done++; st.shown = false; draw();
      };
    }
  };
  draw();
}

// ---------- MODE 2: Bài tập 3 mức (Dễ 1★ · Trung bình 2★ · Khó 3★) ----------
const QUIZ_TIERS = [
  { lv: 1, name: 'Dễ (1★)', desc: 'Trắc nghiệm 4 đáp án Anh ↔ Việt, đạt ≥80% để mở 1★.' },
  { lv: 2, name: 'Trung bình (2★)', desc: 'Điền từ vào câu ngữ cảnh ••• kèm ngân hàng 4 từ, đạt ≥80%.' },
  { lv: 3, name: 'Khó (3★)', desc: 'Gõ chính xác từ tiếng Anh từ nghĩa Việt + câu che ••• (không gợi ý chữ đầu).' },
];

function runQuizMode(el, ctx, initialTier = null) {
  if (!initialTier) {
    return (async () => {
      const rec = await getLessonStars(ctx.lessonKey);
      el.innerHTML = `<div class="ml-head">
        <button type="button" class="btn small" id="mlBack">← Quay lại</button>
        <div class="grow"><b>✏️ Bài tập 3 mức · ${esc(ctx.title)}</b><div class="muted small">Đang có ${rec.quiz || 0}/3 ★</div></div>
      </div>
      <div class="ml-tiers">${QUIZ_TIERS.map((t) => `<button type="button" class="ml-tier ${(rec.quiz || 0) >= t.lv ? 'done' : ''}" data-lv="${t.lv}">
        <div class="row"><b>Mức ${t.lv} · ${t.name}</b><span class="grow"></span><span class="ml-stars ${(rec.quiz || 0) >= t.lv ? 'lit' : ''}">${(rec.quiz || 0) >= t.lv ? '★ Đã đạt' : '☆ Chưa đạt'}</span></div>
        <div class="muted small" style="margin-top:4px">${t.desc}</div>
      </button>`).join('')}</div>`;
      el.querySelector('#mlBack').onclick = ctx.onBack;
      el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => runQuizMode(el, ctx, +b.dataset.lv));
    })();
  }

  const tier = QUIZ_TIERS.find((t) => t.lv === initialTier) || QUIZ_TIERS[0];
  const basePool = ctx.pool.length >= 4 ? ctx.pool : ctx.cards;
  const items = shuffle(ctx.cards).slice(0, Math.min(10, ctx.cards.length)).map((c, idx) => {
    const others = shuffle(basePool.filter((x) => norm(x.front) !== norm(c.front) && norm(x.back) !== norm(c.back))).slice(0, 3);
    const ex = examplesOf(c)[0];
    const hasMask = ex && highlightOrMask(ex.en, c.front, true).includes('vc-mask');
    return {
      c,
      dirEn: idx % 2 === 0,
      opts: shuffle([c, ...others]),
      ex,
      hasMask,
    };
  });
  const st = { i: 0, score: 0, answered: null, val: '' };

  const draw = () => {
    const q = items[st.i];
    if (!q) {
      const pct = Math.round((st.score / Math.max(1, items.length)) * 100);
      const pass = pct >= 80;
      return (async () => {
        emitStudy('reviews', items.length, 'lesson');
        if (pass) emitStudy('linked', 1, 'lesson');
        let starsNow = (await getLessonStars(ctx.lessonKey)).quiz || 0;
        let paid = false;
        if (pass) {
          const updated = await saveStars(ctx.lessonKey, { quiz: tier.lv });
          starsNow = updated.quiz;
          paid = await rewardOncePerDay(ctx.lessonKey, `quiz_${tier.lv}`, () => ctx.award('voc', 8 + tier.lv * 4, `Bài tập ${tier.name} · ${ctx.title}`));
        }
        renderSummary(el, {
          icon: pass ? '🏆' : '💪',
          title: pass ? `Đạt ${tier.name}! (${st.score}/${items.length})` : `Đúng ${st.score}/${items.length} (${pct}%)`,
          subtitle: pass ? `Hoàn thành xuất sắc mức ${tier.name}` : 'Cần đạt tối thiểu 80% để nhận sao mức này',
          detail: pass
            ? (paid ? `Đã cộng <b>+${8 + tier.lv * 4} EXP Từ vựng</b>.` : 'Đã ghi nhận kỷ lục luyện tập hôm nay.')
            : 'Các từ làm sai đã được đánh dấu để xuất hiện sớm hơn trong Ôn tập.',
          starEarned: starsNow, maxStar: 3,
          onRetry: () => runQuizMode(el, ctx, tier.lv),
          onNextTier: pass && tier.lv < 3 ? () => runQuizMode(el, ctx, tier.lv + 1) : null,
          nextTierLabel: `Lên mức ${tier.lv + 1} (${QUIZ_TIERS[tier.lv]?.name}) ›`,
          onBack: ctx.onBack,
        });
      })();
    }

    const pct = Math.round((st.i / Math.max(1, items.length)) * 100);
    let bodyHTML = '';
    if (tier.lv === 1) {
      bodyHTML = `<div class="card flash" style="cursor:default;min-height:140px">
        <div class="muted small">${q.dirEn ? 'Chọn nghĩa đúng của từ' : 'Từ tiếng Anh nào có nghĩa là'}</div>
        <div class="front" style="font-size:1.35rem">${esc(q.dirEn ? q.c.front : q.c.back)}</div>
        ${q.dirEn && q.c.ipa ? `<div class="vc-ipa">${esc(q.c.ipa)}</div>` : ''}
        ${q.dirEn ? `<div style="margin-top:8px"><button type="button" class="vc-tbtn" id="qSay">🔊 Nghe</button></div>` : ''}
      </div>
      <div class="opts">${q.opts.map((o, k) => {
        const cls = st.answered == null ? '' : norm(o.front) === norm(q.c.front) ? 'right' : k === st.answered ? 'wrong' : '';
        return `<button type="button" class="btn opt ${cls}" data-k="${k}" ${st.answered != null ? 'disabled' : ''}>${esc(q.dirEn ? o.back : o.front)}</button>`;
      }).join('')}</div>`;
    } else if (tier.lv === 2) {
      bodyHTML = `<div class="card flash" style="cursor:default;min-height:150px">
        <div class="muted small">${q.hasMask ? 'Chọn từ phù hợp điền vào chỗ trống •••' : 'Chọn từ tiếng Anh phù hợp nghĩa'}</div>
        ${q.hasMask
          ? `<div class="vc-exen" style="font-size:1.05rem;margin-top:8px;text-align:left">${highlightOrMask(q.ex.en, q.c.front, st.answered == null)}</div>
             <div class="muted small" style="margin-top:6px;text-align:left">${esc(q.ex.vi || q.c.back)}</div>`
          : `<div class="front" style="font-size:1.25rem">${esc(q.c.back)}</div>`}
      </div>
      <div class="opts">${q.opts.map((o, k) => {
        const cls = st.answered == null ? '' : norm(o.front) === norm(q.c.front) ? 'right' : k === st.answered ? 'wrong' : '';
        return `<button type="button" class="btn opt ${cls}" data-k="${k}" ${st.answered != null ? 'disabled' : ''}>${esc(o.front)}</button>`;
      }).join('')}</div>`;
    } else {
      bodyHTML = `<div class="card flash" style="cursor:default;min-height:160px">
        <div class="vc-head"><span class="muted small">Gõ chính xác từ tiếng Anh</span><div class="vc-badges">${cardMetaBadgesHTML(q.c)}</div></div>
        <div class="front" style="font-size:1.25rem">${esc(q.c.back)}</div>
        ${q.hasMask ? `<div class="vc-exen" style="margin-top:10px;text-align:left">${highlightOrMask(q.ex.en, q.c.front, st.answered == null)}</div>` : ''}
        <input type="text" id="qInp" value="${esc(st.val)}" placeholder="Gõ đáp án tiếng Anh…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${st.answered != null ? 'disabled' : ''} style="margin-top:12px">
        ${st.answered != null ? `<div style="margin-top:8px;font-weight:700;color:var(${st.answered === 'ok' ? '--green' : '--red'})">${st.answered === 'ok' ? '✓ Chính xác!' : `✗ Đáp án đúng: ${esc(q.c.front)}`}</div>` : ''}
      </div>
      ${st.answered == null ? '<button type="button" class="btn primary block" id="qChk">Kiểm tra</button>' : ''}`;
    }

    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="mlBack">← Thoát</button>
      <div class="grow"><b>✏️ Bài tập · ${tier.name}</b><div class="muted small">Câu ${st.i + 1}/${items.length} · đúng ${st.score}</div></div>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    ${bodyHTML}
    ${st.answered != null ? `${q.c.usage ? `<div class="explain" style="margin-top:10px">💡 ${esc(q.c.usage)}</div>` : ''}<button type="button" class="btn primary block" id="qNext" style="margin-top:10px">Câu tiếp theo ›</button>` : ''}`;

    el.querySelector('#mlBack').onclick = () => { stopSpeech(); ctx.onBack(); };
    el.querySelector('#qSay') && (el.querySelector('#qSay').onclick = () => speak(q.c.front));
    if (st.answered == null) {
      if (tier.lv < 3) {
        el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
          const k = +b.dataset.k;
          st.answered = k;
          if (norm(q.opts[k].front) === norm(q.c.front)) st.score++;
          else ctx.onWeak?.(q.c);
          speak(q.c.front); draw();
        });
      } else {
        const inp = el.querySelector('#qInp');
        const chk = () => {
          st.val = inp.value;
          const ok = norm(st.val) === norm(q.c.front);
          if (ok) st.score++;
          else ctx.onWeak?.(q.c);
          st.answered = ok ? 'ok' : 'bad';
          speak(q.c.front); draw();
        };
        inp.focus();
        inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); chk(); } };
        el.querySelector('#qChk').onclick = chk;
      }
    } else {
      el.querySelector('#qNext').onclick = () => { st.i++; st.answered = null; st.val = ''; draw(); };
    }
  };
  draw();
}

// ---------- MODE 3: Nghe viết Dictation 3 mức (giới hạn lượt nghe 3 → 2 → 1) ----------
const DICT_TIERS = [
  { lv: 1, name: 'Dễ (1★)', plays: 3, slow: true, hint: 'full', desc: 'Tối đa 3 lượt nghe (có chậm 0.75x) + hiện nghĩa Việt & số chữ.' },
  { lv: 2, name: 'Trung bình (2★)', plays: 2, slow: true, hint: 'vi', desc: 'Tối đa 2 lượt nghe + chỉ hiện nghĩa Việt & từ loại.' },
  { lv: 3, name: 'Khó (3★)', plays: 1, slow: false, hint: 'none', desc: 'Chỉ 1 lượt nghe tốc độ chuẩn — không chậm, không gợi ý nghĩa.' },
];

const wordLengthMask = (term) => String(term || '').trim().split(/\s+/).map((w) => '_ '.repeat(w.length).trim()).join('   ');

function runDictMode(el, ctx, initialTier = null) {
  if (!initialTier) {
    return (async () => {
      const rec = await getLessonStars(ctx.lessonKey);
      el.innerHTML = `<div class="ml-head">
        <button type="button" class="btn small" id="mlBack">← Quay lại</button>
        <div class="grow"><b>🎧 Nghe viết Dictation · ${esc(ctx.title)}</b><div class="muted small">Đang có ${rec.dict || 0}/3 ★</div></div>
      </div>
      <div class="callout blue"><div class="ci">🎧</div><div class="grow small">Luyện bắt âm chuẩn Neural HD và chính tả dưới giới hạn lượt nghe tăng dần (<b>3 → 2 → 1</b>) sát thực tế phòng thi IELTS Listening.</div></div>
      <div class="ml-tiers">${DICT_TIERS.map((t) => `<button type="button" class="ml-tier ${(rec.dict || 0) >= t.lv ? 'done' : ''}" data-lv="${t.lv}">
        <div class="row"><b>Mức ${t.lv} · ${t.name}</b><span class="grow"></span><span class="ml-stars ${(rec.dict || 0) >= t.lv ? 'lit' : ''}">${(rec.dict || 0) >= t.lv ? '★ Đã đạt' : '☆ Chưa đạt'}</span></div>
        <div class="muted small" style="margin-top:4px">${t.desc}</div>
      </button>`).join('')}</div>`;
      el.querySelector('#mlBack').onclick = ctx.onBack;
      el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => runDictMode(el, ctx, +b.dataset.lv));
    })();
  }

  const tier = DICT_TIERS.find((t) => t.lv === initialTier) || DICT_TIERS[0];
  const items = shuffle(ctx.cards).slice(0, Math.min(8, ctx.cards.length));
  const st = { i: 0, score: 0, used: 0, res: null, val: '' };

  const draw = () => {
    const c = items[st.i];
    if (!c) {
      const pct = Math.round((st.score / Math.max(1, items.length)) * 100);
      const pass = pct >= 80;
      return (async () => {
        emitStudy('reviews', items.length, 'lesson');
        let starsNow = (await getLessonStars(ctx.lessonKey)).dict || 0;
        let paid = false;
        if (pass) {
          const updated = await saveStars(ctx.lessonKey, { dict: tier.lv });
          starsNow = updated.dict;
          paid = await rewardOncePerDay(ctx.lessonKey, `dict_${tier.lv}`, async () => {
            await ctx.award('lis', 8 + tier.lv * 4, `Nghe viết ${tier.name} · ${ctx.title}`);
            await ctx.award('voc', 4);
          });
        }
        renderSummary(el, {
          icon: pass ? '🎧' : '🔁',
          title: pass ? `Đạt Nghe viết ${tier.name}! (${st.score}/${items.length})` : `Viết đúng ${st.score}/${items.length} (${pct}%)`,
          subtitle: pass ? `Giới hạn ${tier.plays} lượt nghe — phản xạ nghe rất tốt!` : 'Cần đúng tối thiểu 80% để nhận sao mức này',
          detail: pass
            ? (paid ? `Đã cộng <b>+${8 + tier.lv * 4} EXP Nghe</b> và <b>+4 EXP Từ vựng</b>.` : 'Đã lưu kết quả luyện tập hôm nay.')
            : 'Mẹo: bấm nghe ngay từ đầu, chú ý âm cuối và dạng số nhiều/quá khứ.',
          starEarned: starsNow, maxStar: 3,
          onRetry: () => runDictMode(el, ctx, tier.lv),
          onNextTier: pass && tier.lv < 3 ? () => runDictMode(el, ctx, tier.lv + 1) : null,
          nextTierLabel: `Thử thách mức ${tier.lv + 1} (${DICT_TIERS[tier.lv]?.plays} lượt nghe) ›`,
          onBack: ctx.onBack,
        });
      })();
    }

    prefetchSpeech([c.front, items[st.i + 1]?.front].filter(Boolean));
    const left = Math.max(0, tier.plays - st.used);
    const pct = Math.round((st.i / Math.max(1, items.length)) * 100);

    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="mlBack">← Thoát</button>
      <div class="grow"><b>🎧 Nghe viết · ${tier.name}</b><div class="muted small">Câu ${st.i + 1}/${items.length} · đúng ${st.score}</div></div>
      <span class="tag ${left > 0 ? 'blue' : 'yellow'}">Còn ${left}/${tier.plays} lượt</span>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="card flash" style="cursor:default;min-height:190px">
      <div class="vc-tools" style="margin-top:0">
        <button type="button" class="btn primary" id="dPlay" ${left <= 0 && !st.res ? 'disabled' : ''}>▶ Nghe chuẩn (${left})</button>
        ${tier.slow ? `<button type="button" class="btn" id="dSlow" ${left <= 0 && !st.res ? 'disabled' : ''}>🐢 0.75x</button>` : ''}
      </div>
      ${tier.hint === 'full' ? `<div style="margin-top:10px;font-weight:600">${esc(c.back)}</div><div class="muted small" style="letter-spacing:2px;margin-top:4px">${esc(wordLengthMask(c.front))}</div>` : ''}
      ${tier.hint === 'vi' ? `<div style="margin-top:10px">${cardMetaBadgesHTML(c)}</div><div style="margin-top:6px;font-weight:600">${esc(c.back)}</div>` : ''}
      ${tier.hint === 'none' ? '<div class="muted small" style="margin-top:10px">Chế độ phòng thi: nghe 1 lần duy nhất rồi gõ chính xác từ bạn nghe được</div>' : ''}
      <input type="text" id="dInp" value="${esc(st.val)}" placeholder="Gõ chính xác từ nghe được…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${st.res ? 'disabled' : ''} style="margin-top:12px">
      ${st.res ? `<div style="margin-top:10px;font-weight:700;color:var(${st.res === 'ok' ? '--green' : '--red'})">${st.res === 'ok' ? '✓ Chính xác tuyệt đối!' : `✗ Đáp án: ${esc(c.front)}`}</div>
        <div class="muted small">${esc(c.ipa || '')} · ${esc(c.back)}</div>` : ''}
    </div>
    <button type="button" class="btn primary block" id="dGo">${st.res ? 'Câu tiếp theo ›' : 'Kiểm tra'}</button>`;

    el.querySelector('#mlBack').onclick = () => { stopSpeech(); ctx.onBack(); };
    const playOnce = (rate) => {
      if (!st.res && st.used >= tier.plays) return toast('Đã hết lượt nghe cho câu này!');
      if (!st.res) st.used++;
      speak(c.front, rate);
      draw();
    };
    el.querySelector('#dPlay').onclick = () => playOnce();
    el.querySelector('#dSlow') && (el.querySelector('#dSlow').onclick = () => playOnce(0.74));
    const inp = el.querySelector('#dInp');
    const goNext = () => {
      if (st.res) { st.i++; st.used = 0; st.res = null; st.val = ''; draw(); return; }
      st.val = inp.value;
      const ok = norm(st.val) === norm(c.front);
      if (ok) st.score++;
      else ctx.onWeak?.(c);
      st.res = ok ? 'ok' : 'bad';
      draw();
    };
    if (!st.res) {
      inp.focus();
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } };
    }
    el.querySelector('#dGo').onclick = goNext;
  };
  draw();
}

// ---------- MODE 4: Phát âm 3 mức (70% / 80% / 85%) + Checklist "Trước khi đọc" ----------
const PRON_TIERS = [
  { lv: 1, name: 'Dễ (1★)', min: 0.70, sent: false, desc: 'Đọc từ/cụm đơn lẻ — ngưỡng đạt ≥70%.' },
  { lv: 2, name: 'Trung bình (2★)', min: 0.80, sent: false, desc: 'Đọc chuẩn trọng âm & âm cuối — ngưỡng đạt ≥80%.' },
  { lv: 3, name: 'Khó (3★)', min: 0.85, sent: true, desc: 'Shadowing cả câu ví dụ ngữ cảnh — ngưỡng đạt ≥85%.' },
];
const PRON_CHECKS = [
  'Đã nghe giọng mẫu bản xứ ít nhất 1 lần trước khi mở micro',
  'Đã quan sát dấu nhấn trọng âm (ˈ) trong phiên âm IPA',
  'Sẵn sàng đọc to, rõ âm cuối (/t/, /d/, /s/, /z/, /k/)',
];

function runPronMode(el, ctx, initialTier = null) {
  if (!initialTier) {
    const checks = [false, false, false];
    return (async () => {
      const rec = await getLessonStars(ctx.lessonKey);
      const drawMenu = () => {
        const ready = checks.every(Boolean);
        el.innerHTML = `<div class="ml-head">
          <button type="button" class="btn small" id="mlBack">← Quay lại</button>
          <div class="grow"><b>🎙️ Luyện phát âm 3 mức · ${esc(ctx.title)}</b><div class="muted small">Đang có ${rec.pron || 0}/3 ★</div></div>
        </div>
        <div class="card" style="padding:14px">
          <div class="vc-sh" style="margin-bottom:6px">✅ Checklist “Trước khi đọc”</div>
          <div class="muted small" style="margin-bottom:8px">Đánh dấu đủ 3 bước chuẩn bị để luyện phát âm hiệu quả nhất:</div>
          ${PRON_CHECKS.map((t, i) => `<label class="row small" style="color:var(--text);margin:6px 0;align-items:flex-start;cursor:pointer">
            <input type="checkbox" data-pc="${i}" ${checks[i] ? 'checked' : ''} style="width:17px;height:17px;margin-top:2px;accent-color:var(--blue)">
            <span class="grow">${esc(t)}</span></label>`).join('')}
        </div>
        <div class="ml-tiers" style="margin-top:10px">${PRON_TIERS.map((t) => `<button type="button" class="ml-tier ${(rec.pron || 0) >= t.lv ? 'done' : ''}" data-lv="${t.lv}" ${ready ? '' : 'disabled'}>
          <div class="row"><b>Mức ${t.lv} · ${t.name}</b><span class="grow"></span><span class="ml-stars ${(rec.pron || 0) >= t.lv ? 'lit' : ''}">${(rec.pron || 0) >= t.lv ? '★ Đã đạt' : '☆ Chưa đạt'}</span></div>
          <div class="muted small" style="margin-top:4px">${t.desc}</div>
        </button>`).join('')}</div>
        ${!ready ? '<p class="muted small center">Hoàn tất checklist ở trên để mở khóa 3 mức luyện phát âm.</p>' : ''}`;
        el.querySelector('#mlBack').onclick = ctx.onBack;
        el.querySelectorAll('[data-pc]').forEach((cb) => cb.onchange = () => { checks[+cb.dataset.pc] = cb.checked; drawMenu(); });
        el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => runPronMode(el, ctx, +b.dataset.lv));
      };
      drawMenu();
    })();
  }

  const tier = PRON_TIERS.find((t) => t.lv === initialTier) || PRON_TIERS[0];
  const items = shuffle(ctx.cards).slice(0, Math.min(6, ctx.cards.length));
  const st = { i: 0, passed: 0, busy: false, fb: null, recUrl: '', recObj: null };

  const draw = () => {
    const c = items[st.i];
    if (!c) {
      const pct = Math.round((st.passed / Math.max(1, items.length)) * 100);
      const pass = pct >= 70;
      return (async () => {
        let starsNow = (await getLessonStars(ctx.lessonKey)).pron || 0;
        let paid = false;
        if (pass) {
          const updated = await saveStars(ctx.lessonKey, { pron: tier.lv });
          starsNow = updated.pron;
          paid = await rewardOncePerDay(ctx.lessonKey, `pron_${tier.lv}`, () => ctx.award('pro', 10 + tier.lv * 4, `Phát âm ${tier.name} · ${ctx.title}`));
        }
        renderSummary(el, {
          icon: pass ? '🎙️' : '🗣️',
          title: pass ? `Đạt Phát âm ${tier.name}! (${st.passed}/${items.length})` : `Đạt ${st.passed}/${items.length} câu`,
          subtitle: pass ? `Ngưỡng chuẩn ≥${Math.round(tier.min * 100)}% — phát âm rõ ràng!` : 'Cần đạt tối thiểu 70% số câu trong lượt để mở sao',
          detail: pass
            ? (paid ? `Đã cộng <b>+${10 + tier.lv * 4} EXP Phát âm</b>.` : 'Đã ghi nhận phiên luyện phát âm hôm nay.')
            : 'Bấm 🐢 0.75x nghe kỹ trọng âm rồi đọc theo từng cụm nhỏ nhé.',
          starEarned: starsNow, maxStar: 3,
          onRetry: () => runPronMode(el, ctx, tier.lv),
          onNextTier: pass && tier.lv < 3 ? () => runPronMode(el, ctx, tier.lv + 1) : null,
          nextTierLabel: `Lên mức ${tier.lv + 1} (${Math.round(PRON_TIERS[tier.lv]?.min * 100)}%) ›`,
          onBack: ctx.onBack,
        });
      })();
    }

    const ex = examplesOf(c)[0];
    const target = tier.sent && ex?.en ? ex.en : c.front;
    prefetchSpeech([target]);
    const pct = Math.round((st.i / Math.max(1, items.length)) * 100);

    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="mlBack">← Thoát</button>
      <div class="grow"><b>🎙️ Phát âm · ${tier.name}</b><div class="muted small">Câu ${st.i + 1}/${items.length} · đạt ${st.passed} · chuẩn ≥${Math.round(tier.min * 100)}%</div></div>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="card flash" style="cursor:default;min-height:200px">
      <div class="muted small">${tier.sent ? 'Đọc trọn câu Shadowing' : 'Đọc to rõ từ/cụm sau'}</div>
      <div class="front" style="font-size:${tier.sent ? '1.15rem' : '1.6rem'}">${esc(target)}</div>
      ${!tier.sent && c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
      <div class="muted small" style="margin-top:4px">${esc(tier.sent && ex?.vi ? ex.vi : c.back)}</div>
      <div class="vc-tools">
        <button type="button" class="vc-tbtn" id="pSay">🔊 Nghe mẫu</button>
        <button type="button" class="vc-tbtn" id="pSlow">🐢 0.75x</button>
      </div>
      <div style="margin-top:14px">
        ${SR
          ? `<button type="button" class="btn primary block" id="pMic" ${st.busy ? 'disabled' : ''}>${st.busy ? '🎙️ Đang nghe bạn đọc…' : '🎙️ Bấm để đọc & chấm điểm'}</button>`
          : `<button type="button" class="btn primary block" id="pRec">${st.recObj ? '⏹ Dừng ghi âm' : '🎙️ Ghi âm & tự nghe so sánh'}</button>`}
      </div>
      ${st.recUrl ? `<audio controls src="${st.recUrl}" style="width:100%;margin-top:10px"></audio>` : ''}
      ${st.fb ? `<div class="vc-mic-out ${st.fb.ok ? 'ok' : 'warn'}" style="margin-top:10px">${st.fb.msg}</div>` : ''}
    </div>
    <div class="row" style="gap:8px">
      ${!SR && st.recUrl ? '<button type="button" class="btn primary grow" id="pSelfOk">✓ Đọc rõ rồi · Tiếp</button>' : ''}
      ${st.fb?.ok ? '<button type="button" class="btn primary grow" id="pNext">Câu tiếp theo ›</button>'
        : '<button type="button" class="btn grow" id="pSkip">Bỏ qua câu này ›</button>'}
    </div>`;

    el.querySelector('#mlBack').onclick = () => { stopSpeech(); ctx.onBack(); };
    el.querySelector('#pSay').onclick = () => speak(target);
    el.querySelector('#pSlow').onclick = () => speak(target, 0.74);

    if (SR && el.querySelector('#pMic')) {
      el.querySelector('#pMic').onclick = async () => {
        if (st.busy) return;
        st.busy = true; st.fb = null; draw();
        try {
          const rec = recognize({ continuous: false });
          const res = await rec.done;
          st.busy = false;
          if (res.error === 'not-allowed') {
            st.fb = { ok: false, msg: '🔒 Trình duyệt chưa cấp quyền micro. Hãy cho phép Micro rồi thử lại.' };
            return draw();
          }
          if (!res.alts?.length) {
            st.fb = { ok: false, msg: '🔇 Chưa nghe rõ giọng bạn — thử đọc to, chậm và rõ âm cuối hơn.' };
            return draw();
          }
          const m = matchSpeech(target, res.alts);
          const scorePct = Math.round(m.ratio * 100);
          const ok = m.ratio >= tier.min;
          if (ok) st.passed++;
          st.fb = {
            ok,
            msg: ok
              ? `✅ Đạt ${scorePct}% (yêu cầu ≥${Math.round(tier.min * 100)}%)! Máy nghe: <b>“${esc(m.heard)}”</b>`
              : `🔄 Mới đạt ${scorePct}% (cần ≥${Math.round(tier.min * 100)}%) — máy nghe: <b>“${esc(m.heard)}”</b>. Nghe lại 🐢 0.75x rồi thử lại nhé!`,
          };
          draw();
        } catch {
          st.busy = false;
          st.fb = { ok: false, msg: '⚠️ Không mở được micro lúc này.' };
          draw();
        }
      };
    }

    if (!SR && el.querySelector('#pRec')) {
      el.querySelector('#pRec').onclick = async () => {
        if (st.recObj) {
          const out = await st.recObj.stop();
          st.recObj = null; st.recUrl = out.url; draw();
        } else {
          try { st.recObj = await recorder(); draw(); } catch { toast('Không mở được micro'); }
        }
      };
    }
    el.querySelector('#pSelfOk') && (el.querySelector('#pSelfOk').onclick = () => { st.passed++; st.i++; st.fb = null; st.recUrl = ''; draw(); });
    el.querySelector('#pNext') && (el.querySelector('#pNext').onclick = () => { st.i++; st.fb = null; st.recUrl = ''; draw(); });
    el.querySelector('#pSkip') && (el.querySelector('#pSkip').onclick = () => { st.i++; st.fb = null; st.recUrl = ''; draw(); });
  };
  draw();
}

// ---------- THI VƯỢT CẤP CHỦ ĐỀ (Skip-Ahead Test ≥ 85%) ----------
function runSkipTest(el, ctx) {
  const basePool = ctx.pool.length >= 4 ? ctx.pool : ctx.cards;
  const pick = shuffle(ctx.cards).slice(0, Math.min(8, ctx.cards.length));
  const qs = pick.map((c, idx) => {
    const kind = idx % 3 === 2 ? 'type' : 'mcq';
    const others = shuffle(basePool.filter((x) => norm(x.front) !== norm(c.front))).slice(0, 3);
    const ex = examplesOf(c)[0];
    return { c, kind, opts: shuffle([c, ...others]), ex };
  });
  const st = { i: 0, score: 0, ans: null, val: '' };

  const draw = () => {
    const q = qs[st.i];
    if (!q) {
      const pct = Math.round((st.score / Math.max(1, qs.length)) * 100);
      const pass = pct >= 85;
      return (async () => {
        if (pass) {
          await saveStars(ctx.lessonKey, { flash: 1, quiz: 2, dict: 1, skipped: true, bestScore: pct });
          await ctx.onSkipPass?.(ctx.lessonKey, ctx.cards);
        }
        renderSummary(el, {
          icon: pass ? '⚡' : '📚',
          title: pass ? `Vượt cấp thành công! (${pct}%)` : `Đạt ${pct}% — chưa đủ 85%`,
          subtitle: pass ? `Đúng ${st.score}/${qs.length} câu · Đã đánh dấu thành thạo chủ đề` : `Đúng ${st.score}/${qs.length} câu`,
          detail: pass
            ? 'Đã tự động cấp <b>4★ nền tảng</b> và đẩy lịch ôn các thẻ trong bài này sang chu kỳ <b>7 ngày</b> để bạn tiến thẳng sang bài nâng cao hơn!'
            : 'Bạn nên học qua <b>Học thẻ 4 tầng</b> và <b>Bài tập 3 mức</b> để nắm chắc các từ còn hổng trước khi chuyển bài.',
          starEarned: pass ? 4 : 0, maxStar: 10,
          onRetry: !pass ? () => runSkipTest(el, ctx) : null,
          onNextTier: !pass ? () => runFlashMode(el, ctx) : null,
          nextTierLabel: 'Vào Học thẻ 4 tầng ›',
          onBack: ctx.onBack,
        });
      })();
    }

    const pct = Math.round((st.i / Math.max(1, qs.length)) * 100);
    el.innerHTML = `<div class="ml-head">
      <button type="button" class="btn small" id="mlBack">← Thoát</button>
      <div class="grow"><b>⚡ Thi vượt cấp · ${esc(ctx.title)}</b><div class="muted small">Câu ${st.i + 1}/${qs.length} · cần ≥85%</div></div>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="card flash" style="cursor:default;min-height:150px">
      <div class="muted small">${q.kind === 'type' ? 'Gõ chính xác từ tiếng Anh' : 'Chọn từ tiếng Anh đúng ngữ cảnh'}</div>
      <div class="front" style="font-size:1.25rem">${esc(q.c.back)}</div>
      ${q.ex ? `<div class="vc-exen" style="margin-top:8px;text-align:left">${highlightOrMask(q.ex.en, q.c.front, st.ans == null)}</div>` : ''}
      ${q.kind === 'type' ? `<input type="text" id="skInp" value="${esc(st.val)}" placeholder="Gõ đáp án…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${st.ans != null ? 'disabled' : ''} style="margin-top:10px">` : ''}
      ${q.kind === 'type' && st.ans != null ? `<div style="margin-top:8px;font-weight:700;color:var(${st.ans === 'ok' ? '--green' : '--red'})">${st.ans === 'ok' ? '✓ Đúng' : `✗ Đáp án: ${esc(q.c.front)}`}</div>` : ''}
    </div>
    ${q.kind === 'mcq'
      ? `<div class="opts">${q.opts.map((o, k) => {
          const cls = st.ans == null ? '' : norm(o.front) === norm(q.c.front) ? 'right' : k === st.ans ? 'wrong' : '';
          return `<button type="button" class="btn opt ${cls}" data-k="${k}" ${st.ans != null ? 'disabled' : ''}>${esc(o.front)}</button>`;
        }).join('')}</div>`
      : (st.ans == null ? '<button type="button" class="btn primary block" id="skChk">Kiểm tra</button>' : '')}
    ${st.ans != null ? '<button type="button" class="btn primary block" id="skNext" style="margin-top:10px">Câu tiếp theo ›</button>' : ''}`;

    el.querySelector('#mlBack').onclick = () => { stopSpeech(); ctx.onBack(); };
    if (st.ans == null) {
      if (q.kind === 'mcq') {
        el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
          const k = +b.dataset.k;
          st.ans = k;
          if (norm(q.opts[k].front) === norm(q.c.front)) st.score++;
          draw();
        });
      } else {
        const inp = el.querySelector('#skInp');
        const chk = () => {
          st.val = inp.value;
          const ok = norm(st.val) === norm(q.c.front);
          if (ok) st.score++;
          st.ans = ok ? 'ok' : 'bad';
          draw();
        };
        inp.focus();
        inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); chk(); } };
        el.querySelector('#skChk').onclick = chk;
      }
    } else {
      el.querySelector('#skNext').onclick = () => { st.i++; st.ans = null; st.val = ''; draw(); };
    }
  };
  draw();
}

// Entrypoint điều phối 6 chế độ của Lesson Mastery Loop
export function mountLessonMode(el, mode, ctx) {
  stopSpeech(); stopInlineMic();
  if (!ctx.cards?.length) {
    toast('Bài học chưa có từ vựng nào');
    return ctx.onBack?.();
  }
  if (mode === 'flash') return runFlashMode(el, ctx);
  if (mode === 'quiz') return runQuizMode(el, ctx);
  if (mode === 'dict') return runDictMode(el, ctx);
  if (mode === 'pron') return runPronMode(el, ctx);
  if (mode === 'skip') return runSkipTest(el, ctx);
  if (mode === 'deck') return mountDeckBrowser(el, ctx);
}
