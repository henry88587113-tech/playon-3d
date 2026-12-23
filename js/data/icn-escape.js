// ✈️ 독도는 한글땅 1호 — 인천공항 터미널 실내 3D 방탈출 데이터
// 인천공항 출발 코스(A)의 첫 관문: 터미널 실내를 걸어 다니며 문 1~5를 열고,
// 문 5를 통과하면 '남산타워 실내관으로 이동!' 포털 → 기존 인천 출발 코스(남산타워 A1)로 이어집니다.
// · 문마다 한국 상식 문제 1문항(4지선다, 정답은 항상 1개!) — 틀려도 해설을 보고 바로 다시 도전!
// · 모든 문구는 한국어 원문을 키로 js/data/i18n-dict.js 7개국어 사전에서 번역합니다.

export const ICN_HALL = {
  minX: -10, maxX: 10, ceilY: 6.4,
  entryZ: 14.0,       // 입구(뒤쪽) 벽 — 카메라가 서는 여유 공간
  portalBackZ: -56.6, // 포털 방 뒤쪽 벽
  doorZ: [-6, -17, -28, -39, -50], // 문 1~5 위치 (z)
  doorHalfW: 2.7,     // 문 개구부 반폭 (개구부 5.4m)
  doorH: 4.1,         // 문 높이
};

// 구역 1~5 (문 1~5 바로 앞 구역)
export const ICN_ZONES = [
  { id: 'checkin', name: '체크인 카운터', en: 'CHECK-IN', accent: '#2f7df6' },
  { id: 'fids', name: '출발 안내 전광판', en: 'DEPARTURES', accent: '#12a4c9' },
  { id: 'security', name: '보안 검색대', en: 'SECURITY CHECK', accent: '#f0a020' },
  { id: 'dutyfree', name: '안내 데스크 · 면세점', en: 'INFORMATION · DUTY FREE', accent: '#7c5cff' },
  { id: 'gate', name: '탑승구 Gate 1025 · 독도행', en: 'GATE 1025 · TO DOKDO', accent: '#e8483c' },
];

// 문 1~5 한국 상식 문제 — 객관식 4지선다 · 정답은 딱 1개 (검증 완료)
export const ICN_DOORS = [
  {
    no: 1,
    zoneId: 'checkin',
    q: '인천공항에서 서울역까지 이어지는 공항철도의 영문 약자는 무엇일까요?',
    options: ['KTX', 'AREX', 'SRT', 'BRT'],
    answer: 1,
    explain: '정답은 AREX예요. AREX는 인천공항과 서울역을 잇는 공항철도의 영문 약자로, 공항에서 서울로 가장 빠르게 들어가는 길이에요.',
  },
  {
    no: 2,
    zoneId: 'fids',
    q: '대한민국의 국화는 무엇일까요?',
    options: ['무궁화', '진달래', '벚꽃', '개나리'],
    answer: 0,
    explain: "정답은 무궁화예요. 무궁화는 '끝없이 피고 진다'는 뜻을 가진 대한민국의 국화로, 나라를 상징하는 꽃이에요.",
  },
  {
    no: 3,
    zoneId: 'security',
    q: '한글을 만든 조선의 왕은 누구일까요?',
    options: ['태조 이성계', '정조', '세종대왕', '광개토대왕'],
    answer: 2,
    explain: '정답은 세종대왕이에요. 세종대왕은 백성이 쉽게 글을 읽을 수 있도록 훈민정음(한글)을 만들었어요. 한글이 반포된 날을 기념해 10월 9일은 한글날이에요.',
  },
  {
    no: 4,
    zoneId: 'dutyfree',
    q: '태극기 가운데 둥근 무늬(태극)에 쓰인 두 가지 색은 무엇일까요?',
    options: ['검정과 하양', '빨강과 파랑', '노랑과 초록', '보라와 주황'],
    answer: 1,
    explain: '정답은 빨강과 파랑이에요. 태극기 가운데 태극 무늬의 빨강(위)과 파랑(아래)은 하늘과 땅의 조화를, 네 모서리의 검은 괘는 사계절과 방위를 나타내요.',
  },
  {
    no: 5,
    zoneId: 'gate',
    q: '서울의 중심을 가로질러 흐르는 큰 강의 이름은 무엇일까요?',
    options: ['낙동강', '영산강', '금강', '한강'],
    answer: 3,
    explain: '정답은 한강이에요. 한강은 서울의 중심을 동에서 서로 흐르는 큰 강이에요. 강 북쪽에는 남산과 N서울타워가 자리하고 있지요.',
  },
];

export const ICN_DOOR_COUNT = ICN_DOORS.length;
