// Bộ Soi & Chữa Lỗi Từng Câu IELTS Writing (v3.28.0 — Sentence-by-Sentence Writing Doctor).
// Chuyên bắt 6 nhóm lỗi trọng yếu của người Việt ở Band 4.5–5.5 → nâng lên Band 7.0+:
// 1. Chính tả IELTS hay sai (spelling)
// 2. Sai Từ loại & Word Formation (pos)
// 3. Lỗi Ngữ pháp cốt lõi: S–V, mạo từ, giới từ thừa, chuyển ngữ Việt→Anh (grammar)
// 4. Từ vựng văn nói / Band 5.0 cần nâng cấp học thuật (lexical)
// 5. Cấu trúc câu: comma splice, câu quá dài/cụt, lặp từ (structure)
// 6. Lỗi đặc thù Task 1: chèn ý kiến cá nhân, thiếu số liệu (task1)
// + Sổ lỗi cá nhân lưu cục bộ ở meta 'writeErrorLog' qua updateMeta nguyên tử.
import { esc, dstr, wordsOf } from './utils.js';
import { getMeta, updateMeta } from './db.js';

export const ERROR_CAT = {
  spelling: { label: 'Chính tả', em: '🔤', color: 'red' },
  pos: { label: 'Từ loại', em: '🏷️', color: 'purple' },
  grammar: { label: 'Ngữ pháp', em: '📐', color: 'red' },
  lexical: { label: 'Nâng cấp 7.0+', em: '✨', color: 'blue' },
  structure: { label: 'Cấu trúc câu', em: '🧱', color: 'amber' },
  task1: { label: 'Chuẩn Task 1', em: '📊', color: 'amber' },
};

// 1. Bảng lỗi chính tả & danh từ không đếm được hay gặp nhất của thí sinh Việt Nam (dùng null-prototype tránh đụng constructor/toString)
const SPELLING_MAP = Object.assign(Object.create(null), {
  enviroment: 'environment', enviromental: 'environmental', goverment: 'government',
  governement: 'government', tecnology: 'technology', techonology: 'technology',
  developement: 'development', developping: 'developing', occured: 'occurred',
  untill: 'until', becuase: 'because', becouse: 'because', accomodation: 'accommodation',
  definately: 'definitely', seperate: 'separate', recieve: 'receive', beleive: 'believe',
  acheive: 'achieve', knwoledge: 'knowledge', eduction: 'education', polution: 'pollution',
  sociaty: 'society', benifit: 'benefit', benifits: 'benefits', imporve: 'improve',
  diffrent: 'different', neccessary: 'necessary', necesary: 'necessary', arguement: 'argument',
  commitee: 'committee', oppurtunity: 'opportunity', oppotunity: 'opportunity',
  buisness: 'business', foriegn: 'foreign', happend: 'happened', independant: 'independent',
  maintenence: 'maintenance', persue: 'pursue', priviledge: 'privilege', recomend: 'recommend',
  sucessful: 'successful', sucess: 'success', tommorow: 'tomorrow', writting: 'writing',
  begining: 'beginning', studing: 'studying', stoped: 'stopped', childrens: 'children',
  peoples: 'people', informations: 'information', advices: 'advice', homeworks: 'homework',
  equipments: 'equipment', traffics: 'traffic', pollutions: 'pollution', knowledges: 'knowledge',
  reasearch: 'research', transportations: 'transportation', enviromentally: 'environmentally',
  convinient: 'convenient', convinience: 'convenience', efficent: 'efficient',
  espcially: 'especially', importent: 'important', increse: 'increase', decrese: 'decrease',
  goverments: 'governments', womens: 'women', mens: 'men',
});

// 2. Quy tắc bắt lỗi Từ loại (POS), Ngữ pháp chuyển ngữ Việt→Anh, Cấu trúc & Nâng cấp Band 5→7.0+
const PATTERN_RULES = [
  // --- TỪ LOẠI (POS) ---
  {
    code: 'pos_double_comp', category: 'pos', label: 'So sánh kép thừa "more"',
    re: /\bmore\s+(better|worse|easier|higher|lower|cheaper|faster|slower|bigger|smaller|older|younger|stronger|weaker|harder|quicker|greater|larger|shorter|longer)\b/gi,
    fix: (m) => m[1],
    tip: 'Tính từ ngắn đã có đuôi -er (hoặc better/worse) → KHÔNG thêm "more" phía trước.',
  },
  {
    code: 'pos_modal_to', category: 'pos', label: 'Modal + to-V (sai dạng động từ)',
    re: /\b(can|could|should|must|will|would|might)\s+to\s+([a-z]+)\b/gi,
    fix: (m) => `${m[1]} ${m[2]}`,
    tip: 'Sau động từ khuyết thiếu (can/should/must/will/might…) luôn dùng Động từ nguyên mẫu KHÔNG "to".',
  },
  {
    code: 'pos_be_vbase', category: 'pos', label: 'To-be + Động từ nguyên mẫu (sai dạng)',
    re: /\b(is|are|was|were)\s+(increase|decrease|rise|fall|drop|grow|develop|affect|depend|belong|happen|consist|occur|agree|disagree|improve|reduce|cause|lead|create)\b/gi,
    fix: (m) => `${m[2]}s / ${m[1]} ${m[2].replace(/e$/, '')}ing (hoặc bị động V3)`,
    tip: 'Không đặt to-be trực tiếp trước động từ nguyên mẫu (Vd: "is depend" ✗ → "depends" ✓; "was rise" ✗ → "rose" ✓).',
  },
  {
    code: 'pos_very_verb', category: 'pos', label: '"very" bổ nghĩa sai Động từ',
    re: /\bvery\s+(like|love|want|need|agree|disagree|depend|enjoy|prefer|improve|increase|decrease|affect|hope)\b/gi,
    fix: (m) => `strongly ${m[1]} / really ${m[1]}`,
    tip: '"very" chỉ bổ nghĩa Tính từ / Trạng từ, KHÔNG đi trực tiếp trước Động từ. Dùng strongly / greatly / heavily.',
  },
  {
    code: 'pos_percent_usage', category: 'pos', label: 'Nhầm từ loại "percent" và "percentage"',
    re: /\b(the|a|high|higher|highest|low|lower|lowest|small|smaller|large|larger|big|many|much)\s+percent\b/gi,
    fix: (m) => `${m[1]} percentage`,
    tip: '"percent" chỉ đi SAU con số (35 percent / 35%). Đứng sau mạo từ/tính từ phải dùng danh từ "percentage" (the highest percentage).',
  },
  {
    code: 'pos_num_percentage', category: 'pos', label: 'Con số + "percentage" (sai từ loại)',
    re: /\b(\d+(?:\.\d+)?)\s+percentage\b/gi,
    fix: (m) => `${m[1]} percent (hoặc ${m[1]}%)`,
    tip: 'Sau con số dùng "percent" (hoặc ký hiệu %), không dùng "percentage".',
  },
  {
    code: 'pos_noun_before_noun', category: 'pos', label: 'Dùng Danh từ thay vì Tính từ bổ nghĩa',
    re: /\b(economy\s+growth|economy\s+development|environment\s+problems?|environment\s+issues?|environment\s+damage|society\s+problems?|society\s+issues?|educate\s+system|develop\s+countr(?:y|ies)|stress\s+life|convenience\s+life|important\s+of)\b/gi,
    fix: (m) => {
      const s = m[0].toLowerCase();
      if (s.startsWith('economy')) return s.replace('economy', 'economic');
      if (s.startsWith('environment')) return s.replace('environment', 'environmental');
      if (s.startsWith('society')) return s.replace('society', 'social');
      if (s.startsWith('educate')) return 'education system';
      if (s.startsWith('develop')) return s.replace('develop', 'developing / developed');
      if (s.startsWith('stress')) return 'stressful life';
      if (s.startsWith('convenience')) return 'convenient life';
      return 'importance of';
    },
    tip: 'Trước danh từ cần Tính từ (Adj: economic, environmental, social, stressful), sau mạo từ + of cần Danh từ (importance of).',
  },
  {
    code: 'pos_make_pos', category: 'pos', label: 'Cấu trúc "make + O + Adj"',
    re: /\bmake(?:s|d)?\s+(people|students|children|residents|commuters|life|cities|work)\s+(stress|tiredness|convenience|difficulty|happiness|laziness|pollution)\b/gi,
    fix: (m) => `make ${m[1]} stressed / convenient / difficult (dùng Tính từ)`,
    tip: 'Cấu trúc chuẩn: make + Tân ngữ + Tính từ (make commuters stressed / make life more convenient).',
  },
  {
    code: 'pos_despite_of', category: 'pos', label: 'Thừa "of" sau "despite"',
    re: /\bdespite\s+of\b/gi,
    fix: () => 'despite (hoặc in spite of)',
    tip: 'Dùng "despite + N/V-ing" HOẶC "in spite of + N/V-ing" — tuyệt đối không viết "despite of".',
  },

  // --- NGỮ PHÁP (GRAMMAR) ---
  {
    code: 'gra_double_conj', category: 'grammar', label: 'Lặp liên từ kiểu tiếng Việt (although… but / because… so)',
    re: /\b(?:although|though|even\s+though)\b[^.!?;\n]{3,90}\bbut\b|\bbecause\b[^.!?;\n]{3,90},\s*so\b/gi,
    fix: () => 'Chỉ giữ 1 liên từ (bỏ "but" hoặc bỏ "so")',
    tip: 'Tiếng Việt nói "Mặc dù… nhưng / Vì… nên", nhưng tiếng Anh CHỈ DÙNG 1 liên từ nối 2 mệnh đề.',
  },
  {
    code: 'gra_sv_plural', category: 'grammar', label: 'Sai hoà hợp Chủ ngữ – Động từ (số nhiều + is/was/has)',
    re: /(?<!\bof\s(?:the\s|these\s|those\s|our\s|their\s|many\s)?(?:[a-z]+\s){0,2})\b(people|children|students|residents|tourists|governments|countries|problems|benefits|drawbacks)\s+(is|was|has)\b/gi,
    fix: (m) => `${m[1]} ${m[2].toLowerCase() === 'is' ? 'are' : m[2].toLowerCase() === 'was' ? 'were' : 'have'}`,
    tip: 'Chủ ngữ số nhiều (people, children, students, governments…) phải đi với động từ số nhiều (are / were / have).',
  },
  {
    code: 'gra_there_sv', category: 'grammar', label: 'Sai chia "There is + số nhiều"',
    re: /\bthere\s+is\s+(many|several|numerous|two|three|four|five)\b/gi,
    fix: (m) => m[0].replace(/is/i, 'are'),
    tip: 'There are + danh từ số nhiều (many / several / numerous / two…); There is + danh từ số ít hoặc không đếm được.',
  },
  {
    code: 'gra_redundant_prep', category: 'grammar', label: 'Thừa giới từ do dịch từ tiếng Việt',
    re: /\b(discuss\s+about|mention\s+about|emphasize\s+on|emphasise\s+on|return\s+back|approach\s+to\s+the|comprise\s+of|lack\s+of\s+(?=funding|money|time|resources)\w+(?=\s+is|\s+are)?)\b/gi,
    fix: (m) => m[0].replace(/\s+(about|on|back|of)\b/i, ''),
    tip: 'Các ngoại động từ như discuss, mention, emphasize, comprise đi thẳng với tân ngữ, KHÔNG thêm about/on/of.',
  },
  {
    code: 'gra_article_an', category: 'grammar', label: 'Nhầm mạo từ a / an',
    re: /\ba\s+(important|increase|economy|economic|environment|environmental|urban|effective|alternative|advantage|issue|impact|example|opportunity|unemployment)\b|\ban\s+(university|useful|unique|unit|european|one)\b/gi,
    fix: (m) => (/^a\s/i.test(m[0]) ? `an ${m[1]}` : `a ${m[2]}`),
    tip: 'Dùng "an" trước ÂM nguyên âm (an important / an urban); dùng "a" trước âm /juː/ (a university / a useful).',
  },
  {
    code: 'gra_in_other_hand', category: 'grammar', label: 'Sai giới từ cụm từ nối',
    re: /\bin\s+the\s+other\s+hand\b|\bin\s+my\s+opinion,\s*I\s+(?:think|believe)\b/gi,
    fix: (m) => (/hand/i.test(m[0]) ? 'On the other hand,' : 'In my opinion, ... (hoặc I believe that ...)'),
    tip: 'Cụm chuẩn là "On the other hand," và không lặp ý "In my opinion, I think".',
  },

  // --- CẤU TRÚC CÂU (STRUCTURE) ---
  {
    code: 'str_comma_splice', category: 'structure', label: 'Lỗi nối câu bằng dấu phẩy (Comma splice)',
    re: /(?:\b(?:is|are|was|were|has|have|had|can|will|should|rose|fell|increased|decreased|dropped|grew|causes?|makes?|shows?|lives?|live|uses?|use|needs?|wants?|goes?|went|did|does|do)\b[^,.!?;]{0,55}),\s*(however|therefore|moreover|furthermore|consequently|nevertheless)\s*,/gi,
    fix: (m) => `; ${m[1].toLowerCase()}, (hoặc chấm câu: . ${m[1][0].toUpperCase()}${m[1].slice(1)},)`,
    tip: 'However / Therefore / Moreover là trạng từ liên kết: giữa 2 mệnh đề độc lập PHẢI dùng dấu chấm (.) hoặc chấm phẩy (;), không dùng dấu phẩy.',
  },

  // --- NÂNG CẤP TỪ VỰNG BAND 5.0 → 7.0+ (LEXICAL) ---
  {
    code: 'lex_contraction', category: 'lexical', label: 'Viết tắt văn nói (Contractions)',
    re: /\b(don't|doesn't|didn't|can't|won't|isn't|aren't|wasn't|weren't|haven't|hasn't|shouldn't|wouldn't|couldn't|it's|that's)\b/gi,
    fix: (m) => {
      const map = { "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot', "won't": 'will not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not', "shouldn't": 'should not', "wouldn't": 'would not', "couldn't": 'could not', "it's": 'it is', "that's": 'that is' };
      return map[m[0].toLowerCase()] || 'viết đầy đủ không viết tắt';
    },
    tip: 'IELTS Academic Writing yêu cầu văn phong trang trọng: viết đầy đủ (do not, cannot, is not) thay vì viết tắt.',
  },
  {
    code: 'lex_informal_qty', category: 'lexical', label: 'Cụm lượng từ văn nói Band 5.0',
    re: /\b(a\s+lot\s+of|lots\s+of|tons\s+of|huge\s+amount\s+of|big\s+number\s+of)\b/gi,
    fix: () => 'a substantial number of / a considerable amount of / numerous',
    tip: 'Thay "a lot of / lots of" bằng các cụm lượng từ học thuật để kéo tiêu chí Lexical Resource lên 7.0+.',
  },
  {
    code: 'lex_weak_very', category: 'lexical', label: 'Tính từ chung chung Band 5.0 (very + Adj)',
    re: /\b(very\s+big|very\s+large|very\s+good|very\s+bad|very\s+important|very\s+fast|very\s+high|very\s+low|very\s+hard|very\s+easy|more\s+and\s+more)\b/gi,
    fix: (m) => {
      const s = m[0].toLowerCase();
      if (s.includes('big') || s.includes('large')) return 'substantial / significant / considerable';
      if (s.includes('good')) return 'highly beneficial / advantageous / effective';
      if (s.includes('bad')) return 'detrimental / adverse / severe';
      if (s.includes('important')) return 'vital / pivotal / indispensable';
      if (s.includes('fast')) return 'rapidly / dramatically';
      if (s.includes('high')) return 'markedly elevated / exceptionally high';
      if (s.includes('low')) return 'minimal / negligible';
      if (s.includes('more and more')) return 'an increasing number of / increasingly';
      return 'dùng tính từ học thuật chính xác hơn thay cho "very"';
    },
    tip: 'Loại bỏ "very + tính từ đơn giản" và "more and more" là cách nhanh nhất để bài viết nghe chuẩn Band 7.0+.',
  },
  {
    code: 'lex_casual_words', category: 'lexical', label: 'Từ vựng quá thông tục (Informal)',
    re: /\b(kids|guys|stuff|big\s+problem|good\s+thing|bad\s+thing|huge\s+impact|nowadays)\b/gi,
    fix: (m) => {
      const s = m[0].toLowerCase();
      if (s === 'kids') return 'children / young people';
      if (s === 'guys') return 'individuals / citizens';
      if (s === 'stuff') return 'items / aspects / factors';
      if (s === 'big problem') return 'pressing issue / major challenge';
      if (s === 'good thing') return 'positive development / notable benefit';
      if (s === 'bad thing') return 'serious drawback / adverse consequence';
      if (s === 'nowadays') return 'in contemporary society / in recent decades';
      return 'profound impact / far-reaching consequence';
    },
    tip: 'Chọn danh từ và collocation học thuật thay cho từ khẩu ngữ (kids, stuff, good/bad thing, big problem).',
  },
];

const TASK1_ONLY_RULES = [
  {
    code: 't1_informal_trend', category: 'task1', label: 'Động từ tả xu hướng văn nói (go up / go down)',
    re: /\b(go\s+up|went\s+up|goes\s+up|go\s+down|went\s+down|goes\s+down|a\s+little\s+bit)\b/gi,
    fix: (m) => (/up/i.test(m[0]) ? 'rose / increased / climbed' : /down/i.test(m[0]) ? 'fell / declined / dropped' : 'slightly / modestly'),
    tip: 'Task 1 cần động từ xu hướng học thuật (rose sharply, declined steadily, remained stable) thay vì go up / go down.',
  },
  {
    code: 't1_personal_opinion', category: 'task1', label: 'Chèn ý kiến cá nhân vào Task 1',
    re: /\b(i\s+think|i\s+believe|in\s+my\s+opinion|in\s+my\s+view|governments?\s+should|we\s+should|people\s+should)\b/gi,
    fix: () => 'Bỏ ý kiến/đề xuất — chỉ mô tả khách quan số liệu có trong đề',
    tip: 'Task 1 chỉ báo cáo & so sánh dữ liệu trên hình; đưa quan điểm cá nhân hoặc giải pháp sẽ bị giới hạn điểm TA.',
  },
];

function splitSentences(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

/**
 * Soi từng câu trong bài viết và trả về danh sách lỗi cụ thể kèm vị trí khớp & cách sửa Band 7.0+.
 */
export function diagnoseWritingText(rawText, { task = 'Task 2' } = {}) {
  const text = String(rawText || '').trim();
  const isTask1 = /task\s*1/i.test(String(task || ''));
  const sents = splitSentences(text);
  const byCategory = { spelling: 0, pos: 0, grammar: 0, lexical: 0, structure: 0, task1: 0 };
  const codeMap = new Map();

  const register = (issue) => {
    byCategory[issue.category] = (byCategory[issue.category] || 0) + 1;
    const prev = codeMap.get(issue.code);
    if (prev) prev.count += 1;
    else codeMap.set(issue.code, { code: issue.code, label: issue.label, category: issue.category, tip: issue.tip, count: 1 });
  };

  const rules = isTask1 ? [...PATTERN_RULES, ...TASK1_ONLY_RULES] : PATTERN_RULES;

  const sentences = sents.map((sent, idx) => {
    const issues = [];
    const seenSpan = new Set();

    // 1. Chính tả theo từng từ
    const wordRe = /\b([A-Za-z']+)\b/g;
    let wm;
    while ((wm = wordRe.exec(sent))) {
      const w = wm[1];
      const low = w.toLowerCase();
      const fix = Object.hasOwn(SPELLING_MAP, low) ? SPELLING_MAP[low] : null;
      if (fix) {
        const key = `${wm.index}:${w.length}`;
        if (!seenSpan.has(key)) {
          seenSpan.add(key);
          const issue = {
            code: 'sp_common',
            category: 'spelling',
            label: 'Lỗi chính tả / danh từ không đếm được',
            match: w,
            start: wm.index,
            end: wm.index + w.length,
            fix,
            tip: `Viết chuẩn là "${fix}" (lỗi chính tả/thêm -s vào danh từ không đếm được làm mất điểm LR ngay).`,
          };
          issues.push(issue);
          register(issue);
        }
      }
    }

    // 2. Các quy tắc POS / Grammar / Lexical / Structure / Task 1
    for (const rule of rules) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(sent))) {
        const start = m.index;
        const end = start + m[0].length;
        const key = `${start}:${m[0].length}:${rule.code}`;
        if (seenSpan.has(key)) continue;
        seenSpan.add(key);
        const issue = {
          code: rule.code,
          category: rule.category,
          label: rule.label,
          match: m[0],
          start,
          end,
          fix: typeof rule.fix === 'function' ? rule.fix(m) : rule.fix,
          tip: rule.tip,
        };
        issues.push(issue);
        register(issue);
      }
    }

    // 3. Độ dài & dấu câu mức câu
    const wc = wordsOf(sent).length;
    if (wc > 38) {
      const issue = {
        code: 'str_runon',
        category: 'structure',
        label: `Câu quá dài (${wc} từ)`,
        match: '',
        start: -1,
        end: -1,
        fix: 'Tách thành 2 câu (15–22 từ/câu) nối bằng từ nối hoặc đại từ quy chiếu (This trend / Such measures)',
        tip: 'Câu vượt quá 35–38 từ rất dễ rối mệnh đề và sai ngữ pháp. Nên chia đôi để giữ mạch rõ ràng.',
      };
      issues.push(issue);
      register(issue);
    } else if (wc >= 3 && wc <= 6 && sents.length >= 3) {
      const issue = {
        code: 'str_choppy',
        category: 'structure',
        label: `Câu quá ngắn (${wc} từ)`,
        match: '',
        start: -1,
        end: -1,
        fix: 'Gộp với câu liền kề bằng which / although / because / while để tạo câu phức Band 7.0+',
        tip: 'Nhiều câu quá ngắn liên tiếp làm điểm GRA dừng ở Band 5.0–5.5.',
      };
      issues.push(issue);
      register(issue);
    }
    if (/^[a-z]/.test(sent)) {
      const issue = {
        code: 'gra_caps',
        category: 'grammar',
        label: 'Thiếu viết hoa đầu câu',
        match: sent[0],
        start: 0,
        end: 1,
        fix: sent[0].toUpperCase(),
        tip: 'Luôn viết hoa chữ cái đầu mỗi câu và kết thúc bằng dấu chấm.',
      };
      issues.push(issue);
      register(issue);
    }

    return { index: idx + 1, text: sent, wordCount: wc, issues };
  });

  // Kiểm tra lặp từ nội dung trên toàn bài (≥ 5 lần với bài ≥ 60 từ)
  const repeatedWords = [];
  const allW = wordsOf(text);
  if (allW.length >= 60) {
    const STOP = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'has', 'had', 'are', 'was', 'were', 'been', 'will', 'would', 'should', 'could', 'can', 'their', 'they', 'them', 'there', 'which', 'what', 'when', 'where', 'while', 'about', 'into', 'over', 'more', 'most', 'some', 'many', 'such', 'than', 'also', 'only', 'very', 'between', 'through', 'during', 'percent', 'percentage', 'year', 'years']);
    const freq = new Map();
    for (const w of allW) {
      const low = w.toLowerCase();
      if (low.length < 4 || STOP.has(low)) continue;
      freq.set(low, (freq.get(low) || 0) + 1);
    }
    for (const [w, cnt] of freq.entries()) {
      if (cnt >= 5) repeatedWords.push({ word: w, count: cnt });
    }
    repeatedWords.sort((a, b) => b.count - a.count);
  }

  const totalIssues = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const topCodes = [...codeMap.values()].sort((a, b) => b.count - a.count);

  return {
    sentences,
    repeatedWords: repeatedWords.slice(0, 5),
    summary: {
      totalSentences: sentences.length,
      flaggedSentences: sentences.filter((s) => s.issues.length > 0).length,
      totalIssues,
      byCategory,
      topCodes,
    },
  };
}

function highlightSentenceHTML(sent, issues) {
  const spans = issues
    .filter((it) => it.start >= 0 && it.end > it.start)
    .sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  if (!spans.length) return esc(sent);
  let out = '';
  let last = 0;
  for (const sp of spans) {
    if (sp.start < last) continue;
    out += esc(sent.slice(last, sp.start));
    out += `<mark class="wd-mark wd-c-${esc(ERROR_CAT[sp.category]?.color || 'red')}" title="${esc(sp.label)}: ${esc(sp.fix)}">${esc(sent.slice(sp.start, sp.end))}</mark>`;
    last = sp.end;
  }
  return out + esc(sent.slice(last));
}

/**
 * Render giao diện Soi & Chữa Lỗi Từng Câu (gắn trực tiếp vào qualityReportHTML & Tab Bác sĩ Viết).
 */
export function sentenceDoctorHTML(rawText, opts = {}) {
  const text = String(rawText || '').trim();
  if (wordsOf(text).length < 4) return '';
  const d = diagnoseWritingText(text, opts);
  const { summary, sentences, repeatedWords } = d;

  const catPills = Object.entries(summary.byCategory)
    .filter(([, cnt]) => cnt > 0)
    .map(([k, cnt]) => {
      const meta = ERROR_CAT[k] || { em: '⚠️', label: k, color: 'amber' };
      return `<span class="mp-pos mp-c-${esc(meta.color)}">${meta.em} ${esc(meta.label)}: ${cnt}</span>`;
    }).join('');

  if (summary.totalIssues === 0 && !repeatedWords.length) {
    return `<div class="wd-doc is-clean">
      <div class="row" style="gap:6px;align-items:center">
        <b>🩺 Soi từng câu (${summary.totalSentences} câu)</b>
        <span class="tag green">✓ Sạch lỗi cơ bản</span>
      </div>
      <div class="small muted" style="margin-top:4px">Không phát hiện lỗi chính tả phổ biến, sai từ loại, lặp liên từ hay văn nói cơ bản. Bạn có thể bấm <b>✨ Chấm AI Gemini</b> để kiểm sâu lập luận &amp; sắc thái Band 7.5+.</div>
    </div>`;
  }

  const flagged = sentences.filter((s) => s.issues.length > 0);
  const cleanCount = summary.totalSentences - flagged.length;

  return `<div class="wd-doc">
    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
      <b>🩺 Soi &amp; Chữa lỗi từng câu</b>
      <span class="tag yellow">${summary.totalIssues} điểm cần sửa · ${flagged.length}/${summary.totalSentences} câu</span>
      ${cleanCount > 0 ? `<span class="tag green">✓ ${cleanCount} câu sạch lỗi</span>` : ''}
    </div>
    ${catPills ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-bottom:8px">${catPills}</div>` : ''}
    ${repeatedWords.length ? `<div class="wd-rep small"><b>🔁 Lặp từ nhiều trong bài (nên paraphrase):</b> ${repeatedWords.map((r) => `<span class="tag">${esc(r.word)} ×${r.count}</span>`).join(' ')}</div>` : ''}
    <div class="wd-slist">
      ${flagged.slice(0, 10).map((s) => `
      <div class="wd-sitem">
        <div class="wd-shead"><span class="tag">Câu ${s.index}</span><span class="small muted">${s.wordCount} từ · ${s.issues.length} gợi ý</span></div>
        <div class="wd-stxt">${highlightSentenceHTML(s.text, s.issues)}</div>
        <div class="wd-fixes">${s.issues.map((it) => {
          const meta = ERROR_CAT[it.category] || { em: '⚠️', label: it.category, color: 'amber' };
          return `<div class="wd-fix">
            <span class="mp-pos mp-c-${esc(meta.color)}">${meta.em} ${esc(meta.label)}</span>
            <div class="small">
              <b>${esc(it.label)}</b>${it.match ? `: <s class="wd-bad">${esc(it.match)}</s> → <b class="wd-good">${esc(it.fix)}</b>` : ` → <b class="wd-good">${esc(it.fix)}</b>`}
              <div class="muted" style="font-size:.76rem;margin-top:2px">${esc(it.tip)}</div>
            </div>
          </div>`;
        }).join('')}</div>
      </div>`).join('')}
      ${flagged.length > 10 ? `<div class="small muted center">… còn ${flagged.length - 10} câu khác — sửa dần các câu đầu rồi bấm Soi lại nhé!</div>` : ''}
    </div>
  </div>`;
}

/** Ghi nhận lỗi vào Sổ lỗi Viết cá nhân (atomic updateMeta, hoàn toàn cục bộ trên máy). */
export async function recordWritingErrors(diag) {
  if (!diag?.summary) return null;
  const today = dstr();
  return updateMeta('writeErrorLog', (log) => {
    const counts = { ...(log.counts || {}) };
    for (const item of diag.summary.topCodes || []) {
      const prev = counts[item.code] || { count: 0, label: item.label, category: item.category, tip: item.tip, lastDay: today };
      counts[item.code] = {
        ...prev,
        label: item.label,
        category: item.category,
        tip: item.tip,
        count: (prev.count || 0) + item.count,
        lastDay: today,
      };
    }
    log.totalChecks = (log.totalChecks || 0) + 1;
    log.lastDay = today;
    log.counts = counts;
  }, { totalChecks: 0, lastDay: '', counts: {} });
}

export async function getWritingErrorLog() {
  const log = (await getMeta('writeErrorLog', null)) || { totalChecks: 0, counts: {} };
  const top = Object.entries(log.counts || {})
    .map(([code, v]) => ({ code, ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  return { totalChecks: log.totalChecks || 0, lastDay: log.lastDay || '', top };
}
