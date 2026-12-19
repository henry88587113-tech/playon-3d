// PLAY ON 3D — 최소 서비스 워커 (PWA 앱 설치 + 앱 껍데기 오프라인 캐시)
// · GitHub Pages 하위 경로(/playon-3d/)에서도 스코프가 정확히 맞도록 모든 경로를 상대 경로로 씁니다.
// · 앱 껍데기(HTML·CSS·핵심 스크립트·아이콘)만 캐시하고, 나머지 요청은 브라우저에 그대로 맡깁니다.
const VERSION = 'playon3d-v6-2026-12-20-games-pro';
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/core/i18n.js',
  './js/data/i18n-dict.js',
  './js/core/pwa.js',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
];
const CORE_PATHS = new Set(CORE.map((p) => new URL(p, self.location.href).pathname));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => Promise.all(CORE.map((u) => cache.add(u).catch(() => {})))).then(() => self.skipWaiting())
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
  const isCore = CORE_PATHS.has(url.pathname) || (req.mode === 'navigate' && url.pathname.endsWith('/playon-3d/'));
  if (!isCore) return; // 나머지는 서비스 워커가 가로채지 않습니다 (항상 최신·원래 성능 그대로)
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
