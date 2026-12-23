// PLAY ON 3D — 공통 UI 유틸 (토스트, 모달, 포맷)
import { t } from './i18n.js?v=20261223-admin-broadcast1';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function fmtTime(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}
export function fmtClock(ms) {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const d = Math.floor((total * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
}
export function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function toast(msg, kind = 'ok', ms = 2400) {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    wrap.className = 'notranslate';
    wrap.setAttribute('translate', 'no');
    document.body.appendChild(wrap);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', 'status');
  // 토스트는 #app 바깥(toast-wrap)에 붙어 i18n 자동 번역 대상이 아니므로 여기서 t()를 적용합니다.
  let shown = String(msg ?? '');
  try { shown = t(shown); } catch (_) {}
  el.textContent = shown;
  wrap.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, ms);
}

export function openModal(html, opts = {}) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-backdrop" data-backdrop="${opts.dismissable === false ? '0' : '1'}"><div class="modal ${opts.cls || ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  root.style.display = 'block';
  document.body.classList.add('modal-open');
  const backdrop = root.querySelector('.modal-backdrop');
  if (opts.dismissable !== false) {
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
  }
  return root.querySelector('.modal');
}
export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = '';
  root.style.display = 'none';
  document.body.classList.remove('modal-open');
}
export function isModalOpen() {
  const root = document.getElementById('modal-root');
  return !!(root && root.style.display !== 'none' && root.innerHTML.trim());
}

export function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  ta.remove();
}
