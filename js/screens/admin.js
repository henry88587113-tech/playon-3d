// PLAY ON 3D — 🔒 대표(성헌님) 전용 관리자 페이지 (#/admin)
// · 대표 계정(admin-guard.js 의 OWNER_EMAILS)으로 로그인했을 때만 대시보드를 그립니다.
//   로그아웃 상태 = 관리자 로그인 게이트, 다른 계정 = 접근 권한 없음 카드 (관리 데이터 0건 렌더).
// · ⚠️ 화면 잠금은 클라이언트 UI 보호이며, 실제 Firestore 데이터 보호는 Firestore 보안 규칙이 담당합니다.
// · 로그인 후: 실제 플레이 기록(이 기기 저장) + 데모 학생을 합쳐 핵심 지표 · 과목별 정답률 · 미션 상태 · 엑셀 다운로드를 제공
import { buildAdminStats, studentTotals, missionStatus, GOAL, onStoreChange, resetRecords, getCustomQuestions, getRentalByCode, getDokdoStats, seedDemoSessions, clearDemoSessions, demoSummary, getVenueActivity } from '../core/store.js?v=20261221-remkorea1';
import { DOKDO_COURSES, COURSE_MAP } from '../data/dokdo-global.js?v=20261221-remkorea1';
import { GAME_MAP } from '../data/games.js?v=20261221-remkorea1';
import { BUILTIN_QUESTIONS } from '../data/questions.js?v=20261221-remkorea1';
import { exportLearningReport } from '../core/excel.js?v=20261221-remkorea1';
import { downloadSampleXLSX, TYPE_LABEL } from '../core/question-bank.js?v=20261221-remkorea1';
import { buildRankings, rankingTableHtml } from '../core/ranking.js?v=20261221-remkorea1';
import { toast, esc, fmtTime, fmtDate } from '../core/ui.js?v=20261221-remkorea1';
import { isOwnerUser } from '../core/admin-guard.js?v=20261221-remkorea1';
import { getAuthUser, subscribeAuth, initAuth, signInEmail, signInGoogle, signOutAuth, authErrorMessage, preloadGoogleSdk } from '../core/auth.js?v=20261221-remkorea1';
import { applyI18n, mountLangSwitch } from '../core/i18n.js?v=20261221-remkorea1';
import { mountInstallButtons } from '../core/pwa.js?v=20261221-remkorea1';

const GAME_NAME = (id) => (GAME_MAP[id] ? `${GAME_MAP[id].emoji} ${GAME_MAP[id].name}` : id === 'dokdoQuiz' ? '🇰🇷 독도 골든벨' : id);

/** 대표 계정 확인 후에만 호출 — 기존 관리자 대시보드 전체를 그립니다 */
function mountDashboard(root, app, params = {}) {
  const rentalCode = params.rental ? String(params.rental).toUpperCase() : null;
  const rental = rentalCode ? getRentalByCode(rentalCode) : null;
  let includeDemo = rental ? false : params.demo !== '0';
  let tab = params.tab === 'dokdo' ? 'dokdo' : 'study';
  let openPid = null;
  let rankTab = 'total';
  let offStore = null;
  if (!rental) { try { seedDemoSessions(24); } catch (_) {} }
  let raf = 0;

  root.innerHTML = `
  <div class="admin notranslate" translate="no">
    <header class="admin-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <div class="admin-nav-title">📊 공간 대여자 관리자 페이지</div>
      <div class="admin-nav-links"><a href="#/create">＋ 방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a class="adm-home-link" id="adm-home-btn" href="#/">← 홈으로</a><button type="button" class="adm-logout-btn" id="adm-logout">로그아웃</button><span class="install-slot" data-install-slot></span>
        <span class="lang-slot" data-lang-slot></span></div>
    </header>

    <main class="admin-main">
      <section class="admin-hero">
        <div>
          <span class="adm-kicker">공간 대여자 전용 · 실시간 학습 현황</span>
          <h1>우리 반 학습 현황을 한눈에</h1>
          <p>방문 · 게임 참여/성공 · 과목별 정답률 · 유효 학습시간 · 미션 상태(초록/노랑/빨강)를 확인하고, 학습 결과를 엑셀로 내려받아요.</p>
        </div>
        <div class="adm-actions">
          <span class="demo-badge" title="실제 기록과 구분되는 샘플 데이터">샘플 데이터</span>
          <button type="button" class="btn btn-white" id="adm-demo-reset">샘플 초기화</button>
          <label class="adm-toggle"><input type="checkbox" id="adm-demo-toggle" ${includeDemo ? 'checked' : ''}> <span>데모 학생 포함</span></label>
          <button type="button" class="btn btn-excel" id="adm-excel">⬇ 학습 결과 엑셀(.xlsx) 다운로드</button>
          <button type="button" class="btn btn-white" id="adm-sample">⬇ 문제 샘플 양식</button>
        </div>
      </section>

      <section class="adm-demo-strip" id="adm-demo-strip"></section>

      <!-- 🏢 대여방 · 대여점별 활동 현황 (대시보드 맨 위) -->
      <section class="adm-venues" id="adm-venues"></section>

      <div class="adm-tabs">
        <button type="button" class="adm-tab" data-adm-tab="study">📚 일반 학습 현황</button>
        <button type="button" class="adm-tab" data-adm-tab="dokdo">🇰🇷 독도 글로벌 체험관</button>
      </div>

      <div id="adm-tab-study">
      <div class="adm-rental-banner" id="adm-rental-banner" hidden></div>
      <div class="adm-notice">
        ℹ️ <b>지금은 1차 독립 버전이에요.</b> 이 기기에 저장된 <b>실제 플레이 기록</b>과 예시 <b>데모 학생</b>이 함께 보여요. 30명 동시 접속·기관별 서버 저장은 다음 단계에서 연결할 예정이에요. 내가 방금 플레이한 기록도 바로 여기에 반영돼요!
      </div>

      <section class="kpi-grid" id="adm-kpis"></section>

      <div class="adm-cols">
        <section class="adm-card"><h3>📚 과목별 정답률</h3><div id="adm-subjects"></div></section>
        <section class="adm-card"><h3>🎮 게임별 참여 · 성공</h3><div id="adm-games"></div></section>
      </div>

      <section class="adm-card">
        <div class="adm-card-head">
          <h3>👩‍🎓 학생별 학습 이력</h3>
          <span class="hint">이름을 누르면 게임 · 문제 풀이 상세 이력이 열려요 · <span class="dot dot-green"></span>완료 <span class="dot dot-yellow"></span>진행 중 <span class="dot dot-red"></span>미참여/미완료</span>
        </div>
        <div class="table-scroll"><table class="adm-table" id="adm-students"></table></div>
        <div id="adm-detail" class="adm-detail" hidden></div>
      </section>

      <section class="adm-card">
        <div class="adm-card-head"><h3>🏆 랭킹 (게임 · 학습 · 종합)</h3></div>
        <div class="rank-tabs" id="adm-rank-tabs">
          <button type="button" class="rank-tab" data-rank-tab="game">🎮 게임 랭킹</button>
          <button type="button" class="rank-tab" data-rank-tab="learn">🧠 학습 랭킹</button>
          <button type="button" class="rank-tab on" data-rank-tab="total">⭐ 종합 랭킹</button>
        </div>
        <div id="adm-rank-body" class="rank-body"></div>
      </section>

      <section class="adm-card">
        <div class="adm-card-head"><h3>🕒 최근 실제 플레이 기록</h3><span class="hint">이 기기에서 방금 플레이한 기록이 즉시 나타나요</span></div>
        <div id="adm-recent"></div>
      </section>

      <footer class="admin-foot">
        <button type="button" class="btn-mini" id="adm-reset">🧹 이 기기의 실제 기록 초기화</button>
        <span>문제은행: 기본 ${BUILTIN_QUESTIONS.length}문항 + 내 문제 ${getCustomQuestions().length}문항 · PLAY ON 3D 1차 버전</span>
      </footer>
      </div><!-- /adm-tab-study -->

      <div id="adm-tab-dokdo" hidden>
        <div class="adm-notice dg-adm-notice">🇰🇷 <b>독도 글로벌 체험관 (의왕시 × 의왕시 독도사랑회)</b> 전용 통계예요. 3개 출발 코스(인천공항 · 제주 · 부산) 진행, 국가별 참여, 독도 도착·행사장 집결·인증서 발급 기록이 실제 플레이와 동시에 반영되며, 엑셀(.xlsx)에도 함께 담겨요.</div>
        <section class="kpi-grid" id="dg-adm-kpis"></section>
        <div class="adm-cols">
          <section class="adm-card"><h3>🛫 출발 코스별 진행 현황</h3><div id="dg-adm-courses"></div></section>
          <section class="adm-card"><h3>🌍 국가별 참여 현황</h3><div id="dg-adm-countries"></div></section>
        </div>
        <section class="adm-card">
          <div class="adm-card-head"><h3>🧑‍🤝‍🧑 체험관 참가자 현황</h3><span class="hint">실제 플레이 기록 + 데모 참가자 · 미션 완료 → 독도 도착 → 행사장 집결 → 인증서</span></div>
          <div class="table-scroll"><table class="adm-table" id="dg-adm-players"></table></div>
        </section>
      </div>
    </main>
  </div>`;

  root.querySelector('.adm-notice').innerHTML = root.querySelector('.adm-notice').innerHTML.replace('{DEMO_N}', String(buildAdminStats({ includeDemo: true }).demo.length));

  const $ = (s) => root.querySelector(s);

  // 헤더 [로그아웃] — 로그아웃하면 바깥 mountAdmin 의 인증 구독이 관리자 게이트로 바꿔 줍니다.
  const admLogoutBtn = $('#adm-logout');
  if (admLogoutBtn) admLogoutBtn.addEventListener('click', async () => {
    if (admLogoutBtn.disabled) return;
    admLogoutBtn.disabled = true;
    try { await signOutAuth(); toast('로그아웃했어요.', 'ok'); } catch (_) { admLogoutBtn.disabled = false; }
  });

  function computeKpis(stats) {
    let online = 0; let visits = 0; let plays = 0; let succ = 0; let solved = 0; let correct = 0; let learnMs = 0;
    let green = 0; let yellow = 0; let red = 0;
    const now = Date.now();
    stats.students.forEach((s) => {
      const t = studentTotals(s);
      const isOnline = s.demo ? !!s.online : (s.lastTs && now - s.lastTs < 5 * 60000);
      if (isOnline) online += 1;
      visits += s.visits || 0; plays += t.gamePlays; succ += t.gameSuccess; solved += t.solved; correct += t.correct; learnMs += t.learningMs;
      const st = missionStatus(s);
      if (st === 'green') green += 1; else if (st === 'yellow') yellow += 1; else red += 1;
    });
    return { total: stats.students.length, online, offline: stats.students.length - online, visits, plays, succ, solved, correct, wrong: solved - correct, acc: solved ? Math.round((correct / solved) * 100) : 0, learnMs, green, yellow, red, realCount: stats.real.length, demoCount: stats.demo.length };
  }

  function kpiCard(icon, label, value, sub, cls = '') {
    return `<div class="kpi-card ${cls}"><div class="kpi-icon">${icon}</div><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  }

  function renderDokdo() {
    const st = getDokdoStats({ includeDemo });
    const t = st.totals;
    const acc = t.asked ? Math.round((t.correct / t.asked) * 100) : 0;
    $('#dg-adm-kpis').innerHTML = [
      kpiCard('🟢', '실시간 방문자', `${t.online}명`, '최근 10분 내 활동한 참가자'),
      kpiCard('🧑‍🤝‍🧑', '체험관 참가자 (회원)', `${t.participants}명`, `실제 ${t.real}명 · 데모 ${t.demo}명`),
      kpiCard('🏝️', '미션 완료', `${t.missionsDone}건`, `문제 정답률 ${acc}% (${t.correct}/${t.asked})`),
      kpiCard('🇰🇷', '독도 도착 인원', `${t.arrived}명`, '3개 코스 → 울릉도 → 독도'),
      kpiCard('🎉', '행사장 집결 인원', `${t.venue}명`, '독도 최종 행사장 입장'),
      kpiCard('🏅', '인증서 발급', `${t.cert}명`, '명예 방문 인증서'),
    ].join('');
    $('#dg-adm-courses').innerHTML = st.byCourse.map((c) => {
      const rows = [
        ['출발', c.started, '#4f7cff'], ['진행 중', c.inProgress, '#ffa62b'], ['울릉도 완주', c.completed, '#1fb573'], ['독도 도착', c.arrived, '#e8483c'], ['행사장 집결', c.venue, '#0e8f7a'],
      ];
      const max = Math.max(1, c.started);
      return `<div class="crs-row" style="--cc:${c.color}">
        <div class="crs-head"><span class="crs-badge">${c.emoji} ${c.id}코스 · ${esc(c.name)} 출발</span><b>${c.started}명 출발</b></div>
        ${rows.map(([lb, v, col]) => `<div class="crs-bar-row"><span>${lb}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((v / max) * 100)}%;background:${col}"></div></div><b>${v}명</b></div>`).join('')}
      </div>`;
    }).join('');
    const maxC = Math.max(1, ...st.byCountry.map((c) => c.count));
    $('#dg-adm-countries').innerHTML = st.byCountry.length ? st.byCountry.map((c) => `<div class="bar-row"><span class="bar-label">${c.flag} ${esc(c.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.count / maxC) * 100)}%"></div></div><span class="bar-val">${c.count}명</span></div>`).join('') : '<div class="empty-note">아직 참가 기록이 없어요.</div>';
    const head = `<thead><tr><th>참가자</th><th>구분</th><th>국가</th><th>출발 코스</th><th>미션 진행</th><th>문제 정답률</th><th>독도 도착</th><th>행사장 집결</th><th>인증서</th><th>최근 활동</th></tr></thead>`;
    const rows = st.players.slice().sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0)).map((p) => {
      const c = COURSE_MAP[p.course];
      const ct = st.byCountry.find((x) => x.code === (p.country || 'ETC')) || { flag: '🌍', name: p.country || '-' };
      return `<tr class="${p.demo ? '' : 'is-real'}">
        <td class="stu-name"><b>${esc(p.name || '이름 없음')}</b> ${p.online ? '<span class="dot dot-green"></span>' : ''}</td>
        <td>${p.demo ? '<span class="mini-tag">데모</span>' : '<span class="mini-tag me">실제 기록</span>'}</td>
        <td>${ct.flag} ${esc(ct.name)}</td>
        <td>${c ? c.emoji + ' ' + c.id + '코스 · ' + esc(c.short) : '-'}</td>
        <td><div class="mini-prog"><div class="mini-prog-fill" style="width:${p.progress}%"></div></div> ${p.doneMissions}/${p.totalMissions}</td>
        <td>${p.acc == null ? '-' : '<b>' + p.acc + '%</b>'}</td>
        <td>${p.arrived ? '✅ 도착' : '—'}</td>
        <td>${p.venue ? '✅ 집결' : '—'}</td>
        <td>${p.cert ? '🏅 ' + esc(p.cert.no) : '—'}</td>
        <td>${p.lastTs ? fmtDate(p.lastTs) : '-'}</td>
      </tr>`;
    }).join('');
    $('#dg-adm-players').innerHTML = head + `<tbody>${rows}</tbody>`;
  }

  function renderVenues() {
    const box = $('#adm-venues');
    if (!box) return;
    const va = getVenueActivity({ includeDemo });
    const t = va.totals;
    const rows = va.venues.slice().sort((a, b) => (b.sessions - a.sessions) || (b.plays - a.plays) || (b.participants - a.participants));
    const maxS = Math.max(1, ...rows.map((r) => r.sessions));
    const kpi = [
      ['🏢', '총 대여방 수', `${t.rooms}곳`, `라이브 ${t.liveVenues}곳 + 새로 만든 방 ${t.userRooms}곳`],
      ['🟢', '활성 대여점 수', `${t.activeVenues}곳`, '활동(세션)이 1건 이상인 대여점'],
      ['🎯', '총 활동(세션) 수', `${t.sessions}건`, includeDemo ? `실제 ${va.sources.realSessions}건 + 샘플 ${va.sources.demoSessions}건` : `실제 기록 ${va.sources.realSessions}건만`],
      ['🧑‍🤝‍🧑', '총 참여 인원', `${t.participants}명`, includeDemo ? '실제 + 샘플 참가자 합계' : '실제 참가자 기준'],
    ].map(([icon, label, val, sub]) => `<div class="adm-vkpi"><span class="adm-vkpi-icon">${icon}</span><span class="adm-vkpi-label">${label}</span><b class="adm-vkpi-val">${val}</b><small class="adm-vkpi-sub">${sub}</small></div>`).join('');

    const trs = rows.map((v) => {
      const badge = v.live ? '<span class="mini-tag">라이브</span>' : v.created ? '<span class="mini-tag me">새로 만든 방</span>' : '<span class="mini-tag">기타 체험 방</span>';
      const pct = Math.round((v.sessions / maxS) * 100);
      const pctLabel = v.sessions ? `${Math.round((v.sessions / Math.max(1, t.sessions)) * 100)}%` : '-';
      return `<tr data-venue="${esc(v.id)}">
        <td class="stu-name"><b>${v.emoji} ${esc(v.name)}</b> ${badge}${v.demo ? ' <span class="mini-tag">샘플 포함</span>' : ''}<br><small class="adm-vsub">${esc(v.org || '')}</small></td>
        <td><b>${v.participants}</b><span>명</span></td>
        <td><b>${v.plays}</b><span>회</span></td>
        <td><span>평균</span> <b>${fmtTime(v.avgMs)}</b> <small>/ <span>총</span> <span>${fmtTime(v.activeMs)}</span></small></td>
        <td>${v.acc == null ? '-' : `<b>${v.acc}%</b> <small>(${v.correct}/${v.answers})</small>`}</td>
        <td>${v.lastTs ? fmtDate(v.lastTs) : '활동 없음'}</td>
        <td><div class="adm-vbar"><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div><span class="bar-val"><span>${v.sessions}건</span> <small>(${pctLabel})</small></span></div></td>
      </tr>`;
    }).join('');

    box.innerHTML = `
      <div class="adm-venues-head">
        <div><h3>🏢 대여방 · 대여점별 활동 현황</h3><p>어느 대여점에서 활동이 얼마나 일어나는지 한눈에 비교해요.</p></div>
        <span class="adm-venues-chip">${includeDemo ? '📊 실제 기록 + 샘플 데이터' : '📊 실제 기록만'}</span>
      </div>
      <div class="adm-vkpi-grid">${kpi}</div>
      <div class="table-scroll"><table class="adm-table adm-venue-table">
        <thead><tr><th>대여점 / 대여방</th><th>참여 인원</th><th>플레이 수</th><th>활동 시간 (평균 / 총)</th><th>정답률</th><th>최근 활동</th><th>활동 비교</th></tr></thead>
        <tbody>${trs}</tbody>
      </table></div>
      <p class="adm-venues-note">ℹ️ 지금은 서버 연결 전 단계라, <b>이 기기에 저장된 대여방·플레이 기록</b>과 <b>샘플(데모) 세션</b>을 기준으로 집계해요. 모든 기기의 실제 활동이 자동으로 합쳐지는 실시간 연동은 다음 단계에서 켜져요.</p>`;
    root.dataset.venues = JSON.stringify({ totals: t, rows: rows.map((v) => ({ id: v.id, name: v.name, participants: v.participants, plays: v.plays, sessions: v.sessions, avgMs: v.avgMs, activeMs: v.activeMs, acc: v.acc, live: v.live, created: v.created })) });
  }

  function render() {
    $('#adm-tab-study').hidden = tab !== 'study';
    $('#adm-tab-dokdo').hidden = tab !== 'dokdo';
    root.querySelectorAll('.adm-tab').forEach((b) => b.classList.toggle('on', b.dataset.admTab === tab));
    renderVenues();
    if (tab === 'dokdo') renderDokdo();
    const stats = buildAdminStats({ includeDemo, code: rentalCode });
    const k = computeKpis(stats);
    const rb = $('#adm-rental-banner');
    if (rb) {
      if (rental) {
        rb.hidden = false;
        rb.style.setProperty('--rt', rental.theme || '#4f7cff');
        rb.innerHTML = `<span class="arb-emoji">${esc(rental.emoji)}</span><div class="arb-txt"><b>${esc(rental.name)}</b><small>${esc(rental.org)} · 입장코드 ${esc(rental.code)} — 이 대여 공간에서 플레이한 실제 기록만 집계했어요</small></div><div class="arb-actions"><a class="btn-mini" href="#/room/${esc(rental.code)}">🚀 공간 입장</a><a class="btn-mini" href="#/rentals">🏢 대여 공간 목록</a><button type="button" class="btn-mini" id="arb-all">전체 통계 보기</button></div>`;
        const allBtn = document.getElementById('arb-all');
        if (allBtn) allBtn.addEventListener('click', () => { location.hash = '#/admin'; });
      } else rb.hidden = true;
    }

    $('#adm-kpis').innerHTML = [
      kpiCard('👩‍🎓', '전체 학생 수', `${k.total}명`, `실제 기록 ${k.realCount}명 · 데모 ${k.demoCount}명`),
      kpiCard('🟢', '접속 / 미접속', `${k.online}명 / ${k.offline}명`, '지금 접속 중인 학생'),
      kpiCard('🚪', '누적 방문', `${k.visits}회`, '입장 기록 합계'),
      kpiCard('🎮', '게임 참여 / 성공', `${k.plays}회 / ${k.succ}회`, `성공률 ${k.plays ? Math.round((k.succ / k.plays) * 100) : 0}%`),
      kpiCard('🧠', '누적 문제 풀이', `${k.solved}문제`, `정답 ${k.correct} · 오답 ${k.wrong}`),
      kpiCard('📈', '전체 정답률', `${k.acc}%`, '정답 ÷ 전체 문제 풀이'),
      kpiCard('⏱', '유효 학습시간', fmtTime(k.learnMs), '게임·문제 풀이 활동 시간'),
      kpiCard('✅', '미션 완료 (초록)', `${k.green}명`, `목표: ${GOAL.solved}문제 · 정답률 ${GOAL.accuracy}%`, 'kpi-green'),
      kpiCard('🟡', '진행 중 (노랑)', `${k.yellow}명`, '학습 진행 중', 'kpi-yellow'),
      kpiCard('🔴', '미참여 / 미완료 (빨강)', `${k.red}명`, '접속 기록 없음 또는 0문제', 'kpi-red'),
    ].join('');

    // 과목별 정답률
    const subj = {};
    stats.students.forEach((s) => Object.entries(s.subjects || {}).forEach(([name, [n, c]]) => {
      if (!subj[name]) subj[name] = [0, 0];
      subj[name][0] += n; subj[name][1] += c;
    }));
    const subjEntries = Object.entries(subj).sort((a, b) => b[1][0] - a[1][0]);
    $('#adm-subjects').innerHTML = subjEntries.length ? subjEntries.map(([name, [n, c]]) => {
      const a = n ? Math.round((c / n) * 100) : 0;
      return `<div class="bar-row"><span class="bar-label">${esc(name)}</span><div class="bar-track"><div class="bar-fill" style="width:${a}%"></div></div><span class="bar-val">${a}% <small>(${c}/${n})</small></span></div>`;
    }).join('') : '<div class="empty-note">아직 문제 풀이 기록이 없어요.</div>';

    // 게임별
    const games = {};
    stats.students.forEach((s) => Object.entries(s.games || {}).forEach(([id, [n, c]]) => {
      if (!games[id]) games[id] = [0, 0];
      games[id][0] += n; games[id][1] += c;
    }));
    const gameEntries = Object.entries(games).sort((a, b) => b[1][0] - a[1][0]);
    $('#adm-games').innerHTML = gameEntries.length ? gameEntries.map(([id, [n, c]]) => {
      const a = n ? Math.round((c / n) * 100) : 0;
      return `<div class="bar-row"><span class="bar-label game-label">${GAME_NAME(id)}</span><div class="bar-track bar-game"><div class="bar-fill" style="width:${a}%"></div></div><span class="bar-val">${n}회 참여 · ${c}회 성공 <small>(${a}%)</small></span></div>`;
    }).join('') : '<div class="empty-note">아직 게임 기록이 없어요.</div>';

    // 학생별 표
    const subjOf = (s, names) => names.reduce((acc, nm) => { const v = (s.subjects || {})[nm]; return v ? acc + v[0] : acc; }, 0);
    const head = `<thead><tr><th>학생</th><th>방문</th><th>게임 참여/성공</th><th>한국어</th><th>영어</th><th>한국 상식</th><th>역사·문화</th><th>기타</th><th>총 문제</th><th>정답률</th><th>학습시간</th><th>상태</th></tr></thead>`;
    const rows = stats.students.map((s) => {
      const t = studentTotals(s);
      const st = missionStatus(s);
      const stLabel = st === 'green' ? '완료' : st === 'yellow' ? '진행 중' : '미참여/미완료';
      const isOpen = openPid === s.pid;
      return `<tr class="stu-row ${s.demo ? '' : 'is-real'} ${isOpen ? 'open' : ''}" data-pid="${esc(s.pid)}">
        <td class="stu-name"><b>${esc(s.name)}</b> ${s.demo ? '<span class="mini-tag">데모</span>' : '<span class="mini-tag me">실제 기록</span>'}</td>
        <td>${s.visits || 0}회</td>
        <td>${t.gamePlays} / ${t.gameSuccess}</td>
        <td>${subjOf(s, ['한국어'])}</td>
        <td>${subjOf(s, ['영어'])}</td>
        <td>${subjOf(s, ['한국 상식'])}</td>
        <td>${subjOf(s, ['한국 역사', '한국 문화'])}</td>
        <td>${subjOf(s, ['세계 상식', '과학·수학', '내 문제', '기타'])}</td>
        <td><b>${t.solved}</b></td>
        <td>${t.accuracy == null ? '-' : `<b>${t.accuracy}%</b>`}</td>
        <td>${fmtTime(t.learningMs)}</td>
        <td><span class="status-badge status-${st}"><span class="dot dot-${st}"></span><span>${stLabel}</span></span></td>
      </tr>`;
    }).join('');
    $('#adm-students').innerHTML = head + `<tbody>${rows}</tbody>`;
    root.querySelectorAll('.stu-row').forEach((tr) => tr.addEventListener('click', () => {
      const pid = tr.dataset.pid;
      openPid = openPid === pid ? null : pid;
      render();
    }));

    // 상세
    const detailEl = $('#adm-detail');
    const sel = stats.students.find((s) => s.pid === openPid);
    if (sel) {
      detailEl.hidden = false;
      const st = missionStatus(sel);
      let inner = `<div class="detail-head"><h4>${esc(sel.name)} 상세 이력 ${sel.demo ? '<span class="mini-tag">데모 학생</span>' : '<span class="mini-tag me">실제 기록</span>'}</h4><span class="status-badge status-${st}"><span class="dot dot-${st}"></span>${st === 'green' ? '목표 완료' : st === 'yellow' ? '학습 진행 중' : '미참여/미완료'}</span></div>`;
      if (sel.demo) {
        inner += `<p class="detail-note">데모 학생 예시 데이터예요. 실제로 플레이하면 <b>실제 기록</b> 학생 줄에 게임·문제 풀이·오답 이력이 모두 쌓여요.</p>`;
        inner += `<div class="detail-grid">${Object.entries(sel.subjects || {}).map(([nm, [n, c]]) => `<div class="detail-box"><span>${esc(nm)}</span><b>${c} / ${n}</b><small>정답률 ${Math.round((c / n) * 100)}%</small></div>`).join('')}</div>`;
      } else {
        const games = sel.gameLog.slice().reverse();
        const wrongs = sel.answers.filter((a) => !a.correct).slice().reverse();
        inner += `<div class="detail-grid">
          <div class="detail-box"><span>방문</span><b>${sel.visits}회</b><small>최근 ${sel.lastTs ? fmtDate(sel.lastTs) : '-'}</small></div>
          <div class="detail-box"><span>게임 참여 / 성공</span><b>${studentTotals(sel).gamePlays} / ${studentTotals(sel).gameSuccess}</b></div>
          <div class="detail-box"><span>문제 풀이</span><b>${studentTotals(sel).solved}</b><small>정답률 ${studentTotals(sel).accuracy ?? 0}%</small></div>
          <div class="detail-box"><span>유효 학습시간</span><b>${fmtTime(studentTotals(sel).learningMs)}</b></div>
        </div>`;
        inner += `<h5>🎮 게임 기록 (${games.length})</h5>`;
        inner += games.length ? `<ul class="detail-list">${games.slice(0, 12).map((g) => `<li><span>${fmtDate(g.ts)}</span> ${GAME_NAME(g.gameId)} ${g.success ? '✅ 성공' : '💪 도전'} <b>${g.gameScore || 0}점</b> ${g.rank ? `· ${g.rank}위` : ''} <small>${((g.timeMs || 0) / 1000).toFixed(1)}초</small></li>`).join('')}</ul>` : '<div class="empty-note">게임 기록이 없어요.</div>';
        inner += `<h5>🧠 문제 풀이 이력 (${sel.answers.length})</h5>`;
        inner += sel.answers.length ? `<ul class="detail-list">${sel.answers.slice().reverse().slice(0, 15).map((a) => `<li class="${a.correct ? 'ok' : 'no'}"><span>${fmtDate(a.ts)}</span> [${esc(a.subject)}] ${esc(a.q)} — 내 답 <b>${esc(a.given)}</b> ${a.correct ? '✅' : `❌ (정답: ${esc(a.expected)})`}</li>`).join('')}</ul>` : '<div class="empty-note">문제 풀이 기록이 없어요.</div>';
        inner += `<h5>📕 오답 노트 (${wrongs.length})</h5>`;
        inner += wrongs.length ? `<ul class="detail-list">${wrongs.slice(0, 12).map((a) => `<li class="no"><span>${fmtDate(a.ts)}</span> ${esc(a.q)} <small>정답: ${esc(a.expected)}</small>${a.explain ? `<small> — ${esc(a.explain)}</small>` : ''}</li>`).join('')}</ul>` : '<div class="empty-note">틀린 문제가 없어요! 👏</div>';
      }
      detailEl.innerHTML = inner;
    } else { detailEl.hidden = true; detailEl.innerHTML = ''; }

    // 랭킹
    const rankings = buildRankings({ includeDemo });
    $('#adm-rank-body').innerHTML = rankingTableHtml(rankings[rankTab], rankTab);
    root.querySelectorAll('#adm-rank-tabs .rank-tab').forEach((b) => b.classList.toggle('on', b.dataset.rankTab === rankTab));

    // 최근 실제 기록
    const rec = stats.records;
    const ev = [];
    rec.visits.forEach((v) => ev.push({ ts: v.ts, html: `🚪 <b>${esc(v.name)}</b>님이 방 <span class="mono">#${esc(v.code)}</span>에 입장했어요` }));
    rec.games.forEach((g) => ev.push({ ts: g.ts, html: `🎮 <b>${esc(g.name)}</b> · ${GAME_NAME(g.gameId)} ${g.success ? '✅ 성공' : '💪 도전'} <b>${g.gameScore || 0}점</b>${g.rank ? ` · ${g.rank}위` : ''} · ${((g.timeMs || 0) / 1000).toFixed(1)}초` }));
    rec.answers.forEach((a) => ev.push({ ts: a.ts, html: `${a.correct ? '✅' : '❌'} <b>${esc(a.name)}</b> · [${esc(a.subject)}] ${esc(a.q.slice(0, 38))}${a.q.length > 38 ? '…' : ''} — <small>${esc(a.given)}</small>` }));
    rec.sessions.forEach((x) => ev.push({ ts: x.ts, html: `⏱ <b>${esc(x.name)}</b> · <span>${GAME_NAME(x.gameId)}</span> <span>유효 학습시간</span> <b>${fmtTime(x.activeMs)}</b> · <span>문제</span> ${x.correctCount}/${x.quizCount}` }));
    ev.sort((a, b) => b.ts - a.ts);
    $('#adm-recent').innerHTML = ev.length ? `<ul class="recent-list">${ev.slice(0, 18).map((x) => `<li><span class="recent-time">${fmtDate(x.ts)}</span><span>${x.html}</span></li>`).join('')}</ul>` : '<div class="empty-note">아직 실제 플레이 기록이 없어요. 방에 들어가 게임을 한 판 해 보세요 — 여기에 바로 나타나요!</div>';

    root.dataset.kpi = JSON.stringify({ total: k.total, online: k.online, visits: k.visits, plays: k.plays, succ: k.succ, solved: k.solved, acc: k.acc, learnMs: k.learnMs, green: k.green, yellow: k.yellow, red: k.red, real: k.realCount });
  }

  $('#adm-demo-toggle').addEventListener('change', (e) => { includeDemo = e.target.checked; openPid = null; render(); });
  root.querySelectorAll('.adm-tab').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.admTab; render(); window.scrollTo(0, 0); }));
  $('#adm-excel').addEventListener('click', async () => {
    try {
      const res = await exportLearningReport({ includeDemo, code: rentalCode, title: rental ? `${rental.org} · ${rental.name}` : null });
      window.__lastExcel = res.filename;
      toast(`엑셀 파일을 저장했어요: ${res.filename}`, 'ok', 3200);
    } catch (e) {
      console.error(e);
      toast('엑셀 저장에 실패했어요: ' + e.message, 'err');
    }
  });
  $('#adm-sample').addEventListener('click', async () => { await downloadSampleXLSX(); toast('문제 샘플 양식(.xlsx)을 저장했어요', 'ok'); });
  root.querySelectorAll('#adm-rank-tabs .rank-tab').forEach((b) => b.addEventListener('click', () => { rankTab = b.dataset.rankTab; render(); }));
  $('#adm-reset').addEventListener('click', () => {
    resetRecords();
    openPid = null;
    toast('이 기기의 실제 기록을 초기화했어요', 'ok');
    render();
  });

  render();
  offStore = onStoreChange(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); });
  app.setDebug({ admin: () => ({ includeDemo, tab, kpi: JSON.parse(root.dataset.kpi || '{}'), venues: JSON.parse(root.dataset.venues || '{}') }) });
  // 샘플 데이터 요약(국가·코스·평균 플레이·정답률) + 초기화
  function renderDemoStrip() {
    const box = document.getElementById('adm-demo-strip');
    if (!box) return;
    const d = demoSummary();
    if (!d.count) { box.innerHTML = ''; return; }
    const flag = { KR: '🇰🇷', US: '🇺🇸', JP: '🇯🇵', CN: '🇨🇳', VN: '🇻🇳', ID: '🇮🇩', ES: '🇪🇸' };
    const courseName = { A: '인천공항 코스', B: '제주 코스', C: '부산 코스' };
    const chips = Object.entries(d.byCountry).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="adm-demo-chip">${flag[k] || k} ${k} <b>${v}</b></span>`).join('');
    const courses = Object.entries(d.byCourse).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="adm-demo-chip"><span>${courseName[k] || k}</span> <b>${v}</b></span>`).join('');
    box.innerHTML = `<div class="adm-demo-head"><b>샘플 데이터</b><span>실제 참가 기록과 섞이지 않는 데모예요 · ${d.people}명 · 세션 ${d.count}건</span></div>
      <div class="adm-demo-kpis"><div><b>${d.people}명</b><span>참가자</span></div><div><b>${d.avgMin}분</b><span>평균 플레이</span></div><div><b>${d.accuracy}%</b><span>정답률</span></div><div><b>${d.count}건</b><span>세션</span></div></div>
      <div class="adm-demo-chips"><span class="adm-demo-label">국가</span>${chips}</div>
      <div class="adm-demo-chips"><span class="adm-demo-label">코스</span>${courses}</div>`;
  }
  renderDemoStrip();
  document.getElementById('adm-demo-reset')?.addEventListener('click', () => {
    clearDemoSessions(); seedDemoSessions(24);
    toast('샘플 데이터를 다시 채웠어요', 'ok');
    renderDemoStrip();
  });
  return () => { if (offStore) offStore(); cancelAnimationFrame(raf); };
}

/* =====================================================================
   🔒 대표(성헌님) 전용 잠금 게이트 — #/admin 진입점
   · 로그아웃: 관리자 로그인 게이트만 표시 (관리 데이터·표·엑셀 버튼 0건)
   · 대표가 아닌 계정: 접근 권한 없음 카드만 표시 (관리 데이터 0건)
   · 대표 계정: mountDashboard() 로 기존 관리자 대시보드 전체 표시
   ===================================================================== */
export function mountAdmin(root, app, params = {}) {
  let offAuth = null;
  let dashCleanup = null;
  let viewKey = '';
  let disposed = false;

  function clearDashboard() {
    if (dashCleanup) { try { dashCleanup(); } catch (_) {} dashCleanup = null; }
  }

  function renderShell(html) {
    root.innerHTML = html;
    try { mountLangSwitch(root); mountInstallButtons(root); applyI18n(root); } catch (_) {}
  }

  function gateHeader() {
    return `
    <header class="admin-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <div class="admin-nav-title">🔒 관리자 전용</div>
      <div class="admin-nav-links">
        <a class="adm-home-link" href="#/">← 홈으로</a>
        <span class="install-slot" data-install-slot></span>
        <span class="lang-slot" data-lang-slot></span>
      </div>
    </header>`;
  }

  // ---------- 1) 로그아웃 상태: 관리자 로그인 게이트 ----------
  function showGate() {
    renderShell(`
  <div class="admin admin-gate-page notranslate" translate="no" data-admin-gate="signed-out">
    ${gateHeader()}
    <main class="adm-gate-wrap">
      <section class="adm-gate" aria-labelledby="adm-gate-title">
        <div class="adm-gate-ico" aria-hidden="true">🔒</div>
        <h1 id="adm-gate-title">관리자 전용 페이지</h1>
        <p class="adm-gate-desc">관리자 전용 페이지입니다. 대표 계정으로 로그인하세요.</p>
        <button type="button" class="btn qk-google" id="adm-g-google"><span class="qk-g" data-i18n-skip="1">G</span><span>Google로 계속하기</span></button>
        <div class="qk-or"><span>또는 이메일로</span></div>
        <label class="qk-field"><span>이메일</span><input type="email" id="adm-g-email" class="tn-input" placeholder="name@example.com" autocomplete="email" inputmode="email"></label>
        <label class="qk-field"><span>비밀번호 (6자 이상)</span><input type="password" id="adm-g-pw" class="tn-input" placeholder="비밀번호" autocomplete="current-password"></label>
        <p class="qk-err" id="adm-g-err" hidden></p>
        <div class="qk-login-actions">
          <button type="button" class="btn btn-hero" id="adm-g-login">로그인</button>
          <a class="btn btn-white" href="#/">🏠 홈으로 돌아가기</a>
        </div>
        <p class="qk-login-note">대표 계정(성헌님)만 이용할 수 있어요. 로그인하면 관리자 화면이 열려요.</p>
      </section>
    </main>
  </div>`);

    const errEl = root.querySelector('#adm-g-err');
    const setErr = (m) => {
      if (!errEl) return;
      if (m) { errEl.textContent = m; errEl.hidden = false; try { applyI18n(errEl); } catch (_) {} }
      else { errEl.textContent = ''; errEl.hidden = true; }
    };
    const btn = root.querySelector('#adm-g-login');
    const doEmail = async () => {
      if (!btn || btn.disabled) return;
      const email = root.querySelector('#adm-g-email').value.trim();
      const pw = root.querySelector('#adm-g-pw').value;
      setErr('');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr(authErrorMessage({ code: 'INVALID_EMAIL' })); return; }
      if (pw.length < 6) { setErr(authErrorMessage({ code: 'WEAK_PASSWORD' })); return; }
      btn.disabled = true; btn.textContent = '로그인 중...'; try { applyI18n(btn); } catch (_) {}
      try {
        await signInEmail(email, pw);
        const pwEl = root.querySelector('#adm-g-pw');
        if (pwEl) pwEl.value = '';
      } catch (e) {
        setErr(authErrorMessage(e));
      } finally {
        btn.disabled = false; btn.textContent = '로그인'; try { applyI18n(btn); } catch (_) {}
      }
    };
    if (btn) btn.addEventListener('click', doEmail);
    ['#adm-g-email', '#adm-g-pw'].forEach((sel) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doEmail(); } });
    });
    const gbtn = root.querySelector('#adm-g-google');
    if (gbtn) gbtn.addEventListener('click', async () => {
      if (gbtn.disabled) return;
      gbtn.disabled = true; setErr('');
      try {
        const res = await signInGoogle();
        if (res && res.redirecting) toast('Google 로그인 화면으로 이동해요...', 'ok');
      } catch (e) {
        setErr(authErrorMessage(e));
      } finally {
        gbtn.disabled = false;
      }
    });
    try { preloadGoogleSdk(); } catch (_) {}
    app.setDebug({ admin: () => ({ locked: true, reason: 'signed-out' }) });
  }

  // ---------- 2) 대표가 아닌 계정: 접근 권한 없음 ----------
  function showDenied(user) {
    renderShell(`
  <div class="admin admin-gate-page notranslate" translate="no" data-admin-gate="denied">
    ${gateHeader()}
    <main class="adm-gate-wrap">
      <section class="adm-gate adm-gate-denied" aria-labelledby="adm-gate-title">
        <div class="adm-gate-ico" aria-hidden="true">🚫</div>
        <h1 id="adm-gate-title">접근 권한이 없습니다 (관리자 전용)</h1>
        <p class="adm-gate-desc">이 계정으로는 관리자 페이지에 들어갈 수 없어요. 대표 계정으로 로그인하세요.</p>
        <p class="adm-gate-who" data-i18n-skip="1">${esc((user && (user.email || user.displayName)) || '')}</p>
        <div class="qk-login-actions">
          <button type="button" class="btn btn-hero" id="adm-d-logout">로그아웃</button>
          <a class="btn btn-white" href="#/">🏠 홈으로 돌아가기</a>
        </div>
      </section>
    </main>
  </div>`);
    const lb = root.querySelector('#adm-d-logout');
    if (lb) lb.addEventListener('click', async () => {
      if (lb.disabled) return;
      lb.disabled = true;
      try { await signOutAuth(); toast('로그아웃했어요.', 'ok'); }
      catch (_) { lb.disabled = false; }
    });
    app.setDebug({ admin: () => ({ locked: true, reason: 'not-owner', email: (user && user.email) || '' }) });
  }

  // ---------- 3) 인증 상태에 따른 화면 전환 ----------
  function evaluate(user) {
    if (disposed) return;
    const owner = isOwnerUser(user);
    const key = owner ? 'owner' : (user ? 'denied' : 'signed-out');
    if (key === viewKey) return;
    viewKey = key;
    clearDashboard();
    delete root.dataset.kpi;
    delete root.dataset.venues;
    if (key === 'owner') {
      dashCleanup = mountDashboard(root, app, params);
    } else if (key === 'denied') {
      showDenied(user);
    } else {
      showGate();
    }
  }

  // 1) 저장된 로그인 세션(localStorage)으로 즉시 판정 — 대표 계정이면 바로 대시보드
  evaluate(getAuthUser());
  // 2) Google 리다이렉트 복귀 결과 반영 + 이후 로그인/로그아웃 변화 구독
  initAuth().then(() => evaluate(getAuthUser())).catch(() => {});
  offAuth = subscribeAuth((u) => evaluate(u));

  return () => {
    disposed = true;
    try { if (offAuth) offAuth(); } catch (_) {}
    clearDashboard();
  };
}
