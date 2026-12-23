// PLAY ON 3D — 인라인 SVG 태극기 (Windows/Linux Chrome에서 🇰🇷 이모지가 'KR' 문자로 보이는 문제 해결)
// - HTML: installFlagify() 가 화면의 모든 '🇰🇷' 텍스트 노드를 인라인 SVG 태극기로 바꿔 준다. (동적 모달·토스트 포함)
// - Canvas: drawTaegeukgi(ctx, cx, cy, size) 로 같은 태극기를 그린다. (engine.js makeLabelSprite도 사용)
// 태극기 도형: 대한민국 정부 고시 태극기 제작 규격(위키미디어 Flag of South Korea.svg, 144×96 기준)을 그대로 사용
import { t } from './i18n.js?v=20261223-admin-broadcast1';

const VIEW_W = 144, VIEW_H = 96;
const ROT = 33.69006752598; // atan(2/3) — 태극·사괘 회전각
const TRIGRAM_A = 'M-50-12v24m6 0v-24m6 0v24m76 0V1m0-2v-11m6 0v11m0 2v11m6 0V1m0-2v-11';
const TRIGRAM_B = 'M-50-12v24m6 0V1m0-2v-11m6 0v24m76 0V1m0-2v-11m6 0v24m6 0V1m0-2v-11';
const TAE_RED = 'M12 0a18 18 0 11-36 0 24 24 0 1148 0';
const TAE_BLUE = 'M0 0a12 12 0 1124 0 24 24 0 11-48 0 12 12 0 1024 0';

/** 태극기 SVG 마크업 문자열 (인라인 삽입용, 크기는 CSS .flag-inline 이 글자 크기에 맞춰 조절) */
export function krFlagSvg(cls = 'flag-inline') {
  // aria-label도 현재 언어로 (EN 모드에서 한글 aria-label 누출 방지)
  let flagLabel = '대한민국 태극기';
  try { flagLabel = t('대한민국 태극기'); } catch (_) {}
  return `<svg class="${cls}" viewBox="-72 -48 144 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${flagLabel}" focusable="false">`
    + `<rect x="-72" y="-48" width="144" height="96" rx="7" fill="#ffffff" stroke="#ccd6e8" stroke-width="3.2" vector-effect="non-scaling-stroke"/>`
    + `<g stroke="#000000" stroke-width="4" fill="none">`
    + `<path transform="rotate(${ROT})" d="${TRIGRAM_A}"/>`
    + `<path transform="rotate(${-ROT})" d="${TRIGRAM_B}"/>`
    + `</g>`
    + `<g transform="rotate(${ROT})">`
    + `<path fill="#cd2e3a" d="${TAE_RED}"/>`
    + `<path fill="#0047a0" d="${TAE_BLUE}"/>`
    + `</g></svg>`;
}

export function KR_SVG() { return krFlagSvg(); }

let _paths = null;
function getPaths() {
  if (_paths) return _paths;
  _paths = {
    triA: new Path2D(TRIGRAM_A), triB: new Path2D(TRIGRAM_B),
    red: new Path2D(TAE_RED), blue: new Path2D(TAE_BLUE),
  };
  return _paths;
}

/** 캔버스 2D에 태극기 그리기 (중심 cx, cy / 가로 size, 세로 size*2/3) */
export function drawTaegeukgi(ctx, cx, cy, size) {
  const s = size / VIEW_W;
  const P = getPaths();
  const rot = (ROT * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // 흰 바탕 + 살짝 둥근 테두리
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, -72, -48, 144, 96, 7); ctx.fill();
  ctx.lineWidth = 3 / s; ctx.strokeStyle = '#ccd6e8'; ctx.stroke();
  // 사괘
  ctx.save();
  ctx.lineWidth = 4; ctx.strokeStyle = '#000000'; ctx.lineCap = 'butt';
  ctx.save(); ctx.rotate(rot); ctx.stroke(P.triA); ctx.restore();
  ctx.save(); ctx.rotate(-rot); ctx.stroke(P.triB); ctx.restore();
  ctx.restore();
  // 태극
  ctx.save();
  ctx.rotate(rot);
  ctx.fillStyle = '#cd2e3a'; ctx.fill(P.red);
  ctx.fillStyle = '#0047a0'; ctx.fill(P.blue);
  ctx.restore();
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 나라 코드가 대한민국이면 인라인 SVG 태극기, 아니면 이모지 */
export function flagHtml(code, emoji) {
  if (code === 'KR') return krFlagSvg();
  return emoji || '🌍';
}

const FLAG_EMOJI = '\u{1F1F0}\u{1F1F7}'; // 🇰🇷

function makeFlagSvgEl() {
  const wrap = document.createElement('span');
  wrap.className = 'flag-wrap';
  wrap.innerHTML = krFlagSvg();
  return wrap.firstElementChild;
}

function replaceInTextNode(node) {
  const txt = node.nodeValue;
  if (!txt || txt.indexOf(FLAG_EMOJI) < 0) return;
  const parent = node.parentNode;
  if (!parent) return;
  const tag = parent.nodeName ? parent.nodeName.toUpperCase() : '';
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'TITLE' || tag === 'OPTION' || tag === 'SELECT') return;
  if (parent.closest && parent.closest('svg')) return;
  const parts = txt.split(FLAG_EMOJI);
  const frag = document.createDocumentFragment();
  parts.forEach((p, i) => {
    if (i > 0) frag.appendChild(makeFlagSvgEl());
    if (p) frag.appendChild(document.createTextNode(p));
  });
  parent.replaceChild(frag, node);
}

function walk(root) {
  if (!root) return;
  const stack = [root];
  while (stack.length) {
    const n = stack.pop();
    if (n.nodeType === 3) { replaceInTextNode(n); continue; }
    if (n.nodeType !== 1) continue;
    const tag = n.nodeName ? n.nodeName.toUpperCase() : '';
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'SVG' || tag === 'OPTION' || tag === 'SELECT') continue;
    for (let c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) replaceInTextNode(c);
      else if (c.nodeType === 1) stack.push(c);
    }
  }
}

/** 화면 전체에서 '🇰🇷' 텍스트를 인라인 SVG 태극기로 자동 치환 (동적 모달·토스트 포함) */
export function installFlagify(root = document.body) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  walk(root);
  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') replaceInTextNode(m.target);
      else m.addedNodes.forEach((n) => {
        if (n.nodeType === 3) { replaceInTextNode(n); return; }
        if (n.nodeType !== 1) return;
        if (n.classList && n.classList.contains('flag-inline')) return;
        if (n.nodeName && n.nodeName.toUpperCase() === 'SVG') return;
        walk(n);
      });
    }
  });
  obs.observe(root, { childList: true, subtree: true, characterData: true });
  return () => obs.disconnect();
}

/** HTML 문자열 안의 '🇰🇷'를 SVG로 바꿔 준다 (observer가 닿지 않는 곳용) */
export function flagifyHtml(html) {
  return String(html ?? '').split(FLAG_EMOJI).join(krFlagSvg());
}
