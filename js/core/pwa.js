// PLAY ON 3D — PWA 앱 설치 (📲 앱 설치 버튼 · beforeinstallprompt · iOS/미지원 브라우저 3단계 안내 모달)
import { openModal, closeModal } from './ui.js?v=20261223-admin-broadcast1';

let deferredPrompt = null;
let installed = false;
let swReg = null;

export function isStandalone() {
  try {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  } catch (_) { return false; }
}
export function canPrompt() { return !!deferredPrompt; }
export function isInstalled() { return installed || isStandalone(); }

export function initPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.querySelectorAll('[data-pwa-install]').forEach((b) => { b.classList.add('pwa-ready'); b.disabled = false; });
    refreshInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    installed = true; deferredPrompt = null;
    refreshInstallButtons();
  });
  // 서비스 워커 등록 — 하위 경로(/playon-3d/)에서 스코프가 정확히 맞도록 상대 경로 사용
  if ('serviceWorker' in navigator) {
    // 새 서비스 워커(새 배포)가 이 페이지를 넘겨받으면 한 번만 새로고침 → 옛 캐시 화면이 남지 않게 함
    const hadController = !!navigator.serviceWorker.controller;
    let reloadingOnSwChange = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloadingOnSwChange) return;
      reloadingOnSwChange = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then((reg) => {
        swReg = reg;
        window.__pwa = Object.assign(window.__pwa || {}, { sw: true, swScope: reg.scope, swState: reg.active ? 'active' : (reg.installing ? 'installing' : (reg.waiting ? 'waiting' : 'none')) });
        // 앱을 다시 열 때마다 새 서비스 워커 배포가 있는지 즉시 확인
        const checkForUpdate = () => { try { const p = reg.update(); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
        checkForUpdate();
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
      }).catch((err) => { console.warn('[pwa sw]', err && err.message); });
    });
  }
  window.__pwa = Object.assign(window.__pwa || {}, {
    init: true, canPrompt: canPrompt, isStandalone, isInstalled, openGuide: openInstallGuide, triggerInstall,
  });
}

function refreshInstallButtons() {
  document.querySelectorAll('[data-pwa-install]').forEach((b) => {
    if (isInstalled()) { b.classList.add('pwa-installed'); const lab = b.querySelector('.pwa-label'); if (lab) lab.textContent = '✅ 앱 설치됨'; }
  });
}

export function installButtonHtml(cls = '') {
  return `<button type="button" class="pwa-install-btn ${cls}" data-pwa-install aria-label="앱 설치" title="앱 설치">📲 <span class="pwa-label">앱 설치</span></button>`;
}

// 헤더의 [data-install-slot] 자리에 설치 버튼을 넣고, 화면 안의 [data-pwa-install] 버튼을 연결합니다.
export function mountInstallButtons(root) {
  root.querySelectorAll('[data-install-slot]').forEach((slot) => { slot.innerHTML = installButtonHtml(); });
  root.querySelectorAll('[data-pwa-install]').forEach((b) => {
    if (b.dataset.pwaBound) return; b.dataset.pwaBound = '1';
    b.addEventListener('click', () => { triggerInstall(); });
  });
  refreshInstallButtons();
}

export async function triggerInstall() {
  if (isInstalled()) return;
  if (deferredPrompt) {
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') installed = true;
      deferredPrompt = null;
      refreshInstallButtons();
      return;
    } catch (_) { /* 안내 모달로 폴백 */ }
  }
  openInstallGuide();
}

function detectOs() {
  const ua = navigator.userAgent || '';
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER|Line\//i.test(ua);
  return { iOS, android, inApp, desktop: !iOS && !android };
}

// SVG 아이콘 (이모지 깨짐 없이 어디서나 또렷)
const SVG = {
  share: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect x="8" y="16" width="32" height="24" rx="5" fill="#e8f1ff" stroke="#4f7cff" stroke-width="3"/><path d="M24 30V8M24 8l-7 7M24 8l7 7" fill="none" stroke="#4f7cff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  menu: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#e8f1ff" stroke="#4f7cff" stroke-width="3"/><circle cx="24" cy="15" r="2.8" fill="#4f7cff"/><circle cx="24" cy="24" r="2.8" fill="#4f7cff"/><circle cx="24" cy="33" r="2.8" fill="#4f7cff"/></svg>`,
  home: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect x="5" y="5" width="38" height="38" rx="9" fill="#e8f1ff" stroke="#4f7cff" stroke-width="3"/><path d="M14 25l10-9 10 9v10H28v-7h-8v7H14z" fill="#4f7cff"/><path d="M24 36v6M18 42h12" stroke="#4f7cff" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,
  phone: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect x="13" y="4" width="22" height="40" rx="5" fill="#e8f1ff" stroke="#4f7cff" stroke-width="3"/><rect x="17" y="10" width="14" height="22" rx="2" fill="#ffffff" stroke="#9db8ff" stroke-width="2"/><circle cx="24" cy="38" r="2" fill="#4f7cff"/></svg>`,
  install: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#e8f1ff" stroke="#4f7cff" stroke-width="3"/><path d="M24 12v16M24 28l-6-6M24 28l6-6M14 36h20" fill="none" stroke="#4f7cff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#e6fff2" stroke="#1fb573" stroke-width="3"/><path d="M15 25l6 6 12-13" fill="none" stroke="#1fb573" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

export function openInstallGuide() {
  const os = detectOs();
  const inApp = os.inApp;
  const steps = os.iOS ? [
    { icon: SVG.share, title: '1. 공유 버튼 누르기', text: 'Safari 아래쪽(맥은 위쪽)의 <b>공유</b> 아이콘을 누르세요.' },
    { icon: SVG.home, title: '2. 홈 화면에 추가', text: '메뉴에서 <b>홈 화면에 추가</b>를 선택하세요.' },
    { icon: SVG.check, title: '3. 추가 누르기', text: '오른쪽 위 <b>추가</b>를 누르면 홈 화면에 PLAY ON 3D 앱이 생겨요!' },
  ] : os.android ? [
    { icon: SVG.menu, title: '1. 브라우저 메뉴 누르기', text: 'Chrome 오른쪽 위 <b>⋮</b> 메뉴를 누르세요.' },
    { icon: SVG.install, title: '2. 앱 설치 · 홈 화면에 추가', text: '<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 선택하세요.' },
    { icon: SVG.check, title: '3. 설치 누르기', text: '<b>설치</b>를 누르면 홈 화면에 PLAY ON 3D 앱이 생겨요!' },
  ] : [
    { icon: SVG.install, title: '1. 주소창의 설치 아이콘', text: 'Chrome·Edge 주소창 오른쪽의 <b>설치</b> 아이콘을 누르세요.' },
    { icon: SVG.menu, title: '2. 또는 브라우저 메뉴', text: '메뉴에서 <b>저장 및 공유 → 앱으로 설치</b>를 선택해도 돼요.' },
    { icon: SVG.check, title: '3. 설치 누르기', text: '<b>설치</b>를 누르면 바탕화면·시작 메뉴에 PLAY ON 3D 앱이 생겨요!' },
  ];
  openModal(`<div class="pwa-modal notranslate" translate="no">
      <div class="pwa-modal-head">${SVG.phone}<div><h3>📲 PLAY ON 3D 앱 설치</h3><p class="pwa-sub">홈 화면에 추가하면 앱처럼 전체 화면으로 열리고, 한 번 누르면 바로 시작해요!</p></div></div>
      ${inApp ? '<div class="pwa-inapp">💡 지금은 앱 안 브라우저예요. 오른쪽 위 <b>⋯</b> → <b>다른 브라우저로 열기</b>(Chrome·Safari) 후 설치해 주세요.</div>' : ''}
      <div class="pwa-steps">
        ${steps.map((s) => `<div class="pwa-step"><div class="pwa-step-icon">${s.icon}</div><div><b>${s.title}</b><p>${s.text}</p></div></div>`).join('')}
      </div>
      ${canPrompt() ? '<button type="button" class="btn btn-hero" id="pwa-prompt-btn">📲 지금 바로 설치하기</button>' : ''}
      <button type="button" class="btn btn-white" id="pwa-close-btn">확인했어요</button>
      <div class="pwa-note">무료 · 설치 용량 거의 없음 · 브라우저 설정에서 언제든 삭제 가능</div>
    </div>`, { cls: 'modal-pwa' });
  const close = () => closeModal();
  document.querySelector('#pwa-close-btn')?.addEventListener('click', close);
  document.querySelector('#pwa-prompt-btn')?.addEventListener('click', async () => { closeModal(); await triggerInstall(); });
}
