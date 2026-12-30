// IELTS Mỗi Ngày — PWA học IELTS, dữ liệu lưu trên máy (IndexedDB).
// Không có máy chủ, không tài khoản. Sao lưu bằng nút "Xuất dữ liệu".
import {
  APP_VERSION, DEFAULTS, TYPE_LABEL, TYPE_COLOR, GAME_FULL_PER_DAY, SPEAK_MIN_WORDS,
  ASSET_CACHE, MODULE_NAMES, SKILLS, STATS, TIERS, TOP, STAT_COST, PROMO, ESSAYS,
  DIFF, ITEMS, COSMETICS, DISCIPLINE, DISCIPLINE_MODES, discRule, GATES, SEC, SELF, PHASES,
  SEEN_CORRECT_DAYS, QTYPE_LABEL, WRITING_RUBRIC, rubricForTask,
  tierTitle, tierImg, HERO_NAMES, HERO_PROFILES, profileOf,
  NEURAL_VOICES, DEFAULT_VOICE_BY_ACCENT,
} from './js/balance.js';
import { $, esc, DAY, pad, dstr, sod, parseDay, shuffle, norm, fb, wordsOf, toast, download, pic, spk, setHapticEnabled, haptic } from './js/utils.js';
import { all, get, put, putMany, delMany, clearStore, getMeta, setMeta, updateMeta, settings, remindTimesOf, onMetaWrite } from './js/db.js';
import { migrate, bankKey } from './js/migrate.js';
import { initXmas, syncXmas, mountXmasBanner, mountXmasScene } from './js/xmas.js';
import { AUTHOR, aboutHtml, authorCardHtml, printBanner } from './js/about.js';
import { setSpeechSettings, speak, stopSpeech, prefetchSpeech, speakDialog, speechStatus, SR, recognize, recorder, dualCapture, beep, SR_NOTE } from './js/speech.js';
import { diagnosePronunciation, analyzeFreeSpeech } from './js/speak-diag.js';
import { chartSVG, bandChartSVG } from './js/chart.js';
import { isWeekPlanJson, validateWeekPlan, isPlanActive, buildPlanQuests, mondayOf, aiContractText, fixRequestText, extractJsonObject } from './js/weekplan.js';
import { seedRankFromPlacement, applyMockStats, tierForBand } from './js/rank-sync.js';
import { activeCompanion, getPetState, petDisplayInfo, switchPetSlot, petRewardText, trainingExp, awardActivePetExp, getCheckinState, addPetItem, rollRareEggDrop } from './js/pet-engine.js';
import { openCheckinModal, renderRpgBag, renderRpgShop } from './js/checkin-shop.js';
import { mountPetHabitatCard } from './js/pet-widget.js';
import { openPetPvpArena } from './js/pet-pvp-ui.js';
import { readJoinCodeFromHash } from './js/pet-pvp-net.js';
import { initFrontendGuard } from './js/guard-ui.js';
import { recordSeal, verifyAndHealProtectedData, checkClockIntegrity } from './js/anti-cheat.js';
import { openWordForm } from './js/word-form.js';
import { viewExpressions, exprFeed } from './js/expressions.js';
import { viewNotebook, pickFolder, setFolder, getFolders } from './js/notebook.js';
import { cardId, rungOf, schedule, ivLabel, strength, meter, markWeak, markRight, toggleHard, weightedPick, queueInfo, updateBadge, importLesson, parseQuick, exportBackup, restoreBackup, findTerm, buildExercise, exerciseHTML, SKIP_WORDS } from './js/srs.js';
import { icsFile, gcalLink, enableNotifications, testNotification, pinLockVocab, refreshSlotNotification, enableWebPush, disableWebPush, syncWebPushTimes, testWebPush, registerSWUpdate } from './js/reminders.js';
import { autoFeed as feedVocab, feedInfo as vocabFeedInfo } from './js/vocab-feed.js';
import { viewCourse as gcCourse, viewLesson as gcLesson, courseSummary as gcSummary } from './js/grammar.js';
import { claimQuest, nextRoster, rotate, speakingMinimum, pickLesson, lessonQuest } from './js/quest-plan.js';
import { createDailyGrammarGame, dailyThemeForDate } from './js/grammar-daily.js';
import { viewAffixLab } from './js/affix-lab.js';
import { viewPath, pathFeed, pathNext, pathSummary, curIndex, curTopic, addTopic } from './js/path.js';
import { textPack, packNext, withProgress, dialogLines, packTestBank, PACK_NAME, Q_TYPE } from './js/reading.js';
import { viewBuild, resetBuild } from './js/write-build.js';
import { viewLadder, resetLadder } from './js/write-ladder.js';
import { viewReadPath, resetReadPath } from './js/read-path.js';
import { viewBoostCam12, resetBoostCam12 } from './js/boost-cam12.js';
import { viewListenPath, resetListenPath } from './js/listen-path.js';
import { viewSpeakPath, resetSpeakPath, stopSpeakMic } from './js/speak-path.js';
import { viewT1Path, resetT1Path, viewT2Path, resetT2Path } from './js/write-t1path.js';
import { viewDaily, resetDaily } from './js/write-daily.js';
import { viewWriteCoach, resetWriteCoach, stopWriteCoachTimer } from './js/write-coach.js';
import { qualityReportHTML, openGeminiGrader, openGeminiSpeaking } from './js/write-check.js';
import { vocabTopCardHTML, githubHeatmapHTML, gameQuestBoardHTML, MONTHLY_QUESTS, monthKey } from './js/today-ui.js';
import { showSplashLoader, startTour } from './js/intro-tour.js';
import { startPulse, pulseBarHTML } from './js/pulse.js';
import { mergeSrc, srcBreakdown, sanitizeStudyEvent } from './js/study-src.js';
import { reportText as syncReportText } from './js/sync-guard.js';
import {
  cardMetaBadgesHTML, cardToolsHTML, deepCardSectionsHTML, hintTextOf,
  bindDeepCard, stopInlineMic,
} from './js/vocab-card.js';
import {
  masteryHubHTML, mountLessonMode, mountDeckBrowser,
  getLessonStars, allLessonStars, lessonStarTotal, normalizeLessonCards,
} from './js/lesson-loop.js';

let S = { ...DEFAULTS };
const curRule = () => discRule(S.disciplineMode);

/* ---------------- Nhật ký học & chuỗi ngày ---------------- */
async function bump(kind, n = 1, max = false) {
  await logAdd(kind, n, max);
  if (!max) await srcAdd(kind, n, 'core');
  await checkQuests();
}
// Phase 25A: bộ ghi học tập chung — học ở đâu trong app cũng tính vào nhiệm vụ, có ghi nguồn
async function srcAdd(kind, n, source) {
  if (!n || n <= 0) return;
  const today = dstr();
  const cur = await getMeta('studySrc', null);
  await setMeta('studySrc', mergeSrc(cur, kind, n, source, today));
}
async function recordStudy(kind, n = 1, source = 'core') {
  if (!n || n <= 0) return;
  await logAdd(kind, n);
  await srcAdd(kind, n, source);
  await checkQuests();
}
// Mô-đun độc lập (Kho bài, Từ điển, Pomodoro…) báo học tập qua sự kiện `ielts:study`
window.addEventListener('ielts:study', (e) => {
  const ev = sanitizeStudyEvent(e.detail);
  if (!ev) return;
  recordStudy(ev.kind, ev.n, ev.source)
    .then(() => { if (state.tab === 'today' && !state.sub && !document.querySelector('.pet-modal-backdrop')) render(); })
    .catch(() => {});
});
function streak(log) {
  const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  let t = Date.now(); if (!active(dstr(t))) t -= DAY;
  let n = 0; while (active(dstr(t))) { n++; t -= DAY; }
  return n;
}

/* ---------------- Điều hướng ---------------- */
const state = { tab: 'today', sub: null, subTitle: '' };
const TITLES = { today: 'Hôm nay', review: 'Ôn tập', games: 'Trò chơi', practice: 'Luyện tập', library: 'Kho bài', more: 'Thêm bài & Cài đặt' };
const PAGE_ICON = { today: '☀️', review: '🗂️', games: '🎲', practice: '🎧', library: '📚', more: '⚙️' };
const PAGE_SUB = { review: 'Ôn đúng lúc sắp quên, nhớ lâu hơn.', games: 'Học từ mà không thấy chán.', practice: 'Nghe, đọc, phát âm, IPA, nói và viết.', library: 'Toàn bộ từ vựng, collocation và ngữ pháp của bạn.', more: 'Nhập bài mới, nhắc học, sao lưu.' };
let W3D = null; // mô-đun Thế giới 3D, chỉ tải khi mở game
let PETW = null; // mô-đun Thảo Nguyên Linh Thú HD-2.5D màn hình dọc (Phase 27A · v1.78.0)
let TD3D = null; // mô-đun Thủ Thành 3D (Phase 8), chỉ tải khi mở game
let BAND45 = null; // mô-đun Khóa Ôn Tập Trung Band 4–5 (Complete IELTS 10 Units + Writing Ref · v1.66.0)
let WP = null; // mô-đun Studio Hình nền Từ vựng (Phase 18 · v1.64.0)
let POMO = null; // mô-đun Đồng hồ Pomodoro Lofi dọc (Phase 18 · v1.64.0)
let DICT = null; // mô-đun Từ điển & Tra cứu từ vựng (Phase 19 · v1.65.0)
async function openDictMod(initialQuery = '') {
  try {
    DICT ||= await import('./js/dict.js');
    await DICT.openDict({ initialQuery, onSaved: () => { if (state.tab === 'library') render(); } });
  } catch (e) { toast('Không mở được Từ điển: ' + (e?.message || e), 3500); }
}
// Lấy từ cần tra từ chữ được chia sẻ: bỏ đường link, dấu câu đầu/cuối, cắt tối đa 6 từ / 60 ký tự
function sharedDictQuery(qs) {
  const raw = qs.get('q') ?? qs.get('text');
  if (raw === null) return qs.has('title') || qs.has('url') ? '' : null; // chỉ chia sẻ link → mở Từ điển trống
  const t = String(raw).replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  return t.split(' ').slice(0, 6).join(' ').slice(0, 60);
}
async function openWallpaperMod(mode = 'wizard') {
  try {
    WP ||= await import('./js/wallpaper.js');
    const onDone = () => { if (state.tab === 'more') render(); };
    if (mode === 'quick') await WP.quickGenerateWallpaper({ onChange: onDone });
    else await WP.openWallpaperWizard({ onChange: onDone });
  } catch (e) { toast('Không mở được Studio Hình nền: ' + (e?.message || e), 3500); }
}
async function openPomodoroMod() {
  try {
    POMO ||= await import('./js/pomodoro.js');
    await POMO.openPomodoro({ onClose: () => { if (state.tab === 'more') render(); } });
  } catch (e) { toast('Không mở được Đồng hồ Pomodoro: ' + (e?.message || e), 3500); }
}
let SYNCUI = null; // mô-đun Chuyển dữ liệu giữa các máy (Phase 26A · v1.76.0)
async function openSyncMod(prefill = null, extra = {}) {
  try {
    SYNCUI ||= await import('./js/sync-ui.js');
    await SYNCUI.openSyncHub({ toast, prefill, ...extra });
  } catch (e) { toast('Không mở được Chuyển dữ liệu: ' + (e?.message || e), 3500); }
}
function cleanupViewTimers() {
  clearInterval(GAMES?.tfTimer);
  clearInterval(viewTest?.tick);
  stopWriteCoachTimer();
  if (spk2) {
    clearInterval(spk2.timer);
    clearInterval(spk2.prepTimer);
    spk2.prepping = false;
    if (spk2.busy && spk2.h) {
      try { spk2.h.stop?.(); } catch { /* noop */ }
      spk2.busy = false;
    }
  }
}
function go(tab, sub = null, subTitle = '') { cleanupViewTimers(); stopSpeech(); stopInlineMic(); stopSpeakMic(); W3D?.stopWorld3d(); PETW?.stopPetWorld?.(); TD3D?.stopTd3d(); IPA3D?.unmountIpa3d(); SPK3D?.unmountSpeakAvatar?.(); BAND45?.resetBand45?.(); WP?.closeWallpaper?.(); POMO?.closePomodoro?.(); DICT?.closeDict?.(); if (tab !== 'review') { session = null; document.body.classList.remove('zen'); } state.tab = tab; state.sub = sub; state.subTitle = subTitle; syncXmas({ tab, sub }); render(); window.scrollTo(0, 0); }
document.querySelectorAll('.tabs button[data-tab]').forEach((b) => b.onclick = () => go(b.dataset.tab));
$('#settingsBtn').onclick = () => go('more');
$('#sbPomo') && ($('#sbPomo').onclick = () => { haptic(8); openPomodoroMod(); });
$('#sbWall') && ($('#sbWall').onclick = () => { haptic(8); openWallpaperMod('wizard'); });
$('#sbSet') && ($('#sbSet').onclick = () => go('more'));
$('#dictBtn') && ($('#dictBtn').onclick = () => { haptic(8); openDictMod(); });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openDictMod(); }
});
$('#tourBtn') && ($('#tourBtn').onclick = () => launchGuidedTour(true));
$('#backBtn').onclick = () => { if (state.sub === 'test' && test && !test.done && !confirm('Thoát bài kiểm tra? Bài đang làm sẽ không được tính.')) return; if (state.sub === 'test') test = null; if (state.from === 'path' && /^(cur|gram):/.test(state.sub || '')) return go('library', 'path', 'Lộ trình học'); if (state.sub?.startsWith('cur:')) return go('library', 'cur', 'Lộ trình chủ đề'); if (state.sub?.startsWith('gram:')) return go('library', 'gram', 'Ngữ pháp nền tảng'); go(state.tab); };
document.addEventListener('click', (e) => { const s = e.target.closest('[data-say]'); if (s) { e.stopPropagation(); speak(s.dataset.say); } }, true);
addEventListener('scroll', () => $('.top').classList.toggle('scrolled', scrollY > 40), { passive: true });

async function render() {
  S = await settings();
  setSpeechSettings(S);
  setHapticEnabled(S.haptic !== false);
  document.querySelectorAll('.tabs button[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  $('#settingsBtn')?.classList.toggle('active', state.tab === 'more');
  const sub = !!state.sub;
  $('#title').textContent = sub ? (state.subTitle || TITLES[state.tab]) : TITLES[state.tab];
  $('#backBtn').hidden = !sub;
  $('.top').classList.toggle('sub', sub);
  $('#pagehead').innerHTML = (sub || state.tab === 'today') ? '' : `<div class="page-head"><div class="page-icon" aria-hidden="true">${PAGE_ICON[state.tab]}</div><div class="grow"><h1>${TITLES[state.tab]}</h1>${PAGE_SUB[state.tab] ? `<div class="sub">${PAGE_SUB[state.tab]}</div>` : ''}</div></div>`;
  const view = { today: viewToday, review: viewReview, games: viewGames, practice: viewPractice, library: viewLibrary, more: viewMore }[state.tab];
  // Mỗi lần vẽ dùng khung mới: lần vẽ cũ còn chạy dở (vd. Hôm nay đang tải) chỉ ghi vào khung đã bỏ, không đè trang mới.
  // Nội dung cũ giữ tạm cho đỡ nháy nhưng không bấm được (nút trong đó chưa gắn việc); trang mới ghi vào là bấm lại được.
  const old = $('#view'); const el = old.cloneNode(false); el.innerHTML = old.innerHTML; el.inert = true; old.replaceWith(el);
  const mo = new MutationObserver(() => { el.inert = false; mo.disconnect(); }); mo.observe(el, { childList: true });
  try {
    await view(el);
  } finally {
    el.inert = false;
    mo.disconnect();
  }
  syncXmas({ tab: state.tab, sub: state.sub, mode: S.xmas }); // v3.30.0: trang trí Noel, tự yên tĩnh khi làm bài
  if (state.tab === 'today' && !state.sub) { mountXmasScene(el); mountXmasBanner(el); }
  updateBadge();
}

/* ---------------- Dẫn dắt: bước tiếp theo ---------------- */
async function nextStep() {
  const disc = await disciplineState();
  if (disc.pendingTest?.active) return { em: '🚨', t: 'Bài kiểm tra trí nhớ bắt buộc', d: `Bạn đã bỏ học ${disc.pendingTest.missedDays || 1} ngày · cần đạt ≥ ${Math.round(DISCIPLINE.testPass * 100)}% để không bị phạt nặng`, act: () => startTest('retention') };
  const { due, fresh, cards } = await queueInfo();
  const L = (await getMeta('log', {}))[dstr()] || {}; const texts = await all('texts');
  const words = cards.filter((c) => c.type !== 'grammar');
  const n = due.length + fresh.length;
  if (n) return { em: '🗂️', t: `Ôn ${n} thẻ`, d: `${due.length} thẻ đến hạn · ${fresh.length} thẻ mới, mỗi thẻ mới kèm 1 bài tập`, act: () => go('review') };
  if (!(await getMeta('placement', null))) return { em: '🧭', t: 'Làm bài kiểm tra đầu vào', d: 'Khoảng 15–20 phút · đo trình độ, lập lộ trình · +150 🪙, 1 🎁', act: () => startTest('placement') };
  if (statFull() && !promoLocked() && RANK.tier < TOP) return { em: '⚔️', t: `Thử thách lên Bậc ${RANK.tier + 1}`, d: `Đủ 100 cả 7 chỉ số · ${promoSpec(RANK.tier + 1)}`, act: () => startTest('promo', RANK.tier + 1) };
  const pg = await pathNext(RANK.tier || 0).catch(() => null);
  if (pg) return { em: '📐', t: `Ngữ pháp: ${pg.title}`, d: `Lộ trình học · bước ${pg.n}/${pg.total} · khoảng 10 phút`, act: () => { state.from = 'path'; go('library', 'gram:' + pg.id, pg.title); } };
  const focus = await focusSkills(); const ctx = { texts, cards };
  const q = (await dailyQuests(ctx, focus)).filter((x) => x.id !== 'rev' && (x.v(L) || 0) < x.need).sort((a, b) => focus.includes(b.sk) - focus.includes(a.sk))[0];
  if (q) return { em: q.em, t: q.t, d: `Nhiệm vụ hằng ngày · ${rewardText(questReward(q, focus))}`, act: q.go };
  const weak = words.filter((c) => c.hard || (c.weak || 0) > 0 || (c.seen && rungOf(c) <= 1));
  if (!L.games && words.length >= 4) return { em: '✅', t: 'Trắc nghiệm nhanh 10 câu', d: weak.length >= 4 ? `Tập trung vào ${weak.length} từ khó và từ vừa học` : 'Ôn lại từ bằng trò chơi', act: () => startGame('quiz', weak.length >= 4 ? weak : words, 'Trắc nghiệm') };
  if (!L.linked && words.filter((c) => findTerm(c.example, c.front)).length >= 3) return { em: '📝', t: 'Điền từ vào đoạn', d: 'Bài tập liên kết: dùng từ của nhiều bài trong ngữ cảnh', act: () => startGame('cloze', words, 'Điền từ vào đoạn') };
  const pickText = (kind) => texts.filter((t) => t.kind === kind).sort((a, b) => (a.lastDone || 0) - (b.lastDone || 0))[0];
  const lt = (await packNext('listening', texts)) || pickText('listening'); if (!L.listening && lt) return { em: '🎧', t: `Nghe: ${lt.title}`, d: lt.pack ? `${lt.level} · ${lt.questions.length} câu · nghe trước, chưa xem lời` : 'Nghe trước, chưa xem lời bài', act: () => go('practice', lt.id, lt.title) };
  const rt = (await packNext('reading', texts)) || pickText('reading'); if (!L.reading && rt) return { em: '📖', t: `Đọc: ${rt.title}`, d: rt.pack ? `${rt.level} · ${rt.questions.length} câu · khoảng ${rt.min || 8} phút` : 'Từ đã học sẽ được tô sáng trong bài', act: () => go('practice', rt.id, rt.title) };
  if (words.length >= 3) return { em: '🌿', t: 'Xong việc hôm nay! Thêm 1 bài viết?', d: 'Viết câu dùng 3 từ từ các chủ đề khác nhau', act: () => startGame('write', words, 'Viết câu nối chủ đề') };
  const ps = await pathSummary(RANK.tier || 0);
  if (ps?.cur) return { em: '🧭', t: 'Xem lộ trình học', d: `Bước ${ps.curN}/${ps.total}: ${ps.cur.title} · chủ đề mới tự vào Ôn tập mỗi ngày`, act: () => go('library', 'path', 'Lộ trình học') };
  return { em: '📸', t: 'Thêm bài học mới', d: 'Gửi ảnh bài học cho Claude rồi dán vào app', act: () => go('more') };
}
const nextCard = (nx) => `<div class="hero next" data-next style="cursor:pointer"><div class="row" style="flex-wrap:nowrap"><span style="font-size:1.6rem">${nx.em}</span>
  <div class="grow"><div class="muted small">Bước tiếp theo</div><div style="font-weight:600">${esc(nx.t)}</div><div class="muted small">${esc(nx.d)}</div></div>
  <button class="btn primary" style="flex:none">Học tiếp →</button></div></div>`;
function bindNext(el, nx) { const b = el.querySelector('[data-next]'); if (b) b.onclick = () => nx.act(); }

/* ---------------- Khởi động nhanh 3 câu (gộp vào Điểm danh Streak · v1.74.7) ---------------- */
async function buildCheckinWarmup() {
  const vocab = (await all('cards')).filter((c) => c.type !== 'grammar' && c.front && c.back);
  const seen = vocab.filter((c) => c.seen);
  const pool = seen.length >= 4 ? seen : vocab;
  if (pool.length < 4) return [];
  return weightedPick(pool, 3).map((c) => ({
    c,
    opts: shuffle([c, ...shuffle(pool.filter((x) => x.id !== c.id)).slice(0, 3)]),
  }));
}

/* ---------------- Mốc thưởng ---------------- */
async function milestone(log, cards) {
  const got = await getMeta('ms', []); const s = streak(log); const learned = cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length;
  const cand = [...[3, 7, 14, 30, 60, 100, 200, 365].filter((x) => s >= x).map((x) => ['s' + x, `🔥 Chuỗi ${x} ngày liên tục! Giữ nhịp này nhé.`]),
  ...[10, 25, 50, 100, 200, 500, 1000].filter((x) => learned >= x).map((x) => ['w' + x, `🏅 ${x} thẻ đã nhớ chắc (giữ được ≥ 14 ngày).`])];
  const fresh = cand.filter(([k]) => !got.includes(k));
  if (fresh.length) { await setMeta('ms', [...got, ...fresh.map(([k]) => k)]); await setMeta('msToday', { date: dstr(), text: fresh[fresh.length - 1][1] }); }
  const t = await getMeta('msToday', null); return t && t.date === dstr() ? t.text : '';
}

/* ---------------- Hôm nay ---------------- */
async function viewToday(el) {
  const { cards, due, fresh } = await queueInfo();
  const log = await getMeta('log', {}); const L = log[dstr()] || {};
  const notify = await getMeta('notify', null);
  const texts = await all('texts');
  const learned = cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length;
  const hard = cards.filter((c) => c.hard).length;
  const count = (t) => cards.filter((c) => c.type === t).length;
  const n = due.length + fresh.length;
  const SUBV = { hero: viewHero, quests: viewQuests, bag: viewBag, shop: viewShop, road: viewRoad, test: viewTest };
  if (SUBV[state.sub]) return SUBV[state.sub](el);
  const focus = await focusSkills(); const qctx = { texts, cards }; const daily = await dailyQuests(qctx, focus); const chal = await todayChallenges(qctx);
  const qd = await getMeta('questsDone', { date: '', ids: [] }); const qids = qd.date === dstr() ? qd.ids : [];
  const isDone = (q) => qids.includes(q.id) || (q.v(L) || 0) >= q.need;
  const pl = await getMeta('placement', null);
  // 7 ngày gần nhất
  const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  const days = Array.from({ length: 7 }, (_, i) => { const t = Date.now() - (6 - i) * DAY; const d = new Date(t); return { on: active(dstr(t)), lab: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()], today: i === 6 }; });
  const last = Object.keys(log).filter(active).sort().pop();
  const gap = last ? Math.round((sod() - sod(new Date(last + 'T00:00').getTime())) / DAY) : 0;
  const ms = await milestone(log, cards);
  const R = curRule();
  const disc = await disciplineState();
  PENDING_TEST = !!disc.pendingTest?.active;
  const nx = await nextStep();
  const wordCards = cards.filter((c) => c.type !== 'grammar');
  const inProgress = wordCards.filter((c) => c.seen && (c.state === 'learning' || rungOf(c) < 3)).length;
  const lessonNames = [...new Set(wordCards.map((c) => c.lesson).filter(Boolean))];
  const activeLesson = due[0]?.lesson || fresh[0]?.lesson || lessonNames[lessonNames.length - 1] || '';

  // Dữ liệu Bảng Nhiệm vụ Game: Ngày / Tuần / Tháng
  const weeklyList = await activeWeekly();
  const wd = await getMeta('weeklyDone', { week: '', ids: [] });
  const wids = wd.week === dstr(weekStart()) ? wd.ids : [];
  const md = await getMeta('monthlyDone', { month: '', ids: [] });
  const mids = md.month === monthKey() ? md.ids : [];
  const gqTab = state.todayQTab || 'day';

  const studySrc = await getMeta('studySrc', null);
  const srcOf = (q) => (q.k ? srcBreakdown(studySrc, q.k, dstr()) : '');
  const dailyItems = daily.map((q) => ({ q, val: q.v(L) || 0, done: isDone(q), rw: questReward(q, focus), key: 'd:' + q.id, src: srcOf(q) }));
  const chalItems = chal.map((q) => ({ q, val: q.v(L) || 0, done: isDone(q), rw: questReward(q, focus), key: 'c:' + q.id, src: srcOf(q) }));
  const weeklyItems = weeklyList.map((q) => { const v = q.v(log) || 0; return { q, val: v, done: wids.includes(q.id) || v >= q.need, rw: q.r || {}, key: '' }; });
  const monthlyItems = MONTHLY_QUESTS.map((q) => { const v = q.v(log) || 0; return { q, val: v, done: mids.includes(q.id) || v >= q.need, rw: q.r || {}, key: '' }; });

  const todayLabel = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  const ckSt = await getCheckinState();
  const warmupDoneToday = (await getMeta('warmup', '')) === dstr();
  const ckTitle = ckSt.canClaim
    ? (ckSt.decayedBy > 0
      ? `Chuỗi đã giảm -${ckSt.decayedBy} do nghỉ ${ckSt.missedDays} ngày · Chạm để điểm danh Ngày ${ckSt.nextDay}`
      : `Điểm danh Ngày ${ckSt.nextDay} · Trả lời 3 câu nhận đồ ăn Linh Thú`)
    : `Chuỗi điểm danh: ${ckSt.streak} ngày · Chạm để xem lịch`;
  const checkinFlameHTML = `<button type="button" class="ck-flame-pill ${ckSt.isZero ? 'is-zero' : 'is-lit'} ${ckSt.canClaim ? 'is-hot' : ''}" id="dailyCheckinTop" title="${esc(ckTitle)}" aria-label="${esc(ckTitle)}">
    <span class="ck-f-ico" aria-hidden="true">🔥</span><b>${ckSt.streak || 0}</b>${ckSt.canClaim ? '<span class="ck-f-cta">Điểm danh</span><span class="ck-f-dot">!</span>' : ''}
  </button>`;
  const showNextBanner = nx && !(n > 0 && nx.t === `Ôn ${n} thẻ`);
  const quickRoad = pl
    ? `<button type="button" class="tq-btn" data-sub="road"><span>🧭</span><b>Band ${pl.overall} → ${S.target || 6.5}</b><small>${pl.focus.map((k) => SKILLS[k].name).slice(0, 2).join(', ')}</small></button>`
    : `<button type="button" class="tq-btn is-hi" data-sub="road"><span>🧭</span><b>Đầu vào</b><small>+150 EXP · 🎁</small></button>`;
  el.innerHTML = `
  <div class="today-head">
    <div class="today-title">
      <div class="page-icon" aria-hidden="true">☀️</div>
      <div>
        <h1>Hôm nay</h1>
        <div class="sub">${todayLabel}</div>
      </div>
    </div>
    ${checkinFlameHTML}
  </div>
  ${pulseBarHTML()}
  ${(learned + inProgress === 0 && !Object.keys(log).filter((k) => k !== dstr()).length && !(await getMeta('syncBannerOff', false))) ? `<div class="sync-banner" id="syncBanner">
    <div class="sync-banner-ic">📲</div>
    <div class="grow"><b>Bạn đã học trên điện thoại?</b><div class="small">Chuyển toàn bộ kết quả học sang máy này trong 30 giây — chỉ cần gõ 6 số.</div></div>
    <button type="button" class="btn primary small" id="syncBannerGo">Chuyển ngay</button>
    <button type="button" class="icon-btn" id="syncBannerX" aria-label="Ẩn gợi ý">✕</button>
  </div>` : ''}
  <div class="today-bento-top">
    ${vocabTopCardHTML({ totalWords: wordCards.length, dueCount: due.length, freshCount: fresh.length, learned, inProgress, hard, lessonCount: lessonNames.length, activeLesson })}
    ${githubHeatmapHTML(log, streak(log), { weeks: state.todayGhWeeks || null })}
  </div>
  ${disc.pendingTest?.active ? `<div class="callout red" id="retBanner" style="cursor:pointer;align-items:center"><div class="ci">🚨</div><div class="grow small"><b>Bắt buộc kiểm tra trí nhớ!</b> Bạn đã bỏ học ${disc.pendingTest.missedDays || 1} ngày. Làm ${R.testCount} câu (đạt ≥ ${Math.round(R.testPass * 100)}%); trượt bị phạt nặng -${Math.round(R.testFailStatPct * 100)}% chỉ số, -${R.testFailGold} 🪙, -${R.testFailExp} EXP. <i>Thưởng mới đang tạm khoá tới khi làm xong.</i></div><button class="btn danger" style="flex:none;align-self:center" id="goRet">Thi ngay</button></div>` : ''}
  ${ms ? `<div class="callout yellow"><div class="ci">🎉</div><div class="grow small">${esc(ms)}</div></div>` : ''}
  ${gap >= 2 ? `<div class="callout"><div class="ci">👋</div><div class="grow small">Bạn đã nghỉ ${gap} ngày. ${n ? `Có ${n} thẻ đang chờ — ôn 5 phút thôi là bắt kịp.` : 'Học một chút để giữ nhịp nhé.'}</div></div>` : ''}
  <div class="today-grid">
  <div class="today-main">
  <div class="hero-bundle">
    ${await heroCardHTML()}
    <div id="petHabitatMount"></div>
    ${await walletBar()}
  </div>
  ${slotsCardHTML(disc)}
  ${showNextBanner ? nextCard(nx) : ''}
  <div class="today-quick">
    ${quickRoad}
    ${notify?.on ? '' : '<button type="button" class="tq-btn is-warn" data-go="more"><span>⏰</span><b>Nhắc học</b><small>Chưa bật</small></button>'}
    <button type="button" class="tq-btn" data-go="more"><span>＋</span><b>Thêm bài</b><small>JSON / Gõ nhanh</small></button>
  </div>
  </div>
  <div class="today-side">
  ${gameQuestBoardHTML({ tab: gqTab, dailyItems, weeklyItems, monthlyItems, chalItems, showAll: !!state.todayQAll })}
  </div>
  </div>`;
  $('#tdStudyNow') && ($('#tdStudyNow').onclick = () => go('review'));
  $('#ghToggleWeeks') && ($('#ghToggleWeeks').onclick = () => {
    const cur = state.todayGhWeeks || (window.innerWidth < 560 ? 14 : 20);
    state.todayGhWeeks = cur === 14 ? 20 : 14;
    viewToday(el);
  });
  $('#gqToggleAll') && ($('#gqToggleAll').onclick = () => {
    state.todayQAll = !state.todayQAll;
    viewToday(el);
  });
  el.querySelectorAll('[data-ghtip]').forEach((c) => {
    c.onclick = () => { const d = $('#ghDetail'); if (d) d.textContent = c.dataset.ghtip; };
  });
  el.querySelectorAll('[data-gqtab]').forEach((b) => {
    b.onclick = () => { state.todayQTab = b.dataset.gqtab; viewToday(el); };
  });
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = (e) => { e.preventDefault(); go(b.dataset.go); });
  bindQuestCards(el, daily, chal);
  const SUBT = { quests: 'Nhiệm vụ', road: 'Lộ trình', bag: 'Túi đồ', shop: 'Cửa hàng' };
  el.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => go('today', b.dataset.sub, SUBT[b.dataset.sub]));
  el.querySelector('[data-hero]').onclick = () => go('today', 'hero', 'Nhân vật');
  el.querySelector('[data-hard]').onclick = () => { state.libFilter = 'hard'; go('library'); };
  $('#retBanner') && ($('#retBanner').onclick = () => startTest('retention'));
  $('#dailyCheckinTop') && ($('#dailyCheckinTop').onclick = () => openCheckinModal({
    grantGold: (g) => earn(g, 0),
    grantGems: (g) => earn(0, g),
    grantItem: (k, q) => addItem(k, q),
    toast,
    speak,
    warmupDoneToday,
    buildWarmupQuestions: buildCheckinWarmup,
    onWarmupAnswer: async (card, isRight) => {
      if (isRight) { if (card.seen) await markRight(card); }
      else await markWeak(card);
    },
    onWarmupComplete: async () => {
      await setMeta('warmup', dstr());
      await bump('warmup');
      await award('voc', 5);
    },
    onDone: () => viewToday(el),
  }));
  bindNext(el, nx);
  bindWallet(el);
  mountPetHabitatCard(el.querySelector('#petHabitatMount'), {
    toast, go,
    earnGold: async (g) => { await earn(g, 0); },
    onOpenPetWorld: () => go('games', 'petworld', 'Thảo Nguyên Linh Thú 3D'),
    onOpenPvp: async () => {
      const bank = await testBank().catch(() => null);
      openPetPvpArena({
        cards,
        testBank: bank,
        playerName: S.profileName || 'Bạn',
        speak,
        earnGold: async (g) => { await earn(g, 0); },
        toast,
        onExit: () => go('today'),
      });
    },
  });
  // Nhắc nhẹ điểm danh đầu ngày 1 lần/phiên nếu hôm nay chưa điểm danh
  if (ckSt.canClaim && !viewToday._ckNudged) {
    viewToday._ckNudged = true;
    const nudgeMsg = ckSt.decayedBy > 0
      ? `⚠️ Nghỉ ${ckSt.missedDays} ngày nên chuỗi giảm -${ckSt.decayedBy} còn ${ckSt.streak}. Chạm 🔥 Điểm danh ngay để giữ chuỗi & nhận đồ ăn Linh Thú!`
      : (ckSt.isZero
        ? '🩶 Ngọn lửa chuỗi đang tắt (0 ngày). Chạm 🔥 Điểm danh góc phải để trả lời 3 câu & nhận đồ ăn Linh Thú!'
        : `🔥 Đừng quên điểm danh đầu ngày (Chuỗi ${ckSt.streak} ngày)! Chạm 🔥 góc phải trả lời 3 câu nhận đồ ăn Linh Thú.`);
    setTimeout(() => { if (!document.querySelector('.onb-wrap') && !document.querySelector('.pet-modal-backdrop')) toast(nudgeMsg, 4600); }, 1100);
  }
  $('#syncBannerGo') && ($('#syncBannerGo').onclick = () => openSyncMod());
  $('#syncBannerX') && ($('#syncBannerX').onclick = async () => { await setMeta('syncBannerOff', true); $('#syncBanner')?.remove(); });
  // Nếu mở từ mã QR mời vào phòng PvP (#pvp=XXXX) -> tự mở thẳng Đấu trường!
  if (/#sync=/.test(location.hash) && !viewToday._syncAutoOpened) {
    viewToday._syncAutoOpened = true;
    SYNCUI ||= await import('./js/sync-ui.js');
    const pre = SYNCUI.readSyncFromHash();
    history.replaceState(null, '', location.pathname + location.search);
    if (pre) openSyncMod(pre);
  }
  if (readJoinCodeFromHash() && !viewToday._pvpAutoOpened) {
    viewToday._pvpAutoOpened = true;
    const bank = await testBank().catch(() => null);
    openPetPvpArena({
      cards, testBank: bank, playerName: S.profileName || 'Bạn', speak,
      earnGold: async (g) => { await earn(g, 0); }, toast,
      onExit: () => { history.replaceState(null, '', location.pathname); go('today'); },
    });
  }
}

/* ---------------- Ôn tập (Thẻ 4 tầng + Gõ che từ ••• + Phát âm tại chỗ + Zen · v1.46) ---------------- */
let session = null;
async function awardCardPron(card) {
  const today = dstr();
  const key = 'pronCard|' + card.id;
  const doneMap = await getMeta('pronCardDay', { date: '', ids: {} });
  const ids = doneMap.date === today ? { ...(doneMap.ids || {}) } : {};
  if (ids[key]) return false; // tối đa 1 lần thưởng EXP Phát âm / thẻ / ngày (chống farm)
  ids[key] = 1;
  await setMeta('pronCardDay', { date: today, ids });
  await bump('pron');
  await award('pro', 1);
  return true;
}
async function viewReview(el) {
  stopInlineMic();
  if (!session) {
    const { due, fresh } = await queueInfo();
    const learn = due.filter((c) => c.state === 'learning').sort((a, b) => a.due - b.due);
    const rv = due.filter((c) => c.state !== 'learning');
    const rev = [...shuffle(rv.filter((c) => c.focus)), ...shuffle(rv.filter((c) => !c.focus))]; // v3.21.0: từ Ưu tiên ôn (Sổ tay) ôn trước
    // xen thẻ mới giữa thẻ cũ: cứ 2 thẻ cũ lại 1 thẻ mới
    const mixed = []; const f = [...fresh];
    rev.forEach((c, i) => { mixed.push(c); if (i % 2 === 1 && f.length) mixed.push(f.shift()); });
    session = {
      queue: [...learn, ...mixed, ...f], done: 0, total: due.length + fresh.length,
      shown: false, wrong: 0, t0: Date.now(), pool: (await all('cards')).filter((c) => c.type !== 'grammar'),
      ex: null, dir: S.reviewDir || 'en', typeMode: !!S.reviewType, typed: '', typeState: '', hintLv: 0,
    };
  }
  if (session.ex) { // bài tập ngay sau khi học thẻ mới
    const ex = session.ex;
    el.innerHTML = exerciseHTML(ex, ex.picked);
    el.querySelectorAll('[data-x]').forEach((b) => b.onclick = async () => {
      ex.picked = +b.dataset.x; speak(ex.c.front);
      if (norm(ex.opts[ex.picked]) === norm(ex.ans)) await award('voc', 3);
      else { session.wrong++; await markWeak(ex.c); const fresh = await get('cards', ex.c.id); const i = session.queue.findIndex((x) => x.id === ex.c.id); if (i >= 0) session.queue.splice(i, 1); else session.done = Math.max(0, session.done - 1); session.queue.splice(Math.min(session.queue.length, 3), 0, fresh); }
      viewReview(el);
    });
    $('#xnext') && ($('#xnext').onclick = () => { session.ex = null; viewReview(el); });
    return;
  }
  const c = session.queue[0];
  if (!c) {
    document.body.classList.remove('zen');
    const finished = session.total > 0; const s = session; session = null; autoFeed();
    const nx = await nextStep();
    el.innerHTML = `<div class="hero center" style="padding:28px 16px"><div style="font-size:2.6rem">${finished ? '🎉' : '✅'}</div>
      <div class="h2" style="font-size:1.2rem;font-weight:600;margin-top:6px">${finished ? 'Xong phần ôn hôm nay!' : 'Không có thẻ nào cần ôn lúc này.'}</div>
      ${finished ? `<p class="muted small">${s.total} thẻ · ${Math.max(1, Math.round((Date.now() - s.t0) / 60000))} phút${s.wrong ? ` · ${s.wrong} lần quên đã được ôn lại ngay` : ''}</p>` : ''}</div>
      ${nextCard(nx)}
      <p class="muted small">Mỗi từ được nhắc lại sau 1, 3, 7, 14, 30 ngày… Từ bạn quên sẽ quay lại sớm hơn cho tới khi nhớ chắc.</p>`;
    bindNext(el, nx); return;
  }
  const isGram = c.type === 'grammar';
  if (!isGram) prefetchSpeech([c.front, session.queue[1]?.front].filter(Boolean));
  const autoRev = !isGram && c.seen && c.state === 'review' && rungOf(c) % 2 === 1;
  const reverse = !isGram && (session.dir === 'vi' ? true : session.dir === 'auto' ? autoRev : false);
  const useTyping = !isGram && (session.typeMode || reverse);
  const askEn = useTyping; // khi gõ từ hoặc chiều Việt → Anh: hiện nghĩa Việt, ẩn & che ••• từ tiếng Anh
  const masked = !session.shown && useTyping;
  const q = askEn ? c.back : c.front;
  const a = askEn ? c.front : c.back;
  const pct = Math.round((session.done / Math.max(1, session.total)) * 100);
  const zenOn = document.body.classList.contains('zen');
  const dirLabel = session.dir === 'vi' ? 'Việt → Anh' : session.dir === 'auto' ? 'Tự động' : 'Anh → Việt';

  const typingBox = (!session.shown && useTyping)
    ? `<div class="vc-typebox" id="vcTypeWrap">
        <div class="row" style="gap:6px">
          <input type="text" id="vcType" class="grow" value="${esc(session.typed || '')}" placeholder="Gõ từ tiếng Anh…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
          <button type="button" class="btn primary" id="vcCheck" style="flex:none">Kiểm tra</button>
        </div>
        <div class="row small" style="margin-top:6px;justify-content:space-between">
          <span class="${session.typeState === 'wrong' ? 'vc-err' : 'muted'}">${session.typeState === 'wrong' ? 'Chưa khớp — thử lại, bấm Gợi ý hoặc Xem đáp án' : session.hintLv ? `💡 Gợi ý: <b>${esc(hintTextOf(c.front, session.hintLv))}</b>` : 'Từ khóa bên dưới đang được che •••'}</span>
          <button type="button" class="vc-link" id="vcHint">💡 Gợi ý</button>
        </div>
      </div>`
    : '';

  const deepSections = isGram
    ? (session.shown ? `${c.explain ? `<div class="explain">${esc(c.explain)}</div>` : ''}${c.note ? `<div class="muted small" style="margin-top:6px">Chủ điểm: ${esc(c.note)}</div>` : ''}` : '')
    : (session.shown || masked
      ? deepCardSectionsHTML(c, { pool: session.pool, masked })
      : '');

  const answerHeader = session.shown
    ? `<div class="vc-ans">
        ${pic(c.img, 'pic big')}
        <div class="back" style="${askEn ? 'font-size:1.5rem;font-weight:700' : ''}">${esc(a)}</div>
        ${!isGram && askEn && c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
        ${session.typeState === 'ok' ? '<div class="tag green" style="margin-top:6px">✓ Gõ chính xác!</div>' : ''}
      </div>`
    : '';

  const badge = !c.seen ? '<span class="tag green">Mới</span>' : c.state === 'learning' ? '<span class="tag yellow">Đang học lại</span>' : '';
  const curNum = Math.min(session.total, session.done + 1);
  const hasCustomOpts = session.dir !== 'en' || session.typeMode || zenOn;
  const gradeMeta = [
    { label: 'Quên', hint: 'Hỏi lại sau' },
    { label: 'Khó', hint: 'Ôn lại sau' },
    { label: 'Được', hint: 'Nhắc sau' },
    { label: 'Dễ', hint: 'Hẹn sau' },
  ];
  el.innerHTML = `<div class="rev-stage">
  <div class="progress rev-prog"><i style="width:${pct}%"></i></div>
  <div class="vc-bar">
    <div class="vc-bar-l">
      <span class="tag ${TYPE_COLOR[c.type]}">${TYPE_LABEL[c.type]}</span>${badge}
      <span class="rev-left small muted">Thẻ <b>${curNum}/${session.total}</b></span>
    </div>
    <div class="vc-bar-r">
      <button type="button" class="vc-pill ${c.hard ? 'is-star' : ''}" id="star" aria-label="Lưu vào mục Từ khó" title="Đánh dấu để ôn riêng ở mục Từ khó">${c.hard ? '★ Từ khó' : '☆ Từ khó'}</button>
      <button type="button" class="vc-pill ${session.optsOpen || hasCustomOpts ? 'on' : ''}" id="revOptsBtn" aria-expanded="${session.optsOpen ? 'true' : 'false'}">⚙️ Tùy chọn${hasCustomOpts ? ' •' : ''}</button>
    </div>
  </div>
  ${session.optsOpen ? `
  <div class="rev-opts">
    ${!isGram ? `<button type="button" class="rev-opt" id="revDir"><span>⇄ Chiều học</span><b>${dirLabel}</b></button>
    <button type="button" class="rev-opt ${session.typeMode ? 'on' : ''}" id="revType"><span>⌨️ Tập gõ từ</span><b>${session.typeMode ? 'Đang bật' : 'Đang tắt'}</b></button>` : ''}
    <button type="button" class="rev-opt ${zenOn ? 'on' : ''}" id="revZen"><span>🖥️ Ẩn thanh menu</span><b>${zenOn ? 'Đang bật' : 'Đang tắt'}</b></button>
  </div>` : ''}
  <div class="card flash vc-card" id="flash">
    <div class="vc-head">
      <span class="muted small">${isGram ? 'Điền dạng đúng' : askEn ? 'Từ tiếng Anh nào nghĩa là' : 'Nghĩa là gì?'}</span>
      <div class="vc-badges">${cardMetaBadgesHTML(c)}</div>
    </div>
    <div class="front">${esc(q)}</div>
    ${!isGram && !askEn && c.ipa ? `<div class="vc-ipa">${esc(c.ipa)}</div>` : ''}
    ${cardToolsHTML(c, { accent: S.accent, masked, showMic: session.shown || !askEn })}
    ${typingBox}
    ${answerHeader}
    ${deepSections}
    ${!session.shown && !useTyping ? '<div class="muted small center" style="margin-top:16px">Nghĩ ra nghĩa của từ trước, rồi chạm vào thẻ để xem đáp án</div>' : ''}
  </div>
  ${session.shown
    ? `<div class="rev-grade-wrap">
         <div class="rev-grade-head">
           <span class="small" style="font-weight:700">Bạn nhớ từ này ở mức nào?</span>
           <button type="button" class="vc-link" id="revHelpBtn">${session.helpOpen ? 'Ẩn giải thích' : '❓ Quy luật 4 nút'}</button>
         </div>
         ${session.helpOpen ? `
         <div class="rev-help">
           <div class="small" style="margin-bottom:6px">Mức bạn chọn quyết định <b>bao lâu sau app sẽ nhắc lại từ này</b> (phương pháp lặp ngắt quãng SRS):</div>
           <div><b style="color:var(--red)">• Quên:</b> Chưa nhớ → hỏi lại gần như ngay lập tức (1 phút) trong chính phiên này.</div>
           <div><b style="color:var(--yellow-tx)">• Khó:</b> Nhớ lờ mờ hoặc nghĩ lâu → hỏi lại sớm (5 phút) để củng cố.</div>
           <div><b style="color:var(--blue-tx)">• Được:</b> Nhớ đúng → giãn dần lịch ôn (10 phút → 1 → 3 → 7 → 14 → 30 ngày).</div>
           <div><b style="color:var(--green)">• Dễ:</b> Quá quen thuộc → nhảy cóc sang ngày xa hơn (3 ngày+) để tiết kiệm thời gian.</div>
         </div>` : ''}
         <div class="grades">${gradeMeta.map((m, g) => `<button class="btn g${g}" data-g="${g}"><b>${m.label}</b><small>${m.hint} ${ivLabel(c, g)}</small></button>`).join('')}</div>
         <div class="vc-keys muted small center">Phím tắt máy tính: <b>A</b> nghe · <b>S</b> chậm · <b>1–4</b> chọn mức nhớ</div>
       </div>`
    : `<button class="btn primary block rev-flip" id="show">Xem đáp án</button>
       <div class="muted small center" style="margin-top:8px">Chạm thẻ hoặc bấm <b>Space</b> để xem nghĩa &amp; chấm mức nhớ</div>`}
  </div>`;

  bindDeepCard(el, c, { onPronPass: (card) => awardCardPron(card) });
  $('#star').onclick = async (e) => { e.stopPropagation(); const h = await toggleHard(c.id); c.hard = h; toast(h ? 'Đã lưu vào mục ⭐ Từ khó' : 'Đã bỏ khỏi Từ khó'); viewReview(el); };
  $('#revOptsBtn').onclick = () => { session.optsOpen = !session.optsOpen; viewReview(el); };
  $('#revHelpBtn') && ($('#revHelpBtn').onclick = () => { session.helpOpen = !session.helpOpen; viewReview(el); });
  $('#revDir') && ($('#revDir').onclick = async () => {
    const order = ['en', 'vi', 'auto'];
    session.dir = order[(order.indexOf(session.dir) + 1) % order.length];
    session.typed = ''; session.typeState = ''; session.hintLv = 0;
    await updateMeta('settings', (x) => ({ ...x, reviewDir: session.dir }), {});
    viewReview(el);
  });
  $('#revType') && ($('#revType').onclick = async () => {
    session.typeMode = !session.typeMode;
    session.typed = ''; session.typeState = ''; session.hintLv = 0;
    await updateMeta('settings', (x) => ({ ...x, reviewType: session.typeMode }), {});
    viewReview(el);
  });
  $('#revZen') && ($('#revZen').onclick = () => { document.body.classList.toggle('zen'); viewReview(el); });

  const show = () => { session.shown = true; if (!isGram) speak(c.front); viewReview(el); };
  if (!session.shown) {
    $('#show').onclick = show;
    if (!useTyping) $('#flash').onclick = (e) => { if (!e.target.closest('button, a, input')) show(); };
  }
  if ($('#vcType')) {
    const inp = $('#vcType');
    inp.oninput = (e) => { session.typed = e.target.value; };
    const checkTyped = () => {
      if (norm(inp.value) === norm(c.front)) {
        session.typeState = 'ok';
        show();
      } else {
        session.typeState = 'wrong';
        viewReview(el);
        $('#vcType')?.focus();
      }
    };
    $('#vcCheck').onclick = checkTyped;
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); checkTyped(); } };
    $('#vcHint').onclick = () => { session.hintLv = (session.hintLv || 0) + 1; viewReview(el); $('#vcType')?.focus(); };
  }

  const gradeCard = async (g) => {
    if (session.busy || !session.shown) return;
    session.busy = true;
    el.querySelectorAll('[data-g]').forEach((x) => { x.disabled = true; });
    try {
      const n = schedule({ ...(await get('cards', c.id)), ...c }, g);
      if (!c.seen) await updateMeta('newToday', (nt) => ({ date: dstr(), count: (nt.date === dstr() ? nt.count : 0) + 1 }), { date: '', count: 0 });
      await put('cards', n); await recordStudy('reviews', 1, 'review');
      if (c.type === 'grammar' && g >= 2) await bump('grammar');
      await award(c.type === 'grammar' ? 'gra' : 'voc', g >= 2 ? 2 : 1);
      session.queue.shift(); session.shown = false; session.typed = ''; session.typeState = ''; session.hintLv = 0;
      if (g === 0) session.wrong++;
      haptic(g === 0 ? 18 : 10);
      if (!c.seen && c.type !== 'grammar' && S.newCardExercise !== false) { session.ex = buildExercise(n, session.pool); }
      if (n.state === 'learning') session.queue.splice(Math.min(session.queue.length, n.step === 0 ? 3 : 8), 0, n); // gặp lại ngay trong buổi
      else session.done++;
    } finally { session.busy = false; }
    viewReview(el);
  };
  el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => gradeCard(+b.dataset.g));
  viewReview._kb = { c, isGram, masked, show, gradeCard };
}
document.addEventListener('keydown', (e) => {
  if (state.tab !== 'review' || state.sub || !session || session.ex || !viewReview._kb) return;
  const tag = (e.target?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return;
  const { c, isGram, masked, show, gradeCard } = viewReview._kb;
  if (e.code === 'Space' && !session.shown) { e.preventDefault(); show(); }
  else if ((e.key === 'a' || e.key === 'A') && !isGram && !masked) { e.preventDefault(); speak(c.front); }
  else if ((e.key === 's' || e.key === 'S') && !isGram && !masked) { e.preventDefault(); speak(c.front, 0.72); }
  else if (session.shown && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); gradeCard(+e.key - 1); }
});

/* ---------------- Trò chơi ---------------- */
let game = null;
const LINK_GAMES = [
  ['cloze', '📝', 'Điền từ vào đoạn', 'Một đoạn ghép câu từ nhiều bài, chọn từ cho mỗi chỗ trống', 3],
  ['cmatch', '🔗', 'Ghép collocation', 'Nối động từ / tính từ với phần còn lại', 3],
  ['write', '✍️', 'Viết câu nối chủ đề', 'Dùng 3 từ từ các bài khác nhau trong 1–3 câu', 3],
  ['sort', '🗂️', 'Xếp từ theo chủ đề', 'Mỗi từ thuộc bài nào? Gắn từ vào chủ đề', 2],
];
// Chỉ cộng một lần khi kết thúc trận, độc lập phần EXP học chia theo kỹ năng.
async function trainCompanion(pet, correct, multiplier) {
  if (PENDING_TEST) return 'EXP linh thú tạm khóa · hoàn thành kiểm tra trí nhớ';
  const amount = trainingExp(correct, multiplier);
  if (!amount) return correct ? 'Hết lượt thưởng linh thú' : 'Cần trả lời đúng để luyện linh thú';
  return petRewardText(await awardActivePetExp(amount, { pet }));
}

function companionPicker(st) {
  const current = activeCompanion(st);
  if (!current) return '<p class="muted small">Nhận trứng ở Hôm nay để luyện linh thú trong cả ba game.</p>';
  return `<label class="row" style="flex-wrap:wrap;gap:8px;margin:8px 0 12px">
    <b>Thú luyện cùng bạn</b>
    <select data-companion aria-label="Linh thú luyện cùng bạn" style="max-width:100%;min-width:0;flex:1 1 190px">
      ${st.slots.map((p, i) => p ? `<option value="${i}" ${p === current ? 'selected' : ''}>${esc(petDisplayInfo(p).name)} · Lv.${p.lv} · ${p.exp}/${petDisplayInfo(p).need} EXP</option>` : '').join('')}
    </select>
  </label>`;
}

async function viewGames(el) {
  if (state.sub === 'band45' || state.sub === 'sprint') {
    return go('library', 'band45', 'Ôn Tập Trung Band 4–5');
  }
  const gameLoadHTML = (em, title, sub) => `
    <div class="g3d-loading">
      <div class="g3d-load-card">
        <img class="g3d-load-img" src="./img/splash-loop.webp" alt="" />
        <div class="g3d-load-title">${em} ${title}</div>
        <div class="g3d-load-sub">${sub}</div>
        <div class="g3d-load-bar"><i></i></div>
      </div>
    </div>`;

  if (state.sub === 'petworld') {
    el.innerHTML = gameLoadHTML('🐾', 'Đang vào Thảo Nguyên Linh Thú 3D', 'Đang chuẩn bị bản đồ 3D, bụi cỏ & Linh Thú đồng hành…');
    (await import('./js/game-loader.js')).gameLoader.show('petworld');
    try {
      PETW ||= await import('./js/pet-world.js');
      const h = await hero();
      const g = h?.gender === 'female' ? 'female' : 'male';
      return await PETW.mountPetWorld(el, {
        heroImgUrl: tierImg(tierOf(), g),
        spendGold: (n) => spend('gold', n),
        getHero: () => hero(),
        getRank: () => RANK,
        getCards: async () => (await all('cards')).filter((c) => c.type !== 'grammar'),
        getTestBank: () => testBank().catch(() => null),
        speak,
        toast,
        onOpenPvp: async () => {
          const allCards = await all('cards');
          const bank = await testBank().catch(() => null);
          openPetPvpArena({
            cards: allCards,
            testBank: bank,
            playerName: S.profileName || h?.name || 'Bạn',
            speak,
            earnGold: async (gold) => { await earn(gold, 0); },
            toast,
            onExit: () => go('games', 'petworld', 'Thảo Nguyên Linh Thú 3D'),
          });
        },
        goBack: () => go('games'),
      });
    } catch (err) {
      (await import('./js/game-loader.js')).gameLoader.done(true);
      el.innerHTML = `<div class="card center" style="padding:24px 16px;margin-top:20px">
        <div style="font-size:2.4rem">⚠️</div>
        <h3 style="margin:8px 0 6px">Không tải được Thảo Nguyên 3D</h3>
        <p class="muted small">${esc(err?.message || String(err))}</p>
        <div class="row" style="justify-content:center;gap:8px;margin-top:12px">
          <button type="button" class="btn primary" id="retryPw">Thử lại</button>
          <button type="button" class="btn" id="backPw">Quay lại</button>
        </div>
      </div>`;
      el.querySelector('#retryPw').onclick = () => go('games', 'petworld', 'Thảo Nguyên Linh Thú 3D');
      el.querySelector('#backPw').onclick = () => go('games');
      return;
    }
  }
  if (state.sub === 'w3d') {
    el.innerHTML = gameLoadHTML('⚔️', 'Đang vào Thế Giới Phiêu Lưu 3D', 'Đang nạp bản đồ, nhân vật & quái vật 3D…');
    (await import('./js/game-loader.js')).gameLoader.show('w3d');
    try {
      W3D ||= await import('./js/world3d.js');
      return await W3D.mountWorld3d(el, {
        getCards: async () => (await all('cards')).filter((c) => c.type !== 'grammar'),
        getRank: () => RANK,
        getHero: () => hero(),
        getWallet: () => wallet(),
        spendGold: (n) => spend('gold', n),
        getCompanion: async () => activeCompanion(await getPetState()),
        trainCompanion,
        companionMenu: async () => companionPicker(await getPetState()),
        chooseCompanion: switchPetSlot,
        rewardBattle: async ({ sk, exp, gold, logKind }) => {
          if (logKind) { await tally('games'); await bump(logKind); }
          if (gold > 0) await earn(gold);
          if (exp > 0) await award(sk || 'voc', exp, 'Phiêu lưu 3D');
        },
        loseBattle: ({ sk, exp }) => loseExp(sk, exp),
        onWrongCard: (c) => markWeak(c),
        celebrate: (o) => celebrate(o),
        goBack: () => go('games'),
        goTab: (tab) => go(tab),
        fail: (msg) => { toast(msg, 3500); go('games'); },
        reopen: () => go('games', 'w3d', 'Thế giới Phiêu lưu 3D'), // đổi Lữ khách: tải lại thế giới
      });
    } catch (err) {
      (await import('./js/game-loader.js')).gameLoader.done(true);
      el.innerHTML = `<div class="g3d-loading"><div class="g3d-load-card"><div style="font-size:2rem">⚠️</div><div class="g3d-load-title">Không tải được Thế giới 3D</div><div class="g3d-load-sub">${esc(err?.message || 'Lỗi nạp mô-đun 3D')}</div><button class="btn primary" id="retryG3d" style="margin-top:12px">Thử lại</button> <button class="btn" id="backG3d" style="margin-top:12px">Quay lại</button></div></div>`;
      $('#retryG3d').onclick = () => render();
      $('#backG3d').onclick = () => go('games');
      return;
    }
  }
  if (state.sub === 'td3d') {
    el.innerHTML = gameLoadHTML('🏰', 'Đang vào Thủ Thành Ngôn Ngữ 3D', 'Đang dựng pháo đài, trụ phép & đợt quái 3D…');
    (await import('./js/game-loader.js')).gameLoader.show('td3d');
    try {
      TD3D ||= await import('./js/td3d.js');
      const source = await getMeta('tdSource', '__weak');
      const mapId = await getMeta('tdMap', 'meadow');
      const trainee = activeCompanion(await getPetState());
      return await TD3D.mountTd3d(el, {
        source,
        mapId,
        onMapChange: (id) => setMeta('tdMap', id),
        getCards: async () => (await all('cards')).filter((c) => c.type !== 'grammar'),
        onWrongCard: (c) => markWeak(c),
        onFinish: async ({ won, correct, ratio, bySk }) => {
          if (!correct || ratio <= 0) return 'Chưa đạt điều kiện thưởng (cần vượt ≥3 đợt hoặc thắng và có câu đúng).';
          const L = (await getMeta('log', {}))[dstr()] || {};
          const played = (L.games || 0) + (L.linked || 0);
          const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
          const petLine = await trainCompanion(trainee, correct, ratio * dim);
          await tally('games'); await bump('games');
          const gold = Math.round((won ? 24 : 12) * ratio * dim);
          const totalExp = Math.round((won ? 18 : 9) * ratio * dim);
          if (gold > 0) await earn(gold);
          const mainSk = Object.entries(bySk || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'voc';
          if (totalExp > 0) await award(mainSk, totalExp, 'Thủ Thành 3D');
          return dim === 0 ? 'Hôm nay đã chơi đủ lượt thưởng — đã ghi nhận tiến độ.' : `+${gold} 🪙 · +${totalExp} EXP học · 🐾 ${petLine}`;
        },
        goBack: () => go('games'),
        fail: (msg) => { toast(msg, 3500); go('games'); },
      });
    } catch (err) {
      (await import('./js/game-loader.js')).gameLoader.done(true);
      el.innerHTML = `<div class="g3d-loading"><div class="g3d-load-card"><div style="font-size:2rem">⚠️</div><div class="g3d-load-title">Không tải được Thủ Thành 3D</div><div class="g3d-load-sub">${esc(err?.message || 'Lỗi nạp mô-đun 3D')}</div><button class="btn primary" id="retryG3d" style="margin-top:12px">Thử lại</button> <button class="btn" id="backG3d" style="margin-top:12px">Quay lại</button></div></div>`;
      $('#retryG3d').onclick = () => render();
      $('#backG3d').onclick = () => go('games');
      return;
    }
  }
  if (state.sub && game) return game.render(el);
  game = null;
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  const lessons = [...new Set(cards.map((c) => c.lesson))];
  const pick = await getMeta('gameLesson', '');
  const pool = cards.filter((c) => !pick || (pick === '__hard' ? c.hard || (c.lapses || 0) >= 2 : pick === '__recent' ? c.seen && rungOf(c) <= 1 : c.lesson === pick));
  const G = [
    ['flash', '🃏', 'Thẻ ghi nhớ', 'Lật thẻ, tự kiểm tra nghĩa', 1],
    ['quiz', '✅', 'Trắc nghiệm', '10 câu, chọn nghĩa đúng', 4],
    ['match', '🧩', 'Ghép từ', 'Ghép từ với nghĩa nhanh nhất', 4],
    ['spell', '🎧', 'Nghe & viết', 'Nghe máy đọc rồi gõ lại từ', 1],
    ['tf', '⚡', 'Đúng hay Sai 60 giây', 'Phán nhanh từ – nghĩa, ăn combo nhân điểm', 4],
    ['scramble', '🔠', 'Xếp chữ', 'Sắp các chữ cái thành từ đúng', 1, (p) => p.filter(singleWord).length],
    ['memory', '🎴', 'Lật cặp', 'Lật thẻ tìm cặp từ và nghĩa, càng ít lượt càng nhiều vàng', 6],
    ['boss', '👹', 'Đánh boss', 'Trả lời đúng để gây sát thương, sai mất tim. Thắng có thể rơi rương', 4],
    ['tower', '🗼', 'Tháp thử thách', 'Leo từng tầng, mỗi tầng một con quái. Câu khó dần, 10 tầng có boss', 4],
  ];
  const linkPool = cards; const avail = {
    cloze: linkPool.filter((c) => findTerm(c.example, c.front)).length, cmatch: linkPool.filter((c) => c.type === 'colloc' && c.front.includes(' ')).length,
    write: linkPool.length, sort: lessons.length,
  };
  const row = (k, em, t, d, ok) => `<button type="button" class="game-tile ${ok ? '' : 'is-lock'}" data-game="${k}" data-title="${t}" ${ok ? '' : 'disabled'}>
    <span class="gt-ic">${em}</span>
    <span class="gt-body"><b class="gt-t">${t}</b><span class="gt-d">${d}</span></span>
    <span class="gt-go">${ok ? '›' : '🔒'}</span>
  </button>`;
  const rpgSt = await getMeta('rpg', null);
  const petN = Object.keys(rpgSt?.pets || {}).length;
  const tdSrc = await getMeta('tdSource', '__weak');
  const tdMap = await getMeta('tdMap', 'meadow');
  let tdTopics = [];
  try { tdTopics = (await curIndex())?.topics || []; } catch { tdTopics = []; }
  const tdMaps = [
    ['meadow', '🌿 Làng Khởi Nguyên (Chữ S)'],
    ['canyon', '🏜️ Hẻm Núi Hoàng Hôn (Chữ M)'],
    ['mist', '🌙 Rừng Sương Đêm (Xoắn Ốc)'],
    ['frost', '❄️ Thành Cổ Băng Giá (Chữ U)'],
  ];
  const companions = await getPetState();
  el.innerHTML = `${companionPicker(companions)}<div class="games-arena">
      <div class="arena-card is-petw">
        <div class="arena-top">
          <div class="arena-ic">🐾</div>
          <div class="grow" style="min-width:0">
            <div class="row" style="gap:6px;margin-bottom:3px"><span class="tag green">3D · Nông trại</span><span class="tag">🌿 3 khu bụi cỏ</span></div>
            <b class="arena-title">Thảo Nguyên Linh Thú 3D</b>
          </div>
        </div>
        <p class="muted small arena-desc">Chạy cùng Linh Thú trên thảo nguyên bậc thang · chui bụi cỏ Solo câu hỏi IELTS săn EXP, hạt giống &amp; đồ ăn.</p>
        <div class="arena-foot"><button type="button" class="btn primary block" id="openPetWorld">Vào Thảo Nguyên 3D →</button></div>
      </div>
      <div class="arena-card is-w3d">
        <div class="arena-top">
          <div class="arena-ic">🏯</div>
          <div class="grow" style="min-width:0">
            <div class="row" style="gap:6px;margin-bottom:3px"><span class="tag yellow">RPG 3D</span><span class="tag">🐾 Thú thu phục ${petN}/10</span></div>
            <b class="arena-title">Thế giới Phiêu lưu 3D</b>
          </div>
        </div>
        <p class="muted small arena-desc">Khám phá làng, đồng cỏ, rừng trúc · đánh quái bằng câu hỏi từ vựng, cộng EXP và 7 chỉ số học tập.</p>
        <div class="arena-foot"><button type="button" class="btn primary block" id="openW3d">Vào Thế giới 3D →</button></div>
      </div>
      <div class="arena-card is-td3d">
        <div class="arena-top">
          <div class="arena-ic">🏰</div>
          <div class="grow" style="min-width:0">
            <div class="row" style="gap:6px;margin-bottom:3px"><span class="tag purple">Chiến thuật 3D</span><span class="tag">4 bản đồ · 5 đợt</span></div>
            <b class="arena-title">Thủ Thành 3D · Ngôn Ngữ</b>
          </div>
        </div>
        <p class="muted small arena-desc">3 hệ tháp nâng cấp Lv3 · 5 loại bẫy & Đá lăn · chặn quái và Boss bằng kiến thức IELTS.</p>
        <div class="arena-opts">
          <label class="arena-sel"><span>Bản đồ</span><select id="tdmap">${tdMaps.map(([id, nm]) => `<option value="${id}" ${tdMap === id ? 'selected' : ''}>${nm}</option>`).join('')}</select></label>
          <label class="arena-sel"><span>Nguồn từ</span><select id="tdsrc"><option value="__weak" ${tdSrc === '__weak' ? 'selected' : ''}>⭐ Thẻ yếu & Đến hạn (${cards.length})</option>${tdTopics.map((t) => `<option value="${esc(t.id)}" ${tdSrc === t.id ? 'selected' : ''}>${esc(t.em || '📘')} ${esc(t.vi || t.en)}</option>`).join('')}</select></label>
        </div>
        <div class="arena-foot"><button type="button" class="btn primary block" id="openTd3d">Chơi Thủ Thành 3D →</button></div>
      </div>
    </div>
    <div class="games-bar">
      <div><b style="font-size:1rem">🎮 Mini-games Từ vựng</b><div class="muted small">Chọn sai từ nào, từ đó tự quay lại phần Ôn tập hôm nay.</div></div>
      <select id="lsel" aria-label="Chọn bài học cho mini-game">
        <option value="">Tất cả bài (${cards.length} thẻ)</option>
        <option value="__hard" ${pick === '__hard' ? 'selected' : ''}>⭐ Từ khó (${cards.filter((c) => c.hard || (c.lapses || 0) >= 2).length})</option>
        <option value="__recent" ${pick === '__recent' ? 'selected' : ''}>🕘 Vừa học (${cards.filter((c) => c.seen && rungOf(c) <= 1).length})</option>
        ${lessons.map((l) => `<option ${l === pick ? 'selected' : ''}>${esc(l)}</option>`).join('')}
      </select>
    </div>
    <div class="game-grid">
      ${G.map(([k, em, t, d, min, cnt]) => row(k, em, t, d, (cnt ? cnt(pool) : pool.length) >= min)).join('')}
      ${row('gquiz', '📐', 'Luyện ngữ pháp hằng ngày', 'Xoay vòng 6 chủ đề: Tiền tố/Hậu tố, Từ loại, Thì, Câu phức & Săn lỗi', true)}
    </div>
    ${pool.length < 4 ? '<p class="muted small">Cần ít nhất 4 từ để chơi trắc nghiệm và ghép từ.</p>' : ''}
    <div class="section" style="margin-top:18px">🔗 Bài tập liên kết</div>
    <p class="muted small" style="margin-top:0">Trộn từ của nhiều bài và nhiều chủ đề để não tạo liên kết giữa các từ, nhớ lâu hơn học từng từ riêng lẻ.</p>
    <div class="game-grid is-link">${LINK_GAMES.map(([k, em, t, d, min]) => row(k, em, t, d, avail[k] >= min)).join('')}</div>
    ${lessons.length < 2 ? '<p class="muted small">“Xếp từ theo chủ đề” mở khi bạn có từ 2 bài trở lên.</p>' : ''}`;
  el.querySelector('[data-companion]')?.addEventListener('change', e => switchPetSlot(Number(e.target.value)));
  el.querySelector('#openPetWorld').onclick = () => go('games', 'petworld', 'Thảo Nguyên Linh Thú 3D');
  el.querySelector('#openW3d').onclick = () => go('games', 'w3d', 'Thế giới Phiêu lưu 3D');
  el.querySelector('#openTd3d').onclick = () => go('games', 'td3d', 'Thủ Thành 3D');
  el.querySelector('#tdmap').onchange = async (e) => { await setMeta('tdMap', e.target.value); };
  el.querySelector('#tdsrc').onchange = async (e) => { await setMeta('tdSource', e.target.value); };
  el.querySelector('#lsel').onchange = async (e) => { await setMeta('gameLesson', e.target.value); viewGames(el); };
  el.querySelectorAll('[data-game]').forEach((b) => b.onclick = () => b.dataset.game === 'gquiz' ? startGameAll('gquiz', b.dataset.title) : startGame(b.dataset.game, LINK_GAMES.some((x) => x[0] === b.dataset.game) ? linkPool : pool, b.dataset.title));
}
function startGame(kind, pool, title) { game = GAMES[kind](pool); game.kind = kind; state.tab = 'games'; state.sub = kind; state.subTitle = title; render(); window.scrollTo(0, 0); }
// Lượt game trong ngày được thưởng đủ; sau đó một nửa; quá gấp đôi thì không thưởng (vẫn tính đã chơi)
// ratio: tỉ lệ làm đúng 0..1. Không đúng câu nào thì không thưởng, không tính nhiệm vụ.
async function endGame(el, title, detail, ratio = 1) {
  const g = game; if (!g || g.ended) return; g.ended = true; // chặn bấm đúp và lần vẽ lại
  const kd = g.kind; const linked = LINK_GAMES.some((x) => x[0] === kd);
  const r = Math.max(0, Math.min(1, +ratio || 0));
  const L = (await getMeta('log', {}))[dstr()] || {}; const played = (L.games || 0) + (L.linked || 0);
  const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
  const coins = Math.round((g.coins ?? (linked ? 15 : 8)) * r * dim);
  const exp = Math.round((linked ? 12 : 8) * r * dim);
  if (r > 0 || kd === 'flash') { await tally('games'); await bump(linked ? 'linked' : 'games'); }
  await earn(coins);
  await award(kd === 'gquiz' ? 'gra' : kd === 'write' ? 'wri' : 'voc', exp, 'Xong bài');
  const nx = await nextStep();
  const rw = coins ? `+${coins} 🪙` : r === 0 ? (kd === 'flash' ? 'Lật thẻ không có thưởng. Ôn lại thẻ “Chưa nhớ” để nhận thưởng.' : 'Chưa có câu đúng nên chưa có thưởng') : 'Hôm nay đã chơi nhiều, lượt này không có thưởng';
  if (game !== g || !el.isConnected) return; // người học đã rời màn này
  el.innerHTML = `<div class="hero center" style="padding:28px 16px"><div style="font-size:2.4rem">🏁</div><div style="font-size:1.2rem;font-weight:600;margin-top:6px">${title}</div><p class="muted small">${detail}</p><div class="rwline">${rw}</div>
  <div class="row"><button class="btn grow" id="again">Chơi lại</button><button class="btn grow" id="back">Trò khác</button></div></div>${nextCard(nx)}`;
  const kind = g.kind, pool = g.pool;
  $('#again').onclick = () => { game = GAMES[kind](pool); game.kind = kind; game.render(el); };
  $('#back').onclick = () => go('games');
  bindNext(el, nx);
}
function matchGame(pool, pairs, hint) {
  const g = { pool, left: shuffle(pairs), right: shuffle(pairs), sel: null, done: new Set(), miss: 0, t0: Date.now() };
  g.render = (el) => {
    if (g.done.size === pairs.length) return endGame(el, `Hoàn thành trong ${Math.round((Date.now() - g.t0) / 1000)} giây`, `Ghép sai ${g.miss} lần`, pairs.length / (pairs.length + g.miss));
    el.innerHTML = `<p class="muted small">${hint}</p><div class="match">
    ${g.left.map((p, i) => `<button class="btn ${g.done.has(p.id) ? 'gone' : ''} ${g.sel === p.id ? 'sel' : ''}" data-l="${i}">${esc(p.l)}</button><button class="btn ${g.done.has(g.right[i].id) ? 'gone' : ''}" data-r="${i}">${esc(g.right[i].r)}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const p = g.left[+b.dataset.l]; g.sel = p.id; speak(p.say || p.l); g.render(el); });
    el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
      if (!g.sel) return toast('Chọn ô bên trái trước');
      const r = g.right[+b.dataset.r];
      if (r.id === g.sel) { g.done.add(r.id); speak(r.say || r.l); g.sel = null; g.render(el); }
      else { g.miss++; markWeak(pairs.find((p) => p.id === g.sel)?.card); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    });
  };
  return g;
}
const GAMES = {
  gquiz(pool) {
    return createDailyGrammarGame(pool, {
      bump, award, markWeak, endGame,
      openAffix: () => go('library', 'affix', 'Tiền tố, Hậu tố & Từ loại'),
      openGrammarCourse: () => go('library', 'gram', 'Ngữ pháp nền tảng'),
    });
  },
  flash(pool) {
    const g = { pool, list: weightedPick(pool, 20), i: 0, flipped: false, know: 0, again: [] };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { if (g.again.length) { g.list = g.again; g.again = []; g.i = 0; g.round2 = true; return g.render(el); } return endGame(el, 'Xong bộ thẻ', `Nhớ ngay: ${g.know} thẻ`, g.round2 ? 0.5 : 0); }
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" id="f"><div class="front">${esc(g.flipped ? c.back : c.front)} ${g.flipped ? '' : spk(c.front)}</div>
      ${g.flipped && c.example ? `<div class="ex">${esc(c.example)}</div>` : ''}<div class="muted small" style="margin-top:12px">Chạm để lật</div></div>
      <div class="row"><button class="btn grow" id="no">Chưa nhớ</button><button class="btn primary grow" id="yes">Nhớ rồi</button></div>`;
      $('#f').onclick = () => { g.flipped = !g.flipped; g.render(el); };
      $('#no').onclick = () => { markWeak(c); g.again.push(c); g.i++; g.flipped = false; g.render(el); };
      $('#yes').onclick = () => { g.know++; g.i++; g.flipped = false; g.render(el); };
    };
    return g;
  },
  quiz(pool) {
    const qs = weightedPick(pool, 10).map((c) => {
      const dir = Math.random() < 0.5; // true: Anh → Việt
      const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3);
      return { c, dir, opts: shuffle([c, ...others]) };
    });
    const g = { pool, qs, i: 0, score: 0, answered: null };
    g.render = (el) => {
      const q = g.qs[g.i]; if (!q) return endGame(el, `Đúng ${g.score}/${g.qs.length}`, g.score >= 8 ? 'Rất tốt!' : 'Các từ sai đã được đưa vào phần Ôn tập hôm nay.', g.score / g.qs.length);
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.qs.length) * 100}%"></i></div>
      <div class="card flash" style="min-height:150px;cursor:default"><div class="muted small">${q.dir ? 'Nghĩa của' : 'Từ tiếng Anh nào nghĩa là'}</div><div class="front" style="font-size:1.4rem">${esc(q.dir ? q.c.front : q.c.back)} ${q.dir ? spk(q.c.front) : ''}</div></div>
      <div class="opts">${q.opts.map((o, k) => {
        const cls = g.answered == null ? '' : o === q.c ? 'right' : k === g.answered ? 'wrong' : '';
        return `<button class="btn opt ${cls}" data-k="${k}">${esc(q.dir ? o.back : o.front)}</button>`;
      }).join('')}</div>
      ${g.answered != null ? `${q.c.example ? `<p class="ex small">${esc(q.c.example)}</p>` : ''}<button class="btn primary block" style="margin-top:10px" id="next">Tiếp</button>` : ''}`;
      if (g.answered == null) el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { g.answered = +b.dataset.k; if (q.opts[g.answered] === q.c) { g.score++; markRight(q.c); } else markWeak(q.c); speak(q.c.front); g.render(el); });
      else $('#next').onclick = () => { g.i++; g.answered = null; g.render(el); };
    };
    return g;
  },
  match(pool) {
    return matchGame(pool, weightedPick(pool, 6).map((c) => ({ id: c.id, l: c.front, r: c.back, card: c })), 'Chạm 1 từ bên trái rồi chạm nghĩa đúng bên phải.');
  },
  spell(pool) {
    const g = { pool, list: weightedPick(pool, 10), i: 0, score: 0, result: null };
    g.render = (el) => {
      const c = g.list[g.i]; if (!c) return endGame(el, `Viết đúng ${g.score}/${g.list.length}`, 'Nghe và viết giúp nhớ cả âm lẫn chính tả.', g.score / g.list.length);
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" style="cursor:default;min-height:180px"><div><button class="btn primary" id="play">▶ Nghe</button></div>
      <p class="muted small">Gợi ý nghĩa: ${esc(c.back)}</p>
      <input type="text" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ bạn nghe được" ${g.result ? 'disabled' : ''}>
      ${g.result ? `<p style="font-weight:600;color:var(${g.result === 'ok' ? '--green' : '--red'})">${g.result === 'ok' ? '✓ Chính xác' : '✗ Đáp án: ' + esc(c.front)}</p>` : ''}</div>
      <button class="btn primary block" id="go">${g.result ? 'Tiếp' : 'Kiểm tra'}</button>`;
      $('#play').onclick = () => speak(c.front, 0.8);
      if (!g.result) { setTimeout(() => speak(c.front, 0.8), 250); $('#ans').focus(); $('#ans').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); }; }
      $('#go').onclick = () => {
        if (g.result) { g.i++; g.result = null; return g.render(el); }
        const ok = norm($('#ans').value) === norm(c.front); if (ok) { g.score++; markRight(c); } else markWeak(c); g.result = ok ? 'ok' : 'bad'; g.render(el);
      };
    };
    return g;
  },
  // Điền nhiều từ (nhiều bài) vào một đoạn
  cloze(pool) {
    const cands = pool.filter((c) => findTerm(c.example, c.front));
    const byLesson = {}; weightedPick(cands, cands.length).forEach((c) => (byLesson[c.lesson] ||= []).push(c));
    const picked = []; const groups = Object.values(byLesson);
    for (let i = 0; picked.length < Math.min(6, cands.length) && i < 50; i++) { const gr = groups[i % groups.length]; if (gr.length) picked.push(gr.shift()); }
    const items = shuffle(picked).map((c) => ({ c, ...findTerm(c.example, c.front) }));
    const bank = shuffle(items.map((x) => x.c.front));
    const g = { pool, items, picks: {}, done: false };
    g.render = (el) => {
      let score = 0;
      const body = items.map((x, i) => {
        const ok = norm(g.picks[i] || '') === norm(x.c.front); if (g.done && ok) score++;
        const sel = `<select data-i="${i}" style="display:inline-block;width:auto;min-height:32px;padding:2px 6px;margin:2px 0;${g.done ? `border-color:var(${ok ? '--green' : '--red'})` : ''}" ${g.done ? 'disabled' : ''}><option value="">— chọn —</option>${bank.map((b) => `<option ${g.picks[i] === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
        return `<p>${i + 1}. ${esc(x.before)}${sel}${esc(x.after)}${g.done && !ok ? ` <span class="small" style="color:var(--red)">→ ${esc(x.answer)}</span>` : ''}</p>`;
      }).join('');
      el.innerHTML = `<div class="callout"><div class="ci">🧠</div><div class="grow small">Ngân hàng từ: ${bank.map((b) => `<span class="tag">${esc(b)}</span>`).join(' ')}<br>Trong câu, từ có thể cần đổi dạng.</div></div>
      <div class="passage" style="font-size:1rem">${body}</div>
      ${g.done ? `<p style="font-weight:600">Đúng ${score}/${items.length}</p><button class="btn primary block" id="fin">Xong</button>` : '<button class="btn primary block" id="chk">Kiểm tra</button>'}`;
      el.querySelectorAll('select[data-i]').forEach((s) => s.onchange = () => { g.picks[s.dataset.i] = s.value; });
      $('#chk') && ($('#chk').onclick = () => { g.done = true; items.forEach((x, i) => { if (norm(g.picks[i] || '') !== norm(x.c.front)) markWeak(x.c); }); g.render(el); });
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong bài điền từ', 'Câu từ nhiều bài khác nhau giúp bạn dùng từ trong ngữ cảnh.', items.length ? score / items.length : 0));
    };
    return g;
  },
  cmatch(pool) {
    const seen = new Set(); const pairs = [];
    for (const c of weightedPick(pool.filter((x) => x.type === 'colloc' && x.front.includes(' ')), 40)) {
      const w = c.front.split(/\s+/); let k = w.findIndex((x) => !SKIP_WORDS.has(x.toLowerCase())); if (k < 0 || k === w.length - 1) k = 0;
      const l = w.slice(0, k + 1).join(' '), r = w.slice(k + 1).join(' ');
      if (!r || seen.has(norm(l)) || seen.has(norm(r))) continue; seen.add(norm(l)); seen.add(norm(r));
      pairs.push({ id: c.id, l, r, say: c.front, card: c }); if (pairs.length === 6) break;
    }
    return matchGame(pool, pairs, 'Ghép phần đầu với phần sau để thành collocation đúng.');
  },
  write(pool) {
    const g = { pool, set: null, text: '', checked: false };
    const newSet = () => { const by = {}; weightedPick(pool.filter((c) => c.seen).length >= 3 ? pool.filter((c) => c.seen) : pool, 60).forEach((c) => (by[c.lesson] ||= []).push(c)); const gs = shuffle(Object.values(by)); const out = []; for (let i = 0; out.length < 3 && i < 30; i++) { const gr = gs[i % gs.length]; if (gr.length) out.push(gr.shift()); } g.set = out; g.text = ''; g.checked = false; };
    newSet();
    g.render = (el) => {
      const used = g.set.map((c) => !!findTerm(g.text, c.front));
      el.innerHTML = `<p class="muted small" style="margin-top:0">Viết 1–3 câu tiếng Anh dùng cả 3 từ dưới đây (hoặc nói to trước rồi viết lại). Đây là cách nối các chủ đề lại với nhau.</p>
      <div class="list" style="margin-bottom:12px">${g.set.map((c, i) => `<div class="item row"><span style="font-weight:600">${g.checked ? (used[i] ? '✅ ' : '⬜ ') : ''}${esc(c.front)}</span><span class="muted small grow">${esc(c.back)}</span><span class="tag">${esc(c.lesson)}</span></div>`).join('')}</div>
      <textarea id="wt" style="font-family:var(--font);font-size:1rem;min-height:120px" placeholder="Ví dụ: My supportive family helps me make decisions about my curriculum.">${esc(g.text)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary grow" id="chk">Kiểm tra từ đã dùng</button><button class="btn grow" id="nw">Bộ từ khác</button></div>
      ${g.checked ? `<div class="callout blue" style="margin-top:12px"><div class="ci">💬</div><div class="grow small">${used.every(Boolean) ? 'Đủ cả 3 từ! ' : 'Còn thiếu từ chưa dùng. '}App chỉ kiểm tra bạn đã dùng từ chưa, không chấm ngữ pháp. Muốn được sửa câu, bấm sao chép rồi dán gửi Claude trong dự án.</div></div>
      <div class="row"><button class="btn grow" id="cp">Sao chép để gửi Claude</button><button class="btn primary grow" id="fin">Xong</button></div>` : ''}`;
      $('#wt').oninput = (e) => { g.text = e.target.value; };
      $('#chk').onclick = async () => { g.text = $('#wt').value; if (!g.text.trim()) return toast('Hãy viết ít nhất một câu'); g.checked = true; g.render(el); };
      $('#nw').onclick = () => { newSet(); g.render(el); };
      $('#cp') && ($('#cp').onclick = async () => { const t = `Chấm giúp tôi câu IELTS này (từ cần dùng: ${g.set.map((c) => c.front).join(', ')}):\n${g.text}`; try { await navigator.clipboard.writeText(t); toast('Đã sao chép'); } catch { toast('Không sao chép được, hãy bôi đen để copy'); } });
      $('#fin') && ($('#fin').onclick = async () => {
        if (g.ended) return; const n = used.filter(Boolean).length;
        if (n) await updateMeta('writings', (w) => [...w, { at: Date.now(), words: g.set.map((c) => c.front), text: g.text }].slice(-200), []);
        endGame(el, 'Đã viết xong', 'Dùng từ trong câu của chính mình là cách nhớ sâu nhất.', n / g.set.length);
      });
    };
    return g;
  },
  sort(pool) {
    const by = {}; pool.forEach((c) => (by[c.lesson] ||= []).push(c));
    const ls = shuffle(Object.keys(by)).slice(0, 3); const items = [];
    for (let i = 0; items.length < 8 && i < 40; i++) { const l = ls[i % ls.length]; const c = weightedPick(by[l].filter((x) => !items.includes(x)), 1)[0]; if (c) items.push(c); }
    const g = { pool, items: shuffle(items), picks: {}, done: false };
    g.render = (el) => {
      let score = 0;
      el.innerHTML = `<p class="muted small" style="margin-top:0">Mỗi từ thuộc chủ đề (bài) nào? Gắn từ vào đúng chủ đề giúp bạn nhớ từ theo nhóm.</p>
      <div class="list">${g.items.map((c, i) => {
        const ok = g.picks[i] === c.lesson; if (g.done && ok) score++; return `<div class="item"><div class="row"><span style="font-weight:600">${esc(c.front)}</span><span class="muted small grow">${esc(c.back)}</span></div>
        <select data-i="${i}" style="margin-top:6px;${g.done ? `border-color:var(${ok ? '--green' : '--red'})` : ''}" ${g.done ? 'disabled' : ''}><option value="">— chọn chủ đề —</option>${ls.map((l) => `<option ${g.picks[i] === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${g.done && !ok ? `<div class="small" style="color:var(--red)">→ ${esc(c.lesson)}</div>` : ''}</div>`;
      }).join('')}</div>
      ${g.done ? `<p style="font-weight:600">Đúng ${score}/${g.items.length}</p><button class="btn primary block" id="fin">Xong</button>` : '<button class="btn primary block" id="chk" style="margin-top:10px">Kiểm tra</button>'}`;
      el.querySelectorAll('select[data-i]').forEach((s) => s.onchange = () => { g.picks[s.dataset.i] = s.value; });
      $('#chk') && ($('#chk').onclick = () => { g.done = true; g.items.forEach((c, i) => { if (g.picks[i] !== c.lesson) markWeak(c); }); g.render(el); });
      $('#fin') && ($('#fin').onclick = () => endGame(el, 'Xong phần xếp chủ đề', 'Nhớ từ theo nhóm chủ đề giúp bạn lấy từ nhanh hơn khi nói và viết.', g.items.length ? score / g.items.length : 0));
    };
    return g;
  },
};

/* ---------------- Nghe · Đọc ---------------- */
/* ================= Game từ vựng mới ================= */
const BOSSES = [['👹', 'Quỷ Quên Lãng'], ['🐙', 'Bạch tuộc Lười Biếng'], ['🦂', 'Bọ cạp Phân Tâm'], ['🐲', 'Rồng Trì Hoãn'], ['👻', 'Bóng ma Ngại Nói']];
const singleWord = (c) => /^[a-z]{3,12}$/i.test(String(c.front).trim());
function mcq(pool, c) {
  const dir = Math.random() < 0.6;
  const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back) && norm(x.front) !== norm(c.front))).slice(0, 3);
  return { c, dir, opts: shuffle([c, ...others]) };
}
Object.assign(GAMES, {
  // Đúng hay sai 60 giây, combo nhân điểm
  tf(pool) {
    const g = { pool, score: 0, combo: 0, best: 0, t0: 0, n: 0, q: null, over: false, flash: '' };
    const newQ = () => { const c = weightedPick(pool, 1)[0]; const real = Math.random() < 0.5; const o = real ? c : shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back)))[0] || c; g.q = { c, shown: o.back, ok: o === c }; };
    const left = () => Math.max(0, 60 - Math.floor((Date.now() - g.t0) / 1000));
    g.render = (el) => {
      if (!g.t0) {
        g.t0 = Date.now(); newQ();
        clearInterval(GAMES.tfTimer); GAMES.tfTimer = setInterval(async () => {
          const t = document.getElementById('tfl'); if (!t) return clearInterval(GAMES.tfTimer);
          const l = left(); t.textContent = l + 's'; const bar = document.getElementById('tfb'); if (bar) bar.style.width = (l / 60) * 100 + '%';
          if (l <= 0 && !g.over) { g.over = true; clearInterval(GAMES.tfTimer); await bump('tfbest', g.score, true); g.coins = Math.min(60, 5 + Math.floor(g.score / 25)); endGame(el, `${g.score} điểm`, `Trả lời ${g.n} câu · combo cao nhất x${g.best}`, g.score > 0 ? 1 : 0); }
        }, 250);
      }
      el.innerHTML = `<div class="row" style="margin-bottom:6px"><span class="tag" id="tfl">${left()}s</span><span class="grow"></span><span class="tag ${g.combo >= 5 ? 'purple' : 'yellow'}">Combo x${g.combo}</span><b style="font-size:1.2rem;min-width:52px;text-align:right">${g.score}</b></div>
      <div class="progress"><i id="tfb" style="width:${(left() / 60) * 100}%"></i></div>
      <div class="card flash ${g.flash}" style="cursor:default;min-height:170px"><div class="front" style="font-size:1.5rem">${esc(g.q.c.front)}</div><div class="muted">nghĩa là</div><div style="font-size:1.15rem;font-weight:600;margin-top:4px">${esc(g.q.shown)}</div></div>
      <div class="row"><button class="btn grow tfb" data-a="0" style="min-height:56px">✗ Sai</button><button class="btn primary grow tfb" data-a="1" style="min-height:56px">✓ Đúng</button></div>
      <p class="muted small">Đúng liên tiếp để tăng combo. Mỗi câu đúng: 10 điểm + 2 × combo.</p>`;
      el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
        if (g.over) return; const right = (b.dataset.a === '1') === g.q.ok; g.n++;
        if (right) { g.combo++; g.best = Math.max(g.best, g.combo); g.score += 10 + 2 * Math.min(g.combo, 10); g.flash = 'okf'; }
        else { g.combo = 0; markWeak(g.q.c); g.flash = 'badf'; toast(`${g.q.c.front} = ${g.q.c.back}`, 1400); }
        newQ(); g.render(el);
      });
    };
    return g;
  },
  // Xếp chữ cái thành từ
  scramble(pool) {
    const cands = pool.filter(singleWord);
    const g = { pool, list: weightedPick(cands, 8), i: 0, score: 0, picked: [], tiles: null, res: null, hint: false };
    g.render = (el) => {
      const c = g.list[g.i];
      if (!c) { g.coins = 4 + g.score * 3; return endGame(el, `Xếp đúng ${g.score}/${g.list.length}`, 'Xếp chữ giúp nhớ chính tả từng từ.', g.score ? 1 : 0); }
      const word = c.front.trim().toLowerCase();
      if (!g.tiles) { let t, k = 0; do { t = shuffle([...word]); } while (t.join('') === word && ++k < 10); g.tiles = t; g.picked = []; }
      const cur = g.picked.map((i) => g.tiles[i]).join('');
      el.innerHTML = `<div class="progress"><i style="width:${(g.i / g.list.length) * 100}%"></i></div>
      <div class="card flash" style="cursor:default;min-height:150px"><div class="muted small">Xếp các chữ thành từ có nghĩa</div><div style="font-size:1.2rem;font-weight:600;margin:4px 0">${esc(c.back)}</div>${c.ipa ? `<div class="muted small">${esc(c.ipa)}</div>` : ''}
        <div class="slots">${[...word].map((ch, i) => `<span class="${g.res ? (g.res === 'ok' ? 'ok' : 'bad') : ''}">${esc(cur[i] || (g.hint && i === 0 ? ch : ''))}</span>`).join('')}</div>
        ${g.res === 'bad' ? `<p style="color:var(--red);font-weight:600;margin:8px 0 0">Đáp án: ${esc(c.front)}</p>` : g.res === 'ok' ? '<p style="color:var(--green);font-weight:600;margin:8px 0 0">✓ Chính xác</p>' : ''}</div>
      <div class="tiles">${g.tiles.map((ch, i) => `<button class="btn" data-t="${i}" ${g.picked.includes(i) || g.res ? 'disabled' : ''}>${esc(ch)}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px">${g.res ? '<button class="btn primary grow" id="nx">Tiếp</button>' : `<button class="btn grow" id="undo">⌫ Xoá</button><button class="btn grow" id="hn">Gợi ý chữ đầu</button><button class="btn grow" id="sp">🔊</button>`}</div>`;
      el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
        g.picked.push(+b.dataset.t); const w = g.picked.map((i) => g.tiles[i]).join('');
        if (w.length === word.length) { g.res = w === word ? 'ok' : 'bad'; if (g.res === 'ok') { g.score++; markRight(c); } else markWeak(c); speak(c.front); }
        g.render(el);
      });
      $('#undo') && ($('#undo').onclick = () => { g.picked.pop(); g.render(el); });
      $('#hn') && ($('#hn').onclick = () => { g.hint = true; g.render(el); });
      $('#sp') && ($('#sp').onclick = () => speak(c.front));
      $('#nx') && ($('#nx').onclick = () => { g.i++; g.tiles = null; g.res = null; g.hint = false; g.render(el); });
    };
    return g;
  },
  // Lật thẻ tìm cặp từ – nghĩa
  memory(pool) {
    const pairs = weightedPick(pool, 6);
    const tiles = shuffle(pairs.flatMap((c) => [{ id: c.id, t: c.front, en: true, c }, { id: c.id, t: c.back, c }]));
    const g = { pool, tiles, open: [], done: new Set(), moves: 0, lock: false, t0: Date.now() };
    g.render = (el) => {
      if (g.done.size === pairs.length) { const extra = Math.max(0, g.moves - pairs.length); g.coins = Math.max(5, 25 - extra * 2); return endGame(el, `Xong trong ${g.moves} lượt lật`, `${Math.round((Date.now() - g.t0) / 1000)} giây · ít lượt hơn thì thưởng nhiều vàng hơn`); }
      el.innerHTML = `<div class="row muted small" style="margin-bottom:8px"><span class="grow">Lật 2 thẻ, tìm cặp từ – nghĩa</span><span>Lượt: <b>${g.moves}</b></span></div>
      <div class="mem">${g.tiles.map((x, i) => { const up = g.open.includes(i) || g.done.has(x.id); return `<button class="mt ${up ? 'up' : ''} ${g.done.has(x.id) ? 'got' : ''}" data-m="${i}">${up ? `<span class="${x.en ? 'en' : ''}">${esc(x.t)}</span>` : '?'}</button>`; }).join('')}</div>`;
      el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
        const i = +b.dataset.m; const x = g.tiles[i];
        if (g.lock || g.open.includes(i) || g.done.has(x.id)) return;
        if (x.en) speak(x.t);
        g.open.push(i);
        if (g.open.length === 2) {
          g.moves++; const [a, b2] = g.open.map((k) => g.tiles[k]);
          if (a.id === b2.id) { g.done.add(a.id); g.open = []; }
          else { g.lock = true; setTimeout(() => { g.open = []; g.lock = false; g.render(el); }, 900); }
        }
        g.render(el);
      });
    };
    return g;
  },
  // Đánh boss: trả lời đúng để gây sát thương
  boss(pool) {
    const h0 = 3; const [em, name] = BOSSES[Math.floor(Math.random() * BOSSES.length)];
    const g = { pool, em, name, hp: 150, max: 150, hearts: h0, lost: 0, combo: 0, q: mcq(pool, weightedPick(pool, 1)[0]), ans: null, elim: [], log: '', hits: 0, inv: null };
    g.render = async (el) => {
      if (!g.inv) g.inv = await inv();
      if (g.hp <= 0 || g.hearts <= 0) {
        const win = g.hp <= 0;
        if (win) { await bump('boss'); await tally('boss'); if (!g.lost) await bump('bossPerfect'); g.coins = 40 + g.hearts * 10; if (Math.random() < 0.35) { await addItem('chest'); g.drop = true; } }
        else g.coins = 0;
        return endGame(el, win ? `Hạ ${g.name}!` : `${g.name} đã thắng`, win ? `Còn ${g.hearts} ❤️${g.drop ? ' · rơi ra 1 🎁 rương!' : ''}` : 'Các từ trả lời sai đã vào phần Ôn tập. Thử lại nhé!', win ? 1 : 0);
      }
      const q = g.q;
      el.innerHTML = `<div class="boss"><div class="bem ${g.log === 'hit' ? 'hit' : ''}">${g.em}</div><div class="grow"><div style="font-weight:700">${g.name}</div>
        <div class="hpbar"><i style="width:${(g.hp / g.max) * 100}%"></i></div><div class="muted small">${g.hp}/${g.max} HP</div></div></div>
      <div class="row" style="margin:8px 0"><span>${'❤️'.repeat(g.hearts)}${'🤍'.repeat(Math.max(0, h0 - g.hearts))}</span><span class="grow"></span><span class="tag yellow">Combo x${g.combo}</span></div>
      <div class="card flash" style="min-height:120px;cursor:default"><div class="muted small">${q.dir ? 'Nghĩa của' : 'Từ tiếng Anh nào nghĩa là'}</div><div class="front" style="font-size:1.35rem">${esc(q.dir ? q.c.front : q.c.back)} ${q.dir ? spk(q.c.front) : ''}</div>${g.dmg ? `<div class="dmg">${g.dmg}</div>` : ''}</div>
      <div class="opts">${q.opts.map((o, k) => { const cls = g.ans == null ? '' : o === q.c ? 'right' : k === g.ans ? 'wrong' : ''; const gone = g.elim.includes(k) && g.ans == null; return `<button class="btn opt ${cls}" data-k="${k}" ${gone || g.ans != null ? 'disabled' : ''} style="${gone ? 'opacity:.25' : ''}">${esc(q.dir ? o.back : o.front)}</button>`; }).join('')}</div>
      <div class="row" style="margin-top:10px">${g.ans == null ? `<button class="btn grow" id="hint" ${g.inv.hint ? '' : 'disabled'}>💡 Gợi ý (${g.inv.hint})</button><button class="btn grow" id="heal" ${g.inv.heart && g.hearts < h0 ? '' : 'disabled'}>❤️ Hồi máu (${g.inv.heart})</button>` : '<button class="btn primary grow" id="nx">Tiếp</button>'}</div>`;
      el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
        g.ans = +b.dataset.k; speak(q.c.front);
        if (q.opts[g.ans] === q.c) { g.combo++; const crit = Math.random() < 0.15; const d = (14 + 3 * Math.min(g.combo, 6)) * (crit ? 2 : 1); g.hp = Math.max(0, g.hp - d); g.dmg = `${crit ? 'CHÍ MẠNG! ' : ''}-${d}`; g.log = 'hit'; }
        else { g.combo = 0; g.hearts--; g.lost++; g.dmg = ''; g.log = ''; markWeak(q.c); }
        g.render(el);
      });
      $('#hint') && ($('#hint').onclick = async () => { if (!(await useItem('hint'))) return; g.inv.hint--; g.elim = shuffle(q.opts.map((o, k) => k).filter((k) => q.opts[k] !== q.c)).slice(0, 2); g.render(el); });
      $('#heal') && ($('#heal').onclick = async () => { if (!(await useItem('heart'))) return; g.inv.heart--; g.hearts++; g.render(el); });
      $('#nx') && ($('#nx').onclick = () => { g.q = mcq(pool, weightedPick(pool, 1)[0]); g.ans = null; g.elim = []; g.dmg = ''; g.log = ''; g.render(el); });
    };
    return g;
  },
});

/* ---------------- Tháp thử thách ---------------- */
// Mỗi tầng 1 quái: đủ số câu đúng là qua tầng. 3 tim mỗi lượt leo; hết tim thì lần sau leo lại từ mốc gần nhất.
// Thưởng CHỈ khi lên tầng chưa từng qua (không cày lại tầng cũ). Câu sai đưa từ về phần Ôn tập.
const TOWER = {
  hearts: 3, checkpoint: 5, hits: 3, bossHits: 6, bossEvery: 10,
  mobs: [ // [từ tầng, các con quái] — hình trong assets/monsters
    [1, ['kd-slime', 'slime', 'kd-bat']],
    [5, ['kd-spider', 'kd-crab', 'goblin', 'bat']],
    [11, ['kd-ghost', 'skeleton', 'kd-cultist']],
  ],
  bosses: ['kd-mimic', 'kd-ogre', 'boss-dragon'],
};
let monsterInfo = null;
async function monsters() {
  if (monsterInfo) return monsterInfo;
  try { const m = await (await fetch('./assets/monsters/index.json')).json(); monsterInfo = Object.fromEntries(m.items.map((x) => [x.id, x])); }
  catch { monsterInfo = {}; }
  return monsterInfo;
}
const towerStart = (best) => Math.floor(best / TOWER.checkpoint) * TOWER.checkpoint + 1; // mốc gần nhất đã đạt
function towerMob(f, info) {
  const boss = f % TOWER.bossEvery === 0;
  const ids = boss ? TOWER.bosses : TOWER.mobs.filter(([from]) => f >= from).pop()[1];
  const id = ids[(boss ? f / TOWER.bossEvery - 1 : f * 7) % ids.length];
  const x = info[id] || { id, file: `monsters/${id}.svg`, en: id, name: id };
  const hp = boss ? TOWER.bossHits : TOWER.hits;
  return { id, file: x.file, en: x.en || id, name: x.name || id, boss, hp, max: hp };
}
function towerQ(g) {
  const f = g.floor; const kinds = ['mean'];
  if (f > 10) kinds.push('word');
  if (f > 20 && 'speechSynthesis' in window) kinds.push('listen');
  if (f > 20 && g.gpool.length >= 4) kinds.push('gram');
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const pool = kind === 'gram' ? g.gpool : g.pool;
  const c = weightedPick(pool, 1)[0];
  const others = shuffle(pool.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back) && norm(x.front) !== norm(c.front))).slice(0, 3);
  return { kind, c, opts: shuffle([c, ...others]) };
}
Object.assign(GAMES, {
  tower(pool) {
    const g = { pool, gpool: null, phase: 'intro', floor: 1, best: 0, hearts: TOWER.hearts, combo: 0, mob: null, q: null, ans: null, gained: { gold: 0, gems: 0, chest: 0, floors: 0, bosses: 0 }, busy: false };
    const clearFloor = async () => {
      const f = g.floor; const isNew = f > g.best;
      if (isNew) {
        g.best = f; g.gained.floors++;
        await updateMeta('tower', (t) => { t.best = Math.max(t.best || 0, f); t.runs = t.runs || 0; }, {});
        const gold = 4 + Math.ceil(f / 3); g.gained.gold += gold;
        if (g.mob.boss) { g.gained.bosses++; g.gained.gems++; g.gained.chest++; await grant({ sk: 'voc', exp: 10 + Math.ceil(f / 2), gold: 40 + 2 * f + gold, gems: 1, chest: 1 }, `👑 Hạ boss tầng ${f}`, { em: '👑', title: 'HẠ BOSS' }); await bump('boss'); await tally('boss'); }
        else { await earn(gold); await award('voc', 4, `Qua tầng ${f}`); }
      } else toast(`Qua tầng ${f} (đã qua trước đây, không có thưởng)`);
      g.floor++; g.mob = towerMob(g.floor, g.info); g.q = towerQ(g);
    };
    const endRun = async () => {
      g.phase = 'over';
      await updateMeta('tower', (t) => { t.runs = (t.runs || 0) + 1; t.last = dstr(); }, {});
      if (g.gained.floors) { await tally('games'); await bump('games'); }
    };
    g.render = async (el) => {
      if (!g.info) {
        g.info = await monsters(); g.gpool = (await all('cards')).filter((c) => c.type === 'grammar' && c.back);
        g.best = (await getMeta('tower', {})).best || 0;
      }
      // Sân khấu: tường gạch + 2 đèn + cờ, nền đổi màu theo nhóm tầng, viền đỏ khi gặp boss
      const tier = g.floor > 20 ? 3 : g.floor > 10 ? 2 : 1;
      const stage = (inner, cls = '') => `<div class="tw-stage t${tier} ${cls}"><div class="tw-wall"></div>
        <span class="tw-torch l"><img src="./assets/decorations/lantern.svg" alt=""></span><span class="tw-torch r"><img src="./assets/decorations/lantern.svg" alt=""></span>
        <img class="tw-banner" src="./assets/decorations/banner.svg" alt=""><i class="tw-mote m1"></i><i class="tw-mote m2"></i><i class="tw-mote m3"></i>${inner}<div class="tw-vig"></div></div>`;
      const unit = (img, cls = '') => `<div class="tw-unit ${cls}">${img}<i class="tw-shadow"></i></div>`;
      const hero = (cls = '') => unit(`<img class="tw-hero" src="./assets/characters/kd-knight.png" alt="">`, `me ${cls}`);
      if (g.phase === 'intro') {
        const start = towerStart(g.best);
        el.innerHTML = stage(`<div class="tw-floor">🗼 Tầng ${start}</div>${hero()}${unit(`<img class="tw-mob door" src="./assets/map-tiles/kd-door.png" alt="">`, 'foe')}`) + `
          <div class="card"><div style="font-weight:700;font-size:1.1rem">🗼 Tháp thử thách</div>
          <p class="small" style="margin:6px 0">Tầng cao nhất đã qua: <b>${g.best}</b>. Lượt này bắt đầu từ tầng <b>${start}</b>.</p>
          <ul class="small muted" style="margin:0;padding-left:18px">
            <li>Mỗi tầng một con quái: ${TOWER.hits} câu đúng là hạ. Tầng ${TOWER.bossEvery}, ${TOWER.bossEvery * 2}… là boss (${TOWER.bossHits} câu).</li>
            <li>Bạn có ${TOWER.hearts} ❤️. Sai mất 1 tim, từ sai quay về phần Ôn tập.</li>
            <li>Tầng 11+ hỏi ngược (cho nghĩa, chọn từ); tầng 21+ thêm câu nghe và ngữ pháp.</li>
            <li>Chỉ tầng mới có thưởng. Mốc lưu cứ ${TOWER.checkpoint} tầng.</li></ul></div>
          <button class="btn primary block" id="go">Bắt đầu leo</button>`;
        $('#go').onclick = () => { g.floor = start; g.mob = towerMob(g.floor, g.info); g.q = towerQ(g); g.phase = 'fight'; g.fx = 'enter'; g.render(el); };
        return;
      }
      if (g.phase === 'over') {
        const r = g.gained;
        el.innerHTML = stage(`<div class="tw-floor">Tầng ${g.floor}</div>${hero('down')}${unit(`<img class="tw-mob ${g.mob.boss ? 'boss' : ''}" src="./assets/${esc(g.mob.file)}" alt="">`, 'foe')}`, 'over') + `
          <div class="hero center" style="padding:18px 12px"><div style="font-size:1.2rem;font-weight:700">Dừng ở tầng ${g.floor}</div>
          <p class="muted small">Tầng cao nhất: ${g.best}. Lần sau bắt đầu từ tầng ${towerStart(g.best)}.</p>
          <div class="rwline">${r.floors ? `${r.floors} tầng mới · +${r.gold} 🪙${r.gems ? ` · +${r.gems} 💎` : ''}${r.chest ? ` · +${r.chest} 🎁` : ''}` : 'Chưa lên tầng mới nên chưa có thưởng'}</div>
          <div class="row"><button class="btn grow" id="again">Leo lại</button><button class="btn grow" id="back">Trò khác</button></div></div>
          <p class="muted small">Các từ trả lời sai đã vào phần Ôn tập hôm nay.</p>`;
        $('#again').onclick = () => { Object.assign(g, { phase: 'intro', hearts: TOWER.hearts, combo: 0, ans: null, gained: { gold: 0, gems: 0, chest: 0, floors: 0, bosses: 0 } }); g.render(el); };
        $('#back').onclick = () => go('games');
        return;
      }
      const { mob, q } = g; const listen = q.kind === 'listen';
      const prompt = { mean: ['Nghĩa của', q.c.front], word: ['Từ tiếng Anh nào nghĩa là', q.c.back], listen: ['Nghe rồi chọn từ đúng', '🔊'], gram: ['Chọn đáp án đúng', q.c.front] }[q.kind];
      const optText = (o) => (q.kind === 'mean' || q.kind === 'gram' ? o.back : o.front);
      // Hiệu ứng của lượt vừa trả lời: g.fx = 'hit' | 'kill' | 'miss' | 'enter' (chỉ chạy một lần rồi xoá)
      const fx = g.fx; g.fx = null;
      const nextCp = Math.ceil((g.floor + 1) / TOWER.checkpoint) * TOWER.checkpoint;
      const coins = fx === 'kill' && g.floor > g.best ? [1, 2, 3, 4, 5].map((k) => `<img class="tw-coin c${k}" src="./assets/items/kd-coin.png" alt="">`).join('') : '';
      const pips = Array.from({ length: mob.max }, (_, k) => `<i class="${k < mob.hp ? 'on' : ''}"></i>`).join('');
      el.innerHTML = stage(`<div class="tw-floor">Tầng ${g.floor}</div><div class="tw-cp">🚩 ${nextCp}</div>${mob.boss ? '<div class="tw-bosstag">BOSS</div>' : ''}
          ${hero(fx === 'hit' || fx === 'kill' ? 'atk' : fx === 'miss' ? 'hurt' : '')}
          <div class="tw-foe ${fx === 'enter' ? 'enter' : ''}">
            <div class="tw-name" data-say="${esc(mob.en)}">${esc(mob.en)} <span>${esc(mob.name)}</span></div>
            <div class="tw-hp ${mob.boss ? 'boss' : ''}">${pips}</div>
            ${unit(`<img class="tw-mob ${mob.boss ? 'boss' : ''}" src="./assets/${esc(mob.file)}" alt="${esc(mob.name)}">`, `foe ${fx === 'hit' ? 'hit' : fx === 'kill' ? 'die' : fx === 'miss' ? 'lunge' : ''}`)}
            ${fx === 'hit' || fx === 'kill' ? `<i class="tw-slash"></i><b class="tw-dmg">${g.combo >= 3 ? 'Combo!' : '−1'}</b>` : ''}${fx === 'kill' ? '<b class="tw-dmg ko">Hạ gục!</b>' : ''}${coins}
          </div>${fx === 'miss' ? '<b class="tw-dmg bad">−❤️</b>' : ''}`, `${mob.boss ? 'boss' : ''} ${fx === 'miss' ? 'shake' : ''}`) + `
        <div class="row small" style="margin:8px 0"><span class="tw-hearts">${'❤️'.repeat(g.hearts)}${fx === 'miss' ? '<span class="lost">💔</span>' : ''}${'🤍'.repeat(Math.max(0, TOWER.hearts - g.hearts - (fx === 'miss' ? 1 : 0)))}</span><span class="grow"></span><span class="muted">Cao nhất: ${g.best}</span>${g.combo > 1 ? `<span class="tag yellow">Combo x${g.combo}</span>` : ''}</div>
        <div class="card flash" style="min-height:96px;cursor:default"><div class="muted small">${prompt[0]}</div>
          <div class="front" style="font-size:${q.kind === 'gram' ? '1.05' : '1.3'}rem">${listen ? `<button class="btn" id="play">🔊 Nghe lại</button>` : `${esc(prompt[1])} ${q.kind === 'mean' ? spk(q.c.front) : ''}`}</div></div>
        <div class="opts">${q.opts.map((o, k) => { const cls = g.ans == null ? '' : o === q.c ? 'right' : k === g.ans ? 'wrong' : ''; return `<button class="btn opt ${cls}" data-k="${k}" ${g.ans != null ? 'disabled' : ''}>${esc(optText(o))}</button>`; }).join('')}</div>
        ${g.ans != null ? '<button class="btn primary block" id="nx" style="margin-top:10px">Tiếp</button>' : ''}`;
      if (listen) { $('#play').onclick = () => speak(q.c.front); if (g.ans == null && !q.played) { q.played = true; setTimeout(() => speak(q.c.front), 250); } }
      el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
        if (g.ans != null) return; g.ans = +b.dataset.k;
        if (q.opts[g.ans] === q.c) { g.combo++; mob.hp = Math.max(0, mob.hp - 1); g.fx = mob.hp ? 'hit' : 'kill'; if (!listen) speak(q.c.front); }
        else { g.combo = 0; g.hearts--; g.fx = 'miss'; markWeak(q.c); }
        g.render(el);
      });
      $('#nx') && ($('#nx').onclick = async () => {
        if (g.busy) return; g.busy = true;
        try {
          g.ans = null;
          if (g.hearts <= 0) await endRun();
          else if (mob.hp <= 0) { await clearFloor(); g.fx = 'enter'; }
          else g.q = towerQ(g);
        } finally { g.busy = false; }
        if (game === g) g.render(el);
      });
    };
    return g;
  },
});

async function viewPractice(el) {
  const texts = (await all('texts')).filter((t) => t.kind === 'reading' || t.kind === 'listening');
  const pack = [...(await textPack('reading')), ...(await textPack('listening'))].map((p) => withProgress(p, texts.find((x) => x.id === p.id)));
  if (state.sub) { const t = pack.find((x) => x.id === state.sub) || texts.find((x) => x.id === state.sub); if (t) return viewText(el, t, (await all('cards')).filter((c) => c.type !== 'grammar')); }
  const kind = (await getMeta('practiceKind', 'listening'));
  const packIds = new Set(pack.map((p) => p.id));
  const list = texts.filter((t) => t.kind === kind && !packIds.has(t.id));
  const row = (t) => `<div class="link-row" data-open="${esc(t.id)}" data-title="${esc(t.title)}"><span class="em">${t.pack ? (t.em || '📄') : kind === 'reading' ? '📄' : '🎙️'}</span><div class="grow"><div class="t">${esc(t.title)}</div><div class="muted small">${t.pack ? `${t.level} · ${t.questions.length} câu · ${t.min || 8} phút` : esc(t.lesson) + ` · ${t.questions.length} câu hỏi`}${t.best != null ? ` · Tốt nhất ${t.best}/${t.questions.length}` : ''}</div></div>${t.best != null ? '<span class="tag green">✓</span>' : '<span class="muted">›</span>'}</div>`;
  const packHTML = !PACK_NAME[kind] ? '' : ['A2', 'B1', 'B2'].map((lv) => {
    const ps = pack.filter((p) => p.kind === kind && p.level === lv); if (!ps.length) return ''; const dn = ps.filter((p) => p.best != null).length;
    return `<div class="section">📚 ${PACK_NAME[kind]} ${lv} <span class="muted small">· ${dn}/${ps.length} bài</span></div><div class="list" style="border-top:0">${ps.map(row).join('')}</div>`;
  }).join('');
  const chips = `<div class="chips pr-skills">${[['listening', '🎧 Nghe'], ['reading', '📖 Đọc'], ['pron', '🗣️ Phát âm'], ['ipa', '🔤 IPA'], ['speak', '💬 Nói'], ['write', '✍️ Viết']].map(([k, l]) => `<button class="chip ${kind === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>`;
  const sub = { pron: viewPron, ipa: viewIPA, speak: viewSpeak, write: viewWrite }[kind];
  if (sub) {
    el.innerHTML = chips + '<div id="pz"></div>';
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { window.speechSynthesis?.cancel(); SPK3D?.unmountSpeakAvatar?.(); state.spOpen = false; state.bcOpen = false; resetBoostCam12(); resetSpeakPath(); await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
    const ch = el.querySelector('.chip.on'); ch?.scrollIntoView({ inline: 'center', block: 'nearest' });
    return sub($('#pz'));
  }
  if (kind === 'reading' && state.mlOpen) { // 📖 Đọc từ gốc: 8 chặng theo dạng câu hỏi (js/read-path.js · Phase 29A)
    el.innerHTML = chips + '<div id="mlx"></div>';
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { state.mlOpen = false; state.bcOpen = false; resetReadPath(); resetBoostCam12(); await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
    return viewReadPath($('#mlx'), {
      onBack: () => { state.mlOpen = false; resetReadPath(); viewPractice(el); },
      // Chỉ gọi khi người học làm xong cả màn hoặc nộp bài thi chặng. Lần đầu thưởng đủ, làm lại thưởng nhỏ.
      onComplete: async ({ title, exp, gold }) => {
        await bump('reading');
        await tally('games');
        await earn(gold);
        await award('rea', exp, title);
        return `+${gold} 🪙 · +${exp} EXP Đọc`;
      },
    });
  }
  if (kind === 'reading' && state.bcOpen) { // 📘 Boost Your Vocabulary · CAM 12 (js/boost-cam12.js · v3.23.0)
    el.innerHTML = chips + '<div id="bcx"></div>';
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { state.bcOpen = false; resetBoostCam12(); await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
    return viewBoostCam12($('#bcx'), {
      onBack: () => { state.bcOpen = false; resetBoostCam12(); viewPractice(el); },
      onComplete: async ({ skill, title, exp, gold }) => {
        if (skill === 'rea') await bump('reading');
        await tally('games');
        if (gold > 0) await earn(gold);
        const sk = skill === 'voc' ? 'voc' : skill === 'wri' ? 'wri' : 'rea';
        const skName = sk === 'voc' ? 'Từ vựng' : sk === 'wri' ? 'Viết' : 'Đọc';
        await award(sk, exp, title);
        return `+${gold} 🪙 · +${exp} EXP ${skName}`;
      },
    });
  }
  if (kind === 'listening' && state.lpOpen) { // 🎧 Nghe từ gốc: 7 chặng Listening theo dạng câu hỏi (js/listen-path.js · Phase 30A)
    el.innerHTML = chips + '<div id="lpx"></div>';
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { state.lpOpen = false; resetListenPath(); await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
    return viewListenPath($('#lpx'), {
      onBack: () => { state.lpOpen = false; resetListenPath(); viewPractice(el); },
      // Chỉ gọi khi người học làm xong cả màn hoặc nộp bài thi. Nghe lại, hiện lời, tra từ không cộng gì.
      onComplete: async ({ title, exp, gold }) => {
        await bump('listening');
        await tally('games');
        await earn(gold);
        await award('lis', exp, title);
        return `+${gold} 🪙 · +${exp} EXP Nghe`;
      },
    });
  }
  const mlCard = kind === 'listening' ? `<button class="ml-entry" id="lpEntry"><span class="ml-entry-em">🎧</span><span class="grow"><b>Nghe từ gốc</b><span class="muted small">Học lần lượt 7 dạng câu hỏi Listening qua bài nghe ngắn · có lời bài để xem lại</span></span><span class="muted">›</span></button>` : kind !== 'reading' ? '' : `<button class="ml-entry" id="mlEntry"><span class="ml-entry-em">📖</span><span class="grow"><b>Đọc từ gốc</b><span class="muted small">Học lần lượt 8 dạng câu hỏi Reading qua bài tập nhỏ · có tra từ khi đọc</span></span><span class="muted">›</span></button><button class="ml-entry" id="bcEntry"><span class="ml-entry-em">📘</span><span class="grow"><b>Boost CAM 12</b><span class="muted small">4 Test · 12 bài đọc toàn văn · 450 từ học thuật · 120 câu Reading &amp; mẫu câu</span></span><span class="muted">›</span></button>`;
  el.innerHTML = `${chips}${mlCard}${packHTML}${packHTML && list.length ? '<div class="section">📥 Bài của bạn</div>' : ''}
  ${list.length ? '<div class="list" style="border-top:0">' + list.map(row).join('') + '</div>'
      : packHTML ? '' : `<div class="callout"><div class="ci">📭</div><div class="grow small">Chưa có bài ${kind === 'reading' ? 'đọc' : 'nghe'}. Gửi ảnh bài học cho Claude để nhận bài nhập vào đây.</div></div>`}
  ${kind === 'listening' ? '<p class="muted small" style="margin-top:14px">Bài nghe dùng giọng đọc có sẵn trên máy (giọng Anh). Nếu bài có đường link âm thanh thật, app sẽ phát âm thanh đó.</p>' : ''}`;
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { await setMeta('practiceKind', b.dataset.k); viewPractice(el); });
  $('#mlEntry') && ($('#mlEntry').onclick = () => { haptic(8); state.mlOpen = true; viewPractice(el); });
  $('#bcEntry') && ($('#bcEntry').onclick = () => { haptic(8); state.bcOpen = true; viewPractice(el); });
  $('#lpEntry') && ($('#lpEntry').onclick = () => { haptic(8); state.lpOpen = true; viewPractice(el); });
  el.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => go('practice', b.dataset.open, b.dataset.title));
}
function answerIndex(q) { if (typeof q.answer === 'number') return q.answer; if (q.options) { const i = q.options.findIndex((o) => norm(o) === norm(q.answer)); if (i >= 0) return i; const L = String(q.answer).trim().toUpperCase(); if (/^[A-H]$/.test(L)) return L.charCodeAt(0) - 65; } return -1; }
// Tô sáng từ đã có trong kho khi xuất hiện trong bài nghe/đọc
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function highlight(text, cards, found) {
  const ranges = [];
  for (const c of [...cards].sort((a, b) => b.front.length - a.front.length)) {
    const words = norm(c.front).split(' ').filter(Boolean); if (!words.length) continue;
    const re = new RegExp('\\b' + words.map((w) => reEsc(w.length > 3 ? w.slice(0, -1) : w) + "[\\w']{0,4}").join('\\s+') + '\\b', 'gi');
    let m; while ((m = re.exec(text))) { const s = m.index, e = s + m[0].length; if (!ranges.some((r) => s < r.e && e > r.s)) { ranges.push({ s, e, c }); found?.add(c); } }
  }
  ranges.sort((a, b) => a.s - b.s); let out = '', p = 0;
  for (const r of ranges) { out += esc(text.slice(p, r.s)) + `<mark class="w" data-id="${esc(r.c.id)}">${esc(text.slice(r.s, r.e))}</mark>`; p = r.e; }
  return out + esc(text.slice(p));
}
function viewText(el, t, cards = []) {
  const listening = t.kind === 'listening';
  const st = { picks: {}, submitted: false, showText: !listening, rate: S.rate };
  const draw = () => {
    let score = 0;
    const qs = t.questions.map((q, i) => {
      const ai = answerIndex(q); const pick = st.picks[i];
      const ok = q.options ? pick === ai : [q.answer, ...(q.accept || [])].some((a) => norm(pick) === norm(a));
      if (st.submitted && ok) score++;
      return `<div class="q">${q.type && Q_TYPE[q.type] && q.type !== t.questions[i - 1]?.type ? `<div class="qtype">${Q_TYPE[q.type]}${q.note ? ` · ${esc(q.note)}` : ''}</div>` : ''}<div><b>${i + 1}.</b> ${esc(q.q || q.question)}</div>
      ${q.options ? `<div class="opts${q.options.every((o) => String(o).length <= 9) ? ' inline' : ''}">${q.options.map((o, k) => {
        const cls = !st.submitted ? (pick === k ? 'sel' : '') : k === ai ? 'right' : pick === k ? 'wrong' : '';
        return `<button class="btn opt ${cls}" data-q="${i}" data-o="${k}" ${st.submitted ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>`
          : `${q.type === 'dict' ? `<button class="btn" data-dict="${i}" style="margin:6px 0;min-height:32px;padding:2px 12px">▶ Nghe câu</button>` : ''}<input type="text" data-q="${i}" value="${esc(pick || '')}" ${st.submitted ? 'disabled' : ''} placeholder="${q.type === 'dict' ? 'Gõ lại câu bạn nghe được' : 'Câu trả lời'}" autocomplete="off" autocapitalize="off" spellcheck="false">${st.submitted && !ok ? `<div class="small" style="color:var(--red)">Đáp án: ${esc(q.answer)}</div>` : ''}`}
      ${st.submitted && q.explain ? `<div class="explain">${esc(q.explain)}</div>` : ''}</div>`;
    }).join('');
    st.score = score;
    el.innerHTML = `<div class="card"><h2>${esc(t.title)}</h2><div class="muted small">${esc(t.lesson)}${t.pack ? ` · ${t.questions.length} câu · khoảng ${t.min || 8} phút` : ''}</div>${t.tip && !st.submitted ? `<div class="note" style="margin-top:10px">💡 ${esc(t.tip)}</div>` : ''}
      ${listening ? (t.audio ? `<audio controls src="${esc(t.audio)}" style="width:100%;margin-top:10px"></audio>`
        : `<div class="row" style="margin-top:10px"><button class="btn primary" id="play">▶ Nghe</button><button class="btn" id="stop">⏹</button>
          <select id="rate" style="width:auto">${[0.7, 0.8, 0.9, 1, 1.1].map((r) => `<option ${r === st.rate ? 'selected' : ''} value="${r}">${r}×</option>`).join('')}</select></div>`)
        + `<button class="btn block" style="margin-top:8px" id="tog">${st.showText ? 'Ẩn lời bài nghe' : 'Hiện lời bài nghe (nghe trước, xem sau)'}</button>` : ''}
      ${st.showText ? (() => { const found = new Set(); const html = t.text.split(/\n\s*\n|\n/).map((p, k) => { const m = t.speakers && p.match(/^([A-Z][\w .'-]{0,24}):\s+(.*)$/); return `<p>${t.lettered ? `<b class="plet">${String.fromCharCode(65 + k)}</b> ` : ''}${m ? `<b class="who">${esc(m[1])}:</b> ${highlight(m[2], cards, found)}` : highlight(p, cards, found)}</p>`; }).join(''); return `<div class="passage" style="margin-top:12px">${html}</div>${found.size ? `<div class="note"><b>${found.size} từ của bạn trong bài</b> (chạm từ tô sáng để xem nghĩa): ${[...found].map((c) => `<span class="tag blue">${esc(c.front)}</span>`).join(' ')}</div>` : ''}`; })() : ''}</div>
    <div class="card"><h2>Câu hỏi</h2>${qs || '<p class="muted">Bài này chưa có câu hỏi.</p>'}
      ${st.submitted ? `<p style="font-weight:700">Kết quả: ${score}/${t.questions.length}</p><button class="btn block" id="redo">Làm lại</button>${st.nx ? `<div style="margin-top:12px">${nextCard(st.nx)}</div>` : ''}`
        : t.questions.length ? '<button class="btn primary block" style="margin-top:10px" id="submit">Nộp bài</button>' : ''}</div>`;
    el.querySelectorAll('mark.w').forEach((m) => m.onclick = () => { const c = cards.find((x) => x.id === m.dataset.id); if (c) { toast(`${c.front} — ${c.back}`, 3500); speak(c.front); } });
    st.nx && bindNext(el, st.nx);
    $('#play') && ($('#play').onclick = () => (t.speakers ? speakDialog(dialogLines(t), st.rate) : speak(t.text, st.rate)));
    el.querySelectorAll('[data-dict]').forEach((b) => b.onclick = () => speak(t.questions[+b.dataset.dict].answer, st.rate));
    $('#stop') && ($('#stop').onclick = () => window.speechSynthesis?.cancel());
    $('#rate') && ($('#rate').onchange = (e) => { st.rate = +e.target.value; });
    $('#tog') && ($('#tog').onclick = () => { st.showText = !st.showText; draw(); });
    el.querySelectorAll('button[data-o]').forEach((b) => b.onclick = () => { st.picks[b.dataset.q] = +b.dataset.o; draw(); });
    el.querySelectorAll('input[data-q]').forEach((inp) => inp.oninput = () => { st.picks[inp.dataset.q] = inp.value; });
    $('#submit') && ($('#submit').onclick = async () => {
      if (st.submitted) return; st.submitted = true; st.showText = true; draw();
      const s = st.score; const cur = (await get('texts', t.id)) || t;
      const firstToday = cur.rewardDay !== dstr(); // mỗi bài chỉ được thưởng một lần mỗi ngày
      const paid = firstToday && s > 0;
      await put('texts', { ...cur, best: Math.max(cur.best ?? 0, s), lastScore: s, lastDone: Date.now(), ...(paid ? { rewardDay: dstr() } : {}) });
      if (paid) { await bump(t.kind); await award(listening ? 'lis' : 'rea', 4 * s, listening ? 'Xong bài nghe' : 'Xong bài đọc'); }
      else toast(s > 0 ? 'Bài này đã tính hôm nay. Làm lại để luyện, không cộng thêm EXP.' : 'Chưa có câu đúng nên chưa có thưởng. Đọc lại đoạn văn rồi thử lại nhé.', 3200);
      st.nx = await nextStep(); draw();
    });
    $('#redo') && ($('#redo').onclick = () => { st.picks = {}; st.submitted = false; st.nx = null; st.showText = !listening; draw(); });
  };
  draw();
}

/* ---------------- Nhân vật: EXP, cấp độ, chỉ số ---------------- */
const blankSt = () => Object.fromEntries(STATS.map((k) => [k, 0]));
let RANK = { tier: 0, st: blankSt(), promo: {} }; // bản đệm để vẽ và tính vàng đồng bộ; nguồn thật là meta.rank
let PLACEMENT_CACHE = null; // Phase 22.2: hiển thị Band ước tính cạnh Bậc nhân vật
const goldMul = () => 1 + 0.1 * (RANK.tier || 0);
const statFull = (r = RANK) => STATS.every((k) => (r.st?.[k] || 0) >= 100);
const statAvg = (r = RANK) => STATS.reduce((a, k) => a + Math.min(100, r.st?.[k] || 0), 0) / STATS.length;
const statLow = (r = RANK) => [...STATS].sort((a, b) => (r.st?.[a] || 0) - (r.st?.[b] || 0))[0];
const promoLocked = (r = RANK) => r.promo?.failDay === dstr(); // trượt thì mai mới thi lại
async function loadRank() { // chưa có meta.rank: tạo bậc 0, chỉ số khởi đầu từ EXP đã có (không xoá EXP)
  if (!(await getMeta('rank', null))) {
    const xp = (await getMeta('hero', {})).xp || {};
    await updateMeta('rank', (r) => r || { tier: 0, st: Object.fromEntries(STATS.map((k) => [k, Math.min(100, (xp[k] || 0) / STAT_COST[0])])), promo: {} }, null);
  }
  const r = await getMeta('rank'); RANK = { ...r, st: { ...blankSt(), ...r.st }, promo: r.promo || {} };
  // Phase 22.1: người đã làm Kiểm tra đầu vào trước v1.69 → đặt bậc bù 1 lần (chỉ nâng, không hạ)
  const plPrev = await getMeta('placement', null);
  if (plPrev?.overall != null && !RANK.seededFrom && tierForBand(plPrev.overall) > (RANK.tier || 0)) {
    let info = null;
    const rs = await updateMeta('rank', (cur) => { const res = seedRankFromPlacement(cur, plPrev, dstr()); info = res; return res.rank; }, null);
    RANK = { ...rs, st: { ...blankSt(), ...rs.st }, promo: rs.promo || {} };
    if (info?.seeded) setTimeout(() => showSeedUp(info.fromTier, info.toTier, plPrev.overall), 1800);
  }
  return RANK;
}
const tierOf = () => RANK.tier || 0;
const titleOf = (g = 'male') => tierTitle(tierOf(), g);
async function hero() {
  const h = await getMeta('hero', {});
  const gender = h.gender === 'female' ? 'female' : 'male';
  const profile = HERO_PROFILES[h.profile] ? h.profile : 'warrior';
  const defName = gender === 'female' ? 'Linh' : 'Lin';
  return { name: defName, motto: '', xp: {}, ...h, name: (h.name || defName).trim() || defName, gender, profile, motto: String(h.motto || '').trim(), xp: { ...(h.xp || {}) } };
}
async function saveHeroProfile({ name, gender, profile, motto }) {
  const g = gender === 'female' ? 'female' : 'male';
  const p = HERO_PROFILES[profile] ? profile : 'warrior';
  const cleanName = String(name || '').trim().slice(0, 24) || (g === 'female' ? 'Linh' : 'Lin');
  const cleanMotto = String(motto || '').trim().slice(0, 60);
  await updateMeta('hero', (x) => { x.name = cleanName; x.gender = g; x.profile = p; x.motto = cleanMotto; }, {});
  await setMeta('profileDone', true);
  // Đồng bộ lớp nhân vật 3D mặc định theo profile đã chọn
  const cls3d = HERO_PROFILES[p].cls3d;
  await updateMeta('w3d', (w) => { w.cls = cls3d; }, {});
  await updateMeta('rpg', (r) => { r.heroCls = cls3d; }, {});
}
const totalXP = (h) => Object.values(h.xp).reduce((a, b) => a + b, 0);
const pts = (x) => (x >= 10 ? Math.floor(x) : Math.floor(x * 10) / 10);
let PENDING_TEST = false;
let lockWarnAt = 0;
function warnRewardLocked() {
  if (Date.now() - lockWarnAt > 5000) { lockWarnAt = Date.now(); toast('🚨 Làm bài kiểm tra trí nhớ trước để mở lại thưởng!', 3000); }
}
async function award(skill, n, why = '') {
  if (!n) return;
  if (PENDING_TEST) { warnRewardLocked(); return; }
  if (await boostOn()) n = Math.round(n * 1.5);
  await updateMeta('hero', (x) => { x.xp = { ...(x.xp || {}) }; x.xp[skill] = (x.xp[skill] || 0) + n; delete x.gates; delete x.mockBest; }, {});
  let before = 0, after = 0;
  const r = await updateMeta('rank', (r) => {
    r.st = { ...blankSt(), ...r.st }; before = r.st[skill];
    if ((r.tier || 0) < TOP) r.st[skill] = Math.min(100, before + n / STAT_COST[r.tier || 0]);
    after = r.st[skill];
  }, { tier: 0, st: blankSt(), promo: {} });
  RANK = { ...r, promo: r.promo || {} };
  const S = SKILLS[skill];
  if (before < 100 && after >= 100) {
    if (statFull(r)) celebrate({
      kind: 'evo', key: 'ready', title: 'ĐỦ CHỈ SỐ!', icon: '<div class="cem">⚔️</div>', head: `Sẵn sàng thi lên Bậc ${r.tier + 1}`,
      body: `<p class="small" style="margin:6px 0">Cả 7 chỉ số đã đạt 100. Vào Lộ trình → <b>Thử thách thăng bậc</b> để lên Band ${fb(TIERS[r.tier + 1].band)}.</p>`, btn: 'Xem thử thách', onclose: () => go('today', 'road', 'Lộ trình')
    });
    else toast(`${S.em} ${S.name} đầy 100! Còn ${STATS.filter((k) => r.st[k] < 100).length} chỉ số nữa`, 3000);
  } else if (why) toast(`${why} · +${n} EXP · ${S.em} +${pts(after - before)}`, 2600);
}
// Giới thiệu hành trình 11 bậc một lần cho người đã có EXP
async function rankIntro() {
  if (await getMeta('rankSys', 0) >= 3) return; await setMeta('rankSys', 3);
  const h = await hero(); if (!totalXP(h)) return;
  celebrate({
    kind: 'info', title: 'HÀNH TRÌNH 11 BẬC', icon: bandBadge(TIERS[RANK.tier].band), head: `Bậc ${RANK.tier} · ${TIERS[RANK.tier].name}`,
    body: `<p class="small" style="margin:6px 0">11 bậc từ <b>Tân binh (Band 0)</b> tới <b>God (Band 8.5)</b>. Mỗi bậc phải đưa cả 7 chỉ số lên 100 (làm bài kỹ năng nào tăng chỉ số đó), rồi vượt <b>Thử thách thăng bậc</b> có giờ, khó dần như IELTS.</p>${statChips(RANK)}<p class="muted small" style="margin:6px 0 0">Chỉ số trên được tính từ những bài bạn đã làm.</p>`, btn: 'Đã hiểu', confetti: false
  });
}
function heroArt(h, size = 200, i = tierOf()) {
  const g = h?.gender === 'female' ? 'female' : 'male';
  const alt = tierTitle(i, g);
  return `<img class="heroimg ${TIERS[i].aura ? 'aura' : ''}" src="${tierImg(i, g)}" width="${size}" height="${size}" alt="${esc(alt)}" decoding="async" onerror="this.onerror=null;this.src='${tierImg(i, 'male')}'">`;
}
const bandBadge = (b, cls = '') => `<div class="bbadge ${cls}"><small>BAND</small><b>${fb(b)}</b></div>`;
const statChips = (r) => `<div class="bchips">${STATS.map((k) => `<span class="${(r.st[k] || 0) >= 100 ? 'full' : k === statLow(r) ? 'weak' : ''}">${SKILLS[k].em} ${SKILLS[k].name}<b>${pts(r.st[k] || 0)}</b></span>`).join('')}</div>`;
async function showSeedUp(from, to, overall) {
  const h = await hero(); const g = h.gender;
  celebrate({
    kind: 'evo', key: 'seed', priority: true, title: 'NHÂN VẬT THỨC TỈNH!', icon: `<div class="lvhero">${heroArt(h, 180, to)}</div>${bandBadge(TIERS[to].band, 'mini')}`,
    head: `Bậc ${from} → Bậc ${to} · ${tierTitle(to, g)}`, sub: TIERS[to].en,
    body: `<div class="small" style="margin-top:8px">Kết quả kiểm tra ước tính <b>Band ${overall}</b> nên nhân vật được đặt thẳng lên đúng bậc. 7 chỉ số đã đồng bộ: kỹ năng mạnh cao hơn, kỹ năng yếu thấp hơn — luyện kỹ năng thấp nhất để sớm thi lên Bậc ${Math.min(TOP, to + 1)}.</div>`,
  });
}
async function showRankUp(t) {
  const h = await hero(); const g = h.gender; const nx = TIERS[t + 1];
  celebrate({
    kind: 'evo', key: 'rank', title: 'THĂNG BẬC!', icon: `<div class="lvhero">${heroArt(h, 180, t)}</div>${bandBadge(TIERS[t].band, 'mini')}`,
    head: `Bậc ${t} · ${tierTitle(t, g)}`, sub: TIERS[t].en,
    body: `<div class="muted small" style="margin-top:8px">🎉 Mở khoá dạng mới: ${TIERS[t].d}</div><div class="small" style="margin-top:8px">${nx ? `Bậc tiếp theo: <b>${tierTitle(t + 1, g)}</b> · Band ${fb(nx.band)}. 7 chỉ số bắt đầu lại từ 0, mỗi điểm cần ${STAT_COST[t]} EXP.` : '👑 Bạn đã đạt bậc cao nhất!'}</div>`
  });
}
// Hộp chúc mừng dùng chung: thăng bậc, mở rương, thành tích, xong nhiệm vụ lớn. Có hàng đợi để không chồng nhau.
const celebQ = [];
function celebrate(o) {
  if (o.key) { const i = celebQ.findIndex((x) => x.key === o.key); if (i >= 0) celebQ.splice(i, 1); }
  celebQ[o.priority ? 'unshift' : 'push'](o); if (!document.querySelector('.lvup')) celebNext();
}
function celebNext() {
  const o = celebQ.shift(); if (!o) return;
  const kind = o.kind || 'gold'; const fx = o.confetti !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#f2c14e', '#e0607e', '#4f8fd9', '#4caf7d', '#8e6ad8', '#f08a3c'];
  const conf = fx ? Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % 6]};animation-delay:${(i % 7) * 0.09}s;--r:${(i * 53) % 360}deg;--x:${((i * 29) % 60) - 30}px"></i>`).join('') : '';
  const d = document.createElement('div'); d.className = `lvup cel ${kind}`;
  d.innerHTML = `<div class="rays"></div><div class="confetti">${conf}</div><div class="lvbox cbox ${kind}">
    <div class="cframe"></div>${o.title ? `<div class="lvtitle">${o.title}</div>` : ''}<div class="cicon">${o.icon || ''}</div>
    ${o.head ? `<div class="chead">${o.head}</div>` : ''}${o.sub ? `<div class="muted small">${o.sub}</div>` : ''}${o.body || ''}
    <button class="btn primary block cbtn">${o.btn || 'Tuyệt!'}</button></div>`;
  document.body.appendChild(d);
  const close = () => { d.remove(); o.onclose?.(); setTimeout(celebNext, 120); };
  d.querySelector('.cbtn').onclick = close; d.onclick = (e) => { if (e.target === d || e.target.classList.contains('rays')) close(); };
  return d;
}
async function heroCardHTML() {
  PLACEMENT_CACHE = await getMeta('placement', null);
  const h = await hero(); const r = RANK; const t = r.tier; const eq = await getMeta('equip', {});
  const pet = COSMETICS.find((c) => c.id === eq.pet); const ttl = COSMETICS.find((c) => c.id === eq.title);
  const pf = profileOf(h.profile, h.gender);
  return `<div class="herocard" data-hero><div class="hc-art">${heroArt(h, 96)}${pet ? `<span class="hc-pet">${pet.em}</span>` : ''}</div><div class="grow">
    <div style="font-weight:700">${esc(h.name)} <span class="tag yellow">Bậc ${t} · Band ${fb(TIERS[t].band)}</span></div><div class="muted small">${tierTitle(t, h.gender)} · <span class="prof-tag">${pf.em} ${esc(pf.name)}</span>${ttl ? ` · <span class="tag purple">${ttl.name}</span>` : ''}</div>
    ${h.motto ? `<div class="hero-motto">“${esc(h.motto)}”</div>` : ''}
    <div class="xpbar ${statFull(r) ? 'ready' : ''}"><i style="width:${t >= TOP ? 100 : statAvg(r)}%"></i></div><div class="muted small">${rankLine(r)}</div>${PLACEMENT_CACHE ? `<div class="muted small">🧭 Ước tính kiểm tra: <b>Band ${PLACEMENT_CACHE.overall}</b> (${PLACEMENT_CACHE.date})</div>` : '<div class="muted small">🧭 Làm <b>Kiểm tra đầu vào</b> để đặt đúng bậc nhân vật</div>'}</div><span class="muted">›</span></div>`;
}
const rankLine = (r) => r.tier >= TOP ? '👑 Bậc cao nhất' : statFull(r) ? (promoLocked(r) ? '⏳ Đủ chỉ số · thi lại vào ngày mai' : `⚔️ Đủ chỉ số! Thi lên Bậc ${r.tier + 1}`) : `Chỉ số ${Math.floor(statAvg(r))}% · thấp nhất: ${SKILLS[statLow(r)].em} ${SKILLS[statLow(r)].name} ${pts(r.st[statLow(r)] || 0)}/100`;
const promoSpec = (t) => { const P = PROMO[t]; return `${2 * P.n + 4}+ câu, ${P.pas} bài đọc, ${P.pas} bài nghe${P.words ? `, viết ≥ ${P.words} từ` : ''} · ${P.sec} giây/câu · cần đúng ${P.pass}%`; };
function profileFormHTML(draft, tierIdx) {
  const g = draft.gender === 'female' ? 'female' : 'male';
  const pId = HERO_PROFILES[draft.profile] ? draft.profile : 'warrior';
  const names = HERO_NAMES[g];
  return `<div class="prof-form">
    <div class="pf-label">Giới tính nhân vật</div>
    <div class="gender-row">
      <button type="button" class="gender-btn ${g === 'male' ? 'on' : ''}" data-pg="male">
        <img src="${tierImg(tierIdx, 'male')}" width="48" height="48" alt="">
        <div><b>Nam</b><div class="muted small">10 cấp tiến hóa Nam</div></div>
      </button>
      <button type="button" class="gender-btn ${g === 'female' ? 'on' : ''}" data-pg="female">
        <img src="${tierImg(tierIdx, 'female')}" width="48" height="48" alt="" onerror="this.onerror=null;this.src='${tierImg(tierIdx, 'male')}'">
        <div><b>Nữ</b><div class="muted small">10 cấp tiến hóa Nữ</div></div>
      </button>
    </div>
    <label for="hname">Tên nhân vật</label>
    <input type="text" id="hname" value="${esc(draft.name)}" maxlength="24" placeholder="Nhập tên của bạn…">
    <div class="name-chips">${names.map((n) => `<button type="button" class="chip ${draft.name === n ? 'on' : ''}" data-pn="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <div class="pf-label" style="margin-top:14px">Hình mẫu nhân vật (${g === 'female' ? 'Nữ' : 'Nam'})</div>
    <div class="prof-grid">${Object.values(HERO_PROFILES).map((x) => {
      const info = g === 'female' ? x.female : x.male;
      return `<button type="button" class="prof-card ${pId === x.id ? 'on' : ''}" data-pp="${x.id}">
        <span class="pf-em">${x.em}</span>
        <div class="grow"><div class="pf-t">${esc(info.name)}</div><div class="muted small">${esc(info.desc)}</div><div class="pf-f">${esc(x.focus)}</div></div>
      </button>`;
    }).join('')}</div>
    <label for="hmotto">Khẩu hiệu mục tiêu (tuỳ chọn)</label>
    <input type="text" id="hmotto" value="${esc(draft.motto || '')}" maxlength="60" placeholder="VD: Chinh phục Band 8.0 trong năm nay!">
  </div>`;
}
function bindProfileForm(root, draft, onDraftChange) {
  root.querySelectorAll('[data-pg]').forEach((b) => b.onclick = () => {
    const nextG = b.dataset.pg;
    if (draft.gender === nextG) return;
    const prevDefs = HERO_NAMES[draft.gender] || [];
    if (!draft.name || prevDefs.includes(draft.name)) draft.name = HERO_NAMES[nextG][0];
    draft.gender = nextG;
    onDraftChange();
  });
  root.querySelectorAll('[data-pp]').forEach((b) => b.onclick = () => { draft.profile = b.dataset.pp; onDraftChange(); });
  root.querySelectorAll('[data-pn]').forEach((b) => b.onclick = () => { draft.name = b.dataset.pn; const inp = root.querySelector('#hname'); if (inp) inp.value = draft.name; onDraftChange(); });
  const ni = root.querySelector('#hname'); if (ni) ni.oninput = (e) => { draft.name = e.target.value; };
  const mi = root.querySelector('#hmotto'); if (mi) mi.oninput = (e) => { draft.motto = e.target.value; };
}
async function viewHero(el) {
  const h = await hero(); const r = RANK; const t = r.tier; const nx = TIERS[t + 1];
  const pf = profileOf(h.profile, h.gender);
  const draft = { name: h.name, gender: h.gender, profile: h.profile, motto: h.motto };
  el.innerHTML = `<div class="center hero-stage">${heroArt(h, 240)}</div>
  <div class="center">
    <div style="font-size:1.4rem;font-weight:700">${esc(h.name)}</div>
    <div class="muted">Bậc ${t} · Band ${fb(TIERS[t].band)} · ${tierTitle(t, h.gender)} <span class="small">(${TIERS[t].en})</span></div>
    <div style="margin-top:6px"><span class="tag blue">${pf.em} ${esc(pf.name)}</span> <span class="tag">${h.gender === 'female' ? '👧 Nữ' : '👦 Nam'}</span></div>
    ${h.motto ? `<div class="hero-motto center" style="margin-top:6px">“${esc(h.motto)}”</div>` : ''}
    <div class="muted small" style="margin-top:4px">${Math.round(totalXP(h)).toLocaleString('vi-VN')} EXP trọn đời</div>
  </div>
  <div class="xpbar ${statFull(r) ? 'ready' : ''}" style="margin:10px 0 4px"><i style="width:${t >= TOP ? 100 : statAvg(r)}%"></i></div><div class="muted small center">${rankLine(r)}</div>
  <details class="card prof-details" id="profDetails" style="margin-top:12px">
    <summary class="prof-sum"><span>✏️ Đổi tên, giới tính & hình mẫu nhân vật</span><span class="muted small">Mở</span></summary>
    <div id="profBox" style="margin-top:12px"></div>
  </details>
  ${nx ? `<div class="section">Chỉ số bậc ${t} → ${t + 1}</div>
  ${STATS.map((k) => { const v = r.st[k] || 0; return `<div class="statrow"><span class="sn">${SKILLS[k].em} ${SKILLS[k].name}</span><span class="sb"><i style="width:${Math.min(100, v)}%;background:${SKILLS[k].color}"></i></span><b>${pts(v)}</b></div>`; }).join('')}
  <p class="muted small">Ở bậc này mỗi điểm chỉ số cần <b>${STAT_COST[t]} EXP</b> của đúng kỹ năng đó (làm bài đọc → Đọc). Đủ 100 cả 7 chỉ số mới được thi lên bậc.</p>
  <div class="callout ${statFull(r) ? 'blue' : ''}"><div class="ci">⚔️</div><div class="grow small"><b>Thử thách lên Bậc ${t + 1} (Band ${fb(nx.band)})</b><br>${promoSpec(t + 1)}${r.promo?.tries ? `<br>Đã thi ${r.promo.tries} lần · tốt nhất ${r.promo.best}%` : ''}</div>${statFull(r) && !promoLocked(r) ? '<button class="btn primary" id="promo">Thi</button>' : ''}</div>` : ''}
  <div class="section">Hành trình 11 bậc (${h.gender === 'female' ? 'Nữ' : 'Nam'})</div>
  <p class="muted small" style="margin-top:0">Bậc 0 Tân binh (Band 0) tới bậc 10 ${tierTitle(TOP, h.gender)} (Band 8.5). Càng lên cao, chỉ số càng đắt và đề càng khó.</p>
  <div class="tiergrid">${TIERS.map((x, i) => `<div class="tier ${i <= t ? '' : 'locked'} ${i === t ? 'cur' : ''}"><img class="${x.aura ? 'aura' : ''}" src="${tierImg(i, h.gender)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${tierImg(i, 'male')}'"><b>${i}. ${tierTitle(i, h.gender)}</b><span>Band ${fb(x.band)}${i > t && i ? ` · ${STAT_COST[i - 1]} EXP/điểm` : ''}</span></div>`).join('')}</div>`;
  const rerenderForm = () => {
    const box = $('#profBox'); if (!box) return;
    box.innerHTML = `${profileFormHTML(draft, t)}<button class="btn primary block" style="margin-top:14px" id="saveProf">Lưu hồ sơ nhân vật</button>`;
    // Cập nhật ảnh xem trước ngay khi đổi giới tính
    const st = el.querySelector('.hero-stage');
    if (st) st.innerHTML = heroArt({ gender: draft.gender }, 240, t);
    bindProfileForm(box, draft, rerenderForm);
    $('#saveProf').onclick = async () => {
      await saveHeroProfile(draft);
      toast('✅ Đã lưu hồ sơ nhân vật!');
      viewHero(el);
    };
  };
  rerenderForm();
  $('#promo') && ($('#promo').onclick = () => startTest('promo', t + 1));
}
async function maybeProfileOnboarding() {
  if (await getMeta('profileDone', false)) return;
  const h = await hero();
  // Người học đã có tiến độ trước bản 1.45.0: đánh dấu đã qua onboarding để không làm phiền
  if (totalXP(h) > 0 || (await getMeta('placement', null))) { await setMeta('profileDone', true); return; }
  const draft = { name: h.name, gender: h.gender, profile: h.profile, motto: '' };
  const d = document.createElement('div'); d.className = 'lvup onb-wrap';
  const draw = () => {
    d.innerHTML = `<div class="lvbox onb-box">
      <div class="center" style="margin-bottom:8px">${heroArt({ gender: draft.gender }, 116, 0)}</div>
      <div style="font-size:1.25rem;font-weight:700;text-align:center">Tạo nhân vật học IELTS</div>
      <p class="muted small center" style="margin:4px 0 12px">Chọn giới tính, tên và hình mẫu nhân vật đồng hành cùng bạn từ Band 0 lên 8.5 (có thể đổi lại bất kỳ lúc nào).</p>
      ${profileFormHTML(draft, 0)}
      <div class="row" style="margin-top:14px">
        <button type="button" class="btn" id="onbSkip">Để sau</button>
        <button type="button" class="btn primary grow" id="onbSave">Bắt đầu hành trình →</button>
      </div>
    </div>`;
    bindProfileForm(d, draft, draw);
    d.querySelector('#onbSkip').onclick = async () => { await setMeta('profileDone', true); d.remove(); setTimeout(() => launchGuidedTour(false), 260); };
    d.querySelector('#onbSave').onclick = async () => {
      await saveHeroProfile(draft);
      d.remove();
      toast(`✨ Chào mừng ${draft.name || (draft.gender === 'female' ? 'Linh' : 'Lin')}!`);
      await render();
      setTimeout(() => launchGuidedTour(false), 320);
    };
  };
  draw();
  document.body.appendChild(d);
}
/* ================= Kinh tế game: vàng, kim cương, vật phẩm ================= */
async function wallet() { return { gold: 0, gems: 0, ...(await getMeta('wallet', {})) }; }
async function earn(gold = 0, gems = 0) {
  if (!gold && !gems) return;
  if (PENDING_TEST) { warnRewardLocked(); return; }
  if (gold > 0) gold = Math.round(gold * goldMul()); /* vàng nhân theo bậc */
  await updateMeta('wallet', (w) => { w.gold = (w.gold || 0) + gold; w.gems = (w.gems || 0) + gems; }, {});
  if (gold > 0) await tally('gold', gold);
}
async function spend(cur, n) { let ok = false; await updateMeta('wallet', (w) => { if ((w[cur] || 0) >= n) { w[cur] -= n; ok = true; } }, {}); return ok; }
async function inv() { return { chest: 0, freeze: 0, potion: 0, hint: 0, heart: 0, ...(await getMeta('inv', {})) }; }
async function addItem(k, n = 1) { const v = await updateMeta('inv', (v) => { v[k] = Math.max(0, (v[k] || 0) + n); }, {}); return v[k]; }
async function useItem(k) { let ok = false; await updateMeta('inv', (v) => { if (v[k] > 0) { v[k]--; ok = true; } }, {}); return ok; }
async function tally(k, n = 1) { await updateMeta('totals', (t) => { t[k] = (t[k] || 0) + n; }, {}); }
async function logAdd(kind, n = 1, max = false) {
  const k = dstr();
  await updateMeta('log', (log) => { log[k] = log[k] || {}; log[k][kind] = max ? Math.max(log[k][kind] || 0, n) : (log[k][kind] || 0) + n; }, {});
  if (kind !== 'frozen' && n > 0) await recordStudySlot();
}
const rewardText = (r) => [r.exp && `+${r.exp} EXP`, r.gold && `+${Math.round(r.gold * goldMul())} 🪙`, r.gems && `+${r.gems} 💎`, r.chest && `+${r.chest} 🎁`].filter(Boolean).join(' · ');
// r = { sk: 'voc' | 'all' | {voc: 2, lis: 1}, exp, gold, gems, chest }
async function grant(r, why = '', big = null) {
  if (r.exp) {
    if (typeof r.sk === 'object') { const tot = Object.values(r.sk).reduce((a, b) => a + b, 0) || 1; for (const [k, v] of Object.entries(r.sk)) if (v) await award(k, Math.round((r.exp * v) / tot)); }
    else if (r.sk === 'all') { for (const k of Object.keys(SKILLS)) await award(k, Math.round(r.exp / 7)); }
    else await award(r.sk, r.exp);
    awardActivePetExp(Math.max(2, Math.round(r.exp * 0.35))).catch(() => {});
  }
  await earn(r.gold || 0, r.gems || 0);
  if (r.chest) await addItem('chest', r.chest);
  if (big) celebrate({ kind: big.kind || 'gold', title: big.title, icon: `<div class="cem">${big.em}</div>`, head: why.replace(/^\S+\s/, ''), body: `<div class="rwline big">${rewardText(r)}</div>` });
  else if (why) toast(`${why} · ${rewardText(r)}`, 3200);
}
const boostOn = async () => (await getMeta('boost', 0)) > Date.now();
function rollChest() {
  const x = Math.random();
  if (x < 0.34) return { gold: 45 + Math.floor(Math.random() * 95) };
  if (x < 0.48) return { petItem: 'food_meat', n: 2, em: '🍖', name: 'Thịt nướng thơm' };
  if (x < 0.58) return { petItem: 'water_milk', n: 2, em: '🥛', name: 'Sữa linh quả' };
  if (x < 0.66) return { petItem: 'evo_cake', n: 1, em: '🧁', name: 'Bánh Tăng Cấp' };
  if (x < 0.76) return { item: 'hint', n: 3 };
  if (x < 0.84) return { item: 'potion', n: 1 };
  if (x < 0.92) return { item: 'freeze', n: 1 };
  return { gems: 1 + Math.floor(Math.random() * 3) };
}
function modal(html, o = {}) { return celebrate({ body: html, ...o }); }
async function openChest() {
  if (!(await useItem('chest'))) return toast('Bạn chưa có rương nào');
  const r = rollChest(); let em, txt;
  if (r.gold) { await earn(r.gold); em = '🪙'; txt = `+${Math.round(r.gold * goldMul())} vàng`; }
  else if (r.gems) { await earn(0, r.gems); em = '💎'; txt = `+${r.gems} kim cương`; }
  else if (r.petItem) { await addPetItem(r.petItem, r.n); em = r.em; txt = `${r.name} x${r.n}`; }
  else { await addItem(r.item, r.n); em = ITEMS[r.item].em; txt = `${ITEMS[r.item].name} x${r.n}`; }
  celebrate({ kind: r.gems ? 'evo' : 'gold', title: 'MỞ RƯƠNG', icon: `<div class="chest"><img class="c0" src="./assets/items/kd-chest.png" alt=""><span class="loot">${em}</span></div>`, head: txt });
}
// Bùa giữ chuỗi: tự dùng khi mở app sau ngày nghỉ
async function applyFreeze() {
  const log = await getMeta('log', {}); const active = (k) => log[k] && Object.values(log[k]).some((v) => v > 0);
  const gap = []; let t = Date.now() - DAY;
  while (!active(dstr(t)) && gap.length < 7) { gap.push(dstr(t)); t -= DAY; }
  if (!gap.length || !active(dstr(t))) return;
  let ok = false; await updateMeta('inv', (v) => { if ((v.freeze || 0) >= gap.length) { v.freeze -= gap.length; ok = true; } }, {}); if (!ok) return;
  await updateMeta('log', (lg) => { for (const k of gap) lg[k] = { ...(lg[k] || {}), frozen: 1 }; }, {});
  setTimeout(() => toast(`🧊 Đã dùng ${gap.length} bùa giữ chuỗi. Chuỗi ngày của bạn vẫn còn!`, 3500), 1500);
}

/* ================= Kỷ luật học tập: 3 phiên/ngày, suy giảm, tụt bậc, kiểm tra trí nhớ (v1.10–1.11) ================= */
const slotOf = (t = Date.now()) => { const h = new Date(t).getHours(); return h < 12 ? 0 : h < 18 ? 1 : 2; };
const blankDisc = () => ({ enabledFrom: dstr(), lastChecked: dstr(sod() - DAY), slots: {}, questsByDay: {}, absentStreak: 0, pendingTest: null, history: [] });
async function disciplineState() { return { ...blankDisc(), ...(await getMeta('discipline', {})) }; }
async function recordStudySlot(t = Date.now()) {
  const k = dstr(t); const idx = slotOf(t);
  await updateMeta('discipline', (d) => {
    d.enabledFrom ||= k; d.lastChecked ||= dstr(sod() - DAY); d.slots = d.slots || {};
    const cur = Array.isArray(d.slots[k]) ? [...d.slots[k]] : [0, 0, 0];
    cur[idx] = 1; d.slots[k] = cur;
    const keys = Object.keys(d.slots).sort();
    if (keys.length > 45) for (const old of keys.slice(0, keys.length - 45)) delete d.slots[old];
  }, blankDisc());
}
// Trừ EXP, vàng, 7 chỉ số; khi chỉ số trung bình về 0 và bậc > 0 thì tụt bậc (không âm, sàn bậc 0).
// Thua trận ở Thế giới 3D: trừ EXP của kỹ năng vừa đánh (không trừ chỉ số, không tụt bậc)
async function loseExp(skill, n) {
  let lost = 0;
  await updateMeta('hero', (h) => { h.xp = { ...(h.xp || {}) }; const cur = h.xp[skill] || 0; lost = Math.min(cur, Math.max(0, Math.round(n))); h.xp[skill] = cur - lost; }, {});
  return { expLost: lost };
}
async function penalize({ exp = 0, gold = 0, statDrop = 0, statPct = 0, minStatDrop = 0 } = {}) {
  let goldLost = 0, expLost = 0, statLostAvg = 0, demoted = 0;
  const fromTier = RANK.tier || 0;
  if (gold > 0) await updateMeta('wallet', (w) => {
    const before = Math.max(0, w.gold || 0);
    goldLost = Math.min(before, Math.round(gold));
    w.gold = before - goldLost;
  }, {});
  if (exp > 0) await updateMeta('hero', (h) => {
    h.xp = { ...(h.xp || {}) }; let rem = Math.round(exp);
    for (let pass = 0; pass < 3 && rem > 0; pass++) {
      const ks = STATS.filter((k) => (h.xp[k] || 0) > 0); if (!ks.length) break;
      const share = Math.max(1, Math.ceil(rem / ks.length));
      for (const k of ks) { if (rem <= 0) break; const take = Math.min(h.xp[k], share, rem); h.xp[k] -= take; rem -= take; expLost += take; }
    }
  }, {});
  if (statDrop > 0 || statPct > 0) {
    const r = await updateMeta('rank', (r) => {
      r.st = { ...blankSt(), ...r.st }; r.tier = r.tier || 0;
      if (statPct > 0) {
        let sum = 0;
        for (const k of STATS) {
          const cur = r.st[k] || 0; const d = cur > 0 ? Math.max(minStatDrop, cur * statPct) : minStatDrop;
          sum += Math.min(cur, d); r.st[k] = Math.max(0, Math.round((cur - d) * 10) / 10);
        }
        statLostAvg += sum / STATS.length;
        if (statAvg(r) <= 0 && r.tier > 0) {
          r.tier -= 1; demoted += 1;
          r.st = Object.fromEntries(STATS.map((k) => [k, DISCIPLINE.demoteBase]));
          r.promo = r.promo || {}; delete r.promo.failDay;
        }
      }
      if (statDrop > 0) {
        let rem = statDrop;
        while (rem > 0) {
          const avg0 = statAvg(r); if (avg0 <= 0 && r.tier === 0) break;
          const maxCur = Math.max(...STATS.map((k) => r.st[k] || 0));
          if (maxCur > rem) {
            let sum = 0;
            for (const k of STATS) { const cur = r.st[k] || 0; const take = Math.min(cur, rem); r.st[k] = Math.max(0, Math.round((cur - take) * 10) / 10); sum += take; }
            statLostAvg += sum / STATS.length; rem = 0;
          } else {
            statLostAvg += avg0;
            for (const k of STATS) r.st[k] = 0;
            rem = Math.max(0, rem - maxCur);
            if (r.tier > 0) {
              r.tier -= 1; demoted += 1;
              r.st = Object.fromEntries(STATS.map((k) => [k, DISCIPLINE.demoteBase]));
              r.promo = r.promo || {}; delete r.promo.failDay;
            } else break;
          }
        }
      }
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...r, st: { ...blankSt(), ...r.st }, promo: r.promo || {} };
  }
  return { expLost, goldLost, statLost: Math.round(statLostAvg * 10) / 10, demoted, fromTier, toTier: RANK.tier || 0 };
}
// Chạy sau applyFreeze() khi mở app: đối chiếu từng ngày từ sau lastChecked tới hôm qua (idempotent, không phạt hồi tố).
async function applyDiscipline() {
  const today = dstr(); const cur = await getMeta('discipline', null);
  const R = curRule();
  if (!cur || !cur.enabledFrom) { await setMeta('discipline', blankDisc()); PENDING_TEST = false; return null; }
  PENDING_TEST = !!cur.pendingTest?.active;
  const yestMs = sod() - DAY; const yest = dstr(yestMs);
  const last = cur.lastChecked || cur.enabledFrom;
  if (last >= yest) return null;
  const log = await getMeta('log', {}); const qd = await getMeta('questsDone', { date: '', ids: [] });
  let t = Math.max(parseDay(cur.enabledFrom), parseDay(last) + DAY, yestMs - 29 * DAY);
  let absentStreak = cur.absentStreak || 0;
  let missedDays = 0, missedSlots = 0, totalExp = 0, totalGold = 0, totalStat = 0, triggerTest = false;
  while (t <= yestMs) {
    const day = dstr(t); const L = log[day] || {};
    const didStudy = studied(L);
    const frozen = !!L.frozen && !didStudy;
    const qDone = (cur.questsByDay?.[day] || 0) > 0 || (qd.date === day && (qd.ids?.length || 0) > 0);
    if (frozen) { /* Bùa giữ chuỗi: miễn phạt vắng mặt & không bắt làm kiểm tra trí nhớ */ }
    else if (!didStudy && !qDone) {
      absentStreak++; missedDays++;
      const stDrop = R.absentStat[Math.min(absentStreak - 1, R.absentStat.length - 1)];
      totalExp += R.absentExp; totalGold += R.absentGold; totalStat += stDrop;
      triggerTest = true;
    } else {
      absentStreak = 0;
      const sl = cur.slots?.[day];
      const doneN = Array.isArray(sl) ? sl.filter(Boolean).length : 1;
      const miss = Math.max(0, 3 - doneN);
      if (miss > 0) { missedSlots += miss; totalExp += miss * R.missSlotExp; totalGold += miss * R.missSlotGold; }
    }
    t += DAY;
  }
  const pen = (totalExp || totalGold || totalStat) ? await penalize({ exp: totalExp, gold: totalGold, statDrop: totalStat }) : { expLost: 0, goldLost: 0, statLost: 0, demoted: 0, fromTier: RANK.tier || 0, toTier: RANK.tier || 0 };
  await updateMeta('discipline', (d) => {
    d.lastChecked = yest; d.absentStreak = absentStreak;
    if (triggerTest) d.pendingTest = { active: true, day: yest, missedDays: Math.max(missedDays, absentStreak) };
    if (missedDays || missedSlots) {
      d.history = [...(d.history || []), { day: today, missedDays, missedSlots, ...pen }].slice(-30);
    }
  }, blankDisc());
  if (triggerTest) PENDING_TEST = true;
  if (missedDays || missedSlots) {
    const lines = [];
    if (missedDays) lines.push(`❌ Bỏ học <b>${missedDays} ngày</b> (không học & không làm nhiệm vụ)`);
    if (missedSlots) lines.push(`⏰ Thiếu <b>${missedSlots} phiên học</b> trong ngày`);
    const lost = [pen.expLost && `-${pen.expLost} EXP`, pen.goldLost && `-${pen.goldLost} 🪙`, pen.statLost && `-${pen.statLost} chỉ số/kỹ năng`].filter(Boolean).join(' · ');
    if (lost) lines.push(`📉 Đã trừ: <b>${lost}</b>`);
    if (pen.demoted > 0) lines.push(`⬇️ <b>Tụt bậc!</b> Bậc ${pen.fromTier} → <b>Bậc ${pen.toTier}</b> (Band ${fb(TIERS[pen.toTier].band)} · ${TIERS[pen.toTier].name})`);
    if (triggerTest) lines.push(`🚨 Bắt buộc làm <b>Bài kiểm tra trí nhớ</b> (đạt ≥ ${Math.round(R.testPass * 100)}%, trượt bị phạt nặng thêm).`);
    celebrate({
      kind: 'warn', key: 'discipline', confetti: false,
      title: pen.demoted > 0 ? 'BỊ TỤT BẬC!' : 'CẢNH BÁO KỶ LUẬT',
      icon: pen.demoted > 0 ? `<div class="lvhero">${heroArt(null, 150, pen.toTier)}</div>${bandBadge(TIERS[pen.toTier].band, 'mini')}` : '<div class="cem">⚠️</div>',
      head: missedDays ? `Bạn đã nghỉ ${missedDays} ngày` : `Thiếu ${missedSlots} phiên học`,
      body: `<div class="penlist">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`,
      btn: triggerTest ? 'Làm bài kiểm tra trí nhớ' : 'Đã hiểu, học ngay',
      onclose: triggerTest ? () => startTest('retention') : () => render(),
    });
  }
  return { missedDays, missedSlots, pen, triggerTest };
}
function slotsCardHTML(disc) {
  const R = curRule();
  const k = dstr(); const sl = Array.isArray(disc.slots?.[k]) ? disc.slots[k] : [0, 0, 0];
  const curIdx = slotOf(); const ts = remindTimesOf(S); const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const doneN = sl.filter(Boolean).length;
  let dueSlotName = '';
  const cells = DISCIPLINE.slots.map((s, i) => {
    const [hh, mm] = (ts[i] || s.def).split(':').map(Number);
    const pastRemind = i === curIdx && nowMin >= hh * 60 + mm;
    if (!sl[i] && pastRemind) dueSlotName = s.name;
    const cls = sl[i] ? 'done' : i < curIdx ? 'miss' : pastRemind ? 'due' : i === curIdx ? 'now' : '';
    const st = sl[i] ? '✓ Đã học' : i < curIdx ? 'Thiếu' : pastRemind ? 'Đến giờ!' : i === curIdx ? 'Đang mở' : ts[i];
    return `<div class="slot ${cls}"><span>${s.em}</span><b>${s.name}</b><small>${st}</small></div>`;
  }).join('');
  if (dueSlotName && !disc.pendingTest?.active) {
    const nudgeKey = `ielts-nudge-${k}-${curIdx}`;
    try { if (!sessionStorage.getItem(nudgeKey)) { sessionStorage.setItem(nudgeKey, '1'); setTimeout(() => toast(`⏰ Đến giờ phiên ${dueSlotName} rồi — học 1 bài ngắn để giữ EXP & vàng!`, 3200), 900); } } catch { }
  }
  const hist = (disc.history || []).slice(-6).reverse();
  const histHTML = hist.length ? `<details class="toggle" style="margin-top:8px"><summary class="small muted">📜 Lịch sử kỷ luật (${disc.history.length})</summary><div class="list" style="margin:6px 0 0">${hist.map((h) => {
    const txt = h.type === 'test_pass' ? `🛡️ Đạt test trí nhớ (${h.score}%)`
      : h.type === 'test_fail' ? `⚠️ Trượt test (${h.score}%) · -${h.expLost || 0} EXP · -${h.goldLost || 0} 🪙${h.demoted ? ` · tụt Bậc ${h.toTier}` : ''}`
        : `📉 ${h.missedDays ? `Nghỉ ${h.missedDays} ngày` : `Thiếu ${h.missedSlots} phiên`} · -${h.expLost || 0} EXP · -${h.goldLost || 0} 🪙${h.demoted ? ` · tụt Bậc ${h.toTier}` : ''}`;
    return `<div class="item small"><span class="muted">${esc(h.day)}</span> · ${txt}</div>`;
  }).join('')}</div></details>` : '';
  const note = doneN === 3 ? 'Đủ cả 3 phiên hôm nay — không bị phạt!' : `Chế độ <b>${DISCIPLINE_MODES[S.disciplineMode || 'vua'].label}</b>: thiếu 1 phiên trừ ${R.missSlotExp} EXP & ${R.missSlotGold} 🪙 (tự đánh dấu khi học xong).`;
  return `<div class="slotcard"><div class="row" style="margin-bottom:2px"><b class="grow small">📅 3 phiên học hôm nay</b><span class="tag ${doneN === 3 ? 'green' : 'yellow'}">${doneN}/3 phiên</span></div><div class="slots">${cells}</div><div class="muted small" style="margin-top:6px;font-size:.76rem">${note}</div>${histHTML}</div>`;
}

/* ================= Nhiệm vụ: ngày, thử thách, tuần, thành tích ================= */
const hasText = (kind) => ({ texts }) => kind === 'reading' || kind === 'listening' || texts.some((t) => t.kind === kind); // luôn có Gói Đọc / Gói Nghe
const hasGram = ({ cards }) => cards.some((c) => c.type === 'grammar');
const hasWords = (n) => ({ cards }) => cards.filter((c) => c.type !== 'grammar').length >= n;
const QUESTS = [
  { id: 'rev', k: 'reviews', em: '🗂️', t: 'Ôn 20 lượt từ vựng', h: 'Ôn tập · Band 4–5 · Kho bài đều tính', sk: 'voc', d: 'vua', need: 20, v: (L) => L.reviews, go: () => go('review') },
  { id: 'game', k: 'games', em: '🎲', t: 'Chơi 1 game từ vựng', h: 'Trò chơi · Boss Band 4–5', sk: 'voc', d: 'de', need: 1, v: (L) => L.games, go: () => go('games'), req: hasWords(4) },
  { id: 'gram', k: 'grammar', em: '📐', t: 'Đúng 5 câu ngữ pháp', h: 'Xoay vòng 6 chủ đề · Tiền tố/Hậu tố · Từ loại · Band 4–5', sk: 'gra', d: 'de', need: 5, v: (L) => L.grammar, go: () => startGameAll('gquiz', 'Luyện ngữ pháp hằng ngày') },
  { id: 'link', k: 'linked', em: '🔗', t: 'Làm 1 bài tập liên kết', h: 'Điền từ · Band 4–5 · Bài tập Kho bài', sk: 'voc', d: 'vua', need: 1, v: (L) => L.linked, go: () => startGameAll('cloze', 'Điền từ vào đoạn'), req: ({ cards }) => cards.filter(c => c.type !== 'grammar' && findTerm(c.example, c.front)).length >= 3 },
  { id: 'lis', k: 'listening', em: '🎧', t: 'Nghe 1 bài', sk: 'lis', d: 'vua', need: 1, v: (L) => L.listening, go: () => goPack('listening'), req: hasText('listening') },
  { id: 'rea', k: 'reading', em: '📖', t: 'Đọc 1 bài', sk: 'rea', d: 'vua', need: 1, v: (L) => L.reading, go: () => goPack('reading'), req: hasText('reading') },
  { id: 'pro', k: 'pron', em: '🗣️', t: 'Luyện phát âm 5 từ', h: 'Luyện tập · Thẻ từ Kho bài', sk: 'pro', d: 'de', need: 5, v: (L) => L.pron, go: () => goPractice('pron') },
  { id: 'ipa', k: 'ipa', em: '🔤', t: 'Đúng 6 câu IPA', sk: 'pro', d: 'de', need: 6, v: (L) => L.ipa, go: () => goPractice('ipa') },
  { id: 'spk', k: 'speak', em: '💬', t: 'Nói tiếng Anh 30 giây', sk: 'spe', d: 'vua', need: 1, v: (L) => L.speak, go: () => goSpeakPack() },
  { id: 'wri', k: 'words', em: '✍️', t: 'Viết 50 từ', h: 'Luyện viết · Viết Band 4–5', sk: 'wri', d: 'vua', need: 50, v: (L) => L.words, go: () => goPractice('write') },
];
const CHALLENGES = [
  { id: 'c_rev', k: 'reviews', em: '🗂️', t: 'Ôn 60 lượt từ vựng', h: 'Ôn tập · Band 4–5 · Kho bài đều tính', sk: 'voc', d: 'kho', need: 60, v: (L) => L.reviews, go: () => go('review') },
  { id: 'c_tf', em: '⚡', t: 'Đúng hay Sai: đạt 250 điểm', sk: 'voc', d: 'kho', need: 250, v: (L) => L.tfbest, go: () => startGameAll('tf', 'Đúng hay Sai 60 giây'), req: hasWords(4) },
  { id: 'c_boss', k: 'boss', em: '👹', t: 'Hạ 1 boss từ vựng', h: 'Đánh boss · Boss Unit Band 4–5', sk: 'voc', d: 'kho', need: 1, v: (L) => L.boss, go: () => startGameAll('boss', 'Đánh boss'), req: hasWords(4) },
  { id: 'c_flaw', k: 'bossPerfect', em: '🛡️', t: 'Hạ boss không mất tim nào', sk: 'voc', d: 'tt', need: 1, v: (L) => L.bossPerfect, go: () => startGameAll('boss', 'Đánh boss'), req: hasWords(4) },
  { id: 'c_wri', k: 'words', em: '✍️', t: 'Viết 150 từ', h: 'Luyện viết · Viết Band 4–5', sk: 'wri', d: 'kho', need: 150, v: (L) => L.words, go: () => goPractice('write') },
  { id: 'c_spk', k: 'speak', em: '💬', t: 'Luyện nói 3 lượt', sk: 'spe', d: 'kho', need: 3, v: (L) => L.speak, go: () => goSpeakPack() },
  { id: 'c_gram', k: 'grammar', em: '📐', t: 'Đúng 15 câu ngữ pháp', h: 'Xoay vòng 6 chủ đề · Tiền tố/Hậu tố · Từ loại · Band 4–5', sk: 'gra', d: 'kho', need: 15, v: (L) => L.grammar, go: () => startGameAll('gquiz', 'Luyện ngữ pháp hằng ngày') },
  { id: 'c_ipa', k: 'ipa', em: '🔤', t: 'Đúng 20 câu IPA', sk: 'pro', d: 'kho', need: 20, v: (L) => L.ipa, go: () => goPractice('ipa') },
  { id: 'c_lis', k: 'listening', em: '🎧', t: 'Nghe 2 bài', sk: 'lis', d: 'kho', need: 2, v: (L) => L.listening, go: () => goPack('listening'), req: hasText('listening') },
  { id: 'c_rea', k: 'reading', em: '📖', t: 'Đọc 2 bài', sk: 'rea', d: 'kho', need: 2, v: (L) => L.reading, go: () => goPack('reading'), req: hasText('reading') },
  { id: 'c_mock', em: '📝', t: 'Làm 1 bài thi thử', sk: 'all', d: 'tt', need: 1, v: (L) => L.mock, go: () => startTest('mock') },
];
const weekStart = () => { const d = new Date(sod()); return d.getTime() - ((d.getDay() + 6) % 7) * DAY; };
const studied = (x) => Object.entries(x || {}).some(([k, v]) => k !== 'frozen' && v > 0);
function weekSum(log, f) { let s = 0; for (let i = 0; i < 7; i++) { const k = dstr(weekStart() + i * DAY + 12 * 3600e3); if (log[k]) s += f(log[k]) || 0; } return s; }
const WEEKLY = [
  { id: 'w_days', em: '📅', t: 'Học 5 ngày trong tuần', need: 5, v: (log) => weekSum(log, (x) => (studied(x) ? 1 : 0)), r: { sk: 'all', exp: 60, gold: 150, chest: 1 } },
  { id: 'w_rev', em: '🗂️', t: 'Ôn 150 lượt thẻ', need: 150, v: (log) => weekSum(log, (x) => x.reviews), r: { sk: 'voc', exp: 50, gold: 150, gems: 1 } },
  { id: 'w_all', em: '🏆', t: 'Xong hết nhiệm vụ ngày 3 lần', need: 3, v: (log) => weekSum(log, (x) => x.allq), r: { sk: 'all', exp: 75, gold: 200, gems: 2 } },
  { id: 'w_boss', em: '👹', t: 'Hạ boss 3 lần', need: 3, v: (log) => weekSum(log, (x) => x.boss), r: { sk: 'voc', exp: 50, gold: 180, gems: 1 } },
  { id: 'w_lr', em: '🎧', t: 'Nghe hoặc đọc 5 bài', need: 5, v: (log) => weekSum(log, (x) => (x.listening || 0) + (x.reading || 0)), r: { sk: { lis: 1, rea: 1 }, exp: 60, gold: 150, gems: 1 } },
  { id: 'w_out', em: '🗣️', t: 'Nói 5 lượt và viết 300 từ', need: 2, v: (log) => (weekSum(log, (x) => x.speak) >= 5 ? 1 : 0) + (weekSum(log, (x) => x.words) >= 300 ? 1 : 0), r: { sk: { spe: 1, wri: 1 }, exp: 75, gold: 200, gems: 2 } },
];
const weeklyExtra = [
  ['grammar', 'gra', '📐', 'Đúng 35 câu ngữ pháp', 35],
  ['ipa', 'pro', '🔤', 'Đúng 30 câu IPA', 30],
  ['pron', 'pro', '🗣️', 'Luyện phát âm 25 từ', 25],
  ['listening', 'lis', '🎧', 'Nghe 4 bài', 4],
  ['reading', 'rea', '📖', 'Đọc 4 bài', 4],
  ['words', 'wri', '✍️', 'Viết 350 từ', 350],
  ['speak', 'spe', '💬', 'Luyện nói 6 lượt', 6],
  ['games', 'voc', '🎲', 'Chơi 5 game từ vựng', 5],
].map(([metric, sk, em, t, need]) => ({
  id: 'w_' + metric, sk, em, t, need, v: log => weekSum(log, x => x[metric]), r: { sk, exp: 55, gold: 150, gems: 1 },
}));
const ACH = [
  { id: 'streak', em: '🔥', t: 'Chuỗi ngày học', tiers: [3, 7, 14, 30, 60, 100, 200], v: (c) => c.streak },
  { id: 'mem', em: '🧠', t: 'Thẻ đã nhớ chắc', tiers: [10, 50, 100, 250, 500, 1000], v: (c) => c.learned },
  { id: 'quest', em: '🎯', t: 'Nhiệm vụ hoàn thành', tiers: [10, 50, 150, 400, 1000], v: (c) => c.tot.quests || 0 },
  { id: 'game', em: '🎲', t: 'Lượt chơi game', tiers: [10, 50, 150, 400], v: (c) => c.tot.games || 0 },
  { id: 'boss', em: '👹', t: 'Boss bị hạ', tiers: [1, 5, 20, 50, 100], v: (c) => c.tot.boss || 0 },
  { id: 'band', em: '🎓', t: 'Bậc đã đạt', tiers: [1, 2, 4, 6, 8, 10], v: (c) => c.tier },
  { id: 'rich', em: '🪙', t: 'Tổng vàng kiếm được', tiers: [500, 2000, 5000, 15000], v: (c) => c.tot.gold || 0 },
];
const achReward = (i) => ({ sk: 'all', exp: 20 * (i + 1), gold: 0, gems: i + 1 });
async function questCtx() { return { texts: await all('texts'), cards: await all('cards') }; }
const byIds = (pool, ids) => ids.map(id => pool.find(q => q.id === id)).filter(Boolean);
async function todayChallenges(ctx) {
  const date = dstr();
  const saved = await getMeta('chal', null);
  if (saved?.date === date) return byIds(CHALLENGES, saved.ids);
  const pool = CHALLENGES.filter(q => !q.req || q.req(ctx));
  const pick = await updateMeta('chal', prev => prev?.date === date ? prev : {
    date, ids: rotate(pool, 3, date, prev ? [prev.ids] : []),
  });
  return byIds(CHALLENGES, pick.ids);
}

function bindQuestCards(el, daily, chal) {
  const date = dstr();
  el.querySelectorAll('[data-qk]').forEach(row => {
    row.onclick = () => {
      if (date !== dstr()) return render();
      const [type, id] = row.dataset.qk.split(':');
      (type === 'd' ? daily : chal).find(q => q.id === id)?.go();
    };
  });
}

const lessonKinds = { rea: 'reading', lis: 'listening', spk: 'speaking' };
const questPack = id => id === 'spk' ? loadSpeakPack() : textPack(lessonKinds[id]);

async function dailyQuests(ctx, focus) {
  const date = dstr();
  let plan = await getMeta('questDay', null);
  if (plan?.period !== date) {
    const done = await getMeta('questsDone', null);
    // Nâng cấp giữa kỳ: giữ đủ mục tiêu cũ nếu đã nhận thưởng.
    const legacy = done?.date === date && (done.bonus || done.ids?.length > 0);
    const pool = QUESTS.filter(q => !q.req || q.req(ctx) || (legacy && done.ids.includes(q.id)));
    const roster = nextRoster(date, pool, 'rev', 7, plan, focus, legacy);
    const lessons = {}, history = { ...plan?.history };
    const progress = new Map(ctx.texts.filter(t => t.best != null).map(t => [t.id, t.lastDone || 0]));
    await Promise.all(roster.ids.filter(id => lessonKinds[id]).map(async id => {
      const items = await questPack(id);
      const seen = id === 'spk'
        ? new Map(Object.entries(await getMeta('spkpack', {}) || {}).map(([key, v]) => [key, parseDay(v?.date) || 0]))
        : progress;
      const recent = history[id] || [];
      const lesson = pickLesson(items, seen, recent);
      if (lesson) {
        lessons[id] = lesson;
        history[id] = [lesson.id, ...recent].slice(0, 7);
      }
    }));
    plan = await updateMeta('questDay', current => current?.period === date ? current : { ...roster, lessons, history });
  }
  return Promise.all(byIds(QUESTS, plan.ids).map(async q => {
    if (q.id === 'gram') return { ...q, t: q.t + ' · ' + dailyThemeForDate(date).label };
    const lesson = plan.lessons[q.id];
    if (!lesson) return q;
    const item = (await questPack(q.id)).find(x => x.id === lesson.id);
    if (!item) return q;
    return lessonQuest(q, item, lesson.review, q.id === 'spk' ? goSpeakPack : t => goPack(lessonKinds[q.id], t));
  }));
}
async function activeWeekPlan() {
  const wp = await getMeta('weekPlan', null);
  return isPlanActive(wp) ? wp : null;
}
async function activeWeekly() {
  const wp = await activeWeekPlan();
  if (wp?.quests?.length) return buildPlanQuests(wp, weekSum, studied);
  const week = mondayOf();
  const pool = [...WEEKLY, ...weeklyExtra];
  let plan = await getMeta('questWeek', null);
  if (plan?.period !== week) {
    const done = await getMeta('weeklyDone', null);
    const legacy = done?.week === week && done.ids.some(id => WEEKLY.some(q => q.id === id));
    const focus = await focusSkills();
    plan = await updateMeta('questWeek', prev => nextRoster(week, legacy ? WEEKLY : pool, 'w_days', 6, prev, focus, legacy));
  }
  return byIds(pool, plan.ids);
}
async function importWeekPlan(raw) {
  const res = validateWeekPlan(raw);
  if (!res.ok) { const err = new Error(res.error); err.res = res; throw err; }
  let cards = 0, texts = 0;
  for (const ls of res.lessons) {
    const r = await importLesson(ls);
    cards += r.cards || 0;
    texts += r.texts || 0;
  }
  await setMeta('weekPlan', res.plan);
  await checkQuests();
  return { plan: res.plan, cards, texts, fixes: res.fixes, warnings: res.warnings, unitRefs: res.unitRefs };
}
async function focusSkills() {
  const wp = await activeWeekPlan();
  if (wp?.focus?.length) return wp.focus;
  return (await getMeta('placement', null))?.focus || [];
}
function questReward(q, focus) { const D = DIFF[q.d]; const f = focus.includes(q.sk) ? 1.5 : 1; return { sk: q.sk, exp: Math.round(D.exp * f), gold: Math.round(D.gold * f), gems: D.gems || 0, focus: f > 1 }; }
async function checkQuests() {
  if (checkQuests.run) { checkQuests.again = true; return; }
  checkQuests.run = true;
  try {
    const date = dstr(), wk = mondayOf(date);
    const log = await getMeta('log', {}); const L = log[date] || {}; const focus = await focusSkills(); const ctx = await questCtx();
    const daily = await dailyQuests(ctx, focus); const chal = await todayChallenges(ctx);
    if (date !== dstr()) { checkQuests.again = true; return; }
    const qd = await getMeta('questsDone', null);
    const ids = new Set(qd?.date === date ? qd.ids : []);
    for (const q of [...daily, ...chal]) if (!ids.has(q.id) && (q.v(L) || 0) >= q.need) {
      const claim = await claimQuest(updateMeta, 'questsDone', 'date', date, q.id);
      ids.add(q.id);
      if (!claim) continue;
      await tally('quests');
      await updateMeta('discipline', d => {
        d.questsByDay ||= {};
        d.questsByDay[date] = Math.max(d.questsByDay[date] || 0, claim.ids.length);
      }, blankDisc());
      await grant(questReward(q, focus), `🎯 ${q.t}`);
    }
    if (daily.every(q => ids.has(q.id)) && !(qd?.date === date && qd.bonus)
        && date === dstr() && await claimQuest(updateMeta, 'questsDone', 'date', date, 'bonus')) {
      await logAdd('allq');
      await grant({ sk: 'all', exp: 35, gold: 100, chest: 1 }, '🏆 Xong tất cả nhiệm vụ ngày', { em: '🏆', title: 'HOÀN THÀNH NGÀY' });
    }
    const wd = await getMeta('weeklyDone', null);
    const wids = wd?.week === wk ? wd.ids : [];
    const log2 = await getMeta('log', {});
    const weeklyList = await activeWeekly();
    if (date !== dstr()) { checkQuests.again = true; return; }
    for (const q of weeklyList) if (!wids.includes(q.id) && q.v(log2) >= q.need) {
      if (!await claimQuest(updateMeta, 'weeklyDone', 'week', wk, q.id)) continue;
      await grant(q.r, `📅 Nhiệm vụ tuần: ${q.t}`, { em: q.em, title: 'NHIỆM VỤ TUẦN' });
      const drop = await rollRareEggDrop('weekly');
      if (drop.dropped) toast('🎊 HÊN XUI CỰC ĐỈNH! Nhiệm vụ tuần vừa rớt 1x 🥚 Trứng Linh Thú Bí Ẩn vào Túi đồ!', 5000);
    }
    const md = await getMeta('monthlyDone', { month: '', ids: [] }); const mk = monthKey(); if (md.month !== mk) { md.month = mk; md.ids = []; }
    for (const q of MONTHLY_QUESTS) if (!md.ids.includes(q.id) && q.v(log2) >= q.need) {
      md.ids.push(q.id); await setMeta('monthlyDone', md);
      await grant(q.r, `🏆 Nhiệm vụ tháng: ${q.t}`, { em: q.em, title: 'NHIỆM VỤ THÁNG', kind: 'gold' });
      const drop = await rollRareEggDrop('monthly');
      if (drop.dropped) toast('🎊 HÊN XUI CỰC ĐỈNH! Nhiệm vụ tháng vừa rớt 1x 🥚 Trứng Linh Thú Bí Ẩn vào Túi đồ!', 5000);
    }
    await setMeta('monthlyDone', md);
    const ac = await achCtx(log2, ctx.cards); const got = await getMeta('achGot', {});
    for (const a of ACH) { const v = a.v(ac); let i = got[a.id] ?? -1; while (i + 1 < a.tiers.length && v >= a.tiers[i + 1]) { i++; got[a.id] = i; await setMeta('achGot', got); await grant(achReward(i), `🏅 ${a.t}: ${a.tiers[i]}`, { em: a.em, title: 'THÀNH TÍCH', kind: i >= 3 ? 'evo' : 'gold' }); } }
  } finally { checkQuests.run = false; if (checkQuests.again) { checkQuests.again = false; checkQuests(); } }
}
async function achCtx(log, cards) {
  return { streak: streak(log), learned: cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length, tot: await getMeta('totals', {}), tier: RANK.tier || 0 };
}
async function goPractice(kind) { await setMeta('practiceKind', kind); go('practice'); }
// Nhiệm vụ Nghe/Đọc mở thẳng bài kế tiếp trong gói; Nói mở chủ đề Gói mẫu chưa ✓ (ENH-11)
async function goPack(kind, assigned) {
  const t = assigned || await packNext(kind, await all('texts')).catch(() => null);
  await setMeta('practiceKind', kind); t ? go('practice', t.id, t.title) : go('practice');
}
async function goSpeakPack(assigned) {
  const done = assigned ? {} : await getMeta('spkpack', {});
  const it = assigned || (await loadSpeakPack()).find(x => !done[x.id]);
  state.spOpen = false; resetSpeakPath(); state.spkPart = it ? 'pack' : 'part1'; state.spkPackId = it?.id || null; spk2 = null; goPractice('speak');
}
async function startGameAll(kind, title) { startGame(kind, (await all('cards')).filter((c) => kind === 'gquiz' ? c.type === 'grammar' : c.type !== 'grammar'), title); }

function questRow(q, val, done, rw, key) {
  const v = Math.min(q.need, val || 0); const D = DIFF[q.d] || DIFF.vua;
  return `<div class="qrow ${done ? 'done' : ''}" ${key ? `data-qk="${key}"` : ''}><div class="qic">${q.em}</div>
    <div class="grow"><div class="qt">${esc(q.t)}</div>
      <div class="row" style="gap:6px;margin-top:3px">${q.d ? `<span class="tag ${D.cls}">${D.name}</span>` : ''}${rw.focus ? '<span class="tag purple">🎯 Trọng tâm x1.5</span>' : ''}</div>
      <div class="qbar"><i style="width:${(v / q.need) * 100}%"></i></div><div class="muted small">${v}/${q.need}</div></div>
    <div class="qrw">${rw.exp ? `<span>+${rw.exp} <small>EXP</small></span>` : ''}${rw.gold ? `<span>+${rw.gold} 🪙</span>` : ''}${rw.gems ? `<span>+${rw.gems} 💎</span>` : ''}${rw.chest ? `<span>+${rw.chest} 🎁</span>` : ''}</div>
    ${done ? '<span class="qok">✓</span>' : key ? '<button class="btn qgo" aria-label="Làm ngay">→</button>' : '<span class="qok off"></span>'}</div>`;
}
async function viewQuests(el) {
  const tab = state.qtab || 'day';
  const log = await getMeta('log', {}); const L = log[dstr()] || {}; const focus = await focusSkills(); const ctx = await questCtx();
  const qd = await getMeta('questsDone', { date: '', ids: [] }); const ids = qd.date === dstr() ? qd.ids : [];
  const wd = await getMeta('weeklyDone', { week: '', ids: [] }); const wids = wd.week === dstr(weekStart()) ? wd.ids : [];
  const daily = await dailyQuests(ctx, focus); const chal = await todayChallenges(ctx);
  const segs = [['day', 'Hằng ngày'], ['chal', 'Thử thách'], ['week', 'Tuần'], ['ach', 'Thành tích']];
  let body = '';
  if (tab === 'day') body = `<p class="muted small">Tự hoàn thành khi bạn làm xong việc. Làm mới lúc 0 giờ mỗi ngày. Xong hết nhận thêm 🎁 rương và 100 🪙.</p>` + daily.map((q) => questRow(q, q.v(L), ids.includes(q.id) || q.v(L) >= q.need, questReward(q, focus), 'd:' + q.id)).join('');
  if (tab === 'chal') body = `<p class="muted small">3 thử thách khó mỗi ngày, thưởng gấp 2–4 lần nhiệm vụ thường.</p>` + chal.map((q) => questRow(q, q.v(L), ids.includes(q.id) || q.v(L) >= q.need, questReward(q, focus), 'c:' + q.id)).join('');
  if (tab === 'week') {
    const wp = await activeWeekPlan();
    const weeklyList = await activeWeekly();
    const wpNote = wp?.quests?.length
      ? `<div class="callout blue" style="margin-bottom:10px"><div class="ci">📅</div><div class="grow small"><b>Kế hoạch tuần từ Claude</b> (${wp.week} → ${wp.weekEnd}).${wp.note ? ` ${esc(wp.note)}` : ''} Hết Chủ nhật sẽ tự quay về bộ nhiệm vụ mặc định.</div></div>`
      : '<p class="muted small">Tính từ thứ Hai đến Chủ nhật. Tự hoàn thành khi bạn học thật.</p>';
    body = wpNote + weeklyList.map((q) => questRow(q, q.v(log), wids.includes(q.id) || q.v(log) >= q.need, q.r, '')).join('');
  }
  if (tab === 'ach') {
    const ac = await achCtx(log, ctx.cards); const got = await getMeta('achGot', {});
    body = `<p class="muted small">Mỗi bậc thành tích tặng kim cương 💎.</p>` + ACH.map((a) => {
      const i = got[a.id] ?? -1; const nxt = a.tiers[i + 1]; const v = a.v(ac);
      return questRow({ em: a.em, t: `${a.t}${nxt ? ` · bậc ${i + 2}` : ' · tối đa'}`, need: nxt || a.tiers[a.tiers.length - 1] }, v, !nxt, nxt ? achReward(i + 1) : {}, '');
    }).join('');
  }
  el.innerHTML = `<div class="seg">${segs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-seg="${k}">${n}</button>`).join('')}</div>${body}`;
  el.querySelectorAll('[data-seg]').forEach((b) => b.onclick = () => { state.qtab = b.dataset.seg; viewQuests(el); });
  bindQuestCards(el, daily, chal);
}

/* ================= Túi đồ & cửa hàng ================= */
async function walletBar() {
  const [w, v, b] = await Promise.all([wallet(), inv(), boostOn()]);
  return `<div class="wbar wbar-4">
    <button data-sub="shop"><span>🪙</span><b>${w.gold}</b></button>
    <button data-sub="shop"><span>💎</span><b>${w.gems}</b></button>
    <button data-sub="bag"><span>🎒</span>Túi đồ${v.chest ? ` <span class="dot">${v.chest}</span>` : ''}</button>
    <button data-sub="shop"><span>🛒</span>Cửa hàng</button>
  </div>
  ${b ? `<div class="muted small" style="margin:-6px 0 10px">⚗️ Đang tăng 50% EXP tới ${new Date(await getMeta('boost', 0)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>` : ''}`;
}
function bindWallet(el) {
  el.querySelectorAll('.wbar [data-sub]').forEach((b) => b.onclick = () => go('today', b.dataset.sub, b.dataset.sub === 'bag' ? 'Túi đồ' : 'Cửa hàng'));
}
async function viewBag(el) {
  await renderRpgBag(el, {
    walletBar,
    bindWallet: (root) => bindWallet(root, () => viewBag(el)),
    inv, openChest, useItem, toast, go,
  });
}
async function viewShop(el) {
  await renderRpgShop(el, {
    walletBar,
    bindWallet: (root) => bindWallet(root, () => viewShop(el)),
    wallet, spend, addItem, toast,
  });
}

/* ================= Kiểm tra đầu vào, ải Band, thi thử ================= */
let bankCache = null;
async function testBank() {
  if (!bankCache) { try { bankCache = await (await fetch('./data/tests.json')).json(); } catch { bankCache = { vocab: [], grammar: [], reading: [], listening: [] }; } }
  const extra = await getMeta('bankExtra', {}); const out = {};
  // Gói Đọc/Nghe cũng là đề (ENH-10); bỏ bài vừa làm ở Luyện tập trong 7 ngày
  const wk = Date.now() - 7 * DAY; const skip = new Set((await all('texts')).filter((t) => (t.lastDone || 0) > wk).map((t) => t.id));
  const pk = await packTestBank(skip).catch(() => ({ reading: [], listening: [] }));
  for (const k of ['vocab', 'grammar', 'reading', 'listening']) out[k] = [...(bankCache[k] || []), ...(pk[k] || []), ...(extra[k] || [])];
  return out;
}
const isTF = (o) => o && o[0] === 'True' && o[1] === 'False';
const cleanFill = (s) => norm(s).replace(/^(a|an|the)\s+/i, '').trim();
const fillMatch = (val, ans) => {
  const u = cleanFill(val); if (!u) return false;
  return (Array.isArray(ans) ? ans : [ans]).some((a) => cleanFill(a) === u);
};
const isCorrectPick = (x, pick) => x.fill ? fillMatch(pick, x.ans) : pick === x.ans;
function mcItem(sec, x, extra = {}) {
  const qid = extra.qid || bankKey(sec, x);
  if (!Array.isArray(x.options) || !x.options.length) {
    const ans = Array.isArray(x.answer) ? x.answer.map(String) : [String(x.answer ?? '')];
    return { sec, qtype: x.type || 'fill', field: x.field || '', q: x.q, fill: true, ans, explain: x.explain || '', w: x.lv || 1, qid, ...extra };
  }
  const right = x.options[typeof x.answer === 'number' ? x.answer : Math.max(0, x.options.indexOf(x.answer))];
  const opts = isTF(x.options) ? [...x.options] : shuffle(x.options);
  return { sec, qtype: x.type || 'mcq', q: x.q, opts, ans: opts.indexOf(right), explain: x.explain || '', w: x.lv || 1, qid, ...extra };
}
// Ưu tiên chọn câu/bài CHƯA làm đúng trong 14 ngày gần nhất; nếu thiếu thì lấy câu cũ nhất trước (Task 2.3)
function pickFresh(arr, n, sec, seen = {}) {
  if (!arr.length || n <= 0) return [];
  const cut = dstr(sod() - SEEN_CORRECT_DAYS * DAY);
  const fresh = []; const recent = [];
  for (const x of arr) {
    const d = seen[bankKey(sec, x)];
    if (!d || d < cut) fresh.push(x);
    else recent.push([d, x]);
  }
  recent.sort((a, b) => a[0].localeCompare(b[0]));
  return [...shuffle(fresh).slice(0, n), ...recent.slice(0, Math.max(0, n - fresh.length)).map(([, x]) => x)];
}
const pickN = (arr, n) => shuffle(arr).slice(0, n);
function passageItems(sec, p, max = 99) {
  if (!p) return [];
  const pKey = bankKey(sec === 'rea' ? 'reading' : 'listening', p);
  return p.questions.slice(0, max).map((q, i) => mcItem(sec, { ...q, lv: p.lv }, { pas: p, pasKey: pKey, first: i === 0, qid: `${pKey}|${norm(q.q)}` }));
}
async function ownItems(n) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar'); if (cards.length < 4) return [];
  return weightedPick(cards, n).map((c) => { const opts = shuffle([c, ...shuffle(cards.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3)]); return { sec: 'own', q: `“${c.front}” nghĩa là gì?`, opts: opts.map((o) => o.back), ans: opts.indexOf(c), explain: c.example || '', card: c, w: 2 }; });
}
async function buildTest(kind, lv) {
  const B = await testBank(); const seen = (await getMeta('seenCorrect', {})) || {};
  const at = (arr, l) => arr.filter((x) => x.lv === l); let items = [];
  if (kind === 'placement') {
    for (let l = 1; l <= 5; l++) items.push(...pickFresh(at(B.vocab, l), 2, 'vocab', seen).map((x) => mcItem('voc', x, { qid: bankKey('vocab', x) })), ...pickFresh(at(B.grammar, l), 2, 'grammar', seen).map((x) => mcItem('gra', x, { qid: bankKey('grammar', x) })));
    items.push(...passageItems('rea', pickFresh(at(B.reading, 2), 1, 'reading', seen)[0], 3), ...passageItems('rea', pickFresh(at(B.reading, 4), 1, 'reading', seen)[0], 3)); // đầu vào: 3 câu mỗi bài cho gọn
    items.push(...passageItems('lis', pickFresh(at(B.listening, 2), 1, 'listening', seen)[0], 3), ...passageItems('lis', pickFresh(at(B.listening, 4), 1, 'listening', seen)[0], 3));
    items.push(...SELF.map((s) => ({ sec: 'self', sk: s.sk, q: s.q, opts: s.o.map((x) => x[0]), vals: s.o.map((x) => x[1]), ans: -1 })));
  } else if (kind === 'promo') { // Thử thách thăng bậc: thiếu câu ở cấp cao thì lấy thêm cấp liền dưới
    const P = PROMO[lv]; const top = Math.max(...P.lv); const lvs = [...P.lv, ...[5, 4, 3, 2, 1].filter((l) => l < top && !P.lv.includes(l))];
    const take = (arr, n, sec) => { const out = []; for (const l of lvs) { if (out.length >= n) break; out.push(...pickFresh(at(arr, l), n - out.length, sec, seen)); } return out; };
    items.push(...take(B.vocab, P.n, 'vocab').map((x) => mcItem('voc', x, { qid: bankKey('vocab', x) })), ...take(B.grammar, P.n, 'grammar').map((x) => mcItem('gra', x, { qid: bankKey('grammar', x) })));
    for (const p of take(B.reading, P.pas, 'reading')) items.push(...passageItems('rea', p));
    for (const p of take(B.listening, P.pas, 'listening')) items.push(...passageItems('lis', p));
    items.push(...(await ownItems(4)));
  } else if (kind === 'retention') {
    const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
    const seenC = cards.filter((c) => c.seen);
    const makeOwn = (src, n) => cards.length < 4 ? [] : weightedPick(src, n).map((c) => {
      const opts = shuffle([c, ...shuffle(cards.filter((x) => x.id !== c.id && norm(x.back) !== norm(c.back))).slice(0, 3)]);
      return { sec: 'own', q: `“${c.front}” nghĩa là gì?`, opts: opts.map((o) => o.back), ans: opts.indexOf(c), explain: c.example || '', card: c, w: 1 };
    });
    if (seenC.length) items.push(...makeOwn(seenC, DISCIPLINE.testCount));
    if (items.length < DISCIPLINE.testCount && cards.length >= 4) {
      const used = new Set(items.map((x) => x.card?.id));
      items.push(...makeOwn(cards.filter((c) => !used.has(c.id)), DISCIPLINE.testCount - items.length));
    }
    if (items.length < DISCIPLINE.testCount) {
      const need = DISCIPLINE.testCount - items.length;
      const vN = Math.ceil(need / 2); const gN = need - vN;
      items.push(...pickN(B.vocab, vN).map((x) => mcItem('voc', x, { qid: bankKey('vocab', x) })), ...pickN(B.grammar, gN).map((x) => mcItem('gra', x, { qid: bankKey('grammar', x) })));
    }
  } else if (kind === 'band') {
    items.push(...pickFresh(at(B.vocab, lv), 6, 'vocab', seen).map((x) => mcItem('voc', x, { qid: bankKey('vocab', x) })), ...pickFresh(at(B.grammar, lv), 6, 'grammar', seen).map((x) => mcItem('gra', x, { qid: bankKey('grammar', x) })));
    items.push(...passageItems('rea', pickFresh(at(B.reading, lv), 1, 'reading', seen)[0]), ...passageItems('lis', pickFresh(at(B.listening, lv), 1, 'listening', seen)[0]));
    items.push(...(await ownItems(4)));
  } else {
    const est = Math.round(((await getMeta('placement', null))?.overall || 5) - 2.5); const L = Math.min(5, Math.max(2, est));
    items.push(...pickFresh(B.vocab, 8, 'vocab', seen).map((x) => mcItem('voc', x, { qid: bankKey('vocab', x) })), ...pickFresh(B.grammar, 8, 'grammar', seen).map((x) => mcItem('gra', x, { qid: bankKey('grammar', x) })));
    items.push(...passageItems('rea', pickFresh(at(B.reading, L), 1, 'reading', seen)[0] || pickFresh(B.reading, 1, 'reading', seen)[0]), ...passageItems('lis', pickFresh(at(B.listening, Math.max(1, L - 1)), 1, 'listening', seen)[0] || pickFresh(B.listening, 1, 'listening', seen)[0]));
    items.push(...(await ownItems(4)));
  }
  // giữ các câu của cùng một bài đọc/nghe đứng liền nhau; còn lại đảo thứ tự
  const loose = shuffle(items.filter((x) => (x.sec === 'voc' || x.sec === 'gra' || x.sec === 'own'))); const rest = items.filter((x) => !loose.includes(x));
  // Bậc cao (≥ 200 từ): đề Task 2 thật trong gói Viết từng bước, chọn ngẫu nhiên (ENH-10)
  let eq = ESSAYS[lv - 1] || ESSAYS[ESSAYS.length - 1];
  if (kind === 'promo' && PROMO[lv].words >= 200) { try { const t2 = (await (await fetch('./data/writing/build.json')).json()).task2 || []; if (t2.length) eq = t2[Math.floor(Math.random() * t2.length)].prompt; } catch { /* giữ đề sẵn */ } }
  const essay = kind === 'promo' && PROMO[lv].words ? [{ sec: 'wri', q: eq, min: PROMO[lv].words, ans: -1 }] : [];
  return [...loose, ...rest, ...essay];
}
const bandOf = (p) => Math.min(8, Math.max(3, Math.round((3.5 + p * 4) * 2) / 2));
let test = null;
async function startTest(kind, lv = 0) {
  const items = await buildTest(kind, lv);
  if (!items.length) return toast('Chưa tải được đề, thử lại khi có mạng');
  if (kind === 'promo') { await loadRank(); if (!statFull() || promoLocked() || lv !== RANK.tier + 1) return toast('Chưa thi được: cần đủ 100 cả 7 chỉ số, mỗi ngày thi 1 lần'); }
  test = { kind, lv, items, i: 0, picks: [], t0: Date.now() };
  if (kind === 'promo') { const P = PROMO[lv]; const mc = items.filter((x) => x.sec !== 'wri').length; test.end = Date.now() + (mc * P.sec + (P.words ? P.words * 8 : 0)) * 1000; }
  const name = kind === 'placement' ? 'Kiểm tra đầu vào' : kind === 'promo' ? `Thử thách lên Bậc ${lv}` : kind === 'band' ? `Ải Band ${GATES[lv - 1].band}` : kind === 'retention' ? 'Kiểm tra trí nhớ' : 'Thi thử';
  state.tab = 'today'; state.sub = 'test'; state.subTitle = name; render(); window.scrollTo(0, 0);
}
async function viewTest(el) {
  if (!test) return go('today', 'road', 'Lộ trình');
  const x = test.items[test.i];
  clearInterval(viewTest.tick);
  if (!x || (test.end && Date.now() >= test.end)) return finishTest(el);
  const clock = test.end ? '<span class="tag" id="tleft"></span>' : '';
  if (test.end) { // đồng hồ đếm ngược; hết giờ thì nộp, câu chưa làm tính sai
    const upd = () => {
      const ms = test.end - Date.now(); const e = document.getElementById('tleft'); if (!e || test.done) return clearInterval(viewTest.tick);
      if (ms <= 0) { clearInterval(viewTest.tick); if (x.sec === 'wri') test.essay = $('#essay')?.value ?? test.essay; return finishTest(el); }
      e.textContent = `⏱ ${Math.floor(ms / 60e3)}:${String(Math.floor(ms / 1e3) % 60).padStart(2, '0')}`; e.classList.toggle('red', ms < 60e3);
    };
    viewTest.tick = setInterval(upd, 1000); setTimeout(upd, 0);
  }
  if (x.sec === 'wri') {
    el.innerHTML = `<div class="row small muted"><span class="tag">Viết</span><span class="grow"></span>${clock}<span>Phần cuối</span></div>
    <div class="card" style="cursor:default"><div class="muted small">Writing · viết ít nhất ${x.min} từ tiếng Anh</div><div style="font-weight:600;font-size:1.02rem;margin-top:4px">${esc(x.q)}</div></div>
    <textarea id="essay" rows="10" placeholder="Viết bài của bạn bằng tiếng Anh...">${esc(test.essay || '')}</textarea>
    <div class="row small" style="margin:6px 0"><span id="wc" class="muted"></span></div>
    <button class="btn primary block" id="sub">Nộp bài</button>`;
    const wc = () => { const n = wordsOf($('#essay').value).length; $('#wc').textContent = `${n}/${x.min} từ`; $('#wc').style.color = n >= x.min ? 'var(--green)' : ''; };
    $('#essay').oninput = () => { test.essay = $('#essay').value; wc(); }; wc();
    $('#sub').onclick = () => { test.essay = $('#essay').value; test.i++; viewTest(el); };
    return;
  }
  const showPas = x.pas && (x.sec === 'rea');
  const qtLab = QTYPE_LABEL[x.qtype] || '';
  el.innerHTML = `<div class="row small muted"><span class="tag">${SEC[x.sec]}</span>${qtLab ? `<span class="tag ${x.qtype === 'match_heading' ? 'purple' : x.qtype === 'form_completion' ? 'yellow' : 'blue'}">${qtLab}</span>` : ''}<span class="grow"></span>${clock}<span>Câu ${test.i + 1}/${test.items.length}</span></div>
  <div class="progress"><i style="width:${(test.i / test.items.length) * 100}%"></i></div>
  ${showPas ? `<details class="card" ${x.first ? 'open' : ''}><summary style="font-weight:600;cursor:pointer">📖 ${esc(x.pas.title)}</summary><div class="passage" style="margin-top:8px">${esc(x.pas.text)}</div></details>` : ''}
  ${x.sec === 'lis' ? `<div class="card center"><div class="muted small" style="margin-bottom:8px">🎧 ${esc(x.pas.title)} · nghe rồi trả lời (được nghe lại)</div><button class="btn primary" id="play">▶ Nghe bài</button></div>` : ''}
  <div class="card" style="cursor:default">${x.field ? `<div class="muted small" style="margin-bottom:4px">📋 Trường cần điền: <b>${esc(x.field)}</b></div>` : ''}<div style="font-weight:600;font-size:1.05rem">${esc(x.q)}</div></div>
  ${x.fill
      ? `<div class="card"><label for="fillAns" style="margin-top:0">${x.field ? esc(x.field) : 'Nhập đáp án (không phân biệt hoa thường)'}</label><input type="text" id="fillAns" autocomplete="off" placeholder="Gõ đáp án ngắn gọn..." value="${esc(test.picks[test.i] || '')}"><button class="btn primary block" id="fillNext" style="margin-top:10px">Tiếp →</button></div>`
      : `<div class="opts">${x.opts.map((o, k) => `<button class="btn opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`}
  <p class="muted small" style="margin-top:12px">Chế độ thi: chưa hiện đáp án, xem lời giải ở cuối bài.</p>`;
  if (x.sec === 'lis') { const say = () => (x.pas.speakers ? speakDialog(dialogLines(x.pas), 0.9) : speak(x.pas.text, 0.9)); $('#play').onclick = say; if (x.first) setTimeout(say, 300); }
  if (x.fill) {
    const goNext = () => { window.speechSynthesis?.cancel(); test.picks[test.i] = ($('#fillAns').value || '').trim(); test.i++; viewTest(el); window.scrollTo(0, 0); };
    $('#fillNext').onclick = goNext;
    $('#fillAns').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } };
    $('#fillAns').focus();
  } else {
    el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { window.speechSynthesis?.cancel(); test.picks[test.i] = +b.dataset.k; test.i++; viewTest(el); window.scrollTo(0, 0); });
  }
}
async function finishTest(el) {
  const t = test; if (t.done) return showTestResult(el, t);
  t.done = true; clearInterval(viewTest.tick); window.speechSynthesis?.cancel();
  const sc = {}; // sec -> [đúng có trọng số, tổng trọng số, đúng, tổng]
  const self = {};
  const correctIds = [];
  const pasStats = new Map(); // pasKey -> { ok, tot }
  t.items.forEach((x, i) => {
    if (x.sec === 'self') { self[x.sk] = x.vals[t.picks[i]] ?? 4.5; return; }
    if (x.sec === 'wri') return;
    const ok = isCorrectPick(x, t.picks[i]);
    const s = (sc[x.sec] ||= [0, 0, 0, 0]); s[0] += ok ? x.w : 0; s[1] += x.w; s[2] += ok ? 1 : 0; s[3]++;
    if (ok && x.qid && x.sec !== 'own') correctIds.push(x.qid);
    if (x.pasKey) { const ps = pasStats.get(x.pasKey) || { ok: 0, tot: 0 }; ps.tot++; if (ok) ps.ok++; pasStats.set(x.pasKey, ps); }
    if (!ok && x.card) markWeak(x.card);
  });
  for (const [pk, ps] of pasStats.entries()) if (ps.tot > 0 && ps.ok === ps.tot) correctIds.push(pk);
  if (correctIds.length) {
    const today = dstr(); const pruneBefore = dstr(sod() - 60 * DAY);
    await updateMeta('seenCorrect', (m) => {
      for (const id of correctIds) m[id] = today;
      for (const [k, v] of Object.entries(m)) if (v < pruneBefore) delete m[k];
    }, {});
  }
  const p = (k) => (sc[k] ? sc[k][0] / sc[k][1] : null);
  const raw = Object.values(sc).reduce((a, s) => a + s[2], 0), tot = Object.values(sc).reduce((a, s) => a + s[3], 0);
  t.score = tot ? raw / tot : 0; t.raw = raw; t.tot = tot; t.sc = sc;
  if (t.kind !== 'placement' && t.tot >= 6 && t.score >= 0.75) {
    const drop = await rollRareEggDrop('hard_test');
    if (drop.dropped) toast('🎊 HÊN XUI CỰC ĐỈNH! Vượt bài test khó rớt ngay 1x 🥚 Trứng Linh Thú Bí Ẩn vào Túi đồ!', 5200);
  }
  const res = await getMeta('tests', {});
  const sk = { voc: sc.voc?.[2] || 0, gra: sc.gra?.[2] || 0, rea: sc.rea?.[2] || 0, lis: sc.lis?.[2] || 0 }; sk.voc += sc.own?.[2] || 0;
  if (t.kind === 'placement') {
    const b = { voc: bandOf(p('voc') ?? 0), gra: bandOf(p('gra') ?? 0), rea: bandOf(p('rea') ?? 0), lis: bandOf(p('lis') ?? 0) };
    b.spe = Math.round(((self.spe * 2 + b.voc + b.gra) / 4) * 2) / 2; b.wri = Math.round(((self.wri * 2 + b.voc + b.gra) / 4) * 2) / 2; b.pro = self.pro ?? 4.5;
    const overall = Math.round(((b.lis + b.rea + b.wri + b.spe) / 4) * 2) / 2;
    const focus = Object.entries(b).sort((a, c) => a[1] - c[1]).slice(0, 2).map(([k]) => k);
    const first = !(await getMeta('placement', null));
    const placementNow = { date: dstr(), bands: b, overall, focus, start: (await getMeta('placement', null))?.start || dstr(), expGranted: true };
    await setMeta('placement', placementNow);
    t.bands = b; t.overall = overall; t.focus = focus;
    // Phase 22.1: đặt bậc nhân vật theo Band ước tính (chỉ nâng) + đồng bộ 7 STAT theo band từng kỹ năng
    let seedInfo = null;
    const rSeed = await updateMeta('rank', (r) => {
      const res = seedRankFromPlacement({ tier: 0, st: blankSt(), promo: {}, ...(r || {}) }, placementNow, dstr());
      seedInfo = res;
      return res.rank;
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...rSeed, st: { ...blankSt(), ...rSeed.st }, promo: rSeed.promo || {} };
    t.seed = seedInfo?.seeded ? { from: seedInfo.fromTier, to: seedInfo.toTier } : null;
    const earnedExp = Math.round(150 * Math.max(0.2, t.score));
    const skPool = Object.values(sk).some((v) => v > 0) ? sk : 'all';
    t.reward = first ? { sk: skPool, exp: earnedExp, gold: 150, chest: 1 } : { gold: 40 }; // lần đầu thưởng EXP theo tỷ lệ đúng vào 4 kỹ năng đã thi; làm lại chỉ nhận vàng nhỏ
  } else if (t.kind === 'promo') {
    const P = PROMO[t.lv]; const essay = t.items.find((x) => x.sec === 'wri'); const w = wordsOf(t.essay || '');
    t.words = w.length; t.wordsOk = !essay || (w.length >= essay.min && new Set(w.map((x) => x.toLowerCase())).size >= w.length * 0.4);
    const pct = Math.round(t.score * 100); t.need = P.pass; t.pass = pct >= P.pass && t.wordsOk;
    if (w.length) await bump('words', w.length);
    const r = await updateMeta('rank', (r) => {
      r.promo = r.promo || {}; r.promo.tries = (r.promo.tries || 0) + 1; r.promo.best = Math.max(r.promo.best || 0, pct);
      if (t.pass && (r.tier || 0) + 1 === t.lv) { r.tier = t.lv; r.st = blankSt(); r.promo = { passed: { ...(r.promo.passed || {}), [t.lv]: dstr() } }; } else if (!t.pass) r.promo.failDay = dstr();
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...r, promo: r.promo || {} }; t.reward = t.pass ? { gold: 200 * t.lv, gems: t.lv, chest: 1 } : {};
  } else if (t.kind === 'retention') {
    const R = curRule();
    const pass = t.score >= R.testPass;
    t.pass = pass; t.need = Math.round(R.testPass * 100); t.reward = {};
    if (!pass) t.penalty = await penalize({ exp: R.testFailExp, gold: R.testFailGold, statPct: R.testFailStatPct, minStatDrop: R.testFailMin });
    PENDING_TEST = false;
    await updateMeta('discipline', (d) => {
      d.pendingTest = null;
      d.history = [...(d.history || []), { day: dstr(), type: pass ? 'test_pass' : 'test_fail', score: Math.round(t.score * 100), ...(t.penalty || {}) }].slice(-30);
    }, blankDisc());
  } else if (t.kind === 'band') {
    const key = 'band' + t.lv; const r = (res[key] ||= {}); const pass = t.score >= 0.7; const firstPass = pass && !r.passed;
    r.best = Math.max(r.best || 0, Math.round(t.score * 100)); r.tries = (r.tries || 0) + 1; if (pass) r.passed = r.passed || dstr();
    const lvx = t.lv; const today = r.day === dstr(); r.day = dstr();
    t.pass = pass;
    t.reward = firstPass ? { sk, exp: 60 * lvx, gold: 150 * lvx, gems: lvx + 1, chest: 1 } : today ? { sk, exp: Math.round(5 * lvx * t.score), gold: 0 } : { sk, exp: Math.round(20 * lvx * t.score), gold: Math.round(40 * lvx * t.score) };
    t.firstPass = firstPass;
  } else {
    const r = (res.mock ||= { list: [] }); const today = r.day === dstr(); r.day = dstr();
    r.list = [...(r.list || []), { date: dstr(), pct: Math.round(t.score * 100), band: bandOf(t.score) }].slice(-30);
    await logAdd('mock');
    // Phase 22.2: Thi thử cộng STAT theo % đúng từng phần (trần mỗi ngày)
    let mockGains = {};
    const rMock = await updateMeta('rank', (r0) => {
      const res = applyMockStats({ tier: 0, st: blankSt(), promo: {}, ...(r0 || {}) }, sc, dstr());
      mockGains = res.gains;
      return res.rank;
    }, { tier: 0, st: blankSt(), promo: {} });
    RANK = { ...rMock, st: { ...blankSt(), ...rMock.st }, promo: rMock.promo || {} };
    t.statGains = mockGains;
    t.reward = today ? { sk, exp: Math.round(20 * t.score), gold: Math.round(20 * t.score) } : { sk, exp: Math.round(80 * t.score), gold: Math.round(200 * t.score), gems: t.score >= 0.8 ? 2 : t.score >= 0.6 ? 1 : 0 };
  }
  await setMeta('tests', res);
  await grant(t.reward); await tally('tests');
  if (t.kind === 'promo' && t.pass) showRankUp(t.lv);
  if (t.kind === 'placement' && t.seed) showSeedUp(t.seed.from, t.seed.to, t.overall);
  await checkQuests();
  showTestResult(el, t);
}
function showTestResult(el, t) {
  const rows = Object.entries(t.sc).map(([k, s]) => `<div class="statrow"><span class="sn">${SEC[k]}</span><span class="sb"><i style="width:${(s[2] / s[3]) * 100}%;background:var(--blue)"></i></span><b style="width:44px">${s[2]}/${s[3]}</b></div>`).join('');
  const head = t.kind === 'placement'
    ? `<div style="font-size:2.4rem">🧭</div><div style="font-size:1.25rem;font-weight:700">Ước tính Band ${t.overall}</div><p class="muted small">Đây là ước tính sơ bộ từ ${t.tot} câu, chưa thay thế bài thi thật. Nói và Viết dựa một phần vào phần tự đánh giá.</p>${t.seed ? `<div class="callout yellow" style="margin-top:10px;text-align:left"><div class="ci">⚔️</div><div class="grow small"><b>Nhân vật thức tỉnh:</b> Bậc ${t.seed.from} → <b>Bậc ${t.seed.to} · Band ${fb(TIERS[t.seed.to].band)}</b>. 7 chỉ số đã đặt theo kết quả từng kỹ năng.</div></div>` : (RANK.tier > 0 ? `<p class="muted small">Nhân vật giữ <b>Bậc ${RANK.tier} · Band ${fb(TIERS[RANK.tier].band)}</b> (bậc chỉ nâng, không hạ).</p>` : '')}`
    : t.kind === 'promo'
      ? `<div style="font-size:2.4rem">${t.pass ? '👑' : '💪'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? `Lên Bậc ${t.lv} · Band ${fb(TIERS[t.lv].band)}!` : 'Chưa đỗ thử thách lần này'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% · cần ${t.need}%${t.items.some((x) => x.sec === 'wri') ? ` · Viết ${t.words} từ ${t.wordsOk ? '✓' : `✗ (cần ${PROMO[t.lv].words} từ, không lặp từ quá nhiều)`}` : ''}${t.pass ? '' : ' · thi lại từ ngày mai, chỉ số vẫn giữ'}</p>`
      : t.kind === 'retention'
        ? `<div style="font-size:2.4rem">${t.pass ? '🛡️' : '⚠️'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? 'Vượt qua kiểm tra trí nhớ!' : 'Chưa nhớ chắc — đã áp phạt nặng'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% (${t.raw}/${t.tot}) · cần ${t.need}%${t.pass ? ' · không bị phạt thêm, giữ nhịp 3 phiên/ngày nhé!' : ' · các từ sai đã được đưa về Ôn tập hôm nay.'}</p>${!t.pass && t.penalty ? `<div class="penlist"><div>📉 Đã trừ: <b>${[t.penalty.expLost && `-${t.penalty.expLost} EXP`, t.penalty.goldLost && `-${t.penalty.goldLost} 🪙`, t.penalty.statLost && `-${t.penalty.statLost} chỉ số/kỹ năng`].filter(Boolean).join(' · ') || 'Đã chạm sàn 0'}</b></div>${t.penalty.demoted > 0 ? `<div>⬇️ <b>Tụt bậc:</b> Bậc ${t.penalty.fromTier} → <b>Bậc ${t.penalty.toTier}</b> (Band ${fb(TIERS[t.penalty.toTier].band)})</div>` : ''}</div>` : ''}`
        : t.kind === 'band'
          ? `<div style="font-size:2.4rem">${t.pass ? '🎓' : '💪'}</div><div style="font-size:1.25rem;font-weight:700">${t.pass ? `Vượt ải Band ${GATES[t.lv - 1].band}!` : 'Chưa qua ải lần này'}</div><p class="muted small">Đúng ${Math.round(t.score * 100)}% · cần 70% để qua${t.firstPass ? ' · mở khoá ải tiếp theo' : ''}</p>`
          : `<div style="font-size:2.4rem">📝</div><div style="font-size:1.25rem;font-weight:700">Đúng ${Math.round(t.score * 100)}% · ước tính Band ${bandOf(t.score)}</div><p class="muted small">Ước tính phần Nghe/Đọc/Từ vựng, chưa chấm Nói và Viết.</p>${t.statGains ? `<p class="small" style="margin:6px 0 0">${Object.keys(t.statGains).length ? `📈 Chỉ số nhân vật: ${Object.entries(t.statGains).map(([k, g]) => `${SKILLS[k].em} ${SKILLS[k].name} +${g}`).join(' · ')}` : '📈 Hôm nay đã đạt trần chỉ số từ Thi thử — mai thi tiếp để cộng thêm.'}</p>` : ''}`;
  const wrong = t.items.map((x, i) => [x, t.picks[i]]).filter(([x, k]) => x.sec !== 'self' && x.sec !== 'wri' && !isCorrectPick(x, k));
  const leftBtn = t.kind === 'retention' && !t.pass && wrong.length ? '<button class="btn grow" id="road">🗂️ Ôn từ vừa sai</button>' : '<button class="btn grow" id="road">Xem lộ trình</button>';
  el.innerHTML = `<div class="hero center" style="padding:22px 16px">${head}${rewardText(t.reward) ? `<div class="rwline">${rewardText(t.reward)}</div>` : ''}</div>
  ${rows}
  ${t.bands ? `<div class="section">Chỉ số khởi điểm</div><div class="list">${Object.entries(t.bands).map(([k, b]) => `<div class="item row"><span>${SKILLS[k].em}</span><span class="grow">${SKILLS[k].name}</span><b>Band ~${b}</b>${t.focus.includes(k) ? '<span class="tag purple">Trọng tâm</span>' : ''}</div>`).join('')}</div>
    <div class="callout blue" style="margin-top:12px"><div class="ci">🎯</div><div class="grow small">Nhiệm vụ của ${t.focus.map((k) => SKILLS[k].name).join(' và ')} được thưởng x1.5 để kéo kỹ năng yếu lên. Xem chi tiết ở Lộ trình.</div></div>` : ''}
  ${wrong.length ? `<div class="section">Xem lại câu sai (${wrong.length})</div>${wrong.map(([x, k]) => `<div class="card"><div class="muted small">${SEC[x.sec]}${QTYPE_LABEL[x.qtype] ? ' · ' + QTYPE_LABEL[x.qtype] : ''}${x.pas ? ' · ' + esc(x.pas.title) : ''}</div><div style="font-weight:600">${esc(x.q)}</div>
    <div class="small" style="color:var(--red)">Bạn chọn: ${esc(x.fill ? (k || '—') : (x.opts[k] ?? '—'))}</div><div class="small" style="color:var(--green)">Đáp án: ${esc(x.fill ? x.ans.join(' / ') : x.opts[x.ans])}</div>${x.explain ? `<div class="explain">${esc(x.explain)}</div>` : ''}
    ${x.sec === 'lis' && x.first !== undefined ? `<details class="small"><summary>Lời bài nghe</summary>${esc(x.pas.text)}</details>` : ''}</div>`).join('')}` : ''}
  <div class="row" style="margin-top:12px">${leftBtn}<button class="btn primary grow" id="home">Về Hôm nay</button></div>`;
  $('#road').onclick = () => { const rev = t.kind === 'retention' && !t.pass && wrong.length; test = null; rev ? go('review') : go('today', 'road', 'Lộ trình'); };
  $('#home').onclick = () => { test = null; go('today'); };
}

/* ================= Lộ trình ================= */
const round05 = (x) => Math.round(Math.max(0, Math.min(9, x)) * 2) / 2;
function estimateBands(pl, R = RANK) {
  const curB = TIERS[R.tier]?.band ?? 0;
  const nxtB = TIERS[Math.min(TOP, R.tier + 1)]?.band ?? 8.5;
  const step = Math.max(0.5, nxtB - curB);
  const skills = {};
  for (const k of STATS) {
    const fromTier = round05(curB + ((R.st?.[k] || 0) / 100) * step);
    skills[k] = pl?.bands?.[k] != null ? round05(pl.bands[k]) : fromTier;
  }
  const estBand = pl?.overall != null
    ? round05(pl.overall)
    : round05(STATS.reduce((s, k) => s + skills[k], 0) / STATS.length);
  return { estBand, skills };
}
async function saveReportSnapshot() {
  const h = await hero(); const pl = await getMeta('placement', null); const res = await getMeta('tests', {});
  const log = await getMeta('log', {}); const disc = await disciplineState();
  const { estBand, skills } = estimateBands(pl, RANK);
  const mocks = res.mock?.list || [];
  const slots7 = Array.from({ length: 7 }, (_, i) => dstr(Date.now() - (6 - i) * DAY))
    .reduce((n, k) => n + (Array.isArray(disc.slots?.[k]) ? disc.slots[k].filter(Boolean).length : 0), 0);
  const week = dstr(weekStart());
  const snap = {
    date: dstr(),
    week,
    tier: RANK.tier,
    tierBand: TIERS[RANK.tier].band,
    estBand,
    skills,
    mockPct: mocks.length ? mocks[mocks.length - 1].pct : null,
    exp: Math.round(totalXP(h)),
    streak: streak(log),
    slots7,
  };
  await updateMeta('reports', (arr) => {
    const list = Array.isArray(arr) ? arr.filter((x) => x && x.week !== week) : [];
    list.push(snap);
    list.sort((a, b) => String(a.week || a.date).localeCompare(String(b.week || b.date)));
    return list.slice(-26);
  }, []);
  return snap;
}
async function viewRoad(el) {
  const pl = await getMeta('placement', null); const S2 = await settings(); const target = S2.target || 6.5; const res = await getMeta('tests', {});
  const rawPlan = await getMeta('weekPlan', null);
  const activePlan = isPlanActive(rawPlan) ? rawPlan : null;
  const focus = await focusSkills();
  const reports = (await getMeta('reports', [])) || [];
  const R = RANK; const nt = R.tier + 1; const P = PROMO[nt]; const canPromo = P && statFull(R) && !promoLocked(R);
  const promoHTML = !P ? '<div class="callout"><div class="ci">👑</div><div class="grow small">Bạn đã ở bậc cao nhất (God, Band 8.5).</div></div>'
    : `<div class="qrow" ${canPromo ? 'data-promo' : ''} style="${canPromo ? '' : 'opacity:.6'}"><div class="qic">${statFull(R) ? (promoLocked(R) ? '⏳' : '⚔️') : '🔒'}</div>
      <div class="grow"><div class="qt">Thử thách lên Bậc ${nt} · Band ${fb(TIERS[nt].band)}</div><div class="muted small" style="margin-top:3px">${promoSpec(nt)}</div>
      <div class="muted small">${statFull(R) ? (promoLocked(R) ? 'Đã thi hôm nay, mai thi lại' : 'Đủ chỉ số, thi được rồi') : `Cần cả 7 chỉ số đạt 100 (hiện trung bình ${Math.floor(statAvg(R))}%)`}${R.promo?.tries ? ` · đã thi ${R.promo.tries} lần, tốt nhất ${R.promo.best}%` : ''}</div></div>
      <div class="qrw"><span>+${Math.round(200 * nt * (1 + 0.1 * nt))} 🪙</span><span>+${nt} 💎</span><span>+1 🎁</span></div>${canPromo ? '<button class="btn qgo">→</button>' : ''}</div>`;
  const mocks = res.mock?.list || [];
  let plan = '';
  if (pl) {
    const months = Math.max(0, Math.floor((sod() - new Date(pl.start + 'T00:00').getTime()) / (30.4 * DAY)));
    const cur = PHASES.findIndex(([a, b]) => months >= a && months < b);
    plan = `<div class="hero"><div class="row"><div class="grow"><div class="muted small">Ước tính hiện tại</div><div style="font-size:1.6rem;font-weight:700">Band ${pl.overall}</div></div><div style="text-align:right"><div class="muted small">Mục tiêu</div><div style="font-size:1.6rem;font-weight:700">${target}</div></div></div>
      <div class="xpbar"><i style="width:${Math.min(100, ((pl.overall - 3) / (target - 3)) * 100)}%"></i></div><div class="muted small">Đo lần cuối ${new Date(pl.date + 'T00:00').toLocaleDateString('vi-VN')} · làm lại sau 30 ngày để cập nhật</div></div>
    <div class="section">Kỹ năng</div>
    ${Object.entries(pl.bands).map(([k, b]) => `<div class="statrow"><span class="sn">${SKILLS[k].em} ${SKILLS[k].name}</span><span class="sb"><i style="width:${Math.min(100, ((b - 3) / (target - 3)) * 100)}%;background:${SKILLS[k].color}"></i></span><b style="width:40px">${b}</b></div>`).join('')}
    ${focus.length ? `<div class="callout blue" style="margin-top:10px"><div class="ci">🎯</div><div class="grow small">Trọng tâm${activePlan?.focus?.length ? ' tuần này (theo kế hoạch Claude)' : ''}: <b>${focus.map((k) => SKILLS[k].name).join(', ')}</b>. Nhiệm vụ của các kỹ năng này được thưởng x1.5.</div></div>` : ''}
    <div class="section">Các giai đoạn</div>
    <div class="list one-col">${PHASES.map(([a, b, n, d], i) => `<div class="item row" style="${i === cur ? 'background:var(--blue-bg)' : ''}"><span>${i < cur ? '✅' : i === cur ? '📍' : '⬜'}</span><div class="grow"><div style="font-weight:600">Tháng ${a + 1}–${b}: ${n}</div><div class="muted small">${d}</div></div></div>`).join('')}</div>`;
  } else {
    plan = `<div class="callout yellow"><div class="ci">🧭</div><div class="grow small">Làm bài <b>kiểm tra đầu vào</b> (khoảng 15–20 phút, 35 câu) để app đo chỉ số từng kỹ năng, đặt chỉ số khởi điểm cho nhân vật và chọn kỹ năng trọng tâm.</div></div>`;
  }
  const wpBox = activePlan
    ? `<div class="wpcard"><div class="row" style="justify-content:space-between"><b>📅 Kế hoạch tuần đang áp dụng</b><span class="tag blue">${activePlan.week} → ${activePlan.weekEnd}</span></div>
      ${activePlan.note ? `<p class="small muted" style="margin:6px 0">${esc(activePlan.note)}</p>` : ''}
      <div class="small" style="margin-top:4px">${activePlan.focus?.length ? `Trọng tâm: <b>${activePlan.focus.map((k) => SKILLS[k].name).join(', ')}</b>` : ''}${activePlan.focus?.length && activePlan.quests?.length ? ' · ' : ''}${activePlan.quests?.length ? `${activePlan.quests.length} nhiệm vụ tuần riêng` : ''}</div>
      ${activePlan.unitRefs?.length ? `<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${activePlan.unitRefs.map((n) => `<button class="btn small" data-wpunit="${n}">📘 Học Unit ${n} · Band 4–5</button>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:8px"><button class="btn small" id="wpViewQ">Xem nhiệm vụ tuần</button><button class="btn small" id="wpClear">Quay về mặc định</button></div></div>`
    : rawPlan
      ? `<p class="muted small">Kế hoạch tuần ${esc(rawPlan.week)} → ${esc(rawPlan.weekEnd)} đã kết thúc — app đã tự quay về trọng tâm và nhiệm vụ mặc định.</p>`
      : '';
  const repChart = reports.length >= 2
    ? bandChartSVG(reports, target, SKILLS)
    : reports.length === 1
      ? `<div class="callout"><div class="ci">📈</div><div class="grow small">Đã lưu báo cáo tuần <b>${esc(reports[0].week)}</b> (Band ước tính <b>${fb(reports[0].estBand)}</b>). Lưu thêm ít nhất 1 tuần nữa để vẽ biểu đồ Band ước tính theo tuần.</div></div>`
      : `<p class="muted small" style="margin-top:0">Mỗi lần bấm <b>Sao chép báo cáo cho Claude</b>, app tự lưu mốc tóm tắt của tuần đó để vẽ biểu đồ Band ước tính (kèm trong bản sao lưu).</p>`;
  const repHist = reports.length
    ? `<details class="toggle" style="margin-top:8px"><summary>📊 Lịch sử báo cáo tuần (${reports.length} tuần)</summary>
        <div class="list" style="margin-top:6px">${[...reports].reverse().map((r) => `<div class="item row small"><div class="grow"><b>Tuần ${esc(r.week || r.date)}</b> <span class="muted">(${esc(r.date)})</span><div class="muted">Bậc ${r.tier} · ${r.exp} EXP · chuỗi ${r.streak} ngày · ${r.slots7 ?? 0}/21 phiên</div></div><span class="tag blue">~${fb(r.estBand)}</span></div>`).join('')}</div></details>`
    : '';
  el.innerHTML = `${plan}
  <div class="section">📈 Tiến độ Band ước tính</div>
  ${repChart}
  ${repHist}
  <div class="section">Bài kiểm tra</div>
  ${questRow({ em: '🧭', t: pl ? 'Kiểm tra lại đầu vào' : 'Kiểm tra đầu vào', need: 1, d: 'vua' }, pl ? 1 : 0, false, pl ? { gold: 40 } : { exp: 150, gold: 150, chest: 1 }, 'placement')}
  ${questRow({ em: '📝', t: 'Thi thử tổng hợp', need: 1, d: 'tt' }, 0, false, { exp: 80, gold: 200, gems: 2 }, 'mock')}
  ${mocks.length ? `<p class="muted small">Thi thử gần đây: ${mocks.slice(-5).map((m) => `${m.pct}% (~${m.band})`).join(' · ')}</p>` : ''}
  <div class="section">Thăng bậc</div><p class="muted small" style="margin-top:0">Bậc ${R.tier} · ${TIERS[R.tier].name} · Band ${fb(TIERS[R.tier].band)}. Đủ 100 cả 7 chỉ số thì thi; có giờ, khó dần như IELTS. Trượt thì mai thi lại, không mất chỉ số.</p>
  ${promoHTML}
  <div class="section">Gửi tiến độ & Kế hoạch tuần với Claude</div>
  <p class="muted small" style="margin-top:0">App không tự gửi được dữ liệu (không có máy chủ). Bấm nút dưới để sao chép báo cáo (đồng thời lưu mốc tuần vào lịch sử), rồi dán cho Claude để nhận kế hoạch tuần JSON.</p>
  <button class="btn block" id="report">📋 Sao chép báo cáo cho Claude</button>
  <button class="btn block" id="wpRules" style="margin-top:6px">📜 Chỉ sao chép luật JSON (gửi kèm cho mọi AI)</button>
  <p class="muted small" style="margin:6px 0 0">Báo cáo đã kèm sẵn <b>luật trả về JSON</b> (mã kỹ năng, chỉ số, độ khó, ví dụ mẫu) nên Claude, ChatGPT hay Gemini đều trả đúng ngay lần đầu.</p>
  ${wpBox}
  <details class="toggle" style="margin-top:10px" id="wpDetails"><summary>📅 Nhập kế hoạch tuần JSON từ Claude</summary>
    <p class="muted small" style="margin:6px 0">Dán nguyên câu trả lời của AI (app tự lọc khối JSON, tự sửa lỗi nhỏ như <code>medium</code> → <code>vua</code>, <code>writing_words</code> → <code>words</code>). Phần thưởng cố định theo độ khó và nhiệm vụ chỉ tự hoàn thành khi bạn học thật.</p>
    <textarea id="wpJson" placeholder='{"week":"${mondayOf()}","focus":["lis","wri"],"quests":[{"title":"Nghe 4 bài","metric":"listening","need":4,"d":"kho"}]}'></textarea>
    <div id="wpCheck" class="wp-check" hidden></div>
    <div class="row" style="margin-top:8px"><button class="btn primary grow" id="wpApply">Áp dụng kế hoạch tuần</button><button class="btn" id="wpSample">Dùng mẫu</button></div>
  </details>
  <label for="tgt">Band mục tiêu</label><select id="tgt">${[5.5, 6, 6.5, 7, 7.5, 8].map((b) => `<option ${b === target ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  const ph = el.querySelector('[data-qk="placement"]'); if (ph) ph.onclick = () => { if (pl && sod() - new Date(pl.date + 'T00:00').getTime() < 30 * DAY && !confirm('Bạn đã kiểm tra trong 30 ngày qua. Làm lại sẽ cập nhật ước tính Band và trọng tâm (không cộng thêm EXP). Tiếp tục?')) return; startTest('placement'); };
  const mk = el.querySelector('[data-qk="mock"]'); if (mk) mk.onclick = () => startTest('mock');
  const pr = el.querySelector('[data-promo]'); if (pr) pr.onclick = () => startTest('promo', RANK.tier + 1);
  $('#report').onclick = shareReport;
  $('#wpViewQ') && ($('#wpViewQ').onclick = () => { state.qtab = 'week'; go('today', 'quests', 'Nhiệm vụ'); });
  el.querySelectorAll('[data-wpunit]').forEach((b) => { b.onclick = () => go('library', 'band45', 'Ôn Tập Trung Band 4–5'); });
  $('#wpClear') && ($('#wpClear').onclick = async () => { await setMeta('weekPlan', null); toast('Đã quay về trọng tâm và nhiệm vụ mặc định'); viewRoad(el); });
  $('#wpApply').onclick = async () => {
    const box = $('#wpCheck');
    const show = (html) => { box.hidden = false; box.innerHTML = html; };
    let obj;
    try { obj = extractJsonObject($('#wpJson').value); }
    catch {
      show('<div class="wp-err">❌ Không tìm thấy khối JSON hợp lệ (thiếu ngoặc hoặc sai dấu phẩy). Hãy dán lại toàn bộ câu trả lời của AI.</div>');
      return toast('Mã JSON kế hoạch tuần chưa đúng cú pháp.', 3500);
    }
    const pre = validateWeekPlan(obj);
    if (!pre.ok) {
      show(`<div class="wp-err"><b>❌ Còn ${pre.errors.length} lỗi cần AI sửa:</b><ul>${pre.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>${pre.fixes.length ? `<div class="wp-fix"><b>✅ Đã tự sửa ${pre.fixes.length} lỗi nhỏ</b></div>` : ''}<button class="btn block" id="wpCopyFix" style="margin-top:8px">📋 Sao chép lỗi để gửi lại AI</button>`);
      $('#wpCopyFix').onclick = async () => { const tx = fixRequestText(pre); try { await navigator.clipboard.writeText(tx); toast('Đã sao chép danh sách lỗi + luật JSON — dán lại cho AI nhé!', 3500); } catch { download(`sua-json-${dstr()}.txt`, tx, 'text/plain'); } };
      return toast(`Kế hoạch còn ${pre.errors.length} lỗi — xem chi tiết bên dưới.`, 3500);
    }
    try {
      const r = await importWeekPlan(obj);
      const notes = [...(r.fixes || []).map((f) => `✅ ${f}`), ...(r.warnings || []).map((w) => `⚠️ ${w}`)];
      toast(`Đã áp dụng kế hoạch tuần ${r.plan.week}${r.cards ? ` (+${r.cards} thẻ)` : ''}${notes.length ? ` · tự sửa ${r.fixes.length} mục` : ''}`, 3800);
      updateBadge();
      viewRoad(el);
    } catch (e) { toast('Kế hoạch chưa hợp lệ: ' + e.message, 4000); }
  };
  $('#wpRules').onclick = async () => {
    const tx = aiContractText({ focus: await focusSkills(), week: mondayOf() });
    try { await navigator.clipboard.writeText(tx); toast('Đã sao chép luật JSON — dán kèm khi nhờ AI lập kế hoạch tuần.', 3500); }
    catch { download(`luat-json-ke-hoach-tuan-${dstr()}.txt`, tx, 'text/plain'); }
  };
  $('#wpSample').onclick = async () => {
    try {
      const sample = await (await fetch('./data/sample-weekplan.json')).json();
      sample.week = mondayOf();
      $('#wpJson').value = JSON.stringify(sample, null, 2);
      toast('Đã điền kế hoạch mẫu cho tuần này — bấm Áp dụng để dùng.');
    } catch { toast('Không tải được kế hoạch mẫu.'); }
  };
  $('#tgt').onchange = async (e) => { const s = await settings(); s.target = +e.target.value; await setMeta('settings', s); viewRoad(el); };
}
async function reportText() {
  const h = await hero(); const pl = await getMeta('placement', null); const res = await getMeta('tests', {}); const log = await getMeta('log', {});
  const cards = await all('cards'); const S2 = await settings(); const w = await wallet(); const tot = await getMeta('totals', {});
  const disc = await disciplineState();
  const writings = (await getMeta('writings', [])) || [];
  const latestW = writings[writings.length - 1];
  const wBlock = latestW ? `\nBài viết gần nhất (${latestW.date || dstr(latestW.at)} · ${latestW.task || 'Writing'} · ${latestW.words} từ):
Đề: ${latestW.prompt}${latestW.rubric ? `\nTự chấm ước tính: ${/task\s*1/i.test(String(latestW.task || '')) ? 'TA' : 'TR'} ${latestW.rubric.tr}, CC ${latestW.rubric.cc}, LR ${latestW.rubric.lr}, GRA ${latestW.rubric.gra} (tổng ước tính ~${latestW.rubric.overall})` : ''}
Nội dung:\n${String(latestW.text || '').slice(0, 2200)}` : '';
  const slots7 = Array.from({ length: 7 }, (_, i) => dstr(Date.now() - (6 - i) * DAY)).reduce((n, k) => n + (Array.isArray(disc.slots?.[k]) ? disc.slots[k].filter(Boolean).length : 0), 0);
  const pen7 = (disc.history || []).slice(-5).map((h) => h.type ? `${h.day} test ${h.score}%${h.type === 'test_fail' ? ' (phạt)' : ' (đạt)'}` : `${h.day} nghỉ ${h.missedDays}ng/thiếu ${h.missedSlots} phiên${h.demoted ? ` tụt Bậc ${h.toTier}` : ''}`).join('; ');
  const last7 = Array.from({ length: 7 }, (_, i) => dstr(Date.now() - (6 - i) * DAY)).map((k) => { const x = log[k] || {}; const sl = Array.isArray(disc.slots?.[k]) ? disc.slots[k].filter(Boolean).length : 0; return `- ${k} (${sl}/3 phiên): ôn ${x.reviews || 0} thẻ, game ${x.games || 0}, ngữ pháp ${x.grammar || 0}, nghe ${x.listening || 0}, đọc ${x.reading || 0}, nói ${x.speak || 0}, viết ${x.words || 0} từ, phát âm ${x.pron || 0}, IPA ${x.ipa || 0}${x.frozen && !studied(x) ? ' (bùa giữ chuỗi)' : ''}`; }).join('\n');
  const weak = cards.filter((c) => c.type !== 'grammar' && (c.hard || (c.lapses || 0) >= 2 || (c.weak || 0) > 0)).sort((a, b) => ((b.lapses || 0) + (b.weak || 0)) - ((a.lapses || 0) + (a.weak || 0))).slice(0, 20).map((c) => `${c.front} (${c.back})`);
  const lessons = [...new Set(cards.map((c) => c.lesson))];
  const pf = profileOf(h.profile, h.gender);
  return `BÁO CÁO HỌC IELTS · ${dstr()}
Nhân vật: ${h.name} (${h.gender === 'female' ? 'Nữ' : 'Nam'} · ${pf.name}), Bậc ${RANK.tier} (Band ${fb(TIERS[RANK.tier].band)}), ${Math.round(totalXP(h))} EXP trọn đời · vàng ${w.gold}, kim cương ${w.gems} · chuỗi ${streak(log)} ngày
Mục tiêu: Band ${S2.target || 6.5}
Chỉ số bậc này (0–100): ${STATS.map((k) => `${SKILLS[k].name} ${pts(RANK.st[k] || 0)}`).join(', ')}${RANK.promo?.tries ? ` · thử thách thăng bậc: ${RANK.promo.tries} lần, tốt nhất ${RANK.promo.best}%` : ''}
${pl ? `Kiểm tra đầu vào (${pl.date}): ước tính Band ${pl.overall}; ${Object.entries(pl.bands).map(([k, b]) => `${SKILLS[k].name} ${b}`).join(', ')}; trọng tâm ${pl.focus.map((k) => SKILLS[k].name).join(', ')}` : 'Chưa làm kiểm tra đầu vào'}
Thi thử: ${(res.mock?.list || []).slice(-5).map((m) => `${m.date} ${m.pct}%`).join(', ') || 'chưa có'}
Kho: ${cards.filter((c) => c.type === 'vocab').length} từ, ${cards.filter((c) => c.type === 'colloc').length} collocation, ${cards.filter((c) => c.type === 'grammar').length} câu ngữ pháp, ${lessons.length} bài (${lessons.slice(-5).join('; ')})
Đã nhớ chắc: ${cards.filter((c) => c.seen && c.state !== 'learning' && rungOf(c) >= 3).length} thẻ · nhiệm vụ đã xong: ${tot.quests || 0} · boss đã hạ: ${tot.boss || 0}
Kỷ luật 7 ngày: ${slots7}/21 phiên${disc.pendingTest?.active ? ' · ĐANG NỢ bài kiểm tra trí nhớ' : ''}${pen7 ? ` · gần đây: ${pen7}` : ''}
7 ngày qua:
${last7}
Từ hay sai: ${weak.join(', ') || 'chưa có'}${wBlock}
Nhờ Claude: ${latestW ? 'chấm bài viết gần nhất theo 4 tiêu chí IELTS (TR, CC, LR, GRA), sửa lỗi và gợi ý nâng cấp; đồng thời ' : ''}xem điểm yếu và trả về kế hoạch tuần dạng JSON để tôi dán thẳng vào app, tuân thủ đúng LUẬT bên dưới.

${aiContractText({ focus: (await focusSkills()), week: mondayOf() })}`;
}
async function shareReport() {
  const t = await reportText();
  await saveReportSnapshot();
  if (state.sub === 'road') viewRoad($('#view'));
  try { await navigator.clipboard.writeText(t); toast('Đã sao chép & lưu mốc báo cáo tuần. Dán cho Claude nhé!', 3500); }
  catch { if (navigator.share) { try { await navigator.share({ title: 'Báo cáo IELTS', text: t }); } catch { } } else download(`bao-cao-ielts-${dstr()}.txt`, t, 'text/plain'); }
}

/* ---------------- Luyện phát âm, IPA, nói, viết ---------------- */

// --- Phát âm ---
async function viewPron(el) {
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  if (!pron || pron.done) pron = { list: weightedPick(cards.filter((c) => c.ipa).length >= 5 ? cards.filter((c) => c.ipa) : cards, 8), i: 0, ok: 0, msg: '', tried: false, audio: null, busy: false };
  const c = pron.list[pron.i];
  if (!c) { pron.done = true; el.innerHTML = `<div class="hero center"><div style="font-size:2rem">🗣️</div><b>Xong ${pron.list.length} từ</b><p class="muted small">Máy nghe đúng ${pron.ok} từ.</p><button class="btn primary" id="again">Luyện bộ khác</button></div>`; $('#again').onclick = () => viewPron(el); return; }
  el.innerHTML = `<div class="progress"><i style="width:${(pron.i / pron.list.length) * 100}%"></i></div>
  <div class="card flash" style="cursor:default"><div class="front">${esc(c.front)}</div><div class="muted">${esc(c.ipa || '')}</div><div class="muted small">${esc(c.back)}</div>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="m1">🔊 Nghe mẫu</button><button class="btn" id="m2">🐢 Chậm</button></div></div>
  <button class="btn primary block" id="rec" ${pron.busy === 'rec' ? '' : ''}>${pron.busy ? '⏹ Dừng' : SR ? '🎙️ Nói thử' : '🎙️ Ghi âm'}</button>
  ${pron.msg ? `<div class="note">${pron.msg}</div>` : ''}${pron.audio ? `<audio controls src="${pron.audio}" style="width:100%"></audio><div class="row" style="margin-top:6px"><button class="btn grow" id="same">Giống mẫu</button><button class="btn grow" id="diff">Chưa giống</button></div>` : ''}
  <button class="btn block" style="margin-top:8px" id="nx" ${pron.tried ? '' : 'disabled'}>Từ tiếp theo</button>
  <p class="muted small">${SR_NOTE}</p>`;
  $('#m1').onclick = () => speak(c.front); $('#m2').onclick = () => speak(c.front, 0.6);
  const attempt = async () => { if (!pron.tried) { pron.tried = true; await bump('pron'); } };
  $('#rec').onclick = async () => {
    if (SR) {
      if (pron.busy) return; pron.busy = true; pron.msg = 'Đang nghe… hãy đọc to từ này'; viewPron(el);
      const r = await recognize().done; pron.busy = false; await attempt();
      const alts = r.alts || []; const diag = diagnosePronunciation(c.front, alts);
      const hit = diag.score >= 95 || alts.some((a) => norm(a) === norm(c.front) || norm(a).includes(norm(c.front)));
      if (r.error && !alts.length) pron.msg = r.error === 'not-allowed' ? 'Chưa cho phép dùng micro. Hãy cấp quyền micro cho trang.' : 'Máy chưa nghe rõ, thử lại nhé.';
      else if (hit) { pron.ok++; pron.msg = `✅ Máy nghe ra: “${esc(alts[0])}”. Chuẩn rồi!`; await award('pro', 3); }
      else {
        const tip = diag.tips[0];
        pron.msg = `🔴 Máy nghe ra: “${esc(alts[0] || '…')}”. ${tip ? esc(tip.tip) : 'Nghe mẫu chậm rồi thử lại.'}${tip?.ipa ? ` <button class="btn small" style="margin-left:6px;min-height:28px;padding:2px 8px" data-open-ipa="${esc(tip.ipa)}">👄 Khẩu hình /${esc(tip.ipa)}/</button>` : ''}`;
      }
      viewPron(el);
    } else {
      try {
        if (!pron.busy) { pron.rec = await recorder(); pron.busy = true; pron.msg = 'Đang ghi âm… bấm Dừng khi đọc xong'; viewPron(el); }
        else { const recOut = await pron.rec.stop(); pron.audio = recOut.url || recOut; pron.busy = false; pron.msg = 'Nghe lại giọng bạn rồi so với mẫu:'; await attempt(); viewPron(el); }
      } catch { pron.busy = false; pron.msg = 'Không mở được micro trên máy này.'; viewPron(el); }
    }
  };
  $('#same') && ($('#same').onclick = async () => { pron.ok++; await award('pro', 2); $('#nx').click(); });
  $('#diff') && ($('#diff').onclick = () => { markWeak(c); speak(c.front, 0.6); });
  el.querySelectorAll('[data-open-ipa]').forEach((b) => b.onclick = async () => { state.ipaTab = '3d'; state.ipaSym = b.dataset.openIpa; await setMeta('practiceKind', 'ipa'); viewPractice(el.parentElement || el); });
  $('#nx').onclick = () => { pron.i++; pron.msg = ''; pron.tried = false; pron.audio = null; viewPron(el); };
}
let pron = null;

// --- IPA ---
const IPA_CHART = [
  ['iː', 'see', 'v'], ['ɪ', 'sit', 'v'], ['e', 'bed', 'v'], ['æ', 'cat', 'v'], ['ʌ', 'cup', 'v'], ['ɑː', 'car', 'v'], ['ɒ', 'hot', 'v'], ['ɔː', 'saw', 'v'], ['ʊ', 'put', 'v'], ['uː', 'too', 'v'], ['ɜː', 'bird', 'v'], ['ə', 'about', 'v'],
  ['eɪ', 'day', 'd'], ['aɪ', 'my', 'd'], ['ɔɪ', 'boy', 'd'], ['aʊ', 'now', 'd'], ['əʊ', 'go', 'd'], ['ɪə', 'near', 'd'], ['eə', 'hair', 'd'], ['ʊə', 'pure', 'd'],
  ['p', 'pen', 'c'], ['b', 'bad', 'c'], ['t', 'tea', 'c'], ['d', 'dog', 'c'], ['k', 'cat', 'c'], ['g', 'get', 'c'], ['f', 'fat', 'c'], ['v', 'van', 'c'], ['θ', 'think', 'c'], ['ð', 'this', 'c'], ['s', 'see', 'c'], ['z', 'zoo', 'c'],
  ['ʃ', 'she', 'c'], ['ʒ', 'vision', 'c'], ['h', 'hat', 'c'], ['tʃ', 'chair', 'c'], ['dʒ', 'jam', 'c'], ['m', 'man', 'c'], ['n', 'no', 'c'], ['ŋ', 'sing', 'c'], ['l', 'leg', 'c'], ['r', 'red', 'c'], ['j', 'yes', 'c'], ['w', 'wet', 'c'],
];
let ipaQ = null;
let IPA3D = null;
async function viewIPA(el) {
  const mode = state.ipaTab || '3d';
  const tabs = `<div class="chips" style="margin-top:-4px">
    <button class="chip ${mode === '3d' ? 'on' : ''}" data-ipat="3d">👄 Khẩu hình 3D (44 âm)</button>
    <button class="chip ${mode === 'quiz' ? 'on' : ''}" data-ipat="quiz">🎯 Trắc nghiệm IPA</button>
  </div>`;
  const bindTabs = () => el.querySelectorAll('[data-ipat]').forEach((b) => b.onclick = () => {
    if (IPA3D) IPA3D.unmountIpa3d();
    state.ipaTab = b.dataset.ipat;
    viewIPA(el);
  });
  if (mode === '3d') {
    el.innerHTML = `${tabs}<div id="ipa3dHost"></div>`;
    bindTabs();
    IPA3D ||= await import('./js/ipa3d.js');
    IPA3D.mountIpa3d($('#ipa3dHost'), state.ipaSym || 'θ');
    return;
  }
  if (IPA3D) IPA3D.unmountIpa3d();
  const cards = (await all('cards')).filter((c) => c.ipa && c.type !== 'grammar');
  if (!ipaQ || ipaQ.done) {
    const qs = [];
    weightedPick(cards, cards.length >= 4 ? 4 : 0).forEach((c) => { const others = shuffle(cards.filter((x) => x.id !== c.id)).slice(0, 3); qs.push(Math.random() < 0.5 ? { p: `<div class="front" style="font-size:1.5rem">${esc(c.ipa)}</div><div class="muted small">Phiên âm này là từ nào?</div>`, opts: shuffle([c, ...others]).map((x) => x.front), a: c.front, say: c.front } : { p: `<div class="front">${esc(c.front)}</div><div class="muted small">Chọn phiên âm đúng</div>`, opts: shuffle([c, ...others]).map((x) => x.ipa), a: c.ipa, say: c.front }); });
    shuffle(IPA_CHART).slice(0, 8 - qs.length).forEach(([sym, word]) => { const others = shuffle(IPA_CHART.filter((x) => x[0] !== sym && x[1] !== word)).slice(0, 3).map((x) => x[1]); qs.push({ p: `<div class="front" style="font-size:2rem">/${sym}/</div><div class="muted small">Âm này có trong từ nào?</div>`, opts: shuffle([word, ...others]), a: word, say: word }); });
    ipaQ = { qs: shuffle(qs), i: 0, score: 0, picked: null, chart: false };
  }
  const q = ipaQ.qs[ipaQ.i];
  const chart = `<details class="toggle" style="margin-top:14px" ${ipaQ.chart ? 'open' : ''} id="chartd"><summary>Bảng IPA 44 âm (chạm để nghe từ ví dụ)</summary>
    ${[['v', 'Nguyên âm đơn'], ['d', 'Nguyên âm đôi'], ['c', 'Phụ âm']].map(([k, n]) => `<div class="muted small" style="margin:8px 0 4px">${n}</div><div class="ipagrid">${IPA_CHART.filter((x) => x[2] === k).map(([s, w]) => `<button class="ipa" data-say="${w}"><b>${s}</b><span>${w}</span></button>`).join('')}</div>`).join('')}</details>`;
  if (!q) { ipaQ.done = true; el.innerHTML = `${tabs}<div class="hero center"><div style="font-size:2rem">🔤</div><b>Đúng ${ipaQ.score}/${ipaQ.qs.length}</b><p class="muted small">Đọc được phiên âm giúp bạn tự phát âm đúng từ mới.</p><button class="btn primary" id="again">Làm bộ khác</button></div>${chart}`; bindTabs(); $('#again').onclick = () => viewIPA(el); return; }
  el.innerHTML = `${tabs}<div class="progress"><i style="width:${(ipaQ.i / ipaQ.qs.length) * 100}%"></i></div>
  <div class="card flash" style="min-height:140px;cursor:default">${q.p}</div>
  <div class="opts">${q.opts.map((o, k) => `<button class="btn opt ${ipaQ.picked == null ? '' : o === q.a ? 'right' : k === ipaQ.picked ? 'wrong' : ''}" data-k="${k}" ${ipaQ.picked != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
  ${ipaQ.picked != null ? '<button class="btn primary block" style="margin-top:10px" id="nx">Tiếp</button>' : ''}${chart}`;
  bindTabs();
  $('#chartd').ontoggle = (e) => { ipaQ.chart = e.target.open; };
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = async () => { ipaQ.picked = +b.dataset.k; speak(q.say); if (q.opts[ipaQ.picked] === q.a) { ipaQ.score++; await bump('ipa'); await award('pro', 2); } viewIPA(el); });
  $('#nx') && ($('#nx').onclick = () => { ipaQ.i++; ipaQ.picked = null; viewIPA(el); });
}

// --- Nói (Part 1 / 2 / 3 · đồng hồ 1 phút chuẩn bị + 2 phút nói + ghi âm · Task 3.2) ---
let speakBank = null;
async function loadSpeakBank() {
  if (!speakBank) {
    try { speakBank = await (await fetch('./data/speaking.json')).json(); }
    catch { speakBank = { part1: [{ id: 'p1_fb', part: 'Part 1', topic: 'General', q: 'Where is your hometown, and what do you like about it?', tips: [] }], part2: [], part3: [] }; }
  }
  return speakBank;
}
let speakPack = null;
async function loadSpeakPack() { // Gói Nói (v1.35): hội thoại mẫu song ngữ + cụm từ
  if (!speakPack) { try { speakPack = ((await (await fetch('./data/speaking/pack.json')).json()).items || []).map((x) => ({ ...x, pack: true })); } catch { speakPack = []; } }
  return speakPack;
}
let SPK3D = null;
const SHADOW_DRILLS = [
  { id: 'sh1', topic: 'Ending sounds -s / -ed', focus: 'Âm cuối -s, -ed', text: 'She works in a busy hospital and studied very hard for her exams.', vi: 'Cô ấy làm việc ở một bệnh viện bận rộn và đã học rất chăm cho kỳ thi.' },
  { id: 'sh2', topic: 'Âm /θ/ và /ð/', focus: 'Đặt lưỡi giữa hai hàm răng', text: 'I think this method is worth trying although it takes thirty minutes.', vi: 'Tôi nghĩ phương pháp này đáng thử dù mất khoảng ba mươi phút.' },
  { id: 'sh3', topic: 'Âm /ʃ/ và /tʃ/', focus: 'Phân biệt sh / s và ch', text: 'She usually chooses fresh vegetables from the local market near the station.', vi: 'Cô ấy thường chọn rau tươi ở chợ địa phương gần nhà ga.' },
  { id: 'sh4', topic: 'Nguyên âm dài & ngắn', focus: 'iː / ɪ và uː / ʊ', text: 'People feel much more peaceful when they leave the noisy street for a green park.', vi: 'Mọi người cảm thấy bình yên hơn nhiều khi rời con phố ồn ào để đến công viên xanh.' },
  { id: 'sh5', topic: 'IELTS Part 1 tự nhiên', focus: 'Nối âm & ngữ điệu', text: 'To be honest, I spend most of my free time reading books and walking with friends.', vi: 'Thành thật mà nói, tôi dành phần lớn thời gian rảnh để đọc sách và đi dạo với bạn bè.' },
  { id: 'sh6', topic: 'IELTS Part 3 lập luận', focus: 'Cụm phụ âm & trọng âm', text: 'Public transport reduces traffic congestion and creates cleaner cities for future generations.', vi: 'Giao thông công cộng giảm tắc đường và tạo ra những thành phố sạch hơn cho thế hệ tương lai.' },
];
let spk2 = null;
let shw = null;
async function viewSpeak(el) {
  if (state.spOpen) { // 🗣️ Nói từ gốc: 7 chặng Speaking (js/speak-path.js · Phase 33)
    clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); spk2 = null;
    SPK3D?.unmountSpeakAvatar?.();
    return viewSpeakPath(el, {
      onBack: () => { state.spOpen = false; resetSpeakPath(); viewSpeak(el); },
      // Chỉ gọi khi người học nói xong cả màn hoặc nộp bài thi. Nghe mẫu, mở gợi ý không cộng gì.
      onComplete: async ({ title, exp, gold }) => {
        await bump('speak');
        await tally('games');
        await earn(gold);
        await award('spe', exp, title);
        return `+${gold} 🪙 · +${exp} EXP Nói`;
      },
    });
  }
  const spEntry = '<button class="ml-entry" id="spEntry"><span class="ml-entry-em">🗣️</span><span class="grow"><b>Nói từ gốc</b><span class="muted small">Từ nói theo cụm từ tới nói liền 2 phút · 7 chặng, máy nghe và chấm từng câu</span></span><span class="muted">›</span></button>';
  const bindEntry = () => { $('#spEntry') && ($('#spEntry').onclick = () => { haptic(8); clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); spk2 = null; SPK3D?.unmountSpeakAvatar?.(); state.spOpen = true; viewSpeak(el); }); };
  const bank = await loadSpeakBank();
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar' && c.seen);
  const partKey = state.spkPart || 'part2';
  const coachId = state.spkCoach || 'haru';
  const spPack = await loadSpeakPack();
  const packDone = (await getMeta('spkpack', {})) || {};
  const tabBtns = [['shadow', '🎯 Shadowing & Sửa lỗi'], ['part1', 'Part 1'], ['part2', 'Part 2 (1+2 phút)'], ['part3', 'Part 3'], ['pack', '📘 Gói mẫu']].map(([k, lb]) => `<button class="chip ${partKey === k ? 'on' : ''}" data-sp="${k}">${lb}</button>`).join('');
  const bindTabs = () => el.querySelectorAll('[data-sp]').forEach((b) => b.onclick = () => { clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); state.spkPart = b.dataset.sp; state.spkPackId = null; spk2 = null; viewSpeak(el); });
  const COACH_LIST = [
    ['haru', 'Haru 🌸 · UK', 'f'], ['hiyori', 'Hiyori 💖 · US', 'f'], ['shizuku', 'Shizuku ✨ · UK', 'f'], ['rook', 'Thầy Rook 3D · IELTS', 'm'], ['sola', 'Sola 3D · US', 'f'],
  ];
  const coachMeta = COACH_LIST.find((x) => x[0] === coachId) || COACH_LIST[0];
  const coachBarHTML = `<div class="spk3d-panel">
    <div id="spk3dHost"></div>
    <div class="spk3d-coaches">${COACH_LIST.map(([id, lb]) => `<button class="spk3d-cpill ${id === coachId ? 'on' : ''}" data-coach="${id}">${lb}</button>`).join('')}</div>
    <div class="row" style="gap:6px;margin-top:6px"><button class="btn small grow" id="spkCoachRead">🔊 ${esc(coachMeta[1].split(' · ')[0])} đọc câu</button><button class="btn small" id="spkCoachSlow" title="Đọc chậm 0.7×">🐢 0.7×</button></div>
  </div>`;
  const mountCoach3D = async (readText) => {
    const host = el.querySelector('#spk3dHost');
    if (!host) return;
    el.querySelectorAll('[data-coach]').forEach((b) => b.onclick = () => { state.spkCoach = b.dataset.coach; viewSpeak(el); });
    const sayNow = (rate) => { if (readText) speak(readText, rate, { gender: coachMeta[2] }); };
    $('#spkCoachRead') && ($('#spkCoachRead').onclick = () => sayNow(0.95));
    $('#spkCoachSlow') && ($('#spkCoachSlow').onclick = () => sayNow(0.68));
    try {
      SPK3D ||= await import('./js/speak-avatar3d.js');
      await SPK3D.mountSpeakAvatar(host, coachId);
    } catch {}
  };
  const bindIpaJumps = () => el.querySelectorAll('[data-open-ipa]').forEach((b) => b.onclick = async () => {
    SPK3D?.unmountSpeakAvatar?.();
    state.ipaTab = '3d';
    state.ipaSym = b.dataset.openIpa;
    await setMeta('practiceKind', 'ipa');
    viewPractice(el.parentElement || el);
  });

  // --- Chế độ mới: 🎯 Shadowing & Soi lỗi phát âm từng từ với Nhân vật 3D ---
  if (partKey === 'shadow') {
    const pool = [...SHADOW_DRILLS, ...spPack.flatMap((p) => (p.model || []).filter((m) => m.who !== 'Examiner' && m.en.split(' ').length <= 22).slice(0, 1).map((m, k) => ({ id: `${p.id}_${k}`, topic: `${p.part} · ${p.topic}`, focus: 'Câu mẫu IELTS', text: m.en, vi: m.vi })))];
    if (!shw) shw = { idx: 0, busy: false, text: '', audio: '', diag: null, h: null };
    const cur = pool[shw.idx % pool.length];
    const d = shw.diag;
    const wordsMapHTML = d ? `<div class="spk-wmap">${d.tokens.map((t) => {
      const cls = t.status === 'ok' ? 'ok' : t.status === 'near' ? 'near' : 'bad';
      const sub = t.status !== 'ok' && t.heard ? `<small>→ ${esc(t.heard)}</small>` : (t.status === 'miss' ? '<small>chưa rõ</small>' : '');
      return `<button class="spk-wtok ${cls}" data-say="${esc(t.word.replace(/[^a-zA-Z'-]/g, ''))}" title="Chạm để nghe lại từ này"><span>${esc(t.word)}</span>${sub}</button>`;
    }).join('')}</div>` : '';
    const tipsHTML = d?.tips?.length ? `<div class="spk-tips">${d.tips.map((t) => `<div class="spk-tip-row"><span class="grow small"><b>${esc(t.word)}</b>: ${esc(t.tip)}</span>${t.ipa ? `<button class="btn small" style="min-height:28px;padding:2px 8px" data-open-ipa="${esc(t.ipa)}">👄 /${esc(t.ipa)}/</button>` : ''}</div>`).join('')}</div>` : '';

    el.innerHTML = `${spEntry}<div class="chips" style="margin-top:-4px">${tabBtns}</div>
    <div class="spk3d-studio">
      ${coachBarHTML}
      <div class="spk3d-work">
        <div class="card">
          <div class="row small muted"><span class="tag blue">${esc(cur.topic)}</span><span class="tag">${esc(cur.focus)}</span><span class="grow"></span><span class="small">${(shw.idx % pool.length) + 1}/${pool.length}</span><button class="icon-btn" id="shNext" title="Câu tiếp">↻</button></div>
          <div class="spk-bubble" style="margin:10px 0 6px">${esc(cur.text)}</div>
          <div class="small muted">${esc(cur.vi)}</div>
        </div>
        <div class="card">
          <div class="spk-vu" aria-hidden="true"><i id="spkVuBar"></i></div>
          <div class="row" style="gap:8px;margin-top:8px">
            <button class="btn primary grow" id="shRec">${shw.busy ? '⏹ Dừng & Soi lỗi phát âm' : '🎙️ Đọc theo (Ghi âm + Soi phát âm)'}</button>
          </div>
          ${shw.busy ? `<div class="note" id="shLive" style="margin-top:8px;min-height:42px">${esc(shw.text || 'Đang lắng nghe… hãy đọc to rõ câu mẫu phía trên')}</div>` : ''}
          ${d ? `<div class="spk-diag-box">
            <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
              <b>Độ chính xác phát âm: <span style="color:${d.score >= 80 ? 'var(--green)' : d.score >= 58 ? 'var(--yellow-tx)' : '#dc2626'}">${d.score}%</span></b>
              <span class="tag ${d.score >= 80 ? 'green' : d.score >= 58 ? 'yellow' : ''}">${esc(d.bandHint)}</span>
            </div>
            <div class="small muted" style="margin-bottom:6px">Chạm vào từng từ (đặc biệt từ đỏ/vàng) để nghe lại cách đọc chuẩn:</div>
            ${wordsMapHTML}
            ${d.bestHeard ? `<div class="small muted" style="margin-top:8px">Máy nghe được: <i>“${esc(d.bestHeard)}”</i></div>` : ''}
            ${tipsHTML}
          </div>` : ''}
          ${shw.audio ? `<div style="margin-top:8px"><div class="small muted" style="margin-bottom:4px">🔊 Nghe lại giọng của bạn:</div><audio controls src="${shw.audio}" style="width:100%"></audio></div>` : ''}
        </div>
      </div>
    </div>`;

    bindTabs(); bindEntry(); bindIpaJumps();
    mountCoach3D(cur.text);
    $('#shNext').onclick = () => { shw.idx = (shw.idx + 1) % pool.length; shw.diag = null; shw.text = ''; shw.audio = ''; viewSpeak(el); };
    $('#shRec').onclick = async () => {
      if (shw.busy && shw.h) {
        shw.busy = false;
        const out = await shw.h.stop();
        shw.h = null;
        shw.audio = out.url || '';
        shw.text = out.text || '';
        shw.diag = diagnosePronunciation(cur.text, out.alts?.length ? out.alts : (out.text ? [out.text] : []));
        beep(520, 120);
        if (shw.diag.score >= 80) {
          SPK3D?.setSpeakAvatarState?.('celebrate', 0.8);
          await award('pro', 4, 'Shadowing phát âm chuẩn');
        } else {
          SPK3D?.setSpeakAvatarState?.('idle', 0);
        }
        viewSpeak(el);
        return;
      }
      stopSpeech();
      shw.busy = true; shw.text = ''; shw.diag = null; shw.audio = '';
      try {
        shw.h = await dualCapture({
          onText: (t) => { shw.text = t; const lv = $('#shLive'); if (lv) lv.textContent = t; },
          onLevel: (lv) => {
            const bar = $('#spkVuBar'); if (bar) bar.style.width = `${Math.round(lv * 100)}%`;
            SPK3D?.setSpeakAvatarState?.('listening', lv);
          },
        });
        beep(880, 100);
        SPK3D?.setSpeakAvatarState?.('listening', 0.2);
      } catch {
        shw.busy = false; toast('Không mở được micro. Hãy cấp quyền micro rồi thử lại.');
      }
      viewSpeak(el);
    };
    return;
  }

  if (partKey === 'pack' && !state.spkPackId) { // danh sách Gói Nói
    clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); spk2 = null;
    SPK3D?.unmountSpeakAvatar?.();
    const n = spPack.filter((x) => packDone[x.id]).length;
    el.innerHTML = `${spEntry}<div class="chips" style="margin-top:-4px">${tabBtns}</div>
    <div class="callout blue"><div class="ci">📘</div><div class="grow small"><b>Gói Nói</b>: ${spPack.length} chủ đề có hội thoại mẫu song ngữ và cụm từ hay. Học cụm từ, tự nói trước, rồi mở bài mẫu để so sánh. Đã nói đủ thời gian: <b>${n}/${spPack.length}</b>.</div></div>
    ${['Part 1', 'Part 2', 'Part 3'].map((pt) => { const xs = spPack.filter((x) => x.part === pt); return xs.length ? `<div class="section">${pt}</div><div class="list">${xs.map((x) => `<button class="item row" data-spp="${esc(x.id)}" style="width:100%;text-align:left"><span class="grow"><b>${esc(x.topic)}</b><br><span class="small muted">${esc(x.q)}</span></span><span class="tag">${esc(x.level)}</span>${packDone[x.id] ? '<span class="tag green">✓</span>' : ''}</button>`).join('')}</div>` : ''; }).join('')}`;
    bindTabs(); bindEntry();
    el.querySelectorAll('[data-spp]').forEach((b) => b.onclick = () => { state.spkPackId = b.dataset.spp; spk2 = null; viewSpeak(el); });
    return;
  }
  const packItem = partKey === 'pack' ? spPack.find((x) => x.id === state.spkPackId) : null;
  if (partKey === 'pack' && !packItem) { state.spkPackId = null; return viewSpeak(el); }
  const list = packItem ? [packItem] : bank[partKey]?.length ? bank[partKey] : bank.part1;
  if (!spk2 || spk2.partKey !== partKey || (packItem && spk2.item.id !== packItem.id)) {
    clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer);
    const item = list[Math.floor(Math.random() * list.length)];
    spk2 = { partKey, item, words: weightedPick(cards, 3), text: '', lowConf: [], sec: 0, prepLeft: 60, prepping: false, busy: false, audio: null, audioData: '', done: false, mode: 'dual' };
  }
  const it = spk2.item;
  const isP2 = it.part === 'Part 2';
  const minSec = speakingMinimum(it.part);
  const goalSec = isP2 ? 120 : 45;
  const used = spk2.words.filter((c) => findTerm(spk2.text, c.front));
  const savedList = ((await getMeta('speakings', [])) || []).slice(-6).reverse();
  const freeDiag = spk2.done && spk2.text ? analyzeFreeSpeech(spk2.text, spk2.sec, { targetWords: spk2.words.map((c) => c.front), lowConf: spk2.lowConf }) : null;
  const freeDiagHTML = freeDiag ? `<div class="spk-diag-box" style="margin-top:8px">
    <div class="row small" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <span class="tag blue">⚡ ${freeDiag.wpm || '—'} từ/phút</span>
      <span class="tag ${freeDiag.fillerTotal <= 2 ? 'green' : 'yellow'}">🗣️ Ngập ngừng: ${freeDiag.fillerTotal}</span>
      ${freeDiag.repeats.length ? `<span class="tag yellow">🔁 Lặp: ${esc(freeDiag.repeats.join(', '))}</span>` : ''}
    </div>
    <div class="small muted">${esc(freeDiag.pace)}</div>
    ${freeDiag.suspect.length ? `<div class="small" style="margin-top:6px"><b>🔴 Từ nghi ngờ phát âm chưa rõ</b> <span class="muted">(chạm để nghe mẫu chậm):</span><div class="spk-wmap" style="margin-top:4px">${freeDiag.suspect.map((s) => `<button class="spk-wtok bad" data-say="${esc(s.text)}"><span>${esc(s.text)}</span><small>${s.conf}%</small></button>`).join('')}</div></div>` : ''}
  </div>` : '';
  const packHTML = it.pack ? `<div class="card"><div class="small" style="margin-bottom:6px"><b>🧩 Cụm từ nên dùng</b> <span class="muted">(chạm 🔊 để nghe)</span></div><div class="list">${it.phrases.map((ph) => `<div class="row small" style="gap:6px;align-items:flex-start">${spk(ph.en)}<span class="grow"><span class="tag ${findTerm(spk2.text, ph.en.replace(/[….]+$/, '')) ? 'green' : ''}" style="white-space:normal">${esc(ph.en)}</span><br><span class="muted">${esc(ph.vi)}</span></span></div>`).join('')}</div></div>
    <details class="toggle card" id="spModel" ${spk2.done ? 'open' : ''}><summary class="small"><b>📘 Hội thoại mẫu song ngữ</b> <span class="muted">${spk2.done ? '' : '(nên tự nói trước rồi mới mở)'}</span></summary>
      <button class="btn small" id="spModelPlay" style="margin:8px 0">▶ Nghe bài mẫu</button>
      <div class="passage">${it.model.map((m) => `<p><b class="who">${m.who === 'Examiner' ? 'Giám khảo' : 'Thí sinh'}:</b> ${esc(m.en)}<br><span class="small muted">${esc(m.vi)}</span></p>`).join('')}</div></details>` : '';
  el.innerHTML = `${spEntry}<div class="chips" style="margin-top:-4px">${tabBtns}</div>
  <div class="spk3d-studio">
    ${coachBarHTML}
    <div class="spk3d-work">
      <div class="card"><div class="row small muted"><span class="tag ${isP2 ? 'purple' : it.part === 'Part 3' ? 'yellow' : 'blue'}">${esc(it.part)}${it.topic ? ' · ' + esc(it.topic) : ''}</span><span class="grow"></span>${it.pack ? '<button class="btn small" id="spBack" style="min-height:28px;padding:2px 10px">← Gói mẫu</button>' : ''}<button class="icon-btn" id="newq" title="Câu khác">↻</button></div>
        <div style="font-size:1.06rem;font-weight:600;margin:6px 0">${esc(it.q)} ${spk(it.q)}</div>
        ${it.bullets?.length ? `<ul class="small" style="margin:6px 0 8px 18px;padding:0">${it.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        ${spk2.words.length ? `<div class="small muted">Cố dùng: ${spk2.words.map((c) => `<span class="tag ${used.includes(c) ? 'green' : ''}">${esc(c.front)}</span>`).join(' ')}</div>` : ''}
        ${it.tips?.length ? `<details class="toggle" style="margin-top:8px"><summary class="small muted">💡 Gợi ý triển khai</summary><ul class="small muted" style="margin:6px 0 0 18px;padding:0">${it.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}</div>
      ${isP2 ? `<div class="card center" style="padding:10px 14px"><div class="row" style="justify-content:space-between"><span class="small"><b>⏱️ Chuẩn bị Part 2 (1 phút)</b></span><span class="tag ${spk2.prepping ? 'yellow' : spk2.prepLeft === 0 ? 'green' : ''}" id="prepClock">${Math.floor(spk2.prepLeft / 60)}:${pad(spk2.prepLeft % 60)}</span></div>
        <div class="row" style="margin-top:8px"><button class="btn grow small" id="prepBtn" ${spk2.busy ? 'disabled' : ''}>${spk2.prepping ? '⏹ Dừng chuẩn bị' : '▶ Bắt đầu 1 phút chuẩn bị'}</button><button class="btn small" id="prepReset" ${spk2.busy ? 'disabled' : ''}>Đặt lại</button></div></div>` : ''}
      ${packHTML}
      <div class="center" style="margin:10px 0"><div class="big" id="clock">${Math.floor(spk2.sec / 60)}:${pad(spk2.sec % 60)}</div><div class="muted small">tối thiểu ${minSec} giây · mục tiêu ${goalSec} giây${isP2 ? ' (báo âm ở 2:00)' : ''}</div><div class="spk-vu" style="margin-top:6px" aria-hidden="true"><i id="spkVuBar"></i></div></div>
      <div class="row" style="margin-bottom:8px">
        <button class="btn primary grow" id="rec">${spk2.busy ? '⏹ Dừng & lưu' : '🎙️ Bắt đầu nói (Ghi âm + Chuyển chữ)'}</button>
      </div>
      <button class="btn block" id="gemSpk" style="margin-bottom:8px;border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">
        🗣️ Luyện nói giao tiếp trực tiếp với Google Gemini
      </button>
      <p class="muted small" style="margin:0 0 10px">💡 Bấm nút trên để tự sao chép đề & vai Giám khảo IELTS rồi mở <b>Google Gemini</b> — dán xong bật <b>Gemini Live</b> để trò chuyện 2 chiều!</p>
      ${spk2.text ? `<div class="note" id="live" style="min-height:54px">${esc(spk2.text)}</div>` : (spk2.busy ? '<div class="note" id="live" style="min-height:54px"><span class="muted">Đang lắng nghe và ghi âm…</span></div>' : '')}
      ${freeDiagHTML}
      ${spk2.audio ? `<div class="card" style="margin-top:8px"><div class="small muted" style="margin-bottom:6px">🔊 Bản ghi vừa thu (${spk2.sec} giây)</div><audio controls src="${spk2.audio}" style="width:100%"></audio><button class="btn danger small block" id="delCurAudio" style="margin-top:6px">🗑️ Xoá bản ghi này</button></div>` : ''}
      ${spk2.done ? `<div class="callout blue" style="margin-top:10px"><div class="ci">💬</div><div class="grow small">Đã nói <b>${spk2.sec} giây</b>${spk2.text ? `, khoảng ${wordsOf(spk2.text).length} từ` : ''}. ${spk2.sec >= minSec ? 'Đủ thời gian tính nhiệm vụ Nói ✓' : `Cần ít nhất ${minSec} giây để tính EXP Nói.`}</div></div>
        <div class="row">${spk2.text ? '<button class="btn grow" id="cp">Sao chép gửi Claude</button>' : ''}<button class="btn primary grow" id="newq2">Câu khác</button></div>` : ''}
      ${savedList.length ? `<details class="toggle" style="margin-top:12px"><summary>🎧 Bản ghi đã lưu (${savedList.length})</summary><div class="list" style="margin-top:6px">${savedList.map((s) => `<div class="item"><div class="row small"><span class="tag">${esc(s.part)}</span><span class="muted grow">${esc(s.date)} · ${s.sec}s</span><button class="btn danger small" style="min-height:28px;padding:2px 8px" data-delspk="${esc(s.id)}">Xoá</button></div><div class="small" style="margin:4px 0">${esc(s.prompt)}</div>${s.audioData ? `<audio controls src="${s.audioData}" style="width:100%"></audio>` : '<div class="muted small">(Chỉ lưu thời lượng/văn bản)</div>'}</div>`).join('')}</div></details>` : ''}
      <p class="muted small">Bản ghi chỉ lưu cục bộ trên máy này, không gửi ra ngoài. ${SR_NOTE}</p>
    </div>
  </div>`;

  bindTabs(); bindEntry(); bindIpaJumps();
  mountCoach3D(it.q);
  const newQ = () => {
    clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); spk2 = null;
    if (it.pack) { const k = spPack.findIndex((x) => x.id === it.id); state.spkPackId = spPack[(k + 1) % spPack.length].id; }
    viewSpeak(el);
  };
  $('#spBack') && ($('#spBack').onclick = () => { clearInterval(spk2?.timer); clearInterval(spk2?.prepTimer); spk2 = null; state.spkPackId = null; viewSpeak(el); });
  $('#spModelPlay') && ($('#spModelPlay').onclick = () => speakDialog(it.model.map((m) => ({ who: m.who, text: m.en, g: m.who === 'Examiner' ? 'm' : 'f' }))));
  $('#newq').onclick = newQ; $('#newq2') && ($('#newq2').onclick = newQ);
  $('#prepReset') && ($('#prepReset').onclick = () => { clearInterval(spk2.prepTimer); spk2.prepping = false; spk2.prepLeft = 60; viewSpeak(el); });
  $('#prepBtn') && ($('#prepBtn').onclick = () => {
    if (spk2.prepping) { clearInterval(spk2.prepTimer); spk2.prepping = false; return viewSpeak(el); }
    if (spk2.prepLeft <= 0) spk2.prepLeft = 60;
    spk2.prepping = true; beep(660, 120);
    spk2.prepTimer = setInterval(() => {
      spk2.prepLeft--; const pc = $('#prepClock'); if (pc) pc.textContent = `${Math.floor(spk2.prepLeft / 60)}:${pad(spk2.prepLeft % 60)}`;
      if (spk2.prepLeft <= 0) { clearInterval(spk2.prepTimer); spk2.prepping = false; beep(980, 260); toast('⏰ Hết 1 phút chuẩn bị — bắt đầu nói 2 phút!', 3200); viewSpeak(el); }
    }, 1000);
    viewSpeak(el);
  });
  const finishSpeak = async () => {
    clearInterval(spk2.timer); spk2.busy = false;
    if (spk2.h) {
      const out = await spk2.h.stop();
      spk2.audio = out.url || '';
      spk2.audioData = out.dataUrl || '';
      spk2.text = (out.text || spk2.text || '').trim();
      spk2.lowConf = out.lowConf || [];
    }
    spk2.done = true; beep(520, 150);
    const id = 'spk_' + Date.now();
    spk2.savedId = id;
    await updateMeta('speakings', (arr) => [...(arr || []), { id, at: Date.now(), date: dstr(), part: it.part, topic: it.topic || '', prompt: it.q, sec: spk2.sec, text: spk2.text, audioData: spk2.audioData }].slice(-12), []);
    const words = wordsOf(spk2.text).length;
    const ok = spk2.sec >= minSec;
    if (ok) {
      SPK3D?.setSpeakAvatarState?.('celebrate', 0.8);
      await bump('speak'); await award('spe', Math.min(40, Math.round(spk2.sec / 3)), `Luyện nói ${it.part}`);
      if (it.pack) await updateMeta('spkpack', (m) => ({ ...(m || {}), [it.id]: { sec: Math.max(spk2.sec, m?.[it.id]?.sec || 0), date: dstr() } }), {});
    } else {
      SPK3D?.setSpeakAvatarState?.('idle', 0);
      toast(`Cố nói ít nhất ${minSec} giây để tính EXP Nói`, 3200);
    }
    viewSpeak(el);
  };
  const startSpeak = async () => {
    clearInterval(spk2.prepTimer); spk2.prepping = false;
    stopSpeech();
    spk2.mode = 'dual'; spk2.busy = true; spk2.done = false; spk2.sec = 0; spk2.text = ''; spk2.lowConf = []; spk2.audio = null; spk2.audioData = '';
    try {
      spk2.h = await dualCapture({
        onText: (t) => { spk2.text = t; const lv = $('#live'); if (lv) lv.textContent = t; },
        onLevel: (lv) => {
          const bar = $('#spkVuBar'); if (bar) bar.style.width = `${Math.round(lv * 100)}%`;
          SPK3D?.setSpeakAvatarState?.('listening', lv);
        },
      });
    } catch { spk2.busy = false; toast('Không mở được micro hoặc trình duyệt không cho ghi âm.'); return viewSpeak(el); }
    beep(880, 120);
    SPK3D?.setSpeakAvatarState?.('listening', 0.2);
    spk2.timer = setInterval(() => {
      spk2.sec++; const c = $('#clock'); if (c) c.textContent = `${Math.floor(spk2.sec / 60)}:${pad(spk2.sec % 60)}`;
      if (spk2.sec === goalSec) { beep(1040, 260); toast(`⏱️ Đã đạt mục tiêu ${goalSec} giây!`, 2500); }
    }, 1000);
    viewSpeak(el);
  };
  $('#rec').onclick = () => spk2.busy ? finishSpeak() : startSpeak();
  $('#gemSpk') && ($('#gemSpk').onclick = () => openGeminiSpeaking({
    part: it.part,
    topic: it.topic || '',
    q: it.q,
    bullets: it.bullets || [],
    words: spk2.words.map((c) => c.front),
    transcript: spk2.text || '',
  }, toast));
  $('#delCurAudio') && ($('#delCurAudio').onclick = async () => {
    spk2.audio = null; spk2.audioData = '';
    if (spk2.savedId) await updateMeta('speakings', (arr) => (arr || []).map((x) => x.id === spk2.savedId ? { ...x, audioData: '' } : x), []);
    toast('Đã xoá bản ghi âm'); viewSpeak(el);
  });
  el.querySelectorAll('[data-delspk]').forEach((b) => b.onclick = async () => {
    await updateMeta('speakings', (arr) => (arr || []).filter((x) => x.id !== b.dataset.delspk), []);
    toast('Đã xoá bản ghi'); viewSpeak(el);
  });
  $('#cp') && ($('#cp').onclick = async () => { try { await navigator.clipboard.writeText(`Sửa giúp tôi câu trả lời IELTS Speaking (${it.part}): "${it.q}"\nCâu trả lời của tôi (${spk2.sec} giây):\n${spk2.text}`); toast('Đã sao chép'); } catch { toast('Không sao chép được'); } });
}

// --- Viết (Task 1 SVG / Task 2 + dàn ý + bảng tự chấm 4 tiêu chí TR/CC/LR/GRA · Task 3.1) ---
let writeBank = null;
async function loadWriteBank() {
  if (!writeBank) {
    try { writeBank = await (await fetch('./data/writing.json')).json(); }
    catch { writeBank = { task1: [], task2: [{ id: 't2_fb', task: 'Task 2', title: 'Remote work', prompt: 'More people work from home. Discuss the advantages and disadvantages.', minWords: 250, outline: [] }], journal: [] }; }
  }
  return writeBank;
}
function calcRubric(checks, task = '') {
  const rubDef = rubricForTask(task);
  const out = {}; let sum = 0;
  for (const c of rubDef) {
    const yes = c.qs.filter((_, i) => checks[`${c.id}_${i}`]).length;
    const score = 4 + yes; // 4.0 .. 7.0 (ước tính tự chấm)
    out[c.id] = score; sum += score;
  }
  out.overall = Math.round((sum / rubDef.length) * 2) / 2;
  out.checks = { ...checks };
  return out;
}
let wr = null;
const WR_TABS = [['coach', '🚀 Trung tâm Viết 7.0+'], ['ladder', '🌱 Viết từ gốc'], ['t1path', '📊 Task 1 từng bậc'], ['t2path', '📝 Task 2 từng bậc'], ['daily', '📆 Hằng ngày'], ['build', '🧱 Từng bước'], ['task1', 'Task 1 (≥150 từ)'], ['task2', 'Task 2 (≥250 từ)'], ['journal', 'Nhật ký']];
async function viewWrite(el) {
  const tabKey = state.wrTab || 'coach';
  if (tabKey === 'coach') { // Trung tâm Luyện Viết Chuyên Sâu 7.0+ (js/write-coach.js)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wcx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetWriteCoach(); resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewWriteCoach($('#wcx'), {
      goTab: (k) => { state.wrTab = k; resetWriteCoach(); viewWrite(el); },
      bump,
      award,
      isRewardLocked: () => Boolean(PENDING_TEST),
    });
  }
  if (tabKey === 'ladder') { // Lộ trình Viết từ gốc 6 Tầng (js/write-ladder.js)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wlx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewLadder($('#wlx'), {
      goTab: (k) => { state.wrTab = k; resetLadder(); viewWrite(el); },
      onComplete: async ({ mission, wordsWritten }) => {
        if (wordsWritten > 0) await bump('words', wordsWritten);
        await tally('games'); await bump('games');
        const gold = mission.gold || 12;
        const exp = mission.exp || 12;
        await earn(gold);
        await award('wri', exp, `Viết từ gốc: ${mission.title}`);
        return `+${gold} 🪙 · +${exp} EXP Viết`;
      },
    });
  }
  if (tabKey === 't1path') { // Lộ trình Writing Task 1 từng bậc: 15 chặng Band 2 → 7, đủ 7 dạng biểu đồ (js/write-t1path.js)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wtx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewT1Path($('#wtx'), {
      // Chỉ cộng khi người học làm xong cả chặng. Lần đầu qua chặng thưởng đủ; làm lại thưởng nhỏ.
      onComplete: async ({ step, stars, first, better, words }) => {
        if (words > 0) await bump('words', words);
        await tally('games'); await bump('games');
        const gold = first ? 10 + stars * 2 : better ? 4 : 2;
        const exp = first ? 10 + stars * 2 : better ? 4 : 2;
        await earn(gold);
        await award('wri', exp, `Task 1 từng bậc: ${step.t}`);
        return `+${gold} 🪙 · +${exp} EXP Viết`;
      },
    });
  }
  if (tabKey === 't2path') { // Lộ trình Writing Task 2 từng bậc: 9 chặng, đủ 5 dạng đề (js/write-t1path.js, data/writing/task2-path.json)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wtx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewT2Path($('#wtx'), {
      // Chỉ cộng khi người học làm xong cả chặng. Lần đầu qua chặng thưởng đủ; làm lại thưởng nhỏ.
      onComplete: async ({ step, stars, first, better, words }) => {
        if (words > 0) await bump('words', words);
        await tally('games'); await bump('games');
        const gold = first ? 10 + stars * 2 : better ? 4 : 2;
        const exp = first ? 10 + stars * 2 : better ? 4 : 2;
        await earn(gold);
        await award('wri', exp, `Task 2 từng bậc: ${step.t}`);
        return `+${gold} 🪙 · +${exp} EXP Viết`;
      },
    });
  }
  if (tabKey === 'daily') { // Luyện viết hằng ngày nâng dần 14 ngày + Chấm Gemini (js/write-daily.js)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wdx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewDaily($('#wdx'), {
      onSubmit: async (it, text, isFirst) => {
        const k = wordsOf(text).length;
        await updateMeta('writings', (w) => [...(w || []), { id: 'wd_' + Date.now(), at: Date.now(), date: dstr(), task: it.task, title: `Ngày ${it.day}: ${it.title}`, prompt: it.prompt, text, words: k }].slice(-50), []);
        await bump('words', k);
        if (!isFirst) return 'Đã cập nhật bản lưu.';
        const exp = Math.min(40, Math.max(14, Math.round(k / 5)));
        const gold = Math.min(30, Math.max(12, Math.round(k / 7)));
        await earn(gold);
        await award('wri', exp, `Viết hằng ngày N${it.day} (${k} từ)`);
        return `+${gold} 🪙 · +${exp} EXP Viết`;
      },
    });
  }
  if (tabKey === 'build') { // Viết từng bước: dựng bài theo đoạn (js/write-build.js)
    el.innerHTML = `<div class="chips" style="margin-top:-4px">${WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('')}</div><div id="wbx"></div>`;
    el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
    return viewBuild($('#wbx'), {
      submit: async (it, text) => {
        const k = wordsOf(text).length;
        await updateMeta('writings', (w) => [...(w || []), { id: 'w_' + Date.now(), at: Date.now(), date: dstr(), task: it.task, title: it.title || '', prompt: it.prompt, text, words: k, build: it.id }].slice(-50), []);
        await bump('words', k);
        await award('wri', Math.min(45, Math.round(k / 4)), `Nộp ${it.task} từng bước (${k} từ)`);
      },
      copy: async (it, text) => { const crit = /task\s*1/i.test(String(it.task || '')) ? 'TA, CC, LR, GRA' : 'TR, CC, LR, GRA'; try { await navigator.clipboard.writeText(`Chấm và sửa giúp tôi bài viết IELTS (${it.task}) theo 4 tiêu chí ${crit}.\nĐề: ${it.prompt}\nBài của tôi (${wordsOf(text).length} từ):\n${text}`); toast('Đã sao chép'); } catch { toast('Không sao chép được'); } },
    });
  }
  const bank = await loadWriteBank();
  const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
  const list = bank[tabKey]?.length ? bank[tabKey] : bank.task2;
  if (!wr || wr.tabKey !== tabKey) {
    const item = list[Math.floor(Math.random() * list.length)];
    wr = { tabKey, item, words: weightedPick(cards.filter((c) => c.seen).length >= 3 ? cards.filter((c) => c.seen) : cards, 3), text: (await getMeta('draft_' + tabKey, '')) || '', checks: {}, saved: false };
  }
  const it = wr.item; const minW = it.minWords || 150;
  const n = wordsOf(wr.text).length;
  const used = wr.words.filter((c) => findTerm(wr.text, c.front));
  const rubDef = rubricForTask(it.task);
  const rub = calcRubric(wr.checks, it.task);
  const past = ((await getMeta('writings', [])) || []).slice(-6).reverse();
  const tabs = WR_TABS.map(([k, lb]) => `<button class="chip ${tabKey === k ? 'on' : ''}" data-wt="${k}">${lb}</button>`).join('');
  el.innerHTML = `<div class="chips" style="margin-top:-4px">${tabs}</div>
  <div class="card"><div class="row small muted"><span class="tag ${it.task === 'Task 2' ? 'purple' : it.task === 'Task 1' ? 'blue' : 'green'}">${esc(it.task)}${it.type ? ' · ' + esc(it.type) : ''}</span><span class="grow"></span><button class="icon-btn" id="newq" title="Đề khác">↻</button></div>
    <div style="font-weight:600;margin:6px 0">${esc(it.prompt)}</div>
    ${it.chart ? chartSVG(it.chart) : ''}
    ${it.outline?.length ? `<details class="toggle" style="margin-top:8px"><summary class="small muted">🧭 Dàn ý mẫu (${it.outline.length} bước)</summary><ol class="small muted" style="margin:6px 0 0 18px;padding:0">${it.outline.map((o) => `<li style="margin-bottom:4px">${esc(o)}</li>`).join('')}</ol></details>` : ''}
    <div class="small muted" style="margin-top:8px" id="wHints">Gợi ý từ đã học: ${wr.words.map((c, idx) => `<span class="tag ${used.includes(c) ? 'green' : ''}" data-wh="${idx}">${esc(c.front)}</span>`).join(' ')}</div></div>
  <textarea id="wt" style="font-family:var(--serif);font-size:1rem;min-height:200px;line-height:1.6" placeholder="Viết bài tiếng Anh của bạn (tối thiểu ${minW} từ)…" ${wr.saved ? 'disabled' : ''}>${esc(wr.text)}</textarea>
  <div class="row small" style="margin:6px 0 10px"><span id="wc" style="font-weight:600;color:${n >= minW ? 'var(--green)' : 'var(--muted)'}">${n}/${minW} từ</span><span class="grow"></span><span class="muted" id="wUsed">${used.length}/${wr.words.length} từ gợi ý</span><button class="btn" id="wqBtn" style="min-height:30px;padding:2px 10px;font-size:.82rem">🔍 Đánh giá bài viết</button></div>
  <div id="wqOut"></div>
  <div class="card rubric">
    <div class="row" style="margin-bottom:6px"><b class="grow small">📋 Bảng tự chấm 4 tiêu chí IELTS (${esc(it.task)})</b><span class="tag yellow" id="rubEst">Ước tính ~${fb(rub.overall)}</span></div>
    <div class="rgrid">${rubDef.map((c) => `<span class="rchip" id="rc_${c.id}">${c.label || c.id.toUpperCase()}: <b>${fb(rub[c.id])}</b></span>`).join('')}</div>
    <p class="muted small" style="margin:6px 0">Đánh dấu Có/Không thật trung thực. Điểm trên chỉ là <b>ước tính</b>; EXP Viết chỉ cộng khi nộp bài đủ ${minW} từ.</p>
    ${rubDef.map((c) => `<div class="small" style="font-weight:600;margin:8px 0 4px">${esc(c.name)}</div>${c.qs.map((q, i) => {
    const key = `${c.id}_${i}`;
    return `<label class="row small" style="color:var(--text);margin:3px 0;align-items:flex-start"><input type="checkbox" data-rk="${key}" ${wr.checks[key] ? 'checked' : ''} ${wr.saved ? 'disabled' : ''} style="width:16px;height:16px;margin-top:2px;accent-color:var(--blue)"> <span class="grow">${esc(q)}</span></label>`;
  }).join('')}`).join('')}
  </div>
  ${wr.saved ? `<div class="callout blue"><div class="ci">✅</div><div class="grow small">Đã nộp và lưu bài viết <b>${n} từ</b> (tự chấm ước tính Band <b>${fb(rub.overall)}</b>). Bài viết này cũng được tự động đính kèm trong nút <b>Báo cáo cho Claude</b>!</div></div>
    <div class="row"><button class="btn grow" id="gemW" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)">✨ Chấm bằng Gemini</button><button class="btn grow" id="cp">Sao chép gửi Claude</button><button class="btn primary grow" id="newq2">Đề khác</button></div>`
      : `<div class="row"><button class="btn primary grow" id="save" ${n < minW ? 'disabled' : ''}>${n < minW ? `Cần thêm ${minW - n} từ nữa để nộp` : `Nộp bài (${n} từ)`}</button><button class="btn" id="gemWPre" style="border-color:var(--blue);color:var(--blue-tx);background:var(--blue-bg)" ${n < 15 ? 'disabled' : ''}>✨ Chấm Gemini</button></div>`}
  ${past.length ? `<details class="toggle" style="margin-top:12px"><summary>📚 Bài đã viết (${past.length})</summary><div class="list" style="margin-top:6px">${past.map((p) => `<details class="item"><summary class="row small"><span class="tag">${esc(p.task || 'Viết')}</span><span class="grow">${esc(p.date || dstr(p.at))} · ${p.words} từ${p.rubric ? ` · ~${fb(p.rubric.overall)}` : ''}</span></summary><div class="muted small" style="margin:6px 0">${esc(p.prompt)}</div><div class="small" style="white-space:pre-wrap;font-family:var(--serif)">${esc(p.text)}</div></details>`).join('')}</div></details>` : ''}`;

  el.querySelectorAll('[data-wt]').forEach((b) => b.onclick = () => { state.wrTab = b.dataset.wt; wr = null; resetBuild(); resetLadder(); resetDaily(); resetT1Path(); resetT2Path(); viewWrite(el); });
  const newQ = async () => { wr = null; await setMeta('draft_' + tabKey, ''); viewWrite(el); };
  $('#wqBtn') && ($('#wqBtn').onclick = () => { $('#wqOut').innerHTML = qualityReportHTML(wr.text, { mode: tabKey === 'journal' ? 'paragraph' : 'essay', minWords: minW, task: it.task }); });
  const goGemW = () => openGeminiGrader({ task: it.task, type: it.type || '', prompt: it.prompt, text: wr.text }, toast);
  $('#gemW') && ($('#gemW').onclick = goGemW);
  $('#gemWPre') && ($('#gemWPre').onclick = goGemW);
  $('#newq').onclick = newQ; $('#newq2') && ($('#newq2').onclick = newQ);
  const refreshRub = () => {
    const r = calcRubric(wr.checks, it.task);
    const est = $('#rubEst'); if (est) est.textContent = `Ước tính ~${fb(r.overall)}`;
    for (const c of rubDef) { const e = $(`#rc_${c.id}`); if (e) e.innerHTML = `${c.label || c.id.toUpperCase()}: <b>${fb(r[c.id])}</b>`; }
  };
  el.querySelectorAll('[data-rk]').forEach((cb) => cb.onchange = () => { wr.checks[cb.dataset.rk] = cb.checked; refreshRub(); });
  $('#wt').oninput = (e) => {
    wr.text = e.target.value; const k = wordsOf(wr.text).length;
    const wc = $('#wc'); if (wc) { wc.textContent = `${k}/${minW} từ`; wc.style.color = k >= minW ? 'var(--green)' : 'var(--muted)'; }
    let usedCnt = 0;
    wr.words.forEach((c, idx) => { const hit = findTerm(wr.text, c.front); if (hit) usedCnt++; const tag = $(`[data-wh="${idx}"]`); if (tag) tag.classList.toggle('green', hit); });
    const wu = $('#wUsed'); if (wu) wu.textContent = `${usedCnt}/${wr.words.length} từ gợi ý`;
    const sb = $('#save'); if (sb) { sb.disabled = k < minW; sb.textContent = k < minW ? `Cần thêm ${minW - k} từ nữa để nộp` : `Nộp bài (${k} từ)`; }
    const gb = $('#gemWPre'); if (gb) gb.disabled = k < 15;
    clearTimeout(wr.t); wr.t = setTimeout(() => setMeta('draft_' + tabKey, wr.text), 600);
  };
  $('#save') && ($('#save').onclick = async () => {
    const k = wordsOf(wr.text).length; if (k < minW) return toast(`Viết ít nhất ${minW} từ rồi nộp nhé`);
    const r = calcRubric(wr.checks, it.task);
    wr.saved = true;
    await updateMeta('writings', (w) => [...(w || []), { id: 'w_' + Date.now(), at: Date.now(), date: dstr(), task: it.task, title: it.title || '', prompt: it.prompt, text: wr.text, words: k, rubric: r }].slice(-50), []);
    await setMeta('draft_' + tabKey, '');
    await bump('words', k);
    await award('wri', Math.min(45, Math.round(k / 4)), `Nộp ${it.task} (${k} từ)`);
    viewWrite(el);
  });
  $('#cp') && ($('#cp').onclick = async () => {
    const r = calcRubric(wr.checks, it.task);
    const firstCrit = /task\s*1/i.test(String(it.task || '')) ? 'TA' : 'TR';
    try { await navigator.clipboard.writeText(`Chấm và sửa giúp tôi bài viết IELTS (${it.task}) theo 4 tiêu chí ${firstCrit}, CC, LR, GRA.\nĐề: ${it.prompt}\nTự chấm ước tính: ${firstCrit} ${r.tr}, CC ${r.cc}, LR ${r.lr}, GRA ${r.gra} (~${r.overall})\nBài của tôi (${wordsOf(wr.text).length} từ):\n${wr.text}`); toast('Đã sao chép'); } catch { toast('Không sao chép được'); }
  });
}

/* ---------------- Kho bài ---------------- */
async function viewLibrary(el) {
  if (state.sub === 'band45' || state.sub === 'sprint') {
    BAND45 ||= await import('./js/band45.js');
    return BAND45.viewBand45(el, {
      openDict: (q = '') => openDictMod(q),
      openT1Path: () => { state.wrTab = 't1path'; resetT1Path(); goPractice('write'); },
      syncUnitToSRS: async (lessonObj) => {
        const res = await importLesson(lessonObj);
        return res?.cards || 0;
      },
      onQuestDone: async ({ qKey, sk, score, total, isBoss, passed }) => {
        // Phase 25A: Band 4–5 tính đúng kỹ năng vào nhiệm vụ ngày
        if (qKey === 'vstep') {
          // v1.97: 1 chặng từ vựng có dẫn dắt (~7 từ × 3 dạng bài) tính như các lượt ôn thẻ
          await recordStudy('reviews', total || 0, 'band45');
        } else if (qKey === 'vocab') {
          await recordStudy('reviews', total || 0, 'band45');
          if (passed) await recordStudy('linked', 1, 'band45');
        } else if (qKey === 'grammar') {
          await recordStudy('grammar', score || 0, 'band45');
        } else if (qKey === 'reading' || qKey === 'listening') {
          // v1.91: bài Đọc/Nghe của Band 4–5 tính như 1 bài đọc/nghe trong nhiệm vụ ngày (chỉ khi có câu đúng)
          if (score > 0) await recordStudy(qKey, 1, 'band45');
        } else if (isBoss) {
          await recordStudy('games', 1, 'band45');
          if (passed) {
            await recordStudy('boss', 1, 'band45'); await tally('boss');
            if (total && score >= total) await recordStudy('bossPerfect', 1, 'band45');
          }
        }
        const ratio = total ? score / total : 0;
        if (score <= 0) return 'Đã ghi nhận tiến độ nhiệm vụ. Chưa có câu đúng — thử lại để nhận EXP và vàng nhé!';
        const L = (await getMeta('log', {}))[dstr()] || {};
        const played = L.b45 || 0;
        const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
        await tally('games'); await logAdd('b45');
        const small = qKey === 'vstep'; // chặng ngắn: thưởng nhỏ nhưng đều đặn
        const baseGold = isBoss ? (passed ? 28 : 10) : small ? (passed ? 8 : 4) : (passed ? 14 : 6);
        const baseExp = isBoss ? (passed ? 20 : 8) : small ? (passed ? 8 : 4) : (passed ? 12 : 5);
        const gold = Math.round(baseGold * ratio * dim);
        const exp = Math.round(baseExp * ratio * dim);
        if (gold > 0) await earn(gold);
        if (exp > 0) await award(sk || 'voc', exp, 'Ôn Tập Trung Band 4–5');
        return dim === 0 ? 'Hôm nay đã chơi đủ lượt thưởng — đã ghi nhận tiến độ.' : `+${gold} 🪙 · +${exp} EXP`;
      },
      onProReward: async ({ qKey, sk, sec = 0 }) => {
        if (qKey === 'spk') await recordStudy('speak', 1, 'band45');
        else if (qKey === 'slab') await recordStudy('words', 15, 'band45');
        const L = (await getMeta('log', {}))[dstr()] || {};
        const played = L.b45 || 0;
        const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
        await logAdd('b45');
        const baseGold = qKey === 'spk' ? (sec >= 75 ? 16 : 10) : 10;
        const baseExp = qKey === 'spk' ? (sec >= 75 ? 18 : 10) : 10;
        const gold = Math.round(baseGold * dim);
        const exp = Math.round(baseExp * dim);
        if (gold > 0) await earn(gold);
        if (exp > 0) await award(sk || (qKey === 'spk' ? 'spe' : 'wri'), exp, qKey === 'spk' ? 'Band 4–5 Speaking Studio' : 'Band 4–5 Xưởng Lập Câu');
        return dim === 0 ? 'Hôm nay đã nhận đủ lượt thưởng — đã lưu tiến độ!' : `+${gold} 🪙 · +${exp} EXP`;
      },
      onWritingSubmit: async ({ unitId, title, task, prompt, text, words, isFree = false, isCompanion = false }) => {
        const today = dstr();
        const slotKey = `${unitId}:${isFree ? 'free' : isCompanion ? 'comp' : 'primary'}`;
        const normTxt = norm(text);
        let duplicateText = false;
        await updateMeta('writings', (w) => {
          const list = Array.isArray(w) ? w : [];
          duplicateText = list.some((x) => x.band45Unit === unitId && x.task === task && norm(x.text) === normTxt);
          if (duplicateText) return list;
          return [...list, { id: `b45_${Date.now()}`, at: Date.now(), date: today, task, title, prompt, text, words, band45Unit: unitId }].slice(-50);
        }, []);
        let firstRewardToday = false;
        await updateMeta('band45', (m) => {
          const base = m || {};
          const wday = base.wriRewardDay || {};
          firstRewardToday = !duplicateText && wday[slotKey] !== today;
          if (!firstRewardToday) return base;
          return { ...base, wriRewardDay: { ...wday, [slotKey]: today } };
        }, {});
        if (!firstRewardToday) {
          return duplicateText
            ? '✅ Bài viết này đã được lưu trong Nhật ký Viết (không cộng lại EXP).'
            : '✅ Đã lưu bản sửa mới vào Nhật ký Viết (mỗi mục viết thưởng 1 lần/ngày).';
        }
        await recordStudy('words', words, 'band45');
        const L = (await getMeta('log', {}))[today] || {};
        const played = L.b45 || 0;
        const dim = played < GAME_FULL_PER_DAY ? 1 : played < 2 * GAME_FULL_PER_DAY ? 0.5 : 0;
        await logAdd('b45');
        const exp = Math.round(Math.min(45, Math.round(words / 4)) * dim);
        if (exp > 0) await award('wri', exp, `${title} (${words} từ)`);
        return dim === 0
          ? `✅ Đã lưu bài (${words} từ) · Hôm nay đã đạt trần thưởng ngày.`
          : `✅ Đã nộp bài (${words} từ) · +${exp} EXP Viết!`;
      },
    });
  }
  if (state.sub === 'path') return viewPath(el, { go, state, tier: RANK.tier || 0, feed: () => autoFeed() });
  if (state.sub === 'cur') return viewCurriculum(el);
  if (state.sub?.startsWith('cur:')) return viewTopic(el, state.sub.slice(4));
  if (state.sub === 'gram') return gcCourse(el, gcCtx);
  if (state.sub?.startsWith('gram:')) return gcLesson(el, state.sub.slice(5), gcCtx);
  if (state.sub === 'affix') {
    return viewAffixLab(el, {
      importLesson,
      updateBadge,
      bump,
      award,
      openLesson: (id, title) => { state.from = null; go('library', 'gram:' + id, title); },
    });
  }
  if (state.sub === 'deck') {
    const cards = (await all('cards')).filter((c) => c.type !== 'grammar');
    return mountDeckBrowser(el, {
      title: 'Toàn bộ kho từ vựng',
      cards,
      pool: cards,
      accent: S.accent,
      onBack: () => go('library'),
      onPronPass: (card) => awardCardPron(card),
    });
  }
  if (state.sub?.startsWith('lmode:')) {
    const rest = state.sub.slice(6);
    const sep = rest.indexOf(':');
    const mode = rest.slice(0, sep);
    const lessonName = rest.slice(sep + 1);
    const allC = (await all('cards')).filter((c) => c.type !== 'grammar');
    const nbF = lessonName.startsWith('nb:') ? (await getFolders()).find((x) => x.id === lessonName.slice(3)) : null; // học một thư mục Sổ tay
    const cards = nbF ? allC.filter((c) => c.nb === nbF.id) : allC.filter((c) => c.lesson === lessonName);
    return mountLessonMode(el, mode, {
      lessonKey: lessonName,
      title: nbF ? `${nbF.em} ${nbF.name}` : lessonName,
      cards,
      pool: allC,
      accent: S.accent,
      award: (sk, pts, why) => award(sk, pts, why),
      onWeak: (c) => markWeak(c),
      onPronPass: (c) => awardCardPron(c),
      onSkipPass: async (lk, cs) => {
        const now = Date.now();
        const toUpd = cs.filter((c) => !c.id.startsWith('tmp:')).map((c) => ({ ...c, seen: true, state: 'review', interval: Math.max(7, c.interval || 7), due: Math.max(c.due || 0, now + 7 * DAY) }));
        if (toUpd.length) await putMany('cards', toUpd);
        updateBadge();
      },
      onBack: () => { if (nbF) return go('library', 'nb:' + nbF.id, `${nbF.em} ${nbF.name}`); state.libFilter = 'lessons'; go('library'); },
    });
  }
  if (state.sub === 'expr' || state.sub?.startsWith('expr:')) return viewExpressions(el, state.sub === 'expr' ? null : state.sub.slice(5), { go, toast, state, accent: S.accent });
  if (state.sub === 'nb' || state.sub?.startsWith('nb:')) {
    const lookup = async (w) => { DICT ||= await import('./js/dict.js'); return DICT.lookupWord(w); };
    return viewNotebook(el, state.sub === 'nb' ? null : state.sub.slice(3), {
      go, toast, state, lookup,
      searchDict: async (q) => { DICT ||= await import('./js/dict.js'); return DICT.searchDict(q); },
      openWordForm: (o) => openWordForm({ toast, lookup, ...o }),
      detailHTML: (c, pool) => `<div class="row small" style="gap:6px;margin-top:8px">${cardMetaBadgesHTML(c)}${c.ipa ? `<span class="muted">${esc(c.ipa)}</span>` : ''}</div>${cardToolsHTML(c, { accent: S.accent, masked: false, showMic: true })}${deepCardSectionsHTML(c, { pool, masked: false, compact: true })}<div class="muted small" style="margin-top:6px"><span class="tag">${esc(c.lesson)}</span></div>`,
      bindDetail: (det, c) => bindDeepCard(det, c, { onPronPass: (card) => awardCardPron(card) }),
      studyFolder: (fid, mode) => go('library', `lmode:${mode}:nb:${fid}`, 'Sổ tay'),
    });
  }
  const cards = await all('cards'); const texts = await all('texts'); const gs_ = await gcSummary(); const ps_ = await pathSummary(RANK.tier || 0);
  const starMap = await allLessonStars();
  const nbCount = cards.filter((c) => c.nb).length;
  const f = state.libFilter || 'vocab'; const qv = state.libQuery || '';
  const lessons = [...new Set([...cards.map((c) => c.lesson), ...texts.map((t) => t.lesson)])];
  let body = '';
  const match = (s) => !qv || norm(s).includes(norm(qv));
  if (f === 'grammar') {
    const gs = texts.filter((t) => t.kind === 'grammar' && match(t.title + ' ' + t.text));
    body = gs.map((g) => `<details class="item"><summary><span style="font-weight:600">${esc(g.title)}</span> <span class="tag">${esc(g.lesson)}</span></summary>
      <p style="white-space:pre-wrap">${esc(g.text)}</p>${(g.examples || []).map((x) => `<div class="ex small">• ${esc(x)} ${spk(x)}</div>`).join('')}
      <div class="muted small" style="margin-top:6px">${cards.filter((c) => c.ref === g.id).length} câu luyện trong phần Ôn tập</div></details>`).join('');
  } else if (f === 'lessons') {
    body = lessons.map((l) => {
      const cnt = cards.filter((c) => c.lesson === l && c.type !== 'grammar').length;
      const stN = lessonStarTotal(starMap[l]);
      return `<div class="item">
        <div class="row"><div class="grow"><b>${esc(l)}</b> <span class="tag ${stN >= 10 ? 'green' : stN > 0 ? 'yellow' : ''}">★ ${stN}/10</span>
        <div class="muted small">${cards.filter((c) => c.lesson === l).length} thẻ · ${texts.filter((t) => t.lesson === l && t.kind !== 'grammar').length} bài nghe/đọc</div></div>
        <button class="btn small" data-addto="${esc(l)}" title="Thêm từ vào bài này">＋ Từ</button><button class="btn danger small" data-del="${esc(l)}">Xoá</button></div>
        ${cnt ? `<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
          <button class="btn small" data-lmode="flash" data-ll="${esc(l)}">🃏 Học thẻ</button>
          <button class="btn small" data-lmode="quiz" data-ll="${esc(l)}">✏️ Bài tập</button>
          <button class="btn small" data-lmode="dict" data-ll="${esc(l)}">🎧 Nghe viết</button>
          <button class="btn small" data-lmode="pron" data-ll="${esc(l)}">🎙️ Phát âm</button>
          <button class="btn small" data-lmode="deck" data-ll="${esc(l)}">📋 CSV</button>
        </div>` : ''}
      </div>`;
    }).join('');
  } else {
    const cs = cards.filter((c) => (f === 'hard' ? c.hard : f === 'expr' ? String(c.lesson || '').startsWith('Cách nói hàng ngày') : c.type === f) && match(c.front + ' ' + c.back)).sort((a, b) => a.front.localeCompare(b.front));
    body = cs.map((c) => `<details class="item vc-libitem" data-cid="${esc(c.id)}"><summary class="row" style="flex-wrap:nowrap">${pic(c.img, 'pic')}<span class="grow"><span style="font-weight:600">${c.hard ? '⭐ ' : ''}${esc(c.front)}</span> <span class="muted">${esc(c.back)}</span></span>${meter(c)}</summary>
      <div class="vc-libbody">
        <div class="row small" style="gap:6px;margin-top:8px">${cardMetaBadgesHTML(c)}${c.ipa ? `<span class="muted">${esc(c.ipa)}</span>` : ''}</div>
        ${cardToolsHTML(c, { accent: S.accent, masked: false, showMic: true })}
        ${deepCardSectionsHTML(c, { pool: cards, masked: false, compact: true })}
        <div class="muted small" style="margin-top:8px"><span class="tag">${esc(c.lesson)}</span> ${c.seen ? `ôn lại sau ${Math.max(0, Math.ceil((c.due - Date.now()) / DAY))} ngày` : 'chưa học'}${c.lapses ? ` · quên ${c.lapses} lần` : ''}</div>
        <div class="row" style="gap:6px;margin-top:8px"><button class="btn" style="min-height:32px;padding:4px 10px;font-size:.85rem" data-star="${esc(c.id)}">${c.hard ? '☆ Bỏ đánh dấu từ khó' : '⭐ Đánh dấu từ khó'}</button><button class="btn" style="min-height:32px;padding:4px 10px;font-size:.85rem" data-edit="${esc(c.id)}">✏️ Sửa thẻ</button><button class="btn" style="min-height:32px;padding:4px 10px;font-size:.85rem" data-nb="${esc(c.id)}">${c.nb ? '📂 Đổi thư mục sổ tay' : '📒 Lưu vào sổ tay'}</button></div>
      </div></details>`).join('');
  }
  const b45Meta = await getMeta('band45', null);
  const b45DoneMap = b45Meta?.done || (await getMeta('sprintU14', { done: {} }))?.done || {};
  const band45Done = Object.entries(b45DoneMap).filter(([k, x]) => ['vocab', 'grammar', 'writing', 'boss'].includes(k.split(':')[1]) && x && x.pass).length;
  const b45Pct = Math.round((band45Done / 40) * 100);
  const pathPct = ps_?.total ? Math.round((ps_.done / ps_.total) * 100) : 0;
  el.innerHTML = `<div class="lib-bento">
    <div class="lib-bento-main">
      <button type="button" class="lib-card is-band45" id="openBand45Lib">
        <div class="lib-c-top">
          <span class="lib-c-ic">🎯</span>
          <span class="grow" style="min-width:0">
            <span class="row" style="gap:6px"><b class="lib-c-title">Ôn Tập Trung Band 4–5</b><span class="tag blue">10 Units</span></span>
            <span class="muted small lib-c-sub">Complete IELTS · Từ vựng · Ngữ pháp · Viết 4 bước &amp; Writing Ref</span>
          </span>
          <span class="lib-c-go">›</span>
        </div>
        <div class="lib-c-prog">
          <div class="td-v-bar grow"><i style="width:${b45Pct}%"></i></div>
          <span class="small muted"><b>${band45Done}/40</b> mục</span>
        </div>
      </button>
      <button type="button" class="lib-card is-path" id="pathB">
        <div class="lib-c-top">
          <span class="lib-c-ic">🧭</span>
          <span class="grow" style="min-width:0">
            <span class="row" style="gap:6px"><b class="lib-c-title">Lộ trình học IELTS</b><span class="tag green">Tự dẫn</span></span>
            <span class="muted small lib-c-sub">${ps_ ? (ps_.cur ? `Tiếp theo: ${esc(ps_.cur.title)}` : 'Đã hoàn tất toàn bộ lộ trình 🎉') : 'Chủ đề + ngữ pháp, tự dẫn bạn đi'}</span>
          </span>
          <span class="lib-c-go">›</span>
        </div>
        <div class="lib-c-prog">
          <div class="td-v-bar grow"><i style="width:${pathPct}%;background:var(--green)"></i></div>
          <span class="small muted"><b>${ps_ ? `${ps_.done}/${ps_.total}` : '0'}</b> bước</span>
        </div>
      </button>
    </div>
    <div class="lib-bento-sub">
      <button type="button" class="lib-mini" id="cur"><span class="lib-m-ic is-amber">🗺️</span><span class="grow" style="min-width:0"><b>Theo chủ đề</b><span class="muted small">25 chủ đề · 10★/bài</span></span><span class="muted">›</span></button>
      <button type="button" class="lib-mini" id="gram"><span class="lib-m-ic is-purple">📐</span><span class="grow" style="min-width:0"><b>Ngữ pháp</b><span class="muted small">${gs_ ? `${gs_.done}/${gs_.total} bài đã qua` : '42 bài'}</span></span><span class="muted">›</span></button>
      <button type="button" class="lib-mini" id="openAffix"><span class="lib-m-ic is-blue">🧬</span><span class="grow" style="min-width:0"><b>Tiền tố · Hậu tố &amp; Từ loại</b><span class="muted small">14 tiền tố · 16 hậu tố · 24 họ từ N/V/Adj/Adv</span></span><span class="muted">›</span></button>
      <button type="button" class="lib-mini" id="openExpr"><span class="lib-m-ic is-amber">🗣️</span><span class="grow" style="min-width:0"><b>Cách nói hàng ngày</b><span class="muted small">Lóng, idiom, thân mật ↔ trang trọng · 🎬 phim</span></span><span class="muted">›</span></button>
      <button type="button" class="lib-mini" id="openNb"><span class="lib-m-ic is-blue">📒</span><span class="grow" style="min-width:0"><b>Sổ tay từ vựng</b><span class="muted small">${nbCount} từ · thư mục của bạn</span></span><span class="muted">›</span></button>
      <button type="button" class="lib-mini" id="openDictLib"><span class="lib-m-ic is-green">🔍</span><span class="grow" style="min-width:0"><b>Từ điển Anh ↔ Việt</b><span class="muted small">16.250+ từ &amp; Online</span></span><span class="muted">›</span></button>
    </div>
  </div>
  <section class="lib-panel">
    <div class="chips">${[['vocab', 'Từ vựng'], ['colloc', 'Collocation'], ['expr', '🗣️ Cách nói'], ['grammar', 'Ngữ pháp'], ['hard', '⭐ Từ khó'], ['lessons', 'Các bài']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
    ${f !== 'lessons' ? `<div class="row" style="gap:6px;margin-bottom:8px"><input type="search" id="q" class="grow" placeholder="Tìm từ vựng, nghĩa hoặc bài học…" value="${esc(qv)}"><button type="button" class="btn small" id="libDeck" style="flex:none" title="Xem toàn bộ thẻ & xuất CSV/TSV">📋 Xuất CSV</button></div>` : ''}
    ${f === 'expr' ? '<button class="btn primary block wf-add" id="libExpr">🗣️ Mở kho Cách nói hàng ngày (216 cách nói)</button>' : ''}
    ${f === 'vocab' || f === 'colloc' || f === 'hard' ? `<button class="btn primary block wf-add" id="addWord">＋ Thêm ${f === 'colloc' ? 'collocation' : 'từ vựng'} của tôi</button>` : ''}
    <div class="list">${body || '<p class="muted">Chưa có mục nào.</p>'}</div>
    <div class="row" style="gap:8px">${f === 'lessons' || f === 'grammar' ? '<button class="btn grow" id="addWord">＋ Thêm từ của tôi</button>' : ''}<button class="btn grow" id="add">＋ Thêm bài học</button></div>
  </section>`;
  el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { state.libFilter = b.dataset.f; viewLibrary(el); });
  $('#q') && ($('#q').oninput = (e) => { state.libQuery = e.target.value; clearTimeout(viewLibrary._t); viewLibrary._t = setTimeout(async () => { await viewLibrary(el); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  $('#libDeck') && ($('#libDeck').onclick = () => go('library', 'deck', 'Toàn bộ kho từ & Xuất CSV'));
  $('#add').onclick = () => go('more');
  const wordForm = (card, extra = {}) => openWordForm({ card, toast, lookup: async (w) => { DICT ||= await import('./js/dict.js'); return DICT.lookupWord(w); }, onSaved: () => viewLibrary(el), ...extra });
  $('#addWord') && ($('#addWord').onclick = () => wordForm(null, { type: f === 'colloc' ? 'colloc' : 'vocab', word: f !== 'lessons' ? (qv || '').trim() : '' }));
  el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = async () => { const c = await get('cards', b.dataset.edit); if (c) wordForm(c); });
  $('#openExpr').onclick = () => go('library', 'expr', 'Cách nói hàng ngày');
  $('#libExpr') && ($('#libExpr').onclick = () => go('library', 'expr', 'Cách nói hàng ngày'));
  $('#openNb').onclick = () => go('library', 'nb', 'Sổ tay từ vựng');
  el.querySelectorAll('[data-nb]').forEach((b) => b.onclick = async () => {
    const c = await get('cards', b.dataset.nb); if (!c) return;
    const to = await pickFolder({ title: c.nb ? 'Chuyển sang thư mục' : 'Lưu vào sổ tay', current: c.nb || null }); if (!to) return;
    await setFolder([c.id], to); toast(`Đã lưu "${c.front}" vào ${(await getFolders()).find((x) => x.id === to)?.name || 'sổ tay'}`); viewLibrary(el);
  });
  el.querySelectorAll('[data-addto]').forEach((b) => b.onclick = () => wordForm(null, { lesson: b.dataset.addto }));
  $('#openDictLib') && ($('#openDictLib').onclick = () => { haptic(8); openDictMod(); });
  $('#openBand45Lib') && ($('#openBand45Lib').onclick = () => go('library', 'band45', 'Ôn Tập Trung Band 4–5'));
  $('#pathB').onclick = () => go('library', 'path', 'Lộ trình học');
  $('#cur').onclick = () => { state.from = null; go('library', 'cur', 'Lộ trình chủ đề'); };
  $('#gram').onclick = () => { state.from = null; go('library', 'gram', 'Ngữ pháp nền tảng'); };
  $('#openAffix').onclick = () => { state.from = null; go('library', 'affix', 'Tiền tố, Hậu tố & Từ loại'); };
  el.querySelectorAll('[data-lmode]').forEach((b) => b.onclick = () => go('library', `lmode:${b.dataset.lmode}:${b.dataset.ll}`, b.dataset.ll));
  el.querySelectorAll('[data-star]').forEach((b) => b.onclick = async () => { await toggleHard(b.dataset.star); viewLibrary(el); });
  const cardById = new Map(cards.map((x) => [x.id, x]));
  el.querySelectorAll('.vc-libitem').forEach((det) => {
    const c = cardById.get(det.dataset.cid);
    if (c) bindDeepCard(det, c, { onPronPass: (card) => awardCardPron(card) });
  });
  el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
    const l = b.dataset.del; if (!confirm(`Xoá bài "${l}" cùng toàn bộ thẻ và tiến độ của bài này?`)) return;
    await delMany('cards', cards.filter((c) => c.lesson === l).map((c) => c.id)); await delMany('texts', texts.filter((t) => t.lesson === l).map((t) => t.id));
    toast('Đã xoá'); viewLibrary(el);
  });
}

const gcCtx = { go, award, bump, importLesson, updateBadge };

/* ---------------- Lộ trình chủ đề (data/curriculum, tạo bởi tools/curriculum/build.mjs) ---------------- */
const curSuggest = (idx) => Object.keys(idx.levels).find((k) => (RANK.tier || 0) <= idx.levels[k].ranks[1]) || 'C1';
const curFail = (el) => { el.innerHTML = '<div class="callout yellow"><div class="ci">📡</div><div class="grow small">Chưa tải được lộ trình. Kiểm tra kết nối mạng rồi mở lại; lần sau app sẽ dùng được khi không có mạng.</div></div>'; };
const lvTabs = (idx, lv, sug) => `<div class="lvtabs">${Object.entries(idx.levels).map(([k, v]) => `<button class="lvtab ${k === lv ? 'on' : ''}" data-lv="${k}"><b>${k}</b><small>Band ${v.band}</small>${k === sug ? '<i>hợp với bạn</i>' : ''}</button>`).join('')}</div>`;
async function viewCurriculum(el) {
  let idx; try { idx = await curIndex(); } catch { return curFail(el); }
  const sug = curSuggest(idx); const lv = state.curLv || sug; const L = idx.levels[lv];
  const cnt = {}; for (const c of await all('cards')) cnt[c.lesson] = (cnt[c.lesson] || 0) + 1;
  const starMap = await allLessonStars();
  const total = idx.topics.reduce((n, t) => n + t.levels[lv].vocab + t.levels[lv].colloc, 0);
  el.innerHTML = `<div class="callout blue"><div class="ci">🧭</div><div class="grow small">Trình độ chia theo khung CEFR mà các kỳ thi Cambridge dùng, quy đổi sang band IELTS. Bậc ${RANK.tier || 0} của bạn hợp với <b>${sug}</b>. Mở bất kỳ chủ đề nào để luyện trọn <b>4 chế độ (10★)</b> hoặc <b>Thi vượt cấp</b>.</div></div>
  ${lvTabs(idx, lv, sug)}
  <div class="muted small" style="margin:2px 2px 10px">${L.vi} · ${idx.topics.length} chủ đề · ${total} từ và cụm từ</div>
  <div class="topicgrid">${idx.topics.map((t) => {
    const m = t.levels[lv]; if (!m) return ''; const tot = m.vocab + m.colloc; const lKey = `${t.en} · ${lv}`;
    const have = Math.min(tot, cnt[lKey] || 0); const pct = Math.round((have / tot) * 100);
    const stN = lessonStarTotal(starMap[lKey]);
    return `<button class="topic" data-t="${esc(t.id)}" style="--tc:${esc(t.color)}">${stN >= 10 ? '<span class="t-done">★10</span>' : stN > 0 ? `<span class="t-done" style="background:#f59e0b">★${stN}</span>` : pct >= 100 ? '<span class="t-done">✓</span>' : ''}<span class="t-em">${t.emoji}</span>
      <span class="t-name">${esc(t.vi)}</span><span class="t-en">${esc(t.en)}</span><span class="t-prev">${m.preview.slice(0, 5).join(' ')}</span>
      <span class="t-meta">${m.vocab} từ · ${m.colloc} cụm${m.reading ? ' · 📖' : ''}${m.listening ? ' · 🎧' : ''} · ★${stN}/10</span>
      <span class="t-bar"><i style="width:${Math.max(pct, stN * 10)}%"></i></span></button>`;
  }).join('')}</div>`;
  el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { state.curLv = b.dataset.lv; viewCurriculum(el); });
  el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { const t = idx.topics.find((x) => x.id === b.dataset.t); state.from = null; go('library', 'cur:' + t.id, t.vi); });
}
async function viewTopic(el, id) {
  let idx, t, T; try { idx = await curIndex(); t = idx.topics.find((x) => x.id === id); T = await curTopic(t); } catch { return curFail(el); }
  const sug = curSuggest(idx); const lv = state.curLv || sug; const L = T.lessons.find((x) => x.level === lv);
  if (!L) return curFail(el);
  const allCards = await all('cards');
  const have = new Set(allCards.map((c) => c.id));
  const normCards = normalizeLessonCards(L, allCards);
  const rec = await getLessonStars(L.lesson);
  const items = [...L.vocab.map((v) => ({ type: 'vocab', front: v.word, ...v })), ...L.collocations.map((v) => ({ type: 'colloc', front: v.phrase, ...v }))];
  const isIn = (x) => have.has(cardId(x.type, x.front)); const added = items.filter(isIn).length; const all_ = added >= items.length;
  const normMap = new Map(normCards.map((c) => [`${c.type}:${norm(c.front)}`, c]));
  const row = (x) => {
    const nc = normMap.get(`${x.type}:${norm(x.front)}`);
    return `<details class="item vc-libitem" data-tc="${esc(`${x.type}:${norm(x.front)}`)}"><summary class="row" style="flex-wrap:nowrap">${pic(x.img, 'pic')}<span class="grow"><b>${esc(x.front)}</b> <span class="muted">${esc(x.meaning)}</span></span>${isIn(x) ? '<span class="tag green">Đã thêm</span>' : ''}</summary>
      <div class="vc-libbody">
        <div class="row small" style="gap:6px;margin-top:8px">${cardMetaBadgesHTML(nc)}${nc.ipa ? `<span class="muted">${esc(nc.ipa)}</span>` : ''}</div>
        ${cardToolsHTML(nc, { accent: S.accent, masked: false, showMic: true })}
        ${deepCardSectionsHTML(nc, { pool: [...normCards, ...allCards], masked: false, compact: true })}
      </div></details>`;
  };
  const txt = [...(L.reading || []).map((r) => ['📖 Bài đọc', r]), ...(L.listening || []).map((r) => ['🎧 Bài nghe', r])];
  el.innerHTML = `<div class="topichero" style="--tc:${esc(t.color)}"><div class="th-em">${t.emoji}</div><div class="grow"><div class="th-name">${esc(t.vi)}</div><div class="small">${esc(t.en)} · ${lv} · Band ${idx.levels[lv].band}</div>
    <div class="th-prev">${items.slice(0, 8).map((x) => x.img).join(' ')}</div></div></div>
  ${lvTabs(idx, lv, sug)}
  ${masteryHubHTML(L.lesson, rec, normCards.length)}
  <div class="section">Từ vựng · ${L.vocab.length}</div><div class="list">${items.filter((x) => x.type === 'vocab').map(row).join('')}</div>
  <div class="section">Collocation · ${L.collocations.length}</div><div class="list">${items.filter((x) => x.type === 'colloc').map(row).join('')}</div>
  ${txt.length ? `<div class="section">Bài luyện kèm theo</div><div class="list">${txt.map(([k, r]) => `<div class="item"><b>${k}:</b> ${esc(r.title)} <span class="muted small">· ${r.questions.length} câu hỏi, mở ở mục Luyện tập sau khi thêm</span></div>`).join('')}</div>` : ''}
  <button class="btn ${all_ ? '' : 'primary'} block" id="addTopic" style="margin-top:14px">${all_ ? '✓ Đã có trong bài học · Ôn tập ngay' : added ? `＋ Thêm ${items.length - added} mục còn lại` : `＋ Học trước chủ đề này (${items.length} mục)`}</button>
  <p class="muted small">${all_ ? '' : 'Không cần bấm: lộ trình học tự thêm chủ đề này khi tới lượt. Bấm để học sớm hơn. '}Thêm vào chỉ tạo thẻ ôn tập. EXP và chỉ số chỉ tăng khi bạn ôn và làm bài.</p>`;
  el.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { state.curLv = b.dataset.lv; viewTopic(el, id); });
  el.querySelectorAll('.vc-libitem').forEach((det) => {
    const nc = normMap.get(det.dataset.tc);
    if (nc) bindDeepCard(det, nc, { onPronPass: (card) => awardCardPron(card) });
  });
  el.querySelectorAll('[data-ml-mode]').forEach((b) => b.onclick = () => {
    const mode = b.dataset.mlMode;
    mountLessonMode(el, mode, {
      lessonKey: L.lesson,
      title: `${t.vi} (${lv})`,
      cards: normCards,
      pool: [...normCards, ...allCards.filter((c) => c.type !== 'grammar')],
      accent: S.accent,
      award: (sk, pts, why) => award(sk, pts, why),
      onWeak: (c) => { if (!String(c.id).startsWith('tmp:')) markWeak(c); },
      onPronPass: (c) => awardCardPron(c),
      onSkipPass: async () => {
        await addTopic(L);
        const now = Date.now();
        const fresh = (await all('cards')).filter((c) => c.lesson === L.lesson);
        if (fresh.length) {
          await putMany('cards', fresh.map((c) => ({ ...c, seen: true, state: 'review', interval: Math.max(7, c.interval || 7), due: Math.max(c.due || 0, now + 7 * DAY) })));
        }
        updateBadge();
      },
      onBack: () => viewTopic(el, id),
    });
    window.scrollTo(0, 0);
  });
  $('#addTopic').onclick = async () => {
    if (all_) return go('review');
    const r = await addTopic(L); toast(`Đã thêm ${r.cards} thẻ${r.texts ? ` và ${r.texts} bài đọc/nghe` : ''}`); updateBadge(); viewTopic(el, id);
  };
}

/* ---------------- Kho từ tự động (js/vocab-feed.js) ---------------- */
// Lộ trình học thêm chủ đề trước; Kho từ tự động chỉ chạy khi lộ trình đã thêm hết chủ đề
const autoFeed = async (quiet = true) => {
  let r; try { r = await pathFeed(RANK.tier || 0); } catch { r = { added: 0, exhausted: true }; }
  let x = 0; try { x = await exprFeed((await settings()).exprPerDay ?? 3); } catch {} // v3.22.0: cách nói hàng ngày xen vào hàng thẻ mới
  return x + (r.added || 0) + (r.exhausted ? (await feedVocab(quiet, RANK.tier || 0)) || 0 : 0);
};
const feedInfo = () => vocabFeedInfo(RANK.tier || 0);

/* ---------------- Thêm bài & Cài đặt (Hub Menu 6 nhóm · v1.64.0) ---------------- */
async function viewMore(el) {
  const saveS = async (patch) => {
    await updateMeta('settings', (x) => ({ ...x, ...patch }), {});
    S = await settings();
    setSpeechSettings(S);
    setHapticEnabled(S.haptic !== false);
  };
  const doImport = async (text) => {
    let obj; try { obj = extractJsonObject(text); } catch { return toast('Mã JSON chưa đúng. Hãy sao chép lại toàn bộ đoạn Claude gửi.', 3500); }
    try {
      if (isWeekPlanJson(obj)) {
        const r = await importWeekPlan(obj);
        toast(`Đã nhập kế hoạch tuần ${r.plan.week} (${r.plan.quests.length} nhiệm vụ${r.cards ? `, +${r.cards} thẻ` : ''})`, 3800);
        const jt = $('#json'); if (jt) jt.value = '';
        updateBadge();
        return;
      }
      const r = await importLesson(obj); toast(`Đã nhập ${r.cards} thẻ và ${r.texts} bài`);
      if (r.report) { const warn = syncReportText(r.report); if (warn) setTimeout(() => toast(`⚠️ ${warn}`, 5000), 2400); if (obj.app === 'ielts-app-backup') setTimeout(() => location.reload(), warn ? 6000 : 1600); }
      const jt = $('#json'); if (jt) jt.value = '';
      updateBadge();
    } catch (e) { toast('Lỗi khi nhập: ' + e.message, 4000); }
  };

  const notify = await getMeta('notify', null);
  const wpCfg = await getMeta('wallpaperCfg', null);
  const pomoSt = await getMeta('pomodoro', null);
  const todayPomo = pomoSt?.byDay?.[dstr()] || { sessions: 0, minutes: 0 };
  const R = curRule();
  const sub = state.sub || '';

  const wpStyleNames = { doodle: 'Vẽ nguệch ngoạc', normal: 'Bình thường', highlight: 'Tô sáng', grid: 'Sổ ô ly' };
  const wpSrcNames = { weak: 'Từ yếu', due: 'Đến hạn', lesson: 'Theo bài', custom: 'Tự chọn' };
  const wpSummary = wpCfg
    ? `${wpSrcNames[wpCfg.source] || 'Từ yếu'} · ${wpCfg.count || 10} từ · ${wpStyleNames[wpCfg.style] || 'Vẽ nguệch ngoạc'}${wpCfg.showIpa === false ? '' : ' · IPA'}`
    : 'Ôn từ yếu & từ đến hạn ngay trên màn hình khóa mỗi ngày';

  /* ---------- HUB CHÍNH (Cài đặt) ---------- */
  if (!sub) {
    const h = await hero();
    const displayName = (S.profileName || h.name || 'Bạn học IELTS').trim();
    const displayGoal = (S.studyGoal || h.motto || 'Chưa đặt mục tiêu — chạm để viết mục tiêu IELTS của bạn').trim();
    const tier = RANK?.tier || 0;
    const activeVoice = NEURAL_VOICES.find((v) => v.id === S.voice)?.name?.split(' (')[0] || (S.ttsEngine === 'device' ? 'Giọng máy' : 'Neural HD');
    const studySub = `${S.newPerDay} thẻ mới${S.maxReviewPerDay ? ` · tối đa ${S.maxReviewPerDay} ôn` : ''} · ${activeVoice} · ${S.rate}×`;
    const passiveTags = [
      wpCfg ? 'Hình nền ✓' : '',
      notify?.lockPinned ? 'Đang ghim' : '',
      notify?.webPush ? 'Web Push' : '',
    ].filter(Boolean).join(' · ') || 'Hình nền từ vựng, ghim màn hình khóa & Web Push';
    const discSub = `${DISCIPLINE_MODES[S.disciplineMode || 'vua']?.label || 'Nghiêm vừa'} · ${remindTimesOf(S).join(' · ')}`;

    el.innerHTML = `
    <div class="set-profile card" id="setProfileCard">
      <img class="set-avatar" src="${tierImg(tier, h.gender)}" alt="" onerror="this.onerror=null;this.src='${tierImg(tier, 'male')}'">
      <div class="grow">
        <div class="set-name">${esc(displayName)} <span class="tag blue">Band ${fb(TIERS[tier]?.band || 0)}</span></div>
        <div class="set-goal small muted">${esc(displayGoal)}</div>
      </div>
      <button class="btn small" id="editProfileBtn">Sửa</button>
    </div>

    <div class="set-featured-grid">
      <div class="set-feat wp">
        <div class="set-feat-head">
          <span class="set-feat-ic">🖼️</span>
          <div class="grow">
            <div class="set-feat-t">Hình nền từ vựng <span class="tag green">NEW</span></div>
            <div class="set-feat-sub">${esc(wpSummary)}</div>
          </div>
        </div>
        <div class="row" style="margin-top:10px">
          ${wpCfg ? '<button class="btn primary grow small" id="quickWallpaperBtn">⚡ Tạo nhanh 1 chạm</button>' : ''}
          <button class="btn ${wpCfg ? '' : 'primary'} grow small" id="openWallpaperWiz">🎨 ${wpCfg ? 'Tuỳ chỉnh 6 bước' : 'Thiết lập 6 bước'}</button>
        </div>
      </div>

      <div class="set-feat pomo">
        <div class="set-feat-head">
          <span class="set-feat-ic">🍅</span>
          <div class="grow">
            <div class="set-feat-t">Đồng hồ Pomodoro <span class="tag purple">NEW</span></div>
            <div class="set-feat-sub">${todayPomo.sessions ? `Hôm nay: ${todayPomo.sessions} phiên · ${todayPomo.minutes} phút tập trung` : 'Tập trung cùng nhân vật học bài, nhạc Lofi & thời tiết offline'}</div>
          </div>
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn primary grow small" id="openPomodoro">▶ Bắt đầu tập trung (${pomoSt?.workMin || 25}p)</button>
        </div>
      </div>
    </div>

    <div class="set-menu">
      <button class="set-row is-sync" data-more="sync">
        <span class="set-row-ic">📲</span>
        <span class="grow"><span class="set-row-t">Thiết bị &amp; Đồng bộ</span><span class="set-row-d">Chuyển kết quả học điện thoại ↔ máy tính bằng mã 6 số / quét QR</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
      <button class="set-row" data-more="passive">
        <span class="set-row-ic">🎯</span>
        <span class="grow"><span class="set-row-t">Tiện ích &amp; Học thụ động</span><span class="set-row-d">${esc(passiveTags)}</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
      <button class="set-row" data-more="study">
        <span class="set-row-ic">⚙️</span>
        <span class="grow"><span class="set-row-t">Hồ sơ, Học tập &amp; Giọng đọc</span><span class="set-row-d">${esc(studySub)}</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
      <button class="set-row" data-more="discipline">
        <span class="set-row-ic">⏰</span>
        <span class="grow"><span class="set-row-t">Kỷ luật &amp; Nhắc học 3 phiên</span><span class="set-row-d">${esc(discSub)}</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
      <button class="set-row" data-more="import">
        <span class="set-row-ic">📥</span>
        <span class="grow"><span class="set-row-t">Nhập bài học &amp; Kế hoạch tuần</span><span class="set-row-d">Dán JSON từ Claude, chọn tệp hoặc gõ nhanh từng dòng</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
      <button class="set-row" data-more="backup">
        <span class="set-row-ic">💾</span>
        <span class="grow"><span class="set-row-t">Sao lưu, Gói hình &amp; Giới thiệu</span><span class="set-row-d">Xuất/khôi phục JSON, cài PWA, hướng dẫn 6 bước · v${APP_VERSION}</span></span>
        <span class="set-row-arr" aria-hidden="true">›</span>
      </button>
    </div>

    <div class="section">👤 Tác giả &amp; Cộng đồng</div>
    <div class="card about" style="padding:12px 14px">${authorCardHtml()}</div>

    <p class="muted small center" style="margin-top:24px">IELTS Mỗi Ngày · bản ${APP_VERSION}<br>© ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}</p>`;

    $('#editProfileBtn').onclick = () => go('more', 'study', 'Hồ sơ & Cài đặt học');
    $('#openWallpaperWiz').onclick = () => { haptic(10); openWallpaperMod('wizard'); };
    $('#quickWallpaperBtn') && ($('#quickWallpaperBtn').onclick = () => { haptic(10); openWallpaperMod('quick'); });
    $('#openPomodoro').onclick = () => { haptic(10); openPomodoroMod(); };
    const subTitles = {
      passive: 'Tiện ích & Học thụ động',
      study: 'Hồ sơ & Cài đặt học',
      discipline: 'Kỷ luật & Nhắc học',
      import: 'Nhập bài & Kế hoạch tuần',
      backup: 'Sao lưu & Giới thiệu',
    };
    el.querySelectorAll('[data-more]').forEach((b) => {
      b.onclick = () => {
        haptic(8);
        if (b.dataset.more === 'sync') return openSyncMod();
        go('more', b.dataset.more, subTitles[b.dataset.more] || 'Cài đặt');
      };
    });
    return;
  }

  /* ---------- TRANG CON 1: TIỆN ÍCH & HỌC THỤ ĐỘNG ---------- */
  if (sub === 'passive') {
    el.innerHTML = `
    <div class="section" style="margin-top:4px">🖼️ Hình nền từ vựng màn hình khóa</div>
    <div class="card">
      <p class="small" style="margin:0 0 8px"><b>${wpCfg ? 'Đã lưu cấu hình hình nền' : 'Tạo ảnh PNG từ vựng sắc nét 100% offline'}</b></p>
      <p class="small muted" style="margin:0 0 10px">${esc(wpSummary)}</p>
      <div class="row">
        ${wpCfg ? '<button class="btn primary grow" id="quickWallpaperBtn">⚡ Tạo nhanh ảnh hôm nay</button>' : ''}
        <button class="btn ${wpCfg ? '' : 'primary'} grow" id="openWallpaperWiz">🎨 ${wpCfg ? 'Tuỳ chỉnh 6 bước' : 'Mở Studio 6 bước'}</button>
      </div>
      <label class="row" style="color:var(--text);font-size:.9rem;margin:12px 0 0;cursor:pointer">
        <input type="checkbox" id="wpRemind07" ${wpCfg?.remind07 ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
        <span>Nhắc đổi hình nền bộ từ mới lúc <b>07:00</b> (chạm thông báo mở ngay 1 chạm)</span>
      </label>
      <p class="small muted" style="margin:6px 0 0">Trên web (PWA), hệ điều hành không cho phép tự ghi đè ảnh màn hình khóa ngầm. Bấm <b>Tạo nhanh 1 chạm</b> rồi tải/chia sẻ để đặt làm màn hình khóa trong vài giây.</p>
    </div>

    <div class="section">📌 Thẻ từ màn hình khóa &amp; Web Push</div>
    <div class="card">
      <p class="small" style="margin:0 0 8px"><b>Trạng thái:</b>${notify?.on ? ' <span class="tag green">Thông báo bật</span>' : ' <span class="tag">Chưa bật</span>'}${notify?.lockPinned ? ' <span class="tag blue">Đang ghim</span>' : ''}${notify?.webPush ? ' <span class="tag green">Web Push</span>' : ''}</p>
      <div class="row"><button class="btn grow" id="notif">🔔 Bật thông báo</button><button class="btn grow" id="testN">📘 Gửi thử từ vựng</button></div>
      <button class="btn block ${notify?.lockPinned ? '' : 'primary'}" id="pinLock" style="margin-top:8px">${notify?.lockPinned ? '📌 Đang ghim từ vựng trên màn hình khóa (bấm để tắt)' : '📌 Ghim thẻ từ vựng lên màn hình khóa'}</button>
      <div class="row" style="margin-top:8px">
        <button class="btn grow ${notify?.webPush ? '' : 'primary'}" id="webPushBtn">${notify?.webPush ? '🚀 Đang bật Web Push đúng giờ (tắt)' : '🚀 Bật Web Push đúng giờ (6 lần/ngày)'}</button>
        ${notify?.webPush ? '<button class="btn" id="testPushBtn">⚡ Thử Push</button>' : ''}
      </div>
      <p class="small muted" style="margin:8px 0 0">Thông báo hiển thị từ vựng kèm IPA, nghĩa, ví dụ &amp; phiên học còn thiếu; có nút <b>🔄 Từ khác</b> và <b>✅ Đã nhớ</b> lật từ ngay trên màn hình khóa.</p>
      <details class="toggle" style="margin-top:10px"><summary>Giới hạn của nhắc nhở trên web</summary>
      <div class="note warn small">Trên <b>Android (Chrome)</b>, app đã cài có thể tự nhắc nền nhưng máy quyết định giờ nếu không dùng Web Push. Trên <b>iPhone</b>, cần iOS ≥ 16.4 và đã Thêm vào Màn hình chính để bật Web Push; hoặc dùng lịch <code>.ics</code> / Google Calendar ở mục Kỷ luật.</div></details>
    </div>`;

    $('#openWallpaperWiz').onclick = () => { haptic(10); openWallpaperMod('wizard'); };
    $('#quickWallpaperBtn') && ($('#quickWallpaperBtn').onclick = () => { haptic(10); openWallpaperMod('quick'); });
    $('#wpRemind07').onchange = async (e) => {
      await updateMeta('wallpaperCfg', (x) => ({ ...(x || {}), remind07: e.target.checked }), {});
      toast(e.target.checked ? 'Đã bật nhắc đổi hình nền lúc 07:00' : 'Đã tắt nhắc đổi hình nền 07:00');
    };
    $('#notif').onclick = () => enableNotifications(render);
    $('#testN').onclick = testNotification;
    $('#pinLock').onclick = () => pinLockVocab(!notify?.lockPinned, render);
    $('#webPushBtn').onclick = () => notify?.webPush ? disableWebPush(render) : enableWebPush(remindTimesOf(S), render);
    $('#testPushBtn') && ($('#testPushBtn').onclick = testWebPush);
    return;
  }

  /* ---------- TRANG CON 2: HỒ SƠ, HỌC TẬP & GIỌNG ĐỌC ---------- */
  if (sub === 'study') {
    const h = await hero();
    const rateOpts = [0.7, 0.85, 1.0, 1.15];
    const capOpts = [0, 20, 30, 50, 80, 100];
    const curRate = Number(S.rate) || 0.9;
    const closestRate = rateOpts.reduce((best, r) => Math.abs(r - curRate) < Math.abs(best - curRate) ? r : best, rateOpts[0]);

    el.innerHTML = `
    <div class="section" style="margin-top:4px">👤 Hồ sơ &amp; Mục tiêu IELTS</div>
    <div class="card">
      <label for="profName" style="margin-top:0">Tên của bạn</label>
      <input type="text" id="profName" maxlength="40" placeholder="Ví dụ: Minh Anh" value="${esc(S.profileName || h.name || '')}">
      <label for="profGoal">Mục tiêu học (hiển thị trong Cài đặt &amp; góc Pomodoro)</label>
      <input type="text" id="profGoal" maxlength="110" placeholder="Ví dụ: Đạt IELTS 6.5 trước tháng 10/2027" value="${esc(S.studyGoal || h.motto || '')}">
      <button class="btn primary block" id="saveProfBtn" style="margin-top:10px">💾 Lưu hồ sơ</button>
    </div>

    <div class="section">📚 Ôn tập &amp; Nhịp thẻ hằng ngày</div>
    <div class="card">
      <label class="row" style="color:var(--text);font-size:.93rem;margin:0 0 10px;cursor:pointer">
        <input type="checkbox" id="auto" ${S.autoOpen ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
        <span>Vào app là mở ngay phần Ôn tập nếu có thẻ đến hạn</span>
      </label>
      <label class="row" style="color:var(--text);font-size:.93rem;margin:0 0 12px;cursor:pointer">
        <input type="checkbox" id="newEx" ${S.newCardExercise !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
        <span>Làm ngay 1 bài tập củng cố sau mỗi thẻ mới</span>
      </label>
      <label for="npd" style="margin-top:0">Số thẻ mới mỗi ngày</label>
      <input type="number" id="npd" min="0" max="100" value="${S.newPerDay}">
      <label for="xpd" style="margin-top:12px">Cách nói hàng ngày xen vào ôn tập <span class="muted small">(lóng, idiom, thân mật ↔ trang trọng)</span></label>
      <select id="xpd">${[0, 2, 3, 5, 8].map((n) => `<option value="${n}" ${(S.exprPerDay ?? 3) === n ? 'selected' : ''}>${n ? `${n} cách nói mỗi ngày` : 'Tắt'}</option>`).join('')}</select>
      <label style="margin-top:12px">Giới hạn số thẻ ôn tối đa mỗi ngày <span class="muted small">(tránh ngợp khi tồn thẻ)</span></label>
      <div class="rate-pills" id="capPills">
        ${capOpts.map((n) => `<button type="button" class="pill-opt ${(Number(S.maxReviewPerDay) || 0) === n ? 'active' : ''}" data-cap="${n}">${n === 0 ? 'Không giới hạn' : `${n} thẻ`}</button>`).join('')}
      </div>
      <div id="feedBox" class="callout" style="margin-top:12px;margin-bottom:0"><div class="ci">📦</div><div class="grow small">Đang tải Kho từ…</div></div>
    </div>

    <div class="section">🎙️ Giọng đọc, Âm thanh &amp; Rung</div>
    <div class="card">
      <label for="ttsEng" style="margin-top:0">Nguồn giọng đọc tiếng Anh</label>
      <select id="ttsEng">
        <option value="neural" ${(S.ttsEngine || 'neural') !== 'device' ? 'selected' : ''}>🎙️ Giọng AI chuẩn bản xứ (Neural HD · tự lưu offline)</option>
        <option value="device" ${S.ttsEngine === 'device' ? 'selected' : ''}>📱 Giọng sẵn trên điện thoại/máy (offline 100%)</option>
      </select>
      <label for="acc">Chất giọng</label>
      <select id="acc">
        <option value="en-GB" ${S.accent === 'en-GB' ? 'selected' : ''}>🇬🇧 Anh – Anh (IELTS UK)</option>
        <option value="en-US" ${S.accent === 'en-US' ? 'selected' : ''}>🇺🇸 Anh – Mỹ (US)</option>
        <option value="en-AU" ${S.accent === 'en-AU' ? 'selected' : ''}>🇦🇺 Anh – Úc (AU)</option>
      </select>
      <div id="voiceWrap" ${(S.ttsEngine || 'neural') === 'device' ? 'hidden' : ''}>
        <label for="ttsVoice">Người đọc bản xứ (Neural HD)</label>
        <select id="ttsVoice">${NEURAL_VOICES.filter((v) => v.accent === (S.accent || 'en-GB')).map((v) => `<option value="${v.id}" ${S.voice === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
        <div class="muted small" style="margin-top:4px">Âm thanh tự lưu vào bộ đệm máy sau lần nghe đầu tiên — dùng được cả khi mất mạng.</div>
      </div>
      <label style="margin-top:12px">Tốc độ đọc: <b id="rv">${curRate}×</b></label>
      <div class="rate-pills" id="ratePills">
        ${rateOpts.map((r) => `<button type="button" class="pill-opt ${closestRate === r ? 'active' : ''}" data-rate="${r}">${r}×</button>`).join('')}
      </div>
      <button class="btn block" style="margin-top:10px" id="testVoice">🔊 Thử giọng đọc hiện tại</button>
      <div class="set-toggles">
        <label class="row" style="color:var(--text);font-size:.92rem;cursor:pointer">
          <input type="checkbox" id="sfxToggle" ${S.sfx !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
          <span>🔔 Âm thanh hiệu ứng &amp; chuông</span>
        </label>
        <label class="row" style="color:var(--text);font-size:.92rem;cursor:pointer">
          <input type="checkbox" id="xmasToggle" ${S.xmas !== 'off' ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
          <span>🎄 Trang trí Noel (tự bật 01/12 → 05/01)</span>
        </label>
        <label class="row" style="color:var(--text);font-size:.92rem;cursor:pointer">
          <input type="checkbox" id="hapticToggle" ${S.haptic !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--blue)">
          <span>📳 Rung nhẹ khi thao tác (Haptic)</span>
        </label>
      </div>
    </div>`;

    $('#saveProfBtn').onclick = async () => {
      const profileName = $('#profName').value.trim();
      const studyGoal = $('#profGoal').value.trim();
      await saveS({ profileName, studyGoal });
      if (profileName || studyGoal) {
        const curH = await hero();
        await saveHeroProfile({ name: profileName || curH.name, gender: curH.gender, profile: curH.profile, motto: studyGoal || curH.motto });
      }
      haptic(12);
      toast('Đã lưu hồ sơ & mục tiêu IELTS ✓');
    };
    $('#auto').onchange = (e) => saveS({ autoOpen: e.target.checked });
    $('#newEx').onchange = (e) => { saveS({ newCardExercise: e.target.checked }); toast(e.target.checked ? 'Đã bật bài tập củng cố sau thẻ mới' : 'Đã tắt bài tập thẻ mới (lướt thẻ nhanh hơn)'); };
    el.querySelectorAll('[data-cap]').forEach((b) => {
      b.onclick = async () => {
        const cap = +b.dataset.cap;
        await saveS({ maxReviewPerDay: cap });
        el.querySelectorAll('[data-cap]').forEach((x) => x.classList.toggle('active', +x.dataset.cap === cap));
        haptic(8);
        updateBadge();
        toast(cap ? `Giới hạn tối đa ${cap} thẻ ôn/ngày` : 'Đã bỏ giới hạn số thẻ ôn/ngày');
      };
    });
    const renderFeed = () => feedInfo().then((f) => {
      const box = $('#feedBox'); if (!box) return;
      if (!f) { box.querySelector('.grow').textContent = 'Chưa tải được Kho từ. Có mạng lại thì app tự thêm từ mới.'; return; }
      box.querySelector('.grow').innerHTML = `<b>Kho từ tự động</b>: ${f.idx.words.toLocaleString('vi')} từ + ${f.idx.colloc.toLocaleString('vi')} collocation, A1 → C2. Mỗi ngày app tự thêm thẻ mới cho đủ số ở trên.
        <div style="margin-top:6px">${f.done ? 'Bạn đã đi hết kho 🎉' : `Đang ở: <b>${f.ch.lv}</b> · phần ${f.ch.part}/${f.ofLv}`}</div>
        <label for="fst" style="margin-top:8px">Bắt đầu từ trình độ</label><select id="fst">${f.idx.levels.map((l) => `<option ${l === f.st.start ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <div class="muted" style="margin-top:4px">A1–A2 ≈ band 2–3.5 · B1 ≈ 4–5 · B2 ≈ 5.5–6.5 · C1 ≈ 7–8 · C2 ≈ 8.5+</div>
        <div class="muted" style="margin-top:6px">${esc(f.idx.credits)}</div>`;
      $('#fst').onchange = async (e) => { await setMeta('feed', { start: e.target.value, chunk: -1 }); toast('Từ mới tiếp theo sẽ lấy từ ' + e.target.value); await autoFeed(false); renderFeed(); };
    });
    $('#xpd').onchange = async (e) => { await saveS({ exprPerDay: +e.target.value }); toast(+e.target.value ? `Mỗi ngày xen ${e.target.value} cách nói vào phần ôn` : 'Đã tắt cách nói hàng ngày trong phần ôn'); };
    $('#npd').onchange = async (e) => { await saveS({ newPerDay: Math.max(0, +e.target.value || 0) }); await autoFeed(false); renderFeed(); };
    renderFeed();
    $('#ttsEng').onchange = async (e) => {
      await saveS({ ttsEngine: e.target.value });
      $('#voiceWrap').hidden = e.target.value === 'device';
      toast(e.target.value === 'neural' ? 'Đã bật Giọng AI chuẩn bản xứ (Neural HD)' : 'Đã chuyển sang giọng sẵn trên máy');
    };
    $('#acc').onchange = async (e) => {
      const acc = e.target.value;
      const defV = (DEFAULT_VOICE_BY_ACCENT[acc] || DEFAULT_VOICE_BY_ACCENT['en-GB']).f;
      await saveS({ accent: acc, voice: defV });
      const sel = $('#ttsVoice');
      if (sel) sel.innerHTML = NEURAL_VOICES.filter((v) => v.accent === acc).map((v) => `<option value="${v.id}" ${v.id === defV ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
    };
    $('#ttsVoice').onchange = (e) => saveS({ voice: e.target.value });
    el.querySelectorAll('[data-rate]').forEach((b) => {
      b.onclick = async () => {
        const r = +b.dataset.rate;
        await saveS({ rate: r });
        $('#rv').textContent = `${r}×`;
        el.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('active', +x.dataset.rate === r));
        haptic(8);
      };
    });
    $('#testVoice').onclick = async () => {
      await speak('Welcome to your daily IELTS practice. Clear pronunciation builds lasting confidence.');
      const st = speechStatus();
      toast(st.lastMode === 'neural' ? `🎙️ Đang phát giọng Neural HD (${st.voice})` : '📱 Đang phát giọng trên thiết bị', 2500);
    };
    $('#sfxToggle').onchange = async (e) => {
      await saveS({ sfx: e.target.checked });
      if (e.target.checked) beep(880, 90);
      toast(e.target.checked ? 'Đã bật âm thanh hiệu ứng' : 'Đã tắt âm thanh hiệu ứng');
    };
    $('#xmasToggle').onchange = async (e) => {
      await saveS({ xmas: e.target.checked ? 'auto' : 'off' });
      syncXmas({ tab: state.tab, sub: state.sub, mode: S.xmas });
      toast(e.target.checked ? 'Trang trí Noel: tự bật theo mùa' : 'Đã tắt trang trí Noel');
    };
    $('#hapticToggle').onchange = async (e) => {
      await saveS({ haptic: e.target.checked });
      if (e.target.checked) haptic(14);
      toast(e.target.checked ? 'Đã bật rung nhẹ khi thao tác' : 'Đã tắt rung');
    };
    return;
  }

  /* ---------- TRANG CON 3: KỶ LUẬT & NHẮC HỌC 3 PHIÊN ---------- */
  if (sub === 'discipline') {
    el.innerHTML = `
    <div class="section" style="margin-top:4px">⏰ Kỷ luật &amp; Nhắc học 3 phiên mỗi ngày</div>
    <div class="card">
      <p class="small muted" style="margin-top:0">Mỗi ngày cần học đủ 3 phiên (Sáng &lt;12h, Chiều 12–18h, Tối ≥18h). Hiện tại: thiếu 1 phiên trừ <b>${R.missSlotExp} EXP &amp; ${R.missSlotGold} 🪙</b>; bỏ 1 ngày trừ <b>${R.absentExp} EXP, ${R.absentGold} 🪙, ${R.absentStat[0]} chỉ số</b> + bắt làm bài kiểm tra trí nhớ.</p>
      <label for="dmode" style="margin-top:4px">Mức độ kỷ luật</label>
      <select id="dmode">${Object.entries(DISCIPLINE_MODES).map(([k, m]) => `<option value="${k}" ${(S.disciplineMode || 'vua') === k ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>
      <div class="rtimes">
        <div><label for="rt0" style="margin-top:0">🌅 Sáng</label><input type="time" id="rt0" value="${remindTimesOf(S)[0]}"></div>
        <div><label for="rt1" style="margin-top:0">☀️ Chiều</label><input type="time" id="rt1" value="${remindTimesOf(S)[1]}"></div>
        <div><label for="rt2" style="margin-top:0">🌙 Tối</label><input type="time" id="rt2" value="${remindTimesOf(S)[2]}"></div>
      </div>
      <p class="small" style="margin:14px 0 6px"><b>Lịch nhắc hằng ngày (chắc chắn nhất):</b> thêm 3 lời nhắc lặp lại vào ứng dụng Lịch.</p>
      <button class="btn block" id="ics">📅 Tải lịch nhắc 3 phiên/ngày (.ics)</button>
      <div class="row" style="margin-top:6px"><a class="btn grow small" id="gcal0" target="_blank" rel="noopener">GCal Sáng</a><a class="btn grow small" id="gcal1" target="_blank" rel="noopener">GCal Chiều</a><a class="btn grow small" id="gcal2" target="_blank" rel="noopener">GCal Tối</a></div>
    </div>`;

    $('#dmode').onchange = async (e) => { await saveS({ disciplineMode: e.target.value }); toast('Đã đổi chế độ kỷ luật: ' + DISCIPLINE_MODES[e.target.value].label); viewMore(el); };
    const curTimes = () => [$('#rt0').value || '08:00', $('#rt1').value || '13:00', $('#rt2').value || '20:00'];
    const setG = () => { const ts = curTimes(); DISCIPLINE.slots.forEach((sl, i) => { $(`#gcal${i}`).href = gcalLink(ts[i], sl.name); }); }; setG();
    [0, 1, 2].forEach((i) => { $(`#rt${i}`).onchange = async () => { const ts = curTimes(); await saveS({ remindTimes: ts, remindTime: ts[2] }); setG(); syncWebPushTimes(ts); toast('Đã lưu 3 khung giờ nhắc'); }; });
    $('#ics').onclick = () => download('nhac-hoc-ielts-3-phien.ics', icsFile(curTimes()), 'text/calendar');
    return;
  }

  /* ---------- TRANG CON 4: NHẬP BÀI HỌC & KẾ HOẠCH TUẦN ---------- */
  if (sub === 'import') {
    el.innerHTML = `
    <div class="section" style="margin-top:4px">📥 Nhập bài học &amp; Kế hoạch tuần</div>
    <div class="callout blue"><div class="ci">📸</div><div class="grow small">Gửi ảnh bài học hoặc báo cáo tuần cho Claude. Dán đoạn mã JSON bài học hoặc kế hoạch tuần <code>{week, focus, quests, lessons}</code> vào ô dưới và bấm <b>Nhập</b>.</div></div>
    <textarea id="json" placeholder='{"lesson":"Unit 2","vocab":[...]} hoặc {"week":"${mondayOf()}","focus":["lis","wri"],"quests":[...]}'></textarea>
    <div class="row" style="margin-top:8px"><button class="btn primary grow" id="doImport">Nhập</button>
    <label class="btn grow" style="margin:0;color:var(--text)">Chọn tệp .json<input type="file" id="file" accept=".json,application/json" hidden></label></div>
    <details class="toggle" style="margin-top:12px" open><summary>Gõ nhanh từng dòng: <b>từ | nghĩa | ví dụ</b></summary>
      <label>Tên bài</label><input type="text" id="qlesson" placeholder="Ví dụ: Unit 3 - Education">
      <label>Loại</label><select id="qtype"><option value="vocab">Từ vựng</option><option value="colloc">Collocation</option></select>
      <label>Nội dung</label><textarea id="qtext" placeholder="curriculum | chương trình học | The school changed its curriculum.&#10;tuition fee | học phí"></textarea>
      <button class="btn primary block" id="doQuick" style="margin-top:8px">Thêm</button></details>`;

    $('#doImport').onclick = () => doImport($('#json').value);
    $('#file').onchange = async (e) => { const f = e.target.files[0]; if (f) doImport(await f.text()); };
    $('#doQuick').onclick = async () => {
      const lesson = $('#qlesson').value.trim() || 'Gõ nhanh ' + dstr();
      const obj = parseQuick($('#qtext').value, $('#qtype').value, lesson);
      const n = (obj.vocab || obj.collocations).length; if (!n) return toast('Mỗi dòng cần dạng: từ | nghĩa');
      const r = await importLesson(obj); toast(`Đã thêm ${r.cards} thẻ`); $('#qtext').value = '';
    };
    return;
  }

  /* ---------- TRANG CON 5: SAO LƯU, GÓI HÌNH & GIỚI THIỆU ---------- */
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  el.innerHTML = `
  <div class="section" style="margin-top:4px">💾 Sao lưu dữ liệu</div>
  <div class="card">
    <p class="small muted" style="margin-top:0">Dữ liệu chỉ nằm trên máy này. Xoá app hoặc xoá dữ liệu trình duyệt là mất hết, nên thỉnh thoảng hãy xuất một bản sao lưu.</p>
    <div class="row"><button class="btn grow" id="exp">Xuất dữ liệu</button><label class="btn grow" style="margin:0;color:var(--text)">Khôi phục<input type="file" id="restore" accept=".json" hidden></label></div>
    <button class="btn danger block" style="margin-top:8px" id="wipe">Xoá toàn bộ dữ liệu</button>
  </div>

  <div class="section">📱 Cài vào điện thoại</div>
  <div class="card">
    ${standalone ? '<p class="small" style="margin:0">Bạn đang dùng app đã cài ✓</p>' : isIOS
      ? '<p class="small" style="margin:0">Mở trang này bằng <b>Safari</b> → nút <b>Chia sẻ</b> (ô vuông có mũi tên) → <b>Thêm vào MH chính</b>.</p>'
      : '<p class="small" style="margin:0">Trên Chrome Android: menu <b>⋮</b> → <b>Cài đặt ứng dụng</b> (hoặc <b>Thêm vào màn hình chính</b>).</p>'}
    <p class="small muted" style="margin:6px 0 0">Sau khi cài, app chạy được khi không có mạng.</p>
  </div>

  <div class="section">🎮 Gói hình game</div>
  <p class="small muted" style="margin-top:0">Hình nhân vật, quái, vật phẩm, bản đồ cho phần chơi. Lưu một lần trên máy này, chơi được khi không có mạng.</p>
  <details class="toggle" id="gal"><summary>Xem bộ hình và lưu offline</summary><div id="galBody" class="muted small">Đang tải…</div></details>

  <div class="section">📖 Hướng dẫn &amp; Giới thiệu</div>
  <div class="card" style="padding:12px 14px">
    <p class="small" style="margin:0 0 10px"><b>IELTS Mỗi Ngày</b> giúp bạn học đều đặn như chơi game, lưu toàn bộ dữ liệu trực tiếp trên máy và dùng được cả khi ngoại tuyến.</p>
    <div class="row">
      <button class="btn primary grow" id="startTourBtn">🧭 Xem hướng dẫn 6 bước</button>
      <button class="btn grow" id="replaySplashBtn">🐾 Xem lại mở màn</button>
    </div>
  </div>
  <details class="toggle" id="aboutBox" style="margin-top:10px"><summary>Giới thiệu &amp; bản quyền · ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)}</summary><div class="small">${aboutHtml({ card: false })}</div></details>
  <p class="muted small center" style="margin-top:24px">IELTS Mỗi Ngày · bản ${APP_VERSION}<br>© ${esc(AUTHOR.name)} · ${esc(AUTHOR.org)} · ${esc(AUTHOR.purpose)}</p>`;

  $('#startTourBtn') && ($('#startTourBtn').onclick = () => launchGuidedTour(true));
  $('#replaySplashBtn') && ($('#replaySplashBtn').onclick = () => showSplashLoader(true));
  $('#exp').onclick = () => exportBackup();
  $('#restore').onchange = async (e) => { const f = e.target.files[0]; if (f) { await doImport(await f.text()); render(); } };
  $('#gal').ontoggle = () => { if ($('#gal').open) viewGallery($('#galBody')); };
  $('#wipe').onclick = async () => { if (!confirm('Xoá toàn bộ từ vựng, bài học và tiến độ? Không thể hoàn tác.')) return; for (const s of ['cards', 'texts', 'meta']) await clearStore(s); await setMeta('seeded', true); toast('Đã xoá'); go('today'); };
}

/* ---------------- Gói hình game (assets/) ---------------- */
async function assetIndex() {
  const man = await (await fetch('./assets/manifest.json')).json();
  const mods = await Promise.all(Object.keys(man.modules).map(async (m) => (await fetch(`./assets/${man.modules[m].index}`)).json()));
  return { man, mods };
}
async function assetsSaved(files) {
  if (!('caches' in window)) return 0;
  const c = await caches.open(ASSET_CACHE); let n = 0;
  for (const f of files) if (await c.match(new URL('./assets/' + f, location.href).href)) n++;
  return n;
}
async function viewGallery(el) {
  let data; try { data = await assetIndex(); } catch { el.textContent = 'Chưa tải được gói hình. Cần mạng ở lần mở đầu.'; return; }
  const { man, mods } = data; const files = mods.flatMap((m) => m.items.map((x) => x.file));
  const saved = await assetsSaved(files);
  el.innerHTML = `<p class="small" style="margin:8px 0">${files.length} hình · ${(man.totalBytes / 1024).toFixed(0)} KB · đã lưu trên máy <b>${saved}/${files.length}</b></p>
    ${saved < files.length ? '<button class="btn block" id="galSave">⬇️ Lưu cả gói hình về máy</button>' : '<p class="small">✅ Đã lưu đủ, chơi được khi không có mạng.</p>'}
    ${mods.map((m) => `<div class="section" style="margin-top:14px">${MODULE_NAMES[m.module] || m.module} <span class="muted small">${m.count}</span></div>
    <div class="sprites">${m.items.map((x) => `<button class="sprite" data-say="${esc(x.en)}" title="${esc(x.name)}"><img src="./assets/${esc(x.file)}" alt="${esc(x.name)}" loading="lazy" width="48" height="48"><b>${esc(x.en)}</b><span>${esc(x.name)}</span></button>`).join('')}</div>`).join('')}`;
  $('#galSave') && ($('#galSave').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Đang lưu…';
    try { await (await caches.open(ASSET_CACHE)).addAll(files.map((f) => './assets/' + f)); toast('Đã lưu gói hình trên máy'); }
    catch { toast('Lưu chưa xong, kiểm tra mạng rồi thử lại'); }
    viewGallery(el);
  });
}

/* ---------------- Hướng dẫn Spotlight 6 bước ---------------- */
async function launchGuidedTour(force = false) {
  await startTour({
    force,
    ensureToday: async () => {
      if (state.tab !== 'today' || state.sub) {
        state.tab = 'today'; state.sub = null; state.subTitle = '';
        await render();
      }
      window.scrollTo(0, 0);
    },
    onDone: () => toast('🎉 Đã hoàn tất hướng dẫn! Chúc bạn học IELTS thật vui mỗi ngày.', 3200),
  });
}

/* ---------------- Khởi động ---------------- */
async function boot() {
  showSplashLoader();
  printBanner();
  try { screen.orientation?.unlock?.(); } catch { }
  try { await navigator.storage?.persist?.(); } catch { }
  await migrate(); // nâng cấp cấu trúc dữ liệu cũ theo schemaVersion (idempotent)
  S = await settings(); setSpeechSettings(S); setHapticEnabled(S.haptic !== false);
  // Phase 24A: Bảo vệ bản quyền, chống chụp/sao chép, Domain Lock & Anti-Cheat IndexedDB
  const guard = initFrontendGuard({ userLabel: S.profileName || '', toast });
  if (!guard.ok) return;
  const acRes = await verifyAndHealProtectedData().catch(() => ({ ok: true, healedKeys: [] }));
  if (!acRes.ok) {
    setTimeout(() => toast(`🛡️ Phát hiện chỉnh sửa dữ liệu trái phép (${acRes.healedKeys.join(', ')}). Đã khôi phục bản hợp lệ gần nhất!`, 5000), 1200);
  }
  const clkRes = await checkClockIntegrity().catch(() => ({ ok: true }));
  if (!clkRes.ok) setTimeout(() => toast(`⏰ ${clkRes.reason}`, 4500), 1800);
  onMetaWrite((k, v) => { recordSeal(k, v).catch(() => {}); });
  if (!(await getMeta('seeded', false)) || !(await getMeta('sampleV2', false))) {
    try {
      const r = await fetch('./data/sample-lesson.json');
      if (r.ok) {
        await importLesson(await r.json());
        await setMeta('seeded', true);
        await setMeta('sampleV2', true);
      }
    } catch (e) { console.warn('Không tải được bài mẫu', e); }
  }
  if (!(await getMeta('sprintU14SeededV3', false))) {
    try { const r = await fetch('./data/sprint-u14-vocab.json'); if (r.ok) { await importLesson(await r.json()); await setMeta('sprintU14SeededV3', true); } } catch (e) { console.warn('Không nạp được từ vựng Unit 1–4', e); }
  }
  if (!(await getMeta('corkC12SeededV2', false))) {
    // 65 từ nền tảng bài đọc "Cork" (Cambridge IELTS 12), pri 2 = học trước mọi thẻ mới. importLesson giữ nguyên lịch ôn SRS nếu thẻ đã có.
    try { const r = await fetch('./data/cork-c12-vocab.json'); if (r.ok) { await importLesson(await r.json()); await setMeta('corkC12SeededV2', true); } } catch (e) { console.warn('Không nạp được từ vựng bài Cork', e); }
  }
  if (!(await getMeta('essayChildrenPastSeeded', false))) {
    // Từ vựng bóc từ bài viết Task 2 của người học (Children's lives in the past), pri 3 = học trước cả bộ Cork. Giữ lịch ôn nếu thẻ đã có.
    try { const r = await fetch('./data/essay-children-past-vocab.json'); if (r.ok) { await importLesson(await r.json()); await setMeta('essayChildrenPastSeeded', true); } } catch (e) { console.warn('Không nạp được từ vựng bài viết', e); }
  }
  if (!(await getMeta('curriculumV2', false))) {
    // Nâng cấp 1 lần thẻ chủ đề đã nhập trước v1.48.0 lên chuẩn 8 chiều (giữ nguyên toàn bộ lịch ôn SRS cũ)
    (async () => {
      try {
        const haveLessons = new Set((await all('cards')).map((c) => c.lesson));
        const idx = await curIndex();
        let synced = 0;
        for (const t of idx.topics) {
          const needLvs = Object.keys(t.levels || {}).filter((lv) => haveLessons.has(`${t.en} · ${lv}`));
          if (!needLvs.length) continue;
          const T = await curTopic(t);
          for (const lv of needLvs) {
            const L = T.lessons.find((l) => l.level === lv);
            if (L) { await importLesson(L); synced++; }
          }
        }
        await setMeta('curriculumV2', true);
        if (synced && !state.sub && ['review', 'library'].includes(state.tab)) render();
      } catch { /* ngoại tuyến: lần sau có mạng sẽ tự đồng bộ */ }
    })();
  }
  await loadRank(); await applyFreeze(); await applyDiscipline(); checkQuests();
  // Cộng bù 1 lần EXP & chỉ số cho người học đã hoàn thành Kiểm tra đầu vào trước v1.44.2 (khi hàm chấm bỏ sót exp)
  const plOld = await getMeta('placement', null);
  if (plOld && !plOld.expGranted && plOld.bands) {
    const b4 = { voc: plOld.bands.voc || 0, gra: plOld.bands.gra || 0, rea: plOld.bands.rea || 0, lis: plOld.bands.lis || 0 };
    const avgB = (b4.voc + b4.gra + b4.rea + b4.lis) / 4;
    const retroExp = Math.round(150 * Math.min(1, Math.max(0.25, avgB / 8)));
    await setMeta('placement', { ...plOld, expGranted: true });
    await grant({ sk: Object.values(b4).some((v) => v > 0) ? b4 : 'all', exp: retroExp });
    setTimeout(() => toast(`🧭 Đã cộng bù +${retroExp} EXP & chỉ số từ bài Kiểm tra đầu vào!`, 4000), 900);
  }
  if (!(await getMeta('npd40', false))) { await updateMeta('settings', (x) => ({ ...x, newPerDay: Math.max(40, x.newPerDay || 0) }), {}); await setMeta('npd40', true); } // người học chọn 40 thẻ mới/ngày
  autoFeed().then((n) => { if (n && !state.sub && ['today', 'library'].includes(state.tab)) render(); });
  registerSWUpdate();
  refreshSlotNotification();
  startPulse((html) => { const b = document.getElementById('pulseBar'); if (b) b.outerHTML = html; });
  const qs = new URLSearchParams(location.search);
  const p = qs.get('tab');
  const wpParam = qs.get('wallpaper');
  const pomoParam = qs.get('pomodoro');
  // v1.86.0: mở thẳng Từ điển — lối tắt "Tra từ điển" (?dict=1) hoặc Chia sẻ chữ từ app khác (?q=… / ?text=…)
  const dictQ = sharedDictQuery(qs);
  const dictParam = qs.get('dict') === '1' || dictQ !== null;
  if (dictParam) history.replaceState(null, '', location.pathname);
  const disc0 = await disciplineState();
  if (p && TITLES[p]) state.tab = p;
  else if (wpParam) state.tab = 'more';
  else if (dictParam) { /* giữ tab Hôm nay, không tự nhảy sang Ôn tập */ }
  else if (!disc0.pendingTest?.active && (await settings()).autoOpen) { // tự mở phần ôn khi có thẻ đến hạn (trừ khi đang nợ bài kiểm tra trí nhớ)
    const { due } = await queueInfo();
    if (due.length) { state.tab = 'review'; setTimeout(() => toast(`Có ${due.length} thẻ đang chờ, ôn luôn nhé 💪`, 3000), 400); }
  }
  initXmas({ getMeta, setMeta });
  await render();
  // Phase 26B: máy tính/máy tính bảng có chuột → cho kéo-thả tệp chuyển máy vào bất kỳ đâu trên trang
  if (matchMedia('(pointer: fine)').matches) setTimeout(async () => { try { SYNCUI ||= await import('./js/sync-ui.js'); SYNCUI.installSyncDropZone((f) => openSyncMod(null, { file: f })); } catch { /* bỏ qua */ } }, 2500);
  if (wpParam === 'quick') setTimeout(() => openWallpaperMod('quick'), 350);
  else if (wpParam === '1') setTimeout(() => openWallpaperMod('wizard'), 350);
  else if (pomoParam === '1') setTimeout(() => openPomodoroMod(), 350);
  else if (dictParam) setTimeout(() => openDictMod(dictQ || ''), 150);
  if (!dictParam) setTimeout(async () => { await maybeProfileOnboarding(); if (!document.querySelector('.onb-wrap') && !wpParam && !pomoParam) rankIntro(); }, 600);
}
// Trang Hôm nay đang mở qua 0 giờ cũng phải chuyển kỳ. Không ngắt buổi học.
function scheduleQuestRefresh() {
  const next = new Date();
  next.setHours(24, 0, 0, 100);
  setTimeout(() => {
    if (!document.hidden && !session && state.tab === 'today' && (!state.sub || state.sub === 'quests')) render();
    scheduleQuestRefresh();
  }, Math.max(100, next.getTime() - Date.now()));
}
scheduleQuestRefresh();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !session && (!state.sub || state.sub === 'quests')) render(); });
boot();
