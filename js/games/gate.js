// PLAY ON 3D — 모든 미니게임 공통 시작 게이트 + 카운트다운 (3 → 2 → 1 → 출발!)
// [게임 시작] 클릭(또는 스페이스/엔터) → 카운트다운 → 오버레이 완전 제거(display:none) → 즉시 플레이 시작
// · 난이도 칩(🟢 쉬움 / 🟡 보통 / 🔴 어려움)을 게임 시작 전에 고를 수 있고, 고른 난이도는 게임별로 기억합니다.
// · 게임별 최고 별 기록(localStorage)을 게이트에 보여 주고, onStart(difficulty)로 선택한 난이도를 넘겨줍니다.
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { DIFFS, DIFF_KO, DIFF_EMOJI, getDifficulty, setDifficulty, diffLabel, getBest } from '../core/stars.js?v=20261223-admin-broadcast1';

export function gateHtml({ emoji = '🎮', title = '', hint = '', button = '▶ 게임 시작', accent = '', gameId = '' } = {}) {
  const cur = getDifficulty(gameId);
  return `<div class="game-gate notranslate" translate="no"${accent ? ` style="--gg-accent:${accent}"` : ''} data-gate-game="${gameId}">
    <div class="gg-card">
      <div class="gg-emoji">${emoji}</div>
      <div class="gg-title">${title}</div>
      <div class="gg-hint">${hint}</div>
      ${gameId ? `<div class="gg-diff" role="group" aria-label="${tr('난이도')}" data-gg-diff>
        <span class="gg-diff-label">${tr('난이도')}</span>
        ${DIFFS.map((d) => `<button type="button" class="gg-diff-btn${d === cur ? ' on' : ''}" data-diff="${d}" aria-pressed="${d === cur ? 'true' : 'false'}">${DIFF_EMOJI[d]} ${tr(DIFF_KO[d])}</button>`).join('')}
      </div>
      <div class="gg-best" data-gg-best></div>` : ''}
      <button type="button" class="btn btn-hero gg-btn" data-gate-start>${button}</button>
      <div class="gg-keys">PC: <kbd>스페이스</kbd> · <kbd>↑</kbd> · <kbd>→</kbd> / 모바일: 버튼 연타</div>
    </div>
    <div class="gg-count" data-gate-count hidden></div>
  </div>`;
}

// 게임 HUD 안의 난이도 칩(#g-diff)을 고른 난이도로 바꿔 줍니다 (게임-top-hud가 있는 게임에서 사용)
export function setDiffHud(d) {
  const el = document.getElementById('g-diff');
  if (el) el.textContent = `${DIFF_EMOJI[d] || DIFF_EMOJI.normal} ${diffLabel(d)}`;
}

export function createGate(root, { countFrom = 3, onStart, onCount, gameId = '' } = {}) {
  const el = root.querySelector('.game-gate');
  const card = el ? el.querySelector('.gg-card') : null;
  const btn = el ? el.querySelector('[data-gate-start]') : null;
  const countEl = el ? el.querySelector('[data-gate-count]') : null;
  const diffBtns = el ? Array.from(el.querySelectorAll('[data-diff]')) : [];
  const bestEl = el ? el.querySelector('[data-gg-best]') : null;
  let state = 'ready'; // ready | counting | done
  let startAt = 0;
  let step = 0;
  let diff = getDifficulty(gameId);
  let chosen = diff;
  const STEP_T = 0.44;

  function syncDiff() {
    diffBtns.forEach((b) => { const on = b.dataset.diff === diff; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (bestEl) {
      const b = getBest(gameId, diff);
      if (b && b.stars > 0) {
        bestEl.innerHTML = `${tr('최고 기록')} <b class="gg-best-stars">${'★'.repeat(b.stars)}</b> <small>${Number(b.score || 0).toLocaleString()}${tr('점')}</small>`;
      } else {
        bestEl.textContent = tr('아직 기록이 없어요 — 첫 별을 모아 보세요!');
      }
      bestEl.dataset.diff = diff;
      bestEl.dataset.stars = String(b ? b.stars : 0);
    }
  }
  diffBtns.forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    diff = b.dataset.diff;
    setDifficulty(gameId, diff);
    try { sfx.click(); } catch (_) {}
    syncDiff();
    // 칩을 고른 뒤 포커스를 풀어 스페이스/엔터로 바로 게임을 시작할 수 있게 합니다
    try { b.blur(); } catch (_) {}
  }));
  syncDiff();

  function anim() {
    if (!countEl) return;
    countEl.style.animation = 'none';
    void countEl.offsetWidth;
    countEl.style.animation = '';
  }
  function start() {
    if (state !== 'ready') return;
    unlockAudio();
    chosen = diff;
    state = 'counting';
    startAt = performance.now(); step = 0;
    if (card) card.style.display = 'none';
    if (countEl) {
      countEl.hidden = false;
      countEl.textContent = String(countFrom);
      countEl.dataset.step = 'num';
      anim();
    }
    try { sfx.countBeep(countFrom); } catch (_) {}
    if (onCount) { try { onCount(countFrom); } catch (_) {} }
  }
  function finish() {
    if (state === 'done') return;
    state = 'done';
    if (el) { el.style.display = 'none'; el.setAttribute('hidden', ''); }
    window.removeEventListener('keydown', keyHandler, true);
    try { onStart && onStart(chosen); } catch (e) { console.error(e); }
  }
  function keyHandler(e) {
    // 난이도 칩에 포커스가 있을 때의 스페이스/엔터는 칩 선택(기본 클릭)으로 보냅니다
    const ae = document.activeElement;
    if (ae && ae.dataset && ae.dataset.diff && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter')) return;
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
        anim(); try { sfx.countBeep(countFrom - step); } catch (_) {}
      } else {
        if (countEl) { countEl.textContent = tr('출발!'); countEl.dataset.step = 'go'; }
        anim(); try { sfx.goBeep(); } catch (_) {}
        if (onCount) { try { onCount(0); } catch (_) {} }
      }
    }
    if (elapsed >= STEP_T * countFrom + 0.5) finish();
  }
  function dispose() { window.removeEventListener('keydown', keyHandler, true); }
  return {
    get state() { return state; },
    get el() { return el; },
    get difficulty() { return diff; },
    start, tick, dispose,
  };
}
