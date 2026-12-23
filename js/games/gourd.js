// GAME 04. 박 터뜨리기 — 공을 던져 박을 2번 맞히면 터짐! 2개 터뜨리면 성공 → 공통 퀴즈
import { THREE, toon, basicMat, canvasTex, makeAvatar, makeConfetti, makeLabelSprite } from './common.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { enhanceUlleung } from '../three/landmarks.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate, setDiffHud } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, diffBadge, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';

export function createGourd(ctx) {
  const { scene, camera, quizCount = 3, canvas } = ctx;
  const group = new THREE.Group();
  scene.add(group);
  const updaters = [];
  if (ctx.theme) group.add(makeSky('#39a9ff', '#e3f6ff'));
  if (ctx.theme === 'ulleung' || ctx.theme === 'jeju') enhanceUlleung(group, updaters, { length: 34 });

  // 바닥
  const tex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#ffe08a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = ['#ffd166', '#ffe9b0', '#ffc9df', '#c9e8ff'][i % 4] + '99'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 16, 0, Math.PI * 2); c.fill(); }
  }, { repeat: [3, 3] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshToonMaterial({ map: tex, gradientMap: toon('#fff').gradientMap }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  // 축제 장식: 현수막 기둥 + 깃발 줄
  [-5.6, 5.6].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.4, 8), toon('#ffffff')); p.position.set(x, 3.2, -7.4); p.castShadow = true; group.add(p);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), toon('#ff5fa2')); ball.position.set(x, 6.5, -7.4); group.add(ball);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.32, 0.32), toon('#c98a54')); beam.position.set(0, 6.0, -7.4); beam.castShadow = true; group.add(beam);
  const flagCols = ['#ff5fa2', '#ffd23c', '#4f9dff', '#3ecfa0', '#ff8a5b'];
  for (let i = 0; i < 13; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), toon(flagCols[i % 5]));
    f.position.set(-5.4 + i * 0.9, 5.55, -7.4); f.rotation.x = Math.PI; group.add(f);
  }
  const sign = makeLabelSprite('🎈 박 터뜨리기 부스', { bg: '#ffffff', color: '#c8322a', border: '#ff9a2b', fontSize: 50, scale: 1.2, cap: { maxH: 0.11, maxW: 0.42 } });
  sign.position.set(0, 5.2, -7.9); group.add(sign);

  // 플레이어 아바타
  const player = makeAvatar(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나');
  player.group.position.set(0, 0, 4.9); player.group.rotation.y = Math.PI;
  group.add(player.group);

  // 박 5개 (줄에 매달려 살랑살랑)
  const GOURD_DEFS = [
    { x: -3.2, y: 2.5, z: -4.8, color: '#ff9a2b' },
    { x: 0, y: 3.3, z: -5.8, color: '#ff7a3c' },
    { x: 3.2, y: 2.5, z: -4.8, color: '#ffd23c' },
    { x: -1.6, y: 4.0, z: -7.0, color: '#ffa62b' },
    { x: 1.6, y: 4.0, z: -7.0, color: '#ff7a3c' },
  ];
  const gourds = GOURD_DEFS.map((d, idx) => {
    const g = new THREE.Group();
    const ropeLen = 6.0 - d.y - 0.5;
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, ropeLen, 5), toon('#8a5a2c')); rope.position.y = 0.55 + ropeLen / 2; g.add(rope);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.32, 7), toon('#7a9a3a')); stem.position.y = 0.62; g.add(stem);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), toon(d.color));
    body.scale.set(1, 1.12, 1); body.castShadow = true; g.add(body);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 5, 16), toon('#fff0c9')); band.rotation.x = Math.PI / 2; band.position.y = -0.1; g.add(band);
    // 금이 간 표시 (첫 타격 후 보임)
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.08), toon('#7a3b1e')); crack.position.set(0.1, 0.05, 0.58); crack.rotation.z = 0.32; crack.visible = false; g.add(crack);
    g.position.set(d.x, d.y, d.z);
    g.traverse((m) => { if (m.isMesh) { m.userData.gourdIdx = idx; } });
    g.userData.gourdIdx = idx;
    group.add(g);
    return { idx, group: g, body, crack, rope, base: d, pos: new THREE.Vector3(d.x, d.y, d.z), hits: 0, hp: 2, broken: false, shake: 0, phase: idx * 1.3 };
  });
  // 조준 링
  const aimRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.06, 6, 26), basicMat('#4f9dff'));
  group.add(aimRing);

  // 공
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 9), toon('#4f9dff'));
  ball.castShadow = true; ball.visible = false; group.add(ball);
  const ballStar = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), toon('#ffffff')); ball.add(ballStar);

  let phase = 'ready'; // ready | aim | flying | success | fail | done
  let elapsed = 0;
  let ballsLeft = 10;
  let brokenCount = 0;
  let hitCount = 0;
  let score = 0;
  let aimIdx = 1;
  let flight = null;
  let delay = 0;
  let confetti = null;
  let disposed = false;
  let gate = null;
  let difficulty = getDifficulty('gourd');
  const raycaster = new THREE.Raycaster();
  const tmpV = new THREE.Vector2();

  function nextTarget() {
    for (let k = 0; k < gourds.length; k++) {
      const i = (aimIdx + k) % gourds.length;
      if (!gourds[i].broken) { aimIdx = i; return i; }
    }
    return -1;
  }

  function throwAt(idx) {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'aim' || ctx.isPaused()) return;
    if (idx == null || idx < 0 || gourds[idx].broken) idx = nextTarget();
    if (idx < 0) return;
    aimIdx = idx;
    const g = gourds[idx];
    ballsLeft -= 1;
    phase = 'flying';
    flight = {
      idx, t: 0, dur: 0.62,
      from: new THREE.Vector3(0.55, 1.7, 4.55),
      to: new THREE.Vector3(g.group.position.x, g.group.position.y, g.group.position.z + 0.45),
    };
    ball.visible = true; ball.position.copy(flight.from);
    try { sfx.tap(); } catch (_) {}
  }

  function applyHit(g) {
    if (!g || g.broken) return;
    hitCount += 1;
    g.hits += 1;
    g.shake = 0.45;
    if (g.hits >= g.hp) {
      g.broken = true;
      brokenCount += 1;
      score += 150;
      g.group.visible = false;
      try { sfx.smash(); sfx.combo(hitCount); screenShake(1.2); } catch (_) {}
      const c = makeConfetti(scene, g.group.position.x, g.group.position.y, g.group.position.z, 26);
      setTimeout(() => c.dispose(), 2400);
      if (brokenCount >= 2 && phase !== 'success' && phase !== 'done') {
        phase = 'success'; delay = 0.75;
        confetti = makeConfetti(scene, 0, 3.4, -2, 70);
        player.wave();
        try { sfx.finish(); sfx.cheer(); sfx.applause(); screenShake(1.5); } catch (_) {}
        setTip('🎉 성공! 박을 터뜨렸어요! 문제가 나와요!');
      }
    } else {
      g.crack.visible = true;
      score += 20;
      try { sfx.hit(); sfx.combo(hitCount); screenShake(0.5); } catch (_) {}
      setTip('💥 맞았어요! 한 번 더 맞히면 박이 터져요!');
      // 살짝 기울
      g.body.rotation.z = 0.25;
    }
    if (phase === 'flying') phase = 'aim';
    if (ballsLeft <= 0 && brokenCount < 2 && phase === 'aim') {
      phase = 'fail'; delay = 0.6;
      setTip('아쉬워요! 공을 다 썼어요. 다시 도전해요!');
    }
  }

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }

  function onPointerDown(e) {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'aim' || ctx.isPaused()) return;
    const rect = canvas.getBoundingClientRect();
    tmpV.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    tmpV.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(tmpV, camera);
    const hits = raycaster.intersectObjects(group.children.filter((o) => o.isGroup && o.userData.gourdIdx !== undefined), true);
    if (hits.length) {
      let o = hits[0].object;
      while (o && o.userData.gourdIdx === undefined) o = o.parent;
      if (o && !gourds[o.userData.gourdIdx].broken) { throwAt(o.userData.gourdIdx); return; }
    }
    throwAt(null); // 빈 곳을 눌러도 가운데 박을 향해 던져요
  }

  const ui = `
    ${gateHtml({ gameId: 'gourd', emoji: '🎈', title: '박 터뜨리기', hint: '박을 클릭하거나 <b>공 던지기!</b> 버튼을 눌러 공을 던져요. 박을 2번 맞히면 펑!', accent: '#ff5fa2' })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">🎈 공 <b id="g-balls">10개</b></div>
      <div class="ghud-chip ghud-diff">🎚 <b id="g-diff">${diffBadge(difficulty)}</b></div>
      <div class="ghud-chip">🎯 터뜨린 박 <b id="g-broken">0 / 2</b></div>
      <div class="ghud-chip">⭐ <b id="g-score">0점</b></div>
    </div>
    <div class="game-tip notranslate" id="g-tip" translate="no">게임 시작을 누르면 박이 반짝반짝! 박을 누르거나 <b>공 던지기</b>를 누르세요!</div>
    <div class="game-controls-row notranslate" translate="no">
      <button type="button" class="game-big-btn btn-throw" id="g-throw-btn"><span class="gbb-emoji">🎈</span><span class="gbb-txt">공 던지기!<small>박 클릭 · 스페이스 / ↑</small></span></button>
    </div>`;

  function bindUI(root) {
    gate = createGate(root, { gameId: 'gourd', onStart: (d) => { difficulty = d; setDiffHud(d); ballsLeft = DIFF3.gourdBalls[diffIdx(d)]; phase = 'aim'; elapsed = 0; setTip(`박을 <b>누르거나</b> <b>공 던지기</b> 버튼을 누르면 공이 날아가요! 공 ${ballsLeft}개 안에 박을 2번 맞히면 펑!`); } });
    const btn = root.querySelector('#g-throw-btn');
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); throwAt(null); });
    canvas.addEventListener('pointerdown', onPointerDown);
    const THROW_KEYS = ['Space', 'ArrowUp', 'KeyW', 'Enter'];
    const kd = (e) => {
      if (!THROW_KEYS.includes(e.code)) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (gate.state !== 'done') return;
      e.preventDefault();
      if (e.repeat) return;
      unlockAudio(); throwAt(null);
    };
    window.addEventListener('keydown', kd);
    root._cleanup = () => { window.removeEventListener('keydown', kd); canvas.removeEventListener('pointerdown', onPointerDown); };
  }

  async function endSuccess() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +elapsed.toFixed(1);
    const bonus = ballsLeft * 25;
    const gameScore = score + bonus;
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, '박 터뜨리기 성공!') : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore, rank: 1, timeMs: timeSec * 1000, difficulty, detail: { broken: brokenCount, hits: hitCount, ballsLeft, bonus, difficulty }, quiz });
  }
  function endFail() {
    if (phase === 'done') return;
    phase = 'done';
    try { sfx.fail(); } catch (_) {}
    ctx.finish({ success: false, gameScore: score, rank: null, timeMs: elapsed * 1000, difficulty, detail: { broken: brokenCount, hits: hitCount, ballsLeft: 0, difficulty }, quiz: null });
  }

    updaters.forEach((fn) => { try { fn(dt, t); } catch (_) {} });
  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && phase !== 'ready') elapsed += dt;

    // 박 흔들림 (어려울수록 더 빠르게 흔들려요)
    const swayFreq = [1.5, 1.8, 2.3][diffIdx(difficulty)];
    gourds.forEach((g) => {
      if (g.broken) return;
      const sway = Math.sin(t * swayFreq + g.phase) * 0.12;
      g.group.position.x = g.base.x + sway * 0.4;
      g.group.rotation.z = sway * 0.5;
      if (g.shake > 0 && !paused) {
        g.shake -= dt;
        g.group.position.x = g.base.x + Math.sin(t * 55) * 0.16;
        g.group.rotation.z = Math.sin(t * 47) * 0.35;
        if (g.shake <= 0) g.group.position.x = g.base.x;
      }
      if (!g.broken) g.group.visible = true;
    });

    // 조준 링
    const ti = nextTarget();
    if (ti >= 0 && phase !== 'done' && phase !== 'ready') {
      const g = gourds[ti];
      aimRing.visible = true;
      aimRing.position.set(g.group.position.x, g.group.position.y, g.group.position.z + 0.5);
      aimRing.lookAt(camera.position);
      aimRing.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
      aimRing.rotation.z += dt * 1.4;
    } else aimRing.visible = false;

    // 공 비행
    if (flight && !paused) {
      flight.t += dt / flight.dur;
      const k = Math.min(1, flight.t);
      ball.position.lerpVectors(flight.from, flight.to, k);
      ball.position.y += Math.sin(Math.PI * k) * 1.9;
      ball.rotation.x += dt * 9; ball.rotation.z += dt * 7;
      if (flight.t >= 1) {
        const g = gourds[flight.idx];
        ball.visible = false;
        flight = null;
        if (g && !g.broken) applyHit(g); else if (phase === 'flying') phase = 'aim';
      }
    }

    // 성공/실패 딜레이 후 퀴즈/종료
    if (!paused && (phase === 'success' || phase === 'fail')) {
      delay -= dt;
      if (delay <= 0) { if (phase === 'success') endSuccess(); else endFail(); }
    }

    // 플레이어 대기 모션
    player.update(dt, { speed: 0, grounded: true, t });

    // 카메라 고정 (살짝 흔들)
    camera.position.set(Math.sin(t * 0.5) * 0.25, 3.25, 8.4);
    camera.lookAt(0, 2.7, -4.2);

    const el = (id) => document.getElementById(id);
    if (el('g-balls')) {
      el('g-balls').textContent = tr(`${Math.max(0, ballsLeft)}개`);
      el('g-broken').textContent = `${brokenCount} / 2`;
      el('g-score').textContent = tr(`${score}점`);
    }
  }

  function dispose() {
    disposed = true;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'gourd', group, ui, bindUI, update, dispose,
    throwAt,
    getProgress() { return Math.min(1, Math.max(0, brokenCount / 2)); },
    get state() {
      return {
        phase, ballsLeft, brokenCount, hitCount, score, elapsed: +elapsed.toFixed(1), aimIdx: nextTarget(), difficulty,
        gourds: gourds.map((g) => ({ x: g.base.x, y: g.base.y, z: g.base.z, hits: g.hits, broken: g.broken })),
        flying: !!flight, gate: gate ? gate.state : 'none',
      };
    },
  };
}
