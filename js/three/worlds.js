// PLAY ON 3D — 절차적 카툰 로우폴리 3D 공간 6종 (학교·놀이공원·바닷가·부엌·회사·독도 행사 맵)
// 외부 모델/CDN 없이 모든 에셋을 코드로 만들기 때문에 0원 · CORS 0 · 실패 0입니다.
import { THREE, toon, basicMat, canvasTex, makeLabelSprite, makeSky, makeCloud, makeTree, makeFlower } from './engine.js?v=20261223-admin-broadcast1';
import { drawTaegeukgi } from '../core/flags.js?v=20261223-admin-broadcast1';
import { GAME_MAP } from '../data/games.js?v=20261223-admin-broadcast1';
import { BOOTH_SLOTS } from '../data/spaces.js?v=20261223-admin-broadcast1';
import { enhanceDokdoSea, enhanceDokdoVenue, makeDokdoIslets, makeWavingFlag, makeGullFlock } from './landmarks.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';

export const WORLD_BOUNDS = { minX: -12.3, maxX: 12.3, minZ: -11.2, maxZ: 11.2 };

// ---------------- 작은 빌더 도우미 ----------------
function M(geo, mat, x = 0, y = 0, z = 0, opts) {
  const { cast = true, recv = false } = opts || {};
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = recv;
  return m;
}
const box = (w, h, d, c, x, y, z, o) => M(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? toon(c) : c, x, y, z, o);
const cyl = (rt, rb, h, seg, c, x, y, z, o) => M(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'string' ? toon(c) : c, x, y, z, o);
const sph = (r, c, x, y, z, o, ws = 12, hs = 9) => M(new THREE.SphereGeometry(r, ws, hs), typeof c === 'string' ? toon(c) : c, x, y, z, o);
const cone = (r, h, seg, c, x, y, z, o) => M(new THREE.ConeGeometry(r, h, seg), typeof c === 'string' ? toon(c) : c, x, y, z, o);

function flagPole(x, z, colorTop = '#e8483c', height = 3.6) {
  const g = new THREE.Group();
  g.add(cyl(0.06, 0.08, height, 6, '#c9d3e6', 0, height / 2, 0));
  const flag = box(1.25, 0.8, 0.06, colorTop, 0.68, height - 0.5, 0);
  const pole = box(0.42, 0.42, 0.08, '#ffffff', 0.48, height - 0.5, 0.03);
  const bar = box(0.16, 0.42, 0.09, '#20408f', 0.48, height - 0.5, 0.035);
  g.add(flag, pole, bar);
  const ball = sph(0.1, '#ffe066', 0, height + 0.06, 0); g.add(ball);
  g.position.set(x, 0, z);
  return g;
}

// 벤치 (좌판 윗면 y = 0.63 — 착석 지점 등록에 쓰는 실제 좌표)
function addBench(parent, x, z, rotY = 0) {
  const bench = new THREE.Group();
  bench.add(box(2.4, 0.16, 0.6, '#d79a5b', 0, 0.55, 0));
  bench.add(box(2.4, 0.6, 0.14, '#d79a5b', 0, 0.92, -0.28));
  bench.add(box(0.14, 0.5, 0.5, '#8a8f9c', -1, 0.25, 0)); bench.add(box(0.14, 0.5, 0.5, '#8a8f9c', 1, 0.25, 0));
  bench.position.set(x, 0, z);
  bench.rotation.y = rotY;
  parent.add(bench);
  return bench;
}

// 게임 부스·특별 체험을 가리키는 음성/명령 키워드 (한국어 + English)
const GAME_CMD_KEYWORDS = {
  run100: ['100m', '달리기', 'run', 'race', '트랙'],
  hurdle: ['장애물', '허들', 'hurdle'],
  relay: ['계주', 'relay'],
  gourd: ['박 터뜨리기', '박 터뜨', '박', 'gourd', 'balloon', 'pop'],
  escape: ['방탈출', '탈출', 'escape', 'secret door'],
  cooking: ['요리', 'cook', 'cooking'],
  convenience: ['편의점', '계산', 'convenience', 'store'],
  basketball: ['농구', 'basketball', 'hoop'],
  soccer: ['축구', 'soccer', 'football'],
  swimming: ['수영', 'swim'],
  bowling: ['볼링', 'bowling'],
};
const SPECIAL_CMD_KEYWORDS = {
  dokdoQuiz: ['골든벨', '독도 골든벨', '독도', 'golden bell', 'dokdo', 'quiz', '퀴즈'],
  certKiosk: ['인증서', '발급소', 'certificate', 'cert', 'kiosk'],
  prHall: ['홍보관', '홍보', 'pr hall', 'publicity'],
  photoZone: ['포토존', '포토', '사진', 'photo', 'photo zone'],
  stage: ['무대', '메인 무대', 'stage'],
};

function fenceRing(parent, { minX = -13, maxX = 13, minZ = -12.2, maxZ = 12.2, color = '#ffffff', gapFront = 2.2 } = {}) {
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6);
  const railMat = toon(color);
  const mk = (x, z) => { parent.add(M(postGeo, railMat, x, 0.45, z)); };
  for (let x = minX; x <= maxX + 0.01; x += 2) { mk(x, minZ); if (Math.abs(x) > gapFront) mk(x, maxZ); }
  for (let z = minZ + 2; z <= maxZ - 1.9; z += 2) { mk(minX, z); mk(maxX, z); }
  // 상단 가로대
  const railTop = (len, x, z, rotY) => { const r = box(len, 0.1, 0.08, color, x, 0.78, z); r.rotation.y = rotY; parent.add(r); };
  railTop(maxX - minX, 0, minZ, 0); railTop(maxX - minX, 0, maxZ, 0);
  railTop(maxZ - minZ, minX, 0, Math.PI / 2); railTop(maxZ - minZ, maxX, 0, Math.PI / 2);
}

function addCloudsAndSun(group, updaters, sky, count = 7) {
  for (let i = 0; i < count; i++) {
    const c = makeCloud(1.1 + Math.random() * 1.1);
    c.position.set(-55 + i * 17 + Math.random() * 6, 15 + Math.random() * 9, -40 - Math.random() * 45);
    group.add(c);
    updaters.push((dt, t) => { c.position.x += dt * 0.55; if (c.position.x > 70) c.position.x = -70; });
  }
  const sun = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), basicMat('#fff6c9'));
  sun.position.set(-50, 52, -110);
  group.add(sun);
}

// ---------------- 지면 텍스처 ----------------
function grassGround(drawExtra = null) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#8ad96b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(60,150,60,0.10)';
      const r = 8 + Math.random() * 26;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2); ctx.fill();
    }
    if (drawExtra) drawExtra(ctx, w, h);
  });
  return tex;
}
function groundMesh(tex, size = 46) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ map: tex, gradientMap: toon('#fff').gradientMap }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

function standardSky(group, space) {
  const sky = makeSky(space.sky[0], space.sky[1]);
  group.add(sky);
  return sky;
}

// =====================================================================
// 공간 1. 학교
// =====================================================================
function buildSchool(group, updaters) {
  const tex = grassGround((ctx, w, h) => {
    // 운동장 트랙 (타원 링)
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = '#e2694f'; ctx.lineWidth = 86;
    ctx.beginPath(); ctx.ellipse(0, 0, 388, 350, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    [345, 388, 430].forEach((r) => { ctx.beginPath(); ctx.ellipse(0, 0, r, r * 350 / 388, 0, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
  });
  group.add(groundMesh(tex));

  // 학교 건물 (뒤쪽)
  const b = new THREE.Group();
  b.add(box(13, 5.2, 4, '#fff3da', 0, 2.6, 0, { recv: true }));
  b.add(box(13.6, 0.7, 4.6, '#e2694f', 0, 5.45, 0));
  b.add(box(3.4, 2.8, 0.3, '#8a5a3c', -1.2, 1.4, 2.05)); // 문
  b.add(box(1.1, 2.4, 0.36, '#6f452c', -2.4, 1.2, 2.08));
  b.add(box(1.1, 2.4, 0.36, '#6f452c', 0, 1.2, 2.08));
  for (let i = 0; i < 4; i++) {
    b.add(box(1.5, 1.5, 0.3, '#8fd3ff', 2.4 + i * 2.3 - 4.6, 3.3, 2.06));
    b.add(box(1.7, 0.18, 0.4, '#ffffff', 2.4 + i * 2.3 - 4.6, 2.5, 2.1));
  }
  // 시계
  const clock = new THREE.Group();
  const clockFace = cyl(0.62, 0.62, 0.16, 18, '#ffffff'); clockFace.rotation.x = Math.PI / 2; clock.add(clockFace);
  const handH = box(0.07, 0.36, 0.06, '#33406b', 0, 0.14, 0.1); const hg = new THREE.Group(); hg.add(handH); hg.position.set(0, 0, 0.02); clock.add(hg);
  const handM = box(0.06, 0.5, 0.06, '#e8483c', 0, 0.2, 0.11); const mg = new THREE.Group(); mg.add(handM); mg.position.set(0, 0, 0.03); clock.add(mg);
  clock.position.set(0, 4.25, 2.14); b.add(clock);
  updaters.push((dt, t) => { hg.rotation.z = -t * 0.15; mg.rotation.z = -t * 1.2; });
  b.position.set(0, 0, -14.4);
  group.add(b);

  // 국기 게양대 · 나무 · 꽃 · 벤치 · 농구대
  group.add(flagPole(-11.2, -2.2)); group.add(flagPole(11.2, -2.2));
  [[-11.4, -10.8, 1.25], [11.4, -10.8, 1.15], [-11.6, 9.6, 1.1], [11.6, 9.6, 1.2], [-11.5, 3.4, 0.95], [11.5, 3.4, 0.95]].forEach(([x, z, s]) => { const t = makeTree(s); t.position.set(x, 0, z); group.add(t); });
  const flowerCols = ['#ff7aa8', '#ffe066', '#8fd3ff', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const f = makeFlower(flowerCols[i % 4]);
    const side = i % 2 === 0 ? -1 : 1;
    f.position.set(side * (10.4 + Math.random() * 1.6), 0, -9 + Math.random() * 18);
    group.add(f);
  }
  // 농구대
  const hoop = new THREE.Group();
  hoop.add(cyl(0.12, 0.14, 3.4, 8, '#9aa7c2', 0, 1.7, 0));
  const board = box(1.8, 1.15, 0.12, '#ffffff', 0, 3.5, 0.1); hoop.add(board);
  const ring = M(new THREE.TorusGeometry(0.34, 0.05, 7, 14), toon('#ff7a3c'), 0, 3.18, 0.5); ring.rotation.x = Math.PI / 2; hoop.add(ring);
  hoop.position.set(11.4, 0, 5.4); hoop.rotation.y = -1.2; group.add(hoop);
  // 벤치 (좌판 윗면 y = 0.63)
  [[-6.5, 1.2], [6.5, 1.2]].forEach(([x, z]) => addBench(group, x, z, 0));
  // 조회대
  const stage = new THREE.Group();
  stage.add(box(4.4, 0.5, 2.2, '#c7d5ea', 0, 0.25, 0, { recv: true }));
  stage.add(box(4.6, 0.14, 2.4, '#ffffff', 0, 0.55, 0));
  stage.add(cyl(0.06, 0.06, 1.5, 6, '#9aa7c2', 0, 1.35, -0.3));
  stage.add(sph(0.12, '#3d4a6e', 0, 2.14, -0.3));
  stage.position.set(0, 0, -8.2); group.add(stage);
  return {
    colliders: [
      { x: 0, z: -14.4, hw: 6.8, hd: 2.2 }, { x: 0, z: -8.2, hw: 2.3, hd: 1.2 }, { x: 11.4, z: 5.4, r: 0.5 },
      { x: -6.5, z: 1.2, hw: 1.25, hd: 0.42 }, { x: 6.5, z: 1.2, hw: 1.25, hd: 0.42 },
    ],
    seats: [
      { id: 'bench-1', label: '벤치', x: -6.5, y: 0.63, z: 1.2, rotY: 0 },
      { id: 'bench-2', label: '벤치', x: 6.5, y: 0.63, z: 1.2, rotY: 0 },
    ],
    landmarks: [
      { id: 'stage', label: '무대', keywords: ['무대', '조회대', '단상', 'stage', 'platform'], x: 0, z: -5.8, faceYaw: Math.PI },
      { id: 'school', label: '학교 건물', keywords: ['학교', '건물', 'school', 'building'], x: 0, z: -10.6, faceYaw: Math.PI },
    ],
    exit: { id: 'exit-s', label: '출구', keywords: ['출구', '학교 정문', 'exit'], x: 0, z: 10.4, faceYaw: 0 },
  };
}

// =====================================================================
// 공간 2. 놀이공원
// =====================================================================
function buildPark(group, updaters) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#ffe4a3'; ctx.fillRect(0, 0, w, h);
    // 중앙 광장 원형 무늬
    ctx.save(); ctx.translate(w / 2, h / 2);
    const cols = ['#ffd27a', '#fff0c9', '#ffc1d9', '#c9e8ff'];
    for (let i = 6; i >= 1; i--) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.arc(0, 0, i * 68, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 150, Math.sin(a) * 150, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = ['#ff9ec4', '#8fd3ff', '#fff', '#c4f0a0'][i % 4] + 'aa';
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 7, 0, Math.PI * 2); ctx.fill();
    }
  });
  group.add(groundMesh(tex));
  fenceRing(group, { color: '#ff8fb8', gapFront: 3 });

  // 관람차 (뒤쪽, 천천히 회전)
  const wheel = new THREE.Group();
  const R = 5.2;
  const rim = M(new THREE.TorusGeometry(R, 0.22, 8, 36), toon('#ff5fa2'), 0, R + 2.2, 0); wheel.add(rim);
  const rim2 = M(new THREE.TorusGeometry(R * 0.55, 0.14, 7, 28), toon('#ffd23c'), 0, R + 2.2, 0); wheel.add(rim2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = box(0.14, R * 2, 0.12, '#ffffff', 0, R + 2.2, 0); spoke.rotation.z = a; wheel.add(spoke);
    const cx = Math.cos(a) * R; const cy = R + 2.2 + Math.sin(a) * R;
    const cabinCols = ['#ff5fa2', '#4f9dff', '#3ecfa0', '#ffa62b'];
    const cabin = new THREE.Group();
    cabin.add(cyl(0.02, 0.02, 0.5, 5, '#c9d3e6', 0, 0.25, 0));
    const cbody = box(1.1, 1.0, 0.9, cabinCols[i % 4], 0, -0.35, 0); cabin.add(cbody);
    cabin.add(box(1.2, 0.16, 1.0, '#ffffff', 0, 0.12, 0));
    cabin.position.set(cx, cy, 0.25);
    wheel.userData.cabins = wheel.userData.cabins || [];
    wheel.userData.cabins.push(cabin);
    wheel.add(cabin);
  }
  wheel.position.set(0, 0, -16.5);
  group.add(wheel);
  // 관람차 지지대
  const support = new THREE.Group();
  [-1, 1].forEach((s) => {
    const leg = box(0.4, 9.5, 0.4, '#7c8ba8', s * 2.6, 4.4, 0); leg.rotation.z = s * 0.28; support.add(leg);
  });
  support.add(box(6.6, 0.5, 1.0, '#7c8ba8', 0, 0.25, 0));
  support.position.set(0, 0, -16.6); group.add(support);
  updaters.push((dt) => {
    wheel.rotation.z += dt * 0.22;
    (wheel.userData.cabins || []).forEach((c) => { c.rotation.z = -wheel.rotation.z; });
  });

  // 회전목마 (왼쪽)
  const carousel = new THREE.Group();
  carousel.add(cyl(2.4, 2.6, 0.35, 18, '#ffd23c', 0, 0.18, 0));
  carousel.add(cyl(0.5, 0.5, 2.8, 10, '#ffffff', 0, 1.7, 0));
  const top = cone(2.9, 1.9, 12, '#ff5fa2', 0, 3.9, 0); carousel.add(top);
  carousel.add(sph(0.22, '#ffe066', 0, 5.0, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const hx = Math.cos(a) * 1.7; const hz = Math.sin(a) * 1.7;
    const pole = cyl(0.05, 0.05, 2.3, 6, '#ffe066', hx, 1.75, hz); carousel.add(pole);
    const horse = box(0.9, 0.6, 0.36, i % 2 ? '#ffffff' : '#8fd3ff', hx, 1.35, hz); horse.rotation.y = -a; carousel.add(horse);
    const hhead = box(0.34, 0.42, 0.34, i % 2 ? '#ffffff' : '#8fd3ff', hx + Math.cos(a) * 0.4, 1.75, hz + Math.sin(a) * 0.4); hhead.rotation.y = -a; carousel.add(hhead);
  }
  carousel.position.set(-11.6, 0, 1.0);
  group.add(carousel);
  updaters.push((dt) => { carousel.rotation.y += dt * 0.5; });

  // 입장 아치
  const arch = new THREE.Group();
  [-1, 1].forEach((s) => arch.add(cyl(0.34, 0.4, 4.2, 10, '#ffffff', s * 3, 2.1, 0)));
  arch.add(box(7.4, 1.0, 0.7, '#ff5fa2', 0, 4.5, 0));
  arch.add(box(5.6, 0.55, 0.78, '#ffe066', 0, 4.5, 0));
  arch.position.set(11.4, 0, 10.0); arch.rotation.y = -0.8; group.add(arch);

  // 천막 · 풍선 · 가로등 · 나무
  [[-11.3, -8.6, '#4f9dff'], [11.3, -8.6, '#3ecfa0'], [11.5, 4.2, '#ffa62b']].forEach(([x, z, c]) => {
    const tent = new THREE.Group();
    tent.add(cone(1.9, 1.7, 8, c, 0, 3.1, 0));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; tent.add(cyl(0.05, 0.05, 2.4, 5, '#ffffff', Math.cos(a) * 1.35, 1.2, Math.sin(a) * 1.35)); }
    tent.add(cyl(0.9, 0.9, 0.9, 10, '#fff6e0', 0, 0.45, 0));
    tent.position.set(x, 0, z); group.add(tent);
  });
  [[-6.8, -4.2, '#ff5fa2'], [6.8, -4.2, '#4f9dff'], [-8.8, 8.4, '#ffd23c'], [8.8, 8.4, '#3ecfa0']].forEach(([x, z, c]) => {
    const bg = new THREE.Group();
    bg.add(cyl(0.03, 0.03, 2.6, 5, '#ffffff', 0, 1.3, 0));
    [[0, 2.9, 0, 0.55], [-0.38, 2.55, 0.1, 0.45], [0.4, 2.6, -0.05, 0.48], [0.1, 3.35, 0.1, 0.42]].forEach(([bx, by, bz, r]) => bg.add(sph(r, c, bx, by, bz, null, 10, 8)));
    bg.position.set(x, 0, z); bg.userData.float = Math.random() * 6; group.add(bg);
    updaters.push((dt, t) => { bg.position.y = Math.sin(t * 1.6 + bg.userData.float) * 0.15 + 0.15; bg.rotation.y = Math.sin(t * 0.7 + bg.userData.float) * 0.15; });
  });
  // 가로등
  [[-4.2, 3.2], [4.2, 3.2], [-4.2, -8.2], [4.2, -8.2]].forEach(([x, z]) => {
    const l = new THREE.Group();
    l.add(cyl(0.08, 0.1, 3.4, 6, '#8b93a8', 0, 1.7, 0));
    l.add(sph(0.3, '#fff3b0', 0, 3.55, 0, null, 10, 8));
    l.add(cyl(0.36, 0.18, 0.26, 8, '#ffe066', 0, 3.82, 0));
    l.position.set(x, 0, z); group.add(l);
  });
  // 광장 벤치 2개 (좌판 윗면 y = 0.63)
  const seats = [];
  [[-3.8, 6.3], [3.8, 6.3]].forEach(([x, z], i) => { addBench(group, x, z, 0); seats.push({ id: 'bench-' + (i + 1), label: '벤치', x, y: 0.63, z, rotY: 0 }); });
  return {
    colliders: [
      { x: -11.6, z: 1.0, r: 2.7 }, { x: 11.4, z: 10.0, r: 1.2 },
      { x: -3.8, z: 6.3, hw: 1.25, hd: 0.42 }, { x: 3.8, z: 6.3, hw: 1.25, hd: 0.42 },
    ],
    seats,
    landmarks: [
      { id: 'carousel', label: '회전목마', keywords: ['회전목마', '목마', 'carousel', 'merry go round', 'merry-go-round'], x: -7.9, z: 0.7, faceYaw: Math.atan2(-11.6 - (-7.9), 1.0 - 0.7) },
      { id: 'ferris', label: '관람차', keywords: ['관람차', '바퀴', 'ferris', 'wheel'], x: 0, z: -10.4, faceYaw: Math.PI },
    ],
    exit: { id: 'exit-p', label: '입장 아치', keywords: ['출구', '입구 아치', '입구', '아치', 'exit', 'arch'], x: 9.6, z: 8.6, faceYaw: Math.atan2(11.4 - 9.6, 10.0 - 8.6) },
  };
}

// =====================================================================
// 공간 3. 바닷가
// =====================================================================
function buildBeach(group, updaters) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#ffe8b6'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = 'rgba(214,170,100,0.28)'; ctx.lineWidth = 4;
      ctx.beginPath();
      const y = Math.random() * h; const x = Math.random() * w;
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 60, y - 14, x + 120, y + 4); ctx.stroke();
    }
    for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 0, Math.PI * 2); ctx.fill(); }
  });
  group.add(groundMesh(tex));

  // 바다 (앞쪽 z<-13) — 부드럽게 출렁이는 애니메이션
  const seaTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2fb3e8'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3 + Math.random() * 4;
      const y = Math.random() * h; const x = Math.random() * w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 25, y - 9, x + 50, y); ctx.quadraticCurveTo(x + 75, y + 9, x + 100, y); ctx.stroke();
    }
  }, { repeat: [4, 2] });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 50, 1, 1), new THREE.MeshToonMaterial({ map: seaTex, gradientMap: toon('#fff').gradientMap }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.04, -38); group.add(sea);
  updaters.push((dt) => { seaTex.offset.x += dt * 0.05; seaTex.offset.y += dt * 0.035; sea.position.y = 0.04 + Math.sin(performance.now() / 900) * 0.05; });
  // 거품 띠
  const foamTex = canvasTex(256, 64, (ctx, w, h) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.moveTo(0, 18); for (let x = 0; x <= w; x += 16) ctx.lineTo(x, 18 + Math.sin(x / 18) * 8); ctx.lineTo(w, 40); for (let x = w; x >= 0; x -= 16) ctx.lineTo(x, 40 + Math.sin(x / 14) * 8); ctx.closePath(); ctx.fill(); }, { repeat: [8, 1] });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(70, 2.4), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.1, -12.6); group.add(foam);
  updaters.push((dt, t) => { foam.position.z = -12.6 + Math.sin(t * 0.8) * 0.5; });

  // 등대 (오른쪽 먼 바위섬)
  const island = new THREE.Group();
  island.add(cyl(3.6, 4.6, 1.4, 9, '#9aa3b5', 0, 0.6, 0));
  island.add(cyl(2.0, 2.6, 1.1, 9, '#8b95a8', 0, 1.55, 0));
  const lh = new THREE.Group();
  lh.add(cyl(0.55, 0.85, 3.6, 12, '#ffffff', 0, 1.8, 0));
  lh.add(cyl(0.6, 0.6, 0.5, 12, '#e8483c', 0, 2.7, 0));
  lh.add(cyl(0.6, 0.6, 0.5, 12, '#e8483c', 0, 1.2, 0));
  lh.add(cyl(0.72, 0.72, 0.5, 12, '#ffe066', 0, 3.85, 0));
  lh.add(cone(0.8, 0.8, 12, '#e8483c', 0, 4.5, 0));
  lh.position.y = 2.0; island.add(lh);
  island.position.set(13.5, 0, -22); group.add(island);
  updaters.push((dt, t) => { lh.position.y = 2.0 + Math.sin(t * 0.8) * 0.08; });

  // 요트
  const boat = new THREE.Group();
  boat.add(box(3.4, 0.7, 1.2, '#ffffff', 0, 0.3, 0));
  boat.add(box(2.2, 0.6, 0.95, '#4f9dff', 0, 0.9, -0.25));
  boat.add(cyl(0.06, 0.06, 3.2, 6, '#d9c7a3', 0, 2.3, 0.2));
  const sail = box(0.1, 2.4, 1.9, '#ffffff', 0.06, 2.4, 0.2); boat.add(sail);
  boat.add(box(1.1, 0.9, 0.06, '#ff5fa2', -0.5, 2.9, 0.2));
  boat.position.set(-9, 0.15, -17.5); group.add(boat);
  updaters.push((dt, t) => { boat.position.y = 0.15 + Math.sin(t * 1.2) * 0.15; boat.rotation.z = Math.sin(t * 1.1) * 0.05; boat.position.x = -9 + Math.sin(t * 0.25) * 1.5; });

  // 야자나무
  function palm(scale = 1) {
    const g = new THREE.Group();
    const trunk = cyl(0.16, 0.28, 3.4, 7, '#b07a4a', 0, 1.7, 0); trunk.rotation.z = 0.1; g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = M(new THREE.SphereGeometry(0.45, 8, 5), toon('#3fbe6a'), Math.cos(a) * 0.95, 3.5, Math.sin(a) * 0.95);
      leaf.scale.set(1.9, 0.18, 0.7); leaf.rotation.y = -a; leaf.rotation.z = -0.35; g.add(leaf);
    }
    g.add(sph(0.2, '#8a5a2b', 0, 3.42, 0));
    g.scale.setScalar(scale);
    return g;
  }
  [[-11.4, -8.6, 1.15], [11.4, -8.6, 1.05], [-11.6, 3.6, 0.95], [11.6, 3.6, 1.0], [-11.5, 10, 0.9]].forEach(([x, z, s]) => { const p = palm(s); p.position.set(x, 0, z); group.add(p); });

  // 파라솔 · 돗자리 · 비치볼 · 모래성
  [[-7.2, 0.6, '#ff5fa2', '#ffffff'], [7.4, 0.8, '#4f9dff', '#ffe066'], [0.8, 4.0, '#3ecfa0', '#ffffff']].forEach(([x, z, c1, c2]) => {
    const u = new THREE.Group();
    u.add(cyl(0.06, 0.06, 2.5, 6, '#ffffff', 0, 1.25, 0));
    u.add(cone(1.8, 0.85, 10, c1, 0, 2.85, 0));
    u.add(cone(1.85, 0.32, 10, c2, 0, 2.52, 0));
    u.position.set(x, 0, z); group.add(u);
    const mat = box(2.2, 0.05, 1.5, z > 3 ? '#ffe066' : '#ffd0e0', x + 1.2, 0.03, z + 0.7); group.add(mat);
  });
  const ball = sph(0.42, '#ffffff', -5.6, 0.45, 3.6, null, 14, 10); group.add(ball);
  const ballStripe = M(new THREE.TorusGeometry(0.42, 0.1, 6, 18), toon('#e8483c'), -5.6, 0.45, 3.6); group.add(ballStripe);
  updaters.push((dt, t) => { ball.rotation.y = t; ballStripe.rotation.y = t; ballStripe.rotation.x = 0.5; });
  const sand = new THREE.Group();
  sand.add(cyl(1.1, 1.5, 0.8, 10, '#f2c979', 0, 0.4, 0));
  sand.add(cyl(0.6, 0.9, 0.8, 8, '#f2c979', 0, 1.15, 0));
  sand.add(cone(0.8, 0.9, 8, '#e8b765', 0, 2.0, 0));
  sand.add(cyl(0.04, 0.04, 0.6, 5, '#ffffff', 0, 2.7, 0));
  sand.add(box(0.36, 0.24, 0.03, '#e8483c', 0.2, 2.85, 0));
  sand.position.set(6.6, 0, -4.2); group.add(sand);
  // 갈매기
  const gulls = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const wl = box(0.7, 0.06, 0.26, '#ffffff', -0.34, 0, 0); const wr = box(0.7, 0.06, 0.26, '#ffffff', 0.34, 0, 0);
    g.add(wl, wr, sph(0.14, '#ffffff', 0, 0, 0, null, 8, 6));
    const ang = i * 1.6; g.position.set(Math.cos(ang) * 12, 8 + i, -14 - i * 3);
    group.add(g); gulls.push({ g, wl, wr, ang, r: 10 + i * 2, y: 8 + i * 1.3 });
  }
  updaters.push((dt, t) => { gulls.forEach((x, i) => { const a = t * 0.35 + i * 1.5; x.g.position.set(Math.cos(a) * x.r, x.y + Math.sin(t * 2 + i) * 0.4, -15 + Math.sin(a) * 4); x.g.rotation.y = -a; x.wl.rotation.z = Math.sin(t * 7 + i) * 0.5; x.wr.rotation.z = -Math.sin(t * 7 + i) * 0.5; }); });
  fenceRing(group, { color: '#ffffff', minZ: -12.0, gapFront: 2.2 });
  // 해변 벤치 2개 (바다 쪽을 바라보고 앉음 · 좌판 윗면 y = 0.63)
  const seats = [];
  [[-4.5, 7.6], [4.5, 7.6]].forEach(([x, z], i) => { addBench(group, x, z, Math.PI); seats.push({ id: 'bench-' + (i + 1), label: '벤치', x, y: 0.63, z, rotY: Math.PI }); });
  return {
    colliders: [
      { x: 6.6, z: -4.2, r: 1.5 }, { x: -7.2, z: 0.6, r: 0.5 }, { x: 7.4, z: 0.8, r: 0.5 },
      { x: -4.5, z: 7.6, hw: 1.25, hd: 0.42 }, { x: 4.5, z: 7.6, hw: 1.25, hd: 0.42 },
    ],
    seats,
    landmarks: [
      { id: 'sandcastle', label: '모래성', keywords: ['모래성', '모래', 'sandcastle', 'castle'], x: 4.3, z: -4.2, faceYaw: Math.atan2(6.6 - 4.3, 0) },
      { id: 'parasol', label: '파라솔', keywords: ['파라솔', '양산', '그늘', 'parasol', 'umbrella'], x: -7.2, z: 2.8, faceYaw: Math.PI },
      { id: 'lighthouse', label: '등대', keywords: ['등대', '섬', 'lighthouse', 'island'], x: 10.0, z: -10.4, faceYaw: Math.atan2(13.5 - 10.0, -22 - (-10.4)) },
    ],
    exit: { id: 'exit-b', label: '출구', keywords: ['출구', 'exit'], x: 0, z: 10.4, faceYaw: 0 },
  };
}

// =====================================================================
// 공간 4. 부엌 (실내)
// =====================================================================
function buildKitchen(group, updaters) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e6b07a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(120,70,30,0.08)';
      ctx.fillRect(0, i * 88, w, 84);
      ctx.fillStyle = 'rgba(100,60,25,0.25)'; ctx.fillRect(0, i * 88 + 84, w, 4);
    }
    for (let i = 0; i < 60; i++) { ctx.strokeStyle = 'rgba(120,70,30,0.16)'; ctx.lineWidth = 2; const y = Math.random() * h; ctx.beginPath(); ctx.moveTo(Math.random() * w, y); ctx.lineTo(Math.random() * w + 90, y); ctx.stroke(); }
  });
  group.add(groundMesh(tex));
  // 벽 (뒤·좌·우)
  const wall = '#fff2d8';
  group.add(box(29, 7.5, 0.7, wall, 0, 3.75, -13.4));
  group.add(box(0.7, 7.5, 27, wall, -14.2, 3.75, 0));
  group.add(box(0.7, 7.5, 27, '#ffe9c4', 14.2, 3.75, 0));
  // 타일 무늬 띠 (뒷벽)
  for (let i = 0; i < 12; i++) group.add(box(2.1, 1.3, 0.08, i % 2 ? '#d8f0ff' : '#ffffff', -11.5 + i * 2.1, 2.1, -13.02, { cast: false }));
  // 상단장 (벽장)
  group.add(box(26, 1.5, 1.0, '#7fcfc0', 0, 5.9, -12.8));
  for (let i = 0; i < 6; i++) group.add(box(3.6, 0.18, 1.06, '#ffffff', -10.5 + i * 4.2, 5.15, -12.78));
  // 조리대 + 싱크대 + 가스레인지 (뒤쪽)
  group.add(box(24, 1.9, 1.7, '#7fcfc0', 0, 0.95, -12.2, { recv: true }));
  group.add(box(24.6, 0.22, 1.95, '#ffffff', 0, 1.98, -12.15));
  for (let i = 0; i < 5; i++) group.add(box(0.1, 1.2, 0.08, '#ffffff', -9.6 + i * 4.8, 1.0, -11.32));
  // 냄비 & 프라이팬 (가스레인지)
  const pot = new THREE.Group();
  pot.add(cyl(0.62, 0.62, 0.75, 14, '#3d4a6e', 0, 0.38, 0));
  pot.add(cyl(0.68, 0.68, 0.1, 14, '#556288', 0, 0.78, 0));
  pot.add(cyl(0.09, 0.09, 0.14, 8, '#ffffff', 0, 0.9, 0));
  pot.position.set(-3.8, 2.1, -12.1); group.add(pot);
  // 김 모락모락
  const steam = [];
  for (let i = 0; i < 4; i++) { const s = sph(0.22, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }), -4 + Math.random() * 0.5, 3.1, -12.1, null, 8, 6); group.add(s); steam.push(s); }
  updaters.push((dt, t) => { steam.forEach((s, i) => { s.position.y = 3.0 + ((t * 0.6 + i * 0.25) % 1) * 1.6; s.material.opacity = 0.7 * (1 - ((t * 0.6 + i * 0.25) % 1)); s.position.x = -4 + Math.sin(t * 2 + i) * 0.18; }); });
  // 프라이팬
  group.add(cyl(0.75, 0.68, 0.18, 16, '#3d4a6e', 1.2, 2.16, -12.1));
  const handle = box(1.2, 0.12, 0.18, '#8a5a3c', 2.6, 2.2, -12.1); group.add(handle);
  // 냉장고 (왼쪽)
  const fridge = new THREE.Group();
  fridge.add(box(3.0, 5.6, 2.2, '#bfe6ff', 0, 2.8, 0));
  fridge.add(box(3.06, 0.12, 2.26, '#ffffff', 0, 2.5, 0));
  fridge.add(box(0.14, 1.1, 0.14, '#7a8aa8', -1.1, 3.9, 1.16)); fridge.add(box(0.14, 1.1, 0.14, '#7a8aa8', -1.1, 1.4, 1.16));
  fridge.add(box(0.7, 0.7, 0.06, '#ff8fb8', 0.7, 3.8, 1.12));
  fridge.add(box(0.7, 0.7, 0.06, '#ffe066', 0.7, 2.9, 1.12));
  fridge.position.set(-11.6, 0, -11.4); group.add(fridge);
  // 행잉 팬
  [[-8.5, -9.5, 0.7], [-7.2, -9.3, 0.55], [-6, -9.6, 0.62]].forEach(([x, z, r], i) => {
    const g = new THREE.Group();
    g.add(cyl(0.02, 0.02, 1.4, 5, '#9aa7c2', 0, 0.7, 0));
    g.add(cyl(r, r * 0.86, 0.16, 14, i % 2 ? '#3d4a6e' : '#e8483c', 0, -0.05, 0));
    g.add(box(1.0, 0.1, 0.14, '#8a5a3c', r + 0.45, 0, 0));
    g.position.set(x, 5.0, z); group.add(g);
    updaters.push((dt, t) => { g.rotation.z = Math.sin(t * 1.2 + i) * 0.08; });
  });
  // 중앙 아일랜드 식탁
  const island = new THREE.Group();
  island.add(box(5.2, 0.28, 2.4, '#ffffff', 0, 1.15, 0, { recv: true }));
  island.add(box(4.6, 0.95, 1.9, '#e2694f', 0, 0.55, 0));
  for (let i = 0; i < 3; i++) island.add(box(1.2, 0.7, 0.06, '#c5543d', -1.6 + i * 1.6, 0.55, 0.97));
  // 과일 접시
  island.add(cyl(0.75, 0.6, 0.14, 16, '#ffffff', 0, 1.36, 0.1));
  [[-0.3, 0.25, '#e8483c'], [0.15, 0.3, '#ffa62b'], [0.42, 0.05, '#7ed26a'], [-0.12, -0.1, '#ffd23c']].forEach(([fx, fz, c]) => island.add(sph(0.2, c, fx, 1.56, 0.1 + fz, null, 9, 7)));
  // 도마 & 칼
  island.add(box(0.9, 0.08, 0.6, '#d9a86b', -1.7, 1.33, 0.2));
  island.add(box(0.5, 0.05, 0.12, '#c9d3e6', -1.7, 1.41, 0.2));
  island.position.set(0, 0, -3.2); group.add(island);
  // 스툴 3개 (좌판 윗면 y = 1.08 — 착석 지점 등록)
  const seats = [];
  [[-1.8, -0.9], [0, -0.9], [1.8, -0.9]].forEach(([x, z], i) => {
    const st = new THREE.Group();
    st.add(cyl(0.42, 0.4, 0.16, 12, '#ffd23c', 0, 1.0, 0));
    st.add(cyl(0.07, 0.07, 1.0, 6, '#9aa7c2', 0, 0.5, 0));
    st.add(cyl(0.36, 0.4, 0.08, 10, '#9aa7c2', 0, 0.05, 0));
    st.position.set(x, 0, z - 1.8); group.add(st);
    seats.push({ id: 'stool-' + (i + 1), label: '스툴', x, y: 1.08, z: z - 1.8, rotY: Math.PI });
  });
  // 선반 (오른쪽 벽) + 단지들
  group.add(box(0.5, 0.16, 12, '#d79a5b', 13.6, 3.2, -2)); group.add(box(0.5, 0.16, 12, '#d79a5b', 13.6, 4.4, -2));
  for (let i = 0; i < 8; i++) {
    const c = ['#ff8fb8', '#8fd3ff', '#ffe066', '#b8f0a0'][i % 4];
    group.add(cyl(0.3, 0.3, 0.55, 10, c, 13.5, 3.56, -6.5 + i * 1.4));
    group.add(cyl(0.32, 0.32, 0.12, 10, '#ffffff', 13.5, 3.88, -6.5 + i * 1.4));
  }
  // 창문 (뒷벽 위)
  group.add(box(4.4, 2.2, 0.16, '#8fd3ff', 7.6, 4.1, -13.02, { cast: false }));
  group.add(box(4.7, 0.2, 0.22, '#ffffff', 7.6, 5.28, -13.0)); group.add(box(4.7, 0.2, 0.22, '#ffffff', 7.6, 2.92, -13.0));
  group.add(box(0.16, 2.4, 0.22, '#ffffff', 7.6, 4.1, -13.0));
  // 천장 조명
  [[-5.5, 2.5], [5.5, 2.5], [0, -6.5]].forEach(([x, z]) => {
    group.add(cyl(0.02, 0.02, 2.2, 4, '#9aa7c2', x, 6.4, z));
    group.add(cyl(0.85, 0.5, 0.5, 14, '#ffd23c', x, 5.2, z));
    group.add(sph(0.35, '#fff6c9', x, 4.95, z, null, 10, 8));
  });
  return {
    colliders: [{ x: 0, z: -3.2, hw: 2.8, hd: 1.4 }, { x: -11.6, z: -11.4, hw: 1.6, hd: 1.2 }, { x: 0, z: -12.2, hw: 12, hd: 1.2 }],
    seats,
    landmarks: [
      { id: 'stove', label: '조리대', keywords: ['조리대', '가스레인지', '냄비', '부엌', 'stove', 'cooktop', 'kitchen'], x: 0, z: -10.3, faceYaw: Math.PI },
      { id: 'island', label: '식탁', keywords: ['식탁', '아일랜드', '테이블', 'table', 'island'], x: 4.2, z: -3.2, faceYaw: -Math.PI / 2 },
      { id: 'fridge', label: '냉장고', keywords: ['냉장고', 'fridge', 'refrigerator'], x: -8.8, z: -9.4, faceYaw: Math.atan2(-11.6 - (-8.8), -11.4 - (-9.4)) },
    ],
    exit: { id: 'exit-k', label: '출구', keywords: ['출구', 'exit'], x: 0, z: 10.4, faceYaw: 0 },
  };
}

// =====================================================================
// 공간 5. 회사 (실내)
// =====================================================================
function buildOffice(group, updaters) {
  const tex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#9fb3d4'; ctx.fillRect(0, 0, w, h);
    const s = 128;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { ctx.fillStyle = (x + y) % 2 ? '#a9bbd9' : '#96abd0'; ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 440, w, 120);
  });
  group.add(groundMesh(tex));
  group.add(box(29, 7.5, 0.7, '#f3f6ff', 0, 3.75, -13.4));
  group.add(box(0.7, 7.5, 27, '#e8eeff', -14.2, 3.75, 0));
  group.add(box(0.7, 7.5, 27, '#e8eeff', 14.2, 3.75, 0));
  // 벽 포인트 스트라이프 + 로고 보드
  group.add(box(28.5, 0.35, 0.1, '#4f7cff', 0, 1.4, -13.02, { cast: false }));
  const board = new THREE.Group();
  board.add(box(7.2, 2.2, 0.18, '#22315a', 0, 0, 0));
  board.add(box(6.7, 1.7, 0.24, '#4f7cff', 0, 0, 0.02));
  board.add(makeLabelSprite('PLAY ON 3D', { bg: '#ffffff', color: '#22315a', border: '#ffe066', fontSize: 56, scale: 1.9 }));
  board.children[2].position.set(0, 0, 0.5); board.children[2].scale.set(4.4, 1.05, 1);
  board.position.set(0, 4.7, -12.95); group.add(board);
  // 바닥 유리창
  for (let i = 0; i < 4; i++) {
    group.add(box(4.6, 3.0, 0.16, i % 2 ? '#9bd8ff' : '#8fd0ff', -9 + i * 6, 3.6, -13.02, { cast: false }));
    group.add(box(0.22, 3.3, 0.24, '#ffffff', -11.4 + i * 6, 3.6, -12.98));
  }
  group.add(box(27, 0.24, 0.26, '#ffffff', 0, 2.0, -12.98));
  // 사무 책상 4개 (양옆) + 모니터 · 의자
  function desk(x, z, ry, screenColor = '#8fd3ff') {
    const d = new THREE.Group();
    d.add(box(3.0, 0.16, 1.5, '#ffffff', 0, 1.12, 0, { recv: true }));
    [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]].forEach(([lx, lz]) => d.add(box(0.14, 1.1, 0.14, '#9aa7c2', lx, 0.55, lz)));
    // 모니터
    d.add(box(0.9, 0.6, 0.08, '#22315a', 0, 1.85, -0.35));
    d.add(box(0.76, 0.46, 0.1, screenColor, 0, 1.85, -0.31));
    d.add(box(0.16, 0.28, 0.16, '#22315a', 0, 1.42, -0.35));
    // 키보드
    d.add(box(0.9, 0.06, 0.34, '#e8eeff', 0, 1.24, 0.12));
    // 머그컵
    d.add(cyl(0.13, 0.11, 0.22, 10, ['#ff8a5b', '#3ecfa0', '#ffd23c', '#ff5fa2'][Math.floor(x + z + 10) % 4], 1.0, 1.31, 0.2));
    // 서류 더미
    d.add(box(0.5, 0.22, 0.36, '#ffe9b0', -1.0, 1.31, 0.15));
    // 의자
    const ch = new THREE.Group();
    ch.add(cyl(0.52, 0.55, 0.14, 12, '#4f7cff', 0, 0.62, 0));
    ch.add(box(0.9, 0.9, 0.14, '#4f7cff', 0, 1.15, 0.42));
    ch.add(cyl(0.08, 0.08, 0.5, 6, '#9aa7c2', 0, 0.3, 0));
    ch.add(cyl(0.36, 0.4, 0.08, 10, '#9aa7c2', 0, 0.06, 0));
    ch.position.set(0, 0, 1.65); ch.rotation.y = Math.PI;
    d.add(ch);
    d.position.set(x, 0, z); d.rotation.y = ry; group.add(d);
  }
  desk(-7.2, -6.6, 0.5); desk(7.2, -6.6, -0.5); desk(-7.2, 1.2, 0.5, '#b8f0a0'); desk(7.2, 1.2, -0.5, '#ffd0e0');
  // 등록 좌석: 사무 책상 의자 4개 + 회의실 의자(앞쪽 3개) — 좌판 윗면 y = 0.69
  const seats = [];
  const addDeskChair = (dx, dz, ry, n) => {
    const cx = dx + 1.65 * Math.sin(ry); const cz = dz + 1.65 * Math.cos(ry);
    seats.push({ id: 'chair-' + n, label: '의자', x: +cx.toFixed(2), y: 0.69, z: +cz.toFixed(2), rotY: ry + Math.PI });
  };
  addDeskChair(-7.2, -6.6, 0.5, 1); addDeskChair(7.2, -6.6, -0.5, 2); addDeskChair(-7.2, 1.2, 0.5, 3); addDeskChair(7.2, 1.2, -0.5, 4);
  [[-1.6, -8.3], [0, -8.3], [1.6, -8.3]].forEach(([x, z], i) => seats.push({ id: 'meet-chair-' + (i + 1), label: '의자', x, y: 0.69, z, rotY: Math.PI }));
  // 칸막이(파티션)
  [[-7.2, -4.6], [7.2, -4.6]].forEach(([x, z]) => { const p = box(3.2, 1.7, 0.14, '#cfe0ff', x, 1.0, z); p.rotation.y = x < 0 ? 0.5 : -0.5; group.add(p); });
  // 회의실 테이블 (뒤쪽 중앙)
  const conf = new THREE.Group();
  conf.add(box(5.2, 0.2, 2.2, '#ffffff', 0, 1.1, 0, { recv: true }));
  conf.add(cyl(0.3, 0.5, 1.05, 8, '#9aa7c2', -1.8, 0.52, 0)); conf.add(cyl(0.3, 0.5, 1.05, 8, '#9aa7c2', 1.8, 0.52, 0));
  [[-1.6, -1.3], [0, -1.3], [1.6, -1.3], [-1.6, 1.3], [0, 1.3], [1.6, 1.3]].forEach(([x, z]) => {
    conf.add(cyl(0.42, 0.42, 0.14, 10, '#22315a', x, 0.62, z));
    conf.add(box(0.8, 0.7, 0.12, '#22315a', x, 1.05, z + (z > 0 ? 0.38 : -0.38)));
    conf.add(cyl(0.06, 0.06, 0.55, 5, '#9aa7c2', x, 0.3, z));
  });
  conf.add(box(0.7, 0.1, 0.5, '#22315a', 0, 1.24, 0)); // 노트북? 작은 서류
  conf.position.set(0, 0, -9.6); group.add(conf);
  // 화분 · 정수기 · 서류 캐비닛
  [[-11.6, -9.6], [11.6, -9.6], [-11.6, 5.6], [11.6, 5.6]].forEach(([x, z]) => {
    const pl = new THREE.Group();
    pl.add(cyl(0.42, 0.32, 0.7, 10, '#e2694f', 0, 0.35, 0));
    pl.add(sph(0.62, '#3fbe6a', 0, 1.25, 0, null, 9, 7));
    pl.add(sph(0.42, '#54d97a', 0.35, 1.7, 0.1, null, 9, 7));
    pl.add(sph(0.36, '#3fbe6a', -0.35, 1.6, -0.1, null, 9, 7));
    pl.position.set(x, 0, z); group.add(pl);
  });
  const cooler = new THREE.Group();
  cooler.add(box(1.0, 1.5, 1.0, '#ffffff', 0, 0.75, 0));
  cooler.add(cyl(0.42, 0.42, 1.1, 12, '#8fd3ff', 0, 2.0, 0));
  cooler.position.set(-11.8, 0, -3.6); group.add(cooler);
  const cab = new THREE.Group();
  cab.add(box(2.2, 3.4, 1.0, '#c9d5ee', 0, 1.7, 0));
  for (let i = 0; i < 4; i++) cab.add(box(1.0, 0.65, 0.06, i % 2 ? '#b8c6e4' : '#dbe4f7', i % 4 < 2 ? -0.52 : 0.52, 0.55 + Math.floor(i / 2) * 1.5 + 0.4, 0.52));
  cab.position.set(11.8, 0, -3.6); cab.rotation.y = -Math.PI / 2; group.add(cab);
  // 벽시계
  const clock = new THREE.Group();
  const cf = cyl(0.7, 0.7, 0.16, 18, '#ffffff'); cf.rotation.x = Math.PI / 2; clock.add(cf);
  const rm = M(new THREE.TorusGeometry(0.7, 0.08, 6, 18), toon('#4f7cff'), 0, 0, 0.06); clock.add(rm);
  const hh = new THREE.Group(); hh.add(box(0.07, 0.4, 0.06, '#22315a', 0, 0.16, 0.1)); clock.add(hh);
  const mh = new THREE.Group(); mh.add(box(0.06, 0.56, 0.06, '#e8483c', 0, 0.24, 0.12)); clock.add(mh);
  updaters.push((dt, t) => { hh.rotation.z = -t * 0.2; mh.rotation.z = -t * 1.4; });
  clock.position.set(-9.6, 5.2, -12.95); group.add(clock);
  // 천장 조명
  [[-6, -4], [6, -4], [-6, 5], [6, 5]].forEach(([x, z]) => {
    group.add(box(3.2, 0.16, 0.8, '#ffffff', x, 6.6, z, { cast: false }));
    group.add(box(2.9, 0.1, 0.55, '#fff6c9', x, 6.5, z, { cast: false }));
  });
  return {
    colliders: [{ x: 0, z: -9.6, hw: 2.9, hd: 1.5 }, { x: -7.2, z: -6.6, hw: 1.7, hd: 1.2 }, { x: 7.2, z: -6.6, hw: 1.7, hd: 1.2 }, { x: -7.2, z: 1.2, hw: 1.7, hd: 1.2 }, { x: 7.2, z: 1.2, hw: 1.7, hd: 1.2 }, { x: -11.8, z: -3.6, hw: 0.8, hd: 0.8 }, { x: 11.8, z: -3.6, hw: 0.8, hd: 0.8 }],
    seats,
    landmarks: [
      { id: 'conference', label: '회의실', keywords: ['회의실', '회의', '회의 테이블', 'conference', 'meeting'], x: 0, z: -7.0, faceYaw: Math.PI },
      { id: 'desk', label: '사무실 책상', keywords: ['책상', '사무실', '사무 책상', 'desk', 'office'], x: 7.2, z: 3.6, faceYaw: Math.PI },
      { id: 'cooler', label: '정수기', keywords: ['정수기', '물', 'water', 'cooler'], x: -10.2, z: -3.6, faceYaw: -Math.PI / 2 },
    ],
    exit: { id: 'exit-o', label: '출구', keywords: ['출구', 'exit'], x: 0, z: 10.4, faceYaw: 0 },
  };
}

// =====================================================================
// 공간 6. 독도 행사 맵 (대표 추천 샘플)
// =====================================================================
function buildDokdo(group, updaters) {
  // 동해 바다 (발밑 전체) — 실시간 파도·반짝임·거품 셰이더
  enhanceDokdoSea(group, updaters);

  // 행사장 섬 (플레이어가 걷는 곳): 모래 가장자리 + 잔디
  group.add(cyl(15.2, 16.4, 0.5, 36, '#ffe3a3', 0, -0.22, 0, { recv: true }));
  const grassTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7fda6b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(50,150,60,0.12)'; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 18, 0, Math.PI * 2); ctx.fill(); }
    // 가운데 길
    ctx.fillStyle = 'rgba(255,240,200,0.85)'; ctx.fillRect(w / 2 - 40, 0, 80, h);
  });
  const grass = new THREE.Mesh(new THREE.CircleGeometry(14.2, 40), new THREE.MeshToonMaterial({ map: grassTex, gradientMap: toon('#fff').gradientMap }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = 0.09; grass.receiveShadow = true; group.add(grass);

  // 독도 두 섬 (동도·서도) — 바위 질감 쌍둥이 섬 · 등대 불빛 회전 · 바람에 펄럭이는 태극기
  group.add(makeDokdoIslets(updaters));
  // 행사장 쪽 큰 태극기 (바람에 펄럭임)
  const bigFlag = new THREE.Group();
  bigFlag.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), new THREE.MeshStandardMaterial({ color: '#dfe6f2' })).translateY(2.3));
  const wf = makeWavingFlag(1.9, 1.27); wf.mesh.position.set(1.0, 3.55, 0); bigFlag.add(wf.mesh);
  bigFlag.position.set(-10.4, 0, 6.6); group.add(bigFlag);
  updaters.push((dt, t) => wf.update(t));

  // 독도 배너 스테이지 (뒤쪽) — 간판을 높이고, 말풍선에 가리지 않게 크기 제한(cap) 적용
  const stage = new THREE.Group();
  stage.add(box(11, 0.5, 3.2, '#ffd23c', 0, 0.25, 0, { recv: true }));
  stage.add(box(11.2, 0.18, 3.4, '#ffffff', 0, 0.58, 0));
  [-4.8, 4.8].forEach((x) => stage.add(cyl(0.14, 0.16, 8.0, 8, '#ffffff', x, 4.0, -1.2)));
  stage.add(box(10.2, 2.2, 0.4, '#e8483c', 0, 5.7, -1.2));
  const bannerText = makeLabelSprite(t('🇰🇷 독도 행사'), { bg: '#e8483c', color: '#ffffff', border: '#ffe066', fontSize: 72, scale: 1.35, cap: { maxH: 0.16, maxW: 0.5 } });
  bannerText.position.set(0, 5.7, -0.86); stage.add(bannerText);
  stage.add(box(10.4, 0.24, 0.5, '#ffe066', 0, 6.95, -1.18));
  stage.add(box(10.4, 0.24, 0.5, '#ffe066', 0, 4.45, -1.18));
  // 바닥 문구는 앞 캐릭터에 가려졌으므로 빨간 간판 바로 아래 띄우는 현수막으로 올림
  const bannerText2 = makeLabelSprite(t('독도는 우리 땅 · 골든벨 이벤트'), { bg: '#ffffff', color: '#e8483c', border: '#ffd23c', fontSize: 44, scale: 0.72, cap: { maxH: 0.085, maxW: 0.52 } });
  bannerText2.position.set(0, 3.95, -0.86); stage.add(bannerText2);
  stage.position.set(0, 0, -9.6); group.add(stage);

  // 독도 골든벨 특별 퀴즈 부스 (중앙)
  const kiosk = new THREE.Group();
  kiosk.add(cyl(1.9, 2.05, 0.22, 22, '#ffe066', 0, 0.11, 0));
  const ring = M(new THREE.TorusGeometry(1.7, 0.09, 8, 30), basicMat('#ffb400'), 0, 0.22, 0); ring.rotation.x = Math.PI / 2; kiosk.add(ring);
  kiosk.add(cyl(0.9, 1.1, 1.0, 14, '#e8483c', 0, 0.72, 0));
  kiosk.add(sph(0.62, '#ffd23c', 0, 1.95, 0, null, 14, 10)); // 금빛 종
  kiosk.add(cyl(0.12, 0.12, 0.3, 8, '#8a5a2c', 0, 1.42, 0));
  kiosk.add(sph(0.16, '#8a5a2c', 0, 1.28, 0, null, 8, 6));
  const nameS = makeLabelSprite(t('🇰🇷 독도 골든벨'), { bg: '#ffffff', color: '#c8322a', border: '#ffd23c', fontSize: 50, scale: 0.8, cap: { maxH: 0.1, maxW: 0.36 } });
  nameS.position.set(0, 3.15, 0); kiosk.add(nameS);
  const arrow = cone(0.34, 0.6, 4, '#ffd23c', 0, 3.95, 0); arrow.rotation.x = Math.PI; kiosk.add(arrow);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 2.3; hit.userData.specialId = 'dokdoQuiz'; kiosk.add(hit);
  kiosk.position.set(0, 0, -4.6); group.add(kiosk);
  updaters.push((dt, t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * 0.05); arrow.position.y = 3.95 + Math.sin(t * 3) * 0.14; kiosk.rotation.y = Math.sin(t * 0.6) * 0.06; });

  // 독도 표석 — 트랙 부스 뒤에 있어 가려졌으므로, 부스가 없는 왼쪽 앞 빈 자리로 옮겨 어느 각도에서나 보이게
  const stone = new THREE.Group();
  stone.add(box(2.4, 1.5, 0.6, '#b9c3d6', 0, 0.85, 0));
  stone.add(cyl(1.5, 1.6, 0.3, 10, '#8f9bb3', 0, 0.15, 0));
  const st = makeLabelSprite(t('독도'), { bg: '#ffffff', color: '#22315a', border: '#4f9dff', fontSize: 66, scale: 0.95, cap: { maxH: 0.12, maxW: 0.42 } });
  st.position.set(0, 1.5, 0.5); stone.add(st);
  stone.position.set(-5.9, 0, 2.2); stone.rotation.y = 0.28; group.add(stone);

  const ferry = new THREE.Group();
  ferry.add(box(4.0, 0.8, 1.4, '#ffffff', 0, 0.35, 0));
  ferry.add(box(2.6, 0.8, 1.15, '#4f9dff', 0, 1.05, -0.1));
  ferry.add(cyl(0.08, 0.08, 2.0, 6, '#e8483c', 1.1, 2.1, -0.1));
  ferry.add(box(0.9, 0.5, 0.05, '#e8483c', 1.55, 2.4, -0.1));
  ferry.position.set(9.6, 0.1, -12.8); group.add(ferry);
  updaters.push((dt, t) => { ferry.position.y = 0.1 + Math.sin(t * 1.3) * 0.14; ferry.rotation.z = Math.sin(t * 1.1) * 0.04; ferry.position.x = 9.6 + Math.sin(t * 0.3) * 1.2; });

  const gulls = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const wl = box(0.7, 0.06, 0.26, '#ffffff', -0.34, 0, 0); const wr = box(0.7, 0.06, 0.26, '#ffffff', 0.34, 0, 0);
    g.add(wl, wr, sph(0.13, '#ffffff', 0, 0, 0, null, 8, 6));
    group.add(g); gulls.push({ g, wl, wr, r: 8 + i * 2.4, y: 6.5 + i * 1.2, off: i * 1.3 });
  }
  updaters.push((dt, t) => { gulls.forEach((x) => { const a = t * 0.32 + x.off; x.g.position.set(Math.cos(a) * x.r, x.y + Math.sin(t * 2 + x.off) * 0.4, -10 + Math.sin(a) * 3.5); x.g.rotation.y = -a; x.wl.rotation.z = Math.sin(t * 7 + x.off) * 0.55; x.wr.rotation.z = -Math.sin(t * 7 + x.off) * 0.55; }); });

  // 태극기 게양대 · 꽃
  group.add(flagPole(-10.8, 4.2)); group.add(flagPole(10.8, 4.2));
  for (let i = 0; i < 18; i++) {
    const f = makeFlower(['#ff7aa8', '#ffe066', '#ffffff'][i % 3]);
    const a = (i / 18) * Math.PI * 2;
    f.position.set(Math.cos(a) * 11.6, 0, Math.sin(a) * 9.6);
    group.add(f);
  }
  // 울타리 대신 섬 가장자리 돌 + 벤치 2개 (좌판 윗면 y = 0.63 · 무대 쪽을 바라보고 앉음)
  const seats = [];
  [[-6.4, 6.2], [6.4, 6.2]].forEach(([x, z], i) => { addBench(group, x, z, Math.PI); seats.push({ id: 'bench-' + (i + 1), label: '벤치', x, y: 0.63, z, rotY: Math.PI }); });
  return {
    colliders: [
      { x: 0, z: -4.6, r: 1.5 }, { x: 0, z: -9.6, hw: 5.6, hd: 1.8 }, { x: -5.9, z: 2.2, r: 1.3 },
      { x: -6.4, z: 6.2, hw: 1.25, hd: 0.42 }, { x: 6.4, z: 6.2, hw: 1.25, hd: 0.42 },
    ],
    seats,
    landmarks: [
      { id: 'stage', label: '무대', keywords: ['무대', '단상', '무대 앞', 'stage'], x: 0, z: -7.0, faceYaw: Math.PI },
      { id: 'stele', label: '비석', keywords: ['비석', '표석', '독도 표석', '돌', 'stone', 'stele', 'monument'], x: -5.38, z: 4.03, faceYaw: Math.atan2(-5.9 - (-5.38), 2.2 - 4.03) },
    ],
    exit: { id: 'exit-d', label: '출구', keywords: ['출구', 'exit'], x: 0, z: 10.1, faceYaw: 0 },
    radius: 13.2,
  };
}

// =====================================================================
// 게임 부스 (선택한 게임이 공간에 자동 설치됨)
// =====================================================================
export function buildBooth(gameId, slot, index = 0) {
  const g = GAME_MAP[gameId];
  const group = new THREE.Group();
  const color = g ? g.color : '#4f9dff';
  const tint = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.72).getStyle();

  // 발판 + 반짝 링
  group.add(cyl(1.85, 2.0, 0.2, 24, tint, 0, 0.1, 0, { recv: true }));
  const ring = M(new THREE.TorusGeometry(1.62, 0.08, 8, 36), basicMat(color), 0, 0.24, 0);
  ring.rotation.x = Math.PI / 2; group.add(ring);

  // 게임별 미니 설치물
  if (gameId === 'run100') {
    group.add(box(2.6, 0.12, 1.35, '#e2694f', 0, 0.28, 0));
    for (let i = 0; i < 3; i++) group.add(box(0.06, 0.14, 1.3, '#ffffff', -0.7 + i * 0.7, 0.3, 0));
    [-1.05, 1.05].forEach((x) => group.add(cyl(0.07, 0.07, 1.9, 6, '#ffffff', x, 1.25, -0.55)));
    group.add(box(2.4, 0.3, 0.16, '#ffd23c', 0, 2.2, -0.55));
    const f = box(0.55, 0.55, 0.06, '#22315a', 1.0, 1.85, -0.45); f.rotation.z = 0.3; group.add(f);
    group.add(sph(0.26, '#ffd23c', 0.2, 0.78, 0.15, null, 10, 8));
  } else if (gameId === 'hurdle') {
    [[-0.7, 0.1], [0.7, 0.45]].forEach(([x, z]) => {
      const h = new THREE.Group();
      h.add(cyl(0.05, 0.05, 1.1, 6, '#ffffff', -0.55, 0.55, 0)); h.add(cyl(0.05, 0.05, 1.1, 6, '#ffffff', 0.55, 0.55, 0));
      h.add(box(1.3, 0.22, 0.08, '#ffa62b', 0, 1.0, 0)); h.add(box(1.3, 0.16, 0.09, '#ffffff', 0, 0.82, 0));
      h.position.set(x, 0.24, z); group.add(h);
    });
    group.add(cyl(0.3, 0.4, 0.16, 10, '#ffe066', 0, 0.35, 0.6));
  } else if (gameId === 'relay') {
    group.add(cyl(0.7, 0.85, 1.4, 12, '#ffd23c', 0, 0.9, 0));
    group.add(cyl(0.76, 0.76, 0.16, 12, '#ffffff', 0, 1.66, 0));
    const baton = cyl(0.14, 0.14, 1.5, 10, '#4f9dff', 0, 2.2, 0); baton.rotation.z = 0.6; group.add(baton);
    const band = cyl(0.17, 0.17, 0.28, 10, '#ffffff', -0.42, 2.53, 0); band.rotation.z = 0.6; group.add(band);
    group.add(cyl(0.55, 0.55, 0.1, 16, '#ffffff', 0, 2.85, 0));
    group.add(sph(0.16, '#ffd23c', 0, 2.95, 0.52, null, 8, 6));
  } else if (gameId === 'gourd') {
    [-0.75, 0.75].forEach((x) => group.add(cyl(0.07, 0.09, 1.9, 7, '#a8714a', x, 1.15, -0.3)));
    group.add(box(2.1, 0.14, 0.16, '#c98a54', 0, 2.1, -0.3));
    [[-0.62, '#ffa62b'], [0, '#ff7a3c'], [0.62, '#ffd23c']].forEach(([x, c], i) => {
      group.add(cyl(0.04, 0.04, 0.3, 5, '#7a8a4a', x, 1.93, -0.3));
      const gd = sph(0.3, c, x, 1.55, -0.3, null, 10, 8); gd.scale.set(1, 1.15, 1); group.add(gd);
      group.add(sph(0.07, '#7a8a4a', x, 1.88, -0.3, null, 6, 5));
      gd.userData.bob = i;
    });
    group.add(sph(0.26, '#4f9dff', 0.9, 0.45, 0.7, null, 10, 8));
  } else if (gameId === 'escape') {
    group.add(box(2.1, 2.7, 0.3, '#8a5a3c', 0, 1.55, -0.45));
    group.add(box(1.7, 2.35, 0.34, '#c98a54', 0, 1.45, -0.4));
    group.add(box(0.86, 0.85, 0.36, '#b87a48', 0, 2.0, -0.38)); group.add(box(0.86, 0.85, 0.36, '#b87a48', 0, 1.05, -0.38));
    group.add(sph(0.11, '#ffd23c', 0.48, 1.45, -0.2, null, 8, 6));
    group.add(cyl(0.14, 0.14, 0.06, 10, '#ffd23c', 0.5, 1.1, -0.19));
    group.add(box(0.5, 0.62, 0.08, '#ffe066', -0.95, 1.7, -0.15));
  } else if (gameId === 'cooking') {
    // 냄비 + 도마 + 재료
    group.add(cyl(0.85, 0.7, 0.7, 16, '#3a4457', 0, 0.62, 0));
    group.add(cyl(0.8, 0.8, 0.1, 16, '#e8483c', 0, 0.98, 0));
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.5, 6), toon('#ffd23c')).translateX(-0.9).translateY(0.5));
    group.add(sph(0.2, '#f6e3c0', -0.9, 1.1, 0, null, 8, 6));
    group.add(box(1.4, 0.12, 0.9, '#f7f1e4', 0.9, 0.42, 0.3));
    group.add(sph(0.16, '#61c75a', 0.9, 0.56, 0.3, null, 8, 6));
  } else if (gameId === 'convenience') {
    // 계산대 + POS + 바구니
    group.add(box(1.9, 0.9, 0.9, '#f0d7b4', 0, 0.45, 0));
    group.add(box(0.9, 0.62, 0.1, '#8fe0ff', 0, 1.1, -0.3));
    group.add(box(0.9, 0.62, 0.06, '#33405c', 0, 1.1, -0.37));
    group.add(box(1.0, 0.36, 0.6, '#ff9f43', 0.9, 0.8, 0.35));
    group.add(sph(0.16, '#fff2c9', 0.9, 1.02, 0.35, null, 8, 6));
  } else if (gameId === 'basketball') {
    // 골대 + 농구공
    group.add(box(1.7, 1.1, 0.12, '#ffffff', 0, 2.3, -0.35));
    const rimB = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 20), basicMat('#ff7a1a')); rimB.rotation.x = Math.PI / 2; rimB.position.set(0, 1.95, 0); group.add(rimB);
    group.add(cyl(0.07, 0.08, 2.0, 8, '#8a94a8', 0, 1.0, -0.6));
    group.add(sph(0.26, '#f08a2b', 0.6, 0.5, 0.6, null, 12, 9));
  } else if (gameId === 'soccer') {
    // 골대 + 공
    [-0.8, 0.8].forEach((x) => group.add(cyl(0.08, 0.08, 1.6, 8, '#ffffff', x, 0.9, -0.3)));
    const barS = box(1.75, 0.12, 0.12, '#ffffff', 0, 1.68, -0.3); group.add(barS);
    group.add(sph(0.24, '#ffffff', 0, 0.5, 0.6, null, 12, 9));
  } else if (gameId === 'swimming') {
    // 물결 + 출발대
    const poolB = box(2.2, 0.12, 1.6, '#2fb6e8', 0, 0.24, 0); group.add(poolB);
    group.add(box(0.8, 0.3, 0.7, '#ffffff', 0, 0.5, -0.4));
    group.add(sph(0.2, '#ff8a5b', 0.2, 0.55, 0.5, null, 8, 6));
  } else if (gameId === 'bowling') {
    // 핀 3개 + 공
    [[-0.35, -0.4], [0.35, -0.4], [0, -0.9]].forEach(([x, z]) => { group.add(cyl(0.1, 0.15, 0.5, 8, '#ffffff', x, 0.45, z)); group.add(sph(0.11, '#ffffff', x, 0.74, z, null, 8, 6)); group.add(cyl(0.11, 0.11, 0.08, 8, '#e8483c', x, 0.36, z)); });
    group.add(sph(0.24, '#4f5bd5', 0.2, 0.5, 0.7, null, 12, 9));
  } else {
    group.add(sph(0.5, color, 0, 1.1, 0, null, 12, 9));
  }

  // 떠 있는 이름표 + 화살표 (가까이 가서도 너무 커지지 않게 최대 크기 제한 — 방탈출 말풍선 등)
  const label = makeLabelSprite(`${g ? g.emoji + ' ' + t(g.name) : gameId}`, { bg: '#ffffff', color: '#22315a', border: color, fontSize: 48, scale: 0.86, cap: { maxH: 0.1, maxW: 0.4 } });
  label.position.set(0, 4.05, 0); group.add(label);
  const arrow = cone(0.32, 0.58, 4, color, 0, 3.1, 0); arrow.rotation.x = Math.PI; group.add(arrow);

  // 클릭 영역 (투명)
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 4.6, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 2.3; hit.userData.gameId = gameId; hit.name = 'booth-hit-' + gameId; group.add(hit);
  group.traverse((o) => { if (o.isMesh && !o.userData.gameId) o.userData.gameId = gameId; });

  group.position.set(slot.x, 0, slot.z);
  group.rotation.y = Math.atan2(-slot.x, -slot.z);
  group.userData.gameId = gameId;

  const update = (dt, t) => {
    ring.scale.setScalar(1 + Math.sin(t * 2.6 + index) * 0.055);
    arrow.position.y = 3.1 + Math.sin(t * 3 + index) * 0.14;
    arrow.rotation.y += dt * 1.2;
  };
  return { group, update, x: slot.x, z: slot.z, gameId, label };
}

// =====================================================================
// 공간 7. 독도는 한글땅 최종 행사장 (의왕시 × 의왕시 독도사랑회)
//   - 대형 메인 무대 + LED 스크린, 로고 자리 2개(승인본 교체 슬롯)
//   - 참가자 집결 광장, 독도 홍보관, 기념사진 포토존, 명예 방문 인증서 발급소
// =====================================================================
function logoBoardTexture(title, color, dataUrl) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  function drawPlaceholder() {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.setLineDash([18, 12]);
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
    ctx.setLineDash([]);
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 44px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(title + ' 로고 자리', c.width / 2, c.height / 2 - 30);
    ctx.font = '800 34px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = color;
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(c.width / 2 - 150, c.height / 2 + 16, 300, 70);
    ctx.fillText('[승인본 교체]', c.width / 2, c.height / 2 + 54);
    tex.needsUpdate = true;
  }
  drawPlaceholder();
  if (dataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      const s = Math.min((c.width - 40) / img.width, (c.height - 40) / img.height);
      const w = img.width * s; const h = img.height * s;
      ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      tex.needsUpdate = true;
    };
    img.src = dataUrl;
  }
  return tex;
}

function buildDokdoVenue(group, updaters, opts = {}) {
  const logos = opts.logos || {};
  // 바다
  const seaTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2aa4e6'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = ['rgba(255,255,255,0.35)', 'rgba(160,230,255,0.5)', 'rgba(0,90,160,0.2)'][i % 3];
      ctx.lineWidth = 3 + Math.random() * 4;
      const x = Math.random() * w, y = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 22, y - 8, x + 44, y); ctx.quadraticCurveTo(x + 66, y + 8, x + 88, y); ctx.stroke();
    }
  }, { repeat: [7, 7] });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), new THREE.MeshToonMaterial({ map: seaTex, gradientMap: toon('#fff').gradientMap }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0.02; sea.receiveShadow = true; group.add(sea);
  updaters.push((dt) => { seaTex.offset.x += dt * 0.04; seaTex.offset.y += dt * 0.03; });
  // 실시간 파도 셰이더 바다 (기존 바다 위를 덮어 반짝이는 물결)
  const shaderSea = enhanceDokdoSea(group, updaters);

  // 행사장 섬 바닥 (모래 가장자리 + 광장 타일)
  group.add(cyl(15.0, 16.2, 0.5, 40, '#ffe3a3', 0, -0.22, 0, { recv: true }));
  const plazaTex = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#a0bae4'; ctx.fillRect(0, 0, w, h);
    // 타일격자
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { ctx.fillStyle = (x + y) % 2 ? '#a6bfe8' : '#9cb7e2'; ctx.fillRect(x * 64, y * 64, 64, 64); }
    // 중앙 집결 광장 원형 무늬 (태극 모티프)
    ctx.save(); ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8483c'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, 228, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#20408f'; ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8483c'; ctx.font = '900 86px "Pretendard","Apple SD Gothic Neo",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DOKDO', 0, -12);
    ctx.fillStyle = '#20408f'; ctx.font = '900 34px sans-serif'; ctx.fillText('GLOBAL FESTIVAL', 0, 46);
    ctx.restore();
  });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(13.6, 48), new THREE.MeshBasicMaterial({ map: plazaTex }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.09; plaza.receiveShadow = true; group.add(plaza);
  // 독도 쌍둥이 섬(바위 질감) · 등대 회전 불빛 · 펄럭이는 태극기 · 선착장 · 갈매기 · 거품 (로고 자리 슬롯은 그대로 유지)
  enhanceDokdoVenue(group, updaters);

  // ---- 메인 무대 + LED 스크린 ----
  const stage = new THREE.Group();
  stage.add(box(15, 1.0, 5.2, '#22315a', 0, 0.5, 0, { recv: true }));
  stage.add(box(15.4, 0.24, 5.6, '#ffd23c', 0, 1.1, 0));
  // 무대 계단
  stage.add(box(4.4, 0.34, 1.0, '#c9d5ee', 0, 0.17, 3.0)); stage.add(box(4.4, 0.34, 0.6, '#e3ecff', 0, 0.5, 2.7));
  // 무대 뒤 월 + 기둥
  stage.add(box(16, 7.6, 0.6, '#16224a', 0, 4.8, -2.2));
  [-7.7, 7.7].forEach((x) => stage.add(box(0.5, 8.2, 0.5, '#4f7cff', x, 4.1, 2.2)));
  stage.add(box(16.2, 0.7, 0.7, '#4f7cff', 0, 8.3, 2.2));
  // LED 스크린 (애니메이션)
  const ledC = document.createElement('canvas'); ledC.width = 1024; ledC.height = 448;
  const lctx = ledC.getContext('2d');
  const ledTex = new THREE.CanvasTexture(ledC); ledTex.colorSpace = THREE.SRGBColorSpace;
  function drawLED(t) {
    const w = ledC.width, h = ledC.height;
    const g = lctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0b2a6b'); g.addColorStop(0.55, '#1256b8'); g.addColorStop(1, '#0e8f7a');
    lctx.fillStyle = g; lctx.fillRect(0, 0, w, h);
    lctx.strokeStyle = 'rgba(255,255,255,0.18)'; lctx.lineWidth = 2;
    for (let y = 0; y < h; y += 24) { lctx.beginPath(); lctx.moveTo(0, y); lctx.lineTo(w, y); lctx.stroke(); }
    lctx.fillStyle = '#ffe066'; lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
    lctx.font = '900 74px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    // 🇰🇷 이모지 대신 캔버스에 직접 그린 태극기 + 제목
    const ledTitle = '독도는 한글땅';
    const ledTW = lctx.measureText(ledTitle).width;
    drawTaegeukgi(lctx, w / 2 - ledTW / 2 - 52, 106, 92);
    lctx.fillText(ledTitle, w / 2 + 54, 106);
    lctx.fillStyle = '#ffffff'; lctx.font = '800 42px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    lctx.fillText('의왕시 × 의왕시 독도사랑회', w / 2, 178);
    lctx.fillStyle = '#9fe8ff'; lctx.font = '700 32px "Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
    lctx.fillText('인천공항 · 제주도 · 부산 3개 출발지 → 관광지 3곳 → 울릉도 → 독도 행사장', w / 2, 236);
    // 하단 흐르는 안내 문구
    lctx.save(); lctx.beginPath(); lctx.rect(0, 296, w, 74); lctx.clip();
    lctx.fillStyle = 'rgba(0,0,0,0.35)'; lctx.fillRect(0, 296, w, 74);
    lctx.fillStyle = '#ffe066'; lctx.font = '900 40px "Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif'; lctx.textAlign = 'left';
    const msg = '독도는 우리 땅   ★   환영합니다, 글로벌 탐험가 여러분!   ★   미션을 완료하고 명예 방문 인증서를 받아 가세요!   ★   함께 지켜요, 독도   ★   ';
    const tw = lctx.measureText(msg).width;
    const x = -((t * 90) % tw);
    lctx.fillText(msg, x, 336); lctx.fillText(msg, x + tw, 336);
    lctx.restore();
    // 진행 점 장식
    for (let i = 0; i < 12; i++) { lctx.fillStyle = i % 2 ? '#ff5fa2' : '#5fe0ff'; lctx.beginPath(); lctx.arc(70 + i * 80, 404, 9 + Math.sin(t * 4 + i) * 3, 0, Math.PI * 2); lctx.fill(); }
    ledTex.needsUpdate = true;
  }
  drawLED(0);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 5.4), new THREE.MeshBasicMaterial({ map: ledTex }));
  led.position.set(0, 4.9, -1.78); stage.add(led);
  stage.add(box(12.9, 5.9, 0.2, '#0b1530', 0, 4.9, -2.0));
  let ledAcc = 0;
  updaters.push((dt, t) => { ledAcc += dt; if (ledAcc > 0.07) { ledAcc = 0; drawLED(t); } });
  // 무대 조명 · 스피커
  [[-6.6, 2.2], [6.6, 2.2]].forEach(([x, z]) => {
    const sp = box(1.3, 2.4, 1.1, '#1b2550', x, 2.3, z); stage.add(sp);
    const spkCone = cyl(0.5, 0.5, 0.3, 14, '#33406b', x, 2.6, z + 0.6); spkCone.rotation.x = Math.PI / 2; stage.add(spkCone);
    const spkCone2 = cyl(0.34, 0.34, 0.32, 14, '#4f7cff', x, 1.8, z + 0.6); spkCone2.rotation.x = Math.PI / 2; stage.add(spkCone2);
  });
  // 상단 배너 (크기 제한 cap — 가까이 가도 화면을 가리지 않음)
  const topBanner = makeLabelSprite(t('🇰🇷 독도는 한글땅'), { bg: '#e8483c', color: '#ffffff', border: '#ffe066', fontSize: 72, scale: 1.15, cap: { maxH: 0.14, maxW: 0.52 } });
  topBanner.position.set(0, 10.3, 1.6); stage.add(topBanner);
  const subBanner = makeLabelSprite(t('의왕시 × 의왕시 독도사랑회'), { bg: '#ffffff', color: '#0e5a8a', border: '#5fe0ff', fontSize: 46, scale: 0.62, cap: { maxH: 0.075, maxW: 0.42 } });
  subBanner.position.set(0, 8.05, 2.7); stage.add(subBanner);
  stage.position.set(0, 0, -10.2); group.add(stage);
  // 무대 앞 스포트라이트 점
  const spots = [];
  [-5.5, 0, 5.5].forEach((x, i) => { const s = sph(0.28, basicMat(['#ffe066', '#5fe0ff', '#ff5fa2'][i]), x, 1.2, -7.4); spots.push(s); group.add(s); });
  updaters.push((dt, t) => { spots.forEach((s, i) => { s.position.y = 1.2 + Math.sin(t * 2 + i) * 0.15; }); });

  // ---- 로고 자리 2개 (승인본 교체 슬롯) ----
  const logoSpecs = [
    { key: 'uiwang', title: '의왕시', x: -10.6, color: '#0e6bd6' },
    { key: 'dokdoLove', title: '독도사랑회', x: 10.6, color: '#e8483c' },
  ];
  logoSpecs.forEach((L) => {
    const board = new THREE.Group();
    board.add(cyl(0.09, 0.11, 3.2, 8, '#ffffff', -1.7, 1.6, 0)); board.add(cyl(0.09, 0.11, 3.2, 8, '#ffffff', 1.7, 1.6, 0));
    board.add(box(4.4, 2.8, 0.22, '#ffffff', 0, 3.9, 0));
    board.add(box(4.6, 0.2, 0.3, L.color, 0, 5.35, 0)); board.add(box(4.6, 0.2, 0.3, L.color, 0, 2.45, 0));
    const tex = logoBoardTexture(L.title, L.color, logos[L.key] && logos[L.key].dataUrl);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.56), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, 3.9, 0.13); board.add(face);
    const tag = makeLabelSprite(`${L.title} 로고 자리 [승인본 교체]`, { bg: '#ffffff', color: L.color, border: L.color, fontSize: 38, scale: 0.47, cap: { maxH: 0.065, maxW: 0.3 } });
    tag.position.set(0, 5.95, 0); board.add(tag);
    board.position.set(L.x, 0, -7.6); board.rotation.y = Math.atan2(-L.x, 7.6);
    group.add(board);
  });

  // ---- 명예 방문 인증서 발급소 (중앙 부스) ----
  const kiosk = new THREE.Group();
  kiosk.add(cyl(1.8, 1.95, 0.22, 24, '#e6fff8', 0, 0.11, 0));
  const kring = M(new THREE.TorusGeometry(1.6, 0.09, 8, 30), basicMat('#1fb573'), 0, 0.24, 0); kring.rotation.x = Math.PI / 2; kiosk.add(kring);
  kiosk.add(box(1.6, 1.1, 1.0, '#1fb573', 0, 0.75, 0));
  kiosk.add(box(1.7, 0.16, 1.1, '#ffffff', 0, 1.35, 0));
  // 상장(두루마리) 모형
  kiosk.add(cyl(0.22, 0.22, 1.1, 12, '#fff6d6', -0.4, 2.05, 0)); kiosk.add(cyl(0.26, 0.26, 0.14, 12, '#ffd23c', -0.4, 2.62, 0)); kiosk.add(cyl(0.26, 0.26, 0.14, 12, '#ffd23c', -0.4, 1.48, 0));
  kiosk.add(sph(0.34, '#ffd23c', 0.62, 2.05, 0, null, 12, 9));
  for (let i = 0; i < 2; i++) { const rb = box(0.12, 0.42, 0.08, '#e8483c', 0.62, 1.62, 0.05 + i * 0.11); rb.rotation.z = i ? 0.35 : -0.35; kiosk.add(rb); }
  const kl = makeLabelSprite('🎓 명예 방문 인증서 발급소', { bg: '#ffffff', color: '#0d7a44', border: '#1fb573', fontSize: 48, scale: 0.6, cap: { maxH: 0.085, maxW: 0.4 } }); kl.position.set(0, 3.45, 0); kiosk.add(kl);
  const ka = cone(0.32, 0.56, 4, '#1fb573', 0, 4.25, 0); ka.rotation.x = Math.PI; kiosk.add(ka);
  const khit = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 4.4, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); khit.position.y = 2.2; khit.userData.specialId = 'certKiosk'; kiosk.add(khit);
  kiosk.position.set(0, 0, 0.8); group.add(kiosk);
  updaters.push((dt, t) => { kring.scale.setScalar(1 + Math.sin(t * 3) * 0.05); ka.position.y = 4.25 + Math.sin(t * 3) * 0.13; kiosk.rotation.y = Math.sin(t * 0.6) * 0.08; });

  // ---- 독도 홍보관 (왼쪽) ----
  const pr = new THREE.Group();
  pr.add(cyl(2.5, 2.7, 0.24, 20, '#dff3ff', 0, 0.12, 0));
  [[-1.9, -1.3], [1.9, -1.3], [-1.9, 1.3], [1.9, 1.3]].forEach(([x, z]) => pr.add(cyl(0.1, 0.12, 3.0, 8, '#ffffff', x, 1.5, z)));
  pr.add(box(4.6, 0.32, 3.4, '#4f7cff', 0, 3.15, 0)); pr.add(box(4.9, 0.2, 3.7, '#ffffff', 0, 3.34, 0));
  // 전시 패널 2개
  pr.add(box(2.0, 1.5, 0.14, '#ffffff', -1.0, 1.55, -0.4));
  pr.add(box(1.7, 1.2, 0.16, '#8fd3ff', -1.0, 1.55, -0.36));
  pr.add(box(2.0, 1.5, 0.14, '#ffffff', 1.0, 1.55, -0.4));
  pr.add(box(1.7, 1.2, 0.16, '#b8f0a0', 1.0, 1.55, -0.36));
  const pl = makeLabelSprite('🏛️ 독도 홍보관', { bg: '#ffffff', color: '#2148b8', border: '#4f7cff', fontSize: 48, scale: 0.78, cap: { maxH: 0.09, maxW: 0.34 } }); pl.position.set(0, 4.05, 0); pr.add(pl);
  const pa = cone(0.3, 0.54, 4, '#4f7cff', 0, 4.8, 0); pa.rotation.x = Math.PI; pr.add(pa);
  const phit = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 4.2, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); phit.position.y = 2.1; phit.userData.specialId = 'prHall'; pr.add(phit);
  pr.position.set(-8.8, 0, 2.4); pr.rotation.y = 0.75; group.add(pr);
  updaters.push((dt, t) => { pa.position.y = 4.8 + Math.sin(t * 3 + 1) * 0.13; });

  // ---- 기념사진 포토존 (오른쪽) ----
  const pz = new THREE.Group();
  pz.add(cyl(2.5, 2.7, 0.24, 20, '#ffe9f4', 0, 0.12, 0));
  // 거대한 포토 프레임
  pz.add(box(4.0, 0.4, 0.4, '#ff5fa2', 0, 4.6, 0)); pz.add(box(4.0, 0.4, 0.4, '#ff5fa2', 0, 0.45, 0));
  pz.add(box(0.4, 4.6, 0.4, '#ff5fa2', -1.9, 2.5, 0)); pz.add(box(0.4, 4.6, 0.4, '#ff5fa2', 1.9, 2.5, 0));
  pz.add(box(3.6, 0.14, 0.46, '#ffd23c', 0, 4.6, 0.02)); pz.add(box(3.6, 0.14, 0.46, '#ffd23c', 0, 0.45, 0.02));
  // 주인공 자리 표시 원 + 소품
  pz.add(cyl(0.9, 0.9, 0.06, 16, '#ffd23c', 0, 0.3, 0.2));
  const bigD = makeLabelSprite('DOKDO', { bg: '#ffffff', color: '#e8483c', border: '#ffd23c', fontSize: 64, scale: 0.85, cap: { maxH: 0.095, maxW: 0.36 } }); bigD.position.set(0, 4.75, 0); pz.add(bigD);
  pz.add(sph(0.5, '#e8483c', 1.55, 1.15, 0.3, null, 12, 9));
  const pzl = makeLabelSprite('📸 기념사진 포토존', { bg: '#ffffff', color: '#c2185b', border: '#ff5fa2', fontSize: 48, scale: 0.62, cap: { maxH: 0.085, maxW: 0.34 } }); pzl.position.set(0, 6.05, 0); pz.add(pzl);
  const pza = cone(0.3, 0.54, 4, '#ff5fa2', 0, 7.05, 0); pza.rotation.x = Math.PI; pz.add(pza);
  const zhit = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.8, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zhit.position.y = 2.4; zhit.userData.specialId = 'photoZone'; pz.add(zhit);
  pz.position.set(8.8, 0, 2.4); pz.rotation.y = -0.75; group.add(pz);
  updaters.push((dt, t) => { pza.position.y = 7.05 + Math.sin(t * 3 + 2) * 0.13; });

  // ---- 참가자 집결 광장 장식: 입장 아치 · 태극기 · 깃발 줄 · 화분 · 벤치 ----
  // 입구 웰컴 사인 (작게, 왼쪽 뒤편)
  const welcome = makeLabelSprite('🇰🇷 독도는 한글땅에 오신 것을 환영합니다', { bg: '#ffffff', color: '#c8322a', border: '#ffd23c', fontSize: 44, scale: 0.62, cap: { maxH: 0.085, maxW: 0.56 } });
  welcome.position.set(-9.2, 4.6, 9.4); group.add(welcome);
  [[-11.4, -5.2], [11.4, -5.2], [-6.8, 9.2], [6.8, 9.2]].forEach(([x, z]) => group.add(flagPole(x, z)));
  // 현수막 기둥 사이 깃발 줄
  for (let i = 0; i < 15; i++) {
    const fl = cone(0.26, 0.5, 4, ['#ff5fa2', '#ffd23c', '#4f9dff', '#3ecfa0', '#ff8a5b'][i % 5], -7 + i, 4.4 - Math.abs(7 - i) * 0.22, 9.6); fl.rotation.x = Math.PI; group.add(fl);
  }
  // 화분 · 벤치
  [[-4.8, 7.2], [4.8, 7.2], [-10.4, 6.6], [10.4, 6.6]].forEach(([x, z]) => {
    const pot = new THREE.Group(); pot.add(cyl(0.5, 0.38, 0.7, 10, '#e2694f', 0, 0.35, 0)); pot.add(sph(0.72, '#3fbe6a', 0, 1.25, 0, null, 9, 7)); pot.add(sph(0.46, '#54d97a', 0.4, 1.6, 0.1, null, 9, 7));
    pot.position.set(x, 0, z); group.add(pot);
  });
  // 광장 벤치 2개 (좌판 윗면 y = 0.63 · 무대 쪽을 바라보고 앉음)
  const seats = [];
  [[-4.6, 10.6], [4.6, 10.6]].forEach(([x, z], i) => { addBench(group, x, z, Math.PI); seats.push({ id: 'bench-' + (i + 1), label: '벤치', x, y: 0.63, z, rotY: Math.PI }); });
  // 배경: 독도 두 섬 + 등대 + 배 + 갈매기
  function islet(x, z, scale, lighthouse) {
    const g = new THREE.Group();
    g.add(cyl(2.6, 4.4, 3.4, 7, '#8f9bb3', 0, 1.7, 0)); g.add(cyl(1.7, 2.9, 3.2, 7, '#7c89a3', -0.2, 4.8, 0.1)); g.add(cyl(0.9, 1.9, 2.4, 7, '#a3aec4', 0.2, 7.4, 0));
    g.add(sph(1.05, '#62c95a', 0.2, 8.2, 0, null, 9, 7)); g.add(sph(0.7, '#54be4e', -0.9, 6.4, 0.2, null, 8, 6));
    if (lighthouse) {
      const lh = new THREE.Group(); lh.add(cyl(0.42, 0.62, 2.6, 12, '#ffffff', 0, 1.3, 0)); lh.add(cyl(0.46, 0.46, 0.4, 12, '#e8483c', 0, 1.9, 0)); lh.add(cyl(0.46, 0.46, 0.4, 12, '#e8483c', 0, 0.9, 0)); lh.add(cyl(0.56, 0.56, 0.42, 12, '#ffe066', 0, 2.75, 0)); lh.add(cone(0.66, 0.6, 12, '#e8483c', 0, 3.25, 0));
      lh.position.set(0, 8.6, 0); g.add(lh); updaters.push((dt, t) => { lh.position.y = 8.6 + Math.sin(t * 0.8) * 0.06; });
    }
    const fp = flagPole(-1.4, 1.6, '#e8483c', 3.2); fp.position.set(0, 5.2, 0); g.add(fp);
    g.position.set(x, 0, z); g.scale.setScalar(scale); return g;
  }
  group.add(islet(-8, -24, 1.5, false)); group.add(islet(5.5, -23, 1.75, true));
  const ferry = new THREE.Group();
  ferry.add(box(4.4, 0.9, 1.5, '#ffffff', 0, 0.4, 0)); ferry.add(box(2.8, 0.9, 1.2, '#4f9dff', 0, 1.15, -0.1)); ferry.add(cyl(0.08, 0.08, 2.2, 6, '#e8483c', 1.2, 2.3, -0.1)); ferry.add(box(1.0, 0.55, 0.05, '#e8483c', 1.7, 2.6, -0.1));
  ferry.position.set(-13, 0.1, -12); group.add(ferry);
  updaters.push((dt, t) => { ferry.position.y = 0.1 + Math.sin(t * 1.3) * 0.14; ferry.rotation.z = Math.sin(t * 1.1) * 0.04; ferry.position.x = -13 + Math.sin(t * 0.3) * 1.2; });
  const gulls = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); const wl = box(0.75, 0.06, 0.28, '#ffffff', -0.36, 0, 0); const wr = box(0.75, 0.06, 0.28, '#ffffff', 0.36, 0, 0); g.add(wl, wr, sph(0.14, '#ffffff', 0, 0, 0, null, 8, 6)); group.add(g); gulls.push({ g, wl, wr, r: 9 + i * 2.2, y: 7 + i * 1.1, off: i * 1.3 });
  }
  updaters.push((dt, t) => { gulls.forEach((x) => { const a = t * 0.3 + x.off; x.g.position.set(Math.cos(a) * x.r, x.y + Math.sin(t * 2 + x.off) * 0.4, -6 + Math.sin(a) * 3.5); x.g.rotation.y = -a; x.wl.rotation.z = Math.sin(t * 7 + x.off) * 0.55; x.wr.rotation.z = -Math.sin(t * 7 + x.off) * 0.55; }); });

  return {
    colliders: [
      { x: 0, z: -10.2, hw: 8.2, hd: 3.4 }, // 무대
      { x: 0, z: 0.8, r: 1.7 }, // 인증서 발급소
      { x: -8.8, z: 2.4, r: 2.2 }, { x: 8.8, z: 2.4, r: 2.0 },
      { x: -10.6, z: -7.6, r: 1.2 }, { x: 10.6, z: -7.6, r: 1.2 },
      { x: -4.6, z: 10.6, hw: 1.25, hd: 0.42 }, { x: 4.6, z: 10.6, hw: 1.25, hd: 0.42 },
    ],
    seats,
    landmarks: [],
    exit: { id: 'exit-v', label: '출구', keywords: ['출구', 'exit'], x: 0, z: 11.6, faceYaw: 0 },
  };
}

// =====================================================================
// 등록 지점 도우미 — 사람 같은 정밀 동선용 실제 좌표(좌석·랜드마크·포탈·출구)
// =====================================================================
function insideCollider(x, z, colliders, pad = 0.62) {
  for (const c of colliders) {
    if (c.r != null) { if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return true; }
    else if (c.hw != null) { if (Math.abs(x - c.x) < c.hw + pad && Math.abs(z - c.z) < c.hd + pad) return true; }
  }
  return false;
}

// 좌석 앞·뒤 중 장애물 없이 설 수 있는 자유 지점 — 걷기 목표로 사용 (바닥에 무릎 꿇기 0)
function computeApproach(seat, bounds, colliders) {
  const fx = Math.sin(seat.rotY || 0); const fz = Math.cos(seat.rotY || 0);
  const tryDir = (sx, sz) => {
    for (let d = 1.15; d <= 3.2; d += 0.15) {
      const ax = seat.x + sx * d; const az = seat.z + sz * d;
      if (ax < bounds.minX + 0.3 || ax > bounds.maxX - 0.3 || az < bounds.minZ + 0.3 || az > bounds.maxZ - 0.3) continue;
      if (!insideCollider(ax, az, colliders, 0.62)) return { x: +ax.toFixed(2), z: +az.toFixed(2) };
    }
    return null;
  };
  const front = tryDir(fx, fz);   // 앉을 때 바라보는 쪽 앞
  const back = tryDir(-fx, -fz);  // 등받이 뒤쪽
  const cands = [front, back].filter(Boolean);
  if (!cands.length) return { x: +(seat.x - fx * 1.25).toFixed(2), z: +(seat.z - fz * 1.25).toFixed(2) };
  // 광장(스폰) 쪽에서 걸어가기 쉬운 쪽 우선
  cands.sort((a, b) => Math.hypot(a.x, a.z - 3.2) - Math.hypot(b.x, b.z - 3.2));
  return { x: cands[0].x, z: cands[0].z };
}

// 포탈/체험 지점 앞에 설 수 있는 자유 지점 (스폰 쪽을 바라보는 방향으로 baseDist~maxDist)
function freeStandPoint(px, pz, towardX, towardZ, baseDist, maxDist, bounds, colliders) {
  let dx = towardX - px; let dz = towardZ - pz; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
  for (let d = baseDist; d <= maxDist + 0.001; d += 0.1) {
    const sx = Math.max(bounds.minX + 0.3, Math.min(bounds.maxX - 0.3, px + dx * d));
    const sz = Math.max(bounds.minZ + 0.3, Math.min(bounds.maxZ - 0.3, pz + dz * d));
    if (!insideCollider(sx, sz, colliders, 0.62)) return { x: +sx.toFixed(2), z: +sz.toFixed(2) };
  }
  return { x: +(px + dx * baseDist).toFixed(2), z: +(pz + dz * baseDist).toFixed(2) };
}

// =====================================================================
// buildWorld — 공간 ID로 월드를 만들어 반환
// =====================================================================
export function buildWorld(spaceId, { installedGames = [], logos = {} } = {}) {
  const group = new THREE.Group();
  const updaters = [];
  const spaces = {
    school: { sky: ['#4fb8ff', '#cfeeff'], fog: '#d9f2ff', builder: buildSchool },
    park: { sky: ['#6ec6ff', '#ffe6f2'], fog: '#ffeaf3', builder: buildPark },
    beach: { sky: ['#42b7ff', '#e6f9ff'], fog: '#dff6ff', builder: buildBeach },
    kitchen: { sky: ['#ffd98a', '#fff6e0'], fog: '#fff1d6', builder: buildKitchen },
    office: { sky: ['#7fb8ff', '#e8f1ff'], fog: '#e6efff', builder: buildOffice },
    dokdo: { sky: ['#39a9ff', '#e3f6ff'], fog: '#d6f1ff', builder: buildDokdo },
    dokdovenue: { sky: ['#39a9ff', '#e3f6ff'], fog: '#d6f1ff', builder: (g, u) => buildDokdoVenue(g, u, { logos }) },
  };
  const def = spaces[spaceId] || spaces.school;
  const sky = makeSky(def.sky[0], def.sky[1]);
  const isIndoor = spaceId === 'kitchen' || spaceId === 'office';
  if (!isIndoor) addCloudsAndSun(group, updaters, sky);

  const res = def.builder(group, updaters) || {};
  const bounds = spaceId === 'dokdo'
    ? { minX: -12.4, maxX: 12.4, minZ: -10.6, maxZ: 10.4 }
    : spaceId === 'dokdovenue' ? { minX: -12.6, maxX: 12.6, minZ: -5.8, maxZ: 12.2 }
    : { ...WORLD_BOUNDS };

  // 게임 부스 자동 설치 (독도는 한글땅은 미션으로 입장)
  const booths = [];
  const installed = spaceId === 'dokdovenue' ? [] : installedGames.filter((id) => GAME_MAP[id]);
  installed.forEach((gid, i) => {
    const slot = BOOTH_SLOTS[i % BOOTH_SLOTS.length];
    const b = buildBooth(gid, slot, i);
    group.add(b.group);
    booths.push(b);
  });
  const colliders = [...(res.colliders || [])];
  booths.forEach((b) => colliders.push({ x: b.x, z: b.z, r: 1.35 }));

  const specials = spaceId === 'dokdo'
    ? [{ id: 'dokdoQuiz', x: 0, z: -4.6, radius: 2.5, standDist: 2.2, label: '🇰🇷 독도 골든벨', color: '#e8483c' }]
    : spaceId === 'dokdovenue' ? [
      { id: 'certKiosk', x: 0, z: 0.8, radius: 2.5, standDist: 2.35, label: '🎓 명예 방문 인증서 발급소', color: '#1fb573' },
      { id: 'prHall', x: -8.8, z: 2.4, radius: 2.6, standDist: 2.85, label: '🏛️ 독도 홍보관', color: '#4f7cff' },
      { id: 'photoZone', x: 8.8, z: 2.4, radius: 2.5, standDist: 2.65, label: '📸 기념사진 포토존', color: '#ff5fa2' },
      { id: 'stage', x: 0, z: -6.2, radius: 2.8, standDist: 2.2, label: '🎤 메인 무대 · LED 스크린', color: '#e8483c' },
    ] : [];

  const spawn = { x: 0, z: spaceId === 'dokdo' ? 3.6 : spaceId === 'dokdovenue' ? 6.2 : 3.2, ry: Math.PI };

  // ---- 사람 같은 정밀 동선용 등록 지점 (실제 좌표 · 앉을 좌판 높이 y · 바라볼 방향 faceYaw) ----
  const seats = (res.seats || []).map((s) => ({ ...s, approach: computeApproach(s, bounds, colliders) }));
  const landmarks = (res.landmarks || []).map((l) => ({ ...l, standX: l.x, standZ: l.z }));
  const portals = [];
  booths.forEach((b) => {
    const g = GAME_MAP[b.gameId];
    if (!g) return;
    const kws = [g.name, b.gameId].concat(GAME_CMD_KEYWORDS[b.gameId] || []);
    const pt = freeStandPoint(b.x, b.z, spawn.x, spawn.z, 2.15, 2.55, bounds, colliders);
    portals.push({
      type: 'game', id: b.gameId, label: `${g.emoji} ${g.name}`, keywords: kws, x: b.x, z: b.z,
      standX: pt.x, standZ: pt.z, faceYaw: Math.atan2(b.x - pt.x, b.z - pt.z),
    });
  });
  specials.forEach((sp) => {
    const pt = freeStandPoint(sp.x, sp.z, spawn.x, spawn.z, sp.standDist || 2.2, Math.min(3.4, (sp.radius || 2.2) + 0.7), bounds, colliders);
    portals.push({
      type: 'special', id: sp.id, label: sp.label, keywords: SPECIAL_CMD_KEYWORDS[sp.id] || [sp.label], x: sp.x, z: sp.z,
      standX: pt.x, standZ: pt.z, faceYaw: Math.atan2(sp.x - pt.x, sp.z - pt.z), radius: sp.radius,
    });
  });
  const exit = res.exit || null;

  return {
    id: spaceId,
    group, sky, bounds, colliders, booths, specials, seats, landmarks, portals, exit,
    spawn,
    fog: def.fog,
    update(dt, t) { updaters.forEach((fn) => fn(dt, t)); booths.forEach((b) => b.update(dt, t)); },
    dispose() { updaters.length = 0; },
  };
}
