// GAME 09. 🏀 농구 슛 — 타이밍 맞춰 슛 버튼 톡! 골대 통과 팡파레 (터치 한 번 · 완성 후 자동 문제)
import { THREE, toon, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

export function createBasketball(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const { group } = sceneBase({ sky: ['#8fd4ff', '#eef8ff'], floor: '#dfa96b' });
  scene.add(group);

  // 코트
  const court = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshStandardMaterial({ color: '#e0a86a', roughness: 0.9 }));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 0.01, -4); court.receiveShadow = true; group.add(court);
  const line = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff' })); line.rotation.x = Math.PI / 2; line.position.set(0, 0.03, -2.2); group.add(line);
  // 골대 (백보드 · 림 · 네트)
  const hoop = new THREE.Group();
  hoop.add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.16), new THREE.MeshStandardMaterial({ color: '#f2f7ff', roughness: 0.45 })).translateY(3.6));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.75, 2.35, 0.1), new THREE.MeshStandardMaterial({ color: '#2f5be0', roughness: 0.5 })); frame.position.set(0, 3.6, -0.06); hoop.add(frame);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.8, 0.12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })); inner.position.set(0, 3.6, 0.03); hoop.add(inner);
  // 백보드 빨간 목표 사각 테두리 (4개의 얇은 막대)
  const redMat = new THREE.MeshBasicMaterial({ color: '#ff5b3c' });
  [[1.5, 0.08, 0, 0.47], [1.5, 0.08, 0, -0.47], [0.08, 1.02, -0.71, 0], [0.08, 1.02, 0.71, 0]].forEach(([w, h, x, y]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), redMat); bar.position.set(x, 3.5 + y, 0.12); hoop.add(bar);
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.075, 8, 26), new THREE.MeshStandardMaterial({ color: '#ff7a1a', metalness: 0.55, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.set(0, 2.92, 0.62); hoop.add(rim);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.66, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); s.position.set(Math.cos(a) * 0.62, 2.58, 0.62 + Math.sin(a) * 0.62); hoop.add(s); }
  hoop.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 8), new THREE.MeshStandardMaterial({ color: '#8a94a8', metalness: 0.5, roughness: 0.5 })).translateY(1.5).translateZ(-0.4));
  hoop.position.set(0, 0, -6.2); group.add(hoop);
  // 농구공
  const ball = new THREE.Group();
  const ballMat = new THREE.MeshStandardMaterial({ color: '#f08a2b', roughness: 0.65 });
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), ballMat));
  const seamMat = new THREE.MeshBasicMaterial({ color: '#5a2f10' });
  [0, Math.PI / 2].forEach((r) => { const s = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.025, 6, 26), seamMat); s.rotation.y = r; ball.add(s); });
  const s3 = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.025, 6, 26), seamMat); s3.rotation.x = Math.PI / 2; ball.add(s3);
  ball.position.set(0, 1.15, 0.5); group.add(ball);
  ball.scale.setScalar(1.2);
  // 아바타 (슛 자세)
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  player.group.position.set(-2.1, 0, 1.4); player.group.rotation.y = Math.PI - 0.25; player.group.scale.setScalar(1.0); group.add(player.group);

  let phase = 'ready'; // ready | aim | flying | done
  let marker = 0; let dir = 1; let shot = 0; let made = 0; let attempts = 0; let elapsed = 0;
  let message = ''; let confetti = null; let gate = null; let disposed = false;
  let difficulty = getDifficulty('basketball');
  const TARGET = 0.5; const WINDOW = 0.16; // WINDOW: 보통 기준 (난이도별로 DIFF3.basketballWindow 사용)

  const ui = `
    ${gateHtml({ gameId: 'basketball', emoji: '🏀', title: t('농구 슛'), hint: t('초록 구간에 맞춰 <b>슛!</b>을 눌러요. 3번 중 2번 넣으면 성공!'), accent: '#ff7a1a' })}
    ${progressHtml(t('0 / 2 성공'))}
    <div class="mg-meter notranslate" translate="no" id="mg-meter"><div class="mg-meter-zone"></div><div class="mg-meter-mark" id="mg-mark"></div></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('초록 구간에서 슛을 누르면 들어가요!')}</div>
    <div class="game-controls-row notranslate" translate="no">${bigButton('mg-shoot', '🏀', t('슛!'), t('초록 구간에서 톡'), 'btn-run')}</div>`;

  const setTip = (h) => { const el = document.getElementById('g-tip'); if (el) el.innerHTML = h; };

  function shoot() {
    if (phase !== 'aim' || ctx.isPaused()) return;
    attempts += 1; phase = 'flying';
    const acc = Math.abs(marker - TARGET);
    const good = acc <= DIFF3.basketballWindow[diffIdx(difficulty)];
    try { sfx.tap(); } catch (_) {}
    ball.userData.fly = { t: 0, good };
  }

  function finishShot(good) {
    if (good) {
      made += 1; shot += 1;
      try { sfx.finish(); sfx.cheer(); sfx.applause(); sfx.combo(made + (attempts === made ? 1 : 0)); screenShake(1.1); } catch (_) {}
      confetti = makeConfetti(scene, 0, 3.4, -5.6, 46);
      setTip(`🎉 ${t('골인!')} (${made} / 2)`);
      setProgress((made / 2) * 100, t(`${made} / 2 성공`));
    } else {
      try { sfx.wrong(); screenShake(0.4); } catch (_) {}
      setTip(`😅 ${t('아깝다!')} ${t('다시 초록 구간에서!')} (${t('시도')} ${attempts})`);
    }
    ball.position.set(0, 1.15, 0.5);
    ball.userData.fly = null;
    if (made >= 2) { phase = 'done'; setTimeout(() => { if (!disposed) endGame(); }, 1000); return; }
    if (attempts >= 3) { phase = 'done'; setTip(`💪 ${t('도전 완료!')} ${t('기록')} ${made} / 3`); setTimeout(() => { if (!disposed) endGame(); }, 1000); return; }
    phase = 'aim';
  }

  async function endGame() {
    if (endGame._sent) return; endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const perfect = made >= 2 && attempts === made;
    const gameScore = 600 + made * 250 + (perfect ? 80 : 0) + Math.max(0, Math.round(150 - timeSec * 6));
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('농구 슛 완료!')) : null;
    if (disposed) return;
    ctx.finish({ success: made >= 2, gameScore, rank: made >= 2 ? 1 : null, timeMs: timeSec * 1000, difficulty, detail: { made, attempts, perfect, timeSec, difficulty }, quiz });
  }

  function bindUI(root) {
    gate = createGate(root, { gameId: 'basketball', onStart: (d) => { difficulty = d; phase = 'aim'; attempts = 0; made = 0; marker = 0; elapsed = 0; setTip(t('초록 구간에서 슛을 누르면 들어가요!')); } });
    root.querySelector('#mg-shoot')?.addEventListener('click', () => { unlockAudio(); shoot(); });
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); if (phase === 'ready') { root.querySelector('[data-gate-start]')?.click(); } else shoot(); } };
    window.addEventListener('keydown', kd);
    root._cleanup = () => window.removeEventListener('keydown', kd);
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && (phase === 'aim' || phase === 'flying')) elapsed += dt;
    // 타이밍 게이지
    if (phase === 'aim') {
      marker += dir * dt * DIFF3.basketballSpeed[diffIdx(difficulty)];
      if (marker > 1) { marker = 1; dir = -1; }
      if (marker < 0) { marker = 0; dir = 1; }
    }
    const mark = document.getElementById('mg-mark'); if (mark) mark.style.left = `${marker * 100}%`;
    // 공 비행
    const f = ball.userData.fly;
    if (f) {
      f.t += dt * 1.15;
      const k = Math.min(1, f.t);
      const apex = f.good ? 4.4 : 3.4;
      ball.position.y = 1.15 + Math.sin(Math.PI * k) * (apex - 1.0);
      ball.position.z = 0.5 - k * 5.9;
      ball.rotation.x -= dt * 12;
      if (k >= 1) finishShot(f.good);
    } else if (phase === 'aim') {
      ball.position.y = 1.15 + Math.sin(tw * 3) * 0.08;
      ball.rotation.y += dt * 1.2;
    }
    player.update(dt, { speed: 0, grounded: true, t: tw });
    // 슛 모션 (팔 들기 느낌으로 살짝 점프)
    if (phase === 'flying') player.group.position.y = Math.sin(Math.min(1, ball.userData.fly ? ball.userData.fly.t : 0) * Math.PI) * 0.34;
    else player.group.position.y = 0;
    lerpCamera(camera, dt, [0.8, 2.8, 5.4], [0, 2.55, -5.6], 3.0);
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); scene.remove(group); }

  return {
    id: 'basketball', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, made / 2); },
    get state() { return { phase, marker: +marker.toFixed(2), made, attempts, difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
