// ✈️ 독도는 한글땅 1호 — 인천공항 터미널 실내 3D 방탈출 (준실사 실내 월드)
// · 매끈한 화강암·대리석 타일 바닥(PBR roughness/metalness + 환경 반사), 유리문·유리 진열장, 천장 곡선 조명 + 매입등,
//   대형 LED 출발 안내판(FIDS), 게이트 안내판, 한국 관광 포스터 액자, 수하물 컨베이어, 보안 검색대 아치, 트레이,
//   면세점·편의점 진열대, 여행 캐리어·벤치, 탑승구 Gate 1025 · 독도행, 남산타워 실내관 포털까지 절차적 생성.
// · 문 1~5: 잠겨 있을 때는 두 짝 유리문이 닫혀 있고, unlock() 하면 부드럽게 양옆으로 열립니다.
// · 바닥 불빛 화살표(빛나는 쉐브론)가 지금 가야 할 문까지의 길을 안내합니다.
import { THREE, canvasTex, makeLabelSprite } from './engine.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { ICN_HALL, ICN_ZONES, ICN_DOORS } from '../data/icn-escape.js?v=20261223-admin-broadcast1';

const FONT = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","NanumGothic",sans-serif';
const FONT_EN = '"Pretendard","Helvetica Neue",Arial,"Noto Sans",sans-serif';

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
function fitFont(g, text, maxW, size, weight = 800, family = FONT) {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; if (g.measureText(text).width <= maxW) break; s -= 2; } while (s > 10);
  return s;
}
function glowTexCanvas(size = 128, inner = '#ffffff', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.35, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}

export function buildIcnTerminal() {
  const root = new THREE.Group();
  root.name = 'icn-terminal';
  const textures = [];
  const T = (w, h, draw, opts) => { const tx = canvasTex(w, h, draw, opts); textures.push(tx); return tx; };

  // =========================================================================
  // 0. 공통 치수 · 재질
  // =========================================================================
  const H = ICN_HALL;
  const DOOR_Z = H.doorZ;
  const ENTRY_Z = H.entryZ;           // 14.0
  const BACK_Z = H.portalBackZ;       // -56.6
  const FLOOR_LEN = ENTRY_Z - BACK_Z; // 70.6
  const FLOOR_CZ = (ENTRY_Z + BACK_Z) / 2;
  const CEIL = H.ceilY;               // 6.4

  function M(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.cast !== false && !o.noCast;
    m.receiveShadow = !!o.recv;
    return m;
  }
  const B = (w, h, d, mat, x, y, z, o) => M(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
  const CY = (rt, rb, h, seg, mat, x, y, z, o) => M(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o);
  const SP = (r, mat, x, y, z, o) => M(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, o);
  const PL = (w, h, mat, x, y, z, o) => M(new THREE.PlaneGeometry(w, h), mat, x, y, z, o);

  // 재질 캐시 — 같은 색·속성의 재질을 공유해 정적 메시를 재질별로 병합하기 쉽게 (draw call 절감)
  const _stdCache = new Map(); const _basicCache = new Map();
  const std = (color, rough = 0.75, metal = 0.0, extra = {}) => {
    const k = color + '|' + rough + '|' + metal + '|' + JSON.stringify(extra);
    if (!_stdCache.has(k)) _stdCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
    return _stdCache.get(k);
  };
  const basic = (color, extra = {}) => {
    const k = color + '|' + JSON.stringify(extra);
    if (!_basicCache.has(k)) _basicCache.set(k, new THREE.MeshBasicMaterial({ color, ...extra }));
    return _basicCache.get(k);
  };

  // ---- 바닥: 매끈한 화강암·대리석 타일 (PBR roughness/metalness + 환경 반사) ----
  const floorTex = T(1024, 1024, (g, w, h) => {
    const N = 4, ts = w / N;
    for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
      const v = (tx * 7 + ty * 13) % 5;
      const base = ['#ece7dc', '#e6e0d4', '#efebe2', '#e3ddd0', '#eae5da'][v];
      g.fillStyle = base; g.fillRect(tx * ts, ty * ts, ts, ts);
      // 대리석 결 (옅은 회색·금빛 줄기)
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = k % 2 ? 'rgba(150,138,118,0.16)' : 'rgba(255,255,255,0.5)';
        g.lineWidth = 1 + Math.random() * 2.2;
        g.beginPath();
        let x = tx * ts + Math.random() * ts, y = ty * ts + Math.random() * ts;
        g.moveTo(x, y);
        for (let s = 0; s < 3; s++) { x += (Math.random() - 0.5) * ts * 0.9; y += (Math.random() - 0.5) * ts * 0.9; g.lineTo(x, y); }
        g.stroke();
      }
      // 미세한 화강암 반점
      for (let k = 0; k < 70; k++) {
        g.fillStyle = k % 2 ? 'rgba(120,116,108,0.16)' : 'rgba(255,255,255,0.35)';
        g.fillRect(tx * ts + Math.random() * ts, ty * ts + Math.random() * ts, 1.6, 1.6);
      }
    }
    // 타일 줄눈
    g.strokeStyle = 'rgba(96,98,104,0.55)'; g.lineWidth = 5;
    for (let i = 0; i <= N; i++) {
      g.beginPath(); g.moveTo(i * ts, 0); g.lineTo(i * ts, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * ts); g.lineTo(w, i * ts); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.5;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * ts + 3, 0); g.lineTo(i * ts + 3, h); g.stroke(); }
  }, { repeat: [5, FLOOR_LEN / 4] });
  const floorRough = T(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) {
      g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 22, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = '#d8d8d8'; g.lineWidth = 4;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
  }, { repeat: [5, FLOOR_LEN / 4] });
  const matFloor = new THREE.MeshStandardMaterial({
    map: floorTex, roughnessMap: floorRough, color: 0xffffff, roughness: 0.62, metalness: 0.32, envMapIntensity: 1.15,
  });
  const floor = M(new THREE.PlaneGeometry(H.maxX - H.minX, FLOOR_LEN), matFloor, 0, 0.0, FLOOR_CZ, { rx: -Math.PI / 2, recv: true, noCast: true });
  root.add(floor);

  // 바닥 안내 레인 (황동 포인트 라인 2줄 + 옅은 워크웨이)
  const matBrass = std('#c8a94a', 0.32, 0.85);
  [-3.25, 3.25].forEach((x) => root.add(B(0.09, 0.02, FLOOR_LEN - 4, matBrass, x, 0.012, FLOOR_CZ, { cast: false, recv: true })));

  // ---- 천장: 흰 패널 + 매입등(발광 텍스처) ----
  const ceilTex = T(512, 512, (g, w, h) => {
    g.fillStyle = '#f3f5f9'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? '#eef1f6' : '#f6f8fb';
      g.fillRect(i * 256 + 6, j * 256 + 6, 244, 244);
    }
    g.strokeStyle = 'rgba(150,160,178,0.55)'; g.lineWidth = 4;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke(); }
    // 공기 순환구 그릴
    g.fillStyle = '#cdd5e2'; g.fillRect(330, 60, 110, 70);
    g.strokeStyle = '#9aa6ba'; g.lineWidth = 3;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(338, 68 + k * 10); g.lineTo(432, 68 + k * 10); g.stroke(); }
  }, { repeat: [5, FLOOR_LEN / 4] });
  const ceilEmis = T(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    // 매입등 4개 (2x2)
    [[128, 128], [384, 128], [128, 384], [384, 384]].forEach(([x, y]) => {
      const gr = g.createRadialGradient(x, y, 4, x, y, 64);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#fff3d8'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 64, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.fill();
    });
  }, { repeat: [5, FLOOR_LEN / 4] });
  const matCeil = new THREE.MeshStandardMaterial({ map: ceilTex, emissiveMap: ceilEmis, emissive: 0xfff2d4, emissiveIntensity: 1.35, roughness: 0.92, metalness: 0.0 });
  const ceiling = M(new THREE.PlaneGeometry(H.maxX - H.minX, FLOOR_LEN), matCeil, 0, CEIL, FLOOR_CZ, { rx: Math.PI / 2, noCast: true });
  root.add(ceiling);

  // 천장 곡선 조명 (존마다 2개씩 — 얇은 반원 아치형 코브 조명 + 금속 테두리)
  const matCove = basic('#fff7e2');
  const matCoveRim = std('#8d99ad', 0.42, 0.7);
  const arcGeo = new THREE.TorusGeometry(5.0, 0.115, 8, 44, Math.PI);
  const arcRimGeo = new THREE.TorusGeometry(5.2, 0.16, 8, 44, Math.PI);
  const coveZs = [];
  for (let i = 0; i < ICN_ZONES.length; i++) {
    const zc = i === 0 ? (5.5 + DOOR_Z[0]) / 2 : (DOOR_Z[i - 1] + DOOR_Z[i]) / 2;
    coveZs.push(zc - 2.7, zc + 2.7);
  }
  coveZs.push((DOOR_Z[4] + BACK_Z) / 2);
  coveZs.forEach((z) => {
    const rim = M(arcRimGeo, matCoveRim, 0, 5.55, z, { noCast: true }); rim.scale.y = 0.165; root.add(rim);
    const cove = M(arcGeo, matCove, 0, 5.55, z, { noCast: true }); cove.scale.y = 0.165; root.add(cove);
  });

  // ---- 벽 재질 ----
  const wallTex = T(512, 512, (g, w, h) => {
    g.fillStyle = '#eef1f6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e6eaf1'; g.fillRect(0, 0, w, 170);
    g.strokeStyle = 'rgba(160,170,188,0.55)'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, 240); g.lineTo(w, 240); g.stroke();
    g.fillStyle = 'rgba(120,140,170,0.08)'; g.fillRect(0, 430, w, 82);
  }, { repeat: [8, 1] });
  const matWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.02, color: 0xffffff });
  const matWallPlain = std('#e9edf3', 0.86, 0.02);
  const matDark = std('#1b2436', 0.32, 0.5);
  const matSteel = std('#b9c4d4', 0.3, 0.75);
  const matSteelDark = std('#33425a', 0.36, 0.6);
  const matBlue = std('#1653b8', 0.45, 0.15);
  const matYellow = std('#f5b322', 0.5, 0.1);

  // 옆벽 2개 + 입구 벽 + 포털 벽
  [-1, 1].forEach((s) => {
    const wl = B(0.4, CEIL, FLOOR_LEN, matWall, s * (H.maxX + 0.2), CEIL / 2, FLOOR_CZ, { recv: true });
    root.add(wl);
    root.add(B(0.12, 0.26, FLOOR_LEN, matDark, s * (H.maxX - 0.06), 0.13, FLOOR_CZ, { cast: false }));
    root.add(B(0.14, 0.12, FLOOR_LEN, basic('#fff1cf'), s * (H.maxX - 0.09), CEIL - 0.42, FLOOR_CZ, { cast: false }));
  });
  root.add(B(H.maxX * 2 + 0.8, CEIL, 0.4, matWallPlain, 0, CEIL / 2, ENTRY_Z + 0.2, { recv: true }));
  root.add(B(H.maxX * 2 + 0.8, CEIL, 0.4, matWallPlain, 0, CEIL / 2, BACK_Z - 0.2));

  // 입구(뒤쪽) 벽 대형 사인 — ICN INCHEON INTERNATIONAL AIRPORT
  const entrySignTex = T(1024, 300, (g, w, h) => {
    g.fillStyle = '#0a2a5e'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0a2a5e'); gr.addColorStop(0.5, '#0f4c9e'); gr.addColorStop(1, '#0a2a5e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = `900 96px ${FONT_EN}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('ICN', 54, 120);
    g.fillStyle = '#ffe066'; g.font = `900 64px ${FONT};`;
    g.fillText('인천국제공항', 310, 96);
    g.fillStyle = '#cfe3ff'; g.font = `800 34px ${FONT_EN}`;
    g.fillText('INCHEON INTERNATIONAL AIRPORT', 310, 168);
    g.fillStyle = '#9fd0ff'; g.font = `700 30px ${FONT}`;
    g.fillText('출발 Departures  ·  터미널 1 Terminal 1', 56, 248);
    // 비행기 심볼
    g.save(); g.translate(880, 118); g.rotate(-0.5); g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(-64, 6); g.lineTo(54, -6); g.lineTo(74, 0); g.lineTo(54, 8); g.lineTo(-64, 12); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-10, 4); g.lineTo(-34, -44); g.lineTo(-14, -44); g.lineTo(16, 2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-10, 8); g.lineTo(-34, 54); g.lineTo(-14, 54); g.lineTo(16, 10); g.closePath(); g.fill();
    g.restore();
  });
  const entrySign = PL(10.4, 3.05, new THREE.MeshBasicMaterial({ map: entrySignTex }), 0, 3.9, ENTRY_Z - 0.02, { ry: Math.PI, noCast: true });
  root.add(entrySign);
  root.add(B(10.8, 3.4, 0.16, matDark, 0, 3.9, ENTRY_Z + 0.06, { noCast: true }));

  // =========================================================================
  // 1. 문 1~5 (칸막이 벽 + 자동 슬라이딩 유리문 + 번호 안내판 + 상태등)
  // =========================================================================
  const openW = H.doorHalfW * 2; // 5.4
  const sideW = H.maxX - H.doorHalfW; // 7.3
  const sideCX = H.doorHalfW + sideW / 2; // 6.35

  // 바닥 화살표 텍스처 (위쪽 = -Z 방향)
  const arrowTex = T(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const draw = (lw, style, blur) => {
      g.save(); g.shadowColor = '#25b8ff'; g.shadowBlur = blur; g.strokeStyle = style; g.lineWidth = lw;
      g.beginPath(); g.moveTo(20, 92); g.lineTo(64, 38); g.lineTo(108, 92); g.stroke();
      g.beginPath(); g.moveTo(20, 52); g.lineTo(64, 2); g.lineTo(108, 52); g.stroke(); // 두 겹 쉐브론
      g.restore();
    };
    draw(30, 'rgba(18,140,255,0.45)', 18);
    draw(17, '#0d86ff', 8);
    draw(7, '#eaf9ff', 4);
  });
  const ringTex = T(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.save(); g.shadowColor = '#1f9bff'; g.shadowBlur = 16;
    g.strokeStyle = '#0d86ff'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 96, 0, Math.PI * 2); g.stroke();
    g.setLineDash([20, 16]); g.strokeStyle = '#1b5fd6'; g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, 76, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    // 안쪽 화살표 (앞으로)
    g.fillStyle = '#0b62d8'; g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx + 28, cy + 6); g.lineTo(cx + 10, cy + 6); g.lineTo(cx + 10, cy + 30); g.lineTo(cx - 10, cy + 30); g.lineTo(cx - 10, cy + 6); g.lineTo(cx - 28, cy + 6); g.closePath(); g.fill();
    g.restore();
  });
  const downArrowTex = T(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#5fe6ff'; g.shadowColor = '#5fe6ff'; g.shadowBlur = 22;
    g.beginPath(); g.moveTo(18, 30); g.lineTo(64, 84); g.lineTo(110, 30); g.lineTo(110, 62); g.lineTo(64, 116); g.lineTo(18, 62); g.closePath(); g.fill();
  });

  const doors = [];
  const floorRings = [];
  const beacons = [];
  const segArrows = []; // segArrows[0..5] → THREE.Mesh[]

  function doorHeaderTex(i) {
    const d = ICN_DOORS[i]; const zn = ICN_ZONES[i];
    return T(896, 240, (g, w, h) => {
      // 남색 공항 사인판
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2f6e'); gr.addColorStop(0.6, '#124f9e'); gr.addColorStop(1, '#0b2f6e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7fc3ff'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14);
      // 왼쪽: 큰 문 번호 원
      g.beginPath(); g.arc(112, 120, 78, 0, Math.PI * 2); g.fillStyle = zn.accent || '#2f7df6'; g.fill();
      g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 104px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(d.no), 112, 126);
      // 문 N · 구역 이름
      g.textAlign = 'left';
      g.fillStyle = '#ffe066'; g.font = `800 38px ${FONT}`;
      g.fillText(`${t('문')} ${d.no} · ${t(zn.name)}`, 214, 76);
      g.fillStyle = '#ffffff'; g.font = `900 58px ${FONT}`;
      let title = t(zn.name); let ts = 58; g.font = `900 ${ts}px ${FONT}`;
      while (g.measureText(title).width > 560 && ts > 30) { ts -= 4; g.font = `900 ${ts}px ${FONT}`; }
      g.fillText(title, 214, 138);
      g.fillStyle = '#9fd4ff'; g.font = `800 26px ${FONT_EN}`;
      g.fillText(zn.en, 216, 196);
      // 오른쪽: 화살표
      g.fillStyle = '#ffe066'; g.font = `900 96px ${FONT_EN}`; g.textAlign = 'center';
      g.fillText('↓', 818, 132);
    });
  }
  function doorBandTex(i) {
    return T(512, 96, (g, w, h) => {
      g.fillStyle = '#0c3a86'; g.fillRect(0, 0, w, h);
      for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? '#ffd23c' : '#1a1f2b'; g.beginPath(); g.moveTo(s * 26, 0); g.lineTo(s * 26 + 14, 0); g.lineTo(s * 26 - 2, h); g.lineTo(s * 26 - 16, h); g.closePath(); g.fill(); }
      g.fillStyle = '#0c3a86'; g.fillRect(170, 0, w - 340, h);
      g.fillStyle = '#ffffff'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`${t('문')} ${i + 1}`, w / 2, h / 2 + 2);
    });
  }

  for (let i = 0; i < DOOR_Z.length; i++) {
    const z = DOOR_Z[i];
    const zn = ICN_ZONES[i];
    // 칸막이 벽 좌우
    [-1, 1].forEach((s) => {
      root.add(B(sideW, CEIL, 0.44, matWallPlain, s * sideCX, CEIL / 2, z, { recv: true }));
      // 벽 하단 몰딩
      root.add(B(sideW, 0.2, 0.5, matDark, s * sideCX, 0.1, z, { cast: false }));
    });
    // 개구부 위 벽 (헤더)
    root.add(B(openW, CEIL - H.doorH, 0.44, matWallPlain, 0, H.doorH + (CEIL - H.doorH) / 2, z));
    // 문틀
    const frameMat = matSteel;
    root.add(B(0.34, H.doorH + 0.28, 0.62, frameMat, -(H.doorHalfW + 0.03), (H.doorH + 0.28) / 2, z));
    root.add(B(0.34, H.doorH + 0.28, 0.62, frameMat, H.doorHalfW + 0.03, (H.doorH + 0.28) / 2, z));
    root.add(B(openW + 0.4, 0.3, 0.62, frameMat, 0, H.doorH + 0.1, z));
    // 문 위 레일
    root.add(B(openW + 5.4, 0.16, 0.2, matSteelDark, 0, H.doorH + 0.28, z + 0.34, { cast: false }));

    // 헤더 안내판 (문 N · 구역 이름)
    const hTex = doorHeaderTex(i);
    const hMat = new THREE.MeshBasicMaterial({ map: hTex });
    const header = PL(5.0, 1.34, hMat, 0, 5.28, z + 0.265, { noCast: true });
    header.userData.termDoorIdx = i;
    root.add(header);
    root.add(B(5.16, 1.5, 0.08, matDark, 0, 5.28, z + 0.21, { noCast: true }));

    // 문 상태등 (빨강 → 초록) + 발광 헤일로
    const lampMat = new THREE.MeshStandardMaterial({ color: '#ff4d4d', emissive: '#ff2d2d', emissiveIntensity: 1.6, roughness: 0.4 });
    root.add(B(1.9, 0.13, 0.12, lampMat, 0, H.doorH + 0.32, z + 0.46, { noCast: true }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,70,70,0.95)')), transparent: true, depthWrite: false, opacity: 0.85 }));
    halo.scale.set(2.4, 1.0, 1); halo.position.set(0, H.doorH + 0.33, z + 0.55); root.add(halo);

    // 자동 슬라이딩 유리문 (두 짝)
    const leafW = openW / 2 + 0.04, leafH = H.doorH - 0.02, leafT = 0.12;
    const matGlass = new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.25, envMapIntensity: 1.5, depthWrite: false });
    const bandTex = doorBandTex(i);
    function makeLeaf(side) {
      const g = new THREE.Group();
      // 유리
      const glass = B(leafW - 0.16, leafH - 0.24, 0.05, matGlass, 0, 0, 0, { noCast: true });
      glass.renderOrder = 2; g.add(glass);
      // 프레임 (상·하·좌·우)
      g.add(B(leafW, 0.14, leafT, matSteelDark, 0, leafH / 2 - 0.07, 0));
      g.add(B(leafW, 0.2, leafT, matSteelDark, 0, -leafH / 2 + 0.1, 0));
      g.add(B(0.1, leafH, leafT, matSteelDark, -leafW / 2 + 0.05, 0, 0));
      g.add(B(0.1, leafH, leafT, matSteelDark, leafW / 2 - 0.05, 0, 0));
      // 중간 안전띠 (문 N)
      const band = PL(leafW - 0.2, 0.42, new THREE.MeshBasicMaterial({ map: bandTex }), 0, 0.28, 0.075, { noCast: true });
      g.add(band);
      // 손잡이 바
      const hx = side < 0 ? leafW / 2 - 0.16 : -leafW / 2 + 0.16;
      g.add(B(0.07, 0.95, 0.09, matSteel, hx, -0.34, 0.08));
      // 상단 번호 표시 (작게)
      g.userData.termDoorIdx = i;
      return g;
    }
    const leafL = makeLeaf(-1); const leafR = makeLeaf(1);
    const leafY = leafH / 2 + 0.02;
    const leafZ = z + 0.34;
    const baseX = leafW / 2 - 0.01;
    leafL.position.set(-baseX, leafY, leafZ);
    leafR.position.set(baseX, leafY, leafZ);
    root.add(leafL, leafR);
    leafL.children.forEach((c) => { c.userData.termDoorIdx = i; });
    leafR.children.forEach((c) => { c.userData.termDoorIdx = i; });

    // 바닥에 표시되는 목표 링 (현재 문 앞에만 반짝임)
    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.95, depthWrite: false });
    const ring = M(new THREE.PlaneGeometry(2.9, 2.9), ringMat, 0, 0.05, z + 1.9, { rx: -Math.PI / 2, noCast: true });
    ring.renderOrder = 3;
    root.add(ring); floorRings.push(ring);

    // 머리 위에 떠서 깜빡이는 안내 화살표
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: downArrowTex, transparent: true, depthWrite: false, opacity: 0.95 }));
    beacon.scale.set(1.25, 1.25, 1); beacon.position.set(0, 6.0, z + 0.8); beacon.visible = false;
    root.add(beacon); beacons.push(beacon);

    const door = {
      idx: i, no: i + 1, z, unlocked: false, openT: 0, _el: 0,
      leafL, leafR, baseX, lampMat, halo, ring, beacon,
      unlock() {
        if (this.unlocked) return;
        this.unlocked = true;
        this._el = 0;
        this.lampMat.color.set('#3fe08a'); this.lampMat.emissive.set('#22d47a');
        this.halo.material.map.dispose();
        this.halo.material.map = new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(70,240,150,0.95)'));
        this.halo.material.needsUpdate = true;
        if (this.beacon) this.beacon.visible = false;
        if (this.ring) this.ring.visible = false;
      },
    };
    doors.push(door);
  }

  // 바닥 불빛 화살표 (구간 0=입구→문1, 1=문1→문2, … 4=문4→문5, 5=문5→포털)
  const PORTAL = { x: 0, z: -54.2 }; // 포털 상호작용 중심
  const SEGMENTS = [];
  for (let i = 0; i < DOOR_Z.length; i++) {
    const start = i === 0 ? 2.4 : DOOR_Z[i - 1] - 1.5;
    const end = DOOR_Z[i] + 2.35;
    const zs = [];
    for (let z = start; z >= end; z -= 1.25) zs.push(z);
    SEGMENTS.push(zs);
  }
  SEGMENTS.push([-51.2, -52.5, -53.4]);
  SEGMENTS.forEach((zs, seg) => {
    const arr = [];
    zs.forEach((z, k) => {
      // 아바타가 한가운데를 걸어도 가려지지 않도록 좌우 두 줄로 나란히 (에스컬레이터 바닥 유도등 느낌)
      const mat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.95, depthWrite: false });
      [-1.35, 1.35].forEach((x) => {
        const m = M(new THREE.PlaneGeometry(1.0, 1.0), mat, x, 0.06, z, { rx: -Math.PI / 2, noCast: true });
        m.renderOrder = 4; m.visible = false; m.userData.baseY = 0.06; m.userData.k = k;
        root.add(m); arr.push(m);
      });
    });
    segArrows.push(arr);
  });

  // =========================================================================
  // 2. 구역 1 — 체크인 카운터 + 수하물 컨베이어 + 전광판 (z 5.5 ~ -6)
  // =========================================================================
  const matCounter = std('#f2f5fa', 0.45, 0.15);
  const matGraniteTop = std('#26344b', 0.25, 0.45);
  const matQueue = std('#c8d1de', 0.3, 0.8);
  const matBelt = new THREE.MeshStandardMaterial({
    map: T(256, 256, (g, w, h) => {
      g.fillStyle = '#2b3442'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3c485b';
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 14);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      for (let y = 0; y < h; y += 32) g.fillRect(0, y + 14, w, 3);
    }, { repeat: [1, 22] }),
    roughness: 0.72, metalness: 0.15,
  });

  // (a) 체크인 카운터 3개 (왼쪽) — 흰 바디 + 짙은 화강암 상판 + 모니터 + A/B/C 표지
  const counterZc = [3.4, 0.5, -2.4];
  const checkinScreenTex = T(512, 300, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d3f8c'); gr.addColorStop(1, '#1b74d8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = `900 40px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('체크인 CHECK-IN', 24, 44);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(20, 84, w - 40, 76);
    g.fillStyle = '#ffffff'; g.font = `800 28px ${FONT}`; g.fillText('승객 탑승권 · 수하물 위탁', 36, 122);
    g.fillStyle = '#5fe0ff'; g.fillRect(20, 184, 220, 70); g.fillStyle = '#ffe066'; g.fillRect(262, 184, 220, 70);
    g.fillStyle = '#0b2a5e'; g.font = `900 30px ${FONT}`; g.fillText('BOARDING', 44, 220); g.fillText('BAGGAGE', 290, 220);
  });
  const checkinLetters = ['A', 'B', 'C'];
  counterZc.forEach((zc, k) => {
    const cg = new THREE.Group();
    cg.add(B(1.15, 1.0, 2.6, matCounter, 0, 0.5, 0));
    cg.add(B(1.19, 0.16, 2.64, matDark, 0, 0.08, 0));
    cg.add(B(1.35, 0.07, 2.8, matGraniteTop, 0, 1.035, 0));
    cg.add(B(0.03, 0.1, 2.6, matBlue, 0.585, 0.8, 0));
    // 모니터 (화면은 +X = 홀 중앙 쪽)
    cg.add(B(0.05, 0.42, 0.66, matDark, 0.3, 1.46, 0.25));
    cg.add(PL(0.58, 0.36, new THREE.MeshBasicMaterial({ map: checkinScreenTex }), 0.335, 1.46, 0.25, { ry: Math.PI / 2, noCast: true }));
    cg.add(B(0.22, 0.05, 0.22, matSteelDark, 0.3, 1.23, 0.25));
    cg.add(B(0.28, 0.035, 0.42, matSteelDark, 0.42, 1.09, -0.35));
    // 카운터 위 미니 표지판 A/B/C
    cg.add(CY(0.02, 0.02, 0.5, 6, matSteel, 0.3, 1.32, -0.95));
    cg.add(B(0.05, 0.36, 0.52, matBlue, 0.3, 1.7, -0.95));
    const lg = document.createElement('canvas'); lg.width = 128; lg.height = 128;
    const lx = lg.getContext('2d'); lx.fillStyle = '#1653b8'; lx.fillRect(0, 0, 128, 128); lx.fillStyle = '#fff'; lx.font = `900 88px ${FONT_EN}`; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText(checkinLetters[k], 64, 70);
    const ltx = new THREE.CanvasTexture(lg); textures.push(ltx);
    cg.add(PL(0.48, 0.42, new THREE.MeshBasicMaterial({ map: ltx }), 0.336, 1.7, -0.95, { ry: Math.PI / 2, noCast: true }));
    // 카운터 위 수하물 저울 벨트(짧은 롤러)
    cg.add(B(0.5, 0.1, 1.0, matBelt, 0.42, 0.95, 0.95));
    cg.position.set(-7.2, 0, zc);
    root.add(cg);
    // 카운터 위 매다는 사인 (A 체크인 CHECK-IN)
    const signTex = T(512, 128, (g, w, h) => {
      g.fillStyle = '#0d3f8c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fd0ff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#ffe066'; g.font = `900 76px ${FONT_EN}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(checkinLetters[k], 26, 68);
      g.fillStyle = '#ffffff'; g.font = `800 44px ${FONT}`; g.fillText('체크인 CHECK-IN', 118, 66);
    });
    const sm = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
    const sp = PL(2.8, 0.7, sm, -6.1, 4.55, zc, { ry: Math.PI / 2, noCast: true });
    root.add(B(0.06, 0.06, 2.9, matSteel, -6.1, 4.55, zc, { noCast: true })).rotation.y = 0;
    // 사인판을 X면에 맞게 회전한 판으로 교체: plane ry=PI/2 → 법선 +X
    sp.position.set(-6.05, 4.55, zc); root.add(sp);
    root.add(CY(0.02, 0.02, CEIL - 4.9, 6, matSteel, -6.05, 5.65, zc - 1.1, { noCast: true }));
    root.add(CY(0.02, 0.02, CEIL - 4.9, 6, matSteel, -6.05, 5.65, zc + 1.1, { noCast: true }));
  });

  // (b) 수하물 컨베이어 벨트 (왼쪽 벽 뒤 — 대리석·고무 벨트가 움직이고 캐리어가 흘러감)
  const beltGroup = new THREE.Group();
  beltGroup.add(B(1.15, 0.42, 10.4, std('#2b3648', 0.5, 0.4), 0, 0.36, 0));
  beltGroup.add(B(1.15, 0.12, 10.4, matSteelDark, 0, 0.06, 0));
  const beltTop = M(new THREE.PlaneGeometry(1.0, 10.4), matBelt, 0, 0.585, 0, { rx: -Math.PI / 2, noCast: true });
  beltGroup.add(beltTop);
  beltGroup.add(B(0.07, 0.18, 10.4, matSteel, 0.53, 0.64, 0));
  beltGroup.add(B(0.07, 0.18, 10.4, matSteel, -0.53, 0.64, 0));
  // 끝단 터널(수하물 투입구)
  beltGroup.add(B(1.3, 1.45, 0.9, std('#93a1b6', 0.45, 0.35), 0, 0.9, -5.35));
  beltGroup.add(B(1.02, 0.62, 0.06, basic('#060a12'), 0, 0.78, -4.88, { noCast: true }));
  beltGroup.position.set(-8.95, 0, -0.1);
  root.add(beltGroup);
  // 움직이는 캐리어들
  const beltBags = [];
  const bagColors = ['#e8554d', '#2f7df6', '#f5a524', '#23b26d', '#8b5cf6', '#ec4f96'];
  function makeSuitcase(color, w = 0.44, h = 0.62, d = 0.3) {
    const g = new THREE.Group();
    const m = std(color, 0.42, 0.08);
    g.add(B(w, h, d, m, 0, 0, 0));
    // 요철(리브) 3줄
    for (let k = -1; k <= 1; k++) g.add(B(w * 0.86, 0.025, d + 0.012, std('#ffffff', 0.5, 0.05, { transparent: true, opacity: 0.35 }), 0, k * h * 0.24, 0, { cast: false }));
    // 손잡이
    g.add(B(w * 0.34, 0.035, 0.035, matSteelDark, 0, h / 2 + 0.09, 0, { cast: false }));
    g.add(B(0.03, 0.09, 0.03, matSteelDark, -w * 0.16, h / 2 + 0.045, 0, { cast: false }));
    g.add(B(0.03, 0.09, 0.03, matSteelDark, w * 0.16, h / 2 + 0.045, 0, { cast: false }));
    // 바퀴
    [-1, 1].forEach((s) => { const wh = CY(0.045, 0.045, 0.04, 8, matDark, s * w * 0.3, -h / 2 - 0.02, 0, { rz: Math.PI / 2, cast: false }); g.add(wh); });
    return g;
  }
  for (let k = 0; k < 6; k++) {
    const bag = makeSuitcase(bagColors[k % bagColors.length], 0.42 + (k % 2) * 0.05, 0.58 + (k % 3) * 0.08, 0.28);
    bag.position.set(0, 0.585 + 0.34, 4.6 - k * 1.7);
    bag.rotation.y = Math.PI / 2; // 옆으로 눕지 않고 흐름 방향
    beltGroup.add(bag);
    beltBags.push(bag);
  }

  // (c) 셀프 체크인 키오스크 3대 (오른쪽)
  const kioskTex = T(384, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d3f8c'); gr.addColorStop(0.5, '#1b74d8'); gr.addColorStop(1, '#e8f4ff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = `900 38px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SELF CHECK-IN', w / 2, 54);
    g.font = `800 30px ${FONT}`; g.fillStyle = '#ffe066'; g.fillText('셀프 체크인', w / 2, 104);
    g.fillStyle = '#ffffff'; rr(g, 36, 160, w - 72, 86, 18); g.fill();
    g.fillStyle = '#12356e'; g.font = `900 30px ${FONT}`; g.fillText('여권 스캔 PASSPORT', w / 2, 204);
    g.fillStyle = '#ffe066'; rr(g, 36, 270, w - 72, 86, 18); g.fill();
    g.fillStyle = '#0b2a5e'; g.fillText('탑승권 출력 BOARDING PASS', w / 2, 314);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `700 24px ${FONT}`; g.fillText('1 2 3  4 5 6  7 8 9', w / 2, 420);
    g.fillText('0  ←  ⏎', w / 2, 462);
  });
  for (let k = 0; k < 3; k++) {
    const z = 4.3 - k * 2.15;
    const kg = new THREE.Group();
    kg.add(B(0.52, 1.92, 0.88, matCounter, 0, 0.96, 0));
    kg.add(B(0.56, 0.14, 0.92, matBlue, 0, 0.07, 0));
    kg.add(B(0.06, 0.78, 0.62, matDark, -0.27, 1.42, 0));
    kg.add(PL(0.6, 0.74, new THREE.MeshBasicMaterial({ map: kioskTex }), -0.305, 1.42, 0, { ry: -Math.PI / 2, noCast: true }));
    kg.add(B(0.22, 0.06, 0.42, matSteelDark, -0.36, 1.04, 0.05));
    kg.add(B(0.05, 0.05, 0.2, basic('#35f08f'), -0.3, 1.16, 0.34, { noCast: true }));
    // 상단 표지판
    kg.add(B(0.07, 0.05, 0.74, matBlue, -0.05, 2.12, 0));
    kg.position.set(7.85, 0, z);
    root.add(kg);
  }

  // (d) 공항 카트 + 캐리어 (오른쪽 앞)
  function makeCart(x, z, ry, colors) {
    const g = new THREE.Group();
    g.add(B(0.55, 0.07, 0.95, matSteel, 0, 0.3, 0));
    // 손잡이 프레임 (기울어진 U자)
    g.add(CY(0.025, 0.025, 1.05, 6, matSteel, -0.24, 0.82, -0.42, { rx: -0.12 }));
    g.add(CY(0.025, 0.025, 1.05, 6, matSteel, 0.24, 0.82, -0.42, { rx: -0.12 }));
    g.add(B(0.56, 0.05, 0.05, matBlue, 0, 1.32, -0.48));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(CY(0.07, 0.07, 0.05, 10, matDark, sx * 0.24, 0.07, sz * 0.38, { rz: Math.PI / 2, cast: false })));
    colors.forEach((col, i) => {
      const bag = makeSuitcase(col, 0.44, 0.58, 0.28);
      bag.position.set(0, 0.34 + 0.29 + i * 0.5, 0.08); bag.rotation.y = 0;
      g.add(bag);
    });
    g.position.set(x, 0, z); g.rotation.y = ry;
    root.add(g);
    return g;
  }
  makeCart(4.9, 3.7, -0.5, ['#e8554d', '#2f7df6']);
  makeCart(6.0, 2.2, -0.15, ['#f5a524']);

  // (e) 체크인 줄서기 스탠션 (크롬 기둥 + 벨트)
  for (let k = 0; k < 4; k++) {
    const z = 3.6 - k * 2.55;
    root.add(CY(0.045, 0.045, 0.95, 8, matQueue, -4.95, 0.475, z));
    root.add(CY(0.17, 0.19, 0.05, 14, matQueue, -4.95, 0.025, z));
    root.add(CY(0.06, 0.06, 0.08, 10, matDark, -4.95, 0.98, z, { cast: false }));
    if (k < 3) root.add(B(0.02, 0.075, 2.25, std('#1f2a3c', 0.7, 0.0), -4.95, 0.86, z - 1.275, { cast: false }));
  }

  // (f) 매다는 공항 안내 사인 (출발 Departures →)
  function hangingSign(tex, x, y, z, w, h, opts = {}) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    const plate = PL(w, h, mat, 0, 0, 0, { noCast: true });
    g.add(plate);
    g.add(B(w + 0.12, 0.07, 0.09, matSteelDark, 0, h / 2 + 0.03, 0, { noCast: true }));
    g.add(B(w + 0.12, 0.07, 0.09, matSteelDark, 0, -h / 2 - 0.03, 0, { noCast: true }));
    const topY = y + h / 2;
    [-w * 0.3, w * 0.3].forEach((dx) => g.add(CY(0.018, 0.018, Math.max(0.1, CEIL - topY), 6, matSteel, dx, (CEIL - topY) / 2 + 0.02, 0, { noCast: true })));
    g.position.set(x, y, z);
    if (opts.ry) g.rotation.y = opts.ry;
    root.add(g);
    return g;
  }
  function signTex(lines, { accent = '#0d3f8c', w = 1024, h = 200 } = {}) {
    return T(w, h, (g, cw, ch) => {
      const gr = g.createLinearGradient(0, 0, cw, 0); gr.addColorStop(0, '#0a3478'); gr.addColorStop(0.5, '#1257a8'); gr.addColorStop(1, '#0a3478');
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.strokeRect(6, 6, cw - 12, ch - 12);
      g.fillStyle = accent; g.fillRect(0, 0, 18, ch);
      g.textBaseline = 'middle'; g.textAlign = 'left';
      if (lines.length === 1) {
        g.fillStyle = '#ffffff'; fitFont(g, lines[0], cw - 90, 88, 900); g.fillText(lines[0], 44, ch / 2 + 4);
      } else {
        g.fillStyle = '#ffffff'; fitFont(g, lines[0], cw - 90, 70, 900); g.fillText(lines[0], 44, ch * 0.36);
        g.fillStyle = '#bfe2ff'; fitFont(g, lines[1], cw - 90, 42, 800, FONT_EN); g.fillText(lines[1], 46, ch * 0.72);
      }
    });
  }
  hangingSign(signTex(['출발 Departures  →', '탑승구 Gates 1023 – 1025']), 0, 5.72, 0.6, 5.2, 0.86);

  // (g) 입구 바닥 환영 엠블럼
  const welcomeTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(20,80,170,0.75)'; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, 214, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(30,120,220,0.55)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 180, 0, Math.PI * 2); g.stroke();
    g.setLineDash([16, 12]); g.strokeStyle = 'rgba(20,80,170,0.5)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(16,70,150,0.9)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 120px ${FONT_EN}`; g.fillText('ICN', cx, cy - 28);
    g.font = `900 44px ${FONT}`; g.fillText('인천국제공항', cx, cy + 62);
    g.font = `800 26px ${FONT_EN}`; g.fillStyle = 'rgba(16,70,150,0.75)'; g.fillText('INCHEON INTERNATIONAL AIRPORT', cx, cy + 110);
  });
  const welcomeDecal = M(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: welcomeTex, transparent: true, opacity: 0.82, depthWrite: false }), 0, 0.028, 1.9, { rx: -Math.PI / 2, noCast: true });
  welcomeDecal.renderOrder = 1; root.add(welcomeDecal);

  // =========================================================================
  // 3. 구역 2 — 대형 출발 안내 LED 전광판(FIDS) + 공항 벤치 + 매달린 비행기 + 포스터 (z -6 ~ -17)
  // =========================================================================
  // (a) 대형 LED 전광판 (천장에 매달린 대형 보드, 아래로 지나갈 수 있음)
  const fidsCanvas = document.createElement('canvas'); fidsCanvas.width = 1280; fidsCanvas.height = 400;
  const fctx = fidsCanvas.getContext('2d');
  const fidsTex = new THREE.CanvasTexture(fidsCanvas); fidsTex.colorSpace = THREE.SRGBColorSpace; fidsTex.anisotropy = 8; textures.push(fidsTex);
  const FIDS_ROWS = [
    ['09:10', '서울', 'SEOUL', 'KE 1025', '1025', '탑승중', 'BOARDING', '#ffd23c'],
    ['10:30', '울릉도', 'ULLEUNG', 'KE 1026', '1025', '탑승준비', 'READY', '#57f0a0'],
    ['12:00', '독도', 'DOKDO', 'KE 1027', '1025', '출발', 'ON TIME', '#ffffff'],
    ['13:20', '제주', 'JEJU', 'KE 1028', '1024', '탑승중', 'BOARDING', '#ffd23c'],
    ['14:40', '부산', 'BUSAN', 'KE 1029', '1023', '탑승준비', 'READY', '#57f0a0'],
  ];
  function drawFids(time) {
    const g = fctx, w = fidsCanvas.width, h = fidsCanvas.height;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#03112b'); bg.addColorStop(0.55, '#072a5c'); bg.addColorStop(1, '#03112b');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // 스캔라인
    g.fillStyle = 'rgba(255,255,255,0.028)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    // 헤더
    g.fillStyle = '#ffe066'; g.font = `900 44px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('출발', 34, 44);
    g.fillStyle = '#ffffff'; g.font = `800 32px ${FONT_EN}`; g.fillText('DEPARTURES', 128, 46);
    g.textAlign = 'right'; g.fillStyle = '#9fe0ff'; g.font = `800 28px ${FONT}`;
    g.fillText('ICN 인천국제공항', w - 34, 44);
    // 시계 (실제 시각)
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0'), ss = String(now.getSeconds()).padStart(2, '0');
    g.fillStyle = '#ffffff'; g.font = `900 34px ${FONT_EN}`; g.textAlign = 'right'; g.fillText(`${hh}:${mm}:${ss}`, w - 250, 44);
    // 표 머리
    g.fillStyle = 'rgba(120,200,255,0.16)'; g.fillRect(20, 84, w - 40, 34);
    g.fillStyle = '#9fd0ff'; g.font = `800 22px ${FONT}`; g.textAlign = 'left';
    g.fillText('시간 TIME', 34, 102); g.fillText('목적지 DESTINATION', 172, 102); g.fillText('편명 FLIGHT', 700, 102); g.fillText('탑승구 GATE', 880, 102); g.fillText('상태 STATUS', 1030, 102);
    // 행들
    FIDS_ROWS.forEach((r, i) => {
      const y = 138 + i * 46;
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.015)'; g.fillRect(20, y - 21, w - 40, 42);
      g.fillStyle = '#eaf4ff'; g.font = `800 27px ${FONT_EN}`; g.textAlign = 'left'; g.fillText(r[0], 34, y + 1);
      g.fillStyle = '#ffffff'; g.font = `900 30px ${FONT}`; g.fillText(r[1], 172, y + 1);
      g.fillStyle = '#9fd0ff'; g.font = `800 20px ${FONT_EN}`; g.fillText(r[2], 290, y + 2);
      g.fillStyle = '#eaf4ff'; g.font = `800 25px ${FONT_EN}`; g.fillText(r[3], 700, y + 1);
      g.fillStyle = '#ffe066'; g.font = `900 28px ${FONT_EN}`; g.fillText(r[4], 880, y + 1);
      g.fillStyle = r[7]; g.font = `900 25px ${FONT}`; g.fillText(`${r[5]} ${r[6]}`, 1030, y + 1);
      if (r[1] === '독도' && Math.sin(time * 4) > -0.2) { g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(1006, y, 6, 0, Math.PI * 2); g.fill(); }
    });
    // 하단 흐르는 안내 띠
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 356, w, 44);
    g.save(); g.beginPath(); g.rect(0, 356, w, 44); g.clip();
    const msg = `★ ${t('독도는 한글땅')} ★  ICN → 서울 SEOUL → 울릉도 ULLEUNG → 독도 DOKDO  ★  ${t('빛나는 바닥 화살표를 따라가세요!')}  ★  `;
    g.font = `800 26px ${FONT}`; g.fillStyle = '#ffe066'; g.textAlign = 'left';
    const tw = g.measureText(msg).width;
    const x = -((time * 120) % tw);
    g.fillText(msg, x, 380); g.fillText(msg, x + tw, 380);
    g.restore();
    fidsTex.needsUpdate = true;
  }
  drawFids(0);
  // 2026-12-23 terminal2: 천장에 매달려 있던 대형 전광판이 3인칭 카메라와 아바타·문 사이를 가로막던 문제 수리
  //   → 복도 중앙을 비우고 오른쪽 벽면(x=+9.72)에 벽걸이형으로 부착(복도와 문 전체가 항상 시원하게 보임)
  const fids = new THREE.Group();
  fids.add(B(10.44, 3.36, 0.3, matDark, 0, 0, -0.16));
  const fidsScreen = PL(10.2, 3.30, new THREE.MeshBasicMaterial({ map: fidsTex }), 0, 0, 0.02, { noCast: true });
  fids.add(fidsScreen);
  // 전광판 위/아래 LED 테두리 라인
  fids.add(B(10.5, 0.06, 0.34, basic('#38c8ff'), 0, 1.72, 0.02, { noCast: true }));
  fids.add(B(10.5, 0.06, 0.34, basic('#38c8ff'), 0, -1.72, 0.02, { noCast: true }));
  fids.position.set(9.72, 3.55, -11.5);
  fids.rotation.y = -Math.PI / 2; // 화면이 복도 중앙(-X)을 향하도록 오른쪽 벽에 부착
  root.add(fids);

  // (b) 공항 대기 벤치 (4인석) — 좌우 4개
  function airportSeats(n = 4) {
    const g = new THREE.Group();
    const len = n * 0.66 + 0.1;
    g.add(B(len, 0.09, 0.5, matSteelDark, 0, 0.16, 0));
    [-len / 2 + 0.2, len / 2 - 0.2].forEach((x) => g.add(B(0.08, 0.16, 0.42, matSteel, x, 0.08, 0)));
    const matSeat = std('#1d4ea3', 0.55, 0.05); const matSeat2 = std('#2a6bd0', 0.55, 0.05);
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + 0.33 + i * 0.66;
      g.add(B(0.56, 0.09, 0.5, i % 2 ? matSeat : matSeat2, x, 0.45, 0.02));
      const back = B(0.56, 0.48, 0.08, i % 2 ? matSeat : matSeat2, x, 0.77, -0.24); back.rotation.x = -0.14; g.add(back);
      g.add(B(0.05, 0.05, 0.46, matSteel, x + 0.33, 0.6, 0.02));
    }
    return g;
  }
  const benchSpecs = [
    [-6.6, -9.2, Math.PI / 2], [-6.6, -14.6, Math.PI / 2],
    [6.6, -9.2, -Math.PI / 2], [6.6, -14.6, -Math.PI / 2],
  ];
  benchSpecs.forEach(([x, z, ry]) => {
    const b = airportSeats(4); b.position.set(x, 0, z); b.rotation.y = ry; root.add(b);
  });

  // (c) 매달린 모형 비행기 (천장에 실로 매달아 살랑살랑)
  const plane = new THREE.Group();
  const matPlane = std('#f4f7fc', 0.35, 0.3);
  const matPlaneBlue = std('#1b5fd6', 0.4, 0.2);
  const pBody = CY(0.26, 0.2, 2.9, 12, matPlane, 0, 0, 0, { rx: Math.PI / 2 }); plane.add(pBody);
  plane.add(SP(0.27, matPlane, 0, 0, 1.45));
  const pNose = M(new THREE.ConeGeometry(0.26, 0.6, 12), matPlane, 0, 0, -1.75, { rx: -Math.PI / 2 }); plane.add(pNose);
  plane.add(B(3.3, 0.06, 0.62, matPlane, 0, -0.02, -0.2));
  plane.add(B(1.35, 0.05, 0.34, matPlane, 0, 0.24, 1.25));
  plane.add(B(0.08, 0.62, 0.5, matPlaneBlue, 0, 0.34, 1.32));
  [-1.05, 1.05].forEach((x) => plane.add(CY(0.14, 0.14, 0.5, 10, matSteelDark, x, -0.18, -0.15, { rx: Math.PI / 2 })));
  plane.add(B(2.6, 0.02, 0.07, matPlaneBlue, 0, 0.06, -0.2));
  plane.add(CY(0.012, 0.012, 1.2, 5, matSteelDark, 0, 0.85, 0.1, { noCast: true }));
  plane.position.set(-3.9, 5.5, -8.3); plane.rotation.y = 0.42; plane.scale.setScalar(0.82);
  root.add(plane);

  // (d) 공항 안내 토템 (오른쪽, 터미널 지도)
  const mapTex = T(384, 512, (g, w, h) => {
    g.fillStyle = '#0d3f8c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.fillText('터미널 안내', w / 2, 44);
    g.fillStyle = '#9fd0ff'; g.font = `800 22px ${FONT_EN}`; g.fillText('TERMINAL MAP', w / 2, 78);
    g.fillStyle = '#dcecff'; g.fillRect(28, 104, w - 56, 300);
    g.fillStyle = '#b7d4f6'; g.fillRect(48, 130, w - 96, 52); g.fillStyle = '#8fd0ff'; g.fillRect(48, 200, 120, 80); g.fillStyle = '#ffe066'; g.fillRect(190, 200, 140, 80);
    g.fillStyle = '#7fb0ea'; g.fillRect(48, 300, w - 96, 70);
    g.fillStyle = '#0d3f8c'; g.font = `900 22px ${FONT}`; g.fillText('① 체크인 ② 출발 ③ 보안', w / 2, 342);
    g.fillStyle = '#eaf4ff'; g.font = `800 24px ${FONT}`; g.fillText('④ 안내·면세 ⑤ 탑승구 1025', w / 2, 378);
    g.fillStyle = '#0d3f8c'; g.font = `900 26px ${FONT}`; g.fillText('GATE 1025 →', w / 2, 452);
  });
  const totem = new THREE.Group();
  totem.add(B(0.72, 2.5, 0.28, matDark, 0, 1.25, 0));
  totem.add(PL(0.62, 1.9, new THREE.MeshBasicMaterial({ map: mapTex }), 0, 1.42, 0.145, { noCast: true }));
  totem.position.set(4.7, 0, -15.2); root.add(totem);

  // (e) 관광 포스터 액자 만드는 함수
  function posterTex(kind) {
    return T(512, 640, (g, w, h) => {
      if (kind === 'namsan') {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#79c9ff'); sky.addColorStop(0.62, '#ffe1b8'); sky.addColorStop(1, '#ffd1d9');
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        g.fillStyle = '#7fbf7a'; g.beginPath(); g.moveTo(0, 470); g.quadraticCurveTo(w / 2, 380, w, 470); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        // 남산 + N서울타워 실루엣
        g.fillStyle = '#3f7a66'; g.beginPath(); g.moveTo(90, 470); g.quadraticCurveTo(256, 300, 430, 470); g.closePath(); g.fill();
        g.fillStyle = '#e8edf5'; g.fillRect(246, 120, 20, 220);
        g.fillStyle = '#f5f8ff'; g.fillRect(228, 150, 56, 26); g.fillRect(236, 190, 40, 20);
        g.fillStyle = '#ff6b6b'; g.fillRect(250, 78, 12, 46);
        g.fillStyle = '#ff8fa3'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(50 + (i * 53) % 420, 500 + (i * 31) % 100, 8 + (i % 3) * 3, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#0d2b5e'; g.font = `900 54px ${FONT}`; g.textAlign = 'left'; g.fillText('서울 남산', 30, 54);
        g.font = `900 30px ${FONT_EN}`; g.fillText('N SEOUL TOWER', 32, 96);
      } else if (kind === 'palace') {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5aa9ff'); sky.addColorStop(0.7, '#d9f0ff'); sky.addColorStop(1, '#ffe9c9');
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        // 경복궁 문루(1960년대 그림 느낌) — 기와 지붕 + 단청 기둥
        g.fillStyle = '#8a929e'; g.fillRect(60, 430, 392, 120);
        g.fillStyle = '#3b4c62'; g.beginPath(); g.moveTo(40, 420); g.lineTo(w - 40, 420); g.lineTo(w - 110, 330); g.lineTo(110, 330); g.closePath(); g.fill();
        g.fillStyle = '#a63c2e'; g.fillRect(120, 330, 272, 28);
        g.fillStyle = '#c94a36'; g.fillRect(96, 420, 30, 100); g.fillRect(386, 420, 30, 100);
        g.fillStyle = '#25364d'; g.fillRect(210, 432, 92, 118);
        g.fillStyle = '#ffd23c'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.fillText('광화문', 256, 494);
        g.fillStyle = '#0d2b5e'; g.textAlign = 'left'; g.font = `900 54px ${FONT}`; g.fillText('경복궁', 30, 54);
        g.font = `900 30px ${FONT_EN}`; g.fillText('GYEONGBOKGUNG', 32, 96);
      } else if (kind === 'dokdo') {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2f8fe0'); sky.addColorStop(0.55, '#a9e6ff'); sky.addColorStop(1, '#e8fbff');
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1c7fd0'; g.fillRect(0, 380, w, h - 380);
        g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.ellipse(40 + i * 50, 470 + (i % 3) * 30, 22, 6, 0, 0, Math.PI * 2); g.fill(); }
        // 독도 동도·서도
        g.fillStyle = '#5a6a7e'; g.beginPath(); g.moveTo(150, 390); g.lineTo(190, 240); g.lineTo(240, 300); g.lineTo(280, 260); g.lineTo(310, 390); g.closePath(); g.fill();
        g.fillStyle = '#47576b'; g.beginPath(); g.moveTo(330, 390); g.lineTo(370, 300); g.lineTo(420, 340); g.lineTo(450, 390); g.closePath(); g.fill();
        g.fillStyle = '#62c95a'; g.beginPath(); g.ellipse(230, 244, 26, 9, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(346, 250, 22, 44); g.fillStyle = '#e8483c'; g.beginPath(); g.arc(357, 272, 11, Math.PI, 0); g.fill(); g.fillStyle = '#20408f'; g.beginPath(); g.arc(357, 272, 11, 0, Math.PI); g.fill();
        g.fillStyle = '#0d2b5e'; g.font = `900 56px ${FONT}`; g.textAlign = 'left'; g.fillText('독도', 30, 58);
        g.font = `900 30px ${FONT_EN}`; g.fillText('DOKDO · EAST SEA', 32, 100);
      } else {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#ffb46b'); sky.addColorStop(0.55, '#ffe0a3'); sky.addColorStop(1, '#8fd3ff');
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(370, 170, 62, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2d6fbe'; g.fillRect(0, 400, w, h - 400);
        g.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 8; i++) g.fillRect(20 + i * 64, 440 + (i % 2) * 34, 44, 6);
        // 한강 다리 + 도시 스카이라인
        g.fillStyle = '#31507f'; for (let i = 0; i < 12; i++) g.fillRect(12 + i * 42, 300 - (i * 37) % 130, 34, 110 + (i * 37) % 130);
        g.fillStyle = '#d7e6ff'; g.fillRect(0, 372, w, 14);
        for (let i = 0; i < 6; i++) { g.fillStyle = '#b9cde8'; g.fillRect(30 + i * 86, 352, 12, 24); }
        g.fillStyle = '#0d2b5e'; g.font = `900 54px ${FONT}`; g.textAlign = 'left'; g.fillText('서울 한강', 30, 54);
        g.font = `900 30px ${FONT_EN}`; g.fillText('HANGANG RIVER', 32, 96);
      }
      // 액자 안 여백 액자 테
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    });
  }
  function addPoster(kind, x, y, z, w, h, ry) {
    const g = new THREE.Group();
    g.add(B(w + 0.22, h + 0.22, 0.1, std('#3a2a1c', 0.5, 0.35), 0, 0, -0.04));
    g.add(B(w + 0.06, h + 0.06, 0.06, std('#f5f1e6', 0.7, 0.05), 0, 0, 0.0));
    g.add(PL(w, h, new THREE.MeshBasicMaterial({ map: posterTex(kind) }), 0, 0, 0.045, { noCast: true }));
    g.position.set(x, y, z); g.rotation.y = ry;
    root.add(g);
  }
  addPoster('namsan', -9.72, 3.25, -10.2, 2.5, 3.1, Math.PI / 2);
  // 한강 포스터는 벽걸이 전광판이 들어간 오른쪽 벽에서 왼쪽 벽 앞쪽(z=-14.6)으로 이동
  addPoster('hangang', -9.72, 3.25, -14.6, 2.5, 3.1, Math.PI / 2);

  // (f) 매다는 사인 (탑승구 1025 →)
  hangingSign(signTex(['탑승구 Gate 1025  →', '독도행 To Dokdo']), 0, 5.72, -7.2, 4.8, 0.84);

  // =========================================================================
  // 4. 구역 3 — 보안 검색대 (게이트 아치 + X-ray + 바구니 트레이) (z -17 ~ -28)
  // =========================================================================
  function makeSecurityArch(x, z, hw = 1.22) {
    const g = new THREE.Group();
    [-1, 1].forEach((s) => {
      g.add(B(0.28, 2.45, 0.62, matCounter, s * hw, 1.28, 0));
      g.add(B(0.05, 2.2, 0.46, std('#28364f', 0.4, 0.4), s * (hw - 0.16), 1.3, 0));
      g.add(B(0.62, 0.1, 0.86, matSteelDark, s * hw, 0.05, 0));
    });
    g.add(B(hw * 2 + 0.42, 0.44, 0.68, matCounter, 0, 2.72, 0));
    // 초록 LED 스트립
    g.add(B(hw * 2 + 0.06, 0.06, 0.05, basic('#35f08f'), 0, 2.5, 0.35, { noCast: true }));
    g.add(B(hw * 2 + 0.06, 0.06, 0.05, basic('#35f08f'), 0, 2.5, -0.35, { noCast: true }));
    // 상단 표시창
    g.add(B(0.86, 0.3, 0.05, matDark, 0, 2.72, 0.365));
    g.add(PL(0.78, 0.24, basic('#37f096'), 0, 2.72, 0.395, { noCast: true }));
    // 작은 표지판 (양면)
    const st = signTex(['보안검색 SECURITY', '통과 Pass Through'], { w: 512, h: 128 });
    g.add(PL(1.8, 0.44, new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide }), 0, 3.2, 0, { noCast: true }));
    g.add(CY(0.015, 0.015, 0.3, 5, matSteel, 0, 3.0, 0, { noCast: true }));
    g.position.set(x, 0, z);
    root.add(g);
    return g;
  }
  makeSecurityArch(-6.2, -21.0);
  // 2026-12-23 terminal2: 복도 한가운데 아치(x=0)는 3인칭 카메라와 아바타 사이를 가로질러(상단 크로스바·표시창·간판이 아바타 머리를 가림)
  //   좌우 검색대 아치 2대만 유지 — 가운데 불빛 화살표 통로(x=±1.35) 시야가 100% 열려 있습니다.
  makeSecurityArch(6.2, -21.0);

  // 바닥 노란/검정 안전 스트라이프 (아치 앞)
  const hazardTex = T(512, 96, (g, w, h) => {
    g.fillStyle = '#f5c22a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c2432';
    for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
  }, { repeat: [4, 1] });
  const hazard = M(new THREE.PlaneGeometry(6.2, 0.55), new THREE.MeshBasicMaterial({ map: hazardTex }), 0, 0.03, -20.1, { rx: -Math.PI / 2, noCast: true });
  root.add(hazard);

  // (b) X-ray 수하물 검색기 (오른쪽)
  const xray = new THREE.Group();
  xray.add(B(1.8, 1.8, 2.4, std('#59687d', 0.42, 0.4), 0, 0.95, 0));
  xray.add(B(1.86, 0.22, 2.46, std('#38455a', 0.4, 0.5), 0, 1.9, 0));
  // 터널 입구 (앞·뒤)
  xray.add(B(1.5, 0.95, 0.06, basic('#06090f'), 0, 1.02, 1.18, { noCast: true }));
  xray.add(B(1.5, 0.95, 0.06, basic('#06090f'), 0, 1.02, -1.18, { noCast: true }));
  // 납 커튼 (가느다란 스트립)
  for (let k = 0; k < 5; k++) xray.add(B(0.26, 0.9, 0.02, std('#1a2433', 0.7, 0.1), -0.56 + k * 0.28, 0.98, 1.24, { cast: false }));
  // 컨베이어 (터널을 관통해 양쪽으로)
  xray.add(B(1.3, 0.12, 5.2, std('#2b3648', 0.5, 0.4), 0, 0.62, 0));
  const xbelt = M(new THREE.PlaneGeometry(1.14, 5.2), matBelt, 0, 0.69, 0, { rx: -Math.PI / 2, noCast: true });
  xray.add(xbelt);
  xray.add(B(0.07, 0.14, 5.2, matSteel, 0.6, 0.72, 0)); xray.add(B(0.07, 0.14, 5.2, matSteel, -0.6, 0.72, 0));
  // 옆 모니터 (X-ray 스캔 화면)
  const xrayScanTex = T(384, 256, (g, w, h) => {
    g.fillStyle = '#041a26'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(70,200,255,0.12)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
    // 캐리어 실루엣(주황 투과) & 안의 물건(초록·파랑)
    g.fillStyle = 'rgba(255,150,60,0.75)'; rr(g, 70, 46, 170, 168, 18); g.fill();
    g.fillStyle = 'rgba(120,255,150,0.9)'; g.fillRect(96, 70, 60, 120); g.fillRect(168, 92, 56, 40);
    g.fillStyle = 'rgba(90,170,255,0.9)'; g.beginPath(); g.arc(220, 160, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9fe6ff'; g.font = `800 20px ${FONT_EN}`; g.textAlign = 'left'; g.fillText('X-RAY SCAN', 14, 22);
    g.strokeStyle = '#39c6ff'; g.lineWidth = 3; g.strokeRect(60, 38, 190, 186);
    g.fillStyle = '#7fe2ff'; g.font = `700 16px ${FONT_EN}`; g.fillText('OK · SAFE', 278, 120); g.fillText('BAG 1/3', 278, 146);
  });
  const xm = new THREE.Group();
  xm.add(CY(0.05, 0.05, 1.5, 8, matSteelDark, 0, 0.75, 0));
  xm.add(B(0.86, 0.6, 0.08, matDark, 0, 1.62, 0));
  xm.add(PL(0.78, 0.52, new THREE.MeshBasicMaterial({ map: xrayScanTex }), 0, 1.62, 0.045, { noCast: true }));
  xm.position.set(0.75, 0, 1.1); xm.rotation.y = 0.35; xray.add(xm);
  xray.position.set(5.5, 0, -24.4);
  root.add(xray);
  // X-ray 감시 모니터 옆으로 움직이는 수하물
  const xBags = [];
  for (let k = 0; k < 2; k++) {
    const bag = makeSuitcase(bagColors[(k + 1) % bagColors.length], 0.44, 0.56, 0.3);
    bag.position.set(0, 0.69 + 0.32, 2.4 - k * 1.5);
    xray.add(bag); xBags.push(bag);
  }

  // (c) 바구니 트레이 + 롤러 테이블 (왼쪽)
  function makeTray(color = '#4a6a9e') {
    const g = new THREE.Group();
    const m = std(color, 0.5, 0.05);
    g.add(B(0.64, 0.05, 0.46, m, 0, 0, 0));
    g.add(B(0.64, 0.1, 0.035, m, 0, 0.05, 0.22));
    g.add(B(0.64, 0.1, 0.035, m, 0, 0.05, -0.22));
    g.add(B(0.035, 0.1, 0.46, m, 0.32, 0.05, 0));
    g.add(B(0.035, 0.1, 0.46, m, -0.32, 0.05, 0));
    return g;
  }
  const trayTable = new THREE.Group();
  trayTable.add(B(2.2, 0.08, 1.0, matSteel, 0, 0.86, 0));
  [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]].forEach(([x, z]) => trayTable.add(CY(0.035, 0.035, 0.82, 8, matSteel, x, 0.41, z)));
  for (let k = 0; k < 6; k++) trayTable.add(CY(0.04, 0.04, 0.94, 8, matSteel, -0.9 + k * 0.36, 0.91, 0, { rx: Math.PI / 2, cast: false }));
  for (let k = 0; k < 6; k++) { const tr = makeTray(k % 2 ? '#48648f' : '#3d5a86'); tr.position.set(-0.62, 0.95 + k * 0.1, 0.1); tr.rotation.y = (k % 2 ? 0.08 : -0.05); trayTable.add(tr); }
  for (let k = 0; k < 3; k++) { const tr = makeTray('#5a78a6'); tr.position.set(0.42, 0.93, -0.22 + k * 0.26); trayTable.add(tr); }
  trayTable.position.set(-6.3, 0, -23.9);
  root.add(trayTable);

  // (d) 보안 요원 데스크 (왼쪽 뒤)
  const secDesk = new THREE.Group();
  secDesk.add(B(1.6, 1.0, 0.8, matCounter, 0, 0.5, 0));
  secDesk.add(B(1.7, 0.06, 0.9, matGraniteTop, 0, 1.03, 0));
  secDesk.add(B(0.62, 0.42, 0.06, matDark, -0.3, 1.34, -0.16));
  secDesk.add(PL(0.56, 0.36, basic('#1f5fd0'), -0.3, 1.34, -0.12, { noCast: true }));
  secDesk.add(B(0.3, 0.04, 0.42, matSteelDark, -0.3, 1.09, 0.12));
  secDesk.position.set(-7.7, 0, -26.3);
  root.add(secDesk);

  // (e) 매다는 사인
  hangingSign(signTex(['보안검색 SECURITY CHECK  →', '가방·소지품을 검색대에 올려 주세요']), 0, 5.72, -18.4, 5.6, 0.86);
  // 옆벽 사인
  addPoster('dokdo', 9.72, 3.3, -24.5, 2.5, 3.1, -Math.PI / 2);

  // =========================================================================
  // 5. 구역 4 — 안내 데스크 · 면세점 · 편의점 · 캐리어 · 벤치 (z -28 ~ -39)
  // =========================================================================
  // (a) 안내 데스크 (왼쪽 앞)
  const infoDesk = new THREE.Group();
  infoDesk.add(B(0.95, 1.05, 3.0, matCounter, 0, 0.525, 0));
  infoDesk.add(B(1.15, 0.06, 3.2, matGraniteTop, 0, 1.08, 0));
  infoDesk.add(B(0.03, 0.14, 3.0, matBlue, 0.49, 0.82, 0));
  infoDesk.add(B(0.5, 0.36, 0.6, matDark, 0.05, 1.38, -0.7));
  infoDesk.add(PL(0.54, 0.3, basic('#2f7df6'), 0.32, 1.38, -0.7, { ry: Math.PI / 2, noCast: true }));
  infoDesk.add(B(0.28, 0.03, 0.4, matSteelDark, 0.3, 1.09, 0.1));
  // 브로슈어 진열대
  for (let k = 0; k < 4; k++) infoDesk.add(B(0.16, 0.26, 0.03, std(['#ff8a3c', '#4f9dff', '#23b26d', '#e8483c'][k], 0.6, 0.05), 0.28, 1.22, 0.5 + k * 0.12, { rz: -0.25 }));
  infoDesk.position.set(-6.9, 0, -31.0);
  root.add(infoDesk);
  // 큰 'i' 안내 사인 (기둥 + 원형 간판)
  const infoSignTex = T(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1653b8'; g.beginPath(); g.arc(w / 2, h / 2, 118, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 108, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 160px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('i', w / 2, h / 2 + 8);
  });
  const infoPole = new THREE.Group();
  infoPole.add(CY(0.07, 0.09, 3.4, 10, matSteel, 0, 1.7, 0));
  const iDisc = CY(0.72, 0.72, 0.1, 28, matBlue, 0, 3.8, 0, { rx: Math.PI / 2 });
  infoPole.add(iDisc);
  infoPole.add(PL(1.38, 1.38, new THREE.MeshBasicMaterial({ map: infoSignTex, transparent: true }), 0, 3.8, 0.06, { noCast: true }));
  const infoLabelTex = T(512, 128, (g, w, h) => {
    g.fillStyle = '#0d3f8c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fd0ff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#ffffff'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('안내 INFORMATION', w / 2, h / 2 + 2);
  });
  infoPole.add(PL(2.5, 0.62, new THREE.MeshBasicMaterial({ map: infoLabelTex, side: THREE.DoubleSide }), 0, 2.75, 0, { noCast: true }));
  infoPole.position.set(-8.6, 0, -31.0); root.add(infoPole);

  // (b) 면세점 진열장 4칸 (오른쪽 벽)
  const DF_BAYS = [-30.4, -31.6, -32.8, -34.0];
  const matGlassCase = new THREE.MeshStandardMaterial({ color: '#d6efff', transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.15, envMapIntensity: 1.6, depthWrite: false });
  DF_BAYS.forEach((z, bi) => {
    const g = new THREE.Group();
    g.add(B(0.95, 0.82, 1.08, matCounter, 0, 0.41, 0));
    g.add(B(0.99, 0.07, 1.12, matGraniteTop, 0, 0.85, 0));
    g.add(B(0.86, 0.98, 1.02, matGlassCase, 0, 1.4, 0, { noCast: true }));
    // 유리 진열장 프레임
    [[-0.44, 0.52], [0.44, 0.52], [-0.44, -0.52], [0.44, -0.52]].forEach(([x, zz]) => g.add(B(0.045, 1.0, 0.045, matSteel, x, 1.4, zz, { cast: false })));
    g.add(B(0.9, 0.04, 1.04, matSteel, 0, 1.9, 0, { cast: false }));
    // 내부 발광 선반
    g.add(B(0.8, 0.04, 0.96, basic('#fff1cf'), 0, 1.06, 0, { noCast: true }));
    // 상품들 (향수·화장품·기념품)
    const cols = ['#ff5fa2', '#ffd23c', '#5fe0ff', '#ff8a3c', '#b48cff', '#ffffff', '#35e08a'];
    for (let k = 0; k < 6; k++) {
      const px = -0.3 + (k % 3) * 0.3, pz = -0.26 + Math.floor(k / 3) * 0.5;
      if (k % 3 === 0) { g.add(CY(0.07, 0.09, 0.22, 10, std(cols[(k + bi) % cols.length], 0.25, 0.3), px, 1.19, pz, { cast: false })); g.add(SP(0.055, std('#ffffff', 0.2, 0.5), px, 1.32, pz, { cast: false })); }
      else if (k % 3 === 1) { g.add(B(0.16, 0.2, 0.12, std(cols[(k + bi) % cols.length], 0.35, 0.25), px, 1.18, pz, { cast: false })); }
      else { g.add(CY(0.045, 0.045, 0.16, 8, std(cols[(k + 2 + bi) % cols.length], 0.3, 0.3), px, 1.16, pz, { cast: false })); }
    }
    // 상단 조명 스트립
    g.add(B(0.9, 0.05, 0.08, basic('#ffe9b8'), 0, 1.93, 0.46, { noCast: true }));
    g.position.set(8.72, 0, z);
    root.add(g);
  });
  const dutySignTex = T(768, 192, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#111c3d'); gr.addColorStop(0.5, '#1d3566'); gr.addColorStop(1, '#111c3d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e7c56a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffe6a0'; g.font = `900 80px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('면세점 DUTY FREE', w / 2, h / 2 + 4);
  });
  root.add(PL(5.2, 1.3, new THREE.MeshBasicMaterial({ map: dutySignTex }), 9.7, 3.5, -32.2, { ry: -Math.PI / 2, noCast: true }));

  // (c) 공항 편의점 (왼쪽 뒤)
  const convBackTex = T(768, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(1, '#ffe6b6');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 매장 안 진열대 배경 그림
    for (let r = 0; r < 3; r++) {
      g.fillStyle = '#d9b98a'; g.fillRect(36, 130 + r * 108, w - 72, 12);
      for (let k = 0; k < 16; k++) {
        g.fillStyle = ['#ff7a59', '#4f9dff', '#35c07a', '#ffd23c', '#b07cff', '#ff5fa2'][(k + r) % 6];
        g.fillRect(44 + k * 43, 130 + r * 108 - 62 - (k % 3) * 8, 32, 62 + (k % 3) * 8);
      }
    }
    g.fillStyle = '#e8483c'; g.fillRect(0, 0, w, 74);
    g.fillStyle = '#ffffff'; g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('공항 편의점 AIRPORT MART', w / 2, 38);
    g.fillStyle = '#1b5fd6'; g.fillRect(0, h - 52, w, 52); g.fillStyle = '#ffffff'; g.font = `800 26px ${FONT}`; g.fillText('OPEN 24 HOURS · 영업 중', w / 2, h - 26);
  });
  const conv = new THREE.Group();
  conv.add(PL(4.8, 3.3, new THREE.MeshBasicMaterial({ map: convBackTex }), 0, 1.75, -0.34, { noCast: true }));
  // 실제 진열대 (앞쪽)
  conv.add(B(0.72, 2.15, 4.5, std('#e9e3d4', 0.6, 0.05), 0, 1.075, 0));
  for (let r = 0; r < 4; r++) {
    conv.add(B(0.06, 0.05, 4.3, std('#cdbfa4', 0.6, 0.05), 0.38, 0.42 + r * 0.46, 0, { cast: false }));
    for (let k = 0; k < 12; k++) {
      const col = ['#ff7a59', '#4f9dff', '#35c07a', '#ffd23c', '#b07cff', '#ff5fa2', '#ff9f1c'][(k + r * 2) % 7];
      conv.add(B(0.16, 0.3 + (k % 3) * 0.05, 0.26, std(col, 0.55, 0.05), 0.54, 0.6 + r * 0.46 + (k % 3) * 0.02, -1.85 + k * 0.33, { cast: false }));
    }
  }
  const convSignTex = signTex(['편의점 CONVENIENCE STORE', '공항 편의점 AIRPORT MART'], { w: 768, h: 160 });
  conv.add(PL(4.4, 0.92, new THREE.MeshBasicMaterial({ map: convSignTex }), 0.5, 2.65, 0.0, { ry: Math.PI / 2, noCast: true }));
  conv.add(B(0.1, 1.05, 4.5, std('#e8483c', 0.5, 0.1), 0.5, 2.65, 0, { noCast: true })).visible = false;
  // 계산대
  conv.add(B(0.9, 1.02, 1.2, matCounter, 0.6, 0.51, 2.85));
  conv.add(B(1.0, 0.06, 1.3, matGraniteTop, 0.6, 1.05, 2.85));
  conv.add(B(0.5, 0.4, 0.06, matDark, 0.6, 1.35, 2.5));
  conv.add(PL(0.44, 0.34, basic('#35c07a'), 0.6, 1.35, 2.545, { noCast: true }));
  conv.position.set(-8.95, 0, -36.3); conv.rotation.y = Math.PI / 2;
  // 로컬 축: conv 안쪽 -0.34가 벽 쪽이 되도록 x=-8.95(벽 -9.95)에서 왼쪽 벽면을 향하게 ry=-PI/2
  conv.rotation.y = -Math.PI / 2;
  root.add(conv);
  // 편의점 정면 간판(벽면 상단)
  root.add(PL(4.8, 0.98, new THREE.MeshBasicMaterial({ map: convSignTex }), -9.74, 3.05, -36.3, { ry: Math.PI / 2, noCast: true }));

  // (d) 여행 캐리어 진열 + 카트 + 벤치 (오른쪽 뒤)
  const carrier = new THREE.Group();
  carrier.add(B(2.6, 0.16, 1.7, std('#dfe6f0', 0.45, 0.15), 0, 0.08, 0));
  const carSpecs = [[-0.8, 0.42, '#e8554d', 0.1], [-0.2, 0.5, '#2f7df6', -0.1], [0.5, 0.4, '#f5a524', 0.14], [1.0, 0.48, '#23b26d', -0.06], [0.1, 0.52, '#8b5cf6', 0.05]];
  carSpecs.forEach(([x, hgt, col, rot], k) => {
    const bag = makeSuitcase(col, 0.5, hgt + 0.2, 0.32);
    bag.position.set(x, 0.16 + (hgt + 0.2) / 2, k === 4 ? 0.35 : -0.2 + (k % 2) * 0.42); bag.rotation.y = rot;
    // 두 번째 줄은 위에 하나 더
    carrier.add(bag);
    if (k === 0) { const bag2 = makeSuitcase('#ec4f96', 0.42, 0.52, 0.28); bag2.position.set(x, 0.16 + hgt + 0.2 + 0.28, 0.0); bag2.rotation.y = 0.3; carrier.add(bag2); }
  });
  carrier.position.set(6.4, 0, -37.2);
  root.add(carrier);
  makeCart(3.9, -36.9, 0.4, ['#8b5cf6', '#23b26d']);

  // 벤치 (오른쪽 앞 — 면세점 앞)
  const b4 = airportSeats(3); b4.position.set(6.0, 0, -29.1); b4.rotation.y = -Math.PI / 2; root.add(b4);

  // (e) 관광 포스터 액자 (벽면)
  addPoster('namsan', -9.72, 3.4, -29.4, 1.8, 2.2, Math.PI / 2);
  addPoster('palace', -9.72, 3.4, -33.2, 1.8, 2.2, Math.PI / 2);
  addPoster('dokdo', 9.72, 3.2, -37.2, 2.6, 3.2, -Math.PI / 2);

  // (f) 항공편 안내 모니터 기둥 (왼쪽 중앙쯤? 오른쪽 안쪽)
  const gateMonTex = T(384, 320, (g, w, h) => {
    g.fillStyle = '#06203f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0e4a8f'; g.fillRect(0, 0, w, 52); g.fillStyle = '#ffffff'; g.font = `900 28px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('탑승 안내 BOARDING', 14, 27);
    g.fillStyle = '#bfe6ff'; g.font = `700 20px ${FONT}`; g.fillText('탑승구 GATE 1025', 14, 84);
    g.fillStyle = '#ffe066'; g.font = `900 60px ${FONT_EN}`; g.fillText('1025', 14, 140);
    g.fillStyle = '#ffffff'; g.font = `800 24px ${FONT}`; g.fillText('ICN → 독도 DOKDO', 14, 194);
    g.fillStyle = '#57f0a0'; g.font = `900 30px ${FONT}`; g.fillText('탑승중 BOARDING', 14, 244);
    g.fillStyle = '#9fd0ff'; g.font = `700 20px ${FONT}`; g.fillText('KE 1027 · 12:00', 14, 288);
  });
  const flightPole = new THREE.Group();
  flightPole.add(CY(0.06, 0.07, 2.0, 8, matSteelDark, 0, 1.0, 0));
  flightPole.add(B(0.8, 0.72, 0.1, matDark, 0, 2.1, 0));
  flightPole.add(PL(0.72, 0.64, new THREE.MeshBasicMaterial({ map: gateMonTex }), 0, 2.1, 0.055, { noCast: true }));
  flightPole.position.set(3.6, 0, -29.6); flightPole.rotation.y = -0.25;
  root.add(flightPole);

  // (g) 매다는 사인
  hangingSign(signTex(['안내 Information · 면세점 Duty Free · 편의점 Convenience'], { w: 1280, h: 176 }), 0, 5.72, -28.9, 6.6, 0.82);

  // =========================================================================
  // 6. 구역 5 — 탑승구 Gate 1025 · 독도행 (z -39 ~ -50)
  // =========================================================================
  // (a) 탑승구 카운터 (오른쪽)
  const gateCounter = new THREE.Group();
  gateCounter.add(B(1.0, 1.05, 2.9, matCounter, 0, 0.525, 0));
  gateCounter.add(B(1.2, 0.06, 3.1, matGraniteTop, 0, 1.08, 0));
  gateCounter.add(B(0.03, 0.15, 2.9, std('#e8483c', 0.5, 0.1), -0.49, 0.84, 0));
  gateCounter.add(B(0.48, 0.36, 0.62, matDark, 0.02, 1.38, 0.7));
  gateCounter.add(PL(0.56, 0.3, new THREE.MeshBasicMaterial({ map: gateMonTex }), -0.24, 1.38, 0.7, { ry: -Math.PI / 2, noCast: true }));
  // 탑승권 스캐너
  gateCounter.add(B(0.34, 0.1, 0.4, matSteelDark, -0.4, 1.13, -0.5));
  gateCounter.add(B(0.2, 0.03, 0.16, basic('#38f096'), -0.4, 1.19, -0.5, { noCast: true }));
  gateCounter.position.set(7.25, 0, -42.1);
  root.add(gateCounter);
  const gateSignTex = T(896, 192, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#8c1f1f'); gr.addColorStop(0.5, '#d83a2e'); gr.addColorStop(1, '#8c1f1f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffe066'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff'; g.font = `900 72px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('탑승구 Gate 1025 · 독도행', w / 2, h / 2 - 6);
    g.fillStyle = '#ffe066'; g.font = `800 32px ${FONT_EN}`; g.fillText('GATE 1025 · TO DOKDO', w / 2, h - 30);
  });
  root.add(PL(6.2, 1.35, new THREE.MeshBasicMaterial({ map: gateSignTex }), 9.7, 4.35, -42.1, { ry: -Math.PI / 2, noCast: true }));
  root.add(PL(6.0, 1.3, new THREE.MeshBasicMaterial({ map: gateSignTex }), 9.72, 4.35, -42.1, { ry: -Math.PI / 2, noCast: true }));

  // (b) 탑승구 대기 좌석 (왼쪽 2줄 + 오른쪽 뒤 1줄)
  const gs1 = airportSeats(4); gs1.position.set(-6.4, 0, -41.3); gs1.rotation.y = Math.PI / 2; root.add(gs1);
  const gs2 = airportSeats(4); gs2.position.set(-6.4, 0, -44.1); gs2.rotation.y = Math.PI / 2; root.add(gs2);
  const gs3 = airportSeats(4); gs3.position.set(6.4, 0, -46.6); gs3.rotation.y = -Math.PI / 2; root.add(gs3);

  // (c) 왼쪽 벽 공항 창문 (활주로 뷰 — 밝은 주광이 들어오는 느낌)
  const windowTex = T(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3f9df0'); sky.addColorStop(0.6, '#bfe7ff'); sky.addColorStop(1, '#f2fbff');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // 구름
    g.fillStyle = 'rgba(255,255,255,0.9)';
    [[180, 120, 90, 34], [260, 148, 70, 26], [760, 90, 110, 36], [840, 120, 64, 24]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); });
    // 활주로 & 잔디
    g.fillStyle = '#8fd07a'; g.fillRect(0, 330, w, h - 330);
    g.fillStyle = '#5f6f82'; g.beginPath(); g.moveTo(0, 350); g.lineTo(w, 330); g.lineTo(w, 392); g.lineTo(0, 420); g.closePath(); g.fill();
    g.strokeStyle = '#ffe066'; g.lineWidth = 6; g.setLineDash([44, 36]); g.beginPath(); g.moveTo(0, 386); g.lineTo(w, 360); g.stroke(); g.setLineDash([]);
    // 관제탑
    g.fillStyle = '#d8e2ef'; g.fillRect(900, 196, 34, 140); g.fillStyle = '#9fb4cf'; g.fillRect(884, 168, 66, 34); g.fillStyle = '#28527a'; g.fillRect(892, 176, 50, 18);
    // 활주로 위 여객기
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(360, 352); g.lineTo(520, 330); g.lineTo(560, 336); g.lineTo(540, 354); g.lineTo(370, 372); g.closePath(); g.fill();
    g.fillStyle = '#1b5fd6'; g.beginPath(); g.moveTo(420, 352); g.lineTo(392, 314); g.lineTo(420, 316); g.lineTo(468, 350); g.closePath(); g.fill();
    g.fillStyle = '#e8483c'; g.beginPath(); g.moveTo(510, 336); g.lineTo(538, 306); g.lineTo(546, 320); g.lineTo(528, 340); g.closePath(); g.fill();
    // 유리 반사
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(220, 0); g.lineTo(120, h); g.lineTo(-40, h); g.fill();
    g.beginPath(); g.moveTo(520, 0); g.lineTo(580, 0); g.lineTo(420, h); g.lineTo(360, h); g.fill();
  });
  const windowGroup = new THREE.Group();
  windowGroup.add(PL(6.6, 3.3, new THREE.MeshBasicMaterial({ map: windowTex }), 0.06, 0, 0, { ry: Math.PI / 2, noCast: true }));
  // 창틀 (수직·수평 멀리언)
  [-3.32, -1.65, 0, 1.65, 3.32].forEach((z) => windowGroup.add(B(0.16, 3.5, 0.1, matSteelDark, 0.12, 0, z)));
  [-1.66, 0, 1.66].forEach((y) => windowGroup.add(B(0.16, 0.1, 6.7, matSteelDark, 0.12, y, 0)));
  windowGroup.position.set(-9.86, 3.0, -46.6);
  root.add(windowGroup);

  // (d) 독도는 한글땅 배너 (벽면)
  const bannerTex = T(384, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d3f8c'); gr.addColorStop(0.55, '#1275c8'); gr.addColorStop(1, '#0e8f7a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffe066'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 56px ${FONT}`; g.fillText('독도는', w / 2, 110);
    g.fillStyle = '#ffe066'; g.font = `900 72px ${FONT}`; g.fillText('한글땅', w / 2, 196);
    // 독도 + 파도 그림
    g.fillStyle = '#7fd3ff'; g.fillRect(40, 360, w - 80, 70);
    g.fillStyle = '#4e5f74'; g.beginPath(); g.moveTo(120, 360); g.lineTo(156, 250); g.lineTo(196, 300); g.lineTo(226, 270); g.lineTo(252, 360); g.closePath(); g.fill();
    g.fillStyle = '#3f4f63'; g.beginPath(); g.moveTo(262, 360); g.lineTo(292, 296); g.lineTo(330, 330); g.lineTo(346, 360); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.font = `800 26px ${FONT_EN}`; g.fillText('ICN → DOKDO', w / 2, 462);
  });
  root.add(PL(1.9, 2.6, new THREE.MeshBasicMaterial({ map: bannerTex }), 9.72, 3.4, -48.6, { ry: -Math.PI / 2, noCast: true }));
  root.add(PL(1.9, 2.6, new THREE.MeshBasicMaterial({ map: bannerTex }), -9.72, 3.7, -40.0, { ry: Math.PI / 2, noCast: true }));

  // (e) 탑승 안내 기둥 화면 (왼쪽 앞)
  const boardPole = new THREE.Group();
  boardPole.add(CY(0.06, 0.07, 2.0, 8, matSteelDark, 0, 1.0, 0));
  boardPole.add(B(0.86, 0.76, 0.1, matDark, 0, 2.12, 0));
  boardPole.add(PL(0.78, 0.68, new THREE.MeshBasicMaterial({ map: gateMonTex }), 0, 2.12, 0.055, { noCast: true }));
  boardPole.position.set(-8.6, 0, -40.0); boardPole.rotation.y = 0.2;
  root.add(boardPole);

  // (f) 매다는 큰 사인 + 바닥 GATE 1025 엠블럼
  hangingSign(signTex(['탑승구 Gate 1025 · 독도행 DOKDO', '↓ 문 5를 열고 포털로 이동하세요!']), 0, 5.72, -40.3, 6.4, 0.9);
  const gateDecalTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#c8302a'; g.beginPath(); g.arc(cx, cy, 220, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe066'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, 196, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 40px ${FONT}`; g.fillText('탑승구 GATE', cx, cy - 72);
    g.font = `900 128px ${FONT_EN}`; g.fillText('1025', cx, cy + 16);
    g.font = `900 44px ${FONT}`; g.fillStyle = '#ffe066'; g.fillText('독도행 DOKDO', cx, cy + 118);
  });
  const gateDecal = M(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: gateDecalTex, transparent: true, opacity: 0.9, depthWrite: false }), 0.0, 0.03, -43.8, { rx: -Math.PI / 2, noCast: true });
  gateDecal.renderOrder = 1; root.add(gateDecal);

  // =========================================================================
  // 7. 포털 방 — '남산타워 실내관으로 이동!' 포털 (z -50 ~ -56.6)
  // =========================================================================
  const portal = new THREE.Group();
  // 뒤 벽 배경 (남산과 N서울타워 실루엣 + 밤하늘)
  const portalBackTex = T(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#070d24'); sky.addColorStop(0.55, '#122a5e'); sky.addColorStop(1, '#1e3f86');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.6, Math.random() * 1.8 + 0.4, 0, Math.PI * 2); g.fill(); }
    // 남산 능선
    g.fillStyle = '#0f2a4a'; g.beginPath(); g.moveTo(0, 430); g.quadraticCurveTo(w * 0.3, 300, w * 0.5, 340); g.quadraticCurveTo(w * 0.72, 300, w, 430); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    // N서울타워
    g.fillStyle = '#e8f0ff'; g.fillRect(w / 2 - 12, 100, 24, 236);
    g.fillStyle = '#c9dcff'; g.fillRect(w / 2 - 52, 140, 104, 28); g.fillRect(w / 2 - 38, 186, 76, 20);
    g.fillStyle = '#ff5f6d'; g.fillRect(w / 2 - 5, 56, 10, 46);
    g.fillStyle = '#ffe066'; g.beginPath(); g.arc(w / 2, 52, 8, 0, Math.PI * 2); g.fill();
    // 도시 불빛
    for (let i = 0; i < 42; i++) { const x = 20 + i * 24, hh = 26 + (i * 37) % 60; g.fillStyle = '#0a1c3a'; g.fillRect(x, h - hh, 20, hh); g.fillStyle = 'rgba(255,220,120,0.85)'; for (let k = 0; k < 4; k++) g.fillRect(x + 3 + (k % 2) * 9, h - hh + 6 + k * 12, 5, 6); }
    g.fillStyle = '#ffffff'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('남산타워 실내관', w / 2, 40);
    g.fillStyle = '#9fd0ff'; g.font = `800 26px ${FONT_EN}`; g.fillText('NAMSAN TOWER INDOOR HALL', w / 2, 84);
  });
  root.add(PL(19.6, 6.2, new THREE.MeshBasicMaterial({ map: portalBackTex }), 0, 3.2, BACK_Z + 0.21, { noCast: true }));

  // 포털 링 + 소용돌이
  const swirlTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    for (let i = 0; i < 90; i++) {
      const a0 = i * 0.16, r0 = 6 + i * 2.7;
      g.strokeStyle = `hsla(${(170 + i * 2.2) % 360},100%,${60 + (i % 5) * 5}%,${0.65 - i * 0.005})`;
      g.lineWidth = 10 - i * 0.07;
      g.beginPath();
      for (let k = 0; k <= 24; k++) {
        const ang = a0 + k * 0.16; const r = r0 + k * 3.4;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 240);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(90,230,255,0.55)'); gr.addColorStop(1, 'rgba(40,120,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 246, 0, Math.PI * 2); g.fill();
  });
  const ringMatP = new THREE.MeshStandardMaterial({ color: '#0b2f5c', emissive: '#36e2ff', emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.5 });
  const portalRing = M(new THREE.TorusGeometry(2.35, 0.17, 14, 64), ringMatP, 0, 3.0, -55.35);
  portal.add(portalRing);
  const portalRing2 = M(new THREE.TorusGeometry(2.62, 0.06, 10, 64), basic('#bfefff'), 0, 3.0, -55.35, { noCast: true });
  portal.add(portalRing2);
  const swirlMat = new THREE.MeshBasicMaterial({ map: swirlTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const portalSwirl = M(new THREE.CircleGeometry(2.25, 64), swirlMat, 0, 3.0, -55.5, { noCast: true });
  portal.add(portalSwirl);
  // 포털 발판 (바닥 원형 빛무리)
  const padTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.save(); g.shadowColor = '#1f9bff'; g.shadowBlur = 20;
    g.strokeStyle = '#0d86ff'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 216, 0, Math.PI * 2); g.stroke();
    g.setLineDash([26, 18]); g.lineWidth = 9; g.strokeStyle = '#1b5fd6'; g.beginPath(); g.arc(cx, cy, 168, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.lineWidth = 6; g.strokeStyle = '#3aa4ff'; g.beginPath(); g.arc(cx, cy, 96, 0, Math.PI * 2); g.stroke();
    g.restore();
  });
  const padMat = new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.3, depthWrite: false });
  const portalPad = M(new THREE.PlaneGeometry(5.6, 5.6), padMat, 0, 0.045, -54.2, { rx: -Math.PI / 2, noCast: true });
  portalPad.renderOrder = 5; portal.add(portalPad);
  // 포털 기둥 2개
  [-3.2, 3.2].forEach((x) => {
    portal.add(B(0.46, 4.4, 0.46, matSteelDark, x, 2.2, -55.35));
    portal.add(B(0.1, 4.0, 0.1, basic('#3fd8ff'), x, 2.2, -55.11, { noCast: true }));
  });
  // 포털 위 라벨 스프라이트
  const portalLabelText = String(t('🌀 남산타워 실내관으로 이동!')).replace(/^🌀\s*/, '');
  const portalLabel = makeLabelSprite(portalLabelText, { bg: '#0b2a5e', color: '#ffffff', border: '#4fe8ff', fontSize: 56, scale: 0.95, cap: { maxH: 0.13, maxW: 0.64 } });
  portalLabel.position.set(0, 5.5, -54.2);
  portalLabel.visible = false;
  portal.add(portalLabel);
  // 포털 라이트
  const portalLight = new THREE.PointLight(0x49dcff, 0.5, 20, 2); portalLight.position.set(0, 3.3, -53.6); portalLight.visible = false; portal.add(portalLight);
  root.add(portal);
  portal.traverse((o) => { o.userData.termPortal = true; });

  // =========================================================================
  // 8. 실내 포인트 조명 (따뜻한 천장 조명 + 포털 청록불빛)
  // =========================================================================
  // 성능: 실내 조명은 hemi + ambient + directional(그림자 끔)이 전체를 밝히고,
  //       플레이어를 따라다니는 포인트 조명 1개만 가까운 곳에 입체감을 더합니다. (포털 불빛은 활성화될 때만)
  const playerLight = new THREE.PointLight(0xfff1d8, 42, 22, 2); playerLight.position.set(0, 5.4, 2.0); root.add(playerLight);
        
  // =========================================================================
  // 9. 반사용 환경맵 (등천장·따뜻한 조명·어두운 바닥을 담은 등장방형 캔버스)
  // =========================================================================
  const envCanvas = document.createElement('canvas'); envCanvas.width = 512; envCanvas.height = 256;
  const eg = envCanvas.getContext('2d');
  const egr = eg.createLinearGradient(0, 0, 0, 256);
  egr.addColorStop(0, '#ffffff'); egr.addColorStop(0.32, '#fff4dc'); egr.addColorStop(0.5, '#cfd9e8'); egr.addColorStop(0.52, '#8d9db6'); egr.addColorStop(1, '#3a4457');
  eg.fillStyle = egr; eg.fillRect(0, 0, 512, 256);
  // 천장 매입등 밝은 점들
  eg.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i++) { eg.beginPath(); eg.ellipse(32 + i * 64, 28, 26, 10, 0, 0, Math.PI * 2); eg.fill(); }
  eg.fillStyle = 'rgba(90,230,255,0.65)'; eg.fillRect(0, 118, 512, 10);
  const envMap = new THREE.CanvasTexture(envCanvas);
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  envMap.colorSpace = THREE.SRGBColorSpace;
  textures.push(envMap);

  // =========================================================================
  // 10. 충돌체 (원 r / 박스 hw·hd) + 경계
  // =========================================================================
  const colliders = [];
  const boxCol = (x, z, hw, hd) => colliders.push({ x, z, hw, hd });
  // 문 잠금 충돌체 (열리면 통과) + 칸막이 벽 좌우
  for (let i = 0; i < DOOR_Z.length; i++) {
    colliders.push({ x: 0, z: DOOR_Z[i], hw: H.doorHalfW + 0.05, hd: 0.32, doorIdx: i });
    boxCol(-sideCX, DOOR_Z[i], sideW / 2, 0.35);
    boxCol(sideCX, DOOR_Z[i], sideW / 2, 0.35);
  }
  // 구역 1
  boxCol(-7.2, 0.5, 0.9, 4.5);       // 체크인 카운터 3개
  boxCol(7.85, 2.1, 0.55, 3.1);      // 셀프 체크인 키오스크
  boxCol(5.1, 3.3, 0.85, 1.3);       // 카트 + 캐리어
  // 구역 2 (전광판을 오른쪽 벽면으로 옮겨 기둥 충돌체 없음)
  [[-6.6, -9.2], [-6.6, -14.6], [6.6, -9.2], [6.6, -14.6]].forEach(([x, z]) => boxCol(x, z, 0.52, 1.5));
  boxCol(4.7, -15.2, 0.5, 0.35);     // 안내 토템
  // 구역 3
  boxCol(5.5, -24.4, 1.15, 1.75);    // X-ray 검색기
  boxCol(-6.3, -23.9, 1.25, 0.75);   // 트레이 테이블
  boxCol(-7.7, -26.3, 0.95, 0.6);    // 보안 데스크
  // 구역 4
  boxCol(-6.9, -31.0, 0.8, 1.8);     // 안내 데스크
  boxCol(-8.7, -31.0, 0.3, 0.3);     // 안내 'i' 기둥
  boxCol(8.75, -32.2, 0.8, 2.6);     // 면세점 진열장
  boxCol(-8.95, -36.3, 0.85, 2.6);   // 편의점 진열대 + 계산대
  boxCol(6.4, -37.2, 1.45, 1.05);    // 캐리어 진열
  boxCol(3.9, -36.9, 0.8, 0.9);      // 편의점 앞 카트
  boxCol(6.0, -29.1, 0.55, 1.3);     // 벤치(오른쪽 앞)
  colliders.push({ x: 3.6, z: -29.6, r: 0.42 }); // 항공편 안내 기둥
  // 구역 5
  boxCol(7.25, -42.1, 0.85, 1.75);   // 탑승구 카운터
  boxCol(-6.4, -41.3, 0.55, 1.55);   // 대기 좌석 1
  boxCol(-6.4, -44.1, 0.55, 1.55);   // 대기 좌석 2
  boxCol(6.4, -46.6, 0.55, 1.55);    // 대기 좌석 3
  colliders.push({ x: -8.6, z: -40.0, r: 0.4 }); // 탑승 안내 기둥
  // 포털 기둥
  colliders.push({ x: -3.2, z: -55.35, r: 0.42 }, { x: 3.2, z: -55.35, r: 0.42 });

  const bounds = { minX: -9.2, maxX: 9.2, minZ: -54.7, maxZ: 4.8 };
  const spawn = { x: 0, z: 3.6, ry: Math.PI };

  // =========================================================================
  // 11. 업데이트 (움직이는 벨트·캐리어·전광판·화살표·문 열림·포털)
  // =========================================================================
  let fidsAcc = 0;
  let portalActive = false;
  const ringPulseMats = [];

  function update(dt, time) {
    // 수하물 컨베이어 벨트 흐름
    matBelt.map.offset.y -= dt * 0.5;
    beltBags.forEach((bag, i) => {
      bag.position.z -= dt * 0.62;
      if (bag.position.z < -5.15) bag.position.z = 5.4 + (i % 2) * 0.6;
    });
    // X-ray 벨트의 캐리어
    xBags.forEach((bag) => {
      bag.position.z -= dt * 0.42;
      if (bag.position.z < -1.2) bag.position.z = 2.5;
    });
    // 매달린 비행기 살랑살랑
    plane.position.y = 5.5 + Math.sin(time * 0.9) * 0.07;
    plane.rotation.z = Math.sin(time * 0.7) * 0.05;

    // FIDS 전광판 갱신 (약 8fps)
    fidsAcc += dt;
    if (fidsAcc > 0.12) { fidsAcc = 0; drawFids(time); }

    // 문: 슬라이딩 열림 + 상태등/링/화살표/비콘
    const activeIdx = doors.findIndex((d) => !d.unlocked);
    const activeSeg = activeIdx < 0 ? doors.length : activeIdx;
    doors.forEach((d, i) => {
      if (d.unlocked && d.openT < 1) {
        d._el += dt;
        const k = Math.min(1, d._el / 1.15);
        d.openT = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        d.leafL.position.x = -(d.baseX + d.openT * (d.baseX + 0.02));
        d.leafR.position.x = (d.baseX + d.openT * (d.baseX + 0.02));
        // 부드러운 슬라이드: 지나가는 동안 살짝 위로 들림
        d.leafL.position.y = 2.04 + Math.sin(Math.min(1, k) * Math.PI) * 0.03;
        d.leafR.position.y = 2.04 + Math.sin(Math.min(1, k) * Math.PI) * 0.03;
      }
      if (i === activeIdx) {
        // 현재 문: 목표 링 펄스 + 깜빡이는 화살표
        d.ring.visible = !d.unlocked;
        const p = 1 + 0.06 * Math.sin(time * 4);
        d.ring.scale.set(p, p, 1);
        d.ring.rotation.z = time * 0.8;
        d.ring.material.opacity = 0.72 + 0.26 * Math.sin(time * 4 + 0.6);
        d.beacon.visible = true;
        d.beacon.position.y = 6.0 + Math.sin(time * 3) * 0.22;
      } else {
        d.ring.visible = false;
        d.beacon.visible = false;
      }
      // 잠긴 문 상태등 깜빡임
      if (!d.unlocked) d.halo.material.opacity = 0.55 + 0.35 * Math.sin(time * 3 + i);
      else d.halo.material.opacity = 0.75;
    });

    // 바닥 불빛 화살표: 현재 구간만 밝게, 앞으로 흐르는 물결(pulse)
    segArrows.forEach((arr, seg) => {
      const on = seg === activeSeg;
      arr.forEach((m) => {
        m.visible = on;
        if (!on) return;
        const k = m.userData.k || 0;
        const wave = 0.5 + 0.5 * Math.sin(time * 5 - k * 0.9);
        m.material.opacity = 0.35 + wave * 0.65;
        const sc = 0.92 + wave * 0.14;
        m.scale.set(sc, sc, 1);
      });
    });

    // 포털: 문 5까지 모두 열리면 활성화
    const allOpen = doors.every((d) => d.unlocked);
    if (allOpen && !portalActive) portalActive = true;
    portalLight.visible = allOpen;
    if (allOpen) {
      portalLabel.visible = true;
      swirlMat.opacity = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(time * 2.4));
      ringMatP.emissiveIntensity = 1.6 + 0.8 * Math.sin(time * 2.2);
      padMat.opacity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2));
      portalLight.intensity = 46 + 14 * Math.sin(time * 2.4);
      portalSwirl.rotation.z = -time * 1.4;
      portalPad.rotation.z = time * 0.5;
      const ps = 1 + 0.03 * Math.sin(time * 2.4);
      portalRing.scale.setScalar(ps);
      portalLabel.position.y = 5.5 + Math.sin(time * 2) * 0.08;
    } else {
      portalLabel.visible = false;
      swirlMat.opacity = 0.08;
      ringMatP.emissiveIntensity = 0.3;
      padMat.opacity = 0.1;
      portalLight.intensity = 0.4;
      portalSwirl.rotation.z = -time * 0.35;
    }
    // 항상 은은하게 돌아가는 포털 소용돌이
    portalSwirl.rotation.z -= dt * 0.35;
  }

  function dispose() {
    textures.forEach((tx) => { try { tx.dispose(); } catch (_) {} });
    root.traverse((o) => {
      if (o.isMesh) { try { o.geometry.dispose(); } catch (_) {} }
    });
    try { haloDummy(); } catch (_) {}
    function haloDummy() {}
  }

  // =========================================================================
  // 11.5 성능 최적화 — 정적 메시를 재질별로 하나로 합치기 (draw call 1000 → ~100)
  //   · 문 두 짝·바닥 화살표·벨트 위 캐리어·비행기·포털 소용돌이처럼 움직이는 것들은 건너뛰고
  //     나머지 고정 소품(빌딩·카운터·선반·타일 구조물 등)을 재질 단위로 병합합니다.
  // =========================================================================
  (function mergeStaticByMaterial() {
    const dynamic = new Set([
      ...doors.flatMap((d) => [d.leafL, d.leafR, d.ring, d.beacon, d.halo]),
      ...beltBags, ...xBags, plane, portalSwirl, portalPad, portalRing, portalRing2, portalLabel,
      ...floorRings, ...segArrows.flat(),
    ]);
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isSprite || o.isInstancedMesh) return;
      if (o.userData && (o.userData.noMerge || o.userData.termDoorIdx != null || o.userData.termPortal)) return;
      let p = o;
      while (p && p !== root) { if (dynamic.has(p)) return; p = p.parent; }
      const mat = o.material;
      if (Array.isArray(mat)) return;
      if (!buckets.has(mat.uuid)) buckets.set(mat.uuid, { mat, meshes: [] });
      buckets.get(mat.uuid).meshes.push(o);
    });
    const v = new THREE.Vector3();
    for (const { mat, meshes } of buckets.values()) {
      if (meshes.length < 2) continue;
      let total = 0;
      const prepared = meshes.map((m) => {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        g.applyMatrix4(m.matrixWorld);
        total += g.attributes.position.count;
        return g;
      });
      const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2);
      let o3 = 0, o2 = 0;
      prepared.forEach((g) => {
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
        pos.set(p.array, o3 * 3);
        if (n) nrm.set(n.array, o3 * 3);
        if (u) uv.set(u.array, o2);
        o3 += p.count; o2 += p.count * 2;
        try { g.dispose(); } catch (_) {}
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const merged = new THREE.Mesh(geo, mat);
      merged.castShadow = false; merged.receiveShadow = true; merged.name = 'merged';
      merged.userData.mergedStatic = true;
      root.add(merged);
      meshes.forEach((m) => { if (m.parent) m.parent.remove(m); });
    }
  })();

  return {
    group: root,
    bounds, colliders, spawn,
    doors, segArrows, floorRings, beacons,
    portal: { pos: PORTAL, radius: 3.2, group: portal },
    playerLight, envMap,
    update, dispose,
    get activeSegment() { return doors.findIndex((d) => !d.unlocked) < 0 ? doors.length : doors.findIndex((d) => !d.unlocked); },
  };
}
