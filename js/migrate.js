// Migration dữ liệu IndexedDB theo schemaVersion (Task 1.2) — idempotent, không xoá khoá cũ.
import { SCHEMA_VERSION, DEFAULTS, STATS, STAT_COST } from './balance.js';
import { getMeta, setMeta, updateMeta } from './db.js';
import { norm, dstr, sod, DAY } from './utils.js';

export const bankKey = (k, x) => `${k}|${x.lv ?? ''}|${norm(x.q || x.question || x.title || '')}`;
export function mergeBank(ex = {}, add = {}) {
  for (const k of ['vocab', 'grammar', 'reading', 'listening']) {
    const m = new Map();
    for (const x of [...(ex[k] || []), ...(add[k] || [])]) if (x && typeof x === 'object') m.set(bankKey(k, x), x);
    ex[k] = [...m.values()];
  }
  return ex;
}

const MIGRATIONS = {
  1: async () => {
    // 1. Chuẩn hoá settings: bổ sung remindTimes từ remindTime cũ, đặt disciplineMode mặc định
    await updateMeta('settings', (s) => {
      const out = { ...DEFAULTS, ...(s || {}) };
      if (!Array.isArray(s?.remindTimes) || s.remindTimes.length !== 3) {
        out.remindTimes = ['08:00', '13:00', out.remindTime || '20:00'];
      }
      if (!['nhe', 'vua', 'gat'].includes(out.disciplineMode)) out.disciplineMode = 'vua';
      return out;
    }, {});
    // 2. Gỡ câu hỏi trùng trong bankExtra từ các bản trước
    await updateMeta('bankExtra', (ex) => mergeBank(ex), {});
    // 3. Khởi tạo meta.rank nếu dữ liệu cũ v1.3 chưa có (giữ nguyên EXP đã có)
    if (!(await getMeta('rank', null))) {
      const xp = (await getMeta('hero', {})).xp || {};
      await updateMeta('rank', (r) => r || {
        tier: 0,
        st: Object.fromEntries(STATS.map((k) => [k, Math.min(100, (xp[k] || 0) / STAT_COST[0])])),
        promo: {},
      }, null);
    }
    // 4. Đảm bảo meta.discipline có enabledFrom & lastChecked hợp lệ (không phạt hồi tố)
    const disc = await getMeta('discipline', null);
    if (!disc || !disc.enabledFrom) {
      await setMeta('discipline', {
        enabledFrom: dstr(),
        lastChecked: dstr(sod() - DAY),
        slots: disc?.slots || {},
        questsByDay: disc?.questsByDay || {},
        absentStreak: disc?.absentStreak || 0,
        pendingTest: disc?.pendingTest || null,
        history: disc?.history || [],
      });
    }
  },
  2: async () => {
    // Khởi tạo meta.seenCorrect cho bộ lọc không lặp câu đúng trong 14 ngày (Task 2.3)
    const sc = await getMeta('seenCorrect', null);
    if (!sc || typeof sc !== 'object') await setMeta('seenCorrect', {});
  },
  3: async () => {
    // Khởi tạo meta.writings và meta.speakings cho Phase 3 (Task 3.1, 3.2)
    if (!Array.isArray(await getMeta('writings', null))) await setMeta('writings', []);
    if (!Array.isArray(await getMeta('speakings', null))) await setMeta('speakings', []);
  },
  4: async () => {
    // Khởi tạo meta.reports và meta.weekPlan cho Phase 4 (Task 4.1, 4.2)
    if (!Array.isArray(await getMeta('reports', null))) await setMeta('reports', []);
    const wp = await getMeta('weekPlan', undefined);
    if (wp === undefined) await setMeta('weekPlan', null);
  },
  5: async () => {
    // Khởi tạo meta.rpg cho Thế giới Phiêu lưu 2D (Phase 7)
    const cur = await getMeta('rpg', null);
    if (!cur || typeof cur !== 'object') {
      await setMeta('rpg', {
        zone: 'village',
        orbs: 3,
        pets: {},
        seen: [],
        activePet: null,
        npcQuests: {},
        chests: {},
        defeated: {},
        battlesToday: { date: '', count: 0 },
      });
    }
  },
  6: async () => {
    // Deep Vocab Schema v2 (v1.46.0): bổ sung tuỳ chọn ôn tập mặc định (không đụng dữ liệu thẻ cũ)
    await updateMeta('settings', (s) => ({
      reviewDir: 'en',
      reviewType: false,
      ...(s || {}),
    }), {});
  },
  7: async () => {
    // Giai đoạn 2 (v1.47.0): Giọng AI Neural HD + Tiến độ 10 sao theo bài (lessonStars)
    await updateMeta('settings', (s) => ({
      ttsEngine: 'neural',
      voice: 'en-GB-SoniaNeural',
      ...(s || {}),
    }), {});
    const ls = await getMeta('lessonStars', null);
    if (!ls || typeof ls !== 'object') await setMeta('lessonStars', {});
  },
};

export async function migrate() {
  let ver = Number(await getMeta('schemaVersion', 0)) || 0;
  if (ver >= SCHEMA_VERSION) return ver;
  for (let next = ver + 1; next <= SCHEMA_VERSION; next++) {
    if (MIGRATIONS[next]) await MIGRATIONS[next]();
    await setMeta('schemaVersion', next);
    ver = next;
  }
  return ver;
}
