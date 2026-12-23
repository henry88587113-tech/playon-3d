// GAME 10. ⚽ 축구 슛 — 골대 방향을 고르고 슛! 골키퍼를 피해 골인 (터치 한 번 · 완성 후 자동 문제)
import { THREE, toon, canvasTex, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

export function createSoccer(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const { group } = sceneBase({ sky: ['#6fc4ff', '#eefbff'], floor: '#5fbf4f' });
  scene.add(group);

  // 잔디 + 페널티 박스
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ color: '#59b84b', roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.01, -4); pitch.receiveShadow = true; group.add(pitch);
  for (let i = 0; i < 8; i++) { const stripe = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.6), new THREE.MeshStandardMaterial({ color: i % 2 ? '#63c455' : '#54ad46', roughness: 0.95 })); stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, 0.02, 6 - i * 3.1); group.add(stripe); }
  const boxLine = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); boxLine.rotation.x = -Math.PI / 2; boxLine.position.set(0, 0.03, -5.5); group.add(boxLine);
  const boxInner = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 6.2), new THREE.MeshBasicMaterial({ color: '#59b84b' })); boxInner.rotation.x = -Math.PI / 2; boxInner.position.set(0, 0.035, -5.5); group.add(boxInner);
  // 골대
  const goal = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.15 });
  [-4.2, 4.2].forEach((x) => goal.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.0, 10), postMat).translateX(x).translateY(1.5)));
  goal.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 8.4, 10), postMat).rotateZ(Math.PI / 2).translateY(3.0));
  const netTex = canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.9), netMat); net.position.set(0, 1.5, -1.2); goal.add(net);
  goal.position.set(0, 0, -8.6); group.add(goal);
  // 골키퍼
  const keeper = new THREE.Group();
  const kBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.9, 5, 10), new THREE.MeshStandardMaterial({ color: '#ffd23c', roughness: 0.6 })); kBody.position.y = 1.1; keeper.add(kBody);
  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd9b3', roughness: 0.8 })); kHead.position.y = 1.92; keeper.add(kHead);
  [-1, 1].forEach((s) => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), new THREE.MeshStandardMaterial({ color: '#ffb400' })); arm.position.set(s * 0.55, 1.35, 0); arm.rotation.z = s * 0.9; keeper.add(arm); });
  keeper.position.set(0, 0, -7.6); group.add(keeper);
  // 공
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#22315a' })); p.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.22); p.scale.z = 0.5; ball.add(p); }
  ball.position.set(0, 0.36, -1.8); group.add(ball);
  // 선수
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff5b3c', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  player.group.position.set(-2.2, 0, 0.9); player.group.rotation.y = Math.PI - 0.2; player.group.scale.setScalar(1.0); group.add(player.group);

  let phase = 'ready'; // ready | aim | flying | done
  let goals = 0; let attempts = 0; let elapsed = 0; let dirChoice = 1; // -1 left, 0 center, 1 right
  let keeperX = 0; let keeperDir = 1; let confetti = null; let gate = null; let disposed = false;
  let difficulty = getDifficulty('soccer');
  const SHOT_DIRS = [-2.6, 0, 2.6];

  const ui = `
    ${gateHtml({ gameId: 'soccer', emoji: '⚽', title: t('축구 슛'), hint: t('골대 방향을 고르고 <b>슛!</b>을 눌러요. 골키퍼를 피해 2골을 넣으면 성공!'), accent: '#1b7a35' })}
    ${progressHtml(t('0 / 2 골'))}
    <div class="mg-aim notranslate" translate="no" id="mg-aim-row">
      <button type="button" class="mg-aim-btn" data-dir="-1">↙</button>
      <button type="button" class="mg-aim-btn" data-dir="0">↑</button>
      <button type="button" class="mg-aim-btn" data-dir="1">↘</button>
    </div>
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('왼쪽 · 가운데 · 오른쪽 중 골대 방향을 고른 뒤 슛!')}</div>
    <div class="game-controls-row notranslate" translate="no">${bigButton('mg-shoot', '⚽', t('슛!'), t('고른 방향으로 톡'), 'btn-run')}</div>`;

  const setTip = (h) => { const el = document.getElementById('g-tip'); if (el) el.innerHTML = h; };
  function pickDir(d) { dirChoice = d; document.querySelectorAll('[data-dir]').forEach((b) => b.classList.toggle('on', Number(b.dataset.dir) === d)); }
  function shoot() {
    if (phase !== 'aim' || ctx.isPaused()) return;
    attempts += 1; phase = 'flying';
    try { sfx.tap(); } catch (_) {}
    ball.userData.fly = { t: 0, toX: SHOT_DIRS[dirChoice + 1], keeperAt: keeperX };
  }
  function finishShot(good) {
    if (good) { goals += 1; try { sfx.finish(); sfx.cheer(); sfx.applause(); sfx.combo(goals + (attempts === goals ? 1 : 0)); screenShake(1.1); } catch (_) {} confetti = makeConfetti(scene, 0, 2.6, -7.6, 48); setTip(`⚽ ${t('골인!')} (${goals} / 2)`); setProgress((goals / 2) * 100, t(`${goals} / 2 골`)); }
    else { try { sfx.wrong(); screenShake(0.4); } catch (_) {} setTip(`🧤 ${t('골키퍼가 막았어요!')} ${t('다시 도전!')}`); }
    ball.position.set(0, 0.36, -1.8); ball.rotation.set(0, 0, 0); ball.userData.fly = null;
    if (goals >= 2) { phase = 'done'; setTimeout(() => { if (!disposed) endGame(); }, 1000); return; }
    const maxAtt = DIFF3.soccerAttempts[diffIdx(difficulty)];
    if (attempts >= maxAtt) { phase = 'done'; setTip(`💪 ${t('도전 완료!')} ${t('기록')} ${goals} / ${maxAtt}`); setTimeout(() => { if (!disposed) endGame(); }, 1000); return; }
    phase = 'aim';
  }

  async function endGame() {
    if (endGame._sent) return; endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const perfect = goals >= 2 && attempts === goals;
    const gameScore = 620 + goals * 240 + (perfect ? 80 : 0) + Math.max(0, Math.round(160 - timeSec * 6));
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('축구 슛 완료!')) : null;
    if (disposed) return;
    ctx.finish({ success: goals >= 2, gameScore, rank: goals >= 2 ? 1 : null, timeMs: timeSec * 1000, difficulty, detail: { goals, attempts, perfect, timeSec, difficulty }, quiz });
  }

  function bindUI(root) {
    gate = createGate(root, { gameId: 'soccer', onStart: (d) => { difficulty = d; phase = 'aim'; goals = 0; attempts = 0; elapsed = 0; pickDir(1); setTip(t('왼쪽 · 가운데 · 오른쪽 중 골대 방향을 고른 뒤 슛!')); } });
    root.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => { unlockAudio(); pickDir(Number(b.dataset.dir)); }));
    root.querySelector('#mg-shoot')?.addEventListener('click', () => { unlockAudio(); shoot(); });
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && (phase === 'aim' || phase === 'flying')) elapsed += dt;
    // 골키퍼 좌우 이동
    keeperX += keeperDir * dt * DIFF3.soccerKeeper[diffIdx(difficulty)];
    if (keeperX > 2.7) { keeperX = 2.7; keeperDir = -1; }
    if (keeperX < -2.7) { keeperX = -2.7; keeperDir = 1; }
    keeper.position.x += (keeperX - keeper.position.x) * Math.min(1, dt * 8);
    keeper.position.y = Math.abs(Math.sin(tw * 3)) * 0.12;
    const f = ball.userData.fly;
    if (f) {
      f.t += dt * 1.25;
      const k = Math.min(1, f.t);
      ball.position.z = -1.8 - k * 6.4;
      ball.position.x = k * f.toX;
      ball.position.y = 0.36 + Math.sin(Math.PI * k) * 1.4;
      ball.rotation.x -= dt * 14;
      if (k >= 1) {
        const saved = Math.abs(f.toX - f.keeperAt) < DIFF3.soccerCatch[diffIdx(difficulty)];
        finishShot(!saved && Math.abs(f.toX) <= 2.9);
      }
    } else if (phase === 'aim') {
      ball.position.y = 0.36 + Math.sin(tw * 4) * 0.04;
      ball.rotation.y += dt * 0.6;
    }
    player.update(dt, { speed: 0, grounded: true, t: tw });
    player.group.position.y = phase === 'flying' ? Math.sin(Math.min(1, f ? f.t : 0) * Math.PI) * 0.28 : 0;
    lerpCamera(camera, dt, [1.6, 3.1, 6.6], [0, 1.7, -6.2], 3.2);
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); scene.remove(group); }

  return {
    id: 'soccer', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, goals / 2); },
    get state() { return { phase, goals, attempts, keeperX: +keeperX.toFixed(2), difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
