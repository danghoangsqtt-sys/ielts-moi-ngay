// Đồng bộ Bậc nhân vật & 7 chỉ số STAT với kết quả Kiểm tra đầu vào / Thi thử (Phase 22 · v1.69.0).
// Hàm thuần (không đụng DB/DOM) để kiểm thử độc lập trong Node.
import { TIERS, STATS, TOP } from './balance.js';

// Phần thi → kỹ năng STAT tương ứng
const SEC_SKILL = { voc: 'voc', own: 'voc', gra: 'gra', rea: 'rea', lis: 'lis' };
export const MOCK_STAT_PER_TEST = 12; // điểm STAT tối đa / kỹ năng / 1 lần thi (theo % đúng)
export const MOCK_STAT_DAY_CAP = 15; // trần điểm STAT / kỹ năng / ngày từ Thi thử (chống cày)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Bậc cao nhất có Band ≤ Band ước tính (5.5 → Bậc 7 · Kiếm thánh đa ngữ). */
export function tierForBand(overall) {
  const b = Number(overall);
  if (!Number.isFinite(b)) return 0;
  let t = 0;
  TIERS.forEach((x, i) => { if (x.band <= b) t = i; });
  return t;
}

/** 7 chỉ số khởi điểm theo band từng kỹ năng: mạnh hơn trung bình → cao, yếu hơn → thấp (10–90). */
export function seedStats(placement) {
  const overall = Number(placement?.overall) || 0;
  const bands = placement?.bands || {};
  return Object.fromEntries(STATS.map((k) => {
    const bk = Number.isFinite(Number(bands[k])) ? Number(bands[k]) : overall;
    return [k, clamp(Math.round(50 + (bk - overall) * 40), 10, 90)];
  }));
}

/**
 * Đặt bậc nhân vật theo kết quả Kiểm tra đầu vào. Chỉ NÂNG, không bao giờ hạ.
 * @returns {{ rank: object, seeded: boolean, fromTier: number, toTier: number }}
 */
export function seedRankFromPlacement(rank, placement, today) {
  const cur = { tier: 0, st: {}, promo: {}, ...(rank || {}) };
  const fromTier = cur.tier || 0;
  const toTier = tierForBand(placement?.overall);
  if (toTier <= fromTier) return { rank: cur, seeded: false, fromTier, toTier: fromTier };
  return {
    rank: {
      ...cur,
      tier: toTier,
      st: seedStats(placement),
      promo: {},
      seededFrom: { date: today, overall: placement.overall, fromTier },
    },
    seeded: true,
    fromTier,
    toTier,
  };
}

/**
 * Cộng STAT từ Thi thử theo % đúng từng phần, có trần mỗi ngày.
 * @param sc map phần thi → [đúng có trọng số, tổng trọng số, đúng, tổng]
 * @returns {{ rank: object, gains: Record<string, number> }}
 */
export function applyMockStats(rank, sc, today) {
  const cur = { tier: 0, st: {}, promo: {}, ...(rank || {}) };
  const gains = {};
  if ((cur.tier || 0) >= TOP) return { rank: cur, gains };
  const pct = {};
  for (const [sec, s] of Object.entries(sc || {})) {
    const k = SEC_SKILL[sec];
    if (!k || !Array.isArray(s) || !s[3]) continue;
    const prev = pct[k] || [0, 0];
    pct[k] = [prev[0] + s[2], prev[1] + s[3]];
  }
  const used = cur.mockDay?.date === today ? { ...(cur.mockDay.used || {}) } : {};
  const st = { ...cur.st };
  for (const [k, [ok, tot]] of Object.entries(pct)) {
    const want = Math.round((ok / tot) * MOCK_STAT_PER_TEST);
    const room = Math.max(0, MOCK_STAT_DAY_CAP - (used[k] || 0));
    const before = st[k] || 0;
    const g = Math.min(want, room, Math.max(0, 100 - before));
    if (g > 0) {
      st[k] = before + g;
      used[k] = (used[k] || 0) + g;
      gains[k] = g;
    }
  }
  return { rank: { ...cur, st, mockDay: { date: today, used } }, gains };
}
