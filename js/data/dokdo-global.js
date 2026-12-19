// PLAY ON 3D — 독도 글로벌 체험관 (의왕시 × 의왕시 독도사랑회) 데이터
// 3개 출발 코스 → 울릉도 → 독도 최종 행사장. 모든 미션은 공통 미니게임 엔진 + 공통 퀴즈 엔진을 사용합니다.

export const DOKDO_ROOM_CODE = 'DOKDOG';

export const DOKDO_COURSES = [
  {
    id: 'A', name: 'A코스 · 인천공항 출발', short: '인천공항', emoji: '✈️', color: '#4f7cff',
    desc: '인천국제공항에서 출발해 광화문을 지나 동해 바다 울릉도, 그리고 독도 행사장으로!',
    stops: [
      { id: 'icn', name: '인천국제공항', emoji: '✈️' },
      { id: 'gwanghwamun', name: '광화문 광장', emoji: '🏯' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      { id: 'A1', gameId: 'run100', title: '인천공항 활주로 100m 달리기', stop: '인천국제공항', emoji: '🏃', desc: '출국 게이트까지 전력 질주! 완주하면 문제 3개가 나와요.' },
      { id: 'A2', gameId: 'hurdle', title: '광화문 광장 장애물 달리기', stop: '광화문 광장', emoji: '🚧', desc: '허들을 점프로 넘고 문제를 맞혀 통과해요.' },
      { id: 'A3', gameId: 'gourd', title: '울릉도 박 터뜨리기', stop: '울릉도', emoji: '🎈', desc: '박을 2개 터뜨리면 독도로 가는 배가 출발해요!' },
    ],
  },
  {
    id: 'B', name: 'B코스 · 제주도 출발', short: '제주도', emoji: '🏝️', color: '#ff8a3c',
    desc: '제주도 성산일출봉과 바다를 지나 울릉도, 독도 행사장으로 출발!',
    stops: [
      { id: 'jeju', name: '제주국제공항', emoji: '🛫' },
      { id: 'seongsan', name: '성산일출봉', emoji: '🌅' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      { id: 'B1', gameId: 'relay', title: '성산일출봉 계주 달리기', stop: '성산일출봉', emoji: '🏅', desc: '바통을 이어 팀의 승리를 만들어요!' },
      { id: 'B2', gameId: 'gourd', title: '제주 바다 박 터뜨리기', stop: '제주 바다', emoji: '🎈', desc: '파도에 흔들리는 박을 터뜨려요!' },
      { id: 'B3', gameId: 'hurdle', title: '울릉도 오르막 장애물 달리기', stop: '울릉도', emoji: '🚧', desc: '허들을 넘고 문제를 맞혀 독도로 향해요!' },
    ],
  },
  {
    id: 'C', name: 'C코스 · 부산 출발', short: '부산', emoji: '🌊', color: '#1fb573',
    desc: '부산역과 해운대 항구에서 출발해 울릉도를 거쳐 독도 행사장으로!',
    stops: [
      { id: 'busan', name: '부산역', emoji: '🚉' },
      { id: 'haeundae', name: '해운대', emoji: '🏖️' },
      { id: 'ulleung', name: '울릉도', emoji: '🏝️' },
      { id: 'dokdo', name: '독도 행사장', emoji: '🇰🇷' },
    ],
    missions: [
      { id: 'C1', gameId: 'run100', title: '부산역 100m 달리기', stop: '부산역', emoji: '🏃', desc: '해운대행 기차를 놓치지 마세요! 전력 질주!' },
      { id: 'C2', gameId: 'relay', title: '해운대 계주 달리기', stop: '해운대', emoji: '🏅', desc: '모래사장을 가로질러 바통을 이어요!' },
      { id: 'C3', gameId: 'escape', title: '울릉도 비밀 창고 방탈출', stop: '울릉도', emoji: '🗝️', desc: '열쇠 3개를 찾아 문제를 풀고 독도로 가는 배를 타요!' },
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
  { icon: '🤝', title: '의왕시 독도사랑회', text: '의왕시와 독도사랑회가 함께 독도의 가치를 알리고 글로벌 체험관을 운영합니다.' },
];

// 라이선스 / 출처 안내
export const LICENSE_INFO = [
  { name: 'Three.js (MIT License)', use: '웹 3D 렌더링 엔진', source: 'threejs.org · MIT License (상업적 이용 가능)' },
  { name: 'PLAY ON 3D 자체 제작 로우폴리 3D 지형·건물·캐릭터', use: '인천공항·광화문·제주·해운대·울릉도·독도 행사장 3D 공간', source: 'PLAY ON 3D 자체 제작 (외부 모델 0개 · 절차적 생성)' },
  { name: 'SheetJS Community Edition', use: 'CSV / 엑셀(.xlsx) 문제 업로드 · 학습 결과 다운로드', source: 'sheetjs.com · Apache-2.0 License' },
  { name: 'qrcode-generator', use: '초대 링크 QR코드 생성', source: 'MIT License' },
  { name: '이모지 (기기 내장 폰트)', use: '공간·게임 아이콘', source: '운영체제 기본 이모지 폰트' },
  { name: '의왕시 · 의왕시 독도사랑회 로고', use: '대여 공간 로고 자리', source: '원본 로고는 승인본 수령 후 교체 예정 (현재는 플레이스홀더)' },
];
