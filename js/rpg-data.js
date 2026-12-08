// Dữ liệu Thế giới Phiêu lưu 2D (Phase 7 · Chặng 1: MapleStory × Ghost Online × Pokémon).
// Dùng toàn bộ sprite pixel sẵn có trong assets/ (0 KB hình thêm, chạy 100% offline trên điện thoại).

export const RPG_MOBS = {
  slime: {
    id: 'slime', name: 'Slime Xanh', en: 'Green Slime', elem: 'Thảo', color: '#4caf7d',
    sprite: './assets/monsters/slime.svg', hp: 45, atk: 8, exp: 8, gold: 12, catchBase: 0.55, lv: 'A1',
    desc: 'Sinh vật mềm dẻo thích nuốt những từ vựng quên ôn ở Đồng Cỏ.',
  },
  bat: {
    id: 'bat', name: 'Dơi Đêm', en: 'Night Bat', elem: 'Gió', color: '#8e6ad8',
    sprite: './assets/monsters/bat.svg', hp: 55, atk: 10, exp: 10, gold: 15, catchBase: 0.48, lv: 'A2',
    desc: 'Bay lượn trên các bệ cao, rất nhạy với bài nghe phát âm.',
  },
  'kd-crab': {
    id: 'kd-crab', name: 'Cua Đá', en: 'Stone Crab', elem: 'Thổ', color: '#d98a1c',
    sprite: './assets/monsters/kd-crab.png', hp: 60, atk: 11, exp: 11, gold: 16, catchBase: 0.46, lv: 'A2',
    desc: 'Vỏ giáp cứng cáp, chỉ chịu lùi bước trước chuỗi combo chuẩn xác.',
  },
  goblin: {
    id: 'goblin', name: 'Yêu Tinh Xanh', en: 'Forest Goblin', elem: 'Lửa', color: '#e0607e',
    sprite: './assets/monsters/goblin.svg', hp: 70, atk: 12, exp: 13, gold: 20, catchBase: 0.42, lv: 'A2',
    desc: 'Hay rình gần các rương kho báu để trêu người qua đường.',
  },
  'kd-spider': {
    id: 'kd-spider', name: 'Nhện Sương', en: 'Mist Spider', elem: 'Thảo', color: '#2fa3a3',
    sprite: './assets/monsters/kd-spider.png', hp: 85, atk: 14, exp: 15, gold: 24, catchBase: 0.38, lv: 'B1',
    desc: 'Giăng tơ giữa những tán thông già ở Rừng Sương.',
  },
  skeleton: {
    id: 'skeleton', name: 'Kỵ Sĩ Xương', en: 'Bone Knight', elem: 'Thép', color: '#6b7280',
    sprite: './assets/monsters/skeleton.svg', hp: 95, atk: 15, exp: 17, gold: 28, catchBase: 0.35, lv: 'B1',
    desc: 'Chiến binh cổ canh giữ những phiến đá khắc collocation.',
  },
  'kd-ghost': {
    id: 'kd-ghost', name: 'U Hồn Thanh Âm', en: 'Wisp Ghost', elem: 'Hồn', color: '#6c63ff',
    sprite: './assets/monsters/kd-ghost.png', hp: 105, atk: 16, exp: 19, gold: 32, catchBase: 0.32, lv: 'B2',
    desc: 'Linh hồn lơ lửng dưới ánh đèn lồng, chỉ phục tùng người giỏi từ vựng.',
  },
  'kd-ogre': {
    id: 'kd-ogre', name: 'Thủ Lĩnh Rừng Sương', en: 'Mist Ogre', elem: 'Hồn', color: '#c0392b',
    sprite: './assets/monsters/kd-ogre.png', hp: 145, atk: 20, exp: 28, gold: 55, catchBase: 0.25, lv: 'B2', boss: true,
    desc: 'Boss vùng Rừng Sương. Bắt được sẽ là Linh thú đồng hành cực hiếm!',
  },
};

export const RPG_QUESTS = [
  {
    id: 'q_meadow3', em: '🌿', title: 'Dọn dẹp Đồng Cỏ',
    desc: 'Đánh bại 3 quái vật ở Đồng Cỏ A1–A2 bằng câu hỏi IELTS.',
    type: 'kill_zone', target: 'meadow', need: 3,
    reward: { gold: 45, exp: 20, orbs: 2 },
  },
  {
    id: 'q_catch1', em: '🔮', title: 'Nhà Thu Phục Đầu Tiên',
    desc: 'Đánh yếu máu rồi ném Linh Cầu thu phục 1 Linh thú bất kỳ.',
    type: 'catch', need: 1,
    reward: { gold: 50, exp: 25, orbs: 2 },
  },
  {
    id: 'q_chest2', em: '🎁', title: 'Thợ Săn Kho Báu',
    desc: 'Leo bệ cao và giải câu hỏi mở 2 rương kho báu trên bản đồ.',
    type: 'chest', need: 2,
    reward: { gold: 60, exp: 25, orbs: 2 },
  },
  {
    id: 'q_ghost2', em: '👻', title: 'Trừ Tà Rừng Sương',
    desc: 'Đánh bại 2 quái vật tại Rừng Sương B1–B2 (cổng phía đông Đồng Cỏ).',
    type: 'kill_zone', target: 'mistforest', need: 2,
    reward: { gold: 80, exp: 35, orbs: 3 },
  },
];

export const RPG_ZONES = {
  village: {
    id: 'village', name: 'Làng Khởi Nguyên', sub: 'Khu an toàn · NPC & Nhiệm vụ',
    width: 1080, groundY: 258,
    sky: ['#cbe8ff', '#eef7ff'], hill: ['#9dd3a8', '#78ba87'], ground: ['#6db86b', '#8d6543'],
    fireflies: false,
    spawn: { x: 140, y: 214 },
    platforms: [
      { x: 0, y: 258, w: 1080, h: 62, main: true },
      { x: 390, y: 178, w: 230, h: 16 },
      { x: 690, y: 144, w: 190, h: 16 },
    ],
    ladders: [
      { x: 424, y1: 178, y2: 258 },
      { x: 724, y1: 144, y2: 178 },
    ],
    props: [
      { sprite: './assets/plants/oak-tree.svg', x: 34, y: 186, w: 72, h: 72 },
      { sprite: './assets/architecture/village/cottage.svg', x: 118, y: 182, w: 76, h: 76 },
      { sprite: './assets/architecture/village/well.svg', x: 250, y: 214, w: 44, h: 44 },
      { sprite: './assets/quests/quest-board.svg', x: 326, y: 210, w: 44, h: 48 },
      { sprite: './assets/decorations/lantern.svg', x: 468, y: 142, w: 32, h: 36 },
      { sprite: './assets/architecture/town/townhouse.svg', x: 520, y: 106, w: 74, h: 72 },
      { sprite: './assets/architecture/town/watchtower.svg', x: 778, y: 66, w: 78, h: 78 },
      { sprite: './assets/plants/flowers.svg', x: 622, y: 232, w: 30, h: 26 },
      { sprite: './assets/plants/oak-tree.svg', x: 866, y: 186, w: 72, h: 72 },
      { sprite: './assets/decorations/signpost.svg', x: 944, y: 218, w: 36, h: 40 },
    ],
    npcs: [
      {
        id: 'elder', name: 'Trưởng làng', role: 'quest', sprite: './assets/npcs/village-elder.svg',
        x: 205, y: 216,
        en: 'Welcome back, adventurer! Practice English every day to grow stronger.',
        vi: 'Chào mừng trở lại! Hãy luyện tiếng Anh mỗi ngày và nhận nhiệm vụ săn quái nhé.',
      },
      {
        id: 'merchant', name: 'Thương nhân', role: 'shop', sprite: './assets/npcs/merchant.svg',
        x: 505, y: 136,
        en: 'Need Word Orbs to catch monsters? Trade your hard-earned gold here!',
        vi: 'Cần Linh Cầu để thu phục Linh thú không? Đổi bằng vàng bạn kiếm được từ việc học nhé!',
      },
      {
        id: 'blacksmith', name: 'Thợ rèn', role: 'forge', sprite: './assets/npcs/blacksmith.svg',
        x: 684, y: 216,
        en: 'Your strength comes from your 7 IELTS skills. Keep leveling up!',
        vi: 'Sức đánh của bạn dựa trên 7 chỉ số IELTS thật. Chặng 2 ta sẽ mở thêm Lò rèn vũ khí!',
      },
    ],
    chests: [
      { id: 'c_village_tower', x: 746, y: 112, lv: 'A1', gold: 25, exp: 10, orbs: 1 },
    ],
    portals: [
      { x: 1012, y: 204, to: 'meadow', label: 'Đồng Cỏ A1–A2 →', spawnX: 90, spawnY: 214 },
    ],
    mobs: [],
  },

  meadow: {
    id: 'meadow', name: 'Đồng Cỏ A1–A2', sub: 'Bãi săn 1 · Slime, Dơi, Cua Đá, Yêu Tinh',
    width: 1260, groundY: 258,
    sky: ['#bfe6ff', '#fff4d8'], hill: ['#8fd19e', '#65ad75'], ground: ['#5fae5c', '#825c3c'],
    fireflies: false,
    spawn: { x: 96, y: 214 },
    platforms: [
      { x: 0, y: 258, w: 1260, h: 62, main: true },
      { x: 240, y: 184, w: 250, h: 16 },
      { x: 560, y: 136, w: 260, h: 16 },
      { x: 870, y: 184, w: 240, h: 16 },
    ],
    ladders: [
      { x: 274, y1: 184, y2: 258 },
      { x: 590, y1: 136, y2: 184 },
      { x: 910, y1: 184, y2: 258 },
    ],
    props: [
      { sprite: './assets/plants/oak-tree.svg', x: 124, y: 186, w: 70, h: 72 },
      { sprite: './assets/architecture/countryside/farmhouse.svg', x: 356, y: 114, w: 72, h: 70 },
      { sprite: './assets/architecture/countryside/fence.svg', x: 460, y: 228, w: 42, h: 30 },
      { sprite: './assets/plants/flowers.svg', x: 520, y: 232, w: 30, h: 26 },
      { sprite: './assets/plants/bush.svg', x: 740, y: 230, w: 36, h: 28 },
      { sprite: './assets/decorations/signpost.svg', x: 1126, y: 218, w: 36, h: 40 },
    ],
    npcs: [],
    chests: [
      { id: 'c_meadow_top', x: 762, y: 104, lv: 'A2', gold: 35, exp: 14, orbs: 1 },
    ],
    portals: [
      { x: 46, y: 204, to: 'village', label: '← Làng Khởi Nguyên', spawnX: 950, spawnY: 214 },
      { x: 1196, y: 204, to: 'mistforest', label: 'Rừng Sương B1–B2 →', spawnX: 96, spawnY: 214 },
    ],
    mobs: [
      { uid: 'm1', id: 'slime', x: 340, y: 222, minX: 210, maxX: 470, speed: 34 },
      { uid: 'm2', id: 'bat', x: 360, y: 148, minX: 256, maxX: 462, speed: 44 },
      { uid: 'm3', id: 'kd-crab', x: 680, y: 222, minX: 520, maxX: 840, speed: 32 },
      { uid: 'm4', id: 'goblin', x: 670, y: 100, minX: 576, maxX: 730, speed: 46 },
      { uid: 'm5', id: 'slime', x: 980, y: 148, minX: 886, maxX: 1080, speed: 38 },
    ],
  },

  mistforest: {
    id: 'mistforest', name: 'Rừng Sương B1–B2', sub: 'Bãi săn 2 · Phong cách Ghost Online & Boss',
    width: 1320, groundY: 258,
    sky: ['#23284a', '#483f72'], hill: ['#313961', '#262d4d'], ground: ['#3c5a57', '#2f293b'],
    fireflies: true,
    spawn: { x: 96, y: 214 },
    platforms: [
      { x: 0, y: 258, w: 1320, h: 62, main: true },
      { x: 250, y: 184, w: 260, h: 16 },
      { x: 580, y: 132, w: 290, h: 16 },
      { x: 930, y: 176, w: 280, h: 16 },
    ],
    ladders: [
      { x: 282, y1: 184, y2: 258 },
      { x: 610, y1: 132, y2: 184 },
      { x: 960, y1: 176, y2: 258 },
    ],
    props: [
      { sprite: './assets/plants/pine-tree.svg', x: 134, y: 182, w: 68, h: 76 },
      { sprite: './assets/decorations/lantern.svg', x: 224, y: 220, w: 32, h: 38 },
      { sprite: './assets/architecture/hermitage/hermit-hut.svg', x: 376, y: 112, w: 74, h: 72 },
      { sprite: './assets/plants/pine-tree.svg', x: 520, y: 182, w: 68, h: 76 },
      { sprite: './assets/decorations/lantern.svg', x: 650, y: 96, w: 32, h: 36 },
      { sprite: './assets/architecture/hermitage/stone-shrine.svg', x: 1094, y: 102, w: 78, h: 74 },
      { sprite: './assets/decorations/lantern.svg', x: 1218, y: 220, w: 32, h: 38 },
    ],
    npcs: [],
    chests: [
      { id: 'c_mist_shrine', x: 1170, y: 144, lv: 'B2', gold: 50, exp: 18, orbs: 2 },
    ],
    portals: [
      { x: 46, y: 204, to: 'meadow', label: '← Đồng Cỏ A1–A2', spawnX: 1136, spawnY: 214 },
    ],
    mobs: [
      { uid: 'f1', id: 'kd-spider', x: 350, y: 222, minX: 200, maxX: 500, speed: 42 },
      { uid: 'f2', id: 'skeleton', x: 390, y: 148, minX: 270, maxX: 486, speed: 40 },
      { uid: 'f3', id: 'kd-ghost', x: 740, y: 222, minX: 560, maxX: 920, speed: 48 },
      { uid: 'f4', id: 'kd-ghost', x: 1040, y: 140, minX: 950, maxX: 1140, speed: 46 },
      { uid: 'f5', id: 'kd-ogre', x: 740, y: 90, minX: 634, maxX: 834, speed: 30 },
    ],
  },
};

export const RPG_DAILY_FULL_BATTLES = 12; // 12 trận đầu mỗi ngày thưởng đủ, 12 trận sau một nửa (chống cày)
export const RPG_SHOP = [
  { id: 'orb1', em: '🔮', name: 'Linh Cầu (x1)', desc: 'Dùng trong trận khi quái yếu máu để thu phục Linh thú.', price: 35, orbs: 1 },
  { id: 'orb3', em: '🔮', name: 'Túi 3 Linh Cầu', desc: 'Tiết kiệm vàng cho hành trình thu phục nhiều loài.', price: 95, orbs: 3 },
  { id: 'heal', em: '❤️', name: 'Bình Máu Lữ Khách', desc: 'Hồi đầy HP ngay lập tức trên bản đồ phiêu lưu.', price: 25, heal: true },
];
