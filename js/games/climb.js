// GAME 06. 계단·산 오르기 — 남산 계단 빨리 올라가기 / 성산일출봉 오르기
// 진짜 계단(20단)을 연타(+점프)로 올라가 정상(남산 N서울타워 / 성산일출봉 분화구)에 도착 → 한국 상식 3문제 → 결과
import { THREE, toon, basicMat, canvasTex, makeAvatar, makeConfetti, makeLabelSprite } from './common.js';
import { makeSky, makeCloud } from '../three/engine.js';
import { gateHtml, createGate } from './gate.js';
import { sfx, unlockAudio } from '../core/sfx.js';
import { drawTaegeukgi } from '../core/flags.js';

const THEMES = {
  namsan: {
    title: '남산 계단 빨리 올라가기', emoji: '🗼', topName: 'N서울타워 정상', accent: '#4f7cff',
    sky: ['#4fb8ff', '#dff3ff'], ground: '#8fd96b', stepA: '#ece6d9', stepB: '#d6cfbf', rail: '#e8483c', rail2: '#20408f',
    hint: '전철을 타고 서울 남산타워에 도착! <b>올라가기!</b>를 연타하고 <b>점프!</b>로 N서울타워 정상까지 올라가요.',
  },
  seongsan: {
    title: '성산일출봉 오르기', emoji: '🌅', topName: '성산일출봉 정상', accent: '#ff8a3c',
    sky: ['#ffb15c', '#fff3d6'], ground: '#7fd77a', stepA: '#d2ab74', stepB: '#b88a52', rail: '#8a5a2c', rail2: '#ffe066',
    hint: '바다 위 성산일출봉에 도착! <b>올라가기!</b>를 연타하고 <b>점프!</b>로 분화구 정상까지 올라가요.',
  },
};

export function createClimb(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const themeKey = THEMES[ctx.theme] ? ctx.theme : 'namsan';
  const TH = THEMES[themeKey];
  const STEPS = 20;
  const STEP_H = 0.55;
  const STEP_D = 1.15;
  const WIDTH = 5.0;
  const TOP_Y = STEPS * STEP_H;
  const TOP_Z = -STEPS * STEP_D;

  const group = new THREE.Group();
  scene.add(group);

  // 하늘 · 구름
  const sky = makeSky(TH.sky[0], TH.sky[1]);
  group.add(sky);
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    const c = makeCloud(1.2 + (i % 3) * 0.5);
    c.position.set(-22 + i * 9, 13 + (i % 3) * 4, -18 - i * 5);
    group.add(c); clouds.push(c);
  }

  // 바닥 (남산: 공원 잔디 / 성산: 바다 + 섬 잔디)
  if (themeKey === 'seongsan') {
    const seaTex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#2aa4e6'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 50; i++) { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 3 + Math.random() * 3; const y = Math.random() * h, x = Math.random() * w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 8, x + 44, y); c.stroke(); }
    }, { repeat: [8, 8] });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshToonMaterial({ map: seaTex, gradientMap: toon('#fff').gradientMap }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.35, -30); group.add(sea);
    const island = new THREE.Mesh(new THREE.CircleGeometry(15, 36), toon(TH.ground));
    island.rotation.x = -Math.PI / 2; island.position.set(0, -0.02, -10); island.receiveShadow = true; group.add(island);
    // 해 뜨는 태양
    const sun = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12), basicMat('#fff2a8'));
    sun.position.set(-16, 22, -48); group.add(sun);
  } else {
    const tex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = TH.ground; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 130; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(40,130,50,0.12)'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 16, 0, Math.PI * 2); c.fill(); }
    }, { repeat: [8, 10] });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshToonMaterial({ map: tex, gradientMap: toon('#fff').gradientMap }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -18); ground.receiveShadow = true; group.add(ground);
    // 공원 나무들
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const t = new THREE.Group();
      t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 7), toon('#a8714a')).translateY(0.7));
      const l = new THREE.Mesh(new THREE.SphereGeometry(1.0 + (i % 3) * 0.2, 9, 7), toon(i % 2 ? '#54c95a' : '#3fbe6a')); l.position.y = 2.1; t.add(l);
      t.position.set(side * (5.6 + (i % 4) * 1.7), 0, -2 - i * 1.7);
      group.add(t);
    }
  }

  // ---- 계단 20단 ----
  const stepGeo = new THREE.BoxGeometry(WIDTH, STEP_H, STEP_D);
  for (let i = 0; i < STEPS; i++) {
    const m = new THREE.Mesh(stepGeo, toon(i % 2 ? TH.stepA : TH.stepB));
    m.position.set(0, i * STEP_H + STEP_H / 2, -(i + 0.5) * STEP_D);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  // 난간 (양옆)
  const slopeLen = Math.sqrt(TOP_Y * TOP_Y + (STEPS * STEP_D) * (STEPS * STEP_D));
  const slopeAng = Math.atan2(TOP_Y, STEPS * STEP_D);
  [-1, 1].forEach((s) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, slopeLen + 0.6), toon(TH.rail));
    rail.position.set(s * (WIDTH / 2 + 0.12), TOP_Y / 2 + 1.0, TOP_Z / 2);
    rail.rotation.x = slopeAng; rail.castShadow = true; group.add(rail);
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, slopeLen + 0.6), toon(TH.rail2));
    rail2.position.set(s * (WIDTH / 2 + 0.12), TOP_Y / 2 + 0.55, TOP_Z / 2);
    rail2.rotation.x = slopeAng; group.add(rail2);
    for (let i = 0; i <= STEPS; i += 2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.05, 6), toon(TH.rail));
      post.position.set(s * (WIDTH / 2 + 0.12), i * STEP_H + 0.52, -i * STEP_D);
      post.castShadow = true; group.add(post);
    }
  });
  // 5계단마다 표지판
  for (let i = 5; i <= STEPS; i += 5) {
    const lab = makeLabelSprite(`${i}계단`, { bg: '#ffffff', color: '#22315a', border: TH.accent, fontSize: 40, scale: 0.62, cap: { maxH: 0.075, maxW: 0.3 } });
    lab.position.set(WIDTH / 2 + 1.35, i * STEP_H + 1.25, -i * STEP_D + STEP_D / 2);
    group.add(lab);
  }

  // ---- 정상 플랫폼 + 랜드마크 ----
  const platform = new THREE.Mesh(new THREE.BoxGeometry(WIDTH + 1.6, 0.5, 4.6), toon(themeKey === 'seongsan' ? '#8fcf6a' : '#d9d4c7'));
  platform.position.set(0, TOP_Y - 0.25, TOP_Z - 1.9); platform.castShadow = true; platform.receiveShadow = true; group.add(platform);
  // 정상 깃발 게양대 + 태극기
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6), toon('#ffffff'));
  pole.position.set(-2.6, TOP_Y + 1.6, TOP_Z - 3.4); group.add(pole);
  const flagTex = canvasTex(240, 160, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); drawTaegeukgi(c, w / 2, h / 2, w); });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.84), new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }));
  flag.position.set(-1.95, TOP_Y + 2.6, TOP_Z - 3.4); group.add(flag);

  if (themeKey === 'namsan') {
    // N서울타워
    const tower = new THREE.Group();
    tower.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.7, 1.2, 16), toon('#e8eef7')).translateY(0.6));
    tower.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.78, 3.4, 14), toon('#f4f7fc')).translateY(2.9));
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.62, 20), toon('#4f7cff')); deck.position.y = 4.95; tower.add(deck);
    tower.add(new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.46, 0.14, 20), toon('#ffffff')).translateY(5.3));
    tower.add(new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.46, 0.14, 20), toon('#ffffff')).translateY(4.6));
    tower.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.46, 1.2, 12), toon('#f4f7fc')).translateY(5.75));
    const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.4, 8), toon('#e8483c')); ant1.position.y = 6.95; tower.add(ant1);
    const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.2, 8), toon('#ffffff')); ant2.position.y = 7.95; tower.add(ant2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), basicMat('#ff5b4b')); tip.position.y = 8.6; tower.add(tip);
    tower.position.set(1.3, TOP_Y, TOP_Z - 2.6); tower.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    group.add(tower);
  } else {
    // 성산일출봉 분화구
    const peak = new THREE.Group();
    peak.add(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 4.0, 2.2, 18), toon('#5fbf5a')).translateY(1.1));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.45, 8, 22), toon('#6fd06a')); rim.rotation.x = Math.PI / 2; rim.position.y = 2.25; peak.add(rim);
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.24, 20), toon('#3f8f4a')); crater.position.y = 2.16; peak.add(crater);
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 18), basicMat('#8fd3ff')); lake.position.y = 2.33; peak.add(lake);
    peak.position.set(1.3, TOP_Y, TOP_Z - 2.9);
    peak.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    group.add(peak);
  }
  const topSign = makeLabelSprite(`${TH.emoji === '🌅' ? '🌅' : '🗼'} ${TH.topName}`, { bg: '#ffffff', color: '#22315a', border: TH.accent, fontSize: 56, scale: 1.05, cap: { maxH: 0.14, maxW: 0.5 } });
  topSign.position.set(0, TOP_Y + 4.4, TOP_Z - 0.5); group.add(topSign);

  // ---- 플레이어 아바타 ----
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  player.group.rotation.y = Math.PI; player.group.scale.setScalar(1.05);
  group.add(player.group);

  let phase = 'ready'; // ready | climbing | finishing | done
  let p = 0;              // 오른 계단 수 (0~STEPS)
  let energy = 0;
  let speed = 0;
  let hopT = 0;           // 0 이면 점프 아님, 0~1 진행
  let pulse = 0;
  let elapsed = 0;
  let finishDelay = 0;
  let finishWalk = 0;
  let holding = false;
  let holdTimer = 0;
  let confetti = null;
  let disposed = false;
  let gate = null;

  const HOP_DUR = 0.42;

  function tap() {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'climbing' || ctx.isPaused()) return;
    energy = Math.min(1, energy + 0.26);
    speed = Math.min(8.2, speed + 1.15);
    p = Math.min(STEPS, p + 0.16);
    pulse = 1;
    try { sfx.tap(); } catch (_) {}
  }
  function jump() {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'climbing' || ctx.isPaused()) return;
    if (hopT > 0) return;
    hopT = 0.0001;
    try { sfx.jump(); } catch (_) {}
  }

  const ui = `
    ${gateHtml({ emoji: TH.emoji, title: TH.title, hint: TH.hint, accent: TH.accent })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">⏱ <b id="g-timer">0.0초</b></div>
      <div class="ghud-chip">🪜 <b id="g-steps">0 / ${STEPS} 계단</b></div>
      <div class="ghud-chip ghud-mobile-hide">📏 높이 <b id="g-height">0.0</b>m</div>
    </div>
    <div class="game-progress notranslate" translate="no"><div class="game-progress-fill" id="g-progress-fill"></div><span id="g-dist">0 / ${STEPS} 계단</span></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">게임 시작을 누르고 <b>올라가기!</b>를 연타해요! <b>점프!</b>를 누르면 한 번에 두 칸씩!</div>
    <div class="game-controls-row two notranslate" translate="no">
      <button type="button" class="game-big-btn btn-run" id="g-climb-btn"><span class="gbb-emoji">🪜</span><span class="gbb-txt">올라가기!<small>연타 · ↑ / → 키</small></span></button>
      <button type="button" class="game-big-btn btn-jump" id="g-jump-btn"><span class="gbb-emoji">🦘</span><span class="gbb-txt">점프!<small>스페이스 / 버튼</small></span></button>
    </div>`;

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }

  function bindUI(root) {
    gate = createGate(root, { onStart: () => { phase = 'climbing'; elapsed = 0; p = 0; energy = 0; speed = 0; setTip('출발! <b>올라가기!</b>를 연타하고 <b>점프!</b>로 두 칸씩 올라가요!'); } });
    const climbBtn = root.querySelector('#g-climb-btn');
    const jumpBtn = root.querySelector('#g-jump-btn');
    const down = (e) => { e.preventDefault(); unlockAudio(); holding = true; holdTimer = 0; tap(); };
    const up = () => { holding = false; };
    climbBtn.addEventListener('pointerdown', down);
    climbBtn.addEventListener('pointerup', up);
    climbBtn.addEventListener('pointercancel', up);
    climbBtn.addEventListener('pointerleave', up);
    jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); jump(); });
    const CLIMB_KEYS = ['ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'];
    const kd = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (!gate || gate.state !== 'done') return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { unlockAudio(); jump(); } return; }
      if (!CLIMB_KEYS.includes(e.code)) return;
      e.preventDefault(); if (e.repeat) return;
      unlockAudio(); holding = true; holdTimer = 0; tap();
    };
    const ku = (e) => { if (CLIMB_KEYS.includes(e.code) || e.code === 'Space') holding = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    root._cleanup = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }

  function finishRace() {
    if (phase !== 'climbing') return;
    phase = 'finishing'; finishDelay = 0; finishWalk = 0;
    confetti = makeConfetti(scene, 0, TOP_Y + 2.6, TOP_Z - 1.2, 60);
    player.wave();
    try { sfx.finish(); } catch (_) {}
    setTip(`🎉 ${TH.topName} 도착! 정상을 정복했어요! 문제가 곧 시작돼요!`);
  }

  async function endGame() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +elapsed.toFixed(2);
    const base = 1000;
    const timeBonus = Math.max(0, Math.round(320 - timeSec * 16));
    const gameScore = base + timeBonus;
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, `${TH.title} 완주!`) : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore, rank: 1, timeMs: timeSec * 1000, detail: { timeSec, steps: STEPS, theme: themeKey, timeBonus }, quiz });
  }

  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }

    if (!paused && phase === 'climbing') {
      elapsed += dt;
      if (holding) { holdTimer += dt; if (holdTimer >= 0.095) { holdTimer = 0; tap(); } }
      energy = Math.max(0, energy - dt * 0.42);
      const target = 1.5 + energy * 5.6 + (hopT > 0 ? 2.4 : 0);
      speed += (target - speed) * Math.min(1, dt * 9);
      p = Math.min(STEPS, p + speed * dt);
      if (hopT > 0) { hopT += dt / HOP_DUR; if (hopT >= 1) { hopT = 0; try { sfx.land(); } catch (_) {} } }
      if (pulse > 0) pulse = Math.max(0, pulse - dt * 6);
      if (p >= STEPS) { p = STEPS; finishRace(); }
    } else if (!paused && phase === 'finishing') {
      finishDelay += dt;
      finishWalk = Math.min(1.1, finishWalk + dt * 2.2);
      if (finishDelay > 1.0) endGame();
    }

    // 아바타 위치: 계단 위 + 점프 호(arc)
    const hop = hopT > 0 ? Math.sin(Math.PI * hopT) * 1.35 : 0;
    const ay = p * STEP_H + hop;
    const az = -(p * STEP_D) - finishWalk;
    player.group.position.set(-0.6, ay, az);
    const moving = phase === 'climbing' && speed > 0.2;
    player.update(dt, { speed: moving ? speed * 1.1 : 0, grounded: hopT <= 0, t });

    // 구름 천천히 이동
    clouds.forEach((c, i) => { c.position.x += dt * (0.35 + i * 0.05); if (c.position.x > 40) c.position.x = -40; });

    // 카메라: 아바타 뒤쪽 비스듬히 위에서 계단을 올려다본다
    const camX = 3.3, camY = ay + 3.4, camZ = az + 8.8;
    camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(0, ay + 2.1, az - 3.6);

    const el = (id) => document.getElementById(id);
    if (el('g-timer')) {
      el('g-timer').textContent = `${elapsed.toFixed(1)}초`;
      const stepsN = Math.min(STEPS, Math.floor(p + 0.001));
      el('g-steps').textContent = `${stepsN} / ${STEPS} 계단`;
      el('g-height').textContent = (p * STEP_H).toFixed(1);
      el('g-dist').textContent = `${stepsN} / ${STEPS} 계단 · ${(p * STEP_H).toFixed(1)}m`;
      el('g-progress-fill').style.width = `${Math.min(100, (p / STEPS) * 100)}%`;
    }
  }

  function dispose() {
    disposed = true; holding = false;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'climb', group, ui, bindUI, update, dispose,
    tap, jump,
    getProgress() { return Math.min(1, Math.max(0, p / STEPS)); },
    get state() {
      return {
        phase, elapsed: +elapsed.toFixed(2), progress: +p.toFixed(2), steps: STEPS, energy: +energy.toFixed(2), speed: +speed.toFixed(2),
        hop: +hopT.toFixed(2), gate: gate ? gate.state : 'none', theme: themeKey,
      };
    },
  };
}
