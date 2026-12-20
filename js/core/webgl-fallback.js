// PLAY ON 3D — WebGL을 열 수 없을 때 안전 화면
// · 딱딱한 영문 오류 대신 7개국어 친절 안내(자체 i18n 사전) + [다시 시도] + [📝 2D 문제 풀이만 바로 열기]
// · 3D 없이도 해당 방의 문제 풀이(openQuiz)는 그대로 할 수 있어요.
// · 오류는 error-reporter.js 로 runtime_errors 에 자동 보고합니다.

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function isWebGLError(err) {
  if (!err) return false;
  if (err.isWebGLError) return true;
  const msg = String(err.message || err || '');
  return /error creating webgl|webgl|webglrenderer|context[_ ]lost|contextlost|3d context|offscreen|gpu/i.test(msg);
}

export function reportWebGLError(err) {
  const msg = String((err && err.message) || err || 'Error creating WebGL context.').slice(0, 300);
  const stack = (err && err.stack) || '';
  try {
    if (window.BMNErrorReporter && typeof window.BMNErrorReporter.report === 'function') {
      window.BMNErrorReporter.report(msg, stack, 'webgl');
    } else if (typeof window.bmnReportError === 'function') {
      window.bmnReportError(msg);
    }
  } catch (_) { /* 보고 실패가 화면을 막지 않음 */ }
}

/**
 * 3D 없이 바로 문제만 풀 수 있는 안전 화면을 그립니다.
 * @param {HTMLElement} root  #app
 * @param {{ error?: any, roomLabel?: string, onRetry?: Function, onQuiz?: Function }} opts
 */
export function showWebGLFallback(root, opts = {}) {
  if (!root) return;
  const roomLabel = opts.roomLabel ? String(opts.roomLabel) : '';
  const quizBtn = typeof opts.onQuiz === 'function'
    ? '<button type="button" class="btn btn-white" id="webgl-quiz-btn">📝 2D 문제 풀이만 바로 열기</button>'
    : '<a class="btn btn-white" id="webgl-quiz-btn" href="#/create">📝 2D 문제 풀이만 바로 열기</a>';
  root.innerHTML = `
  <div class="webgl-fallback notranslate" translate="no" data-webgl-fallback="1">
    <div class="webgl-fallback-card" role="alert">
      <div class="webgl-fallback-emoji" aria-hidden="true">🛟</div>
      ${roomLabel ? `<span class="webgl-fallback-room">${escHtml(roomLabel)}</span>` : ''}
      <h2>3D 화면을 열 수 없어요</h2>
      <p>이 기기·브라우저에서 3D 화면을 열지 못했어요. 탭을 닫고 다시 열거나, 아래 버튼으로 3D 없이 바로 문제만 풀 수 있어요!</p>
      <div class="webgl-fallback-btns">
        <button type="button" class="btn btn-hero" id="webgl-retry-btn">🔄 다시 시도</button>
        ${quizBtn}
      </div>
      <p class="webgl-fallback-note">💡 3D가 안 되는 기기에서도 문제 풀이·학습 기록은 그대로 저장돼요.</p>
      <p class="webgl-fallback-note"><a href="#/">🏠 홈으로 돌아가기</a></p>
    </div>
  </div>`;
  const retry = root.querySelector('#webgl-retry-btn');
  if (retry) {
    retry.addEventListener('click', () => {
      try {
        if (typeof opts.onRetry === 'function') opts.onRetry();
        else location.reload();
      } catch (_) { try { location.reload(); } catch (__) {} }
    });
  }
  if (typeof opts.onQuiz === 'function') {
    const q = root.querySelector('#webgl-quiz-btn');
    if (q) q.addEventListener('click', () => { try { opts.onQuiz(); } catch (e) { console.warn('[webgl-fallback] quiz', e && e.message); } });
  }
}
