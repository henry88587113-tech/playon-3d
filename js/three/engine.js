// PLAY ON 3D — Three.js 렌더링 엔진 (무료 오픈소스 Three.js r160, 로컬 번들)
// 밝은 주광 · 그림자 · 하늘 그라데이션 · 안개 · 카툰(툰 셰이딩) 로우폴리 공통 유틸
import * as THREE from '../vendor/three.module.min.js?v=20261223-admin-broadcast1';
import { drawTaegeukgi } from '../core/flags.js?v=20261223-admin-broadcast1';

export { THREE };

let _toonGradient = null;
export function toonGradient() {
  if (_toonGradient) return _toonGradient;
  const data = new Uint8Array([90, 90, 90, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _toonGradient = tex;
  return tex;
}

const _matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  _matCache.set(key, m);
  return m;
}
export function basicMat(color, opts = {}) {
  const key = 'b' + color + JSON.stringify(opts);
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide, depthWrite: opts.depthWrite ?? true });
  _matCache.set(key, m);
  return m;
}

// CanvasTexture 생성기
export function canvasTex(w, h, draw, { repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  return tex;
}

// 둥근 글자 라벨 스프라이트 (게임 부스 · 공간 이름 · 표지판)
// - 2~3배 해상도 캔버스로 한글 글자가 또렷하게 보이게 한다.
// - '🇰🇷' 가 들어 있으면 글자 대신 캔버스에 태극기를 그린다. (Windows에서 'KR'로 깨지는 문제 해결)
// - cap 을 주면 거리와 관계없이 화면에서 차지하는 최대 크기를 제한한다. (capSpriteSize)
export function makeLabelSprite(text, { bg = '#ffffff', color = '#1d2b53', border = '#ffe066', fontSize = 46, scale = 1, cap = null, fontWeight = 900 } = {}) {
  const rawText = String(text ?? '');
  const hasFlag = rawText.includes('🇰🇷');
  const clean = rawText.replace(/🇰🇷/g, '').replace(/^\s+/g, '').trim() || ' ';
  const pad = Math.round(fontSize * 0.52);
  const font = `${fontWeight} ${fontSize}px "Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","NanumGothic",sans-serif`;
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = font;
  const flagH = hasFlag ? Math.round(fontSize * 0.92) : 0;
  const flagW = hasFlag ? Math.round(flagH * 1.5) : 0;
  const flagGap = hasFlag ? Math.round(fontSize * 0.34) : 0;
  const textW = Math.ceil(mctx.measureText(clean).width);
  const innerW = textW + flagW + flagGap;
  const w = Math.max(Math.round(fontSize * 2.0), innerW + pad * 2);
  const h = Math.max(fontSize + pad * 2, flagH + pad * 1.6);
  const RES = w < 520 ? 3 : 2; // 작은 라벨은 3배, 큰 라벨은 2배 해상도
  const c = document.createElement('canvas');
  c.width = Math.round(w * RES); c.height = Math.round(h * RES);
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.clearRect(0, 0, w, h);
  // 그림자
  ctx.fillStyle = 'rgba(20,30,60,0.20)';
  roundRect(ctx, 5, 9, w - 10, h - 12, (h - 12) / 2 - 4); ctx.fill();
  // 바탕
  ctx.fillStyle = bg;
  roundRect(ctx, 4, 4, w - 10, h - 12, (h - 12) / 2 - 4); ctx.fill();
  // 테두리
  const bw = Math.max(5, Math.round(fontSize * 0.13));
  ctx.lineWidth = bw; ctx.strokeStyle = border;
  roundRect(ctx, 4 + bw / 2, 4 + bw / 2, w - 10 - bw, h - 12 - bw, (h - 12) / 2 - 4); ctx.stroke();
  // 내용(태극기 + 글자)
  const cy = (h - 10) / 2 + 1;
  let x = (w - 10) / 2 - innerW / 2;
  if (hasFlag) {
    drawTaegeukgi(ctx, x + flagW / 2, cy, flagW);
    x += flagW + flagGap;
  }
  ctx.fillStyle = color;
  ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  // 살짝 도톰한 글자 외곽선으로 어떤 배경에서도 또렷하게
  ctx.fillText(clean, x, cy + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  const aspect = w / h;
  sp.scale.set(1.35 * scale * aspect, 1.35 * scale, 1);
  sp.renderOrder = 10;
  sp.userData.label = clean;
  if (cap) capSpriteSize(sp, cap);
  return sp;
}

// 화면 속 라벨(말풍선)이 카메라 가까이 올 때 너무 커지지 않도록 최대 화면 크기를 제한한다.
// maxH: 화면 세로에 대한 최대 비율(0~1), maxW: 화면 가로에 대한 최대 비율.
const _capV = new THREE.Vector3();
export function capSpriteSize(sprite, { maxH = 0.16, maxW = 0.44 } = {}) {
  if (!sprite) return sprite;
  const base = sprite.scale.clone();
  sprite.userData.capBase = base;
  sprite.onBeforeRender = function (renderer, scene, camera) {
    if (!camera || !camera.isPerspectiveCamera) return;
    sprite.getWorldPosition(_capV);
    const dist = Math.max(0.4, _capV.distanceTo(camera.position));
    const vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist; // 이 거리에서 화면 세로에 해당하는 월드 길이
    const vw = vh * camera.aspect;
    const k = Math.min(1, (vh * maxH) / base.y, (vw * maxW) / base.x);
    sprite.scale.set(base.x * k, base.y * k, 1);
  };
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 하늘 그라데이션 돔
export function makeSky(top, bottom) {
  const geo = new THREE.SphereGeometry(180, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y * 0.5 + 0.5; float t = smoothstep(0.42, 0.95, h); gl_FragColor = vec4(mix(bottom, top, t), 1.0); }',
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

// 구름 (흰 구체 뭉치)
export function makeCloud(scale = 1) {
  const g = new THREE.Group();
  const m = toon('#ffffff');
  const blobs = [[0, 0, 0, 1.5], [1.3, -0.15, 0.1, 1.1], [-1.3, -0.2, -0.1, 1.05], [0.55, 0.55, 0.15, 1.0], [-0.5, 0.45, -0.1, 0.9]];
  blobs.forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m);
    b.position.set(x, y, z);
    g.add(b);
  });
  g.scale.setScalar(scale);
  g.userData.float = Math.random() * Math.PI * 2;
  return g;
}

export function makeTree(scale = 1, leaf = '#54c95a', trunk = '#a8714a') {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.5, 7), toon(trunk));
  t.position.y = 0.75; t.castShadow = true; g.add(t);
  const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 9, 7), toon(leaf)); l1.position.y = 2.1; l1.castShadow = true; g.add(l1);
  const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 9, 7), toon(leaf)); l2.position.set(0.55, 2.65, 0.15); l2.castShadow = true; g.add(l2);
  const l3 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 9, 7), toon(leaf)); l3.position.set(-0.5, 2.5, -0.15); l3.castShadow = true; g.add(l3);
  g.scale.setScalar(scale);
  return g;
}

export function makeFlower(color = '#ff7aa8') {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 5), toon('#49a94a')); stem.position.y = 0.17; g.add(stem);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), toon(color)); head.position.y = 0.4; g.add(head);
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), toon('#ffe066')); center.position.set(0, 0.49, 0.05); g.add(center);
  return g;
}

// ---------------- Stage: 렌더러 + 장면 + 루프 ----------------
export function createStage(canvas, { shadowSize = 2048, pixelRatioCap = 2 } = {}) {
  // WebGL 화면 만들기: 안티앨리어싱·고성능 옵션이 막힌 기기·브라우저는 antialias:false로 딱 1번만 다시 시도
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (firstErr) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
      console.warn('[webgl] antialias:false 재시도로 3D 화면을 열었어요', firstErr && firstErr.message);
    } catch (secondErr) {
      const webglErr = new Error((secondErr && secondErr.message) || (firstErr && firstErr.message) || 'Error creating WebGL context.');
      webglErr.isWebGLError = true;
      webglErr.cause = secondErr || firstErr;
      throw webglErr;
    }
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);

  const hemi = new THREE.HemisphereLight(0xd9f1ff, 0xffe3b8, 1.35);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff4dc, 2.0);
  sun.position.set(14, 24, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const clock = new THREE.Clock();
  const updaters = new Set();
  let running = false;
  let elapsed = 0;
  let raf = 0;
  let disposed = false;
  let speedScale = 1;

  function resize() {
    const parent = canvas.parentElement || canvas;
    const w = Math.max(1, parent.clientWidth || window.innerWidth);
    const h = Math.max(1, parent.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 세로가 긴 모바일 화면은 가로 화각이 좁아 캐릭터가 너무 크게 보이므로 화각을 넓힌다
    camera.fov = camera.aspect < 0.8 ? 66 : 52;
    camera.updateProjectionMatrix();
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const raw = Math.min(clock.getDelta(), 0.05);
    const dt = raw * speedScale;
    elapsed += dt;
    updaters.forEach((fn) => { try { fn(dt, elapsed); } catch (e) { console.error(e); } });
    renderer.render(scene, camera);
  }

  function start() {
    if (running || disposed) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  function dispose() {
    disposed = true; stop();
    updaters.clear();
    // 공유 캐시(툰 재질·그라데이션)는 다른 화면이 계속 쓰므로 건드리지 않고,
    // 이 렌더러가 가진 GPU 자원만 정리한다.
    try { renderer.dispose(); } catch (_) {}
  }

  return {
    THREE, renderer, scene, camera, sun, hemi, ambient, canvas,
    addUpdate(fn) { updaters.add(fn); return () => updaters.delete(fn); },
    resize, start, stop, dispose,
    get elapsed() { return elapsed; },
    setSpeedScale(s) { speedScale = s; },
  };
}
