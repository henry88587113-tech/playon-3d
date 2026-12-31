// PLAY ON 3D — 최소 서비스 워커 (PWA 앱 설치 + 앱 껍데기 오프라인 캐시)
// · GitHub Pages 하위 경로(/playon-3d/)에서도 스코프가 정확히 맞도록 모든 경로를 상대 경로로 씁니다.
// · HTML·CSS·JS(앱 껍데기)는 항상 네트워크 우선(no-cache 재검증) → 오프라인일 때만 캐시 사용.
//   (2026-12-20 mobfix: 예전 cache-first v2 시절의 옛 style.css가 폰에 남아 허브 카드가 깨지던 문제를 뿌리부터 차단)
// · 나머지 요청은 서비스 워커가 가로채지 않습니다 (항상 최신·원래 성능 그대로).
const VERSION = 'playon3d-v52-2026-12-31-footer2';
const V = '20261231-footer2';
const CORE = [
  './',
  './index.html',
  `./css/style.css?v=${V}`,
  `./js/app.js?v=${V}`,
  `./js/core/i18n.js?v=${V}`,
  `./js/core/lang-link.js?v=${V}`,
  `./js/core/lazy-vendor.js?v=${V}`,
  `./js/screens/home.js?v=${V}`,
  `./js/data/i18n-dict.js?v=${V}`,
  `./js/core/tournament.js?v=${V}`,
  `./js/data/unified-rooms.js?v=${V}`,
  `./js/data/questions-en.js?v=${V}`,
  `./js/core/bot-sim.js?v=${V}`,
  `./js/core/auth.js?v=${V}`,
  `./js/core/choice-spread.js?v=${V}`,
  `./js/core/result-math.js?v=${V}`,
  `./js/core/admin-guard.js?v=${V}`,
  `./js/screens/admin.js?v=${V}`,
  `./js/core/live-room.js?v=${V}`,
  `./js/screens/tournaments.js?v=${V}`,
  `./js/screens/broadcast.js?v=${V}`,
  `./js/screens/dokdo-broadcast.js?v=${V}`,
  `./js/core/dokdo-broadcast.js?v=${V}`,
  `./js/core/pwa.js?v=${V}`,
  `./js/core/error-reporter.js?v=${V}`,
  `./js/core/tutorial-overlay.js?v=${V}`,
  `./js/core/app-install-counter.js?v=${V}`,
  `./js/core/site-visit-counter.js?v=${V}`,
  `./js/core/from-tag.js?v=${V}`,
  `./js/core/unified-history.js?v=${V}`,
  `./js/screens/my.js?v=${V}`,
  `./js/screens/videos.js?v=${V}`,
  `./js/screens/class-guide.js?v=${V}`,
  `./js/data/videos.js?v=${V}`,
  `./js/core/hub-cats.js?v=${V}`,
  `./js/core/webgl-fallback.js?v=${V}`,
  `./js/core/control-mode.js?v=${V}`,
  `./js/core/action-queue.js?v=${V}`,
  `./js/core/voice.js?v=${V}`,
  `./js/screens/world.js?v=${V}`,
  `./js/three/worlds.js?v=${V}`,
  `./js/three/avatar.js?v=${V}`,
  `./js/three/icn-escape.js?v=${V}`,
  `./js/data/icn-escape.js?v=${V}`,
  `./js/three/namsan-escape.js?v=${V}`,
  `./js/data/namsan-escape.js?v=${V}`,
  `./js/three/dokdo-stage.js?v=${V}`,
  `./js/data/dokdo-stage.js?v=${V}`,
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png',
  './assets/favicon-32.png',
  './favicon.ico',
];
const CORE_PATHS = new Set(CORE.map((p) => new URL(p, self.location.href).pathname));
const SCOPE_PATH = new URL('./', self.location.href).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      // install 시에는 브라우저 HTTP 캐시를 건너뛰고 항상 서버에서 새로 받아 옵니다
      .then((cache) => Promise.all(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate' && url.pathname.startsWith(SCOPE_PATH);
  const isAppCode = url.pathname.startsWith(SCOPE_PATH + 'js/') || url.pathname.startsWith(SCOPE_PATH + 'css/');
  const isCore = isNav || CORE_PATHS.has(url.pathname) || isAppCode;
  if (!isCore) return; // 나머지(이미지 등)는 서비스 워커가 가로채지 않습니다 (항상 최신·원래 성능 그대로)
  event.respondWith(
    // HTML·CSS·JS는 항상 네트워크 우선 → 항상 최신 배포 반영, 오프라인일 때만 캐시 폴백
    // (앱 껍데기 CORE는 HTTP 캐시를 건너뛰고 재검증, 나머지 모듈은 브라우저 HTTP 캐시 규칙을 따름)
    fetch(req, CORE_PATHS.has(url.pathname) || isNav ? { cache: 'no-cache' } : undefined).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req)
      .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
      .then((hit) => hit || (isNav ? caches.match('./index.html') : undefined)))
  );
});
