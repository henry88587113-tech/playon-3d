# 🎮 PLAY ON 3D — 1분 만에 만드는 우리 반 3D 게임 월드

**PLAY ON 3D**는 설치 없이 웹 브라우저에서 바로 쓰는 **3D 교육 게임 플랫폼 (1차 독립 버전)** 입니다.
ZEP처럼 누구나 쉽게 공간을 고르고, 로블록스처럼 3D 카툰 월드에서 게임을 즐기고, 카훗처럼 문제를 올려 자동 퀴즈로 학습해요.

- 라이브 주소: **https://henry88587113-tech.github.io/playon-3d/**
- 운영 비용: **0원** (정적 GitHub Pages · 외부 CDN 없음 · 모든 3D 에셋 자체 제작)
- 1차 데이터: 브라우저 `localStorage` (실제 플레이 기록 + 데모 학생). 서버 동기화(30명 동시 접속 · 기관별 DB)는 2차에서 `js/core/realtime.js` 어댑터(Firebase / Colyseus)로 확장합니다.

---

## ✨ 주요 기능

| 구분 | 내용 |
|---|---|
| 메인(ZEP 스타일) | 히어로 + 실시간 3D 미리보기, 대표 특별 공간 배너, 공간 템플릿 6종, 미니게임 5종, 3단계 안내 |
| 간편 방 만들기 `#/create` | **STEP 1** 공간 복수 선택(학교·놀이공원·바닷가·부엌·회사·독도) → **STEP 2** 미니게임 복수 선택(선택 즉시 자동 설치) → **STEP 3** 문제(기본 60문항 + CSV/엑셀 업로드 + 직접 추가) → **방 코드 · 초대 링크 · QR** 발급 |
| 3D 게임 월드 `#/room/코드` | 밝은 카툰 로우폴리 3D(Three.js r160), 터치 조이스틱 + WASD/방향키 + 점프/시작 버튼, 공간 이동 탭, 자동 설치 게임 부스(다가가거나 클릭) |
| 미니게임 5종 | 🏃 100m 달리기 · 🚧 장애물 달리기 · 🏅 계주 달리기 · 🎈 박 터뜨리기 · 🗝️ 방탈출 — 모두 공통 게임 엔진/공통 퀴즈 엔진으로 실제 플레이 가능 |
| 공통 퀴즈 엔진 | 객관식 · OX · 빈칸 · 단어배열. 게임 성공 후 기본 3문제(설정 변경). **게임 점수와 학습 점수 분리 저장** |
| 아바타 | 캐릭터 컬러 6종 · 헤어 6종 · 의상 4종 교체, 이름 표시 |
| 랭킹 | 게임 / 학습 / 종합 랭킹 탭 |
| 대여 공간 `#/rentals` | 플레이온 가맹점 스타일 **기관 전용 상설 공간**. 대표 특별 공간 2곳 + 샘플 1곳 + `[+ 새 대여 공간 만들기]`(3단계: 기관 정보 → 공간·게임 → 문제은행). 카드에서 `[공간 입장] · [초대 링크/QR] · [관리자 통계]` |
| 🇰🇷 독도 글로벌 체험관 `#/dokdo-global` | 의왕시 × 의왕시 독도사랑회. **3개 출발 코스**(A 인천공항 · B 제주 · C 부산) → 미션 3개(미니게임 + 문제 3문항) → 울릉도 → **독도 최종 행사장 3D** (메인 무대 + LED 스크린, 의왕시/독도사랑회 로고 자리, 집결 광장, 독도 홍보관, 기념사진 포토존, 명예 방문 인증서 발급소) |
| 관리자 `#/admin` | 전체 학생·접속/미접속·방문·게임 참여/성공·문제 풀이·정답률·유효 학습시간·미션 상태(초록/노랑/빨강), 과목별 정답률, 학생별 상세 이력, **독도 체험관 탭**(실시간 방문자·국가별 참여·코스별 진행·독도 도착·행사장 집결·인증서), **학습 결과 엑셀(.xlsx) 다운로드** |

---

## 🗺️ 주소(해시 라우트)

| 주소 | 화면 |
|---|---|
| `#/` | 메인 랜딩 |
| `#/create` | 3단계 간편 방 만들기 |
| `#/room/DOKDO` | 독도 행사 맵 (대표 추천 샘플, 바로 체험) |
| `#/room/<방코드>?c=<설정>` | 초대 링크로 입장하는 3D 게임 월드 |
| `#/rent/<슬러그>` | 대여 공간 전용 주소 (예: `#/rent/koreanclick-dokdo`, `#/rent/baewoomnuri-demo`) |
| `#/rentals` | 대여 공간 목록 · 새 대여 공간 만들기 |
| `#/dokdo-global` | 🇰🇷 독도 글로벌 체험관 |
| `#/admin`, `#/admin?tab=dokdo`, `#/admin?rental=<코드>` | 관리자 페이지 (일반 학습 / 독도 체험관 탭 / 대여 공간별 통계) |

---

## 🏢 로고 자리 (승인본 교체 슬롯)

의왕시 · 의왕시 독도사랑회 로고는 **승인된 원본을 받기 전까지 플레이스홀더**로 표시합니다. (무단 복제 없음)

- 표시 문구: `의왕시 로고 자리 [승인본 교체]`, `독도사랑회 로고 자리 [승인본 교체]`
- 교체 방법: 대여 공간 카드 또는 독도 글로벌 체험관 화면의 **`📤 승인본 업로드`** 버튼으로 이미지(PNG/JPG/WEBP/SVG, 2MB 이하) 업로드
- 업로드한 로고는 이 브라우저에 저장되고 **3D 행사장의 로고 보드**, **인증서/기념사진**, **홍보관·무대 모달**에 반영됩니다.

---

## 📁 폴더 구조

```
index.html
css/style.css
js/
  app.js                 # 해시 라우터 (#/ , #/create, #/room, #/rent, #/rentals, #/dokdo-global, #/admin)
  vendor/                # three.module.min.js (r160, MIT) · xlsx.full.min.js (Apache-2.0) · qrcode.js (MIT)
  data/                  # questions.js(한국 상식 60문항) · spaces.js · games.js · dokdo-global.js(코스/국가/라이선스)
  core/                  # store.js(localStorage) · realtime.js(어댑터 분리) · quiz-engine.js(공통 퀴즈)
                         # question-bank.js(CSV/XLSX 업로드) · excel.js(결과 다운로드) · qr.js · ranking.js · ui.js · art.js
  three/                 # engine.js(렌더러/조명/스카이) · avatar.js · worlds.js(공간 6종 + 독도 행사장)
  games/                 # run100 · hurdle · relay · gourd · escape + common.js
  screens/               # home · create · world · rentals · dokdo-global · admin
```

### 2차 확장 포인트
- `js/core/realtime.js`: `local`(현재) / `firebase` / `colyseus` 어댑터 분리 — 30명 동시 접속·기관별 서버 DB는 여기만 교체하면 됩니다.
- `js/data/spaces.js`, `js/games/*`: 공간·게임을 추가하면 방 만들기·대여 공간·자동 설치에 그대로 반영됩니다.
- `js/data/questions.js`: 새 문제은행(한국어·영어·한국 상식 등)을 추가할 수 있습니다.

---

## 🛠 로컬 실행

```bash
cd playon-3d
python3 -m http.server 8787
# 브라우저에서 http://127.0.0.1:8787/ 열기
```

## 📜 라이선스 · 출처

- Three.js r160 — MIT License (threejs.org)
- SheetJS Community Edition — Apache-2.0 (sheetjs.com)
- qrcode-generator — MIT License
- 3D 지형·건물·캐릭터·공간 일러스트: **PLAY ON 3D 자체 제작** (외부 3D 모델 0개 · 절차적 로우폴리 · 상업적 이용 가능)
- 의왕시 · 의왕시 독도사랑회 로고: 승인본 수령 후 교체 예정 (현재 플레이스홀더)

> 자동번역 방지: `<meta name="google" content="notranslate">`, `<html lang="ko" translate="no" class="notranslate">`, UI 전반 `notranslate`.
