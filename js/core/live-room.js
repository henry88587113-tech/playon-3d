/**
 * live-room.js — ⚡ PLAY ON 3D 간편 실시간 대결 (playon-academy Firestore REST)
 *
 * · 전혀 다른 폰·PC에서 1:1 · 2:2 · 3:3 · 최대 30명이 같은 방(4자리 숫자 코드)에서 실시간으로 겨루는 방 저장소.
 * · 저장 위치: playon-academy Firestore `playon3d_rooms/{4자리코드}` (기존 무료 프로젝트 그대로 · 새 서버 0원)
 *    → 보안 규칙: 읽기 공개(중계 화면은 로그인 없이도 볼 수 있음) / 쓰기는 로그인 필수(playon-academy Auth 토큰).
 *    → 로그인한 uid + displayName 을 모든 참가자 항목(uid · name)과 방장 소유(hostUid)에 기록합니다.
 * · 비용 안전장치(0원):
 *    - 프레임/초당 반복 쓰기 없음. 쓰기는 '사건' 때만: 방 만들기 · 입장 · 시작 · 답 선택(참가자당 최소 1.5초 간격) · 종료.
 *    - 읽기는 단일 문서 GET 폴링(2.5초) — 탭이 숨겨지면 멈추고, 경기가 끝나면 멈춥니다.
 *    - 방 문서에는 createdAt · expiresAt(24시간) 를 넣고, 만든 방이 너무 많으면(25개) 새 방 만들기를 막습니다.
 *    - 만료된 방은 새 방을 만들 때 조용히 정리합니다.
 * · Firebase SDK 없이 REST 로만 동작(추가 용량 0KB) · 모든 실패는 Error(code) 로만 던집니다.
 */
import { TOURN_MODE_MAP } from './tournament.js?v=20261226-tutorial1';
import { BUILTIN_QUESTIONS } from '../data/questions.js?v=20261226-tutorial1';
import { QEN } from '../data/questions-en.js?v=20261226-tutorial1';
import { ensureFreshToken } from './auth.js?v=20261226-tutorial1';
import { spreadChoiceOptions } from './choice-spread.js?v=20261226-tutorial1';
import {
  MAX_TEAMS, MAX_TEAM_PLAYERS, teamNamesFor, makeBotParticipant, maxTeamsForMode,
} from './bot-sim.js?v=20261226-tutorial1';

const FB = { projectId: 'playon-academy', apiKey: 'AIzaSyC9HzfiqS21HlJfK31lkr7YpIV4HLUTMqQ' };
const DOCS = `https://firestore.googleapis.com/v1/projects/${FB.projectId}/databases/(default)/documents`;
export const ROOMS_COLLECTION = 'playon3d_rooms';
export const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_ACTIVE_ROOMS = 25;
export const QUIZ_COUNT = 5;
export const PER_Q_MS = 6000;
export const COUNTDOWN_MS = 3000;
export const MIN_WRITE_GAP_MS = 1500;
export const POLL_MS = 2500;

export class RoomError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'RoomError';
    this.code = code || 'room-failed';
  }
}

// ---------------- Firestore REST 값 변환 ----------------
function encVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encVal) } };
  if (typeof v === 'object') return { mapValue: { fields: encFields(v) } };
  return { nullValue: null };
}
function encFields(obj) {
  const out = {};
  Object.keys(obj || {}).forEach((k) => { if (obj[k] !== undefined) out[k] = encVal(obj[k]); });
  return out;
}
function decVal(f) {
  if (!f) return null;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.doubleValue !== undefined) return Number(f.doubleValue);
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.timestampValue !== undefined) return f.timestampValue;
  if (f.nullValue !== undefined) return null;
  if (f.arrayValue) return (f.arrayValue.values || []).map(decVal);
  if (f.mapValue) return decFields(f.mapValue.fields || {});
  return null;
}
function decFields(fields) {
  const out = {};
  Object.keys(fields || {}).forEach((k) => { out[k] = decVal(fields[k]); });
  return out;
}
function docName(code) { return `projects/${FB.projectId}/databases/(default)/documents/${ROOMS_COLLECTION}/${code}`; }

function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
// 동시에 여러 명이 입장·답 제출할 때 충돌(409/FAILED_PRECONDITION)을 부드럽게 풀기 위한 짧은 무작위 대기
function jitter(ms = 70) { return new Promise((r) => setTimeout(r, 20 + Math.random() * ms)); }
function clampPct(v) { return Math.max(0, Math.min(100, Math.round(num(v) * 10) / 10)); }

export function normalizeCode(v) {
  const digits = String(v == null ? '' : v).replace(/\D/g, '');
  return digits.slice(0, 4);
}

function normalizePart(p) {
  return {
    uid: String(p.uid),
    name: String(p.name || '?'),
    displayName: String(p.displayName || p.name || '?'),
    team: p.team == null ? null : num(p.team),
    score: num(p.score),
    correct: num(p.correct),
    answered: num(p.answered),
    progress: num(p.progress),
    joinedAt: num(p.joinedAt),
    bot: !!p.bot,
  };
}

function decodeRoom(doc) {
  if (!doc || !doc.fields) return null;
  const f = decFields(doc.fields);
  const modeInfo = TOURN_MODE_MAP[f.mode] || TOURN_MODE_MAP['1v1'];
  const rawTeamNames = Array.isArray(f.teamNames) ? f.teamNames : [];
  const teamCount = modeInfo.teams
    ? Math.max(2, Math.min(MAX_TEAMS, num(f.teamCount) || rawTeamNames.length || modeInfo.teams))
    : 0;
  const maxPlayers = Math.min(MAX_TEAM_PLAYERS, num(f.maxPlayers) || (modeInfo.teams ? teamCount * modeInfo.teamSize : modeInfo.players));
  const room = {
    code: String(f.code || (doc.name || '').split('/').pop() || ''),
    kind: f.kind || 'casual',
    mode: f.mode || '1v1',
    space: f.space || 'dokdo',
    // 🧭 3단계 통합 방 만들기 선택값 (2026-12-24) — 언어 · 장소 · 입장 URL
    language: f.language || '',
    placeId: f.placeId || '',
    placeLabel: f.placeLabel || '',
    launchUrl: f.launchUrl || '',
    name: f.name || '',
    hostUid: f.hostUid || '',
    hostName: f.hostName || '',
    createdAt: num(f.createdAt),
    updatedAt: num(f.updatedAt),
    expiresAt: num(f.expiresAt),
    status: f.status || 'ready',
    startedAt: num(f.startedAt),
    finishedAt: num(f.finishedAt),
    seed: num(f.seed),
    qCount: num(f.qCount) || QUIZ_COUNT,
    perQMs: num(f.perQMs) || PER_Q_MS,
    countdownMs: num(f.countdownMs) || COUNTDOWN_MS,
    teamNames: rawTeamNames,
    teamCount,
    maxPlayers,
    participants: Array.isArray(f.participants) ? f.participants.filter((p) => p && p.uid).map(normalizePart) : [],
    version: num(f.version) || 1,
    _updateTime: doc.updateTime || '',
  };
  return room;
}

/** 팀전 방의 팀 수 (기본 2팀 · 봇 채우기로 최대 16팀까지 확장) */
export function roomTeamCount(room) {
  const mode = TOURN_MODE_MAP[room && room.mode] || TOURN_MODE_MAP['1v1'];
  if (!mode.teams) return 0;
  return Math.max(2, Math.min(MAX_TEAMS, num(room.teamCount) || (Array.isArray(room.teamNames) && room.teamNames.length) || mode.teams));
}

/** 방 정원 (개인전 30명 · 팀전 팀 수 × 팀 인원 · 최대 32명) */
export function roomMaxPlayers(room) {
  const mode = TOURN_MODE_MAP[room && room.mode] || TOURN_MODE_MAP['1v1'];
  if (!mode.teams) return num(room && room.maxPlayers) || mode.players;
  return Math.min(MAX_TEAM_PLAYERS, num(room && room.maxPlayers) || roomTeamCount(room) * mode.teamSize);
}

async function fetchRaw(code) {
  const c = normalizeCode(code);
  if (!/^\d{4}$/.test(c)) return null;
  const res = await fetch(`${DOCS}/${ROOMS_COLLECTION}/${c}?key=${FB.apiKey}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new RoomError('read-failed', `HTTP ${res.status}`);
  const doc = await res.json();
  return { doc, room: decodeRoom(doc) };
}

/** 공개 읽기(로그인 없이도 가능) — 방 문서 하나를 읽습니다. 없으면 null */
export async function getRoom(code) {
  const raw = await fetchRaw(code);
  return raw ? raw.room : null;
}

/** 진행 중·최근 간편 대결 방 목록 (읽기 공개 · 로그인 불필요 · 만료 전 방만, 최신 활동순 최대 limit개)
 *  — 관리자 16:9 통합 중계 센터의 '진행 중/최근 방 목록'에서 사용 */
export async function listActiveRooms(limit = 8) {
  const now = Date.now();
  const lim = Math.max(1, Math.min(MAX_ACTIVE_ROOMS, Number(limit) || 8));
  const q = {
    structuredQuery: {
      from: [{ collectionId: ROOMS_COLLECTION }],
      where: { fieldFilter: { field: { fieldPath: 'expiresAt' }, op: 'GREATER_THAN', value: { integerValue: String(now) } } },
      limit: MAX_ACTIVE_ROOMS,
    },
  };
  let rows;
  try {
    const res = await fetch(`${DOCS}:runQuery?key=${FB.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q), cache: 'no-store',
    });
    if (!res.ok) throw new RoomError('read-failed', `HTTP ${res.status}`);
    rows = await res.json().catch(() => []);
  } catch (e) {
    throw e instanceof RoomError ? e : new RoomError('read-failed', (e && e.message) || 'network');
  }
  const rooms = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && r.document)
    .map((r) => decodeRoom(r.document))
    .filter((r) => r && r.expiresAt > now);
  rooms.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return rooms.slice(0, lim);
}

async function tokenOrThrow() {
  let token = '';
  try { token = await ensureFreshToken(); } catch (_) { token = ''; }
  if (!token) throw new RoomError('auth-required');
  return token;
}

async function commit(writes, token) {
  let res;
  try {
    res = await fetch(`${DOCS}:commit?key=${FB.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ writes }),
    });
  } catch (_) {
    throw new RoomError('network');
  }
  const json = await res.json().catch(() => ({}));
  if (res.ok) return json;
  const status = (json && json.error && json.error.status) || '';
  if (res.status === 401 || res.status === 403 || status === 'UNAUTHENTICATED' || status === 'PERMISSION_DENIED') {
    throw new RoomError('auth-required');
  }
  if (status === 'ALREADY_EXISTS' || status === 'FAILED_PRECONDITION' || status === 'ABORTED' || res.status === 409) {
    throw new RoomError('conflict');
  }
  if (status === 'NOT_FOUND' || res.status === 404) throw new RoomError('not-found');
  throw new RoomError('write-failed', `HTTP ${res.status} ${status}`);
}

// ---------------- 방 개수 제한 / 만료 정리 (0원 안전장치) ----------------
async function countActiveRooms(now) {
  const q = {
    structuredQuery: {
      from: [{ collectionId: ROOMS_COLLECTION }],
      where: { fieldFilter: { field: { fieldPath: 'expiresAt' }, op: 'GREATER_THAN', value: { integerValue: String(now) } } },
      select: { fields: [{ fieldPath: '__name__' }] },
      limit: MAX_ACTIVE_ROOMS + 1,
    },
  };
  try {
    const res = await fetch(`${DOCS}:runQuery?key=${FB.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q),
    });
    if (!res.ok) return 0;
    const rows = await res.json().catch(() => []);
    return Array.isArray(rows) ? rows.filter((r) => r && r.document).length : 0;
  } catch (_) {
    return 0;
  }
}

async function cleanupExpiredRooms(token, now) {
  const q = {
    structuredQuery: {
      from: [{ collectionId: ROOMS_COLLECTION }],
      where: { fieldFilter: { field: { fieldPath: 'expiresAt' }, op: 'LESS_THAN_OR_EQUAL', value: { integerValue: String(now) } } },
      select: { fields: [{ fieldPath: '__name__' }] },
      limit: 4,
    },
  };
  try {
    const res = await fetch(`${DOCS}:runQuery?key=${FB.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q),
    });
    if (!res.ok) return;
    const rows = await res.json().catch(() => []);
    const names = (Array.isArray(rows) ? rows : []).map((r) => r && r.document && r.document.name).filter(Boolean);
    if (!names.length) return;
    await commit(names.map((name) => ({ delete: name })), token);
  } catch (_) {}
}

// ---------------- 방 만들기 ----------------
function randomCode() {
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return String(1000 + (buf[0] % 9000));
  } catch (_) {
    return String(1000 + Math.floor(Math.random() * 9000));
  }
}
function randomSeed() { return Math.floor(Math.random() * 1e9) + 7; }
function defaultNickname(user) {
  const n = (user && user.displayName) || '';
  if (n) return String(n).trim().slice(0, 20);
  const e = (user && user.email) || '';
  return (e.split('@')[0] || 'Player').replace(/[._-]+/g, ' ').trim().slice(0, 20) || 'Player';
}

function buildParticipant(user, nickname, team, now) {
  const name = String(nickname || defaultNickname(user)).trim().slice(0, 20) || defaultNickname(user);
  return {
    uid: user.uid,
    name,
    displayName: user.displayName || name,
    team: team == null ? null : team,
    score: 0, correct: 0, answered: 0, progress: 0, joinedAt: now,
  };
}

export async function createRoom({ mode = '1v1', space = 'dokdo', user, nickname = '', language = '', placeId = '', placeLabel = '', launchUrl = '' }) {
  if (!user || !user.uid) throw new RoomError('auth-required');
  const token = await tokenOrThrow();
  const now = Date.now();
  if ((await countActiveRooms(now)) >= MAX_ACTIVE_ROOMS) throw new RoomError('room-limit');
  cleanupExpiredRooms(token, now).catch(() => {});

  const m = TOURN_MODE_MAP[mode] ? mode : '1v1';
  const mInfo = TOURN_MODE_MAP[m];
  const sp = ['dokdo', 'malmun', 'younggo', 'hangyeore', 'uiwang'].includes(space) ? space : 'dokdo';
  const lg = ['ko', 'en', 'ev'].includes(language) ? language : 'ko';
  const pid = String(placeId || '').slice(0, 40);
  const plabel = String(placeLabel || '').slice(0, 60);
  const lurl = String(launchUrl || '').slice(0, 300);
  const nick = String(nickname || '').trim().slice(0, 20) || defaultNickname(user);

  for (let attempt = 0; attempt < 12; attempt++) {
    const code = randomCode();
    // 이미 쓰는 코드면 다른 번호로
    try {
      const exists = await fetchRaw(code);
      if (exists) continue;
    } catch (_) { /* 읽기 실패 시 그대로 시도 */ }
    const room = {
      code, kind: 'casual', mode: m, space: sp,
      language: lg, placeId: pid, placeLabel: plabel, launchUrl: lurl,
      name: `${TOURN_MODE_MAP[m].short} · ${nick}`,
      hostUid: user.uid, hostName: nick,
      createdAt: now, updatedAt: now, expiresAt: now + ROOM_TTL_MS,
      status: 'ready', startedAt: 0, finishedAt: 0,
      seed: 0, qCount: QUIZ_COUNT, perQMs: PER_Q_MS, countdownMs: COUNTDOWN_MS,
      teamNames: mInfo.teams ? ['A팀', 'B팀'] : [],
      teamCount: mInfo.teams ? 2 : 0,
      maxPlayers: mInfo.players,
      participants: [buildParticipant(user, nick, mInfo.teams ? 0 : null, now)],
      version: 1,
    };
    const write = {
      update: { name: docName(code), fields: encFields(room) },
      currentDocument: { exists: false },
    };
    try {
      const out = await commit([write], token);
      room._updateTime = (out && out.writeResults && out.writeResults[0] && out.writeResults[0].updateTime) || '';
      return room;
    } catch (e) {
      if (e.code === 'conflict') continue; // 같은 코드를 다른 사람이 먼저 만들었음 → 다른 번호로
      throw e;
    }
  }
  throw new RoomError('no-code');
}

// ---------------- 방 입장 ----------------
// 사람이 가장 적은 팀을 고르고, 팀이 꽉 차 있지만 AI 봇이 있으면 봇 한 자리를 비워 사람이 들어갈 수 있게 합니다.
function chooseTeamForJoin(parts, teamCount, teamSize) {
  let best = null;
  for (let t = 0; t < teamCount; t++) {
    const idxs = [];
    for (let i = 0; i < parts.length; i++) if ((parts[i].team == null ? 0 : parts[i].team) === t) idxs.push(i);
    const humans = idxs.filter((i) => !parts[i].bot).length;
    const botIdxs = idxs.filter((i) => parts[i].bot);
    const free = teamSize - idxs.length;
    if (free <= 0 && botIdxs.length === 0) continue; // 사람만으로 꽉 참 → 들어갈 자리 없음
    const evict = free > 0 ? -1 : botIdxs[botIdxs.length - 1];
    const key = [humans, free > 0 ? 0 : 1, t];
    if (!best || key[0] < best.key[0]
      || (key[0] === best.key[0] && (key[1] < best.key[1] || (key[1] === best.key[1] && key[2] < best.key[2])))) {
      best = { team: t, evict, key };
    }
  }
  return best;
}

export async function joinRoom(code, user, nickname = '') {
  if (!user || !user.uid) return { ok: false, error: 'auth-required' };
  const c = normalizeCode(code);
  if (!/^\d{4}$/.test(c)) return { ok: false, error: 'not-found' };
  const token = await tokenOrThrow();
  const mode = TOURN_MODE_MAP;
  for (let attempt = 0; attempt < 14; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) return { ok: false, error: 'not-found' };
    const room = raw.room;
    const now = Date.now();
    if (room.expiresAt && room.expiresAt < now) return { ok: false, error: 'expired', room };
    const nick = String(nickname || '').trim().slice(0, 20) || defaultNickname(user);
    const existing = room.participants.find((p) => p.uid === user.uid);
    if (existing) {
      if (existing.name === nick) return { ok: true, room, rejoined: true };
      existing.name = nick;
      room.version = num(room.version) + 1;
      room.updatedAt = now;
      try {
        await commit([{
          update: { name: docName(c), fields: encFields({ participants: room.participants, version: room.version, updatedAt: now }) },
          updateMask: { fieldPaths: ['participants', 'version', 'updatedAt'] },
          currentDocument: { updateTime: raw.doc.updateTime },
        }], token);
        return { ok: true, room, rejoined: true };
      } catch (e) {
        if (e.code === 'conflict') { await jitter(); continue; }
        throw e;
      }
    }
    if (room.status !== 'ready') return { ok: false, error: room.status === 'finished' ? 'finished' : 'started', room };
    const mInfo = mode[room.mode] || mode['1v1'];
    const cap = roomMaxPlayers(room);
    const teamCount = roomTeamCount(room);
    let team = null;
    let evictIdx = -1;
    if (mInfo.teams) {
      // 사람이 적은 팀으로 균형 배정 · 팀이 꽉 찼어도 AI 봇이 있으면 그 자리를 사람에게
      const pick = chooseTeamForJoin(room.participants, teamCount, mInfo.teamSize);
      if (!pick) return { ok: false, error: 'full', room };
      team = pick.team; evictIdx = pick.evict;
    } else if (room.participants.length >= cap) {
      // 30명 개인전: 정원이지만 AI 봇이 있으면 봇 한 명을 비우고 사람이 입장
      const botIdxs = room.participants.map((p, i) => (p.bot ? i : -1)).filter((i) => i >= 0);
      if (!botIdxs.length) return { ok: false, error: 'full', room };
      evictIdx = botIdxs[botIdxs.length - 1];
    }
    if (evictIdx >= 0) room.participants.splice(evictIdx, 1);
    room.participants.push(buildParticipant(user, nick, team, now));
    room.version = num(room.version) + 1;
    room.updatedAt = now;
    try {
      const out = await commit([{
        update: { name: docName(c), fields: encFields({ participants: room.participants, version: room.version, updatedAt: now }) },
        updateMask: { fieldPaths: ['participants', 'version', 'updatedAt'] },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      room._updateTime = (out && out.writeResults && out.writeResults[0] && out.writeResults[0].updateTime) || '';
      return { ok: true, room };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; } // 동시에 입장 → 다시 읽고 정원·팀 재계산
      throw e;
    }
  }
  // 재시도가 모두 겹쳤다면 마지막으로 실제 상태를 확인해 정원 마감/이미 시작 같은 정확한 안내를 돌려 줍니다.
  const lastRaw = await fetchRaw(c);
  if (!lastRaw || !lastRaw.room) return { ok: false, error: 'not-found' };
  const lastRoom = lastRaw.room;
  if (lastRoom.participants.some((p) => p.uid === user.uid)) return { ok: true, room: lastRoom, rejoined: true };
  const lm = mode[lastRoom.mode] || mode['1v1'];
  if (lastRoom.status !== 'ready') return { ok: false, error: lastRoom.status === 'finished' ? 'finished' : 'started', room: lastRoom };
  const lastFull = lm.teams
    ? !chooseTeamForJoin(lastRoom.participants, roomTeamCount(lastRoom), lm.teamSize)
    : (lastRoom.participants.length >= roomMaxPlayers(lastRoom) && !lastRoom.participants.some((p) => p.bot));
  if (lastFull) return { ok: false, error: 'full', room: lastRoom };
  throw new RoomError('conflict');
}

// ---------------- 방 나가기 / 닫기 ----------------
export async function leaveRoom(code, uid) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) return { ok: true };
    const room = raw.room;
    try {
      if (room.hostUid === uid && room.status === 'ready') {
        await commit([{ delete: docName(c), currentDocument: { updateTime: raw.doc.updateTime } }], token);
        return { ok: true, closed: true };
      }
      const before = room.participants.length;
      room.participants = room.participants.filter((p) => p.uid !== uid);
      if (room.participants.length === before) return { ok: true };
      room.version = num(room.version) + 1;
      room.updatedAt = Date.now();
      await commit([{
        update: { name: docName(c), fields: encFields({ participants: room.participants, version: room.version, updatedAt: room.updatedAt }) },
        updateMask: { fieldPaths: ['participants', 'version', 'updatedAt'] },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      return { ok: true };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      if (e.code === 'not-found') return { ok: true };
      throw e;
    }
  }
  return { ok: true };
}

export async function closeRoom(code, uid) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) return { ok: true, closed: true };
    if (raw.room.hostUid !== uid) throw new RoomError('not-host');
    try {
      await commit([{ delete: docName(c), currentDocument: { updateTime: raw.doc.updateTime } }], token);
      return { ok: true, closed: true };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      if (e.code === 'not-found') return { ok: true, closed: true };
      throw e;
    }
  }
  throw new RoomError('conflict');
}

// ---------------- 게임 시작 / 다시 하기 / 종료 ----------------
function resetParticipants(list) {
  return list.map((p) => ({ ...p, score: 0, correct: 0, answered: 0, progress: 0 }));
}

export async function startRoom(code, uid) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) throw new RoomError('not-found');
    const room = raw.room;
    if (room.hostUid !== uid) throw new RoomError('not-host');
    if (room.status === 'live') return { ok: true, room };
    if (room.status === 'finished') return { ok: false, error: 'already-started', room };
    if (room.participants.length < 2) return { ok: false, error: 'need-players', room };
    const now = Date.now();
    const patch = {
      status: 'live', startedAt: now, finishedAt: 0,
      seed: randomSeed(), qCount: QUIZ_COUNT, perQMs: PER_Q_MS, countdownMs: COUNTDOWN_MS,
      participants: resetParticipants(room.participants),
      version: num(room.version) + 1, updatedAt: now,
    };
    try {
      const out = await commit([{
        update: { name: docName(c), fields: encFields(patch) },
        updateMask: { fieldPaths: Object.keys(patch) },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      Object.assign(room, patch);
      room._updateTime = (out && out.writeResults && out.writeResults[0] && out.writeResults[0].updateTime) || '';
      return { ok: true, room };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      throw e;
    }
  }
  throw new RoomError('conflict');
}

export async function restartRoom(code, uid) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) throw new RoomError('not-found');
    const room = raw.room;
    if (room.hostUid !== uid) throw new RoomError('not-host');
    const now = Date.now();
    const live = room.participants.filter((p) => p.uid);
    const patch = {
      status: 'ready', startedAt: 0, finishedAt: 0, seed: 0,
      participants: resetParticipants(live), version: num(room.version) + 1, updatedAt: now,
    };
    try {
      const out = await commit([{
        update: { name: docName(c), fields: encFields(patch) },
        updateMask: { fieldPaths: Object.keys(patch) },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      Object.assign(room, patch);
      room._updateTime = (out && out.writeResults && out.writeResults[0] && out.writeResults[0].updateTime) || '';
      return { ok: true, room };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      throw e;
    }
  }
  throw new RoomError('conflict');
}

/** 내 점수·진행률만 저장 (사건 때만 호출 · 호출부에서 1.5초 간격 제한) */
export async function submitProgress(code, uid, patch) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) throw new RoomError('not-found');
    const room = raw.room;
    if (room.status !== 'live') return room;
    const p = room.participants.find((x) => x.uid === uid);
    if (!p) throw new RoomError('not-in-room');
    const next = {
      score: num(patch.score),
      correct: num(patch.correct),
      answered: num(patch.answered),
      progress: clampPct(patch.progress),
    };
    if (p.score === next.score && p.correct === next.correct && p.answered === next.answered && p.progress === next.progress) return room;
    Object.assign(p, next);
    room.version = num(room.version) + 1;
    room.updatedAt = Date.now();
    try {
      await commit([{
        update: { name: docName(c), fields: encFields({ participants: room.participants, version: room.version, updatedAt: room.updatedAt }) },
        updateMask: { fieldPaths: ['participants', 'version', 'updatedAt'] },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      return room;
    } catch (e) {
      if (e.code === 'conflict') { await jitter(60); continue; }
      throw e;
    }
  }
  throw new RoomError('conflict');
}

// ---------------- 🤖 AI 봇으로 빈자리 채우기 / 봇 모두 비우기 (대기실 · 방장만) ----------------
function sameParticipants(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// 사람은 그대로 두고, 모드에 맞게 봇 참가자를 다시 구성합니다.
//  · 30명 개인전: 정원 30명까지 빈자리를 AI 봇으로
//  · 팀전(2:2 · 3:3): 지정한 팀 수(최대 16팀/32명)까지 팀을 만들고 빈 자리를 AI 봇으로
function rebuildForBots(room, humans, targetTeamCount) {
  const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
  const now = Date.now();
  const list = humans.map((h) => ({ ...h })).sort((a, b) => (num(a.joinedAt) - num(b.joinedAt)) || String(a.uid).localeCompare(String(b.uid)));
  if (mode.teams) {
    const teamSize = mode.teamSize;
    const maxTeams = maxTeamsForMode(mode);
    const minTeams = Math.max(2, Math.ceil(list.length / teamSize));
    let target = targetTeamCount ? Math.round(num(targetTeamCount)) : Math.max(roomTeamCount(room), minTeams);
    target = Math.max(minTeams, Math.min(maxTeams, target));
    // 기존 팀이 유효하면 유지, 아니면 사람이 적은 팀으로
    const counts = new Array(target).fill(0);
    list.forEach((h) => {
      const t = h.team == null ? -1 : Number(h.team);
      if (t >= 0 && t < target && counts[t] < teamSize) { h.team = t; counts[t] += 1; }
      else h.team = null;
    });
    list.forEach((h) => {
      if (h.team != null) return;
      let best = 0;
      for (let t = 1; t < target; t++) if (counts[t] < counts[best]) best = t;
      h.team = best; counts[best] += 1;
    });
    const parts = list.slice();
    let seq = 0;
    for (let t = 0; t < target; t++) {
      for (let k = counts[t]; k < teamSize; k++) { seq += 1; parts.push(makeBotParticipant(seq, t, now)); }
    }
    return { participants: parts, teamCount: target, teamNames: teamNamesFor(target), maxPlayers: target * teamSize };
  }
  const cap = mode.players;
  const parts = list.slice(0, cap);
  let seq = 0;
  while (parts.length < cap) { seq += 1; parts.push(makeBotParticipant(seq, null, now)); }
  return { participants: parts, teamCount: 0, teamNames: [], maxPlayers: cap };
}

export async function fillBotsWithAi(code, uid, { teamCount } = {}) {
  const c = normalizeCode(code);
  if (!/^\d{4}$/.test(c)) throw new RoomError('not-found');
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 10; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) throw new RoomError('not-found');
    const room = raw.room;
    if (room.hostUid !== uid) throw new RoomError('not-host');
    if (room.status !== 'ready') return { ok: false, error: 'not-ready', room };
    const humans = room.participants.filter((p) => !p.bot);
    const next = rebuildForBots(room, humans, teamCount);
    const nextParts = next.participants.map(normalizePart);
    const addedBots = nextParts.filter((p) => p.bot).length;
    const same = sameParticipants(nextParts, room.participants.map(normalizePart))
      && JSON.stringify(next.teamNames) === JSON.stringify(room.teamNames || [])
      && next.teamCount === num(room.teamCount)
      && next.maxPlayers === num(room.maxPlayers);
    if (same) return { ok: true, room, addedBots, unchanged: true };
    const now = Date.now();
    const patch = {
      participants: nextParts, teamNames: next.teamNames, teamCount: next.teamCount,
      maxPlayers: next.maxPlayers, version: num(room.version) + 1, updatedAt: now,
    };
    try {
      await commit([{
        update: { name: docName(c), fields: encFields(patch) },
        updateMask: { fieldPaths: Object.keys(patch) },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      Object.assign(room, patch);
      return { ok: true, room, addedBots, teamCount: next.teamCount };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      throw e;
    }
  }
  throw new RoomError('conflict');
}

export async function clearBots(code, uid) {
  const c = normalizeCode(code);
  if (!/^\d{4}$/.test(c)) throw new RoomError('not-found');
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 10; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) throw new RoomError('not-found');
    const room = raw.room;
    if (room.hostUid !== uid) throw new RoomError('not-host');
    if (room.status !== 'ready') return { ok: false, error: 'not-ready', room };
    const humans = room.participants.filter((p) => !p.bot)
      .map((h) => ({ ...h }))
      .sort((a, b) => (num(a.joinedAt) - num(b.joinedAt)) || String(a.uid).localeCompare(String(b.uid)));
    const removed = room.participants.length - humans.length;
    if (!removed) return { ok: true, room, removed: 0, unchanged: true };
    const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
    let patch;
    if (mode.teams) {
      const teamSize = mode.teamSize;
      const needed = Math.max(mode.teams, Math.min(MAX_TEAMS, Math.max(2, Math.ceil(humans.length / teamSize))));
      // 사람을 팀에 라운드로빈으로 고르게 분산 (예: 2:2 사람 2명 → A팀·B팀 한 명씩)
      humans.forEach((h, i) => { h.team = i % needed; });
      patch = {
        participants: humans.map(normalizePart), teamNames: teamNamesFor(needed), teamCount: needed,
        maxPlayers: needed * teamSize, version: num(room.version) + 1, updatedAt: Date.now(),
      };
    } else {
      patch = {
        participants: humans.map(normalizePart), teamNames: [], teamCount: 0,
        maxPlayers: mode.players, version: num(room.version) + 1, updatedAt: Date.now(),
      };
    }
    try {
      await commit([{
        update: { name: docName(c), fields: encFields(patch) },
        updateMask: { fieldPaths: Object.keys(patch) },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      Object.assign(room, patch);
      return { ok: true, room, removed };
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      throw e;
    }
  }
  throw new RoomError('conflict');
}

/**
 * 방장 전용 · 봇 점수 묶음 저장 (2.5초 주기 1문서/배치).
 * 최신 문서를 다시 읽어 그 사이에 들어온 사람 점수는 건드리지 않고,
 * states({ uid: {score,correct,answered,progress} })에 있는 봇들만 반영합니다.
 */
export async function commitBotProgress(code, uid, states) {
  const c = normalizeCode(code);
  if (!/^\d{4}$/.test(c)) return null;
  const token = await tokenOrThrow();
  const map = states || {};
  for (let attempt = 0; attempt < 12; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) return null;
    const room = raw.room;
    if (room.hostUid !== uid) throw new RoomError('not-host');
    if (room.status !== 'live') return room;
    let changed = false;
    const participants = room.participants.map((p) => {
      if (!p.bot) return p;
      const d = map[p.uid];
      if (!d) return p;
      const next = {
        ...p, score: num(d.score), correct: num(d.correct),
        answered: num(d.answered), progress: clampPct(d.progress),
      };
      if (next.score !== p.score || next.correct !== p.correct || next.answered !== p.answered || next.progress !== p.progress) changed = true;
      return next;
    });
    if (!changed) return room;
    room.version = num(room.version) + 1;
    room.updatedAt = Date.now();
    try {
      await commit([{
        update: { name: docName(c), fields: encFields({ participants, version: room.version, updatedAt: room.updatedAt }) },
        updateMask: { fieldPaths: ['participants', 'version', 'updatedAt'] },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      room.participants = participants;
      return room;
    } catch (e) {
      if (e.code === 'conflict') { await jitter(120); continue; }
      if (e.code === 'not-found') return null;
      throw e;
    }
  }
  throw new RoomError('conflict');
}

/** 시간이 다 됐을 때 방 상태를 finished 로 마무리 (참가자 누구나 1회 · 이미 끝났으면 쓰지 않음) */
export async function finishRoom(code) {
  const c = normalizeCode(code);
  const token = await tokenOrThrow();
  for (let attempt = 0; attempt < 5; attempt++) {
    const raw = await fetchRaw(c);
    if (!raw || !raw.room) return null;
    const room = raw.room;
    if (room.status !== 'live') return room;
    const now = Date.now();
    const qCount = room.qCount || QUIZ_COUNT;
    const participants = room.participants.map((p) => ({
      ...p,
      progress: p.answered >= qCount ? 100 : clampPct((p.answered / qCount) * 100),
    }));
    const patch = { status: 'finished', finishedAt: now, participants, version: num(room.version) + 1, updatedAt: now };
    try {
      await commit([{
        update: { name: docName(c), fields: encFields(patch) },
        updateMask: { fieldPaths: Object.keys(patch) },
        currentDocument: { updateTime: raw.doc.updateTime },
      }], token);
      Object.assign(room, patch);
      return room;
    } catch (e) {
      if (e.code === 'conflict') { await jitter(); continue; }
      if (e.code === 'auth-required') throw e;
      return null;
    }
  }
  return null;
}

// ---------------- 실시간 폴링 (2.5초 · 숨긴 탭 정지 · 끝나면 정지) ----------------
export function subscribeRoom(code, cb, { intervalMs = POLL_MS } = {}) {
  let stopped = false;
  let timer = null;
  let inflight = false;
  let lastRoom = null;
  let lastError = null;

  function schedule(ms) {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(fetchNow, ms);
  }
  async function fetchNow() {
    if (stopped || inflight) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    inflight = true;
    try {
      const room = await getRoom(code);
      inflight = false;
      if (stopped) return;
      lastRoom = room; lastError = null;
      cb(room, null);
      if (!room) { stopped = true; return; }
      if (room.status === 'finished') { stopped = true; return; }
      schedule(intervalMs);
    } catch (e) {
      inflight = false;
      if (stopped) return;
      lastError = e;
      cb(lastRoom, e);
      schedule(4000);
    }
  }
  function onVis() {
    if (stopped) return;
    if (document.hidden) { clearTimeout(timer); }
    else { clearTimeout(timer); fetchNow(); }
  }
  document.addEventListener('visibilitychange', onVis);
  fetchNow();
  return {
    stop() {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    },
    refresh() {
      if (stopped) { stopped = false; document.addEventListener('visibilitychange', onVis); }
      clearTimeout(timer);
      fetchNow();
    },
    get room() { return lastRoom; },
    get error() { return lastError; },
  };
}

// ---------------- 점수 저장 쓰로틀(최소 1.5초 간격) ----------------
export function createProgressWriter(code, uid, { minGapMs = MIN_WRITE_GAP_MS, onError } = {}) {
  let last = 0;
  let timer = null;
  let pending = null;
  let inFlight = false;
  async function run() {
    if (inFlight || pending == null) return;
    const wait = Math.max(0, last + minGapMs - Date.now());
    if (wait > 0) {
      clearTimeout(timer);
      timer = setTimeout(run, wait);
      return;
    }
    const patch = pending; pending = null;
    last = Date.now(); inFlight = true;
    try { await submitProgress(code, uid, patch); }
    catch (e) { if (onError) { try { onError(e); } catch (_) {} } }
    inFlight = false;
    if (pending != null) run();
  }
  return {
    push(patch) { pending = { ...patch }; run(); },
    flush() { if (pending != null) { last = 0; clearTimeout(timer); run(); } },
    stop() { clearTimeout(timer); pending = null; },
  };
}

// ---------------- 방 상태 계산 (중계·게임 공용) ----------------
export function roomDurationMs(room) {
  const qCount = num(room && room.qCount) || QUIZ_COUNT;
  const perQMs = num(room && room.perQMs) || PER_Q_MS;
  const countdownMs = num(room && room.countdownMs) || COUNTDOWN_MS;
  return countdownMs + qCount * perQMs;
}

export function computeRoomState(room, now = Date.now()) {
  const mode = TOURN_MODE_MAP[room.mode] || TOURN_MODE_MAP['1v1'];
  const qCount = num(room.qCount) || QUIZ_COUNT;
  const perQMs = num(room.perQMs) || PER_Q_MS;
  const countdownMs = num(room.countdownMs) || COUNTDOWN_MS;
  const durationMs = countdownMs + qCount * perQMs;
  const live = room.status === 'live' || room.status === 'finished';
  const rawElapsed = live && room.startedAt ? Math.max(0, now - room.startedAt) : 0;
  const isDone = room.status === 'finished' || (room.status === 'live' && rawElapsed >= durationMs);
  const elapsedMs = Math.min(rawElapsed, durationMs);
  const remainingMs = isDone ? 0 : Math.max(0, durationMs - rawElapsed);
  let phase = 'ready';
  if (room.status === 'finished') phase = 'finished';
  else if (room.status === 'live') phase = rawElapsed < countdownMs ? 'countdown' : (rawElapsed >= durationMs ? 'finished' : 'question');
  const qIndex = phase === 'question' ? Math.min(qCount - 1, Math.floor((rawElapsed - countdownMs) / perQMs))
    : (phase === 'finished' ? qCount - 1 : 0);
  const qElapsed = phase === 'question' ? (rawElapsed - countdownMs) - qIndex * perQMs : 0;
  const qRemainingMs = phase === 'question' ? Math.max(0, perQMs - qElapsed) : 0;

  const rows = (room.participants || []).map((p, i) => {
    const answered = num(p.answered);
    const progress = p.progress ? clampPct(p.progress) : clampPct((answered / qCount) * 100);
    const isBot = !!p.bot;
    return {
      id: p.uid, idx: i, uid: p.uid, name: isBot ? `🤖 ${p.name || 'AI'}` : (p.name || '?'), team: p.team == null ? null : p.team,
      bot: isBot,
      score: num(p.score), correct: num(p.correct), answered,
      progress: isDone && answered >= qCount ? 100 : progress,
      finished: isDone || answered >= qCount,
      finishedMs: 0, joinedAt: num(p.joinedAt),
    };
  }).sort((a, b) => (b.score - a.score) || (b.correct - a.correct) || (a.joinedAt - b.joinedAt) || String(a.name).localeCompare(String(b.name)));
  const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }));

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
      name: (room.teamNames && room.teamNames[tm.team]) || teamNamesFor(tm.team + 1)[tm.team] || 'A팀',
      progress: Math.round((tm.progressSum / Math.max(1, tm.count)) * 10) / 10,
    })).sort((a, b) => (b.score - a.score) || (b.progress - a.progress) || (a.team - b.team));
    teams.forEach((tm, k) => { tm.rank = k + 1; });
  }

  return {
    live, isDone, phase, elapsedMs, rawElapsedMs: rawElapsed, durationMs, remainingMs,
    qIndex, qRemainingMs, qCount, perQMs, countdownMs,
    total: rows.length, finishedCount: rows.filter((r) => r.finished).length,
    rows: ranked, ranked, teams, leader: ranked[0] || null, leaderTeam: teams[0] || null,
  };
}

// ---------------- 동기화 문제 (같은 seed → 모든 기기에서 같은 문제) ----------------
function mulberry32(a) {
  let t = (Number(a) || 1) >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickQuestions(seed, count = QUIZ_COUNT, lang = 'ko') {
  // 영어 방(language=en)은 영어 문제은행(QEN)으로 출제합니다. (JA·ZH·VI·ID·ES 도 영어 폴백 — 기존 퀴즈 엔진과 동일)
  const wantEn = !!lang && lang !== 'ko' && lang !== 'ev';
  const SUBJECT_EN = {
    '한국 상식': 'Korean General Knowledge', '한국 역사': 'Korean History', '한국 문화': 'Korean Culture',
    '한국어': 'Korean Language', '영어': 'English', '세계 상식': 'World Knowledge', '과학·수학': 'Science & Math',
  };
  const pool = BUILTIN_QUESTIONS.filter((q) => q && q.q && q.answer && (
    (q.type === 'ox') || (q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 2)
  )).map((q) => {
    let qq = q.q; let opts = q.type === 'ox' ? ['O', 'X'] : q.options.slice(0, 4); let ans = String(q.answer);
    const subj = q.subject || '';
    if (wantEn && QEN[q.id]) {
      const en = QEN[q.id];
      const txQ = en[0]; const txOpts = en[1]; const txAns = en[2];
      if (txQ) qq = txQ;
      if (q.type === 'mcq' && Array.isArray(txOpts) && txOpts.length >= 2) { opts = txOpts.slice(0, 4); ans = String(txAns); }
    }
    return { id: q.id, subject: wantEn ? (SUBJECT_EN[subj] || subj) : subj, q: qq, type: q.type, options: opts, answer: ans };
  });
  const rnd = mulberry32(seed || 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, Math.max(1, Math.min(count || QUIZ_COUNT, pool.length)));
  // 🎲 보기 셔플(2026-12-24): 예전에는 문제 순서만 seed 셔플되고 보기는 은행 순서(정답 ① 89.9%) 그대로였다.
  //    같은 방 seed → 모든 참가자·기기가 똑같은 보기 순서(균형 배치 · 정답은 문자열 그대로).
  return spreadChoiceOptions(picked, rnd);
}

export function roomInviteUrl(code) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/tournaments?tab=quick&join=${normalizeCode(code)}`;
}
export function roomBroadcastUrl(code) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/broadcast?code=${normalizeCode(code)}`;
}
