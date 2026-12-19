// PLAY ON 3D — 짧은 효과음 (Web Audio 합성 · 외부 파일 0개 · 음소거 가능)
// 오디오 파일을 받지 않고 오실레이터로 즉석에서 만듭니다. 브라우저 정책상 첫 사용자 클릭 뒤에만 소리가 납니다.

const KEY = 'p3d.sound.v1';
let ctx = null;
let muted = false;
try { muted = localStorage.getItem(KEY) === 'mute'; } catch (_) {}

function readMuted() { try { return localStorage.getItem(KEY) === 'mute'; } catch (_) { return muted; } }
export function isMuted() { return readMuted(); }
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? 'mute' : 'on'); } catch (_) {}
  emitMute();
}
export function toggleMute() { setMuted(!readMuted()); return readMuted(); }

const muteListeners = new Set();
export function onMuteChange(fn) { muteListeners.add(fn); return () => muteListeners.delete(fn); }
function emitMute() { muteListeners.forEach((fn) => { try { fn(readMuted()); } catch (_) {} }); }

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) { try { ctx = new AC(); } catch (_) { ctx = null; } }
  if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (_) {} }
  return ctx;
}

/** 사용자 클릭 직후 호출해 오디오를 깨워 둔다 */
export function unlockAudio() { const c = getCtx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }

function tone({ freq = 440, to = null, dur = 0.09, type = 'sine', vol = 0.12, delay = 0, attack = 0.005 }) {
  if (readMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (to != null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  } catch (_) {}
}

function noise({ dur = 0.12, vol = 0.12, delay = 0, freq = 1200, q = 0.9 }) {
  if (readMuted()) return;
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(c.destination);
    src.start(t0);
  } catch (_) {}
}

export const sfx = {
  click() { tone({ freq: 640, to: 760, dur: 0.05, type: 'triangle', vol: 0.07 }); },
  tap() { tone({ freq: 520, to: 720, dur: 0.055, type: 'square', vol: 0.045 }); },
  step() { tone({ freq: 300, to: 420, dur: 0.06, type: 'triangle', vol: 0.07 }); },
  jump() { tone({ freq: 330, to: 760, dur: 0.16, type: 'sine', vol: 0.11 }); },
  land() { tone({ freq: 190, to: 120, dur: 0.09, type: 'triangle', vol: 0.09 }); },
  hit() { noise({ dur: 0.1, vol: 0.13, freq: 900 }); tone({ freq: 180, to: 90, dur: 0.12, type: 'square', vol: 0.07 }); },
  smash() { noise({ dur: 0.2, vol: 0.16, freq: 1600 }); tone({ freq: 520, to: 180, dur: 0.2, type: 'triangle', vol: 0.1 }); },
  pickup() { tone({ freq: 660, dur: 0.08, type: 'sine', vol: 0.09 }); tone({ freq: 880, dur: 0.1, type: 'sine', vol: 0.09, delay: 0.07 }); },
  count() { tone({ freq: 520, dur: 0.11, type: 'sine', vol: 0.1 }); },
  // 카운트다운 비프: 3 → 2 → 1 로 갈수록 음이 높아집니다 (Web Audio 0원)
  countBeep(step = 1) {
    const n = Math.max(1, Math.min(3, Number(step) || 1));
    const f = 520 + (3 - n) * 120;
    tone({ freq: f, dur: 0.13, type: 'sine', vol: 0.13 });
    tone({ freq: f * 2, dur: 0.07, type: 'triangle', vol: 0.04 });
  },
  // 출발! 휘슬 겸 팡파레
  goBeep() {
    tone({ freq: 880, to: 1320, dur: 0.18, type: 'sawtooth', vol: 0.06 });
    tone({ freq: 1046, dur: 0.26, type: 'sine', vol: 0.12, delay: 0.03 });
    tone({ freq: 1568, dur: 0.2, type: 'sine', vol: 0.07, delay: 0.08 });
    noise({ dur: 0.2, vol: 0.045, freq: 2400, q: 2.2 });
  },
  go() { tone({ freq: 780, dur: 0.16, type: 'sine', vol: 0.12 }); tone({ freq: 1040, dur: 0.22, type: 'sine', vol: 0.11, delay: 0.05 }); },
  // 콤보 상승음: 연속 성공할수록 음이 계단식으로 올라갑니다
  combo(n = 1) {
    const k = Math.min(Math.max(1, Number(n) || 1), 12);
    const base = 560 * Math.pow(1.07, k - 1);
    tone({ freq: base, dur: 0.07, type: 'triangle', vol: 0.085 });
    tone({ freq: base * 1.5, dur: 0.1, type: 'sine', vol: 0.07, delay: 0.055 });
  },
  // 관중 환호: 필터 통과 노이즈 스웰 + 높은 함성 톤
  cheer() {
    noise({ dur: 0.6, vol: 0.095, freq: 1050, q: 0.55 });
    noise({ dur: 0.48, vol: 0.065, freq: 1850, q: 0.8, delay: 0.09 });
    tone({ freq: 640, to: 1480, dur: 0.34, type: 'sine', vol: 0.045, delay: 0.04 });
    tone({ freq: 900, to: 1700, dur: 0.28, type: 'triangle', vol: 0.03, delay: 0.12 });
  },
  // 박수: 짧은 노이즈 타격을 잔물결처럼 여러 번
  applause() {
    for (let i = 0; i < 10; i++) noise({ dur: 0.045, vol: 0.05 + Math.random() * 0.03, freq: 2100 + Math.random() * 1000, q: 1.5, delay: 0.02 + i * 0.052 });
  },
  whistle() {
    tone({ freq: 2100, to: 2450, dur: 0.2, type: 'square', vol: 0.035 });
    tone({ freq: 2400, to: 2000, dur: 0.15, type: 'square', vol: 0.03, delay: 0.12 });
  },
  fail() { tone({ freq: 340, to: 150, dur: 0.34, type: 'sawtooth', vol: 0.07 }); },
  correct() { tone({ freq: 660, dur: 0.09, type: 'sine', vol: 0.1 }); tone({ freq: 880, dur: 0.1, type: 'sine', vol: 0.1, delay: 0.08 }); tone({ freq: 1100, dur: 0.16, type: 'sine', vol: 0.09, delay: 0.16 }); },
  wrong() { tone({ freq: 300, to: 190, dur: 0.2, type: 'sawtooth', vol: 0.07 }); },
  finish() { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'triangle', vol: 0.1, delay: i * 0.11 })); },
  splash() { noise({ dur: 0.16, vol: 0.08, freq: 500, q: 0.6 }); },
};

/** 음소거 버튼 HTML (게임 헤더에 넣어 사용) */
export function soundBtnHtml(id = 'g-sound-btn', cls = 'game-sound') {
  const m = readMuted();
  return `<button type="button" class="${cls}" id="${id}" title="효과음 켜기/끄기" aria-label="효과음 켜기/끄기" aria-pressed="${m ? 'true' : 'false'}">${m ? '🔇' : '🔊'}</button>`;
}
export function bindSoundBtn(el, extraId = null) {
  if (!el) return;
  const sync = () => {
    const m = readMuted();
    [el, extraId ? document.getElementById(extraId) : null].forEach((b) => {
      if (!b) return;
      b.textContent = m ? '🔇' : '🔊';
      b.setAttribute('aria-pressed', m ? 'true' : 'false');
      b.classList.toggle('is-muted', m);
    });
  };
  const toggle = (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); toggleMute(); sfx.click(); sync(); };
  el.addEventListener('click', toggle);
  if (extraId) { const o = document.getElementById(extraId); if (o) o.addEventListener('click', toggle); }
  onMuteChange(sync);
  sync();
}
