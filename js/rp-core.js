// Lõi 📖 Đọc từ gốc (Phase 29A · v2.3.0): hàm thuần, không đụng DOM, kiểm thử bằng Node.
// Mỗi câu hỏi là chuỗi bước: choose (bấm 1 lựa chọn) · tapWord (chạm từ) · tapSentence (chạm câu) · typeIn (tự gõ).
// Sao dùng chung `clueStars` của Matching từ gốc: ★1 bước đầu đúng ngay, ★2 bước cuối đúng ngay, ★3 không gợi ý.
import { norm } from './utils.js';
import { splitSentences, isEvidenceWord, isEvidenceSentence } from './match-core.js';

/** 8 chặng theo thứ tự người học chọn. `file` null = chưa có dữ liệu ("Sắp có"); chặng 5 dùng Matching từ gốc. */
export const STAGES = [
  { id: 'gap', n: 1, em: '✏️', name: 'Gap Filling', vi: 'Điền từ vào chỗ trống', file: './data/reading/path/gap-fill.json' },
  { id: 'headings', n: 2, em: '🏷️', name: 'Matching Headings', vi: 'Nối tiêu đề với đoạn', file: './data/reading/path/headings.json' },
  { id: 'features', n: 3, em: '👥', name: 'Matching Features', vi: 'Ai nói gì', file: './data/reading/path/features.json' },
  { id: 'tfng', n: 4, em: '⚖️', name: 'True / False / Not Given', vi: 'Đúng, sai hay không nói', file: './data/reading/path/tfng.json' },
  { id: 'matchinfo', n: 5, em: '🧩', name: 'Matching Information', vi: 'Thông tin nằm ở đoạn nào', file: 'match-ladder', exam: './data/reading/path/matchinfo-exam.json' },
  { id: 'mcq', n: 6, em: '🔘', name: 'Multiple Choice (1 đáp án)', vi: 'Chọn 1 đáp án đúng', file: './data/reading/path/mcq.json' },
  { id: 'others', n: 7, em: '🧰', name: 'Các dạng còn lại', vi: 'Chọn 2 đáp án · nối nửa câu · trả lời ngắn', file: './data/reading/path/others.json' },
  { id: 'mock', n: 8, em: '🎓', name: 'Đề tổng hợp', vi: 'Trộn nhiều dạng, có hẹn giờ', file: './data/reading/path/mock.json', mock: true },
];

export const POS = {
  noun: { vi: 'Danh từ', tip: 'thường đứng sau a / the / tính từ, hoặc trước động từ' },
  verb: { vi: 'Động từ', tip: 'thường đứng sau chủ ngữ, sau can / to / will' },
  adj: { vi: 'Tính từ', tip: 'thường đứng trước danh từ, sau is / are / more' },
  number: { vi: 'Số', tip: 'đi với đơn vị: năm, giờ, kg, người…' },
};
export const POS_KEYS = Object.keys(POS);
export const PASS_RATIO = 0.6;

/** Các bước của 1 câu hỏi. Có `item.steps` thì dùng luôn; không thì sinh theo kiểu nấc. */
export function stepsFor(level, item, mode = 'gap') {
  if (Array.isArray(item.steps) && item.steps.length) return item.steps;
  if (mode === 'gap') {
    if (level === 1) return [{ kind: 'choose', options: item.options, answer: item.options.indexOf(item.answer) }];
    if (level === 2) return [{ kind: 'choose', ask: 'pos', options: POS_KEYS.map((k) => POS[k].vi), answer: POS_KEYS.indexOf(item.pos) }, { kind: 'tapWord' }];
    return [{ kind: 'typeIn', maxWords: item.maxWords || 2, allowNumber: true }];
  }
  return [];
}

const isNum = (w) => /^\d[\d,.]*$/.test(w);
const stripArticle = (s) => norm(s).replace(/^(a|an|the) /, '');

/** Đếm từ theo luật IELTS "NO MORE THAN N WORDS AND/OR A NUMBER": con số không tính là từ. */
export function countWords(text, allowNumber = true) {
  const parts = String(text || '').trim().split(/\s+/).filter(Boolean);
  return parts.filter((w) => !(allowNumber && isNum(w))).length;
}

function lev(a, b) {
  const m = a.length; const n = b.length;
  if (Math.abs(m - n) > 2) return 9;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/**
 * Chấm câu tự gõ. Trả { ok, reason }: reason = 'empty' | 'tooMany' | 'spelling' | 'wrong'.
 * Bỏ qua hoa thường, dấu câu, mạo từ a/an/the đứng đầu; `accept[]` là các cách viết khác được chấp nhận.
 */
export function checkTypeIn(item, input, step = {}) {
  const raw = String(input || '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  const max = step.maxWords || item.maxWords || 2;
  if (countWords(raw, step.allowNumber !== false) > max) return { ok: false, reason: 'tooMany', max };
  const got = stripArticle(raw).replace(/\s/g, '');
  const goods = [item.answer, ...(item.accept || [])].map((a) => stripArticle(a).replace(/\s/g, ''));
  if (goods.includes(got)) return { ok: true };
  if (got.length >= 4 && goods.some((g) => lev(got, g) <= 2)) return { ok: false, reason: 'spelling' };
  return { ok: false, reason: 'wrong' };
}

/**
 * Chuẩn hoá 1 bước theo màn: `options` có thể là "@khoá" trỏ tới danh sách dùng chung của màn
 * (vd "@headings", "@people", "@options"); `answer` có thể là chỉ số hoặc chính chữ của lựa chọn.
 */
export function resolveStep(step, round = {}) {
  const st = { ...step };
  if (typeof st.options === 'string' && st.options.startsWith('@')) st.options = round[st.options.slice(1)] || [];
  const idx = (a) => (typeof a === 'number' ? a : (st.options || []).findIndex((o) => norm(o) === norm(a)));
  if (st.answer != null && st.kind !== 'tapWord') st.answer = idx(st.answer);
  if (Array.isArray(st.answers)) st.answers = st.answers.map(idx);
  return st;
}

/**
 * Chấm 1 bước. `value`: chỉ số (choose, eliminate, pickAll), từ (tapWord), câu (tapSentence), chữ gõ (typeIn).
 * eliminate = gạch 1 lựa chọn sai (gạch nhầm đáp án đúng là sai); pickAll = chọn lần lượt mọi đáp án đúng.
 */
export function checkStep(step, item, value) {
  switch (step.kind) {
    case 'choose': return { ok: Number(value) === step.answer };
    case 'eliminate': return { ok: Number(value) !== step.answer && Number(value) >= 0 };
    case 'pickAll': return { ok: (step.answers || []).includes(Number(value)) };
    case 'tapWord': return { ok: isEvidenceWord({ keyPair: [null, step.answer || item.answer] }, value) };
    case 'tapSentence': return { ok: isEvidenceSentence(item, value) };
    case 'typeIn': return checkTypeIn(item, value, step);
    default: return { ok: false, reason: 'unknown' };
  }
}

/** Câu điền: thay "___" bằng đáp án (để hiện lại câu hoàn chỉnh sau khi làm xong). */
export function fillPrompt(prompt, answer) { return String(prompt).replace('___', answer); }

/** Điểm thi chặng: số câu đúng / tổng, đạt khi ≥ 60%. */
export function examScore(results) {
  const total = results.length;
  const correct = results.filter((r) => r?.ok).length;
  const pct = total ? correct / total : 0;
  return { correct, total, pct, passed: pct >= PASS_RATIO };
}

/** Thưởng thi chặng: lần đầu đạt thưởng lớn; thi lại hay chưa đạt thưởng nhỏ. Chỉ gọi khi đã nộp bài. */
export function examReward(score, firstPass) {
  if (firstPass) return { exp: 10 + Math.round(score.pct * 10), gold: 10 + Math.round(score.pct * 10) };
  return { exp: 3 + Math.round(score.pct * 3), gold: 2 + Math.round(score.pct * 2) };
}

/** Ghi kết quả thi (thuần): giữ điểm cao nhất; `passed[stage]` chỉ ghi khi đạt. */
export function applyExam(prog, stageId, score, now = Date.now()) {
  const p = { done: {}, passed: {}, exams: {}, ...(prog || {}) };
  p.exams = { ...(p.exams || {}) };
  p.passed = { ...(p.passed || {}) };
  const old = p.exams[stageId];
  p.exams[stageId] = { best: Math.max(score.correct, old?.best || 0), total: score.total, plays: (old?.plays || 0) + 1, at: now };
  if (score.passed && !p.passed[stageId]) p.passed[stageId] = { score: score.correct, total: score.total, at: now };
  return p;
}

/**
 * Trạng thái 8 chặng cho bản đồ. `rounds[stageId]` = mảng id màn của chặng (đã tải); `done` gộp
 * tiến độ readPath + matchLadder. Chặng "tiếp theo" = chặng có dữ liệu đầu tiên chưa đạt thi chặng.
 */
export function stageStatus(rounds, done = {}, passed = {}, stages = STAGES) {
  const list = stages.map((s) => {
    const ids = rounds[s.id] || [];
    const has = !!s.file && ids.length > 0;
    return { ...s, has, total: ids.length, done: ids.filter((id) => done[id]).length, passed: !!passed[s.id] };
  });
  const next = list.find((s) => s.has && !s.passed) || null;
  for (const s of list) {
    s.isNext = !!next && s.id === next.id;
    s.recommend = !!next && s.has && !s.passed && s.n > next.n ? next : null;
  }
  return { list, next };
}

/** Kiểm tra dữ liệu 1 chặng Gap Filling: trả mảng lỗi (rỗng là hợp lệ). */
export function validateGapStage(data) {
  const errs = [];
  const ids = new Set();
  const checkItem = (tag, it, paras, level) => {
    if ((String(it.prompt).match(/___/g) || []).length !== 1) errs.push(`${tag}: câu hỏi phải có đúng 1 chỗ trống ___`);
    const sents = paras.flatMap((p) => splitSentences(p.text));
    if (!sents.some((s) => isEvidenceSentence(it, s))) errs.push(`${tag}: câu bằng chứng không nằm trọn 1 câu của bài`);
    if (!norm(it.evidence).includes(norm(it.answer))) errs.push(`${tag}: đáp án "${it.answer}" không có trong câu bằng chứng`);
    if (!it.keyPair || it.keyPair.length !== 2) errs.push(`${tag}: thiếu keyPair`);
    else {
      if (!norm(it.prompt).includes(norm(it.keyPair[0]))) errs.push(`${tag}: "${it.keyPair[0]}" không có trong câu hỏi`);
      if (!norm(it.evidence).includes(norm(it.keyPair[1]))) errs.push(`${tag}: "${it.keyPair[1]}" không có trong câu bằng chứng`);
    }
    if (!it.explain) errs.push(`${tag}: thiếu lời giải`);
    if (level === 1) {
      if (!Array.isArray(it.options) || it.options.length !== 4) errs.push(`${tag}: nấc 1 cần đúng 4 lựa chọn`);
      else if (!it.options.includes(it.answer)) errs.push(`${tag}: lựa chọn không có đáp án`);
      else if (new Set(it.options.map(norm)).size !== 4) errs.push(`${tag}: lựa chọn bị trùng`);
    }
    if (level === 2 && !POS[it.pos]) errs.push(`${tag}: nấc 2 cần "pos" hợp lệ`);
    if (level >= 3 && countWords(it.answer) > (it.maxWords || 2)) errs.push(`${tag}: đáp án quá ${it.maxWords || 2} từ`);
    if (level >= 3 && !checkTypeIn(it, it.answer).ok) errs.push(`${tag}: đáp án tự chấm không qua`);
  };
  for (const lv of data?.levels || []) {
    for (const r of lv.rounds || []) {
      if (ids.has(r.id)) errs.push(`${r.id}: trùng id`);
      ids.add(r.id);
      (r.items || []).forEach((it, i) => checkItem(`${r.id}#${i + 1}`, it, r.paragraphs, lv.level));
    }
  }
  const ex = data?.exam;
  if (!ex?.items?.length) errs.push('thiếu thi chặng');
  else ex.items.forEach((it, i) => checkItem(`exam#${i + 1}`, it, ex.paragraphs, 3));
  return errs;
}

/* ---------------- Thi chặng nhiều dạng (Phase 29B+) ---------------- */

/** Các phần của 1 đề: `exam.sections` nếu có, không thì cả đề là 1 phần (kiểu Gap Filling cũ). */
export function examSections(exam) {
  if (Array.isArray(exam?.sections) && exam.sections.length) return exam.sections;
  return [{ instruction: exam?.instruction, notesTitle: exam?.notesTitle, items: exam?.items || [], maxWords: exam?.maxWords }];
}

/** Lựa chọn của 1 câu thi: riêng câu (MCQ) hoặc dùng chung cả phần (tiêu đề, người, TRUE/FALSE/NOT GIVEN). */
export const examOptions = (it, sec) => it.options || sec.options || null;

/** Kiểu câu thi: typeIn (gõ) · choose (chọn 1) · pickTwo (chọn 2, tính 2 điểm). */
export function examKind(it, sec = {}) {
  if (it.kind) return it.kind;
  if (Array.isArray(it.answers)) return 'pickTwo';
  return examOptions(it, sec) ? 'choose' : 'typeIn';
}

/** Số điểm (số câu đánh số) của 1 câu thi. */
export const examMarks = (it, sec) => (examKind(it, sec) === 'pickTwo' ? it.answers.length : 1);

/**
 * Chấm 1 câu thi, trả mảng kết quả (1 phần tử mỗi điểm). Lựa chọn so bằng `key` (i, ii, A, TRUE…).
 * pickTwo: mỗi đáp án đúng được chọn là 1 điểm; chọn quá số đáp án thì các điểm thừa bị trừ.
 */
export function gradeExamItem(it, sec, value) {
  const kind = examKind(it, sec);
  if (kind === 'typeIn') return [checkTypeIn(it, value, { maxWords: it.maxWords || sec.maxWords || 2, allowNumber: true })];
  if (kind === 'choose') return [{ ok: !!value && norm(value) === norm(it.answer), reason: value ? 'wrong' : 'empty' }];
  const got = (Array.isArray(value) ? value : []).map(norm);
  const extra = Math.max(0, got.length - it.answers.length);
  const hits = it.answers.map((a) => got.includes(norm(a)));
  for (let i = hits.length - 1, n = extra; i >= 0 && n > 0; i--) if (hits[i]) { hits[i] = false; n--; }
  return hits.map((ok) => ({ ok, reason: ok ? '' : got.length ? 'wrong' : 'empty' }));
}

/** Đếm câu sai theo dạng (trường `type` của mỗi phần) cho bảng "Dạng bạn hay sai" của đề tổng hợp. */
export function weakTypes(sections, resultsBySection) {
  const out = {};
  sections.forEach((sec, i) => {
    const t = sec.type || 'other';
    const rs = (resultsBySection[i] || []).flat();
    out[t] = out[t] || { wrong: 0, total: 0 };
    out[t].total += rs.length;
    out[t].wrong += rs.filter((r) => !r.ok).length;
  });
  return out;
}

/** Gộp thống kê dạng sai qua nhiều lần làm đề (thuần). */
export function mergeWeak(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = { wrong: (out[k]?.wrong || 0) + v.wrong, total: (out[k]?.total || 0) + v.total };
  return out;
}

/** Kiểm tra dữ liệu 1 chặng bất kỳ (chặng 2–8): trả mảng lỗi (rỗng là hợp lệ). */
export function validateStage(data) {
  const errs = [];
  const ids = new Set();
  const sentsOf = (paras) => paras.flatMap((p) => splitSentences(p.text));
  const base = (tag, it, paras) => {
    if (it.evidence && !sentsOf(paras).some((s) => isEvidenceSentence(it, s))) errs.push(`${tag}: câu bằng chứng không nằm trọn 1 câu của bài`);
    if (!it.explain) errs.push(`${tag}: thiếu lời giải`);
    if (it.keyPair) {
      if (it.keyPair.length !== 2) errs.push(`${tag}: keyPair cần 2 phần`);
      else if (it.evidence && !norm(it.evidence).includes(norm(it.keyPair[1]))) errs.push(`${tag}: "${it.keyPair[1]}" không có trong câu bằng chứng`);
    }
  };
  for (const lv of data?.levels || []) {
    for (const r of lv.rounds || []) {
      if (ids.has(r.id)) errs.push(`${r.id}: trùng id`);
      ids.add(r.id);
      if (!(r.items || []).length) errs.push(`${r.id}: không có câu hỏi`);
      (r.items || []).forEach((it, i) => {
        const tag = `${r.id}#${i + 1}`;
        base(tag, it, r.paragraphs);
        const steps = it.steps || [];
        if (!steps.length) errs.push(`${tag}: thiếu bước`);
        for (const raw of steps) {
          const st = resolveStep(raw, r);
          if (!['choose', 'eliminate', 'pickAll', 'tapWord', 'tapSentence', 'typeIn'].includes(st.kind)) errs.push(`${tag}: bước "${st.kind}" không có`);
          if (['choose', 'eliminate', 'pickAll'].includes(st.kind)) {
            if (!Array.isArray(st.options) || st.options.length < 2) errs.push(`${tag}: thiếu lựa chọn`);
            else if (new Set(st.options.map(norm)).size !== st.options.length) errs.push(`${tag}: lựa chọn bị trùng`);
          }
          if (st.kind === 'choose' && !(st.answer >= 0)) errs.push(`${tag}: đáp án không có trong lựa chọn`);
          if (st.kind === 'eliminate' && (!(st.answer >= 0) || !(st.count >= 1) || st.count > st.options.length - 1)) errs.push(`${tag}: bước loại trừ sai`);
          if (st.kind === 'pickAll' && (!st.answers?.length || st.answers.some((a) => !(a >= 0)))) errs.push(`${tag}: đáp án chọn nhiều sai`);
          if (st.kind === 'tapSentence' && !it.evidence) errs.push(`${tag}: chạm câu nhưng thiếu evidence`);
          if (st.kind === 'typeIn' && !checkTypeIn(it, it.answer, st).ok) errs.push(`${tag}: đáp án tự gõ không qua luật số từ`);
        }
      });
    }
  }
  const exams = data?.tests || (data?.exam ? [data.exam] : []);
  if (!exams.length) errs.push('thiếu thi chặng');
  exams.forEach((ex, k) => {
    const paras = ex.paragraphs || [];
    examSections(ex).forEach((sec, si) => (sec.items || []).forEach((it, i) => {
      const tag = `exam${k + 1}.${si + 1}#${i + 1}`;
      base(tag, it, paras);
      const kind = examKind(it, sec);
      const keys = (examOptions(it, sec) || []).map((o) => norm(o.key));
      if (kind === 'choose' && !keys.includes(norm(it.answer))) errs.push(`${tag}: đáp án "${it.answer}" không có trong lựa chọn`);
      if (kind === 'pickTwo' && it.answers.some((a) => !keys.includes(norm(a)))) errs.push(`${tag}: đáp án chọn 2 không có trong lựa chọn`);
      if (kind === 'typeIn' && !checkTypeIn(it, it.answer, { maxWords: it.maxWords || sec.maxWords || 2 }).ok) errs.push(`${tag}: đáp án tự gõ không qua luật số từ`);
    }));
  });
  return errs;
}
