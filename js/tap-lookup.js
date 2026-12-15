// Tra từ chạm-là-hiện (Phase 28A · v2.2.0): chạm 1 từ trong bài đọc → thẻ nổi nhỏ có nghĩa Việt, IPA,
// nút nghe và nút "Lưu vào thẻ ôn". Tra offline trước, bộ đệm sau, cuối cùng mới gọi mạng.
// Tra từ và lưu thẻ KHÔNG cộng EXP hay vàng.
import { esc, haptic, toast } from './utils.js';
import { tokenize } from './match-core.js';
import { lookupWord, saveEntryToDeck, posLabelVi, isDictLocked } from './dict.js';
import { speak } from './speech.js';
import { emitStudy } from './study-src.js';

/** HTML của 1 đoạn chữ, mỗi từ bọc trong <span class="tw">. */
export function wordsHTML(text) {
  return tokenize(text).map((p) => (p.w ? `<span class="tw" data-w="${esc(p.t)}">${esc(p.t)}</span>` : esc(p.t))).join('');
}

let pop = null;
let popFor = null;
function closePop() {
  pop?.remove(); pop = null;
  popFor?.classList.remove('tw-on'); popFor = null;
  document.removeEventListener('pointerdown', onOutside, true);
  window.removeEventListener('scroll', closePop, true);
  window.removeEventListener('resize', closePop);
}
function onOutside(e) { if (pop && !pop.contains(e.target) && e.target !== popFor) closePop(); }
export { closePop as closeLookup };

function place(anchor) {
  const r = anchor.getBoundingClientRect();
  const w = Math.min(300, window.innerWidth - 16);
  pop.style.width = `${w}px`;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  pop.style.left = `${left}px`;
  const h = pop.offsetHeight;
  const below = r.bottom + 8;
  pop.style.top = `${below + h > window.innerHeight - 8 && r.top - h - 8 > 8 ? r.top - h - 8 : below}px`;
}

/**
 * Mở thẻ tra cho từ `word`, neo dưới phần tử `anchor`.
 * @param {{ lesson?: string }} opt `lesson` là tên bài khi lưu thẻ ôn.
 */
export async function openLookup(anchor, word, opt = {}) {
  closePop();
  if (isDictLocked()) { toast('🔒 Đang khóa từ điển lúc này'); return; }
  popFor = anchor; anchor.classList.add('tw-on');
  pop = document.createElement('div');
  pop.className = 'tl-pop';
  pop.setAttribute('role', 'dialog');
  pop.innerHTML = `<div class="tl-head"><b>${esc(word)}</b><span class="muted small">Đang tra…</span></div>`;
  document.body.appendChild(pop);
  place(anchor);
  setTimeout(() => {
    document.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('scroll', closePop, true);
    window.addEventListener('resize', closePop);
  }, 0);
  const mine = pop;
  let res = null;
  try { res = await lookupWord(word); } catch { res = null; }
  if (pop !== mine) return; // đã đóng hoặc mở từ khác
  emitStudy('lookups', 1, 'dict');
  if (!res) {
    pop.innerHTML = `<div class="tl-head"><b>${esc(word)}</b><button class="tl-x" aria-label="Đóng">✕</button></div>
      <div class="muted small">Chưa có trong từ điển offline${navigator.onLine === false ? ' và máy đang mất mạng' : ''}. Thử mở Từ điển đầy đủ để tra cụm từ.</div>`;
  } else {
    const e = res.entry;
    pop.innerHTML = `<div class="tl-head"><b>${esc(e.word)}</b>${e.ipa ? `<span class="tl-ipa">${esc(e.ipa)}</span>` : ''}<button class="tl-x" aria-label="Đóng">✕</button></div>
      <div class="tl-meta"><span class="tag">${esc(posLabelVi(e.pos, e.kind))}</span>${e.level ? `<span class="tag">${esc(e.level)}</span>` : ''}${res.source === 'online' ? '<span class="tag blue">🌐 tra mạng</span>' : ''}</div>
      <div class="tl-mean">${esc(e.meaning)}</div>
      ${e.exEn ? `<div class="tl-ex">“${esc(e.exEn)}”</div>` : ''}
      <div class="tl-act"><button class="btn tl-say">🔊 Nghe</button><button class="btn primary tl-save">🔖 Lưu vào thẻ ôn</button></div>`;
    pop.querySelector('.tl-say').onclick = () => { haptic(6); speak(e.word); };
    pop.querySelector('.tl-save').onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      const added = await saveEntryToDeck(e, opt.lesson || 'Từ tra khi đọc');
      haptic(12);
      b.textContent = added ? '✓ Đã lưu' : '✓ Đã có trong kho';
      toast(added ? `🔖 Đã lưu “${e.word}” vào thẻ ôn` : `“${e.word}” đã có trong kho ôn`);
    };
  }
  pop.querySelector('.tl-x')?.addEventListener('click', closePop);
  place(anchor);
}

/**
 * Gắn tra từ cho mọi `.tw` trong `root`. `enabled()` cho biết lúc này chạm có nghĩa là tra từ
 * (ví dụ trong game, chỉ khi bật chế độ 🔍 Tra từ).
 */
export function attachTapLookup(root, { enabled = () => true, lesson } = {}) {
  const onClick = (ev) => {
    const t = ev.target.closest?.('.tw');
    if (!t || !root.contains(t) || !enabled()) return;
    ev.stopPropagation();
    haptic(6);
    openLookup(t, t.dataset.w, { lesson });
  };
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('click', onClick); closePop(); };
}
