// 🗼 독도는 한글땅 2호 — 남산타워 전망대 실내 미로형 3D 방탈출 데이터
// 인천공항 출발 코스(A)의 2호 관문: 전망대 실내 미로(벽·코너)를 걸어 다니며 문 1~5(한국 상식 5문항)를 열고,
// 문 5를 통과하면 '경복궁 궁궐 실내관으로 이동!' 포털 → 지금은 기존 인천 출발 코스의 다음 단계로 이어집니다.
// · 설계도(downloads/dokdo-hangul-blueprints/02-namsan-tower.json)의 한국 상식 5문항 × 7개국어를 그대로 사용 (복수 정답 0)
// · 모든 미로 벽에는 절차적 테마 벽지(서울 야경 / 사랑의 자물쇠 / 남산 노을·벚꽃·관광 포스터)를 입힙니다.

export const NAMSAN_HALL = {
  minX: -10, maxX: 10, ceilY: 6.4,
  entryZ: 14.0,            // 입구(뒤쪽) 벽 — 카메라가 서는 여유 공간
  portalBackZ: -56.6,      // 포털 방 뒤쪽 벽
  doorZ: [-6, -17, -28, -39, -50], // 문 1~5 위치 (z)
  doorHalfW: 2.7,          // 문 개구부 반폭 (개구부 5.4m)
  doorH: 4.1,              // 문 높이
  wallH: 2.35,             // 미로 칸막이 벽 높이 (3인칭 카메라가 위를 넘어 볼 수 있는 전시장 파티션 높이)
  wallT: 0.32,             // 미로 칸막이 벽 두께
  outerX: 10.0,            // 외곽 벽 안쪽 면 (x = ±10)
};

// 구역 1~5 (문 1~5 바로 앞 구역) — 이름 7개국어(설계도 그대로)
export const NAMSAN_ZONES = [
  {
    id: 'info-desk', no: 1, name: "전망대 안내 데스크", en: "OBSERVATORY INFO DESK", accent: '#2f7df6',
    loc: { ko: "전망대 안내 데스크", en: "Observatory Info Desk", ja: "展望台案内デスク", zh: "观景台问询台", vi: "Quầy thông tin đài quan sát", id: "Meja Informasi Observasi", es: "Mostrador de información del observatorio" },
  },
  {
    id: 'night-panorama', no: 2, name: "통유리 서울 야경 파노라마", en: "SEOUL NIGHT PANORAMA", accent: '#7c5cff',
    loc: { ko: "통유리 서울 야경 파노라마", en: "Seoul Night Panorama", ja: "ソウル夜景パノラマ", zh: "首尔夜景全景", vi: "Toàn cảnh đêm Seoul", id: "Panorama Malam Seoul", es: "Panorámica nocturna de Seúl" },
  },
  {
    id: 'love-lock', no: 3, name: "사랑의 자물쇠 벽", en: "LOVE LOCK WALL", accent: '#e8488a',
    loc: { ko: "사랑의 자물쇠 벽", en: "Love Lock Wall", ja: "愛の南京錠の壁", zh: "爱情锁墙", vi: "Tường ổ khóa tình yêu", id: "Dinding Gembok Cinta", es: "Muro de los candados del amor" },
  },
  {
    id: 'telescope', no: 4, name: "고배율 망원경 전망대", en: "TELESCOPE DECK", accent: '#12a4c9',
    loc: { ko: "고배율 망원경 전망대", en: "Telescope Viewing Deck", ja: "望遠鏡展望デッキ", zh: "望远镜观景台", vi: "Đài ngắm bằng kính viễn vọng", id: "Dek Pandang Teleskop", es: "Mirador de telescopios" },
  },
  {
    id: 'gift-shop', no: 5, name: "기념품 매대 · 타워숍", en: "GIFT SHOP", accent: '#f0a020',
    loc: { ko: "기념품 매대 · 타워숍", en: "Gift Shop · Tower Shop", ja: "お土産売場・タワーショップ", zh: "纪念品柜台·塔楼商店", vi: "Quầy quà lưu niệm · Cửa hàng Tháp", id: "Meja Suvenir · Toko Menara", es: "Mostrador de recuerdos · Tienda de la Torre" },
  },
];

// 문 1~5 한국 상식 문제 — 객관식 4지선다 · 정답은 딱 1개 (설계도 7개국어 원문 그대로)
export const NAMSAN_DOORS = [
  {
    no: 1, zoneId: 'info-desk', z: -6,
    question: { ko: "대한민국의 수도는 어디일까요?", en: "What is the capital city of South Korea?", ja: "大韓民国の首都はどこでしょうか？", zh: "韩国的首都是哪里？", vi: "Thủ đô của Hàn Quốc là thành phố nào?", id: "Apa ibu kota Korea Selatan?", es: "¿Cuál es la capital de Corea del Sur?" },
    choices: [
      { ko: "부산", en: "Busan", ja: "釜山（プサン）", zh: "釜山", vi: "Busan", id: "Busan", es: "Busan" },
      { ko: "인천", en: "Incheon", ja: "仁川（インチョン）", zh: "仁川", vi: "Incheon", id: "Incheon", es: "Incheon" },
      { ko: "서울", en: "Seoul", ja: "ソウル", zh: "首尔", vi: "Seoul", id: "Seoul", es: "Seúl" },
      { ko: "대구", en: "Daegu", ja: "大邱（テグ）", zh: "大邱", vi: "Daegu", id: "Daegu", es: "Daegu" },
    ],
    answerIndex: 2,
    explanation: { ko: "정답은 서울이에요. 대한민국의 수도인 서울에는 남산타워와 한강이 있어요. 남산타워에 오르면 서울 시내를 한눈에 볼 수 있지요.", en: "The answer is Seoul. Seoul is the capital of South Korea, and it is home to Namsan Tower and the Han River. From Namsan Tower you can see the whole city at a glance.", ja: "正解はソウルです。大韓民国の首都ソウルには、南山タワーと漢江があります。南山タワーに上ると、ソウルの街を一望できます。", zh: "正确答案是首尔。首尔是韩国的首都，这里有南山塔和汉江。登上南山塔，就能一眼看到首尔全城的美景。", vi: "Đáp án đúng là Seoul. Seoul là thủ đô của Hàn Quốc, nơi có Tháp Namsan và sông Hàn. Lên Tháp Namsan, bạn có thể nhìn toàn cảnh thành phố Seoul.", id: "Jawabannya adalah Seoul. Seoul adalah ibu kota Korea Selatan, tempat Menara Namsan dan Sungai Han berada. Dari Menara Namsan, Anda bisa melihat seluruh kota Seoul dalam sekali pandang.", es: "La respuesta correcta es Seúl. Seúl es la capital de Corea del Sur y en ella están la Torre Namsan y el río Han. Desde la Torre Namsan se puede ver toda la ciudad de un vistazo." },
  },
  {
    no: 2, zoneId: 'night-panorama', z: -17,
    question: { ko: "서울 남산 정상에 서서 서울 시내를 한눈에 내려다볼 수 있는 타워의 이름은 무엇일까요?", en: "What is the name of the tower standing on top of Namsan in Seoul, where you can look down over the whole city?", ja: "ソウルの南山の山頂に立ち、ソウルの街を一望できる塔の名前は何でしょうか？", zh: "矗立在首尔南山山顶、可以俯瞰首尔全城的塔叫什么名字？", vi: "Tòa tháp nào đứng trên đỉnh Namsan ở Seoul, nơi bạn có thể nhìn bao quát toàn thành phố?", id: "Apa nama menara yang berdiri di puncak Namsan, Seoul, tempat Anda bisa melihat seluruh kota dari atas?", es: "¿Cómo se llama la torre que se alza en la cima del monte Namsan, en Seúl, desde donde se ve toda la ciudad?" },
    choices: [
      { ko: "63빌딩", en: "63 Building", ja: "63ビル", zh: "63大厦", vi: "Tòa nhà 63", id: "Gedung 63", es: "Edificio 63" },
      { ko: "N서울타워", en: "N Seoul Tower", ja: "Nソウルタワー", zh: "N首尔塔", vi: "Tháp N Seoul", id: "Menara N Seoul", es: "Torre N Seoul" },
      { ko: "롯데월드타워", en: "Lotte World Tower", ja: "ロッテワールドタワー", zh: "乐天世界塔", vi: "Lotte World Tower", id: "Lotte World Tower", es: "Lotte World Tower" },
      { ko: "국회의사당", en: "National Assembly Building", ja: "国会議事堂", zh: "国会议事堂", vi: "Tòa nhà Quốc hội", id: "Gedung Majelis Nasional", es: "Edificio de la Asamblea Nacional" },
    ],
    answerIndex: 1,
    explanation: { ko: "정답은 N서울타워예요. 남산 정상에 있는 N서울타워는 '남산타워'라고도 불러요. 꼭대기 전망대에서 서울 시내와 한강을 360도로 둘러볼 수 있지요.", en: "The answer is N Seoul Tower. Standing on top of Namsan, it is also called Namsan Tower. From the observatory at the top, you can enjoy a 360-degree view of Seoul and the Han River.", ja: "正解はNソウルタワーです。南山の山頂にあるNソウルタワーは「南山タワー」とも呼ばれます。てっぺんの展望台からは、ソウルの街と漢江を360度見渡せます。", zh: "正确答案是N首尔塔。它位于南山山顶，也被称为“南山塔”。从塔顶的观景台可以360度俯瞰首尔市区和汉江。", vi: "Đáp án đúng là Tháp N Seoul. Nằm trên đỉnh Namsan, tháp còn được gọi là Tháp Namsan. Từ đài quan sát trên đỉnh, bạn có thể ngắm toàn cảnh Seoul và sông Hàn 360 độ.", id: "Jawabannya adalah Menara N Seoul. Berdiri di puncak Namsan, menara ini juga disebut Menara Namsan. Dari ruang observasi di puncaknya, Anda bisa menikmati pemandangan Seoul dan Sungai Han 360 derajat.", es: "La respuesta correcta es la Torre N Seoul. Situada en la cima de Namsan, también se la conoce como Torre Namsan. Desde el observatorio de la cima se disfruta de una vista de 360 grados de Seúl y del río Han." },
  },
  {
    no: 3, zoneId: 'love-lock', z: -28,
    question: { ko: "서울의 중심을 흐르는 한강은 마지막에 어느 바다로 흘러 들어갈까요?", en: "The Han River flows through the heart of Seoul. Which sea does it flow into in the end?", ja: "ソウルの中心を流れる漢江は、最後にどの海へ注ぐでしょうか？", zh: "流经首尔中心的汉江，最后流入哪片海？", vi: "Sông Hàn chảy qua trung tâm Seoul, cuối cùng đổ ra biển nào?", id: "Sungai Han mengalir melalui pusat kota Seoul. Di ujungnya, sungai ini bermuara ke laut yang mana?", es: "El río Han atraviesa el centro de Seúl. ¿En qué mar desemboca al final?" },
    choices: [
      { ko: "서해(황해)", en: "West Sea (Yellow Sea)", ja: "西海（黄海）", zh: "西海（黄海）", vi: "Biển phía Tây (Hoàng Hải)", id: "Laut Barat (Laut Kuning)", es: "Mar del Oeste (mar Amarillo)" },
      { ko: "동해", en: "East Sea", ja: "東海", zh: "东海", vi: "Biển phía Đông", id: "Laut Timur", es: "Mar del Este" },
      { ko: "남해", en: "South Sea", ja: "南海", zh: "南海", vi: "Biển phía Nam", id: "Laut Selatan", es: "Mar del Sur" },
      { ko: "지중해", en: "Mediterranean Sea", ja: "地中海", zh: "地中海", vi: "Địa Trung Hải", id: "Laut Tengah", es: "Mar Mediterráneo" },
    ],
    answerIndex: 0,
    explanation: { ko: "정답은 서해(황해)예요. 한강은 서울을 지나 서쪽으로 흘러 서해로 들어가요. 동해는 한반도 동쪽, 남해는 한반도 남쪽에 있는 바다예요.", en: "The answer is the West Sea (Yellow Sea). The Han River flows west past Seoul and empties into the West Sea. The East Sea lies to the east of the Korean Peninsula, and the South Sea lies to the south.", ja: "正解は西海（黄海）です。漢江はソウルを通って西へ流れ、西海に注ぎます。東海は朝鮮半島の東側、南海は朝鮮半島の南側にある海です。", zh: "正确答案是西海（黄海）。汉江流经首尔后向西流，最后注入西海。东海在朝鲜半岛的东边，南海在朝鲜半岛的南边。", vi: "Đáp án đúng là Biển phía Tây (Hoàng Hải). Sông Hàn chảy qua Seoul rồi chảy về phía tây và đổ ra Biển phía Tây. Biển phía Đông nằm ở phía đông Bán đảo Triều Tiên, còn Biển phía Nam nằm ở phía nam.", id: "Jawabannya adalah Laut Barat (Laut Kuning). Sungai Han mengalir ke arah barat melewati Seoul dan bermuara di Laut Barat. Laut Timur terletak di sebelah timur Semenanjung Korea, dan Laut Selatan di sebelah selatannya.", es: "La respuesta correcta es el mar del Oeste (mar Amarillo). El río Han pasa por Seúl hacia el oeste y desemboca en el mar del Oeste. El mar del Este está al este de la península de Corea, y el mar del Sur al sur." },
  },
  {
    no: 4, zoneId: 'telescope', z: -39,
    question: { ko: "서울 지하철 2호선 본선은 시작과 끝이 이어져 어떤 모양으로 도는 노선일까요?", en: "Seoul Subway Line 2's main line has no end: it keeps circling. What shape does it make?", ja: "ソウル地下鉄2号線の本線は、始まりと終わりがつながってどんな形で走る路線でしょうか？", zh: "首尔地铁2号线的主线首尾相连，它是什么形状的线路？", vi: "Tuyến chính của Tàu điện ngầm Seoul số 2 nối đầu với cuối thành vòng. Tuyến này có hình gì?", id: "Jalur utama Kereta Bawah Tanah Seoul Nomor 2 tersambung ujung ke ujung. Jalur ini berbentuk apa?", es: "La línea principal del Metro de Seúl Línea 2 no tiene fin: une su inicio con su final. ¿Qué forma tiene?" },
    choices: [
      { ko: "일직선", en: "A straight line", ja: "一本の直線", zh: "一条直线", vi: "Một đường thẳng", id: "Garis lurus", es: "Una línea recta" },
      { ko: "8자 모양", en: "A figure-eight", ja: "8の字型", zh: "8字形", vi: "Hình số 8", id: "Bentuk angka 8", es: "Forma de ocho" },
      { ko: "U자 모양", en: "A U shape", ja: "Uの字型", zh: "U字形", vi: "Hình chữ U", id: "Bentuk huruf U", es: "Forma de U" },
      { ko: "원 모양(순환선)", en: "A circle (loop line)", ja: "円型（環状線）", zh: "圆形（环线）", vi: "Hình tròn (tuyến vòng)", id: "Lingkaran (jalur melingkar)", es: "Un círculo (línea circular)" },
    ],
    answerIndex: 3,
    explanation: { ko: "정답은 원 모양(순환선)이에요. 서울 지하철 2호선은 한 바퀴 빙 도는 순환선이라, 한강의 남쪽(강남)과 북쪽(강북)을 원처럼 이어 줘요. 그래서 2호선은 서울에서 사람들이 가장 많이 타는 노선 중 하나예요.", en: "The answer is a circle (loop line). Seoul Subway Line 2 is a circular line that makes a full loop, linking the south and north of the Han River in a ring. That is why Line 2 is one of the busiest lines in Seoul.", ja: "正解は円型（環状線）です。ソウル地下鉄2号線はぐるりと一周する環状線で、漢江の南北を円のように結んでいます。そのため2号線はソウルで最も多くの人が利用する路線の一つです。", zh: "正确答案是圆形（环线）。首尔地铁2号线是绕一整圈的环线，像圆环一样把汉江的南北两边连在一起。所以2号线是首尔乘客最多的线路之一。", vi: "Đáp án đúng là Hình tròn (tuyến vòng). Tàu điện ngầm Seoul số 2 là tuyến vòng chạy một vòng tròn khép kín, nối hai bờ bắc nam sông Hàn như một chiếc nhẫn. Vì thế, tuyến số 2 là một trong những tuyến đông khách nhất ở Seoul.", id: "Jawabannya adalah Lingkaran (jalur melingkar). Kereta Bawah Tanah Seoul Nomor 2 adalah jalur melingkar yang berputar satu putaran penuh, menghubungkan bagian utara dan selatan Sungai Han seperti cincin. Karena itulah Jalur 2 menjadi salah satu jalur tersibuk di Seoul.", es: "La respuesta correcta es un círculo (línea circular). El Metro de Seúl Línea 2 es una línea circular que da una vuelta completa y une el norte y el sur del río Han como un anillo. Por eso la Línea 2 es una de las líneas más concurridas de Seúl." },
  },
  {
    no: 5, zoneId: 'gift-shop', z: -50,
    question: { ko: "대한민국에서 가장 면적이 넓은 섬은 어디일까요?", en: "Which is the largest island by area in South Korea?", ja: "大韓民国で最も面積の広い島はどこでしょうか？", zh: "韩国面积最大的岛是哪个？", vi: "Đảo nào có diện tích lớn nhất ở Hàn Quốc?", id: "Pulau manakah yang paling luas di Korea Selatan?", es: "¿Cuál es la isla más extensa de Corea del Sur?" },
    choices: [
      { ko: "거제도", en: "Geoje Island", ja: "巨済島（コジェド）", zh: "巨济岛", vi: "Đảo Geoje", id: "Pulau Geoje", es: "Isla de Geoje" },
      { ko: "강화도", en: "Ganghwa Island", ja: "江華島（カンファド）", zh: "江华岛", vi: "Đảo Ganghwa", id: "Pulau Ganghwa", es: "Isla de Ganghwa" },
      { ko: "제주도", en: "Jeju Island", ja: "済州島（チェジュド）", zh: "济州岛", vi: "Đảo Jeju", id: "Pulau Jeju", es: "Isla de Jeju" },
      { ko: "울릉도", en: "Ulleung Island", ja: "鬱陵島（ウルルンド）", zh: "郁陵岛", vi: "Đảo Ulleung", id: "Pulau Ulleung", es: "Isla de Ulleung" },
    ],
    answerIndex: 2,
    explanation: { ko: "정답은 제주도예요. 제주도는 대한민국에서 가장 큰 섬으로, 남쪽 바다에 있어요. 섬 한가운데에는 한라산이 우뚝 서 있지요.", en: "The answer is Jeju Island. It is the largest island in South Korea and lies in the sea to the south. In the middle of the island rises Hallasan Mountain.", ja: "正解は済州島です。済州島は大韓民国で最も大きな島で、南の海にあります。島の真ん中には漢拏山（ハルラサン）がそびえています。", zh: "正确答案是济州岛。济州岛是韩国最大的岛，位于南边的海上。岛的正中央耸立着汉拿山。", vi: "Đáp án đúng là Đảo Jeju. Đây là đảo lớn nhất Hàn Quốc, nằm ở vùng biển phía nam. Giữa đảo có núi Hallasan sừng sững.", id: "Jawabannya adalah Pulau Jeju. Pulau ini adalah yang terbesar di Korea Selatan dan terletak di laut bagian selatan. Di tengah pulau berdiri Gunung Hallasan.", es: "La respuesta correcta es la isla de Jeju. Es la isla más grande de Corea del Sur y está en el mar del sur. En el centro de la isla se alza el monte Hallasan." },
  },
];

export const NAMSAN_DOOR_COUNT = NAMSAN_DOORS.length;

// 포털 (문 5 통과 후) — 7개국어 라벨은 설계도 그대로
export const NAMSAN_PORTAL = {
  x: 0, z: -54.2, ringZ: -55.35, radius: 3.2,
  label: { ko: "🌀 경복궁 궁궐 실내관으로 이동!", en: "🌀 Move on to Gyeongbokgung Palace Indoor Hall!", ja: "🌀 景福宮 宮殿 屋内ホールへ移動！", zh: "🌀 前往景福宫宫殿室内馆！", vi: "🌀 Di chuyển đến Phòng trong Cung điện Gyeongbokgung!", id: "🌀 Menuju Aula Dalam Istana Gyeongbokgung!", es: "🌀 ¡Pasa a la Sala interior del Palacio de Gyeongbokgung!" },
  nextTitle: { ko: "3호 경복궁 궁궐 실내관", en: "Course 3 — Gyeongbokgung Palace Indoor Hall", ja: "3番 景福宮 宮殿 屋内ホール", zh: "第3站 景福宫宫殿室内馆", vi: "Trạm 3 — Phòng trong Cung điện Gyeongbokgung", id: "Stasiun 3 — Aula Dalam Istana Gyeongbokgung", es: "Estación 3 — Sala interior del Palacio de Gyeongbokgung" },
  nextStationId: 'gyeongbokgung-indoor',
};

// ============================================================================
// 미로 벽(칸막이) 배치 — 진짜 미로(좌우로 꺾이는 코너) 구조
//   · x ∈ [-10, 10], 전진 방향은 -Z. 문 1~5는 z = -6, -17, -28, -39, -50 중앙(x=0) 개구부(폭 5.4m).
//   · 각 구역은 외곽 벽에 붙은 가로 칸막이(H)와 세로 칸막이(V)가 번갈아 열린 쪽을 바꾸며 S자 미로를 만듭니다.
//   · theme: night(서울 야경 파노라마+별빛) · lock(사랑의 자물쇠) · lobby(남산 노을·벚꽃+관광 포스터)
//   · x, z = 벽 중심 / w = X축 길이 / d = Z축 길이 (미터)
// ============================================================================
export const NAMSAN_WALLS = [
  { id: 'z1-h1', x: -2.7, z: 0.4, w: 14.6, d: 0.32, theme: 'lobby' }, // H1: 왼쪽 벽→x=4.6 · 오른쪽 개구부(x 4.6~9.4)로 통과
  { id: 'z1-h2', x: 2.7, z: -2.8, w: 14.6, d: 0.32, theme: 'lobby' }, // H2: 오른쪽 벽→x=-4.6 · 왼쪽 개구부(x -9.4~-4.6)로 통과
  { id: 'z1-v1', x: -4.8, z: 1.4, w: 0.32, d: 2.0, theme: 'lobby' }, // V1: 안내 데스크 로비 칸막이(입구 왼쪽 포켓)
  { id: 'z2-h1', x: 2.8, z: -9.0, w: 14.4, d: 0.32, theme: 'night' }, // H1: 오른쪽 벽→x=-4.4 · 왼쪽 개구부(x -9.4~-4.4)
  { id: 'z2-h2', x: -2.8, z: -12.0, w: 14.4, d: 0.32, theme: 'night' }, // H2: 왼쪽 벽→x=4.4 · 오른쪽 개구부(x 4.4~9.4)
  { id: 'z2-v1', x: 4.4, z: -13.3, w: 0.32, d: 2.6, theme: 'night' }, // V1: 오른쪽 개구부 안쪽 벽(아래로 꺾기)
  { id: 'z2-v2', x: 3.5, z: -6.67, w: 0.32, d: 0.9, theme: 'night' }, // V2: 야경 포토 스팟 포켓 칸막이
  { id: 'z3-h1', x: -2.8, z: -20.2, w: 14.4, d: 0.32, theme: 'lock' }, // H1: 왼쪽 벽→x=4.4 · 오른쪽 개구부
  { id: 'z3-h2', x: 2.8, z: -23.2, w: 14.4, d: 0.32, theme: 'lock' }, // H2: 오른쪽 벽→x=-4.4 · 왼쪽 개구부
  { id: 'z3-v2', x: -4.4, z: -24.4, w: 0.32, d: 2.4, theme: 'lock' }, // V2: 왼쪽 개구부 안쪽 벽
  { id: 'z3-v3', x: -1.2, z: -20.45, w: 0.32, d: 0.5, theme: 'lock' }, // V3: 가운데 회랑 작은 꺾기 칸막이
  { id: 'z4-h1', x: 2.8, z: -31.2, w: 14.4, d: 0.32, theme: 'night' }, // H1: 오른쪽 벽→x=-4.4 · 왼쪽 개구부
  { id: 'z4-h2', x: -2.8, z: -34.2, w: 14.4, d: 0.32, theme: 'night' }, // H2: 왼쪽 벽→x=4.4 · 오른쪽 개구부
  { id: 'z4-v2', x: 4.4, z: -35.4, w: 0.32, d: 2.4, theme: 'night' }, // V2: 오른쪽 개구부 안쪽 벽
  { id: 'z4-v3', x: 1.6, z: -31.45, w: 0.32, d: 0.5, theme: 'night' }, // V3: 가운데 회랑 작은 꺾기 칸막이
  { id: 'z5-h1', x: -2.8, z: -42.2, w: 14.4, d: 0.32, theme: 'lobby' }, // H1: 왼쪽 벽→x=4.4 · 오른쪽 개구부
  { id: 'z5-h2', x: 2.8, z: -45.0, w: 14.4, d: 0.32, theme: 'lobby' }, // H2: 오른쪽 벽→x=-4.4 · 왼쪽 개구부
  { id: 'z5-v1', x: -4.4, z: -46.2, w: 0.32, d: 2.4, theme: 'lobby' }, // V1: 왼쪽 개구부 안쪽 벽
  { id: 'z5-v2', x: 2.0, z: -42.45, w: 0.32, d: 0.5, theme: 'lobby' }, // V2: 가운데 회랑 작은 꺾기 칸막이
];

// 구역별 바닥 안내(화살표) 경로 계산용 목표점 — [시작, 목표] (문 1~5 앞 / 포털 앞)
export const NAMSAN_GOALS = [
  { from: { x: 0, z: 3.6 }, to: { x: 0, z: -4.5 } },   // 0: 입구 → 문 1
  { from: { x: 0, z: -7.4 }, to: { x: 0, z: -15.5 } }, // 1: 문 1 → 문 2
  { from: { x: 0, z: -18.4 }, to: { x: 0, z: -26.5 } }, // 2: 문 2 → 문 3
  { from: { x: 0, z: -29.4 }, to: { x: 0, z: -37.5 } }, // 3: 문 3 → 문 4
  { from: { x: 0, z: -40.4 }, to: { x: 0, z: -48.5 } }, // 4: 문 4 → 문 5
  { from: { x: 0, z: -51.0 }, to: { x: 0, z: -53.6 } }, // 5: 문 5 → 포털
];

// 테마 벽지 타일 크기(미터) — 벽 길이에 맞춰 가로로 반복, 세로는 벽 높이에 딱 맞춤
export const NAMSAN_WALLPAPER = { tileW: { night: 4.0, lock: 2.7, lobby: 4.2 }, tileH: 2.35 };

