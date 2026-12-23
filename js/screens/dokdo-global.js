// PLAY ON 3D — 독도는 한글땅 (의왕시 × 의왕시 독도사랑회)
// "당신은 어디서 출발하시겠습니까?" (인천공항 ✈️ · 제주도 🍊 · 부산 🌊)
//   → 3개 구간: 이동 수단 → 관광지 → 미니게임(계단 오르기 · 방탈출 · 박 터뜨리기 · 장애물 · 달리기 · 계주) → 한국 상식 3문제 → [나가기 · 다음 관광지로] → …
//   → 울릉도 → 독도 최종 행사장(3D: 메인 무대 + LED, 로고 자리, 집결 광장, 홍보관, 포토존, 인증서 발급소)
import { THREE, createStage } from '../three/engine.js?v=20261224-unified-room1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261224-unified-room1';
import { buildWorld } from '../three/worlds.js?v=20261224-unified-room1';
import { createAvatar } from '../three/avatar.js?v=20261224-unified-room1';
import { DOKDO_COURSES, COURSE_MAP, COUNTRIES, DOKDO_FACTS, LICENSE_INFO, DOKDO_ROOM_CODE } from '../data/dokdo-global.js?v=20261224-unified-room1';
import { BUILTIN_QUESTIONS, PLACE_LABEL } from '../data/questions.js?v=20261224-unified-room1';
import { GAME_MAP } from '../data/games.js?v=20261224-unified-room1';
import {
  getProfile, getLogos, saveLogo, clearLogo, getDokdoPlayer, startDokdoCourse, recordDokdoMission,
  courseComplete, recordDokdoArrival, issueDokdoCertificate, recordGame, recordSession, recordVisit, getDokdoStats, getCustomQuestions,
} from '../core/store.js?v=20261224-unified-room1';
import { openQuiz, isQuizOpen, getQuizState, cancelQuiz } from '../core/quiz-engine.js?v=20261224-unified-room1';
import { toast, esc, openModal, closeModal, isModalOpen, fmtDate } from '../core/ui.js?v=20261224-unified-room1';
import { computeStars, saveBest, diffLabel, DIFF_EMOJI } from '../core/stars.js?v=20261224-unified-room1';
import { soundBtnHtml, bindSoundBtn, unlockAudio, sfx } from '../core/sfx.js?v=20261224-unified-room1';
import { drawTaegeukgi } from '../core/flags.js?v=20261224-unified-room1';
import { createRun100 } from '../games/run100.js?v=20261224-unified-room1';
import { createHurdle } from '../games/hurdle.js?v=20261224-unified-room1';
import { createRelay } from '../games/relay.js?v=20261224-unified-room1';
import { createGourd } from '../games/gourd.js?v=20261224-unified-room1';
import { createEscape } from '../games/escape.js?v=20261224-unified-room1';
import { createCooking } from '../games/cooking.js?v=20261224-unified-room1';
import { createConvenience } from '../games/convenience.js?v=20261224-unified-room1';
import { createBasketball } from '../games/basketball.js?v=20261224-unified-room1';
import { createSoccer } from '../games/soccer.js?v=20261224-unified-room1';
import { createSwimming } from '../games/swimming.js?v=20261224-unified-room1';
import { createBowling } from '../games/bowling.js?v=20261224-unified-room1';
import { createClimb } from '../games/climb.js?v=20261224-unified-room1';
import { buildTravelScene } from '../three/landmarks.js?v=20261224-unified-room1';
import { buildIcnTerminal } from '../three/icn-escape.js?v=20261224-unified-room1';
import { ICN_DOORS, ICN_ZONES } from '../data/icn-escape.js?v=20261224-unified-room1';
import { buildNamsanTower } from '../three/namsan-escape.js?v=20261224-unified-room1';
import { NAMSAN_DOORS, NAMSAN_ZONES, NAMSAN_PORTAL } from '../data/namsan-escape.js?v=20261224-unified-room1';
import { buildDokdoStage } from '../three/dokdo-stage.js?v=20261224-unified-room1';
import { DOKDO_STAGE_ZONES, DOKDO_STAGE_QUESTIONS, DOKDO_STAGE_SPOTS } from '../data/dokdo-stage.js?v=20261224-unified-room1';
import { t, tf, getLang } from '../core/i18n.js?v=20261224-unified-room1';
import { makePlayState, publishDokdoState } from '../core/dokdo-broadcast.js?v=20261224-unified-room1';

const GAME_FACTORY = { run100: createRun100, hurdle: createHurdle, relay: createRelay, gourd: createGourd, escape: createEscape, climb: createClimb, cooking: createCooking, convenience: createConvenience, basketball: createBasketball, soccer: createSoccer, swimming: createSwimming, bowling: createBowling };
const countryOf = (code) => COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];

// 관광지별 한국 상식 문제 은행 (해당 지역 문제 우선 + 내가 올린 문제)
function bankForPlace(place) {
  const custom = getCustomQuestions();
  const placed = place ? BUILTIN_QUESTIONS.filter((q) => q.place === place) : [];
  if (placed.length >= 3) return [...placed, ...custom];
  return [...BUILTIN_QUESTIONS, ...custom];
}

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
  return `<div class="logo-slot"><div class="logo-ph"><b>${title} 로고 자리</b></div><button type="button" class="logo-btn" data-logo-upload="${key}">📤 로고 올리기</button></div>`;
}

// 캔버스에 태극기 + 글자를 나란히 그리기 (인증서 · 기념사진)
function fillTextWithFlag(ctx, text, cx, y, font, color, flagSize) {
  ctx.save();
  ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const tw = ctx.measureText(text).width;
  const gap = flagSize * 0.35;
  const total = flagSize * 1.5 + gap + tw;
  const x0 = cx - total / 2;
  drawTaegeukgi(ctx, x0 + (flagSize * 1.5) / 2, y - flagSize * 0.28, flagSize * 1.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x0 + flagSize * 1.5 + gap, y);
  ctx.restore();
}

export function mountDokdoGlobal(root, app) {
  const profile0 = getProfile();
  let name = profile0.name || '명예 탐험가';
  let country = 'KR';
  let mode = 'select'; // select | course | play | travel | venue
  let departOpen = false;
  let currentCourse = null;
  let currentMission = null;
  let game = null; let quizAgg = { asked: 0, correct: 0 }; let gameFinished = false; let gameStartedAt = 0;
  let stage = null; let venueWorld = null; let venueAvatar = null; let travelWorld = null; let travelActive = false;
  const venuePos = { x: 0, z: 9.6, y: 0, vy: 0, facing: Math.PI, speed: 0 };
  let venueNear = null;
  let venueReturn = 'select';
  let disposed = false;
  let loopRegistered = false;
  let venuePaused = false;
  let travelTimer = 0;
  let logoTarget = null; // 파일 업로드 대상 key
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false };
  let jumpQueued = false;
  // ✈️ 인천공항 터미널 실내 3D 방탈출 상태
  let termWorld = null; let termAvatar = null; let termActive = false;
  const termPos = { x: 0, z: 3.6, y: 0, vy: 0, facing: Math.PI, speed: 0 };
  let termDoorIdx = 0; // 다음에 열 문 (0~4), 5면 문 5개 모두 통과 → 포털
  const termOpened = [false, false, false, false, false];
  let termNear = null; // { kind: 'door', idx } | { kind: 'portal' }
  let termEnvSaved = null;
  let termQuizBusy = false;
  let termTicks = 0;
  let termStartedAt = 0; let termBeat = null; // 📺 16:9 중계 상태(1호) 시작 시각 · 1초 heartbeat
  // 🗼 남산타워 전망대 실내 미로형 3D 방탈출(2호) 상태
  let namWorld = null; let namAvatar = null; let namActive = false;
  const namPos = { x: 0, z: 3.6, y: 0, vy: 0, facing: Math.PI, speed: 0 };
  let namDoorIdx = 0; // 다음에 열 문 (0~4), 5면 문 5개 모두 통과 → 경복궁 포털
  const namOpened = [false, false, false, false, false];
  let namNear = null; // { kind: 'door', idx } | { kind: 'portal' }
  let namEnvSaved = null;
  let namQuizBusy = false;
  let namTicks = 0;
  let namOverview = false;
  let namStartedAt = 0; let namBeat = null; // 📺 16:9 중계 상태(2호)
  // 🎪 독도는 한글땅 5호(본선) — 독도 앞마당 메인 무대 광장 3D 상태
  let stgWorld = null; let stgAvatar = null; let stgActive = false;
  const stgPos = { x: 0, z: 10.5, y: 0, vy: 0, facing: Math.PI, speed: 0 };
  let stgSpotIdx = 0; // 다음에 풀 문제 포인트 (0~4), 5면 본선 5문항 완주 → 노을 피날레
  const stgOpened = [false, false, false, false, false];
  let stgNear = null; // { kind: 'quiz', idx }
  let stgEnvSaved = null;
  let stgQuizBusy = false;
  let stgTicks = 0;
  let stgStartedAt = 0; let stgBeat = null; // 📺 16:9 중계 상태(본선 무대 광장)

  root.innerHTML = `
  <div class="dg notranslate" translate="no" data-mode="select">
    <canvas id="dg-canvas" aria-label="독도는 한글땅 3D"></canvas>

    <!-- 일반 스크롤 화면 (출발지 선택 · 코스 지도) -->
    <div class="dg-scroll" id="dg-scroll">
      <header class="nav dg-nav">
        <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
        <div class="dg-nav-title"><span class="dg-nav-flag">🇰🇷</span> <span>독도는 한글땅</span> <small>의왕시 × 의왕시 독도사랑회</small></div>
        <div class="dg-nav-links">
          <button type="button" class="nav-link" id="dg-license-btn">📜 라이선스 · 출처</button>
          <a class="nav-link" href="#/rentals">🏢 대여 공간</a>
          <a class="nav-link" href="#/admin?tab=dokdo" data-owner-only>📊 관리자</a>
          <a class="nav-cta nav-cta-ghost" href="#/">홈으로</a>
          <span class="install-slot" data-install-slot></span>
          <span class="lang-slot" data-lang-slot></span>
        </div>
      </header>

      <section id="dg-select" class="dg-page">
        <!-- 첫 화면(Above the fold): "독도까지 어디로 가실 건가요?" → 3개 출발 카드 (누르면 바로 그 코스 출발!) -->
        <div class="dg-pick" id="dg-pick">
          <span class="dg-pick-badge">🇰🇷 독도는 한글땅 · 예선 코스 선택</span>
          <h1 class="dg-pick-title">독도까지 어디로 가실 건가요?</h1>
          <p class="dg-pick-sub">출발지를 고르면 각 코스로 출발해요 · 마지막엔 울릉도 거쳐 독도 최종 행사장!</p>
          <div class="dg-pick-grid" id="dg-pick-grid"></div>
          <button type="button" class="dg-stage-direct" id="dg-stage-direct">
            <span class="dgsd-flag" aria-hidden="true">🇰🇷</span>
            <span class="dgsd-copy"><b>독도 메인 무대 광장 바로 가기</b><small>실사 독도 앞마당 · 본선 5문항 · 낮/노을 무대</small></span>
            <span class="dgsd-go">입장 →</span>
          </button>
        </div>

        <!-- 부가 영역(의왕시 · 독도사랑회 로고 자리)은 출발 선택 3카드 아래로 — 삭제하지 않고 보존 -->
        <div class="dg-logo-row dg-logo-row-below" id="dg-logo-row-select"></div>

        <div class="dg-enter-card" id="dg-enter-card">
          <div class="dg-enter-fields">
            <label><span>🙋 참가자 이름</span> <input type="text" id="dg-name" maxlength="16" value="${esc(name)}" placeholder="이름을 적어 주세요"></label>
            <label><span>🌍 나라 선택</span> <select id="dg-country">${COUNTRIES.map((c) => `<option value="${c.code}" ${c.code === 'KR' ? 'selected' : ''}>${esc(c.name)} (${c.code})</option>`).join('')}</select></label>
          </div>
          <div class="dg-enter-note">✍️ 이름과 나라는 <b>명예 방문 인증서</b>와 체험 기록에 쓰여요!</div>
        </div>

        <div class="dg-hero dg-hero-below">
          <div class="dg-hero-copy">
            <div class="tag-row"><span class="tag tag-red">대표 특별 공간</span><span class="tag tag-yellow">의왕시 × 의왕시 독도사랑회</span></div>
            <h2 class="dg-hero-h2">🇰🇷 독도는 한글땅</h2>
            <p>인천공항 · 제주도 · 부산, <b>당신이 출발하는 곳</b>에서 여행이 시작돼요. 전철을 타고 남산타워에 오르고, 경복궁·성산일출봉·해운대를 거쳐 울릉도, 그리고 <b>독도 최종 행사장</b>에서 명예 방문 인증서를 받아요!</p>
          </div>
          <div class="dg-hero-route">
            <div class="dgr-plane">🛫</div>
            <div class="dgr-line"><span>출발지 선택</span><i>→</i><span>관광지 3곳</span><i>→</i><span>울릉도</span><i>→</i><span>독도 행사장</span></div>
            <div class="dgr-box">구간마다 <b>미니게임</b> + <b>한국 상식 3문제</b> · 총 3구간</div>
            <div class="dgr-route-emojis">✈️ 🗼 🏯 🏝️ 🇰🇷</div>
          </div>
        </div>

        <div class="dg-quick-row">
          <button type="button" class="btn btn-white" id="dg-venue-direct">🇰🇷 독도 행사장 먼저 둘러보기</button>
          <button type="button" class="btn btn-white" id="dg-license-btn2">📜 라이선스 · 출처 안내</button>
          <button type="button" class="btn btn-white" id="dg-my-cert" hidden>🏅 내 인증서 보기</button>
        </div>
        <div class="dg-note">🎫 모든 구간은 PLAY ON 3D의 <b>공통 미니게임 엔진 + 공통 퀴즈 엔진</b>(한국 상식·문화 문제)을 사용해요. 체험 기록은 <b>#/admin → 독도는 한글땅 탭</b>에서 실시간으로 확인되고 엑셀로도 받을 수 있어요.</div>
      </section>

      <section id="dg-course" class="dg-page" hidden></section>
    </div>

    <!-- 3D 플레이 HUD -->
    <div class="dg-play-hud" id="dg-play-hud" hidden>
      <div class="game-header">
        <div class="game-title" id="dg-game-title"></div>
        <div class="game-header-btns">
          <button type="button" class="game-quit dg-photo-credit" id="dg-photo-credit" title="Photo credits">ⓘ 사진 출처</button>
          ${soundBtnHtml('dg-sound-btn', 'game-sound')}
          <button type="button" class="game-quit" id="dg-game-quit">✕ 미션 나가기</button>
        </div>
      </div>
      <div class="dg-journey" id="dg-journey">
        <div class="dgj-top"><span class="dgj-step" id="dg-journey-step"></span><span class="dgj-route" id="dg-journey-route"></span></div>
        <div class="dgj-bar"><div class="dgj-fill" id="dg-journey-fill"></div></div>
      </div>
      <div class="game-hud" id="dg-game-hud"></div>
      <div class="game-controls" id="dg-game-controls"></div>
      <div class="world-joy" id="dg-joy" style="display:none"><div class="joy-ring"><div class="joy-knob" id="dg-joy-knob"></div></div><span class="joy-hint">이동</span></div>
    </div>

    <!-- 이동(다음 관광지) 전환 오버레이 -->
    <div class="dg-travel" id="dg-travel" hidden>
      <div class="dgt-card">
        <div class="dgt-transport" id="dg-travel-transport">🚇 전철 타고</div>
        <div class="dgt-place" id="dg-travel-place">서울 남산타워</div>
        <div class="dgt-moving">다음 관광지로 이동 중 <span class="dgt-dots"><i></i><i></i><i></i></span></div>
      </div>
    </div>

    <div class="dg-venue-hud" id="dg-venue-hud" hidden>
      <header class="dg-venue-top">
        <button type="button" class="w-chip" id="dg-venue-back">← 코스 지도</button>
        <div class="dg-venue-title">🇰🇷 독도는 한글땅 · 최종 행사장</div>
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

    <!-- ✈️ 인천공항 터미널 실내 3D 방탈출 HUD -->
    <div class="dg-venue-hud dg-term-hud" id="dg-term-hud" hidden>
      <header class="dg-venue-top">
        <button type="button" class="w-chip" id="dg-term-back">← 다른 출발지 고르기</button>
        <div class="dg-venue-title" id="dg-term-title">✈️ 인천공항 터미널 실내 3D 방탈출</div>
        <div class="dg-venue-right"><span class="w-chip" id="dg-term-player">🧑 ${esc(name)}</span></div>
      </header>
      <div class="dg-term-progress" id="dg-term-progress"></div>
      <div class="dg-term-guide" id="dg-term-guide"></div>
      <button type="button" class="dg-term-prompt" id="dg-term-prompt" hidden></button>
      <div class="world-joy" id="dg-term-joy"><div class="joy-ring"><div class="joy-knob" id="dg-term-joy-knob"></div></div><span class="joy-hint">이동</span></div>
      <div class="dg-term-legend">🕹 조이스틱 · WASD/방향키로 이동 · 빛나는 바닥 화살표를 따라가세요!</div>
    </div>

    <!-- 🗼 남산타워 전망대 실내 미로형 3D 방탈출 HUD (2호) -->
    <div class="dg-venue-hud dg-term-hud" id="dg-nam-hud" hidden>
      <header class="dg-venue-top">
        <button type="button" class="w-chip" id="dg-nam-back">← 다른 출발지 고르기</button>
        <div class="dg-venue-title" id="dg-nam-title">🗼 남산타워 전망대 실내 3D 방탈출</div>
        <div class="dg-venue-right"><span class="w-chip" id="dg-nam-player">🧑 ${esc(name)}</span></div>
      </header>
      <div class="dg-term-progress" id="dg-nam-progress"></div>
      <div class="dg-term-guide" id="dg-nam-guide"></div>
      <button type="button" class="dg-term-prompt" id="dg-nam-prompt" hidden></button>
      <div class="world-joy" id="dg-nam-joy"><div class="joy-ring"><div class="joy-knob" id="dg-nam-joy-knob"></div></div><span class="joy-hint">이동</span></div>
      <div class="dg-term-legend">🕹 조이스틱 · WASD/방향키로 이동 · 빛나는 바닥 화살표를 따라가세요!</div>
    </div>

    <!-- 🎪 독도는 한글땅 본선 — 독도 앞마당 메인 무대 광장 3D HUD -->
    <div class="dg-venue-hud dg-term-hud dg-stage-hud" id="dg-stage-hud" hidden>
      <header class="dg-venue-top">
        <button type="button" class="w-chip" id="dg-stage-back">← 다른 출발지 고르기</button>
        <div class="dg-venue-title" id="dg-stage-title">🎪 독도 앞마당 메인 무대 광장</div>
        <div class="dg-venue-right">
          <span class="w-chip" id="dg-stage-player">🧑 ${esc(name)}</span>
          <button type="button" class="w-chip dg-stage-timebtn" id="dg-stage-time" aria-label="☀️ 낮 / 🌅 노을">☀️ 낮</button>
          <button type="button" class="w-chip" id="dg-stage-cert">🎓 인증서</button>
        </div>
      </header>
      <div class="dg-term-progress" id="dg-stage-progress"></div>
      <div class="dg-term-guide" id="dg-stage-guide"></div>
      <button type="button" class="dg-term-prompt" id="dg-stage-prompt" hidden></button>
      <div class="world-joy" id="dg-stage-joy"><div class="joy-ring"><div class="joy-knob" id="dg-stage-joy-knob"></div></div><span class="joy-hint">이동</span></div>
      <div class="dg-term-legend">🕹 조이스틱 · WASD/방향키로 이동 · 빛나는 바닥 화살표를 따라가세요!</div>
    </div>

    <input type="file" id="dg-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
    <div class="world-fade" id="dg-fade"></div>
  </div>`;
  // 🔒 관리자 링크는 대표 계정에게만 표시
  const offOwnerGuard = mountOwnerGuard(root);

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  const canvas = $('#dg-canvas');

  bindSoundBtn($('#dg-sound-btn'));

  function setMode(m) {
    mode = m;
    const el = root.querySelector('.dg');
    el.dataset.mode = m;
    $('#dg-select').hidden = m !== 'select';
    $('#dg-course').hidden = m !== 'course';
    $('#dg-venue-hud').hidden = m !== 'venue';
    $('#dg-term-hud').hidden = m !== 'terminal';
    $('#dg-nam-hud').hidden = m !== 'namsan';
    $('#dg-stage-hud').hidden = m !== 'stage';
    $('#dg-play-hud').hidden = m !== 'play';
    $('#dg-travel').hidden = m !== 'travel';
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
      b.onclick = () => { clearLogo(b.dataset.logoClear); toast('로고를 플레이스홀더로 되돌렸어요', 'ok'); renderLogoSlots(); };
    });
  }
  $('#dg-logo-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !logoTarget) return;
    if (file.size > 2 * 1024 * 1024) { toast('이미지는 2MB 이하로 올려 주세요', 'err'); return; }
    const fr = new FileReader();
    fr.onload = () => {
      saveLogo(logoTarget, fr.result, file.name);
      toast(`${logoTarget === 'uiwang' ? '의왕시' : '독도사랑회'} 로고를 교체했어요! 🎉`, 'ok');
      renderLogoSlots();
    };
    fr.readAsDataURL(file);
  });

  // ---------------- 출발지 선택 화면 (첫 화면 = 질문 + 3개 출발 카드) ----------------
  function renderSelect() {
    const p = passwordlessRefreshPlayer();
    const cert = p && p.cert;
    const myCert = $('#dg-my-cert');
    myCert.hidden = !cert;
    myCert.onclick = () => cert && showCertificateModal(cert, { justIssued: false });
    $('#dg-name').value = name;
    $('#dg-country').value = country;
    departOpen = true;
    renderLogoSlots();
    renderPick();
  }

  // 코스 요약: 출발지를 뺀 관광지 → 울릉도 → 독도 (예: 남산타워 → 경복궁 광화문 → 울릉도 → 독도)
  function routeSummary(c) {
    return c.stops.slice(1).map((s) => (s.id === 'dokdo' ? '독도' : s.name)).join(' → ');
  }

  // "독도까지 어디로 가실 건가요?" — 3개 크고 누르기 쉬운 출발 카드 (누르면 바로 그 코스 출발!)
  function renderPick() {
    const grid = $('#dg-pick-grid');
    if (!grid) return;
    grid.innerHTML = DOKDO_COURSES.map((c) => `
      <button type="button" class="dg-pick-card" data-start-course="${c.id}" style="--cc:${c.color}">
        <span class="dgp-top">
          <span class="dgp-emoji" aria-hidden="true">${c.emoji}</span>
          <span class="dgp-body">
            <span class="dgp-name" data-i18n-part="1">${esc(c.name)}</span>
            <span class="dgp-route" data-i18n-part="1">${esc(routeSummary(c))}</span>
          </span>
        </span>
        <span class="dgp-go" data-i18n-part="1">🚀 출발하기 →</span>
      </button>`).join('');
    grid.querySelectorAll('[data-start-course]').forEach((b) => b.addEventListener('click', () => {
      unlockAudio(); try { sfx.click(); } catch (_) {}
      beginCourse(b.dataset.startCourse, true);
    }));
  }

  function openDepart() {
    readParticipant();
    departOpen = true;
    try { $('#dg-pick')?.scrollIntoView({ block: 'start' }); } catch (_) {}
    try { sfx.click(); } catch (_) {}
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
    if (fresh) {
      // ✈️ 인천공항 출발(A)은 '인천공항 터미널 실내 3D 방탈출'로 진입! (문 1~5 → 남산타워 실내관 포털 → 기존 A 코스)
      if (c.id === 'A') { window.scrollTo(0, 0); enterTerminal(); return; }
      // 출발지 3D 장면 (제주 · 부산) → 바로 지금 할 미션 게임으로! (이미 다 했으면 코스 지도)
      window.scrollTo(0, 0);
      showTravelScene(DEPART_KEY[c.id] || 'airport', {
        transport: `${c.emoji} ${t(c.name)}`, place: t('출발!'), ms: 2400,
        onDone: () => {
          if (disposed) return;
          const idx = currentSegmentIndex();
          if (idx < c.missions.length) startMission(c.missions[idx].id);
          else { renderCourse(); setMode('course'); window.scrollTo(0, 0); }
        },
      });
      return;
    }
    renderCourse();
    setMode('course');
    window.scrollTo(0, 0);
  }

  function missionDoneMap() {
    const p = getDokdoPlayer(profile0.pid) || { missions: [] };
    return Object.fromEntries((p.missions || []).filter((m) => m.success).map((m) => [m.missionId, m]));
  }
  function currentSegmentIndex() {
    if (!currentCourse) return 0;
    const doneMap = missionDoneMap();
    const idx = currentCourse.missions.findIndex((m) => !doneMap[m.id]);
    return idx < 0 ? currentCourse.missions.length : idx;
  }

  // ---------------- 코스 지도 화면 ----------------
  function renderCourse() {
    const c = currentCourse; if (!c) return;
    const p = getDokdoPlayer(profile0.pid) || { missions: [] };
    const doneMap = missionDoneMap();
    const doneCount = c.missions.filter((m) => doneMap[m.id]).length;
    const allDone = doneCount >= c.missions.length;
    const curIdx = allDone ? c.missions.length : c.missions.findIndex((m) => !doneMap[m.id]);
    const ct = countryOf(country);

    const journey = c.missions.map((m, i) => {
      const done = !!doneMap[m.id];
      const cur = i === curIdx;
      return `<div class="dgc-seg ${done ? 'done' : ''} ${cur ? 'cur' : ''}" data-seg="${m.id}" style="--sc:${m.accent || c.color}">
        <div class="dgc-seg-head"><span class="dgc-seg-no">${done ? '✓' : i + 1}</span><span class="dgc-seg-state">${done ? '완료' : cur ? '지금 여기' : '다음'}</span></div>
        <div class="dgc-seg-transport">${m.transport}</div>
        <div class="dgc-seg-place">${m.emoji} ${esc(m.place)}</div>
        <div class="dgc-seg-game">🎮 ${esc(m.gameName)}</div>
      </div>${i < c.missions.length - 1 ? '<div class="dgc-seg-line"></div>' : ''}`;
    }).join('');

    const curM = curIdx < c.missions.length ? c.missions[curIdx] : null;
    const curDone = curM ? doneMap[curM.id] : null;

    $('#dg-course').innerHTML = `
      <div class="dgc-head">
        <button type="button" class="btn-mini" id="dgc-back">← 다른 출발지 고르기</button>
        <div class="dgc-title" style="--cc:${c.color}"><span class="dg-course-badge">${c.emoji} ${c.id}코스</span><h2>${esc(c.name)}</h2><small>${ct.flag} ${esc(ct.name)} · ${esc(name)} 님의 독도 여정</small></div>
        <div class="dgc-progress">구간 <b>${doneCount} / ${c.missions.length}</b> 완료</div>
      </div>
      <div class="dgc-overall"><div class="dgc-overall-fill" style="width:${Math.round((doneCount / c.missions.length) * 100)}%;background:${c.color}"></div><span>${c.stops.map((s) => s.emoji + ' ' + s.name).join('  →  ')}</span></div>
      <div class="dgc-journey">${journey}<div class="dgc-seg-line"></div><div class="dgc-seg end ${allDone ? 'done' : ''}"><div class="dgc-seg-head"><span class="dgc-seg-no">${allDone ? '✓' : '🏁'}</span><span class="dgc-seg-state">${allDone ? '도착!' : '최종'}</span></div><div class="dgc-seg-transport">🚢 울릉도 항구에서 배를 타고</div><div class="dgc-seg-place">🇰🇷 독도 행사장</div><div class="dgc-seg-game">🎓 명예 방문 인증서</div></div></div>

      ${allDone ? `<div class="dg-clear-banner"><div class="dcb-emoji">🎉</div><div><b>모든 구간 완료! 울릉도에 도착했어요!</b><small>이제 배를 타고 독도 최종 행사장으로 출발해요.</small></div><button type="button" class="btn btn-hero" id="dg-go-venue">⛴️ 독도 행사장 입장! →</button></div>` : `
      <div class="dgc-now" style="--sc:${curM.accent || c.color}">
        <div class="dgc-now-top">
          <span class="dgc-now-badge">지금 여행 중 · ${curIdx + 1} / ${c.missions.length} 구간</span>
          <span class="dgc-now-transport">${curM.transport}</span>
        </div>
        <div class="dgc-now-main">
          <div class="dgc-now-emoji">${curM.emoji}</div>
          <div class="dgc-now-copy">
            <h3>${esc(curM.place)}</h3>
            <div class="dgc-now-game">🎮 ${esc(curM.gameName)}</div>
            <p>${esc(curM.desc)}</p>
          </div>
          <button type="button" class="btn btn-hero dgc-now-start" id="dgc-now-start" data-start-mission="${curM.id}">${curDone ? '🔄 다시 하기' : '🎮 미션 시작'} →</button>
        </div>
        <div class="dgc-now-foot">게임 완료 → <b>한국 상식 3문제</b> → <b>[나가기 · 다음 관광지로]</b> 버튼으로 다음 관광지에 도착!</div>
      </div>`}

      <div class="dg-mission-list">
        ${c.missions.map((m, i) => {
          const done = doneMap[m.id];
          const gm = GAME_MAP[m.gameId] || { color: m.accent || c.color, name: m.gameName, emoji: m.emoji };
          const isCur = i === curIdx;
          return `<article class="dg-mission ${done ? 'done' : ''} ${isCur ? 'cur' : ''}" data-mission="${m.id}">
            <div class="dgm-no">${done ? '✅' : i + 1}</div>
            <div class="dgm-art" style="--gc:${m.accent || gm.color}"><span>${m.emoji}</span><small>${esc(m.gameName)}</small></div>
            <div class="dgm-body">
              <div class="dgm-stop">${m.transport} → 📍 ${esc(m.place)}</div>
              <h3>${esc(m.gameName)}</h3>
              <p>${esc(m.desc)}</p>
              ${done ? `<div class="dgm-done">완료 · 문제 ${done.correct}/${done.asked} 정답 · 게임 점수 ${done.score}점</div>` : ''}
            </div>
            <button type="button" class="btn ${done ? 'btn-white' : 'btn-hero'} dgm-start" data-start-mission="${m.id}" ${!done && !isCur ? 'data-anyway="1"' : ''}>${done ? '🔄 다시 하기' : isCur ? '🎮 미션 시작' : '▶ 미리 하기'}</button>
          </article>`;
        }).join('')}
      </div>
      ${!allDone ? `<div class="dg-note">💡 구간을 완료하면 <b>한국 상식 3문제</b>가 나와요. 세 구간을 모두 마치면 독도 행사장으로 출발!</div>` : ''}`;

    $('#dgc-back').addEventListener('click', () => { readParticipant(); setMode('select'); renderSelect(); window.scrollTo(0, 0); });
    $('#dg-course').querySelectorAll('[data-start-mission]').forEach((b) => b.addEventListener('click', () => { unlockAudio(); startMission(b.dataset.startMission); }));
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
        if (mode === 'play' && game) {
          try { game.update(dt, t, isQuizOpen()); } catch (e) { console.error(e); }
          updateJourneyFill();
        } else if (mode === 'venue' && venueWorld) venueUpdate(dt, t);
        else if (mode === 'terminal' && termWorld) termUpdate(dt, t);
        else if (mode === 'namsan' && namWorld) namsanUpdate(dt, t);
        else if (mode === 'stage' && stgWorld) stageUpdate(dt, t);
        else if (mode === 'travel' && travelWorld) {
          travelWorld.update(dt, t);
          const cam = stage.camera; const a = Math.sin(t * 0.16) * 0.45;
          cam.position.set(Math.sin(a) * 24, 9.5 + Math.sin(t * 0.4) * 0.5, Math.cos(a) * 24 + 2); cam.lookAt(0, 3.2, -8);
        }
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
      if (mode !== 'play' && mode !== 'venue' && mode !== 'terminal' && mode !== 'namsan' && mode !== 'stage') return;
      keys.add(e.code); e.preventDefault();
    } else if (e.code === 'Space') {
      if (mode === 'venue') { jumpQueued = true; e.preventDefault(); }
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (mode === 'venue') { venueInteract(); }
      else if (mode === 'terminal') { termInteract(); }
      else if (mode === 'namsan') { namsanInteract(); }
      else if (mode === 'stage') { stageInteract(); }
    }
  };
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  const onResize = () => { if (stage && (mode === 'play' || mode === 'venue' || mode === 'terminal' || mode === 'namsan' || mode === 'stage')) { try { stage.resize(); } catch (_) {} } };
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
  bindJoystick($('#dg-term-joy'), $('#dg-term-joy-knob'), { active: false });
  bindJoystick($('#dg-nam-joy'), $('#dg-nam-joy-knob'), { active: false });
  bindJoystick($('#dg-stage-joy'), $('#dg-stage-joy-knob'), { active: false });

  // ---------------- 여행 HUD (현재 이동 수단 · 관광지 · 진행 바) ----------------
  function updateJourneyHeader() {
    if (!currentCourse || !currentMission) return;
    const c = currentCourse; const m = currentMission;
    const idx = c.missions.findIndex((x) => x.id === m.id);
    $('#dg-journey-step').textContent = t(`${c.emoji} ${c.name} · ${idx + 1} / ${c.missions.length} 구간`);
    $('#dg-journey-route').innerHTML = `<b>${m.transport}</b> <i>→</i> <b>${m.emoji} ${esc(m.place)}</b>`;
    $('#dg-journey').style.setProperty('--jc', m.accent || c.color);
  }
  function updateJourneyFill() {
    const fill = $('#dg-journey-fill');
    if (!fill || !game) return;
    let pct = 0;
    try { pct = typeof game.getProgress === 'function' ? game.getProgress() : 0; } catch (_) { pct = 0; }
    fill.style.width = `${Math.round(Math.min(1, Math.max(0, pct)) * 100)}%`;
  }

  // ---------------- 미션 플레이 ----------------
  function startMission(missionId) {
    const c = currentCourse; if (!c) return;
    const m = c.missions.find((x) => x.id === missionId); if (!m) return;
    // 이전 퀴즈가 남아 있으면 정리 (게임이 0.0초에 멈추는 문제 방지)
    try { cancelQuiz(); } catch (_) {}
    if (game) cleanupGame();
    clearTimeout(travelTimer);
    currentMission = m;
    ensureStage();
    canvas.style.display = 'block';
    setMode('play');
    const titleEl = $('#dg-game-title');
    titleEl.innerHTML = `${m.emoji} ${esc(m.gameName)} <small>${m.transport} · ${esc(m.place)} · ${c.id}코스 ${c.missions.findIndex((x) => x.id === m.id) + 1}/${c.missions.length}</small>`;
    updateJourneyHeader();
    const hud = $('#dg-game-hud'); const controls = $('#dg-game-controls');
    hud.innerHTML = ''; controls.innerHTML = '';
    hud._cleanup = null;
    quizAgg = { asked: 0, correct: 0 };
    gameFinished = false; gameStartedAt = performance.now();
    $('#dg-joy').style.display = m.gameId === 'escape' ? '' : 'none';
    keys.clear();
    const ctx = {
      scene: stage.scene, camera: stage.camera, canvas,
      avatarConfig: getProfile().avatar, avatarName: name,
      quizCount: 3,
      theme: m.theme,
      isPaused: () => isQuizOpen(),
      getMove: () => getMove(),
      askQuiz: async (count, intro) => {
        const res = await openQuiz({
          count: count || 3, gameId: m.gameId, roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid,
          title: `${m.gameName} 문제`, intro: intro || '', bank: bankForPlace(m.quizPlace),
        });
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
    // 카메라 초기 위치 (게임 시작 전 미리보기)
    stage.camera.position.set(0, 4.8, 8.5); stage.camera.lookAt(0, 1.5, -4);
    try { stage.resize(); } catch (_) {}
    updateJourneyFill();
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
    try { cancelQuiz(); } catch (_) {}
    cleanupGame();
    try { stage.stop(); } catch (_) {}
    canvas.style.display = 'none';
    setMode('course'); renderCourse();
    toast('미션을 나왔어요. 언제든 다시 도전할 수 있어요!', 'ok');
  });

  function finishMission(result) {
    if (!game || gameFinished) return;
    gameFinished = true;
    const m = currentMission; const c = currentCourse;
    const activeMs = performance.now() - gameStartedAt;
    recordGame({ roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid, gameId: m.gameId, success: result.success, gameScore: result.gameScore || 0, rank: result.rank ?? null, timeMs: result.timeMs || 0, meta: { dokdo: true, course: c.id, missionId: m.id, stop: m.stop, place: m.place, gameName: m.gameName, theme: m.theme } });
    recordSession({ roomCode: DOKDO_ROOM_CODE, playerName: name, pid: profile0.pid, gameId: m.gameId, activeMs, quizCount: quizAgg.asked, correctCount: quizAgg.correct });
    recordDokdoMission(profile0.pid, { name, country, course: c.id, missionId: m.id, gameId: m.gameId, success: result.success, correct: quizAgg.correct, asked: quizAgg.asked, score: result.gameScore || 0 });
    const p = getDokdoPlayer(profile0.pid);
    const allDone = courseComplete(p);
    const idx = c.missions.findIndex((x) => x.id === m.id);
    const nextM = c.missions[idx + 1] || null;
    const acc = quizAgg.asked ? Math.round((quizAgg.correct / quizAgg.asked) * 100) : 0;
    const doneCount = (p.missions || []).filter((x) => x.success && c.missions.some((mm) => mm.id === x.missionId)).length;
    const difficulty = result.difficulty || 'normal';
    const starInfo = computeStars(m.gameId, difficulty, result, { asked: quizAgg.asked, correct: quizAgg.correct });
    const best = saveBest(m.gameId, difficulty, { stars: starInfo.stars, score: result.gameScore || 0, timeSec: (result.timeMs || 0) / 1000 });
    const nb = best.best;
    const starCells = [1, 2, 3].map((n) => `<span class="res-star ${n <= starInfo.stars ? 'on' : 'off'}" style="animation-delay:${(0.15 + n * 0.24).toFixed(2)}s">★</span>`).join('');
    openModal(`<div class="result-modal notranslate" translate="no" data-stars="${starInfo.stars}" data-difficulty="${esc(difficulty)}">
      <div class="result-emoji">${result.success ? '🏆' : '💪'}</div>
      <h2>${m.emoji} ${esc(m.gameName)} ${result.success ? '완료!' : '도전 완료!'}</h2>
      <div class="res-diff-row"><span class="res-diff">${DIFF_EMOJI[difficulty] || DIFF_EMOJI.normal} ${t('난이도')} · ${diffLabel(difficulty)}</span></div>
      <div class="res-stars" data-stars="${starInfo.stars}" aria-label="${t('별 3개 평가')}">${starCells}</div>
      <div class="res-best${best.isNew && starInfo.stars > 0 ? ' is-new' : ''}">${best.isNew && starInfo.stars > 0 ? '<span class="res-new">NEW</span>' : ''}<span>${t('최고 기록')}</span> <b class="res-best-stars">${nb.stars > 0 ? '★'.repeat(nb.stars) : '—'}</b> <small>${nb.stars > 0 ? `${Number(nb.score || 0).toLocaleString()}${t('점')}` : '—'}</small></div>
      <div class="res-grid">
        <div class="res-card res-game"><span>게임 점수</span><b>${result.gameScore || 0}</b><small>${result.rank ? result.rank + '위 · ' : ''}${((result.timeMs || 0) / 1000).toFixed(1)}초</small></div>
        <div class="res-card res-learn"><span>한국 상식</span><b>+${quizAgg.correct * 10}</b><small>정답 ${quizAgg.correct} / ${quizAgg.asked} (${acc}%)</small></div>
      </div>
      <div class="res-note">${result.success
        ? (allDone ? '🎉 모든 구간 완료! 울릉도에 도착했어요. 이제 <b>독도 행사장</b>으로 출발!' : `📍 ${esc(m.place)} 완료! 다음은 <b>${nextM ? esc(nextM.transport + ' → ' + nextM.place) : ''}</b> 이에요. (구간 ${doneCount}/${c.missions.length})`)
        : '아쉬워요! 다시 도전해서 멋진 기록을 남겨 보세요.'}</div>
      <div class="res-actions">
        ${result.success
          ? (allDone
            ? `<button type="button" class="btn btn-hero" id="res-go-venue">⛴️ 독도 행사장 입장! →</button><button type="button" class="btn btn-white" id="res-to-course">🗺️ 코스 지도</button><button type="button" class="btn btn-white" id="res-retry">🔄 다시 하기</button>`
            : `<button type="button" class="btn btn-hero" id="res-next-sight">💾 나가기 · 다음 관광지로 →</button><button type="button" class="btn btn-white" id="res-retry">🔄 다시 하기</button><button type="button" class="btn btn-white" id="res-to-course">🗺️ 코스 지도</button>`)
          : `<button type="button" class="btn btn-hero" id="res-retry">🔄 다시 하기</button><button type="button" class="btn btn-white" id="res-to-course">🗺️ 코스 지도</button>`}
      </div>
    </div>`, { dismissable: false, cls: 'modal-result' });
    document.querySelector('#res-retry')?.addEventListener('click', () => { closeModal(); goRetryMission(m.id); });
    document.querySelector('#res-to-course')?.addEventListener('click', () => { closeModal(); leavePlay(); });
    document.querySelector('#res-next-sight')?.addEventListener('click', () => { closeModal(); if (nextM) goNextSight(nextM); else leavePlay(); });
    document.querySelector('#res-go-venue')?.addEventListener('click', () => { closeModal(); leavePlay(false); enterVenue('course'); });
  }

  function goRetryMission(missionId) {
    cleanupGame();
    try { stage.stop(); } catch (_) {}
    startMission(missionId);
  }

  // 관광지별 이동 3D 장면 키 (공항철도·서울역·제주·올레·해운대·감천·울릉도 항구)
  const TRAVEL_KEY = { A1: 'airport', A2: 'seoulstation', A3: 'ulleung', B1: 'jeju', B2: 'olle', B3: 'ulleung', C1: 'haeundae', C2: 'gamcheon', C3: 'ulleung' };
  const DEPART_KEY = { A: 'airport', B: 'jeju', C: 'busan' };

  function clearTravelWorld() {
    if (!travelWorld) return;
    try { stage.scene.remove(travelWorld.group); if (travelWorld.sky) stage.scene.remove(travelWorld.sky); travelWorld.dispose(); } catch (_) {}
    travelWorld = null;
  }
  // 이동 전환: 3D 관광지 장면(인천공항·서울역·제주·부산·울릉도)을 배경으로 띄우고 카드로 이동 안내
  function showTravelScene(key, { transport = '', place = '', ms = 2000, onDone = null } = {}) {
    if (!stage) ensureStage();
    clearTravelWorld();
    travelActive = true;
    try {
      travelWorld = buildTravelScene(key);
      stage.scene.add(travelWorld.group);
      if (travelWorld.sky) stage.scene.add(travelWorld.sky);
      stage.scene.fog = new THREE.Fog('#d6f1ff', 42, 130);
      canvas.style.display = 'block';
      $('#dg-travel-transport').textContent = transport;
      $('#dg-travel-place').textContent = place;
      const tr = $('#dg-travel'); tr.hidden = false; tr.classList.add('has-scene');
      setMode('travel');
      $('#dg-travel').hidden = false;
      try { stage.resize(); } catch (_) {}
      stage.start();
    } catch (e) { console.warn('[travel scene]', e && e.message); }
    clearTimeout(travelTimer);
    travelTimer = setTimeout(() => {
      if (disposed) return;
      travelActive = false;
      try { stage.stop(); } catch (_) {}
      clearTravelWorld();
      const tr = $('#dg-travel'); tr.hidden = true; tr.classList.remove('has-scene');
      canvas.style.display = 'none';
      if (onDone) onDone();
    }, ms);
  }

  // [나가기 · 다음 관광지로] → 3D 이동 장면 + 오버레이 → 다음 관광지 미션 바로 시작
  function goNextSight(nextM) {
    cleanupGame();
    try { cancelQuiz(); } catch (_) {}
    keys.clear();
    clearTimeout(travelTimer);
    showTravelScene(TRAVEL_KEY[nextM.id] || 'ulleung', {
      transport: t(nextM.transport), place: t(`${nextM.emoji} ${nextM.place}`), ms: 2000,
      onDone: () => { if (disposed) return; startMission(nextM.id); },
    });
    try { sfx.click(); } catch (_) {}
  }

  function leavePlay(render = true) {
    try { cancelQuiz(); } catch (_) {}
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
    // 이전 게임/퀴즈 정리
    try { cancelQuiz(); } catch (_) {}
    cleanupGame();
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
    $('#dg-venue-player').textContent = `🧑 ${name} · ${countryOf(country).flag} ${t(countryOf(country).name)}`;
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
      : `<div class="mini-logo"><b>${title}</b></div>`;
    return one('uiwang', '의왕시 로고 자리') + one('dokdoLove', '독도사랑회 로고 자리');
  }

  function openLicenseModal() {
    openModal(`<div class="license-modal notranslate" translate="no">
      <h3>📜 라이선스 · 출처 안내</h3>
      <p class="lic-sub">독도는 한글땅의 3D 지형·건물·캐릭터는 <b>PLAY ON 3D가 직접 제작한 절차적 로우폴리 에셋</b>이며, 외부 유료·무료 모델을 복제하지 않았습니다. 상업적 이용이 가능한 에셋만 사용합니다.</p>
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
      <p class="lic-sub">독도는 한글땅 홍보관에 오신 것을 환영합니다! 독도에 대해 알아 두면 좋은 이야기들이에요.</p>
      <div class="pr-facts">${DOKDO_FACTS.map((f) => `<div class="pr-fact"><span class="prf-icon">${f.icon}</span><div><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div></div>`).join('')}</div>
      <div class="prhall-logos">${logoMiniHtml()}</div>
      <button type="button" class="btn btn-hero" id="pr-close">닫기</button>
    </div>`);
    document.querySelector('#pr-close').addEventListener('click', closeModal);
  }

  function openStageModal() {
    openModal(`<div class="stage-modal notranslate" translate="no">
      <h3>🎤 메인 무대 · LED 스크린</h3>
      <div class="stage-led-preview"><b>🇰🇷 독도는 한글땅</b><span>의왕시 × 의왕시 독도사랑회</span><small>인천공항 · 제주도 · 부산 3개 출발지 → 관광지 3곳 → 울릉도 → 독도 행사장</small></div>
      <p class="lic-sub">메인 무대 LED 스크린에는 행사 문구와 홍보 안내가 흐르고, 무대 양옆에는 <b>의왕시</b>와 <b>의왕시 독도사랑회</b> 로고 자리가 마련되어 있어요.</p>
      <div class="prhall-logos">${logoMiniHtml()}</div>
      <div class="stage-program">
        <div class="sp-row"><span>1부</span><b>출발지 선택 · 관광지 미니게임 미션</b><small>인천공항 ✈️ · 제주도 🍊 · 부산 🌊</small></div>
        <div class="sp-row"><span>2부</span><b>울릉도 도착 · 독도행 배 탑승</b><small>구간마다 문제 3문항 통과!</small></div>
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
    fillTextWithFlag(ctx, '독도는 한글땅', 480, 110, '900 54px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '#ffffff', 52);
    ctx.font = '900 40px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; ctx.fillStyle = '#fff6c9'; ctx.textAlign = 'center'; ctx.fillText('기념사진 포토존', 480, 162);
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(11,42,107,0.78)'; ctx.fillRect(60, 500, 840, 96);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 32px "Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
    ctx.fillText(`${ctry.code === 'KR' ? '' : ctry.flag + ' '}${ctry.name} · ${name} 님`, 84, 540);
    ctx.font = '700 24px "Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif'; ctx.fillStyle = '#9fe8ff';
    ctx.fillText(`${course ? course.id + '코스 · ' + course.name : '독도 행사장'} · ${new Date().toLocaleDateString('ko-KR')} · 의왕시 × 의왕시 독도사랑회`, 84, 578);
    return c;
  }

  function openPhotoZoneModal() {
    const ct = countryOf(country);
    const c = drawPostcard(ct, currentCourse);
    const url = c.toDataURL('image/png');
    openModal(`<div class="photo-modal notranslate" translate="no">
      <h3>📸 기념사진 포토존 <small>찰칵!</small></h3>
      <img class="photo-preview" src="${url}" alt="독도는 한글땅 기념사진">
      <div class="photo-actions">
        <button type="button" class="btn btn-hero" id="photo-save">🖼 기념사진 저장(PNG)</button>
        <button type="button" class="btn btn-white" id="photo-close">닫기</button>
      </div>
      <div class="qr-note">기념사진 카드가 마음에 들면 저장해 보세요!</div>
    </div>`);
    document.querySelector('#photo-save').addEventListener('click', () => { downloadDataUrl(url, `독도는한글땅_기념사진_${name}.png`); toast('기념사진을 저장했어요! 📸', 'ok'); });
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
    fillTextWithFlag(ctx, '독도는 한글땅 · 의왕시 × 의왕시 독도사랑회', 550, 58, '900 38px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '#ffffff', 38);
    ctx.fillStyle = '#16224a'; ctx.textAlign = 'center'; ctx.font = '900 76px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText('명예 방문 인증서', 550, 210);
    ctx.fillStyle = '#e8483c'; ctx.font = '900 30px "Pretendard","Noto Sans KR",sans-serif'; ctx.fillText('CERTIFICATE OF HONORARY VISIT', 550, 258);
    ctx.fillStyle = '#243159'; ctx.font = '800 54px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    const nm = `${ct.code === 'KR' ? '' : ct.flag + ' '}${ct.name}  ${cert.name}`;
    if (ct.code === 'KR') fillTextWithFlag(ctx, nm.trim(), 550, 372, '800 54px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '#243159', 50);
    else ctx.fillText(nm, 550, 372);
    ctx.fillStyle = '#3b4f85'; ctx.font = '700 30px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(`위 사람은 ${course ? course.id + '코스(' + course.short + ' 출발)' : ''} 구간 미션을 완주하고`, 550, 452);
    ctx.fillText('독도는 한글땅 · 독도 최종 행사장에 방문하였음을 증명합니다.', 550, 500);
    ctx.fillStyle = '#0e7a68'; ctx.font = '800 28px "Pretendard","Noto Sans KR",sans-serif';
    ctx.fillText(`${new Date(cert.issuedAt).toLocaleDateString('ko-KR')} · 발급번호 ${cert.no}`, 550, 566);
    ctx.fillStyle = '#16224a'; ctx.font = '900 32px "Pretendard","Noto Sans KR",sans-serif';
    ctx.fillText('PLAY ON 3D · 의왕시 · 의왕시 독도사랑회', 550, 660);
    // 도장
    ctx.beginPath(); ctx.arc(930, 610, 62, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,72,60,0.9)'; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 30px "Noto Sans KR",sans-serif'; ctx.fillText('독도', 930, 610); ctx.font = '900 20px "Noto Sans KR",sans-serif'; ctx.fillText('사랑', 930, 640);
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
    document.querySelector('#cert-save').addEventListener('click', () => { downloadDataUrl(dataUrl, `독도는한글땅_명예방문인증서_${cert.name}.png`); toast('인증서 이미지를 저장했어요! 🏅', 'ok'); });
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
      ${done < 3 ? '<div class="cert-warn">💡 코스 미션을 모두 완료하고 오면 완주 기록과 함께 인증서가 발급돼요. 지금도 방문 인증서는 받을 수 있어요!</div>' : '<div class="cert-ok">✅ 모든 구간을 완주했어요! 명예 방문 인증서를 발급해 드려요.</div>'}
      <button type="button" class="btn btn-hero" id="cert-issue-btn">🏅 명예 방문 인증서 발급받기</button>
    </div>`);
    document.querySelector('#cert-issue-btn').addEventListener('click', () => {
      const n = (document.querySelector('#cert-name-input').value || '').trim();
      if (!n) { toast('이름을 입력해 주세요', 'err'); return; }
      name = n;
      const updated = issueDokdoCertificate(profile0.pid, { name: n });
      const cert = updated.cert;
      if (!cert.course && currentCourse) cert.course = currentCourse.id;
      showCertificateModal(cert, { justIssued: true });
      $('#dg-my-cert').hidden = false;
      toast('🏅 명예 방문 인증서가 발급됐어요!', 'ok');
    });
  }

  // ========================================================================
  // ✈️ 인천공항 터미널 실내 3D 방탈출 (인천공항 출발 코스 A의 첫 관문)
  //   터미널 실내를 걸어 다니며 문 1~5(한국 상식 5문항)를 열고 → '남산타워 실내관' 포털 → 기존 A 코스!
  // ========================================================================
  const TERM_LETTERS = ['A', 'B', 'C', 'D'];

  // 📺 독도는 한글땅 16:9 중계(#/dokdo-broadcast) 실시간 연동 — 지금 상태를 알리기만 하고 플레이 로직은 그대로 둡니다.
  function pushTermBroadcast(status = 'live') {
    try {
      publishDokdoState(makePlayState({
        course: 'icn', doorIdx: termDoorIdx, opened: termOpened,
        startedAt: termStartedAt || Date.now(), name: name || '명예 탐험가', status,
      }));
    } catch (_) {}
  }
  function startTermBeat() {
    stopTermBeat();
    termBeat = setInterval(() => { if (termActive) pushTermBroadcast('live'); }, 1000);
  }
  function stopTermBeat() { if (termBeat) { clearInterval(termBeat); termBeat = null; } }
  function pushNamBroadcast(status = 'live') {
    try {
      publishDokdoState(makePlayState({
        course: 'namsan', doorIdx: namDoorIdx, opened: namOpened,
        startedAt: namStartedAt || Date.now(), name: name || '명예 탐험가', status,
      }));
    } catch (_) {}
  }
  function startNamBeat() {
    stopNamBeat();
    namBeat = setInterval(() => { if (namActive) pushNamBroadcast('live'); }, 1000);
  }
  function stopNamBeat() { if (namBeat) { clearInterval(namBeat); namBeat = null; } }

  function termGuideHtml() {
    if (termDoorIdx >= ICN_DOORS.length) return `🎉 ${esc(t('5개 문을 모두 통과했어요! 빛나는 포털로 가서 남산타워 실내관으로 이동하세요!'))}`;
    const zn = ICN_ZONES[termDoorIdx];
    return `📍 ${esc(t('지금 갈 곳:'))} <b>🚪 ${esc(t('문'))} ${termDoorIdx + 1} · ${esc(t(zn.name))}</b><br><span class="dg-term-sub">${esc(t('빛나는 바닥 화살표를 따라가세요!'))}</span>`;
  }

  function termRenderHud() {
    const prog = $('#dg-term-progress');
    if (prog) prog.innerHTML = ICN_DOORS.map((d, i) => {
      const opened = termOpened[i]; const cur = i === termDoorIdx;
      return `<span class="dg-term-step ${opened ? 'done' : ''} ${cur ? 'cur' : ''}"><span class="dgts-no">${opened ? '✅' : i + 1}</span><span class="dgts-tx">${esc(t('문'))} ${i + 1}</span></span>`;
    }).join('<i class="dg-term-sep">›</i>');
    const guide = $('#dg-term-guide');
    if (guide) guide.innerHTML = termGuideHtml();
    const pl = $('#dg-term-player');
    const ct = countryOf(country);
    if (pl) pl.textContent = `🧑 ${name} · ${ct.flag} ${t(ct.name)}`;
    updateTermPrompt();
  }

  function termFindNear() {
    if (!termWorld) return null;
    if (termDoorIdx < ICN_DOORS.length) {
      const zDoor = termWorld.doors[termDoorIdx].z;
      if (termPos.z > zDoor && termPos.z < zDoor + 4.3 && Math.abs(termPos.x) < 3.7) return { kind: 'door', idx: termDoorIdx };
    } else {
      const p = termWorld.portal.pos;
      if (Math.hypot(termPos.x - p.x, termPos.z - p.z) < 3.3) return { kind: 'portal' };
    }
    return null;
  }

  function updateTermPrompt() {
    const pe = $('#dg-term-prompt'); if (!pe) return;
    const guide = $('#dg-term-guide');
    const near = termNear;
    // 2026-12-23 terminal2: 파란 [문 열기 · 문제 풀기] / [포털] 버튼이 떠 있을 때는 검은 '지금 갈 곳' 안내를 자동으로 숨겨
    //   두 배지가 서로 겹치거나 아바타를 가리지 않게 한다 (버튼이 사라지면 안내가 다시 보임)
    if (guide) guide.hidden = !!near;
    if (!near) { pe.hidden = true; return; }
    pe.hidden = false;
    if (near.kind === 'door') {
      const zn = ICN_ZONES[near.idx];
      pe.style.setProperty('--pc', zn.accent || '#2f7df6');
      pe.innerHTML = `<span class="tp-main">${esc(t('🚪 문 열기 · 문제 풀기'))}</span><span class="tp-sub">${esc(t('문'))} ${near.idx + 1} / ${ICN_DOORS.length} · ${esc(t(zn.name))}</span>`;
    } else {
      pe.style.setProperty('--pc', '#12b7d6');
      pe.innerHTML = `<span class="tp-main">${esc(t('🌀 남산타워 실내관으로 이동!'))}</span><span class="tp-sub">${esc(t('남산타워 실내관'))}</span>`;
    }
  }

  function termDisposeWorld() {
    if (termAvatar && stage) { try { stage.scene.remove(termAvatar.group); } catch (_) {} }
    termAvatar = null;
    if (termWorld && stage) { try { stage.scene.remove(termWorld.group); } catch (_) {} }
    if (termWorld) { try { termWorld.dispose(); } catch (_) {} }
    termWorld = null;
  }

  function enterTerminal() {
    readParticipant();
    const c = COURSE_MAP.A; if (!c) return;
    currentCourse = c;
    try { cancelQuiz(); } catch (_) {}
    cleanupGame();
    clearTimeout(travelTimer);
    ensureStage();
    clearTravelWorld();
    termDisposeWorld();
    if (venueWorld) { stage.scene.remove(venueWorld.group); if (venueWorld.sky) stage.scene.remove(venueWorld.sky); try { venueWorld.dispose(); } catch (_) {} venueWorld = null; }
    if (venueAvatar) { stage.scene.remove(venueAvatar.group); venueAvatar = null; }
    // 월드 + 아바타
    termWorld = buildIcnTerminal();
    stage.scene.add(termWorld.group);
    const prof = getProfile();
    termAvatar = createAvatar(prof.avatar, { name });
    termAvatar.group.scale.setScalar(1.08);
    stage.scene.add(termAvatar.group);
    termPos.x = termWorld.spawn.x; termPos.z = termWorld.spawn.z; termPos.y = 0; termPos.vy = 0; termPos.facing = termWorld.spawn.ry; termPos.speed = 0;
    termAvatar.group.position.set(termPos.x, 0, termPos.z);
    termAvatar.group.rotation.y = termPos.facing;
    termDoorIdx = 0; for (let i = 0; i < termOpened.length; i++) termOpened[i] = false;
    termNear = null; termQuizBusy = false; termActive = true;
    termStartedAt = Date.now(); pushTermBroadcast('live'); startTermBeat(); // 📺 16:9 중계 실시간 연동
    // 실내 조명으로 전환 (기존 조명 값은 저장했다가 나갈 때 복원)
    termEnvSaved = { fog: stage.scene.fog, env: stage.scene.environment, hemi: stage.hemi.intensity, amb: stage.ambient.intensity, sun: stage.sun.intensity, sunCast: stage.sun.castShadow, shadowOn: stage.renderer.shadowMap.enabled };
    stage.scene.fog = new THREE.Fog('#101b2e', 26, 90);
    stage.scene.environment = termWorld.envMap;
    stage.hemi.intensity = 0.8; stage.ambient.intensity = 0.5; stage.sun.intensity = 0.9;
    stage.sun.castShadow = false; stage.renderer.shadowMap.enabled = false;
    stage.sun.position.set(termPos.x + 7, 19, termPos.z + 9); stage.sun.target.position.set(termPos.x, 0, termPos.z - 4);
    canvas.style.display = 'block';
    const ttl = $('#dg-term-title');
    if (ttl) ttl.innerHTML = `✈️ ${esc(t('인천공항 터미널 실내 3D 방탈출'))}`;
    termRenderHud();
    const cam = stage.camera;
    cam.position.set(termPos.x * 0.55, 3.85, termPos.z + 8.6); cam.lookAt(termPos.x * 0.65, 1.75, termPos.z - 2);
    setMode('terminal');
    try { stage.resize(); } catch (_) {}
    stage.start();
    window.__termStage = stage; window.__termWorld = termWorld;
    toast(t('✈️ 인천공항 터미널 실내 3D 방탈출에 입장했어요! 바닥 화살표를 따라가세요.'), 'ok', 3200);
  }

  function leaveTerminal(toSelect = true) {
    termActive = false; termQuizBusy = false; termNear = null;
    stopTermBeat(); pushTermBroadcast('ended'); // 📺 16:9 중계 종료 반영
    keys.clear(); joy.x = 0; joy.y = 0;
    termDisposeWorld();
    if (termEnvSaved && stage) {
      stage.scene.fog = termEnvSaved.fog; stage.scene.environment = termEnvSaved.env;
      stage.hemi.intensity = termEnvSaved.hemi; stage.ambient.intensity = termEnvSaved.amb; stage.sun.intensity = termEnvSaved.sun;
      stage.sun.castShadow = termEnvSaved.sunCast; stage.renderer.shadowMap.enabled = termEnvSaved.shadowOn;
      termEnvSaved = null;
    }
    try { stage?.stop(); } catch (_) {}
    canvas.style.display = 'none';
    if (toSelect) { setMode('select'); renderSelect(); window.scrollTo(0, 0); }
  }

  function resolveTermCollisions(nx, nz) {
    const R = 0.62; const cols = termWorld.colliders || [];
    for (const c of cols) {
      if (c.doorIdx != null && termOpened[c.doorIdx]) continue;
      if (c.r != null) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), min = c.r + R; if (d < min && d > 0.0001) { nx = c.x + dx / d * min; nz = c.z + dz / d * min; } }
      else if (c.hw != null) { const dx = nx - c.x, dz = nz - c.z, px = c.hw + R - Math.abs(dx), pz = c.hd + R - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) nx = c.x + Math.sign(dx || 1) * (c.hw + R); else nz = c.z + Math.sign(dz || 1) * (c.hd + R); } }
    }
    return { x: nx, z: nz };
  }

  function termUpdate(dt, t) {
    termTicks++;
    if (!termWorld || !termAvatar) return;
    if (termQuizBusy && !isModalOpen()) termQuizBusy = false;
    const paused = isQuizOpen() || isModalOpen();
    const mv = paused ? { mx: 0, mz: 0 } : getMove();
    const moving = Math.hypot(mv.mx, mv.mz) > 0.08;
    const SPEED = 5.6;
    if (moving) {
      let nx = termPos.x + mv.mx * SPEED * dt;
      let nz = termPos.z - mv.mz * SPEED * dt;
      const res = resolveTermCollisions(nx, nz); nx = res.x; nz = res.z;
      const b = termWorld.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx)); nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      termPos.x = nx; termPos.z = nz;
      const target = Math.atan2(mv.mx, -mv.mz);
      let diff = target - termPos.facing; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      termPos.facing += diff * Math.min(1, dt * 12);
      termPos.speed = SPEED;
    } else termPos.speed = 0;
    termAvatar.group.position.set(termPos.x, 0, termPos.z);
    termAvatar.group.rotation.y = termPos.facing;
    termAvatar.update(dt, { speed: termPos.speed, grounded: true, t });
    // 3인칭 추적 카메라 (복도 중앙을 따라 부드럽게)
    const cam = stage.camera;
    cam.position.x += (termPos.x * 0.55 - cam.position.x) * Math.min(1, dt * 5);
    cam.position.y += (3.85 - cam.position.y) * Math.min(1, dt * 5);
    cam.position.z += (termPos.z + 8.6 - cam.position.z) * Math.min(1, dt * 5);
    cam.lookAt(termPos.x * 0.65, 1.75, termPos.z - 2.0);
    // 문 상태등 발광 헤일로(스프라이트)가 카메라 바로 앞을 지날 때 화면을 가리지 않도록 가까우면 숨깁니다.
    if (termWorld.doors) termWorld.doors.forEach((d) => { if (d.halo) d.halo.visible = Math.abs(cam.position.z - d.halo.position.z) > 2.2; });
    // 플레이어 주변을 밝히는 실내 조명도 함께 따라옵니다.
    if (termWorld.playerLight) termWorld.playerLight.position.set(termPos.x, 5.3, termPos.z - 1.2);
    termWorld.update(dt, t);
    if (!paused) {
      const near = termFindNear();
      const changed = (near && (!termNear || near.kind !== termNear.kind || near.idx !== termNear.idx)) || (!near && termNear);
      if (changed) { termNear = near; updateTermPrompt(); }
    }
  }

  function termInteract() {
    if (mode !== 'terminal' || !termWorld || termQuizBusy) return;
    if (isModalOpen() || isQuizOpen()) return;
    const near = termNear || termFindNear();
    if (!near) return;
    unlockAudio();
    if (near.kind === 'door') { try { sfx.click(); } catch (_) {} openTermQuestion(near.idx); }
    else if (near.kind === 'portal') { try { sfx.go(); } catch (_) {} goPortal(); }
  }

  function openTermQuestion(idx) {
    if (termQuizBusy || idx !== termDoorIdx || idx >= ICN_DOORS.length) return;
    const d = ICN_DOORS[idx]; const zn = ICN_ZONES[idx];
    termQuizBusy = true;
    const html = `<div class="term-q notranslate" translate="no" data-door="${idx + 1}">
      <div class="tq-top"><span class="tq-badge">🚪 ${esc(t('문'))} ${idx + 1} / ${ICN_DOORS.length} · ${esc(t(zn.name))}</span></div>
      <h3 class="tq-question">Q. ${esc(t(d.q))}</h3>
      <div class="tq-opts" role="group">
        ${d.options.map((op, i) => `<button type="button" class="tq-opt" data-opt="${i}"><span class="tq-opt-no">${TERM_LETTERS[i]}</span><span class="tq-opt-text">${esc(t(op))}</span></button>`).join('')}
      </div>
      <div class="tq-result" id="tq-result" hidden></div>
      <div class="tq-foot"><button type="button" class="tq-close" id="tq-close">${esc(t('닫기'))}</button></div>
    </div>`;
    openModal(html, { cls: 'modal-term-q' });
    // 흐림(backdrop-filter)은 3D 화면 위에서 저사양 기기에 부담 → 이 모달에서는 끕니다
    const bd = document.querySelector('#modal-root .modal-backdrop');
    if (bd) { bd.style.backdropFilter = 'none'; bd.style.webkitBackdropFilter = 'none'; }
    const modal = document.querySelector('.modal-term-q');
    if (!modal) { termQuizBusy = false; return; }
    const resEl = modal.querySelector('#tq-result');
    const optBtns = Array.from(modal.querySelectorAll('.tq-opt'));
    let solved = false;
    modal.querySelector('#tq-close').addEventListener('click', () => { closeModal(); termQuizBusy = false; });
    optBtns.forEach((btn) => btn.addEventListener('click', () => {
      if (solved) return;
      const pick = Number(btn.dataset.opt);
      if (pick === d.answer) {
        solved = true;
        optBtns.forEach((b, i) => { b.disabled = true; if (i === d.answer) b.classList.add('correct'); });
        try { sfx.correct(); } catch (_) {}
        const wasLast = idx === ICN_DOORS.length - 1;
        unlockTermDoor(idx);
        resEl.hidden = false; resEl.className = 'tq-result ok';
        resEl.innerHTML = `<div class="tq-res-head">🎉 ${esc(t('정답이에요! 문이 열렸어요.'))}</div>
          <div class="tq-explain">${esc(t(d.explain))}</div>
          <button type="button" class="btn btn-hero tq-next" id="tq-next">${esc(t(wasLast ? '🌀 남산타워 실내관으로 이동할 준비 완료!' : '🚪 문 열기 · 다음 구역으로 →'))}</button>`;
        resEl.querySelector('#tq-next').addEventListener('click', () => {
          closeModal(); termQuizBusy = false;
          try { sfx.go(); } catch (_) {}
          toast(t(wasLast ? '🎉 5개 문을 모두 통과했어요! 빛나는 포털로 가세요!' : '✨ 문이 열렸어요! 다음 구역으로 가세요!'), 'ok', 2600);
        });
      } else {
        btn.classList.add('wrong'); btn.disabled = true;
        try { sfx.wrong(); } catch (_) {}
        resEl.hidden = false; resEl.className = 'tq-result bad';
        resEl.innerHTML = `<div class="tq-res-head">❌ ${esc(t('아쉬워요! 다시 도전해 보세요.'))}</div>
          <div class="tq-explain">${esc(t(d.explain))}</div>
          <button type="button" class="btn btn-hero tq-retry" id="tq-retry">🔄 ${esc(t('다시 도전하기'))}</button>`;
        resEl.querySelector('#tq-retry').addEventListener('click', () => {
          resEl.hidden = true; resEl.innerHTML = '';
          optBtns.forEach((b) => { b.disabled = false; b.classList.remove('wrong'); });
        });
      }
    }));
  }

  function unlockTermDoor(idx) {
    if (termOpened[idx]) return;
    termOpened[idx] = true;
    if (idx === termDoorIdx) termDoorIdx = idx + 1;
    const dr = termWorld && termWorld.doors[idx];
    if (dr) dr.unlock();
    termNear = null;
    termRenderHud();
    pushTermBroadcast('live'); // 📺 16:9 중계 — 문 통과·점수 즉시 반영
  }

  // 1호 문 5 통과 → '🌀 남산타워 실내관으로 이동!' → 새 2호 '남산타워 전망대 실내 미로형 3D 방탈출관' 입구로 바로 진입!
  function goPortal() {
    if (disposed) return;
    const c = currentCourse || COURSE_MAP.A; currentCourse = c;
    leaveTerminal(false);
    enterNamsan();
  }

  $('#dg-term-prompt').addEventListener('click', termInteract);
  $('#dg-term-back').addEventListener('click', () => { try { sfx.click(); } catch (_) {} leaveTerminal(true); });
  // 문·포털을 직접 눌러도 열림 (3D 클릭)
  canvas.addEventListener('click', (e) => {
    if (mode !== 'terminal' || !termWorld || isModalOpen() || isQuizOpen()) return;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, stage.camera);
    const hits = rc.intersectObjects(termWorld.group.children, true);
    for (const h of hits) {
      let cur = h.object; let dIdx = null; let isPortal = false;
      while (cur && cur !== termWorld.group) {
        if (cur.userData && cur.userData.termDoorIdx != null) { dIdx = cur.userData.termDoorIdx; break; }
        if (cur.userData && cur.userData.termPortal) { isPortal = true; break; }
        cur = cur.parent;
      }
      if (dIdx != null && dIdx === termDoorIdx && Math.abs(termPos.z - termWorld.doors[dIdx].z) < 8) { termNear = { kind: 'door', idx: dIdx }; termInteract(); return; }
      if (isPortal && termDoorIdx >= ICN_DOORS.length) { termNear = { kind: 'portal' }; termInteract(); return; }
    }
  });

  // ========================================================================
  // 🗼 독도는 한글땅 2호 — 남산타워 전망대 실내 미로형 3D 방탈출
  //   미로(벽·코너·테마 벽지)를 걸어 다니며 문 1~5(한국 상식 5문항)를 열고
  //   → '🌀 경복궁 궁궐 실내관으로 이동!' 포털 → 지금은 기존 인천 코스 다음 단계(A1 등)로 이어집니다.
  // ========================================================================
  const NAM_LETTERS = ['A', 'B', 'C', 'D'];
  const locOf = (o) => { if (!o) return ''; if (typeof o === 'string') return o; const lg = getLang(); return o[lg] || o.ko || ''; };

  function namsanGuideHtml() {
    if (namDoorIdx >= NAMSAN_DOORS.length) return esc(t('🎉 5개 문을 모두 통과했어요! 빛나는 포털로 가서 경복궁 궁궐 실내관으로 이동하세요!'));
    const zn = NAMSAN_ZONES[namDoorIdx];
    return `📍 ${esc(t('지금 갈 곳:'))} <b>🚪 ${esc(t('문'))} ${namDoorIdx + 1} · ${esc(t(zn.name))}</b><br><span class="dg-term-sub">${esc(t('빛나는 바닥 화살표를 따라가세요!'))}</span>`;
  }

  function namsanRenderHud() {
    const prog = $('#dg-nam-progress');
    if (prog) prog.innerHTML = NAMSAN_DOORS.map((d, i) => {
      const opened = namOpened[i]; const cur = i === namDoorIdx;
      return `<span class="dg-term-step ${opened ? 'done' : ''} ${cur ? 'cur' : ''}"><span class="dgts-no">${opened ? '✅' : i + 1}</span><span class="dgts-tx">${esc(t('문'))} ${i + 1}</span></span>`;
    }).join('<i class="dg-term-sep">›</i>');
    const guide = $('#dg-nam-guide');
    if (guide) guide.innerHTML = namsanGuideHtml();
    const pl = $('#dg-nam-player');
    const ct = countryOf(country);
    if (pl) pl.textContent = `🧑 ${name} · ${ct.flag} ${t(ct.name)}`;
    updateNamsanPrompt();
  }

  function namsanFindNear() {
    if (!namWorld) return null;
    if (namDoorIdx < NAMSAN_DOORS.length) {
      const zDoor = namWorld.doors[namDoorIdx].z;
      if (namPos.z > zDoor && namPos.z < zDoor + 2.6 && Math.abs(namPos.x) < 3.3) return { kind: 'door', idx: namDoorIdx };
    } else {
      const p = namWorld.portal.pos;
      if (Math.hypot(namPos.x - p.x, namPos.z - p.z) < 3.2) return { kind: 'portal' };
    }
    return null;
  }

  function updateNamsanPrompt() {
    const pe = $('#dg-nam-prompt'); if (!pe) return;
    const guide = $('#dg-nam-guide');
    const near = namNear;
    // 파란 [문 열기 · 문제 풀기] / [포털] 버튼이 떠 있을 때는 검은 '지금 갈 곳' 안내를 자동으로 숨겨요
    if (guide) guide.hidden = !!near;
    if (!near) { pe.hidden = true; return; }
    pe.hidden = false;
    if (near.kind === 'door') {
      const zn = NAMSAN_ZONES[near.idx];
      pe.style.setProperty('--pc', zn.accent || '#2f7df6');
      pe.innerHTML = `<span class="tp-main">${esc(t('🚪 문 열기 · 문제 풀기'))}</span><span class="tp-sub">${esc(t('문'))} ${near.idx + 1} / ${NAMSAN_DOORS.length} · ${esc(t(zn.name))}</span>`;
    } else {
      pe.style.setProperty('--pc', '#12b7d6');
      pe.innerHTML = `<span class="tp-main">${esc(t('🌀 경복궁 궁궐 실내관으로 이동!'))}</span><span class="tp-sub">${esc(t('경복궁 궁궐 실내관'))}</span>`;
    }
  }

  function namsanDisposeWorld() {
    if (namAvatar && stage) { try { stage.scene.remove(namAvatar.group); } catch (_) {} }
    namAvatar = null;
    if (namWorld && stage) { try { stage.scene.remove(namWorld.group); } catch (_) {} }
    if (namWorld) { try { namWorld.dispose(); } catch (_) {} }
    namWorld = null;
  }

  function enterNamsan() {
    readParticipant();
    const c = COURSE_MAP.A; if (!c) return;
    currentCourse = c;
    try { cancelQuiz(); } catch (_) {}
    cleanupGame();
    clearTimeout(travelTimer);
    // 1호 터미널 월드가 남아 있으면 정리 (직접 진입 디버그에서도 안전)
    if (termActive || termWorld) { try { leaveTerminal(false); } catch (_) {} }
    ensureStage();
    clearTravelWorld();
    namsanDisposeWorld();
    if (venueWorld) { stage.scene.remove(venueWorld.group); if (venueWorld.sky) stage.scene.remove(venueWorld.sky); try { venueWorld.dispose(); } catch (_) {} venueWorld = null; }
    if (venueAvatar) { stage.scene.remove(venueAvatar.group); venueAvatar = null; }
    // 월드 + 아바타
    namWorld = buildNamsanTower();
    stage.scene.add(namWorld.group);
    const prof = getProfile();
    namAvatar = createAvatar(prof.avatar, { name });
    namAvatar.group.scale.setScalar(1.08);
    stage.scene.add(namAvatar.group);
    namPos.x = namWorld.spawn.x; namPos.z = namWorld.spawn.z; namPos.y = 0; namPos.vy = 0; namPos.facing = namWorld.spawn.ry; namPos.speed = 0;
    namAvatar.group.position.set(namPos.x, 0, namPos.z);
    namAvatar.group.rotation.y = namPos.facing;
    namDoorIdx = 0; for (let i = 0; i < namOpened.length; i++) namOpened[i] = false;
    namNear = null; namQuizBusy = false; namActive = true; namOverview = false;
    namStartedAt = Date.now(); pushNamBroadcast('live'); startNamBeat(); // 📺 16:9 중계 실시간 연동
    // 밤 야경 실내 조명으로 전환 (기존 조명 값은 저장했다가 나갈 때 복원)
    namEnvSaved = {
      fog: stage.scene.fog, env: stage.scene.environment,
      hemi: stage.hemi.intensity, hemiCol: stage.hemi.color.getHex(), amb: stage.ambient.intensity,
      sun: stage.sun.intensity, sunCol: stage.sun.color.getHex(), sunCast: stage.sun.castShadow,
      shadowOn: stage.renderer.shadowMap.enabled,
    };
    stage.scene.fog = new THREE.Fog('#0a1226', 22, 80);
    stage.scene.environment = namWorld.envMap;
    stage.hemi.color.set('#cfe0ff'); stage.hemi.intensity = 0.72;
    stage.ambient.intensity = 0.52;
    stage.sun.color.set('#bcd2ff'); stage.sun.intensity = 0.78;
    stage.sun.castShadow = false; stage.renderer.shadowMap.enabled = false;
    stage.sun.position.set(namPos.x + 6, 18, namPos.z + 8); stage.sun.target.position.set(namPos.x, 0, namPos.z - 4);
    canvas.style.display = 'block';
    const ttl = $('#dg-nam-title');
    if (ttl) ttl.innerHTML = `🗼 ${esc(t('남산타워 전망대 실내 3D 방탈출'))}`;
    namsanRenderHud();
    const cam = stage.camera;
    cam.position.set(namPos.x, 3.7, namPos.z + 5.6); cam.lookAt(namPos.x, 2.05, namPos.z - 3.2);
    setMode('namsan');
    try { stage.resize(); } catch (_) {}
    stage.start();
    window.__namStage = stage; window.__namWorld = namWorld;
    toast(t('🗼 남산타워 전망대 실내 3D 방탈출에 입장했어요! 바닥 화살표를 따라가세요.'), 'ok', 3200);
  }

  function leaveNamsan(toSelect = true) {
    namActive = false; namQuizBusy = false; namNear = null; namOverview = false;
    stopNamBeat(); pushNamBroadcast('ended'); // 📺 16:9 중계 종료 반영
    keys.clear(); joy.x = 0; joy.y = 0;
    namsanDisposeWorld();
    if (namEnvSaved && stage) {
      stage.scene.fog = namEnvSaved.fog; stage.scene.environment = namEnvSaved.env;
      stage.hemi.intensity = namEnvSaved.hemi; stage.hemi.color.setHex(namEnvSaved.hemiCol); stage.ambient.intensity = namEnvSaved.amb;
      stage.sun.intensity = namEnvSaved.sun; stage.sun.color.setHex(namEnvSaved.sunCol); stage.sun.castShadow = namEnvSaved.sunCast;
      stage.renderer.shadowMap.enabled = namEnvSaved.shadowOn;
      namEnvSaved = null;
    }
    try { stage?.stop(); } catch (_) {}
    canvas.style.display = 'none';
    if (toSelect) { setMode('select'); renderSelect(); window.scrollTo(0, 0); }
  }

  function resolveNamsanCollisions(nx, nz) {
    const R = 0.62; const cols = namWorld.colliders || [];
    for (const c of cols) {
      if (c.doorIdx != null && namOpened[c.doorIdx]) continue;
      if (c.r != null) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), min = c.r + R; if (d < min && d > 0.0001) { nx = c.x + dx / d * min; nz = c.z + dz / d * min; } }
      else if (c.hw != null) { const dx = nx - c.x, dz = nz - c.z, px = c.hw + R - Math.abs(dx), pz = c.hd + R - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) nx = c.x + Math.sign(dx || 1) * (c.hw + R); else nz = c.z + Math.sign(dz || 1) * (c.hd + R); } }
    }
    return { x: nx, z: nz };
  }

  function namsanUpdate(dt, t) {
    namTicks++;
    if (!namWorld || !namAvatar) return;
    if (namQuizBusy && !isModalOpen()) namQuizBusy = false;
    const paused = isQuizOpen() || isModalOpen();
    const mv = paused ? { mx: 0, mz: 0 } : getMove();
    const moving = Math.hypot(mv.mx, mv.mz) > 0.08;
    const SPEED = 5.6;
    if (moving) {
      let nx = namPos.x + mv.mx * SPEED * dt;
      let nz = namPos.z - mv.mz * SPEED * dt;
      const res = resolveNamsanCollisions(nx, nz); nx = res.x; nz = res.z;
      const b = namWorld.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx)); nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      namPos.x = nx; namPos.z = nz;
      const target = Math.atan2(mv.mx, -mv.mz);
      let diff = target - namPos.facing; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      namPos.facing += diff * Math.min(1, dt * 12);
      namPos.speed = SPEED;
    } else namPos.speed = 0;
    namAvatar.group.position.set(namPos.x, 0, namPos.z);
    namAvatar.group.rotation.y = namPos.facing;
    namAvatar.update(dt, { speed: namPos.speed, grounded: true, t });
    // 3인칭 추적 카메라 (미로 파티션을 넘어 보는 높이·거리)
    const cam = stage.camera;
    if (!namOverview) {
      cam.position.x += (namPos.x - cam.position.x) * Math.min(1, dt * 5.5);
      cam.position.y += (3.7 - cam.position.y) * Math.min(1, dt * 5);
      cam.position.z += (namPos.z + 5.6 - cam.position.z) * Math.min(1, dt * 5);
      cam.lookAt(namPos.x, 2.05, namPos.z - 3.2);
    }
    if (namWorld.playerLight) namWorld.playerLight.position.set(namPos.x, 4.4, namPos.z - 0.8);
    namWorld.update(dt, t, stage.camera, namPos.x, namPos.z);
    // 문 상태등 헤일로가 카메라 바로 앞을 지날 때 화면을 가리지 않도록 가까우면 숨깁니다
    if (namWorld.doors) namWorld.doors.forEach((d) => { if (d.halo) d.halo.visible = Math.abs(cam.position.z - d.halo.position.z) > 2.4; });
    if (!paused && !namOverview) {
      const near = namsanFindNear();
      const changed = (near && (!namNear || near.kind !== namNear.kind || near.idx !== namNear.idx)) || (!near && namNear);
      if (changed) { namNear = near; updateNamsanPrompt(); }
    }
  }

  function namsanInteract() {
    if (mode !== 'namsan' || !namWorld || namQuizBusy) return;
    if (isModalOpen() || isQuizOpen()) return;
    const near = namNear || namsanFindNear();
    if (!near) return;
    unlockAudio();
    if (near.kind === 'door') { try { sfx.click(); } catch (_) {} openNamsanQuestion(near.idx); }
    else if (near.kind === 'portal') { try { sfx.go(); } catch (_) {} namsanGoPortal(); }
  }

  function openNamsanQuestion(idx) {
    if (namQuizBusy || idx !== namDoorIdx || idx >= NAMSAN_DOORS.length) return;
    const d = NAMSAN_DOORS[idx]; const zn = NAMSAN_ZONES[idx];
    namQuizBusy = true;
    const html = `<div class="term-q notranslate" translate="no" data-door="${idx + 1}">
      <div class="tq-top"><span class="tq-badge">🚪 ${esc(t('문'))} ${idx + 1} / ${NAMSAN_DOORS.length} · ${esc(t(zn.name))}</span></div>
      <h3 class="tq-question">Q. ${esc(locOf(d.question))}</h3>
      <div class="tq-opts" role="group">
        ${d.choices.map((op, i) => `<button type="button" class="tq-opt" data-opt="${i}"><span class="tq-opt-no">${NAM_LETTERS[i]}</span><span class="tq-opt-text">${esc(locOf(op))}</span></button>`).join('')}
      </div>
      <div class="tq-result" id="tq-result" hidden></div>
      <div class="tq-foot"><button type="button" class="tq-close" id="tq-close">${esc(t('닫기'))}</button></div>
    </div>`;
    openModal(html, { cls: 'modal-term-q' });
    // 흐림(backdrop-filter)은 3D 화면 위에서 저사양 기기에 부담 → 이 모달에서는 끕니다
    const bd = document.querySelector('#modal-root .modal-backdrop');
    if (bd) { bd.style.backdropFilter = 'none'; bd.style.webkitBackdropFilter = 'none'; }
    const modal = document.querySelector('.modal-term-q');
    if (!modal) { namQuizBusy = false; return; }
    const resEl = modal.querySelector('#tq-result');
    const optBtns = Array.from(modal.querySelectorAll('.tq-opt'));
    let solved = false;
    modal.querySelector('#tq-close').addEventListener('click', () => { closeModal(); namQuizBusy = false; });
    optBtns.forEach((btn) => btn.addEventListener('click', () => {
      if (solved) return;
      const pick = Number(btn.dataset.opt);
      if (pick === d.answerIndex) {
        solved = true;
        optBtns.forEach((b, i) => { b.disabled = true; if (i === d.answerIndex) b.classList.add('correct'); });
        try { sfx.correct(); } catch (_) {}
        const wasLast = idx === NAMSAN_DOORS.length - 1;
        unlockNamsanDoor(idx);
        resEl.hidden = false; resEl.className = 'tq-result ok';
        resEl.innerHTML = `<div class="tq-res-head">🎉 ${esc(t('정답이에요! 문이 열렸어요.'))}</div>
          <div class="tq-explain">${esc(locOf(d.explanation))}</div>
          <button type="button" class="btn btn-hero tq-next" id="tq-next">${esc(t(wasLast ? '🌀 경복궁 궁궐 실내관으로 이동할 준비 완료!' : '🚪 문 열기 · 다음 구역으로 →'))}</button>`;
        resEl.querySelector('#tq-next').addEventListener('click', () => {
          closeModal(); namQuizBusy = false;
          try { sfx.go(); } catch (_) {}
          toast(t(wasLast ? '🎉 5개 문을 모두 통과했어요! 빛나는 포털로 가세요!' : '✨ 문이 열렸어요! 다음 구역으로 가세요!'), 'ok', 2600);
        });
      } else {
        btn.classList.add('wrong'); btn.disabled = true;
        try { sfx.wrong(); } catch (_) {}
        resEl.hidden = false; resEl.className = 'tq-result bad';
        resEl.innerHTML = `<div class="tq-res-head">❌ ${esc(t('아쉬워요! 다시 도전해 보세요.'))}</div>
          <div class="tq-explain">${esc(locOf(d.explanation))}</div>
          <button type="button" class="btn btn-hero tq-retry" id="tq-retry">🔄 ${esc(t('다시 도전하기'))}</button>`;
        resEl.querySelector('#tq-retry').addEventListener('click', () => {
          resEl.hidden = true; resEl.innerHTML = '';
          optBtns.forEach((b) => { b.disabled = false; b.classList.remove('wrong'); });
        });
      }
    }));
  }

  function unlockNamsanDoor(idx) {
    if (namOpened[idx]) return;
    namOpened[idx] = true;
    if (idx === namDoorIdx) namDoorIdx = idx + 1;
    const dr = namWorld && namWorld.doors[idx];
    if (dr) dr.unlock();
    namNear = null;
    namsanRenderHud();
    pushNamBroadcast('live'); // 📺 16:9 중계 — 문 통과·점수 즉시 반영
  }

  // 2호 문 5 통과 → '🌀 경복궁 궁궐 실내관으로 이동!' → 지금은 기존 인천 출발 코스의 다음 단계(A1 남산 → A2 경복궁 → 울릉도 → 독도 행사장)로 이어져 완주가 막히지 않습니다.
  function namsanGoPortal() {
    if (disposed) return;
    const c = currentCourse || COURSE_MAP.A; currentCourse = c;
    try { recordDokdoMission(profile0.pid, { name, country, course: c.id, missionId: 'N2', gameId: 'namsan-escape', success: true, correct: 5, asked: 5, score: 5 }); } catch (_) {}
    leaveNamsan(false);
    showTravelScene('seoulstation', {
      transport: t('🚇 전철 타고'), place: t('🏯 경복궁 광화문'), ms: 2200,
      onDone: () => {
        if (disposed) return;
        const i2 = currentSegmentIndex();
        if (i2 < c.missions.length) startMission(c.missions[i2].id);
        else { renderCourse(); setMode('course'); window.scrollTo(0, 0); }
      },
    });
    toast(t('🏯 경복궁 궁궐 실내관으로 이동합니다!'), 'ok', 2400);
  }

  $('#dg-nam-prompt').addEventListener('click', namsanInteract);
  $('#dg-nam-back').addEventListener('click', () => { try { sfx.click(); } catch (_) {} leaveNamsan(true); });
  canvas.addEventListener('click', (e) => {
    if (mode !== 'namsan' || !namWorld || isModalOpen() || isQuizOpen()) return;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, stage.camera);
    const hits = rc.intersectObjects(namWorld.group.children, true);
    for (const h of hits) {
      let cur = h.object; let dIdx = null; let isPortal = false;
      while (cur && cur !== namWorld.group) {
        if (cur.userData && cur.userData.namDoorIdx != null) { dIdx = cur.userData.namDoorIdx; break; }
        if (cur.userData && cur.userData.namPortal) { isPortal = true; break; }
        cur = cur.parent;
      }
      if (dIdx != null && dIdx === namDoorIdx && Math.abs(namPos.z - namWorld.doors[dIdx].z) < 8 && Math.abs(namPos.x) < 4.2) { namNear = { kind: 'door', idx: dIdx }; namsanInteract(); return; }
      if (isPortal && namDoorIdx >= NAMSAN_DOORS.length) { namNear = { kind: 'portal' }; namsanInteract(); return; }
    }
  });

  // ========================================================================
  // 🎪 독도는 한글땅 5호(본선) — 독도 앞마당 메인 무대 광장 3D
  //   · 실사 독도 파노라마(낮/노을) 무대 광장에서 주요 포인트 5곳(Q1~Q5)의
  //     독도 + 한국어 기초 5문항(7개국어)을 풀면 꽃가루·조명 폭죽 + 노을 피날레 + 완료 인증 배지!
  // ========================================================================
  const STG_LETTERS = ['A', 'B', 'C', 'D'];

  // 📺 16:9 중계(#/dokdo-broadcast?course=stage) 실시간 연동
  function pushStageBroadcast(status = 'live') {
    try {
      publishDokdoState(makePlayState({
        course: 'stage', doorIdx: stgSpotIdx, opened: stgOpened,
        startedAt: stgStartedAt || Date.now(), name: name || '명예 탐험가', status,
      }));
    } catch (_) {}
  }
  function startStageBeat() {
    stopStageBeat();
    stgBeat = setInterval(() => { if (stgActive && stgSpotIdx < DOKDO_STAGE_SPOTS.length) pushStageBroadcast('live'); }, 1000);
  }
  function stopStageBeat() { if (stgBeat) { clearInterval(stgBeat); stgBeat = null; } }

  function stageRenderTimeBtn() {
    const b = $('#dg-stage-time'); if (!b) return;
    const sun = !!(stgWorld && stgWorld.isSunset);
    b.textContent = sun ? t('🌅 노을') : t('☀️ 낮');
    b.setAttribute('aria-pressed', sun ? 'true' : 'false');
  }

  function stageGuideHtml() {
    if (stgSpotIdx >= DOKDO_STAGE_SPOTS.length) return esc(t('🎉 본선 5문항을 모두 통과했어요! 노을 피날레 무대가 완성되었어요!'));
    const zn = DOKDO_STAGE_ZONES[stgSpotIdx];
    return `📍 ${esc(t('지금 갈 곳:'))} <b>Q${stgSpotIdx + 1} · ${esc(locOf(zn.loc))}</b><br><span class="dg-term-sub">${esc(t('빛나는 바닥 화살표를 따라가세요!'))}</span>`;
  }

  function stageRenderHud() {
    const prog = $('#dg-stage-progress');
    if (prog) prog.innerHTML = DOKDO_STAGE_SPOTS.map((d, i) => {
      const opened = stgOpened[i]; const cur = i === stgSpotIdx;
      return `<span class="dg-term-step ${opened ? 'done' : ''} ${cur ? 'cur' : ''}"><span class="dgts-no">${opened ? '✅' : i + 1}</span><span class="dgts-tx">Q${i + 1}</span></span>`;
    }).join('<i class="dg-term-sep">›</i>');
    const guide = $('#dg-stage-guide');
    if (guide) guide.innerHTML = stageGuideHtml();
    const pl = $('#dg-stage-player');
    const ct = countryOf(country);
    if (pl) pl.textContent = `🧑 ${name} · ${ct.flag} ${t(ct.name)}`;
    const ttl = $('#dg-stage-title');
    if (ttl) ttl.innerHTML = `🎪 ${esc(t('독도 앞마당 메인 무대 광장'))}`;
    stageRenderTimeBtn();
    updateStagePrompt();
  }

  function stageFindNear() {
    if (!stgWorld) return null;
    if (stgSpotIdx < DOKDO_STAGE_SPOTS.length) {
      const s = DOKDO_STAGE_SPOTS[stgSpotIdx];
      if (Math.hypot(stgPos.x - s.x, stgPos.z - s.z) < (s.radius || 2.7)) return { kind: 'quiz', idx: stgSpotIdx };
    }
    return null;
  }

  function updateStagePrompt() {
    const pe = $('#dg-stage-prompt'); if (!pe) return;
    const guide = $('#dg-stage-guide');
    const near = stgNear;
    // 파란 [본선 문제 풀기] 버튼이 뜰 때는 검은 '지금 갈 곳' 배지를 자동 숨김 (겹침 0)
    if (guide) guide.hidden = !!near;
    if (!near) { pe.hidden = true; return; }
    pe.hidden = false;
    const zn = DOKDO_STAGE_ZONES[near.idx];
    pe.style.setProperty('--pc', zn.accent || '#2f7df6');
    pe.innerHTML = `<span class="tp-main">${esc(t('🎤 본선 문제 풀기'))}</span><span class="tp-sub">Q${near.idx + 1} / ${DOKDO_STAGE_SPOTS.length} · ${esc(locOf(zn.loc))}</span>`;
  }

  function stgDisposeWorld() {
    if (stgAvatar && stage) { try { stage.scene.remove(stgAvatar.group); } catch (_) {} }
    stgAvatar = null;
    if (stgWorld && stage) { try { stage.scene.remove(stgWorld.group); } catch (_) {} }
    if (stgWorld) { try { stgWorld.dispose(); } catch (_) {} }
    stgWorld = null;
    try { if (window.__stageWorld) delete window.__stageWorld; } catch (_) {}
  }

  function enterStage() {
    readParticipant();
    try { cancelQuiz(); } catch (_) {}
    cleanupGame();
    clearTimeout(travelTimer);
    if (termActive || termWorld) { try { leaveTerminal(false); } catch (_) {} }
    if (namActive || namWorld) { try { leaveNamsan(false); } catch (_) {} }
    ensureStage();
    clearTravelWorld();
    stgDisposeWorld();
    if (venueWorld) { stage.scene.remove(venueWorld.group); if (venueWorld.sky) stage.scene.remove(venueWorld.sky); try { venueWorld.dispose(); } catch (_) {} venueWorld = null; }
    if (venueAvatar) { stage.scene.remove(venueAvatar.group); venueAvatar = null; }
    // 월드 + 아바타
    stgWorld = buildDokdoStage();
    stage.scene.add(stgWorld.group);
    const prof = getProfile();
    stgAvatar = createAvatar(prof.avatar, { name });
    stgAvatar.group.scale.setScalar(1.08);
    stage.scene.add(stgAvatar.group);
    stgPos.x = stgWorld.spawn.x; stgPos.z = stgWorld.spawn.z; stgPos.y = 0; stgPos.vy = 0; stgPos.facing = stgWorld.spawn.ry; stgPos.speed = 0;
    stgAvatar.group.position.set(stgPos.x, 0, stgPos.z);
    stgAvatar.group.rotation.y = stgPos.facing;
    stgSpotIdx = 0; for (let i = 0; i < stgOpened.length; i++) stgOpened[i] = false;
    stgNear = null; stgQuizBusy = false; stgActive = true;
    stgStartedAt = Date.now(); pushStageBroadcast('live'); startStageBeat(); // 📺 16:9 중계 실시간 연동
    // 야외 주광 조명으로 전환 (기존 조명 값은 저장했다가 나갈 때 복원)
    stgEnvSaved = {
      fog: stage.scene.fog, env: stage.scene.environment,
      hemi: stage.hemi.intensity, hemiCol: stage.hemi.color.getHex(), amb: stage.ambient.intensity,
      sun: stage.sun.intensity, sunCol: stage.sun.color.getHex(), sunCast: stage.sun.castShadow,
      shadowOn: stage.renderer.shadowMap.enabled,
    };
    stage.sun.castShadow = false; stage.renderer.shadowMap.enabled = false;
    stgWorld.setTimeMode(false, true);
    stgWorld.applyToStage(stage, true);
    canvas.style.display = 'block';
    stageRenderHud();
    const cam = stage.camera;
    cam.position.set(stgPos.x * 0.55, 4.3, stgPos.z + 8.8);
    cam.lookAt(stgPos.x * 0.6, 2.9, stgPos.z - 5.5);
    setMode('stage');
    try { stage.resize(); } catch (_) {}
    stage.start();
    window.__stageWorld = stgWorld; window.__stageStage = stage;
    toast(t('🎪 독도 앞마당 메인 무대 광장에 입장했어요! 바닥 화살표를 따라가세요.'), 'ok', 3200);
  }

  function leaveStage(toSelect = true) {
    stgActive = false; stgQuizBusy = false; stgNear = null;
    stopStageBeat(); pushStageBroadcast('ended'); // 📺 16:9 중계 종료 반영
    keys.clear(); joy.x = 0; joy.y = 0;
    stgDisposeWorld();
    if (stgEnvSaved && stage) {
      stage.scene.fog = stgEnvSaved.fog; stage.scene.environment = stgEnvSaved.env;
      stage.hemi.intensity = stgEnvSaved.hemi; stage.hemi.color.setHex(stgEnvSaved.hemiCol); stage.ambient.intensity = stgEnvSaved.amb;
      stage.sun.intensity = stgEnvSaved.sun; stage.sun.color.setHex(stgEnvSaved.sunCol); stage.sun.castShadow = stgEnvSaved.sunCast;
      stage.renderer.shadowMap.enabled = stgEnvSaved.shadowOn;
      stgEnvSaved = null;
    }
    try { stage?.stop(); } catch (_) {}
    canvas.style.display = 'none';
    if (toSelect) { setMode('select'); renderSelect(); window.scrollTo(0, 0); }
  }

  function resolveStageCollisions(nx, nz) {
    const R = 0.62; const cols = stgWorld.colliders || [];
    for (const c of cols) {
      if (c.r != null) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), min = c.r + R; if (d < min && d > 0.0001) { nx = c.x + dx / d * min; nz = c.z + dz / d * min; } }
      else if (c.hw != null) { const dx = nx - c.x, dz = nz - c.z, px = c.hw + R - Math.abs(dx), pz = c.hd + R - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) nx = c.x + Math.sign(dx || 1) * (c.hw + R); else nz = c.z + Math.sign(dz || 1) * (c.hd + R); } }
    }
    return { x: nx, z: nz };
  }

  function stageUpdate(dt, t) {
    stgTicks++;
    if (!stgWorld || !stgAvatar) return;
    if (stgQuizBusy && !isModalOpen()) stgQuizBusy = false;
    const paused = isQuizOpen() || isModalOpen();
    const mv = paused ? { mx: 0, mz: 0 } : getMove();
    const moving = Math.hypot(mv.mx, mv.mz) > 0.08;
    const SPEED = 6.2;
    if (moving) {
      let nx = stgPos.x + mv.mx * SPEED * dt;
      let nz = stgPos.z - mv.mz * SPEED * dt;
      const res = resolveStageCollisions(nx, nz); nx = res.x; nz = res.z;
      const b = stgWorld.bounds;
      nx = Math.max(b.minX, Math.min(b.maxX, nx)); nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      stgPos.x = nx; stgPos.z = nz;
      const target = Math.atan2(mv.mx, -mv.mz);
      let diff = target - stgPos.facing; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      stgPos.facing += diff * Math.min(1, dt * 12);
      stgPos.speed = SPEED;
    } else stgPos.speed = 0;
    stgAvatar.group.position.set(stgPos.x, 0, stgPos.z);
    stgAvatar.group.rotation.y = stgPos.facing;
    stgAvatar.update(dt, { speed: stgPos.speed, grounded: true, t });
    // 3인칭 광장 추적 카메라 (무대·파노라마·태극기가 한눈에)
    const cam = stage.camera;
    cam.position.x += (stgPos.x * 0.55 - cam.position.x) * Math.min(1, dt * 5);
    cam.position.y += (4.3 - cam.position.y) * Math.min(1, dt * 5);
    cam.position.z += (stgPos.z + 8.8 - cam.position.z) * Math.min(1, dt * 5);
    cam.lookAt(stgPos.x * 0.6, 2.9, stgPos.z - 5.5);
    stgWorld.update(dt, t, cam, stgPos.x, stgPos.z);
    stgWorld.applyToStage(stage, false);
    if (!paused) {
      const near = stageFindNear();
      const changed = (near && (!stgNear || near.kind !== stgNear.kind || near.idx !== stgNear.idx)) || (!near && stgNear);
      if (changed) { stgNear = near; updateStagePrompt(); }
    }
  }

  function stageInteract() {
    if (mode !== 'stage' || !stgWorld || stgQuizBusy) return;
    if (isModalOpen() || isQuizOpen()) return;
    const near = stgNear || stageFindNear();
    if (!near) return;
    unlockAudio();
    if (near.kind === 'quiz') { try { sfx.click(); } catch (_) {} openStageQuestion(near.idx); }
  }

  function openStageQuestion(idx) {
    if (stgQuizBusy || idx !== stgSpotIdx || idx >= DOKDO_STAGE_QUESTIONS.length) return;
    const d = DOKDO_STAGE_QUESTIONS[idx]; const zn = DOKDO_STAGE_ZONES[idx];
    stgQuizBusy = true;
    const html = `<div class="term-q notranslate" translate="no" data-spot="${idx + 1}">
      <div class="tq-top"><span class="tq-badge">Q${idx + 1} / ${DOKDO_STAGE_QUESTIONS.length} · ${esc(locOf(zn.loc))}</span></div>
      <h3 class="tq-question">Q. ${esc(locOf(d.question))}</h3>
      <div class="tq-opts" role="group">
        ${d.choices.map((op, i) => `<button type="button" class="tq-opt" data-opt="${i}"><span class="tq-opt-no">${STG_LETTERS[i]}</span><span class="tq-opt-text">${esc(locOf(op))}</span></button>`).join('')}
      </div>
      <div class="tq-result" id="tq-result" hidden></div>
      <div class="tq-foot"><button type="button" class="tq-close" id="tq-close">${esc(t('닫기'))}</button></div>
    </div>`;
    openModal(html, { cls: 'modal-term-q' });
    const bd = document.querySelector('#modal-root .modal-backdrop');
    if (bd) { bd.style.backdropFilter = 'none'; bd.style.webkitBackdropFilter = 'none'; }
    const modal = document.querySelector('.modal-term-q');
    if (!modal) { stgQuizBusy = false; return; }
    const resEl = modal.querySelector('#tq-result');
    const optBtns = Array.from(modal.querySelectorAll('.tq-opt'));
    let solved = false;
    modal.querySelector('#tq-close').addEventListener('click', () => { closeModal(); stgQuizBusy = false; });
    optBtns.forEach((btn) => btn.addEventListener('click', () => {
      if (solved) return;
      const pick = Number(btn.dataset.opt);
      if (pick === d.answerIndex) {
        solved = true;
        optBtns.forEach((b, i) => { b.disabled = true; if (i === d.answerIndex) b.classList.add('correct'); });
        try { sfx.correct(); } catch (_) {}
        const wasLast = idx === DOKDO_STAGE_QUESTIONS.length - 1;
        unlockStageSpot(idx);
        resEl.hidden = false; resEl.className = 'tq-result ok';
        resEl.innerHTML = `<div class="tq-res-head">🎉 ${esc(t('정답이에요! 문이 열렸어요.'))}</div>
          <div class="tq-explain">${esc(locOf(d.explanation))}</div>
          <button type="button" class="btn btn-hero tq-next" id="tq-next">${esc(t(wasLast ? '🌅 노을 피날레 시작!' : '🚪 다음 포인트로 →'))}</button>`;
        resEl.querySelector('#tq-next').addEventListener('click', () => {
          closeModal(); stgQuizBusy = false;
          try { sfx.go(); } catch (_) {}
          if (wasLast) startStageFinale();
          else toast(t('✨ 정답이에요! 노을로 향하는 불빛 화살표를 따라가세요!'), 'ok', 2400);
        });
      } else {
        btn.classList.add('wrong'); btn.disabled = true;
        try { sfx.wrong(); } catch (_) {}
        resEl.hidden = false; resEl.className = 'tq-result bad';
        resEl.innerHTML = `<div class="tq-res-head">❌ ${esc(t('아쉬워요! 다시 도전해 보세요.'))}</div>
          <div class="tq-explain">${esc(locOf(d.explanation))}</div>
          <button type="button" class="btn btn-hero tq-retry" id="tq-retry">🔄 ${esc(t('다시 도전하기'))}</button>`;
        resEl.querySelector('#tq-retry').addEventListener('click', () => {
          resEl.hidden = true; resEl.innerHTML = '';
          optBtns.forEach((b) => { b.disabled = false; b.classList.remove('wrong'); });
        });
      }
    }));
  }

  function unlockStageSpot(idx) {
    if (stgOpened[idx]) return;
    stgOpened[idx] = true;
    if (idx === stgSpotIdx) stgSpotIdx = idx + 1;
    if (stgWorld) stgWorld.markSolved(idx);
    stgNear = null;
    stageRenderHud();
    pushStageBroadcast('live'); // 📺 16:9 중계 — 진행률 즉시 반영
  }

  function drawStageBadge() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 720;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 720, 720);
    // 리본 (메달 뒤)
    g.fillStyle = '#d32f2f'; g.beginPath(); g.moveTo(238, 90); g.lineTo(300, 250); g.lineTo(360, 200); g.lineTo(300, 58); g.closePath(); g.fill();
    g.fillStyle = '#1a4fa0'; g.beginPath(); g.moveTo(482, 90); g.lineTo(420, 250); g.lineTo(360, 200); g.lineTo(420, 58); g.closePath(); g.fill();
    // 금메달
    const gr = g.createRadialGradient(360, 280, 40, 360, 360, 300);
    gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, '#ffd23c'); gr.addColorStop(1, '#c98a00');
    g.fillStyle = gr; g.beginPath(); g.arc(360, 360, 258, 0, Math.PI * 2); g.fill();
    g.lineWidth = 14; g.strokeStyle = '#8a5a00'; g.stroke();
    g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(360, 360, 234, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#0d2a5c'; g.beginPath(); g.arc(360, 360, 206, 0, Math.PI * 2); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#ffd23c'; g.beginPath(); g.arc(360, 360, 192, 0, Math.PI * 2); g.stroke();
    drawTaegeukgi(g, 360, 256, 164);
    g.fillStyle = '#ffd23c'; g.font = '900 110px "Pretendard","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('5 / 5', 360, 390);
    g.fillStyle = '#ffffff'; g.font = '900 35px "Pretendard","Noto Sans KR",sans-serif'; g.fillText('독도는 한글땅 본선 완주', 360, 482);
    g.fillStyle = '#9be4ff'; g.font = '800 20px Arial,sans-serif'; g.fillText('DOKDO IS KOREAN LAND · FINALS', 360, 522);
    g.fillStyle = '#12224e'; g.font = '900 40px "Pretendard","Noto Sans KR",sans-serif'; g.fillText(`${name} 님`, 360, 650);
    g.fillStyle = '#4a5c86'; g.font = '700 24px "Pretendard","Noto Sans KR",sans-serif'; g.fillText(`${new Date().toLocaleDateString('ko-KR')} · 의왕시 × 의왕시 독도사랑회`, 360, 692);
    return c;
  }

  function showStageBadgeModal() {
    const dataUrl = drawStageBadge().toDataURL('image/png');
    openModal(`<div class="cert-modal stage-badge-modal notranslate" translate="no">
      <div class="cert-emoji">🏅</div>
      <h2>${esc(t('🏅 독도는 한글땅 본선 완주 인증 배지'))}</h2>
      <p class="cert-sub">${esc(t('5문항을 모두 맞혀 노을 피날레 무대를 완성했어요!'))}</p>
      <img class="cert-preview" src="${dataUrl}" alt="Dokdo finals completion badge">
      <div class="photo-actions">
        <button type="button" class="btn btn-hero" id="stg-badge-save">${esc(t('🖼 배지 이미지 저장(PNG)'))}</button>
        <button type="button" class="btn btn-white" id="stg-badge-cert">${esc(t('🏅 명예 방문 인증서 받기'))}</button>
        <button type="button" class="btn btn-white" id="stg-badge-close">${esc(t('닫기'))}</button>
      </div>
    </div>`);
    const bsave = document.querySelector('#stg-badge-save');
    if (bsave) bsave.addEventListener('click', () => { downloadDataUrl(dataUrl, `독도는한글땅_본선완주배지_${name}.png`); toast(t('배지 이미지를 저장했어요! 🏅'), 'ok'); });
    const bcert = document.querySelector('#stg-badge-cert');
    if (bcert) bcert.addEventListener('click', () => { closeModal(); openCertificateFlow(); });
    const bclose = document.querySelector('#stg-badge-close');
    if (bclose) bclose.addEventListener('click', closeModal);
  }

  function startStageFinale() {
    if (!stgWorld) return;
    stgWorld.setTimeMode(true); // 🌅 노을 피날레로 전환
    stgWorld.celebrate();
    stageRenderHud();
    try { recordDokdoMission(profile0.pid, { name, country, course: (currentCourse && currentCourse.id) || 'A', missionId: 'STAGE', gameId: 'dokdo-stage', success: true, correct: 5, asked: 5, score: 5 }); } catch (_) {}
    try { recordDokdoArrival(profile0.pid, { venue: true }); } catch (_) {}
    pushStageBroadcast('finished');
    toast(t('🎉 본선 5문항 완주! 노을 피날레가 시작됩니다!'), 'ok', 3000);
    setTimeout(() => { if (!disposed && mode === 'stage') showStageBadgeModal(); }, 1400);
  }

  function toggleStageTime() {
    if (!stgWorld) return;
    try { sfx.click(); } catch (_) {}
    const next = !stgWorld.isSunset;
    stgWorld.setTimeMode(next);
    stageRenderTimeBtn();
    toast(t(next ? '🌅 노을 모드로 전환했어요!' : '☀️ 낮 모드로 전환했어요!'), 'ok', 1600);
  }

  $('#dg-stage-prompt').addEventListener('click', stageInteract);
  $('#dg-stage-back').addEventListener('click', () => { try { sfx.click(); } catch (_) {} leaveStage(true); });
  $('#dg-stage-time').addEventListener('click', toggleStageTime);
  $('#dg-stage-cert').addEventListener('click', openCertificateFlow);

  // ---------------- 이벤트 연결 ----------------
  $('#dg-photo-credit').addEventListener('click', openLicenseModal);
  $('#dg-license-btn').addEventListener('click', openLicenseModal);
  $('#dg-license-btn2').addEventListener('click', openLicenseModal);
  $('#dg-venue-direct').addEventListener('click', () => { readParticipant(); currentCourse = null; enterVenue('select'); });
  $('#dg-stage-direct').addEventListener('click', () => { readParticipant(); unlockAudio(); try { sfx.click(); } catch (_) {} enterStage(); });

  renderSelect();
  setMode('select');
  // ?view=stage (또는 ?stage=1) 로 바로 입장 — 행사날 참가자 1클룩 연결
  try {
    const q0 = (app && app.getQuery && app.getQuery()) || {};
    if (q0.view === 'stage' || q0.stage === '1') setTimeout(() => { if (!disposed && mode === 'select') enterStage(); }, 80);
  } catch (_) {}

  app.setDebug({
    dokdo: () => {
      const p = getDokdoPlayer(profile0.pid);
      return {
        mode, name, country, departOpen, course: currentCourse ? currentCourse.id : (p ? p.course : null),
        mission: currentMission ? currentMission.id : null, missionGame: currentMission ? currentMission.gameId : null, missionGameName: currentMission ? currentMission.gameName : null,
        activeGame: game ? game.id : null, gameState: game ? game.state : null, gameFinished,
        gameProgress: game && game.getProgress ? +game.getProgress().toFixed(3) : 0,
        quiz: getQuizState(), player: p, arrived: !!(p && p.arrived), venue: !!(p && p.venue), cert: p ? p.cert : null,
        venuePos: { x: +venuePos.x.toFixed(2), z: +venuePos.z.toFixed(2) }, venueNear: venueNear ? venueNear.id : null,
        terminal: termActive ? {
          active: true, doorIdx: termDoorIdx, doorsOpened: termOpened.slice(),
          near: termNear ? (termNear.kind + (termNear.idx != null ? (termNear.idx + 1) : '')) : null,
          pos: { x: +termPos.x.toFixed(2), z: +termPos.z.toFixed(2) }, portalReady: termDoorIdx >= ICN_DOORS.length,
          doorZ: termWorld ? termWorld.doors.map((d) => d.z) : [], bounds: termWorld ? termWorld.bounds : null,
          doorsOpenT: termWorld ? termWorld.doors.map((d) => +d.openT.toFixed(2)) : [],
          arrowSeg: termWorld ? termWorld.activeSegment : null, ticks: termTicks,
        } : null,
        namsan: namActive ? {
          active: true, doorIdx: namDoorIdx, doorsOpened: namOpened.slice(),
          near: namNear ? (namNear.kind + (namNear.idx != null ? (namNear.idx + 1) : '')) : null,
          pos: { x: +namPos.x.toFixed(2), z: +namPos.z.toFixed(2) }, portalReady: namDoorIdx >= NAMSAN_DOORS.length,
          doorZ: namWorld ? namWorld.doors.map((d) => d.z) : [], bounds: namWorld ? namWorld.bounds : null,
          doorsOpenT: namWorld ? namWorld.doors.map((d) => +d.openT.toFixed(2)) : [],
          arrowSeg: namWorld ? namWorld.activeSegment : null, ticks: namTicks,
          viewBlock: namWorld ? namWorld.viewBlockInfo : null,
          paths: namWorld ? namWorld.pathInfo : null,
          portalPos: namWorld ? namWorld.portal.pos : null,
          overview: namOverview,
        } : null,
        stage: stgActive ? {
          active: true, spotIdx: stgSpotIdx, opened: stgOpened.slice(),
          near: stgNear ? (stgNear.kind + (stgNear.idx != null ? (stgNear.idx + 1) : '')) : null,
          pos: { x: +stgPos.x.toFixed(2), z: +stgPos.z.toFixed(2) },
          spots: DOKDO_STAGE_SPOTS.map((s) => ({ x: s.x, z: s.z, r: s.radius })),
          timeK: stgWorld ? +stgWorld.timeK.toFixed(3) : null,
          sunset: stgWorld ? stgWorld.isSunset : null,
          arrowSeg: stgWorld ? stgWorld.activeSegment : null,
          paths: stgWorld ? stgWorld.pathInfo : null,
          panorama: stgWorld ? stgWorld.panoramaStatus() : null,
          ticks: stgTicks,
        } : null,
        camera: stage ? { x: +stage.camera.position.x.toFixed(1), y: +stage.camera.position.y.toFixed(1), z: +stage.camera.position.z.toFixed(1), fov: Math.round(stage.camera.fov) } : null,
        bigSprites: venueWorld ? (() => { const out = []; const v = new THREE.Vector3(); venueWorld.group.traverse((o) => { if (o.isSprite) { o.getWorldPosition(v); const sx = o.scale.x; if (sx > 4) out.push({ x: +v.x.toFixed(1), y: +v.y.toFixed(1), z: +v.z.toFixed(1), sx: +sx.toFixed(1), sy: +o.scale.y.toFixed(1) }); } }); return out; })() : null,
      };
    },
    dokdoActions: {
      participate: () => openDepart(),
      startCourse: (id) => beginCourse(id, true),
      startMission: (id) => startMission(id),
      nextSight: () => { const c = currentCourse; if (!c) return; const idx = c.missions.findIndex((x) => x.id === (currentMission && currentMission.id)); const nx = c.missions[idx + 1]; if (nx) goNextSight(nx); },
      enterVenue: (from) => enterVenue(from || 'course'),
      travelScene: (key, ms) => showTravelScene(key || 'airport', { transport: '', place: '', ms: ms || 60000 }),
      leaveVenue,
      venueInteract,
      teleportVenue: (x, z) => { venuePos.x = x; venuePos.z = z; },
      enterTerminal: () => enterTerminal(),
      terminalTeleport: (x, z) => { if (termWorld) { termPos.x = x; termPos.z = z; termNear = null; } },
      terminalInteract: () => termInteract(),
      terminalSolve: (i) => { if (termWorld && !termOpened[i]) unlockTermDoor(i); },
      leaveTerminal: (toSelect) => leaveTerminal(toSelect !== false),
      enterNamsan: () => enterNamsan(),
      namsanTeleport: (x, z) => { if (namWorld) { namPos.x = x; namPos.z = z; namNear = null; updateNamsanPrompt(); } },
      namsanInteract: () => namsanInteract(),
      namsanSolve: (i) => { if (namWorld && !namOpened[i]) unlockNamsanDoor(i); },
      leaveNamsan: (toSelect) => leaveNamsan(toSelect !== false),
      namsanOverview: (x, y, z, tx, ty, tz) => {
        if (!namWorld || !stage) return;
        namOverview = !!(x != null);
        namWorld.setOverview(namOverview);
        if (namOverview) { stage.camera.position.set(x, y, z); stage.camera.lookAt(tx, ty, tz); }
      },
      namsanViewCheck: () => (namWorld && stage) ? namWorld.checkViewBlockers(stage.camera, namPos.x, namPos.z) : null,
      enterStage: () => enterStage(),
      leaveStage: (toSelect) => leaveStage(toSelect !== false),
      stageTeleport: (x, z) => { if (stgWorld) { stgPos.x = x; stgPos.z = z; stgNear = null; updateStagePrompt(); } },
      stageInteract: () => stageInteract(),
      stageSolve: (i) => { if (stgWorld && !stgOpened[i]) unlockStageSpot(i); },
      stageTime: (sunset) => { if (stgWorld) { stgWorld.setTimeMode(!!sunset); stageRenderTimeBtn(); } },
      stageFinale: () => startStageFinale(),
      stageCelebrate: () => { if (stgWorld) stgWorld.celebrate(); },
      stageBadge: () => showStageBadgeModal(),
    },
  });

  return () => {
    disposed = true;
    try { offOwnerGuard(); } catch (_) {}
    clearTimeout(travelTimer);
    try { cancelQuiz(); } catch (_) {}
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);
    if (ro) ro.disconnect();
    try { $('#dg-game-hud')._cleanup?.(); } catch (_) {}
    try { game?.dispose(); } catch (_) {}
    try { venueWorld?.dispose(); } catch (_) {}
    try { if (termActive) { stopTermBeat(); pushTermBroadcast('ended'); } if (namActive) { stopNamBeat(); pushNamBroadcast('ended'); } if (stgActive) { stopStageBeat(); pushStageBroadcast('ended'); } } catch (_) {}
    stopTermBeat(); stopNamBeat(); stopStageBeat();
    termDisposeWorld();
    if (stage && termEnvSaved) { try { stage.scene.fog = termEnvSaved.fog; stage.scene.environment = termEnvSaved.env; } catch (_) {} termEnvSaved = null; }
    namActive = false;
    try { namsanDisposeWorld(); } catch (_) {}
    if (stage && namEnvSaved) { try { stage.scene.fog = namEnvSaved.fog; stage.scene.environment = namEnvSaved.env; stage.hemi.intensity = namEnvSaved.hemi; stage.hemi.color.setHex(namEnvSaved.hemiCol); stage.ambient.intensity = namEnvSaved.amb; stage.sun.intensity = namEnvSaved.sun; stage.sun.color.setHex(namEnvSaved.sunCol); } catch (_) {} namEnvSaved = null; }
    stgActive = false;
    try { stgDisposeWorld(); } catch (_) {}
    if (stage && stgEnvSaved) { try { stage.scene.fog = stgEnvSaved.fog; stage.scene.environment = stgEnvSaved.env; stage.hemi.intensity = stgEnvSaved.hemi; stage.hemi.color.setHex(stgEnvSaved.hemiCol); stage.ambient.intensity = stgEnvSaved.amb; stage.sun.intensity = stgEnvSaved.sun; stage.sun.color.setHex(stgEnvSaved.sunCol); } catch (_) {} stgEnvSaved = null; }
    clearTravelWorld();
    try { stage?.dispose(); } catch (_) {}
  };
}
