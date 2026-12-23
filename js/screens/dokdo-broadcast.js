// PLAY ON 3D — 📺 독도는 한글땅 16:9 라이브 중계 (#/dokdo-broadcast)
// · 1호 인천공항 터미널 · 2호 남산타워 전망대 미로 — 배틀링고식 골드/다크 16:9 스코어보드
//   상단(강좌 태그·경과 시간) / 중앙 LIVE 구역·문제 / 하단 진행률·상태 바 / 우측 스코어보드·관전 QR
// · 같은 브라우저 탭끼리 BroadcastChannel+localStorage 로 현재 진행 문(1~5)·점수·경과 시간·남은 문이 실시간 반영
// · 🤖 AI 관전 시연·⏹ 리셋 버튼도 같은 채널로 publish (기존 1·2호 플레이 로직 무손상)
// · ?course=icn | namsan (또는 1 | 2)
import { ICN_DOORS, ICN_ZONES } from '../data/icn-escape.js?v=20261223-playlist-hub1';
import { NAMSAN_DOORS, NAMSAN_ZONES } from '../data/namsan-escape.js?v=20261223-playlist-hub1';
import { DOKDO_STAGE_ZONES, DOKDO_STAGE_QUESTIONS } from '../data/dokdo-stage.js?v=20261223-playlist-hub1';
import { t, getLang, onLangChange } from '../core/i18n.js?v=20261223-playlist-hub1';
import { qrSvg } from '../core/qr.js?v=20261223-playlist-hub1';
import { ensureQr } from '../core/lazy-vendor.js?v=20261223-playlist-hub1';
import {
  DOKDO_BC_COURSES, DOKDO_DOOR_TOTAL, DOKDO_POINTS_PER_DOOR,
  normalizeCourse, normalizeDokdoState, idleDokdoState,
  readDokdoState, publishDokdoState, subscribeDokdoBroadcast, isDokdoBroadcastLive,
} from '../core/dokdo-broadcast.js?v=20261223-playlist-hub1';

function locOf(o) {
  if (!o) return '';
  if (typeof o === 'string') return o;
  const l = getLang();
  return o[l] || o.ko || '';
}
function zoneOf(course, idx) {
  if (course === 'stage') {
    const z = DOKDO_STAGE_ZONES[idx] || {};
    return { name: locOf(z.loc) || '', en: z.en || '', accent: z.accent || '#2f7df6' };
  }
  if (course === 'namsan') {
    const z = NAMSAN_ZONES[idx] || {};
    return { name: locOf(z.loc) || z.name || '', en: z.en || '', accent: z.accent || '#2f7df6' };
  }
  const z = ICN_ZONES[idx] || {};
  return { name: t(z.name || ''), en: z.en || '', accent: z.accent || '#2f7df6' };
}
function questionOf(course, idx) {
  if (idx == null || idx < 0 || idx >= DOKDO_DOOR_TOTAL) return '';
  if (course === 'stage') {
    const d = DOKDO_STAGE_QUESTIONS[idx];
    return locOf(d && d.question);
  }
  if (course === 'namsan') {
    const d = NAMSAN_DOORS[idx];
    return locOf(d && d.question);
  }
  const d = ICN_DOORS[idx];
  return d ? t(d.q) : '';
}
function fmtElapsed(ms) {
  const sec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function liveElapsedMs(st, now) {
  if (!st || st.source === 'idle') return 0;
  if (st.status === 'live' && st.startedAt) return Math.max(0, now - st.startedAt);
  return st.elapsedMs || (st.startedAt ? Math.max(0, (st.ts || now) - st.startedAt) : 0);
}
function escAttr(s) { return String(s == null ? '' : s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

export function mountDokdoBroadcast(root, app, query = {}) {
  const qs = (app && app.getQuery && app.getQuery()) || query || {};
  let course = normalizeCourse(qs.course || qs.c || '');
  // ?course 가 없으면 살아 있는(최근) 상태가 있는 코스를 자동 선택
  if (!qs.course && !qs.c) {
    if (!isDokdoBroadcastLive(readDokdoState(course))) {
      const liveAlt = Object.keys(DOKDO_BC_COURSES).find((c) => c !== course && isDokdoBroadcastLive(readDokdoState(c)));
      if (liveAlt) course = liveAlt;
    }
  }

  let view = readDokdoState(course) || idleDokdoState(course);
  let disposed = false;
  let demoTimer = null;
  let demo = null; // { startedAt, opened:[], passed }
  let flash = { kind: '', until: 0 };
  let lastPassed = view.passed;
  let lastStateSig = '';
  let qrFor = '';

  const meta = () => DOKDO_BC_COURSES[course] || DOKDO_BC_COURSES.icn;
  const watchUrl = () => `${location.origin}${location.pathname}#/dokdo-broadcast?course=${course}`;

  root.innerHTML = `
  <div class="bd dokdo-bd notranslate" translate="no" id="db" data-status="idle" data-course="${course}" data-source="idle">
    <div class="bd-frame" id="bd-frame">
      <header class="bd-head">
        <div class="bd-brand">
          <span class="bd-logo" data-i18n-skip="1">한</span>
          <div class="bd-brand-text">
            <b class="bd-brand-name">PLAY ON 3D</b>
            <small class="bd-brand-sub">DOKDO IS HANGUL LAND · 16:9 LIVE</small>
          </div>
        </div>
        <div class="bd-meta db-course-switch" role="tablist" aria-label="독도는 한글땅 중계 코스">
          <button type="button" class="db-course-btn" data-course="icn" role="tab">✈️ 1호 인천공항</button>
          <i class="bd-sep"></i>
          <button type="button" class="db-course-btn" data-course="namsan" role="tab">🗼 2호 남산타워</button>
          <i class="bd-sep"></i>
          <button type="button" class="db-course-btn" data-course="stage" role="tab">🎪 본선 무대 광장</button>
        </div>
        <div class="bd-status">
          <span class="bd-demo-chip" id="db-source-chip">⏸ 대기 중</span>
          <span class="lang-slot bd-lang" data-lang-slot></span>
          <span class="bd-live" id="db-live-badge" data-status="idle"><span class="bd-dot"></span><span id="db-live-text">READY</span></span>
          <button type="button" class="bd-btn" id="db-fs">⛶ 전체 화면</button>
          <a class="bd-btn" id="db-back" href="#/admin?tab=broadcast">← 관리자 중계 센터</a>
        </div>
      </header>

      <main class="bd-main">
        <section class="bd-stage" id="db-stage">
          <img class="bd-stage-img" id="db-stage-img" src="./assets/hub/dokdo.jpg" alt="" loading="eager">
          <div class="bd-stage-veil"></div>
          <div class="bd-stage-top">
            <span class="bd-stage-tag" id="db-course-tag">독도는 한글땅 1호 · 인천공항 터미널</span>
            <span class="bd-timer-wrap"><small class="bd-timer-label">경과 시간</small><b class="bd-timer" id="db-elapsed">00:00</b></span>
          </div>
          <div class="bd-stage-center">
            <div class="db-problem" id="db-problem">
              <div class="db-problem-top">
                <span class="db-problem-badge">🚪 <span>현재 진행 문</span> <b id="db-door-no">1</b> / ${DOKDO_DOOR_TOTAL}</span>
                <span class="db-zone-en" id="db-zone-en" data-i18n-skip="1">CHECK-IN</span>
              </div>
              <div class="db-zone" id="db-zone" data-i18n-skip="1">체크인 카운터</div>
              <p class="db-question" id="db-question" data-i18n-skip="1"></p>
              <div class="db-progress" id="db-progress"></div>
            </div>
          </div>
          <div class="bd-stage-bottom" id="db-stage-bottom">
            <div class="db-player">
              <span class="db-player-emoji" id="db-player-emoji" aria-hidden="true">🧑</span>
              <b class="db-player-name" id="db-player-name" data-i18n-skip="1">명예 탐험가</b>
              <div class="db-player-track"><i id="db-player-bar" style="width:0%"></i></div>
              <span class="db-player-pct"><b id="db-player-pct">0</b>%</span>
            </div>
          </div>
          <div class="bd-stage-foot">
            <span class="bd-stage-title" id="db-stage-title" data-i18n-skip="1">독도는 한글땅 1호 · 인천공항 터미널</span>
            <span class="bd-stage-mode"><span>문</span> <b id="db-passed">0</b> / ${DOKDO_DOOR_TOTAL} <span>통과</span></span>
          </div>
        </section>

        <section class="bd-side">
          <div class="bd-board-head">
            <h2 class="bd-board-title">📊 <span>실시간 스코어보드</span></h2>
            <span class="bd-board-count" id="db-board-chip">READY</span>
          </div>
          <div class="bd-board db-board">
            <div class="db-kpis">
              <div class="db-kpi"><span class="db-kpi-label">남은 문</span><b class="db-kpi-val" id="db-remaining">${DOKDO_DOOR_TOTAL}</b></div>
              <div class="db-kpi"><span class="db-kpi-label">점수</span><b class="db-kpi-val" id="db-score">0</b><small class="db-kpi-unit">점</small></div>
              <div class="db-kpi"><span class="db-kpi-label">경과 시간</span><b class="db-kpi-val" id="db-elapsed2">00:00</b></div>
            </div>
            <div class="db-doors" id="db-doors"></div>
            <div class="db-qr">
              <div class="db-qr-box" id="db-qr"></div>
              <div class="db-qr-txt">
                <b>📱 관전 QR</b>
                <small>QR로 관전 화면 열기</small>
              </div>
            </div>
          </div>
          <div class="bd-caster">
            <span class="bd-caster-tag">🎙️ AI 캐스터</span>
            <p class="bd-caster-line" id="db-caster" data-i18n-skip="1"></p>
          </div>
        </section>
      </main>

      <footer class="db-statusbar" id="db-statusbar">
        <span class="db-status-dot" id="db-status-dot" aria-hidden="true"></span>
        <span class="db-status-text" id="db-status-text" data-i18n-skip="1"></span>
        <div class="db-status-actions">
          <button type="button" class="bd-btn db-demo-btn" id="db-demo">🤖 <span>AI 관전 시연</span></button>
          <button type="button" class="bd-btn" id="db-reset">⏹ <span>리셋</span></button>
        </div>
      </footer>
    </div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));

  // ---------- 중계 화면 갱신 ----------
  function render() {
    if (disposed) return;
    const now = Date.now();
    const st = view;
    const source = st.source;
    const live = isDokdoBroadcastLive(st, now) || (st.status === 'live' && source === 'demo');
    const done = st.status === 'finished';
    const ended = st.status === 'ended';
    const idle = st.source === 'idle' || st.status === 'idle';
    const dataStatus = done ? 'finished' : live ? 'live' : 'idle';

    const db = $('#db');
    db.dataset.status = dataStatus;
    db.dataset.course = course;
    db.dataset.source = source;
    $('#db-live-badge').dataset.status = dataStatus;
    $('#db-live-text').textContent = done ? 'END' : live ? 'LIVE' : 'READY';
    $('#db-board-chip').textContent = done ? 'END' : live ? 'LIVE' : 'READY';

    const m = meta();
    $('#db-course-tag').textContent = t(m.tag);
    $('#db-stage-title').textContent = t(m.title);
    $('#db-stage-img').src = m.img;
    $$('.db-course-btn').forEach((b) => {
      const on = b.dataset.course === course;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    // 진행 숫자
    const passed = Math.max(0, Math.min(DOKDO_DOOR_TOTAL, st.passed));
    const curIdx = Math.min(passed, DOKDO_DOOR_TOTAL - 1);
    const zone = zoneOf(course, curIdx);
    const elapsed = liveElapsedMs(st, now);
    const pct = Math.round((passed / DOKDO_DOOR_TOTAL) * 100);

    $('#db-door-no').textContent = String(curIdx + 1);
    $('#db-zone').textContent = zone.name;
    $('#db-zone-en').textContent = zone.en;
    $('#db-problem').style.setProperty('--pc', zone.accent || '#2f7df6');

    // 문제(현재 문) — 완료 시 축하 문구
    let qText;
    if (passed >= DOKDO_DOOR_TOTAL) {
      qText = course === 'stage'
        ? t('🎉 본선 5문항 완주! 노을 피날레 무대가 완성되었습니다!')
        : course === 'namsan'
          ? t('🎉 5개 문을 모두 통과했어요! 빛나는 포털로 가서 경복궁 궁궐 실내관으로 이동하세요!')
          : `🎉 ${t('5개 문을 모두 통과했어요! 빛나는 포털로 가서 남산타워 실내관으로 이동하세요!')}`;
    } else {
      qText = questionOf(course, curIdx);
    }
    const qEl = $('#db-question');
    if (qEl.textContent !== qText) qEl.textContent = qText;

    // 진행 단계 (상단 스테이지)
    const sig = `${course}|${st.source}|${st.status}|${passed}|${st.opened.map((v) => (v ? 1 : 0)).join('')}`;
    if (sig !== lastStateSig) {
      lastStateSig = sig;
      $('#db-progress').innerHTML = Array.from({ length: DOKDO_DOOR_TOTAL }, (_, i) => {
        const isDone = !!st.opened[i];
        const isCur = !isDone && i === curIdx && passed < DOKDO_DOOR_TOTAL;
        const zn = zoneOf(course, i);
        return `<span class="db-step ${isDone ? 'done' : ''} ${isCur ? 'cur' : ''}" data-door="${i + 1}">
          <span class="db-step-no">${isDone ? '✅' : i + 1}</span>
          <span class="db-step-tx">${isDone ? escAttr(zn.name) : `${t('문')} ${i + 1}`}</span>
        </span>`;
      }).join('');
      // 우측 문 목록
      $('#db-doors').innerHTML = Array.from({ length: DOKDO_DOOR_TOTAL }, (_, i) => {
        const isDone = !!st.opened[i];
        const isCur = !isDone && i === curIdx && passed < DOKDO_DOOR_TOTAL;
        const zn = zoneOf(course, i);
        const stateText = isDone ? t('통과') : isCur ? t('진행 중') : t('대기');
        return `<div class="db-door-row ${isDone ? 'done' : ''} ${isCur ? 'cur' : ''}" data-door="${i + 1}">
          <span class="db-door-no">${isDone ? '✅' : i + 1}</span>
          <span class="db-door-zone">${escAttr(zn.name)}</span>
          <span class="db-door-state">${escAttr(stateText)}</span>
        </div>`;
      }).join('');
    }

    // 상단 플레이어 진행률 (하단 진행 바)
    const nm = st.name || (source === 'demo' ? t('🤖 AI 관전 봇') : t('명예 탐험가'));
    $('#db-player-name').textContent = nm;
    $('#db-player-emoji').textContent = source === 'demo' ? '🤖' : '🧑';
    $('#db-player-bar').style.width = `${pct}%`;
    $('#db-player-pct').textContent = String(pct);
    $('#db-passed').textContent = String(passed);

    // 우측 KPI
    $('#db-remaining').textContent = String(Math.max(0, DOKDO_DOOR_TOTAL - passed));
    $('#db-score').textContent = String(st.score || 0);
    const elText = fmtElapsed(elapsed);
    if ($('#db-elapsed').textContent !== elText) $('#db-elapsed').textContent = elText;
    if ($('#db-elapsed2').textContent !== elText) $('#db-elapsed2').textContent = elText;

    // 소스 칩
    const chip = $('#db-source-chip');
    let chipText;
    if (source === 'demo') chipText = '🤖 AI 관전 시연';
    else if (live) chipText = '🔴 실시간 플레이';
    else if (done) chipText = '🏁 완주';
    else if (ended) chipText = '⏹ 종료';
    else chipText = '⏸ 대기 중';
    chip.textContent = t(chipText);
    chip.dataset.source = source;

    // 상태 바
    const dot = $('#db-status-dot');
    dot.dataset.status = dataStatus;
    let statusText;
    if (source === 'demo' && live) statusText = 'AI 관전 시연 중 — 문을 하나씩 열어 가고 있어요!';
    else if (live) statusText = '실시간 플레이 연동 중 — 플레이 탭의 진행이 자동으로 반영돼요!';
    else if (done) statusText = '5개 문을 모두 통과했어요! 다음 코스로 이어집니다!';
    else if (ended) statusText = '플레이가 끝났어요. 다시 도전을 기다리고 있어요!';
    else statusText = '대기 중 — 플레이 탭을 열거나 🤖 AI 관전 시연을 눌러 보세요!';
    $('#db-status-text').textContent = t(statusText);
    $('#db-statusbar').dataset.status = dataStatus;
    const demoBtn = $('#db-demo');
    demoBtn.classList.toggle('is-on', !!demo);
    demoBtn.setAttribute('aria-pressed', demo ? 'true' : 'false');
    $('#db-reset').disabled = idle && !demo;

    // AI 캐스터
    let caster;
    if (flash.kind === 'pass' && now < flash.until) {
      caster = t('🎙️ 문이 열렸어요! 다음 구역으로 이동합니다!');
    } else if (source === 'demo' && live) {
      caster = t('🤖 AI 관전 봇이 시연 중입니다! 문을 하나씩 열어 가요.');
    } else if (live) {
      caster = t('지금 문을 열기 위해 도전하고 있어요! 빛나는 바닥 화살표를 따라가는 중입니다.');
    } else if (done) {
      caster = t(course === 'stage'
        ? '🎉 5문항 완주! 독도 앞마당 메인 무대 피날레!'
        : course === 'namsan'
          ? '🎉 5개 문 완주! 경복궁 궁궐 실내관으로 이어집니다!'
          : '🎉 5개 문 완주! 남산타워 실내관으로 이어집니다!');
    } else if (ended) {
      caster = t('경기가 끝났어요. 다음 도전을 기다리고 있어요!');
    } else {
      caster = t('아직 중계할 경기가 없어요 — 플레이 탭을 열거나 🤖 AI 관전 시연을 눌러 보세요!');
    }
    const cEl = $('#db-caster');
    if (cEl.textContent !== caster) cEl.textContent = caster;
  }

  // ---------- 관전 QR ----------
  async function renderQr(force = false) {
    const url = watchUrl();
    if (!force && qrFor === url) return;
    qrFor = url;
    const box = $('#db-qr');
    if (!box) return;
    try {
      await ensureQr();
      if (disposed) return;
      box.innerHTML = qrSvg(url, { cell: 3, margin: 1 });
    } catch (_) {
      box.innerHTML = '<span class="db-qr-fallback">QR</span>';
    }
  }

  // ---------- 상태 반영 ----------
  function applyState(next, { fromChannel = false } = {}) {
    if (!next || next.course !== course) return;
    if (demo && fromChannel) return; // AI 시연 중에는 플레이 탭 heartbeat 보다 시연 화면 우선
    if (demo && !fromChannel) next = view; // 우리 시연 상태는 그대로
    const prevPassed = lastPassed;
    view = next;
    if (next.passed > prevPassed) flash = { kind: 'pass', until: Date.now() + 2600 };
    lastPassed = next.passed;
    render();
  }

  // ---------- AI 관전 시연 ----------
  function stopDemo() {
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
    demo = null;
  }
  function startDemo() {
    stopDemo();
    const startedAt = Date.now();
    const opened = Array.from({ length: DOKDO_DOOR_TOTAL }, () => false);
    let passed = 0;
    demo = { startedAt, opened, passed };
    const base = () => normalizeDokdoState({
      course, source: 'demo', status: passed >= DOKDO_DOOR_TOTAL ? 'finished' : 'live',
      doorIdx: passed, opened: opened.slice(), startedAt,
      elapsedMs: Date.now() - startedAt, score: passed * DOKDO_POINTS_PER_DOOR, name: '🤖 AI 관전 봇',
    });
    view = publishDokdoState(base());
    lastPassed = view.passed;
    flash = { kind: '', until: 0 };
    render();
    demoTimer = setInterval(() => {
      if (disposed || !demo) return;
      const el = Date.now() - demo.startedAt;
      // 약 4초마다 문 하나씩 통과 (총 20초 완주)
      while (demo.passed < DOKDO_DOOR_TOTAL && el >= (demo.passed + 1) * 4000) {
        demo.opened[demo.passed] = true;
        demo.passed += 1;
        flash = { kind: 'pass', until: Date.now() + 2400 };
      }
      const s = normalizeDokdoState({
        course, source: 'demo', status: demo.passed >= DOKDO_DOOR_TOTAL ? 'finished' : 'live',
        doorIdx: demo.passed, opened: demo.opened.slice(), startedAt: demo.startedAt,
        elapsedMs: el, score: demo.passed * DOKDO_POINTS_PER_DOOR, name: '🤖 AI 관전 봇',
      });
      view = publishDokdoState(s);
      if (demo.passed > lastPassed) lastPassed = demo.passed;
      render();
      if (demo.passed >= DOKDO_DOOR_TOTAL) { clearInterval(demoTimer); demoTimer = null; }
    }, 500);
  }
  function resetBroadcast() {
    stopDemo();
    flash = { kind: '', until: 0 };
    view = publishDokdoState(idleDokdoState(course));
    lastPassed = 0;
    render();
  }

  // ---------- 코스 전환 ----------
  function switchCourse(next) {
    const c = normalizeCourse(next);
    if (c === course) return;
    stopDemo();
    course = c;
    flash = { kind: '', until: 0 };
    lastStateSig = '';
    view = readDokdoState(course) || idleDokdoState(course);
    lastPassed = view.passed;
    try { history.replaceState(null, '', `${location.pathname}${location.search}#/dokdo-broadcast?course=${course}`); } catch (_) {}
    render();
    renderQr(true);
  }

  // ---------- 이벤트 ----------
  $$('.db-course-btn').forEach((b) => b.addEventListener('click', () => switchCourse(b.dataset.course)));
  $('#db-demo').addEventListener('click', startDemo);
  $('#db-reset').addEventListener('click', resetBroadcast);

  // 전체 화면
  const fsBtn = $('#db-fs');
  const fsActive = () => !!document.fullscreenElement || $('#db').classList.contains('bd-faux-fs');
  const syncFsLabel = () => {
    const ko = fsActive() ? '⤢ 전체 화면 닫기' : '⛶ 전체 화면';
    const cur = t(ko);
    if (fsBtn.textContent !== cur) fsBtn.textContent = cur;
    fsBtn.setAttribute('aria-pressed', fsActive() ? 'true' : 'false');
  };
  async function toggleFs() {
    const db = $('#db');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (db.classList.contains('bd-faux-fs')) db.classList.remove('bd-faux-fs');
      else if (db.requestFullscreen) await db.requestFullscreen();
      else db.classList.add('bd-faux-fs');
    } catch (_) { db.classList.toggle('bd-faux-fs'); }
    syncFsLabel();
  }
  fsBtn.addEventListener('click', toggleFs);
  document.addEventListener('fullscreenchange', syncFsLabel);
  syncFsLabel();

  // ---------- 채널 구독 + 타이머 ----------
  const unsub = subscribeDokdoBroadcast((st) => applyState(st, { fromChannel: true }));
  const tick = setInterval(() => { if (!disposed) render(); }, 250);
  const offLang = onLangChange(() => { lastStateSig = ''; render(); syncFsLabel(); try { renderQr(true); } catch (_) {} });

  render();
  renderQr(true);

  app.setDebug && app.setDebug({
    dokdoBroadcast: () => ({
      course, view,
      live: isDokdoBroadcastLive(view, Date.now()) || !!(demo && view.status === 'live'),
      demoActive: !!demo,
      elapsedMs: liveElapsedMs(view, Date.now()),
      frame: (() => { const f = $('#bd-frame'); if (!f) return null; const r = f.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), ratio: +(r.width / Math.max(1, r.height)).toFixed(3) }; })(),
      qrRendered: !!($('#db-qr') && $('#db-qr').querySelector('svg')),
      watchUrl: watchUrl(),
    }),
    dokdoBroadcastActions: {
      startDemo, reset: resetBroadcast, switchCourse,
      tick: () => render(),
      simulatePass: (n = 1) => { // QA: 문을 한 번에 통과시켜 진행률·점수 반영 확인
        const opened = view.opened.slice();
        for (let i = 0; i < n && i < DOKDO_DOOR_TOTAL; i++) opened[i] = true;
        const passed = opened.filter(Boolean).length;
        view = publishDokdoState({ course, source: 'play', status: passed >= DOKDO_DOOR_TOTAL ? 'finished' : 'live', doorIdx: passed, opened, startedAt: view.startedAt || Date.now() - 1000, elapsedMs: 1000, score: passed * DOKDO_POINTS_PER_DOOR, name: view.name || '명예 탐험가' });
        lastPassed = passed; render();
      },
    },
  });

  return () => {
    disposed = true;
    stopDemo();
    clearInterval(tick);
    try { unsub(); } catch (_) {}
    try { offLang(); } catch (_) {}
    document.removeEventListener('fullscreenchange', syncFsLabel);
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
  };
}
