// Lõi 🗣️ Nói từ gốc (Phase 33 · v3.5.0): hàm thuần, không đụng DOM, kiểm thử bằng Node.
// Mỗi câu là chuỗi bước: choose (chọn câu trả lời hay) · build (xếp cụm thành câu) · say (nói lại câu mẫu)
// · talk (tự nói, có thời gian tối thiểu). Chấm "say" bằng chữ máy nhận giọng nói nghe được; máy không có
// nhận giọng nói thì chấm bằng thời lượng ghi âm. EXP/vàng chỉ cộng khi xong cả màn hoặc nộp bài thi.
import { norm } from './utils.js';

/** 7 chặng Speaking theo thứ tự học. Chặng chưa có tệp dữ liệu hiện "Sắp có". */
export const SP_STAGES = [
  { id: 'chunks', n: 1, em: '🔊', name: 'Words & Chunks', vi: 'Nói theo từ và cụm từ hay dùng', file: './data/speaking/path/chunks.json' },
  { id: 'short', n: 2, em: '🧱', name: 'Short Answers', vi: 'Trả lời Part 1 bằng 1 câu đủ ý', file: './data/speaking/path/short.json' },
  { id: 'extend', n: 3, em: '➕', name: 'Extend Your Answer', vi: 'Trả lời + lý do + ví dụ', file: './data/speaking/path/extend.json' },
  { id: 'part1', n: 4, em: '🗂️', name: 'Part 1 Topics', vi: 'Trả lời liền 3 câu cùng chủ đề', file: './data/speaking/path/part1.json' },
  { id: 'part2', n: 5, em: '🃏', name: 'Part 2 Cue Card', vi: 'Lập dàn ý 1 phút, nói liền 1–2 phút', file: './data/speaking/path/part2.json' },
  { id: 'part3', n: 6, em: '💬', name: 'Part 3 Discussion', vi: 'Nêu ý kiến, so sánh, dùng từ nối', file: './data/speaking/path/part3.json' },
  { id: 'mock', n: 7, em: '🎓', name: 'Thi thử Speaking', vi: 'Đủ 3 phần như phòng thi, có giờ', file: './data/speaking/path/mock.json', mock: true },
];

/** Cái gì hiện sẵn theo nấc. Thứ không hiện sẵn nằm sau nút 💡 (mất ★3). */
export const SP_SHOW = {
  model: '👀 Có câu mẫu: nhìn, nghe rồi nói theo.',
  keys: '🔑 Chỉ có từ khoá: tự ghép thành câu rồi nói. Bí thì mở câu mẫu.',
  audio: '🎧 Chỉ nghe: câu mẫu ẩn, nghe rồi nói lại.',
  none: '🎤 Như thi thật: tự nói, không gợi ý sẵn.',
};

const CONTRACT = [
  [/\bi'm\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'],
  [/\bit's\b/g, 'it is'], [/\bthat's\b/g, 'that is'], [/\bthere's\b/g, 'there is'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'],
  [/\bi've\b/g, 'i have'], [/\bwe've\b/g, 'we have'], [/\bi'd\b/g, 'i would'], [/\bi'll\b/g, 'i will'],
  [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bdidn't\b/g, 'did not'], [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'],
  [/\bwasn't\b/g, 'was not'], [/\bhaven't\b/g, 'have not'], [/\blet's\b/g, 'let us'],
];
/** Tách từ để so: chữ thường, bỏ dấu câu, mở rộng dạng viết tắt (máy nhận giọng hay trả "I'm" thay "I am"). */
export function sayTokens(text) {
  let s = norm(text);
  for (const [re, r] of CONTRACT) s = s.replace(re, r);
  return s.replace(/'/g, '').split(' ').filter(Boolean);
}

/** Tỉ lệ từ của câu mẫu có trong câu máy nghe được (mỗi từ chỉ tính 1 lần). */
export function sayMatch(target, heard) {
  const want = sayTokens(target);
  if (!want.length) return { ratio: 0, hit: [] };
  const pool = sayTokens(heard);
  const hit = want.map((w) => {
    const i = pool.indexOf(w);
    if (i < 0) return false;
    pool.splice(i, 1);
    return true;
  });
  return { ratio: hit.filter(Boolean).length / want.length, hit };
}

/** Câu ngắn (≤ 2 từ) phải nghe ra đủ; câu dài hơn cần ≥ 70% số từ. */
export const sayNeed = (target) => (sayTokens(target).length <= 2 ? 1 : 0.7);

/** Chấm 1 lần nói lại: lấy cách nghe tốt nhất trong các phương án máy đưa ra. */
export function checkSay(target, alts = []) {
  let best = { ratio: 0, hit: sayTokens(target).map(() => false), heard: '' };
  for (const a of alts) {
    const m = sayMatch(target, a);
    if (m.ratio > best.ratio) best = { ...m, heard: a };
  }
  return { ok: best.ratio >= sayNeed(target), ...best, need: sayNeed(target) };
}

/** Ghi âm thay nhận giọng nói: cần nói ít nhất chừng này giây (≈ 0,35 giây/từ, tối thiểu 1,5 giây). */
export const recordMinSec = (target) => Math.max(1.5, Math.round(sayTokens(target).length * 0.35 * 10) / 10);

/** Đếm từ của bài tự nói (chữ máy nghe được). */
export const countSpoken = (text) => sayTokens(text).length;

/**
 * Chấm bài tự nói. `heard` = null khi máy không nhận giọng nói (chỉ ghi âm): khi đó chỉ xét thời gian.
 * Trả { ok, reason: 'short' | 'few' | null, words }.
 */
export function checkTalk(step, sec, heard) {
  const words = heard == null ? null : countSpoken(heard);
  if (sec < (step.min || 0)) return { ok: false, reason: 'short', words };
  if (words != null && step.words && words < step.words) return { ok: false, reason: 'few', words };
  return { ok: true, reason: null, words };
}

/** Xếp cụm: cụm bấm tiếp theo có đúng thứ tự không (cụm trùng chữ thì bấm cái nào cũng được). */
export function checkBuild(chunks, placed, value) {
  return { ok: norm(chunks[placed.length]) === norm(value) };
}

/** Trộn thứ tự cụm cho bước xếp câu: cố định theo `seed` để vẽ lại không bị đảo, và không trùng thứ tự đúng. */
export function shuffleChunks(chunks, seed = 1) {
  const idx = chunks.map((_, i) => i);
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 2 ** 32; };
  for (let k = 0; k < 6; k++) {
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (idx.some((v, i) => v !== i)) break;
  }
  return idx;
}

/** Các bước của 1 câu, có sẵn câu mẫu cho bước "say". */
export function stepsForSpeak(item) {
  return (item.steps || []).map((st) => (st.kind === 'say' ? { ...st, text: st.text || item.model } : { ...st }));
}

/** Câu hỏi thi: Part 2 có thẻ đề (`card`), còn lại là câu hỏi + thời gian tối thiểu. */
export function examItems(test) {
  if (Array.isArray(test.items)) return test.items.map((it) => ({ part: 0, ...it }));
  return (test.parts || []).flatMap((p, pi) => (p.card
    ? [{ part: pi, title: p.title, card: p.card, prep: p.prep ?? 60, min: p.min, max: p.max, words: p.words }]
    : p.items.map((it, i) => ({ part: pi, title: i === 0 ? p.title : '', min: p.min, words: p.words, max: p.max, ...it }))));
}

const STEP_KINDS = ['choose', 'build', 'say', 'talk'];

/** Kiểm tra tệp chặng: trả mảng lỗi (rỗng = hợp lệ). */
export function validateSpeakStage(data) {
  const errs = [];
  if (!data || !data.id) return ['thiếu id'];
  const ids = new Set();
  const chkStep = (st, tag, item) => {
    if (!STEP_KINDS.includes(st.kind)) { errs.push(`${tag}: bước lạ "${st.kind}"`); return; }
    if (st.kind === 'choose') {
      if (!Array.isArray(st.options) || st.options.length < 2) errs.push(`${tag}: choose cần ≥ 2 lựa chọn`);
      else if (!(st.answer >= 0 && st.answer < st.options.length)) errs.push(`${tag}: đáp án choose ngoài lựa chọn`);
    }
    if (st.kind === 'build') {
      if (!Array.isArray(st.chunks) || st.chunks.length < 3) errs.push(`${tag}: build cần ≥ 3 cụm`);
      else if (norm(st.chunks.join(' ')) !== norm(item.model)) errs.push(`${tag}: cụm xếp lại không ra câu mẫu`);
    }
    if (st.kind === 'say') {
      const t = st.text || item.model;
      if (!t) errs.push(`${tag}: say thiếu câu`);
      else if (sayTokens(t).length > 30) errs.push(`${tag}: câu nói lại quá dài (> 30 từ)`);
      if (/\d/.test(t || '')) errs.push(`${tag}: câu nói lại có chữ số (máy nhận giọng có thể trả số hoặc chữ)`);
    }
    if (st.kind === 'talk' && !(st.min > 0)) errs.push(`${tag}: talk cần min > 0 giây`);
  };
  if (data.tests) {
    for (const t of data.tests) {
      if (ids.has(t.id)) errs.push(`trùng id ${t.id}`); ids.add(t.id);
      const its = examItems(t);
      if (!its.length) errs.push(`${t.id}: đề rỗng`);
      its.forEach((it, i) => {
        if (it.card) { if (!it.card.topic || !(it.card.bullets || []).length) errs.push(`${t.id}#${i}: thẻ Part 2 thiếu đề hoặc gạch đầu dòng`); }
        else if (!it.q) errs.push(`${t.id}#${i}: thiếu câu hỏi`);
        if (!(it.min > 0)) errs.push(`${t.id}#${i}: thiếu min`);
      });
    }
    return errs;
  }
  if (!Array.isArray(data.levels) || data.levels.length !== 3) errs.push('cần đúng 3 nấc');
  for (const lv of data.levels || []) {
    for (const k of lv.show || []) if (!SP_SHOW[k]) errs.push(`nấc ${lv.level}: show lạ "${k}"`);
    for (const r of lv.rounds || []) {
      if (ids.has(r.id)) errs.push(`trùng id ${r.id}`); ids.add(r.id);
      (r.items || []).forEach((it, i) => {
        const tag = `${r.id}#${i + 1}`;
        if (!it.q) errs.push(`${tag}: thiếu q`);
        if (!it.model) errs.push(`${tag}: thiếu câu mẫu`);
        if (!(it.steps || []).length) errs.push(`${tag}: thiếu bước`);
        (it.steps || []).forEach((st) => chkStep(st, tag, it));
      });
    }
  }
  if (data.exam) {
    const its = examItems(data.exam);
    if (its.length < 3) errs.push('thi chặng cần ≥ 3 câu');
    its.forEach((it, i) => {
      if (!it.q && !it.card) errs.push(`exam#${i + 1}: thiếu câu hỏi`);
      if (it.kind === 'say' && !it.text) errs.push(`exam#${i + 1}: say thiếu câu`);
      if (it.kind !== 'say' && !(it.min > 0)) errs.push(`exam#${i + 1}: thiếu min`);
    });
  }
  return errs;
}
