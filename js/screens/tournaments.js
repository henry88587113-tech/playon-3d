// PLAY ON 3D — 🏆 3D 대회 · 반 대항전 센터 (#/tournaments)
// · 탭 ① 정식 토너먼트 (배틀링고 × PLAY ON 3D): 4종 대회 카드 · 경기장 선택 · 배틀링고 대회 본부 · 16:9 중계 미리보기 · 투자/지원사업 한눈 카드
// · 탭 ② 가벼운 반 대항전 (PLAY ON 3D 단독): 3클릭 개설(모드→경기장→반/팀 이름) → 방 코드 · QR · 복사 링크 · 16:9 중계 · ▶ 시연 경기 시작
// · 지금은 서버 없는 0원(standalone) 모드 — 다기기 실시간 동기화는 '연결 준비됨' 배지로 정직하게 표시합니다.
import {
  TOURN_MODES, TOURN_SPACES, TOURN_MODE_MAP, TOURN_SPACE_MAP,
  createTournament, getTournament, listTournaments, getLastTournCode, setLastTournCode,
  startTournamentDemo, joinUrl, broadcastUrl,
} from '../core/tournament.js?v=20261220-morebtn';
import { qrSvg } from '../core/qr.js?v=20261220-morebtn';
import { toast, esc, copyText } from '../core/ui.js?v=20261220-morebtn';
import { applyI18n, t } from '../core/i18n.js?v=20261220-morebtn';

const SPACE_LABEL = { dokdo: '독도', malmun: '☕ 말문클릭', younggo: '🎓 영고', hangyeore: '🏫 한겨레중', uiwang: '🏛️ 의왕수련관' };
const SPACE_CHIP_LABEL = { dokdo: '🇰🇷 독도', malmun: '☕ 말문클릭', younggo: '🎓 영고', hangyeore: '🏫 한겨레중', uiwang: '🏛️ 의왕수련관' };
const SPACE_SUB = { dokdo: '독도 글로벌 체험관', malmun: '카페 탈출', younggo: '영어 3D 방탈출', hangyeore: '1~3층 반탈출', uiwang: '청소년수련관' };
const MODE_SHORT = { '1v1': '1:1', '2v2': '2:2', '3v3': '3:3', '30': '30명' };
const MODE_LABEL = { '1v1': '1:1 개인전', '2v2': '2:2 팀전', '3v3': '3:3 팀전', '30': '다수 단체전 (최대 30명)' };
const MODE_DESC = { '1v1': '1명 대 1명 정면 승부', '2v2': '2명이 한 팀으로 협동', '3v3': '3명이 한 팀 · 6명 대결', '30': '최대 30명이 한 무대에서 순위 경쟁' };

export function mountTournaments(root, app) {
  const qs = app.getQuery ? app.getQuery() : {};
  const state = {
    tab: qs.tab === 'class' ? 'class' : 'official',
    oMode: '1v1', oSpace: 'dokdo',
    cMode: '3v3', cSpace: 'dokdo',
    room: null,
    timers: [],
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

  root.innerHTML = `
  <div class="tourn notranslate" translate="no" data-tab="official">
    <header class="tn-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <div class="tn-nav-title">🏆 3D 대회 · 반 대항전</div>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta nav-cta-ghost" href="#/">← 메인으로</a>
    </header>

    <section class="tn-hero">
      <span class="tn-kicker">🏆 PLAY ON 3D × 배틀링고</span>
      <h1>3D 대회 · 반 대항전</h1>
      <p class="tn-sub">정식 토너먼트는 배틀링고 총괄 본부와 함께, 가벼운 반 대항전은 PLAY ON 3D에서 3클릭으로 바로 열어요.</p>
      <div class="tn-badges">
        <span class="tn-demo-badge">🧪 단독·시연 모드 (한 기기 기준 · 다기기 실시간 동기화 연결 준비됨)</span>
      </div>
    </section>

    <div class="tn-tabs" role="tablist" aria-label="3D 대회 탭">
      <button type="button" class="tn-tab on" role="tab" aria-selected="true" data-tn-tab="official">① 정식 토너먼트 (배틀링고 × PLAY ON 3D)</button>
      <button type="button" class="tn-tab" role="tab" aria-selected="false" data-tn-tab="class">② 가벼운 반 대항전 (PLAY ON 3D 단독)</button>
    </div>

    <main class="tn-main">
      <!-- 탭 ① 정식 토너먼트 -->
      <section class="tn-panel" id="tn-panel-official" role="tabpanel">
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

      <!-- 탭 ② 가벼운 반 대항전 -->
      <section class="tn-panel" id="tn-panel-class" role="tabpanel" hidden>
        <div class="tn-block">
          <div class="tn-block-head">
            <h2>⚡ 3클릭으로 반 대항전 열기</h2>
            <p>① 모드 → ② 경기장 → ③ 반/팀 이름 순서로 누르면 끝! 바로 방 코드와 QR이 만들어져요.</p>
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
              <span class="tn-room-tag">🏆 반 대항전 방</span>
              <h2 id="tn-room-name" data-i18n-skip="1">우리 반</h2>
              <div class="tn-room-badges">
                <span class="tn-code"><span class="tn-code-l">방 코드</span> <b id="tn-room-code">----</b></span>
                <span class="tn-chip-static" id="tn-room-mode">3:3</span>
                <span class="tn-chip-static" id="tn-room-space">독도</span>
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
              <div class="tn-room-actions">
                <a class="btn btn-gold" id="tn-open-broadcast" href="#/broadcast">📺 16:9 중계 열기 →</a>
                <button type="button" class="btn btn-hero" id="tn-start-demo">▶ 시연 경기 시작</button>
              </div>
              <p class="tn-room-note">지금은 한 기기에서 시연 경기로 16:9 중계를 체험해요. 학생 30명 다기기 실시간 동기화는 다음 단계에서 연결돼요.</p>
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

  // ---------------- 탭 전환 ----------------
  function setTab(tab) {
    state.tab = tab === 'class' ? 'class' : 'official';
    root.querySelector('.tourn').dataset.tab = state.tab;
    $$('.tn-tab').forEach((b) => {
      const on = b.dataset.tnTab === state.tab;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#tn-panel-official').hidden = state.tab !== 'official';
    $('#tn-panel-class').hidden = state.tab !== 'class';
    // 새로고침(F5) 후에도 보던 탭이 유지되도록 주소에 탭을 반영 (히스토리 추가 없이 교체만)
    try {
      const want = `#/tournaments?tab=${state.tab}`;
      if (location.hash !== want) history.replaceState(null, '', want);
    } catch (_) {}
  }
  $$('.tn-tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tnTab)));

  // ---------------- 탭 ① 공식 모드/경기장 선택 ----------------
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

  // ---------------- 탭 ② 3클릭 개설 ----------------
  function syncClassForm() {
    $$('[data-c-mode]').forEach((b) => { const on = b.dataset.cMode === state.cMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-c-space]').forEach((b) => { const on = b.dataset.cSpace === state.cSpace; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  $$('[data-c-mode]').forEach((b) => b.addEventListener('click', () => { state.cMode = b.dataset.cMode; syncClassForm(); }));
  $$('[data-c-space]').forEach((b) => b.addEventListener('click', () => { state.cSpace = b.dataset.cSpace; syncClassForm(); }));

  function showRoom(room) {
    if (!room) return;
    state.room = room;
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
    const room = createTournament({ kind: 'class', mode: state.cMode, space: state.cSpace, name: $('#tn-name').value });
    showRoom(room);
    $('#tn-room').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('반 대항전 방이 만들어졌어요! QR로 친구를 초대해 보세요 🎉', 'ok');
  });

  $('#tn-start-demo').addEventListener('click', () => {
    const code = $('#tn-start-demo').dataset.code || state.room?.code;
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

  // 첫 진입: ?room=CODE (QR 초대) 또는 마지막에 만든 방 복원 (새로고침 F5 대응)
  let initialRoom = null;
  if (qs.room) {
    initialRoom = getTournament(qs.room);
    setTab('class');
    if (initialRoom) {
      showRoom(initialRoom);
    } else {
      toast('초대 코드에 맞는 방을 찾을 수 없어요. 새 방을 만들어 보세요.', 'err');
      syncClassForm();
    }
  } else if (getLastTournCode() && getTournament(getLastTournCode())) {
    initialRoom = getTournament(getLastTournCode());
    showRoom(initialRoom);
  }
  syncClassForm();
  setTab(qs.tab === 'class' && !qs.room ? 'class' : state.tab);
  if (initialRoom && state.tab === 'class') {
    // 탭②가 열려 있으면 만들어진 방을 바로 보여 줍니다 (폼으로 다시 스크롤하지 않음)
  }

  app.setDebug && app.setDebug({
    tournaments: () => ({
      tab: state.tab, oMode: state.oMode, oSpace: state.oSpace, cMode: state.cMode, cSpace: state.cSpace,
      room: state.room ? state.room.code : null, roomStatus: state.room ? state.room.status : null,
      recent: listTournaments().length,
    }),
    previewUrl: () => $('#tn-official-preview').getAttribute('href'),
  });

  return () => { state.timers.forEach((id) => clearTimeout(id)); };
}
