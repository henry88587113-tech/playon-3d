// PLAY ON 3D — 대여 공간 (플레이온 가맹점 스타일: 기관 전용 상설 3D 공간 생성·입장·초대·통계)
import { SPACES, SPACE_MAP } from '../data/spaces.js?v=20261231-footer1';
import { GAMES, GAME_MAP } from '../data/games.js?v=20261231-footer1';
import { BUILTIN_QUESTIONS } from '../data/questions.js?v=20261231-footer1';
import { spaceArt } from '../core/art.js?v=20261231-footer1';
import {
  getRentals, createRental, deleteRental, rentalInviteUrl, rentalSummary, suggestSlug, slugifyRental,
  RENTAL_EMOJIS, RENTAL_THEMES, getCustomQuestions, addCustomQuestions, getLogos, saveLogo, clearLogo,
} from '../core/store.js?v=20261231-footer1';
import { parseQuestionFile, downloadSampleCSV, downloadSampleXLSX, TYPE_LABEL } from '../core/question-bank.js?v=20261231-footer1';
import { qrSvg } from '../core/qr.js?v=20261231-footer1';
import { toast, esc, openModal, closeModal, copyText } from '../core/ui.js?v=20261231-footer1';
import { hubCatsHtml, bindHubCats } from '../core/hub-cats.js?v=20261231-footer1';
import { mountOwnerGuard, syncOwnerGuard } from '../core/admin-guard.js?v=20261231-footer1';

export function mountRentals(root, app) {
  let wiz = null; // 새 대여 공간 만들기 상태

  root.innerHTML = `
  <div class="rentals notranslate" translate="no">
    <header class="nav">
      <a class="brand" href="#/"><span class="brand-mark">🎮</span><span class="brand-name">PLAY ON <b>3D</b></span></a>
      <nav class="nav-links">
        <a class="nav-link" href="#/">공간 템플릿</a>
        <a class="nav-link" href="#/">미니게임</a>
        <a class="nav-link" href="#/create">방 만들기</a>
        <a class="nav-link active" href="#/rentals">대여 공간</a>
        <a class="nav-link" href="#/videos">🎬 영상·가이드</a>
        <span class="owner-admin-slot" data-owner-admin-slot></span>
      </nav>
      <span class="install-slot" data-install-slot></span>
      <span class="lang-slot" data-lang-slot></span>
      <a class="nav-cta" href="#/create">＋ 무료 방 만들기</a>
    </header>

    <section class="rent-hero">
      <div class="rent-hero-copy">
        <span class="hero-badge">🏢 기관 전용 상설 공간 · 가맹점처럼 바로 개설</span>
        <h1>대여 공간</h1>
        <p>학교·학원·기관이 <b>우리만의 상설 3D 공간</b>을 만들고, 링크·QR로 학생을 초대하고, 학습 통계까지 한 곳에서 관리해요.</p>
        <div class="hero-cta">
          <button type="button" class="btn btn-hero" id="rent-new-btn">＋ 새 대여 공간 만들기</button>
          <a class="btn btn-hero-ghost" href="#/room/DOKDO"><span class="hero-dokdo-flag">🇰🇷</span> <span>독도 행사 맵 바로 체험</span></a>
        </div>
      </div>
      <div class="rent-hero-card">
        <div class="rhc-emoji">🏢</div>
        <div class="rhc-line"><b>1</b> 기관 정보 · 전용 주소 만들기</div>
        <div class="rhc-line"><b>2</b> 3D 공간 · 미니게임 고르기</div>
        <div class="rhc-line"><b>3</b> 문제은행 올리고 공개하기</div>
        <div class="rhc-foot">🎫 입장 링크 · QR · 관리자 통계 자동 발급</div>
      </div>
    </section>

    <div class="rent-notice">ℹ️ 현재 브라우저에 임시 저장됩니다 · 실시간 다인 접속 준비 중</div>

    <section class="rent-section">
      <div class="section-head">
        <div><h2><span>🌐 라이브 대여 공간</span> <span class="badge-count">6곳</span></h2><p>이미 운영 중인 <b>라이브 3D 대여 공간</b>이에요. <b>입장하기 →</b>를 누르면 실제 사이트로 이동합니다. (관리자 통계는 해당 사이트에서 확인)</p></div>
      </div>
      ${hubCatsHtml()}
      <div class="hub-grid">
        <a class="hub-card" href="#/dokdo-global" data-cats="school">
          <div class="hub-thumb" style="--c1:#0e8f7a;--c2:#6fe0c8"><img class="hub-img" src="./assets/hub/dokdo.jpg" alt="독도는 한글땅 3D" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">독도는 한글땅</div></div>
          <div class="hub-meta"><span class="hub-tag">지자체 · 행사</span><h3>의왕시 × 의왕시 독도사랑회</h3><div class="hub-foot"><span>이 사이트 안에서 운영 · #/admin 통계</span><span class="hub-go">입장하기 →</span></div></div>
        </a>
        <article class="hub-card hub-card-more" data-cats="malmun">
          <a class="hub-card-link" href="https://henry88587113-tech.github.io/malmun-3d-town/" target="_blank" rel="noopener noreferrer">
            <div class="hub-thumb" style="--c1:#8a4b1f;--c2:#f3b06a"><img class="hub-img" src="./assets/hub/malmun.jpg" alt="말문클릭 3D 카페 탈출" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">말문클릭 3D · 카페 탈출</div></div>
            <div class="hub-meta"><span class="hub-tag">한국어 · 카페</span><h3>코리언클릭 국제교육원</h3><div class="hub-foot"><span>외부 라이브 주소 · 통계는 해당 사이트</span><span class="hub-go">입장하기 →</span></div></div>
          </a>
          <a class="hub-more-btn" href="https://henry88587113-tech.github.io/malmun-3d-town/#/more" target="_blank" rel="noopener noreferrer" data-more="malmun">🎮 일상·동물·우리집·드라이브 4종 →</a>
        </article>
        <article class="hub-card hub-card-more" data-cats="younggo">
          <a class="hub-card-link" href="https://henry88587113-tech.github.io/younggo-3d-escape/" target="_blank" rel="noopener noreferrer">
            <div class="hub-thumb" style="--c1:#20408f;--c2:#7fb4ff"><img class="hub-img" src="./assets/hub/younggo.jpg" alt="영고학원 3D" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">영고학원 3D 영어 방탈출</div></div>
            <div class="hub-meta"><span class="hub-tag">영어학원</span><h3>영고 · 영어 3D 방탈출</h3><div class="hub-foot"><span>외부 라이브 주소 · 통계는 해당 사이트</span><span class="hub-go">입장하기 →</span></div></div>
          </a>
          <a class="hub-more-btn" href="https://henry88587113-tech.github.io/younggo-3d-escape/#/more" target="_blank" rel="noopener noreferrer" data-more="younggo">🎮 일상·동물·우리집·드라이브 4종 →</a>
        </article>
        <a class="hub-card" href="https://henry88587113-tech.github.io/hangyeore-3d-school/" target="_blank" rel="noopener noreferrer" data-cats="school">
          <div class="hub-thumb" style="--c1:#0f7a4f;--c2:#8fe3b0"><img class="hub-img" src="./assets/hub/hangyeore.jpg?v=20261220-hy2" alt="한겨레중 3D" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">한겨레중 1~3층 반탈출</div></div>
          <div class="hub-meta"><span class="hub-tag">중학교 · 1~3층</span><h3>한겨레중학교</h3><div class="hub-foot"><span>외부 라이브 주소 · 통계는 해당 사이트</span><span class="hub-go">입장하기 →</span></div></div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/uyf-3d-center/" target="_blank" rel="noopener noreferrer" data-cats="school">
          <div class="hub-thumb" style="--c1:#8f2340;--c2:#ffb3c4"><img class="hub-img" src="./assets/hub/uiwang.jpg?v=20261220-uiwang2" alt="의왕시청소년수련관 3D 체험관" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">의왕시청소년수련관 3D</div></div>
          <div class="hub-meta"><span class="hub-tag">청소년수련관</span><h3>의왕시청소년수련관</h3><div class="hub-foot"><span>외부 라이브 주소 · 통계는 해당 사이트</span><span class="hub-go">입장하기 →</span></div></div>
        </a>
        <a class="hub-card" href="https://henry88587113-tech.github.io/dokdo-uiwang-exhibit-3d/" target="_blank" rel="noopener noreferrer" data-cats="school">
          <div class="hub-thumb" style="--c1:#134a8e;--c2:#7fc4ff"><img class="hub-img" src="./assets/hub/dokdo-uiwang-exhibit.jpg?v=20261220-live6" alt="독도사랑회 의왕지회 3D 디지털 전시관" loading="lazy"><span class="hub-state live">🟢 LIVE</span><div class="hub-thumb-title">독도사랑회 의왕지회 3D 디지털 전시관</div></div>
          <div class="hub-meta"><span class="hub-tag">독도 · 디지털 전시관</span><h3>(사)영토지킴이 독도사랑회 의왕지회</h3><div class="hub-foot"><span>외부 라이브 주소 · 통계는 해당 사이트</span><span class="hub-go">입장하기 →</span></div></div>
        </a>
      </div>
    </section>

    <section class="rent-section">
      <div class="section-head">
        <div><h2><span>등록된 대여 공간</span> <span class="badge-count" id="rent-count">0곳</span></h2><p>카드에서 바로 입장하거나, 초대 링크·QR을 보내고, 관리자 통계를 확인하세요.</p></div>
      </div>
      <div class="rent-grid" id="rent-grid"></div>
    </section>

    <footer class="footer">
      <div class="footer-brand"><span class="brand-mark">🎮</span> PLAY ON <b>3D</b></div>
      <div class="footer-links"><a href="#/create">방 만들기</a><a href="#/room/DOKDO">독도 행사 맵</a><a href="#/rentals">대여 공간</a><a class="footer-lock" href="#/admin" data-admin-login-link aria-label="관리자 로그인" title="관리자 로그인">🔒</a><span data-owner-admin-slot data-owner-variant="footer"></span></div>
      <div class="footer-note">PLAY ON 3D · 놀면서 배우는 3D 교육 게임 월드</div>
      <div class="footer-contact">
        <span class="footer-org">배움누리 · 코리언클릭 국제교육원</span>
        <span class="footer-item"><span>문의 전화</span> <a href="tel:+821033378858">010-3337-8858</a></span>
        <span class="footer-item"><span>문의 메일</span> <a href="mailto:henry88587113@gmail.com">henry88587113@gmail.com</a></span>
      </div>
    </footer>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  let logoTarget = null;
  try { bindHubCats(root); } catch (e) { console.warn('[hub-cats]', e && e.message); }

  function logoSlotHtml(key, title) {
    const logos = getLogos();
    if (logos[key] && logos[key].dataUrl) {
      return `<div class="rent-logo-slot has-img"><img src="${logos[key].dataUrl}" alt="${title} 로고"><div class="rent-logo-btns"><button type="button" class="logo-btn" data-rent-logo-upload="${key}">📤 교체</button><button type="button" class="logo-btn" data-rent-logo-clear="${key}">✕</button></div></div>`;
    }
    return `<div class="rent-logo-slot"><div class="logo-ph"><b>${title} 로고 자리</b></div><button type="button" class="logo-btn" data-rent-logo-upload="${key}">📤 로고 올리기</button></div>`;
  }

  function renderList() {
    const list = getRentals();
    $('#rent-count').textContent = `${list.length}곳`;
    $('#rent-grid').innerHTML = list.map((r) => {
      const sum = rentalSummary(r.code);
      const sp = r.special ? { id: 'dokdo', emoji: '🇰🇷' } : (SPACE_MAP[r.spaces[0]] || SPACES[0]);
      return `<article class="rent-card ${r.special ? 'is-special' : ''}" data-rental="${esc(r.id)}" style="--rt:${esc(r.theme || '#4f7cff')}">
        <div class="rent-art">${spaceArt(sp.id)}
          <span class="rent-emoji">${esc(r.emoji || '🏫')}</span>
          ${r.badge ? `<span class="rent-ribbon">${esc(r.badge)}</span>` : ''}
          <span class="rent-code">${r.special ? '3개 코스 → 울릉도 → 독도' : '입장코드 ' + esc(r.code)}</span>
        </div>
        <div class="rent-body">
          <div class="rent-org">${esc(r.org)}</div>
          <h3>${esc(r.name)}</h3>
          ${r.special ? `<div class="rent-logos">${logoSlotHtml('uiwang', '의왕시')}${logoSlotHtml('dokdoLove', '독도사랑회')}</div>` : ''}
          <p class="rent-desc">${esc(r.desc)}</p>
          <div class="rent-meta">
            <div><span>담당자</span><b>${esc(r.owner)}</b></div>
            <div><span>${r.special ? '전용 주소' : '전용 주소'}</span><b>#/rent/${esc(r.slug)}</b></div>
          </div>
          <div class="rent-lines">
            ${r.special
              ? `<div class="rent-line"><span>코스</span><div><span class="mini-badge">✈️ A 인천공항</span><span class="mini-badge">🏝️ B 제주</span><span class="mini-badge">🌊 C 부산</span></div></div>
                 <div class="rent-line"><span>행사장</span><div><span class="mini-badge">🎤 메인 무대 + LED</span><span class="mini-badge">🏛️ 홍보관</span><span class="mini-badge">📸 포토존</span><span class="mini-badge">🎓 인증서 발급소</span></div></div>
                 <div class="rent-line"><span>미션</span><div><span class="mini-badge">🏃 장애물 계주 박터뜨리기 방탈출 · 문제 3문항</span></div></div>`
              : `<div class="rent-line"><span>공간</span><div>${r.spaces.map((id) => `<span class="mini-badge">${SPACE_MAP[id] ? SPACE_MAP[id].emoji + ' ' + SPACE_MAP[id].name : id}</span>`).join('')}</div></div>
                 <div class="rent-line"><span>게임</span><div>${r.games.map((id) => `<span class="mini-badge">${GAME_MAP[id] ? GAME_MAP[id].emoji + ' ' + GAME_MAP[id].name : id}</span>`).join('')}</div></div>
                 <div class="rent-line"><span>문제</span><div><span class="mini-badge">🧠 기본 ${BUILTIN_QUESTIONS.length}문항 + 게임 성공 후 ${r.quizCount}문제</span></div></div>`}
          </div>
          <div class="rent-stats">
            <div><span>방문</span><b>${sum.visits}</b></div>
            <div><span>학생</span><b>${sum.names}</b></div>
            <div><span>게임 참여</span><b>${sum.games}</b></div>
            <div><span>정답률</span><b>${sum.acc == null ? '-' : sum.acc + '%'}</b></div>
          </div>
          <div class="rent-actions">
            ${r.special
              ? `<a class="btn btn-card" href="#/dokdo-global" data-act="enter" data-rental-code="${esc(r.code)}">🌏 체험관 입장</a>
                 <button type="button" class="btn btn-card-ghost" data-invite="${esc(r.id)}">🔗 초대 링크/QR</button>
                 <a class="btn btn-card-ghost" href="#/admin?tab=dokdo" data-act="stats" data-rental-code="${esc(r.code)}" data-owner-only>📊 관리자 통계</a>`
              : `<a class="btn btn-card" href="#/room/${esc(r.code)}" data-act="enter" data-rental-code="${esc(r.code)}">🚀 공간 입장</a>
                 <button type="button" class="btn btn-card-ghost" data-invite="${esc(r.id)}">🔗 초대 링크/QR</button>
                 <a class="btn btn-card-ghost" href="#/admin?rental=${esc(r.code)}" data-act="stats" data-rental-code="${esc(r.code)}" data-owner-only>📊 관리자 통계</a>`}
          </div>
          ${r.sample || r.special ? '' : `<button type="button" class="rent-del" data-del="${esc(r.id)}" title="대여 공간 삭제">✕ 삭제</button>`}
        </div>
      </article>`;
    }).join('') || '<div class="empty-note">아직 대여 공간이 없어요. [+ 새 대여 공간 만들기]로 첫 공간을 만들어 보세요!</div>';

    $$('[data-invite]').forEach((b) => b.addEventListener('click', () => {
      const r = getRentals().find((x) => x.id === b.dataset.invite);
      if (r) openInviteModal(r);
    }));
    $$('[data-rent-logo-upload]').forEach((b) => b.addEventListener('click', () => { logoTarget = b.dataset.rentLogoUpload; const inp = $('#rent-logo-file'); inp.value = ''; inp.click(); }));
    $$('[data-rent-logo-clear]').forEach((b) => b.addEventListener('click', () => { clearLogo(b.dataset.rentLogoClear); toast('로고를 플레이스홀더로 되돌렸어요', 'ok'); renderList(); }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const r = getRentals().find((x) => x.id === b.dataset.del);
      if (!r) return;
      if (window.confirm(`'${r.name}' 대여 공간을 목록에서 삭제할까요? (기록은 남아 있어요)`)) {
        deleteRental(r.id); renderList(); toast('대여 공간을 삭제했어요', 'ok');
      }
    }));    try { syncOwnerGuard(root); } catch (_) {}
  }

  root.insertAdjacentHTML('beforeend', '<input type="file" id="rent-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>');
  $('#rent-logo-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !logoTarget) return;
    if (file.size > 2 * 1024 * 1024) { toast('이미지는 2MB 이하로 올려 주세요', 'err'); return; }
    const fr = new FileReader();
    fr.onload = () => { saveLogo(logoTarget, fr.result, file.name); toast('로고를 교체했어요! 🎉 — 독도는 한글땅 3D 행사장에도 반영돼요', 'ok', 3200); renderList(); };
    fr.readAsDataURL(file);
  });

  function openInviteModal(r) {
    const url = r.special ? `${location.origin}${location.pathname}#/dokdo-global` : rentalInviteUrl(r);
    const enterHref = r.special ? '#/dokdo-global' : `#/room/${esc(r.code)}`;
    const statsHref = r.special ? '#/admin?tab=dokdo' : `#/admin?rental=${esc(r.code)}`;
    openModal(`<div class="invite-modal notranslate" translate="no">
      <h3>${esc(r.emoji)} ${esc(r.name)} <small class="inv-org">${esc(r.org)}</small></h3>
      <p>이 링크를 보내거나 QR을 찍으면 <b>${esc(r.name)}</b> 전용 공간으로 바로 입장해요!</p>
      <div class="invite-code"><span>전용 주소</span> <b>#/${r.special ? 'dokdo-global' : 'rent/' + esc(r.slug)}</b>${r.special ? '' : ` · <span>입장코드</span> <b>${esc(r.code)}</b>`}</div>
      <div class="link-row"><input type="text" id="rent-inv-link" readonly value="${esc(url)}"><button type="button" class="btn btn-copy" id="rent-inv-copy">📋 복사</button></div>
      <div class="done-qr">${qrSvg(url, { cell: 5, margin: 2 })}</div>
      <div class="qr-note">📱 폰 카메라로 찍으면 바로 입장!</div>
      <div class="inv-actions">
        <a class="btn btn-card" href="${enterHref}" id="rent-inv-enter">🚀 지금 입장</a>
        <a class="btn btn-card-ghost" href="${statsHref}" data-owner-only>📊 관리자 통계</a>
        <button type="button" class="btn btn-white" id="rent-inv-close">닫기</button>
      </div>
    </div>`);
    try { syncOwnerGuard(document.getElementById('modal-root') || document); } catch (_) {}
    const copyBtn = document.getElementById('rent-inv-copy');
    copyBtn.addEventListener('click', async () => { await copyText(url); toast('초대 링크를 복사했어요! 📋', 'ok'); });
    document.getElementById('rent-inv-close').addEventListener('click', closeModal);
  }

  // ---------------- 새 대여 공간 만들기 (3단계) ----------------
  function openNewRentalModal() {
    wiz = {
      step: 1, org: '', name: '', slug: suggestSlug(), owner: '', emoji: '🏫', theme: '#4f7cff', desc: '',
      spaces: new Set(['school']), games: new Set(['run100', 'gourd']), quizCount: 3, created: null,
    };
    openModal(`<div class="rental-modal notranslate" translate="no" id="rm-modal">
      <div class="rm-head"><h3>＋ 새 대여 공간 만들기</h3><button type="button" class="rm-close" id="rm-close" title="닫기">✕</button></div>
      <div class="rm-steps">
        <span class="rm-dot on" data-rmdot="1"><b>1</b> 기관 정보</span>
        <span class="rm-dot" data-rmdot="2"><b>2</b> 공간·게임</span>
        <span class="rm-dot" data-rmdot="3"><b>3</b> 문제은행</span>
      </div>
      <div class="rm-body">
        <div class="rm-step" data-rmstep="1">
          <div class="rm-row2">
            <label class="rm-label">🏢 기관명 <input type="text" id="rm-org" maxlength="24" placeholder="예: 꿈나무 영어학원"></label>
            <label class="rm-label">🙋 담당자명 <input type="text" id="rm-owner" maxlength="16" placeholder="예: 김원장"></label>
          </div>
          <label class="rm-label">✨ 대여 공간 이름 <small>(비워 두면 기관명으로 자동)</small><input type="text" id="rm-name" maxlength="30" placeholder="예: 꿈나무 3D 게임 교실"></label>
          <label class="rm-label">🔗 고유 슬러그 (전용 주소) <input type="text" id="rm-slug" maxlength="28" placeholder="예: dream-academy"><small>전용 주소: <b id="rm-slug-preview"></b> · 영문 소문자·숫자·- 만 써요</small></label>
          <div class="rm-sec"><span class="rm-sec-title">🎨 로고 이모지</span><div class="opt-row" id="rm-emoji-row">${RENTAL_EMOJIS.map((e) => `<button type="button" class="rm-emoji ${e === '🏫' ? 'on' : ''}" data-rm-emoji="${e}">${e}</button>`).join('')}</div></div>
          <div class="rm-sec"><span class="rm-sec-title">🌈 테마색</span><div class="opt-row" id="rm-theme-row">${RENTAL_THEMES.map((c) => `<button type="button" class="rm-theme ${c === '#4f7cff' ? 'on' : ''}" data-rm-theme="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div></div>
        </div>

        <div class="rm-step" data-rmstep="2" hidden>
          <span class="rm-sec-title">🏫 3D 공간 선택 <small>(여러 개 선택 가능)</small></span>
          <div class="rm-pick-grid" id="rm-space-grid">${SPACES.map((s) => `<button type="button" class="rm-pick rm-space ${s.id === 'school' ? 'on' : ''}" data-rm-space="${s.id}"><span class="rm-pick-art">${spaceArt(s.id)}<i class="rm-pick-check">✓</i></span><b>${s.emoji} ${s.name}</b></button>`).join('')}</div>
          <span class="rm-sec-title" style="margin-top:14px">🎮 미니게임 선택 <small>(선택 즉시 공간에 자동 설치)</small></span>
          <div class="rm-pick-grid rm-game-grid" id="rm-game-grid">${GAMES.map((g) => `<button type="button" class="rm-pick rm-game ${['run100', 'gourd'].includes(g.id) ? 'on' : ''}" data-rm-game="${g.id}" style="--gc:${g.color}"><span class="rm-game-emoji">${g.emoji}</span><b>${g.name}</b><small>${g.tagline}</small></button>`).join('')}</div>
          <span class="rm-sec-title" style="margin-top:14px">🎯 게임 성공 후 출제할 문제 수</span>
          <div class="qcount-row" id="rm-qcount-row">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="qcount-chip ${n === 3 ? 'on' : ''}" data-rm-qcount="${n}">${n}문제</button>`).join('')}</div>
        </div>

        <div class="rm-step" data-rmstep="3" hidden>
          <div class="rm-qbank">
            <div class="rm-qbank-row"><span class="qbank-icon">📚</span><div><b>기본 한국 상식 문제은행 ${BUILTIN_QUESTIONS.length}문항 자동 포함</b><small>객관식 · OX · 빈칸 · 단어배열 — 따로 준비할 게 없어요!</small></div></div>
            <div class="rm-qbank-row"><span class="qbank-icon">📤</span><div class="rm-upload-box"><b>우리 기관 문제 올리기 (CSV / 엑셀 .xlsx)</b><div class="upload-row"><label class="btn btn-upload" for="rm-file">📤 문제 파일 올리기</label><input type="file" id="rm-file" accept=".csv,.xlsx,.xls,text/csv" hidden><button type="button" class="btn btn-mini-lg" id="rm-sample-xlsx">⬇ 샘플(.xlsx)</button><button type="button" class="btn btn-mini-lg" id="rm-sample-csv">⬇ 샘플(.csv)</button></div><div class="upload-result" id="rm-upload-result" hidden></div></div></div>
            <div class="rm-qbank-row"><span class="qbank-icon">🗂</span><div><b>내 문제 <span id="rm-custom-count">0문항</span></b><small>직접 문제 추가·관리는 <a href="#/create" style="color:#3159e0;font-weight:800">방 만들기 STEP 3</a>에서 하고, 여기 올린 문제와 함께 모든 게임에서 출제돼요.</small></div></div>
          </div>
          <div class="rm-summary-box" id="rm-summary-box"></div>
        </div>

        <div class="rm-step rm-done" data-rmstep="4" hidden>
          <div class="rm-done-emoji">🎉</div>
          <h3>대여 공간이 개설됐어요!</h3>
          <p class="rm-done-sub">이제 학생들에게 전용 주소나 QR을 보내 바로 초대하세요.</p>
          <div id="rm-done-body"></div>
        </div>
      </div>
      <div class="rm-foot" id="rm-foot">
        <button type="button" class="btn btn-prev" id="rm-prev">← 이전</button>
        <span class="rm-sum" id="rm-sum"></span>
        <button type="button" class="btn btn-next" id="rm-next">다음 →</button>
      </div>
    </div>`, { dismissable: false, cls: 'modal-rental' });

    const modal = document.getElementById('rm-modal');
    const q = (s) => modal.querySelector(s);
    const qa = (s) => Array.from(modal.querySelectorAll(s));

    // STEP 1 이벤트
    q('#rm-slug').value = wiz.slug;
    const updSlug = () => {
      const v = slugifyRental(q('#rm-slug').value);
      wiz.slug = v; q('#rm-slug').value = v;
      q('#rm-slug-preview').textContent = `#/rent/${v || 'my-space'}`;
    };
    q('#rm-slug').addEventListener('input', updSlug); updSlug();
    qa('[data-rm-emoji]').forEach((b) => b.addEventListener('click', () => { wiz.emoji = b.dataset.rmEmoji; qa('[data-rm-emoji]').forEach((x) => x.classList.toggle('on', x === b)); }));
    qa('[data-rm-theme]').forEach((b) => b.addEventListener('click', () => { wiz.theme = b.dataset.rmTheme; qa('[data-rm-theme]').forEach((x) => x.classList.toggle('on', x === b)); }));
    // STEP 2 이벤트
    qa('[data-rm-space]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.rmSpace;
      if (wiz.spaces.has(id)) wiz.spaces.delete(id); else wiz.spaces.add(id);
      b.classList.toggle('on', wiz.spaces.has(id)); updateFoot();
    }));
    qa('[data-rm-game]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.rmGame;
      if (wiz.games.has(id)) wiz.games.delete(id); else wiz.games.add(id);
      b.classList.toggle('on', wiz.games.has(id)); updateFoot();
    }));
    qa('[data-rm-qcount]').forEach((b) => b.addEventListener('click', () => {
      wiz.quizCount = Number(b.dataset.rmQcount);
      qa('[data-rm-qcount]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    // STEP 3 이벤트
    const refreshCustom = () => { q('#rm-custom-count').textContent = `${getCustomQuestions().length}문항`; };
    refreshCustom();
    q('#rm-file').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const box = q('#rm-upload-result'); box.hidden = false; box.className = 'upload-result'; box.textContent = `📄 ${file.name} 읽는 중...`;
      try {
        const res = await parseQuestionFile(file);
        if (!res.questions.length) { box.classList.add('bad'); box.innerHTML = `<b>문제를 등록하지 못했어요.</b><ul>${res.errors.slice(0, 4).map((er) => `<li>${esc(er)}</li>`).join('')}</ul>`; return; }
        const { added, skipped } = addCustomQuestions(res.questions);
        box.classList.add('good');
        box.innerHTML = `<b>✅ ${added.length}개 문제를 등록했어요!</b>${skipped.length ? ` (중복 ${skipped.length}개 건너뜀)` : ''} — 모든 게임에서 함께 출제돼요.`;
        refreshCustom(); toast(`${added.length}개 문제를 등록했어요!`, 'ok');
      } catch (err) { box.classList.add('bad'); box.textContent = '파일을 읽지 못했어요. CSV 또는 .xlsx 파일인지 확인해 주세요.'; }
      e.target.value = '';
    });
    q('#rm-sample-xlsx').addEventListener('click', async () => { await downloadSampleXLSX(); toast('샘플 양식(.xlsx)을 저장했어요', 'ok'); });
    q('#rm-sample-csv').addEventListener('click', () => { downloadSampleCSV(); toast('샘플 양식(.csv)을 저장했어요', 'ok'); });

    q('#rm-close').addEventListener('click', () => { closeModal(); renderList(); });

    function updateFoot() {
      const sum = q('#rm-sum');
      if (wiz.step === 1) sum.textContent = '기관명을 입력해 주세요';
      else if (wiz.step === 2) sum.textContent = `공간 ${wiz.spaces.size}개 · 게임 ${wiz.games.size}개 선택`;
      else if (wiz.step === 3) sum.textContent = `문제 ${wiz.quizCount}개씩 · 기본 ${BUILTIN_QUESTIONS.length}문항 + 내 문제 ${getCustomQuestions().length}문항`;
      q('#rm-prev').style.visibility = wiz.step === 1 || wiz.step === 4 ? 'hidden' : 'visible';
      const next = q('#rm-next');
      next.style.display = wiz.step === 4 ? 'none' : '';
      next.textContent = wiz.step === 3 ? '🏢 대여 공간 개설하기!' : '다음 →';
      next.disabled = wiz.step === 1 ? false : (wiz.step === 2 && (wiz.spaces.size === 0 || wiz.games.size === 0));
    }

    function setStep(n) {
      wiz.step = n;
      qa('.rm-step').forEach((el) => { el.hidden = Number(el.dataset.rmstep) !== n; });
      qa('.rm-dot').forEach((el) => el.classList.toggle('on', Number(el.dataset.rmdot) <= n && n <= 3 ? true : Number(el.dataset.rmdot) < n));
      if (n === 3) {
        const sp = [...wiz.spaces].map((id) => `${SPACE_MAP[id].emoji} ${SPACE_MAP[id].name}`).join(', ');
        const gm = [...wiz.games].map((id) => `${GAME_MAP[id].emoji} ${GAME_MAP[id].name}`).join(', ');
        const org = (q('#rm-org').value || '').trim() || '새 기관';
        q('#rm-summary-box').innerHTML = `<div class="rs-row"><span>기관</span><b>${esc(wiz.emoji)} ${esc(org)}</b></div><div class="rs-row"><span>전용 주소</span><b>#/rent/${esc(wiz.slug)}</b></div><div class="rs-row"><span>3D 공간</span><b>${esc(sp)}</b></div><div class="rs-row"><span>미니게임</span><b>${esc(gm)}</b></div><div class="rs-row"><span>문제</span><b>게임 성공 후 ${wiz.quizCount}문제씩 · 기본 ${BUILTIN_QUESTIONS.length}문항 + 내 문제 ${getCustomQuestions().length}문항</b></div>`;
      }
      updateFoot();
    }

    q('#rm-prev').addEventListener('click', () => { if (wiz.step > 1) setStep(wiz.step - 1); });
    q('#rm-next').addEventListener('click', () => {
      if (wiz.step === 1) {
        wiz.org = (q('#rm-org').value || '').trim();
        if (!wiz.org) { toast('기관명을 입력해 주세요', 'err'); q('#rm-org').focus(); return; }
        wiz.owner = (q('#rm-owner').value || '').trim();
        wiz.name = (q('#rm-name').value || '').trim();
        updSlug();
        if (!wiz.slug) { wiz.slug = suggestSlug(); q('#rm-slug').value = wiz.slug; }
        setStep(2);
      } else if (wiz.step === 2) {
        if (!wiz.spaces.size) { toast('3D 공간을 하나 이상 골라 주세요', 'err'); return; }
        if (!wiz.games.size) { toast('미니게임을 하나 이상 골라 주세요', 'err'); return; }
        setStep(3);
      } else if (wiz.step === 3) {
        const rental = createRental({ org: wiz.org, name: wiz.name, slug: wiz.slug, owner: wiz.owner, emoji: wiz.emoji, theme: wiz.theme, spaces: [...wiz.spaces], games: [...wiz.games], quizCount: wiz.quizCount });
        wiz.created = rental;
        const url = rentalInviteUrl(rental);
        q('#rm-done-body').innerHTML = `
          <div class="rm-done-card">
            <div class="rm-done-name">${esc(rental.emoji)} <b>${esc(rental.name)}</b><small>${esc(rental.org)} · 입장코드 ${esc(rental.code)}</small></div>
            <div class="link-row"><input type="text" id="rm-done-link" readonly value="${esc(url)}"><button type="button" class="btn btn-copy" id="rm-done-copy">📋 복사</button></div>
            <div class="rm-done-grid">
              <div class="done-qr">${qrSvg(url, { cell: 5, margin: 2 })}</div>
              <div class="rm-done-info">
                <div class="rs-row"><span>전용 주소</span><b>#/rent/${esc(rental.slug)}</b></div>
                <div class="rs-row"><span>3D 공간</span><b>${rental.spaces.map((id) => SPACE_MAP[id].emoji + ' ' + SPACE_MAP[id].name).join(', ')}</b></div>
                <div class="rs-row"><span>미니게임</span><b>${rental.games.map((id) => GAME_MAP[id].emoji + ' ' + GAME_MAP[id].name).join(', ')}</b></div>
                <div class="rm-done-actions">
                  <a class="btn btn-card" href="#/room/${esc(rental.code)}">🚀 공간 입장</a>
                  <a class="btn btn-card-ghost" href="#/admin?rental=${esc(rental.code)}" data-owner-only>📊 관리자 통계</a>
                </div>
              </div>
            </div>
          </div>`;
        const cp = q('#rm-done-copy');
        cp.addEventListener('click', async () => { await copyText(url); toast('전용 주소를 복사했어요! 📋', 'ok'); });
        setStep(4);
        try { syncOwnerGuard(document.getElementById('modal-root') || document); } catch (_) {}
        renderList();
        toast('대여 공간이 개설됐어요! 🎉', 'ok');
      }
    });
    updateFoot();
  }

  $('#rent-new-btn').addEventListener('click', openNewRentalModal);
  renderList();
  const offOwnerGuard = mountOwnerGuard(root);

  app.setDebug({ rentals: () => getRentals().map((r) => ({ id: r.id, slug: r.slug, org: r.org, name: r.name, code: r.code, spaces: r.spaces, games: r.games, sample: !!r.sample })) });
  return () => { try { offOwnerGuard(); } catch (_) {} };
}
