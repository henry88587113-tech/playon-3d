// GAME 11. 🏊 수영 레이스 — 좌/우 버튼을 번갈아 터치하며 25m 결승선 골인 (터치 한 번 · 완성 후 자동 문제)
import { THREE, toon, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

const LEN = 25;

export function createSwimming(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const { group } = sceneBase({ sky: ['#8fd8ff', '#f0fbff'], floor: '#cfe9ff' });
  scene.add(group);

  // 수영장 (물 · 레인 로프 · 출발대)
  const pool = new THREE.Group();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6.4, LEN + 6), new THREE.MeshStandardMaterial({ color: '#2fb6e8', roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.92 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.32, -(LEN + 6) / 2 + 3); pool.add(water);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, LEN + 14), new THREE.MeshStandardMaterial({ color: '#eaf3ff', roughness: 0.9 })); deck.position.set(0, 0.0, -(LEN) / 2 + 1); deck.receiveShadow = true; pool.add(deck);
  const waterTop = new THREE.Mesh(new THREE.PlaneGeometry(6.2, LEN + 5.6), new THREE.MeshStandardMaterial({ color: '#5fd4f2', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.55 }));
  waterTop.rotation.x = -Math.PI / 2; waterTop.position.set(0, 0.34, -(LEN + 6) / 2 + 3); pool.add(waterTop);
  // 레인 로프 (빨강·흰색 구슬)
  [-3.2, -1.6, 0, 1.6, 3.2].forEach((x) => {
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffffff' : '#ff5b3c', roughness: 0.6 })); b.position.set(x, 0.4, 2.4 - i * 1.15); pool.add(b); }
  });
  // 출발대 · 결승 터치판
  const start = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); start.position.set(0, 0.5, 3.0); pool.add(start);
  const finishPanel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.1, 0.3), new THREE.MeshStandardMaterial({ color: '#ffd23c', roughness: 0.5 })); finishPanel.position.set(0, 0.85, -LEN - 0.4); pool.add(finishPanel);
  for (let i = 0; i < 9; i++) { const chk = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#22315a' : '#ffffff' })); chk.rotation.x = -Math.PI / 2; chk.position.set(-3.2 + i * 0.8, 0.36, -LEN); pool.add(chk); }
  group.add(pool);
  const sign = makeLabelSprite('25m', { bg: '#ffd23c', color: '#22315a', border: '#ffffff', fontSize: 64, scale: 0.9, cap: { maxH: 0.08, maxW: 0.16 } });
  sign.position.set(0, 2.9, -LEN - 0.6); group.add(sign);

  // 수영하는 아바타 (물 위에 떠 있는 모습 + 팔 동작)
  const swimmer = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  swimmer.group.scale.setScalar(1.0); swimmer.group.rotation.x = -1.25; swimmer.group.rotation.y = Math.PI;
  swimmer.group.position.set(0, 0.62, 2.6); group.add(swimmer.group);
  const splash = new THREE.Group();
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 })); s.position.set((Math.random() - 0.5) * 0.8, 0.42, (Math.random() - 0.5) * 0.8); splash.add(s); }
  splash.position.copy(swimmer.group.position); group.add(splash);
  // 라이벌 2명
  const rivals = [1, 2].map((i) => {
    const r = makeAvatar({ color: ['#4f9dff', '#ffd23c'][i - 1], hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, `R${i}`);
    r.group.scale.setScalar(0.96); r.group.rotation.x = -1.25; r.group.rotation.y = Math.PI;
    r.group.position.set(i === 1 ? -1.7 : 1.7, 0.62, 2.6); group.add(r.group);
    return { av: r, z: 2.6, speed: i === 1 ? 3.1 : 2.7, done: false, finish: 0 };
  });

  let phase = 'ready'; // ready | swim | done
  let z = 2.6; let elapsed = 0; let stroke = 0; let lastSide = 0; let speed = 0; let rank = 1;
  let confetti = null; let gate = null; let disposed = false;
  let difficulty = getDifficulty('swimming');
  let swimFinished = false; // 수정: 아바타 객체에는 userData가 없어서 완주 판정이 멈추던 문제 해결

  const ui = `
    ${gateHtml({ gameId: 'swimming', emoji: '🏊', title: t('수영 레이스'), hint: t('왼쪽 · 오른쪽 버튼을 번갈아 톡톡! 25m 결승선을 먼저 통과해요.'), accent: '#1b64d6' })}
    ${progressHtml(t('0m / 25m'))}
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('왼쪽 · 오른쪽을 번갈아 누르면 헤엄쳐요!')}</div>
    <div class="game-controls-row two notranslate" translate="no">
      ${bigButton('mg-left', '👈', t('왼팔'), t('번갈아 톡'), 'btn-run')}
      ${bigButton('mg-right', '👉', t('오른팔'), t('번갈아 톡'), 'btn-run')}
    </div>`;

  const setTip = (h) => { const el = document.getElementById('g-tip'); if (el) el.innerHTML = h; };

  function push(side) { // side: -1 왼팔, +1 오른팔
    if (phase !== 'swim' || ctx.isPaused()) return;
    stroke += 1;
    const alternate = side !== lastSide;
    lastSide = side;
    speed = Math.min(9.5, speed + (alternate ? 1.35 : 0.45));
    try { sfx.tap(); if (stroke % 6 === 0) sfx.combo(stroke / 6 + 1); } catch (_) {}
    if (stroke % 2 === 0) setTip(`${t('힘차게!')} ${Math.max(0, LEN - z).toFixed(0)}m ${t('남았어요!')}`);
  }

  async function endGame() {
    if (endGame._sent) return; endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const gameScore = 900 + (rank === 1 ? 320 : rank === 2 ? 200 : 120) + Math.max(0, Math.round(200 - timeSec * 8));
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('수영 완주!')) : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore, rank, timeMs: timeSec * 1000, difficulty, detail: { timeSec, rank, difficulty }, quiz });
  }

  function bindUI(root) {
    gate = createGate(root, { gameId: 'swimming', onStart: (d) => {
      difficulty = d;
      const sp = DIFF3.swimRivals[diffIdx(d)];
      rivals[0].speed = sp[0]; rivals[1].speed = sp[1];
      phase = 'swim'; z = 2.6; speed = 0; stroke = 0; lastSide = 0; elapsed = 0; swimFinished = false;
      rivals.forEach((r) => { r.z = 2.6; r.done = false; r.finish = 0; r.av.group.position.z = 2.6; });
      setTip(t('왼쪽 · 오른쪽을 번갈아 누르면 헤엄쳐요!'));
    } });
    root.querySelector('#mg-left')?.addEventListener('click', () => { unlockAudio(); push(-1); });
    root.querySelector('#mg-right')?.addEventListener('click', () => { unlockAudio(); push(1); });
    const kd = (e) => {
      if (phase !== 'swim') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); push(-1); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); push(1); }
    };
    window.addEventListener('keydown', kd);
    root._cleanup = () => window.removeEventListener('keydown', kd);
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && phase === 'swim') {
      elapsed += dt;
      speed = Math.max(0, speed - dt * 1.55);
      z -= speed * dt * 0.55;
      if (z <= -LEN && !swimFinished) { swimFinished = true; phase = 'done'; rank = 1 + rivals.filter((r) => r.done).length; try { sfx.finish(); sfx.cheer(); if (rank === 1) sfx.applause(); screenShake(rank === 1 ? 1.1 : 0.6); } catch (_) {} confetti = makeConfetti(scene, 0, 1.6, z, 50); setTip(`🏁 ${t('결승선 통과!')} ${t('순위')} ${rank}${t('위')}`); setProgress(100, t('25m / 25m')); setTimeout(() => { if (!disposed) endGame(); }, 1100); }
      setProgress(Math.min(100, ((2.6 - z) / (2.6 + LEN)) * 100), `${Math.max(0, Math.min(LEN, 2.6 - z)).toFixed(0)}m / 25m`);
    }
    // 라이벌 이동
    rivals.forEach((r) => {
      if (!r.done) {
        r.z -= r.speed * dt * 0.55;
        if (r.z <= -LEN) { r.done = true; r.finish = elapsed; }
      }
      r.av.group.position.z = r.z;
      r.av.group.position.y = 0.62 + Math.sin(tw * 5 + r.speed) * 0.07;
      r.av.update(dt, { speed: 4, grounded: true, t: tw });
    });
    swimmer.group.position.z = z;
    swimmer.group.position.x = Math.sin(tw * 2.4) * 0.18;
    swimmer.group.position.y = 0.62 + Math.sin(tw * 6) * 0.08;
    swimmer.group.rotation.z = Math.sin(tw * 4) * 0.06;
    swimmer.update(dt, { speed: speed > 0.4 ? speed : 0, grounded: true, t: tw });
    splash.position.set(swimmer.group.position.x, 0.5, z + 0.5);
    splash.children.forEach((s, i) => { s.position.y = 0.42 + Math.abs(Math.sin(tw * 7 + i)) * 0.3; s.material.opacity = speed > 0.3 ? 0.75 : 0.25; });
    lerpCamera(camera, dt, [7.6, 5.2, z + 6.2], [0, 0.7, z - 2.6], 3.2);
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); scene.remove(group); }

  return {
    id: 'swimming', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, (2.6 - z) / (2.6 + LEN)); },
    get state() { return { phase, z: +z.toFixed(2), speed: +speed.toFixed(2), strokes: stroke, difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
