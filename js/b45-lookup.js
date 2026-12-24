// Helper tra từ chạm-là-hiện cho toàn bộ khóa học Ôn Tập Trung Band 4–5 (v3.25.0).
// Hàm thuần, an toàn XSS (luôn thoát HTML qua esc()), không tách từ tiếng Việt có dấu,
// không bọc số thuần hay từ nối tiếng Việt không dấu phổ biến trong văn bản song ngữ.
import { esc } from './utils.js';

export const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const VI_ASCII_STOP = new Set([
  'trong', 'khi', 'cho', 'sau', 'hay', 'qua', 'xem', 'xong', 'nghe', 'theo', 'nhau', 'sao', 'bao',
  'nhung', 'ngay', 'sinh', 'khac', 'chung', 'rieng', 'can', 'sai', 'nhanh', 'thay', 'them', 'chia',
  'quen', 'giam', 'tang', 'ghep', 'chon', 'dien', 'chua', 'tranh', 'chinh', 'cang', 'cung', 'dang',
  'khong', 'nhieu', 'tuy', 'nhu', 'thi', 'con', 'anh', 'em', 'nam', 'hai', 'bon', 'bay', 'tam',
  'chin', 'muoi', 'tram', 'nghin', 'trieu', 'buoc', 'cau', 'phan', 'trang', 'muc', 'bai', 'doan',
  'bang', 'hinh', 'diem', 'chang', 'nhom', 'tuan', 'thang', 'phut', 'giay', 'gio', 'mau', 'luu',
  'nhap', 'nop', 'tim', 'hien', 'thu', 'gon', 'xoa', 'sua', 'doc', 'viet', 'noi', 'hoc', 'lam',
  'tot', 'xau', 'nho', 'lon', 'cao', 'thap', 'moi', 'hoa', 'loai', 'cach', 'dung', 'giai', 'thich',
  'hieu', 'biet', 'muon', 'phai', 'nen', 'chac', 'het', 'tung', 'chi', 'ban', 'may', 'day', 'kia',
  'dau', 'van', 'truoc', 'giua', 'duoi', 'tren', 'ngoai', 'cua', 'tu', 'nha', 'nguoi', 'viec', 'nay',
  'hon', 'nhat', 'rat', 'cac', 'vua', 'luc', 'den', 'tai', 'roi', 'moi', 'voi', 'hoac', 'duoc', 'bi',
  'danh', 'nghia', 'gioi', 'menh', 'thuc', 'chuyen', 'nguon', 'tinh', 'dong',
]);

const WORD_RE = /(?<![\p{L}\d])([A-Za-z][A-Za-z'’-]*)(?![\p{L}\d])/gu;
const QUOTED_RE = /("[^"\n]{1,160}"|“[^”\n]{1,160}”|'[^'\n]{2,160}'|‘[^’\n]{2,160}’)/g;
const UPPER_KEEP = new Set(['IELTS', 'TRUE', 'FALSE', 'NOT', 'GIVEN', 'UK', 'USA', 'US', 'AU', 'EU', 'UN']);

function cleanWord(tok) {
  return String(tok || '').replace(/^['’-]+|['’-]+$/g, '');
}

/** Bọc mọi từ tiếng Anh (>= 2 ký tự) trong chuỗi HTML-escaped bằng <span class="tw" data-w="...">. */
export function wrapEnglish(text) {
  const src = String(text ?? '');
  if (!src) return '';
  let out = '';
  let last = 0;
  WORD_RE.lastIndex = 0;
  let m;
  while ((m = WORD_RE.exec(src))) {
    const tok = m[1];
    const clean = cleanWord(tok);
    if (clean.length < 2) continue;
    out += esc(src.slice(last, m.index));
    out += `<span class="tw" data-w="${esc(clean)}">${esc(tok)}</span>`;
    last = m.index + tok.length;
  }
  return out + esc(src.slice(last));
}

function wrapMixedUnquoted(src) {
  if (!src) return '';
  let out = '';
  let last = 0;
  WORD_RE.lastIndex = 0;
  let m;
  while ((m = WORD_RE.exec(src))) {
    const tok = m[1];
    const clean = cleanWord(tok);
    const low = clean.toLowerCase();
    const keepUpper = UPPER_KEEP.has(clean);
    if (!keepUpper && (clean.length < 3 || VI_ASCII_STOP.has(low))) continue;
    out += esc(src.slice(last, m.index));
    out += `<span class="tw" data-w="${esc(clean)}">${esc(tok)}</span>`;
    last = m.index + tok.length;
  }
  return out + esc(src.slice(last));
}

/** Bọc từ tiếng Anh nằm trong giải thích song ngữ Việt–Anh (bọc đủ trong ngoặc kép, lọc từ Việt không dấu bên ngoài). */
export function wrapMixed(text) {
  const src = String(text ?? '');
  if (!src) return '';
  let out = '';
  let last = 0;
  QUOTED_RE.lastIndex = 0;
  let m;
  while ((m = QUOTED_RE.exec(src))) {
    out += wrapMixedUnquoted(src.slice(last, m.index));
    const q = m[1];
    out += esc(q[0]) + wrapEnglish(q.slice(1, -1)) + esc(q[q.length - 1]);
    last = m.index + q.length;
  }
  return out + wrapMixedUnquoted(src.slice(last));
}

/** Tự chọn wrapMixed nếu có dấu tiếng Việt, ngược lại wrapEnglish. */
export function wrapSmart(text) {
  const src = String(text ?? '');
  if (!src) return '';
  return VI_DIACRITIC_RE.test(src) ? wrapMixed(src) : wrapEnglish(src);
}

/** Bọc an toàn text node bên trong các phần tử khớp selector (dùng sau render cho Flashcard 4 tầng). */
export function wrapDomLookup(root, selector) {
  if (!root || !selector || typeof document === 'undefined' || !root.querySelectorAll) return;
  const targets = root.querySelectorAll(selector);
  for (const el of targets) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p || p.closest('button, a, input, textarea, select, .tw, .vp-w, mark')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const html = wrapSmart(node.nodeValue);
      if (!html.includes('class="tw"')) continue;
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      node.parentNode.replaceChild(tpl.content, node);
    }
  }
}
