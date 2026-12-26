// Bộ chẩn đoán phát âm sai & phân tích bài nói IELTS Speaking (Phase 46 · v3.31.0).
// Hàm thuần, không đụng DOM, chạy 100% cục bộ và kiểm thử bằng Node (tests/speak-diag.mjs).
import { sayTokens } from './sp-core.js';

const FILLERS = ['um', 'uh', 'er', 'erm', 'ah', 'like', 'basically', 'actually', 'literally'];
const FILLER_PHRASES = ['you know', 'i mean', 'kind of', 'sort of'];

// Khoảng cách chỉnh sửa Levenshtein trên 2 từ ngắn
function editDist(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]);
    }
    prev = cur;
  }
  return prev[n];
}

// Khóa ngữ âm giản lược để nhận diện 2 từ phát âm gần nhau (như think/sink, ship/sheep, work/walk)
function phoneticKey(w) {
  return String(w || '').toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/ch|sh/g, 's')
    .replace(/th/g, 't')
    .replace(/ee|ea|ie/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/(.)\1+/g, '$1');
}

// Kiểm tra lỗi mất âm cuối (-s/-es/-ed/-t/-d/-k/-p/-l)
function isEndingDrop(want, heard) {
  if (!want || !heard || want === heard) return false;
  if (want.length < 3) return false;
  if (want.endsWith('s') && heard === want.slice(0, -1)) return true;
  if (want.endsWith('es') && heard === want.slice(0, -2)) return true;
  if (want.endsWith('ed') && (heard === want.slice(0, -2) || heard === want.slice(0, -1))) return true;
  if (/[tdkpl]$/.test(want) && heard === want.slice(0, -1)) return true;
  return false;
}

// Phân loại nguyên nhân phát âm sai cho cặp (từ mẫu → từ máy nghe được)
export function classifyWordError(want, heard) {
  const w = String(want || '').toLowerCase();
  const h = String(heard || '').toLowerCase();
  if (!h) {
    if (/th/.test(w)) return { code: 'th', ipa: 'θ', tip: `Từ "${want}" bị nuốt/chưa rõ âm /θ/ hoặc /ð/ — đặt đầu lưỡi chạm nhẹ răng trên.` };
    if (/(ed|s|t|d|k|p)$/.test(w) && w.length >= 4) return { code: 'ending', ipa: w.endsWith('s') ? 's' : 't', tip: `Từ "${want}" bị bỏ sót hoặc thiếu âm cuối — bật nhẹ đuôi /${w.slice(-1)}/.` };
    return { code: 'miss', ipa: 'ə', tip: `Máy chưa nghe rõ từ "${want}" — đọc tách nhịp chậm hơn.` };
  }
  if (isEndingDrop(w, h)) {
    const suf = w.slice(h.length);
    const ipa = suf.includes('s') ? 's' : suf.includes('d') ? 'd' : suf.includes('k') ? 'k' : 't';
    return { code: 'ending', ipa, tip: `Mất âm cuối "-${suf}" ở "${want}" (máy nghe thành "${heard}") — bật rõ đuôi /${ipa}/.` };
  }
  if (/th/.test(w) && !/th/.test(h)) {
    return { code: 'th', ipa: 'θ', tip: `Nhầm âm "th" ở "${want}" thành "${heard}" — đặt đầu lưỡi giữa hai hàm răng và thổi hơi.` };
  }
  if (/(sh|ch)/.test(w) && !/(sh|ch)/.test(h)) {
    const ipa = w.includes('sh') ? 'ʃ' : 'tʃ';
    return { code: 'sh_ch', ipa, tip: `Âm /${ipa}/ ở "${want}" bị nghe thành "${heard}" — chu môi nhẹ và đẩy hơi mạnh hơn.` };
  }
  if (/[rl]/.test(w) && /[rl]/.test(h) && w.replace(/r/g, 'l') === h.replace(/r/g, 'l')) {
    return { code: 'rl', ipa: w.includes('r') ? 'r' : 'l', tip: `Nhầm /r/ và /l/ ở "${want}" (nghe thành "${heard}") — âm /r/ cong đầu lưỡi không chạm vòm.` };
  }
  if (phoneticKey(w) === phoneticKey(h) || (w.replace(/[aeiouy]/g, '') === h.replace(/[aeiouy]/g, '') && w.length >= 3)) {
    const ipa = /ee|ea/.test(w) ? 'iː' : /oo/.test(w) ? 'uː' : /a/.test(w) ? 'æ' : 'ɪ';
    return { code: 'vowel', ipa, tip: `Nhầm nguyên âm ở "${want}" (nghe thành "${heard}") — chú ý độ dài và độ mở miệng của âm /${ipa}/.` };
  }
  if (/^(str|spr|spl|tr|pr|pl|cr|cl|br|bl|fr|fl|gr|gl|st|sp|sk)/.test(w) && editDist(w, h) <= 2) {
    return { code: 'cluster', ipa: 't', tip: `Cụm phụ âm đầu ở "${want}" (nghe thành "${heard}") — đọc nối nhanh cả 2 phụ âm đầu, không nuốt âm.` };
  }
  return { code: 'sub', ipa: 'ə', tip: `Đọc "${want}" máy nghe thành "${heard}" — nghe mẫu chậm 0.65× và lặp lại 2 lần.` };
}

/**
 * Căn chỉnh từng từ giữa câu mẫu (target) và câu STT nghe được (heard) bằng LCS + ghép lỗi thay thế.
 * Trả về { score, tokens: [{ word, status: 'ok'|'near'|'miss'|'sub', heard, err? }], okCount, total }.
 */
export function alignWords(target, heard) {
  const rawWords = String(target || '').trim().split(/\s+/).filter(Boolean);
  const want = rawWords.map((w) => sayTokens(w)[0] || w.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const got = sayTokens(heard || '');
  const m = want.length, n = got.length;
  if (!m) return { score: 0, tokens: [], okCount: 0, total: 0 };

  // DP bảng LCS tìm chuỗi từ khớp dài nhất theo đúng thứ tự
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = want[i] === got[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const matchJ = new Array(m).fill(-1);
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (want[i] === got[j]) { matchJ[i] = j; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }

  // Với các khoảng không khớp giữa 2 neo LCS, ghép từng từ mẫu với từ máy nghe được tương ứng
  const tokens = [];
  let okCount = 0;
  let nearCount = 0;
  let wi = 0, gi = 0;
  while (wi < m) {
    if (matchJ[wi] >= 0) {
      tokens.push({ word: rawWords[wi], norm: want[wi], status: 'ok', heard: got[matchJ[wi]] });
      okCount++;
      gi = matchJ[wi] + 1;
      wi++;
      continue;
    }
    let wEnd = wi;
    while (wEnd < m && matchJ[wEnd] < 0) wEnd++;
    const gEnd = wEnd < m ? matchJ[wEnd] : n;
    const gSlice = got.slice(gi, gEnd);
    const usedG = new Set();
    for (let k = wi; k < wEnd; k++) {
      const w = want[k];
      let bestIdx = -1, bestScore = 99;
      for (let g = 0; g < gSlice.length; g++) {
        if (usedG.has(g)) continue;
        const cand = gSlice[g];
        const d = editDist(w, cand);
        const near = isEndingDrop(w, cand) || phoneticKey(w) === phoneticKey(cand);
        const sc = near ? d * 0.5 : d;
        if (sc < bestScore && (near || d <= Math.max(2, Math.floor(w.length * 0.55)))) {
          bestScore = sc; bestIdx = g;
        }
      }
      if (bestIdx >= 0) {
        usedG.add(bestIdx);
        const h = gSlice[bestIdx];
        const near = isEndingDrop(w, h) || phoneticKey(w) === phoneticKey(h);
        const err = classifyWordError(rawWords[k].replace(/[^a-zA-Z'-]/g, ''), h);
        tokens.push({ word: rawWords[k], norm: w, status: near ? 'near' : 'sub', heard: h, err });
        if (near) nearCount++;
      } else {
        const err = classifyWordError(rawWords[k].replace(/[^a-zA-Z'-]/g, ''), '');
        tokens.push({ word: rawWords[k], norm: w, status: 'miss', heard: '', err });
      }
    }
    wi = wEnd;
    gi = gEnd;
  }

  const score = Math.round(((okCount + nearCount * 0.55) / m) * 100);
  return { score, tokens, okCount, nearCount, total: m };
}

/**
 * Chẩn đoán phát âm cho bài đọc theo câu mẫu / shadowing / 1 từ đơn.
 * Nhận mảng phương án STT `alts` (tối đa 5), chọn phương án khớp tốt nhất.
 */
export function diagnosePronunciation(target, alts = []) {
  const list = Array.isArray(alts) ? alts.filter(Boolean) : [alts].filter(Boolean);
  if (!list.length) {
    const empty = alignWords(target, '');
    return { ...empty, bestHeard: '', bandHint: 'Chưa nghe rõ', errors: [], tips: ['Hãy bấm micro và đọc to, rõ câu mẫu.'] };
  }
  let best = null;
  for (const alt of list) {
    const res = alignWords(target, alt);
    if (!best || res.score > best.score) best = { ...res, bestHeard: alt };
  }
  const errors = best.tokens.filter((t) => t.status !== 'ok' && t.err).map((t) => ({
    word: t.word.replace(/[^a-zA-Z'-]/g, ''),
    heard: t.heard,
    status: t.status,
    ...t.err,
  }));
  const seen = new Set();
  const tips = [];
  for (const e of errors) {
    const key = e.code + ':' + e.word.toLowerCase();
    if (!seen.has(key)) { seen.add(key); tips.push(e); }
    if (tips.length >= 4) break;
  }
  const bandHint = best.score >= 92 ? 'Xuất sắc (Band 7.0+)' : best.score >= 78 ? 'Khá rõ (Band 6.0–6.5)' : best.score >= 58 ? 'Cần sửa vài âm (Band 5.0–5.5)' : 'Cần đọc chậm theo mẫu';
  return { ...best, bandHint, errors, tips };
}

/**
 * Phân tích bài tự nói (Part 1 / Part 2 / Part 3): tốc độ WPM, từ ngập ngừng, từ lặp, từ vựng mục tiêu & từ nghi ngờ phát âm chưa rõ.
 */
export function analyzeFreeSpeech(transcript, sec = 0, { targetWords = [], lowConf = [] } = {}) {
  const text = String(transcript || '').trim();
  const words = sayTokens(text);
  const wc = words.length;
  const wpm = sec >= 4 && wc > 0 ? Math.round((wc / sec) * 60) : 0;
  const pace = !wpm ? 'Chưa đủ dữ liệu'
    : wpm < 95 ? 'Hơi chậm — cố nối câu mượt hơn'
    : wpm <= 160 ? 'Tốc độ tự nhiên chuẩn IELTS'
    : 'Hơi nhanh — chú ý ngắt nghỉ & âm cuối';

  const lower = text.toLowerCase();
  const fillerHits = [];
  for (const f of FILLERS) {
    const m = lower.match(new RegExp(`\\b${f}\\b`, 'g'));
    if (m) fillerHits.push({ word: f, count: m.length });
  }
  for (const fp of FILLER_PHRASES) {
    const m = lower.match(new RegExp(`\\b${fp}\\b`, 'g'));
    if (m) fillerHits.push({ word: fp, count: m.length });
  }
  const fillerTotal = fillerHits.reduce((s, x) => s + x.count, 0);

  // Từ lặp liền kề (ví dụ "I I think", "very very")
  const repeats = [];
  for (let i = 1; i < words.length; i++) {
    if (words[i] === words[i - 1] && words[i].length >= 2) repeats.push(words[i]);
  }

  // Từ nghi ngờ phát âm chưa rõ từ confidence thấp của STT
  const suspect = [];
  const seenLow = new Set();
  for (const item of lowConf || []) {
    const phrase = String(item?.text || item || '').trim();
    const conf = typeof item?.conf === 'number' ? item.conf : 0.6;
    if (!phrase || conf >= 0.75) continue;
    const key = phrase.toLowerCase();
    if (!seenLow.has(key)) { seenLow.add(key); suspect.push({ text: phrase, conf: Math.round(conf * 100) }); }
    if (suspect.length >= 5) break;
  }

  // Kiểm tra độ phủ từ vựng mục tiêu
  const usedTargets = (targetWords || []).filter((tw) => {
    const normT = sayTokens(tw).join(' ');
    return normT && sayTokens(text).join(' ').includes(normT);
  });

  return { wc, wpm, pace, fillerTotal, fillerHits, repeats: [...new Set(repeats)].slice(0, 5), suspect, usedTargets };
}
