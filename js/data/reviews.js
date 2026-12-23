// PLAY ON 3D — 키워드 리뷰(네이버 플레이스 스타일) 데이터
// · 대여 공간별 탭 + 5대 키워드 막대그래프 + 예시(샘플) 후기
// · SAMPLE_REVIEWS 는 화면 구성을 보여 드리기 위한 "예시(샘플) 후기"이며 실제 이용자 후기가 아닙니다. (demo: true)
// · 이용자가 [3초 리뷰 남기기]로 남긴 실제 리뷰는 js/core/reviews.js 에서 localStorage에 저장됩니다.

export const REVIEW_VENUES = [
  { id: 'all', emoji: '💬', label: '전체' },
  { id: 'dokdo', emoji: '🇰🇷', label: '독도는 한글땅' },
  { id: 'malmun', emoji: '☕', label: '말문클릭 카페' },
  { id: 'younggo', emoji: '🎓', label: '영고학원' },
  { id: 'hangyeore', emoji: '🏫', label: '한겨레중' },
  { id: 'uiwang', emoji: '🎪', label: '의왕수련관' },
];

export const REVIEW_KEYWORDS = [
  { id: 'fun', emoji: '🎮', text: '게임하면서 공부하니 재미있어요' },
  { id: 'easy', emoji: '😊', text: '초보자도 쉽게 따라갈 수 있어요' },
  { id: 'speak', emoji: '🗣️', text: '말하기·듣기 연습에 도움돼요' },
  { id: 'mood', emoji: '🎉', text: '수업·행사 분위기가 확 살아요' },
  { id: 'stats', emoji: '📊', text: '선생님 문제 올리기·통계가 편해요' },
];

export const SAMPLE_REVIEWS = [
  // ---- 독도는 한글땅 (7) ----
  { id: 's-dokdo-1', venue: 'dokdo', nick: '의왕맘', avatar: '👩', date: '25.12.12', role: '학부모', text: '아이가 독도 문제를 골든벨처럼 풀어서 끝까지 집중했어요.', kws: ['fun', 'mood'], demo: true },
  { id: 's-dokdo-2', venue: 'dokdo', nick: '해오름초 김선생', avatar: '👩‍🏫', date: '25.12.11', role: '초등 교사', text: '설치 없이 링크만 보내면 돼서 행사 준비가 5분 만에 끝났어요.', kws: ['easy', 'stats', 'mood'], demo: true },
  { id: 's-dokdo-3', venue: 'dokdo', nick: '독도지킴이', avatar: '🧑‍🎓', date: '25.12.10', role: '중학생', text: '인천공항 코스에서 울릉도 거쳐 독도까지 가는 게 진짜 여행 같아요.', kws: ['fun', 'easy'], demo: true },
  { id: 's-dokdo-4', venue: 'dokdo', nick: '수련관 박쌤', avatar: '🧑‍🏫', date: '25.12.09', role: '행사 진행자', text: '단체로 들어와도 화면이 끊기지 않고 분위기가 확 살아났어요.', kws: ['mood', 'easy'], demo: true },
  { id: 's-dokdo-5', venue: 'dokdo', nick: '3학년 담임', avatar: '👩‍🏫', date: '25.12.08', role: '초등 교사', text: '미리 만든 문제를 올리니 게임 끝날 때마다 퀴즈가 자동으로 나와요.', kws: ['stats', 'fun'], demo: true },
  { id: 's-dokdo-6', venue: 'dokdo', nick: '주말나들이', avatar: '👨‍👩‍👧', date: '25.12.07', role: '학부모', text: '아이랑 같이 독도 상식을 다시 배우는 시간이 됐어요.', kws: ['fun', 'easy'], demo: true },
  { id: 's-dokdo-7', venue: 'dokdo', nick: '의왕 청년', avatar: '🧑', date: '25.12.06', role: '대학생', text: '인증서까지 받으니 행사에 온 기분이 제대로 났어요.', kws: ['mood', 'fun'], demo: true },

  // ---- 말문클릭 카페 (7) ----
  { id: 's-malmun-1', venue: 'malmun', nick: '한국어쌤 리나', avatar: '👩‍🏫', date: '25.12.12', role: '한국어 교사', text: '카페 메뉴를 읽고 주문하는 상황이라 외국인 학생들이 바로 말을 걸어요.', kws: ['speak', 'fun'], demo: true },
  { id: 's-malmun-2', venue: 'malmun', nick: '하노이 민', avatar: '🧑‍🎓', date: '25.12.11', role: '한국어 학습자', text: '한국어로 말하면 아바타가 대답해 줘서 부담이 없어요.', kws: ['speak', 'easy'], demo: true },
  { id: 's-malmun-3', venue: 'malmun', nick: '말문 트이다', avatar: '🧑', date: '25.12.10', role: '한국어 교사', text: '단어를 몰라도 그림을 보고 말하면 돼서 초보자도 쉽게 따라와요.', kws: ['speak', 'easy'], demo: true },
  { id: 's-malmun-4', venue: 'malmun', nick: '호치민 투안', avatar: '👨', date: '25.12.09', role: '한국어 학습자', text: '카페 탈출 게임이라 지루할 틈이 없어요. 계속 말하게 돼요.', kws: ['fun', 'speak'], demo: true },
  { id: 's-malmun-5', venue: 'malmun', nick: '국제교육원 담당', avatar: '👩‍💼', date: '25.12.08', role: '기관 담당자', text: '수업에 바로 쓸 수 있어서 반 분위기가 확 살아요.', kws: ['mood', 'easy'], demo: true },
  { id: 's-malmun-6', venue: 'malmun', nick: '외국인 친구', avatar: '🧑‍🎓', date: '25.12.07', role: '한국어 학습자', text: '주문하기 표현을 게임으로 익히니 실제 카페에서도 써먹었어요.', kws: ['speak', 'fun'], demo: true },
  { id: 's-malmun-7', venue: 'malmun', nick: '목요일반', avatar: '👩', date: '25.12.06', role: '한국어 교사', text: '학생들이 먼저 한 번 더 하자고 할 정도로 반응이 좋았어요.', kws: ['fun', 'mood'], demo: true },

  // ---- 영고학원 (7) ----
  { id: 's-younggo-1', venue: 'younggo', nick: '영고 원장님', avatar: '🧑‍💼', date: '25.12.13', role: '학원 원장', text: '상담 자리에서 바로 보여 주니 학부모 반응이 확 달라요.', kws: ['mood', 'easy'], demo: true },
  { id: 's-younggo-2', venue: 'younggo', nick: '중2 서연', avatar: '👧', date: '25.12.12', role: '학원생', text: '영어로 말해야 문이 열려서 계속 소리 내어 말하게 돼요.', kws: ['speak', 'fun'], demo: true },
  { id: 's-younggo-3', venue: 'younggo', nick: '강남 영어쌤', avatar: '👩‍🏫', date: '25.12.11', role: '영어 교사', text: '학생들이 단어만 외우지 않고 듣고 말하는 연습을 자연스럽게 해요.', kws: ['speak', 'easy'], demo: true },
  { id: 's-younggo-4', venue: 'younggo', nick: '중1 준호', avatar: '👦', date: '25.12.10', role: '학원생', text: '10개 미션을 깨는 게 게임 같아서 시간 가는 줄 몰라요.', kws: ['fun', 'speak'], demo: true },
  { id: 's-younggo-5', venue: 'younggo', nick: '학부모 상담', avatar: '👩', date: '25.12.09', role: '학부모', text: '우리 학원 이름과 공간으로 보여 줄 수 있어 상담에 바로 써먹었어요.', kws: ['mood', 'easy'], demo: true },
  { id: 's-younggo-6', venue: 'younggo', nick: '고1 민서', avatar: '👩‍🎓', date: '25.12.08', role: '학원생', text: '영어 듣기 연습에 도움이 돼요. 스탬프 모으는 재미도 있어요.', kws: ['speak', 'fun'], demo: true },
  { id: 's-younggo-7', venue: 'younggo', nick: '영어학원 실장', avatar: '🧑‍🏫', date: '25.12.07', role: '학원 원장', text: '필요한 문제를 올리면 바로 게임 안에 들어가서 준비가 편해요.', kws: ['stats', 'easy'], demo: true },

  // ---- 한겨레중 (6) ----
  { id: 's-hangyeore-1', venue: 'hangyeore', nick: '한겨레 1학년', avatar: '🧑‍🎓', date: '25.12.12', role: '중학생', text: '1층부터 3층까지 교실을 돌아다니면서 탈출하니 체육시간 같아요.', kws: ['fun', 'mood'], demo: true },
  { id: 's-hangyeore-2', venue: 'hangyeore', nick: '담임 이쌤', avatar: '👩‍🏫', date: '25.12.11', role: '중학교 교사', text: '반별로 방이 따로 있어서 우리 반만의 문제로 반탈출을 진행했어요.', kws: ['stats', 'easy'], demo: true },
  { id: 's-hangyeore-3', venue: 'hangyeore', nick: '2학년 도윤', avatar: '👦', date: '25.12.10', role: '중학생', text: '복도와 계단까지 3D라서 진짜 학교에 있는 느낌이에요.', kws: ['fun'], demo: true },
  { id: 's-hangyeore-4', venue: 'hangyeore', nick: '교무실 담당', avatar: '🧑‍💼', date: '25.12.09', role: '기관 담당자', text: '수업 시작 전에 분위기를 띄우는 데 딱이었어요.', kws: ['mood', 'easy'], demo: true },
  { id: 's-hangyeore-5', venue: 'hangyeore', nick: '1학년 지우', avatar: '👧', date: '25.12.08', role: '중학생', text: '처음엔 어려웠는데 하다 보니 초보자도 금방 익숙해져요.', kws: ['easy', 'fun'], demo: true },
  { id: 's-hangyeore-6', venue: 'hangyeore', nick: '진로 선생님', avatar: '👩‍🏫', date: '25.12.07', role: '중학교 교사', text: '문제를 한 번만 올리면 여러 반에서 같이 쓸 수 있어 좋아요.', kws: ['stats', 'easy'], demo: true },

  // ---- 의왕수련관 (5) ----
  { id: 's-uiwang-1', venue: 'uiwang', nick: '청소년 지도사 봄', avatar: '🧑‍🏫', date: '25.12.11', role: '청소년 지도사', text: '수련관 행사에서 단체로 체험하니 분위기가 확 살았어요.', kws: ['mood', 'fun'], demo: true },
  { id: 's-uiwang-2', venue: 'uiwang', nick: '의왕 중학생 민', avatar: '🧑‍🎓', date: '25.12.10', role: '중학생', text: '게임이 재미있어서 친구랑 누가 먼저 깨나 경쟁했어요.', kws: ['fun'], demo: true },
  { id: 's-uiwang-3', venue: 'uiwang', nick: '행사 기획자', avatar: '👩‍💼', date: '25.12.09', role: '행사 진행자', text: '준비물 없이 링크만 있으면 돼서 진행이 편했어요.', kws: ['easy', 'mood'], demo: true },
  { id: 's-uiwang-4', venue: 'uiwang', nick: '수련관 담당자', avatar: '🧑‍💼', date: '25.12.08', role: '기관 담당자', text: '우리 기관 공간으로 대여해서 상설 체험관처럼 운영했어요.', kws: ['stats', 'easy'], demo: true },
  { id: 's-uiwang-5', venue: 'uiwang', nick: '초6 하은', avatar: '👧', date: '25.12.07', role: '초등학생', text: '처음 해 봤는데도 설명 없이 바로 따라할 수 있었어요.', kws: ['easy', 'fun'], demo: true },
];
