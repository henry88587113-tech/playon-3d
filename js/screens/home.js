// PLAY ON 3D — 메인 랜딩(로비): ZEP 스타일 밝고 직관적인 3D 교육 게임 플랫폼 첫 화면
import { SPACES, SPACE_MAP } from '../data/spaces.js?v=20261221-muse1';
import { GAMES, GAME_MAP } from '../data/games.js?v=20261221-muse1';
import { spaceArt, gameArt } from '../core/art.js?v=20261221-muse1';
import { reviewsSectionHtml, mountReviews } from './reviews.js?v=20261221-muse1';
import { toast, copyText } from '../core/ui.js?v=20261221-muse1';
import { getLogos } from '../core/store.js?v=20261221-muse1';
import { hubCatsHtml, bindHubCats } from '../core/hub-cats.js?v=20261221-muse1';
import { VIDEO_GUIDES } from '../data/videos.js?v=20261221-muse1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261221-muse1';
import { getLang, t } from '../core/i18n.js?v=20261221-muse1';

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
};

// 🔗 친구에게 추천하기 (Web Share API 우선 → 없으면 링크 복사 + 토스트 · 7개국어 메시지 자동 전환)
const SHARE_TEXT = {
  ko: '🔥 PLAY ON 3D — 1분 만에 만드는 3D 게임 월드! 한국어·한국 문화를 3D로 바로 체험해 보세요:',
  en: '🔥 PLAY ON 3D — Play and learn in 3D! Try Korean culture, real-life Korean missions and voice driving for free:',
  ja: '🔥 PLAY ON 3D — 3Dで楽しく学ぼう！韓国文化・実践韓国語・音声ドライブを無料で体験：',
  zh: '🔥 PLAY ON 3D — 在3D里边玩边学！免费体验韩国文化、实战韩语和语音驾驶：',
  vi: '🔥 PLAY ON 3D — Chơi và học trong thế giới 3D! Trải nghiệm văn hóa Hàn Quốc, tiếng Hàn thực tế và lái xe bằng giọng nói miễn phí:',
  id: '🔥 PLAY ON 3D — Bermain dan belajar dalam 3D! Coba budaya Korea, bahasa Korea praktis, dan mengemudi dengan suara secara gratis:',
  es: '🔥 PLAY ON 3D — ¡Juega y aprende en 3D! Prueba gratis la cultura coreana, el coreano real y la conducción por voz:',
};
async function sharePlayOnPage() {
  const url = `${location.origin}${location.pathname}`;
  const lang = getLang();
  const text = SHARE_TEXT[lang] || SHARE_TEXT.en;
  const payload = { title: 'PLAY ON 3D', text, url };
  try {
    if (navigator.share) { await navigator.share(payload); return; }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  await copyText(`${text} ${url}`);
  toast(t('🔗 링크가 복사됐어요! 친구에게 붙여넣기만 하면 돼요.'), 'ok');
}
function thumb(img, art, alt) { return img ? `<img class="card-img" src="${img}" alt="${alt}" loading="lazy">` : art; }
// 3D 미리보기(three.js 670KB)는 첫 화면이 그려진 뒤에 동적으로 불러옵니다 (첫 로딩 단축)

export function mountHome(root, app) {
  const cleanups = [];
    // 독도 글로벌 카드 로고: 로고가 올라와 있을 때만 공개 배너에 표시
  const _logos = getLogos();
  const gbLogosHtml = [['uiwang', '의왕시'], ['dokdoLove', '독도사랑회']]
    .filter(([k]) => _logos[k] && _logos[k].dataUrl)
    .map(([k, t]) => `<img class="gb-logo-img" src="${_logos[k].dataUrl}" alt="${t} 로고">`).join('');
root.innerHTML = `
  <div class="landing notranslate" translate="no">
    <header class="nav landing-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <button type="button" class="nav-link" data-scroll="spaces">공간 템플릿</button>
        <button type="button" class="nav-link" data-scroll="games">미니게임</button>
        <button type="button" class="nav-link" data-scroll="research">학습 효과</button>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link tn-top-link" href="#/tournaments">🏆 대회</a>
        <a class="nav-link" href="#/videos">🎬 영상·가이드</a>
        <button type="button" class="nav-link" data-scroll="reviews">리뷰</button>
        <span class="owner-admin-slot" data-owner-admin-slot></span>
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
          <a class="btn btn-hero btn-hero-main" href="#/create" id="hero-create">3D 방 만들기 (1분) <span>→</span></a>
        </div>
        <div class="hero-quick">
          <button type="button" class="hero-quick-chip is-hot" data-scroll="top3" id="hero-top3">🔥 인기 체험 TOP 3</button>
          <a class="hero-quick-chip" href="#/room/DOKDO" id="hero-dokdo"><span class="hero-dokdo-flag">🇰🇷</span> <span>독도 행사 맵</span></a>
          <button type="button" class="hero-quick-chip" data-pwa-install id="hero-install">📲 <span class="pwa-label">앱 설치</span></button>
        </div>
        <ul class="hero-points">
          <li>✅ 처음 온 외국인이라면 🔥 인기 체험 TOP 3부터!</li>
          <li>✅ 초등 1학년부터 어르신까지 1분이면 OK</li>
          <li>✅ 공간·게임 여러 개 골라도 자동으로 연결</li>
          <li>✅ 문제만 올리면 ${GAMES.length}개 게임에서 자동 퀴즈</li>
        </ul>
      </div>
      <div class="hero-visual">
        <div class="hero-canvas-wrap">
          <canvas id="hero-canvas" aria-label="PLAY ON 3D 실시간 3D 미리보기"></canvas>
          <div class="hero-canvas-load" id="hero-canvas-load" aria-hidden="true"><span class="hcl-spin"></span><span>3D 미리보기 불러오는 중…</span></div>
          <div class="hero-live-tag">🟢 LIVE 3D 미리보기</div>
          <div class="hero-chip chip-a">🏫 학교 · 🎡 놀이공원</div>
          <div class="hero-chip chip-b">🧠 게임 속 자동 문제 풀이</div>
        </div>
      </div>
    </section>

    <section class="section top3-band" id="top3">
      <div class="top3-head">
        <div>
          <span class="top3-kicker">🔥 인기 체험 TOP 3</span>
          <h2>처음 오셨나요? 1 → 2 → 3 순서대로 눌러 보세요!</h2>
          <p>외국인·한국어 학습자 반응이 가장 좋은 3곳 — 클릭 한 번으로 바로 시작!</p>
        </div>
        <div class="top3-head-side">
          <span class="top3-order">추천 순서 1 → 2 → 3</span>
          <button type="button" class="btn-share" data-share-btn>🔗 친구에게 추천하기</button>
        </div>
      </div>
      <div class="top3-grid">
        <a class="top3-card top3-1" href="https://henry88587113-tech.github.io/korea-travel-3d/" target="_blank" rel="noopener noreferrer" data-top3="1" id="top3-korea">
          <div class="top3-thumb">
            <img src="./assets/hub/korea-travel.jpg?v=20261221-muse1" alt="PLAYON KOREA WORLD 서울 경복궁 3D 체험" loading="lazy">
            <span class="top3-hot">🔥 HOT</span>
            <span class="top3-rank" aria-label="TOP 1">1</span>
          </div>
          <div class="top3-body">
            <span class="top3-tag">🇰🇷 서울 여행 · 한국 문화</span>
            <h3>PLAYON KOREA WORLD</h3>
            <p class="top3-appeal">₩500,000으로 서울 5곳 정복 + 한복 체험</p>
            <span class="top3-go">지금 바로 체험 →</span>
          </div>
        </a>
        <a class="top3-card top3-2" href="https://henry88587113-tech.github.io/malmun-3d-town/" target="_blank" rel="noopener noreferrer" data-top3="2" id="top3-malmun">
          <div class="top3-thumb">
            <img src="./assets/hub/malmun.jpg?v=20261221-muse1" alt="말문 월드 3D 카페 탈출" loading="lazy">
            <span class="top3-hot">🔥 HOT</span>
            <span class="top3-rank" aria-label="TOP 2">2</span>
          </div>
          <div class="top3-body">
            <span class="top3-tag">💬 실전 한국어 · 장소 탈출</span>
            <h3>말문 월드</h3>
            <p class="top3-appeal">카페·편의점·병원 실전 한국어 탈출!</p>
            <span class="top3-go">지금 바로 체험 →</span>
          </div>
        </a>
        <a class="top3-card top3-3" href="https://henry88587113-tech.github.io/ai-drive-3d/" target="_blank" rel="noopener noreferrer" data-top3="3" id="top3-aidrive">
          <div class="top3-thumb">
            <img src="./assets/hub/aidrive.jpg?v=20261221-muse1" alt="AI 드라이브 3D 도심 도로" loading="lazy">
            <span class="top3-hot">🔥 HOT</span>
            <span class="top3-rank" aria-label="TOP 3">3</span>
          </div>
          <div class="top3-body">
            <span class="top3-tag">🚗 한국어 운전 · 음성 명령</span>
            <h3>AI 드라이브 3D</h3>
            <p class="top3-appeal">직진·우회전! 한국어 말로 운전하기</p>
            <span class="top3-go">지금 바로 체험 →</span>
          </div>
        </a>
      </div>
    </section>

    <section class="section home-video-banner" id="home-videos">
      <div class="hvb-card">
        <a class="hvb-thumb" href="#/videos" id="home-videos-thumb" aria-label="영상 · 가이드 모음 보기">
          <img src="./assets/videos/video-world-intro.jpg?v=20261221-muse1" alt="PLAY ON 3D 영상 · 가이드 모음 대표 썸네일" loading="lazy">
          <span class="hvb-play" aria-hidden="true">▶</span>
          <span class="hvb-tag">🎬 ${VIDEO_GUIDES.length}편</span>
        </a>
        <div class="hvb-copy">
          <span class="hvb-kicker">🎬 영상 · 가이드 모음</span>
          <h2>1분이면 충분해요 — 영상으로 먼저 만나 보세요</h2>
          <p class="hvb-desc">월드 전체 소개 · 한겨레중 수업 가이드 — 2편을 한 곳에서 영상으로 확인해 보세요.</p>
          <a class="btn btn-hero" href="#/videos" id="home-videos-btn">▶ 영상 · 가이드 모음 보러가기 →</a>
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
          <p>친구 폰·PC와 바로 겨루는 간편 실시간 대결, 배틀링고 정식 토너먼트, 로그인 없이 구경하는 혼자 시연 미리보기를 한 곳에서 열어요.</p>
        </div>
        <span class="soft-badge">🟢 간편 실시간 대결 · 🔐 방 만들기·입장은 로그인</span>
      </div>
      <div class="tb-grid">
        <a class="tb-card tb-quick" href="#/tournaments?tab=quick" id="home-tourn-quick">
          <span class="tb-tag">NEW · 간편 실시간 대결</span>
          <h3>⚡ 간편 실시간 대결</h3>
          <p class="tb-desc">로그인만 하면 끝! 4자리 코드·QR로 다른 폰·PC에서 바로 1:1 · 2:2 · 3:3 · 최대 30명 실시간 대결</p>
          <p class="tb-points">4자리 코드 · QR 초대 · 실시간 중계 · 0원</p>
          <span class="tb-go">⚡ 간편 실시간 대결 시작 →</span>
        </a>
        <a class="tb-card tb-official" href="#/tournaments?tab=official" id="home-tourn-official">
          <span class="tb-tag">배틀링고 정식 대회</span>
          <h3>🏆 정식 토너먼트</h3>
          <p class="tb-desc">1:1 · 2:2 · 3:3 · 30명 단체전 — 16:9 골드 중계·랭킹·인증서</p>
          <p class="tb-points">1:1 개인전 · 2:2 팀전 · 3:3 팀전 · 최대 30명</p>
          <span class="tb-go">배틀링고 × PLAY ON 3D 대회 센터 →</span>
        </a>
        <a class="tb-card tb-class" href="#/tournaments?tab=class" id="home-tourn-class">
          <span class="tb-tag">PLAY ON 3D 단독</span>
          <h3>👀 혼자 시연 미리보기</h3>
          <p class="tb-desc">로그인 없이 3클릭으로 방 만들기 → QR 초대 → 시연 경기 → 16:9 중계</p>
          <p class="tb-points">로그인 불필요 · 3클릭 개설 · 시연 경기 · 중계·시상식</p>
          <span class="tb-go">👀 혼자 시연 미리보기 열기 →</span>
        </a>
      </div>
    </section>

    <section class="section live-venues" id="live-venues">
      <div class="section-head">
        <div>
          <h2>🌐 PLAY ON 3D 통합 허브 — 모든 3D 체험관 한 곳에서</h2>
          <p>이 페이지 하나만 열면 <b>PLAYON KOREA WORLD · 말문 월드 · AI 드라이브 3D · 독도 · 영고 · 한겨레중 · 의왕수련관 · 독도사랑회 의왕지회 전시관</b> 3D 체험관으로 바로 들어갈 수 있어요. 각 체험관에는 <b>← PLAY ON 3D 허브로 돌아가기</b> 동선을 연결합니다.</p>
        </div>
        <div class="hub-head-actions">
          <span class="soft-badge">🟢 LIVE 8 · 전체 체험관 오픈!</span>
          <a class="hub-tool-btn" href="#/my" id="home-my-btn">📊 내 학습 기록</a>
          <a class="hub-tool-btn hub-chat-btn" href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer" id="home-chat-btn">💬 학생 실시간 채팅방 (@AI 하나쌤)</a>
          <button type="button" class="hub-tool-btn hub-share-btn" id="home-share-btn" data-share-btn>🔗 친구에게 추천하기</button>
        </div>
      </div>
      ${hubCatsHtml()}
      <div class="hub-grid">
        <a class="hub-card is-hot" href="https://henry88587113-tech.github.io/korea-travel-3d/" target="_blank" rel="noopener noreferrer" data-cats="travel" id="hub-korea">
          <div class="hub-thumb" data-hub="korea" style="--c1:#d94a1f;--c2:#ffd36e">
            <img class="hub-img" src="./assets/hub/korea-travel.jpg?v=20261221-muse1" alt="PLAYON KOREA WORLD 서울 경복궁 3D 체험" loading="lazy">
            <span class="hub-hot">🔥 HOT</span>
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">PLAYON KOREA WORLD</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">🇰🇷 서울 여행 · 한국 문화</span>
            <h3>PLAYON KOREA WORLD</h3>
            <p class="hub-appeal">₩500,000으로 서울 5곳 정복 + 한복 체험</p>
            <div class="hub-foot"><span>경복궁·명동·N서울타워·홍대·한강</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <article class="hub-card hub-card-more is-hot" data-cats="malmun">
          <a class="hub-card-link" href="https://henry88587113-tech.github.io/malmun-3d-town/" target="_blank" rel="noopener noreferrer">
            <div class="hub-thumb" data-hub="malmun" style="--c1:#8a4b1f;--c2:#f3b06a">
              <img class="hub-img" src="./assets/hub/malmun.jpg?v=20261221-muse1" alt="말문 월드 3D 카페 탈출" loading="lazy">
              <span class="hub-hot">🔥 HOT</span>
              <span class="hub-state live">🟢 LIVE</span>
              <div class="hub-thumb-title">말문 월드 · 카페 탈출</div>
            </div>
            <div class="hub-meta">
              <span class="hub-tag">한국어 · 카페</span>
              <h3>코리언클릭 국제교육원</h3>
              <p class="hub-appeal">카페·편의점·병원 실전 한국어 탈출!</p>
              <div class="hub-foot"><span>장소별 3D 방탈출 · 한국어</span><span class="hub-go">입장하기 →</span></div>
            </div>
          </a>
          <a class="hub-more-btn" href="https://henry88587113-tech.github.io/malmun-3d-town/#/more" target="_blank" rel="noopener noreferrer" data-more="malmun">🎮 일상·동물·우리집·드라이브 4종 →</a>
        </article>
        <a class="hub-card is-hot" href="https://henry88587113-tech.github.io/ai-drive-3d/" target="_blank" rel="noopener noreferrer" data-cats="malmun younggo" id="hub-aidrive">
          <div class="hub-thumb" data-hub="aidrive" style="--c1:#1f7a4d;--c2:#b8f0c8">
            <img class="hub-img" src="./assets/hub/aidrive.jpg?v=20261221-muse1" alt="AI 드라이브 3D 도심 도로" loading="lazy">
            <span class="hub-hot">🔥 HOT</span>
            <span class="hub-state live">🟢 LIVE</span>
            <div class="hub-thumb-title">AI 드라이브 3D</div>
          </div>
          <div class="hub-meta">
            <span class="hub-tag">🚗 한국어 운전 · 음성 명령</span>
            <h3>AI 드라이브 · 내비게이션 3D</h3>
            <p class="hub-appeal">직진·우회전! 한국어 말로 운전하기</p>
            <div class="hub-foot"><span>음성 명령 10종 · 내비 따라 운전 · 자유 길찾기</span><span class="hub-go">입장하기 →</span></div>
          </div>
        </a>
        <a class="hub-card" href="#/dokdo-global" data-cats="school">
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
        <article class="hub-card hub-card-more" data-cats="younggo">
          <a class="hub-card-link" href="https://henry88587113-tech.github.io/younggo-3d-escape/" target="_blank" rel="noopener noreferrer">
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
          <a class="hub-more-btn" href="https://henry88587113-tech.github.io/younggo-3d-escape/#/more" target="_blank" rel="noopener noreferrer" data-more="younggo">🎮 일상·동물·우리집·드라이브 4종 →</a>
        </article>
        <a class="hub-card" href="https://henry88587113-tech.github.io/hangyeore-3d-school/" target="_blank" rel="noopener noreferrer" data-cats="school">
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
        <a class="hub-card" href="https://henry88587113-tech.github.io/uyf-3d-center/" target="_blank" rel="noopener noreferrer" data-cats="school">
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
        <a class="hub-card" href="https://henry88587113-tech.github.io/dokdo-uiwang-exhibit-3d/" target="_blank" rel="noopener noreferrer" data-cats="school">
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
      </div>
      <p class="hub-credit">사진 출처 · PLAYON KOREA WORLD·독도·말문클릭·독도사랑회 의왕지회 전시관·AI 드라이브 3D = 실제 3D 캡처 / 영고 = Wikimedia Commons CC0 (제작자: Wikideas1 · TheCatalyst31) / 의왕시청소년수련관·한겨레중학교 = 제공 사진</p>
      <a class="chat-band" href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer" id="hub-chat-band">
        <span class="chat-band-ic" aria-hidden="true">💬</span>
        <span class="chat-band-copy">
          <b>PLAYON Chat — 학생 실시간 채팅방</b>
          <p>공지 · 수다 · 한국어 질문 · 대회 질문을 한 곳에서! @AI 하나쌤이 24시간 7개국어로 답장해요.</p>
        </span>
        <span class="chat-band-go">💬 채팅방 입장하기 →</span>
      </a>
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
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/my">📊 내 학습 기록</a><a href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer">💬 PLAYON Chat</a><button type="button" class="footer-share" data-share-btn>🔗 친구에게 추천하기</button><a class="footer-lock" href="#/admin" data-admin-login-link aria-label="관리자 로그인" title="관리자 로그인">🔒</a><span data-owner-admin-slot data-owner-variant="footer"></span></div>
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
  // 🔒 대표 계정에게만 🔒 관리자 버튼 표시 (방문객·비대표 계정 DOM에서 제거)
  cleanups.push(mountOwnerGuard(root));

  // ---- 🌐 허브 카테고리 필터 탭 · 🔗 공유하기 ----
  try { bindHubCats(root); } catch (e) { console.warn('[hub-cats]', e && e.message); }
  // 🔗 친구에게 추천하기 — TOP 3 · 통합 허브 · 푸터의 모든 공유 버튼 1클릭 연결
  root.querySelectorAll('[data-share-btn], #home-share-btn').forEach((b) => b.addEventListener('click', sharePlayOnPage));

  // ---- 히어로 실시간 3D 미리보기 (three.js 모듈은 첫 화면 뒤 비동기 로딩) ----
  let stage = null; let ro = null;
  let disposedHome = false;
  cleanups.push(() => { disposedHome = true; if (ro) { try { ro.disconnect(); } catch (_) {} ro = null; } if (stage) { try { stage.dispose(); } catch (_) {} stage = null; } });
  const startHeroPreview = async () => {
    try {
      const [eng, wld, avt] = await Promise.all([
        import('../three/engine.js?v=20261221-muse1'),
        import('../three/worlds.js?v=20261221-muse1'),
        import('../three/avatar.js?v=20261221-muse1'),
      ]);
      if (disposedHome) return;
      const canvas = root.querySelector('#hero-canvas');
      if (!canvas) return;
      const { createStage, THREE } = eng;
      const { buildWorld } = wld;
      const { createAvatar } = avt;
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
        ro = new ResizeObserver(() => { try { stage && stage.resize(); } catch (_) {} });
        ro.observe(canvas.parentElement);
      }
      const loadEl = root.querySelector('#hero-canvas-load');
      if (loadEl) loadEl.remove();
      // QA용 표시
      canvas.dataset.ready = '1';
    } catch (e) {
      console.warn('[hero preview] 3D preview fallback:', e && e.message, e && e.stack);
      if (disposedHome) return;
      const wrap = root.querySelector('.hero-canvas-wrap');
      if (wrap) wrap.innerHTML = `<div class="hero-fallback">${spaceArt('park')}<div class="hero-live-tag">🎡 PLAY ON 3D 공간 미리보기</div></div>`;
    }
  };
  // 첫 화면이 먼저 그려지고 부팅 막대가 걷힌 뒤에 three.js(670KB)를 불러옵니다.
  // (three.js 파싱·WebGL 초기화가 첫 화면을 막지 않도록 450ms 뒤 + 유휴 시간에 시작)
  setTimeout(() => {
    if (disposedHome) return;
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => { if (!disposedHome) startHeroPreview(); }, { timeout: 600 });
    else startHeroPreview();
  }, 450);

  return () => { cleanups.forEach((fn) => { try { fn(); } catch (_) {} }); };
}
