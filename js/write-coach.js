// Trung tâm Luyện Viết Chuyên Sâu IELTS Task 1 & Task 2 (Band 4.5–5.5 → 7.0+ · v3.28.0).
// 5 công cụ hợp nhất giải quyết trọn bộ điểm nghẽn Viết của người Việt:
// 1. 🧭 Lộ trình & Sổ lỗi cá nhân (tổng hợp lộ trình 4 bước + Top lỗi hay mắc nhất từ các bài viết).
// 2. 🩺 Soi & Chữa từng câu (gạch chân lỗi Chính tả · Từ loại · Ngữ pháp · Văn phong Band 5→7.0+ trực tiếp).
// 3. 🧠 Lập ý & Nhóm số liệu (Task 1: 7 dạng biểu đồ + Overview/Body; Task 2: 12 chủ đề + Máy PEEL 4 câu hỏi).
// 4. 🔄 Dịch Việt→Anh học thuật (24 bài) & Nâng cấp Band 5.0 → 7.0+ (16 bài).
// 5. ⏱️ Phòng thi bấm giờ thật (20 phút Task 1 / 40 phút Task 2) + Nhắc lỗi cá nhân + Lưu & Chấm.
import { esc, norm, dstr, wordsOf, toast } from './utils.js';
import { updateMeta } from './db.js';
import { qualityReportHTML, openGeminiGrader } from './write-check.js';
import {
  ERROR_CAT, diagnoseWritingText, sentenceDoctorHTML,
  recordWritingErrors, getWritingErrorLog,
} from './write-doctor.js';

let COACH_DATA = null;
const DRILL_PAID_CAP = 12;
const EXAM_PAID_CAP = 3;

const ui = {
  tab: 'roadmap',       // 'roadmap' | 'doctor' | 'planner' | 'drills' | 'exam'
  docTask: 'Task 2',
  docText: '',
  docChecked: false,
  planMode: 't1',       // 't1' | 't2'
  planT1Id: 'line',
  planT2Id: 'education',
  t1Boxes: { para: '', over: '', b1: '', b2: '' },
  peelBoxes: { p: '', e1: '', e2: '', l: '' },
  drillMode: 'vien',    // 'vien' | 'upgrade'
  drillFilter: 'all',   // 'all' | 'Task 1' | 'Task 2'
  drillIdx: 0,
  drillText: '',
  drillChecked: false,
  drillBusy: false,
  examId: 'ex-t1-1',
  examText: '',
  examSec: 20 * 60,
  examTotalSec: 20 * 60,
  examDeadline: 0,
  examRunning: false,
  examDone: false,
  examBusy: false,
  examTimer: 0,
};

const SAMPLE_FLAWED = {
  'Task 1': 'The chart give informations about how many percent of peoples used car from 2010 to 2020. It went up very strongly and then went down a little bit, however, bus usage was more lower. I think government should build more roads for kids and commuters.',
  'Task 2': 'Nowadays, more and more peoples live in big cities, however, this cause enviroment problems and make people stress. Although public transport is very good, but a lot of people still can to use private cars becuase it is more easier. There is many reasons why goverment don\'t solve this big problem.',
};

export async function loadCoachData() {
  if (COACH_DATA) return COACH_DATA;
  const r = await fetch('./data/writing/coach.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  COACH_DATA = await r.json();
  return COACH_DATA;
}

export function stopWriteCoachTimer() {
  if (ui.examTimer) {
    clearInterval(ui.examTimer);
    ui.examTimer = 0;
  }
  if (ui.examRunning && ui.examDeadline) {
    ui.examSec = Math.max(0, Math.ceil((ui.examDeadline - Date.now()) / 1000));
  }
  ui.examDeadline = 0;
  ui.examRunning = false;
}

export function resetWriteCoach() {
  stopWriteCoachTimer();
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function examPhaseText(secLeft, totalSec) {
  const elapsed = totalSec - secLeft;
  const isT1 = totalSec <= 25 * 60;
  const planEnd = isT1 ? 4 * 60 : 5 * 60;
  const writeEnd = isT1 ? 17 * 60 : 35 * 60;
  if (secLeft <= 0) return '⏰ Hết giờ! Hãy nộp bài để soi lỗi từng câu.';
  if (elapsed < planEnd) return isT1 ? '🧭 Giai đoạn 1 (0–4p): Đọc biểu đồ, chốt Overview 2 ý & nhóm Body 1/2' : '🧭 Giai đoạn 1 (0–5p): Lập dàn ý PEEL cho 2 thân bài';
  if (elapsed < writeEnd) return isT1 ? '✍️ Giai đoạn 2 (4–17p): Viết đủ 4 đoạn (≥150 từ), chèn số liệu so sánh' : '✍️ Giai đoạn 2 (5–35p): Viết 4 đoạn mạch lạc (≥250 từ), câu phức + collocation';
  return '🩺 Giai đoạn 3 (cuối): Dành 3–5 phút soát Chính tả, Từ loại (N/V/Adj/Adv), Thì & Số nhiều!';
}

function posTagHTML(pos) {
  const p = String(pos || '').toUpperCase();
  const c = p === 'N' ? 'blue' : p === 'V' ? 'red' : p === 'ADJ' ? 'green' : p === 'ADV' ? 'purple' : 'amber';
  return `<span class="mp-pos mp-c-${c}">${esc(p)}</span>`;
}

function renderRoadmapTab(errLog) {
  const top = errLog?.top || [];
  const errHTML = top.length
    ? `<div class="wc-errlog">
        ${top.map((it) => {
          const meta = ERROR_CAT[it.category] || { em: '⚠️', label: it.category, color: 'amber' };
          return `<div class="wc-err-row">
            <span class="mp-pos mp-c-${esc(meta.color)}">${meta.em} ${esc(meta.label)}</span>
            <div class="grow" style="min-width:0">
              <div class="small"><b>${esc(it.label)}</b> <span class="tag yellow">×${it.count} lần</span></div>
              <div class="muted" style="font-size:.76rem">${esc(it.tip)}</div>
            </div>
          </div>`;
        }).join('')}
      </div>`
    : `<div class="note small">Chưa có dữ liệu lỗi cá nhân. Hãy mở tab <b>🩺 Soi &amp; Chữa từng câu</b> (hoặc làm 1 bài ở Phòng thi), hệ thống sẽ tự ghi nhận các lỗi Chính tả · Từ loại · Ngữ pháp bạn hay mắc nhất để nhắc trước mỗi lần viết!</div>`;

  return `<div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;font-size:1rem;margin-bottom:4px">🗺️ Lộ trình chữa bệnh Viết (Band 4.5–5.5 → 7.0+)</div>
    <div class="small muted" style="margin-bottom:10px">Đi đúng 4 bước theo thứ tự để hết bí ý, hết dịch từng từ, hết sai từ loại/chính tả và kịp giờ phòng thi:</div>
    <div class="wc-steps">
      <div class="wc-step">
        <span class="tag blue">Bước 1</span>
        <div class="grow">
          <b>Sửa lỗi Chính tả · Từ loại · Dịch từng từ (10 phút/ngày)</b>
          <div class="small muted">Luyện 24 câu Dịch tư duy Việt→Anh &amp; 16 câu Nâng Band 5→7.0+, kết hợp Chương 7 Tiền tố/Hậu tố/Từ loại.</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <button type="button" class="btn small primary" data-wc-tab="drills">🔄 Vào Dịch Việt→Anh &amp; Nâng 7.0+</button>
            <button type="button" class="btn small" data-wc-jump="ladder">🌱 Viết từ gốc (6 tầng)</button>
          </div>
        </div>
      </div>
      <div class="wc-step">
        <span class="tag blue">Bước 2</span>
        <div class="grow">
          <b>Hết đứng hình khi nhìn biểu đồ Task 1 &amp; đề Task 2</b>
          <div class="small muted">Nắm công thức Overview + nhóm Body 1/2 cho 7 dạng Task 1 và Kho ý 12 chủ đề + Máy PEEL cho Task 2.</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <button type="button" class="btn small primary" data-wc-tab="planner">🧠 Mở Xưởng Lập ý &amp; Nhóm số liệu</button>
            <button type="button" class="btn small" data-wc-jump="t1path">📊 Task 1 (15 chặng)</button>
            <button type="button" class="btn small" data-wc-jump="t2path">📝 Task 2 (9 chặng)</button>
          </div>
        </div>
      </div>
      <div class="wc-step">
        <span class="tag blue">Bước 3</span>
        <div class="grow">
          <b>Viết từng đoạn &amp; Soi chữa từng câu ngay tại chỗ</b>
          <div class="small muted">Dán hoặc viết bài → soi gạch chân từng câu sai chính tả, sai từ loại, lặp từ, văn nói rồi sửa ngay đến khi sạch lỗi.</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <button type="button" class="btn small primary" data-wc-tab="doctor">🩺 Mở Bộ Soi &amp; Chữa từng câu</button>
            <button type="button" class="btn small" data-wc-jump="build">🧱 Viết từng bước</button>
            <button type="button" class="btn small" data-wc-jump="daily">📆 Viết hằng ngày</button>
          </div>
        </div>
      </div>
      <div class="wc-step">
        <span class="tag green">Bước 4</span>
        <div class="grow">
          <b>Rèn tốc độ phòng thi bấm giờ thật (20 phút / 40 phút)</b>
          <div class="small muted">Tập chia 3 giai đoạn (Lập ý → Viết → Soát lỗi) với nhắc nhở từ chính Sổ lỗi cá nhân của bạn.</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <button type="button" class="btn small primary" data-wc-tab="exam">⏱️ Vào Phòng thi 20p / 40p</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="card">
    <div class="row" style="margin-bottom:8px;align-items:center">
      <b class="grow">🩺 Sổ lỗi Viết cá nhân của bạn</b>
      <span class="tag">${errLog?.totalChecks || 0} lần soi</span>
    </div>
    ${errHTML}
  </div>`;
}

function renderDoctorTab() {
  const wc = wordsOf(ui.docText).length;
  const minW = ui.docTask === 'Task 1' ? 150 : 250;
  const report = ui.docChecked && wc >= 4
    ? qualityReportHTML(ui.docText, { mode: wc >= 80 ? 'essay' : 'paragraph', minWords: minW, task: ui.docTask, targetBand: '7.0+' })
    : '';
  return `<div class="card" style="margin-bottom:10px">
    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <b class="grow">🩺 Bác sĩ Viết — Soi &amp; Chữa từng câu</b>
      <button type="button" class="chip ${ui.docTask === 'Task 1' ? 'on' : ''}" data-doc-task="Task 1">📊 Task 1</button>
      <button type="button" class="chip ${ui.docTask === 'Task 2' ? 'on' : ''}" data-doc-task="Task 2">📝 Task 2</button>
    </div>
    <div class="small muted" style="margin-bottom:8px">Dán hoặc gõ câu/đoạn/bài của bạn → hệ thống gạch chân ngay lỗi <b>Chính tả · Từ loại · Ngữ pháp · Văn nói Band 5.0 · Cấu trúc câu</b> và chỉ cách sửa lên <b>Band 7.0+</b>.</div>
    <textarea id="wcDocInput" rows="7" placeholder="Nhập hoặc dán đoạn văn / bài viết IELTS (${esc(ui.docTask)}) của bạn tại đây…">${esc(ui.docText)}</textarea>
    <div class="row small muted" style="margin:6px 0 8px;gap:6px;flex-wrap:wrap">
      <span>Số từ: <b id="wcDocCount">${wc}</b> (chuẩn ${esc(ui.docTask)}: ≥${minW} từ)</span>
      <span class="grow"></span>
      <button type="button" class="btn small" id="wcDocSample">🧪 Tải bài mẫu lỗi Band 5.0</button>
      <button type="button" class="btn small" id="wcDocClear">Xoá</button>
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <button type="button" class="btn primary grow" id="wcDocRun">🩺 Soi &amp; Chữa từng câu ngay</button>
      <button type="button" class="btn" id="wcDocGemini">✨ Chấm sâu AI Gemini</button>
    </div>
  </div>
  <div id="wcDocOut">${report}</div>`;
}

function renderPlannerTab(data) {
  const modeBar = `<div class="row" style="gap:6px;margin-bottom:10px">
    <button type="button" class="btn grow ${ui.planMode === 't1' ? 'primary' : ''}" data-pm="t1">📊 Task 1 · 7 dạng biểu đồ</button>
    <button type="button" class="btn grow ${ui.planMode === 't2' ? 'primary' : ''}" data-pm="t2">📝 Task 2 · 12 chủ đề + PEEL</button>
  </div>`;

  if (ui.planMode === 't1') {
    const list = data.task1Playbook || [];
    const cur = list.find((x) => x.id === ui.planT1Id) || list[0];
    return `${modeBar}
    <div class="chips" style="margin-bottom:10px">${list.map((x) => `<button type="button" class="chip ${x.id === cur.id ? 'on' : ''}" data-pt1="${esc(x.id)}">${esc(x.em)} ${esc(x.title.replace(/\s*\([^)]*\)/, ''))}</button>`).join('')}</div>
    <div class="card" style="margin-bottom:10px">
      <div style="font-weight:800;font-size:1rem;margin-bottom:6px">${esc(cur.em)} ${esc(cur.title)}</div>
      <div class="wc-box blue"><b>1. Công thức Overview 2 ý (KHÔNG đưa số liệu):</b><div class="small" style="margin-top:3px;font-family:var(--serif)">${esc(cur.overviewFormula)}</div></div>
      <div class="wc-box green"><b>2. Chiến thuật nhóm số liệu Body 1 / Body 2:</b><div class="small" style="margin-top:3px">${esc(cur.groupingStrategy)}</div></div>
      <div class="wc-box amber"><b>⚠️ Bẫy mất điểm cần tránh:</b><div class="small" style="margin-top:3px">${esc(cur.trapVi)}</div></div>
      <div style="font-weight:700;font-size:.88rem;margin:10px 0 6px">🏷️ Từ vựng ăn điểm phân rõ Từ loại (N · V · Adj · Adv):</div>
      <div class="wc-vgrid">${(cur.posVocab || []).map((v) => `<div class="wc-vchip">${posTagHTML(v.pos)} <b>${esc(v.phrase)}</b> <span class="muted small">— ${esc(v.vi)}</span></div>`).join('')}</div>
      <details style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px">
        <summary class="small" style="cursor:pointer;font-weight:700">📌 Xem đề mẫu &amp; Overview chuẩn Band 7.0+</summary>
        <div class="small muted" style="margin-top:6px"><b>Đề:</b> ${esc(cur.samplePrompt)}</div>
        <div class="b45-rex good" style="margin-top:6px"><span>7.0+</span><div class="small" style="font-family:var(--serif)">${esc(cur.sampleOverviewB7)}</div></div>
      </details>
    </div>
    <div class="card">
      <div style="font-weight:700;margin-bottom:6px">✍️ Khung lập dàn ý nhanh Task 1 (4 đoạn)</div>
      <label class="small">1. Mở bài (Paraphrase đề)</label>
      <textarea id="wcT1Para" rows="2" placeholder="The chart illustrates / compares...">${esc(ui.t1Boxes.para)}</textarea>
      <label class="small" style="margin-top:6px">2. Tổng quan (Overview 2 ý nổi bật — không số)</label>
      <textarea id="wcT1Over" rows="2" placeholder="Overall, ... whereas ...">${esc(ui.t1Boxes.over)}</textarea>
      <label class="small" style="margin-top:6px">3. Thân bài 1 (Nhóm số liệu 1 + so sánh)</label>
      <textarea id="wcT1B1" rows="3" placeholder="Looking first at..., ... accounted for...">${esc(ui.t1Boxes.b1)}</textarea>
      <label class="small" style="margin-top:6px">4. Thân bài 2 (Nhóm còn lại + điểm đối chiếu)</label>
      <textarea id="wcT1B2" rows="3" placeholder="In contrast, ... declined / remained...">${esc(ui.t1Boxes.b2)}</textarea>
      <button type="button" class="btn primary block" id="wcT1SendDoc" style="margin-top:10px">🩺 Gộp 4 đoạn &amp; Chuyển sang Soi từng câu →</button>
    </div>`;
  }

  const topics = data.task2Ideas || [];
  const cur = topics.find((x) => x.id === ui.planT2Id) || topics[0];
  return `${modeBar}
  <div class="chips" style="margin-bottom:10px">${topics.map((x) => `<button type="button" class="chip ${x.id === cur.id ? 'on' : ''}" data-pt2="${esc(x.id)}">${esc(x.em)} ${esc(x.topic.split(' (')[0])}</button>`).join('')}</div>
  <div class="card" style="margin-bottom:10px">
    <div style="font-weight:800;font-size:1rem;margin-bottom:4px">${esc(cur.em)} ${esc(cur.topic)}</div>
    <div class="b45-prompt" style="margin-bottom:10px">${esc(cur.samplePrompt)}</div>
    <div style="font-weight:700;font-size:.88rem;margin-bottom:6px">💡 2 Luồng lập luận PEEL chuẩn Band 7.0+ (không còn bí ý):</div>
    ${(cur.angles || []).map((ag) => `<details class="wc-angle" open>
      <summary><b>${esc(ag.side)}</b></summary>
      <div class="small" style="margin-top:6px;display:flex;flex-direction:column;gap:4px">
        <div><span class="tag blue">P · Luận điểm</span> ${esc(ag.point)}</div>
        <div><span class="tag purple">E · Giải thích</span> ${esc(ag.explain)}</div>
        <div><span class="tag green">E · Ví dụ</span> ${esc(ag.example)}</div>
        <div><span class="tag yellow">L · Hệ quả</span> ${esc(ag.impact)}</div>
      </div>
    </details>`).join('')}
    <div style="font-weight:700;font-size:.88rem;margin:10px 0 6px">🏷️ Từ vựng học thuật gắn rõ Từ loại &amp; Collocation:</div>
    <div class="wc-vgrid">${(cur.vocab || []).map((v) => `<div class="wc-vchip">${posTagHTML(v.pos)} <b>${esc(v.word)}</b> <span class="muted small">(${esc(v.vi)})</span><div class="small" style="color:var(--blue-tx);margin-top:2px">🔗 ${esc(v.colloc)}</div></div>`).join('')}</div>
  </div>
  <div class="card">
    <div style="font-weight:700;margin-bottom:4px">🧩 Máy dựng đoạn văn PEEL 4 câu hỏi</div>
    <div class="small muted" style="margin-bottom:8px">Trả lời từng câu hỏi nhỏ bằng tiếng Anh (tham khảo luồng ý &amp; từ vựng phía trên), hệ thống sẽ ghép thành 1 đoạn thân bài hoàn chỉnh rồi soi từng câu cho bạn!</div>
    <label class="small"><b>P — Point:</b> Luận điểm chính của đoạn này là gì?</label>
    <textarea id="wcPeelP" rows="2" placeholder="One primary reason is that...">${esc(ui.peelBoxes.p)}</textarea>
    <label class="small" style="margin-top:6px"><b>E — Explain:</b> Tại sao điều này xảy ra? Cơ chế như thế nào?</label>
    <textarea id="wcPeelE1" rows="2" placeholder="This is largely because... / As a result of this,...">${esc(ui.peelBoxes.e1)}</textarea>
    <label class="small" style="margin-top:6px"><b>E — Example:</b> Ví dụ cụ thể ở xã hội / thực tế?</label>
    <textarea id="wcPeelE2" rows="2" placeholder="For instance, ...">${esc(ui.peelBoxes.e2)}</textarea>
    <label class="small" style="margin-top:6px"><b>L — Link / Impact:</b> Hệ quả dài hạn &amp; chốt lại đề bài?</label>
    <textarea id="wcPeelL" rows="2" placeholder="Consequently, ...">${esc(ui.peelBoxes.l)}</textarea>
    <button type="button" class="btn primary block" id="wcPeelSendDoc" style="margin-top:10px">🩺 Ghép thành đoạn PEEL &amp; Soi từng câu →</button>
  </div>`;
}

function getFilteredDrills(data) {
  const src = ui.drillMode === 'vien' ? (data.viEnDrills || []) : (data.upgradeDrills || []);
  return src.filter((x) => ui.drillFilter === 'all' || x.task === ui.drillFilter);
}

function renderDrillsTab(data) {
  const list = getFilteredDrills(data);
  const idx = list.length ? ((ui.drillIdx % list.length) + list.length) % list.length : 0;
  const cur = list[idx];

  const modeBar = `<div class="row" style="gap:6px;margin-bottom:8px">
    <button type="button" class="btn grow ${ui.drillMode === 'vien' ? 'primary' : ''}" data-dm="vien">🇻🇳→🇬🇧 Dịch Việt→Anh (${data.viEnDrills?.length || 0})</button>
    <button type="button" class="btn grow ${ui.drillMode === 'upgrade' ? 'primary' : ''}" data-dm="upgrade">⬆️ Nâng Band 5→7.0+ (${data.upgradeDrills?.length || 0})</button>
  </div>
  <div class="chips" style="margin-bottom:10px">
    ${[['all', 'Tất cả'], ['Task 1', '📊 Task 1'], ['Task 2', '📝 Task 2']].map(([k, l]) => `<button type="button" class="chip ${ui.drillFilter === k ? 'on' : ''}" data-df="${esc(k)}">${l}</button>`).join('')}
  </div>`;

  if (!cur) return `${modeBar}<p class="muted center">Không có bài phù hợp.</p>`;

  const checkBlock = ui.drillChecked ? (() => {
    const doc = sentenceDoctorHTML(ui.drillText, { task: cur.task });
    const kws = cur.keywords || [];
    const low = norm(ui.drillText);
    const hitKws = kws.filter((k) => low.includes(norm(k)));
    return `<div style="margin-top:10px">
      ${kws.length ? `<div class="small" style="margin-bottom:6px">🎯 Từ khoá ý chính đã dùng: <b>${hitKws.length}/${kws.length}</b> ${kws.map((k) => `<span class="tag ${hitKws.includes(k) ? 'green' : ''}">${hitKws.includes(k) ? '✓ ' : ''}${esc(k)}</span>`).join(' ')}</div>` : ''}
      ${doc}
      <div class="b45-rex good" style="margin-top:8px"><span>7.0+</span><div><div style="font-family:var(--serif);font-weight:600">${esc(cur.band7Model)}</div>
        ${cur.whyVi ? `<div class="small muted" style="margin-top:4px">💡 ${esc(cur.whyVi)}</div>` : ''}
        ${cur.upgradeNotes?.length ? `<ul class="small muted" style="margin:5px 0 0;padding-left:16px">${cur.upgradeNotes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      </div></div>
    </div>`;
  })() : '';

  if (ui.drillMode === 'vien') {
    return `${modeBar}
    <div class="card">
      <div class="row small" style="gap:6px;margin-bottom:8px;align-items:center">
        <span class="tag blue">${esc(cur.task)}</span>
        <span class="muted">Bài ${idx + 1}/${list.length}</span>
        <span class="grow"></span>
        <button type="button" class="btn small" id="wcDrillPrev">‹ Trước</button>
        <button type="button" class="btn small" id="wcDrillNext">Tiếp ›</button>
      </div>
      <div class="wc-box blue"><b>🇻🇳 Ý nghĩ tiếng Việt cần diễn đạt:</b><div style="font-size:1rem;font-weight:700;margin-top:4px">“${esc(cur.viThought)}”</div></div>
      <div class="b45-rex bad" style="margin:8px 0"><span>Bẫy 5.0</span><div class="small"><s>${esc(cur.vietTrap)}</s><div class="muted" style="font-size:.75rem;margin-top:2px">⚠️ Đừng dịch từng từ kiểu này! Hãy dùng từ loại &amp; cụm gợi ý bên dưới:</div></div></div>
      <div class="row" style="gap:5px;flex-wrap:wrap;margin-bottom:8px">
        ${(cur.hints || []).map((h) => `<span class="tag purple">${esc(h)}</span>`).join('')}
      </div>
      <textarea id="wcDrillInput" rows="3" placeholder="Viết câu tiếng Anh chuẩn Band 7.0+ của bạn (dùng các cụm gợi ý trên)…">${esc(ui.drillText)}</textarea>
      <div class="row" style="gap:8px;margin-top:8px">
        <button type="button" class="btn primary grow" id="wcDrillCheck">🩺 Kiểm tra &amp; Xem đáp án 7.0+</button>
        ${ui.drillChecked ? '<button type="button" class="btn" id="wcDrillNext2">Bài tiếp ›</button>' : ''}
      </div>
      ${checkBlock}
    </div>`;
  }

  return `${modeBar}
  <div class="card">
    <div class="row small" style="gap:6px;margin-bottom:8px;align-items:center">
      <span class="tag blue">${esc(cur.task)}</span>
      <span class="tag purple">${esc(cur.focus)}</span>
      <span class="grow"></span>
      <span class="muted">${idx + 1}/${list.length}</span>
      <button type="button" class="btn small" id="wcDrillPrev">‹</button>
      <button type="button" class="btn small" id="wcDrillNext">›</button>
    </div>
    <div class="b45-rex bad" style="margin-bottom:8px"><span>Band 5.0</span><div style="font-family:var(--serif)">${esc(cur.band5Text)}</div></div>
    <div class="small muted" style="margin-bottom:6px"><b>🎯 Nhiệm vụ:</b> ${esc(cur.taskHint)}</div>
    <div class="row" style="gap:5px;flex-wrap:wrap;margin-bottom:8px">
      ${(cur.errorTags || []).map((t) => `<span class="tag yellow">${esc(t)}</span>`).join('')}
    </div>
    <textarea id="wcDrillInput" rows="3" placeholder="Viết lại câu/đoạn trên cho đúng ngữ pháp, từ loại, chính tả & học thuật Band 7.0+…">${esc(ui.drillText)}</textarea>
    <div class="row" style="gap:8px;margin-top:8px">
      <button type="button" class="btn primary grow" id="wcDrillCheck">🩺 Soi bản sửa &amp; So sánh 7.0+</button>
      ${ui.drillChecked ? '<button type="button" class="btn" id="wcDrillNext2">Bài tiếp ›</button>' : ''}
    </div>
    ${checkBlock}
  </div>`;
}

function renderExamTab(data, errLog) {
  const prompts = data.examPrompts || [];
  const cur = prompts.find((x) => x.id === ui.examId) || prompts[0];
  const wc = wordsOf(ui.examText).length;
  const topErr = (errLog?.top || []).slice(0, 3);
  const pct = Math.min(100, Math.round((wc / Math.max(1, cur.minWords)) * 100));

  const report = ui.examDone && wc >= 12
    ? qualityReportHTML(ui.examText, { mode: 'essay', minWords: cur.minWords, task: cur.task, targetBand: '7.0+' })
    : '';

  return `<div class="card" style="margin-bottom:10px">
    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <b>⏱️ Phòng thi bấm giờ thật</b>
      <span class="tag ${cur.task === 'Task 1' ? 'blue' : 'purple'}">${esc(cur.task)} · ${cur.minutes} phút · ≥${cur.minWords} từ</span>
    </div>
    <label class="small" for="wcExamPick">Chọn đề luyện thi (${prompts.length} đề chuẩn Task 1 &amp; Task 2):</label>
    <select id="wcExamPick" style="margin-bottom:8px">
      ${prompts.map((p) => `<option value="${esc(p.id)}" ${p.id === cur.id ? 'selected' : ''}>[${esc(p.task)} · ${p.minutes}p] ${esc(p.type)} — ${esc(p.title)}</option>`).join('')}
    </select>
    <div class="b45-prompt">${esc(cur.prompt)}</div>
    ${cur.dataBrief ? `<div class="wc-box blue" style="margin-top:8px"><b>📋 Dữ liệu / Gợi ý nhanh:</b><div class="small" style="margin-top:3px">${esc(cur.dataBrief)}</div></div>` : ''}
    ${topErr.length ? `<div class="wc-box amber" style="margin-top:8px"><b>🩺 Nhắc từ Sổ lỗi của bạn trước khi viết:</b><div class="small" style="margin-top:3px">${topErr.map((e) => `• Tránh lỗi <b>${esc(e.label)}</b> (×${e.count})`).join('<br>')}</div></div>` : ''}
    <div class="wc-clock-bar">
      <div>
        <div class="wc-clock ${ui.examSec <= 180 ? 'is-low' : ''}" id="wcExamClock">${fmtClock(ui.examSec)}</div>
        <div class="small muted" id="wcExamPhase">${esc(examPhaseText(ui.examSec, ui.examTotalSec))}</div>
      </div>
      <div class="row" style="gap:6px">
        <button type="button" class="btn small primary" id="wcExamToggle">${ui.examRunning ? '⏸ Tạm dừng' : '▶ Bắt đầu bấm giờ'}</button>
        <button type="button" class="btn small" id="wcExamReset">↺ Đặt lại</button>
      </div>
    </div>
    <textarea id="wcExamInput" rows="10" placeholder="Bấm ▶ Bắt đầu bấm giờ rồi viết bài ${esc(cur.task)} tại đây…">${esc(ui.examText)}</textarea>
    <div class="row small" style="margin:6px 0;align-items:center;gap:8px">
      <span>Số từ: <b id="wcExamWords">${wc}</b> / ${cur.minWords} từ</span>
      <div class="td-v-bar grow"><i id="wcExamBar" style="width:${pct}%"></i></div>
    </div>
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
      <button type="button" class="btn primary grow" id="wcExamSubmit">✅ Nộp bài &amp; Soi lỗi từng câu</button>
      <button type="button" class="btn" id="wcExamGemini">✨ Chấm sâu AI Gemini</button>
    </div>
  </div>
  <div id="wcExamOut">${report}</div>`;
}

export async function viewWriteCoach(el, ctx) {
  let data;
  try {
    data = await loadCoachData();
  } catch {
    el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được Trung tâm Luyện Viết 7.0+. Kiểm tra mạng rồi thử lại.</div></div>';
    return;
  }

  const draw = async () => {
    const errLog = await getWritingErrorLog();
    if (!el.isConnected) return;

    const body = ui.tab === 'roadmap' ? renderRoadmapTab(errLog)
      : ui.tab === 'doctor' ? renderDoctorTab()
        : ui.tab === 'planner' ? renderPlannerTab(data)
          : ui.tab === 'drills' ? renderDrillsTab(data)
            : renderExamTab(data, errLog);

    el.innerHTML = `<div class="b45-tabs" style="margin-bottom:10px">
      <button type="button" class="${ui.tab === 'roadmap' ? 'on' : ''}" data-wc-tab="roadmap">🧭 Lộ trình &amp; Sổ lỗi</button>
      <button type="button" class="${ui.tab === 'doctor' ? 'on' : ''}" data-wc-tab="doctor">🩺 Soi từng câu</button>
      <button type="button" class="${ui.tab === 'planner' ? 'on' : ''}" data-wc-tab="planner">🧠 Lập ý &amp; PEEL</button>
      <button type="button" class="${ui.tab === 'drills' ? 'on' : ''}" data-wc-tab="drills">🔄 Dịch &amp; Nâng 7.0+</button>
      <button type="button" class="${ui.tab === 'exam' ? 'on' : ''}" data-wc-tab="exam">⏱️ Phòng thi</button>
    </div>
    ${body}`;

    el.querySelectorAll('[data-wc-tab]').forEach((b) => {
      b.onclick = () => {
        if (ui.tab === 'exam' && b.dataset.wcTab !== 'exam') stopWriteCoachTimer();
        ui.tab = b.dataset.wcTab;
        draw();
      };
    });
    el.querySelectorAll('[data-wc-jump]').forEach((b) => {
      b.onclick = () => { stopWriteCoachTimer(); ctx.goTab?.(b.dataset.wcJump); };
    });

    // Tab 2: Bác sĩ Soi từng câu
    el.querySelectorAll('[data-doc-task]').forEach((b) => {
      b.onclick = () => { ui.docTask = b.dataset.docTask; draw(); };
    });
    const docInp = el.querySelector('#wcDocInput');
    if (docInp) {
      docInp.oninput = () => {
        ui.docText = docInp.value;
        const cEl = el.querySelector('#wcDocCount');
        if (cEl) cEl.textContent = String(wordsOf(ui.docText).length);
      };
    }
    el.querySelector('#wcDocSample')?.addEventListener('click', () => {
      ui.docText = SAMPLE_FLAWED[ui.docTask] || SAMPLE_FLAWED['Task 2'];
      ui.docChecked = true;
      draw();
    });
    el.querySelector('#wcDocClear')?.addEventListener('click', () => {
      ui.docText = ''; ui.docChecked = false; draw();
    });
    el.querySelector('#wcDocRun')?.addEventListener('click', async () => {
      if (wordsOf(ui.docText).length < 4) return toast('Hãy nhập ít nhất 4 từ để soi lỗi từng câu.');
      const diag = diagnoseWritingText(ui.docText, { task: ui.docTask });
      await recordWritingErrors(diag);
      ui.docChecked = true;
      draw();
    });
    el.querySelector('#wcDocGemini')?.addEventListener('click', () => {
      if (wordsOf(ui.docText).length < 15) return toast('Hãy viết ít nhất 15 từ trước khi gửi chấm Gemini.');
      openGeminiGrader({ task: ui.docTask, level: 'Band 7.0+', prompt: `Tự luyện ${ui.docTask}`, text: ui.docText }, toast);
    });

    // Tab 3: Lập ý & Nhóm số liệu + PEEL
    el.querySelectorAll('[data-pm]').forEach((b) => { b.onclick = () => { ui.planMode = b.dataset.pm; draw(); }; });
    el.querySelectorAll('[data-pt1]').forEach((b) => { b.onclick = () => { ui.planT1Id = b.dataset.pt1; draw(); }; });
    el.querySelectorAll('[data-pt2]').forEach((b) => { b.onclick = () => { ui.planT2Id = b.dataset.pt2; draw(); }; });

    const bindBox = (sel, obj, key) => {
      const n = el.querySelector(sel);
      if (n) n.oninput = () => { obj[key] = n.value; };
    };
    bindBox('#wcT1Para', ui.t1Boxes, 'para');
    bindBox('#wcT1Over', ui.t1Boxes, 'over');
    bindBox('#wcT1B1', ui.t1Boxes, 'b1');
    bindBox('#wcT1B2', ui.t1Boxes, 'b2');
    bindBox('#wcPeelP', ui.peelBoxes, 'p');
    bindBox('#wcPeelE1', ui.peelBoxes, 'e1');
    bindBox('#wcPeelE2', ui.peelBoxes, 'e2');
    bindBox('#wcPeelL', ui.peelBoxes, 'l');

    el.querySelector('#wcT1SendDoc')?.addEventListener('click', async () => {
      const combined = [ui.t1Boxes.para, ui.t1Boxes.over, ui.t1Boxes.b1, ui.t1Boxes.b2]
        .map((s) => s.trim()).filter(Boolean).join('\n\n');
      if (wordsOf(combined).length < 10) return toast('Hãy điền ít nhất vài câu vào khung dàn ý Task 1 trước.');
      ui.docTask = 'Task 1';
      ui.docText = combined;
      ui.docChecked = true;
      await recordWritingErrors(diagnoseWritingText(combined, { task: 'Task 1' }));
      ui.tab = 'doctor';
      draw();
    });
    el.querySelector('#wcPeelSendDoc')?.addEventListener('click', async () => {
      const combined = [ui.peelBoxes.p, ui.peelBoxes.e1, ui.peelBoxes.e2, ui.peelBoxes.l]
        .map((s) => s.trim()).filter(Boolean).join(' ');
      if (wordsOf(combined).length < 10) return toast('Hãy điền các câu trả lời PEEL trước khi ghép đoạn.');
      ui.docTask = 'Task 2';
      ui.docText = combined;
      ui.docChecked = true;
      await recordWritingErrors(diagnoseWritingText(combined, { task: 'Task 2' }));
      ui.tab = 'doctor';
      draw();
    });

    // Tab 4: Dịch Việt→Anh & Nâng Band 5→7.0+
    el.querySelectorAll('[data-dm]').forEach((b) => {
      b.onclick = () => { ui.drillMode = b.dataset.dm; ui.drillIdx = 0; ui.drillText = ''; ui.drillChecked = false; draw(); };
    });
    el.querySelectorAll('[data-df]').forEach((b) => {
      b.onclick = () => { ui.drillFilter = b.dataset.df; ui.drillIdx = 0; ui.drillText = ''; ui.drillChecked = false; draw(); };
    });
    const moveDrill = (delta) => {
      const list = getFilteredDrills(data);
      if (!list.length) return;
      ui.drillIdx = (ui.drillIdx + delta + list.length) % list.length;
      ui.drillText = '';
      ui.drillChecked = false;
      draw();
    };
    el.querySelector('#wcDrillPrev')?.addEventListener('click', () => moveDrill(-1));
    el.querySelector('#wcDrillNext')?.addEventListener('click', () => moveDrill(1));
    el.querySelector('#wcDrillNext2')?.addEventListener('click', () => moveDrill(1));
    const dInp = el.querySelector('#wcDrillInput');
    if (dInp) dInp.oninput = () => { ui.drillText = dInp.value; };
    el.querySelector('#wcDrillCheck')?.addEventListener('click', async () => {
      if (ui.drillBusy) return;
      const ws = wordsOf(ui.drillText);
      const wc = ws.length;
      if (wc < 6) return toast('Hãy viết câu đầy đủ (tối thiểu 6 từ) trước khi kiểm tra nhé!');
      ui.drillBusy = true;
      try {
        const list = getFilteredDrills(data);
        const cur = list[ui.drillIdx % list.length];
        const diag = diagnoseWritingText(ui.drillText, { task: cur?.task || 'Task 2' });
        await recordWritingErrors(diag);
        const uniq = new Set(ws.map((w) => w.toLowerCase())).size;
        const copiedFlawed = norm(ui.drillText) === norm(cur?.band5Text || '') || norm(ui.drillText) === norm(cur?.vietTrap || '');
        const qualityOk = uniq >= 5 && (uniq / wc) >= 0.55 && !copiedFlawed;
        const locked = Boolean(ctx.isRewardLocked?.());
        if (qualityOk && !locked) {
          const today = dstr();
          const slotKey = `${cur?.id || ui.drillIdx}`;
          let grant = false;
          await updateMeta('writeCoachPaid', (m) => {
            const same = m.date === today;
            const paid = same ? (m.paid || 0) : 0;
            const doneIds = same && Array.isArray(m.doneIds) ? m.doneIds : [];
            m.date = today;
            if (!doneIds.includes(slotKey) && paid < DRILL_PAID_CAP) {
              m.paid = paid + 1;
              m.doneIds = [...doneIds, slotKey];
              grant = true;
            } else {
              m.paid = paid;
              m.doneIds = doneIds;
            }
          }, { date: today, paid: 0, doneIds: [] });
          if (grant) {
            await ctx.bump?.('words', Math.min(40, wc));
            await ctx.award?.('wri', 4, `Luyện câu Viết 7.0+ (${wc} từ)`);
            toast('✅ Đã soi bài & cộng +4 EXP Viết!');
          }
        } else if (locked) {
          toast('🚨 Hoàn thành bài kiểm tra trí nhớ trước để nhận thưởng EXP (đã soi lỗi xong).', 3200);
        }
        ui.drillChecked = true;
      } finally {
        ui.drillBusy = false;
      }
      draw();
    });

    // Tab 5: Phòng thi bấm giờ
    const prompts = data.examPrompts || [];
    const curExam = prompts.find((x) => x.id === ui.examId) || prompts[0];
    el.querySelector('#wcExamPick')?.addEventListener('change', (e) => {
      stopWriteCoachTimer();
      ui.examId = e.target.value;
      const nx = prompts.find((x) => x.id === ui.examId) || prompts[0];
      ui.examTotalSec = (nx.minutes || 20) * 60;
      ui.examSec = ui.examTotalSec;
      ui.examText = '';
      ui.examDone = false;
      draw();
    });
    const exInp = el.querySelector('#wcExamInput');
    if (exInp) {
      exInp.oninput = () => {
        ui.examText = exInp.value;
        const wc = wordsOf(ui.examText).length;
        const wEl = el.querySelector('#wcExamWords');
        const bEl = el.querySelector('#wcExamBar');
        if (wEl) wEl.textContent = String(wc);
        if (bEl) bEl.style.width = `${Math.min(100, Math.round((wc / Math.max(1, curExam.minWords)) * 100))}%`;
      };
    }
    el.querySelector('#wcExamToggle')?.addEventListener('click', () => {
      if (ui.examRunning) {
        stopWriteCoachTimer();
        draw();
        return;
      }
      if (ui.examSec <= 0) ui.examSec = ui.examTotalSec;
      ui.examDeadline = Date.now() + ui.examSec * 1000;
      ui.examRunning = true;
      ui.examTimer = setInterval(() => {
        if (!el.isConnected) { stopWriteCoachTimer(); return; }
        ui.examSec = Math.max(0, Math.ceil((ui.examDeadline - Date.now()) / 1000));
        const clk = el.querySelector('#wcExamClock');
        const ph = el.querySelector('#wcExamPhase');
        if (clk) {
          clk.textContent = fmtClock(ui.examSec);
          clk.classList.toggle('is-low', ui.examSec <= 180);
        }
        if (ph) ph.textContent = examPhaseText(ui.examSec, ui.examTotalSec);
        if (ui.examSec <= 0) {
          stopWriteCoachTimer();
          toast('⏰ Hết giờ phòng thi! Bấm Nộp bài để soi lỗi từng câu nhé.', 4000);
          draw();
        }
      }, 500);
      draw();
    });
    el.querySelector('#wcExamReset')?.addEventListener('click', () => {
      stopWriteCoachTimer();
      ui.examSec = ui.examTotalSec;
      ui.examDone = false;
      draw();
    });
    el.querySelector('#wcExamSubmit')?.addEventListener('click', async () => {
      if (ui.examBusy) return;
      const ws = wordsOf(ui.examText);
      const wc = ws.length;
      if (wc < 30) return toast('Hãy viết ít nhất 30 từ trước khi nộp bài phòng thi.');
      ui.examBusy = true;
      stopWriteCoachTimer();
      try {
        const today = dstr();
        const diag = diagnoseWritingText(ui.examText, { task: curExam.task });
        await recordWritingErrors(diag);
        const examKey = `exam:${curExam.id}:${today}`;
        await updateMeta('writings', (w) => {
          const arr = Array.isArray(w) ? [...w] : [];
          const entry = {
            id: 'wex_' + Date.now(),
            examKey,
            at: Date.now(),
            date: today,
            task: curExam.task,
            title: `Phòng thi · ${curExam.title}`,
            prompt: curExam.prompt,
            text: ui.examText,
            words: wc,
          };
          const prevIdx = arr.findIndex((x) => x.examKey === examKey);
          if (prevIdx >= 0) arr[prevIdx] = entry;
          else arr.push(entry);
          return arr.slice(-50);
        }, []);

        const uniq = new Set(ws.map((w) => w.toLowerCase())).size;
        const minForExp = Math.round((curExam.minWords || 150) * 0.6);
        const qualityOk = wc >= minForExp && (uniq / wc) >= 0.4;
        const locked = Boolean(ctx.isRewardLocked?.());

        if (qualityOk && !locked) {
          let grant = false;
          const slotKey = `exam:${curExam.id}`;
          await updateMeta('writeCoachExamPaid', (m) => {
            const same = m.date === today;
            const paid = same ? (m.paid || 0) : 0;
            const doneIds = same && Array.isArray(m.doneIds) ? m.doneIds : [];
            m.date = today;
            if (!doneIds.includes(slotKey) && paid < EXAM_PAID_CAP) {
              m.paid = paid + 1;
              m.doneIds = [...doneIds, slotKey];
              grant = true;
            } else {
              m.paid = paid;
              m.doneIds = doneIds;
            }
          }, { date: today, paid: 0, doneIds: [] });

          if (grant) {
            await ctx.bump?.('words', wc);
            const exp = Math.min(45, Math.round(wc / 4));
            await ctx.award?.('wri', exp, `Phòng thi ${curExam.task} (${wc} từ)`);
            toast(`✅ Đã lưu bài phòng thi (${wc} từ) · +${exp} EXP Viết!`);
          } else {
            toast(`✅ Đã cập nhật bài phòng thi (${wc} từ) & Sổ lỗi!`);
          }
        } else if (locked) {
          toast(`✅ Đã lưu bài (${wc} từ) · Hoàn thành bài kiểm tra trí nhớ để mở thưởng EXP.`);
        } else {
          toast(`✅ Đã lưu bài & soi lỗi (${wc} từ · viết ≥${minForExp} từ đa dạng để nhận thưởng EXP phòng thi).`, 3600);
        }
        ui.examDone = true;
      } finally {
        ui.examBusy = false;
      }
      draw();
    });
    el.querySelector('#wcExamGemini')?.addEventListener('click', () => {
      if (wordsOf(ui.examText).length < 20) return toast('Hãy viết ít nhất 20 từ trước khi gửi chấm Gemini.');
      openGeminiGrader({ task: curExam.task, type: curExam.type, level: 'Band 7.0+', prompt: curExam.prompt, text: ui.examText }, toast);
    });
  };

  draw();
}
