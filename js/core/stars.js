// PLAY ON 3D — 미니게임 별 3개 평가 · 난이도 설정 · 최고 기록(localStorage)
// · 별 3개: [성공] + 완료 시간 · 게임 점수 · 퀴즈 정확도 기준 (난이도마다 기준이 달라요)
// · 난이도: 쉬움 / 보통 / 어려움 — 게임 시작 전 게이트에서 선택, 게임별 마지막 선택을 기억합니다
// · 최고 기록: 게임별 · 난이도별 최고 별/점수를 브라우저(localStorage)에 저장합니다 (0원 · 서버 없음)
import { t } from './i18n.js?v=20261223-admin-broadcast1';

export const DIFFS = ['easy', 'normal', 'hard'];
export const DIFF_KO = { easy: '쉬움', normal: '보통', hard: '어려움' };
export const DIFF_EMOJI = { easy: '🟢', normal: '🟡', hard: '🔴' };

// 자주 쓰는 난이도 배율 (인덱스: 0 쉬움 · 1 보통 · 2 어려움)
export const DIFF3 = {
  rival: [0.86, 1, 1.14],   // 라이벌 속도 배율
  hurdleHit: [0.6, 0.9, 1.2], // 허들 충돌 시 감속
  hurdleCap: [3.2, 2.6, 2.0], // 허들 충돌 직후 최대 속도
  gourdBalls: [12, 10, 8],    // 박 터뜨리기 공 개수
  wrongPen: [10, 20, 40],     // 오답/순서 실수 감점
  escapeLimit: [150, 120, 90], // 방탈출 제한 시간(초)
  escapeWrong: [10, 20, 30],  // 방탈출 오답 감점
  cookFly: [2.0, 2.4, 3.0],   // 재료가 날아가는 속도
  basketballWindow: [0.22, 0.16, 0.11], // 농구 초록 구간 반폭
  basketballSpeed: [0.7, 0.85, 1.05],   // 농구 타이밍 바 속도
  soccerKeeper: [1.7, 2.3, 2.9],        // 골키퍼 속도
  soccerCatch: [1.05, 1.25, 1.5],       // 골키퍼 선방 범위
  soccerAttempts: [4, 4, 3],            // 축구 슛 기회
  swimRivals: [[2.4, 2.0], [3.1, 2.7], [3.8, 3.3]], // 수영 라이벌 속도
  bowlTarget: [6, 7, 8],                // 볼링 목표 핀
  bowlThrows: [3, 2, 2],                // 볼링 굴리기 기회
  bowlPowerTol: [0.65, 1, 1.5],         // 볼링 파워 관대함(낮을수록 관대)
  bowlDirPen: [2.5, 3.5, 4.5],          // 볼링 방향 이탈 감점
};

// 별 기준: [쉬움, 보통, 어려움]
// 1★ = 성공 · 2★ = 성공 + 점수(score2) + 정확도(acc2%) + 시간(time2초 이내)
// 3★ = 성공 + 점수(score3) + 정확도(acc3%) + 시간(time3초 이내)
// time 이 null 이면 시간 기준 없음 · 퀴즈를 안 낸 게임(asked=0)이면 정확도 기준은 자동 통과
export const STAR_RULES = {
  run100:      { score2: [720, 850, 750],    score3: [1000, 1120, 1050], time2: [18, 16, 15],   time3: [13.5, 12, 11],    acc2: 50, acc3: 80 },
  hurdle:      { score2: [800, 900, 820],    score3: [1200, 1250, 1220], time2: [15, 13, 12],   time3: [10, 9.5, 9],      acc2: 50, acc3: 80 },
  relay:       { score2: [700, 780, 700],    score3: [1100, 1200, 1150], time2: [16, 15, 14],   time3: [12.5, 11.5, 10.8], acc2: 50, acc3: 80 },
  gourd:       { score2: [465, 435, 385],    score3: [510, 480, 430],    time2: null,           time3: null,              acc2: 50, acc3: 80 },
  escape:      { score2: [640, 760, 880],    score3: [1015, 1070, 1125], time2: [70, 60, 50],   time3: [40, 35, 30],      acc2: 50, acc3: 80 },
  cooking:     { score2: [1000, 1020, 1000], score3: [1090, 1100, 1100], time2: [16, 14, 12],   time3: [7, 6, 5.5],       acc2: 50, acc3: 80 },
  convenience: { score2: [980, 1000, 960],   score3: [1060, 1090, 1040], time2: [14, 12, 10],   time3: [7, 6, 5],         acc2: 50, acc3: 80 },
  basketball:  { score2: [1100, 1100, 1050], score3: [1230, 1230, 1230], time2: [20, 18, 16],   time3: [10, 9, 8],        acc2: 50, acc3: 80 },
  soccer:      { score2: [1100, 1100, 1060], score3: [1240, 1240, 1250], time2: [18, 16, 14],   time3: [9, 8, 7.5],       acc2: 50, acc3: 80 },
  swimming:    { score2: [1050, 1100, 1020], score3: [1250, 1300, 1240], time2: [16, 14, 12],   time3: [8, 7, 6.5],       acc2: 50, acc3: 80 },
  bowling:     { score2: [1200, 1300, 1300], score3: [1440, 1480, 1520], time2: [18, 16, 14],   time3: [9, 8, 7.5],       acc2: 50, acc3: 80 },
};

const DIFF_KEY = 'p3d.difficulty.v1';
const STAR_KEY = 'p3d.stars.v1';

export function diffIdx(d) { const i = DIFFS.indexOf(d); return i < 0 ? 1 : i; }
export function diffLabel(d) { return t(DIFF_KO[d] || DIFF_KO.normal); }
export function diffBadge(d) { return `${DIFF_EMOJI[d] || DIFF_EMOJI.normal} ${diffLabel(d)}`; }

function readMap(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; }
}
function writeMap(key, map) { try { localStorage.setItem(key, JSON.stringify(map)); } catch (_) {} }

export function getDifficulty(gameId) {
  const m = readMap(DIFF_KEY);
  return DIFFS.includes(m[gameId]) ? m[gameId] : 'normal';
}
export function setDifficulty(gameId, d) {
  if (!DIFFS.includes(d)) return;
  const m = readMap(DIFF_KEY);
  m[gameId] = d;
  writeMap(DIFF_KEY, m);
}

export function loadBestAll() { return readMap(STAR_KEY); }
export function getBest(gameId, difficulty) {
  const g = loadBestAll()[gameId];
  const b = g && typeof g === 'object' ? g[difficulty] : null;
  if (!b || typeof b !== 'object') return null;
  return { stars: Math.max(0, Math.min(3, Number(b.stars) || 0)), score: Math.max(0, Number(b.score) || 0), timeSec: Math.max(0, Number(b.timeSec) || 0), at: Number(b.at) || 0 };
}

// 최고 기록 갱신: 별이 더 많거나 · 별이 같고 점수가 높거나 · 둘 다 같고 더 빠르면 갱신
export function saveBest(gameId, difficulty, rec = {}) {
  const all = loadBestAll();
  const g = (all[gameId] && typeof all[gameId] === 'object') ? all[gameId] : (all[gameId] = {});
  const prev = getBest(gameId, difficulty);
  const stars = Math.max(0, Math.min(3, Number(rec.stars) || 0));
  const score = Math.max(0, Math.round(Number(rec.score) || 0));
  const timeSec = Math.max(0, Number(rec.timeSec) || 0);
  const hasTime = timeSec > 0 && prev && prev.timeSec > 0;
  const better = stars > 0 && (!prev
    || stars > prev.stars
    || (stars === prev.stars && score > prev.score)
    || (stars === prev.stars && score === prev.score && hasTime && timeSec < prev.timeSec));
  let best = prev || { stars: 0, score: 0, timeSec: 0, at: 0 };
  if (better) {
    best = { stars, score, timeSec: +timeSec.toFixed(2), at: Date.now() };
    g[difficulty] = best;
    writeMap(STAR_KEY, all);
  }
  return { best, isNew: better };
}

// 별 3개 평가 — result(ctx.finish로 온 결과)와 quiz({asked, correct})로 계산
export function computeStars(gameId, difficulty, result = {}, quiz = {}) {
  const rule = STAR_RULES[gameId] || null;
  const di = diffIdx(difficulty);
  const success = !!result.success;
  const score = Math.round(Number(result.gameScore) || 0);
  const timeSec = Math.max(0, (Number(result.timeMs) || 0) / 1000);
  const asked = Math.max(0, Number(quiz.asked) || 0);
  const correct = Math.max(0, Number(quiz.correct) || 0);
  const acc = asked ? Math.round((correct / asked) * 100) : null;

  const lv = rule ? {
    score2: rule.score2[di], score3: rule.score3[di],
    time2: rule.time2 ? rule.time2[di] : null, time3: rule.time3 ? rule.time3[di] : null,
    acc2: rule.acc2, acc3: rule.acc3,
  } : { score2: 0, score3: Infinity, time2: null, time3: null, acc2: 0, acc3: 100 };

  const meets = (scoreMin, accMin, timeMax) => success
    && score >= scoreMin
    && (acc == null || acc >= accMin)
    && (timeMax == null || timeSec <= timeMax);

  let stars = 0;
  if (success) {
    stars = 1;
    if (meets(lv.score2, lv.acc2, lv.time2)) stars = 2;
    if (meets(lv.score3, lv.acc3, lv.time3)) stars = 3;
  }

  // 다음 별 목표 (1★→2★, 2★→3★). 3★ 달성 시 null
  let next = null;
  if (stars < 3) {
    const tgt = stars === 0 ? 1 : stars + 1;
    if (tgt === 1) next = { stars: 1, score: 0, acc: null, time: null };
    else if (tgt === 2) next = { stars: 2, score: lv.score2, acc: asked ? lv.acc2 : null, time: lv.time2 };
    else next = { stars: 3, score: lv.score3, acc: asked ? lv.acc3 : null, time: lv.time3 };
  }

  return { stars, success, score, timeSec: +timeSec.toFixed(2), acc, asked, correct, rule: lv, next };
}
