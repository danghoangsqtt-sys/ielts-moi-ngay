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
  if (k === 'analyse') cands.push('analyze');
  if (k === 'fulfill') cands.push('fulfil');
  if (k === 'fulfil') cands.push('fulfill');
  if (k === 'fulfilment') cands.push('fulfillment');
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
  arousal: ['n', '/əˈraʊzl/', 'trạng thái kích thích cảm xúc/sinh lý'],
  arson: ['n', '/ˈɑːsn/', 'tội phóng hỏa'],
  ascent: ['n', '/əˈsent/', 'chặng leo lên, sự đi lên'],
  assemblage: ['n', '/əˈsemblɪdʒ/', 'tập hợp, nhóm (loài/vật) gom lại'],
  astronomical: ['adj', '/ˌæstrəˈnɒmɪkl/', 'thuộc thiên văn học; khổng lồ'],
  auditor: ['n', '/ˈɔːdɪtə(r)/', 'kiểm toán viên'],
  'be at the expense of': ['phr', '/æt ði ɪkˈspens əv/', 'đánh đổi bằng, làm tổn hại đến'],
  beverage: ['n', '/ˈbevərɪdʒ/', 'đồ uống'],
  boil: ['v', '/bɔɪl/', 'đun sôi, luộc (để khử trùng/diệt côn trùng)'],
  bracket: ['n', '/ˈbrækɪt/', 'nhóm, phân khúc (vd: thu nhập)'],
  'brain stem': ['n', '/ˈbreɪn stem/', 'thân não (phần nối não với tủy sống)'],
  'bring up': ['phr v', '/brɪŋ ʌp/', 'vận chuyển lên cao (từ vùng thấp)'],
  buoyant: ['adj', '/ˈbɔɪənt/', 'có sức nổi, nhẹ nổi trên nước'],
  cacti: ['n', '/ˈkæktaɪ/', 'cây xương rồng (số nhiều)'],
  canyon: ['n', '/ˈkænjən/', 'hẻm núi sâu'],
  cargo: ['n', '/ˈkɑːɡəʊ/', 'hàng hóa chuyên chở'],
  'carry out': ['phr v', '/ˈkæri aʊt/', 'tiến hành, thực hiện'],
  chord: ['n', '/kɔːd/', 'hợp âm'],
  chronicler: ['n', '/ˈkrɒnɪklə(r)/', 'nhà biên niên sử, người ghi chép lịch sử'],
  codify: ['v', '/ˈkəʊdɪfaɪ/', 'hệ thống hóa thành luật/quy tắc'],
  combat: ['n', '/ˈkɒmbæt/', 'cuộc chiến, sự đối đầu gay gắt'],
  'come across': ['phr v', '/kʌm əˈkrɒs/', 'tình cờ bắt gặp, tìm thấy'],
  compelling: ['adj', '/kəmˈpelɪŋ/', 'thuyết phục mạnh mẽ'],
  compensate: ['v', '/ˈkɒmpenseɪt/', 'bù đắp, cân bằng lại tác động tiêu cực'],
  compensation: ['n', '/ˌkɒmpenˈseɪʃn/', 'chế độ đãi ngộ, lương thưởng (điều hành)'],
  comprehend: ['v', '/ˌkɒmprɪˈhend/', 'hiểu thấu, lĩnh hội'],
  constructive: ['adj', '/kənˈstrʌktɪv/', 'mang tính xây dựng'],
  convey: ['v', '/kənˈveɪ/', 'truyền tải, thể hiện (quan điểm/niềm tin)'],
  cosmetics: ['n', '/kɒzˈmetɪks/', 'mỹ phẩm'],
  counter: ['v', '/ˈkaʊntə(r)/', 'chống lại, khắc phục tác động xấu'],
  counterpart: ['n', '/ˈkaʊntəpɑːt/', 'đối tượng/người tương đương'],
  crate: ['n', '/kreɪt/', 'thùng gỗ/nhựa lớn để vận chuyển'],
  cue: ['n', '/kjuː/', 'tín hiệu, gợi ý định hướng'],
  cure: ['n', '/kjʊə(r)/', 'phương thuốc/cách chữa khỏi hoàn toàn'],
  degenerative: ['adj', '/dɪˈdʒenərətɪv/', 'thoái hóa dần theo thời gian'],
  desertification: ['n', '/dɪˌzɜːtɪfɪˈkeɪʃn/', 'sự sa mạc hóa'],
  devoid: ['adj', '/dɪˈvɔɪd/', 'hoàn toàn thiếu (devoid of)'],
  'devolve to': ['phr v', '/dɪˈvɒlv tuː/', 'chuyển giao quyền/việc cho'],
  dialogue: ['n', '/ˈdaɪəlɒɡ/', 'cuộc đối thoại, trao đổi'],
  dictate: ['v', '/dɪkˈteɪt/', 'áp đặt, chi phối'],
  dignify: ['v', '/ˈdɪɡnɪfaɪ/', 'làm cho có vẻ trang trọng, tôn vinh'],
  dilate: ['v', '/daɪˈleɪt/', 'giãn nở, mở rộng (đồng tử)'],
  dimension: ['n', '/daɪˈmenʃn/', 'kích thước đo đạc (dài, rộng, cao)'],
  discrepancy: ['n', '/dɪˈskrepənsi/', 'sự chênh lệch, bất bình đẳng'],
  diversify: ['v', '/daɪˈvɜːsɪfaɪ/', 'đa dạng hóa'],
  downright: ['adv', '/ˈdaʊnraɪt/', 'hoàn toàn, cực kỳ'],
  downturn: ['n', '/ˈdaʊntɜːn/', 'sự suy thoái, đà suy giảm kinh tế'],
  dull: ['adj', '/dʌl/', 'âm u, u ám (thời tiết)'],
  encompass: ['v', '/ɪnˈkʌmpəs/', 'bao trùm, bao hàm'],
  encode: ['v', '/ɪnˈkəʊd/', 'mã hóa (tín hiệu thông tin trong não)'],
  enlarge: ['v', '/ɪnˈlɑːdʒ/', 'mở rộng, làm lớn thêm'],
  entrench: ['v', '/ɪnˈtrentʃ/', 'ăn sâu, bám rễ vững chắc'],
  eradicate: ['v', '/ɪˈrædɪkeɪt/', 'loại trừ hoàn toàn, xóa sổ'],
  excessively: ['adv', '/ɪkˈsesɪvli/', 'quá mức'],
  exotic: ['adj', '/ɪɡˈzɒtɪk/', 'ngoại lai (loài sinh vật du nhập từ nơi khác)'],
  expertise: ['n', '/ˌekspɜːˈtiːz/', 'chuyên môn sâu'],
  exponentially: ['adv', '/ˌekspəˈnenʃəli/', 'theo cấp số nhân, tăng cực nhanh'],
  'fire-resistant': ['adj', '/ˈfaɪə rɪˌzɪstənt/', 'chịu lửa, chống cháy'],
  flirtation: ['n', '/flɜːˈteɪʃn/', 'sự đùa giỡn, vờn đuổi thoáng qua (với kỳ vọng)'],
  foster: ['v', '/ˈfɒstə(r)/', 'tạo điều kiện thuận lợi, nuôi dưỡng'],
  fulfilment: ['n', '/fʊlˈfɪlmənt/', 'cảm giác thỏa mãn, viên mãn'],
  fulfillment: ['n', '/fʊlˈfɪlmənt/', 'cảm giác thỏa mãn, viên mãn'],
  fund: ['n', '/fʌnd/', 'quỹ (tài chính/tổ chức phát triển)'],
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
  intervene: ['v', '/ˌɪntəˈviːn/', 'xen vào, gây nhiễu (tín hiệu/tiếng ồn)'],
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
  magnitude: ['n', '/ˈmæɡnɪtjuːd/', 'quy mô, cường độ lớn'],
  manufacture: ['n', '/ˌmænjuˈfæktʃə(r)/', 'sự sản xuất, chế tạo'],
  meltdown: ['n', '/ˈmeltdaʊn/', 'sự sụp đổ tài chính/kinh tế'],
  mildly: ['adv', '/ˈmaɪldli/', 'nhẹ nhàng, một chút'],
  monolingual: ['adj', '/ˌmɒnəˈlɪŋɡwəl/', 'đơn ngữ (chỉ nói 1 thứ tiếng)'],
  monumental: ['adj', '/ˌmɒnjuˈmentl/', 'đồ sộ, hùng vĩ, hoành tráng'],
  multilingual: ['adj', '/ˌmʌltiˈlɪŋɡwəl/', 'đa ngữ (nói nhiều thứ tiếng)'],
  'narrow down': ['phr v', '/ˈnærəʊ daʊn/', 'thu hẹp phạm vi lựa chọn'],
  neatly: ['adv', '/ˈniːtli/', 'gọn gàng, ngăn nắp'],
  neurological: ['adj', '/ˌnjʊərəˈlɒdʒɪkl/', 'thuộc thần kinh học'],
  'non-executive': ['adj', '/ˌnɒn ɪɡˈzekjətɪv/', 'không tham gia điều hành trực tiếp'],
  overlay: ['v', '/ˌəʊvəˈleɪ/', 'chồng lớp (dữ liệu lên bản đồ)'],
  payload: ['n', '/ˈpeɪləʊd/', 'trọng tải tối đa mang theo'],
  perplex: ['v', '/pəˈpleks/', 'làm bối rối, khó hiểu'],
  'pick over': ['phr v', '/pɪk ˈəʊvə(r)/', 'mổ xẻ, soi xét phê phán kỹ lưỡng'],
  pitch: ['n', '/pɪtʃ/', 'cao độ (âm thanh, giọng nói)'],
  plateau: ['n', '/ˈplætəʊ/', 'cao nguyên, vùng đất cao bằng phẳng'],
  porcelain: ['n', '/ˈpɔːsəlɪn/', 'đồ sứ trắng mịn'],
  pressure: ['n', '/ˈpreʃə(r)/', 'áp lực vật lý, lực nén'],
  presume: ['v', '/prɪˈzjuːm/', 'cho là, suy đoán'],
  prevalent: ['adj', '/ˈprevələnt/', 'phổ biến, thịnh hành'],
  procurement: ['n', '/prəˈkjʊəmənt/', 'sự thu mua, mua sắm (công/tổ chức)'],
  profit: ['n', '/ˈprɒfɪt/', 'lợi nhuận (sau chi phí)'],
  'prone to': ['adj', '/prəʊn tuː/', 'dễ bị, dễ mắc phải'],
  prosecution: ['n', '/ˌprɒsɪˈkjuːʃn/', 'sự truy tố ra tòa'],
  're-emerge': ['v', '/ˌriː ɪˈmɜːdʒ/', 'tái xuất hiện'],
  reckless: ['adj', '/ˈrekləs/', 'liều lĩnh, bất cẩn'],
  recruitment: ['n', '/rɪˈkruːtmənt/', 'sự tuyển dụng'],
  remuneration: ['n', '/rɪˌmjuːnəˈreɪʃn/', 'thù lao, lương thưởng'],
  repatriation: ['n', '/ˌriːpætriˈeɪʃn/', 'sự đưa về môi trường bản địa/quê hương gốc'],
  repeal: ['n', '/rɪˈpiːl/', 'sự bãi bỏ (đạo luật/thuế)'],
  'resistant to': ['adj', '/rɪˈzɪstənt tuː/', 'kháng lại, không bị ảnh hưởng bởi'],
  resonate: ['v', '/ˈrezəneɪt/', 'lan tỏa, cộng hưởng tác động khắp hệ thống'],
  'result in': ['phr v', '/rɪˈzʌlt ɪn/', 'gây ra, dẫn tới kết quả'],
  seabed: ['n', '/ˈsiːbed/', 'đáy biển'],
  sensory: ['adj', '/ˈsensəri/', 'thuộc giác quan'],
  sequential: ['adj', '/sɪˈkwenʃl/', 'theo trình tự liên tiếp'],
  'set off': ['phr v', '/set ɒf/', 'khởi hành'],
  'sign up': ['phr v', '/saɪn ʌp/', 'đăng ký tham gia'],
  spear: ['n', '/spɪə(r)/', 'ngọn giáo, lao'],
  spiny: ['adj', '/ˈspaɪni/', 'có gai nhọn'],
  spread: ['n', '/spred/', 'sự lây lan (dịch bệnh)'],
  standard: ['adj', '/ˈstændəd/', 'phổ biến, thông thường, tiêu chuẩn'],
  stimulus: ['n', '/ˈstɪmjələs/', 'tác nhân kích thích'],
  subscription: ['n', '/səbˈskrɪpʃn/', 'sự đăng ký mua/đóng phí định kỳ'],
  supply: ['n', '/səˈplaɪ/', 'nguồn dự trữ (lương thực/vật tư)'],
  supremely: ['adv', '/suːˈpriːmli/', 'vô cùng, tột bậc'],
  suspenseful: ['adj', '/səˈspensfl/', 'hồi hộp, kịch tính'],
  sustainability: ['n', '/səˌsteɪnəˈbɪləti/', 'tính bền vững'],
  synchronise: ['v', '/ˈsɪŋkrənaɪz/', 'đồng bộ hóa'],
  synthesis: ['n', '/ˈsɪnθəsɪs/', 'bản tổng hợp (các ý kiến/dữ liệu)'],
  'take up': ['phr v', '/teɪk ʌp/', 'bắt đầu (một thói quen/lĩnh vực)'],
  thermal: ['adj', '/ˈθɜːml/', 'thuộc nhiệt'],
  thrive: ['v', '/θraɪv/', 'phát triển mạnh, sinh trưởng tốt'],
  tint: ['v', '/tɪnt/', 'tạo màu nhạt, pha màu (thủy tinh)'],
  transparency: ['n', '/trænsˈpærənsi/', 'tính minh bạch, công khai'],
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

// Academic Word List (570 AWL) highlights mapped per passage from Boost Your Vocabulary CAM 12.
const AWL = {
  t1p1: ['range', 'constant', 'structure', 'technology', 'release', 'minimum', 'region', 'requirements', 'decade', 'individual', 'job', 'teams', 'virtual', 'chemical', 'compound', 'classic', 'image', 'resource', 'issues'],
  t1p2: ['psychologists', 'technical', 'energy', 'similarly', 'contact', 'motive', 'individual', 'goal', 'potential', 'involve', 'data', 'practitioners', 'notions', 'factor'],
  t1p3: ['found', 'enforcement', 'institutions', 'aspect', 'colleague', 'assignment', 'obviously', 'evidence', 'attitudes', 'professional', 'achieve', 'detect', 'eventually', 'welfare', 'via', 'unprincipled', 'identical'],
  t2p1: ['debate', 'major', 'input', 'challenge', 'underlying', 'ensure', 'sufficient', 'fossil', 'welfare', 'transfers', 'percent', 'finance', 'medium', 'contribute', 'impact', 'evident', 'trends', 'survive', 'policies', 'commentator', 'civil', 'minimise', 'invest', 'guarantee'],
  t2p2: ['encounter', 'goal', 'locate', 'route', 'area', 'team', 'enable', 'previous', 'thereby', 'sufficient', 'prospect', 'approach', 'considerable', 'finally', 'journal', 'reveal', 'vision', 'site', 'estate', 'similar'],
  t2p3: ['majority', 'interacts', 'thereby', 'benefits', 'input', 'constant', 'tasks', 'require', 'classic', 'focus', 'relevant', 'aspects', 'categorizing', 'areas', 'similar', 'considerably', 'fundamental', 'feature', 'processing', 'adults', 'acquire', 'mechanisms', 'networks', 'compensate', 'initial', 'physical', 'adjust', 'environment', 'transfer'],
  t3p1: ['significant', 'distinct', 'environment', 'individual', 'unique', 'capable', 'grade', 'ranging', 'survive', 'eventually', 'sufficient', 'ambitious', 'internal', 'period', 'volunteers', 'locations', 'sites', 'symbol'],
  t3p2: ['affect', 'areas', 'contact', 'role', 'obvious', 'regions', 'environment', 'factors', 'area', 'methods', 'analyse', 'interpret', 'create', 'specific', 'data', 'individuals', 'identify', 'options', 'available', 'income', 'assess', 'medical', 'policy', 'located'],
  t3p3: ['abstract', 'explicit', 'region', 'research', 'team', 'emission', 'individuals', 'virtually', 'obtain', 'chemical', 'role', 'significant', 'predict', 'period', 'processing', 'adapt', 'release', 'classic', 'ingenious', 'element', 'source', 'images'],
  t4p1: ['intense', 'found', 'hollow', 'core', 'layer', 'methods', 'technology', 'widespread', 'technical', 'major', 'revolutionary', 'domestic', 'techniques', 'capable', 'previous', 'precise', 'design', 'aspect', 'issues', 'energy'],
  t4p2: ['found', 'restoration', 'recover', 'retain', 'dynamic', 'challenge', 'arbitrary', 'potential', 'areas', 'policy', 'create', 'vision', 'instance', 'intensive', 'subsidies', 'perspective', 'attitudes', 'projects', 'seek'],
  t4p3: ['radical', 'role', 'period', 'regulators', 'issue', 'intense', 'debate', 'significantly', 'classic', 'corporate', 'schedule', 'requiring', 'input', 'professional', 'obvious', 'establish', 'guidelines', 'ensure', 'structure', 'appropriate', 'access', 'anticipate', 'focus', 'sufficiently', 'concentrate', 'distort', 'culture', 'adapts', 'teams', 'investors', 'area', 'remove', 'policies', 'found', 'enormous', 'sectors', 'perspective', 'involve', 'challenging'],
};

mkdirSync(OUT, { recursive: true });
const indexTests = [];
let totalWords = 0, totalPatterns = 0, totalQuestions = 0;

const countWords = (paras) => paras
  .map((s) => String(s).replace(/^\[[A-I]\]\s+/, ''))
  .join(' ')
  .trim()
  .split(/\s+/)
  .filter(Boolean).length;

for (const t of SEED.tests) {
  const passages = t.passages.map((p) => {
    const body = UNITS[p.id];
    if (!body) throw new Error(`Missing unit content for ${p.id}`);
    const vocab = enrichVocab(p.vocab);
    const awl = AWL[p.id] || [];
    const plainJoined = [p.subtitle || '', ...body.paragraphs.map((s) => s.replace(/^\[[A-I]\]\s+/, ''))].join(' ');
    const missingAwl = awl.filter((w) => !new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(plainJoined));
    if (missingAwl.length) throw new Error(`AWL words not found in ${p.id}: ${missingAwl.join(', ')}`);
    const wordCount = countWords(body.paragraphs);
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
      wordCount,
      sourceNote: 'Bản điện tử đầy đủ 12 bài đọc từ sách Boost Your Vocabulary · Cambridge IELTS 12 (Đinh Thắng – Dương Nguyễn · IELTS Family), đã hiệu đính chính tả/OCR, ngữ cảnh từ vựng Anh–Việt và tích hợp 120 câu luyện đọc chuẩn IELTS.',
      paragraphs: body.paragraphs,
      vocab,
      awl,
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
      wordCount: p.wordCount,
      vocabCount: p.vocab.length,
      patternCount: p.patterns.length,
      questionCount: p.questions.length,
    })),
  });
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify({ version: 2, book: SEED.book, tests: indexTests }, null, 2), 'utf8');
console.log(`Built Boost CAM 12: ${indexTests.length} tests, 12 units, ${totalWords} vocab, ${totalPatterns} patterns, ${totalQuestions} questions`);
