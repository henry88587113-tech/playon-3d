// PLAY ON 3D — 미니게임 공통 도우미 (트랙/잔디/아바타/원근 투영)
import { THREE, toon, basicMat, canvasTex, makeLabelSprite, makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';
import { createAvatar, AVATAR_COLORS } from '../three/avatar.js?v=20261223-admin-broadcast1';

export { THREE, toon, basicMat, canvasTex, makeLabelSprite };

export function makeAvatar(config, name) {
  return createAvatar(config, { name });
}

export function randomAvatarConfig(seed = 0) {
  const cols = AVATAR_COLORS.map((c) => c.hex);
  const hairs = ['short', 'spiky', 'long', 'bun', 'bob', 'cap'];
  const outfits = ['tee', 'hoodie', 'dress', 'suit'];
  return {
    color: cols[seed % cols.length],
    hair: hairs[seed % hairs.length],
    outfit: outfits[seed % outfits.length],
    skin: '#ffd9b3',
  };
}

// 달리기 트랙 (길이 length, 폭 13, 레인 4개) + 잔디 바깥
export function buildTrack({ length = 100, width = 13, startZ = 2 } = {}) {
  const g = new THREE.Group();
  // 잔디 바닥
  const grassTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#86d867'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(40,140,50,0.10)'; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 18, 0, Math.PI * 2); ctx.fill(); }
  }, { repeat: [10, 14] });
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(110, length + 60), new THREE.MeshToonMaterial({ map: grassTex, gradientMap: toon('#fff').gradientMap }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.04, startZ - length / 2 - 8); grass.receiveShadow = true; g.add(grass);

  // 트랙
  const trackTex = canvasTex(512, 2048, (ctx, w, h) => {
    ctx.fillStyle = '#e2694f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6;
    for (let i = 1; i < 4; i++) { const x = (w / 4) * i; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
    // 거리 표시 눈금 (10m 마다)
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 1; i < 10; i++) ctx.fillRect(0, (h / 10) * i - 3, w, 6);
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(width, length + 4), new THREE.MeshToonMaterial({ map: trackTex, gradientMap: toon('#fff').gradientMap }));
  track.rotation.x = -Math.PI / 2; track.position.set(0, 0.01, startZ - length / 2); track.receiveShadow = true; g.add(track);

  // 시작/결승 아치 — 시작 아치는 카메라 바로 앞을 가려 HUD를 덮던 문제 때문에 없앴다.
  // 시작선은 바닥 체크무늬로 표시하고, 결승선 아치만 트랙 끝에 둔다.
  function arch(z, color, text) {
    const a = new THREE.Group();
    [-1, 1].forEach((s) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.4, 10), toon(color)); p.position.set(s * (width / 2 + 0.4), 2.7, 0); p.castShadow = true; a.add(p); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(width + 2.2, 0.5, 0.5), toon(color)); top.position.y = 5.4; top.castShadow = true; a.add(top);
    const sign = makeLabelSprite(text, { bg: '#ffffff', color: '#22315a', border: color, fontSize: 56, scale: 1.25, cap: { maxH: 0.11, maxW: 0.4 } });
    sign.position.set(0, 6.25, 0); a.add(sign);
    a.position.z = z; return a;
  }
  g.add(arch(startZ - length, '#ffd23c', '🏆 결승선'));

  // 시작선 체크 무늬
  const checkTex = canvasTex(256, 64, (ctx, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) { ctx.fillStyle = (x + y) % 2 ? '#ffffff' : '#22315a'; ctx.fillRect(x * 16, y * 16, 16, 16); } });
  const startLine = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.9), new THREE.MeshBasicMaterial({ map: checkTex }));
  startLine.rotation.x = -Math.PI / 2; startLine.position.set(0, 0.03, startZ); g.add(startLine);
  const finish = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.4), new THREE.MeshBasicMaterial({ map: checkTex }));
  finish.rotation.x = -Math.PI / 2; finish.position.set(0, 0.03, startZ - length); g.add(finish);

  // 관중석 (시작·결승 옆)
  [startZ - 4, startZ - length + 5].forEach((z) => {
    [-1, 1].forEach((s) => {
      const stand = new THREE.Group();
      stand.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 9), toon('#c9d5ee')).translateY(0.55));
      stand.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 9), toon('#b3c2e2')).translateY(1.55));
      stand.children.forEach((c) => { c.position.x = 0; c.castShadow = true; c.receiveShadow = true; });
      const crowd = ['#ff8a5b', '#4f9dff', '#ffd23c', '#3ecfa0', '#ff6fa5', '#8b6cff'];
      for (let i = 0; i < 12; i++) {
        for (let row = 0; row < 2; row++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), toon(crowd[(i + row) % crowd.length]));
          b.position.set((row ? 0.5 : -0.5) * s, 1.35 + row * 1.0, -4 + i * 0.72);
          stand.add(b);
        }
      }
      stand.position.set(s * (width / 2 + 2.6), 0, z); g.add(stand);
    });
  });

  // 깃발 (20m 마다)
  for (let d = 20; d < length; d += 20) {
    [-1, 1].forEach((s) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), toon('#ffffff')); pole.position.set(s * (width / 2 + 0.8), 1.2, startZ - d); g.add(pole);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.05), toon(s > 0 ? '#ff5fa2' : '#4f9dff')); fl.position.set(s * (width / 2 + 0.45), 2.1, startZ - d); g.add(fl);
    });
  }
  // 나무 몇 그루
  return { group: g, length, width, startZ };
}

export function skyFor(top, bottom) { return makeSky(top, bottom); }

export function easeOutBack(t) { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

// 간단한 파티클(색종이) — 게임 성공 연출
export function makeConfetti(scene, x, y, z, count = 40) {
  const colors = ['#ff8a5b', '#4f9dff', '#ffd23c', '#3ecfa0', '#ff6fa5', '#8b6cff'];
  const group = new THREE.Group();
  const parts = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), basicMat(colors[i % colors.length]));
    m.position.set(x + (Math.random() - 0.5) * 2, y + Math.random() * 2, z + (Math.random() - 0.5) * 2);
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 5, 3 + Math.random() * 4, (Math.random() - 0.5) * 5);
    m.userData.r = new THREE.Vector3(Math.random() * 5, Math.random() * 5, 0);
    group.add(m); parts.push(m);
  }
  scene.add(group);
  let age = 0;
  return {
    group,
    update(dt) {
      age += dt;
      parts.forEach((p) => {
        p.userData.v.y -= dt * 7;
        p.position.addScaledVector(p.userData.v, dt);
        p.rotation.x += p.userData.r.x * dt; p.rotation.y += p.userData.r.y * dt;
      });
      return age < 2.4;
    },
    dispose() { scene.remove(group); },
  };
}
