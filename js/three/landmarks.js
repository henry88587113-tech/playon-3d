// PLAY ON 3D — 관광지 상징물 '실제 느낌 + 생동감' 고퀄리티 3D 랜드마크 모음
// · 무료·저작권 안전 자료만 사용: 직접 만든 절차적 모델/텍스처 + CC0/공공도메인 사진(assets/*, 출처는 라이선스 모달에 표기)
// · 실시간 바다 파도 셰이더 · 바위 질감 · 벚꽃/꽃잎 · 유채꽃 · 풍력발전기 · 케이블카 · 비행기 · 공항철도 · 광안대교 · 감천마을 · 독도 등대/태극기
import { THREE, toon, basicMat, canvasTex, makeCloud, makeSky } from './engine.js?v=20261223-admin-broadcast1';
import { drawTaegeukgi } from '../core/flags.js?v=20261223-admin-broadcast1';

const UP = new THREE.Vector3(0, 1, 0);

// ---------------- 공통 텍스처 ----------------
let _rockTex = null;
export function rockTexture() {
  if (_rockTex) return _rockTex;
  _rockTex = canvasTex(512, 512, (c, w, h) => {
    // 회색 화산암 + 이끼 낀 절벽 질감 (fbm 근사)
    const img = c.createImageData(w, h);
    const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v; };
    const fbm = (x, y) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2; } return s; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm(x / 46, y / 30) * 0.75 + fbm(x / 9, y / 5) * 0.25;
      const crack = Math.abs(fbm(x / 60 + 3, y / 18 + 7) - 0.5) < 0.035 ? -34 : 0;
      let r = 122 + n * 62 + crack, g = 118 + n * 56 + crack, b = 112 + n * 52 + crack;
      const moss = Math.max(0, fbm(x / 70 + 11, y / 26 + 5) - 0.58) * 2.2;
      r = r * (1 - moss * 0.55) + 92 * moss * 0.55; g = g * (1 - moss * 0.35) + 132 * moss * 0.35; b = b * (1 - moss * 0.5) + 70 * moss * 0.5;
      const i = (y * w + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, r)); img.data[i + 1] = Math.max(0, Math.min(255, g)); img.data[i + 2] = Math.max(0, Math.min(255, b)); img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    // 세로 균열 · 수평 지층
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = `rgba(40,38,42,${0.12 + Math.random() * 0.18})`; c.lineWidth = 1 + Math.random() * 2.5;
      let x = Math.random() * w, y = Math.random() * h * 0.6; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 22; y += 18 + Math.random() * 26; c.lineTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 2 + Math.random() * 3; const y = Math.random() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 12, w * 0.7, y - 12, w, y + 4); c.stroke(); }
  }, { repeat: [2, 2] });
  return _rockTex;
}
export function rockMat() { return new THREE.MeshStandardMaterial({ map: rockTexture(), roughness: 0.95, metalness: 0.02, color: '#d9d6d0' }); }
function photoMat(url, opts = {}) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, side: opts.side ?? THREE.DoubleSide, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, fog: opts.fog ?? true });
}

// ---------------- 실시간 바다 파도 셰이더 ----------------
export function seaMesh({ size = 240, seg = 70, deep = '#0f5fa8', shallow = '#46c6e0', y = 0, foam = 1, amp = 1 } = {}) {
  const uniforms = {
    uTime: { value: 0 }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uFoam: { value: foam }, uAmp: { value: amp },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true,
    vertexShader: `uniform float uTime; uniform float uAmp; varying vec2 vUv; varying float vW;
      void main(){ vUv=uv; vec3 p=position;
        float w = sin(p.x*0.16 + uTime*1.5)*0.30 + sin(p.y*0.22 + uTime*1.05)*0.24 + sin((p.x+p.y)*0.42 + uTime*2.2)*0.10;
        p.z += w * uAmp; vW = w * uAmp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform float uFoam; varying vec2 vUv; varying float vW;
      void main(){ float w = sin(vUv.x*320.0 + uTime*2.2)*sin(vUv.y*240.0 - uTime*1.6);
        float n = sin(vUv.x*70.0 + uTime*0.9)*0.5+0.5;
        vec3 col = mix(uDeep, uShallow, clamp(n*0.55 + vW*0.9 + 0.18, 0.0, 1.0));
        float glint = smoothstep(0.86, 1.0, sin(vUv.x*420.0 + vUv.y*380.0 + uTime*3.1)*0.5+0.5);
        col += vec3(1.0,0.98,0.9) * glint * 0.28;
        float foamBand = smoothstep(0.86, 1.0, sin(vUv.y*70.0 + sin(vUv.x*22.0+uTime)*2.2 + uTime*2.2)*0.5+0.5) * smoothstep(0.24, 0.5, vW) * uFoam;
        col = mix(col, vec3(1.0), foamBand*0.38);
        gl_FragColor = vec4(col, 0.93); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, seg, seg), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = false;
  return { mesh, update(t) { uniforms.uTime.value = t; } };
}

// ---------------- 갈매기 떼 ----------------
export function makeGullFlock(group, updaters, { count = 7, cx = 0, cz = -18, radius = 16, y = 11, spread = 4 } = {}) {
  const gulls = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), basicMat('#ffffff')); body.scale.set(1, 0.7, 2.1); g.add(body);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.34), basicMat('#f4f7fb')); wl.position.x = -0.46; g.add(wl);
    const wr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.34), basicMat('#f4f7fb')); wr.position.x = 0.46; g.add(wr);
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.26), basicMat('#5c6474')); tipL.position.x = -0.9; wl.add(tipL);
    const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.26), basicMat('#5c6474')); tipR.position.x = 0.9; wr.add(tipR);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), basicMat('#ffb400')); beak.rotation.x = Math.PI / 2; beak.position.z = 0.4; g.add(beak);
    group.add(g);
    gulls.push({ g, wl, wr, r: radius * (0.6 + (i % 4) * 0.22), y: y + (i % 3) * spread * 0.5, off: i * 1.17, sp: 0.28 + (i % 3) * 0.06, cx, cz });
  }
  updaters.push((dt, t) => {
    gulls.forEach((x) => {
      const a = t * x.sp + x.off;
      x.g.position.set(x.cx + Math.cos(a) * x.r, x.y + Math.sin(t * 1.7 + x.off) * 0.55, x.cz + Math.sin(a) * x.r * 0.45);
      x.g.rotation.y = -a + Math.PI / 2;
      x.g.rotation.z = Math.sin(a) * 0.25;
      const flap = Math.sin(t * 8 + x.off) * 0.6; x.wl.rotation.z = flap; x.wr.rotation.z = -flap;
    });
  });
  return gulls;
}

// ---------------- 바람에 펄럭이는 태극기 (SVG/Canvas 태극기 + 정점 파동) ----------------
export function makeWavingFlag(w = 1.7, h = 1.13) {
  const tex = canvasTex(320, 213, (c, cw, ch) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, cw, ch); drawTaegeukgi(c, cw / 2, ch / 2, cw); });
  const geo = new THREE.PlaneGeometry(w, h, 18, 10);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  const base = geo.attributes.position.array.slice();
  return {
    mesh,
    update(t) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const k = (x + w / 2) / w; // 고정된 깃대 쪽(왼쪽)은 흔들림 0
        pos.setZ(i, Math.sin(x * 4.2 + t * 4.6 + y * 1.6) * 0.13 * k + Math.sin(t * 2.1 + x * 2) * 0.04 * k);
        pos.setY(i, y + Math.sin(x * 3 + t * 3.4) * 0.03 * k);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    },
  };
}

// ---------------- 벚꽃나무 + 떨어지는 꽃잎 ----------------
export function makeCherryTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 2.0, 8), toon('#7a5238')); trunk.position.y = 1.0; trunk.castShadow = true; g.add(trunk);
  [[0.5, 2.3, 0.2], [-0.45, 2.5, -0.2], [0, 2.9, 0]].forEach(([x, y, z], i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.1, 6), toon('#7a5238')); b.position.set(x * 0.6, y - 0.4, z * 0.6); b.rotation.z = -x * 0.8; g.add(b); });
  const pinks = ['#ffb7d5', '#ff9ec7', '#ffd0e4', '#ffc4dd', '#f78fb8'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 0.5 + (i % 3) * 0.42;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.55 + (i % 3) * 0.14, 9, 7), toon(pinks[i % pinks.length]));
    s.position.set(Math.cos(a) * r, 2.85 + Math.sin(i * 1.7) * 0.5, Math.sin(a) * r * 0.9);
    s.castShadow = true; g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}
export function makePetalRain(group, updaters, { count = 90, x0 = -7, x1 = 7, z0 = -20, z1 = 4, top = 14, bottom = 0 } = {}) {
  const petals = [];
  const geo = new THREE.PlaneGeometry(0.16, 0.11);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffb7d5', side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    const st = { x: x0 + Math.random() * (x1 - x0), y: bottom + Math.random() * (top - bottom), z: z0 + Math.random() * (z1 - z0), ph: Math.random() * 6.28, sp: 0.55 + Math.random() * 0.7, sw: 0.5 + Math.random() * 0.8 };
    m.position.set(st.x, st.y, st.z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    group.add(m); petals.push({ m, st });
  }
  updaters.push((dt, t) => {
    petals.forEach(({ m, st }) => {
      st.y -= st.sp * dt; st.x += Math.sin(t * 1.3 + st.ph) * st.sw * dt * 0.6;
      if (st.y < bottom) { st.y = top; st.x = x0 + Math.random() * (x1 - x0); st.z = z0 + Math.random() * (z1 - z0); }
      m.position.set(st.x, st.y, st.z);
      m.rotation.x = t * 1.8 + st.ph; m.rotation.z = Math.sin(t + st.ph) * 0.9;
    });
  });
}

// ---------------- 유채꽃밭 (바람에 흔들림) ----------------
export function makeFlowerField(group, updaters, { count = 90, x0 = -9, x1 = 9, z0 = -16, z1 = -3, y = 0, color = '#ffe14d' } = {}) {
  const items = [];
  const headGeo = new THREE.SphereGeometry(0.11, 6, 5);
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.025, 0.52, 4);
  const headMat = new THREE.MeshBasicMaterial({ color });
  const stemMat = new THREE.MeshBasicMaterial({ color: '#4aa64a' });
  const cap = Math.min(count, 150);
  for (let i = 0; i < cap; i++) {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat); stem.position.y = 0.26; g.add(stem);
    for (let k = 0; k < 3; k++) { const hd = new THREE.Mesh(headGeo, headMat); hd.position.set((k - 1) * 0.1, 0.54 + (k === 1 ? 0.05 : 0), (k % 2) * 0.06); g.add(hd); }
    g.position.set(x0 + Math.random() * (x1 - x0), y, z0 + Math.random() * (z1 - z0));
    const s = 0.8 + Math.random() * 0.8; g.scale.setScalar(s);
    group.add(g); items.push({ g, ph: Math.random() * 6.28 });
  }
  updaters.push((dt, t) => { items.forEach(({ g, ph }) => { g.rotation.z = Math.sin(t * 1.9 + ph + g.position.x * 0.35) * 0.16; g.rotation.x = Math.cos(t * 1.4 + ph) * 0.08; }); });
}

// ---------------- 돌하르방 ----------------
export function makeDolHareubang(scale = 1) {
  const g = new THREE.Group();
  const rm = rockMat();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.15, 10), rm); body.position.y = 0.58; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), rm); head.position.y = 1.38; head.scale.set(1, 0.95, 0.95); head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.34, 12), rm); hat.position.y = 1.86; hat.castShadow = true; g.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 12), rm); brim.position.y = 1.7; g.add(brim);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#2b2b2b' });
  [-0.16, 0.16].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), eyeMat); e.position.set(x, 1.44, 0.32); e.scale.set(1, 1, 0.5); g.add(e); });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), rm); nose.position.set(0, 1.3, 0.4); g.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.06), eyeMat); mouth.position.set(0, 1.16, 0.4); g.add(mouth);
  [-0.42, 0.42].forEach((x) => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 4, 6), rm); arm.position.set(x, 0.78, 0.1); arm.rotation.z = x > 0 ? -0.5 : 0.5; g.add(arm); });
  g.scale.setScalar(scale);
  return g;
}

// ---------------- 풍력발전기 (회전) ----------------
export function makeWindTurbine(updaters, { x = 0, y = 0, z = 0, scale = 1, speed = 1.1 } = {}) {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 6, 10), toon('#f4f7fb')); tower.position.y = 3; tower.castShadow = true; g.add(tower);
  const nac = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.62), toon('#e9eef7')); nac.position.set(0, 6.05, 0.1); g.add(nac);
  const rotor = new THREE.Group(); rotor.position.set(0, 6.05, 0.46);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.05), toon('#ffffff')); b.position.y = 1.25; const holder = new THREE.Group(); holder.rotation.z = (i / 3) * Math.PI * 2; holder.add(b); rotor.add(holder); }
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), toon('#e8483c')));
  g.add(rotor); g.position.set(x, y, z); g.scale.setScalar(scale);
  updaters.push((dt, t) => { rotor.rotation.z += dt * speed; });
  return g;
}

// ---------------- 등대 불빛 회전 빔 ----------------
export function makeLighthouseBeam(color = '#fff3a8') {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 14, 16, 1, true), beamMat);
  beam.rotation.z = Math.PI / 2; beam.position.x = 7; g.add(beam);
  const beam2 = beam.clone(); beam2.rotation.y = Math.PI; g.add(beam2);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#fffbe0' })); g.add(lamp);
  return { group: g, update(t) { g.rotation.y = t * 0.9; beamMat.opacity = 0.16 + Math.sin(t * 4) * 0.06; } };
}

// =====================================================================
// 1) 인천공항 — 곡선 아치형 지붕 · 유리벽 터미널 · 활주로 · 움직이는 비행기/공항철도
// =====================================================================
export function buildAirportScene() {
  const group = new THREE.Group();
  const updaters = [];
  const sky = makeSky('#3aa7ff', '#dff3ff'); group.add(sky);
  for (let i = 0; i < 7; i++) { const c = makeCloud(1.4 + (i % 3) * 0.5); c.position.set(-38 + i * 12, 16 + (i % 3) * 4, -40 - i * 4); group.add(c); updaters.push((dt) => { c.position.x += dt * 0.8; if (c.position.x > 55) c.position.x = -55; }); }
  // 활주로 + 유도로
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshStandardMaterial({ color: '#8e99a8', roughness: 0.95 })); apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.02, -20); group.add(apron);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 40), new THREE.MeshStandardMaterial({ color: '#7fc96a', roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.01, 26); group.add(grass);
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(120, 9), new THREE.MeshStandardMaterial({ color: '#3c4350', roughness: 0.9 })); runway.rotation.x = -Math.PI / 2; runway.position.set(0, 0.01, -24); group.add(runway);
  const dashTex = canvasTex(512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) c.fillRect(i * 64 + 12, 28, 40, 8); }); dashTex.wrapS = THREE.RepeatWrapping; dashTex.repeat.set(6, 1);
  const dashes = new THREE.Mesh(new THREE.PlaneGeometry(120, 1.2), new THREE.MeshBasicMaterial({ map: dashTex, transparent: true })); dashes.rotation.x = -Math.PI / 2; dashes.position.set(0, 0.03, -24); group.add(dashes);
  // 터미널 — 곡선 아치형 유리 돔 지붕 + 흰 철골 아치 리브 (인천공항 여객터미널 느낌)
  const terminal = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({ color: '#9bd8ff', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.9, emissive: '#2a6fb0', emissiveIntensity: 0.28, side: THREE.DoubleSide });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#f7faff', roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const ribMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.25 });
  const T_W = 46, T_D = 17, ARCH = 8.2, FLAT = 0.78;
  // 유리 곡면(반원 아치를 옆으로 눌러 만든 터널형 지붕·벽)
  const gGeo = new THREE.CylinderGeometry(ARCH, ARCH, T_W, 40, 1, true, -Math.PI / 2, Math.PI);
  const glassVault = new THREE.Mesh(gGeo, glassMat); glassVault.rotation.z = Math.PI / 2; glassVault.scale.set(FLAT, 1, 1); glassVault.position.y = 0.4; terminal.add(glassVault);
  // 꼭대기 흰 지붕 띠 (아치 크라운)
  const rGeo = new THREE.CylinderGeometry(ARCH + 0.35, ARCH + 0.35, T_W + 1.2, 12, 1, true, -0.42, 0.84);
  const crown = new THREE.Mesh(rGeo, roofMat); crown.rotation.z = Math.PI / 2; crown.scale.set(FLAT, 1, 1); crown.position.y = 0.4; terminal.add(crown);
  // 좌우 흰 띠 (유리벽 하단)
  [-1, 1].forEach((sgn) => { const skirt = new THREE.Mesh(new THREE.BoxGeometry(T_W + 1.4, 0.8, 1.0), roofMat); skirt.position.set(0, 0.5, sgn * (ARCH - 0.35)); terminal.add(skirt); });
  // 흰 철골 아치 리브 8개
  for (let i = 0; i < 8; i++) {
    const x = -T_W / 2 + i * (T_W / 7);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(ARCH + 0.18, 0.24, 6, 30, Math.PI), ribMat);
    rib.rotation.y = Math.PI / 2; rib.scale.set(1, FLAT, 1); rib.position.set(x, 0.4, 0); terminal.add(rib);
    const rib2 = new THREE.Mesh(new THREE.TorusGeometry(ARCH + 0.18, 0.12, 6, 30, Math.PI), ribMat);
    rib2.rotation.y = Math.PI / 2; rib2.scale.set(1, FLAT, 1); rib2.position.set(x + T_W / 14, 0.4, 0); terminal.add(rib2);
  }
  // 터미널 바닥/기단 + 입구
  const base = new THREE.Mesh(new THREE.BoxGeometry(T_W + 2, 0.5, T_D + 2), new THREE.MeshStandardMaterial({ color: '#dfe5ee', roughness: 0.8 })); base.position.set(0, 0.25, 0); terminal.add(base);
  [-1, 1].forEach((sgn) => { const doorMat = new THREE.MeshStandardMaterial({ color: '#1d5fa8', roughness: 0.2, metalness: 0.4, emissive: '#0d2f55', emissiveIntensity: 0.4 }); const door = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.0, 0.3), doorMat); door.position.set(0, 1.9, sgn * (ARCH - 0.9)); terminal.add(door); });
  terminal.position.set(0, 0, -14); group.add(terminal);
  // 관제탑
  const tower = new THREE.Group();
  tower.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 11, 14), new THREE.MeshStandardMaterial({ color: '#eef2f8', roughness: 0.6 })).translateY(5.5));
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.5, 2.2, 16), new THREE.MeshStandardMaterial({ color: '#7cc4ff', roughness: 0.15, metalness: 0.4, emissive: '#1f5d99', emissiveIntensity: 0.3 })); cab.position.y = 12.1; tower.add(cab);
  tower.add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 16), new THREE.MeshStandardMaterial({ color: '#ffffff' })).translateY(13.4));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4d4d' })); beacon.position.y = 14.2; tower.add(beacon);
  tower.position.set(14, 0, -2); group.add(tower);
  updaters.push((dt, t) => { beacon.material.color.set(Math.sin(t * 3) > 0 ? '#ff4d4d' : '#7a1010'); });
  // 움직이는 비행기 (이륙 → 활주로 → 하늘로)
  function makePlane() {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 7.5, 6, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.2 })); body.rotation.z = Math.PI / 2; p.add(body);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 2.2, 14), new THREE.MeshStandardMaterial({ color: '#2f6fe0' })); stripe.rotation.z = Math.PI / 2; stripe.position.x = 0.5; p.add(stripe);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), new THREE.MeshStandardMaterial({ color: '#2f6fe0' })); nose.position.x = 4.7; nose.scale.set(1.1, 1, 1); p.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 13), new THREE.MeshStandardMaterial({ color: '#e8eef8', roughness: 0.4 })); wing.position.set(0.2, 0.12, 0); p.add(wing);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.2), new THREE.MeshStandardMaterial({ color: '#2f6fe0' })); wingL.position.set(-0.6, 0.3, -6.2); wingL.rotation.x = 0.35; p.add(wingL);
    const wingR = wingL.clone(); wingR.position.z = 6.2; wingR.rotation.x = -0.35; p.add(wingR);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.22), new THREE.MeshStandardMaterial({ color: '#2f6fe0' })); tail.position.set(-4.3, 1.2, 0); tail.rotation.z = 0.35; p.add(tail);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 4.4), new THREE.MeshStandardMaterial({ color: '#e8eef8' })); stab.position.set(-4.4, 0.3, 0); p.add(stab);
    for (const z of [-3.6, 3.6]) { const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 10), new THREE.MeshStandardMaterial({ color: '#9aa6b8' })); eng.rotation.x = Math.PI / 2; eng.position.set(0.2, -0.45, z); p.add(eng); }
    p.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return p;
  }
  const plane = makePlane(); group.add(plane);
  const plane2 = makePlane(); plane2.scale.setScalar(0.8); group.add(plane2);
  updaters.push((dt, t) => {
    const cyc = (t * 0.055) % 1; // 0~1: 활주 → 이륙 → 하늘
    const x = -58 + cyc * 130;
    const lift = Math.max(0, (cyc - 0.45) * 1.1);
    plane.position.set(x, 1.1 + lift * 16, -24 - lift * 12);
    plane.rotation.z = cyc > 0.45 ? Math.min(0.28, (cyc - 0.45) * 0.9) : 0;
    plane.rotation.y = cyc > 0.45 ? -0.18 : 0;
    // 두 번째 비행기: 먼 하늘을 천천히 횡단
    plane2.position.set(-70 + ((t * 0.07 + 0.4) % 1) * 140, 20 + Math.sin(t * 0.4) * 0.6, -52);
    plane2.rotation.y = 0;
  });
  // 공항철도 (AREX) — 터미널 앞을 달리는 은색·하늘색 열차
  const train = new THREE.Group();
  const trainMat = new THREE.MeshStandardMaterial({ color: '#e9eff8', roughness: 0.35, metalness: 0.35 });
  const trainBlue = new THREE.MeshStandardMaterial({ color: '#2a8fe0', roughness: 0.35, metalness: 0.25 });
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group();
    car.add(new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.7, 1.9), trainMat));
    const win = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.7, 1.94), new THREE.MeshStandardMaterial({ color: '#19446e', roughness: 0.1, metalness: 0.5, emissive: '#0d2a4a', emissiveIntensity: 0.4 })); win.position.y = 0.28; car.add(win);
    const band = new THREE.Mesh(new THREE.BoxGeometry(4.64, 0.34, 1.94), trainBlue); band.position.y = -0.55; car.add(band);
    car.position.x = i * 5.0 - 9; train.add(car);
    car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  train.position.set(0, 1.25, 8); group.add(train);
  const railMat = new THREE.MeshStandardMaterial({ color: '#b8c2d0', roughness: 0.5, metalness: 0.6 });
  [-0.8, 0.8].forEach((z) => { const rail = new THREE.Mesh(new THREE.BoxGeometry(130, 0.12, 0.12), railMat); rail.position.set(0, 0.28, 8 + z); group.add(rail); });
  const viaduct = new THREE.Mesh(new THREE.BoxGeometry(130, 0.35, 3.6), new THREE.MeshStandardMaterial({ color: '#d6dde8', roughness: 0.85 })); viaduct.position.set(0, 0.1, 8); group.add(viaduct);
  updaters.push((dt, t) => {
    const x = ((t * 16) % 150) - 75;
    train.position.x = x;
    train.rotation.y = 0;
  });
  // 터미널 앞 주차장/버스 + 수목
  for (let i = 0; i < 8; i++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 2.2, 7), toon('#8a5a3c')); const lf = new THREE.Mesh(new THREE.SphereGeometry(1.5 + (i % 2) * 0.4, 9, 7), toon('#4fbf62')); tr.position.set(-30 + i * 8.6, 1.1, 4 + (i % 2) * 2); lf.position.set(tr.position.x, 3.2, tr.position.z); group.add(tr, lf); }
  const logo = makeCanvasBoard(512, 128, (c, w, h) => { c.fillStyle = '#1b3f8f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 50px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('INCHEON AIRPORT', w / 2, h / 2); });
  logo.position.set(-9.5, 4.4, -4.2); logo.scale.set(7.2, 1.8, 1); group.add(logo);
  return { group, sky, updaters, update(dt, t) { updaters.forEach((f) => f(dt, t)); }, dispose() { updaters.length = 0; } };
}
function makeCanvasBoard(w, h, draw) {
  const tex = canvasTex(w, h, draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
}

// =====================================================================
// 2) 남산타워 — 벚꽃나무 + 떨어지는 꽃잎 · 붉은 케이블카 · 실제 비율 N서울타워(야간 조명) · 서울 스카이라인
// =====================================================================
export function buildNamsanTower(scale = 1) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f3f7fd', roughness: 0.45, metalness: 0.1 });
  const steel = new THREE.MeshStandardMaterial({ color: '#d9e3f2', roughness: 0.4, metalness: 0.3 });
  // 기단 (남산 팔각 정자 느낌)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 1.0, 8), new THREE.MeshStandardMaterial({ color: '#cfd8e6', roughness: 0.8 })); base.position.y = 0.5; g.add(base);
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.5, 0.6, 8), white); base2.position.y = 1.3; g.add(base2);
  // 타워 몸통 (아래는 굵고 위로 갈수록 가늘게, 3단)
  const shaft1 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.86, 3.2, 16), white); shaft1.position.y = 3.2; g.add(shaft1);
  const shaft2 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.66, 2.6, 16), steel); shaft2.position.y = 6.1; g.add(shaft2);
  // 전망대 (원통 2층 + 유리창 띠 + 조명)
  const deckMat = new THREE.MeshStandardMaterial({ color: '#e9f2ff', roughness: 0.3, metalness: 0.3 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.95, 28), deckMat); deck.position.y = 8.0; g.add(deck);
  const deckTop = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.42, 0.2, 28), white); deckTop.position.y = 8.58; g.add(deckTop);
  const deckBot = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.3, 0.22, 28), white); deckBot.position.y = 7.42; g.add(deckBot);
  // 전망대 창문 (따뜻한 불빛 — 밤/낮 모두 반짝)
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.08), winMat);
    w.position.set(Math.cos(a) * 1.43, 8.0, Math.sin(a) * 1.43); w.rotation.y = -a + Math.PI / 2; g.add(w);
  }
  const ringMat = new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: 0.75 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 34), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 8.62; g.add(ring);
  const ring2 = ring.clone(); ring2.position.y = 7.38; g.add(ring2);
  // 상부 기둥 + 안테나 3개
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.1, 12), white); neck.position.y = 9.2; g.add(neck);
  const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#e8483c' })); ant1.position.y = 10.5; g.add(ant1);
  const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 8), white); ant2.position.set(0.28, 10.2, 0.1); g.add(ant2);
  const ant3 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 8), white); ant3.position.set(-0.28, 10.2, -0.1); g.add(ant3);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5347' })); tip.position.y = 11.35; g.add(tip);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.scale.setScalar(scale);
  return { group: g, tip, ringMat, winMat };
}

export function enhanceNamsan(group, updaters, { TOP_Y = 11, TOP_Z = -23, STEPS = 20, STEP_D = 1.15, WIDTH = 5 } = {}) {
  // 계단 양옆 벚꽃나무 길
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const t = makeCherryTree(0.78 + (i % 3) * 0.12);
    const z = -3 - Math.floor(i / 2) * (STEPS * STEP_D / 7);
    const y = Math.max(0, (-z / (STEPS * STEP_D)) * TOP_Y);
    t.position.set(side * (WIDTH / 2 + 3.0 + (i % 3) * 0.9), y, z);
    group.add(t);
  }
  makePetalRain(group, updaters, { count: 90, x0: -WIDTH / 2 - 2.5, x1: WIDTH / 2 + 2.5, z0: -STEPS * STEP_D - 4, z1: 2, top: TOP_Y + 6, bottom: 0 });
  // 붉은 케이블카 + 케이블
  const cableMat = new THREE.MeshBasicMaterial({ color: '#404a5c' });
  const pA = new THREE.Vector3(-11, 6.5, -2), pB = new THREE.Vector3(2.2, TOP_Y + 5.5, TOP_Z - 1.2);
  const cableDir = new THREE.Vector3().subVectors(pB, pA); const cableLen = cableDir.length();
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, cableLen, 5), cableMat);
  cable.position.copy(pA).addScaledVector(cableDir, 0.5); cable.quaternion.setFromUnitVectors(UP, cableDir.clone().normalize()); group.add(cable);
  const cableB = cable.clone(); cableB.position.y -= 0.35; group.add(cableB);
  const car = new THREE.Group();
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.1), new THREE.MeshStandardMaterial({ color: '#e8483c', roughness: 0.4, metalness: 0.15 })); cabin.position.y = -0.95; car.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.2), new THREE.MeshStandardMaterial({ color: '#ffffff' })); roof.position.y = -0.34; car.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.5, 1.14), new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.15, metalness: 0.4, emissive: '#2a6fa8', emissiveIntensity: 0.3 })); win.position.y = -0.82; car.add(win);
  const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: '#6b7486' })); hanger.position.y = -0.12; car.add(hanger);
  group.add(car);
  // 케이블카 정류장 (산 아래)
  const station = new THREE.Group();
  station.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.6), new THREE.MeshStandardMaterial({ color: '#f0f4fb', roughness: 0.7 })).translateY(1.1));
  station.add(new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.2, 4), new THREE.MeshStandardMaterial({ color: '#e8483c', roughness: 0.5 })).translateY(2.75));
  station.position.set(-11, 0, -2); station.rotation.y = 0.2; group.add(station);
  updaters.push((dt, t) => {
    const u = (Math.sin(t * 0.14) * 0.5 + 0.5) * 0.8 + 0.05;
    car.position.copy(pA).addScaledVector(cableDir, u); car.position.y -= 0.18;
    car.rotation.z = Math.sin(t * 1.2) * 0.03;
  });
  // 멀리 서울 스카이라인 (남산에서 내려다보는 도시)
  const skyline = new THREE.Group();
  const bMat = new THREE.MeshBasicMaterial({ color: '#9fb6d8' });
  const bMat2 = new THREE.MeshBasicMaterial({ color: '#b9cbe6' });
  for (let i = 0; i < 34; i++) {
    const h = 2 + (i * 37 % 9) * 0.7;
    const w = 1.2 + (i * 13 % 5) * 0.4;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), i % 2 ? bMat : bMat2);
    const a = -1.25 + (i / 34) * 2.5;
    b.position.set(Math.sin(a) * 42, -TOP_Y + h / 2 + 2.2, -Math.cos(a) * 42 + TOP_Z * 0.3);
    skyline.add(b);
  }
  group.add(skyline);
  // 공원 가로등
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1; const z = -2 - i * 3.6; const y = Math.max(0, (-z / (STEPS * STEP_D)) * TOP_Y);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), new THREE.MeshStandardMaterial({ color: '#4a5568' })); post.position.set(side * (WIDTH / 2 + 0.9), y + 1.1, z); group.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); lamp.position.set(side * (WIDTH / 2 + 0.9), y + 2.25, z); group.add(lamp);
  }
}

// =====================================================================
// 4) 제주 성산일출봉 · 올레길 — 바위 절벽 분화구 · 돌하르방 · 유채꽃밭 · 풍력발전기 · 푸른 바다 파도
// =====================================================================
export function enhanceSeongsan(group, updaters, { TOP_Y = 11, TOP_Z = -23 } = {}) {
  const sea = seaMesh({ size: 260, seg: 70, deep: '#0d6ab5', shallow: '#3fd0e6', y: -0.32 }); group.add(sea.mesh);
  updaters.push((dt, t) => sea.update(t));
  // 성산일출봉 절벽 (실제 바위 질감의 거대한 분화구)
  const cliff = new THREE.Group();
  const rm = rockMat();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 10.5, 5.4, 26, 3), rm); outer.position.y = 2.7; outer.receiveShadow = true; cliff.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 1.1, 24), new THREE.MeshStandardMaterial({ color: '#6fae4f', roughness: 0.95 })); inner.position.y = 5.45; cliff.add(inner);
  const crater = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.3, 0.5, 22), new THREE.MeshStandardMaterial({ color: '#3f7f45', roughness: 1 })); crater.position.y = 5.3; cliff.add(crater);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1.5, 22), new THREE.MeshStandardMaterial({ color: '#8fd8ff', roughness: 0.15, metalness: 0.2, emissive: '#3a86b8', emissiveIntensity: 0.2 })); lake.rotation.x = -Math.PI / 2; lake.position.y = 5.58; cliff.add(lake);
  // 분화구 능선 바위들
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 5.0 + (i % 3) * 0.3;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.18, 0), rm);
    rock.position.set(Math.cos(a) * r, 5.75 + (i % 2) * 0.15, Math.sin(a) * r); rock.rotation.set(i, i * 2, i * 0.5); rock.castShadow = true; cliff.add(rock);
  }
  cliff.position.set(0, 0, TOP_Z - 4.5); group.add(cliff);
  // 기슭 유채꽃밭 + 잔디
  makeFlowerField(group, updaters, { count: 130, x0: -10, x1: 10, z0: TOP_Z + 5.5, z1: 6, y: 0.05 });
  // 돌하르방 2기 (계단 입구 좌우) — 밤에 불빛 켜지는 등잔 느낌
  const h1 = makeDolHareubang(1.0); h1.position.set(-3.9, 0.1, 2.2); h1.rotation.y = 0.35; group.add(h1);
  const h2 = makeDolHareubang(0.92); h2.position.set(3.9, 0.1, 2.2); h2.rotation.y = -0.35; group.add(h2);
  // 풍력발전기 3기 (제주 바람)
  group.add(makeWindTurbine(updaters, { x: -16, y: 0.4, z: TOP_Z - 8, scale: 1.0, speed: 1.2 }));
  group.add(makeWindTurbine(updaters, { x: 15, y: 0.4, z: TOP_Z - 12, scale: 0.9, speed: 1.05 }));
  group.add(makeWindTurbine(updaters, { x: -22, y: 0.4, z: TOP_Z - 20, scale: 0.75, speed: 0.95 }));
  // 해녀 태왁(부표) · 바다 갈매기
  makeGullFlock(group, updaters, { count: 6, cx: 0, cz: TOP_Z - 16, radius: 14, y: 13, spread: 3 });
  // 해 뜨는 태양 광선
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.2, 18, 12), new THREE.MeshBasicMaterial({ color: '#fff2a8' })); sun.position.set(-16, 22, -48); group.add(sun);
}

export function enhanceOlle(group, updaters, { length = 64 } = {}) {
  // 제주 올레길: 바다 쪽(오른쪽) 푸른 파도 + 현무암 돌담 + 유채꽃 + 성산일출봉 실루엣 + 갈매기
  const sea = seaMesh({ size: 84, seg: 44, deep: '#0f6fbb', shallow: '#4fd3e6', y: -0.42 });
  sea.mesh.position.set(51, -0.42, -length / 2 + 4); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(14, length + 40), new THREE.MeshStandardMaterial({ color: '#f2dcae', roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(13, -0.02, -length / 2); group.add(sand);
  const rm = rockMat();
  for (let i = 0; i < 26; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + (i % 3) * 0.2, 0), rm); r.position.set(9.5 + (i % 2) * 0.5, 0.35, 2 - i * (length / 24)); r.rotation.set(i, i * 1.7, i * 0.4); r.castShadow = true; group.add(r);
  }
  makeFlowerField(group, updaters, { count: 110, x0: -14, x1: -8.4, z0: -length, z1: 2, y: 0 });
  // 멀리 성산일출봉 실루엣
  const cliff = new THREE.Group();
  const big = new THREE.Mesh(new THREE.CylinderGeometry(7, 13, 8, 20), rm); big.position.y = 4; cliff.add(big);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.5, 1.6, 18), new THREE.MeshStandardMaterial({ color: '#6fae4f', roughness: 0.95 })); top.position.y = 8.6; cliff.add(top);
  cliff.position.set(30, 0, -length - 32); group.add(cliff);
  group.add(makeWindTurbine(updaters, { x: -20, y: 0, z: -length * 0.6, scale: 0.9 }));
  makeGullFlock(group, updaters, { count: 6, cx: 14, cz: -length / 2, radius: 16, y: 10, spread: 3 });
}

// =====================================================================
// 5) 부산 해운대 · 감천문화마을 — 광안대교 아치·바다 반사 · 알록달록 계단식 집들 · 파라솔 · 갈매기 · 파도
// =====================================================================
export function makeGwanganBridge(updaters, { x = 0, y = 0, z = -40, scale = 1 } = {}) {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: '#e8edf6', roughness: 0.6 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(90, 1.1, 4.2), deckMat); deck.position.y = 5.2; g.add(deck);
  const road = new THREE.Mesh(new THREE.BoxGeometry(90, 0.12, 2.4), new THREE.MeshBasicMaterial({ color: '#5a6373' })); road.position.y = 5.8; g.add(road);
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < 4; i++) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 16, 1.6), new THREE.MeshStandardMaterial({ color: '#f4f7fb', roughness: 0.5 })); tower.position.set(-30 + i * 20, 8, s * 2.2); g.add(tower);
    }
  }
  // 아치형 케이블 (현수교 형태)
  for (let i = 0; i < 4; i++) {
    const x0 = -30 + i * 20, x1 = -10 + i * 20;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8; const xx = x0 + (x1 - x0) * u; const yy = 16 - Math.sin(u * Math.PI) * 4.2 + 0.2;
      [-1, 1].forEach((s) => {
        if (k % 2 === 0) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, yy - 5.8, 5), new THREE.MeshBasicMaterial({ color: '#cfe2ff' })); c.position.set(xx, (yy + 5.8) / 2, s * 2.2); g.add(c); }
      });
    }
    [-1, 1].forEach((s) => { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 16, s * 2.2), new THREE.Vector3((x0 + x1) / 2, 10.6, s * 2.2), new THREE.Vector3(x1, 16, s * 2.2)); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.16, 6, false), new THREE.MeshBasicMaterial({ color: '#ffffff' })); g.add(tube); });
  }
  // 교각
  for (let i = -4; i <= 4; i++) { const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 3.4), deckMat); pier.position.set(i * 11, 2.7, 0); g.add(pier); }
  // 밤 조명 (반짝이는 네온)
  const lamps = [];
  for (let i = 0; i < 22; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd23c' : '#7fd3ff' })); l.position.set(-42 + i * 4, 6.4, 2.2); g.add(l); lamps.push(l); }
  updaters.push((dt, t) => { lamps.forEach((l, i) => { l.material.color.setHSL(((t * 0.12 + i * 0.05) % 1), 0.85, 0.65); }); });
  g.position.set(x, y, z); g.scale.setScalar(scale);
  return g;
}

export function enhanceHaeundae(group, updaters, { length = 100 } = {}) {
  // 바다 (트랙 왼쪽) + 모래사장 + 광안대교 + 파라솔 + 갈매기 + 파도 거품
  const sea = seaMesh({ size: 96, seg: 48, deep: '#0d6bb6', shallow: '#4ad0e2', y: -0.42 });
  sea.mesh.position.set(-75, -0.42, -length / 2); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(16, length + 70), new THREE.MeshStandardMaterial({ color: '#f6e3b4', roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(-17, 0.04, -length / 2); group.add(sand);
  // 파도 거품 띠 (모래에 밀려오는 하얀 거품)
  const foamTex = canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 22, 4 + Math.random() * 6, 0, 0, Math.PI * 2); c.fill(); } });
  foamTex.wrapS = THREE.RepeatWrapping; foamTex.repeat.set(8, 1);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, length + 60), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.85 })); foam.rotation.x = -Math.PI / 2; foam.position.set(-25.0, 0.06, -length / 2); group.add(foam);
  updaters.push((dt, t) => { foam.position.x = -25.0 + Math.sin(t * 0.9) * 0.8; foamTex.offset.x = t * 0.05; });
  // 광안대교 (바다 위 멀리)
  group.add(makeGwanganBridge(updaters, { x: -44, y: 0, z: -length - 16, scale: 1.05 }));
  // 파라솔 · 돗자리 · 비치볼
  const cols = ['#ff5fa2', '#4f9dff', '#ffd23c', '#3ecfa0', '#ff8a5b'];
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), new THREE.MeshStandardMaterial({ color: '#ffffff' })); pole.position.y = 1.15; p.add(pole);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.7, 12), new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: 0.7 })); top.position.y = 2.45; p.add(top);
    p.position.set(-15 - (i % 3) * 1.8, 0.04, 4 - i * (length / 10) - 3); group.add(p);
  }
  // 해변 건물/호텔 스카이라인 (해운대 느낌)
  for (let i = 0; i < 12; i++) {
    const h = 6 + (i * 17 % 7) * 1.4; const w = 3 + (i % 3) * 1.0;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: ['#e9eef8', '#dbe6f5', '#f6efe2', '#e3f0ff'][i % 4], roughness: 0.8 }));
    b.position.set(-46 - (i % 2) * 5, h / 2, -6 - i * (length / 11)); b.rotation.y = Math.PI / 2; group.add(b);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.5, w * 0.8), new THREE.MeshBasicMaterial({ color: '#8fc4ff' })); stripe.position.set(b.position.x, h * 0.75, b.position.z); stripe.rotation.y = Math.PI / 2; group.add(stripe);
  }
  makeGullFlock(group, updaters, { count: 9, cx: -26, cz: -length / 2, radius: 18, y: 10, spread: 4 });
}

export function makeGamcheonVillage(group, updaters, { x = 0, y = 0, z = 0, scale = 1, rows = 5, cols = 8 } = {}) {
  // 알록달록 계단식 감천문화마을 집들
  const g = new THREE.Group();
  const colors = ['#ff7a8a', '#ffd166', '#6fd3ff', '#7ee0a8', '#ffa94d', '#c79bff', '#ff8fc7', '#8fd0ff', '#ffe08a'];
  const baseMat = new THREE.MeshStandardMaterial({ color: '#bfc7d6', roughness: 0.95 });
  for (let r = 0; r < rows; r++) {
    const y0 = r * 1.05; const zz = -r * 2.7;
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(cols * 2.5 + 2, 1.0, 2.6), baseMat); terrace.position.set(0, y0 + 0.5, zz - 0.4); g.add(terrace);
    for (let c = 0; c < cols; c++) {
      const w = 1.9, h = 1.35 + ((r * 3 + c) % 3) * 0.22, d = 1.9;
      const wallCol = colors[(r * 5 + c * 3 + (r ^ c)) % colors.length];
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.85 }));
      const px = -((cols - 1) / 2) * 2.5 + c * 2.5 + ((r % 2) ? 0.4 : 0);
      box.position.set(px, y0 + 1.0 + h / 2, zz); box.castShadow = true; g.add(box);
      // 지붕 (계단식 밝은 지붕)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.18, d + 0.24), new THREE.MeshStandardMaterial({ color: (r + c) % 3 === 0 ? '#3f6fb5' : '#f7f9ff', roughness: 0.7 })); roof.position.set(px, y0 + 1.0 + h + 0.09, zz); g.add(roof);
      // 창문 · 문
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.06), new THREE.MeshBasicMaterial({ color: '#2d3f5c' })); win.position.set(px - 0.35, y0 + 1.0 + h * 0.6, zz + d / 2 + 0.02); g.add(win);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.06), new THREE.MeshBasicMaterial({ color: '#6b4a2f' })); door.position.set(px + 0.42, y0 + 1.0 + 0.38, zz + d / 2 + 0.02); g.add(door);
    }
  }
  // 골목 계단길
  const stairs = new THREE.Mesh(new THREE.BoxGeometry(2.4, rows * 1.05, 0.8), new THREE.MeshStandardMaterial({ color: '#e9e2d0', roughness: 0.9 })); stairs.position.set(cols * 1.25 + 1.2, rows * 0.52, -rows * 1.3); g.add(stairs);
  g.position.set(x, y, z); g.scale.setScalar(scale);
  if (group) group.add(g);
  return g;
}

// =====================================================================
// 6) 울릉도 · 독도 최종 행사장 — 쌍둥이 바위 질감, 파도/거품, 등대 불빛 회전, 펄럭이는 태극기, 선착장, 갈매기
// =====================================================================
export function makeDokdoIslets(updaters, { scale = 1, y = 0, positions = null } = {}) {
  const g = new THREE.Group();
  const rm = rockMat();
  function islet(x, z, s, withLight) {
    const isl = new THREE.Group();
    // 동도·서도 쌍둥이 바위 (질감 있는 다면체 + 잔디 능선)
    [[0, 2.2, 0, 3.4, 5.2, 4.0], [-0.3, 5.6, 0.1, 2.4, 4.4, 3.2], [0.25, 8.4, 0, 1.3, 3.2, 2.2]].forEach(([px, py, pz, rt, h, rb], i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 9, 2), rm); m.position.set(px, py, pz); m.rotation.y = i * 0.7; m.castShadow = true; isl.add(m);
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(rt * 0.8, 0), rm); r2.position.set(px + 0.6, py + 0.6, pz + 0.4); r2.rotation.set(i, i * 2, i); isl.add(r2);
    });
    const grass1 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 9, 7), new THREE.MeshStandardMaterial({ color: '#5cbf57', roughness: 0.95 })); grass1.position.set(0.2, 10.3, 0); grass1.scale.set(1.3, 0.5, 1.1); isl.add(grass1);
    const grass2 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshStandardMaterial({ color: '#4fae4c', roughness: 0.95 })); grass2.position.set(-1.0, 8.2, 0.3); isl.add(grass2);
    if (withLight) {
      const lh = new THREE.Group();
      lh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 2.8, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })).translateY(1.4));
      lh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.42, 12), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(2.0));
      lh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.42, 12), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(1.0));
      const lampMat = new THREE.MeshBasicMaterial({ color: '#fff6b0' });
      lh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.44, 12), lampMat).translateY(2.95));
      lh.add(new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.62, 12), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(3.45));
      lh.position.set(0.3, 10.0, 0); isl.add(lh);
      const beam = makeLighthouseBeam('#fff6b0'); beam.group.position.set(0.3, 13.15, 0); isl.add(beam.group);
      updaters.push((dt, t) => { beam.update(t); lampMat.color.set(Math.sin(t * 4) > 0 ? '#fffbe0' : '#ffd75a'); });
    }
    isl.position.set(x, 0, z); isl.scale.setScalar(s);
    return isl;
  }
  if (positions) positions.forEach(([x, z, sc, lt]) => g.add(islet(x, z, sc, lt)));
  else { g.add(islet(-8.0, -19.5, 1.05, false)); g.add(islet(5.0, -18.5, 1.25, true)); }
  // 작은 암초들
  [[-14, -13, 0.8], [13, -14, 0.9], [0, -13.2, 0.5], [-3, -22, 0.7], [11, -22.5, 0.65]].forEach(([x, z, s]) => { const r = new THREE.Group(); r.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), rm).translateY(0.5)); const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), rm); r2.position.set(0.6, 0.35, 0.2); r.add(r2); r.position.set(x, 0, z); r.scale.setScalar(s * 1.6); g.add(r); });
  g.scale.setScalar(scale); g.position.y = y;
  return g;
}

export function enhanceDokdoSea(group, updaters) {
  const sea = seaMesh({ size: 190, seg: 60, deep: '#0c5fa8', shallow: '#3fc6de', y: 0.02, amp: 0.09, foam: 0.7 });
  group.add(sea.mesh);
  updaters.push((dt, t) => sea.update(t));
  return sea;
}

export function enhanceDokdoVenue(group, updaters) {
  // 행사장 뒤편 동해 + 독도 두 섬(바위 질감, 무대 위로 우뚝) + 등대 회전 불빛 + 펄럭이는 태극기 + 갈매기
  group.add(makeDokdoIslets(updaters, { positions: [[-14.5, -15.5, 1.12, false], [14.5, -14.5, 1.3, true]] }));
  // 바다 거품 띠 (섬 가장자리)
  const foamTex = canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 36; i++) { c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 9 + Math.random() * 20, 3 + Math.random() * 6, 0, 0, Math.PI * 2); c.fill(); } });
  foamTex.wrapS = THREE.RepeatWrapping; foamTex.repeat.set(10, 1);
  const foam = new THREE.Mesh(new THREE.RingGeometry(15.2, 17.4, 56, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); foam.rotation.x = -Math.PI / 2; foam.position.y = 0.02; group.add(foam);
  updaters.push((dt, t) => { foam.scale.setScalar(1 + Math.sin(t * 0.8) * 0.025); foam.material.opacity = 0.4 + Math.sin(t * 1.3) * 0.18; });
  // 바람에 펄럭이는 큰 태극기 2기
  [[-12.6, 6.2, 4.5], [12.6, 6.2, 4.5]].forEach(([x, y, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#dfe6f2', roughness: 0.5 })); pole.position.set(x, y - 0.6, z); group.add(pole);
    const flag = makeWavingFlag(2.1, 1.4); flag.mesh.position.set(x + 1.08, y + 1.75, z); group.add(flag.mesh);
    updaters.push((dt, t) => flag.update(t));
  });
  makeGullFlock(group, updaters, { count: 8, cx: 0, cz: -18, radius: 14, y: 12, spread: 3 });
  // 선착장 (나무 데크 · 기둥 · 구명환)
  const dock = new THREE.Group();
  for (let i = 0; i < 6; i++) dock.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 3.2), new THREE.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.9 })).translateX(-1.6 + i * 0.64).translateY(0.55));
  [[-1.7, 0.9], [1.7, 0.9], [-1.7, -0.9], [1.7, -0.9]].forEach(([px, pz]) => dock.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.6, 7), new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 })).translateX(px).translateY(0.2).translateZ(pz)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 14), new THREE.MeshStandardMaterial({ color: '#ff5b3c' })); ring.position.set(1.7, 0.65, 1.05); dock.add(ring);
  dock.position.set(-12.2, 0, 7.5); dock.rotation.y = 0.35; group.add(dock);
}

// =====================================================================
// 3) 광화문 · 감천문화마을 방탈출 방 꾸미기
// =====================================================================
export function enhanceEscapeTheme(group, updaters, theme) {
  if (theme === 'gamcheon') {
    // 문 밖으로 보이는 감천문화마을 풍경 (알록달록 계단식 집들)
    const village = makeGamcheonVillage(group, updaters, { x: 0, y: 0.2, z: 14.5, scale: 1.15, rows: 4, cols: 7 });
    // 방 back wall 벽화 (알록달록 포인트 — 책장/액자 옆 빈 자리)
    const mural = makeCanvasBoard(512, 256, (c, w, h) => { c.fillStyle = '#ffe1ec'; c.fillRect(0, 0, w, h); ['#ff7a8a', '#ffd166', '#6fd3ff', '#7ee0a8', '#c79bff'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(52 + i * 102, 120, 40, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.fillRect(26 + i * 102, 168, 52, 56); }); });
    mural.position.set(2.7, 3.7, -7.08); mural.scale.set(4.6, 2.1, 1); group.add(mural);
    return village;
  }
  // palace — 문 밖 광화문·북악산 실사(CC0) 배경 + 단청 띠 + 광화문 현판
  const backdrop = photoMat('./assets/seoul-backdrop.jpg');
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), backdrop); bd.position.set(0, 6.4, 17.5); bd.rotation.y = Math.PI; group.add(bd);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.6), photoMat('./assets/gate-dancheong.jpg')); band.position.set(0, 4.66, 7.02); band.rotation.y = Math.PI; group.add(band);
  const eaveTex = photoMat('./assets/gate-eave.jpg');
  const eave = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.32), eaveTex); eave.position.set(0, 4.26, 7.03); eave.rotation.y = Math.PI; group.add(eave);
  const sign = makeCanvasBoard(512, 160, (c, w, h) => { c.fillStyle = '#1f2d4f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd23c'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#ffd65a'; c.font = '900 96px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('光化門', w / 2, h / 2 + 6); });
  sign.position.set(7.12, 3.3, 0); sign.rotation.y = -Math.PI / 2; sign.scale.set(4.4, 1.35, 1); group.add(sign);
  return bd;
}

// =====================================================================
// 3) 서울역 (이동 장면) — 홍예문 곡선 · 기와 지붕 · 시계탑 느낌
// =====================================================================
export function buildSeoulStationScene() {
  const group = new THREE.Group(); const updaters = [];
  const sky = makeSky('#58b7ff', '#e3f4ff'); group.add(sky);
  for (let i = 0; i < 5; i++) { const c = makeCloud(1.3 + (i % 2) * 0.6); c.position.set(-24 + i * 12, 13 + (i % 2) * 3, -30); group.add(c); updaters.push((dt) => { c.position.x += dt * 0.6; if (c.position.x > 40) c.position.x = -40; }); }
  // 북악산 배경 사진 (CC0)
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(130, 52), photoMat('./assets/seoul-backdrop.jpg')); bd.position.set(0, 12, -40); group.add(bd);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ color: '#c8d0dc', roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -6); group.add(ground);
  // 서울역 본관 (석조 + 곡선 아치 지붕)
  const st = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#e9e2d2', roughness: 0.9 });
  const roofMat = photoMat('./assets/gate-roof.jpg');
  st.add(new THREE.Mesh(new THREE.BoxGeometry(26, 6, 12), stone).translateY(3));
  // 돔 지붕 (곡선)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6f8fb8', roughness: 0.5, metalness: 0.3 })); dome.position.set(0, 6.0, 0); dome.scale.set(1.3, 0.9, 1); st.add(dome);
  const logo = makeCanvasBoard(640, 150, (c, w, h) => { c.fillStyle = '#f6f1e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f3d63'; c.font = '900 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SEOUL  STATION', w / 2, h / 2); });
  logo.position.set(0, 5.0, 6.08); logo.scale.set(9, 2.0, 1); st.add(logo);
  // 시계
  const clockFace = makeCanvasBoard(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, 58, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#22315a'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#22315a'; c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.fillText('12', w / 2, 34); c.fillText('6', w / 2, 106); c.fillText('3', 100, 74); c.fillText('9', 28, 74); const d = new Date(); c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.sin(d.getMinutes() / 60 * 6.28) * 34, h / 2 - Math.cos(d.getMinutes() / 60 * 6.28) * 34); c.stroke(); });
  clockFace.position.set(0, 10.9, 3.0); clockFace.scale.set(1.7, 1.7, 1); st.add(clockFace);
  st.position.set(0, 0, -10); group.add(st);
  // 열차 (KTX 느낌) 움직임
  const train = new THREE.Group();
  for (let i = 0; i < 5; i++) { const car = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.1, 2.1), new THREE.MeshStandardMaterial({ color: i === 0 ? '#2f5be0' : '#f4f7fb', roughness: 0.4 })); car.position.x = i * 5.5 - 11; train.add(car); const w = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.7, 2.14), new THREE.MeshBasicMaterial({ color: '#18325f' })); w.position.set(car.position.x, 0.3, 0); train.add(w); }
  train.position.set(0, 1.3, 2); group.add(train);
  updaters.push((dt, t) => { train.position.x = ((t * 14) % 110) - 55; });
  // 태극기
  const flag = makeWavingFlag(2.2, 1.47); flag.mesh.position.set(-9, 6.5, 4); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.5, 6), new THREE.MeshStandardMaterial({ color: '#dfe6f2' })); pole.position.set(-10.1, 3.25, 4); group.add(pole, flag.mesh); updaters.push((dt, t) => flag.update(t));
  return { group, sky, updaters, update(dt, t) { updaters.forEach((f) => f(dt, t)); }, dispose() { updaters.length = 0; } };
}

// 이동 장면 (다음 관광지로 이동 중) — 관광지별 대표 장면
export function buildTravelScene(key) {
  if (key === 'airport' || key === 'incheon') return buildAirportScene();
  if (key === 'seoulstation') return buildSeoulStationScene();
  if (key === 'jeju' || key === 'seongsan' || key === 'olle') return buildJejuTravelScene(key);
  if (key === 'busan' || key === 'haeundae' || key === 'gamcheon') return buildBusanTravelScene(key);
  return buildUlleungTravelScene();
}

function buildJejuTravelScene(key) {
  const group = new THREE.Group(); const updaters = [];
  const sky = makeSky('#ffb15c', '#fff3d6'); group.add(sky);
  const sea = seaMesh({ size: 200, seg: 56, deep: '#0e6db8', shallow: '#4fd4e8', y: -0.2 }); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  const isle = new THREE.Mesh(new THREE.CylinderGeometry(4, 8, 4, 18), new THREE.MeshStandardMaterial({ color: '#f0dcae', roughness: 1 })); isle.position.set(0, -0.2, -8); group.add(isle);
  enhanceSeongsan(group, updaters, { TOP_Y: 4, TOP_Z: -8 });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.0, 18, 12), new THREE.MeshBasicMaterial({ color: '#fff2a8' })); sun.position.set(-22, 15, -44); group.add(sun);
  return { group, sky, updaters, update(dt, t) { updaters.forEach((f) => f(dt, t)); }, dispose() { updaters.length = 0; } };
}
function buildBusanTravelScene(key) {
  const group = new THREE.Group(); const updaters = [];
  const sky = makeSky('#4fb8ff', '#e3f6ff'); group.add(sky);
  const sea = seaMesh({ size: 220, seg: 60, deep: '#0c66b0', shallow: '#48cfe4', y: -0.5 }); sea.mesh.position.set(0, -0.5, -20); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshStandardMaterial({ color: '#f6e3b4', roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.45, 14); group.add(sand);
  const land = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 30), new THREE.MeshStandardMaterial({ color: '#9aa7b8', roughness: 1 })); land.position.set(0, 0.2, -16); group.add(land);
  makeGamcheonVillage(group, updaters, { x: 0, y: 0.6, z: -8, scale: 1.05, rows: 4, cols: 8 });
  group.add(makeGwanganBridge(updaters, { x: 0, y: 0, z: -34, scale: 0.8 }));
  makeGullFlock(group, updaters, { count: 7, cx: 0, cz: -8, radius: 15, y: 11, spread: 3 });
  const cols = ['#ff5fa2', '#4f9dff', '#ffd23c'];
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#fff' })).translateY(1.2)); p.add(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.7, 12), new THREE.MeshStandardMaterial({ color: cols[i % 3] })).translateY(2.5)); p.position.set(-7 + i * 4.6, 0.45, 9); group.add(p); }
  return { group, sky, updaters, update(dt, t) { updaters.forEach((f) => f(dt, t)); }, dispose() { updaters.length = 0; } };
}
export function buildUlleungTravelScene() {
  const group = new THREE.Group(); const updaters = [];
  const sky = makeSky('#39a9ff', '#e3f6ff'); group.add(sky);
  for (let i = 0; i < 5; i++) { const c = makeCloud(1.4 + (i % 2) * 0.6); c.position.set(-26 + i * 13, 14 + (i % 2) * 3, -34); group.add(c); updaters.push((dt) => { c.position.x += dt * 0.6; if (c.position.x > 42) c.position.x = -42; }); }
  const sea = seaMesh({ size: 220, seg: 60, deep: '#0c5fa8', shallow: '#3fc6de', y: -0.2 }); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  // 울릉도 섬 (바위 질감 절벽 + 초록 능선)
  const isl = new THREE.Group(); const rm = rockMat();
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(8, 13, 8, 20, 3), rm); cliff.position.y = 4; isl.add(cliff);
  const top1 = new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), new THREE.MeshStandardMaterial({ color: '#4fb35a', roughness: 0.95 })); top1.position.y = 8.4; top1.scale.set(1, 0.45, 1); isl.add(top1);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.5, 12), new THREE.MeshStandardMaterial({ color: '#3f9a4c', roughness: 0.95 })); peak.position.set(-2.5, 11.5, 0); isl.add(peak);
  isl.position.set(0, 0, -24); group.add(isl);
  // 선착장 + 여객선 + 갈매기
  const dock = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 3.4), new THREE.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.9 })); dock.position.set(0, 0.6, 0); group.add(dock);
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 7), new THREE.MeshStandardMaterial({ color: '#8a6238' })); p.position.set(-4.2 + i * 1.7, 0.2, 1.3); group.add(p); }
  const ferry = new THREE.Group();
  ferry.add(new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.7, 2.8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })).translateY(0.85));
  ferry.add(new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.5, 2.4), new THREE.MeshStandardMaterial({ color: '#4f9dff', roughness: 0.5 })).translateY(2.3));
  ferry.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(4.2).translateX(2));
  ferry.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.08), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(4.8).translateX(2.8));
  ferry.position.set(9, -0.1, 1.5); group.add(ferry);
  updaters.push((dt, t) => { ferry.position.y = -0.1 + Math.sin(t * 1.3) * 0.16; ferry.rotation.z = Math.sin(t * 1.1) * 0.035; ferry.position.x = 9 + Math.sin(t * 0.35) * 1.4; });
  makeGullFlock(group, updaters, { count: 8, cx: 0, cz: -10, radius: 15, y: 11, spread: 4 });
  return { group, sky, updaters, update(dt, t) { updaters.forEach((f) => f(dt, t)); }, dispose() { updaters.length = 0; } };
}

// 울릉도 트랙/부스 장면용 배경 (바다 파도 · 바위 질감 섬 · 여객선 · 갈매기 · 소나무)
export function enhanceUlleung(group, updaters, { length = 90 } = {}) {
  const sea = seaMesh({ size: 90, seg: 44, deep: '#0c5fa8', shallow: '#40cbe0', y: -0.45 });
  sea.mesh.position.set(-56, -0.45, -length / 2); group.add(sea.mesh); updaters.push((dt, t) => sea.update(t));
  const sea2 = seaMesh({ size: 110, seg: 48, deep: '#0c5fa8', shallow: '#40cbe0', y: -0.45 });
  sea2.mesh.position.set(66, -0.45, -length / 2); group.add(sea2.mesh); updaters.push((dt, t) => sea2.update(t));
  // 울릉도 섬 (바위 질감 절벽 + 초록 능선 + 삼선암 느낌)
  const isl = new THREE.Group(); const rm = rockMat();
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(10, 17, 9, 22, 3), rm); cliff.position.y = 4.5; isl.add(cliff);
  const green = new THREE.Mesh(new THREE.SphereGeometry(10.5, 16, 10), new THREE.MeshStandardMaterial({ color: '#4db058', roughness: 0.95 })); green.position.y = 9.4; green.scale.set(1, 0.42, 1); isl.add(green);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 14), new THREE.MeshStandardMaterial({ color: '#3f9c4c', roughness: 0.95 })); peak.position.set(-3, 13.6, 0.5); isl.add(peak);
  const rock1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 7, 7), rm); rock1.position.set(11, 3.5, 3); isl.add(rock1);
  const rock2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 5.2, 7), rm); rock2.position.set(14, 2.6, -1.5); isl.add(rock2);
  isl.position.set(-34, 0, -length - 26); group.add(isl);
  const isl2 = isl.clone(); isl2.scale.setScalar(0.6); isl2.position.set(44, 0, -length - 10); isl2.rotation.y = 2.1; group.add(isl2);
  // 소나무 몇 그루 (트랙 옆)
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1; const t = new THREE.Group();
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.5, 7), new THREE.MeshStandardMaterial({ color: '#8a5a3c' })).translateY(1.25));
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 - k * 0.35, 1.4, 8), new THREE.MeshStandardMaterial({ color: k % 2 ? '#2f8f4a' : '#3aa356' })); c.position.y = 2.6 + k * 0.85; t.add(c); }
    t.position.set(side * (11.5 + (i % 3) * 1.4), 0, 2 - i * (length / 8)); group.add(t);
  }
  // 여객선 (바다 위 천천히 지나감)
  const ferry = new THREE.Group();
  ferry.add(new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.5, 2.6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })).translateY(0.75));
  ferry.add(new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.4, 2.2), new THREE.MeshStandardMaterial({ color: '#4f9dff', roughness: 0.5 })).translateY(2.1));
  ferry.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#e8483c' })).translateY(3.8).translateX(1.8));
  ferry.position.set(-44, -0.1, -length * 0.55); group.add(ferry);
  updaters.push((dt, t) => { ferry.position.y = -0.1 + Math.sin(t * 1.2) * 0.16; ferry.rotation.z = Math.sin(t * 1.0) * 0.035; ferry.position.x = -44 + Math.sin(t * 0.25) * 3; });
  makeGullFlock(group, updaters, { count: 8, cx: 0, cz: -length * 0.5, radius: 20, y: 12, spread: 4 });
}
