// Viết từng bước & Cẩm nang Tổng hợp 12 Dạng bài IELTS Writing (v3.29.0):
// - Tab 1 (✍️ Thực hành từng bước): 22 đề đủ 100% 7 dạng Task 1 (Line, Bar, Pie, Table, Process, Map, Mixed)
//   và 5 dạng Task 2 (Opinion, Discussion, Adv/Disadv, Problem/Solution, Two-Part).
//   Mỗi bước (1→4) đều có: Cách viết từng câu · Cách dùng Từ nối & dấu câu · Cấu trúc thành lập câu ·
//   Từ vựng gắn Từ loại (N/V/Adj/Adv) + Lưu SRS · Khung câu chạm-chèn · Soi lỗi từng câu ngay tại bước.
// - Tab 2 (📚 Tổng hợp 12 Dạng bài): Cẩm nang đầy đủ từng dạng gồm Nhận diện đề · Chủ đề hay ra ·
//   Cấu trúc 4 đoạn · Cách viết từng phần · Thành lập câu · Áp dụng từ nối · Từ vựng · Bài mẫu 7.0+ có chú thích.
// Bản nháp lưu ở meta `wbuild`. EXP chỉ cộng khi nộp cả bài đủ 150 / 250 từ (qua ctx.submit).
import { $, esc, wordsOf, toast } from './utils.js';
import { getMeta, updateMeta } from './db.js';
import { chartSVG } from './chart.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';
import { sentenceDoctorHTML, diagnoseWritingText, recordWritingErrors } from './write-doctor.js';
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
  opinion: { label: 'Đồng ý / Không đồng ý (Opinion)', how: 'Mở bài nêu rõ quan điểm · Thân bài 1 lý do chính (PEEL) · Thân bài 2 lý do thứ hai + phản biện · Kết bài nhắc lại quan điểm.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và nêu rõ bạn đồng ý / không đồng ý tới mức nào, kèm 2 lý do.', frame: 'Some people believe that ___. I largely agree / disagree because ___ and ___.' },
      { name: 'Thân bài 1', goal: 'Câu chủ đề nêu lý do 1 → giải thích (Tại sao?) → ví dụ cụ thể → chốt hệ quả (PEEL).', min: 75, frame: 'The main reason I ___ is that ___. This is because ___. For example, ___.', phrases: ['The main reason is that', 'This means that', 'As a result,', 'For example,', 'For instance,'] },
      { name: 'Thân bài 2', goal: 'Lý do 2 → giải thích → ví dụ. Có thể nêu ý phản đối rồi đáp lại bằng However/Nevertheless.', min: 75, frame: 'Another reason is that ___. Some people argue that ___. However, ___.', phrases: ['Another advantage is that', 'Moreover,', 'Some people argue that', 'However,', 'which is why'] }, CONC] },
  discussion: { label: 'Bàn hai quan điểm (Discussion)', how: 'Mở bài giới thiệu hai quan điểm & lập trường · Thân bài 1 quan điểm A · Thân bài 2 quan điểm B + ý kiến của bạn · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Giới thiệu hai quan điểm và cho biết bạn sẽ bàn cả hai rồi nêu ý kiến.', frame: 'While some people argue that ___, others believe that ___. This essay will discuss both views before giving my own opinion.' },
      { name: 'Thân bài 1', goal: 'Trình bày quan điểm thứ nhất theo mạch PEEL: lý do, giải thích và ví dụ.', min: 75, frame: 'On the one hand, ___. This is because ___. For example, ___.', phrases: ['On the one hand,', 'Supporters of this view argue that', 'In addition,', 'For example,'] },
      { name: 'Thân bài 2', goal: 'Trình bày quan điểm thứ hai và nói rõ bạn ủng hộ bên nào, vì sao.', min: 75, frame: 'On the other hand, ___. In my opinion, ___ because ___.', phrases: ['On the other hand,', 'In my opinion,', 'I support this view because', 'This is why'] }, CONC] },
  advdis: { label: 'Lợi ích / Bất lợi (Advantages – Disadvantages)', how: 'Mở bài nêu lập trường (lợi nhiều hơn hay hại nhiều hơn) · Thân bài 1 mặt yếu hơn · Thân bài 2 mặt mạnh hơn · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và nói rõ lợi ích lớn hơn hay bất lợi lớn hơn.', frame: 'In recent years, ___. Although this has some drawbacks, I believe the advantages / disadvantages are greater.' },
      { name: 'Thân bài 1', goal: 'Nêu mặt bạn cho là yếu hơn (thường là bất lợi), giải thích và cho ví dụ.', min: 75, frame: 'Admittedly, ___ can ___. In addition, ___. For example, ___.', phrases: ['Admittedly,', 'One drawback is that', 'can lead to', 'In addition,', 'For example,'] },
      { name: 'Thân bài 2', goal: 'Nêu mặt mạnh hơn và giải thích vì sao nó quan trọng hơn.', min: 75, frame: 'However, the benefits are more significant. Above all, ___. ___ also ___.', phrases: ['However,', 'Above all,', 'Nevertheless,', 'more significant', 'Finally,'] }, CONC] },
  problem: { label: 'Nguyên nhân / Giải pháp (Problem – Solution)', how: 'Mở bài nói sẽ phân tích nguyên nhân và giải pháp · Thân bài 1 hai nguyên nhân · Thân bài 2 các giải pháp tương ứng · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Viết lại đề và cho biết bài sẽ phân tích nguyên nhân rồi đề xuất giải pháp.', frame: '___ has become a serious problem in ___. This essay will examine the main causes and suggest some solutions.' },
      { name: 'Thân bài 1', goal: 'Nêu 2 nguyên nhân chính, mỗi nguyên nhân có giải thích và hệ quả.', min: 75, frame: 'One of the main causes is ___. Another cause is ___. As a result, ___.', phrases: ['One of the main causes is', 'is largely due to', 'Another cause is', 'As a result,', 'makes this problem worse'] },
      { name: 'Thân bài 2', goal: 'Đề xuất giải pháp khớp từng nguyên nhân: ai làm, làm gì, tác động ra sao.', min: 75, frame: 'Several measures could help. Firstly, ___ should ___. Secondly, ___ could ___.', phrases: ['Firstly,', 'Secondly,', 'should', 'could introduce', 'Finally,', 'The most effective solution is'] }, CONC] },
  twopart: { label: 'Câu hỏi hai phần (Two-Part / Direct Questions)', how: 'Mở bài trả lời khái quát cả 2 câu hỏi · Thân bài 1 trả lời trọn câu hỏi 1 · Thân bài 2 trả lời trọn câu hỏi 2 · Kết bài.',
    steps: [{ ...INTRO, name: 'Mở bài', goal: 'Paraphrase bối cảnh đề bài và hé lộ ngắn gọn câu trả lời cho CẢ 2 câu hỏi.', frame: 'In recent decades, ___. This trend is driven primarily by ___, and I believe it represents a largely positive / negative development.' },
      { name: 'Thân bài 1', goal: 'Trả lời trọn vẹn Câu hỏi 1 (nguyên nhân / yếu tố) bằng 2 ý rõ ràng theo mạch PEEL.', min: 75, frame: 'There are two primary reasons behind ___. First, ___. Furthermore, ___.', phrases: ['There are two primary reasons behind', 'A key driver of this trend is', 'This is largely because', 'For instance,', 'Consequently,'] },
      { name: 'Thân bài 2', goal: 'Trả lời trọn vẹn Câu hỏi 2 (đánh giá tích cực/tiêu cực hoặc giải pháp) rõ lập trường và ví dụ.', min: 75, frame: 'Despite minor drawbacks, I consider this trend beneficial because ___. For example, ___.', phrases: ['Despite certain drawbacks,', 'Overall, I regard this as', 'Most importantly,', 'As a result,', 'In the long run,'] }, CONC] },
};
const MIN_TOTAL = { task1: 150, task2: 250 };

let BANK = null;
let FMT_T1 = null;
let FMT_T2 = null;
let LOAD_INFLIGHT = null;

async function fetchJsonSafe(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

async function loadAllData() {
  if (BANK && FMT_T1 && FMT_T2) return { b: BANK, t1Formats: FMT_T1, t2Formats: FMT_T2 };
  if (LOAD_INFLIGHT) return LOAD_INFLIGHT;
  LOAD_INFLIGHT = (async () => {
    try {
      const [bData, f1Data, f2Data] = await Promise.all([
        BANK ? Promise.resolve(BANK) : fetchJsonSafe('./data/writing/build.json'),
        FMT_T1 ? Promise.resolve({ formats: FMT_T1 }) : fetchJsonSafe('./data/writing/formats-t1.json'),
        FMT_T2 ? Promise.resolve({ formats: FMT_T2 }) : fetchJsonSafe('./data/writing/formats-t2.json'),
      ]);
      if (bData && (bData.task1?.length || bData.task2?.length)) BANK = bData;
      if (Array.isArray(f1Data?.formats) && f1Data.formats.length) FMT_T1 = f1Data.formats;
      if (Array.isArray(f2Data?.formats) && f2Data.formats.length) FMT_T2 = f2Data.formats;
      return {
        b: BANK || { task1: [], task2: [] },
        t1Formats: FMT_T1 || [],
        t2Formats: FMT_T2 || [],
      };
    } finally {
      LOAD_INFLIGHT = null;
    }
  })();
  return LOAD_INFLIGHT;
}

const stepsOf = (it) => (it.task === 'task1' ? T1 : (T2[it.type] || T2.opinion).steps);
const items = (b) => [...(b.task1 || []).map((x) => ({ ...x, task: 'task1' })), ...(b.task2 || []).map((x) => ({ ...x, task: 'task2' }))];
const t1KindOf = (x) => x.type || x.chart?.kind || 'bar';

function formatOfItem(it, t1Formats, t2Formats) {
  if (it.task === 'task1') {
    const k = t1KindOf(it);
    return t1Formats.find((f) => f.id === k) || t1Formats[0] || null;
  }
  return t2Formats.find((f) => f.id === it.type) || t2Formats[0] || null;
}

const T1_KIND_LABEL = {
  line: 'Biểu đồ đường', bar: 'Biểu đồ cột', pie: 'Biểu đồ tròn', table: 'Bảng số liệu',
  process: 'Quy trình', map: 'Bản đồ biến đổi', mixed: 'Biểu đồ kết hợp',
};

let cur = null; // { id, step, parts[], shown{}, stepDoc{}, sending }
let sendingId = null;
const ui = {
  mode: 'practice',  // 'practice' | 'guide'
  guideTask: 't1',   // 't1' | 't2'
  guideId: 'line',
};
export function resetBuild() { clearTimeout(saveT); cur = null; }

// ctx = { submit(it, text) → Promise (lưu bài, cộng EXP), copy(it, text) }
export async function viewBuild(el, ctx) {
  const { b, t1Formats, t2Formats } = await loadAllData();
  const all = items(b);
  const drafts = (await getMeta('wbuild', {})) || {};
  const done = new Set(((await getMeta('writings', [])) || []).filter((w) => w.build).map((w) => w.build));
  if (!cur) {
    if (ui.mode === 'guide') return renderGuideHub(el, ctx, b, t1Formats, t2Formats, drafts);
    return list(el, ctx, b, t1Formats, t2Formats, drafts, done);
  }
  const it = all.find((x) => x.id === cur.id);
  if (!it) { cur = null; return list(el, ctx, b, t1Formats, t2Formats, drafts, done); }
  return step(el, ctx, it, formatOfItem(it, t1Formats, t2Formats));
}

function topSwitchHTML(t1Count, t2Count) {
  return `<div class="b45-tabs" style="margin-bottom:10px">
    <button type="button" class="${ui.mode === 'practice' ? 'on' : ''}" data-wb-mode="practice">✍️ Viết từng bước (${t1Count + t2Count} đề · 12 dạng)</button>
    <button type="button" class="${ui.mode === 'guide' ? 'on' : ''}" data-wb-mode="guide">📚 Cẩm nang 12 Dạng bài &amp; Bài mẫu</button>
  </div>`;
}

function bindTopSwitch(el, ctx) {
  el.querySelectorAll('[data-wb-mode]').forEach((b) => {
    b.onclick = () => { ui.mode = b.dataset.wbMode; viewBuild(el, ctx); };
  });
}

function list(el, ctx, b, t1Formats, t2Formats, drafts, done) {
  const kindLabel = (x, task) => {
    if (task !== 'task1') return '4 đoạn · ≥250 từ · kèm hướng dẫn câu, từ nối & từ vựng';
    const k = T1_KIND_LABEL[t1KindOf(x)] || 'Biểu đồ';
    return `${k} · 4 đoạn · ≥150 từ · kèm hướng dẫn câu, từ nối & từ vựng`;
  };
  const row = (x, task) => `<div class="link-row" data-wb="${esc(x.id)}" data-task="${task}"><span class="em">${esc(x.em || '✍️')}</span><div class="grow"><div class="t">${esc(x.title)}</div><div class="muted small">${kindLabel(x, task)}${drafts[x.id] && !done.has(x.id) ? ' · <b>đang viết dở</b>' : ''}</div></div>${done.has(x.id) ? '<span class="tag green">✓</span>' : '<span class="muted">›</span>'}</div>`;
  const t2 = Object.entries(T2).map(([k, v]) => {
    const xs = (b.task2 || []).filter((x) => x.type === k); if (!xs.length) return '';
    return `<div class="section row" style="align-items:center"><span class="grow">Task 2 · ${esc(v.label)}</span><button type="button" class="btn small" data-open-fmt="t2:${esc(k)}" style="min-height:26px;padding:2px 8px;font-size:.75rem">📖 Cẩm nang &amp; Mẫu</button></div><div class="muted small" style="margin:-2px 0 6px">${esc(v.how)}</div><div class="list" style="border-top:0">${xs.map((x) => row(x, 'task2')).join('')}</div>`;
  }).join('');

  el.innerHTML = `${topSwitchHTML(b.task1.length, b.task2.length)}
    <div class="callout blue"><div class="ci">🧱</div><div class="grow small"><b>Luyện viết từng bước chuyên sâu (đủ 7 dạng Task 1 &amp; 5 dạng Task 2):</b> Mỗi bước có hướng dẫn <b>viết từng câu</b>, <b>cách dùng từ nối + dấu câu</b>, <b>cấu trúc câu</b>, <b>từ vựng gắn từ loại</b> và nút <b>🩺 Soi lỗi đoạn này</b> ngay khi viết.</div></div>
    <div class="section row" style="align-items:center"><span class="grow">Task 1 · Đủ 7 dạng biểu đồ (${b.task1.length} đề)</span><button type="button" class="btn small" data-open-fmt="t1:line" style="min-height:26px;padding:2px 8px;font-size:.75rem">📖 Cẩm nang 7 dạng</button></div>
    <div class="muted small" style="margin:-2px 0 6px">Line · Bar · Pie · Table · Process · Map · Mixed — Mở bài · Tổng quan (không số) · Thân bài 1 &amp; 2.</div>
    <div class="list" style="border-top:0">${b.task1.map((x) => row(x, 'task1')).join('')}</div>${t2}`;

  bindTopSwitch(el, ctx);
  el.querySelectorAll('[data-open-fmt]').forEach((btn) => {
    btn.onclick = () => {
      const [gt, gid] = btn.dataset.openFmt.split(':');
      ui.mode = 'guide'; ui.guideTask = gt; ui.guideId = gid;
      viewBuild(el, ctx); window.scrollTo?.(0, 0);
    };
  });
  el.querySelectorAll('[data-wb]').forEach((r) => {
    r.onclick = async () => {
      const id = r.dataset.wb; const d = drafts[id];
      cur = { id, step: d?.step || 0, parts: d?.parts || [], shown: {}, stepDoc: {} };
      viewBuild(el, ctx); el.scrollIntoView?.({ block: 'start' });
    };
  });
}

/* ---------- Tab 2: Cẩm nang Tổng hợp 12 Dạng bài (7 Task 1 + 5 Task 2) ---------- */
function renderGuideHub(el, ctx, b, t1Formats, t2Formats, drafts) {
  const listFmt = ui.guideTask === 't1' ? t1Formats : t2Formats;
  const fmt = listFmt.find((f) => f.id === ui.guideId) || listFmt[0];
  if (!fmt) {
    el.innerHTML = `${topSwitchHTML(b.task1.length, b.task2.length)}<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được cẩm nang 12 dạng bài. Kiểm tra kết nối rồi thử lại.</div></div>`;
    bindTopSwitch(el, ctx);
    return;
  }
  ui.guideId = fmt.id;
  const sampleWords = wordsOf((fmt.sampleEssay?.paragraphs || []).map((p) => p.text).join(' ')).length;

  el.innerHTML = `${topSwitchHTML(b.task1.length, b.task2.length)}
  <div class="row" style="gap:6px;margin-bottom:8px">
    <button type="button" class="btn grow ${ui.guideTask === 't1' ? 'primary' : ''}" data-gt="t1">📊 7 Dạng Task 1 (${t1Formats.length})</button>
    <button type="button" class="btn grow ${ui.guideTask === 't2' ? 'primary' : ''}" data-gt="t2">📝 5 Dạng Task 2 (${t2Formats.length})</button>
  </div>
  <div class="chips" style="margin-bottom:10px">${listFmt.map((f) => `<button type="button" class="chip ${f.id === fmt.id ? 'on' : ''}" data-gid="${esc(f.id)}">${esc(f.em)} ${esc(f.title.replace(/\s*\([^)]*\)/, ''))}</button>`).join('')}</div>

  <div class="card" style="margin-bottom:10px">
    <div class="row" style="gap:8px;align-items:flex-start;flex-wrap:wrap">
      <div class="grow" style="min-width:0">
        <div style="font-weight:800;font-size:1.05rem">${esc(fmt.em)} ${esc(fmt.title)}</div>
        <div class="small muted">${esc(fmt.en || '')}</div>
      </div>
      ${fmt.practiceId ? `<button type="button" class="btn primary small" id="wbGoPractice">✍️ Thực hành dạng này →</button>` : ''}
    </div>
    <div class="wc-box blue" style="margin-top:8px"><b>🔎 Dấu hiệu nhận diện đề:</b><div class="small" style="margin-top:3px">${esc(fmt.signals || '')}</div></div>
    ${fmt.hotTopics?.length ? `<div style="margin-top:8px"><div class="small" style="font-weight:700;margin-bottom:4px">🔥 Chủ đề hay ra thi cho dạng này:</div><div class="row" style="gap:5px;flex-wrap:wrap">${fmt.hotTopics.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></div>` : ''}
  </div>

  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;margin-bottom:8px">🏗️ 1. Cấu trúc bài viết chuẩn 4 đoạn</div>
    <div class="wc-steps">${(fmt.structure || []).map((st) => `<div class="wc-step">
      <div class="grow">
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><b>${esc(st.part)}</b><span class="tag blue">${esc(st.words)}</span></div>
        <div class="small muted" style="margin-top:3px">${esc(st.mission)}</div>
      </div>
    </div>`).join('')}</div>
  </div>

  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;margin-bottom:8px">📝 2. Cách viết từng phần &amp; Phát triển nội dung</div>
    ${(fmt.stepGuides || []).map((sg, idx) => `<details class="wc-angle" ${idx < 2 ? 'open' : ''}>
      <summary><b>Phần ${idx + 1}: ${esc(sg.stepName)}</b></summary>
      <ul class="small" style="margin:6px 0 6px;padding-left:18px;line-height:1.5">${(sg.howTo || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      ${sg.avoid ? `<div class="small" style="color:#b91c1c;margin-bottom:6px">⚠️ <b>Tránh:</b> ${esc(sg.avoid)}</div>` : ''}
      ${sg.linkers?.length ? `<div class="wb-lgrid">${sg.linkers.map((lk) => `<div class="wb-lchip"><b>${esc(lk.phrase)}</b> <span class="muted small">— ${esc(lk.use)}</span><div class="muted" style="font-size:.74rem">📌 ${esc(lk.punct)}</div></div>`).join('')}</div>` : ''}
    </details>`).join('')}
  </div>

  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;margin-bottom:8px">🧩 3. Cách thành lập câu ăn điểm Band 7.0+ (${fmt.sentenceBlueprints?.length || 0} công thức)</div>
    <div class="wb-pat-list">${(fmt.sentenceBlueprints || []).map((p, idx) => `<div class="wb-pat">
      <div class="small" style="font-weight:700;margin-bottom:4px">${esc(p.name || '')}</div>
      <div class="wb-pat-f">${esc(p.formula)}</div>
      <div class="small" style="margin-top:4px;font-family:var(--serif)">“${esc(p.example)}”</div>
      ${p.vi ? `<div class="muted small" style="margin-top:2px">💡 ${esc(p.vi)}</div>` : ''}
      <div style="margin-top:5px"><button type="button" class="btn small" data-g-say="${esc(p.example)}" style="min-height:26px;padding:2px 8px;font-size:.76rem">🔊 Nghe câu mẫu</button></div>
    </div>`).join('')}</div>
  </div>

  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;margin-bottom:8px">🔗 4. Cách áp dụng Từ nối &amp; Dấu câu chuẩn xác</div>
    <div class="wb-pat-list">${(fmt.linkerGuide || []).map((lg) => `<div class="wb-pat">
      <div class="small" style="font-weight:700">${esc(lg.group)}</div>
      <div class="row" style="gap:5px;flex-wrap:wrap;margin:5px 0">${(lg.phrases || []).map((ph) => `<span class="tag blue">${esc(ph)}</span>`).join('')}</div>
      <div class="small muted">📌 <b>Quy tắc dấu câu:</b> ${esc(lg.punct)}</div>
      <div class="small" style="margin-top:3px;font-family:var(--serif)"><i>“${esc(lg.example)}”</i></div>
    </div>`).join('')}</div>
  </div>

  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;margin-bottom:8px">📚 5. Từ vựng cần học cho dạng này (${fmt.vocab?.length || 0} từ · gắn Từ loại)</div>
    <div class="wb-voc-list">${(fmt.vocab || []).map((v, idx) => `<div class="wb-voc">
      <div class="grow" style="min-width:0">
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <b>${esc(v.word)}</b>
          ${v.ipa ? `<span class="muted small">${esc(v.ipa)}</span>` : ''}
          ${v.pos ? `<span class="mp-pos mp-c-blue">${esc(v.pos)}</span>` : ''}
        </div>
        <div class="small" style="margin-top:2px">${esc(v.vi)}</div>
        ${v.colloc ? `<div class="small" style="color:var(--blue-tx);margin-top:2px">🔗 ${esc(v.colloc)}</div>` : ''}
        ${v.note ? `<div class="muted" style="font-size:.76rem;margin-top:1px">${esc(v.note)}</div>` : ''}
      </div>
      <div class="row" style="gap:4px;flex:none">
        <button type="button" class="btn small" data-g-say="${esc(v.word)}" style="min-height:30px;padding:2px 8px">🔊</button>
        <button type="button" class="btn small" data-g-save="${idx}" style="min-height:30px;padding:2px 8px;font-size:.76rem">🔖 Lưu</button>
      </div>
    </div>`).join('')}</div>
  </div>

  ${fmt.sampleEssay ? `<div class="card" style="margin-bottom:10px">
    <div class="row" style="gap:6px;align-items:center;margin-bottom:6px">
      <b class="grow">📄 6. Bài mẫu hoàn chỉnh Band 7.0–7.5</b>
      <span class="tag green">${sampleWords} từ</span>
    </div>
    <div class="b45-prompt" style="margin-bottom:10px">${esc(fmt.sampleEssay.prompt || '')}</div>
    ${(fmt.sampleEssay.paragraphs || []).map((p) => `<div class="b45-mpara" style="margin-bottom:8px">
      <div class="b45-mrole">${esc(p.role)}</div>
      <p style="font-family:var(--serif);line-height:1.65;margin:4px 0 0">${esc(p.text)}</p>
    </div>`).join('')}
    ${fmt.sampleEssay.annotations?.length ? `<div class="wc-box green" style="margin-top:8px"><b>✨ Phân tích vì sao bài này đạt Band 7.0+:</b><ul class="small" style="margin:5px 0 0;padding-left:18px;line-height:1.5">${fmt.sampleEssay.annotations.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
    ${fmt.practiceId ? `<button type="button" class="btn primary block" id="wbGoPractice2" style="margin-top:10px">✍️ Thực hành viết từng bước dạng ${esc(fmt.title)} ngay →</button>` : ''}
  </div>` : ''}`;

  bindTopSwitch(el, ctx);
  el.querySelectorAll('[data-gt]').forEach((btn) => {
    btn.onclick = () => {
      ui.guideTask = btn.dataset.gt;
      ui.guideId = (ui.guideTask === 't1' ? t1Formats[0]?.id : t2Formats[0]?.id) || '';
      viewBuild(el, ctx);
    };
  });
  el.querySelectorAll('[data-gid]').forEach((btn) => {
    btn.onclick = () => { ui.guideId = btn.dataset.gid; viewBuild(el, ctx); };
  });
  el.querySelectorAll('[data-g-say]').forEach((btn) => {
    btn.onclick = () => speak(btn.dataset.gSay);
  });
  el.querySelectorAll('[data-g-save]').forEach((btn) => {
    btn.onclick = async () => {
      const v = fmt.vocab?.[+btn.dataset.gSave]; if (!v) return;
      btn.disabled = true;
      const added = await saveEntryToDeck(
        { word: v.word, ipa: v.ipa || '', pos: v.pos || '', meaning: v.vi, exEn: v.colloc || '', exVi: v.note || '' },
        `Writing ${ui.guideTask === 't1' ? 'Task 1' : 'Task 2'}: ${fmt.title}`,
      );
      btn.textContent = added ? '✓ Đã lưu' : '✓ Đã có';
      toast(added ? `🔖 Đã lưu “${v.word}” vào kho ôn SRS` : `“${v.word}” đã có trong kho ôn`);
    };
  });
  const startPractice = () => {
    if (!fmt.practiceId) return;
    const d = drafts[fmt.practiceId];
    ui.mode = 'practice';
    cur = { id: fmt.practiceId, step: d?.step || 0, parts: d?.parts || [], shown: {}, stepDoc: {} };
    viewBuild(el, ctx); window.scrollTo?.(0, 0);
  };
  el.querySelector('#wbGoPractice')?.addEventListener('click', startPractice);
  el.querySelector('#wbGoPractice2')?.addEventListener('click', startPractice);
}

let saveT = 0;
const save = () => { clearTimeout(saveT); if (!cur || cur.sent) return; const { id, step: st, parts } = cur; return updateMeta('wbuild', (m) => ({ ...(m || {}), [id]: { step: st, parts: [...parts] } }), {}); };

/* ---------- Thực hành viết từng bước chuyên sâu (Bước 1 → 4) ---------- */
function step(el, ctx, it, fmt) {
  const steps = stepsOf(it); const n = steps.length; const minTotal = MIN_TOTAL[it.task];
  const head = `<div class="card"><div class="row small muted" style="gap:6px;flex-wrap:wrap"><span class="tag ${it.task === 'task1' ? 'blue' : 'purple'}">${it.task === 'task1' ? `Task 1 · ${esc(T1_KIND_LABEL[t1KindOf(it)] || 'Biểu đồ')}` : 'Task 2 · ' + esc((T2[it.type] || T2.opinion).label)}</span><span class="grow"></span>${fmt ? '<button type="button" class="btn small" id="wbSeeFmt" style="min-height:30px;padding:2px 9px;font-size:.8rem">📖 Cẩm nang dạng này</button>' : ''}<button type="button" class="btn" id="wbList" style="min-height:30px;padding:2px 10px;font-size:.85rem">Danh sách đề</button></div>
    <div style="font-weight:600;margin:6px 0">${esc(it.prompt)}</div>${it.chart ? chartSVG(it.chart) : ''}</div>
    <div class="wbdots">${[...steps, { name: 'Nộp bài' }].map((s, i) => `<button type="button" class="wbdot ${i === cur.step ? 'on' : ''} ${i < n && wordsOf(cur.parts[i] || '').length >= s.min ? 'ok' : ''}" data-go="${i}">${i + 1}. ${esc(s.name)}</button>`).join('')}</div>`;
  if (cur.step >= n) return review(el, ctx, it, steps, head, minTotal, fmt);

  const s = steps[cur.step];
  const txt = cur.parts[cur.step] || '';
  const k = wordsOf(txt).length;
  const enough = k >= s.min;
  const frameText = it.stepFrames?.[cur.step] || s.frame;
  const phrasesList = it.stepPhrases?.[cur.step] || s.phrases;
  const sg = fmt?.stepGuides?.[cur.step] || null;
  const patternsList = (it.patterns && it.patterns.length) ? it.patterns : (fmt?.sentenceBlueprints || []);
  const vocabList = (it.vocab && it.vocab.length) ? it.vocab : (fmt?.vocab || []);

  // 1. Hướng dẫn viết từng câu của bước hiện tại + Từ nối kèm quy tắc dấu câu
  const howToHTML = sg ? `<div class="wc-box blue" style="margin:8px 0">
    <b>📝 Cách viết phần "${esc(s.name)}" từng câu:</b>
    <ul class="small" style="margin:4px 0 0;padding-left:18px;line-height:1.5">${(sg.howTo || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    ${sg.avoid ? `<div class="small" style="color:#b91c1c;margin-top:4px">⚠️ <b>Tránh:</b> ${esc(sg.avoid)}</div>` : ''}
  </div>` : '';

  const linkersHTML = sg?.linkers?.length ? `<details class="toggle wb-extra" open style="margin-top:8px">
    <summary>🔗 Từ nối &amp; Phát triển ý cho bước này (chạm để chèn · ${sg.linkers.length})</summary>
    <div class="wb-lgrid" style="margin-top:6px">${sg.linkers.map((lk, idx) => `<button type="button" class="wb-lchip is-btn" data-wb-lk="${idx}">
      <b>${esc(lk.phrase)}</b> <span class="muted small">— ${esc(lk.use)}</span>
      <div class="muted" style="font-size:.73rem">📌 ${esc(lk.punct)}</div>
    </button>`).join('')}</div>
  </details>` : '';

  const patHTML = patternsList.length ? `<details class="toggle wb-extra" style="margin-top:8px"><summary>🧩 Cách thành lập câu ăn điểm Band 7.0+ (${patternsList.length} công thức)</summary><div class="wb-pat-list">${patternsList.map((p, idx) => `<div class="wb-pat">${p.name ? `<div class="small" style="font-weight:700;margin-bottom:3px">${esc(p.name)}</div>` : ''}<div class="wb-pat-f">${esc(p.formula)}</div><div class="small" style="margin-top:3px;font-family:var(--serif)">“${esc(p.example)}”</div>${p.vi ? `<div class="muted small" style="margin-top:2px">💡 ${esc(p.vi)}</div>` : ''}<div class="row" style="margin-top:5px;gap:6px"><button type="button" class="btn" data-wb-pat="${idx}" style="min-height:28px;padding:2px 9px;font-size:.78rem">Chèn khung câu</button><button type="button" class="btn" data-wb-patsay="${idx}" style="min-height:28px;padding:2px 9px;font-size:.78rem">🔊 Nghe mẫu</button></div></div>`).join('')}</div></details>` : '';

  const vocHTML = vocabList.length ? `<details class="toggle wb-extra" style="margin-top:8px"><summary>📚 Từ vựng cần học của đề &amp; dạng bài (${vocabList.length} · gắn Từ loại)</summary><div class="wb-voc-list">${vocabList.map((v, idx) => `<div class="wb-voc"><div class="grow" style="min-width:0"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b>${esc(v.word)}</b>${v.ipa ? `<span class="muted small">${esc(v.ipa)}</span>` : ''}${v.pos ? `<span class="mp-pos mp-c-blue">${esc(v.pos)}</span>` : ''}</div><div class="small" style="margin-top:2px">${esc(v.vi)}</div>${v.colloc ? `<div class="small" style="color:var(--blue-tx);margin-top:1px">🔗 ${esc(v.colloc)}</div>` : ''}${v.note ? `<div class="muted" style="font-size:.76rem;margin-top:1px">${esc(v.note)}</div>` : ''}</div><div class="row" style="gap:4px;flex:none"><button type="button" class="btn" data-wb-say="${idx}" aria-label="Nghe ${esc(v.word)}" style="min-height:30px;padding:2px 8px">🔊</button><button type="button" class="btn" data-wb-save="${idx}" style="min-height:30px;padding:2px 8px;font-size:.78rem">🔖 Lưu</button></div></div>`).join('')}</div></details>` : '';

  const stepDocOut = cur.stepDoc?.[cur.step] && k >= 4
    ? sentenceDoctorHTML(txt, { task: it.task === 'task1' ? 'Task 1' : 'Task 2' })
    : '';

  el.innerHTML = `${head}
  <div class="card">
    <div class="small" style="font-weight:700">Bước ${cur.step + 1}/${n} · ${esc(s.name)}</div>
    <div class="small" style="margin:4px 0 6px">${esc(s.goal)}</div>
    <div class="note small">💡 <b>Ý cho đề này:</b> ${esc(it.ideas[cur.step] || '')}</div>
    ${howToHTML}
    ${linkersHTML}
    ${patHTML}
    ${vocHTML}
    <div class="small muted" style="margin:10px 0 4px">Khung câu gợi ý (chạm để chèn):</div>
    <button type="button" class="wbframe" id="wbFrame">${esc(frameText)}</button>
    <div class="small muted" style="margin:10px 0 4px">Cụm từ ăn điểm (chạm để chèn):</div>
    <div class="phrs">${phrasesList.map((p) => `<button type="button" class="ph" data-ph="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <textarea id="wbTxt" style="font-family:var(--serif);font-size:1rem;min-height:150px;line-height:1.6;margin-top:10px" placeholder="Viết ${esc(s.name.toLowerCase())} bằng tiếng Anh…">${esc(txt)}</textarea>
    <div class="row small" style="margin-top:6px;gap:6px;flex-wrap:wrap">
      <span id="wbCount" style="font-weight:600;color:${enough ? 'var(--green)' : 'var(--muted)'}">${k}/${s.min} từ</span>
      <span class="grow"></span>
      <button type="button" class="btn" id="wbStepDocBtn" style="min-height:30px;padding:2px 10px;font-size:.82rem">🩺 Soi lỗi đoạn này</button>
      <button type="button" class="btn" id="wbModel" ${enough ? '' : 'disabled'} style="min-height:30px;padding:2px 10px;font-size:.82rem">${enough ? (cur.shown[cur.step] ? 'Ẩn đoạn mẫu' : 'Xem đoạn mẫu') : `🔒 Đoạn mẫu: viết đủ ${s.min} từ`}</button>
    </div>
    <div id="wbStepDocOut">${stepDocOut}</div>
    ${cur.shown[cur.step] && enough ? `<div class="wbmodel"><div class="small muted" style="margin-bottom:4px">Đoạn mẫu Band 7.0+ (so sánh cách nối ý &amp; từ vựng, đừng chép):</div>${esc(it.model[cur.step])}${cur.step === n - 1 && it.dataNote ? `<div class="muted" style="font-size:.78rem;margin-top:6px">ℹ️ ${esc(it.dataNote)}</div>` : ''}</div>` : ''}
  </div>
  <div class="row"><button type="button" class="btn grow" id="wbPrev" ${cur.step === 0 ? 'disabled' : ''}>← Bước trước</button><button type="button" class="btn primary grow" id="wbNext" ${enough ? '' : 'disabled'}>${cur.step === n - 1 ? 'Xem lại cả bài →' : 'Bước tiếp →'}</button></div>`;

  bind(el, ctx, steps, it, fmt);
  const ta = $('#wbTxt');
  const ins = (t) => { const a = ta.selectionStart ?? ta.value.length, z = ta.selectionEnd ?? a; const pre = ta.value.slice(0, a); const sp = pre && !/\s$/.test(pre) ? ' ' : ''; ta.value = pre + sp + t + ' ' + ta.value.slice(z); ta.focus(); const p = (pre + sp + t + ' ').length; ta.setSelectionRange(p, p); ta.dispatchEvent(new Event('input')); };
  $('#wbFrame').onclick = () => ins(frameText);
  el.querySelectorAll('[data-ph]').forEach((c) => { c.onclick = () => ins(c.dataset.ph); });
  el.querySelectorAll('[data-wb-lk]').forEach((b) => {
    b.onclick = () => { const lk = sg?.linkers?.[+b.dataset.wbLk]; if (lk) ins(lk.phrase); };
  });
  el.querySelectorAll('[data-wb-pat]').forEach((b) => { b.onclick = () => { const p = patternsList[+b.dataset.wbPat]; if (p) ins(p.insert || p.formula); }; });
  el.querySelectorAll('[data-wb-patsay]').forEach((b) => { b.onclick = () => { const p = patternsList[+b.dataset.wbPatsay]; if (p) speak(p.example); }; });
  el.querySelectorAll('[data-wb-say]').forEach((b) => { b.onclick = () => { const v = vocabList[+b.dataset.wbSay]; if (v) speak(v.word); }; });
  el.querySelectorAll('[data-wb-save]').forEach((b) => {
    b.onclick = async () => {
      const v = vocabList[+b.dataset.wbSave]; if (!v) return;
      b.disabled = true;
      const added = await saveEntryToDeck(
        { word: v.word, ipa: v.ipa || '', pos: v.pos || '', meaning: v.vi, exEn: v.en || v.colloc || '', exVi: v.exVi || v.note || '' },
        `Writing ${it.task === 'task1' ? 'Task 1' : 'Task 2'}: ${it.title}`,
      );
      b.textContent = added ? '✓ Đã lưu' : '✓ Đã có';
      toast(added ? `🔖 Đã lưu “${v.word}” vào kho ôn SRS` : `“${v.word}” đã có trong kho ôn`);
    };
  });
  $('#wbStepDocBtn')?.addEventListener('click', async () => {
    const val = ta.value;
    if (wordsOf(val).length < 4) return toast('Hãy viết ít nhất 4 từ để soi lỗi Chính tả · Từ loại · Ngữ pháp.');
    cur.stepDoc = { ...(cur.stepDoc || {}), [cur.step]: true };
    const taskName = it.task === 'task1' ? 'Task 1' : 'Task 2';
    await recordWritingErrors(diagnoseWritingText(val, { task: taskName }));
    const out = el.querySelector('#wbStepDocOut');
    if (out) out.innerHTML = sentenceDoctorHTML(val, { task: taskName });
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

function bind(el, ctx, steps, it, fmt) {
  $('#wbList').onclick = async () => { if (sendingId) return; await save(); cur = null; viewBuild(el, ctx); };
  $('#wbSeeFmt')?.addEventListener('click', async () => {
    if (sendingId) return;
    await save();
    cur = null;
    ui.mode = 'guide';
    ui.guideTask = it.task === 'task1' ? 't1' : 't2';
    ui.guideId = fmt?.id || (it.task === 'task1' ? 'line' : 'opinion');
    viewBuild(el, ctx);
    window.scrollTo?.(0, 0);
  });
  el.querySelectorAll('[data-go]').forEach((b) => {
    b.onclick = async () => {
      if (sendingId) return;
      const i = +b.dataset.go;
      // chỉ đi tới bước đã mở: các bước trước đó phải viết đủ số từ
      if (steps.slice(0, i).every((s, j) => wordsOf(cur.parts[j] || '').length >= s.min)) { cur.step = i; await save(); viewBuild(el, ctx); }
      else toast('Viết đủ các bước trước rồi mới sang bước này nhé');
    };
  });
}

function review(el, ctx, it, steps, head, minTotal, fmt) {
  const text = cur.final ?? cur.parts.slice(0, steps.length).map((p) => (p || '').trim()).join('\n\n');
  const k = wordsOf(text).length;
  const taskLabel = it.task === 'task1' ? 'Task 1' : 'Task 2';
  el.innerHTML = `${head}
  <div class="card"><div class="small" style="font-weight:700">Xem lại &amp; Soi lỗi cả bài</div>
    <div class="small muted" style="margin:4px 0 8px">Sửa lại cho liền mạch nếu cần. IELTS yêu cầu tối thiểu ${minTotal} từ.</div>
    <textarea id="wbAll" style="font-family:var(--serif);font-size:1rem;min-height:260px;line-height:1.6" ${cur.sent ? 'disabled' : ''}>${esc(text)}</textarea>
    <div class="row small" style="margin-top:6px"><span id="wbAllN" style="font-weight:600;color:${k >= minTotal ? 'var(--green)' : 'var(--muted)'}">${k}/${minTotal} từ</span><span class="grow"></span><button type="button" class="btn" id="wbQualBtn" style="min-height:30px;padding:2px 10px;font-size:.82rem">🩺 Đánh giá &amp; Soi từng câu</button></div>
    <div id="wbQualOut">${qualityReportHTML(text, { mode: 'essay', minWords: minTotal, task: taskLabel, targetBand: '7.0+' })}</div></div>
  ${cur.sent ? `<div class="callout blue"><div class="ci">✅</div><div class="grow small">Đã nộp bài <b>${k} từ</b>. Bài được lưu trong Nhật ký Viết và đã cập nhật Sổ lỗi cá nhân.</div></div>
    <details class="toggle" open><summary>📄 Bài mẫu đầy đủ Band 7.0+ (${wordsOf(it.model.join(' ')).length} từ)</summary><div class="wbmodel">${it.model.map((p) => `<p>${esc(p)}</p>`).join('')}${it.dataNote ? `<p class="muted small" style="margin-top:6px">ℹ️ ${esc(it.dataNote)}</p>` : ''}</div></details>
    <div class="row" style="margin-top:10px"><button type="button" class="btn grow" id="wbGemini" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">✨ Chấm bằng Gemini</button><button type="button" class="btn grow" id="wbCopy">📋 Sao chép bài</button><button type="button" class="btn primary grow" id="wbBack">Đề khác</button></div>`
    : `<div class="row"><button type="button" class="btn grow" id="wbPrev">← Sửa đoạn cuối</button><button type="button" class="btn grow" id="wbGeminiPre" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">✨ Chấm bằng Gemini</button><button type="button" class="btn primary grow" id="wbSend" ${k >= minTotal ? '' : 'disabled'}>${k >= minTotal ? `Nộp bài (${k} từ)` : `Cần thêm ${minTotal - k} từ`}</button></div>`}`;
  bind(el, ctx, steps, it, fmt);
  const ta = $('#wbAll');
  $('#wbQualBtn') && ($('#wbQualBtn').onclick = async () => {
    await recordWritingErrors(diagnoseWritingText(ta.value, { task: taskLabel }));
    $('#wbQualOut').innerHTML = qualityReportHTML(ta.value, { mode: 'essay', minWords: minTotal, task: taskLabel, targetBand: '7.0+' });
  });
  ta.oninput = () => { cur.final = ta.value; const kk = wordsOf(ta.value).length; const n = $('#wbAllN'); n.textContent = `${kk}/${minTotal} từ`; n.style.color = kk >= minTotal ? 'var(--green)' : 'var(--muted)'; const sb = $('#wbSend'); if (sb) { sb.disabled = kk < minTotal; sb.textContent = kk >= minTotal ? `Nộp bài (${kk} từ)` : `Cần thêm ${minTotal - kk} từ`; } };
  $('#wbPrev') && ($('#wbPrev').onclick = async () => { if (sendingId) return; cur.step = steps.length - 1; cur.final = undefined; await save(); viewBuild(el, ctx); });
  $('#wbSend') && ($('#wbSend').onclick = async () => {
    const c = cur;
    if (!c || c.sending || c.sent || sendingId) return;
    const final = ta.value; if (wordsOf(final).length < minTotal) return;
    sendingId = c.id;
    c.sending = true;
    const lockEls = ['#wbSend', '#wbPrev', '#wbList', '#wbSeeFmt'];
    lockEls.forEach((s) => { const n = el.querySelector(s); if (n) n.disabled = true; });
    el.querySelectorAll('[data-go]').forEach((b) => { b.disabled = true; });
    try {
      await recordWritingErrors(diagnoseWritingText(final, { task: taskLabel }));
      await ctx.submit({ ...it, task: taskLabel }, final);
      clearTimeout(saveT);
      c.sent = true;
      c.final = final;
      await updateMeta('wbuild', (m) => { const x = { ...(m || {}) }; delete x[c.id]; return x; }, {});
      if (cur === c && el.isConnected) viewBuild(el, ctx);
    } finally {
      c.sending = false;
      sendingId = null;
    }
  });
  const goGem = () => openGeminiGrader({ task: taskLabel, type: it.type || '', level: 'Band 7.0+', prompt: it.prompt, text: ta.value }, toast);
  $('#wbGemini') && ($('#wbGemini').onclick = goGem);
  $('#wbGeminiPre') && ($('#wbGeminiPre').onclick = goGem);
  $('#wbCopy') && ($('#wbCopy').onclick = () => ctx.copy({ ...it, task: taskLabel }, cur.final));
  $('#wbBack') && ($('#wbBack').onclick = () => { cur = null; viewBuild(el, ctx); });
}
