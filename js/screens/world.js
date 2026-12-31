// PLAY ON 3D — 3D 게임 월드 화면 (공간 이동 · 아바타 이동 · 자동 설치 게임 부스 · 아바타/랭킹 · 독도 골든벨)
import { THREE, createStage } from '../three/engine.js?v=20261231-footer1';
import { buildWorld } from '../three/worlds.js?v=20261231-footer1';
import { createAvatar, AVATAR_COLORS, HAIR_STYLES, OUTFIT_STYLES } from '../three/avatar.js?v=20261231-footer1';
import { SPACE_MAP } from '../data/spaces.js?v=20261231-footer1';
import { GAME_MAP } from '../data/games.js?v=20261231-footer1';
import {
  roomFromInvite, getRoom, saveRoom, DOKDO_PRESET, getProfile, saveProfile,
  recordVisit, recordGame, recordSession, getRecords, getRentalBySlug,
} from '../core/store.js?v=20261231-footer1';
import { openQuiz, isQuizOpen, getQuizState, cancelQuiz } from '../core/quiz-engine.js?v=20261231-footer1';
import { quizSummary } from '../core/result-math.js?v=20261231-footer1';
import { trackLiveActivity } from '../core/live-activity-tracker.js?v=20261231-footer1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261231-footer1';
import { BUILTIN_QUESTIONS } from '../data/questions.js?v=20261231-footer1';
import { t, applyI18n, getLang } from '../core/i18n.js?v=20261231-footer1';
import { mountModeToggle, getControlMode } from '../core/control-mode.js?v=20261231-footer1';
import { createActionQueue } from '../core/action-queue.js?v=20261231-footer1';
import { speechSupported, createRecognizer, parseCommandChain, SPEECH_LANG } from '../core/voice.js?v=20261231-footer1';
import { soundBtnHtml, bindSoundBtn, unlockAudio, sfx } from '../core/sfx.js?v=20261231-footer1';
import { buildRankings, rankingTableHtml } from '../core/ranking.js?v=20261231-footer1';
import { toast, esc, openModal, closeModal, isModalOpen, fmtTime, copyText } from '../core/ui.js?v=20261231-footer1';
import { isWebGLError, reportWebGLError, showWebGLFallback } from '../core/webgl-fallback.js?v=20261231-footer1';
import { computeStars, saveBest, diffLabel, DIFF_EMOJI } from '../core/stars.js?v=20261231-footer1';
import { inviteUrl, roomLinkPayload } from '../core/store.js?v=20261231-footer1';
import { qrSvg } from '../core/qr.js?v=20261231-footer1';
import * as tutorial from '../core/tutorial-overlay.js?v=20261231-footer1';
import { createRun100 } from '../games/run100.js?v=20261231-footer1';
import { createHurdle } from '../games/hurdle.js?v=20261231-footer1';
import { createRelay } from '../games/relay.js?v=20261231-footer1';
import { createGourd } from '../games/gourd.js?v=20261231-footer1';
import { createEscape } from '../games/escape.js?v=20261231-footer1';
import { createCooking } from '../games/cooking.js?v=20261231-footer1';
import { createConvenience } from '../games/convenience.js?v=20261231-footer1';
import { createBasketball } from '../games/basketball.js?v=20261231-footer1';
import { createSoccer } from '../games/soccer.js?v=20261231-footer1';
import { createSwimming } from '../games/swimming.js?v=20261231-footer1';
import { createBowling } from '../games/bowling.js?v=20261231-footer1';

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
        <a class="w-chip" href="#/admin" id="w-admin-link" data-owner-only>📊 <span class="hide-sm">관리자</span></a>
      </div>
      <div class="world-subrow">
        <div class="world-game-chips" id="w-game-chips"></div>
        <div class="world-dokdo-hud" id="w-dokdo-hud" hidden><span>🇰🇷 독도 스탬프</span> <b id="w-stamp">0</b> / 3</div>
        <div class="vmode-bar" id="w-vmode"></div>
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

    <div class="vcmd-dock" id="w-vcmd">
      <div class="vcmd-row">
        <input type="text" class="vcmd-input" id="w-vcmd-input" maxlength="120" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="명령을 입력하거나 🎤로 말하세요">
        <button type="button" class="vcmd-send" id="w-vcmd-send" aria-label="실행">▶</button>
        <button type="button" class="vcmd-mic" id="w-vcmd-mic" aria-label="🎤 말하기" title="🎤 말하기">🎤</button>
      </div>
      <div class="vcmd-chips" id="w-vcmd-chips"></div>
    </div>

    <div class="kbd-pad" id="w-kbdpad" role="group" aria-label="이동 패드">
      <button type="button" class="kp-btn kp-up" data-kdir="up" aria-label="앞으로">▲</button>
      <button type="button" class="kp-btn kp-left" data-kdir="left" aria-label="왼쪽">◀</button>
      <span class="kp-mid" aria-hidden="true">이동</span>
      <button type="button" class="kp-btn kp-right" data-kdir="right" aria-label="오른쪽">▶</button>
      <button type="button" class="kp-btn kp-down" data-kdir="down" aria-label="뒤로">▼</button>
    </div>
    <div class="move-hint" id="w-movehint">방향키 · 터치 패드로 걷고, 마우스·손가락으로 드래그해 시점을 돌려요</div>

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
  // 🔒 관리자 링크는 대표 계정에게만 표시
  const offOwnerGuard = mountOwnerGuard(root);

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
  const player = {
    x: 0, z: 3.2, y: 0, vy: 0, facing: Math.PI, speed: 0,
    sitting: false, seat: null, sitLift: 0, sitGlide: null, rising: false, riseT: 0, riseFrom: 0, faceTarget: null,
  };
  // 카메라 오빗(마우스·손가락 드래그 회전)
  const camOrbit = { yaw: 0, pitch: 0.0 };
  // 모바일 터치 패드(D-pad) 입력
  const pad = { dirs: new Map(), burst: null, burstUntil: 0 };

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
    let px = 0; let py = 0;
    pad.dirs.forEach((v) => { px += v.mx; py += v.mz; });
    if (!px && !py && pad.burst && performance.now() < pad.burstUntil) { px = pad.burst.mx; py = pad.burst.mz; }
    mx += joy.x + px; mz += -joy.y + py;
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

  // =========================================================================
  // 공통 2모드 조작 — [🎤 말로 움직이기 | ⌨️ 자판으로 움직이기] + 정밀 동선
  // =========================================================================
  const vmodeHost = $('#w-vmode');
  const vcmdInput = $('#w-vcmd-input');
  const vcmdSend = $('#w-vcmd-send');
  const vcmdMic = $('#w-vcmd-mic');
  const vcmdChips = $('#w-vcmd-chips');
  const kbdPad = $('#w-kbdpad');

  // 공간별 연속 명령 칩 (한국어 원문 그대로가 js/data/i18n-dict.js 사전 키)
  const SPACE_CHIPS = {
    school: ['일어나서 무대로 가', '벤치에 앉아', '무대로 가서 손 흔들어', '점프해', '게임 부스로 가', '출구로 가'],
    park: ['회전목마로 가서 인사해', '벤치에 앉아', '관람차로 가', '점프해', '게임 부스로 가', '출구로 가'],
    beach: ['모래성 앞으로 가서 인사해', '벤치에 앉아', '파라솔로 가', '점프해', '게임 부스로 가', '출구로 가'],
    kitchen: ['조리대 앞으로 가서 인사해', '스툴에 앉아', '식탁으로 가', '점프해', '게임 부스로 가', '출구로 가'],
    office: ['회의실로 가서 인사해', '의자에 앉아', '책상으로 가', '점프해', '게임 부스로 가', '출구로 가'],
    dokdo: ['비석 앞으로 걸어가서 인사해', '벤치에 앉아', '무대로 가서 손 흔들어', '점프해', '골든벨로 가', '출구로 가'],
    dokdovenue: ['무대로 가서 손 흔들어', '벤치에 앉아', '포토존으로 가', '홍보관으로 가', '점프해', '출구로 가'],
  };
  function renderVcmdChips() {
    const list = SPACE_CHIPS[currentSpace] || SPACE_CHIPS.school;
    vcmdChips.innerHTML = list.map((cmd) => `<button type="button" class="vcmd-chip" data-cmd="${esc(cmd)}">${esc(cmd)}</button>`).join('');
    try { applyI18n(vcmdChips); } catch (_) {}
  }
  vcmdChips.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('.vcmd-chip') : null;
    if (!b) return;
    vcmdInput.value = b.dataset.cmd || '';
    submitVcmd(b.dataset.cmd || '');
  });

  // ---------------- 정밀 이동: 등록 지점 좌표 · 연속 행동 체인 (action-queue.js) ----------------
  let motion = null;
  let motionResolve = null;

  function ctxPoints() {
    if (!world) return { seats: [], landmarks: [], portals: [], exit: null, player: { x: player.x, z: player.z } };
    return { seats: world.seats || [], landmarks: world.landmarks || [], portals: world.portals || [], exit: world.exit || null, player: { x: player.x, z: player.z } };
  }
  function lerpAngle(a, b, k) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }
  function finishMotion(ok) {
    const fn = motionResolve; motionResolve = null; motion = null;
    if (fn) fn(ok);
  }
  function cancelMotion() {
    if (motion || motionResolve) { motion = null; const fn = motionResolve; motionResolve = null; if (fn) fn(false); }
  }
  // 🧭 명령이 실패했을 때 조용히 무시하지 않고 보여 주는 “지원 명령” 안내 (text/voice 공통)
  const CMD_GUIDE = '지원 명령: 앞으로 · 뒤로 · 왼쪽 · 오른쪽 (go forward, back, left, right) · 점프 · 손 흔들어 · 인사 · 앉아 · 일어나 · “무대로 가”';
  const DIR_LABEL = { forward: '⬆️ 앞으로 가요', back: '⬇️ 뒤로 가요', left: '⬅️ 왼쪽으로 가요', right: '➡️ 오른쪽으로 가요' };
  function cmdHelpToast() {
    toast(t('무슨 명령인지 모르겠어요. 예) “벤치에 앉아”, “무대로 가”, “손 흔들어”') + ' ' + t(CMD_GUIDE), 'err');
  }
  function walkToPoint(tx, tz, { speed = 4.6, faceYaw = null, onArrive = null } = {}) {
    cancelMotion();
    player.faceTarget = null;
    return new Promise((resolve) => {
      const dist0 = Math.hypot(tx - player.x, tz - player.z);
      // 막힘/시간 초과 안전장치(2026-12-21 muse1): 벽에 막혀 영원히 멈춤 상태로 남지 않도록
      motion = { tx, tz, speed, faceYaw, onArrive, avoidT: 0, avoidSign: 0, stuckT: 0, stuckAcc: 0, elapsed: 0, maxDur: Math.max(1.9, dist0 / Math.max(0.5, speed) * 2.6 + 1.2) };
      motionResolve = resolve;
    });
  }
  function startStandUp() {
    if (!player.sitting) return false;
    player.sitting = false; player.seat = null;
    player.rising = true; player.riseT = 0; player.riseFrom = player.y;
    return true;
  }

  const queue = createActionQueue({ onCancel: cancelMotion });
  // 프레임 속도와 무관하게 상태(착석 글라이드·일어서기·점프 착지)가 끝날 때까지 기다리는 헬퍼
  function waitFor(cond, ctx, timeoutMs = 3200) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        if (ctx.cancelled()) return resolve(false);
        if (cond() || performance.now() - t0 > timeoutMs) return resolve(true);
        setTimeout(tick, 50);
      };
      tick();
    });
  }

  async function sitDownAt(seat, ctx) {
    if (!seat) { toast(t('여기에는 앉을 자리가 없어요.'), 'err'); return false; }
    if (player.sitting) { startStandUp(); await waitFor(() => !player.rising, ctx); if (ctx.cancelled()) return false; }
    // 1) 좌석 앞·뒤의 자유 지점까지 정확히 걷기
    const ax = seat.approach ? seat.approach.x : seat.x; const az = seat.approach ? seat.approach.z : seat.z;
    const ok = await walkToPoint(ax, az, { speed: 4.4, faceYaw: seat.rotY });
    if (ctx.cancelled()) return false;
    if (!ok) { toast(t('자리로 가는 길이 막혀 있어요! 다른 방향으로 가 보세요.') + ' ' + t(CMD_GUIDE), 'err'); return false; }
    // 2) 좌판 윗면 높이 y에 정확히 착석 (0.3초 동안 미끄러지듯 앉음)
    player.sitGlide = {
      fromX: player.x, fromZ: player.z, fromY: player.y, fromRot: player.facing,
      toX: seat.x, toZ: seat.z, toY: seat.y, toRot: seat.rotY == null ? player.facing : seat.rotY, t: 0, dur: 0.3,
    };
    player.sitting = true; player.seat = seat; player.speed = 0; player.faceTarget = null;
    toast(`🪑 ${t('앉았어요!')}`, 'ok');
    await waitFor(() => !player.sitGlide, ctx, 2400);
    return true;
  }

  async function runCommand(cmd, ctx) {
    if (ctx.cancelled()) return;
    if (cmd.type === 'stand') {
      if (player.sitting) { startStandUp(); toast(`🧍 ${t('일어섰어요!')}`, 'ok'); await waitFor(() => !player.rising, ctx, 2000); }
      else { playerAvatar.play('stand'); toast(t('이미 서 있어요.')); await ctx.sleep(260); }
      return;
    }
    if (cmd.type === 'sit') {
      const seats = world.seats || [];
      const seat = cmd.target || seats.slice().sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
      await sitDownAt(seat, ctx);
      return;
    }
    if (cmd.type === 'jump') {
      if (player.sitting) { startStandUp(); await waitFor(() => !player.rising, ctx); if (ctx.cancelled()) return; }
      if (player.y <= 0.001 && !player.rising) { player.vy = 8.2; jumpQueued = false; toast(`🦘 ${t('점프!')}`, 'ok'); }
      await waitFor(() => player.y <= 0.001 && player.vy <= 0 && !player.rising, ctx, 2200);
      return;
    }
    if (cmd.type === 'wave') {
      playerAvatar.play('wave'); toast(`👋 ${t('손을 흔들어요!')}`, 'ok'); await ctx.sleep(520);
      return;
    }
    if (cmd.type === 'greet') {
      playerAvatar.play('bow'); toast(`🙇 ${t('인사해요!')}`, 'ok'); await ctx.sleep(620);
      return;
    }
    if (cmd.type === 'stop') {
      cancelMotion();
      toast(`⏹️ ${t('멈췄어요')}`, 'ok');
      await ctx.sleep(80);
      return;
    }
    if (cmd.type === 'dir') {
      if (player.sitting) { startStandUp(); await waitFor(() => !player.rising, ctx); if (ctx.cancelled()) return; }
      const yaw = camOrbit.yaw;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const v = cmd.dir === 'left' ? { x: -rx, z: -rz }
        : cmd.dir === 'right' ? { x: rx, z: rz }
        : cmd.dir === 'back' ? { x: -fx, z: -fz } : { x: fx, z: fz };
      const dist = 2.4;
      // 이동 시작 피드백 — 예전에는 성공해도 아무 말이 없어 “무반응”처럼 보였습니다
      toast(t(DIR_LABEL[cmd.dir] || '⬆️ 앞으로 가요'), 'ok', 1200);
      const ok = await walkToPoint(player.x + v.x * dist, player.z + v.z * dist, { speed: 4.6 });
      if (ctx.cancelled()) return;
      if (!ok) { toast(t('앞이 막혀 있어요! 다른 방향으로 가거나 “무대로 가”처럼 목적지를 말해 보세요.') + ' ' + t(CMD_GUIDE), 'err', 3600); return; }
      await ctx.sleep(90);
      return;
    }
    if (cmd.type === 'go' && cmd.target) {
      const tg = cmd.target;
      if (player.sitting) { startStandUp(); await waitFor(() => !player.rising, ctx); if (ctx.cancelled()) return; }
      const tx = tg.standX != null ? tg.standX : (tg.x != null ? tg.x : player.x);
      const tz = tg.standZ != null ? tg.standZ : (tg.z != null ? tg.z : player.z);
      const ok = await walkToPoint(tx, tz, { speed: 4.6, faceYaw: tg.faceYaw != null ? tg.faceYaw : null });
      if (ctx.cancelled()) return;
      if (!ok) { toast(t('가는 길이 막혀 있어요! 다른 방향으로 돌아가 보세요.') + ' ' + t(CMD_GUIDE), 'err', 3600); return; }
      const label = tg.label ? t(tg.label) : '';
      toast(`📍 ${t('도착!')}${label ? ` · ${label}` : ''}`, 'ok');
      await ctx.sleep(120);
      return;
    }
    cmdHelpToast();
  }

  function handleCommand(raw) {
    const text = String(raw || '').trim();
    if (!text) return [];
    const cmds = parseCommandChain(text, ctxPoints());
    if (!cmds.length) { cmdHelpToast(); return []; }
    const steps = cmds.map((cmd) => ({ label: cmd.text || text, run: (ctx) => runCommand(cmd, ctx) }));
    queue.run(steps);
    return cmds;
  }
  function submitVcmd(text) {
    const txt = String(text || '').trim();
    if (!txt) { try { vcmdInput.focus(); } catch (_) {} return; }
    try { sfx.tap(); } catch (_) {}
    try { vcmdInput.blur(); } catch (_) {} // 입력 후 바로 자판 이동이 되도록 포커스 해제
    handleCommand(txt);
  }

  // ---------------- 음성 입력 (SpeechRecognition) ----------------
  let recog = null; let listening = false;
  function setMicUI() {
    if (!vcmdMic) return;
    vcmdMic.classList.toggle('listening', listening);
    vcmdMic.textContent = listening ? '🎙️' : '🎤';
  }
  function stopListenUI() { listening = false; setMicUI(); if (playerAvatar.animName === 'listen') playerAvatar.play('idle'); }
  function toggleVoice() {
    if (listening) { try { recog && recog.stop(); } catch (_) {} stopListenUI(); return; }
    if (!speechSupported()) { toast(t('이 브라우저는 음성 인식을 지원하지 않아요. 아래 명령 칩을 눌러 주세요!'), 'err'); return; }
    recog = createRecognizer({
      lang: SPEECH_LANG[getLang()] || 'ko-KR',
      onStart: () => { listening = true; setMicUI(); playerAvatar.play('listen'); },
      onResult: (text) => {
        if (!text) { toast(t('말을 못 들었어요. 다시 한 번 말해 주세요.')); return; }
        vcmdInput.value = text;
        submitVcmd(text);
      },
      onError: (err) => { stopListenUI(); if (err === 'not-allowed' || err === 'service-not-allowed') toast(t('마이크를 쓸 수 없어요. 아래 명령 칩을 눌러 주세요!'), 'err'); else if (err === 'no-speech') toast(t('말을 못 들었어요. 다시 한 번 말해 주세요.')); },
      onEnd: () => stopListenUI(),
    });
    if (!recog) { toast(t('이 브라우저는 음성 인식을 지원하지 않아요. 아래 명령 칩을 눌러 주세요!'), 'err'); return; }
    try { recog.start(); } catch (_) { toast(t('마이크를 쓸 수 없어요. 아래 명령 칩을 눌러 주세요!'), 'err'); }
  }
  vcmdSend.addEventListener('click', () => submitVcmd(vcmdInput.value));
  vcmdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitVcmd(vcmdInput.value); } });
  vcmdMic.addEventListener('click', toggleVoice);

  // ---------------- 2모드 토글 (localStorage 저장) ----------------
  const vmode = mountModeToggle(vmodeHost, {
    voiceLabel: '🎤 말로 움직이기', keyLabel: '⌨️ 자판으로 움직이기',
    onChange: (m) => { try { vcmdInput.blur(); } catch (_) {} if (m === 'voice') { try { vcmdInput.focus({ preventScroll: true }); } catch (_) {} } },
  });

  // ---------------- 마우스 · 손가락 드래그로 시점 회전 ----------------
  let drag = null; let dragMoved = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (activeGame || isQuizOpen() || isModalOpen()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: camOrbit.yaw, pitch: camOrbit.pitch };
    dragMoved = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) dragMoved = true;
    if (!dragMoved) return;
    camOrbit.yaw = drag.yaw - dx * 0.007;
    camOrbit.pitch = Math.max(-0.28, Math.min(0.72, drag.pitch + dy * 0.0035));
  });
  const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ---------------- 모바일 터치 패드(D-pad) — 자판 모드 강조 ----------------
  const PAD_DIRS = { up: { mx: 0, mz: 1 }, down: { mx: 0, mz: -1 }, left: { mx: -1, mz: 0 }, right: { mx: 1, mz: 0 } };
  kbdPad.querySelectorAll('.kp-btn').forEach((b) => {
    const dir = PAD_DIRS[b.dataset.kdir]; if (!dir) return;
    const press = (e) => {
      e.preventDefault();
      pad.dirs.set(b, dir); pad.burst = dir; pad.burstUntil = performance.now() + 200;
      try { b.setPointerCapture && b.setPointerCapture(e.pointerId); } catch (_) {}
    };
    const release = () => { pad.dirs.delete(b); };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('pointerleave', release);
  });

  // ---------------- 월드 로딩/전환 ----------------
  function loadWorld(spaceId) {
    try { queue.cancel(); } catch (_) {}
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
    player.x = world.spawn.x; player.z = world.spawn.z; player.y = 0; player.vy = 0; player.facing = world.spawn.ry; player.speed = 0;
    player.sitting = false; player.seat = null; player.sitLift = 0; player.sitGlide = null; player.rising = false; player.faceTarget = null;
    camOrbit.yaw = 0; camOrbit.pitch = 0;
    renderVcmdChips();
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
    if (activeGame) { toast(t('게임을 나간 뒤에 공간을 옮길 수 있어요'), 'err'); return; }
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
      const qs = quizSummary({ asked: res.asked, correct: res.correct });
      toast(`📝 ${qs.correct} / ${qs.total} ${t('정답')} · 오답 ${qs.wrong}개 (${qs.accuracy}%) · ${t('수고했어요!')}`, 'ok');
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
      isPaused: () => isQuizOpen() || tutorial.isTutorialOpen(),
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
    // 🎮 이 게임을 처음 하는 사람에게만 — ▶ 게임 시작(게이트·카운트다운)이 닫힌 뒤 튜토리얼을 1번 자동 표시
    //    (튜토리얼이 열려 있는 동안에는 paused / ctx.isPaused() 가 true → 게임 타이머·달리기가 멈춰 있다)
    try {
      tutorial.setTutorialCurrentKey(gameId);
      tutorial.maybeAutoShowTutorial(gameId, {
        delay: 200,
        ready: () => { const gate = root.querySelector('.game-gate'); return !gate || gate.hidden; },
      });
    } catch (_) {}
  }

  function cleanupGame() {
    if (!activeGame) return;
    try { tutorial.closeTutorial(); tutorial.setTutorialCurrentKey('world'); } catch (_) {}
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
    updateCamera(0, true);
  }

  function finishGame(result) {
    if (!activeGame || gameFinished) return;
    gameFinished = true;
    // 👥 관제탑 「실제 사람 실시간 활동」 — 미니게임 한 판을 마쳤을 때 완주 1건(화면당 세션 1번 · QA·로봇 제외)
    try { trackLiveActivity('game_complete'); } catch (_) {}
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
    const qsum = quizSummary({ asked: quizAgg.asked, correct: quizAgg.correct });
    const acc = qsum.accuracy;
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
          <div class="res-card res-learn"><span>학습 점수</span><b>+${qsum.correct * 10}</b><small data-testid="result-learn-detail">정답 ${qsum.correct} / ${qsum.total} (${qsum.accuracy}%) · 오답 ${qsum.wrong}개</small></div>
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
    toast(t('게임을 나왔어요'), 'ok');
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
      toast(`🇰🇷 ${t('독도 스탬프 획득!')} (${stamps} / 3)`, 'ok');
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
    if (dragMoved) { dragMoved = false; return; }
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
      <div class="invite-code"><span>방 코드</span> <b>${esc(room.code)}</b></div>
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
      <label class="av-name-label"><span>이름</span> <input type="text" id="av-name" maxlength="12" value="${esc(cur.name)}"></label>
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

  function updateCamera(dt, instant = false) {
    const cam = stage.camera;
    const horiz = 8.8 * Math.cos(camOrbit.pitch * 0.75);
    const tx = player.x + Math.sin(camOrbit.yaw) * horiz;
    const ty = 5.7 + camOrbit.pitch * 4.4;
    const tz = player.z + Math.cos(camOrbit.yaw) * horiz;
    const k = instant ? 1 : Math.min(1, dt * 4.5);
    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    cam.lookAt(player.x, 1.5, player.z);
  }

  function updateWorld(dt, t) {
    paused = isQuizOpen() || isModalOpen() || document.hidden || tutorial.isTutorialOpen();
    const raw = paused ? { mx: 0, mz: 0 } : getWorldMove();
    const inputMoving = Math.hypot(raw.mx, raw.mz) > 0.08;
    // 사람 손(방향키·조이스틱·터치 패드)이 들어오면 진행 중인 자동 명령 체인은 즉시 취소
    if (inputMoving && (motion || queue.busy)) { try { queue.cancel(); } catch (_) {} }
    // 카메라(드래그로 돌려놓은 시점) 기준으로 이동 방향 변환
    const cs = Math.cos(camOrbit.yaw); const ss = Math.sin(camOrbit.yaw);
    const wx = raw.mx * cs - raw.mz * ss;
    const wz = -raw.mx * ss - raw.mz * cs;
    const SPEED = 6.6;

    if (motion && !paused) {
      // 등록 지점 좌표로 정밀하게 걷기 (도착하면 faceYaw 로 정면 회전)
      motion.elapsed += dt;
      const dx = motion.tx - player.x; const dz = motion.tz - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.14) {
        if (motion.faceYaw != null) player.faceTarget = motion.faceYaw;
        player.speed = 0;
        const cb = motion.onArrive; finishMotion(true);
        if (cb) { try { cb(); } catch (_) {} }
      } else {
        let dirX = dx / dist; let dirZ = dz / dist;
        // 막히면 살짝 옆으로 비켜서 장애물을 돌아갑니다
        if (motion.avoidT > 0) {
          motion.avoidT -= dt;
          const a = motion.avoidSign * 0.85; const c = Math.cos(a); const s = Math.sin(a);
          const ax = dirX * c - dirZ * s; const az = dirX * s + dirZ * c; dirX = ax; dirZ = az;
        }
        const step = Math.min(dist, motion.speed * dt);
        let nx = player.x + dirX * step; let nz = player.z + dirZ * step;
        const res = resolveCollisions(nx, nz);
        const b = world.bounds;
        nx = Math.max(b.minX, Math.min(b.maxX, res.x));
        nz = Math.max(b.minZ, Math.min(b.maxZ, res.z));
        const movedLen = Math.hypot(nx - player.x, nz - player.z);
        if (movedLen < step * 0.4) {
          motion.stuckT += dt;
          motion.stuckAcc = (motion.stuckAcc || 0) + dt;
          if (motion.stuckT > 0.16 && motion.avoidT <= 0) {
            motion.avoidT = 0.55; motion.stuckT = 0;
            if (!motion.avoidSign) motion.avoidSign = (player.x * dirZ - player.z * dirX) > 0 ? 1 : -1;
          }
        } else {
          motion.stuckT = Math.max(0, motion.stuckT - dt * 0.5);
          motion.stuckAcc = Math.max(0, (motion.stuckAcc || 0) - dt * 0.5);
        }
        player.x = nx; player.z = nz;
        player.facing = lerpAngle(player.facing, Math.atan2(dirX, dirZ), Math.min(1, dt * 10));
        player.speed = motion.speed;
        // 2026-12-21 muse1: 벽·경계에 막혀 0.9초 이상 꼼짝 못 하면 실패로 끝내고 안내 메시지를 띄웁니다
        if ((motion.stuckAcc || 0) > 0.9 || motion.elapsed > motion.maxDur) {
          player.speed = 0;
          finishMotion(false);
        }
      }
    } else if (inputMoving && !paused) {
      player.faceTarget = null;
      if (player.sitting) startStandUp();
      let nx = player.x + wx * SPEED * dt;
      let nz = player.z + wz * SPEED * dt;
      const res = resolveCollisions(nx, nz);
      nx = res.x; nz = res.z;
      const b = world.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx));
      nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      player.x = nx; player.z = nz;
      player.facing = lerpAngle(player.facing, Math.atan2(wx, wz), Math.min(1, dt * 12));
      player.speed = SPEED;
    } else {
      player.speed = 0;
    }

    // 앉기(착석 글라이드) · 앉은 자세 유지 · 일어서기 · 점프
    if (player.sitGlide) {
      const g = player.sitGlide; g.t += dt;
      const k = Math.min(1, g.t / g.dur); const e = k * k * (3 - 2 * k);
      player.x = g.fromX + (g.toX - g.fromX) * e;
      player.z = g.fromZ + (g.toZ - g.fromZ) * e;
      player.y = g.fromY + (g.toY - g.fromY) * e;
      player.facing = lerpAngle(g.fromRot, g.toRot, e);
      player.sitLift = 0.58 * e; player.speed = 0;
      if (k >= 1) { player.sitGlide = null; player.x = g.toX; player.z = g.toZ; player.y = g.toY; player.sitLift = 0.58; player.facing = g.toRot; }
      jumpQueued = false;
    } else if (player.sitting) {
      player.y = player.seat ? player.seat.y : player.y;
      player.sitLift = 0.58; player.vy = 0; player.speed = 0;
      jumpQueued = false;
    } else if (player.rising) {
      player.riseT += dt; const k = Math.min(1, player.riseT / 0.34); const e = k * k * (3 - 2 * k);
      player.y = player.riseFrom * (1 - e); player.sitLift = 0.58 * (1 - e); player.vy = 0;
      jumpQueued = false;
      if (k >= 1) { player.rising = false; player.y = 0; player.sitLift = 0; }
    } else {
      player.sitLift = 0;
      if (jumpQueued && !paused && player.y <= 0.001) { player.vy = 8.2; }
      jumpQueued = false;
      if (player.y > 0 || player.vy > 0) {
        player.vy -= 21 * dt; player.y += player.vy * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; }
      }
    }

    // 도착 후 바라볼 방향으로 부드럽게 회전 (손이 움직이면 해제)
    if (!motion && !inputMoving && player.faceTarget != null && !player.sitting && !player.sitGlide) {
      player.facing = lerpAngle(player.facing, player.faceTarget, Math.min(1, dt * 9));
      if (Math.abs(lerpAngle(player.facing, player.faceTarget, 1) - player.facing) < 0.02) { player.facing = player.faceTarget; player.faceTarget = null; }
    }

    playerAvatar.group.position.set(player.x, player.y, player.z);
    playerAvatar.group.rotation.y = player.facing;
    const seatedPose = player.sitting || !!player.sitGlide;
    playerAvatar.update(dt, {
      speed: player.speed, grounded: player.rising || (player.y <= 0.001 && !seatedPose), t,
      sitting: seatedPose, sitLift: player.sitLift,
    });
    world.update(dt, t);

    // 카메라 (드래그로 돌린 시점 반영)
    updateCamera(dt);

    // 프롬프트
    const near = paused ? nearTarget : findNear();
    if (!paused) {
      if ((near && (!nearTarget || near.id !== nearTarget.id)) || (!near && nearTarget)) {
        nearTarget = near;
        if (near) {
          promptEl.hidden = false;
          promptEl.style.setProperty('--pc', near.color || '#4f7cff');
          promptEl.innerHTML = `<span class="prompt-emoji">${near.type === 'special' ? '🎓' : '▶'}</span> <b>${esc(t(near.label))}</b> <span>${t('시작하기')}</span> <small><span>${t('다가와서 누르거나')}</span> <kbd>E</kbd> / <span>${t('클릭')}</span></small>`;
        } else promptEl.hidden = true;
      }
    }
  }

  // ---------------- 메인 루프 ----------------
  stage.addUpdate((dt, t) => {
    if (disposed) return;
    if (activeGame) {
      try { activeGame.update(dt, t, isQuizOpen() || tutorial.isTutorialOpen()); } catch (e) { console.error(e); }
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
      camera: { fov: Math.round(stage.camera.fov), aspect: +stage.camera.aspect.toFixed(2), yaw: +camOrbit.yaw.toFixed(3), pitch: +camOrbit.pitch.toFixed(3) },
      facing: +player.facing.toFixed(2), near: nearTarget ? { type: nearTarget.type, id: nearTarget.id } : null,
      activeGame: activeGame ? activeGame.id : null, gameState: activeGame ? activeGame.state : null, gameFinished,
      quiz: getQuizState(), stamps, paused,
      mode: getControlMode(), sitting: !!player.sitting, seat: player.seat ? { id: player.seat.id, y: player.seat.y } : null,
      anim: playerAvatar.animName, queueBusy: !!queue.busy, queueLabel: queue.label || '',
      seats: world?.seats || [], landmarks: world?.landmarks || [], portals: world?.portals || [], exit: world?.exit || null,
      booths: (world?.booths || []).map((b) => ({ gameId: b.gameId, x: b.x, z: b.z })),
      specials: world?.specials || [],
    }),
    worldActions: {
      startGame: (id) => startGame(id),
      switchSpace: (id) => switchSpace(id),
      teleport: (x, z) => { player.x = x; player.z = z; },
      interact: () => interact(),
      command: (text) => handleCommand(text),
      parse: (text) => parseCommandChain(text, ctxPoints()),
      stand: () => startStandUp(),
      setMode: (m) => vmode.set(m),
    },
  });

  return () => {
    disposed = true;
    try { offOwnerGuard(); } catch (_) {}
    quizOnlySeq += 1;
    clearQuizOnlyTimer();
    try { queue.cancel(); } catch (_) {}
    try { recog && recog.stop(); } catch (_) {}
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
