// PLAY ON 3D — 키워드 리뷰 저장소 (localStorage · 로그인 없이 3초 리뷰)
// · 예시(샘플) 후기(SAMPLE_REVIEWS, demo:true)와 이용자가 직접 남긴 실제 리뷰를 합쳐서 보여 줍니다.
// · 이용자가 남긴 리뷰는 이 브라우저(localStorage)에만 저장됩니다.
import { SAMPLE_REVIEWS } from '../data/reviews.js?v=20261223-admin-broadcast1';

const LS_KEY = 'playon3d_reviews_v1';

function readLs() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr.filter((r) => r && typeof r === 'object' && r.id && r.venue && Array.isArray(r.kws));
  } catch (_) { return []; }
}

export function getUserReviews() {
  return readLs();
}

export function addUserReview({ venue, nick, text, kws }) {
  const now = Date.now();
  const review = {
    id: 'u-' + now.toString(36) + Math.random().toString(36).slice(2, 6),
    venue: String(venue || 'dokdo'),
    nick: String(nick || '').trim().slice(0, 16) || '방문자',
    avatar: '🙂',
    date: fmtShortDate(now),
    role: '방문자',
    text: String(text || '').trim().slice(0, 120),
    kws: Array.isArray(kws) ? kws.slice(0, 5) : [],
    createdAt: now,
    demo: false,
  };
  const list = readLs();
  list.unshift(review);
  try { localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 200))); } catch (_) {}
  return review;
}

export function getAllReviews() {
  return [...readLs(), ...SAMPLE_REVIEWS];
}

export function fmtShortDate(ts) {
  const d = new Date(ts);
  return String(d.getFullYear()).slice(-2) + '.' + (d.getMonth() + 1) + '.' + d.getDate();
}
