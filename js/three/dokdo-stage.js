// 🎪 독도는 한글땅 5호(본선) — 독도 앞마당 메인 무대 광장 3D
// · 광장 북쪽(−Z) 무대 바로 뒤에 살짝 굽은 커브드 파노라마 월(36.1m × 20.25m)로
//   실사 독도 사진(assets/dokdo-stage/dokdo_panorama_day.jpg)을 웅장하게 세웁니다.
//   → 🌅 노을 토글/피날레 때 dokdo_panorama_sunset.jpg 로 부드럽게 크로스페이드!
// · 화강암 보도블록 광장 + 중앙 목재 데크 + 바다 쪽 유리 난간 + 잔잔한 동해 수면
// · 실제 행사 메인 무대: 높은 데크 무대 · 중앙 계단 · 좌우 대형 스피커 타워 · LED 트러스 아치 조명
//   · 바람에 펄럭이는 태극기 2기 · 단상/마이크 · 무대 뒤 대형 LED 스크린 「독도는 한글땅」 · 관중석
// · 무대 옆 독도 방문 기념 포토존 아치 + 골드 트로피 + 명예방문인증서 발급대
// · 광장 주요 포인트 5곳(Q1~Q5): 바닥 불빛 화살표(BFS 경로) 안내 → 정답 시 꽃가루·조명 폭죽
import { THREE, canvasTex, makeLabelSprite, makeSky } from './engine.js?v=20261223-playlist-hub1';
import { drawTaegeukgi } from '../core/flags.js?v=20261223-playlist-hub1';
import { DOKDO_STAGE_HALL, DOKDO_STAGE_ZONES, DOKDO_STAGE_SPOTS, DOKDO_STAGE_GOALS } from '../data/dokdo-stage.js?v=20261223-playlist-hub1';

const FONT = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","NanumGothic",sans-serif';
const FONT_EN = '"Pretendard","Helvetica Neue",Arial,"Noto Sans",sans-serif';
const TAU = Math.PI * 2;

function rr(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}
function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function glowTexCanvas(size = 128, inner = '#ffffff', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.35, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}

export function buildDokdoStage() {
  const root = new THREE.Group();
  root.name = 'dokdo-stage-plaza';
  const textures = [];
  const T = (w, h, draw, opts) => { const tx = canvasTex(w, h, draw, opts); textures.push(tx); return tx; };

  const H = DOKDO_STAGE_HALL;
  const ST = H.stage;
  const PN = H.panorama;
  const SW = ST.w, SD = ST.d, SH = ST.h;
  const SZ = ST.z;                         // 무대 중심 z (-6)
  const frontZ = SZ + SD / 2;              // 무대 앞면 z (-2.25)
  const backZ = SZ - SD / 2;               // 무대 뒤쪽 z (-9.75)
  const TRX = 11.2, TRZ = frontZ + 0.25;   // LED 트러스 아치 기둥 x · z (-2.0)
  const TRH = 11.0, TRBEAM = 10.6;         // 기둥 높이 · 상단 빔 높이
  const SPK_X = 8.7, SPK_Z = frontZ + 0.3; // 스피커 타워
  const FLAG_X = 13.2, FLAG_Z = -4.0;      // 태극기 게양대 2기
  const PHOTO_X = 12.8, PHOTO_Z = 0.2, PHOTO_HALF = 2.2; // 독도 방문 기념 포토존 아치
  const TROPHY_X = 17.6, TROPHY_Z = 1.6;
  const DESK_X = 18.6, DESK_Z = 6.0;

  // ---------- 기본 헬퍼 ----------
  function M(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    m.castShadow = false; m.receiveShadow = !!o.recv;
    return m;
  }
  const B = (w, h, d, mat, x, y, z, o) => M(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
  const CY = (rt, rb, h, seg, mat, x, y, z, o) => M(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o);
  const SP = (r, mat, x, y, z, o) => M(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, o);
  const PL = (w, h, mat, x, y, z, o) => M(new THREE.PlaneGeometry(w, h), mat, x, y, z, o);

  const _stdCache = new Map(); const _basicCache = new Map();
  const std = (color, rough = 0.8, metal = 0.0, extra = {}) => {
    const k = color + '|' + rough + '|' + metal + '|' + JSON.stringify(extra);
    if (!_stdCache.has(k)) _stdCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
    return _stdCache.get(k);
  };
  const basic = (color, extra = {}) => {
    const k = color + '|' + JSON.stringify(extra);
    if (!_basicCache.has(k)) _basicCache.set(k, new THREE.MeshBasicMaterial({ color, ...extra }));
    return _basicCache.get(k);
  };
  const matGranite = std('#9299a2', 0.82, 0.04);
  const matGraniteDark = std('#6c747e', 0.8, 0.05);
  const matNavy = std('#12294d', 0.45, 0.22);
  const matStageSide = std('#1a2946', 0.62, 0.25);
  const matSteel = std('#c3ccd8', 0.3, 0.8);
  const matSteelDark = std('#33425a', 0.4, 0.6);
  const matDark = std('#141c2b', 0.45, 0.5);
  const matBrass = std('#d9b24a', 0.28, 0.86);
  const matGold = std('#f2c53d', 0.22, 0.94, { emissive: '#8a5a00', emissiveIntensity: 0.28 });
  const matWhite = std('#f3f1ea', 0.48, 0.08);
  const matWood = std('#9a6a3c', 0.72, 0.04);

  // 정적 박스를 재질별로 하나의 지오메트리로 병합 (트러스·의자·난간 기둥 등 드로우콜 절약)
  function makeBatch() {
    const parts = [];
    const m4 = new THREE.Matrix4(); const eu = new THREE.Euler();
    const add = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
      eu.set(rx, ry, rz, 'XYZ'); m4.makeRotationFromEuler(eu); m4.setPosition(x, y, z);
      g.applyMatrix4(m4); parts.push(g);
    };
    const build = (mat) => {
      if (!parts.length) return null;
      let total = 0; parts.forEach((g) => { total += g.attributes.position.count; });
      const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2);
      let o3 = 0, o2 = 0;
      parts.forEach((g) => {
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
        pos.set(p.array, o3 * 3); nrm.set(n.array, o3 * 3); uv.set(u.array, o2);
        o3 += p.count; o2 += p.count * 2; g.dispose();
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      return new THREE.Mesh(geo, mat);
    };
    return { add, build };
  }

  const colliders = [];
  const boxCol = (x, z, hw, hd) => colliders.push({ x, z, hw, hd });
  const circleCol = (x, z, r) => colliders.push({ x, z, r });

  // ==========================================================================
  // 1. 하늘 돔 (낮 ↔ 노을 색 전환)
  // ==========================================================================
  const sky = makeSky('#2f7fe0', '#d6efff');
  root.add(sky);
  const skyDayTop = new THREE.Color('#2f7fe0'), skyDayBot = new THREE.Color('#d6efff');
  const skySunTop = new THREE.Color('#4a3672'), skySunBot = new THREE.Color('#ffc78c');
  const fogDay = new THREE.Color('#cde9ff'), fogSun = new THREE.Color('#f9c492');

  // ==========================================================================
  // 2. 초대형 실사 독도 파노라마 (살짝 굽은 커브드 월 · 낮/노을 크로스페이드)
  // ==========================================================================
  const panoStatus = {
    day: { loaded: false, naturalWidth: 0, naturalHeight: 0, src: PN.day, error: false },
    sunset: { loaded: false, naturalWidth: 0, naturalHeight: 0, src: PN.sunset, error: false },
  };
  const loader = new THREE.TextureLoader();
  function loadPano(url, st) {
    const tx = loader.load(url, (tex) => {
      st.loaded = true;
      st.naturalWidth = (tex.image && tex.image.naturalWidth) || 0;
      st.naturalHeight = (tex.image && tex.image.naturalHeight) || 0;
    }, undefined, () => { st.error = true; });
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    tx.minFilter = THREE.LinearMipmapLinearFilter;
    tx.magFilter = THREE.LinearFilter;
    textures.push(tx);
    return tx;
  }
  const panoDayTex = loadPano(PN.day, panoStatus.day);
  const panoSunTex = loadPano(PN.sunset, panoStatus.sunset);

  const panoGeo = (() => {
    const N = 48; const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const f = i / N, a = (f - 0.5) * PN.arc;
      const x = PN.radius * Math.sin(a), z = PN.centerZ + PN.radius - PN.radius * Math.cos(a);
      pos.push(x, PN.baseY, z, x, PN.baseY + PN.height, z);
      uv.push(f, 0, f, 1);
    }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const panoDayMat = new THREE.MeshBasicMaterial({ map: panoDayTex, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const panoSunMat = new THREE.MeshBasicMaterial({
    map: panoSunTex, side: THREE.DoubleSide, fog: false, toneMapped: false,
    transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const panoDayMesh = new THREE.Mesh(panoGeo, panoDayMat); panoDayMesh.name = 'dokdo-panorama-day';
  const panoSunMesh = new THREE.Mesh(panoGeo, panoSunMat); panoSunMesh.name = 'dokdo-panorama-sunset'; panoSunMesh.renderOrder = 2;
  root.add(panoDayMesh, panoSunMesh);

  // ==========================================================================
  // 3. 동해 수면 (잔잔한 물결)
  // ==========================================================================
  const waterTex = T(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2f8fcd'); gr.addColorStop(0.5, '#1a6fae'); gr.addColorStop(1, '#12568f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng32(77);
    for (let i = 0; i < 90; i++) {
      const y = r() * h, x = r() * w, len = 26 + r() * 110;
      g.strokeStyle = `rgba(255,255,255,${0.06 + r() * 0.16})`; g.lineWidth = 1 + r() * 2.2;
      g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + len * 0.3, y - 5, x + len * 0.7, y + 5, x + len, y);
      g.stroke();
    }
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(200,240,255,${0.06 + r() * 0.15})`;
      g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, TAU); g.fill();
    }
  }, { repeat: [10, 3.5] });
  const matWater = new THREE.MeshStandardMaterial({ map: waterTex, color: '#ffffff', roughness: 0.24, metalness: 0.36, envMapIntensity: 1.2 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 28), matWater);
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.35, -23.5);
  root.add(water);
  const waterDay = new THREE.Color('#ffffff'), waterSun = new THREE.Color('#ffbe86');

  // ==========================================================================
  // 4. 화강암 보도블록 광장 + 중앙 목재 데크 + 관중석 존
  // ==========================================================================
  const PLZ_W = 46, PLZ_D = 32, PLZ_CZ = 6; // z -10 ~ 22
  const floorTex = T(1024, 1024, (g, w, h) => {
    const N = 4, ts = w / N;
    for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
      const v = (tx * 5 + ty * 11) % 4;
      g.fillStyle = ['#9aa1aa', '#8f969f', '#a3aab3', '#949ba4'][v];
      g.fillRect(tx * ts, ty * ts, ts, ts);
      const r = rng32(tx * 37 + ty * 91 + 5);
      for (let k = 0; k < 170; k++) {
        g.fillStyle = k % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(40,48,60,0.12)';
        g.fillRect(tx * ts + r() * ts, ty * ts + r() * ts, 2 + r() * 3, 2 + r() * 3);
      }
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = 'rgba(60,70,85,0.10)'; g.lineWidth = 1.4;
        g.beginPath();
        let x = tx * ts + r() * ts, y = ty * ts + r() * ts;
        g.moveTo(x, y);
        for (let s = 0; s < 3; s++) { x += (r() - 0.5) * ts * 0.8; y += (r() - 0.5) * ts * 0.8; g.lineTo(x, y); }
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(48,56,70,0.6)'; g.lineWidth = 5;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * ts, 0); g.lineTo(i * ts, h); g.stroke(); g.beginPath(); g.moveTo(0, i * ts); g.lineTo(w, i * ts); g.stroke(); }
  }, { repeat: [5, 3.5] });
  const matPlaza = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84, metalness: 0.03, envMapIntensity: 0.45 });
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(PLZ_W, PLZ_D), matPlaza);
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, PLZ_CZ); plaza.receiveShadow = true;
  root.add(plaza);
  // 광장 가장자리 화강암 낮은 담 (시각적 프레임 — 이동 경계 밖)
  root.add(B(0.4, 0.55, PLZ_D, matGraniteDark, -23, 0.275, PLZ_CZ));
  root.add(B(0.4, 0.55, PLZ_D, matGraniteDark, 23, 0.275, PLZ_CZ));
  root.add(B(PLZ_W, 0.55, 0.4, matGraniteDark, 0, 0.275, 22));
  root.add(B(PLZ_W, 0.12, 0.5, matBrass, 0, 0.58, 22));

  // 중앙 목재 데크 통로 (입구 → 무대 계단)
  const woodTex = T(512, 512, (g, w, h) => {
    const n = 6, pw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['#a8743f', '#9c6a38', '#b17d47', '#a06d3a'][i % 4];
      g.fillRect(i * pw, 0, pw, h);
      const r = rng32(300 + i);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(60,35,15,${0.08 + r() * 0.12})`; g.lineWidth = 1.2; g.beginPath(); const x = i * pw + r() * pw; g.moveTo(x, r() * h); g.lineTo(x + (r() - 0.5) * 6, r() * h + 40 + r() * 80); g.stroke(); }
      g.fillStyle = 'rgba(45,28,12,0.55)'; g.fillRect(i * pw, 0, 3, h);
    }
    g.fillStyle = 'rgba(45,28,12,0.5)';
    for (let k = 1; k < 4; k++) g.fillRect(0, (h / 4) * k, w, 3);
  }, { repeat: [2, 8] });
  const matWalkWood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 });
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 19.6), matWalkWood);
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.03, 7.9); root.add(walk);
  root.add(B(0.08, 0.025, 19.6, matBrass, -2.24, 0.045, 7.9));
  root.add(B(0.08, 0.025, 19.6, matBrass, 2.24, 0.045, 7.9));

  // 관중석 존 바닥 표식
  const audTex = T(1024, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,214,102,0.9)'; g.lineWidth = 8; g.setLineDash([18, 13]);
    rr(g, 14, 14, w - 28, h - 28, 36); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(255,228,120,0.92)'; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('관중석 · AUDIENCE ZONE', w / 2, h - 46);
  });
  const audDecal = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 8.0), new THREE.MeshBasicMaterial({ map: audTex, transparent: true, depthWrite: false, opacity: 0.8 }));
  audDecal.rotation.x = -Math.PI / 2; audDecal.position.set(0, 0.04, 5.9); audDecal.renderOrder = 1; root.add(audDecal);

  // ==========================================================================
  // 5. 실제 행사 메인 무대 (데크 · 계단 · 현수막 · LED 스크린 · 단상 · 시상대)
  // ==========================================================================
  root.add(B(SW, SH, SD, matStageSide, 0, SH / 2, SZ));
  root.add(B(SW + 0.06, 0.1, 0.12, matBrass, 0, SH - 0.05, frontZ + 0.03));
  root.add(B(SW + 0.06, 0.1, 0.12, matBrass, 0, SH - 0.05, backZ - 0.03));
  // 무대 카펫
  const carpetTex = T(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16356b'); gr.addColorStop(1, '#0d2248');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e7bf47'; g.lineWidth = 12; g.strokeRect(20, 20, w - 40, h - 40);
    g.strokeStyle = 'rgba(231,191,71,0.4)'; g.lineWidth = 4; g.strokeRect(38, 38, w - 76, h - 76);
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.beginPath(); g.arc(w / 2, h / 2, 190, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,225,130,0.28)'; g.font = `900 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('독도는 한글땅', w / 2, h / 2);
  });
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.2, SD - 0.2), new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.86, metalness: 0.04 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, SH + 0.012, SZ); root.add(carpet);

  // 무대 앞면 현수막 (관객이 바로 읽는 배너)
  const fasciaTex = T(2048, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2a5e'); gr.addColorStop(0.5, '#14458c'); gr.addColorStop(1, '#0b2a5e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffd23c'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    drawTaegeukgi(g, 132, 128, 190);
    g.fillStyle = '#ffffff'; g.font = `900 138px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 10;
    g.fillText('독도는 한글땅', w / 2 + 40, 108); g.shadowBlur = 0;
    g.fillStyle = '#ffe066'; g.font = `800 40px ${FONT}`; g.fillText('DOKDO IS KOREAN LAND · MAIN STAGE', w / 2 + 40, 200);
    g.fillStyle = '#9fd8ff'; g.font = `800 34px ${FONT}`; g.fillText('의왕시 × 의왕시 독도사랑회', w - 330, 74);
  });
  root.add(PL(SW - 0.4, SH - 0.18, new THREE.MeshBasicMaterial({ map: fasciaTex, toneMapped: false }), 0, SH / 2, frontZ + 0.02));

  // 중앙 계단 (5단)
  {
    const stairN = 5, stW = ST.stairsW, run = 0.25;
    for (let k = 0; k < stairN; k++) {
      const hh = SH * (k + 1) / stairN;
      const zc = frontZ + 0.125 + (stairN - 1 - k) * run;
      root.add(B(stW, hh, run + 0.02, matGranite, 0, hh / 2, zc));
      root.add(B(stW, 0.03, 0.05, matBrass, 0, hh + 0.005, zc + run / 2 - 0.02));
    }
    root.add(B(0.3, 0.9, 1.3, matNavy, -(stW / 2 + 0.2), 0.45, frontZ + 0.62));
    root.add(B(0.3, 0.9, 1.3, matNavy, (stW / 2 + 0.2), 0.45, frontZ + 0.62));
    boxCol(0, frontZ + 0.6, stW / 2 + 0.05, 0.66);
  }
  boxCol(0, SZ, SW / 2 + 0.05, SD / 2 + 0.03);

  // 무대 뒤 대형 LED 스크린 「독도는 한글땅」 (뒤의 실사 독도는 가리지 않도록 낮게!)
  const ledTex = T(1536, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#06183a'); gr.addColorStop(0.55, '#0a2455'); gr.addColorStop(1, '#04112a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // LED 픽셀 도트 격자
    g.strokeStyle = 'rgba(120,180,255,0.10)'; g.lineWidth = 1;
    for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#4fb6ff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    // 왼쪽 태극기 · 오른쪽 독도 실루엣
    drawTaegeukgi(g, 118, 128, 168);
    g.fillStyle = '#1e3c66';
    g.beginPath(); g.moveTo(w - 250, 300); g.lineTo(w - 210, 110); g.lineTo(w - 160, 200); g.lineTo(w - 120, 90); g.lineTo(w - 70, 300); g.closePath(); g.fill();
    g.fillStyle = '#7fe07a'; g.beginPath(); g.ellipse(w - 135, 96, 34, 12, 0.2, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(w - 147, 46, 20, 46);
    // 타이틀
    const tg = g.createLinearGradient(0, 70, 0, 240);
    tg.addColorStop(0, '#fff6c4'); tg.addColorStop(0.5, '#ffd23c'); tg.addColorStop(1, '#ffae00');
    g.fillStyle = tg; g.font = `900 172px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 16;
    g.fillText('독도는 한글땅', w / 2, 168);
    g.shadowBlur = 0;
    g.fillStyle = '#9be4ff'; g.font = `800 50px ${FONT_EN}`;
    g.fillText('DOKDO IS KOREAN LAND · FINALS', w / 2, 296);
    g.fillStyle = '#ffe066'; g.font = `800 40px ${FONT}`;
    g.fillText('본선 5문항 · 독도 앞마당 메인 무대 광장', w / 2, 386);
    g.fillStyle = '#7fb6ff'; g.font = `800 32px ${FONT_EN}`;
    g.fillText('Uiwang City × Uiwang Dokdo Love Association', w / 2, 452);
  });
  const LED_W = 11.0, LED_H = 3.6, LED_Y = SH + 0.2 + LED_H / 2, LED_Z = backZ + 0.35;
  root.add(B(LED_W + 0.5, LED_H + 0.5, 0.32, matDark, 0, LED_Y, LED_Z - 0.12));
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false, fog: false });
  const led = new THREE.Mesh(new THREE.PlaneGeometry(LED_W, LED_H), ledMat);
  led.position.set(0, LED_Y, LED_Z + 0.06); root.add(led);
  root.add(B(0.25, SH + 0.2, 0.25, matSteelDark, -4.2, (SH + 0.2) / 2, LED_Z - 0.2));
  root.add(B(0.25, SH + 0.2, 0.25, matSteelDark, 4.2, (SH + 0.2) / 2, LED_Z - 0.2));
  const screenLight = new THREE.PointLight(0x7fc8ff, 18, 26, 2); screenLight.position.set(0, 3.6, LED_Z + 3.2); root.add(screenLight);

  // 단상 · 마이크 (무대 중앙 앞)
  {
    const g = new THREE.Group();
    g.add(B(1.0, 1.05, 0.55, matNavy, 0, 0.53, 0));
    g.add(B(1.08, 0.06, 0.62, matWhite, 0, 1.09, 0, { rx: -0.16 }));
    g.add(B(1.04, 0.05, 0.58, matBrass, 0, 1.05, 0));
    const emTex = T(512, 512, (g2, w, h) => {
      const gr = g2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16356b'); gr.addColorStop(1, '#0b1e3f');
      g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#ffd23c'; g2.lineWidth = 10; g2.strokeRect(14, 14, w - 28, h - 28);
      drawTaegeukgi(g2, w / 2, 128, 190);
      g2.fillStyle = '#ffffff'; g2.font = `900 76px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('독도는', w / 2, 266); g2.fillText('한글땅', w / 2, 348);
      g2.fillStyle = '#ffe066'; g2.font = `800 30px ${FONT_EN}`; g2.fillText('MAIN STAGE', w / 2, 434);
    });
    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.72), new THREE.MeshBasicMaterial({ map: emTex, toneMapped: false }));
    em.position.set(0, 0.52, 0.281); g.add(em);
    g.add(B(0.05, 0.55, 0.05, matSteelDark, 0.22, 1.36, 0, { rz: -0.25 }));
    g.add(SP(0.07, std('#1b2230', 0.4, 0.5), 0.15, 1.66, 0));
    g.add(CY(0.14, 0.16, 0.03, 14, matDark, 0.22, 1.1, 0));
    g.position.set(0, SH, SZ + 1.8); root.add(g);
  }
  // 시상식 1·2·3위 단 (무대 왼쪽)
  {
    const block = (x, z, w, h, num) => {
      const g = new THREE.Group();
      g.add(B(w, h, 0.9, matWhite, 0, h / 2, 0));
      g.add(B(w + 0.06, 0.06, 0.96, matBrass, 0, h, 0));
      const nt = T(256, 256, (g2, W, H) => {
        g2.clearRect(0, 0, W, H);
        g2.fillStyle = '#c99a18'; g2.beginPath(); g2.arc(W / 2, H / 2, 108, 0, TAU); g2.fill();
        g2.fillStyle = '#ffffff'; g2.font = `900 170px ${FONT_EN}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
        g2.fillText(num, W / 2, H / 2 + 8);
      });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, w * 0.6), new THREE.MeshBasicMaterial({ map: nt, transparent: true }));
      pl.position.set(0, h * 0.54, 0.456); g.add(pl);
      g.position.set(x, SH, z); root.add(g);
    };
    block(-5.3, SZ - 1.2, 1.05, 1.0, '1');
    block(-6.55, SZ - 1.2, 0.92, 0.72, '2');
    block(-4.18, SZ - 1.2, 0.92, 0.5, '3');
  }

  // ==========================================================================
  // 6. LED 트러스 아치 + 스팟 조명 + 조명 콘
  // ==========================================================================
  const truss = makeBatch();
  function addTrussColumn(x, z, h) {
    const w = 0.64, c = 0.09, seg = 1.55;
    [[-w / 2, -w / 2], [w / 2, -w / 2], [-w / 2, w / 2], [w / 2, w / 2]].forEach(([dx, dz]) => truss.add(c, h, c, x + dx, h / 2, z + dz));
    for (let y = 0.15; y < h; y += seg) {
      truss.add(w, 0.06, 0.06, x, y, z + w / 2); truss.add(w, 0.06, 0.06, x, y, z - w / 2);
      truss.add(0.06, 0.06, w, x + w / 2, y, z); truss.add(0.06, 0.06, w, x - w / 2, y, z);
      if (y + seg < h + 0.01) {
        const len = Math.hypot(w, seg), ang = Math.atan2(w, seg);
        truss.add(0.05, len, 0.05, x, y + seg / 2, z + w / 2, 0, 0, ang);
        truss.add(0.05, len, 0.05, x, y + seg / 2, z - w / 2, 0, 0, -ang);
        truss.add(0.05, len, 0.05, x + w / 2, y + seg / 2, z, ang, 0, 0);
        truss.add(0.05, len, 0.05, x - w / 2, y + seg / 2, z, -ang, 0, 0);
      }
    }
    truss.add(w + 0.24, 0.12, w + 0.24, x, 0.06, z);
  }
  addTrussColumn(-TRX, TRZ, TRH); addTrussColumn(TRX, TRZ, TRH);
  {
    const w = 0.64, c = 0.09, seg = 1.6, y0 = TRBEAM, lenX = TRX * 2 + w;
    [[-w / 2, -w / 2], [w / 2, -w / 2], [-w / 2, w / 2], [w / 2, w / 2]].forEach(([dy, dz]) => truss.add(lenX, c, c, 0, y0 + dy, TRZ + dz));
    for (let x = -TRX; x <= TRX + 0.01; x += seg) {
      truss.add(0.06, 0.06, w, x, y0 + w / 2, TRZ); truss.add(0.06, 0.06, w, x, y0 - w / 2, TRZ);
      truss.add(0.06, w, 0.06, x, y0, TRZ + w / 2); truss.add(0.06, w, 0.06, x, y0, TRZ - w / 2);
      if (x + seg < TRX + 0.01) {
        const len = Math.hypot(seg, w), ang = Math.atan2(w, seg);
        truss.add(len, 0.05, 0.05, x + seg / 2, y0, TRZ + w / 2, 0, 0, ang);
        truss.add(len, 0.05, 0.05, x + seg / 2, y0, TRZ - w / 2, 0, 0, -ang);
      }
    }
  }
  root.add(truss.build(matSteel));
  circleCol(-TRX, TRZ, 0.55); circleCol(TRX, TRZ, 0.55);

  // 스팟 조명 5개 + 글로우 + 조명 콘 3개
  const glowTexWhite = new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0)'));
  textures.push(glowTexWhite);
  const spotGlows = []; const coneMats = [];
  {
    const lensMat = new THREE.MeshBasicMaterial({ color: '#eaf8ff', toneMapped: false });
    const coneGeo = new THREE.ConeGeometry(2.6, 10.2, 20, 1, true);
    [-8, -4, 0, 4, 8].forEach((x) => {
      root.add(M(new THREE.CylinderGeometry(0.24, 0.3, 0.55, 12), matDark, x, TRBEAM - 0.6, TRZ + 0.28, { rx: 0.5 }));
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), lensMat);
      lens.position.set(x, TRBEAM - 0.86, TRZ + 0.53); lens.rotation.x = -0.5; root.add(lens);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexWhite, color: '#dff4ff', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.scale.set(2.6, 2.6, 1); glow.position.set(x, TRBEAM - 0.85, TRZ + 0.6); root.add(glow); spotGlows.push(glow);
    });
    [-4, 0, 4].forEach((x) => {
      const cm = new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
      const cone = new THREE.Mesh(coneGeo, cm);
      cone.position.set(x, TRBEAM - 0.9 - 5.1, TRZ + 0.25); root.add(cone); coneMats.push(cm);
    });
  }
  const glowDay = new THREE.Color('#dff4ff'), glowSun = new THREE.Color('#ffd27a');
  const coneDay = new THREE.Color('#cfefff'), coneSun = new THREE.Color('#ffd27a');

  // ==========================================================================
  // 7. 좌우 대형 스피커 타워
  // ==========================================================================
  function buildSpeaker(x, z) {
    const g = new THREE.Group();
    const cab = std('#10151f', 0.7, 0.15);
    const coneMat = std('#242e40', 0.5, 0.3);
    g.add(B(1.7, 0.22, 1.2, matDark, 0, 0.11, 0));
    g.add(B(0.3, 1.2, 0.3, matSteelDark, 0, 0.8, 0));
    for (let k = 0; k < 4; k++) {
      const y = 1.45 + k * 0.98;
      g.add(B(1.5, 0.9, 0.8, cab, 0, y, 0));
      const c1 = M(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), coneMat, -0.34, y, 0.41, { rx: Math.PI / 2 });
      const c2 = M(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14), coneMat, 0.42, y + 0.1, 0.41, { rx: Math.PI / 2 });
      g.add(c1, c2);
      g.add(M(new THREE.TorusGeometry(0.3, 0.035, 7, 18), matSteelDark, -0.34, y, 0.44));
      g.add(M(new THREE.TorusGeometry(0.21, 0.03, 7, 16), matSteelDark, 0.42, y + 0.1, 0.44));
    }
    g.add(B(1.2, 0.42, 0.55, cab, 0, 5.55, 0.05));
    g.add(B(1.54, 0.06, 0.84, matBrass, 0, 5.78, 0));
    g.position.set(x, 0, z); root.add(g);
    boxCol(x, z, 0.95, 0.72);
  }
  buildSpeaker(-SPK_X, SPK_Z); buildSpeaker(SPK_X, SPK_Z);

  // ==========================================================================
  // 8. 바람에 펄럭이는 태극기 2기
  // ==========================================================================
  const flagTex = T(900, 600, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    drawTaegeukgi(g, w / 2, h / 2, w * 0.96);
  });
  flagTex.wrapS = flagTex.wrapT = THREE.ClampToEdgeWrapping;
  const flags = [];
  function buildFlag(poleX, poleZ) {
    const g = new THREE.Group();
    g.add(CY(0.065, 0.1, 9.6, 12, matSteel, 0, 4.8, 0));
    g.add(B(0.72, 0.42, 0.72, matGranite, 0, 0.21, 0));
    g.add(SP(0.14, matGold, 0, 9.72, 0));
    const fw = 2.9, fh = fw * 2 / 3;
    const fgeo = new THREE.PlaneGeometry(fw, fh, 16, 8);
    fgeo.translate(fw / 2 + 0.09, 0, 0);
    const fmat = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide, toneMapped: false });
    const flag = new THREE.Mesh(fgeo, fmat);
    flag.position.set(0, 9.58 - fh / 2 - 0.16, 0.03);
    g.add(flag);
    flags.push({ geo: fgeo, base: fgeo.attributes.position.array.slice() });
    g.position.set(poleX, 0, poleZ);
    root.add(g);
    circleCol(poleX, poleZ, 0.42);
  }
  buildFlag(-FLAG_X, FLAG_Z); buildFlag(FLAG_X, FLAG_Z);

  // ==========================================================================
  // 9. 바다 쪽 유리 난간 + 나무 벤치 + 행사 배너 폴대 + 입구 아치 + 관중 의자
  // ==========================================================================
  const railPosts = makeBatch();
  const glassMatRail = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.15, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  function buildRailing(x0, x1, z) {
    const len = x1 - x0, cx = (x0 + x1) / 2;
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (len * i) / n;
      railPosts.add(0.09, 1.2, 0.09, x, 0.6, z);
    }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), glassMatRail);
    glass.position.set(cx, 0.62, z); root.add(glass);
    root.add(B(len + 0.1, 0.08, 0.12, matSteel, cx, 1.24, z));
    root.add(B(len + 0.1, 0.16, 0.3, matGranite, cx, 0.08, z));
    boxCol(cx, z, len / 2, 0.2);
  }
  buildRailing(-22.6, -10.2, -10.0); buildRailing(10.2, 22.6, -10.0);
  root.add(railPosts.build(matSteel));

  // 나무 벤치
  function buildBench(x, z, side) {
    const g = new THREE.Group();
    g.add(B(0.56, 0.09, 2.3, matWood, 0, 0.48, 0));
    g.add(B(0.1, 0.55, 2.3, matWood, side * 0.3, 0.8, 0));
    g.add(B(0.06, 0.06, 2.3, matSteelDark, side * 0.3, 1.08, 0));
    [[-0.2, -0.95], [-0.2, 0.95], [0.22, -0.95], [0.22, 0.95]].forEach(([dx, dz]) => g.add(B(0.06, 0.48, 0.06, matSteelDark, dx, 0.24, dz)));
    g.position.set(x, 0, z); root.add(g);
    boxCol(x, z, 0.45, 1.25);
  }
  [-4.0, 8.5, 13.0, 16.8].forEach((z) => { buildBench(-20.7, z, -1); buildBench(20.7, z, 1); });

  // 행사 배너 폴대 (좌우 5개씩) — 세로 현수막
  const bannerTexs = [
    T(480, 1100, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d2f6b'); gr.addColorStop(1, '#08204a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd23c'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
      drawTaegeukgi(g, w / 2, 140, 230);
      g.fillStyle = '#ffffff'; g.font = `900 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['독', '도', '는', '한', '글', '땅'].forEach((ch, i) => g.fillText(ch, w / 2, 320 + i * 112));
      g.fillStyle = '#ffe066'; g.font = `800 34px ${FONT_EN}`; g.fillText('DOKDO IS', w / 2, 1010); g.fillText('KOREAN LAND', w / 2, 1052);
    }),
    T(480, 1100, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b3222a'); gr.addColorStop(1, '#7c1218');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffe7a6'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#ffe066'; g.font = `900 88px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('독도는', w / 2, 120); g.fillText('한글땅', w / 2, 226);
      g.fillStyle = '#ffffff'; g.font = `900 66px ${FONT}`;
      ['본', '선', '무', '대'].forEach((ch, i) => g.fillText(ch, w / 2, 420 + i * 94));
      g.fillStyle = '#ffe066'; g.font = `800 44px ${FONT_EN}`; g.fillText('FINALS', w / 2, 860);
      g.fillText('STAGE', w / 2, 916);
      drawTaegeukgi(g, w / 2, 1020, 180);
    }),
    T(480, 1100, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b6f86'); gr.addColorStop(1, '#06485a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#bff1ff'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
      drawTaegeukgi(g, w / 2, 130, 210);
      g.fillStyle = '#ffffff'; g.font = `900 110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['동', '해', '의', '보', '물'].forEach((ch, i) => g.fillText(ch, w / 2, 340 + i * 124));
      g.fillStyle = '#ffe066'; g.font = `800 38px ${FONT_EN}`; g.fillText('EAST SEA', w / 2, 990); g.fillText('TREASURE', w / 2, 1036);
    }),
  ];
  function buildBannerPole(x, z, design, side) {
    const g = new THREE.Group();
    g.add(CY(0.05, 0.06, 5.4, 10, matSteel, 0, 2.7, 0));
    g.add(B(0.36, 0.16, 0.36, matGranite, 0, 0.08, 0));
    g.add(B(0.72, 0.06, 0.06, matSteel, side * -0.36, 5.32, 0));
    g.add(SP(0.07, matGold, 0, 5.45, 0));
    const bm = new THREE.MeshBasicMaterial({ map: bannerTexs[design % bannerTexs.length], side: THREE.DoubleSide, toneMapped: false });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.5), bm);
    banner.position.set(side * -0.58, 4.0, 0); banner.rotation.y = Math.PI / 2;
    g.add(banner);
    g.position.set(x, 0, z); root.add(g);
    circleCol(x, z, 0.25);
  }
  [-6, -1, 4, 9, 14].forEach((z, i) => { buildBannerPole(-22.3, z, i, -1); buildBannerPole(22.3, z, i, 1); });

  // 입구 아치 (광장 남쪽 z=18)
  {
    const z = 18.0, px = 6.6;
    [-px, px].forEach((x) => {
      root.add(B(0.55, 5.6, 0.55, matNavy, x, 2.8, z));
      root.add(B(0.72, 0.35, 0.72, matGranite, x, 0.17, z));
      root.add(B(0.62, 0.25, 0.62, matBrass, x, 5.66, z));
      circleCol(x, z, 0.42);
    });
    root.add(B(px * 2 + 0.9, 1.35, 0.55, matNavy, 0, 6.0, z));
    const signTex = T(2048, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2a5e'); gr.addColorStop(0.5, '#144a96'); gr.addColorStop(1, '#0b2a5e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd23c'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
      drawTaegeukgi(g, 150, 128, 200);
      g.fillStyle = '#ffffff'; g.font = `900 108px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('독도는 한글땅 · 독도 앞마당 메인 무대 광장', w / 2 + 80, 104);
      g.fillStyle = '#ffe066'; g.font = `800 42px ${FONT_EN}`;
      g.fillText('DOKDO IS KOREAN LAND · FRONT YARD MAIN STAGE PLAZA', w / 2 + 80, 196);
    });
    const sMat = new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false });
    const signN = new THREE.Mesh(new THREE.PlaneGeometry(px * 2 + 0.7, 1.25), sMat);
    signN.position.set(0, 6.0, z - 0.285); signN.rotation.y = Math.PI; root.add(signN);
    const signS = new THREE.Mesh(new THREE.PlaneGeometry(px * 2 + 0.7, 1.25), sMat);
    signS.position.set(0, 6.0, z + 0.285); root.add(signS);
  }

  // 관중석 접이식 의자 (3열 × 좌우 5석 = 30석) — 중앙 통로 확보
  {
    const seatB = makeBatch(), legB = makeBatch();
    [4.0, 6.0, 8.0].forEach((z) => {
      [-1, 1].forEach((side) => {
        [3.0, 4.1, 5.2, 6.3, 7.4].forEach((ax) => {
          const x = side * ax;
          seatB.add(0.52, 0.07, 0.5, x, 0.46, z);
          seatB.add(0.52, 0.5, 0.07, x, 0.74, z + 0.25);
          legB.add(0.05, 0.44, 0.05, x - 0.21, 0.22, z - 0.21);
          legB.add(0.05, 0.44, 0.05, x + 0.21, 0.22, z - 0.21);
          legB.add(0.05, 0.44, 0.05, x - 0.21, 0.22, z + 0.21);
          legB.add(0.05, 0.44, 0.05, x + 0.21, 0.22, z + 0.21);
        });
        boxCol(side * 5.2, z, 2.65, 0.42);
      });
    });
    root.add(seatB.build(std('#2c5fd1', 0.55, 0.1)));
    root.add(legB.build(matSteelDark));
  }

  // ==========================================================================
  // 10. 독도 방문 기념 포토존 아치 + 골드 트로피 + 명예방문인증서 발급대
  // ==========================================================================
  {
    const cx = PHOTO_X, z = PHOTO_Z, half = PHOTO_HALF;
    [-half, half].forEach((dx) => {
      root.add(B(0.42, 4.1, 0.42, matNavy, cx + dx, 2.05, z));
      root.add(B(0.54, 0.3, 0.54, matGranite, cx + dx, 0.15, z));
      root.add(B(0.48, 0.2, 0.48, matGold, cx + dx, 4.14, z));
      circleCol(cx + dx, z, 0.36);
    });
    const pzTex = T(1536, 320, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16356b'); gr.addColorStop(1, '#0a1f44');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd23c'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
      drawTaegeukgi(g, 148, 160, 200);
      g.fillStyle = '#ffffff'; g.font = `900 112px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('독도 방문 기념 포토존', w / 2 + 70, 120);
      g.fillStyle = '#ffe066'; g.font = `800 44px ${FONT_EN}`;
      g.fillText('DOKDO PHOTO ZONE · DOKDO IS KOREAN LAND', w / 2 + 70, 234);
    });
    root.add(B(half * 2 + 0.9, 0.95, 0.42, matNavy, cx, 4.62, z));
    const pm = new THREE.MeshBasicMaterial({ map: pzTex, toneMapped: false });
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + 0.8, 0.86), pm);
    pf.position.set(cx, 4.62, z + 0.22); root.add(pf);
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + 0.8, 0.86), pm);
    pb.position.set(cx, 4.62, z - 0.22); pb.rotation.y = Math.PI; root.add(pb);
    // 금색 사각 프레임 (포토 프레임 느낌)
    root.add(B(0.1, 3.55, 0.1, matGold, cx - half + 0.36, 2.12, z));
    root.add(B(0.1, 3.55, 0.1, matGold, cx + half - 0.36, 2.12, z));
    root.add(B(half * 2 - 0.62, 0.1, 0.1, matGold, cx, 3.85, z));
    root.add(SP(0.17, matGold, cx, 5.28, z));
    // 촬영 위치 발자국 표식
    const fpTex = T(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,214,102,0.9)';
      [[-60, 0, 0.25], [60, 0, -0.25]].forEach(([ox, oy, rot]) => {
        g.save(); g.translate(w / 2 + ox, h / 2 + oy); g.rotate(rot);
        g.beginPath(); g.ellipse(0, -30, 34, 66, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(0, 78, 26, 34, 0, 0, TAU); g.fill();
        g.restore();
      });
    });
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, depthWrite: false, opacity: 0.9 }));
    fp.rotation.x = -Math.PI / 2; fp.position.set(cx, 0.045, 2.0); fp.renderOrder = 2; root.add(fp);
  }
  // 골드 트로피 (명예 방문자 기념)
  let trophyCup = null;
  {
    const g = new THREE.Group();
    g.add(B(1.2, 1.05, 1.2, matGranite, 0, 0.525, 0));
    g.add(B(1.32, 0.08, 1.32, matBrass, 0, 1.09, 0));
    const plqTex = T(512, 256, (g2, w, h) => {
      g2.fillStyle = '#2a1c06'; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#ffd23c'; g2.lineWidth = 8; g2.strokeRect(8, 8, w - 16, h - 16);
      g2.fillStyle = '#ffe066'; g2.font = `900 58px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('명예 방문자', w / 2, 84); g2.fillText('트로피', w / 2, 150);
      g2.fillStyle = '#fff3c4'; g2.font = `800 26px ${FONT_EN}`; g2.fillText('DOKDO HONOR TROPHY', w / 2, 216);
    });
    root.add(PL(0.98, 0.49, new THREE.MeshBasicMaterial({ map: plqTex, toneMapped: false }), TROPHY_X, 0.55, TROPHY_Z + 0.605));
    const cup = new THREE.Group();
    cup.add(CY(0.34, 0.36, 0.12, 20, matGold, 0, 0.06, 0));
    cup.add(CY(0.09, 0.13, 0.32, 14, matGold, 0, 0.28, 0));
    cup.add(CY(0.46, 0.17, 0.62, 22, matGold, 0, 0.75, 0));
    cup.add(CY(0.5, 0.5, 0.06, 22, matGold, 0, 1.07, 0));
    [-1, 1].forEach((s) => {
      const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.042, 8, 18), matGold);
      hnd.position.set(s * 0.5, 0.8, 0); cup.add(hnd);
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), matGold);
    star.position.set(0, 1.3, 0); cup.add(star);
    cup.position.set(0, 1.13, 0);
    g.add(cup);
    g.position.set(TROPHY_X, 0, TROPHY_Z); root.add(g);
    trophyCup = cup;
    circleCol(TROPHY_X, TROPHY_Z, 0.86);
    const trophyGlowTex = new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,220,120,0.85)', 'rgba(255,200,80,0)'));
    textures.push(trophyGlowTex);
    const tg = new THREE.Sprite(new THREE.SpriteMaterial({ map: trophyGlowTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    tg.scale.set(3.4, 3.4, 1); tg.position.set(TROPHY_X, 2.3, TROPHY_Z); root.add(tg);
    const lbl = makeLabelSprite('명예 방문자 트로피 · HONOR TROPHY', { bg: '#3a2600', color: '#ffe066', border: '#ffd23c', fontSize: 40, scale: 0.85, cap: { maxH: 0.085, maxW: 0.34 } });
    lbl.position.set(TROPHY_X, 3.1, TROPHY_Z); root.add(lbl);
  }
  // 명예방문인증서 발급대 (데스크)
  {
    root.add(B(0.8, 1.0, 2.0, matNavy, DESK_X, 0.5, DESK_Z));
    root.add(B(0.95, 0.08, 2.15, matWhite, DESK_X, 1.04, DESK_Z));
    root.add(B(0.06, 1.5, 0.06, matSteelDark, DESK_X + 0.5, 0.75, DESK_Z - 0.8));
    root.add(B(0.06, 1.5, 0.06, matSteelDark, DESK_X + 0.5, 0.75, DESK_Z + 0.8));
    const csTex = T(1024, 384, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e3d3a'); gr.addColorStop(1, '#082622');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd23c'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
      drawTaegeukgi(g, 120, 192, 170);
      g.fillStyle = '#ffffff'; g.font = `900 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('명예방문인증서 발급대', w / 2 + 60, 138);
      g.fillStyle = '#ffe066'; g.font = `800 40px ${FONT_EN}`; g.fillText('HONORARY VISIT CERTIFICATE', w / 2 + 60, 252);
    });
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.75), new THREE.MeshBasicMaterial({ map: csTex, toneMapped: false }));
    sb.position.set(DESK_X + 0.41, 1.66, DESK_Z); sb.rotation.y = -Math.PI / 2; root.add(sb);
    // 책자·인증서 뭉치
    root.add(B(0.28, 0.05, 0.36, matWhite, DESK_X - 0.05, 1.1, DESK_Z - 0.5, { ry: 0.2 }));
    root.add(B(0.28, 0.05, 0.36, std('#e9d27a', 0.5, 0.2), DESK_X - 0.12, 1.14, DESK_Z + 0.35, { ry: -0.15 }));
    boxCol(DESK_X, DESK_Z, 0.52, 1.12);
  }

  // ==========================================================================
  // 11. 본선 퀴즈 포인트 5곳 (바닥 링 · 비콘 · Q 배지)
  // ==========================================================================
  const glowTexGold = new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,224,120,0.95)', 'rgba(255,210,80,0)'));
  textures.push(glowTexGold);
  function ringTexture(done) {
    return T(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      g.save();
      g.shadowColor = done ? '#2ee08a' : '#ffd23c'; g.shadowBlur = 16;
      g.strokeStyle = done ? '#22c97a' : '#ffd23c'; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, 104, 0, TAU); g.stroke();
      g.setLineDash([22, 16]); g.strokeStyle = done ? '#7ff0bd' : '#ff9c1a'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 82, 0, TAU); g.stroke();
      g.setLineDash([]);
      g.fillStyle = done ? '#22c97a' : '#ffd23c';
      g.beginPath(); g.moveTo(cx, cy - 38); g.lineTo(cx + 32, cy + 6); g.lineTo(cx + 12, cy + 6); g.lineTo(cx + 12, cy + 34); g.lineTo(cx - 12, cy + 34); g.lineTo(cx - 12, cy + 6); g.lineTo(cx - 32, cy + 6); g.closePath(); g.fill();
      g.restore();
    });
  }
  const downArrowTex = T(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffe066'; g.shadowColor = '#ffd23c'; g.shadowBlur = 22;
    g.beginPath(); g.moveTo(18, 30); g.lineTo(64, 84); g.lineTo(110, 30); g.lineTo(110, 62); g.lineTo(64, 116); g.lineTo(18, 62); g.closePath(); g.fill();
  });
  const spots = DOKDO_STAGE_SPOTS.map((s, i) => {
    const ringMat = new THREE.MeshBasicMaterial({ map: ringTexture(false), transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, 0.055, s.z); ring.renderOrder = 3; root.add(ring);
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: downArrowTex, transparent: true, depthWrite: false, opacity: 0.95 }));
    beacon.scale.set(1.15, 1.15, 1); beacon.position.set(s.x, 2.35, s.z); beacon.visible = false; root.add(beacon);
    const bTex = T(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const gr = g.createRadialGradient(cx, cy - 20, 10, cx, cy, 118);
      gr.addColorStop(0, '#fff4b8'); gr.addColorStop(0.55, '#ffc81e'); gr.addColorStop(1, '#d88a00');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 112, 0, TAU); g.fill();
      g.lineWidth = 14; g.strokeStyle = '#0b2a5e'; g.stroke();
      g.fillStyle = '#0b2a5e'; g.font = `900 118px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`Q${i + 1}`, cx, cy + 8);
    });
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, transparent: true, depthWrite: false }));
    badge.scale.set(1.45, 1.45, 1); badge.position.set(s.x, 3.05, s.z); badge.visible = false; root.add(badge);
    return { ...s, ring, ringMat, beacon, badge, solved: false };
  });
  const ringDoneTex = ringTexture(true);

  // ==========================================================================
  // 12. 바닥 불빛 화살표 — 광장 장애물을 피하는 BFS/Dijkstra 경로 (구간 0..4)
  // ==========================================================================
  const GRID = 0.4, BR = 0.72;
  const X0 = -21.6, Z0 = 20.8, X1 = 21.6, Z1 = -9.1;
  function computePath(from, to) {
    const nx = Math.round((X1 - X0) / GRID) + 1, nz = Math.round((Z0 - Z1) / GRID) + 1;
    const N = nx * nz;
    const blocked = new Uint8Array(N);
    const zOf = (iz) => Z0 - iz * GRID;
    const xOf = (ix) => X0 + ix * GRID;
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x = xOf(ix), z = zOf(iz);
      if (x < X0 + BR || x > X1 - BR || z < Z1 + BR || z > Z0 - BR) blocked[iz * nx + ix] = 1;
    }
    for (const c of colliders) {
      if (c.r != null) {
        const ix0 = Math.max(0, Math.floor((c.x - c.r - BR - X0) / GRID)), ix1 = Math.min(nx - 1, Math.ceil((c.x + c.r + BR - X0) / GRID));
        const iz0 = Math.max(0, Math.floor((Z0 - (c.z + c.r + BR)) / GRID)), iz1 = Math.min(nz - 1, Math.ceil((Z0 - (c.z - c.r - BR)) / GRID));
        for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
          if (Math.hypot(xOf(ix) - c.x, zOf(iz) - c.z) < c.r + BR) blocked[iz * nx + ix] = 1;
        }
      } else {
        const ix0 = Math.max(0, Math.floor((c.x - c.hw - BR - X0) / GRID)), ix1 = Math.min(nx - 1, Math.ceil((c.x + c.hw + BR - X0) / GRID));
        const iz0 = Math.max(0, Math.floor((Z0 - (c.z + c.hd + BR)) / GRID)), iz1 = Math.min(nz - 1, Math.ceil((Z0 - (c.z - c.hd - BR)) / GRID));
        for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
          if (Math.abs(xOf(ix) - c.x) < c.hw + BR && Math.abs(zOf(iz) - c.z) < c.hd + BR) blocked[iz * nx + ix] = 1;
        }
      }
    }
    const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
    const clr = new Int16Array(N).fill(999);
    const qq = new Int32Array(N); let qh = 0, qt = 0;
    for (let i = 0; i < N; i++) if (blocked[i]) { clr[i] = 0; qq[qt++] = i; }
    while (qh < qt) {
      const cur = qq[qh++]; const cx = cur % nx, cz = (cur - cx) / nx;
      for (let k = 0; k < 4; k++) {
        const ix = cx + DX[k], iz = cz + DZ[k];
        if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
        const ni = iz * nx + ix;
        if (clr[ni] > clr[cur] + 1) { clr[ni] = clr[cur] + 1; qq[qt++] = ni; }
      }
    }
    const cell = (p) => [Math.max(0, Math.min(nx - 1, Math.round((p.x - X0) / GRID))), Math.max(0, Math.min(nz - 1, Math.round((Z0 - p.z) / GRID)))];
    const freeCell = (cx, cz) => {
      if (!blocked[cz * nx + cx]) return [cx, cz];
      for (let r = 1; r <= 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const ix = cx + dx, iz = cz + dz;
        if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
        if (!blocked[iz * nx + ix]) return [ix, iz];
      }
      return [cx, cz];
    };
    const [sa, sb] = cell(from); const [ta, tb] = cell(to);
    const [sx, sz] = freeCell(sa, sb); const [tx, tz] = freeCell(ta, tb);
    const si = sz * nx + sx, ti = tz * nx + tx;
    if (blocked[si] || blocked[ti]) return null;
    const dist = new Float64Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const heap = [];
    const push = (d, i) => {
      heap.push([d, i]); let k = heap.length - 1;
      while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const tmp = heap[p]; heap[p] = heap[k]; heap[k] = tmp; k = p; }
    };
    const pop = () => {
      const top = heap[0]; const last = heap.pop();
      if (heap.length) {
        heap[0] = last; let k = 0;
        for (;;) {
          let l = 2 * k + 1, r = l + 1, m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          const tmp = heap[m]; heap[m] = heap[k]; heap[k] = tmp; k = m;
        }
      }
      return top;
    };
    dist[si] = 0; prev[si] = si; push(0, si);
    const CL = 5;
    while (heap.length) {
      const [d, cur] = pop();
      if (d > dist[cur]) continue;
      if (cur === ti) break;
      const cx = cur % nx, cz = (cur - cx) / nx;
      for (let k = 0; k < 4; k++) {
        const ix = cx + DX[k], iz = cz + DZ[k];
        if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
        const ni = iz * nx + ix;
        if (blocked[ni]) continue;
        const nd = d + 1 + 2.6 * Math.max(0, CL - clr[ni]) / CL;
        if (nd < dist[ni]) { dist[ni] = nd; prev[ni] = cur; push(nd, ni); }
      }
    }
    if (prev[ti] === -1) return null;
    const pts = [];
    let c = ti;
    while (c !== si) { const cx = c % nx, cz = (c - cx) / nx; pts.push({ x: xOf(cx), z: zOf(cz) }); c = prev[c]; }
    pts.push({ x: xOf(sx), z: zOf(sz) });
    pts.reverse();
    pts[0] = { x: from.x, z: from.z };
    pts[pts.length - 1] = { x: to.x, z: to.z };
    const simp = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = simp[simp.length - 1], b = pts[i], c2 = pts[i + 1];
      const d1x = Math.sign(Math.round((b.x - a.x) * 10)), d1z = Math.sign(Math.round((b.z - a.z) * 10));
      const d2x = Math.sign(Math.round((c2.x - b.x) * 10)), d2z = Math.sign(Math.round((c2.z - b.z) * 10));
      if (d1x !== d2x || d1z !== d2z) simp.push(b);
    }
    simp.push(pts[pts.length - 1]);
    const los = (a, b) => {
      const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.ceil(d / 0.15);
      for (let k = 1; k < n; k++) {
        const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
        const ix = Math.round((x - X0) / GRID), iz = Math.round((Z0 - z) / GRID);
        if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return false;
        const ci = iz * nx + ix;
        if (blocked[ci] || clr[ci] < 2) return false;
      }
      return true;
    };
    let ch = true;
    while (ch) { ch = false; for (let i = 1; i < simp.length - 1; i++) { if (los(simp[i - 1], simp[i + 1])) { simp.splice(i, 1); ch = true; break; } } }
    return simp;
  }

  const arrowTex = T(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const draw = (lw, style, blur, shadow) => {
      g.save(); g.shadowColor = shadow; g.shadowBlur = blur; g.strokeStyle = style; g.lineWidth = lw;
      g.beginPath(); g.moveTo(20, 92); g.lineTo(64, 38); g.lineTo(108, 92); g.stroke();
      g.beginPath(); g.moveTo(20, 52); g.lineTo(64, 2); g.lineTo(108, 52); g.stroke();
      g.restore();
    };
    draw(30, 'rgba(255,190,40,0.45)', 18, '#ffb300');
    draw(17, '#ffc81e', 8, '#ffb300');
    draw(7, '#fffbe6', 4, '#ffe066');
  });
  const segArrows = [];
  const pathInfo = [];
  DOKDO_STAGE_GOALS.forEach((gl, seg) => {
    const poly = computePath(gl.from, gl.to);
    pathInfo.push(poly ? { ok: true, pts: poly.length, len: +poly.reduce((s, p, i) => i ? s + Math.hypot(p.x - poly[i - 1].x, p.z - poly[i - 1].z) : 0, 0).toFixed(1) } : { ok: false });
    const arr = [];
    if (poly) {
      const SPACING = 1.5, SIZE = 0.98;
      let carry = 0.6;
      for (let i = 1; i < poly.length; i++) {
        const a = poly[i - 1], b = poly[i];
        const dx = b.x - a.x, dz = b.z - a.z, segLen = Math.hypot(dx, dz);
        if (segLen < 0.05) continue;
        const ux = dx / segLen, uz = dz / segLen;
        let d = carry;
        while (d < segLen - 0.25) {
          const cx = a.x + ux * d, cz = a.z + uz * d;
          const mat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
          const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mat);
          m.rotation.order = 'YXZ';
          m.rotation.x = -Math.PI / 2;
          m.rotation.y = Math.atan2(-ux, -uz);
          m.position.set(cx, 0.07, cz);
          m.renderOrder = 4; m.visible = false;
          m.userData.k = Math.round(d);
          root.add(m); arr.push(m);
          d += SPACING;
        }
        carry = d - segLen;
      }
    }
    segArrows.push(arr);
  });

  // ==========================================================================
  // 13. 꽃가루(confetti) + 조명 폭죽(fireworks) 파티클
  // ==========================================================================
  const CONF_N = 260;
  const confGeo = new THREE.BufferGeometry();
  const confPos = new Float32Array(CONF_N * 3), confCol = new Float32Array(CONF_N * 3);
  for (let i = 0; i < CONF_N; i++) confPos[i * 3 + 1] = -100;
  confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
  confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
  const confMat = new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, opacity: 0.96, depthWrite: false, sizeAttenuation: true });
  const confPoints = new THREE.Points(confGeo, confMat); confPoints.frustumCulled = false; confPoints.renderOrder = 6; root.add(confPoints);
  const conf = []; for (let i = 0; i < CONF_N; i++) conf.push({ x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1 });
  const CONF_COLORS = [[1, 0.84, 0.24], [1, 0.3, 0.36], [0.3, 0.72, 1], [1, 1, 1], [0.35, 0.9, 0.62], [1, 0.55, 0.85]];
  let confCursor = 0; let confActive = false;
  function burstConfetti(x, y, z, n = 70, power = 1) {
    for (let k = 0; k < n; k++) {
      const i = confCursor; confCursor = (confCursor + 1) % CONF_N;
      const p = conf[i]; const a = Math.random() * TAU; const sp = (1.6 + Math.random() * 4.4) * power;
      p.x = x + (Math.random() - 0.5) * 1.4; p.y = y + Math.random() * 0.6; p.z = z + (Math.random() - 0.5) * 1.4;
      p.vx = Math.cos(a) * sp * 0.65; p.vz = Math.sin(a) * sp * 0.65; p.vy = (3.2 + Math.random() * 4.6) * power;
      p.life = 1.9 + Math.random() * 1.3; p.max = p.life;
      const c = CONF_COLORS[Math.floor(Math.random() * CONF_COLORS.length)];
      confCol[i * 3] = c[0]; confCol[i * 3 + 1] = c[1]; confCol[i * 3 + 2] = c[2];
    }
    confGeo.attributes.color.needsUpdate = true; confActive = true;
  }

  const FW_N = 220;
  const fwGeo = new THREE.BufferGeometry();
  const fwPos = new Float32Array(FW_N * 3), fwCol = new Float32Array(FW_N * 3), fwBase = new Float32Array(FW_N * 3);
  for (let i = 0; i < FW_N; i++) fwPos[i * 3 + 1] = -100;
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
  fwGeo.setAttribute('color', new THREE.BufferAttribute(fwCol, 3));
  const fwMat = new THREE.PointsMaterial({ size: 0.62, vertexColors: true, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const fwPoints = new THREE.Points(fwGeo, fwMat); fwPoints.frustumCulled = false; fwPoints.renderOrder = 7; root.add(fwPoints);
  const fw = []; for (let i = 0; i < FW_N; i++) fw.push({ x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, grav: 2.4 });
  const FW_SETS = [
    [[1, 0.86, 0.36], [1, 1, 0.78], [1, 0.66, 0.2]],
    [[0.45, 0.85, 1], [0.82, 0.95, 1], [0.55, 0.7, 1]],
    [[1, 0.42, 0.42], [1, 0.78, 0.52], [1, 0.95, 0.85]],
  ];
  let fwCursor = 0; let fwActive = false;
  function launchFirework(x, y, z, n = 42, setIdx = 0) {
    const cols = FW_SETS[setIdx % FW_SETS.length];
    for (let k = 0; k < n; k++) {
      const i = fwCursor; fwCursor = (fwCursor + 1) % FW_N;
      const p = fw[i];
      const a = Math.random() * TAU, ph = Math.acos(2 * Math.random() - 1), sp = 3.2 + Math.random() * 5.2;
      p.x = x; p.y = y; p.z = z;
      p.vx = Math.sin(ph) * Math.cos(a) * sp; p.vy = Math.cos(ph) * sp + 1.4; p.vz = Math.sin(ph) * Math.sin(a) * sp * 0.55;
      p.life = 1.15 + Math.random() * 0.85; p.max = p.life; p.grav = 2.2;
      const c = cols[k % cols.length];
      fwBase[i * 3] = c[0]; fwBase[i * 3 + 1] = c[1]; fwBase[i * 3 + 2] = c[2];
      fwCol[i * 3] = c[0]; fwCol[i * 3 + 1] = c[1]; fwCol[i * 3 + 2] = c[2];
    }
    fwGeo.attributes.color.needsUpdate = true; fwActive = true;
  }

  // ==========================================================================
  // 14. 환경맵 · 조명(낮 ↔ 노을은 applyToStage가 화면 조명을 함께 전환)
  // ==========================================================================
  const envCanvas = document.createElement('canvas'); envCanvas.width = 512; envCanvas.height = 256;
  {
    const eg = envCanvas.getContext('2d');
    const egr = eg.createLinearGradient(0, 0, 0, 256);
    egr.addColorStop(0, '#2f7fe0'); egr.addColorStop(0.46, '#bfe6ff'); egr.addColorStop(0.5, '#e8f6ff'); egr.addColorStop(0.54, '#2f8fcd'); egr.addColorStop(0.7, '#8fb4cc'); egr.addColorStop(1, '#8a929c');
    eg.fillStyle = egr; eg.fillRect(0, 0, 512, 256);
    eg.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 6; i++) { eg.beginPath(); eg.ellipse(40 + i * 84, 50 + (i % 2) * 16, 46, 12, 0, 0, TAU); eg.fill(); }
  }
  const envMap = new THREE.CanvasTexture(envCanvas);
  envMap.mapping = THREE.EquirectangularReflectionMapping; envMap.colorSpace = THREE.SRGBColorSpace;
  textures.push(envMap);

  const ENV_D = { hemi: new THREE.Color('#e2f3ff'), hemiI: 1.05, amb: 0.42, sun: new THREE.Color('#fff4dc'), sunI: 1.55, sunPos: new THREE.Vector3(-16, 26, 16) };
  const ENV_S = { hemi: new THREE.Color('#ffcf9c'), hemiI: 0.82, amb: 0.34, sun: new THREE.Color('#ff9c54'), sunI: 1.3, sunPos: new THREE.Vector3(16, 9, 10) };

  // ==========================================================================
  // 15. 낮 ↔ 노을 전환
  // ==========================================================================
  let timeK = 0, timeTarget = 0;
  const _fogOut = new THREE.Color();
  function applyTime() {
    panoSunMat.opacity = timeK;
    panoDayMesh.visible = timeK < 0.995;
    const u = sky.material.uniforms;
    u.top.value.copy(skyDayTop).lerp(skySunTop, timeK);
    u.bottom.value.copy(skyDayBot).lerp(skySunBot, timeK);
    matWater.color.copy(waterDay).lerp(waterSun, timeK);
    spotGlows.forEach((g) => g.material.color.copy(glowDay).lerp(glowSun, timeK));
    coneMats.forEach((m) => { m.color.copy(coneDay).lerp(coneSun, timeK); m.opacity = 0.07 + 0.065 * timeK; });
    screenLight.color.set('#7fc8ff').lerp(new THREE.Color('#ffd08a'), timeK);
  }
  function setTimeMode(sunset, instant = false) {
    timeTarget = sunset ? 1 : 0;
    if (instant) { timeK = timeTarget; applyTime(); }
  }
  function applyToStage(st, force = false) {
    if (!st) return;
    const k = timeK;
    if (force || !st.scene.fog) {
      st.scene.fog = new THREE.Fog(fogDay.getHex(), 55, 260);
      st.scene.environment = envMap;
    }
    st.scene.fog.color.copy(fogDay).lerp(fogSun, k);
    st.scene.fog.near = 55 - 18 * k; st.scene.fog.far = 260;
    st.hemi.color.copy(ENV_D.hemi).lerp(ENV_S.hemi, k);
    st.hemi.intensity = ENV_D.hemiI + (ENV_S.hemiI - ENV_D.hemiI) * k;
    st.ambient.intensity = ENV_D.amb + (ENV_S.amb - ENV_D.amb) * k;
    st.sun.color.copy(ENV_D.sun).lerp(ENV_S.sun, k);
    st.sun.intensity = ENV_D.sunI + (ENV_S.sunI - ENV_D.sunI) * k;
    st.sun.position.copy(ENV_D.sunPos).lerp(ENV_S.sunPos, k);
    st.sun.target.position.set(0, 0, -6);
    st.sun.target.updateMatrixWorld?.();
  }

  // ==========================================================================
  // 16. 업데이트
  // ==========================================================================
  let disposed = false;
  const _timers = [];
  function later(fn, ms) { const id = setTimeout(() => { if (!disposed) { try { fn(); } catch (_) {} } }, ms); _timers.push(id); return id; }
  let lastTime = 0;

  function markSolved(i) {
    const s = spots[i]; if (!s || s.solved) return;
    s.solved = true;
    s.ring.visible = true;
    s.ringMat.map = ringDoneTex; s.ringMat.opacity = 0.85; s.ringMat.needsUpdate = true;
    s.ring.scale.set(1, 1, 1);
    s.badge.visible = false; s.beacon.visible = false;
    burstConfetti(s.x, 1.3, s.z, 60, 1.05);
    launchFirework(s.x, 3.6, s.z, 30, i % 3);
  }
  function celebrate() {
    burstConfetti(0, 4.6, 0.6, 110, 1.3);
    burstConfetti(-8, 3.8, -1.5, 56, 1.1);
    burstConfetti(8, 3.8, -1.5, 56, 1.1);
    burstConfetti(0, 8.5, -3.5, 80, 1.0);
    const bursts = [[-7, 9.6, -4, 0], [0, 11.4, -5, 1], [7, 9.6, -4, 2], [-3.6, 12.2, -8, 0], [3.6, 12.2, -8, 1], [0, 8.4, -1, 2], [-10, 7.5, -1.5, 1], [10, 7.5, -1.5, 0]];
    bursts.forEach((b, k) => later(() => launchFirework(b[0], b[1], b[2], 42, b[3]), 140 + k * 300));
    later(() => burstConfetti(0, 7.5, 2.5, 80, 0.9), 900);
    later(() => burstConfetti(0, 7.5, -1.5, 80, 0.9), 1700);
  }

  function update(dt, time) {
    lastTime = time;
    // 낮 ↔ 노을 부드러운 전환
    if (timeK !== timeTarget) {
      const dir = Math.sign(timeTarget - timeK);
      timeK += dir * dt * 0.9;
      if ((dir > 0 && timeK > timeTarget) || (dir < 0 && timeK < timeTarget)) timeK = timeTarget;
      applyTime();
    }
    // 바다 물결
    waterTex.offset.x = (time * 0.008) % 1;
    waterTex.offset.y = Math.sin(time * 0.4) * 0.012;
    // 태극기 펄럭임
    flags.forEach((f, fi) => {
      const arr = f.geo.attributes.position.array, base = f.base;
      for (let k = 0; k < arr.length; k += 3) {
        const bx = base[k], by = base[k + 1];
        const rx = Math.max(0, bx - 0.09);
        const w = Math.min(1, rx / 2.9);
        const wave = Math.sin(rx * 2.3 - time * 5.0 + fi * 1.7) * 0.24 * w + Math.sin(rx * 4.4 - time * 3.1 + by * 1.4) * 0.08 * w;
        arr[k + 2] = base[k + 2] + wave;
        arr[k + 1] = base[k + 1] - 0.07 * w * w;
      }
      f.geo.attributes.position.needsUpdate = true;
    });
    // 트로피 천천히 회전
    if (trophyCup) trophyCup.rotation.y = time * 0.7;
    // LED 스크린 미세한 밝기 맥동
    const pulse = 0.95 + 0.05 * Math.sin(time * 3.2);
    ledMat.color.setScalar(pulse);
    // 스팟 조명 글로우 맥동
    spotGlows.forEach((g, i) => { g.material.opacity = 0.72 + 0.2 * Math.sin(time * 2.6 + i); });
    // 퀴즈 포인트(링·비콘·배지)
    const activeIdx = spots.findIndex((s) => !s.solved);
    spots.forEach((s, i) => {
      const isActive = i === activeIdx;
      if (s.solved) { s.ring.visible = true; return; }
      s.ring.visible = isActive;
      if (isActive) {
        const p = 1 + 0.07 * Math.sin(time * 4);
        s.ring.scale.set(p, p, 1);
        s.ring.rotation.z = time * 0.7;
        s.ringMat.opacity = 0.72 + 0.26 * Math.sin(time * 4 + 0.5);
        s.beacon.visible = true;
        s.beacon.position.y = 2.35 + Math.sin(time * 3) * 0.16;
        s.badge.visible = true;
        s.badge.position.y = 3.05 + Math.sin(time * 2.2) * 0.09;
      } else { s.beacon.visible = false; s.badge.visible = false; }
    });
    // 바닥 불빛 화살표: 현재 구간만, 앞으로 흐르는 물결
    segArrows.forEach((arr, seg) => {
      const on = seg === activeIdx;
      arr.forEach((m) => {
        m.visible = on;
        if (!on) return;
        const k = m.userData.k || 0;
        const wave = 0.5 + 0.5 * Math.sin(time * 5 - k * 0.9);
        m.material.opacity = 0.38 + wave * 0.62;
        const sc = 0.92 + wave * 0.14;
        m.scale.set(sc, sc, 1);
      });
    });
    // 꽃가루
    if (confActive) {
      let any = false;
      for (let i = 0; i < CONF_N; i++) {
        const p = conf[i];
        if (p.life > 0) {
          any = true; p.life -= dt;
          p.vy -= 4.6 * dt; p.vx *= (1 - dt * 0.6); p.vz *= (1 - dt * 0.6);
          p.x += (p.vx + Math.sin(time * 6 + i) * 0.35) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y < 0.06) { p.y = 0.06; p.vy = 0; p.vx = 0; p.vz = 0; p.life = Math.min(p.life, 0.5); }
          confPos[i * 3] = p.x; confPos[i * 3 + 1] = p.y; confPos[i * 3 + 2] = p.z;
        } else if (confPos[i * 3 + 1] > -50) { confPos[i * 3 + 1] = -100; }
      }
      confGeo.attributes.position.needsUpdate = true;
      if (!any) confActive = false;
    }
    // 조명 폭죽
    if (fwActive) {
      let any = false;
      for (let i = 0; i < FW_N; i++) {
        const p = fw[i];
        if (p.life > 0) {
          any = true; p.life -= dt;
          p.vy -= p.grav * dt; p.vx *= (1 - dt * 0.9); p.vy *= (1 - dt * 0.3); p.vz *= (1 - dt * 0.9);
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          const k = Math.max(0, p.life / p.max);
          fwPos[i * 3] = p.x; fwPos[i * 3 + 1] = p.y; fwPos[i * 3 + 2] = p.z;
          fwCol[i * 3] = fwBase[i * 3] * k; fwCol[i * 3 + 1] = fwBase[i * 3 + 1] * k; fwCol[i * 3 + 2] = fwBase[i * 3 + 2] * k;
        } else if (fwPos[i * 3 + 1] > -50) { fwPos[i * 3 + 1] = -100; }
      }
      fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
      if (!any) fwActive = false;
    }
  }

  function dispose() {
    disposed = true;
    _timers.forEach((id) => { try { clearTimeout(id); } catch (_) {} });
    textures.forEach((tx) => { try { tx.dispose(); } catch (_) {} });
    root.traverse((o) => { if (o.isMesh) { try { o.geometry.dispose(); } catch (_) {} } });
  }

  applyTime();

  return {
    group: root,
    bounds: { minX: H.minX, maxX: H.maxX, minZ: H.minZ, maxZ: H.maxZ },
    colliders, spawn: H.spawn,
    spots, segArrows, pathInfo, flags,
    envMap,
    update, dispose, applyToStage, applyTime, setTimeMode, markSolved, celebrate,
    panoramaStatus() { return { day: { ...panoStatus.day }, sunset: { ...panoStatus.sunset } }; },
    get timeK() { return timeK; },
    get isSunset() { return timeTarget > 0.5; },
    get activeSegment() { return spots.findIndex((s) => !s.solved) < 0 ? spots.length : spots.findIndex((s) => !s.solved); },
    fogColor() { return _fogOut.copy(fogDay).lerp(fogSun, timeK); },
  };
}
