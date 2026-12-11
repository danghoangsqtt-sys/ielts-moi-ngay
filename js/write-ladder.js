// Lộ trình Viết từ gốc → IELTS (v1.56.0 · 4 Tầng từ Câu → Nối câu/Paraphrase → Đoạn PEEL → Micro-Tasks).
// Mở khóa tự do cả 4 tầng (Tầng 1 gắn nhãn "Nên làm trước"); kiểm tra cục bộ thông minh + đối chiếu bài mẫu.
import { esc, shuffle, norm, wordsOf, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { qualityReportHTML } from './write-check.js';

let DATA = null;
async function loadData() {
  if (DATA) return DATA;
  const r = await fetch('./data/writing/ladder.json');
  if (!r.ok) throw new Error('Không tải được dữ liệu Luyện viết từ gốc.');
  DATA = await r.json();
  return DATA;
}

let active = null; // { tier, mission, idx, wordsWritten, ctx }
export function resetLadder() { active = null; }

export async function viewLadder(el, ctx) {
  let data;
  try {
    data = await loadData();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const prog = (await getMeta('writeLadder', { done: {} })) || { done: {} };
  if (active) return renderStep(el, active);
  renderHub(el, data, prog, ctx);
}

function renderHub(el, data, prog, ctx) {
  const doneMap = prog.done || {};
  const allMissions = data.tiers.flatMap((t) => t.missions);
  const doneCount = allMissions.filter((m) => doneMap[m.id]).length;

  el.innerHTML = `
  <div class="card">
    <div class="row">
      <div class="grow">
        <h2 style="margin:0">🌱 ${esc(data.title)}</h2>
        <div class="muted small" style="margin-top:2px">${esc(data.subtitle)}</div>
      </div>
      <span class="tag blue">${doneCount}/${allMissions.length} nhiệm vụ</span>
    </div>
    <div class="progress" style="margin:10px 0 4px"><i style="width:${Math.round((doneCount / allMissions.length) * 100)}%"></i></div>
    <div class="muted small">🔓 Mở tự do cả 6 tầng (Tầng 1–4 cơ bản · Tầng 5–6 nâng cao & tự chấm bài) · Mỗi nhiệm vụ 2–4 phút.</div>
  </div>
  <div class="wl-tiers">
    ${data.tiers.map((t) => {
      const tDone = t.missions.filter((m) => doneMap[m.id]).length;
      return `
      <section class="sprint-unit">
        <div class="sprint-uhead">
          <div class="sprint-uem">${t.em}</div>
          <div class="grow">
            <div class="row" style="gap:6px">
              <b style="font-size:.96rem">${esc(t.title)}</b>
              <span class="tag ${t.num === 1 ? 'blue' : ''}">${esc(t.badge)}</span>
            </div>
            <div class="muted small" style="margin-top:2px">${esc(t.goal)}</div>
          </div>
          <span class="tag ${tDone === t.missions.length ? 'green' : ''}">${tDone}/${t.missions.length}</span>
        </div>
        <div class="sprint-qlist">
          ${t.missions.map((m) => {
            const st = doneMap[m.id];
            return `
            <button class="sprint-qcard ${st ? 'done' : ''}" data-wl="${t.id}:${m.id}">
              <span style="font-size:1.2rem;flex:none">${m.icon}</span>
              <div class="grow" style="min-width:0">
                <div style="font-weight:600;font-size:.9rem;line-height:1.25">${esc(m.title)}</div>
                <div class="muted" style="font-size:.76rem;line-height:1.3;margin-top:1px">${esc(m.desc)}</div>
              </div>
              <span class="tag ${st ? 'green' : ''}" style="flex:none">${st ? '✓ Xong' : esc(m.minTime)}</span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}
  </div>
  <div class="callout blue" style="margin-top:4px;align-items:center">
    <div class="ci">🚀</div>
    <div class="grow small"><b>Sẵn sàng viết trọn bài 150–250 từ?</b> Khi quen tay ở các tầng trên, chuyển sang viết đủ 4 đoạn có khung gợi ý & máy đánh giá chất lượng tự động.</div>
    <button class="btn primary" id="wlGoBuild" style="flex:none">Sang Từng bước →</button>
  </div>`;

  el.querySelectorAll('[data-wl]').forEach((b) => {
    b.onclick = () => {
      const [tid, mid] = b.dataset.wl.split(':');
      const tier = data.tiers.find((x) => x.id === tid);
      const mission = tier?.missions?.find((x) => x.id === mid);
      if (!tier || !mission) return;
      active = { tier, mission, idx: 0, wordsWritten: 0, ctx };
      renderStep(el, active);
      window.scrollTo?.(0, 0);
    };
  });
  el.querySelector('#wlGoBuild')?.addEventListener('click', () => ctx?.goTab?.('build'));
}

function tableHTML(tbl) {
  if (!tbl || !tbl.headers) return '';
  return `<table class="sprint-table"><thead><tr>${tbl.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderStep(el, run) {
  const { tier, mission, idx } = run;
  const total = mission.steps.length;
  if (idx >= total) return finishMission(el, run);
  const st = mission.steps[idx];

  el.innerHTML = `
  <div class="row" style="margin-bottom:8px">
    <button class="btn" id="wlExit" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Lộ trình 6 Tầng</button>
    <span class="grow"></span>
    <span class="tag blue">Tầng ${tier.num} · Bước ${idx + 1}/${total}</span>
  </div>
  <div class="progress"><i style="width:${Math.round((idx / total) * 100)}%"></i></div>
  <div class="card">
    <div class="small muted" style="margin-bottom:4px">${mission.icon} ${esc(mission.title)}</div>
    <div style="font-weight:600;font-size:1rem;line-height:1.4;margin-bottom:8px">${esc(st.q)}</div>
    ${st.table ? tableHTML(st.table) : ''}
    ${st.guide ? `<div class="note" style="margin:6px 0 10px">💡 ${esc(st.guide)}</div>` : ''}
    <div id="wlBody"></div>
    <div id="wlFeed"></div>
  </div>`;

  el.querySelector('#wlExit').onclick = () => {
    active = null;
    viewLadder(el, run.ctx);
  };

  const body = el.querySelector('#wlBody');
  const feed = el.querySelector('#wlFeed');

  const stepDone = (ok, extraHtml = '', wordsAdded = 0) => {
    run.wordsWritten += wordsAdded;
    feed.innerHTML = `
      <div class="explain" style="border-left-color:${ok ? 'var(--green)' : 'var(--yellow-tx)'};background:${ok ? 'var(--green-bg)' : 'var(--yellow-bg)'}">
        <b>${ok ? '✅ Rất tốt!' : '💡 Ghi chú học nhanh'}</b><br>
        ${extraHtml ? `${extraHtml}<br>` : ''}${esc(st.explain || '')}
      </div>
      <button class="btn primary block" id="wlNext" style="margin-top:10px">
        ${idx + 1 >= total ? 'Hoàn thành nhiệm vụ & Nhận EXP →' : 'Bước tiếp theo →'}
      </button>`;
    const nxt = feed.querySelector('#wlNext');
    nxt.onclick = () => { run.idx += 1; renderStep(el, run); };
    nxt.focus?.();
  };

  if (st.type === 'order') renderOrder(body, st, stepDone);
  else if (st.type === 'fill') renderFill(body, st, stepDone);
  else if (st.type === 'spot') renderSpot(body, st, stepDone);
  else if (st.type === 'mcq') renderMcq(body, st, stepDone);
  else if (st.type === 'write1') renderWrite1(body, st, stepDone);
  else if (st.type === 'peel') renderPeel(body, st, stepDone);
}

function renderOrder(body, st, stepDone) {
  const pool = shuffle(st.tokens.map((text, i) => ({ id: i, text })));
  const picked = [];
  const isLong = st.tokens.some((t) => t.length > 35);

  const draw = () => {
    body.innerHTML = `
      <div class="muted small" style="margin-bottom:4px">Chạm các khối bên dưới theo đúng thứ tự (chạm khối đã chọn để bỏ ra):</div>
      <div class="sprint-order-slot" style="${isLong ? '' : 'flex-direction:row;flex-wrap:wrap;gap:6px'}">
        ${picked.length
          ? picked.map((p, i) => `<button class="sprint-order-chip" data-rm="${i}">${isLong ? `<b>${i + 1}.</b>` : ''}<span>${esc(p.text)}</span></button>`).join('')
          : '<span class="muted small">Chưa chọn khối nào…</span>'}
      </div>
      <div class="${isLong ? 'sprint-order-list' : 'sprint-words'}">
        ${pool.map((p) => {
          const used = picked.some((x) => x.id === p.id);
          return `<button class="${isLong ? 'sprint-order-item' : 'sprint-wbtn'} ${used ? 'picked' : ''}" data-add="${p.id}" ${used ? 'disabled' : ''}>${esc(p.text)}</button>`;
        }).join('')}
      </div>
      <button class="btn primary block" id="wlOrdChk" style="margin-top:8px" ${picked.length < pool.length ? 'disabled' : ''}>Kiểm tra thứ tự</button>`;

    body.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => {
        const it = pool.find((x) => x.id === Number(b.dataset.add));
        if (it) { picked.push(it); draw(); }
      };
    });
    body.querySelectorAll('[data-rm]').forEach((b) => {
      b.onclick = () => { picked.splice(Number(b.dataset.rm), 1); draw(); };
    });
    body.querySelector('#wlOrdChk')?.addEventListener('click', () => {
      const ok = picked.every((p, i) => p.id === i);
      body.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      const ansLine = isLong ? `Thứ tự chuẩn:<br>${st.tokens.map((x, i) => `${i + 1}. ${esc(x)}`).join('<br>')}` : `Câu chuẩn: <b>${esc(st.tokens.join(' '))}.</b>`;
      stepDone(ok, ok ? (isLong ? 'Đoạn văn ghép chuẩn 100%!' : `<b>${esc(st.tokens.join(' '))}.</b>`) : ansLine);
    });
  };
  draw();
}

function renderFill(body, st, stepDone) {
  body.innerHTML = `
    ${st.hint ? `<div class="muted small" style="margin-bottom:6px">Gợi ý: ${esc(st.hint)}</div>` : ''}
    <div class="row">
      <input type="text" id="wlInp" class="grow" placeholder="Gõ đáp án..." autocomplete="off" autocapitalize="none" spellcheck="false">
      <button class="btn primary" id="wlChk">Kiểm tra</button>
    </div>`;
  const inp = body.querySelector('#wlInp');
  const chk = body.querySelector('#wlChk');
  const go = () => {
    const val = norm(inp.value);
    if (!val) { toast('Hãy gõ đáp án trước nhé'); return; }
    const ok = st.a.some((x) => norm(x) === val);
    inp.disabled = true; chk.disabled = true;
    stepDone(ok, ok ? '' : `Đáp án đúng: <b>${esc(st.a[0])}</b>`);
  };
  chk.onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  inp.focus?.();
}

function renderSpot(body, st, stepDone) {
  const words = st.s.split(/\s+/);
  let found = false;
  body.innerHTML = `
    <div class="muted small" style="margin-bottom:4px">Bước 1: Chạm đúng từ bị SAI</div>
    <div class="sprint-words">${words.map((w, i) => `<button class="sprint-wbtn" data-wi="${i}">${esc(w)}</button>`).join('')}</div>
    <div id="wlFix"></div>`;
  const wbtns = [...body.querySelectorAll('[data-wi]')];
  const fixBox = body.querySelector('#wlFix');
  wbtns.forEach((b) => {
    b.onclick = () => {
      if (found) return;
      const wi = Number(b.dataset.wi);
      if (wi !== st.w) { b.classList.add('bad'); toast('Chưa phải từ này — thử chạm từ khác!'); return; }
      found = true;
      wbtns.forEach((x) => { x.disabled = true; });
      b.classList.add('sel');
      const opts = shuffle(st.fix.map((text, i) => ({ text, ok: i === st.a })));
      fixBox.innerHTML = `<div class="muted small" style="margin:8px 0 6px">Bước 2: Chọn cách sửa đúng cho "<b>${esc(words[wi])}</b>"</div>
        <div class="opts">${opts.map((o, i) => `<button class="btn opt" data-fi="${i}">${esc(o.text)}</button>`).join('')}</div>`;
      const fbtns = [...fixBox.querySelectorAll('[data-fi]')];
      fbtns.forEach((fb, i) => {
        fb.onclick = () => {
          fbtns.forEach((x, j) => { x.disabled = true; if (opts[j].ok) x.classList.add('right'); });
          if (!opts[i].ok) fb.classList.add('wrong');
          stepDone(opts[i].ok);
        };
      });
    };
  });
}

function renderMcq(body, st, stepDone) {
  const opts = shuffle(st.opts.map((text, i) => ({ text, ok: i === st.a })));
  body.innerHTML = `<div class="opts">${opts.map((o, i) => `<button class="btn opt" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`;
  const btns = [...body.querySelectorAll('button')];
  btns.forEach((b, i) => {
    b.onclick = () => {
      btns.forEach((x, j) => { x.disabled = true; if (opts[j].ok) x.classList.add('right'); });
      if (!opts[i].ok) b.classList.add('wrong');
      stepDone(opts[i].ok);
    };
  });
}

function checkWritingHeuristics(text, { minWords = 10, mustAny = [], sourceText = '' }) {
  const trimmed = (text || '').trim();
  const wc = wordsOf(trimmed).length;
  const checks = [];
  checks.push({ ok: wc >= minWords, msg: `Độ dài: ${wc}/${minWords} từ` });
  checks.push({ ok: /^[A-Z]/.test(trimmed), msg: 'Viết hoa chữ cái đầu câu' });
  checks.push({ ok: /[.!?]$/.test(trimmed), msg: 'Có dấu chấm câu ở cuối' });
  if (mustAny.length) {
    const low = trimmed.toLowerCase();
    const hit = mustAny.find((k) => low.includes(k.toLowerCase()));
    checks.push({ ok: !!hit, msg: hit ? `Có dùng từ nối / từ khóa ("${hit}")` : `Nên dùng ít nhất 1 cụm: ${mustAny.slice(0, 4).join(', ')}` });
  }
  if (sourceText) {
    const sWords = new Set(wordsOf(sourceText.toLowerCase()));
    const uWords = wordsOf(trimmed.toLowerCase());
    const overlap = uWords.length ? uWords.filter((w) => sWords.has(w)).length / uWords.length : 1;
    checks.push({ ok: overlap < 0.78, msg: overlap < 0.78 ? 'Đã đổi từ, không chép nguyên văn đề' : 'Hơi giống câu đề gốc — thử thay thêm từ đồng nghĩa nhé!' });
  }
  return { wc, checks, allOk: checks.every((c) => c.ok) };
}

function renderWrite1(body, st, stepDone) {
  body.innerHTML = `
    <textarea id="wlTxt" style="font-family:var(--serif);font-size:1rem;min-height:92px" placeholder="Viết 1 câu hoàn chỉnh của bạn vào đây..."></textarea>
    <div class="row small muted" style="margin:6px 0 8px"><span id="wlWc">0/${st.minWords || 10} từ</span><span class="grow"></span><span>Tối thiểu ${st.minWords || 10} từ để kiểm tra</span></div>
    <button class="btn primary block" id="wlSub" disabled>Kiểm tra câu & Xem câu mẫu</button>`;
  const ta = body.querySelector('#wlTxt');
  const wcEl = body.querySelector('#wlWc');
  const sub = body.querySelector('#wlSub');
  ta.oninput = () => {
    const n = wordsOf(ta.value).length;
    wcEl.textContent = `${n}/${st.minWords || 10} từ`;
    sub.disabled = n < (st.minWords || 10);
  };
  sub.onclick = () => {
    const res = checkWritingHeuristics(ta.value, st);
    ta.disabled = true; sub.disabled = true;
    const listHtml = res.checks.map((c) => `${c.ok ? '✅' : '⚠️'} ${esc(c.msg)}`).join('<br>');
    const modelHtml = `<div class="wbmodel" style="margin:8px 0 4px"><b>✨ Câu mẫu tham khảo:</b><p style="margin-top:4px">${esc(st.model)}</p></div>`;
    stepDone(res.allOk, listHtml + modelHtml, res.wc);
  };
  ta.focus?.();
}

function renderPeel(body, st, stepDone) {
  body.innerHTML = `
    <div class="wl-peel-grid">
      ${st.boxes.map((bx, i) => `
      <div class="wl-pbox">
        <div class="row" style="margin-bottom:4px">
          <label for="wlP_${i}" style="margin:0;font-weight:600;color:var(--text)">${esc(bx.label)}</label>
          <span class="grow"></span>
          <button class="btn" data-starter="${i}" style="min-height:26px;padding:2px 8px;font-size:.76rem">＋ Chèn mở đầu</button>
        </div>
        <textarea id="wlP_${i}" data-pidx="${i}" style="font-family:var(--serif);font-size:.96rem;min-height:74px" placeholder="Ví dụ: ${esc(bx.placeholder)}"></textarea>
        <div class="small muted" id="wlPwc_${i}" style="margin-top:3px">0/${bx.minWords} từ</div>
      </div>`).join('')}
    </div>
    <div class="wl-preview" id="wlPrev" hidden>
      <div class="small muted" style="margin-bottom:4px">📄 Đoạn văn tự ghép của bạn:</div>
      <div id="wlPrevText" style="font-family:var(--serif);line-height:1.6"></div>
    </div>
    <button class="btn primary block" id="wlPeelSub" style="margin-top:10px" disabled>Ghép đoạn, Kiểm tra & Xem đoạn mẫu</button>`;

  const tas = [...body.querySelectorAll('[data-pidx]')];
  const sub = body.querySelector('#wlPeelSub');
  const prev = body.querySelector('#wlPrev');
  const prevText = body.querySelector('#wlPrevText');

  const refresh = () => {
    let allReady = true;
    const parts = [];
    tas.forEach((ta, i) => {
      const n = wordsOf(ta.value).length;
      const need = st.boxes[i].minWords || 8;
      body.querySelector(`#wlPwc_${i}`).textContent = `${n}/${need} từ${n >= need ? ' ✓' : ''}`;
      if (n < need) allReady = false;
      if (ta.value.trim()) parts.push(ta.value.trim());
    });
    if (parts.length) {
      prev.hidden = false;
      prevText.textContent = parts.join(' ');
    } else {
      prev.hidden = true;
    }
    sub.disabled = !allReady;
  };

  body.querySelectorAll('[data-starter]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.starter);
      const ta = tas[i];
      if (!ta.value.trim()) { ta.value = st.boxes[i].starter; refresh(); }
      ta.focus?.();
    };
  });
  tas.forEach((ta) => { ta.oninput = refresh; });

  sub.onclick = () => {
    const combined = tas.map((ta) => ta.value.trim()).filter(Boolean).join(' ');
    const totalMin = st.boxes.reduce((s, b) => s + (b.minWords || 8), 0);
    const res = checkWritingHeuristics(combined, { minWords: totalMin, mustAny: st.mustAny || [] });
    tas.forEach((ta) => { ta.disabled = true; });
    sub.disabled = true;
    body.querySelectorAll('[data-starter]').forEach((b) => { b.disabled = true; });
    const listHtml = res.checks.map((c) => `${c.ok ? '✅' : '⚠️'} ${esc(c.msg)}`).join('<br>');
    const qualHtml = qualityReportHTML(combined, { mode: 'paragraph', minWords: totalMin });
    const modelHtml = `<div class="wbmodel" style="margin:8px 0 4px"><b>✨ Đoạn mẫu chuẩn tham khảo:</b><p style="margin-top:4px">${esc(st.model)}</p></div>`;
    stepDone(res.allOk, listHtml + qualHtml + modelHtml, res.wc);
  };
}

async function finishMission(el, run) {
  const { tier, mission, wordsWritten, ctx } = run;
  await updateMeta('writeLadder', (m) => ({
    ...(m || {}),
    done: { ...(m?.done || {}), [mission.id]: { ts: Date.now(), words: wordsWritten } },
  }), { done: {} });

  let rewardMsg = '';
  if (ctx?.onComplete) {
    rewardMsg = await ctx.onComplete({ mission, wordsWritten });
  }

  active = null;
  el.innerHTML = `
  <div class="card center" style="padding:24px 18px">
    <div style="font-size:3rem;line-height:1">🎉</div>
    <h2 style="margin:10px 0 4px">Hoàn thành: ${esc(mission.title)}!</h2>
    <div class="muted">${esc(tier.title)}${wordsWritten ? ` · Tự viết ${wordsWritten} từ` : ''}</div>
    ${rewardMsg ? `<div class="rwline">${esc(rewardMsg)}</div>` : ''}
    <div class="row" style="margin-top:16px;justify-content:center">
      <button class="btn primary" id="wlBack">← Về Lộ trình 6 Tầng</button>
      ${tier.num >= 4 ? '<button class="btn" id="wlNextBuild">Thử viết trọn bài (Từng bước) →</button>' : ''}
    </div>
  </div>`;
  el.querySelector('#wlBack').onclick = () => viewLadder(el, ctx);
  el.querySelector('#wlNextBuild')?.addEventListener('click', () => ctx?.goTab?.('build'));
}
