// Bộ sinh câu hỏi Hybrid 4 kỹ năng IELTS cho 3D Tower Defense (Task 8.3).
// - 🏹 Tháp Cung: Từ vựng & Collocation (25 chủ đề Deep Vocab v2 hoặc Thẻ yếu SRS)
// - ❄️ Tháp Băng: Nghe chọn từ (Neural HD TTS qua js/speech.js, tự fallback giọng máy)
// - 🔥 Tháp Pháo: Ngữ pháp điền từ nhanh (data/tests.json + fallback collocation)
// - ⚡ Chiêu cuối: Phát âm bằng Micro (có nút chuyển nhanh sang Gõ 1 từ không gợi ý)
import { curIndex, curTopic } from '../path.js';
import { shuffle, norm } from '../utils.js';

let GRAM_CACHE = null;

async function loadGrammarBank() {
  if (GRAM_CACHE) return GRAM_CACHE;
  try {
    const r = await fetch('./data/tests.json');
    if (!r.ok) return [];
    const j = await r.json();
    GRAM_CACHE = (j.grammar || []).filter((q) => q && q.q && Array.isArray(q.opts) && q.opts.length >= 3 && typeof q.ans === 'number');
    return GRAM_CACHE;
  } catch {
    return [];
  }
}

export async function loadTdPool({ source = '__weak', getCards }) {
  let cards = [];
  if (source && source !== '__weak') {
    try {
      const idx = await curIndex();
      const topic = idx.topics.find((t) => t.id === source);
      if (topic) {
        const data = await curTopic(topic);
        const lvs = data.levels || {};
        for (const lv of Object.keys(lvs)) {
          const blk = lvs[lv] || {};
          for (const it of [...(blk.vocab || []), ...(blk.colloc || [])]) {
            if (!it?.front || !it?.back) continue;
            cards.push({
              id: null, // từ chủ đề không ghi đè SRS nếu chưa học
              front: it.front,
              back: it.back,
              ipa: it.ipa || '',
              type: it.type || 'vocab',
              level: lv,
              topicTitle: topic.vi || topic.en,
            });
          }
        }
      }
    } catch { /* fallback xuống thẻ SRS */ }
  }
  if (cards.length < 4 && getCards) {
    const raw = (await getCards()) || [];
    const sorted = raw.slice().sort((a, b) => {
      const sa = (a.hard ? 4 : 0) + (a.lapses || 0) * 2 + (!a.seen ? 1 : 0);
      const sb = (b.hard ? 4 : 0) + (b.lapses || 0) * 2 + (!b.seen ? 1 : 0);
      return sb - sa;
    });
    cards = sorted.filter((c) => c.front && c.back);
  }
  const grammar = await loadGrammarBank();
  return { cards, grammar };
}

function pickDistractors(cards, correct, field, count = 3) {
  const seen = new Set([norm(correct[field])]);
  const out = [];
  for (const c of shuffle(cards)) {
    const v = c[field];
    if (!v || seen.has(norm(v))) continue;
    seen.add(norm(v));
    out.push(v);
    if (out.length >= count) break;
  }
  return out;
}

export function buildTdQuestion(pool, kindHint = '') {
  const { cards = [], grammar = [] } = pool || {};
  const kinds = ['archer', 'frost'];
  if (grammar.length >= 3) kinds.push('cannon');
  const kind = kindHint && kinds.includes(kindHint) ? kindHint : kinds[Math.floor(Math.random() * kinds.length)];

  if (kind === 'cannon' && grammar.length) {
    const q = grammar[Math.floor(Math.random() * grammar.length)];
    return {
      kind: 'cannon',
      sk: 'gra',
      badge: '🔥 Ngữ pháp · Tháp Pháo',
      prompt: q.q,
      sub: 'Chọn đáp án đúng để kích nổ lan AOE',
      speakText: '',
      options: q.opts.slice(0, 4),
      answerIdx: q.ans,
      answerText: q.opts[q.ans],
      card: null,
    };
  }

  if (!cards.length) return null;
  const c = cards[Math.floor(Math.random() * Math.min(cards.length, 48))];

  if (kind === 'frost') {
    const wrongs = pickDistractors(cards, c, 'front', 3);
    const opts = shuffle([c.front, ...wrongs]);
    return {
      kind: 'frost',
      sk: 'lis',
      badge: '❄️ Nghe chọn từ · Tháp Băng',
      prompt: 'Nghe phát âm và chọn đúng từ tiếng Anh',
      sub: c.back ? `Gợi ý nghĩa: ${c.back}` : 'Bấm loa để nghe lại giọng Neural HD',
      speakText: c.front,
      options: opts,
      answerIdx: opts.indexOf(c.front),
      answerText: `${c.front} (${c.back})`,
      card: c.id ? c : null,
    };
  }

  // Mặc định: archer (🏹 Từ vựng & Collocation)
  const wrongs = pickDistractors(cards, c, 'back', 3);
  const opts = shuffle([c.back, ...wrongs]);
  return {
    kind: 'archer',
    sk: 'voc',
    badge: '🏹 Từ vựng · Tháp Cung',
    prompt: c.front,
    sub: c.ipa ? `${c.ipa} · Chọn nghĩa đúng` : 'Chọn nghĩa tiếng Việt đúng',
    speakText: c.front,
    options: opts,
    answerIdx: opts.indexOf(c.back),
    answerText: c.back,
    card: c.id ? c : null,
  };
}

export function buildUltimateChallenge(pool) {
  const { cards = [] } = pool || {};
  const clean = cards.filter((c) => c.front && /^[a-zA-Z][a-zA-Z\s'-]{2,22}$/.test(c.front.trim()));
  const src = clean.length ? clean : cards;
  if (!src.length) return { front: 'achieve', back: 'đạt được', ipa: '/əˈtʃiːv/', card: null };
  const c = src[Math.floor(Math.random() * Math.min(src.length, 36))];
  return { front: c.front.trim(), back: c.back || '', ipa: c.ipa || '', card: c.id ? c : null };
}

export function matchWordFuzzy(heard, target) {
  const a = norm(heard).replace(/[^a-z0-9\s]/g, '').trim();
  const b = norm(target).replace(/[^a-z0-9\s]/g, '').trim();
  if (!a || !b) return { ok: false, pct: 0 };
  if (a === b || a.includes(b)) return { ok: true, pct: 100 };
  // Khoảng cách Levenshtein đơn giản để chấm công bằng
  const m = a.length; const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  const pct = Math.max(0, Math.round((1 - dp[m][n] / Math.max(m, n)) * 100));
  return { ok: pct >= 75, pct };
}
