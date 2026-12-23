// PLAY ON 3D — 음성 명령(SpeechRecognition) + 연속 명령 문장 파서 (한국어 · English 기본)
// · "일어나서 무대로 가" 처럼 여러 동작을 한 문장으로 말하면 action-queue.js 로 순서대로 정확히 실행합니다.
// · 등록 지점(벤치/의자 · 무대/비석/랜드마크 · 미니게임 포탈 · 출구)의 실제 좌표를 ctx 로 받아 해석합니다.
import { splitChain, createActionQueue } from './action-queue.js?v=20261223-admin-broadcast1';

export { splitChain, createActionQueue };

const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export function speechSupported() { return !!SR; }

export function createRecognizer({ lang = 'ko-KR', onResult, onError, onStart, onEnd } = {}) {
  if (!SR) return null;
  let recog = null;
  try { recog = new SR(); } catch (_) { return null; }
  recog.lang = lang;
  recog.interimResults = false;
  recog.maxAlternatives = 3;
  recog.continuous = false;
  recog.onstart = () => onStart && onStart();
  recog.onresult = (ev) => {
    const alts = [];
    for (let i = 0; i < ev.results.length; i++) for (let j = 0; j < ev.results[i].length; j++) alts.push(ev.results[i][j].transcript);
    onResult && onResult(alts.join(' ').trim(), alts);
  };
  recog.onerror = (e) => onError && onError(e && e.error ? e.error : 'error');
  recog.onend = () => onEnd && onEnd();
  return recog;
}

export const SPEECH_LANG = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN', vi: 'vi-VN', id: 'id-ID', es: 'es-ES' };

function norm(raw) {
  return String(raw || '').replace(/[.,!?~"'“”‘’·]/g, ' ').replace(/\s+/g, ' ').trim();
}

function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// 키워드 일치: 한글은 그대로 포함, 영문은 단어 경계로 확인 (예: 'out' 이 'about' 에 걸리지 않게)
export function hasKeyword(lowText, kw) {
  const k = String(kw || '').toLowerCase().trim();
  if (!k) return false;
  if (/[가-힣]/.test(k)) return lowText.includes(k);
  return new RegExp(`(^|[^a-z])${escRe(k)}([^a-z]|$)`).test(lowText);
}

function bestMatch(lowText, list) {
  let best = null; let bestLen = 0;
  (list || []).forEach((item) => {
    (item.keywords || []).forEach((kw) => {
      if (hasKeyword(lowText, kw) && String(kw).length > bestLen) { best = item; bestLen = String(kw).length; }
    });
  });
  return best;
}

// 등록 지점 중 명령 문장이 가리키는 목표를 찾습니다.
export function resolveTarget(lowText, ctx = {}) {
  const seats = ctx.seats || [];
  const portals = ctx.portals || [];
  const landmarks = ctx.landmarks || [];
  const exit = ctx.exit || null;

  // 1) 미니게임 포탈·특별 체험 (가장 구체적인 이름 우선)
  let portal = bestMatch(lowText, portals);
  // 2) 랜드마크(무대·비석·회전목마 등)
  const landmark = bestMatch(lowText, landmarks);
  // 3) 좌석(벤치·의자·스툴)
  const seatKeyword = ['벤치', '의자', '스툴', '자리', 'bench', 'chair', 'stool', 'seat'].some((k) => hasKeyword(lowText, k));
  // 4) 출구
  const exitKws = (exit && exit.keywords) ? exit.keywords : ['출구', '나가는 곳', 'exit', 'way out'];
  const exitKeyword = exitKws.some((k) => hasKeyword(lowText, k)) || ['출구', '나가는 곳', 'exit', 'way out'].some((k) => hasKeyword(lowText, k));
  // 5) “게임 부스로 가” 처럼 종류만 말하면 가장 가까운 미니게임 포탈
  if (!portal && /(게임|부스|game|booth)/.test(lowText)) {
    const px = ctx.player ? ctx.player.x : 0; const pz = ctx.player ? ctx.player.z : 0;
    let best = null; let bd = Infinity;
    portals.forEach((p) => { if (p.type !== 'game') return; const d = Math.hypot(p.x - px, p.z - pz); if (d < bd) { bd = d; best = p; } });
    if (best) portal = best;
  }

  const lenOf = (item) => {
    let m = 0;
    (item.keywords || []).forEach((kw) => { if (hasKeyword(lowText, kw)) m = Math.max(m, String(kw).length); });
    return m;
  };
  const cand = [];
  if (portal) cand.push({ score: lenOf(portal) + 4, kind: 'portal', item: portal });
  if (landmark) cand.push({ score: lenOf(landmark) + 3, kind: 'landmark', item: landmark });
  if (seatKeyword && seats.length) {
    // 가장 가까운 좌석 선택 (원하면 라벨로 특정)
    const px = ctx.player ? ctx.player.x : 0; const pz = ctx.player ? ctx.player.z : 0;
    let best = null; let bd = Infinity;
    seats.forEach((s) => { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; } });
    if (best) cand.push({ score: 2 + (ctx.player ? 0 : 0), kind: 'seat', item: best });
  }
  if (exitKeyword && exit) cand.push({ score: 2.5, kind: 'exit', item: exit });

  if (!cand.length) return null;
  cand.sort((a, b) => b.score - a.score);
  const win = cand[0];
  return { kind: win.kind, ...win.item };
}

// 자연스러운 방향 명령 감지 — 띄어쓰기 없어도("왼쪽으로가", "앞으로가") · 한글/영어
export function detectDir(raw) {
  const low = String(raw || '').toLowerCase();
  const rules = [
    ['left', /왼쪽|왼편|좌회전|좌측|\bgo\s*left\b|\bturn\s*left\b|\bwalk\s*left\b|\bleft\b/],
    ['right', /오른쪽|오른편|우회전|우측|\bgo\s*right\b|\bturn\s*right\b|\bwalk\s*right\b|\bright\b/],
    ['forward', /앞으로|앞쪽|직진|전진|\bgo\s*forward\b|\bgo\s*straight\b|\bforward\b|\bstraight\b/],
    ['back', /뒤로|뒤쪽|뒷쪽|후진|돌아가|\bgo\s*back\b|\bgo\s*backward\b|\bbackward\b|\bback\b/],
  ];
  for (const [dir, re] of rules) if (re.test(low)) return dir;
  return null;
}
const STOP_RE = /멈춰|멈춰줘|멈춰요|정지|스톱|그만|\bstop\b|freeze|halt/;

// 음성/입력 명령 문장 하나 → 동작 객체
// 반환: { type:'jump'|'wave'|'greet'|'stand'|'sit'|'go', text, target? } | null
export function parseCommand(raw, ctx = {}) {
  const text = norm(raw);
  if (!text) return null;
  const low = text.toLowerCase();

  // 1) 점프 · 손 흔들기 · 인사 (고유 동작)
  if (/(점프|뛰어올라|뛰어오르|jump|hop)/.test(low)) return { type: 'jump', text };
  if (/(손\s*흔들|흔들어|손\s*들어|wave)/.test(low)) return { type: 'wave', text };
  if (/(인사|경례|절해|고개\s*숙|greet|bow|say hi|hello)/.test(low)) return { type: 'greet', text };

  // 2) 목표물 찾기 (무대 · 비석 · 벤치 · 게임 부스 · 골든벨 · 출구 ...)
  const target = resolveTarget(low, ctx);

  // 3) 앉기 / 일어서기
  if (/(앉아|앉아줘|앉을게|앉기|sit)/.test(low)) return { type: 'sit', text, target: target && target.kind === 'seat' ? target : null };
  if (/(일어나|일어서|기립|stand|get up)/.test(low)) return { type: 'stand', text };

  // 4) 목표물로 이동
  if (target) return { type: 'go', text, target };

  // 5) 멈춰 · 방향 이동 (띄어쓰기 없어도 · 한글/영어) — 목표물이 없을 때
  if (STOP_RE.test(low)) return { type: 'stop', text };
  const dir = detectDir(low);
  if (dir) return { type: 'dir', dir, text };

  return null;
}

// 연속 명령 문장 파서 — "일어나서 무대로 가" → [stand, go(무대)] / "Go to the stage and wave" → [go(stage), wave]
export function parseCommandChain(raw, ctx = {}) {
  let text = String(raw || '').trim();
  if (!text) return [];
  // 영어 연결어(and / then)는 쉼표로 바꿔 splitChain 이 순서대로 나누게 합니다.
  if (!/[가-힣]/.test(text)) text = text.replace(/\s*(?:,\s*)?\b(?:and\s+then|then|and)\b\s*/gi, ', ');
  const clauses = splitChain(text);
  const out = [];
  for (const cl of clauses) {
    const c = parseCommand(cl, ctx);
    if (c) out.push({ ...c, text: c.text || cl });
  }
  return out;
}
