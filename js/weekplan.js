// Kiểm tra, chuẩn hoá và chạy kế hoạch tuần từ Claude (Phase 4 · Task 4.1).
// Không cho JSON đặt số EXP/vàng tuỳ ý; thưởng lấy cố định từ WEEKLY_REWARD và nhiệm vụ chỉ tự tick từ nhật ký học thật.
import { STATS, DIFF, WEEKLY_REWARD, WEEKLY_METRICS } from './balance.js';
import { dstr, sod, DAY, parseDay } from './utils.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function mondayOf(input = Date.now()) {
  let ts;
  if (typeof input === 'string') {
    if (!DATE_RE.test(input)) return null;
    ts = parseDay(input);
    const check = dstr(ts);
    if (check !== input) return null; // loại ngày không có thật như 2026-02-31
  } else {
    ts = sod(input);
  }
  const d = new Date(ts);
  const mon = ts - ((d.getDay() + 6) % 7) * DAY;
  return dstr(mon + 12 * 3600e3);
}

export function sundayOf(mondayStr) {
  const ts = parseDay(mondayStr);
  return dstr(ts + 6 * DAY + 12 * 3600e3);
}

export function isWeekPlanJson(obj) {
  return !!(
    obj && typeof obj === 'object' && !Array.isArray(obj)
    && ('week' in obj) && !('backup' in obj) && !('cards' in obj) && !('lesson' in obj)
  );
}

// ---------- Phase 22.4: bảng alias để tự sửa lỗi phổ biến của AI ngoài ----------
const stripVN = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().trim().replace(/[\s\-]+/g, '_');

const DIFF_ALIAS = {
  de: 'de', easy: 'de', simple: 'de', light: 'de', low: 'de', '1': 'de',
  vua: 'vua', medium: 'vua', normal: 'vua', moderate: 'vua', mid: 'vua', average: 'vua', trung_binh: 'vua', '2': 'vua',
  kho: 'kho', hard: 'kho', difficult: 'kho', high: 'kho', '3': 'kho',
  tt: 'tt', thu_thach: 'tt', challenge: 'tt', challenging: 'tt', extreme: 'tt', very_hard: 'tt', expert: 'tt', '4': 'tt',
};

const METRIC_ALIAS = {
  day: 'days', study_days: 'days', days_studied: 'days', streak: 'days', ngay: 'days', ngay_hoc: 'days',
  review: 'reviews', flashcard: 'reviews', flashcards: 'reviews', cards: 'reviews', srs: 'reviews', vocab_reviews: 'reviews', on_the: 'reviews', vocab: 'reviews', vocabulary: 'reviews',
  game: 'games', minigames: 'games', mini_games: 'games', play: 'games',
  grammar_questions: 'grammar', grammar_items: 'grammar', ngu_phap: 'grammar',
  listen: 'listening', listening_tests: 'listening', listening_lessons: 'listening', nghe: 'listening',
  read: 'reading', reading_tests: 'reading', reading_passages: 'reading', doc: 'reading',
  listening_reading: 'lr', reading_listening: 'lr', lr_lessons: 'lr',
  speaking: 'speak', speaking_practice: 'speak', talk: 'speak', noi: 'speak',
  writing_words: 'words', write_words: 'words', words_written: 'words', writing: 'words', write: 'words', essay_words: 'words', viet: 'words',
  pronunciation: 'pron', pronounce: 'pron', phat_am: 'pron',
  ipa_quiz: 'ipa', ipa_practice: 'ipa', phonetics: 'ipa',
  bosses: 'boss', boss_fights: 'boss', boss_kills: 'boss',
  all_quests: 'allq', daily_quests: 'allq', quests_done: 'allq',
};

const SKILL_ALIAS = {
  vocabulary: 'voc', vocab: 'voc', tu_vung: 'voc',
  grammar: 'gra', ngu_phap: 'gra',
  listening: 'lis', listen: 'lis', nghe: 'lis',
  reading: 'rea', read: 'rea', doc: 'rea',
  speaking: 'spe', speak: 'spe', noi: 'spe', spk: 'spe',
  writing: 'wri', write: 'wri', viet: 'wri',
  pronunciation: 'pro', pron: 'pro', phat_am: 'pro',
};

export function normDiff(v) {
  if (v === undefined || v === null || v === '') return 'vua';
  const k = stripVN(v);
  return DIFF_ALIAS[k] || null;
}
export function normMetric(v) {
  const raw = String(v || '').trim();
  if (WEEKLY_METRICS[raw]) return raw;
  const k = stripVN(raw);
  if (WEEKLY_METRICS[k]) return k;
  return METRIC_ALIAS[k] || null;
}
export function normSkill(v) {
  const raw = String(v || '').trim();
  if (STATS.includes(raw) || raw === 'all') return raw;
  const k = stripVN(raw);
  if (STATS.includes(k)) return k;
  return SKILL_ALIAS[k] || null;
}

// "Complete IELTS · Unit 3: Getting from A to B" → 3
const UNIT_RE = /unit\s*(\d{1,2})/i;

/**
 * Kiểm tra + tự sửa kế hoạch tuần. Thu thập TẤT CẢ lỗi một lần (không dừng ở lỗi đầu tiên).
 * @returns {{ok:boolean, error?:string, errors:string[], fixes:string[], warnings:string[], plan?:object, lessons:object[], unitRefs:number[]}}
 */
export function validateWeekPlan(raw) {
  const errors = [];
  const fixes = [];
  const warnings = [];
  const fail = () => ({ ok: false, error: errors.join(' · '), errors, fixes, warnings, lessons: [], unitRefs: [] });

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push('Kế hoạch tuần phải là một đối tượng JSON { ... }.');
    return fail();
  }

  // week: thiếu/sai → tự dùng thứ Hai tuần này
  let weekStr = null;
  const wk = typeof raw.week === 'string' ? raw.week.trim() : '';
  if (wk === 'current') weekStr = mondayOf(Date.now());
  else if (wk) weekStr = mondayOf(wk);
  if (!weekStr) {
    weekStr = mondayOf(Date.now());
    fixes.push(`"week" ${wk ? `không hợp lệ ("${wk}")` : 'bị thiếu'} → tự dùng thứ Hai tuần này ${weekStr}.`);
  } else if (wk && wk !== weekStr && wk !== 'current') {
    fixes.push(`"week" ${wk} → chuẩn hoá về thứ Hai ${weekStr}.`);
  }
  const weekEnd = sundayOf(weekStr);

  // focus[]
  let focus = [];
  if (raw.focus !== undefined) {
    const arr = Array.isArray(raw.focus) ? raw.focus : (typeof raw.focus === 'string' ? raw.focus.split(/[,;\s]+/).filter(Boolean) : null);
    if (!arr) errors.push(`"focus" phải là mảng mã kỹ năng (${STATS.join(', ')}).`);
    else {
      for (const sk of arr) {
        const n = normSkill(sk);
        if (!n || n === 'all') { errors.push(`Kỹ năng trọng tâm "${sk}" không hợp lệ (chỉ nhận: ${STATS.join(', ')}).`); continue; }
        if (n !== sk) fixes.push(`focus "${sk}" → "${n}".`);
        if (!focus.includes(n)) focus.push(n);
      }
      if (focus.length > 3) { warnings.push(`"focus" có ${focus.length} kỹ năng → chỉ giữ 3 kỹ năng đầu.`); focus = focus.slice(0, 3); }
    }
  }

  // quests[]
  const quests = [];
  if (raw.quests !== undefined) {
    if (!Array.isArray(raw.quests)) errors.push('"quests" phải là một mảng nhiệm vụ.');
    else {
      let list = raw.quests;
      if (list.length > 8) { warnings.push(`Có ${list.length} nhiệm vụ → chỉ giữ 8 nhiệm vụ đầu.`); list = list.slice(0, 8); }
      list.forEach((q, i) => {
        const tag = `Nhiệm vụ #${i + 1}`;
        if (!q || typeof q !== 'object' || Array.isArray(q)) { errors.push(`${tag} phải là đối tượng { title, metric, need, d }.`); return; }
        const title = String(q.title ?? q.t ?? q.name ?? '').trim().slice(0, 120);
        const rawMetric = q.metric ?? q.type ?? q.kind;
        const metric = normMetric(rawMetric);
        let qOk = true;
        if (!metric) {
          errors.push(`${tag} dùng chỉ số "${rawMetric ?? ''}" không hợp lệ (chỉ nhận: ${Object.keys(WEEKLY_METRICS).join(', ')}).`);
          qOk = false;
        } else if (metric !== rawMetric) fixes.push(`${tag}: metric "${rawMetric}" → "${metric}".`);
        const spec = metric ? WEEKLY_METRICS[metric] : null;
        let need = Number(q.need ?? q.target ?? q.goal ?? q.count);
        if (!Number.isFinite(need) || need < 1) {
          errors.push(`${tag} có "need" không hợp lệ (cần số nguyên ≥ 1).`);
          qOk = false;
        } else {
          if (!Number.isInteger(need)) { const r = Math.round(need); fixes.push(`${tag}: need ${need} → ${r}.`); need = r; }
          if (spec && need > spec.max) { fixes.push(`${tag}: need ${need} vượt trần → ${spec.max}.`); need = spec.max; }
        }
        const rawD = q.d ?? q.difficulty ?? q.level;
        const d = normDiff(rawD);
        if (!d) { errors.push(`${tag} có độ khó "d" = "${rawD}" không hợp lệ (chỉ nhận: de, vua, kho, tt).`); qOk = false; }
        else if (rawD !== undefined && rawD !== d) fixes.push(`${tag}: d "${rawD}" → "${d}".`);
        let sk = spec ? spec.sk : 'all';
        if (q.sk !== undefined) {
          const n = normSkill(q.sk);
          if (n) { sk = n; if (n !== q.sk) fixes.push(`${tag}: sk "${q.sk}" → "${n}".`); }
          else warnings.push(`${tag}: bỏ qua "sk" = "${q.sk}" không hợp lệ (dùng mặc định theo metric).`);
        }
        if (!qOk) return;
        const finalTitle = title || `${spec.label} ×${need}`;
        if (!title) fixes.push(`${tag} thiếu "title" → tự đặt "${finalTitle}".`);
        const em = typeof q.em === 'string' && q.em.trim() ? q.em.trim().slice(0, 4) : spec.em;
        quests.push({ id: `wp_${weekStr}_${i + 1}_${metric}`, em, t: finalTitle, metric, need, d, sk });
      });
    }
  }

  // lessons[] (tuỳ chọn): object hợp lệ → nhập thẻ; chuỗi "Unit N" → gợi ý mở Unit Band 4–5; chuỗi khác → bỏ qua
  const lessons = [];
  const unitRefs = [];
  if (raw.lessons !== undefined) {
    if (!Array.isArray(raw.lessons)) errors.push('"lessons" phải là một mảng bài học.');
    else {
      raw.lessons.forEach((ls, i) => {
        const tag = `Bài học #${i + 1}`;
        if (typeof ls === 'string') {
          const m = ls.match(UNIT_RE);
          if (m && +m[1] >= 1 && +m[1] <= 10) {
            if (!unitRefs.includes(+m[1])) unitRefs.push(+m[1]);
            fixes.push(`${tag} "${ls.slice(0, 48)}" → gắn với Unit ${m[1]} trong Ôn tập trung Band 4–5.`);
          } else warnings.push(`${tag} là chuỗi chữ "${ls.slice(0, 48)}" → bỏ qua (cần đối tượng { lesson, vocab[] }).`);
          return;
        }
        if (!ls || typeof ls !== 'object' || Array.isArray(ls)) { warnings.push(`${tag} không đúng định dạng → bỏ qua.`); return; }
        const name = String(ls.lesson ?? ls.title ?? ls.name ?? '').trim();
        if (!name) { warnings.push(`${tag} thiếu tên "lesson" → bỏ qua.`); return; }
        const hasItems = ['vocab', 'collocations', 'grammar', 'reading', 'listening'].some((k) => Array.isArray(ls[k]) && ls[k].length);
        if (!hasItems) { warnings.push(`${tag} "${name}" không có vocab/collocations → bỏ qua.`); return; }
        lessons.push(name === ls.lesson ? ls : { ...ls, lesson: name });
      });
    }
  }

  if (!errors.length && !focus.length && !quests.length && !lessons.length && !unitRefs.length) {
    errors.push('Kế hoạch tuần trống: cần có ít nhất "focus", "quests" hoặc "lessons".');
  }
  if (errors.length) return fail();

  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 400) : '';
  return {
    ok: true,
    errors,
    fixes,
    warnings,
    plan: { week: weekStr, weekEnd, note, focus, quests, unitRefs, importedAt: Date.now() },
    lessons,
    unitRefs,
  };
}

/** Câu nhắc gửi lại AI khi JSON còn lỗi (Phase 22.4). */
export function fixRequestText(res) {
  const lines = [...(res.errors || [])].map((e) => `- ${e}`);
  return `JSON kế hoạch tuần bạn gửi chưa hợp lệ với app IELTS Mỗi Ngày. Hãy sửa ĐÚNG các lỗi sau và gửi lại TOÀN BỘ JSON (chỉ 1 khối \`\`\`json, không giải thích):\n${lines.join('\n')}\n\n${aiContractText()}`;
}

/**
 * Hợp đồng JSON cho AI ngoài, sinh tự động từ STATS / WEEKLY_METRICS / DIFF để luôn khớp mã nguồn (Phase 22.3).
 * @param {{focus?: string[], week?: string}} hint
 */
export function aiContractText(hint = {}) {
  const week = hint.week || mondayOf(Date.now());
  const focus = (hint.focus && hint.focus.length ? hint.focus : ['lis', 'wri']).slice(0, 3);
  const metricRows = Object.entries(WEEKLY_METRICS).map(([k, v]) => `  - "${k}": ${v.label} (need 1–${v.max})`).join('\n');
  const diffRows = Object.entries(DIFF).map(([k, v]) => `"${k}" = ${v.name}`).join(', ');
  const example = {
    week,
    note: 'Một câu ngắn tiếng Việt giải thích trọng tâm tuần.',
    focus,
    quests: [
      { title: 'Học đều 5 ngày trong tuần', metric: 'days', need: 5, d: 'vua' },
      { title: 'Ôn 150 lượt thẻ từ vựng', metric: 'reviews', need: 150, d: 'vua' },
      { title: 'Làm 4 bài nghe', metric: 'listening', need: 4, d: 'kho' },
      { title: 'Viết tổng 450 từ', metric: 'words', need: 450, d: 'tt' },
    ],
    lessons: [
      {
        lesson: 'Kế hoạch tuần · Chủ đề trọng tâm',
        vocab: [{ word: 'mitigate', ipa: '/ˈmɪtɪɡeɪt/', pos: 'v', meaning: 'giảm nhẹ', example: 'Trees help mitigate air pollution.', example_vi: 'Cây xanh giúp giảm nhẹ ô nhiễm không khí.' }],
        collocations: [{ phrase: 'a sharp decline', meaning: 'sự sụt giảm mạnh', example: 'There was a sharp decline in sales.', example_vi: 'Doanh số sụt giảm mạnh.' }],
      },
    ],
  };
  return `=== LUẬT TRẢ VỀ JSON KẾ HOẠCH TUẦN (BẮT BUỘC TUÂN THỦ) ===
1. Chỉ trả về DUY NHẤT 1 khối \`\`\`json ... \`\`\`, không viết giải thích trước/sau, không comment trong JSON.
2. Chỉ dùng đúng các trường: week, note, focus, quests, lessons. Không thêm trường khác, không đặt EXP/vàng (app tự tính thưởng).
3. "week": chuỗi "YYYY-MM-DD" là THỨ HAI của tuần (tuần này: "${week}").
4. "note": chuỗi tiếng Việt ≤ 400 ký tự.
5. "focus": mảng tối đa 3 mã kỹ năng, CHỈ dùng: ${STATS.map((s) => `"${s}"`).join(', ')} (voc=Từ vựng, gra=Ngữ pháp, lis=Nghe, rea=Đọc, spe=Nói, wri=Viết, pro=Phát âm).
6. "quests": mảng tối đa 8 đối tượng { "title": chuỗi tiếng Việt, "metric": mã chỉ số, "need": SỐ NGUYÊN, "d": độ khó }.
   "metric" CHỈ được dùng 1 trong các mã sau (KHÔNG tự đặt mã mới như "writing_words"):
${metricRows}
   "d" CHỈ được dùng: ${diffRows} (KHÔNG dùng easy/medium/hard).
7. "lessons" (tuỳ chọn): mảng ĐỐI TƯỢNG (KHÔNG phải chuỗi chữ). Mỗi bài: { "lesson": tên bài, "vocab": [ { "word", "ipa", "pos", "meaning", "example", "example_vi" } ], "collocations": [ { "phrase", "meaning", "example", "example_vi" } ] }. Không muốn thêm bài thì bỏ hẳn trường "lessons".
8. Muốn gợi ý học Unit sẵn có của app thì ghi vào "note" (ví dụ: "Học Unit 3 Band 4–5"), không đưa vào "lessons".

Ví dụ JSON hợp lệ:
\`\`\`json
${JSON.stringify(example, null, 2)}
\`\`\``;
}

/** Lấy đối tượng JSON từ văn bản AI trả về (bỏ ```json, chữ giải thích trước/sau, dấu phẩy thừa). */
export function extractJsonObject(text) {
  const s = String(text || '').trim().replace(/^\uFEFF/, '');
  // Chọn khối ```json dài nhất có chứa { hoặc [ (bỏ qua các đoạn ``` minh hoạ ngắn)
  const fences = [...s.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((m) => m[1]).filter((b) => /[{[]/.test(b));
  const fence = fences.length ? [null, fences.sort((x, y) => y.length - x.length)[0]] : null;
  let body = fence ? fence[1] : s;
  try { return JSON.parse(body.trim()); } catch { /* thử lọc khối { ... } bên dưới */ }
  const a = body.indexOf('{'), b = body.lastIndexOf('}');
  if (a >= 0 && b > a) body = body.slice(a, b + 1);
  body = body.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(body);
}

export function isPlanActive(plan, todayStr = dstr()) {
  if (!plan || typeof plan.week !== 'string' || typeof plan.weekEnd !== 'string') return false;
  return todayStr >= plan.week && todayStr <= plan.weekEnd;
}

export function metricValue(metric, log, weekSumFn, studiedFn) {
  switch (metric) {
    case 'days': return weekSumFn(log, (x) => (studiedFn(x) ? 1 : 0));
    case 'lr': return weekSumFn(log, (x) => (x.listening || 0) + (x.reading || 0));
    default: return weekSumFn(log, (x) => x[metric] || 0);
  }
}

export function buildPlanQuests(plan, weekSumFn, studiedFn) {
  if (!plan?.quests?.length) return [];
  return plan.quests.map((q) => {
    const rw = WEEKLY_REWARD[q.d] || WEEKLY_REWARD.vua;
    const reward = { sk: q.sk, exp: rw.exp, gold: rw.gold };
    if (rw.gems) reward.gems = rw.gems;
    if (rw.chest) reward.chest = rw.chest;
    return {
      id: q.id,
      em: q.em,
      t: q.t,
      d: q.d,
      need: q.need,
      v: (log) => metricValue(q.metric, log, weekSumFn, studiedFn),
      r: reward,
    };
  });
}
