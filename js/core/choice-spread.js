// PLAY ON 3D — 객관식 보기 순서 셔플 + 정답 위치 균형 배치 (순수 함수 · ₩0)
//
// 왜 필요한가 (2026-12-24 5대 사이트 전수조사 CRITICAL)
//   · 내장 문제은행(BUILTIN / QEN)은 정답이 options[0](①)에 89.9% 몰려 있다.
//   · 대회·퀵방(live-room)은 문제 순서만 seed 로 섞고 보기는 그대로 내보냈다 → 참가자 전원이 ①만 눌러도 정답.
//   · 일반 퀴즈(quiz-engine)는 보기를 먼저 섞은 뒤 localizeQuestion 이 QEN 원문 보기로 덮어써서
//     비한국어(EN·JA·ZH·VI·ID·ES)에서 셔플이 무효였다 → 번역 후 셔플로 순서를 고친다.
//
// 지켜지는 것
//   · 정답은 문자열(q.answer)로 판정한다 — options 배열만 새 순서로 바꾸므로 채점·해설은 그대로 맞는다.
//   · rand 를 주입받는다 — live-room 은 방 seed 의 mulberry32 를 넘겨 같은 방 → 모든 기기에서 같은 보기 순서.
//   · OX·빈칸·단어배열은 건드리지 않는다(객관식 mcq 만).
//   · "위 모두", "①과 ② 모두 맞다" 처럼 위치를 가리키는 보기가 있으면 그 문항은 고정한다.

const POSITIONAL_OPTION_RE = /^(위\s*(의\s*)?모두|모두\s*(맞|옳|해당|정답|고르)|앞의\s*(모두|것)|보기\s*모두|전부\s*(맞|옳|해당)|①|②|③|④|ㄱ|ㄴ|ㄷ|ㄹ)\s*.{0,12}(모두|맞|옳)/;

export function isPositionalOption(opt) {
  return POSITIONAL_OPTION_RE.test(String(opt ?? '').trim());
}

/** Fisher–Yates 셔플 — 원본을 건드리지 않고 새 배열을 돌려준다 */
export function shuffleFisherYates(list, rand = Math.random) {
  const out = [...(list || [])];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function hasRunLongerThan(seq, maxRun) {
  let run = 1;
  for (let i = 1; i < seq.length; i += 1) {
    if (seq[i] === seq[i - 1]) {
      run += 1;
      if (run > maxRun) return true;
    } else {
      run = 1;
    }
  }
  return false;
}

/** 정답 위치 목록 — ①~④ 횟수를 최대한 같게 나누고 같은 번호가 maxRun 개를 넘어 연달아 나오지 않게 섞는다 */
export function balancedAnswerPositions(count, slotCount = 4, rand = Math.random, maxRun = 4) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n <= 0) return [];
  const k = Math.max(2, Math.min(4, Math.floor(Number(slotCount) || 4)));
  const base = Math.floor(n / k);
  const rem = n % k;
  const make = () => {
    const counts = Array(k).fill(base);
    const pick = shuffleFisherYates([...Array(k).keys()], rand);
    pick.slice(0, rem).forEach((i) => { counts[i] += 1; });
    const bag = [];
    counts.forEach((c, i) => { for (let j = 0; j < c; j += 1) bag.push(i); });
    return shuffleFisherYates(bag, rand);
  };
  let seq = make();
  for (let tries = 0; tries < 80 && hasRunLongerThan(seq, maxRun); tries += 1) seq = make();
  if (hasRunLongerThan(seq, maxRun)) {
    for (let i = 1; i < seq.length; i += 1) {
      if (seq[i] === seq[i - 1]) {
        const j = seq.findIndex((v, x) => x > i && v !== seq[i]);
        if (j > i) [seq[i], seq[j]] = [seq[j], seq[i]];
      }
    }
  }
  return seq;
}

function isChoiceQuestion(q) {
  return !!(q && q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 2);
}

/**
 * 객관식 문항의 보기를 Fisher–Yates 로 섞고 정답이 ①~④에 고르게 퍼지도록 위치를 잡아 준다.
 * @param {Array} questions 문항 배열 (원본 불변)
 * @param {() => number} rand 0~1 난수 함수
 * @param {{maxRun?: number}} opts
 */
export function spreadChoiceOptions(questions, rand = Math.random, opts = {}) {
  const maxRun = Number.isFinite(opts.maxRun) ? opts.maxRun : 4;
  const list = Array.isArray(questions) ? questions : [];
  const out = list.map((q) => (q && typeof q === 'object' ? { ...q } : q));
  const targets = [];
  out.forEach((q, idx) => {
    if (isChoiceQuestion(q)) {
      if ((q.options || []).some(isPositionalOption)) return;
      targets.push(idx);
    }
  });
  if (!targets.length) return out;
  const maxSlots = Math.min(4, Math.max(...targets.map((i) => out[i].options.length)));
  const positions = balancedAnswerPositions(targets.length, maxSlots, rand, maxRun);
  targets.forEach((qi, n) => {
    const q = out[qi];
    const shuffled = shuffleFisherYates(q.options, rand);
    const target = Math.min(positions[n], shuffled.length - 1);
    const ai = shuffled.indexOf(q.answer);
    if (ai >= 0 && ai !== target) {
      [shuffled[ai], shuffled[target]] = [shuffled[target], shuffled[ai]];
    }
    q.options = shuffled;
  });
  return out;
}

/** 정답 위치 분포 통계 — { counts:[a,b,c,d], maxShare, maxRun } (검사·리포트용) */
export function answerPositionStats(questions) {
  const counts = [0, 0, 0, 0];
  let run = 0;
  let prev = -1;
  let maxRun = 0;
  let total = 0;
  (questions || []).forEach((q) => {
    if (!isChoiceQuestion(q)) return;
    const p = q.options.indexOf(q.answer);
    if (p < 0) return;
    counts[Math.min(3, p)] += 1;
    total += 1;
    if (p === prev) run += 1; else { run = 1; prev = p; }
    if (run > maxRun) maxRun = run;
  });
  const maxShare = total ? Math.max(...counts) / total : 0;
  return { counts, total, maxShare: Math.round(maxShare * 1000) / 1000, maxRun };
}
