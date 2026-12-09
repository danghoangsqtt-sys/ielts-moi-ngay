// 10 map của Thế giới 3D (v1.38), mỗi map ứng với một bậc nhân vật và một nền văn hoá, có boss riêng.
// Map 1–4 nằm trên con đường chính (scenery.js). Map 5–10 nối tiếp về phía bắc thành một đại thế giới liền mạch (v1.39):
// đi bộ thẳng từ làng tới Thiên Cung, Cổng Thời Không chỉ là lối đi nhanh.
// Mọi công trình, cây, đá dựng bằng hình khối có màu (Builder), tự thiết kế, không dùng mô hình hay hình có bản quyền.
import * as THREE from 'three';
import { Builder, Inst, glowTex, canvasTex, mute, swayMat } from './scenery.js';

// ---------- Danh sách map: mở khi đạt Bậc (tier) ----------
export const MAPS = [
  { n: 1, id: 'meadow', name: 'Đồng Cỏ', culture: 'Làng quê Việt', lv: 'A1–A2', tier: 0, entry: [0.5, -15.5], boss: 'boss-slime', em: '🌾' },
  { n: 2, id: 'mistforest', name: 'Rừng Trúc Sương', culture: 'Rừng trúc Đông Á', lv: 'B1–B2', tier: 1, entry: [1.6, -45.5], boss: 'kd-ogre', em: '🎋' },
  { n: 3, id: 'oldcastle', name: 'Thành Cổ', culture: 'Lâu đài châu Âu trung cổ', lv: 'B2–C1', tier: 2, entry: [0.6, -65], boss: 'boss-boneking', em: '🏰' },
  { n: 4, id: 'darktemple', name: 'Đền Bóng Tối', culture: 'Đền đá Đông Nam Á cổ', lv: 'C1–C2', tier: 3, entry: [0.4, -92], boss: 'boss-naga', em: '🛕' },
  { n: 5, id: 'desert', name: 'Sa Mạc Kim Tự Tháp', culture: 'Ai Cập cổ đại', lv: 'C1–C2', tier: 4, boss: 'boss-sphinx', em: '🏜️' },
  { n: 6, id: 'jungle', name: 'Rừng Mưa Ngọc Bích', culture: 'Maya cổ đại', lv: 'C1–C2', tier: 5, boss: 'boss-jaguar', em: '🌴' },
  { n: 7, id: 'fjord', name: 'Vịnh Băng Phương Bắc', culture: 'Bắc Âu (Viking)', lv: 'C1–C2', tier: 6, boss: 'boss-frost', em: '❄️' },
  { n: 8, id: 'marble', name: 'Thành Đá Trắng', culture: 'Hy Lạp cổ đại', lv: 'C2', tier: 7, boss: 'boss-titan', em: '🏛️' },
  { n: 9, id: 'fireland', name: 'Cao Nguyên Lửa Thiêng', culture: 'Ba Tư cổ đại', lv: 'C2', tier: 8, boss: 'boss-phoenix', em: '🔥' },
  { n: 10, id: 'skypalace', name: 'Thiên Cung Mây', culture: 'Cung điện trên mây Đông Á', lv: 'C2', tier: 9, boss: 'boss-dragon', em: '🐉' },
];
export const mapOf = (id) => MAPS.find((m) => m.id === id);
// Gốc toạ độ (z) của từng vùng: mỗi vùng dài 58 m, nối tiếp phía bắc Đền Bóng Tối (z −117)
const RLEN = 58;
export const REALM_Z = Object.fromEntries(['desert', 'jungle', 'fjord', 'marble', 'fireland', 'skypalace'].map((id, i) => [id, -129 - i * RLEN]));
export const WORLD_MIN_Z = REALM_Z.skypalace - 46;
export const realmAt = (z) => { for (const [id, oz] of Object.entries(REALM_Z)) if (z <= oz + 12 && z > oz - 46) return id; return null; };
export const REALM_SPAWN = [0, 7];

// ---------- Quái và boss mới (chỉ ở 3D, không thu phục, trừ Rồng có tranh 2D) ----------
const m = (id, name, en, n, k, extra = {}) => ({ id, name, en, hp: Math.round((110 + n * 16) * k), atk: Math.round((16 + n * 2.2) * (k > 1.5 ? 1.3 : 1)), exp: 18 + n * 2, gold: Math.round((30 + n * 7) * (k > 1.5 ? 3 : 1)),
  lv: n <= 1 ? 'A2' : n <= 3 ? 'B2' : n <= 4 ? 'C1' : 'C2', lvAdd: Math.max(0, n - 4) * 3, noCatch: true, ...(k > 1.5 ? { boss: true } : {}), ...extra });
export const NEW_MOBS = {
  // boss đường chính
  'boss-slime': { ...m('boss-slime', 'Vua Slime Hoàng Kim', 'Golden Slime King', 1, 1.0), hp: 150, atk: 12, gold: 60, lv: 'A2', boss: true, em: '👑' },
  'boss-boneking': { ...m('boss-boneking', 'Vua Xương Thành Cổ', 'Bone King', 3, 1.9), em: '💀' },
  'boss-naga': { ...m('boss-naga', 'Xà Vương Ba Đầu', 'Three-headed Serpent King', 4, 2.0), em: '🐍' },
  // 5 · Ai Cập
  'r5-scorp': m('r5-scorp', 'Bọ Cạp Cát', 'Sand Scorpion', 5, 1, { em: '🦂' }),
  'r5-mummy': m('r5-mummy', 'Xác Ướp Canh Mộ', 'Tomb Mummy', 5, 1.1, { em: '🧟' }),
  'r5-jackal': m('r5-jackal', 'Chó Rừng Cát', 'Desert Jackal', 5, 0.95, { em: '🐺' }),
  'boss-sphinx': { ...m('boss-sphinx', 'Nhân Sư Đá', 'Stone Sphinx', 5, 2.0), em: '🦁' },
  // 6 · Maya
  'r6-jag': m('r6-jag', 'Báo Đốm Rừng', 'Jungle Jaguar', 6, 1, { em: '🐆' }),
  'r6-warrior': m('r6-warrior', 'Chiến Binh Ngọc', 'Jade Warrior', 6, 1.1, { em: '🗿' }),
  'r6-spider': m('r6-spider', 'Nhện Ngọc Lục', 'Emerald Spider', 6, 0.95, { em: '🕷️' }),
  'boss-jaguar': { ...m('boss-jaguar', 'Báo Thần Mặt Trời', 'Sun Jaguar', 6, 2.0), em: '🌞' },
  // 7 · Bắc Âu
  'r7-wolf': m('r7-wolf', 'Sói Tuyết', 'Snow Wolf', 7, 1, { em: '🐺' }),
  'r7-raider': m('r7-raider', 'Chiến Binh Băng', 'Frost Raider', 7, 1.1, { em: '🪓' }),
  'r7-wisp': m('r7-wisp', 'U Hồn Tuyết', 'Snow Wisp', 7, 0.95, { em: '👻' }),
  'boss-frost': { ...m('boss-frost', 'Khổng Lồ Băng', 'Frost Giant', 7, 2.0), em: '🧊' },
  // 8 · Hy Lạp
  'r8-hoplite': m('r8-hoplite', 'Lính Khiên Đồng', 'Bronze Hoplite', 8, 1.1, { em: '🛡️' }),
  'r8-golem': m('r8-golem', 'Người Đá Cẩm Thạch', 'Marble Golem', 8, 1, { em: '🗿' }),
  'r8-archer': m('r8-archer', 'Cung Thủ Đá Trắng', 'Marble Archer', 8, 0.95, { em: '🏹' }),
  'boss-titan': { ...m('boss-titan', 'Khổng Lồ Đồng', 'Bronze Titan', 8, 2.0), em: '⚡' },
  // 9 · Ba Tư
  'r9-ember': m('r9-ember', 'Linh Hồn Lửa', 'Ember Spirit', 9, 0.95, { em: '🔥' }),
  'r9-bat': m('r9-bat', 'Dơi Lửa', 'Fire Bat', 9, 1, { em: '🦇' }),
  'r9-mage': m('r9-mage', 'Pháp Sư Lửa Thiêng', 'Flame Magus', 9, 1.1, { em: '🧙' }),
  'boss-phoenix': { ...m('boss-phoenix', 'Phượng Hoàng Lửa', 'Fire Phoenix', 9, 2.0), em: '🐦‍🔥' },
  // 10 · Thiên cung
  'r10-drake': m('r10-drake', 'Rồng Con Ngọc', 'Jade Drake', 10, 1, { em: '🐲' }),
  'r10-knight': m('r10-knight', 'Hiệp Sĩ Mây', 'Cloud Knight', 10, 1.1, { em: '⚔️' }),
  'r10-crane': m('r10-crane', 'Hạc Mây', 'Cloud Crane', 10, 0.95, { em: '🕊️' }),
};
// Rồng Cổ Đại (có sẵn trong dữ liệu 2D) mạnh lên khi thành boss map 10
export const BOSS_OVERRIDE = { 'boss-dragon': { hp: 460, atk: 40, gold: 260, exp: 48, lv: 'C2', lvAdd: 18 } };
export const REALM_MOBS = {
  desert: ['r5-scorp', 'r5-mummy', 'r5-jackal'], jungle: ['r6-jag', 'r6-warrior', 'r6-spider'], fjord: ['r7-wolf', 'r7-raider', 'r7-wisp'],
  marble: ['r8-hoplite', 'r8-golem', 'r8-archer'], fireland: ['r9-ember', 'r9-bat', 'r9-mage'], skypalace: ['r10-drake', 'r10-knight', 'r10-crane'],
};

// Mô hình 3D cho quái mới (world3d.js dùng): cr = sinh vật Blender, cls = nhân vật KayKit, build = khối tự dựng (beasts.js)
export const NEW_MOB3D = (HUA, SKA) => ({
  'boss-slime': { cr: 'slime', h: 2.4, tint: '#ffd24a', w: 2 },
  'boss-boneking': { cls: 'skel_warrior', h: 3.6, tint: '#f3e3b0', glow: '#4a3200', r: 'Skeleton_Axe', l: 'Skeleton_Shield_Large_B', an: SKA, w: 1.6 },
  'boss-naga': { build: 'serpent', h: 4.2, w: 2.2, colors: { color: '#3f8f86', dark: '#25524e', light: '#e6c46a', hood: '#7a3fa0' } },
  'r5-scorp': { cr: 'crab', h: 1.0, tint: '#d9a95a' },
  'r5-mummy': { cls: 'skel_minion', h: 1.95, tint: '#efe2bd', r: 'Skeleton_Blade', an: SKA },
  'r5-jackal': { build: 'quad:wolf', h: 1.45, colors: { color: '#a07a45', dark: '#3a2a1a', light: '#e2c896' } },
  'boss-sphinx': { build: 'quad:sphinx', h: 3.4, w: 2.2, colors: { color: '#d8b77a', dark: '#2f4f86', light: '#ead29a' } },
  'r6-jag': { build: 'quad:jaguar', h: 1.4, colors: { color: '#d99a2b', dark: '#4a2e10', light: '#f4dca0' } },
  'r6-warrior': { cls: 'rogue', h: 1.9, tint: '#6fcf9a', r: 'dagger', an: HUA },
  'r6-spider': { cr: 'spider', h: 1.2, tint: '#2fae6a' },
  'boss-jaguar': { build: 'quad:jaguar', h: 2.9, w: 2.2, colors: { color: '#f0b93a', dark: '#2a6b4a', light: '#fff0b8' } },
  'r7-wolf': { build: 'quad:wolf', h: 1.55, colors: { color: '#e9f0f5', dark: '#8aa0b4', light: '#ffffff' } },
  'r7-raider': { cls: 'barbarian', h: 2.2, tint: '#a8d0ee', r: 'axe_1handed', l: 'shield_round', an: HUA },
  'r7-wisp': { cls: 'skel_mage', h: 2.0, r: 'Skeleton_Staff', tint: '#e6f4ff', ghost: true, glow: '#1d3d5c', float: 0.35, an: { ...SKA, walk: 'Idle_Combat', attack: 'Spellcasting' } },
  'boss-frost': { build: 'golem', h: 4.4, w: 2, colors: { color: '#a9d2ea', dark: '#5c8aa8', crystal: '#e4f8ff' } },
  'r8-hoplite': { cls: 'knight', h: 2.15, tint: '#d89a55', r: 'sword_1handed', l: 'shield_round', an: { ...HUA, attack: '1H_Melee_Attack_Stab' } },
  'r8-golem': { build: 'golem', h: 2.3, colors: { color: '#efece4', dark: '#b8b2a4', crystal: '#9fd3ff' } },
  'r8-archer': { cls: 'skel_rogue', h: 1.95, tint: '#f4f1e8', r: 'Skeleton_Crossbow', an: { ...SKA, attack: '1H_Ranged_Shoot' } },
  'boss-titan': { cls: 'barbarian', h: 4.2, tint: '#d4924a', r: 'axe_2handed', an: { ...HUA, attack: '2H_Melee_Attack_Spin' }, w: 1.6 },
  'r9-ember': { cr: 'slime', h: 0.95, tint: '#ff7a2a' },
  'r9-bat': { cr: 'bat', h: 1.1, tint: '#ff5a2a' },
  'r9-mage': { cls: 'skel_mage', h: 2.05, r: 'Skeleton_Staff', tint: '#ffbe85', glow: '#5a1a00', an: { ...SKA, walk: 'Idle_Combat', attack: 'Spellcasting' } },
  'boss-phoenix': { build: 'bird', h: 3.6, w: 2, float: 0.6, colors: {} },
  'r10-drake': { build: 'dragon', h: 1.9, colors: { color: '#3fae8a', dark: '#24695a', belly: '#f2dc8a', horn: '#fff6d8' } },
  'r10-knight': { cls: 'knight', h: 2.2, tint: '#fff3cf', r: 'sword_2handed', an: { ...HUA, attack: '2H_Melee_Attack_Chop' } },
  'r10-crane': { build: 'bird', h: 1.8, float: 0.4, colors: { color: '#f4f8ff', dark: '#2a2a2a', light: '#ffffff', beak: '#e0503a' } },
  'boss-dragon': { build: 'dragon', h: 4.8, w: 2.4 },
});

// ---------- NPC giao nhiệm vụ của từng map (2 bước: dọn quái, rồi hạ boss) ----------
export const MAP_NPC = {
  meadow: { name: 'Bà Tư trồng lúa', cls: 'rogue_hooded', tint: '#d8b98a', pos: [-4.6, -15.2], em: '🌾',
    q: [{ en: 'The slimes are trampling my rice fields. Please chase four of them away.', vi: 'Lũ slime giẫm nát ruộng lúa của bà. Cháu đuổi giúp bốn con nhé.' },
      { en: 'Their golden king sleeps near the stream. Defeat him and the fields will be safe.', vi: 'Vua slime vàng ngủ gần bờ suối. Hạ nó thì ruộng sẽ yên.' }] },
  mistforest: { name: 'Sư thầy Trúc Lâm', cls: 'mage', tint: '#c9a46a', pos: [-2.6, -45.6], em: '🎋',
    q: [{ en: 'Calm the bamboo forest. Defeat four restless spirits.', vi: 'Hãy làm yên khu rừng trúc. Hạ bốn linh hồn đang quấy phá.' },
      { en: 'The forest chief guards the northern path. Show him your skill.', vi: 'Thủ lĩnh rừng canh lối phía bắc. Hãy cho hắn thấy tài của con.' }] },
  oldcastle: { name: 'Hiệp sĩ già Arthur', cls: 'knight', tint: '#b9c2cf', pos: [-3.4, -64.8], em: '🏰',
    q: [{ en: 'Our castle fell long ago. Clear four guards from the courtyard.', vi: 'Thành của ta sụp đổ đã lâu. Dọn giúp bốn lính gác ở sân trong.' },
      { en: 'The Bone King sits behind the ruins. End his rule.', vi: 'Vua Xương ngồi sau đống phế tích. Hãy chấm dứt triều đại của hắn.' }] },
  darktemple: { name: 'Nữ tư tế Champa', cls: 'mage', tint: '#d9a6c9', pos: [5.8, -91.8], em: '🪷',
    q: [{ en: 'Purple fire spreads through the temple. Put out four of its keepers.', vi: 'Lửa tím lan khắp đền. Hãy dập tắt bốn kẻ giữ lửa.' },
      { en: 'The three-headed serpent king waits in the arena. Be brave.', vi: 'Xà Vương ba đầu đợi trong đấu trường. Hãy dũng cảm lên.' }] },
  desert: { name: 'Thầy ký lục Amon', cls: 'mage', tint: '#f0d9a0', pos: [4.2, 8.2], em: '📜',
    q: [{ en: 'The tombs are restless. Send four desert creatures back to sleep.', vi: 'Các lăng mộ đang náo động. Đưa bốn sinh vật sa mạc về giấc ngủ.' },
      { en: 'The Stone Sphinx asks riddles to every traveller. Answer it in battle.', vi: 'Nhân Sư Đá đố mọi lữ khách. Hãy trả lời nó bằng trận đấu.' }] },
  jungle: { name: 'Thợ săn Ixchel', cls: 'rogue', tint: '#7fcf8f', pos: [4.2, 8.2], em: '🏹',
    q: [{ en: 'The jungle is too wild tonight. Defeat four beasts near the trail.', vi: 'Đêm nay rừng quá hoang dã. Hạ bốn con thú gần đường mòn.' },
      { en: 'The Sun Jaguar rules the pyramid. Only a true hunter can face it.', vi: 'Báo Thần Mặt Trời cai quản kim tự tháp. Chỉ thợ săn thật sự mới dám đối mặt.' }] },
  fjord: { name: 'Thuyền trưởng Ingrid', cls: 'barbarian', tint: '#c8dcf0', pos: [4.2, 8.2], em: '⛵',
    q: [{ en: 'Our ships are frozen in the bay. Clear four raiders from the shore.', vi: 'Thuyền của chúng tôi bị đóng băng trong vịnh. Dọn bốn kẻ cướp trên bờ.' },
      { en: 'The Frost Giant keeps the winter alive. Break his ice.', vi: 'Khổng Lồ Băng giữ cho mùa đông kéo dài. Hãy phá lớp băng của hắn.' }] },
  marble: { name: 'Triết gia Sophia', cls: 'mage', tint: '#f2f0ea', pos: [4.2, 8.2], em: '🏛️',
    q: [{ en: 'A wise person asks good questions. Win four debates against the guards.', vi: 'Người khôn ngoan biết đặt câu hỏi hay. Thắng bốn cuộc tranh luận với lính gác.' },
      { en: 'The Bronze Titan never listens. Make him hear your words.', vi: 'Khổng Lồ Đồng chẳng bao giờ chịu nghe. Hãy khiến hắn nghe lời bạn.' }] },
  fireland: { name: 'Người giữ lửa Darius', cls: 'rogue_hooded', tint: '#e8a070', pos: [4.2, 8.2], em: '🕯️',
    q: [{ en: 'The sacred fire is out of control. Calm four of its spirits.', vi: 'Ngọn lửa thiêng đã mất kiểm soát. Làm dịu bốn linh hồn lửa.' },
      { en: 'The Phoenix is reborn every hundred years. Prove you deserve its feather.', vi: 'Phượng Hoàng tái sinh mỗi trăm năm. Chứng tỏ bạn xứng đáng với lông của nó.' }] },
  skypalace: { name: 'Tiên ông Mây Trắng', cls: 'mage', tint: '#fff4d6', pos: [4.2, 8.2], em: '☁️',
    q: [{ en: 'Above the clouds, every word matters. Defeat four palace guards.', vi: 'Trên mây, từng lời nói đều có giá trị. Hạ bốn vệ binh cung điện.' },
      { en: 'The Elder Dragon waits at the top of the world. Speak with courage.', vi: 'Rồng Cổ Đại đợi trên đỉnh thế giới. Hãy nói bằng lòng dũng cảm.' }] },
};
export const MAPQ_NEED = [4, 1];
export const mapqReward = (n, step) => (step === 0 ? { gold: 20 + n * 12, orbs: 1 } : { gold: 40 + n * 20, orbs: 2, stones: 1 + Math.ceil(n / 2) });
export const mqOf = (r, id) => ({ step: 0, acc: false, prog: 0, ...(r.mq?.[id] || {}) });
// Dấu trên đầu NPC: ! có nhiệm vụ mới, ? xám đang làm, ? vàng đã xong cần báo cáo
export const markOf = (q, need) => (!q || q.step >= 2 ? '' : !q.acc ? '!' : q.prog >= need ? '?' : '…');

// ---------- Dựng một vùng riêng ----------
const T = {
  desert: { g1: '#e6c88d', g2: '#d8b577', path: '#c49a62', edge: '#c9985a', arena: '#b88d5c', fog: '#f0dbb4', sun: '#ffe2ae', hemi: '#fff1d6', night: 0, part: { c: '#f3dfb0', n: 90, v: [1.4, -0.05, 0.2], s: 0.12 } },
  jungle: { g1: '#4e8b3c', g2: '#3e7a32', path: '#a5946a', edge: '#2e5e2a', arena: '#7c7a64', fog: '#c9e0c2', sun: '#fff0c6', hemi: '#e4ffe0', night: 0.25, part: { c: '#fff08a', n: 60, v: [0, 0.05, 0], s: 0.35, glow: true } },
  fjord: { g1: '#eef3f7', g2: '#dde7ee', path: '#b4c0c9', edge: '#d3dee6', arena: '#a9bccb', fog: '#dde8f2', sun: '#e2f0ff', hemi: '#eef6ff', night: 0.1, part: { c: '#ffffff', n: 160, v: [0.25, -1.1, 0.1], s: 0.14 } },
  marble: { g1: '#b8c88a', g2: '#a6b878', path: '#ece6d6', edge: '#99a96d', arena: '#e2dccb', fog: '#e7eff5', sun: '#fff5df', hemi: '#ffffff', night: 0, part: { c: '#ffffff', n: 40, v: [0.6, 0.02, 0], s: 0.1 } },
  fireland: { g1: '#a9653d', g2: '#935436', path: '#d8b07a', edge: '#6a3a28', arena: '#7d4a33', fog: '#e8b08c', sun: '#ffb070', hemi: '#ffd7b8', night: 0.4, part: { c: '#ffa040', n: 110, v: [0.1, 0.9, 0], s: 0.18, glow: true } },
  skypalace: { g1: '#f6f4ee', g2: '#ebe8e0', path: '#dcb86c', edge: '#ffffff', arena: '#e9d6a8', fog: '#f2ecfb', sun: '#fff4d8', hemi: '#ffffff', night: 0, part: { c: '#ffd6e6', n: 100, v: [0.4, -0.35, 0.15], s: 0.16 } },
};
export const realmTheme = (id) => T[id];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = (n = 6) => new THREE.CylinderGeometry(1, 1, 1, n);
const CYL6 = CYL(6), CYL8 = CYL(8), CYL4 = CYL(4);
const CONE4 = new THREE.ConeGeometry(1, 1, 4), CONE6 = new THREE.ConeGeometry(1, 1, 6), CONE8 = new THREE.ConeGeometry(1, 1, 8);
const ICO = new THREE.IcosahedronGeometry(1, 0), OCT = new THREE.OctahedronGeometry(1, 0);
const TAPER4 = new THREE.CylinderGeometry(0.6, 1, 1, 4); // cột vuông thon (tháp đài)

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const RX = 17, RZ0 = 12, RZ1 = -46; // biên đi lại (toạ độ cục bộ), khớp bề ngang con đường chính
export const ARENA_R = { z: -38, r: 7 };
export const REALM_SPOTS = [[-6, -4], [6.5, -7], [-7.5, -14], [7.5, -17.5], [-4.5, -24.5], [5.5, -27], [0.5, -12]];
const rPath = (z) => 1.8 * Math.sin(((z - RZ0) * Math.PI) / 29); // = 0 ở hai đầu vùng nên lối đi nối liền vùng trước, vùng sau
export const realmPath = rPath;

export function buildRealm(scene, id, quality = 'high') {
  const th = T[id], oz = REALM_Z[id], ox = 0, last = id === 'skypalace', R = rng(9000 - oz), pick = (a) => a[Math.floor(R() * a.length)];
  const hi = quality !== 'low';
  const grp = new THREE.Group(); grp.position.z = oz; scene.add(grp);
  const col = { circles: [], boxes: [] }; // gộp vào va chạm của cả thế giới
  const circ = (x, z, r) => col.circles.push({ x, z: oz + z, r });
  const boxC = (x0, z0, x1, z1) => col.boxes.push({ minX: x0, minZ: oz + z0, maxX: x1, maxZ: oz + z1 });
  // vùng trống: lối đi, chỗ xuất hiện, đấu trường, chỗ quái đứng
  const free = (x, z, r = 1) => {
    if (Math.abs(x - rPath(z)) < 2.2 + r) return false;
    if (Math.hypot(x, z - 8) < 5.5 + r) return false;
    if (Math.hypot(x, z - ARENA_R.z) < ARENA_R.r + 1.5 + r) return false;
    if (REALM_SPOTS.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 2.6 + r)) return false;
    return true;
  };

  // mặt đất: phẳng trong biên, dốc lên thành đồi ngoài biên
  const gg = new THREE.PlaneGeometry(76, RZ0 - RZ1, 60, 46).rotateX(-Math.PI / 2).translate(0, 0, (RZ0 + RZ1) / 2);
  const p = gg.attributes.position, colr = new Float32Array(p.count * 3), c = new THREE.Color(), c1 = new THREE.Color(th.g1), c2 = new THREE.Color(th.g2), cp = new THREE.Color(th.path), ce = new THREE.Color(th.edge), ca = new THREE.Color(th.arena);
  // hai đầu vùng pha dần sang màu đất vùng trước / vùng sau để chỗ nối không thành đường ranh gắt
  const ORDER = Object.keys(REALM_Z), at = ORDER.indexOf(id);
  const cPrev = new THREE.Color(at ? T[ORDER[at - 1]].g1 : '#5d5466'), cNext = at < ORDER.length - 1 ? new THREE.Color(T[ORDER[at + 1]].g1) : null;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const ex = Math.max(0, Math.abs(x) - RX - 0.6), ez = last ? Math.max(0, RZ1 + 3 - z) * 1.6 : 0; // chỉ vùng cuối có đồi chắn phía bắc
    const n = Math.sin(x * 0.45 + 1.3) * Math.cos(z * 0.31) * 0.5 + Math.sin(x * 1.1 + z * 0.7) * 0.25;
    p.setY(i, (ex + ez > 0 ? 0.16 * (ex * ex + ez * ez) + n * 0.7 : n * 0.05) - 0.02);
    c.copy(c1).lerp(c2, n * 0.5 + 0.5);
    if (ex + ez > 0) c.lerp(ce, Math.min(1, (ex + ez) * 0.25));
    if (z > RZ0 - 8) c.lerp(cPrev, Math.min(1, (z - (RZ0 - 8)) / 8) * 0.5);
    if (cNext && z < RZ1 + 8) c.lerp(cNext, Math.min(1, (RZ1 + 8 - z) / 8) * 0.5);
    const dp = Math.abs(x - rPath(z));
    if (dp < 1.6) c.lerp(cp, Math.max(0, Math.min(1, (1.6 - dp) / 0.8)) * 0.9);
    const da = Math.hypot(x, z - ARENA_R.z);
    if (da < ARENA_R.r + 0.5) c.lerp(ca, ((Math.floor(da * 1.3) & 1) ? 0.85 : 0.65));
    mute(c); colr[i * 3] = c.r; colr[i * 3 + 1] = c.g; colr[i * 3 + 2] = c.b;
  }
  gg.setAttribute('color', new THREE.BufferAttribute(colr, 3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.userData.noCast = true; ground.receiveShadow = true; grp.add(ground);

  const B = new Builder();
  const add = (...a) => B.add(...a);
  const glows = [];
  // đấu trường: vòng cột theo nền văn hoá + lối vào phía nam
  const arenaPillar = { desert: '#d9bd85', jungle: '#8a8a6e', fjord: '#8fa4b6', marble: '#f2efe6', fireland: '#c98a4c', skypalace: '#d8423a' }[id];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31, x = Math.cos(a) * (ARENA_R.r + 0.9), z = ARENA_R.z + Math.sin(a) * (ARENA_R.r + 0.9);
    if (Math.abs(z - ARENA_R.z) > ARENA_R.r * 0.75 && Math.abs(x) < 3.2) continue; // lối vào phía nam và lối ra phía bắc
    const h = i % 3 === 2 ? 1.6 : 3.2;
    add(id === 'fjord' ? OCT : id === 'jungle' ? CYL4 : CYL8, arenaPillar, x, h / 2, z, a, 0, 0, id === 'fjord' ? 0.5 : 0.38, h / (id === 'fjord' ? 2 : 1), id === 'fjord' ? 0.5 : 0.38);
    circ(x, z, 0.55);
  }

  // cây/vật trang trí theo văn hoá: hàm trả về bán kính va chạm
  const flora = {
    desert(x, z, s) { // cây cọ
      const h = 3.2 * s; for (let k = 0; k < 4; k++) add(CYL6, '#9a7a4a', x + k * 0.08 * s, (k + 0.5) * h / 4, z, 0, 0, k * 0.05, 0.16 * s, h / 4, 0.16 * s);
      for (let k = 0; k < 6; k++) add(CONE4, k % 2 ? '#5f9a3a' : '#4d8a30', x + 0.3 * s, h + 0.1, z, k * 1.05, 1.25, 0, 0.32 * s, 1.9 * s, 0.07 * s);
      return 0.4 * s;
    },
    jungle(x, z, s) { // cây rừng tán nhiều tầng
      const h = 3.6 * s; add(CYL6, '#6b4a2c', x, h / 2, z, 0, 0, 0, 0.28 * s, h, 0.28 * s);
      for (let k = 0; k < 3; k++) add(ICO, k % 2 ? '#2f7a35' : '#3e8f3e', x + (R() - 0.5) * s, h - 0.2 + k * 0.6 * s, z + (R() - 0.5) * s, R() * 6, 0, 0, (1.6 - k * 0.35) * s, (0.8 - k * 0.12) * s, (1.6 - k * 0.35) * s);
      return 0.5 * s;
    },
    fjord(x, z, s) { // thông tuyết
      add(CYL6, '#5a3c28', x, 0.4 * s, z, 0, 0, 0, 0.18 * s, 0.8 * s, 0.18 * s);
      for (let k = 0; k < 3; k++) { add(CONE8, '#2f5a48', x, (1.1 + k * 0.85) * s, z, 0, 0, 0, (1.3 - k * 0.32) * s, 1.3 * s, (1.3 - k * 0.32) * s); add(CONE8, '#ffffff', x, (1.45 + k * 0.85) * s, z, 0, 0, 0, (0.8 - k * 0.2) * s, 0.6 * s, (0.8 - k * 0.2) * s); }
      return 0.6 * s;
    },
    marble(x, z, s) { // cây ô liu hoặc bách
      if (R() < 0.4) { add(CONE8, '#3c5a34', x, 2.0 * s, z, 0, 0, 0, 0.45 * s, 4 * s, 0.45 * s); return 0.4 * s; }
      add(CYL6, '#7a6a52', x, 0.8 * s, z, 0, 0, 0.25, 0.16 * s, 1.6 * s, 0.16 * s);
      for (let k = 0; k < 3; k++) add(ICO, '#8fa27a', x + (k - 1) * 0.6 * s, 1.9 * s + (k % 2) * 0.3, z + (R() - 0.5) * 0.6, R() * 6, 0, 0, 0.8 * s, 0.55 * s, 0.8 * s);
      return 0.5 * s;
    },
    fireland(x, z, s) { // bách cao sẫm
      add(CONE8, '#2c4a2e', x, 2.2 * s, z, 0, 0, 0, 0.42 * s, 4.4 * s, 0.42 * s); add(CYL6, '#4a2e1e', x, 0.15, z, 0, 0, 0, 0.14 * s, 0.3, 0.14 * s);
      return 0.4 * s;
    },
    skypalace(x, z, s) { // anh đào trên mây
      add(CYL6, '#5a3a2e', x, 0.9 * s, z, 0, 0, 0.15, 0.16 * s, 1.8 * s, 0.16 * s);
      for (let k = 0; k < 3; k++) add(ICO, k % 2 ? '#ffc3d8' : '#ffb0cc', x + (k - 1) * 0.55 * s, 2.1 * s + (k % 2) * 0.35, z + (R() - 0.5) * 0.6, R() * 6, 0, 0, 0.85 * s, 0.6 * s, 0.85 * s);
      return 0.5 * s;
    },
  }[id];
  for (let i = 0; i < 90; i++) {
    const x = (R() * 2 - 1) * (RX + 6), z = RZ1 + 1 + R() * (RZ0 - RZ1 - 2);
    const inside = Math.abs(x) < RX && z > RZ1 && z < RZ0;
    if (inside && (!free(x, z, 1.2) || (Math.abs(x) < 11 && R() < 0.65))) continue;
    const r = flora(x, z, 0.85 + R() * 0.5);
    if (inside) circ(x, z, r);
  }

  // công trình đặc trưng từng nền văn hoá
  const L = {
    desert() {
      for (const [x, z, s] of [[-27, -36, 12], [26, -18, 11], [29, 4, 8], [-26, -8, 9]]) add(CONE4, '#e0c088', x, s / 2, z, Math.PI / 4, 0, 0, s * 0.95, s, s * 0.95); // kim tự tháp
      for (const sd of [-1, 1]) { add(TAPER4, '#cfa86c', sd * 5.2, 3, -31.5, Math.PI / 4, 0, 0, 0.42, 6, 0.42); add(CONE4, '#ffd36b', sd * 5.2, 6.25, -31.5, Math.PI / 4, 0, 0, 0.32, 0.5, 0.32); circ(sd * 5.2, -31.5, 0.6); } // tháp đài
      for (let z = 2; z > -28; z -= 7) for (const sd of [-1, 1]) { const x = rPath(z) + sd * 4.2; add(CYL8, '#e3c995', x, 1.5, z, 0, 0, 0, 0.32, 3, 0.32); add(CYL8, '#4f9ab0', x, 3.1, z, 0, 0, 0, 0.5, 0.25, 0.5); circ(x, z, 0.45); } // cột hoa sen
      for (const sd of [-1, 1]) { add(BOX, '#d6b67c', sd * 10, 0.6, -20, 0, 0, 0, 1.6, 1.2, 2.2); add(BOX, '#d6b67c', sd * 10, 2.0, -20.4, 0, 0, 0, 1.1, 1.8, 1.0); add(BOX, '#3f6aa0', sd * 10, 2.7, -20.4, 0, 0, 0, 1.25, 0.6, 1.1); circ(sd * 10, -20, 1.4); } // tượng ngồi
      add(new THREE.CylinderGeometry(1, 1, 0.1, 18), '#4fb0d0', 9, 0.02, 4, 0, 0, 0, 2.6, 1, 2.6); circ(9, 4, 2.6); // ốc đảo
      for (let k = 0; k < 4; k++) flora(9 + Math.cos(k * 1.6) * 3.4, 4 + Math.sin(k * 1.6) * 3.4, 0.9);
    },
    jungle() {
      const step = (x, z, s, n, col) => { for (let k = 0; k < n; k++) add(BOX, k % 2 ? col : '#9b9878', x, s * (k + 0.5) * 0.5, z, 0, 0, 0, s * (1 - k * 0.16), s * 0.5, s * (1 - k * 0.16)); add(BOX, '#c25a3a', x, s * n * 0.5 + s * 0.3, z, 0, 0, 0, s * 0.3, s * 0.6, s * 0.3); add(BOX, '#b9b394', x, s * n * 0.25, z + s * 0.5, 0, 0, 0, s * 0.22, s * n * 0.5, s * 0.25); };
      step(-26, -28, 12, 5, '#a8a486'); step(-11.5, -18, 5, 4, '#9c9a7c'); boxC(-14.5, -21, -8.5, -15);
      for (const [x, z] of [[9.5, -10], [-9.5, -30], [10, -26]]) { add(BOX, '#8a8a72', x, 1.1, z, 0.3, 0, 0, 1.6, 2.2, 1.4); add(BOX, '#3a3a30', x, 1.4, z + 0.72, 0.3, 0, 0, 1.0, 0.18, 0.05); add(BOX, '#3a3a30', x, 0.85, z + 0.72, 0.3, 0, 0, 0.6, 0.12, 0.05); circ(x, z, 1.2); } // đầu tượng đá
    },
    fjord() {
      const house = (x, z, rot) => { add(BOX, '#7a5236', x, 1.1, z, rot, 0, 0, 3.4, 2.2, 6.4); add(CONE4, '#5a3a26', x, 3.2, z, rot + Math.PI / 4, 0, 0, 3.0, 2.2, 4.6); add(CONE4, '#ffffff', x, 3.55, z, rot + Math.PI / 4, 0, 0, 2.4, 1.5, 3.8); add(BOX, '#3a2a1e', x, 0.8, z + 3.2, rot, 0, 0, 1.0, 1.6, 0.1); };
      house(-10.5, -6, 0); boxC(-12.4, -9.4, -8.6, -2.6); house(10.5, -16, 0); boxC(8.6, -19.4, 12.4, -12.6);
      for (const [x, z] of [[-5.5, -30], [6, -2], [-12, -24]]) { add(ICO, '#8a9aa6', x, 1.2, z, R() * 3, 0, 0, 0.6, 1.5, 0.3); circ(x, z, 0.7); } // đá khắc
      for (let k = 0; k < 10; k++) { const x = (k % 2 ? 1 : -1) * (RX + 8 + R() * 4), z = -42 + R() * 50; add(ICO, '#ffffff', x, 2, z, R() * 3, 0, 0, 5 + R() * 4, 4 + R() * 5, 5 + R() * 4); } // núi băng
      for (let k = 0; k < 14; k++) { const x = (R() * 2 - 1) * 14, z = -42 + R() * 50; if (!free(x, z, 0.6)) continue; add(OCT, '#bfe8ff', x, 0.7, z, R() * 3, 0, 0, 0.35, 0.9, 0.35); glows.push(x, 0.9, z, '#9fdcff'); circ(x, z, 0.4); } // tinh thể băng
    },
    marble() {
      const temple = (x, z, s) => {
        for (let k = 0; k < 3; k++) add(BOX, '#efebe0', x, 0.2 * s + k * 0.4 * s, z, 0, 0, 0, (10 - k) * s, 0.4 * s, (6 - k) * s);
        for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) add(CYL8, '#f7f4ec', x + (i - 2.5) * 1.45 * s, 3.0 * s, z + sd * 1.7 * s, 0, 0, 0, 0.32 * s, 3.6 * s, 0.32 * s);
        add(BOX, '#eae5d8', x, 5.0 * s, z, 0, 0, 0, 9 * s, 0.5 * s, 4.6 * s);
        add(CONE4, '#e3ddcc', x, 5.9 * s, z, Math.PI / 4, 0, 0, 6.6 * s, 1.3 * s, 3.4 * s);
        add(BOX, '#5f86b8', x, 4.75 * s, z + 2.32 * s, 0, 0, 0, 8.6 * s, 0.22 * s, 0.05);
      };
      temple(27, -22, 1.2);
      temple(-12.5, -20, 0.55); boxC(-15.5, -22, -9.5, -18);
      for (const [x, z, h] of [[9, -8, 2.2], [10.5, -12, 1.2], [-8, -33, 1.8], [9.5, -30, 3]]) { add(CYL8, '#f2efe6', x, h / 2, z, 0, 0, 0, 0.36, h, 0.36); circ(x, z, 0.5); } // cột đổ
      for (const [x, z] of [[-6.5, 4], [7, 0]]) { add(ICO, '#c8743c', x, 0.55, z, 0, 0, 0, 0.42, 0.55, 0.42); add(CYL8, '#c8743c', x, 1.15, z, 0, 0, 0, 0.15, 0.35, 0.15); circ(x, z, 0.5); } // vò gốm
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(30, RZ0 - RZ1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5fa8d8' })); sea.position.set(-36, 0.5, (RZ0 + RZ1) / 2); sea.userData.noCast = true; grp.add(sea);
    },
    fireland() {
      // cổng vòm nhọn lát gạch xanh ngọc
      for (const sd of [-1, 1]) { add(BOX, '#c79a62', sd * 3.6, 2.6, -2, 0, 0, 0, 1.6, 5.2, 1.4); add(BOX, '#2f9aa0', sd * 3.6, 2.6, -1.25, 0, 0, 0, 1.2, 4.4, 0.1); circ(sd * 3.6, -2, 1.1); add(BOX, '#c79a62', sd * 1.5, 5.7, -2, 0, 0, sd * -0.55, 3.0, 0.8, 1.4); }
      add(BOX, '#c79a62', 0, 6.6, -2, 0, 0, 0, 8.8, 1.2, 1.4);
      // bệ lửa thiêng quanh đấu trường và dọc lối
      const altar = (x, z) => { add(BOX, '#8a5a3a', x, 0.4, z, 0, 0, 0, 1.2, 0.8, 1.2); add(CYL8, '#b07a4a', x, 1.2, z, 0, 0, 0, 0.35, 1.0, 0.35); add(CYL8, '#6a3a26', x, 1.8, z, 0, 0, 0, 0.6, 0.2, 0.6); glows.push(x, 2.2, z, '#ffa040'); circ(x, z, 0.8); };
      for (const [x, z] of [[-4.5, -15], [4.5, -15], [-5, -31], [5, -31]]) altar(x, z);
      add(CONE8, '#5a3226', -31, 6, -24, 0, 0, 0, 10, 12, 10); add(CONE8, '#ff7a2a', -31, 11.6, -24, Math.PI, 0, 0, 1.6, 1.2, 1.6); glows.push(-31, 12.5, -24, '#ff6a2a'); // núi lửa
    },
    skypalace() {
      const roof = (x, y, z, w, col) => { add(CONE4, col, x, y, z, Math.PI / 4, 0, 0, w, 0.9, w); add(BOX, '#d8b04a', x, y - 0.45, z, 0, 0, 0, w * 1.35, 0.1, w * 1.35); };
      const pagoda = (x, z, s) => { for (let k = 0; k < 3; k++) { const w = (3.6 - k * 0.8) * s; add(BOX, '#c8382e', x, (1 + k * 2.2) * s, z, 0, 0, 0, w * 0.9, 2 * s, w * 0.9); roof(x, (2.5 + k * 2.2) * s, z, w * 1.05, '#3a6a5e'); } add(CONE8, '#ffd46b', x, 8.4 * s, z, 0, 0, 0, 0.2 * s, 1.4 * s, 0.2 * s); };
      pagoda(26, -24, 1.4); pagoda(-12, -14, 0.6); boxC(-14.2, -16.2, -9.8, -11.8);
      const gate = (z) => { for (const sd of [-1, 1]) { add(CYL8, '#d8423a', rPath(z) + sd * 2.8, 2.2, z, 0, 0, 0, 0.26, 4.4, 0.26); circ(rPath(z) + sd * 2.8, z, 0.4); } add(BOX, '#2a2a2a', rPath(z), 4.6, z, 0, 0, 0.04, 7.4, 0.35, 0.6); add(BOX, '#d8423a', rPath(z), 3.9, z, 0, 0, 0, 6.2, 0.25, 0.4); };
      gate(1.5); gate(-28.5);
      for (let k = 0; k < 18; k++) { const x = (k % 2 ? 1 : -1) * (RX + 7 + R() * 6), z = -44 + R() * 54; add(ICO, '#ffffff', x, 1 + R() * 2, z, R() * 3, 0, 0, 4 + R() * 3, 2 + R() * 1.5, 4 + R() * 3); } // biển mây
      for (const [x, z] of [[9, -6], [-7, -24], [10, -24]]) { add(BOX, '#d8423a', x, 1.3, z, 0, 0, 0, 0.5, 0.7, 0.5); add(CONE4, '#3a6a5e', x, 1.9, z, Math.PI / 4, 0, 0, 0.55, 0.45, 0.55); glows.push(x, 1.3, z, '#ffcf7a'); add(CYL6, '#5a3a2e', x, 0.5, z, 0, 0, 0, 0.08, 1, 0.08); circ(x, z, 0.4); } // đèn đá
    },
  };
  L[id]();
  // đá rải rác (màu theo vùng)
  const rockC = { desert: '#caa06a', jungle: '#6e7a5a', fjord: '#9fb0bf', marble: '#d6d1c4', fireland: '#5a3a2e', skypalace: '#e6e2f4' }[id];
  for (let i = 0; i < 26; i++) { const x = (R() * 2 - 1) * RX, z = RZ1 + R() * (RZ0 - RZ1); if (!free(x, z, 0.8)) continue; const s = 0.4 + R() * 0.7; add(ICO, rockC, x, s * 0.4, z, R() * 3, 0, 0, s, s * 0.7, s); if (s > 0.8) circ(x, z, s * 0.8); }
  const mesh = B.mesh(); mesh.castShadow = hi; mesh.receiveShadow = true; grp.add(mesh);
  let grass = null;
  // bụi cỏ có gió, rạp theo bước chân (toạ độ thế giới để shader so với vị trí nhân vật)
  const GC = { desert: [['#b9a66a', '#cdb57a'], 0.2], jungle: [['#3f8f3a', '#58a845', '#4a9a3c'], 1], marble: [['#9fb46a', '#b5c47a'], 0.8], fireland: [['#a5733e', '#8a5e34'], 0.4], skypalace: [['#ffc7dc', '#f4f0e6', '#ffd8e6'], 0.7] }[id];
  if (GC) {
    const n = Math.round((hi ? 900 : 300) * GC[1]);
    const gi = new Inst(new THREE.ConeGeometry(0.07, 0.42, 3).translate(0, 0.21, 0), swayMat(0.3, true), n);
    for (let i = 0; i < n * 3 && gi.n < n; i++) {
      const x = (R() * 2 - 1) * (RX - 0.5), z = RZ1 + R() * (RZ0 - RZ1);
      if (Math.abs(x - rPath(z)) < 1.3 || Math.hypot(x, z - ARENA_R.z) < ARENA_R.r) continue;
      const k = 0.8 + R() * 0.9;
      for (let j = 0; j < 3; j++) gi.add(x + (R() - 0.5) * 0.4, 0, oz + z + (R() - 0.5) * 0.4, k, k * (0.8 + R() * 0.6), k, pick(GC[0]), R() * 6, (R() - 0.5) * 0.4);
    }
    const gm = gi.done(); gm.userData.noCast = true; scene.add(gm); grass = gm;
  }

  // ánh sáng đèn/lửa
  let glowPts = null;
  if (glows.length) {
    const pos = [], cols = [];
    for (let i = 0; i < glows.length; i += 4) { pos.push(glows[i], glows[i + 1], glows[i + 2]); const cc = new THREE.Color(glows[i + 3]); cols.push(cc.r, cc.g, cc.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    glowPts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
    grp.add(glowPts);
  }
  // hạt bay theo vùng: cát, đom đóm, tuyết, bụi sáng, tàn lửa, cánh hoa
  const P = th.part, NP = hi ? P.n : Math.round(P.n / 3);
  const pp = new Float32Array(NP * 3), pv = [];
  for (let i = 0; i < NP; i++) { pp[i * 3] = (R() - 0.5) * 26; pp[i * 3 + 1] = R() * 7; pp[i * 3 + 2] = (R() - 0.5) * 30; pv.push(R() * 6.28); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: P.s, map: P.glow ? glowTex() : canvasTex(32, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 12, 0, 7); x.fill(); }), color: P.c, transparent: true, depthWrite: false, opacity: 0.85, blending: P.glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false; scene.add(pts);

  return {
    id, oz, colliders: col, group: grp,
    spots: REALM_SPOTS.map(([x, z]) => [x, oz + z]),
    boss: [0, oz + ARENA_R.z - 1], portal: [-4.2, oz + 9.2], npc: [MAP_NPC[id].pos[0], oz + MAP_NPC[id].pos[1]], spawn: [0, oz + 7],
    update(dt, t, hero) {
      // sương mù che hết sau ~64 m: vùng ở xa thì ẩn hẳn để không tốn lượt vẽ (camera nhìn xa 120 m)
      const near = hero.z < oz + 12 + 70 && hero.z > oz - 46 - 30;
      if (grp.visible !== near) { grp.visible = near; if (grass) grass.visible = near; }
      const on = hero.z <= oz + 20 && hero.z > oz - 54;
      pts.visible = on; if (!on) return;
      const a = pg.attributes.position;
      for (let i = 0; i < NP; i++) {
        let x = a.getX(i) + (P.v[0] + Math.sin(t + pv[i]) * 0.3) * dt, y = a.getY(i) + P.v[1] * dt + (P.glow ? Math.sin(t * 1.3 + pv[i]) * 0.01 : 0), z = a.getZ(i) + P.v[2] * dt;
        if (y < 0 || y > 8 || Math.abs(x - hero.x) > 14 || Math.abs(z - hero.z) > 16) { x = hero.x + (Math.random() - 0.5) * 26; y = P.v[1] > 0 ? Math.random() * 1.5 : 2 + Math.random() * 6; z = hero.z + (Math.random() - 0.5) * 30; }
        a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true;
      if (glowPts) glowPts.material.opacity = 0.6 + Math.sin(t * 3) * 0.12;
    },
  };
}

// Cổng Thời Không: vòng đá + màng sáng xoay, dùng như một "NPC" (giao diện giống nhân vật: obj, play, update, busy)
export function makePortal(color = '#8f7bff') {
  const obj = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#8a8478', flatShading: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.22, 6, 14), stone); ring.position.y = 1.55; ring.castShadow = true; obj.add(ring);
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.7), stone); b.position.set(sd * 1.1, 0.25, 0); obj.add(b); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.08, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  disc.position.y = 1.55; obj.add(disc);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  glow.position.y = 1.55; glow.scale.setScalar(3.4); obj.add(glow);
  const runes = [];
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: '#e8e0ff' })); obj.add(r); runes.push(r); }
  let t = 0;
  return { obj, play() {}, busy: () => false, setTint() {}, update(dt) {
    t += dt; disc.material.opacity = 0.45 + Math.sin(t * 2.4) * 0.12; disc.rotation.z = t * 0.6; glow.material.opacity = 0.6 + Math.sin(t * 2) * 0.2;
    runes.forEach((r, i) => { const a = t * 1.2 + (i / 6) * Math.PI * 2; r.position.set(Math.cos(a) * 1.55, 1.55 + Math.sin(a) * 1.55, 0); r.rotation.y = t * 3; });
  } };
}
