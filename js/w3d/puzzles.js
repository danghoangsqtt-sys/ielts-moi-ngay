// Câu đố nhẹ nhàng cho Thế giới 3D: mở hòm, thoát chó rượt, cửa hang.
// Không phải bài kiểm tra: ngắn, nhiều dạng, chơi cho vui. Chỉ "Xếp chữ" dùng từ người học đã có.
// Mỗi câu đố vẽ vào bảng dưới (sheet) và trả về Promise: true (giải được), false (thua), null (bỏ qua).
import { esc, shuffle } from '../utils.js';

const RUNES = [
  { em: '🔥', c: '#f0703c' },
  { em: '💧', c: '#3c9ae0' },
  { em: '🌿', c: '#4caf6a' },
  { em: '⚡', c: '#e0b43c' },
];
const PAIR_EMOJI = ['🍎', '📘', '🎧', '🦉', '⭐', '🗝️', '🌙', '🍀'];
const DIAL = ['☀️', '🌙', '⭐', '☁️'];

export const PUZZLES = {
  anagram: { name: 'Xếp chữ', em: '🔤', lang: true },
  memory: { name: 'Nhớ thứ tự rune', em: '🔮' },
  pairs: { name: 'Lật cặp hình', em: '🃏' },
  dials: { name: 'Xoay khoá', em: '🔒' },
};

// Chọn dạng câu đố: chế độ thư giãn bỏ dạng có chữ; không đủ thẻ thì không có Xếp chữ
export function pickPuzzle({ relax = false, cards = [], seed = Math.random() } = {}) {
  const ok = Object.keys(PUZZLES).filter((k) => !(PUZZLES[k].lang && (relax || !wordOf(cards))));
  return ok[Math.floor(seed * ok.length) % ok.length];
}
function wordOf(cards) {
  const c = shuffle(cards.filter((x) => /^[a-z]{4,8}$/i.test(x.front || '')))[0];
  return c || null;
}

// ui: { open(html), sheet, later(fn, ms), sfx, title, hard }
export function runPuzzle(kind, ui, cards = []) {
  return new Promise((done) => {
    let finished = false;
    const end = (v) => { if (finished) return; finished = true; ui.sfx?.[v ? 'ok' : v === false ? 'bad' : 'tap']?.(); done(v); };
    const P = PUZZLES[kind];
    const frame = (body, foot = '') => ui.open(`<div class="w3d-pz"><div class="t">${P.em} ${esc(ui.title || P.name)}</div>${body}
      <div class="w3d-row">${foot}<button class="w3d-btn" data-pz="skip">Bỏ qua</button></div></div>`);
    const $ = (s) => ui.sheet.querySelector(s);
    const all = (s) => [...ui.sheet.querySelectorAll(s)];
    const skipBtn = () => $('[data-pz="skip"]')?.addEventListener('click', () => end(null));
    const result = (ok, msg) => {
      frame(`<div class="w3d-pzres ${ok ? 'ok' : 'no'}">${ok ? '✨' : '💥'} ${msg}</div>`);
      $('[data-pz="skip"]').textContent = 'Tiếp';
      $('[data-pz="skip"]').onclick = () => end(ok);
      ui.later(() => end(ok), ok ? 1400 : 1700);
    };

    if (kind === 'anagram') {
      const c = wordOf(cards);
      if (!c) return end(null);
      const word = c.front.toLowerCase();
      let letters = shuffle(word.split('').map((ch, i) => ({ ch, i })));
      if (letters.map((l) => l.ch).join('') === word) letters = letters.reverse();
      let picked = [], tries = ui.hard ? 1 : 2;
      const draw = () => {
        frame(`<div class="k">Xếp lại thành từ nghĩa là <b>${esc(c.back)}</b></div>
          <div class="w3d-pzword">${word.split('').map((_, i) => `<span>${picked[i] ? esc(picked[i].ch) : ''}</span>`).join('')}</div>
          <div class="w3d-pzkeys">${letters.map((l, k) => `<button data-k="${k}" ${picked.includes(l) ? 'disabled' : ''}>${esc(l.ch)}</button>`).join('')}</div>
          <div class="k">Còn ${tries} lượt thử</div>`, '<button class="w3d-btn" data-pz="undo">⌫ Xoá</button>');
        skipBtn();
        $('[data-pz="undo"]').onclick = () => { picked.pop(); draw(); };
        all('[data-k]').forEach((b) => { b.onclick = () => {
          picked.push(letters[+b.dataset.k]); ui.sfx?.tap?.();
          if (picked.length < word.length) return draw();
          if (picked.map((l) => l.ch).join('') === word) return result(true, `Đúng rồi: <b>${esc(c.front)}</b> = ${esc(c.back)}`);
          tries--; picked = [];
          if (tries <= 0) return result(false, `Từ đúng là <b>${esc(c.front)}</b>`);
          ui.sfx?.bad?.(); draw();
        }; });
      };
      return draw();
    }

    if (kind === 'memory') {
      const n = ui.hard ? 5 : 3 + (Math.random() < 0.5 ? 1 : 0);
      const seq = Array.from({ length: n }, () => Math.floor(Math.random() * 4));
      let at = 0, showing = true, replays = 1;
      const draw = (lit = -1) => {
        frame(`<div class="k">${showing ? 'Nhớ thứ tự các rune sáng lên…' : `Chạm lại theo đúng thứ tự (${at}/${n})`}</div>
          <div class="w3d-pzrunes">${RUNES.map((r, i) => `<button data-r="${i}" style="--c:${r.c}" class="${lit === i ? 'lit' : ''}" ${showing ? 'disabled' : ''}>${r.em}</button>`).join('')}</div>`,
          !showing && replays ? '<button class="w3d-btn" data-pz="again">👁️ Xem lại</button>' : '');
        skipBtn();
        $('[data-pz="again"]')?.addEventListener('click', () => { replays--; at = 0; play(); });
        all('[data-r]').forEach((b) => { b.onclick = () => {
          const r = +b.dataset.r;
          b.classList.add('lit'); ui.later(() => b.classList.remove('lit'), 180);
          if (r !== seq[at]) return result(false, 'Sai thứ tự rồi!');
          at++; ui.sfx?.tap?.();
          if (at >= n) return result(true, 'Các rune cùng sáng rực!');
          draw();
        }; });
      };
      const play = () => {
        showing = true; draw();
        seq.forEach((r, i) => { ui.later(() => draw(r), 500 + i * 650); ui.later(() => draw(), 500 + i * 650 + 420); });
        ui.later(() => { showing = false; draw(); }, 500 + n * 650);
      };
      return play();
    }

    if (kind === 'pairs') {
      const k = ui.hard ? 6 : 4;
      const tiles = shuffle([...shuffle(PAIR_EMOJI).slice(0, k)].flatMap((e) => [e, e])).map((e) => ({ e, open: false, done: false }));
      let moves = ui.hard ? 10 : 9, first = null, lock = false;
      const draw = () => {
        frame(`<div class="k">Lật hai ô giống nhau · còn <b>${moves}</b> lượt</div>
          <div class="w3d-pzgrid ${k > 4 ? 'w4' : ''}">${tiles.map((t, i) => `<button data-t="${i}" class="${t.done ? 'done' : t.open ? 'open' : ''}">${t.open || t.done ? t.e : '❔'}</button>`).join('')}</div>`);
        skipBtn();
        all('[data-t]').forEach((b) => { b.onclick = () => {
          const t = tiles[+b.dataset.t]; if (lock || t.open || t.done) return;
          t.open = true; ui.sfx?.tap?.();
          if (!first) { first = t; return draw(); }
          moves--;
          if (first.e === t.e) { first.done = t.done = true; first = null; if (tiles.every((x) => x.done)) return result(true, 'Tìm đủ các cặp!'); return draw(); }
          lock = true; draw();
          ui.later(() => { first.open = t.open = false; first = null; lock = false; if (moves <= 0) return result(false, 'Hết lượt lật rồi!'); draw(); }, 650);
        }; });
      };
      return draw();
    }

    // dials: chạm một vòng thì nó xoay, và vòng bên phải cũng xoay theo (khoá liên động)
    const nD = ui.hard ? 4 : 3;
    const target = Array.from({ length: nD }, () => Math.floor(Math.random() * 4));
    const cur = target.slice();
    for (let i = 0; i < nD + 2; i++) { const j = Math.floor(Math.random() * nD); for (const q of [j, j + 1]) if (q < nD) cur[q] = (cur[q] + 3) % 4; }
    if (cur.every((v, i) => v === target[i])) cur[0] = (cur[0] + 1) % 4;
    let moves = ui.hard ? 10 : 12;
    const draw = () => {
      frame(`<div class="k">Xoay cho khớp hình khắc trên nắp · chạm một vòng thì vòng bên phải cũng xoay · còn <b>${moves}</b> lượt</div>
        <div class="w3d-pzdial goal">${target.map((v) => `<span>${DIAL[v]}</span>`).join('')}</div>
        <div class="w3d-pzdial">${cur.map((v, i) => `<button data-d="${i}">${DIAL[v]}</button>`).join('')}</div>`);
      skipBtn();
      all('[data-d]').forEach((b) => { b.onclick = () => {
        const i = +b.dataset.d; ui.sfx?.tap?.();
        for (const q of [i, i + 1]) if (q < nD) cur[q] = (cur[q] + 1) % 4;
        moves--;
        if (cur.every((v, j) => v === target[j])) return result(true, 'Cạch! Khoá đã mở.');
        if (moves <= 0) return result(false, 'Khoá kẹt mất rồi!');
        draw();
      }; });
    };
    draw();
  });
}
