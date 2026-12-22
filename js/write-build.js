// Viết từng bước (v1.33): dựng bài Task 1 / Task 2 theo từng đoạn, có khung câu, cụm từ hay, ý gợi ý và đoạn mẫu.
// Đề trong data/writing/build.json (6 biểu đồ Task 1, 8 đề Task 2 thuộc 4 dạng). Bản nháp lưu ở meta `wbuild`.
// Đoạn mẫu chỉ mở khi đã tự viết đủ số từ của bước đó. EXP chỉ cộng khi nộp cả bài đủ 150 / 250 từ (qua ctx.submit).
import { $, esc, wordsOf, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { chartSVG } from './chart.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';
import { speak } from './speech.js';
import { saveEntryToDeck } from './dict.js';

const T1 = [
  { name: 'Mở bài', goal: 'Viết lại đề bằng từ của bạn: loại biểu đồ, nội dung, nơi chốn, thời gian. Không chép nguyên câu đề.', min: 20,
    frame: 'The ___ compares / illustrates ___ in ___ between ___ and ___.', phrases: ['The bar chart compares', 'The line graph illustrates', 'the proportion of', 'the number of', 'over the period from ... to ...'] },
  { name: 'Tổng quan', goal: 'Nêu 2 đặc điểm nổi bật nhất (xu hướng chung, cao nhất / thấp nhất). Không đưa số liệu chi tiết.', min: 25,
    frame: 'Overall, ___, while ___.', phrases: ['Overall,', 'by far the highest', 'saw the most dramatic increase', 'remained the most popular', 'whereas', 'In contrast,'] },
  { name: 'Thân bài 1', goal: 'Mô tả nhóm số liệu thứ nhất, có số cụ thể và so sánh.', min: 45,
    frame: 'In ___, ___ accounted for ___, and this figure rose / fell to ___ by ___.', phrases: ['rose steadily from ... to ...', 'increased sharply', 'almost doubled', 'accounted for', 'compared with', 'reached a peak of'] },
  { name: 'Thân bài 2', goal: 'Mô tả nhóm số liệu còn lại, so sánh với nhóm ở thân bài 1.', min: 45,
    frame: 'In contrast, ___ dropped / remained ___, from ___ to ___.', phrases: ['In contrast,', 'Similarly,', 'fell slightly', 'remained stable at', 'the lowest figure', 'respectively'] },
];
const INTRO = { min: 35, phrases: ['It is often argued that', 'In recent years,', 'This essay will', 'In my view,', 'I largely agree that'] };
const CONC = { name: 'Kết bài', goal: 'Tóm tắt lại quan điểm và các ý chính bằng từ khác. Không thêm ý mới.', min: 30, frame: 'In conclusion, ___ because ___.', phrases: ['In conclusion,', 'To sum up,', 'Overall, I believe', 'outweigh', 'For these reasons,'] };
const T2 = {
  opinion: { label: 'Đồng ý / Không đồng ý (Opinion)', how: 'Mở bài nêu rõ quan điểm · Thân bài 1 lý do chính · Thân bài 2 lý do thứ hai (có thể đáp lại ý phản đối) · Kết bài nhắc lại quan điểm.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và nêu rõ bạn đồng ý / không đồng ý tới mức nào, kèm 2 lý do.', frame: 'Some people believe that ___. I largely agree / disagree because ___ and ___.' },
      { name: 'Thân bài 1', goal: 'Câu chủ đề nêu lý do 1 → giải thích → ví dụ cụ thể.', min: 75, frame: 'The main reason I ___ is that ___. This is because ___. For example, ___.', phrases: ['The main reason is that', 'This means that', 'As a result,', 'For example,', 'For instance,'] },
      { name: 'Thân bài 2', goal: 'Lý do 2 → giải thích → ví dụ. Có thể nêu ý phản đối rồi đáp lại.', min: 75, frame: 'Another reason is that ___. Some people argue that ___. However, ___.', phrases: ['Another advantage is that', 'Moreover,', 'Some people argue that', 'However,', 'which is why'] }, CONC] },
  discussion: { label: 'Bàn hai quan điểm (Discussion)', how: 'Mở bài giới thiệu hai quan điểm và nói sẽ nêu ý kiến · Thân bài 1 quan điểm A · Thân bài 2 quan điểm B + ý kiến của bạn · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Giới thiệu hai quan điểm và cho biết bạn sẽ bàn cả hai rồi nêu ý kiến.', frame: 'While some people argue that ___, others believe that ___. This essay will discuss both views before giving my own opinion.' },
      { name: 'Thân bài 1', goal: 'Trình bày quan điểm thứ nhất: lý do và ví dụ.', min: 75, frame: 'On the one hand, ___. This is because ___. For example, ___.', phrases: ['On the one hand,', 'Supporters of this view argue that', 'In addition,', 'For example,'] },
      { name: 'Thân bài 2', goal: 'Trình bày quan điểm thứ hai và nói rõ bạn ủng hộ bên nào, vì sao.', min: 75, frame: 'On the other hand, ___. In my opinion, ___ because ___.', phrases: ['On the other hand,', 'In my opinion,', 'I support this view because', 'This is why'] }, CONC] },
  advdis: { label: 'Lợi ích / Bất lợi (Advantages – Disadvantages)', how: 'Mở bài nêu lập trường (lợi nhiều hơn hay hại nhiều hơn) · Thân bài 1 mặt yếu hơn · Thân bài 2 mặt mạnh hơn · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và nói rõ lợi ích lớn hơn hay bất lợi lớn hơn.', frame: 'In recent years, ___. Although this has some drawbacks, I believe the advantages / disadvantages are greater.' },
      { name: 'Thân bài 1', goal: 'Nêu mặt bạn cho là yếu hơn (thường là bất lợi), có ví dụ.', min: 75, frame: 'Admittedly, ___ can ___. In addition, ___. For example, ___.', phrases: ['Admittedly,', 'One drawback is that', 'can lead to', 'In addition,', 'For example,'] },
      { name: 'Thân bài 2', goal: 'Nêu mặt mạnh hơn và giải thích vì sao nó quan trọng hơn.', min: 75, frame: 'However, the benefits are more significant. Above all, ___. ___ also ___.', phrases: ['However,', 'Above all,', 'Nevertheless,', 'more significant', 'Finally,'] }, CONC] },
  problem: { label: 'Nguyên nhân / Giải pháp (Problem – Solution)', how: 'Mở bài nói sẽ phân tích nguyên nhân và giải pháp · Thân bài 1 hai nguyên nhân · Thân bài 2 các giải pháp tương ứng · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và cho biết bài sẽ phân tích nguyên nhân rồi đề xuất giải pháp.', frame: '___ has become a serious problem in ___. This essay will examine the main causes and suggest some solutions.' },
      { name: 'Thân bài 1', goal: 'Nêu 2 nguyên nhân chính, mỗi nguyên nhân có giải thích.', min: 75, frame: 'One of the main causes is ___. Another cause is ___. As a result, ___.', phrases: ['One of the main causes is', 'is largely due to', 'Another cause is', 'As a result,', 'makes this problem worse'] },
      { name: 'Thân bài 2', goal: 'Đề xuất giải pháp cho từng nguyên nhân: ai làm, làm gì.', min: 75, frame: 'Several measures could help. Firstly, ___ should ___. Secondly, ___ could ___.', phrases: ['Firstly,', 'Secondly,', 'should', 'could introduce', 'Finally,', 'The most effective solution is'] }, CONC] },
};
const MIN_TOTAL = { task1: 150, task2: 250 };

let BANK = null;
async function bank() { if (!BANK) { try { BANK = await (await fetch('./data/writing/build.json')).json(); } catch { BANK = { task1: [], task2: [] }; } } return BANK; }
const stepsOf = (it) => (it.task === 'task1' ? T1 : T2[it.type].steps);
const items = (b) => [...b.task1.map((x) => ({ ...x, task: 'task1' })), ...b.task2.map((x) => ({ ...x, task: 'task2' }))];

let cur = null; // { id, step, parts[], shown{} }
export function resetBuild() { clearTimeout(saveT); cur = null; }

// ctx = { submit(it, text) → Promise (lưu bài, cộng EXP), copy(it, text) }
export async function viewBuild(el, ctx) {
  const b = await bank(); const all = items(b);
  const drafts = (await getMeta('wbuild', {})) || {};
  const done = new Set(((await getMeta('writings', [])) || []).filter((w) => w.build).map((w) => w.build));
  if (!cur) return list(el, ctx, b, drafts, done);
  const it = all.find((x) => x.id === cur.id); if (!it) { cur = null; return list(el, ctx, b, drafts, done); }
  return step(el, ctx, it);
}

function list(el, ctx, b, drafts, done) {
  const kindLabel = (x, task) => {
    if (task !== 'task1') return '4 đoạn · ≥250 từ';
    const k = x.chart?.kind === 'line' ? 'Biểu đồ đường' : x.chart?.kind === 'table' ? 'Bảng số liệu' : 'Biểu đồ cột';
    return `${k} · 4 đoạn · ≥150 từ${x.vocab?.length || x.patterns?.length ? ' · kèm mẫu câu & từ vựng' : ''}`;
  };
  const row = (x, task) => `<div class="link-row" data-wb="${esc(x.id)}" data-task="${task}"><span class="em">${x.em || '✍️'}</span><div class="grow"><div class="t">${esc(x.title)}</div><div class="muted small">${kindLabel(x, task)}${drafts[x.id] && !done.has(x.id) ? ' · <b>đang viết dở</b>' : ''}</div></div>${done.has(x.id) ? '<span class="tag green">✓</span>' : '<span class="muted">›</span>'}</div>`;
  const t2 = Object.entries(T2).map(([k, v]) => {
    const xs = b.task2.filter((x) => x.type === k); if (!xs.length) return '';
    return `<div class="section">Task 2 · ${esc(v.label)}</div><div class="muted small" style="margin:-2px 0 6px">${esc(v.how)}</div><div class="list" style="border-top:0">${xs.map((x) => row(x, 'task2')).join('')}</div>`;
  }).join('');
  el.innerHTML = `<div class="callout"><div class="ci">🧱</div><div class="grow small">Viết từng đoạn theo khung câu và cụm từ gợi ý. Viết xong mỗi đoạn mới xem được đoạn mẫu. Nộp cả bài đủ số từ để nhận EXP Viết.</div></div>
    <div class="section">Task 1 · Mô tả biểu đồ</div><div class="muted small" style="margin:-2px 0 6px">Mở bài viết lại đề · Tổng quan 2 ý nổi bật · Thân bài 1 và 2 có số liệu, so sánh.</div>
    <div class="list" style="border-top:0">${b.task1.map((x) => row(x, 'task1')).join('')}</div>${t2}`;
  el.querySelectorAll('[data-wb]').forEach((r) => r.onclick = async () => {
    const id = r.dataset.wb; const d = drafts[id];
    cur = { id, step: d?.step || 0, parts: d?.parts || [], shown: {} };
    viewBuild(el, ctx); el.scrollIntoView?.({ block: 'start' });
  });
}

let saveT = 0;
const save = () => { clearTimeout(saveT); if (!cur || cur.sent) return; const { id, step: st, parts } = cur; return updateMeta('wbuild', (m) => ({ ...(m || {}), [id]: { step: st, parts: [...parts] } }), {}); };

function step(el, ctx, it) {
  const steps = stepsOf(it); const n = steps.length; const minTotal = MIN_TOTAL[it.task];
  const head = `<div class="card"><div class="row small muted"><span class="tag ${it.task === 'task1' ? 'blue' : 'purple'}">${it.task === 'task1' ? 'Task 1' : 'Task 2 · ' + esc(T2[it.type].label)}</span><span class="grow"></span><button class="btn" id="wbList" style="min-height:30px;padding:2px 10px;font-size:.85rem">Danh sách đề</button></div>
    <div style="font-weight:600;margin:6px 0">${esc(it.prompt)}</div>${it.chart ? chartSVG(it.chart) : ''}</div>
    <div class="wbdots">${[...steps, { name: 'Nộp bài' }].map((s, i) => `<button class="wbdot ${i === cur.step ? 'on' : ''} ${i < n && wordsOf(cur.parts[i] || '').length >= s.min ? 'ok' : ''}" data-go="${i}">${i + 1}. ${esc(s.name)}</button>`).join('')}</div>`;
  if (cur.step >= n) return review(el, ctx, it, steps, head, minTotal);
  const s = steps[cur.step]; const txt = cur.parts[cur.step] || ''; const k = wordsOf(txt).length; const enough = k >= s.min;
  const frameText = it.stepFrames?.[cur.step] || s.frame;
  const phrasesList = it.stepPhrases?.[cur.step] || s.phrases;
  const patHTML = it.patterns?.length ? `<details class="toggle wb-extra" style="margin-top:8px"><summary>🧩 Mẫu câu &amp; Cấu trúc ăn điểm (${it.patterns.length})</summary><div class="wb-pat-list">${it.patterns.map((p, idx) => `<div class="wb-pat"><div class="wb-pat-f">${esc(p.formula)}</div><div class="small" style="margin-top:3px">“${esc(p.example)}”</div>${p.vi ? `<div class="muted small" style="margin-top:2px">${esc(p.vi)}</div>` : ''}<div class="row" style="margin-top:5px;gap:6px"><button class="btn" data-wb-pat="${idx}" style="min-height:28px;padding:2px 9px;font-size:.78rem">Chèn khung câu</button><button class="btn" data-wb-patsay="${idx}" style="min-height:28px;padding:2px 9px;font-size:.78rem">🔊 Nghe mẫu</button></div></div>`).join('')}</div></details>` : '';
  const vocHTML = it.vocab?.length ? `<details class="toggle wb-extra" style="margin-top:8px"><summary>📚 Từ vựng trọng tâm của đề (${it.vocab.length})</summary><div class="wb-voc-list">${it.vocab.map((v, idx) => `<div class="wb-voc"><div class="grow" style="min-width:0"><div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(v.word)}</b>${v.ipa ? `<span class="muted small">${esc(v.ipa)}</span>` : ''}${v.pos ? `<span class="tag">${esc(v.pos)}</span>` : ''}</div><div class="small" style="margin-top:2px">${esc(v.vi)}</div>${v.note ? `<div class="muted" style="font-size:.76rem;margin-top:1px">${esc(v.note)}</div>` : ''}</div><div class="row" style="gap:4px;flex:none"><button class="btn" data-wb-say="${idx}" aria-label="Nghe ${esc(v.word)}" style="min-height:30px;padding:2px 8px">🔊</button><button class="btn" data-wb-save="${idx}" style="min-height:30px;padding:2px 8px;font-size:.78rem">🔖 Lưu</button></div></div>`).join('')}</div></details>` : '';
  el.innerHTML = `${head}
  <div class="card">
    <div class="small" style="font-weight:700">Bước ${cur.step + 1}/${n} · ${esc(s.name)}</div>
    <div class="small" style="margin:4px 0 8px">${esc(s.goal)}</div>
    <div class="note small">💡 Ý cho đề này: ${esc(it.ideas[cur.step] || '')}</div>
    ${patHTML}${vocHTML}
    <div class="small muted" style="margin:10px 0 4px">Khung câu (chạm để chèn):</div>
    <button class="wbframe" id="wbFrame">${esc(frameText)}</button>
    <div class="small muted" style="margin:10px 0 4px">Cụm từ hay (chạm để chèn):</div>
    <div class="phrs">${phrasesList.map((p) => `<button class="ph" data-ph="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <textarea id="wbTxt" style="font-family:var(--serif);font-size:1rem;min-height:150px;line-height:1.6;margin-top:10px" placeholder="Viết ${esc(s.name.toLowerCase())} bằng tiếng Anh…">${esc(txt)}</textarea>
    <div class="row small" style="margin-top:6px"><span id="wbCount" style="font-weight:600;color:${enough ? 'var(--green)' : 'var(--muted)'}">${k}/${s.min} từ</span><span class="grow"></span>
      <button class="btn" id="wbModel" ${enough ? '' : 'disabled'} style="min-height:30px;padding:2px 10px;font-size:.85rem">${enough ? (cur.shown[cur.step] ? 'Ẩn đoạn mẫu' : 'Xem đoạn mẫu') : `🔒 Đoạn mẫu: viết đủ ${s.min} từ`}</button></div>
    ${cur.shown[cur.step] && enough ? `<div class="wbmodel"><div class="small muted" style="margin-bottom:4px">Đoạn mẫu (so sánh, đừng chép):</div>${esc(it.model[cur.step])}${cur.step === n - 1 && it.dataNote ? `<div class="muted" style="font-size:.78rem;margin-top:6px">ℹ️ ${esc(it.dataNote)}</div>` : ''}</div>` : ''}
  </div>
  <div class="row"><button class="btn grow" id="wbPrev" ${cur.step === 0 ? 'disabled' : ''}>← Bước trước</button><button class="btn primary grow" id="wbNext" ${enough ? '' : 'disabled'}>${cur.step === n - 1 ? 'Xem lại cả bài →' : 'Bước tiếp →'}</button></div>`;
  bind(el, ctx, steps);
  const ta = $('#wbTxt');
  const ins = (t) => { const a = ta.selectionStart ?? ta.value.length, z = ta.selectionEnd ?? a; const pre = ta.value.slice(0, a); const sp = pre && !/\s$/.test(pre) ? ' ' : ''; ta.value = pre + sp + t + ' ' + ta.value.slice(z); ta.focus(); const p = (pre + sp + t + ' ').length; ta.setSelectionRange(p, p); ta.dispatchEvent(new Event('input')); };
  $('#wbFrame').onclick = () => ins(frameText);
  el.querySelectorAll('[data-ph]').forEach((c) => c.onclick = () => ins(c.dataset.ph));
  el.querySelectorAll('[data-wb-pat]').forEach((b) => b.onclick = () => { const p = it.patterns?.[+b.dataset.wbPat]; if (p) ins(p.insert || p.formula); });
  el.querySelectorAll('[data-wb-patsay]').forEach((b) => b.onclick = () => { const p = it.patterns?.[+b.dataset.wbPatsay]; if (p) speak(p.example); });
  el.querySelectorAll('[data-wb-say]').forEach((b) => b.onclick = () => { const v = it.vocab?.[+b.dataset.wbSay]; if (v) speak(v.word); });
  el.querySelectorAll('[data-wb-save]').forEach((b) => b.onclick = async () => {
    const v = it.vocab?.[+b.dataset.wbSave]; if (!v) return;
    b.disabled = true;
    const added = await saveEntryToDeck({ word: v.word, ipa: v.ipa || '', pos: v.pos || '', meaning: v.vi, exEn: v.en || '', exVi: v.exVi || '' }, `Writing Task 1: ${it.title}`);
    b.textContent = added ? '✓ Đã lưu' : '✓ Đã có';
    toast(added ? `🔖 Đã lưu “${v.word}” vào kho ôn` : `“${v.word}” đã có trong kho ôn`);
  });
  ta.oninput = () => {
    cur.parts[cur.step] = ta.value; const kk = wordsOf(ta.value).length; const ok = kk >= s.min;
    const wc = $('#wbCount'); wc.textContent = `${kk}/${s.min} từ`; wc.style.color = ok ? 'var(--green)' : 'var(--muted)';
    $('#wbNext').disabled = !ok; const mb = $('#wbModel'); if (ok !== !mb.disabled) { mb.disabled = !ok; mb.textContent = ok ? 'Xem đoạn mẫu' : `🔒 Đoạn mẫu: viết đủ ${s.min} từ`; }
    clearTimeout(saveT); saveT = setTimeout(save, 500);
  };
  $('#wbModel').onclick = () => { cur.shown[cur.step] = !cur.shown[cur.step]; viewBuild(el, ctx); };
  $('#wbPrev').onclick = async () => { cur.step--; await save(); viewBuild(el, ctx); };
  $('#wbNext').onclick = async () => { cur.step++; await save(); viewBuild(el, ctx); };
}

function bind(el, ctx, steps) {
  $('#wbList').onclick = async () => { await save(); cur = null; viewBuild(el, ctx); };
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = async () => {
    const i = +b.dataset.go;
    // chỉ đi tới bước đã mở: các bước trước đó phải viết đủ số từ
    if (steps.slice(0, i).every((s, j) => wordsOf(cur.parts[j] || '').length >= s.min)) { cur.step = i; await save(); viewBuild(el, ctx); }
    else toast('Viết đủ các bước trước rồi mới sang bước này nhé');
  });
}

function review(el, ctx, it, steps, head, minTotal) {
  const text = cur.final ?? cur.parts.slice(0, steps.length).map((p) => (p || '').trim()).join('\n\n');
  const k = wordsOf(text).length;
  el.innerHTML = `${head}
  <div class="card"><div class="small" style="font-weight:700">Xem lại cả bài</div>
    <div class="small muted" style="margin:4px 0 8px">Sửa lại cho liền mạch nếu cần. IELTS yêu cầu tối thiểu ${minTotal} từ.</div>
    <textarea id="wbAll" style="font-family:var(--serif);font-size:1rem;min-height:260px;line-height:1.6" ${cur.sent ? 'disabled' : ''}>${esc(text)}</textarea>
    <div class="row small" style="margin-top:6px"><span id="wbAllN" style="font-weight:600;color:${k >= minTotal ? 'var(--green)' : 'var(--muted)'}">${k}/${minTotal} từ</span><span class="grow"></span><button class="btn" id="wbQualBtn" style="min-height:30px;padding:2px 10px;font-size:.82rem">🔍 Đánh giá chất lượng</button></div>
    <div id="wbQualOut">${qualityReportHTML(text, { mode: 'essay', minWords: minTotal, task: it.task })}</div></div>
  ${cur.sent ? `<div class="callout blue"><div class="ci">✅</div><div class="grow small">Đã nộp bài <b>${k} từ</b>. Bài được lưu ở mục Viết và gửi kèm trong Báo cáo cho Claude.</div></div>
    <details class="toggle" open><summary>📄 Bài mẫu đầy đủ (${wordsOf(it.model.join(' ')).length} từ)</summary><div class="wbmodel">${it.model.map((p) => `<p>${esc(p)}</p>`).join('')}${it.dataNote ? `<p class="muted small" style="margin-top:6px">ℹ️ ${esc(it.dataNote)}</p>` : ''}</div></details>
    <div class="row" style="margin-top:10px"><button class="btn grow" id="wbGemini" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">✨ Chấm bằng Gemini</button><button class="btn grow" id="wbCopy">Sao chép gửi Claude</button><button class="btn primary grow" id="wbBack">Đề khác</button></div>`
    : `<div class="row"><button class="btn grow" id="wbPrev">← Sửa đoạn cuối</button><button class="btn grow" id="wbGeminiPre" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">✨ Chấm bằng Gemini</button><button class="btn primary grow" id="wbSend" ${k >= minTotal ? '' : 'disabled'}>${k >= minTotal ? `Nộp bài (${k} từ)` : `Cần thêm ${minTotal - k} từ`}</button></div>`}`;
  bind(el, ctx, steps);
  const ta = $('#wbAll');
  $('#wbQualBtn') && ($('#wbQualBtn').onclick = () => { $('#wbQualOut').innerHTML = qualityReportHTML(ta.value, { mode: 'essay', minWords: minTotal, task: it.task }); });
  ta.oninput = () => { cur.final = ta.value; const kk = wordsOf(ta.value).length; const n = $('#wbAllN'); n.textContent = `${kk}/${minTotal} từ`; n.style.color = kk >= minTotal ? 'var(--green)' : 'var(--muted)'; const sb = $('#wbSend'); if (sb) { sb.disabled = kk < minTotal; sb.textContent = kk >= minTotal ? `Nộp bài (${kk} từ)` : `Cần thêm ${minTotal - kk} từ`; } };
  $('#wbPrev') && ($('#wbPrev').onclick = async () => { cur.step = steps.length - 1; cur.final = undefined; await save(); viewBuild(el, ctx); });
  $('#wbSend') && ($('#wbSend').onclick = async () => {
    const final = ta.value; if (wordsOf(final).length < minTotal) return;
    $('#wbSend').disabled = true;
    await ctx.submit({ ...it, task: it.task === 'task1' ? 'Task 1' : 'Task 2' }, final);
    clearTimeout(saveT); cur.sent = true; cur.final = final;
    await updateMeta('wbuild', (m) => { const x = { ...(m || {}) }; delete x[cur.id]; return x; }, {});
    viewBuild(el, ctx);
  });
  const goGem = () => openGeminiGrader({ task: it.task === 'task1' ? 'Task 1' : 'Task 2', type: it.type || '', prompt: it.prompt, text: ta.value }, toast);
  $('#wbGemini') && ($('#wbGemini').onclick = goGem);
  $('#wbGeminiPre') && ($('#wbGeminiPre').onclick = goGem);
  $('#wbCopy') && ($('#wbCopy').onclick = () => ctx.copy({ ...it, task: it.task === 'task1' ? 'Task 1' : 'Task 2' }, cur.final));
  $('#wbBack') && ($('#wbBack').onclick = () => { cur = null; viewBuild(el, ctx); });
}
