// Lõi Matching từ gốc (Phase 28A · v2.2.0): hàm thuần, không đụng DOM, để kiểm thử bằng Node.
// Mỗi manh mối có tối đa 3★: ★1 bước đầu (chọn đoạn, hoặc loại manh mối ở nấc 2, nấc 1 tự có),
// ★2 câu/từ bằng chứng đúng ngay lần đầu, ★3 không dùng gợi ý.
import { norm } from './utils.js';

export const CLUE_TYPES = {
  reason: { vi: 'Lý do', en: 'a reason / why', em: '❓' },
  example: { vi: 'Ví dụ', en: 'an example of', em: '📋' },
  comparison: { vi: 'So sánh', en: 'a comparison', em: '⚖️' },
  definition: { vi: 'Định nghĩa', en: 'a definition', em: '📖' },
  benefit: { vi: 'Lợi ích', en: 'a benefit / advantage', em: '👍' },
  description: { vi: 'Mô tả', en: 'a description', em: '🖼️' },
  method: { vi: 'Cách làm', en: 'a way / how', em: '🛠️' },
  goal: { vi: 'Mục tiêu', en: 'the aim / purpose', em: '🎯' },
  problem: { vi: 'Vấn đề', en: 'a problem', em: '⚠️' },
};

/** Tách đoạn thành câu (giữ nguyên chữ để so với `evidence`). */
export function splitSentences(text) {
  return String(text || '').split(/(?<=[.!?])\s+(?=[A-Z0-9“"])/).map((s) => s.trim()).filter(Boolean);
}

/** Tách câu thành các mảnh: từ (`w: true`) và phần còn lại (dấu câu, khoảng trắng). */
export function tokenize(text) {
  const out = [];
  const re = /[A-Za-z0-9][A-Za-z0-9'’-]*/g;
  let p = 0; let m;
  const s = String(text || '');
  while ((m = re.exec(s))) {
    if (m.index > p) out.push({ t: s.slice(p, m.index), w: false });
    out.push({ t: m[0], w: true });
    p = m.index + m[0].length;
  }
  if (p < s.length) out.push({ t: s.slice(p), w: false });
  return out;
}

/** Nấc 1: từ người học chạm có thuộc cụm đáp án `keyPair[1]` không. */
export function isEvidenceWord(clue, word) {
  const target = norm(clue?.keyPair?.[1]).split(' ').filter(Boolean);
  const got = norm(word).split(' ').filter(Boolean);
  return got.length > 0 && got.every((g) => target.includes(g));
}

/** Câu người học chạm có phải câu bằng chứng không. */
export function isEvidenceSentence(clue, sentence) {
  return norm(sentence) === norm(clue?.evidence);
}

/** 4 lựa chọn loại manh mối: đáp án + 3 loại khác, trộn theo hạt giống để ổn định khi vẽ lại. */
export function typeOptions(clue, seed = 1) {
  const keys = Object.keys(CLUE_TYPES).filter((k) => k !== clue.type);
  let x = Math.abs(seed) % 2147483647 || 7;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  const opts = [clue.type, ...keys.slice(0, 3)];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return opts;
}

/** Hạt giống số từ chuỗi id. */
export function seedOf(str) { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

/** Bước đầu của manh mối theo nấc: 'auto' (nấc 1), 'type' (nấc 2), 'para' (nấc 3+). */
export function firstStep(level, round) {
  if (level === 2) return 'type';
  if ((round?.paragraphs?.length || 0) > 1) return 'para';
  return 'auto';
}

/** Sao của 1 manh mối từ số lần sai và việc dùng gợi ý. */
export function clueStars({ firstWrong = 0, evidenceWrong = 0, hinted = false } = {}) {
  return (firstWrong === 0 ? 1 : 0) + (evidenceWrong === 0 ? 1 : 0) + (hinted ? 0 : 1);
}

/** Thưởng khi xong màn: lần đầu đủ, làm lại thưởng nhỏ. Chỉ gọi khi mọi manh mối đã xong. */
export function roundReward(stars, maxStars, firstTime) {
  if (!firstTime) return { exp: 3, gold: 2 };
  const ratio = maxStars ? stars / maxStars : 0;
  return { exp: 6 + Math.round(ratio * 6), gold: 5 + Math.round(ratio * 5) };
}

/** Cập nhật tiến độ `meta.matchLadder` (thuần): giữ số sao cao nhất. */
export function applyProgress(prog, roundId, stars, maxStars, now = Date.now()) {
  const p = { done: {}, ...(prog || {}) };
  p.done = { ...(p.done || {}) };
  const old = p.done[roundId];
  p.done[roundId] = { stars: Math.max(stars, old?.stars || 0), max: maxStars, plays: (old?.plays || 0) + 1, at: now };
  return p;
}

/** Nhãn "Nên làm trước" khi nấc trước chưa làm được một nửa số màn. */
export function recommendBefore(levels, done, level) {
  const prev = levels.find((l) => l.level === level - 1);
  if (!prev || !prev.rounds?.length) return null;
  const n = prev.rounds.filter((r) => done?.[r.id]).length;
  return n * 2 < prev.rounds.length ? prev : null;
}

/** Kiểm tra dữ liệu: trả mảng lỗi (rỗng là hợp lệ). */
export function validateLadder(data) {
  const errs = [];
  const ids = new Set();
  for (const lv of data?.levels || []) {
    for (const r of lv.rounds || []) {
      if (ids.has(r.id)) errs.push(`${r.id}: trùng id`);
      ids.add(r.id);
      const letters = r.paragraphs.map((p) => p.letter);
      r.clues.forEach((c, i) => {
        const tag = `${r.id}#${i + 1}`;
        if (!CLUE_TYPES[c.type]) errs.push(`${tag}: loại "${c.type}" không có`);
        if (!letters.includes(c.answer)) errs.push(`${tag}: đáp án ${c.answer} không có đoạn`);
        const para = r.paragraphs.find((p) => p.letter === c.answer);
        if (para && !splitSentences(para.text).some((s) => isEvidenceSentence(c, s))) errs.push(`${tag}: câu bằng chứng không nằm trọn 1 câu của đoạn ${c.answer}`);
        if (!c.keyPair || c.keyPair.length !== 2) errs.push(`${tag}: thiếu keyPair`);
        else {
          if (!norm(c.evidence).includes(norm(c.keyPair[1]))) errs.push(`${tag}: "${c.keyPair[1]}" không có trong câu bằng chứng`);
          if (!norm(c.text).includes(norm(c.keyPair[0]))) errs.push(`${tag}: "${c.keyPair[0]}" không có trong manh mối`);
        }
        if (!c.explain) errs.push(`${tag}: thiếu lời giải`);
      });
    }
  }
  return errs;
}
