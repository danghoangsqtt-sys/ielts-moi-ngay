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

export function validateWeekPlan(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Kế hoạch tuần phải là một đối tượng JSON.' };
  }
  if (typeof raw.week !== 'string' || !raw.week.trim()) {
    return { ok: false, error: 'Thiếu trường "week" dạng YYYY-MM-DD (ví dụ: 2026-12-07).' };
  }
  const weekStr = raw.week.trim() === 'current' ? mondayOf(Date.now()) : mondayOf(raw.week.trim());
  if (!weekStr) {
    return { ok: false, error: 'Trường "week" phải là ngày hợp lệ dạng YYYY-MM-DD.' };
  }
  const weekEnd = sundayOf(weekStr);

  // Kiểm tra focus[]
  let focus = [];
  if (raw.focus !== undefined) {
    if (!Array.isArray(raw.focus)) return { ok: false, error: 'Trường "focus" phải là mảng mã kỹ năng (voc, gra, lis, rea, spe, wri, pro).' };
    for (const sk of raw.focus) {
      if (typeof sk !== 'string' || !STATS.includes(sk)) {
        return { ok: false, error: `Kỹ năng trọng tâm không hợp lệ: "${sk}". Chỉ nhận: ${STATS.join(', ')}.` };
      }
      if (!focus.includes(sk)) focus.push(sk);
    }
    if (focus.length > 3) focus = focus.slice(0, 3);
  }

  // Kiểm tra quests[]
  const quests = [];
  if (raw.quests !== undefined) {
    if (!Array.isArray(raw.quests)) return { ok: false, error: 'Trường "quests" phải là một mảng.' };
    if (raw.quests.length > 8) return { ok: false, error: 'Mỗi kế hoạch tuần chỉ được tối đa 8 nhiệm vụ.' };
    for (let i = 0; i < raw.quests.length; i++) {
      const q = raw.quests[i];
      if (!q || typeof q !== 'object') return { ok: false, error: `Nhiệm vụ #${i + 1} không đúng định dạng.` };
      const title = String(q.title ?? q.t ?? '').trim().slice(0, 120);
      if (!title) return { ok: false, error: `Nhiệm vụ #${i + 1} bị thiếu tiêu đề ("title").` };
      const metric = String(q.metric || '').trim();
      const spec = WEEKLY_METRICS[metric];
      if (!spec) {
        return { ok: false, error: `Nhiệm vụ #${i + 1} dùng chỉ số không hợp lệ ("${metric}"). Chỉ nhận: ${Object.keys(WEEKLY_METRICS).join(', ')}.` };
      }
      const need = Number(q.need);
      if (!Number.isInteger(need) || need < 1 || need > spec.max) {
        return { ok: false, error: `Nhiệm vụ #${i + 1} có "need" không hợp lệ (cần số nguyên 1–${spec.max}).` };
      }
      const d = q.d ? String(q.d).trim() : 'vua';
      if (!DIFF[d] || !WEEKLY_REWARD[d]) {
        return { ok: false, error: `Nhiệm vụ #${i + 1} có độ khó "d" không hợp lệ (chỉ nhận: de, vua, kho, tt).` };
      }
      let sk = spec.sk;
      if (q.sk !== undefined) {
        if (q.sk === 'all' || STATS.includes(q.sk)) sk = q.sk;
        else return { ok: false, error: `Nhiệm vụ #${i + 1} có mã kỹ năng "sk" không hợp lệ.` };
      }
      const em = typeof q.em === 'string' && q.em.trim() ? q.em.trim().slice(0, 4) : spec.em;
      quests.push({
        id: `wp_${weekStr}_${i + 1}_${metric}`,
        em,
        t: title,
        metric,
        need,
        d,
        sk,
      });
    }
  }

  // Kiểm tra lessons[] (tùy chọn)
  let lessons = [];
  if (raw.lessons !== undefined) {
    if (!Array.isArray(raw.lessons)) return { ok: false, error: 'Trường "lessons" phải là một mảng bài học.' };
    for (let i = 0; i < raw.lessons.length; i++) {
      const ls = raw.lessons[i];
      if (!ls || typeof ls !== 'object' || Array.isArray(ls)) {
        return { ok: false, error: `Bài học #${i + 1} trong "lessons" không đúng định dạng.` };
      }
    }
    lessons = raw.lessons;
  }

  if (!focus.length && !quests.length && !lessons.length) {
    return { ok: false, error: 'Kế hoạch tuần trống: cần có ít nhất "focus", "quests" hoặc "lessons".' };
  }

  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 400) : '';
  return {
    ok: true,
    plan: {
      week: weekStr,
      weekEnd,
      note,
      focus,
      quests,
      importedAt: Date.now(),
    },
    lessons,
  };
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
