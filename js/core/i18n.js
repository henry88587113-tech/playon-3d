// PLAY ON 3D — 0원 자체 다국어(i18n) 엔진 (KO · EN · JA · ZH · VI · ID · ES)
// · 브라우저 자동번역(notranslate)은 그대로 잠가 두고, 우리 사전으로만 번역합니다.
// · 화면이 그려진 뒤(DOM) + 나중에 뜨는 모달·퀴즈·토스트(MutationObserver)까지 자동 번역합니다.
// · 한국어 원문을 기억해 두었다가 언어를 바꾸면 원문에서 다시 번역하므로 전환이 즉시·정확합니다.
// · 2026-12-21 muse1: 사전(508KB)은 한국어 사용자에겐 필요 없으므로 '다른 언어'일 때만 지연 로딩합니다.
//   (첫 로딩에서 508KB를 빼서 첫 화면을 빠르게 — lang=ko 이면 사전을 아예 내려받지 않음)
let DICT = {};
let DYN_RULES = [];
let PHRASE_EXTRA = [];
let dictReady = false;
let dictPromise = null;
export function isDictReady() { return dictReady; }
export function ensureI18nDict() {
  if (dictReady) return Promise.resolve();
  if (dictPromise) return dictPromise;
  dictPromise = import('../data/i18n-dict.js?v=20261226-gostop1').then((m) => {
    DICT = m.DICT || {};
    DYN_RULES = m.DYN_RULES || [];
    PHRASE_EXTRA = m.PHRASE_EXTRA || [];
    dictReady = true;
  }).catch((e) => { dictPromise = null; console.warn('[i18n] dict load failed:', e && e.message); });
  return dictPromise;
}

export const LANGS = [
  { code: 'ko', label: 'KO', name: '한국어', htmlLang: 'ko' },
  { code: 'en', label: 'EN', name: 'English', htmlLang: 'en' },
  { code: 'ja', label: 'JA', name: '日本語', htmlLang: 'ja' },
  { code: 'zh', label: 'ZH', name: '中文', htmlLang: 'zh-CN' },
  { code: 'vi', label: 'VI', name: 'Tiếng Việt', htmlLang: 'vi' },
  { code: 'id', label: 'ID', name: 'Bahasa Indonesia', htmlLang: 'id' },
  { code: 'es', label: 'ES', name: 'Español', htmlLang: 'es' },
];
const IDX = { en: 0, ja: 1, zh: 2, vi: 3, id: 4, es: 5 };
const LS_KEY = 'playon3d_lang_v1';
const listeners = new Set();

// 🌐 2026-12-26 gostop1: 주소의 ?lang=en (또는 #/?lang=ko)도 저장값보다 먼저 존중한다.
//   → 말문 월드·영고학원 3D에서 "← PLAY ON 3D"로 돌아올 때 그 화면 언어 그대로 허브가 열린다.
//   · 적용한 뒤 주소에서 lang 만 지워 두어, 화면에서 언어를 바꾸면 그 선택이 남는다.
function readUrlLangParam() {
  try {
    const ok = (v) => {
      const s = String(v || '').trim().toLowerCase();
      return LANGS.some((l) => l.code === s) ? s : null;
    };
    const q = new URLSearchParams(location.search || '');
    const a = ok(q.get('lang'));
    if (a) return a;
    const raw = String(location.hash || '').replace(/^#/, '');
    const qi = raw.indexOf('?');
    if (qi >= 0) {
      const hq = new URLSearchParams(raw.slice(qi + 1));
      const b = ok(hq.get('lang'));
      if (b) return b;
    }
  } catch (_) {}
  return null;
}
function stripUrlLangParam() {
  try {
    const q = new URLSearchParams(location.search || '');
    const hadSearch = q.has('lang');
    if (hadSearch) q.delete('lang');
    let hash = location.hash || '';
    let newHash = hash;
    const raw = hash.replace(/^#/, '');
    const qi = raw.indexOf('?');
    if (qi >= 0) {
      const hp = new URLSearchParams(raw.slice(qi + 1));
      if (hp.has('lang')) {
        hp.delete('lang');
        const qs = hp.toString();
        newHash = `#${raw.slice(0, qi)}${qs ? `?${qs}` : ''}`;
      }
    }
    if (!hadSearch && newHash === hash) return;
    const search = hadSearch ? (q.toString() ? `?${q.toString()}` : '') : (location.search || '');
    history.replaceState(null, '', `${location.pathname}${search}${newHash}`);
  } catch (_) {}
}
function adoptUrlLang() {
  const fromUrl = readUrlLangParam();
  if (!fromUrl) return null;
  try { localStorage.setItem(LS_KEY, fromUrl); } catch (_) {}
  stripUrlLangParam();
  return fromUrl;
}

function detectLang() {
  const fromUrl = adoptUrlLang();
  if (fromUrl) return fromUrl;
  try {
    const saved = localStorage.getItem(LS_KEY);
    if (saved && LANGS.some((l) => l.code === saved)) return saved;
  } catch (_) {}
  return 'ko';
}
let lang = detectLang();

export function getLang() { return lang; }
export function isKo() { return lang === 'ko'; }
export function langInfo(code = lang) { return LANGS.find((l) => l.code === code) || LANGS[0]; }

function pick(row) {
  if (!row) return null;
  if (typeof row === 'string') return row;
  if (lang === 'ko') return row[0];
  return row[IDX[lang]] || row[0] || null;
}

// 정확 일치(사전) 또는 숫자·날짜 동적 규칙으로 번역. 없으면 null
function lookupExact(src) {
  if (lang === 'ko' || !src) return null;
  const s = String(src);
  let row = DICT[s];
  if (!row) {
    const alt = s.replace(/🇰🇷\s*/g, '').trim();
    if (alt && alt !== s) row = DICT[alt];
  }
  if (row) { const v = pick(row); if (v) return v; }
  for (let i = 0; i < DYN_RULES.length; i++) {
    const rule = DYN_RULES[i];
    const m = re0(rule[0]).exec(s);
    if (m) {
      let tpl = rule[1][IDX[lang]] || rule[1][0];
      return tpl.replace(/\$(\d+)/g, (_, n) => m[Number(n)] ?? '');
    }
  }
  return null;
}
const _ruleCache = new Map();
function re0(pat) { let r = _ruleCache.get(pat); if (!r) { r = new RegExp(pat); _ruleCache.set(pat, r); } return r; }

// 한 줄 번역 (코드에서 동적으로 만드는 문구용)
export function t(ko) {
  if (lang === 'ko' || !ko) return ko;
  const s = String(ko);
  const ex = lookupExact(s);
  if (ex != null) return ex;
  return phraseTranslate(s);
}

// 숫자·이름이 섞인 동적 문구: 템플릿의 조각을 번역해서 이어 붙입니다.
export function tf(parts) {
  // 예) tf(['구간 ', n, ' / ', total, ' 완료']) → 조각마다 t() 적용
  return parts.map((p) => (typeof p === 'string' ? t(p) : String(p))).join('');
}

// · 부분 단어 치환(문장 속 단어만 따로 번역)은 문장을 망가뜨려(예: 중School·초록 leg) 제거했습니다.
//   완전한 구문/문장 키(DICT·DYN_RULES)가 일치할 때만 번역하고, 없으면 원문을 그대로 둡니다.
export function phraseTranslate(str) {
  if (lang === 'ko' || !str) return str;
  const s = String(str);
  const ex = lookupExact(s);
  if (ex != null) return ex;
  return s;
}

export async function setLang(code) {
  if (!LANGS.some((l) => l.code === code)) return;
  if (code === lang) { renderSwitches(); return; }
  if (code !== 'ko') { await ensureI18nDict(); if (!dictReady) return; }
  lang = code;
  try { localStorage.setItem(LS_KEY, code); } catch (_) {}
  document.documentElement.lang = langInfo().htmlLang;
  retranslateAll();
  renderSwitches();
  listeners.forEach((fn) => { try { fn(code); } catch (e) { console.warn('[i18n listener]', e); } });
}

export function onLangChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---------------- DOM 번역 엔진 ----------------
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'TEXTAREA', 'CODE', 'PRE']);
const INLINE_OK = new Set(['B', 'STRONG', 'EM', 'I', 'SMALL', 'SPAN', 'BR', 'KBD', 'SUP', 'SUB', 'U', 'MARK', 'SVG', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'G', 'POLYGON', 'TSPAN']);
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SRC_ATTR = 'data-i18n-src'; // 요소의 원본 한국어(HTML/텍스트)를 1회 고정 저장 → 언어를 연속 전환해도 이전 언어 잔존 방지
const recEl = new WeakMap(); // el -> { src, out, kind:'leaf'|'block' }  (마지막으로 우리가 쓴 번역 결과)
const recAttr = new WeakMap(); // el -> { attr: {src, out} }
let selfChanging = false;
let selfPending = 0;
function markSelfChange() { selfPending++; queueMicrotask(() => { selfPending = Math.max(0, selfPending - 1); }); }

function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function hasHangul(s) { return /[가-힣]/.test(String(s || '')); }
function noHangul(s) { return !hasHangul(s); }

function unwrapHtml(html) {
  const d = document.createElement('div');
  d.innerHTML = html;
  return norm(d.textContent);
}

function isLeafBlock(el) {
  const kids = Array.from(el.children);
  if (!kids.length) return true;
  for (const c of kids) {
    const tn = String(c.tagName || '').toUpperCase();
    if (!INLINE_OK.has(tn)) return false;
    if (c.id) return false;
    // 인라인 SVG(태극기 치환 등)는 그림 조각으로 취급 — 내부 데이터 속성 때문에 부모 문장 번역이 막히지 않게 합니다.
    if (tn === 'SVG') continue;
    if (c.dataset && Object.keys(c.dataset).length) return false;
    for (const g of c.querySelectorAll('*')) {
      const gn = String(g.tagName || '').toUpperCase();
      if (!INLINE_OK.has(gn) || g.id || (g.dataset && Object.keys(g.dataset).length)) return false;
    }
  }
  // 이미 통째로 번역한 블록(data-i18n-src 보관)은 언어를 바꿀 때도 통째로 다시 번역합니다.
  if (recEl.get(el) || (el.hasAttribute && el.hasAttribute(SRC_ATTR))) return true;
  // 자식 요소마다 따로 문구가 있는 경우(<span>..</span>만 있는 컨테이너)는 자식별로 번역합니다.
  return Array.from(el.childNodes).some((n) => n.nodeType === 3 && hasHangul(n.textContent));
}

function setHtmlSafe(el, html) {
  selfChanging = true; markSelfChange();
  try { el.innerHTML = html; } finally { selfChanging = false; }
}
function setTextSafe(el, text) {
  selfChanging = true; markSelfChange();
  try { el.textContent = text; } finally { selfChanging = false; }
}

function processAttrs(el) {
  for (const a of ATTRS) {
    if (!el.hasAttribute || !el.hasAttribute(a)) continue;
    const cur = el.getAttribute(a) || '';
    const srcAttr = `${SRC_ATTR}-${a}`;
    let store = recAttr.get(el);
    const prev = store && store[a];
    let src = null;
    if (prev && prev.out === cur) {
      // 우리가 마지막으로 쓴 번역이 그대로 → 원본은 보관된 값
      src = el.getAttribute(srcAttr);
      if (src == null) src = prev.src;
    } else if (el.hasAttribute(srcAttr)) {
      const saved = el.getAttribute(srcAttr);
      if (cur === saved) src = saved;
      else if (hasHangul(cur)) src = cur; // 외부 스크립트가 값을 새로 쓴 경우
      else src = null;
    } else if (hasHangul(cur)) {
      src = cur;
    }
    if (src == null || !hasHangul(src)) {
      if (el.hasAttribute(srcAttr)) el.removeAttribute(srcAttr);
      if (store && store[a]) { delete store[a]; recAttr.set(el, store); }
      continue;
    }
    if (el.getAttribute(srcAttr) !== src) el.setAttribute(srcAttr, src);
    if (lang === 'ko') {
      if (cur !== src) el.setAttribute(a, src);
      if (store && store[a]) { delete store[a]; recAttr.set(el, store); }
      continue;
    }
    const out = lookupExact(norm(src));
    if (out == null || out === src) {
      if (store && store[a]) { delete store[a]; recAttr.set(el, store); }
      continue;
    }
    if (out !== cur) el.setAttribute(a, out);
    if (!store) { store = {}; recAttr.set(el, store); }
    store[a] = { src, out };
  }
}

function looksHtml(s) { return /<[a-zA-Z!\/][^>]*>/.test(String(s || '')); }

// 태극기 이모지가 인라인 SVG로 바뀐(flagify) DOM을 원래 문자열(🇰🇷)로 되돌려 비교합니다.
// (flagify 변경을 외부 스크립트의 내용 변경으로 오인해 원본 한국어를 잃는 문제 방지)
function domValue(el, asHtml) {
  if (!el.querySelector || !el.querySelector('svg.flag-inline')) return asHtml ? el.innerHTML : el.textContent;
  const clone = el.cloneNode(true);
  clone.querySelectorAll('svg.flag-inline').forEach((s) => { try { s.replaceWith('🇰🇷'); } catch (_) {} });
  return asHtml ? clone.innerHTML : clone.textContent;
}

function processElement(el) {
  if (!el || el.nodeType !== 1) return;
  const tag = el.tagName;
  if (SKIP.has(tag)) {
    // CANVAS·TEXTAREA 등 건너뛰는 태그도 aria-label·placeholder 같은 속성은 번역합니다
    try { processAttrs(el); } catch (_) {}
    return;
  }
  if (el.closest && el.closest('svg')) {
    const tgUp = String(tag).toUpperCase();
    if (tgUp === 'SVG') { processAttrs(el); el.querySelectorAll('text').forEach((tx) => { try { processElement(tx); } catch (_) {} }); return; }
    if (tgUp !== 'TEXT') return; // SVG 안의 <text> 라벨(예: 독도 행사)만 번역 대상으로 허용
  }
  if (el.getAttribute && el.getAttribute('data-i18n-skip') === '1') return;
  processAttrs(el);
  if (!isLeafBlock(el)) { Array.from(el.children).forEach(processElement); return; }

  const snap = el.innerHTML;
  const curText = el.textContent;
  let rec = recEl.get(el);
  let src = el.hasAttribute(SRC_ATTR) ? el.getAttribute(SRC_ATTR) : null;

  // 외부 스크립트가 DOM 내용을 바꾼 경우 → 현재 내용을 새 원본으로 삼습니다.
  // flagify(태극기 이모지 → 인라인 SVG)처럼 모양만 바뀐 경우는 domValue()로 되돌려 비교해 원본을 유지합니다.
  if (rec) {
    const normNow = domValue(el, rec.kind === 'block');
    if (normNow === rec.out) {
      if (rec.lang === lang) return; // 이미 현재 언어로 번역된 상태
    } else if (!hasHangul(curText)) {
      rec = { ...rec, out: normNow }; recEl.set(el, rec);
      if (rec.lang === lang) return;
    } else {
      // 외부에서 새로운 한국어 내용을 쓴 경우
      recEl.delete(el); rec = null;
      const kids = el.children.length > 0;
      src = kids ? snap : curText;
      el.setAttribute(SRC_ATTR, src);
    }
  } else if (src != null) {
    const asHtml = looksHtml(src);
    const curVal = domValue(el, asHtml);
    if (curVal !== src) {
      if (hasHangul(curText)) { src = el.children.length > 0 ? snap : curText; el.setAttribute(SRC_ATTR, src); }
      else { src = null; el.removeAttribute(SRC_ATTR); }
    }
  }

  if (src == null) {
    const hasKids = el.children.length > 0;
    const keyNow = hasKids ? unwrapHtml(snap) : norm(curText);
    if (!keyNow || !hasHangul(keyNow)) return;
    src = hasKids ? snap : curText; // 최초 1회 원본 고정 저장
    el.setAttribute(SRC_ATTR, src);
  }

  const srcBlock = looksHtml(src);
  const key = srcBlock ? unwrapHtml(src) : norm(src);

  if (lang === 'ko') {
    // 원본(한국어)으로 정확히 복원 → 이전 언어 잔존 0
    const nowVal = srcBlock ? el.innerHTML : el.textContent;
    if (nowVal !== src) {
      if (srcBlock) setHtmlSafe(el, src); else setTextSafe(el, src);
    }
    recEl.delete(el);
    return;
  }

  if (!key || !hasHangul(key)) return;
  const out = lookupExact(key);
  if (out == null || out === src) {
    // 사전에 없는 문장은 단어 조각 치환 없이 원문 유지 (혼합 번역 방지)
    recEl.delete(el);
    return;
  }
  if (domValue(el, srcBlock) !== out) setHtmlSafe(el, out);
  recEl.set(el, { kind: srcBlock ? 'block' : 'leaf', src, out: srcBlock ? el.innerHTML : el.textContent, lang });
}

export function applyI18n(root = document.body) {
  if (!root) return;
  if (root.nodeType === 1) processElement(root);
  else if (root.nodeType === 3 && root.parentElement) processElement(root.parentElement);
}

function processSvgLabels(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('svg').forEach((s) => { try { processAttrs(s); } catch (_) {} });
}

function retranslateAll() {
  selfChanging = true;
  try {
    ['app', 'modal-root'].forEach((id) => { const r = document.getElementById(id); if (r) processElement(r); });
    if (document.title) {
      if (!window.__koTitle) window.__koTitle = document.title;
      document.title = lang === 'ko' ? window.__koTitle : t(window.__koTitle);
    }
  } finally { selfChanging = false; }
  // 태극기 SVG(flagify)는 번역 직후 비동기로 다시 치환되므로, 치환된 SVG의 aria-label도 곧바로 번역합니다.
  processSvgLabels(document);
  setTimeout(() => { try { processSvgLabels(document); } catch (_) {} }, 80);
}

// 새로 그려지는 DOM(모달·퀴즈·토스트·동적 HUD) 자동 번역
let pending = new Set(); let scheduled = false;
function flush() {
  scheduled = false;
  if (lang === 'ko') { pending.clear(); return; }
  const list = Array.from(pending); pending.clear();
  selfChanging = true;
  try {
    list.forEach((el) => {
      if (!el || !el.isConnected) return;
      applyI18n(el);
      if (el.querySelectorAll) el.querySelectorAll('svg.flag-inline').forEach((s) => { try { processAttrs(s); } catch (_) {} });
    });
  } finally { selfChanging = false; }
}
let observer = null;
export function installI18nObserver() {
  if (observer) return;
  observer = new MutationObserver((muts) => {
    if (selfChanging || selfPending > 0 || lang === 'ko') return;
    for (const m of muts) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) pending.add(n);
          else if (n.nodeType === 3 && n.parentElement) pending.add(n.parentElement);
        });
      } else if (m.type === 'characterData' && m.target.parentElement) pending.add(m.target.parentElement);
    }
    if (pending.size && !scheduled) { scheduled = true; setTimeout(flush, 0); }
  });
  ['app', 'modal-root'].forEach((id) => { const r = document.getElementById(id); if (r) observer.observe(r, { childList: true, subtree: true, characterData: true }); });
  if (lang !== 'ko') retranslateAll();
}

// ---------------- 언어 전환 드롭다운 (🌐 한국어 ▾ — 다른 3D 체험관 5곳과 동일한 공통 UI) ----------------
export function langSwitchHtml() {
  const cur = langInfo();
  return `<label class="lang-pick" title="Language" data-i18n-skip="1" translate="no">
    <span class="lp-globe" aria-hidden="true">🌐</span>
    <span class="lp-label" data-lang-label>${cur.name}</span>
    <span class="lp-caret" aria-hidden="true">▾</span>
    <select class="lang-select" aria-label="Language">
      ${LANGS.map((l) => `<option value="${l.code}"${getLang() === l.code ? ' selected' : ''}>${l.name}</option>`).join('')}
    </select>
  </label>`;
}
export function renderSwitches() {
  const cur = langInfo();
  document.querySelectorAll('.lang-pick').forEach((pick) => {
    const lab = pick.querySelector('[data-lang-label]');
    if (lab) lab.textContent = cur.name;
    const sel = pick.querySelector('.lang-select');
    if (sel && sel.value !== lang) sel.value = lang;
  });
}
export function bindLangSwitch(root = document) {
  root.querySelectorAll('.lang-pick .lang-select').forEach((sel) => {
    if (sel.dataset.bound) return;
    sel.dataset.bound = '1';
    sel.addEventListener('change', () => {
      const code = sel.value;
      if (code === lang) return;
      setLang(code);
      renderSwitches();
    });
  });
}
export function mountLangSwitch(root) {
  // 라우트가 바뀔 때마다 이전 화면이 만든 플로팅 언어 선택기를 반드시 먼저 제거 (하단 버튼 가림 방지)
  document.querySelectorAll('#global-lang-switch').forEach((el) => { try { el.remove(); } catch (_) {} });
  // 화면 헤더의 [data-lang-slot] 자리에 🌐 언어 드롭다운을 넣습니다. (없으면 우하단 고정)
  const slots = root.querySelectorAll('[data-lang-slot]');
  if (slots.length) slots.forEach((s) => { s.innerHTML = langSwitchHtml(); });
  else {
    const box = document.createElement('div');
    box.id = 'global-lang-switch'; box.className = 'global-lang-pick';
    box.innerHTML = langSwitchHtml();
    document.body.appendChild(box);
  }
  bindLangSwitch(root); bindLangSwitch(document);
}

export async function initI18n() {
  document.documentElement.lang = langInfo().htmlLang;
  installI18nObserver();
  if (lang !== 'ko') {
    await ensureI18nDict();
    retranslateAll();
  }
}

// ---------------- QA용: 화면에 보이는 '번역이 필요한 한국어 블록' 수집 ----------------
export function collectI18nKeys(root = document.body) {
  const keys = new Set();
  function walk(el) {
    if (!el || el.nodeType !== 1) return;
    const tag = el.tagName;
    if (SKIP.has(tag) || el.getAttribute('data-i18n-skip') === '1') return;
    if (el.closest && el.closest('svg') && tag !== 'svg') return;
    for (const a of ATTRS) {
      if (el.hasAttribute(a)) {
        const v = el.getAttribute(a);
        const saved = el.getAttribute(SRC_ATTR + '-' + a);
        const src = saved || ((recAttr.get(el) && recAttr.get(el)[a] && recAttr.get(el)[a].out === v) ? recAttr.get(el)[a].src : v);
        if (src && /[가-힣]/.test(src) && !DICT[norm(src)] && lookupExact(norm(src)) == null) keys.add('@' + norm(src));
      }
    }
    if (!isLeafBlock(el)) { Array.from(el.children).forEach(walk); return; }
    const rec = recEl.get(el);
    const hasKids = el.children.length > 0;
    const cur = hasKids ? el.innerHTML : el.textContent;
    const recSrc = rec ? rec.src : null;
    const isOurs = rec && ((hasKids && rec.out === cur) || (!hasKids && rec.out === cur));
    const savedSrc = el.getAttribute(SRC_ATTR);
    const srcText = savedSrc != null ? norm(hasKids ? unwrapHtml(savedSrc) : savedSrc) : (isOurs ? norm(unwrapHtml(recSrc)) : norm(el.textContent));
    if (srcText && /[가-힣]/.test(srcText) && !DICT[srcText] && lookupExact(srcText) == null) keys.add(srcText);
  }
  if (root.nodeType === 1) walk(root);
  return [...keys];
}
