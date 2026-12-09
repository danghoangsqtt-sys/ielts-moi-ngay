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
  // v1.39: chơi như đồ chơi thật mà vẫn học từ
  sokoban: { name: 'Đẩy đá chữ', em: '🪨', lang: true },
  jenga: { name: 'Rút gỗ', em: '🪵', lang: true },
  lego: { name: 'Lắp ghép câu', em: '🧱', lang: true },
  // v1.43: ô chữ hai từ giao nhau và câu cá chữ
  crossword: { name: 'Ô chữ', em: '🧩', lang: true },
  fishing: { name: 'Câu cá chữ', em: '🎣', lang: true },
};

// Từ và câu tự soạn, dùng khi người học chưa có đủ thẻ
const WORDS = [['river', 'dòng sông'], ['forest', 'khu rừng'], ['bridge', 'cây cầu'], ['market', 'cái chợ'], ['ancient', 'cổ xưa'], ['journey', 'chuyến đi'],
  ['library', 'thư viện'], ['weather', 'thời tiết'], ['healthy', 'khoẻ mạnh'], ['improve', 'cải thiện'], ['traffic', 'giao thông'], ['village', 'ngôi làng'],
  ['careful', 'cẩn thận'], ['borrow', 'mượn'], ['quiet', 'yên tĩnh'], ['island', 'hòn đảo'], ['science', 'khoa học'], ['protect', 'bảo vệ']];
const SENTENCES = [
  ['I usually walk to school in the morning.', 'Tôi thường đi bộ đến trường vào buổi sáng.'],
  ['My brother is reading a book about history.', 'Anh trai tôi đang đọc một cuốn sách về lịch sử.'],
  ['We should protect the forests for the future.', 'Chúng ta nên bảo vệ rừng cho tương lai.'],
  ['She has lived in this city for ten years.', 'Cô ấy đã sống ở thành phố này mười năm.'],
  ['The museum is closed on Mondays.', 'Bảo tàng đóng cửa vào các ngày thứ Hai.'],
  ['Learning English opens many doors.', 'Học tiếng Anh mở ra nhiều cánh cửa.'],
  ['If it rains, we will stay at home.', 'Nếu trời mưa, chúng tôi sẽ ở nhà.'],
  ['Public transport is cheaper than taxis.', 'Phương tiện công cộng rẻ hơn taxi.'],
  ['He was cooking when the phone rang.', 'Anh ấy đang nấu ăn thì điện thoại reo.'],
  ['Many young people work from home now.', 'Bây giờ nhiều người trẻ làm việc ở nhà.'],
  ['The old bridge was built in 1920.', 'Cây cầu cũ được xây năm 1920.'],
  ['Exercise is good for your mind and body.', 'Tập thể dục tốt cho cả tinh thần và cơ thể.'],
];
const wordPairs = (cards, n) => {
  const own = shuffle(cards.filter((c) => /^[a-z]{3,8}$/i.test(c.front || '') && c.back && c.back.length < 24)).map((c) => [c.front.toLowerCase(), c.back]);
  const out = []; const seen = new Set();
  for (const w of [...own, ...shuffle(WORDS)]) { if (seen.has(w[0])) continue; seen.add(w[0]); out.push(w); if (out.length >= n) break; }
  return out;
};
// Màn đẩy đá: # tường, chữ hoa A/B/C là đá chữ, chữ thường a/b/c là ô đích tương ứng, @ là người chơi (đã kiểm tra giải được)
const SOKO = [
  ['#######', '#a A  #', '#  @  #', '#  B b#', '#######'],
  ['########', '#  a   #', '#  A## #', '# @ B b#', '#      #', '########'],
  ['#######', '#a  # #', '# A   #', '## B  #', '#b @  #', '#######'],
];

// Chọn dạng câu đố: chế độ thư giãn bỏ dạng có chữ; không đủ thẻ thì không có Xếp chữ
export function pickPuzzle({ relax = false, cards = [], seed = Math.random() } = {}) {
  const ok = Object.keys(PUZZLES).filter((k) => !(PUZZLES[k].lang && (relax || (k === 'anagram' && !wordOf(cards)))));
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

    // Đẩy đá chữ: đẩy mỗi tảng đá có chữ tiếng Anh vào đúng ô ghi nghĩa tiếng Việt
    if (kind === 'sokoban') {
      const lv = SOKO[ui.level ?? Math.floor(Math.random() * SOKO.length)];
      const W = lv[0].length, H = lv.length;
      const wall = new Set(), goals = {}, boxes = {};
      let px = 0, py = 0;
      lv.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '#') wall.add(`${x},${y}`);
        else if (ch === '@') { px = x; py = y; }
        else if (/[A-C]/.test(ch)) boxes[ch] = [x, y];
        else if (/[a-c]/.test(ch)) goals[ch.toUpperCase()] = [x, y];
      }));
      const ids = Object.keys(boxes), pairs = wordPairs(cards, ids.length);
      const W2 = Object.fromEntries(ids.map((id, i) => [id, pairs[i]]));
      const start = JSON.stringify({ px, py, boxes });
      let moves = 0;
      const boxAt = (x, y) => ids.find((id) => boxes[id][0] === x && boxes[id][1] === y);
      const solved = () => ids.every((id) => boxes[id][0] === goals[id][0] && boxes[id][1] === goals[id][1]);
      const draw = () => {
        let cells = '';
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const k = `${x},${y}`, b = boxAt(x, y), g = ids.find((id) => goals[id][0] === x && goals[id][1] === y);
          const cls = wall.has(k) ? 'w' : b ? `b ${goals[b][0] === x && goals[b][1] === y ? 'on' : ''}` : x === px && y === py ? 'p' : g ? 'g' : '';
          cells += `<span class="${cls}">${b ? esc(W2[b][0]) : x === px && y === py ? '🧑' : g ? esc(W2[g][1]) : ''}</span>`;
        }
        frame(`<div class="k">Đẩy mỗi tảng đá chữ tiếng Anh vào ô ghi nghĩa của nó · ${moves} bước</div>
          <div class="w3d-soko" style="--w:${W}">${cells}</div>
          <div class="w3d-pad"><button data-mv="0,-1">⬆️</button><button data-mv="-1,0">⬅️</button><button data-mv="0,1">⬇️</button><button data-mv="1,0">➡️</button></div>`,
          '<button class="w3d-btn" data-pz="reset">↺ Làm lại</button>');
        skipBtn();
        $('[data-pz="reset"]').onclick = () => { const s0 = JSON.parse(start); px = s0.px; py = s0.py; Object.assign(boxes, s0.boxes); moves = 0; draw(); };
        all('[data-mv]').forEach((b) => { b.onclick = () => step(...b.dataset.mv.split(',').map(Number)); });
      };
      const step = (dx, dy) => {
        const nx = px + dx, ny = py + dy;
        if (wall.has(`${nx},${ny}`)) return ui.sfx?.bad?.();
        const b = boxAt(nx, ny);
        if (b) {
          const bx = nx + dx, by = ny + dy;
          if (wall.has(`${bx},${by}`) || boxAt(bx, by)) return ui.sfx?.bad?.();
          boxes[b] = [bx, by]; ui.sfx?.tap?.();
        }
        px = nx; py = ny; moves++;
        if (solved()) return result(true, `Khớp hết! ${ids.map((id) => `<b>${esc(W2[id][0])}</b> = ${esc(W2[id][1])}`).join(' · ')}`);
        draw();
      };
      return draw();
    }

    // Rút gỗ: tháp 6 tầng, mỗi tầng 3 thanh có chữ; rút đúng thanh mang nghĩa được đọc, rút sai thì tháp rung, rung 3 lần là đổ
    if (kind === 'jenga') {
      const pairs = wordPairs(cards, 15);
      const rows = Array.from({ length: 6 }, (_, r) => [0, 1, 2].map((i) => ({ w: pairs[(r * 3 + i) % pairs.length], out: false })));
      let pulled = 0, wobble = 0, need = ui.hard ? 6 : 5, ask = null;
      const safe = (r, i) => { const left = rows[r].filter((s2, j) => !s2.out && j !== i); return r < rows.length - 1 && (left.length >= 2 || (left.length === 1 && rows[r].indexOf(left[0]) === 1)); };
      const pickAsk = () => { const c = []; rows.forEach((row, r) => row.forEach((s2, i) => { if (!s2.out && safe(r, i)) c.push(s2); })); ask = c.length ? c[Math.floor(Math.random() * c.length)] : null; };
      const draw = (shake = false) => {
        frame(`<div class="k">Rút thanh gỗ mang nghĩa: <b>${esc(ask.w[1])}</b> · đã rút ${pulled}/${need} · rung ${'💥'.repeat(wobble)}${'·'.repeat(3 - wobble)}</div>
          <div class="w3d-jenga ${shake ? 'shake' : ''}">${rows.map((row, r) => `<div class="row ${r % 2 ? 'b' : 'a'}">${row.map((s2, i) => `<button data-j="${r},${i}" class="${s2.out ? 'out' : ''}" ${s2.out || r === rows.length - 1 ? 'disabled' : ''}>${s2.out ? '' : esc(s2.w[0])}</button>`).join('')}</div>`).reverse().join('')}</div>
          <div class="k">Tầng trên cùng không rút được. Tầng nào chỉ còn một thanh ở mép thì tháp đổ.</div>`);
        skipBtn();
        all('[data-j]').forEach((b) => { b.onclick = () => {
          const [r, i] = b.dataset.j.split(',').map(Number), s2 = rows[r][i];
          if (s2 !== ask) { wobble++; ui.sfx?.bad?.(); if (wobble >= 3) return result(false, `Tháp đổ rồi! <b>${esc(ask.w[0])}</b> = ${esc(ask.w[1])}`); return draw(true); }
          if (!safe(r, i)) { s2.out = true; return result(false, 'Rút đúng chữ nhưng tầng đó mất cân bằng, tháp đổ!'); }
          s2.out = true; pulled++; ui.sfx?.tap?.();
          if (pulled >= need) return result(true, `Rút được ${pulled} thanh mà tháp vẫn đứng vững!`);
          pickAsk(); if (!ask) return result(true, 'Không còn thanh nào rút an toàn: bạn thắng!');
          draw();
        }; });
      };
      pickAsk(); return draw();
    }

    // Lắp ghép câu: ghép các viên gạch chữ lên tấm đế theo đúng thứ tự của câu tiếng Anh
    if (kind === 'lego') {
      const [en, vi] = SENTENCES[Math.floor(Math.random() * SENTENCES.length)];
      const words = en.replace(/[.,!?]/g, '').split(' ');
      const COLORS = ['#e5484d', '#3e9bd6', '#f2b630', '#46a758', '#8e6bd8', '#ef7d2d'];
      const bricks = shuffle(words.map((w, i) => ({ w, i, c: COLORS[i % COLORS.length] })));
      let placed = [], tries = ui.hard ? 2 : 3;
      const draw = (bad = -1) => {
        frame(`<div class="k">Ghép câu tiếng Anh nghĩa là: <b>${esc(vi)}</b> · còn ${tries} lần sai</div>
          <div class="w3d-lego base">${placed.map((b) => `<span style="--c:${b.c}">${esc(b.w)}</span>`).join('') || '<em>Tấm đế trống: chạm gạch bên dưới để ghép</em>'}</div>
          <div class="w3d-lego tray">${bricks.map((b, k) => `<button data-l="${k}" style="--c:${b.c}" class="${k === bad ? 'bad' : ''}" ${placed.includes(b) ? 'disabled' : ''}>${esc(b.w)}</button>`).join('')}</div>`,
          '<button class="w3d-btn" data-pz="undo">⌫ Gỡ viên cuối</button>');
        skipBtn();
        $('[data-pz="undo"]').onclick = () => { placed.pop(); draw(); };
        all('[data-l]').forEach((btn) => { btn.onclick = () => {
          const b = bricks[+btn.dataset.l];
          if (b.w.toLowerCase() !== words[placed.length].toLowerCase()) { tries--; ui.sfx?.bad?.(); if (tries <= 0) return result(false, `Câu đúng: <b>${esc(en)}</b>`); return draw(+btn.dataset.l); }
          placed.push(b); ui.sfx?.tap?.();
          if (placed.length === words.length) { ui.say?.(en); return result(true, `Lắp xong: <b>${esc(en)}</b>`); }
          draw();
        }; });
      };
      return draw();
    }

    // Ô chữ: hai từ tiếng Anh giao nhau tại một chữ chung; điền chữ từ kho chữ theo nghĩa tiếng Việt
    if (kind === 'crossword') {
      const pool = wordPairs(cards, 14).filter((p) => /^[a-z]{3,7}$/.test(p[0]));
      let cross = null;
      outer: for (let a = 0; a < pool.length; a++) for (let b = 0; b < pool.length; b++) {
        if (a === b) continue;
        const wa = pool[a][0], wb = pool[b][0];
        for (let i = 0; i < wa.length; i++) for (let j = 0; j < wb.length; j++) if (wa[i] === wb[j]) { cross = { A: pool[a], B: pool[b], ai: i, bj: j }; break outer; }
      }
      if (!cross) return end(null);
      const { A, B, ai, bj } = cross, wa = A[0], wb = B[0];
      const rows = wb.length, cols = wa.length;
      const cells = []; // {r,c,t}
      for (let c = 0; c < cols; c++) cells.push({ r: bj, c, t: wa[c] });
      for (let r = 0; r < rows; r++) if (r !== bj) cells.push({ r, c: ai, t: wb[r] });
      cells.sort((p, q) => p.r - q.r || p.c - q.c);
      const key = (r, c) => `${r},${c}`;
      const cellOf = Object.fromEntries(cells.map((x) => [key(x.r, x.c), x]));
      const DEC = 'etaoinshrdl'.split('');
      const bank = shuffle([...cells.map((x) => x.t), DEC[Math.floor(Math.random() * 11)], DEC[Math.floor(Math.random() * 11)]].map((ch, i) => ({ ch, i, used: false })));
      let fill = {}, tries = ui.hard ? 1 : 2;
      const firstEmpty = () => cells.find((x) => !fill[key(x.r, x.c)]);
      const draw = () => {
        const act = firstEmpty();
        let grid = '';
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = cellOf[key(r, c)];
          if (!x) { grid += '<span class="x"></span>'; continue; }
          const on = act && act.r === r && act.c === c;
          grid += `<span class="o ${on ? 'act' : ''}">${fill[key(r, c)] ? esc(fill[key(r, c)]) : ''}</span>`;
        }
        frame(`<div class="k">Điền hai từ giao nhau · còn ${tries} lần kiểm tra</div>
          <div class="w3d-cross" style="--w:${cols};--h:${rows}">${grid}</div>
          <div class="w3d-crossclue">➡️ <b>${esc(A[1])}</b> &nbsp; ⬇️ <b>${esc(B[1])}</b></div>
          <div class="w3d-pzkeys bank">${bank.map((b, k) => `<button data-b="${k}" ${b.used ? 'disabled' : ''}>${esc(b.ch)}</button>`).join('')}</div>`,
          '<button class="w3d-btn" data-pz="undo">⌫ Xoá</button>');
        skipBtn();
        $('[data-pz="undo"]').onclick = () => { const done = cells.filter((x) => fill[key(x.r, x.c)]); const last = done[done.length - 1]; if (!last) return; const ch = fill[key(last.r, last.c)]; delete fill[key(last.r, last.c)]; const bk = bank.find((b) => b.used && b.ch === ch); if (bk) bk.used = false; draw(); };
        all('[data-b]').forEach((btn) => { btn.onclick = () => {
          const b = bank[+btn.dataset.b], a = firstEmpty(); if (!a || b.used) return;
          fill[key(a.r, a.c)] = b.ch; b.used = true; ui.sfx?.tap?.();
          if (firstEmpty()) return draw();
          if (cells.every((x) => fill[key(x.r, x.c)] === x.t)) { ui.say?.(wa); return result(true, `Đúng! <b>${esc(wa)}</b> = ${esc(A[1])} · <b>${esc(wb)}</b> = ${esc(B[1])}`); }
          tries--;
          if (tries <= 0) return result(false, `Đáp án: <b>${esc(wa)}</b> = ${esc(A[1])} · <b>${esc(wb)}</b> = ${esc(B[1])}`);
          fill = {}; bank.forEach((b2) => (b2.used = false)); ui.sfx?.bad?.(); draw();
        }; });
      };
      return draw();
    }

    // Câu cá chữ: đọc nghĩa tiếng Việt rồi câu đúng con cá mang từ tiếng Anh tương ứng trước khi hết giờ
    if (kind === 'fishing') {
      const pairs = wordPairs(cards, 24).filter((p) => /^[a-z]{3,9}$/.test(p[0]));
      if (pairs.length < 4) return end(null);
      const FISH = ['🐟', '🐠', '🐡', '🦈'];
      const need = ui.hard ? 5 : 4, secs = ui.hard ? 3.2 : 4.4;
      let caught = 0, lives = 2, round = 0;
      const next = () => {
        const r0 = ++round;
        const pool = shuffle(pairs).slice(0, 4), target = pool[Math.floor(Math.random() * pool.length)];
        frame(`<div class="k">🎣 Câu con cá mang nghĩa: <b>${esc(target[1])}</b> · bắt ${caught}/${need} · ${'❤️'.repeat(lives + 1)}</div>
          <div class="w3d-fishbar"><i></i></div>
          <div class="w3d-pond">${pool.map((p, i) => `<button class="fish" data-f="${i}" style="--d:${(Math.random() * 1.6).toFixed(2)}s;--t:${(2.6 + Math.random() * 1.4).toFixed(2)}s;--y:${(Math.random() * 54 - 27) | 0}px">${FISH[i % 4]}<small>${esc(p[0])}</small></button>`).join('')}</div>`);
        skipBtn();
        const bar = $('.w3d-fishbar i'); if (bar) { bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = `width ${secs}s linear`; bar.style.width = '0%'; }
        ui.later(() => { if (round === r0 && !finished) miss('Chậm mất, cá sổng rồi!'); }, secs * 1000);
        all('[data-f]').forEach((b) => { b.onclick = () => {
          if (round !== r0) return; round++;
          const p = pool[+b.dataset.f];
          if (p[0] === target[0]) { caught++; ui.sfx?.ok?.(); if (caught >= need) return result(true, `Giỏi câu! Bắt đủ ${need} con cá chữ.`); return next(); }
          miss(`Nhầm cá rồi: <b>${esc(target[0])}</b> = ${esc(target[1])}`);
        }; });
      };
      const miss = (msg) => { lives--; ui.sfx?.bad?.(); if (lives < 0) return result(false, msg); next(); };
      return next();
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
