// Build validated data/boost-cam12/{index,test1..4}.json from seed word lists + data/dict.json + original companion units.
// Run: node tools/boost/build-cam12.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import t1 from './units-t1.mjs';
import t2 from './units-t2.mjs';
import t3 from './units-t3.mjs';
import t4 from './units-t4.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'data/boost-cam12');
const SEED = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'cam12-seed.json'), 'utf8'));
const DICT = JSON.parse(readFileSync(join(ROOT, 'data/dict.json'), 'utf8'));
const UNITS = { ...t1, ...t2, ...t3, ...t4 };

const dictMap = new Map();
for (const [word, pos, ipa, meaning] of DICT.d) {
  const k = String(word).trim().toLowerCase();
  if (!dictMap.has(k)) dictMap.set(k, { pos: pos || '', ipa: ipa || '', vi: meaning || '' });
}

function lookupDict(w) {
  const k = String(w).trim().toLowerCase();
  const cands = [k, k.replace(/ies$/, 'y'), k.replace(/es$/, ''), k.replace(/s$/, ''), k.replace(/ed$/, ''), k.replace(/ed$/, 'e'), k.replace(/ing$/, ''), k.replace(/ing$/, 'e')];
  if (k === 'specialised') cands.push('specialized', 'specialize');
  if (k === 'synchronise') cands.push('synchronize');
  if (k === 'analyze') cands.push('analyse');
  if (k === 'fulfill') cands.push('fulfil');
  if (k === 'civilization') cands.push('civilisation');
  if (k === 'endeavor') cands.push('endeavour');
  if (k === 'criticize') cands.push('criticise');
  if (k === 'generalize') cands.push('generalise');
  for (const c of cands) if (dictMap.has(c)) return dictMap.get(c);
  return null;
}

// Curated Vietnamese meanings, IPA & POS for the 125 words missing from dict.json + polysemous context fixes.
const OVER = {
  activate: ['v', '/ˈæktɪveɪt/', 'kích hoạt'],
  adolescent: ['n', '/ˌædəˈlesnt/', 'thanh thiếu niên (12–18 tuổi)'],
  arousal: ['n', '/əˈraʊzl/', 'sự hưng phấn, kích thích cảm xúc'],
  arson: ['n', '/ˈɑːsn/', 'tội phóng hỏa'],
  ascent: ['n', '/əˈsent/', 'chặng leo lên, sự đi lên'],
  assemblage: ['n', '/əˈsemblɪdʒ/', 'tập hợp, nhóm (loài/vật) gom lại'],
  astronomical: ['adj', '/ˌæstrəˈnɒmɪkl/', 'thuộc thiên văn học; khổng lồ'],
  auditor: ['n', '/ˈɔːdɪtə(r)/', 'kiểm toán viên'],
  'be at the expense of': ['phr', '/æt ði ɪkˈspens əv/', 'đánh đổi bằng, làm tổn hại đến'],
  beverage: ['n', '/ˈbevərɪdʒ/', 'đồ uống'],
  bracket: ['n', '/ˈbrækɪt/', 'nhóm, mức (vd: thu nhập)'],
  'bring up': ['phr v', '/brɪŋ ʌp/', 'nuôi nấng; mang lên'],
  buoyant: ['adj', '/ˈbɔɪənt/', 'có sức nổi, nhẹ nổi trên nước'],
  cacti: ['n', '/ˈkæktaɪ/', 'cây xương rồng (số nhiều)'],
  canyon: ['n', '/ˈkænjən/', 'hẻm núi sâu'],
  cargo: ['n', '/ˈkɑːɡəʊ/', 'hàng hóa chuyên chở'],
  'carry out': ['phr v', '/ˈkæri aʊt/', 'tiến hành, thực hiện'],
  chord: ['n', '/kɔːd/', 'hợp âm'],
  chronicler: ['n', '/ˈkrɒnɪklə(r)/', 'người ghi chép lịch sử, biên niên'],
  codify: ['v', '/ˈkəʊdɪfaɪ/', 'hệ thống hóa thành luật/quy tắc'],
  combat: ['n', '/ˈkɒmbæt/', 'cuộc chiến, sự giao tranh'],
  'come across': ['phr v', '/kʌm əˈkrɒs/', 'tình cờ bắt gặp, tìm thấy'],
  compelling: ['adj', '/kəmˈpelɪŋ/', 'thuyết phục mạnh mẽ'],
  comprehend: ['v', '/ˌkɒmprɪˈhend/', 'hiểu thấu, lĩnh hội'],
  constructive: ['adj', '/kənˈstrʌktɪv/', 'mang tính xây dựng'],
  cosmetics: ['n', '/kɒzˈmetɪks/', 'mỹ phẩm'],
  counter: ['v', '/ˈkaʊntə(r)/', 'chống lại, khắc phục tác động xấu'],
  counterpart: ['n', '/ˈkaʊntəpɑːt/', 'đối tượng/người tương đương'],
  crate: ['n', '/kreɪt/', 'thùng gỗ/nhựa lớn để vận chuyển'],
  cue: ['n', '/kjuː/', 'tín hiệu, gợi ý'],
  degenerative: ['adj', '/dɪˈdʒenərətɪv/', 'thoái hóa dần theo thời gian'],
  desertification: ['n', '/dɪˌzɜːtɪfɪˈkeɪʃn/', 'sự sa mạc hóa'],
  devoid: ['adj', '/dɪˈvɔɪd/', 'hoàn toàn thiếu (devoid of)'],
  'devolve to': ['phr v', '/dɪˈvɒlv tuː/', 'chuyển giao quyền/việc cho'],
  dialogue: ['n', '/ˈdaɪəlɒɡ/', 'cuộc đối thoại, trao đổi'],
  dictate: ['v', '/dɪkˈteɪt/', 'áp đặt, chi phối'],
  dilate: ['v', '/daɪˈleɪt/', 'giãn nở, mở rộng (đồng tử)'],
  discrepancy: ['n', '/dɪˈskrepənsi/', 'sự chênh lệch, bất nhất'],
  diversify: ['v', '/daɪˈvɜːsɪfaɪ/', 'đa dạng hóa'],
  downright: ['adv', '/ˈdaʊnraɪt/', 'hoàn toàn, cực kỳ'],
  downturn: ['n', '/ˈdaʊntɜːn/', 'sự suy thoái, chững lại kinh tế'],
  encompass: ['v', '/ɪnˈkʌmpəs/', 'bao trùm, bao gồm'],
  encode: ['v', '/ɪnˈkəʊd/', 'mã hóa (thông tin trong não)'],
  enlarge: ['v', '/ɪnˈlɑːdʒ/', 'mở rộng, phóng to'],
  entrench: ['v', '/ɪnˈtrentʃ/', 'ăn sâu, bám rễ vững chắc'],
  eradicate: ['v', '/ɪˈrædɪkeɪt/', 'loại trừ hoàn toàn, xóa sổ'],
  excessively: ['adv', '/ɪkˈsesɪvli/', 'quá mức'],
  expertise: ['n', '/ˌekspɜːˈtiːz/', 'chuyên môn sâu'],
  exponentially: ['adv', '/ˌekspəˈnenʃəli/', 'theo cấp số nhân, tăng cực nhanh'],
  'fire-resistant': ['adj', '/ˈfaɪə rɪˌzɪstənt/', 'chịu lửa, chống cháy'],
  flirtation: ['n', '/flɜːˈteɪʃn/', 'sự tiếp cận thoáng qua, thử nghiệm'],
  foster: ['v', '/ˈfɒstə(r)/', 'thúc đẩy, tạo điều kiện cho'],
  fulfillment: ['n', '/fʊlˈfɪlmənt/', 'cảm giác thỏa mãn, trọn vẹn'],
  glaze: ['n', '/ɡleɪz/', 'lớp men bóng bảo vệ'],
  governance: ['n', '/ˈɡʌvənəns/', 'sự quản trị (doanh nghiệp/tổ chức)'],
  immobile: ['adj', '/ɪˈməʊbaɪl/', 'bất động, khó di chuyển'],
  impurity: ['n', '/ɪmˈpjʊərəti/', 'tạp chất'],
  inability: ['n', '/ˌɪnəˈbɪləti/', 'sự không có khả năng'],
  inferior: ['adj', '/ɪnˈfɪəriə(r)/', 'kém hơn, thấp hơn về chất lượng'],
  inhospitable: ['adj', '/ˌɪnhɒˈspɪtəbl/', 'khắc nghiệt, khó sinh sống'],
  insatiable: ['adj', '/ɪnˈseɪʃəbl/', 'không thể thỏa mãn, vô độ'],
  insistence: ['n', '/ɪnˈsɪstəns/', 'sự khăng khăng đòi hỏi'],
  insulate: ['v', '/ˈɪnsjuleɪt/', 'cách nhiệt, cách âm, cách điện'],
  interference: ['n', '/ˌɪntəˈfɪərəns/', 'sự nhiễu, sự can thiệp gây cản trở'],
  intervene: ['v', '/ˌɪntəˈviːn/', 'can thiệp, xen vào'],
  intervention: ['n', '/ˌɪntəˈvenʃn/', 'sự can thiệp (của nhà nước)'],
  intricate: ['adj', '/ˈɪntrɪkət/', 'phức tạp, tinh xảo'],
  invader: ['n', '/ɪnˈveɪdə(r)/', 'kẻ xâm lược'],
  irrelevant: ['adj', '/ɪˈreləvənt/', 'không liên quan'],
  juggle: ['v', '/ˈdʒʌɡl/', 'xoay xở cùng lúc nhiều việc'],
  landfill: ['n', '/ˈlændfɪl/', 'bãi chôn lấp rác'],
  'lead to': ['phr v', '/liːd tuː/', 'dẫn đến, gây ra'],
  levy: ['v', '/ˈlevi/', 'đánh thuế, thu phí bắt buộc'],
  livestock: ['n', '/ˈlaɪvstɒk/', 'gia súc, vật nuôi trang trại'],
  logistical: ['adj', '/ləˈdʒɪstɪkl/', 'thuộc hậu cần, vận chuyển'],
  lumber: ['v', '/ˈlʌmbə(r)/', 'di chuyển chậm chạp, nặng nề'],
  lunar: ['adj', '/ˈluːnə(r)/', 'thuộc mặt trăng'],
  magnitude: ['n', '/ˈmæɡnɪtjuːd/', 'quy mô, mức độ lớn'],
  meltdown: ['n', '/ˈmeltdaʊn/', 'sự sụp đổ tài chính/kinh tế'],
  mildly: ['adv', '/ˈmaɪldli/', 'nhẹ nhàng, một chút'],
  monolingual: ['adj', '/ˌmɒnəˈlɪŋɡwəl/', 'đơn ngữ (chỉ nói 1 thứ tiếng)'],
  monumental: ['adj', '/ˌmɒnjuˈmentl/', 'đồ sộ, mang tính lịch sử'],
  multilingual: ['adj', '/ˌmʌltiˈlɪŋɡwəl/', 'đa ngữ (nói nhiều thứ tiếng)'],
  'narrow down': ['phr v', '/ˈnærəʊ daʊn/', 'thu hẹp phạm vi lựa chọn'],
  neatly: ['adv', '/ˈniːtli/', 'gọn gàng, ngăn nắp'],
  neurological: ['adj', '/ˌnjʊərəˈlɒdʒɪkl/', 'thuộc thần kinh học'],
  'non-executive': ['adj', '/ˌnɒn ɪɡˈzekjətɪv/', 'không tham gia điều hành trực tiếp'],
  payload: ['n', '/ˈpeɪləʊd/', 'trọng tải tối đa mang theo'],
  perplex: ['v', '/pəˈpleks/', 'làm bối rối, khó hiểu'],
  'pick over': ['phr v', '/pɪk ˈəʊvə(r)/', 'soi xét kỹ từng chi tiết'],
  pitch: ['n', '/pɪtʃ/', 'cao độ (âm thanh, giọng nói)'],
  plateau: ['n', '/ˈplætəʊ/', 'cao nguyên, vùng đất cao bằng phẳng'],
  porcelain: ['n', '/ˈpɔːsəlɪn/', 'đồ sứ trắng mịn'],
  presume: ['v', '/prɪˈzjuːm/', 'cho là, suy đoán'],
  prevalent: ['adj', '/ˈprevələnt/', 'phổ biến, thịnh hành'],
  procurement: ['n', '/prəˈkjʊəmənt/', 'sự thu mua, mua sắm (công/tổ chức)'],
  'prone to': ['adj', '/prəʊn tuː/', 'dễ bị, dễ mắc phải'],
  prosecution: ['n', '/ˌprɒsɪˈkjuːʃn/', 'sự truy tố ra tòa'],
  're-emerge': ['v', '/ˌriː ɪˈmɜːdʒ/', 'tái xuất hiện'],
  reckless: ['adj', '/ˈrekləs/', 'liều lĩnh, bất cẩn'],
  recruitment: ['n', '/rɪˈkruːtmənt/', 'sự tuyển dụng'],
  remuneration: ['n', '/rɪˌmjuːnəˈreɪʃn/', 'thù lao, lương thưởng'],
  repatriation: ['n', '/ˌriːpætriˈeɪʃn/', 'sự đưa về nơi/quê hương gốc'],
  repeal: ['v', '/rɪˈpiːl/', 'bãi bỏ (đạo luật/thuế)'],
  'resistant to': ['adj', '/rɪˈzɪstənt tuː/', 'kháng lại, không bị ảnh hưởng bởi'],
  'result in': ['phr v', '/rɪˈzʌlt ɪn/', 'gây ra, dẫn tới kết quả'],
  seabed: ['n', '/ˈsiːbed/', 'đáy biển'],
  sensory: ['adj', '/ˈsensəri/', 'thuộc giác quan'],
  sequential: ['adj', '/sɪˈkwenʃl/', 'theo trình tự liên tiếp'],
  'set off': ['phr v', '/set ɒf/', 'khởi hành'],
  'sign up': ['phr v', '/saɪn ʌp/', 'đăng ký tham gia'],
  spear: ['n', '/spɪə(r)/', 'ngọn giáo, lao'],
  spiny: ['adj', '/ˈspaɪni/', 'có gai nhọn'],
  stimulus: ['n', '/ˈstɪmjələs/', 'tác nhân kích thích'],
  subscription: ['n', '/səbˈskrɪpʃn/', 'sự đăng ký mua/đóng phí định kỳ'],
  supremely: ['adv', '/suːˈpriːmli/', 'vô cùng, tột bậc'],
  suspenseful: ['adj', '/səˈspensfl/', 'hồi hộp, kịch tính'],
  sustainability: ['n', '/səˌsteɪnəˈbɪləti/', 'tính bền vững'],
  synchronise: ['v', '/ˈsɪŋkrənaɪz/', 'đồng bộ hóa'],
  'take up': ['phr v', '/teɪk ʌp/', 'bắt đầu (một thói quen/lĩnh vực)'],
  thermal: ['adj', '/ˈθɜːml/', 'thuộc nhiệt'],
  thrive: ['v', '/θraɪv/', 'phát triển mạnh, thịnh vượng'],
  tint: ['v', '/tɪnt/', 'nhuộm màu nhẹ'],
  triple: ['v', '/ˈtrɪpl/', 'tăng gấp ba'],
  underpin: ['v', '/ˌʌndəˈpɪn/', 'làm nền tảng, củng cố'],
  unfulfilled: ['adj', '/ˌʌnfʊlˈfɪld/', 'chưa được đáp ứng/thực hiện'],
  unsupportive: ['adj', '/ˌʌnsəˈpɔːtɪv/', 'không ủng hộ, thiếu hỗ trợ'],
  vaccination: ['n', '/ˌvæksɪˈneɪʃn/', 'sự tiêm chủng vắc-xin'],
  volatility: ['n', '/ˌvɒləˈtɪləti/', 'sự biến động khó lường'],
  warden: ['n', '/ˈwɔːdn/', 'người kiểm lâm, giám sát viên'],
  'well-being': ['n', '/ˌwel ˈbiːɪŋ/', 'sức khỏe thể chất và tinh thần'],
};

function enrichVocab(list) {
  return list.map((v) => {
    const k = v.word.trim().toLowerCase();
    const ov = OVER[k];
    const hit = lookupDict(v.word);
    const pos = ov ? ov[0] : (hit?.pos || '');
    const ipa = ov ? ov[1] : (hit?.ipa || '');
    const vi = ov ? ov[2] : (hit?.vi || '');
    if (!vi) throw new Error(`Missing Vietnamese meaning for: ${v.word}`);
    const synonyms = v.boost
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 42);
    return { word: v.word, pos, ipa, vi, boost: v.boost, synonyms };
  });
}

mkdirSync(OUT, { recursive: true });
const indexTests = [];
let totalWords = 0, totalPatterns = 0, totalQuestions = 0;

for (const t of SEED.tests) {
  const passages = t.passages.map((p) => {
    const body = UNITS[p.id];
    if (!body) throw new Error(`Missing unit content for ${p.id}`);
    const vocab = enrichVocab(p.vocab);
    totalWords += vocab.length;
    totalPatterns += body.patterns.length;
    totalQuestions += body.questions.length;
    return {
      id: p.id,
      test: p.test,
      num: p.num,
      title: p.title,
      subtitle: p.subtitle,
      level: p.level,
      sourceNote: 'Từ vựng tổng hợp từ sách Boost Your Vocabulary (Đinh Thắng – Dương Nguyễn · IELTS Family). Bài đọc đồng hành do IELTS Mỗi Ngày tự biên soạn mới 100%; có khung dán bài đọc cá nhân lưu cục bộ trên máy.',
      paragraphs: body.paragraphs,
      vocab,
      patterns: body.patterns,
      questions: body.questions,
    };
  });
  const file = `test${t.test}.json`;
  writeFileSync(join(OUT, file), JSON.stringify({ test: t.test, title: t.title, passages }, null, 2), 'utf8');
  indexTests.push({
    test: t.test,
    title: t.title,
    file: `./data/boost-cam12/${file}`,
    passages: passages.map((p) => ({
      id: p.id,
      num: p.num,
      title: p.title,
      subtitle: p.subtitle,
      level: p.level,
      vocabCount: p.vocab.length,
      patternCount: p.patterns.length,
      questionCount: p.questions.length,
    })),
  });
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify({ version: 1, book: SEED.book, tests: indexTests }, null, 2), 'utf8');
console.log(`Built Boost CAM 12: ${indexTests.length} tests, 12 units, ${totalWords} vocab, ${totalPatterns} patterns, ${totalQuestions} questions`);
