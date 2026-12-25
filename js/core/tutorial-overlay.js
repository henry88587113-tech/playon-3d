// 🎮 PLAY ON 3D — 인터랙티브 튜토리얼 오버레이 (경량 바닐라 JS · 의존성 0)
//   2026-12-26 배틀링고 튜토리얼(gameTutorials.js · GameTutorialOverlay.jsx · TutorialMascot.jsx)을
//   그대로 이식한 모듈: 학사모 병아리(인라인 SVG) + 크림색 말풍선 + 노란 발광 스포트라이트
//   + 움직이는 노란 화살표(클릭/입력/확인) + [건너뛰기 ›] · [다음 ›] · [시작! ›] · [?] 다시보기
//
//   · 처음 딱 1번만 자동 표시 — localStorage `playon3d.tutorial.v1.{gameKey}` = "1"
//     (끝까지 보거나 [건너뛰기 ›] 를 누르면 저장 → 다음부터는 바로 시작)
//   · 실시간 대결·멀티 방(live)에서는 자동 표시 OFF — [?] 버튼으로만 수동 열람
//   · 7개 언어(KO·EN·JA·ZH·VI·ID·ES) 자동 추적 — getLang() 을 setTutorialLang 으로 넘겨준다
//   · 이 파일은 화면 없이도(테스트에서) import 할 수 있도록 DOM 접근을 모두 가드한다.
//
//   사용:
//     import * as tutorial from './core/tutorial-overlay.js';
//     tutorial.setTutorialLang(() => getLang());
//     tutorial.mountHelpButton();                       // 화면 오른쪽 [?] 버튼 (한 번)
//     tutorial.maybeAutoShowTutorial('run100');         // 처음 1번만 자동
//     tutorial.setTutorialCurrentKey('run100');         // [?] 가 열 게임
//     tutorial.openTutorial('run100');                  // 강제 열기
//     tutorial.closeTutorial();

export const TUTORIAL_LANGS = ['ko', 'en', 'ja', 'zh', 'vi', 'id', 'es'];
export const TUTORIAL_STORAGE_PREFIX = 'playon3d.tutorial.v1.';

const LANG_INDEX = { en: 1, ja: 2, zh: 3, vi: 4, id: 5, es: 6 };

export function tutorialLang(lang) {
  const code = String(lang || 'ko').trim().toLowerCase().split(/[-_]/)[0];
  return TUTORIAL_LANGS.includes(code) ? code : 'ko';
}

function rowToText(row, lang) {
  if (!Array.isArray(row)) return String(row || '');
  const code = tutorialLang(lang);
  if (code === 'ko') return row[0] || '';
  return row[LANG_INDEX[code]] || row[0] || '';
}

// 공통 버튼·화살표 라벨 (7개 언어: ko, en, ja, zh, vi, id, es)
export const TUTORIAL_UI = {
  skip: ['건너뛰기', 'Skip', 'スキップ', '跳过', 'Bỏ qua', 'Lewati', 'Omitir'],
  next: ['다음', 'Next', '次へ', '下一步', 'Tiếp theo', 'Lanjut', 'Siguiente'],
  start: ['시작!', 'Start!', 'スタート！', '开始！', 'Bắt đầu!', 'Mulai!', '¡Empezar!'],
  help: ['게임 방법', 'How to play', '遊び方', '玩法', 'Cách chơi', 'Cara bermain', 'Cómo jugar'],
  click: ['클릭', 'Click', 'クリック', '点击', 'Nhấn', 'Klik', 'Toca'],
  type: ['입력', 'Type', '入力', '输入', 'Gõ', 'Ketik', 'Escribe'],
  check: ['확인', 'Look', '確認', '查看', 'Xem', 'Lihat', 'Mira'],
};

export function tutorialUi(key, lang = 'ko') {
  const row = TUTORIAL_UI[key];
  if (!row) return String(key || '');
  return rowToText(row, lang);
}

// 게임별 단계 — selector 는 실제 게임 화면 요소의 CSS 선택자.
// arrow 는 TUTORIAL_UI 라벨 키(click · type · check) 중 하나.
// 이 사이트(PLAY ON 3D)의 게임: 3D 월드 + 문제 풀이 + 미니게임 11종 + 계단 오르기(climb).
export const GAME_TUTORIALS = {
  world: {
    steps: [
      {
        selector: '#w-joy',
        arrow: 'click',
        text: [
          '조이스틱을 밀거나 WASD·방향키로 3D 월드를 걸어 다녀요!',
          'Push the joystick or use WASD / arrow keys to walk around the 3D world!',
          'ジョイスティックを動かすか、WASD・矢印キーで3Dワールドを歩きましょう！',
          '推动摇杆或用 WASD / 方向键在3D世界里走动！',
          'Đẩy cần điều khiển hoặc dùng WASD / phím mũi tên để đi trong thế giới 3D!',
          'Geser joystick atau pakai WASD / tombol panah untuk berjalan di dunia 3D!',
          '¡Mueve el joystick o usa WASD / flechas para caminar por el mundo 3D!',
        ],
      },
      {
        selector: '#w-game-chips',
        arrow: 'click',
        text: [
          '위의 게임 칩을 누르면 미니게임이 바로 시작돼요!',
          'Tap a game chip at the top to start a mini game right away!',
          '上のゲームチップを押すと、ミニゲームがすぐ始まります！',
          '点击上方的游戏标签，迷你游戏马上开始！',
          'Nhấn vào thẻ trò chơi ở trên để bắt đầu minigame ngay!',
          'Ketuk chip game di atas untuk langsung memulai minigame!',
          '¡Toca una ficha de juego arriba para empezar un minijuego al instante!',
        ],
      },
      {
        selector: '#w-act-btn',
        arrow: 'click',
        text: [
          '게임 부스에 다가가면 [시작] 버튼으로도 게임을 열 수 있어요!',
          'Walk up to a game booth and press [Start] to open the game too!',
          'ゲームブースに近づくと [スタート] ボタンからもゲームを開けます！',
          '走到游戏摊位前，也可以按[开始]按钮打开游戏！',
          'Đi đến quầy trò chơi và nhấn nút [Bắt đầu] để mở trò chơi!',
          'Dekati stan game, lalu tekan tombol [Mulai] untuk membuka permainan!',
          '¡Acércate a un puesto de juegos y pulsa [Empezar] para abrirlo!',
        ],
      },
    ],
  },
  quiz: {
    steps: [
      {
        selector: '.quiz-body',
        arrow: 'click',
        text: [
          '문제를 잘 읽고 알맞은 답을 하나 누르세요!',
          'Read the question and tap the one right answer!',
          '問題をよく読んで、正しい答えを1つ押しましょう！',
          '仔细读题，点击一个正确答案！',
          'Đọc kỹ câu hỏi và nhấn một đáp án đúng!',
          'Baca pertanyaan dengan teliti lalu ketuk satu jawaban yang benar!',
          '¡Lee la pregunta y toca una sola respuesta correcta!',
        ],
      },
      {
        selector: '#quiz-next',
        arrow: 'click',
        text: [
          '정답을 확인했으면 [다음 문제]를 눌러 이어서 풀어요!',
          'After checking the answer, tap [Next question] to keep going!',
          '答えを確認したら [次の問題] を押して続けましょう！',
          '确认答案后，按[下一题]继续作答！',
          'Xem xong đáp án thì nhấn [Câu tiếp theo] để làm tiếp!',
          'Setelah melihat jawabannya, tekan [Soal berikutnya] untuk lanjut!',
          'Cuando veas la respuesta, pulsa [Siguiente pregunta] para continuar!',
        ],
      },
    ],
  },
  run100: {
    steps: [
      {
        selector: '#g-run-btn',
        arrow: 'click',
        text: [
          '달려요! 버튼을 빠르게 연타해요. PC는 스페이스·↑·→ 키!',
          'Tap [Run!] fast. On PC, mash Space, ↑ or →!',
          '「走れ！」ボタンを素早く連打しましょう。PCはスペース・↑・→キー！',
          '快速连点[跑！]按钮。电脑上按空格、↑、→键！',
          'Nhấn liên tục nút [Chạy!] thật nhanh. Trên PC dùng phím Space, ↑, →!',
          'Ketuk tombol [Lari!] secepatnya. Di PC tekan Spasi, ↑, →!',
          '¡Pulsa [¡Corre!] rápido. En PC, machaca Espacio, ↑ o →!',
        ],
      },
      {
        selector: '.game-progress',
        arrow: 'check',
        text: [
          '결승선까지 100m! 완주하면 문제가 나와요.',
          '100m to the finish line! A question appears when you finish.',
          '決勝線まで100m！完走すると問題が出ます。',
          '到终点还有100米！跑完就会出题。',
          'Còn 100m tới đích! Về đích xong sẽ có câu hỏi.',
          '100m lagi ke garis finis! Selesai lari akan muncul soal.',
          '¡100 m hasta la meta! Al terminar aparece una pregunta.',
        ],
      },
    ],
  },
  hurdle: {
    steps: [
      {
        selector: '#g-jump-btn',
        arrow: 'click',
        text: [
          '허들이 다가오면 [점프!] 버튼을 눌러 뛰어넘어요!',
          'When a hurdle comes, tap [Jump!] to leap over it!',
          'ハードルが近づいたら [ジャンプ！] を押して飛び越えましょう！',
          '障碍物靠近时按[跳！]跳过去！',
          'Khi rào chắn tới gần, nhấn [Nhảy!] để nhảy qua!',
          'Saat gawang mendekat, tekan [Lompat!] untuk melompatinya!',
          '¡Cuando llegue el obstáculo, pulsa [¡Salta!] para saltarlo!',
        ],
      },
      {
        selector: '.game-top-hud',
        arrow: 'check',
        text: [
          '허들 앞에서 문제가 나오면 맞혀서 통과해요!',
          'At each hurdle a question pops up — answer it to pass!',
          'ハードルの前で問題が出たら、正解して通過しましょう！',
          '障碍前会弹出问题，答对才能通过！',
          'Trước mỗi rào chắn sẽ có câu hỏi — trả lời đúng để vượt qua!',
          'Di tiap gawang muncul soal — jawab dengan benar untuk lewat!',
          'En cada obstáculo sale una pregunta: ¡acierta para pasar!',
        ],
      },
    ],
  },
  relay: {
    steps: [
      {
        selector: '#g-run-btn',
        arrow: 'click',
        text: [
          '달려요! 버튼을 연타해 내 주자를 앞으로 보내요!',
          'Tap [Run!] fast to push your runner ahead!',
          '「走れ！」ボタンを連打して自分の走者を前に進めましょう！',
          '连点[跑！]按钮，让自己的选手冲向前！',
          'Nhấn liên tục [Chạy!] để đưa người chạy của mình tiến lên!',
          'Ketuk [Lari!] berulang agar pelarimu maju ke depan!',
          '¡Pulsa [¡Corre!] rápido para que tu corredor avance!',
        ],
      },
      {
        selector: '#g-leg',
        arrow: 'check',
        text: [
          '바통 구간에서 문제를 맞히면 다음 주자에게 바통이 넘어가요!',
          'Answer the question at the baton zone to pass the baton to your next runner!',
          'バトンゾーンで問題に正解すると、次の走者にバトンが渡ります！',
          '在接力区答对问题，接力棒就会传给下一位选手！',
          'Trả lời đúng ở vùng trao gậy để chuyền gậy cho người chạy tiếp theo!',
          'Jawab soal di zona tongkat estafet untuk meneruskan tongkat ke pelari berikutnya!',
          '¡Acierta la pregunta en la zona de relevo para pasar el testigo al siguiente!',
        ],
      },
    ],
  },
  gourd: {
    steps: [
      {
        selector: '#g-throw-btn',
        arrow: 'click',
        text: [
          '공 던지기! 버튼을 누르거나 박을 직접 눌러 공을 던져요!',
          'Tap [Throw!] or tap a gourd directly to throw the ball!',
          '「投げる！」ボタンか、ひょうたんを直接押してボールを投げましょう！',
          '按[投球！]按钮或直接点击葫芦来扔球！',
          'Nhấn [Ném bóng!] hoặc chạm trực tiếp vào quả bầu để ném bóng!',
          'Tekan [Lempar!] atau ketuk labu langsung untuk melempar bola!',
          '¡Pulsa [¡Lanza!] o toca directamente una calabaza para lanzar la pelota!',
        ],
      },
      {
        selector: '#g-broken',
        arrow: 'check',
        text: [
          '박을 2개 터뜨리면 문제가 나와요!',
          'Pop 2 gourds and a question will appear!',
          'ひょうたんを2個割ると問題が出ます！',
          '打破2个葫芦就会出题！',
          'Làm vỡ 2 quả bầu sẽ có câu hỏi!',
          'Pecahkan 2 labu, lalu muncul soal!',
          '¡Rompe 2 calabazas y aparecerá una pregunta!',
        ],
      },
    ],
  },
  escape: {
    steps: [
      {
        selector: '#w-joy',
        arrow: 'click',
        text: [
          '조이스틱으로 걸어 다니며 반짝이는 열쇠를 찾아요!',
          'Walk with the joystick to find the glowing keys!',
          'ジョイスティックで歩き回り、光る鍵を探しましょう！',
          '用摇杆走动，寻找发光的钥匙！',
          'Dùng cần điều khiển đi quanh để tìm những chìa khóa phát sáng!',
          'Berjalan dengan joystick untuk menemukan kunci yang berkilau!',
          '¡Camina con el joystick para encontrar las llaves brillantes!',
        ],
      },
      {
        selector: '#g-keys',
        arrow: 'check',
        text: [
          '열쇠 3개를 찾아 문제를 맞히면 문이 열려요!',
          'Find 3 keys and answer the questions to open the door!',
          '鍵を3つ見つけて問題に正解すると、ドアが開きます！',
          '找到3把钥匙并答对问题，门就会打开！',
          'Tìm đủ 3 chìa khóa và trả lời đúng để mở cửa!',
          'Temukan 3 kunci dan jawab soal dengan benar untuk membuka pintu!',
          '¡Encuentra 3 llaves y acierta las preguntas para abrir la puerta!',
        ],
      },
    ],
  },
  cooking: {
    steps: [
      {
        selector: '.mg-recipe',
        arrow: 'check',
        text: [
          '레시피의 순서를 먼저 읽어 봐요. 1번 → 2번 → 3번!',
          'Read the recipe order first: step 1 → 2 → 3!',
          'まずレシピの順番を読みましょう。1番 → 2番 → 3番！',
          '先看食谱的顺序：第1步 → 第2步 → 第3步！',
          'Đọc thứ tự công thức trước nhé: bước 1 → 2 → 3!',
          'Baca urutan resep dulu: langkah 1 → 2 → 3!',
          'Lee primero el orden de la receta: ¡paso 1 → 2 → 3!',
        ],
      },
      {
        selector: '#game-controls',
        arrow: 'click',
        text: [
          '반짝이는 재료를 레시피 순서대로 하나씩 톡톡 눌러요!',
          'Tap the glowing ingredients one by one in recipe order!',
          '光る材料をレシピの順番に1つずつタップしましょう！',
          '按食谱顺序逐个点击发光的食材！',
          'Nhấn từng nguyên liệu phát sáng theo đúng thứ tự công thức!',
          'Ketuk bahan yang berkilau satu per satu sesuai urutan resep!',
          '¡Toca los ingredientes brillantes uno a uno en el orden de la receta!',
        ],
      },
    ],
  },
  convenience: {
    steps: [
      {
        selector: '#mg-scan-row',
        arrow: 'click',
        text: [
          '바구니 물건을 하나씩 눌러 계산해요!',
          'Tap each item in the basket one by one to scan it!',
          'かごの中の商品を1つずつ押して計算しましょう！',
          '逐个点击购物篮里的商品来结账！',
          'Nhấn từng món trong giỏ để tính tiền!',
          'Ketuk setiap barang di keranjang satu per satu untuk menghitungnya!',
          '¡Toca cada artículo de la cesta uno a uno para calcularlo!',
        ],
      },
      {
        selector: '.game-progress',
        arrow: 'check',
        text: [
          '물건 3개를 다 계산하면 거스름돈 문제가 나와요!',
          'After 3 items, you will get the change question!',
          '商品を3つ計算すると、おつりの問題が出ます！',
          '3件商品算完后，会出现找零问题！',
          'Tính xong 3 món sẽ ra câu hỏi tiền thừa!',
          'Setelah 3 barang dihitung, muncul soal uang kembalian!',
          '¡Tras 3 artículos, aparece la pregunta del cambio!',
        ],
      },
    ],
  },
  basketball: {
    steps: [
      {
        selector: '#mg-meter',
        arrow: 'check',
        text: [
          '마커가 초록 구간을 지날 때가 슛 찬스예요!',
          'Shoot when the marker passes through the green zone!',
          'マーカーが緑のゾーンを通るときがシュートチャンス！',
          '标记经过绿色区域时就是投篮的好时机！',
          'Khi vạch chỉ đi qua vùng xanh lá chính là lúc ném rổ!',
          'Saat penanda melewati zona hijau, itulah saatnya menembak!',
          '¡Cuando el marcador pase por la zona verde, es el momento de lanzar!',
        ],
      },
      {
        selector: '#mg-shoot',
        arrow: 'click',
        text: [
          '[슛!] 버튼을 누르면 공이 날아가요. 3번 중 2번 넣으면 성공!',
          'Tap [Shoot!] to throw. Make 2 of 3 to succeed!',
          '[シュート！] を押すとボールが飛びます。3回中2回入れば成功！',
          '按[投篮！]就能出手。3次中进2次就成功！',
          'Nhấn [Ném!] để bóng bay đi. Vào 2/3 lần là thành công!',
          'Tekan [Tembak!] untuk melempar. Masukkan 2 dari 3 kali untuk berhasil!',
          '¡Pulsa [¡Tira!] para lanzar. ¡Acierta 2 de 3 para ganar!',
        ],
      },
    ],
  },
  soccer: {
    steps: [
      {
        selector: '#mg-aim-row',
        arrow: 'click',
        text: [
          '왼쪽 · 가운데 · 오른쪽 중 골키퍼가 없는 방향을 골라요!',
          'Pick left, center or right — the side the goalkeeper leaves open!',
          '左・真ん中・右から、キーパーがいない方向を選びましょう！',
          '从左边、中间、右边中选一个守门员不在的方向！',
          'Chọn trái, giữa hoặc phải — hướng mà thủ môn không đứng!',
          'Pilih kiri, tengah, atau kanan — sisi yang tidak dijaga kiper!',
          '¡Elige izquierda, centro o derecha: el lado que el portero deja libre!',
        ],
      },
      {
        selector: '#mg-shoot',
        arrow: 'click',
        text: [
          '[슛!] 버튼을 눌러 골을 넣어요. 2골을 넣으면 문제가 나와요!',
          'Tap [Shoot!] to score. Two goals and a question appears!',
          '[シュート！] を押してゴール！2点入れると問題が出ます！',
          '按[射门！]得分。进2球就会出题！',
          'Nhấn [Sút!] để ghi bàn. Ghi 2 bàn sẽ có câu hỏi!',
          'Tekan [Tendang!] untuk mencetak gol. Dua gol, lalu muncul soal!',
          '¡Pulsa [¡Chuta!] para marcar. ¡Con 2 goles aparece una pregunta!',
        ],
      },
    ],
  },
  swimming: {
    steps: [
      {
        selector: '#mg-left',
        arrow: 'click',
        text: [
          '왼팔 버튼을 누르고,',
          'Tap the left-arm button,',
          '左腕ボタンを押して、',
          '先按左臂按钮，',
          'Nhấn nút tay trái,',
          'Tekan tombol lengan kiri,',
          'Pulsa el botón del brazo izquierdo,',
        ],
      },
      {
        selector: '#mg-right',
        arrow: 'click',
        text: [
          '오른팔 버튼을 번갈아 톡톡! 번갈아 누르면 더 빨라져요!',
          'then the right-arm button — tap alternately to swim faster!',
          '右腕ボタンを交互にトントン！交互に押すと速くなります！',
          '再按右臂按钮，左右交替点！交替按会游得更快！',
          'rồi nút tay phải — nhấn xen kẽ sẽ bơi nhanh hơn!',
          'lalu tombol lengan kanan — ketuk bergantian agar lebih cepat!',
          'y luego el del brazo derecho: ¡alterna para nadar más rápido!',
        ],
      },
    ],
  },
  bowling: {
    steps: [
      {
        selector: '#mg-aim-row',
        arrow: 'click',
        text: [
          '왼쪽 · 가운데 · 오른쪽 중 굴릴 방향을 골라요!',
          'Choose the direction to roll: left, center or right!',
          '左・真ん中・右から転がす方向を選びましょう！',
          '从左边、中间、右边选择滚球方向！',
          'Chọn hướng lăn bóng: trái, giữa hoặc phải!',
          'Pilih arah guling: kiri, tengah, atau kanan!',
          '¡Elige la dirección: izquierda, centro o derecha!',
        ],
      },
      {
        selector: '#mg-power',
        arrow: 'check',
        text: [
          '파워 게이지가 가운데쯤 왔을 때가 딱 좋아요!',
          'The sweet spot is when the power gauge is near the middle!',
          'パワーゲージが真ん中あたりに来たときがベスト！',
          '力量条到中间附近时最合适！',
          'Lúc thanh lực ở gần giữa là chuẩn nhất!',
          'Saat pengukur kekuatan di sekitar tengah, itu pas!',
          '¡El punto ideal es cuando la barra de fuerza pasa por el centro!',
        ],
      },
      {
        selector: '#mg-roll',
        arrow: 'click',
        text: [
          '[굴리기!] 버튼을 누르면 공이 굴러가요. 7핀 이상 넘어뜨리면 성공!',
          'Tap [Roll!]. Knock down 7 or more pins to succeed!',
          '[転がす！] を押すとボールが転がります。7ピン以上倒せば成功！',
          '按[滚球！]球就滚出去。打倒7个以上瓶子就成功！',
          'Nhấn [Lăn!] để bóng lăn. Đổ từ 7 chai trở lên là thành công!',
          'Tekan [Gulingkan!]. Jatuhkan 7 pin atau lebih untuk berhasil!',
          '¡Pulsa [¡Rueda!]! Derriba 7 bolos o más para ganar.',
        ],
      },
    ],
  },
  climb: {
    steps: [
      {
        selector: '#g-climb-btn',
        arrow: 'click',
        text: [
          '[올라가기!] 버튼을 연타해 계단을 올라요!',
          'Tap [Climb!] fast to go up the stairs!',
          '「のぼる！」ボタンを連打して階段を上りましょう！',
          '连点[往上爬！]按钮登上台阶！',
          'Nhấn liên tục [Leo lên!] để leo cầu thang!',
          'Ketuk [Naik!] berulang untuk menaiki tangga!',
          '¡Pulsa [¡Sube!] rápido para subir las escaleras!',
        ],
      },
      {
        selector: '#g-jump-btn',
        arrow: 'click',
        text: [
          '[점프!] 버튼을 누르면 한 번에 두 칸씩 올라가요!',
          'Tap [Jump!] to skip up two steps at once!',
          '[ジャンプ！] を押すと一度に2段上がれます！',
          '按[跳！]能一次上两格！',
          'Nhấn [Nhảy!] để leo một lúc hai bậc!',
          'Tekan [Lompat!] untuk naik dua anak tangga sekaligus!',
          '¡Pulsa [¡Salta!] para subir dos escalones de una vez!',
        ],
      },
      {
        selector: '.game-progress',
        arrow: 'check',
        text: [
          '정상에 도착하면 문제가 나와요!',
          'Reach the top and a question appears!',
          '頂上に着くと問題が出ます！',
          '到达山顶就会出题！',
          'Lên đến đỉnh sẽ có câu hỏi!',
          'Sampai di puncak, muncul soal!',
          '¡Al llegar a la cima aparece una pregunta!',
        ],
      },
    ],
  },
};

export function getGameTutorial(gameKey) {
  return GAME_TUTORIALS[gameKey] || null;
}
export function hasGameTutorial(gameKey) {
  return Boolean(GAME_TUTORIALS[gameKey]);
}
export function tutorialStepCount(gameKey) {
  return GAME_TUTORIALS[gameKey]?.steps?.length || 0;
}
export function tutorialStep(gameKey, index) {
  const steps = GAME_TUTORIALS[gameKey]?.steps || [];
  if (!steps.length) return null;
  const safe = Math.max(0, Math.min(steps.length - 1, Number(index) || 0));
  return steps[safe];
}
export function tutorialStepText(text, lang = 'ko') {
  if (Array.isArray(text)) return rowToText(text, lang);
  return String(text || '');
}
export function tutorialArrowLabel(arrow, lang = 'ko') {
  return tutorialUi(arrow, lang);
}

// ── localStorage 저장 규칙 (처음 1번만 자동 실행) ─────────────────────────
export function tutorialStorageKey(gameKey) {
  return `${TUTORIAL_STORAGE_PREFIX}${gameKey}`;
}
function resolveStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch { /* 저장소 접근 불가 */ }
  return null;
}
export function hasSeenTutorial(gameKey, storage) {
  const store = resolveStorage(storage);
  if (!store || !gameKey) return false;
  try { return store.getItem(tutorialStorageKey(gameKey)) === '1'; } catch { return false; }
}
export function markTutorialSeen(gameKey, storage) {
  const store = resolveStorage(storage);
  if (!store || !gameKey) return false;
  try { store.setItem(tutorialStorageKey(gameKey), '1'); return true; } catch { return false; }
}
export function resetTutorialSeen(gameKey, storage) {
  const store = resolveStorage(storage);
  if (!store || !gameKey) return false;
  try { store.removeItem(tutorialStorageKey(gameKey)); return true; } catch { return false; }
}
// 자동 실행 규칙 — 실시간 대결·멀티 방(liveMatch)이나 auto=false 면 절대 자동으로 띄우지 않는다.
export function shouldAutoShowTutorial({ gameKey, liveMatch = false, auto = true, storage } = {}) {
  if (!auto || liveMatch) return false;
  if (!hasGameTutorial(gameKey)) return false;
  const store = resolveStorage(storage);
  if (!store) return false;
  return !hasSeenTutorial(gameKey, store);
}
export function advanceTutorialStep(index, total) {
  const count = Math.max(1, Number(total) || 1);
  const current = Math.max(0, Math.min(count - 1, Number(index) || 0));
  if (current + 1 >= count) return { index: count - 1, finished: true };
  return { index: current + 1, finished: false };
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

// 스포트라이트·말풍선·화살표 자리 계산(순수 함수 — 화면 없이 테스트).
export function resolveTutorialPlacement({
  rect, viewport, bubble, margin = 12, gap = 12, pad = 8, arrowRoom = 112,
} = {}) {
  if (!rect || !viewport) return null;
  const vw = Math.max(1, Number(viewport.width) || 0);
  const vh = Math.max(1, Number(viewport.height) || 0);
  const left = Number(rect.left);
  const top = Number(rect.top);
  const width = Math.max(0, Number(rect.width) || 0);
  const height = Math.max(0, Number(rect.height) || 0);
  if (!Number.isFinite(left) || !Number.isFinite(top)) return null;

  const spotW = Math.min(Math.max(24, vw - 8), Math.max(24, width + pad * 2));
  const spotH = Math.min(Math.max(24, vh - 8), Math.max(24, height + pad * 2));
  const spotLeft = clamp(left - pad, 4, Math.max(4, vw - spotW - 4));
  const spotTop = clamp(top - pad, 4, Math.max(4, vh - spotH - 4));
  const spot = { left: spotLeft, top: spotTop, width: spotW, height: spotH };

  const bubbleW = Math.min(360, Math.max(220, Number(bubble?.width) || 320), Math.max(200, vw - margin * 2));
  const bubbleH = Math.max(90, Number(bubble?.height) || 150);

  const arrowSize = 44;
  const rightRoom = vw - (spotLeft + spotW);
  const leftRoom = spotLeft;
  const topRoom = spotTop;
  const bottomRoom = vh - (spotTop + spotH);
  const belowTop = spotTop + spotH + gap;
  const aboveTop = spotTop - gap - bubbleH;
  const fitsBelow = belowTop + bubbleH <= vh - margin;
  const fitsAbove = aboveTop >= margin;
  const canRight = rightRoom >= arrowRoom;
  const canLeft = leftRoom >= arrowRoom;
  const canTop = topRoom >= arrowSize + 10;
  const canBottom = bottomRoom >= arrowSize + 10;

  let side = '';
  let placement = '';
  if (canRight) side = 'right';
  else if (canLeft) side = 'left';
  if (side) {
    if (fitsBelow) placement = 'below';
    else if (fitsAbove) placement = 'above';
    else placement = spotTop + spotH / 2 < vh / 2 ? 'below' : 'above';
  } else if (canTop && fitsBelow) {
    side = 'top';
    placement = 'below';
  } else if (canBottom && fitsAbove) {
    side = 'bottom';
    placement = 'above';
  } else if (canTop) {
    side = 'top';
    placement = 'above';
  } else if (canBottom) {
    side = 'bottom';
    placement = 'below';
  } else {
    side = fitsBelow ? 'bottom' : 'top';
    placement = fitsBelow ? 'below' : 'above';
  }

  let idealTop = placement === 'below' ? belowTop : aboveTop;
  if (placement === 'above' && side === 'top') idealTop = aboveTop - (arrowSize + gap);
  if (placement === 'below' && side === 'bottom') idealTop = belowTop + (arrowSize + gap);
  const bubbleTop = clamp(idealTop, margin, Math.max(margin, vh - margin - bubbleH));
  const bubbleLeft = clamp(spotLeft + spotW / 2 - bubbleW / 2, margin, Math.max(margin, vw - margin - bubbleW));
  const bubblePos = { left: bubbleLeft, top: bubbleTop, width: bubbleW, height: bubbleH, placement };

  let arrowLeft = 0;
  let arrowTop = 0;
  if (side === 'right') {
    arrowLeft = spotLeft + spotW + 8;
    arrowTop = spotTop + spotH / 2 - arrowSize / 2;
  } else if (side === 'left') {
    arrowLeft = spotLeft - 8 - arrowSize;
    arrowTop = spotTop + spotH / 2 - arrowSize / 2;
  } else if (side === 'top') {
    arrowLeft = clamp(spotLeft + spotW / 2 - arrowSize / 2, margin, Math.max(margin, vw - margin - arrowSize));
    arrowTop = spotTop - 8 - arrowSize;
  } else {
    arrowLeft = clamp(spotLeft + spotW / 2 - arrowSize / 2, margin, Math.max(margin, vw - margin - arrowSize));
    arrowTop = spotTop + spotH + 8;
  }
  arrowLeft = clamp(arrowLeft, 4, Math.max(4, vw - 4 - arrowSize));
  arrowTop = clamp(arrowTop, 4, Math.max(4, vh - 4 - arrowSize));

  return {
    spot,
    bubble: bubblePos,
    arrow: { side, left: arrowLeft, top: arrowTop, size: arrowSize },
    viewport: { width: vw, height: vh },
  };
}

// ════════════════════════════════════════════════════════════════════════
//  DOM 오버레이 (브라우저 전용)
// ════════════════════════════════════════════════════════════════════════
const OVERLAY_CSS = `
@keyframes tutPulse {
  0%, 100% { box-shadow: 0 0 0 9999px rgba(2, 6, 17, 0.80), 0 0 0 3px rgba(253, 224, 71, 0.95), 0 0 22px 4px rgba(250, 204, 21, 0.55); }
  50% { box-shadow: 0 0 0 9999px rgba(2, 6, 17, 0.80), 0 0 0 5px rgba(254, 240, 138, 1), 0 0 36px 10px rgba(250, 204, 21, 0.85); }
}
@keyframes tutBobLeft { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(-7px); } }
@keyframes tutBobRight { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(7px); } }
@keyframes tutBobDown { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(7px); } }
@keyframes tutBobUp { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes tutPop { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }
`;

const ARROW_ROTATE = { right: 0, left: 180, top: -90, bottom: 90 };
const ARROW_BOB = { right: 'Left', left: 'Right', top: 'Down', bottom: 'Up' };

// 학사모를 쓴 노란 병아리 — 배틀링고 TutorialMascot.jsx 와 같은 자체 제작 인라인 SVG(외부 이미지 0)
export const TUTORIAL_MASCOT_SVG = `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" style="width:100%;height:100%;display:block">
  <defs>
    <radialGradient id="tutMascotBody" cx="42%" cy="34%" r="72%">
      <stop offset="0%" stop-color="#FFF6B8"/><stop offset="55%" stop-color="#FFD84D"/><stop offset="100%" stop-color="#F5A623"/>
    </radialGradient>
    <linearGradient id="tutMascotCap" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#33457A"/><stop offset="100%" stop-color="#151D3B"/>
    </linearGradient>
  </defs>
  <ellipse cx="43" cy="109" rx="10" ry="5" fill="#F08A1C"/>
  <ellipse cx="77" cy="109" rx="10" ry="5" fill="#F08A1C"/>
  <ellipse cx="60" cy="78" rx="36" ry="31" fill="url(#tutMascotBody)" stroke="#C97A12" stroke-width="2.5"/>
  <ellipse cx="60" cy="88" rx="21" ry="16" fill="#FFF6C9" opacity="0.85"/>
  <ellipse cx="25" cy="82" rx="9" ry="14" fill="#FFC93C" stroke="#C97A12" stroke-width="2.5" transform="rotate(18 25 82)"/>
  <ellipse cx="95" cy="82" rx="9" ry="14" fill="#FFC93C" stroke="#C97A12" stroke-width="2.5" transform="rotate(-18 95 82)"/>
  <circle cx="37" cy="84" r="6.5" fill="#FF8FA3" opacity="0.6"/>
  <circle cx="83" cy="84" r="6.5" fill="#FF8FA3" opacity="0.6"/>
  <circle cx="46" cy="73" r="7.5" fill="#2A1A08"/>
  <circle cx="74" cy="73" r="7.5" fill="#2A1A08"/>
  <circle cx="48.6" cy="70.4" r="2.6" fill="#FFFFFF"/>
  <circle cx="76.6" cy="70.4" r="2.6" fill="#FFFFFF"/>
  <path d="M53 83 Q60 89 67 83 Q60 96 53 83 Z" fill="#F97316" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M14 40 L60 24 L106 40 L60 56 Z" fill="url(#tutMascotCap)" stroke="#0D1326" stroke-width="2" stroke-linejoin="round"/>
  <rect x="44" y="46" width="32" height="14" rx="5" fill="#202B52" stroke="#0D1326" stroke-width="2"/>
  <path d="M100 42 Q104 52 99 58" fill="none" stroke="#FBBF24" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="99" cy="60" r="3.8" fill="#FBBF24" stroke="#B45309" stroke-width="1.5"/>
  <path d="M18 20 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z" fill="#FFFFFF" opacity="0.9"/>
</svg>`;

const ARROW_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" style="width:100%;height:100%;display:block">
  <defs>
    <linearGradient id="tutArrowGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF59D"/><stop offset="0.55" stop-color="#FDD835"/><stop offset="1" stop-color="#F9A825"/>
    </linearGradient>
  </defs>
  <path d="M58 23 H32 V10 L6 32 L32 54 V41 H58 Z" fill="url(#tutArrowGrad)" stroke="#FFF7C2" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;

const state = {
  open: false,
  gameKey: '',
  index: 0,
  total: 0,
  onClose: null,
  placement: null,
  scrolledKey: '',
  els: null,
  poll: 0,
  tries: 0,
  currentKey: '',
  langFn: null,
  helpBtn: null,
  pending: null,
};

function langNow() {
  try { return tutorialLang(state.langFn ? state.langFn() : 'ko'); } catch { return 'ko'; }
}

export function setTutorialLang(fn) { state.langFn = typeof fn === 'function' ? fn : null; }
export function isTutorialOpen() { return state.open; }
export function getTutorialCurrentKey() { return state.currentKey; }

// [?] 다시보기 버튼 — 화면 오른쪽 중단에 떠 있는 작은 동그라미
export function mountHelpButton() {
  if (typeof document === 'undefined') return null;
  if (state.helpBtn && state.helpBtn.isConnected) return state.helpBtn;
  const b = document.createElement('button');
  b.type = 'button';
  b.id = 'tut-help-btn';
  b.setAttribute('data-testid', 'tutorial-help-btn');
  b.className = 'notranslate';
  b.setAttribute('translate', 'no');
  b.setAttribute('data-i18n-skip', '1');
  b.style.cssText = 'position:fixed;right:10px;top:42%;z-index:60;width:42px;height:42px;border-radius:999px;border:2px solid #fcd34d;background:#0B1220;color:#FFE066;font-weight:900;font-size:19px;line-height:1;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer;display:none;align-items:center;justify-content:center;padding:0';
  b.textContent = '?';
  b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (state.currentKey && hasGameTutorial(state.currentKey)) openTutorial(state.currentKey);
  });
  document.body.appendChild(b);
  state.helpBtn = b;
  syncHelpButton();
  return b;
}

function syncHelpButton() {
  const b = state.helpBtn;
  if (!b) return;
  const show = Boolean(state.currentKey && hasGameTutorial(state.currentKey) && !state.open);
  b.style.display = show ? 'inline-flex' : 'none';
  if (show) {
    const label = tutorialUi('help', langNow());
    b.setAttribute('aria-label', label);
    b.setAttribute('title', label);
  }
}

export function setTutorialCurrentKey(gameKey) {
  state.currentKey = gameKey && hasGameTutorial(gameKey) ? gameKey : '';
  syncHelpButton();
}

function cancelPending() {
  if (state.pending) {
    try { clearTimeout(state.pending.timer); } catch { /* noop */ }
    state.pending = null;
  }
}

// 처음 1번만 자동 표시 — ready()(예: 게임 시작 게이트가 닫힘) + 첫 단계 대상이 나타날 때까지 기다렸다가 연다.
export function maybeAutoShowTutorial(gameKey, { auto = true, live = false, delay = 250, ready = null } = {}) {
  if (typeof document === 'undefined') return false;
  if (!shouldAutoShowTutorial({ gameKey, liveMatch: live, auto })) return false;
  cancelPending();
  const step = tutorialStep(gameKey, 0);
  const sel = step && step.selector;
  const isReady = () => {
    try { if (typeof ready === 'function' && !ready()) return false; } catch { return false; }
    if (sel && !document.querySelector(sel)) return false;
    return true;
  };
  const startedAt = Date.now();
  const p = { key: gameKey, timer: 0, startedAt };
  state.pending = p;
  p.timer = setTimeout(function check() {
    if (state.pending !== p) return;
    if (isReady()) { state.pending = null; openTutorial(gameKey); return; }
    if (Date.now() - p.startedAt > 120000) { state.pending = null; return; }
    p.timer = setTimeout(check, 250);
  }, Math.max(0, Number(delay) || 0));
  return true;
}

function buildOverlay() {
  if (state.els) return state.els;
  const root = document.createElement('div');
  root.id = 'tut-root';
  root.setAttribute('data-testid', 'game-tutorial');
  root.className = 'notranslate';
  root.setAttribute('translate', 'no');
  root.setAttribute('data-i18n-skip', '1');
  root.setAttribute('data-no-i18n', '');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.style.cssText = 'position:fixed;inset:0;z-index:9990;font-family:inherit';

  const style = document.createElement('style');
  style.textContent = OVERLAY_CSS;
  root.appendChild(style);

  const backdrop = document.createElement('div');
  backdrop.setAttribute('data-testid', 'tutorial-backdrop');
  backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,17,0.80);pointer-events:auto';
  backdrop.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); });
  backdrop.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });
  backdrop.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
  root.appendChild(backdrop);

  const spot = document.createElement('div');
  spot.setAttribute('data-testid', 'tutorial-spotlight');
  spot.style.cssText = 'position:fixed;border-radius:18px;pointer-events:none;animation:tutPulse 1.5s ease-in-out infinite;display:none';
  root.appendChild(spot);

  const arrow = document.createElement('div');
  arrow.setAttribute('data-testid', 'tutorial-arrow');
  arrow.style.cssText = 'position:fixed;width:44px;height:44px;z-index:2;pointer-events:none;display:none';
  const arrowInner = document.createElement('div');
  arrowInner.style.cssText = 'width:100%;height:100%;filter:drop-shadow(0 0 10px rgba(250,204,21,0.95)) drop-shadow(0 2px 2px rgba(90,45,0,0.9))';
  arrowInner.innerHTML = ARROW_SVG;
  arrow.appendChild(arrowInner);
  root.appendChild(arrow);

  const arrowLabel = document.createElement('span');
  arrowLabel.setAttribute('data-testid', 'tutorial-arrow-label');
  arrowLabel.style.cssText = 'position:fixed;z-index:2;pointer-events:none;color:#FFE066;font-size:16px;font-weight:800;letter-spacing:0.02em;white-space:nowrap;text-shadow:0 2px 0 rgba(90,45,0,0.95),0 0 14px rgba(250,204,21,0.85);display:none';
  root.appendChild(arrowLabel);

  const bubbleWrap = document.createElement('div');
  bubbleWrap.setAttribute('data-testid', 'tutorial-bubble');
  bubbleWrap.style.cssText = 'position:fixed;z-index:1;animation:tutPop 0.18s ease-out';
  const bubble = document.createElement('div');
  bubble.style.cssText = 'position:relative;border-radius:22px;border:2px solid #fcd34d;background:#FFFBE6;padding:13px 16px 11px;box-shadow:0 14px 40px -8px rgba(0,0,0,0.65)';
  const tail = document.createElement('div');
  tail.style.cssText = 'position:absolute;bottom:-9px;left:32px;width:16px;height:16px;transform:rotate(45deg);border-bottom:2px solid #fcd34d;border-right:2px solid #fcd34d;background:#FFFBE6';
  bubble.appendChild(tail);
  const mascot = document.createElement('div');
  mascot.style.cssText = 'pointer-events:none;position:absolute;top:-46px;right:8px;width:58px;height:58px;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.45))';
  mascot.innerHTML = TUTORIAL_MASCOT_SVG;
  bubble.appendChild(mascot);
  const text = document.createElement('p');
  text.setAttribute('data-testid', 'tutorial-text');
  text.setAttribute('aria-live', 'polite');
  text.style.cssText = 'margin:0;padding-right:44px;font-size:15px;font-weight:700;line-height:1.6;color:#5B3711;word-break:keep-all;text-align:left';
  bubble.appendChild(text);
  const foot = document.createElement('div');
  foot.style.cssText = 'margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:8px';
  const dotsWrap = document.createElement('div');
  dotsWrap.style.cssText = 'display:flex;align-items:center;gap:6px';
  const dots = document.createElement('div');
  dots.style.cssText = 'display:flex;align-items:center;gap:5px';
  const counter = document.createElement('span');
  counter.style.cssText = 'margin-left:4px;font-size:11px;font-weight:800;color:#B45309;font-variant-numeric:tabular-nums';
  dotsWrap.appendChild(dots); dotsWrap.appendChild(counter);
  const next = document.createElement('button');
  next.type = 'button';
  next.setAttribute('data-testid', 'tutorial-next');
  next.style.cssText = 'display:inline-flex;align-items:center;gap:4px;border:0;border-radius:999px;background:#fbbf24;padding:7px 16px;font-size:13px;font-weight:800;color:#3B2408;box-shadow:0 3px 0 #B45309;cursor:pointer';
  next.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); handleNext(); });
  foot.appendChild(dotsWrap); foot.appendChild(next);
  bubble.appendChild(foot);
  bubbleWrap.appendChild(bubble);
  root.appendChild(bubbleWrap);

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.setAttribute('data-testid', 'tutorial-skip');
  skip.style.cssText = 'position:fixed;right:12px;top:max(12px, env(safe-area-inset-top));z-index:3;border-radius:12px;border:2px solid #fff;background:rgba(11,18,32,0.9);padding:6px 14px;font-size:13px;font-weight:700;color:#fff;box-shadow:0 10px 15px rgba(0,0,0,0.25);cursor:pointer';
  skip.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); finish(); });
  root.appendChild(skip);

  document.body.appendChild(root);
  state.els = { root, backdrop, spot, arrow, arrowInner, arrowLabel, bubbleWrap, bubble, text, dots, counter, next, skip };
  return state.els;
}

function finish() {
  if (!state.open) return;
  const key = state.gameKey;
  if (key) markTutorialSeen(key);
  closeTutorial(true);
}

export function closeTutorial(fromFinish = false) {
  cancelPending();
  const wasOpen = state.open;
  state.open = false;
  if (state.poll) { try { clearInterval(state.poll); } catch { /* noop */ } state.poll = 0; }
  state.placement = null;
  if (state.els) {
    try { state.els.root.remove(); } catch { /* noop */ }
    state.els = null;
  }
  try { document.documentElement.style.removeProperty('overflow'); } catch { /* noop */ }
  const cb = state.onClose;
  if (wasOpen) state.onClose = null;
  syncHelpButton();
  if (!fromFinish && cb) { try { cb(); } catch { /* noop */ } }
}

function handleNext() {
  const res = advanceTutorialStep(state.index, state.total);
  if (res.finished) { finish(); return; }
  state.index = res.index;
  renderStep();
}

export function openTutorial(gameKey, { onClose = null } = {}) {
  if (typeof document === 'undefined') return false;
  const t = getGameTutorial(gameKey);
  if (!t || !t.steps || !t.steps.length) return false;
  cancelPending();
  if (state.open) closeTutorial(true);
  state.open = true;
  state.gameKey = gameKey;
  state.index = 0;
  state.total = t.steps.length;
  state.onClose = onClose;
  state.tries = 0;
  state.placement = null;
  buildOverlay();
  const els = state.els;
  els.root.setAttribute('aria-label', tutorialUi('help', langNow()));
  renderStep();
  syncHelpButton();
  if (state.poll) clearInterval(state.poll);
  state.poll = setInterval(() => { if (state.open) measure(); }, 260);
  return true;
}

function renderStep() {
  const els = state.els;
  if (!els) return;
  const step = tutorialStep(state.gameKey, state.index);
  if (!step) return;
  const lang = langNow();
  els.text.textContent = tutorialStepText(step.text, lang);
  els.dots.innerHTML = '';
  for (let i = 0; i < state.total; i += 1) {
    const d = document.createElement('span');
    const active = i === state.index;
    d.style.cssText = `display:inline-block;height:6px;border-radius:999px;transition:all .2s;${active ? 'width:20px;background:#f59e0b' : 'width:6px;background:rgba(252,211,77,0.7)'}`;
    els.dots.appendChild(d);
  }
  els.counter.textContent = `${state.index + 1}/${state.total}`;
  const isLast = state.index + 1 >= state.total;
  els.next.innerHTML = `${tutorialUi(isLast ? 'start' : 'next', lang)} <span aria-hidden="true">›</span>`;
  els.skip.innerHTML = `${tutorialUi('skip', lang)} <span aria-hidden="true">›</span>`;
  els.arrowLabel.textContent = tutorialArrowLabel(step.arrow, lang);
  measure();
}

function findTargetRect(step) {
  if (!step || !step.selector) return null;
  let el = null;
  try { el = document.querySelector(step.selector); } catch { el = null; }
  if (!el) return null;
  try {
    const cs = window.getComputedStyle(el);
    if (el.hidden || cs.display === 'none' || cs.visibility === 'hidden') return null;
    const r = el.getBoundingClientRect();
    if (!(r.width > 2 && r.height > 2)) return null;
    const vw = window.innerWidth || 0;
    const vh = window.innerHeight || 0;
    // 화면 밖(스크롤 아래)에 있으면 그 자리로 부드럽게 데려온다 — 단계마다 딱 1번만
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) {
      const key = `${state.gameKey}:${state.index}:${window.scrollY}`;
      const seenKey = state.scrolledKey || '';
      if (seenKey !== key) {
        state.scrolledKey = key;
        try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' }); } catch (_) { try { el.scrollIntoView(); } catch (__) {} }
      }
      return null;
    }
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  } catch { return null; }
}

function applyPlacement(p) {
  const els = state.els;
  if (!els) return;
  state.placement = p;
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  if (!p) {
    els.spot.style.display = 'none';
    els.arrow.style.display = 'none';
    els.arrowLabel.style.display = 'none';
    els.backdrop.style.background = 'rgba(2,6,17,0.80)';
    els.bubbleWrap.style.left = '12px';
    els.bubbleWrap.style.right = '12px';
    els.bubbleWrap.style.width = 'auto';
    els.bubbleWrap.style.top = `${Math.max(16, Math.round((vh - els.bubble.offsetHeight) / 2))}px`;
    return;
  }
  els.backdrop.style.background = 'transparent';
  const { spot, bubble, arrow } = p;
  els.spot.style.display = 'block';
  els.spot.style.left = `${spot.left}px`;
  els.spot.style.top = `${spot.top}px`;
  els.spot.style.width = `${spot.width}px`;
  els.spot.style.height = `${spot.height}px`;

  els.bubbleWrap.style.left = `${bubble.left}px`;
  els.bubbleWrap.style.right = 'auto';
  els.bubbleWrap.style.top = `${bubble.top}px`;
  els.bubbleWrap.style.width = `${bubble.width}px`;

  els.arrow.style.display = 'block';
  els.arrow.style.left = `${arrow.left}px`;
  els.arrow.style.top = `${arrow.top}px`;
  els.arrow.setAttribute('data-side', arrow.side);
  els.arrowInner.style.transform = `rotate(${ARROW_ROTATE[arrow.side]}deg)`;
  els.arrow.style.animation = `tutBob${ARROW_BOB[arrow.side]} 0.7s ease-in-out infinite`;

  els.arrowLabel.style.display = 'block';
  const vwNow = vw;
  const onRight = arrow.side === 'left' ? false : arrow.side === 'right' ? true : arrow.left + arrow.size + 70 <= vwNow;
  if (onRight) {
    els.arrowLabel.style.left = `${arrow.left + arrow.size + 4}px`;
    els.arrowLabel.style.right = 'auto';
  } else {
    els.arrowLabel.style.left = 'auto';
    els.arrowLabel.style.right = `${vwNow - arrow.left + 4}px`;
  }
  els.arrowLabel.style.top = `${arrow.top + 11}px`;
}

function measure() {
  if (!state.open || !state.els) return;
  const step = tutorialStep(state.gameKey, state.index);
  const els = state.els;
  const rect = findTargetRect(step);
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  if (!rect) {
    applyPlacement(null);
    return;
  }
  const bubbleW = Math.min(340, Math.max(220, vw - 24));
  const bubbleH = els.bubble.offsetHeight || 150;
  const next = resolveTutorialPlacement({
    rect,
    viewport: { width: vw, height: vh },
    bubble: { width: bubbleW, height: bubbleH },
  });
  applyPlacement(next);
}

// 키보드 가드 — 튜토리얼이 열려 있으면 게임 키(스페이스·화살표·Enter)가 게임에 닿지 않게 막는다.
// (모듈을 일찍 import 하므로 화면 스크립트보다 먼저 등록된다)
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const guard = (e) => {
    if (!state.open) return;
    const t = e.target;
    if (state.els && t && state.els.root.contains(t)) return; // 우리 버튼(Skip·다음)은 그대로 동작
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      finish();
      return;
    }
    // 튜토리얼이 열려 있는 동안에는 게임의 모든 키 입력(스페이스·숫자 보기·WASD…)을 막는다
    e.preventDefault(); e.stopImmediatePropagation();
  };
  window.addEventListener('keydown', guard, true);
  window.addEventListener('keyup', guard, true);
  window.addEventListener('resize', () => { if (state.open) measure(); });
  window.addEventListener('scroll', () => { if (state.open) measure(); }, true);
}
