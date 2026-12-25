// PLAY ON 3D — 3단계 통합 방 만들기 데이터 (① 언어 → ② 장소·종목 → ③ 인원·방식)
// · 2026-12-24 unified-room1: 성헌님 지시 "방을 하나하나 하지 말고 방 만들 때 선택을 하게 — 배틀링고 같이".
// · 1학년도 누르는 3단계: 큰 카드 3개(언어) → 언어에 맞는 장소·종목 카드 → 인원·방식 카드(빈자리 AI 봇 토글).
// · 외부 3D 방탈출(말문 월드 · 영고학원 3D · 독도는 한글땅)은 launchUrl 로 연결하고,
//   playon-3d 안의 간편 실시간 퀴즈는 room.language(ko / en)에 맞춰 문제은행을 고릅니다.
// · thumb: 실제 서비스 중인 3D 화면을 Playwright로 캡처해 800×450 WebP(카드당 20~40KB)로 저장한 assets/room-thumbs/*.webp (AI 일러스트 아님)
// · thumbPos: 모바일 정사각 썸네일(object-fit: cover)에서 가운데 보여 줄 가로 위치 (기본 50% 50%)
// · 여기 값은 화면 표시용 '한국어 원문'이며 js/data/i18n-dict.js 사전으로 7개국어 번역됩니다.

// 🇺🇸 국기 인라인 SVG — Windows/Linux Chrome에서 🇺🇸 이모지가 'US' 문자로 보이는 문제 해결 (홈 재생목록 탭과 같은 방식)
import { getLang } from '../core/i18n.js?v=20261226-gostop1';
export const US_FLAG_SVG =
  '<svg class="ur-usflag" viewBox="0 0 19 10" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">' +
  '<rect width="19" height="10" fill="#fff"/>' +
  '<g fill="#d7353f"><rect y="0" width="19" height=".769"/><rect y="1.538" width="19" height=".769"/><rect y="3.077" width="19" height=".769"/><rect y="4.615" width="19" height=".769"/><rect y="6.154" width="19" height=".769"/><rect y="7.692" width="19" height=".769"/><rect y="9.231" width="19" height=".769"/></g>' +
  '<rect width="8.1" height="5.385" fill="#2b3f88"/>' +
  '<g fill="#fff"><circle cx="1.5" cy="1.1" r=".36"/><circle cx="2.7" cy="1.1" r=".36"/><circle cx="3.9" cy="1.1" r=".36"/><circle cx="5.1" cy="1.1" r=".36"/><circle cx="6.3" cy="1.1" r=".36"/><circle cx="2.1" cy="2.2" r=".36"/><circle cx="3.3" cy="2.2" r=".36"/><circle cx="4.5" cy="2.2" r=".36"/><circle cx="5.7" cy="2.2" r=".36"/><circle cx="1.5" cy="3.3" r=".36"/><circle cx="2.7" cy="3.3" r=".36"/><circle cx="3.9" cy="3.3" r=".36"/><circle cx="5.1" cy="3.3" r=".36"/><circle cx="6.3" cy="3.3" r=".36"/><circle cx="2.1" cy="4.4" r=".36"/><circle cx="3.3" cy="4.4" r=".36"/><circle cx="4.5" cy="4.4" r=".36"/><circle cx="5.7" cy="4.4" r=".36"/></g>' +
  '<rect width="19" height="10" fill="none" stroke="rgba(20,30,60,.18)" stroke-width=".5"/></svg>';

export const UR_LANGS = [
  { id: 'ko', icon: '🇰🇷', label: '한국어', sub: '한국어 3D 방탈출' },
  { id: 'en', icon: US_FLAG_SVG, label: '영어', sub: '영어 3D 방탈출', svg: true },
  { id: 'ev', icon: '🎉', label: '행사·대회', sub: '무대·독도·실시간 퀴즈' },
];
export const UR_LANG_IDS = UR_LANGS.map((l) => l.id);

const MALMUN = 'https://henry88587113-tech.github.io/malmun-3d-town/';
const YOUNGGO = 'https://henry88587113-tech.github.io/younggo-3d-escape/';

export const UR_PLACES = {
  ko: [
    { id: 'ko-salon', icon: '💇', label: '미용실 3D 미로', desc: '예약·커트·샴푸·염색·계산 15문제', tag: '3D 방탈출', launchUrl: `${MALMUN}#/salon`, space: 'malmun', thumb: './assets/room-thumbs/ko-salon.webp' },
    { id: 'ko-restaurant', icon: '🍽️', label: '식당 3D', desc: '자리 안내·주문·식사·계산 15문제', tag: '3D 방탈출', launchUrl: `${MALMUN}#/restaurant`, space: 'malmun', thumb: './assets/room-thumbs/ko-restaurant.webp' },
    { id: 'ko-topik', icon: '🏛️', label: 'TOPIK 실전 시험장 3D', desc: 'TOPIK I·II 실전 15문제 — 예상 급수까지', tag: '3D 방탈출', launchUrl: `${MALMUN}#/topik`, space: 'malmun', thumb: './assets/room-thumbs/ko-topik.webp' },
    { id: 'ko-speak', icon: '🗣️', label: '한영 입트임', desc: '한국어·영어 말하기를 한 번에', tag: '3D 방탈출', launchUrl: `${MALMUN}#/speak`, space: 'malmun', thumb: './assets/room-thumbs/ko-speak.webp' },
  ],
  en: [
    { id: 'en-salon', icon: '💇', label: '영어 헤어샵 3D 미로', desc: '영어로 예약·상담·계산 — 헤어샵 방탈출', tag: '3D 방탈출', launchUrl: `${YOUNGGO}#/salon`, space: 'younggo', thumb: './assets/room-thumbs/en-salon.webp' },
    { id: 'en-restaurant', icon: '🍽️', label: '영어 레스토랑 3D', desc: '영어로 주문하고 계산 — 식당 방탈출', tag: '3D 방탈출', launchUrl: `${YOUNGGO}#/restaurant`, space: 'younggo', thumb: './assets/room-thumbs/en-restaurant.webp' },
    { id: 'en-speak', icon: '🗣️', label: '한영 입트임', desc: '영어 말하기를 한 번에', tag: '3D 방탈출', launchUrl: `${YOUNGGO}#/speak`, space: 'younggo', thumb: './assets/room-thumbs/en-speak.webp', thumbPos: '28% 50%' },
  ],
  ev: [
    { id: 'ev-stage', icon: '🎪', label: '독도 앞마당 메인 무대 광장', desc: '본선 5문항 — 꽃가루·조명 폭죽 피날레', tag: '3D 방탈출', launchUrl: '#/dokdo-global?view=stage', space: 'dokdo', thumb: './assets/room-thumbs/ev-stage.webp' },
    { id: 'ev-dokdo', icon: '🇰🇷', label: '독도는 한글땅', desc: '인천·제주·부산 3출발 & 남산타워 미로', tag: '3D 방탈출', launchUrl: '#/dokdo-global', space: 'dokdo', thumb: './assets/room-thumbs/ev-dokdo.webp' },
    { id: 'ev-quiz', icon: '⚡', label: '간편 실시간 퀴즈', desc: '이 방에서 바로 5문항 실시간 퀴즈 대결', tag: '실시간 퀴즈', launchUrl: '', space: 'dokdo', thumb: './assets/room-thumbs/ev-quiz.webp' },
  ],
};

export const UR_MODES = [
  { id: '1v1', icon: '🥊', label: '1:1 (2명)', sub: '1명 대 1명 정면 승부' },
  { id: '2v2', icon: '🤝', label: '2:2 (4명)', sub: '2명이 한 팀 · 4명 대결' },
  { id: '3v3', icon: '🛡️', label: '3:3 (6명)', sub: '3명이 한 팀 · 6명 대결' },
  { id: '30', icon: '🏟️', label: '단체전 (최대 30명)', sub: '최대 30명 한 무대 순위 경쟁' },
];
export const UR_MODE_IDS = UR_MODES.map((m) => m.id);

export function urPlacesFor(lang) { return UR_PLACES[lang] || UR_PLACES.ko; }
export function findUrLang(id) { return UR_LANGS.find((l) => l.id === id) || UR_LANGS[0]; }
export function findUrPlaceById(placeId) {
  if (!placeId) return null;
  for (const k of Object.keys(UR_PLACES)) {
    const p = UR_PLACES[k].find((x) => x.id === placeId);
    if (p) return { ...p, language: k };
  }
  return null;
}
export function findUrPlace(lang, placeId) {
  const list = urPlacesFor(lang);
  return list.find((p) => p.id === placeId) || findUrPlaceById(placeId) || list[0] || null;
}
export function findUrMode(id) { return UR_MODES.find((m) => m.id === id) || UR_MODES[0]; }

/** launchUrl 뒤에 ?room=XXXX&lang=..&mode=.. 를 깔끔하게 붙입니다.
 *  · 외부 3D 사이트(말문 월드 · 영고학원 3D) → 검색(query) 앞에 붙임: https://.../?room=1234&lang=ko&mode=1v1#/salon
 *  · 같은 사이트 해시 라우트(#/dokdo-global?view=stage) → 해시 안 query 에 붙임: #/dokdo-global?view=stage&room=..&lang=..&mode=..
 *  · 단일 플레이 모드는 쿼리가 없어도 그대로 동작합니다. */
export function launchUrlWithParams(url, { room, lang, mode } = {}) {
  if (!url) return '';
  const params = new URLSearchParams();
  if (room) params.set('room', String(room));
  if (lang) params.set('lang', String(lang));
  if (mode) params.set('mode', String(mode));
  if (!params.toString()) return url;
  if (url.startsWith('#')) {
    const raw = url.slice(1);
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const hp = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    params.forEach((v, k) => hp.set(k, v));
    return `#${path}?${hp.toString()}`;
  }
  try {
    const u = new URL(url, location.href);
    params.forEach((v, k) => u.searchParams.set(k, v));
    return u.toString();
  } catch (_) {
    return url;
  }
}

/** 방에 저장된 선택(또는 장소 id)으로 실제 입장 URL(쿼리 포함)을 만듭니다. 간편 퀴즈는 '' */
export function roomLaunchUrl(room) {
  if (!room) return '';
  const place = findUrPlaceById(room.placeId);
  const base = room.launchUrl || (place ? place.launchUrl : '');
  if (!base) return '';
  // 🌐 2026-12-26 gostop1: ?lang= 에는 방의 내용 언어가 아니라 '지금 허브에서 고른 UI 언어'를 넘긴다.
  //   (허브 한국어 → 말문 미용실·TOPIK 이 일본어로 바뀌던 뮤즈 P0 — 허브 언어가 그대로 이어지게)
  let uiLang = '';
  try { uiLang = getLang(); } catch (_) { uiLang = ''; }
  return launchUrlWithParams(base, { room: room.code, lang: uiLang || room.language || 'ko', mode: room.mode || '1v1' });
}
export function absUrl(u) {
  if (!u) return '';
  try { return new URL(u, location.href).href; } catch (_) { return u; }
}

/** 대기실·미리보기용 장소 배지 정보 */
export function placeMetaForRoom(room) {
  if (!room) return null;
  const place = findUrPlaceById(room.placeId);
  const label = room.placeLabel || (place ? place.label : '');
  if (!label) return null;
  return {
    id: room.placeId || (place ? place.id : ''),
    icon: place ? place.icon : '🎮',
    label,
    tag: place ? place.tag : '',
    language: room.language || (place ? place.language : ''),
    launchUrl: room.launchUrl || (place ? place.launchUrl : ''),
  };
}
