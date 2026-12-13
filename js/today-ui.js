// Giao diện trang Hôm nay (v1.63.0 · Bento Dashboard 3 thiết bị: Mobile · Tablet · Desktop):
// 1. Khối Từ vựng & Hành động chính siêu gọn (4 ô KPI 1 hàng + 2 nút CTA song song)
// 2. Biểu đồ Cường độ học kiểu GitHub khít chuẩn (14 tuần không cuộn ngang trên Mobile · 20 tuần trên Tablet/Desktop)
// 3. Bảng Nhiệm vụ Game RPG (Ngày · Tuần · Tháng + 5 mốc Rương + thu gọn thông minh / lưới 2 cột Desktop)
import { esc, DAY, dstr, sod } from './utils.js';

export function monthKey(t = Date.now()) {
  return dstr(t).slice(0, 7); // YYYY-MM
}

export function monthSum(log, fn, mk = monthKey()) {
  let s = 0;
  for (const [k, v] of Object.entries(log || {})) {
    if (k.startsWith(mk + '-') && v) s += fn(v) || 0;
  }
  return s;
}

const studiedDay = (x) => Object.entries(x || {}).some(([k, v]) => k !== 'frozen' && v > 0);

export const MONTHLY_QUESTS = [
  { id: 'm_days', em: '🗓️', t: 'Học đều 15 ngày trong tháng', need: 15, v: (log) => monthSum(log, (x) => (studiedDay(x) ? 1 : 0)), r: { sk: 'all', exp: 150, gold: 350, chest: 1 } },
  { id: 'm_rev', em: '🗂️', t: 'Ôn 400 lượt thẻ từ vựng', need: 400, v: (log) => monthSum(log, (x) => x.reviews), r: { sk: 'voc', exp: 120, gold: 300, gems: 2 } },
  { id: 'm_games', em: '🎲', t: 'Hoàn thành 25 lượt game / chiến dịch', need: 25, v: (log) => monthSum(log, (x) => (x.games || 0) + (x.linked || 0)), r: { sk: 'voc', exp: 100, gold: 250, gems: 2 } },
  { id: 'm_lr', em: '🎧', t: 'Nghe hoặc đọc 12 bài trong tháng', need: 12, v: (log) => monthSum(log, (x) => (x.listening || 0) + (x.reading || 0)), r: { sk: 'all', exp: 120, gold: 300, gems: 2 } },
  { id: 'm_wri', em: '✍️', t: 'Viết tổng 1.200 từ tiếng Anh', need: 1200, v: (log) => monthSum(log, (x) => x.words), r: { sk: 'wri', exp: 150, gold: 350, chest: 1 } },
];

// 1. Khối Tổng quan Từ vựng & Hành động chính (gọn 1 hàng 4 ô KPI + 2 nút CTA)
export function vocabTopCardHTML({ totalWords, dueCount, freshCount, learned, inProgress, hard, lessonCount, activeLesson }) {
  const toStudy = dueCount + freshCount;
  const pct = totalWords ? Math.round((learned / totalWords) * 100) : 0;
  return `
  <section class="td-vocab-top">
    <div class="td-v-head">
      <div class="td-v-ic">📚</div>
      <div class="grow" style="min-width:0">
        <div class="td-v-trow">
          <b class="td-v-title">Từ vựng & Bài học</b>
          <span class="tag blue">${lessonCount} bài · ${totalWords} thẻ</span>
        </div>
        <div class="muted small td-v-sub">
          ${activeLesson ? `Đang học: <b>${esc(activeLesson)}</b>` : 'Sẵn sàng mở phiên ôn tập hôm nay'}
        </div>
      </div>
    </div>

    <div class="td-v-grid">
      <div class="td-v-stat is-due" data-go="review" title="${dueCount} đến hạn · ${freshCount} thẻ mới">
        <b style="color:var(--blue)">${toStudy}</b>
        <span>Cần ôn</span>
        <small>${dueCount} hạn · ${freshCount} mới</small>
      </div>
      <div class="td-v-stat">
        <b style="color:var(--green)">${learned}</b>
        <span>Nhớ chắc</span>
        <small>${pct}% kho</small>
      </div>
      <div class="td-v-stat">
        <b>${inProgress}</b>
        <span>Đang học</span>
        <small>Lặp SRS</small>
      </div>
      <div class="td-v-stat" data-hard title="Xem danh sách từ đánh dấu khó">
        <b style="color:var(--yellow-tx)">${hard}</b>
        <span>⭐ Từ khó</span>
        <small>Chạm xem</small>
      </div>
    </div>

    <div class="td-v-prog">
      <span class="muted">Tiến độ nhớ chắc <b>${pct}%</b></span>
      <div class="td-v-bar grow"><i style="width:${pct}%"></i></div>
    </div>

    <div class="td-v-actions">
      <button class="btn primary td-v-cta" id="tdStudyNow">
        🚀 Khởi động học từ vựng ngay!
      </button>
    </div>
  </section>`;
}

// 2. Biểu đồ Cường độ Học tập kiểu GitHub (tự khít 14 tuần trên Mobile · 20 tuần trên Tablet/Desktop)
function dayScore(entry) {
  if (!entry) return 0;
  return (entry.reviews || 0)
    + (entry.games || 0) * 6
    + (entry.linked || 0) * 6
    + (entry.grammar || 0) * 3
    + (entry.reading || 0) * 10
    + (entry.listening || 0) * 10
    + (entry.speak || 0) * 8
    + Math.round((entry.words || 0) / 20)
    + (entry.pron || 0) * 3
    + (entry.ipa || 0) * 2;
}

function heatLevel(score) {
  if (score <= 0) return 0;
  if (score < 15) return 1;
  if (score < 35) return 2;
  if (score < 65) return 3;
  return 4;
}

function dayDetailText(dateStr, entry, score) {
  const [y, m, d] = dateStr.split('-');
  if (!score) return `📅 ${d}/${m}/${y}: Chưa có hoạt động học.`;
  const parts = [];
  if (entry.reviews) parts.push(`${entry.reviews} lượt thẻ`);
  if ((entry.games || 0) + (entry.linked || 0)) parts.push(`${(entry.games || 0) + (entry.linked || 0)} game`);
  if (entry.grammar) parts.push(`${entry.grammar} câu ngữ pháp`);
  if (entry.reading) parts.push(`${entry.reading} bài đọc`);
  if (entry.listening) parts.push(`${entry.listening} bài nghe`);
  if (entry.speak) parts.push(`${entry.speak} lượt nói`);
  if (entry.words) parts.push(`${entry.words} từ viết`);
  return `📅 ${d}/${m}/${y}: cường độ ${score} · ${parts.join(', ') || 'Đã học'}`;
}

export function githubHeatmapHTML(log, streakN, { weeks = null } = {}) {
  const isNarrow = typeof window !== 'undefined' && window.innerWidth < 560;
  const WEEKS = weeks || (isNarrow ? 14 : 20);
  const todayMid = sod() + 12 * 3600e3;
  const todayObj = new Date(todayMid);
  const todayDow = (todayObj.getDay() + 6) % 7; // Thứ 2 = 0 .. CN = 6
  const startMonday = todayMid - ((WEEKS - 1) * 7 + todayDow) * DAY;

  let activeDays = 0;
  let totalScore = 0;
  const cols = [];
  const monthLabels = [];
  let prevMonth = -1;

  for (let w = 0; w < WEEKS; w++) {
    const cells = [];
    const firstDayOfCol = new Date(startMonday + w * 7 * DAY);
    const m = firstDayOfCol.getMonth();
    if (m !== prevMonth) {
      monthLabels.push({ w, label: `Th${m + 1}` });
      prevMonth = m;
    }
    for (let r = 0; r < 7; r++) {
      const t = startMonday + (w * 7 + r) * DAY;
      if (t > todayMid + 1000) {
        cells.push('<i class="gh-cell empty"></i>');
        continue;
      }
      const key = dstr(t);
      const entry = log[key] || null;
      const sc = dayScore(entry);
      const lv = heatLevel(sc);
      if (sc > 0) { activeDays++; totalScore += sc; }
      const tip = dayDetailText(key, entry, sc);
      const isToday = key === dstr();
      cells.push(`<button type="button" class="gh-cell lv${lv}${isToday ? ' today' : ''}" data-ghtip="${esc(tip)}" title="${esc(tip)}" aria-label="${esc(tip)}"></button>`);
    }
    cols.push(`<div class="gh-col">${cells.join('')}</div>`);
  }

  const allActiveDays = Object.values(log || {}).filter(studiedDay).length;

  return `
  <section class="card gh-card">
    <div class="gh-head">
      <div class="grow" style="min-width:0">
        <b class="gh-title">🟩 Nhật ký cường độ học</b>
        <div class="muted gh-meta">${allActiveDays} ngày đã học · ${activeDays} ngày / ${WEEKS} tuần qua</div>
      </div>
      <div class="gh-head-right">
        <button type="button" class="gh-range-btn" id="ghToggleWeeks" title="Đổi phạm vi hiển thị">${WEEKS}T ⇄</button>
        <span class="tag green">🔥 ${streakN} ngày</span>
      </div>
    </div>
    <div class="gh-scroll">
      <div class="gh-inner" style="--gh-weeks:${WEEKS}">
        <div class="gh-months">
          ${Array.from({ length: WEEKS }, (_, w) => {
            const hit = monthLabels.find((x) => x.w === w);
            return `<span>${hit ? hit.label : ''}</span>`;
          }).join('')}
        </div>
        <div class="gh-body">
          <div class="gh-days"><span>T2</span><span></span><span>T4</span><span></span><span>T6</span><span></span><span>CN</span></div>
          <div class="gh-grid">${cols.join('')}</div>
        </div>
      </div>
    </div>
    <div class="gh-foot">
      <span id="ghDetail" class="grow muted">Chạm ô xanh xem chi tiết (${totalScore} điểm).</span>
      <div class="gh-legend muted">
        <span>Ít</span>
        <i class="gh-cell lv0"></i><i class="gh-cell lv1"></i><i class="gh-cell lv2"></i><i class="gh-cell lv3"></i><i class="gh-cell lv4"></i>
        <span>Nhiều</span>
      </div>
    </div>
  </section>`;
}

// 3. Bảng Nhiệm vụ Game RPG (Ngày · Tuần · Tháng + Thanh mốc 5 Rương báu vật)
function gameQuestCardHTML(item) {
  const { q, val, done, rw, key, pts, src } = item;
  const v = Math.min(q.need, val || 0);
  const pct = Math.min(100, Math.round((v / Math.max(1, q.need)) * 100));
  const rewards = [
    rw.exp ? `+${rw.exp} EXP` : '',
    rw.gold ? `+${rw.gold} 🪙` : '',
    rw.gems ? `+${rw.gems} 💎` : '',
    rw.chest ? `+${rw.chest} 🎁` : '',
  ].filter(Boolean).join(' · ');

  return `
  <div class="gq-item ${done ? 'done' : ''}" ${key ? `data-qk="${key}"` : ''}>
    <div class="gq-shield ${done ? 'done' : ''}">
      <span class="gq-em">${q.em}</span>
      <small>${done ? '✓' : `+${pts}`}</small>
    </div>
    <div class="grow" style="min-width:0">
      <div class="gq-title">${esc(q.t)}${rw.focus ? ' <span class="tag purple" style="font-size:.66rem">🎯 x1.5</span>' : ''}</div>
      <div class="gq-pbar"><i style="width:${pct}%"></i><span>${v}/${q.need}</span></div>
      ${src ? `<div class="gq-src" title="Nguồn đã tính hôm nay">📍 ${esc(src)}</div>` : (q.h && !done ? `<div class="gq-src is-hint">${esc(q.h)}</div>` : '')}
      ${rewards ? `<div class="gq-rw">${rewards}</div>` : ''}
    </div>
    ${done
      ? '<span class="gq-done-pill">✓ Xong</span>'
      : key
        ? '<button type="button" class="gq-go-btn">Làm →</button>'
        : '<span class="tag" style="flex:none">Tự tính</span>'}
  </div>`;
}

export function gameQuestBoardHTML({ tab = 'day', dailyItems, weeklyItems, monthlyItems, chalItems, showAll = false }) {
  const map = { day: dailyItems, week: weeklyItems, month: monthlyItems };
  const rawList = map[tab] || dailyItems;
  // Ưu tiên đưa nhiệm vụ chưa hoàn thành lên đầu để làm ngay
  const list = [...rawList].sort((a, b) => Number(a.done) - Number(b.done));
  const doneN = rawList.filter((x) => x.done).length;
  const totalN = Math.max(1, rawList.length);
  const ptsPerQuest = Math.round(100 / totalN);
  const scorePts = doneN === rawList.length ? 100 : Math.min(99, doneN * ptsPerQuest);

  const isWideDesktop = typeof window !== 'undefined' && window.innerWidth >= 1240;
  const limit = (showAll || isWideDesktop) ? list.length : 5;
  const visibleList = list.slice(0, limit);
  const hiddenCount = Math.max(0, list.length - visibleList.length);

  const countBadge = (arr) => `${arr.filter((x) => x.done).length}/${arr.length}`;
  const milestones = [20, 40, 60, 80, 100];

  const subtitleMap = {
    day: 'Làm xong nhận thêm 🎁 + 100 🪙 · Mở 5 mốc Rương tự động',
    week: 'Tự cộng dồn Thứ 2 → Chủ nhật · Phần thưởng lớn mỗi mốc',
    month: `Mục tiêu bền bỉ tháng ${monthKey().slice(5)}/${monthKey().slice(0, 4)} · Tự động tính khi học`,
  };

  return `
  <section class="gq-board">
    <div class="gq-head">
      <div class="gq-head-top">
        <div>
          <div class="gq-h-title">⚔️ Bảng Nhiệm Vụ</div>
          <div class="muted" style="font-size:.75rem">${subtitleMap[tab]}</div>
        </div>
        <button type="button" class="btn gq-ach-btn" data-sub="quests">🏅 Thành tích ›</button>
      </div>
      <div class="gq-tabs">
        <button type="button" class="${tab === 'day' ? 'on' : ''}" data-gqtab="day">☀️ Ngày <b>${countBadge(dailyItems)}</b></button>
        <button type="button" class="${tab === 'week' ? 'on' : ''}" data-gqtab="week">📅 Tuần <b>${countBadge(weeklyItems)}</b></button>
        <button type="button" class="${tab === 'month' ? 'on' : ''}" data-gqtab="month">🏆 Tháng <b>${countBadge(monthlyItems)}</b></button>
      </div>
    </div>

    <div class="gq-milestone">
      <div class="gq-m-badge"><span>🛡️</span><b>${scorePts}</b></div>
      <div class="gq-m-track">
        <div class="gq-m-fill"><i style="width:${scorePts}%"></i></div>
        <div class="gq-chests">
          ${milestones.map((m) => {
            const reached = scorePts >= m;
            return `<div class="gq-chest ${reached ? 'on' : ''}" title="Mốc ${m} điểm"><span>${reached ? '🎁' : '🧰'}</span><small>${m}</small></div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="gq-list">
      ${visibleList.map((it) => gameQuestCardHTML({ ...it, pts: ptsPerQuest })).join('')}
    </div>

    ${!isWideDesktop && rawList.length > 5 ? `
    <button type="button" class="gq-more-btn" id="gqToggleAll">
      ${hiddenCount > 0 ? `Xem thêm ${hiddenCount} nhiệm vụ còn lại ▾` : 'Thu gọn danh sách ▴'}
    </button>` : ''}

    ${tab === 'day' && chalItems?.length && (showAll || isWideDesktop) ? `
    <div class="gq-subhead">🔥 Thử thách thưởng thêm hôm nay (${countBadge(chalItems)})</div>
    <div class="gq-list">
      ${chalItems.map((it) => gameQuestCardHTML({ ...it, pts: 15 })).join('')}
    </div>` : ''}

    <div class="muted gq-note">Ô tự đánh dấu khi bạn làm xong thật sự — học ở Ôn tập, Band 4–5 hay Kho bài đều được tính.</div>
  </section>`;
}
