// PLAY ON 3D — 화면 연출 (DOM 기반 · WebGL 카메라를 건드리지 않는 미세 흔들림)
// 효과음과 마찬가지로 외부 라이브러리 0개 · 0원. 음소거 여부와 무관하게 시각 연출만 담당합니다.
let shakeTimer = null;

export function screenShake(strength = 1) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('world-canvas');
  if (!el) return;
  el.classList.remove('p3d-shake', 'p3d-shake-strong');
  void el.offsetWidth; // 애니메이션 재시작
  el.classList.add(strength >= 1.4 ? 'p3d-shake-strong' : 'p3d-shake');
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => { try { el.classList.remove('p3d-shake', 'p3d-shake-strong'); } catch (_) {} }, 520);
}
