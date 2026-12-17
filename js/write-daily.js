// Luyện Viết Hằng Ngày theo từng dạng đề & trình độ nâng dần (Band 4.5 → 7.5 · v1.58.0).
// Tích hợp tự đánh giá cục bộ (write-check.js) + Chấm bài 1 chạm với Google Gemini.
import { esc, wordsOf, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';

let BANK = null;
async function loadDaily() {
  if (BANK) return BANK;
  const r = await fetch('./data/writing/daily.json');
  if (!r.ok) throw new Error('Không tải được lộ trình Viết hằng ngày.');
  BANK = await r.json();
  return BANK;
}

let activeDay = null; // number (1..14) or null (list)
let saveTimer = 0;
export function resetDaily() { clearTimeout(saveTimer); activeDay = null; }

export async function viewDaily(el, ctx) {
  let bank;
  try {
    bank = await loadDaily();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const doneMap = (await getMeta('writeDailyDone', {})) || {};
  const drafts = (await getMeta('writeDailyDrafts', {})) || {};
  if (activeDay != null) {
    const it = bank.days.find((d) => d.day === activeDay);
    if (it) return renderEditor(el, it, doneMap, drafts, ctx);
    activeDay = null;
  }
  renderList(el, bank, doneMap, drafts, ctx);
}

function renderList(el, bank, doneMap, drafts, ctx) {
  const days = bank.days || [];
  const doneCount = days.filter((d) => doneMap[d.day]).length;
  const nextItem = days.find((d) => !doneMap[d.day]) || days[days.length - 1];

  // Group by stage
  const stages = [];
  for (const d of days) {
    let st = stages.find((s) => s.name === d.stage);
    if (!st) { st = { name: d.stage, items: [] }; stages.push(st); }
    st.items.push(d);
  }

  el.innerHTML = `
  <div class="card">
    <div class="row">
      <div class="grow">
        <h2 style="margin:0">📆 ${esc(bank.title)}</h2>
        <div class="muted small" style="margin-top:2px">${esc(bank.subtitle)}</div>
      </div>
      <span class="tag blue">${doneCount}/${days.length} ngày</span>
    </div>
    <div class="progress" style="margin:10px 0 10px"><i style="width:${Math.round((doneCount / days.length) * 100)}%"></i></div>
    <button class="btn primary block" id="wdNextBtn">
      ✍️ ${doneCount >= days.length ? 'Ôn lại Ngày 14' : `Viết bài đề xuất hôm nay · Ngày ${nextItem.day} (${esc(nextItem.level)})`} →
    </button>
  </div>
  <div class="wl-tiers">
    ${stages.map((st) => `
    <section class="sprint-unit">
      <div style="font-weight:700;font-size:.95rem;margin-bottom:8px">${esc(st.name)}</div>
      <div class="sprint-qlist">
        ${st.items.map((d) => {
          const done = doneMap[d.day];
          const hasDraft = !done && (drafts[d.day] || '').trim().length > 0;
          return `
          <button class="sprint-qcard ${done ? 'done' : ''}" data-wday="${d.day}">
            <span class="tag ${done ? 'green' : d.day === nextItem.day ? 'blue' : ''}" style="flex:none">N${d.day}</span>
            <div class="grow" style="min-width:0">
              <div style="font-weight:600;font-size:.88rem;line-height:1.25">${esc(d.title)}</div>
              <div class="muted" style="font-size:.75rem;margin-top:1px">${esc(d.task)} · ${esc(d.type)} · ≥${d.minWords} từ${hasDraft ? ' · <b>đang viết dở</b>' : ''}</div>
            </div>
            <span class="tag ${done ? 'green' : ''}" style="flex:none">${done ? `✓ ${done.words}t` : '›'}</span>
          </button>`;
        }).join('')}
      </div>
    </section>`).join('')}
  </div>`;

  el.querySelector('#wdNextBtn').onclick = () => { activeDay = nextItem.day; viewDaily(el, ctx); window.scrollTo?.(0, 0); };
  el.querySelectorAll('[data-wday]').forEach((b) => {
    b.onclick = () => { activeDay = Number(b.dataset.wday); viewDaily(el, ctx); window.scrollTo?.(0, 0); };
  });
}

function tableHTML(tbl) {
  if (!tbl || !tbl.headers) return '';
  return `<table class="sprint-table"><thead><tr>${tbl.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderEditor(el, it, doneMap, drafts, ctx) {
  const savedRec = doneMap[it.day];
  const initialText = drafts[it.day] ?? savedRec?.text ?? '';
  const wc0 = wordsOf(initialText).length;
  const kwHtml = (txt) => {
    const low = (txt || '').toLowerCase();
    return (it.keywords || []).map((k) => `<span class="tag ${low.includes(k.toLowerCase()) ? 'green' : ''}">${esc(k)}</span>`).join(' ');
  };

  el.innerHTML = `
  <div class="row" style="margin-bottom:8px">
    <button class="btn" id="wdBack" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Danh sách 14 ngày</button>
    <span class="grow"></span>
    <span class="tag blue">Ngày ${it.day} · ${esc(it.level)}</span>
  </div>
  <div class="card">
    <div class="row small muted" style="margin-bottom:4px">
      <span class="tag purple">${esc(it.task)} · ${esc(it.type)}</span>
      <span class="grow"></span>
      <span>Mục tiêu ≥ ${it.minWords} từ</span>
    </div>
    <div style="font-weight:700;font-size:1rem;margin:4px 0 6px">${esc(it.title)}</div>
    <div class="small" style="line-height:1.5;margin-bottom:8px">${esc(it.prompt)}</div>
    ${it.table ? tableHTML(it.table) : ''}
    ${it.outline?.length ? `<details class="toggle" style="margin-top:6px"><summary class="small muted">🧭 Dàn ý gợi ý (${it.outline.length} bước)</summary><ol class="small muted" style="margin:6px 0 0 18px;padding:0">${it.outline.map((o) => `<li style="margin-bottom:4px">${esc(o)}</li>`).join('')}</ol></details>` : ''}
    <div class="small muted" style="margin-top:8px">Từ vựng / Từ nối nên dùng: <span id="wdKw">${kwHtml(initialText)}</span></div>
  </div>
  <textarea id="wdTxt" style="font-family:var(--serif);font-size:1rem;min-height:220px;line-height:1.6" placeholder="Viết bài tiếng Anh của bạn tại đây (tối thiểu ${it.minWords} từ)…">${esc(initialText)}</textarea>
  <div class="row small" style="margin:6px 0 10px">
    <span id="wdWc" style="font-weight:600;color:${wc0 >= it.minWords ? 'var(--green)' : 'var(--muted)'}">${wc0}/${it.minWords} từ</span>
    <span class="grow"></span>
    <button class="btn" id="wdQual" style="min-height:32px;padding:2px 10px;font-size:.82rem">🔍 Đánh giá nhanh</button>
  </div>
  <div id="wdQualOut"></div>
  <div class="row" style="margin-top:10px">
    <button class="btn primary grow" id="wdSubmit" ${wc0 < it.minWords ? 'disabled' : ''}>
      ${wc0 < it.minWords ? `Cần thêm ${it.minWords - wc0} từ để nộp` : savedRec ? `Cập nhật bài (${wc0} từ)` : `Nộp bài & Nhận EXP (${wc0} từ)`}
    </button>
    <button class="btn grow" id="wdGemini" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)" ${wc0 < 15 ? 'disabled' : ''}>
      ✨ Chấm bài với Google Gemini
    </button>
  </div>
  <p class="muted small" style="margin-top:8px">💡 Bấm <b>✨ Chấm bài với Google Gemini</b>: app tự sao chép đề + bài viết + lệnh chấm giám khảo 4 tiêu chí rồi mở thẳng <b>gemini.google.com</b> — bạn chỉ cần <b>Dán (Paste)</b> là nhận điểm Band & sửa chi tiết từng câu!</p>`;

  const ta = el.querySelector('#wdTxt');
  const wcEl = el.querySelector('#wdWc');
  const kwEl = el.querySelector('#wdKw');
  const subBtn = el.querySelector('#wdSubmit');
  const gemBtn = el.querySelector('#wdGemini');
  const qualOut = el.querySelector('#wdQualOut');

  el.querySelector('#wdBack').onclick = () => { activeDay = null; viewDaily(el, ctx); };
  ta.oninput = () => {
    const val = ta.value;
    const n = wordsOf(val).length;
    wcEl.textContent = `${n}/${it.minWords} từ`;
    wcEl.style.color = n >= it.minWords ? 'var(--green)' : 'var(--muted)';
    kwEl.innerHTML = kwHtml(val);
    subBtn.disabled = n < it.minWords;
    subBtn.textContent = n < it.minWords ? `Cần thêm ${it.minWords - n} từ để nộp` : savedRec ? `Cập nhật bài (${n} từ)` : `Nộp bài & Nhận EXP (${n} từ)`;
    gemBtn.disabled = n < 15;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      updateMeta('writeDailyDrafts', (m) => ({ ...(m || {}), [it.day]: val }), {});
    }, 350);
  };

  el.querySelector('#wdQual').onclick = () => {
    qualOut.innerHTML = qualityReportHTML(ta.value, { mode: it.minWords >= 140 ? 'essay' : 'paragraph', minWords: it.minWords, task: it.task });
  };

  gemBtn.onclick = () => openGeminiGrader({
    task: `${it.task} (Ngày ${it.day})`,
    type: it.type,
    level: it.level,
    prompt: it.prompt,
    text: ta.value,
  }, toast);

  subBtn.onclick = async () => {
    const text = ta.value.trim();
    const n = wordsOf(text).length;
    if (n < it.minWords) return;
    subBtn.disabled = true;
    await updateMeta('writeDailyDone', (m) => ({ ...(m || {}), [it.day]: { ts: Date.now(), words: n, text } }), {});
    await updateMeta('writeDailyDrafts', (m) => { const x = { ...(m || {}) }; delete x[it.day]; return x; }, {});
    const msg = await ctx?.onSubmit?.(it, text, !savedRec);
    qualOut.innerHTML = `<div class="callout blue"><div class="ci">✅</div><div class="grow small"><b>Đã lưu bài Ngày ${it.day} (${n} từ)!</b> ${esc(msg || '')} Bấm <b>✨ Chấm bài với Google Gemini</b> ngay bên dưới để nhận phân tích Band chi tiết.</div></div>`
      + qualityReportHTML(text, { mode: it.minWords >= 140 ? 'essay' : 'paragraph', minWords: it.minWords, task: it.task });
    subBtn.textContent = `Đã nộp (${n} từ) ✓`;
  };
}
