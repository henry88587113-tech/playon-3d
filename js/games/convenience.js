// GAME 08. 🏪 편의점 계산 — 손님 바구니 물건을 담고, 거스름돈까지 계산! (터치 한 번 · 완성 후 자동 문제)
import { THREE, toon, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

const ITEMS = [
  { emoji: '🍙', label: '삼각김밥', price: 1500 },
  { emoji: '🥛', label: '우유', price: 2000 },
  { emoji: '🍫', label: '초콜릿', price: 1200 },
];
const PAY = 10000;

export function createConvenience(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const { group } = sceneBase({ sky: ['#bfe3ff', '#ffffff'], floor: '#e9eef5' });
  scene.add(group);

  // 편의점 실내 (카운터 · 진열대 · 간판)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 3.0), new THREE.MeshStandardMaterial({ color: '#f0d7b4', roughness: 0.85 }));
  counter.position.set(0, 0.55, -1.0); counter.castShadow = true; counter.receiveShadow = true; group.add(counter);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.16, 3.3), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
  counterTop.position.set(0, 1.18, -1.0); group.add(counterTop);
  const back = new THREE.Mesh(new THREE.BoxGeometry(11, 6.4, 0.3), new THREE.MeshStandardMaterial({ color: '#f7fbff', roughness: 0.9 })); back.position.set(0, 3.2, -5.2); group.add(back);
  // 진열대 (과자 · 음료)
  for (let r = 0; r < 3; r++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 1.0), new THREE.MeshStandardMaterial({ color: '#d8e2f0', roughness: 0.8 }));
    shelf.position.set(0, 2.0 + r * 1.3, -4.6); group.add(shelf);
    for (let i = 0; i < 12; i++) {
      const col = ['#ff8a8a', '#ffd166', '#8ad3ff', '#a6e3a1', '#c9a7ff', '#ffb27a'][(i + r) % 6];
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.4), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
      box.position.set(-4.2 + i * 0.76, 2.4 + r * 1.3, -4.55); group.add(box);
    }
  }
  // 간판
  // 계산대 (POS 화면)
  const pos = new THREE.Group();
  pos.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: '#33405c', roughness: 0.6 })).translateY(0.5));
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.08), new THREE.MeshBasicMaterial({ color: '#8fe0ff' })); screen.position.set(0, 1.5, -0.2); screen.rotation.x = -0.25; pos.add(screen);
  pos.position.set(2.9, 1.25, -1.0); group.add(pos);
  // 바구니 (손님)
  const basket = new THREE.Group();
  basket.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.4), new THREE.MeshStandardMaterial({ color: '#ff9f43', roughness: 0.75, transparent: true, opacity: 0.92 })).translateY(0.35));
  basket.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#ffffff' })).translateY(0.75));
  basket.position.set(1.3, 1.26, -0.5); group.add(basket);
  // 물건 3개 (바구니 위로 살짝 튀어나옴)
  const items = ITEMS.map((it, i) => {
    const g = new THREE.Group();
    if (i === 0) { // 삼각김밥 (삼각기둥)
      const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.42, 3), new THREE.MeshStandardMaterial({ color: '#2f3a4d', roughness: 0.6 })); tri.rotation.z = Math.PI / 2; tri.position.y = 0.3; g.add(tri);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.44, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); wrap.rotation.z = Math.PI / 2; wrap.position.y = 0.3; g.add(wrap);
    } else if (i === 1) { // 우유 (팩)
      const milk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); milk.position.y = 0.36; g.add(milk);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.52), new THREE.MeshStandardMaterial({ color: '#4f9dff', roughness: 0.5 })); band.position.y = 0.3; g.add(band);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 4), new THREE.MeshStandardMaterial({ color: '#e8eef8', roughness: 0.6 })); top.position.y = 0.82; top.rotation.y = Math.PI / 4; g.add(top);
    } else { // 초콜릿
      const choco = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.4), new THREE.MeshStandardMaterial({ color: '#6b3a1e', roughness: 0.55 })); choco.position.y = 0.12; g.add(choco);
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: '#e8483c', roughness: 0.5 })); label.position.y = 0.13; g.add(label);
    }
    g.position.set(-2.6 + i * 1.15, 1.26, -0.6); group.add(g);
    return { g, it, done: false, idx: i, base: g.position.clone() };
  });
  // 합계 보드 (카운터 위) — 숫자가 바뀌면 캔버스에 다시 그립니다
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 512; boardCanvas.height = 160;
  const bctx = boardCanvas.getContext('2d');
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
  function drawTotal(v) {
    bctx.clearRect(0, 0, 512, 160);
    bctx.fillStyle = '#ffffff'; bctx.fillRect(0, 0, 512, 160);
    bctx.strokeStyle = '#ff9f43'; bctx.lineWidth = 8; bctx.strokeRect(6, 6, 500, 148);
    bctx.fillStyle = '#c8322a'; bctx.font = '900 56px sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
    bctx.fillText(`${t('합계')}  ${v.toLocaleString()}`, 256, 82);
    boardTex.needsUpdate = true;
  }
  drawTotal(0);
  const totalBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.06), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, side: THREE.DoubleSide }));
  totalBoard.position.set(-1.2, 3.5, -2.4); group.add(totalBoard);
  // 손님 아바타
  const clerk = makeAvatar(ctx.avatarConfig || { color: '#4f9dff', hair: 'short', outfit: 'hoodie', skin: '#ffd9b3' }, ctx.avatarName || '점원');
  clerk.group.position.set(2.4, 1.26, 1.4); clerk.group.rotation.y = Math.PI - 0.3; clerk.group.scale.setScalar(0.95); group.add(clerk.group);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.24), new THREE.MeshStandardMaterial({ color: '#2f8f4a', roughness: 0.8 })); apron.position.set(0, 0.95, 0.36); clerk.group.add(apron);

  let phase = 'ready'; // ready | scan | change | done
  let scanned = 0; let total = 0; let elapsed = 0; let confetti = null; let gate = null; let disposed = false;
  let options = []; let changeAnswer = 0;
  let difficulty = getDifficulty('convenience');
  let wrongPicks = 0;

  const ui = `
    ${gateHtml({ gameId: 'convenience', emoji: '🏪', title: t('편의점 계산'), hint: t('바구니 물건을 하나씩 눌러 계산하고, 거스름돈까지 맞혀요!'), accent: '#1b64d6' })}
    ${progressHtml(t('0 / 3 물건 담기'))}
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('바구니 물건을 순서대로 톡톡 눌러 계산해요!')}</div>
    <div class="game-controls-row three notranslate" id="mg-scan-row" translate="no">
      ${ITEMS.map((it, i) => bigButton(`mg-scan-${i}`, it.emoji, t(it.label), `${it.price.toLocaleString()}원`, 'btn-run')).join('')}
    </div>
    <div class="game-controls-row three notranslate" id="mg-change-row" translate="no" hidden>
      <div class="mg-question" id="mg-change-q">${t('거스름돈은 얼마일까요?')}</div>
      <div class="mg-answers" id="mg-answers"></div>
    </div>`;

  const setTip = (h) => { const el = document.getElementById('g-tip'); if (el) el.innerHTML = h; };

  function scan(i) {
    if (phase !== 'scan') return;
    const it = items[i];
    if (!it || it.done) return;
    it.done = true; scanned += 1; total += it.it.price;
    try { sfx.tap(); sfx.combo(scanned); } catch (_) {}
    setProgress((scanned / 3) * 100, t(`${scanned} / 3 물건 담기`));
    drawTotal(total);
    // 물건이 바구니로 들어감
    it.g.visible = false;
    setTip(`🧾 ${it.it.emoji} ${t(it.it.label)} ${t('계산 완료!')} · ${t('합계')} <b>${total.toLocaleString()}원</b>`);
    if (scanned >= 3) askChange();
  }

  function askChange() {
    phase = 'change';
    changeAnswer = PAY - total;
    const pool = [changeAnswer + 1000, changeAnswer - 1000, changeAnswer + 2000, changeAnswer - 500, changeAnswer + 500];
    const want = difficulty === 'hard' ? 3 : 2; // 어려울수록 보기가 많아요
    const wrongs = [...new Set(pool)].filter((v) => v > 0 && v !== changeAnswer).slice(0, want);
    options = [changeAnswer, ...wrongs].sort(() => Math.random() - 0.5);
    const row = document.getElementById('mg-scan-row'); if (row) row.hidden = true;
    const crow = document.getElementById('mg-change-row'); if (crow) crow.hidden = false;
    const q = document.getElementById('mg-change-q');
    if (q) q.innerHTML = `${t('손님이')} <b>${PAY.toLocaleString()}${t('원을 냈어요')}</b> · ${t('합계')} <b>${total.toLocaleString()}원</b><br>${t('거스름돈은 얼마일까요?')}`;
    const ans = document.getElementById('mg-answers');
    if (ans) {
      ans.innerHTML = options.map((v) => `<button type="button" class="mg-answer-btn" data-amount="${v}">${v.toLocaleString()}원</button>`).join('');
      ans.querySelectorAll('[data-amount]').forEach((b) => b.addEventListener('click', () => pickChange(Number(b.dataset.amount), b)));
    }
    setTip(t('거스름돈을 골라 주세요!'));
  }

  function pickChange(v, btn) {
    if (phase !== 'change') return;
    if (v === changeAnswer) {
      phase = 'done'; btn?.classList.add('correct');
      try { sfx.correct(); sfx.finish(); sfx.cheer(); sfx.applause(); screenShake(1.0); } catch (_) {}
      confetti = makeConfetti(scene, 0, 3.6, 0, 50);
      setTip(`🎉 ${t('정답!')} ${t('거스름돈은')} <b>${changeAnswer.toLocaleString()}원</b> ${t('이에요!')}`);
      setTimeout(() => { if (!disposed) endGame(); }, 1200);
    } else {
      btn?.classList.add('wrong');
      wrongPicks += 1;
      try { sfx.wrong(); screenShake(0.5); } catch (_) {}
      setTip(`😅 ${t('다시 계산해 볼까요?')} ${t('합계')} ${total.toLocaleString()}원, ${t('낸 돈')} ${PAY.toLocaleString()}원`);
    }
  }

  const onCanvasClick = (e) => {
    if (phase !== 'scan' || ctx.isPaused()) return;
    const r = ctx.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
    const hits = rc.intersectObjects(items.filter((x) => !x.done).map((x) => x.g), true);
    for (const h of hits) { let o = h.object; while (o && o.userData.itemIdx == null) o = o.parent; if (o) { scan(o.userData.itemIdx); return; } }
  };

  function bindUI(root) {
    gate = createGate(root, { gameId: 'convenience', onStart: (d) => { difficulty = d; wrongPicks = 0; phase = 'scan'; setTip(t('바구니 물건을 순서대로 톡톡 눌러 계산해요!')); } });
    ITEMS.forEach((it, i) => root.querySelector(`#mg-scan-${i}`)?.addEventListener('click', () => { unlockAudio(); scan(i); }));
    ctx.canvas.addEventListener('click', onCanvasClick);
    root._cleanup = () => ctx.canvas.removeEventListener('click', onCanvasClick);
  }

  async function endGame() {
    if (endGame._sent) return; endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const penalty = DIFF3.wrongPen[diffIdx(difficulty)];
    const gameScore = 900 + Math.max(0, Math.round(280 - timeSec * 14)) - wrongPicks * penalty;
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('계산 완료!')) : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore: Math.max(300, gameScore), rank: 1, timeMs: timeSec * 1000, difficulty, detail: { total, change: changeAnswer, timeSec, wrongPicks, penalty, difficulty }, quiz });
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    if (!paused && (phase === 'scan' || phase === 'change')) elapsed += dt;
    items.forEach((it) => { if (!it.done) it.g.position.y = it.base.y + Math.sin(tw * 2.4 + it.idx) * 0.06; });
    totalBoard.position.y = 3.5 + Math.sin(tw * 2) * 0.05;
    clerk.update(dt, { speed: 0, grounded: true, t: tw });
    clerk.group.rotation.y = Math.PI - 0.3 + Math.sin(tw * 1.1) * 0.08;
    lerpCamera(camera, dt, [0, 4.0, 7.0], [0, 2.0, -1.4], 3.2);
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); scene.remove(group); }

  return {
    id: 'convenience', group, ui, bindUI, update, dispose,
    getProgress() { return phase === 'done' ? 1 : scanned / 3; },
    get state() { return { phase, scanned, total, wrongPicks, difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
