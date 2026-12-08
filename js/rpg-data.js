// Dữ liệu Thế giới Phiêu lưu 2D (Phase 7 · Chặng 1 + Chặng 2: MapleStory × Ghost Online × Pokémon).
// 5 vùng đất A1→C2, 10 loài Linh thú tiến hoá 3 bậc, Lò rèn vũ khí 5 cấp, 6 nhiệm vụ NPC · 100% offline.

export const RPG_MOBS = {
  slime: {
    id: 'slime', name: 'Slime Xanh', evoNames: ['Slime Xanh', 'Đại Slime Ngọc', 'Vua Slime Hoàng Kim'],
    en: 'Green Slime', elem: 'Thảo', color: '#22c55e',
    hp: 45, atk: 8, exp: 8, gold: 12, catchBase: 0.56, lv: 'A1',
    desc: 'Sinh vật nảy tưng tưng ở Đồng Cỏ, hay giấu các từ vựng cơ bản.',
  },
  bat: {
    id: 'bat', name: 'Dơi Đêm', evoNames: ['Dơi Đêm', 'Dơi Huyền Ảo', 'Chúa Tể Bóng Đêm'],
    en: 'Night Bat', elem: 'Gió', color: '#8b5cf6',
    hp: 55, atk: 10, exp: 10, gold: 15, catchBase: 0.48, lv: 'A2',
    desc: 'Bay lượn nhanh trên các bệ cao, rất nhạy với phát âm.',
  },
  'kd-crab': {
    id: 'kd-crab', name: 'Cua Đá', evoNames: ['Cua Đá', 'Cua Giáp Sắt', 'Thần Cua Nham Thạch'],
    en: 'Stone Crab', elem: 'Thổ', color: '#f97316',
    hp: 62, atk: 11, exp: 11, gold: 16, catchBase: 0.46, lv: 'A2',
    desc: 'Mai đá vững chắc, cần chuỗi combo trả lời đúng để phá giáp.',
  },
  goblin: {
    id: 'goblin', name: 'Yêu Tinh Xanh', evoNames: ['Yêu Tinh Xanh', 'Chiến Binh Yêu Tinh', 'Thủ Lĩnh Tinh Linh'],
    en: 'Forest Goblin', elem: 'Lửa', color: '#65a30d',
    hp: 72, atk: 12, exp: 13, gold: 20, catchBase: 0.42, lv: 'A2',
    desc: 'Thường canh giữ rương kho báu trên tầng cao Đồng Cỏ.',
  },
  'kd-spider': {
    id: 'kd-spider', name: 'Nhện Sương', evoNames: ['Nhện Sương', 'Nhện Ngọc Lục', 'Nữ Hoàng Tơ Sương'],
    en: 'Mist Spider', elem: 'Thảo', color: '#0f766e',
    hp: 85, atk: 14, exp: 15, gold: 24, catchBase: 0.38, lv: 'B1',
    desc: 'Giăng tơ giữa rừng thông mù sương kiểu Ghost Online.',
  },
  skeleton: {
    id: 'skeleton', name: 'Kỵ Sĩ Xương', evoNames: ['Kỵ Sĩ Xương', 'Hộ Vệ Cốt Giáp', 'Tướng Quân Bất Tử'],
    en: 'Bone Knight', elem: 'Thép', color: '#64748b',
    hp: 96, atk: 15, exp: 17, gold: 28, catchBase: 0.35, lv: 'B1',
    desc: 'Chiến binh cổ bảo vệ các phiến đá khắc collocation.',
  },
  'kd-ghost': {
    id: 'kd-ghost', name: 'U Hồn Thanh Âm', evoNames: ['U Hồn Thanh Âm', 'Linh Hồn Bùa Cổ', 'Linh Vương Thanh Âm'],
    en: 'Wisp Ghost', elem: 'Hồn', color: '#38bdf8',
    hp: 108, atk: 16, exp: 19, gold: 32, catchBase: 0.33, lv: 'B2',
    desc: 'Linh hồn mang lá bùa vàng trên trán, lơ lửng dưới ánh đèn lồng.',
  },
  'kd-ogre': {
    id: 'kd-ogre', name: 'Thủ Lĩnh Rừng Sương', evoNames: ['Thủ Lĩnh Rừng Sương', 'Chiến Thần Ogre', 'Bá Vương Rừng Già'],
    en: 'Mist Ogre', elem: 'Hồn', color: '#dc2626',
    hp: 145, atk: 20, exp: 28, gold: 55, catchBase: 0.26, lv: 'B2', boss: true,
    desc: 'Boss vùng Rừng Sương — thu phục được sẽ là trợ thủ cực ngầu!',
  },
  'dark-knight': {
    id: 'dark-knight', name: 'Hiệp Sĩ Bóng Tối', evoNames: ['Hiệp Sĩ Bóng Tối', 'Kỵ Sĩ Hoàng Hôn', 'Thánh Kỵ Sĩ Bóng Đêm'],
    en: 'Dark Knight', elem: 'Ám', color: '#7c3aed',
    hp: 132, atk: 19, exp: 24, gold: 44, catchBase: 0.28, lv: 'C1',
    desc: 'Tuần tra dọc tường Thành Cổ lúc hoàng hôn đỏ rực.',
  },
  'boss-dragon': {
    id: 'boss-dragon', name: 'Rồng Cổ Đại', evoNames: ['Rồng Cổ Đại', 'Hỏa Long Vương', 'Thần Long Ngôn Ngữ'],
    en: 'Elder Dragon', elem: 'Long', color: '#ef4444',
    hp: 195, atk: 24, exp: 42, gold: 90, catchBase: 0.22, lv: 'C2', boss: true,
    desc: 'Boss tối thượng tại Đền Bóng Tối C1–C2. Biểu tượng đỉnh cao của nhà thám hiểm IELTS!',
  },
};

export const RPG_FORGE = [
  { lv: 1, name: 'Vũ khí Thép rèn (+1)', gold: 40, bonus: 4, qs: 2 },
  { lv: 2, name: 'Vũ khí Bạc ánh trăng (+2)', gold: 90, bonus: 8, qs: 2 },
  { lv: 3, name: 'Vũ khí Hoàng kim (+3)', gold: 160, bonus: 13, qs: 3 },
  { lv: 4, name: 'Vũ khí Tinh thạch lam (+4)', gold: 260, bonus: 19, qs: 3 },
  { lv: 5, name: 'Thần khí rực lửa (+5)', gold: 400, bonus: 26, qs: 3 },
];

export const RPG_QUESTS = [
  {
    id: 'q_meadow3', em: '🌿', title: 'Chương 1: Dọn dẹp Đồng Cỏ',
    desc: 'Đánh bại 3 quái vật ở Đồng Cỏ A1–A2 bằng câu hỏi IELTS.',
    type: 'kill_zone', target: 'meadow', need: 3,
    reward: { gold: 45, exp: 20, orbs: 2 },
  },
  {
    id: 'q_catch1', em: '🔮', title: 'Chương 2: Người Bạn Đồng Hành',
    desc: 'Đánh yếu máu rồi ném Linh Cầu thu phục 1 Linh thú bất kỳ.',
    type: 'catch', need: 1,
    reward: { gold: 50, exp: 25, orbs: 2 },
  },
  {
    id: 'q_chest2', em: '🎁', title: 'Chương 3: Thợ Săn Kho Báu',
    desc: 'Leo bệ cao và giải câu hỏi mở 2 rương kho báu trên bản đồ.',
    type: 'chest', need: 2,
    reward: { gold: 60, exp: 25, orbs: 2 },
  },
  {
    id: 'q_ghost2', em: '👻', title: 'Chương 4: Trừ Tà Rừng Sương',
    desc: 'Đánh bại 2 quái vật tại Rừng Sương B1–B2 (cổng phía đông Đồng Cỏ).',
    type: 'kill_zone', target: 'mistforest', need: 2,
    reward: { gold: 80, exp: 35, orbs: 3 },
  },
  {
    id: 'q_forge1', em: '⚒️', title: 'Chương 5: Thử Lửa Lò Rèn',
    desc: 'Gặp Thợ rèn ở Làng và cường hoá vũ khí lên ít nhất +1.',
    type: 'weapon', need: 1,
    reward: { gold: 70, exp: 30, orbs: 2 },
  },
  {
    id: 'q_dragon', em: '🐉', title: 'Chương 6: Chinh Phục Rồng Cổ Đại',
    desc: 'Tiến vào Đền Bóng Tối C1–C2 và đánh bại hoặc thu phục Rồng Cổ Đại!',
    type: 'kill_mob', target: 'boss-dragon', need: 1,
    reward: { gold: 180, exp: 65, orbs: 5 },
  },
];

export const RPG_ZONES = {
  village: {
    id: 'village', name: 'Làng Khởi Nguyên', sub: 'Khu an toàn · Nhà Nấm Henesys, NPC & Lò rèn',
    theme: 'day', width: 1120, groundY: 222,
    sky: ['#7dd3fc', '#bae6fd', '#fef9c3'], hill: ['#93c5fd', '#6ee7b7'], ground: ['#4ade80', '#9a6b46', '#6b4423'],
    mist: 'rgba(255,255,255,.18)',
    spawn: { x: 136, y: 180 },
    platforms: [
      { x: 0, y: 222, w: 1120, h: 46, main: true },
      { x: 390, y: 152, w: 240, h: 16 },
      { x: 690, y: 118, w: 195, h: 16 },
    ],
    ladders: [
      { x: 424, y1: 152, y2: 222 },
      { x: 726, y1: 118, y2: 152 },
    ],
    props: [
      { kind: 'maple_tree', x: 26, y: 148, autumn: true },
      { kind: 'mushroom_house', x: 108, y: 150 },
      { kind: 'lantern', x: 256, y: 180 },
      { kind: 'maple_tree', x: 306, y: 148 },
      { kind: 'timber_house', x: 514, y: 80 },
      { kind: 'lantern', x: 648, y: 180 },
      { kind: 'mushroom_house', x: 792, y: 46 },
      { kind: 'maple_tree', x: 890, y: 148, autumn: true },
      { kind: 'signpost', x: 966, y: 184 },
    ],
    npcs: [
      {
        id: 'elder', name: 'Trưởng làng', role: 'quest', x: 204, y: 182,
        en: 'Welcome back, adventurer! Practice IELTS every day to unlock new lands.',
        vi: 'Chào mừng trở lại! Nhận chuỗi nhiệm vụ 6 chương và khám phá từ Làng đến Đền Rồng nhé.',
      },
      {
        id: 'merchant', name: 'Thương nhân', role: 'shop', x: 472, y: 112,
        en: 'Stock up on Word Orbs and potions before heading into the wild!',
        vi: 'Đổi vàng lấy Linh Cầu để thu phục 10 loài Linh thú tiến hoá kiểu Pokémon!',
      },
      {
        id: 'blacksmith', name: 'Thợ rèn', role: 'forge', x: 688, y: 182,
        en: 'Pass my IELTS anvil trial to forge a glowing weapon!',
        vi: 'Vượt thử thách 2–3 câu IELTS để rèn vũ khí phát sáng, tăng sát thương thật ngay trên tay!',
      },
    ],
    chests: [
      { id: 'c_village_tower', x: 746, y: 88, lv: 'A1', gold: 25, exp: 10, orbs: 1 },
    ],
    portals: [
      { x: 1054, y: 168, to: 'meadow', label: 'Đồng Cỏ A1–A2 →', spawnX: 96, spawnY: 180 },
    ],
    mobs: [],
  },

  meadow: {
    id: 'meadow', name: 'Đồng Cỏ A1–A2', sub: 'Bãi săn 1 · Slime, Dơi Đêm, Cua Đá, Yêu Tinh',
    theme: 'meadow', width: 1280, groundY: 222,
    sky: ['#60a5fa', '#bae6fd', '#fde68a'], hill: ['#86efac', '#4ade80'], ground: ['#22c55e', '#8d5d38', '#5c3a21'],
    mist: 'rgba(254,249,195,.18)',
    spawn: { x: 96, y: 180 },
    platforms: [
      { x: 0, y: 222, w: 1280, h: 46, main: true },
      { x: 240, y: 156, w: 255, h: 16 },
      { x: 560, y: 112, w: 265, h: 16 },
      { x: 885, y: 156, w: 240, h: 16 },
    ],
    ladders: [
      { x: 274, y1: 156, y2: 222 },
      { x: 590, y1: 112, y2: 156 },
      { x: 920, y1: 156, y2: 222 },
    ],
    props: [
      { kind: 'maple_tree', x: 122, y: 148 },
      { kind: 'mushroom_house', x: 382, y: 84 },
      { kind: 'maple_tree', x: 510, y: 148, autumn: true },
      { kind: 'lantern', x: 716, y: 70 },
      { kind: 'maple_tree', x: 1028, y: 82 },
      { kind: 'signpost', x: 1140, y: 184 },
    ],
    npcs: [],
    chests: [
      { id: 'c_meadow_top', x: 768, y: 82, lv: 'A2', gold: 35, exp: 14, orbs: 1 },
    ],
    portals: [
      { x: 46, y: 168, to: 'village', label: '← Làng Khởi Nguyên', spawnX: 980, spawnY: 180 },
      { x: 1216, y: 168, to: 'mistforest', label: 'Rừng Sương B1–B2 →', spawnX: 96, spawnY: 180 },
    ],
    mobs: [
      { uid: 'm1', id: 'slime', x: 340, y: 196, minX: 210, maxX: 480, speed: 36 },
      { uid: 'm2', id: 'bat', x: 360, y: 124, minX: 258, maxX: 465, speed: 46 },
      { uid: 'm3', id: 'kd-crab', x: 680, y: 196, minX: 520, maxX: 850, speed: 34 },
      { uid: 'm4', id: 'goblin', x: 660, y: 84, minX: 576, maxX: 740, speed: 48 },
      { uid: 'm5', id: 'slime', x: 990, y: 130, minX: 900, maxX: 1095, speed: 40 },
    ],
  },

  mistforest: {
    id: 'mistforest', name: 'Rừng Sương B1–B2', sub: 'Bãi săn 2 · Ghost Online · U Hồn & Boss Ogre',
    theme: 'night', width: 1340, groundY: 222,
    sky: ['#0f172a', '#1e1b4b', '#312e81'], hill: ['#1e293b', '#172554'], ground: ['#14b8a6', '#334155', '#1e293b'],
    mist: 'rgba(94,234,212,.12)',
    spawn: { x: 96, y: 180 },
    platforms: [
      { x: 0, y: 222, w: 1340, h: 46, main: true },
      { x: 250, y: 156, w: 260, h: 16 },
      { x: 580, y: 110, w: 290, h: 16 },
      { x: 940, y: 152, w: 270, h: 16 },
    ],
    ladders: [
      { x: 282, y1: 156, y2: 222 },
      { x: 610, y1: 110, y2: 156 },
      { x: 970, y1: 152, y2: 222 },
    ],
    props: [
      { kind: 'torii', x: 116, y: 150 },
      { kind: 'lantern', x: 214, y: 180 },
      { kind: 'pine_tree', x: 376, y: 82 },
      { kind: 'pine_tree', x: 520, y: 148 },
      { kind: 'lantern', x: 650, y: 68 },
      { kind: 'torii', x: 1068, y: 80 },
      { kind: 'lantern', x: 1200, y: 180 },
    ],
    npcs: [],
    chests: [
      { id: 'c_mist_shrine', x: 1152, y: 122, lv: 'B2', gold: 50, exp: 18, orbs: 2 },
    ],
    portals: [
      { x: 46, y: 168, to: 'meadow', label: '← Đồng Cỏ A1–A2', spawnX: 1150, spawnY: 180 },
      { x: 1276, y: 168, to: 'oldcastle', label: 'Thành Cổ B2 →', spawnX: 96, spawnY: 180 },
    ],
    mobs: [
      { uid: 'f1', id: 'kd-spider', x: 350, y: 196, minX: 200, maxX: 500, speed: 42 },
      { uid: 'f2', id: 'skeleton', x: 390, y: 128, minX: 270, maxX: 486, speed: 40 },
      { uid: 'f3', id: 'kd-ghost', x: 740, y: 192, minX: 560, maxX: 920, speed: 48 },
      { uid: 'f4', id: 'kd-ghost', x: 1040, y: 122, minX: 956, maxX: 1130, speed: 46 },
      { uid: 'f5', id: 'kd-ogre', x: 740, y: 80, minX: 640, maxX: 836, speed: 30 },
    ],
  },

  oldcastle: {
    id: 'oldcastle', name: 'Thành Cổ B2', sub: 'Bãi săn 3 · Hoàng hôn đỏ rực & Hiệp Sĩ Bóng Tối',
    theme: 'sunset', width: 1320, groundY: 222,
    sky: ['#4c1d95', '#be185d', '#fb923c'], hill: ['#7c2d12', '#581c87'], ground: ['#94a3b8', '#475569', '#1e293b'],
    mist: 'rgba(251,146,60,.16)',
    spawn: { x: 96, y: 180 },
    platforms: [
      { x: 0, y: 222, w: 1320, h: 46, main: true },
      { x: 250, y: 152, w: 270, h: 16 },
      { x: 600, y: 108, w: 280, h: 16 },
      { x: 940, y: 152, w: 250, h: 16 },
    ],
    ladders: [
      { x: 286, y1: 152, y2: 222 },
      { x: 632, y1: 108, y2: 152 },
      { x: 974, y1: 152, y2: 222 },
    ],
    props: [
      { kind: 'rune_pillar', x: 140, y: 156 },
      { kind: 'maple_tree', x: 200, y: 148, autumn: true },
      { kind: 'timber_house', x: 392, y: 80 },
      { kind: 'rune_pillar', x: 564, y: 156 },
      { kind: 'lantern', x: 686, y: 66 },
      { kind: 'maple_tree', x: 1044, y: 78, autumn: true },
      { kind: 'rune_pillar', x: 1170, y: 156 },
    ],
    npcs: [],
    chests: [
      { id: 'c_castle_top', x: 822, y: 78, lv: 'B2', gold: 60, exp: 22, orbs: 2 },
    ],
    portals: [
      { x: 46, y: 168, to: 'mistforest', label: '← Rừng Sương', spawnX: 1210, spawnY: 180 },
      { x: 1256, y: 168, to: 'darktemple', label: 'Đền Bóng Tối C1–C2 →', spawnX: 96, spawnY: 180 },
    ],
    mobs: [
      { uid: 'c1', id: 'skeleton', x: 350, y: 196, minX: 210, maxX: 520, speed: 44 },
      { uid: 'c2', id: 'dark-knight', x: 370, y: 124, minX: 270, maxX: 495, speed: 46 },
      { uid: 'c3', id: 'kd-ghost', x: 740, y: 192, minX: 560, maxX: 910, speed: 52 },
      { uid: 'c4', id: 'dark-knight', x: 740, y: 80, minX: 626, maxX: 806, speed: 48 },
      { uid: 'c5', id: 'dark-knight', x: 1040, y: 124, minX: 960, maxX: 1160, speed: 50 },
    ],
  },

  darktemple: {
    id: 'darktemple', name: 'Đền Bóng Tối C1–C2', sub: 'Bãi săn 4 · Đấu trường Rồng Cổ Đại Boss',
    theme: 'temple', width: 1180, groundY: 222,
    sky: ['#090b1a', '#1e1b4b', '#3b0764'], hill: ['#1e1b4b', '#2e1065'], ground: ['#a855f7', '#312e81', '#0f172a'],
    mist: 'rgba(168,85,247,.16)',
    spawn: { x: 96, y: 180 },
    platforms: [
      { x: 0, y: 222, w: 1180, h: 46, main: true },
      { x: 240, y: 152, w: 230, h: 16 },
      { x: 540, y: 112, w: 360, h: 16 },
    ],
    ladders: [
      { x: 274, y1: 152, y2: 222 },
      { x: 572, y1: 112, y2: 152 },
    ],
    props: [
      { kind: 'rune_pillar', x: 148, y: 156 },
      { kind: 'lantern', x: 220, y: 180 },
      { kind: 'rune_pillar', x: 430, y: 86 },
      { kind: 'rune_pillar', x: 640, y: 46 },
      { kind: 'rune_pillar', x: 840, y: 46 },
      { kind: 'torii', x: 990, y: 150 },
    ],
    npcs: [],
    chests: [
      { id: 'c_temple_boss', x: 1064, y: 192, lv: 'C2', gold: 90, exp: 32, orbs: 3 },
    ],
    portals: [
      { x: 46, y: 168, to: 'oldcastle', label: '← Thành Cổ B2', spawnX: 1190, spawnY: 180 },
    ],
    mobs: [
      { uid: 'd1', id: 'dark-knight', x: 350, y: 196, minX: 200, maxX: 540, speed: 50 },
      { uid: 'd2', id: 'kd-ghost', x: 350, y: 122, minX: 260, maxX: 445, speed: 52 },
      { uid: 'd3', id: 'dark-knight', x: 760, y: 196, minX: 580, maxX: 960, speed: 52 },
      { uid: 'd4', id: 'boss-dragon', x: 740, y: 78, minX: 600, maxX: 860, speed: 34 },
    ],
  },
};

export const RPG_DAILY_FULL_BATTLES = 12;
export const RPG_SHOP = [
  { id: 'orb1', em: '🔮', name: 'Linh Cầu (x1)', desc: 'Ném khi quái yếu máu để thu phục Linh thú.', price: 35, orbs: 1 },
  { id: 'orb3', em: '🔮', name: 'Túi 3 Linh Cầu', desc: 'Tiết kiệm vàng cho hành trình thu phục 10 loài.', price: 95, orbs: 3 },
  { id: 'heal', em: '❤️', name: 'Bình Máu Lữ Khách', desc: 'Hồi đầy HP ngay lập tức trên bản đồ phiêu lưu.', price: 25, heal: true },
];
