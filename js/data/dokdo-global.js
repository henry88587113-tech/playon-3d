// PLAY ON 3D — 독도는 한글땅 (의왕시 × 의왕시 독도사랑회) 데이터
// "당신은 어디서 출발하시겠습니까?" 3개 출발지(인천공항 · 제주도 · 부산) → 3개 구간(이동 수단 → 관광지 → 미니게임 + 한국 상식 3문제) → 울릉도 → 독도 최종 행사장.
// 모든 미션은 공통 미니게임 엔진 + 공통 퀴즈 엔진을 사용합니다.

export const DOKDO_ROOM_CODE = 'DOKDOG';

// 구간(미션) 공통 필드
//  transport: 현재 이동 수단 문구 · place: 관광지 이름 · gameName: 여행 코스에서 부르는 게임 이름 · theme: 3D 테마 · quizPlace: 출제 문제 지역 태그
export const DOKDO_COURSES = [
  {
    id: 'A', name: '인천공항 출발', short: '인천공항', emoji: '✈️', color: '#4f7cff',
    desc: '전철 타고 남산타워 → 서울역·경복궁 광화문 → 울릉도 항구 → 독도 행사장!',
    tagline: '인천공항에서 출발하는 서울·울릉도·독도 코스',
    stops: [
      { id: 'icn', name: '인천공항', emoji: '✈️' },
      { id: 'namsan', name: '남산타워', emoji: '🗼' },
      { id: 'gyeongbok', name: '경복궁 광화문', emoji: '🏯' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      {
        id: 'A1', gameId: 'climb', theme: 'namsan', emoji: '🗼',
        transport: '🚇 전철 타고', place: '서울 남산타워', stop: '서울 남산타워',
        gameName: '남산 계단 빨리 올라가기', title: '남산 계단 빨리 올라가기',
        desc: '전철을 타고 서울 남산타워에 도착! N서울타워까지 계단을 빠르게 올라가 정상에 도착하면 한국 상식 3문제가 나와요.',
        quizPlace: 'namsan', accent: '#4f7cff',
      },
      {
        id: 'A2', gameId: 'escape', theme: 'palace', emoji: '🏯',
        transport: '🚄 서울역 → 경복궁 광화문', place: '경복궁 광화문', stop: '경복궁 광화문',
        gameName: '광화문 문화 탐험', title: '광화문 문화 탐험 (문화유산 방탈출 미션)',
        desc: '광화문과 경복궁 곳곳에 숨은 문화유산 열쇠 3개를 찾아 미션을 풀어요. 완료하면 한국 문화·상식 3문제!',
        quizPlace: 'gyeongbok', accent: '#d98b2b',
      },
      {
        id: 'A3', gameId: 'gourd', theme: 'ulleung', emoji: '🏝️',
        transport: '🚢 울릉도 항구', place: '울릉도', stop: '울릉도 항구',
        gameName: '울릉도 보물 박 터뜨리기', title: '울릉도 보물 박 터뜨리기',
        desc: '울릉도 항구 축제! 보물 박을 터뜨리면 독도로 가는 배가 출발해요. 완료하면 한국 상식 3문제가 나와요.',
        quizPlace: 'ulleung', accent: '#ff5fa2',
      },
    ],
  },
  {
    id: 'B', name: '제주도 출발', short: '제주도', emoji: '🍊', color: '#ff8a3c',
    desc: '제주 성산일출봉 → 제주 올레길·해변 → 울릉도 항구 → 독도 행사장!',
    tagline: '제주도에서 출발하는 성산일출봉·올레길·울릉도·독도 코스',
    stops: [
      { id: 'jeju', name: '제주도', emoji: '🍊' },
      { id: 'seongsan', name: '성산일출봉', emoji: '🌅' },
      { id: 'olle', name: '올레길·해변', emoji: '🌊' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      {
        id: 'B1', gameId: 'climb', theme: 'seongsan', emoji: '🌅',
        transport: '🚌 올레길 버스 타고', place: '제주 성산일출봉', stop: '성산일출봉',
        gameName: '성산일출봉 오르기', title: '성산일출봉 오르기',
        desc: '바다 위로 솟은 성산일출봉! 계단을 빠르게 올라 분화구 정상에 도착하면 한국 상식 3문제가 나와요.',
        quizPlace: 'jeju', accent: '#ff8a3c',
      },
      {
        id: 'B2', gameId: 'hurdle', theme: 'olle', emoji: '🌊',
        transport: '👟 올레길 따라', place: '제주 올레길·해변', stop: '제주 올레길·해변',
        gameName: '올레길 장애물 달리기', title: '올레길 장애물 달리기',
        desc: '제주 바다를 따라 이어진 올레길! 장애물을 점프로 넘고 문제를 맞혀 통과해요.',
        quizPlace: 'jeju', accent: '#ffa62b',
      },
      {
        id: 'B3', gameId: 'gourd', theme: 'ulleung', emoji: '🏝️',
        transport: '🚢 울릉도 항구', place: '울릉도', stop: '울릉도 항구',
        gameName: '울릉도 박 터뜨리기', title: '울릉도 박 터뜨리기',
        desc: '울릉도 항구 축제에서 박을 터뜨리고 독도로 출발! 완료하면 한국 상식 3문제가 나와요.',
        quizPlace: 'ulleung', accent: '#ff5fa2',
      },
    ],
  },
  {
    id: 'C', name: '부산 출발', short: '부산', emoji: '🌊', color: '#1fb573',
    desc: '부산 해운대 해수욕장 → 감천문화마을 → 울릉도 항구 → 독도 행사장!',
    tagline: '부산에서 출발하는 해운대·감천문화마을·울릉도·독도 코스',
    stops: [
      { id: 'busan', name: '부산', emoji: '🌊' },
      { id: 'haeundae', name: '해운대 해수욕장', emoji: '🏖️' },
      { id: 'gamcheon', name: '감천문화마을', emoji: '🏘️' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      {
        id: 'C1', gameId: 'run100', theme: 'haeundae', emoji: '🏖️',
        transport: '🚇 해운대행 전철 타고', place: '부산 해운대 해수욕장', stop: '해운대 해수욕장',
        gameName: '해운대 모래사장 달리기', title: '해운대 모래사장 달리기',
        desc: '해운대 모래사장을 가로질러 전력 질주! 결승선을 통과하면 한국 상식 3문제가 나와요.',
        quizPlace: 'busan', accent: '#ff7a59',
      },
      {
        id: 'C2', gameId: 'escape', theme: 'gamcheon', emoji: '🏘️',
        transport: '🚌 마을버스 타고', place: '부산 감천문화마을', stop: '감천문화마을',
        gameName: '감천 골목 방탈출', title: '감천 골목 방탈출',
        desc: '알록달록한 감천문화마을 골목에 숨은 열쇠 3개를 찾아 탈출! 완료하면 한국 문화·상식 3문제!',
        quizPlace: 'busan', accent: '#7c5cff',
      },
      {
        id: 'C3', gameId: 'relay', theme: 'ulleung', emoji: '🏝️',
        transport: '🚢 울릉도 항구', place: '울릉도', stop: '울릉도 항구',
        gameName: '울릉도 계주 달리기', title: '울릉도 계주 달리기',
        desc: '울릉도 항구에서 바통을 이어 달려요! 완료하면 한국 상식 3문제가 나오고, 이제 독도 행사장으로!',
        quizPlace: 'ulleung', accent: '#4f9dff',
      },
    ],
  },
];

export const COURSE_MAP = Object.fromEntries(DOKDO_COURSES.map((c) => [c.id, c]));

export const COUNTRIES = [
  { code: 'KR', name: '대한민국', flag: '🇰🇷' },
  { code: 'US', name: '미국', flag: '🇺🇸' },
  { code: 'JP', name: '일본', flag: '🇯🇵' },
  { code: 'CN', name: '중국', flag: '🇨🇳' },
  { code: 'VN', name: '베트남', flag: '🇻🇳' },
  { code: 'PH', name: '필리핀', flag: '🇵🇭' },
  { code: 'TH', name: '태국', flag: '🇹🇭' },
  { code: 'ID', name: '인도네시아', flag: '🇮🇩' },
  { code: 'UZ', name: '우즈베키스탄', flag: '🇺🇿' },
  { code: 'MN', name: '몽골', flag: '🇲🇳' },
  { code: 'TN', name: '튀니지', flag: '🇹🇳' },
  { code: 'FR', name: '프랑스', flag: '🇫🇷' },
  { code: 'DE', name: '독일', flag: '🇩🇪' },
  { code: 'BR', name: '브라질', flag: '🇧🇷' },
  { code: 'ETC', name: '기타', flag: '🌍' },
];

export const DOKDO_FACTS = [
  { icon: '📍', title: '위치', text: '동해 한가운데, 울릉도에서 동쪽으로 약 87.4km 떨어진 대한민국 영토입니다.' },
  { icon: '🏝️', title: '섬 구성', text: '동도와 서도, 그리고 주변의 작은 바위섬들(독도)로 이루어져 있습니다.' },
  { icon: '📏', title: '면적', text: '총면적 약 0.187km²로 작지만, 영해와 EEZ를 넓혀 주는 소중한 섬입니다.' },
  { icon: '🌿', title: '자연', text: '천연기념물 서식지로 괭이갈매기, 독도박달나무 등이 살아가는 생태계의 보고입니다.' },
  { icon: '🛡️', title: '수호', text: '독도경비대, 등대지기, 어민들이 매일 독도를 지키고 있습니다.' },
  { icon: '🤝', title: '의왕시 독도사랑회', text: '의왕시와 독도사랑회가 함께 독도의 가치를 알리고 독도는 한글땅 체험관을 운영합니다.' },
];

// 라이선스 / 출처 안내
export const LICENSE_INFO = [
  { name: 'Three.js (MIT License)', use: '웹 3D 렌더링 엔진', source: 'threejs.org · MIT License (상업적 이용 가능)' },
  { name: 'PLAY ON 3D 자체 제작 로우폴리 3D 지형·건물·캐릭터', use: '인천공항·남산·경복궁·제주·해운대·울릉도·독도 행사장 3D 공간', source: 'PLAY ON 3D 자체 제작 (외부 모델 0개 · 절차적 생성)' },
  { name: 'SheetJS Community Edition', use: 'CSV / 엑셀(.xlsx) 문제 업로드 · 학습 결과 다운로드', source: 'sheetjs.com · Apache-2.0 License' },
  { name: 'qrcode-generator', use: '초대 링크 QR코드 생성', source: 'MIT License' },
  { name: '이모지 (기기 내장 폰트)', use: '공간·게임 아이콘', source: '운영체제 기본 이모지 폰트' },
  { name: '태극기 도형', use: '국기 아이콘·간판·인증서', source: '대한민국 정부 고시 태극기 제작 규격 (절차적 SVG·Canvas)' },
  { name: '서울 광화문 · 북악산 배경 사진 (assets/seoul-backdrop.jpg)', use: '경복궁 광화문 · 서울역 3D 배경', source: 'Wikimedia Commons "Gwanghwamun December 2023.jpg" by Huntsmanleader · CC0 1.0 (상업적 이용 가능)' },
  { name: '광화문 기와 · 단청 · 처마 · 궁장 사진 텍스처 (assets/gate-*.jpg)', use: '서울역 · 광화문 방탈출 장식', source: 'Wikimedia Commons "Gwanghwamun Close Up of Roof and Title.jpg" by Huntsmanleader · CC0 1.0' },
  { name: '하늘 구름 사진 (assets/cloud-sky.jpg)', use: '3D 하늘 구름 배경', source: 'Wikimedia Commons "Kwanghwamun.JPG" by Pulgasari · Public Domain' },
  { name: '3D 관광지 상징물 (인천공항 아치 터미널 · 비행기 · 공항철도 · 남산타워 · 벚꽃/케이블카 · 성산일출봉 · 돌하르방 · 유채꽃 · 풍력발전기 · 광안대교 · 감천문화마을 · 울릉도 · 독도 등대/태극기/파도 셰이더)', use: '관광지 실사급 생동감 업그레이드', source: 'PLAY ON 3D 자체 제작 (절차적 3D 모델 · 셰이더 · 캔버스 텍스처)' },
  { name: '의왕시 · 의왕시 독도사랑회 로고', use: '대여 공간 로고 자리', source: '원본 로고는 승인본 수령 후 교체 예정 (현재는 플레이스홀더)' },
];
