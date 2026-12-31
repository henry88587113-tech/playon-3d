// PLAY ON 3D — 메인 허브: 유튜브 재생목록처럼 초깔끔한 3카테고리(🇰🇷 한국어 · 🇺🇸 영어 · 🎉 행사·대회) 탭
// · 2026-12-23 playlist-hub1 (주은 양 실사용자 피드백): "3D 사이트는 너무 복잡해 · 챕터가 정리 되어있으면 좋겠어 ·
//   유튜브에 재생목록이 있듯이 · 한국어, 영어, 행사 이렇게 나누고 그 카테고리에 맞게 넣어놓고 정리하면 찾아보기 쉽고 편하잖아"
// · 최상단에 큰 3개 카테고리 탭 → 탭마다 번호(01·02·…) + 제목 + 1줄 설명 + [바로 들어가기 →] 챕터 카드만 보이게 정리.
// · 공간 템플릿·미니게임·학습 효과·리뷰·전체 체험관 사진 카드·이용 방법은 아래 [더 보기] 접힘 영역에 그대로 보존.
import { SPACES, SPACE_MAP } from '../data/spaces.js?v=20261231-footer1';
import { GAMES, GAME_MAP } from '../data/games.js?v=20261231-footer1';
import { spaceArt, gameArt } from '../core/art.js?v=20261231-footer1';
import { reviewsSectionHtml, mountReviews } from './reviews.js?v=20261231-footer1';
import { toast, copyText } from '../core/ui.js?v=20261231-footer1';
import { hubCatsHtml, bindHubCats } from '../core/hub-cats.js?v=20261231-footer1';
import { mountOwnerGuard } from '../core/admin-guard.js?v=20261231-footer1';
import { getLang, t } from '../core/i18n.js?v=20261231-footer1';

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

// ---- 재생목록형 챕터(직행 링크) — 실제 라우트 확인 완료 (죽은 링크 0) ----
const MALMUN = 'https://henry88587113-tech.github.io/malmun-3d-town/';
const YOUNGGO = 'https://henry88587113-tech.github.io/younggo-3d-escape/';
const DOKDO_EXHIBIT = 'https://henry88587113-tech.github.io/dokdo-uiwang-exhibit-3d/';
const HANGYEORE = 'https://henry88587113-tech.github.io/hangyeore-3d-school/';
const UIWANG = 'https://henry88587113-tech.github.io/uyf-3d-center/';

const HUB_TABS = [
  {
    id: 'ko',
    chapters: [
      { no: '01', ic: '💇', title: '미용실 3D 미로', desc: '예약·커트·샴푸·염색·계산, 15문제 방탈출', href: `${MALMUN}#/salon`, ext: true, id: 'plh-ko-salon' },
      { no: '02', ic: '🍽️', title: '식당 3D', desc: '자리 안내·주문·식사·계산, 15문제 방탈출', href: `${MALMUN}#/restaurant`, ext: true, id: 'plh-ko-restaurant' },
      { no: '03', ic: '🏛️', title: 'TOPIK 실전 시험장 3D', desc: 'TOPIK I·II 실전 15문제 — 예상 급수까지', href: `${MALMUN}#/topik`, ext: true, id: 'plh-ko-topik' },
      { no: '04', ic: '🗣️', title: '한영 입트임', desc: '한국어·영어 말하기를 한 번에', href: `${MALMUN}#/speak`, ext: true, id: 'plh-ko-speak' },
      { no: '05', ic: '🎮', title: '말문 월드 전체 보기', desc: '미용실·식당·TOPIK·공항 모든 한국어 미션', href: MALMUN, ext: true, id: 'plh-ko-all' },
    ],
  },
  {
    id: 'en',
    chapters: [
      { no: '01', ic: '💇', title: '영어 헤어샵 3D 미로', desc: '영어로 예약·상담·계산 — 헤어샵 방탈출', href: `${YOUNGGO}#/salon`, ext: true, id: 'plh-en-salon' },
      { no: '02', ic: '🍽️', title: '영어 레스토랑 3D', desc: '영어로 주문하고 계산 — 식당 방탈출', href: `${YOUNGGO}#/restaurant`, ext: true, id: 'plh-en-restaurant' },
      { no: '03', ic: '🗣️', title: '한영 입트임', desc: '영어 말하기를 한 번에', href: `${YOUNGGO}#/speak`, ext: true, id: 'plh-en-speak' },
      { no: '04', ic: '🎮', title: '영고학원 3D 전체 보기', desc: '로비·교실·카페·공항 모든 영어 미션', href: YOUNGGO, ext: true, id: 'plh-en-all' },
    ],
  },
  {
    id: 'ev',
    chapters: [
      { no: '01', ic: '🇰🇷', title: '독도 앞마당 메인 무대 광장', desc: '본선 5문항 — 꽃가루·조명 폭죽 피날레', href: '#/dokdo-global?view=stage', ext: false, id: 'plh-ev-stage' },
      { no: '02', ic: '✈️', title: '독도는 한글땅', desc: '인천·제주·부산 3출발 & 남산타워 미로', href: '#/dokdo-global', ext: false, id: 'hero-dokdo' },
      { no: '03', ic: '🏛️', title: '독도사랑회 3D 디지털 전시관', desc: '4개 전시 구역 + 명예 관람 인증서', href: DOKDO_EXHIBIT, ext: true, id: 'plh-ev-exhibit' },
      { no: '04', ic: '🏫', title: '한겨레중 3D · 의왕수련관 3D', desc: '학교 1~3층 반탈출 · 4개 체험 존 스탬프', duo: [
        { label: '한겨레중 3D', href: HANGYEORE, id: 'plh-ev-hangyeore' },
        { label: '의왕수련관', href: UIWANG, id: 'plh-ev-uiwang' },
      ] },
      { no: '05', ic: '⚡', title: '1분 간편 대결 방 만들기', desc: '4자리 코드·QR로 1:1 · 3:3 실시간 대결', href: '#/tournaments?tab=quick', ext: false, id: 'home-tourn-quick' },
    ],
  },
];

// 🇺🇸 국기 인라인 SVG — Windows/Linux Chrome에서 🇺🇸 이모지가 'US' 문자로 보이는 문제 해결 (🇰🇷 태극기와 같은 방식)
const US_FLAG_SVG = '<svg class="plh-usflag" viewBox="0 0 19 10" xmlns="http://www.w3.org/2000/svg" focusable="false"><rect width="19" height="10" fill="#fff"/><g fill="#d7353f"><rect y="0" width="19" height=".769"/><rect y="1.538" width="19" height=".769"/><rect y="3.077" width="19" height=".769"/><rect y="4.615" width="19" height=".769"/><rect y="6.154" width="19" height=".769"/><rect y="7.692" width="19" height=".769"/><rect y="9.231" width="19" height=".769"/></g><rect width="8.1" height="5.385" fill="#2b3f88"/><g fill="#fff"><circle cx="1.5" cy="1.1" r=".36"/><circle cx="2.7" cy="1.1" r=".36"/><circle cx="3.9" cy="1.1" r=".36"/><circle cx="5.1" cy="1.1" r=".36"/><circle cx="6.3" cy="1.1" r=".36"/><circle cx="2.1" cy="2.2" r=".36"/><circle cx="3.3" cy="2.2" r=".36"/><circle cx="4.5" cy="2.2" r=".36"/><circle cx="5.7" cy="2.2" r=".36"/><circle cx="1.5" cy="3.3" r=".36"/><circle cx="2.7" cy="3.3" r=".36"/><circle cx="3.9" cy="3.3" r=".36"/><circle cx="5.1" cy="3.3" r=".36"/><circle cx="6.3" cy="3.3" r=".36"/><circle cx="2.1" cy="4.4" r=".36"/><circle cx="3.3" cy="4.4" r=".36"/><circle cx="4.5" cy="4.4" r=".36"/><circle cx="5.7" cy="4.4" r=".36"/></g><rect width="19" height="10" fill="none" stroke="rgba(20,30,60,.18)" stroke-width=".5"/></svg>';
const TAB_ICON = { ko: '🇰🇷', en: US_FLAG_SVG, ev: '🎉' };

function chapterHtml(c) {
  const extAttr = c.ext ? ' target="_blank" rel="noopener noreferrer"' : '';
  if (c.duo) {
    return `
      <li>
        <div class="plh-chapter plh-chapter-duo" data-chapter="${c.no}">
          <span class="plh-no">${c.no}</span>
          <span class="plh-ic" aria-hidden="true">${c.ic}</span>
          <span class="plh-txt"><span class="plh-title">${c.title}</span><span class="plh-desc">${c.desc}</span></span>
          <span class="plh-duo-go">
            ${c.duo.map((d) => `<a class="plh-go" href="${d.href}"${d.id ? ` id="${d.id}"` : ''} target="_blank" rel="noopener noreferrer">${d.label}</a>`).join('')}
          </span>
        </div>
      </li>`;
  }
  return `
      <li>
        <a class="plh-chapter" href="${c.href}"${c.id ? ` id="${c.id}"` : ''} data-chapter="${c.no}"${extAttr}>
          <span class="plh-no">${c.no}</span>
          <span class="plh-ic" aria-hidden="true">${c.ic}</span>
          <span class="plh-txt"><span class="plh-title">${c.title}</span><span class="plh-desc">${c.desc}</span></span>
          <span class="plh-go">바로 들어가기 →</span>
        </a>
      </li>`;
}

export function mountHome(root, app) {
  const cleanups = [];
  const q = (app && app.getQuery && app.getQuery()) || {};
  const wantTab = String(q.tab || q.cat || '').toLowerCase();
  const activeTab = HUB_TABS.some((x) => x.id === wantTab) ? wantTab : 'ko';

  root.innerHTML = `
  <div class="landing plh notranslate" translate="no">
    <header class="nav landing-nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link" href="#/rentals">대여 공간</a>
        <a class="nav-link tn-top-link" href="#/tournaments">🏆 대회</a>
        <a class="nav-link" href="#/videos">🎬 영상·가이드</a>
        <button type="button" class="nav-link" data-open-more>더 보기</button>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="landing-admin-btn" id="home-admin-btn" href="#/admin" title="관리자 로그인" aria-label="관리자 로그인">🔒 관리자</a>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <main class="plh-main" id="playlist-hub">
      <section class="plh-head">
        <h1>무엇을 해 볼까요?</h1>
        <p class="plh-sub">무료 · 설치 없이 바로 — 보고 싶은 카테고리를 고르고, 챕터를 눌러 들어가요.</p>
      </section>

      <div class="plh-tabs" role="tablist" aria-label="카테고리">
        ${HUB_TABS.map((tb) => `<button type="button" class="plh-tab${tb.id === activeTab ? ' is-on' : ''}" role="tab" id="plh-tab-${tb.id}" data-ptab="${tb.id}" aria-selected="${tb.id === activeTab ? 'true' : 'false'}" aria-controls="plh-panel-${tb.id}"><span class="plh-tab-ic" aria-hidden="true">${TAB_ICON[tb.id] || '🎉'}</span><span class="plh-tab-tx">${tb.id === 'ko' ? '한국어' : tb.id === 'en' ? '영어' : '행사·대회'}</span></button>`).join('')}
      </div>

      <!-- ⚔️ 2026-12-24 room-cta1 — 모바일 첫 화면 '친구랑 방 만들기' 전면 CTA (탭 바로 아래 · 모든 탭 공통 노출 → #/tournaments?tab=quick) -->
      <a class="plh-battle-cta" href="#/tournaments?tab=quick" id="plh-room-cta">
        <span class="plh-bcta-tx">
          <span class="plh-bcta-title">⚔️ 친구랑 방 만들기 (1:1 · 2:2 · 3:3 · 30명)</span>
          <span class="plh-bcta-sub">4자리 코드·QR</span>
        </span>
        <span class="plh-bcta-go" aria-hidden="true">→</span>
      </a>

      <div class="plh-panels">
        ${HUB_TABS.map((tb) => `
        <section class="plh-panel${tb.id === activeTab ? ' is-on' : ''}" id="plh-panel-${tb.id}" role="tabpanel" aria-labelledby="plh-tab-${tb.id}" data-ppanel="${tb.id}">
          <ol class="plh-list">
            ${tb.chapters.map(chapterHtml).join('')}
          </ol>
        </section>`).join('')}
      </div>

      <div class="plh-quick" aria-label="빠른 메뉴">
        <a class="plh-qbtn plh-qbtn-main" href="#/tournaments?tab=quick" id="hero-create">＋ 3D 방 만들기 (1분)</a>
        <a class="plh-qbtn" href="#/rentals" id="home-rentals-btn">🏢 대여 공간</a>
        <a class="plh-qbtn" href="#/videos" id="home-videos-btn">🎬 영상·가이드</a>
        <a class="plh-qbtn" href="#/my" id="home-my-btn">📊 내 학습 기록</a>
        <a class="plh-qbtn" href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer" id="home-chat-btn">💬 PLAYON Chat</a>
      </div>
    </main>

    <details class="plh-more" id="home-more">
      <summary><span class="plh-more-title">🗂️ 공간 템플릿 · 미니게임 · 전체 체험관 · 리뷰</span><span class="plh-more-caret" aria-hidden="true">▾</span></summary>
      <div class="plh-more-body">

        <section class="section live-venues" id="live-venues">
          <div class="section-head">
            <div>
              <h2>🌐 PLAY ON 3D 통합 허브 — 모든 3D 체험관 한 곳에서</h2>
              <p>이 페이지 하나만 열면 <b>말문 월드 · AI 드라이브 3D · 독도는 한글땅 · 영고 · 한겨레중 · 의왕수련관 · 독도사랑회 의왕지회 전시관</b> 3D 체험관으로 바로 들어갈 수 있어요. 각 체험관에는 <b>← PLAY ON 3D 허브로 돌아가기</b> 동선을 연결합니다.</p>
            </div>
            <div class="hub-head-actions">
              <span class="soft-badge">🟢 LIVE 7 · 전체 체험관 오픈!</span>
              <a class="hub-tool-btn" href="#/my" id="home-my-btn-2">📊 내 학습 기록</a>
              <a class="hub-tool-btn hub-chat-btn" href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer" id="home-chat-btn-2">💬 학생 실시간 채팅방 (@AI 하나쌤)</a>
              <button type="button" class="hub-tool-btn hub-share-btn" id="home-share-btn" data-share-btn>🔗 친구에게 추천하기</button>
            </div>
          </div>
          ${hubCatsHtml()}
          <div class="hub-grid">
            <article class="hub-card hub-card-more is-hot" data-cats="malmun">
              <a class="hub-card-link" href="https://henry88587113-tech.github.io/malmun-3d-town/" target="_blank" rel="noopener noreferrer">
                <div class="hub-thumb" data-hub="malmun" style="--c1:#8a4b1f;--c2:#f3b06a">
                  <img class="hub-img" src="./assets/hub/malmun.jpg?v=20261231-footer1" alt="말문 월드 3D 카페 탈출" loading="lazy">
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
                <img class="hub-img" src="./assets/hub/aidrive.jpg?v=20261231-footer1" alt="AI 드라이브 3D 도심 도로" loading="lazy">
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
                <img class="hub-img" src="./assets/hub/dokdo.jpg" alt="독도는 한글땅 3D" loading="lazy">
                <span class="hub-state live">🟢 LIVE</span>
                <div class="hub-thumb-title">독도는 한글땅</div>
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
          <p class="hub-credit">사진 출처 · 독도·말문클릭·독도사랑회 의왕지회 전시관·AI 드라이브 3D = 실제 3D 캡처 / 영고 = Wikimedia Commons CC0 (제작자: Wikideas1 · TheCatalyst31) / 의왕시청소년수련관·한겨레중학교 = 제공 사진</p>
          <a class="chat-band" href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer" id="hub-chat-band">
            <span class="chat-band-ic" aria-hidden="true">💬</span>
            <span class="chat-band-copy">
              <b>PLAYON Chat — 학생 실시간 채팅방</b>
              <p>공지 · 수다 · 한국어 질문 · 대회 질문을 한 곳에서! @AI 하나쌤이 24시간 7개국어로 답장해요.</p>
            </span>
            <span class="chat-band-go">💬 채팅방 입장하기 →</span>
          </a>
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

      </div>
    </details>

    <footer class="footer">
      <div class="footer-brand"><span class="brand-mark">🎮</span> PLAY ON <b>3D</b></div>
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/my">📊 내 학습 기록</a><a href="https://henry88587113-tech.github.io/playon-chat/" target="_blank" rel="noopener noreferrer">💬 PLAYON Chat</a><button type="button" class="footer-share" data-share-btn>🔗 친구에게 추천하기</button><a class="footer-lock" href="#/admin" data-admin-login-link aria-label="관리자 로그인" title="관리자 로그인">🔒</a><span data-owner-admin-slot data-owner-variant="footer"></span></div>
      <div class="footer-note">PLAY ON 3D · 놀면서 배우는 3D 교육 게임 월드</div>
      <div class="footer-contact">
        <span class="footer-org">배움누리 · 코리언클릭 국제교육원</span>
        <span class="footer-item"><span>문의 전화</span> <a href="tel:+821033378858">010-3337-8858</a></span>
        <span class="footer-item"><span>문의 메일</span> <a href="mailto:henry88587113@gmail.com">henry88587113@gmail.com</a></span>
      </div>
    </footer>
  </div>`;

  // ---- 재생목록형 3카테고리 탭 전환 (🇰🇷 한국어 · 🇺🇸 영어 · 🎉 행사·대회) ----
  const tabs = Array.from(root.querySelectorAll('.plh-tab[data-ptab]'));
  const panels = Array.from(root.querySelectorAll('.plh-panel[data-ppanel]'));
  const selectTab = (id, opts = {}) => {
    tabs.forEach((tb) => {
      const on = tb.dataset.ptab === id;
      tb.classList.toggle('is-on', on);
      tb.setAttribute('aria-selected', on ? 'true' : 'false');
      tb.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => p.classList.toggle('is-on', p.dataset.ppanel === id));
    if (opts.syncUrl) {
      const next = id === 'ko' ? '#/' : `#/?tab=${id}`;
      try { history.replaceState(null, '', next); } catch (_) {}
    }
  };
  selectTab(activeTab);
  tabs.forEach((tb, idx) => {
    tb.addEventListener('click', () => selectTab(tb.dataset.ptab, { syncUrl: true }));
    tb.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(idx + dir + tabs.length) % tabs.length];
      selectTab(next.dataset.ptab, { syncUrl: true });
      next.focus();
    });
  });

  // ---- [더 보기] 접힘 영역 열기 (상단 내비 버튼) ----
  const moreEl = root.querySelector('#home-more');
  root.querySelectorAll('[data-open-more]').forEach((b) => b.addEventListener('click', () => {
    if (moreEl) {
      moreEl.open = true;
      try { moreEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
    }
  }));

  // ---- 키워드 리뷰 (탭 필터 · 막대그래프 · 3초 리뷰 남기기) ----
  cleanups.push(mountReviews(root));
  // 🔒 대표 계정에게만 🔒 관리자 버튼 표시 (방문객·비대표 계정 DOM에서 제거)
  cleanups.push(mountOwnerGuard(root));

  // ---- 🌐 허브 카테고리 필터 탭 · 🔗 공유하기 ----
  try { bindHubCats(root); } catch (e) { console.warn('[hub-cats]', e && e.message); }
  // 🔗 친구에게 추천하기 — 통합 허브 · 푸터의 모든 공유 버튼 1클릭 연결
  root.querySelectorAll('[data-share-btn], #home-share-btn').forEach((b) => b.addEventListener('click', sharePlayOnPage));

  return () => { cleanups.forEach((fn) => { try { fn(); } catch (_) {} }); };
}
