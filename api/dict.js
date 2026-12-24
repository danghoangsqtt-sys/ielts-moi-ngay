// Vercel Serverless Endpoint: Tra cứu Từ điển Anh ↔ Việt trực tuyến miễn phí (không cần API key, không lưu dữ liệu học).
// GET /api/dict?q=<tu_hoac_cum_tu>&dir=auto|en|vi

const HAS_VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const POS_MAP = {
  verb: 'v', noun: 'n', adjective: 'adj', adverb: 'adv',
  preposition: 'prep', conjunction: 'conj', pronoun: 'pron',
  interjection: 'interj', idiom: 'idiom', phrase: 'colloc',
  'động từ': 'v', 'danh từ': 'n', 'tính từ': 'adj', 'trạng từ': 'adv',
  'giới từ': 'prep', 'liên từ': 'conj', 'đại từ': 'pron', 'thán từ': 'interj',
};

async function fetchJson(url, ms = 4200) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function gTranslate(text, sl, tl, withDict = false) {
  const q = encodeURIComponent(text);
  const dt = withDict ? '&dt=t&dt=bd' : '&dt=t';
  const data = await fetchJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}${dt}&q=${q}`);
  if (Array.isArray(data)) {
    const main = Array.isArray(data[0]) ? data[0].map((x) => x?.[0] || '').join('').trim() : '';
    const dict = Array.isArray(data[1]) ? data[1] : [];
    return { main, dict };
  }
  // Fallback MyMemory nếu Google public endpoint bận
  const mm = await fetchJson(`https://api.mymemory.translated.net/get?q=${q}&langpair=${sl}|${tl}`);
  const main = mm?.responseData?.translatedText || '';
  return { main, dict: [] };
}

export default async function handler(req, res) {
  // v3.2.1 (ENH-16): chỉ phục vụ chính app (bỏ CORS '*', chặn trang khác gọi vào, chỉ GET).
  if (String(req.headers?.['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
    return res.status(403).json({ ok: false, error: 'forbidden_origin', entries: [] });
  }
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'method_not_allowed', entries: [] });
  res.setHeader('Cache-Control', 'no-store');

  const rawQ = String(req.query?.q || '').trim().slice(0, 120);
  const dir = String(req.query?.dir || 'auto');
  if (!rawQ) return res.status(400).json({ ok: false, error: 'missing_query', entries: [] });

  try {
    const isViInput = dir === 'vi' || (dir === 'auto' && HAS_VI.test(rawQ));
    let enQuery = rawQ;
    let viFromInput = '';

    if (isViInput) {
      const tr = await gTranslate(rawQ, 'vi', 'en', true);
      enQuery = (tr.main || '').trim();
      viFromInput = rawQ;
      if (!enQuery) return res.status(200).json({ ok: true, query: rawQ, entries: [] });
    }

    const isSingle = !enQuery.includes(' ');
    const [trRes, dictRes] = await Promise.all([
      gTranslate(enQuery, 'en', 'vi', true),
      enQuery.split(/\s+/).length <= 3
        ? fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(enQuery.toLowerCase())}`)
        : Promise.resolve(null),
    ]);

    const entries = [];
    let ipa = '';
    const rawMeanings = [];

    if (Array.isArray(dictRes) && dictRes[0]) {
      const d0 = dictRes[0];
      ipa = d0.phonetic || (d0.phonetics || []).find((p) => p?.text)?.text || '';
      for (const m of d0.meanings || []) {
        const pKey = POS_MAP[String(m.partOfSpeech || '').toLowerCase()] || m.partOfSpeech || '';
        const defs = (m.definitions || []).slice(0, 2);
        for (const df of defs) {
          if (df?.definition) rawMeanings.push({ pos: pKey, def: df.definition, ex: df.example || '' });
        }
      }
    }

    // Lấy bản dịch theo từng từ loại từ Google dict breakdown nếu có
    const viByPos = new Map();
    for (const blk of trRes.dict || []) {
      const p = POS_MAP[String(blk?.[0] || '').toLowerCase()] || String(blk?.[0] || '').toLowerCase();
      const terms = Array.isArray(blk?.[1]) ? blk[1].slice(0, 4).join(', ') : '';
      if (p && terms) viByPos.set(p, terms);
    }

    // Dịch 3 định nghĩa & câu ví dụ đầu sang tiếng Việt song song (1 gói gọn)
    const topDefs = rawMeanings.slice(0, 3);
    const toTranslate = [];
    for (const item of topDefs) {
      toTranslate.push(item.def);
      toTranslate.push(item.ex || '');
    }
    const translated = toTranslate.length
      ? await Promise.all(toTranslate.map((s) => (s ? gTranslate(s, 'en', 'vi', false).then((r) => r.main) : Promise.resolve(''))))
      : [];

    if (topDefs.length) {
      topDefs.forEach((item, idx) => {
        const defVi = translated[idx * 2] || '';
        const exVi = translated[idx * 2 + 1] || '';
        const mean = viByPos.get(item.pos) || viFromInput || trRes.main || defVi;
        entries.push({
          word: enQuery,
          pos: item.pos || (isSingle ? '' : 'colloc'),
          ipa,
          meaning: mean,
          usage: defVi && defVi !== mean ? defVi : item.def,
          exEn: item.ex || '',
          exVi: exVi || '',
          level: '',
          kind: isSingle ? 'w' : 'c',
          online: true,
        });
      });
    } else if (trRes.main || viFromInput) {
      entries.push({
        word: enQuery,
        pos: isSingle ? '' : 'colloc',
        ipa,
        meaning: viFromInput || trRes.main,
        usage: isViInput ? `Tra ngược từ tiếng Việt: “${rawQ}”` : 'Kết quả dịch trực tuyến theo cụm từ',
        exEn: '',
        exVi: '',
        level: '',
        kind: isSingle ? 'w' : 'c',
        online: true,
      });
    }

    // Thêm các từ loại bổ sung từ breakdown nếu chưa xuất hiện
    for (const [p, terms] of viByPos.entries()) {
      if (entries.length >= 5) break;
      if (!entries.some((e) => e.pos === p)) {
        entries.push({
          word: enQuery, pos: p, ipa, meaning: terms,
          usage: '', exEn: '', exVi: '', level: '', kind: isSingle ? 'w' : 'c', online: true,
        });
      }
    }

    if (entries.length > 0) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }
    return res.status(200).json({ ok: true, query: rawQ, enQuery, entries });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: false, query: rawQ, entries: [], error: String(e?.message || 'err') });
  }
}
