// PLAY ON 3D — 🏆 3D 대회 · ⚡ 간편 실시간 대결 · 👀 혼자 시연 미리보기 (#/tournaments)
// · 탭 ① ⚡ 간편 실시간 대결 (기본): 로그인 후 4자리 코드·QR로 다른 폰·PC와 1:1 · 2:2 · 3:3 · 최대 30명 실시간 대결
//   → playon-academy Firestore `playon3d_rooms` (읽기 공개 · 쓰기 로그인 필수) · 2.5초 폴링 · 사건 때만 쓰기(1.5초 간격 제한)
// · 탭 ② 🏆 정식 토너먼트 (배틀링고 × PLAY ON 3D): 4종 대회 카드 · 경기장 선택 · 배틀링고 대회 본부 · 16:9 중계 미리보기
// · 탭 ③ 👀 혼자 시연 미리보기 (기존 가벼운 반 대항전): 서버 없는 로컬 시연 — 로그인 없이 이 기기에서만 구경
import {
  TOURN_MODES, TOURN_SPACES, TOURN_MODE_MAP, TOURN_SPACE_MAP,
  createTournament, getTournament, listTournaments, getLastTournCode, setLastTournCode,
  startTournamentDemo, joinUrl, spaceName, teamName,
} from '../core/tournament.js?v=20261224-userblock1';
import { qrSvg } from '../core/qr.js?v=20261224-userblock1';

/* 🚨 조용한 사용자 막힘 신고 — 관제탑 「사용자 실시간 막힘」 카드(runtime_errors category:'user_block' · 개인정보 0) */
function reportBlock(action, code, message) {
  try {
    if (typeof window !== 'undefined' && typeof window.bmnReportUserBlock === 'function') {
      window.bmnReportUserBlock({ action: action, code: code || '', message: message || '' });
    }
  } catch (_) {}
}
import { toast, esc, copyText } from '../core/ui.js?v=20261224-userblock1';
import { applyI18n } from '../core/i18n.js?v=20261224-userblock1';
import {
  initAuth, getAuthUser, subscribeAuth, signInEmail, signUpEmail, signInGoogle, signOutAuth, authErrorMessage, preloadGoogleSdk,
} from '../core/auth.js?v=20261224-userblock1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261224-userblock1';
import {
  createRoom, joinRoom, leaveRoom, closeRoom, startRoom, restartRoom, finishRoom, getRoom,
  createProgressWriter, subscribeRoom, computeRoomState, pickQuestions, roomInviteUrl, roomBroadcastUrl,
  normalizeCode, QUIZ_COUNT, POLL_MS,
  fillBotsWithAi, clearBots, commitBotProgress, roomTeamCount, roomMaxPlayers,
} from '../core/live-room.js?v=20261224-userblock1';
import {
  UR_LANGS, UR_LANG_IDS, UR_MODES, UR_MODE_IDS, UR_PLACES,
  urPlacesFor, findUrLang, findUrPlace, findUrMode, placeMetaForRoom, roomLaunchUrl, absUrl,
} from '../data/unified-rooms.js?v=20261224-userblock1';
import {
  MAX_TEAMS, MAX_TEAM_PLAYERS, BOT_FLUSH_MS, BOT_TICK_MS, teamNamesFor, teamNameAt, maxTeamsForMode,
  computeBotStates, diffBotPatches,
} from '../core/bot-sim.js?v=20261224-userblock1';

const SPACE_LABEL = { dokdo: '독도', malmun: '☕ 말문클릭', younggo: '🎓 영고', hangyeore: '🏫 한겨레중', uiwang: '🏛️ 의왕수련관' };
const SPACE_CHIP_LABEL = { dokdo: '🇰🇷 독도', malmun: '☕ 말문클릭', younggo: '🎓 영고', hangyeore: '🏫 한겨레중', uiwang: '🏛️ 의왕수련관' };
const SPACE_SUB = { dokdo: '독도는 한글땅', malmun: '카페 탈출', younggo: '영어 3D 방탈출', hangyeore: '1~3층 반탈출', uiwang: '청소년수련관' };
const MODE_SHORT = { '1v1': '1:1', '2v2': '2:2', '3v3': '3:3', '30': '30명' };
const MODE_LABEL = { '1v1': '1:1 개인전', '2v2': '2:2 팀전', '3v3': '3:3 팀전', '30': '다수 단체전 (최대 30명)' };
const MODE_DESC = { '1v1': '1명 대 1명 정면 승부', '2v2': '2명이 한 팀으로 협동', '3v3': '3명이 한 팀 · 6명 대결', '30': '최대 30명이 한 무대에서 순위 경쟁' };
const QK_MODE_EMOJI = { '1v1': '🥊', '2v2': '🤝', '3v3': '🛡️', '30': '🏟️' };
const QK_MODE_SUB = { '1v1': '1명 대 1명', '2v2': '2명이 한 팀', '3v3': '3명이 한 팀', '30': '최대 30명 한 무대' };
const LOGIN_WHY = {
  create: '간편 실시간 대결 방은 로그인한 뒤에 만들 수 있어요! 로그인하면 바로 이어서 만들어져요.',
  join: '친구 방에 들어가려면 로그인해 주세요! 입력한 4자리 코드는 그대로 유지돼요.',
  resume: '하고 있던 대결을 이어서 하려면 로그인해 주세요!',
  default: '간편 실시간 대결은 로그인 후에 이용할 수 있어요!',
};
const SESSION_KEY = 'p3d.live.session.v1';

function readSession() {
  try { const v = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return v && v.code ? v : null; } catch (_) { return null; }
}
function saveSession(v) { try { if (v) localStorage.setItem(SESSION_KEY, JSON.stringify(v)); else localStorage.removeItem(SESSION_KEY); } catch (_) {} }
function defaultNickFromEmail(email) {
  const s = String(email || '').split('@')[0] || '';
  return s.replace(/[._-]+/g, ' ').trim().slice(0, 20) || 'Player';
}
function defaultNick(u) {
  if (!u) return '';
  return (u.displayName || '').trim().slice(0, 20) || defaultNickFromEmail(u.email);
}
function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `00:${String(s).padStart(2, '0')}`;
}

export function mountTournaments(root, app) {
  const qs = app.getQuery ? app.getQuery() : {};
  const initialJoin = normalizeCode(qs.join || '');
  // 🧭 3단계 통합 방 만들기 — 마지막 선택값(언어·장소·인원·AI 봇)을 기기에 기억해 두고 다음에 바로 이어서 씁니다.
  let urPrefs = null;
  try { urPrefs = JSON.parse(localStorage.getItem('p3d.unified.prefs.v1') || 'null'); } catch (_) { urPrefs = null; }
  const urDefLang = urPrefs && UR_LANG_IDS.includes(urPrefs.language) ? urPrefs.language : 'ko';
  const urDefPlace = urPrefs ? (urPlacesFor(urDefLang).find((p) => p.id === urPrefs.placeId) || urPlacesFor(urDefLang)[0]) : urPlacesFor(urDefLang)[0];
  const urDefMode = urPrefs && UR_MODE_IDS.includes(urPrefs.mode) ? urPrefs.mode : '1v1';
  const state = {
    // 탭: 기본은 ⚡ 간편 실시간 대결 / ?tab=official · ?tab=class(혼자 시연) / 예전 ?room= 로컬 초대
    tab: qs.tab === 'official' ? 'official' : (qs.tab === 'class' || qs.room) ? 'class' : 'quick',
    oMode: '1v1', oSpace: 'dokdo',
    cMode: '3v3', cSpace: 'dokdo',
    qMode: urDefMode, qSpace: (urDefPlace && urDefPlace.space) || 'dokdo',
    // 3단계 통합 방 만들기 (① 언어 → ② 장소·종목 → ③ 인원·방식 + 빈자리 AI 봇)
    uLang: urDefLang, uPlace: urDefPlace ? urDefPlace.id : 'ko-salon', uMode: urDefMode, uBots: !!(urPrefs && urPrefs.bots),
    classUnified: false,
    localRoom: null,
    // 로그인
    authUser: getAuthUser(),
    emailMode: 'signin',
    pending: null,
    busy: false,
    // 간편 실시간 대결
    phase: 'form', // form | room
    code: null,
    role: null,
    room: null,
    urlJoin: initialJoin || '',
    game: null,
    writer: null,
    poll: null,
    tickTimer: null,
    lastSig: '',
    renderKey: '',
    finishTried: '',
    lastMiniHtml: '',
    booted: false,
    timers: [],
    // 🤖 AI 봇 채우기 (대기실 · 방장)
    botTeamPick: 0,
    botBusy: false,
    botTimer: null,
    botKey: '',
    botLastFlush: 0,
    botInFlight: false,
  };

  const modeCards = (prefix) => TOURN_MODES.map((m) => `
    <button type="button" class="tn-mode-card${m.id === (prefix === 'o' ? '1v1' : '3v3') ? ' on' : ''}" data-${prefix}-mode="${m.id}" aria-pressed="${m.id === (prefix === 'o' ? '1v1' : '3v3') ? 'true' : 'false'}">
      <span class="tn-mode-emoji">${m.emoji}</span>
      <b class="tn-mode-title">${MODE_LABEL[m.id]}</b>
      <small class="tn-mode-desc">${MODE_DESC[m.id]}</small>
      <span class="tn-mode-go">${m.players}명 참가</span>
      <span class="tn-check">✓</span>
    </button>`).join('');

  const spaceCards = (prefix) => TOURN_SPACES.map((s) => `
    <button type="button" class="tn-space-card${s.id === 'dokdo' ? ' on' : ''}" data-${prefix}-space="${s.id}" aria-pressed="${s.id === 'dokdo' ? 'true' : 'false'}">
      <img class="tn-space-img" src="${s.img}" alt="" loading="lazy">
      <span class="tn-space-shade"></span>
      ${s.id === 'dokdo' ? '<span class="tn-space-flag" data-i18n-skip="1">🇰🇷</span>' : ''}
      <span class="tn-space-name">${SPACE_LABEL[s.id]}</span>
      <span class="tn-space-sub">${SPACE_SUB[s.id]}</span>
      <span class="tn-check">✓</span>
    </button>`).join('');

  const chipSpaces = TOURN_SPACES.map((s) => `<button type="button" class="tn-chip${s.id === 'dokdo' ? ' on' : ''}" data-c-space="${s.id}" aria-pressed="${s.id === 'dokdo' ? 'true' : 'false'}">${SPACE_CHIP_LABEL[s.id]}</button>`).join('');
  const chipModes = TOURN_MODES.map((m) => `<button type="button" class="tn-chip${m.id === '3v3' ? ' on' : ''}" data-c-mode="${m.id}" aria-pressed="${m.id === '3v3' ? 'true' : 'false'}">${m.emoji} ${MODE_SHORT[m.id]}</button>`).join('');

  // 🔠 3단계 통합 방 만들기 — ① 언어 카드 ② 장소·종목(언어별 자동 필터) ③ 인원·방식
  const urLangs = UR_LANGS.map((l) => `
    <button type="button" class="ur-lang" data-ur-lang="${l.id}" aria-pressed="false">
      <span class="ur-lang-ico${l.svg ? ' is-svg' : ''}" data-i18n-skip="1">${l.icon}</span>
      <b class="ur-lang-name">${l.label}</b>
      <small class="ur-lang-sub">${l.sub}</small>
      <span class="tn-check">✓</span>
    </button>`).join('');
  const urModes = UR_MODES.map((m) => `
    <button type="button" class="ur-mode" data-ur-mode="${m.id}" aria-pressed="false">
      <span class="ur-mode-ico" data-i18n-skip="1">${m.icon}</span>
      <b class="ur-mode-title">${m.label}</b>
      <small class="ur-mode-sub">${m.sub}</small>
      <span class="tn-check">✓</span>
    </button>`).join('');

  root.innerHTML = `
  <div class="tourn notranslate" translate="no" data-tab="${state.tab}">
    <header class="tn-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <div class="tn-nav-title">🏆 3D 대회 · 반 대항전</div>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <span class="owner-admin-slot" data-owner-admin-slot></span>
      <a class="nav-cta nav-cta-ghost" href="#/">← 메인으로</a>
    </header>

    <!-- 🏆 2트랙 안내 — 가벼운 수시 대결(여기 PLAY ON 3D) vs 정식 큰 대회·월드컵(배틀링고) -->
    <section class="tn-tracks" aria-label="대회 트랙 안내">
      <div class="tn-track tn-track-quick">
        <span class="tn-track-tag">⚡ 가벼운 수시 대결 · 여기 PLAY ON 3D</span>
        <b class="tn-track-title">4자리 코드로 바로 1:1 · 2:2 · 3:3 · 30명 + 16:9 중계</b>
        <p class="tn-track-desc">친구와 다른 폰·PC로 바로 겨루고, 🤖 AI 봇으로 빈자리를 채워 소수 인원도 30명 대회처럼 즐겨요.</p>
      </div>
      <div class="tn-track tn-track-official">
        <span class="tn-track-tag">🏆 정식 큰 대회 · 월드컵</span>
        <b class="tn-track-title">16강~결승 토너먼트 · 공식 대회는 배틀링고에서</b>
        <p class="tn-track-desc">배틀링고 대회 본부에서 16강·결승 토너먼트와 월드컵·공식 대회를 열고 운영해요.</p>
        <a class="btn btn-gold tn-track-link" id="tn-track-battlelingo" href="https://henry88587113-tech.github.io/battlelingo-app/" target="_blank" rel="noopener noreferrer">🏆 배틀링고 대회 본부 열기 →</a>
      </div>
    </section>

    <section class="tn-hero">
      <span class="tn-kicker">⚡ 간편 실시간 대결 · 🏆 3D 대회 · 반 대항전</span>
      <h1>3D 대회 · 반 대항전</h1>
      <p class="tn-sub">친구와 다른 폰·PC로 바로 겨루고 싶을 땐 <b>간편 실시간 대결</b>(로그인 후 4자리 코드·QR), 정식 대회는 배틀링고와 함께, 로그인 없이 구경만 할 땐 <b>혼자 시연 미리보기</b>를 눌러요.</p>
      <div class="tn-badges">
        <span class="tn-demo-badge sm">🟢 간편 실시간 대결 — 다른 폰·PC와 실시간 동기화</span>
        <span class="tn-demo-badge sm">🔐 방 만들기·입장은 로그인 필요</span>
        <span class="tn-demo-badge sm">👀 혼자 시연 미리보기는 로그인 없이 OK</span>
      </div>
    </section>

    <div class="tn-tabs" role="tablist" aria-label="3D 대회 탭">
      <button type="button" class="tn-tab" role="tab" data-tn-tab="quick" aria-selected="false">⚡ 간편 실시간 대결</button>
      <button type="button" class="tn-tab" role="tab" data-tn-tab="official" aria-selected="false">🏆 정식 토너먼트</button>
      <button type="button" class="tn-tab" role="tab" data-tn-tab="class" aria-selected="false">👀 혼자 시연 미리보기</button>
    </div>

    <main class="tn-main">
      <!-- 탭 ① ⚡ 간편 실시간 대결 -->
      <section class="tn-panel" id="tn-panel-quick" role="tabpanel">
        <div class="qk-top">
          <div class="qk-who" id="qk-who"></div>
        </div>

        <div class="qk-login" id="qk-login" hidden>
          <div class="qk-login-head">
            <span class="qk-login-ico">🔐</span>
            <div>
              <b>로그인 필요</b>
              <span class="qk-login-why" id="qk-login-why"></span>
            </div>
          </div>
          <button type="button" class="btn qk-google" id="qk-google"><span class="qk-g" data-i18n-skip="1">G</span> Google로 계속하기</button>
          <div class="qk-or"><span>또는 이메일로</span></div>
          <div class="qk-etabs">
            <button type="button" class="qk-etab on" data-qk-email-mode="signin">로그인</button>
            <button type="button" class="qk-etab" data-qk-email-mode="signup">회원가입</button>
          </div>
          <label class="qk-field" id="qk-name-field" hidden>
            <span>표시 이름 (친구들에게 보여요)</span>
            <input type="text" id="qk-su-name" class="tn-input" maxlength="20" placeholder="예: 민준" autocomplete="nickname">
          </label>
          <label class="qk-field">
            <span>이메일</span>
            <input type="email" id="qk-email" class="tn-input" placeholder="name@example.com" autocomplete="email" inputmode="email">
          </label>
          <label class="qk-field">
            <span>비밀번호 (6자 이상)</span>
            <input type="password" id="qk-pw" class="tn-input" placeholder="비밀번호" autocomplete="current-password">
          </label>
          <p class="qk-err" id="qk-login-err" hidden></p>
          <div class="qk-login-actions">
            <button type="button" class="btn btn-hero" id="qk-email-go">로그인</button>
            <button type="button" class="btn btn-white" id="qk-login-close">닫기</button>
          </div>
          <p class="qk-login-note">로그인은 playon-academy 계정 하나로 PLAY ON 3D · 플레이온 · 영고 · 말문클릭에서 함께 써요. 방을 만들거나 들어갈 때만 필요해요.</p>
        </div>

        <div id="qk-entry">
          <div class="tn-block qk-hero ur-card" id="ur-card">
            <div class="tn-block-head">
              <h2>⚡ 3단계로 3D 방 만들기</h2>
              <p>① 언어 → ② 장소·종목 → ③ 인원·방식만 고르면 끝! 방 만들기만 누르면 4자리 코드·QR이 바로 나와요.</p>
            </div>
            <div class="qk-steps ur-steps">
              <section class="ur-step" data-ur-step="1">
                <div class="tn-field-head"><span class="tn-step">①</span><span class="tn-label">언어 선택</span></div>
                <div class="ur-langs" id="ur-langs">${urLangs}</div>
              </section>
              <section class="ur-step" data-ur-step="2">
                <div class="tn-field-head"><span class="tn-step">②</span><span class="tn-label">장소·종목 선택</span></div>
                <div class="ur-places" id="ur-places"></div>
              </section>
              <section class="ur-step" data-ur-step="3">
                <div class="tn-field-head"><span class="tn-step">③</span><span class="tn-label">인원·방식 선택</span></div>
                <div class="ur-modes" id="ur-modes">${urModes}</div>
                <label class="ur-bots" for="ur-bots">
                  <input type="checkbox" id="ur-bots">
                  <span class="ur-bots-txt"><b>🤖 빈자리는 AI 봇으로 채우기</b><small>사람이 모자라도 AI 봇이 함께 풀어요 (대기실에서 바꿀 수 있어요)</small></span>
                </label>
              </section>
              <div class="tn-field ur-name-field">
                <div class="tn-field-head"><span class="tn-label" for="qk-nick">내 이름 (닉네임)</span></div>
                <input type="text" id="qk-nick" class="tn-input" maxlength="20" placeholder="예: 민준" autocomplete="nickname">
              </div>
              <div class="ur-summary" id="ur-summary" aria-live="polite"></div>
              <button type="button" class="btn btn-hero qk-create" id="qk-create">⚡ 이 설정으로 방 만들기</button>
              <p class="qk-entry-msg" id="qk-entry-msg" hidden></p>
            </div>
            <div class="qk-join">
              <div class="qk-join-head"><b>🚪 친구가 만든 방에 들어가기</b><span>4자리 숫자 코드만 누르면 돼요</span></div>
              <div class="qk-join-row">
                <input type="text" id="qk-code" class="tn-input qk-code-input" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off" aria-label="4자리 입장 코드">
                <button type="button" class="btn btn-gold" id="qk-join-btn">🚪 코드로 입장</button>
              </div>
              <p class="qk-join-msg" id="qk-join-msg" hidden></p>
            </div>
          </div>
          <div class="qk-solo">
            <div>
              <b>👀 혼자 시연 미리보기</b>
              <p>로그인 없이 이 기기에서만 대회 분위기를 먼저 구경해요. 친구 폰·PC와는 연결되지 않아요.</p>
            </div>
            <button type="button" class="btn btn-white" id="qk-solo-btn">👀 혼자 시연 미리보기 열기 →</button>
          </div>
        </div>

        <div id="qk-room" hidden></div>
      </section>

      <!-- 탭 ② 정식 토너먼트 -->
      <section class="tn-panel" id="tn-panel-official" role="tabpanel" hidden>
        <div class="tn-block">
          <div class="tn-block-head">
            <h2>🏆 정식 토너먼트 4종</h2>
            <p>1:1 개인전부터 30명 단체전까지 — 16:9 골드 중계·랭킹·인증서로 운영해요.</p>
          </div>
          <div class="tn-modes">${modeCards('o')}</div>
        </div>

        <div class="tn-block">
          <div class="tn-block-head">
            <h2>🗺️ 경기장 선택</h2>
            <p>5개 3D 경기장 중에서 이번 대회 무대를 골라요.</p>
          </div>
          <div class="tn-spaces">${spaceCards('o')}</div>
        </div>

        <div class="tn-actions">
          <a class="btn btn-hero tn-btn-hub" id="tn-official-hub" href="https://henry88587113-tech.github.io/battlelingo-app/" target="_blank" rel="noopener noreferrer">🏆 배틀링고 대회 본부 열기 →</a>
          <a class="btn btn-gold" id="tn-official-preview" href="#/broadcast?mode=1v1&space=dokdo&official=1">📺 16:9 중계화면 미리보기 →</a>
        </div>

        <div class="tn-investor">
          <div class="tn-inv-top">
            <span class="tn-inv-tag">2D · 3D 통합 대회 플랫폼</span>
            <h3>배틀링고(총괄 본부) × PLAY ON 3D(3D 경기장)</h3>
          </div>
          <div class="tn-inv-grid">
            <div class="tn-inv-item">
              <b>🏢 배틀링고 총괄 본부</b>
              <p>대회 기획·참가 신청·2D 게임·랭킹·인증서 운영</p>
            </div>
            <div class="tn-inv-item">
              <b>🎮 PLAY ON 3D 경기장</b>
              <p>5개 3D 공간·미니게임·16:9 골드 중계 화면</p>
            </div>
            <div class="tn-inv-item">
              <b>📈 한눈에 보는 확장성</b>
              <p>1:1 · 2:2 · 3:3 · 최대 30명 단체전까지 한 플랫폼에서</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 탭 ③ 👀 혼자 시연 미리보기 (기존 로컬 반 대항전 — 로그인 없이) -->
      <section class="tn-panel" id="tn-panel-class" role="tabpanel" hidden>
        <div class="tn-block">
          <div class="tn-block-head">
            <h2>👀 혼자 시연 미리보기 — 3클릭으로 반 대항전 열기</h2>
            <p>로그인 없이 이 브라우저에서만 보는 시연이에요. ① 모드 → ② 경기장 → ③ 반/팀 이름 순서로 누르면 바로 방 코드와 QR이 만들어져요.</p>
          </div>
          <div class="tn-form">
            <div class="tn-field">
              <div class="tn-field-head"><span class="tn-step">①</span><label class="tn-label">모드</label></div>
              <div class="tn-chips" id="tn-c-modes">${chipModes}</div>
            </div>
            <div class="tn-field">
              <div class="tn-field-head"><span class="tn-step">②</span><label class="tn-label">경기장</label></div>
              <div class="tn-chips" id="tn-c-spaces">${chipSpaces}</div>
            </div>
            <div class="tn-field tn-field-name">
              <div class="tn-field-head"><span class="tn-step">③</span><label class="tn-label" for="tn-name">반/팀 이름</label></div>
              <input type="text" id="tn-name" class="tn-input" maxlength="30" placeholder="예: 3학년 2반" autocomplete="off">
            </div>
            <button type="button" class="btn btn-hero" id="tn-create">🚀 반 대항전 방 만들기</button>
          </div>
        </div>

        <div class="tn-room" id="tn-room" hidden>
          <div class="tn-room-head">
            <div>
              <span class="tn-room-tag">👀 혼자 시연 미리보기 방</span>
              <h2 id="tn-room-name" data-i18n-skip="1">우리 반</h2>
              <div class="tn-room-badges">
                <span class="tn-code"><span class="tn-code-l">방 코드</span> <b id="tn-room-code">----</b></span>
                <span class="tn-chip-static" id="tn-room-mode">3:3</span>
                <span class="tn-chip-static" id="tn-room-space">독도</span>
                <span class="qk-venue" id="tn-room-venue" hidden></span>
                <span class="tn-demo-badge sm">🧪 단독·시연 모드</span>
              </div>
            </div>
          </div>
          <div class="tn-room-grid">
            <div class="tn-qr-wrap">
              <div class="tn-qr" id="tn-qr"></div>
              <div class="tn-qr-note">📱 폰 카메라로 QR을 찍으면 초대 링크가 열려요</div>
            </div>
            <div class="tn-room-info">
              <label class="tn-label" for="tn-link">초대 링크</label>
              <div class="link-row"><input type="text" id="tn-link" readonly><button type="button" class="btn btn-copy" id="tn-copy">📋 복사</button></div>
              <div id="tn-room-launch-wrap" hidden>
                <label class="tn-label" for="tn-launch-url">🚀 게임 입장 링크</label>
                <div class="link-row"><input type="text" id="tn-launch-url" readonly><button type="button" class="btn btn-copy" id="tn-copy-launch">📋 복사</button></div>
              </div>
              <label class="tn-label" for="tn-bcast-url">📺 16:9 중계</label>
              <div class="link-row"><input type="text" id="tn-bcast-url" readonly><a class="btn btn-gold" id="tn-open-broadcast" href="#/broadcast">📺 16:9 중계 열기 →</a></div>
              <div class="tn-room-actions">
                <a class="btn btn-gold" id="tn-open-launch" target="_blank" rel="noopener" hidden>🚀 3D 방탈출 입장</a>
                <button type="button" class="btn btn-hero" id="tn-start-demo">▶ 시연 경기 시작</button>
              </div>
              <p class="tn-room-note">이 모드는 한 기기에서만 움직이는 시연이에요. 친구 폰·PC와 진짜로 겨루려면 <b>⚡ 간편 실시간 대결</b> 탭에서 방을 만들어 주세요.</p>
            </div>
          </div>
        </div>

        <div class="tn-recent" id="tn-recent" hidden>
          <h3>🕘 최근 만든 방</h3>
          <div class="tn-recent-list" id="tn-recent-list"></div>
        </div>
      </section>
    </main>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));

  // ============================================================ 탭 전환
  function setTab(tab) {
    state.tab = tab === 'class' ? 'class' : tab === 'official' ? 'official' : 'quick';
    root.querySelector('.tourn').dataset.tab = state.tab;
    $$('.tn-tab').forEach((b) => {
      const on = b.dataset.tnTab === state.tab;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#tn-panel-quick').hidden = state.tab !== 'quick';
    $('#tn-panel-official').hidden = state.tab !== 'official';
    $('#tn-panel-class').hidden = state.tab !== 'class';
    // 새로고침(F5) 후에도 보던 탭이 유지되도록 주소에 탭을 반영 (히스토리 추가 없이 교체만)
    try {
      let want = `#/tournaments?tab=${state.tab}`;
      if (state.tab === 'quick' && state.urlJoin && state.phase !== 'room') want += `&join=${state.urlJoin}`;
      if (location.hash !== want) history.replaceState(null, '', want);
    } catch (_) {}
  }
  $$('.tn-tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tnTab)));
  // 👀 혼자 시연 미리보기: 로그인 없이도 지금 고른 3단계 설정(언어·장소·인원)으로 미리보기 방을 열어요.
  $('#qk-solo-btn').addEventListener('click', () => {
    state.classUnified = true;
    const place = urSelectedPlace();
    state.cMode = state.uMode;
    state.cSpace = (place && place.space) || state.cSpace || 'dokdo';
    syncClassForm();
    setTab('class');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ============================================================ 탭 ② 공식 모드/경기장
  function syncOfficial() {
    $$('[data-o-mode]').forEach((b) => { const on = b.dataset.oMode === state.oMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-o-space]').forEach((b) => { const on = b.dataset.oSpace === state.oSpace; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    const url = `#/broadcast?mode=${encodeURIComponent(state.oMode)}&space=${encodeURIComponent(state.oSpace)}&official=1`;
    const prev = $('#tn-official-preview');
    prev.setAttribute('href', url);
    prev.dataset.previewUrl = url;
  }
  $$('[data-o-mode]').forEach((b) => b.addEventListener('click', () => { state.oMode = b.dataset.oMode; syncOfficial(); }));
  $$('[data-o-space]').forEach((b) => b.addEventListener('click', () => { state.oSpace = b.dataset.oSpace; syncOfficial(); }));
  syncOfficial();

  // ============================================================ 탭 ③ 혼자 시연 미리보기 (로컬)
  function syncClassForm() {
    $$('[data-c-mode]').forEach((b) => { const on = b.dataset.cMode === state.cMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-c-space]').forEach((b) => { const on = b.dataset.cSpace === state.cSpace; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  $$('[data-c-mode]').forEach((b) => b.addEventListener('click', () => { state.cMode = b.dataset.cMode; syncClassForm(); }));
  $$('[data-c-space]').forEach((b) => b.addEventListener('click', () => { state.cSpace = b.dataset.cSpace; syncClassForm(); }));

  function showRoom(room) {
    if (!room) return;
    state.localRoom = room;
    setLastTournCode(room.code);
    const panel = $('#tn-room');
    panel.hidden = false;
    panel.dataset.code = room.code;
    $('#tn-room-name').textContent = room.name;
    $('#tn-room-code').textContent = room.code;
    $('#tn-room-mode').textContent = MODE_SHORT[room.mode] || room.mode;
    $('#tn-room-space').textContent = SPACE_LABEL[room.space] || room.space;
    const url = joinUrl(room);
    $('#tn-link').value = url;
    $('#tn-qr').innerHTML = qrSvg(url, { cell: 5, margin: 2 });
    $('#tn-open-broadcast').setAttribute('href', `#/broadcast?code=${room.code}`);
    const bcastAbs = `${location.origin}${location.pathname}#/broadcast?code=${room.code}`;
    if ($('#tn-bcast-url')) $('#tn-bcast-url').value = bcastAbs;
    // 🧭 고른 장소 배지 + 게임 입장 링크 (3단계 통합 방 미리보기)
    const meta = placeMetaForRoom(room);
    const vb = $('#tn-room-venue');
    if (vb) {
      vb.hidden = !meta;
      if (meta) {
        vb.dataset.urPlace = meta.id || '';
        vb.innerHTML = `<span class="qk-venue-ico" data-i18n-skip="1">${meta.icon}</span><span class="qk-venue-l">장소</span> <b class="qk-venue-name">${esc(meta.label)}</b>`;
      }
    }
    const launchAbs = absUrl(roomLaunchUrl(room));
    const lwrap = $('#tn-room-launch-wrap');
    if (lwrap) lwrap.hidden = !launchAbs;
    if (launchAbs) {
      if ($('#tn-launch-url')) $('#tn-launch-url').value = launchAbs;
      const openL = $('#tn-open-launch');
      if (openL) { openL.hidden = false; openL.setAttribute('href', launchAbs); }
    } else {
      const openL = $('#tn-open-launch');
      if (openL) openL.hidden = true;
    }
    $('#tn-start-demo').dataset.code = room.code;
    $('#tn-start-demo').disabled = false;
    applyI18n($('#tn-room'));
    renderRecent();
  }

  function renderRecent() {
    const list = listTournaments().filter((r) => r.kind === 'class').slice(0, 4);
    const wrap = $('#tn-recent');
    const box = $('#tn-recent-list');
    if (!list.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    box.innerHTML = list.map((r) => `
      <div class="tn-recent-row" data-recent-code="${esc(r.code)}">
        <span class="tn-recent-name" data-i18n-skip="1">${esc(r.name)}</span>
        <span class="tn-recent-meta"><span data-rc-part="1">#${esc(r.code)}</span> · <span data-rc-part="1">${esc(MODE_SHORT[r.mode] || r.mode)}</span> · <span data-rc-part="1">${esc(SPACE_LABEL[r.space] || r.space)}</span></span>
        <span class="tn-recent-state ${r.status}">${r.status === 'live' ? '🟢 진행 중' : r.status === 'finished' ? '🏁 종료' : '🕘 대기'}</span>
        <button type="button" class="btn-mini" data-open-recent="${esc(r.code)}">열기</button>
      </div>`).join('');
    box.querySelectorAll('[data-open-recent]').forEach((b) => b.addEventListener('click', () => {
      const r = getTournament(b.dataset.openRecent);
      if (r) { showRoom(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    }));
    applyI18n(wrap);
  }

  $('#tn-create').addEventListener('click', () => {
    const place = urSelectedPlace();
    const extra = state.classUnified && place ? {
      language: state.uLang, placeId: place.id, placeLabel: place.label, launchUrl: place.launchUrl || '',
    } : {};
    const space = state.classUnified && place && place.space ? place.space : state.cSpace;
    const room = createTournament({ kind: 'class', mode: state.cMode, space, name: $('#tn-name').value, ...extra });
    showRoom(room);
    $('#tn-room').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('반 대항전 방이 만들어졌어요! QR로 친구를 초대해 보세요 🎉', 'ok');
  });

  $('#tn-start-demo').addEventListener('click', () => {
    const code = $('#tn-start-demo').dataset.code || state.localRoom?.code;
    const room = startTournamentDemo(code);
    if (!room) { toast('방을 찾을 수 없어요. 다시 만들어 주세요.', 'err'); return; }
    try { sessionStorage.setItem('p3d.tourn.autoplay', '1'); } catch (_) {}
    location.hash = `#/broadcast?code=${room.code}`;
  });

  $('#tn-copy').addEventListener('click', async () => {
    const url = $('#tn-link').value;
    await copyText(url);
    toast('초대 링크를 복사했어요! 📋', 'ok');
  });
  const tnCopyLaunch = $('#tn-copy-launch');
  if (tnCopyLaunch) tnCopyLaunch.addEventListener('click', async () => {
    await copyText($('#tn-launch-url').value);
    toast('게임 입장 링크를 복사했어요! 📋', 'ok');
  });

  // ============================================================ 탭 ① ⚡ 간편 실시간 대결
  function setEntryMsg(text) {
    const el = $('#qk-entry-msg');
    if (!el) return;
    if (text) { el.textContent = text; el.hidden = false; applyI18n(el); }
    else { el.textContent = ''; el.hidden = true; }
  }
  function setJoinMsg(text) {
    const el = $('#qk-join-msg');
    if (!el) return;
    if (text) { el.textContent = text; el.hidden = false; applyI18n(el); }
    else { el.textContent = ''; el.hidden = true; }
  }
  function setLoginErr(text) {
    const el = $('#qk-login-err');
    if (!el) return;
    if (text) { el.textContent = text; el.hidden = false; applyI18n(el); }
    else { el.textContent = ''; el.hidden = true; }
  }

  function renderWho() {
    const box = $('#qk-who');
    const u = state.authUser;
    if (u) {
      const label = u.displayName || u.email || 'PLAY ON 3D';
      const initial = String(label).slice(0, 1).toUpperCase();
      box.innerHTML = `<span class="qk-avatar" data-i18n-skip="1">${esc(initial)}</span>
        <span class="qk-who-name"><b data-i18n-skip="1">${esc(label)}</b><small data-i18n-skip="1">${esc(u.email || '')}</small></span>
        <span class="qk-who-on">🟢 로그인됨</span>
        <button type="button" class="btn-mini" id="qk-logout">로그아웃</button>`;
      $('#qk-logout').addEventListener('click', onLogout);
    } else {
      box.innerHTML = `<span class="qk-who-off">🔓 로그인 전</span>
        <button type="button" class="btn-mini" id="qk-open-login">🔐 로그인</button>`;
      $('#qk-open-login').addEventListener('click', () => { state.pending = null; showLogin('default'); });
    }
    applyI18n(box);
  }

  // ---------- 🔠 3단계 통합 방 만들기 (① 언어 → ② 장소·종목 → ③ 인원·방식) ----------
  function urSelectedLang() { return findUrLang(state.uLang); }
  function urSelectedPlace() { return findUrPlace(state.uLang, state.uPlace); }
  function urSelectedMode() { return findUrMode(state.uMode); }
  function saveUrPrefs() {
    try {
      localStorage.setItem('p3d.unified.prefs.v1', JSON.stringify({
        language: state.uLang, placeId: state.uPlace, mode: state.uMode, bots: !!state.uBots,
      }));
    } catch (_) {}
  }
  function renderUrLangs() {
    $$('[data-ur-lang]').forEach((b) => {
      const on = b.dataset.urLang === state.uLang;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function renderUrPlaces() {
    const host = $('#ur-places');
    if (!host) return;
    const list = urPlacesFor(state.uLang);
    if (!list.some((p) => p.id === state.uPlace)) state.uPlace = list[0].id;
    host.dataset.count = String(list.length);
    // 실제 3D 화면 썸네일(assets/room-thumbs/*.webp) — 데스크톱은 16:9 큰 카드, 모바일은 68px 정사각 썸네일
    host.innerHTML = list.map((p) => `
      <button type="button" class="ur-place${p.id === state.uPlace ? ' on' : ''}" data-ur-place="${p.id}" aria-pressed="${p.id === state.uPlace ? 'true' : 'false'}">
        <span class="ur-place-thumb" data-i18n-skip="1"><img class="ur-place-img" src="${p.thumb}" alt="" width="800" height="450" loading="eager" decoding="async"${p.thumbPos ? ` style="object-position:${p.thumbPos}"` : ''}></span>
        <span class="ur-place-txt"><b class="ur-place-name">${p.label}</b><small class="ur-place-desc">${p.desc}</small><em class="ur-place-tag">${p.tag}</em></span>
        <span class="tn-check">✓</span>
      </button>`).join('');
    host.querySelectorAll('[data-ur-place]').forEach((b) => b.addEventListener('click', () => {
      state.uPlace = b.dataset.urPlace;
      renderUrPlaces(); renderUrSummary(); saveUrPrefs();
    }));
    applyI18n(host);
  }
  function renderUrModes() {
    $$('[data-ur-mode]').forEach((b) => {
      const on = b.dataset.urMode === state.uMode;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function renderUrSummary() {
    const el = $('#ur-summary');
    if (!el) return;
    const l = urSelectedLang(); const p = urSelectedPlace(); const m = urSelectedMode();
    el.innerHTML = `<span class="ur-sum-label">선택한 설정</span>
      <span class="ur-sum-chip"><span class="ur-sum-ico" data-i18n-skip="1">${l.icon}</span><b>${l.label}</b></span>
      <span class="ur-sum-arrow" data-i18n-skip="1">→</span>
      <span class="ur-sum-chip"><span class="ur-sum-ico" data-i18n-skip="1">${p.icon}</span><b>${p.label}</b></span>
      <span class="ur-sum-arrow" data-i18n-skip="1">→</span>
      <span class="ur-sum-chip"><span class="ur-sum-ico" data-i18n-skip="1">${m.icon}</span><b>${m.label}</b></span>`;
    applyI18n(el);
  }
  function syncQuickForm() {
    state.qMode = state.uMode;
    const place = urSelectedPlace();
    state.qSpace = (place && place.space) || state.qSpace || 'dokdo';
    renderUrLangs(); renderUrPlaces(); renderUrModes(); renderUrSummary();
    const cb = $('#ur-bots'); if (cb) cb.checked = !!state.uBots;
  }
  $$('[data-ur-lang]').forEach((b) => b.addEventListener('click', () => {
    state.uLang = b.dataset.urLang;
    const list = urPlacesFor(state.uLang);
    state.uPlace = list[0].id;
    syncQuickForm(); saveUrPrefs();
  }));
  $$('[data-ur-mode]').forEach((b) => b.addEventListener('click', () => {
    state.uMode = b.dataset.urMode;
    syncQuickForm(); saveUrPrefs();
  }));
  $('#ur-bots').addEventListener('change', () => {
    state.uBots = !!$('#ur-bots').checked;
    saveUrPrefs();
  });

  // ---------- 로그인 패널 ----------
  function syncEmailMode() {
    const signup = state.emailMode === 'signup';
    $('#qk-name-field').hidden = !signup;
    $$('.qk-etab').forEach((b) => b.classList.toggle('on', b.dataset.qkEmailMode === state.emailMode));
    $('#qk-email-go').textContent = signup ? '회원가입' : '로그인';
    $('#qk-pw').setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
    applyI18n($('#qk-login'));
  }
  $$('.qk-etab').forEach((b) => b.addEventListener('click', () => { state.emailMode = b.dataset.qkEmailMode; syncEmailMode(); setLoginErr(''); }));

  function showLogin(reason, { scroll = true } = {}) {
    const panel = $('#qk-login');
    panel.hidden = false;
    const why = LOGIN_WHY[reason] || LOGIN_WHY.default;
    $('#qk-login-why').textContent = why;
    setLoginErr('');
    const pendCode = state.pending && state.pending.code;
    if (pendCode) $('#qk-code').value = pendCode;
    applyI18n(panel);
    preloadGoogleSdk();
    if (scroll) { try { panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} }
  }
  function hideLogin() {
    const panel = $('#qk-login');
    if (panel) panel.hidden = true;
    setLoginErr('');
  }
  $('#qk-login-close').addEventListener('click', () => { hideLogin(); });

  async function onEmailSubmit() {
    const btn = $('#qk-email-go');
    if (btn.disabled) return;
    const email = $('#qk-email').value.trim();
    const pw = $('#qk-pw').value;
    const name = $('#qk-su-name').value.trim();
    setLoginErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setLoginErr(authErrorMessage({ code: 'INVALID_EMAIL' })); return; }
    if (pw.length < 6) { setLoginErr(authErrorMessage({ code: 'WEAK_PASSWORD' })); return; }
    btn.disabled = true;
    btn.textContent = state.emailMode === 'signup' ? '가입 중...' : '로그인 중...';
    try {
      if (state.emailMode === 'signup') await signUpEmail(email, pw, name || defaultNickFromEmail(email));
      else await signInEmail(email, pw);
      $('#qk-pw').value = '';
      if (!state.pending) hideLogin();
    } catch (e) {
      setLoginErr(authErrorMessage(e));
      reportBlock(state.emailMode === 'signup' ? 'signup' : 'login', (e && e.code) || 'login-failed', authErrorMessage(e));
    } finally {
      btn.disabled = false;
      btn.textContent = state.emailMode === 'signup' ? '회원가입' : '로그인';
      applyI18n(btn);
    }
  }
  $('#qk-email-go').addEventListener('click', onEmailSubmit);
  ['#qk-email', '#qk-pw', '#qk-su-name'].forEach((sel) => {
    $(sel).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onEmailSubmit(); } });
  });

  $('#qk-google').addEventListener('click', async () => {
    const btn = $('#qk-google');
    if (btn.disabled) return;
    btn.disabled = true; setLoginErr('');
    try {
      const res = await signInGoogle();
      if (res && res.redirecting) {
        toast('Google 로그인 화면으로 이동해요...', 'ok');
      } else if (!state.pending) {
        hideLogin();
      }
    } catch (e) {
      setLoginErr(authErrorMessage(e));
      reportBlock('login', (e && e.code) || 'google-failed', authErrorMessage(e));
    } finally {
      btn.disabled = false;
    }
  });

  async function onLogout() {
    // 진행 중인 방이 있으면 조용히 정리(방장은 방 닫기, 참가자는 대기 중일 때만 빼기)
    if (state.phase === 'room' && state.code) {
      const u = getAuthUser();
      const code = state.code; const role = state.role; const status = state.room?.status;
      exitRoomLocal();
      if (u) {
        if (role === 'host') closeRoom(code, u.uid).catch(() => {});
        else if (status === 'ready') leaveRoom(code, u.uid).catch(() => {});
      }
    }
    await signOutAuth();
    toast('로그아웃했어요.', 'ok');
  }

  function onAuthChange(u) {
    const had = !!state.authUser;
    state.authUser = u;
    renderWho();
    const nickEl = $('#qk-nick');
    if (u) {
      if (nickEl && !nickEl.value.trim()) nickEl.value = defaultNick(u);
      if (state.pending && !state.busy) {
        const p = state.pending; state.pending = null;
        runPending(p);
      } else if (!state.pending) {
        if (!$('#qk-login').hidden) hideLogin();
      }
    } else if (had) {
      // 로그아웃됨 — 화면만 정리
      if (nickEl && nickEl.value.trim() === defaultNick({ email: '', displayName: '' })) nickEl.value = '';
    }
  }

  function runPending(p) {
    hideLogin();
    if (p.type === 'create') {
      state.qMode = p.form.mode; state.qSpace = p.form.space;
      if (p.form.language) state.uLang = p.form.language;
      if (p.form.placeId) state.uPlace = p.form.placeId;
      if (p.form.mode) state.uMode = p.form.mode;
      state.uBots = !!p.form.bots;
      if (p.form.nickname) $('#qk-nick').value = p.form.nickname;
      syncQuickForm();
      executeCreate({ ...p.form, nickname: $('#qk-nick').value.trim() || p.form.nickname || defaultNick(getAuthUser()) });
    } else if (p.type === 'join') {
      if (p.code) $('#qk-code').value = p.code;
      executeJoin(p.code, p.nickname || $('#qk-nick').value.trim() || defaultNick(getAuthUser()));
    } else if (p.type === 'resume') {
      resumeSession(p.code);
    }
  }

  // ---------- 방 만들기 / 입장 ----------
  function quickFormValues() {
    const place = urSelectedPlace() || urPlacesFor(state.uLang)[0];
    return {
      mode: state.uMode, space: (place && place.space) || 'dokdo',
      language: state.uLang, placeId: place ? place.id : '', placeLabel: place ? place.label : '', launchUrl: place ? (place.launchUrl || '') : '',
      bots: !!state.uBots,
      nickname: ($('#qk-nick').value || '').trim().slice(0, 20) || defaultNick(getAuthUser()),
    };
  }

  function handleRoomError(e, pending) {
    const code = (e && e.code) || '';
    if (code === 'auth-required' || code === 'auth-requires-login') {
      state.pending = pending || null;
      showLogin(pending && pending.type === 'join' ? 'join' : 'create');
      return;
    }
    const map = {
      'room-limit': '지금 간편 대결 방이 너무 많아요. 잠시 후 다시 시도해 주세요.',
      'no-code': '방 번호를 만들지 못했어요. 다시 한 번 눌러 주세요.',
      network: '인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
      'not-found': '방을 찾을 수 없어요. 코드를 확인해 주세요.',
      'not-host': '방장만 할 수 있어요.',
      'need-players': '최소 2명부터 시작할 수 있어요!',
      conflict: '다른 친구가 동시에 눌렀어요. 다시 한 번 눌러 주세요.',
    };
    const msg = map[code] || (pending && pending.type === 'join' ? '방에 들어가지 못했어요. 다시 시도해 주세요.' : '방을 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
    const pForm = pending && pending.form;
    const modeTag = pForm && pForm.mode ? (' · ' + pForm.mode + (pForm.language ? '/' + pForm.language : '')) : '';
    reportBlock(pending && pending.type === 'join' ? 'room_join' : 'room_create', code || 'room-error', (pending && pending.type === 'join' ? '4자리 코드 입장' : '통합 방 만들기' + modeTag) + ' 실패: ' + msg);
    if (pending && pending.type === 'join') setJoinMsg(msg); else setEntryMsg(msg);
    toast(msg, 'err');
  }

  async function executeCreate(form) {
    if (state.busy) return;
    const user = getAuthUser();
    if (!user) { state.pending = { type: 'create', form }; showLogin('create'); return; }
    state.busy = true; setEntryMsg('');
    const btn = $('#qk-create');
    btn.disabled = true; btn.textContent = '방 만드는 중...'; applyI18n(btn);
    try {
      let room = await createRoom({
        mode: form.mode, space: form.space, user, nickname: form.nickname || defaultNick(user),
        language: form.language, placeId: form.placeId, placeLabel: form.placeLabel, launchUrl: form.launchUrl,
      });
      // 🤖 빈자리 AI 봇으로 채우기 (선택) — 기존 간편 대결 봇 엔진 그대로
      if (form.bots) {
        try {
          const res = await fillBotsWithAi(room.code, user.uid);
          if (res && res.ok && res.room) room = res.room;
        } catch (e) { console.warn('[ur] bot fill skipped', e && e.message); }
      }
      // 📦 이 기기에도 마지막 통합 방 기록 저장 (local + Firestore 둘 다)
      try {
        localStorage.setItem('p3d.unified.lastRoom.v1', JSON.stringify({
          code: room.code, language: room.language, placeId: room.placeId, placeLabel: room.placeLabel,
          launchUrl: room.launchUrl, mode: room.mode, maxPlayers: roomMaxPlayers(room), createdAt: Date.now(),
        }));
      } catch (_) {}
      enterRoom(room, 'host');
    } catch (e) {
      handleRoomError(e, { type: 'create', form });
    } finally {
      state.busy = false;
      if (btn.isConnected) { btn.disabled = false; btn.textContent = '⚡ 이 설정으로 방 만들기'; applyI18n(btn); }
    }
  }

  async function executeJoin(rawCode, nickname) {
    const code = normalizeCode(rawCode);
    if (!/^\d{4}$/.test(code)) { setJoinMsg('4자리 숫자 입장 코드를 입력해 주세요.'); try { $('#qk-code').focus(); } catch (_) {} return; }
    state.urlJoin = code;
    try { history.replaceState(null, '', `#/tournaments?tab=quick&join=${code}`); } catch (_) {}
    const user = getAuthUser();
    if (!user) {
      $('#qk-code').value = code;
      state.pending = { type: 'join', code, nickname: nickname || $('#qk-nick').value.trim() };
      showLogin('join');
      return;
    }
    if (state.busy) return;
    state.busy = true; setJoinMsg(''); setEntryMsg('');
    try {
      const res = await joinRoom(code, user, nickname || $('#qk-nick').value.trim() || defaultNick(user));
      if (res.ok) {
        enterRoom(res.room, res.room.hostUid === user.uid ? 'host' : 'player');
      } else {
        const msgMap = {
          full: '정원 마감! 이 방은 이미 가득 찼어요.',
          started: '이미 경기가 시작된 방이에요. 방장이 끝낸 뒤 다시 들어와 주세요.',
          finished: '이미 끝난 방이에요. 새 방을 만들어 보세요.',
          'not-found': '입장 코드에 맞는 방을 찾을 수 없어요. 코드를 다시 확인해 주세요.',
          expired: '이 방은 시간이 지나 닫혔어요. 새 방을 만들어 주세요.',
          'auth-required': '로그인이 필요해요. 다시 로그인해 주세요.',
        };
        const msg = msgMap[res.error] || '방에 들어가지 못했어요. 다시 시도해 주세요.';
        if (res.error === 'auth-required') { state.pending = { type: 'join', code, nickname }; showLogin('join'); return; }
        reportBlock('room_join', res.error || 'join-failed', '4자리 코드 입장 실패: ' + msg);
        setJoinMsg(msg);
        toast(msg, 'err');
      }
    } catch (e) {
      handleRoomError(e, { type: 'join', code, nickname });
    } finally {
      state.busy = false;
    }
  }

  $('#qk-create').addEventListener('click', () => {
    const form = quickFormValues();
    if (!getAuthUser()) { state.pending = { type: 'create', form }; showLogin('create'); return; }
    executeCreate(form);
  });
  $('#qk-join-btn').addEventListener('click', () => executeJoin($('#qk-code').value, ($('#qk-nick').value || '').trim()));
  $('#qk-code').addEventListener('input', () => {
    const el = $('#qk-code');
    const digits = normalizeCode(el.value);
    if (el.value !== digits) el.value = digits;
    setJoinMsg('');
  });
  $('#qk-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); executeJoin($('#qk-code').value, ($('#qk-nick').value || '').trim()); } });

  // ---------- 방 입장 후: 폴링 + 로컬 게임 상태 ----------
  function myUid() { const u = getAuthUser(); return u ? u.uid : ''; }
  function myParticipant(room) {
    const uid = myUid(); if (!room || !uid) return null;
    return (room.participants || []).find((p) => p.uid === uid) || null;
  }

  function resetGameForRoom(room) {
    const me = myParticipant(room);
    const seed = room.seed || 0;
    state.game = {
      seed,
      questions: seed ? pickQuestions(seed, room.qCount || QUIZ_COUNT, room.language || 'ko') : [],
      answers: {},
      score: me ? me.score || 0 : 0,
      correct: me ? me.correct || 0 : 0,
      answered: me ? me.answered || 0 : 0,
    };
    state.finishTried = '';
    state.lastMiniHtml = '';
    state.lastSig = '';
    state.renderKey = '';
  }

  function ensureWriter() {
    const uid = myUid();
    if (!uid || !state.code) return null;
    if (!state.writer || state.writer.uid !== uid || state.writer.code !== state.code) {
      if (state.writer) { try { state.writer.stop(); } catch (_) {} }
      const w = createProgressWriter(state.code, uid, {
        onError: (e) => {
          reportBlock('score_save', (e && e.code) || 'progress-save-failed', (e && e.message) || '점수·진행 저장 실패');
          if (e && e.code === 'auth-required') { state.pending = { type: 'resume', code: state.code }; showLogin('resume', { scroll: false }); }
        },
      });
      w.uid = uid; w.code = state.code;
      state.writer = w;
    }
    return state.writer;
  }

  function stopPolling() {
    if (state.poll) { try { state.poll.stop(); } catch (_) {} state.poll = null; }
  }
  function stopTick() {
    if (state.tickTimer) { clearInterval(state.tickTimer); state.tickTimer = null; }
  }
  function startPolling() {
    stopPolling();
    if (!state.code) return;
    state.poll = subscribeRoom(state.code, (room, err) => {
      if (state.phase !== 'room') return;
      if (err) return; // 일시적 네트워크 오류 — 다음 폴링에서 회복
      if (!room) { // 방이 닫힘
        toast('방이 닫혔어요.', 'err');
        exitRoomLocal();
        return;
      }
      const prev = state.room;
      state.room = room;
      if (room.status === 'live' && state.game && state.game.seed !== room.seed) resetGameForRoom(room);
      if (room.status === 'ready' && prev && prev.status !== 'ready') resetGameForRoom(room);
      const st = computeRoomState(room, Date.now());
      if (room.status === 'live' && st.isDone) maybeAutoFinish(room);
      renderRoom(false);
      applyEntryVisibility();
    }, { intervalMs: POLL_MS });
  }
  function startTick() {
    stopTick();
    state.tickTimer = setInterval(onTick, 200);
  }
  function maybeAutoFinish(room) {
    if (!room || room.status !== 'live') return;
    const st = computeRoomState(room, Date.now());
    if (!st.isDone) return;
    const key = `${room.code}:${room.startedAt}`;
    if (state.finishTried === key) return;
    state.finishTried = key;
    try { if (state.writer) state.writer.flush(); } catch (_) {}
    const user = getAuthUser();
    if (!user) return;
    if (!roomHasBots(room)) { finishRoom(room.code).catch(() => {}); return; }
    if (state.role === 'host') { finishWithBots(room); return; }
    // 참가자(비방장): 방장이 봇 마지막 점수를 저장하고 마무리할 때까지 잠시 기다렸다가,
    // 응답이 없을 때만 안전하게 직접 마무리합니다. (봇 시뮬레이션은 방장 1곳에서만)
    const code = room.code; const startedAt = room.startedAt;
    const t = setTimeout(async () => {
      try {
        if (state.phase !== 'room' || !state.room || state.room.code !== code) return;
        if (state.room.status !== 'live' || state.room.startedAt !== startedAt) return;
        const fresh = await getRoom(code);
        if (fresh && fresh.status === 'live' && fresh.startedAt === startedAt) await finishRoom(code);
      } catch (_) {}
    }, 6500);
    state.timers.push(t);
  }

  // ---------- 🤖 AI 봇 호스트 시뮬레이션 (방장 기기 1곳에서만 · Firestore 배치 쓰기) ----------
  function roomHasBots(room) {
    return !!(room && Array.isArray(room.participants) && room.participants.some((p) => p.bot));
  }
  function stopBotSim() {
    if (state.botTimer) { clearInterval(state.botTimer); state.botTimer = null; }
    state.botInFlight = false;
    state.botKey = '';
  }
  function syncBotSim() {
    const room = state.room;
    const isHost = state.phase === 'room' && state.role === 'host' && room && room.hostUid === myUid();
    if (!isHost || room.status !== 'live' || !roomHasBots(room)) {
      if (state.botTimer) stopBotSim();
      state.botKey = '';
      return;
    }
    const key = `${room.code}:${room.startedAt}`;
    if (state.botTimer && state.botKey === key) return;
    stopBotSim();
    state.botKey = key;
    state.botLastFlush = 0;
    state.botTimer = setInterval(botSimTick, BOT_TICK_MS);
    botSimTick();
  }
  async function botSimTick() {
    if (!state.botTimer) return;
    const room = state.room;
    if (!room || room.status !== 'live' || state.role !== 'host') { stopBotSim(); return; }
    if (state.botInFlight) return;
    const now = Date.now();
    const st = computeRoomState(room, now);
    const due = st.isDone || (now - state.botLastFlush >= BOT_FLUSH_MS);
    if (!due) return;
    const desired = computeBotStates(room, now);
    const patches = diffBotPatches(room, desired);
    if (!patches.length) return; // 바뀐 봇 점수가 없으면 쓰지 않음 (Firestore 쓰기 절약)
    state.botInFlight = true;
    state.botLastFlush = now;
    try {
      const updated = await commitBotProgress(room.code, myUid(), desired);
      if (updated && updated.status === 'live' && state.phase === 'room' && state.room
        && state.room.code === room.code && state.room.startedAt === room.startedAt) {
        state.room = updated;
        renderRoom(false);
      }
    } catch (e) {
      if (e && (e.code === 'not-host' || e.code === 'auth-required')) stopBotSim();
    } finally {
      state.botInFlight = false;
    }
  }
  async function finishWithBots(room) {
    const code = room.code; const startedAt = room.startedAt;
    stopBotSim();
    try {
      // 마지막 문제까지의 봇 점수를 한 번에 저장한 뒤 finished 로 마무리 (최종 순위표 확정)
      const desired = computeBotStates(room, Date.now() + 50);
      await commitBotProgress(code, myUid(), desired);
    } catch (_) {}
    try { await finishRoom(code); } catch (_) {}
    try {
      if (state.phase === 'room' && state.room && state.room.code === code && state.room.startedAt === startedAt) {
        const fresh = await getRoom(code);
        if (fresh) { state.room = fresh; renderRoom(false); }
      }
    } catch (_) {}
  }
  function onTick() {
    if (state.phase !== 'room' || !state.room) return;
    const st = computeRoomState(state.room, Date.now());
    if (state.room.status === 'live' && st.isDone) maybeAutoFinish(state.room);
    const key = `${st.phase}|${st.qIndex}|${st.isDone ? 1 : 0}`;
    if (key !== state.renderKey) {
      state.renderKey = key;
      renderRoom(true);
    } else {
      updateRoomDynamic(st);
    }
  }
  function applyEntryVisibility() {
    const inRoom = state.phase === 'room';
    const entry = $('#qk-entry');
    if (entry) entry.hidden = inRoom;
    const roomEl = $('#qk-room');
    if (roomEl) roomEl.hidden = !inRoom;
  }

  function enterRoom(room, role) {
    state.room = room; state.code = room.code; state.role = role; state.phase = 'room';
    state.urlJoin = '';
    state.botTeamPick = 0; state.botBusy = false;
    try { history.replaceState(null, '', '#/tournaments?tab=quick'); } catch (_) {}
    saveSession({ code: room.code, role });
    hideLogin(); setEntryMsg(''); setJoinMsg('');
    resetGameForRoom(room);
    ensureWriter();
    applyEntryVisibility();
    renderRoom(true);
    startPolling();
    startTick();
    try { $('#qk-room').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
  }

  function exitRoomLocal() {
    stopPolling(); stopTick(); stopBotSim();
    if (state.writer) { try { state.writer.stop(); } catch (_) {} state.writer = null; }
    state.room = null; state.code = null; state.role = null; state.phase = 'form';
    state.game = null; state.lastSig = ''; state.renderKey = ''; state.finishTried = '';
    state.urlJoin = ''; state.botTeamPick = 0; state.botBusy = false;
    saveSession(null);
    const roomEl = $('#qk-room');
    if (roomEl) { roomEl.hidden = true; roomEl.innerHTML = ''; }
    applyEntryVisibility();
    try { history.replaceState(null, '', '#/tournaments?tab=quick'); } catch (_) {}
  }

  async function resumeSession(code) {
    const c = normalizeCode(code);
    if (!getAuthUser()) { state.pending = { type: 'resume', code: c }; showLogin('resume'); return; }
    try {
      const room = await getRoom(c);
      if (!room) { saveSession(null); setEntryMsg('이어서 하던 방을 찾을 수 없어요. 새 방을 만들어 보세요.'); return; }
      const me = myParticipant(room);
      if (!me) { saveSession(null); setEntryMsg('이 대결에 참여한 기록이 없어요.'); return; }
      const nickEl = $('#qk-nick'); if (nickEl) nickEl.value = me.name || nickEl.value;
      enterRoom(room, room.hostUid === myUid() ? 'host' : 'player');
    } catch (e) {
      setEntryMsg('방 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      reportBlock('room_join', (e && e.code) || 'resume-failed', (e && e.message) || '이어서 하던 방 불러오기 실패');
    }
  }

  // ---------- 서버 액션 버튼 ----------
  async function onStartGame() {
    const room = state.room; if (!room) return;
    const btn = $('#qk-start'); if (!btn || btn.disabled) return;
    btn.disabled = true;
    // 🚀 선택한 3D 방탈출 입장: 클릭 순간(사용자 제스처)에 바로 새 탭으로 엽니다.
    //    ?room=XXXX&lang=..&mode=.. 를 붙여 두어 실시간 멀티 연동 준비 완료 · 단일 플레이도 그대로 동작.
    const launchAbs = absUrl(roomLaunchUrl(room));
    let venueWin = null;
    if (launchAbs) {
      try { venueWin = window.open(launchAbs, '_blank'); if (venueWin) { try { venueWin.opener = null; } catch (_) {} } } catch (_) {}
    }
    try {
      const res = await startRoom(room.code, myUid());
      if (res.ok) {
        state.room = res.room;
        resetGameForRoom(res.room);
        ensureWriter();
        state.renderKey = ''; state.lastSig = '';
        renderRoom(true);
        startPolling(); // 종료 후 폴링이 멈춰 있었다면 다시 시작
        if (launchAbs) toast('선택한 3D 방탈출이 새 탭에서 열렸어요! 이 화면의 간편 퀴즈도 함께 시작돼요.', 'ok');
      } else if (res.error === 'need-players') {
        try { if (venueWin && !venueWin.closed) venueWin.close(); } catch (_) {}
        toast('최소 2명부터 시작할 수 있어요!', 'err');
        btn.disabled = false;
      } else if (res.error === 'already-started') {
        toast('이미 경기가 시작됐어요.', 'err');
      } else {
        try { if (venueWin && !venueWin.closed) venueWin.close(); } catch (_) {}
        reportBlock('game_start', res.error || 'start-failed', '게임 시작 실패 (' + (room.mode || '') + '): ' + (res.error || 'unknown'));
        toast('게임을 시작하지 못했어요. 다시 시도해 주세요.', 'err');
        btn.disabled = false;
      }
    } catch (e) {
      try { if (venueWin && !venueWin.closed) venueWin.close(); } catch (_) {}
      const msg = e && e.code === 'auth-required' ? '로그인이 필요해요. 다시 로그인해 주세요.' : e && e.code === 'not-host' ? '방장만 시작할 수 있어요.' : '게임을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.';
      reportBlock('game_start', (e && e.code) || 'start-error', '게임 시작 오류 (' + (room.mode || '') + '): ' + msg);
      toast(msg, 'err');
      btn.disabled = false;
      if (e && e.code === 'auth-required') { state.pending = { type: 'resume', code: room.code }; showLogin('resume'); }
    }
  }

  async function onRestartGame() {
    const room = state.room; if (!room) return;
    const btn = $('#qk-again'); if (btn) btn.disabled = true;
    try {
      const res = await restartRoom(room.code, myUid());
      if (res.ok) {
        state.room = res.room;
        resetGameForRoom(res.room);
        renderRoom(true);
        startPolling();
      }
    } catch (e) {
      toast('다시 준비하지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
      if (btn) btn.disabled = false;
      if (e && e.code === 'auth-required') { state.pending = { type: 'resume', code: room.code }; showLogin('resume'); }
    }
  }

  function onLeaveClick() {
    const room = state.room; const code = state.code; const role = state.role; const uid = myUid();
    const status = room ? room.status : '';
    exitRoomLocal();
    if (!uid || !code) return;
    if (role === 'host') {
      closeRoom(code, uid).catch(() => {});
      toast('방을 닫았어요.', 'ok');
    } else {
      if (status === 'ready') leaveRoom(code, uid).catch(() => {});
      toast('방에서 나왔어요.', 'ok');
    }
  }

  // ---------- 🤖 AI 봇 채우기 / 모두 비우기 (대기실 · 방장) ----------
  async function onBotFill() {
    const room = state.room;
    if (!room || state.botBusy) return;
    if (state.role !== 'host') { toast('봇은 방장만 채우거나 비울 수 있어요.', 'err'); return; }
    state.botBusy = true;
    const btn = $('#qk-bot-fill');
    if (btn) { btn.disabled = true; btn.textContent = '봇 채우는 중...'; }
    try {
      const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
      const teamSel = $('#qk-bot-teamcount');
      const opts = (mode.teams && mode.id !== '1v1' && teamSel) ? { teamCount: Number(teamSel.value) || 0 } : {};
      const res = await fillBotsWithAi(room.code, myUid(), opts);
      if (res && res.ok) {
        const before = room.participants.filter((p) => p.bot).length;
        const after = res.room.participants.filter((p) => p.bot).length;
        const added = Math.max(0, after - before);
        state.room = res.room;
        state.botTeamPick = 0;
        toast(added > 0 ? `🤖 AI 봇 ${added}명을 채웠어요!` : (res.room.participants.length >= roomMaxPlayers(res.room) ? '이미 정원이 가득 차 있어요.' : '이미 빈자리까지 AI 봇이 가득해요.'), 'ok');
        state.lastSig = ''; state.renderKey = '';
        renderRoom(true);
      } else if (res && res.error === 'not-ready') {
        toast('게임 시작 전 대기실에서만 봇을 채울 수 있어요.', 'err');
      } else {
        toast('AI 봇을 채우지 못했어요. 다시 시도해 주세요.', 'err');
      }
    } catch (e) {
      const msg = e && e.code === 'not-host' ? '방장만 봇을 채울 수 있어요.'
        : e && e.code === 'auth-required' ? '로그인이 필요해요. 다시 로그인해 주세요.'
        : 'AI 봇을 채우지 못했어요. 잠시 후 다시 시도해 주세요.';
      toast(msg, 'err');
      if (e && e.code === 'auth-required') { state.pending = { type: 'resume', code: room.code }; showLogin('resume'); }
    } finally {
      state.botBusy = false;
      if (state.phase === 'room' && state.room) { state.lastSig = ''; renderRoom(true); }
    }
  }

  async function onBotClear() {
    const room = state.room;
    if (!room || state.botBusy) return;
    if (state.role !== 'host') { toast('봇은 방장만 채우거나 비울 수 있어요.', 'err'); return; }
    state.botBusy = true;
    const btn = $('#qk-bot-clear');
    if (btn) { btn.disabled = true; btn.textContent = '봇 비우는 중...'; }
    try {
      const res = await clearBots(room.code, myUid());
      if (res && res.ok) {
        state.room = res.room;
        state.botTeamPick = 0;
        toast(res.removed > 0 ? '🧹 봇을 모두 비웠어요.' : '비울 AI 봇이 없어요.', 'ok');
        state.lastSig = ''; state.renderKey = '';
        renderRoom(true);
      } else if (res && res.error === 'not-ready') {
        toast('게임 시작 전 대기실에서만 봇을 비울 수 있어요.', 'err');
      } else {
        toast('AI 봇을 비우지 못했어요. 다시 시도해 주세요.', 'err');
      }
    } catch (e) {
      const msg = e && e.code === 'not-host' ? '방장만 봇을 비울 수 있어요.'
        : e && e.code === 'auth-required' ? '로그인이 필요해요. 다시 로그인해 주세요.'
        : 'AI 봇을 비우지 못했어요. 잠시 후 다시 시도해 주세요.';
      toast(msg, 'err');
      if (e && e.code === 'auth-required') { state.pending = { type: 'resume', code: room.code }; showLogin('resume'); }
    } finally {
      state.botBusy = false;
      if (state.phase === 'room' && state.room) { state.lastSig = ''; renderRoom(true); }
    }
  }

  function onAnswer(idx) {
    const room = state.room;
    if (!room || room.status !== 'live' || !state.game) return;
    const st = computeRoomState(room, Date.now());
    if (st.phase !== 'question' || st.isDone) return;
    const qi = st.qIndex;
    if (state.game.answers[qi]) return;
    const q = state.game.questions[qi];
    if (!q) return;
    const choice = Number(idx);
    if (!Number.isFinite(choice) || choice < 0 || choice >= q.options.length) return;
    const correct = String(q.options[choice]) === String(q.answer);
    const ratio = Math.max(0, Math.min(1, st.qRemainingMs / st.perQMs));
    const pts = correct ? 100 + Math.round(50 * ratio) : 0;
    state.game.answers[qi] = { choice, correct, pts };
    state.game.answered = Math.min(st.qCount, state.game.answered + 1);
    if (correct) { state.game.correct += 1; state.game.score += pts; }
    const w = ensureWriter();
    if (w) w.push({ score: state.game.score, correct: state.game.correct, answered: state.game.answered, progress: Math.round((state.game.answered / st.qCount) * 1000) / 10 });
    try { if (correct) window.__p3dSfxOk && window.__p3dSfxOk(); } catch (_) {}
    renderRoom(true);
  }

  // ---------- 방 화면 그리기 ----------
  function pChip(p, hostUid, me) {
    const bot = !!p.bot;
    return `<span class="qk-pchip${p.uid === me ? ' me' : ''}${p.uid === hostUid ? ' host' : ''}${bot ? ' bot' : ''}" data-uid="${esc(p.uid)}" title="${esc((bot ? '🤖 ' : '') + p.name)}">${p.uid === hostUid ? '<span class="qk-crown" data-i18n-skip="1">👑</span>' : ''}${bot ? '<span class="qk-bot-ico" data-i18n-skip="1">🤖</span>' : ''}<span data-i18n-skip="1">${esc(p.name)}</span></span>`;
  }

  function participantsHtml(room, st, me) {
    const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
    if (mode.teams) {
      const teamCount = roomTeamCount(room);
      const names = (room.teamNames && room.teamNames.length) ? room.teamNames : teamNamesFor(teamCount);
      const cls = teamCount > 4 ? ' many' : teamCount > 2 ? ' mid' : '';
      return `<div class="qk-teams${cls}">${Array.from({ length: teamCount }, (_, t) => {
        const list = room.participants.filter((p) => (p.team == null ? 0 : p.team) === t);
        const cap = mode.teamSize;
        const slots = Array.from({ length: Math.max(0, cap - list.length) }).map(() => '<span class="qk-slot">빈 자리</span>').join('');
        return `<div class="qk-team ${t < 2 ? `qk-team-${t}` : 'qk-team-x'}" data-team="${t}">
          <div class="qk-team-head"><b>${esc(teamNameAt(names, t))}</b><span class="qk-team-count">${list.length}/${cap}</span></div>
          <div class="qk-team-list">${list.map((p) => pChip(p, room.hostUid, me)).join('')}${slots}</div>
        </div>`;
      }).join('')}</div>`;
    }
    const cap = roomMaxPlayers(room);
    return `<div class="qk-team qk-team-30">
      <div class="qk-team-head"><b>🏟️ 참가자</b><span class="qk-team-count">${room.participants.length}/${cap}</span></div>
      <div class="qk-team-list">${room.participants.map((p) => pChip(p, room.hostUid, me)).join('')}${room.participants.length === 0 ? '<span class="qk-slot">빈 자리</span>' : ''}</div>
    </div>`;
  }

  function miniBoardHtml(room, st, me) {
    const teams = st.teams.length ? `<div class="qk-mini-teams${st.teams.length > 2 ? ' many' : ''}">${st.teams.map((tm) => `<div class="qk-mini-team t${tm.team}"><b>${esc(teamNameAt(room.teamNames, tm.team))}</b><span>${tm.score}</span></div>`).join('')}</div>` : '';
    const rows = st.ranked.slice(0, 12).map((r) => `<div class="qk-mb-row${r.uid === me ? ' me' : ''}">
        <span class="qk-mb-rank">${r.rank}</span>
        <span class="qk-mb-name" data-i18n-skip="1">${esc(r.name)}</span>
        ${r.team != null ? `<span class="qk-mb-team t${r.team}">${esc(teamNameAt(room.teamNames, r.team))}</span>` : ''}
        <b class="qk-mb-score">${r.score}</b>
      </div>`).join('');
    return `${teams}<div class="qk-mb-rows">${rows || '<p class="qk-hint">아직 참가자가 없어요.</p>'}</div>`;
  }

  function questionHtml(st, me) {
    const q = state.game && state.game.questions ? state.game.questions[st.qIndex] : null;
    if (!q) return '<div class="qk-q-card"><p class="qk-q-text" data-i18n-skip="1">문제를 불러오는 중이에요...</p></div>';
    const ans = state.game.answers[st.qIndex];
    const locked = !!ans;
    const keys = ['A', 'B', 'C', 'D'];
    const opts = q.options.map((o, i) => {
      let cls = 'qk-opt';
      if (locked) {
        const isAns = String(o) === String(q.answer);
        if (isAns) cls += ' correct';
        if (ans.choice === i) cls += ' chosen';
        if (ans.choice === i && !ans.correct) cls += ' wrong';
      }
      const mark = locked ? (String(o) === String(q.answer) ? '<span class="qk-opt-mark" data-i18n-skip="1">✓</span>' : (ans.choice === i ? '<span class="qk-opt-mark" data-i18n-skip="1">✗</span>' : '')) : '';
      return `<button type="button" class="${cls}" data-qk-opt="${i}" ${locked ? 'disabled' : ''} aria-pressed="${locked && ans.choice === i ? 'true' : 'false'}">
        <span class="qk-opt-key" data-i18n-skip="1">${keys[i] || i + 1}</span>
        <span class="qk-opt-text" data-i18n-skip="1">${esc(o)}</span>${mark}
      </button>`;
    }).join('');
    let fb = '<p class="qk-fb-hint">빠르고 정확하게! 정답이면 점수가 더 높아요</p>';
    if (locked) {
      fb = ans.correct
        ? `<p class="qk-fb ok"><span>🎉 정답!</span> <b data-i18n-skip="1">+${ans.pts}</b></p>`
        : `<p class="qk-fb no"><span>아쉬워요! 정답은</span> <b data-i18n-skip="1">${esc(q.answer)}</b></p>`;
    }
    return `<div class="qk-q-card" data-qtype="${q.type}">
      ${q.subject ? `<div class="qk-q-meta"><span class="qk-q-sub" data-i18n-skip="1">${esc(q.subject)}</span></div>` : ''}
      <p class="qk-q-text" data-i18n-skip="1">${esc(q.q)}</p>
      <div class="qk-opts ${q.type === 'ox' ? 'is-ox' : ''}">${opts}</div>
      ${fb}
    </div>`;
  }

  function resultHtml(room, st, me) {
    const isTeam = st.teams.length > 0;
    const myRank = st.ranked.find((r) => r.uid === me);
    let podium = '';
    if (isTeam) {
      podium = `<div class="qk-podium">${st.teams.slice(0, 3).map((tm) => {
        const members = st.ranked.filter((r) => (r.team == null ? 0 : r.team) === tm.team).map((r) => r.name).join(' · ');
        const medal = tm.rank === 1 ? '🥇' : tm.rank === 2 ? '🥈' : '🥉';
        const mine = myRank && (myRank.team == null ? 0 : myRank.team) === tm.team;
        return `<div class="qk-pod ${tm.rank === 1 ? 'first' : ''}${mine ? ' mine' : ''}">
          <span class="qk-pod-medal" data-i18n-skip="1">${medal}</span>
          <b class="qk-pod-name">${esc(tm.name)}</b>
          <span class="qk-pod-members" data-i18n-skip="1">${esc(members)}</span>
          <span class="qk-pod-score"><b>${tm.score}</b><small>점</small></span>
        </div>`;
      }).join('')}</div>`;
    } else {
      podium = `<div class="qk-podium">${st.ranked.slice(0, 3).map((r) => {
        const medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : '🥉';
        return `<div class="qk-pod ${r.rank === 1 ? 'first' : ''}${r.uid === me ? ' mine' : ''}">
          <span class="qk-pod-medal" data-i18n-skip="1">${medal}</span>
          <b class="qk-pod-name" data-i18n-skip="1">${esc(r.name)}</b>
          <span class="qk-pod-score"><b>${r.score}</b><small>점</small></span>
        </div>`;
      }).join('')}</div>`;
    }
    const rows = st.ranked.map((r) => `<div class="qk-res-row${r.uid === me ? ' me' : ''}">
        <span class="qk-res-rank">${r.rank}</span>
        <span class="qk-res-name" data-i18n-skip="1">${esc(r.name)}${r.uid === room.hostUid ? ' 👑' : ''}</span>
        ${r.team != null ? `<span class="qk-mb-team t${r.team}">${esc(teamNameAt(room.teamNames, r.team))}</span>` : ''}
        <span class="qk-res-correct"><b>${r.correct}</b><small>문제 정답</small></span>
        <b class="qk-res-score">${r.score}<small>점</small></b>
      </div>`).join('');
    return `<div class="qk-result">
      <div class="qk-result-head">
        <span class="qk-result-kicker">🏆 최종 결과</span>
        <h3>${isTeam ? '우승 팀이 가려졌어요!' : '순위가 가려졌어요!'}</h3>
        ${myRank ? `<p class="qk-me-result"><span>내 순위</span> <b>${myRank.rank}</b> · <span>내 점수</span> <b>${myRank.score}</b><span>점</span></p>` : ''}
      </div>
      ${podium}
      <div class="qk-res-list">${rows}</div>
      <div class="qk-res-actions">
        ${state.role === 'host' ? '<button type="button" class="btn btn-gold" id="qk-again">🔁 같은 멤버로 다시 하기</button>' : ''}
        <a class="btn btn-white" href="#/broadcast?code=${esc(room.code)}" id="qk-result-broadcast">📺 16:9 중계 보기</a>
      </div>
    </div>`;
  }

  // 🤖 AI 봇 채우기 상자 (대기실 · 방장 전용)
  function botBoxHtml(room) {
    const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
    const humans = room.participants.filter((p) => !p.bot).length;
    const bots = room.participants.filter((p) => p.bot).length;
    const total = humans + bots;
    const teamCount = roomTeamCount(room);
    let teamRow = '';
    if (mode.teams && mode.id !== '1v1') {
      const maxT = maxTeamsForMode(mode);
      const cur = state.botTeamPick || teamCount;
      const set = new Set([2, 4, 8, maxT, teamCount, cur]);
      const opts = [...set].filter((n) => n >= 2 && n <= maxT).sort((a, b) => a - b)
        .map((n) => `<option value="${n}"${n === cur ? ' selected' : ''}>${n}팀 (${n * mode.teamSize}명)</option>`).join('');
      teamRow = `<label class="qk-bot-teamrow" for="qk-bot-teamcount"><span>팀 수</span><select id="qk-bot-teamcount" class="qk-bot-select">${opts}</select></label>`;
    }
    const busy = !!state.botBusy;
    return `<div class="qk-bot-box" id="qk-bot-box">
      <div class="qk-bot-head">
        <b>🤖 AI 봇</b>
        <span class="qk-bot-count">사람 ${humans}명 · 🤖 봇 ${bots}명 · 총 ${total}명</span>
        ${mode.teams ? `<span class="qk-bot-teamchip">${teamCount}팀</span>` : ''}
      </div>
      <div class="qk-bot-row">
        ${teamRow}
        <div class="qk-bot-actions">
          <button type="button" class="btn btn-hero" id="qk-bot-fill" ${busy ? 'disabled' : ''}>🤖 빈자리 AI 봇으로 채우기</button>
          <button type="button" class="btn btn-white" id="qk-bot-clear" ${(bots === 0 || busy) ? 'disabled' : ''}>🧹 봇 모두 비우기</button>
        </div>
      </div>
      <p class="qk-bot-hint">🤖 AI 봇은 방장 화면에서 자동으로 문제를 풀어요. 사람 전용 대회로 돌아갈 땐 [🧹 봇 모두 비우기]를 누르세요.</p>
    </div>`;
  }

  // 🏷️ 대기실 장소 배지 + 입장 링크·16:9 중계 링크 줄
  function venueBadgeHtml(room) {
    const meta = placeMetaForRoom(room);
    if (!meta) return '';
    return `<span class="qk-venue" id="qk-venue" data-ur-place="${esc(meta.id)}"><span class="qk-venue-ico" data-i18n-skip="1">${meta.icon}</span><span class="qk-venue-l">장소</span> <b class="qk-venue-name">${esc(meta.label)}</b></span>`;
  }
  function roomLinksHtml(room) {
    const launch = absUrl(roomLaunchUrl(room));
    const bcast = roomBroadcastUrl(room.code);
    return `<div class="qk-links" id="qk-links">
      ${launch ? `<label class="tn-label" for="qk-launch-url">🚀 게임 입장 링크</label>
      <div class="link-row qk-link-row"><input type="text" id="qk-launch-url" readonly value="${esc(launch)}"><button type="button" class="btn btn-copy" id="qk-copy-launch">📋 복사</button></div>` : ''}
      <label class="tn-label" for="qk-broadcast-url">📺 16:9 중계</label>
      <div class="link-row qk-link-row"><input type="text" id="qk-broadcast-url" readonly value="${esc(bcast)}"><a class="btn btn-gold" id="qk-broadcast" href="#/broadcast?code=${esc(room.code)}" target="_blank" rel="noopener">📺 16:9 중계 열기</a></div>
    </div>`;
  }

  function buildRoomHtml(room, st, phase, me) {
    const modeInfo = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
    const phaseBadge = phase === 'ready' ? '🕘 대기 중' : phase === 'finished' ? '🏁 종료' : '🟢 진행 중';
    const badgeCls = phase === 'ready' ? 'ready' : phase === 'finished' ? 'finished' : 'live';
    const invite = roomInviteUrl(room.code);
    const broadcast = `#/broadcast?code=${esc(room.code)}`;
    const launchAbs = absUrl(roomLaunchUrl(room));
    const startLabel = launchAbs ? '🚀 게임 시작 (선택한 3D 방탈출로 입장)' : '▶ 게임 시작!';
    let body = '';

    if (phase === 'ready') {
      if (state.role === 'host') {
        const canStart = room.participants.length >= 2;
        body = `<div class="qk-lobby-grid">
          <div class="qk-lobby-left">
            <div class="qk-invite">
              <div class="qk-qr" id="qk-qr">${qrSvg(invite, { cell: 5, margin: 2 })}</div>
              <div class="qk-invite-note">📱 폰 카메라로 QR을 찍거나, 4자리 코드를 친구에게 알려 주세요</div>
            </div>
            <label class="tn-label" for="qk-link">초대 링크</label>
            <div class="link-row qk-link-row"><input type="text" id="qk-link" readonly value="${esc(invite)}"><button type="button" class="btn btn-copy" id="qk-copy">📋 링크 복사</button></div>
            ${roomLinksHtml(room)}
          </div>
          <div class="qk-lobby-right">
            ${participantsHtml(room, st, me)}
            ${botBoxHtml(room)}
            <div class="qk-host-actions">
              <button type="button" class="btn btn-hero" id="qk-start" ${canStart ? '' : 'disabled'}>${startLabel}</button>
            </div>
            <p class="qk-hint">${canStart ? '준비됐으면 게임 시작을 눌러요! 모든 기기에 3초 카운트다운 뒤 같은 문제가 나와요.' : '친구가 코드나 QR로 들어오면 여기에 바로 보여요. 최소 2명부터 시작할 수 있어요.'}</p>
            ${launchAbs ? '<p class="qk-hint qk-venue-note">🚀 게임 시작을 누르면 선택한 3D 방탈출이 새 탭에서 열리고, 이 화면의 간편 실시간 퀴즈도 함께 시작돼요.</p>' : ''}
          </div>
        </div>`;
      } else {
        body = `<div class="qk-lobby-grid">
          <div class="qk-lobby-left qk-wait-card">
            <span class="qk-wait-ico" data-i18n-skip="1">⏳</span>
            <b>방장이 게임을 시작하기를 기다리는 중이에요!</b>
            <p>시작하면 3초 카운트다운 뒤 문제가 나와요. 이 화면을 그대로 켜 두세요.</p>
            <div class="qk-invite-note">친구에게 방 코드 <b>${esc(room.code)}</b> 를 알려 주면 함께 들어올 수 있어요.</div>
          </div>
          <div class="qk-lobby-right">
            ${participantsHtml(room, st, me)}
            ${roomLinksHtml(room)}
            <p class="qk-hint">최대 ${roomMaxPlayers(room)}명까지 들어올 수 있어요.</p>
          </div>
        </div>`;
      }
    } else if (phase === 'finished') {
      body = resultHtml(room, st, me);
    } else {
      body = `<div class="qk-game-grid">
        <div class="qk-game-main">
          ${launchAbs ? `<div class="qk-live-venue"><a class="btn btn-gold qk-venue-go" id="qk-open-venue" href="${esc(launchAbs)}" target="_blank" rel="noopener">🚀 3D 방탈출 입장</a></div>` : ''}
          <div class="qk-g-top">
            <span class="qk-g-prog" id="qk-g-prog">${phase === 'countdown' ? '<span>곧 시작!</span>' : `<span>문제</span> <b id="qk-g-idx">${st.qIndex + 1}</b> / <b id="qk-g-total">${st.qCount}</b>`}</span>
            <span class="qk-g-score"><span>내 점수</span> <b id="qk-score-num">${state.game ? state.game.score : 0}</b> <span>점</span></span>
            <span class="qk-g-time" id="qk-g-time" data-i18n-skip="1">${clockText(phase === 'countdown' ? Math.max(0, st.countdownMs - st.rawElapsedMs) : st.qRemainingMs)}</span>
          </div>
          <div class="qk-g-bar"><i id="qk-g-bar" style="width:${phase === 'countdown' ? 100 : Math.round((st.qRemainingMs / Math.max(1, st.perQMs)) * 100)}%"></i></div>
          ${phase === 'countdown'
            ? `<div class="qk-countdown"><b id="qk-count-num" data-i18n-skip="1">${Math.max(1, Math.ceil((st.countdownMs - st.rawElapsedMs) / 1000))}</b><span>곧 시작합니다!</span><p>같은 문제가 모든 기기에 동시에 나와요!</p></div>`
            : questionHtml(st, me)}
        </div>
        <aside class="qk-game-side">
          <h3>⚡ 실시간 순위</h3>
          <div class="qk-mini-board" id="qk-mini-board">${miniBoardHtml(room, st, me)}</div>
        </aside>
      </div>`;
    }

    return `<div class="qk-room-head" data-phase="${phase}">
        <div class="qk-room-title">
          <span class="qk-room-tag">⚡ 간편 실시간 대결</span>
          <h2 data-i18n-skip="1">${esc(room.name)}</h2>
          <div class="tn-room-badges">
            <span class="tn-code"><span class="tn-code-l">방 코드</span> <b id="qk-room-code">${esc(room.code)}</b></span>
            <span class="tn-chip-static">${esc(MODE_LABEL[room.mode] || room.mode)}</span>
            <span class="tn-chip-static">${esc(spaceName(room.space, 'ko'))}</span>
            ${venueBadgeHtml(room)}
            <span class="qk-badge ${badgeCls}">${phaseBadge}</span>
            ${state.role === 'host' ? '<span class="qk-role-tag">👑 방장</span>' : '<span class="qk-role-tag">🎮 참가자</span>'}
          </div>
        </div>
        <button type="button" class="btn-mini qk-leave-btn" id="qk-leave-top">${phase === 'ready' ? (state.role === 'host' ? '🚪 방 닫기' : '🚪 나가기') : (state.role === 'host' ? '🚪 방 닫기' : '🚪 나가기')}</button>
      </div>
      ${body}`;
  }

  function bindRoomEvents(phase) {
    const copyBtn = $('#qk-copy');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      const url = $('#qk-link') ? $('#qk-link').value : roomInviteUrl(state.code);
      await copyText(url);
      toast('초대 링크를 복사했어요! 📋', 'ok');
    });
    const copyLaunch = $('#qk-copy-launch');
    if (copyLaunch) copyLaunch.addEventListener('click', async () => {
      await copyText($('#qk-launch-url').value);
      toast('게임 입장 링크를 복사했어요! 📋', 'ok');
    });
    const copyBcast = $('#qk-copy-broadcast');
    if (copyBcast) copyBcast.addEventListener('click', async () => {
      await copyText($('#qk-broadcast-url').value);
      toast('16:9 중계 링크를 복사했어요! 📋', 'ok');
    });
    const startBtn = $('#qk-start');
    if (startBtn) startBtn.addEventListener('click', onStartGame);
    const againBtn = $('#qk-again');
    if (againBtn) againBtn.addEventListener('click', onRestartGame);
    const leaveBtn = $('#qk-leave-top');
    if (leaveBtn) leaveBtn.addEventListener('click', onLeaveClick);
    const botFillBtn = $('#qk-bot-fill');
    if (botFillBtn) botFillBtn.addEventListener('click', onBotFill);
    const botClearBtn = $('#qk-bot-clear');
    if (botClearBtn) botClearBtn.addEventListener('click', onBotClear);
    const botTeamSel = $('#qk-bot-teamcount');
    if (botTeamSel) botTeamSel.addEventListener('change', () => { state.botTeamPick = Number(botTeamSel.value) || 0; });
    $$('[data-qk-opt]').forEach((b) => b.addEventListener('click', () => onAnswer(b.dataset.qkOpt)));
  }

  function renderRoom(force) {
    const room = state.room;
    if (!room) return;
    const now = Date.now();
    const st = computeRoomState(room, now);
    const me = myUid();
    const phase = st.phase;
    const q = phase === 'question' ? state.game && state.game.questions[st.qIndex] : null;
    const answeredNow = phase === 'question' && state.game && state.game.answers[st.qIndex] ? JSON.stringify(state.game.answers[st.qIndex]) : '';
    const sig = [
      phase, st.qIndex, me, state.role,
      room.mode, roomTeamCount(room), (room.teamNames || []).join(','),
      room.placeId || '', room.placeLabel || '', room.launchUrl || '', room.language || '',
      room.participants.map((p) => `${p.uid}:${p.team}`).join(','),
      room.participants.map((p) => p.name).join(','),
      answeredNow,
      phase === 'question' && q ? q.id : '',
      // 종료 화면은 서버에 저장된 최종 점수·정답 수가 반영될 때 다시 그립니다
      phase === 'finished' ? `${room.status}|` + room.participants.map((p) => `${p.uid}:${p.score}:${p.correct}:${p.answered}`).join(',') : '',
    ].join('|');
    const roomEl = $('#qk-room');
    if (force || sig !== state.lastSig) {
      state.lastSig = sig;
      state.renderKey = `${st.phase}|${st.qIndex}|${st.isDone ? 1 : 0}`;
      roomEl.innerHTML = buildRoomHtml(room, st, phase, me);
      bindRoomEvents(phase);
      applyI18n(roomEl);
      state.lastMiniHtml = '';
    }
    updateRoomDynamic(st);
    syncBotSim();
  }

  function updateRoomDynamic(st) {
    const room = state.room;
    if (!room) return;
    const me = myUid();
    if (st.phase === 'countdown') {
      const num = $('#qk-count-num');
      if (num) num.textContent = String(Math.max(1, Math.ceil((st.countdownMs - st.rawElapsedMs) / 1000)));
      const tm = $('#qk-g-time');
      if (tm) tm.textContent = clockText(Math.max(0, st.countdownMs - st.rawElapsedMs));
      return;
    }
    if (st.phase === 'question') {
      const tm = $('#qk-g-time');
      if (tm) tm.textContent = clockText(st.qRemainingMs);
      const bar = $('#qk-g-bar');
      if (bar) bar.style.width = `${Math.max(0, Math.min(100, Math.round((st.qRemainingMs / Math.max(1, st.perQMs)) * 100)))}%`;
      const idx = $('#qk-g-idx');
      if (idx) idx.textContent = String(st.qIndex + 1);
      const total = $('#qk-g-total');
      if (total) total.textContent = String(st.qCount);
      const scoreEl = $('#qk-score-num');
      if (scoreEl && state.game) scoreEl.textContent = String(state.game.score);
      const mini = $('#qk-mini-board');
      if (mini) {
        const html = miniBoardHtml(room, st, me);
        if (html !== state.lastMiniHtml) { state.lastMiniHtml = html; mini.innerHTML = html; applyI18n(mini); }
      }
    }
  }

  // ============================================================ 시작 / 깊은 링크 / 세션 복원
  const offAuth = subscribeAuth(onAuthChange);
  // 🔒 대표 계정에게만 🔒 관리자 버튼 표시 (방문객·비대표 계정 DOM에서 제거)
  const offOwnerGuard = mountOwnerGuard(root);

  function bootDeepLink() {
    if (state.booted) return;
    state.booted = true;
    // 1) ?join=XXXX 초대 링크 최우선
    if (state.urlJoin) {
      const code = state.urlJoin;
      $('#qk-code').value = code;
      if (!getAuthUser()) {
        state.pending = { type: 'join', code };
        showLogin('join', { scroll: false });
      } else {
        const nick = ($('#qk-nick').value || '').trim() || defaultNick(getAuthUser());
        $('#qk-nick').value = nick;
        executeJoin(code, nick);
      }
      return;
    }
    // 2) 하던 방 이어서 하기
    const saved = readSession();
    if (saved && saved.code) {
      const uid = getAuthUser();
      if (!uid) {
        state.pending = { type: 'resume', code: saved.code };
        showLogin('resume', { scroll: false });
      } else {
        resumeSession(saved.code);
      }
    }
  }

  // 초기 상태 반영
  if (initialJoin) {
    $('#qk-code').value = initialJoin;
    setTab('quick');
  } else if (qs.tab === 'class' || qs.room) {
    setTab('class');
  } else if (qs.tab === 'official') {
    setTab('official');
  } else {
    setTab('quick');
  }
  syncQuickForm();
  syncClassForm();
  renderWho();
  syncEmailMode();
  if (state.authUser) {
    const nickEl = $('#qk-nick');
    if (nickEl && !nickEl.value.trim()) nickEl.value = defaultNick(state.authUser);
  }

  // 첫 진입: ?room=CODE (로컬 QR 초대) 또는 마지막에 만든 로컬 방 복원 (새로고침 F5 대응)
  let initialRoom = null;
  if (qs.room) {
    initialRoom = getTournament(qs.room);
    setTab('class');
    if (initialRoom) showRoom(initialRoom);
    else toast('초대 코드에 맞는 방을 찾을 수 없어요. 새 방을 만들어 보세요.', 'err');
  } else if (getLastTournCode() && getTournament(getLastTournCode()) && state.tab === 'class') {
    initialRoom = getTournament(getLastTournCode());
    showRoom(initialRoom);
  }

  // Google 리다이렉트 결과 반영 후 깊은 링크/세션 복원
  initAuth().then(() => {
    state.authUser = getAuthUser();
    renderWho();
    if (state.authUser) {
      const nickEl = $('#qk-nick');
      if (nickEl && !nickEl.value.trim()) nickEl.value = defaultNick(state.authUser);
    }
    bootDeepLink();
  }).catch(() => { bootDeepLink(); });

  app.setDebug && app.setDebug({
    tournaments: () => ({
      tab: state.tab, oMode: state.oMode, oSpace: state.oSpace, cMode: state.cMode, cSpace: state.cSpace,
      unified: { language: state.uLang, placeId: state.uPlace, mode: state.uMode, bots: !!state.uBots, placeLabel: (urSelectedPlace() || {}).label || '', classUnified: !!state.classUnified },
      room: state.room ? state.room.code : (state.localRoom ? state.localRoom.code : null),
      roomStatus: state.room ? state.room.status : (state.localRoom ? state.localRoom.status : null),
      localRoom: state.localRoom ? (() => { const m = placeMetaForRoom(state.localRoom); return { code: state.localRoom.code, mode: state.localRoom.mode, space: state.localRoom.space, language: state.localRoom.language || '', placeId: state.localRoom.placeId || '', placeLabel: state.localRoom.placeLabel || '', launchUrl: state.localRoom.launchUrl || '', launchUrlWithParams: absUrl(roomLaunchUrl(state.localRoom)), venue: m ? { id: m.id, label: m.label, icon: m.icon } : null }; })() : null,
      quick: () => {
        const u = getAuthUser();
        const r = state.room;
        const st = r ? computeRoomState(r, Date.now()) : null;
        return {
          loggedIn: !!u, uid: u ? u.uid : '', email: u ? u.email : '', displayName: u ? u.displayName : '',
          phase: state.phase, code: state.code, role: state.role,
          status: r ? r.status : null, mode: r ? r.mode : null, space: r ? r.space : null,
          language: r ? (r.language || null) : null, placeId: r ? (r.placeId || null) : null,
          placeLabel: r ? (r.placeLabel || null) : null, launchUrl: r ? (r.launchUrl || null) : null,
          launchUrlWithParams: r ? absUrl(roomLaunchUrl(r)) : '',
          venue: (() => { const m = r ? placeMetaForRoom(r) : null; return m ? { id: m.id, label: m.label, icon: m.icon, language: m.language } : null; })(),
          participants: r ? r.participants.map((p) => ({ uid: p.uid, name: p.name, team: p.team, bot: !!p.bot, score: p.score, correct: p.correct, answered: p.answered, progress: p.progress })) : [],
          hostUid: r ? r.hostUid : '',
          teamCount: r ? roomTeamCount(r) : 0,
          maxPlayers: r ? roomMaxPlayers(r) : 0,
          teamNames: r ? (r.teamNames || []) : [],
          bots: r ? r.participants.filter((p) => p.bot).length : 0,
          botSim: !!state.botTimer,
          botBusy: !!state.botBusy,
          botTeamPick: state.botTeamPick || 0,
          botBox: !!$('#qk-bot-box'),
          loginOpen: $('#qk-login') ? !$('#qk-login').hidden : false,
          loginWhy: $('#qk-login-why') ? $('#qk-login-why').textContent : '',
          entryMsg: $('#qk-entry-msg') && !$('#qk-entry-msg').hidden ? $('#qk-entry-msg').textContent : '',
          joinMsg: $('#qk-join-msg') && !$('#qk-join-msg').hidden ? $('#qk-join-msg').textContent : '',
          gamePhase: st ? st.phase : null, qIndex: st ? st.qIndex : null, isDone: st ? st.isDone : false,
          myScore: state.game ? state.game.score : 0, myCorrect: state.game ? state.game.correct : 0, myAnswered: state.game ? state.game.answered : 0,
          answers: state.game ? state.game.answers : {},
          questions: state.game ? state.game.questions : [],
          urls: state.code ? { invite: roomInviteUrl(state.code), broadcast: `#/broadcast?code=${state.code}`, broadcastAbs: roomBroadcastUrl(state.code), launch: absUrl(roomLaunchUrl(state.room)) } : null,
          savedSession: readSession(),
        };
      },
    }),
    previewUrl: () => $('#tn-official-preview').getAttribute('href'),
  });

  return () => {
    stopPolling(); stopTick(); stopBotSim();
    if (state.writer) { try { state.writer.stop(); } catch (_) {} state.writer = null; }
    offAuth();
    try { offOwnerGuard(); } catch (_) {}
    state.timers.forEach((id) => clearTimeout(id));
  };
}
