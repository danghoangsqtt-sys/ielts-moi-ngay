// Bộ phân tích chất lượng bài viết IELTS 100% cục bộ (v1.57.0 · không cần máy chủ).
// Đo 5 chỉ số kỹ thuật minh bạch: Bố cục đoạn (Paragraphing), Đa dạng câu (GRA),
// Kết nối tự nhiên & Từ nối (CC), Đa dạng từ vựng & Văn phong học thuật (LR), và Điểm tổng hợp tham khảo.
import { esc, wordsOf } from './utils.js';
import { sentenceDoctorHTML } from './write-doctor.js';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'it', 'its', 'they', 'them', 'their', 'this', 'that', 'these', 'those', 'we', 'our', 'you', 'your',
  'he', 'she', 'his', 'her', 'i', 'my', 'not', 'no', 'so', 'if', 'can', 'could', 'will', 'would',
  'should', 'may', 'might', 'must', 'than', 'more', 'most', 'very', 'also', 'there', 'here', 'into', 'about',
]);

const COMPLEX_MARKERS = /\b(although|even though|though|while|whereas|because|since|unless|until|when|whenever|which|who|whom|whose|that|despite|in spite of|due to|provided that|if)\b/i;
const LINKERS_RE = /\b(however|therefore|consequently|furthermore|moreover|nevertheless|nonetheless|in contrast|on the other hand|by comparison|as a result|as a consequence|for example|for instance|in addition|in conclusion|overall|to sum up|as far as|firstly|secondly|finally|meanwhile|similarly|while|whereas|although|despite)\b/gi;
const MECH_START_RE = /^(firstly|secondly|thirdly|moreover|furthermore|besides|additionally|in addition|also)\b/i;
const REFERENCING_RE = /\b(this trend|this shift|this issue|this problem|this approach|this means|this leads|such measures|such policies|such devices|such changes|these factors|these problems|these devices|these changes|doing so|the former|the latter|their|its|they|this|these|those)\b/gi;
const INFORMAL_PATTERNS = [
  { re: /\b(can't|don't|doesn't|didn't|won't|isn't|aren't|wasn't|weren't|haven't|hasn't|it's|that's|i'm|you're|they're)\b/gi, label: 'dạng viết tắt (can\'t, don\'t, it\'s…)' },
  { re: /\b(a lot of|lots of)\b/gi, label: '"a lot of / lots of" (nên thay bằng many / a large number of / significant)' },
  { re: /\b(kids|guys|stuff|things|big problem|very good|very bad|really good|really bad|gonna|wanna)\b/gi, label: 'từ văn nói (kids, stuff, very good, really…)' },
];

const TASK1_OVERVIEW_RE = /\b(overall|in general|in summary|broadly speaking|generally speaking|it is clear that|as can be seen)\b/i;
const TASK1_OPINION_RE = /\b(i think|i believe|in my opinion|in my view|from my perspective|personally|i agree|i disagree|we should|governments should)\b/gi;
const RELATIVE_RE = /\b(which|who|whom|whose|where)\b/i;
const CONCESSIVE_RE = /\b(although|even though|though|whereas|while|despite|in spite of|nevertheless|nonetheless)\b/i;
const CONDITIONAL_RE = /\b(if|unless|provided that|as long as)\b/i;
const PARTICIPLE_OPEN_RE = /^(having\s+\w+(?:ed|en)|[A-Z][a-z]+ing\b)[^.!?]{8,},/;
const PASSIVE_RE = /\b(is|are|was|were|be|been|being)\s+(?:not\s+)?[a-z]+(?:ed|en|built|made|found|known|seen|taken|given|shown|held|kept|sent|spent|written|driven|chosen|grown|drawn)\b/i;
const NOMINAL_RE = /\b[a-z]{4,}(?:tion|sion|ment|ity|ness|ance|ence)\b/gi;
const HEDGING_RE = /\b(tend to|tends to|tended to|arguably|largely|predominantly|appears to|seem to|seems to|may|might|could|potentially|likely to|to some extent|in many cases)\b/gi;
const NUANCE_ADV_RE = /\b(remarkably|strikingly|undeniably|profoundly|significantly|considerably|substantially|notably|dramatically|genuinely|deeply|increasingly|disproportionately|ultimately)\b/gi;
const SPOKEN_EMOTION_RE = /\b(genuinely|what really|mixed feelings|particularly keen|strikes a|undeniable perk|on the flip side|drawn to|fascinating|fulfilling|exhausting|overwhelming|refreshing|heartwarming)\b/gi;
const PEEL_REASON_RE = /\b(because|since|as a result of|due to|stem from|stems from|this is largely because|the main reason)\b/i;
const PEEL_EXAMPLE_RE = /\b(for example|for instance|such as|specifically|in particular|a case in point|to illustrate)\b/i;
const PEEL_IMPACT_RE = /\b(consequently|as a result|as a consequence|therefore|thus|ultimately|which leads to|resulting in|hence)\b/i;

export function analyzeWriting(rawText, { mode = 'essay', minWords = 150, task = '', targetBand = '7.0+', matchedWords = [], mustInclude = [], register = 'academic', expectedLevel = 0 } = {}) {
  const isTask1 = /task\s*1/i.test(String(task || ''));
  const text = (rawText || '').trim();
  const words = wordsOf(text);
  const wordCount = words.length;
  const paragraphs = text ? text.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : [];
  const sentences = text
    ? text.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => wordsOf(s).length >= 2)
    : [];
  const sentCount = Math.max(sentences.length, wordCount ? 1 : 0);
  const avgSentLen = sentCount ? Math.round((wordCount / sentCount) * 10) / 10 : 0;

  // 1. Paragraphing
  const paraLens = paragraphs.map((p) => wordsOf(p).length);
  const shortParas = paraLens.filter((n) => n < 25).length;
  const wallParas = paraLens.filter((n) => n > 125).length;

  // 2. Sentence variety (GRA)
  const complexCount = sentences.filter((s) => COMPLEX_MARKERS.test(s)).length;
  const complexRatio = sentCount ? complexCount / sentCount : 0;

  // 3. Cohesion & Referencing (CC)
  const linkerMatches = text.match(LINKERS_RE) || [];
  const uniqueLinkers = [...new Set(linkerMatches.map((x) => x.toLowerCase()))];
  const mechStarts = sentences.filter((s) => MECH_START_RE.test(s)).length;
  const mechRatio = sentCount ? mechStarts / sentCount : 0;
  const refMatches = text.match(REFERENCING_RE) || [];
  const strongRefs = refMatches.filter((x) => x.includes(' ') || /^(such|doing)$/i.test(x)).length;

  // 4. Lexical diversity & academic tone (LR)
  const contentWords = words.map((w) => w.toLowerCase().replace(/[^a-z'-]/g, '')).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const freq = {};
  for (const w of contentWords) freq[w] = (freq[w] || 0) + 1;
  const uniqueContent = Object.keys(freq).length;
  const lexRatio = contentWords.length ? uniqueContent / contentWords.length : 0;
  const repeated = Object.entries(freq)
    .filter(([, c]) => c >= (mode === 'paragraph' ? 3 : 4))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const informalHits = [];
  for (const p of INFORMAL_PATTERNS) {
    const m = text.match(p.re);
    if (m?.length) informalHits.push({ label: p.label, sample: [...new Set(m.slice(0, 3))].join(', ') });
  }

  // Strengths & Fixes
  const strengths = [];
  const fixes = [];
  let score = 0; // out of 100 (technical quality index)

  // Word count & Paragraphing (25 pts)
  if (wordCount >= minWords) { score += 15; strengths.push(`Đạt đủ độ dài yêu cầu (${wordCount}/${minWords} từ).`); }
  else { score += Math.round(15 * Math.min(1, wordCount / Math.max(1, minWords))); fixes.push(`Cần viết thêm khoảng ${minWords - wordCount} từ để đạt mốc tối thiểu ${minWords} từ.`); }

  if (mode === 'essay') {
    if (paragraphs.length >= 4 && wallParas === 0) {
      score += 10; strengths.push(`Chia đoạn rõ ràng (${paragraphs.length} đoạn, không có đoạn nào quá dài).`);
    } else if (paragraphs.length <= 1 && wordCount >= 60) {
      fixes.push('Bài đang viết dính liền 1 khối — hãy tách thành 4 đoạn (Mở bài · Thân bài 1 · Thân bài 2 · Kết bài/Tổng quan) bằng 1 dòng trống.');
    } else {
      score += 6;
      if (wallParas) fixes.push(`Có ${wallParas} đoạn quá dài (>125 từ) — nên tách mỗi đoạn tập trung 1 ý chính.`);
      if (shortParas && paragraphs.length < 4) fixes.push(`Mới có ${paragraphs.length} đoạn; nên bố trí đủ 4 đoạn cân đối.`);
    }
  } else {
    if (sentCount >= 3) { score += 10; strengths.push(`Đoạn văn có độ phát triển tốt (${sentCount} câu liên kết).`); }
    else { score += 5; fixes.push('Đoạn hơi ít câu — nên có ít nhất 3 câu (Ý chính → Giải thích → Ví dụ/Kết quả).'); }
  }

  // Sentence variety (25 pts)
  if (avgSentLen >= 13 && avgSentLen <= 24) {
    score += 12; strengths.push(`Độ dài câu trung bình tự nhiên (${avgSentLen} từ/câu).`);
  } else if (avgSentLen < 13 && wordCount >= 20) {
    score += 5; fixes.push(`Câu còn hơi ngắn (${avgSentLen} từ/câu) — hãy ghép 2 câu đơn bằng which / while / although / because.`);
  } else if (avgSentLen > 24) {
    score += 7; fixes.push(`Câu trung bình khá dài (${avgSentLen} từ/câu) — cẩn thận lỗi câu kéo dài (run-on sentence), nên ngắt bớt.`);
  }

  if (complexRatio >= 0.35) {
    score += 13; strengths.push(`Có đa dạng câu phức/câu ghép (${complexCount}/${sentCount} câu).`);
  } else if (sentCount >= 2) {
    score += Math.round(13 * Math.min(1, complexRatio / 0.35));
    fixes.push('Tỷ lệ câu phức còn thấp — thêm ít nhất 1–2 mệnh đề quan hệ (which/that) hoặc câu tương phản (although/while).');
  }

  // Cohesion & Natural linking (25 pts)
  if (uniqueLinkers.length >= (mode === 'paragraph' ? 2 : 3)) {
    score += 12; strengths.push(`Sử dụng ${uniqueLinkers.length} từ nối khác nhau (${uniqueLinkers.slice(0, 4).join(', ')}).`);
  } else {
    score += 5; fixes.push('Thiếu từ nối dẫn ý — bổ sung từ nối tự nhiên như however, while, as a result, for example.');
  }

  if (mechRatio > 0.35 && mechStarts >= 2) {
    score += 3;
    fixes.push(`Hơi lạm dụng từ nối máy móc ở đầu câu (${mechStarts}/${sentCount} câu mở bằng Firstly/Moreover/Also…) — hãy thay bớt bằng referencing ("This trend…", "Such measures…").`);
  } else if (strongRefs >= 1 || refMatches.length >= 2) {
    score += 13; strengths.push('Kết nối câu tự nhiên, biết dùng đại từ/cụm thay thế (Referencing) và không lạm dụng từ nối.');
  } else {
    score += 8; fixes.push('Thử dùng thêm cụm nối tự nhiên như "This trend", "Such measures", "Doing so" để mạch văn mượt như Band 6.5+.');
  }

  // Lexical & Academic Tone (25 pts)
  if (lexRatio >= 0.62 && repeated.length === 0) {
    score += 15; strengths.push(`Vốn từ đa dạng (${Math.round(lexRatio * 100)}% từ mang nghĩa không lặp).`);
  } else {
    score += Math.round(15 * Math.min(1, lexRatio / 0.62));
    if (repeated.length) fixes.push(`Một số từ bị lặp nhiều: ${repeated.map(([w, c]) => `"${w}" (${c} lần)`).join(', ')} — thử paraphrase bằng từ đồng nghĩa.`);
  }

  if (!informalHits.length) {
    score += 10; strengths.push('Văn phong học thuật sạch sẽ (không viết tắt, không từ văn nói).');
  } else {
    score += 4;
    informalHits.forEach((h) => fixes.push(`Tránh ${h.label}: phát hiện "${h.sample}".`));
  }

  if (isTask1) {
    const opinionHits = text.match(TASK1_OPINION_RE) || [];
    if (opinionHits.length) {
      score = Math.max(0, score - 6);
      fixes.push(`Task 1 không nêu ý kiến cá nhân hay đề xuất (phát hiện: "${[...new Set(opinionHits.slice(0, 3))].join(', ')}") — hãy giữ giọng khách quan, chỉ báo cáo số liệu/biểu đồ.`);
    }
    if (wordCount >= 40 && !TASK1_OVERVIEW_RE.test(text)) {
      score = Math.max(0, score - 5);
      fixes.push('Chưa thấy tín hiệu câu Tổng quan (Overview) — Task 1 cần đoạn bắt đầu bằng "Overall," nêu xu hướng/điểm nổi bật lớn nhất (không có Overview thường bị giới hạn ở Band 5 TA).');
    } else if (wordCount >= 40 && TASK1_OVERVIEW_RE.test(text)) {
      strengths.push('Có tín hiệu câu Tổng quan (Overview) đúng chuẩn IELTS Writing Task 1.');
    }
    if (/\bin conclusion\b/i.test(text)) {
      fixes.push('Task 1 không cần đoạn "In conclusion" như Task 2 — hãy dùng đoạn "Overall," ngay sau Mở bài.');
    }
  }

  // Sentence Lab single-sentence mode (L1 đơn · L2 phức · L3 sắc thái 7.0+)
  if (mode === 'sentence') {
    const sStrengths = [];
    const sFixes = [];
    let sScore = 0;
    const lower = text.toLowerCase();
    const missingReq = (mustInclude || []).filter((p) => !lower.includes(String(p).toLowerCase()));
    const hasRel = RELATIVE_RE.test(text);
    const hasConc = CONCESSIVE_RE.test(text);
    const hasCond = CONDITIONAL_RE.test(text);
    const hasPart = PARTICIPLE_OPEN_RE.test(text);
    const hasPass = PASSIVE_RE.test(text);
    const hasHedge = (text.match(HEDGING_RE) || []).length > 0;
    const hasNuance = (text.match(NUANCE_ADV_RE) || []).length > 0 || (register === 'spoken' && (text.match(SPOKEN_EMOTION_RE) || []).length > 0);
    const hasComplex = COMPLEX_MARKERS.test(text) || hasRel || hasConc || hasCond || hasPart;

    if (wordCount >= minWords) { sScore += 30; sStrengths.push(`Đủ độ dài câu (${wordCount}/${minWords} từ).`); }
    else { sScore += Math.round(30 * Math.min(1, wordCount / Math.max(1, minWords))); sFixes.push(`Câu hơi ngắn (${wordCount}/${minWords} từ) — mở rộng thêm cụm giới từ, trạng từ hoặc vế giải thích.`); }

    if (!missingReq.length) { sScore += 30; sStrengths.push('Dùng đúng từ khóa / collocation trọng tâm của Unit.'); }
    else { sFixes.push(`Chưa thấy cụm bắt buộc: ${missingReq.map((x) => `"${x}"`).join(', ')}.`); }

    if (expectedLevel >= 2) {
      if (hasComplex) { sScore += 20; sStrengths.push('Có cấu trúc câu ghép/câu phức tự nhiên (mệnh đề quan hệ, nhượng bộ hoặc phân từ).'); }
      else { sFixes.push('Tầng 2 yêu cầu câu phức — nối 2 ý bằng although / whereas / while / which / because / V-ing.'); }
    } else {
      sScore += /^[A-Z]/.test(text) && /[.!?]$/.test(text) ? 20 : 10;
      if (!/[.!?]$/.test(text)) sFixes.push('Nhớ kết thúc câu bằng dấu chấm (.) chuẩn ngữ pháp.');
    }

    if (expectedLevel >= 3) {
      if (hasHedge || hasNuance) { sScore += 20; sStrengths.push('Có sắc thái học thuật / hedging hoặc trạng từ đánh giá chuẩn Band 7.0+.'); }
      else { sFixes.push('Tầng 3 Band 7.0+: thêm hedging (tend to, arguably, largely) hoặc trạng từ sắc thái (significantly, undeniably, remarkably) để câu có chiều sâu & cảm xúc.'); }
    } else {
      sScore += informalHits.length ? 10 : 20;
      if (informalHits.length) sFixes.push(`Tránh văn nói trong câu học thuật (${informalHits[0].sample}).`);
    }

    const sLevel = sScore >= 80 ? 'Đạt chuẩn mục tiêu!' : sScore >= 60 ? 'Khá ổn — tinh chỉnh nhẹ là đạt' : 'Cần bổ sung theo gợi ý';
    const sColor = sScore >= 80 ? 'green' : sScore >= 60 ? 'blue' : 'yellow';
    return {
      score: Math.min(100, sScore), level: sLevel, levelColor: sColor,
      wordCount, paragraphs: 1, sentCount: Math.max(1, sentCount), avgSentLen,
      complexCount: hasComplex ? 1 : 0, uniqueLinkers: uniqueLinkers.length,
      lexPct: Math.round(lexRatio * 100),
      criteria: { ta: missingReq.length ? 55 : 90, cc: hasComplex ? 85 : 68, lr: (hasHedge || hasNuance) ? 88 : 70, gra: hasComplex || hasPass ? 85 : 70 },
      signals: { hasRel, hasConc, hasCond, hasPart, hasPass, hasHedge, hasNuance, unitUsed: matchedWords.length },
      passed: sScore >= 75 && missingReq.length === 0 && wordCount >= minWords,
      strengths: sStrengths, fixes: sFixes,
    };
  }

  // Band 7.0+ extended signals (GRA complexity, LR nominalisation/hedging/unit vocab, PEEL argument depth)
  const nominalHits = [...new Set((text.match(NOMINAL_RE) || []).map((w) => w.toLowerCase()))];
  const hedgeHits = [...new Set((text.match(HEDGING_RE) || []).map((w) => w.toLowerCase()))];
  const nuanceHits = [...new Set((text.match(NUANCE_ADV_RE) || []).map((w) => w.toLowerCase()))];
  const emotionHits = [...new Set((text.match(SPOKEN_EMOTION_RE) || []).map((w) => w.toLowerCase()))];
  const hasRel = RELATIVE_RE.test(text);
  const hasConc = CONCESSIVE_RE.test(text);
  const hasPart = PARTICIPLE_OPEN_RE.test(text);
  const hasPass = PASSIVE_RE.test(text);
  const hasPeelReason = PEEL_REASON_RE.test(text);
  const hasPeelExample = PEEL_EXAMPLE_RE.test(text);
  const hasPeelImpact = PEEL_IMPACT_RE.test(text);

  if (nominalHits.length >= 3) strengths.push(`Có danh từ hóa học thuật (${nominalHits.slice(0, 4).join(', ')}) giúp nâng LR & GRA lên Band 7.0+.`);
  if (hedgeHits.length >= 1 || nuanceHits.length >= 1 || (register === 'spoken' && emotionHits.length >= 1)) {
    const sample = [...hedgeHits.slice(0, 2), ...nuanceHits.slice(0, 2), ...emotionHits.slice(0, 2)].slice(0, 3).join(', ');
    strengths.push(`Biết dùng ngôn ngữ sắc thái / hedging (${sample}) — đặc trưng quan trọng của Band 7.0+.`);
  } else if (wordCount >= 60 && String(targetBand).includes('7')) {
    fixes.push('Để chạm Band 7.0+, tránh khẳng định tuyệt đối — thêm hedging (tend to, arguably, largely) hoặc trạng từ sắc thái (significantly, undeniably, remarkably).');
  }

  if (!isTask1 && wordCount >= 70) {
    const peelMissing = [];
    if (!hasPeelReason) peelMissing.push('Giải thích lý do (because / since / stems from)');
    if (!hasPeelExample) peelMissing.push('Ví dụ minh họa cụ thể (for instance / specifically)');
    if (!hasPeelImpact) peelMissing.push('Hệ quả / Kết nối luận điểm (consequently / resulting in)');
    if (!peelMissing.length) strengths.push('Mạch phát triển luận điểm PEEL đầy đủ (Luận điểm → Lý do → Ví dụ → Hệ quả).');
    else fixes.push(`Phát triển sâu luận điểm (PEEL) để đạt TR 7.0+: bổ sung ${peelMissing.join(' · ')}.`);
  }

  if (matchedWords.length >= 5) {
    strengths.push(`Vận dụng tự nhiên ${matchedWords.length} từ vựng của chính Unit vào bài viết.`);
  }

  // 4-criterion heuristic sub-scores (0..100, ước tính kỹ thuật cục bộ)
  const taSub = Math.max(0, Math.min(100, Math.round(
    (wordCount >= minWords ? 45 : 45 * Math.min(1, wordCount / Math.max(1, minWords)))
    + (isTask1 ? (TASK1_OVERVIEW_RE.test(text) ? 35 : 10) + ((text.match(TASK1_OPINION_RE) || []).length ? 0 : 20)
      : (hasPeelReason ? 20 : 6) + (hasPeelExample ? 20 : 6) + (hasPeelImpact ? 15 : 5)),
  )));
  const ccSub = Math.max(0, Math.min(100, Math.round(
    (mode === 'essay' ? (paragraphs.length >= 4 && wallParas === 0 ? 35 : 20) : (sentCount >= 3 ? 35 : 18))
    + Math.min(35, uniqueLinkers.length * 10)
    + (mechRatio > 0.35 && mechStarts >= 2 ? 5 : strongRefs >= 1 || refMatches.length >= 2 ? 30 : 18),
  )));
  const lrSub = Math.max(0, Math.min(100, Math.round(
    Math.min(40, Math.round(lexRatio * 60))
    + (informalHits.length ? 8 : 22)
    + Math.min(16, nominalHits.length * 4)
    + Math.min(12, (hedgeHits.length + nuanceHits.length) * 6)
    + Math.min(10, matchedWords.length * 2),
  )));
  const graRange = [hasRel, hasConc, hasPart, hasPass, CONDITIONAL_RE.test(text)].filter(Boolean).length;
  const graSub = Math.max(0, Math.min(100, Math.round(
    (avgSentLen >= 13 && avgSentLen <= 24 ? 35 : 20)
    + Math.min(35, Math.round((complexRatio / 0.4) * 35))
    + Math.min(30, graRange * 8),
  )));

  let level = 'Cần nâng cấp thêm';
  let levelColor = 'yellow';
  if (score >= 82 && graSub >= 72 && lrSub >= 70) { level = 'Chất lượng cao · Tiềm năng Band 7.0+ (ước tính)'; levelColor = 'green'; }
  else if (score >= 76) { level = 'Chất lượng tốt · Chuẩn học thuật (~6.5 ước tính)'; levelColor = 'green'; }
  else if (score >= 60) { level = 'Khá ổn · Cần nâng cấp sâu (~5.5–6.0 ước tính)'; levelColor = 'blue'; }

  return {
    score, level, levelColor, wordCount, paragraphs: paragraphs.length, sentCount, avgSentLen,
    complexCount, uniqueLinkers: uniqueLinkers.length, lexPct: Math.round(lexRatio * 100),
    criteria: { ta: taSub, cc: ccSub, lr: lrSub, gra: graSub },
    signals: { nominal: nominalHits.length, hedging: hedgeHits.length, nuance: nuanceHits.length, graRange, unitUsed: matchedWords.length },
    strengths, fixes,
  };
}

export function qualityReportHTML(rawText, opts = {}) {
  const r = analyzeWriting(rawText, opts);
  const minCheck = opts.mode === 'sentence' ? 4 : 12;
  if (r.wordCount < minCheck) {
    return `<div class="note">✍️ Hãy viết ít nhất <b>${minCheck} từ</b> để hệ thống phân tích chất lượng câu, kết nối và từ vựng của bạn.</div>`;
  }
  const taLab = /task\s*1/i.test(String(opts.task || '')) ? 'TA' : 'TR';
  return `
  <div class="wq-card">
    <div class="row" style="margin-bottom:8px">
      <b class="grow">🔍 Đánh giá kỹ thuật (Chuẩn ${esc(opts.targetBand || '7.0+')})</b>
      <span class="tag ${r.levelColor}">${r.score}/100 · ${esc(r.level)}</span>
    </div>
    <div class="rgrid">
      <span class="rchip">${taLab} <b>${r.criteria.ta}</b></span>
      <span class="rchip">CC <b>${r.criteria.cc}</b></span>
      <span class="rchip">LR <b>${r.criteria.lr}</b></span>
      <span class="rchip">GRA <b>${r.criteria.gra}</b></span>
    </div>
    <div class="rgrid" style="margin-top:6px">
      <span class="rchip">Số từ <b>${r.wordCount}</b></span>
      <span class="rchip">Số đoạn <b>${r.paragraphs}</b></span>
      <span class="rchip">TB câu <b>${r.avgSentLen} từ</b></span>
      <span class="rchip">Đa dạng từ <b>${r.lexPct}%</b></span>
    </div>
    ${r.strengths.length ? `<div class="wq-sec ok"><b>✅ Điểm mạnh:</b><ul>${r.strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    ${r.fixes.length ? `<div class="wq-sec fix"><b>⚠️ Nên sửa để chạm Band 7.0+:</b><ul>${r.fixes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
    ${opts.hideDoctor ? '' : sentenceDoctorHTML(rawText, { task: opts.task || 'Task 2' })}
    <div class="muted" style="font-size:.74rem;margin-top:6px"><i>* Ước tính kỹ thuật cục bộ (bố cục, soi từng câu, câu phức, kết nối, sắc thái, PEEL — không thay thế giám khảo IELTS). Muốn chấm sâu ngữ nghĩa & lập luận, bấm "✨ Chấm AI Gemini".</i></div>
  </div>`;
}

export function buildGeminiPrompt({ task = 'IELTS Writing', type = '', level = '', prompt = '', text = '' }) {
  const wc = wordsOf(text).length;
  return [
    'Bạn là giám khảo IELTS Writing chính thức. Hãy chấm và nhận xét chi tiết bằng TIẾNG VIỆT cho bài viết bên dưới.',
    '',
    `• Dạng bài: ${task}${type ? ` (${type})` : ''}${level ? ` · Mục tiêu: ${level}` : ''}`,
    `• Đề bài: ${prompt}`,
    `• Độ dài bài viết: ${wc} từ`,
    '',
    '--- BÀI VIẾT CỦA TÔI ---',
    (text || '').trim(),
    '--- HẾT BÀI ---',
    '',
    'Hãy trình bày theo 5 mục ngắn gọn, dễ học:',
    '1. Ước lượng Band điểm cho từng tiêu chí (' + (/task\s*1/i.test(String(task || '')) ? 'TA — Task Achievement' : 'TR — Task Response') + ', CC, LR, GRA) và Overall.',
    '2. 3 điểm mạnh nhất của bài.',
    '3. Bảng sửa lỗi chi tiết (Câu gốc → Câu sửa đúng → Giải thích ngắn vì sao sai, chú ý thì, từ nối, referencing, văn phong học thuật).',
    '4. 5 từ vựng / collocation / cấu trúc câu hay giúp nâng thêm +1.0 Band cho đúng đề này.',
    '5. Viết lại 1 phiên bản nâng cấp mượt hơn (giữ nguyên ý của tôi) để tôi học theo.',
  ].join('\n');
}

export async function openGeminiGrader(opts, toastFn) {
  const payload = buildGeminiPrompt(opts);
  let copied = false;
  try {
    await navigator.clipboard.writeText(payload);
    copied = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = payload;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      ta.remove();
    } catch { copied = false; }
  }
  toastFn?.(
    copied
      ? '✨ Đã sao chép bài & lệnh chấm! Khi Google Gemini mở ra, bạn chỉ cần Dán (Paste) và gửi.'
      : 'Đang mở Google Gemini — hãy sao chép bài viết rồi dán vào Gemini nhé.',
    4200,
  );
  window.open('https://gemini.google.com/app', '_blank', 'noopener');
  return copied;
}

export function buildGeminiSpeakingPrompt({ part = 'Part 2', topic = '', q = '', bullets = [], words = [], transcript = '' }) {
  const lines = [
    'Hãy đóng vai giám khảo IELTS Speaking thân thiện và luyện nói giao tiếp 1-1 với tôi bằng TIẾNG ANH (nói rõ, tốc độ vừa phải).',
    '',
    `• Phần thi: IELTS Speaking ${part}${topic ? ` · Chủ đề: ${topic}` : ''}`,
    `• Câu hỏi chính: ${q}`,
  ];
  if (bullets?.length) {
    lines.push('• Các ý gợi ý cần nói:');
    bullets.forEach((b) => lines.push(`  - ${b}`));
  }
  if (words?.length) {
    lines.push(`• Từ vựng tôi đang muốn luyện dùng trong lúc nói: ${words.join(', ')}`);
  }
  if ((transcript || '').trim()) {
    lines.push('', '--- CÂU TRẢ LỜI TÔI VỪA NÓI ---', transcript.trim(), '--- HẾT ---');
    lines.push('Hãy nhận xét câu trả lời trên bằng tiếng Việt (Phát âm/Trôi chảy, Từ vựng, Ngữ pháp, ước lượng Band) rồi hỏi tiếp tôi 2 câu follow-up bằng tiếng Anh để luyện giao tiếp tiếp!');
  } else {
    lines.push(
      '',
      'Cách tương tác:',
      '1. Bắt đầu bằng việc chào ngắn gọn và đặt câu hỏi trên bằng tiếng Anh để tôi trả lời (chờ tôi nói xong, KHÔNG nói thay tôi).',
      '2. Sau mỗi lượt tôi trả lời, phản hồi tự nhiên và hỏi tiếp 2–3 câu follow-up giống thi thật.',
      '3. Khi tôi nói "Feedback" hoặc kết thúc buổi, hãy nhận xét ngắn gọn bằng TIẾNG VIỆT theo 4 tiêu chí IELTS Speaking (FC, LR, GRA, PR), sửa 3 lỗi chính và gợi ý 3 câu trả lời tự nhiên nâng Band.',
    );
  }
  return lines.join('\n');
}

export async function openGeminiSpeaking(opts, toastFn) {
  const payload = buildGeminiSpeakingPrompt(opts);
  let copied = false;
  try {
    await navigator.clipboard.writeText(payload);
    copied = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = payload;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      ta.remove();
    } catch { copied = false; }
  }
  toastFn?.(
    copied
      ? '🗣️ Đã sao chép kịch bản giám khảo IELTS! Dán vào Google Gemini rồi bật Gemini Live (sóng âm) để trò chuyện trực tiếp!'
      : 'Đang mở Google Gemini để luyện nói giao tiếp!',
    4500,
  );
  window.open('https://gemini.google.com/app', '_blank', 'noopener');
  return copied;
}
