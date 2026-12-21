// PLAY ON 3D — 앱 라우터 (#/ , #/create, #/room/:code, #/admin, #/tournaments, #/broadcast)
import { mountHome } from './screens/home.js?v=20261221-adlock1';
import { mountCreate } from './screens/create.js?v=20261221-adlock1';
import { mountWorld } from './screens/world.js?v=20261221-adlock1';
import { isWebGLError, reportWebGLError, showWebGLFallback } from './core/webgl-fallback.js?v=20261221-adlock1';
import { mountAdmin } from './screens/admin.js?v=20261221-adlock1';
import { mountRentals } from './screens/rentals.js?v=20261221-adlock1';
import { mountDokdoGlobal } from './screens/dokdo-global.js?v=20261221-adlock1';
import { mountTournaments } from './screens/tournaments.js?v=20261221-adlock1';
import { mountBroadcast } from './screens/broadcast.js?v=20261221-adlock1';
import { mountMy } from './screens/my.js?v=20261221-adlock1';
import { mountVideos } from './screens/videos.js?v=20261221-adlock1';
import { closeModal } from './core/ui.js?v=20261221-adlock1';
import { installFlagify } from './core/flags.js?v=20261221-adlock1';
import { initI18n, mountLangSwitch, applyI18n, t, tf, getLang, setLang, onLangChange } from './core/i18n.js?v=20261221-adlock1';
import { initPwa, mountInstallButtons } from './core/pwa.js?v=20261221-adlock1';
import { installAppInstallCounter } from './core/app-install-counter.js?v=20261221-adlock1';
import { installSiteVisitCounter } from './core/site-visit-counter.js?v=20261221-adlock1';
import { installLiveActivity } from './core/live-activity-tracker.js?v=20261221-adlock1';
import * as store from './core/store.js?v=20261221-adlock1';
import { isOwnerUser, OWNER_EMAILS } from './core/admin-guard.js?v=20261221-adlock1';
import * as quiz from './core/quiz-engine.js?v=20261221-adlock1';

const root = document.getElementById('app');
let cleanup = null;
let debug = {};
let currentRoute = { name: 'home' };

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
  if ((m = path.match(/^\/rent\/([A-Za-z0-9-]+)\/?$/))) return { name: 'world', query, path, params: { slug: m[1] } };
  if ((m = path.match(/^\/room\/([A-Za-z0-9_-]+)\/?$/))) return { name: 'world', query, path, params: { code: m[1], payload: query.c || null } };
  if ((m = path.match(/^\/admin\/?$/))) return { name: 'admin', query, path };
  if ((m = path.match(/^\/my\/?$/))) return { name: 'my', query, path };
  if ((m = path.match(/^\/videos\/?$/))) return { name: 'videos', query, path };
  return { name: 'home', query, path };
}

function render() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  debug = {};
  try { closeModal(); } catch (_) {}
  // 화면을 이동할 때 이전 화면의 플로팅 언어 선택기·누적 퀴즈 세션을 반드시 정리
  document.querySelectorAll('#global-lang-switch').forEach((el) => { try { el.remove(); } catch (_) {} });
  // 화면을 옴길 때 열려 있던 퀴즈 세션을 반드시 정리 (남아 있으면 게임이 0.0초에 멈춤)
  try { quiz.cancelQuiz(); } catch (_) {}
  document.body.classList.remove('quiz-open');
  const r = parseHash();
  currentRoute = r;
  const api = {
    getQuery: () => r.query,
    setDebug: (obj) => { Object.assign(debug, obj); },
  };
  try {
    if (r.name === 'create') cleanup = mountCreate(root, api);
    else if (r.name === 'rentals') cleanup = mountRentals(root, api);
    else if (r.name === 'dokdo-global') cleanup = mountDokdoGlobal(root, api);
    else if (r.name === 'world') cleanup = mountWorld(root, api, r.params);
    else if (r.name === 'admin') cleanup = mountAdmin(root, api, r.query);
    else if (r.name === 'tournaments') cleanup = mountTournaments(root, api);
    else if (r.name === 'broadcast') cleanup = mountBroadcast(root, api);
    else if (r.name === 'my') cleanup = mountMy(root, api);
    else if (r.name === 'videos') cleanup = mountVideos(root, api);
    else cleanup = mountHome(root, api);
  } catch (e) {
    console.error(e);
    if (isWebGLError(e)) {
      // 3D 화면을 열지 못한 경우: 영문 오류 대신 친절한 7개국어 안전 화면 + [📝 2D 문제 풀이만 바로 열기](#/create)
      reportWebGLError(e);
      api.setDebug({ webglError: String((e && e.message) || e).slice(0, 200), route: r.name });
      showWebGLFallback(root, { error: e });
    } else {
      root.innerHTML = `<div class="fatal-err"><h2>화면을 여는 중 문제가 생겼어요</h2><p>${String(e && e.message || e)}</p><a class="btn btn-hero" href="#/">메인으로 돌아가기</a></div>`;
    }
  }
  document.documentElement.dataset.route = r.name;
  try { mountLangSwitch(root); mountInstallButtons(root); applyI18n(root); applyI18n(document.getElementById('modal-root')); } catch (e) { console.warn('[i18n]', e && e.message); }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {});

window.__playon3d = {
  version: '1.0.0',
  build: '20261221-adlock1',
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

initI18n();
initPwa();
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
render();
// Windows/Linux Chrome에서 🇰🇷 이모지가 'KR' 문자로 보이는 문제 → 인라인 SVG 태극기로 자동 교체 (모달·토스트 포함)
try { installFlagify(document.body); } catch (e) { console.warn('[flagify]', e && e.message); }
const boot = document.getElementById('boot-loading');
if (boot) boot.remove();
