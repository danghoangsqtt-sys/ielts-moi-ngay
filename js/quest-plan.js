import { seededShuffle } from './utils.js';

// Lưu ID, không lưu hàm hay bản sao nội dung của giáo trình.
export function rotate(pool, count, seed, recent = [], focus = []) {
  const score = q => {
    const i = recent.findIndex(ids => ids.includes(q.id));
    const appearances = recent.filter(ids => ids.includes(q.id)).length;
    // Ưu tiên mục vắng kỳ trước, rồi cân bằng tần suất trong sáu kỳ.
    return (i < 0 ? recent.length : i) * 10 - appearances + 2 * Number(focus.includes(q.sk));
  };
  return seededShuffle(pool, seed).sort((a, b) => score(b) - score(a)).slice(0, count).map(q => q.id);
}

export function nextRoster(period, pool, fixed, count, previous, focus, legacy = false) {
  if (previous?.period === period) return previous;
  const recent = previous ? [previous.ids, ...(previous.recent || [])].slice(0, 6) : [];
  const ids = legacy ? pool.map(q => q.id)
    : [fixed, ...rotate(pool.filter(q => q.id !== fixed), count - 1, period, recent, focus)];
  return { period, ids, recent };
}

export const speakingMinimum = part => part === 'Part 2' ? 60 : 30;

// Ưu tiên bài chưa nộp, sau đó ôn bài lâu nhất. Không đổi bài khi tải lại.
export function pickLesson(items, progress, recent = []) {
  const fresh = items.filter(p => !progress.has(p.id));
  const pool = fresh.length ? fresh : [...items].sort((a, b) => progress.get(a.id) - progress.get(b.id));
  const rank = p => {
    const i = recent.indexOf(p.id);
    return i < 0 ? recent.length : i;
  };
  const item = pool.sort((a, b) => rank(b) - rank(a))[0];
  return item ? { id: item.id, review: !fresh.length } : null;
}

export function lessonQuest(q, item, review, open) {
  const label = review ? 'Ôn lại · ' : '';
  const title = q.id === 'spk'
    ? 'Nói ' + speakingMinimum(item.part) + ' giây · ' + item.part + ' · ' + item.topic
    : (q.id === 'rea' ? 'Đọc' : 'Nghe') + ' 1 bài · ' + item.level + ' · ' + item.title;
  return { ...q, t: label + title, go: () => open(item) };
}

// Chỉ tab đầu tiên ghi được ID trong giao dịch IndexedDB mới được phát thưởng.
export async function claimQuest(updateMeta, key, field, period, id) {
  let won = false;
  const result = await updateMeta(key, prev => {
    if (prev?.[field] > period) return prev;
    const state = prev?.[field] === period ? prev : { [field]: period, ids: [] };
    if (id === 'bonus') {
      if (state.bonus) return state;
      state.bonus = true;
    } else {
      if (state.ids.includes(id)) return state;
      state.ids.push(id);
    }
    won = true;
    return state;
  });
  return won ? result : null;
}
