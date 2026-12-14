// Nguồn câu hỏi dùng chung cho các thế giới trò chơi (v1.94.0).
// 1) Trí nhớ "câu vừa hỏi" chung mọi trò (meta.gameRecent): ưu tiên câu chưa gặp gần đây, kho nhỏ vẫn chạy được.
// 2) Từ bổ sung theo trình độ lấy từ kho Từ điển offline (data/dict.json, 16.250 mục tự soạn):
//    trộn vào câu hỏi & đáp án nhiễu để không chỉ xoay vòng vài chục thẻ của người học.
//    Từ bổ sung không có id nên KHÔNG ghi vào SRS (markWeak bỏ qua thẻ không id).
// 3) Chuẩn hoá câu hỏi ngân hàng đề: tests.json dùng {options, answer}, mã cũ dùng {opts, ans}.
import { getMeta, setMeta } from './db.js';
import { norm, shuffle } from './utils.js';

const MAX_RECENT = 300;
let recent = null;
let saveTm = 0;

export const qKey = (s) => norm(String(s || '')).slice(0, 90);

export async function loadRecent() {
  if (!recent) {
    const arr = await getMeta('gameRecent', []).catch(() => []);
    recent = Array.isArray(arr) ? arr.slice(-MAX_RECENT) : [];
  }
  return recent;
}

export function markAsked(key) {
  if (!recent) recent = [];
  const k = qKey(key);
  if (!k) return;
  const i = recent.indexOf(k);
  if (i >= 0) recent.splice(i, 1);
  recent.push(k);
  if (recent.length > MAX_RECENT) recent.splice(0, recent.length - MAX_RECENT);
  clearTimeout(saveTm);
  saveTm = setTimeout(() => { setMeta('gameRecent', recent).catch(() => {}); }, 800);
}

// Bỏ các mục vừa hỏi gần đây. Cửa sổ "gần đây" co theo cỡ kho (≤ 70% kho) để kho nhỏ không cạn.
export function preferFresh(list, keyFn) {
  if (!recent || !recent.length || list.length < 2) return list;
  const win = Math.min(recent.length, Math.floor(list.length * 0.7));
  if (win < 1) return list;
  const block = new Set(recent.slice(-win));
  const out = list.filter((x) => !block.has(qKey(keyFn(x))));
  return out.length ? out : list;
}

// Tập khoá vừa hỏi (cho hàm thuần như buildPvpDeck)
export function recentSet(n = MAX_RECENT) {
  return new Set((recent || []).slice(-n));
}

// ---------- Từ bổ sung theo trình độ ----------
const LV_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
let dictRows = null;

async function loadDictRows() {
  if (dictRows) return dictRows;
  try {
    const r = await fetch('./data/dict.json');
    const j = await r.json();
    dictRows = Array.isArray(j?.d) ? j.d : [];
  } catch { dictRows = []; }
  return dictRows;
}

// Trình độ ước tính: theo bài kiểm tra đầu vào (Band tổng), mặc định A2
export async function learnerLevel() {
  const pl = await getMeta('placement', null).catch(() => null);
  const b = Number(pl?.overall);
  if (!b) return 'A2';
  if (b < 4) return 'A1';
  if (b < 5) return 'A2';
  if (b < 6) return 'B1';
  if (b < 7) return 'B2';
  return 'C1';
}

const shortMean = (m) => String(m || '').split(/[;|]/)[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();

// count từ bổ sung quanh trình độ người học (cùng bậc + bậc kề), bỏ từ đã có trong kho thẻ
export async function extraWords({ count = 160, level = '', exclude = [] } = {}) {
  const rows = await loadDictRows();
  if (!rows.length) return [];
  const lv = level || (await learnerLevel());
  const i = Math.max(0, LV_ORDER.indexOf(lv));
  const lvs = new Set([LV_ORDER[i], LV_ORDER[Math.max(0, i - 1)], LV_ORDER[Math.min(5, i + 1)]]);
  const have = new Set(exclude.map((c) => norm(c.front || c)));
  const ok = rows.filter((r) => {
    if (!lvs.has(r[7])) return false;
    const w = r[0];
    if (!/^[a-z][a-z' -]{1,28}$/i.test(w) || w.split(' ').length > 4 || have.has(norm(w))) return false;
    const m = shortMean(r[3]);
    return m.length >= 2 && m.length <= 42 && !/rút gọn/.test(r[3]);
  });
  return shuffle(ok).slice(0, count).map((r) => ({
    id: null,
    extra: true,
    front: r[0],
    back: shortMean(r[3]),
    ipa: r[2] || '',
    pos: r[1] || '',
    example: r[5] || '',
    exampleVi: r[6] || '',
    level: r[7],
    type: r[8] === 'c' ? 'colloc' : 'vocab',
    seen: false,
  }));
}

// ---------- Chuẩn hoá câu hỏi ngân hàng đề ----------
// {q, options|opts, answer|ans} → {q, opts, ans}; null nếu không dùng được làm trắc nghiệm 4 lựa chọn
export function normBankQ(x, minOpts = 3) {
  if (!x || !x.q) return null;
  const opts = Array.isArray(x.opts) ? x.opts : Array.isArray(x.options) ? x.options : null;
  const ans = typeof x.ans === 'number' ? x.ans : typeof x.answer === 'number' ? x.answer : -1;
  if (!opts || opts.length < minOpts || ans < 0 || ans >= opts.length) return null;
  // giữ tối đa 4 lựa chọn, luôn còn đáp án đúng
  let o = opts.slice();
  let a = ans;
  if (o.length > 4) {
    const keep = [a, ...shuffle(o.map((_, k) => k).filter((k) => k !== a)).slice(0, 3)].sort((p, q) => p - q);
    a = keep.indexOf(ans);
    o = keep.map((k) => opts[k]);
  }
  return { q: x.q, opts: o, ans: a, explain: x.explain || '', lv: x.lv || 0 };
}

// Thẻ của người học: chấp nhận cả {front, back} (kho IndexedDB) lẫn {term, vi} (dạng cũ)
export function normCard(c) {
  if (!c) return null;
  const front = c.front || c.term || c.word || '';
  const back = c.back || c.vi || c.meaning || '';
  if (!front || !back) return null;
  return { ...c, front, back, term: front, vi: back };
}

// Gói sẵn cho trận đấu: nạp trí nhớ câu vừa hỏi + từ bổ sung (lưu đệm theo phiên)
let extraCache = null;
export async function deckExtras(cards = []) {
  await loadRecent();
  if (!extraCache) extraCache = await extraWords({ count: 220, exclude: cards }).catch(() => []);
  return { avoid: recentSet(), extras: extraCache };
}
export function markDeck(deck = []) {
  for (const q of deck) markAsked(q.key || q.q);
}
