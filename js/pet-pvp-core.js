// Lõi Chiến Đấu Linh Thú PvP (Phase 23B · v1.71.0)
// - Thời gian đếm ngược theo dạng câu hỏi: Từ vựng 10s · Ngữ pháp 14s · Nghe 18s · Đọc 22s
// - Ai trả lời ĐÚNG TRƯỚC ra đòn trước bằng kỹ năng Linh Thú
// - Trả lời SAI hoặc TRẢ LỜI LỤI (< 1.2s mà sai) tự động bị phản sát thương trừ HP
// - Hỗ trợ đầy đủ hệ nguyên tố, hiệu ứng kỹ năng (burn/shield/heal/fastcrit/guard/slow) & Đấu Máy AI

import { PET_SPECIES, STARTER_IDS, PET_ELEMENTS, PET_ITEMS } from './pet-data.js';
import { petDisplayInfo, petStageOf, todayKey, addPetItem } from './pet-engine.js';
import { getMeta, setMeta } from './db.js';
import { qKey, normBankQ, normCard } from './game-quiz.js';
import { norm } from './utils.js';

export const PVP_TIMERS = Object.freeze({
  vocab: 12,
  grammar: 16,
  listening: 20,
  reading: 25,
});

export const SKILL_COOLDOWNS = Object.freeze([0, 2, 3]); // Skill 1: 0 lượt, Skill 2: 2 lượt, Skill 3: 3 lượt

export const PVP_TYPE_LABEL = Object.freeze({
  vocab: '📚 Từ vựng',
  grammar: '📐 Ngữ pháp',
  listening: '🎧 Nghe nhanh',
  reading: '📖 Đọc hiểu',
});

export const PVP_REWARD_CAP_PER_DAY = 5;

export const EGG_BASIC_SKILL = Object.freeze({
  id: 'egg_bump',
  name: 'Cú Húc Trứng',
  unlockLv: 1,
  power: 0.85,
  em: '🥚',
  desc: 'Lắc mình húc nhẹ đối thủ (trứng vẫn có thể tập đấu!).',
});

// PRNG xác định theo seed để 2 máy sinh CÙNG 1 bộ câu hỏi giống hệt nhau
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededPick(arr, count, seed) {
  const copy = [...arr];
  const rng = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

// Tạo chiến binh chiến đấu từ PetInstance
export function makeFighter(pet, ownerName = 'Bạn') {
  const info = petDisplayInfo(pet);
  const skills = info.unlockedSkills.length ? [...info.unlockedSkills] : [EGG_BASIC_SKILL];
  return {
    ownerName,
    speciesId: pet.speciesId,
    name: info.name,
    lv: pet.lv,
    elem: info.sp.elem,
    img: info.img,
    stage: petStageOf(pet.lv).key,
    maxHp: info.stats.hp,
    hp: info.stats.hp,
    atk: info.stats.atk,
    spd: info.stats.spd,
    skills,
    cooldowns: skills.map(() => 0),
    burnTurns: 0,
    shieldOn: false,
    guardOn: false,
    slowPenaltySec: 0,
  };
}

// Tạo đối thủ AI phù hợp với cấp độ người chơi
export function makeAiFighter(playerLv = 3, diff = 'vua', seed = Date.now()) {
  const rng = mulberry32(seed);
  const spId = STARTER_IDS[Math.floor(rng() * STARTER_IDS.length)];
  const lvOffset = diff === 'de' ? -1 : diff === 'kho' ? 4 : 1;
  const lv = Math.max(3, Math.min(100, Math.max(playerLv, 3) + lvOffset));
  const aiPet = {
    speciesId: spId,
    lv,
    exp: 0,
    hunger: 85,
    thirst: 85,
    clean: 90,
    mood: 85,
    affection: 75,
    dead: false,
  };
  const label = diff === 'de' ? 'Bot Tập Sự (Band 4.5)' : diff === 'kho' ? 'Bot Cao Thủ (Band 7.5)' : 'Bot Học Viện (Band 6.0)';
  return makeFighter(aiPet, label);
}

// Tính khắc chế nguyên tố (+15% nếu khắc)
export function elemMultiplier(atkElem, defElem) {
  const el = PET_ELEMENTS[atkElem];
  if (el && el.beats === defElem) return 1.15;
  return 1.0;
}

// Solo và PvP dùng chung hồi chiêu, trạng thái và các hệ số kỹ năng.
export function chooseSkill(attacker, idx = 0) {
  // Nếu skill đang hồi chiêu -> fallback về Skill 0 (cơ bản)
  let useIdx = idx;
  if (!attacker.skills?.[useIdx] || (attacker.cooldowns?.[useIdx] || 0) > 0) useIdx = 0;
  const sk = attacker.skills?.[useIdx] || attacker.skills?.[0] || EGG_BASIC_SKILL;
  if (attacker.cooldowns && SKILL_COOLDOWNS[useIdx] > 0) {
    attacker.cooldowns[useIdx] = SKILL_COOLDOWNS[useIdx] + 1; // +1 vì cuối lượt sẽ giảm 1
  }
  return sk;
}

export function applySkillHit(attacker, defender, sk, dmg, elapsedMs) {
  let crit = false;
  if (sk.effect === 'fastcrit' && elapsedMs <= 4000) { dmg *= 1.45; crit = true; }
  else if (sk.effect === 'crit' && elapsedMs <= 5000) { dmg *= 1.3; crit = true; }
  if (defender.shieldOn && sk.effect !== 'pierce') {
    dmg *= 0.65;
    defender.shieldOn = false;
  }
  const finalDmg = Math.max(4, Math.round(dmg));
  defender.hp = Math.max(0, defender.hp - finalDmg);

  let extra = '';
  if (sk.effect === 'burn') { defender.burnTurns = 2; extra = ' · 🔥 Thiêu đốt!'; }
  if (sk.effect === 'shield') { attacker.shieldOn = true; extra = ' · 🛡️ Khiên sóng!'; }
  if (sk.effect === 'guard') { attacker.guardOn = true; extra = ' · 🛡️ Hào quang bảo hộ!'; }
  if (sk.effect === 'heal') {
    const h = Math.min(attacker.maxHp - attacker.hp, Math.round(attacker.maxHp * 0.15));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + h);
    extra = ` · 💚 Hồi +${h} HP!`;
  }
  if (sk.effect === 'slow') { defender.slowPenaltySec = 2; extra = ' · 🌿 Trói chân (-2s)!'; }

  return { dmg: finalDmg, crit, extra };
}

export function tickSkillState(f) {
  if (f.cooldowns) f.cooldowns = f.cooldowns.map((cd) => Math.max(0, cd - 1));
  if (f.hp > 0 && f.burnTurns > 0) {
    const bDmg = Math.max(3, Math.round(f.maxHp * 0.06));
    f.hp = Math.max(0, f.hp - bDmg);
    f.burnTurns -= 1;
    return bDmg;
  }
  return 0;
}

// Tính kết quả 1 lượt đấu khi cả 2 người chơi đã trả lời (hoặc hết giờ)
// ans = { answered: bool, correct: bool, elapsedMs: number, skillIdx: number, timeout: bool }
export function resolveBattleTurn(p1, p2, a1, a2) {
  const logs = [];
  const events = []; // cho hiệu ứng sàn đấu

  const applySelfDamage = (fighter, ans, side) => {
    const wildGuess = ans.answered && !ans.correct && ans.elapsedMs < 1200;
    const baseSelf = ans.timeout ? Math.round(fighter.maxHp * 0.05) : Math.round(fighter.maxHp * (wildGuess ? 0.14 : 0.09));
    const dmg = fighter.guardOn ? Math.max(2, Math.round(baseSelf * 0.5)) : baseSelf;
    fighter.guardOn = false;
    fighter.hp = Math.max(0, fighter.hp - dmg);
    const reason = ans.timeout ? 'hết giờ' : wildGuess ? 'trả lời lụi quá nhanh' : 'trả lời sai';
    logs.push(`💥 ${fighter.name} ${reason} → tự chịu -${dmg} HP!`);
    events.push({ type: 'self', side, dmg, wildGuess, timeout: !!ans.timeout });
  };

  const applyAttack = (attacker, defender, ans, atkSide, defSide, scale = 1.0) => {
    if (attacker.hp <= 0 || defender.hp <= 0) return;
    const sk = chooseSkill(attacker, ans.skillIdx);
    let dmg = attacker.atk * (sk.power || 1.0) * elemMultiplier(attacker.elem, defender.elem) * scale;
    const { dmg: finalDmg, crit, extra } = applySkillHit(attacker, defender, sk, dmg, ans.elapsedMs);
    logs.push(`${sk.em} ${attacker.name} tung ${sk.name}${crit ? ' (CHÍ MẠNG!)' : ''} → -${finalDmg} HP${extra}`);
    events.push({ type: 'attack', from: atkSide, to: defSide, dmg: finalDmg, crit, skill: sk, elem: attacker.elem });
  };

  // 1) Xác định thứ tự ra đòn: ai đúng trước đánh trước!
  const p1Ok = !!(a1.answered && a1.correct);
  const p2Ok = !!(a2.answered && a2.correct);

  if (p1Ok && p2Ok) {
    const p1First = a1.elapsedMs <= a2.elapsedMs;
    if (p1First) {
      applyAttack(p1, p2, a1, 'p1', 'p2', 1.0);
      if (p2.hp > 0) applyAttack(p2, p1, a2, 'p2', 'p1', 0.6); // phản công nhẹ do chậm hơn
    } else {
      applyAttack(p2, p1, a2, 'p2', 'p1', 1.0);
      if (p1.hp > 0) applyAttack(p1, p2, a1, 'p1', 'p2', 0.6);
    }
  } else if (p1Ok && !p2Ok) {
    applyAttack(p1, p2, a1, 'p1', 'p2', 1.0);
    if (p2.hp > 0) applySelfDamage(p2, a2, 'p2');
  } else if (!p1Ok && p2Ok) {
    applyAttack(p2, p1, a2, 'p2', 'p1', 1.0);
    if (p1.hp > 0) applySelfDamage(p1, a1, 'p1');
  } else {
    applySelfDamage(p1, a1, 'p1');
    applySelfDamage(p2, a2, 'p2');
  }

  // 2) Sát thương Thiêu đốt (burn) & giảm hồi chiêu kỹ năng cuối lượt
  for (const [f, side] of [[p1, 'p1'], [p2, 'p2']]) {
    const bDmg = tickSkillState(f);
    if (bDmg) {
      logs.push(`🔥 ${f.name} chịu thiêu đốt -${bDmg} HP!`);
      events.push({ type: 'burn', side, dmg: bDmg });
    }
  }

  return { logs, events };
}

// Bộ câu hỏi dự phòng tích hợp sẵn (luôn chạy 100% offline kể cả khi người chơi chưa nhập thẻ)
export const FALLBACK_PVP_QUESTIONS = [
  { type: 'vocab', q: 'Từ đồng nghĩa của "inhabitants" là gì?', opts: ['citizens', 'buildings', 'vehicles', 'mountains'], ans: 0 },
  { type: 'vocab', q: 'Nghĩa của "be short of something" là gì?', opts: ['thiếu hụt cái gì', 'mua sắm nhiều', 'ngắn gọn súc tích', 'từ chối giúp đỡ'], ans: 0 },
  { type: 'vocab', q: '"reputation" gần nghĩa nhất với cụm nào?', opts: ['be known for', 'pay attention to', 'end up with', 'take up space'], ans: 0 },
  { type: 'vocab', q: 'Từ nào là danh từ KHÔNG đếm được (Uncountable) trong IELTS?', opts: ['equipment', 'passenger', 'souvenir', 'habitat'], ans: 0 },
  { type: 'vocab', q: '"dramatically" dùng để mô tả xu hướng biểu đồ nào?', opts: ['tăng/giảm rất mạnh', 'giữ nguyên ổn định', 'dao động nhẹ', 'chậm rãi từ từ'], ans: 0 },
  { type: 'grammar', q: 'Chọn câu ĐÚNG ngữ pháp:', opts: ['The crime rate rose sharply in 2020.', 'The crime rate was risen in 2020.', 'The crime rate has rose in 2020.', 'The crime rate rised in 2020.'], ans: 0 },
  { type: 'grammar', q: 'Điền giới từ: "Sales increased ___ 15% last year."', opts: ['by', 'at', 'on', 'with'], ans: 0 },
  { type: 'grammar', q: 'Chọn câu đúng với động từ "make":', opts: ['Heavy traffic makes commuters tired.', 'Heavy traffic makes congestion.', 'Heavy traffic causes people tired.', 'Heavy traffic make city noisy.'], ans: 0 },
  { type: 'grammar', q: 'Điền đại từ quan hệ: "Tourists ___ visit resorts rarely meet locals."', opts: ['who', 'which', 'where', 'what'], ans: 0 },
  { type: 'grammar', q: 'Chọn trật tự tính từ ĐÚNG (Opinion trước Fact):', opts: ['a beautiful, tall building', 'a tall, beautiful building', 'a brick, attractive house', 'a red, lovely dress'], ans: 0 },
  { type: 'listening', audio: 'The number of library books peaked at fifty-five thousand in twenty twelve.', q: 'Nghe câu trên: Số lượng sách thư viện đạt đỉnh ở mức nào?', opts: ['55,000', '15,000', '50,500', '20,012'], ans: 0 },
  { type: 'listening', audio: 'Governments should invest more funding in public transport to reduce urban smog.', q: 'Nghe câu trên: Chính phủ nên đầu tư vào đâu để giảm khói bụi?', opts: ['Giao thông công cộng', 'Đường cao tốc mới', 'Trung tâm thương mại', 'Khu du lịch biển'], ans: 0 },
  { type: 'reading', passage: 'Although mass tourism boosts local income, overcrowded beaches and rising waste levels often damage fragile coastal ecosystems.', q: 'Theo đoạn văn, mặt trái của du lịch đại chúng là gì?', opts: ['Bãi biển quá tải và rác thải hại hệ sinh thái', 'Giảm thu nhập của người dân địa phương', 'Thiếu khách sạn sang trọng ven biển', 'Chi phí đi lại quá đắt đỏ'], ans: 0 },
  { type: 'reading', passage: 'Unlike traditional concrete blocks, modern earthquake-resistant homes use flexible timber frames that absorb shock waves safely.', q: 'Ưu điểm của khung gỗ (timber frames) hiện đại là gì?', opts: ['Linh hoạt và hấp thụ sóng địa chấn an toàn', 'Rẻ hơn và xây nhanh gấp đôi bê tông', 'Không cần bảo trì trong 100 năm', 'Chống nước tốt hơn nhà truyền thống'], ans: 0 },
];

// Xây dựng bộ câu hỏi chung cho trận PvP (trộn thẻ người học + từ bổ sung + ngân hàng đề + câu dự phòng)
// v1.94.0: sửa lỗi bỏ sót thẻ ({front, back}) và ngân hàng đề ({options, answer}) khiến chỉ còn 14 câu dự phòng lặp lại.
// avoid: Set khoá câu vừa hỏi (qKey) → ưu tiên câu mới; extras: từ bổ sung theo trình độ (không ghi SRS).
export const pvpKey = (q) => qKey(q.key || q.q);
export function buildPvpDeck({ cards = [], testBank = null, topic = 'all', count = 10, seed = Date.now(), avoid = null, extras = [], allowFallback = true } = {}) {
  const pool = [];
  const rng = mulberry32(seed);
  const want = (t) => topic === 'all' || topic === t;
  let salt = 1;
  const shuffleOpts = (opts, ansIdx) => {
    const order = seededPick(opts.map((_, i) => i), opts.length, seed + (salt++) * 131);
    return { opts: order.map((i) => opts[i]), ans: order.indexOf(ansIdx) };
  };

  // 1) Từ vựng: thẻ của người học + từ bổ sung theo trình độ, 3 kiểu hỏi (Anh→Việt, Việt→Anh, nghe chọn từ)
  const mine = (cards || []).map(normCard).filter((c) => c && c.type !== 'grammar');
  const more = (extras || []).map(normCard).filter(Boolean);
  const all = [...mine, ...more];
  if (all.length >= 4 && (want('vocab') || want('listening'))) {
    const fresh = (list) => (avoid ? list.filter((c) => !avoid.has(qKey('v:' + c.front))) : list);
    const pickFrom = (list, n, sd) => seededPick(fresh(list).length >= n ? fresh(list) : list, n, sd);
    const nMine = Math.min(mine.length, 8);
    const nMore = Math.min(more.length, Math.max(4, 12 - nMine));
    const picked = [...pickFrom(mine, nMine, seed + 11), ...pickFrom(more, nMore, seed + 13)];
    picked.forEach((c, k) => {
      const others = seededPick(all.filter((x) => norm(x.front) !== norm(c.front) && norm(x.back) !== norm(c.back)), 3, seed + k * 37 + c.front.length);
      if (others.length < 3) return;
      const style = want('listening') && !want('vocab') ? 2 : want('vocab') && !want('listening') ? Math.floor(rng() * 2) : Math.floor(rng() * 3);
      const key = 'v:' + c.front;
      if (style === 0) {
        const o = shuffleOpts([c.back, ...others.map((x) => x.back)], 0);
        pool.push({ type: 'vocab', key, q: `Nghĩa của "${c.front}"${c.ipa ? ` ${c.ipa.startsWith('/') ? c.ipa : `/${c.ipa}/`}` : ''} là gì?`, ...o, audio: c.front });
      } else if (style === 1) {
        const o = shuffleOpts([c.front, ...others.map((x) => x.front)], 0);
        pool.push({ type: 'vocab', key, q: `Từ tiếng Anh nào nghĩa là "${c.back}"?`, ...o });
      } else {
        const o = shuffleOpts([c.front, ...others.map((x) => x.front)], 0);
        pool.push({ type: 'listening', key, q: 'Nghe và chọn đúng từ vừa đọc', audio: c.front, ...o });
      }
    });
  }

  // 2) Ngân hàng đề (tests.json + gói Đọc/Nghe): Từ vựng, Ngữ pháp, Đọc & Nghe đoạn ngắn
  if (testBank) {
    const fromBank = (sec, n, sd) => {
      const items = (testBank[sec] || []).map((x) => normBankQ(x, 4)).filter(Boolean);
      const fresh = avoid ? items.filter((x) => !avoid.has(qKey(x.q))) : items;
      return seededPick(fresh.length >= n ? fresh : items, n, sd);
    };
    for (const sec of ['vocab', 'grammar']) {
      if (!want(sec)) continue;
      for (const it of fromBank(sec, topic === sec ? 10 : allowFallback ? 5 : Math.ceil(count / 2), seed + (sec === 'vocab' ? 23 : 47))) {
        pool.push({ type: sec, q: it.q, ...shuffleOpts(it.opts, it.ans) });
      }
    }
    const passQs = (sec, maxLen) => {
      const out = [];
      for (const p of testBank[sec] || []) {
        const text = sec === 'reading' ? p.text : (p.say || p.text);
        if (!text || text.length > maxLen) continue;
        for (const raw of p.questions || []) {
          const it = normBankQ(raw, 3);
          if (it) out.push({ it, text, title: p.title || '' });
        }
      }
      return out;
    };
    if (want('reading')) {
      const list = passQs('reading', 520);
      const fresh = avoid ? list.filter((x) => !avoid.has(qKey(x.it.q))) : list;
      for (const x of seededPick(fresh.length >= 3 ? fresh : list, topic === 'reading' ? 8 : 3, seed + 61)) {
        pool.push({ type: 'reading', passage: x.text, q: x.it.q, ...shuffleOpts(x.it.opts, x.it.ans) });
      }
    }
    if (want('listening')) {
      const list = passQs('listening', 330);
      const fresh = avoid ? list.filter((x) => !avoid.has(qKey(x.it.q))) : list;
      for (const x of seededPick(fresh.length >= 3 ? fresh : list, topic === 'listening' ? 8 : 3, seed + 67)) {
        pool.push({ type: 'listening', audio: x.text, q: x.it.q, ...shuffleOpts(x.it.opts, x.it.ans) });
      }
    }
  }

  // 3) Câu dự phòng tích hợp sẵn: chỉ thêm khi kho chưa đủ (người mới, chưa tải được đề)
  if (allowFallback && pool.length < count) {
    for (const fb of FALLBACK_PVP_QUESTIONS) {
      if (!want(fb.type)) continue;
      pool.push({ ...fb, ...shuffleOpts(fb.opts, fb.ans) });
    }
  }

  // Ưu tiên câu chưa hỏi gần đây; trộn đều các dạng
  const freshPool = avoid ? pool.filter((q) => !avoid.has(pvpKey(q))) : pool;
  const src = freshPool.length >= count ? freshPool : [...freshPool, ...seededPick(pool.filter((q) => !freshPool.includes(q)), count - freshPool.length, seed + 7)];
  const byType = {};
  for (const q of seededPick(src, src.length, seed + 99)) (byType[q.type] ||= []).push(q);
  const types = Object.keys(byType);
  const deck = [];
  for (let r = 0; deck.length < count && types.some((t) => byType[t].length); r++) {
    const t = types[r % types.length];
    if (byType[t].length) deck.push(byType[t].shift());
  }
  return deck.map((q, idx) => {
    const baseSec = PVP_TIMERS[q.type] || 14;
    const extraSec = (q.passage && q.passage.length > 130) ? Math.min(12, 3 + Math.floor(q.passage.length / 120) * 2) : (q.type === 'listening' && q.audio && q.audio.length > 60 ? 6 : 0);
    return {
      ...q,
      id: `q_${idx}`,
      sec: baseSec + extraSec,
    };
  });
}

// Mô phỏng câu trả lời của AI Bot
export function simulateAiAnswer(question, diff = 'vua', rng = Math.random) {
  const acc = diff === 'de' ? 0.55 : diff === 'kho' ? 0.85 : 0.72;
  const correct = rng() < acc;
  const minMs = diff === 'kho' ? 2200 : diff === 'de' ? 4200 : 3100;
  const maxMs = Math.min((question.sec - 1.5) * 1000, diff === 'kho' ? 6200 : 9200);
  const elapsedMs = Math.round(minMs + rng() * Math.max(1200, maxMs - minMs));
  return { answered: true, correct, elapsedMs, skillIdx: Math.floor(rng() * 3), timeout: false };
}

// Ghi nhận thưởng PvP hằng ngày (tối đa 5 trận thưởng/ngày)
// KHÔNG thưởng vàng: thưởng trực tiếp Đồ ăn + Nước uống + Đồ chơi + Pet EXP!
export async function claimPvpMatchReward(won, rng = Math.random) {
  const today = todayKey();
  const st = await getMeta('pvpDaily', { date: '', count: 0 });
  const count = st.date === today ? (st.count || 0) : 0;
  if (count >= PVP_REWARD_CAP_PER_DAY) {
    return { capped: true, items: [], petExp: 0, left: 0 };
  }
  await setMeta('pvpDaily', { date: today, count: count + 1 });

  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const itemIds = won
    ? [pick(['food_burger', 'food_meat']), pick(['water_juice', 'water_milk']), pick(['toy_ball', 'toy_blocks'])]
    : [pick(['food_rice', 'water_spring'])];

  const items = [];
  for (const id of itemIds) {
    await addPetItem(id, 1);
    const meta = PET_ITEMS[id];
    if (meta) items.push({ id, em: meta.em, name: meta.name, qty: 1 });
  }

  return {
    capped: false,
    items,
    petExp: won ? 30 : 12,
    left: PVP_REWARD_CAP_PER_DAY - (count + 1),
  };
}
