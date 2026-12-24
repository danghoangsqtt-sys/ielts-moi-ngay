// Thẻ từ vựng chuyên sâu 4 tầng (v1.46.0 · Deep Vocab Schema v2):
// ① Nghĩa + IPA + Nghe thường/chậm 0.75x + Video YouGlish + Luyện phát âm micro tại chỗ
// ② Giải thích sắc thái, cách dùng, ứng dụng IELTS & lỗi hay nhầm
// ③ 1–2 câu ngữ cảnh tô đậm từ khóa (hoặc che ••• ở chế độ gợi nhớ chủ động)
// ④ Cụm Collocation đi kèm + Đồng nghĩa · Trái nghĩa · Họ từ
import { POS_VI, REGISTER_LABEL } from './balance.js';
import { esc, norm, toast } from './utils.js';
import { speak, SR, recognize } from './speech.js';
import { formatPosBadge, morphologyCardHTML } from './morphology.js';

const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function posLabelOf(c) {
  const badge = formatPosBadge(c.pos, c.posVi, c.type);
  if (badge) return badge;
  if (c.type === 'colloc') return POS_VI.colloc;
  const raw = String(c.pos || '').trim();
  if (!raw) return '';
  if (POS_VI[raw.toLowerCase()]) return POS_VI[raw.toLowerCase()];
  const parts = raw.split(/\s*[,/]\s*/).map((p) => POS_VI[p.toLowerCase()] || p).filter(Boolean);
  return parts.join(' · ');
}

export function registerLabelOf(c) {
  const k = String(c.register || '').toLowerCase();
  return REGISTER_LABEL[k] || '';
}

export function youglishURL(term, accent = 'en-GB') {
  const region = accent === 'en-US' ? 'us' : accent === 'en-AU' ? 'aus' : 'uk';
  return `https://youglish.com/pronounce/${encodeURIComponent(String(term || '').trim())}/english/${region}`;
}

// Tạo biểu thức khớp từ/cụm mục tiêu (kể cả biến thể chia động từ/số nhiều cơ bản)
function termRegex(term) {
  const words = String(term || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const pat = words.map((w) => {
    const clean = w.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
    if (!clean) return '';
    if (clean.length > 4 && /[a-z]$/i.test(clean)) {
      const stem = clean.endsWith('e') || clean.endsWith('y') ? clean.slice(0, -1) : clean;
      return reEsc(stem) + "[a-zA-Z']{0,5}";
    }
    return reEsc(clean) + "(?:s|es|ed|ing|'s)?";
  }).filter(Boolean).join('\\s+');
  return pat ? new RegExp(`\\b(${pat})\\b`, 'gi') : null;
}

export function highlightOrMask(text, term, masked = false) {
  const raw = String(text || '');
  if (!raw) return '';
  const re = termRegex(term);
  if (!re) return esc(raw);
  let out = ''; let last = 0; let m;
  while ((m = re.exec(raw))) {
    out += esc(raw.slice(last, m.index));
    out += masked ? '<mark class="vc-mask">•••</mark>' : `<mark class="vc-hit">${esc(m[0])}</mark>`;
    last = m.index + m[0].length;
    if (!m[0].length) re.lastIndex++;
  }
  return out + esc(raw.slice(last));
}

export function examplesOf(c) {
  if (Array.isArray(c.examples) && c.examples.length) {
    return c.examples.filter((x) => x && x.en);
  }
  return c.example ? [{ en: c.example, vi: c.exampleVi || '' }] : [];
}

export function collocsOf(c, pool = []) {
  const list = [];
  const seen = new Set();
  const push = (phrase, vi = '', ex = '') => {
    const k = norm(phrase);
    if (!k || seen.has(k) || k === norm(c.front)) return;
    seen.add(k);
    list.push({ phrase, vi, ex });
  };
  for (const x of c.collocs || []) push(x.phrase, x.vi, x.ex);
  // Tự liên kết thêm các thẻ collocation có sẵn trong kho chứa từ đang học
  if (c.type === 'vocab' && pool.length) {
    const re = termRegex(c.front);
    if (re) {
      for (const p of pool) {
        if (list.length >= 4) break;
        if (p.type === 'colloc' && re.test(p.front)) {
          re.lastIndex = 0;
          push(p.front, p.back, p.example || '');
        }
        re.lastIndex = 0;
      }
    }
  }
  return list.slice(0, 4);
}

// So khớp phát âm thông minh (trả về { ok, ratio, heard })
function editDist(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export function matchSpeech(target, alts = []) {
  const want = norm(target);
  const wWords = want.split(' ').filter(Boolean);
  let best = { ok: false, ratio: 0, heard: alts[0] || '' };
  for (const raw of alts) {
    const got = norm(raw);
    if (!got) continue;
    if (got === want || got.includes(want)) return { ok: true, ratio: 1, heard: raw };
    if (wWords.length === 1) {
      const dist = editDist(want, got.split(' ')[0] || got);
      const ratio = Math.max(0, 1 - dist / Math.max(want.length, 1));
      const ok = ratio >= 0.8 || (want.length >= 5 && dist <= 1);
      if (ratio > best.ratio) best = { ok, ratio, heard: raw };
    } else {
      const gSet = new Set(got.split(' ').filter(Boolean));
      let hit = 0;
      for (const w of wWords) {
        if (gSet.has(w) || [...gSet].some((g) => w.length >= 4 && editDist(w, g) <= 1)) hit++;
      }
      const ratio = hit / wWords.length;
      if (ratio > best.ratio) best = { ok: ratio >= 0.72, ratio, heard: raw };
    }
  }
  return best;
}

export function cardMetaBadgesHTML(c) {
  const posVi = posLabelOf(c);
  const reg = registerLabelOf(c);
  return [
    posVi ? `<span class="vc-badge pos">${esc(posVi)}</span>` : '',
    c.level ? `<span class="vc-badge lv">${esc(c.level)}</span>` : '',
    reg ? `<span class="vc-badge reg">${esc(reg)}</span>` : '',
  ].filter(Boolean).join('');
}

export function cardToolsHTML(c, { accent = 'en-GB', masked = false, showMic = true } = {}) {
  if (c.type === 'grammar') return '';
  const dis = masked ? 'disabled' : '';
  const vidUrl = youglishURL(c.front, accent);
  return `<div class="vc-tools">
    <button type="button" class="vc-tbtn" data-vc-say="${esc(c.front)}" ${dis} title="Nghe phát âm chuẩn (phím A)">🔊 Nghe chuẩn</button>
    <button type="button" class="vc-tbtn" data-vc-slow="${esc(c.front)}" ${dis} title="Nghe đọc chậm 0.75x (phím S)">🐢 Nghe chậm</button>
    ${showMic && SR ? `<button type="button" class="vc-tbtn mic" data-vc-mic="${esc(c.front)}" data-vc-kind="word" ${dis} title="Đọc thử từ này bằng micro">🎙️ Đọc thử</button>` : ''}
    ${masked
      ? '<span class="vc-tbtn dis" title="Mở đáp án để xem video bản xứ">🎬 Xem bản xứ</span>'
      : `<a class="vc-tbtn" href="${vidUrl}" target="_blank" rel="noopener noreferrer" title="Xem video người bản xứ nói từ này trên YouGlish">🎬 Xem bản xứ</a>`}
  </div>`;
}

export function deepCardSectionsHTML(c, { pool = [], masked = false, compact = false } = {}) {
  const exs = examplesOf(c);
  const cols = collocsOf(c, pool);
  const syns = c.synonyms || [];
  const ants = c.antonyms || [];
  const fam = c.family || [];

  const usageText = c.usage || c.explain || c.note || '';
  const usageBlock = (usageText || c.ieltsUse || c.pitfall)
    ? `<div class="vc-sec vc-usage">
        <div class="vc-sh">💡 Giải thích & Cách dùng</div>
        ${usageText ? `<div class="vc-txt">${highlightOrMask(usageText, c.front, masked)}</div>` : ''}
        ${c.ieltsUse ? `<div class="vc-ielts"><b>🎯 Ứng dụng IELTS:</b> ${highlightOrMask(c.ieltsUse, c.front, masked)}</div>` : ''}
        ${c.pitfall ? `<div class="vc-pit"><b>⚠️ Lưu ý hay nhầm:</b> ${highlightOrMask(c.pitfall, c.front, masked)}</div>` : ''}
      </div>`
    : '';

  const exBlock = exs.length
    ? `<div class="vc-sec">
        <div class="vc-sh">📖 Ngữ cảnh sử dụng</div>
        <div class="vc-exlist">${exs.slice(0, compact ? 2 : 3).map((x, idx) => `
          <div class="vc-excard">
            <div class="vc-exhead">
              <span class="vc-num">0${idx + 1}</span>
              <div class="vc-exacts">
                ${masked ? '' : `<button type="button" class="vc-mini" data-vc-say="${esc(x.en)}" title="Nghe câu ví dụ">🔊 Nghe</button>
                <button type="button" class="vc-mini" data-vc-slow="${esc(x.en)}" title="Nghe chậm 0.75x">🐢 Chậm</button>
                ${SR ? `<button type="button" class="vc-mini" data-vc-mic="${esc(x.en)}" data-vc-kind="sent" title="Đọc theo câu này để luyện nói">🎙️ Đọc theo</button>` : ''}`}
              </div>
            </div>
            <div class="vc-exen">${highlightOrMask(x.en, c.front, masked)}</div>
            ${x.vi ? `<div class="vc-exvi">${esc(x.vi)}</div>` : ''}
          </div>`).join('')}</div>
      </div>`
    : '';

  const colBlock = (!masked && (cols.length || syns.length || ants.length || fam.length))
    ? `<div class="vc-sec">
        <div class="vc-sh">🔗 Collocation & Paraphrase</div>
        ${cols.length ? `<div class="vc-cols">${cols.map((x) => `
          <div class="vc-colrow">
            <button type="button" class="vc-colp" data-vc-say="${esc(x.phrase)}">🔊 ${esc(x.phrase)}</button>
            ${x.vi ? `<span class="muted small">${esc(x.vi)}</span>` : ''}
          </div>`).join('')}</div>` : ''}
        ${syns.length ? `<div class="vc-chipline"><span class="vc-clab">≈ Đồng nghĩa:</span>${syns.map((w) => `<button type="button" class="vc-wchip syn" data-vc-say="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}
        ${ants.length ? `<div class="vc-chipline"><span class="vc-clab">≠ Trái nghĩa:</span>${ants.map((w) => `<button type="button" class="vc-wchip ant" data-vc-say="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}
        ${fam.length ? `<div class="vc-chipline"><span class="vc-clab">🌱 Họ từ:</span>${fam.map((w) => `<button type="button" class="vc-wchip fam" data-vc-say="${esc(w.replace(/\s*\([^)]*\)/g, ''))}">${esc(w)}</button>`).join('')}</div>` : ''}
      </div>`
    : '';

  const morphBlock = (!masked && c.type !== 'grammar') ? morphologyCardHTML(c) : '';

  return `<div class="vc-mic-out" id="vcMicOut" hidden></div>${morphBlock}${usageBlock}${exBlock}${colBlock}`;
}

export function hintTextOf(term, level = 1) {
  const s = String(term || '').trim();
  const words = s.split(/\s+/);
  return words.map((w) => {
    const show = Math.min(w.length, level);
    return w.slice(0, show) + '•'.repeat(Math.max(0, w.length - show));
  }).join(' ');
}

let activeMic = null;
export function stopInlineMic() {
  try { activeMic?.stop?.(); } catch { }
  activeMic = null;
}

export function bindDeepCard(root, card, { onPronPass } = {}) {
  root.querySelectorAll('[data-vc-say]').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); speak(b.dataset.vcSay); };
  });
  root.querySelectorAll('[data-vc-slow]').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); speak(b.dataset.vcSlow, 0.72); };
  });
  root.querySelectorAll('[data-vc-mic]').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      if (!SR) return toast('Trình duyệt này chưa hỗ trợ nhận diện giọng nói.');
      const out = root.querySelector('#vcMicOut') || root.closest('.item, .card')?.querySelector('#vcMicOut');
      const target = b.dataset.vcMic;
      const isWord = b.dataset.vcKind === 'word';
      if (activeMic) { stopInlineMic(); return; }
      b.classList.add('listening');
      if (out) {
        out.hidden = false;
        out.className = 'vc-mic-out listening';
        out.innerHTML = `🎙️ Đang nghe bạn đọc <b>“${esc(target)}”</b>… <span class="muted small">(bấm lại nút micro để dừng)</span>`;
      }
      try {
        const rec = recognize({ continuous: false });
        activeMic = rec;
        const res = await rec.done;
        activeMic = null;
        b.classList.remove('listening');
        if (res.error === 'not-allowed') {
          if (out) { out.className = 'vc-mic-out warn'; out.innerHTML = '🔒 Trình duyệt chưa cấp quyền micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ → Cho phép Micro rồi thử lại.'; }
          return;
        }
        if (!res.alts?.length) {
          if (out) { out.className = 'vc-mic-out warn'; out.innerHTML = '🔇 Chưa nghe rõ giọng bạn — thử đọc to, rõ âm cuối hơn nhé.'; }
          return;
        }
        const m = matchSpeech(target, res.alts);
        const pct = Math.round(m.ratio * 100);
        if (m.ok) {
          const gained = await onPronPass?.(card, isWord);
          if (out) {
            out.className = 'vc-mic-out ok';
            out.innerHTML = `✅ Chuẩn (${pct}%)! Máy nghe: <b>“${esc(m.heard)}”</b>${gained ? ' · <span class="tag green">+1 EXP Phát âm</span>' : ''}`;
          }
        } else {
          if (out) {
            out.className = 'vc-mic-out warn';
            out.innerHTML = `🔄 Gần đúng (${pct}%) — máy nghe thành <b>“${esc(m.heard)}”</b>. Bấm 🐢 0.75x nghe kỹ trọng âm/âm cuối rồi đọc lại nhé!`;
          }
        }
      } catch {
        activeMic = null;
        b.classList.remove('listening');
        if (out) { out.className = 'vc-mic-out warn'; out.innerHTML = '⚠️ Không mở được micro lúc này. Kiểm tra kết nối và quyền micro.'; }
      }
    };
  });
}
