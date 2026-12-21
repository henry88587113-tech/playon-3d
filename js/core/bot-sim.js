/**
 * bot-sim.js — 🤖 PLAY ON 3D 간편 대결 '빈자리 AI 봇 채우기' 공용 순수 로직 (Firestore 없음 · 0원)
 *
 * · 방 문서(playon3d_rooms)의 participants 안에 사람과 같은 모양의 봇 참가자(bot:true)를 넣습니다.
 *   → 봇 uid = bot-01..bot-30, 이름 = AI 01.. (언어 중립 · 화면에서는 🤖 로 구분)
 * · 봇 구성·정답률·응답 간격·점수는 모두 (방 seed + 봇 uid + 문제 번호)로 결정론적입니다.
 *   → 방장이 새로고침·재접속해도 같은 시점의 점수가 똑같이 계산되고, 방장 1곳에서만 돌려 중복 실행이 없습니다.
 * · 점수식은 사람과 동일: 정답이면 100 + round(50 × 남은 시간 비율), 오답 0점.
 * · Firestore 쓰기는 방장이 BOT_FLUSH_MS(2.5초)마다 문서 1개(participants 배열)로 묶어 씁니다.
 */
export const MAX_TEAMS = 16;
export const MAX_TEAM_PLAYERS = 32;
export const BOT_FLUSH_MS = 2500;   // 봇 점수 배치 쓰기 주기 (봇 26명 → 2.5초에 방 문서 1개만)
export const BOT_TICK_MS = 500;

export function teamNamesFor(count) {
  const n = Math.max(0, Math.min(26, Number(count) || 0));
  return Array.from({ length: n }, (_, i) => `${String.fromCharCode(65 + i)}팀`);
}

export function teamNameAt(teamNames, teamIndex) {
  const i = Math.max(0, Number(teamIndex) || 0);
  if (Array.isArray(teamNames) && teamNames[i]) return teamNames[i];
  return teamNamesFor(i + 1)[i % 26] || 'A팀';
}

export function botName(seq) { return `AI ${String(seq).padStart(2, '0')}`; }
export function botUid(seq) { return `bot-${String(seq).padStart(2, '0')}`; }

export function makeBotParticipant(seq, team, now) {
  const name = botName(seq);
  return {
    uid: botUid(seq), name, displayName: name,
    team: team == null ? null : Number(team),
    score: 0, correct: 0, answered: 0, progress: 0,
    joinedAt: Number(now) || Date.now(), bot: true,
  };
}

/** 모드별 최대 팀 수 (2:2 → 16팀/32명, 3:3 → 10팀/30명, 1:1 → 2명 고정, 30명 → 팀 없음) */
export function maxTeamsForMode(modeInfo) {
  if (!modeInfo || !modeInfo.teams) return 0;
  if (modeInfo.id === '1v1') return 2;
  return Math.min(MAX_TEAMS, Math.floor(MAX_TEAM_PLAYERS / modeInfo.teamSize));
}

// ---------------- 결정론적 난수 (seed + 봇 uid + 문제 번호) ----------------
function mulberry32(a) {
  let t = (Number(a) || 1) >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rngFor(seed, uid, qIndex, salt) {
  const a = (Number(seed) || 1) >>> 0;
  const h = (hashStr(uid) ^ Math.imul((Number(qIndex) || 0) + 1, 0x9E3779B1) ^ Math.imul((Number(salt) || 0) + 1, 0x85EBCA6B) ^ a) >>> 0;
  return mulberry32(h || 1);
}

/** 봇 실력 프로필 — 정답률 42%~92%, 응답 속도 0.72~1.27배로 사람마다 다르게 */
export function botProfile(seed, uid) {
  const rnd = rngFor(seed, uid, 97, 11);
  const skill = rnd();
  const pace = 0.72 + 0.55 * rnd();
  return { accuracy: 0.42 + 0.5 * skill, pace };
}

/** q번 문제에서 이 봇이 답하는 시각(문제 시작 후 ms) · 정답 여부 · 획득 점수 */
export function botAnswerFor(seed, uid, qIndex, perQMs) {
  const per = Number(perQMs) || 6000;
  const prof = botProfile(seed, uid);
  const rnd = rngFor(seed, uid, qIndex, 3);
  const rndA = rnd();
  const rndC = rnd();
  const span = Math.max(600, per - 1300);
  let delay = Math.round(800 + span * Math.min(1, Math.max(0, rndA * prof.pace)));
  delay = Math.min(per - 250, Math.max(500, delay));
  const correct = rndC < prof.accuracy;
  const ratio = Math.max(0, Math.min(1, (per - delay) / per));
  const pts = correct ? 100 + Math.round(50 * ratio) : 0;
  return { delayMs: delay, correct, pts };
}

function clampPct(v) { return Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10)); }

/**
 * 지금 시각(now) 기준으로 봇들이 가져야 할 점수 상태 { uid: { score, correct, answered, progress } }.
 * 방장 클라이언트가 이 값을 계산해 바뀐 봇만 Firestore 에 한 문서로 묶어 저장합니다.
 */
export function computeBotStates(room, now = Date.now()) {
  const out = {};
  if (!room || !Array.isArray(room.participants)) return out;
  const bots = room.participants.filter((p) => p && p.bot);
  if (!bots.length) return out;
  const qCount = Number(room.qCount) || 5;
  const perQMs = Number(room.perQMs) || 6000;
  const countdownMs = Number(room.countdownMs) || 3000;
  const seed = Number(room.seed) || 0;
  const running = room.status === 'live' || room.status === 'finished';
  const elapsed = running && room.startedAt ? Math.max(0, now - Number(room.startedAt)) : 0;
  bots.forEach((bot) => {
    let score = 0, correct = 0, answered = 0;
    if (running && elapsed > countdownMs) {
      for (let q = 0; q < qCount; q++) {
        const qStart = countdownMs + q * perQMs;
        const ans = botAnswerFor(seed, bot.uid, q, perQMs);
        if (elapsed >= qStart + ans.delayMs) {
          answered += 1;
          if (ans.correct) { correct += 1; score += ans.pts; }
        }
      }
    }
    out[bot.uid] = { score, correct, answered, progress: clampPct((answered / qCount) * 100) };
  });
  return out;
}

/** 방에 저장된 봇 점수와 이상적 상태를 비교 → 바뀐 봇만 패치 목록으로 */
export function diffBotPatches(room, states) {
  const patches = [];
  if (!room || !Array.isArray(room.participants) || !states) return patches;
  room.participants.forEach((p) => {
    if (!p || !p.bot) return;
    const d = states[p.uid];
    if (!d) return;
    if (Number(p.score || 0) !== d.score || Number(p.correct || 0) !== d.correct
      || Number(p.answered || 0) !== d.answered || Number(p.progress || 0) !== d.progress) {
      patches.push({ uid: p.uid, ...d });
    }
  });
  return patches;
}
