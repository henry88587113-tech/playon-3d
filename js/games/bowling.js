// GAME 12. 🎳 볼링 — 방향과 파워를 맞춰 굴려 핀을 쓰러뜨려요! 스트라이크! (터치 한 번 · 완성 후 자동 문제)
import { THREE, toon, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

export function createBowling(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const { group } = sceneBase({ sky: ['#2a3560', '#5a6ea8'], floor: '#3b2a22' });
  scene.add(group);

  // 레인 (나무 바닥) + 가터
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 26), new THREE.MeshStandardMaterial({ color: '#c98b52', roughness: 0.55, metalness: 0.05 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.02, -9); lane.receiveShadow = true; group.add(lane);
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 26), new THREE.MeshBasicMaterial({ color: 'rgba(90,50,20,0.35)', transparent: true })); l.rotation.x = -Math.PI / 2; l.position.set(-1.75 + i * 0.7, 0.03, -9); group.add(l); }
  [-1, 1].forEach((s) => { const gutter = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 26), new THREE.MeshStandardMaterial({ color: '#5d6a86', roughness: 0.4, metalness: 0.4 })); gutter.position.set(s * 2.4, 0.06, -9); group.add(gutter); });
  // 핀 (10개 삼각 배치)
  const pins = [];
  const pinPositions = [];
  const rows = 4;
  for (let r = 0; r < rows; r++) for (let c = 0; c <= r; c++) pinPositions.push([(c - r / 2) * 0.72, -20 - r * 0.75]);
  pinPositions.forEach(([x, z], i) => {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.72, 10), new THREE.MeshStandardMaterial({ color: '#fdfdfd', roughness: 0.4 })); body.position.y = 0.36; p.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })); head.position.y = 0.78; p.add(head);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10), new THREE.MeshStandardMaterial({ color: '#e8483c', roughness: 0.5 })); band.position.y = 0.56; p.add(band);
    p.position.set(x, 0, z); p.castShadow = true; group.add(p);
    pins.push({ g: p, x, z, down: false, base: p.position.clone() });
  });
  // 공
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), new THREE.MeshStandardMaterial({ color: '#4f5bd5', roughness: 0.28, metalness: 0.25 })));
  [[0.1, 0.1], [-0.1, 0.12], [0.02, -0.14]].forEach(([x, z]) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), new THREE.MeshBasicMaterial({ color: '#20264a' })); h.position.set(x, 0.32, z); ball.add(h); });
  ball.position.set(0, 0.34, 1.2); group.add(ball);
  // 아바타
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  player.group.position.set(0.9, 0, 2.4); player.group.rotation.y = Math.PI - 0.25; group.add(player.group);

  let phase = 'ready'; // ready | aimDir | aimPower | rolling | done
  let dir = 0; let power = 0; let powerDir = 1; let elapsed = 0; let knocked = 0; let throws = 0;
  let confetti = null; let gate = null; let disposed = false;
  let difficulty = getDifficulty('bowling');
  const targetPins = () => DIFF3.bowlTarget[diffIdx(difficulty)];
  const maxThrows = () => DIFF3.bowlThrows[diffIdx(difficulty)];

  const ui = `
    ${gateHtml({ gameId: 'bowling', emoji: '🎳', title: t('볼링'), hint: t('방향을 고르고 파워를 맞춰 굴려요. 목표 핀을 넘어뜨리면 성공!'), accent: '#4f5bd5' })}
    ${progressHtml(t('0 / 7 핀'))}
    <div class="mg-aim notranslate" translate="no" id="mg-aim-row">
      <button type="button" class="mg-aim-btn" data-dir="-1">↙</button>
      <button type="button" class="mg-aim-btn" data-dir="0">↑</button>
      <button type="button" class="mg-aim-btn" data-dir="1">↘</button>
    </div>
    <div class="mg-meter notranslate" translate="no" id="mg-power"><div class="mg-meter-zone"></div><div class="mg-meter-mark" id="mg-power-mark"></div></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('방향을 고르고 파워를 맞춰 톡!')}</div>
    <div class="game-controls-row notranslate" translate="no">${bigButton('mg-roll', '🎳', t('굴리기!'), t('방향 → 파워 순서'), 'btn-run')}</div>`;

  const setTip = (h) => { const el = document.getElementById('g-tip'); if (el) el.innerHTML = h; };
  function pickDir(d) { dir = d; document.querySelectorAll('[data-dir]').forEach((b) => b.classList.toggle('on', Number(b.dataset.dir) === d)); }

  function pressRoll() {
    if (ctx.isPaused()) return;
    if (phase === 'aimDir') { phase = 'aimPower'; setTip(t('파워를 맞춰 한 번 더 톡!')); return; }
    if (phase === 'aimPower') {
      throws += 1; phase = 'rolling';
      ball.userData.roll = { t: 0, dir, power: power };
      try { sfx.tap(); } catch (_) {}
    }
  }

  function resolveThrow(info) {
    // 파워가 너무 약하거나 방향이 크게 벗어나면 적게 쓰러짐 (난이도별로 관대함이 달라요)
    const di = diffIdx(difficulty);
    const powerOk = info.power > 0.45;
    const dirErr = Math.abs(info.dir);
    const base = powerOk ? 10 - dirErr * DIFF3.bowlDirPen[di] - Math.abs(info.power - 0.78) * 6 * DIFF3.bowlPowerTol[di] : Math.max(0, 4 - dirErr * 2);
    let count = Math.max(0, Math.min(10, Math.round(base)));
    const targets = pins.filter((p) => !p.down);
    targets.sort((a, b) => Math.abs(a.x - info.dir * 1.4) - Math.abs(b.x - info.dir * 1.4));
    targets.slice(0, count).forEach((p) => { p.down = true; p.fall = 0; });
    knocked = pins.filter((p) => p.down).length;
    const target = targetPins();
    setProgress(Math.min(100, (knocked / target) * 100), t(`${knocked} / ${target} 핀`));
    if (knocked >= target) {
      phase = 'done';
      try { sfx.finish(); sfx.cheer(); sfx.applause(); sfx.combo(Math.max(1, Math.round(knocked / 3))); screenShake(1.3); } catch (_) {}
      confetti = makeConfetti(scene, 0, 1.6, -20, 60);
      setTip(`🎳 ${count >= 10 ? t('스트라이크!') : t('성공!')} ${t('핀')} ${knocked}${t('개!')}`);
      setTimeout(() => { if (!disposed) endGame(); }, 1200);
    } else if (throws >= maxThrows()) {
      phase = 'done';
      try { sfx.fail(); } catch (_) {}
      setTip(`💪 ${t('도전 완료!')} ${t('핀')} ${knocked}${t('개')}`);
      setTimeout(() => { if (!disposed) endGame(); }, 1200);
    } else {
      phase = 'aimDir'; setTip(`${t('핀')} ${knocked}${t('개!')} ${t('한 번 더!')}`);
      ball.position.set(0, 0.34, 1.2); ball.userData.roll = null;
      pins.forEach((p) => { if (!p.down) p.g.rotation.set(0, 0, 0); });
      power = 0; powerDir = 1;
    }
  }

  async function endGame() {
    if (endGame._sent) return; endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const gameScore = 600 + knocked * 90 + Math.max(0, Math.round(160 - timeSec * 6));
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('볼링 완료!')) : null;
    if (disposed) return;
    ctx.finish({ success: knocked >= targetPins(), gameScore, rank: knocked >= targetPins() ? 1 : null, timeMs: timeSec * 1000, difficulty, detail: { knocked, throws, timeSec, target: targetPins(), difficulty }, quiz });
  }

  function bindUI(root) {
    gate = createGate(root, { gameId: 'bowling', onStart: (d) => {
      difficulty = d; phase = 'aimDir'; knocked = 0; throws = 0; power = 0; elapsed = 0; pickDir(0);
      setProgress(0, t(`0 / ${targetPins()} 핀`));
      setTip(`${t('방향을 고르고 파워를 맞춰 톡!')} · ${t('목표')} ${targetPins()}${t('핀')}`);
    } });
    root.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => { unlockAudio(); pickDir(Number(b.dataset.dir)); }));
    root.querySelector('#mg-roll')?.addEventListener('click', () => { unlockAudio(); pressRoll(); });
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && phase !== 'ready' && phase !== 'done') elapsed += dt;
    if (!paused && phase === 'aimPower') {
      power += powerDir * dt * 0.95;
      if (power > 1) { power = 1; powerDir = -1; }
      if (power < 0) { power = 0; powerDir = 1; }
    }
    const mark = document.getElementById('mg-power-mark'); if (mark) mark.style.left = `${power * 100}%`;
    const roll = ball.userData.roll;
    if (roll) {
      roll.t += dt * (0.9 + roll.power * 1.5);
      const k = Math.min(1, roll.t);
      ball.position.z = 1.2 - k * 21.2;
      ball.position.x = k * roll.dir * 1.4;
      ball.rotation.x -= dt * 10;
      if (k >= 1) resolveThrow(roll);
    }
    pins.forEach((p, i) => {
      if (p.down) {
        p.fall = Math.min(1, (p.fall || 0) + dt * 5);
        p.g.rotation.x = -p.fall * Math.PI * 0.48;
        p.g.position.y = -p.fall * 0.1;
        p.g.rotation.z = Math.sin(i) * p.fall * 0.3;
      }
    });
    player.update(dt, { speed: 0, grounded: true, t: tw });
    player.group.rotation.y = Math.PI - 0.25 + Math.sin(tw * 1.2) * 0.06;
    lerpCamera(camera, dt, [0, 3.0, 6.4], [0, 0.9, -14], 3.4);
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); scene.remove(group); }

  return {
    id: 'bowling', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, knocked / targetPins()); },
    get state() { return { phase, knocked, throws, power: +power.toFixed(2), target: targetPins(), difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
