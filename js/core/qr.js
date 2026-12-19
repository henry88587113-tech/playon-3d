// PLAY ON 3D — QR 코드 (qrcode-generator, MIT / 로컬 번들)
// 전역 `qrcode` 함수는 js/vendor/qrcode.js (클래식 스크립트)에서 제공됩니다.

export function qrSvg(text, { cell = 5, margin = 2 } = {}) {
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: cell, margin, scalable: true });
  } catch (e) {
    return '';
  }
}
export function qrDataUrl(text, cell = 6, margin = 2) {
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createDataURL(cell, margin);
  } catch (e) {
    return '';
  }
}
