// PLAY ON 3D — 무거운 벤더 스크립트(엑셀 882KB · QR 57KB)는 필요할 때만 불러옵니다.
// · index.html 첫 로딩에서 빼서 첫 화면을 빠르게 열고, 실제로 엑셀/QR을 쓸 때만 내려받습니다.
// · 한 번만 삽입하고(window 플래그로 확인) 실패 시 다음 호출에서 다시 시도할 수 있게 pending 을 비웁니다.
const V = '20261223-admin-broadcast1';
const SRC = {
  xlsx: `./js/vendor/xlsx.full.min.js?v=${V}`,
  qr: `./js/vendor/qrcode.js?v=${V}`,
};
const pending = {};
const READY = { xlsx: () => !!window.XLSX, qr: () => typeof window.qrcode === 'function' };

export function loadScriptOnce(key) {
  if (!SRC[key]) return Promise.reject(new Error('unknown vendor: ' + key));
  if (READY[key]()) return Promise.resolve(key === 'xlsx' ? window.XLSX : window.qrcode);
  if (pending[key]) return pending[key];
  pending[key] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SRC[key];
    s.async = true;
    s.dataset.lazyVendor = key;
    s.onload = () => {
      if (READY[key]()) resolve(key === 'xlsx' ? window.XLSX : window.qrcode);
      else { delete pending[key]; reject(new Error('vendor not ready: ' + key)); }
    };
    s.onerror = () => { delete pending[key]; try { s.remove(); } catch (_) {} reject(new Error('vendor load failed: ' + key)); };
    document.head.appendChild(s);
  });
  return pending[key];
}

// 엑셀(SheetJS) — 문제 파일 업로드·샘플 양식·관리자 엑셀 내보내기에서만 사용
export function ensureXlsx() { return loadScriptOnce('xlsx'); }
// QR 코드(qrcode-generator) — 초대 링크 QR을 그릴 때 사용
export function ensureQr() { return loadScriptOnce('qr'); }
