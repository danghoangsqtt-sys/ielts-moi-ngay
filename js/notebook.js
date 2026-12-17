// v3.21.0: Sổ tay từ vựng. Người học gom từ vào các thư mục tự đặt tên.
// Nguồn từ: tự nhập (form Sổ từ của tôi), kho hệ thống (thẻ đã có trong app: bài học, lộ trình, kho từ tự động), từ điển (offline + online).
// Dữ liệu: meta `nbFolders` = [{ id, name, em, at }]; mỗi thẻ trong sổ có trường `nb` = id thư mục (một thẻ nằm ở một thư mục).
// Không đổi cấu trúc cũ: chỉ thêm trường mới, thẻ cũ không có `nb` thì không thuộc sổ tay. Không cộng EXP, vàng ở đây.
import { all, get, put, putMany, getMeta, setMeta } from './db.js';
import { importLesson, cardId, meter, updateBadge } from './srs.js';
import { esc, norm } from './utils.js';

export const NB_MAIN = 'nb_main';
const EMOJI = ['📒', '📗', '📘', '📙', '📕', '🗂️', '⭐', '🎯', '✍️', '🎧', '🗣️', '📖', '🌱', '💼', '🏫', '🌍', '🔬', '🏥', '💡', '🔥'];

export async function getFolders() {
  let f = await getMeta('nbFolders', null);
  if (!Array.isArray(f) || !f.length) { f = [{ id: NB_MAIN, name: 'Chung', em: '📒', at: Date.now() }]; await setMeta('nbFolders', f); }
  return f;
}
const saveFolders = (f) => setMeta('nbFolders', f);
export async function createFolder(name, em = '📒') {
  const f = await getFolders();
  const id = 'nb_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  f.push({ id, name: String(name).trim().slice(0, 40) || 'Thư mục mới', em, at: Date.now() });
  await saveFolders(f); return id;
}
/** Bật/tắt "Ưu tiên ôn" (focus): phần Ôn tập đưa các thẻ này lên đầu, cả thẻ đến hạn lẫn thẻ mới. */
export async function setFocus(ids, on) {
  const cs = (await Promise.all(ids.map((id) => get('cards', id)))).filter(Boolean);
  cs.forEach((c) => { if (on) c.focus = 1; else delete c.focus; });
  if (cs.length) await putMany('cards', cs);
  updateBadge();
  return cs.length;
}
/** Đặt thư mục cho nhiều thẻ (lưu vào sổ hoặc chuyển thư mục). fid = null thì bỏ khỏi sổ. */
export async function setFolder(ids, fid) {
  const cs = (await Promise.all(ids.map((id) => get('cards', id)))).filter(Boolean);
  cs.forEach((c) => { if (fid) { c.nb = fid; c.nbAt = c.nbAt || Date.now(); } else { delete c.nb; delete c.nbAt; } });
  if (cs.length) await putMany('cards', cs);
  return cs.length;
}

// ---------- hộp chọn thư mục (dùng chung) ----------
export async function pickFolder({ title = 'Lưu vào thư mục', current = null } = {}) {
  const folders = await getFolders();
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'nb-pick-bg';
    ov.innerHTML = `<div class="nb-pick" role="dialog"><div class="row"><b class="grow">${esc(title)}</b><button class="wp-x" data-x>✕</button></div>
      <div class="nb-pick-list">${folders.map((f) => `<button class="nb-pick-it ${f.id === current ? 'cur' : ''}" data-f="${f.id}" ${f.id === current ? 'disabled' : ''}><span>${f.em}</span><span class="grow">${esc(f.name)}</span>${f.id === current ? '<small class="muted">đang ở đây</small>' : ''}</button>`).join('')}</div>
      <form class="row nb-pick-new" style="gap:6px"><input class="grow" id="nbNew" placeholder="＋ Tên thư mục mới" maxlength="40"><button class="btn">Tạo</button></form></div>`;
    document.body.appendChild(ov);
    const done = (v) => { ov.remove(); resolve(v); };
    ov.onclick = (e) => { if (e.target === ov) done(null); };
    ov.querySelector('[data-x]').onclick = () => done(null);
    ov.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => done(b.dataset.f));
    ov.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const n = ov.querySelector('#nbNew').value.trim(); if (n) done(await createFolder(n)); };
  });
}

// ---------- màn hình ----------
/** ctx: { go, toast, openWordForm(opts), lookup(word), searchDict(q), detailHTML(card, pool), bindDetail(el, card), studyFolder(fid, mode) } */
export async function viewNotebook(el, fid, ctx) {
  const folders = await getFolders();
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  const inNb = cards.filter((c) => c.nb);
  const fOf = (id) => folders.find((f) => f.id === id);
  // thẻ thuộc thư mục đã xoá: đưa về Chung
  const orphans = inNb.filter((c) => !fOf(c.nb));
  if (orphans.length) { orphans.forEach((c) => (c.nb = NB_MAIN)); await putMany('cards', orphans); }

  if (!fid) return home();
  const F = fOf(fid);
  if (!F) return ctx.go('library', 'nb', 'Sổ tay từ vựng');
  return folder();

  function home() {
    const cnt = (id) => inNb.filter((c) => c.nb === id).length;
    el.innerHTML = `<div class="callout blue"><div class="ci">📒</div><div class="grow small">Gom từ bạn muốn nhớ vào thư mục riêng. Thêm từ bằng cách <b>tự nhập</b>, chọn từ <b>kho hệ thống</b> hoặc tra <b>từ điển</b>. Từ trong sổ cũng vào hàng ôn tập như thẻ khác.</div></div>
      <div class="nb-sum small muted">${inNb.length} từ · ${folders.length} thư mục${inNb.some((c) => c.focus) ? ` · 🎯 ${inNb.filter((c) => c.focus).length} từ ưu tiên ôn` : ''}</div>
      <div class="nb-folders">${folders.map((f) => `<button class="nb-folder" data-open="${f.id}"><span class="nb-f-em">${f.em}</span><b>${esc(f.name)}</b><small class="muted">${cnt(f.id)} từ${inNb.some((c) => c.nb === f.id && c.focus) ? ` · 🎯 ${inNb.filter((c) => c.nb === f.id && c.focus).length}` : ''}</small></button>`).join('')}
        <button class="nb-folder nb-new" id="nbAddF"><span class="nb-f-em">＋</span><b>Thư mục mới</b><small class="muted">đặt tên tuỳ ý</small></button></div>
      <div class="section">Thêm nhanh</div>
      <div class="nb-src">
        <button class="btn" data-src="type">✍️ Tự nhập</button><button class="btn" data-src="bank">📚 Kho hệ thống</button><button class="btn" data-src="dict">🔍 Từ điển</button>
      </div>`;
    el.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => { const f = fOf(b.dataset.open); ctx.go('library', 'nb:' + f.id, `${f.em} ${f.name}`); });
    el.querySelector('#nbAddF').onclick = () => folderEditor(null);
    el.querySelectorAll('[data-src]').forEach((b) => b.onclick = async () => { const id = await pickFolder({ title: 'Thêm từ vào thư mục nào?' }); if (id) addFrom(b.dataset.src, id); });
  }

  function folder() {
    const list = inNb.filter((c) => c.nb === fid).sort((a, b) => (b.nbAt || 0) - (a.nbAt || 0));
    const q = norm(ctx.state?.nbQ || '');
    const shown = q ? list.filter((c) => norm(c.front + ' ' + c.back).includes(q)) : list;
    const sel = new Set();
    const nFocus = list.filter((c) => c.focus).length, allFocus = list.length && nFocus === list.length;
    el.innerHTML = `<div class="nb-head"><span class="nb-f-em">${F.em}</span><div class="grow"><b>${esc(F.name)}</b><div class="small muted">${list.length} từ${nFocus ? ` · 🎯 ${nFocus} ưu tiên ôn` : ''}</div></div><button class="btn small" id="nbEditF">✏️ Thư mục</button></div>
      ${list.length ? `<div class="callout ${nFocus ? 'yellow' : 'blue'} nb-focus"><div class="ci">🎯</div><div class="grow small">${nFocus ? `<b>${nFocus} từ ưu tiên ôn</b>: phần Ôn tập cho các từ này lên đầu (từ đến hạn và từ mới học trước; từ sắp đến hạn trong 2 ngày được ôn sớm).` : 'Đánh dấu <b>🎯 Ưu tiên ôn</b> cho từ cần tập trung: phần Ôn tập sẽ cho chúng lên đầu.'}</div><button class="btn small" id="nbFocusAll">${allFocus ? 'Bỏ ưu tiên cả thư mục' : '🎯 Ưu tiên cả thư mục'}</button></div>` : ''}
      <div class="nb-src"><button class="btn primary" data-src="type">✍️ Tự nhập</button><button class="btn" data-src="bank">📚 Kho hệ thống</button><button class="btn" data-src="dict">🔍 Từ điển</button></div>
      ${list.length ? `<div class="row nb-study" style="gap:6px"><button class="btn small" data-study="flash">🃏 Học thẻ</button><button class="btn small" data-study="quiz">✏️ Bài tập</button><button class="btn small" data-study="dict">🎧 Nghe viết</button></div>
      <input type="search" id="nbQ" placeholder="Tìm trong thư mục…" value="${esc(ctx.state?.nbQ || '')}">` : ''}
      <div class="list nb-list">${shown.map((c) => `<details class="item nb-it" data-cid="${esc(c.id)}"><summary class="row" style="flex-wrap:nowrap"><input type="checkbox" class="nb-ck" data-ck="${esc(c.id)}" aria-label="Chọn"><span class="grow">${c.focus ? '🎯 ' : ''}<b>${esc(c.front)}</b> ${c.pos ? `<span class="tag">${esc(c.pos)}</span>` : ''} <span class="muted">${esc(c.back)}</span></span>${meter(c)}</summary>
        <div class="nb-body"></div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn small ${c.focus ? 'on' : ''}" data-fo="${esc(c.id)}">${c.focus ? '✓ Đang ưu tiên ôn' : '🎯 Ưu tiên ôn'}</button><button class="btn small" data-edit="${esc(c.id)}">✏️ Sửa</button><button class="btn small" data-mv="${esc(c.id)}">📂 Chuyển thư mục</button><button class="btn small" data-rm="${esc(c.id)}">Bỏ khỏi sổ</button></div></details>`).join('') || `<p class="muted">${list.length ? 'Không có từ khớp.' : 'Thư mục còn trống. Thêm từ bằng một trong ba nút ở trên.'}</p>`}</div>
      <div class="nb-bar" id="nbBar" hidden><span class="grow" id="nbN"></span><button class="btn small" id="nbFo">🎯 Ưu tiên</button><button class="btn small" id="nbMv">📂 Chuyển</button><button class="btn small" id="nbRm">Bỏ khỏi sổ</button></div>`;
    const $ = (s) => el.querySelector(s);
    const bar = () => { $('#nbBar').hidden = !sel.size; $('#nbN').textContent = `Đã chọn ${sel.size} từ`; };
    el.querySelectorAll('[data-ck]').forEach((ck) => {
      ck.onclick = (e) => e.stopPropagation();
      ck.onchange = () => { ck.checked ? sel.add(ck.dataset.ck) : sel.delete(ck.dataset.ck); bar(); };
    });
    el.querySelectorAll('.nb-it').forEach((det) => det.addEventListener('toggle', () => {
      const body = det.querySelector('.nb-body');
      if (det.open && !body.dataset.ok) { const c = list.find((x) => x.id === det.dataset.cid); body.innerHTML = ctx.detailHTML(c, cards); ctx.bindDetail(det, c); body.dataset.ok = 1; }
    }));
    const move = async (ids) => {
      const to = await pickFolder({ title: `Chuyển ${ids.length} từ tới`, current: fid }); if (!to) return;
      await setFolder(ids, to); ctx.toast(`Đã chuyển ${ids.length} từ tới ${(await getFolders()).find((f) => f.id === to)?.name || ''}`); viewNotebook(el, fid, ctx);
    };
    const remove = async (ids) => {
      if (!confirm(`Bỏ ${ids.length} từ khỏi sổ tay? Thẻ vẫn còn trong Kho bài và tiến độ ôn giữ nguyên.`)) return;
      await setFolder(ids, null); ctx.toast('Đã bỏ khỏi sổ tay'); viewNotebook(el, fid, ctx);
    };
    $('#nbMv').onclick = () => move([...sel]);
    const focus = async (ids, on) => { await setFocus(ids, on); ctx.toast(on ? `🎯 ${ids.length} từ sẽ được ôn trước` : 'Đã bỏ ưu tiên ôn'); viewNotebook(el, fid, ctx); };
    $('#nbFo').onclick = () => { const ids = [...sel]; focus(ids, !ids.every((id) => list.find((c) => c.id === id)?.focus)); };
    el.querySelectorAll('[data-fo]').forEach((b) => b.onclick = () => focus([b.dataset.fo], !list.find((c) => c.id === b.dataset.fo)?.focus));
    $('#nbFocusAll')?.addEventListener('click', () => focus(list.map((c) => c.id), !allFocus));
    $('#nbRm').onclick = () => remove([...sel]);
    el.querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => move([b.dataset.mv]));
    el.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => remove([b.dataset.rm]));
    el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = async () => { const c = await get('cards', b.dataset.edit); if (c) ctx.openWordForm({ card: c, folder: fid, onSaved: () => viewNotebook(el, fid, ctx) }); });
    el.querySelectorAll('[data-src]').forEach((b) => b.onclick = () => addFrom(b.dataset.src, fid));
    el.querySelectorAll('[data-study]').forEach((b) => b.onclick = () => ctx.studyFolder(fid, b.dataset.study));
    $('#nbEditF').onclick = () => folderEditor(F);
    const qi = $('#nbQ');
    if (qi) qi.oninput = () => { ctx.state.nbQ = qi.value; clearTimeout(folder._t); folder._t = setTimeout(async () => { await viewNotebook(el, fid, ctx); const i = el.querySelector('#nbQ'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }, 250); };
  }

  // Tạo / đổi tên / xoá thư mục
  function folderEditor(f) {
    const ov = document.createElement('div');
    ov.className = 'nb-pick-bg';
    let em = f?.em || '📒';
    ov.innerHTML = `<form class="nb-pick"><div class="row"><b class="grow">${f ? 'Sửa thư mục' : 'Thư mục mới'}</b><button type="button" class="wp-x" data-x>✕</button></div>
      <input id="nbFN" maxlength="40" placeholder="Ví dụ: Chủ đề Môi trường" value="${esc(f?.name || '')}">
      <div class="nb-ems">${EMOJI.map((e) => `<button type="button" data-em="${e}" class="${e === em ? 'on' : ''}">${e}</button>`).join('')}</div>
      <div class="row" style="gap:8px">${f && f.id !== NB_MAIN ? '<button type="button" class="btn danger" id="nbDelF">Xoá thư mục</button>' : ''}<button class="btn primary grow">${f ? 'Lưu' : 'Tạo thư mục'}</button></div></form>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) close(); };
    ov.querySelector('[data-x]').onclick = close;
    setTimeout(() => ov.querySelector('#nbFN').focus(), 50);
    ov.querySelectorAll('[data-em]').forEach((b) => b.onclick = () => { em = b.dataset.em; ov.querySelectorAll('[data-em]').forEach((x) => x.classList.toggle('on', x === b)); });
    ov.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const name = ov.querySelector('#nbFN').value.trim(); if (!name) return ov.querySelector('#nbFN').focus();
      if (f) { const all_ = await getFolders(); const x = all_.find((y) => y.id === f.id); x.name = name; x.em = em; await saveFolders(all_); close(); ctx.go('library', 'nb:' + f.id, `${em} ${name}`); }
      else { const id = await createFolder(name, em); close(); ctx.toast('Đã tạo thư mục'); ctx.go('library', 'nb:' + id, `${em} ${name}`); }
    };
    ov.querySelector('#nbDelF')?.addEventListener('click', async () => {
      const n = inNb.filter((c) => c.nb === f.id);
      if (!confirm(`Xoá thư mục "${f.name}"? ${n.length ? `${n.length} từ trong đó sẽ chuyển về thư mục Chung.` : ''}`)) return;
      if (n.length) await setFolder(n.map((c) => c.id), NB_MAIN);
      await saveFolders((await getFolders()).filter((x) => x.id !== f.id));
      close(); ctx.toast('Đã xoá thư mục'); ctx.go('library', 'nb', 'Sổ tay từ vựng');
    });
  }

  // Thêm từ từ một nguồn vào thư mục `to`
  function addFrom(src, to) {
    const refresh = () => viewNotebook(el, fid || null, ctx);
    if (src === 'type') return ctx.openWordForm({ folder: to, onSaved: refresh });
    const ov = document.createElement('div');
    ov.className = 'wp-overlay wf-overlay';
    const isBank = src === 'bank';
    ov.innerHTML = `<div class="wp-shell"><div class="wp-top"><b>${isBank ? '📚 Chọn từ kho hệ thống' : '🔍 Thêm từ từ điển'}</b><button class="wp-x" data-x>✕</button></div>
      <div class="small muted">${isBank ? 'Từ đã có trong app: bài học, lộ trình, kho từ tự động. Chọn rồi bấm Lưu.' : 'Tra 16.000+ từ offline, không có thì tra mạng. Gõ tiếng Anh hoặc tiếng Việt.'}</div>
      <input type="search" id="nbS" placeholder="${isBank ? 'Tìm từ, nghĩa hoặc tên bài…' : 'Ví dụ: sustainable, ô nhiễm'}" autocapitalize="off" spellcheck="false">
      ${isBank ? '<div class="chips" id="nbT"><button class="chip on" data-t="">Tất cả</button><button class="chip" data-t="vocab">Từ vựng</button><button class="chip" data-t="colloc">Collocation</button></div>' : ''}
      <div class="list nb-res" id="nbR"></div>
      <div class="nb-bar" id="nbSave" hidden><span class="grow" id="nbSN"></span><button class="btn primary" id="nbSB">Lưu vào thư mục</button></div></div>`;
    document.body.appendChild(ov);
    const $ = (s) => ov.querySelector(s);
    const picked = new Map(); let tf = '';
    const close = () => { ov.remove(); refresh(); };
    $('[data-x]').onclick = close;
    const upd = () => { $('#nbSave').hidden = !picked.size; $('#nbSN').textContent = `Đã chọn ${picked.size}`; };
    const row = (k, front, pos, back, sub, already) => `<label class="item row nb-r" style="flex-wrap:nowrap;gap:8px"><input type="checkbox" data-k="${esc(k)}" ${picked.has(k) ? 'checked' : ''} ${already ? 'disabled' : ''}><span class="grow"><b>${esc(front)}</b> ${pos ? `<span class="tag">${esc(pos)}</span>` : ''} <span class="muted">${esc(back)}</span>${sub ? `<div class="small muted">${sub}</div>` : ''}</span></label>`;
    let pool = [], seq = 0;
    // v3.22.1: chỉ tra mạng khi người học bấm Enter hoặc nút Tra mạng (trước đây mỗi lần gõ phím đều gọi mạng:
    // kết quả cũ về muộn ghi đè kết quả mới, và cụm gõ dở như "…abov" bị lưu vào bộ đệm). `seq` bỏ kết quả đã cũ.
    const render = async (online = false) => {
      const my = ++seq;
      const q = $('#nbS').value.trim(), qn = norm(q);
      if (isBank) {
        pool = cards.filter((c) => (!tf || c.type === tf) && (!qn || norm(c.front + ' ' + c.back + ' ' + c.lesson).includes(qn))).sort((a, b) => a.front.localeCompare(b.front)).slice(0, 80);
        $('#nbR').innerHTML = pool.map((c) => row(c.id, c.front, c.pos, c.back, `${esc(c.lesson)}${c.nb ? ` · đang ở 📒 ${esc(fOf(c.nb)?.name || '')}` : ''}`, c.nb === to)).join('') || '<p class="muted">Không có từ khớp.</p>';
      } else {
        if (q.length < 2) { $('#nbR').innerHTML = '<p class="muted small">Gõ ít nhất 2 chữ.</p>'; return; }
        const hits = await ctx.searchDict(q);
        if (my !== seq) return;
        let res = hits;
        if (!res.length && online) {
          $('#nbR').innerHTML = '<p class="muted small">⏳ Đang tra mạng…</p>';
          const r = await ctx.lookup(q).catch(() => null);
          if (my !== seq) return;
          res = r?.entry ? [r.entry] : [];
        }
        if (!res.length && !online) { $('#nbR').innerHTML = `<p class="muted small">Kho offline chưa có "${esc(q)}".</p><button class="btn" id="nbOnline">🌐 Tra mạng "${esc(q)}"</button>`; $('#nbOnline').onclick = () => render(true); return; }
        pool = res;
        $('#nbR').innerHTML = res.map((e, i) => { const t = e.kind === 'c' || e.kind === 'i' ? 'colloc' : 'vocab'; const ex = cards.find((c) => c.id === cardId(t, e.word)); return row('d' + i, e.word, e.pos, e.meaning, [e.ipa, e.level].filter(Boolean).map(esc).join(' · ') + (ex?.nb === to ? ' · đã có trong thư mục' : ''), ex?.nb === to); }).join('') || '<p class="muted">Không tìm thấy. Bạn có thể tự nhập từ này.</p>';
      }
      ov.querySelectorAll('[data-k]').forEach((ck) => ck.onchange = () => { const k = ck.dataset.k; ck.checked ? picked.set(k, isBank ? k : pool[+k.slice(1)]) : picked.delete(k); upd(); });
    };
    let t; $('#nbS').oninput = () => { clearTimeout(t); t = setTimeout(() => render(false), 220); };
    $('#nbS').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); render(!isBank); } };
    ov.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { tf = b.dataset.t; ov.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); render(); });
    $('#nbSB').onclick = async () => {
      $('#nbSB').disabled = true;
      let ids = [];
      if (isBank) ids = [...picked.values()];
      else {
        for (const e of picked.values()) {
          const col = e.kind === 'c' || e.kind === 'i';
          const id = cardId(col ? 'colloc' : 'vocab', e.word);
          if (!(await get('cards', id))) {
            const item = { meaning: e.meaning, ipa: e.ipa || '', example: e.exEn || '', example_vi: e.exVi || '', usage: e.usage || '', level: e.level || '' };
            await importLesson(col ? { lesson: 'Từ điển đã lưu', collocations: [{ ...item, phrase: e.word }] } : { lesson: 'Từ điển đã lưu', vocab: [{ ...item, word: e.word, pos: e.pos || '' }] });
          }
          ids.push(id);
        }
        updateBadge();
      }
      const n = await setFolder(ids, to);
      picked.clear(); upd(); $('#nbSB').disabled = false;
      ctx.toast(`Đã lưu ${n} từ vào ${(await getFolders()).find((f) => f.id === to)?.name || 'thư mục'}`);
      const fresh = await all('cards'); cards.splice(0, cards.length, ...fresh.filter((c) => c.type !== 'grammar'));
      render();
    };
    render(); setTimeout(() => $('#nbS').focus(), 60);
  }
}
