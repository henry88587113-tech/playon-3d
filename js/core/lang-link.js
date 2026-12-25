// PLAY ON 3D — 외부 3D 월드(말문클릭 3D · 영고학원 3D)로 나가는 링크에 현재 언어(?lang=...)를 붙여 준다.
// 🌐 2026-12-26 gostop1 (뮤즈 P0): 한국어 홈에서 미용실·TOPIK으로 들어가면 말문 월드가 자기 저장값이 없다며
//    브라우저 언어(일본어 등)로 바뀌던 문제의 근본 수정 —
//    ① 허브가 지금 고른 언어를 모든 외부 링크에 ?lang= 로 넘기고
//    ② 말문 월드·영고학원 3D 가 주소의 ?lang= 를 저장값·브라우저 언어보다 먼저 적용한다.
import { getLang, onLangChange } from './i18n.js?v=20261226-gostop1';

const TARGET_RE = /^https:\/\/henry88587113-tech\.github\.io\/(malmun-3d-town|younggo-3d-escape)(?=[/?#]|$)/i;

export function isWorldUrl(href) {
  return TARGET_RE.test(String(href || ''));
}

/** 외부 3D 월드 링크에 현재 언어(lang)를 ?lang= 로 설정한다. (해시 라우트 #/salon 는 그대로 보존) */
export function withLang(href, lang) {
  const raw = String(href || '');
  if (!isWorldUrl(raw)) return raw;
  const code = String(lang || getLang() || 'ko');
  try {
    const hi = raw.indexOf('#');
    const base = hi >= 0 ? raw.slice(0, hi) : raw;
    const hash = hi >= 0 ? raw.slice(hi) : '';
    const u = new URL(base);
    u.searchParams.set('lang', code);
    return u.toString() + hash;
  } catch (_) {
    return raw;
  }
}

/** 화면에 그려진 모든 외부 3D 월드 링크를 지금 언어로 맞춘다. */
export function syncLangLinks(root = document) {
  try {
    root.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (isWorldUrl(href)) a.setAttribute('href', withLang(href));
    });
  } catch (_) {}
}

let installed = false;
export function installLangLinkSync() {
  if (installed) return;
  installed = true;
  // 클릭·새 탭 열기 바로 직전에 현재 언어로 맞춘다 (화면을 다시 그리지 않아도 항상 최신)
  const fix = (ev) => {
    try {
      const t = ev.target;
      const a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      const href = a.getAttribute('href');
      if (isWorldUrl(href)) a.setAttribute('href', withLang(href));
    } catch (_) {}
  };
  document.addEventListener('click', fix, true);
  document.addEventListener('auxclick', fix, true);
  try { onLangChange(() => syncLangLinks(document)); } catch (_) {}
}
