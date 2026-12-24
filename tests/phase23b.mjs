// Kiểm thử Phase 23B (v1.71.0) — Đấu Trường Chiến Đấu Linh Thú PvP 2 Người & AI Bot.
// Chạy: node tests/phase23b.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  PVP_TIMERS, makeFighter, makeAiFighter, elemMultiplier,
  resolveBattleTurn, buildPvpDeck, simulateAiAnswer,
} from '../js/pet-pvp-core.js';
import { createPetInstance } from '../js/pet-engine.js';

const ROOT = path.resolve(import.meta.dirname, '..');
let pass = 0;
const results = [];
const test = (name, fn) => {
  try { fn(); pass++; results.push(`  ✓ ${name}`); }
  catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
};
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: nhận ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };

test('23B.1 Đồng hồ đếm ngược hợp lý cho 4 dạng câu (Vocab 12s, Grammar 16s, Listening 20s, Reading 25s)', () => {
  eq([PVP_TIMERS.vocab, PVP_TIMERS.grammar, PVP_TIMERS.listening, PVP_TIMERS.reading], [12, 16, 20, 25], 'PVP_TIMERS');
});

test('23B.2 Bộ câu hỏi chung đồng bộ hoàn hảo theo cùng seed cho 2 thiết bị', () => {
  const d1 = buildPvpDeck({ topic: 'all', count: 10, seed: 20261212 });
  const d2 = buildPvpDeck({ topic: 'all', count: 10, seed: 20261212 });
  eq(d1.length, 10, 'Đủ 10 câu');
  eq(d1.map((x) => x.q), d2.map((x) => x.q), 'Cùng seed phải ra cùng bộ câu hỏi');
  eq(d1.map((x) => x.ans), d2.map((x) => x.ans), 'Đáp án giống hệt nhau');
});

test('23B.3 Luật đánh: ai trả lời ĐÚNG TRƯỚC ra đòn trước (sát thương đầy đủ vs phản công 60%)', () => {
  const p1 = makeFighter({ ...createPetInstance('hoa_ho'), lv: 12 }, 'P1');
  const p2 = makeFighter({ ...createPetInstance('hoa_ho'), lv: 12 }, 'P2');
  const res = resolveBattleTurn(
    p1, p2,
    { answered: true, correct: true, elapsedMs: 2100, skillIdx: 1 },
    { answered: true, correct: true, elapsedMs: 4500, skillIdx: 0 },
  );
  const atkEvents = res.events.filter((e) => e.type === 'attack');
  eq(atkEvents.length, 2, 'Cả 2 cùng đúng -> 2 đòn');
  eq(atkEvents[0].from, 'p1', 'P1 đúng trước (2.1s < 4.5s) phải đánh trước');
  ok(atkEvents[0].dmg > atkEvents[1].dmg, 'Đòn đánh trước mạnh hơn đòn phản công');
  ok(p1.cooldowns[1] === 2, 'Skill 2 phải vào hồi chiêu 2 lượt sau khi tung');
});

test('23B.3 Trả lời sai & trả lời lụi (< 1.2s) tự động bị trừ HP, lụi bị phạt nặng hơn', () => {
  const p1 = makeFighter({ ...createPetInstance('thuy_long'), lv: 15 }, 'P1');
  const p2 = makeFighter({ ...createPetInstance('thuy_long'), lv: 15 }, 'P2');
  const hp0 = p1.hp;
  resolveBattleTurn(
    p1, p2,
    { answered: true, correct: false, elapsedMs: 600, skillIdx: 0 },   // bấm lụi < 1.2s
    { answered: true, correct: false, elapsedMs: 3500, skillIdx: 0 },  // trả lời sai thường
  );
  const lossWild = hp0 - p1.hp;
  const lossNormal = hp0 - p2.hp;
  ok(lossWild > lossNormal && lossNormal > 0, `Lụi (-${lossWild}) phải tự thương nặng hơn sai thường (-${lossNormal})`);
});

test('23B.4 Khắc chế nguyên tố & AI Bot mô phỏng chuẩn', () => {
  eq(elemMultiplier('fire', 'grass'), 1.15, 'Hỏa khắc Thảo +15%');
  eq(elemMultiplier('water', 'fire'), 1.15, 'Thủy khắc Hỏa +15%');
  eq(elemMultiplier('grass', 'water'), 1.15, 'Thảo khắc Thủy +15%');
  const ai = makeAiFighter(10, 'kho', 12345);
  ok(ai.lv >= 10 && ai.skills.length >= 2, 'AI Bot có kỹ năng theo cấp');
  const sim = simulateAiAnswer({ sec: 14 }, 'vua');
  ok(sim.elapsedMs > 0 && sim.elapsedMs < 14000, 'Thời gian phản xạ AI hợp lý');
});

test('23B.5 Service Worker precache đủ 3 module PvP & vercel.json cho phép WebRTC signaling', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const m of ['./js/pet-pvp-core.js', './js/pet-pvp-net.js', './js/pet-pvp-ui.js']) {
    ok(sw.includes(m), `sw.js thiếu ${m}`);
  }
  const vj = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8');
  ok(vj.includes('peerjs.com') && !vj.includes('esm.sh'), 'vercel.json CSP phải cho phép signaling WebRTC (peerjs.com) và không còn esm.sh');
});

console.log(`\nPhase 23B Tests: ${pass}/${results.length} PASS`);
for (const line of results) console.log(line);
if (pass !== results.length) process.exit(1);
