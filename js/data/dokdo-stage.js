// 🎪 독도는 한글땅 5호(본선) — 독도 앞마당 메인 무대 광장 3D 데이터
// · 설계도(downloads/dokdo-hangul-blueprints/05-dokdo-main-stage.json)의
//   독도 + 한국어 기초 5문항 × 7개국어(KO/EN/JA/ZH/VI/ID/ES)를 그대로 사용 (복수 정답 0 · 정답은 각각 정확히 1개)
// · 실사 배경: assets/dokdo-stage/dokdo_panorama_day.jpg (낮) · dokdo_panorama_sunset.jpg (노을)
//   → 광장 북쪽(−Z) 무대 바로 뒤에 살짝 굽은 커브드 파노라마 월로 크게 세웁니다.

export const DOKDO_STAGE_HALL = {
  minX: -21.6, maxX: 21.6, minZ: -9.1, maxZ: 20.8, // 플레이어 이동 경계
  spawn: { x: 0, z: 10.5, ry: Math.PI },
  stage: { x: 0, z: -6.0, w: 20, d: 7.5, h: 1.3, stairsW: 5.0 },
  panorama: {
    day: './assets/dokdo-stage/dokdo_panorama_day.jpg',
    sunset: './assets/dokdo-stage/dokdo_panorama_sunset.jpg',
    radius: 32, arc: 1.2, centerZ: -27, baseY: 0.2, height: 20.25, // 36.1m × 20.25m (16:9)
  },
};

// 구역 1~5 (본선 문제 5곳) — 이름 7개국어(설계도 원문 그대로)
export const DOKDO_STAGE_ZONES = [
  {
    "no": 1,
    "id": "cliff-backdrop",
    "accent": "#1e9bff",
    "en": "DONGDO · SEODO CLIFF BACKDROP",
    "loc": {
      "ko": "동도·서도 절벽 배경 입구",
      "en": "Dongdo & Seodo Cliff Backdrop",
      "ja": "東島・西島の崖背景入口",
      "zh": "东岛·西岛悬崖背景入口",
      "vi": "Lối vào phông vách đá Dongdo · Seodo",
      "id": "Gerbang Latar Tebing Dongdo & Seodo",
      "es": "Entrada del telón de acantilados Dongdo y Seodo"
    }
  },
  {
    "no": 2,
    "id": "wave-deck",
    "accent": "#0aa5c2",
    "en": "SEA WAVE VIEWING DECK",
    "loc": {
      "ko": "바다 파도 전망 데크",
      "en": "Sea Wave Viewing Deck",
      "ja": "海の波展望デッキ",
      "zh": "海浪观景台",
      "vi": "Sàn ngắm sóng biển",
      "id": "Dek Pandang Ombak Laut",
      "es": "Mirador de las olas del mar"
    }
  },
  {
    "no": 3,
    "id": "led-screen",
    "accent": "#d32f2f",
    "en": "MAIN LED SCREEN · DOKDO IS KOREAN LAND",
    "loc": {
      "ko": "대형 LED 스크린 「독도는 한글땅」",
      "en": "Main LED Screen 'Dokdo is Korean Land'",
      "ja": "大型LEDスクリーン「独島はハングルの地」",
      "zh": "大型LED屏幕“独岛是韩文之地”",
      "vi": "Màn hình LED lớn “Dokdo là đất Hangul”",
      "id": "Layar LED Besar “Dokdo Tanah Hangul”",
      "es": "Pantalla LED gigante «Dokdo es tierra del Hangeul»"
    }
  },
  {
    "no": 4,
    "id": "podium-flag",
    "accent": "#e6a817",
    "en": "AWARDS PODIUM · TAEGUKGI FLAGPOLES",
    "loc": {
      "ko": "중앙 시상식 단상 · 태극기 게양대",
      "en": "Awards Podium & Flagpoles",
      "ja": "中央表彰式壇上・太極旗掲揚台",
      "zh": "中央颁奖台·太极旗旗杆",
      "vi": "Bục trao giải trung tâm · cột cờ Taegeukgi",
      "id": "Podium Penghargaan & Tiang Bendera Taegeukgi",
      "es": "Podio central de premios y mástil de la bandera Taegeukgi"
    }
  },
  {
    "no": 5,
    "id": "photo-cert",
    "accent": "#2e7d32",
    "en": "PHOTO ZONE · HONORARY VISIT CERTIFICATE",
    "loc": {
      "ko": "기념 포토존 · 명예방문인증서 발급대",
      "en": "Photo Zone & Honorary Visit Certificate Desk",
      "ja": "記念フォトゾーン・名誉訪問認証書発給所",
      "zh": "纪念拍照区·名誉访问证书发放处",
      "vi": "Khu chụp ảnh lưu niệm · quầy cấp chứng nhận thăm danh dự",
      "id": "Zona Foto & Meja Sertifikat Kunjungan Kehormatan",
      "es": "Zona de fotos y mostrador del certificado de visita honorífica"
    }
  }
];

// 본선 5문항 — 객관식 4지선다 · 정답은 딱 1개 · 7개국어(설계도 원문 그대로)
export const DOKDO_STAGE_QUESTIONS = [
  {
    "no": 1,
    "zoneId": "cliff-backdrop",
    "category": {
      "ko": "독도의 날",
      "en": "Dokdo Day"
    },
    "question": {
      "ko": "독도의 날은 몇 월 며칠일까요?",
      "en": "On what date is Dokdo Day?",
      "ja": "独島の日は何月何日でしょうか？",
      "zh": "独岛日是哪月哪日？",
      "vi": "Ngày Dokdo là ngày mấy tháng mấy?",
      "id": "Hari Dokdo jatuh pada tanggal berapa?",
      "es": "¿En qué fecha se celebra el Día de Dokdo?"
    },
    "choices": [
      {
        "ko": "10월 25일",
        "en": "October 25",
        "ja": "10月25日",
        "zh": "10月25日",
        "vi": "Ngày 25 tháng 10",
        "id": "25 Oktober",
        "es": "25 de octubre"
      },
      {
        "ko": "3월 1일",
        "en": "March 1",
        "ja": "3月1日",
        "zh": "3月1日",
        "vi": "Ngày 1 tháng 3",
        "id": "1 Maret",
        "es": "1 de marzo"
      },
      {
        "ko": "8월 15일",
        "en": "August 15",
        "ja": "8月15日",
        "zh": "8月15日",
        "vi": "Ngày 15 tháng 8",
        "id": "15 Agustus",
        "es": "15 de agosto"
      },
      {
        "ko": "10월 9일",
        "en": "October 9",
        "ja": "10月9日",
        "zh": "10月9日",
        "vi": "Ngày 9 tháng 10",
        "id": "9 Oktober",
        "es": "9 de octubre"
      }
    ],
    "answerIndex": 0,
    "explanation": {
      "ko": "정답은 10월 25일이에요. 1900년 10월 25일, 대한제국이 독도를 울릉도의 부속 섬으로 알린 날을 기념해서 10월 25일을 독도의 날로 정했어요. 3월 1일은 삼일절, 8월 15일은 광복절, 10월 9일은 한글날이에요.",
      "en": "The answer is October 25. Dokdo Day marks October 25, 1900, when the Korean Empire proclaimed Dokdo as an island belonging to Ulleungdo. March 1 is Independence Movement Day, August 15 is Liberation Day, and October 9 is Hangeul Day.",
      "ja": "正解は10月25日です。1900年10月25日に大韓帝国が独島を鬱陵島の付属する島として知らせた日を記念して、10月25日を独島の日と定めました。3月1日は三一節、8月15日は光復節、10月9日はハングルの日です。",
      "zh": "正确答案是10月25日。1900年10月25日，大韩帝国宣布独岛是郁陵岛的附属岛屿，为了纪念这一天，人们把10月25日定为独岛日。3月1日是独立运动纪念日（三一节），8月15日是光复节，10月9日是韩文日。",
      "vi": "Đáp án đúng là ngày 25 tháng 10. Ngày 25 tháng 10 năm 1900, Đế quốc Đại Hàn đã công bố Dokdo là đảo thuộc Ulleungdo; lấy ngày đó làm Ngày Dokdo. Ngày 1 tháng 3 là Ngày Phong trào độc lập, ngày 15 tháng 8 là Ngày Giải phóng, ngày 9 tháng 10 là Ngày Hangul.",
      "id": "Jawabannya adalah 25 Oktober. Pada 25 Oktober 1900, Kekaisaran Korea mengumumkan bahwa Dokdo adalah pulau yang termasuk wilayah Ulleungdo, dan tanggal itu ditetapkan sebagai Hari Dokdo. Tanggal 1 Maret adalah Hari Gerakan Kemerdekaan, 15 Agustus adalah Hari Kemerdekaan, dan 9 Oktober adalah Hari Hangul.",
      "es": "La respuesta correcta es el 25 de octubre. El 25 de octubre de 1900, el Imperio Coreano proclamó que Dokdo era una isla perteneciente a Ulleungdo, y por eso se celebra el Día de Dokdo. El 1 de marzo es el Día del Movimiento de Independencia, el 15 de agosto es el Día de la Liberación y el 9 de octubre es el Día del Hangeul."
    }
  },
  {
    "no": 2,
    "zoneId": "wave-deck",
    "category": {
      "ko": "대한제국 칙령 제41호",
      "en": "Imperial Edict No. 41"
    },
    "question": {
      "ko": "1900년, 대한제국이 독도를 울릉도의 부속 섬으로 정식 알린 법령의 이름은 무엇일까요?",
      "en": "In 1900, the Korean Empire officially proclaimed Dokdo as an island belonging to Ulleungdo. What was the name of this decree?",
      "ja": "1900年、大韓帝国が独島を鬱陵島の付属する島として正式に知らせた法令の名前は何でしょうか？",
      "zh": "1900年，大韩帝国正式宣布独岛是郁陵岛附属岛屿的法令叫什么？",
      "vi": "Năm 1900, Đế quốc Đại Hàn chính thức công bố Dokdo là đảo thuộc Ulleungdo bằng văn bản pháp lệnh nào?",
      "id": "Pada tahun 1900, Kekaisaran Korea secara resmi mengumumkan Dokdo sebagai pulau milik Ulleungdo melalui peraturan apa?",
      "es": "En 1900, el Imperio Coreano proclamó oficialmente que Dokdo era una isla perteneciente a Ulleungdo. ¿Cómo se llamaba ese decreto?"
    },
    "choices": [
      {
        "ko": "대한제국 칙령 제14호",
        "en": "Imperial Edict No. 14 of the Korean Empire",
        "ja": "大韓帝国勅令第14号",
        "zh": "大韩帝国敕令第14号",
        "vi": "Sắc lệnh số 14 của Đế quốc Đại Hàn",
        "id": "Maklumat Kekaisaran No. 14 Kekaisaran Korea",
        "es": "Decreto imperial n.º 14 del Imperio Coreano"
      },
      {
        "ko": "대한제국 칙령 제41호",
        "en": "Imperial Edict No. 41 of the Korean Empire",
        "ja": "大韓帝国勅令第41号",
        "zh": "大韩帝国敕令第41号",
        "vi": "Sắc lệnh số 41 của Đế quốc Đại Hàn",
        "id": "Maklumat Kekaisaran No. 41 Kekaisaran Korea",
        "es": "Decreto imperial n.º 41 del Imperio Coreano"
      },
      {
        "ko": "대한제국 칙령 제100호",
        "en": "Imperial Edict No. 100 of the Korean Empire",
        "ja": "大韓帝国勅令第100号",
        "zh": "大韩帝国敕令第100号",
        "vi": "Sắc lệnh số 100 của Đế quốc Đại Hàn",
        "id": "Maklumat Kekaisaran No. 100 Kekaisaran Korea",
        "es": "Decreto imperial n.º 100 del Imperio Coreano"
      },
      {
        "ko": "대한제국 칙령 제7호",
        "en": "Imperial Edict No. 7 of the Korean Empire",
        "ja": "大韓帝国勅令第7号",
        "zh": "大韩帝国敕令第7号",
        "vi": "Sắc lệnh số 7 của Đế quốc Đại Hàn",
        "id": "Maklumat Kekaisaran No. 7 Kekaisaran Korea",
        "es": "Decreto imperial n.º 7 del Imperio Coreano"
      }
    ],
    "answerIndex": 1,
    "explanation": {
      "ko": "정답은 대한제국 칙령 제41호예요. 1900년 10월 25일, 대한제국 고종 황제는 칙령 제41호를 반포해 울릉도를 울릉군으로 높이고, 독도를 울릉도의 부속 섬으로 밝혔어요. 그래서 독도는 옛날부터 한국의 섬이었답니다.",
      "en": "The answer is Imperial Edict No. 41 of the Korean Empire. On October 25, 1900, Emperor Gojong issued this edict, raising Ulleungdo to Ulleung County and declaring Dokdo an island belonging to Ulleungdo. This shows that Dokdo has belonged to Korea since long ago.",
      "ja": "正解は大韓帝国勅令第41号です。1900年10月25日、大韓帝国の高宗皇帝は勅令第41号を公布し、鬱陵島を鬱陵郡とし、独島を鬱陵島の付属する島と明らかにしました。こうしたことから、独島は昔から韓国の島であったことがわかります。",
      "zh": "正确答案是大韩帝国敕令第41号。1900年10月25日，大韩帝国高宗皇帝颁布敕令第41号，把郁陵岛升为郁陵郡，并明确独岛是郁陵岛的附属岛屿。由此可见，独岛自古以来就是韩国的岛屿。",
      "vi": "Đáp án đúng là Sắc lệnh số 41 của Đế quốc Đại Hàn. Ngày 25 tháng 10 năm 1900, Hoàng đế Gojong đã ban hành sắc lệnh số 41, nâng Ulleungdo thành Quận Ulleung và xác nhận Dokdo là đảo thuộc Ulleungdo. Điều này cho thấy từ xưa Dokdo đã là đảo của Hàn Quốc.",
      "id": "Jawabannya adalah Maklumat Kekaisaran No. 41 dari Kekaisaran Korea. Pada 25 Oktober 1900, Kaisar Gojong mengeluarkan maklumat tersebut, menaikkan status Ulleungdo menjadi Kabupaten Ulleung dan menegaskan bahwa Dokdo adalah pulau yang termasuk wilayah Ulleungdo. Hal ini menunjukkan bahwa Dokdo sudah sejak lama menjadi pulau Korea.",
      "es": "La respuesta correcta es el decreto imperial n.º 41 del Imperio Coreano. El 25 de octubre de 1900, el emperador Gojong promulgó este decreto, que elevó Ulleungdo a la categoría de condado y declaró que Dokdo era una isla perteneciente a Ulleungdo. Así se demuestra que Dokdo ha sido una isla de Corea desde hace mucho tiempo."
    }
  },
  {
    "no": 3,
    "zoneId": "led-screen",
    "category": {
      "ko": "동도·서도",
      "en": "Dongdo & Seodo"
    },
    "question": {
      "ko": "독도는 큰 두 섬과 작은 바위섬들로 이루어져 있어요. 그 큰 두 섬의 이름은 무엇일까요?",
      "en": "Dokdo is made up of two larger islands and many small rocky islets. What are the names of the two larger islands?",
      "ja": "独島は大きな二つの島と小さな岩島からできています。その大きな二つの島の名前は何でしょうか？",
      "zh": "独岛由两个大岛和许多小岩礁组成。这两个大岛的名字是什么？",
      "vi": "Dokdo gồm hai đảo lớn và nhiều đảo đá nhỏ. Tên của hai đảo lớn đó là gì?",
      "id": "Dokdo terdiri dari dua pulau besar dan banyak pulau batu kecil. Apa nama dua pulau besar itu?",
      "es": "Dokdo está formado por dos islas grandes y muchos islotes de roca pequeños. ¿Cómo se llaman esas dos islas grandes?"
    },
    "choices": [
      {
        "ko": "남도와 북도",
        "en": "Namdo and Bukdo",
        "ja": "南島と北島",
        "zh": "南岛和北岛",
        "vi": "Namdo và Bukdo",
        "id": "Namdo dan Bukdo",
        "es": "Namdo y Bukdo"
      },
      {
        "ko": "큰섬과 작은섬",
        "en": "Keunseom and Jageunseom",
        "ja": "大きな島と小さな島",
        "zh": "大岛和小岛",
        "vi": "Đảo Lớn và Đảo Nhỏ",
        "id": "Pulau Besar dan Pulau Kecil",
        "es": "Isla Grande e Isla Pequeña"
      },
      {
        "ko": "상도와 하도",
        "en": "Sangdo and Hado",
        "ja": "上島と下島",
        "zh": "上岛和下岛",
        "vi": "Sangdo và Hado",
        "id": "Sangdo dan Hado",
        "es": "Sangdo y Hado"
      },
      {
        "ko": "동도와 서도",
        "en": "Dongdo and Seodo",
        "ja": "東島と西島",
        "zh": "东岛和西岛",
        "vi": "Dongdo và Seodo",
        "id": "Dongdo dan Seodo",
        "es": "Dongdo y Seodo"
      }
    ],
    "answerIndex": 3,
    "explanation": {
      "ko": "정답은 동도와 서도예요. 독도의 큰 섬은 동쪽에 있는 동도와 서쪽에 있는 서도예요. 그 밖에도 89개의 작은 바위섬이 함께 있어요.",
      "en": "The answer is Dongdo and Seodo. The two larger islands of Dokdo are Dongdo in the east and Seodo in the west. Along with them, there are 89 small rocky islets.",
      "ja": "正解は東島と西島です。独島の大きな島は、東にある東島と西にある西島です。そのほかにも89の小さな岩島があります。",
      "zh": "正确答案是东岛和西岛。独岛的两个大岛是位于东边的东岛和位于西边的西岛。此外还有89个小岩礁。",
      "vi": "Đáp án đúng là Dongdo và Seodo. Hai đảo lớn của Dokdo là Dongdo ở phía đông và Seodo ở phía tây. Ngoài ra còn có 89 đảo đá nhỏ.",
      "id": "Jawabannya adalah Dongdo dan Seodo. Dua pulau besar Dokdo adalah Dongdo di sebelah timur dan Seodo di sebelah barat. Selain itu masih ada 89 pulau batu kecil.",
      "es": "La respuesta correcta es Dongdo y Seodo. Las dos islas grandes de Dokdo son Dongdo, al este, y Seodo, al oeste. Además, las acompañan 89 pequeños islotes rocosos."
    }
  },
  {
    "no": 4,
    "zoneId": "podium-flag",
    "category": {
      "ko": "한국어 인사",
      "en": "Korean Greetings"
    },
    "question": {
      "ko": "아침에 만난 친구에게 한국어로 인사할 때, 알맞은 말은 무엇일까요?",
      "en": "When you greet a friend you meet in the morning in Korean, what is the right thing to say?",
      "ja": "朝会った友だちに韓国語であいさつするとき、ふさわしい言葉は何でしょうか？",
      "zh": "早上见到朋友用韩语打招呼时，应该说哪句话？",
      "vi": "Khi gặp bạn vào buổi sáng và chào bằng tiếng Hàn, câu nào phù hợp?",
      "id": "Saat menyapa teman yang Anda temui pada pagi hari dalam bahasa Korea, ucapan apa yang tepat?",
      "es": "Cuando saludas en coreano a un amigo al que ves por la mañana, ¿qué se dice?"
    },
    "choices": [
      {
        "ko": "안녕하세요",
        "en": "Annyeonghaseyo (Hello)",
        "ja": "アンニョンハセヨ（こんにちは）",
        "zh": "안녕하세요（Annyeonghaseyo，您好）",
        "vi": "Annyeonghaseyo (Xin chào)",
        "id": "Annyeonghaseyo (Halo)",
        "es": "Annyeonghaseyo (Hola)"
      },
      {
        "ko": "감사합니다",
        "en": "Gamsahamnida (Thank you)",
        "ja": "カムサハムニダ（ありがとうございます）",
        "zh": "감사합니다（Gamsahamnida，谢谢）",
        "vi": "Gamsahamnida (Cảm ơn)",
        "id": "Gamsahamnida (Terima kasih)",
        "es": "Gamsahamnida (Gracias)"
      },
      {
        "ko": "죄송합니다",
        "en": "Joesonghamnida (I'm sorry)",
        "ja": "チェソンハムニダ（申し訳ありません）",
        "zh": "죄송합니다（Joesonghamnida，对不起）",
        "vi": "Joesonghamnida (Xin lỗi)",
        "id": "Joesonghamnida (Maaf)",
        "es": "Joesonghamnida (Lo siento)"
      },
      {
        "ko": "안녕히 주무세요",
        "en": "Annyeonghi jumuseyo (Good night)",
        "ja": "アンニョンヒ チュムセヨ（おやすみなさい）",
        "zh": "안녕히 주무세요（Annyeonghi jumuseyo，晚安）",
        "vi": "Annyeonghi jumuseyo (Chúc ngủ ngon)",
        "id": "Annyeonghi jumuseyo (Selamat tidur)",
        "es": "Annyeonghi jumuseyo (Buenas noches)"
      }
    ],
    "answerIndex": 0,
    "explanation": {
      "ko": "정답은 '안녕하세요'예요. '안녕하세요'는 만난 사람에게 하는 가장 기본 인사말이에요. '감사합니다'는 고마울 때, '죄송합니다'는 미안할 때, '안녕히 주무세요'는 밤에 잠자리에 들 때 하는 말이에요.",
      "en": "The answer is 'Annyeonghaseyo.' It is the most basic greeting when you meet someone. 'Gamsahamnida' means thank you, 'Joesonghamnida' means I'm sorry, and 'Annyeonghi jumuseyo' is what you say before going to sleep at night.",
      "ja": "正解は「アンニョンハセヨ」です。人と会ったときにする最も基本のあいさつです。「カムサハムニダ」はありがとう、「チェソンハムニダ」はごめんなさい、「アンニョンヒ チュムセヨ」は夜に寝るときに言う言葉です。",
      "zh": "正确答案是“안녕하세요（Annyeonghaseyo）”。这是见到别人时最基本的问候语。“감사합니다（Gamsahamnida）”是谢谢，“죄송합니다（Joesonghamnida）”是对不起，“안녕히 주무세요（Annyeonghi jumuseyo）”是晚上睡觉前说的晚安。",
      "vi": "Đáp án đúng là 'Annyeonghaseyo'. Đây là lời chào cơ bản nhất khi gặp ai đó. 'Gamsahamnida' nghĩa là cảm ơn, 'Joesonghamnida' nghĩa là xin lỗi, còn 'Annyeonghi jumuseyo' là câu nói trước khi đi ngủ buổi tối.",
      "id": "Jawabannya adalah 'Annyeonghaseyo'. Ini adalah sapaan paling dasar saat bertemu seseorang. 'Gamsahamnida' berarti terima kasih, 'Joesonghamnida' berarti maaf, dan 'Annyeonghi jumuseyo' diucapkan sebelum tidur malam.",
      "es": "La respuesta correcta es «Annyeonghaseyo». Es el saludo más básico al encontrarse con alguien. «Gamsahamnida» significa gracias, «Joesonghamnida» significa lo siento, y «Annyeonghi jumuseyo» se dice antes de dormir por la noche."
    }
  },
  {
    "no": 5,
    "zoneId": "photo-cert",
    "category": {
      "ko": "한국어 숫자",
      "en": "Korean Numbers"
    },
    "question": {
      "ko": "한국어 고유어 숫자에서 '하나' 다음에 오는 수는 무엇일까요?",
      "en": "In native Korean numbers, which number comes right after 'hana' (one)?",
      "ja": "韓国語の固有数詞で、「ハナ（하나）」の次に来る数は何でしょうか？",
      "zh": "在韩语固有词数字中，“하나（hana，一）”后面紧跟着的数是什么？",
      "vi": "Trong số thuần Hàn, số nào đến ngay sau 'hana' (하나, một)?",
      "id": "Dalam angka asli Korea, bilangan apa yang datang tepat setelah 'hana' (하나, satu)?",
      "es": "En los números nativos coreanos, ¿qué número viene justo después de «hana» (uno)?"
    },
    "choices": [
      {
        "ko": "셋",
        "en": "set (three)",
        "ja": "セッ（셋、3）",
        "zh": "셋（set，三）",
        "vi": "set (셋, ba)",
        "id": "set (셋, tiga)",
        "es": "set (셋, tres)"
      },
      {
        "ko": "넷",
        "en": "net (four)",
        "ja": "ネッ（넷、4）",
        "zh": "넷（net，四）",
        "vi": "net (넷, bốn)",
        "id": "net (넷, empat)",
        "es": "net (넷, cuatro)"
      },
      {
        "ko": "다섯",
        "en": "daseot (five)",
        "ja": "タソッ（다섯、5）",
        "zh": "다섯（daseot，五）",
        "vi": "daseot (다섯, năm)",
        "id": "daseot (다섯, lima)",
        "es": "daseot (다섯, cinco)"
      },
      {
        "ko": "둘",
        "en": "dul (two)",
        "ja": "トゥル（둘、2）",
        "zh": "둘（dul，二）",
        "vi": "dul (둘, hai)",
        "id": "dul (둘, dua)",
        "es": "dul (둘, dos)"
      }
    ],
    "answerIndex": 3,
    "explanation": {
      "ko": "정답은 '둘'이에요. 한국어 고유어 숫자는 하나, 둘, 셋, 넷, 다섯… 순서로 세요. '하나' 다음에는 '둘'이에요. (1=하나, 2=둘, 3=셋, 4=넷, 5=다섯)",
      "en": "The answer is 'dul' (둘). Native Korean numbers go hana, dul, set, net, daseot… So after 'hana' comes 'dul.' (1=hana, 2=dul, 3=set, 4=net, 5=daseot)",
      "ja": "正解は「トゥル（둘）」です。韓国語の固有数詞はハナ、トゥル、セッ、ネッ、タソッ…の順に数えます。「ハナ」の次は「トゥル」です。（1=ハナ、2=トゥル、3=セッ、4=ネッ、5=タソッ）",
      "zh": "正确答案是“둘（dul）”。韩语固有词数字按하나、둘、셋、넷、다섯……的顺序数。“하나”后面是“둘”。（1=하나，2=둘，3=셋，4=넷，5=다섯）",
      "vi": "Đáp án đúng là 'dul' (둘). Số thuần Hàn đếm theo thứ tự hana, dul, set, net, daseot… Vậy sau 'hana' là 'dul'. (1=hana, 2=dul, 3=set, 4=net, 5=daseot)",
      "id": "Jawabannya adalah 'dul' (둘). Angka asli Korea dihitung dengan urutan hana, dul, set, net, daseot… Jadi setelah 'hana' adalah 'dul'. (1=hana, 2=dul, 3=set, 4=net, 5=daseot)",
      "es": "La respuesta correcta es «dul» (둘). Los números nativos coreanos se cuentan en el orden hana, dul, set, net, daseot… Así que después de «hana» viene «dul». (1=hana, 2=dul, 3=set, 4=net, 5=daseot)"
    }
  }
];

export const DOKDO_STAGE_QUESTION_COUNT = DOKDO_STAGE_QUESTIONS.length;

// 광장 주요 포인트 5곳 — 바닥 불빛 화살표가 입구 → Q1 → Q2 → Q3 → Q4 → Q5 순서로 안내합니다.
export const DOKDO_STAGE_SPOTS = [
  { no: 1, zoneId: 'cliff-backdrop', x: 0, z: 1.5, radius: 2.8 },     // 무대 앞 중앙 계단 (동도·서도 파노라마 정면)
  { no: 2, zoneId: 'wave-deck', x: 15.8, z: -8.0, radius: 2.7 },      // 북동쪽 바다 파도 전망 데크 (유리 난간 앞)
  { no: 3, zoneId: 'led-screen', x: -12.4, z: 0.9, radius: 2.7 },     // 무대 왼쪽 앞 (대형 LED 스크린 「독도는 한글땅」 정면)
  { no: 4, zoneId: 'podium-flag', x: -15.2, z: -4.8, radius: 2.7 },   // 서쪽 태극기 게양대 · 시상식 단상 앞
  { no: 5, zoneId: 'photo-cert', x: 12.8, z: 2.0, radius: 2.7 },      // 무대 오른쪽 옆 독도 방문 기념 포토존 아치 앞
];

// 화살표 안내 경로: 입구(스폰) → Q1 → Q2 → Q3 → Q4 → Q5
export const DOKDO_STAGE_GOALS = [
  { from: { x: 0, z: 10.5 }, to: { x: 0, z: 2.75 } },
  { from: { x: 0, z: 1.5 }, to: { x: 15.8, z: -8.0 } },
  { from: { x: 15.8, z: -8.0 }, to: { x: -12.4, z: 0.9 } },
  { from: { x: -12.4, z: 0.9 }, to: { x: -15.2, z: -4.8 } },
  { from: { x: -15.2, z: -4.8 }, to: { x: 12.8, z: 2.0 } },
];
