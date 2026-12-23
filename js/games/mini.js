// PLAY ON 3D — 신규 3D 미니게임 6종 공통 도우미 (터치·클릭 한 번으로 조작 · 효과음 · 다국어)
import { THREE, toon, basicMat, canvasTex, makeLabelSprite } from '../three/engine.js?v=20261223-admin-broadcast1';
import { makeSky } from '../three/engine.js?v=20261223-admin-broadcast1';

export { THREE, toon, basicMat, canvasTex, makeLabelSprite, makeSky };

// 밝은 하늘 + 바닥 + 기본 조명 세팅
export function sceneBase({ sky = ['#7cc8ff', '#eaf7ff'], floor = '#f2e6cf', floorSize = 80 } = {}) {
  const group = new THREE.Group();
  group.add(makeSky(sky[0], sky[1]));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, floorSize), new THREE.MeshStandardMaterial({ color: floor, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; group.add(ground);
  return { group, ground };
}

// 큰 조작 버튼 (아이콘 + 이름 + 작은 설명) — 초1 · 70세도 한 번에 누르는 크기
export function bigButton(id, emoji, title, sub = '', cls = '') {
  return `<button type="button" class="game-big-btn ${cls}" id="${id}"><span class="gbb-emoji">${emoji}</span><span class="gbb-txt">${title}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
}

// 카메라를 부드럽게 목표 지점으로
export function lerpCamera(camera, dt, pos, look, rate = 4) {
  camera.position.x += (pos[0] - camera.position.x) * Math.min(1, dt * rate);
  camera.position.y += (pos[1] - camera.position.y) * Math.min(1, dt * rate);
  camera.position.z += (pos[2] - camera.position.z) * Math.min(1, dt * rate);
  camera.lookAt(look[0], look[1], look[2]);
}

// 간단한 3D 글자 표지판 (좌판 등)
export function board(text, { w = 512, h = 128, bg = '#ffffff', color = '#22315a', border = '#4f7cff', font = '900 62px sans-serif' } = {}) {
  const tex = canvasTex(w, h, (c, cw, ch) => {
    c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
    c.strokeStyle = border; c.lineWidth = 8; c.strokeRect(6, 6, cw - 12, ch - 12);
    c.fillStyle = color; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, cw / 2, ch / 2 + 2);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w / h * 1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
}

// 김/연기 파티클 (요리 · 스트라이크 연출)
export function makeSteam(scene, x, y, z, color = '#ffffff', count = 14) {
  const group = new THREE.Group(); const parts = [];
  const geo = new THREE.SphereGeometry(0.12, 6, 5);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat.clone());
    m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
    m.userData = { v: 0.6 + Math.random() * 0.8, life: Math.random() };
    group.add(m); parts.push(m);
  }
  scene.add(group);
  return {
    group,
    update(dt) {
      parts.forEach((p) => {
        p.userData.life += dt * 0.5;
        if (p.userData.life > 1) p.userData.life = 0;
        p.position.y = y + p.userData.life * 2.2;
        p.scale.setScalar(0.5 + p.userData.life * 1.4);
        p.material.opacity = 0.55 * (1 - p.userData.life);
      });
    },
    dispose() { scene.remove(group); },
  };
}

// 진행 바 HTML (게임 공통)
export function progressHtml(label = '') {
  return `<div class="game-progress notranslate" translate="no"><div class="game-progress-fill" id="mg-fill"></div><span id="mg-label">${label}</span></div>`;
}
export function setProgress(pct, label) {
  const f = document.getElementById('mg-fill'); if (f) f.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  const l = document.getElementById('mg-label'); if (l && label != null) l.textContent = label;
}
