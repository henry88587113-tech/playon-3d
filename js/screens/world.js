// PLAY ON 3D — 3D 게임 월드 화면 (공간 이동 · 아바타 이동 · 자동 설치 게임 부스 · 아바타/랭킹 · 독도 골든벨)
import { THREE, createStage } from '../three/engine.js?v=20261220-desk1';
import { buildWorld } from '../three/worlds.js?v=20261220-desk1';
import { createAvatar, AVATAR_COLORS, HAIR_STYLES, OUTFIT_STYLES } from '../three/avatar.js?v=20261220-desk1';
import { SPACE_MAP } from '../data/spaces.js?v=20261220-desk1';
import { GAME_MAP } from '../data/games.js?v=20261220-desk1';
import {
  roomFromInvite, getRoom, saveRoom, DOKDO_PRESET, getProfile, saveProfile,
  recordVisit, recordGame, recordSession, getRecords, getRentalBySlug,
} from '../core/store.js?v=20261220-desk1';
import { openQuiz, isQuizOpen, getQuizState, cancelQuiz } from '../core/quiz-engine.js?v=20261220-desk1';
import { BUILTIN_QUESTIONS } from '../data/questions.js?v=20261220-desk1';
import { t } from '../core/i18n.js?v=20261220-desk1';
import { soundBtnHtml, bindSoundBtn, unlockAudio } from '../core/sfx.js?v=20261220-desk1';
import { buildRankings, rankingTableHtml } from '../core/ranking.js?v=20261220-desk1';
import { toast, esc, openModal, closeModal, isModalOpen, fmtTime, copyText } from '../core/ui.js?v=20261220-desk1';
import { isWebGLError, reportWebGLError, showWebGLFallback } from '../core/webgl-fallback.js?v=20261220-desk1';
import { computeStars, saveBest, diffLabel, DIFF_EMOJI } from '../core/stars.js?v=20261220-desk1';
import { inviteUrl, roomLinkPayload } from '../core/store.js?v=20261220-desk1';
import { qrSvg } from '../core/qr.js?v=20261220-desk1';
import { createRun100 } from '../games/run100.js?v=20261220-desk1';
import { createHurdle } from '../games/hurdle.js?v=20261220-desk1';
import { createRelay } from '../games/relay.js?v=20261220-desk1';
import { createGourd } from '../games/gourd.js?v=20261220-desk1';
import { createEscape } from '../games/escape.js?v=20261220-desk1';
import { createCooking } from '../games/cooking.js?v=20261220-desk1';
import { createConvenience } from '../games/convenience.js?v=20261220-desk1';
import { createBasketball } from '../games/basketball.js?v=20261220-desk1';
import { createSoccer } from '../games/soccer.js?v=20261220-desk1';
import { createSwimming } from '../games/swimming.js?v=20261220-desk1';
import { createBowling } from '../games/bowling.js?v=20261220-desk1';

const GAME_FACTORY = { run100: createRun100, hurdle: createHurdle, relay: createRelay, gourd: createGourd, escape: createEscape, cooking: createCooking, convenience: createConvenience, basketball: createBasketball, soccer: createSoccer, swimming: createSwimming, bowling: createBowling };

export function mountWorld(root, app, params = {}) {
  let code = String(params.code || '').toUpperCase();
  if (!code && params.slug) {
    // 대여 공간 전용 주소 (#/rent/<슬러그>) → 대여 공간의 게임방으로 입장
    const rental = getRentalBySlug(String(params.slug).toLowerCase());
    if (rental) {
      code = rental.code;
      if (!getRoom(code)) saveRoom({ code, name: rental.name, spaces: rental.spaces, games: rental.games, quizCount: rental.quizCount, createdAt: Date.now(), adapter: 'local', rentalId: rental.id });
      params = { ...params, payload: null };
    }
  }
  let room;
  if (code === 'DOKDO') {
    room = getRoom('DOKDO') || saveRoom({ ...DOKDO_PRESET, code: 'DOKDO', createdAt: Date.now() });
  } else {
    room = roomFromInvite(code, params.payload);
  }
  if (!room.spaces.length) room.spaces = ['school'];
  if (!room.games.length) room.games = ['run100'];
  const profile = getProfile();
  let currentSpace = room.spaces[0];

  root.innerHTML = `
  <div class="world notranslate" translate="no" data-space="${esc(currentSpace)}">
    <div class="world-stage"><canvas id="world-canvas" aria-label="PLAY ON 3D 게임 월드"></canvas></div>

    <header class="world-top">
      <div class="world-top-left">
        <a class="w-chip w-home" href="#/" title="메인으로">🎮</a>
        <div class="w-room"><b id="w-room-name">${esc(room.name)}</b><span class="w-code">#${esc(room.code)}</span></div>
      </div>
      <div class="world-top-center" id="w-space-tabs"></div>
      <div class="world-top-right">
        <span class="install-slot" data-install-slot></span>
        <span class="lang-slot" data-lang-slot></span>
        <span class="w-chip w-points" id="w-points">⭐ 0</span>
        <button type="button" class="w-chip" id="w-avatar-btn">🧑 <span class="hide-sm">아바타</span></button>
        <button type="button" class="w-chip w-mode-chip" id="w-mode-chip">${room.mode === 'event' ? '🎉 ' + t('이벤트·행사') : room.mode === 'quiz' ? '📝 ' + t('문제 풀이만') : '🏫 ' + t('학교·학원')}</button>
        <button type="button" class="w-chip" id="w-rank-btn">🏆 <span class="hide-sm">랭킹</span></button>
        <button type="button" class="w-chip" id="w-invite-btn">🔗 <span class="hide-sm">초대</span></button>
        <a class="w-chip" href="#/admin" id="w-admin-link">📊 <span class="hide-sm">관리자</span></a>
      </div>
      <div class="world-subrow">
        <div class="world-game-chips" id="w-game-chips"></div>
        <div class="world-dokdo-hud" id="w-dokdo-hud" hidden>🇰🇷 독도 스탬프 <b id="w-stamp">0</b> / 3</div>
      </div>
    </header>

    <button type="button" class="world-prompt" id="w-prompt" hidden></button>

    <div class="world-joy" id="w-joy" aria-label="이동 조이스틱">
      <div class="joy-ring"><div class="joy-knob" id="w-joy-knob"></div></div>
      <span class="joy-hint">이동</span>
    </div>
    <div class="world-actions" id="w-actions">
      <button type="button" class="w-act w-act-jump" id="w-jump-btn">🦘<small>점프</small></button>
      <button type="button" class="w-act w-act-go" id="w-act-btn">⚡<small>시작</small></button>
    </div>
    <div class="world-help-chip">🕹 WASD/방향키 · 조이스틱으로 이동 · 게임 부스에 다가가거나 클릭!</div>

    <div class="game-layer" id="game-layer" hidden>
      <div class="game-header">
        <div class="game-title" id="game-title"></div>
        <div class="game-header-btns">
          ${soundBtnHtml('w-sound-btn', 'game-sound')}
          <button type="button" class="game-quit" id="game-quit-btn">✕ 나가기</button>
        </div>
      </div>
      <div class="game-hud" id="game-hud"></div>
      <div class="game-controls" id="game-controls"></div>
    </div>

    <div class="world-fade" id="w-fade"></div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const canvas = $('#world-canvas');
  bindSoundBtn($('#w-sound-btn'));

  // ---------------- 렌더링 스테이지 ----------------
  let stage;
  try {
    stage = createStage(canvas, { shadowSize: 2048, pixelRatioCap: 2 });
  } catch (err) {
    if (!isWebGLError(err)) throw err;
    // 3D를 열 수 없는 기기·브라우저: 친절한 7개국어 안전 화면 + [다시 시도] + [📝 2D 문제 풀이만 바로 열기]
    reportWebGLError(err);
    app.setDebug({ webglError: String((err && err.message) || err).slice(0, 200), roomCode: room.code });
    showWebGLFallback(root, {
      error: err,
      roomLabel: `${room.name} #${room.code}`,
      onQuiz: () => {
        const prof = getProfile();
        openQuiz({
          count: room.mode === 'quiz' ? 10 : Math.max(1, room.quizCount || 3),
          gameId: 'quizOnly', roomCode: room.code, playerName: prof.name, pid: prof.pid,
          title: t('문제 풀이'), intro: t('미니게임 없이 문제만 풀어요!'), unique: true,
          bank: room.mode === 'event' ? BUILTIN_QUESTIONS : null,
        }).then((res) => {
          if (res) toast(`📝 ${res.correct} / ${res.asked} ${t('정답')} · ${t('수고했어요!')}`, 'ok');
        });
      },
    });
    return () => { try { cancelQuiz(); } catch (_) {} };
  }
  stage.resize();
  const profile0 = getProfile();
  const playerAvatar = createAvatar(profile0.avatar, { name: profile0.name });
  stage.scene.add(playerAvatar.group);
  const player = { x: 0, z: 3.2, y: 0, vy: 0, facing: Math.PI, speed: 0 };

  let world = null;
  let activeGame = null;
  let gameFinished = false;
  let gameStartedAt = 0;
  let quizAgg = { asked: 0, correct: 0, durationMs: 0, results: [] };
  let nearTarget = null;
  let paused = false;
  let stamps = 0;
  let disposed = false;
  let quizOnlyTimer = null;
  let quizOnlySeq = 0;

  // 📝 문제 풀이만: 화면을 옮길 때 대기 중인 자동 재열기 타이머를 반드시 취소 (새 화면 위로 퀴즈 모달이 새는 버그 방지)
  function clearQuizOnlyTimer() { if (quizOnlyTimer) { clearTimeout(quizOnlyTimer); quizOnlyTimer = null; } }
  function scheduleQuizOnly(ms) {
    clearQuizOnlyTimer();
    const seq = ++quizOnlySeq;
    quizOnlyTimer = setTimeout(() => {
      quizOnlyTimer = null;
      if (disposed || seq !== quizOnlySeq) return;
      if (!isQuizOpen() && !activeGame) startQuizOnly();
    }, ms);
  }

  // ---------------- 입력 ----------------
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false, id: null };
  let jumpQueued = false;

  function getWorldMove() {
    let mx = 0; let mz = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
    mx += joy.x; mz += -joy.y;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    return { mx, mz };
  }

  const onKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (isQuizOpen() || isModalOpen()) return;
    const inEscape = activeGame && activeGame.id === 'escape';
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (activeGame && !inEscape) return; // 게임 중에는 게임이 키를 직접 처리
      keys.add(e.code); e.preventDefault();
    } else if (e.code === 'Space') {
      if (activeGame) return;
      jumpQueued = true; e.preventDefault();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (activeGame) return;
      interact();
    }
  };
  const onKeyUp = (e) => { keys.delete(e.code); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // 조이스틱
  const joyEl = $('#w-joy'); const knob = $('#w-joy-knob');
  function joyMove(e) {
    if (!joy.active) return;
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    let dx = e.clientX - cx; let dy = e.clientY - cy;
    const max = 44; const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max; joy.y = dy / max;
  }
  joyEl.addEventListener('pointerdown', (e) => { e.preventDefault(); joy.active = true; joyEl.setPointerCapture?.(e.pointerId); joyMove(e); });
  joyEl.addEventListener('pointermove', joyMove);
  const joyEnd = () => { joy.active = false; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0,0)'; };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);

  $('#w-jump-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!activeGame && !isQuizOpen()) jumpQueued = true; });
  $('#w-act-btn').addEventListener('click', () => interact());
  const promptEl = $('#w-prompt');
  promptEl.addEventListener('click', () => interact());

  // ---------------- 월드 로딩/전환 ----------------
  function loadWorld(spaceId) {
    if (world) {
      stage.scene.remove(world.group);
      if (world.sky) stage.scene.remove(world.sky);
      world.dispose();
    }
    currentSpace = spaceId;
    world = buildWorld(spaceId, { installedGames: room.games });
    stage.scene.add(world.group);
    if (world.sky) stage.scene.add(world.sky);
    stage.scene.fog = new THREE.Fog(world.fog || '#dff3ff', 34, 105);
    player.x = world.spawn.x; player.z = world.spawn.z; player.y = 0; player.vy = 0; player.facing = world.spawn.ry;
    playerAvatar.group.position.set(player.x, 0, player.z);
    playerAvatar.group.rotation.y = player.facing;
    stage.camera.position.set(player.x * 0.55, 5.6, player.z + 8.8);
    stage.camera.lookAt(player.x * 0.6, 1.5, player.z - 1.5);
    root.querySelector('.world').dataset.space = spaceId;
    renderSpaceTabs();
    $('#w-dokdo-hud').hidden = spaceId !== 'dokdo';
    nearTarget = null; promptEl.hidden = true;
  }

  function renderSpaceTabs() {
    const wrap = $('#w-space-tabs');
    if (room.spaces.length <= 1) { wrap.innerHTML = ''; wrap.style.display = 'none'; return; }
    wrap.style.display = '';
    wrap.innerHTML = room.spaces.map((id) => {
      const s = SPACE_MAP[id] || { emoji: '🌍', name: id };
      return `<button type="button" class="space-tab ${id === currentSpace ? 'on' : ''}" data-space="${id}">${s.emoji} ${esc(s.name)}</button>`;
    }).join('');
    root.querySelectorAll('.space-tab').forEach((b) => b.addEventListener('click', () => switchSpace(b.dataset.space)));
  }

  function switchSpace(spaceId) {
    if (activeGame) { toast('게임을 나간 뒤에 공간을 옮길 수 있어요', 'err'); return; }
    if (spaceId === currentSpace || !room.spaces.includes(spaceId)) return;
    const fade = $('#w-fade');
    fade.classList.add('on');
    setTimeout(() => {
      if (disposed) return;
      loadWorld(spaceId);
      setTimeout(() => fade.classList.remove('on'), 60);
    }, 220);
  }

  function renderGameChips() {
    $('#w-game-chips').innerHTML = `<span class="wgc-label">⚡ 설치된 게임</span>` + room.games.map((id) => {
      const g = GAME_MAP[id]; if (!g) return '';
      return `<button type="button" class="wgc-chip" data-game="${id}" style="--gc:${g.color}">${g.emoji} ${esc(g.name)}</button>`;
    }).join('');
    root.querySelectorAll('.wgc-chip').forEach((b) => b.addEventListener('click', () => startGame(b.dataset.game)));
  }

  // ---------------- 게임 시작/종료 ----------------
  // 📝 문제 풀이만 모드: 미니게임 없이 바로 문제 풀이 (중복 없이 10문제)
  async function startQuizOnly() {
    if (disposed || isQuizOpen()) return;
    clearQuizOnlyTimer();
    const seq = ++quizOnlySeq;
    unlockAudio();
    const res = await openQuiz({
      count: 10, gameId: 'quizOnly', roomCode: room.code, playerName: getProfile().name, pid: getProfile().pid,
      title: t('문제 풀이'), intro: t('미니게임 없이 문제만 풀어요!'), unique: true,
      guard: () => !disposed && seq === quizOnlySeq,
    });
    // 화면 이동(해시 변경) 등으로 취소된 퀴즈면 다시 예약하지 않고 즉시 종료
    if (disposed || seq !== quizOnlySeq) return;
    if (res) {
      toast(`📝 ${res.correct} / ${res.asked} ${t('정답')} · ${t('수고했어요!')}`, 'ok');
    }
    if (room.mode === 'quiz') scheduleQuizOnly(600);
  }
  function startGame(gameId) {
    if (room.mode === 'quiz') { startQuizOnly(); return; }
    if (activeGame || isQuizOpen()) return;
    const g = GAME_MAP[gameId]; if (!g || !GAME_FACTORY[gameId]) return;
    try { cancelQuiz(); } catch (_) {}
    unlockAudio();
    world.group.visible = false;
    playerAvatar.group.visible = false;
    promptEl.hidden = true;
    $('#game-layer').hidden = false;
    const wroot = root.querySelector('.world');
    wroot.classList.add('game-on');
    wroot.classList.toggle('game-escape', gameId === 'escape');
    $('#game-title').innerHTML = `${g.emoji} ${esc(g.name)} <small>${esc(g.controls)}</small>`;
    const gameHud = $('#game-hud');
    const gameControls = $('#game-controls');
    gameHud.innerHTML = ''; gameControls.innerHTML = '';
    quizAgg = { asked: 0, correct: 0, durationMs: 0, results: [] };
    gameFinished = false;
    gameStartedAt = performance.now();
    // 이동 UI: 방탈출은 조이스틱만, 나머지는 게임 버튼만
    const isEscape = gameId === 'escape';
    $('#w-joy').style.display = isEscape ? '' : 'none';
    $('#w-actions').style.display = 'none';
    $('.world-help-chip').style.display = 'none';
    $('#w-game-chips').style.display = 'none';

    const ctx = {
      scene: stage.scene, camera: stage.camera, canvas,
      avatarConfig: getProfile().avatar, avatarName: getProfile().name,
      quizCount: room.quizCount,
      isPaused: () => isQuizOpen(),
      getMove: () => getWorldMove(),
      askQuiz: async (count, intro) => {
        const res = await openQuiz({
          count, gameId, roomCode: room.code, playerName: getProfile().name, pid: getProfile().pid,
          title: `${t(g.name)} ${t('문제')}`, intro: intro || '',
          bank: room.mode === 'event' ? BUILTIN_QUESTIONS : null,
        });
        if (res) {
          quizAgg.asked += res.asked; quizAgg.correct += res.correct; quizAgg.durationMs += Math.round(res.durationMs || 0);
          quizAgg.results.push(...(res.results || []));
        }
        return res;
      },
      finish: (result) => finishGame(result),
    };
    const game = GAME_FACTORY[gameId](ctx);
    activeGame = game;
    gameHud.innerHTML = game.ui || '';
    try { game.bindUI(gameHud); } catch (e) { console.error(e); }
    // 게임 조작 버튼 줄은 화면 아래(#game-controls)로 옮긴다
    const ctrlRow = gameHud.querySelector('.game-controls-row');
    if (ctrlRow) gameControls.appendChild(ctrlRow);
    // 카메라 초기 위치
    stage.camera.position.set(0, 4.8, 8.5);
    stage.camera.lookAt(0, 1.5, -4);
    canvas.dataset.game = gameId;
  }

  function cleanupGame() {
    if (!activeGame) return;
    try { cancelQuiz(); } catch (_) {}
    try { $('#game-hud')._cleanup?.(); } catch (_) {}
    try { activeGame.dispose(); } catch (_) {}
    activeGame = null;
    $('#game-hud').innerHTML = ''; $('#game-controls').innerHTML = '';
    $('#game-layer').hidden = true;
    $('#w-joy').style.display = '';
    $('#w-actions').style.display = '';
    $('.world-help-chip').style.display = '';
    $('#w-game-chips').style.display = '';
    root.querySelector('.world').classList.remove('game-on', 'game-escape');
    world.group.visible = true;
    playerAvatar.group.visible = true;
    delete canvas.dataset.game;
    stage.camera.position.set(player.x * 0.55, 5.6, player.z + 8.8);
    stage.camera.lookAt(player.x * 0.6, 1.5, player.z - 1.5);
  }

  function finishGame(result) {
    if (!activeGame || gameFinished) return;
    gameFinished = true;
    const gameId = activeGame.id;
    const g = GAME_MAP[gameId];
    const activeMs = performance.now() - gameStartedAt;
    const prof = getProfile();
    const difficulty = result.difficulty || 'normal';
    // ⭐ 별 3개 평가 (완료 시간 · 게임 점수 · 퀴즈 정확도) + 최고 별 기록 저장(localStorage)
    const starInfo = computeStars(gameId, difficulty, result, { asked: quizAgg.asked, correct: quizAgg.correct });
    const best = saveBest(gameId, difficulty, { stars: starInfo.stars, score: result.gameScore || 0, timeSec: (result.timeMs || 0) / 1000 });
    const nb = best.best;
    recordGame({ roomCode: room.code, playerName: prof.name, pid: prof.pid, gameId, success: result.success, gameScore: result.gameScore || 0, rank: result.rank ?? null, timeMs: result.timeMs || 0, meta: { ...(result.detail || {}), difficulty, stars: starInfo.stars } });
    recordSession({ roomCode: room.code, playerName: prof.name, pid: prof.pid, gameId, activeMs, quizCount: quizAgg.asked, correctCount: quizAgg.correct });
    updatePoints();
    const acc = quizAgg.asked ? Math.round((quizAgg.correct / quizAgg.asked) * 100) : 0;
    const timeSec = ((result.timeMs || 0) / 1000).toFixed(1);
    const starCells = [1, 2, 3].map((n) => `<span class="res-star ${n <= starInfo.stars ? 'on' : 'off'}" style="animation-delay:${(0.15 + n * 0.24).toFixed(2)}s">★</span>`).join('');
    const bestStars = nb.stars > 0 ? '★'.repeat(nb.stars) : '—';
    const nextHtml = starInfo.next
      ? (starInfo.next.stars === 1
        ? `<div class="res-next">💡 ${t('다시 도전하면 별을 받을 수 있어요!')}</div>`
        : `<div class="res-next">★ ${t('다음 별 조건')} · ${t('점수')} ${starInfo.next.score.toLocaleString()}+${starInfo.next.acc != null ? ` · ${t('정답률')} ${starInfo.next.acc}%+` : ''}${starInfo.next.time != null ? ` · ${starInfo.next.time}${t('초 이내')}` : ''}</div>`)
      : `<div class="res-next perfect">🌟 ${t('최고 별을 모두 모았어요!')}</div>`;
    openModal(`
      <div class="result-modal notranslate" translate="no" data-stars="${starInfo.stars}" data-difficulty="${esc(difficulty)}">
        <div class="result-emoji">${result.success ? '🏆' : '💪'}</div>
        <h2>${g.emoji} ${esc(g.name)} ${result.success ? '성공!' : '도전 완료!'}</h2>
        <div class="res-diff-row"><span class="res-diff">${DIFF_EMOJI[difficulty] || DIFF_EMOJI.normal} ${t('난이도')} · ${diffLabel(difficulty)}</span></div>
        <div class="res-stars" data-stars="${starInfo.stars}" aria-label="${t('별 3개 평가')}">${starCells}</div>
        <div class="res-best${best.isNew && starInfo.stars > 0 ? ' is-new' : ''}">${best.isNew && starInfo.stars > 0 ? '<span class="res-new">NEW</span>' : ''}<span>${t('최고 기록')}</span> <b class="res-best-stars">${bestStars}</b> <small>${nb.stars > 0 ? `${Number(nb.score || 0).toLocaleString()}${t('점')}` : '—'}</small></div>
        ${nextHtml}
        <div class="result-grid">
          <div class="res-card res-game"><span>게임 점수</span><b>${result.gameScore || 0}</b><small>${result.rank ? `${result.rank}위 · ` : ''}${timeSec}초</small></div>
          <div class="res-card res-learn"><span>학습 점수</span><b>+${quizAgg.correct * 10}</b><small>정답 ${quizAgg.correct} / ${quizAgg.asked} (${acc}%)</small></div>
        </div>
        <div class="res-note">🎮 게임 점수와 🧠 학습 점수는 따로 저장돼요 · 유효 학습시간 <b>${fmtTime(activeMs)}</b> 기록 완료!</div>
        <div class="res-actions">
          <button type="button" class="btn btn-hero" id="res-retry">🔄 다시 하기</button>
          <button type="button" class="btn btn-white" id="res-back">🌍 월드로 돌아가기</button>
        </div>
      </div>`, { dismissable: false, cls: 'modal-result' });
    document.querySelector('#res-retry').addEventListener('click', () => { closeModal(); cleanupGame(); startGame(gameId); });
    document.querySelector('#res-back').addEventListener('click', () => { closeModal(); cleanupGame(); });
  }

  $('#game-quit-btn').addEventListener('click', () => {
    if (!activeGame) return;
    cleanupGame();
    toast('게임을 나왔어요', 'ok');
  });

  // ---------------- 독도 골든벨 (특별 퀴즈) ----------------
  async function startDokdoQuiz() {
    if (isQuizOpen() || activeGame) return;
    const prof = getProfile();
    const res = await openQuiz({ count: room.quizCount, gameId: 'dokdoQuiz', roomCode: room.code, playerName: prof.name, pid: prof.pid, title: '🇰🇷 독도 골든벨', intro: '독도 행사 퀴즈에 도전해요!' });
    if (!res || disposed) return;
    recordGame({ roomCode: room.code, playerName: prof.name, pid: prof.pid, gameId: 'dokdoQuiz', success: true, gameScore: res.correct * 100, rank: 1, timeMs: res.durationMs, meta: {} });
    recordSession({ roomCode: room.code, playerName: prof.name, pid: prof.pid, gameId: 'dokdoQuiz', activeMs: res.durationMs, quizCount: res.asked, correctCount: res.correct });
    stamps = Math.min(3, stamps + 1);
    $('#w-stamp').textContent = String(stamps);
    updatePoints();
    if (stamps >= 3) {
      openModal(`<div class="cert-modal notranslate" translate="no">
        <div class="cert-emoji">🏆</div>
        <h2>독도 박사 인증!</h2>
        <p>독도 행사 맵의 모든 골든벨 스탬프를 모았어요!</p>
        <div class="cert-stamp">🇰🇷 독도 스탬프 3 / 3</div>
        <button type="button" class="btn btn-hero" id="cert-close">도전 계속하기</button>
      </div>`, { cls: 'modal-cert' });
      document.querySelector('#cert-close').addEventListener('click', closeModal);
    } else {
      toast(`🇰🇷 독도 스탬프 획득! (${stamps} / 3)`, 'ok');
    }
  }

  function interact() {
    if (activeGame || isQuizOpen() || isModalOpen()) return;
    if (!nearTarget) return;
    if (nearTarget.type === 'game') startGame(nearTarget.id);
    else if (nearTarget.type === 'special' && nearTarget.id === 'dokdoQuiz') startDokdoQuiz();
  }

  // ---------------- 캔버스 클릭(부스 클릭해서 바로 시작) ----------------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  canvas.addEventListener('click', (e) => {
    if (activeGame || isQuizOpen() || isModalOpen() || !world) return;
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, stage.camera);
    const hits = raycaster.intersectObjects(world.group.children, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.gameId && !o.userData.specialId) o = o.parent;
      if (o && o.userData.gameId) { startGame(o.userData.gameId); return; }
      if (o && o.userData.specialId === 'dokdoQuiz') { startDokdoQuiz(); return; }
    }
  });

  // ---------------- HUD: 포인트 · 모달들 ----------------
  function updatePoints() {
    const rec = getRecords();
    let pts = 0;
    rec.games.forEach((g) => { pts += (g.gameScore || 0) + (g.success ? 50 : 0); });
    rec.answers.forEach((a) => { if (a.correct) pts += 10; });
    const el = $('#w-points'); if (el) el.textContent = `⭐ ${pts}`;
    return pts;
  }

  $('#w-avatar-btn').addEventListener('click', openAvatarModal);
  $('#w-rank-btn').addEventListener('click', openRankingModal);
  // 🏫 학교·학원 모드 / 🎉 이벤트·행사 모드 선택 (게임 시작 전에 언제든 바꿔요)
  function openModeModal() {
    const card = (id, emoji, title, desc) => `<button type="button" class="mode-card ${room.mode === id ? 'on' : ''}" data-set-mode="${id}"><span class="mode-emoji">${emoji}</span><span class="mode-body"><b>${title}</b><small>${desc}</small></span><span class="mode-check">✓</span></button>`;
    openModal(`<div class="mode-modal notranslate" translate="no">
      <h3>🎯 게임 모드 선택</h3>
      <p class="mode-modal-sub">${t('미니게임을 성공하면 이 모드의 문제가 자동으로 나와요.')}</p>
      ${card('school', '🏫', t('학교 · 학원 모드'), t('업로드한 수업 문제 · 교과 퀴즈로 풀어요'))}
      ${card('event', '🎉', t('이벤트 · 행사 모드'), t('기본 한국 상식 문제로 축제처럼 즐겨요'))}
      ${card('quiz', '📝', t('문제 풀이만'), t('미니게임 없이 문제만 집중해서 풀어요'))}
      <button type="button" class="btn btn-white" id="mode-close">${t('닫기')}</button>
    </div>`, { cls: 'modal-mode' });
    document.querySelectorAll('[data-set-mode]').forEach((b) => b.addEventListener('click', () => {
      room.mode = ['event', 'quiz'].includes(b.dataset.setMode) ? b.dataset.setMode : 'school';
      try { saveRoom(room); } catch (_) {}
      const chip = document.querySelector('#w-mode-chip');
      if (chip) chip.textContent = room.mode === 'event' ? `🎉 ${t('이벤트·행사')}` : `🏫 ${t('학교·학원')}`;
      closeModal();
      toast(room.mode === 'event' ? '🎉 이벤트 · 행사 모드로 바꿨어요' : room.mode === 'quiz' ? '📝 문제 풀이만 모드로 바꿨어요' : '🏫 학교 · 학원 모드로 바꿨어요', 'ok');
      const chip2 = document.querySelector('#w-mode-chip');
      if (chip2) chip2.textContent = room.mode === 'event' ? `🎉 ${t('이벤트·행사')}` : room.mode === 'quiz' ? `📝 ${t('문제 풀이만')}` : `🏫 ${t('학교·학원')}`;
      if (room.mode === 'quiz') scheduleQuizOnly(400);
    }));
    document.querySelector('#mode-close')?.addEventListener('click', closeModal);
  }
  $('#w-mode-chip').addEventListener('click', openModeModal);
  if (room.mode === 'quiz') scheduleQuizOnly(900);
  $('#w-invite-btn').addEventListener('click', openInviteModal);

  function openInviteModal() {
    const url = inviteUrl({ ...room, createdAt: room.createdAt || Date.now() });
    const validUrl = code === 'DOKDO' ? `${location.origin}${location.pathname}#/room/DOKDO` : url;
    openModal(`<div class="invite-modal notranslate" translate="no">
      <h3>🔗 친구 초대하기</h3>
      <p>이 링크를 보내거나 QR을 찍으면 <b>같은 공간·게임·문제 설정</b>으로 바로 입장해요!</p>
      <div class="invite-code">방 코드 <b>${esc(room.code)}</b></div>
      <div class="link-row"><input type="text" id="inv-link" readonly value="${esc(validUrl)}"><button type="button" class="btn btn-copy" id="inv-copy">📋 복사</button></div>
      <div class="done-qr">${qrSvg(validUrl, { cell: 5, margin: 2 })}</div>
      <button type="button" class="btn btn-white" id="inv-close">닫기</button>
    </div>`);
    document.querySelector('#inv-copy').addEventListener('click', async () => { await copyText(validUrl); toast('초대 링크를 복사했어요! 📋', 'ok'); });
    document.querySelector('#inv-close').addEventListener('click', closeModal);
  }

  function openAvatarModal() {
    const cur = getProfile();
    const temp = { ...cur.avatar };
    openModal(`<div class="avatar-modal notranslate" translate="no">
      <h3>🧑 내 아바타 꾸미기</h3>
      <label class="av-name-label">이름 <input type="text" id="av-name" maxlength="12" value="${esc(cur.name)}"></label>
      <div class="av-sec"><span class="av-label">🎨 캐릭터 컬러</span>
        <div class="swatches">${AVATAR_COLORS.map((c) => `<button type="button" class="swatch ${temp.color === c.hex ? 'on' : ''}" data-color="${c.hex}" style="background:${c.hex}" title="${c.name}"><span>${c.name}</span></button>`).join('')}</div>
      </div>
      <div class="av-sec"><span class="av-label">💇 헤어 스타일</span>
        <div class="opt-row">${HAIR_STYLES.map((h) => `<button type="button" class="opt-pick ${temp.hair === h.id ? 'on' : ''}" data-hair="${h.id}">${h.name}</button>`).join('')}</div>
      </div>
      <div class="av-sec"><span class="av-label">👕 의상 스타일</span>
        <div class="opt-row">${OUTFIT_STYLES.map((o) => `<button type="button" class="opt-pick ${temp.outfit === o.id ? 'on' : ''}" data-outfit="${o.id}">${o.name}</button>`).join('')}</div>
      </div>
      <div class="av-actions"><button type="button" class="btn btn-hero" id="av-save">저장 완료</button><button type="button" class="btn btn-white" id="av-close">닫기</button></div>
    </div>`);
    const modal = document.querySelector('.avatar-modal');
    modal.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
      temp.color = b.dataset.color; modal.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b));
      playerAvatar.setConfig({ ...temp });
    }));
    modal.querySelectorAll('[data-hair]').forEach((b) => b.addEventListener('click', () => {
      temp.hair = b.dataset.hair; modal.querySelectorAll('[data-hair]').forEach((x) => x.classList.toggle('on', x === b));
      playerAvatar.setConfig({ ...temp });
    }));
    modal.querySelectorAll('[data-outfit]').forEach((b) => b.addEventListener('click', () => {
      temp.outfit = b.dataset.outfit; modal.querySelectorAll('[data-outfit]').forEach((x) => x.classList.toggle('on', x === b));
      playerAvatar.setConfig({ ...temp });
    }));
    document.querySelector('#av-save').addEventListener('click', () => {
      const name = (document.querySelector('#av-name').value || '').trim() || '나';
      saveProfile({ name, avatar: temp });
      playerAvatar.setName(name);
      closeModal();
      toast('아바타를 저장했어요! ✨', 'ok');
    });
    document.querySelector('#av-close').addEventListener('click', () => { playerAvatar.setConfig(getProfile().avatar); closeModal(); });
  }

  function openRankingModal() {
    openModal(`<div class="rank-modal notranslate" translate="no">
      <h3>🏆 랭킹</h3>
      <p class="rank-sub">게임을 잘하지 않아도 꾸준히 문제를 풀면 학습 랭킹이 올라가요!</p>
      <div class="rank-tabs">
        <button type="button" class="rank-tab on" data-rank-tab="game">🎮 게임 랭킹</button>
        <button type="button" class="rank-tab" data-rank-tab="learn">🧠 학습 랭킹</button>
        <button type="button" class="rank-tab" data-rank-tab="total">⭐ 종합 랭킹</button>
      </div>
      <div id="rank-body" class="rank-body"></div>
      <button type="button" class="btn btn-white" id="rank-close">닫기</button>
    </div>`);
    const rankings = buildRankings({ includeDemo: true });
    const render = (tab) => { document.querySelector('#rank-body').innerHTML = rankingTableHtml(rankings[tab], tab); };
    document.querySelectorAll('.rank-tab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.rank-tab').forEach((x) => x.classList.toggle('on', x === b));
      render(b.dataset.rankTab);
    }));
    render('game');
    document.querySelector('#rank-close').addEventListener('click', closeModal);
  }

  // ---------------- 월드 업데이트 ----------------
  function resolveCollisions(nx, nz) {
    const R = 0.55;
    const cols = world.colliders || [];
    for (const c of cols) {
      if (c.r != null) {
        const dx = nx - c.x; const dz = nz - c.z; const dist = Math.hypot(dx, dz); const min = c.r + R;
        if (dist < min && dist > 0.0001) { nx = c.x + (dx / dist) * min; nz = c.z + (dz / dist) * min; }
      } else if (c.hw != null) {
        const dx = nx - c.x; const dz = nz - c.z;
        const px = c.hw + R - Math.abs(dx); const pz = c.hd + R - Math.abs(dz);
        if (px > 0 && pz > 0) {
          if (px < pz) nx = c.x + Math.sign(dx || 1) * (c.hw + R);
          else nz = c.z + Math.sign(dz || 1) * (c.hd + R);
        }
      }
    }
    return { x: nx, z: nz };
  }

  function findNear() {
    let best = null; let bd = 99;
    (world.booths || []).forEach((b) => {
      const d = Math.hypot(player.x - b.x, player.z - b.z);
      if (d < 2.7 && d < bd) {
        const g = GAME_MAP[b.gameId];
        bd = d; best = { type: 'game', id: b.gameId, label: `${g.emoji} ${g.name}`, color: g.color };
      }
    });
    (world.specials || []).forEach((sp) => {
      const d = Math.hypot(player.x - sp.x, player.z - sp.z);
      if (d < sp.radius + 0.7 && d < bd) { bd = d; best = { type: 'special', id: sp.id, label: sp.label, color: sp.color }; }
    });
    return best;
  }

  function updateWorld(dt, t) {
    paused = isQuizOpen() || isModalOpen() || document.hidden;
    const mv = paused ? { mx: 0, mz: 0 } : getWorldMove();
    const moving = Math.hypot(mv.mx, mv.mz) > 0.08;
    const SPEED = 6.6;
    if (moving && !paused) {
      let nx = player.x + mv.mx * SPEED * dt;
      let nz = player.z - mv.mz * SPEED * dt;
      const res = resolveCollisions(nx, nz);
      nx = res.x; nz = res.z;
      const b = world.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx));
      nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      player.x = nx; player.z = nz;
      const target = Math.atan2(mv.mx, -mv.mz);
      let diff = target - player.facing; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, dt * 12);
      player.speed = SPEED;
    } else player.speed = 0;
    // 점프
    if (jumpQueued && !paused && player.y <= 0.001) { player.vy = 8.2; }
    jumpQueued = false;
    if (player.y > 0 || player.vy > 0) {
      player.vy -= 21 * dt; player.y += player.vy * dt;
      if (player.y <= 0) { player.y = 0; player.vy = 0; }
    }
    playerAvatar.group.position.set(player.x, player.y, player.z);
    playerAvatar.group.rotation.y = player.facing;
    playerAvatar.update(dt, { speed: player.speed, grounded: player.y <= 0.001, t });
    world.update(dt, t);

    // 카메라
    const cam = stage.camera;
    const tx = player.x * 0.55; const ty = 5.7; const tz = player.z + 8.8;
    cam.position.x += (tx - cam.position.x) * Math.min(1, dt * 4.5);
    cam.position.y += (ty - cam.position.y) * Math.min(1, dt * 4.5);
    cam.position.z += (tz - cam.position.z) * Math.min(1, dt * 4.5);
    cam.lookAt(player.x * 0.65, 1.5, player.z - 1.6);

    // 프롬프트
    const near = paused ? nearTarget : findNear();
    if (!paused) {
      if ((near && (!nearTarget || near.id !== nearTarget.id)) || (!near && nearTarget)) {
        nearTarget = near;
        if (near) {
          promptEl.hidden = false;
          promptEl.style.setProperty('--pc', near.color || '#4f7cff');
          promptEl.innerHTML = `<span class="prompt-emoji">${near.type === 'special' ? '🎓' : '▶'}</span> <b>${esc(near.label)}</b> 시작하기 <small>다가와서 누르거나 <kbd>E</kbd> / 클릭</small>`;
        } else promptEl.hidden = true;
      }
    }
  }

  // ---------------- 메인 루프 ----------------
  stage.addUpdate((dt, t) => {
    if (disposed) return;
    if (activeGame) {
      try { activeGame.update(dt, t, isQuizOpen()); } catch (e) { console.error(e); }
    } else if (world) {
      updateWorld(dt, t);
    }
  });
  stage.start();

  const onResize = () => { try { stage.resize(); } catch (_) {} };
  window.addEventListener('resize', onResize);
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(onResize); ro.observe(canvas.parentElement); }

  // ---------------- 초기화 ----------------
  loadWorld(currentSpace);
  renderGameChips();
  updatePoints();
  const prof = getProfile();
  recordVisit({ roomCode: room.code, playerName: prof.name, pid: prof.pid });

  // 디버그/QA 접근 (읽기 전용 상태 + 편의)
  app.setDebug({
    world: () => ({
      code: room.code, roomName: room.name, spaces: room.spaces, games: room.games, quizCount: room.quizCount,
      space: currentSpace, pos: { x: +player.x.toFixed(2), z: +player.z.toFixed(2), y: +player.y.toFixed(2) },
      camera: { fov: Math.round(stage.camera.fov), aspect: +stage.camera.aspect.toFixed(2) },
      facing: +player.facing.toFixed(2), near: nearTarget ? { type: nearTarget.type, id: nearTarget.id } : null,
      activeGame: activeGame ? activeGame.id : null, gameState: activeGame ? activeGame.state : null, gameFinished,
      quiz: getQuizState(), stamps, paused,
      booths: (world?.booths || []).map((b) => ({ gameId: b.gameId, x: b.x, z: b.z })),
      specials: world?.specials || [],
    }),
    worldActions: {
      startGame: (id) => startGame(id),
      switchSpace: (id) => switchSpace(id),
      teleport: (x, z) => { player.x = x; player.z = z; },
      interact: () => interact(),
    },
  });

  return () => {
    disposed = true;
    quizOnlySeq += 1;
    clearQuizOnlyTimer();
    try { cancelQuiz(); } catch (_) {}
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);
    if (ro) ro.disconnect();
    try { $('#game-hud')._cleanup?.(); } catch (_) {}
    try { activeGame?.dispose(); } catch (_) {}
    try { world?.dispose(); } catch (_) {}
    try { stage.dispose(); } catch (_) {}
  };
}
