// PLAY ON 3D — 모든 미니게임 공통 시작 게이트 + 카운트다운 (3 → 2 → 1 → 출발!)
// [게임 시작] 클릭(또는 스페이스/엔터) → 카운트다운 → 오버레이 완전 제거(display:none) → 즉시 플레이 시작
import { sfx, unlockAudio } from '../core/sfx.js';
import { t as tr, tf } from '../core/i18n.js';

export function gateHtml({ emoji = '🎮', title = '', hint = '', button = '▶ 게임 시작', accent = '' } = {}) {
  return `<div class="game-gate notranslate" translate="no"${accent ? ` style="--gg-accent:${accent}"` : ''}>
    <div class="gg-card">
      <div class="gg-emoji">${emoji}</div>
      <div class="gg-title">${title}</div>
      <div class="gg-hint">${hint}</div>
      <button type="button" class="btn btn-hero gg-btn" data-gate-start>${button}</button>
      <div class="gg-keys">PC: <kbd>스페이스</kbd> · <kbd>↑</kbd> · <kbd>→</kbd> / 모바일: 버튼 연타</div>
    </div>
    <div class="gg-count" data-gate-count hidden></div>
  </div>`;
}

export function createGate(root, { countFrom = 3, onStart, onCount } = {}) {
  const el = root.querySelector('.game-gate');
  const card = el ? el.querySelector('.gg-card') : null;
  const btn = el ? el.querySelector('[data-gate-start]') : null;
  const countEl = el ? el.querySelector('[data-gate-count]') : null;
  let state = 'ready'; // ready | counting | done
  let startAt = 0;
  let step = 0;
  const STEP_T = 0.44;

  function anim() {
    if (!countEl) return;
    countEl.style.animation = 'none';
    void countEl.offsetWidth;
    countEl.style.animation = '';
  }
  function start() {
    if (state !== 'ready') return;
    unlockAudio();
    state = 'counting';
    startAt = performance.now(); step = 0;
    if (card) card.style.display = 'none';
    if (countEl) {
      countEl.hidden = false;
      countEl.textContent = String(countFrom);
      countEl.dataset.step = 'num';
      anim();
    }
    try { sfx.count(); } catch (_) {}
    if (onCount) { try { onCount(countFrom); } catch (_) {} }
  }
  function finish() {
    if (state === 'done') return;
    state = 'done';
    if (el) { el.style.display = 'none'; el.setAttribute('hidden', ''); }
    window.removeEventListener('keydown', keyHandler, true);
    try { onStart && onStart(); } catch (e) { console.error(e); }
  }
  function keyHandler(e) {
    if (state === 'ready' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter')) {
      e.preventDefault(); e.stopImmediatePropagation();
      start();
    } else if (state === 'counting' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }
  if (btn) btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); start(); });
  if (el) el.addEventListener('pointerdown', (e) => { if (e.target === el) { e.preventDefault(); start(); } });
  window.addEventListener('keydown', keyHandler, true);

  function tick() {
    if (state !== 'counting') return;
    // 실제 시각 기준(프레임이 느린 기기에서도 항상 약 1.8초 안에 끝)
    const elapsed = (performance.now() - startAt) / 1000;
    if (step < countFrom && elapsed >= STEP_T * (step + 1)) {
      step += 1;
      if (step < countFrom) {
        if (countEl) countEl.textContent = String(countFrom - step);
        anim(); try { sfx.count(); } catch (_) {}
      } else {
        if (countEl) { countEl.textContent = tr('출발!'); countEl.dataset.step = 'go'; }
        anim(); try { sfx.go(); } catch (_) {}
        if (onCount) { try { onCount(0); } catch (_) {} }
      }
    }
    if (elapsed >= STEP_T * countFrom + 0.5) finish();
  }
  function dispose() { window.removeEventListener('keydown', keyHandler, true); }
  return {
    get state() { return state; },
    get el() { return el; },
    start, tick, dispose,
  };
}
