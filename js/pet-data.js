// Dữ liệu Hệ thống Linh Thú (Phase 23A · v1.70.0)
// 20 loài trong schema (5 loài khởi đầu có đủ bộ asset pixel-art 4 dạng tiến hóa + kỹ năng chiến đấu riêng),
// 4 Nền cảnh Habitat, Vật phẩm chăm sóc (Thức ăn · Nước · Tắm · Đồ chơi · Trứng) và Lịch Điểm Danh 7 Ngày.

export const PET_MAX_SLOTS = 3;
export const PET_MAX_LEVEL = 100;

export const PET_ELEMENTS = {
  fire: { id: 'fire', name: 'Hỏa', em: '🔥', color: '#ef4444', bg: '#fef2f2', beats: 'grass' },
  water: { id: 'water', name: 'Thủy', em: '💧', color: '#0ea5e9', bg: '#f0f9ff', beats: 'fire' },
  grass: { id: 'grass', name: 'Thảo', em: '🌿', color: '#10b981', bg: '#ecfdf5', beats: 'water' },
  thunder: { id: 'thunder', name: 'Lôi', em: '⚡', color: '#eab308', bg: '#fefce8', beats: 'water' },
  light: { id: 'light', name: 'Quang', em: '✨', color: '#f59e0b', bg: '#fffbeb', beats: 'shadow' },
  earth: { id: 'earth', name: 'Thổ', em: '🪨', color: '#a16207', bg: '#fefce8', beats: 'thunder' },
  shadow: { id: 'shadow', name: 'Ám', em: '🌙', color: '#7c3aed', bg: '#f5f3ff', beats: 'light' },
};

export const RARITY_META = {
  common: { label: 'Thường', color: '#64748b', bg: '#f8fafc', border: '#cbd5e1' },
  rare: { label: 'Hiếm', color: '#2563eb', bg: '#eff6ff', border: '#93c5fd' },
  epic: { label: 'Sử thi', color: '#7c3aed', bg: '#f5f3ff', border: '#c4b5fd' },
  legendary: { label: 'Huyền thoại', color: '#d97706', bg: '#fffbeb', border: '#fcd34d' },
};

// Đường dẫn sprite chung cho trứng & chất thải
export const PET_PROPS = {
  eggCrack: './assets/pets/egg_crack.png',
  eggHalf: './assets/pets/egg_half.png',
  poop: './assets/pets/poop.png',
  eggGold: './assets/pets/egg_gold.png',
};

// 5 loài khởi đầu đầy đủ asset + 15 loài lộ trình Phase 23C (tổng 20 loài)
export const PET_SPECIES = {
  // === 5 LOÀI KHỞI ĐẦU (FULL PIXEL-ART ASSETS) ===
  hoa_ho: {
    id: 'hoa_ho', order: 1, elem: 'fire', em: '🦊', hasAssets: true, starter: true,
    rarity: 'rare', eggHue: 0,
    stages: {
      baby: { name: 'Tiểu Hỏa Hồ', title: 'Cáo Lửa Bé', img: './assets/pets/hoa_ho_baby.png' },
      evo1: { name: 'Xích Diệm Hồ', title: 'Cáo Hai Đuôi', img: './assets/pets/hoa_ho_evo1.png' },
      evo2: { name: 'Cửu Vĩ Hỏa Linh', title: 'Hồ Ly Lửa', img: './assets/pets/hoa_ho_evo2.png' },
      evo3: { name: 'Thái Dương Thần Hồ', title: 'Thần Cáo Mặt Trời', img: './assets/pets/hoa_ho_evo3.png' },
    },
    base: { hp: 95, atk: 16, spd: 14 },
    skills: [
      { id: 'ff1', name: 'Tia Lửa Nhanh', unlockLv: 3, power: 1.0, em: '🔥', desc: 'Bắn tia lửa tốc độ cao gây sát thương Hỏa.' },
      { id: 'ff2', name: 'Đuôi Lửa Quét', unlockLv: 10, power: 1.25, effect: 'burn', em: '🦊', desc: 'Quét đuôi rực lửa, thiêu đốt đối thủ thêm 2 lượt.' },
      { id: 'ff3', name: 'Bão Lửa Mặt Trời', unlockLv: 30, power: 1.65, effect: 'crit', em: '☀️', desc: 'Bùng nổ cầu lửa khổng lồ, tỉ lệ chí mạng cao.' },
    ],
    desc: 'Tinh linh cáo lửa hoạt bát, thích học từ vựng mới và luôn tỏa năng lượng ấm áp.',
    quotes: ['Cháy lên nào!', 'Let’s learn 5 words!', 'Mình đói bụng rồi~', 'Fire up your IELTS!'],
  },
  thuy_long: {
    id: 'thuy_long', order: 2, elem: 'water', em: '🐉', hasAssets: true, starter: true,
    rarity: 'rare', eggHue: 195,
    stages: {
      baby: { name: 'Tiểu Thủy Long', title: 'Rồng Nước Bé', img: './assets/pets/thuy_long_baby.png' },
      evo1: { name: 'Thanh Ba Long', title: 'Rồng Sóng Xanh', img: './assets/pets/thuy_long_evo1.png' },
      evo2: { name: 'Hải Vương Giao Long', title: 'Rồng Biển Sâu', img: './assets/pets/thuy_long_evo2.png' },
      evo3: { name: 'Thương Hải Thần Long', title: 'Thần Long Đại Dương', img: './assets/pets/thuy_long_evo3.png' },
    },
    base: { hp: 112, atk: 14, spd: 11 },
    skills: [
      { id: 'wd1', name: 'Bong Bóng Áp Lực', unlockLv: 3, power: 1.0, em: '🫧', desc: 'Phóng chuỗi bong bóng áp lực chuẩn xác.' },
      { id: 'wd2', name: 'Khiên Sóng Ngọc', unlockLv: 10, power: 1.15, effect: 'shield', em: '🌊', desc: 'Vừa tấn công vừa giảm 35% sát thương nhận lượt sau.' },
      { id: 'wd3', name: 'Sóng Thần Cuốn Trôi', unlockLv: 30, power: 1.6, effect: 'pierce', em: '🔱', desc: 'Triệu hồi đại hồng thủy xuyên qua phòng thủ.' },
    ],
    desc: 'Rồng nước điềm tĩnh và bền bỉ, cực kỳ yêu thích những buổi luyện Nghe sâu.',
    quotes: ['Mát quá đi~', 'Stay calm & focus!', 'Cho mình uống nước nhé!', 'Flow like water!'],
  },
  moc_mieu: {
    id: 'moc_mieu', order: 3, elem: 'grass', em: '🐱', hasAssets: true, starter: true,
    rarity: 'rare', eggHue: 120,
    stages: {
      baby: { name: 'Mầm Miêu', title: 'Mèo Chồi Non', img: './assets/pets/moc_mieu_baby.png' },
      evo1: { name: 'Lục Diệp Miêu', title: 'Mèo Lá Rừng', img: './assets/pets/moc_mieu_evo1.png' },
      evo2: { name: 'Linh Hoa Miêu Vương', title: 'Mèo Hoa Cổ Thụ', img: './assets/pets/moc_mieu_evo2.png' },
      evo3: { name: 'Thánh Thụ Miêu Thần', title: 'Thần Mèo Rừng Xanh', img: './assets/pets/moc_mieu_evo3.png' },
    },
    base: { hp: 105, atk: 13, spd: 13 },
    skills: [
      { id: 'lc1', name: 'Phi Tiêu Lá', unlockLv: 3, power: 1.0, em: '🍃', desc: 'Tung loạt lá sắc bén tấn công đối thủ.' },
      { id: 'lc2', name: 'Hương Hoa Hồi Phục', unlockLv: 10, power: 1.1, effect: 'heal', em: '🌸', desc: 'Gây sát thương và hồi ngay 15% HP tối đa.' },
      { id: 'lc3', name: 'Dây Leo Trói Buộc', unlockLv: 30, power: 1.5, effect: 'slow', em: '🌿', desc: 'Quấn chặt đối thủ, rút ngắn 2s đồng hồ lượt sau.' },
    ],
    desc: 'Chú mèo mọc chồi lá xanh trên đầu, càng ôn thẻ đều đặn chồi non càng nở hoa rực rỡ.',
    quotes: ['Meo meo~', 'Grow step by step!', 'Tắm nắng thích quá!', 'You got this!'],
  },
  loi_ung: {
    id: 'loi_ung', order: 4, elem: 'thunder', em: '🦅', hasAssets: true, starter: true,
    rarity: 'rare', eggHue: 45,
    stages: {
      baby: { name: 'Tia Chớp Non', title: 'Chim Sét Bé', img: './assets/pets/loi_ung_baby.png' },
      evo1: { name: 'Lôi Dực Ưng', title: 'Ưng Cánh Sét', img: './assets/pets/loi_ung_evo1.png' },
      evo2: { name: 'Thiên Lôi Chiến Ưng', title: 'Đại Bàng Sấm', img: './assets/pets/loi_ung_evo2.png' },
      evo3: { name: 'Cửu Thiên Lôi Đế', title: 'Thần Ưng Sấm Sét', img: './assets/pets/loi_ung_evo3.png' },
    },
    base: { hp: 88, atk: 17, spd: 17 },
    skills: [
      { id: 'th1', name: 'Mỏ Điện Xẹt', unlockLv: 3, power: 1.0, em: '⚡', desc: 'Lao nhanh như chớp đánh đòn mở màn.' },
      { id: 'th2', name: 'Tốc Biến Tia Chớp', unlockLv: 10, power: 1.3, effect: 'fastcrit', em: '🌩️', desc: 'Chí mạng x1.5 nếu bạn trả lời đúng dưới 4 giây!' },
      { id: 'th3', name: 'Lôi Đình Giáng Thế', unlockLv: 30, power: 1.7, effect: 'stun', em: '⛈️', desc: 'Sấm sét cực mạnh giáng thẳng xuống sàn đấu.' },
    ],
    desc: 'Linh ưng tốc độ siêu thanh, sinh ra cho những ai phản xạ từ vựng cực nhanh.',
    quotes: ['Zzzap! Nhanh nào!', 'Speed is power!', 'Cùng phá kỷ lục nhé!', 'Lightning fast!'],
  },
  quang_khuyen: {
    id: 'quang_khuyen', order: 5, elem: 'light', em: '🐕', hasAssets: true, starter: true,
    rarity: 'epic', eggHue: 32,
    stages: {
      baby: { name: 'Shiba Ánh Sáng', title: 'Cún Shiba Bé', img: './assets/pets/quang_khuyen_baby.png' },
      evo1: { name: 'Kim Giáp Khuyển', title: 'Shiba Khăn Đỏ', img: './assets/pets/quang_khuyen_evo1.png' },
      evo2: { name: 'Thánh Quang Chiến Khuyển', title: 'Shiba Giáp Vàng', img: './assets/pets/quang_khuyen_evo2.png' },
      evo3: { name: 'Nhật Nguyệt Thần Khuyển', title: 'Thần Khuyển Bảo Hộ', img: './assets/pets/quang_khuyen_evo3.png' },
    },
    base: { hp: 104, atk: 15, spd: 15 },
    skills: [
      { id: 'ls1', name: 'Cú Vồ Nắng Mai', unlockLv: 3, power: 1.05, em: '✨', desc: 'Cú nhảy rực rỡ tràn đầy tinh thần đồng đội.' },
      { id: 'ls2', name: 'Hào Quang Tri Thức', unlockLv: 10, power: 1.2, effect: 'guard', em: '🛡️', desc: 'Bảo vệ chủ nhân: giảm 50% sát thương nếu lỡ trả lời sai.' },
      { id: 'ls3', name: 'Thánh Kiếm Bình Minh', unlockLv: 30, power: 1.65, effect: 'light', em: '🌟', desc: 'Đòn ánh sáng tối thượng bừng sáng cả đấu trường.' },
    ],
    desc: 'Linh thú biểu tượng của IELTS Mỗi Ngày — trung thành, vui tính và luôn đồng hành mỗi ngày.',
    quotes: ['Gâu gâu! Học thôi!', 'Best buddy forever!', 'Xoa đầu mình đi~', 'Band 7.0 thẳng tiến!'],
  },

  // === 15 LOÀI MỞ RỘNG PHASE 23C (ĐỦ TRỌN BỘ 20/20 LOÀI FULL PIXEL-ART ASSETS & SKILLS!) ===
  nham_quy: {
    id: 'nham_quy', order: 6, elem: 'fire', em: '🐢', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Rùa Nham Thạch', title: 'Rùa Đá Nóng', img: './assets/pets/nham_quy_baby.png' },
      evo1: { name: 'Hỏa Giáp Quy', title: 'Rùa Giáp Lửa', img: './assets/pets/nham_quy_evo1.png' },
      evo2: { name: 'Dung Nham Cự Quy', title: 'Rùa Núi Lửa', img: './assets/pets/nham_quy_evo2.png' },
      evo3: { name: 'Huyền Vũ Hỏa Thần', title: 'Thần Quy Nham Thạch', img: './assets/pets/nham_quy_evo3.png' },
    },
    base: { hp: 122, atk: 13, spd: 9 },
    skills: [
      { id: 'nq1', name: 'Mai Đá Nóng', unlockLv: 3, power: 1.0, em: '🪨', desc: 'Lao mai đá rực nhiệt húc mạnh đối thủ.' },
      { id: 'nq2', name: 'Khiên Dung Nham', unlockLv: 10, power: 1.15, effect: 'shield', em: '🛡️', desc: 'Vừa tấn công vừa dựng khiên giảm 35% sát thương.' },
      { id: 'nq3', name: 'Núi Lửa Phun Trào', unlockLv: 30, power: 1.6, effect: 'burn', em: '🌋', desc: 'Phun trào nham thạch gây Thiêu đốt 2 lượt.' },
    ],
    desc: 'Mai rùa tỏa nhiệt ấm áp, phòng thủ kiên cố bậc nhất trong 20 loài.',
    quotes: ['Chậm mà chắc!', 'Steady wins the race!', 'Cho mình ăn thêm nhé!', 'Solid defense!'],
  },
  phuong_tieu: {
    id: 'phuong_tieu', order: 7, elem: 'fire', em: '🐦', hasAssets: true, rarity: 'epic',
    stages: {
      baby: { name: 'Chim Lửa Nhỏ', title: 'Hỏa Điểu Non', img: './assets/pets/phuong_tieu_baby.png' },
      evo1: { name: 'Hồng Lĩnh Điểu', title: 'Chim Cánh Hồng', img: './assets/pets/phuong_tieu_evo1.png' },
      evo2: { name: 'Chu Tước Linh Vũ', title: 'Chu Tước Lửa', img: './assets/pets/phuong_tieu_evo2.png' },
      evo3: { name: 'Bất Tử Phượng Hoàng', title: 'Phượng Hoàng Thần', img: './assets/pets/phuong_tieu_evo3.png' },
    },
    base: { hp: 96, atk: 17, spd: 16 },
    skills: [
      { id: 'pt1', name: 'Lông Vũ Lửa', unlockLv: 3, power: 1.05, em: '🔥', desc: 'Phóng loạt lông lửa sắc bén.' },
      { id: 'pt2', name: 'Vũ Điệu Tái Sinh', unlockLv: 10, power: 1.15, effect: 'heal', em: '✨', desc: 'Tấn công rực sáng và hồi 15% HP.' },
      { id: 'pt3', name: 'Phượng Hoàng Niết Bàn', unlockLv: 30, power: 1.7, effect: 'crit', em: '🐦', desc: 'Đòn cánh lửa bùng nổ dễ chí mạng.' },
    ],
    desc: 'Đôi cánh lửa mang theo ánh bình minh và ngọn lửa bất diệt.',
    quotes: ['Bay cao lên nào!', 'Rise like a phoenix!', 'Cháy hết mình!', 'Shine bright!'],
  },
  hoa_su: {
    id: 'hoa_su', order: 8, elem: 'fire', em: '🦁', hasAssets: true, rarity: 'epic',
    stages: {
      baby: { name: 'Sư Tử Lửa Bé', title: 'Tiểu Hỏa Sư', img: './assets/pets/hoa_su_baby.png' },
      evo1: { name: 'Viêm Bờm Sư', title: 'Sư Tử Bờm Lửa', img: './assets/pets/hoa_su_evo1.png' },
      evo2: { name: 'Chiến Sư Liệt Hỏa', title: 'Chiến Sư Rực Lửa', img: './assets/pets/hoa_su_evo2.png' },
      evo3: { name: 'Hỏa Vương Sư Tử', title: 'Chúa Tể Lửa', img: './assets/pets/hoa_su_evo3.png' },
    },
    base: { hp: 106, atk: 18, spd: 13 },
    skills: [
      { id: 'hs1', name: 'Vuốt Rực Cháy', unlockLv: 3, power: 1.05, em: '🐾', desc: 'Cú vồ lửa dũng mãnh trực diện.' },
      { id: 'hs2', name: 'Tiếng Gầm Sư Vương', unlockLv: 10, power: 1.25, effect: 'pierce', em: '🦁', desc: 'Gầm vang xuyên thủng khiên đối thủ.' },
      { id: 'hs3', name: 'Liệt Hỏa Bạo Kích', unlockLv: 30, power: 1.72, effect: 'burn', em: '🔥', desc: 'Tấn công cực đại và thiêu đốt 2 lượt.' },
    ],
    desc: 'Bờm lửa rực rỡ, dũng mãnh và đầy kiêu hãnh trên sàn đấu.',
    quotes: ['Gầm lên nào!', 'Roar to Band 8.0!', 'Mình muốn ăn thịt nướng!', 'Fearless!'],
  },
  hai_tinh: {
    id: 'hai_tinh', order: 9, elem: 'water', em: '🐳', hasAssets: true, rarity: 'rare',
    stages: {
      baby: { name: 'Cá Voi Mây Nước', title: 'Tiểu Hải Kình', img: './assets/pets/hai_tinh_baby.png' },
      evo1: { name: 'Bích Hải Kình', title: 'Cá Voi Mây Xanh', img: './assets/pets/hai_tinh_evo1.png' },
      evo2: { name: 'Thiên Hà Kình Vương', title: 'Kình Vương Sao', img: './assets/pets/hai_tinh_evo2.png' },
      evo3: { name: 'Tinh Vân Thần Kình', title: 'Thần Kình Ngân Hà', img: './assets/pets/hai_tinh_evo3.png' },
    },
    base: { hp: 120, atk: 14, spd: 11 },
    skills: [
      { id: 'ht1', name: 'Phun Mây Cầu Vồng', unlockLv: 3, power: 1.0, em: '🐳', desc: 'Phun cột nước mây lấp lánh.' },
      { id: 'ht2', name: 'Biển Mây Êm Dịu', unlockLv: 10, power: 1.12, effect: 'heal', em: '☁️', desc: 'Tấn công và hồi ngay 15% HP.' },
      { id: 'ht3', name: 'Đại Hồng Thủy Tinh Vân', unlockLv: 30, power: 1.62, effect: 'shield', em: '🌊', desc: 'Sóng sao lớn kèm khiên nước bảo hộ.' },
    ],
    desc: 'Bơi lượn giữa biển mây và phun bong bóng cầu vồng dịu mát.',
    quotes: ['Bồng bềnh quá~', 'Dream big!', 'Uống nước mát đi nào!', 'Calm ocean!'],
  },
  bang_hai_cau: {
    id: 'bang_hai_cau', order: 10, elem: 'water', em: '🦭', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Hải Cẩu Băng', title: 'Băng Cẩu Bé', img: './assets/pets/bang_hai_cau_baby.png' },
      evo1: { name: 'Tuyết Lân Cẩu', title: 'Hải Cẩu Tuyết', img: './assets/pets/bang_hai_cau_evo1.png' },
      evo2: { name: 'Băng Phong Hải Vương', title: 'Hải Vương Băng', img: './assets/pets/bang_hai_cau_evo2.png' },
      evo3: { name: 'Cực Quang Thần Cẩu', title: 'Thần Cẩu Cực Quang', img: './assets/pets/bang_hai_cau_evo3.png' },
    },
    base: { hp: 108, atk: 14, spd: 13 },
    skills: [
      { id: 'bh1', name: 'Tia Băng Lạnh', unlockLv: 3, power: 1.0, em: '❄️', desc: 'Bắn mảnh băng sắc lạnh vào đối thủ.' },
      { id: 'bh2', name: 'Đóng Băng Thời Gian', unlockLv: 10, power: 1.2, effect: 'slow', em: '🧊', desc: 'Làm lạnh đối thủ, trừ 2s đồng hồ lượt sau.' },
      { id: 'bh3', name: 'Bão Tuyết Cực Quang', unlockLv: 30, power: 1.6, effect: 'pierce', em: '🌨️', desc: 'Cơn bão băng xuyên qua mọi lớp giáp.' },
    ],
    desc: 'Trượt trên băng cực nhanh, thích nước lạnh và tuyết trắng.',
    quotes: ['Mát lạnh luôn!', 'Stay cool!', 'Tắm nước mát thích quá!', 'Chill & study!'],
  },
  ngoc_cua: {
    id: 'ngoc_cua', order: 11, elem: 'water', em: '🦀', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Cua San Hô', title: 'Tiểu San Hô', img: './assets/pets/ngoc_cua_baby.png' },
      evo1: { name: 'Kìm Ngọc Cua', title: 'Cua Kìm Ngọc', img: './assets/pets/ngoc_cua_evo1.png' },
      evo2: { name: 'San Hô Chiến Giáp', title: 'Chiến Giáp Cua', img: './assets/pets/ngoc_cua_evo2.png' },
      evo3: { name: 'Long Cung Cự Giải', title: 'Thần Cua Long Cung', img: './assets/pets/ngoc_cua_evo3.png' },
    },
    base: { hp: 114, atk: 15, spd: 10 },
    skills: [
      { id: 'nc1', name: 'Kìm Ngọc Kẹp Chặt', unlockLv: 3, power: 1.02, em: '🦀', desc: 'Vung đôi kìm san hô sắc bén.' },
      { id: 'nc2', name: 'Mai San Hô Cứng', unlockLv: 10, power: 1.18, effect: 'shield', em: '🪸', desc: 'Đánh mạnh và tạo giáp giảm 35% sát thương.' },
      { id: 'nc3', name: 'Sóng Vỗ Long Cung', unlockLv: 30, power: 1.62, effect: 'pierce', em: '🌊', desc: 'Cú kẹp thủy áp xuyên giáp cực mạnh.' },
    ],
    desc: 'Mang cả rặng san hô nhỏ lấp lánh trên chiếc mai vững chãi.',
    quotes: ['Kẹp kẹp!', 'Pinch those vocab!', 'Bờ biển tuyệt quá!', 'Strong shell!'],
  },
  nam_lun: {
    id: 'nam_lun', order: 12, elem: 'grass', em: '🍄', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Nấm Đỏ Tinh Nghịch', title: 'Tiểu Nấm Đỏ', img: './assets/pets/nam_lun_baby.png' },
      evo1: { name: 'Nấm Bào Tử', title: 'Nấm Phép Thuật', img: './assets/pets/nam_lun_evo1.png' },
      evo2: { name: 'Nấm Vương Cổ Tích', title: 'Nấm Vương Đèn Lồng', img: './assets/pets/nam_lun_evo2.png' },
      evo3: { name: 'Linh Nấm Thần Rừng', title: 'Thần Nấm Rừng Sâu', img: './assets/pets/nam_lun_evo3.png' },
    },
    base: { hp: 102, atk: 14, spd: 12 },
    skills: [
      { id: 'nl1', name: 'Bào Tử Nhảy Múa', unlockLv: 3, power: 1.0, em: '🍄', desc: 'Tung đám mây bào tử phát sáng.' },
      { id: 'nl2', name: 'Bào Tử Làm Chậm', unlockLv: 10, power: 1.18, effect: 'slow', em: '✨', desc: 'Ru ngủ nhẹ khiến đối thủ mất 2s lượt sau.' },
      { id: 'nl3', name: 'Rừng Nấm Hồi Sinh', unlockLv: 30, power: 1.55, effect: 'heal', em: '🌿', desc: 'Nổ bào tử phép thuật và hồi 15% HP.' },
    ],
    desc: 'Nhún nhảy phát sáng trong rừng nấm cổ tích, cực kỳ tinh nghịch.',
    quotes: ['Boing boing!', 'Magic forest!', 'Chơi cùng mình đi!', 'Fun learning!'],
  },
  loc_rung: {
    id: 'loc_rung', order: 13, elem: 'grass', em: '🦌', hasAssets: true, rarity: 'epic',
    stages: {
      baby: { name: 'Hươu Rừng Ngọc', title: 'Tiểu Lộc Xanh', img: './assets/pets/loc_rung_baby.png' },
      evo1: { name: 'Thanh Giác Lộc', title: 'Hươu Sừng Lá', img: './assets/pets/loc_rung_evo1.png' },
      evo2: { name: 'Linh Lộc Rừng Sâu', title: 'Hươu Hoa Ngọc', img: './assets/pets/loc_rung_evo2.png' },
      evo3: { name: 'Thánh Lộc Xuân Hoa', title: 'Thần Lộc Mùa Xuân', img: './assets/pets/loc_rung_evo3.png' },
    },
    base: { hp: 108, atk: 15, spd: 15 },
    skills: [
      { id: 'lr1', name: 'Sừng Ngọc Lướt Gió', unlockLv: 3, power: 1.02, em: '🦌', desc: 'Lao nhanh bằng đôi sừng phát sáng.' },
      { id: 'lr2', name: 'Phước Lành Mùa Xuân', unlockLv: 10, power: 1.15, effect: 'heal', em: '🌸', desc: 'Gây sát thương và hồi 15% HP tinh khiết.' },
      { id: 'lr3', name: 'Vũ Điệu Hoa Rừng', unlockLv: 30, power: 1.64, effect: 'guard', em: '🌿', desc: 'Sát thương lớn và tạo hào quang giảm 50% tự thương.' },
    ],
    desc: 'Đôi sừng nở hoa mỗi mùa xuân về, biểu tượng của sự thanh cao.',
    quotes: ['Nhẹ nhàng bước tới!', 'Bloom every day!', 'Cảm ơn đã chăm mình!', 'Graceful!'],
  },
  ong_mat: {
    id: 'ong_mat', order: 14, elem: 'grass', em: '🐝', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Ong Hoàng Kim', title: 'Tiểu Ong Mật', img: './assets/pets/ong_mat_baby.png' },
      evo1: { name: 'Ong Mật Chiến', title: 'Ong Kiếm Vàng', img: './assets/pets/ong_mat_evo1.png' },
      evo2: { name: 'Ong Chúa Mật Vàng', title: 'Chiến Ong Hoàng Gia', img: './assets/pets/ong_mat_evo2.png' },
      evo3: { name: 'Nữ Hoàng Hoàng Kim', title: 'Thần Ong Hoàng Kim', img: './assets/pets/ong_mat_evo3.png' },
    },
    base: { hp: 90, atk: 16, spd: 18 },
    skills: [
      { id: 'om1', name: 'Kim Châm Tốc Độ', unlockLv: 3, power: 1.0, em: '🐝', desc: 'Đâm kim tốc độ cực nhanh.' },
      { id: 'om2', name: 'Đòn Đánh Chăm Chỉ', unlockLv: 10, power: 1.28, effect: 'fastcrit', em: '🍯', desc: 'Chí mạng x1.45 nếu bạn trả lời dưới 4 giây!' },
      { id: 'om3', name: 'Bão Kim Hoàng Kim', unlockLv: 30, power: 1.66, effect: 'pierce', em: '✨', desc: 'Loạt kim vàng xuyên thủng phòng thủ.' },
    ],
    desc: 'Chăm chỉ tích từng giọt kiến thức mỗi ngày như gom mật ngọt.',
    quotes: ['Bzz bzz! Học thôi!', 'Busy bee!', 'Tích tiểu thành đại!', 'Sweet progress!'],
  },
  phong_thu: {
    id: 'phong_thu', order: 15, elem: 'thunder', em: '🐿️', hasAssets: true, rarity: 'common',
    stages: {
      baby: { name: 'Sóc Bay Gió', title: 'Tiểu Phong Thử', img: './assets/pets/phong_thu_baby.png' },
      evo1: { name: 'Phong Dực Sóc', title: 'Sóc Cánh Gió', img: './assets/pets/phong_thu_evo1.png' },
      evo2: { name: 'Bão Tố Phi Thử', title: 'Sóc Lốc Xoáy', img: './assets/pets/phong_thu_evo2.png' },
      evo3: { name: 'Thần Phong Sóc Bay', title: 'Thần Sóc Bão Gió', img: './assets/pets/phong_thu_evo3.png' },
    },
    base: { hp: 92, atk: 15, spd: 18 },
    skills: [
      { id: 'pf1', name: 'Lướt Gió Xẹt', unlockLv: 3, power: 1.0, em: '💨', desc: 'Lướt gió tấn công chớp nhoáng.' },
      { id: 'pf2', name: 'Tia Gió Thần Tốc', unlockLv: 10, power: 1.26, effect: 'fastcrit', em: '🌪️', desc: 'Chí mạng x1.45 khi trả lời nhanh < 4s!' },
      { id: 'pf3', name: 'Lốc Xoáy Đại Ngàn', unlockLv: 30, power: 1.62, effect: 'slow', em: '⚡', desc: 'Cuốn bay đối thủ và giảm 2s lượt sau.' },
    ],
    desc: 'Lướt gió êm ru giữa các tán cây với tốc độ đáng kinh ngạc.',
    quotes: ['Vù vù! Nhanh lắm!', 'Catch the wind!', 'Cho mình hạt dẻ đi!', 'Super agile!'],
  },
  van_dieu: {
    id: 'van_dieu', order: 16, elem: 'thunder', em: '🕊️', hasAssets: true, rarity: 'rare',
    stages: {
      baby: { name: 'Diều Hâu Mây', title: 'Tiểu Vân Điểu', img: './assets/pets/van_dieu_baby.png' },
      evo1: { name: 'Bạch Vân Ưng', title: 'Ưng Mây Trắng', img: './assets/pets/van_dieu_evo1.png' },
      evo2: { name: 'Lăng Tiêu Chiến Ưng', title: 'Chiến Ưng Bầu Trời', img: './assets/pets/van_dieu_evo2.png' },
      evo3: { name: 'Thiên Không Thần Ưng', title: 'Thần Ưng Thiên Không', img: './assets/pets/van_dieu_evo3.png' },
    },
    base: { hp: 96, atk: 16, spd: 17 },
    skills: [
      { id: 'vd1', name: 'Cánh Mây Chém Gió', unlockLv: 3, power: 1.02, em: '🕊️', desc: 'Tạo lưỡi gió sắc lẹm từ trên cao.' },
      { id: 'vd2', name: 'Lao Từ Tầng Mây', unlockLv: 10, power: 1.28, effect: 'crit', em: '☁️', desc: 'Bổ nhào cực mạnh, dễ chí mạng.' },
      { id: 'vd3', name: 'Thiên Không Phán Quyết', unlockLv: 30, power: 1.68, effect: 'pierce', em: '⚡', desc: 'Cú lao sấm sét xuyên thủng mọi khiên.' },
    ],
    desc: 'Sải cánh xuyên mây, tầm nhìn xa ngàn dặm không bỏ sót chi tiết nào.',
    quotes: ['Nhìn xa trông rộng!', 'Sky is the limit!', 'Bay lên Band 8.5!', 'Sharp eyes!'],
  },
  dien_thach: {
    id: 'dien_thach', order: 17, elem: 'thunder', em: '🦔', hasAssets: true, rarity: 'rare',
    stages: {
      baby: { name: 'Nhím Điện', title: 'Tiểu Lôi Nhím', img: './assets/pets/dien_thach_baby.png' },
      evo1: { name: 'Châm Lôi Nhím', title: 'Nhím Gai Điện', img: './assets/pets/dien_thach_evo1.png' },
      evo2: { name: 'Từ Trường Chiến Nhím', title: 'Chiến Nhím Sấm', img: './assets/pets/dien_thach_evo2.png' },
      evo3: { name: 'Lôi Giáp Thần Nhím', title: 'Thần Nhím Lôi Giáp', img: './assets/pets/dien_thach_evo3.png' },
    },
    base: { hp: 104, atk: 16, spd: 14 },
    skills: [
      { id: 'dt1', name: 'Gai Điện Tí Tách', unlockLv: 3, power: 1.02, em: '⚡', desc: 'Cuộn tròn bắn tia điện vào đối thủ.' },
      { id: 'dt2', name: 'Giáp Từ Trường', unlockLv: 10, power: 1.18, effect: 'shield', em: '🛡️', desc: 'Vừa giật điện vừa bật khiên giảm 35% sát thương.' },
      { id: 'dt3', name: 'Bão Gai Cao Thế', unlockLv: 30, power: 1.66, effect: 'crit', em: '🌩️', desc: 'Phóng hàng trăm gai điện chí mạng.' },
    ],
    desc: 'Gai phát tia điện tí tách mỗi khi phấn khích học thêm từ mới.',
    quotes: ['Tí tách! Đầy điện!', 'High voltage!', 'Xoa nhẹ kẻo giật nhé~', 'Electric focus!'],
  },
  nguyet_tho: {
    id: 'nguyet_tho', order: 18, elem: 'shadow', em: '🐇', hasAssets: true, rarity: 'epic',
    stages: {
      baby: { name: 'Thỏ Mặt Trăng', title: 'Tiểu Nguyệt Thố', img: './assets/pets/nguyet_tho_baby.png' },
      evo1: { name: 'Ngọc Thố Ánh Trăng', title: 'Thỏ Trăng Bạc', img: './assets/pets/nguyet_tho_evo1.png' },
      evo2: { name: 'Nguyệt Ảnh Linh Thố', title: 'Linh Thố Huyền Ảo', img: './assets/pets/nguyet_tho_evo2.png' },
      evo3: { name: 'Hằng Nga Thần Thố', title: 'Thần Thố Cung Trăng', img: './assets/pets/nguyet_tho_evo3.png' },
    },
    base: { hp: 98, atk: 16, spd: 16 },
    skills: [
      { id: 'nt1', name: 'Tia Trăng Bạc', unlockLv: 3, power: 1.04, em: '🌙', desc: 'Bắn luồng ánh trăng huyền ảo.' },
      { id: 'nt2', name: 'Ảo Ảnh Cung Trăng', unlockLv: 10, power: 1.22, effect: 'guard', em: '✨', desc: 'Hào quang trăng giảm 50% sát thương nếu lỡ sai.' },
      { id: 'nt3', name: 'Nguyệt Thực Tối Thượng', unlockLv: 30, power: 1.7, effect: 'crit', em: '🌕', desc: 'Triệu hồi trăng tròn giáng đòn chí mạng.' },
    ],
    desc: 'Nhảy múa dưới ánh trăng bạc, người bạn tuyệt vời cho những buổi học đêm.',
    quotes: ['Ánh trăng đẹp quá!', 'Night owl buddy!', 'Nhảy cao nào!', 'Moonlight power!'],
  },
  thach_gau: {
    id: 'thach_gau', order: 19, elem: 'earth', em: '🐻', hasAssets: true, rarity: 'rare',
    stages: {
      baby: { name: 'Gấu Pha Lê', title: 'Tiểu Thạch Hùng', img: './assets/pets/thach_gau_baby.png' },
      evo1: { name: 'Thạch Giáp Hùng', title: 'Gấu Giáp Đá', img: './assets/pets/thach_gau_evo1.png' },
      evo2: { name: 'Kim Cương Chiến Hùng', title: 'Gấu Kim Cương', img: './assets/pets/thach_gau_evo2.png' },
      evo3: { name: 'Sơn Thần Đại Hùng', title: 'Thần Gấu Pha Lê', img: './assets/pets/thach_gau_evo3.png' },
    },
    base: { hp: 126, atk: 15, spd: 9 },
    skills: [
      { id: 'tg1', name: 'Cú Vả Pha Lê', unlockLv: 3, power: 1.04, em: '💎', desc: 'Vung tay pha lê nặng tựa núi đá.' },
      { id: 'tg2', name: 'Giáp Kim Cương', unlockLv: 10, power: 1.18, effect: 'shield', em: '🪨', desc: 'Tạo giáp cứng giảm 35% sát thương nhận.' },
      { id: 'tg3', name: 'Động Đất Sơn Thần', unlockLv: 30, power: 1.66, effect: 'pierce', em: '⛰️', desc: 'Rung chuyển mặt đất xuyên qua phòng thủ.' },
    ],
    desc: 'Bộ lông ánh pha lê vững chãi như núi, cực kỳ đáng tin cậy.',
    quotes: ['Vững như núi!', 'Rock solid!', 'Cho mình ăn thật no nhé!', 'Unbreakable!'],
  },
  tinh_linh_cu: {
    id: 'tinh_linh_cu', order: 20, elem: 'shadow', em: '🦉', hasAssets: true, rarity: 'legendary',
    stages: {
      baby: { name: 'Cú Sao Đêm', title: 'Tiểu Tinh Cú', img: './assets/pets/tinh_linh_cu_baby.png' },
      evo1: { name: 'Tinh Quang Cú', title: 'Cú Mũ Học Viện', img: './assets/pets/tinh_linh_cu_evo1.png' },
      evo2: { name: 'Hiền Giả Cú Đêm', title: 'Hiền Giả Tinh Tú', img: './assets/pets/tinh_linh_cu_evo2.png' },
      evo3: { name: 'Tinh Tú Thần Cú', title: 'Thần Cú Tri Thức', img: './assets/pets/tinh_linh_cu_evo3.png' },
    },
    base: { hp: 106, atk: 18, spd: 16 },
    skills: [
      { id: 'tc1', name: 'Ánh Sao Tri Thức', unlockLv: 3, power: 1.06, em: '🌟', desc: 'Phóng luồng ánh sao sắc sảo.' },
      { id: 'tc2', name: 'Sách Phép Bảo Hộ', unlockLv: 10, power: 1.24, effect: 'guard', em: '📖', desc: 'Tri thức bảo vệ: giảm 50% sát thương nếu lỡ sai.' },
      { id: 'tc3', name: 'Mưa Sao Băng Huyền Thoại', unlockLv: 30, power: 1.78, effect: 'crit', em: '🌌', desc: 'Tuyệt kỹ Huyền thoại giáng mưa sao băng!' },
    ],
    desc: 'Bậc thầy học thuật huyền thoại trong 20 Linh Thú, ghi nhớ hàng vạn từ vựng.',
    quotes: ['Hoo hoo! Rất xuất sắc!', 'Wisdom is strength!', 'Đọc thêm 1 trang nào!', 'Band 9.0 awaits!'],
  },
};

export const STARTER_IDS = Object.values(PET_SPECIES).filter((s) => s.hasAssets).map((s) => s.id);
export const ALL_SPECIES_LIST = Object.values(PET_SPECIES).sort((a, b) => a.order - b.order);

// 24 Nền cảnh Habitat cho thẻ Linh Thú (4 nền khởi đầu + 20 nền mở rộng v1.72.1)
export const PET_HABITATS = [
  { id: 'meadow', name: 'Thảo Nguyên Nắng Sớm', em: '🌿', rarity: 'common', price: 0, cur: 'gold', img: './assets/pets/bg/meadow.png', desc: 'Đồng cỏ xanh mướt, cây táo và bầu trời trong veo — miễn phí mặc định.' },
  { id: 'mushroom', name: 'Rừng Nấm Cổ Tích', em: '🍄', rarity: 'rare', price: 330, cur: 'gold', img: './assets/pets/bg/mushroom.png', desc: 'Khu rừng nấm đỏ chấm trắng, suối trong và đom đóm lấp lánh.' },
  { id: 'coral', name: 'Bờ Biển San Hô', em: '🏖️', rarity: 'epic', price: 480, cur: 'gold', img: './assets/pets/bg/coral.png', desc: 'Cát vàng nắng ấm, sóng ngọc lam và rặng san hô rực rỡ.' },
  { id: 'volcano_sky', name: 'Đền Mây Tinh Thể', em: '☁️', rarity: 'legendary', price: 825, cur: 'gold', img: './assets/pets/bg/volcano_sky.png', desc: 'Đảo mây bồng bềnh cùng tinh thể phát sáng và cầu vồng huyền diệu.' },
  // === 20 NỀN CẢNH MỚI (v1.72.1) ===
  { id: 'sunflower', name: 'Cánh Đồng Hướng Dương', em: '🌻', rarity: 'common', price: 360, cur: 'gold', img: './assets/pets/bg/sunflower.png', desc: 'Biển hoa hướng dương rực rỡ nắng hè và hàng rào gỗ mộc.' },
  { id: 'sakura', name: 'Rừng Hoa Anh Đào', em: '🌸', rarity: 'rare', price: 390, cur: 'gold', img: './assets/pets/bg/sakura.png', desc: 'Cánh hoa anh đào rơi nhẹ bên cầu gỗ nhỏ và thảm cỏ xanh.' },
  { id: 'autumn', name: 'Thung Lũng Lá Đỏ', em: '🍁', rarity: 'rare', price: 390, cur: 'gold', img: './assets/pets/bg/autumn.png', desc: 'Rừng phong mùa thu nhuộm đỏ cam ấm áp đầy lãng mạn.' },
  { id: 'bamboo', name: 'Rừng Trúc Sương Mù', em: '🎋', rarity: 'rare', price: 420, cur: 'gold', img: './assets/pets/bg/bamboo.png', desc: 'Rừng trúc xanh mướt, đá rêu và dòng suối yên bình.' },
  { id: 'snow_pine', name: 'Rừng Thông Tuyết Trắng', em: '❄️', rarity: 'rare', price: 450, cur: 'gold', img: './assets/pets/bg/snow_pine.png', desc: 'Tuyết trắng phủ đầy cây thông cùng ánh đèn lồng ấm áp.' },
  { id: 'oasis', name: 'Ốc Đảo Sa Mạc Vàng', em: '🏜️', rarity: 'rare', price: 450, cur: 'gold', img: './assets/pets/bg/oasis.png', desc: 'Cồn cát vàng rực, hồ nước xanh ngọc và hàng cây chà là.' },
  { id: 'cozy_room', name: 'Góc Học Tập Ấm Cúng', em: '📚', rarity: 'rare', price: 480, cur: 'gold', img: './assets/pets/bg/cozy_room.png', desc: 'Sàn gỗ ấm, giá sách IELTS đầy màu sắc và khung cửa nắng sớm.' },
  { id: 'sunset_pier', name: 'Bến Cảng Hoàng Hôn', em: '🌅', rarity: 'rare', price: 510, cur: 'gold', img: './assets/pets/bg/sunset_pier.png', desc: 'Cầu gỗ ven biển nhuộm cam tím hoàng hôn cùng ngọn hải đăng.' },
  { id: 'zen_garden', name: 'Vườn Thiền Hồ Sen', em: '🪷', rarity: 'rare', price: 540, cur: 'gold', img: './assets/pets/bg/zen_garden.png', desc: 'Hồ sen hồng nở rộ bên đèn đá cổ và rặng liễu rủ tĩnh lặng.' },
  { id: 'candy_land', name: 'Vương Quốc Kẹo Ngọt', em: '🍭', rarity: 'epic', price: 570, cur: 'gold', img: './assets/pets/bg/candy_land.png', desc: 'Đồi bánh kem, cây kẹo mút khổng lồ và mây bông gòn ngọt ngào.' },
  { id: 'starry_hill', name: 'Đồi Cỏ Đêm Đầy Sao', em: '🌌', rarity: 'epic', price: 600, cur: 'gold', img: './assets/pets/bg/starry_hill.png', desc: 'Đồi cỏ đêm lung linh dải ngân hà, sao băng và đom đóm.' },
  { id: 'volcano', name: 'Hẻm Núi Dung Nham', em: '🌋', rarity: 'epic', price: 630, cur: 'gold', img: './assets/pets/bg/volcano.png', desc: 'Hẻm núi nham thạch rực lửa — thánh địa của Linh Thú Hệ Hỏa!' },
  { id: 'crystal_cave', name: 'Hang Động Pha Lê', em: '💎', rarity: 'epic', price: 660, cur: 'gold', img: './assets/pets/bg/crystal_cave.png', desc: 'Hang động lấp lánh cụm pha lê lam-tím phát sáng huyền bí.' },
  { id: 'academy_yard', name: 'Sân Học Viện Phép Thuật', em: '🏰', rarity: 'epic', price: 675, cur: 'gold', img: './assets/pets/bg/academy_yard.png', desc: 'Sân lát đá cổ điển, tháp đồng hồ học viện và cờ phướn rực rỡ.' },
  { id: 'deep_sea', name: 'Cung Điện Đáy Biển', em: '🔱', rarity: 'epic', price: 690, cur: 'gold', img: './assets/pets/bg/deep_sea.png', desc: 'Đáy đại dương xanh thẳm, bong bóng bay lên và lâu đài san hô.' },
  { id: 'ancient_ruins', name: 'Di Tích Đền Cổ Rừng Xanh', em: '🏛️', rarity: 'epic', price: 720, cur: 'gold', img: './assets/pets/bg/ancient_ruins.png', desc: 'Cột đá cổ phủ dây leo cùng bia chữ phát sáng ánh lục bảo.' },
  { id: 'rainbow_meadow', name: 'Thảo Nguyên Cầu Vồng', em: '🌈', rarity: 'legendary', price: 750, cur: 'gold', img: './assets/pets/bg/rainbow_meadow.png', desc: 'Đồng cỏ hoa bảy sắc rực rỡ dưới vòm cầu vồng đôi kỳ diệu.' },
  { id: 'aurora', name: 'Thung Lũng Cực Quang', em: '✨', rarity: 'legendary', price: 780, cur: 'gold', img: './assets/pets/bg/aurora.png', desc: 'Đêm băng giá huyền ảo rực sáng dải cực quang xanh tím.' },
  { id: 'moon_palace', name: 'Cung Trăng Ngọc Bích', em: '🌕', rarity: 'legendary', price: 900, cur: 'gold', img: './assets/pets/bg/moon_palace.png', desc: 'Sân đá ánh trăng vàng, cây đa phát sáng dưới vầng trăng tròn.' },
  { id: 'dragon_peak', name: 'Đỉnh Đấu Trường Thần Long', em: '🐉', rarity: 'legendary', price: 1020, cur: 'gold', img: './assets/pets/bg/dragon_peak.png', desc: 'Đỉnh núi trên tầng mây vàng rực cùng cột rồng uy nghi tối thượng!' },
];

// Vật phẩm chăm sóc Linh Thú (mua bằng vàng cày học & game — tách riêng Đồ ăn · Nước uống · Nước tắm · Đồ chơi · Hồi sinh)
export const PET_ITEMS = {
  // === ĐỒ ĂN (5 món từ cơ bản tới cao cấp cho Linh Thú Lv cao) ===
  food_rice: {
    id: 'food_rice', cat: 'food', em: '🍙', name: 'Cơm nắm Linh Thú', rarity: 'common',
    price: 23, cur: 'gold',
    desc: 'Bữa ăn nhẹ hằng ngày. +30 No (theo Lv) · +10 Pet EXP.',
    effect: { hunger: 30, mood: 4, exp: 10 },
  },
  food_burger: {
    id: 'food_burger', cat: 'food', em: '🍔', name: 'Burger Thảo Nguyên', rarity: 'common',
    price: 42, cur: 'gold',
    desc: 'Bánh kẹp thơm béo. +52 No (theo Lv) · +6 Vui · +18 Pet EXP.',
    effect: { hunger: 52, mood: 6, exp: 18 },
  },
  food_meat: {
    id: 'food_meat', cat: 'food', em: '🍖', name: 'Thịt nướng thơm', rarity: 'rare',
    price: 68, cur: 'gold',
    desc: 'Món khoái khẩu giàu đạm. +75 No (theo Lv) · +10 Vui · +28 Pet EXP.',
    effect: { hunger: 75, mood: 10, exp: 28 },
  },
  food_feast: {
    id: 'food_feast', cat: 'food', em: '🍱', name: 'Tiệc Linh Quả', rarity: 'epic',
    price: 128, cur: 'gold',
    desc: 'Khẩu phần lớn cho Linh Thú cấp cao. +115 No · +20 Vui · +55 Pet EXP.',
    effect: { hunger: 115, mood: 20, exp: 55 },
  },
  food_dragon_steak: {
    id: 'food_dragon_steak', cat: 'food', em: '🥩', name: 'Bít Tết Thần Thú', rarity: 'legendary',
    price: 225, cur: 'gold',
    desc: 'Đại tiệc siêu bổ cho Linh Thú tiến hóa bậc cao! +180 No · +30 Vui · +95 Pet EXP.',
    effect: { hunger: 180, mood: 30, exp: 95 },
  },

  // === v1.85.0: MÓN TỰ NẤU Ở NÔNG TRẠI (farmOnly: không bán ở cửa hàng, chỉ có khi tự nấu) ===
  food_salad: {
    id: 'food_salad', cat: 'food', em: '🥗', name: 'Salad rau củ', rarity: 'common', farmOnly: true,
    price: 16, cur: 'gold',
    desc: 'Rau tươi tự trồng. +40 No (theo Lv) · +8 Vui · +14 Pet EXP.',
    effect: { hunger: 40, mood: 8, exp: 14 },
  },
  food_omelet: {
    id: 'food_omelet', cat: 'food', em: '🍳', name: 'Trứng chiên hành', rarity: 'common', farmOnly: true,
    price: 24, cur: 'gold',
    desc: 'Trứng gà nhà nuôi chiên hành thơm. +55 No (theo Lv) · +8 Vui · +18 Pet EXP.',
    effect: { hunger: 55, mood: 8, exp: 18 },
  },
  food_pumpkin_soup: {
    id: 'food_pumpkin_soup', cat: 'food', em: '🥣', name: 'Súp bí ngô sữa', rarity: 'rare', farmOnly: true,
    price: 40, cur: 'gold',
    desc: 'Súp bí ngô nấu sữa bò tươi. +70 No (theo Lv) · +12 Vui · +26 Pet EXP.',
    effect: { hunger: 70, mood: 12, exp: 26 },
  },
  food_stew: {
    id: 'food_stew', cat: 'food', em: '🍲', name: 'Thịt heo kho khoai', rarity: 'rare', farmOnly: true,
    price: 50, cur: 'gold',
    desc: 'Thịt heo nhà nuôi kho khoai tây. +85 No (theo Lv) · +12 Vui · +32 Pet EXP.',
    effect: { hunger: 85, mood: 12, exp: 32 },
  },
  food_roast_chicken: {
    id: 'food_roast_chicken', cat: 'food', em: '🍗', name: 'Gà nướng mật ong', rarity: 'rare', farmOnly: true,
    price: 52, cur: 'gold',
    desc: 'Gà nhà nuôi nướng vàng giòn. +80 No (theo Lv) · +15 Vui · +30 Pet EXP.',
    effect: { hunger: 80, mood: 15, exp: 30 },
  },

  // === NƯỚC UỐNG RIÊNG (4 món — chỉ dùng giải khát) ===
  water_spring: {
    id: 'water_spring', cat: 'water', em: '💧', name: 'Nước suối uống', rarity: 'common',
    price: 15, cur: 'gold',
    desc: 'Nước uống tinh khiết giải khát. +35 Nước (theo Lv) · +8 Pet EXP.',
    effect: { thirst: 35, exp: 8 },
  },
  water_juice: {
    id: 'water_juice', cat: 'water', em: '🧃', name: 'Nước ép táo rừng', rarity: 'common',
    price: 33, cur: 'gold',
    desc: 'Nước uống ngọt mát nhiều vitamin. +60 Nước (theo Lv) · +8 Vui · +16 Pet EXP.',
    effect: { thirst: 60, mood: 8, exp: 16 },
  },
  water_milk: {
    id: 'water_milk', cat: 'water', em: '🥛', name: 'Sữa linh quả', rarity: 'rare',
    price: 57, cur: 'gold',
    desc: 'Đồ uống bổ dưỡng. +90 Nước (theo Lv) · +15 Vui · +26 Pet EXP.',
    effect: { thirst: 90, mood: 15, exp: 26 },
  },
  water_nectar: {
    id: 'water_nectar', cat: 'water', em: '🍯', name: 'Mật hoa tiên', rarity: 'epic',
    price: 113, cur: 'gold',
    desc: 'Thức uống hảo hạng cho Linh Thú cấp cao. +150 Nước · +25 Vui · +48 Pet EXP.',
    effect: { thirst: 150, mood: 25, exp: 48 },
  },
  // v1.85.0: đồ uống tự làm từ vườn trái cây
  water_smoothie: {
    id: 'water_smoothie', cat: 'water', em: '🥭', name: 'Sinh tố xoài sữa', rarity: 'rare', farmOnly: true,
    price: 42, cur: 'gold',
    desc: 'Xoài chín xay sữa bò tươi. +85 Nước (theo Lv) · +14 Vui · +26 Pet EXP.',
    effect: { thirst: 85, mood: 14, exp: 26 },
  },

  // === NƯỚC TẮM & XÀ PHÒNG RIÊNG (4 món — hoàn toàn tách biệt với nước uống) ===
  bath_water: {
    id: 'bath_water', cat: 'bath', em: '🪣', name: 'Xô nước tắm ấm', rarity: 'common',
    price: 18, cur: 'gold',
    desc: 'Nước tắm riêng giúp rửa sạch bùn đất & dọn 💩. +40 Sạch · +8 Pet EXP.',
    effect: { clean: 40, exp: 8, clearPoop: true },
  },
  soap_foam: {
    id: 'soap_foam', cat: 'bath', em: '🧼', name: 'Xà phòng bọt tắm', rarity: 'common',
    price: 36, cur: 'gold',
    desc: 'Tắm sạch bong bóng, dọn hết chất thải. +70 Sạch · +10 Vui · +16 Pet EXP.',
    effect: { clean: 70, mood: 10, exp: 16, clearPoop: true },
  },
  soap_herb: {
    id: 'soap_herb', cat: 'bath', em: '🫧', name: 'Sữa tắm thảo mộc', rarity: 'rare',
    price: 68, cur: 'gold',
    desc: 'Nước tắm thảo mộc thơm mát cả ngày. +110 Sạch · +20 Vui · +30 Pet EXP.',
    effect: { clean: 110, mood: 20, exp: 30, clearPoop: true },
  },
  bath_spring: {
    id: 'bath_spring', cat: 'bath', em: '♨️', name: 'Tinh chất suối khoáng', rarity: 'epic',
    price: 128, cur: 'gold',
    desc: 'Nước tắm suối nóng chuyên cho Linh Thú cấp cao! +170 Sạch · +30 Vui · +52 Pet EXP.',
    effect: { clean: 170, mood: 30, exp: 52, clearPoop: true },
  },
  // Đồ chơi
  toy_ball: {
    id: 'toy_ball', cat: 'toy', em: '🎾', name: 'Bóng len vui nhộn', rarity: 'common',
    price: 38, cur: 'gold',
    desc: 'Tung bóng bắt mồi siêu vui. +45 Vui · +24 Pet EXP.',
    effect: { mood: 45, exp: 24 },
  },
  toy_blocks: {
    id: 'toy_blocks', cat: 'toy', em: '🧩', name: 'Khối gỗ chữ cái', rarity: 'rare',
    price: 68, cur: 'gold',
    desc: 'Vừa chơi vừa học từ vựng. +80 Vui · +48 Pet EXP.',
    effect: { mood: 80, exp: 48 },
  },
  // Đặc biệt & Trứng
  evo_cake: {
    id: 'evo_cake', cat: 'toy', em: '🧁', name: 'Bánh Tăng Cấp', rarity: 'epic',
    price: 210, cur: 'gold',
    desc: 'Bánh phép thuật giàu kinh nghiệm. +110 Pet EXP ngay lập tức!',
    effect: { hunger: 20, mood: 15, exp: 110 },
  },
  revive_amulet: {
    id: 'revive_amulet', cat: 'revive', em: '🏮', name: 'Trường Sinh Linh Giá', rarity: 'legendary',
    price: 1200, cur: 'gold',
    desc: 'Thần vật hồi sinh Linh Thú tử vong do đói, khát nước hoặc không tắm quá lâu (giữ nguyên Lv & tiến hóa, hồi 70% chỉ số).',
    effect: { revive: true },
  },
  egg_mystery: {
    id: 'egg_mystery', cat: 'egg', em: '🥚', name: 'Trứng Linh Thú Bí Ẩn', rarity: 'epic',
    price: 3750, cur: 'gold',
    desc: 'Siêu hiếm! Ấp nở NGẪU NHIÊN 1 trong 20 Linh Thú (cũng có tỷ lệ thấp rớt từ bài test khó / tuần / tháng).',
    effect: { hatchRandom: true },
  },
  egg_gold: {
    id: 'egg_gold', cat: 'egg', em: '🌟', name: 'Trứng Hoàng Kim (Ngẫu nhiên)', rarity: 'legendary',
    price: 38, cur: 'gems',
    desc: 'Trứng quý đổi bằng Kim cương cày từ Thử thách & Band: mở NGẪU NHIÊN ưu tiên loài bạn chưa có!',
    effect: { hatchRandomUnique: true },
  },
};

// Lịch Điểm danh 7 ngày lặp vòng (Ngày 7 có thêm 10% cơ hội hên xui nổ Trứng Linh Thú!)
export const DAILY_CHECKIN_REWARDS = [
  { day: 1, title: 'Khởi hành', gold: 50, gems: 0, petItems: { food_rice: 2 }, label: '50 🪙 + 2 Cơm nắm' },
  { day: 2, title: 'Tiếp sức', gold: 60, gems: 0, petItems: { food_rice: 2, water_spring: 2 }, label: '60 🪙 + 2 Cơm nắm + 2 Nước suối' },
  { day: 3, title: 'Sạch thơm', gold: 80, gems: 0, petItems: { food_meat: 1, soap_foam: 2 }, items: { hint: 1 }, label: '80 🪙 + 1 Thịt nướng + 2 Xà phòng + 1 Gợi ý' },
  { day: 4, title: 'Bữa ngon', gold: 100, gems: 0, petItems: { food_meat: 2, toy_ball: 1 }, label: '100 🪙 + 2 Thịt nướng + 1 Bóng' },
  { day: 5, title: 'Tăng tốc', gold: 120, gems: 0, petItems: { food_meat: 2, water_milk: 2 }, items: { potion: 1 }, label: '120 🪙 + 2 Thịt nướng + 2 Sữa + 1 Bình EXP' },
  { day: 6, title: 'Kiên trì', gold: 150, gems: 0, petItems: { food_feast: 1 }, items: { freeze: 1, chest: 1 }, label: '150 🪙 + 1 Tiệc Linh Quả + 1 Bùa chuỗi + 1 Rương' },
  { day: 7, title: 'Đại Lễ Ngày 7', gold: 250, gems: 2, petItems: { food_feast: 2, evo_cake: 2 }, luckyEggChance: 0.10, label: '250 🪙 + 2 💎 + 2 Tiệc Linh Quả + 2 Bánh EXP (+10% 🥚)', big: true },
];
