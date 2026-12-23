// PLAY ON 3D — 🏆 3D 대회 · 반 대항전 (로컬 저장 + 결정론적 시연 시뮬레이션)
// · 1차는 서버 없는 0원(standalone) 모드: 이 브라우저(localStorage)에 방을 저장하고,
//   시연 경기는 startedAt 기준 '경과 시간'만으로 점수·진행률을 계산하므로
//   새로고침(F5)·뒤로가기 후에도 같은 흐름이 그대로 이어집니다. (결정론적 = 화면 깜빡임·역행 없음)
// · 2차에서 Firebase Realtime Database 어댑터로 바꾸면 다기기 30명 실시간 동기화로 그대로 확장됩니다.
//   (어댑터 경계는 js/core/realtime.js 참고 — 이 파일은 저장/계산만 담당)

export const TOURN_MODES = [
  { id: '1v1', short: '1:1', label: '1:1 개인전', emoji: '🥊', players: 2, teams: 2, teamSize: 1, durationMs: 15000 },
  { id: '2v2', short: '2:2', label: '2:2 팀전', emoji: '🤝', players: 4, teams: 2, teamSize: 2, durationMs: 18000 },
  { id: '3v3', short: '3:3', label: '3:3 팀전', emoji: '🛡️', players: 6, teams: 2, teamSize: 3, durationMs: 20000 },
  { id: '30', short: '30명', label: '다수 단체전 (최대 30명)', emoji: '🏟️', players: 30, teams: 0, teamSize: 1, durationMs: 24000 },
];
export const TOURN_MODE_MAP = Object.fromEntries(TOURN_MODES.map((m) => [m.id, m]));

export const TOURN_SPACES = [
  { id: 'dokdo', emoji: '🇰🇷', accent: '#0e8f7a', img: './assets/hub/dokdo.jpg' },
  { id: 'malmun', emoji: '☕', accent: '#b8672a', img: './assets/hub/malmun.jpg' },
  { id: 'younggo', emoji: '🎓', accent: '#2f5be0', img: './assets/hub/younggo.jpg' },
  { id: 'hangyeore', emoji: '🏫', accent: '#0f8a55', img: './assets/hub/hangyeore.jpg?v=20261220-hy2' },
  { id: 'uiwang', emoji: '🏛️', accent: '#b02a52', img: './assets/hub/uiwang.jpg?v=20261220-uiwang2' },
];
export const TOURN_SPACE_MAP = Object.fromEntries(TOURN_SPACES.map((s) => [s.id, s]));

// 경기장·모드 이름 (7개국어 — 캐스터 멘트·동적 문구용)
const SPACE_I18N = {
  dokdo: { ko: '독도', en: 'Dokdo', ja: '独島', zh: '独岛', vi: 'Dokdo', id: 'Dokdo', es: 'Dokdo' },
  malmun: { ko: '말문클릭', en: 'Malmun Click', ja: 'マルムンクリック', zh: 'Malmun Click', vi: 'Malmun Click', id: 'Malmun Click', es: 'Malmun Click' },
  younggo: { ko: '영고', en: 'Younggo', ja: 'ヨンゴ', zh: '永高', vi: 'Younggo', id: 'Younggo', es: 'Younggo' },
  hangyeore: { ko: '한겨레중', en: 'Hangyeore Middle School', ja: 'ハンギョレ中', zh: '韩겨레中学', vi: 'THCS Hangyeore', id: 'SMP Hangyeore', es: 'Instituto Hangyeore' },
  uiwang: { ko: '의왕수련관', en: 'Uiwang Youth Center', ja: '義王修練館', zh: '议旺修炼馆', vi: 'Trung tâm Uiwang', id: 'Pusat Uiwang', es: 'Centro de Uiwang' },
};
const MODE_I18N = {
  '1v1': { ko: '1:1 개인전', en: '1v1 Duel', ja: '1:1 個人戦', zh: '1:1 个人赛', vi: 'Đấu 1:1', id: 'Duel 1v1', es: 'Duelo 1v1' },
  '2v2': { ko: '2:2 팀전', en: '2v2 Team Battle', ja: '2:2 チーム戦', zh: '2:2 团队赛', vi: 'Đồng đội 2:2', id: 'Tim 2v2', es: 'Equipos 2v2' },
  '3v3': { ko: '3:3 팀전', en: '3v3 Team Battle', ja: '3:3 チーム戦', zh: '3:3 团队赛', vi: 'Đồng đội 3:3', id: 'Tim 3v3', es: 'Equipos 3v3' },
  '30': { ko: '30명 단체전', en: '30-Player Showdown', ja: '30人団体戦', zh: '30人团体赛', vi: 'Đấu đồng đội 30 người', id: 'Pertandingan 30 Pemain', es: 'Competencia de 30' },
};
const LANG_KEYS = ['ko', 'en', 'ja', 'zh', 'vi', 'id', 'es'];

export function spaceName(id, lang = 'ko') {
  const row = SPACE_I18N[id] || SPACE_I18N.dokdo;
  return row[lang] || row.ko;
}
export function modeName(id, lang = 'ko') {
  const row = MODE_I18N[id] || MODE_I18N['3v3'];
  return row[lang] || row.ko;
}

// 팀 이름(A팀·B팀·C팀 … 최대 P팀) 7개국어 — 캐스터 멘트·중계 헤더용
const TEAM_WORDS = { ko: '팀', en: 'Team', ja: 'チーム', zh: '队', vi: 'Đội', id: 'Tim', es: 'Equipo' };
export function teamName(name, lang = 'ko') {
  const s = String(name == null ? '' : name).trim();
  const m = /^([A-Z])팀?$/.exec(s);
  if (!m) return name;
  const letter = m[1];
  const L = LANG_KEYS.includes(lang) ? lang : 'ko';
  if (L === 'ko') return `${letter}팀`;
  const w = TEAM_WORDS[L] || 'Team';
  return (L === 'ja' || L === 'zh') ? `${letter}${w}` : `${w} ${letter}`;
}

// ---------------- 저장소 ----------------
const K = { rooms: 'p3d.tournaments.v1', last: 'p3d.tournaments.last.v1' };
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function read(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}
function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }

export function getAllTournaments() { return read(K.rooms, {}); }
export function listTournaments() {
  return Object.values(getAllTournaments()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
export function getTournament(code) {
  if (!code) return null;
  return getAllTournaments()[String(code).toUpperCase()] || null;
}
function makeTournCode() {
  const all = getAllTournaments();
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  } while (all[code]);
  return code;
}
const chan = (code) => { try { return new BroadcastChannel('p3d-tourn-' + code); } catch (_) { return null; } };

export function saveTournament(room) {
  const all = getAllTournaments();
  all[room.code] = room;
  const keys = Object.keys(all);
  if (keys.length > 20) {
    keys.sort((a, b) => (all[a].createdAt || 0) - (all[b].createdAt || 0));
    keys.slice(0, keys.length - 20).forEach((k) => delete all[k]);
  }
  write(K.rooms, all);
  try { const ch = chan(room.code); if (ch) { ch.postMessage({ code: room.code, ts: Date.now() }); ch.close(); } } catch (_) {}
  return room;
}
export function setLastTournCode(code) { write(K.last, code || ''); }
export function getLastTournCode() { return read(K.last, ''); }

export function subscribeTournament(code, fn) {
  const onStorage = (e) => { if (e.key === K.rooms || e.key === null) { try { fn(); } catch (_) {} } };
  window.addEventListener('storage', onStorage);
  let ch = null;
  try {
    ch = new BroadcastChannel('p3d-tourn-' + code);
    ch.onmessage = () => { try { fn(); } catch (_) {} };
  } catch (_) {}
  return () => { window.removeEventListener('storage', onStorage); try { ch && ch.close(); } catch (_) {} };
}

// ---------------- 방 만들기 ----------------
const DEMO_NAMES = [
  '김민준', '이서연', '박지우', '최도윤', '정하은', '강시우', '윤지호', '임하린', '한예준', '오채원',
  '서지안', '신우진', '권하윤', '황도현', '안서윤', '송예린', '전시우', '홍채은', '유건우', '고은설',
  '문지환', '양아린', '손태윤', '배수아', '백준서', '허윤서', '남도윤', '심가은', '노은우', '장하린',
];

function buildParticipants(modeId, seed) {
  const mode = TOURN_MODE_MAP[modeId] || TOURN_MODE_MAP['3v3'];
  const n = mode.players;
  // 이름 순서를 seed로 섞어 방마다 구성이 조금씩 달라지게
  const names = DEMO_NAMES.slice(0, n);
  const order = names.map((name, i) => ({ name, k: Math.abs(Math.sin((seed || 1) * 0.137 + i * 1.91)) })).sort((a, b) => a.k - b.k);
  return order.map((row, i) => ({
    id: 'p' + (i + 1),
    idx: i,
    name: row.name,
    team: mode.teams ? (i < mode.teamSize ? 0 : 1) : null,
  }));
}

export function createTournament({ kind = 'class', mode = '3v3', space = 'dokdo', name = '', language = '', placeId = '', placeLabel = '', launchUrl = '' } = {}) {
  const m = TOURN_MODE_MAP[mode] ? mode : '3v3';
  const sp = TOURN_SPACE_MAP[space] ? space : 'dokdo';
  const seed = Math.floor(Math.random() * 1e9) + 7;
  const room = {
    code: makeTournCode(),
    kind: kind === 'official' ? 'official' : 'class',
    mode: m, space: sp,
    // 🧭 3단계 통합 방 만들기 미리보기 선택값 (2026-12-24 · 로컬 시연 방)
    language: String(language || ''), placeId: String(placeId || ''), placeLabel: String(placeLabel || ''), launchUrl: String(launchUrl || ''),
    name: (name || '').trim().slice(0, 30) || '우리 반',
    createdAt: Date.now(), startedAt: 0, finishedAt: 0, status: 'ready', seed,
    durationMs: TOURN_MODE_MAP[m].durationMs,
    teamNames: TOURN_MODE_MAP[m].teams ? ['A팀', 'B팀'] : [],
    participants: buildParticipants(m, seed),
    demo: true, adapter: 'local',
  };
  saveTournament(room);
  setLastTournCode(room.code);
  return room;
}

// 시연 경기 시작 / 종료 / 초기화
export function startTournamentDemo(code) {
  const room = getTournament(code);
  if (!room) return null;
  room.startedAt = Date.now();
  room.finishedAt = 0;
  room.status = 'live';
  room.seed = Math.floor(Math.random() * 1e9) + 7;
  room.teamNames = TOURN_MODE_MAP[room.mode]?.teams ? ['A팀', 'B팀'] : [];
  room.participants = buildParticipants(room.mode, room.seed);
  saveTournament(room);
  return room;
}
export function finishTournament(code) {
  const room = getTournament(code);
  if (!room || room.status === 'finished') return room;
  room.status = 'finished';
  room.finishedAt = Date.now();
  saveTournament(room);
  return room;
}
export function resetTournament(code) {
  const room = getTournament(code);
  if (!room) return null;
  room.status = 'ready';
  room.startedAt = 0;
  room.finishedAt = 0;
  saveTournament(room);
  return room;
}

// 미리보기용(저장하지 않는 임시 방) — #/broadcast?mode=3v3&space=dokdo&official=1
export function makePreviewRoom({ mode = '3v3', space = 'dokdo', official = false } = {}) {
  const m = TOURN_MODE_MAP[mode] ? mode : '3v3';
  const sp = TOURN_SPACE_MAP[space] ? space : 'dokdo';
  let h = 7;
  const key = m + sp + (official ? '1' : '0');
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 999999937;
  return {
    code: 'PREV', kind: official ? 'official' : 'class', mode: m, space: sp,
    name: official ? '배틀링고 × PLAY ON 3D 공식 대회' : '반 대항전 미리보기',
    createdAt: Date.now(), startedAt: 0, finishedAt: 0, status: 'ready', seed: h,
    durationMs: TOURN_MODE_MAP[m].durationMs,
    teamNames: TOURN_MODE_MAP[m].teams ? ['A팀', 'B팀'] : [],
    participants: buildParticipants(m, h),
    demo: true, adapter: 'local', preview: true,
  };
}

export function joinUrl(room) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/tournaments?room=${room.code}`;
}
export function broadcastUrl(room) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/broadcast?code=${room.code}`;
}

// ---------------- 결정론적 시연 시뮬레이션 ----------------
function hash01(a, b, c) {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

export function simulate(room, now = Date.now()) {
  const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['3v3'];
  const durationMs = Math.max(4000, Number(room.durationMs) || mode.durationMs);
  const live = room.status === 'live' || room.status === 'finished';
  const rawElapsed = live && room.startedAt ? Math.max(0, now - room.startedAt) : 0;
  const elapsedMs = Math.min(rawElapsed, durationMs);
  const tSec = elapsedMs / 1000;
  const seed = Number(room.seed) || 1;
  const parts = Array.isArray(room.participants) ? room.participants : [];

  const rows = parts.map((p, i) => {
    const r = hash01(seed, i + 1, 0.37);
    const finishSec = (durationMs / 1000) * (0.6 + 0.36 * r); // 참가자마다 60%~96% 시점에 완주
    const whole = Math.floor(tSec);
    let acc = 0;
    for (let s = 0; s < whole; s++) acc += 0.55 + 0.9 * hash01(seed + (i + 1) * 13, s + 1, 0.5);
    acc += (tSec - whole) * (0.55 + 0.9 * hash01(seed + (i + 1) * 13, whole + 1, 0.5));
    let progress = Math.min(100, (acc / finishSec) * 100);
    if (room.status === 'finished') progress = 100;
    const finished = progress >= 99.999;
    const correct = Math.min(8, Math.floor(progress / 12.5));
    const score = Math.round(progress * 10 + correct * 5 + (finished ? 50 : 0));
    return {
      id: p.id, idx: i, name: p.name, team: p.team,
      progress: Math.round(progress * 10) / 10, score, correct, finished,
      finishMs: Math.round(finishSec * 1000),
    };
  });

  const ranked = rows.slice().sort((a, b) => (b.score - a.score) || (a.finishMs - b.finishMs) || (a.idx - b.idx));
  ranked.forEach((r, k) => { r.rank = k + 1; });

  let teams = [];
  if (mode.teams) {
    const map = {};
    rows.forEach((r) => {
      const k = r.team == null ? 0 : r.team;
      const tm = map[k] || (map[k] = { team: k, count: 0, score: 0, progressSum: 0, finished: 0 });
      tm.count += 1; tm.score += r.score; tm.progressSum += r.progress; if (r.finished) tm.finished += 1;
    });
    teams = Object.values(map).map((tm) => ({
      ...tm,
      name: room.teamNames?.[tm.team] || (tm.team === 0 ? 'A팀' : 'B팀'),
      progress: Math.round((tm.progressSum / Math.max(1, tm.count)) * 10) / 10,
    })).sort((a, b) => (b.score - a.score) || (b.progress - a.progress) || (a.team - b.team));
    teams.forEach((tm, k) => { tm.rank = k + 1; });
  }

  const allFinished = rows.length > 0 && rows.every((r) => r.finished);
  const isDone = room.status === 'finished' || allFinished || (live && rawElapsed >= durationMs);
  const remainingMs = isDone ? 0 : Math.max(0, durationMs - rawElapsed);
  const finishedCount = rows.filter((r) => r.finished).length;
  return {
    live, isDone, elapsedMs, durationMs, remainingMs, total: rows.length, finishedCount,
    rows: ranked, ranked, teams, leader: ranked[0] || null, leaderTeam: teams[0] || null,
  };
}

// ---------------- AI 캐스터 한 줄 멘트 (7개국어) ----------------
const CASTER = {
  ko: {
    ready: ['경기장 준비 완료! 선수들이 출발선에 섰습니다. 곧 시연 경기가 시작됩니다.'],
    intro: ['자, {space} 경기장에서 {mode} 시연 경기가 시작됐습니다! {n}명의 선수가 출발선을 박차고 나옵니다!'],
    lead: [
      '{name} 선수가 {p}%로 앞서갑니다! 현재 {score}점으로 1위입니다!',
      '{name} 선수 선두 유지! {score}점, 흐름이 뜨겁습니다!',
      '1위는 {name} 선수! 진행률 {p}%, 관중석이 들썩입니다!',
    ],
    teamLead: [
      '{team}이 총점 {score}점으로 앞서고 있습니다!',
      '{team} 리드! {score}점으로 경기를 주도합니다!',
    ],
    leadChange: ['선두가 바뀌었습니다! {name} 선수가 {p}%로 1위로 올라섭니다!'],
    close: [
      '결승선이 눈앞입니다! {name} 선수 {p}%, 마지막 스퍼트!',
      '막판 승부! {name} 선수가 {p}%로 쫓아옵니다. 아직 끝나지 않았습니다!',
    ],
    finish: ['우승은 {winner}! {score}점으로 정상에 올랐습니다! 축하합니다!'],
    finishTeam: ['{winner} 팀 우승! 총점 {score}점으로 정상을 차지했습니다! 축하합니다!'],
  },
  en: {
    ready: ['Arena ready! The players are on the starting line. The demo match is about to begin.'],
    intro: ['And they are off! The {mode} demo match begins at the {space} arena — {n} players charge from the start!'],
    lead: [
      '{name} leads with {p}%! Currently in 1st place with {score} points!',
      '{name} holds the lead! {score} points and the crowd is on fire!',
      '{name} is top of the table at {p}% — what a run!',
    ],
    teamLead: ['{team} is ahead with {score} total points!', '{team} leads the match with {score} points!'],
    leadChange: ['The lead changes hands! {name} surges to 1st at {p}%!'],
    close: ['The finish line is right there! {name} at {p}% — final sprint!', 'Down to the wire! {name} is closing in at {p}%!'],
    finish: ['Champion: {winner}! {score} points and the top of the podium! Congratulations!'],
    finishTeam: ['{winner} wins! {score} total points and the championship! Congratulations!'],
  },
  ja: {
    ready: ['会場準備完了！選手たちがスタートラインに立ちました。まもなくデモ試合が始まります。'],
    intro: ['さあ、{space}会場で{mode}のデモ試合がスタートしました！{n}人の選手が飛び出します！'],
    lead: [
      '{name}選手が{p}%でリード！現在{score}点で1位です！',
      '{name}選手が首位をキープ！{score}点、勢いがあります！',
      'トップは{name}選手！進行率{p}%、会場が盛り上がっています！',
    ],
    teamLead: ['{team}が合計{score}点でリードしています！', '{team}がリード！{score}点で試合をリードします！'],
    leadChange: ['首位交代です！{name}選手が{p}%で1位に浮上しました！'],
    close: ['ゴール目前！{name}選手{p}%、ラストスパート！', '終盤の攻防！{name}選手が{p}%で迫ります！'],
    finish: ['優勝は{winner}！{score}点で頂点に立ちました！おめでとうございます！'],
    finishTeam: ['{winner}の優勝！合計{score}点で頂点を勝ち取りました！おめでとうございます！'],
  },
  zh: {
    ready: ['赛场准备完毕！选手们已站上起跑线，演示赛即将开始。'],
    intro: ['现在，{space}赛场的{mode}演示赛开始了！{n}名选手冲出起跑线！'],
    lead: [
      '{name}选手以{p}%领先！目前以{score}分排名第一！',
      '{name}选手保持领先！{score}分，势头正猛！',
      '第一名是{name}选手！进度{p}%，全场沸腾！',
    ],
    teamLead: ['{team}以总分{score}分领先！', '{team}领先！以{score}分掌控比赛！'],
    leadChange: ['领先易主！{name}选手以{p}%升至第一！'],
    close: ['终点就在眼前！{name}选手{p}%，最后冲刺！', '收官阶段！{name}选手以{p}%紧追不舍！'],
    finish: ['冠军是{winner}！以{score}分登上巅峰！恭喜！'],
    finishTeam: ['{winner}夺冠！以总分{score}分夺得冠军！恭喜！'],
  },
  vi: {
    ready: ['Sân đấu đã sẵn sàng! Các thí sinh đã vào vạch xuất phát. Trận đấu demo sắp bắt đầu.'],
    intro: ['Và cuộc đua bắt đầu! Trận demo {mode} tại sân {space} — {n} thí sinh lao khỏi vạch xuất phát!'],
    lead: [
      '{name} dẫn đầu với {p}%! Hiện đứng nhất với {score} điểm!',
      '{name} giữ ngôi đầu! {score} điểm và khán đài đang bùng cháy!',
      'Ngôi đầu thuộc về {name} với {p}% — một màn trình diễn tuyệt vời!',
    ],
    teamLead: ['{team} đang dẫn trước với tổng {score} điểm!', '{team} dẫn trận đấu với {score} điểm!'],
    leadChange: ['Ngôi đầu đã đổi chủ! {name} vươn lên số 1 với {p}%!'],
    close: ['Đích đến ngay trước mắt! {name} đạt {p}% — nước rút cuối cùng!', 'Hồi hộp từng giây! {name} đang áp sát với {p}%!'],
    finish: ['Nhà vô địch: {winner}! {score} điểm và ngôi đầu bục vinh quang! Xin chúc mừng!'],
    finishTeam: ['{winner} vô địch! Tổng {score} điểm và ngôi vương! Xin chúc mừng!'],
  },
  id: {
    ready: ['Arena siap! Para pemain sudah di garis start. Pertandingan demo segera dimulai.'],
    intro: ['Dan mereka melesat! Pertandingan demo {mode} di arena {space} dimulai — {n} pemain berlari dari garis start!'],
    lead: [
      '{name} memimpin dengan {p}%! Saat ini di posisi 1 dengan {score} poin!',
      '{name} mempertahankan posisi puncak! {score} poin dan penonton bergemuruh!',
      'Puncak klasemen diisi {name} dengan {p}% — luar biasa!',
    ],
    teamLead: ['{team} unggul dengan total {score} poin!', '{team} memimpin pertandingan dengan {score} poin!'],
    leadChange: ['Pemimpin berganti! {name} melesat ke posisi 1 dengan {p}%!'],
    close: ['Garis finis sudah di depan mata! {name} di {p}% — sprint terakhir!', 'Sangat ketat! {name} mendekat dengan {p}%!'],
    finish: ['Juara: {winner}! {score} poin dan puncak podium! Selamat!'],
    finishTeam: ['{winner} juara! Total {score} poin dan gelar juara! Selamat!'],
  },
  es: {
    ready: ['¡Arena lista! Los jugadores están en la línea de salida. La partida de demostración está por comenzar.'],
    intro: ['¡Y arrancan! Comienza la partida demo {mode} en la arena {space} — ¡{n} jugadores salen disparados!'],
    lead: [
      '¡{name} lidera con {p}%! ¡Actualmente en el puesto 1 con {score} puntos!',
      '¡{name} mantiene el liderato! ¡{score} puntos y el público está encendido!',
      '¡{name} está en lo más alto con {p}%! ¡Qué carrera!',
    ],
    teamLead: ['¡{team} va por delante con {score} puntos totales!', '¡{team} lidera la partida con {score} puntos!'],
    leadChange: ['¡Cambio de líder! ¡{name} sube al puesto 1 con {p}%!'],
    close: ['¡La meta está a la vista! ¡{name} con {p}%, último esprint!', '¡Final de infarto! ¡{name} se acerca con {p}%!'],
    finish: ['¡Campeón: {winner}! ¡{score} puntos y lo más alto del podio! ¡Felicidades!'],
    finishTeam: ['¡{winner} campeón! ¡{score} puntos totales y el título! ¡Felicidades!'],
  },
};

function fill(tpl, vars) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])));
}

// 현재 상태 + 직전 상태(3초 전)를 비교해 "선두 교체"까지 잡아내는 한 줄 멘트
export function casterLine(room, state, now = Date.now(), lang = 'ko', prevState = null) {
  const L = CASTER[LANG_KEYS.includes(lang) ? lang : 'ko'] || CASTER.ko;
  const sp = spaceName(room.space, lang);
  const mode = MODE_I18N[room.mode]?.[lang] || MODE_I18N['3v3'][lang];
  const tn = (name) => teamName(name, lang);
  if (!state.live) return { kind: 'ready', text: L.ready[0] };
  if (state.isDone) {
    const teamMode = !!state.teams.length;
    if (teamMode) {
      const w = state.teams[0];
      return { kind: 'finish', text: fill(L.finishTeam[0], { winner: tn(w.name), score: w.score }) };
    }
    const w = state.leader;
    return { kind: 'finish', text: fill(L.finish[0], { winner: w ? w.name : '', score: w ? w.score : 0 }) };
  }
  if (state.elapsedMs < 1800) {
    return { kind: 'intro', text: fill(L.intro[0], { space: sp, mode, n: state.total }) };
  }
  const tick = Math.floor(state.elapsedMs / 2600);
  if (state.leader && state.remainingMs < 5000) {
    const t = L.close[tick % L.close.length];
    return { kind: 'close', text: fill(t, { name: state.leader.name, p: Math.round(state.leader.progress), score: state.leader.score }) };
  }
  // 직전(3초 전) 선두와 비교
  try {
    const prev = prevState || simulate(room, now - 3000);
    if (state.teams.length) {
      if (prev.leaderTeam && state.leaderTeam && prev.leaderTeam.team !== state.leaderTeam.team) {
        return { kind: 'leadChange', text: fill(L.leadChange[tick % L.leadChange.length], { name: tn(state.leaderTeam.name), p: Math.round(state.leaderTeam.progress), score: state.leaderTeam.score }) };
      }
      const t = L.teamLead[tick % L.teamLead.length];
      return { kind: 'teamLead', text: fill(t, { team: tn(state.leaderTeam.name), score: state.leaderTeam.score, p: Math.round(state.leaderTeam.progress) }) };
    }
    if (prev.leader && state.leader && prev.leader.id !== state.leader.id) {
      return { kind: 'leadChange', text: fill(L.leadChange[tick % L.leadChange.length], { name: state.leader.name, p: Math.round(state.leader.progress), score: state.leader.score }) };
    }
  } catch (_) {}
  const t = L.lead[tick % L.lead.length];
  return { kind: 'lead', text: fill(t, { name: state.leader ? state.leader.name : '', p: state.leader ? Math.round(state.leader.progress) : 0, score: state.leader ? state.leader.score : 0 }) };
}

export function fmtRemain(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
