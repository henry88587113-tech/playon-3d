/**
 * admin-guard.js — 🔒 PLAY ON 3D 관리자(#/admin) 대표 계정 전용 잠금
 *
 * · 대표(성헌님) 계정 3개만 관리자 버튼·관리자 화면을 볼 수 있습니다.
 * · 새 계정 체계를 만들지 않고, 이미 쓰는 playon-academy Firebase Auth(js/core/auth.js)를 그대로 재사용합니다.
 *
 * ⚠️ [정직한 한계 — 꼭 기억해 주세요]
 *   이 파일의 이메일 허용 목록은 방문객·비대표 로그인 사용자에게 "관리자 버튼과 관리 화면(UI)을 숨기는"
 *   클라이언트 쪽 화면 잠금(UI gate)입니다. 브라우저에서 도는 JS는 누구나 열어 볼 수 있으므로,
 *   실제 학습 기록·대여 통계 같은 Firestore 데이터 보호는 Firestore 보안 규칙(예: 관리자 이메일만
 *   읽기/쓰기 허용)에서 계속 담당해야 합니다. 이 파일만으로는 서버 데이터를 지키는 보안 경계가 되지 않습니다.
 */
import { getAuthUser, subscribeAuth } from './auth.js?v=20261223-admin-broadcast1';
import { applyI18n } from './i18n.js?v=20261223-admin-broadcast1';

/** 대표(성헌님) 전용 허용 이메일 목록 — 소문자·앞뒤 공백 제거 후 비교 */
export const OWNER_EMAILS = Object.freeze([
  'henry88587113@gmail.com',
  'henry7113@gmail.com',
  'hun5454@naver.com',
]);

/** 이메일 정규화: 앞뒤 공백 제거 + 소문자 */
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/** 대표(성헌님) 계정인지 판별. 로그아웃(null)이거나 다른 이메일이면 false */
export function isOwnerUser(user) {
  if (!user || typeof user !== 'object') return false;
  const email = normalizeEmail(user.email);
  if (!email) return false;
  return OWNER_EMAILS.includes(email);
}

/** 지금 저장된 로그인 세션 기준으로 대표 계정인지 */
export function isOwnerNow() {
  return isOwnerUser(getAuthUser());
}

/**
 * 로그인 상태 구독 — 구독 즉시 현재 상태로 1회 호출하고, 로그인/로그아웃 때마다 다시 호출합니다.
 * 반환값은 구독 해제 함수입니다.
 */
export function onAuthStateChanged(cb) {
  const safe = (u) => {
    try { cb(u); } catch (e) { console.warn('[admin-guard]', e && e.message); }
  };
  safe(getAuthUser());
  return subscribeAuth(safe);
}

/** 대표 계정 전용 🔒 관리자 버튼 HTML (슬롯 variant: nav | footer | chip) */
export function ownerAdminLinkHtml(variant = 'nav') {
  if (variant === 'footer') return '<a class="footer-owner-admin" data-owner-admin href="#/admin">🔒 관리자</a>';
  if (variant === 'chip') return '<a class="owner-admin-chip" data-owner-admin href="#/admin">🔒 관리자</a>';
  return '<a class="nav-link admin-owner-link" data-owner-admin href="#/admin">🔒 관리자</a>';
}

/**
 * 화면의 관리자 전용 요소를 지금 로그인 상태에 맞게 맞춥니다.
 *  · [data-owner-admin-slot] : 대표 계정일 때만 🔒 관리자 버튼을 채우고, 아니면 비움(DOM에 버튼 없음)
 *  · [data-owner-only]       : 대표 계정이 아니면 DOM에서 완전히 제거
 */
export function syncOwnerGuard(root = document) {
  if (!root || !root.querySelectorAll) return;
  const owner = isOwnerNow();
  if (!owner) {
    root.querySelectorAll('[data-owner-only]').forEach((el) => { try { el.remove(); } catch (_) {} });
  }
  root.querySelectorAll('[data-owner-admin-slot]').forEach((slot) => {
    if (!owner) {
      if (slot.childElementCount) slot.innerHTML = '';
      return;
    }
    if (slot.querySelector('[data-owner-admin]')) return;
    slot.innerHTML = ownerAdminLinkHtml(slot.dataset.ownerVariant || 'nav');
    try { applyI18n(slot); } catch (_) {}
  });
}

/** 화면이 열릴 때 1회 반영 + 로그인/로그아웃 때마다 다시 반영. 반환값은 정리(구독 해제) 함수 */
export function mountOwnerGuard(root = document) {
  syncOwnerGuard(root);
  return onAuthStateChanged(() => syncOwnerGuard(root));
}
