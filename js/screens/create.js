// PLAY ON 3D — 간편 방 만들기 (3단계 마법사: 공간 → 게임 → 문제 → 방 코드·링크·QR 발급)
import { SPACES, SPACE_MAP } from '../data/spaces.js?v=20261223-admin-broadcast1';
import { GAMES, GAME_MAP } from '../data/games.js?v=20261223-admin-broadcast1';
import { BUILTIN_QUESTIONS, SUBJECTS } from '../data/questions.js?v=20261223-admin-broadcast1';
import { spaceArt, gameArt } from '../core/art.js?v=20261223-admin-broadcast1';
import {
  createRoom, inviteUrl, getCustomQuestions, addCustomQuestions, removeCustomQuestion,
  normalizeText, uid,
} from '../core/store.js?v=20261223-admin-broadcast1';
import { parseQuestionFile, downloadSampleCSV, downloadSampleXLSX, buildQuestionFromForm, TYPE_LABEL, triggerDownload } from '../core/question-bank.js?v=20261223-admin-broadcast1';
import { qrSvg } from '../core/qr.js?v=20261223-admin-broadcast1';
import { toast, esc, copyText } from '../core/ui.js?v=20261223-admin-broadcast1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261223-admin-broadcast1';

// 각 미니게임 고유 실제 3D 캡처 썸네일 (메인 페이지와 동일 · 실패 시 gameArt SVG로 자동 폴백)
const GAME_IMG = {
  run100: './assets/games/run100.png', hurdle: './assets/games/hurdle.png', relay: './assets/games/relay.png',
  gourd: './assets/games/gourd.png', escape: './assets/games/escape.png', cooking: './assets/games/cooking.png',
  convenience: './assets/games/convenience.png', basketball: './assets/games/basketball.png',
  soccer: './assets/games/soccer.png', swimming: './assets/games/swimming.png', bowling: './assets/games/bowling.png',
};

function subjectCounts() {
  const m = {};
  BUILTIN_QUESTIONS.forEach((q) => { m[q.subject] = (m[q.subject] || 0) + 1; });
  return m;
}

export function mountCreate(root, app) {
  const qs = app.getQuery ? app.getQuery() : {};
  const state = {
    step: 1,
    spaces: new Set(qs.space && SPACE_MAP[qs.space] ? [qs.space] : []),
    games: new Set(),
    quizCount: 3,
    mode: 'school', // school(학교·학원 모드) | event(이벤트·행사 모드)
    roomName: '',
    room: null,
  };
  const counts = subjectCounts();

  root.innerHTML = `
  <div class="wizard notranslate" translate="no" data-step="1">
    <header class="wiz-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <div class="wiz-title">간편 방 만들기 <small>1분이면 끝!</small></div>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta nav-cta-ghost" href="#/">✕ 나가기</a>
    </header>

    <div class="wiz-steps">
      <div class="wiz-stepdot" data-dot="1"><b>1</b><span>3D 공간 선택</span></div>
      <div class="wiz-line"></div>
      <div class="wiz-stepdot" data-dot="2"><b>2</b><span>미니게임 선택</span></div>
      <div class="wiz-line"></div>
      <div class="wiz-stepdot" data-dot="3"><b>3</b><span>교육 문제 선택</span></div>
    </div>

    <main class="wiz-main">
      <!-- STEP 1 -->
      <section class="wiz-step" id="wiz-step-1">
        <div class="wiz-head">
          <div><span class="wiz-kicker">STEP 1</span><h2>어떤 3D 공간에서 놀까요?</h2><p>여러 개를 골라도 돼요! 고른 공간은 <b>공간 이동</b> 버튼으로 자유롭게 오가요.</p></div>
          <div class="wiz-tools"><button type="button" class="btn-mini" id="space-all">전체 선택</button><button type="button" class="btn-mini" id="space-none">선택 해제</button><span class="count-pill" id="space-count">0개 선택</span></div>
        </div>
        <div class="pick-grid space-pick-grid">
          ${SPACES.map((s) => `
            <button type="button" class="pick-card space-pick" data-pick-space="${s.id}" aria-pressed="false">
              <div class="pick-art">${spaceArt(s.id)}<span class="pick-check">✓</span><span class="pick-emoji">${s.emoji}</span>${s.sample ? '<span class="tpl-ribbon">추천 샘플</span>' : ''}</div>
              <div class="pick-body">
                <h3>${s.name}</h3>
                <p>${s.tagline}</p>
                <div class="pick-meta">추천 게임: ${s.recommended.map((g) => `${GAME_MAP[g].emoji} ${GAME_MAP[g].name}`).join(' · ')}</div>
              </div>
            </button>`).join('')}
        </div>
      </section>

      <!-- STEP 2 -->
      <section class="wiz-step" id="wiz-step-2" hidden>
        <div class="wiz-head">
          <div><span class="wiz-kicker">STEP 2</span><h2>어떤 미니게임을 할까요?</h2><p>고른 게임은 공간에 <b>자동으로 설치(연결)</b>돼요. 여러 개를 골라도 돼요!</p></div>
          <div class="wiz-tools"><button type="button" class="btn-mini" id="game-all">전체 선택</button><button type="button" class="btn-mini" id="game-none">선택 해제</button><span class="count-pill" id="game-count">0개 선택</span></div>
        </div>
        <div class="auto-link-info" id="auto-link-info"></div>
        <div class="pick-grid game-pick-grid">
          ${GAMES.map((g) => `
            <button type="button" class="pick-card game-pick" data-pick-game="${g.id}" aria-pressed="false" style="--gc:${g.color}">
              <div class="pick-art">${GAME_IMG[g.id] ? `<img class="pick-img" src="${GAME_IMG[g.id]}" alt="${esc(g.name)}" loading="lazy" onerror="this.remove()">` : ''}${gameArt(g.id)}<span class="pick-check">✓</span><span class="pick-emoji">${g.emoji}</span></div>
              <div class="pick-body">
                <h3>${g.name}</h3>
                <p>${g.tagline}</p>
                <div class="pick-meta">${g.desc}</div>
                <div class="pick-howto">🕹 ${g.howto}</div>
              </div>
            </button>`).join('')}
        </div>
      </section>

      <!-- STEP 3 -->
      <section class="wiz-step" id="wiz-step-3" hidden>
        <div class="wiz-head">
          <div><span class="wiz-kicker">STEP 3</span><h2>교육 문제를 준비해요</h2><p>기본 문제로 바로 시작해도 되고, <b>내 문제를 올리거나 직접 추가</b>하면 미니게임 모두에서 함께 출제돼요!</p></div>
        </div>

        <div class="mode-pick" id="mode-pick">
          <button type="button" class="mode-card on" data-mode="school">
            <span class="mode-emoji">🏫</span>
            <span class="mode-body"><b>학교 · 학원 모드</b><small>내가 올린 수업 문제 · 교과 퀴즈로 풀어요</small></span>
            <span class="mode-check">✓</span>
          </button>
          <button type="button" class="mode-card" data-mode="event">
            <span class="mode-emoji">🎉</span>
            <span class="mode-body"><b>이벤트 · 행사 모드</b><small>기본 한국 상식 문제로 축제처럼 즐겨요</small></span>
            <span class="mode-check">✓</span>
          </button>
          <button type="button" class="mode-card" data-mode="quiz">
            <span class="mode-emoji">📝</span>
            <span class="mode-body"><b>문제 풀이만</b><small>미니게임 없이 문제만 집중해서 풀어요</small></span>
            <span class="mode-check">✓</span>
          </button>
        </div>

        <div class="q-section">
          <h3 class="q-h">🎯 게임 성공 후 출제할 문제 수</h3>
          <div class="qcount-row" id="qcount-row">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="qcount-chip ${n === 3 ? 'on' : ''}" data-qcount="${n}">${n}문제 ${n === 3 ? '<small>기본</small>' : ''}</button>`).join('')}
          </div>
        </div>

        <div class="q-grid">
          <div class="q-card">
            <h3 class="q-h">📚 기본 내장 한국 상식 문제은행 <span class="badge-count">${BUILTIN_QUESTIONS.length}문항</span></h3>
            <p class="q-p">객관식 · OX · 빈칸 · 단어배열이 골고루 들어 있어요. 따로 준비할 게 없어요!</p>
            <div class="subj-chips">${SUBJECTS.map((s) => `<span class="subj-chip"><span>${esc(s)}</span> <b>${counts[s] || 0}</b></span>`).join('')}</div>
          </div>

          <div class="q-card">
            <h3 class="q-h">📤 CSV / 엑셀(.xlsx) 문제 업로드</h3>
            <p class="q-p">샘플 양식에 맞춰 적은 파일을 올리면 한 번에 등록돼요. 등록한 문제는 <b>내 문제</b>로 저장되어 모든 게임에서 재사용돼요.</p>
            <div class="upload-row">
              <label class="btn btn-upload" for="q-file">📤 문제 파일 올리기</label>
              <input type="file" id="q-file" accept=".csv,.xlsx,.xls,text/csv" hidden>
              <button type="button" class="btn btn-mini-lg" id="dl-sample-xlsx">⬇ 샘플 양식(.xlsx)</button>
              <button type="button" class="btn btn-mini-lg" id="dl-sample-csv">⬇ 샘플 양식(.csv)</button>
            </div>
            <div class="upload-result" id="upload-result" hidden></div>
          </div>

          <div class="q-card">
            <h3 class="q-h">✏️ 직접 문제 추가</h3>
            <div class="qa-form">
              <div class="qa-row">
                <label><span>과목</span> <select id="q-subject">${SUBJECTS.map((s) => `<option value="${s}">${s}</option>`).join('')}<option value="내 문제">내 문제</option></select></label>
                <label><span>유형</span> <select id="q-type">
                  <option value="mcq">객관식 (4지선다)</option>
                  <option value="ox">OX 퀴즈</option>
                  <option value="blank">빈칸 채우기</option>
                  <option value="order">단어 배열</option>
                </select></label>
              </div>
              <label class="qa-full"><span>문제</span> <textarea id="q-text" rows="2" placeholder="예: 대한민국의 수도는 어디일까요?"></textarea></label>
              <div id="q-dynamic"></div>
              <label class="qa-full"><span>해설 (선택)</span> <input type="text" id="q-explain" placeholder="예: 대한민국의 수도는 서울특별시입니다."></label>
              <button type="button" class="btn btn-add" id="q-add">＋ 문제 추가하기</button>
            </div>
          </div>

          <div class="q-card q-card-mine">
            <h3 class="q-h"><span>🗂 내가 올린 문제</span> <span class="badge-count" id="custom-count">0문항</span></h3>
            <div class="custom-list" id="custom-q-list"></div>
          </div>
        </div>

        <div class="q-section room-name-row">
          <label for="room-name">🏷 방 이름 <small>(선택 — 비워 두면 "우리 반 3D 게임 월드")</small></label>
          <input type="text" id="room-name" maxlength="30" placeholder="예: 3학년 2반 한국 상식 대회">
        </div>
      </section>

      <!-- DONE -->
      <section class="wiz-step" id="wiz-done" hidden>
        <div class="done-card">
          <div class="done-emoji">🎉</div>
          <h2>방이 완성됐어요!</h2>
          <p class="done-sub">아래 <b>초대 링크</b>나 <b>QR코드</b>를 친구들에게 보여 주면 바로 입장할 수 있어요.</p>
          <div class="done-code"><span>방 코드</span> <b id="room-code">----</b></div>
          <div class="done-grid">
            <div class="done-link-box">
              <label>초대 링크 (원클릭 복사)</label>
              <div class="link-row"><input type="text" id="invite-link" readonly><button type="button" class="btn btn-copy" id="copy-link-btn">📋 복사</button></div>
              <div class="done-qr" id="qr-box"></div>
              <div class="qr-note">📱 폰 카메라로 QR을 찍으면 바로 입장!</div>
            </div>
            <div class="done-summary" id="done-summary"></div>
          </div>
          <div class="done-actions">
            <a class="btn btn-hero" id="enter-room-btn" href="#">지금 입장하기 →</a>
            <a class="btn btn-white" href="#/admin" data-owner-only>관리자 페이지 보기</a>
            <a class="btn btn-white" href="#/">메인으로</a>
          </div>
        </div>
      </section>
    </main>

    <footer class="wiz-footer" id="wiz-footer">
      <button type="button" class="btn btn-prev" id="wiz-prev">← 이전</button>
      <div class="wiz-summary" id="wiz-summary">공간을 골라 주세요</div>
      <button type="button" class="btn btn-next" id="wiz-next">다음 단계 →</button>
    </footer>
  </div>`;
  // 🔒 관리자 페이지 링크는 대표 계정에게만 표시
  const offOwnerGuard = mountOwnerGuard(root);

  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => Array.from(root.querySelectorAll(sel));

  function setStep(n) {
    state.step = n;
    root.querySelector('.wizard').dataset.step = String(n);
    [1, 2, 3].forEach((k) => { $(`#wiz-step-${k}`).hidden = k !== n; });
    $('#wiz-done').hidden = n !== 4;
    $('#wiz-footer').style.display = n === 4 ? 'none' : '';
    $$('.wiz-stepdot').forEach((d) => d.classList.toggle('on', Number(d.dataset.dot) < n || n === 4 || Number(d.dataset.dot) === n));
    $('#wiz-prev').style.visibility = n === 1 ? 'hidden' : 'visible';
    $('#wiz-next').textContent = n === 3 ? '🚀 방 만들기 완료!' : '다음 단계 →';
    updateSummary();
    window.scrollTo(0, 0);
  }

  function updateSummary() {
    const s = state.spaces.size; const g = state.games.size;
    const el = $('#wiz-summary');
    if (!el) return;
    if (state.step === 1) el.textContent = s ? `선택한 공간 ${s}개 · 다음: 미니게임 고르기` : '공간을 하나 이상 골라 주세요';
    else if (state.step === 2) el.textContent = g ? `공간 ${s}개 · 게임 ${g}개 자동 연결 준비 완료!` : '게임을 하나 이상 골라 주세요';
    else el.textContent = `공간 ${s}개 · 게임 ${g}개 · ${state.mode === 'school' ? '🏫 학교·학원' : state.mode === 'quiz' ? '📝 문제 풀이만' : '🎉 이벤트·행사'} 모드`;
    $('#wiz-next').disabled = (state.step === 1 && s === 0) || (state.step === 2 && g === 0);
    $('#wiz-next').classList.toggle('disabled', $('#wiz-next').disabled);
  }

  // ---------- STEP 1 ----------
  function refreshSpaces() {
    $$('.space-pick').forEach((c) => {
      const on = state.spaces.has(c.dataset.pickSpace);
      c.classList.toggle('selected', on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('#space-count').textContent = `선택 ${state.spaces.size}개`;
    updateSummary();
  }
  $$('.space-pick').forEach((c) => c.addEventListener('click', () => {
    const id = c.dataset.pickSpace;
    if (state.spaces.has(id)) state.spaces.delete(id); else state.spaces.add(id);
    refreshSpaces();
  }));
  $('#space-all').addEventListener('click', () => { SPACES.forEach((s) => state.spaces.add(s.id)); refreshSpaces(); });
  $('#space-none').addEventListener('click', () => { state.spaces.clear(); refreshSpaces(); });

  // ---------- STEP 2 ----------
  function refreshGames() {
    $$('.game-pick').forEach((c) => {
      const on = state.games.has(c.dataset.pickGame);
      c.classList.toggle('selected', on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('#game-count').textContent = `선택 ${state.games.size}개`;
    const info = $('#auto-link-info');
    if (!state.games.size) info.innerHTML = '게임을 고르면 아래에 <b>자동 설치 위치</b>가 표시돼요.';
    else {
      const spaceNames = [...state.spaces].map((id) => SPACE_MAP[id]?.name || id).join(', ') || '공간';
      info.innerHTML = `<b>⚡ 자동 연결 완료!</b> ${spaceNames} 안에 ${[...state.games].map((g) => `<span class="mini-badge" style="--gc:${GAME_MAP[g].color}">${GAME_MAP[g].emoji} ${GAME_MAP[g].name} 부스</span>`).join(' ')} 가 자동으로 설치돼요.`;
    }
    updateSummary();
  }
  $$('.game-pick').forEach((c) => c.addEventListener('click', () => {
    const id = c.dataset.pickGame;
    if (state.games.has(id)) state.games.delete(id); else state.games.add(id);
    refreshGames();
  }));
  $('#game-all').addEventListener('click', () => { GAMES.forEach((g) => state.games.add(g.id)); refreshGames(); });
  $('#game-none').addEventListener('click', () => { state.games.clear(); refreshGames(); });

  // ---------- STEP 3 ----------
  $$('.qcount-chip').forEach((b) => b.addEventListener('click', () => {
    state.quizCount = Number(b.dataset.qcount);
    $$('.qcount-chip').forEach((x) => x.classList.toggle('on', x === b));
    updateSummary();
  }));

  function renderCustomList() {
    const list = getCustomQuestions();
    $('#custom-count').textContent = `${list.length}문항`;
    const el = $('#custom-q-list');
    if (!list.length) {
      el.innerHTML = '<div class="empty-mine">아직 올린 문제가 없어요.<br>위에서 <b>파일을 올리거나 문제를 직접 추가</b>해 보세요.<br><span>추가한 문제는 5개 게임 모두에서 기본 문제와 함께 출제돼요.</span></div>';
      return;
    }
    el.innerHTML = list.map((q) => `
      <div class="mine-item" data-qid="${esc(q.id)}">
        <div class="mine-top"><span class="chip chip-subject">${esc(q.subject || '내 문제')}</span><span class="chip chip-type">${TYPE_LABEL[q.type] || q.type}</span><button type="button" class="mine-del" data-del="${esc(q.id)}" title="삭제">✕</button></div>
        <div class="mine-q">${esc(q.q)}</div>
        <div class="mine-a">정답: <b>${esc(Array.isArray(q.answer) ? q.answer[0] : q.answer)}</b></div>
      </div>`).join('');
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { removeCustomQuestion(b.dataset.del); renderCustomList(); toast('문제를 삭제했어요', 'ok'); }));
  }

  // 동적 정답 입력칸
  function renderDynamic() {
    const type = $('#q-type').value;
    const el = $('#q-dynamic');
    if (type === 'mcq') {
      el.innerHTML = `<div class="qa-opts">${[1, 2, 3, 4].map((n) => `<div class="qa-opt"><label class="qa-radio"><input type="radio" name="q-ans" value="${n}" ${n === 1 ? 'checked' : ''}><span>정답 ${n}</span></label><input type="text" id="q-opt-${n}" class="q-opt" placeholder="보기 ${n}${n > 2 ? ' (선택)' : ''}"></div>`).join('')}</div><p class="qa-hint">왼쪽 동그라미로 정답 보기를 하나만 고르세요. 보기는 2개 이상 채우면 돼요.</p>`;
    } else if (type === 'ox') {
      el.innerHTML = `<div class="qa-ox"><label class="qa-radio"><input type="radio" name="q-ox" value="O" checked><span>⭕ O (맞다)</span></label><label class="qa-radio"><input type="radio" name="q-ox" value="X"><span>❌ X (틀리다)</span></label></div>`;
    } else if (type === 'blank') {
      el.innerHTML = `<label class="qa-full"><span>정답</span> <input type="text" id="q-answer" placeholder="정답 입력 (여러 표현은 | 로 구분)"></label>`;
    } else if (type === 'order') {
      el.innerHTML = `<label class="qa-full"><span>정답 문장 (단어를 띄어쓰기로 나누면 섞여서 출제돼요)</span> <input type="text" id="q-answer" placeholder="예: 학교에 갑니다"></label>`;
    }
  }
  $('#q-type').addEventListener('change', renderDynamic);
  renderDynamic();

  $('#q-add').addEventListener('click', () => {
    const type = $('#q-type').value;
    let answer = '';
    let options = null;
    if (type === 'mcq') {
      options = [1, 2, 3, 4].map((n) => ($('#q-opt-' + n)?.value || '').trim());
      const checked = root.querySelector('input[name="q-ans"]:checked');
      answer = checked ? checked.value : '';
    } else if (type === 'ox') {
      const checked = root.querySelector('input[name="q-ox"]:checked');
      answer = checked ? checked.value : '';
    } else {
      answer = $('#q-answer')?.value || '';
    }
    const built = buildQuestionFromForm({ subject: $('#q-subject').value, type, q: $('#q-text').value, options, answer, explain: $('#q-explain').value, tokensText: answer });
    if (built.errors.length) { toast(built.errors[0], 'err'); return; }
    const { added, skipped } = addCustomQuestions([built.question]);
    if (skipped.length) { toast('똑같은 문제가 이미 있어요', 'err'); return; }
    toast(`문제 1개를 추가했어요! ${GAMES.length}개 게임 모두에서 출제돼요 ✨`, 'ok');
    $('#q-text').value = ''; $('#q-explain').value = '';
    [1, 2, 3, 4].forEach((n) => { const i = $('#q-opt-' + n); if (i) i.value = ''; });
    renderCustomList();
  });

  // 파일 업로드
  $('#q-file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const box = $('#upload-result');
    box.hidden = false;
    box.className = 'upload-result';
    box.textContent = `📄 ${file.name} 읽는 중...`;
    try {
      const res = await parseQuestionFile(file);
      if (!res.questions.length) {
        box.classList.add('bad');
        box.innerHTML = `<b>문제를 등록하지 못했어요.</b><ul>${res.errors.slice(0, 6).map((er) => `<li>${esc(er)}</li>`).join('')}</ul>`;
        toast('파일 형식을 확인해 주세요', 'err');
        e.target.value = '';
        return;
      }
      const { added, skipped } = addCustomQuestions(res.questions);
      box.classList.add('good');
      box.innerHTML = `<b>✅ ${added.length}개 문제를 등록했어요!</b>${skipped.length ? ` (중복 ${skipped.length}개 건너뜀)` : ''}${res.errors.length ? `<br><span class="warn">건너뛴 줄: ${res.errors.slice(0, 3).map(esc).join(' / ')}</span>` : ''} — 이제 5개 게임 모두에서 출제돼요.`;
      toast(`${added.length}개 문제를 등록했어요!`, 'ok');
      renderCustomList();
    } catch (err) {
      box.classList.add('bad'); box.textContent = '파일을 읽지 못했어요. CSV 또는 .xlsx 파일인지 확인해 주세요.';
    }
    e.target.value = '';
  });
  $('#dl-sample-xlsx').addEventListener('click', async () => { await downloadSampleXLSX(); toast('샘플 양식(.xlsx)을 저장했어요', 'ok'); });
  $('#dl-sample-csv').addEventListener('click', () => {
    downloadSampleCSV(); toast('샘플 양식(.csv)을 저장했어요', 'ok');
  });

  // ---------- footer navigation ----------
  $('#wiz-prev').addEventListener('click', () => { if (state.step > 1) setStep(state.step - 1); });
  $('#wiz-next').addEventListener('click', () => {
    if (state.step === 1) {
      if (!state.spaces.size) return;
      refreshGamesWithSpaces(); setStep(2);
    } else if (state.step === 2) {
      if (!state.games.size) return;
      renderCustomList(); setStep(3);
    } else if (state.step === 3) {
      finishRoom();
    }
  });
  function refreshGamesWithSpaces() { refreshGames(); refreshSpaces(); }

  function finishRoom() {
    const room = createRoom({
      name: $('#room-name').value,
      spaces: [...state.spaces],
      games: [...state.games],
      quizCount: state.quizCount,
      mode: state.mode,
    });
    state.room = room;
    const url = inviteUrl(room);
    $('#room-code').textContent = room.code;
    $('#invite-link').value = url;
    $('#qr-box').innerHTML = qrSvg(url, { cell: 6, margin: 2 });
    $('#enter-room-btn').href = `#/room/${room.code}?c=${url.split('?c=')[1]}`;
    const customN = getCustomQuestions().length;
    $('#done-summary').innerHTML = `
      <h3>${esc(room.name)}</h3>
      <div class="sum-row"><span>🏫 3D 공간</span><b>${room.spaces.map((id) => `${SPACE_MAP[id].emoji} ${SPACE_MAP[id].name}`).join(', ')}</b></div>
      <div class="sum-row"><span>🎮 미니게임</span><b>${room.games.map((id) => `${GAME_MAP[id].emoji} ${GAME_MAP[id].name}`).join(', ')}</b></div>
      <div class="sum-row"><span>🎯 모드</span><b>${room.mode === 'event' ? '🎉 이벤트 · 행사 모드 (기본 한국 상식)' : room.mode === 'quiz' ? '📝 문제 풀이만 (미니게임 없이 문제만)' : '🏫 학교 · 학원 모드 (수업 문제)'}</b></div>
      <div class="sum-row"><span>🧠 문제</span><b>게임 성공 후 ${room.quizCount}문제씩 · 기본 ${BUILTIN_QUESTIONS.length}문항${customN ? ` + 내 문제 ${customN}문항` : ''}</b></div>
      <div class="sum-row"><span>🔗 입장 방법</span><b>링크 클릭 또는 QR 촬영</b></div>`;
    setStep(4);
    updateSummary();
    toast('방이 완성됐어요! 친구를 초대해 보세요 🎉', 'ok');
  }

  $('#copy-link-btn').addEventListener('click', async () => {
    const url = $('#invite-link').value;
    await copyText(url);
    toast('초대 링크를 복사했어요! 📋', 'ok');
  });

  $$('.mode-card').forEach((b) => b.addEventListener('click', () => {
    state.mode = ['event', 'quiz'].includes(b.dataset.mode) ? b.dataset.mode : 'school';
    $$('.mode-card').forEach((x) => x.classList.toggle('on', x === b));
    updateSummary();
    toast(state.mode === 'school' ? '🏫 학교 · 학원 모드로 설정했어요' : state.mode === 'quiz' ? '📝 문제 풀이만 모드로 설정했어요' : '🎉 이벤트 · 행사 모드로 설정했어요', 'ok');
  }));

  refreshSpaces(); refreshGames(); renderCustomList(); setStep(1);

  // QA/디버그용
  app.setDebug && app.setDebug({ wizard: () => ({ step: state.step, spaces: [...state.spaces], games: [...state.games], quizCount: state.quizCount, mode: state.mode, room: state.room ? state.room.code : null }), gotoWizardStep: (n) => setStep(n) });

  return () => { try { offOwnerGuard(); } catch (_) {} };
}
