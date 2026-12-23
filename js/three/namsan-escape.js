// 🗼 독도는 한글땅 2호 — 남산타워 전망대 실내 미로형 3D 방탈출 (준실사 테마 벽지 미로 월드)
// · 1호 인천공항(일자 복도)과 달리, 외곽 벽에 붙은 가로·세로 칸막이가 좌우로 꺾이는 진짜 미로(S자 코너)를 만듭니다.
// · 모든 미로 벽 전체에 절차적 테마 벽지를 입힙니다(회색 민무늬 벽 0곳):
//     night  = 서울 야경 파노라마 + N서울타워 실루엣 + 별빛 하늘
//     lock   = 알록달록 사랑의 자물쇠 패턴(하트·컬러 자물쇠·이름표)
//     lobby  = 남산 노을·벚꽃 + 한국 관광 포스터 패턴
// · 바닥 불빛 화살표는 미로 코너를 따라 BFS로 계산한 경로(문 1→2→3→4→5→경복궁 포털)를 꺾여서 안내합니다.
// · 3인칭 카메라 시야를 가로막는 벽은 '컷어웨이'로 자동으로 낮아져(낮은 턱만 남김) 아바타·화살표가 항상 보입니다.
import { THREE, canvasTex, makeLabelSprite } from './engine.js?v=20261223-admin-broadcast1';
import { t } from '../core/i18n.js?v=20261223-admin-broadcast1';
import { NAMSAN_HALL, NAMSAN_ZONES, NAMSAN_DOORS, NAMSAN_WALLS, NAMSAN_PORTAL, NAMSAN_GOALS, NAMSAN_WALLPAPER } from '../data/namsan-escape.js?v=20261223-admin-broadcast1';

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
function fitFont(g, text, maxW, size, weight = 800, family = FONT) {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; if (g.measureText(text).width <= maxW) break; s -= 2; } while (s > 10);
  return s;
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
function drawHeart(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s / 20, s / 20);
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, 16);
  g.bezierCurveTo(-22, 0, -14, -18, 0, -6);
  g.bezierCurveTo(14, -18, 22, 0, 0, 16);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.42)';
  g.beginPath(); g.ellipse(-6, -7, 3.6, 2.4, -0.5, 0, TAU); g.fill();
  g.restore();
}
function drawPadlock(g, x, y, s, rot, pal) {
  const bw = s, bh = s * 0.8;
  g.save(); g.translate(x, y); g.rotate(rot);
  // 고리(shackle)
  g.strokeStyle = pal[1]; g.lineWidth = Math.max(4, s * 0.15); g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-bw * 0.32, -bh * 0.06);
  g.lineTo(-bw * 0.32, -bh * 0.46);
  g.arc(0, -bh * 0.46, bw * 0.32, Math.PI, 0);
  g.lineTo(bw * 0.32, -bh * 0.06);
  g.stroke();
  // 몸통
  const grad = g.createLinearGradient(-bw / 2, -bh * 0.1, bw / 2, bh);
  grad.addColorStop(0, pal[0]); grad.addColorStop(0.55, pal[1]); grad.addColorStop(1, pal[2]);
  g.fillStyle = grad; rr(g, -bw / 2, -bh * 0.12, bw, bh, s * 0.2); g.fill();
  // 테두리 하이라이트
  g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = Math.max(1.5, s * 0.045);
  rr(g, -bw / 2 + s * 0.05, -bh * 0.12 + s * 0.05, bw - s * 0.1, bh - s * 0.1, s * 0.16); g.stroke();
  // 유리광택
  g.fillStyle = 'rgba(255,255,255,0.28)';
  rr(g, -bw * 0.38, -bh * 0.04, bw * 0.2, bh * 0.66, s * 0.08); g.fill();
  // 열쇠구멍
  g.fillStyle = 'rgba(16,8,26,0.78)';
  g.beginPath(); g.arc(0, bh * 0.22, s * 0.085, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-s * 0.045, bh * 0.26); g.lineTo(s * 0.045, bh * 0.26); g.lineTo(s * 0.07, bh * 0.52); g.lineTo(-s * 0.07, bh * 0.52); g.closePath(); g.fill();
  g.restore();
}

// ============================================================================
// 테마 벽지 그리기 (절차적 캔버스 · 가로 타일 이음매 없음)
// ============================================================================
function drawNightWallpaper(g, w, h) {
  // 밤하늘
  const sky = g.createLinearGradient(0, 0, 0, h * 0.86);
  sky.addColorStop(0, '#04091c'); sky.addColorStop(0.42, '#0a1e47'); sky.addColorStop(0.78, '#1b3a76'); sky.addColorStop(1, '#3b4f8a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.88);
  // 별빛 하늘
  const r = rng32(11);
  for (let i = 0; i < 240; i++) {
    const x = r() * w, y = r() * h * 0.60, rad = 0.5 + r() * 1.8;
    g.fillStyle = `rgba(255,255,255,${0.22 + r() * 0.68})`;
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  for (let i = 0; i < 14; i++) { // 반짝이는 큰 별 (십자 광선)
    const x = r() * w, y = r() * h * 0.5, rad = 1.6 + r() * 1.8;
    g.fillStyle = 'rgba(200,230,255,0.85)';
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(200,230,255,0.45)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - rad * 3, y); g.lineTo(x + rad * 3, y); g.moveTo(x, y - rad * 3); g.lineTo(x, y + rad * 3); g.stroke();
  }
  // 달 + 달빛
  const mx = w * 0.17, my = h * 0.17;
  const mg = g.createRadialGradient(mx, my, 2, mx, my, 86);
  mg.addColorStop(0, 'rgba(255,250,225,0.96)'); mg.addColorStop(0.26, 'rgba(255,245,200,0.30)'); mg.addColorStop(1, 'rgba(255,245,200,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 86, 0, TAU); g.fill();
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(mx, my, 18, 0, TAU); g.fill();
  g.fillStyle = 'rgba(210,200,160,0.35)'; g.beginPath(); g.arc(mx + 6, my - 4, 5, 0, TAU); g.arc(mx - 5, my + 6, 3.4, 0, TAU); g.fill();
  // 지평선 도시 불빛 (옅은 주황 기운)
  const hg = g.createLinearGradient(0, h * 0.62, 0, h * 0.88);
  hg.addColorStop(0, 'rgba(255,170,90,0)'); hg.addColorStop(1, 'rgba(255,170,90,0.22)');
  g.fillStyle = hg; g.fillRect(0, h * 0.62, w, h * 0.26);
  // 먼 스카이라인 (뒤)
  const r2 = rng32(23);
  for (let i = 0; i < 60; i++) {
    const bw = 12 + r2() * 22, bx = i * (w / 60) + (r2() * 6 - 3), bh = h * (0.05 + r2() * 0.13), by = h * 0.85 - bh;
    g.fillStyle = i % 2 ? '#0d2145' : '#102650'; g.fillRect(bx, by, bw, bh + 8);
    for (let k = 0; k < 5; k++) {
      if (r2() > 0.45) { g.fillStyle = `rgba(255,224,140,${0.5 + r2() * 0.45})`; g.fillRect(bx + 3 + r2() * (bw - 7), by + 4 + r2() * (bh - 8), 3, 3.6); }
    }
  }
  // 남산 능선
  g.fillStyle = '#07142b';
  g.beginPath();
  g.moveTo(0, h * 0.87);
  g.quadraticCurveTo(w * 0.22, h * 0.83, w * 0.40, h * 0.70);
  g.quadraticCurveTo(w * 0.52, h * 0.56, w * 0.64, h * 0.70);
  g.quadraticCurveTo(w * 0.82, h * 0.83, w, h * 0.87);
  g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
  // N서울타워 실루엣 (남산 정상)
  const tx = w * 0.52, ty = h * 0.62;
  g.fillStyle = '#0a1a34';
  g.beginPath(); g.moveTo(tx - 20, ty); g.lineTo(tx - 9, ty - h * 0.30); g.lineTo(tx + 9, ty - h * 0.30); g.lineTo(tx + 20, ty); g.closePath(); g.fill();
  g.fillStyle = '#0d2144'; rr(g, tx - 36, ty - h * 0.355, 72, h * 0.075, 8); g.fill();
  g.fillStyle = '#ffe9a8';
  for (let k = 0; k < 8; k++) g.fillRect(tx - 29 + k * 7.4, ty - h * 0.335, 4.4, h * 0.03);
  g.fillStyle = '#0a1a34'; g.fillRect(tx - 6, ty - h * 0.50, 12, h * 0.16);
  g.fillStyle = '#ff5f6d'; g.beginPath(); g.arc(tx, ty - h * 0.505, 5, 0, TAU); g.fill();
  const rg = g.createRadialGradient(tx, ty - h * 0.505, 0, tx, ty - h * 0.505, 30);
  rg.addColorStop(0, 'rgba(255,95,109,0.7)'); rg.addColorStop(1, 'rgba(255,95,109,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(tx, ty - h * 0.505, 30, 0, TAU); g.fill();
  // 한강과 불빛 반사
  g.fillStyle = '#081a38'; g.fillRect(0, h * 0.875, w, h * 0.125);
  const r3 = rng32(37);
  for (let i = 0; i < 90; i++) {
    const x = r3() * w, yy = h * 0.885 + r3() * h * 0.105;
    g.fillStyle = `rgba(255,214,130,${0.08 + r3() * 0.22})`;
    g.fillRect(x, yy, 3 + r3() * 14, 2.4);
  }
}

function drawLockWallpaper(g, w, h) {
  // 배경(밤 자줏빛)
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2a1038'); bg.addColorStop(0.5, '#42184a'); bg.addColorStop(1, '#241030');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const r = rng32(5);
  // 은은한 보케
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = 30 + r() * 96;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,150,210,0.11)'); gr.addColorStop(1, 'rgba(255,150,210,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  // 알록달록 자물쇠 (화면 밖으로 나가는 것도 이어 그려 타일 이음매 없음)
  const PAL = [
    ['#ffeaa0', '#d19a2e', '#8a5f14'], ['#f4f7fc', '#9daac0', '#5c6980'], ['#ffa6cf', '#dd4f93', '#8c2458'],
    ['#ff8e8e', '#c53333', '#6e1414'], ['#9beeff', '#2f9fc7', '#155a78'], ['#9df3bc', '#2aa970', '#0f5f3c'],
    ['#d3b8ff', '#7c4fd8', '#40267a'], ['#ffc28a', '#d17c2a', '#7a4110'],
  ];
  for (let i = 0; i < 52; i++) {
    const x = r() * w, y = r() * h, s = 42 + r() * 50, rot = (r() - 0.5) * 0.9, pal = PAL[Math.floor(r() * PAL.length)];
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const px = x + dx, py = y + dy;
      if (px < -120 || px > w + 120 || py < -140 || py > h + 140) continue;
      drawPadlock(g, px, py, s, rot, pal);
    }
  }
  // 하트
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, s = 18 + r() * 28;
    const col = i % 3 === 0 ? '#ff5f8f' : i % 3 === 1 ? '#ff9fbe' : '#ffd23c';
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const px = x + dx, py = y + dy;
      if (px < -60 || px > w + 60 || py < -60 || py > h + 60) continue;
      drawHeart(g, px, py, s, col);
    }
  }
  // 손글씨 이름표 태그
  for (let i = 0; i < 12; i++) {
    const x = r() * w, y = r() * h, tw = 74 + r() * 30, th = 34 + r() * 10, rot = (r() - 0.5) * 0.5;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const px = x + dx, py = y + dy;
      if (px < -140 || px > w + 140 || py < -90 || py > h + 90) continue;
      g.save(); g.translate(px, py); g.rotate(rot);
      g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, -tw / 2 + 3, -th / 2 + 4, tw, th, 8); g.fill();
      g.fillStyle = '#fff7e8'; rr(g, -tw / 2, -th / 2, tw, th, 8); g.fill();
      g.strokeStyle = '#e2c9a8'; g.lineWidth = 2; rr(g, -tw / 2, -th / 2, tw, th, 8); g.stroke();
      g.strokeStyle = 'rgba(180,60,110,0.75)'; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-tw * 0.36, -2); g.quadraticCurveTo(-tw * 0.2, -12, -tw * 0.05, -2); g.quadraticCurveTo(tw * 0.08, 8, tw * 0.2, -3);
      g.stroke();
      g.beginPath(); g.moveTo(-tw * 0.3, 9); g.quadraticCurveTo(0, 2, tw * 0.26, 9); g.stroke();
      drawHeart(g, tw * 0.36, -th * 0.18, 12, '#ff4f86');
      g.restore();
    }
  }
  // 반짝이
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,240,250,${0.25 + r() * 0.55})`;
    g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 1.6, 0, TAU); g.fill();
  }
  // 은은한 비네트
  const vg = g.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, 'rgba(10,4,18,0.32)'); vg.addColorStop(0.22, 'rgba(10,4,18,0)'); vg.addColorStop(0.82, 'rgba(10,4,18,0)'); vg.addColorStop(1, 'rgba(10,4,18,0.34)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
}

function drawPosterIcon(g, kind, cx, cy, s) {
  g.save(); g.translate(cx, cy);
  if (kind === 'tower') {
    g.fillStyle = '#0a1a34'; g.beginPath(); g.moveTo(-10, s * 0.5); g.lineTo(-4, -s * 0.42); g.lineTo(4, -s * 0.42); g.lineTo(10, s * 0.5); g.closePath(); g.fill();
    g.fillStyle = '#12294d'; rr(g, -16, -s * 0.52, 32, s * 0.14, 4); g.fill();
    g.fillStyle = '#ffe08a'; for (let k = 0; k < 5; k++) g.fillRect(-12 + k * 5, -s * 0.49, 3, s * 0.08);
    g.fillStyle = '#12294d'; g.fillRect(-2.5, -s * 0.72, 5, s * 0.22);
    g.fillStyle = '#ff5f6d'; g.beginPath(); g.arc(0, -s * 0.74, 3.4, 0, TAU); g.fill();
  } else if (kind === 'palace') {
    g.fillStyle = '#f6e2b8'; g.fillRect(-s * 0.5, s * 0.2, s, s * 0.3);
    g.fillStyle = '#2f4258'; g.beginPath(); g.moveTo(-s * 0.62, s * 0.22); g.lineTo(s * 0.62, s * 0.22); g.lineTo(s * 0.36, -s * 0.12); g.lineTo(-s * 0.36, -s * 0.12); g.closePath(); g.fill();
    g.fillStyle = '#c9483a'; g.fillRect(-s * 0.42, -s * 0.1, s * 0.84, s * 0.08);
    g.fillStyle = '#8a3a2a'; g.fillRect(-s * 0.4, s * 0.22, s * 0.12, s * 0.3); g.fillRect(s * 0.28, s * 0.22, s * 0.12, s * 0.3);
    g.fillStyle = '#2b1c14'; g.fillRect(-s * 0.12, s * 0.26, s * 0.24, s * 0.24);
  } else if (kind === 'dokdo') {
    g.fillStyle = '#1b6fc0'; g.fillRect(-s * 0.6, s * 0.22, s * 1.2, s * 0.3);
    g.fillStyle = '#5f6f84'; g.beginPath(); g.moveTo(-s * 0.42, s * 0.24); g.lineTo(-s * 0.22, -s * 0.2); g.lineTo(-s * 0.06, 0); g.lineTo(s * 0.08, -s * 0.12); g.lineTo(s * 0.2, s * 0.24); g.closePath(); g.fill();
    g.fillStyle = '#4a5a70'; g.beginPath(); g.moveTo(s * 0.24, s * 0.24); g.lineTo(s * 0.38, -s * 0.02); g.lineTo(s * 0.56, s * 0.24); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.65)'; for (let k = 0; k < 4; k++) g.fillRect(-s * 0.48 + k * s * 0.3, s * 0.36, s * 0.16, 3);
  } else {
    g.fillStyle = '#2b6cff'; g.fillRect(-s * 0.6, s * 0.1, s * 1.2, s * 0.2);
    g.fillStyle = '#dbe8ff'; g.fillRect(-s * 0.6, s * 0.14, s * 1.2, 4);
    g.fillStyle = '#31507f';
    for (let k = 0; k < 6; k++) g.fillRect(-s * 0.56 + k * s * 0.2, s * 0.1 - (k % 3) * s * 0.14 - s * 0.1, s * 0.14, s * 0.1 + (k % 3) * s * 0.14);
    g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(s * 0.36, -s * 0.32, s * 0.12, 0, TAU); g.fill();
  }
  g.restore();
}

function drawLobbyWallpaper(g, w, h) {
  // 남산 노을 하늘
  const sky = g.createLinearGradient(0, 0, 0, h * 0.86);
  sky.addColorStop(0, '#3b2270'); sky.addColorStop(0.28, '#8a3f8e'); sky.addColorStop(0.52, '#f56f6d'); sky.addColorStop(0.70, '#ffa95e'); sky.addColorStop(0.86, '#ffe1a0');
  g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.88);
  // 노을 해
  const sx = w * 0.82, sy = h * 0.62;
  const sg = g.createRadialGradient(sx, sy, 4, sx, sy, 120);
  sg.addColorStop(0, 'rgba(255,248,210,0.96)'); sg.addColorStop(0.3, 'rgba(255,225,150,0.5)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 120, 0, TAU); g.fill();
  g.fillStyle = '#fff4c9'; g.beginPath(); g.arc(sx, sy, 30, 0, TAU); g.fill();
  // 구름
  const r = rng32(61);
  for (let i = 0; i < 7; i++) {
    const x = r() * w, y = h * (0.16 + r() * 0.32), rx = 50 + r() * 90;
    g.fillStyle = `rgba(255,${150 + Math.floor(r() * 60)},${170 + Math.floor(r() * 50)},0.28)`;
    g.beginPath(); g.ellipse(x, y, rx, rx * 0.24, 0, 0, TAU); g.fill();
  }
  // 남산 능선 + N서울타워 실루엣
  g.fillStyle = '#4a2a5e';
  g.beginPath();
  g.moveTo(0, h * 0.86); g.quadraticCurveTo(w * 0.2, h * 0.8, w * 0.36, h * 0.68); g.quadraticCurveTo(w * 0.44, h * 0.6, w * 0.54, h * 0.7); g.quadraticCurveTo(w * 0.74, h * 0.84, w, h * 0.86);
  g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
  const tx = w * 0.44, ty = h * 0.66;
  g.fillStyle = '#34184c';
  g.beginPath(); g.moveTo(tx - 15, ty); g.lineTo(tx - 7, ty - h * 0.26); g.lineTo(tx + 7, ty - h * 0.26); g.lineTo(tx + 15, ty); g.closePath(); g.fill();
  rr(g, tx - 26, ty - h * 0.31, 52, h * 0.06, 6); g.fill();
  g.fillRect(tx - 4, ty - h * 0.42, 8, h * 0.12);
  g.fillStyle = '#ffd06a'; for (let k = 0; k < 6; k++) g.fillRect(tx - 21 + k * 7, ty - h * 0.295, 3.6, h * 0.024);
  // 한국 관광 포스터 패턴 (4장)
  const posters = [
    { t: 'SEOUL', s: '남산 N서울타워', bg: '#12294d', ic: 'tower' },
    { t: '경복궁', s: 'GYEONGBOKGUNG', bg: '#5b2318', ic: 'palace' },
    { t: '독도', s: 'DOKDO · EAST SEA', bg: '#0d4a7a', ic: 'dokdo' },
    { t: '한강', s: 'HANGANG RIVER', bg: '#1b3a6e', ic: 'han' },
  ];
  posters.forEach((p, i) => {
    const pw = 128, ph = 168, cx = w * (0.115 + i * 0.235), cy = h * 0.30;
    g.fillStyle = 'rgba(20,10,40,0.35)'; rr(g, cx - pw / 2 + 5, cy - ph / 2 + 7, pw, ph, 10); g.fill();
    g.fillStyle = '#fff7e6'; rr(g, cx - pw / 2, cy - ph / 2, pw, ph, 10); g.fill();
    g.fillStyle = p.bg; rr(g, cx - pw / 2 + 7, cy - ph / 2 + 7, pw - 14, ph - 14, 6); g.fill();
    drawPosterIcon(g, p.ic, cx, cy + 8, 56);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, p.t, pw - 26, 22, 900, FONT); g.fillText(p.t, cx, cy - ph / 2 + 26);
    g.fillStyle = '#ffe08a'; fitFont(g, p.s, pw - 24, 13, 800, FONT); g.fillText(p.s, cx, cy + ph / 2 - 22);
  });
  // 벚꽃 나무 (왼쪽·오른쪽 아래)
  function blossomTree(bx, by, sc) {
    g.save(); g.translate(bx, by); g.scale(sc, sc);
    g.strokeStyle = '#4a2a2e'; g.lineCap = 'round'; g.lineWidth = 13;
    g.beginPath(); g.moveTo(0, 70); g.quadraticCurveTo(-8, 10, 6, -46); g.stroke();
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(-44, -22, -64, -70); g.stroke();
    g.beginPath(); g.moveTo(4, -14); g.quadraticCurveTo(44, -40, 66, -86); g.stroke();
    g.beginPath(); g.moveTo(2, -40); g.quadraticCurveTo(-14, -80, -20, -118); g.stroke();
    const rr2 = rng32(7 + Math.floor(bx));
    const spots = [[-64, -74], [66, -90], [-20, -120], [6, -50], [-34, -40], [40, -54], [-84, -56], [88, -70], [-10, -90], [26, -76]];
    for (const [px, py] of spots) {
      for (let k = 0; k < 9; k++) {
        const ox = px + (rr2() - 0.5) * 46, oy = py + (rr2() - 0.5) * 40, rad = 7 + rr2() * 9;
        g.fillStyle = ['#ffd7e6', '#ffb7d2', '#ffe9f2', '#ff9fc4'][(k + Math.floor(rr2() * 4)) % 4];
        for (let pt = 0; pt < 5; pt++) { const a = pt * TAU / 5 + k; g.beginPath(); g.ellipse(ox + Math.cos(a) * rad * 0.5, oy + Math.sin(a) * rad * 0.5, rad * 0.5, rad * 0.38, a, 0, TAU); g.fill(); }
        g.fillStyle = '#ffe066'; g.beginPath(); g.arc(ox, oy, rad * 0.22, 0, TAU); g.fill();
      }
    }
    g.restore();
  }
  blossomTree(w * 0.06, h * 0.98, 1.0);
  blossomTree(w * 0.94, h * 0.98, 0.92);
  // 날리는 꽃잎
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = r() * h, s = 5 + r() * 8, rot = r() * TAU;
    g.fillStyle = `rgba(255,${180 + Math.floor(r() * 50)},${205 + Math.floor(r() * 30)},${0.55 + r() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.52, rot, 0, TAU); g.fill();
  }
  // 바닥 띠 (남산 잔디·꽃밭)
  g.fillStyle = '#3c2250'; g.fillRect(0, h * 0.9, w, h * 0.1);
  for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff8fb8', '#ffd166', '#ffb3c9'][i % 3]; g.beginPath(); g.arc(r() * w, h * 0.92 + r() * h * 0.07, 3 + r() * 4, 0, TAU); g.fill(); }
}

function drawNightUpper(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#02060f'); sky.addColorStop(0.6, '#081a3c'); sky.addColorStop(1, '#0e2852');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const r = rng32(91);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`; g.beginPath(); g.arc(r() * w, r() * h, 0.5 + r() * 1.7, 0, TAU); g.fill(); }
  for (let i = 0; i < 5; i++) {
    const x = r() * w, y = r() * h, rad = 90 + r() * 120;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(90,140,255,0.10)'); gr.addColorStop(1, 'rgba(90,140,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
}
function drawLockUpper(g, w, h) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#140822'); bg.addColorStop(0.6, '#2c1136'); bg.addColorStop(1, '#3d1844');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const r = rng32(47);
  for (let i = 0; i < 24; i++) {
    const x = r() * w, y = r() * h, rad = 40 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,130,200,0.12)'); gr.addColorStop(1, 'rgba(255,130,200,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * w, y = r() * h, s = 18 + r() * 26;
    drawHeart(g, x, y, s, `rgba(255,${110 + Math.floor(r() * 70)},${160 + Math.floor(r() * 50)},${0.22 + r() * 0.2})`);
  }
  for (let i = 0; i < 12; i++) {
    const x = r() * w, y = r() * h, s = 30 + r() * 34;
    drawPadlock(g, x, y, s, (r() - 0.5) * 0.8, ['rgba(255,190,235,0.28)', 'rgba(200,120,200,0.26)', 'rgba(110,50,120,0.3)']);
  }
}
function drawLobbyUpper(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#241040'); sky.addColorStop(0.5, '#4f2266'); sky.addColorStop(0.85, '#8d3b74'); sky.addColorStop(1, '#c0576e');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const r = rng32(73);
  for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${0.18 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h * 0.7, 0.5 + r() * 1.5, 0, TAU); g.fill(); }
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = r() * h, s = 7 + r() * 10, rot = r() * TAU;
    g.fillStyle = `rgba(255,${170 + Math.floor(r() * 60)},${200 + Math.floor(r() * 40)},${0.35 + r() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.5, rot, 0, TAU); g.fill();
  }
}

// 우측 통유리 서울 야경 파노라마 (구역 2·4 외곽 통유리)
function drawGlassPanorama(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, '#03081a'); sky.addColorStop(0.45, '#0b1f4a'); sky.addColorStop(0.78, '#1e3f7c'); sky.addColorStop(1, '#3b4f8a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const r = rng32(101);
  for (let i = 0; i < 360; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`; g.beginPath(); g.arc(r() * w, r() * h * 0.55, 0.5 + r() * 1.9, 0, TAU); g.fill(); }
  // 달
  const mx = w * 0.8, my = h * 0.16;
  const mg = g.createRadialGradient(mx, my, 2, mx, my, 150);
  mg.addColorStop(0, 'rgba(255,250,225,0.95)'); mg.addColorStop(0.25, 'rgba(255,245,200,0.28)'); mg.addColorStop(1, 'rgba(255,245,200,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 150, 0, TAU); g.fill();
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(mx, my, 30, 0, TAU); g.fill();
  // 지평선 주황 기운
  const hg = g.createLinearGradient(0, h * 0.5, 0, h * 0.8);
  hg.addColorStop(0, 'rgba(255,170,90,0)'); hg.addColorStop(1, 'rgba(255,170,90,0.26)');
  g.fillStyle = hg; g.fillRect(0, h * 0.5, w, h * 0.3);
  // 먼 산 (남산 능선 왼쪽)
  g.fillStyle = '#081630';
  g.beginPath(); g.moveTo(0, h * 0.72); g.quadraticCurveTo(w * 0.12, h * 0.62, w * 0.22, h * 0.72); g.quadraticCurveTo(w * 0.3, h * 0.78, w * 0.4, h * 0.76); g.lineTo(w * 0.4, h); g.lineTo(0, h); g.closePath(); g.fill();
  // 스카이라인 (뒤→앞)
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 70; i++) {
      const bw = (layer ? 26 : 16) + r() * 34, bx = i * (w / 70) + (r() * 10 - 5), bh = h * ((layer ? 0.07 : 0.05) + r() * (layer ? 0.17 : 0.1)), by = h * 0.80 - bh;
      g.fillStyle = layer ? '#0a1c3c' : '#0d2248'; g.fillRect(bx, by, bw, bh + 20);
      const win = layer ? 16 : 8;
      for (let k = 0; k < win; k++) {
        if (r() > 0.42) { g.fillStyle = `rgba(255,${205 + Math.floor(r() * 45)},${110 + Math.floor(r() * 90)},${0.55 + r() * 0.45})`; g.fillRect(bx + 3 + r() * (bw - 8), by + 4 + r() * (bh - 10), 3.4, 4.4); }
      }
    }
  }
  // 63빌딩 (금색)
  const bx63 = w * 0.62, by63 = h * 0.42;
  const g63 = g.createLinearGradient(bx63 - 26, 0, bx63 + 26, 0);
  g63.addColorStop(0, '#b8892a'); g63.addColorStop(0.5, '#ffe08a'); g63.addColorStop(1, '#9c6f1c');
  g.fillStyle = g63; g.beginPath(); g.moveTo(bx63 - 26, h * 0.80); g.lineTo(bx63 - 14, by63); g.lineTo(bx63 + 14, by63); g.lineTo(bx63 + 26, h * 0.80); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.4)';
  for (let k = 0; k < 18; k++) g.fillRect(bx63 - 18 + (k % 2) * 18, by63 + 14 + Math.floor(k / 2) * 16, 10, 5);
  // 롯데월드타워 (오른쪽)
  const lx = w * 0.90, ly = h * 0.12;
  g.fillStyle = '#12284e'; g.beginPath(); g.moveTo(lx - 17, h * 0.80); g.lineTo(lx - 7, ly); g.lineTo(lx + 7, ly); g.lineTo(lx + 17, h * 0.80); g.closePath(); g.fill();
  g.fillStyle = 'rgba(150,210,255,0.6)'; for (let k = 0; k < 22; k++) g.fillRect(lx - 9 + (k % 3) * 7, ly + 26 + Math.floor(k / 3) * 20, 3, 8);
  g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(lx, ly - 4, 4, 0, TAU); g.fill();
  // N서울타워 (왼쪽 남산 위)
  const tx = w * 0.15, ty = h * 0.62;
  g.fillStyle = '#0a1a34'; g.beginPath(); g.moveTo(tx - 26, ty); g.lineTo(tx - 11, ty - h * 0.26); g.lineTo(tx + 11, ty - h * 0.26); g.lineTo(tx + 26, ty); g.closePath(); g.fill();
  g.fillStyle = '#0f2548'; rr(g, tx - 48, ty - h * 0.32, 96, h * 0.07, 10); g.fill();
  g.fillStyle = '#ffe9a8'; for (let k = 0; k < 10; k++) g.fillRect(tx - 40 + k * 8, ty - h * 0.30, 4.6, h * 0.028);
  g.fillStyle = '#0a1a34'; g.fillRect(tx - 7, ty - h * 0.46, 14, h * 0.14);
  g.fillStyle = '#ff5f6d'; g.beginPath(); g.arc(tx, ty - h * 0.465, 5.5, 0, TAU); g.fill();
  // 한강 + 다리 불빛 + 반사
  g.fillStyle = '#081a38'; g.fillRect(0, h * 0.80, w, h * 0.2);
  for (let i = 0; i < 12; i++) {
    const bx = w * (0.04 + i * 0.085), bw = 34 + r() * 30;
    g.fillStyle = '#0e2a52'; g.fillRect(bx, h * 0.815, bw, 6);
    g.fillStyle = 'rgba(255,220,130,0.9)';
    for (let k = 0; k < 5; k++) g.fillRect(bx + 2 + k * (bw / 5), h * 0.812, 3, 3);
  }
  for (let i = 0; i < 150; i++) {
    const x = r() * w, yy = h * 0.83 + r() * h * 0.16;
    g.fillStyle = `rgba(255,${200 + Math.floor(r() * 40)},${110 + Math.floor(r() * 90)},${0.08 + r() * 0.26})`;
    g.fillRect(x, yy, 3 + r() * 20, 2.2);
  }
  // 유리 반사 하이라이트
  g.fillStyle = 'rgba(255,255,255,0.055)';
  g.beginPath(); g.moveTo(w * 0.05, 0); g.lineTo(w * 0.16, 0); g.lineTo(w * 0.02, h); g.lineTo(-w * 0.09, h); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(w * 0.42, 0); g.lineTo(w * 0.47, 0); g.lineTo(w * 0.33, h); g.lineTo(w * 0.28, h); g.closePath(); g.fill();
}

export function buildNamsanTower() {
  const root = new THREE.Group();
  root.name = 'namsan-maze';
  const textures = [];
  const T = (w, h, draw, opts) => { const tx = canvasTex(w, h, draw, opts); textures.push(tx); return tx; };

  const H = NAMSAN_HALL;
  const DOOR_Z = H.doorZ;
  const ENTRY_Z = H.entryZ;          // 14.0
  const BACK_Z = H.portalBackZ;      // -56.6
  const FLOOR_LEN = ENTRY_Z - BACK_Z; // 70.6
  const FLOOR_CZ = (ENTRY_Z + BACK_Z) / 2;
  const CEIL = H.ceilY;               // 6.4
  const WALL_H = H.wallH;             // 2.35
  const WALL_T = H.wallT;             // 0.32
  const OX = H.outerX;                // 10.0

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
  const matCap = std('#16223c', 0.42, 0.55);
  const matBrass = std('#c8a94a', 0.34, 0.82);
  const matSkirt = std('#0b1220', 0.55, 0.4);
  const matSteel = std('#b9c4d4', 0.3, 0.75);
  const matSteelDark = std('#33425a', 0.36, 0.6);
  const matDark = std('#17233c', 0.36, 0.45);
  const matWhite = std('#f2efe8', 0.3, 0.12);
  const matNavy = std('#12294d', 0.42, 0.2);

  // ==========================================================================
  // 1. 테마 벽지 텍스처 (모든 미로 벽 공용 — 저용량 절차적 캔버스)
  // ==========================================================================
  function wrapRepeat(tx) { tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping; tx.anisotropy = 8; return tx; }
  const WP = {
    night: wrapRepeat(T(1024, 600, drawNightWallpaper)),
    lock: wrapRepeat(T(1024, 768, drawLockWallpaper)),
    lobby: wrapRepeat(T(1024, 600, drawLobbyWallpaper)),
  };
  const UP = {
    night: wrapRepeat(T(512, 512, drawNightUpper)),
    lock: wrapRepeat(T(512, 512, drawLockUpper)),
    lobby: wrapRepeat(T(512, 512, drawLobbyUpper)),
  };
  const glassTex = wrapRepeat(T(1280, 960, drawGlassPanorama));
  const wpMat = {}; const upMat = {};
  const themeMat = (k) => { if (!wpMat[k]) wpMat[k] = new THREE.MeshStandardMaterial({ map: WP[k], roughness: 0.84, metalness: 0.03, emissive: 0xffffff, emissiveMap: WP[k], emissiveIntensity: 0.22 }); return wpMat[k]; };
  const upMatOf = (k) => { if (!upMat[k]) upMat[k] = new THREE.MeshStandardMaterial({ map: UP[k], roughness: 0.9, metalness: 0.0, emissive: 0xffffff, emissiveMap: UP[k], emissiveIntensity: 0.18 }); return upMat[k]; };
  const glassMat = new THREE.MeshBasicMaterial({ map: glassTex });

  function scaleBoxUV(geo, w, h, d, tileW, tileH) {
    const uv = geo.attributes.uv;
    const su = { 0: d / tileW, 1: d / tileW, 4: w / tileW, 5: w / tileW };
    const sv = h / tileH;
    for (const f of [0, 1, 4, 5]) {
      for (let k = 0; k < 4; k++) {
        const i = f * 4 + k;
        uv.setX(i, uv.getX(i) * su[f]);
        uv.setY(i, uv.getY(i) * sv);
      }
    }
    uv.needsUpdate = true;
  }

  // ==========================================================================
  // 2. 바닥 — 짙은 흑갈색 폴리싱 화강암 타일 (반사 강함) + 컴퍼스 인레이
  // ==========================================================================
  const floorTex = T(1024, 1024, (g, w, h) => {
    const N = 4, ts = w / N;
    for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
      const v = (tx * 7 + ty * 13) % 4;
      g.fillStyle = ['#191f2c', '#151b27', '#1c2333', '#131925'][v];
      g.fillRect(tx * ts, ty * ts, ts, ts);
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = k % 2 ? 'rgba(150,170,205,0.10)' : 'rgba(255,255,255,0.05)';
        g.lineWidth = 1 + Math.random() * 2;
        g.beginPath();
        let x = tx * ts + Math.random() * ts, y = ty * ts + Math.random() * ts;
        g.moveTo(x, y);
        for (let s = 0; s < 3; s++) { x += (Math.random() - 0.5) * ts * 0.9; y += (Math.random() - 0.5) * ts * 0.9; g.lineTo(x, y); }
        g.stroke();
      }
      for (let k = 0; k < 60; k++) {
        g.fillStyle = k % 2 ? 'rgba(170,190,220,0.10)' : 'rgba(0,0,0,0.22)';
        g.fillRect(tx * ts + Math.random() * ts, ty * ts + Math.random() * ts, 1.6, 1.6);
      }
    }
    g.strokeStyle = 'rgba(5,8,14,0.8)'; g.lineWidth = 5;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * ts, 0); g.lineTo(i * ts, h); g.stroke(); g.beginPath(); g.moveTo(0, i * ts); g.lineTo(w, i * ts); g.stroke(); }
    g.strokeStyle = 'rgba(140,170,220,0.16)'; g.lineWidth = 1.4;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * ts + 3, 0); g.lineTo(i * ts + 3, h); g.stroke(); }
  }, { repeat: [(H.maxX - H.minX) / 4.8, FLOOR_LEN / 4.8] });
  const floorRough = T(512, 512, (g, w, h) => {
    g.fillStyle = '#3c3c3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) { g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.14)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 22, 0, TAU); g.fill(); }
    g.strokeStyle = '#c8c8c8'; g.lineWidth = 4;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
  }, { repeat: [(H.maxX - H.minX) / 4.8, FLOOR_LEN / 4.8] });
  const matFloor = new THREE.MeshStandardMaterial({ map: floorTex, roughnessMap: floorRough, color: 0xffffff, roughness: 0.42, metalness: 0.42, envMapIntensity: 1.35 });
  root.add(M(new THREE.PlaneGeometry(H.maxX - H.minX, FLOOR_LEN), matFloor, 0, 0, FLOOR_CZ, { rx: -Math.PI / 2, recv: true }));

  // 황동 포인트 라인 (입구 로비)
  root.add(B(0.09, 0.02, 8.0, matBrass, -9.2 + 0.6, 0.012, 7.0, {}));
  root.add(B(0.09, 0.02, 8.0, matBrass, 9.2 - 0.6, 0.012, 7.0, {}));

  // ==========================================================================
  // 3. 천장 — 밤하늘 별자리 + 매입등
  // ==========================================================================
  const ceilMap = T(512, 512, (g, w, h) => {
    g.fillStyle = '#070d1c'; g.fillRect(0, 0, w, h);
    const r = rng32(303);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(160,210,255,${0.25 + r() * 0.55})`; g.beginPath(); g.arc(r() * w, r() * h, 0.5 + r() * 1.4, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(120,160,220,0.14)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
  }, { repeat: [4, 14] });
  const ceilEmis = T(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    [[128, 128], [384, 128], [128, 384], [384, 384]].forEach(([x, y]) => {
      const gr = g.createRadialGradient(x, y, 2, x, y, 56);
      gr.addColorStop(0, '#fff8e6'); gr.addColorStop(0.4, '#ffe9c4'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 56, 0, TAU); g.fill();
      g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill();
    });
  }, { repeat: [4, 14] });
  const matCeil = new THREE.MeshStandardMaterial({ map: ceilMap, emissiveMap: ceilEmis, emissive: 0xffedc8, emissiveIntensity: 1.15, roughness: 0.95, metalness: 0.0 });
  const ceiling = M(new THREE.PlaneGeometry(H.maxX - H.minX, FLOOR_LEN), matCeil, 0, CEIL, FLOOR_CZ, { rx: Math.PI / 2 });
  root.add(ceiling);

  // ==========================================================================
  // 4. 외곽 벽 (테마 벽지 — 아래 0~2.35m 테마 밴드 + 위 2.35~6.4m 어퍼 밴드)
  // ==========================================================================
  const TILE_W = NAMSAN_WALLPAPER.tileW;
  const TILE_H = NAMSAN_WALLPAPER.tileH;

  function wrapUVX(geo, len, tileW) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / tileW));
    uv.needsUpdate = true;
  }
  function outerBand(side, z0, z1, theme) { // side: -1 왼쪽(x=-10), +1 오른쪽(x=+10)
    const len = Math.abs(z0 - z1), zc = (z0 + z1) / 2;
    const ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const x = side * OX;
    // 아래 테마 밴드 0 ~ 2.35
    const gLo = new THREE.PlaneGeometry(len, WALL_H);
    wrapUVX(gLo, len, TILE_W[theme]);
    root.add(M(gLo, themeMat(theme), x - side * 0.01, WALL_H / 2, zc, { ry, recv: true }));
    // 위 어퍼 밴드 2.35 ~ 6.4
    const upH = CEIL - WALL_H;
    const gUp = new THREE.PlaneGeometry(len, upH);
    wrapUVX(gUp, len, 4.0);
    root.add(M(gUp, upMatOf(theme), x - side * 0.01, WALL_H + upH / 2, zc, { ry, recv: true }));
    // 걸레받이 · 크라운 · 경계 몰딩
    root.add(B(0.1, 0.2, len, matSkirt, side * (OX - 0.05), 0.1, zc, {}));
    root.add(B(0.14, 0.12, len, matBrass, side * (OX - 0.05), WALL_H + 0.02, zc, {}));
    root.add(B(0.14, 0.16, len, matSkirt, side * (OX - 0.05), CEIL - 0.08, zc, {}));
  }
  // 왼쪽(x=-10) 구역별 테마
  outerBand(-1, 14.0, -6.0, 'lobby');
  outerBand(-1, -6.0, -17.0, 'night');
  outerBand(-1, -17.0, -28.0, 'lock');
  outerBand(-1, -28.0, -39.0, 'night');
  outerBand(-1, -39.0, -50.0, 'lobby');
  outerBand(-1, -50.0, BACK_Z, 'lobby');
  // 오른쪽(x=+10): 로비/자물쇠/기념품은 벽지, 구역 2·4는 통유리 서울 야경 파노라마
  outerBand(1, 14.0, -6.0, 'lobby');
  outerBand(1, -17.0, -28.0, 'lock');
  outerBand(1, -39.0, -50.0, 'lobby');
  outerBand(1, -50.0, BACK_Z, 'lobby');

  function glassRun(z0, z1) {
    const len = Math.abs(z0 - z1), zc = (z0 + z1) / 2;
    const gh = 6.05, gy = 0.18 + gh / 2;
    const gm = new THREE.MeshBasicMaterial({ map: glassTex });
    const gGeo = new THREE.PlaneGeometry(len, gh);
    wrapUVX(gGeo, len, 8.0);
    root.add(M(gGeo, gm, OX - 0.02, gy, zc, { ry: -Math.PI / 2 }));
    // 커튼월 프레임 (멀리언 + 상·하 프레임)
    const n = Math.max(2, Math.round(len / 3.6));
    for (let i = 0; i <= n; i++) root.add(B(0.16, gh + 0.2, 0.14, matSteelDark, OX - 0.06, gy, z0 - (z0 - z1) * (i / n)));
    root.add(B(0.2, 0.16, len, matSteelDark, OX - 0.06, 0.16, zc));
    root.add(B(0.2, 0.2, len, matSteelDark, OX - 0.06, 0.24 + gh, zc));
    // 난간 (아래 유리 앞)
    root.add(B(0.08, 0.07, len, matSteel, OX - 0.55, 1.02, zc));
    for (let i = 0; i <= Math.round(len / 2.2); i++) root.add(B(0.06, 1.0, 0.06, matSteel, OX - 0.55, 0.5, z0 - (z0 - z1) * (i / Math.max(1, Math.round(len / 2.2)))));
    // 야경 라벨 (유리 하단)
    const lblTex = T(512, 96, (g, w, h) => {
      g.fillStyle = 'rgba(8,20,44,0.78)'; rr(g, 0, 0, w, h, 22); g.fill();
      g.fillStyle = '#ffe066'; g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('SEOUL NIGHT VIEW · 서울 야경', w / 2, h / 2 + 2);
    });
    root.add(PL(2.6, 0.48, new THREE.MeshBasicMaterial({ map: lblTex, transparent: true }), OX - 0.55, 1.28, zc, { ry: -Math.PI / 2 }));
  }
  glassRun(-6.0, -17.0);
  glassRun(-28.0, -39.0);

  // 입구 벽 (z=+14, 플레이어 뒤쪽) — 로비 벽지 + 환영 배너
  {
    const len = H.maxX - H.minX;
    const gLo = new THREE.PlaneGeometry(len, WALL_H); wrapUVX(gLo, len, TILE_W.lobby);
    root.add(M(gLo, themeMat('lobby'), 0, WALL_H / 2, ENTRY_Z - 0.01, { ry: Math.PI, recv: true }));
    const gUp = new THREE.PlaneGeometry(len, CEIL - WALL_H); wrapUVX(gUp, len, 4.0);
    root.add(M(gUp, upMatOf('lobby'), 0, WALL_H + (CEIL - WALL_H) / 2, ENTRY_Z - 0.01, { ry: Math.PI }));
    root.add(B(len, 0.2, 0.1, matSkirt, 0, 0.1, ENTRY_Z - 0.05));
    const banTex = T(1024, 220, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2a5e'); gr.addColorStop(0.5, '#124f9e'); gr.addColorStop(1, '#0b2a5e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffd23c'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#ffffff'; g.font = `900 74px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('WELCOME TO N SEOUL TOWER', w / 2, 82);
      g.fillStyle = '#ffe066'; g.font = `900 46px ${FONT}`; g.fillText('남산타워 전망대 · 독도는 한글땅 2호', w / 2, 164);
    });
    root.add(PL(11.0, 2.36, new THREE.MeshBasicMaterial({ map: banTex }), 0, 4.35, ENTRY_Z - 0.06, { ry: Math.PI }));
  }

  // ==========================================================================
  // 5. 미로 칸막이 벽 — 테마 벽지 (컷어웨이 페이드 대상)
  // ==========================================================================
  const blockers = []; // { group, x, z, hw, hd, H, f, target, kind }
  const colliders = [];
  const boxCol = (x, z, hw, hd, extra = {}) => colliders.push({ x, z, hw, hd, ...extra });
  const circleCol = (x, z, r, extra = {}) => colliders.push({ x, z, r, ...extra });

  function regBlocker(group, x, z, hw, hd, h, kind = 'wall', id = '') {
    const b = { group, x, z, hw, hd, H: h, f: 1, target: 1, kind, id };
    blockers.push(b);
    return b;
  }

  for (const def of NAMSAN_WALLS) {
    const { w, d, theme } = def;
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(w, WALL_H, d);
    geo.translate(0, WALL_H / 2, 0);
    scaleBoxUV(geo, w, WALL_H, d, TILE_W[theme], TILE_H);
    const m = themeMat(theme);
    const wall = new THREE.Mesh(geo, [m, m, matCap, matCap, m, m]);
    wall.receiveShadow = true;
    g.add(wall);
    const capGeo = new THREE.BoxGeometry(w + 0.06, 0.09, d + 0.06); capGeo.translate(0, WALL_H + 0.045, 0);
    g.add(new THREE.Mesh(capGeo, matBrass));
    const skGeo = new THREE.BoxGeometry(w + 0.05, 0.18, d + 0.05); skGeo.translate(0, 0.09, 0);
    g.add(new THREE.Mesh(skGeo, matSkirt));
    g.position.set(def.x, 0, def.z);
    g.userData.noMerge = true;
    root.add(g);
    regBlocker(g, def.x, def.z, w / 2 + 0.05, d / 2 + 0.05, WALL_H + 0.09, 'wall', def.id);
    boxCol(def.x, def.z, w / 2, d / 2);
  }

  // ==========================================================================
  // 6. 문 1~5 — 칸막이(좌우 벽면 테마 벽지) + 자동 슬라이딩 유리문 + 헤더 간판 + 상태등
  // ==========================================================================
  const openW = H.doorHalfW * 2;      // 5.4
  const sideW = OX - H.doorHalfW;     // 7.3
  const sideCX = H.doorHalfW + sideW / 2; // 6.35
  const doorWallThemeNext = ['night', 'lock', 'night', 'lobby', 'lobby'];

  const arrowTex = T(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const draw = (lw, style, blur) => {
      g.save(); g.shadowColor = '#25b8ff'; g.shadowBlur = blur; g.strokeStyle = style; g.lineWidth = lw;
      g.beginPath(); g.moveTo(20, 92); g.lineTo(64, 38); g.lineTo(108, 92); g.stroke();
      g.beginPath(); g.moveTo(20, 52); g.lineTo(64, 2); g.lineTo(108, 52); g.stroke();
      g.restore();
    };
    draw(30, 'rgba(18,140,255,0.5)', 18);
    draw(17, '#0d86ff', 8);
    draw(7, '#eaf9ff', 4);
  });
  const ringTex = T(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.save(); g.shadowColor = '#1f9bff'; g.shadowBlur = 16;
    g.strokeStyle = '#0d86ff'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 96, 0, TAU); g.stroke();
    g.setLineDash([20, 16]); g.strokeStyle = '#1b5fd6'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 76, 0, TAU); g.stroke();
    g.setLineDash([]);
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

  function doorHeaderTex(i) {
    const d = NAMSAN_DOORS[i]; const zn = NAMSAN_ZONES[i];
    return T(896, 240, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#08152f'); gr.addColorStop(0.55, '#102a58'); gr.addColorStop(1, '#08152f');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8fb8ff'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
      // 별 장식
      const r = rng32(500 + i);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 1.5, 0, TAU); g.fill(); }
      // 문 번호 원
      g.beginPath(); g.arc(106, 120, 70, 0, TAU); g.fillStyle = zn.accent || '#2f7df6'; g.fill();
      g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 96px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(d.no), 106, 126);
      // 문 N · 구역 이름
      g.textAlign = 'left';
      g.fillStyle = '#ffe066'; g.font = `800 32px ${FONT}`;
      g.fillText(`${t('문')} ${d.no} · N SEOUL TOWER`, 200, 66);
      g.fillStyle = '#ffffff';
      let title = t(zn.name); let ts = 54; g.font = `900 ${ts}px ${FONT}`;
      while (g.measureText(title).width > 560 && ts > 26) { ts -= 4; g.font = `900 ${ts}px ${FONT}`; }
      g.fillText(title, 200, 128);
      g.fillStyle = '#9fd4ff'; g.font = `800 24px ${FONT_EN}`; g.fillText(zn.en, 202, 190);
      g.fillStyle = '#ffe066'; g.font = `900 84px ${FONT_EN}`; g.textAlign = 'center'; g.fillText('↓', 822, 128);
    });
  }
  function doorBandTex(i) {
    return T(512, 96, (g, w, h) => {
      g.fillStyle = '#0c2a58'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff'; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`${t('문')} ${i + 1} · N SEOUL TOWER`, w / 2, h / 2 + 2);
    });
  }

  let doorSideBlockers = [];
  for (let i = 0; i < DOOR_Z.length; i++) {
    const z = DOOR_Z[i];
    const zn = NAMSAN_ZONES[i];
    const prevTheme = prevThemeOf(i);
    const nextTheme = doorWallThemeNext[i];
    // 좌우 칸막이 (아래 테마 + 위 어퍼, 한 그룹 = 컷어웨이 페이드 대상)
    [-1, 1].forEach((s) => {
      const cx = s * sideCX;
      const g = new THREE.Group();
      const lo = new THREE.BoxGeometry(sideW, WALL_H, 0.44); lo.translate(0, WALL_H / 2, 0);
      scaleBoxUV(lo, sideW, WALL_H, 0.44, TILE_W[prevTheme], TILE_H);
      const mPrev = themeMat(prevTheme); const mNext = themeMat(nextTheme);
      g.add(new THREE.Mesh(lo, [mPrev, mPrev, matCap, matCap, mPrev, mNext]));
      const upH = CEIL - WALL_H;
      const up = new THREE.BoxGeometry(sideW, upH, 0.44); up.translate(0, WALL_H + upH / 2, 0);
      scaleBoxUV(up, sideW, upH, 0.44, 4.0, upH);
      const uPrev = upMatOf(prevTheme); const uNext = upMatOf(nextTheme);
      g.add(new THREE.Mesh(up, [uPrev, uPrev, matCap, matCap, uPrev, uNext]));
      const cap = new THREE.BoxGeometry(sideW + 0.04, 0.12, 0.5); cap.translate(0, WALL_H + 0.02, 0);
      g.add(new THREE.Mesh(cap, matBrass));
      g.position.set(cx, 0, z);
      g.userData.noMerge = true;
      root.add(g);
      doorSideBlockers.push(regBlocker(g, cx, z, sideW / 2 + 0.02, 0.26, CEIL, 'doorwall', `door${i + 1}-side${s < 0 ? 'L' : 'R'}`));
      boxCol(cx, z, sideW / 2, 0.28);
    });
    // 개구부 위 헤더 (정적) + 헤더 간판
    root.add(B(openW, CEIL - H.doorH, 0.44, matDark, 0, H.doorH + (CEIL - H.doorH) / 2, z));
    const hTex = doorHeaderTex(i);
    const header = PL(5.0, 1.34, new THREE.MeshBasicMaterial({ map: hTex }), 0, 5.28, z + 0.265, {});
    header.userData.namDoorIdx = i;
    root.add(header);
    root.add(B(5.16, 1.5, 0.08, matDark, 0, 5.28, z + 0.21));
    // 문틀
    root.add(B(0.34, H.doorH + 0.28, 0.62, matSteel, -(H.doorHalfW + 0.03), (H.doorH + 0.28) / 2, z));
    root.add(B(0.34, H.doorH + 0.28, 0.62, matSteel, H.doorHalfW + 0.03, (H.doorH + 0.28) / 2, z));
    root.add(B(openW + 0.4, 0.3, 0.62, matSteel, 0, H.doorH + 0.1, z));
    root.add(B(openW + 5.4, 0.16, 0.2, matSteelDark, 0, H.doorH + 0.28, z + 0.34));
    // 상태등 (빨강 → 초록) + 헤일로
    const lampMat = new THREE.MeshStandardMaterial({ color: '#ff4d4d', emissive: '#ff2d2d', emissiveIntensity: 1.6, roughness: 0.4 });
    root.add(B(1.9, 0.13, 0.12, lampMat, 0, H.doorH + 0.42, z + 0.31));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,70,70,0.95)')), transparent: true, depthWrite: false, opacity: 0.85 }));
    halo.scale.set(2.4, 1.0, 1); halo.position.set(0, H.doorH + 0.43, z + 0.42); root.add(halo);
    // 자동 슬라이딩 유리문 (두 짝)
    const leafW = openW / 2 + 0.04, leafH = H.doorH - 0.02, leafT = 0.12;
    const matGlass = new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.4, roughness: 0.08, metalness: 0.25, envMapIntensity: 1.5, depthWrite: false });
    const bandTex = doorBandTex(i);
    function makeLeaf(side) {
      const g = new THREE.Group();
      const glass = B(leafW - 0.16, leafH - 0.24, 0.05, matGlass, 0, 0, 0); glass.renderOrder = 2; g.add(glass);
      g.add(B(leafW, 0.14, leafT, matSteelDark, 0, leafH / 2 - 0.07, 0));
      g.add(B(leafW, 0.2, leafT, matSteelDark, 0, -leafH / 2 + 0.1, 0));
      g.add(B(0.1, leafH, leafT, matSteelDark, -leafW / 2 + 0.05, 0, 0));
      g.add(B(0.1, leafH, leafT, matSteelDark, leafW / 2 - 0.05, 0, 0));
      g.add(PL(leafW - 0.2, 0.42, new THREE.MeshBasicMaterial({ map: bandTex }), 0, 0.28, 0.075));
      const hx = side < 0 ? leafW / 2 - 0.16 : -leafW / 2 + 0.16;
      g.add(B(0.07, 0.95, 0.09, matSteel, hx, -0.34, 0.08));
      g.userData.namDoorIdx = i;
      return g;
    }
    const leafL = makeLeaf(-1); const leafR = makeLeaf(1);
    const leafY = leafH / 2 + 0.02;
    const leafZ = z + 0.34;
    const baseX = leafW / 2 - 0.01;
    leafL.position.set(-baseX, leafY, leafZ);
    leafR.position.set(baseX, leafY, leafZ);
    leafL.userData.noMerge = true; leafR.userData.noMerge = true;
    root.add(leafL, leafR);
    leafL.traverse((c) => { c.userData.namDoorIdx = i; });
    leafR.traverse((c) => { c.userData.namDoorIdx = i; });

    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.95, depthWrite: false });
    const ring = M(new THREE.PlaneGeometry(2.9, 2.9), ringMat, 0, 0.05, z + 1.9, { rx: -Math.PI / 2 });
    ring.renderOrder = 3; root.add(ring); floorRings.push(ring);

    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: downArrowTex, transparent: true, depthWrite: false, opacity: 0.95 }));
    beacon.scale.set(1.1, 1.1, 1); beacon.position.set(0, 2.9, z + 0.8); beacon.visible = false;
    root.add(beacon); beacons.push(beacon);

    const door = {
      idx: i, no: i + 1, z, unlocked: false, openT: 0, _el: 0,
      leafL, leafR, baseX, lampMat, halo, ring, beacon,
      unlock() {
        if (this.unlocked) return;
        this.unlocked = true; this._el = 0;
        this.lampMat.color.set('#3fe08a'); this.lampMat.emissive.set('#22d47a');
        this.halo.material.map.dispose();
        this.halo.material.map = new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(70,240,150,0.95)'));
        this.halo.material.needsUpdate = true;
        if (this.beacon) this.beacon.visible = false;
        if (this.ring) this.ring.visible = false;
      },
    };
    doors.push(door);
    // 문 잠금 충돌체 (열리면 통과)
    colliders.push({ x: 0, z, hw: H.doorHalfW + 0.05, hd: 0.32, doorIdx: i });
  }
  function prevThemeOf(i) { return ['lobby', 'night', 'lock', 'night', 'lobby'][i]; }

  // ==========================================================================
  // 7. 구역별 테마 소품 (설계도 02-namsan-tower.json 소품 최대한 반영)
  // ==========================================================================
  // ---- 구역 1: 매표·로비 — 안내 데스크, 무인 발권기 2대, N서울타워 대형 모형, 컴퍼스 인레이
  const compassTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(255,214,120,0.9)'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 224, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(120,190,255,0.75)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 196, 0, TAU); g.stroke();
    g.setLineDash([18, 14]); g.strokeStyle = 'rgba(255,214,120,0.7)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 240, 0, TAU); g.stroke(); g.setLineDash([]);
    // 방위 별
    g.save(); g.translate(cx, cy);
    for (let k = 0; k < 4; k++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = k === 0 ? '#ff6b6b' : 'rgba(255,220,140,0.9)';
      g.beginPath(); g.moveTo(0, -176); g.lineTo(20, -24); g.lineTo(0, -8); g.lineTo(-20, -24); g.closePath(); g.fill();
      g.fillStyle = 'rgba(160,210,255,0.75)';
      g.beginPath(); g.moveTo(0, -176); g.lineTo(12, -24); g.lineTo(0, -8); g.lineTo(-12, -24); g.closePath(); g.fill();
    }
    g.restore();
    g.fillStyle = 'rgba(255,240,200,0.95)'; g.font = `900 54px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', cx, cy - 196 + 2);
    g.fillStyle = '#ffffff'; g.font = `900 30px ${FONT}`; g.fillText('N SEOUL TOWER', cx, cy + 96);
    g.fillStyle = '#ffe066'; g.font = `900 26px ${FONT}`; g.fillText('남산타워 전망대', cx, cy + 136);
  });
  const compassDecal = M(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ map: compassTex, transparent: true, opacity: 0.92, depthWrite: false }), 0, 0.028, 2.1, { rx: -Math.PI / 2 });
  compassDecal.renderOrder = 1; root.add(compassDecal);

  // (1a) 전망대 안내 데스크 (왼쪽 로비 포켓)
  function buildInfoDesk(x, z) {
    const g = new THREE.Group();
    g.add(B(3.6, 1.02, 0.9, matNavy, 0, 0.55, 0));
    g.add(B(3.7, 0.08, 1.0, matWhite, 0, 1.1, 0));
    g.add(B(3.2, 0.05, 0.06, basic('#3f9bff'), 0, 0.78, 0.47));
    [-1.6, 1.6].forEach((dx) => g.add(B(0.12, 0.12, 0.78, matSteel, dx, 0.06, 0)));
    // 데스크 전면 간판 (플레이어 쪽 +Z? → +X 쪽 중앙을 향하도록 회전 없이 +Z)
    const signTex = T(1024, 256, (g2, w, h) => {
      const gr = g2.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2447'); gr.addColorStop(0.5, '#15376b'); gr.addColorStop(1, '#0b2447');
      g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#7fc3ff'; g2.lineWidth = 6; g2.strokeRect(6, 6, w - 12, h - 12);
      // N서울타워 로고 실루엣
      g2.fillStyle = '#ffe066'; g2.beginPath(); g2.moveTo(84, 196); g2.lineTo(100, 80); g2.lineTo(124, 80); g2.lineTo(140, 196); g2.closePath(); g2.fill();
      g2.fillStyle = '#ff6b6b'; g2.beginPath(); g2.arc(112, 72, 8, 0, TAU); g2.fill();
      g2.fillStyle = '#ffffff'; g2.font = `900 74px ${FONT}`; g2.textAlign = 'left'; g2.textBaseline = 'middle';
      g2.fillText('전망대 안내 INFORMATION', 176, 104);
      g2.fillStyle = '#ffe066'; g2.font = `900 40px ${FONT_EN}`; g2.fillText('OPEN 10:00 – 23:00', 178, 186);
    });
    g.add(PL(3.3, 0.8, new THREE.MeshBasicMaterial({ map: signTex }), 0, 0.52, 0.455));
    // 데스크 위: 리플릿 스탠드 3개, 태블릿 1대
    [-1.15, -0.55, 0.05].forEach((dx, k) => {
      g.add(B(0.26, 0.32, 0.04, std(['#ff8a3c', '#4f9dff', '#23b26d'][k], 0.6, 0.05), dx, 1.31, 0.1, { rz: -0.2 }));
    });
    g.add(B(0.5, 0.34, 0.05, matDark, 0.95, 1.33, 0.05));
    g.add(PL(0.44, 0.28, basic('#7fb8ff'), 0.95, 1.33, 0.08));
    g.add(B(0.1, 0.16, 0.1, matSteelDark, 0.95, 1.18, 0.05));
    // 미니 현수막
    g.add(PL(1.1, 0.42, new THREE.MeshBasicMaterial({ map: T(512, 192, (g2, w, h) => {
      g2.fillStyle = '#ffd23c'; g2.fillRect(0, 0, w, h);
      g2.fillStyle = '#1a2a5a'; g2.font = `900 44px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('서울 야경 베스트 포토 스팟', w / 2, 62);
      g2.font = `800 32px ${FONT_EN}`; g2.fillText('BEST PHOTO SPOT', w / 2, 132);
    }) }), -0.55, 1.32, -0.2, { ry: 0.12 }));
    g.position.set(x, 0, z);
    root.add(g);
    boxCol(x, z, 1.9, 0.58);
  }
  buildInfoDesk(-6.3, 2.4);

  // (1b) 무인 발권기 2대 (오른쪽 벽)
  function buildKiosk(x, z, ry) {
    const g = new THREE.Group();
    g.add(B(0.85, 1.7, 0.55, std('#eef2f7', 0.4, 0.15), 0, 0.85, 0));
    g.add(B(0.9, 0.12, 0.6, matNavy, 0, 0.06, 0));
    g.add(B(0.9, 0.1, 0.6, basic('#3f9bff'), 0, 1.74, 0));
    g.add(B(0.86, 0.36, 0.06, matDark, 0, 1.2, 0.3));
    const scr = T(512, 768, (g2, w, h) => {
      const gr = g2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d3f8c'); gr.addColorStop(0.5, '#1b74d8'); gr.addColorStop(1, '#dff1ff');
      g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
      g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = `900 48px ${FONT}`; g2.fillText('전망대 입장권', w / 2, 90);
      g2.fillStyle = '#ffe066'; g2.font = `800 34px ${FONT_EN}`; g2.fillText('TICKETS', w / 2, 146);
      g2.fillStyle = '#ffffff'; rr(g2, 46, 226, w - 92, 110, 22); g2.fill();
      g2.fillStyle = '#12356e'; g2.font = `900 44px ${FONT}`; g2.fillText('성인 ADULT', w / 2, 282);
      g2.fillStyle = '#ffe066'; rr(g2, 46, 372, w - 92, 110, 22); g2.fill();
      g2.fillStyle = '#0b2a5e'; g2.fillText('어린이 CHILD', w / 2, 428);
      g2.fillStyle = '#16a567'; rr(g2, 46, 552, w - 92, 120, 26); g2.fill();
      g2.fillStyle = '#ffffff'; g2.font = `900 52px ${FONT}`; g2.fillText('발권하기', w / 2, 614);
    });
    g.add(PL(0.76, 1.26, new THREE.MeshBasicMaterial({ map: scr }), 0, 1.16, 0.281));
    g.add(B(0.3, 0.06, 0.08, matDark, 0, 0.46, 0.29));
    g.position.set(x, 0, z); g.rotation.y = ry;
    root.add(g);
    boxCol(x, z, 0.34, 0.48);
  }
  buildKiosk(8.55, 1.6, -Math.PI / 2); // 화면(local +Z)이 -X(홀 안쪽)를 향함
  buildKiosk(8.55, 3.3, -Math.PI / 2);

  // (1c) N서울타워 대형 모형 (입구 로비 한가운데 오른쪽)
  function buildTowerModel(x, z, scale = 1, baseH = 0.35, withPedestal = true) {
    const g = new THREE.Group();
    if (withPedestal) {
      g.add(CY(0.78, 0.82, baseH, 24, std('#3a4560', 0.3, 0.35), 0, baseH / 2, 0));
      g.add(CY(0.8, 0.8, 0.05, 24, matBrass, 0, baseH + 0.02, 0));
    }
    const y0 = withPedestal ? baseH : 0;
    g.add(CY(0.24, 0.34, 1.05 * scale, 16, std('#d9dee6', 0.4, 0.3), 0, y0 + 0.52 * scale, 0));
    g.add(CY(0.46, 0.42, 0.26 * scale, 20, std('#e8edf5', 0.35, 0.35), 0, y0 + 1.12 * scale, 0));
    const winMat = basic('#ffd88a');
    g.add(CY(0.435, 0.435, 0.11 * scale, 20, winMat, 0, y0 + 1.12 * scale, 0));
    g.add(CY(0.16, 0.22, 0.32 * scale, 14, std('#d9dee6', 0.4, 0.3), 0, y0 + 1.42 * scale, 0));
    g.add(CY(0.05, 0.09, 0.5 * scale, 10, std('#c9d2dc', 0.35, 0.5), 0, y0 + 1.82 * scale, 0));
    g.add(SP(0.06, new THREE.MeshStandardMaterial({ color: '#ff5f6d', emissive: '#ff3b4d', emissiveIntensity: 1.8, roughness: 0.4 }), 0, y0 + 2.1 * scale, 0));
    if (withPedestal) {
      const plate = T(512, 128, (g2, w, h) => {
        g2.fillStyle = '#101c38'; g2.fillRect(0, 0, w, h);
        g2.strokeStyle = '#e7c56a'; g2.lineWidth = 5; g2.strokeRect(5, 5, w - 10, h - 10);
        g2.fillStyle = '#ffe066'; g2.font = `900 46px ${FONT_EN}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
        g2.fillText('N SEOUL TOWER', w / 2, 46);
        g2.fillStyle = '#ffffff'; g2.font = `900 32px ${FONT}`; g2.fillText('남산타워', w / 2, 94);
      });
      g.add(PL(1.2, 0.3, new THREE.MeshBasicMaterial({ map: plate }), 0, 0.19, 0.815));
    }
    g.position.set(x, 0, z);
    root.add(g);
    return g;
  }
  const towerG = buildTowerModel(4.7, 6.8, 1.0, 0.35, true);
  towerG.userData.noMerge = true;
  regBlocker(towerG, 4.7, 6.8, 0.45, 0.45, 2.6, 'prop', 'tower-model');
  circleCol(4.7, 6.8, 0.8);
  towerG.traverse((o) => { o.userData.noMerge = true; });

  // ==========================================================================
  // 8. 구역 3: 사랑의 자물쇠 벽 (왼쪽 외벽 설치물 + 자물쇠 달기 받침대)
  // ==========================================================================
  function drawLockPanel(g, w, h, zLen) {
    // 큰 자물쇠 패널 (실사풍 — 촘촘한 자물쇠 + 하트 태그 + 가운데 문구)
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1a0b2a'); bg.addColorStop(0.5, '#33143f'); bg.addColorStop(1, '#1a0b2a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(180,200,230,0.10)';
    for (let x = 0; x < w; x += 26) g.fillRect(x, 0, 3, h);
    for (let y = 0; y < h; y += 26) g.fillRect(0, y, w, 3);
    const r = rng32(77);
    const PAL = [['#ffeaa0', '#d19a2e', '#8a5f14'], ['#f4f7fc', '#9daac0', '#5c6980'], ['#ffa6cf', '#dd4f93', '#8c2458'], ['#ff8e8e', '#c53333', '#6e1414'], ['#9beeff', '#2f9fc7', '#155a78'], ['#9df3bc', '#2aa970', '#0f5f3c'], ['#d3b8ff', '#7c4fd8', '#40267a'], ['#ffc28a', '#d17c2a', '#7a4110']];
    for (let i = 0; i < 170; i++) {
      const x = 20 + r() * (w - 40), y = 30 + r() * (h - 60), s = 34 + r() * 46;
      drawPadlock(g, x, y, s, (r() - 0.5) * 0.7, PAL[Math.floor(r() * PAL.length)]);
    }
    for (let i = 0; i < 36; i++) drawHeart(g, 20 + r() * (w - 40), 20 + r() * (h - 40), 16 + r() * 24, i % 3 === 0 ? '#ff5f8f' : i % 3 === 1 ? '#ffb3cc' : '#ffd23c');
    // 가운데 큰 하트 프레임 + 문구
    g.save(); g.translate(w / 2, h * 0.52);
    g.fillStyle = 'rgba(60,10,50,0.78)'; rr(g, -190, -74, 380, 148, 26); g.fill();
    g.strokeStyle = '#ff7fb0'; g.lineWidth = 6; rr(g, -190, -74, 380, 148, 26); g.stroke();
    drawHeart(g, 0, -20, 46, '#ff4f86');
    g.fillStyle = '#ffffff'; g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('함께 걸어요 ♥', 0, 42);
    g.restore();
  }
  function buildLockInstall(z0, z1, withSign) {
    const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2;
    const panelH = 3.1, panelY = 0.18 + panelH / 2;
    const pTex = T(Math.round(len * 260), Math.round(panelH * 260), (g, w, h) => drawLockPanel(g, w, h, len));
    root.add(PL(len, panelH, new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.7, metalness: 0.25, emissive: 0xffffff, emissiveMap: pTex, emissiveIntensity: 0.32 }), -OX + 0.14, panelY, zc, { ry: Math.PI / 2 }));
    // 검정 스틸 프레임
    root.add(B(0.16, 0.18, len + 0.3, matSteelDark, -OX + 0.16, 0.12, zc));
    root.add(B(0.16, 0.18, len + 0.3, matSteelDark, -OX + 0.16, 0.18 + panelH + 0.08, zc));
    root.add(B(0.16, panelH + 0.3, 0.2, matSteelDark, -OX + 0.16, panelY, z0));
    root.add(B(0.16, panelH + 0.3, 0.2, matSteelDark, -OX + 0.16, panelY, z1));
    if (withSign) {
      const signTex = T(1024, 192, (g, w, h) => {
        g.fillStyle = '#12294d'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#ff7fb0'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#ffffff'; g.font = `900 84px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('LOVE LOCK', w * 0.30, h / 2 + 4);
        g.fillStyle = '#ff9fc6'; g.font = `900 72px ${FONT}`;
        g.fillText('사랑의 자물쇠', w * 0.72, h / 2 + 4);
      });
      root.add(PL(4.6, 0.86, new THREE.MeshBasicMaterial({ map: signTex }), -OX + 0.16, 0.18 + panelH + 0.62, zc, { ry: Math.PI / 2 }));
      // 핑크 네온 라인
      root.add(B(0.1, 0.08, 4.7, basic('#ff6fa5'), -OX + 0.2, 0.18 + panelH + 1.1, zc));
      const glowPink = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,120,180,0.85)')), transparent: true, depthWrite: false, opacity: 0.55, blending: THREE.AdditiveBlending }));
      glowPink.scale.set(5.0, 2.2, 1); glowPink.position.set(-OX + 0.6, 0.18 + panelH + 0.7, zc); root.add(glowPink);
    }
  }
  buildLockInstall(-18.5, -19.95, false);
  buildLockInstall(-20.45, -26.0, true);

  // 자물쇠 달기 받침대
  {
    const g = new THREE.Group();
    g.add(CY(0.26, 0.3, 0.9, 12, matSteelDark, 0, 0.45, 0));
    g.add(CY(0.34, 0.34, 0.08, 16, matBrass, 0, 0.94, 0));
    const lockC = document.createElement('canvas'); lockC.width = lockC.height = 128;
    const lg = lockC.getContext('2d'); drawPadlock(lg, 64, 66, 74, -0.1, ['#ffa6cf', '#dd4f93', '#8c2458']);
    const ltx = new THREE.CanvasTexture(lockC); ltx.colorSpace = THREE.SRGBColorSpace; textures.push(ltx);
    g.add(PL(0.5, 0.5, new THREE.MeshBasicMaterial({ map: ltx, transparent: true }), 0, 1.24, 0.02));
    g.position.set(-9.0, 0, -21.8);
    root.add(g);
    circleCol(-9.0, -21.8, 0.34);
  }

  // ==========================================================================
  // 9. 구역 2: 서울 야경 포토 스팟 (유리 앞 포켓) · 서울 명소 안내판(구역 4)
  // ==========================================================================
  function floorDecal(x, z, size, tex) {
    const m = M(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false }), x, 0.03, z, { rx: -Math.PI / 2 });
    m.renderOrder = 1; root.add(m);
  }
  const photoTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(120,210,255,0.9)'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, 210, 0, TAU); g.stroke();
    g.setLineDash([22, 16]); g.strokeStyle = 'rgba(255,214,120,0.8)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 176, 0, TAU); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(8,22,48,0.72)'; rr(g, cx - 150, cy - 52, 300, 104, 22); g.fill();
    g.fillStyle = '#ffffff'; g.font = `900 46px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PHOTO SPOT', cx, cy - 18);
    g.fillStyle = '#ffe066'; g.font = `900 34px ${FONT}`; g.fillText('서울 야경 포토 스팟', cx, cy + 28);
  });
  floorDecal(6.55, -7.8, 1.8, photoTex);

  // 서울 명소 안내판 (구역 4 왼쪽 외벽)
  {
    const tx = T(1024, 512, (g, w, h) => {
      g.fillStyle = '#0d1730'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4f7cff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#ffe066'; g.font = `900 52px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('서울 명소 안내도', 34, 54);
      g.fillStyle = '#9fd4ff'; g.font = `800 28px ${FONT_EN}`; g.fillText('SEOUL LANDMARKS GUIDE', 420, 56);
      // 한강
      g.fillStyle = '#1b5fb0'; g.beginPath(); g.moveTo(30, 330); g.quadraticCurveTo(360, 270, 560, 320); g.quadraticCurveTo(780, 366, 1000, 300); g.lineTo(1000, 356); g.quadraticCurveTo(760, 420, 540, 372); g.quadraticCurveTo(340, 326, 30, 388); g.closePath(); g.fill();
      g.fillStyle = '#cfe8ff'; g.font = `800 26px ${FONT}`; g.fillText('한강 HANGANG', 600, 352);
      // 남산 · N서울타워
      g.fillStyle = '#1d3a63'; g.beginPath(); g.moveTo(150, 280); g.quadraticCurveTo(250, 170, 350, 280); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(244, 120, 12, 90);
      g.fillStyle = '#ffe066'; g.fillRect(236, 146, 28, 14);
      g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(250, 114, 7, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.font = `900 30px ${FONT}`; g.fillText('남산 N서울타워', 180, 204);
      // 경복궁
      g.fillStyle = '#c9483a'; g.fillRect(600, 170, 130, 60); g.fillStyle = '#2f4258'; g.beginPath(); g.moveTo(580, 172); g.lineTo(750, 172); g.lineTo(710, 128); g.lineTo(620, 128); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.font = `900 28px ${FONT}`; g.fillText('경복궁', 640, 262);
      // 63빌딩 · 롯데월드타워
      g.fillStyle = '#d8a63a'; g.beginPath(); g.moveTo(860, 250); g.lineTo(876, 128); g.lineTo(892, 128); g.lineTo(908, 250); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillText('63빌딩', 848, 278);
      g.fillStyle = '#7fb0ea'; g.beginPath(); g.moveTo(340, 300); g.lineTo(352, 150); g.lineTo(364, 150); g.lineTo(376, 300); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillText('롯데월드타워', 320, 458);
      g.fillStyle = '#7ff0bd'; g.font = `900 40px ${FONT}`; g.fillText('다음 목적지: 경복궁 궁궐 실내관 →', 34, h - 40);
    });
    const g = new THREE.Group();
    g.add(B(0.16, 2.1, 4.2, matDark, -OX + 0.1, 2.1, -36.4));
    g.add(PL(4.0, 1.96, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.35 }), -OX + 0.19, 2.1, -36.4, { ry: Math.PI / 2 }));
    root.add(g);
  }

  // ==========================================================================
  // 10. 구역 4: 고배율 망원경 2대
  // ==========================================================================
  function buildTelescope(x, z, ry) {
    const g = new THREE.Group();
    g.add(CY(0.3, 0.34, 0.08, 16, matSteelDark, 0, 0.04, 0));
    g.add(CY(0.07, 0.1, 1.0, 12, matSteel, 0, 0.55, 0));
    g.add(B(0.26, 0.12, 0.14, matSteelDark, 0, 1.1, 0));
    // 관 (15° 위로 기울여 유리를 향함)
    const tube = new THREE.Group();
    tube.add(CY(0.085, 0.095, 0.86, 16, std('#c9d2dc', 0.28, 0.6), 0, 0, 0, { rx: Math.PI / 2 }));
    tube.add(CY(0.11, 0.11, 0.12, 16, matSteelDark, 0, 0, 0.42, { rx: Math.PI / 2 }));
    tube.add(CY(0.1, 0.1, 0.06, 16, basic('#8fe6ff'), 0, 0, -0.44, { rx: Math.PI / 2 }));
    tube.position.set(0, 1.24, 0); tube.rotation.x = -0.26; tube.rotation.y = 0;
    g.add(tube);
    // 동전 투입 스티커
    const st = T(256, 256, (g2, w, h) => {
      g2.fillStyle = '#ffd23c'; g2.beginPath(); g2.arc(w / 2, h / 2, 118, 0, TAU); g2.fill();
      g2.fillStyle = '#1a2a5a'; g2.font = `900 46px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('망원경', w / 2, 78); g2.font = `900 62px ${FONT_EN}`; g2.fillText('100원', w / 2, 148);
      g2.font = `800 34px ${FONT}`; g2.fillText('· 500원 ·', w / 2, 204);
    });
    g.add(PL(0.42, 0.42, new THREE.MeshBasicMaterial({ map: st, transparent: true }), 0, 0.62, 0.11, { ry: 0 }));
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    root.add(g);
    circleCol(x, z, 0.42);
  }
  buildTelescope(8.15, -30.2, Math.PI / 2 + 0.35);
  buildTelescope(8.15, -34.6, Math.PI / 2 + 0.3);

  // ==========================================================================
  // 11. 구역 5: 기념품 매대(진열 선반) + 특설 매대(타워 미니어처)
  // ==========================================================================
  function buildShelves(x, zc, len) {
    const g = new THREE.Group();
    const depth = 1.3;
    // 등판 + 좌우 옆판 + 선반판 + 진열 상품
    g.add(B(0.16, 2.36, len, std('#f5f3ef', 0.55, 0.05), -depth / 2 + 0.08, 1.18, 0));
    g.add(B(depth, 2.36, 0.1, std('#f5f3ef', 0.55, 0.05), 0, 1.18, -len / 2 + 0.05));
    g.add(B(depth, 2.36, 0.1, std('#f5f3ef', 0.55, 0.05), 0, 1.18, len / 2 - 0.05));
    g.add(B(depth + 0.08, 0.16, len + 0.08, std('#b98a5a', 0.6, 0.05), 0, 0.08, 0));
    const items = ['#e8554d', '#2f7df6', '#f5a524', '#23b26d', '#8b5cf6', '#ec4f96', '#ffd23c'];
    const shelfY = [0.52, 1.08, 1.64, 2.1];
    shelfY.forEach((sy, r) => {
      g.add(B(depth - 0.16, 0.06, len - 0.2, std('#b98a5a', 0.55, 0.05), 0.06, sy, 0));
      const n = Math.round(len / 0.62);
      for (let k = 0; k < n; k++) {
        const pz = -len / 2 + 0.34 + k * ((len - 0.68) / Math.max(1, n - 1));
        const kind = (k + r) % 4;
        if (kind === 0) { // 타워 미니어처
          g.add(CY(0.07, 0.1, 0.2, 10, std('#d9dee6', 0.4, 0.3), 0.2, sy + 0.14, pz));
          g.add(CY(0.12, 0.12, 0.05, 12, basic('#ffd88a'), 0.2, sy + 0.24, pz));
          g.add(CY(0.025, 0.03, 0.16, 8, std('#c9d2dc', 0.4, 0.4), 0.2, sy + 0.32, pz));
        } else if (kind === 1) { // 스노우볼
          g.add(CY(0.11, 0.13, 0.08, 12, std('#3a4560', 0.4, 0.3), 0.2, sy + 0.07, pz));
          g.add(SP(0.13, new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.2 }), 0.2, sy + 0.2, pz));
          g.add(SP(0.05, basic('#ffffff'), 0.2, sy + 0.2, pz));
        } else if (kind === 2) { // 엽서 세트
          g.add(B(0.22, 0.26, 0.04, std(items[(k + r) % items.length], 0.55, 0.05), 0.16, sy + 0.16, pz, { rz: -0.2 }));
        } else { // 머그컵 / 봉제인형
          g.add(CY(0.07, 0.06, 0.16, 12, std(items[(k + 2 + r) % items.length], 0.5, 0.1), 0.2, sy + 0.11, pz));
        }
      }
    });
    // 상단 간판 (발광)
    const gs = T(1024, 192, (g2, w, h) => {
      g2.fillStyle = '#12294d'; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = '#ffd23c'; g2.lineWidth = 8; g2.strokeRect(8, 8, w - 16, h - 16);
      g2.fillStyle = '#ffe066'; g2.font = `900 86px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText('기념품 · GIFT SHOP', w / 2, h / 2 + 4);
    });
    g.add(PL(len * 0.92, 0.86, new THREE.MeshBasicMaterial({ map: gs }), depth / 2 - 0.01, 2.75, 0, { ry: Math.PI / 2 }));
    g.position.set(x, 0, zc);
    root.add(g);
    boxCol(x, zc, 0.8, len / 2 + 0.06);
  }
  buildShelves(-8.8, -45.6, 5.2);

  function buildGiftTable(x, z) {
    const g = new THREE.Group();
    g.add(B(2.4, 0.86, 1.0, matWhite, 0, 0.43, 0));
    g.add(B(2.5, 0.08, 1.1, std('#dff1ff', 0.12, 0.2, { transparent: true, opacity: 0.35 }), 0, 0.94, 0));
    g.add(B(2.34, 0.05, 0.06, basic('#ffe9b8'), 0, 0.9, 0.47));
    [-1.1, 1.1].forEach((dx) => g.add(B(0.1, 0.1, 0.9, matDark, dx, 0.05, 0)));
    // 미니 타워 모형 1.2m
    const tm = buildTowerModel(0, 0, 0.52, 0, false);
    tm.position.set(0, 0.98, 0);
    g.add(tm);
    // 스노우볼 3개 · 엽서 랙
    [[-0.85, 0.28], [-0.62, -0.3], [0.85, 0.25]].forEach(([dx, dz], k) => {
      g.add(CY(0.1, 0.12, 0.08, 12, std('#3a4560', 0.4, 0.3), dx, 1.03, dz));
      g.add(SP(0.12, new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55, roughness: 0.08 }), dx, 1.16, dz));
    });
    g.add(B(0.34, 0.3, 0.05, std('#ff8a3c', 0.5, 0.05), -0.42, 1.14, 0.36, { rx: -0.25 }));
    g.add(B(0.34, 0.3, 0.05, std('#4f9dff', 0.5, 0.05), -0.42, 1.14, 0.2, { rx: -0.25 }));
    g.position.set(x, 0, z);
    root.add(g);
    boxCol(x, z, 1.3, 0.6);
    regBlocker(g, x, z, 1.25, 0.55, 2.1, 'prop', 'gift-table');
  }
  buildGiftTable(5.2, -47.6);

  // EXIT 안내 바닥 데칼 (문 5 앞)
  const exitTex = T(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(95,230,255,0.9)'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, 210, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(8,22,48,0.7)'; rr(g, cx - 190, cy - 62, 380, 124, 24); g.fill();
    g.fillStyle = '#ffe066'; g.font = `900 62px ${FONT_EN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EXIT → 경복궁', cx, cy - 2);
    g.fillStyle = '#ffffff'; g.font = `800 32px ${FONT_EN}`; g.fillText('GATE 5 · NEXT: GYEONGBOKGUNG', cx, cy + 42);
  });
  floorDecal(0, -48.9, 2.2, exitTex);

  // ==========================================================================
  // 12. 포털 방 — '🌀 경복궁 궁궐 실내관으로 이동!' (z -50 ~ -56.6)
  // ==========================================================================
  const portal = new THREE.Group();
  {
    const portalBackTex = T(1024, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a1024'); sky.addColorStop(0.5, '#241b48'); sky.addColorStop(1, '#4a2a4e');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      const r = rng32(909);
      for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.beginPath(); g.arc(r() * w, r() * h * 0.55, 0.5 + r() * 1.7, 0, TAU); g.fill(); }
      // 경복궁 처마 실루엣 (기와 지붕 + 단청 기둥)
      g.fillStyle = '#1a1030'; g.fillRect(0, 400, w, 112);
      g.fillStyle = '#2b1c3c'; g.beginPath(); g.moveTo(80, 400); g.lineTo(w - 80, 400); g.lineTo(w - 190, 296); g.lineTo(190, 296); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,205,120,0.55)'; g.lineWidth = 5;
      for (let x = 190; x <= w - 190; x += 26) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x - 14, 398); g.stroke(); }
      g.fillStyle = '#8f3324'; g.fillRect(190, 400, 26, 100); g.fillRect(w - 216, 400, 26, 100); g.fillRect(w / 2 - 13, 400, 26, 100);
      g.fillStyle = '#c9483a'; g.fillRect(150, 392, w - 300, 16);
      g.fillStyle = '#2b1c3c'; g.fillRect(380, 400, 264, 112);
      g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(w / 2, 456, 26, 0, TAU); g.fill();
      g.fillStyle = '#2b1c3c'; g.beginPath(); g.arc(w / 2, 450, 13, 0, TAU); g.fill();
      g.fillStyle = 'rgba(30,16,40,0.82)'; g.fillRect(0, 0, w, 92);
      g.fillStyle = '#ffffff'; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('경복궁 궁궐 실내관', w / 2, 38);
      g.fillStyle = '#ffd98a'; g.font = `800 24px ${FONT_EN}`; g.fillText('GYEONGBOKGUNG PALACE INDOOR HALL', w / 2, 74);
    });
    root.add(PL(19.6, 6.2, new THREE.MeshBasicMaterial({ map: portalBackTex }), 0, 3.2, BACK_Z + 0.21));
    // 포털 소용돌이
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
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 246, 0, TAU); g.fill();
    });
    const ringMatP = new THREE.MeshStandardMaterial({ color: '#0b2f5c', emissive: '#36e2ff', emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.5 });
    const portalRing = M(new THREE.TorusGeometry(2.35, 0.17, 14, 64), ringMatP, 0, 3.0, -55.35);
    portal.add(portalRing);
    portal.add(M(new THREE.TorusGeometry(2.62, 0.06, 10, 64), basic('#bfefff'), 0, 3.0, -55.35));
    const swirlMat = new THREE.MeshBasicMaterial({ map: swirlTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const portalSwirl = M(new THREE.CircleGeometry(2.25, 64), swirlMat, 0, 3.0, -55.5);
    portal.add(portalSwirl);
    const padTex = T(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      g.save(); g.shadowColor = '#1f9bff'; g.shadowBlur = 20;
      g.strokeStyle = '#0d86ff'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 216, 0, TAU); g.stroke();
      g.setLineDash([26, 18]); g.lineWidth = 9; g.strokeStyle = '#1b5fd6'; g.beginPath(); g.arc(cx, cy, 168, 0, TAU); g.stroke(); g.setLineDash([]);
      g.lineWidth = 6; g.strokeStyle = '#3aa4ff'; g.beginPath(); g.arc(cx, cy, 96, 0, TAU); g.stroke();
      g.restore();
    });
    const padMat = new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.3, depthWrite: false });
    const portalPad = M(new THREE.PlaneGeometry(5.6, 5.6), padMat, 0, 0.045, -54.2, { rx: -Math.PI / 2 });
    portalPad.renderOrder = 5; portal.add(portalPad);
    [-3.2, 3.2].forEach((x) => {
      portal.add(B(0.46, 4.4, 0.46, matSteelDark, x, 2.2, -55.35));
      portal.add(B(0.1, 4.0, 0.1, basic('#3fd8ff'), x, 2.2, -55.11));
    });
    const labelText = String(t(NAMSAN_PORTAL.label.ko)).replace(/^🌀\s*/, '');
    const portalLabel = makeLabelSprite(labelText, { bg: '#0b2a5e', color: '#ffffff', border: '#4fe8ff', fontSize: 56, scale: 0.95, cap: { maxH: 0.13, maxW: 0.64 } });
    portalLabel.position.set(0, 5.05, -54.2);
    portalLabel.visible = false;
    portal.add(portalLabel);
    const portalLight = new THREE.PointLight(0x49dcff, 0.5, 20, 2); portalLight.position.set(0, 3.3, -53.6); portalLight.visible = false; portal.add(portalLight);
    root.add(portal);
    portal.traverse((o) => { o.userData.namPortal = true; });
    portal.userData.portal = { ringMatP, swirlMat, padMat, portalLight, portalLabel, portalSwirl, portalPad, portalRing };
    portal.traverse((o) => { o.userData.noMerge = true; });
    colliders.push({ x: -3.2, z: -55.35, r: 0.42 }, { x: 3.2, z: -55.35, r: 0.42 });
  }
  const portalRefs = portal.userData.portal;

  // ==========================================================================
  // 13. 조명 · 환경맵
  // ==========================================================================
  const playerLight = new THREE.PointLight(0xfff0d0, 26, 17, 2);
  playerLight.position.set(0, 4.4, 2.0);
  root.add(playerLight);
  // 사랑의 자물쇠 핑크 글로우 (실제 포인트 조명 대신 발광 스프라이트로 가볍게)
  const pinkGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexCanvas(128, 'rgba(255,127,176,0.8)')), transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending }));
  pinkGlow.scale.set(9, 5, 1); pinkGlow.position.set(-8.6, 2.2, -22.4); root.add(pinkGlow);

  const envCanvas = document.createElement('canvas'); envCanvas.width = 512; envCanvas.height = 256;
  {
    const eg = envCanvas.getContext('2d');
    const egr = eg.createLinearGradient(0, 0, 0, 256);
    egr.addColorStop(0, '#050b1c'); egr.addColorStop(0.42, '#122a58'); egr.addColorStop(0.5, '#3b4a7a'); egr.addColorStop(0.55, '#1c2a49'); egr.addColorStop(1, '#0a1220');
    eg.fillStyle = egr; eg.fillRect(0, 0, 512, 256);
    eg.fillStyle = 'rgba(255,220,140,0.9)';
    for (let i = 0; i < 22; i++) eg.fillRect(10 + i * 23, 120 + (i % 3) * 4, 12, 4);
    eg.fillStyle = 'rgba(120,200,255,0.5)'; eg.fillRect(0, 132, 512, 5);
  }
  const envMap = new THREE.CanvasTexture(envCanvas);
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  envMap.colorSpace = THREE.SRGBColorSpace;
  textures.push(envMap);

  // ==========================================================================
  // 14. 경계 · 스폰
  // ==========================================================================
  const bounds = { minX: -9.35, maxX: 9.35, minZ: -54.7, maxZ: 13.0 };
  const spawn = { x: 0, z: 3.6, ry: Math.PI };

  // ==========================================================================
  // 15. 바닥 불빛 화살표 — 미로 코너를 따라가는 BFS 경로 (단계 0..5)
  // ==========================================================================
  const GRID = 0.3, BR = 0.66;
  function computePath(from, to) {
    const x0 = -9.6, z0 = 13.9, x1 = 9.6, z1 = -54.9;
    const nx = Math.round((x1 - x0) / GRID) + 1, nz = Math.round((z0 - z1) / GRID) + 1; // ix→x, iz→z (iz 0 = z0 상단)
    const N = nx * nz;
    const blocked = new Uint8Array(N);
    const zOf = (iz) => z0 - iz * GRID;
    const xOf = (ix) => x0 + ix * GRID;
    // 통행 불가 칸 (모든 충돌체 + 이동 경계)
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x = xOf(ix), z = zOf(iz);
      if (x < -9.35 + BR || x > 9.35 - BR || z < -54.7 + BR || z > 13.0 - BR) blocked[iz * nx + ix] = 1;
    }
    for (const c of colliders) {
      if (c.doorIdx != null) continue; // 문 개구부는 경로에서 통과 가능
      if (c.r != null) {
        const ix0 = Math.max(0, Math.floor((c.x - c.r - BR - x0) / GRID)), ix1 = Math.min(nx - 1, Math.ceil((c.x + c.r + BR - x0) / GRID));
        const iz0 = Math.max(0, Math.floor((z0 - (c.z + c.r + BR)) / GRID)), iz1 = Math.min(nz - 1, Math.ceil((z0 - (c.z - c.r - BR)) / GRID));
        for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
          if (Math.hypot(xOf(ix) - c.x, zOf(iz) - c.z) < c.r + BR) blocked[iz * nx + ix] = 1;
        }
      } else {
        const ix0 = Math.max(0, Math.floor((c.x - c.hw - BR - x0) / GRID)), ix1 = Math.min(nx - 1, Math.ceil((c.x + c.hw + BR - x0) / GRID));
        const iz0 = Math.max(0, Math.floor((z0 - (c.z + c.hd + BR)) / GRID)), iz1 = Math.min(nz - 1, Math.ceil((z0 - (c.z - c.hd - BR)) / GRID));
        for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
          if (Math.abs(xOf(ix) - c.x) < c.hw + BR && Math.abs(zOf(iz) - c.z) < c.hd + BR) blocked[iz * nx + ix] = 1;
        }
      }
    }
    const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
    // 장애물까지의 거리(칸) — 통로 가운데로 경로가 지나가도록 가중치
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
    const cell = (p) => [Math.max(0, Math.min(nx - 1, Math.round((p.x - x0) / GRID))), Math.max(0, Math.min(nz - 1, Math.round((z0 - p.z) / GRID)))];
    const freeCell = (cx, cz) => {
      if (!blocked[cz * nx + cx]) return [cx, cz];
      for (let r = 1; r <= 10; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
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
    // Dijkstra (가중치 = 1 + 통로 가장자리 페널티)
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
    // 방향이 바뀌는 지점만 남기기
    const simp = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = simp[simp.length - 1], b = pts[i], c2 = pts[i + 1];
      const d1x = Math.sign(Math.round((b.x - a.x) * 10)), d1z = Math.sign(Math.round((b.z - a.z) * 10));
      const d2x = Math.sign(Math.round((c2.x - b.x) * 10)), d2z = Math.sign(Math.round((c2.z - b.z) * 10));
      if (d1x !== d2x || d1z !== d2z) simp.push(b);
    }
    simp.push(pts[pts.length - 1]);
    // 직선 가시성으로 불필요한 꺾임 제거 (벽 여유 2칸 미만이면 막힘 처리)
    const los = (a, b) => {
      const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.ceil(d / 0.15);
      for (let k = 1; k < n; k++) {
        const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
        const ix = Math.round((x - x0) / GRID), iz = Math.round((z0 - z) / GRID);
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

  // 경로 → 화살표 배치 (구간별)
  const segArrows = []; // segArrows[stage] = [mesh...]
  const pathInfo = [];
  NAMSAN_GOALS.forEach((gl, stage) => {
    const poly = computePath(gl.from, gl.to);
    pathInfo.push(poly ? { ok: true, pts: poly.length, len: +poly.reduce((s, p, i) => i ? s + Math.hypot(p.x - poly[i - 1].x, p.z - poly[i - 1].z) : 0, 0).toFixed(1) } : { ok: false });
    const arr = [];
    if (poly) {
      const SPACING = 1.28, SIZE = 0.76, LANE = 0.6;
      let carry = 0.5;
      for (let i = 1; i < poly.length; i++) {
        const a = poly[i - 1], b = poly[i];
        const dx = b.x - a.x, dz = b.z - a.z, segLen = Math.hypot(dx, dz);
        if (segLen < 0.05) continue;
        const ux = dx / segLen, uz = dz / segLen;
        const px = -uz, pz = ux; // 좌우 법선
        let d = carry;
        while (d < segLen - 0.2) {
          const cx = a.x + ux * d, cz = a.z + uz * d;
          [-1, 1].forEach((lane) => {
            const mat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.95, depthWrite: false });
            const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mat);
            m.rotation.order = 'YXZ';
            m.rotation.x = -Math.PI / 2;
            m.rotation.y = Math.atan2(-ux, -uz);
            m.position.set(cx + px * LANE * lane, 0.06, cz + pz * LANE * lane);
            m.renderOrder = 4; m.visible = false;
            m.userData.baseY = 0.06; m.userData.k = Math.round(d);
            m.userData.noMerge = true;
            root.add(m); arr.push(m);
          });
          d += SPACING;
        }
        carry = d - segLen;
      }
    }
    segArrows.push(arr);
  });

  // ==========================================================================
  // 16. 정적 메시 재질별 병합 (성능 — 컷어웨이 벽·문·화살표·스프라이트는 제외)
  // ==========================================================================
  const dynamicRoots = new Set([portal, ...doors.flatMap((d) => [d.leafL, d.leafR, d.ring, d.beacon, d.halo]), ...blockers.map((b) => b.group)]);
  (function mergeStaticByMaterial() {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isSprite || o.isInstancedMesh) return;
      if (Array.isArray(o.material)) return;
      if (o.userData && (o.userData.noMerge || o.userData.namDoorIdx != null || o.userData.namPortal)) return;
      let p = o; let skip = false;
      while (p && p !== root) { if (p.userData && (p.userData.noMerge || p.userData.namPortal)) { skip = true; break; } if (dynamicRoots.has(p)) { skip = true; break; } p = p.parent; }
      if (skip) return;
      if (o.material.map === arrowTex || o.material.map === ringTex || o.material.map === compassTex || o.material.map === photoTex || o.material.map === exitTex) return;
      const mat = o.material;
      if (!buckets.has(mat.uuid)) buckets.set(mat.uuid, { mat, meshes: [] });
      buckets.get(mat.uuid).meshes.push(o);
    });
    const v = new THREE.Vector3();
    for (const { mat, meshes } of buckets.values()) {
      if (meshes.length < 2) continue;
      if (meshes.some((m) => !m.geometry.attributes.uv || !m.geometry.attributes.normal)) continue;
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
      merged.receiveShadow = true; merged.name = 'merged';
      merged.userData.mergedStatic = true;
      root.add(merged);
      meshes.forEach((m) => { if (m.parent) m.parent.remove(m); });
    }
  })();

  // ==========================================================================
  // 17. 업데이트 — 문 열림 · 화살표 물결 · 포털 · 컷어웨이 페이드
  // ==========================================================================
  let fidsAcc = 0;
  let portalOn = false;
  let lastCam = null;
  let viewBlockInfo = { blockers: 0, collapsed: 0, total: blockers.length };
  let overview = false;

  function segHitsBox(cx, cz, ax, az, b) {
    // 2D 선분 (camera→avatar) vs AABB (b.hw, b.hd) — Liang–Barsky, 진입 t 반환 (없으면 -1)
    const dx = ax - cx, dz = az - cz;
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dz, dz];
    const q = [cx - (b.x - b.hw), (b.x + b.hw) - cx, cz - (b.z - b.hd), (b.z + b.hd) - cz];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return -1; continue; }
      const r = q[i] / p[i];
      if (p[i] < 0) { if (r > t1) return -1; if (r > t0) t0 = r; }
      else { if (r < t0) return -1; if (r < t1) t1 = r; }
    }
    return t0;
  }
  function computeBlocked(cam, px, pz) {
    const out = [];
    if (!cam) return out;
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    if (cy <= WALL_H + 0.1) return out;
    // 카메라→아바타(몸통 0.5 / 1.25 / 1.8m) 시선이 벽에 가리면 컷어웨이
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i];
      // 대략 거리 컷
      if (Math.abs(b.x - px) > 14 || Math.abs(b.z - pz) > 16) continue;
      const t = segHitsBox(cx, cz, px, pz, b);
      if (t < 0) continue;
      const yLow = cy + (0.55 - cy) * t;
      const yMid = cy + (1.25 - cy) * t;
      if (Math.min(yMid, yLow + 0.55) < b.H * 0.96 && yMid < b.H * 0.96) out.push(i);
    }
    return out;
  }
  function checkViewBlockers(cam, px, pz) {
    // 실제 컷어웨이 반영 후 '가시(불투명)' 차단 벽 수 — 0이면 OK
    const idx = computeBlocked(cam, px, pz);
    let opaque = 0, collapsed = 0;
    for (let i = 0; i < blockers.length; i++) {
      if (blockers[i].f < 0.5) collapsed++;
    }
    for (const i of idx) { if (blockers[i].f >= 0.5) opaque++; }
    return { blockers: opaque, rayBlocked: idx.length, collapsed };
  }

  function update(dt, time, camera, px, pz) {
    if (camera) lastCam = camera;
    if (px != null) root.userData.namsanAvatarPos = { x: px, z: pz };
    // 문 열림 애니메이션 + 상태등/링/비콘
    const activeIdx = doors.findIndex((d) => !d.unlocked);
    const activeSeg = activeIdx < 0 ? doors.length : activeIdx;
    doors.forEach((d, i) => {
      if (d.unlocked && d.openT < 1) {
        d._el += dt;
        const k = Math.min(1, d._el / 1.15);
        d.openT = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        d.leafL.position.x = -(d.baseX + d.openT * (d.baseX + 0.02));
        d.leafR.position.x = (d.baseX + d.openT * (d.baseX + 0.02));
        d.leafL.position.y = 2.04 + Math.sin(Math.min(1, k) * Math.PI) * 0.03;
        d.leafR.position.y = 2.04 + Math.sin(Math.min(1, k) * Math.PI) * 0.03;
      }
      if (i === activeIdx) {
        d.ring.visible = !d.unlocked;
        const p = 1 + 0.06 * Math.sin(time * 4);
        d.ring.scale.set(p, p, 1);
        d.ring.rotation.z = time * 0.8;
        d.ring.material.opacity = 0.72 + 0.26 * Math.sin(time * 4 + 0.6);
        d.beacon.visible = true;
        d.beacon.position.y = 2.9 + Math.sin(time * 3) * 0.16;
      } else { d.ring.visible = false; d.beacon.visible = false; }
      if (!d.unlocked) d.halo.material.opacity = 0.55 + 0.35 * Math.sin(time * 3 + i);
      else d.halo.material.opacity = 0.75;
    });
    // 바닥 불빛 화살표: 현재 구간만, 앞으로 흐르는 물결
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
    if (allOpen && !portalOn) portalOn = true;
    const pr = portalRefs;
    pr.portalLight.visible = allOpen;
    if (allOpen) {
      pr.portalLabel.visible = true;
      pr.swirlMat.opacity = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(time * 2.4));
      pr.ringMatP.emissiveIntensity = 1.6 + 0.8 * Math.sin(time * 2.2);
      pr.padMat.opacity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2));
      pr.portalLight.intensity = 46 + 14 * Math.sin(time * 2.4);
      pr.portalSwirl.rotation.z = -time * 1.4;
      pr.portalPad.rotation.z = time * 0.5;
      const ps = 1 + 0.03 * Math.sin(time * 2.4);
      pr.portalRing.scale.setScalar(ps);
      pr.portalLabel.position.y = 5.05 + Math.sin(time * 2) * 0.08;
    } else {
      pr.portalLabel.visible = false;
      pr.swirlMat.opacity = 0.08;
      pr.ringMatP.emissiveIntensity = 0.3;
      pr.padMat.opacity = 0.1;
      pr.portalLight.intensity = 0.4;
      pr.portalSwirl.rotation.z = -time * 0.35;
    }
    pr.portalSwirl.rotation.z -= dt * 0.35;
    // 컷어웨이: 카메라와 아바타 사이를 가리는 벽을 낮춰(0.14배) 시야 확보
    if (lastCam && !overview && camera !== null) {
      const ap = root.userData.namsanAvatarPos || { x: 0, z: 3.6 };
      const idxSet = new Set(computeBlocked(lastCam, ap.x, ap.z));
      for (let i = 0; i < blockers.length; i++) {
        const b = blockers[i];
        b.target = idxSet.has(i) ? 0 : 1;
        b.f += (b.target - b.f) * Math.min(1, dt * 9);
        if (b.f < 0.002) b.f = 0;
        if (b.f > 0.998) b.f = 1;
        const sy = 0.14 + 0.86 * b.f;
        if (Math.abs(b.group.scale.y - sy) > 0.0005) { b.group.scale.y = sy; }
      }
      viewBlockInfo = checkViewBlockers(lastCam, ap.x, ap.z);
    }
  }

  function setOverview(on) {
    overview = !!on;
    ceiling.visible = !overview;
    if (!overview) { for (const b of blockers) { b.f = 1; b.target = 1; b.group.scale.y = 1; } }
  }

  function dispose() {
    textures.forEach((tx) => { try { tx.dispose(); } catch (_) {} });
    root.traverse((o) => { if (o.isMesh) { try { o.geometry.dispose(); } catch (_) {} } });
  }

  return {
    group: root, bounds, colliders, spawn,
    doors, segArrows, floorRings, beacons,
    portal: { pos: { x: NAMSAN_PORTAL.x, z: NAMSAN_PORTAL.z }, radius: 3.2, group: portal },
    playerLight, envMap, ceiling,
    blockers, pathInfo,
    update, dispose, checkViewBlockers, setOverview,
    setAvatarPos(x, z) { root.userData.namsanAvatarPos = { x, z }; },
    get activeSegment() { return doors.findIndex((d) => !d.unlocked) < 0 ? doors.length : doors.findIndex((d) => !d.unlocked); },
    get viewBlockInfo() { return viewBlockInfo; },
  };
}
