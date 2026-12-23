// GAME 03. 계주 달리기 — 1번 주자(나)가 45m 달려 바통 구간에서 퀴즈 → 2번 주자에게 바통 전달 → 팀 승부
import { THREE, toon, makeAvatar, randomAvatarConfig, buildTrack, makeConfetti, makeLabelSprite } from './common.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { enhanceUlleung } from '../three/landmarks.js?v=20261223-admin-broadcast1';
import { t as tr, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate, setDiffHud } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, diffBadge, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';

export function createRelay(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const LEG = 45;
  const LENGTH = LEG * 2;
  const LANE_A = -1.75; // 우리 팀
  const LANE_B = 1.75;  // 라이벌 팀

  const group = new THREE.Group();
  scene.add(group);
  const updaters = [];
  if (ctx.theme) group.add(makeSky('#39a9ff', '#e3f6ff'));
  if (ctx.theme === 'ulleung') enhanceUlleung(group, updaters, { length: LENGTH });
  const track = buildTrack({ length: LENGTH, width: 13, startZ: 0 });
  group.add(track.group);

  // 바통 교환 구간 표시
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 3.2), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.55 }));
  zone.rotation.x = -Math.PI / 2; zone.position.set(0, 0.03, -LEG); group.add(zone);
  const zoneSign = makeLabelSprite('🤝 바통 전달 구간', { bg: '#fff8d6', color: '#8a5a00', border: '#ffb400', fontSize: 44, scale: 1.0, cap: { maxH: 0.1, maxW: 0.42 } });
  zoneSign.position.set(-3.4, 3.0, -LEG); group.add(zoneSign);
  const zonePost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), toon('#ffb400')); zonePost.position.set(-2.4, 1.3, -LEG); group.add(zonePost);

  const mkBaton = () => {
    const b = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 8), toon('#ffd23c')); rod.rotation.z = Math.PI / 2;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 8), toon('#4f9dff')); band.rotation.z = Math.PI / 2;
    b.add(rod, band); b.position.set(0.42, 1.02, 0.18); return b;
  };

  function mkRunner(cfg, name, x, z, ry) {
    const av = makeAvatar(cfg, name);
    av.group.position.set(x, 0, z); av.group.rotation.y = ry;
    group.add(av.group);
    return { avatar: av, x, z, speed: 0, finished: false, finishTime: 0, pulse: 0 };
  }
  // 우리 팀: 1번(나) → 2번(팀원)
  const player = mkRunner(ctx.avatarConfig || { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: '#ffd9b3' }, ctx.avatarName || '나', LANE_A, 0, Math.PI);
  const mate = mkRunner({ color: '#4f9dff', hair: 'spiky', outfit: 'hoodie', skin: '#ffd9b3' }, '2번 주자', LANE_A - 0.9, -LEG, Math.PI);
  // 라이벌 팀
  const rival1 = mkRunner(randomAvatarConfig(3), '라이벌 1번', LANE_B, 0, Math.PI);
  const rival2 = mkRunner(randomAvatarConfig(5), '라이벌 2번', LANE_B + 0.9, -LEG, Math.PI);
  const baton = mkBaton(); player.avatar.group.add(baton);
  const rivalBaton = mkBaton(); rival1.avatar.group.add(rivalBaton);

  let phase = 'ready'; // ready | leg1 | exchange | leg2 | finishing | done
  let elapsed = 0;
  let legStart = 0;
  let energy = 0;
  let holding = false; let holdTimer = 0;
  let awaiting = false;
  let exchangeCorrect = false;
  let mateDelay = 0;
  let rivalLeg2Started = false;
  let finishDelay = 0;
  let teamRank = 1;
  let confetti = null;
  let disposed = false;
  let gate = null;
  let difficulty = getDifficulty('relay');
  let tapCombo = 0;

  function tap() {
    if (!gate || gate.state !== 'done') return;
    if (phase !== 'leg1' || awaiting || ctx.isPaused()) return;
    energy = Math.min(1, energy + 0.22);
    player.speed = Math.min(13, player.speed + 1.05);
    player.z = Math.max(-LEG, player.z - 0.12);
    player.pulse = 1;
    tapCombo += 1;
    if (tapCombo % 8 === 0) { try { sfx.combo(tapCombo / 8); } catch (_) {} }
    try { sfx.tap(); } catch (_) {}
  }

  const ui = `
    ${gateHtml({ gameId: 'relay', emoji: '🏅', title: '계주 달리기', hint: '1번 주자로 달려 바통 구간에서 문제를 맞히고, 2번 주자에게 바통을 넘겨요!', accent: '#4f9dff' })}
    <div class="game-top-hud notranslate" translate="no">
      <div class="ghud-chip">⏱ <b id="g-timer">0.0초</b></div>
      <div class="ghud-chip">🏅 <b id="g-rank">1위 / 2팀</b></div>
      <div class="ghud-chip ghud-diff">🎚 <b id="g-diff">${diffBadge(difficulty)}</b></div>
      <div class="ghud-chip">🔄 <b id="g-leg">1번 주자</b></div>
    </div>
    <div class="game-progress notranslate" translate="no"><div class="game-progress-fill" id="g-progress-fill"></div><span id="g-dist">0m / 90m</span></div>
    <div class="game-tip notranslate" id="g-tip" translate="no">게임 시작을 누르고 <b>달려요!</b> 버튼을 연타해요!</div>
    <div class="game-controls-row notranslate" translate="no">
      <button type="button" class="game-big-btn btn-run" id="g-run-btn"><span class="gbb-emoji">🏃</span><span class="gbb-txt">달려요!<small>누르거나 빠르게 연타 · 스페이스 / ↑ / →</small></span></button>
    </div>`;

  function bindUI(root) {
    gate = createGate(root, { gameId: 'relay', onStart: (d) => { difficulty = d; setDiffHud(d); phase = 'leg1'; elapsed = 0; setTip('1번 주자 출발! <b>달려요!</b> 버튼을 연타해 바통 구간까지 달려요!'); } });
    const btn = root.querySelector('#g-run-btn');
    const down = (e) => { e.preventDefault(); unlockAudio(); holding = true; holdTimer = 0; tap(); };
    const up = () => { holding = false; };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    const RUN_KEYS = ['Space', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'];
    const kd = (e) => {
      if (!RUN_KEYS.includes(e.code)) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (gate.state !== 'done') return;
      e.preventDefault();
      if (e.repeat) return;
      unlockAudio();
      holding = true; holdTimer = 0; tap();
    };
    const ku = (e) => { if (RUN_KEYS.includes(e.code)) holding = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    root._cleanup = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }

  async function doExchange() {
    phase = 'exchange';
    awaiting = true;
    player.z = -LEG;
    player.speed = 0;
    setTip('🤝 바통 전달 구간! 문제를 맞히면 바통이 넘어가요!');
    const res = await ctx.askQuiz(1, '바통을 넘기려면 문제를 맞혀야 해요!');
    exchangeCorrect = !!(res && res.correct > 0);
    awaiting = false;
    if (disposed) return;
    // 바통 전달
    player.avatar.group.remove(baton);
    mate.avatar.group.add(baton);
    phase = 'leg2';
    legStart = elapsed;
    mateDelay = exchangeCorrect ? 0.35 : 1.8;
    mate.z = -LEG; mate.speed = 0;
    mate.cruise = exchangeCorrect ? 9.0 : 7.9;
    setTip(exchangeCorrect ? '🎉 정답! 바통을 받아 2번 주자가 힘차게 달려요!' : '아쉬워요! 2번 주자가 다시 힘내서 달려요!');
    try { if (exchangeCorrect) { sfx.correct(); sfx.cheer(); screenShake(0.7); } else { sfx.wrong(); } } catch (_) {}
  }

  function projectedTeamFinish(run, curZ, curSpeed) {
    if (run.finished) return run.finishTime;
    const remain = curZ + LENGTH;
    return elapsed + Math.max(0, remain) / Math.max(4, curSpeed || 7);
  }

  function computeRank() {
    // 우리 팀 완주 예상 시간 vs 라이벌 팀 완주 예상 시간
    const rm = DIFF3.rival[diffIdx(difficulty)];
    let ours, theirs;
    if (phase === 'leg1' || phase === 'exchange' || phase === 'ready') {
      const pTime = elapsed + Math.max(0, player.z + LEG) / Math.max(4, player.speed || 6);
      ours = pTime + LEG / 8.6;
      const r1Time = rival1.finished ? rival1.finishTime : elapsed + Math.max(0, rival1.z + LEG) / Math.max(4, rival1.speed || 7.2 * rm);
      theirs = r1Time + LEG / (7.8 * rm);
    } else {
      ours = mate.finished ? mate.finishTime : elapsed + Math.max(0, mate.z + LENGTH) / Math.max(4, mate.speed || 8);
      const r1Time = rival1.finished ? rival1.finishTime : elapsed + Math.max(0, rival1.z + LEG) / Math.max(4, rival1.speed || 7.2 * rm);
      const r2Time = rival2.finished ? rival2.finishTime : (rivalLeg2Started ? elapsed + Math.max(0, rival2.z + LENGTH) / Math.max(4, rival2.speed || 7.6 * rm) : r1Time + LEG / (7.6 * rm));
      theirs = r2Time;
    }
    return ours <= theirs ? 1 : 2;
  }

  function finishRace() {
    if (phase === 'finishing' || phase === 'done') return;
    phase = 'finishing'; finishDelay = 0;
    mate.finished = true; mate.finishTime = elapsed;
    // 라이벌 완주 시간 확정
    if (!rival1.finished) rival1.finishTime = elapsed + Math.max(0, rival1.z + LEG) / Math.max(4, rival1.speed || 7.2);
    if (rivalLeg2Started) { if (!rival2.finished) rival2.finishTime = elapsed + Math.max(0, rival2.z + LENGTH) / Math.max(4, rival2.speed || 7.6); }
    else rival2.finishTime = Math.max(rival1.finishTime, elapsed) + LEG / 7.6;
    teamRank = mate.finishTime <= Math.max(rival1.finishTime, rival2.finishTime) ? 1 : 2;
    confetti = makeConfetti(scene, mate.x, 2.6, mate.z, 44);
    mate.avatar.wave();
    try { sfx.finish(); sfx.cheer(); if (teamRank === 1) sfx.applause(); screenShake(teamRank === 1 ? 1.1 : 0.6); } catch (_) {}
    setTip(teamRank === 1 ? '🥇 우리 팀 1위 완주! 문제가 곧 시작돼요!' : '🏁 우리 팀 완주! 문제가 곧 시작돼요!');
  }

  async function endGame() {
    if (phase === 'done') return;
    phase = 'done';
    const timeSec = +mate.finishTime.toFixed(2);
    const extra = Math.max(0, quizCount - 1);
    let quiz = null;
    if (extra > 0) quiz = await ctx.askQuiz(extra, '계주 완주!');
    if (disposed) return;
    const base = teamRank === 1 ? 1000 : 500;
    const timeBonus = Math.max(0, Math.round(260 - timeSec * 8));
    const correctBonus = exchangeCorrect ? 120 : 0;
    ctx.finish({ success: true, gameScore: base + timeBonus + correctBonus, rank: teamRank, timeMs: timeSec * 1000, difficulty, detail: { timeSec, teamRank, exchangeCorrect, correctBonus, difficulty }, quiz });
  }

    updaters.forEach((fn) => { try { fn(dt, t); } catch (_) {} });
  function update(dt, t, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }

    if (!paused && (phase === 'leg1' || phase === 'exchange' || phase === 'leg2' || phase === 'finishing')) {
      elapsed += dt;

      // 라이벌 팀 (항상 자동 · 난이도별 속도)
      const rm = DIFF3.rival[diffIdx(difficulty)];
      if (!rival1.finished) {
        const sp = 7.15 * rm + Math.sin(elapsed * 1.7) * 0.25;
        rival1.speed += (sp - rival1.speed) * Math.min(1, dt * 3);
        rival1.z -= rival1.speed * dt;
        if (rival1.z <= -LEG) {
          rival1.z = -LEG; rival1.finished = true; rival1.finishTime = elapsed;
          rival1.avatar.group.remove(rivalBaton); rival2.avatar.group.add(rivalBaton);
          rivalLeg2Started = true;
        }
      }
      if (rivalLeg2Started && !rival2.finished) {
        const sp = 7.7 * rm + Math.sin(elapsed * 1.9) * 0.25;
        rival2.speed += (sp - rival2.speed) * Math.min(1, dt * 3);
        rival2.z -= rival2.speed * dt;
        if (rival2.z <= -LENGTH) { rival2.z = -LENGTH; rival2.finished = true; rival2.finishTime = elapsed; }
      }

      if (phase === 'leg1') {
        if (holding) { holdTimer += dt; if (holdTimer >= 0.095) { holdTimer = 0; tap(); } }
        energy = Math.max(0, energy - dt * 0.36);
        const target = 4.1 + energy * 8.9;
        player.speed += (target - player.speed) * Math.min(1, dt * 10);
        player.z -= player.speed * dt;
        if (player.pulse > 0) player.pulse = Math.max(0, player.pulse - dt * 5);
        if (player.z <= -LEG) { player.z = -LEG; doExchange(); }
      } else if (phase === 'leg2') {
        if (mateDelay > 0) { mateDelay -= dt; }
        else {
          const target = mate.cruise || 8.6;
          mate.speed += (target - mate.speed) * Math.min(1, dt * 4);
          mate.z -= mate.speed * dt;
          if (mate.z <= -LENGTH) { mate.z = -LENGTH; finishRace(); }
        }
      } else if (phase === 'finishing') {
        finishDelay += dt;
        mate.speed *= Math.max(0, 1 - dt * 4);
        mate.z = Math.max(-LENGTH, mate.z - mate.speed * dt);
        if (finishDelay > 0.9) endGame();
      }
    }

    const active = phase === 'leg2' || phase === 'finishing' ? mate : player;
    player.avatar.group.position.set(player.x, phase === 'leg1' && player.pulse > 0 ? Math.sin(player.pulse * Math.PI) * 0.12 : 0, player.z);
    mate.avatar.group.position.set(mate.x, 0, mate.z);
    rival1.avatar.group.position.set(rival1.x, 0, rival1.z);
    rival2.avatar.group.position.set(rival2.x, 0, rival2.z);
    // 달리기 방향은 트랙 진행 방향(-Z)
    const showActive = phase !== 'leg2' && phase !== 'finishing';
    player.avatar.update(dt, { speed: showActive && !awaiting && phase !== 'ready' ? player.speed : 0, grounded: true, t });
    mate.avatar.update(dt, { speed: !showActive && mateDelay <= 0 ? mate.speed : 0, grounded: true, t });
    rival1.avatar.update(dt, { speed: rival1.finished || phase === 'ready' ? 0 : rival1.speed, grounded: true, t });
    rival2.avatar.update(dt, { speed: rivalLeg2Started && !rival2.finished ? rival2.speed : 0, grounded: true, t });

    const camZ = active.z + 8.6;
    camera.position.x += (active.x * 0.3 - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (4.9 - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(active.x * 0.4, 1.5, active.z - 6.5);

    const el = (id) => document.getElementById(id);
    if (el('g-timer')) {
      el('g-timer').textContent = tr(`${elapsed.toFixed(1)}초`);
      const done = phase === 'leg2' || phase === 'finishing' ? Math.min(LENGTH, Math.round(-mate.z)) : Math.min(LEG, Math.round(-player.z));
      el('g-dist').textContent = `${done}m / ${LENGTH}m`;
      el('g-progress-fill').style.width = `${Math.min(100, (done / LENGTH) * 100)}%`;
      el('g-leg').textContent = tr(phase === 'leg2' || phase === 'finishing' ? '2번 주자 (팀원)' : '1번 주자 (나)');
      const rank = phase === 'finishing' || phase === 'done' ? teamRank : computeRank();
      el('g-rank').textContent = tr(`${rank}위 / 2팀`);
    }
  }

  function dispose() {
    disposed = true; holding = false;
    if (gate) gate.dispose();
    if (confetti) confetti.dispose();
    scene.remove(group);
  }

  return {
    id: 'relay', group, ui, bindUI, update, dispose,
    getProgress() {
      if (phase === 'leg2' || phase === 'finishing' || phase === 'done') return Math.min(1, Math.max(0, -mate.z / LENGTH));
      return Math.min(1, Math.max(0, -player.z / LENGTH));
    },
    get state() {
      return {
        phase, elapsed: +elapsed.toFixed(2), playerZ: +player.z.toFixed(2), playerSpeed: +player.speed.toFixed(2), energy: +energy.toFixed(2),
        mateZ: +mate.z.toFixed(2), mateSpeed: +mate.speed.toFixed(2), mateDelay: +mateDelay.toFixed(2),
        rival1Z: +rival1.z.toFixed(2), rival2Z: +rival2.z.toFixed(2), rivalLeg2Started,
        awaiting, rank: computeRank(), teamRank, leg: phase === 'leg1' || phase === 'exchange' ? 1 : 2, difficulty,
        gate: gate ? gate.state : 'none',
      };
    },
  };
}
