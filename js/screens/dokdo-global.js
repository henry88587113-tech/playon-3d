// PLAY ON 3D — 🇰🇷 독도 글로벌 체험관 (의왕시 × 의왕시 독도사랑회)
// 3개 출발 코스 선택 → 미니게임 미션(공통 게임/퀴즈 엔진) → 울릉도 → 독도 최종 행사장(3D)
//   행사장: 메인 무대 + LED 스크린 · 로고 자리(승인본 교체 슬롯) · 집결 광장 · 독도 홍보관 · 포토존 · 명예 방문 인증서 발급소
import { THREE, createStage } from '../three/engine.js';
import { buildWorld } from '../three/worlds.js';
import { createAvatar, AVATAR_COLORS } from '../three/avatar.js';
import { DOKDO_COURSES, COURSE_MAP, COUNTRIES, DOKDO_FACTS, LICENSE_INFO, DOKDO_ROOM_CODE } from '../data/dokdo-global.js';
import { GAME_MAP } from '../data/games.js';
import {
  getProfile, getLogos, saveLogo, clearLogo, getDokdoPlayer, startDokdoCourse, recordDokdoMission,
  courseComplete, recordDokdoArrival, issueDokdoCertificate, recordGame, recordSession, recordVisit, getDokdoStats,
} from '../core/store.js';
import { openQuiz, isQuizOpen } from '../core/quiz-engine.js';
import { toast, esc, openModal, closeModal, isModalOpen, copyText, fmtDate } from '../core/ui.js';
import { createRun100 } from '../games/run100.js';
import { createHurdle } from '../games/hurdle.js';
import { createRelay } from '../games/relay.js';
import { createGourd } from '../games/gourd.js';
import { createEscape } from '../games/escape.js';

const GAME_FACTORY = { run100: createRun100, hurdle: createHurdle, relay: createRelay, gourd: createGourd, escape: createEscape };
const countryOf = (code) => COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl; a.download = filename; a.style.display = 'none';
  document.body.appendChild(a); a.click();
  setTimeout(() => a.remove(), 800);
}

// 로고 슬롯 HTML (승인본 업로드 교체 슬롯)
function logoSuffix(key, title) {
  const logos = getLogos();
  if (logos[key] && logos[key].dataUrl) {
    return `<div class="logo-slot has-img"><img class="logo-img" src="${logos[key].dataUrl}" alt="${title} 로고"><div class="logo-slot-btns"><button type="button" class="logo-btn" data-logo-upload="${key}">📤 교체</button><button type="button" class="logo-btn" data-logo-clear="${key}">✕</button></div></div>`;
  }
  return `<div class="logo-slot"><div class="logo-ph"><b>${title} 로고 자리</b><small>[승인본 교체]</small></div><button type="button" class="logo-btn" data-logo-upload="${key}">📤 승인본 업로드</button></div>`;
}

export function mountDokdoGlobal(root, app) {
  const profile0 = getProfile();
  let name = profile0.name || '명예 탐험가';
  let country = 'KR';
  let mode = 'select'; // select | course | play | venue
  let currentCourse = null;
  let currentMission = null;
  let game = null; let quizAgg = { asked: 0, correct: 0 }; let gameFinished = false; let gameStartedAt = 0;
  let stage = null; let venueWorld = null; let venueAvatar = null;
  const venuePos = { x: 0, z: 9.6, y: 0, vy: 0, facing: Math.PI, speed: 0 };
  let venueNear = null;
  let venueReturn = 'select';
  let disposed = false;
  let loopRegistered = false;
  let venuePaused = false;
  let logoTarget = null; // 파일 업로드 대상 key
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false };
  let jumpQueued = false;

  root.innerHTML = `
  <div class="dg notranslate" translate="no" data-mode="select">
    <canvas id="dg-canvas" aria-label="독도 글로벌 체험관 3D"></canvas>

    <!-- 일반 스크롤 화면 (코스 선택 · 코스 지도) -->
    <div class="dg-scroll" id="dg-scroll">
      <header class="nav dg-nav">
        <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
        <div class="dg-nav-title">🇰🇷 독도 글로벌 체험관 <small>의왕시 × 의왕시 독도사랑회</small></div>
        <div class="dg-nav-links">
          <button type="button" class="nav-link" id="dg-license-btn">📜 라이선스 · 출처</button>
          <a class="nav-link" href="#/rentals">🏢 대여 공간</a>
          <a class="nav-link" href="#/admin?tab=dokdo">📊 관리자</a>
          <a class="nav-cta nav-cta-ghost" href="#/">홈으로</a>
        </div>
      </header>

      <section id="dg-select" class="dg-page">
        <div class="dg-hero">
          <div class="dg-hero-copy">
            <div class="tag-row"><span class="tag tag-red">대표 특별 공간</span><span class="tag tag-yellow">의왕시 × 의왕시 독도사랑회</span></div>
            <h1>🇰🇷 독도 글로벌 체험관</h1>
            <p>인천공항 · 제주 · 부산 <b>3개 출발 코스</b> 중 하나를 골라 미니게임 미션을 깨고, 울릉도를 거쳐 <b>독도 최종 행사장</b>에서 명예 방문 인증서를 받아요!</p>
            <div class="dg-logo-row" id="dg-logo-row-select"></div>
          </div>
          <div class="dg-hero-route">
            <div class="dgr-plane">🛫</div>
            <div class="dgr-line"><span>출발 코스</span><i>→</i><span>울릉도</span><i>→</i><span>독도 행사장</span></div>
            <div class="dgr-box"><b>미션 3개</b> = 미니게임 성공 + 문제 3문항</div>
            <div class="dgr-route-emojis">✈️ 🏯 🏝️ 🇰🇷</div>
          </div>
        </div>

        <div class="dg-enter-card">
          <div class="dg-enter-fields">
            <label>🙋 참가자 이름 <input type="text" id="dg-name" maxlength="16" value="${esc(name)}" placeholder="이름을 적어 주세요"></label>
            <label>🌍 나라 선택 <select id="dg-country">${COUNTRIES.map((c) => `<option value="${c.code}" ${c.code === 'KR' ? 'selected' : ''}>${c.flag} ${c.name}</option>`).join('')}</select></label>
          </div>
          <div class="dg-enter-note">이름과 나라는 <b>관리자 통계(국가별 참여 현황 · 인증서)</b>에 바로 반영돼요.</div>
        </div>

        <h2 class="dg-h2">🛫 출발 코스를 고르세요 <small>어느 코스든 울릉도를 거쳐 독도 행사장으로 집결!</small></h2>
        <div class="dg-course-grid" id="dg-course-grid"></div>

        <div class="dg-quick-row">
          <button type="button" class="btn btn-white" id="dg-venue-direct">🇰🇷 독도 행사장 먼저 둘러보기</button>
          <button type="button" class="btn btn-white" id="dg-license-btn2">📜 라이선스 · 출처 안내</button>
          <button type="button" class="btn btn-white" id="dg-my-cert" hidden>🏅 내 인증서 보기</button>
        </div>
        <div class="dg-note">🎫 모든 미션은 PLAY ON 3D의 <b>공통 미니게임 엔진 + 공통 퀴즈 엔진</b>(한국 상식 60문항)을 사용해요. 체험 기록은 <b>#/admin → 독도 체험관 탭</b>에서 실시간으로 확인되고 엑셀로도 받을 수 있어요.</div>
      </section>

      <section id="dg-course" class="dg-page" hidden></section>
    </div>

    <!-- 3D 플레이/행사장 HUD -->
    <div class="dg-play-hud" id="dg-play-hud" hidden>
      <div class="game-header"><div class="game-title" id="dg-game-title"></div><button type="button" class="game-quit" id="dg-game-quit">✕ 미션 나가기</button></div>
      <div class="game-hud" id="dg-game-hud"></div>
      <div class="game-controls" id="dg-game-controls"></div>
      <div class="world-joy" id="dg-joy" style="display:none"><div class="joy-ring"><div class="joy-knob" id="dg-joy-knob"></div></div><span class="joy-hint">이동</span></div>
    </div>

    <div class="dg-venue-hud" id="dg-venue-hud" hidden>
      <header class="dg-venue-top">
        <button type="button" class="w-chip" id="dg-venue-back">← 코스 지도</button>
        <div class="dg-venue-title">🇰🇷 독도 글로벌 체험관 · 최종 행사장</div>
        <div class="dg-venue-right">
          <span class="w-chip" id="dg-venue-player">🧑 ${esc(name)}</span>
          <button type="button" class="w-chip" id="dg-venue-cert">🎓 인증서 발급</button>
          <button type="button" class="w-chip" id="dg-venue-license">📜 라이선스</button>
        </div>
      </header>
      <div class="dg-venue-chips">
        <span class="mini-badge">🎤 메인 무대 + LED</span><span class="mini-badge">🏛️ 독도 홍보관</span><span class="mini-badge">📸 기념사진 포토존</span><span class="mini-badge">🎓 명예 방문 인증서 발급소</span><span class="mini-badge">🏢 의왕시 · 독도사랑회 로고 자리</span>
      </div>
      <button type="button" class="world-prompt" id="dg-prompt" hidden></button>
      <div class="world-joy" id="dg-venue-joy"><div class="joy-ring"><div class="joy-knob" id="dg-venue-joy-knob"></div></div><span class="joy-hint">이동</span></div>
      <div class="world-actions">
        <button type="button" class="w-act w-act-jump" id="dg-venue-jump">🦘<small>점프</small></button>
        <button type="button" class="w-act w-act-go" id="dg-venue-act">⚡<small>입장</small></button>
      </div>
      <div class="world-help-chip">🕹 WASD/방향키 · 조이스틱 이동 · 빛나는 장소에 다가가 누르면 체험이 열려요!</div>
    </div>

    <input type="file" id="dg-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
    <div class="world-fade" id="dg-fade"></div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  const canvas = $('#dg-canvas');

  function setMode(m) {
    mode = m;
    const el = root.querySelector('.dg');
    el.dataset.mode = m;
    $('#dg-select').hidden = m !== 'select';
    $('#dg-course').hidden = m !== 'course';
    $('#dg-venue-hud').hidden = m !== 'venue';
    $('#dg-play-hud').hidden = m !== 'play';
    $('#dg-scroll').style.display = m === 'select' || m === 'course' ? '' : 'none';
    root.querySelector('.dg-nav').style.display = m === 'course' ? 'none' : '';
  }

  function passwordlessRefreshPlayer() {
    const p = getDokdoPlayer(profile0.pid);
    return p;
  }

  // ---------------- 로고 슬롯 ----------------
  function renderLogoSlots() {
    const row = $('#dg-logo-row-select');
    if (row) row.innerHTML = logoSuffix('uiwang', '의왕시') + logoSuffix('dokdoLove', '독도사랑회');
    bindLogoButtons();
  }
  function bindLogoButtons() {
    document.querySelectorAll('[data-logo-upload]').forEach((b) => {
      b.onclick = () => { logoTarget = b.dataset.logoUpload; $('#dg-logo-file').value = ''; $('#dg-logo-file').click(); };
    });
    document.querySelectorAll('[data-logo-clear]').forEach((b) => {
      b.onclick = () => { clearLogo(b.dataset.logoClear); toast('로고를 플레이스홀더로 되돌렸어요', 'ok'); renderLogoSlots(); if (mode === 'venue') openModalAfterLogoChange(); };
    });
  }
  function openModalAfterLogoChange() { /* 행사장 3D 보드 갱신은 다음 입장 때 반영 */ }
  $('#dg-logo-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !logoTarget) return;
    if (file.size > 2 * 1024 * 1024) { toast('이미지는 2MB 이하로 올려 주세요', 'err'); return; }
    const fr = new FileReader();
    fr.onload = () => {
      saveLogo(logoTarget, fr.result, file.name);
      toast(`${logoTarget === 'uiwang' ? '의왕시' : '독도사랑회'} 로고(승인본)를 교체했어요! 🎉`, 'ok');
      renderLogoSlots();
    };
    fr.readAsDataURL(file);
  });

  // ---------------- 코스 선택 화면 ----------------
  function renderSelect() {
    const p = passwordlessRefreshPlayer();
    const grid = $('#dg-course-grid');
    grid.innerHTML = DOKDO_COURSES.map((c) => {
      const prog = p && p.course === c.id ? (p.missions || []).filter((m) => m.success).length : 0;
      // 이전에 다른 코스로 진행 중이어도, 각 코스 미션 진행은 코스별로 독립 표시하지 않고 선택 시 새로 시작
      return `<article class="dg-course-card" data-course="${c.id}" style="--cc:${c.color}">
        <div class="dg-course-head">
          <span class="dg-course-badge">${c.emoji} ${c.id}코스</span>
          <h3>${esc(c.name.replace(/^[A-C]코스 · /, ''))}</h3>
          <p>${esc(c.desc)}</p>
        </div>
        <div class="dg-stops">${c.stops.map((s, i) => `<div class="dg-stop ${i === 0 ? 'start' : i === c.stops.length - 1 ? 'end' : ''}"><span class="dg-stop-emoji">${s.emoji}</span><b>${esc(s.name)}</b></div>${i < c.stops.length - 1 ? '<span class="dg-stop-arrow">→</span>' : ''}`).join('')}</div>
        <div class="dg-missions-preview">${c.missions.map((m) => `<span class="dg-mchip">${m.emoji} ${esc(m.title)}</span>`).join('')}</div>
        <button type="button" class="btn btn-course-start" data-start-course="${c.id}" style="background:${c.color}">🚀 ${c.id}코스 출발! <small>미션 3개 · 문제 3문항씩</small></button>
      </article>`;
    }).join('');
    grid.querySelectorAll('[data-start-course]').forEach((b) => b.addEventListener('click', () => beginCourse(b.dataset.startCourse, true)));
    const cert = p && p.cert;
    const myCert = $('#dg-my-cert');
    myCert.hidden = !cert;
    myCert.onclick = () => cert && showCertificateModal(cert, { justIssued: false });
    // 이름/국가 입력값 반영
    $('#dg-name').value = name;
    $('#dg-country').value = country;
    renderLogoSlots();
  }

  function readParticipant() {
    const n = ($('#dg-name')?.value || '').trim();
    if (n) name = n;
    const c = $('#dg-country')?.value || 'KR';
    country = c;
  }

  function beginCourse(courseId, fresh) {
    readParticipant();
    const c = COURSE_MAP[courseId];
    if (!c) return;
    if (fresh) startDokdoCourse(profile0.pid, { name, country, course: c.id });
    currentCourse = c;
    renderCourse();
    setMode('course');
    window.scrollTo(0, 0);
  }

  // ---------------- 코스 지도 화면 ----------------
  function renderCourse() {
    const c = currentCourse; if (!c) return;
    const p = getDokdoPlayer(profile0.pid) || { missions: [] };
    const doneMap = Object.fromEntries((p.missions || []).filter((m) => m.success).map((m) => [m.missionId, m]));
    const doneCount = c.missions.filter((m) => doneMap[m.id]).length;
    const allDone = doneCount >= c.missions.length;
    const ct = countryOf(country);
    const stopsHtml = c.stops.map((s, i) => {
      const reached = i === 0 ? true : i <= doneCount ? true : (i === c.stops.length - 1 && allDone);
      return `<div class="dg-track-stop ${reached ? 'on' : ''} ${i <= doneCount ? 'cur' : ''}"><span class="dgt-dot">${reached ? '✓' : i + 1}</span><span class="dgt-emoji">${s.emoji}</span><b>${esc(s.name)}</b></div>${i < c.stops.length - 1 ? `<div class="dg-track-line ${i < doneCount ? 'on' : ''}"></div>` : ''}`;
    }).join('');
    $('#dg-course').innerHTML = `
      <div class="dgc-head">
        <button type="button" class="btn-mini" id="dgc-back">← 다른 코스 고르기</button>
        <div class="dgc-title" style="--cc:${c.color}"><span class="dg-course-badge">${c.emoji} ${c.id}코스</span><h2>${esc(c.name)}</h2><small>${ct.flag} ${esc(ct.name)} · ${esc(name)} 님의 독도 여정</small></div>
        <div class="dgc-progress">미션 <b>${doneCount} / ${c.missions.length}</b> 완료</div>
      </div>
      <div class="dg-track">${stopsHtml}</div>
      ${allDone ? `<div class="dg-clear-banner"><div class="dcb-emoji">🎉</div><div><b>울릉도 도착! 모든 미션을 완료했어요!</b><small>이제 배를 타고 독도 최종 행사장으로 출발해요.</small></div><button type="button" class="btn btn-hero" id="dg-go-venue">⛴️ 독도 행사장으로 출발 →</button></div>` : ''}
      <div class="dg-mission-list">
        ${c.missions.map((m, i) => {
          const done = doneMap[m.id];
          const gm = GAME_MAP[m.gameId];
          return `<article class="dg-mission ${done ? 'done' : ''}" data-mission="${m.id}">
            <div class="dgm-no">${done ? '✅' : i + 1}</div>
            <div class="dgm-art" style="--gc:${gm.color}"><span>${m.emoji}</span><small>${gm.name}</small></div>
            <div class="dgm-body">
              <div class="dgm-stop">📍 ${esc(m.stop)}</div>
              <h3>${esc(m.title)}</h3>
              <p>${esc(m.desc)}</p>
              ${done ? `<div class="dgm-done">완료 · 문제 ${done.correct}/${done.asked} 정답 · 게임 점수 ${done.score}점</div>` : ''}
            </div>
            <button type="button" class="btn ${done ? 'btn-white' : 'btn-hero'} dgm-start" data-start-mission="${m.id}">${done ? '🔄 다시 하기' : '🎮 미션 시작'}</button>
          </article>`;
        }).join('')}
      </div>
      ${!allDone ? `<div class="dg-note">💡 미션을 완료하면 문제 <b>3문항</b>이 나와요. 3개 미션을 모두 마치면 독도 행사장으로 출발!</div>` : ''}`;
    $('#dgc-back').addEventListener('click', () => { readParticipant(); setMode('select'); renderSelect(); });
    $('#dg-course').querySelectorAll('[data-start-mission]').forEach((b) => b.addEventListener('click', () => startMission(b.dataset.startMission)));
    const go = $('#dg-go-venue');
    if (go) go.addEventListener('click', () => enterVenue('course'));
  }

  // ---------------- 3D 스테이지 ----------------
  function ensureStage() {
    if (stage) return stage;
    stage = createStage(canvas, { shadowSize: 2048, pixelRatioCap: 2 });
    stage.resize();
    if (!loopRegistered) {
      loopRegistered = true;
      stage.addUpdate((dt, t) => {
        if (disposed) return;
        if (mode === 'play' && game) { try { game.update(dt, t, isQuizOpen()); } catch (e) { console.error(e); } }
        else if (mode === 'venue' && venueWorld) venueUpdate(dt, t);
      });
    }
    return stage;
  }

  // 키보드 / 조이스틱 입력
  const onKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (isQuizOpen() || isModalOpen()) return;
    const inEscape = mode === 'play' && game && game.id === 'escape';
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (mode === 'play' && !inEscape) return;
      if (mode !== 'play' && mode !== 'venue') return;
      keys.add(e.code); e.preventDefault();
    } else if (e.code === 'Space') {
      if (mode === 'venue') { jumpQueued = true; e.preventDefault(); }
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (mode === 'venue') { venueInteract(); }
    }
  };
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  const onResize = () => { if (stage && (mode === 'play' || mode === 'venue')) { try { stage.resize(); } catch (_) {} } };
  window.addEventListener('resize', onResize);
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(onResize); ro.observe(canvas.parentElement); }

  function getMove() {
    let mx = 0; let mz = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
    mx += joy.x; mz += -joy.y;
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    return { mx, mz };
  }

  function bindJoystick(joyEl, knob, state) {
    const move = (e) => {
      if (!state.active) return;
      const r = joyEl.getBoundingClientRect(); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
      let dx = e.clientX - cx; let dy = e.clientY - cy; const max = 44; const len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joy.x = dx / max; joy.y = dy / max;
    };
    joyEl.addEventListener('pointerdown', (e) => { e.preventDefault(); state.active = true; joy.active = true; joyEl.setPointerCapture?.(e.pointerId); move(e); });
    joyEl.addEventListener('pointermove', move);
    const end = () => { state.active = false; joy.active = false; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0,0)'; };
    joyEl.addEventListener('pointerup', end); joyEl.addEventListener('pointercancel', end);
  }
  bindJoystick($('#dg-joy'), $('#dg-joy-knob'), { active: false });
  bindJoystick($('#dg-venue-joy'), $('#dg-venue-joy-knob'), { active: false });

  // ---------------- 미션 플레이 ----------------
  function startMission(missionId) {
    const c = currentCourse; if (!c) return;
    const m = c.missions.find((x) => x.id === missionId); if (!m) return;
    currentMission = m;
    const gm = GAME_MAP[m.gameId];
    ensureStage();
    canvas.style.display = 'block';
    setMode('play');
    const titleEl = $('#dg-game-title');
    titleEl.innerHTML = `${m.emoji} ${esc(m.title)} <small>${gm.emoji} ${gm.name} · ${esc(c.id)}코스 ${esc(m.stop)}</small>`;
    const hud = $('#dg-game-hud'); const controls = $('#dg-game-controls');
    hud.innerHTML = ''; controls.innerHTML = '';
    quizAgg = { asked: 0, correct: 0 };
    gameFinished = false; gameStartedAt = performance.now();
    $('#dg-joy').style.display = m.gameId === 'escape' ? '' : 'none';
    keys.clear();
    const ctx = {
      scene: stage.scene, camera: stage.camera, canvas,
      avatarConfig: getProfile().avatar, avatarName: name,
      quizCount: 3,
      isPaused: () => isQuizOpen(),
      getMove: () => getMove(),
      askQuiz: async (count, intro) => {
        const res = await openQuiz({ count: count || 3, gameId: m.gameId, roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid, title: `${m.title} 문제`, intro: intro || '' });
        if (res) { quizAgg.asked += res.asked; quizAgg.correct += res.correct; }
        return res;
      },
      finish: (result) => finishMission(result),
    };
    game = GAME_FACTORY[m.gameId](ctx);
    hud.innerHTML = game.ui || '';
    try { game.bindUI(hud); } catch (e) { console.error(e); }
    const row = hud.querySelector('.game-controls-row');
    if (row) controls.appendChild(row);
    stage.camera.position.set(0, 4.8, 8.5); stage.camera.lookAt(0, 1.5, -4);
    try { stage.resize(); } catch (_) {}
    stage.start();
  }

  function cleanupGame() {
    if (!game) return;
    try { $('#dg-game-hud')._cleanup?.(); } catch (_) {}
    try { game.dispose(); } catch (_) {}
    game = null;
    $('#dg-game-hud').innerHTML = ''; $('#dg-game-controls').innerHTML = '';
  }

  $('#dg-game-quit').addEventListener('click', () => {
    if (!game) return;
    cleanupGame();
    try { stage.stop(); } catch (_) {}
    setMode('course'); renderCourse();
    toast('미션을 나왔어요. 언제든 다시 도전할 수 있어요!', 'ok');
  });

  function finishMission(result) {
    if (!game || gameFinished) return;
    gameFinished = true;
    const m = currentMission; const c = currentCourse;
    const activeMs = performance.now() - gameStartedAt;
    recordGame({ roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid, gameId: m.gameId, success: result.success, gameScore: result.gameScore || 0, rank: result.rank ?? null, timeMs: result.timeMs || 0, meta: { dokdo: true, course: c.id, missionId: m.id, stop: m.stop } });
    recordSession({ roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid, gameId: m.gameId, activeMs, quizCount: quizAgg.asked, correctCount: quizAgg.correct });
    recordDokdoMission(profile0.pid, { name, country, course: c.id, missionId: m.id, gameId: m.gameId, success: result.success, correct: quizAgg.correct, asked: quizAgg.asked, score: result.gameScore || 0 });
    const p = getDokdoPlayer(profile0.pid);
    const allDone = courseComplete(p);
    const acc = quizAgg.asked ? Math.round((quizAgg.correct / quizAgg.asked) * 100) : 0;
    openModal(`<div class="result-modal notranslate" translate="no">
      <div class="result-emoji">${result.success ? '🏆' : '💪'}</div>
      <h2>${m.emoji} ${esc(m.title)} ${result.success ? '완료!' : '도전 완료!'}</h2>
      <div class="result-grid">
        <div class="res-card res-game"><span>게임 점수</span><b>${result.gameScore || 0}</b><small>${result.rank ? result.rank + '위 · ' : ''}${((result.timeMs || 0) / 1000).toFixed(1)}초</small></div>
        <div class="res-card res-learn"><span>학습 점수</span><b>+${quizAgg.correct * 10}</b><small>정답 ${quizAgg.correct} / ${quizAgg.asked} (${acc}%)</small></div>
      </div>
      <div class="res-note">${allDone ? '🎉 모든 미션 완료! 울릉도에 도착했어요. 이제 <b>독도 행사장</b>으로 출발!' : `미션 ${(p.missions || []).filter((x) => x.success).length} / ${c.missions.length} 완료 · 기록은 독도 체험관 관리자 통계에 저장됐어요.`}</div>
      <div class="res-actions">
        ${allDone ? '<button type="button" class="btn btn-hero" id="res-go-venue">⛴️ 독도 행사장으로 출발 →</button>' : '<button type="button" class="btn btn-hero" id="res-to-course">🗺️ 코스 지도로</button>'}
        <button type="button" class="btn btn-white" id="res-retry">🔄 다시 하기</button>
      </div>
    </div>`, { dismissable: false, cls: 'modal-result' });
    const goVenue = document.querySelector('#res-go-venue');
    if (goVenue) goVenue.addEventListener('click', () => { closeModal(); leavePlay(); enterVenue('course'); });
    const toCourse = document.querySelector('#res-to-course');
    if (toCourse) toCourse.addEventListener('click', () => { closeModal(); leavePlay(); });
    document.querySelector('#res-retry').addEventListener('click', () => { closeModal(); const mid = m.id; leavePlay(false); startMission(mid); });
  }

  function leavePlay(render = true) {
    cleanupGame();
    try { stage.stop(); } catch (_) {}
    canvas.style.display = 'none';
    keys.clear();
    if (render) { setMode('course'); renderCourse(); }
  }

  // ---------------- 3D 독도 최종 행사장 ----------------
  function enterVenue(from) {
    readParticipant();
    venueReturn = from || 'course';
    ensureStage();
    // 도착 기록
    recordDokdoArrival(profile0.pid, { venue: true });
    recordVisit({ roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid });
    // 월드 준비
    if (venueWorld) { stage.scene.remove(venueWorld.group); if (venueWorld.sky) stage.scene.remove(venueWorld.sky); venueWorld.dispose(); venueWorld = null; }
    if (venueAvatar) { stage.scene.remove(venueAvatar.group); venueAvatar = null; }
    venueWorld = buildWorld('dokdovenue', { logos: getLogos() });
    stage.scene.add(venueWorld.group);
    if (venueWorld.sky) stage.scene.add(venueWorld.sky);
    stage.scene.fog = new THREE.Fog(venueWorld.fog || '#d6f1ff', 36, 110);
    const prof = getProfile();
    venueAvatar = createAvatar(prof.avatar, { name });
    venueAvatar.group.scale.setScalar(1.12);
    stage.scene.add(venueAvatar.group);
    venuePos.x = venueWorld.spawn.x; venuePos.z = venueWorld.spawn.z; venuePos.y = 0; venuePos.vy = 0; venuePos.facing = venueWorld.spawn.ry;
    venueAvatar.group.position.set(venuePos.x, 0, venuePos.z); venueAvatar.group.rotation.y = venuePos.facing;
    stage.camera.position.set(venuePos.x * 0.55, 6.0, venuePos.z + 9.2); stage.camera.lookAt(venuePos.x * 0.6, 1.8, venuePos.z - 2);
    canvas.style.display = 'block';
    $('#dg-venue-player').textContent = `🧑 ${name} · ${countryOf(country).flag} ${countryOf(country).name}`;
    venueNear = null; $('#dg-prompt').hidden = true;
    setMode('venue');
    try { stage.resize(); } catch (_) {}
    stage.start();
    toast('🇰🇷 독도 최종 행사장에 도착했어요! 인증서 발급소에 들러 보세요.', 'ok', 3200);
  }

  function leaveVenue() {
    try { stage.stop(); } catch (_) {}
    canvas.style.display = 'none';
    if (venueWorld) { stage.scene.remove(venueWorld.group); if (venueWorld.sky) stage.scene.remove(venueWorld.sky); venueWorld.dispose(); venueWorld = null; }
    if (venueAvatar) { stage.scene.remove(venueAvatar.group); venueAvatar = null; }
    if (venueReturn === 'course' && currentCourse) { setMode('course'); renderCourse(); }
    else { setMode('select'); renderSelect(); }
  }

  function resolveVenueCollisions(nx, nz) {
    const R = 0.6; const cols = venueWorld.colliders || [];
    for (const c of cols) {
      if (c.r != null) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), min = c.r + R; if (d < min && d > 0.0001) { nx = c.x + dx / d * min; nz = c.z + dz / d * min; } }
      else if (c.hw != null) { const dx = nx - c.x, dz = nz - c.z, px = c.hw + R - Math.abs(dx), pz = c.hd + R - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) nx = c.x + Math.sign(dx || 1) * (c.hw + R); else nz = c.z + Math.sign(dz || 1) * (c.hd + R); } }
    }
    return { x: nx, z: nz };
  }

  function venueFindNear() {
    let best = null; let bd = 99;
    (venueWorld.specials || []).forEach((sp) => {
      const d = Math.hypot(venuePos.x - sp.x, venuePos.z - sp.z);
      if (d < sp.radius + 0.9 && d < bd) { bd = d; best = sp; }
    });
    return best;
  }

  function venueUpdate(dt, t) {
    venuePaused = isQuizOpen() || isModalOpen();
    const mv = venuePaused ? { mx: 0, mz: 0 } : getMove();
    const moving = Math.hypot(mv.mx, mv.mz) > 0.08;
    const SPEED = 6.6;
    if (moving && !venuePaused) {
      let nx = venuePos.x + mv.mx * SPEED * dt;
      let nz = venuePos.z - mv.mz * SPEED * dt;
      const res = resolveVenueCollisions(nx, nz); nx = res.x; nz = res.z;
      const b = venueWorld.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx)); nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      venuePos.x = nx; venuePos.z = nz;
      const target = Math.atan2(mv.mx, -mv.mz);
      let diff = target - venuePos.facing; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      venuePos.facing += diff * Math.min(1, dt * 12);
      venuePos.speed = SPEED;
    } else venuePos.speed = 0;
    if (jumpQueued && !venuePaused && venuePos.y <= 0.001) venuePos.vy = 8.2;
    jumpQueued = false;
    if (venuePos.y > 0 || venuePos.vy > 0) { venuePos.vy -= 21 * dt; venuePos.y += venuePos.vy * dt; if (venuePos.y <= 0) { venuePos.y = 0; venuePos.vy = 0; } }
    venueAvatar.group.position.set(venuePos.x, venuePos.y, venuePos.z);
    venueAvatar.group.rotation.y = venuePos.facing;
    venueAvatar.update(dt, { speed: venuePos.speed, grounded: venuePos.y <= 0.001, t });
    venueWorld.update(dt, t);
    const cam = stage.camera;
    cam.position.x += (venuePos.x * 0.55 - cam.position.x) * Math.min(1, dt * 4.5);
    cam.position.y += (6.0 - cam.position.y) * Math.min(1, dt * 4.5);
    cam.position.z += (venuePos.z + 9.2 - cam.position.z) * Math.min(1, dt * 4.5);
    cam.lookAt(venuePos.x * 0.65, 1.8, venuePos.z - 2.0);
    if (!venuePaused) {
      const near = venueFindNear();
      if ((near && (!venueNear || near.id !== venueNear.id)) || (!near && venueNear)) {
        venueNear = near;
        const pe = $('#dg-prompt');
        if (near) { pe.hidden = false; pe.style.setProperty('--pc', near.color || '#4f7cff'); pe.innerHTML = `<span class="prompt-emoji">✨</span> <b>${esc(near.label)}</b> 열기 <small>다가와서 누르거나 <kbd>E</kbd> / 클릭</small>`; }
        else pe.hidden = true;
      }
    }
  }

  function venueInteract() {
    if (mode !== 'venue' || venuePaused || !venueNear) return;
    const id = venueNear.id;
    if (id === 'certKiosk') openCertificateFlow();
    else if (id === 'prHall') openPrHallModal();
    else if (id === 'photoZone') openPhotoZoneModal();
    else if (id === 'stage') openStageModal();
  }

  $('#dg-prompt').addEventListener('click', venueInteract);
  $('#dg-venue-act').addEventListener('click', venueInteract);
  $('#dg-venue-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!isQuizOpen() && !isModalOpen()) jumpQueued = true; });
  $('#dg-venue-back').addEventListener('click', leaveVenue);
  $('#dg-venue-cert').addEventListener('click', openCertificateFlow);
  $('#dg-venue-license').addEventListener('click', openLicenseModal);
  canvas.addEventListener('click', (e) => {
    if (mode !== 'venue' || venuePaused || !venueWorld) return;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, stage.camera);
    const hits = rc.intersectObjects(venueWorld.group.children, true);
    for (const h of hits) {
      let o = h.object; while (o && !o.userData.specialId) o = o.parent;
      if (o && o.userData.specialId) {
        const sp = venueWorld.specials.find((s) => s.id === o.userData.specialId);
        if (sp) { venueNear = sp; venueInteract(); return; }
      }
    }
  });

  // ---------------- 행사장 모달들 ----------------
  function logoMiniHtml() {
    const logos = getLogos();
    const one = (key, title) => logos[key] && logos[key].dataUrl
      ? `<div class="mini-logo has-img"><img src="${logos[key].dataUrl}" alt="${title}"></div>`
      : `<div class="mini-logo"><b>${title}</b><small>[승인본 교체]</small></div>`;
    return one('uiwang', '의왕시 로고 자리') + one('dokdoLove', '독도사랑회 로고 자리');
  }

  function openLicenseModal() {
    openModal(`<div class="license-modal notranslate" translate="no">
      <h3>📜 라이선스 · 출처 안내</h3>
      <p class="lic-sub">독도 글로벌 체험관의 3D 지형·건물·캐릭터는 <b>PLAY ON 3D가 직접 제작한 절차적 로우폴리 에셋</b>이며, 외부 유료·무료 모델을 복제하지 않았습니다. 상업적 이용이 가능한 에셋만 사용합니다.</p>
      <div class="table-scroll"><table class="lic-table"><thead><tr><th>에셋 / 도구</th><th>용도</th><th>라이선스 · 출처</th></tr></thead><tbody>
        ${LICENSE_INFO.map((l) => `<tr><td><b>${esc(l.name)}</b></td><td>${esc(l.use)}</td><td>${esc(l.source)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="lic-note">🏢 의왕시 · 의왕시 독도사랑회 로고는 <b>승인된 원본을 받기 전까지 플레이스홀더</b>로 표시하며, 승인본을 받으면 <b>[📤 승인본 업로드]</b> 슬롯으로 교체합니다. 무단 복제하지 않습니다.</div>
      <button type="button" class="btn btn-hero" id="lic-close">확인했어요</button>
    </div>`);
    document.querySelector('#lic-close').addEventListener('click', closeModal);
  }

  function openPrHallModal() {
    openModal(`<div class="prhall-modal notranslate" translate="no">
      <h3>🏛️ 독도 홍보관</h3>
      <p class="lic-sub">독도 글로벌 체험관 홍보관에 오신 것을 환영합니다! 독도에 대해 알아 두면 좋은 이야기들이에요.</p>
      <div class="pr-facts">${DOKDO_FACTS.map((f) => `<div class="pr-fact"><span class="prf-icon">${f.icon}</span><div><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div></div>`).join('')}</div>
      <div class="prhall-logos">${logoMiniHtml()}</div>
      <button type="button" class="btn btn-hero" id="pr-close">닫기</button>
    </div>`);
    document.querySelector('#pr-close').addEventListener('click', closeModal);
  }

  function openStageModal() {
    openModal(`<div class="stage-modal notranslate" translate="no">
      <h3>🎤 메인 무대 · LED 스크린</h3>
      <div class="stage-led-preview"><b>🇰🇷 독도 글로벌 체험관</b><span>의왕시 × 의왕시 독도사랑회</span><small>인천공항 · 제주 · 부산 3개 코스 → 울릉도 → 독도 행사장</small></div>
      <p class="lic-sub">메인 무대 LED 스크린에는 행사 문구와 홍보 안내가 흐르고, 무대 양옆에는 <b>의왕시</b>와 <b>의왕시 독도사랑회</b> 로고 자리가 마련되어 있어요.</p>
      <div class="prhall-logos">${logoMiniHtml()}</div>
      <div class="stage-program">
        <div class="sp-row"><span>1부</span><b>3개 코스 출발 · 미니게임 미션</b><small>인천공항 ✈️ · 제주 🏝️ · 부산 🌊</small></div>
        <div class="sp-row"><span>2부</span><b>울릉도 도착 · 독도행 배 탑승</b><small>문제 3문항 통과!</small></div>
        <div class="sp-row"><span>3부</span><b>독도 최종 행사장 집결 · 명예 방문 인증서</b><small>의왕시 × 의왕시 독도사랑회</small></div>
      </div>
      <button type="button" class="btn btn-hero" id="stage-close">닫기</button>
    </div>`);
    document.querySelector('#stage-close').addEventListener('click', closeModal);
  }

  function drawPostcard(ctry, course) {
    const c = document.createElement('canvas'); c.width = 960; c.height = 640;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 960, 640); g.addColorStop(0, '#4fb8ff'); g.addColorStop(0.6, '#9fe8ff'); g.addColorStop(1, '#ffe6a3');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 640);
    // 바다
    ctx.fillStyle = '#2aa4e6'; ctx.fillRect(0, 400, 960, 240);
    for (let i = 0; i < 12; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); const x = 40 + i * 80; ctx.moveTo(x, 450 + (i % 3) * 55); ctx.quadraticCurveTo(x + 20, 440 + (i % 3) * 55, x + 40, 450 + (i % 3) * 55); ctx.stroke(); }
    // 독도 섬
    ctx.fillStyle = '#8f9bb3'; ctx.beginPath(); ctx.moveTo(360, 420); ctx.lineTo(410, 250); ctx.lineTo(470, 300); ctx.lineTo(520, 200); ctx.lineTo(600, 420); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#62c95a'; ctx.beginPath(); ctx.ellipse(500, 205, 46, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(496, 150, 26, 46); ctx.fillStyle = '#e8483c'; ctx.fillRect(496, 160, 26, 10); ctx.fillRect(496, 180, 26, 10); ctx.fillStyle = '#ffe066'; ctx.fillRect(496, 140, 26, 12); ctx.beginPath(); ctx.moveTo(492, 140); ctx.lineTo(509, 118); ctx.lineTo(526, 140); ctx.fillStyle = '#e8483c'; ctx.fill();
    ctx.fillStyle = '#8f9bb3'; ctx.beginPath(); ctx.moveTo(180, 420); ctx.lineTo(230, 300); ctx.lineTo(300, 420); ctx.closePath(); ctx.fill();
    // 프레임
    ctx.lineWidth = 22; ctx.strokeStyle = '#ff5fa2'; ctx.strokeRect(26, 26, 908, 588);
    ctx.lineWidth = 8; ctx.strokeStyle = '#ffd23c'; ctx.strokeRect(44, 44, 872, 552);
    // 텍스트
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = '900 54px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; ctx.fillText('🇰🇷 독도 글로벌 체험관', 480, 110);
    ctx.font = '900 40px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; ctx.fillStyle = '#fff6c9'; ctx.fillText('기념사진 포토존', 480, 162);
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(11,42,107,0.78)'; ctx.fillRect(60, 500, 840, 96);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 32px "Pretendard","Apple SD Gothic Neo",sans-serif';
    ctx.fillText(`${ctry.flag} ${ctry.name} · ${name} 님`, 84, 540);
    ctx.font = '700 24px "Pretendard","Apple SD Gothic Neo",sans-serif'; ctx.fillStyle = '#9fe8ff';
    ctx.fillText(`${course ? course.id + '코스 · ' + course.name.split(' · ')[1] : '독도 행사장'} · ${new Date().toLocaleDateString('ko-KR')} · 의왕시 × 의왕시 독도사랑회`, 84, 578);
    return c;
  }

  function openPhotoZoneModal() {
    const ct = countryOf(country);
    const c = drawPostcard(ct, currentCourse);
    const url = c.toDataURL('image/png');
    openModal(`<div class="photo-modal notranslate" translate="no">
      <h3>📸 기념사진 포토존 <small>찰칵!</small></h3>
      <img class="photo-preview" src="${url}" alt="독도 글로벌 체험관 기념사진">
      <div class="photo-actions">
        <button type="button" class="btn btn-hero" id="photo-save">🖼 기념사진 저장(PNG)</button>
        <button type="button" class="btn btn-white" id="photo-close">닫기</button>
      </div>
      <div class="qr-note">기념사진 카드가 마음에 들면 저장해 보세요!</div>
    </div>`);
    document.querySelector('#photo-save').addEventListener('click', () => { downloadDataUrl(url, `독도글로벌체험관_기념사진_${name}.png`); toast('기념사진을 저장했어요! 📸', 'ok'); });
    document.querySelector('#photo-close').addEventListener('click', closeModal);
  }

  function drawCertificate(cert) {
    const ct = countryOf(cert.country);
    const course = COURSE_MAP[cert.course];
    const c = document.createElement('canvas'); c.width = 1100; c.height = 760;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fdfbf2'; ctx.fillRect(0, 0, 1100, 760);
    ctx.lineWidth = 16; ctx.strokeStyle = '#0e8f7a'; ctx.strokeRect(24, 24, 1052, 712);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23c'; ctx.strokeRect(42, 42, 1016, 676);
    ctx.fillStyle = '#0e8f7a'; ctx.fillRect(0, 0, 1100, 90);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '900 38px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText('🇰🇷 독도 글로벌 체험관 · 의왕시 × 의왕시 독도사랑회', 550, 58);
    ctx.fillStyle = '#16224a'; ctx.font = '900 76px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText('명예 방문 인증서', 550, 210);
    ctx.fillStyle = '#e8483c'; ctx.font = '900 30px "Pretendard","Apple SD Gothic Neo",sans-serif'; ctx.fillText('CERTIFICATE OF HONORARY VISIT', 550, 258);
    ctx.fillStyle = '#243159'; ctx.font = '800 54px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(`${ct.flag}  ${cert.name}`, 550, 372);
    ctx.fillStyle = '#3b4f85'; ctx.font = '700 30px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(`위 사람은 ${course ? course.id + '코스(' + course.short + ' 출발)' : ''} 미션을 완주하고`, 550, 452);
    ctx.fillText('독도 글로벌 체험관 독도 최종 행사장에 방문하였음을 증명합니다.', 550, 500);
    ctx.fillStyle = '#0e7a68'; ctx.font = '800 28px "Pretendard","Apple SD Gothic Neo",sans-serif';
    ctx.fillText(`${new Date(cert.issuedAt).toLocaleDateString('ko-KR')} · 발급번호 ${cert.no}`, 550, 566);
    ctx.fillStyle = '#16224a'; ctx.font = '900 32px "Pretendard","Apple SD Gothic Neo",sans-serif';
    ctx.fillText('PLAY ON 3D · 의왕시 · 의왕시 독도사랑회', 550, 660);
    // 도장
    ctx.beginPath(); ctx.arc(930, 610, 62, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,72,60,0.9)'; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 30px sans-serif'; ctx.fillText('독도', 930, 610); ctx.font = '900 20px sans-serif'; ctx.fillText('사랑', 930, 640);
    return c;
  }

  function showCertificateModal(cert, { justIssued = false } = {}) {
    const ct = countryOf(cert.country);
    const course = COURSE_MAP[cert.course];
    const dataUrl = drawCertificate(cert).toDataURL('image/png');
    openModal(`<div class="cert-modal cert-issued notranslate" translate="no">
      <div class="cert-emoji">🏅</div>
      <h2>${justIssued ? '명예 방문 인증서가 발급됐어요!' : '내 명예 방문 인증서'}</h2>
      <img class="cert-preview" src="${dataUrl}" alt="명예 방문 인증서">
      <div class="cert-meta">발급번호 <b>${esc(cert.no)}</b> · ${esc(cert.name)} (${ct.flag} ${ct.name}) ${course ? '· ' + esc(course.id) + '코스' : ''} · ${fmtDate(cert.issuedAt)}</div>
      <div class="photo-actions">
        <button type="button" class="btn btn-hero" id="cert-save">🖼 인증서 이미지 저장(PNG)</button>
        <button type="button" class="btn btn-white" id="cert-close2">닫기</button>
      </div>
    </div>`);
    document.querySelector('#cert-save').addEventListener('click', () => { downloadDataUrl(dataUrl, `독도글로벌체험관_명예방문인증서_${cert.name}.png`); toast('인증서 이미지를 저장했어요! 🏅', 'ok'); });
    document.querySelector('#cert-close2').addEventListener('click', closeModal);
  }

  function openCertificateFlow() {
    const p = getDokdoPlayer(profile0.pid);
    if (p && p.cert) { showCertificateModal(p.cert, { justIssued: false }); return; }
    const ct = countryOf(country);
    const course = currentCourse || COURSE_MAP[p && p.course] || null;
    const done = p ? (p.missions || []).filter((m) => m.success).length : 0;
    openModal(`<div class="cert-modal notranslate" translate="no">
      <div class="cert-emoji">🎓</div>
      <h2>명예 방문 인증서 발급소</h2>
      <p class="cert-sub">독도 최종 행사장에 오신 것을 환영해요! 이름을 확인하고 인증서를 발급받으세요.</p>
      <div class="cert-form">
        <label>🙋 이름 <input type="text" id="cert-name-input" maxlength="16" value="${esc(name)}"></label>
        <div class="cert-info-row"><span>${ct.flag} ${esc(ct.name)}</span><span>${course ? esc(course.id) + '코스 · ' + esc(course.short) + ' 출발' : '자유 방문'}</span><span>미션 ${done} / 3 완료</span></div>
      </div>
      ${done < 3 ? '<div class="cert-warn">💡 코스 미션을 모두 완료하고 오면 완주 기록과 함께 인증서가 발급돼요. 지금도 방문 인증서는 받을 수 있어요!</div>' : '<div class="cert-ok">✅ 모든 코스를 완주했어요! 명예 방문 인증서를 발급해 드려요.</div>'}
      <button type="button" class="btn btn-hero" id="cert-issue-btn">🏅 명예 방문 인증서 발급받기</button>
    </div>`);
    document.querySelector('#cert-issue-btn').addEventListener('click', () => {
      const n = (document.querySelector('#cert-name-input').value || '').trim();
      if (!n) { toast('이름을 입력해 주세요', 'err'); return; }
      name = n;
      if (currentCourse) { /* 코스 유지 */ }
      const updated = issueDokdoCertificate(profile0.pid, { name: n });
      const cert = updated.cert;
      // course 미반영 시 현재 코스 기록
      if (!cert.course && currentCourse) cert.course = currentCourse.id;
      showCertificateModal(cert, { justIssued: true });
      $('#dg-my-cert').hidden = false;
      toast('🏅 명예 방문 인증서가 발급됐어요!', 'ok');
    });
  }

  // ---------------- 이벤트 연결 ----------------
  $('#dg-license-btn').addEventListener('click', openLicenseModal);
  $('#dg-license-btn2').addEventListener('click', openLicenseModal);
  $('#dg-venue-direct').addEventListener('click', () => { readParticipant(); currentCourse = null; enterVenue('select'); });

  renderSelect();
  setMode('select');

  app.setDebug({
    dokdo: () => {
      const p = getDokdoPlayer(profile0.pid);
      return {
        mode, name, country, course: currentCourse ? currentCourse.id : (p ? p.course : null),
        mission: currentMission ? currentMission.id : null, activeGame: game ? game.id : null, gameState: game ? game.state : null, gameFinished,
        quiz: null, player: p, arrived: !!(p && p.arrived), venue: !!(p && p.venue), cert: p ? p.cert : null,
        venuePos: { x: +venuePos.x.toFixed(2), z: +venuePos.z.toFixed(2) }, venueNear: venueNear ? venueNear.id : null,
        camera: stage ? { x: +stage.camera.position.x.toFixed(1), y: +stage.camera.position.y.toFixed(1), z: +stage.camera.position.z.toFixed(1) } : null,
        bigSprites: venueWorld ? (() => { const out = []; const v = new THREE.Vector3(); venueWorld.group.traverse((o) => { if (o.isSprite) { o.getWorldPosition(v); const sx = o.scale.x; if (sx > 4) out.push({ x: +v.x.toFixed(1), y: +v.y.toFixed(1), z: +v.z.toFixed(1), sx: +sx.toFixed(1), sy: +o.scale.y.toFixed(1) }); } }); return out; })() : null,
        stats: null,
      };
    },
    dokdoActions: {
      startCourse: (id) => beginCourse(id, true),
      startMission: (id) => startMission(id),
      enterVenue: (from) => enterVenue(from || 'course'),
      leaveVenue,
      venueInteract,
      teleportVenue: (x, z) => { venuePos.x = x; venuePos.z = z; },
    },
  });

  return () => {
    disposed = true;
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);
    if (ro) ro.disconnect();
    try { $('#dg-game-hud')._cleanup?.(); } catch (_) {}
    try { game?.dispose(); } catch (_) {}
    try { venueWorld?.dispose(); } catch (_) {}
    try { stage?.dispose(); } catch (_) {}
  };
}
