// PLAY ON 3D — 3D 공간 템플릿 정의 (1차: 5종 + 독도 행사 맵 샘플)

export const SPACES = [
  {
    id: 'school', name: '학교', emoji: '🏫', tagline: '운동장에서 달리고 교실에서 탈출!',
    desc: '트랙·운동장·교실이 있는 우리 학교. 달리기 3종과 방탈출이 잘 어울려요.',
    recommended: ['run100', 'hurdle', 'relay', 'gourd', 'escape'],
    sky: ['#4fb8ff', '#cfeeff'], ground: '#8fd96b', accent: '#ff8a5b',
  },
  {
    id: 'park', name: '놀이공원', emoji: '🎡', tagline: '회전목마와 관람차가 반겨요',
    desc: '신나는 놀이공원 광장. 어디에나 게임 부스가 자동으로 설치돼요.',
    recommended: ['run100', 'gourd', 'escape', 'relay'],
    sky: ['#6ec6ff', '#ffe6f2'], ground: '#ffe08a', accent: '#ff5fa2',
  },
  {
    id: 'beach', name: '바닷가', emoji: '🏖️', tagline: '출렁이는 동해 바다와 모래사장',
    desc: '파도가 반짝이는 바닷가. 박 터뜨리기와 달리기가 시원해요.',
    recommended: ['gourd', 'hurdle', 'run100'],
    sky: ['#42b7ff', '#e6f9ff'], ground: '#ffe9b8', accent: '#25b6d8',
  },
  {
    id: 'kitchen', name: '부엌', emoji: '🍳', tagline: '냄비가 보글보글 신나는 주방',
    desc: '큰 식탁과 냄비, 냉장고가 있는 부엌. 방탈출과 박 터뜨리기가 찰떡이에요.',
    recommended: ['escape', 'gourd'],
    sky: ['#ffd98a', '#fff6e0'], ground: '#e9b27c', accent: '#ff7a59',
  },
  {
    id: 'office', name: '회사', emoji: '🏢', tagline: '책상과 모니터가 가지런한 사무실',
    desc: '회의실과 사무 책상이 있는 회사. 방탈출과 달리기가 잘 어울려요.',
    recommended: ['escape', 'relay', 'run100'],
    sky: ['#7fb8ff', '#e8f1ff'], ground: '#b8c6dd', accent: '#4f7cff',
  },
  {
    id: 'dokdo', name: '독도 행사 맵', emoji: '🇰🇷', tagline: '동해 바다 위 독도에서 여는 특별한 행사',
    desc: '독도 독도박사 퀴즈와 달리기·박 터뜨리기 부스가 있는 대표 추천 샘플 공간.',
    recommended: ['run100', 'gourd'],
    sky: ['#39a9ff', '#e3f6ff'], ground: '#cfe9ff', accent: '#e8483c',
    sample: true,
  },
];

export const SPACE_MAP = Object.fromEntries(SPACES.map((s) => [s.id, s]));

// 공간별 게임 부스 자동 설치 위치 (월드 좌표)
export const BOOTH_SLOTS = [
  { x: -7.5, z: -6.5, ry: 0.6 },
  { x: 7.5, z: -6.5, ry: -0.6 },
  { x: -8.5, z: 5.5, ry: -0.9 },
  { x: 8.5, z: 5.5, ry: 0.9 },
  { x: 0, z: 9.5, ry: 3.14 },
];
