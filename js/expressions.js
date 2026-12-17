// v3.22.0: Cách nói hàng ngày: slang, idiom, cách nói thông dụng và trang trọng.
// Dữ liệu data/expressions.json (do app tự biên soạn): mỗi "ý" là một bậc thang văn phong lóng → thân mật → thông dụng → trang trọng.
// Video: chỉ mở trang tìm kiếm của PlayPhrase.me (cảnh phim) và YouGlish (YouTube); app không lưu hay nhúng clip có bản quyền.
// Lưu cụm từ thành thẻ ôn hoặc vào Sổ tay. Luyện "Đổi văn phong" không cộng EXP hay vàng.
import { all, get, putMany, getMeta, setMeta } from './db.js';
import { importLesson, cardId, updateBadge } from './srs.js';
import { esc, norm, spk, shuffle, dstr } from './utils.js';
import { youglishURL } from './vocab-card.js';
import { pickFolder, setFolder, getFolders } from './notebook.js';

export const REG = {
  slang: { vi: 'Tiếng lóng', em: '🛹', cls: 'slang', hint: 'Chỉ dùng với bạn bè rất thân, khi nhắn tin. Tránh trong bài thi.' },
  informal: { vi: 'Thân mật', em: '😊', cls: 'informal', hint: 'Nói chuyện với bạn bè, gia đình. Dùng được ở IELTS Speaking.' },
  neutral: { vi: 'Thông dụng', em: '🙂', cls: 'neutral', hint: 'An toàn ở hầu hết tình huống, cả Speaking lẫn Writing.' },
  formal: { vi: 'Trang trọng', em: '🎩', cls: 'formal', hint: 'Thư từ, công việc, IELTS Writing.' },
};
const ORDER = ['slang', 'informal', 'neutral', 'formal'];

let DATA = null;
export async function loadExpr() {
  if (!DATA) { const r = await fetch('./data/expressions.json'); if (!r.ok) throw new Error(r.status); DATA = await r.json(); }
  return DATA;
}
const firstOf = (en) => en.split(' / ')[0].replace(/[…]+$/, '').replace(/\.$/, '').trim();
const altsOf = (en) => en.split(' / ').slice(1).map((s) => s.replace(/[…]+$/, '').trim()).filter(Boolean);
const clipQ = (en) => firstOf(en).replace(/[!?.,…]/g, '').replace(/\b(I'm|I am)\b/i, '$1').trim();
export const playphraseURL = (en) => `https://www.playphrase.me/#/search?q=${encodeURIComponent(clipQ(en).toLowerCase())}`;
const ytURL = (en, accent) => youglishURL(clipQ(en), accent);

function toCard(idea, x, themeVi) {
  const others = idea.x.filter((y) => y !== x);
  return {
    lesson: `Cách nói hàng ngày · ${themeVi}`,
    collocations: [{
      phrase: firstOf(x.en), meaning: x.vi, pos: x.reg === 'slang' ? 'slang' : /idiom/i.test(x.note || '') ? 'idiom' : 'colloc',
      posVi: `${REG[x.reg].vi} · ${idea.vi}`, register: x.reg === 'slang' ? 'slang' : x.reg,
      example: x.ex, example_vi: x.exVi,
      usage: [x.note, REG[x.reg].hint].filter(Boolean).join(' '), ieltsUse: idea.tip,
      synonyms: altsOf(x.en),
      collocs: others.map((y) => ({ phrase: firstOf(y.en), vi: `${REG[y.reg].vi}: ${y.vi}` })),
    }],
  };
}

/** Mỗi ngày xen `perDay` cách nói ngẫu nhiên (chưa có thẻ) vào hàng thẻ mới; thẻ mang `xday` = hôm nay để Ôn tập cho lên sớm.
 *  Chỉ thêm thẻ, không cộng EXP. Trả số thẻ đã thêm. */
export async function exprFeed(perDay = 3) {
  perDay = Math.max(0, Math.min(10, +perDay || 0));
  const today = dstr(), st = (await getMeta('exprDaily', null)) || {};
  if (!perDay || st.date === today) return 0;
  let D; try { D = await loadExpr(); } catch { return 0; }
  const have = new Set((await all('cards')).map((c) => c.id));
  // ưu tiên mỗi ý một cách nói, xoay vòng văn phong để người học gặp đủ lóng → trang trọng
  const cand = shuffle(D.ideas.flatMap((i) => i.x.map((x) => ({ i, x })))).filter(({ x }) => !have.has(cardId('colloc', firstOf(x.en))));
  const pick = [], used = new Set(), regs = new Map();
  for (const c of cand) {
    if (pick.length >= perDay) break;
    if (used.has(c.i.id) || (regs.get(c.x.reg) || 0) >= Math.ceil(perDay / 2)) continue;
    pick.push(c); used.add(c.i.id); regs.set(c.x.reg, (regs.get(c.x.reg) || 0) + 1);
  }
  for (const { i, x } of pick) await importLesson(toCard(i, x, D.themes.find((t) => t.id === i.theme)?.vi || ''));
  const ids = pick.map(({ x }) => cardId('colloc', firstOf(x.en)));
  const cs = (await all('cards')).filter((c) => ids.includes(c.id));
  cs.forEach((c) => { c.xday = today; });
  if (cs.length) await putMany('cards', cs);
  await setMeta('exprDaily', { date: today, n: cs.length, ids });
  if (cs.length) updateBadge();
  return cs.length;
}

/** ctx: { go, toast, state, accent } ; sub: null | theme id | 'quiz' */
export async function viewExpressions(el, sub, ctx) {
  let D;
  try { D = await loadExpr(); } catch { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được dữ liệu. Có mạng rồi mở lại; lần sau dùng được khi không có mạng.</div></div>'; return; }
  const st = ctx.state;
  st.exReg ||= '';
  const cards = await all('cards');
  const have = new Set(cards.map((c) => c.id));
  const themeOf = (id) => D.themes.find((t) => t.id === id);
  const picked = new Set(); // "ideaId:k" người học đánh dấu để lưu nhiều cách nói một lần
  const bar = () => `<div class="nb-bar" id="exBar" hidden><span class="grow" id="exN"></span><button class="btn small" id="exClr">Bỏ chọn</button><button class="btn small primary" id="exSaveMany">📒 Lưu vào Sổ tay</button></div>`;
  if (sub === 'quiz') return quiz();
  if (sub && themeOf(sub)) return theme(themeOf(sub));
  return home();

  function regChips() {
    return `<div class="chips ex-regs">${[['', 'Tất cả'], ...ORDER.map((k) => [k, `${REG[k].em} ${REG[k].vi}`])].map(([k, l]) => `<button class="chip ${st.exReg === k ? 'on' : ''}" data-reg="${k}">${l}</button>`).join('')}</div>`;
  }
  function bindRegs(rerender) { el.querySelectorAll('[data-reg]').forEach((b) => b.onclick = () => { st.exReg = b.dataset.reg; rerender(); }); }

  function home() {
    const q = norm(st.exQ || '');
    const hits = q ? D.ideas.filter((i) => norm(i.vi + ' ' + i.x.map((x) => x.en + ' ' + x.vi).join(' ')).includes(q)) : [];
    el.innerHTML = `<div class="callout blue"><div class="ci">🗣️</div><div class="grow small">Cùng một ý, người bản xứ nói khác nhau tuỳ hoàn cảnh: <b>🛹 lóng</b> với bạn thân, <b>😊 thân mật</b> hằng ngày, <b>🙂 thông dụng</b> ở mọi nơi, <b>🎩 trang trọng</b> trong thư từ, công việc và IELTS Writing. Bấm <b>🎬</b> để xem cảnh phim, <b>▶</b> để xem video YouTube có người nói cụm đó.</div></div>
      <div class="ex-ladder">${ORDER.map((k) => `<div class="ex-step ${k}"><b>${REG[k].em} ${REG[k].vi}</b><span>${REG[k].hint}</span></div>`).join('')}</div>
      <input type="search" id="exQ" placeholder="Tìm: mệt, đắt, I'm beat, cảm ơn…" value="${esc(st.exQ || '')}">
      ${q ? `<div class="list">${hits.map((i) => ideaHTML(i)).join('') || '<p class="muted">Không có cụm nào khớp.</p>'}</div>${bar()}` : `
      <button class="lib-mini ex-quiz-btn" id="exQuiz"><span class="lib-m-ic is-purple">🔁</span><span class="grow" style="min-width:0"><b>Luyện đổi văn phong</b><span class="muted small">Nhìn câu thân mật, chọn cách nói trang trọng (và ngược lại)</span></span><span class="muted">›</span></button>
      <div class="ex-themes">${D.themes.map((t) => { const n = D.ideas.filter((i) => i.theme === t.id); return `<button class="ex-theme" data-th="${t.id}"><span class="nb-f-em">${t.em}</span><b>${esc(t.vi)}</b><small class="muted">${n.length} ý · ${n.reduce((s, i) => s + i.x.length, 0)} cách nói</small></button>`; }).join('')}</div>
      <p class="small muted">${D.ideas.length} ý · ${D.ideas.reduce((s, i) => s + i.x.length, 0)} cách nói. ${esc(D.credits)}</p>`}`;
    el.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => { const t = themeOf(b.dataset.th); ctx.go('library', 'expr:' + t.id, `${t.em} ${t.vi}`); });
    el.querySelector('#exQuiz')?.addEventListener('click', () => ctx.go('library', 'expr:quiz', 'Luyện đổi văn phong'));
    const qi = el.querySelector('#exQ');
    qi.oninput = () => { st.exQ = qi.value; clearTimeout(home._t); home._t = setTimeout(() => { home(); const i = el.querySelector('#exQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    bindIdeas();
  }

  function theme(t) {
    const ideas = D.ideas.filter((i) => i.theme === t.id);
    el.innerHTML = `${regChips()}<div class="small muted ex-help">Tích ô ☐ trước mỗi cách nói (hoặc <b>Chọn cả ý</b>) để lưu nhiều cách nói vào Sổ tay một lần.</div><div class="list">${ideas.map((i) => ideaHTML(i)).join('')}</div>${bar()}`;
    bindRegs(() => theme(t));
    bindIdeas();
  }

  function ideaHTML(i) {
    const xs = i.x.filter((x) => !st.exReg || x.reg === st.exReg);
    if (!xs.length) return '';
    const tv = themeOf(i.theme)?.vi || '';
    return `<div class="item ex-idea"><div class="ex-idea-h"><b>💬 ${esc(i.vi)}</b>${st.exQ ? `<span class="tag">${esc(tv)}</span>` : ''}<button class="btn small ex-all" data-all="${esc(i.id)}">Chọn cả ý</button></div>
      ${xs.map((x) => { const k = i.x.indexOf(x), id = cardId('colloc', firstOf(x.en)); return `<details class="ex-row ${x.reg}"><summary><input type="checkbox" class="ex-ck" data-pk="${esc(i.id)}:${k}" ${picked.has(`${i.id}:${k}`) ? 'checked' : ''} aria-label="Chọn"><span class="ex-reg ${x.reg}" title="${esc(REG[x.reg].hint)}">${REG[x.reg].em} ${REG[x.reg].vi}</span><span class="grow"><b>${esc(x.en)}</b><span class="muted"> ${esc(x.vi)}</span></span>${spk(firstOf(x.en))}</summary>
        <div class="ex-body">
          <div class="ex-ex">${spk(x.ex)}<span><i>${esc(x.ex)}</i><br><span class="muted small">${esc(x.exVi)}</span></span></div>
          ${x.note ? `<div class="small">📝 ${esc(x.note)}</div>` : ''}
          <div class="ex-acts"><a class="btn small" href="${playphraseURL(x.en)}" target="_blank" rel="noopener noreferrer" title="Cảnh phim có câu này (PlayPhrase.me)">🎬 Cảnh phim</a><a class="btn small" href="${ytURL(x.en, ctx.accent)}" target="_blank" rel="noopener noreferrer" title="Video YouTube có người nói cụm này (YouGlish)">▶ YouTube</a><button class="btn small" data-save="${esc(i.id)}:${k}">${have.has(id) ? '✓ Đã có thẻ · 📒 Sổ tay' : '＋ Thẻ ôn / Sổ tay'}</button></div>
        </div></details>`; }).join('')}
      <div class="ex-tip small">💡 ${esc(i.tip)}</div></div>`;
  }

  async function saveMany(keys) {
    const items = keys.map((key) => { const [iid, k] = key.split(':'); const i = D.ideas.find((y) => y.id === iid); return i && i.x[+k] ? { i, x: i.x[+k] } : null; }).filter(Boolean);
    if (!items.length) return 0;
    const to = await pickFolder({ title: items.length > 1 ? `Lưu ${items.length} cách nói vào thư mục` : 'Lưu thẻ ôn vào thư mục Sổ tay' });
    if (to === null) return 0;
    const ids = [];
    for (const { i, x } of items) {
      const id = cardId('colloc', firstOf(x.en));
      if (!(await get('cards', id))) await importLesson(toCard(i, x, themeOf(i.theme)?.vi || ''));
      ids.push(id); have.add(id);
    }
    updateBadge();
    await setFolder(ids, to);
    ctx.toast(`Đã lưu ${ids.length === 1 ? `"${firstOf(items[0].x.en)}"` : `${ids.length} cách nói`} vào ${(await getFolders()).find((f) => f.id === to)?.name || 'Sổ tay'}`);
    return ids.length;
  }
  function syncBar() {
    const b = el.querySelector('#exBar'); if (!b) return;
    b.hidden = !picked.size; el.querySelector('#exN').textContent = `Đã chọn ${picked.size} cách nói`;
  }
  function bindIdeas() {
    el.querySelectorAll('[data-pk]').forEach((ck) => {
      ck.onclick = (e) => e.stopPropagation();
      ck.onchange = () => { ck.checked ? picked.add(ck.dataset.pk) : picked.delete(ck.dataset.pk); syncBar(); };
    });
    el.querySelectorAll('[data-all]').forEach((b) => b.onclick = () => {
      const cks = [...el.querySelectorAll(`[data-pk^="${b.dataset.all}:"]`)];
      const on = !cks.every((c) => c.checked);
      cks.forEach((c) => { c.checked = on; on ? picked.add(c.dataset.pk) : picked.delete(c.dataset.pk); });
      syncBar();
    });
    el.querySelector('#exClr')?.addEventListener('click', () => { picked.clear(); el.querySelectorAll('[data-pk]').forEach((c) => (c.checked = false)); syncBar(); });
    el.querySelector('#exSaveMany')?.addEventListener('click', async () => {
      const n = await saveMany([...picked]); if (!n) return;
      el.querySelectorAll('[data-pk]').forEach((c) => { if (picked.has(c.dataset.pk)) { c.checked = false; const btn = c.closest('.ex-row')?.querySelector('[data-save]'); if (btn) btn.textContent = '✓ Đã có thẻ · 📒 Sổ tay'; } });
      picked.clear(); syncBar();
    });
    syncBar();
    el.querySelectorAll('[data-save]').forEach((b) => b.onclick = async () => { if (await saveMany([b.dataset.save])) b.textContent = '✓ Đã có thẻ · 📒 Sổ tay'; });
  }

  // Luyện đổi văn phong: cho một cách nói, chọn cách nói cùng ý ở văn phong được hỏi
  function quiz() {
    st.exQz ||= { n: 0, ok: 0 };
    const pairs = [];
    for (const i of D.ideas) for (const a of i.x) for (const b of i.x) {
      if (a === b) continue;
      const da = ORDER.indexOf(a.reg), db = ORDER.indexOf(b.reg);
      if (Math.abs(da - db) >= 2 || (a.reg === 'informal' && b.reg === 'formal') || (a.reg === 'formal' && b.reg === 'informal')) pairs.push([i, a, b]);
    }
    const [i, a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    const wrong = shuffle(D.ideas.filter((y) => y !== i).map((y) => y.x.find((z) => z.reg === b.reg)).filter(Boolean)).slice(0, 2);
    const near = i.x.filter((z) => z !== a && z !== b && z.reg !== b.reg).slice(0, 1); // cùng ý nhưng sai văn phong
    const opts = shuffle([b, ...wrong, ...near]);
    el.innerHTML = `<div class="ex-qz">
      <div class="small muted">Đúng ${st.exQz.ok}/${st.exQz.n}</div>
      <div class="ex-qz-from"><span class="ex-reg ${a.reg}">${REG[a.reg].em} ${REG[a.reg].vi}</span><b>${esc(a.en)}</b><span class="muted small">${esc(a.vi)}</span>${spk(firstOf(a.en))}</div>
      <div class="ex-qz-ask">Nói ý này theo cách <span class="ex-reg ${b.reg}">${REG[b.reg].em} ${REG[b.reg].vi}</span>?</div>
      <div class="ex-qz-opts">${opts.map((o, k) => `<button class="btn" data-o="${k}">${esc(o.en)}</button>`).join('')}</div>
      <div class="ex-qz-res" id="exRes"></div></div>`;
    el.querySelectorAll('[data-o]').forEach((btn) => btn.onclick = () => {
      const o = opts[+btn.dataset.o], ok = o === b;
      st.exQz.n++; if (ok) st.exQz.ok++;
      el.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; const oo = opts[+x.dataset.o]; if (oo === b) x.classList.add('ok'); else if (x === btn) x.classList.add('no'); });
      el.querySelector('#exRes').innerHTML = `<div class="callout ${ok ? 'green' : 'yellow'}"><div class="ci">${ok ? '✅' : '💡'}</div><div class="grow small">${ok ? 'Chính xác!' : o.reg === b.reg ? 'Đúng văn phong nhưng khác ý.' : `"${esc(o.en)}" là ${REG[o.reg].vi.toLowerCase()}.`}<br><b>${esc(b.en)}</b>: ${esc(b.vi)}<br><i>${esc(b.ex)}</i><br><span class="muted">💬 ${esc(i.vi)} · ${esc(i.tip)}</span></div></div><button class="btn primary block" id="exNext">Câu tiếp →</button>`;
      el.querySelector('#exNext').onclick = quiz;
    });
  }
}
