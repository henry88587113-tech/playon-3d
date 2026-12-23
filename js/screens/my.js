// PLAY ON 3D — 📊 내 학습 기록 (#/my) · 4개 사이트 공용 통합 학습 관리
// 배틀링고 · 영고 · 말문클릭 · PLAY ON 3D 에서 플레이한 기록이 공용 키(이메일 해시/학습 코드)로 한곳에 모입니다.
import { mountUnifiedHistory } from '../core/unified-history.js?v=20261223-admin-broadcast1';
import { getLang, onLangChange, mountLangSwitch, applyI18n } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { mountInstallButtons } from '../core/pwa.js?v=20261223-admin-broadcast1';
import { getRecords } from '../core/store.js?v=20261223-admin-broadcast1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261223-admin-broadcast1';

// 이 기기(localStorage)의 PLAY ON 3D 실제 플레이 기록을 통합 기록 씨앗으로 변환
function buildSeed() {
  const rec = getRecords();
  const sessions = Array.isArray(rec.sessions) ? rec.sessions : [];
  const games = Array.isArray(rec.games) ? rec.games : [];
  const answers = Array.isArray(rec.answers) ? rec.answers : [];
  const usedGames = new Set();
  const seeds = [];
  const wrongByGame = new Map();
  // 같은 게임의 최근 틀린 답 → 그 게임의 가장 최근 세션에 오답노트로 붙인다
  const wrongSorted = answers.filter((a) => a && !a.correct && a.q).slice(-60);
  for (const a of wrongSorted) {
    const k = String(a.gameId || '');
    if (!wrongByGame.has(k)) wrongByGame.set(k, []);
    wrongByGame.get(k).push({ item: a.q, answer: a.expected || '', given: a.given || '' });
  }
  sessions.forEach((s) => {
    const ts = Number(s.ts) || Date.now();
    let best = null; let bestDiff = Infinity;
    for (const g of games) {
      if (!g || usedGames.has(g.id)) continue;
      if (String(g.gameId) !== String(s.gameId)) continue;
      const diff = Math.abs((Number(g.ts) || 0) - ts);
      if (diff < bestDiff && diff < 20 * 60 * 1000) { best = g; bestDiff = diff; }
    }
    if (best) usedGames.add(best.id);
    seeds.push({
      id: `playon3d:${s.id || ts}`,
      site: 'playon3d',
      game: s.gameId || 'game',
      at: new Date(ts).toISOString(),
      minutes: s.activeMs ? Math.max(1, Math.round(Number(s.activeMs) / 60000)) : 1,
      score: best ? Math.round(Number(best.gameScore) || 0) : 0,
      total: Number(s.quizCount) || 0,
      accuracy: s.quizCount ? Math.round(((Number(s.correctCount) || 0) / Number(s.quizCount)) * 100) : 0,
    });
  });
  // 세션 없이 게임 기록만 있는 경우도 포함(최근 40판)
  games
    .filter((g) => g && !usedGames.has(g.id))
    .sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0))
    .slice(-40)
    .forEach((g) => {
      const ts = Number(g.ts) || Date.now();
      seeds.push({
        id: `playon3d:${g.id || ts}`,
        site: 'playon3d',
        game: g.gameId || 'game',
        at: new Date(ts).toISOString(),
        minutes: g.timeMs ? Math.max(1, Math.round(Number(g.timeMs) / 60000)) : 1,
        score: Math.round(Number(g.gameScore) || 0),
        total: 0,
        accuracy: 0,
      });
    });
  // 각 게임의 최신 seed 에 오답노트(최대 8개)를 붙인다
  seeds.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const attached = new Set();
  for (const seed of seeds) {
    const key = String(seed.game);
    if (attached.has(key)) continue;
    attached.add(key);
    const list = wrongByGame.get(key);
    if (list && list.length) seed.wrongItems = list.slice(-8);
  }
  return seeds.slice(0, 120);
}

export function mountMy(root, app) {
  let inst = null;
  let offLang = null;
  let disposed = false;

  root.innerHTML = `
  <div class="my-page notranslate" translate="no">
    <header class="nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <a class="nav-link" href="#/">공간 템플릿</a>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link" href="#/tournaments">🏆 대회</a>
        <a class="nav-link active" href="#/my">📊 내 기록</a>
        <span class="owner-admin-slot" data-owner-admin-slot></span>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <main class="my-main">
      <section class="my-hero">
        <span class="hero-badge">📊 4개 사이트 공용</span>
        <h1>내 학습 기록 · 통합 학습 관리</h1>
        <p>배틀링고 · 영고 · 말문클릭 · PLAY ON 3D — 어디서 플레이해도 한곳에 모여요. 요일별 시간, 향상 그래프, 게임별 이력, 오답노트를 한눈에 봐요.</p>
      </section>
      <div id="uh-mount"></div>
      <div class="page-admin-foot"><a class="footer-lock" href="#/admin" data-admin-login-link aria-label="관리자 로그인" title="관리자 로그인">🔒</a><span data-owner-admin-slot data-owner-variant="chip"></span></div>
    </main>
  </div>`;

  mountLangSwitch(root);
  try { mountInstallButtons(root); } catch (_) {}
  try { applyI18n(root); } catch (_) {}
  const offOwnerGuard = mountOwnerGuard(root);

  const mountPanel = () => {
    if (disposed) return;
    const host = root.querySelector('#uh-mount');
    if (!host) return;
    if (inst) { try { inst.destroy(); } catch (_) {} inst = null; }
    inst = mountUnifiedHistory(host, {
      site: 'playon3d',
      seed: buildSeed(),
      lang: getLang(),
      theme: 'light',
    });
  };

  mountPanel();
  offLang = onLangChange(() => { mountPanel(); });
  app.setDebug({ my: () => ({ route: 'my', lang: getLang(), key: (() => { try { return JSON.parse(localStorage.getItem('uh_key_v1') || 'null'); } catch (_) { return null; } })() }) });

  return () => {
    disposed = true;
    try { offOwnerGuard(); } catch (_) {}
    if (offLang) { try { offLang(); } catch (_) {} offLang = null; }
    if (inst) { try { inst.destroy(); } catch (_) {} inst = null; }
  };
}
