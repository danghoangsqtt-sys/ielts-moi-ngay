// Động cơ Nhiệm vụ Ngữ pháp hằng ngày xoay vòng đa dạng (v3.27.0).
// Khắc phục triệt để lỗi cũ lặp lại đúng 8 câu điền từ mẫu mỗi ngày:
// - Xoay vòng tự động 6 chủ đề theo ngày (Tiền tố/Hậu tố · Xác định Từ loại · Thì & Động từ · Câu phức · Săn lỗi sai · Hỗn hợp).
// - Kết hợp 5 dạng bài tập trong mỗi phiên (Trắc nghiệm · Biến đổi từ/Điền từ · Săn lỗi sai · Phân loại · Xếp câu).
// - Tổng hợp ngân hàng >500 câu từ 42 bài Ngữ pháp (ch1–ch7), 36 câu Tiền tố/Hậu tố/Từ loại, ngân hàng IELTS tests.json và thẻ ngữ pháp SRS cá nhân.
// - Nhớ 120 câu đã làm gần nhất (meta.gramDaily.seen) để mỗi lượt luôn ra câu mới.
import { esc, norm, shuffle, seededShuffle, dstr, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { loadCourse } from './grammar.js';

export const DAILY_GRAMMAR_THEMES = [
  { id: 'affix', em: '🧬', label: 'Tiền tố & Hậu tố', desc: 'Ghép tiền tố phủ định, hậu tố đổi từ loại & Word Formation' },
  { id: 'pos', em: '🏷️', label: 'Xác định Từ loại', desc: 'Nhận diện rõ N / V / Adj / Adv / Prep / Conj & vị trí trong câu' },
  { id: 'tense', em: '⏱️', label: 'Thì & Động từ', desc: 'Các thì hiện tại/quá khứ/tương lai, bị động, modal & to-V/V-ing' },
  { id: 'complex', em: '🔗', label: 'Câu phức & Từ nối', desc: 'Mệnh đề quan hệ, điều kiện, nhượng bộ, danh từ hoá & học thuật' },
  { id: 'spot', em: '🔍', label: 'Săn lỗi sai IELTS', desc: 'Chạm trực tiếp vào lỗi ngữ pháp, hoà hợp S–V & sai dạng từ' },
  { id: 'mixed', em: '🔀', label: 'Hỗn hợp theo ngày', desc: 'Phối đủ 5 dạng bài từ toàn bộ kho ngữ pháp + từ loại + tiền tố/hậu tố' },
];

const DAILY_PAID_CAP = 20;
const SEEN_LIMIT = 120;
const ROUND_SIZE = 8;

let BANK_PROMISE = null;
let AFFIX_CACHE = null;

export function dailyThemeForDate(dayStr = dstr()) {
  const parts = String(dayStr || '').split('-').map(Number);
  const seed = parts.length === 3 && parts.every(Number.isFinite)
    ? Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000)
    : 0;
  const idx = ((seed % DAILY_GRAMMAR_THEMES.length) + DAILY_GRAMMAR_THEMES.length) % DAILY_GRAMMAR_THEMES.length;
  return DAILY_GRAMMAR_THEMES[idx];
}

function classifyLessonTheme(L) {
  if (!L) return 'mixed';
  if (L.id === 'g39') return 'pos';
  if (L.chapter === 7 || /^g4[0-2]$/.test(L.id || '')) return 'affix';
  if (L.chapter === 1 || L.chapter === 2) return 'tense';
  if (L.chapter === 3 || L.chapter === 4 || L.chapter === 5 || L.chapter === 6) return 'complex';
  return 'mixed';
}

export function normalizeAffixDrills(affixData) {
  const out = [];
  for (const d of affixData?.drills || []) {
    if (d.mode === 'word-form' || (Array.isArray(d.a) && !d.options)) {
      out.push({
        id: `af:${d.id}`,
        theme: d.category || 'affix',
        type: 'fill',
        tag: d.mode === 'word-form' ? 'Biến đổi từ loại' : 'Tiền tố · Hậu tố',
        q: d.q,
        a: Array.isArray(d.a) ? d.a : [String(d.a || '')],
        explain: d.explain || '',
      });
    } else if (Array.isArray(d.options)) {
      out.push({
        id: `af:${d.id}`,
        theme: d.category || (d.mode === 'pos-id' ? 'pos' : 'affix'),
        type: 'mcq',
        tag: d.mode === 'pos-id' ? 'Xác định Từ loại' : 'Tiền tố · Hậu tố',
        q: d.q,
        options: d.options,
        a: d.a,
        explain: d.explain || '',
      });
    }
  }
  return out;
}

export function normalizeCourseQuestions(course) {
  const out = [];
  for (const L of course?.lessons || []) {
    const baseTheme = classifyLessonTheme(L);
    (L.quiz || []).forEach((q, idx) => {
      const theme = q.type === 'spot' ? (baseTheme === 'affix' || baseTheme === 'pos' ? baseTheme : 'spot') : baseTheme;
      out.push({
        ...q,
        id: `gc:${L.id}:${idx}`,
        theme,
        extraThemes: q.type === 'spot' ? ['spot'] : [],
        tag: `${L.title} (${L.level})`,
      });
    });
  }
  return out;
}

export function normalizeTestGrammar(testsData) {
  const out = [];
  (testsData?.grammar || []).forEach((q, idx) => {
    if (!q?.q || !Array.isArray(q.options)) return;
    const low = String(q.q).toLowerCase();
    const theme = /(tense|yesterday|since|for |will |was |were |have |has |been |passive|modal|must|should)/.test(low)
      ? 'tense'
      : /(although|despite|however|which|who|whose|if |unless|whereas|because)/.test(low)
        ? 'complex'
        : 'mixed';
    out.push({
      id: `tb:g:${idx}`,
      theme,
      type: 'mcq',
      tag: `IELTS Grammar · Cấp ${q.lv || 2}`,
      q: q.q,
      options: q.options,
      a: q.answer,
      explain: q.explain || '',
    });
  });
  return out;
}

export function normalizeSrsGrammar(cards = []) {
  return cards
    .filter((c) => c && c.type === 'grammar' && c.front && c.back)
    .map((c) => ({
      id: `srs:${c.id}`,
      theme: 'tense',
      type: 'fill',
      tag: c.note || 'Thẻ ngữ pháp của bạn',
      q: c.front,
      a: [c.back],
      explain: c.explain || '',
      card: c,
    }));
}

/**
 * Chọn bộ câu hỏi xoay vòng đa dạng dạng bài và ưu tiên câu chưa làm gần đây.
 * Hàm thuần — dễ kiểm thử đơn vị để đảm bảo không bao giờ lặp 1 dạng câu cũ.
 */
export function selectDailySession(pool, { theme = 'mixed', count = ROUND_SIZE, seenIds = [], dayStr = dstr(), salt = '' } = {}) {
  const seen = new Set(seenIds || []);
  const matchesTheme = (item) => theme === 'mixed'
    || item.theme === theme
    || (Array.isArray(item.extraThemes) && item.extraThemes.includes(theme));

  const primary = pool.filter(matchesTheme);
  const fallback = pool.filter((x) => !matchesTheme(x));
  const seed = `${dayStr}|${theme}|${salt}`;

  const orderFreshFirst = (arr) => {
    const fresh = seededShuffle(arr.filter((x) => !seen.has(x.id)), seed + ':f');
    const old = seededShuffle(arr.filter((x) => seen.has(x.id)), seed + ':o');
    return [...fresh, ...old];
  };

  const orderedPrimary = orderFreshFirst(primary);
  const orderedFallback = orderFreshFirst(fallback);
  const candidates = [...orderedPrimary, ...orderedFallback];

  // Đa dạng dạng bài: bốc luân phiên theo loại (mcq / fill / spot / sort / order) để không lặp 1 dạng
  const byType = new Map();
  for (const item of candidates) {
    const t = item.type || 'mcq';
    if (!byType.has(t)) byType.set(t, []);
    byType.get(t).push(item);
  }

  const typeOrder = theme === 'spot'
    ? ['spot', 'mcq', 'fill', 'sort', 'order']
    : theme === 'affix'
      ? ['mcq', 'fill', 'sort', 'spot', 'order']
      : theme === 'pos'
        ? ['mcq', 'sort', 'spot', 'fill', 'order']
        : ['mcq', 'spot', 'fill', 'sort', 'order'];

  const picked = [];
  const used = new Set();
  const pickFrom = (arr) => {
    while (arr && arr.length) {
      const it = arr.shift();
      if (!used.has(it.id)) { used.add(it.id); picked.push(it); return true; }
    }
    return false;
  };

  // Ưu tiên: nếu chọn chủ đề riêng, lấy tối đa từ primary trước rồi mới pha thêm fallback
  const primaryTypes = new Map();
  for (const item of orderedPrimary) {
    const t = item.type || 'mcq';
    if (!primaryTypes.has(t)) primaryTypes.set(t, []);
    primaryTypes.get(t).push(item);
  }

  let progress = true;
  while (picked.length < count && progress) {
    progress = false;
    for (const t of typeOrder) {
      if (picked.length >= count) break;
      if (pickFrom(primaryTypes.get(t))) progress = true;
    }
  }
  while (picked.length < count) {
    let added = false;
    for (const t of typeOrder) {
      if (picked.length >= count) break;
      if (pickFrom(byType.get(t))) added = true;
    }
    if (!added) break;
  }

  return picked;
}

async function loadAllGrammarPool(srsCards = []) {
  if (!BANK_PROMISE) {
    BANK_PROMISE = (async () => {
      const [course, affixes, tests] = await Promise.all([
        loadCourse().catch(() => null),
        AFFIX_CACHE
          ? Promise.resolve(AFFIX_CACHE)
          : fetch('./data/vocab/affixes.json').then((r) => (r.ok ? r.json() : null)).then((d) => { AFFIX_CACHE = d; return d; }).catch(() => null),
        fetch('./data/tests.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      const out = [
        ...normalizeAffixDrills(affixes),
        ...normalizeCourseQuestions(course),
        ...normalizeTestGrammar(tests),
      ];
      if (!out.length) BANK_PROMISE = null;
      return out;
    })();
  }
  const base = await BANK_PROMISE;
  return [...base, ...normalizeSrsGrammar(srsCards)];
}

function fmtBold(text) {
  const s = String(text || '');
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
      return `<mark class="gd-hl">${esc(p.slice(2, -2))}</mark>`;
    }
    return esc(p);
  }).join('');
}

const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const fillOk = (q, v) => (Array.isArray(q.a) ? q.a : [q.a]).some((a) => norm(a) === norm(v));
const rightText = (q) => (
  q.type === 'mcq' ? q.options[q.a]
    : q.type === 'fill' ? (Array.isArray(q.a) ? q.a[0] : q.a)
      : q.type === 'order' ? capFirst(q.a)
        : q.type === 'spot' ? `"${q.s.split(' ')[q.w]}" → ${q.fix[q.a]}`
          : 'xem các ô tô xanh'
);

const TYPE_BADGE = {
  mcq: '🎯 Trắc nghiệm',
  fill: '✍️ Biến đổi / Điền từ',
  spot: '🔍 Săn lỗi sai',
  sort: '📦 Phân loại nhóm',
  order: '🧱 Xếp câu chuẩn',
};

/**
 * Màn hình Luyện ngữ pháp hằng ngày xoay vòng đa dạng (thay thế hoàn toàn gquiz cũ chỉ lặp 8 câu điền từ).
 */
export function createDailyGrammarGame(srsCards, ctx) {
  const today = dstr();
  const autoTheme = dailyThemeForDate(today);
  const g = {
    kind: 'gquiz',
    pool: srsCards,
    theme: autoTheme.id,
    round: 0,
    loading: true,
    bank: [],
    items: [],
    k: 0,
    score: 0,
    res: null,
    val: '',
    picked: [],
    choice: -1,
    tok: -1,
    put: {},
    paidToday: 0,
    seenIds: [],
  };

  const resetItem = () => {
    g.res = null; g.val = ''; g.picked = []; g.choice = -1; g.tok = -1; g.put = {};
  };

  const prepItem = (q) => ({
    ...q,
    pool: q.type === 'order' ? shuffle((q.words || []).map((w, idx) => ({ w, k: idx }))) : null,
    rows: q.type === 'sort' ? shuffle((q.items || []).map(([t, b], idx) => ({ t, b, k: idx }))) : null,
  });

  const buildRound = (themeId) => {
    g.theme = themeId;
    g.round += 1;
    g.k = 0;
    g.score = 0;
    resetItem();
    const raw = selectDailySession(g.bank, {
      theme: g.theme,
      count: ROUND_SIZE,
      seenIds: g.seenIds,
      dayStr: today,
      salt: String(g.round),
    });
    g.items = raw.map(prepItem);
  };

  const ensureLoaded = (el) => {
    if (!g.loading) return Promise.resolve(true);
    if (g.loadPromise) return g.loadPromise;
    el.innerHTML = `<div class="card center" style="padding:26px">
      <div style="font-size:1.8rem">📐</div>
      <div style="font-weight:700;margin-top:6px">Đang chuẩn bị bộ câu ngữ pháp hôm nay…</div>
      <div class="muted small" style="margin-top:4px">Chủ đề hôm nay: ${esc(autoTheme.em)} ${esc(autoTheme.label)}</div>
    </div>`;
    g.loadPromise = (async () => {
      try {
        const [pool, meta] = await Promise.all([
          loadAllGrammarPool(srsCards),
          getMeta('gramDaily', { date: '', paid: 0, seen: [] }),
        ]);
        g.bank = pool;
        g.paidToday = meta.date === today ? (meta.paid || 0) : 0;
        g.seenIds = Array.isArray(meta.seen) ? meta.seen.slice(-SEEN_LIMIT) : [];
        g.loading = false;
        buildRound(g.theme);
        return el.isConnected;
      } finally {
        g.loadPromise = null;
      }
    })();
    return g.loadPromise;
  };

  g.render = (el) => {
    if (g.loading) {
      ensureLoaded(el).then((ok) => { if (ok) g.render(el); });
      return;
    }

    const q = g.items[g.k];
    if (!q) {
      const ratio = g.items.length ? g.score / g.items.length : 0;
      return ctx.endGame(
        el,
        `Đúng ${g.score}/${g.items.length}`,
        `Chủ đề: ${DAILY_GRAMMAR_THEMES.find((t) => t.id === g.theme)?.label || 'Hỗn hợp'} · Đã ghi nhận để lượt sau luôn ra câu mới!`,
        ratio,
      );
    }

    const curTheme = DAILY_GRAMMAR_THEMES.find((t) => t.id === g.theme) || autoTheme;
    const isTodayAuto = g.theme === autoTheme.id;
    const N = g.items.length;

    let body = '';
    let needBtn = true;
    if (q.type === 'mcq') {
      needBtn = !!g.res;
      body = `<div class="opts">${q.options.map((o, j) => `
        <button type="button" class="btn opt ${g.res ? (j === q.a ? 'right' : j === g.choice ? 'wrong' : '') : ''}" data-gd-o="${j}" ${g.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    } else if (q.type === 'fill') {
      body = `<input type="text" id="gdAns" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ đáp án chuẩn xác…" value="${esc(g.val)}" ${g.res ? 'disabled' : ''} style="margin-top:10px">`;
    } else if (q.type === 'order') {
      body = `<div class="gc-line">${g.picked.map((p) => `<button type="button" class="gc-tile on" data-gd-un="${p.k}" ${g.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('') || '<span class="muted small">Chạm các cụm bên dưới theo đúng thứ tự câu</span>'}</div>
        <div class="gc-pool">${q.pool.filter((p) => !g.picked.includes(p)).map((p) => `<button type="button" class="gc-tile" data-gd-pk="${p.k}" ${g.res ? 'disabled' : ''}>${esc(p.w)}</button>`).join('')}</div>`;
    } else if (q.type === 'spot') {
      const toks = q.s.split(' ');
      needBtn = !!g.res;
      body = `<div class="gc-spot">${toks.map((t, j) => `
        <button type="button" class="gc-tok ${j === g.tok ? (j === q.w ? 'hit' : 'miss') : ''} ${g.res && j === q.w ? 'hit' : ''}" data-gd-tk="${j}" ${g.tok >= 0 ? 'disabled' : ''}>${esc(t)}</button>`).join(' ')}</div>
        ${g.tok === q.w ? `<div class="muted small" style="margin:10px 0 6px">Đúng chỗ sai rồi! Chọn cách sửa chuẩn:</div><div class="opts">${q.fix.map((o, j) => `<button type="button" class="btn opt ${g.res ? (j === q.a ? 'right' : j === g.choice ? 'wrong' : '') : ''}" data-gd-fx="${j}" ${g.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>` : ''}`;
    } else if (q.type === 'sort') {
      body = `${q.s ? `<div class="gc-sent">${esc(q.s)}</div>` : ''}<div class="gc-sort">${q.rows.map((r) => {
        const v = g.put[r.k]; const bad = g.res && v !== r.b;
        return `<div class="gc-srow ${bad ? 'bad' : g.res ? 'good' : ''}"><b>${esc(r.t)}</b><div class="gc-seg">${q.bins.map((b, j) => `<button type="button" class="${v === j ? 'on' : ''} ${g.res && j === r.b ? 'ans' : ''}" data-gd-sr="${r.k}" data-gd-sb="${j}" ${g.res ? 'disabled' : ''}>${esc(b)}</button>`).join('')}</div></div>`;
      }).join('')}</div>`;
    }

    const heading = q.type === 'spot'
      ? '🔍 Chạm vào chỗ SAI trong câu:'
      : q.type === 'order'
        ? '🧱 Sắp xếp thành câu hoàn chỉnh:'
        : fmtBold(q.q || '');

    el.innerHTML = `<div class="gd-bar">
      <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
        <span class="tag blue">${esc(curTheme.em)} ${esc(curTheme.label)}</span>
        ${isTodayAuto ? '<span class="tag green">Xoay vòng hôm nay</span>' : ''}
        <span class="grow"></span>
        <button type="button" class="btn small" id="gdOpenAffix">🧬 Học Tiền tố · Từ loại</button>
      </div>
      <div class="small muted" style="margin-top:4px">${esc(curTheme.desc)}</div>
      <div class="gd-themes">${DAILY_GRAMMAR_THEMES.map((t) => `
        <button type="button" class="chip ${t.id === g.theme ? 'on' : ''}" data-gd-theme="${esc(t.id)}">${esc(t.em)} ${esc(t.label)}</button>`).join('')}</div>
    </div>
    <div class="progress"><i style="width:${(g.k / N) * 100}%"></i></div>
    <div class="row small muted" style="margin:8px 0 6px;gap:6px;flex-wrap:wrap">
      <span class="tag">${esc(TYPE_BADGE[q.type] || '📐 Ngữ pháp')}</span>
      <span>${esc(q.tag || 'Ngữ pháp IELTS')}</span>
      <span class="grow"></span>
      <b>Câu ${g.k + 1}/${N}</b>
    </div>
    <div class="card" style="cursor:default">
      <div class="front gc-q">${heading}</div>
      ${body}
      ${g.res ? `<p style="font-weight:700;margin-top:10px;color:var(${g.res === 'ok' ? '--green' : '--red'})">${g.res === 'ok' ? '✓ Chính xác!' : '✗ Đáp án đúng: ' + esc(rightText(q))}</p>${q.explain ? `<div class="explain">${esc(q.explain)}</div>` : ''}` : ''}
    </div>
    ${needBtn ? `<button type="button" class="btn primary block" id="gdNext">${g.res ? (g.k + 1 < N ? 'Câu tiếp ›' : 'Xem kết quả') : 'Kiểm tra'}</button>` : ''}`;

    const check = async (ok) => {
      if (g.res) return;
      g.res = ok ? 'ok' : 'bad';
      if (!g.seenIds.includes(q.id)) g.seenIds = [...g.seenIds, q.id].slice(-SEEN_LIMIT);
      let grantExp = false;
      await updateMeta('gramDaily', (m) => {
        const same = m.date === today;
        const paid = same ? (m.paid || 0) : 0;
        const seen = Array.isArray(m.seen) ? m.seen : [];
        const nextSeen = seen.includes(q.id) ? seen : [...seen, q.id].slice(-SEEN_LIMIT);
        m.date = today;
        m.seen = nextSeen;
        if (ok && paid < DAILY_PAID_CAP) {
          m.paid = paid + 1;
          grantExp = true;
        } else {
          m.paid = paid;
        }
        g.paidToday = m.paid;
      }, { date: today, paid: 0, seen: [] });

      if (ok) {
        g.score += 1;
        if (grantExp) {
          await ctx.bump('grammar');
          await ctx.award('gra', 3);
        }
      } else if (q.card) {
        ctx.markWeak?.(q.card);
      }
      g.render(el);
    };

    el.querySelector('#gdOpenAffix')?.addEventListener('click', () => ctx.openAffix?.());
    el.querySelectorAll('[data-gd-theme]').forEach((b) => {
      b.onclick = () => {
        const nextTheme = b.dataset.gdTheme;
        if (nextTheme === g.theme && g.k === 0) return;
        buildRound(nextTheme);
        g.render(el);
      };
    });
    el.querySelectorAll('[data-gd-o]').forEach((b) => { b.onclick = () => { g.choice = +b.dataset.gdO; check(g.choice === q.a); }; });
    el.querySelectorAll('[data-gd-pk]').forEach((b) => { b.onclick = () => { g.picked.push(q.pool.find((p) => p.k === +b.dataset.gdPk)); g.render(el); }; });
    el.querySelectorAll('[data-gd-un]').forEach((b) => { b.onclick = () => { g.picked = g.picked.filter((p) => p.k !== +b.dataset.gdUn); g.render(el); }; });
    el.querySelectorAll('[data-gd-tk]').forEach((b) => { b.onclick = () => { g.tok = +b.dataset.gdTk; if (g.tok !== q.w) return check(false); g.render(el); }; });
    el.querySelectorAll('[data-gd-fx]').forEach((b) => { b.onclick = () => { g.choice = +b.dataset.gdFx; check(g.choice === q.a); }; });
    el.querySelectorAll('[data-gd-sr]').forEach((b) => { b.onclick = () => { g.put[+b.dataset.gdSr] = +b.dataset.gdSb; g.render(el); }; });

    const inp = el.querySelector('#gdAns');
    if (inp && !g.res) {
      inp.focus();
      inp.oninput = () => { g.val = inp.value; };
      inp.onkeydown = (e) => { if (e.key === 'Enter') el.querySelector('#gdNext')?.click(); };
    }
    const nx = el.querySelector('#gdNext');
    if (nx) {
      nx.onclick = () => {
        if (g.res) { g.k += 1; resetItem(); window.scrollTo?.(0, 0); return g.render(el); }
        if (q.type === 'fill') { if (!g.val.trim()) return toast('Gõ đáp án trước nhé'); return check(fillOk(q, g.val)); }
        if (q.type === 'sort') { if (Object.keys(g.put).length < q.rows.length) return toast('Phân loại đủ các ô trước'); return check(q.rows.every((r) => g.put[r.k] === r.b)); }
        if (g.picked.length < q.words.length) return toast('Xếp đủ các cụm từ trước');
        return check(norm(g.picked.map((p) => p.w).join(' ')) === norm(q.a));
      };
    }
  };

  return g;
}
