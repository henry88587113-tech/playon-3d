// PLAY ON 3D — 🎬 영상 · 가이드 전용 페이지 (#/videos)
// · VIDEO_GUIDES 배열(js/data/videos.js)만 고치면 카드 그리드·재생 모달이 자동 반영됩니다.
// · 월드 영상 2편(YouTube 임베드)만 노출합니다. (영고·말문클릭 전용 가이드 2편은 2026-12-20 rl8에 제거)
import { VIDEO_GUIDES, VIDEO_BY_ID, videoOpenUrl, videoEmbedUrl } from '../data/videos.js?v=20261231-footer2';
import { openModal, closeModal, esc } from '../core/ui.js?v=20261231-footer2';
import { applyI18n } from '../core/i18n.js?v=20261231-footer2';
import { openClassGuideModal } from './class-guide.js?v=20261231-footer2';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261231-footer2';

const VQ = '?v=20261231-footer2';

function sourceLabel(v) {
  return v.kind === 'youtube' ? '▶ YouTube' : `▶ MP4 · ${v.lang || ''}`.trim();
}

function stageHtml(v) {
  if (v.kind === 'youtube') {
    return `<iframe id="vg-iframe" src="${videoEmbedUrl(v)}" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  }
  return `<video id="vg-video" controls autoplay playsinline preload="metadata" poster="${v.poster}${VQ}" src="${esc(v.src)}"></video>`;
}

export function openVideoModal(id) {
  const v = VIDEO_BY_ID[id] || VIDEO_GUIDES[0];
  const isYt = v.kind === 'youtube';
  const html = `
    <div class="guide-modal vg-modal notranslate" translate="no" data-vid-modal="${v.id}">
      <button type="button" class="guide-close" id="vg-close-x" aria-label="닫기">✕</button>
      <div class="guide-head">
        <div class="vg-head-chips">
          <span class="guide-kicker">🎬 영상 재생</span>
          <span class="vg-src-chip">${sourceLabel(v)}</span>
          <span class="vg-src-chip"><span aria-hidden="true">⏱</span> <span>${esc(v.dur)}</span></span>
        </div>
        <h3>${esc(v.title)}</h3>
        <p>${esc(v.desc)}</p>
      </div>
      <div class="vg-stage" id="vg-stage">${stageHtml(v)}</div>
      <div class="guide-actions">
        <a class="btn btn-hero" id="vg-open-src" href="${videoOpenUrl(v)}" target="_blank" rel="noopener noreferrer">${isYt ? '▶ YouTube에서 크게 보기 ↗' : '⬇ 원본 영상 새 창에서 열기 ↗'}</a>
        ${v.hasTextGuide ? '<button type="button" class="btn btn-gold" id="vg-text-guide">📖 5단계 글로 보기</button>' : ''}
        <button type="button" class="btn btn-white" id="vg-close-btn">닫기</button>
      </div>
    </div>`;
  const modal = openModal(html, { cls: 'modal-guide vg-modal-wrap' });
  if (!modal) return;
  modal.querySelector('#vg-close-x')?.addEventListener('click', () => closeModal());
  modal.querySelector('#vg-close-btn')?.addEventListener('click', () => closeModal());
  modal.querySelector('#vg-text-guide')?.addEventListener('click', () => { closeModal(); openClassGuideModal(); });
  try { applyI18n(modal); } catch (_) {}
}

function cardHtml(v) {
  return `
    <article class="vid-card" data-vid="${v.id}">
      <button type="button" class="vid-thumb" data-vid-play="${v.id}" aria-label="${esc(v.title)}">
        <img class="vid-img" src="${v.poster}${VQ}" alt="${esc(v.title)}" loading="lazy">
        <span class="vid-badge">${sourceLabel(v)}</span>
        <span class="vid-dur"><span aria-hidden="true">⏱</span> <span>${esc(v.dur)}</span></span>
        <span class="vid-play" aria-hidden="true">▶</span>
      </button>
      <div class="vid-body">
        <h3 class="vid-title">${esc(v.title)}</h3>
        <p class="vid-desc">${esc(v.desc)}</p>
        <div class="vid-foot">
          <span class="vid-kind">${isYtKind(v) ? 'YouTube' : 'MP4'}</span>
          <button type="button" class="vid-watch" data-vid-play="${v.id}">▶ 재생하기</button>
        </div>
      </div>
    </article>`;
}
function isYtKind(v) { return v.kind === 'youtube'; }

export function mountVideos(root, app) {
  root.innerHTML = `
  <div class="videos-page notranslate" translate="no">
    <header class="nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <a class="nav-link" href="#/">공간 템플릿</a>
        <a class="nav-link" href="#/">미니게임</a>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link active" href="#/videos">🎬 영상·가이드</a>
        <span class="owner-admin-slot" data-owner-admin-slot></span>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <main class="videos-main">
      <section class="videos-hero">
        <span class="hero-badge">🎬 영상 · 가이드 모음</span>
        <h1>1분이면 충분해요 — 영상으로 먼저 만나 보세요</h1>
        <p>실제 PLAY ON 3D 화면으로 만든 공식 안내 영상들을 한 곳에 모았어요. 카드를 누르면 바로 재생돼요.</p>
      </section>

      <section class="vid-grid" id="vid-grid" aria-label="🎬 영상 · 가이드 모음">
        ${VIDEO_GUIDES.map(cardHtml).join('')}
      </section>

      <p class="vid-note">※ 영상은 실제 PLAY ON 3D 화면으로 만든 공식 안내 영상이에요.</p>

      <div class="vid-cta-row">
        <a class="btn btn-hero" href="#/create">3D 방 만들기 (1분) →</a>
        <a class="btn btn-white" href="#/">← PLAY ON 3D 메인</a>
      </div>
    </main>

    <footer class="footer">
      <div class="footer-brand"><span class="brand-mark">🎮</span> PLAY ON <b>3D</b></div>
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/videos">🎬 영상·가이드</a><a href="#/my">📊 내 학습 기록</a><a class="footer-lock" href="#/admin" data-admin-login-link aria-label="관리자 로그인" title="관리자 로그인">🔒</a><span data-owner-admin-slot data-owner-variant="footer"></span></div>
      <div class="footer-note">PLAY ON 3D · 놀면서 배우는 3D 교육 게임 월드</div>
      <div class="footer-contact">
        <span class="footer-org">배움누리 · 코리언클릭 국제교육원</span>
        <span class="footer-item"><span>문의 전화</span> <a href="tel:+821033378858">010-3337-8858</a></span>
        <span class="footer-item"><span>문의 메일</span> <a href="mailto:contact@battlelingo.com">contact@battlelingo.com</a></span>
      </div>
    </footer>
  </div>`;

  root.querySelectorAll('[data-vid-play]').forEach((b) => {
    b.addEventListener('click', () => openVideoModal(b.dataset.vidPlay));
  });
  const offOwnerGuard = mountOwnerGuard(root);

  app.setDebug({ videos: () => VIDEO_GUIDES.map((v) => ({ id: v.id, kind: v.kind, title: v.title })) });
  return () => { try { offOwnerGuard(); } catch (_) {} };
}
