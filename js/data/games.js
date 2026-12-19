// PLAY ON 3D — 자동 연결 미니게임 5종 정의

export const GAMES = [
  {
    id: 'run100', name: '100m 달리기', emoji: '🏃', color: '#ff7a59',
    tagline: '결승선까지 전력 질주!',
    desc: '버튼을 빠르게 눌러 3명의 라이벌을 이기고 1등으로 골인!',
    howto: '달리기 버튼을 빠르게 누르면 더 빨라져요. 완주하면 문제가 나와요.',
    controls: 'PC: 스페이스 연타 / 모바일: 달리기 버튼 연타',
    booth: '트랙',
  },
  {
    id: 'hurdle', name: '장애물 달리기', emoji: '🚧', color: '#ffa62b',
    tagline: '허들을 점프로 넘고 문제를 통과!',
    desc: '다가오는 허들을 점프로 넘고, 허들마다 나오는 문제를 맞혀 통과해요.',
    howto: '점프 버튼을 누르면 허들을 뛰어넘어요. 허들 앞에서 문제가 나오면 맞혀서 통과!',
    controls: 'PC: 스페이스 점프 / 모바일: 점프 버튼',
    booth: '허들 코스',
  },
  {
    id: 'relay', name: '계주 달리기', emoji: '🏅', color: '#4f9dff',
    tagline: '바통을 이어 팀의 승리를!',
    desc: '1번 주자로 달려 팀원에게 바통을 넘기고 문제를 맞혀 우리 팀을 앞서게 해요.',
    howto: '달리기 버튼 연타로 달리고, 바통 구간에서 나오는 문제를 맞혀 바통을 전달!',
    controls: 'PC: 스페이스 연타 / 모바일: 달리기 버튼 연타',
    booth: '계주 트랙',
  },
  {
    id: 'gourd', name: '박 터뜨리기', emoji: '🎈', color: '#ff5fa2',
    tagline: '공을 던져 박을 터뜨려요!',
    desc: '공을 던져 박을 맞히고, 박이 터지면 문제가 나와요. 2개를 터뜨리면 성공!',
    howto: '박을 누르거나 공 던지기 버튼을 누르면 공이 날아가요. 박이 터지면 문제가 나와요.',
    controls: 'PC: 박 클릭 또는 공 버튼 / 모바일: 탭 또는 공 버튼',
    booth: '박 터뜨리기 부스',
  },
  {
    id: 'escape', name: '방탈출', emoji: '🗝️', color: '#7c5cff',
    tagline: '열쇠를 찾아 문제를 풀고 탈출!',
    desc: '방 안의 반짝이는 열쇠 3개를 찾아 문제를 맞히면 문이 열려요.',
    howto: '이동해서 빛나는 열쇠에 다가가면 문제가 나와요. 3개를 모두 얻고 문으로 나가면 탈출!',
    controls: 'WASD/방향키 또는 조이스틱 이동, 문 앞에서 탈출',
    booth: '비밀의 문',
  },
];

// 여행 코스(독도 글로벌 체험관) 전용 게임 — 방 만들기 목록(5종)에는 넣지 않고, 이름 표시·통계용으로만 사용
export const EXTRA_GAMES = [
  { id: 'climb', name: '계단·산 오르기', emoji: '🪜', color: '#39b3ff', tagline: '계단을 빠르게 올라 정상까지!', desc: '버튼을 연타하고 점프하며 계단을 올라 정상에 도착하면 문제가 나와요.', controls: 'PC: 스페이스·↑·→ / 모바일: 올라가기 버튼 연타', booth: '계단' },
];

export const GAME_MAP = Object.fromEntries([...GAMES, ...EXTRA_GAMES].map((g) => [g.id, g]));
