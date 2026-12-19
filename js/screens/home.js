// PLAY ON 3D — 메인 랜딩(로비): ZEP 스타일 밝고 직관적인 3D 교육 게임 플랫폼 첫 화면
import { SPACES, SPACE_MAP } from '../data/spaces.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { spaceArt, gameArt } from '../core/art.js';
import { createStage, THREE } from '../three/engine.js';
import { buildWorld } from '../three/worlds.js';
import { createAvatar } from '../three/avatar.js';

export function mountHome(root, app) {
  const cleanups = [];
  root.innerHTML = `
  <div class="landing notranslate" translate="no">
    <header class="nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <button type="button" class="nav-link" data-scroll="spaces">공간 템플릿</button>
        <button type="button" class="nav-link" data-scroll="games">미니게임</button>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link" href="#/admin">관리자</a>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <section class="hero">
      <div class="hero-copy">
        <span class="hero-badge">🎮 설치 없이 웹에서 바로 · 무료로 시작</span>
        <h1>1분 만에 만드는<br>우리 반 <em>3D 게임 월드</em></h1>
        <p class="hero-sub">설치 없이 웹에서 바로! 공간과 게임을 고르고 문제만 올리면 수업·행사가 3D 게임으로 변해요.</p>
        <div class="hero-cta">
          <a class="btn btn-hero" href="#/create" id="hero-create">3D 방 만들기 (1분) <span>→</span></a>
          <a class="btn btn-hero-ghost" href="#/room/DOKDO" id="hero-dokdo">🇰🇷 독도 행사 맵 바로 체험</a>
          <button type="button" class="btn btn-hero-ghost pwa-hero-btn" data-pwa-install id="hero-install">📲 <span class="pwa-label">앱 설치</span></button>
        </div>
        <ul class="hero-points">
          <li>✅ 초등 1학년부터 어르신까지 1분이면 OK</li>
          <li>✅ 공간·게임 여러 개 골라도 자동으로 연결</li>
          <li>✅ 문제만 올리면 ${GAMES.length}개 게임에서 자동 퀴즈</li>
        </ul>
      </div>
      <div class="hero-visual">
        <div class="hero-canvas-wrap">
          <canvas id="hero-canvas" aria-label="PLAY ON 3D 실시간 3D 미리보기"></canvas>
          <div class="hero-live-tag">🟢 LIVE 3D 미리보기</div>
          <div class="hero-chip chip-a">🏫 학교 · 🎡 놀이공원</div>
          <div class="hero-chip chip-b">🧠 게임 속 자동 문제 풀이</div>
        </div>
      </div>
    </section>

    <section class="global-banner" id="dokdo-global-banner">
      <div class="gb-text">
        <div class="tag-row"><span class="tag tag-teal">대표 특별 공간</span><span class="tag tag-yellow">의왕시 × 의왕시 독도사랑회</span></div>
        <h2>🇰🇷 독도 글로벌 체험관</h2>
        <p>인천공항 ✈️ · 제주 🏝️ · 부산 🌊 <b>3개 출발 코스</b>에서 미니게임 미션을 깨고, 울릉도를 거쳐 <b>독도 최종 행사장</b>에서 명예 방문 인증서를 받아요!</p>
        <div class="hero-cta">
          <a class="btn btn-teal" href="#/dokdo-global" id="home-global-enter">🌏 독도 글로벌 체험관 입장 →</a>
          <a class="btn btn-white" href="#/rentals">🏢 대여 공간 전체 보기</a>
        </div>
        <div class="gb-logos"><span class="logo-ph sm"><b>의왕시 로고 자리</b><small>[승인본 교체]</small></span><span class="logo-ph sm"><b>독도사랑회 로고 자리</b><small>[승인본 교체]</small></span></div>
      </div>
      <div class="gb-art">
        <div class="gb-course-row"><span class="gb-course-tag" style="--c:#4f7cff">✈️ A 인천공항</span><span class="gb-arrow">→</span><span class="gb-course-tag" style="--c:#ff8a3c">🏝️ B 제주</span><span class="gb-arrow">→</span><span class="gb-course-tag" style="--c:#1fb573">🌊 C 부산</span></div>
        <div class="gb-route"><span>🛫 출발</span><i>→</i><span>🏯 관광지</span><i>→</i><span>🏝️ 울릉도</span><i>→</i><span class="gb-final">🇰🇷 독도 행사장</span></div>
        <div class="gb-features"><span>🎤 메인 무대 + LED</span><span>🏛️ 홍보관</span><span>📸 포토존</span><span>🎓 인증서 발급</span></div>
      </div>
    </section>

    <section class="dokdo-banner" id="dokdo">
      <div class="dokdo-text">
        <div class="tag-row"><span class="tag tag-red">추천 샘플</span><span class="tag tag-yellow">클릭 한 번으로 바로 체험</span></div>
        <h2>🇰🇷 독도 행사 맵 <small>바로 체험</small></h2>
        <p>동해 바다 위 독도에서 펼쳐지는 행사! <b>독도 골든벨</b> 문제를 풀고, 달리기·박 터뜨리기 게임까지 한 번에 즐겨요.</p>
        <div class="dokdo-cta">
          <a class="btn btn-red" href="#/room/DOKDO" id="dokdo-enter">🚀 지금 바로 입장 →</a>
          <a class="btn btn-white" href="#/create?space=dokdo">이 공간으로 방 만들기</a>
        </div>
      </div>
      <div class="dokdo-art">${spaceArt('dokdo')}<span class="live-pill">🟢 지금 입장 가능</span></div>
    </section>

    <section class="section" id="spaces">
      <div class="section-head">
        <div>
          <h2>인기 3D 공간 템플릿</h2>
          <p>마음에 드는 공간을 고르면 게임 부스가 자동으로 설치돼요. 여러 공간을 골라도 돼요!</p>
        </div>
        <a class="link-more" href="#/create">전체 공간으로 방 만들기 →</a>
      </div>
      <div class="space-grid">
        ${SPACES.map((s) => `
          <article class="tpl-card ${s.sample ? 'is-sample' : ''}" data-space="${s.id}">
            <div class="tpl-art">${spaceArt(s.id)}<span class="tpl-emoji">${s.emoji}</span>${s.sample ? '<span class="tpl-ribbon">추천 샘플</span>' : ''}</div>
            <div class="tpl-body">
              <h3>${s.name}</h3>
              <p>${s.tagline}</p>
              <div class="tpl-games">${s.recommended.slice(0, 3).map((g) => `<span class="mini-badge">${GAME_MAP[g].emoji} ${GAME_MAP[g].name}</span>`).join('')}</div>
              <div class="tpl-actions">
                <a class="btn btn-card" href="#/create?space=${s.id}">이 공간으로 방 만들기</a>
                ${s.sample ? '<a class="btn btn-card-ghost" href="#/room/DOKDO">바로 체험</a>' : ''}
              </div>
            </div>
          </article>`).join('')}
      </div>
    </section>

    <section class="section" id="games">
      <div class="section-head">
        <div>
          <h2>자동 연결 미니게임 ${GAMES.length}종</h2>
          <p>게임을 고르면 고른 공간에 <b>트랙·부스·비밀의 문</b>이 자동으로 생겨요. 요리·편의점 계산·농구·축구·수영·볼링까지 <b>${GAMES.length}종</b>, 게임을 성공하면 같은 문제가 나와요!</p>
        </div>
        <span class="soft-badge">🧠 공통 퀴즈 엔진 · 문제는 한 번만 올리면 끝</span>
      </div>
      <div class="game-row">
        ${GAMES.map((g) => `
          <article class="game-card" data-game="${g.id}" style="--gc:${g.color}">
            <div class="game-art">${gameArt(g.id)}<span class="game-emoji">${g.emoji}</span></div>
            <div class="game-body">
              <h3>${g.name}</h3>
              <p class="game-tag">${g.tagline}</p>
              <p class="game-desc">${g.desc}</p>
              <span class="auto-badge">⚡ 선택 즉시 자동 설치</span>
            </div>
          </article>`).join('')}
      </div>
    </section>

    <section class="steps" id="how">
      <h2>3단계로 끝나요</h2>
      <p class="steps-sub">선생님도, 학생도, 행사 진행자도 누구나 뚝딱 만들 수 있어요.</p>
      <div class="steps-row">
        <div class="step-card"><span class="step-no">1</span><div class="step-emoji">🏫</div><h3>공간 고르기</h3><p>학교 · 놀이공원 · 바닷가 · 부엌 · 회사에서 골라요. 여러 개도 OK!</p></div>
        <div class="step-arrow">→</div>
        <div class="step-card"><span class="step-no">2</span><div class="step-emoji">🏃</div><h3>게임 고르기</h3><p>달리기 · 방탈출에 요리 · 농구 · 축구 · 수영 · 볼링까지 ${GAMES.length}종 중 골라요.</p></div>
        <div class="step-arrow">→</div>
        <div class="step-card"><span class="step-no">3</span><div class="step-emoji">🔗</div><h3>문제 올리고 링크·QR 공유</h3><p>기본 문제를 쓰거나 내 문제를 올리고, 링크·QR로 친구를 초대해요.</p></div>
      </div>
      <div class="steps-cta"><a class="btn btn-hero" href="#/create">지금 1분 만에 방 만들기 →</a></div>
    </section>

    <footer class="footer">
      <div class="footer-brand"><span class="brand-mark">🎮</span> PLAY ON <b>3D</b></div>
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/admin">관리자 페이지</a></div>
      <div class="footer-note">PLAY ON 3D · 놀면서 배우는 3D 교육 게임 월드</div>
    </footer>
  </div>`;

  // 섹션 스크롤 내비게이션
  root.querySelectorAll('[data-scroll]').forEach((b) => {
    b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ---- 히어로 실시간 3D 미리보기 ----
  let stage = null; let ro = null; let waveTimer = null;
  try {
    const canvas = root.querySelector('#hero-canvas');
    stage = createStage(canvas, { shadowSize: 1024, pixelRatioCap: 1.5 });
    const world = buildWorld('park', { installedGames: ['run100'] });
    stage.scene.add(world.group);
    if (world.sky) stage.scene.add(world.sky);
    stage.scene.fog = new THREE.Fog('#ffeaf3', 34, 100);
    const hero = createAvatar({ color: '#ff8a5b', hair: 'cap', outfit: 'hoodie' }, '');
    hero.group.position.set(0.6, 0, 3.6); hero.group.rotation.y = Math.PI + 0.35; hero.group.scale.setScalar(1.15);
    stage.scene.add(hero.group);
    let lastWave = -10;
    stage.addUpdate((dt, t) => {
      world.update(dt, t);
      if (t - lastWave > 4.2) { hero.wave(); lastWave = t; }
      hero.update(dt, { speed: 0, grounded: true, t });
      const a = Math.sin(t * 0.16) * 0.5;
      const cam = stage.camera;
      cam.position.set(Math.sin(a) * 17.5, 8.6 + Math.sin(t * 0.4) * 0.5, Math.cos(a) * 17.5);
      cam.lookAt(0, 2.8, -2.2);
    });
    stage.resize();
    stage.start();
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => { try { stage.resize(); } catch (_) {} });
      ro.observe(canvas.parentElement);
    }
    cleanups.push(() => { if (ro) ro.disconnect(); stage.dispose(); });
    // QA용 표시
    canvas.dataset.ready = '1';
  } catch (e) {
    console.warn('[hero preview] 3D preview fallback:', e && e.message, e && e.stack);
    const wrap = root.querySelector('.hero-canvas-wrap');
    if (wrap) wrap.innerHTML = `<div class="hero-fallback">${spaceArt('park')}<div class="hero-live-tag">🎡 PLAY ON 3D 공간 미리보기</div></div>`;
  }

  return () => { cleanups.forEach((fn) => { try { fn(); } catch (_) {} }); };
}
