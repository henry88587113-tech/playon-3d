// PLAY ON 3D — 📺 16:9 골드 중계화면 (#/broadcast)
// · 배틀링고 스타일 골드/다크 아레나 톤 (좌측: 경기장 실제 3D 썸네일 + 진행 현황 / 우측: 실시간 순위표·팀 점수 + AI 캐스터 한 줄 멘트)
// · #/broadcast?code=CODE  → 저장된 반 대항전 방 (새로고침·뒤로가기 후에도 startedAt 기준으로 이어서 진행)
// · #/broadcast?mode=3v3&space=dokdo&official=1 → 저장하지 않는 시연 미리보기
// · 종료 시 우승 시상식(1·2·3위 + 팡파레·컨페티)
import {
  TOURN_MODE_MAP, TOURN_SPACE_MAP, getTournament, finishTournament, startTournamentDemo, simulate, casterLine, fmtRemain, makePreviewRoom, teamName,
} from '../core/tournament.js?v=20261224-userblock1';
import { toast, esc } from '../core/ui.js?v=20261224-userblock1';
import { applyI18n, getLang, onLangChange, mountLangSwitch } from '../core/i18n.js?v=20261224-userblock1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261224-userblock1';
import { subscribeRoom, computeRoomState, roomMaxPlayers, POLL_MS } from '../core/live-room.js?v=20261224-userblock1';

/* 🚨 조용한 사용자 막힘 신고 — 관제탑 「사용자 실시간 막힘」 카드(개인정보 0) */
function reportBlock(action, code, message) {
  try {
    if (typeof window !== 'undefined' && typeof window.bmnReportUserBlock === 'function') {
      window.bmnReportUserBlock({ action: action, code: code || '', message: message || '' });
    }
  } catch (_) {}
}

const SPACE_LABEL = { dokdo: '독도', malmun: '☕ 말문클릭', younggo: '🎓 영고', hangyeore: '🏫 한겨레중', uiwang: '🏛️ 의왕수련관' };
const SPACE_TAG = { dokdo: '독도는 한글땅', malmun: '말문클릭 카페 탈출', younggo: '영고학원 3D 방탈출', hangyeore: '한겨레중 1~3층 반탈출', uiwang: '의왕시청소년수련관 3D' };
const MODE_SHORT = { '1v1': '1:1', '2v2': '2:2', '3v3': '3:3', '30': '30명' };
// 시연 미리보기 방 이름 (7개국어 — 무대 하단에 표시)
const PREVIEW_NAMES = {
  official: {
    ko: '배틀링고 × PLAY ON 3D 공식 대회', en: 'BattleLingo × PLAY ON 3D Official Tournament', ja: 'バトルリンゴ × PLAY ON 3D 公式大会',
    zh: 'BattleLingo × PLAY ON 3D 官方比赛', vi: 'Giải chính thức BattleLingo × PLAY ON 3D', id: 'Turnamen Resmi BattleLingo × PLAY ON 3D', es: 'Torneo oficial BattleLingo × PLAY ON 3D',
  },
  class: {
    ko: '반 대항전 미리보기', en: 'Class Battle Preview', ja: 'クラス対抗戦プレビュー',
    zh: '班级对抗赛预览', vi: 'Xem trước trận lớp đấu lớp', id: 'Pratinjau Pertandingan Antarkelas', es: 'Vista previa del duelo de clases',
  },
};
function previewRoomName(isPreview, kind, lang) {
  const row = PREVIEW_NAMES[kind === 'official' ? 'official' : 'class'];
  return row[lang] || row.ko;
}

function setI18nText(el, koText) {
  if (!el) return;
  if (el.textContent !== koText) el.textContent = koText;
  applyI18n(el);
}

export function mountBroadcast(root, app) {
  const qs = app.getQuery ? app.getQuery() : {};
  const code = String(qs.code || '').toUpperCase();
  const preview = !code;
  let previewOfficial = qs.official === '1';
  let room = preview ? makePreviewRoom({ mode: qs.mode || '3v3', space: qs.space || 'dokdo', official: previewOfficial }) : getTournament(code);

  if (!room) {
    // 로컬 시연 방이 없으면 ⚡ 간편 실시간 대결 방(playon-academy Firestore · 읽기 공개)을 찾아 실시간 중계합니다.
    return mountCloudBroadcast(root, app, code);
  }

  // 미리보기: 저장하지 않고 이 화면에서 바로 시연 시작
  if (preview) {
    room.startedAt = Date.now();
    room.status = 'live';
    room.finishedAt = 0;
  }
  const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['3v3'];
  const space = TOURN_SPACE_MAP[room.space] || TOURN_SPACE_MAP.dokdo;

  root.innerHTML = `
  <div class="bd notranslate" translate="no" id="bd" data-status="${room.status}" data-kind="${room.kind}" data-mode="${room.mode}" data-preview="${preview ? '1' : '0'}">
    <div class="bd-frame" id="bd-frame">
      <header class="bd-head">
        <div class="bd-brand">
          <span class="bd-logo">BL</span>
          <div class="bd-brand-text">
            <b class="bd-brand-name" id="bd-brand-name">BATTLELINGO × PLAY ON 3D</b>
            <small class="bd-brand-sub" id="bd-brand-sub">3D Championship Broadcast</small>
          </div>
        </div>
        <div class="bd-meta">
          <span class="bd-meta-space" id="bd-space">독도</span>
          <i class="bd-sep"></i>
          <span class="bd-meta-mode" id="bd-mode">3:3</span>
          <i class="bd-sep"></i>
          <span class="bd-meta-code" id="bd-code">#CODE</span>
        </div>
        <div class="bd-status">
          <span class="bd-demo-chip" id="bd-demo-chip"><span id="bd-demo-text">🧪 단독·시연 모드</span></span>
          <span class="lang-slot bd-lang" data-lang-slot></span>
          <span class="bd-live" id="bd-live-badge" data-status="${room.status}"><span class="bd-dot"></span><span id="bd-live-text">LIVE</span></span>
          <button type="button" class="bd-btn" id="bd-fs">⛶ 전체 화면</button>
          <a class="bd-btn bd-back" id="bd-back" href="#/tournaments">← 대회 센터</a>
        </div>
      </header>

      <main class="bd-main">
        <section class="bd-stage" id="bd-stage">
          <img class="bd-stage-img" id="bd-stage-img" src="${space.img}" alt="" loading="eager">
          <div class="bd-stage-veil"></div>
          <div class="bd-stage-top">
            <span class="bd-stage-tag" id="bd-stage-tag">${SPACE_TAG[room.space] || ''}</span>
            <span class="bd-timer-wrap"><small class="bd-timer-label">남은 시간</small><b class="bd-timer" id="bd-timer">00:20</b></span>
          </div>
          <div class="bd-stage-center">
            <div class="bd-lead">
              <span class="bd-lead-tag">🥇 현재 1위</span>
              <b class="bd-lead-name" id="bd-leader-name" data-i18n-skip="1">-</b>
              <div class="bd-lead-bar"><i id="bd-leader-bar" style="width:0%"></i></div>
              <div class="bd-lead-stats">
                <span class="bd-lead-pct"><b id="bd-leader-pct">0</b>%</span>
                <span class="bd-lead-score"><b id="bd-leader-score">0</b><small>점</small></span>
              </div>
            </div>
          </div>
          <div class="bd-stage-bottom" id="bd-stage-bottom"></div>
          <div class="bd-stage-foot">
            <span class="bd-stage-title" id="bd-stage-title" data-i18n-skip="1"></span>
            <span class="bd-stage-mode"><span id="bd-sm-short">3:3</span> <span id="bd-sm-tail"></span></span>
          </div>
        </section>

        <section class="bd-side">
          <div class="bd-board-head">
            <h2 class="bd-board-title"><span id="bd-bt-team">팀 점수 · 실시간 순위</span><span id="bd-bt-30" hidden>실시간 순위표 TOP 10</span></h2>
            <span class="bd-board-count"><b id="bd-board-count">0</b><small>명</small></span>
          </div>
          <div class="bd-board" id="bd-board">
            <div class="bd-team-board" id="bd-team-board" hidden></div>
            <div class="bd-rows" id="bd-rows"></div>
          </div>
          <div class="bd-caster">
            <span class="bd-caster-tag">🎙️ AI 캐스터</span>
            <p class="bd-caster-line" id="bd-caster-line" data-kind="ready"></p>
          </div>
        </section>
      </main>

      <footer class="bd-ready-bar" id="bd-ready-bar" hidden>
        <span class="bd-ready-text">이 방은 아직 시연 경기를 시작하지 않았어요. 준비됐으면 아래 버튼을 눌러 주세요!</span>
        <button type="button" class="bd-start-btn" id="bd-start">▶ 시연 경기 시작</button>
      </footer>

      <div class="bd-victory" id="bd-victory" hidden>
        <div class="bd-confetti" id="bd-confetti" aria-hidden="true"></div>
        <div class="bd-victory-inner">
          <span class="bd-vic-kicker" id="bd-vic-kicker">🏆 우승 시상식</span>
          <h2 class="bd-vic-title">우승을 축하합니다!</h2>
          <div class="bd-podium" id="bd-podium"></div>
          <div class="bd-vic-actions">
            <button type="button" class="bd-vic-btn" id="bd-restart">🔁 다시 시작</button>
            <a class="bd-vic-btn ghost" href="#/tournaments">← 대회 센터</a>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  const bd = $('#bd');

  // ---------- 정적 헤더 정보 ----------
  $('#bd-brand-name').textContent = room.kind === 'official' ? 'BATTLELINGO × PLAY ON 3D' : 'PLAY ON 3D';
  $('#bd-brand-sub').textContent = room.kind === 'official' ? '3D Championship Broadcast' : '3D Class Tournament Broadcast';
  $('#bd-space').textContent = SPACE_LABEL[room.space] || room.space;
  $('#bd-mode').textContent = MODE_SHORT[room.mode] || room.mode;
  $('#bd-code').textContent = preview ? '#DEMO' : `#${room.code}`;
  if (preview && previewOfficial) $('#bd-demo-text').textContent = '🧪 시연 미리보기 · 단독 모드';
  $('#bd-stage-title').textContent = preview ? previewRoomName(true, room.kind, getLang()) : room.name;
  $('#bd-sm-short').textContent = MODE_SHORT[room.mode] || room.mode;
  $('#bd-sm-tail').textContent = mode.teams ? `${mode.players}명` : '단체전';
  $('#bd-board-count').textContent = String(room.participants.length);
  $('#bd-bt-team').hidden = !mode.teams;
  $('#bd-bt-30').hidden = !!mode.teams;
  applyI18n(root);

  // ---------- 보드/스테이지 DOM 한 번만 생성 ----------
  const isTeams = !!mode.teams;
  let teamRefs = [];
  let rowRefs = new Map();
  let stageTeamRefs = [];
  let stageTop3 = [];

  function buildBoard() {
    const teamBoard = $('#bd-team-board');
    const rowsEl = $('#bd-rows');
    teamBoard.hidden = !isTeams;
    if (isTeams) {
      teamBoard.innerHTML = (room.teamNames && room.teamNames.length ? room.teamNames : ['A팀', 'B팀']).map((tn, i) => `
        <div class="bd-team-card" data-team="${i}">
          <div class="bd-team-top">
            <span class="bd-team-rank" data-trank>1</span>
            <b class="bd-team-name">${tn}</b>
            <span class="bd-team-score"><b data-tscore>0</b><small>점</small></span>
          </div>
          <div class="bd-team-bar"><i data-tbar style="width:0%"></i></div>
          <div class="bd-team-meta"><span><b data-tpct>0</b>%</span><span class="bd-team-members" data-i18n-skip="1"></span></div>
        </div>`).join('');
      teamRefs = $$('#bd-team-board .bd-team-card').map((el) => ({
        el, rank: el.querySelector('[data-trank]'), score: el.querySelector('[data-tscore]'), bar: el.querySelector('[data-tbar]'),
        pct: el.querySelector('[data-tpct]'), members: el.querySelector('.bd-team-members'),
      }));
      teamRefs.forEach((tr, i) => { tr.members.textContent = room.participants.filter((p) => p.team === i).map((p) => p.name).join(' · '); });
    }
    rowsEl.innerHTML = room.participants.map((p) => `
      <div class="bd-row" data-pid="${p.id}" data-team="${p.team == null ? '' : p.team}">
        <span class="bd-rank">-</span>
        <span class="bd-name" data-i18n-skip="1">${p.name}</span>
        ${isTeams ? `<span class="bd-team-pill">${room.teamNames?.[p.team] || ''}</span>` : ''}
        <span class="bd-bar"><i style="width:0%"></i></span>
        <span class="bd-pct"><b>0</b>%</span>
        <span class="bd-score"><b>0</b><small>점</small></span>
      </div>`).join('');
    rowRefs = new Map();
    $$('#bd-rows .bd-row').forEach((el) => {
      rowRefs.set(el.dataset.pid, {
        el, rank: el.querySelector('.bd-rank'), bar: el.querySelector('.bd-bar i'),
        pct: el.querySelector('.bd-pct b'), score: el.querySelector('.bd-score b'),
      });
    });
    $$('#bd-rows .bd-row').forEach((el) => { el.classList.toggle('is-top10', room.mode === '30'); });
    if (room.mode === '30') $$('#bd-rows .bd-row').forEach((el, i) => el.classList.toggle('is-top10', i < 10));

    // 스테이지 하단 진행 현황
    const bottom = $('#bd-stage-bottom');
    if (isTeams) {
      bottom.innerHTML = (room.teamNames || ['A팀', 'B팀']).map((tn, i) => `
        <div class="bd-tbar" data-team="${i}">
          <b class="bd-tbar-name">${tn}</b>
          <span class="bd-tbar-track"><i data-tbar2 style="width:0%"></i></span>
          <span class="bd-tbar-pct"><b data-tpct2>0</b>%</span>
        </div>`).join('');
      stageTeamRefs = $$('#bd-stage-bottom .bd-tbar').map((el) => ({ el, bar: el.querySelector('[data-tbar2]'), pct: el.querySelector('[data-tpct2]') }));
      stageTop3 = [];
    } else {
      const topSlots = Math.max(1, Math.min(3, room.participants.length));
      bottom.innerHTML = Array.from({ length: topSlots }, (_, i) => i).map((i) => `
        <div class="bd-top3" data-slot="${i}">
          <span class="bd-top3-medal">${['🥇', '🥈', '🥉'][i]}</span>
          <span class="bd-top3-name" data-i18n-skip="1">-</span>
          <span class="bd-top3-track"><i style="width:0%"></i></span>
          <span class="bd-top3-pct"><b>0</b>%</span>
        </div>`).join('');
      stageTop3 = $$('#bd-stage-bottom .bd-top3').map((el) => ({ el, name: el.querySelector('.bd-top3-name'), bar: el.querySelector('.bd-top3-track i'), pct: el.querySelector('.bd-top3-pct b') }));
      stageTeamRefs = [];
    }
    applyI18n(root);
  }
  buildBoard();

  // ---------- 승부/시상식 ----------
  let ceremonyFor = null;
  let shownAt = Date.now();
  let firstTick = true;
  let soundFired = false;

  function membersOf(teamIdx) {
    return room.participants.filter((p) => p.team === teamIdx).map((p) => p.name).join(' · ');
  }

  function podiumItems(st) {
    if (isTeams) {
      const items = [];
      // 팀 이름(A팀·B팀)은 7개국어로 번역, 개인 이름은 data-i18n-skip
      if (st.teams[0]) items.push({ pos: 1, name: st.teams[0].name, score: st.teams[0].score, sub: membersOf(st.teams[0].team), subKey: '', skip: false });
      if (st.teams[1]) items.push({ pos: 2, name: st.teams[1].name, score: st.teams[1].score, sub: membersOf(st.teams[1].team), subKey: '', skip: false });
      if (st.ranked[2]) items.push({ pos: 3, name: st.ranked[2].name, score: st.ranked[2].score, sub: '', subKey: '개인 3위', skip: true });
      return items;
    }
    return st.ranked.slice(0, 3).map((p, i) => ({ pos: i + 1, name: p.name, score: p.score, sub: '', subKey: '', skip: true }));
  }

  function showVictory(st, { sound = true } = {}) {
    const vic = $('#bd-victory');
    if (!vic.hidden) return;
    const items = podiumItems(st);
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    $('#bd-podium').innerHTML = items.map((it) => `
      <div class="bd-pod bd-pod-${it.pos}">
        <span class="bd-pod-medal">${medals[it.pos]}</span>
        <b class="bd-pod-rank">${it.pos}위</b>
        <span class="bd-pod-name"${it.skip ? ' data-i18n-skip="1"' : ''}>${it.name}</span>
        ${it.sub ? `<span class="bd-pod-sub" data-i18n-skip="1">${it.sub}</span>` : ''}
        ${it.subKey ? `<span class="bd-pod-subkey">${it.subKey}</span>` : ''}
        <span class="bd-pod-score"><b>${it.score}</b><small>점</small></span>
        <div class="bd-pod-block"><i>${it.pos}</i></div>
      </div>`).join('');
    const colors = ['#f6de94', '#ff5fa2', '#4f7cff', '#34d399', '#ffb02e', '#a78bfa'];
    let conf = '';
    for (let i = 0; i < 28; i++) {
      const x = Math.round(Math.random() * 95);
      const d = (Math.random() * 1.6).toFixed(2);
      const dur = (1.9 + Math.random() * 1.7).toFixed(2);
      conf += `<i style="--x:${x}%;--d:${d}s;--t:${dur}s;--c:${colors[i % colors.length]}"></i>`;
    }
    $('#bd-confetti').innerHTML = conf;
    vic.hidden = false;
    bd.classList.add('is-victory');
    applyI18n(vic);
    if (sound) {
      try {
        unlockAudio();
        sfx.finish();
        setTimeout(() => { try { sfx.cheer(); sfx.applause(); } catch (_) {} }, 420);
        soundFired = true;
      } catch (_) {}
    }
  }
  function hideVictory() {
    $('#bd-victory').hidden = true;
    bd.classList.remove('is-victory');
  }

  // ---------- 매 틱 렌더 ----------
  let lastCaster = '';
  function render(st, r, now) {
    const live = r.status === 'live' && !st.isDone;
    const done = st.isDone || r.status === 'finished';
    bd.dataset.status = done ? 'finished' : live ? 'live' : 'ready';
    const badge = $('#bd-live-badge');
    badge.dataset.status = done ? 'finished' : live ? 'live' : 'ready';
    $('#bd-live-text').textContent = done ? 'END' : live ? 'LIVE' : 'READY';
    $('#bd-timer').textContent = fmtRemain(done ? 0 : st.remainingMs);

    // 1위 스포트라이트
    const teamMode = isTeams;
    const leadName = teamMode ? (st.leaderTeam ? teamName(st.leaderTeam.name, getLang()) : '-') : (st.leader ? st.leader.name : '-');
    const leadPct = teamMode ? (st.leaderTeam ? st.leaderTeam.progress : 0) : (st.leader ? st.leader.progress : 0);
    const leadScore = teamMode ? (st.leaderTeam ? st.leaderTeam.score : 0) : (st.leader ? st.leader.score : 0);
    $('#bd-leader-name').textContent = leadName;
    $('#bd-leader-pct').textContent = String(Math.round(leadPct));
    $('#bd-leader-score').textContent = String(leadScore);
    $('#bd-leader-bar').style.width = `${Math.min(100, leadPct)}%`;

    // 스테이지 하단 진행 현황
    if (teamMode) {
      st.teams.forEach((tm) => {
        const ref = stageTeamRefs[tm.team];
        if (!ref) return;
        ref.bar.style.width = `${Math.min(100, tm.progress)}%`;
        ref.pct.textContent = String(Math.round(tm.progress));
      });
    } else {
      stageTop3.forEach((ref, i) => {
        const row = st.ranked[i];
        if (!ref) return;
        ref.name.textContent = row ? row.name : '-';
        ref.bar.style.width = row ? `${Math.min(100, row.progress)}%` : '0%';
        ref.pct.textContent = row ? String(Math.round(row.progress)) : '0';
      });
    }

    // 팀 점수 카드
    if (teamMode) {
      st.teams.forEach((tm) => {
        const ref = teamRefs[tm.team];
        if (!ref) return;
        ref.rank.textContent = String(tm.rank);
        ref.el.classList.toggle('is-first', tm.rank === 1);
        ref.score.textContent = String(tm.score);
        ref.bar.style.width = `${Math.min(100, tm.progress)}%`;
        ref.pct.textContent = String(Math.round(tm.progress));
      });
    }

    // 순위표 줄: 순위대로 재배치 + 값 갱신
    const rowsEl = $('#bd-rows');
    st.ranked.forEach((row, i) => {
      const ref = rowRefs.get(row.id);
      if (!ref) return;
      ref.rank.textContent = String(row.rank);
      ref.el.classList.toggle('rank-1', row.rank === 1);
      ref.el.classList.toggle('rank-2', row.rank === 2);
      ref.el.classList.toggle('rank-3', row.rank === 3);
      ref.el.classList.toggle('is-done', row.finished);
      ref.el.classList.toggle('is-top10', i < 10);
      ref.bar.style.width = `${Math.min(100, row.progress)}%`;
      ref.pct.textContent = String(Math.round(row.progress));
      ref.score.textContent = String(row.score);
      if (rowsEl.children[i] !== ref.el) rowsEl.insertBefore(ref.el, rowsEl.children[i] || null);
    });

    // AI 캐스터 한 줄 멘트 (상태·언어가 바뀔 때만 DOM 갱신)
    const line = casterLine(r, st, now, getLang());
    const casterEl = $('#bd-caster-line');
    if (line.text !== lastCaster) { lastCaster = line.text; casterEl.textContent = line.text; }
    casterEl.dataset.kind = line.kind;

    // 준비 상태 / 시상식
    const readyBar = $('#bd-ready-bar');
    readyBar.hidden = !(r.status === 'ready' && !preview && !done);
    if (done) {
      const key = `${r.startedAt}:${r.seed}`;
      if (ceremonyFor !== key) {
        const alreadyFinishedOnLoad = firstTick && r.status === 'finished';
        ceremonyFor = key;
        showVictory(st, { sound: !alreadyFinishedOnLoad });
      }
    }
  }

  function tick() {
    if (disposed) return;
    let r = room;
    if (!preview) {
      const fresh = getTournament(code);
      if (fresh) { room = fresh; r = fresh; }
    }
    const now = Date.now();
    let st = simulate(r, now);
    if (r.status === 'live' && st.isDone) {
      if (preview) { r.status = 'finished'; r.finishedAt = now; }
      else { r = finishTournament(code); room = r; st = simulate(r, now); }
    }
    render(st, r, now);
    firstTick = false;
  }

  // ---------- 시작 / 다시 시작 ----------
  function startOrRestart() {
    unlockAudio();
    hideVictory();
    ceremonyFor = null;
    lastCaster = '';
    if (preview) {
      room.status = 'live';
      room.startedAt = Date.now();
      room.finishedAt = 0;
      room.seed = Math.floor(Math.random() * 1e9) + 7;
    } else {
      const r = startTournamentDemo(code);
      if (r) room = r; else toast('방을 찾을 수 없어요. 대회 센터에서 다시 만들어 주세요.', 'err');
    }
    shownAt = Date.now();
    firstTick = true;
    try { sfx.go(); } catch (_) {}
    tick();
  }
  $('#bd-start').addEventListener('click', startOrRestart);
  $('#bd-restart').addEventListener('click', startOrRestart);

  // ---------- 전체 화면 ----------
  const fsBtn = $('#bd-fs');
  function fsActive() { return !!document.fullscreenElement || bd.classList.contains('bd-faux-fs'); }
  function syncFsLabel() {
    setI18nText(fsBtn, fsActive() ? '⤢ 전체 화면 닫기' : '⛶ 전체 화면');
    fsBtn.setAttribute('aria-pressed', fsActive() ? 'true' : 'false');
  }
  async function toggleFs() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); }
      else if (bd.classList.contains('bd-faux-fs')) { bd.classList.remove('bd-faux-fs'); }
      else if (bd.requestFullscreen) { await bd.requestFullscreen(); }
      else { bd.classList.add('bd-faux-fs'); }
    } catch (_) {
      // 헤드리스·일부 모바일 브라우저에서 전체 화면 API가 거부되면 화면 고정(가짜 전체 화면)으로 폴백
      bd.classList.toggle('bd-faux-fs');
    }
    syncFsLabel();
  }
  fsBtn.addEventListener('click', toggleFs);
  const onFsChange = () => syncFsLabel();
  document.addEventListener('fullscreenchange', onFsChange);
  syncFsLabel();

  // ---------- 언어 변경 시 캐스터·동적 문구 즉시 갱신 ----------
  const offLang = onLangChange(() => {
    lastCaster = '';
    if (preview) $('#bd-stage-title').textContent = previewRoomName(true, room.kind, getLang());
    try { tick(); } catch (_) {}
    syncFsLabel();
  });

  // ---------- 타이머 ----------
  let disposed = false;
  const timer = setInterval(tick, 250);
  tick();

  // 새 방 상태가 다른 탭에서 바뀌면 즉시 반영 (storage/BroadcastChannel)
  let offSub = () => {};
  if (!preview) {
    // dynamic import 없이 간단히 storage 이벤트만 구독
    const onStorage = (e) => { if (e.key === 'p3d.tournaments.v1' || e.key === null) { try { tick(); } catch (_) {} } };
    window.addEventListener('storage', onStorage);
    offSub = () => window.removeEventListener('storage', onStorage);
  }

  app.setDebug && app.setDebug({
    broadcast: () => {
      const r = room;
      const st = simulate(r, Date.now());
      return {
        preview, code: r.code, kind: r.kind, mode: r.mode, space: r.space, status: r.status,
        isDone: st.isDone, elapsedMs: st.elapsedMs, remainingMs: st.remainingMs,
        total: st.total, finishedCount: st.finishedCount,
        leader: st.leader ? { name: st.leader.name, progress: st.leader.progress, score: st.leader.score, rank: st.leader.rank } : null,
        teams: st.teams.map((tm) => ({ name: tm.name, score: tm.score, progress: tm.progress, rank: tm.rank })),
        rows: st.ranked.map((x) => ({ rank: x.rank, name: x.name, progress: x.progress, score: x.score, finished: x.finished })),
        caster: $('#bd-caster-line')?.textContent || '',
        victoryOpen: !$('#bd-victory')?.hidden,
        soundFired,
        fs: !!document.fullscreenElement, fauxFs: bd.classList.contains('bd-faux-fs'),
        frame: (() => { const r2 = $('#bd-frame').getBoundingClientRect(); return { w: Math.round(r2.width), h: Math.round(r2.height), ratio: +(r2.width / Math.max(1, r2.height)).toFixed(3) }; })(),
      };
    },
    broadcastActions: { start: startOrRestart, tick, toggleFs },
  });

  return () => {
    disposed = true;
    clearInterval(timer);
    offLang();
    offSub();
    document.removeEventListener('fullscreenchange', onFsChange);
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
  };
}

// ============================================================================
// 📡 간편 실시간 대결(playon-academy Firestore `playon3d_rooms`) 실시간 중계
//   #/broadcast?code=4821 → 로그인 없이 읽기 공개 문서를 2.5초 폴링으로 비춥니다.
//   점수·팀·순위는 모두 실제 참가자 기기가 저장한 값(computeRoomState)을 그대로 사용합니다.
// ============================================================================
function mountCloudBroadcast(root, app, code) {
  let disposed = false;
  let room = null;
  let built = false;
  let timer = null;
  let poll = null;
  let offLang = null;
  let lastCaster = '';
  let lastSt = null;
  let boardSig = '';
  let ceremonyKey = '';
  let soundFired = false;
  let firstRoom = true;
  let teamRefs = [];
  let rowRefs = new Map();
  let stageTeamRefs = [];
  let stageTop3 = [];
  let isTeams = false;
  let mode = TOURN_MODE_MAP['1v1'];
  let space = TOURN_SPACE_MAP.dokdo;
  let stageOrder = '';
  let teamCardOrder = '';
  let lastTail = '';

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));

  function renderLoading() {
    root.innerHTML = `
      <div class="bd bd-missing-page notranslate" translate="no" id="bd">
        <div class="bd-missing">
          <div class="bd-missing-emoji">📺</div>
          <h2>중계 화면을 준비하고 있어요...</h2>
          <div class="bd-loading-bar"><i></i></div>
        </div>
      </div>`;
    applyI18n(root);
  }

  function renderMissing(message) {
    root.innerHTML = `
      <div class="bd bd-missing-page notranslate" translate="no" id="bd">
        <div class="bd-missing">
          <div class="bd-missing-emoji">📺</div>
          <h2>${message || '중계할 방을 찾을 수 없어요'}</h2>
          <p>간편 대결 방을 찾지 못했어요. 방장이 방을 닫았거나 24시간이 지나면 자동으로 사라져요.</p>
          <div class="bd-missing-actions">
            <a class="btn btn-hero" href="#/tournaments?tab=quick">⚡ 간편 실시간 대결로 →</a>
            <a class="btn btn-white" href="#/">메인으로</a>
          </div>
        </div>
      </div>`;
    applyI18n(root);
    app.setDebug && app.setDebug({ broadcast: () => ({ cloud: true, missing: true, code }) });
  }

  function buildDom() {
    mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
    space = TOURN_SPACE_MAP[room.space] || TOURN_SPACE_MAP.dokdo;
    isTeams = !!mode.teams;
    root.innerHTML = `
  <div class="bd notranslate" translate="no" id="bd" data-status="${room.status}" data-kind="casual" data-mode="${room.mode}" data-preview="0" data-cloud="1">
    <div class="bd-frame" id="bd-frame">
      <header class="bd-head">
        <div class="bd-brand">
          <span class="bd-logo" data-i18n-skip="1">PO</span>
          <div class="bd-brand-text">
            <b class="bd-brand-name" id="bd-brand-name">PLAY ON 3D</b>
            <small class="bd-brand-sub" id="bd-brand-sub">3D Live Match Broadcast</small>
          </div>
        </div>
        <div class="bd-meta">
          <span class="bd-meta-space" id="bd-space">${SPACE_LABEL[room.space] || room.space}</span>
          <i class="bd-sep"></i>
          <span class="bd-meta-mode" id="bd-mode">${MODE_SHORT[room.mode] || room.mode}</span>
          <i class="bd-sep"></i>
          <span class="bd-meta-code" id="bd-code">#${esc(room.code)}</span>
        </div>
        <div class="bd-status">
          <span class="bd-demo-chip" id="bd-demo-chip"><span id="bd-demo-text">📡 실시간 간편 대결</span></span>
          <span class="lang-slot bd-lang" data-lang-slot></span>
          <span class="bd-live" id="bd-live-badge" data-status="ready"><span class="bd-dot"></span><span id="bd-live-text">READY</span></span>
          <button type="button" class="bd-btn" id="bd-fs">⛶ 전체 화면</button>
          <a class="bd-btn bd-back" id="bd-back" href="#/tournaments?tab=quick">← 간편 대결</a>
        </div>
      </header>

      <main class="bd-main">
        <section class="bd-stage" id="bd-stage">
          <img class="bd-stage-img" id="bd-stage-img" src="${space.img}" alt="" loading="eager">
          <div class="bd-stage-veil"></div>
          <div class="bd-stage-top">
            <span class="bd-stage-tag" id="bd-stage-tag">${SPACE_TAG[room.space] || ''}</span>
            <span class="bd-timer-wrap"><small class="bd-timer-label">남은 시간</small><b class="bd-timer" id="bd-timer">00:00</b></span>
          </div>
          <div class="bd-stage-center">
            <div class="bd-lead">
              <span class="bd-lead-tag">🥇 현재 1위</span>
              <b class="bd-lead-name" id="bd-leader-name" data-i18n-skip="1">-</b>
              <div class="bd-lead-bar"><i id="bd-leader-bar" style="width:0%"></i></div>
              <div class="bd-lead-stats">
                <span class="bd-lead-pct"><b id="bd-leader-pct">0</b>%</span>
                <span class="bd-lead-score"><b id="bd-leader-score">0</b><small>점</small></span>
              </div>
            </div>
          </div>
          <div class="bd-stage-bottom" id="bd-stage-bottom"></div>
          <div class="bd-stage-foot">
            <span class="bd-stage-title" id="bd-stage-title" data-i18n-skip="1"></span>
            <span class="bd-stage-mode"><span id="bd-sm-short">${MODE_SHORT[room.mode] || room.mode}</span> <span id="bd-sm-tail"></span></span>
          </div>
        </section>

        <section class="bd-side">
          <div class="bd-board-head">
            <h2 class="bd-board-title"><span id="bd-bt-team">팀 점수 · 실시간 순위</span><span id="bd-bt-30" hidden>실시간 순위표 TOP 10</span></h2>
            <span class="bd-board-count"><b id="bd-board-count">0</b><small>명</small></span>
          </div>
          <div class="bd-board" id="bd-board">
            <div class="bd-team-board" id="bd-team-board" hidden></div>
            <div class="bd-rows" id="bd-rows"></div>
          </div>
          <div class="bd-caster">
            <span class="bd-caster-tag">🎙️ AI 캐스터</span>
            <p class="bd-caster-line" id="bd-caster-line" data-kind="ready"></p>
          </div>
        </section>
      </main>

      <footer class="bd-ready-bar" id="bd-ready-bar" hidden>
        <span class="bd-ready-text" id="bd-ready-text">방장이 게임을 시작하면 중계가 시작돼요!</span>
        <button type="button" class="bd-start-btn" id="bd-start" hidden>▶ 게임 시작</button>
      </footer>

      <div class="bd-victory" id="bd-victory" hidden>
        <div class="bd-confetti" id="bd-confetti" aria-hidden="true"></div>
        <div class="bd-victory-inner">
          <span class="bd-vic-kicker" id="bd-vic-kicker">🏆 우승 시상식</span>
          <h2 class="bd-vic-title">우승을 축하합니다!</h2>
          <div class="bd-podium" id="bd-podium"></div>
          <div class="bd-vic-ranks" id="bd-vic-ranks"></div>
          <div class="bd-vic-actions">
            <a class="bd-vic-btn ghost" href="#/tournaments?tab=quick">← 간편 대결로</a>
          </div>
        </div>
      </div>
    </div>
  </div>`;
    $('#bd-stage-title').textContent = room.name || `#${room.code}`;
    lastTail = '';
    $('#bd-bt-team').hidden = !isTeams;
    $('#bd-bt-30').hidden = !!isTeams;
    applyI18n(root);
    try { mountLangSwitch(root); } catch (_) {}
    boardSig = '';
    buildBoard();
    bindCloudFs();
    offLang = onLangChange(() => { lastCaster = ''; if (!disposed) cloudTick(); });
    built = true;
  }

  function membersOf(st, teamIdx) {
    return st.ranked.filter((r) => (r.team == null ? 0 : r.team) === teamIdx).map((r) => r.name).join(' · ');
  }

  function buildBoard() {
    const teamBoard = $('#bd-team-board');
    const rowsEl = $('#bd-rows');
    const bottom = $('#bd-stage-bottom');
    teamBoard.hidden = !isTeams;
    const tn = (room.teamNames && room.teamNames.length ? room.teamNames : ['A팀', 'B팀']);
    if (isTeams) {
      const many = tn.length > 4;
      const mid = tn.length > 2 && tn.length <= 4;
      teamBoard.classList.toggle('many', many);
      teamBoard.classList.toggle('mid', mid);
      teamBoard.innerHTML = tn.map((name, i) => `
        <div class="bd-team-card" data-team="${i}">
          <div class="bd-team-top">
            <span class="bd-team-rank" data-trank>1</span>
            <b class="bd-team-name">${esc(name)}</b>
            <span class="bd-team-score"><b data-tscore>0</b><small>점</small></span>
          </div>
          <div class="bd-team-bar"><i data-tbar style="width:0%"></i></div>
          <div class="bd-team-meta"><span><b data-tpct>0</b>%</span><span class="bd-team-members" data-i18n-skip="1"></span></div>
        </div>`).join('');
      teamRefs = $$('#bd-team-board .bd-team-card').map((el) => ({
        el, rank: el.querySelector('[data-trank]'), score: el.querySelector('[data-tscore]'), bar: el.querySelector('[data-tbar]'),
        pct: el.querySelector('[data-tpct]'), members: el.querySelector('.bd-team-members'),
      }));
      teamRefs.forEach((tr, i) => {
        tr.members.textContent = room.participants.filter((p) => (p.team == null ? 0 : p.team) === i)
          .map((p) => (p.bot ? `🤖 ${p.name}` : p.name)).join(' · ');
      });
      bottom.innerHTML = tn.map((name, i) => `
        <div class="bd-tbar" data-team="${i}">
          <b class="bd-tbar-name">${esc(name)}</b>
          <span class="bd-tbar-track"><i data-tbar2 style="width:0%"></i></span>
          <span class="bd-tbar-pct"><b data-tpct2>0</b>%</span>
        </div>`).join('');
      stageTeamRefs = $$('#bd-stage-bottom .bd-tbar').map((el) => ({ el, bar: el.querySelector('[data-tbar2]'), pct: el.querySelector('[data-tpct2]') }));
      stageTop3 = [];
      stageOrder = '';
      teamCardOrder = '';
    } else {
      bottom.innerHTML = [0, 1, 2].map((i) => `
        <div class="bd-top3" data-slot="${i}">
          <span class="bd-top3-medal">${['🥇', '🥈', '🥉'][i]}</span>
          <span class="bd-top3-name" data-i18n-skip="1">-</span>
          <span class="bd-top3-track"><i style="width:0%"></i></span>
          <span class="bd-top3-pct"><b>0</b>%</span>
        </div>`).join('');
      stageTop3 = $$('#bd-stage-bottom .bd-top3').map((el) => ({ el, name: el.querySelector('.bd-top3-name'), bar: el.querySelector('.bd-top3-track i'), pct: el.querySelector('.bd-top3-pct b') }));
      stageTeamRefs = [];
    }
    rowsEl.innerHTML = room.participants.map((p) => `
      <div class="bd-row" data-pid="${esc(p.uid)}" data-team="${p.team == null ? '' : p.team}">
        <span class="bd-rank">-</span>
        <span class="bd-name" data-i18n-skip="1">${esc(p.bot ? `🤖 ${p.name}` : p.name)}</span>
        ${isTeams ? `<span class="bd-team-pill">${esc(room.teamNames?.[p.team] || '')}</span>` : ''}
        <span class="bd-bar"><i style="width:0%"></i></span>
        <span class="bd-pct"><b>0</b>%</span>
        <span class="bd-score"><b>0</b><small>점</small></span>
      </div>`).join('');
    rowRefs = new Map();
    $$('#bd-rows .bd-row').forEach((el) => {
      rowRefs.set(el.dataset.pid, {
        el, rank: el.querySelector('.bd-rank'), bar: el.querySelector('.bd-bar i'),
        pct: el.querySelector('.bd-pct b'), score: el.querySelector('.bd-score b'),
      });
    });
    applyI18n(root);
  }

  function podiumItems(st) {
    if (isTeams) {
      return st.teams.slice(0, 3).map((tm, i) => ({
        pos: i + 1, name: teamName(tm.name, getLang()), score: tm.score, sub: membersOf(st, tm.team), skip: false,
      }));
    }
    return st.ranked.slice(0, 3).map((p, i) => ({ pos: i + 1, name: p.name, score: p.score, sub: '', skip: true }));
  }

  function showVictory(st, { sound = true } = {}) {
    const vic = $('#bd-victory');
    if (!vic) return;
    // 이미 열려 있어도 최종 점수(방 finished 확정)가 도착하면 순위표를 최신으로 다시 그립니다.
    const wasOpen = !vic.hidden;
    const items = podiumItems(st);
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    $('#bd-podium').innerHTML = items.map((it) => `
      <div class="bd-pod bd-pod-${it.pos}">
        <span class="bd-pod-medal">${medals[it.pos]}</span>
        <b class="bd-pod-rank">${it.pos}</b>
        <span class="bd-pod-name"${it.skip ? ' data-i18n-skip="1"' : ''}>${esc(it.name)}</span>
        ${it.sub ? `<span class="bd-pod-sub" data-i18n-skip="1">${esc(it.sub)}</span>` : ''}
        <span class="bd-pod-score"><b>${it.score}</b><small>점</small></span>
        <div class="bd-pod-block"><i>${it.pos}</i></div>
      </div>`).join('');
    const colors = ['#f6de94', '#ff5fa2', '#4f7cff', '#34d399', '#ffb02e', '#a78bfa'];
    let conf = '';
    for (let i = 0; i < 28; i++) {
      conf += `<i style="--x:${Math.round(Math.random() * 95)}%;--d:${(Math.random() * 1.6).toFixed(2)}s;--t:${(1.9 + Math.random() * 1.7).toFixed(2)}s;--c:${colors[i % colors.length]}"></i>`;
    }
    $('#bd-confetti').innerHTML = conf;
    const ranksEl = $('#bd-vic-ranks');
    if (ranksEl) {
      const extra = isTeams
        ? st.teams.slice(3, 11).map((tm) => ({ rank: tm.rank, name: tm.name, score: tm.score, skip: false }))
        : st.ranked.slice(3, 11).map((r) => ({ rank: r.rank, name: r.name, score: r.score, skip: true }));
      ranksEl.innerHTML = extra.map((it) => `<div class="bd-vic-rank"><span class="bd-vic-rank-no">${it.rank}</span><span class="bd-vic-rank-name"${it.skip ? ' data-i18n-skip="1"' : ''}>${esc(it.name)}</span><b class="bd-vic-rank-score">${it.score}</b></div>`).join('');
      ranksEl.hidden = extra.length === 0;
    }
    vic.hidden = false;
    const bd = $('#bd');
    if (bd) bd.classList.add('is-victory');
    applyI18n(vic);
    if (sound && !wasOpen) {
      try { unlockAudio(); sfx.finish(); setTimeout(() => { try { sfx.cheer(); sfx.applause(); } catch (_) {} }, 420); soundFired = true; } catch (_) {}
    }
  }

  function renderCloud(st, now, prevSt) {
    if (!built || !room) return;
    const bd = $('#bd');
    const live = room.status === 'live' && !st.isDone;
    const done = st.isDone || room.status === 'finished';
    bd.dataset.status = done ? 'finished' : live ? 'live' : 'ready';
    const badge = $('#bd-live-badge');
    badge.dataset.status = bd.dataset.status;
    $('#bd-live-text').textContent = done ? 'END' : live ? 'LIVE' : 'READY';
    $('#bd-timer').textContent = fmtRemain(done ? 0 : st.remainingMs);
    $('#bd-board-count').textContent = String(st.total);

    // 참가자 구성(입장·팀 변경)이 바뀌면 보드 다시 그리기
    const sig = `${room.mode}|${(room.teamNames || []).join(',')}|` + room.participants.map((p) => `${p.uid}:${p.team}:${p.name}`).join(',');
    if (sig !== boardSig) { boardSig = sig; buildBoard(); }

    const teamMode = isTeams;
    const tail = teamMode ? `${roomMaxPlayers(room)}명` : '단체전';
    if (tail !== lastTail) { lastTail = tail; const te = $('#bd-sm-tail'); if (te) { te.textContent = tail; applyI18n(te); } }
    const leadName = teamMode ? (st.leaderTeam ? teamName(st.leaderTeam.name, getLang()) : '-') : (st.leader ? st.leader.name : '-');
    const leadPct = teamMode ? (st.leaderTeam ? st.leaderTeam.progress : 0) : (st.leader ? st.leader.progress : 0);
    const leadScore = teamMode ? (st.leaderTeam ? st.leaderTeam.score : 0) : (st.leader ? st.leader.score : 0);
    $('#bd-leader-name').textContent = leadName;
    $('#bd-leader-pct').textContent = String(Math.round(leadPct));
    $('#bd-leader-score').textContent = String(leadScore);
    $('#bd-leader-bar').style.width = `${Math.min(100, leadPct)}%`;

    if (teamMode) {
      const maxBars = stageTeamRefs.length > 4 ? 5 : stageTeamRefs.length;
      const orderKey = st.teams.map((tm) => tm.team).join(',');
      st.teams.forEach((tm, k) => {
        const ref = stageTeamRefs[tm.team];
        if (ref) {
          ref.el.style.display = k < maxBars ? '' : 'none';
          ref.bar.style.width = `${Math.min(100, tm.progress)}%`;
          ref.pct.textContent = String(Math.round(tm.progress));
        }
        const card = teamRefs[tm.team];
        if (card) {
          card.rank.textContent = String(tm.rank);
          card.el.classList.toggle('is-first', tm.rank === 1);
          card.score.textContent = String(tm.score);
          card.bar.style.width = `${Math.min(100, tm.progress)}%`;
          card.pct.textContent = String(Math.round(tm.progress));
          card.members.textContent = membersOf(st, tm.team);
        }
      });
      stageTeamRefs.forEach((ref, t) => { if (!st.teams.some((tm) => tm.team === t)) ref.el.style.display = 'none'; });
      if (orderKey !== stageOrder) {
        stageOrder = orderKey;
        const bottomEl = $('#bd-stage-bottom');
        if (bottomEl) st.teams.forEach((tm) => { const ref = stageTeamRefs[tm.team]; if (ref) bottomEl.appendChild(ref.el); });
      }
      if (orderKey !== teamCardOrder) {
        teamCardOrder = orderKey;
        const tb = $('#bd-team-board');
        if (tb) st.teams.forEach((tm) => { const card = teamRefs[tm.team]; if (card) tb.appendChild(card.el); });
      }
    } else {
      stageTop3.forEach((ref, i) => {
        const row = st.ranked[i];
        if (!ref) return;
        ref.name.textContent = row ? row.name : '-';
        ref.bar.style.width = row ? `${Math.min(100, row.progress)}%` : '0%';
        ref.pct.textContent = row ? String(Math.round(row.progress)) : '0';
      });
    }

    const rowsEl = $('#bd-rows');
    st.ranked.forEach((row, i) => {
      const ref = rowRefs.get(row.uid);
      if (!ref) return;
      ref.rank.textContent = String(row.rank);
      ref.el.classList.toggle('rank-1', row.rank === 1);
      ref.el.classList.toggle('rank-2', row.rank === 2);
      ref.el.classList.toggle('rank-3', row.rank === 3);
      ref.el.classList.toggle('is-done', row.finished);
      ref.el.classList.toggle('is-top10', room.mode === '30' ? i < 10 : true);
      ref.bar.style.width = `${Math.min(100, row.progress)}%`;
      ref.pct.textContent = String(Math.round(row.progress));
      ref.score.textContent = String(row.score);
      if (rowsEl.children[i] !== ref.el) rowsEl.insertBefore(ref.el, rowsEl.children[i] || null);
    });

    const line = casterLine(room, st, now, getLang(), prevSt || null);
    const casterEl = $('#bd-caster-line');
    if (line.text !== lastCaster) { lastCaster = line.text; casterEl.textContent = line.text; }
    casterEl.dataset.kind = line.kind;

    const readyBar = $('#bd-ready-bar');
    readyBar.hidden = !(room.status === 'ready' && !done);
    if (done) {
      const key = `${room.startedAt}:${room.finishedAt || 0}`;
      if (ceremonyKey !== key) {
        const alreadyDoneOnLoad = firstRoom && (room.status === 'finished');
        ceremonyKey = key;
        showVictory(st, { sound: !alreadyDoneOnLoad });
      }
    }
  }

  function cloudTick() {
    if (disposed || !room || !built) return;
    const now = Date.now();
    const st = computeRoomState(room, now);
    const prev = lastSt;
    lastSt = st;
    renderCloud(st, now, prev);
    firstRoom = false;
  }

  // ---------- 전체 화면 ----------
  function fsActive() { const bd = $('#bd'); return !!document.fullscreenElement || (bd && bd.classList.contains('bd-faux-fs')); }
  function syncFsLabel() {
    const btn = $('#bd-fs'); if (!btn) return;
    const ko = fsActive() ? '⤢ 전체 화면 닫기' : '⛶ 전체 화면';
    if (btn.textContent !== ko) btn.textContent = ko;
    btn.setAttribute('aria-pressed', fsActive() ? 'true' : 'false');
    applyI18n(btn);
  }
  async function toggleFs() {
    const bd = $('#bd'); if (!bd) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (bd.classList.contains('bd-faux-fs')) bd.classList.remove('bd-faux-fs');
      else if (bd.requestFullscreen) await bd.requestFullscreen();
      else bd.classList.add('bd-faux-fs');
    } catch (_) { bd.classList.toggle('bd-faux-fs'); }
    syncFsLabel();
  }
  function bindCloudFs() {
    const fsBtn = $('#bd-fs');
    if (fsBtn) fsBtn.addEventListener('click', toggleFs);
    document.addEventListener('fullscreenchange', syncFsLabel);
    syncFsLabel();
  }

  app.setDebug && app.setDebug({
    broadcast: () => {
      if (!room) return { cloud: true, code, loading: true, missing: !built };
      const st = computeRoomState(room, Date.now());
      return {
        cloud: true, code: room.code, kind: 'casual', mode: room.mode, space: room.space, status: room.status,
        isDone: st.isDone, phase: st.phase, elapsedMs: st.elapsedMs, remainingMs: st.remainingMs,
        total: st.total, finishedCount: st.finishedCount,
        leader: st.leader ? { name: st.leader.name, score: st.leader.score, progress: st.leader.progress, rank: st.leader.rank } : null,
        teams: st.teams.map((tm) => ({ name: tm.name, score: tm.score, progress: tm.progress, rank: tm.rank })),
        rows: st.ranked.map((x) => ({ rank: x.rank, name: x.name, team: x.team, bot: !!x.bot, score: x.score, progress: x.progress, correct: x.correct })),
        caster: $('#bd-caster-line') ? $('#bd-caster-line').textContent : '',
        victoryOpen: $('#bd-victory') ? !$('#bd-victory').hidden : false,
        soundFired,
        frame: (() => { const f = $('#bd-frame'); if (!f) return null; const r2 = f.getBoundingClientRect(); return { w: Math.round(r2.width), h: Math.round(r2.height), ratio: +(r2.width / Math.max(1, r2.height)).toFixed(3) }; })(),
      };
    },
    broadcastActions: { tick: cloudTick, toggleFs },
  });

  renderLoading();
  poll = subscribeRoom(code, (next, err) => {
    if (disposed) return;
    if (err) {
      reportBlock('broadcast', (err && err.code) || 'broadcast-poll-failed', '16:9 중계 방 조회 실패: ' + ((err && err.message) || 'network'));
      return;
    }
    if (!next) {
      reportBlock('broadcast', built ? 'room-closed' : 'not-found', built ? '16:9 중계 — 방이 닫혔어요' : '16:9 중계 — 방을 찾지 못했어요 (코드 ' + code + ')');
      if (built) { renderMissing('방이 닫혔어요'); built = false; }
      else renderMissing();
      clearInterval(timer); timer = null;
      return;
    }
    const prevStatus = room ? room.status : null;
    room = next;
    if (!built) {
      buildDom();
      clearInterval(timer);
      timer = setInterval(cloudTick, 250);
      cloudTick();
    } else {
      if (prevStatus !== room.status) { lastCaster = ''; }
      cloudTick();
    }
  }, { intervalMs: POLL_MS });

  return () => {
    disposed = true;
    if (poll) { try { poll.stop(); } catch (_) {} }
    if (timer) clearInterval(timer);
    if (offLang) offLang();
    document.removeEventListener('fullscreenchange', syncFsLabel);
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
  };
}
