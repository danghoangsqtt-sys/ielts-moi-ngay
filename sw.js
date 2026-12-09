// Service worker: chạy offline + nhắc học nền (Android Chrome, nếu máy cho phép).
const VERSION = 'ielts-v71';
// Gói hình game lưu ở kho riêng: đổi mã app (VERSION) không phải tải lại hình. Sửa hình thì tăng số này.
const ASSET_CACHE = 'ielts-assets-v3';
// Kho âm thanh Neural HD lưu bền vững qua các bản cập nhật app
const TTS_CACHE = 'ielts-tts-v1';
// Mô hình 3D: lưu sẵn vào kho hình lúc cài (thiếu mới tải), không tải lại mỗi lần đổi VERSION
const MODELS = [
  './assets/w3d/world.glb', './assets/w3d/td_props.glb', './assets/w3d/weapons.glb', './assets/w3d/creatures.glb', './assets/w3d/mobanims.glb', './assets/w3d/mobarms.glb', './assets/w3d/skel_minion.glb', './assets/w3d/skel_warrior.glb', './assets/w3d/skel_rogue.glb', './assets/w3d/skel_mage.glb', './assets/w3d/anims.glb', './assets/w3d/knight.glb', './assets/w3d/barbarian.glb', './assets/w3d/mage.glb', './assets/w3d/rogue.glb', './assets/w3d/rogue_hooded.glb',
];
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './js/balance.js', './js/utils.js', './js/db.js', './js/migrate.js',
  './js/speech.js', './js/srs.js', './js/reminders.js', './js/vocab-feed.js', './js/chart.js', './js/weekplan.js', './js/rpg-art.js', './js/rpg-data.js', './js/rpg-store.js', './js/grammar.js', './js/grammar-art.js', './js/path.js', './js/reading.js', './js/write-build.js', './js/pulse.js', './js/vocab-card.js', './js/lesson-loop.js',
  './js/world3d.js', './js/td3d.js', './js/td/map.js', './js/td/quiz.js', './js/w3d/scenery.js', './js/w3d/input.js', './js/w3d/actors.js', './js/w3d/gear.js', './js/w3d/npcs.js', './js/w3d/looks.js', './js/w3d/fx.js', './js/w3d/puzzles.js', './js/w3d/adventure.js', './js/w3d/advmap.js', './js/w3d/beasts.js', './js/w3d/realms.js', './js/w3d/ambient.js', './js/w3d/sandbox.js', './js/w3d/story.js', './js/about.js', './world3d.css',
  './vendor/three/three.module.min.js', './vendor/three/three.core.js', './vendor/three/addons/utils/BufferGeometryUtils.js', './vendor/three/addons/loaders/GLTFLoader.js', './vendor/three/addons/utils/SkeletonUtils.js',
  './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './data/sample-lesson.json', './data/sample-weekplan.json', './data/tests.json', './data/writing.json', './data/speaking.json', './data/curriculum/index.json', './data/vocab/index.json', './data/grammar/ch1.json', './data/grammar/ch2.json', './data/grammar/ch3.json', './data/grammar/ch4.json', './data/grammar/ch5.json', './data/grammar/ch6.json', './data/reading/a2.json', './data/reading/b1.json', './data/reading/b2.json', './data/writing/build.json', './data/listening/a2.json', './data/listening/b1.json', './data/listening/b2.json', './data/speaking/pack.json',
  './img/hero/hero-01.webp', './img/hero/hero-02.webp', './img/hero/hero-03.webp', './img/hero/hero-04.webp', './img/hero/hero-05.webp',
  './img/hero/hero-06.webp', './img/hero/hero-07.webp', './img/hero/hero-08.webp', './img/hero/hero-09.webp', './img/hero/hero-10.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => caches.open(ASSET_CACHE)).then(async (c) => {
    for (const m of MODELS) if (!(await c.match(m))) await c.add(m).catch(() => {}); // mạng chập chờn: 3D tự tải khi mở
  }).then(async () => {
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    if (!clients.length) self.skipWaiting(); // lần cài đầu tự kích hoạt; bản cập nhật chờ người học bấm "Tải lại"
  }));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== ASSET_CACHE && k !== TTS_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Lấy từ bộ nhớ đệm trước (nhanh, offline), đồng thời tải bản mới về cho lần mở sau.
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if ((url.pathname.includes('/assets/') && !url.pathname.endsWith('.json')) || url.pathname.includes('/img/hero/female/')) { // hình game & nhân vật nữ: lấy trên máy trước, thiếu mới tải
    e.respondWith(caches.open(ASSET_CACHE).then(async (cache) => (await cache.match(req)) || fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })));
    return;
  }
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    const net = fetch(req).then((res) => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});

// Đếm thẻ cần ôn từ IndexedDB, cùng công thức với queueInfo (js/srs.js): thẻ đến hạn hôm nay
// + thẻ mới còn được học hôm nay (newPerDay trừ số đã học). Mở DB không kèm số phiên bản để không chặn nâng cấp (BUG-6).
const NEW_PER_DAY = 40; // = DEFAULTS.newPerDay trong js/balance.js
function countDue() {
  return new Promise((resolve) => {
    const r = indexedDB.open('ielts-app');
    r.onerror = () => resolve(0);
    r.onupgradeneeded = () => { r.transaction.abort(); resolve(0); };
    r.onsuccess = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('cards') || !d.objectStoreNames.contains('meta')) { d.close(); return resolve(0); }
      const tx = d.transaction(['cards', 'meta']);
      const qc = tx.objectStore('cards').getAll(); const qs = tx.objectStore('meta').get('settings'); const qn = tx.objectStore('meta').get('newToday');
      tx.oncomplete = () => {
        const end = new Date(); end.setHours(24, 0, 0, 0);
        const t = new Date(); const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
        const per = qs.result?.value?.newPerDay ?? NEW_PER_DAY; const nt = qn.result?.value || {};
        const left = Math.max(0, per - (nt.date === today ? nt.count || 0 : 0));
        const cards = qc.result || [];
        d.close();
        resolve(cards.filter((c) => c.seen && c.due < end.getTime()).length + Math.min(left, cards.filter((c) => !c.seen).length));
      };
      tx.onerror = () => { d.close(); resolve(0); };
    };
  });
}
self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'daily-reminder') return;
  e.waitUntil(countDue().then((n) => {
    if (self.navigator.setAppBadge) n ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge();
    return self.registration.showNotification('Học IELTS hôm nay 📚', { body: n ? `Có ${n} thẻ đang chờ bạn ôn.` : 'Luyện nghe hoặc đọc 1 bài nhé!', icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'ielts-daily' });
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => list[0] ? list[0].focus() : self.clients.openWindow('./')));
});
