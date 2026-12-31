// PLAY ON 3D — 공통 교육 퀴즈 엔진 (5개 게임 모두 이 모달 하나를 재사용)
// 객관식·OX·빈칸·단어배열을 지원하고, 문항별 정오와 유효 학습시간을 기록합니다.
import { getActiveBank, TYPE_LABEL } from './question-bank.js?v=20261231-footer1';
import { recordAnswer, normalizeText, uid } from './store.js?v=20261231-footer1';
import { openModal, closeModal, esc, fmtTime } from './ui.js?v=20261231-footer1';
import { sfx } from './sfx.js?v=20261231-footer1';
import { isKo, t, tf, getLang } from './i18n.js?v=20261231-footer1';
import { QEN } from '../data/questions-en.js?v=20261231-footer1';
import { spreadChoiceOptions } from './choice-spread.js?v=20261231-footer1';
import { trackLiveActivity } from './live-activity-tracker.js?v=20261231-footer1';
import { maybeAutoShowTutorial } from './tutorial-overlay.js?v=20261231-footer1';
import { quizSummaryChecked } from './result-math.js?v=20261231-footer1';

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickQuestions(count, bank = null) {
  const all = bank && bank.length ? bank : getActiveBank();
  const custom = shuffle(all.filter((q) => q.custom));
  const base = shuffle(all.filter((q) => !q.custom));
  const n = Math.max(1, Math.min(count, all.length));
  const picked = [];
  const used = new Set();
  // 업로드/직접 추가한 문제를 최소 절반(최소 1개)은 반드시 출제 → 어떤 게임에서도 내 문제가 바로 쓰임
  const customQuota = Math.min(custom.length, Math.max(1, Math.round(n / 2)));
  for (const q of custom.slice(0, customQuota)) { picked.push(q); used.add(q.id); }
  for (const q of [...custom, ...base]) {
    if (picked.length >= n) break;
    if (used.has(q.id)) continue;
    picked.push(q); used.add(q.id);
  }
  // 🎲 셔플 순서 수정(2026-12-24): 예전에는 먼저 보기를 섞은 뒤 localizeQuestion 이 QEN 원문 보기로 덮어써서
  //    비한국어(EN·JA·ZH·VI·ID·ES)에서 셔플이 무효(정답 ① 89.9%)였다.
  //    → 먼저 번역(localizeQuestion)한 뒤, 보기를 섞고 정답 위치를 균등 배치한다(정답은 문자열 그대로).
  return spreadChoiceOptions(picked.map((q) => localizeQuestion(q)), Math.random);
}

// 내장 문제를 현재 언어로 번역합니다. (영어 번역 + JA·ZH·VI·ID·ES는 영어로 폴백)
export function localizeQuestion(q) {
  if (!q || isKo() || q.custom) return q;
  const en = QEN[q.id];
  if (!en) return q;
  const [txQ, txOpts, txAns, txExplain] = en;
  const out = { ...q, q: txQ || q.q, explain: txExplain || q.explain, enFallback: getLang() !== 'en' };
  if (q.type === 'mcq' && Array.isArray(txOpts)) { out.options = txOpts.slice(); out.answer = txAns; }
  else if (q.type === 'blank' && Array.isArray(txAns)) { out.answer = Array.from(new Set([...txAns, ...(Array.isArray(q.answer) ? q.answer : [q.answer])])); out.answerDisplay = txAns[0]; }
  return out;
}

let session = null;

// 퀴즈 모달이 실제로 화면에 떠 있을 때만 '퀴즈 열림'으로 본다.
// (화면 이동 · 미션 나가기 등으로 모달이 사라졌는데 session 이 남아 게임이 0.0초에 멈추는 버그 방지)
export function isQuizOpen() { return !!session && !!document.querySelector('.quiz-modal'); }

// 열려 있는 퀴즈를 즉시 정리한다. (화면 이동 · 게임 종료 · 새 게임 시작 때 호출)
export function cancelQuiz(result = null) {
  if (!session) return;
  const s = session;
  try { clearInterval(s.timer); } catch (_) {}
  try { document.removeEventListener('keydown', s.keyHandler); } catch (_) {}
  session = null;
  document.body.classList.remove('quiz-open');
  const root = document.getElementById('modal-root');
  if (root && root.querySelector('.quiz-modal')) { root.innerHTML = ''; root.style.display = 'none'; document.body.classList.remove('modal-open'); }
  try { if (s.resolve) s.resolve(result); } catch (_) {}
}
export function getQuizState() {
  if (!session) return null;
  const q = session.questions[session.index] || null;
  return {
    open: true, index: session.index, total: session.questions.length, correct: session.correct,
    qid: q ? q.id : null, type: q ? q.type : null, question: q ? q.q : null,
    options: q && q.options ? q.options.slice() : null, answer: q ? q.answer : null, tokens: q && q.tokens ? q.tokens.slice() : null,
    answered: session.answered, custom: !!(q && q.custom), title: session.title,
  };
}

export function openQuiz(opts = {}) {
  const {
    count = 3, gameId = 'quiz', roomCode = '', playerName = '나', pid = '',
    title = '교육 문제', intro = '', bank = null, onDone = null, unique = false, guard = null,
  } = opts;
  // 화면을 이미 벗어났거나 취소된 호출이면 모달을 다시 열지 않는다 (라우트 이동 후 유령 퀴즈 방지)
  if (typeof guard === 'function') {
    let ok = false;
    try { ok = !!guard(); } catch (_) { ok = false; }
    if (!ok) return Promise.resolve(null);
  }
  if (session) {
    // 모달 없이 남은 유령 세션이면 정리하고 새로 연다
    if (document.querySelector('.quiz-modal')) return Promise.resolve(null);
    cancelQuiz();
  }

  let questions = pickQuestions(count, bank);
  // 📝 문제 풀이만: 같은 브라우저에서 이미 푼 문제는 뒤로 미뤄 '중복 0건'에 가깝게 출제
  if (unique) {
    try {
      const seen = new Set(JSON.parse(localStorage.getItem('playon3d_seen_q') || '[]'));
      const fresh = questions.filter((q) => !seen.has(q.id));
      const used = questions.filter((q) => seen.has(q.id));
      questions = [...fresh, ...used];
      const mark = new Set([...seen, ...questions.map((q) => q.id)]).size > 300 ? questions.map((q) => q.id) : [...seen, ...questions.map((q) => q.id)];
      localStorage.setItem('playon3d_seen_q', JSON.stringify([...mark].slice(-300)));
    } catch (_) {}
  }
  if (!questions.length) {
    if (onDone) onDone({ asked: 0, correct: 0, results: [], durationMs: 0 });
    return Promise.resolve({ asked: 0, correct: 0, results: [], durationMs: 0 });
  }

  session = {
    questions, index: 0, correct: 0, results: [],
    startedAt: performance.now(), qStartedAt: performance.now(),
    gameId, roomCode, playerName, pid, title, intro, onDone, answered: false, picked: [], guard,
  };
  document.body.classList.add('quiz-open');
  return new Promise((resolve) => { session.resolve = resolve; render(); });
}

function progressDots() {
  return session.questions.map((_, i) => {
    const cls = i < session.index ? (session.results[i]?.correct ? 'done-ok' : 'done-no') : i === session.index ? 'now' : '';
    return `<span class="qdot ${cls}"></span>`;
  }).join('');
}

function render() {
  const s = session;
  if (!s) return;
  // 취소된 화면(라우트 이동 등)의 퀴즈는 그리지 않고 즉시 정리
  if (typeof s.guard === 'function') {
    let ok = false;
    try { ok = !!s.guard(); } catch (_) { ok = false; }
    if (!ok) { cancelQuiz(); return; }
  }
  const q = s.questions[s.index];
  const n = s.questions.length;
  s.answered = false;
  s.picked = [];
  s.qStartedAt = performance.now();

  let body = '';
  if (q.type === 'mcq') {
    const opts = q.options.map((o, i) => `<button type="button" class="opt-btn" data-opt="${esc(o)}" data-i="${i}"><span class="opt-num">${i + 1}</span><span class="opt-txt">${esc(o)}</span></button>`).join('');
    body = `<div class="opt-grid">${opts}</div>`;
  } else if (q.type === 'ox') {
    body = `<div class="ox-row"><button type="button" class="ox-btn ox-o" data-opt="O">⭕ <b>O</b></button><button type="button" class="ox-btn ox-x" data-opt="X">❌ <b>X</b></button></div>`;
  } else if (q.type === 'blank') {
    body = `<div class="blank-row"><input type="text" class="blank-input" id="quiz-blank" placeholder="정답을 입력하세요" autocomplete="off" enterkeyhint="done"><button type="button" class="btn btn-primary quiz-submit" id="quiz-submit">확인</button></div>`;
  } else if (q.type === 'order') {
    const tokens = shuffle(q.tokens);
    s.orderTokens = tokens;
    body = `<div class="order-answer" id="order-answer"><span class="order-hint">단어를 차례대로 눌러 문장을 만드세요</span></div>
      <div class="order-bank" id="order-bank">${tokens.map((t, i) => `<button type="button" class="order-token" data-token="${esc(t)}" data-i="${i}">${esc(t)}</button>`).join('')}</div>
      <button type="button" class="btn btn-primary quiz-submit" id="quiz-submit" disabled>확인</button>`;
  }

  openModal(`
    <div class="quiz-modal notranslate" translate="no" data-quiz-index="${s.index}" data-qid="${esc(q.id)}" data-qtype="${q.type}">
      <div class="quiz-head">
        <div class="quiz-title"><span class="quiz-icon">🧠</span> ${esc(s.title)} <span class="quiz-count">${s.index + 1} / ${n}</span></div>
        <div class="quiz-dots">${progressDots()}</div>
      </div>
      <div class="quiz-meta">
        <span class="chip chip-subject">${esc(q.subject || '기타')}</span>
        <span class="chip chip-type">${TYPE_LABEL[q.type] || q.type}</span>
        ${q.custom ? '<span class="chip chip-custom">내가 올린 문제</span>' : ''}
        ${s.intro ? `<span class="quiz-intro">${esc(s.intro)}</span>` : ''}
      </div>
      <div class="quiz-question">${esc(q.q)}</div>
      <div class="quiz-body">${body}</div>
      <div class="quiz-feedback" id="quiz-feedback" hidden></div>
      <div class="quiz-foot">
        <span class="quiz-time" id="quiz-time">00:00</span>
        <button type="button" class="btn btn-success quiz-next" id="quiz-next" hidden>다음 문제 →</button>
      </div>
    </div>`, { dismissable: false, cls: 'modal-quiz' });

  // 🎮 문제 풀이 튜토리얼 — 이 브라우저에서 처음 문제를 풀 때 딱 1번 (× 버튼·[?] 로만 다시보기)
  try { if (s.index === 0) maybeAutoShowTutorial('quiz', { delay: 260 }); } catch (_) {}

  const timeEl = document.getElementById('quiz-time');
  s.timer = setInterval(() => {
    if (!session) return;
    const t = (performance.now() - session.startedAt) / 1000;
    if (timeEl) timeEl.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  }, 250);

  const modal = document.querySelector('.quiz-modal');
  if (q.type === 'mcq' || q.type === 'ox') {
    modal.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(btn.dataset.opt, btn));
    });
  } else if (q.type === 'blank') {
    const input = document.getElementById('quiz-blank');
    const sub = document.getElementById('quiz-submit');
    const go = () => submitAnswer(input.value);
    sub.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    setTimeout(() => { try { input.focus(); } catch (_) {} }, 60);
  } else if (q.type === 'order') {
    setupOrder();
  }
  const next = document.getElementById('quiz-next');
  next.addEventListener('click', nextQuestion);

  // 키보드: 객관식 1~4, OX는 O/X 키
  s.keyHandler = (e) => {
    if (!session || session.answered) return;
    if (session.questions[session.index].type === 'mcq' && /^[1-6]$/.test(e.key)) {
      const btn = modal.querySelector(`[data-i="${Number(e.key) - 1}"]`);
      if (btn) btn.click();
    }
  };
  document.addEventListener('keydown', s.keyHandler);
}

function setupOrder() {
  const s = session;
  const q = s.questions[s.index];
  const bankEl = document.getElementById('order-bank');
  const ansEl = document.getElementById('order-answer');
  const sub = document.getElementById('quiz-submit');
  const refresh = () => {
    ansEl.innerHTML = s.picked.length
      ? s.picked.map((t, i) => `<button type="button" class="order-token placed" data-pick="${i}">${esc(t)}</button>`).join('')
      : '<span class="order-hint">단어를 차례대로 눌러 문장을 만드세요</span>';
    ansEl.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
      if (s.answered) return;
      const idx = Number(b.dataset.pick);
      const tok = s.picked.splice(idx, 1)[0];
      const orig = [...bankEl.querySelectorAll('.order-token')].find((x) => x.dataset.token === tok && x.hidden);
      if (orig) { orig.hidden = false; orig.disabled = false; }
      refresh();
    }));
    sub.disabled = s.picked.length !== q.tokens.length;
  };
  bankEl.querySelectorAll('.order-token').forEach((b) => b.addEventListener('click', () => {
    if (s.answered || b.hidden) return;
    s.picked.push(b.dataset.token);
    b.hidden = true;
    refresh();
  }));
  sub.addEventListener('click', () => submitAnswer(s.picked.join(' ')));
  refresh();
}

function isCorrect(q, given) {
  if (q.type === 'mcq' || q.type === 'ox') return normalizeText(given) === normalizeText(q.answer);
  if (q.type === 'blank') {
    const accepts = Array.isArray(q.answer) ? q.answer : [q.answer];
    return accepts.some((a) => normalizeText(a) === normalizeText(given));
  }
  if (q.type === 'order') return normalizeText(given) === normalizeText(q.answer);
  return false;
}

function submitAnswer(given, btnEl) {
  const s = session;
  if (!s || s.answered) return;
  const q = s.questions[s.index];
  const givenStr = String(given ?? '').trim();
  if (q.type === 'blank' && !givenStr) return;
  if (q.type === 'order' && s.picked.length !== q.tokens.length) return;
  s.answered = true;
  const ok = isCorrect(q, givenStr);
  const timeMs = performance.now() - s.qStartedAt;
  if (ok) s.correct += 1;
  try { if (ok) sfx.correct(); else sfx.wrong(); } catch (_) {}
  s.results.push({ qid: q.id, q: q.q, type: q.type, subject: q.subject, correct: ok, given: givenStr, expected: Array.isArray(q.answer) ? q.answer[0] : q.answer, timeMs });
  try {
    recordAnswer({ roomCode: s.roomCode, playerName: s.playerName, pid: s.pid, gameId: s.gameId, q, correct: ok, given: givenStr, timeMs });
  } catch (_) {}

  const modal = document.querySelector('.quiz-modal');
  // 버튼 상태 표시
  modal.querySelectorAll('.opt-btn, .ox-btn').forEach((b) => {
    b.disabled = true;
    const val = b.dataset.opt;
    if (q.type === 'ox') { if (val === q.answer) b.classList.add('correct'); else if (b === btnEl) b.classList.add('wrong'); }
    else { if (val === q.answer) b.classList.add('correct'); else if (b === btnEl) b.classList.add('wrong'); }
  });
  const blank = document.getElementById('quiz-blank');
  if (blank) { blank.disabled = true; const sub = document.getElementById('quiz-submit'); if (sub) sub.disabled = true; blank.classList.add(ok ? 'correct' : 'wrong'); }
  const orderSub = document.getElementById('quiz-submit');
  if (q.type === 'order' && orderSub) orderSub.disabled = true;

  const fb = document.getElementById('quiz-feedback');
  fb.hidden = false;
  fb.className = `quiz-feedback ${ok ? 'ok' : 'no'}`;
  const ansText = Array.isArray(q.answer) ? q.answer[0] : q.answer;
  fb.innerHTML = `
    <div class="fb-title">${ok ? '🎉 정답이에요!' : '😅 아쉬워요, 정답은 하나예요!'}</div>
    <div class="fb-answer">정답: <b>${esc(ansText)}</b>${ok ? '' : ` <small>(내 답: ${esc(givenStr || '없음')})</small>`}</div>
    ${q.explain ? `<div class="fb-explain">💡 ${esc(q.explain)}</div>` : ''}
  `;
  const nextBtn = document.getElementById('quiz-next');
  nextBtn.hidden = false;
  nextBtn.textContent = s.index + 1 >= s.questions.length ? '결과 보기 →' : '다음 문제 →';
  nextBtn.focus({ preventScroll: true });
}

function nextQuestion() {
  const s = session;
  if (!s) return;
  s.index += 1;
  if (s.index >= s.questions.length) { finish(); return; }
  render();
}

function finish() {
  const s = session;
  clearInterval(s.timer);
  document.removeEventListener('keydown', s.keyHandler);
  const durationMs = performance.now() - s.startedAt;
  // 🧮 결과 수치는 result-math 한 곳에서만 계산 (정답률 = round(correct/total*100) · 오답 = total-correct)
  const sum = quizSummaryChecked({ asked: s.questions.length, correct: s.correct, results: s.results });
  if (!sum.consistent) { try { console.warn('[result] 문항별 집계와 총계가 달라요', sum); } catch (_) {} }
  const asked = sum.total;
  const correct = sum.correct;
  const wrong = sum.wrong;
  const accuracy = sum.accuracy;
  const result = { asked, correct, wrong, accuracy, results: s.results.slice(), durationMs, gameId: s.gameId };
  // 👥 관제탑 「실제 사람 실시간 활동」 — 퀴즈를 끝까지 풀었을 때 완주 1건(화면당 세션 1번 · QA·로봇 제외)
  try { trackLiveActivity('game_complete'); } catch (_) {}

  openModal(`
    <div class="quiz-modal quiz-summary notranslate" translate="no">
      <div class="summary-emoji">${accuracy >= 80 ? '🏆' : accuracy >= 50 ? '🌟' : '💪'}</div>
      <h3>문제 ${asked}개 중 <b>${correct}개</b> 정답!</h3>
      <div class="summary-stats">
        <div class="sum-stat"><span>정답률</span><b>${accuracy}%</b></div>
        <div class="sum-stat"><span>오답</span><b data-testid="quiz-summary-wrong">${wrong}개</b></div>
        <div class="sum-stat"><span>걸린 시간</span><b>${fmtTime(durationMs)}</b></div>
        <div class="sum-stat"><span>학습 점수</span><b>+${correct * 10}점</b></div>
      </div>
      <div class="summary-note">게임 점수와 학습 점수는 따로 저장돼요. 학습 점수는 문제 정답으로 쌓여요.</div>
      <button type="button" class="btn btn-primary btn-xl" id="quiz-finish-btn">계속하기</button>
    </div>`, { dismissable: false, cls: 'modal-quiz' });

  document.getElementById('quiz-finish-btn').addEventListener('click', (e) => {
    if (!session) return;
    e.currentTarget.disabled = true;
    try { if (accuracy >= 80) sfx.finish(); } catch (_) {}
    closeModal();
    document.body.classList.remove('quiz-open');
    const cb = s.onDone;
    const resolve = s.resolve;
    clearInterval(s.timer);
    document.removeEventListener('keydown', s.keyHandler);
    session = null;
    if (cb) { try { cb(result); } catch (_) {} }
    if (resolve) resolve(result);
  });
}
