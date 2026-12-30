// Service worker: chạy offline + thông báo Từ vựng Màn hình khóa tương tác (Phase 9 · v1.53.0).
const VERSION = 'ielts-v218';
// Gói hình game lưu ở kho riêng: đổi mã app (VERSION) không phải tải lại hình. Sửa hình thì tăng số này.
const ASSET_CACHE = 'ielts-assets-v10';
// Kho âm thanh Neural HD & nhạc Lofi Pomodoro lưu bền vững qua các bản cập nhật app
const TTS_CACHE = 'ielts-tts-v1';
const POMO_AUDIO_CACHE = 'ielts-pomo-audio-v1';
const BAND45_AUDIO_CACHE = 'ielts-b45-audio-v1';
const BADGE_ICON = './icons/badge-96.png';
// Mô hình 3D: lưu sẵn vào kho hình lúc cài (thiếu mới tải), không tải lại mỗi lần đổi VERSION
const MODELS = [
  './assets/w3d/world.glb', './assets/w3d/td_props.glb', './assets/w3d/weapons.glb', './assets/w3d/creatures.glb', './assets/w3d/mobanims.glb', './assets/w3d/mobarms.glb', './assets/w3d/skel_minion.glb', './assets/w3d/skel_warrior.glb', './assets/w3d/skel_rogue.glb', './assets/w3d/skel_mage.glb', './assets/w3d/anims.glb', './assets/w3d/knight.glb', './assets/w3d/barbarian.glb', './assets/w3d/mage.glb', './assets/w3d/rogue.glb', './assets/w3d/rogue_hooded.glb', './assets/ipa/vocal_tract.glb',
];
const ASSETS = [
  './js/b45-workbook.js',
  './js/wb45-practice.js', './js/wb45-u1.js', './js/wb45-u4.js', './js/wb45-u7.js', './js/wb45-u10.js',
  './js/wb45-text1.js', './js/wb45-text4.js', './js/wb45-text7.js', './js/wb45-text10.js', './js/wb45-reference.js',
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './game-combat.css', './game-farm.css',
  './js/balance.js', './js/utils.js', './js/db.js', './js/migrate.js',
  './js/speech.js', './js/speak-diag.js', './js/speak-avatar3d.js', './js/speak-live2d.js', './js/srs.js', './js/reminders.js', './js/vocab-feed.js', './js/chart.js', './js/weekplan.js', './js/rank-sync.js', './js/guard-ui.js', './js/anti-cheat.js', './js/pet-data.js', './js/pet-engine.js', './js/donate-guard.js', './js/checkin-shop.js', './js/pet-widget.js', './js/pet-pvp-core.js', './js/game-quiz.js', './js/pet-pvp-net.js', './js/pet-pvp-ui.js', './js/pet-world-core.js', './js/pet-wild-species.js', './js/pet-world-interior.js', './js/pet-farm-core.js', './js/pet-world-terrain.js', './js/pet-world-arena.js', './js/pet-world-art.js', './js/pet-world-3d-models.js', './js/pet-world.js', './js/rpg-art.js', './js/rpg-data.js', './js/rpg-store.js', './js/grammar.js', './js/grammar-art.js', './js/grammar-daily.js', './js/morphology.js', './js/affix-lab.js', './js/path.js', './js/reading.js', './js/write-build.js', './js/write-ladder.js', './js/write-t1path.js', './js/write-daily.js', './js/write-check.js', './js/write-doctor.js', './js/write-coach.js', './js/today-ui.js', './js/quest-plan.js', './js/intro-tour.js', './js/pulse.js', './js/study-src.js', './js/sync-guard.js', './js/device-sync.js', './js/sync-apply.js', './js/sync-ui.js', './js/sync-file.js', './js/vocab-card.js', './js/lesson-loop.js', './js/wallpaper.js', './js/pomodoro.js', './js/pomo-audio.js', './js/dict.js', './js/xmas.js', './js/word-form.js', './js/notebook.js', './js/expressions.js', './data/expressions.json',
  './js/match-core.js', './js/match-ladder.js', './js/tap-lookup.js',
  './js/rp-core.js',
  './js/sg/kit.js', './js/sg/quality.js', './js/sg/pilots.js', './js/sg/pilot-face.js', './js/sg/spirits.js', './js/sg/vfx.js', './js/sg/weather.js', './js/pet-3d-species.js', './js/game-loader.js', './js/w3d/pilot-skills.js', './assets/sg/skills/sola.webp', './assets/sg/skills/kiri.webp', './assets/sg/skills/tavi.webp', './assets/sg/skills/vela.webp', './assets/sg/skills/luma.webp', './assets/sg/skills/tarn.webp', './assets/sg/skills/brin.webp', './assets/sg/skills/orro.webp', './js/w3d/terrain.js', './js/sg/legion.js',
  './js/read-path.js',
  './js/lp-core.js',
  './js/listen-path.js',
  './js/sp-core.js',
  './js/speak-path.js',
  './js/boost-cam12.js',
  './data/boost-cam12/index.json', './data/boost-cam12/test1.json', './data/boost-cam12/test2.json', './data/boost-cam12/test3.json', './data/boost-cam12/test4.json',
  './data/speaking/path/chunks.json', './data/speaking/path/short.json', './data/speaking/path/extend.json', './data/speaking/path/part1.json', './data/speaking/path/part2.json', './data/speaking/path/part3.json', './data/speaking/path/mock.json',
  './data/listening/path/numbers.json', './data/listening/path/form.json', './data/listening/path/mcq.json', './data/listening/path/matching.json', './data/listening/path/map.json', './data/listening/path/notes.json', './data/listening/path/mock.json', './data/reading/path/gap-fill.json', './data/reading/path/mock.json', './data/reading/path/others.json', './data/reading/path/mcq.json', './data/reading/path/matchinfo-exam.json', './data/reading/path/tfng.json', './data/reading/path/features.json', './data/reading/path/headings.json', './js/world3d.js', './js/td3d.js', './js/td/map.js', './js/td/quiz.js', './js/band45.js', './js/b45-vocab-path.js', './js/b45-lookup.js', './js/b45-sentence-lab.js', './js/b45-writing-pro.js', './js/b45-speaking.js', './js/ipa-data.js', './js/ipa3d.js', './js/w3d/scenery.js', './js/w3d/input.js', './js/w3d/actors.js', './js/w3d/gear.js', './js/w3d/npcs.js', './js/w3d/looks.js', './js/w3d/fx.js', './js/w3d/puzzles.js', './js/w3d/adventure.js', './js/w3d/advmap.js', './js/w3d/beasts.js', './js/w3d/realms.js', './js/w3d/ambient.js', './js/w3d/sandbox.js', './js/w3d/story.js', './js/about.js', './world3d.css',
  './vendor/three/three.module.min.js', './vendor/three/three.core.js', './vendor/peerjs/peerjs.esm.js', './vendor/qrcode/qrcode.esm.js', './vendor/jsqr/jsqr.esm.js', './vendor/three/addons/utils/BufferGeometryUtils.js', './vendor/three/addons/loaders/GLTFLoader.js', './vendor/three/addons/utils/SkeletonUtils.js',
  './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/badge-96.png',
  './img/splash-boy.webp', './img/splash-shiba.webp', './img/splash-loop.webp', './img/donate-qr.jpg', './img/author-dhsystem.webp', './img/guard-chibi.webp', './img/pomodoro/study-poster.webp', './img/pomodoro/study-loop.mp4', './img/pomodoro/study-night-poster.webp', './img/pomodoro/study-night-loop.mp4',
  './assets/fonts/patrick-hand-vietnamese.woff2', './assets/fonts/patrick-hand-latin.woff2',
  './data/reading/matching-ladder.json', './data/sample-lesson.json', './data/sample-weekplan.json', './data/tests.json', './data/writing.json', './data/speaking.json', './data/sprint-u14-vocab.json', './data/cork-c12-vocab.json', './data/essay-children-past-vocab.json', './data/band45/index.json', './data/band45/writing-ref.json', './data/band45/speaking-ref.json', './data/band45/language-ref.json', './data/band45/practice-test.json', './data/band45/u01.json', './data/band45/u02.json', './data/band45/u03.json', './data/band45/u04.json', './data/band45/u05.json', './data/band45/u06.json', './data/band45/u07.json', './data/band45/u08.json', './data/band45/u09.json', './data/band45/u10.json', './data/band45/u01-pro.json', './data/band45/u02-pro.json', './data/band45/u03-pro.json', './data/band45/u04-pro.json', './data/band45/u05-pro.json', './data/band45/u06-pro.json', './data/band45/u07-pro.json', './data/band45/u08-pro.json', './data/band45/u09-pro.json', './data/band45/u10-pro.json', './data/band45/u01-speak.json', './data/band45/u02-speak.json', './data/band45/u03-speak.json', './data/band45/u04-speak.json', './data/band45/u05-speak.json', './data/band45/u06-speak.json', './data/band45/u07-speak.json', './data/band45/u08-speak.json', './data/band45/u09-speak.json', './data/band45/u10-speak.json', './data/curriculum/index.json', './data/vocab/index.json', './data/vocab/affixes.json', './data/grammar/ch1.json', './data/grammar/ch2.json', './data/grammar/ch3.json', './data/grammar/ch4.json', './data/grammar/ch5.json', './data/grammar/ch6.json', './data/grammar/ch7.json', './data/reading/a2.json', './data/reading/b1.json', './data/reading/b2.json', './data/writing/build.json', './data/writing/ladder.json', './data/writing/task1-path.json', './data/writing/task2-path.json', './data/writing/daily.json', './data/writing/coach.json', './data/writing/formats-t1.json', './data/writing/formats-t2.json', './data/listening/a2.json', './data/listening/b1.json', './data/listening/b2.json', './data/speaking/pack.json',
  './img/hero/hero-01.webp', './img/hero/hero-02.webp', './img/hero/hero-03.webp', './img/hero/hero-04.webp', './img/hero/hero-05.webp',
  './img/hero/hero-06.webp', './img/hero/hero-07.webp', './img/hero/hero-08.webp', './img/hero/hero-09.webp', './img/hero/hero-10.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => caches.open(ASSET_CACHE)).then(async (c) => {
    for (const m of MODELS) if (!(await c.match(m))) await c.add(m).catch(() => {});
  }).then(async () => {
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    self.skipWaiting(); void clients;
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== ASSET_CACHE && k !== TTS_CACHE && k !== POMO_AUDIO_CACHE && k !== BAND45_AUDIO_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function serveRange(req, cacheName = VERSION) {
  const range = req.headers.get('range');
  const cache = await caches.open(cacheName);
  let res = await cache.match(req.url, { ignoreVary: true });
  if (!res) {
    const net = await fetch(req.url);
    if (net.ok) cache.put(req.url, net.clone());
    res = net;
  }
  if (!range || !res.ok) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  const start = m ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
  if (start >= buf.byteLength || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${buf.byteLength}` } });
  }
  const slice = buf.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': res.headers.get('Content-Type') || (req.url.endsWith('.mp3') ? 'audio/mpeg' : 'video/mp4'),
      'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(slice.byteLength),
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (url.pathname.includes('/assets/audio/pomo/')) {
    if (req.headers.has('range')) { e.respondWith(serveRange(req, POMO_AUDIO_CACHE)); return; }
    e.respondWith(caches.open(POMO_AUDIO_CACHE).then(async (cache) => (await cache.match(req.url)) || fetch(req).then((res) => { if (res.ok) cache.put(req.url, res.clone()); return res; })));
    return;
  }
  if (url.pathname.includes('/assets/audio/band45/')) {
    if (req.headers.has('range')) { e.respondWith(serveRange(req, BAND45_AUDIO_CACHE)); return; }
    e.respondWith(caches.open(BAND45_AUDIO_CACHE).then(async (cache) => (await cache.match(req.url)) || fetch(req).then((res) => { if (res.ok) cache.put(req.url, res.clone()); return res; })));
    return;
  }
  if (url.pathname.includes('/img/pomodoro/study-land-')) {
    if (req.headers.has('range')) { e.respondWith(serveRange(req, ASSET_CACHE)); return; }
    e.respondWith(caches.open(ASSET_CACHE).then(async (cache) => (await cache.match(req.url)) || fetch(req).then((res) => { if (res.ok) cache.put(req.url, res.clone()); return res; })));
    return;
  }
  if (req.headers.has('range')) {
    e.respondWith(serveRange(req, VERSION));
    return;
  }
  if ((url.pathname.includes('/assets/') && !url.pathname.endsWith('.json')) || url.pathname.includes('/img/hero/female/') || url.pathname.includes('/img/band45/') || url.pathname.endsWith('/data/dict.json')) {
    e.respondWith(caches.open(ASSET_CACHE).then(async (cache) => (await cache.match(req)) || fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })));
    return;
  }
  if (url.pathname.endsWith('/manifest.webmanifest')) {
    e.respondWith(caches.open(VERSION).then((cache) => fetch(req).then((res) => { if (res.ok) cache.put('./manifest.webmanifest', res.clone()); return res; }).catch(() => cache.match('./manifest.webmanifest'))));
    return;
  }
  // Trang HTML: ưu tiên mạng (luôn nhận header bảo mật/CSP mới nhất), mất mạng mới dùng bản lưu.
  // Bản lưu bỏ header CSP cũ để không bao giờ chặn nhầm tài nguyên 3D khi offline.
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(VERSION).then(async (cache) => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res.ok) {
          const body = await res.clone().blob();
          cache.put('./index.html', new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
        }
        return res;
      } catch {
        return (await cache.match('./index.html', { ignoreSearch: true })) || Response.error();
      }
    }));
    return;
  }
  const key = req;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(key);
    const net = fetch(req).then((res) => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});

// Đọc nhanh trạng thái học + danh sách từ ưu tiên từ IndexedDB (mở không kèm version theo BUG-6).
const NEW_PER_DAY = 40;
function readStudySnapshot() {
  return new Promise((resolve) => {
    const fallback = { dueCount: 0, slotLabel: 'Hôm nay', doneSlots: 0, curSlotDone: false, pool: [], pinned: false, checkinDoneToday: true };
    const r = indexedDB.open('ielts-app');
    r.onerror = () => resolve(fallback);
    r.onupgradeneeded = () => { r.transaction.abort(); resolve(fallback); };
    r.onsuccess = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('cards') || !d.objectStoreNames.contains('meta')) { d.close(); return resolve(fallback); }
      const tx = d.transaction(['cards', 'meta']);
      const qc = tx.objectStore('cards').getAll();
      const qs = tx.objectStore('meta').get('settings');
      const qn = tx.objectStore('meta').get('newToday');
      const qd = tx.objectStore('meta').get('discipline');
      const qnt = tx.objectStore('meta').get('notify');
      const qwp = tx.objectStore('meta').get('wallpaperCfg');
      const qck = tx.objectStore('meta').get('checkin');
      tx.oncomplete = () => {
        const now = new Date();
        const end = new Date(); end.setHours(24, 0, 0, 0);
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const hr = now.getHours();
        const slotIdx = hr < 12 ? 0 : hr < 18 ? 1 : 2;
        const slotLabel = ['Sáng', 'Chiều', 'Tối'][slotIdx];
        const slotKey = ['m', 'a', 'e'][slotIdx];

        const per = qs.result?.value?.newPerDay ?? NEW_PER_DAY;
        const nt = qn.result?.value || {};
        const left = Math.max(0, per - (nt.date === today ? nt.count || 0 : 0));
        const cards = qc.result || [];
        const dueCount = cards.filter((c) => c.seen && c.due < end.getTime()).length + Math.min(left, cards.filter((c) => !c.seen).length);

        const disc = qd.result?.value || {};
        const daySlots = disc.slots?.[today] || {};
        const doneSlots = ['m', 'a', 'e'].filter((k) => daySlots[k]).length;
        const curSlotDone = !!daySlots[slotKey];
        const pinned = !!qnt.result?.value?.lockPinned;
        const wpCfg = qwp.result?.value || {};
        const wpRemind07 = !!wpCfg.remind07;
        const wpDate = wpCfg.updatedAt ? new Date(wpCfg.updatedAt) : null;
        const wpUpdatedToday = !!(wpDate && `${wpDate.getFullYear()}-${String(wpDate.getMonth() + 1).padStart(2, '0')}-${String(wpDate.getDate()).padStart(2, '0')}` === today);
        const ckVal = qck.result?.value || {};
        const checkinDoneToday = ckVal.lastDate === today;

        // Xếp hạng thẻ từ ưu tiên cho màn hình khóa: từ khó/hay quên -> đến hạn -> mới
        const pool = cards
          .filter((c) => c && c.type !== 'grammar' && c.front && c.back)
          .sort((a, b) => {
            const sa = (a.hard ? 8 : 0) + (a.lapses || 0) * 3 + (a.seen && a.due < end.getTime() ? 4 : 0) + (!a.seen ? 2 : 0);
            const sb = (b.hard ? 8 : 0) + (b.lapses || 0) * 3 + (b.seen && b.due < end.getTime() ? 4 : 0) + (!b.seen ? 2 : 0);
            return sb - sa;
          });
        d.close();
        resolve({ dueCount, slotLabel, doneSlots, curSlotDone, pool, pinned, wpRemind07, wpUpdatedToday, checkinDoneToday, hr });
      };
      tx.onerror = () => { d.close(); resolve(fallback); };
    };
  });
}

function pickCard(pool, excludeId) {
  if (!pool.length) return null;
  const top = pool.slice(0, Math.min(pool.length, 32));
  const cands = excludeId ? top.filter((c) => (c.id || c.front) !== excludeId) : top;
  const list = cands.length ? cands : top;
  return list[Math.floor(Math.random() * list.length)];
}

async function showLockVocabNotif({ mode = 'auto', pinned = null, excludeId = null, silent = false } = {}) {
  const snap = await readStudySnapshot();
  if (self.navigator.setAppBadge) snap.dueCount ? self.navigator.setAppBadge(snap.dueCount) : self.navigator.clearAppBadge();
  const isPinned = pinned !== null ? !!pinned : snap.pinned;
  const c = pickCard(snap.pool, excludeId);

  let title = 'Học IELTS hôm nay';
  let body = snap.dueCount ? `Có ${snap.dueCount} thẻ đang chờ bạn ôn.` : 'Luyện nghe hoặc đọc 1 bài nhé!';

  const useSlot = mode === 'slot' || (mode === 'auto' && !snap.curSlotDone && snap.doneSlots < 3);
  if (useSlot) {
    title = `⏰ Phiên ${snap.slotLabel} (${snap.doneSlots}/3) · Còn ${snap.dueCount} thẻ`;
    const vocabLine = c ? `\n📘 ${c.front}${c.ipa ? ' ' + c.ipa : ''} = ${c.back}` : '';
    body = `Hoàn thành phiên ${snap.slotLabel} để giữ chuỗi & không bị trừ EXP.${vocabLine}`;
  } else if (c) {
    const lv = c.level ? ` (${c.level})` : '';
    title = `📘 ${c.front}${c.ipa ? ' · ' + c.ipa : ''}${lv}`;
    const rawEx = (c.examples && c.examples[0]?.en) || c.example || '';
    const ex = rawEx.length > 78 ? rawEx.slice(0, 75) + '…' : rawEx;
    body = `${c.back}${ex ? `\n“${ex}”` : ''}\n📊 Phiên ${snap.slotLabel} ${snap.doneSlots}/3 · Còn ${snap.dueCount} thẻ`;
  }

  let targetUrl = './?tab=review';
  if (!snap.checkinDoneToday) {
    body += '\n🔥 Nhắc điểm danh đầu ngày: vào trả lời 3 câu giữ chuỗi & nhận đồ ăn Linh Thú!';
    targetUrl = './?tab=today';
  }
  const wantWp = snap.wpRemind07 && !snap.wpUpdatedToday && snap.hr >= 7 && snap.hr < 10;
  if (wantWp) {
    body += '\n🖼️ Chạm để tạo nhanh hình nền từ vựng hôm nay (1 chạm).';
    targetUrl = './?tab=more&wallpaper=quick';
  }

  return self.registration.showNotification(title, {
    body,
    icon: './icons/icon-192.png',
    badge: BADGE_ICON,
    tag: 'ielts-lock-vocab',
    requireInteraction: isPinned,
    silent: !!silent,
    renotify: !silent,
    data: { cardId: c ? (c.id || c.front) : '', pinned: isPinned, url: targetUrl },
    actions: c ? [
      { action: 'next', title: '🔄 Từ khác' },
      { action: 'know', title: '✅ Đã nhớ' },
    ] : [],
  });
}

self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') { self.skipWaiting(); return; }
  if (d.type === 'SHOW_LOCK_VOCAB') {
    e.waitUntil(showLockVocabNotif({ mode: d.mode || 'vocab', pinned: d.pinned ?? null, silent: !!d.silent }));
  } else if (d.type === 'CLEAR_LOCK_VOCAB') {
    e.waitUntil(self.registration.getNotifications({ tag: 'ielts-lock-vocab' }).then((list) => list.forEach((n) => n.close())));
  }
});

self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'daily-reminder') return;
  const hr = new Date().getHours();
  if (hr < 7 || hr > 22) return; // tôn trọng giờ nghỉ đêm
  e.waitUntil(showLockVocabNotif({ mode: 'auto' }));
});

// Phase 9B (v1.54.0): Nhận tín hiệu Web Push đánh thức từ Vercel/Cron -> tự đọc IndexedDB trên máy
self.addEventListener('push', (e) => {
  e.waitUntil(showLockVocabNotif({ mode: 'auto' }));
});

self.addEventListener('notificationclick', (e) => {
  const act = e.action;
  const data = e.notification.data || {};
  if (act === 'next' || act === 'know') {
    // Đổi ngay sang thẻ từ kế tiếp trên màn hình khóa mà không cần mở khóa vào app!
    e.waitUntil(showLockVocabNotif({ mode: 'vocab', pinned: !!data.pinned, excludeId: data.cardId, silent: true }));
    return;
  }
  e.notification.close();
  const targetUrl = data.url || './?tab=review';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    if (list[0]) {
      if (targetUrl.includes('wallpaper=quick') && 'navigate' in list[0]) return list[0].navigate(targetUrl).then((cl) => cl?.focus?.());
      return list[0].focus();
    }
    return self.clients.openWindow(targetUrl);
  }));
});
