// PLAY ON 3D — 🎬 영상 · 가이드 모음 데이터 (별도 페이지 #/videos)
// · 새 영상은 이 배열에 1줄만 추가하면 #/videos 카드 그리드·재생 모달·메인 대표 썸네일이 자동 반영됩니다.
// · kind: 'youtube' → youtube.com/embed/{yt} 임베드 · 'mp4' → <video src> 직접 재생
// · 2026-12-20 rl8: 일반 사이트(영고·말문클릭) 전용 가이드 2편은 제거 → 월드 영상 2편만 유지
export const VIDEO_GUIDES = [
  {
    id: 'world-intro',
    kind: 'youtube',
    yt: 'ALmJpYo7YxU',
    title: '🌐 PLAY ON 3D 월드 전체 소개',
    dur: '1분 09초',
    desc: 'PLAY ON 3D가 무엇인지 1분 만에 — 3D 공간, 미니게임, 자동 퀴즈를 실제 화면으로 보여 줘요.',
    poster: './assets/videos/video-world-intro.jpg',
    source: 'YouTube',
  },
  {
    id: 'hangyeore-school',
    kind: 'youtube',
    yt: 'Y2szCbABntk',
    title: '🏫 한겨레중 3D 수업 가이드',
    dur: '1분 11초',
    desc: '한겨레중학교 기준 3D 수업 5단계 — 반·문제 준비부터 3D 교실 탐험, 16:9 중계, 관리자 리포트, QR 시작까지.',
    poster: './assets/videos/video-hangyeore-school.jpg',
    source: 'YouTube',
    hasTextGuide: true,
  },
];

export const VIDEO_BY_ID = Object.fromEntries(VIDEO_GUIDES.map((v) => [v.id, v]));

export function videoOpenUrl(v) {
  return v.kind === 'youtube' ? `https://youtu.be/${v.yt}` : v.src;
}

export function videoEmbedUrl(v) {
  return v.kind === 'youtube' ? `https://www.youtube.com/embed/${v.yt}?rel=0&playsinline=1&autoplay=1` : '';
}
