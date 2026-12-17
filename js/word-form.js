// v3.21.0: Sổ từ của tôi: người học tự thêm hoặc sửa từ vựng và collocation (nghĩa, từ loại, IPA, ví dụ, thông tin kèm theo).
// Lưu qua importLesson nên thẻ mới vào hàng ôn SRS như thẻ nhập từ bài học; sửa thẻ giữ nguyên tiến độ ôn.
// Không cộng EXP, vàng hay chỉ số ở đây: chỉ thêm thẻ.
import { all, get, put, delMany } from './db.js';
import { importLesson, cardId, updateBadge } from './srs.js';
import { esc } from './utils.js';
import { getFolders } from './notebook.js';

export const MY_LESSON = 'Sổ từ của tôi';
const POS_OPTS = [
  ['', 'Chọn từ loại'], ['n', 'Danh từ (n)'], ['v', 'Động từ (v)'], ['adj', 'Tính từ (adj)'], ['adv', 'Trạng từ (adv)'],
  ['prep', 'Giới từ (prep)'], ['conj', 'Liên từ (conj)'], ['pron', 'Đại từ (pron)'], ['det', 'Hạn định từ (det)'],
  ['phr v', 'Cụm động từ (phrasal verb)'], ['idiom', 'Thành ngữ (idiom)'],
];
const COL_OPTS = [
  ['colloc', 'Cụm từ cố định'], ['adj + n', 'Tính từ + danh từ'], ['v + n', 'Động từ + danh từ'], ['n + n', 'Danh từ + danh từ'],
  ['adv + adj', 'Trạng từ + tính từ'], ['v + adv', 'Động từ + trạng từ'], ['v + prep', 'Động từ + giới từ'], ['n + prep', 'Danh từ + giới từ'],
  ['adj + prep', 'Tính từ + giới từ'], ['phr v', 'Cụm động từ'], ['idiom', 'Thành ngữ'],
];
const LEVELS = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const REG = [['', 'Không ghi'], ['neutral', 'Thông dụng'], ['academic', 'Học thuật'], ['formal', 'Trang trọng'], ['informal', 'Giao tiếp']];
const SRS_KEYS = ['due', 'interval', 'ease', 'reps', 'lapses', 'seen', 'last', 'created', 'state', 'step', 'hard', 'order', 'nb', 'nbAt', 'focus'];

const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
const lines = (s) => String(s || '').split(/\n|;/).map((x) => x.trim()).filter(Boolean);
const listOf = (s) => String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
// "phrase | nghĩa | ví dụ" mỗi dòng
const parseCols = (s) => lines(String(s || '').replace(/;/g, '\n')).map((l) => { const [phrase, vi = '', ex = ''] = l.split('|').map((x) => x.trim()); return { phrase, vi, ex }; }).filter((x) => x.phrase);
const colsText = (a) => (a || []).map((x) => [x.phrase, x.vi, x.ex].filter((v, i) => v || i === 0).join(' | ')).join('\n');

/** Mở form thêm/sửa. opts: { card?, type?, word?, lesson?, toast, onSaved(card), lookup?(word) → entry từ điển } */
export async function openWordForm(opts = {}) {
  const old = opts.card || null;
  let type = old?.type || opts.type || 'vocab';
  const folders = await getFolders();
  const curNb = opts.folder ?? old?.nb ?? '';
  const lessons = [...new Set((await all('cards')).filter((c) => c.type !== 'grammar').map((c) => c.lesson))].sort();
  const ex0 = old?.examples?.[0] || { en: old?.example || '', vi: old?.exampleVi || '' };
  const ex1 = old?.examples?.[1] || { en: '', vi: '' };
  const ov = document.createElement('div');
  ov.className = 'wp-overlay wf-overlay';
  ov.innerHTML = `<form class="wp-shell wf" autocomplete="off" novalidate>
    <div class="wp-top"><b class="wf-title">${old ? '✏️ Sửa thẻ' : '➕ Thêm từ của tôi'}</b><button type="button" class="wp-x" data-x aria-label="Đóng">✕</button></div>
    <div class="seg wf-type">${[['vocab', '📘 Từ vựng'], ['colloc', '🔗 Collocation']].map(([k, l]) => `<button type="button" data-t="${k}" class="${k === type ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="wf-sec">
      <label><span data-l="front">${type === 'colloc' ? 'Cụm từ' : 'Từ vựng'} *</span></label>
      <div class="row" style="gap:6px"><input id="wfFront" class="grow" required autocapitalize="off" spellcheck="false" placeholder="${type === 'colloc' ? 'Ví dụ: make a decision' : 'Ví dụ: curriculum'}" value="${esc(old?.front || opts.word || '')}">
      <button type="button" class="btn small" id="wfLook" style="flex:none" title="Điền sẵn từ từ điển">🔍 Điền từ điển</button></div>
      <div class="small muted" id="wfDup"></div>
      <label>Nghĩa tiếng Việt *</label>
      <input id="wfBack" required placeholder="Ví dụ: chương trình học" value="${esc(old?.back || '')}">
      <div class="wf-2">
        <div><label>${type === 'colloc' ? 'Dạng cụm' : 'Từ loại'}</label><select id="wfPos">${type === 'colloc' ? opt(COL_OPTS, old?.pos || 'colloc') : opt(POS_OPTS, old?.pos || '')}</select></div>
        <div><label>Phiên âm IPA</label><input id="wfIpa" spellcheck="false" placeholder="/kəˈrɪkjələm/" value="${esc(old?.ipa || '')}"></div>
      </div>
      <div class="wf-2">
        <div><label>Trình độ</label><select id="wfLv">${opt(LEVELS.map((x) => [x, x || 'Không ghi']), old?.level || '')}</select></div>
        <div><label>Văn phong</label><select id="wfReg">${opt(REG, old?.register || '')}</select></div>
      </div>
    </div>
    <div class="wf-sec">
      <b class="wf-h">Ví dụ</b>
      <input id="wfEx" placeholder="Câu tiếng Anh" value="${esc(ex0.en)}">
      <input id="wfExVi" placeholder="Nghĩa câu ví dụ" value="${esc(ex0.vi)}">
      <input id="wfEx2" placeholder="Câu ví dụ thứ hai (không bắt buộc)" value="${esc(ex1.en)}">
      <input id="wfEx2Vi" placeholder="Nghĩa câu thứ hai" value="${esc(ex1.vi)}">
    </div>
    <details class="toggle wf-sec" ${old && (old.collocs?.length || old.synonyms?.length || old.usage || old.pitfall || old.note) ? 'open' : ''}><summary><b>Thông tin kèm theo</b> <span class="muted small">collocation, đồng nghĩa, cách dùng…</span></summary>
      <label>Collocation đi kèm <span class="muted small">(mỗi dòng: cụm | nghĩa | ví dụ)</span></label>
      <textarea id="wfCols" rows="3" placeholder="national curriculum | chương trình quốc gia&#10;broaden the curriculum | mở rộng chương trình">${esc(colsText(old?.collocs))}</textarea>
      <div class="wf-2">
        <div><label>Đồng nghĩa</label><input id="wfSyn" placeholder="syllabus, programme" value="${esc((old?.synonyms || []).join(', '))}"></div>
        <div><label>Trái nghĩa</label><input id="wfAnt" placeholder="cách nhau bằng dấu phẩy" value="${esc((old?.antonyms || []).join(', '))}"></div>
      </div>
      <label>Họ từ <span class="muted small">(word family)</span></label>
      <input id="wfFam" placeholder="curricular (adj), curricula (n, số nhiều)" value="${esc((old?.family || []).join(', '))}">
      <label>Cách dùng</label>
      <textarea id="wfUse" rows="2" placeholder="Dùng khi nói về nội dung môn học của trường…">${esc(old?.usage || '')}</textarea>
      <label>Dùng trong IELTS</label>
      <input id="wfIelts" placeholder="Writing Task 2 chủ đề giáo dục" value="${esc(old?.ieltsUse || '')}">
      <label>Lỗi hay gặp</label>
      <input id="wfPit" placeholder="Số nhiều là curricula, không phải curriculums (cũng được nhưng ít trang trọng)" value="${esc(old?.pitfall || '')}">
      <label>Ghi chú riêng</label>
      <textarea id="wfNote" rows="2" placeholder="Mẹo nhớ, nơi gặp từ này…">${esc(old?.note || '')}</textarea>
    </details>
    <div class="wf-sec">
      <label>Lưu vào bài</label>
      <input id="wfLesson" list="wfLessons" value="${esc(old?.lesson || opts.lesson || MY_LESSON)}">
      <label>Sổ tay từ vựng</label>
      <select id="wfNb"><option value="">Không lưu vào sổ tay</option>${folders.map((f) => `<option value="${f.id}" ${f.id === curNb ? 'selected' : ''}>${f.em} ${esc(f.name)}</option>`).join('')}</select>
      <datalist id="wfLessons">${[MY_LESSON, ...lessons.filter((l) => l !== MY_LESSON)].map((l) => `<option value="${esc(l)}">`).join('')}</datalist>
    </div>
    <div class="row wf-foot">${old ? '<button type="button" class="btn danger" id="wfDel">Xoá thẻ</button>' : ''}<button type="submit" class="btn primary grow" id="wfSave">${old ? 'Lưu thay đổi' : 'Thêm vào thẻ ôn'}</button></div>
    ${old ? '' : '<label class="small muted wf-more"><input type="checkbox" id="wfAgain" checked> Thêm xong thì mở form trống để thêm từ khác</label>'}
  </form>`;
  document.body.appendChild(ov);
  document.body.classList.add('no-scroll');
  const $ = (s) => ov.querySelector(s);
  const close = () => { ov.remove(); document.body.classList.remove('no-scroll'); };
  ov.querySelector('[data-x]').onclick = close;
  setTimeout(() => (old ? null : $('#wfFront').focus()), 60);

  ov.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
    if (type === b.dataset.t) return;
    type = b.dataset.t;
    ov.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b));
    $('[data-l=front]').textContent = (type === 'colloc' ? 'Cụm từ' : 'Từ vựng') + ' *';
    $('#wfFront').placeholder = type === 'colloc' ? 'Ví dụ: make a decision' : 'Ví dụ: curriculum';
    $('#wfPos').innerHTML = type === 'colloc' ? opt(COL_OPTS, 'colloc') : opt(POS_OPTS, '');
    $('#wfPos').closest('div').querySelector('label').textContent = type === 'colloc' ? 'Dạng cụm' : 'Từ loại';
    dupCheck();
  });

  // Báo trùng: từ đã có trong kho thẻ
  const dupCheck = async () => {
    const f = $('#wfFront').value.trim();
    const id = cardId(type, f);
    const hit = f && id !== old?.id ? await get('cards', id) : null;
    $('#wfDup').innerHTML = hit ? `⚠️ Đã có thẻ này trong bài <b>${esc(hit.lesson)}</b>: lưu sẽ cập nhật thẻ cũ, giữ tiến độ ôn.` : '';
  };
  $('#wfFront').addEventListener('change', dupCheck);
  $('#wfFront').addEventListener('blur', dupCheck);

  // Điền sẵn từ từ điển (không ghi đè ô đã gõ)
  $('#wfLook').onclick = async () => {
    const w = $('#wfFront').value.trim(); if (!w) return opts.toast?.('Gõ từ trước đã');
    $('#wfLook').disabled = true; $('#wfLook').textContent = '⏳';
    try {
      const r = await opts.lookup?.(w);
      const e = r?.entry;
      if (!e) { opts.toast?.('Không tìm thấy trong từ điển, bạn tự điền nhé'); return; }
      const fill = (sel, v) => { if (v && !$(sel).value.trim()) $(sel).value = v; };
      fill('#wfBack', e.meaning); fill('#wfIpa', e.ipa); fill('#wfEx', e.exEn); fill('#wfExVi', e.exVi); fill('#wfUse', e.usage);
      if (e.level && !$('#wfLv').value) $('#wfLv').value = String(e.level).toUpperCase().slice(0, 2);
      if (type === 'vocab' && e.pos && !$('#wfPos').value) {
        const p = String(e.pos).toLowerCase().split(/[\s,/]/)[0].replace(/\.$/, '');
        const map = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv', preposition: 'prep', conjunction: 'conj', pronoun: 'pron', determiner: 'det' };
        const k = map[p] || p; if (POS_OPTS.some(([x]) => x === k)) $('#wfPos').value = k;
      }
      opts.toast?.('Đã điền từ từ điển, kiểm tra lại cho đúng ý bạn');
    } catch { opts.toast?.('Chưa tra được, bạn tự điền nhé'); }
    finally { $('#wfLook').disabled = false; $('#wfLook').textContent = '🔍 Điền từ điển'; }
  };

  $('#wfDel')?.addEventListener('click', async () => {
    if (!confirm(`Xoá thẻ "${old.front}" cùng tiến độ ôn của thẻ này?`)) return;
    await delMany('cards', [old.id]); updateBadge(); opts.toast?.('Đã xoá thẻ'); close(); opts.onSaved?.(null);
  });

  ov.querySelector('form').onsubmit = async (ev) => {
    ev.preventDefault();
    const front = $('#wfFront').value.trim().replace(/\s+/g, ' '), back = $('#wfBack').value.trim();
    if (!front || !back) { (front ? $('#wfBack') : $('#wfFront')).focus(); return opts.toast?.('Cần có từ và nghĩa tiếng Việt'); }
    const lesson = $('#wfLesson').value.trim() || MY_LESSON;
    const examples = [[$('#wfEx').value, $('#wfExVi').value], [$('#wfEx2').value, $('#wfEx2Vi').value]].map(([en, vi]) => ({ en: en.trim(), vi: vi.trim() })).filter((x) => x.en);
    const item = {
      ipa: $('#wfIpa').value.trim(), pos: $('#wfPos').value, level: $('#wfLv').value, register: $('#wfReg').value,
      meaning: back, examples, usage: $('#wfUse').value.trim(), ieltsUse: $('#wfIelts').value.trim(), pitfall: $('#wfPit').value.trim(),
      collocs: parseCols($('#wfCols').value).map((x) => ({ phrase: x.phrase, vi: x.vi, ex: x.ex })),
      synonyms: listOf($('#wfSyn').value), antonyms: listOf($('#wfAnt').value), family: listOf($('#wfFam').value),
      note: $('#wfNote').value.trim(), img: old?.img || '',
    };
    const obj = type === 'colloc'
      ? { lesson, collocations: [{ ...item, phrase: front, posVi: (COL_OPTS.find(([k]) => k === item.pos) || COL_OPTS[0])[1] }] }
      : { lesson, vocab: [{ ...item, word: front }] };
    $('#wfSave').disabled = true;
    try {
      await importLesson(obj);
      const id = cardId(type, front);
      const card = await get('cards', id);
      if (card) {
        card.mine = true; // thẻ người học tự thêm hoặc đã sửa
        const nb = $('#wfNb').value;
        // Sửa thẻ: đổi từ hoặc loại thì id đổi; chuyển tiến độ ôn sang thẻ mới rồi xoá thẻ cũ
        if (old && old.id !== id) { for (const k of SRS_KEYS) if (old[k] !== undefined) card[k] = old[k]; await delMany('cards', [old.id]); }
        // importLesson giữ trường cũ khi gộp; ô người học xoá trống thì xoá luôn
        if (nb) { card.nb = nb; card.nbAt = card.nbAt || Date.now(); } else { delete card.nb; delete card.nbAt; }
        if (old) for (const k of ['ipa', 'pos', 'level', 'register', 'usage', 'ieltsUse', 'pitfall', 'note']) card[k] = item[k];
        await put('cards', card);
      }
      updateBadge();
      opts.toast?.(old ? 'Đã lưu thay đổi' : `Đã thêm "${front}" vào thẻ ôn`);
      opts.onSaved?.(card);
      if (!old && $('#wfAgain')?.checked) {
        for (const s of ['#wfFront', '#wfBack', '#wfIpa', '#wfEx', '#wfExVi', '#wfEx2', '#wfEx2Vi', '#wfCols', '#wfSyn', '#wfAnt', '#wfFam', '#wfUse', '#wfIelts', '#wfPit', '#wfNote']) $(s).value = '';
        $('#wfPos').selectedIndex = 0; $('#wfDup').innerHTML = ''; $('#wfSave').disabled = false; $('#wfFront').focus();
        ov.scrollTop = 0;
      } else close();
    } catch (e) { console.warn(e); opts.toast?.('Chưa lưu được, thử lại nhé'); $('#wfSave').disabled = false; }
  };
}

/** Đếm thẻ người học tự thêm (cho thẻ tóm tắt ở Kho bài) */
export const isMine = (c) => !!c.mine || c.lesson === MY_LESSON;
