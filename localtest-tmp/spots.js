/* ══════════════════════════════════════════════════════════════════════════
   📖 24개 성경 퀴즈 스팟 · 층별 지도 데이터 (참가자 index.html · 관리자 admin.html 공용)
   ──────────────────────────────────────────────────────────────────────────
   · 지도(🗺️ 지도 탭): 층별 4개, 총 24개 스팟 — 번호 + 위치 힌트만 표시
   · 난이도(levelLabel)는 QR을 찍은 뒤에만 화면에 공개됨
   · 정답은 answers 배열(복수 정답 허용 · 띄어쓰기/대소문자 무시)로 채점
   · level: easy = 하 · 초등 / mid = 중 · 중고등 / high = 상 · 고등·청년
     24개 스팟에 easy 8 · mid 8 · high 8 이 무작위로 섞여 배치되어 있음
   · code: QR 코드 6자리 영문+숫자 (층·번호와 무관한 임의 문자열 포함)
   ══════════════════════════════════════════════════════════════════════════ */
window.BIBLE_FLOORS = [
  {
    "id": "5F",
    "name": "중고등·청년·유치부"
  },
  {
    "id": "4F",
    "name": "유초등부실"
  },
  {
    "id": "3F",
    "name": "방송실·모자예배실"
  },
  {
    "id": "2F",
    "name": "본당"
  },
  {
    "id": "1F",
    "name": "식당·북카페"
  },
  {
    "id": "B1",
    "name": "성가대 연습실"
  }
];

window.BIBLE_SPOTS = [
  {
    id: "S01", no: 1, floor: "5F", zone: "중고등·청년·유치부",
    where: "중고등부실 문 앞 게시판",
    code: "Q5F1A2",
    level: "easy", levelLabel: "하 · 초등",
    q: "예수님이 태어나신 마을은 어디인가요?",
    answers: ["베들레헴", "유대베들레헴", "베들레헴마을"],
    answer: "베들레헴"
  },
  {
    id: "S02", no: 2, floor: "5F", zone: "중고등·청년·유치부",
    where: "청년부실 입구 벽면",
    code: "Q5F2B8",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "예수님이 변화산에서 모세, 엘리야와 함께 변모하신 사건을 기록한 복음서는 마태복음, 마가복음과 또 어느 복음서인가요?",
    answers: ["누가복음", "누가"],
    answer: "누가복음"
  },
  {
    id: "S03", no: 3, floor: "5F", zone: "중고등·청년·유치부",
    where: "유치부실 창가 화분 옆",
    code: "Q5F3C4",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "최후의 만찬에서 예수님이 잔을 가지사 '이것은 나의 피 곧 무슨 언약의 피니라'라고 말씀하셨나요?",
    answers: ["새언약", "새로운언약", "언약"],
    answer: "새언약"
  },
  {
    id: "S04", no: 4, floor: "5F", zone: "중고등·청년·유치부",
    where: "복도 계단 쉼터 게시판",
    code: "Q5F4D7",
    level: "mid", levelLabel: "중 · 중고등",
    q: "예수님이 광야에서 사탄에게 시험받으신 횟수는 모두 몇 번인가요?",
    answers: ["세번", "3번", "세가지", "3가지"],
    answer: "세번"
  },
  {
    id: "S05", no: 5, floor: "4F", zone: "유초등부실",
    where: "유초등부실 1학년 교실 문",
    code: "Q4F1E3",
    level: "mid", levelLabel: "중 · 중고등",
    q: "사도 바울이 회심하기 전에 그리스도인들을 박해하던 때의 이름은 무엇인가요?",
    answers: ["사울", "사울이", "사울입니다"],
    answer: "사울"
  },
  {
    id: "S06", no: 6, floor: "4F", zone: "유초등부실",
    where: "유초등부실 중앙 복도",
    code: "Q4F2F6",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "'사랑은 오래 참고 사랑은 온유하며'로 시작하는 사랑장은 고린도전서 몇 장인가요?",
    answers: ["13장", "십삼장", "13", "제13장"],
    answer: "13장"
  },
  {
    id: "S07", no: 7, floor: "4F", zone: "유초등부실",
    where: "유초등부실 도서 코너",
    code: "Q4F3G9",
    level: "easy", levelLabel: "하 · 초등",
    q: "다윗이 돌팔매로 쓰러뜨린 거인 장군의 이름은 무엇인가요?",
    answers: ["골리앗", "골리앗장군"],
    answer: "골리앗"
  },
  {
    id: "S08", no: 8, floor: "4F", zone: "유초등부실",
    where: "유초등부실 출입구 안내판",
    code: "Q4F4H2",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "예수님이 최후의 만찬에서 베드로가 예수님을 부인할 횟수를 몇 번이라고 예고하셨나요?",
    answers: ["세번", "3번", "세"],
    answer: "세번"
  },
  {
    id: "S09", no: 9, floor: "3F", zone: "방송실·모자예배실",
    where: "방송실 조정실 문 앞",
    code: "Q3F1J5",
    level: "mid", levelLabel: "중 · 중고등",
    q: "부활하신 예수님을 의심했다가 '나의 주님이시요 나의 하나님이시라' 고백한 제자는 누구인가요?",
    answers: ["도마", "디두모"],
    answer: "도마"
  },
  {
    id: "S10", no: 10, floor: "3F", zone: "방송실·모자예배실",
    where: "모자예배실 입구",
    code: "Q3F2K7",
    level: "easy", levelLabel: "하 · 초등",
    q: "예수님이 세례를 받으신 강의 이름은 무엇인가요?",
    answers: ["요단강", "요단", "요단강물"],
    answer: "요단강"
  },
  {
    id: "S11", no: 11, floor: "3F", zone: "방송실·모자예배실",
    where: "모자예배실 찬양대 피아노 옆",
    code: "Q3F3L3",
    level: "mid", levelLabel: "중 · 중고등",
    q: "'인자가 온 것은 섬김을 받으려 함이 아니라 도리어 섬기려 하고 자기 목숨을 많은 사람의 대속물로 주려 함이니라'는 말씀이 기록된 복음서는 무엇인가요?",
    answers: ["마가복음", "마가"],
    answer: "마가복음"
  },
  {
    id: "S12", no: 12, floor: "3F", zone: "방송실·모자예배실",
    where: "방송실과 모자예배실 사이 복도",
    code: "Q3F4M8",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "'우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라'는 말씀이 기록된 성경 책은 무엇인가요?",
    answers: ["로마서", "로마서8장"],
    answer: "로마서"
  },
  {
    id: "S13", no: 13, floor: "2F", zone: "본당",
    where: "본당 중앙 출입문",
    code: "Q2F1N4",
    level: "easy", levelLabel: "하 · 초등",
    q: "예수님이 물로 포도주를 만드신 첫 기적이 일어난 마을은 어디인가요?",
    answers: ["가나", "가나마을", "가나의혼인잔치"],
    answer: "가나"
  },
  {
    id: "S14", no: 14, floor: "2F", zone: "본당",
    where: "본당 강대상 앞",
    code: "Q2F2P6",
    level: "mid", levelLabel: "중 · 중고등",
    q: "하나님이 모세에게 십계명을 주신 산의 이름은 무엇인가요?",
    answers: ["시내산", "호렙산", "시나이산"],
    answer: "시내산"
  },
  {
    id: "S15", no: 15, floor: "2F", zone: "본당",
    where: "본당 뒤쪽 2층 발코니",
    code: "Q2F3R2",
    level: "mid", levelLabel: "중 · 중고등",
    q: "예수님이 부활하신 날은 한 주의 첫째 날, 즉 무슨 요일인가요?",
    answers: ["주일", "일요일", "첫날", "안식후첫날"],
    answer: "주일"
  },
  {
    id: "S16", no: 16, floor: "2F", zone: "본당",
    where: "본당 음향실 옆 벽면",
    code: "Q2F4S9",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "출애굽기에서 애굽의 장자들이 죽은 제10재앙을 기억하며 해마다 지키는 절기는 무엇인가요?",
    answers: ["유월절", "패스오버"],
    answer: "유월절"
  },
  {
    id: "S17", no: 17, floor: "1F", zone: "식당·북카페",
    where: "식당 배식대 입구",
    code: "Q1F1T5",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "베드로전서 2장 9절에서 성도들을 '왕 같은 무엇'이라고 부르나요?",
    answers: ["제사장", "제사장들", "왕같은제사장"],
    answer: "제사장"
  },
  {
    id: "S18", no: 18, floor: "1F", zone: "식당·북카페",
    where: "북카페 책장 옆",
    code: "Q1F2V7",
    level: "easy", levelLabel: "하 · 초등",
    q: "'내가 곧 길이요 진리요 생명이니'라고 예수님이 말씀하신 복음서는 무엇인가요?",
    answers: ["요한복음", "요한"],
    answer: "요한복음"
  },
  {
    id: "S19", no: 19, floor: "1F", zone: "식당·북카페",
    where: "북카페 카운터 앞",
    code: "Q1F3W3",
    level: "mid", levelLabel: "중 · 중고등",
    q: "바울과 실라가 감옥에서 기도하고 찬양하자 옥터가 흔들리며 일어난 일은 무엇인가요? (두 글자)",
    answers: ["지진", "지진이", "대지진"],
    answer: "지진"
  },
  {
    id: "S20", no: 20, floor: "1F", zone: "식당·북카페",
    where: "식당과 북카페 사이 복도",
    code: "Q1F4X8",
    level: "easy", levelLabel: "하 · 초등",
    q: "예수님을 은 삼십에 넘기고 배신한 제자의 이름은 무엇인가요?",
    answers: ["가룟유다", "유다", "가룟 유다", "이스가리옷유다", "유다이스가리옷"],
    answer: "가룟유다"
  },
  {
    id: "S21", no: 21, floor: "B1", zone: "성가대 연습실",
    where: "성가대 연습실 문 앞",
    code: "QB11Y4",
    level: "high", levelLabel: "상 · 고등·청년",
    q: "십자가에서 운명하시기 전 예수님이 '다 이루었다'라고 말씀하신 말씀이 기록된 복음서는 무엇인가요?",
    answers: ["요한복음", "요한"],
    answer: "요한복음"
  },
  {
    id: "S22", no: 22, floor: "B1", zone: "성가대 연습실",
    where: "성가대 연습실 피아노 옆",
    code: "QB12Z6",
    level: "mid", levelLabel: "중 · 중고등",
    q: "하나님이 광야에서 이스라엘 백성에게 40년 동안 먹이신 하늘에서 내린 음식은 무엇인가요?",
    answers: ["만나", "만나떡"],
    answer: "만나"
  },
  {
    id: "S23", no: 23, floor: "B1", zone: "성가대 연습실",
    where: "지하 계단 입구 게시판",
    code: "QB13A9",
    level: "easy", levelLabel: "하 · 초등",
    q: "하나님이 엿새 동안 천지를 창조하시고 일곱째 날에 쉬신 것을 무엇이라고 하나요?",
    answers: ["안식일", "안식"],
    answer: "안식일"
  },
  {
    id: "S24", no: 24, floor: "B1", zone: "성가대 연습실",
    where: "성가대 연습실 악보 보관함 앞",
    code: "QB14B2",
    level: "easy", levelLabel: "하 · 초등",
    q: "예수님의 열두 제자 중 예수님이 '베드로'라는 이름을 주신 제자의 본래 이름은 무엇인가요?",
    answers: ["시몬", "시몬베드로"],
    answer: "시몬"
  }
];

