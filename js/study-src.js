// Phase 25A (v1.75.0) · Sổ nguồn học tập: học ở đâu trong app cũng được tính vào nhiệm vụ.
// Mô-đun thuần (không đụng DOM/IndexedDB) để kiểm thử dễ dàng.

// Bộ đếm kỹ năng được phép ghi qua sự kiện `ielts:study` (khớp với khóa trong log ngày)
export const STUDY_KINDS = [
  'reviews', 'grammar', 'linked', 'listening', 'reading', 'pron', 'ipa', 'speak', 'words',
  'games', 'boss', 'bossPerfect', 'lookups', 'dictSaved', 'focus',
];

// Nguồn học và nhãn hiển thị
export const STUDY_SOURCES = {
  core: '',
  review: 'Ôn tập',
  band45: 'Band 4–5',
  lesson: 'Kho bài',
  dict: 'Từ điển',
  pomo: 'Pomodoro',
  game: 'Trò chơi',
  self: 'Tự học',
};

// Nhãn mặc định cho nguồn `core` theo từng kỹ năng (màn hình gốc trước đây)
export const CORE_LABEL = {
  reviews: 'Ôn tập', grammar: 'Luyện ngữ pháp', linked: 'Trò chơi', games: 'Trò chơi',
  boss: 'Đánh boss', bossPerfect: 'Đánh boss', listening: 'Luyện nghe', reading: 'Luyện đọc',
  pron: 'Phát âm', ipa: 'IPA', speak: 'Luyện nói', words: 'Luyện viết',
  lookups: 'Từ điển', dictSaved: 'Từ điển', focus: 'Pomodoro',
};

// Giới hạn mỗi sự kiện để tránh ai đó gõ lệnh console cộng ồ ạt
export const MAX_PER_EVENT = { focus: 120, words: 1500 };
const DEFAULT_MAX = 100;

export function sanitizeStudyEvent(detail) {
  if (!detail || typeof detail !== 'object') return null;
  const kind = String(detail.kind || '');
  if (!STUDY_KINDS.includes(kind)) return null;
  const source = Object.prototype.hasOwnProperty.call(STUDY_SOURCES, detail.source) ? detail.source : 'core';
  let n = Math.floor(Number(detail.n ?? 1));
  if (!Number.isFinite(n) || n <= 0) return null;
  n = Math.min(n, MAX_PER_EVENT[kind] || DEFAULT_MAX);
  return { kind, n, source };
}

// Cộng dồn vào sổ nguồn theo ngày (tự reset khi sang ngày mới). Trả về object mới.
export function mergeSrc(book, kind, n, source, today) {
  const base = book && typeof book === 'object' && book.date === today ? book : { date: today, by: {} };
  const by = { ...(base.by || {}) };
  const row = { ...(by[kind] || {}) };
  row[source] = (row[source] || 0) + n;
  by[kind] = row;
  return { date: today, by };
}

// Chuỗi nguồn hiển thị trên nhiệm vụ, ví dụ "8 Band 4–5 · 4 Ôn tập"
export function srcBreakdown(book, kinds, today) {
  if (!book || book.date !== today || !kinds) return '';
  const list = Array.isArray(kinds) ? kinds : [kinds];
  const agg = {};
  for (const kind of list) {
    const row = book.by?.[kind];
    if (!row) continue;
    for (const [src, cnt] of Object.entries(row)) {
      if (!cnt) continue;
      const label = src === 'core' ? (CORE_LABEL[kind] || 'Trong app') : (STUDY_SOURCES[src] || src);
      agg[label] = (agg[label] || 0) + cnt;
    }
  }
  return Object.entries(agg)
    .sort((a, b) => b[1] - a[1])
    .map(([label, cnt]) => `${cnt} ${label}`)
    .join(' · ');
}

// Gửi sự kiện học tập từ mô-đun độc lập (Kho bài, Từ điển, Pomodoro…)
export function emitStudy(kind, n = 1, source = 'core') {
  try {
    if (typeof window === 'undefined' || !n || n <= 0) return;
    window.dispatchEvent(new CustomEvent('ielts:study', { detail: { kind, n, source } }));
  } catch { /* môi trường không có window */ }
}
