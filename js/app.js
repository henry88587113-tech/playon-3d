// PLAY ON 3D — 앱 라우터 (#/ , #/create, #/room/:code, #/admin)
import { mountHome } from './screens/home.js?v=20261220-mobfix1';
import { mountCreate } from './screens/create.js?v=20261220-mobfix1';
import { mountWorld } from './screens/world.js?v=20261220-mobfix1';
import { mountAdmin } from './screens/admin.js?v=20261220-mobfix1';
import { mountRentals } from './screens/rentals.js?v=20261220-mobfix1';
import { mountDokdoGlobal } from './screens/dokdo-global.js?v=20261220-mobfix1';
import { closeModal } from './core/ui.js?v=20261220-mobfix1';
import { installFlagify } from './core/flags.js?v=20261220-mobfix1';
import { initI18n, mountLangSwitch, applyI18n, t, tf, getLang, setLang, onLangChange } from './core/i18n.js?v=20261220-mobfix1';
import { initPwa, mountInstallButtons } from './core/pwa.js?v=20261220-mobfix1';
import * as store from './core/store.js?v=20261220-mobfix1';
import * as quiz from './core/quiz-engine.js?v=20261220-mobfix1';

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
  if ((m = path.match(/^\/rent\/([A-Za-z0-9-]+)\/?$/))) return { name: 'world', query, path, params: { slug: m[1] } };
  if ((m = path.match(/^\/room\/([A-Za-z0-9_-]+)\/?$/))) return { name: 'world', query, path, params: { code: m[1], payload: query.c || null } };
  if ((m = path.match(/^\/admin\/?$/))) return { name: 'admin', query, path };
  return { name: 'home', query, path };
}

function render() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  debug = {};
  try { closeModal(); } catch (_) {}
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
    else cleanup = mountHome(root, api);
  } catch (e) {
    console.error(e);
    root.innerHTML = `<div class="fatal-err"><h2>화면을 여는 중 문제가 생겼어요</h2><p>${String(e && e.message || e)}</p><a class="btn btn-hero" href="#/">메인으로 돌아가기</a></div>`;
  }
  document.documentElement.dataset.route = r.name;
  try { mountLangSwitch(root); mountInstallButtons(root); applyI18n(root); applyI18n(document.getElementById('modal-root')); } catch (e) { console.warn('[i18n]', e && e.message); }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {});

window.__playon3d = {
  version: '1.0.0',
  build: '20261220-mobfix1',
  route: () => currentRoute,
  debug: () => debug,
  get world() { return debug.world ? debug.world() : null; },
  get worldActions() { return debug.worldActions || null; },
  get wizard() { return debug.wizard ? debug.wizard() : null; },
  get admin() { return debug.admin ? debug.admin() : null; },
  store, quiz,
  i18n: { t, tf, getLang, setLang, onLangChange },
};

initI18n();
initPwa();
render();
// Windows/Linux Chrome에서 🇰🇷 이모지가 'KR' 문자로 보이는 문제 → 인라인 SVG 태극기로 자동 교체 (모달·토스트 포함)
try { installFlagify(document.body); } catch (e) { console.warn('[flagify]', e && e.message); }
const boot = document.getElementById('boot-loading');
if (boot) boot.remove();
