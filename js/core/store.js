// PLAY ON 3D — 로컬 저장소(1차 독립 프로토타입)
// 실제 플레이 기록·문제·방 설정을 브라우저 localStorage에 저장합니다.
// 2차에서 서버(Firebase/Colyseus)로 옮길 수 있도록 데이터 접근을 이 파일 하나로 모았습니다.

import { DOKDO_COURSES, COURSE_MAP, COUNTRIES } from '../data/dokdo-global.js?v=20261221-remkorea1';
import { recordUnifiedSession, getStudentKey } from './unified-history.js?v=20261221-remkorea1';

const K = {
  profile: 'p3d.profile.v1',
  rooms: 'p3d.rooms.v1',
  custom: 'p3d.customQuestions.v1',
  records: 'p3d.records.v1',
  rentals: 'p3d.rentals.v1',
  logos: 'p3d.logos.v1',
  dokdo: 'p3d.dokdoGlobal.v1',
};

const listeners = new Set();
export function onStoreChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach((fn) => { try { fn(); } catch (_) {} }); }

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (_) { return fallback; }
}
function write(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  emit();
}

export function uid(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------------- 프로필 / 아바타 ----------------
export function getProfile() {
  const p = read(K.profile, null);
  if (p && p.name) return p;
  const fresh = { name: '나', avatar: { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, pid: uid('p_') };
  write(K.profile, fresh);
  return fresh;
}
export function saveProfile(patch) {
  const cur = getProfile();
  const next = { ...cur, ...patch, avatar: { ...cur.avatar, ...(patch.avatar || {}) } };
  write(K.profile, next);
  return next;
}

// ---------------- 방(게임방) ----------------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

export function getAllRooms() {
  return read(K.rooms, {});
}
export function getRoom(code) {
  if (!code) return null;
  return getAllRooms()[String(code).toUpperCase()] || null;
}
export function saveRoom(room) {
  const rooms = getAllRooms();
  rooms[room.code] = room;
  // 최근 30개만 유지
  const keys = Object.keys(rooms);
  if (keys.length > 30) {
    keys.sort((a, b) => (rooms[a].createdAt || 0) - (rooms[b].createdAt || 0));
    keys.slice(0, keys.length - 30).forEach((k) => delete rooms[k]);
  }
  write(K.rooms, rooms);
  return room;
}
export function createRoom(cfg) {
  let code = (cfg.code || '').toUpperCase();
  if (!code) {
    do { code = makeCode(); } while (getRoom(code));
  }
  const room = {
    code,
    name: (cfg.name || '').trim() || '우리 반 3D 게임 월드',
    spaces: Array.from(new Set(cfg.spaces || ['school'])),
    games: Array.from(new Set(cfg.games || ['run100'])),
    quizCount: Math.max(1, Math.min(6, Number(cfg.quizCount) || 3)),
    mode: ['event', 'quiz'].includes(cfg.mode) ? cfg.mode : 'school',
    createdAt: Date.now(),
    adapter: 'local',
  };
  return saveRoom(room);
}

// 초대 링크: 방 설정을 통째로 담아 다른 기기에서도 그대로 입장 가능
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  try {
    const b = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch (_) { return null; }
}

export function roomLinkPayload(room) {
  return b64urlEncode(JSON.stringify({ n: room.name, s: room.spaces, g: room.games, q: room.quizCount, m: room.mode || 'school' }));
}
export function inviteUrl(room) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/room/${room.code}?c=${roomLinkPayload(room)}`;
}
export function roomFromInvite(code, payloadB64) {
  code = String(code || '').toUpperCase();
  let room = getRoom(code);
  if (payloadB64) {
    const json = b64urlDecode(payloadB64);
    if (json) {
      try {
        const d = JSON.parse(json);
        if (!room || (room.createdAt || 0) === 0) {
          room = { code, name: d.n, spaces: d.s, games: d.g, quizCount: d.q, mode: ['event', 'quiz'].includes(d.m) ? d.m : 'school', createdAt: Date.now(), adapter: 'local', fromLink: true };
          saveRoom(room);
        }
      } catch (_) {}
    }
  }
  if (!room) {
    // 알 수 없는 코드로 들어온 경우: 기본 체험방으로 열어 준다
    room = { code, name: '체험 게임방', spaces: ['school', 'park'], games: ['run100', 'gourd', 'escape', 'cooking', 'basketball'], quizCount: 3, mode: 'school', createdAt: Date.now(), adapter: 'local', fromLink: true };
    saveRoom(room);
  }
  return room;
}

export const DOKDO_PRESET = {
  code: 'DOKDO',
  name: '🇰🇷 독도 행사 맵',
  spaces: ['dokdo'],
  games: ['run100', 'gourd'],
  quizCount: 3,
  mode: 'event',
  createdAt: 0,
  adapter: 'local',
  preset: true,
};

// ---------------- 내 문제(직접 추가/업로드) ----------------
export function getCustomQuestions() {
  return read(K.custom, []);
}
export function addCustomQuestions(list) {
  const cur = getCustomQuestions();
  const seen = new Set(cur.map((q) => normalizeText(q.q)));
  const added = [];
  const skipped = [];
  list.forEach((q) => {
    const key = normalizeText(q.q);
    if (seen.has(key)) { skipped.push(q); return; }
    seen.add(key);
    const item = { ...q, id: q.id || uid('c_'), custom: true, createdAt: Date.now() };
    cur.push(item);
    added.push(item);
  });
  write(K.custom, cur);
  return { added, skipped };
}
export function removeCustomQuestion(id) {
  const cur = getCustomQuestions().filter((q) => q.id !== id);
  write(K.custom, cur);
}
export function clearCustomQuestions() { write(K.custom, []); }

export function normalizeText(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

// ---------------- 대여 공간 (가맹점 스타일 기관 전용 상설 공간) ----------------
// 플레이온의 가맹점 생성·관리 구조처럼, 기관이 자기만의 상설 3D 공간을 만들고
// 목록에서 바로 입장 · 초대 링크/QR · 관리자 통계를 쓸 수 있습니다. (1차: 이 브라우저에 저장)
export const RENTAL_EMOJIS = ['🏫', '🏢', '🇰🇷', '🎓', '📚', '🧪', '🎨', '🎮'];
export const RENTAL_THEMES = ['#4f7cff', '#e8483c', '#ff8a3c', '#1fb573', '#8b6cff', '#ff5fa2', '#0ea5c6', '#c29000'];

export function slugifyRental(input) {
  let s = String(input || '').toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return s.slice(0, 28);
}
export function suggestSlug() {
  return 'space-' + Math.random().toString(36).slice(2, 6);
}

function seedRentals() {
  const now = Date.now();
  const seeds = [
    {
      id: 'r_dokdo_global', slug: 'dokdo-global', org: '의왕시 × 의왕시 독도사랑회', name: '🇰🇷 독도 글로벌 체험관', owner: '의왕시 · 독도사랑회',
      emoji: '🇰🇷', theme: '#0e8f7a', spaces: ['dokdovenue'], games: ['run100', 'hurdle', 'relay', 'gourd', 'escape'], quizCount: 3, code: 'DOKDOG',
      desc: '인천공항 · 제주 · 부산 3개 출발 코스에서 울릉도를 거쳐 독도 최종 행사장까지! 게임 미션을 깨고 명예 방문 인증서를 받아요.', special: true, badge: '대표 특별 공간', createdAt: now - 1000,
      logos: ['uiwang', 'dokdoLove'],
    },
    {
      id: 'r_dokdo_kc', slug: 'koreanclick-dokdo', org: '코리언클릭 국제교육원', name: '🇰🇷 독도 행사 맵', owner: '배움누리',
      emoji: '🇰🇷', theme: '#e8483c', spaces: ['dokdo'], games: ['run100', 'gourd'], quizCount: 3, code: 'DOKDO',
      desc: '동해 바다 위 독도에서 여는 행사 공간! 독도 골든벨 + 100m 달리기 + 박 터뜨리기.', sample: true, createdAt: now - 86400000, badge: '추천 샘플',
    },
    {
      id: 'r_baewoom_demo', slug: 'baewoomnuri-demo', org: '배움누리 데모 학원', name: '🏫 배움누리 데모 학원', owner: '원장님',
      emoji: '🏫', theme: '#4f7cff', spaces: ['school', 'park'], games: ['run100', 'hurdle', 'relay', 'gourd', 'escape'], quizCount: 3, code: 'BAEW',
      desc: '학교·놀이공원 2개 공간에 미니게임 5종이 자동으로 연결된 학원 예시 공간.', sample: true, createdAt: now - 3600000, badge: '샘플',
    },
  ];
  // 각 대여 공간의 게임방(room)도 함께 준비
  if (!getRoom('DOKDO')) saveRoom({ ...DOKDO_PRESET, createdAt: now });
  if (!getRoom('BAEW')) saveRoom({ code: 'BAEW', name: '🏫 배움누리 데모 학원', spaces: ['school', 'park'], games: ['run100', 'hurdle', 'relay', 'gourd', 'escape'], quizCount: 3, createdAt: now, adapter: 'local', rentalId: 'r_baewoom_demo' });
  return seeds;
}
const DOKDO_GLOBAL_RENTAL = () => ({
  id: 'r_dokdo_global', slug: 'dokdo-global', org: '의왕시 × 의왕시 독도사랑회', name: '🇰🇷 독도 글로벌 체험관', owner: '의왕시 · 독도사랑회',
  emoji: '🇰🇷', theme: '#0e8f7a', spaces: ['dokdovenue'], games: ['run100', 'hurdle', 'relay', 'gourd', 'escape'], quizCount: 3, code: 'DOKDOG',
  desc: '인천공항 · 제주 · 부산 3개 출발 코스에서 울릉도를 거쳐 독도 최종 행사장까지! 게임 미션을 깨고 명예 방문 인증서를 받아요.', special: true, badge: '대표 특별 공간', createdAt: Date.now() - 1000,
  logos: ['uiwang', 'dokdoLove'],
});

export function getRentals() {
  let r = read(K.rentals, null);
  if (!Array.isArray(r) || !r.length) {
    const seeded = seedRentals();
    write(K.rentals, seeded);
    return seeded;
  }
  // 예전 목록에 '독도 글로벌 체험관'이 없으면 대표 특별 공간으로 맨 앞에 추가
  if (!r.some((x) => x.id === 'r_dokdo_global')) {
    r = [DOKDO_GLOBAL_RENTAL(), ...r];
    write(K.rentals, r);
  }
  return r;
}
export function getRental(id) { return getRentals().find((r) => r.id === id) || null; }
export function getRentalBySlug(slug) { return getRentals().find((r) => r.slug === slug) || null; }
export function getRentalByCode(code) { return getRentals().find((r) => r.code === String(code || '').toUpperCase()) || null; }

export function createRental(cfg) {
  const rentals = getRentals();
  const org = (cfg.org || '').trim() || '새 기관';
  let slug = slugifyRental(cfg.slug);
  if (!slug || rentals.some((r) => r.slug === slug)) {
    // 중복·빈 슬러그면 낱말 뒤에 짧은 꼬리를 붙임
    const base = slug || suggestSlug();
    let cand = base; let n = 2;
    while (rentals.some((r) => r.slug === cand)) { cand = base + '-' + n; n += 1; }
    slug = cand;
  }
  let code = (cfg.code || '').toUpperCase();
  if (!code || getRoom(code)) { do { code = makeCode(); } while (getRoom(code)); }
  const name = (cfg.name || '').trim() || `${cfg.emoji || '🏫'} ${org} 3D 교육 공간`;
  const rental = {
    id: uid('r_'), slug, org, name,
    owner: (cfg.owner || '').trim() || '담당자',
    emoji: cfg.emoji || '🏫', theme: cfg.theme || '#4f7cff',
    spaces: Array.from(new Set(cfg.spaces && cfg.spaces.length ? cfg.spaces : ['school'])),
    games: Array.from(new Set(cfg.games && cfg.games.length ? cfg.games : ['run100'])),
    quizCount: Math.max(1, Math.min(6, Number(cfg.quizCount) || 3)),
    code, desc: (cfg.desc || '').trim() || `${org}만의 상설 3D 교육 게임 공간이에요.`, sample: false, createdAt: Date.now(),
  };
  saveRoom({ code, name, spaces: rental.spaces, games: rental.games, quizCount: rental.quizCount, createdAt: Date.now(), adapter: 'local', rentalId: rental.id });
  rentals.push(rental);
  write(K.rentals, rentals);
  return rental;
}
export function deleteRental(id) {
  const list = getRentals();
  const target = list.find((r) => r.id === id);
  if (!target || target.sample) return false;
  write(K.rentals, list.filter((r) => r.id !== id));
  return true;
}
export function rentalInviteUrl(rental) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/rent/${rental.slug}`;
}
// 대여 공간에서 실제로 쌓인 플레이 요약 (카드 표시용)
export function rentalSummary(code) {
  const rec = getRecords();
  const games = rec.games.filter((g) => g.code === code);
  const answers = rec.answers.filter((a) => a.code === code);
  const visits = rec.visits.filter((v) => v.code === code);
  const correct = answers.filter((a) => a.correct).length;
  const names = new Set(rec.visits.filter((v) => v.code === code).map((v) => v.name));
  return { visits: visits.length, names: names.size, games: games.length, success: games.filter((g) => g.success).length, answers: answers.length, correct, acc: answers.length ? Math.round((correct / answers.length) * 100) : null };
}

// ---------------- 로고 자리 (승인본 업로드 교체 슬롯) ----------------
// 의왕시 · 의왕시 독도사랑회 로고는 승인된 원본을 받기 전까지 플레이스홀더로 표시하고,
// 승인본 이미지를 받으면 이 슬롯에 업로드해 바로 교체합니다. (1차: 이 브라우저에 저장)
export function getLogos() { return read(K.logos, {}); }
export function saveLogo(key, dataUrl, fileName = '') {
  const cur = getLogos();
  cur[key] = { dataUrl, fileName, updatedAt: Date.now() };
  write(K.logos, cur);
  return cur;
}
export function clearLogo(key) { const cur = getLogos(); delete cur[key]; write(K.logos, cur); return cur; }

// ---------------- 독도 글로벌 체험관 상태 (코스 · 미션 · 도착 · 행사장 · 인증서) ----------------
const EMPTY_DOKDO = () => ({ players: {} });
export function getDokdoState() {
  const s = read(K.dokdo, null);
  if (!s || !s.players) return EMPTY_DOKDO();
  return s;
}
export function getDokdoPlayer(pid) { return getDokdoState().players[pid] || null; }
function withDokdoPlayer(pid, fn) {
  const s = getDokdoState();
  const cur = s.players[pid] || { pid, name: '', country: '', course: null, startedAt: Date.now(), lastTs: Date.now(), missions: [], arrived: false, arrivedAt: 0, venue: false, venueAt: 0, cert: null };
  const next = fn(cur) || cur;
  next.lastTs = Date.now();
  s.players[pid] = next;
  write(K.dokdo, s);
  return next;
}
export function startDokdoCourse(pid, { name, country, course }) {
  return withDokdoPlayer(pid, (p) => {
    if (p.course !== course) { p.course = course; p.startedAt = Date.now(); p.arrived = false; p.arrivedAt = 0; p.venue = false; p.venueAt = 0; p.cert = null; }
    p.name = name || p.name; p.country = country || p.country;
    return p;
  });
}
export function recordDokdoMission(pid, { name, country, course, missionId, gameId, success, correct, asked, score }) {
  return withDokdoPlayer(pid, (p) => {
    p.name = name || p.name; p.country = country || p.country; p.course = course || p.course;
    p.missions = (p.missions || []).filter((m) => m.missionId !== missionId);
    p.missions.push({ missionId, gameId, success: !!success, correct: correct || 0, asked: asked || 0, score: score || 0, ts: Date.now() });
    return p;
  });
}
export function courseComplete(p) {
  if (!p || !p.course) return false;
  const c = COURSE_MAP[p.course];
  if (!c) return false;
  return c.missions.every((m) => (p.missions || []).some((x) => x.missionId === m.id && x.success));
}
export function recordDokdoArrival(pid, { venue = false } = {}) {
  return withDokdoPlayer(pid, (p) => {
    if (!p.arrived) { p.arrived = true; p.arrivedAt = Date.now(); }
    if (venue && !p.venue) { p.venue = true; p.venueAt = Date.now(); }
    return p;
  });
}
export function issueDokdoCertificate(pid, { name } = {}) {
  return withDokdoPlayer(pid, (p) => {
    if (name) p.name = name;
    if (!p.cert) {
      const d = new Date();
      const no = `DOKDO-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      p.cert = { no, name: p.name || '명예 방문자', country: p.country || 'KR', course: p.course || 'A', issuedAt: Date.now() };
    } else if (p.name) { p.cert.name = p.name; }
    return p;
  });
}

const DOKDO_DEMO = [
  { pid: 'demo-d1', name: '김민준', country: 'KR', course: 'A', missionsDone: 3, arrived: true, venue: true, cert: true, lastSeenMinAgo: 1 },
  { pid: 'demo-d2', name: 'Emily C.', country: 'US', course: 'A', missionsDone: 3, arrived: true, venue: true, cert: true, lastSeenMinAgo: 2 },
  { pid: 'demo-d3', name: '佐藤 はる', country: 'JP', course: 'B', missionsDone: 2, arrived: false, venue: false, cert: false, lastSeenMinAgo: 4 },
  { pid: 'demo-d4', name: 'Nguyễn An', country: 'VN', course: 'B', missionsDone: 3, arrived: true, venue: false, cert: false, lastSeenMinAgo: 6 },
  { pid: 'demo-d5', name: '박서연', country: 'KR', course: 'C', missionsDone: 1, arrived: false, venue: false, cert: false, lastSeenMinAgo: 9 },
  { pid: 'demo-d6', name: 'Liu Wei', country: 'CN', course: 'C', missionsDone: 3, arrived: true, venue: true, cert: true, lastSeenMinAgo: 12 },
  { pid: 'demo-d7', name: '이지우', country: 'KR', course: 'A', missionsDone: 0, arrived: false, venue: false, cert: false, lastSeenMinAgo: 22 },
  { pid: 'demo-d8', name: 'Amina T.', country: 'TN', course: 'B', missionsDone: 1, arrived: false, venue: false, cert: false, lastSeenMinAgo: 30 },
];

export function getDokdoStats({ includeDemo = true } = {}) {
  const st = getDokdoState();
  const real = Object.values(st.players || {}).map((p) => ({ ...p, demo: false }));
  const demo = includeDemo ? DOKDO_DEMO.map((d) => {
    const c = COURSE_MAP[d.course] || DOKDO_COURSES[0];
    return {
      pid: d.pid, demo: true, name: d.name, country: d.country, course: d.course,
      startedAt: Date.now() - (d.lastSeenMinAgo + 25) * 60000, lastTs: Date.now() - d.lastSeenMinAgo * 60000, online: d.lastSeenMinAgo <= 6,
      missions: c.missions.slice(0, d.missionsDone).map((m) => ({ missionId: m.id, gameId: m.gameId, success: true, correct: 3, asked: 3, score: 600, ts: Date.now() - d.lastSeenMinAgo * 60000 })),
      arrived: d.arrived, arrivedAt: d.arrived ? Date.now() - d.lastSeenMinAgo * 60000 : 0,
      venue: d.venue, venueAt: d.venue ? Date.now() - d.lastSeenMinAgo * 60000 : 0,
      cert: d.cert ? { no: 'DEMO-' + d.pid.slice(-1), name: d.name, country: d.country, course: d.course, issuedAt: Date.now() - d.lastSeenMinAgo * 60000 } : null,
    };
  }) : [];
  const players = [...real, ...demo].map((p) => {
    const c = COURSE_MAP[p.course];
    const total = c ? c.missions.length : 3;
    const done = (p.missions || []).filter((m) => m.success).length;
    const asked = (p.missions || []).reduce((a, m) => a + (m.asked || 0), 0);
    const correct = (p.missions || []).reduce((a, m) => a + (m.correct || 0), 0);
    const online = p.demo ? !!p.online : (Date.now() - (p.lastTs || 0) < 10 * 60000);
    return { ...p, totalMissions: total, doneMissions: done, progress: total ? Math.min(100, Math.round((done / total) * 100)) : 0, asked, correct, acc: asked ? Math.round((correct / asked) * 100) : null, courseDone: done >= total, online };
  });
  const byCountry = {}; players.forEach((p) => { const k = p.country || 'ETC'; byCountry[k] = (byCountry[k] || 0) + 1; });
  const byCourse = {}; DOKDO_COURSES.forEach((c) => { byCourse[c.id] = { id: c.id, name: c.short, emoji: c.emoji, color: c.color, started: 0, inProgress: 0, completed: 0, arrived: 0, venue: 0 }; });
  players.forEach((p) => {
    const c = p.course && byCourse[p.course]; if (!c) return;
    c.started += 1; if (p.courseDone) c.completed += 1; else if (p.doneMissions > 0) c.inProgress += 1;
    if (p.arrived) c.arrived += 1; if (p.venue) c.venue += 1;
  });
  return {
    players, real, demo,
    totals: {
      participants: players.length, real: real.length, demo: demo.length,
      online: players.filter((p) => p.online).length,
      arrived: players.filter((p) => p.arrived).length,
      venue: players.filter((p) => p.venue).length,
      cert: players.filter((p) => p.cert).length,
      missionsDone: players.reduce((a, p) => a + p.doneMissions, 0),
      asked: players.reduce((a, p) => a + p.asked, 0),
      correct: players.reduce((a, p) => a + p.correct, 0),
    },
    byCountry: Object.entries(byCountry).map(([code, count]) => ({ code, count, name: (COUNTRIES.find((c) => c.code === code) || { name: code, flag: '🌍' }).name, flag: (COUNTRIES.find((c) => c.code === code) || { flag: '🌍' }).flag })).sort((a, b) => b.count - a.count),
    byCourse: DOKDO_COURSES.map((c) => byCourse[c.id]),
  };
}

// ---------------- 학습/게임 기록 ----------------
const EMPTY_RECORDS = () => ({ visits: [], games: [], answers: [], sessions: [] });

export function getRecords() {
  const r = read(K.records, null);
  if (!r) return EMPTY_RECORDS();
  return { ...EMPTY_RECORDS(), ...r };
}
function pushRecord(bucket, item) {
  const r = getRecords();
  r[bucket].push(item);
  if (r[bucket].length > 3000) r[bucket] = r[bucket].slice(-3000);
  write(K.records, r);
  return item;
}

export function recordVisit({ roomCode, playerName, pid }) {
  return pushRecord('visits', { id: uid('v_'), ts: Date.now(), code: roomCode, name: playerName, pid });
}
export function recordGame({ roomCode, playerName, pid, gameId, success, gameScore = 0, rank = null, timeMs = 0, meta = {} }) {
  return pushRecord('games', { id: uid('g_'), ts: Date.now(), code: roomCode, name: playerName, pid, gameId, success: !!success, gameScore, rank, timeMs: Math.round(timeMs), meta });
}
export function recordAnswer({ roomCode, playerName, pid, gameId, q, correct, given, timeMs = 0 }) {
  return pushRecord('answers', {
    id: uid('a_'), ts: Date.now(), code: roomCode, name: playerName, pid, gameId,
    qid: q.id, subject: q.subject || '기타', type: q.type, q: q.q,
    correct: !!correct, given: String(given ?? ''), expected: Array.isArray(q.answer) ? q.answer[0] : String(q.answer),
    explain: q.explain || '', custom: !!q.custom, timeMs: Math.round(timeMs),
  });
}
export function recordSession({ roomCode, playerName, pid, gameId, activeMs = 0, quizCount = 0, correctCount = 0 }) {
  const item = pushRecord('sessions', { id: uid('s_'), ts: Date.now(), code: roomCode, name: playerName, pid, gameId, activeMs: Math.round(activeMs), quizCount, correctCount });
  // 📊 통합 학습 관리 — 공용 키가 연결된 기기면 4개 사이트 공용 기록에도 남긴다(best-effort · 실패해도 게임은 그대로)
  try {
    if (getStudentKey()) {
      const rec = getRecords();
      const recentGame = (rec.games || []).slice().reverse().find((g) => g && g.pid === pid && g.gameId === gameId && Math.abs((Number(g.ts) || 0) - item.ts) < 20 * 60 * 1000);
      const wrong = (rec.answers || [])
        .filter((a) => a && a.pid === pid && a.gameId === gameId && !a.correct && Math.abs((Number(a.ts) || 0) - item.ts) < 30 * 60 * 1000)
        .slice(-8)
        .map((a) => ({ item: a.q, answer: a.expected || '', given: a.given || '' }));
      recordUnifiedSession({
        site: 'playon3d',
        game: gameId,
        minutes: activeMs ? Math.max(1, Math.round(Number(activeMs) / 60000)) : 1,
        score: recentGame ? Math.round(Number(recentGame.gameScore) || 0) : 0,
        total: Number(quizCount) || 0,
        accuracy: quizCount ? Math.round(((Number(correctCount) || 0) / Number(quizCount)) * 100) : 0,
        wrongItems: wrong,
        id: `playon3d:${item.id}`,
      }, { noQueue: true }).catch(() => {});
    }
  } catch (_) { /* 무시 */ }
  return item;
}
export function resetRecords() { write(K.records, EMPTY_RECORDS()); }

// ---------------- 관리자 데모(샘플) 데이터 — 실제 기록과 섞이지 않게 demo:true 로 표시 ----------------
const DEMO_PEOPLE = [
  ['김민준','KR','A'], ['이서연','KR','B'], ['박지우','KR','C'], ['최도윤','KR','A'], ['정하은','KR','B'],
  ['강시우','KR','C'], ['윤지호','KR','A'], ['임하린','KR','B'], ['한예준','KR','C'], ['오채원','KR','A'],
  ['Sofia','ES','B'], ['Liam','US','A'], ['Yuki','JP','C'], ['Mei','CN','B'], ['An','VN','A'],
  ['Dewi','ID','C'], ['Arif','ID','B'], ['Hana','JP','A'], ['Linh','VN','C'], ['Carlos','ES','B'],
  ['Mina','KR','A'], ['Jun','KR','C'], ['Nara','KR','B'], ['Ethan','US','C'],
];
const DEMO_GAMES = ['run100','hurdle','relay','gourd','escape','cooking','convenience','basketball','soccer','swimming','bowling'];
export function seedDemoSessions(min = 24) {
  const r = getRecords();
  const demoCount = r.sessions.filter((x) => x.demo).length;
  if (demoCount >= min) return r;
  const now = Date.now();
  const add = [];
  DEMO_PEOPLE.forEach(([name, country, course], i) => {
    const rounds = 2 + (i % 3);
    for (let k = 0; k < rounds; k++) {
      const g = DEMO_GAMES[(i + k) % DEMO_GAMES.length];
      const quizCount = 3 + ((i + k) % 4);
      const correct = Math.max(1, quizCount - ((i + k) % 3));
      const ts = now - (i * 3 + k) * 3600_000 - (i % 5) * 60_000;
      add.push({ id: uid('sd_'), ts, code: 'DEMO', name, pid: 'demo-' + (i + 1), gameId: g, activeMs: (55 + ((i * 7 + k * 13) % 90)) * 1000, quizCount, correctCount: correct, demo: true, country, course });
    }
  });
  r.sessions = [...r.sessions, ...add].slice(-3000);
  write(K.records, r);
  return r;
}
export function clearDemoSessions() {
  const r = getRecords();
  r.sessions = r.sessions.filter((x) => !x.demo);
  write(K.records, r);
  return r;
}
export function demoSummary() {
  const r = getRecords();
  const d = r.sessions.filter((x) => x.demo);
  const byCountry = {}; const byCourse = {}; let ms = 0; let q = 0; let c = 0;
  d.forEach((x) => {
    byCountry[x.country || 'KR'] = (byCountry[x.country || 'KR'] || 0) + 1;
    byCourse[x.course || 'A'] = (byCourse[x.course || 'A'] || 0) + 1;
    ms += x.activeMs || 0; q += x.quizCount || 0; c += x.correctCount || 0;
  });
  return { count: d.length, people: new Set(d.map((x) => x.name)).size, avgMin: d.length ? Math.round(ms / d.length / 6000) / 10 : 0, accuracy: q ? Math.round((c / q) * 100) : 0, byCountry, byCourse };
}

// -------- 데모 학생(문서 17장 교실 예시) — 실제 기록과 구분해 표시 --------
export const DEMO_STUDENTS = [
  { pid: 'demo-1', name: '김민준', demo: true, visits: 5, lastSeenMinAgo: 3, online: true, games: { run100: [4, 4], hurdle: [3, 3], relay: [2, 2], gourd: [5, 4], escape: [3, 2] }, subjects: { '한국 상식': [8, 7], '한국 역사': [4, 4], '한국어': [6, 5], '영어': [4, 3], '한국 문화': [3, 3] }, learningMs: 41 * 60000 },
  { pid: 'demo-2', name: '이서연', demo: true, visits: 5, lastSeenMinAgo: 1, online: true, games: { run100: [5, 5], hurdle: [2, 2], relay: [3, 3], gourd: [3, 3], escape: [2, 2] }, subjects: { '한국 상식': [6, 6], '한국 역사': [3, 3], '한국어': [5, 4], '영어': [5, 4], '세계 상식': [4, 4] }, learningMs: 38 * 60000 },
  { pid: 'demo-3', name: '박지우', demo: true, visits: 4, lastSeenMinAgo: 8, online: true, games: { run100: [3, 3], hurdle: [3, 2], gourd: [3, 2], escape: [2, 1] }, subjects: { '한국 상식': [5, 5], '한국어': [4, 3], '영어': [4, 3], '과학·수학': [3, 2] }, learningMs: 27 * 60000 },
  { pid: 'demo-4', name: '최도윤', demo: true, visits: 4, lastSeenMinAgo: 12, online: true, games: { run100: [4, 3], relay: [2, 2], gourd: [2, 2], escape: [1, 1] }, subjects: { '한국 상식': [4, 3], '한국 역사': [3, 2], '한국어': [3, 2], '영어': [2, 2] }, learningMs: 21 * 60000 },
  { pid: 'demo-5', name: '정하은', demo: true, visits: 3, lastSeenMinAgo: 25, online: false, games: { run100: [2, 2], hurdle: [2, 1], gourd: [2, 1] }, subjects: { '한국 상식': [3, 3], '한국 문화': [2, 2], '한국어': [3, 2] }, learningMs: 15 * 60000 },
  { pid: 'demo-6', name: '강시우', demo: true, visits: 3, lastSeenMinAgo: 190, online: false, games: { run100: [3, 2], relay: [1, 1] }, subjects: { '한국 상식': [2, 2], '영어': [2, 1] }, learningMs: 9 * 60000 },
  { pid: 'demo-7', name: '윤유나', demo: true, visits: 2, lastSeenMinAgo: 280, online: false, games: { gourd: [2, 1] }, subjects: { '한국 상식': [1, 1], '한국어': [1, 1] }, learningMs: 5 * 60000 },
  { pid: 'demo-8', name: '임예준', demo: true, visits: 0, lastSeenMinAgo: null, online: false, games: {}, subjects: {}, learningMs: 0 },
  { pid: 'demo-9', name: '한수아', demo: true, visits: 0, lastSeenMinAgo: null, online: false, games: {}, subjects: {}, learningMs: 0 },
];

// -------- 집계: 학생별 현황 (실제 기록 + 데모) --------
export function buildAdminStats({ includeDemo = true, code = null } = {}) {
  let rec = getRecords();
  if (code) {
    const c = String(code).toUpperCase();
    rec = { visits: rec.visits.filter((x) => x.code === c), games: rec.games.filter((x) => x.code === c), answers: rec.answers.filter((x) => x.code === c), sessions: rec.sessions.filter((x) => x.code === c) };
  }
  const realMap = new Map();
  const ensure = (pid, name) => {
    if (!realMap.has(pid)) realMap.set(pid, { pid, name: name || '나', demo: false, visits: 0, lastTs: 0, games: {}, subjects: {}, learningMs: 0, answers: [], gameLog: [], sessions: [] });
    const s = realMap.get(pid);
    if (name && name !== '나') s.name = name;
    return s;
  };
  rec.visits.forEach((v) => { const s = ensure(v.pid, v.name); s.visits += 1; s.lastTs = Math.max(s.lastTs, v.ts); });
  rec.games.forEach((g) => {
    const s = ensure(g.pid, g.name); s.lastTs = Math.max(s.lastTs, g.ts);
    s.gameLog.push(g);
    if (!s.games[g.gameId]) s.games[g.gameId] = [0, 0];
    s.games[g.gameId][0] += 1;
    if (g.success) s.games[g.gameId][1] += 1;
    if (!s.visits) s.visits = 1;
  });
  rec.answers.forEach((a) => {
    const s = ensure(a.pid, a.name); s.lastTs = Math.max(s.lastTs, a.ts);
    s.answers.push(a);
    if (!s.subjects[a.subject]) s.subjects[a.subject] = [0, 0];
    s.subjects[a.subject][0] += 1;
    if (a.correct) s.subjects[a.subject][1] += 1;
  });
  rec.sessions.forEach((x) => {
    const s = ensure(x.pid, x.name); s.lastTs = Math.max(s.lastTs, x.ts);
    s.learningMs += x.activeMs || 0;
    s.sessions.push(x);
  });
  const real = [...realMap.values()].sort((a, b) => b.lastTs - a.lastTs);
  const demo = includeDemo && !code ? DEMO_STUDENTS.map((d) => ({
    ...d,
    visits: d.visits, lastTs: d.lastSeenMinAgo == null ? 0 : Date.now() - d.lastSeenMinAgo * 60000,
    answers: [], gameLog: [], sessions: [],
  })) : [];
  const students = [...real, ...demo];
  return { students, real, demo, records: rec };
}

export function studentTotals(s) {
  let solved = 0; let correct = 0;
  Object.values(s.subjects || {}).forEach(([n, c]) => { solved += n; correct += c; });
  let gamePlays = 0; let gameSuccess = 0;
  Object.values(s.games || {}).forEach(([n, c]) => { gamePlays += n; gameSuccess += c; });
  return { solved, correct, wrong: solved - correct, accuracy: solved ? Math.round((correct / solved) * 100) : null, gamePlays, gameSuccess, learningMs: s.learningMs || 0 };
}

export const GOAL = { solved: 50, accuracy: 80 };

export function missionStatus(s) {
  const t = studentTotals(s);
  if (s.visits === 0 || t.solved === 0) return 'red';
  if (t.solved >= GOAL.solved && (t.accuracy ?? 0) >= GOAL.accuracy) return 'green';
  return 'yellow';
}

// ---------------- 대여방 · 대여점별 활동 현황 (관리자 상단 대시보드) ----------------
// 라이브 8곳(독도·말문클릭·영고·한겨레중·의왕수련관·독도사랑회 의왕지회 전시관·AI 동물 헌터 3D·리얼 라이프 3D 마을) + localStorage로 새로 만든 대여방을 합쳐
// 이 기기에 저장된 실제 기록과 샘플(데모) 세션을 대여점별로 비교합니다. (서버 DB 미연결 1차 버전)
export const LIVE_VENUES = [
  { id: 'dokdo-global', emoji: '🇰🇷', name: '독도 글로벌 체험관', org: '의왕시 × 의왕시 독도사랑회', codes: ['DOKDOG', 'DOKDO'] },
  { id: 'malmun', emoji: '☕', name: '말문클릭 3D 카페', org: '코리언클릭 국제교육원', codes: ['MALMUN'] },
  { id: 'younggo', emoji: '🎓', name: '영고학원 3D', org: '영고학원', codes: ['YOUNGGO'] },
  { id: 'hangyeore', emoji: '🏫', name: '한겨레중학교 3D', org: '한겨레중학교', codes: ['HANGYEORE'] },
  { id: 'uiwang', emoji: '🏛️', name: '의왕시청소년수련관 3D', org: '의왕시청소년수련관', codes: ['UIWANG'] },
  { id: 'dokdo-exhibit', emoji: '🖼️', name: '독도사랑회 의왕지회 3D 디지털 전시관', org: '(사)영토지킴이 독도사랑회 의왕지회', codes: ['DOKDOEXHIBIT'] },
  { id: 'animal-hunter', emoji: '🐾', name: 'AI 동물 헌터 3D', org: 'PLAY ON 3D 체험관', codes: ['ANIMALHUNTER'] },
  { id: 'real-life-town', emoji: '🏙️', name: '리얼 라이프 3D 마을', org: 'PLAY ON 3D 체험관', codes: ['REALLIFE'] },
];

export function getVenueActivity({ includeDemo = true } = {}) {
  const rec = getRecords();
  const rentals = getRentals();
  const userRooms = rentals.filter((r) => r.special !== true && r.sample === false);
  const venues = LIVE_VENUES.map((v) => ({ ...v, live: true, created: false }));
  userRooms.forEach((r) => venues.push({
    id: r.id, emoji: r.emoji || '🏫', name: r.name, org: r.org || '내가 만든 대여방',
    codes: [String(r.code || '').toUpperCase()], live: false, created: true, theme: r.theme || '#4f7cff',
  }));
  const codeToId = {};
  venues.forEach((v) => v.codes.forEach((c) => { if (c) codeToId[c] = v.id; }));

  const newBucket = () => ({ names: new Set(), sessions: 0, plays: 0, answers: 0, correct: 0, activeMs: 0, lastTs: 0, demo: false });
  const buckets = {};
  venues.forEach((v) => { buckets[v.id] = newBucket(); });
  const other = Object.assign(newBucket(), { id: 'other', emoji: '🎮', name: '기타 체험 방', org: '직접 만든 게임방 · 샘플 대여 공간', live: false, created: false, codes: [] });
  let hasOther = false;

  const bucketFor = (code) => {
    const id = codeToId[String(code || '').toUpperCase()];
    if (id && buckets[id]) return buckets[id];
    if (code === 'DEMO') return null;
    hasOther = true; return other;
  };
  const touch = (b, name, ts) => { if (name) b.names.add(name); if (ts && ts > b.lastTs) b.lastTs = ts; };
  const isReal = (x) => !x.demo && x.code !== 'DEMO';

  rec.visits.filter(isReal).forEach((v) => { const b = bucketFor(v.code); if (b) touch(b, v.name, v.ts); });
  rec.games.filter(isReal).forEach((g) => { const b = bucketFor(g.code); if (b) { b.plays += 1; touch(b, g.name, g.ts); } });
  rec.answers.filter(isReal).forEach((a) => { const b = bucketFor(a.code); if (b) { b.answers += 1; if (a.correct) b.correct += 1; touch(b, a.name, a.ts); } });
  const realSessions = rec.sessions.filter(isReal);
  realSessions.forEach((x) => {
    const b = bucketFor(x.code); if (!b) return;
    b.sessions += 1; b.activeMs += Math.max(0, x.activeMs || 0);
    // 실제 세션의 quizCount/correctCount는 recordAnswer 기록과 같은 내용이라 중복 집계하지 않음 (정답률은 answers 기준)
    if (x.gameId === 'quizOnly') b.plays += 1;
    touch(b, x.name, x.ts);
  });

  // 샘플(데모) 세션은 5개 라이브 대여점에 순서대로 나누어 배정 (샘플 데이터 배지와 함께 투명하게 표시)
  const demoAll = rec.sessions.filter((x) => x.demo);
  let demoSessions = 0;
  if (includeDemo) {
    demoAll.forEach((x, i) => {
      const v = venues[i % LIVE_VENUES.length];
      const b = buckets[v.id]; if (!b) return;
      b.demo = true; b.sessions += 1; b.plays += 1; b.activeMs += Math.max(0, x.activeMs || 0);
      b.answers += x.quizCount || 0; b.correct += x.correctCount || 0; touch(b, x.name, x.ts); demoSessions += 1;
    });
  }

  const allNames = new Set();
  const finalize = (meta, b) => {
    b.names.forEach((n) => allNames.add(n));
    return {
      ...meta, participants: b.names.size, sessions: b.sessions, plays: b.plays, answers: b.answers, correct: b.correct,
      activeMs: b.activeMs, avgMs: b.sessions ? Math.round(b.activeMs / b.sessions) : 0,
      acc: b.answers ? Math.round((b.correct / b.answers) * 100) : null, lastTs: b.lastTs, demo: b.demo,
    };
  };
  const list = venues.map((v) => finalize(v, buckets[v.id]));
  if (hasOther) list.push(finalize(other, other));
  const statsVenues = list.filter((v) => v.id !== 'other');
  return {
    venues: list,
    totals: {
      rooms: LIVE_VENUES.length + userRooms.length,
      liveVenues: LIVE_VENUES.length,
      userRooms: userRooms.length,
      activeVenues: statsVenues.filter((v) => v.sessions > 0 || v.plays > 0).length,
      sessions: list.reduce((a, v) => a + v.sessions, 0),
      plays: list.reduce((a, v) => a + v.plays, 0),
      participants: allNames.size,
      activeMs: list.reduce((a, v) => a + v.activeMs, 0),
    },
    sources: { realSessions: realSessions.length, demoSessions, demoAvailable: demoAll.length },
  };
}
