// GAME 02. 장애물 달리기 — 달리며 허들 점프 + 허들마다 공통 퀴즈 통과 (정답이면 허들 사라짐)
import { THREE, toon, makeAvatar, randomAvatarConfig, buildTrack, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { enhanceOlle } from '../three/landmarks.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate, setDiffHud } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, diffBadge, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';

export function createHurdle(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const LENGTH = 64;
  const LANES = [-2.55, -0.85, 0.85, 2.55];
  const PLAYER_LANE = 2;
  const HURDLE_Z = [-11, -22, -33, -44, -55];
  const quizGateIdx = quizCount >= 3 ? [0, 2, 4] : quizCount === 2 ? [0, 2] : quizCount === 1 ? [0] : [];

  const group = new THREE.Group();
  scene.add(group);
  const updaters = [];
  if (ctx.theme) group.add(makeSky('#5cc2ff', '#f3fbff'));
  if (ctx.theme === 'olle') enhanceOlle(group, updaters, { length: LENGTH });
  const track = buildTrack({ length: LENGTH, width: 13, startZ: 0 });
  group.add(track.group);

  // 허들 설치
  const hurdles = HURDLE_Z.map((z, idx) => {
    const h = new THREE.Group();
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.25, 6), toon('#ffffff')); post1.position.set(-1.25, 0.62, 0);
    const post2 = post1.clone(); post2.position.x = 1.25;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.32, 0.12), toon('#ffa62b')); bar.position.y = 1.12;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 0.13), toon('#ffffff')); bar2.position.y = 0.92;
    const foot1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.7), toon('#9aa7c2')); foot1.position.set(-1.25, 0.04, 0);
    const foot2 = foot1.clone(); foot2.position.x = 1.25;
    h.add(post1, post2, bar, bar2, foot1, foot2);
    h.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    h.position.set(0, 0, z);
    group.add(h);
    return { idx, z, group: h, passed: false, quiz: quizGateIdx.includes(idx), quizDone: false, quizBusy: false, hit: false, ask: false };
  });

  // 주자들
  const rivalNames = ['민준', '서연', '지우'];
  let rn = 0;
  const runners = [];
  for (let i = 0; i < 4; i++) {
    const isPlayer = i === PLAYER_LANE;
    const rName = isPlayer ? (ctx.avatarName || '나') : rivalNames[rn++];
    const cfg = isPlayer ? (ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }) : randomAvatarConfig(i * 2 + 1);
    const av = makeAvatar(cfg, rName);
    av.group.position.set(LANES[i], 0, 0);
    av.group.rotation.y = Math.PI;
    group.add(av.group);
    runners.push({ i, isPlayer, x: LANES[i], z: 0, y: 0, vy: 0, speed: isPlayer ? 0 : 6.2 + i * 0.3, cruise: isPlayer ? 6.55 : 6.15 + i * 0.32, finished: false, finishTime: 0, avatar: av, stun: 0, lane: i });
  }
  const player = runners[PLAYER_LANE];
  const rivals = runners.filter((r) => !r.isPlayer);

  let phase = 'ready'; // ready | running | finishing | done
  let elapsed = 0;
  let finishDelay = 0;
  let correctBoost = 0;
  let hitCount = 0;
  let awaiting = false;
  let finalRank = 0;
  let confetti = null;
  let disposed = false;
  let gate = null;
  let tipTimer = 0;
  let difficulty = getDifficulty('hurdle');
  let correctCombo = 0;

  function jump() {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'running' || awaiting || ctx.isPaused()) return;
    if (player.y <= 0.001) { player.vy = 8.4; player.y = 0.02; try { sfx.jump(); } catch (_) {} }
  }

  const ui = `
    ${gateHtml({ gameId: 'hurdle', emoji: '🚧', title: '장애물 달리기', hint: '다가오는 허들을 <b>점프!</b> 로 넘고, 허들 앞 문제를 맞혀서 허들을 사라지게 해요!', accent: '#ffa62b' })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">⏱ <b id="g-timer">0.0초</b></div>
      <div class="ghud-chip">🏅 <b id="g-rank">1위</b></div>
      <div class="ghud-chip ghud-diff">🎚 <b id="g-diff">${diffBadge(difficulty)}</b></div>
      <div class="ghud-chip">🚧 <b id="g-hurdles">0 / 5</b></div>
    </div>
    <div class="game-progress notranslate" translate="no"><div class="game-progress-fill" id="g-progress-fill"></div><span id="g-dist">0m / 64m</span></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">다가오는 허들 앞에서 <b>점프!</b> 문제가 나오면 맞혀서 통과!</div>
    <div class="game-controls-row notranslate" translate="no">
      <button type="button" class="game-big-btn btn-jump" id="g-jump-btn"><span class="gbb-emoji">🦘</span><span class="gbb-txt">점프!<small>스페이스 / ↑ / 버튼</small></span></button>
    </div>`;

  function bindUI(root) {
    gate = createGate(root, { gameId: 'hurdle', onStart: (d) => { difficulty = d; setDiffHud(d); phase = 'running'; elapsed = 0; flashTip('출발! 허들 앞에서 <b>점프!</b> 문제가 나오면 맞혀서 통과!'); } });
    const btn = root.querySelector('#g-jump-btn');
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); jump(); });
    const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
    const onKey = (e) => {
      if (!JUMP_KEYS.includes(e.code)) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (gate.state !== 'done') return;
      e.preventDefault();
      if (e.repeat) return;
      unlockAudio(); jump();
    };
    window.addEventListener('keydown', onKey);
    root._cleanup = () => window.removeEventListener('keydown', onKey);
  }

  function projectedTime(r) {
    if (r.finished) return r.finishTime;
    const remain = r.z + LENGTH;
    return elapsed + Math.max(0, remain) / Math.max(4, r.speed || 6);
  }
  function computeRank() {
    const myT = projectedTime(player);
    return 1 + rivals.filter((r) => projectedTime(r) < myT).length;
  }

  async function triggerQuiz(h) {
    if (h.quizBusy || h.quizDone) return;
    h.quizBusy = true; awaiting = true;
    const res = await ctx.askQuiz(1, '허들 앞에서 문제를 맞히면 허들이 사라져요!');
    h.quizBusy = false; awaiting = false;
    if (disposed) return;
    h.quizDone = true;
    if (res && res.correct > 0) {
      h.passed = true;
      correctBoost = Math.min(3.4, correctBoost + 1.1);
      player.speed = Math.min(10.5, player.speed + 1.6);
      correctCombo += 1;
      flashTip('정답! 허들이 사라졌어요 ✨');
      try { sfx.pickup(); sfx.combo(correctCombo + 1); screenShake(0.5); } catch (_) {}
    } else {
      flashTip('아쉬워요! 이 허들은 점프로 넘어야 해요 🦘');
      player.cruise = Math.max(5.0, player.cruise - 0.4);
    }
  }
  function flashTip(msg) {
    const el = document.getElementById('g-tip');
    if (!el) return;
    el.innerHTML = msg; el.classList.add('hot'); tipTimer = 2.4;
  }

  function finishRace() {
    if (phase !== 'running') return;
    phase = 'finishing'; finishDelay = 0;
    player.finished = true; player.finishTime = elapsed;
    rivals.forEach((r) => { if (!r.finished) r.finishTime = projectedTime(r); });
    finalRank = 1 + rivals.filter((r) => r.finishTime < player.finishTime).length;
    confetti = makeConfetti(scene, player.x, 2.6, player.z, 40);
    player.avatar.wave();
    try { sfx.finish(); sfx.cheer(); if (finalRank === 1) sfx.applause(); screenShake(finalRank === 1 ? 1.1 : 0.6); } catch (_) {}
    flashTip(finalRank === 1 ? '🥇 1위로 결승선 통과! 문제가 곧 시작돼요!' : '🏁 결승선 통과! 문제가 곧 시작돼요!');
  }

  async function endGame() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +player.finishTime.toFixed(2);
    const extra = Math.max(0, quizCount - quizGateIdx.length);
    let quiz = null;
    if (extra > 0) quiz = await ctx.askQuiz(extra, '결승선 통과!');
    if (disposed) return;
    const base = [1000, 720, 480, 260][finalRank - 1] || 200;
    const timeBonus = Math.max(0, Math.round(260 - timeSec * 9));
    const cleanBonus = hitCount === 0 ? 150 : 0;
    ctx.finish({ success: true, gameScore: base + timeBonus + cleanBonus, rank: finalRank, timeMs: timeSec * 1000, difficulty, detail: { timeSec, rank: finalRank, hitCount, cleanBonus, difficulty }, quiz });
  }

    updaters.forEach((fn) => { try { fn(dt, t); } catch (_) {} });
  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) { const el = document.getElementById('g-tip'); if (el) { el.classList.remove('hot'); el.textContent = '다가오는 허들 앞에서 점프! 문제가 나오면 맞혀서 통과!'; } } }

    if (!paused && phase === 'running') {
      elapsed += dt;
      // 플레이어 달리기
      if (!awaiting) {
        const target = player.cruise + correctBoost;
        player.speed += (target - player.speed) * Math.min(1, dt * 3.2);
        player.z -= player.speed * dt;
      } else {
        player.speed *= Math.max(0, 1 - dt * 8);
      }
      // 점프 물리
      if (player.y > 0 || player.vy > 0) {
        const wasAir = player.y > 0;
        player.vy -= 18 * dt;
        player.y += player.vy * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; if (wasAir) { try { sfx.land(); } catch (_) {} } }
      }
      // 허들 충돌/퀴즈 판정
      hurdles.forEach((h) => {
        if (h.passed) return;
        const dz = player.z - h.z; // 아직 허들 앞이면 양수
        if (!h.ask && dz <= 2.4 && dz > -0.6) {
          h.ask = true;
          if (h.quiz && !h.quizDone) triggerQuiz(h);
        }
        if (!h.hit && !h.passed && Math.abs(dz) < 0.55 && player.y < 1.0) {
          h.hit = true; hitCount += 1;
          const di = diffIdx(difficulty);
          player.speed = Math.min(player.speed, DIFF3.hurdleCap[di]);
          player.cruise = Math.max(4.2, player.cruise - DIFF3.hurdleHit[di]);
          flashTip('앗! 허들에 걸렸어요! 💥 다시 달려요!');
          try { sfx.hit(); screenShake(0.6); } catch (_) {}
        }
      });
      if (player.z <= -LENGTH) { player.z = -LENGTH; finishRace(); }

      // 라이벌 (자동)
      rivals.forEach((r) => {
        if (r.finished) return;
        if (r.stun > 0) { r.stun -= dt; return; }
        let sp = r.cruise * DIFF3.rival[diffIdx(difficulty)] + Math.sin(elapsed * 2 + r.i) * 0.25;
        const diff = player.z - r.z;
        if (diff > 7) sp *= 1.05; else if (diff < -7) sp *= 0.95;
        r.speed += (sp - r.speed) * Math.min(1, dt * 3);
        r.z -= r.speed * dt;
        // 라이벌 허들: 가끔 걸림
        if (!r.hurdleHit) r.hurdleHit = {};
        hurdles.forEach((h) => {
          if (r.hurdleHit[h.idx]) return;
          if (Math.abs(r.z - h.z) < 0.5) {
            r.hurdleHit[h.idx] = true;
            if ((r.i + h.idx) % 3 === 0) r.stun = 0.55; // 가끔 허들에 걸림
          }
        });
        if (r.z <= -LENGTH) { r.z = -LENGTH; r.finished = true; r.finishTime = elapsed; }
      });
    }
    if (!paused && phase === 'finishing') {
      finishDelay += dt;
      player.speed *= Math.max(0, 1 - dt * 4);
      player.z = Math.max(-LENGTH, player.z - player.speed * dt);
      if (finishDelay > 0.9) endGame();
    }

    // 허들 애니메이션 (맞힌 허들은 땅으로 스르륵)
    hurdles.forEach((h) => {
      const targetY = h.passed ? -1.6 : 0;
      h.group.position.y += (targetY - h.group.position.y) * Math.min(1, dt * 5);
      h.group.visible = h.group.position.y > -1.5;
    });
    runners.forEach((r) => {
      r.avatar.group.position.set(r.x, r.y, r.z);
      r.avatar.update(dt, { speed: r.isPlayer && (awaiting || phase === 'ready') ? 0 : r.speed, grounded: r.y <= 0.001, t });
    });

    const camZ = player.z + 8.8;
    camera.position.x += (player.x * 0.35 - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (5.4 - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(player.x * 0.5, 1.6, player.z - 7);

    const el = (id) => document.getElementById(id);
    if (el('g-timer')) {
      el('g-timer').textContent = tr(`${(phase === 'running' ? elapsed : player.finishTime).toFixed(1)}초`);
      const dist = Math.min(LENGTH, Math.round(-player.z));
      el('g-dist').textContent = `${dist}m / ${LENGTH}m`;
      el('g-progress-fill').style.width = `${Math.min(100, (dist / LENGTH) * 100)}%`;
      const cleared = hurdles.filter((h) => h.passed || h.hit || (h.ask && player.z < h.z - 0.8)).length;
      el('g-hurdles').textContent = `${cleared} / ${hurdles.length}`;
      const rank = phase === 'running' ? computeRank() : finalRank || computeRank();
      el('g-rank').textContent = tr(`${rank}위 / 4명`);
    }
  }

  function dispose() {
    disposed = true;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'hurdle', group, ui, bindUI, update, dispose,
    jump,
    getProgress() { return Math.min(1, Math.max(0, -player.z / LENGTH)); },
    get state() {
      let next = null;
      for (const h of hurdles) { if (!h.passed && player.z > h.z - 0.6) { next = { idx: h.idx, z: h.z, dist: +(player.z - h.z).toFixed(2), quiz: h.quiz, quizDone: h.quizDone, passed: h.passed, hit: h.hit }; break; } }
      return {
        phase, elapsed: +elapsed.toFixed(2), playerZ: +player.z.toFixed(2), y: +player.y.toFixed(2), speed: +player.speed.toFixed(2),
        awaiting, correctBoost: +correctBoost.toFixed(1), hitCount, rank: phase === 'running' ? computeRank() : finalRank, finalRank, difficulty,
        gate: gate ? gate.state : 'none',
        hurdles: hurdles.map((h) => ({ z: h.z, quiz: h.quiz, quizDone: h.quizDone, passed: h.passed, hit: h.hit })),
        next,
      };
    },
  };
}
