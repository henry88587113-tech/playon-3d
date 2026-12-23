// PLAY ON 3D — 네이버 플레이스 스타일 '키워드 막대그래프 리뷰' 섹션
// · [전체] [독도는 한글땅] [말문클릭 카페] [영고학원] [한겨레중] [의왕수련관] 탭으로 리뷰·막대 숫자를 즉시 필터링
// · 5대 키워드 가로 막대그래프(건수 표시) + 예시(샘플) 후기 + 3초 리뷰 남기기 모달(localStorage 저장)
import { REVIEW_VENUES, REVIEW_KEYWORDS } from '../data/reviews.js?v=20261223-admin-broadcast1';
import { getAllReviews, addUserReview } from '../core/reviews.js?v=20261223-admin-broadcast1';
import { openModal, closeModal, toast, esc } from '../core/ui.js?v=20261223-admin-broadcast1';

const AVATAR_TONES = ['#dff3ff', '#ffe8f0', '#e8f7e4', '#fff3d6', '#efe8ff', '#e2f7f1'];

function kwById(id) { return REVIEW_KEYWORDS.find((k) => k.id === id); }

function barHtml(kw, count, max, rank) {
  const pct = max > 0 && count > 0 ? Math.max(6, Math.round((count / max) * 100)) : 0;
  return `
    <div class="rv-bar-row" data-kw="${kw.id}">
      <div class="rv-bar-track">
        <div class="rv-bar-fill rank-${rank}" style="width:${pct}%"></div>
        <span class="rv-bar-label"><span class="rv-bar-emoji">${kw.emoji}</span><span class="rv-kw">${esc(kw.text)}</span></span>
      </div>
      <span class="rv-bar-count" data-kw-count="${kw.id}">${count}</span>
    </div>`;
}

function reviewHtml(r, idx) {
  const kws = (r.kws || []).map(kwById).filter(Boolean);
  const [first, ...rest] = kws;
  const skipText = r.demo ? '' : ' data-i18n-skip="1"';
  return `
  <article class="rv-item${r.demo ? ' is-demo' : ''}" data-review="${esc(r.id)}">
    <div class="rv-item-head">
      <span class="rv-avatar" style="--av:${AVATAR_TONES[idx % AVATAR_TONES.length]}">${r.avatar || '🙂'}</span>
      <b class="rv-nick" data-i18n-skip="1">${esc(r.nick || '방문자')}</b>
      <span class="rv-meta"><span class="rv-date">${esc(r.date || '')}</span>${r.role ? ` · <span class="rv-role">${esc(r.role)}</span>` : ''}</span>
      ${r.demo ? '<span class="rv-demo-tag">샘플</span>' : '<span class="rv-mine-tag">내 리뷰</span>'}
    </div>
    ${r.text ? `<p class="rv-text"${skipText}>${esc(r.text)}</p>` : ''}
    <div class="rv-chips">
      ${first ? `<span class="rv-chip"><span class="rv-chip-emoji">${first.emoji}</span><span class="rv-chip-text">${esc(first.text)}</span></span>` : ''}
      ${rest.length ? `<span class="rv-chip rv-chip-more">+${rest.length}</span>` : ''}
    </div>
  </article>`;
}

export function reviewsSectionHtml() {
  return `
    <section class="section reviews" id="reviews">
      <div class="section-head">
        <div>
          <h2>💬 사용자 키워드 리뷰</h2>
          <p>대여 공간을 체험한 분들이 많이 고른 키워드예요. 공간별 탭을 눌러 리뷰를 확인하고, 3초 만에 나만의 리뷰도 남겨 보세요.</p>
        </div>
        <span class="rv-demo-badge">🧪 예시·샘플 후기</span>
      </div>
      <div class="rv-card">
        <div class="rv-tabs" role="tablist" aria-label="대여 공간별 리뷰 탭">
          ${REVIEW_VENUES.map((v) => `<button type="button" class="rv-tab${v.id === 'all' ? ' on' : ''}" role="tab" aria-selected="${v.id === 'all'}" data-rv-venue="${v.id}"><span class="rv-tab-emoji">${v.emoji}</span><span class="rv-tab-label">${v.label}</span></button>`).join('')}
        </div>
        <div class="rv-body">
          <div class="rv-left">
            <div class="rv-bars" data-rv-bars></div>
            <button type="button" class="rv-write-btn" data-rv-open><span class="rv-write-emoji">✍️</span><span class="rv-write-label">3초 리뷰 남기기</span><span class="rv-write-arrow">→</span></button>
            <p class="rv-write-hint">로그인 없이 키워드만 콕콕 눌러도 돼요!</p>
          </div>
          <div class="rv-right">
            <div class="rv-list-head"><b>방문자 리뷰</b><span class="rv-list-count" data-rv-count>0</span></div>
            <div class="rv-list" data-rv-list></div>
          </div>
        </div>
      </div>
      <p class="rv-note">※ 위 후기는 화면 구성을 보여 드리기 위한 예시(샘플) 후기이며 실제 이용자 후기가 아니에요. 내가 남긴 리뷰는 이 브라우저에만 저장돼요.</p>
    </section>`;
}

function openReviewModal(activeVenue, onDone) {
  let pickedVenue = activeVenue === 'all' ? REVIEW_VENUES[1].id : activeVenue;
  const pickedKws = new Set();

  const html = `
    <div class="rv-modal-head">
      <h3>✍️ 3초 리뷰 남기기</h3>
      <p class="rv-modal-sub">로그인 없이 3초면 충분해요. 키워드를 콕콕 눌러 주세요!</p>
    </div>
    <div class="rv-field">
      <label class="rv-label">체험한 공간</label>
      <div class="rv-venue-pick">
        ${REVIEW_VENUES.filter((v) => v.id !== 'all').map((v) => `<button type="button" class="rv-pick rv-venue-btn${v.id === pickedVenue ? ' on' : ''}" data-pick-venue="${v.id}" aria-pressed="${v.id === pickedVenue}"><span class="rv-pick-emoji">${v.emoji}</span><span>${v.label}</span></button>`).join('')}
      </div>
    </div>
    <div class="rv-field">
      <label class="rv-label">어떤 점이 좋았나요? <small>1~5개 선택</small></label>
      <div class="rv-kw-pick">
        ${REVIEW_KEYWORDS.map((k) => `<button type="button" class="rv-pick rv-kw-btn" data-pick-kw="${k.id}" aria-pressed="false"><span class="rv-pick-emoji">${k.emoji}</span><span>${k.text}</span></button>`).join('')}
      </div>
    </div>
    <div class="rv-field">
      <label class="rv-label" for="rv-nick">닉네임 <small>(선택)</small></label>
      <input id="rv-nick" class="rv-input" type="text" maxlength="16" placeholder="예: 초등학교 선생님" autocomplete="off">
    </div>
    <div class="rv-field">
      <label class="rv-label" for="rv-text">한 줄 후기 <small>(선택)</small></label>
      <textarea id="rv-text" class="rv-input rv-textarea" rows="2" maxlength="120" placeholder="예: 아이들이 게임이라서 더 집중했어요!"></textarea>
    </div>
    <div class="rv-modal-actions">
      <button type="button" class="rv-cancel-btn" data-rv-cancel>닫기</button>
      <button type="button" class="rv-submit-btn" data-rv-submit><span>등록하기</span> →</button>
    </div>`;

  const modal = openModal(html, { cls: 'rv-modal' });
  modal.querySelectorAll('[data-pick-venue]').forEach((b) => {
    b.addEventListener('click', () => {
      pickedVenue = b.dataset.pickVenue;
      modal.querySelectorAll('[data-pick-venue]').forEach((x) => {
        const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  });
  modal.querySelectorAll('[data-pick-kw]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.pickKw;
      if (pickedKws.has(id)) pickedKws.delete(id); else pickedKws.add(id);
      const on = pickedKws.has(id);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });
  modal.querySelector('[data-rv-cancel]').addEventListener('click', () => closeModal());
  modal.querySelector('[data-rv-submit]').addEventListener('click', () => {
    if (!pickedKws.size) {
      toast('키워드를 1개 이상 선택해 주세요.', 'err');
      const box = modal.querySelector('.rv-kw-pick');
      if (box) { box.classList.remove('rv-shake'); void box.offsetWidth; box.classList.add('rv-shake'); }
      return;
    }
    const kws = REVIEW_KEYWORDS.filter((k) => pickedKws.has(k.id)).map((k) => k.id);
    addUserReview({
      venue: pickedVenue,
      nick: modal.querySelector('#rv-nick').value,
      text: modal.querySelector('#rv-text').value,
      kws,
    });
    closeModal();
    toast('리뷰가 등록됐어요! 🎉', 'ok');
    onDone(pickedVenue);
  });
}

export function mountReviews(root) {
  const section = root.querySelector('#reviews');
  if (!section) return () => {};
  const state = { venue: 'all' };
  const barsEl = section.querySelector('[data-rv-bars]');
  const listEl = section.querySelector('[data-rv-list]');
  const countEl = section.querySelector('[data-rv-count]');

  function currentReviews() {
    const all = getAllReviews();
    return state.venue === 'all' ? all : all.filter((r) => r.venue === state.venue);
  }
  function countKeywords(reviews) {
    const c = {}; REVIEW_KEYWORDS.forEach((k) => { c[k.id] = 0; });
    reviews.forEach((r) => (r.kws || []).forEach((id) => { if (c[id] != null) c[id]++; }));
    return c;
  }
  function render() {
    const reviews = currentReviews();
    const counts = countKeywords(reviews);
    const max = Math.max(1, ...Object.values(counts));
    barsEl.innerHTML = REVIEW_KEYWORDS.map((k, i) => barHtml(k, counts[k.id], max, i)).join('');
    countEl.textContent = String(reviews.length);
    listEl.innerHTML = reviews.length
      ? reviews.map((r, i) => reviewHtml(r, i)).join('')
      : '<div class="rv-empty">아직 이 공간의 리뷰가 없어요. 첫 리뷰를 남겨 보세요!</div>';
  }
  function setVenue(venueId) {
    state.venue = venueId;
    section.querySelectorAll('[data-rv-venue]').forEach((b) => {
      const on = b.dataset.rvVenue === venueId; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    render();
  }

  section.querySelectorAll('[data-rv-venue]').forEach((b) => b.addEventListener('click', () => setVenue(b.dataset.rvVenue)));
  section.querySelector('[data-rv-open]').addEventListener('click', () => openReviewModal(state.venue, (venue) => setVenue(venue)));
  render();
  return () => {};
}
