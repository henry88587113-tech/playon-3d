// GAME 05. 방탈출 — 방 안의 빛나는 열쇠 3개를 찾아 문제를 맞히고, 마지막 문을 열어 탈출!
import { THREE, toon, basicMat, canvasTex, makeAvatar, makeConfetti, makeLabelSprite } from './common.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { enhanceEscapeTheme } from '../three/landmarks.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate, setDiffHud } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, diffBadge, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';

export function createEscape(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const theme = ctx.theme || 'palace'; // palace(경복궁 광화문) | gamcheon(감천 골목)
  const group = new THREE.Group();
  scene.add(group);
  const updaters = [];
  if (ctx.theme) group.add(makeSky(ctx.theme === 'gamcheon' ? '#8fd3ff' : '#bfe4ff', ctx.theme === 'gamcheon' ? '#fff1f6' : '#fff7e6'));
  enhanceEscapeTheme(group, updaters, theme);
  const HALF = 7.4;          // 방 벽 위치
  const BOUND = 6.3;         // 플레이어 이동 범위
  const DOOR_Z = HALF - 0.05;

  // 바닥
  const floorTex = canvasTex(512, 512, (c, w, h) => {
    if (theme === 'gamcheon') {
      c.fillStyle = '#ffe3d0'; c.fillRect(0, 0, w, h);
      const cols = ['#ffd6e5', '#d6ecff', '#fff2c2', '#d9f7e3'];
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = cols[(i + j) % 4]; c.fillRect(j * 64 + 3, i * 64 + 3, 58, 58); }
    } else {
      c.fillStyle = '#c99a6b'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(90,50,20,0.10)'; c.fillRect(i * 52, 0, 48, h); c.fillStyle = 'rgba(70,40,15,0.3)'; c.fillRect(i * 52 + 48, 0, 4, h); }
    }
  }, { repeat: [2, 2] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshToonMaterial({ map: floorTex, gradientMap: toon('#fff').gradientMap }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  // 중앙 카펫
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.6), toon('#ff8fa8')); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, 0.6); rug.receiveShadow = true; group.add(rug);
  const rugInner = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.6), toon('#ffd23c')); rugInner.rotation.x = -Math.PI / 2; rugInner.position.set(0, 0.03, 0.6); group.add(rugInner);

  // 벽 (뒤·좌·우)
  const wallC = theme === 'gamcheon' ? '#ffe1ec' : '#ffe9c9';
  function wall(w, h, d, c, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; }
  wall(15.4, 5.6, 0.5, wallC, 0, 2.8, -HALF);
  wall(0.5, 5.6, 15.4, '#ffe2b8', -HALF, 2.8, 0);
  wall(0.5, 5.6, 15.4, '#ffe2b8', HALF, 2.8, 0);
  // 벽 하단 몰딩
  wall(15.4, 0.5, 0.56, '#c98a54', 0, 0.25, -HALF); wall(0.56, 0.5, 15.4, '#c98a54', -HALF, 0.25, 0); wall(0.56, 0.5, 15.4, '#c98a54', HALF, 0.25, 0);
  // 출입구 쪽 낮은 벽 (카메라 시야 확보)
  wall(5.6, 0.9, 0.5, wallC, -5.0, 0.45, HALF); wall(5.6, 0.9, 0.5, wallC, 5.0, 0.45, HALF);
  wall(2.2, 0.9, 0.5, wallC, 0, 5.0, HALF); // 문 위 상인방
  // 문틀
  [-1.35, 1.35].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 0.7), toon('#8a5a3c')); p.position.set(x, 2.2, HALF); group.add(p); });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 0.7), toon('#8a5a3c')); lintel.position.set(0, 4.3, HALF); group.add(lintel);

  // 출구 문 (잠김 → 열림: 위로 스르륵)
  const door = new THREE.Group();
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.1, 0.3), toon('#c98a54')); doorPanel.position.y = 2.05; doorPanel.castShadow = true; door.add(doorPanel);
  door.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.34), toon('#b87a48')).translateY(3.1));
  door.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.34), toon('#b87a48')).translateY(2.0));
  door.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.34), toon('#b87a48')).translateY(0.9));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), toon('#ffd23c')); knob.position.set(0.86, 2.05, -0.22); door.add(knob);
  door.position.set(0, 0, DOOR_Z); group.add(door);
  // 문 위 잠금 표시등
  const lampMatLocked = basicMat('#ff4b4b'); const lampMatOpen = basicMat('#35e07a');
  const doorLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampMatLocked); doorLamp.position.set(0, 4.85, HALF - 0.2); group.add(doorLamp);
  const doorSign = makeLabelSprite('🚪 출구 (열쇠 3개 필요)', { bg: '#ffffff', color: '#c8322a', border: '#e8483c', fontSize: 40, scale: 0.95, cap: { maxH: 0.1, maxW: 0.42 } });
  doorSign.position.set(0, 5.5, HALF - 0.2); group.add(doorSign);
  // 문 밖 빛
  const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.1), basicMat('#fff8c9')); exitGlow.position.set(0, 2.05, HALF + 1.6); exitGlow.rotation.y = Math.PI; group.add(exitGlow);

  // 방 소품: 책장 · 책상 · 상자 · 그림 · 시계 · 화분
  const shelf = new THREE.Group();
  shelf.add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.2, 0.9), toon('#a8714a')).translateY(2.1));
  for (let r = 0; r < 3; r++) {
    shelf.add(new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.94), toon('#7a4f2e')).translateY(1.2 + r * 1.15));
    for (let i = 0; i < 7; i++) { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72 + (i % 3) * 0.1, 0.5), toon(['#ff8a5b', '#4f9dff', '#3ecfa0', '#ffd23c', '#ff6fa5', '#8b6cff'][(i + r) % 6])); bk.position.set(-1.4 + i * 0.46, 1.66 + r * 1.15, 0.22); shelf.add(bk); }
  }
  shelf.position.set(-3.9, 0, -HALF + 1.05); shelf.traverse((m) => { if (m.isMesh) m.castShadow = true; }); group.add(shelf);

  const desk = new THREE.Group();
  desk.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 1.3), toon('#d79a5b')).translateY(1.1));
  [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), toon('#a8714a')); l.position.set(x, 0.55, z); desk.add(l); });
  desk.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.08), toon('#22315a')).translateY(1.75));
  desk.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.1), basicMat('#8fd3ff')).translateY(1.75));
  desk.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 8), toon('#ffe066')).translateY(1.36));
  desk.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.4), toon('#ffffff')).translateY(1.22));
  desk.position.set(5.2, 0, -HALF + 1.3); desk.traverse((m) => { if (m.isMesh) m.castShadow = true; }); group.add(desk);

  const chest = new THREE.Group();
  chest.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.2), toon('#a8714a')).translateY(0.6));
  chest.add(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.34, 1.26), toon('#7a4f2e')).translateY(1.3));
  chest.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.1), toon('#ffd23c')).translateY(1.0));
  chest.position.set(5.4, 0, 4.6); chest.traverse((m) => { if (m.isMesh) m.castShadow = true; }); group.add(chest);

  const painting = new THREE.Group();
  painting.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.14), toon('#8a5a3c')).translateY(0));
  painting.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.18), toon('#8fd3ff')).translateY(0));
  painting.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), toon('#ffe066')).translateY(0.3));
  painting.add(new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), toon('#3ecfa0')).translateY(-0.4));
  painting.position.set(0, 3.6, -HALF + 0.32); group.add(painting);

  // 벽시계
  const clock = new THREE.Group();
  const cf = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 18), toon('#ffffff')); cf.rotation.x = Math.PI / 2; clock.add(cf);
  clock.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 18), toon('#e8483c')));
  const chH = new THREE.Group(); chH.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), toon('#22315a')).translateY(0.14)); clock.add(chH);
  const chM = new THREE.Group(); chM.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.06), toon('#e8483c')).translateY(0.2)); chM.position.z = 0.04; clock.add(chM);
  clock.position.set(3.4, 4.1, -HALF + 0.34); group.add(clock);

  // 열쇠 받침대 3개
  const KEY_DEFS = [
    { x: -5.0, z: -4.4, color: '#ffd23c' },
    { x: 4.8, z: -1.2, color: '#4f9dff' },
    { x: -4.6, z: 4.2, color: '#ff6fa5' },
  ];
  const keyQuizN = Math.min(3, quizCount);
  const pedestals = KEY_DEFS.map((d, i) => {
    const p = new THREE.Group();
    p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.95, 14), toon('#e8eeff')).translateY(0.475));
    p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 14), toon(d.color)).translateY(0.95));
    // 열쇠
    const key = new THREE.Group();
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 7, 16), basicMat(d.color)); key.add(ringM);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.1), basicMat(d.color)); shaft.position.y = -0.42; key.add(shaft);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.09), basicMat(d.color)); tooth1.position.set(0.12, -0.62, 0); key.add(tooth1);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.09), basicMat(d.color)); tooth2.position.set(0.09, -0.42, 0); key.add(tooth2);
    key.position.y = 2.0; p.add(key);
    // 반짝 링
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 26), basicMat(d.color)); glow.rotation.x = Math.PI / 2; glow.position.y = 0.08; p.add(glow);
    const label = makeLabelSprite(`열쇠 ${i + 1}`, { bg: '#ffffff', color: '#22315a', border: d.color, fontSize: 38, scale: 0.64, cap: { maxH: 0.09, maxW: 0.32 } });
    label.position.y = 3.05; p.add(label);
    p.position.set(d.x, 0, d.z);
    group.add(p);
    return { idx: i, x: d.x, z: d.z, group: p, key, glow, label, color: d.color, claimed: false, quiz: i < keyQuizN, busy: false, retryAt: 0 };
  });

  // 플레이어
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  const pos = { x: 0, z: 3.4 };
  let facing = Math.PI;
  player.group.position.set(pos.x, 0, pos.z); player.group.rotation.y = facing;
  group.add(player.group);

  let phase = 'ready'; // ready | explore | escaping | done
  let elapsed = 0;
  let keysGot = 0;
  let wrongCount = 0;
  let doorOpenT = 0;
  let nearPed = null;
  let nearDoor = false;
  let askBusy = false;
  let finishDelay = 0;
  let confetti = null;
  let disposed = false;
  let gate = null;
  let difficulty = getDifficulty('escape');
  let timeLimit = DIFF3.escapeLimit[diffIdx(difficulty)];

  const ui = `
    ${gateHtml({ gameId: 'escape', emoji: '🗝️', title: theme === 'gamcheon' ? '감천 골목 방탈출' : '광화문 문화 탐험', hint: '방 안에 빛나는 <b>열쇠 3개</b>를 찾아 문제를 맞히고, 마지막 문으로 탈출해요! 이동: <b>WASD / 방향키 / 조이스틱</b>', accent: '#7c5cff' })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">⏱ <b id="g-timer">${timeLimit.toFixed(1)}초</b></div>
      <div class="ghud-chip ghud-diff">🎚 <b id="g-diff">${diffBadge(difficulty)}</b></div>
      <div class="ghud-chip">🗝 <b id="g-keys">0 / 3</b></div>
      <div class="ghud-chip">🚪 <b id="g-door">잠김</b></div>
    </div>
    <div class="game-tip notranslate" id="g-tip" translate="no">게임 시작을 누르고 빛나는 <b>열쇠</b>에 다가가면 문제가 나와요! 이동: <b>WASD / 방향키 / 조이스틱</b></div>
    <div class="game-controls-row notranslate" translate="no">
      <button type="button" class="game-big-btn btn-escape" id="g-escape-btn" style="display:none"><span class="gbb-emoji">🗝️</span><span class="gbb-txt" id="g-escape-label">열쇠 얻기<small>문제 풀기</small></span></button>
    </div>`;

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }
  function refreshActionBtn() {
    const btn = document.getElementById('g-escape-btn');
    if (!btn) return;
    if (phase === 'explore' && nearPed && !nearPed.claimed && !askBusy) {
      btn.style.display = '';
      const lbl = document.getElementById('g-escape-label');
      if (lbl) lbl.innerHTML = `열쇠 ${nearPed.idx + 1} 얻기<small>문제 풀기</small>`;
    } else btn.style.display = 'none';
  }

  function bindUI(root) {
    gate = createGate(root, { gameId: 'escape', onStart: (d) => { difficulty = d; setDiffHud(d); timeLimit = DIFF3.escapeLimit[diffIdx(d)]; phase = 'explore'; elapsed = 0; setTip(`⏳ 제한 시간 <b>${timeLimit}초</b>! 빛나는 <b>열쇠</b>에 다가가면 문제가 나와요! 이동: <b>WASD / 방향키 / 조이스틱</b> · <b>E</b> 키로 열쇠 얻기`); } });
    const btn = root.querySelector('#g-escape-btn');
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); if (nearPed) tryPickup(nearPed); });
    const kd = (e) => {
      if (e.code !== 'KeyE' && e.code !== 'Enter') return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (!gate || gate.state !== 'done') return;
      if (nearPed) { e.preventDefault(); unlockAudio(); tryPickup(nearPed); }
    };
    window.addEventListener('keydown', kd);
    root._cleanup = () => { window.removeEventListener('keydown', kd); };
  }

  async function tryPickup(p) {
    if (!gate || gate.state !== 'done') return;
    if (!p || p.claimed || p.busy || askBusy || phase !== 'explore' || ctx.isPaused()) return;
    p.busy = true; askBusy = true;
    refreshActionBtn();
    if (p.quiz) {
      const res = await ctx.askQuiz(1, `열쇠 ${p.idx + 1}을(를) 얻으려면 문제를 맞혀야 해요!`);
      p.busy = false; askBusy = false;
      if (disposed) return;
      if (res && res.correct > 0) claimKey(p);
      else { wrongCount += 1; p.wrongOnce = true; setTip('아쉬워요! 아래 <b>열쇠 얻기</b> 버튼(또는 <b>E</b>)을 눌러 다시 도전하거나 다른 열쇠부터 찾아보세요!'); }
    } else {
      p.busy = false; askBusy = false;
      claimKey(p);
    }
  }

  function claimKey(p) {
    if (p.claimed) return;
    p.claimed = true; keysGot += 1;
    p.key.visible = false; p.label.visible = false;
    p.glow.material = basicMat('#35e07a');
    try { sfx.pickup(); sfx.combo(keysGot); } catch (_) {}
    const c = makeConfetti(scene, p.x, 2.2, p.z, 22);
    setTimeout(() => c.dispose(), 2300);
    if (keysGot >= 3) {
      phase = 'escaping';
      try { sfx.go(); sfx.cheer(); screenShake(0.7); } catch (_) {}
      doorLamp.material = lampMatOpen;
      doorSign.material.map?.dispose?.();
      const ns = makeLabelSprite('🚪 문이 열렸어요! 탈출하세요!', { bg: '#eafff2', color: '#0f8a45', border: '#35e07a', fontSize: 42, scale: 0.95, cap: { maxH: 0.1, maxW: 0.42 } });
      ns.position.set(0, 5.5, HALF - 0.2); group.add(ns); doorSign.visible = false; group.userData.openSign = ns;
      setTip('🎉 열쇠 3개 완성! 이제 <b>출구 문</b>으로 나가면 탈출 성공!');
    } else {
      setTip(`🔑 열쇠 ${keysGot}개 획득! 남은 열쇠 ${3 - keysGot}개를 찾아보세요!`);
    }
    refreshActionBtn();
  }

  async function endEscape() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +elapsed.toFixed(1);
    const extra = Math.max(0, quizCount - keyQuizN);
    let quiz = null;
    if (extra > 0) { await new Promise((r) => setTimeout(r, 400)); quiz = await ctx.askQuiz(extra, '방탈출 성공!'); }
    if (disposed) return;
    const timeScore = Math.max(100, Math.round(1200 - timeSec * 12));
    const penalty = DIFF3.escapeWrong[diffIdx(difficulty)];
    const gameScore = timeScore + keysGot * 100 - wrongCount * penalty;
    ctx.finish({ success: true, gameScore: Math.max(50, gameScore), rank: 1, timeMs: timeSec * 1000, difficulty, detail: { escapeTime: timeSec, keyQuizN, wrongCount, penalty, difficulty }, quiz });
  }

  function timeUp() {
    if (phase === 'done') return;
    phase = 'done';
    try { sfx.fail(); } catch (_) {}
    setTip('⏰ 시간 초과! 다시 도전해 보세요!');
    ctx.finish({ success: false, gameScore: Math.max(0, keysGot * 80), rank: null, timeMs: elapsed * 1000, difficulty, detail: { timeout: true, keysGot, wrongCount, difficulty }, quiz: null });
  }

    updaters.forEach((fn) => { try { fn(dt, t); } catch (_) {} });
  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (doorOpenT < 1 && (phase === 'escaping' || phase === 'done')) { doorOpenT = Math.min(1, doorOpenT + dt * 0.9); door.position.y = doorOpenT * 4.15; }

    let moving = 0;
    if (!paused && (phase === 'explore' || phase === 'escaping') && !askBusy) {
      elapsed += dt;
      if (elapsed >= timeLimit) { elapsed = timeLimit; timeUp(); return; }
      const mv = ctx.getMove ? ctx.getMove() : { mx: 0, mz: 0 };
      let dx = mv.mx || 0; let dz = -(mv.mz || 0);
      const len = Math.hypot(dx, dz);
      if (len > 0.05) {
        dx /= Math.max(1, len); dz /= Math.max(1, len);
        const SPEED = 6.2;
        let nx = pos.x + dx * SPEED * dt;
        let nz = pos.z + dz * SPEED * dt;
        // 벽/문 경계
        nx = Math.max(-BOUND, Math.min(BOUND, nx));
        const doorOpen = phase === 'escaping';
        if (!doorOpen) nz = Math.max(-BOUND, Math.min(5.9, nz));
        else nz = Math.max(-BOUND, Math.min(8.2, nz));
        // 소품 충돌 (원형)
        const colliders = [{ x: -3.9, z: -5.6, r: 2.0 }, { x: 5.2, z: -5.8, r: 1.6 }, { x: 5.4, z: 4.6, r: 1.15 }, ...pedestals.filter((p) => !p.claimed).map((p) => ({ x: p.x, z: p.z, r: 0.8 }))];
        colliders.forEach((c) => {
          const ddx = nx - c.x, ddz = nz - c.z; const dist = Math.hypot(ddx, ddz);
          if (dist < c.r && dist > 0.0001) { nx = c.x + (ddx / dist) * c.r; nz = c.z + (ddz / dist) * c.r; }
        });
        // 문 앞 통로 정렬 (문 통과 시 x를 문 안쪽으로)
        if (doorOpen && nz > 5.9) nx = Math.max(-1.0, Math.min(1.0, nx));
        pos.x = nx; pos.z = nz;
        facing = Math.atan2(dx, dz);
        moving = SPEED * Math.min(1, len);
      } else {
        // 문 쪽 바라보게
      }
      // 열쇠 proximity
      let ped = null; let best = 99;
      pedestals.forEach((p) => { if (p.claimed) return; const d = Math.hypot(pos.x - p.x, pos.z - p.z); if (d < best) { best = d; ped = d < 1.75 ? p : null; } });
      nearPed = ped;
      refreshActionBtn();
      if (ped && !ped.busy && !askBusy && !ped.wrongOnce && elapsed >= ped.retryAt) tryPickup(ped);
      // 탈출 판정
      if (phase === 'escaping' && pos.z >= 7.5) {
        if (!confetti) { confetti = makeConfetti(scene, 0, 2.4, 8.2, 70); try { sfx.finish(); sfx.cheer(); sfx.applause(); screenShake(1.2); } catch (_) {} }
        player.wave();
        finishDelay += dt;
        if (finishDelay > 0.7) endEscape();
      }
    }

    // 아바타
    player.group.position.set(pos.x, 0, pos.z);
    let ry = player.group.rotation.y;
    let diff = facing - ry; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    player.group.rotation.y = ry + diff * Math.min(1, dt * 12);
    player.update(dt, { speed: moving, grounded: true, t });

    // 열쇠/링 애니메이션
    pedestals.forEach((p) => {
      if (p.claimed) return;
      p.key.rotation.y = t * 2.2; p.key.position.y = 2.0 + Math.sin(t * 3 + p.idx) * 0.14;
      p.glow.scale.setScalar(1 + Math.sin(t * 3.4 + p.idx) * 0.08);
    });
    chH.rotation.z = -t * 0.12; chM.rotation.z = -t * 1.1;
    doorLamp.scale.setScalar(1 + Math.sin(t * 4) * 0.08);

    // 카메라 (탐색 중에는 닫힌 문 밖으로 나가지 않게 제한 — 문이 시야를 가리던 문제 수정)
    const escapingNow = phase === 'escaping' || phase === 'done';
    const cx = pos.x * 0.55; const cy = 4.6;
    const cz = Math.min(pos.z + 7.5, escapingNow ? 11.0 : HALF - 0.8);
    camera.position.x += (cx - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (cy - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z += (cz - camera.position.z) * Math.min(1, dt * 4);
    camera.lookAt(pos.x * 0.7, 1.4, pos.z - 2.4);

    const el = (id) => document.getElementById(id);
    if (el('g-timer')) {
      el('g-timer').textContent = tr(`${Math.max(0, timeLimit - elapsed).toFixed(1)}초`);
      el('g-keys').textContent = `${keysGot} / 3`;
      el('g-door').textContent = phase === 'explore' ? tr(`잠김 (열쇠 ${keysGot}/3)`) : tr(phase === 'escaping' ? '열림!' : '탈출!');
    }
  }

  function dispose() {
    disposed = true;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'escape', group, ui, bindUI, update, dispose,
    getProgress() {
      if (phase === 'done') return 1;
      if (phase === 'escaping') return Math.min(1, 0.8 + doorOpenT * 0.2);
      return Math.min(0.8, (keysGot / 3) * 0.8);
    },
    get state() {
      return {
        phase, elapsed: +elapsed.toFixed(2), timeLimit, remaining: +Math.max(0, timeLimit - elapsed).toFixed(2), pos: { x: +pos.x.toFixed(2), z: +pos.z.toFixed(2) }, keysGot, wrongCount, askBusy, difficulty,
        nearPed: nearPed ? nearPed.idx : null, gate: gate ? gate.state : 'none',
        keys: pedestals.map((p) => ({ idx: p.idx, x: p.x, z: p.z, claimed: p.claimed, quiz: p.quiz, wrongOnce: !!p.wrongOnce })),
        doorOpen: phase !== 'explore' && phase !== 'ready', doorOpenT: +doorOpenT.toFixed(2),
      };
    },
  };
}
