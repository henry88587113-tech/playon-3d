// PLAY ON 3D — 📺 독도는 한글땅 16:9 중계 상태 동기화 (1호 인천공항 · 2호 남산타워 미로)
// · 같은 브라우저의 탭끼리 BroadcastChannel(주) + localStorage(보조·새 탭에서도 최근 상태 복원) 로 상태를 공유합니다.
// · 플레이 탭(dokdo-global.js)이 문 통과·점수·경과 시간을 publish → 중계 탭(#/dokdo-broadcast)이 실시간 표시.
// · 중계 탭의 AI 관전 시연·리셋도 같은 채널로 publish 되어 다른 중계 탭에도 함께 반영됩니다.
// · 기존 1·2호 플레이 로직은 건드리지 않고, 상태를 '읽어서 알리기만' 합니다.

export const DOKDO_BROADCAST_CHANNEL = 'p3d-dokdo-broadcast-v1';
export const DOKDO_BROADCAST_KEY = 'p3d.dokdoBroadcast.v1';
export const DOKDO_DOOR_TOTAL = 5;
export const DOKDO_POINTS_PER_DOOR = 200;

export const DOKDO_BC_COURSES = {
  icn: {
    id: 'icn', no: 1, emoji: '✈️',
    title: '독도는 한글땅 1호 · 인천공항 터미널',
    short: '1호 · 인천공항',
    tag: '독도는 한글땅 1호 · 인천공항 터미널',
    sub: 'ICN AIRPORT TERMINAL',
    img: './assets/hub/dokdo.jpg',
  },
  namsan: {
    id: 'namsan', no: 2, emoji: '🗼',
    title: '독도는 한글땅 2호 · 남산타워 전망대 미로',
    short: '2호 · 남산타워',
    tag: '독도는 한글땅 2호 · 남산타워 전망대 미로',
    sub: 'NAMSAN TOWER OBSERVATORY',
    img: './assets/hub/dokdo.jpg',
  },
  stage: {
    id: 'stage', no: 3, emoji: '🎪',
    title: '독도는 한글땅 본선 · 독도 앞마당 메인 무대 광장',
    short: '본선 · 메인 무대 광장',
    tag: '독도는 한글땅 본선 · 독도 앞마당 메인 무대 광장',
    sub: 'DOKDO FRONT YARD MAIN STAGE',
    img: './assets/dokdo-stage/dokdo_panorama_sunset.jpg',
  },
};
export const DOKDO_COURSE_IDS = Object.keys(DOKDO_BC_COURSES);

/** '1' | '2' | '3' | 'icn' | 'namsan' | 'stage' | '' → 'icn' | 'namsan' | 'stage' */
export function normalizeCourse(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase();
  if (s === 'namsan' || s === '2' || s === '2호') return 'namsan';
  if (s === 'stage' || s === '3' || s === '3호' || s === 'mainstage' || s === 'plaza') return 'stage';
  return 'icn';
}

export function normalizeDokdoState(input = {}) {
  const course = normalizeCourse(input.course);
  const openedRaw = Array.isArray(input.opened) ? input.opened : [];
  const opened = Array.from({ length: DOKDO_DOOR_TOTAL }, (_, i) => !!openedRaw[i]);
  const passed = opened.filter(Boolean).length;
  const di = Number(input.doorIdx);
  const doorIdx = Number.isFinite(di) ? Math.max(0, Math.min(DOKDO_DOOR_TOTAL, Math.floor(di))) : passed;
  const source = ['play', 'demo'].includes(input.source) ? input.source : 'idle';
  let status = ['idle', 'live', 'finished', 'ended'].includes(input.status) ? input.status : (source === 'idle' ? 'idle' : 'live');
  if (source === 'idle') status = 'idle';
  const sc = Number(input.score);
  const score = Number.isFinite(sc) ? Math.max(0, Math.round(sc)) : passed * DOKDO_POINTS_PER_DOOR;
  return {
    type: 'state', v: 1, course, source, status,
    doorIdx, opened, passed,
    remaining: Math.max(0, DOKDO_DOOR_TOTAL - passed),
    door: Math.min(doorIdx + 1, DOKDO_DOOR_TOTAL),
    score,
    startedAt: Math.max(0, Number(input.startedAt) || 0),
    elapsedMs: Math.max(0, Math.round(Number(input.elapsedMs) || 0)),
    name: String(input.name || '').slice(0, 24),
    ts: Math.max(0, Number(input.ts) || Date.now()),
  };
}

/** 이탈(대기) 상태 — 중계 화면 기본값 */
export function idleDokdoState(course = 'icn') {
  return normalizeDokdoState({ course, source: 'idle', status: 'idle', doorIdx: 0, opened: [], score: 0, elapsedMs: 0, ts: Date.now() });
}

/** 플레이 탭(dokdo-global.js)이 보내는 상태 만들기 */
export function makePlayState({ course = 'icn', doorIdx = 0, opened = [], startedAt = 0, name = '', status = 'live', elapsedMs = 0 } = {}) {
  const passed = (Array.isArray(opened) ? opened : []).filter(Boolean).length;
  return normalizeDokdoState({
    course, source: 'play', status, doorIdx, opened,
    startedAt, elapsedMs: elapsedMs || (startedAt ? Math.max(0, Date.now() - startedAt) : 0),
    score: passed * DOKDO_POINTS_PER_DOOR, name, ts: Date.now(),
  });
}

function readAll() {
  try {
    const raw = localStorage.getItem(DOKDO_BROADCAST_KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' ? v : {};
  } catch (_) { return {}; }
}
function writeAll(all) {
  try { localStorage.setItem(DOKDO_BROADCAST_KEY, JSON.stringify(all)); } catch (_) {}
}

/** 저장된(최근) 상태 — 코스별 */
export function readDokdoState(course = 'icn') {
  const c = normalizeCourse(course);
  const all = readAll();
  const row = all[c];
  return row ? normalizeDokdoState(row) : null;
}
export function readDokdoStates() {
  const all = readAll();
  const out = {};
  DOKDO_COURSE_IDS.forEach((c) => { if (all[c]) out[c] = normalizeDokdoState(all[c]); });
  return out;
}

/** 상태를 저장하고 같은 브라우저의 다른 탭에 알립니다 */
export function publishDokdoState(input) {
  const s = normalizeDokdoState({ ...input, ts: Date.now() });
  const all = readAll();
  all[s.course] = s;
  writeAll(all);
  try {
    const ch = new BroadcastChannel(DOKDO_BROADCAST_CHANNEL);
    ch.postMessage(s);
    ch.close();
  } catch (_) {}
  return s;
}

/** 다른 탭이 보낸 상태 구독 (BroadcastChannel 우선 · 없으면 storage 이벤트) */
export function subscribeDokdoBroadcast(cb) {
  let ch = null;
  let hasBC = false;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(DOKDO_BROADCAST_CHANNEL);
      hasBC = true;
      ch.onmessage = (e) => {
        const d = e && e.data;
        if (!d || d.type !== 'state') return;
        try { cb(normalizeDokdoState(d)); } catch (_) {}
      };
    }
  } catch (_) { ch = null; hasBC = false; }
  const onStorage = (e) => {
    if (hasBC) return;
    if (e && e.key && e.key !== DOKDO_BROADCAST_KEY) return;
    const all = readAll();
    DOKDO_COURSE_IDS.forEach((c) => { if (all[c]) { try { cb(normalizeDokdoState(all[c])); } catch (_) {} } });
  };
  window.addEventListener('storage', onStorage);
  return () => {
    try { if (ch) ch.close(); } catch (_) {}
    window.removeEventListener('storage', onStorage);
  };
}

/** 최근에 살아 있는 상태인지 (플레이 탭이 1초마다 heartbeat 를 보냄 · AI 시연도 0.5초마다) */
export function isDokdoBroadcastLive(st, now = Date.now(), graceMs = 15000) {
  if (!st || st.source === 'idle') return false;
  if (st.status !== 'live') return false;
  return (now - (st.ts || 0)) <= graceMs;
}
