// Toàn bộ hằng số cân bằng và cấu hình cốt lõi của IELTS Mỗi Ngày (Task 1.4).
export const APP_VERSION = '3.34.1'; // tăng cùng VERSION trong sw.js
export const SCHEMA_VERSION = 7;
export const SEEN_CORRECT_DAYS = 14;
export const QTYPE_LABEL = {
  match_heading: 'Matching headings',
  sentence_completion: 'Sentence completion',
  form_completion: 'Form completion',
};
export const WRITING_RUBRIC = [
  { id: 'tr', label: 'TR', name: 'TR (Task Response · Đáp ứng đề)', qs: ['Trả lời đủ mọi vế câu hỏi của đề bài, không lạc đề', 'Nêu quan điểm rõ ràng và nhất quán từ Mở bài tới Kết bài', 'Mỗi luận điểm đều có giải thích lý do và ví dụ minh hoạ cụ thể'] },
  { id: 'cc', label: 'CC', name: 'CC (Coherence & Cohesion · Mạch lạc)', qs: ['Chia đoạn rõ ràng (Mở – Thân 1 – Thân 2 – Kết)', 'Mỗi đoạn thân bài tập trung vào 1 ý chính rõ ràng', 'Dùng từ nối và từ quy chiếu (this, such, their) tự nhiên, không lạm dụng'] },
  { id: 'lr', label: 'LR', name: 'LR (Lexical Resource · Từ vựng)', qs: ['Dùng từ vựng đa dạng đúng chủ đề, paraphrase tránh lặp từ', 'Có ít nhất 2–3 collocation tự nhiên và văn phong học thuật', 'Đã soát chính tả và dạng từ (n/v/adj/adv)'] },
  { id: 'gra', label: 'GRA', name: 'GRA (Grammatical Range & Accuracy · Ngữ pháp)', qs: ['Kết hợp câu đơn và câu phức/câu ghép tự nhiên', 'Chia đúng thì và hoà hợp chủ ngữ – động từ', 'Dấu câu và cấu trúc câu rõ ràng, ít lỗi ảnh hưởng nghĩa'] },
];
export const WRITING_RUBRIC_T1 = [
  { id: 'tr', label: 'TA', name: 'TA (Task Achievement · Hoàn thành yêu cầu biểu đồ)', qs: ['Có câu Overview nêu rõ xu hướng/điểm nổi bật chung (không nhồi số liệu vụn)', 'Trích số liệu chính xác, có chọn lọc và so sánh các nhóm chính', 'Khách quan tuyệt đối: không suy đoán nguyên nhân, không nêu ý kiến cá nhân (I think…)'] },
  { id: 'cc', label: 'CC', name: 'CC (Coherence & Cohesion · Mạch lạc)', qs: ['Chia 4 đoạn rõ ràng (Mở bài · Overview · Thân bài 1 · Thân bài 2)', 'Nhóm số liệu hợp lý theo xu hướng hoặc đặc điểm chung', 'Dùng từ nối so sánh (while, whereas, in contrast) tự nhiên'] },
  { id: 'lr', label: 'LR', name: 'LR (Lexical Resource · Từ vựng)', qs: ['Paraphrase đề bài ở mở bài, đa dạng từ tả xu hướng và so sánh', 'Dùng đúng đơn vị và collocation mô tả số liệu (account for, percentage points…)', 'Đã soát chính tả và dạng từ (rise/rose, sharp/sharply…)'] },
  { id: 'gra', label: 'GRA', name: 'GRA (Grammatical Range & Accuracy · Ngữ pháp)', qs: ['Dùng đúng thì theo mốc thời gian (quá khứ / hiện tại / tương lai / bị động)', 'Kết hợp nhiều cấu trúc tả số liệu (which, compared with, followed by…)', 'Dấu câu, giới từ số liệu (from…to, by, at) và số ít/nhiều chính xác'] },
];
export const rubricForTask = (task) => (/task\s*1/i.test(String(task || '')) ? WRITING_RUBRIC_T1 : WRITING_RUBRIC);

export const DEFAULTS = {
  newPerDay: 40,
  maxReviewPerDay: 0, // 0 = không giới hạn số thẻ ôn mỗi ngày
  newCardExercise: true, // mặc định kèm 1 bài tập ngay sau thẻ mới
  profileName: '',
  studyGoal: '',
  sfx: true,
  haptic: true,
  xmas: 'auto', // v3.30.0: trang trí Noel theo mùa; 'off' = tắt hẳn
  remindTime: '20:00',
  remindTimes: ['08:00', '13:00', '20:00'],
  disciplineMode: 'vua',
  rate: 0.9,
  accent: 'en-GB',
  ttsEngine: 'neural',
  voice: 'en-GB-SoniaNeural',
  autoOpen: true,
};

// Danh mục giọng tiếng Anh Neural HD (Microsoft Edge Neural TTS — chuẩn từ Daily_Intel_English)
export const NEURAL_VOICES = [
  { id: 'en-GB-SoniaNeural', accent: 'en-GB', gender: 'f', name: 'Sonia (Nữ · Anh-Anh · chuẩn IELTS)' },
  { id: 'en-GB-RyanNeural', accent: 'en-GB', gender: 'm', name: 'Ryan (Nam · Anh-Anh · BBC)' },
  { id: 'en-GB-LibbyNeural', accent: 'en-GB', gender: 'f', name: 'Libby (Nữ · Anh-Anh · rõ chậm)' },
  { id: 'en-US-JennyNeural', accent: 'en-US', gender: 'f', name: 'Jenny (Nữ · Anh-Mỹ · tự nhiên)' },
  { id: 'en-US-GuyNeural', accent: 'en-US', gender: 'm', name: 'Guy (Nam · Anh-Mỹ · rõ ràng)' },
  { id: 'en-US-AriaNeural', accent: 'en-US', gender: 'f', name: 'Aria (Nữ · Anh-Mỹ · biểu cảm)' },
  { id: 'en-AU-NatashaNeural', accent: 'en-AU', gender: 'f', name: 'Natasha (Nữ · Anh-Úc · chuẩn IELTS)' },
  { id: 'en-AU-WilliamMultilingualNeural', accent: 'en-AU', gender: 'm', name: 'William (Nam · Anh-Úc · tự nhiên)' },
];
export const DEFAULT_VOICE_BY_ACCENT = {
  'en-GB': { f: 'en-GB-SoniaNeural', m: 'en-GB-RyanNeural' },
  'en-US': { f: 'en-US-JennyNeural', m: 'en-US-GuyNeural' },
  'en-AU': { f: 'en-AU-NatashaNeural', m: 'en-AU-WilliamMultilingualNeural' },
};

export const TYPE_LABEL = { vocab: 'Từ vựng', colloc: 'Collocation', grammar: 'Ngữ pháp' };
export const TYPE_COLOR = { vocab: 'blue', colloc: 'purple', grammar: 'yellow' };
export const POS_VI = {
  n: 'Danh từ', v: 'Động từ', adj: 'Tính từ', adv: 'Trạng từ',
  prep: 'Giới từ', conj: 'Liên từ', pron: 'Đại từ', det: 'Hạn định từ',
  'phr v': 'Cụm động từ', idiom: 'Thành ngữ', colloc: 'Cụm từ cố định',
};
export const REGISTER_LABEL = {
  formal: 'Trang trọng', academic: 'Học thuật', neutral: 'Thông dụng', informal: 'Giao tiếp', slang: 'Tiếng lóng',
};

// Ôn tập ngắt quãng (SRS)
export const LADDER = [1, 3, 7, 14, 30, 60, 120, 240];
export const STEPS = [1, 10]; // phút

// Từ viết tắt mà giọng máy hay đánh vần sai
export const SAY_AS = [[/\bIELTS\b/gi, 'eye-elts'], [/\bTOEFL\b/gi, 'toe-full'], [/\bTOEIC\b/gi, 'toe-ick']];

// Giới hạn game & nói
export const GAME_FULL_PER_DAY = 8;
export const SPEAK_MIN_WORDS = 25;

// Gói hình game
export const ASSET_CACHE = 'ielts-assets-v10'; // trùng tên trong sw.js
export const MODULE_NAMES = {
  characters: 'Nhân vật', npcs: 'NPC', monsters: 'Quái vật', weapons: 'Vũ khí',
  items: 'Vật phẩm', 'map-tiles': 'Ô bản đồ', plants: 'Thực vật',
  architecture: 'Kiến trúc', quests: 'Nhiệm vụ', decorations: 'Trang trí',
};

// 7 kỹ năng và hành trình 11 bậc (Band 0 → 8.5)
export const SKILLS = {
  voc: { name: 'Từ vựng', em: '📚', color: '#4f8fd9' },
  gra: { name: 'Ngữ pháp', em: '📐', color: '#8e6ad8' },
  lis: { name: 'Nghe', em: '🎧', color: '#4caf7d' },
  rea: { name: 'Đọc', em: '📖', color: '#2fa3a3' },
  spe: { name: 'Nói', em: '💬', color: '#f08a3c' },
  wri: { name: 'Viết', em: '✍️', color: '#e0607e' },
  pro: { name: 'Phát âm', em: '🗣️', color: '#d9a42b' },
};
export const STATS = Object.keys(SKILLS);

export const TIERS = [
  { band: 0, img: 1, name: 'Tân binh', en: 'Newbie', d: 'Áo hoodie, ba lô, cuốn sổ và cây bút chì sau tai.' },
  { band: 2, img: 2, name: 'Học việc từ vựng', en: 'Word Apprentice', d: 'Áo khoác học viện, khăn đỏ, kiếm bút chì, chữ cái bay quanh tay.' },
  { band: 3, img: 3, name: 'Cận vệ ngữ pháp', en: 'Grammar Squire', d: 'Giáp da khắc rune xanh, khiên hình cuốn sách.' },
  { band: 3.5, img: 4, name: 'Kỹ sư ngôn ngữ sơ cấp', en: 'Junior Language Engineer', d: 'Găng cơ khí, kính bảo hộ, bảng chữ ba chiều.' },
  { band: 4, img: 5, name: 'Hiệp sĩ từ điển', fName: 'Nữ hiệp từ điển', en: 'Lexicon Knight', d: 'Giáp bạc viền vàng, khiên từ điển, kiếm rune.' },
  { band: 4.5, img: 6, name: 'Xạ thủ cú pháp', fName: 'Nữ xạ thủ cú pháp', en: 'Syntax Ranger', d: 'Áo choàng xanh rừng, cung ánh sáng, tên đầu chữ.' },
  { band: 5, img: 7, name: 'Pháp sư hùng biện', fName: 'Nữ pháp sư hùng biện', en: 'Rhetoric Mage', d: 'Áo pháp sư thêu vàng, sách phép bay, vòng phù chú.' },
  { band: 5.5, img: 8, name: 'Kiếm thánh đa ngữ', fName: 'Nữ kiếm thánh đa ngữ', en: 'Polyglot Blademaster', d: 'Giáp đen đỏ, katana chữ lửa, sóng âm quanh người.' },
  { band: 6.5, img: 9, name: 'Đại hiền giả ngôn từ', fName: 'Nữ hiền giả ngôn từ', en: 'Archsage of Words', d: 'Giáp trắng vàng, cánh bằng trang sách, vương miện bút lông.' },
  { band: 7.5, img: 9, aura: true, name: 'Đại hiền giả thức tỉnh', fName: 'Nữ hiền giả thức tỉnh', en: 'Awakened Archsage', d: 'Hào quang vàng bao quanh, sách phép tự mở, chữ bay thành vòng.' },
  { band: 8.5, img: 10, name: 'Thần ngôn ngữ', fName: 'Nữ thần ngôn ngữ', en: 'God of Lang', d: 'Giáp thần đen vàng, áo choàng sao, hào quang chữ, kiếm ánh sáng.' },
];
export const TOP = TIERS.length - 1;
export const tierTitle = (i, gender = 'male') => {
  const t = TIERS[Math.max(0, Math.min(TOP, i || 0))];
  return gender === 'female' && t.fName ? t.fName : t.name;
};
export const tierImg = (i, gender = 'male') => {
  const t = TIERS[Math.max(0, Math.min(TOP, i || 0))];
  const num = String(t.img).padStart(2, '0');
  return gender === 'female' ? `./img/hero/female/hero-${num}.webp` : `./img/hero/hero-${num}.webp`;
};
export const HERO_NAMES = {
  male: ['Lin', 'Minh', 'Đăng', 'Khôi', 'Hải'],
  female: ['Linh', 'Vy', 'Hạ', 'Nhi', 'An'],
};
export const HERO_PROFILES = {
  warrior: {
    id: 'warrior', em: '⚔️', cls3d: 'knight', focus: 'Đều cả 4 kỹ năng',
    male: { name: 'Chiến binh Toàn diện', desc: 'Cân bằng 4 kỹ năng, kiên trì bứt phá từng bậc.' },
    female: { name: 'Nữ hiệp Toàn diện', desc: 'Cân bằng 4 kỹ năng, bản lĩnh bứt phá từng bậc.' },
  },
  scholar: {
    id: 'scholar', em: '🔮', cls3d: 'mage', focus: 'Đọc · Viết · Ngữ pháp',
    male: { name: 'Pháp sư Học thuật', desc: 'Chiều sâu Ngữ pháp, Đọc và Viết chuẩn Band 7.5–8.5.' },
    female: { name: 'Nữ pháp sư Học thuật', desc: 'Chiều sâu Ngữ pháp, Đọc và Viết chuẩn Band 7.5–8.5.' },
  },
  ranger: {
    id: 'ranger', em: '🏹', cls3d: 'rogue', focus: 'Nghe · Nói · Phát âm',
    male: { name: 'Xạ thủ Phản xạ', desc: 'Luyện Nghe, Nói và Phát âm trôi chảy tự nhiên.' },
    female: { name: 'Nữ cung thủ Phản xạ', desc: 'Luyện Nghe, Nói và Phát âm trôi chảy tự nhiên.' },
  },
};
export const profileOf = (id = 'warrior', gender = 'male') => {
  const p = HERO_PROFILES[id] || HERO_PROFILES.warrior;
  const g = gender === 'female' ? p.female : p.male;
  return { id: p.id, em: p.em, cls3d: p.cls3d, focus: p.focus, name: g.name, desc: g.desc };
};
export const STAT_COST = [2, 4, 7, 11, 16, 23, 32, 45, 65, 95];

export const PROMO = [null,
  { lv: [1], n: 4, pas: 1, words: 0, sec: 75, pass: 60 },
  { lv: [1, 2], n: 5, pas: 1, words: 0, sec: 70, pass: 65 },
  { lv: [2], n: 6, pas: 1, words: 60, sec: 65, pass: 65 },
  { lv: [2, 3], n: 6, pas: 1, words: 80, sec: 60, pass: 70 },
  { lv: [3], n: 6, pas: 1, words: 100, sec: 58, pass: 70 },
  { lv: [3, 4], n: 8, pas: 2, words: 120, sec: 55, pass: 72 },
  { lv: [4], n: 8, pas: 2, words: 150, sec: 52, pass: 75 },
  { lv: [4, 5], n: 10, pas: 2, words: 200, sec: 48, pass: 78 },
  { lv: [5], n: 10, pas: 2, words: 250, sec: 44, pass: 82 },
  { lv: [5], n: 12, pas: 2, words: 280, sec: 40, pass: 88 },
];

export const ESSAYS = [
  'Describe your daily routine and explain which part of the day you enjoy most.',
  'Some people prefer to live in a big city, others in the countryside. Which do you prefer and why?',
  'Many students now study online instead of in a classroom. What are the advantages and disadvantages?',
  'Some people think that children should start learning a foreign language at primary school. Do you agree or disagree?',
  'In many countries, people are working longer hours. What are the causes of this, and what effects does it have on family life?',
  'Some believe that governments should spend money on public transport rather than building new roads. To what extent do you agree?',
  'Online shopping is replacing traditional shops. Discuss both views and give your own opinion.',
  'Tourism brings economic benefits but can damage local culture and the environment. Do the advantages outweigh the disadvantages?',
  'Some argue that the main goal of education is to prepare students for employment, while others believe it should develop critical thinking. Discuss both views.',
  'As technology increasingly replaces human workers, some people say a universal basic income is inevitable. To what extent do you agree or disagree?',
];

// Kinh tế game (Phase 23A: tái cân bằng để đủ vàng nuôi 1–3 Linh Thú mỗi ngày)
export const DIFF = {
  de: { name: 'Dễ', cls: 'green', exp: 12, gold: 25 },
  vua: { name: 'Vừa', cls: 'blue', exp: 22, gold: 50 },
  kho: { name: 'Khó', cls: 'yellow', exp: 38, gold: 90 },
  tt: { name: 'Thử thách', cls: 'purple', exp: 65, gold: 160, gems: 1 },
};

// Phần thưởng nhiệm vụ tuần cố định theo độ khó (không cho JSON kế hoạch tự đặt EXP/vàng tuỳ ý · Task 4.1)
export const WEEKLY_REWARD = {
  de: { exp: 35, gold: 100, gems: 0, chest: 0 },
  vua: { exp: 50, gold: 150, gems: 1, chest: 0 },
  kho: { exp: 65, gold: 180, gems: 1, chest: 1 },
  tt: { exp: 75, gold: 200, gems: 2, chest: 1 },
};

// Danh sách chỉ số thật từ nhật ký học mà nhiệm vụ tuần từ Claude được phép gắn vào
export const WEEKLY_METRICS = {
  days: { label: 'Số ngày học trong tuần', em: '📅', sk: 'all', max: 7 },
  reviews: { label: 'Lượt ôn thẻ', em: '🗂️', sk: 'voc', max: 500 },
  games: { label: 'Lượt chơi game', em: '🎲', sk: 'voc', max: 60 },
  grammar: { label: 'Câu ngữ pháp', em: '📐', sk: 'gra', max: 200 },
  listening: { label: 'Bài nghe', em: '🎧', sk: 'lis', max: 30 },
  reading: { label: 'Bài đọc', em: '📖', sk: 'rea', max: 30 },
  lr: { label: 'Bài nghe hoặc đọc', em: '🎧', sk: { lis: 1, rea: 1 }, max: 40 },
  speak: { label: 'Lượt luyện nói', em: '💬', sk: 'spe', max: 30 },
  words: { label: 'Từ luyện viết', em: '✍️', sk: 'wri', max: 3000 },
  pron: { label: 'Lượt luyện phát âm', em: '🗣️', sk: 'pro', max: 100 },
  ipa: { label: 'Câu luyện IPA', em: '🔤', sk: 'pro', max: 100 },
  boss: { label: 'Lần hạ boss', em: '👹', sk: 'voc', max: 14 },
  allq: { label: 'Ngày xong hết nhiệm vụ ngày', em: '🏆', sk: 'all', max: 7 },
};

export const ITEMS = {
  chest: { em: '🎁', name: 'Rương thưởng', d: 'Mở ra vàng, vật phẩm chăm thú, đôi khi có kim cương.', price: 120, rarity: 'epic' },
  freeze: { em: '🧊', name: 'Bùa giữ chuỗi', d: 'Tự dùng khi bạn lỡ nghỉ 1 ngày, chuỗi ngày không bị đứt và miễn phạt kỷ luật.', price: 180, rarity: 'rare' },
  potion: { em: '⚗️', name: 'Bình EXP x1.5', d: 'EXP nhận được tăng 50% trong 30 phút.', price: 270, rarity: 'epic' },
  hint: { em: '💡', name: 'Thẻ gợi ý', d: 'Loại 2 đáp án sai trong Trắc nghiệm và Đánh boss.', price: 30, rarity: 'common' },
  heart: { em: '❤️', name: 'Bình máu', d: 'Hồi 1 tim khi đánh boss.', price: 53, rarity: 'common' },
};

export const COSMETICS = [
  { id: 'pet_owl', kind: 'pet', em: '🦉', name: 'Cú thông thái', price: 450, cur: 'gold' },
  { id: 'pet_fox', kind: 'pet', em: '🦊', name: 'Cáo lanh lợi', price: 675, cur: 'gold' },
  { id: 'pet_wolf', kind: 'pet', em: '🐺', name: 'Sói bạc', price: 9, cur: 'gems' },
  { id: 'pet_eagle', kind: 'pet', em: '🦅', name: 'Đại bàng', price: 15, cur: 'gems' },
  { id: 'pet_dragon', kind: 'pet', em: '🐉', name: 'Rồng xanh', price: 27, cur: 'gems' },
  { id: 't_hunter', kind: 'title', name: 'Thợ săn từ vựng', price: 375, cur: 'gold' },
  { id: 't_iron', kind: 'title', name: 'Ý chí thép', price: 900, cur: 'gold' },
  { id: 't_slayer', kind: 'title', name: 'Kẻ diệt boss', price: 12, cur: 'gems' },
  { id: 't_band7', kind: 'title', name: 'Chiến binh Band 7', price: 38, cur: 'gems' },
];

// Kỷ luật học tập: 3 chế độ (Nhẹ / Nghiêm vừa / Rất gắt)
export const DISCIPLINE_MODES = {
  nhe: {
    label: 'Nhẹ (giữ nhịp)',
    missSlotExp: 10, missSlotGold: 10,
    absentExp: 20, absentGold: 30,
    absentStat: [3, 5, 7],
    testFailExp: 25, testFailGold: 30, testFailStatPct: 0.10, testFailMin: 3,
  },
  vua: {
    label: 'Nghiêm vừa (mặc định)',
    missSlotExp: 15, missSlotGold: 20,
    absentExp: 30, absentGold: 60,
    absentStat: [5, 8, 10],
    testFailExp: 40, testFailGold: 50, testFailStatPct: 0.15, testFailMin: 5,
  },
  gat: {
    label: 'Rất gắt (Hardcore)',
    missSlotExp: 30, missSlotGold: 40,
    absentExp: 60, absentGold: 100,
    absentStat: [10, 14, 18],
    testFailExp: 70, testFailGold: 100, testFailStatPct: 0.30, testFailMin: 10,
  },
};

export const DISCIPLINE = {
  slots: [
    { id: 0, name: 'Sáng', em: '🌅', range: '00–12h', def: '08:00' },
    { id: 1, name: 'Chiều', em: '☀️', range: '12–18h', def: '13:00' },
    { id: 2, name: 'Tối', em: '🌙', range: '18–24h', def: '20:00' },
  ],
  demoteBase: 80,
  testPass: 0.7,
  testCount: 10,
  ...DISCIPLINE_MODES.vua,
};

export const discRule = (mode = 'vua') => ({ ...DISCIPLINE, ...(DISCIPLINE_MODES[mode] || DISCIPLINE_MODES.vua) });

// Ải Band & Kiểm tra
export const GATES = [
  { lv: 1, band: '4.0', d: 'de' },
  { lv: 2, band: '5.0', d: 'vua' },
  { lv: 3, band: '5.5', d: 'kho' },
  { lv: 4, band: '6.5', d: 'tt' },
  { lv: 5, band: '7.5', d: 'tt' },
];
export const SEC = { voc: 'Từ vựng', gra: 'Ngữ pháp', rea: 'Đọc', lis: 'Nghe', own: 'Từ của bạn', self: 'Tự đánh giá', wri: 'Viết' };
export const SELF = [
  { sk: 'spe', q: 'Bạn nói tiếng Anh được tới mức nào?', o: [['Chỉ chào hỏi, nói vài từ', 3.5], ['Nói câu đơn giản về bản thân, hay ngập ngừng', 4.5], ['Nói 1–2 phút về chủ đề quen thuộc, còn nhiều lỗi', 5.5], ['Thảo luận chủ đề trừu tượng khá trôi chảy', 6.5]] },
  { sk: 'wri', q: 'Bạn viết tiếng Anh được tới mức nào?', o: [['Chỉ viết được câu rất ngắn', 3.5], ['Viết đoạn ngắn về chủ đề quen thuộc, nhiều lỗi', 4.5], ['Viết bài 150–250 từ có bố cục, còn lỗi ngữ pháp', 5.5], ['Viết bài luận rõ lập luận, ít lỗi', 6.5]] },
  { sk: 'pro', q: 'Người nước ngoài hiểu bạn phát âm thế nào?', o: [['Thường không hiểu', 3.5], ['Hiểu nếu nói chậm và lặp lại', 4.5], ['Phần lớn hiểu, đôi chỗ sai âm', 5.5], ['Hiểu dễ dàng, có ngữ điệu', 6.5]] },
];
export const PHASES = [
  [0, 2, 'Nền tảng', 'Từ vựng chủ đề thường gặp, ngữ pháp cốt lõi, phát âm và IPA'],
  [2, 5, 'Làm quen dạng bài IELTS', 'Từng dạng câu hỏi Nghe, Đọc; Writing Task 1 và 2; Speaking Part 1–3'],
  [5, 9, 'Tăng tốc kỹ năng', 'Tập trung kỹ năng yếu, viết và nói mỗi tuần, ải Band 5.5 và 6.5'],
  [9, 12, 'Thi thử và về đích', 'Thi thử hằng tuần, sửa lỗi, giữ phong độ trước ngày thi'],
];

// Kho từ tự động theo bậc
export const VB_START = [['C2', 10], ['C1', 9], ['B2', 7], ['B1', 4], ['A2', 2], ['A1', 0]];
