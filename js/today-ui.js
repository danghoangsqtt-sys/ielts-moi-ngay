// Giao diện trang Hôm nay (v1.61.0):
// 1. Tổng quan Từ vựng & Bài học của người dùng (đặt trên cùng)
// 2. Biểu đồ Cường độ học kiểu GitHub (Contribution Heatmap 5 cấp xanh lá)
// 3. Bảng Nhiệm vụ Game RPG (Ngày · Tuần · Tháng + Thanh mốc 5 Rương báu vật)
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
  { id: 'm_lr', em: '🎧', t: 'Nghe hoặc đọc 12 bài trong tháng', need: 12, v: (log) => monthSum(log, (x) => (x.listening || 0) + (x.reading || 0)), r: { sk: { lis: 1, rea: 1 }, exp: 120, gold: 300, gems: 2 } },
  { id: 'm_wri', em: '✍️', t: 'Viết tổng 1.200 từ tiếng Anh', need: 1200, v: (log) => monthSum(log, (x) => x.words), r: { sk: 'wri', exp: 150, gold: 350, chest: 1 } },
];

// 1. Khối Tổng quan Từ vựng & Bài học trên cùng trang Hôm nay
export function vocabTopCardHTML({ totalWords, dueCount, freshCount, learned, inProgress, hard, lessonCount, activeLesson, sprintDone }) {
  const toStudy = dueCount + freshCount;
  const pct = totalWords ? Math.round((learned / totalWords) * 100) : 0;
  return `
  <section class="td-vocab-top">
    <div class="row" style="align-items:flex-start;gap:10px">
      <div class="td-v-ic">📚</div>
      <div class="grow" style="min-width:0">
        <div class="row" style="gap:6px">
          <b style="font-size:1.02rem">Bài học & Từ vựng của bạn</b>
          <span class="tag blue">${lessonCount} bài · ${totalWords} thẻ</span>
        </div>
        <div class="muted small" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
          ${activeLesson ? `Đang học: <b>${esc(activeLesson)}</b>` : 'Sẵn sàng mở phiên ôn tập hôm nay'}
        </div>
      </div>
      <button class="btn primary" id="tdStudyNow" style="flex:none;min-height:36px;padding:6px 14px;font-size:.86rem">
        ${toStudy ? `Ôn ngay (${toStudy}) →` : 'Ôn thêm →'}
      </button>
    </div>
    <div class="td-v-grid">
      <div class="td-v-stat" data-go="review" style="cursor:pointer">
        <b style="color:var(--blue)">${toStudy}</b>
        <span>Cần ôn hôm nay</span>
        <small>${dueCount} đến hạn · ${freshCount} mới</small>
      </div>
      <div class="td-v-stat">
        <b style="color:var(--green)">${learned}</b>
        <span>Đã nhớ chắc</span>
        <small>${pct}% tổng kho</small>
      </div>
      <div class="td-v-stat">
        <b>${inProgress}</b>
        <span>Đang làm quen</span>
        <small>Ôn lặp SRS</small>
      </div>
      <div class="td-v-stat" data-hard style="cursor:pointer">
        <b style="color:var(--yellow-tx)">${hard}</b>
        <span>⭐ Từ khó</span>
        <small>Chạm để xem</small>
      </div>
    </div>
    <div class="row small muted" style="margin-top:8px;gap:8px">
      <span style="white-space:nowrap">Tiến độ nhớ chắc: <b>${pct}%</b></span>
      <div class="td-v-bar grow"><i style="width:${pct}%"></i></div>
      <button class="btn" id="openSprintToday" style="min-height:30px;padding:2px 10px;font-size:.78rem;border-color:color-mix(in srgb,var(--blue) 40%,transparent);color:var(--blue-tx);background:var(--blue-bg)">
        ⚡ Ôn Cấp Tốc U1–4 (${sprintDone}/20)
      </button>
    </div>
  </section>`;
}

// 2. Biểu đồ Cường độ Học tập kiểu GitHub (20 tuần gần nhất · 5 cấp xanh lá)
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

export function githubHeatmapHTML(log, streakN) {
  const WEEKS = 20;
  const todayMid = sod() + 12 * 3600e3;
  const todayObj = new Date(todayMid);
  // Thứ 2 = 0 .. CN = 6
  const todayDow = (todayObj.getDay() + 6) % 7;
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

  // Tổng số ngày đã học toàn thời gian
  const allActiveDays = Object.values(log || {}).filter(studiedDay).length;

  return `
  <section class="card gh-card">
    <div class="row" style="margin-bottom:8px;gap:8px">
      <div class="grow">
        <b style="font-size:.96rem">🟩 Nhật ký cường độ học tập</b>
        <span class="muted small" style="margin-left:6px">${allActiveDays} ngày đã học · ${activeDays} ngày / 20 tuần qua</span>
      </div>
      <span class="tag green">🔥 ${streakN} ngày liên tiếp</span>
    </div>
    <div class="gh-scroll">
      <div class="gh-inner">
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
    <div class="row small muted" style="margin-top:8px;gap:8px">
      <span id="ghDetail" class="grow" style="font-size:.78rem">Chạm vào từng ô xanh để xem chi tiết cường độ học ngày đó (${totalScore} điểm hoạt động).</span>
      <div class="gh-legend">
        <span>Ít</span>
        <i class="gh-cell lv0"></i><i class="gh-cell lv1"></i><i class="gh-cell lv2"></i><i class="gh-cell lv3"></i><i class="gh-cell lv4"></i>
        <span>Nhiều</span>
      </div>
    </div>
  </section>`;
}

// 3. Bảng Nhiệm vụ Game RPG (Ngày · Tuần · Tháng + Thanh mốc 5 Rương báu vật)
function gameQuestCardHTML(item) {
  const { q, val, done, rw, key, pts } = item;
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
      <div class="gq-title">${esc(q.t)}${rw.focus ? ' <span class="tag purple" style="font-size:.68rem">🎯 x1.5</span>' : ''}</div>
      <div class="gq-pbar"><i style="width:${pct}%"></i><span>${v}/${q.need}</span></div>
      ${rewards ? `<div class="gq-rw">${rewards}</div>` : ''}
    </div>
    ${done
      ? '<span class="gq-done-pill">✓ Xong</span>'
      : key
        ? '<button type="button" class="gq-go-btn">Đi làm →</button>'
        : '<span class="tag" style="flex:none">Tự tính</span>'}
  </div>`;
}

export function gameQuestBoardHTML({ tab = 'day', dailyItems, weeklyItems, monthlyItems, chalItems }) {
  const map = { day: dailyItems, week: weeklyItems, month: monthlyItems };
  const list = map[tab] || dailyItems;
  const doneN = list.filter((x) => x.done).length;
  const totalN = Math.max(1, list.length);
  const ptsPerQuest = Math.round(100 / totalN);
  const scorePts = doneN === list.length ? 100 : Math.min(99, doneN * ptsPerQuest);

  const countBadge = (arr) => `${arr.filter((x) => x.done).length}/${arr.length}`;
  const milestones = [20, 40, 60, 80, 100];

  const subtitleMap = {
    day: 'Hoàn thành nhiệm vụ ngày để nạp đầy thanh rương · Xong hết nhận thêm 🎁 + 100 🪙',
    week: 'Tiến độ tự cộng dồn trong tuần (Thứ 2 → Chủ nhật) · Phần thưởng lớn mỗi mốc',
    month: `Mục tiêu bền bỉ cả tháng ${monthKey().slice(5)}/${monthKey().slice(0, 4)} · Tự động tính khi bạn học`,
  };

  return `
  <section class="gq-board">
    <div class="gq-head">
      <div>
        <div class="gq-h-title">⚔️ Bảng Nhiệm Vụ</div>
        <div class="muted" style="font-size:.76rem">${subtitleMap[tab]}</div>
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
      ${list.map((it) => gameQuestCardHTML({ ...it, pts: ptsPerQuest })).join('')}
    </div>

    ${tab === 'day' && chalItems?.length ? `
    <div class="gq-subhead">🔥 Thử thách thưởng thêm hôm nay (${countBadge(chalItems)})</div>
    <div class="gq-list">
      ${chalItems.map((it) => gameQuestCardHTML({ ...it, pts: 15 })).join('')}
    </div>` : ''}

    <div class="row" style="margin-top:10px;justify-content:space-between">
      <span class="muted" style="font-size:.74rem">Ô chỉ tự đánh dấu khi bạn làm xong thật sự.</span>
      <button type="button" class="btn" data-sub="quests" style="min-height:30px;padding:2px 10px;font-size:.78rem">🏅 Xem thành tích ›</button>
    </div>
  </section>`;
}
