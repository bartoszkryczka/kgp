// Dane 28 szczytów Korony Gór Polskich: wysokości, położenie, opisy i trasy.
const KGP_PEAKS = [
 {
  "id": "lysica",
  "name": "Łysica",
  "range": "Góry Świętokrzyskie",
  "height": 612,
  "lat": 50.8917,
  "lng": 20.8967,
  "kgp": "gory-swietokrzyskie-lysica",
  "region": "Góry Świętokrzyskie",
  "difficulty": "Łatwy (1/5)",
  "diffLevel": 1,
  "stamp": "Święta Katarzyna – kasa Świętokrzyskiego Parku Narodowego, klasztor lub punkty gastronomiczne przy wejściu na szlak.",
  "desc": "Najniższy szczyt w wykazie Klubu Zdobywców KGP (612 m n.p.m. wg wykazu klubu, 613 m wg opisu w Atlasie KGP; to wierzchołek zachodni – wschodnia Skała Agaty jest nieco wyższa, ale nie prowadzi na nią znakowany szlak). Porośnięty jodłowo-bukową Puszczą Jodłową z charakterystycznymi gołoborzami.",
  "variants": [
   {
    "name": "Święta Katarzyna – pętla",
    "start": "Święta Katarzyna (parking ŚPN)",
    "dist": 5.2,
    "ascent": 245,
    "descent": 245,
    "time": "1h 45m",
    "points": [
     [
      0,
      368,
      "Św. Katarzyna"
     ],
     [
      0.8,
      430,
      "Źródełko św. Franciszka"
     ],
     [
      2.6,
      612,
      "Łysica"
     ],
     [
      4.4,
      430,
      "Źródełko"
     ],
     [
      5.2,
      368,
      "Św. Katarzyna"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Bieliny (Kakonin) – pętla przez Przełęcz św. Mikołaja",
    "start": "Kakonin (Zabytkowa Chałupa)",
    "dist": 7.4,
    "ascent": 315,
    "descent": 315,
    "time": "2h 25m",
    "points": [
     [
      0,
      310,
      "Kakonin"
     ],
     [
      1.9,
      538,
      "Przeł. św. Mikołaja"
     ],
     [
      3.7,
      612,
      "Łysica"
     ],
     [
      5.5,
      538,
      "Przeł. św. Mikołaja"
     ],
     [
      7.4,
      310,
      "Kakonin"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Trzcianka – Święta Katarzyna (przejście)",
    "start": "Trzcianka",
    "dist": 7.6,
    "ascent": 330,
    "descent": 290,
    "time": "2h 30m",
    "oneWay": true,
    "points": [
     [
      0,
      330,
      "Trzcianka"
     ],
     [
      3.6,
      540,
      "Grzbiet Łysogór"
     ],
     [
      5.0,
      612,
      "Łysica"
     ],
     [
      7.6,
      368,
      "Św. Katarzyna"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "sleza",
  "name": "Ślęża",
  "range": "Masyw Ślęży",
  "height": 718,
  "lat": 50.8649,
  "lng": 16.7089,
  "kgp": "sleza",
  "region": "Sudety (Przedgórze Sudeckie)",
  "difficulty": "Łatwy (1/5)",
  "diffLevel": 1,
  "stamp": "Dom Turysty PTTK im. Romana Zmorskiego na szczycie Ślęży lub Dom Turysty „Pod Wieżycą” w Sobótce.",
  "desc": "Samotny, wybitny masyw na Przedgórzu Sudeckim, dawny ośrodek kultów solarnych ze starożytnymi rzeźbami kultowymi (Niedźwiedź, Panna z Rybą). Na szczycie wieża widokowa, kościół i schronisko.",
  "variants": [
   {
    "name": "Przełęcz Tąpadła – pętla (żółty)",
    "start": "Przełęcz Tąpadła",
    "dist": 6.6,
    "ascent": 335,
    "descent": 335,
    "time": "2h 10m",
    "points": [
     [
      0,
      384,
      "Przeł. Tąpadła"
     ],
     [
      1.8,
      540,
      "Rozdroże"
     ],
     [
      3.3,
      718,
      "Ślęża"
     ],
     [
      5,
      510,
      "Droga Piotrowicka"
     ],
     [
      6.6,
      384,
      "Przeł. Tąpadła"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Tąpadła – dłuższa pętla",
    "start": "Przełęcz Tąpadła (parking)",
    "dist": 8.6,
    "ascent": 380,
    "descent": 380,
    "time": "2h 50m",
    "points": [
     [
      0,
      384,
      "Przeł. Tąpadła"
     ],
     [
      2.7,
      560,
      "Stok płd.-wsch."
     ],
     [
      4.3,
      718,
      "Ślęża"
     ],
     [
      6.2,
      520,
      "Stok płd."
     ],
     [
      8.6,
      384,
      "Przeł. Tąpadła"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Dom Turysty Pod Wieżycą (Sobótka) – pętla",
    "start": "Sobótka (Pod Wieżycą)",
    "dist": 9.8,
    "ascent": 530,
    "descent": 530,
    "time": "3h 20m",
    "points": [
     [
      0,
      240,
      "Sobótka"
     ],
     [
      1.6,
      415,
      "Wieżyca"
     ],
     [
      3.4,
      570,
      "Panna z Rybą"
     ],
     [
      4.9,
      718,
      "Ślęża"
     ],
     [
      9.8,
      240,
      "Sobótka"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "skopiec",
  "name": "Skopiec",
  "range": "Góry Kaczawskie",
  "height": 721,
  "lat": 50.9442,
  "lng": 15.885,
  "kgp": "skopiec",
  "region": "Sudety",
  "difficulty": "Łatwy (1/5)",
  "diffLevel": 1,
  "stamp": "Skrzynka z pieczątką na wierzchołku Skopca lub pobliska Przełęcz Komarnicka / punkty w Komarnie i Wojcieszowie.",
  "desc": "Reprezentant Gór Kaczawskich w KGP (lista z 1997 r.; według nowszych pomiarów najwyższe jest Okole, 725 m). Z pobliskiego punktu widokowego pod Baranią Górą rozciąga się rozległa panorama Karkonoszy i Rudaw Janowickich.",
  "variants": [
   {
    "name": "Rozdroże przy Przełęczy Komarnickiej – pętla",
    "start": "Przełęcz Komarnicka",
    "dist": 2.8,
    "ascent": 80,
    "descent": 80,
    "time": "0h 55m",
    "points": [
     [
      0,
      662,
      "Przeł. Komarnicka"
     ],
     [
      0.9,
      705,
      "Pod Baranią"
     ],
     [
      1.4,
      721,
      "Skopiec"
     ],
     [
      2.8,
      662,
      "Przeł. Komarnicka"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Radomierz – pętla",
    "start": "Radomierz",
    "dist": 9.2,
    "ascent": 330,
    "descent": 330,
    "time": "3h 00m",
    "points": [
     [
      0,
      430,
      "Radomierz"
     ],
     [
      3.0,
      630,
      "Podejście grzbietem"
     ],
     [
      4.6,
      721,
      "Skopiec"
     ],
     [
      9.2,
      430,
      "Radomierz"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Wojcieszów – pętla",
    "start": "Wojcieszów",
    "dist": 10.4,
    "ascent": 390,
    "descent": 390,
    "time": "3h 25m",
    "points": [
     [
      0,
      400,
      "Wojcieszów"
     ],
     [
      3.4,
      640,
      "Grzbiet Kaczawski"
     ],
     [
      5.2,
      721,
      "Skopiec"
     ],
     [
      10.4,
      400,
      "Wojcieszów"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Żółty + Niebieski z Komarna",
    "start": "Komarno (parking przy szlaku)",
    "dist": 7.6,
    "ascent": 310,
    "descent": 310,
    "time": "2h 30m",
    "points": [
     [
      0,
      435,
      "Komarno"
     ],
     [
      2.4,
      662,
      "Przeł. Komarnicka"
     ],
     [
      3.8,
      721,
      "Skopiec"
     ],
     [
      5.2,
      662,
      "Przeł. Komarnicka"
     ],
     [
      7.6,
      435,
      "Komarno"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "klodzka-gora",
  "name": "Kłodzka Góra",
  "range": "Góry Bardzkie",
  "height": 757,
  "lat": 50.4517,
  "lng": 16.7531,
  "kgp": "klodzka-gora",
  "region": "Sudety",
  "difficulty": "Łatwy / Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka pod wieżą widokową na szczycie Kłodzkiej Góry lub punkty w Kłodzku i Bardzie.",
  "desc": "Reprezentant Gór Bardzkich w Koronie Gór Polskich (757 m n.p.m. wg wykazu KGP). Nieco wyższa Szeroka Góra leży niespełna 500 m dalej, ale nie prowadzi na nią znakowany szlak. Od 2020 roku na szczycie stoi wysoka na ponad 34 metry stalowa wieża widokowa.",
  "variants": [
   {
    "name": "Pętla z Przełęczy Kłodzkiej",
    "start": "Przełęcz Kłodzka (parking DK46)",
    "dist": 6,
    "ascent": 320,
    "descent": 320,
    "time": "2h 10m",
    "points": [
     [
      0,
      489,
      "Przeł. Kłodzka"
     ],
     [
      3,
      757,
      "Kłodzka Góra"
     ],
     [
      6,
      489,
      "Przeł. Kłodzka"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Łaszczowa – pętla",
    "start": "Przełęcz Łaszczowa",
    "dist": 6.6,
    "ascent": 238,
    "descent": 238,
    "time": "2h 10m",
    "points": [
     [
      0,
      519,
      "Przeł. Łaszczowa"
     ],
     [
      3.3,
      757,
      "Kłodzka Góra"
     ],
     [
      6.6,
      519,
      "Przeł. Łaszczowa"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Kłodzko – dłuższa pętla",
    "start": "Kłodzko (ul. Zajęcza)",
    "dist": 12.4,
    "ascent": 450,
    "descent": 450,
    "time": "4h 05m",
    "points": [
     [
      0,
      320,
      "Kłodzko"
     ],
     [
      2.8,
      503,
      "Kostra"
     ],
     [
      6.2,
      757,
      "Kłodzka Góra"
     ],
     [
      12.4,
      320,
      "Kłodzko"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "chelmiec",
  "name": "Chełmiec",
  "range": "Góry Wałbrzyskie",
  "height": 851,
  "lat": 50.7797,
  "lng": 16.2117,
  "kgp": "chelmiec",
  "region": "Sudety",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Wiata / skrzynka na szczycie Chełmca, wieża widokowa (w sezonie) lub punkty w Boguszowie-Gorcach i Szczawnie-Zdroju.",
  "desc": "Charakterystyczna kopuła powulkaniczna dominująca nad Wałbrzychem i Boguszowem-Gorcami (851 m n.p.m. wg wykazu KGP; według nowszych pomiarów wyższa jest sąsiednia Borowa). Na szczycie murowana wieża widokowa z lat 1887–88 i maszt telekomunikacyjny.",
  "variants": [
   {
    "name": "Boguszów-Gorce – pętla (Droga Krzyżowa)",
    "start": "Boguszów-Gorce (Rynek)",
    "dist": 6.5,
    "ascent": 300,
    "descent": 300,
    "time": "2h 10m",
    "points": [
     [
      0,
      551,
      "Boguszów-Gorce"
     ],
     [
      1.8,
      700,
      "Rosochatka"
     ],
     [
      3.3,
      851,
      "Chełmiec"
     ],
     [
      6.5,
      551,
      "Boguszów-Gorce"
     ]
    ],
    "atlas": true
   },
   {
    "name": "Szczawno-Zdrój – pętla",
    "start": "Szczawno-Zdrój (Park Szwedzki)",
    "dist": 9.6,
    "ascent": 465,
    "descent": 465,
    "time": "3h 15m",
    "points": [
     [
      0,
      410,
      "Szczawno-Zdrój"
     ],
     [
      2.5,
      580,
      "Przeł. pod Chełmcem"
     ],
     [
      4.8,
      851,
      "Chełmiec"
     ],
     [
      9.6,
      410,
      "Szczawno-Zdrój"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Lubomin – pętla",
    "start": "Lubomin",
    "dist": 7.2,
    "ascent": 340,
    "descent": 340,
    "time": "2h 25m",
    "points": [
     [
      0,
      520,
      "Lubomin"
     ],
     [
      2.4,
      700,
      "Stok zach."
     ],
     [
      3.6,
      851,
      "Chełmiec"
     ],
     [
      7.2,
      520,
      "Lubomin"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "biskupia-kopa",
  "name": "Biskupia Kopa",
  "range": "Góry Opawskie",
  "height": 890,
  "lat": 50.2567,
  "lng": 17.4286,
  "kgp": "biskupia-kopa",
  "region": "Sudety",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Schronisko PTTK „Pod Biskupią Kopą” lub zabytkowa kamienna wieża widokowa na szczycie.",
  "desc": "Najwyższy szczyt polskiej części Gór Opawskich i województwa opolskiego, położony na granicy polsko-czeskiej z kamienną wieżą Cesarza Franciszka Józefa z 1898 roku.",
  "variants": [
   {
    "name": "Jarnołtówek przez Bolkówkę",
    "start": "Jarnołtówek (Ziemowit)",
    "dist": 7.8,
    "ascent": 530,
    "descent": 530,
    "time": "2h 55m",
    "points": [
     [
      0,
      360,
      "Jarnołtówek"
     ],
     [
      2.7,
      765,
      "Schronisko PTTK"
     ],
     [
      3.9,
      890,
      "Biskupia Kopa"
     ],
     [
      5.5,
      640,
      "Grzebień"
     ],
     [
      7.8,
      360,
      "Jarnołtówek"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Jarnołtówek przez Piekiełko",
    "start": "Jarnołtówek",
    "dist": 9.0,
    "ascent": 560,
    "descent": 560,
    "time": "3h 15m",
    "points": [
     [
      0,
      360,
      "Jarnołtówek"
     ],
     [
      2.5,
      600,
      "Piekiełko"
     ],
     [
      3.8,
      765,
      "Schronisko PTTK"
     ],
     [
      4.6,
      890,
      "Biskupia Kopa"
     ],
     [
      9.0,
      360,
      "Jarnołtówek"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Pokrzywna przez Gwarkową Perć (drabina)",
    "start": "Pokrzywna",
    "dist": 9.6,
    "ascent": 580,
    "descent": 580,
    "time": "3h 25m",
    "points": [
     [
      0,
      340,
      "Pokrzywna"
     ],
     [
      2.3,
      560,
      "Gwarkowa Perć"
     ],
     [
      4.0,
      765,
      "Schronisko PTTK"
     ],
     [
      4.8,
      890,
      "Biskupia Kopa"
     ],
     [
      9.6,
      340,
      "Pokrzywna"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Żółty z Pokrzywnej przez Srebrną Kopę",
    "start": "Pokrzywna (parking Głębinów)",
    "dist": 11.2,
    "ascent": 615,
    "descent": 615,
    "time": "3h 55m",
    "points": [
     [
      0,
      340,
      "Pokrzywna"
     ],
     [
      2.6,
      641,
      "Zamkowa Góra"
     ],
     [
      4.1,
      785,
      "Srebrna Kopa"
     ],
     [
      5.6,
      890,
      "Biskupia Kopa"
     ],
     [
      11.2,
      340,
      "Pokrzywna"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "lubomir",
  "name": "Lubomir",
  "range": "Beskid Makowski",
  "height": 904,
  "lat": 49.7669,
  "lng": 20.0594,
  "kgp": "lubomir",
  "region": "Karpaty",
  "difficulty": "Łatwy / Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka na szczycie, Obserwatorium Astronomiczne na Lubomirze lub Schronisko PTTK na Kudłaczach.",
  "desc": "Najwyższy szczyt Pasma Lubomira i Łysiny zaliczany w wykazie KGP do Beskidu Makowskiego. Na wierzchołku znajduje się jedyne w Polsce górskie obserwatorium astronomiczne udostępniane turystom.",
  "variants": [
   {
    "name": "Schronisko PTTK na Kudłaczach – pętla",
    "start": "Polana Kudłacze (parking)",
    "dist": 8.8,
    "ascent": 290,
    "descent": 290,
    "time": "2h 45m",
    "points": [
     [
      0,
      730,
      "Kudłacze"
     ],
     [
      2.2,
      891,
      "Łysina"
     ],
     [
      3.3,
      805,
      "Przeł. Sucha"
     ],
     [
      4.4,
      904,
      "Lubomir"
     ],
     [
      8.8,
      730,
      "Kudłacze"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Jaworzyce – pętla",
    "start": "Przełęcz Jaworzyce (Węglówka)",
    "dist": 5,
    "ascent": 335,
    "descent": 335,
    "time": "1h 50m",
    "points": [
     [
      0,
      582,
      "Przeł. Jaworzyce"
     ],
     [
      1.3,
      730,
      "Polana"
     ],
     [
      2.5,
      904,
      "Lubomir"
     ],
     [
      5,
      582,
      "Przeł. Jaworzyce"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Poręba – pętla",
    "start": "Poręba",
    "dist": 10.2,
    "ascent": 520,
    "descent": 520,
    "time": "3h 30m",
    "points": [
     [
      0,
      400,
      "Poręba"
     ],
     [
      3.2,
      650,
      "Stok płn."
     ],
     [
      5.1,
      904,
      "Lubomir"
     ],
     [
      10.2,
      400,
      "Poręba"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "szczeliniec-wielki",
  "name": "Szczeliniec Wielki",
  "range": "Góry Stołowe",
  "height": 919,
  "lat": 50.4844,
  "lng": 16.3411,
  "kgp": "szczeliniec-wielki",
  "region": "Sudety",
  "difficulty": "Łatwy / Skalny labirynt (2/5)",
  "diffLevel": 2,
  "stamp": "Schronisko PTTK „Na Szczelińcu” oraz skrzynka przy wejściu do labiryntu skalnego / punkty w Karłowie.",
  "desc": "Najwyższy szczyt Gór Stołowych ze spektakularnym labiryntem piaskowcowych form skalnych (Wielbłąd, Małpolud, Piekiełko), na który prowadzi 665 historycznych kamiennych stopni.",
  "variants": [
   {
    "name": "Szczeliniec Wielki, parking – pętla (najkrótszy)",
    "start": "Parking pod Szczelińcem",
    "dist": 3.4,
    "ascent": 190,
    "descent": 190,
    "time": "1h 40m",
    "points": [
     [
      0,
      750,
      "Parking"
     ],
     [
      0.9,
      895,
      "Schronisko PTTK"
     ],
     [
      1.6,
      919,
      "Szczeliniec Wielki"
     ],
     [
      2.4,
      860,
      "Labirynt"
     ],
     [
      3.4,
      750,
      "Parking"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Karłów – pętla przez skalny labirynt",
    "start": "Karłów (centrum)",
    "dist": 4.5,
    "ascent": 210,
    "descent": 210,
    "time": "2h 00m",
    "points": [
     [
      0,
      745,
      "Karłów"
     ],
     [
      1.1,
      895,
      "Schronisko PTTK"
     ],
     [
      1.8,
      919,
      "Fotel Pradziada"
     ],
     [
      2.9,
      860,
      "Piekiełko"
     ],
     [
      4.5,
      745,
      "Karłów"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Pusta Ścieżka, parking – pętla",
    "start": "Pusta Ścieżka (parking)",
    "dist": 6.2,
    "ascent": 250,
    "descent": 250,
    "time": "2h 20m",
    "points": [
     [
      0,
      700,
      "Pusta Ścieżka"
     ],
     [
      2.0,
      800,
      "Podejście"
     ],
     [
      3.1,
      919,
      "Szczeliniec Wielki"
     ],
     [
      6.2,
      700,
      "Pusta Ścieżka"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Czerwony z Pasterki na Szczeliniec",
    "start": "Pasterka (Schronisko PTTK)",
    "dist": 6.2,
    "ascent": 260,
    "descent": 260,
    "time": "2h 20m",
    "points": [
     [
      0,
      700,
      "Pasterka"
     ],
     [
      1.7,
      795,
      "Przeł. między Szczelińcami"
     ],
     [
      2.6,
      919,
      "Szczeliniec Wielki"
     ],
     [
      6.2,
      700,
      "Pasterka"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "czupel",
  "name": "Czupel",
  "range": "Beskid Mały",
  "height": 930,
  "lat": 49.7636,
  "lng": 19.1558,
  "kgp": "czupel-2",
  "region": "Karpaty",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka na szczycie Czupla lub Schronisko PTTK na Magurce Wilkowickiej.",
  "desc": "Najwyższy szczyt Beskidu Małego położony we wschodniej odnodze pasma Magurki Wilkowickiej, znany z widoków na Jezioro Międzybrodzkie i Beskid Żywiecki.",
  "variants": [
   {
    "name": "Międzybrodzie Bialskie – pętla",
    "start": "Międzybrodzie Bialskie",
    "dist": 7.8,
    "ascent": 615,
    "descent": 615,
    "time": "3h 10m",
    "points": [
     [
      0,
      325,
      "Międzybrodzie"
     ],
     [
      2.4,
      740,
      "Pod Rogaczem"
     ],
     [
      3.9,
      930,
      "Czupel"
     ],
     [
      7.8,
      325,
      "Międzybrodzie"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Przegibek – pętla przez Magurkę",
    "start": "Przełęcz Przegibek (parking)",
    "dist": 8.6,
    "ascent": 340,
    "descent": 340,
    "time": "2h 45m",
    "points": [
     [
      0,
      663,
      "Przeł. Przegibek"
     ],
     [
      2.3,
      909,
      "Magurka Wilkowicka"
     ],
     [
      4.3,
      930,
      "Czupel"
     ],
     [
      6.3,
      909,
      "Magurka"
     ],
     [
      8.6,
      663,
      "Przeł. Przegibek"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Wilkowice – pętla przez Magurkę Wilkowicką",
    "start": "Wilkowice",
    "dist": 11.0,
    "ascent": 560,
    "descent": 560,
    "time": "3h 45m",
    "points": [
     [
      0,
      420,
      "Wilkowice"
     ],
     [
      3.6,
      909,
      "Magurka Wilkowicka"
     ],
     [
      5.5,
      930,
      "Czupel"
     ],
     [
      11.0,
      420,
      "Wilkowice"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "waligora",
  "name": "Waligóra",
  "range": "Góry Kamienne",
  "height": 934,
  "lat": 50.6808,
  "lng": 16.2781,
  "kgp": "waligora-2",
  "region": "Sudety",
  "difficulty": "Średni / Strome podejście (3/5)",
  "diffLevel": 3,
  "stamp": "Schronisko PTTK „Andrzejówka” na Przełęczy Trzech Dolin oraz skrzynka na szczycie Waligóry.",
  "desc": "Najwyższy szczyt Gór Suchych i całych Gór Kamiennych. Żółty szlak od strony schroniska Andrzejówka słynie z jednego z najbardziej stromych krótkich podejść w Sudetach.",
  "variants": [
   {
    "name": "Schronisko PTTK Andrzejówka – pętla",
    "start": "Schronisko PTTK Andrzejówka",
    "dist": 3.4,
    "ascent": 165,
    "descent": 165,
    "time": "1h 15m",
    "points": [
     [
      0,
      796,
      "Andrzejówka"
     ],
     [
      0.7,
      934,
      "Waligóra (żółty)"
     ],
     [
      1.9,
      850,
      "Rozdroże pod Waligórą"
     ],
     [
      3.4,
      796,
      "Andrzejówka"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Sokołowsko – pętla przez zamek Radosno",
    "start": "Sokołowsko (centrum)",
    "dist": 9.5,
    "ascent": 430,
    "descent": 430,
    "time": "3h 25m",
    "points": [
     [
      0,
      555,
      "Sokołowsko"
     ],
     [
      3.1,
      796,
      "Andrzejówka"
     ],
     [
      3.9,
      934,
      "Waligóra"
     ],
     [
      6.5,
      770,
      "Zamek Radosno"
     ],
     [
      9.5,
      555,
      "Sokołowsko"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Sokołowsko – krótsza pętla",
    "start": "Sokołowsko",
    "dist": 7.4,
    "ascent": 400,
    "descent": 400,
    "time": "2h 40m",
    "points": [
     [
      0,
      555,
      "Sokołowsko"
     ],
     [
      2.6,
      796,
      "Przeł. Trzech Dolin"
     ],
     [
      3.7,
      934,
      "Waligóra"
     ],
     [
      7.4,
      555,
      "Sokołowsko"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "skalnik",
  "name": "Skalnik",
  "range": "Rudawy Janowickie",
  "height": 945,
  "lat": 50.8083,
  "lng": 15.8997,
  "kgp": "skalnik-2",
  "region": "Sudety",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka na wierzchołku Skalnika, punkt widokowy Ostra Mała lub Schronisko PTTK „Czartak” / „Szwajcarka”.",
  "desc": "Najwyższy szczyt Rudaw Janowickich. Kilkaset metrów od zalesionego głównego wierzchołka (945 m) wznosi się skalny punkt widokowy Ostra Mała (935 m) z panoramą na Śnieżkę i Kotlinę Jeleniogórską.",
  "variants": [
   {
    "name": "Czarnów – wariant krótszy",
    "start": "Czarnów (parking przy szlaku)",
    "dist": 5.6,
    "ascent": 245,
    "descent": 245,
    "time": "1h 55m",
    "points": [
     [
      0,
      730,
      "Czarnów"
     ],
     [
      1.9,
      895,
      "Przeł. pod Średnicą"
     ],
     [
      2.8,
      945,
      "Skalnik"
     ],
     [
      5.6,
      730,
      "Czarnów"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Czarnów – wariant dłuższy",
    "start": "Czarnów",
    "dist": 9.0,
    "ascent": 230,
    "descent": 230,
    "time": "3h 00m",
    "points": [
     [
      0,
      730,
      "Czarnów"
     ],
     [
      3.0,
      840,
      "Rozdroże pod Bobrzakiem"
     ],
     [
      4.5,
      945,
      "Skalnik"
     ],
     [
      6.4,
      895,
      "Przeł. pod Średnicą"
     ],
     [
      9.0,
      730,
      "Czarnów"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Z Przełęczy pod Średnicą (najkrótszy)",
    "start": "Przełęcz pod Średnicą",
    "dist": 2.4,
    "ascent": 70,
    "descent": 70,
    "time": "0h 50m",
    "points": [
     [
      0,
      880,
      "Przeł. pod Średnicą"
     ],
     [
      1.2,
      945,
      "Skalnik"
     ],
     [
      2.4,
      880,
      "Przeł. pod Średnicą"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Niebieski z Przełęczy Kowarskiej",
    "start": "Przełęcz Kowarska",
    "dist": 7.4,
    "ascent": 265,
    "descent": 265,
    "time": "2h 20m",
    "points": [
     [
      0,
      727,
      "Przeł. Kowarska"
     ],
     [
      2.1,
      840,
      "Rozdroże pod Bobrzakiem"
     ],
     [
      3.7,
      945,
      "Skalnik + Ostra Mała"
     ],
     [
      7.4,
      727,
      "Przeł. Kowarska"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "jagodna",
  "name": "Jagodna",
  "range": "Góry Bystrzyckie",
  "height": 977,
  "lat": 50.2525,
  "lng": 16.5647,
  "kgp": "jagodna-2",
  "region": "Sudety",
  "difficulty": "Łatwy / Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Schronisko PTTK „Jagodna” na Przełęczy Spalona oraz skrzynka pod wieżą widokową na szczycie.",
  "desc": "Oficjalny szczyt KGP w Górach Bystrzyckich (wierzchołek południowy 977 m z nowoczesną wieżą widokową; sąsiednia Jagodna Północna osiąga 985 m). Bardzo wygodne podejście z Przełęczy Spalona.",
  "variants": [
   {
    "name": "Schronisko PTTK Jagodna – pętla",
    "start": "Przełęcz Spalona (Schronisko Jagodna)",
    "dist": 8.2,
    "ascent": 195,
    "descent": 195,
    "time": "2h 25m",
    "points": [
     [
      0,
      811,
      "Przeł. Spalona"
     ],
     [
      2.2,
      910,
      "Sasanka"
     ],
     [
      3.5,
      985,
      "Jagodna Płn."
     ],
     [
      4.1,
      977,
      "Jagodna (wieża)"
     ],
     [
      8.2,
      811,
      "Przeł. Spalona"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz nad Porębą – pętla",
    "start": "Przełęcz nad Porębą",
    "dist": 8.0,
    "ascent": 250,
    "descent": 250,
    "time": "2h 25m",
    "points": [
     [
      0,
      760,
      "Przeł. nad Porębą"
     ],
     [
      2.4,
      880,
      "Grzbiet"
     ],
     [
      4.0,
      977,
      "Jagodna (wieża)"
     ],
     [
      8.0,
      760,
      "Przeł. nad Porębą"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Schronisko PTTK Jagodna – dłuższa pętla",
    "start": "Przełęcz Spalona (Schronisko Jagodna)",
    "dist": 11.2,
    "ascent": 200,
    "descent": 200,
    "time": "3h 15m",
    "points": [
     [
      0,
      811,
      "Przeł. Spalona"
     ],
     [
      3.4,
      925,
      "Grzbiet"
     ],
     [
      5.6,
      977,
      "Jagodna (wieża)"
     ],
     [
      8.2,
      870,
      "Zejście"
     ],
     [
      11.2,
      811,
      "Przeł. Spalona"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Zielony + Niebieski z Długopola-Zdroju",
    "start": "Długopole-Zdrój",
    "dist": 14.8,
    "ascent": 620,
    "descent": 620,
    "time": "4h 50m",
    "points": [
     [
      0,
      390,
      "Długopole-Zdrój"
     ],
     [
      4.2,
      690,
      "Ponikwa"
     ],
     [
      7.4,
      977,
      "Jagodna"
     ],
     [
      14.8,
      390,
      "Długopole-Zdrój"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "kowadlo",
  "name": "Kowadło",
  "range": "Góry Złote",
  "height": 989,
  "lat": 50.2644,
  "lng": 17.0133,
  "kgp": "kowadlo-2",
  "region": "Sudety",
  "difficulty": "Łatwy / Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka na szczycie Kowadła oraz obiekty gastronomiczno-noclegowe w Bielicach.",
  "desc": "Najwyższy szczyt polskiej części Gór Złotych położony na granicy z Czechami, zaledwie 40 minut drogi od Bielic, często zdobywany podczas jednej wycieczki razem z Rudawcem.",
  "variants": [
   {
    "name": "Bielice, leśniczówka – pętla",
    "start": "Bielice (parking końcowy przy leśniczówce)",
    "dist": 4.4,
    "ascent": 295,
    "descent": 295,
    "time": "1h 45m",
    "points": [
     [
      0,
      695,
      "Bielice"
     ],
     [
      1.3,
      855,
      "Granica PL/CZ"
     ],
     [
      2.2,
      989,
      "Kowadło"
     ],
     [
      4.4,
      695,
      "Bielice"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Bielice, leśniczówka – dublet Kowadło + Rudawiec",
    "start": "Bielice (leśniczówka)",
    "dist": 15.6,
    "ascent": 710,
    "descent": 710,
    "time": "5h 15m",
    "points": [
     [
      0,
      695,
      "Bielice"
     ],
     [
      2.2,
      989,
      "Kowadło"
     ],
     [
      4.4,
      695,
      "Bielice"
     ],
     [
      8.9,
      1005,
      "Iwinka"
     ],
     [
      10,
      1112,
      "Rudawiec"
     ],
     [
      15.6,
      695,
      "Bielice"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Nowy Gierałtów – pętla",
    "start": "Nowy Gierałtów",
    "dist": 12.2,
    "ascent": 480,
    "descent": 480,
    "time": "4h 00m",
    "points": [
     [
      0,
      620,
      "Nowy Gierałtów"
     ],
     [
      3.8,
      880,
      "Grzbiet graniczny"
     ],
     [
      6.1,
      989,
      "Kowadło"
     ],
     [
      12.2,
      620,
      "Nowy Gierałtów"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "lackowa",
  "name": "Lackowa",
  "range": "Beskid Niski",
  "height": 997,
  "lat": 49.4278,
  "lng": 21.1028,
  "kgp": "lackowa-2",
  "region": "Karpaty",
  "difficulty": "Trudny kondycyjnie / Bardzo stromo (4/5)",
  "diffLevel": 4,
  "stamp": "Skrzynka z pieczątką na szczycie Lackowej oraz gospodarstwa agroturystyczne w Izbach i Wysowej-Zdroju.",
  "desc": "Najwyższy po polskiej stronie szczyt Beskidu Niskiego, zwany „Górą Policyjną” (997 m n.p.m.). Zachodnie podejście z Przełęczy Beskid nad Izbami to słynna „Ściana Płaczu” o nachyleniu przekraczającym 35 stopni.",
  "variants": [
   {
    "name": "Wysowa-Zdrój – pętla",
    "start": "Wysowa-Zdrój (cerkiew / parking)",
    "dist": 11.4,
    "ascent": 530,
    "descent": 530,
    "time": "4h 00m",
    "points": [
     [
      0,
      540,
      "Wysowa-Zdrój"
     ],
     [
      3.1,
      797,
      "Cigielka"
     ],
     [
      4.4,
      743,
      "Przeł. Pułaskiego"
     ],
     [
      5.7,
      997,
      "Lackowa"
     ],
     [
      11.4,
      540,
      "Wysowa-Zdrój"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Banica – pętla",
    "start": "Banica",
    "dist": 9.2,
    "ascent": 430,
    "descent": 430,
    "time": "3h 15m",
    "points": [
     [
      0,
      600,
      "Banica"
     ],
     [
      2.8,
      780,
      "Grzbiet graniczny"
     ],
     [
      4.6,
      997,
      "Lackowa"
     ],
     [
      9.2,
      600,
      "Banica"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Ropki – pętla",
    "start": "Ropki",
    "dist": 10.4,
    "ascent": 470,
    "descent": 470,
    "time": "3h 35m",
    "points": [
     [
      0,
      560,
      "Ropki"
     ],
     [
      3.4,
      800,
      "Grzbiet"
     ],
     [
      5.2,
      997,
      "Lackowa"
     ],
     [
      10.4,
      560,
      "Ropki"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Czerwony z Izb przez „Ścianę Płaczu”",
    "start": "Izby (koniec drogi asfaltowej)",
    "dist": 7.6,
    "ascent": 435,
    "descent": 435,
    "time": "2h 55m",
    "points": [
     [
      0,
      585,
      "Izby"
     ],
     [
      2.3,
      644,
      "Przeł. Beskid"
     ],
     [
      3.8,
      997,
      "Lackowa (Ściana Płaczu)"
     ],
     [
      5.3,
      644,
      "Przeł. Beskid"
     ],
     [
      7.6,
      585,
      "Izby"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "wielka-sowa",
  "name": "Wielka Sowa",
  "range": "Góry Sowie",
  "height": 1015,
  "lat": 50.6803,
  "lng": 16.4856,
  "kgp": "wielka-sowa",
  "region": "Sudety",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Zabytkowa wieża widokowa na szczycie Wielkiej Sowy, Schronisko „Sowa” lub Schronisko „Orzeł” na Przełęczy Sokolej.",
  "desc": "Najwyższy szczyt Gór Sowich z odrestaurowaną białą kamienno-żelbetową wieżą widokową z 1906 roku, oferującą dookolną panoramę od Ślęży po Karkonosze i Masyw Śnieżnika.",
  "variants": [
   {
    "name": "Przełęcz Sokola – pętla przez schroniska",
    "start": "Przełęcz Sokola",
    "dist": 6.2,
    "ascent": 270,
    "descent": 270,
    "time": "2h 05m",
    "points": [
     [
      0,
      754,
      "Przeł. Sokola"
     ],
     [
      0.8,
      875,
      "Schronisko Orzeł"
     ],
     [
      2.1,
      900,
      "Schronisko Sowa"
     ],
     [
      3.1,
      1015,
      "Wielka Sowa"
     ],
     [
      6.2,
      754,
      "Przeł. Sokola"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Walimska – pętla",
    "start": "Przełęcz Walimska",
    "dist": 6.8,
    "ascent": 275,
    "descent": 275,
    "time": "2h 15m",
    "points": [
     [
      0,
      750,
      "Przeł. Walimska"
     ],
     [
      1.6,
      972,
      "Mała Sowa"
     ],
     [
      3.4,
      1015,
      "Wielka Sowa"
     ],
     [
      6.8,
      750,
      "Przeł. Walimska"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Sokola – dłuższa pętla",
    "start": "Przełęcz Sokola",
    "dist": 9.0,
    "ascent": 360,
    "descent": 360,
    "time": "2h 55m",
    "points": [
     [
      0,
      754,
      "Przeł. Sokola"
     ],
     [
      3.0,
      900,
      "Grzbiet Sowich"
     ],
     [
      4.5,
      1015,
      "Wielka Sowa"
     ],
     [
      9.0,
      754,
      "Przeł. Sokola"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Żółty z Kamionek",
    "start": "Kamionki (Trzy Buki)",
    "dist": 9.2,
    "ascent": 495,
    "descent": 495,
    "time": "3h 20m",
    "points": [
     [
      0,
      530,
      "Kamionki"
     ],
     [
      2.5,
      810,
      "Stary Wielisław"
     ],
     [
      4.6,
      1015,
      "Wielka Sowa"
     ],
     [
      9.2,
      530,
      "Kamionki"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "wysoka",
  "name": "Wysoka (Wysokie Skałki)",
  "range": "Pieniny",
  "height": 1050,
  "lat": 49.3803,
  "lng": 20.5556,
  "kgp": "wysoka-2",
  "region": "Karpaty",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Budka biletowa przy Wąwozie Homole w Jaworkach, skrzynka na szczycie lub Schronisko pod Durbaszką.",
  "desc": "Najwyższy szczyt całych Pienin położony w Małych Pieninach na granicy ze Słowacją. Skalista kopuła szczytowa zabezpieczona barierkami zapewnia wspaniały widok na Tatry, Babią Górę i pasmo Radziejowej.",
  "variants": [
   {
    "name": "Jaworki – pętla przez Wąwóz Homole",
    "start": "Jaworki (parking Wąwóz Homole)",
    "dist": 7.4,
    "ascent": 495,
    "descent": 495,
    "time": "2h 55m",
    "points": [
     [
      0,
      565,
      "Jaworki"
     ],
     [
      1.2,
      680,
      "Dubantowska Polana"
     ],
     [
      2.6,
      850,
      "Baza pod Wysoką"
     ],
     [
      3.7,
      1050,
      "Wysoka"
     ],
     [
      7.4,
      565,
      "Jaworki"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Szlachtowa – Jaworki (przejście)",
    "start": "Szlachtowa",
    "dist": 9.2,
    "ascent": 560,
    "descent": 515,
    "time": "3h 30m",
    "oneWay": true,
    "points": [
     [
      0,
      520,
      "Szlachtowa"
     ],
     [
      3.4,
      880,
      "Durbaszka"
     ],
     [
      5.2,
      1050,
      "Wysoka"
     ],
     [
      7.6,
      680,
      "Wąwóz Homole"
     ],
     [
      9.2,
      565,
      "Jaworki"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Jaworki – pętla grzbietem Małych Pienin",
    "start": "Jaworki (arena / parking)",
    "dist": 11.2,
    "ascent": 540,
    "descent": 540,
    "time": "3h 50m",
    "points": [
     [
      0,
      570,
      "Jaworki"
     ],
     [
      2.9,
      880,
      "Schronisko pod Durbaszką"
     ],
     [
      3.8,
      942,
      "Durbaszka"
     ],
     [
      5.6,
      1050,
      "Wysoka"
     ],
     [
      9.5,
      680,
      "Homole"
     ],
     [
      11.2,
      570,
      "Jaworki"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "orlica",
  "name": "Orlica",
  "range": "Góry Orlickie",
  "height": 1084,
  "lat": 50.3533,
  "lng": 16.3608,
  "kgp": "orlica-2",
  "region": "Sudety",
  "difficulty": "Łatwy (1/5)",
  "diffLevel": 1,
  "stamp": "Skrzynka pod wieżą widokową na szczycie Orlicy oraz obiekty noclegowe w Zieleńcu (np. Schronisko PTTK Orlica).",
  "desc": "Najwyższy szczyt polskiej części Gór Orlickich i całego pasma Sudetów Środkowych. Na wierzchołku stoi drewniano-stalowa wieża widokowa z 2020 roku oraz pomnik upamiętniający pobyt Fryderyka Chopina.",
  "variants": [
   {
    "name": "Zieleniec – pętla przez Schronisko PTTK Orlica",
    "start": "Zieleniec (kościół / PTTK Orlica)",
    "dist": 7.2,
    "ascent": 245,
    "descent": 245,
    "time": "2h 20m",
    "points": [
     [
      0,
      880,
      "Zieleniec Centrum"
     ],
     [
      2.1,
      965,
      "Kamień Rübartscha"
     ],
     [
      3.6,
      1084,
      "Orlica"
     ],
     [
      7.2,
      880,
      "Zieleniec Centrum"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Kamień Rübartscha – pętla (najkrótszy)",
    "start": "Zieleniec (Przełęcz pod Orlicą)",
    "dist": 3.8,
    "ascent": 140,
    "descent": 140,
    "time": "1h 15m",
    "points": [
     [
      0,
      955,
      "Zieleniec (parking)"
     ],
     [
      1,
      1025,
      "Granica PL/CZ"
     ],
     [
      1.9,
      1084,
      "Orlica"
     ],
     [
      3.8,
      955,
      "Zieleniec"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Olešnice v Orlických horách – pętla (CZ)",
    "start": "Olešnice v Orlických horách",
    "dist": 12.4,
    "ascent": 450,
    "descent": 450,
    "time": "3h 50m",
    "points": [
     [
      0,
      650,
      "Olešnice"
     ],
     [
      4.0,
      920,
      "Masarykova chata"
     ],
     [
      6.2,
      1084,
      "Orlica"
     ],
     [
      12.4,
      650,
      "Olešnice"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "rudawiec",
  "name": "Rudawiec",
  "range": "Góry Bialskie",
  "height": 1106,
  "lat": 50.245,
  "lng": 16.9767,
  "kgp": "rudawiec-2",
  "region": "Sudety",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Skrzynka na szczycie Rudawca oraz punkty w Bielicach.",
  "desc": "Oficjalny reprezentant Gór Bialskich w KGP (1106 m n.p.m. wg wykazu klubu; w Górach Bialskich wyższe są m.in. Postawna i Brusek, ale nie prowadzi na nie znakowany szlak). Szlak prowadzi przez cenny rezerwat Puszczy Śnieżnej Białki.",
  "variants": [
   {
    "name": "Bielice – pętla przez Puszczę Śnieżnej Białki",
    "start": "Bielice (leśniczówka)",
    "dist": 11.2,
    "ascent": 430,
    "descent": 430,
    "time": "3h 40m",
    "points": [
     [
      0,
      695,
      "Bielice"
     ],
     [
      3.6,
      1005,
      "Iwinka"
     ],
     [
      4.5,
      1030,
      "Puszcza Śnieżnej Białki"
     ],
     [
      5.6,
      1106,
      "Rudawiec"
     ],
     [
      11.2,
      695,
      "Bielice"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Płoszczyna – pętla",
    "start": "Przełęcz Płoszczyna",
    "dist": 10.4,
    "ascent": 330,
    "descent": 330,
    "time": "3h 15m",
    "points": [
     [
      0,
      817,
      "Przeł. Płoszczyna"
     ],
     [
      3.6,
      1000,
      "Grzbiet graniczny"
     ],
     [
      5.2,
      1106,
      "Rudawiec"
     ],
     [
      10.4,
      817,
      "Przeł. Płoszczyna"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Bielice, leśniczówka – pętla wzdłuż granicy",
    "start": "Bielice (leśniczówka)",
    "dist": 13.0,
    "ascent": 470,
    "descent": 470,
    "time": "4h 10m",
    "points": [
     [
      0,
      695,
      "Bielice"
     ],
     [
      4.6,
      1000,
      "Grzbiet graniczny"
     ],
     [
      6.5,
      1106,
      "Rudawiec"
     ],
     [
      13.0,
      695,
      "Bielice"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Z Nowego Gierałtowa przez Przełęcz Suchą",
    "start": "Nowy Gierałtów",
    "dist": 14.5,
    "ascent": 560,
    "descent": 560,
    "time": "4h 45m",
    "points": [
     [
      0,
      620,
      "Nowy Gierałtów"
     ],
     [
      4.2,
      1002,
      "Przeł. Sucha"
     ],
     [
      7.2,
      1106,
      "Rudawiec"
     ],
     [
      14.5,
      620,
      "Nowy Gierałtów"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "wysoka-kopa",
  "name": "Wysoka Kopa",
  "range": "Góry Izerskie",
  "height": 1126,
  "lat": 50.8503,
  "lng": 15.4203,
  "kgp": "wysoka-kopa",
  "region": "Sudety",
  "warn": "UWAGA: obszar szczytowy jest od listopada 2021 wyłączony z ruchu turystycznego (ochrona cietrzewia) – nie wchodź na właściwy wierzchołek. Zdjęcie do KGP robi się przy klubowej tabliczce na Głównym Szlaku Sudeckim.",
  "difficulty": "Średni (2/5)",
  "diffLevel": 2,
  "stamp": "Klubowa tabliczka z pieczątką (rogacz) stoi na Głównym Szlaku Sudeckim, niespełna 400 m od wiaty turystycznej – nie na właściwym wierzchołku.",
  "desc": "Najwyższy szczyt Gór Izerskich w polskiej części Sudetów. UWAGA: obszar szczytowy jest od listopada 2021 wyłączony z ruchu turystycznego (ochrona cietrzewia) – nie wchodź na właściwy wierzchołek. Zdjęcie do KGP robi się przy klubowej tabliczce na Głównym Szlaku Sudeckim.",
  "variants": [
   {
    "name": "Szklarska Poręba, skrzyżowanie – pętla",
    "start": "Szklarska Poręba",
    "dist": 15.0,
    "ascent": 480,
    "descent": 480,
    "time": "4h 45m",
    "points": [
     [
      0,
      680,
      "Szklarska Poręba"
     ],
     [
      5.0,
      1000,
      "Kopalnia Stanisław"
     ],
     [
      7.5,
      1126,
      "Wysoka Kopa (tabliczka KGP)"
     ],
     [
      15.0,
      680,
      "Szklarska Poręba"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Rozdroże Izerskie – pętla",
    "start": "Rozdroże Izerskie (parking DW358)",
    "dist": 10.6,
    "ascent": 375,
    "descent": 375,
    "time": "3h 25m",
    "points": [
     [
      0,
      767,
      "Rozdroże Izerskie"
     ],
     [
      3.5,
      1055,
      "Rozdroże pod Kopą"
     ],
     [
      5.3,
      1126,
      "Wysoka Kopa (tabliczka KGP)"
     ],
     [
      7.1,
      1055,
      "Rozdroże pod Kopą"
     ],
     [
      10.6,
      767,
      "Rozdroże Izerskie"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Jakuszyce – pętla (GSS)",
    "start": "Szklarska Poręba – Jakuszyce",
    "dist": 16.8,
    "ascent": 330,
    "descent": 330,
    "time": "4h 55m",
    "points": [
     [
      0,
      886,
      "Jakuszyce"
     ],
     [
      5.8,
      1080,
      "Kopalnia Stanisław"
     ],
     [
      8.4,
      1126,
      "Wysoka Kopa (tabliczka KGP)"
     ],
     [
      16.8,
      886,
      "Jakuszyce"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "mogielica",
  "name": "Mogielica",
  "range": "Beskid Wyspowy",
  "height": 1171,
  "lat": 49.6553,
  "lng": 20.2767,
  "kgp": "mogielica",
  "region": "Karpaty",
  "difficulty": "Średni (3/5)",
  "diffLevel": 3,
  "stamp": "Skrzynka pod wieżą widokową na szczycie Mogielicy lub punkty na Przełęczy Rydza-Śmigłego (Chyszówki).",
  "desc": "Najwyższy szczyt („Królowa”) Beskidu Wyspowego (1171 m n.p.m. wg wykazu KGP). Nowa stalowa wieża widokowa oraz rozległa Polana Stumorgowa gwarantują jedne z najlepszych panoram na Tatry i Gorce.",
  "variants": [
   {
    "name": "Przełęcz E. Rydza-Śmigłego – pętla",
    "start": "Przełęcz Rydza-Śmigłego (Chyszówki)",
    "dist": 6.8,
    "ascent": 475,
    "descent": 475,
    "time": "2h 40m",
    "points": [
     [
      0,
      700,
      "Przeł. Rydza-Śmigłego"
     ],
     [
      1.9,
      980,
      "Wyśnikówka"
     ],
     [
      3.4,
      1171,
      "Mogielica"
     ],
     [
      6.8,
      700,
      "Przeł. Rydza-Śmigłego"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz E. Rydza-Śmigłego – pętla przez polanę Wyśnikówka",
    "start": "Przełęcz Rydza-Śmigłego",
    "dist": 9.0,
    "ascent": 520,
    "descent": 520,
    "time": "3h 15m",
    "points": [
     [
      0,
      700,
      "Przeł. Rydza-Śmigłego"
     ],
     [
      2.4,
      980,
      "Wyśnikówka"
     ],
     [
      4.5,
      1171,
      "Mogielica"
     ],
     [
      9.0,
      700,
      "Przeł. Rydza-Śmigłego"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Jurków – pętla przez Polanę Stumorgową",
    "start": "Jurków (centrum)",
    "dist": 12.2,
    "ascent": 645,
    "descent": 645,
    "time": "4h 20m",
    "points": [
     [
      0,
      540,
      "Jurków"
     ],
     [
      4.8,
      1171,
      "Mogielica"
     ],
     [
      6.3,
      1080,
      "Polana Stumorgowa"
     ],
     [
      8.4,
      780,
      "Przeł. Przysłopek"
     ],
     [
      12.2,
      540,
      "Jurków"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "skrzyczne",
  "name": "Skrzyczne",
  "range": "Beskid Śląski",
  "height": 1257,
  "lat": 49.6844,
  "lng": 19.0303,
  "kgp": "skrzyczne-2",
  "region": "Karpaty",
  "difficulty": "Średni (3/5)",
  "diffLevel": 3,
  "stamp": "Schronisko PTTK na Skrzycznem.",
  "desc": "Najwyższy szczyt Beskidu Śląskiego z charakterystycznym 87-metrowym masztem RTV i schroniskiem PTTK. Wspaniały punkt widokowy na Kotlinę Żywiecką, Babią Górę, Pilsko i Tatry.",
  "variants": [
   {
    "name": "Szczyrk – pętla",
    "start": "Szczyrk (dolna stacja / centrum)",
    "dist": 10.6,
    "ascent": 735,
    "descent": 735,
    "time": "4h 05m",
    "points": [
     [
      0,
      530,
      "Szczyrk"
     ],
     [
      2.9,
      915,
      "Hala Jaworzyna"
     ],
     [
      5.1,
      1257,
      "Skrzyczne"
     ],
     [
      8,
      885,
      "Becyrk"
     ],
     [
      10.6,
      530,
      "Szczyrk"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Salmopolska – Malinowska Skała – Skrzyczne",
    "start": "Przełęcz Salmopolska (Biały Krzyż)",
    "dist": 14.4,
    "ascent": 323,
    "descent": 323,
    "time": "4h 40m",
    "points": [
     [
      0,
      934,
      "Biały Krzyż"
     ],
     [
      2.7,
      1115,
      "Malinów"
     ],
     [
      4.1,
      1152,
      "Malinowska Skała"
     ],
     [
      5.8,
      1211,
      "Małe Skrzyczne"
     ],
     [
      7.2,
      1257,
      "Skrzyczne"
     ],
     [
      14.4,
      934,
      "Biały Krzyż"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Lipowa, Ostre – pętla",
    "start": "Lipowa (Ostre)",
    "dist": 9.4,
    "ascent": 740,
    "descent": 740,
    "time": "3h 50m",
    "points": [
     [
      0,
      520,
      "Lipowa Ostre"
     ],
     [
      2.6,
      860,
      "Stok płn."
     ],
     [
      4.7,
      1257,
      "Skrzyczne"
     ],
     [
      9.4,
      520,
      "Lipowa Ostre"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "radziejowa",
  "name": "Radziejowa",
  "range": "Beskid Sądecki",
  "height": 1262,
  "lat": 49.4494,
  "lng": 20.6044,
  "kgp": "radziejowa-2",
  "region": "Karpaty",
  "difficulty": "Średni (3/5)",
  "diffLevel": 3,
  "stamp": "Skrzynka pod wieżą widokową na szczycie Radziejowej lub Schronisko PTTK na Przehybie / Bacówka na Obidzy.",
  "desc": "Najwyższy szczyt Beskidu Sądeckiego (w wykazie KGP 1262 m n.p.m., geodezyjnie 1266 m). Na wierzchołku wznosi się ponad 20-metrowa drewniana wieża widokowa wybudowana na nowo w 2020 roku.",
  "variants": [
   {
    "name": "Jaworki – pętla",
    "start": "Jaworki",
    "dist": 13.2,
    "ascent": 720,
    "descent": 720,
    "time": "4h 40m",
    "points": [
     [
      0,
      570,
      "Jaworki"
     ],
     [
      3.6,
      931,
      "Przeł. Gromadzka"
     ],
     [
      6.6,
      1262,
      "Radziejowa"
     ],
     [
      13.2,
      570,
      "Jaworki"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Przełęcz Gromadzka (Obidza) – pętla",
    "start": "Obidza (parking pod Bacówką)",
    "dist": 9.8,
    "ascent": 430,
    "descent": 430,
    "time": "3h 25m",
    "points": [
     [
      0,
      931,
      "Przeł. Gromadzka"
     ],
     [
      2.1,
      1095,
      "Wielki Rogacz"
     ],
     [
      3.3,
      1143,
      "Przeł. Żłobki"
     ],
     [
      4.9,
      1262,
      "Radziejowa"
     ],
     [
      9.8,
      931,
      "Przeł. Gromadzka"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Piwniczna-Zdrój – pętla",
    "start": "Piwniczna-Zdrój",
    "dist": 18.0,
    "ascent": 900,
    "descent": 900,
    "time": "6h 00m",
    "points": [
     [
      0,
      380,
      "Piwniczna-Zdrój"
     ],
     [
      6.0,
      900,
      "Grzbiet"
     ],
     [
      9.0,
      1262,
      "Radziejowa"
     ],
     [
      18.0,
      380,
      "Piwniczna-Zdrój"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Niebieski + Czerwony z Rytra (Roztoka Ryterska)",
    "start": "Roztoka Ryterska (parking leśny)",
    "dist": 13.6,
    "ascent": 745,
    "descent": 745,
    "time": "4h 55m",
    "points": [
     [
      0,
      560,
      "Roztoka Ryterska"
     ],
     [
      4.2,
      1143,
      "Przeł. Żłobki"
     ],
     [
      5.8,
      1262,
      "Radziejowa"
     ],
     [
      8.6,
      1090,
      "Mały Rogacz"
     ],
     [
      13.6,
      560,
      "Roztoka Ryterska"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "turbacz",
  "name": "Turbacz",
  "range": "Gorce",
  "height": 1310,
  "lat": 49.5428,
  "lng": 20.1114,
  "kgp": "turbacz-2",
  "region": "Karpaty",
  "difficulty": "Średni (3/5)",
  "diffLevel": 3,
  "stamp": "Schronisko PTTK na Turbaczu (500 m poniżej głównego wierzchołka z obeliskiem).",
  "desc": "Najwyższy szczyt Gorców położony w centralnym zworniku pasma. Rozległe hale (Długa, Wolnica) wokół monumentalnego kamiennego schroniska PTTK słyną z wiosennych krokusów i widoku na całą grań Tatr.",
  "variants": [
   {
    "name": "Nowy Targ, Oleksówki – pętla",
    "start": "Nowy Targ – Kowaniec (pętla)",
    "dist": 15.4,
    "ascent": 645,
    "descent": 645,
    "time": "4h 55m",
    "points": [
     [
      0,
      690,
      "Kowaniec"
     ],
     [
      3.6,
      1050,
      "Bukowina Miejska"
     ],
     [
      7.1,
      1282,
      "Schronisko PTTK"
     ],
     [
      7.7,
      1310,
      "Turbacz"
     ],
     [
      11.5,
      1035,
      "Polana Rusnakowa"
     ],
     [
      15.4,
      690,
      "Kowaniec"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Koninki – pętla przez Obidowiec",
    "start": "Koninki (Hucisko – dolna stacja)",
    "dist": 14.2,
    "ascent": 695,
    "descent": 695,
    "time": "4h 45m",
    "points": [
     [
      0,
      650,
      "Koninki"
     ],
     [
      2.9,
      990,
      "Tobołów"
     ],
     [
      5.2,
      1106,
      "Obidowiec"
     ],
     [
      7.1,
      1310,
      "Turbacz"
     ],
     [
      14.2,
      650,
      "Koninki"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Łopuszna – pętla",
    "start": "Łopuszna",
    "dist": 15.2,
    "ascent": 680,
    "descent": 680,
    "time": "5h 00m",
    "points": [
     [
      0,
      640,
      "Łopuszna"
     ],
     [
      4.8,
      1000,
      "Grzbiet"
     ],
     [
      7.6,
      1310,
      "Turbacz"
     ],
     [
      15.2,
      640,
      "Łopuszna"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Czerwony (GSB) z Przełęczy Knurowskiej",
    "start": "Przełęcz Knurowska",
    "dist": 16.6,
    "ascent": 585,
    "descent": 585,
    "time": "5h 15m",
    "points": [
     [
      0,
      846,
      "Przeł. Knurowska"
     ],
     [
      4.4,
      1211,
      "Kiczora"
     ],
     [
      6.2,
      1240,
      "Hala Długa"
     ],
     [
      8.3,
      1310,
      "Turbacz"
     ],
     [
      16.6,
      846,
      "Przeł. Knurowska"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "tarnica",
  "name": "Tarnica",
  "range": "Bieszczady",
  "height": 1346,
  "lat": 49.0747,
  "lng": 22.7264,
  "kgp": "tarnica-2",
  "region": "Karpaty",
  "difficulty": "Średni (3/5)",
  "diffLevel": 3,
  "stamp": "Punkt Informacji i Kasa Bieszczadzkiego Parku Narodowego w Wołosatem lub Ustrzykach Górnych.",
  "desc": "Najwyższy szczyt polskich Bieszczadów, rozpoznawalny po stalowym krzyżu papieskim na skalistym wierzchołku wznoszącym się 500 metrów ponad dolinę Wołosatki i połoniny Szerokiego Wierchu.",
  "variants": [
   {
    "name": "Wołosate przez Halicz",
    "start": "Wołosate",
    "dist": 19.4,
    "ascent": 980,
    "descent": 980,
    "time": "6h 30m",
    "points": [
     [
      0,
      735,
      "Wołosate"
     ],
     [
      6.2,
      1280,
      "Rozsypaniec"
     ],
     [
      8.6,
      1333,
      "Halicz"
     ],
     [
      12.8,
      1160,
      "Przeł. Goprowska"
     ],
     [
      14.8,
      1346,
      "Tarnica"
     ],
     [
      19.4,
      735,
      "Wołosate"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Ustrzyki Górne przez Tarnicę i Wołosate (przejście)",
    "start": "Ustrzyki Górne",
    "dist": 13.5,
    "ascent": 750,
    "descent": 670,
    "time": "4h 45m",
    "points": [
     [
      0,
      655,
      "Ustrzyki Górne"
     ],
     [
      4.8,
      1268,
      "Szeroki Wierch"
     ],
     [
      6.8,
      1275,
      "Przeł. pod Tarnicą"
     ],
     [
      7.3,
      1346,
      "Tarnica"
     ],
     [
      13.5,
      735,
      "Wołosate"
     ]
    ],
    "oneWay": true,
    "est": true,
    "atlas": true
   },
   {
    "name": "Muczne przez Bukowe Berdo – pętla",
    "start": "Muczne",
    "dist": 22.0,
    "ascent": 800,
    "descent": 800,
    "time": "7h 30m",
    "points": [
     [
      0,
      650,
      "Muczne"
     ],
     [
      5.5,
      1201,
      "Bukowe Berdo"
     ],
     [
      9.5,
      1335,
      "Krzemień"
     ],
     [
      11.0,
      1346,
      "Tarnica"
     ],
     [
      22.0,
      650,
      "Muczne"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Niebieski szlak z Wołosatego (najkrótszy)",
    "start": "Wołosate (parking BdPN)",
    "dist": 9.2,
    "ascent": 625,
    "descent": 625,
    "time": "3h 30m",
    "points": [
     [
      0,
      735,
      "Wołosate"
     ],
     [
      2.6,
      1050,
      "Wiata"
     ],
     [
      4.1,
      1275,
      "Przeł. pod Tarnicą"
     ],
     [
      4.6,
      1346,
      "Tarnica"
     ],
     [
      9.2,
      735,
      "Wołosate"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "snieznik",
  "name": "Śnieżnik",
  "range": "Masyw Śnieżnika",
  "height": 1425,
  "lat": 50.2075,
  "lng": 16.8472,
  "kgp": "snieznik-2",
  "region": "Sudety",
  "difficulty": "Średni / Wymagający (3/5)",
  "diffLevel": 3,
  "stamp": "Schronisko PTTK „Na Śnieżniku” im. Zbigniewa Fastnachta oraz skrzynka przy wieży widokowej.",
  "desc": "Najwyższy szczyt polskich Sudetów Wschodnich o alpejskiej, bezleśnej kopule szczytowej, zwieńczonej nową stalowo-szklaną wieżą widokową otwartą w 2022 roku.",
  "variants": [
   {
    "name": "Międzygórze – pętla",
    "start": "Międzygórze (parking przy szlabanie)",
    "dist": 12.8,
    "ascent": 775,
    "descent": 775,
    "time": "4h 40m",
    "points": [
     [
      0,
      660,
      "Międzygórze"
     ],
     [
      4.6,
      1218,
      "Schronisko na Śnieżniku"
     ],
     [
      6.4,
      1425,
      "Śnieżnik"
     ],
     [
      8.2,
      1218,
      "Schronisko"
     ],
     [
      12.8,
      660,
      "Międzygórze"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Kletno – pętla",
    "start": "Kletno (parking główny)",
    "dist": 12.2,
    "ascent": 730,
    "descent": 730,
    "time": "4h 25m",
    "points": [
     [
      0,
      700,
      "Kletno"
     ],
     [
      1.7,
      800,
      "Jaskinia Niedźwiedzia"
     ],
     [
      4.5,
      1218,
      "Schronisko PTTK"
     ],
     [
      6.1,
      1425,
      "Śnieżnik"
     ],
     [
      12.2,
      700,
      "Kletno"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Bolesławów – pętla",
    "start": "Bolesławów",
    "dist": 15.0,
    "ascent": 760,
    "descent": 760,
    "time": "5h 00m",
    "points": [
     [
      0,
      690,
      "Bolesławów"
     ],
     [
      4.6,
      1100,
      "Stok wsch."
     ],
     [
      7.5,
      1425,
      "Śnieżnik"
     ],
     [
      15.0,
      690,
      "Bolesławów"
     ]
    ],
    "est": true,
    "atlas": true
   }
  ]
 },
 {
  "id": "sniezka",
  "name": "Śnieżka",
  "range": "Karkonosze",
  "height": 1603,
  "lat": 50.7361,
  "lng": 15.7397,
  "kgp": "sniezka-2",
  "region": "Sudety",
  "difficulty": "Wymagający / Wietrznie (4/5)",
  "diffLevel": 4,
  "stamp": "Schronisko Górskie „Dom Śląski” na Równi pod Śnieżką lub punkty na szczycie (Obserwatorium / Poczta Czeska).",
  "desc": "Najwyższy szczyt Karkonoszy i całych Sudetów (1603 m n.p.m. wg wykazu KGP). Słynie z huraganowych wiatrów, alpejskiego mikroklimatu i dysków Obserwatorium IMGW.",
  "variants": [
   {
    "name": "Pętla z Karpacza przez Kocioł Łomniczki (sezonowa – zamknięta zimą)",
    "start": "Karpacz – Biały Jar / Orlinek",
    "dist": 13.6,
    "ascent": 845,
    "descent": 845,
    "time": "5h 10m",
    "points": [
     [
      0,
      795,
      "Karpacz Orlinek"
     ],
     [
      2.8,
      1002,
      "Schronisko Nad Łomniczką"
     ],
     [
      5.4,
      1400,
      "Dom Śląski"
     ],
     [
      6.6,
      1603,
      "Śnieżka"
     ],
     [
      13.6,
      795,
      "Karpacz Orlinek"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Od Świątyni Wang do Karpacza (sezonowa)",
    "start": "Karpacz Górny – Świątynia Wang",
    "dist": 18.2,
    "ascent": 830,
    "descent": 830,
    "time": "6h 00m",
    "points": [
     [
      0,
      885,
      "Wang"
     ],
     [
      3.3,
      1000,
      "Polana"
     ],
     [
      4.8,
      1195,
      "Samotnia"
     ],
     [
      5.7,
      1258,
      "Strzecha Akademicka"
     ],
     [
      7.9,
      1400,
      "Dom Śląski"
     ],
     [
      9.1,
      1603,
      "Śnieżka"
     ],
     [
      18.2,
      885,
      "Wang"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Pętla z Pec pod Sněžkou przez Obří důl (CZ)",
    "start": "Pec pod Sněžkou",
    "dist": 13.4,
    "ascent": 880,
    "descent": 880,
    "time": "5h 00m",
    "points": [
     [
      0,
      830,
      "Pec pod Sněžkou"
     ],
     [
      4.4,
      1000,
      "Obří důl"
     ],
     [
      6.2,
      1400,
      "Dom Śląski"
     ],
     [
      6.9,
      1603,
      "Śnieżka"
     ],
     [
      9.0,
      1390,
      "Růžohorky"
     ],
     [
      13.4,
      830,
      "Pec pod Sněžkou"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Czarny przez Kopę z Karpacza (Śląska Droga)",
    "start": "Karpacz – dolna stacja Kopa",
    "dist": 12.2,
    "ascent": 820,
    "descent": 820,
    "time": "4h 45m",
    "points": [
     [
      0,
      800,
      "Karpacz Kopa"
     ],
     [
      4,
      1375,
      "Kopa"
     ],
     [
      5,
      1400,
      "Dom Śląski"
     ],
     [
      6.1,
      1603,
      "Śnieżka"
     ],
     [
      12.2,
      800,
      "Karpacz Kopa"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "babia-gora",
  "name": "Babia Góra (Diablak)",
  "range": "Beskid Żywiecki",
  "height": 1725,
  "lat": 49.5733,
  "lng": 19.5294,
  "kgp": "babia-gora-2",
  "region": "Karpaty",
  "difficulty": "Wymagający / Ekspozycja na Perci (4/5)",
  "diffLevel": 4,
  "stamp": "Schronisko PTTK na Markowych Szczawinach lub Kasa Babiogórskiego Parku Narodowego na Przełęczy Krowiarki.",
  "desc": "Królowa Beskidów – najwyższy szczyt polskich gór poza Tatrami (1725 m n.p.m.), znana z gwałtownych załamań pogody, kamiennego muru wiatrochronnego na wierzchołku oraz spektakularnych wschodów słońca.",
  "variants": [
   {
    "name": "Krowiarki → Markowe Szczawiny → Krowiarki (bez Diablaka)",
    "start": "Przełęcz Krowiarki",
    "dist": 13.4,
    "ascent": 560,
    "descent": 560,
    "time": "4h 30m",
    "noSummit": true,
    "points": [
     [
      0,
      1012,
      "Krowiarki"
     ],
     [
      2.1,
      1367,
      "Sokolica"
     ],
     [
      4.6,
      1250,
      "Szkolnikowe Rozstaje"
     ],
     [
      6.2,
      1180,
      "Markowe Szczawiny"
     ],
     [
      8.4,
      1240,
      "Mokry Stawek"
     ],
     [
      13.4,
      1012,
      "Krowiarki"
     ]
    ],
    "atlas": true
   },
   {
    "name": "Zawoja Policzne → Perć Akademików → Diablak (sezonowa, zamykana zimą)",
    "start": "Zawoja Policzne",
    "dist": 14.6,
    "ascent": 1000,
    "descent": 1000,
    "time": "6h 00m",
    "points": [
     [
      0,
      760,
      "Zawoja Policzne"
     ],
     [
      4.2,
      1180,
      "Markowe Szczawiny"
     ],
     [
      5.6,
      1500,
      "Perć Akademików"
     ],
     [
      6.6,
      1725,
      "Babia Góra"
     ],
     [
      8.4,
      1408,
      "Przeł. Brona"
     ],
     [
      10.0,
      1180,
      "Markowe Szczawiny"
     ],
     [
      14.6,
      760,
      "Zawoja Policzne"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Slaná Voda → Diablak (od strony słowackiej, w jedną stronę)",
    "start": "Slaná Voda (SK)",
    "dist": 8.1,
    "ascent": 930,
    "descent": 0,
    "time": "3h 30m",
    "oneWay": true,
    "points": [
     [
      0,
      795,
      "Slaná Voda"
     ],
     [
      3.0,
      1000,
      "Paseky"
     ],
     [
      5.6,
      1330,
      "Šťaviny"
     ],
     [
      8.1,
      1725,
      "Babia Góra"
     ]
    ],
    "atlas": true
   },
   {
    "name": "Czerwony (GSB) z Przełęczy Krowiarki przez Sokolicę i Kępę",
    "start": "Przełęcz Krowiarki (parking BgPN)",
    "dist": 11.4,
    "ascent": 745,
    "descent": 745,
    "time": "4h 35m",
    "points": [
     [
      0,
      1012,
      "Przeł. Krowiarki"
     ],
     [
      2.1,
      1367,
      "Sokolica"
     ],
     [
      3.3,
      1521,
      "Kępa"
     ],
     [
      4.3,
      1616,
      "Gówniak"
     ],
     [
      5.7,
      1725,
      "Babia Góra"
     ],
     [
      11.4,
      1012,
      "Przeł. Krowiarki"
     ]
    ],
    "atlas": false,
    "est": true
   },
   {
    "name": "Pętla z Krowiarek: Perć Akademików (żółty, klamry i łańcuchy; ruch jednokierunkowy, zamykana zimą) + powrót granią",
    "start": "Przełęcz Krowiarki",
    "dist": 14.8,
    "ascent": 865,
    "descent": 865,
    "time": "5h 35m",
    "points": [
     [
      0,
      1012,
      "Krowiarki"
     ],
     [
      4.5,
      1180,
      "Markowe Szczawiny"
     ],
     [
      6.6,
      1490,
      "Czarny Dziób (Perć)"
     ],
     [
      7.6,
      1725,
      "Babia Góra"
     ],
     [
      11.2,
      1367,
      "Sokolica"
     ],
     [
      14.8,
      1012,
      "Krowiarki"
     ]
    ],
    "atlas": false,
    "est": true
   },
   {
    "name": "Z Zawoi Markowej przez Markowe Szczawiny i Przełęcz Brona",
    "start": "Zawoja Markowa (parking BgPN)",
    "dist": 15.6,
    "ascent": 1030,
    "descent": 1030,
    "time": "6h 10m",
    "points": [
     [
      0,
      725,
      "Zawoja Markowa"
     ],
     [
      3.3,
      1180,
      "Markowe Szczawiny"
     ],
     [
      4.5,
      1408,
      "Przeł. Brona"
     ],
     [
      7.8,
      1725,
      "Babia Góra"
     ],
     [
      15.6,
      725,
      "Zawoja Markowa"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 },
 {
  "id": "rysy",
  "name": "Rysy",
  "range": "Tatry",
  "height": 2499,
  "lat": 49.1794,
  "lng": 20.0881,
  "kgp": "rysy",
  "region": "Karpaty",
  "difficulty": "Bardzo trudny / Wysokogórski z łańcuchami (5/5)",
  "diffLevel": 5,
  "stamp": "Schronisko PTTK nad Morskim Okiem (po stronie słowackiej w sezonie letnim także Chata pod Rysmi).",
  "desc": "Najwyższy szczyt Polski i ukoronowanie Korony Gór Polskich (północno-zachodni wierzchołek graniczny 2499 m n.p.m.). Wymagająca wyprawa wysokogórska z ponad 1100 m stromego podejścia znad Morskiego Oka i długim ciągiem łańcuchów.",
  "variants": [
   {
    "name": "Palenica Białczańska → Morskie Oko → Rysy",
    "start": "Palenica Białczańska (parking TPN)",
    "dist": 26.2,
    "ascent": 1620,
    "descent": 1620,
    "time": "10h 30m",
    "points": [
     [
      0,
      984,
      "Palenica Białczańska"
     ],
     [
      4,
      1100,
      "Wodogrzmoty Mickiewicza"
     ],
     [
      8.5,
      1395,
      "Morskie Oko"
     ],
     [
      9.8,
      1583,
      "Czarny Staw pod Rysami"
     ],
     [
      11.4,
      2000,
      "Bula pod Rysami"
     ],
     [
      13.1,
      2499,
      "Rysy"
     ],
     [
      17.7,
      1395,
      "Morskie Oko"
     ],
     [
      26.2,
      984,
      "Palenica"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Popradské pleso → Chata pod Rysmi → Rysy (sezonowa: zamknięta 1.11–31.05)",
    "start": "Popradské pleso (SK)",
    "dist": 16.0,
    "ascent": 1250,
    "descent": 1250,
    "time": "7h 30m",
    "points": [
     [
      0,
      1250,
      "Popradské pleso (parking)"
     ],
     [
      2.2,
      1500,
      "Popradské pleso"
     ],
     [
      4.4,
      1780,
      "Žabie plesa"
     ],
     [
      6.5,
      2250,
      "Chata pod Rysmi"
     ],
     [
      7.2,
      2339,
      "Przeł. Waga"
     ],
     [
      8.0,
      2499,
      "Rysy"
     ],
     [
      16.0,
      1250,
      "Popradské pleso"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Palenica → Dolina Pięciu Stawów → Rysy (sezonowa: Świstówka zamknięta 1.12–15.05)",
    "start": "Palenica Białczańska",
    "dist": 32.0,
    "ascent": 2150,
    "descent": 2150,
    "time": "13h 00m",
    "points": [
     [
      0,
      984,
      "Palenica"
     ],
     [
      2.5,
      1100,
      "Wodogrzmoty"
     ],
     [
      8.0,
      1670,
      "Pięć Stawów"
     ],
     [
      10.0,
      1763,
      "Świstówka"
     ],
     [
      12.5,
      1395,
      "Morskie Oko"
     ],
     [
      13.8,
      1583,
      "Czarny Staw"
     ],
     [
      16.6,
      2499,
      "Rysy"
     ],
     [
      21.0,
      1395,
      "Morskie Oko"
     ],
     [
      32.0,
      984,
      "Palenica"
     ]
    ],
    "est": true,
    "atlas": true
   },
   {
    "name": "Start ze Schroniska PTTK nad Morskim Okiem (nocleg)",
    "start": "Schronisko PTTK nad Morskim Okiem",
    "dist": 9.2,
    "ascent": 1150,
    "descent": 1150,
    "time": "6h 45m",
    "points": [
     [
      0,
      1395,
      "Morskie Oko"
     ],
     [
      1.3,
      1583,
      "Czarny Staw"
     ],
     [
      2.9,
      2000,
      "Bula pod Rysami"
     ],
     [
      3.9,
      2350,
      "Grzęda (łańcuchy)"
     ],
     [
      4.6,
      2499,
      "Rysy"
     ],
     [
      9.2,
      1395,
      "Morskie Oko"
     ]
    ],
    "atlas": false,
    "est": true
   }
  ]
 }
];
