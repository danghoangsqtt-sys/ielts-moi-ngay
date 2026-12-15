// Lõi 🎧 Nghe từ gốc (Phase 30A · v3.1.0): hàm thuần, không đụng DOM, kiểm thử bằng Node.
// Bài nghe = `lines` [{ who, g: 'f' | 'm', text, say? }]: `text` là chữ hiện ở lời bài, `say` (nếu có) là cách máy đọc
// (đọc số điện thoại, đánh vần tên), phải có cùng số câu với `text` để nghe lại được đúng từng câu.
// Chấm câu hỏi dùng lại lõi Đọc từ gốc (js/rp-core.js): mỗi dòng thoại được xem như 1 đoạn để tìm câu bằng chứng.
import { norm } from './utils.js';
import { splitSentences } from './match-core.js';
import { validateStage, examSections } from './rp-core.js';

/** 7 chặng Listening theo thứ tự học. Chặng chưa có tệp dữ liệu hiện "Sắp có". */
export const LP_STAGES = [
  { id: 'numbers', n: 1, em: '🔢', name: 'Numbers & Spelling', vi: 'Nghe số, ngày giờ, giá tiền, đánh vần tên', file: './data/listening/path/numbers.json' },
  { id: 'form', n: 2, em: '📝', name: 'Form Completion', vi: 'Điền phiếu khi nghe gọi điện', file: './data/listening/path/form.json' },
  { id: 'mcq', n: 3, em: '🔘', name: 'Multiple Choice', vi: 'Chọn đáp án, tránh bẫy đổi ý', file: './data/listening/path/mcq.json' },
  { id: 'matching', n: 4, em: '🔗', name: 'Matching', vi: 'Nối người, nơi với đặc điểm', file: './data/listening/path/matching.json' },
  { id: 'map', n: 5, em: '🗺️', name: 'Map / Plan Labelling', vi: 'Nghe chỉ đường, tìm vị trí trên sơ đồ', file: './data/listening/path/map.json' },
  { id: 'notes', n: 6, em: '🗒️', name: 'Note & Sentence Completion', vi: 'Ghi chú bài giảng, hoàn thành câu, trả lời ngắn', file: './data/listening/path/notes.json' },
  { id: 'mock', n: 7, em: '🎓', name: 'Thi thử Listening', vi: '4 phần như đề thật, mỗi phần nghe 1 lần', file: './data/listening/path/mock.json', mock: true },
];

/** Cách hiện lời bài theo nấc: show = hiện sẵn · after = ẩn, trả lời xong mở để chạm câu · real = như đề thật. */
export const LP_MODES = {
  show: 'Nghe có lời: lời bài hiện sẵn để bạn vừa nghe vừa nhìn.',
  after: 'Lời bài ẩn: nghe và trả lời trước, sau đó mở lời bài và chạm câu chứa đáp án.',
  real: 'Như đề thật: chỉ nghe, lời bài hiện sau khi trả lời.',
};

/** Mỗi dòng thoại thành 1 "đoạn" để dùng chung hàm tìm câu bằng chứng của Đọc từ gốc. */
export const linesAsParagraphs = (lines = []) => lines.map((l) => ({ letter: '', text: l.text }));

/** Các câu của lời bài kèm dòng và vị trí: để hiện lời bài và nghe lại đúng 1 câu. */
export function transcriptSentences(lines = []) {
  return lines.flatMap((l, li) => splitSentences(l.text).map((text, si) => ({ li, si, who: l.who, g: l.g, text })));
}

/** Lời để máy đọc: dùng `say` nếu có, giữ người nói và giọng nam/nữ. */
export const spokenLines = (lines = []) => lines.map((l) => ({ who: l.who, g: l.g, text: l.say || l.text }));

/** Câu máy cần đọc khi nghe lại câu `sentence` (câu ở dạng chữ hiện): lấy câu cùng vị trí trong `say`. */
export function sayFor(lines = [], sentence) {
  for (const l of lines) {
    const shown = splitSentences(l.text);
    const i = shown.findIndex((s) => norm(s) === norm(sentence));
    if (i < 0) continue;
    const spoken = l.say ? splitSentences(l.say) : shown;
    return { who: l.who, g: l.g, text: spoken[i] || shown[i] };
  }
  return { who: '', g: '', text: sentence };
}

/** Lời bài có hiện không: nấc `show` luôn hiện; `after` hiện ở bước chạm câu; mọi nấc hiện khi xong câu hoặc khi người học mở xem. */
export function transcriptVisible(mode, s, step) {
  if (mode === 'show') return true;
  if (s?.done || s?.peek) return true;
  return mode === 'after' && step?.kind === 'tapSentence';
}

/** Các phần nghe của 1 đề: `exam.parts` [{ title, scene, lines, map?, sections }] hoặc cả đề là 1 phần. */
export function examParts(exam) {
  if (Array.isArray(exam?.parts) && exam.parts.length) return exam.parts;
  return [{ title: '', scene: exam?.scene, lines: exam?.lines || [], map: exam?.map, sections: examSections(exam) }];
}

/** Đề nghe → dạng đề Đọc (gộp mọi phần) để dùng lại chấm điểm, đánh số câu và thống kê dạng sai. */
export function flatExam(exam) {
  const parts = examParts(exam);
  return {
    ...exam,
    paragraphs: parts.flatMap((p) => linesAsParagraphs(p.lines)),
    sections: parts.flatMap((p, pi) => (p.sections || []).map((s) => ({ ...s, part: pi }))),
  };
}

/** Số lần được nghe mỗi phần: thi chặng 2 lần, đề thi thử 1 lần như thi thật. */
export const playsAllowed = (exam, mock) => exam?.plays || (mock ? 1 : 2);

/** Kiểm tra sơ đồ (chặng Map): khung, các ô có toạ độ trong khung, chữ cái không trùng. Trả mảng lỗi. */
export function validateMap(map, tag = 'map') {
  const errs = [];
  if (!map) return errs;
  if (!(map.w > 0 && map.h > 0)) errs.push(`${tag}: sơ đồ thiếu kích thước`);
  const keys = new Set();
  for (const s of map.shapes || []) {
    if (![s.x, s.y, s.w, s.h].every((n) => typeof n === 'number')) { errs.push(`${tag}: ô thiếu toạ độ`); continue; }
    if (s.x < 0 || s.y < 0 || s.x + s.w > map.w || s.y + s.h > map.h) errs.push(`${tag}: ô "${s.key || s.label}" ra ngoài sơ đồ`);
    if (s.key) { if (keys.has(s.key)) errs.push(`${tag}: trùng chữ ${s.key}`); keys.add(s.key); }
  }
  return errs;
}
export const mapKeys = (map) => (map?.shapes || []).filter((s) => s.key).map((s) => s.key);

/** Kiểm tra dữ liệu 1 chặng nghe: lời bài, chế độ lời theo nấc, sơ đồ, rồi luật chung của Đọc từ gốc. */
export function validateListenStage(data) {
  const errs = [];
  const checkLines = (tag, lines) => {
    if (!Array.isArray(lines) || !lines.length) { errs.push(`${tag}: thiếu lời bài`); return; }
    lines.forEach((l, i) => {
      if (!l.who || !l.text) errs.push(`${tag}: dòng ${i + 1} thiếu người nói hoặc lời`);
      if (l.g && !['f', 'm'].includes(l.g)) errs.push(`${tag}: dòng ${i + 1} giọng "${l.g}" không hợp lệ`);
      if (l.say && splitSentences(l.say).length !== splitSentences(l.text).length) errs.push(`${tag}: dòng ${i + 1} "say" phải có cùng số câu với "text"`);
    });
  };
  const checkMapAnswers = (tag, map, items, sec) => {
    if (!map) return;
    errs.push(...validateMap(map, tag));
    const keys = mapKeys(map);
    for (const it of items || []) {
      const opts = it.options || sec?.options;
      if (sec && opts && !opts.every((o) => keys.includes(o.key))) errs.push(`${tag}: lựa chọn không có trên sơ đồ`);
    }
  };
  for (const lv of data?.levels || []) {
    if (!LP_MODES[lv.transcript]) errs.push(`nấc ${lv.level}: "transcript" phải là show / after / real`);
    for (const r of lv.rounds || []) {
      checkLines(r.id, r.lines);
      if (r.map) errs.push(...validateMap(r.map, r.id));
    }
  }
  const exams = data?.tests || (data?.exam ? [data.exam] : []);
  exams.forEach((ex, k) => examParts(ex).forEach((p, pi) => {
    const tag = `exam${k + 1}.p${pi + 1}`;
    checkLines(tag, p.lines);
    (p.sections || []).forEach((sec) => checkMapAnswers(tag, p.map, sec.items, sec));
  }));
  const conv = {
    ...data,
    levels: (data?.levels || []).map((lv) => ({ ...lv, rounds: (lv.rounds || []).map((r) => ({ ...r, paragraphs: linesAsParagraphs(r.lines) })) })),
    tests: data?.tests ? data.tests.map(flatExam) : undefined,
    exam: data?.exam ? flatExam(data.exam) : undefined,
  };
  errs.push(...validateStage(conv));
  return errs;
}
