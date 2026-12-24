// Xưởng Học Từ vựng qua Tiền tố, Hậu tố & Xác định Từ loại (v3.27.0).
// 3 tab trực quan:
// 1. 🧬 Kho Tiền tố & Hậu tố (14 tiền tố + 16 hậu tố chia rõ 4 từ loại N/V/Adj/Adv, 120 từ IELTS tách sẵn Tiền tố + Gốc + Hậu tố + Lưu SRS).
// 2. 🌱 Bảng Họ từ & Từ loại (24 họ từ IELTS trọng tâm chia 4 cột Danh · Động · Tính · Trạng + mẹo tránh bẫy).
// 3. 🎯 Luyện tập Tiền tố · Hậu tố · Xác định Từ loại (36 bài tập 3 chế độ, cộng nhiệm vụ ngữ pháp + EXP có giới hạn ngày).
import { esc, norm, shuffle, dstr, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { speak } from './speech.js';
import { POS_GUIDE, formatPosBadge } from './morphology.js';

let DATA = null;
const ui = {
  tab: 'affix',      // 'affix' | 'family' | 'drill'
  filter: 'all',     // 'all' | 'pre' | 'n' | 'v' | 'adj' | 'adv'
  q: '',
  drillMode: 'all',  // 'all' | 'affix-build' | 'word-form' | 'pos-id'
  drill: null,
};

const DRILL_PAID_CAP = 12;

export async function loadAffixData() {
  if (DATA) return DATA;
  const r = await fetch('./data/vocab/affixes.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  DATA = await r.json();
  return DATA;
}

export function resetAffixLab() {
  ui.drill = null;
}

function fmtBold(text) {
  return String(text || '').split(/(\*\*[^*]+\*\*)/g).map((p) => (
    p.startsWith('**') && p.endsWith('**') && p.length > 4
      ? `<mark class="gd-hl">${esc(p.slice(2, -2))}</mark>`
      : esc(p)
  )).join('');
}

function posChipHTML(pos, posVi = '') {
  const g = POS_GUIDE[String(pos || '').toLowerCase()] || POS_GUIDE.n;
  const label = formatPosBadge(pos, posVi) || `${g.vi} (${g.abbr})`;
  return `<span class="mp-pos mp-c-${esc(g.color)}">${esc(label)}</span>`;
}

function morphemePillsHTML(w) {
  const parts = [];
  if (w.prefix) parts.push(`<span class="mp-chip mp-prefix"><small>Tiền tố</small><b>${esc(w.prefix)}</b></span>`);
  if (w.root) parts.push(`<span class="mp-chip mp-root"><small>Gốc</small><b>${esc(w.root)}</b></span>`);
  if (w.suffix) parts.push(`<span class="mp-chip mp-suffix"><small>Hậu tố</small><b>${esc(w.suffix)}</b></span>`);
  return parts.length ? `<div class="vc-morph-row" style="margin:4px 0">${parts.join('<span class="mp-plus">+</span>')}</div>` : '';
}

function buildVocabCardFromAffixWord(w, groupAffix, groupMeaning) {
  const partsDesc = [
    w.prefix ? `Tiền tố ${w.prefix}` : '',
    w.root ? `Gốc ${w.root}` : '',
    w.suffix ? `Hậu tố ${w.suffix}` : '',
  ].filter(Boolean).join(' + ');
  return {
    word: w.word,
    meaning: w.meaning,
    ipa: w.ipa || '',
    pos: w.pos || 'n',
    posVi: w.posVi || formatPosBadge(w.pos),
    level: 'B1–B2',
    register: 'academic',
    usage: `${partsDesc} (${groupAffix}: ${groupMeaning}).`,
    example: w.example || '',
    example_vi: w.exampleVi || '',
    examples: w.example ? [{ en: w.example, vi: w.exampleVi || '' }] : [],
  };
}

function startDrillSession(data, mode) {
  const src = (data.drills || []).filter((d) => mode === 'all' || d.mode === mode);
  ui.drill = {
    mode,
    items: shuffle([...src]).slice(0, 8),
    k: 0,
    score: 0,
    res: null,
    choice: -1,
    val: '',
  };
}

function renderAffixListHTML(data) {
  const q = ui.q.trim().toLowerCase();
  const matchQ = (g) => {
    if (!q) return true;
    const hay = [
      g.affix, g.meaningVi, g.ruleVi, g.trapVi,
      ...(g.words || []).flatMap((w) => [w.word, w.root, w.meaning, w.posVi]),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  };

  const preList = (ui.filter === 'all' || ui.filter === 'pre')
    ? (data.prefixes || []).filter(matchQ)
    : [];
  const sufList = (ui.filter === 'pre')
    ? []
    : (data.suffixes || []).filter((s) => (ui.filter === 'all' || s.targetPos === ui.filter) && matchQ(s));

  const renderGroup = (g, kind) => {
    const isSuf = kind === 'suf';
    const targetTag = isSuf ? posChipHTML(g.targetPos, g.targetPosLabel) : '<span class="mp-pos mp-c-amber">Tiền tố (Đổi nghĩa)</span>';
    return `<details class="card af-card" ${q ? 'open' : ''}>
      <summary class="af-sum">
        <span class="af-tag ${isSuf ? 'is-suf' : 'is-pre'}">${esc(g.affix)}</span>
        <span class="grow" style="min-width:0">
          <div style="font-weight:700">${esc(g.meaningVi)}</div>
          <div class="small muted">${esc(g.ruleVi)}</div>
        </span>
        ${targetTag}
      </summary>
      <div class="af-body">
        ${g.trapVi ? `<div class="vc-pit" style="margin:6px 0 8px"><b>⚠️ Lưu ý / Bẫy hay gặp:</b> ${esc(g.trapVi)}</div>` : ''}
        <div class="af-wlist">${(g.words || []).map((w, wi) => `
          <div class="af-witem">
            <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
              <b style="font-size:1rem">${esc(w.word)}</b>
              ${w.ipa ? `<span class="muted small">${esc(w.ipa)}</span>` : ''}
              ${posChipHTML(w.pos, w.posVi)}
              <span class="grow"></span>
              <button type="button" class="btn small" data-af-say="${esc(w.word)}" title="Nghe phát âm">🔊</button>
              <button type="button" class="btn small" data-af-save="${esc(g.id)}:${wi}" title="Lưu vào Ôn tập SRS">🔖 Lưu SRS</button>
            </div>
            ${morphemePillsHTML(w)}
            <div class="small" style="margin-top:3px"><b>Nghĩa:</b> ${esc(w.meaning)}</div>
            ${w.example ? `<div class="small muted" style="margin-top:3px"><i>“${esc(w.example)}”</i>${w.exampleVi ? ` — ${esc(w.exampleVi)}` : ''}</div>` : ''}
          </div>`).join('')}
        </div>
      </div>
    </details>`;
  };

  return `${preList.length ? `<div class="section">🧩 Tiền tố (Prefixes · Đổi nghĩa & Phủ định)</div>${preList.map((g) => renderGroup(g, 'pre')).join('')}` : ''}
  ${sufList.length ? `<div class="section" style="margin-top:14px">🏷️ Hậu tố (Suffixes · Nhận diện & Biến đổi Từ loại)</div>${sufList.map((g) => renderGroup(g, 'suf')).join('')}` : ''}
  ${!preList.length && !sufList.length ? '<p class="muted center" style="padding:18px">Không tìm thấy mục phù hợp.</p>' : ''}`;
}

function renderAffixTab(data) {
  return `<div class="chips" style="margin-bottom:8px">
    ${[
      ['all', `Tất cả (${(data.prefixes?.length || 0) + (data.suffixes?.length || 0)})`],
      ['pre', `Tiền tố (${data.prefixes?.length || 0})`],
      ['n', 'Hậu tố Danh từ (N)'],
      ['v', 'Hậu tố Động từ (V)'],
      ['adj', 'Hậu tố Tính từ (Adj)'],
      ['adv', 'Hậu tố Trạng từ (Adv)'],
    ].map(([k, l]) => `<button type="button" class="chip ${ui.filter === k ? 'on' : ''}" data-af-f="${k}">${l}</button>`).join('')}
  </div>
  <input type="search" id="afSearch" placeholder="Tìm tiền tố, hậu tố hoặc từ vựng (vd. un-, -tion, sustain)…" value="${esc(ui.q)}" style="margin-bottom:10px">
  <div id="afListBody">${renderAffixListHTML(data)}</div>`;
}

function renderFamilyListHTML(data) {
  const q = ui.q.trim().toLowerCase();
  const list = (data.families || []).map((f, idx) => ({ f, idx })).filter(({ f }) => {
    if (!q) return true;
    return [f.root, f.vi, f.note, ...(f.n || []), ...(f.v || []), ...(f.adj || []), ...(f.adv || [])]
      .join(' ').toLowerCase().includes(q);
  });

  const colCell = (arr, pos) => (arr && arr.length)
    ? arr.map((item) => {
      const en = item.replace(/\s*\([^)]*\)/g, '').trim();
      return `<button type="button" class="af-fchip mp-c-${POS_GUIDE[pos]?.color || 'blue'}" data-af-say="${esc(en)}" title="Chạm để nghe phát âm">${esc(item)}</button>`;
    }).join('')
    : '<span class="muted small">—</span>';

  return list.map(({ f, idx }) => `<div class="card af-fam-card">
    <div class="row" style="gap:8px;align-items:center;margin-bottom:8px">
      <b style="font-size:1.05rem">🌱 ${esc(f.root)}</b>
      <span class="muted small">(${esc(f.vi)})</span>
      <span class="grow"></span>
      <button type="button" class="btn small" data-af-savefam="${idx}">🔖 Lưu họ từ</button>
    </div>
    <div class="af-fgrid">
      <div><div class="af-flab">Danh từ (N)</div><div class="af-fchips">${colCell(f.n, 'n')}</div></div>
      <div><div class="af-flab">Động từ (V)</div><div class="af-fchips">${colCell(f.v, 'v')}</div></div>
      <div><div class="af-flab">Tính từ (Adj)</div><div class="af-fchips">${colCell(f.adj, 'adj')}</div></div>
      <div><div class="af-flab">Trạng từ (Adv)</div><div class="af-fchips">${colCell(f.adv, 'adv')}</div></div>
    </div>
    ${f.note ? `<div class="small muted" style="margin-top:8px;border-top:1px solid var(--line);padding-top:6px">💡 ${esc(f.note)}</div>` : ''}
  </div>`).join('') || '<p class="muted center" style="padding:18px">Không tìm thấy họ từ phù hợp.</p>';
}

function renderFamilyTab(data) {
  return `<input type="search" id="afSearch" placeholder="Tìm gốc từ hoặc nghĩa (vd. economy, sustain, develop)…" value="${esc(ui.q)}" style="margin-bottom:10px">
  <div class="small muted" style="margin-bottom:8px">Chạm vào từng từ để nghe phát âm chuẩn; bấm <b>🔖 Lưu họ từ</b> để đưa các từ loại của gốc vào Ôn tập SRS.</div>
  <div id="afListBody">${renderFamilyListHTML(data)}</div>`;
}

function renderDrillTab(data) {
  if (!ui.drill) startDrillSession(data, ui.drillMode);
  const d = ui.drill;
  const modeBar = `<div class="chips" style="margin-bottom:10px">
    ${[
      ['all', '🔀 Tất cả (3 dạng)'],
      ['affix-build', '🧩 Ghép Tiền tố / Hậu tố'],
      ['word-form', '✍️ Biến đổi Từ loại'],
      ['pos-id', '🏷️ Xác định Từ loại'],
    ].map(([m, l]) => `<button type="button" class="chip ${ui.drillMode === m ? 'on' : ''}" data-af-mode="${m}">${l}</button>`).join('')}
  </div>`;

  const q = d.items[d.k];
  if (!q) {
    const pct = d.items.length ? Math.round((d.score / d.items.length) * 100) : 0;
    return `${modeBar}<div class="card center" style="padding:22px">
      <div style="font-size:2.4rem">${pct >= 75 ? '🎉' : '💪'}</div>
      <div class="front" style="font-size:1.35rem;margin-top:6px">Đúng ${d.score}/${d.items.length} (${pct}%)</div>
      <p class="small muted" style="margin:6px 0 12px">Mỗi câu đúng đều đã cộng vào nhiệm vụ <b>Ngữ pháp</b> hằng ngày!</p>
      <button type="button" class="btn primary block" id="afRedo">🔄 Luyện lượt mới (trộn câu)</button>
    </div>`;
  }

  const isFill = q.mode === 'word-form' || (Array.isArray(q.a) && !q.options);
  const modeLabel = q.mode === 'pos-id' ? '🏷️ Xác định Từ loại' : q.mode === 'word-form' ? '✍️ Biến đổi Từ loại' : '🧩 Tiền tố · Hậu tố';
  const body = isFill
    ? `<input type="text" id="afDrillAns" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ dạng từ đúng…" value="${esc(d.val)}" ${d.res ? 'disabled' : ''} style="margin-top:10px">`
    : `<div class="opts">${(q.options || []).map((o, j) => `
        <button type="button" class="btn opt ${d.res ? (j === q.a ? 'right' : j === d.choice ? 'wrong' : '') : ''}" data-af-opt="${j}" ${d.res ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  const ansText = isFill ? (Array.isArray(q.a) ? q.a[0] : q.a) : q.options?.[q.a];

  return `${modeBar}
  <div class="progress"><i style="width:${(d.k / d.items.length) * 100}%"></i></div>
  <div class="row small muted" style="margin:8px 0 6px"><span class="tag blue">${modeLabel}</span><span class="grow"></span><b>Câu ${d.k + 1}/${d.items.length}</b></div>
  <div class="card" style="cursor:default">
    <div class="front gc-q">${fmtBold(q.q)}</div>
    ${body}
    ${d.res ? `<p style="font-weight:700;margin-top:10px;color:var(${d.res === 'ok' ? '--green' : '--red'})">${d.res === 'ok' ? '✓ Chính xác!' : '✗ Đáp án đúng: ' + esc(ansText)}</p><div class="explain">${esc(q.explain || '')}</div>` : ''}
  </div>
  ${(isFill || d.res) ? `<button type="button" class="btn primary block" id="afDrillNext">${d.res ? (d.k + 1 < d.items.length ? 'Câu tiếp ›' : 'Xem kết quả') : 'Kiểm tra'}</button>` : ''}`;
}

export async function viewAffixLab(el, ctx) {
  let data;
  try {
    data = await loadAffixData();
  } catch {
    el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được kho Tiền tố · Hậu tố. Kiểm tra mạng rồi thử lại.</div></div>';
    return;
  }

  const draw = () => {
    const body = ui.tab === 'affix' ? renderAffixTab(data)
      : ui.tab === 'family' ? renderFamilyTab(data)
        : renderDrillTab(data);

    el.innerHTML = `<div class="callout blue" style="margin-bottom:10px">
      <div class="ci">🧬</div>
      <div class="grow small">
        <b>Học từ vựng qua Tiền tố, Hậu tố &amp; Từ loại</b> — nắm gốc từ để suy ra cả họ từ <b>Danh (N) · Động (V) · Tính (Adj) · Trạng (Adv)</b>, nâng điểm <b>LR &amp; GRA Band 7.0+</b>.
        <div style="margin-top:6px"><button type="button" class="btn small" id="afGoCh7">📐 Học 4 bài Chương 7 Ngữ pháp (g39–g42) ›</button></div>
      </div>
    </div>
    <div class="b45-tabs" style="margin-bottom:12px">
      <button type="button" class="${ui.tab === 'affix' ? 'on' : ''}" data-af-tab="affix">🧬 Tiền tố &amp; Hậu tố</button>
      <button type="button" class="${ui.tab === 'family' ? 'on' : ''}" data-af-tab="family">🌱 24 Họ từ (N·V·Adj·Adv)</button>
      <button type="button" class="${ui.tab === 'drill' ? 'on' : ''}" data-af-tab="drill">🎯 Luyện tập (36 câu)</button>
    </div>
    ${body}`;

    el.querySelector('#afGoCh7')?.addEventListener('click', () => ctx.openLesson?.('g39', 'Xác định rõ 8 Từ loại & Vị trí trong câu'));
    el.querySelectorAll('[data-af-tab]').forEach((b) => {
      b.onclick = () => { ui.tab = b.dataset.afTab; draw(); };
    });
    el.querySelectorAll('[data-af-f]').forEach((b) => {
      b.onclick = () => { ui.filter = b.dataset.afF; draw(); };
    });
    const allGroups = [...(data.prefixes || []), ...(data.suffixes || [])];
    const bindListEvents = (root) => {
      root.querySelectorAll('[data-af-say]').forEach((b) => {
        b.onclick = (e) => { e.stopPropagation(); speak(b.dataset.afSay); };
      });
      root.querySelectorAll('[data-af-save]').forEach((b) => {
        b.onclick = async (e) => {
          e.stopPropagation();
          const [gid, wi] = b.dataset.afSave.split(':');
          const g = allGroups.find((x) => x.id === gid);
          const w = g?.words?.[+wi];
          if (!w) return;
          const card = buildVocabCardFromAffixWord(w, g.affix, g.meaningVi);
          const res = await ctx.importLesson({ lesson: `Tiền tố & Hậu tố · ${g.affix}`, vocab: [card] });
          ctx.updateBadge?.();
          toast(res.cards ? `Đã lưu “${w.word}” (${formatPosBadge(w.pos, w.posVi)}) vào Ôn tập SRS!` : `“${w.word}” đã có sẵn trong kho ôn tập.`);
        };
      });
      root.querySelectorAll('[data-af-savefam]').forEach((b) => {
        b.onclick = async () => {
          const f = data.families?.[+b.dataset.afSavefam];
          if (!f) return;
          const vocab = [];
          const famStrings = [
            ...(f.n || []).map((x) => `${x.replace(/\s*\([^)]*\)/g, '').trim()} (n)`),
            ...(f.v || []).map((x) => `${x.replace(/\s*\([^)]*\)/g, '').trim()} (v)`),
            ...(f.adj || []).map((x) => `${x.replace(/\s*\([^)]*\)/g, '').trim()} (adj)`),
            ...(f.adv || []).map((x) => `${x.replace(/\s*\([^)]*\)/g, '').trim()} (adv)`),
          ];
          for (const pos of ['n', 'v', 'adj', 'adv']) {
            for (const raw of f[pos] || []) {
              const m = raw.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
              const word = m ? m[1].trim() : raw.trim();
              const meaning = m?.[2]?.trim() || f.vi;
              if (!word) continue;
              vocab.push({
                word,
                meaning,
                pos,
                posVi: formatPosBadge(pos),
                level: 'B1–B2',
                register: 'academic',
                usage: `Thuộc họ từ gốc "${f.root}" (${f.vi}). ${f.note || ''}`.trim(),
                family: famStrings.filter((x) => !x.toLowerCase().startsWith(word.toLowerCase() + ' ')),
              });
            }
          }
          const res = await ctx.importLesson({ lesson: `Họ từ · ${f.root}`, vocab });
          ctx.updateBadge?.();
          toast(res.cards ? `Đã lưu ${res.cards} từ thuộc họ "${f.root}" vào Ôn tập SRS!` : `Các từ của họ "${f.root}" đã có trong kho ôn.`);
        };
      });
    };

    const listBox = el.querySelector('#afListBody');
    if (listBox) bindListEvents(listBox);

    const srch = el.querySelector('#afSearch');
    if (srch && listBox) {
      srch.oninput = () => {
        ui.q = srch.value;
        listBox.innerHTML = ui.tab === 'affix' ? renderAffixListHTML(data) : renderFamilyListHTML(data);
        bindListEvents(listBox);
      };
    }

    // Luyện tập 36 câu
    el.querySelectorAll('[data-af-mode]').forEach((b) => {
      b.onclick = () => { ui.drillMode = b.dataset.afMode; startDrillSession(data, ui.drillMode); draw(); };
    });
    el.querySelector('#afRedo')?.addEventListener('click', () => { startDrillSession(data, ui.drillMode); draw(); });

    const gradeDrill = async (ok) => {
      const d = ui.drill;
      if (!d || d.res) return;
      d.res = ok ? 'ok' : 'bad';
      if (ok) {
        d.score += 1;
        const today = dstr();
        let grantExp = false;
        await updateMeta('affixDrill', (m) => {
          const paid = m.date === today ? (m.paid || 0) : 0;
          m.date = today;
          if (paid < DRILL_PAID_CAP) { m.paid = paid + 1; grantExp = true; } else m.paid = paid;
        }, { date: today, paid: 0 });
        if (grantExp) {
          await ctx.bump('grammar');
          await ctx.award('gra', 2);
        }
      }
      draw();
    };

    el.querySelectorAll('[data-af-opt]').forEach((b) => {
      b.onclick = () => {
        const d = ui.drill;
        d.choice = +b.dataset.afOpt;
        gradeDrill(d.choice === d.items[d.k].a);
      };
    });
    const dInp = el.querySelector('#afDrillAns');
    if (dInp && !ui.drill?.res) {
      dInp.focus();
      dInp.oninput = () => { ui.drill.val = dInp.value; };
      dInp.onkeydown = (e) => { if (e.key === 'Enter') el.querySelector('#afDrillNext')?.click(); };
    }
    el.querySelector('#afDrillNext')?.addEventListener('click', () => {
      const d = ui.drill;
      if (d.res) { d.k += 1; d.res = null; d.choice = -1; d.val = ''; draw(); return; }
      if (!d.val.trim()) return toast('Gõ đáp án trước nhé');
      const cur = d.items[d.k];
      const ok = (Array.isArray(cur.a) ? cur.a : [cur.a]).some((a) => norm(a) === norm(d.val));
      gradeDrill(ok);
    });
  };

  draw();
}
