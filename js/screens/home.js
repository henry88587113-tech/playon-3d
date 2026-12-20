// PLAY ON 3D — 메인 랜딩(로비): ZEP 스타일 밝고 직관적인 3D 교육 게임 플랫폼 첫 화면
import { SPACES, SPACE_MAP } from '../data/spaces.js?v=20261220-uh1';
import { GAMES, GAME_MAP } from '../data/games.js?v=20261220-uh1';
import { spaceArt, gameArt } from '../core/art.js?v=20261220-uh1';
import { reviewsSectionHtml, mountReviews } from './reviews.js?v=20261220-uh1';
import { openModal, closeModal, toast, copyText } from '../core/ui.js?v=20261220-uh1';
import { unlockAudio } from '../core/sfx.js?v=20261220-uh1';
import { getLogos } from '../core/store.js?v=20261220-uh1';
import { applyI18n } from '../core/i18n.js?v=20261220-uh1';

// 실제 3D 캡처 썸네일 (없으면 기존 SVG 아트로 자동 폴백)
const SPACE_IMG = {
  school: './assets/spaces/school.png', park: './assets/spaces/park.png', beach: './assets/spaces/beach.png',
  kitchen: './assets/spaces/kitchen.png', office: './assets/spaces/office.png', dokdo: './assets/spaces/dokdo.png',
};
const GAME_IMG = {
  run100: './assets/games/run100.png', hurdle: './assets/games/hurdle.png', relay: './assets/games/relay.png',
  gourd: './assets/games/gourd.png', escape: './assets/games/escape.png', cooking: './assets/games/cooking.png',
  convenience: './assets/games/convenience.png', basketball: './assets/games/basketball.png',
  soccer: './assets/games/soccer.png', swimming: './assets/games/swimming.png', bowling: './assets/games/bowling.png',
};
const HUB_IMG = {
  dokdo: './assets/hub/dokdo.jpg', malmun: './assets/hub/malmun.jpg', younggo: './assets/hub/younggo.jpg',
  hangyeore: './assets/hub/hangyeore.jpg?v=20261220-hy2', uiwang: './assets/hub/uiwang.jpg?v=20261220-uiwang2',
  dokdoExhibit: './assets/hub/dokdo-uiwang-exhibit.jpg?v=20261220-live6',
  animalHunter: './assets/hub/animal-hunter.jpg?v=20261220-uh1',
};

// 🎬 수업 가이드 모달 (한겨레중 기준 3D 수업 5단계 — 27MB 영상은 앱에 넣지 않고 바로가기 링크로 가볍게 연결)
function openClassGuideModal() {
  const html = `
    <div class="guide-modal notranslate" translate="no">
      <button type="button" class="guide-close" id="guide-close" aria-label="닫기">✕</button>
      <div class="guide-head">
        <span class="guide-kicker">🎬 수업 가이드 · 한겨레중 기준</span>
        <h3>3D 수업, 5단계면 끝나요</h3>
        <p>선생님 혼자서도 1교시 수업을 준비할 수 있어요. 아래 5단계를 그대로 따라 해 보세요.</p>
      </div>
      <ol class="guide-steps">
        <li><span class="gs-no">1</span><div><b>반 · 문제 준비</b><p>반 이름을 정하고, 기본 60문항 또는 CSV·엑셀 업로드·직접 추가로 수업 문제를 준비해요.</p></div></li>
        <li><span class="gs-no">2</span><div><b>3D 교실 탐험</b><p>한겨레중 1~3층 3D 교실을 반별로 탐험하고 미니게임 부스에 도전해요.</p></div></li>
        <li><span class="gs-no">3</span><div><b>큰 화면 16:9 중계</b><p>교실 TV·프로젝터에 16:9 골드 중계 화면을 띄워 순위와 AI 캐스터 멘트를 함께 봐요.</p></div></li>
        <li><span class="gs-no">4</span><div><b>관리자 · 엑셀 8시트</b><p>관리자 페이지에서 참여·정답률·학습시간을 보고, 엑셀(.xlsx) 8시트로 한 번에 받아요.</p></div></li>
        <li><span class="gs-no">5</span><div><b>QR로 시작</b><p>초대 링크·QR을 찍으면 설치 없이 학생 폰에서 바로 시작해요!</p></div></li>
      </ol>
      <div class="guide-actions">
        <a class="btn btn-hero" href="https://henry88587113-tech.github.io/hangyeore-3d-school/" target="_blank" rel="noopener noreferrer" id="guide-hangyeore">🏫 한겨레중 3D 체험관 바로가기 →</a>
        <a class="btn btn-gold" href="#/tournaments" id="guide-tourn">🏆 3D 대회 · 반 대항전 보기</a>
        <button type="button" class="btn btn-white" id="guide-cancel">닫기</button>
      </div>
      <p class="guide-note">※ 안내 영상(27MB)은 앱 용량을 가볍게 유지하기 위해 앱에 넣지 않고, 한겨레중 바로가기 링크로 연결해요.</p>
    </div>`;
  const modal = openModal(html, { cls: 'modal-guide' });
  modal.querySelector('#guide-close').addEventListener('click', () => closeModal());
  modal.querySelector('#guide-cancel').addEventListener('click', () => closeModal());
  modal.querySelector('#guide-tourn').addEventListener('click', () => closeModal());
}

// 🎬 2탭 영상 가이드 모달 — 🌐 월드 전체 소개(1:09) · 🏫 학교 수업 가이드(1:11) (YouTube @KoreanClick 공식 업로드)
const GUIDE_VIDEOS = [
  { id: 'intro', yt: 'ALmJpYo7YxU', tab: '🌐 월드 전체 소개 (1분 09초)', title: 'PLAY ON 3D 월드 전체 소개' },
  { id: 'school', yt: 'Y2szCbABntk', tab: '🏫 학교 수업 가이드 (1분 11초)', title: '한겨레중학교 3D 수업 사용 가이드' },
];
function openVideoGuideModal(initial = 'intro') {
  let cur = GUIDE_VIDEOS.some((v) => v.id === initial) ? initial : 'intro';
  const html = `
    <div class="guide-modal vg-modal notranslate" translate="no">
      <button type="button" class="guide-close" id="guide-close" aria-label="닫기">✕</button>
      <div class="guide-head">
        <span class="guide-kicker">🎬 영상으로 보기 · 사용 가이드</span>
        <h3>1분이면 충분해요 — 영상으로 먼저 만나 보세요</h3>
        <p>두 편 모두 실제 PLAY ON 3D 화면으로 만든 공식 안내 영상이에요.</p>
      </div>
      <div class="vg-tabs" role="tablist">
        ${GUIDE_VIDEOS.map((v) => `<button type="button" class="vg-tab${v.id === cur ? ' on' : ''}" data-vg-tab="${v.id}" role="tab" aria-selected="${v.id === cur ? 'true' : 'false'}">${v.tab}</button>`).join('')}
      </div>
      <div class="vg-stage" id="vg-stage"></div>
      <div class="guide-actions">
        <a class="btn btn-hero" id="vg-open-yt" href="https://youtu.be/ALmJpYo7YxU" target="_blank" rel="noopener noreferrer">▶ YouTube에서 크게 보기 ↗</a>
        <button type="button" class="btn btn-white" id="vg-text-guide">📖 5단계 글로 보기</button>
      </div>
    </div>`;
  const modal = openModal(html, { cls: 'modal-guide vg-modal-wrap' });
  if (!modal) return;
  function paint() {
    const v = GUIDE_VIDEOS.find((x) => x.id === cur) || GUIDE_VIDEOS[0];
    modal.querySelectorAll('.vg-tab').forEach((b) => { const on = b.dataset.vgTab === v.id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const stage = modal.querySelector('#vg-stage');
    if (stage) stage.innerHTML = `<iframe id="vg-iframe" src="https://www.youtube.com/embed/${v.yt}?rel=0&playsinline=1" title="${v.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    const a = modal.querySelector('#vg-open-yt'); if (a) a.href = `https://youtu.be/${v.yt}`;
  }
  modal.querySelectorAll('.vg-tab').forEach((b) => b.addEventListener('click', () => { cur = b.dataset.vgTab; paint(); }));
  modal.querySelector('#guide-close')?.addEventListener('click', () => closeModal());
  modal.querySelector('#vg-text-guide')?.addEventListener('click', () => { closeModal(); openClassGuideModal(); });
  paint();
  try { applyI18n(modal); } catch (_) {}
}

// 🔗 공유하기 (Web Share API 우선 → 없으면 링크 복사 + 토스트)
async function sharePlayOnPage() {
  const url = `${location.origin}${location.pathname}`;
  const payload = { title: 'PLAY ON 3D', text: 'PLAY ON 3D — 1분 만에 만드는 우리 반 3D 게임 월드', url };
  try {
    if (navigator.share) { await navigator.share(payload); return; }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  await copyText(url);
  toast('링크가 복사됐어요!', 'ok');
}
function thumb(img, art, alt) { return img ? `<img class="card-img" src="${img}" alt="${alt}" loading="lazy">` : art; }
import { createStage, THREE } from '../three/engine.js?v=20261220-uh1';
import { buildWorld } from '../three/worlds.js?v=20261220-uh1';
import { createAvatar } from '../three/avatar.js?v=20261220-uh1';

export function mountHome(root, app) {
  const cleanups = [];
    // 독도 글로벌 카드 로고: 로고가 올라와 있을 때만 공개 배너에 표시
  const _logos = getLogos();
  const gbLogosHtml = [['uiwang', '의왕시'], ['dokdoLove', '독도사랑회']]
    .filter(([k]) => _logos[k] && _logos[k].dataUrl)
    .map(([k, t]) => `<img class="gb-logo-img" src="${_logos[k].dataUrl}" alt="${t} 로고">`).join('');
root.innerHTML = `
  <div class="landing notranslate" translate="no">
    <header class="nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <button type="button" class="nav-link" data-scroll="spaces">공간 템플릿</button>
        <button type="button" class="nav-link" data-scroll="games">미니게임</button>
        <button type="button" class="nav-link" data-scroll="research">학습 효과</button>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link tn-top-link" href="#/tournaments">🏆 대회</a>
        <button type="button" class="nav-link" data-scroll="reviews">리뷰</button>
        <a class="nav-link" href="#/admin">관리자</a>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <section class="hero">
      <div class="hero-copy">
        <span class="hero-badge">🎮 설치 없이 웹에서 바로 · 무료로 시작</span>
        <h1>1분 만에 만드는<br>우리 반 <em>3D 게임 월드</em></h1>
        <p class="hero-sub">설치 없이 웹에서 바로! 공간과 게임을 고르고 문제만 올리면 수업·행사가 3D 게임으로 변해요.</p>
        <div class="hero-cta">
          <a class="btn btn-hero" href="#/create" id="hero-create">3D 방 만들기 (1분) <span>→</span></a>
          <button type="button" class="btn btn-hero-ghost" id="hero-video-guide">🎬 영상으로 보기 · 사용 가이드</button>
          <a class="btn btn-hero-ghost" href="#/room/DOKDO" id="hero-dokdo"><span class="hero-dokdo-flag">🇰🇷</span> <span>독도 행사 맵 바로 체험</span></a>
          <button type="button" class="btn btn-hero-ghost pwa-hero-btn" data-pwa-install id="hero-install">📲 <span class="pwa-label">앱 설치</span></button>
        </div>
        <ul class="hero-points">
          <li>✅ 초등 1학년부터 어르신까지 1분이면 OK</li>
          <li>✅ 공간·게임 여러 개 골라도 자동으로 연결</li>
          <li>✅ 문제만 올리면 ${GAMES.length}개 게임에서 자동 퀴즈</li>
        </ul>
      </div>
      <div class="hero-visual">
        <div class="hero-canvas-wrap">
          <canvas id="hero-canvas" aria-label="PLAY ON 3D 실시간 3D 미리보기"></canvas>
          <div class="hero-live-tag">🟢 LIVE 3D 미리보기</div>
          <div class="hero-chip chip-a">🏫 학교 · 🎡 놀이공원</div>
          <div class="hero-chip chip-b">🧠 게임 속 자동 문제 풀이</div>
        </div>
      </div>
    </section>

    <section class="global-banner" id="dokdo-global-banner">
      <div class="gb-text">
        <div class="tag-row"><span class="tag tag-teal">대표 특별 공간</span><span class="tag tag-yellow">의왕시 × 의왕시 독도사랑회</span></div>
        <h2>🇰🇷 독도 글로벌 체험관</h2>
        <p>인천공항 ✈️ · 제주 🏝️ · 부산 🌊 <b>3개 출발 코스</b>에서 미니게임 미션을 깨고, 울릉도를 거쳐 <b>독도 최종 행사장</b>에서 명예 방문 인증서를 받아요!</p>
        <div class="hero-cta">
          <a class="btn btn-teal" href="#/dokdo-global" id="home-global-enter">🌏 독도 글로벌 체험관 입장 →</a>
          <a class="btn btn-white" href="#/rentals">🏢 대여 공간 전체 보기</a>
        </div>
        ${gbLogosHtml ? `<div class="gb-logos">${gbLogosHtml}</div>` : ''}
      </div>
      <div class="gb-art">
        <div class="gb-course-row"><span class="gb-course-tag" style="--c:#4f7cff">✈️ A 인천공항</span><span class="gb-arrow">→</span><span class="gb-course-tag" style="--c:#ff8a3c">🏝️ B 제주</span><span class="gb-arrow">→</span><span class="gb-course-tag" style="--c:#1fb573">🌊 C 부산</span></div>
        <div class="gb-route"><span>🛫 출발</span><i>→</i><span>🏯 관광지</span><i>→</i><span>🏝️ 울릉도</span><i>→</i><span class="gb-final">🇰🇷 독도 행사장</span></div>
        <div class="gb-features"><span>🎤 메인 무대 + LED</span><span>🏛️ 홍보관</span><span>📸 포토존</span><span>🎓 인증서 발급</span></div>
      </div>
    </section>

    <section class="section tourn-banner" id="tournaments-banner">
      <div class="tb-head">
        <div>
          <span class="tb-kicker">🏆 NEW · 3D 대회</span>
          <h2>🏆 3D 대회 · 반 대항전</h2>
          <p>배틀링고 정식 토너먼트와 PLAY ON 3D 가벼운 반 대항전을 한 곳에서 열어요.</p>
        </div>
        <span class="soft-badge">🧪 단독·시연 모드 · 다기기 실시간 동기화 연결 준비됨</span>
      </div>
      <div class="tb-grid">
        <a class="tb-card tb-official" href="#/tournaments?tab=official" id="home-tourn-official">
          <span class="tb-tag">배틀링고 정식 대회</span>
          <h3>🏆 정식 토너먼트</h3>
          <p class="tb-desc">1:1 · 2:2 · 3:3 · 30명 단체전 — 16:9 골드 중계·랭킹·인증서</p>
          <p class="tb-points">1:1 개인전 · 2:2 팀전 · 3:3 팀전 · 최대 30명</p>
          <span class="tb-go">배틀링고 × PLAY ON 3D 대회 센터 →</span>
        </a>
        <a class="tb-card tb-class" href="#/tournaments?tab=class" id="home-tourn-class">
          <span class="tb-tag">PLAY ON 3D 단독</span>
          <h3>⚡ 가벼운 반 대항전</h3>
          <p class="tb-desc">3클릭으로 방 만들기 → QR 초대 → 시연 경기 → 16:9 중계</p>
          <p class="tb-points">3클릭 개설 · QR 초대 · 시연 경기 · 중계·시상식</p>
          <span class="tb-go">3클릭으로 반 대항전 열기 →</span>
        </a>
      </div>
    </section>

    <section class="section live-venues" id="live-venues">
      <div class="section-head">
        <div>
          <h2>🌐 PLAY ON 3D 통합 허브 — 모든 3D 체험관 한 곳에서</h2>
          <p>이 페이지 하나만 열면 <b>독도 · 말문클릭 · 영고 · 한겨레중 · 의왕수련관 · 독도사랑회 의왕지회 전시관 · AI 동물 헌터 3D</b> — 7개 3D 체험관으로 바로 들어갈 수 있어요. 각 체험관에는 <b>← PLAY ON 3D 허브로 돌아가기</b> 동선을 연결합니다.</p>
        </div>
        <div class="hub-head-actions">
          <span class="soft-badge">🟢 LIVE 7 · 전체 체험관 오픈!</span>
          <a class="hub-tool-btn" href="#/my" id="home-my-btn">📊 내 학습 기록</a>
          <button type="button" class="hub-tool-btn" id="home-guide-btn">🎬 수업 가이드</button>
          <button type="button" class="hub-tool-btn hub-share-btn" id="home-share-btn">🔗 공유하기</button>
        </div>
      </div>
      <div class="hub-grid">
        <a class="hub-card" href="#/dokdo-global">
          <div class="hub-thumb" data-hub="dokdo" style="--c1:#0e8f7a;--c2:#6fe0c8">
            <img class="hub-img" src="./assets/hub/dokdo.jpg" alt="독도 글로벌 체험관 3D" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">독도 글로벌 체험관</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">지자체 · 행사</span>
            <h3>의왕시 × 의왕시 독도사랑회</h3>
            <div class="hub-foot"><span>공항·제주·부산 → 울릉도 → 독도</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/malmun-3d-town/" target="_blank" rel="noopener noreferrer">
          <div class="hub-thumb" data-hub="malmun" style="--c1:#8a4b1f;--c2:#f3b06a">
            <img class="hub-img" src="./assets/hub/malmun.jpg" alt="말문클릭 3D 카페 탈출" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">말문클릭 3D · 카페 탈출</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">한국어 · 카페</span>
            <h3>코리언클릭 국제교육원</h3>
            <div class="hub-foot"><span>장소별 3D 방탈출 · 한국어</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/younggo-3d-escape/" target="_blank" rel="noopener noreferrer">
          <div class="hub-thumb" data-hub="younggo" style="--c1:#20408f;--c2:#7fb4ff">
            <img class="hub-img" src="./assets/hub/younggo.jpg" alt="영고학원 3D 영어 방탈출" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">영고학원 3D 영어 방탈출</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">영어학원</span>
            <h3>영고 · 영어 3D 방탈출</h3>
            <div class="hub-foot"><span>학원 상담 · 영업용</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/hangyeore-3d-school/" target="_blank" rel="noopener noreferrer">
          <div class="hub-thumb" data-hub="hangyeore" style="--c1:#0f7a4f;--c2:#8fe3b0">
            <img class="hub-img" src="./assets/hub/hangyeore.jpg?v=20261220-hy2" alt="한겨레중학교 1~3층 3D" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">한겨레중 1~3층 반탈출</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">중학교 · 1~3층</span>
            <h3>한겨레중학교</h3>
            <div class="hub-foot"><span>교실 · 복도 · 계단 반별 탈출</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/uyf-3d-center/" target="_blank" rel="noopener noreferrer">
          <div class="hub-thumb" data-hub="uiwang" style="--c1:#8f2340;--c2:#ffb3c4">
            <img class="hub-img" src="./assets/hub/uiwang.jpg?v=20261220-uiwang2" alt="의왕시청소년수련관 3D 체험관" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">의왕시청소년수련관 3D</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">청소년수련관</span>
            <h3>의왕시청소년수련관</h3>
            <div class="hub-foot"><span>4개 체험 존 · 스탬프 10개 EXIT 탈출</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/dokdo-uiwang-exhibit-3d/" target="_blank" rel="noopener noreferrer">
          <div class="hub-thumb" data-hub="dokdoExhibit" style="--c1:#134a8e;--c2:#7fc4ff">
            <img class="hub-img" src="./assets/hub/dokdo-uiwang-exhibit.jpg?v=20261220-live6" alt="독도사랑회 의왕지회 3D 디지털 전시관" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">독도사랑회 의왕지회 3D 디지털 전시관</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">독도 · 디지털 전시관</span>
            <h3>(사)영토지킴이 독도사랑회 의왕지회</h3>
            <div class="hub-foot"><span>중앙 LED 스크린 · 4개 전시 구역 · 명예 관람 인증서</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/animal-hunter-3d/" target="_blank" rel="noopener noreferrer" id="hub-animal-hunter">
          <div class="hub-thumb" data-hub="animalHunter" style="--c1:#0f766e;--c2:#7ee8c6">
            <img class="hub-img" src="./assets/hub/animal-hunter.jpg?v=20261220-uh1" alt="AI 동물 헌터 3D" loading="lazy">
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">🐾 AI 동물 헌터 3D</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">동물 · 3D 도감</span>
            <h3>메아리와 말로 찾는 3D 도감</h3>
            <div class="hub-foot"><span>동물 16종 · 말로 찾기 · 한/영 · 초1/70대 안심 모드</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
      </div>
      <p class="hub-credit">사진 출처 · 독도·말문클릭·독도사랑회 의왕지회 전시관·AI 동물 헌터 3D = 실제 3D 캡처 / 영고 = Wikimedia Commons CC0 (제작자: Wikideas1 · TheCatalyst31) / 의왕시청소년수련관·한겨레중학교 = 제공 사진</p>
    </section>

    <section class="dokdo-banner" id="dokdo">
      <div class="dokdo-text">
        <div class="tag-row"><span class="tag tag-red">추천 샘플</span><span class="tag tag-yellow">클릭 한 번으로 바로 체험</span></div>
        <h2><span class="dokdo-flag">🇰🇷</span> <span>독도 행사 맵</span> <small>바로 체험</small></h2>
        <p>동해 바다 위 독도에서 펼쳐지는 행사! <b>독도 골든벨</b> 문제를 풀고, 달리기·박 터뜨리기 게임까지 한 번에 즐겨요.</p>
        <div class="dokdo-cta">
          <a class="btn btn-red" href="#/room/DOKDO" id="dokdo-enter">🚀 지금 바로 입장 →</a>
          <a class="btn btn-white" href="#/create?space=dokdo">이 공간으로 방 만들기</a>
        </div>
      </div>
      <div class="dokdo-art">${thumb(SPACE_IMG.dokdo, spaceArt('dokdo'), '독도 글로벌 체험관 3D')}<span class="live-pill">🟢 지금 입장 가능</span></div>
    </section>

    <section class="section" id="spaces">
      <div class="section-head">
        <div>
          <h2>인기 3D 공간 템플릿</h2>
          <p>마음에 드는 공간을 고르면 게임 부스가 자동으로 설치돼요. 여러 공간을 골라도 돼요!</p>
        </div>
        <a class="link-more" href="#/create">전체 공간으로 방 만들기 →</a>
      </div>
      <div class="space-grid">
        ${SPACES.map((s) => `
          <article class="tpl-card ${s.sample ? 'is-sample' : ''}" data-space="${s.id}">
            <div class="tpl-art">${thumb(SPACE_IMG[s.id], spaceArt(s.id), s.name)}<span class="tpl-emoji">${s.emoji}</span>${s.sample ? '<span class="tpl-ribbon">추천 샘플</span>' : ''}</div>
            <div class="tpl-body">
              <h3>${s.name}</h3>
              <p>${s.tagline}</p>
              <div class="tpl-games">${s.recommended.slice(0, 3).map((g) => `<span class="mini-badge">${GAME_MAP[g].emoji} ${GAME_MAP[g].name}</span>`).join('')}</div>
              <div class="tpl-actions">
                <a class="btn btn-card" href="#/create?space=${s.id}">이 공간으로 방 만들기</a>
                ${s.sample ? '<a class="btn btn-card-ghost" href="#/room/DOKDO">바로 체험</a>' : ''}
              </div>
            </div>
          </article>`).join('')}
      </div>
    </section>

    <section class="section" id="games">
      <div class="section-head">
        <div>
          <h2>자동 연결 미니게임 ${GAMES.length}종</h2>
          <p>게임을 고르면 고른 공간에 <b>트랙·부스·비밀의 문</b>이 자동으로 생겨요. 요리·편의점 계산·농구·축구·수영·볼링까지 <b>${GAMES.length}종</b>, 게임을 성공하면 같은 문제가 나와요! 게임마다 <b>🟢 쉬움 · 🟡 보통 · 🔴 어려움</b> 난이도와 <b>⭐ 별 3개</b> 평가, 최고 기록 저장까지!</p>
        </div>
        <span class="soft-badge">🧠 공통 퀴즈 엔진 · 문제는 한 번만 올리면 끝</span>
      </div>
      <div class="game-row">
        ${GAMES.map((g) => `
          <article class="game-card" data-game="${g.id}" style="--gc:${g.color}">
            <div class="game-art">${thumb(GAME_IMG[g.id], gameArt(g.id), g.name)}<span class="game-emoji">${g.emoji}</span>${GAME_IMG[g.id] ? '' : '<span class="game-art-badge">3D 아트</span>'}</div>
            <div class="game-body">
              <h3>${g.name}</h3>
              <p class="game-tag">${g.tagline}</p>
              <p class="game-desc">${g.desc}</p>
              <span class="auto-badge">⚡ 선택 즉시 자동 설치</span>
            </div>
          </article>`).join('')}
      </div>
    </section>

    <section class="section research" id="research">
      <div class="section-head">
        <div>
          <h2>왜 게임으로 배우면 더 잘 기억할까요?</h2>
          <p>게임 기반 학습은 <b>재미</b>만이 아니라 <b>성적</b>에도 좋다는 연구 결과가 있습니다. 아래는 국제 학술지에 발표된 실제 연구 수치예요.</p>
        </div>
        <span class="soft-badge">📚 국제 학술 연구 · 93편 종합 분석</span>
      </div>

      <div class="research-cards">
        <article class="research-card">
          <div class="rc-emoji">📈</div>
          <div class="rc-num">70<small>%</small></div>
          <div class="rc-title">시험 점수·최종 성적 <b>유의미하게 향상</b></div>
          <div class="rc-sub">국제 학술지 93편 종합 분석에서 통계적으로 검증된 연구 비율</div>
        </article>
        <article class="research-card">
          <div class="rc-emoji">🇹🇼</div>
          <div class="rc-num">+8.73<small>점</small></div>
          <div class="rc-title">대만 영어 수업 (Hung, 2017)</div>
          <div class="rc-sub">기존 수업 <b>77.45점</b> → 게임 기반 수업 <b>86.18점</b></div>
        </article>
        <article class="research-card">
          <div class="rc-emoji">🇺🇸</div>
          <div class="rc-num">+22.73<small>점</small></div>
          <div class="rc-title">미국 Purdue대 (Bawa, 2018)</div>
          <div class="rc-sub">기존 수업 <b>56.83점</b> → 게임 기반 수업 <b>79.56점</b></div>
        </article>
      </div>

      <div class="research-chart-wrap">
        <div class="research-legend"><span class="lg lg-a"></span><span>기존 수업</span><span class="lg lg-b"></span><span>게임 기반 수업</span></div>
        <div class="research-chart" role="img" aria-label="기존 수업과 게임 기반 수업의 점수 비교 막대그래프">
          <div class="rc-row">
            <div class="rc-label">대만 영어 수업<br><small>Hung, 2017</small></div>
            <div class="rc-bars">
              <div class="rc-bar rc-a" style="--v:77.45"><span>77.45점</span></div>
              <div class="rc-bar rc-b" style="--v:86.18"><span>86.18점</span></div>
            </div>
          </div>
          <div class="rc-row">
            <div class="rc-label">미국 Purdue대<br><small>Bawa, 2018</small></div>
            <div class="rc-bars">
              <div class="rc-bar rc-a" style="--v:56.83"><span>56.83점</span></div>
              <div class="rc-bar rc-b" style="--v:79.56"><span>79.56점</span></div>
            </div>
          </div>
          <div class="rc-scale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100점</span></div>
        </div>
      </div>

      <p class="research-note">※ 위 수치는 게임 기반 학습 플랫폼(Kahoot!)에 대한 국제 학술 연구 결과이며, 본 서비스의 자체 측정 결과가 아닙니다.</p>
      <p class="research-src"><span>출처 · Wang, A. I., &amp; Tahir, R. (2020). Computers &amp; Education, Vol. 149.</span> <a href="https://doi.org/10.1016/j.compedu.2020.103818" target="_blank" rel="noopener noreferrer">doi.org/10.1016/j.compedu.2020.103818</a></p>
    </section>

    ${reviewsSectionHtml()}

    <section class="steps" id="how">
      <h2>3단계로 끝나요</h2>
      <p class="steps-sub">선생님도, 학생도, 행사 진행자도 누구나 뚝딱 만들 수 있어요.</p>
      <div class="steps-row">
        <div class="step-card"><span class="step-no">1</span><div class="step-emoji">🏫</div><h3>공간 고르기</h3><p>학교 · 놀이공원 · 바닷가 · 부엌 · 회사에서 골라요. 여러 개도 OK!</p></div>
        <div class="step-arrow">→</div>
        <div class="step-card"><span class="step-no">2</span><div class="step-emoji">🏃</div><h3>게임 고르기</h3><p>달리기 · 방탈출에 요리 · 농구 · 축구 · 수영 · 볼링까지 ${GAMES.length}종 중 골라요.</p></div>
        <div class="step-arrow">→</div>
        <div class="step-card"><span class="step-no">3</span><div class="step-emoji">🔗</div><h3>문제 올리고 링크·QR 공유</h3><p>기본 문제를 쓰거나 내 문제를 올리고, 링크·QR로 친구를 초대해요.</p></div>
      </div>
      <div class="steps-cta"><a class="btn btn-hero" href="#/create">지금 1분 만에 방 만들기 →</a></div>
    </section>

    <footer class="footer">
      <div class="footer-brand"><span class="brand-mark">🎮</span> PLAY ON <b>3D</b></div>
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/my">📊 내 학습 기록</a><a href="#/admin">관리자 페이지</a></div>
      <div class="footer-note">PLAY ON 3D · 놀면서 배우는 3D 교육 게임 월드</div>
    </footer>
  </div>`;

  // 섹션 스크롤 내비게이션
  root.querySelectorAll('[data-scroll]').forEach((b) => {
    b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ---- 키워드 리뷰 (탭 필터 · 막대그래프 · 3초 리뷰 남기기) ----
  cleanups.push(mountReviews(root));

  // ---- 🎬 수업 가이드 모달 · 🔗 공유하기 ----
  const guideBtn = root.querySelector('#home-guide-btn');
  if (guideBtn) guideBtn.addEventListener('click', () => { try { unlockAudio(); } catch (_) {} openVideoGuideModal('school'); });
  const heroVideoBtn = root.querySelector('#hero-video-guide');
  if (heroVideoBtn) heroVideoBtn.addEventListener('click', () => { try { unlockAudio(); } catch (_) {} openVideoGuideModal('intro'); });
  const shareBtn = root.querySelector('#home-share-btn');
  if (shareBtn) shareBtn.addEventListener('click', sharePlayOnPage);

  // ---- 히어로 실시간 3D 미리보기 ----
  let stage = null; let ro = null; let waveTimer = null;
  try {
    const canvas = root.querySelector('#hero-canvas');
    stage = createStage(canvas, { shadowSize: 1024, pixelRatioCap: 1.5 });
    const world = buildWorld('park', { installedGames: ['run100'] });
    stage.scene.add(world.group);
    if (world.sky) stage.scene.add(world.sky);
    stage.scene.fog = new THREE.Fog('#ffeaf3', 34, 100);
    const hero = createAvatar({ color: '#ff8a5b', hair: 'cap', outfit: 'hoodie' }, '');
    hero.group.position.set(0.6, 0, 3.6); hero.group.rotation.y = Math.PI + 0.35; hero.group.scale.setScalar(1.15);
    stage.scene.add(hero.group);
    let lastWave = -10;
    stage.addUpdate((dt, t) => {
      world.update(dt, t);
      if (t - lastWave > 4.2) { hero.wave(); lastWave = t; }
      hero.update(dt, { speed: 0, grounded: true, t });
      const a = Math.sin(t * 0.16) * 0.5;
      const cam = stage.camera;
      cam.position.set(Math.sin(a) * 17.5, 8.6 + Math.sin(t * 0.4) * 0.5, Math.cos(a) * 17.5);
      cam.lookAt(0, 2.8, -2.2);
    });
    stage.resize();
    stage.start();
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => { try { stage.resize(); } catch (_) {} });
      ro.observe(canvas.parentElement);
    }
    cleanups.push(() => { if (ro) ro.disconnect(); stage.dispose(); });
    // QA용 표시
    canvas.dataset.ready = '1';
  } catch (e) {
    console.warn('[hero preview] 3D preview fallback:', e && e.message, e && e.stack);
    const wrap = root.querySelector('.hero-canvas-wrap');
    if (wrap) wrap.innerHTML = `<div class="hero-fallback">${spaceArt('park')}<div class="hero-live-tag">🎡 PLAY ON 3D 공간 미리보기</div></div>`;
  }

  return () => { cleanups.forEach((fn) => { try { fn(); } catch (_) {} }); };
}
