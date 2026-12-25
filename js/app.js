// PLAY ON 3D — 앱 라우터 (#/ , #/create, #/room/:code, #/admin, #/tournaments, #/broadcast, #/dokdo-broadcast)
// · 2026-12-21 muse1: 첫 화면을 빠르게 열기 위해 화면 모듈(three.js 670KB 포함 world.js 등)은
//   라우트에 들어갈 때 동적으로 불러옵니다. 부팅 진행률은 #boot-loading 막대에 표시합니다.
import { isWebGLError, reportWebGLError, showWebGLFallback } from './core/webgl-fallback.js?v=20261226-gostop1';
import { closeModal } from './core/ui.js?v=20261226-gostop1';
import { installFlagify } from './core/flags.js?v=20261226-gostop1';
import { initI18n, mountLangSwitch, applyI18n, t, tf, getLang, setLang, onLangChange } from './core/i18n.js?v=20261226-gostop1';
import { installLangLinkSync, syncLangLinks } from './core/lang-link.js?v=20261226-gostop1';
import { initPwa, mountInstallButtons } from './core/pwa.js?v=20261226-gostop1';
import { installAppInstallCounter } from './core/app-install-counter.js?v=20261226-gostop1';
import { installSiteVisitCounter } from './core/site-visit-counter.js?v=20261226-gostop1';
import { installLiveActivity } from './core/live-activity-tracker.js?v=20261226-gostop1';
import { ensureQr } from './core/lazy-vendor.js?v=20261226-gostop1';
import * as store from './core/store.js?v=20261226-gostop1';
import { isOwnerUser, OWNER_EMAILS } from './core/admin-guard.js?v=20261226-gostop1';
import * as quiz from './core/quiz-engine.js?v=20261226-gostop1';
import * as tutorial from './core/tutorial-overlay.js?v=20261226-gostop1';

const root = document.getElementById('app');
let cleanup = null;
let debug = {};
let currentRoute = { name: 'home' };
let renderSeq = 0;

// 화면 모듈은 필요할 때만(라우트 진입 시) 동적 import — 첫 로딩 번들 크기 절감
const SCREENS = {
  home: () => import('./screens/home.js?v=20261226-gostop1'),
  create: () => import('./screens/create.js?v=20261226-gostop1'),
  rentals: () => import('./screens/rentals.js?v=20261226-gostop1'),
  'dokdo-global': () => import('./screens/dokdo-global.js?v=20261226-gostop1'),
  world: () => import('./screens/world.js?v=20261226-gostop1'),
  admin: () => import('./screens/admin.js?v=20261226-gostop1'),
  tournaments: () => import('./screens/tournaments.js?v=20261226-gostop1'),
  broadcast: () => import('./screens/broadcast.js?v=20261226-gostop1'),
  'dokdo-broadcast': () => import('./screens/dokdo-broadcast.js?v=20261226-gostop1'),
  my: () => import('./screens/my.js?v=20261226-gostop1'),
  videos: () => import('./screens/videos.js?v=20261226-gostop1'),
};
const MOUNT = {
  home: 'mountHome', create: 'mountCreate', rentals: 'mountRentals', 'dokdo-global': 'mountDokdoGlobal',
  world: 'mountWorld', admin: 'mountAdmin', tournaments: 'mountTournaments', broadcast: 'mountBroadcast',
  'dokdo-broadcast': 'mountDokdoBroadcast',
  my: 'mountMy', videos: 'mountVideos',
};

function bootStep(p, text, tag) {
  try { if (typeof window.__bootStep === 'function') window.__bootStep(p, text, tag); } catch (_) {}
}
function BT(k) { try { return (window.__bootT && window.__bootT(k)) || ''; } catch (_) { return ''; } }
function hideBoot() {
  const boot = document.getElementById('boot-loading');
  if (!boot) return;
  boot.style.transition = 'opacity .22s ease';
  boot.style.opacity = '0';
  setTimeout(() => { try { boot.remove(); } catch (_) {} }, 240);
}

function parseHash() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [pathPart, queryStr] = raw.split('?');
  const path = pathPart || '/';
  const query = {};
  new URLSearchParams(queryStr || '').forEach((v, k) => { query[k] = v; });
  let m;
  if (path === '/' || path === '') return { name: 'home', query, path };
  if ((m = path.match(/^\/create\/?$/))) return { name: 'create', query, path };
  if ((m = path.match(/^\/rentals\/?$/))) return { name: 'rentals', query, path };
  if ((m = path.match(/^\/dokdo-global\/?$/))) return { name: 'dokdo-global', query, path };
  if ((m = path.match(/^\/tournaments\/?$/))) return { name: 'tournaments', query, path };
  if ((m = path.match(/^\/broadcast\/?$/))) return { name: 'broadcast', query, path };
  if ((m = path.match(/^\/dokdo-broadcast\/?$/))) return { name: 'dokdo-broadcast', query, path };
  if ((m = path.match(/^\/rent\/([A-Za-z0-9-]+)\/?$/))) return { name: 'world', query, path, params: { slug: m[1] } };
  if ((m = path.match(/^\/room\/([A-Za-z0-9_-]+)\/?$/))) return { name: 'world', query, path, params: { code: m[1], payload: query.c || null } };
  if ((m = path.match(/^\/admin\/?$/))) return { name: 'admin', query, path };
  if ((m = path.match(/^\/my\/?$/))) return { name: 'my', query, path };
  if ((m = path.match(/^\/videos\/?$/))) return { name: 'videos', query, path };
  return { name: 'home', query, path };
}

async function render(isFirst = false) {
  const seq = ++renderSeq;
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  debug = {};
  try { closeModal(); } catch (_) {}
  // 화면을 이동할 때 이전 화면의 플로팅 언어 선택기·누적 퀴즈 세션을 반드시 정리
  document.querySelectorAll('#global-lang-switch').forEach((el) => { try { el.remove(); } catch (_) {} });
  // 화면을 옮길 때 열려 있던 퀴즈 세션을 반드시 정리 (남아 있으면 게임이 0.0초에 멈춤)
  try { quiz.cancelQuiz(); } catch (_) {}
  // 🎮 화면을 옮기면 열려 있던 튜토리얼·대기 중인 자동 표시를 정리
  try { tutorial.closeTutorial(); } catch (_) {}
  document.body.classList.remove('quiz-open');
  const r = parseHash();
  currentRoute = r;
  const routeName = SCREENS[r.name] ? r.name : 'home';
  const api = {
    getQuery: () => r.query,
    setDebug: (obj) => { Object.assign(debug, obj); },
  };
  if (isFirst) bootStep(48, BT('stScreen'), BT('tagScreen'));
  let mod = null;
  try {
    mod = await SCREENS[routeName]();
  } catch (e) {
    console.error('[route] load failed', e);
    if (seq !== renderSeq) return;
    root.innerHTML = `<div class="fatal-err"><h2>화면을 불러오지 못했어요</h2><p>인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p><button type="button" class="btn btn-hero" id="fatal-retry">다시 시도</button></div>`;
    const rb = document.getElementById('fatal-retry');
    if (rb) rb.addEventListener('click', () => render(false));
    if (isFirst) { bootStep(100, BT('stLoadErr'), BT('tagErr')); hideBoot(); }
    return;
  }
  if (seq !== renderSeq) return; // 그 사이 다른 화면으로 이동함
  if (isFirst) bootStep(70, BT('stPaint'), BT('tagAlmost'));
  // QR 코드(57KB)는 첫 화면 뒤/다른 화면 진입 시 미리 받아 둡니다 (초대 팝업에서 즉시 사용)
  if (routeName !== 'home') { try { ensureQr().catch(() => {}); } catch (_) {} }
  try {
    const fn = mod[MOUNT[routeName]];
    cleanup = fn(root, api, r.name === 'world' ? r.params : r.query);
  } catch (e) {
    console.error(e);
    if (isWebGLError(e)) {
      // 3D 화면을 열지 못한 경우: 영문 오류 대신 친절한 7개국어 안전 화면 + [📝 2D 문제 풀이만 바로 열기](#/create)
      reportWebGLError(e);
      api.setDebug({ webglError: String((e && e.message) || e).slice(0, 200), route: routeName });
      showWebGLFallback(root, { error: e });
    } else {
      root.innerHTML = `<div class="fatal-err"><h2>화면을 여는 중 문제가 생겼어요</h2><p>${String(e && e.message || e)}</p><a class="btn btn-hero" href="#/">메인으로 돌아가기</a></div>`;
    }
  }
  document.documentElement.dataset.route = routeName;
  try { mountLangSwitch(root); mountInstallButtons(root); applyI18n(root); applyI18n(document.getElementById('modal-root')); } catch (e) { console.warn('[i18n]', e && e.message); }
  // 🌐 외부 3D 월드(말문클릭 3D · 영고학원 3D) 링크에 지금 허브 언어(?lang=)를 붙여 둔다
  try { syncLangLinks(root); syncLangLinks(document); } catch (_) {}
  // 🎮 인터랙티브 튜토리얼 — [?] 다시보기 버튼 + 첫 1번만 자동 표시 (3D 월드 화면)
  try {
    tutorial.setTutorialLang(() => getLang());
    tutorial.mountHelpButton();
    if (routeName === 'world') {
      tutorial.setTutorialCurrentKey('world');
      tutorial.maybeAutoShowTutorial('world', { delay: 450, ready: () => !!root.querySelector('#w-joy') && !quiz.isQuizOpen() });
    } else {
      tutorial.setTutorialCurrentKey('');
    }
  } catch (e) { console.warn('[tutorial]', e && e.message); }
  window.scrollTo(0, 0);
  if (isFirst) {
    bootStep(100, BT('stDone'), BT('tagDone'));
    // 첫 화면은 즉시 보여 주고, 부팅 막대는 살짝 뒤에 부드럽게 걷어 냅니다
    setTimeout(hideBoot, 150);
    // 첫 화면이 그려진 뒤 유휴 시간에 QR·이미지 등 부가 자원을 미리 받아 둡니다
    setTimeout(() => { try { ensureQr().catch(() => {}); } catch (_) {} }, 1200);
  }
}

let lastHash = location.hash;
window.addEventListener('hashchange', () => {
  if (location.hash === lastHash) return;
  lastHash = location.hash;
  render(false);
});

window.__playon3d = {
  version: '1.0.0',
  build: '20261224-shuffle1',
  route: () => currentRoute,
  debug: () => debug,
  get world() { return debug.world ? debug.world() : null; },
  get worldActions() { return debug.worldActions || null; },
  get wizard() { return debug.wizard ? debug.wizard() : null; },
  get admin() { return debug.admin ? debug.admin() : null; },
  store, quiz,
  i18n: { t, tf, getLang, setLang, onLangChange },
  // 🔒 관리자 대표 계정 판별 (QA·디버그용)
  isOwnerUser, OWNER_EMAILS,
};

// 부팅 순서: (1) 언어 사전 준비(다른 언어일 때만 508KB 지연 로딩) → (2) 첫 화면 모듈 → (3) 렌더
initPwa();
try { installLangLinkSync(); } catch (_) {}
(async () => {
  try {
    bootStep(15, BT('stStart'), BT('tagStart'));
    await initI18n();
    bootStep(35, getLang() === 'ko' ? BT('stLangKo') : BT('stLangDone'), BT('tagLang'));
    // 📲 앱 설치(다운로드) 카운터 — bmn-monitor 「앱 설치 현황」의 playon3d 칸 (1기기 1회 · localhost 전송 안 함)
    try { installAppInstallCounter({ site: 'playon3d', site_label: 'PLAY ON 3D' }); } catch (e) { console.warn('[install-counter]', e && e.message); }
    // 📊 사이트 방문자 카운터 — bmn-monitor 「5대 사이트 방문자 · 가입자 현황」의 playon3d 칸 (1기기 1일 1회 · localhost 전송 안 함)
    try { installSiteVisitCounter({ site: 'playon3d' }); } catch (e) { console.warn('[visit-counter]', e && e.message); }
    // 👥 비로그인 포함 실제 사람 실시간 활동 — bmn-monitor 「실제 사람 실시간 활동」 (QA·로봇 제외 · 개인정보 0)
    try {
      installLiveActivity({
        site: 'playon3d',
        playRoutes: [/^\/room\/[^/]+/, /^\/rent\/[^/]+/],
      });
    } catch (e) { console.warn('[live-activity]', e && e.message); }
    await render(true);
  } catch (e) {
    console.error('[boot]', e);
    bootStep(100, BT('stErr'), BT('tagErr'));
    hideBoot();
  }
})();
// Windows/Linux Chrome에서 🇰🇷 이모지가 'KR' 문자로 보이는 문제 → 인라인 SVG 태극기로 자동 교체 (모달·토스트 포함)
try { installFlagify(document.body); } catch (e) { console.warn('[flagify]', e && e.message); }
