// GAME 07. 🍳 요리하기 — 순서대로 재료를 톡톡 넣어 K-요리 완성! (터치 한 번 · 효과음 · 완성 후 자동 문제)
import { THREE, toon, basicMat, makeLabelSprite, sceneBase, bigButton, lerpCamera, progressHtml, setProgress, makeSteam } from './mini.js?v=20261223-admin-broadcast1';
import { makeAvatar, makeConfetti } from './common.js?v=20261223-admin-broadcast1';
import { gateHtml, createGate } from './gate.js?v=20261223-admin-broadcast1';
import { sfx, unlockAudio } from '../core/sfx.js?v=20261223-admin-broadcast1';
import { DIFF3, diffIdx, getDifficulty } from '../core/stars.js?v=20261223-admin-broadcast1';
import { screenShake } from '../core/fx.js?v=20261223-admin-broadcast1';
import { t, tf } from '../core/i18n.js?v=20261223-admin-broadcast1';

const DISHES = {
  tteokbokki: {
    name: '떡볶이', emoji: '🌶️', pot: '#e8483c',
    steps: [
      { id: 'tteok', emoji: '🍚', label: '떡' },
      { id: 'gochu', emoji: '🌶️', label: '고추장' },
      { id: 'cheese', emoji: '🧀', label: '치즈' },
    ],
  },
  bibimbap: {
    name: '비빔밥', emoji: '🍲', pot: '#c9772e',
    steps: [
      { id: 'rice', emoji: '🍚', label: '밥' },
      { id: 'namul', emoji: '🥬', label: '나물' },
      { id: 'egg', emoji: '🍳', label: '계란' },
    ],
  },
};

export function createCooking(ctx) {
  const { scene, camera, quizCount = 3 } = ctx;
  const dishKey = ctx.theme === 'bibimbap' ? 'bibimbap' : 'tteokbokki';
  const D = DISHES[dishKey];
  const { group } = sceneBase({ sky: ['#ffd88a', '#fff6e6'], floor: '#f3e2c4' });
  scene.add(group);

  // 주방 카운터
  const counter = new THREE.Mesh(new THREE.BoxGeometry(9, 1.2, 4.2), new THREE.MeshStandardMaterial({ color: '#e6c79b', roughness: 0.85 }));
  counter.position.set(0, 0.6, -1.2); counter.castShadow = true; counter.receiveShadow = true; group.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.18, 4.5), new THREE.MeshStandardMaterial({ color: '#f7f1e4', roughness: 0.5 }));
  top.position.set(0, 1.28, -1.2); group.add(top);
  // 벽 타일 · 후드
  const wall = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 0.3), new THREE.MeshStandardMaterial({ color: '#fff6e9', roughness: 0.9 })); wall.position.set(0, 3, -4.2); group.add(wall);
  for (let i = 0; i < 12; i++) { const tile = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffe9c9' : '#fff5e3' })); tile.position.set(-4.5 + (i % 6) * 1.35, 4.6 - Math.floor(i / 6) * 0.95, -4.02); group.add(tile); }
  // 냄비 (요리 그릇)
  const pot = new THREE.Group();
  pot.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.25, 1.15, 22), new THREE.MeshStandardMaterial({ color: '#3a4457', roughness: 0.45, metalness: 0.55 })).translateY(0.58));
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.14, 20), new THREE.MeshStandardMaterial({ color: D.pot, roughness: 0.7 })); inner.position.y = 1.02; pot.add(inner);
  pot.add(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 6, 24), new THREE.MeshStandardMaterial({ color: '#cfd8e6', roughness: 0.4, metalness: 0.6 })).translateY(1.16));
  [-1, 1].forEach((s) => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#cfd8e6', metalness: 0.6, roughness: 0.4 })); h.position.set(s * 1.55, 0.85, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; pot.add(h); });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.7, 12), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.85 })); flame.position.y = 0.15; pot.add(flame);
  pot.position.set(0.4, 1.36, -1.0); group.add(pot);
  const steam = makeSteam(group, 0.4, 2.7, -1.0, '#ffffff', 16);

  // 재료 3개 (카운터 위)
  const items = D.steps.map((s, i) => {
    const g = new THREE.Group();
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })); g.add(plat);
    const bodyMat = new THREE.MeshStandardMaterial({ color: ['#f6e3c0', '#e8483c', '#ffd23c'][i % 3], roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bodyMat); body.position.y = 0.45; body.castShadow = true; g.add(body);
    const label = makeLabelSprite(`${s.emoji} ${s.label}`, { bg: '#ffffff', color: '#22315a', border: '#ffa62b', fontSize: 44, scale: 0.62, cap: { maxH: 0.07, maxW: 0.3 } });
    label.position.y = 1.5; g.add(label);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 26), new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
    g.position.set(-3.2 + i * 2.6, 1.38, 0.9); group.add(g);
    // 클릭 영역
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 1.0; hit.userData.itemIdx = i; g.add(hit);
    return { g, ring, label, idx: i, done: false, base: g.position.clone() };
  });

  // 접시 (완성 요리)
  const plate = new THREE.Group();
  plate.add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.5, 0.16, 26), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })).translateY(0.08));
  const sauce = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.28, 22), new THREE.MeshStandardMaterial({ color: D.pot, roughness: 0.5 })); sauce.position.y = 0.28; plate.add(sauce);
  for (let i = 0; i < 7; i++) { // 떡 (쫀득한 흰 원통)
    const a = (i / 7) * Math.PI * 2; const tk = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 8), new THREE.MeshStandardMaterial({ color: '#fff4e0', roughness: 0.55 }));
    tk.rotation.z = Math.PI / 2; tk.rotation.y = a; tk.position.set(Math.cos(a) * 0.62, 0.52, Math.sin(a) * 0.62); plate.add(tk);
  }
  for (let i = 0; i < 4; i++) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), new THREE.MeshStandardMaterial({ color: '#ffe066', roughness: 0.45 })); ch.position.set(-0.3 + (i % 2) * 0.6, 0.66 + (i > 1 ? 0.12 : 0), -0.25 + Math.floor(i / 2) * 0.55); ch.rotation.y = i; plate.add(ch); }
  const garnish = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#61c75a' })); garnish.position.set(0.4, 0.78, 0.35); plate.add(garnish);
  const plateSign = makeLabelSprite(`🍽 ${D.name}`, { bg: '#fff6d6', color: '#c8322a', border: '#ffb400', fontSize: 50, scale: 0.76, cap: { maxH: 0.07, maxW: 0.28 } });
  plateSign.position.set(0, 1.85, -0.2); plate.add(plateSign);
  plate.position.set(0.4, 1.32, -1.0); plate.visible = false; group.add(plate);

  // 아바타 (요리사)
  const chef = makeAvatar({ ...(ctx.avatarConfig || { color: '#ff8a5b', hair: 'bun', outfit: 'tee', skin: '#ffd9b3' }), outfit: 'tee' }, ctx.avatarName || '요리사');
  chef.group.position.set(3.4, 0, 2.4); chef.group.rotation.y = Math.PI + 0.5; chef.group.scale.setScalar(1.05); group.add(chef.group);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.42, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }));
  hat.position.y = 2.34; chef.group.add(hat);

  let phase = 'ready'; // ready | cooking | done
  let step = 0; let elapsed = 0; let wrongFlash = 0; let wrongCount = 0; let confetti = null; let gate = null; let disposed = false;
  let difficulty = getDifficulty('cooking');

  const stepsHtml = D.steps.map((s, i) => `<span class="mg-recipe-step" data-step="${i}">${i + 1}. ${s.emoji} ${s.label}</span>`).join('<i class="mg-recipe-arrow">→</i>');
  const ui = `
    ${gateHtml({ gameId: 'cooking', emoji: '🍳', title: `${D.emoji} ${t('요리하기')}`, hint: t('레시피 순서대로 재료를 톡톡 눌러 K-요리를 완성해요! 완성하면 문제가 나와요.'), accent: '#ff8a3c' })}
    <div class="mg-recipe notranslate" translate="no"><b>${t('레시피')}</b> ${stepsHtml}</div>
    ${progressHtml(t(`0 / ${D.steps.length} 재료`))}
    <div class="game-tip notranslate" id="g-tip" translate="no">${t('반짝이는 재료를 순서대로 눌러요!')}</div>
    <div class="game-controls-row three notranslate" translate="no">
      ${D.steps.map((s, i) => bigButton(`mg-item-${i}`, s.emoji, t(s.label), t('넣기'), 'btn-run')).join('')}
    </div>`;

  function setTip(html) { const el = document.getElementById('g-tip'); if (el) el.innerHTML = html; }

  function addIngredient(i) {
    if (phase !== 'cooking') return;
    const it = items[i];
    if (!it || it.done) return;
    if (i !== step) { // 순서가 아니면 살짝 흔들기
      wrongFlash = 1; wrongCount += 1; try { sfx.wrong(); } catch (_) {} setTip(`🙂 ${t('순서대로 넣어요!')} → <b>${t(D.steps[step].label)}</b>`); return;
    }
    it.done = true; step += 1;
    try { sfx.tap(); sfx.combo(step); } catch (_) {}
    setProgress((step / D.steps.length) * 100, t(`${step} / ${D.steps.length} 재료`));
    // 재료가 냄비로 날아간다
    const startPos = it.g.position.clone();
    it.flying = { t: 0, from: startPos, to: new THREE.Vector3(0.4, 2.1, -1.0) };
    setTip(`😋 <b>${t(D.steps[Math.min(step, D.steps.length - 1)].label)}</b> ${t('완료!')}`);
    if (step >= D.steps.length) completeDish();
  }

  function completeDish() {
    phase = 'done';
    plate.visible = true; plate.scale.setScalar(0.1);
    pot.visible = false;
    confetti = makeConfetti(scene, 0.4, 3.2, -1.0, 60);
    try { sfx.finish(); sfx.cheer(); sfx.applause(); screenShake(1.1); } catch (_) {}
    setTip(`🎉 <b>${D.emoji} ${t(D.name)}</b> ${t('완성!')} ${t('정말 맛있어 보여요!')}`);
  }

  const onCanvasClick = (e) => {
    if (phase !== 'cooking' || ctx.isPaused()) return;
    const r = ctx.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
    const hits = rc.intersectObjects(items.map((x) => x.g), true);
    for (const h of hits) { let o = h.object; while (o && o.userData.itemIdx == null) o = o.parent; if (o) { addIngredient(o.userData.itemIdx); return; } }
  };

  function bindUI(root) {
    gate = createGate(root, { gameId: 'cooking', onStart: (d) => { difficulty = d; phase = 'cooking'; elapsed = 0; step = 0; wrongCount = 0; wrongFlash = 0; setTip(t('반짝이는 재료를 순서대로 눌러요!')); } });
    D.steps.forEach((s, i) => {
      const b = root.querySelector(`#mg-item-${i}`);
      if (b) b.addEventListener('click', () => { unlockAudio(); addIngredient(i); });
    });
    ctx.canvas.addEventListener('click', onCanvasClick);
    root._cleanup = () => { ctx.canvas.removeEventListener('click', onCanvasClick); };
  }

  async function endGame() {
    if (phase === 'done' && endGame._sent) return;
    endGame._sent = true;
    const timeSec = +elapsed.toFixed(2);
    const penalty = DIFF3.wrongPen[diffIdx(difficulty)];
    const gameScore = 900 + Math.max(0, Math.round(280 - timeSec * 12)) - wrongCount * penalty;
    const quiz = quizCount > 0 ? await ctx.askQuiz(quizCount, t('요리 완성!')) : null;
    if (disposed) return;
    ctx.finish({ success: true, gameScore: Math.max(400, gameScore), rank: 1, timeMs: timeSec * 1000, difficulty, detail: { dish: D.name, timeSec, wrongCount, penalty, difficulty }, quiz });
  }

  function update(dt, tw, paused) {
    if (disposed) return;
    if (gate) gate.tick(dt);
    if (confetti && !confetti.update(dt)) { confetti.dispose(); confetti = null; }
    steam.update(dt);
    if (!paused && (phase === 'cooking' || phase === 'ready')) elapsed += dt;
    if (wrongFlash > 0) wrongFlash = Math.max(0, wrongFlash - dt * 1.5);
    items.forEach((it) => {
      const active = phase === 'cooking' && !it.done && it.idx === step;
      it.ring.material.opacity = active ? 0.55 + Math.sin(tw * 5) * 0.35 : 0;
      it.g.position.y = it.base.y + (active ? Math.sin(tw * 3) * 0.08 : 0);
      if (it.flying) {
        it.flying.t = Math.min(1, it.flying.t + dt * DIFF3.cookFly[diffIdx(difficulty)]);
        const k = it.flying.t;
        it.g.position.lerpVectors(it.flying.from, it.flying.to, k);
        it.g.position.y += Math.sin(Math.PI * k) * 1.6;
        if (k >= 1) { it.g.visible = false; it.flying = null; }
      }
      it.g.rotation.z = (wrongFlash > 0 && it.idx === step) ? Math.sin(tw * 40) * 0.06 * wrongFlash : 0;
    });
    if (plate.visible && plate.scale.x < 1) plate.scale.setScalar(Math.min(1, plate.scale.x + dt * 4));
    if (plate.visible) plate.rotation.y = Math.sin(tw * 0.8) * 0.12;
    flame.scale.setScalar(0.9 + Math.sin(tw * 8) * 0.12);
    chef.update(dt, { speed: phase === 'cooking' ? 2.2 : 0, grounded: true, t: tw });
    chef.group.rotation.y = Math.PI + 0.35 + Math.sin(tw * 1.4) * 0.12;
    lerpCamera(camera, dt, [0, 4.4, 9.2], [0, 1.9, -0.4], 3.4);
    if (phase === 'done' && !endGame._sent && plate.scale.x > 0.98 && !endGame._timer) {
      endGame._timer = setTimeout(() => { if (!disposed) endGame(); }, 1100);
    }
  }

  function dispose() { disposed = true; if (gate) gate.dispose(); if (confetti) confetti.dispose(); steam.dispose(); clearTimeout(endGame._timer); scene.remove(group); }

  return {
    id: 'cooking', group, ui, bindUI, update, dispose,
    getProgress() { return Math.min(1, step / D.steps.length); },
    get state() { return { phase, step, steps: D.steps.length, dish: dishKey, wrongCount, difficulty, gate: gate ? gate.state : 'none' }; },
  };
}
