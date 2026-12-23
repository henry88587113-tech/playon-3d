// PLAY ON 3D — 카툰 로우폴리 아바타 (캐릭터 컬러 · 헤어 스타일 · 의상 스타일)
import { THREE, toon, makeLabelSprite } from './engine.js?v=20261223-admin-broadcast1';

export const AVATAR_COLORS = [
  { id: 'coral', hex: '#ff8a5b', name: '코랄' },
  { id: 'sky', hex: '#4f9dff', name: '하늘' },
  { id: 'mint', hex: '#3ecfa0', name: '민트' },
  { id: 'grape', hex: '#8b6cff', name: '포도' },
  { id: 'lemon', hex: '#ffc93c', name: '레몬' },
  { id: 'rose', hex: '#ff6fa5', name: '장미' },
];
export const HAIR_STYLES = [
  { id: 'short', name: '짧은 머리' },
  { id: 'spiky', name: '스파이키' },
  { id: 'long', name: '긴 머리' },
  { id: 'bun', name: '동그리 묶음' },
  { id: 'bob', name: '보브' },
  { id: 'cap', name: '야구모자' },
];
export const OUTFIT_STYLES = [
  { id: 'tee', name: '반팔 티셔츠' },
  { id: 'hoodie', name: '후드티' },
  { id: 'dress', name: '원피스' },
  { id: 'suit', name: '정장' },
];

const SKIN = '#ffd9b3';
const HAIR_COLOR = '#3d2b23';
const PANTS = '#3d4a6e';

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

export function createAvatar(config = {}, opts = {}) {
  const cfg = { color: '#ff8a5b', hair: 'short', outfit: 'tee', skin: SKIN, ...config };
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // 색이 바뀌는 재질 (setConfig 때 갱신)
  const matTop = new THREE.MeshToonMaterial({ color: cfg.color, gradientMap: null });
  matTop.gradientMap = toon('#fff').gradientMap;
  const matAccent = new THREE.MeshToonMaterial({ color: cfg.color, gradientMap: toon('#fff').gradientMap });
  const matSkin = toon(cfg.skin);
  const matHair = toon(HAIR_COLOR);
  const matPants = toon(PANTS);
  const matDark = toon('#2b3550');
  const matWhite = toon('#ffffff');

  // ---- 다리 ----
  const legGeo = new THREE.CapsuleGeometry(0.14, 0.32, 4, 8);
  const legL = new THREE.Group(); legL.position.set(-0.17, 0.72, 0);
  const legR = new THREE.Group(); legR.position.set(0.17, 0.72, 0);
  legL.add(mesh(legGeo, matPants, 0, -0.3, 0));
  legR.add(mesh(legGeo, matPants, 0, -0.3, 0));
  const shoeGeo = new THREE.CapsuleGeometry(0.15, 0.14, 3, 8);
  [legL, legR].forEach((leg) => {
    const shoe = mesh(shoeGeo, matDark, 0, -0.62, 0.07);
    shoe.rotation.x = Math.PI / 2;
    leg.add(shoe);
  });
  body.add(legL, legR);

  // ---- 몸통 ----
  const torso = mesh(new THREE.CapsuleGeometry(0.3, 0.32, 5, 12), matTop, 0, 1.15, 0);
  body.add(torso);

  // 의상 디테일 그룹 (스타일별로 교체)
  const outfitGroup = new THREE.Group();
  body.add(outfitGroup);

  // ---- 팔 ----
  const armGeo = new THREE.CapsuleGeometry(0.11, 0.36, 4, 8);
  const armL = new THREE.Group(); armL.position.set(-0.4, 1.42, 0);
  const armR = new THREE.Group(); armR.position.set(0.4, 1.42, 0);
  [armL, armR].forEach((arm) => {
    arm.add(mesh(armGeo, matTop, 0, -0.26, 0));
    const hand = mesh(new THREE.SphereGeometry(0.115, 8, 6), matSkin, 0, -0.56, 0);
    arm.add(hand);
  });
  body.add(armL, armR);

  // ---- 머리 ----
  const head = new THREE.Group();
  head.position.set(0, 1.86, 0);
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.31, 16, 12), matSkin));
  // 얼굴
  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 6);
  head.add(mesh(eyeGeo, toon('#20242e'), -0.11, 0.03, 0.272));
  head.add(mesh(eyeGeo, toon('#20242e'), 0.11, 0.03, 0.272));
  const shineGeo = new THREE.SphereGeometry(0.016, 6, 5);
  head.add(mesh(shineGeo, matWhite, -0.095, 0.055, 0.305));
  head.add(mesh(shineGeo, matWhite, 0.125, 0.055, 0.305));
  // 볼터치
  const cheekGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const cheekMat = toon('#ff9aa8');
  const cheekL = mesh(cheekGeo, cheekMat, -0.2, -0.06, 0.23); cheekL.scale.set(1, 0.6, 0.35); head.add(cheekL);
  const cheekR = mesh(cheekGeo, cheekMat, 0.2, -0.06, 0.23); cheekR.scale.set(1, 0.6, 0.35); head.add(cheekR);
  // 미소
  const smile = mesh(new THREE.TorusGeometry(0.075, 0.018, 5, 10, Math.PI), toon('#7a3b2e'), 0, -0.07, 0.275);
  smile.rotation.z = Math.PI; head.add(smile);

  // 헤어 (스타일별 교체)
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  function buildOutfit(style) {
    while (outfitGroup.children.length) { const c = outfitGroup.children.pop(); c.geometry?.dispose?.(); }
    if (style === 'tee') {
      const collar = mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 12), matWhite, 0, 1.5, 0.02);
      collar.rotation.x = Math.PI / 2; outfitGroup.add(collar);
    } else if (style === 'hoodie') {
      const hood = mesh(new THREE.TorusGeometry(0.24, 0.09, 7, 14), matAccent, 0, 1.44, -0.14);
      hood.rotation.x = Math.PI / 2.4; outfitGroup.add(hood);
      const pocket = mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), matAccent, 0, 0.98, 0.29); outfitGroup.add(pocket);
      const stringL = mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), matWhite, -0.08, 1.32, 0.3); outfitGroup.add(stringL);
      const stringR = mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), matWhite, 0.08, 1.32, 0.3); outfitGroup.add(stringR);
    } else if (style === 'dress') {
      const skirt = mesh(new THREE.CylinderGeometry(0.3, 0.56, 0.52, 12), matAccent, 0, 0.76, 0);
      outfitGroup.add(skirt);
      const belt = mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 14), matWhite, 0, 1.0, 0);
      belt.rotation.x = Math.PI / 2; outfitGroup.add(belt);
      legL.children[0].material = matLegWhite; legR.children[0].material = matLegWhite;
    } else if (style === 'suit') {
      const shirt = mesh(new THREE.BoxGeometry(0.2, 0.42, 0.06), matWhite, 0, 1.24, 0.27); outfitGroup.add(shirt);
      const tie = mesh(new THREE.ConeGeometry(0.055, 0.28, 4), toon('#e8483c'), 0, 1.24, 0.31); tie.rotation.x = Math.PI; outfitGroup.add(tie);
      const lapelL = mesh(new THREE.BoxGeometry(0.07, 0.4, 0.055), matDark, -0.13, 1.24, 0.285); lapelL.rotation.z = -0.22; outfitGroup.add(lapelL);
      const lapelR = mesh(new THREE.BoxGeometry(0.07, 0.4, 0.055), matDark, 0.13, 1.24, 0.285); lapelR.rotation.z = 0.22; outfitGroup.add(lapelR);
      legL.children[0].material = matDark; legR.children[0].material = matDark;
    } else {
      legL.children[0].material = matPants; legR.children[0].material = matPants;
    }
    if (style !== 'dress' && style !== 'suit') { legL.children[0].material = matPants; legR.children[0].material = matPants; }
  }
  const matLegWhite = toon('#f4f6ff');

  function buildHair(style) {
    while (hairGroup.children.length) hairGroup.remove(hairGroup.children[0]);
    const capGeo = new THREE.SphereGeometry(0.335, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = mesh(capGeo, matHair, 0, 0.02, -0.01);
    cap.rotation.x = -0.12;
    hairGroup.add(cap);
    // 앞머리
    const bang = mesh(new THREE.CapsuleGeometry(0.075, 0.36, 3, 7), matHair, 0, 0.2, 0.24);
    bang.rotation.z = Math.PI / 2; hairGroup.add(bang);

    if (style === 'spiky') {
      const coneGeo = new THREE.ConeGeometry(0.1, 0.26, 6);
      [[0, 0.36, 0, 0], [0.16, 0.32, 0.05, 0.5], [-0.16, 0.32, 0.05, -0.5], [0.06, 0.34, -0.14, 0.2], [-0.1, 0.33, -0.12, -0.2]].forEach(([x, y, z, rz]) => {
        const c = mesh(coneGeo, matHair, x, y, z); c.rotation.z = rz; hairGroup.add(c);
      });
    } else if (style === 'long') {
      const back = mesh(new THREE.CapsuleGeometry(0.24, 0.62, 4, 10), matHair, 0, -0.3, -0.15);
      back.scale.set(1.25, 1, 0.55); hairGroup.add(back);
      const sideL = mesh(new THREE.CapsuleGeometry(0.1, 0.42, 3, 7), matHair, -0.29, -0.08, 0.02); hairGroup.add(sideL);
      const sideR = mesh(new THREE.CapsuleGeometry(0.1, 0.42, 3, 7), matHair, 0.29, -0.08, 0.02); hairGroup.add(sideR);
    } else if (style === 'bun') {
      hairGroup.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), matHair, 0, 0.36, -0.1));
      hairGroup.add(mesh(new THREE.TorusGeometry(0.09, 0.03, 5, 10), toon('#ff5fa2'), 0, 0.27, -0.1));
    } else if (style === 'bob') {
      const back = mesh(new THREE.SphereGeometry(0.34, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.72), matHair, 0, -0.02, -0.045);
      back.scale.set(1.1, 1.05, 1.02); hairGroup.add(back);
    } else if (style === 'cap') {
      hairGroup.remove(cap); hairGroup.remove(bang);
      const capTop = mesh(new THREE.SphereGeometry(0.34, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5), matAccent, 0, 0.05, 0);
      hairGroup.add(capTop);
      const brim = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 14, 1, false, 0, Math.PI), matAccent, 0, 0.08, 0.26);
      brim.rotation.y = Math.PI; brim.scale.z = 0.8; hairGroup.add(brim);
      const btn = mesh(new THREE.SphereGeometry(0.05, 6, 5), matWhite, 0, 0.4, 0); hairGroup.add(btn);
      const fringe = mesh(new THREE.CapsuleGeometry(0.07, 0.3, 3, 7), matHair, 0, 0.13, 0.26);
      fringe.rotation.z = Math.PI / 2; hairGroup.add(fringe);
    }
  }

  // 이름표
  let label = null;
  function setName(name) {
    if (label) { group.remove(label); label.material.map?.dispose?.(); label.material.dispose(); label = null; }
    if (!name) return;
    label = makeLabelSprite(name, { bg: '#ffffff', color: '#22315a', border: cfg.color, fontSize: 40, scale: 0.62, cap: { maxH: 0.095, maxW: 0.34 } });
    label.position.set(0, 2.52, 0);
    group.add(label);
  }

  function applyConfig(next) {
    Object.assign(cfg, next);
    matTop.color.set(cfg.color);
    matAccent.color.set(new THREE.Color(cfg.color).offsetHSL(0, 0, -0.08));
    matSkin.color.set(cfg.skin || SKIN);
    buildOutfit(cfg.outfit);
    buildHair(cfg.hair);
  }
  applyConfig(cfg);
  if (opts.name) setName(opts.name);

  // ---- 애니메이션 ----
  // · 걷기: 부드러운 팔/다리 스윙 + 이동 방향으로 회전(위치·회전은 호출한 화면이 제어)
  // · 앉기: 좌판 높이(y)에 엉덩이를 내리고 허벅지를 앞으로 굽혀 의자/벤치에 정확히 착석
  // · 이모트: wave(손 흔들기) · bow(인사) · listen(듣기) · stand(일어서기)
  let phase = 0;
  let emote = null; // { name:'wave'|'bow'|'listen'|'stand', t:0, dur }
  let sitLiftCur = 0;
  let currentAnim = 'idle';

  function play(name, { dur = 0 } = {}) {
    if (name === 'wave') emote = { name: 'wave', t: 0, dur: dur || 1.7 };
    else if (name === 'bow' || name === 'greet') emote = { name: 'bow', t: 0, dur: dur || 1.15 };
    else if (name === 'listen') emote = { name: 'listen', t: 0, dur: dur || 2.4 };
    else if (name === 'stand') emote = { name: 'stand', t: 0, dur: dur || 0.45 };
    else emote = null;
  }

  function update(dt, state = {}) {
    const speed = state.speed || 0;
    const grounded = state.grounded !== false;
    const sitting = !!state.sitting;
    const liftTarget = sitting ? (state.sitLift ?? 0.58) : 0;
    sitLiftCur += (liftTarget - sitLiftCur) * (1 - Math.exp(-dt * 14));
    const moving = !sitting && speed > 0.15;
    const amount = Math.min(1, speed / 5);
    if (moving) phase += dt * (5 + speed * 1.15);
    const s = Math.sin(phase);
    const idle = Math.sin((state.t || 0) * 2.1);
    const k = 1 - Math.exp(-dt * 14);
    const lerp = (obj, prop, target) => { obj.rotation[prop] += (target - obj.rotation[prop]) * k; };

    if (sitting) {
      // 좌판에 앉은 자세: 허벅지를 앞으로 하고 양손은 무릎·좌판 옆에
      lerp(legL, 'x', -1.42); lerp(legR, 'x', -1.42);
      lerp(armL, 'x', 0.32 + idle * 0.02); lerp(armR, 'x', 0.32 - idle * 0.02);
      lerp(armL, 'z', 0.22); lerp(armR, 'z', -0.22);
    } else if (!grounded) {
      lerp(legL, 'x', 0.55); lerp(legR, 'x', -0.35);
      lerp(armL, 'x', -2.4); lerp(armR, 'x', -2.4);
      lerp(armL, 'z', 0.25); lerp(armR, 'z', -0.25);
    } else {
      lerp(legL, 'x', moving ? s * 0.85 * amount : 0);
      lerp(legR, 'x', moving ? -s * 0.85 * amount : 0);
      lerp(armL, 'x', moving ? -s * 0.75 * amount : idle * 0.04);
      lerp(armR, 'x', moving ? s * 0.75 * amount : -idle * 0.04);
      lerp(armL, 'z', moving ? 0.08 : 0.06 + idle * 0.02);
      lerp(armR, 'z', moving ? -0.08 : -0.06 - idle * 0.02);
    }

    let bodyRotX = sitting ? 0.04 : (moving ? 0.08 * amount : 0);
    let headTiltZ = 0; let headTurnY = 0;
    // 이모트(손 흔들기 · 인사 · 듣기 · 일어서기)
    if (emote) {
      emote.t += dt;
      const ph = Math.min(1, emote.t / emote.dur);
      if (emote.name === 'wave') {
        armR.rotation.z = -2.3 + Math.sin(emote.t * 10) * 0.35;
        armR.rotation.x = 0;
        armL.rotation.x += (0.06 - armL.rotation.x) * k;
      } else if (emote.name === 'bow') {
        bodyRotX += Math.sin(ph * Math.PI) * 0.68;
        headTiltZ = Math.sin(ph * Math.PI) * 0.12;
        armL.rotation.x += (0.2 - armL.rotation.x) * k; armR.rotation.x += (0.2 - armR.rotation.x) * k;
      } else if (emote.name === 'listen') {
        headTiltZ = 0.13 + Math.sin(emote.t * 6) * 0.03;
        headTurnY = Math.sin(emote.t * 3) * 0.15;
      } else if (emote.name === 'stand') {
        bodyRotX += Math.sin(ph * Math.PI) * 0.18;
      }
      if (emote.t >= emote.dur) emote = null;
    }
    head.rotation.z = headTiltZ; head.rotation.y = headTurnY;
    body.position.y = sitting ? -sitLiftCur + Math.sin((state.t || 0) * 2) * 0.008 : (grounded ? (moving ? Math.abs(Math.sin(phase * 2)) * 0.05 * amount : Math.sin((state.t || 0) * 2) * 0.02) : 0.05);
    body.rotation.x = bodyRotX;
    if (label) label.position.y = 2.52 + body.position.y;
    currentAnim = sitting ? 'sit' : (emote ? emote.name : (!grounded ? 'jump' : (moving ? 'walk' : 'idle')));
  }
  function wave() { play('wave'); }

  return {
    group, config: cfg, setConfig: applyConfig, setName, update, wave, play,
    get animName() { return currentAnim; },
    get isSitting() { return currentAnim === 'sit'; },
    get height() { return 2.2; },
  };
}
