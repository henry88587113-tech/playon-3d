// PLAY ON 3D — 🎬 영상 · 가이드 모음 데이터 (별도 페이지 #/videos)
// · 새 영상은 이 배열에 1줄만 추가하면 #/videos 2×2 카드 그리드·재생 모달·메인 대표 썸네일이 자동 반영됩니다.
// · kind: 'youtube' → youtube.com/embed/{yt} 임베드 · 'mp4' → <video src> 직접 재생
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
  {
    id: 'younggo-guide',
    kind: 'mp4',
    lang: 'KO',
    src: 'https://henry88587113-tech.github.io/speak-young-go/videos/younggo-game-guide-ko.mp4',
    title: '🎓 영고 게임 사용 가이드',
    dur: '1분 15초',
    desc: '영고(YoungGo) 게임 사용 가이드 (한국어) — 게임 고르기부터 오답노트, AI 아바타, QR 시작까지 5단계를 그대로 따라 해요.',
    poster: './assets/videos/video-younggo-guide-ko.jpg',
    source: 'KO · MP4',
  },
  {
    id: 'malmun-guide',
    kind: 'mp4',
    lang: 'EN',
    src: 'https://henry88587113-tech.github.io/korean-click-flow/videos/malmun-game-guide-en.mp4',
    title: '💬 말문클릭 게임 사용 가이드',
    dur: '1분 07초',
    desc: '말문클릭(MalmunClick) 게임 사용 가이드 (영어) — 언어 선택부터 미로 방탈출, 오답노트, AI 선생님, 3D 카페까지 초등학생도 그대로 따라 해요.',
    poster: './assets/videos/video-malmun-guide-en.jpg',
    source: 'EN · MP4',
  },
];

export const VIDEO_BY_ID = Object.fromEntries(VIDEO_GUIDES.map((v) => [v.id, v]));

export function videoOpenUrl(v) {
  return v.kind === 'youtube' ? `https://youtu.be/${v.yt}` : v.src;
}

export function videoEmbedUrl(v) {
  return v.kind === 'youtube' ? `https://www.youtube.com/embed/${v.yt}?rel=0&playsinline=1&autoplay=1` : '';
}
