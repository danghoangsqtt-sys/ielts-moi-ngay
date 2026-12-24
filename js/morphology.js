// Phân tích cấu tạo từ tiếng Anh (Tiền tố · Gốc từ · Hậu tố) & hướng dẫn xác định Từ loại (v3.27.0).
// Hàm thuần 100%, không phụ thuộc DOM hay mạng, dùng chung cho Thẻ từ vựng 4 tầng (Ôn tập · Kho bài · Band 4–5),
// Xưởng Tiền tố/Hậu tố và Nhiệm vụ Ngữ pháp hằng ngày.
import { POS_VI } from './balance.js';
import { esc } from './utils.js';

export const POS_GUIDE = {
  n: {
    key: 'n', abbr: 'N', vi: 'Danh từ', color: 'blue',
    slot: 'Làm Chủ ngữ (S), Tân ngữ (O), đứng sau mạo từ (a/an/the), tính từ, sở hữu hoặc giới từ.',
    signals: ['-tion/-sion', '-ment', '-ness', '-ity/-ty', '-ance/-ence', '-er/-or/-ist'],
  },
  v: {
    key: 'v', abbr: 'V', vi: 'Động từ', color: 'red',
    slot: 'Đứng sau Chủ ngữ (S), trợ động từ (do/will/can/should), trạng từ tần suất hoặc "to".',
    signals: ['-ize/-ise', '-ify', '-ate', '-en'],
  },
  adj: {
    key: 'adj', abbr: 'Adj', vi: 'Tính từ', color: 'green',
    slot: 'Đứng TRƯỚC Danh từ (a [Adj] city) hoặc SAU động từ nối (be, seem, become, feel, look).',
    signals: ['-al', '-ive', '-ous', '-ful', '-less', '-able/-ible', '-ic', '-ent/-ant'],
  },
  adv: {
    key: 'adv', abbr: 'Adv', vi: 'Trạng từ', color: 'purple',
    slot: 'Bổ nghĩa Động từ (rise sharply), Tính từ (extremely useful), Trạng từ khác hoặc cả câu.',
    signals: ['-ly', '-ward(s)', '-wise'],
  },
  prep: {
    key: 'prep', abbr: 'Prep', vi: 'Giới từ', color: 'amber',
    slot: 'Đứng trước Danh từ / Cụm danh từ / V-ing để chỉ nơi chốn, thời gian, nguyên nhân (in, on, by, despite…).',
    signals: ['in/on/at/by/for/with', 'despite/during/through'],
  },
  conj: {
    key: 'conj', abbr: 'Conj', vi: 'Liên từ', color: 'amber',
    slot: 'Nối 2 mệnh đề hoặc 2 cụm từ cùng chức năng (and, but, because, although, whereas, while…).',
    signals: ['although/whereas/while', 'because/unless/since'],
  },
  pron: {
    key: 'pron', abbr: 'Pron', vi: 'Đại từ', color: 'blue',
    slot: 'Thay thế Danh từ đã nhắc trước đó để tránh lặp (they, it, which, whose, themselves…).',
    signals: ['he/she/they/it', 'who/which/that/those'],
  },
  det: {
    key: 'det', abbr: 'Det', vi: 'Hạn định từ', color: 'gray',
    slot: 'Đứng đầu cụm danh từ để xác định phạm vi hoặc số lượng (a/an/the, this, every, many, several…).',
    signals: ['a/an/the', 'some/many/each/every'],
  },
  'phr v': {
    key: 'phr v', abbr: 'Phr V', vi: 'Cụm động từ', color: 'red',
    slot: 'Động từ + tiểu từ (up/out/off/down…) mang nghĩa mới; chia thì ở động từ chính.',
    signals: ['carry out', 'cut down on', 'bring about'],
  },
  colloc: {
    key: 'colloc', abbr: 'Colloc', vi: 'Cụm từ cố định', color: 'purple',
    slot: 'Tổ hợp từ bản xứ đi liền nhau tự nhiên (make progress, tackle congestion, play a vital role).',
    signals: ['V + N', 'Adj + N', 'Adv + Adj'],
  },
  idiom: {
    key: 'idiom', abbr: 'Idiom', vi: 'Thành ngữ', color: 'purple',
    slot: 'Cụm cố định mang nghĩa bóng; dùng hợp ngữ cảnh Speaking để tăng độ tự nhiên.',
    signals: ['nghĩa bóng cố định'],
  },
};

// Danh sách tiền tố ưu tiên dài → ngắn để không cắt nhầm
export const PREFIX_RULES = [
  { p: 'counter', meaning: 'chống lại / ngược lại', minRoot: 4 },
  { p: 'under', meaning: 'dưới mức / chưa đủ', minRoot: 4 },
  { p: 'inter', meaning: 'giữa / lẫn nhau', minRoot: 4 },
  { p: 'trans', meaning: 'xuyên qua / chuyển đổi', minRoot: 4 },
  { p: 'super', meaning: 'siêu / vượt trội', minRoot: 4 },
  { p: 'multi', meaning: 'đa / nhiều', minRoot: 4 },
  { p: 'micro', meaning: 'vi mô / cực nhỏ', minRoot: 4 },
  { p: 'over', meaning: 'quá mức / vượt quá', minRoot: 4 },
  { p: 'anti', meaning: 'chống lại', minRoot: 4 },
  { p: 'auto', meaning: 'tự động / bản thân', minRoot: 4 },
  { p: 'semi', meaning: 'bán / một nửa', minRoot: 4 },
  { p: 'post', meaning: 'sau (thời gian/giai đoạn)', minRoot: 4 },
  { p: 'fore', meaning: 'trước / dự báo', minRoot: 4 },
  { p: 'sub', meaning: 'dưới / phụ / ngoại ô', minRoot: 4 },
  { p: 'non', meaning: 'phi / không thuộc', minRoot: 4 },
  { p: 'mis', meaning: 'sai / nhầm lẫn', minRoot: 4 },
  { p: 'dis', meaning: 'phủ định / ngược lại', minRoot: 4 },
  { p: 'pre', meaning: 'trước / tiền', minRoot: 4 },
  { p: 'out', meaning: 'vượt trội / bên ngoài', minRoot: 4 },
  { p: 'un', meaning: 'phủ định / không', minRoot: 4 },
  { p: 'im', meaning: 'phủ định (trước p/b/m)', minRoot: 4, nextRe: /^[pbm]/ },
  { p: 'il', meaning: 'phủ định (trước l)', minRoot: 4, nextRe: /^l/ },
  { p: 'ir', meaning: 'phủ định (trước r)', minRoot: 4, nextRe: /^r/ },
  { p: 'in', meaning: 'phủ định / bên trong', minRoot: 5 },
  { p: 're', meaning: 'lại / tái', minRoot: 4 },
  { p: 'co', meaning: 'cùng / hợp tác', minRoot: 4, nextRe: /^(?:op|exist|work|author|found|educat|ordinat|operat)/ },
];

// Danh sách hậu tố ưu tiên dài → ngắn kèm từ loại đích
export const SUFFIX_RULES = [
  { s: 'isation', pos: 'n', meaning: 'quá trình hoá (Anh–Anh)', minRoot: 3 },
  { s: 'ization', pos: 'n', meaning: 'quá trình hoá (Anh–Mỹ)', minRoot: 3 },
  { s: 'ability', pos: 'n', meaning: 'khả năng có thể', minRoot: 3 },
  { s: 'ibility', pos: 'n', meaning: 'khả năng có thể', minRoot: 3 },
  { s: 'ational', pos: 'adj', meaning: 'thuộc về quá trình', minRoot: 3 },
  { s: 'itively', pos: 'adv', meaning: 'một cách (từ tính từ -itive)', minRoot: 3 },
  { s: 'atively', pos: 'adv', meaning: 'một cách (từ tính từ -ative)', minRoot: 3 },
  { s: 'ically', pos: 'adv', meaning: 'về mặt / một cách', minRoot: 3 },
  { s: 'ation', pos: 'n', meaning: 'quá trình / hành động', minRoot: 3 },
  { s: 'ition', pos: 'n', meaning: 'trạng thái / hành động', minRoot: 3 },
  { s: 'ution', pos: 'n', meaning: 'kết quả / hành động', minRoot: 3 },
  { s: 'sion', pos: 'n', meaning: 'hành động / trạng thái', minRoot: 3 },
  { s: 'tion', pos: 'n', meaning: 'hành động / trạng thái', minRoot: 3 },
  { s: 'ment', pos: 'n', meaning: 'kết quả / quá trình', minRoot: 4 },
  { s: 'ness', pos: 'n', meaning: 'tính chất / trạng thái', minRoot: 3 },
  { s: 'ship', pos: 'n', meaning: 'mối quan hệ / vị thế', minRoot: 4 },
  { s: 'hood', pos: 'n', meaning: 'giai đoạn / cộng đồng', minRoot: 4 },
  { s: 'ance', pos: 'n', meaning: 'trạng thái / phẩm chất', minRoot: 4 },
  { s: 'ence', pos: 'n', meaning: 'trạng thái / phẩm chất', minRoot: 4 },
  { s: 'ity', pos: 'n', meaning: 'đặc tính / trạng thái', minRoot: 4 },
  { s: 'ism', pos: 'n', meaning: 'chủ nghĩa / xu hướng', minRoot: 4 },
  { s: 'ist', pos: 'n', meaning: 'người theo / chuyên gia', minRoot: 4 },
  { s: 'ian', pos: 'n', meaning: 'người làm nghề / quốc tịch', minRoot: 4 },
  { s: 'able', pos: 'adj', meaning: 'có thể / đáng được', minRoot: 4 },
  { s: 'ible', pos: 'adj', meaning: 'có thể / đáng được', minRoot: 4 },
  { s: 'ical', pos: 'adj', meaning: 'thuộc về / mang tính', minRoot: 3 },
  { s: 'less', pos: 'adj', meaning: 'không có / thiếu', minRoot: 3 },
  { s: 'ful', pos: 'adj', meaning: 'đầy / giàu tính chất', minRoot: 3 },
  { s: 'ous', pos: 'adj', meaning: 'đầy / mang đặc tính', minRoot: 4 },
  { s: 'ive', pos: 'adj', meaning: 'có xu hướng / tính chất', minRoot: 4 },
  { s: 'ent', pos: 'adj', meaning: 'có tính chất / đang', minRoot: 4 },
  { s: 'ant', pos: 'adj', meaning: 'có tính chất / người làm', minRoot: 4 },
  { s: 'al', pos: 'adj', meaning: 'thuộc về / liên quan đến', minRoot: 4 },
  { s: 'ic', pos: 'adj', meaning: 'thuộc về / mang tính', minRoot: 4 },
  { s: 'ize', pos: 'v', meaning: 'làm cho / hoá thành', minRoot: 4 },
  { s: 'ise', pos: 'v', meaning: 'làm cho / hoá thành', minRoot: 4 },
  { s: 'ify', pos: 'v', meaning: 'làm cho trở nên', minRoot: 3 },
  { s: 'ate', pos: 'v', meaning: 'tạo ra / thực hiện', minRoot: 4 },
  { s: 'ly', pos: 'adv', meaning: 'một cách / mức độ', minRoot: 4 },
  { s: 'er', pos: 'n', meaning: 'người / vật thực hiện', minRoot: 4 },
  { s: 'or', pos: 'n', meaning: 'người / vật thực hiện', minRoot: 4 },
];

// Ngoại lệ không tách để tránh cắt sai từ gốc ngắn hoặc bẫy -ly là tính từ
const NO_PREFIX_WORDS = new Set([
  'under', 'understand', 'unit', 'union', 'unique', 'unite', 'university', 'universe', 'until', 'uncle',
  'industry', 'industrial', 'income', 'increase', 'include', 'indicate', 'individual', 'influence', 'inform',
  'information', 'initial', 'innovate', 'innovation', 'input', 'inside', 'insist', 'inspect', 'inspire',
  'install', 'instance', 'instant', 'instead', 'institute', 'institution', 'instruct', 'instrument', 'insure',
  'integrate', 'intelligence', 'intend', 'intense', 'interest', 'internal', 'internet', 'interpret', 'interview',
  'introduce', 'invent', 'invest', 'investigate', 'invite', 'involve', 'impact', 'implement', 'imply', 'import',
  'important', 'impose', 'impress', 'improve', 'image', 'imagine', 'immediate', 'immigrate', 'immune',
  'real', 'really', 'reason', 'receive', 'recent', 'record', 'reduce', 'refer', 'reflect', 'region', 'register',
  'regular', 'relate', 'relax', 'release', 'relevant', 'rely', 'remain', 'remember', 'remind', 'remote', 'remove',
  'rent', 'repair', 'repeat', 'replace', 'reply', 'report', 'represent', 'require', 'research', 'reserve',
  'resident', 'resist', 'resolve', 'resource', 'respect', 'respond', 'response', 'responsible', 'rest', 'result',
  'retail', 'retain', 'retire', 'return', 'reveal', 'revenue', 'reverse', 'review', 'revise', 'reward',
  'present', 'preserve', 'president', 'press', 'pressure', 'pretty', 'prevent', 'previous', 'prefer', 'prepare',
  'discuss', 'disease', 'display', 'distance', 'distinct', 'distribute', 'district', 'discover', 'disaster',
  'mission', 'mistake', 'subject', 'submit', 'substance', 'substantial', 'substitute', 'suburb', 'suburban',
  'planet', 'public', 'outcome', 'outdoor', 'outline', 'output', 'outside', 'overall', 'overseas', 'island',
  'illness', 'illustrate', 'irrigate', 'irrigation',
]);

const NO_SUFFIX_WORDS = new Set([
  'nation', 'station', 'question', 'mention', 'section', 'option', 'portion', 'version', 'vision', 'mission',
  'session', 'passion', 'lesson', 'person', 'season', 'reason', 'prison', 'poison', 'moment', 'comment', 'element',
  'document', 'segment', 'fragment', 'garment', 'cement', 'city', 'pity', 'duty', 'beauty', 'party', 'empty',
  'water', 'paper', 'winter', 'summer', 'letter', 'matter', 'better', 'butter', 'center', 'centre', 'chapter',
  'character', 'computer', 'daughter', 'dinner', 'doctor', 'dollar', 'driver', 'energy', 'factor', 'father',
  'finger', 'flower', 'former', 'garden', 'gather', 'gender', 'harbor', 'master', 'member', 'meter', 'mirror',
  'modern', 'mother', 'murder', 'number', 'object', 'office', 'order', 'other', 'owner', 'partner', 'pattern',
  'pepper', 'period', 'player', 'plenty', 'pocket', 'police', 'policy', 'poster', 'powder', 'power', 'proper',
  'quarter', 'rather', 'river', 'sector', 'senior', 'server', 'shower', 'silver', 'similar', 'simple', 'sister',
  'soccer', 'solar', 'soldier', 'speaker', 'spider', 'sponsor', 'summer', 'super', 'supply', 'tailor', 'temper',
  'timber', 'together', 'tower', 'traffic', 'transfer', 'trigger', 'under', 'upper', 'vector', 'vendor', 'weather',
  'whether', 'whisper', 'wonder', 'animal', 'annual', 'appeal', 'arrival', 'capital', 'casual', 'central',
  'channel', 'crystal', 'digital', 'eternal', 'federal', 'festival', 'final', 'formal', 'funeral', 'general',
  'hospital', 'initial', 'internal', 'journal', 'liberal', 'literal', 'local', 'loyal', 'manual', 'material',
  'medical', 'mental', 'metal', 'mineral', 'minimal', 'moral', 'mutual', 'natural', 'neutral', 'normal', 'optimal',
  'oral', 'oval', 'parallel', 'partial', 'pedal', 'portal', 'radical', 'rival', 'royal', 'rural', 'sandal',
  'scandal', 'several', 'signal', 'social', 'spatial', 'special', 'spiral', 'total', 'trial', 'tribal', 'trivial',
  'typical', 'usual', 'verbal', 'vertical', 'virtual', 'visual', 'vital', 'vocal', 'family', 'only', 'early',
  'daily', 'reply', 'apply', 'supply', 'rely', 'july', 'ally', 'belly', 'bully', 'chilly', 'jelly', 'jolly',
  'silly', 'ugly', 'holy', 'lively', 'lonely', 'lovely', 'friendly', 'costly', 'likely', 'unlikely', 'elderly',
  'timely', 'deadly', 'weekly', 'monthly', 'yearly', 'hourly', 'active', 'native', 'olive', 'arrive', 'alive',
  'drive', 'five', 'give', 'live', 'archive', 'behave', 'brave', 'cave', 'grave', 'have', 'leave', 'move',
  'prove', 'save', 'serve', 'solve', 'starve', 'wave', 'weave', 'create', 'climate', 'debate', 'estate', 'locate',
  'plate', 'private', 'rate', 'relate', 'rotate', 'state', 'update', 'ancient', 'client', 'current', 'event',
  'parent', 'patient', 'percent', 'present', 'recent', 'student', 'talent', 'urgent', 'violent', 'accent',
  'agent', 'content', 'decent', 'fluent', 'frequent', 'moment', 'patent', 'silent', 'giant', 'grant', 'infant',
  'instant', 'merchant', 'peasant', 'plant', 'pleasant', 'relevant', 'servant', 'tenant', 'vacant', 'music',
  'public', 'topic', 'traffic', 'clinic', 'comic', 'critic', 'ethnic', 'fabric', 'logic', 'magic', 'metric',
  'panic', 'picnic', 'plastic', 'static', 'tactic', 'toxic', 'tropic', 'basic', 'classic', 'civic', 'epic',
  'famous', 'focus', 'bonus', 'campus', 'census', 'chorus', 'circus', 'citrus', 'genius', 'minus', 'plus',
  'radius', 'status', 'virus', 'precious', 'previous', 'serious', 'various', 'obvious', 'curious', 'anxious',
  'conscious', 'nervous', 'jealous', 'zealous',
]);

export const LY_ADJ_TRAPS = new Set([
  'friendly', 'costly', 'likely', 'unlikely', 'lively', 'lonely', 'lovely', 'elderly',
  'daily', 'weekly', 'monthly', 'yearly', 'timely', 'deadly', 'silly', 'ugly', 'chilly',
]);

export function normalizePosKey(raw = '', type = '') {
  if (type === 'colloc') return 'colloc';
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (POS_GUIDE[s]) return s;
  const first = s.split(/\s*[,/|·]\s*/)[0]?.trim() || '';
  if (POS_GUIDE[first]) return first;
  if (/^noun|^danh từ/.test(s)) return 'n';
  if (/^verb|^động từ/.test(s)) return 'v';
  if (/^adj|^tính từ/.test(s)) return 'adj';
  if (/^adv|^trạng từ/.test(s)) return 'adv';
  if (/^prep|^giới từ/.test(s)) return 'prep';
  if (/^conj|^liên từ/.test(s)) return 'conj';
  if (/^pron|^đại từ/.test(s)) return 'pron';
  if (/^det|^hạn định/.test(s)) return 'det';
  if (/^phr/.test(s)) return 'phr v';
  return '';
}

/** Hiển thị rõ ràng cả tên tiếng Việt lẫn ký hiệu từ loại tiếng Anh, vd. "Danh từ (N)". */
export function formatPosBadge(pos = '', posVi = '', type = '') {
  const key = normalizePosKey(pos || posVi, type);
  const g = POS_GUIDE[key];
  if (posVi) {
    if (/\((?:N|V|Adj|Adv|Prep|Conj|Pron|Det|Phr V|Colloc|Idiom)\)/i.test(posVi)) return posVi;
    return g ? `${posVi} (${g.abbr})` : posVi;
  }
  if (g) return `${g.vi} (${g.abbr})`;
  const raw = String(pos || '').trim();
  if (!raw) return '';
  const parts = raw.split(/\s*[,/]\s*/).map((p) => {
    const pk = normalizePosKey(p);
    return POS_GUIDE[pk] ? `${POS_GUIDE[pk].vi} (${POS_GUIDE[pk].abbr})` : (POS_VI[p.toLowerCase()] || p);
  }).filter(Boolean);
  return parts.join(' · ');
}

/**
 * Tách một từ tiếng Anh thành Tiền tố (prefix) + Gốc (root) + Hậu tố (suffix) và suy luận Từ loại.
 * An toàn với cụm nhiều từ (chỉ phân tích từ đơn thuần chữ cái ≥ 5 ký tự) và không cắt nhầm ngoại lệ.
 */
export function analyzeMorphology(rawWord, declaredPos = '', type = '') {
  const word = String(rawWord || '').trim();
  const clean = word.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
  const posKey = normalizePosKey(declaredPos, type);
  const isSingle = /^[a-z]+$/.test(clean) && !/\s/.test(word);

  let prefix = null;
  let suffix = null;
  let stem = clean;
  let trapNote = '';

  if (isSingle && LY_ADJ_TRAPS.has(clean)) {
    trapNote = `Cẩn thận bẫy đuôi -ly: "${word}" là Tính từ (Adj), KHÔNG phải Trạng từ!`;
  }

  if (isSingle && clean.length >= 5) {
    if (!NO_PREFIX_WORDS.has(clean)) {
      for (const rule of PREFIX_RULES) {
        if (!stem.startsWith(rule.p)) continue;
        const rest = stem.slice(rule.p.length);
        if (rest.length < rule.minRoot) continue;
        if (rule.nextRe && !rule.nextRe.test(rest)) continue;
        if (!/[aeiouy]/.test(rest)) continue;
        prefix = { text: rule.p + '-', raw: rule.p, meaning: rule.meaning };
        stem = rest;
        break;
      }
    }

    if (!NO_SUFFIX_WORDS.has(clean) && !NO_SUFFIX_WORDS.has(stem)) {
      for (const rule of SUFFIX_RULES) {
        if (!stem.endsWith(rule.s)) continue;
        const rest = stem.slice(0, -rule.s.length);
        if (rest.length < rule.minRoot) continue;
        if (!/[aeiouy]/.test(rest)) continue;
        // Nếu từ loại khai báo đã rõ ràng khác hẳn hậu tố dự đoán (vd. động từ 'mention' vs -tion), bỏ qua
        if (posKey && rule.pos === 'adv' && posKey === 'adj') continue;
        if (posKey && rule.pos === 'n' && (rule.s === 'er' || rule.s === 'or') && posKey !== 'n') continue;
        if (posKey && rule.pos === 'adj' && (rule.s === 'al' || rule.s === 'ic') && posKey === 'v') continue;
        suffix = { text: '-' + rule.s, raw: rule.s, pos: rule.pos, meaning: rule.meaning };
        stem = rest;
        break;
      }
    }
  }

  const finalPosKey = posKey || (LY_ADJ_TRAPS.has(clean) ? 'adj' : suffix?.pos || '');
  const posInfo = POS_GUIDE[finalPosKey] || null;
  const parts = [];
  if (prefix) parts.push({ role: 'prefix', label: 'Tiền tố', text: prefix.text, hint: prefix.meaning });
  if (prefix || suffix) parts.push({ role: 'root', label: 'Gốc từ', text: stem, hint: 'phần lõi mang nghĩa gốc' });
  if (suffix) {
    const sp = POS_GUIDE[suffix.pos];
    parts.push({ role: 'suffix', label: 'Hậu tố', text: suffix.text, hint: `${sp ? `${sp.vi} (${sp.abbr}) · ` : ''}${suffix.meaning}` });
  }

  return {
    word,
    clean,
    prefix,
    root: stem,
    suffix,
    hasAffix: Boolean(prefix || suffix),
    posKey: finalPosKey,
    posInfo,
    trapNote,
    parts,
  };
}

/** Khối UI gọn cho Thẻ từ vựng 4 tầng: hiện rõ Từ loại, Vị trí trong câu & tách Tiền tố + Gốc + Hậu tố. */
export function morphologyCardHTML(c) {
  if (!c || c.type === 'grammar') return '';
  const term = c.front || c.word || '';
  if (!term) return '';
  const m = analyzeMorphology(term, c.pos || c.posVi || '', c.type || '');
  const badge = formatPosBadge(c.pos, c.posVi, c.type) || (m.posInfo ? `${m.posInfo.vi} (${m.posInfo.abbr})` : '');
  if (!badge && !m.hasAffix && !m.trapNote) return '';

  const partsHTML = m.hasAffix
    ? `<div class="vc-morph-row">${m.parts.map((p) => `
        <span class="mp-chip mp-${p.role}" title="${esc(p.hint)}">
          <small>${esc(p.label)}</small><b>${esc(p.text)}</b>
        </span>`).join('<span class="mp-plus">+</span>')}</div>
      <div class="vc-morph-notes">${m.parts.filter((p) => p.role !== 'root').map((p) => `
        <span><b>${esc(p.text)}</b>: ${esc(p.hint)}</span>`).join(' · ')}</div>`
    : '';

  return `<div class="vc-sec vc-morph">
    <div class="vc-sh">🧬 Từ loại &amp; Cấu tạo từ</div>
    <div class="vc-morph-pos">
      ${badge ? `<span class="mp-pos mp-c-${esc(m.posInfo?.color || 'blue')}">${esc(badge)}</span>` : ''}
      ${m.posInfo?.slot ? `<span class="small muted">${esc(m.posInfo.slot)}</span>` : ''}
    </div>
    ${partsHTML}
    ${m.trapNote ? `<div class="vc-pit" style="margin-top:6px"><b>⚠️ Bẫy từ loại:</b> ${esc(m.trapNote)}</div>` : ''}
  </div>`;
}
