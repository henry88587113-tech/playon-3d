// PLAY ON 3D — 🌐 통합 허브 · 대여 공간 카테고리 필터 탭
// · .hub-cats 안의 .cat-tab[data-cat] 을 누르면 같은 부모 영역의 .hub-card[data-cats] 중 해당 카테고리만 보여 줍니다.
// · 카드에 data-cats="malmun younggo" 처럼 공백으로 구분해 여러 카테고리를 지정할 수 있어요.
export const HUB_CATS = [
  { id: 'all', name: '전체' },
  { id: 'travel', name: '🇰🇷 한국 여행 · 문화' },
  { id: 'malmun', name: '💬 말문 월드 (한국어)' },
  { id: 'younggo', name: '🎓 영고 (영어)' },
  { id: 'school', name: '🏫 학교 · 기관 · 전시' },
];

export function hubCatsHtml() {
  return `
    <div class="hub-cats" role="tablist" aria-label="카테고리">
      ${HUB_CATS.map((c, i) => `<button type="button" class="cat-tab${i === 0 ? ' on' : ''}" data-cat="${c.id}" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}"><span class="cat-name">${c.name}</span> <span class="cat-n"></span></button>`).join('')}
    </div>`;
}

export function bindHubCats(root) {
  root.querySelectorAll('.hub-cats').forEach((bar) => {
    const scope = bar.parentElement;
    if (!scope) return;
    const cards = Array.from(scope.querySelectorAll('.hub-card[data-cats]'));
    const match = (card, cat) => cat === 'all' || (card.dataset.cats || '').split(/\s+/).includes(cat);
    const tabs = Array.from(bar.querySelectorAll('.cat-tab'));
    tabs.forEach((tab) => {
      const n = cards.filter((c) => match(c, tab.dataset.cat)).length;
      const cnt = tab.querySelector('.cat-n');
      if (cnt) cnt.textContent = `(${n})`;
    });
    const apply = (cat) => {
      cards.forEach((c) => { c.hidden = !match(c, cat); });
      tabs.forEach((t) => {
        const on = t.dataset.cat === cat;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    };
    bar.addEventListener('click', (e) => {
      const tab = e.target.closest('.cat-tab');
      if (!tab || !bar.contains(tab)) return;
      apply(tab.dataset.cat || 'all');
    });
  });
}
