// Chiến dịch Ôn Cấp Tốc Complete IELTS (Bands 4–5) — Unit 1–4 (v1.55.0).
// 4 Chương × 5 Quest (Từ vựng, Ngữ pháp Bug-Fix, Phát âm, Phân tích Viết, Boss Fight 10 câu).
// Mở khóa tự do cả 4 Unit; mọi câu hỏi có giải thích tiếng Việt ngay khi trả lời.
import { esc, shuffle, norm, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { speak } from './speech.js';

const QUEST_ORDER = [
  { key: 'vocab', icon: '📚', label: 'Từ vựng' },
  { key: 'grammar', icon: '🛠️', label: 'Sửa lỗi Ngữ pháp' },
  { key: 'pronunciation', icon: '🎙️', label: 'Phát âm' },
  { key: 'writing', icon: '✍️', label: 'Phân tích Viết' },
  { key: 'boss', icon: '👹', label: 'Boss Fight' },
];

let DATA = null;
async function loadData() {
  if (DATA) return DATA;
  const r = await fetch('./data/sprint-u14.json');
  if (!r.ok) throw new Error('Không tải được dữ liệu Chiến dịch Unit 1–4.');
  DATA = await r.json();
  return DATA;
}

let activeRun = null; // { unit, qKey, quest, idx, score, hearts, answered, ctx }

export function resetSprint() { activeRun = null; }

export async function viewSprint(el, ctx) {
  let data;
  try {
    data = await loadData();
  } catch (e) {
    el.innerHTML = `<div class="callout red"><div class="ci">⚠️</div><div class="grow small">${esc(e.message)}</div></div>`;
    return;
  }
  const prog = (await getMeta('sprintU14', { done: {} })) || { done: {} };
  if (activeRun) return renderQuestion(el, activeRun);
  renderHub(el, data, prog, ctx);
}

function renderHub(el, data, prog, ctx) {
  const doneMap = prog.done || {};
  const totalQuests = data.units.length * QUEST_ORDER.length;
  const doneCount = Object.values(doneMap).filter((x) => x && x.pass).length;
  const bossCount = data.units.filter((u) => doneMap[`${u.id}:boss`]?.pass).length;

  el.innerHTML = `
  <div class="card">
    <div class="row">
      <div class="grow">
        <h2 style="margin:0">⚡ ${esc(data.title)}</h2>
        <div class="muted small" style="margin-top:2px">${esc(data.subtitle)}</div>
      </div>
      <span class="tag blue">${doneCount}/${totalQuests} Quest</span>
    </div>
    <div class="progress" style="margin:10px 0 6px"><i style="width:${Math.round((doneCount / totalQuests) * 100)}%"></i></div>
    <div class="row small muted">
      <span>🏆 Boss đã hạ: <b>${bossCount}/${data.units.length}</b></span>
      <span class="grow"></span>
      <span>🔓 Mở tự do cả 4 Unit</span>
    </div>
  </div>
  <div class="sprint-units">
    ${data.units.map((u) => {
      const uDone = QUEST_ORDER.filter((q) => doneMap[`${u.id}:${q.key}`]?.pass).length;
      const bossWin = !!doneMap[`${u.id}:boss`]?.pass;
      return `
      <section class="sprint-unit">
        <div class="sprint-uhead">
          <div class="sprint-uem">${u.em}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:.98rem">Unit ${u.num}: ${esc(u.title)}</div>
            <div class="muted small">${esc(u.vi)} · ${uDone}/5 hoàn thành</div>
          </div>
          ${bossWin ? '<span class="tag green">🏆 Hạ Boss</span>' : `<span class="tag">${uDone}/5</span>`}
        </div>
        <div class="sprint-qlist">
          ${QUEST_ORDER.map((meta) => {
            const q = u.quests[meta.key];
            const st = doneMap[`${u.id}:${meta.key}`];
            const isBoss = meta.key === 'boss';
            return `
            <button class="sprint-qcard ${st?.pass ? 'done' : ''} ${isBoss ? 'boss' : ''}" data-run="${u.id}:${meta.key}">
              <span style="font-size:1.2rem;flex:none">${meta.icon}</span>
              <div class="grow" style="min-width:0">
                <div style="font-weight:600;font-size:.9rem;line-height:1.25">${esc(q.title)}</div>
                <div class="muted" style="font-size:.76rem;line-height:1.3;margin-top:1px">${esc(q.desc)}</div>
              </div>
              <span class="tag ${st?.pass ? 'green' : isBoss ? 'yellow' : ''}" style="flex:none">
                ${st ? `${st.best}/${st.total}` : `${q.items.length} câu`}
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}
  </div>`;

  el.querySelectorAll('[data-run]').forEach((btn) => {
    btn.onclick = () => {
      const [uid, qKey] = btn.dataset.run.split(':');
      const unit = data.units.find((x) => x.id === uid);
      const quest = unit?.quests?.[qKey];
      if (!unit || !quest) return;
      activeRun = {
        unit,
        qKey,
        quest,
        idx: 0,
        score: 0,
        hearts: qKey === 'boss' ? 3 : 99,
        maxHearts: 3,
        answered: false,
        ctx,
      };
      renderQuestion(el, activeRun);
      window.scrollTo?.(0, 0);
    };
  });
}

function tableHTML(tbl) {
  if (!tbl || !tbl.headers) return '';
  return `<table class="sprint-table"><thead><tr>${tbl.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderQuestion(el, run) {
  const { unit, qKey, quest, idx } = run;
  const total = quest.items.length;
  const isBoss = qKey === 'boss';
  if (idx >= total || (isBoss && run.hearts <= 0)) return finishRun(el, run);

  const it = quest.items[idx];
  run.answered = false;
  const bossHpLeft = Math.max(0, total - run.score);
  const heartsStr = '❤️'.repeat(Math.max(0, run.hearts)) + '🖤'.repeat(Math.max(0, run.maxHearts - run.hearts));

  el.innerHTML = `
  <div class="row" style="margin-bottom:8px">
    <button class="btn" id="spExit" style="min-height:34px;padding:4px 10px;font-size:.84rem">← Danh sách Unit</button>
    <span class="grow"></span>
    <span class="tag blue">Unit ${unit.num} · ${idx + 1}/${total}</span>
  </div>
  <div class="progress"><i style="width:${Math.round((idx / total) * 100)}%"></i></div>
  ${isBoss ? `
  <div class="sprint-boss-hud">
    <div>
      <div style="font-weight:700;font-size:.92rem">👹 ${esc(quest.title)}</div>
      <div class="hpbar" style="width:160px"><i style="width:${Math.round((bossHpLeft / total) * 100)}%"></i></div>
      <div class="muted" style="font-size:.74rem">HP Boss: ${bossHpLeft}/${total}</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:1.05rem">${heartsStr}</div>
      <div class="muted" style="font-size:.74rem">Đúng: <b>${run.score}</b>/${idx}</div>
    </div>
  </div>` : ''}
  <div class="card">
    <div class="row" style="margin-bottom:8px;align-items:flex-start">
      <div class="grow" style="font-weight:600;font-size:1rem;line-height:1.4">${esc(it.q)}</div>
      ${it.speak ? `<button class="btn" id="spSpeak" style="min-height:34px;padding:4px 10px;font-size:.84rem" aria-label="Nghe phát âm">🔊 Nghe</button>` : ''}
    </div>
    ${it.table ? tableHTML(it.table) : ''}
    <div id="spBody"></div>
    <div id="spFeed"></div>
  </div>`;

  el.querySelector('#spExit').onclick = () => {
    activeRun = null;
    viewSprint(el, run.ctx);
  };
  const spBtn = el.querySelector('#spSpeak');
  if (spBtn) spBtn.onclick = () => speak(it.speak);

  const body = el.querySelector('#spBody');
  const feed = el.querySelector('#spFeed');

  const doneOne = (ok, customMsg = '') => {
    if (run.answered) return;
    run.answered = true;
    if (ok) run.score += 1;
    else if (isBoss) run.hearts = Math.max(0, run.hearts - 1);
    const dead = isBoss && run.hearts <= 0;
    feed.innerHTML = `
      <div class="explain" style="border-left-color:${ok ? 'var(--green)' : 'var(--red)'};background:${ok ? 'var(--green-bg)' : 'var(--red-bg)'}">
        <b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng'}</b>${customMsg ? ` · ${esc(customMsg)}` : ''}<br>
        ${esc(it.explain || '')}
      </div>
      <button class="btn primary block" id="spNext" style="margin-top:10px">
        ${dead ? 'Xem kết quả trận Boss →' : idx + 1 >= total ? 'Hoàn thành nhiệm vụ →' : 'Câu tiếp theo →'}
      </button>`;
    const nextBtn = feed.querySelector('#spNext');
    nextBtn.onclick = () => {
      run.idx += 1;
      renderQuestion(el, run);
    };
    nextBtn.focus?.();
  };

  if (it.type === 'mcq') renderMcq(body, it, doneOne);
  else if (it.type === 'fill') renderFill(body, it, doneOne);
  else if (it.type === 'spot') renderSpot(body, it, doneOne);
  else if (it.type === 'match') renderMatch(body, it, doneOne);
  else if (it.type === 'sort') renderSort(body, it, doneOne);
  else if (it.type === 'multi') renderMulti(body, it, doneOne);
  else if (it.type === 'order') renderOrder(body, it, doneOne);
}

function renderMcq(body, it, doneOne) {
  const indexed = shuffle(it.opts.map((text, i) => ({ text, ok: i === it.a })));
  body.innerHTML = `<div class="opts">${indexed.map((o, i) => `<button class="btn opt" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`;
  const btns = [...body.querySelectorAll('button')];
  btns.forEach((b, i) => {
    b.onclick = () => {
      btns.forEach((x, j) => {
        x.disabled = true;
        if (indexed[j].ok) x.classList.add('right');
      });
      if (!indexed[i].ok) b.classList.add('wrong');
      doneOne(indexed[i].ok);
    };
  });
}

function renderFill(body, it, doneOne) {
  body.innerHTML = `
    <div class="row" style="margin-top:6px">
      <input type="text" id="spInp" placeholder="Nhập đáp án..." autocomplete="off" autocapitalize="none" spellcheck="false" class="grow">
      <button class="btn primary" id="spChk">Kiểm tra</button>
    </div>`;
  const inp = body.querySelector('#spInp');
  const chk = body.querySelector('#spChk');
  const submit = () => {
    const val = norm(inp.value);
    if (!val) { toast('Hãy nhập đáp án trước nhé'); return; }
    const ok = it.a.some((ans) => norm(ans) === val);
    inp.disabled = true; chk.disabled = true;
    doneOne(ok, ok ? '' : `Đáp án đúng: ${it.a[0]}`);
  };
  chk.onclick = submit;
  inp.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
  inp.focus?.();
}

function renderSpot(body, it, doneOne) {
  const words = it.s.split(/\s+/);
  let picked = false;
  body.innerHTML = `
    <div class="muted small" style="margin-bottom:4px">Bước 1: Chạm vào từ bị SAI trong câu</div>
    <div class="sprint-words">${words.map((w, i) => `<button class="sprint-wbtn" data-wi="${i}">${esc(w)}</button>`).join('')}</div>
    <div id="spFix"></div>`;
  const wbtns = [...body.querySelectorAll('[data-wi]')];
  const fixBox = body.querySelector('#spFix');
  wbtns.forEach((b) => {
    b.onclick = () => {
      if (picked) return;
      const wi = Number(b.dataset.wi);
      if (wi !== it.w) {
        b.classList.add('bad');
        toast('Chưa phải từ này — thử chạm từ khác nhé!');
        return;
      }
      picked = true;
      wbtns.forEach((x) => { x.disabled = true; });
      b.classList.add('sel');
      const opts = shuffle(it.fix.map((text, i) => ({ text, ok: i === it.a })));
      fixBox.innerHTML = `<div class="muted small" style="margin:8px 0 6px">Bước 2: Chọn cách sửa đúng cho "<b>${esc(words[wi])}</b>"</div>
        <div class="opts">${opts.map((o, i) => `<button class="btn opt" data-fi="${i}">${esc(o.text)}</button>`).join('')}</div>`;
      const fbtns = [...fixBox.querySelectorAll('[data-fi]')];
      fbtns.forEach((fb, i) => {
        fb.onclick = () => {
          fbtns.forEach((x, j) => { x.disabled = true; if (opts[j].ok) x.classList.add('right'); });
          if (!opts[i].ok) fb.classList.add('wrong');
          doneOne(opts[i].ok);
        };
      });
    };
  });
}

function renderMatch(body, it, doneOne) {
  const left = shuffle(it.pairs.map((p, i) => ({ id: i, text: p[0] })));
  const right = shuffle(it.pairs.map((p, i) => ({ id: i, text: p[1] })));
  let selL = null;
  let mistakes = 0;
  let solved = 0;

  body.innerHTML = `
    <div class="muted small" style="margin-bottom:6px">Chạm 1 ô bên trái rồi chạm nghĩa/đồng nghĩa tương ứng bên phải</div>
    <div class="match">
      <div style="display:flex;flex-direction:column;gap:6px">${left.map((x) => `<button class="btn" data-ml="${x.id}">${esc(x.text)}</button>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${right.map((x) => `<button class="btn" data-mr="${x.id}">${esc(x.text)}</button>`).join('')}</div>
    </div>`;

  const lBtns = [...body.querySelectorAll('[data-ml]')];
  const rBtns = [...body.querySelectorAll('[data-mr]')];

  lBtns.forEach((b) => {
    b.onclick = () => {
      if (b.classList.contains('gone')) return;
      lBtns.forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      selL = b;
    };
  });
  rBtns.forEach((rb) => {
    rb.onclick = () => {
      if (!selL || rb.classList.contains('gone')) return;
      const ok = selL.dataset.ml === rb.dataset.mr;
      if (ok) {
        selL.classList.remove('sel');
        selL.classList.add('gone');
        rb.classList.add('gone');
        selL = null;
        solved += 1;
        if (solved >= it.pairs.length) {
          doneOne(mistakes <= 2, mistakes === 0 ? 'Ghép chuẩn 100%!' : `Nhầm ${mistakes} lần`);
        }
      } else {
        mistakes += 1;
        rb.classList.add('shake');
        setTimeout(() => rb.classList.remove('shake'), 320);
      }
    };
  });
}

function renderSort(body, it, doneOne) {
  const rows = shuffle(it.items.map((x, i) => ({ id: i, text: x[0], ans: x[1] })));
  const picks = new Array(rows.length).fill(-1);

  body.innerHTML = `
    <div class="gc-sort">
      ${rows.map((r, ri) => `
      <div class="gc-srow" data-sr="${ri}">
        <div class="row" style="justify-content:space-between">
          <span style="font-weight:500">${esc(r.text)}</span>
          ${/^[a-zA-Z\s()'-]+$/.test(r.text) && r.text.length <= 24 ? `<button class="spk" data-say="${esc(r.text.replace(/\s*\(.*?\)/g, ''))}" aria-label="Nghe">🔊</button>` : ''}
        </div>
        <div class="gc-seg">
          ${it.bins.map((b, bi) => `<button data-pick="${ri}:${bi}">${esc(b)}</button>`).join('')}
        </div>
      </div>`).join('')}
    </div>
    <button class="btn primary block" id="spSortChk" style="margin-top:10px">Kiểm tra phân loại</button>`;

  body.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => speak(b.dataset.say); });
  body.querySelectorAll('[data-pick]').forEach((b) => {
    b.onclick = () => {
      const [ri, bi] = b.dataset.pick.split(':').map(Number);
      picks[ri] = bi;
      const rowEl = body.querySelector(`[data-sr="${ri}"]`);
      rowEl.querySelectorAll('[data-pick]').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
    };
  });
  body.querySelector('#spSortChk').onclick = (e) => {
    if (picks.includes(-1)) { toast('Hãy chọn nhóm cho tất cả các mục nhé'); return; }
    e.currentTarget.disabled = true;
    let rightN = 0;
    rows.forEach((r, ri) => {
      const rowEl = body.querySelector(`[data-sr="${ri}"]`);
      const ok = picks[ri] === r.ans;
      if (ok) rightN += 1;
      rowEl.classList.add(ok ? 'good' : 'bad');
      rowEl.querySelectorAll('[data-pick]').forEach((x) => {
        x.disabled = true;
        const bi = Number(x.dataset.pick.split(':')[1]);
        if (bi === r.ans) x.classList.add('ans');
      });
    });
    doneOne(rightN === rows.length, `Đúng ${rightN}/${rows.length} mục`);
  };
}

function renderMulti(body, it, doneOne) {
  const sel = new Set();
  body.innerHTML = `
    <div class="muted small" style="margin-bottom:4px">Chạm để chọn (hoặc bỏ chọn) tất cả các từ cần nhấn mạnh:</div>
    <div class="sprint-words">${it.words.map((w, i) => `<button class="sprint-wbtn" data-mi="${i}">${esc(w)}</button>`).join('')}</div>
    <button class="btn primary block" id="spMultiChk" style="margin-top:8px">Kiểm tra (${it.a.length} từ)</button>`;

  const btns = [...body.querySelectorAll('[data-mi]')];
  btns.forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.mi);
      if (sel.has(i)) { sel.delete(i); b.classList.remove('sel'); }
      else { sel.add(i); b.classList.add('sel'); }
    };
  });
  body.querySelector('#spMultiChk').onclick = (e) => {
    if (!sel.size) { toast('Hãy chọn ít nhất 1 từ nhé'); return; }
    e.currentTarget.disabled = true;
    const ansSet = new Set(it.a);
    let exact = sel.size === ansSet.size && [...sel].every((x) => ansSet.has(x));
    btns.forEach((b) => {
      const i = Number(b.dataset.mi);
      b.disabled = true;
      b.classList.remove('sel');
      if (ansSet.has(i)) b.classList.add('ok');
      else if (sel.has(i)) b.classList.add('bad');
    });
    doneOne(exact, exact ? '' : `Các từ cần nhấn: ${it.a.map((i) => it.words[i]).join(', ')}`);
  };
}

function renderOrder(body, it, doneOne) {
  const pool = shuffle(it.steps.map((text, i) => ({ id: i, text })));
  const picked = [];

  const redraw = () => {
    body.innerHTML = `
      <div class="muted small" style="margin-bottom:4px">Thứ tự bạn chọn (chạm vào mục đã chọn để bỏ ra):</div>
      <div class="sprint-order-slot">
        ${picked.length ? picked.map((p, idx) => `<button class="sprint-order-chip" data-rm="${idx}"><b>${idx + 1}.</b><span>${esc(p.text)}</span></button>`).join('') : '<span class="muted small">Chạm các khối bên dưới theo đúng thứ tự từ Mở bài → Kết bài...</span>'}
      </div>
      <div class="sprint-order-list">
        ${pool.map((p) => {
          const used = picked.some((x) => x.id === p.id);
          return `<button class="sprint-order-item ${used ? 'picked' : ''}" data-add="${p.id}" ${used ? 'disabled' : ''}>${esc(p.text)}</button>`;
        }).join('')}
      </div>
      <button class="btn primary block" id="spOrdChk" style="margin-top:8px" ${picked.length < pool.length ? 'disabled' : ''}>Kiểm tra dàn bài</button>`;

    body.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => {
        const item = pool.find((x) => x.id === Number(b.dataset.add));
        if (item) { picked.push(item); redraw(); }
      };
    });
    body.querySelectorAll('[data-rm]').forEach((b) => {
      b.onclick = () => { picked.splice(Number(b.dataset.rm), 1); redraw(); };
    });
    const chk = body.querySelector('#spOrdChk');
    if (chk) chk.onclick = () => {
      const ok = picked.every((p, idx) => p.id === idx);
      chk.disabled = true;
      body.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      doneOne(ok, ok ? 'Xếp chuẩn dàn bài!' : 'Thứ tự chuẩn: ' + it.steps.map((s, i) => `${i + 1}) ${s.split(':')[0]}`).join(' → '));
    };
  };
  redraw();
}

async function finishRun(el, run) {
  const { unit, qKey, quest, score, ctx } = run;
  const total = quest.items.length;
  const isBoss = qKey === 'boss';
  const ratio = total ? score / total : 0;
  const passed = isBoss ? (run.hearts > 0 && ratio >= (quest.passRate || 0.7)) : ratio >= 0.6;
  const key = `${unit.id}:${qKey}`;

  await updateMeta('sprintU14', (m) => {
    const prev = m?.done?.[key];
    const best = Math.max(prev?.best || 0, score);
    return {
      ...(m || {}),
      done: {
        ...(m?.done || {}),
        [key]: { best, total, pass: !!(prev?.pass || passed), ts: Date.now() },
      },
    };
  }, { done: {} });

  let rewardMsg = '';
  if (ctx?.onQuestDone) {
    rewardMsg = await ctx.onQuestDone({ unitId: unit.id, qKey, sk: quest.sk || 'voc', score, total, isBoss, passed });
  }

  activeRun = null;
  el.innerHTML = `
  <div class="card center" style="padding:24px 18px">
    <div style="font-size:3rem;line-height:1">${passed ? (isBoss ? '🏆' : '🎉') : '💪'}</div>
    <h2 style="margin:10px 0 4px">${passed ? (isBoss ? `Hạ gục ${esc(quest.title)}!` : 'Hoàn thành Nhiệm vụ!') : 'Chưa đạt mốc — Thử lại nhé!'}</h2>
    <div class="muted">Unit ${unit.num}: ${esc(unit.title)} · <b>${score}/${total}</b> câu đúng (${Math.round(ratio * 100)}%)</div>
    ${rewardMsg ? `<div class="rwline">${esc(rewardMsg)}</div>` : ''}
    <div class="row" style="margin-top:16px;justify-content:center">
      <button class="btn primary" id="spBackHub">← Về Chiến dịch Unit 1–4</button>
      <button class="btn" id="spRetry">Chơi lại nhiệm vụ này</button>
    </div>
  </div>`;

  el.querySelector('#spBackHub').onclick = () => viewSprint(el, ctx);
  el.querySelector('#spRetry').onclick = () => {
    activeRun = { unit, qKey, quest, idx: 0, score: 0, hearts: isBoss ? 3 : 99, maxHearts: 3, answered: false, ctx };
    renderQuestion(el, activeRun);
  };
}
