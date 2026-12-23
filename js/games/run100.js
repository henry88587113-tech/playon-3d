// GAME 01. 100m 달리기 — 4명 경쟁, 버튼 연타/꾹누르기/스페이스/↑/→ 로 전력 질주 → 골인 후 공통 퀴즈
import { THREE, makeAvatar, randomAvatarConfig, buildTrack, easeOutBack, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { enhanceHaeundae } from '../three/landmarks.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate, setDiffHud } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, diffBadge, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';

export function createRun100(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const LENGTH = 100;
  const LANES = [-2.55, -0.85, 0.85, 2.55];
  const PLAYER_LANE = 2;

  const group = new THREE.Group();
  const track = buildTrack({ length: LENGTH, width: 13, startZ: 0 });
  group.add(track.group);
  scene.add(group);
  const updaters = [];
  if (ctx.theme) group.add(makeSky('#4fb8ff', '#e3f6ff'));
  if (ctx.theme === 'haeundae') enhanceHaeundae(group, updaters, { length: LENGTH });

  const rivalNames = ['민준', '서연', '지우'];
  let rn = 0;
  const runners = [];
  for (let i = 0; i < 4; i++) {
    const isPlayer = i === PLAYER_LANE;
    const rName = isPlayer ? (ctx.avatarName || '나') : rivalNames[rn++];
    const cfg = isPlayer ? (ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }) : randomAvatarConfig(i * 2 + 1);
    const av = makeAvatar(cfg, rName);
    av.group.position.set(LANES[i], 0, 0);
    av.group.rotation.y = Math.PI; // -Z 방향(트랙 앞쪽)을 바라봄
    group.add(av.group);
    runners.push({
      i, isPlayer, x: LANES[i], z: 0, speed: 0, energy: 0, finished: false, finishTime: 0, place: 0,
      avatar: av, base: isPlayer ? 0 : 6.45 + i * 0.42, phase: Math.random() * 6, name: rName,
      lane: i, pulse: 0,
    });
  }
  const player = runners[PLAYER_LANE];
  const rivals = runners.filter((r) => !r.isPlayer);

  let phase = 'ready'; // ready | running | finishing | done
  let elapsed = 0;
  let finishDelay = 0;
  let holding = false;
  let holdTimer = 0;
  let confetti = null;
  let finalRank = 0;
  let disposed = false;
  let gate = null;
  let difficulty = getDifficulty('run100');
  let comboCount = 0;

  function tap() {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'running' || ctx.isPaused()) return;
    comboCount += 1;
    if (comboCount % 8 === 0) { try { sfx.combo(comboCount / 8); } catch (_) {} }
    player.energy = Math.min(1, player.energy + 0.22);
    player.speed = Math.min(13, player.speed + 1.05); // 누르는 즉시 치고 나가는 느낌
    player.z = Math.max(-LENGTH, player.z - 0.12);
    player.pulse = 1;
    try { sfx.tap(); } catch (_) {}
  }

  // --- UI ---
  const ui = `
    ${gateHtml({ gameId: 'run100', emoji: '🏃', title: '100m 달리기', hint: '결승선까지 전력 질주! <b>달려요!</b> 버튼을 연타하거나 스페이스·↑·→ 키를 눌러요.', accent: '#ff6a4d' })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">⏱ <b id="g-timer">0.0초</b></div>
      <div class="ghud-chip">🏅 <b id="g-rank">1위</b></div>
      <div class="ghud-chip ghud-diff">🎚 <b id="g-diff">${diffBadge(difficulty)}</b></div>
      <div class="ghud-chip ghud-mobile-hide">💨 <b id="g-speed">0</b> km/h</div>
    </div>
    <div class="game-progress notranslate" translate="no"><div class="game-progress-fill" id="g-progress-fill"></div><span id="g-dist">0m / 100m</span></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">게임 시작을 누르고 <b>달려요!</b> 버튼을 빠르게 연타해요!</div>
    <div class="game-controls-row notranslate" translate="no">
      <button type="button" class="game-big-btn btn-run" id="g-run-btn"><span class="gbb-emoji">🏃</span><span class="gbb-txt">달려요!<small>누르거나 빠르게 연타 · 스페이스 / ↑ / →</small></span></button>
    </div>`;

  function bindUI(root) {
    gate = createGate(root, { gameId: 'run100', onStart: (d) => { difficulty = d; setDiffHud(d); phase = 'running'; elapsed = 0; setTip('출발! <b>달려요!</b> 버튼을 연타하거나 스페이스·↑·→ 키를 눌러요!'); } });
    const btn = root.querySelector('#g-run-btn');
    const down = (e) => { e.preventDefault(); unlockAudio(); holding = true; holdTimer = 0; tap(); };
    const up = () => { holding = false; };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    const RUN_KEYS = ['Space', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'];
    const onKeyDown = (e) => {
      if (!RUN_KEYS.includes(e.code)) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (gate.state !== 'done') return;
      e.preventDefault();
      if (e.repeat) return;
      unlockAudio();
      holding = true; holdTimer = 0; tap();
    };
    const onKeyUp = (e) => { if (RUN_KEYS.includes(e.code)) holding = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    root._cleanup = () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); };
  }

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }

  function projectedTime(r) {
    if (r.finished) return r.finishTime;
    const remain = r.z + LENGTH;
    return elapsed + Math.max(0, remain) / Math.max(4, r.speed || r.base);
  }

  function computeRank() {
    const myT = projectedTime(player);
    return 1 + rivals.filter((r) => projectedTime(r) < myT).length;
  }

  function finishRace() {
    if (phase !== 'running') return;
    phase = 'finishing';
    finishDelay = 0;
    player.finished = true;
    player.finishTime = elapsed;
    rivals.forEach((r) => { if (!r.finished) r.finishTime = projectedTime(r); });
    finalRank = 1 + rivals.filter((r) => r.finishTime < player.finishTime).length;
    confetti = makeConfetti(scene, player.x, 2.6, player.z, 46);
    player.avatar.wave();
    try { sfx.finish(); sfx.cheer(); if (finalRank === 1) sfx.applause(); screenShake(finalRank === 1 ? 1.1 : 0.6); } catch (_) {}
    setTip(finalRank === 1 ? '🥇 1위로 골인! 문제가 곧 시작돼요!' : '🏁 결승선 통과! 문제가 곧 시작돼요!');
  }

  async function endGame() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +player.finishTime.toFixed(2);
    const base = [1000, 720, 480, 260][finalRank - 1] || 200;
    const timeBonus = Math.max(0, Math.round(320 - timeSec * 14));
    const gameScore = base + timeBonus;
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, '100m 달리기 완주!') : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore, rank: finalRank, timeMs: timeSec * 1000, difficulty, detail: { timeSec, rank: finalRank, base, timeBonus, difficulty }, quiz });
  }

    updaters.forEach((fn) => { try { fn(dt, t); } catch (_) {} });
  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }

    if (!paused && phase === 'running') {
      elapsed += dt;
      if (holding) {
        holdTimer += dt;
        if (holdTimer >= 0.095) { holdTimer = 0; tap(); } // 꾹 누르면 자동 연타
      }
      // 플레이어
      player.energy = Math.max(0, player.energy - dt * 0.36);
      const target = 4.1 + player.energy * 8.9;
      player.speed += (target - player.speed) * Math.min(1, dt * 10);
      player.z -= player.speed * dt;
      if (player.pulse > 0) player.pulse = Math.max(0, player.pulse - dt * 5);
      if (player.z <= -LENGTH) { player.z = -LENGTH; finishRace(); }

      // 라이벌
      rivals.forEach((r) => {
        if (r.finished) return;
        r.phase += dt * 3;
        let sp = r.base * DIFF3.rival[diffIdx(difficulty)] + Math.sin(r.phase + r.i) * 0.35;
        const diff = player.z - r.z; // 음수면 라이벌이 앞
        if (diff > 7) sp *= 1.05; else if (diff < -7) sp *= 0.95; // 살짝 따라붙기
        r.speed += (sp - r.speed) * Math.min(1, dt * 4);
        r.z -= r.speed * dt;
        if (r.z <= -LENGTH) { r.z = -LENGTH; r.finished = true; r.finishTime = elapsed; }
      });
    }
    if (!paused && phase === 'finishing') {
      finishDelay += dt;
      player.speed *= Math.max(0, 1 - dt * 4);
      player.z = Math.max(-LENGTH, player.z - player.speed * dt);
      if (finishDelay > 0.9) endGame();
    }

    // 아바타 애니메이션
    runners.forEach((r) => {
      r.avatar.group.position.set(r.x, r.isPlayer && r.pulse > 0 ? Math.sin(r.pulse * Math.PI) * 0.12 : 0, r.z);
      r.avatar.update(dt, { speed: phase === 'running' || phase === 'finishing' ? r.speed : 0, grounded: true, t });
    });

    // 카메라 (플레이어 뒤를 부드럽게 따라감)
    const camTargetZ = player.z + 8.2;
    camera.position.x += (player.x * 0.35 - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (4.6 - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(player.x * 0.5, 1.4, player.z - 6);

    // HUD
    const el = (id) => document.getElementById(id);
    if (el('g-timer')) {
      el('g-timer').textContent = tr(`${(phase === 'running' ? elapsed : player.finishTime).toFixed(1)}초`);
      const dist = Math.min(LENGTH, Math.round(-player.z));
      el('g-dist').textContent = `${dist}m / 100m`;
      el('g-progress-fill').style.width = `${Math.min(100, (dist / LENGTH) * 100)}%`;
      el('g-speed').textContent = Math.round(player.speed * 3.6);
      const rank = phase === 'running' ? computeRank() : finalRank || computeRank();
      el('g-rank').textContent = tr(`${rank}위 / 4명`);
    }
  }

  function dispose() {
    disposed = true;
    holding = false;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'run100', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, Math.max(0, -player.z / LENGTH)); },
    get state() {
      return {
        phase, elapsed: +elapsed.toFixed(2), playerZ: +player.z.toFixed(2), speed: +player.speed.toFixed(2), energy: +player.energy.toFixed(2),
        rank: phase === 'running' ? computeRank() : finalRank, finalRank, difficulty,
        gate: gate ? gate.state : 'none',
        rivals: rivals.map((r) => ({ z: +r.z.toFixed(1), finished: r.finished, finishTime: +r.finishTime.toFixed(2) })),
      };
    },
  };
}
