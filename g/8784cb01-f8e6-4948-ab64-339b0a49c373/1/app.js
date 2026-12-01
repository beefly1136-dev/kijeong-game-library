/* 지식재산 방탈출 게임
 * 흐름: 1구역(미션 1, 도면, 3D 프린터) → 2구역(현판, 미션 2) → 3구역(금고, 발명 노트, 미션 3, 신소재 서랍)
 *       → 4구역(미션 4 조립, 미션 5 출원) → 1구역 도어락 탈출
 * 그림 파일과 클릭 영역은 game-config.js에서 바꿉니다.
 */
(() => {
  "use strict";

  /* ================= 기본 도구 ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pad2 = (n) => String(n).padStart(2, "0");
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return pad2(Math.floor(s / 60)) + ":" + pad2(s % 60); };
  const IMG = "images/";
  const SAVE_KEY = "IP_ESCAPE_SAVE_V3";
  const ADMIN_PW = "tech30";
  const PATENT_NO = "10-2026-0042918";
  const DOOR_CODE = "7534";

  /* ================= 소리 ================= */
  const snd = (() => {
    let ctx = null, on = true;
    const tone = (f, d = 0.12, type = "sine", v = 0.08, delay = 0) => {
      if (!on) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* 소리를 못 내도 게임은 계속 */ }
    };
    return {
      get on() { return on; },
      toggle() { on = !on; return on; },
      click() { tone(700, 0.06, "square", 0.03); },
      ok() { tone(660, 0.1); tone(990, 0.16, "sine", 0.08, 0.09); },
      err() { tone(220, 0.18, "sawtooth", 0.05); },
      item() { [523, 659, 784].forEach((f, i) => tone(f, 0.12, "triangle", 0.08, i * 0.08)); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.09, i * 0.12)); },
    };
  })();

  /* ================= 게임 자료 ================= */
  const ZONES = [
    { id: "room_center", no: 1, short: "실습실", name: "발명 실습실", bg: "room-zone1-lab.webp" },
    { id: "room_left", no: 2, short: "심사실", name: "지식재산권 심사실", bg: "room-zone2-ip-office.webp" },
    { id: "room_right", no: 3, short: "조사실", name: "특허 조사실", bg: "room-zone3-kipris-vault.webp" },
    { id: "room_stage2", no: 4, short: "제작소", name: "시제품 제작소", bg: "room-zone4-prototype.webp" },
  ];

  const ITEMS = {
    key: { name: "금고 마스터 키", img: "item-master-key.webp", desc: "3구역 보안 금고를 여는 열쇠 카드예요." },
    frame: { name: "3D 우산 뼈대", img: "item-umbrella-frame.webp", desc: "3D 프린터로 뽑은 튼튼한 우산 뼈대예요." },
    gasket: { name: "탄성 가스켓", img: "item-elastic-gasket.webp", desc: "우산 천을 훑어서 빗물을 짜내는 실리콘 고리예요." },
    cap: { name: "규조토 캡", img: "item-diatomite-cap.webp", desc: "남은 물기를 빠르게 빨아들이는 규조토 캡이에요." },
    cup: { name: "자석 물받이 컵", img: "item-magnetic-cup.webp", desc: "자석으로 붙였다 떼는 빗물받이 컵이에요." },
    proto: { name: "친환경 우산 시제품", img: "prototype-complete.svg", desc: "부품을 모두 조립한 비닐 없는 친환경 우산이에요." },
  };
  const BAG_ORDER = ["key", "frame", "gasket", "cap", "cup", "proto"];

  // [클릭 영역 이름, 이름표, 아이콘]
  const SPOTS = {
    room_center: [["blackboard", "칠판", "🧑‍🏫"], ["blueprint", "설계 도면", "📐"], ["printer", "3D 프린터", "🖨️"], ["drawers", "서랍장", "🗄️"], ["drawers-right", "서랍", "🗄️"], ["doorlock", "출입문 도어락", "🔐"]],
    room_left: [["ip-boards", "권리 현판", "🖼️"], ["ip-bookshelf", "책장", "📚"], ["ip-desk", "심사대", "⚖️"], ["ip-door", "실습실 문", "🚪"]],
    room_right: [["stage3-materials", "신소재 보관함", "🧪"], ["kipris-terminal", "KIPRIS 검색 화면", "🔎"], ["invention-notebook", "발명 노트", "📓"], ["vault-door", "보안 금고", "🔒"]],
    room_stage2: [["assembly-bench", "조립대", "🛠️"], ["filing-terminal", "특허 출원 단말기", "📜"]],
  };

  // 화면 끝 통로: [쪽, 갈 구역 순서(0=1구역 … 3=4구역)]
  // 2구역은 배경의 나무 문(ip-door)을 눌러 1구역으로 돌아갑니다.
  const EXITS = {
    room_center: [["left", 1], ["right", 2]],
    room_left: [],
    room_right: [["left", 0], ["right", 3]],
    room_stage2: [["left", 2]],
  };

  const MISSIONS = [
    { key: "m1", icon: "💡", name: "미션 1", sub: "발명과 발견, SCAMPER 기법", zone: 1 },
    { key: "m2", icon: "⚖️", name: "미션 2", sub: "지식재산권 5가지 구별하기", zone: 2 },
    { key: "m3", icon: "🔎", name: "미션 3", sub: "KIPRIS로 기존 특허 검색하기", zone: 3 },
    { key: "drawers", icon: "🧪", name: "신소재 서랍", sub: "규조토 캡과 자석 컵 찾기", zone: 3 },
    { key: "m4", icon: "🛠️", name: "미션 4", sub: "친환경 우산 시제품 조립하기", zone: 4 },
    { key: "m5", icon: "📜", name: "미션 5", sub: "특허 출원서 쓰고 내기", zone: 4 },
    { key: "door", icon: "🔐", name: "최종 탈출", sub: "출입문 도어락 암호 풀기", zone: 1 },
  ];

  const M1A = [
    { icon: "🍎", name: "만유인력 법칙", desc: "뉴턴이 밝혀낸, 물체끼리 서로 끌어당기는 자연의 법칙", a: "discovery" },
    { icon: "🫧", name: "산소", desc: "공기 속에 원래 있던 기체를 찾아낸 것", a: "discovery" },
    { icon: "🦴", name: "X선", desc: "뢴트겐이 실험하다가 우연히 알아낸, 몸을 통과하는 빛", a: "discovery" },
    { icon: "🧫", name: "페니실린", desc: "푸른곰팡이가 원래 만들던 세균 죽이는 물질을 알아낸 것", a: "discovery" },
    { icon: "🦖", name: "공룡 화석", desc: "땅속에 묻혀 있던 옛날 생물의 흔적", a: "discovery" },
    { icon: "✏️", name: "지우개 달린 연필", desc: "연필 끝에 지우개를 붙여서 쓰고 지우기를 한 번에", a: "invention" },
    { icon: "📎", name: "벨크로(찍찍이)", desc: "도꼬마리 열매의 갈고리를 흉내 내어 만든 붙임 테이프", a: "invention" },
    { icon: "🌀", name: "날개 없는 선풍기", desc: "돌아가는 날개 없이 바람을 내도록 만든 기계", a: "invention" },
    { icon: "🥤", name: "주름 빨대", desc: "주름을 넣어서 원하는 방향으로 꺾을 수 있게 만든 빨대", a: "invention" },
    { icon: "📝", name: "포스트잇", desc: "약한 풀을 발라 붙였다 뗐다 할 수 있게 만든 메모지", a: "invention" },
  ];

  const SCAMPER = [
    { v: "S", name: "대체하기", sub: "재료나 방법을 바꿔요" },
    { v: "C", name: "결합하기", sub: "두 가지를 하나로 합쳐요" },
    { v: "A", name: "응용하기", sub: "자연이나 다른 곳의 아이디어를 빌려요" },
    { v: "M", name: "변형하기", sub: "모양·크기를 바꿔요" },
    { v: "P", name: "다른 용도", sub: "다른 곳에 쓰도록 바꿔요" },
    { v: "E", name: "제거하기", sub: "필요 없는 부분을 없애요" },
    { v: "R", name: "반대로 하기", sub: "순서나 방향을 뒤집어요" },
  ];
  const M1B = [
    { icon: "🍼", name: "페트병과 종이팩", desc: "무겁고 깨지기 쉬운 유리병 대신 가볍고 안전한 재료로 바꿨어요.", a: "S" },
    { icon: "✏️", name: "지우개 달린 연필", desc: "연필과 지우개를 하나로 합쳤어요.", a: "C" },
    { icon: "📎", name: "벨크로(찍찍이)", desc: "옷에 달라붙는 도꼬마리 열매의 갈고리를 보고 따라 만들었어요.", a: "A" },
    { icon: "🥤", name: "주름 빨대", desc: "곧은 빨대에 주름을 넣어 구부러지게 모양을 바꿨어요.", a: "M" },
    { icon: "📝", name: "포스트잇", desc: "접착력이 약해 실패한 풀을 '붙였다 떼는 메모지'로 쓰기 시작했어요.", a: "P" },
    { icon: "🌀", name: "날개 없는 선풍기", desc: "손이 다칠 수 있는 회전 날개를 없앴어요.", a: "E" },
    { icon: "🍅", name: "거꾸로 세우는 케첩 통", desc: "입구를 아래로 뒤집어서 남은 케첩도 쉽게 짜요.", a: "R" },
  ];

  const RIGHTS = [
    { v: "patent", cls: "c-patent", icon: "📜", name: "특허권", sub: "수준 높은 기술 발명 · 출원일부터 20년", what: "자연법칙을 이용한 기술 아이디어 중 수준이 높은 것(대발명)", period: "20년", ex: "빗물을 훑어 짜내는 탄성 가스켓 기술" },
    { v: "utility", cls: "c-utility", icon: "🔧", name: "실용신안권", sub: "물건의 모양·구조를 편리하게 고친 것 · 10년", what: "물건의 모양, 구조, 조합을 편리하게 고친 아이디어(소발명)", period: "10년", ex: "자석으로 붙였다 떼는 물받이 컵 구조" },
    { v: "design", cls: "c-design", icon: "🎨", name: "디자인권", sub: "물건의 아름다운 겉모양 · 20년", what: "물건의 모양·무늬·색깔처럼 눈으로 보아 아름다움을 느끼는 것", period: "20년", ex: "물방울 모양으로 다듬은 우산 끝 캡" },
    { v: "trademark", cls: "c-trademark", icon: "🏷️", name: "상표권", sub: "브랜드 이름과 로고 · 10년마다 갱신", what: "내 상품을 다른 회사 상품과 구별하는 이름, 기호, 그림", period: "10년, 갱신 가능", ex: "우산 브랜드 로고 'AquaShield'" },
    { v: "copyright", cls: "c-copyright", icon: "📖", name: "저작권", sub: "글·그림·음악 같은 창작물 · 만든 사람 사후 70년", what: "사람의 생각이나 감정을 글, 그림, 음악 등으로 표현한 창작물", period: "만든 사람 사후 70년", ex: "민지가 그린 우산 홍보 웹툰" },
  ];
  const M2 = [
    { img: "case1-patent-gasket.webp", name: "빗물을 짜내는 가스켓 장치", desc: "우산을 접은 뒤 실리콘 고리를 위아래로 움직이면 천에 묻은 빗물이 대부분 짜내져요. 지금까지 없던 수준 높은 기술이에요.", a: "patent", tip: "자연법칙을 이용한 수준 높은 기술이에요. 새로운 '기술' 발명은 어떤 권리일까요?" },
    { img: "case2-utility-cup.webp", name: "자석으로 붙이는 물받이 컵", desc: "우산 끝에 자석으로 붙였다 떼는 컵을 달아서 모인 물을 쉽게 버려요. 물건의 구조를 편리하게 고친 거예요.", a: "utility", tip: "아주 대단한 기술보다는 물건의 모양·구조를 편리하게 고친 '작은 발명'이에요." },
    { img: "case3-design-cap.webp", name: "물방울 모양 캡의 겉모습", desc: "우산 끝 캡을 빗방울처럼 매끄럽고 예쁜 모양으로 만들었어요. 보는 사람이 아름다움을 느껴요.", a: "design", tip: "기술이 아니라 눈에 보이는 '겉모양'의 아름다움이에요." },
    { img: "case4-trademark-logo.webp", name: "우산 브랜드 로고 'AquaShield'", desc: "우리 우산을 다른 회사 우산과 구별하려고 만든 이름과 로고예요.", a: "trademark", tip: "다른 회사 상품과 '구별'하는 이름과 로고예요." },
    { img: "case5-copyright-webtoon.webp", name: "우산 홍보 웹툰", desc: "민지가 우산을 알리려고 직접 이야기를 만들고 그린 4컷 웹툰이에요.", a: "copyright", tip: "사람의 생각과 감정을 그림과 이야기로 표현한 창작물이에요." },
  ];

  const DRAWERS = [
    { key: "cap", no: 3, img: "item-diatomite-cap.webp", name: "서랍 ③ 규조토 캡", desc: "해결할 문제: 우산을 훑고 나서 끝에 남은 물방울을 빨리 없애고 싶어요.", ask: "규조토 캡에 쓰인 발명 기법은 무엇일까요?", a: "S",
      opts: [{ v: "S", html: "<span>S 대체하기</span><small>플라스틱 대신 물을 잘 빨아들이는 규조토로 재료를 바꿔요</small>" }, { v: "M", html: "<span>M 확대하기</span><small>캡을 10배로 크게 만들어 우산을 무겁게 해요</small>" }, { v: "R", html: "<span>R 반대로 하기</span><small>우산을 거꾸로 뒤집어 빗물을 받아요</small>" }],
      right: "규조토에는 아주 작은 구멍이 많아서 물을 빨리 빨아들이고 금방 말라요. 재료를 바꾼 <b>대체하기(S)</b>예요.", wrong: "규조토 발 매트를 떠올려 보세요. 무엇을 '바꿨는지' 생각해요." },
    { key: "cup", no: 4, img: "item-magnetic-cup.webp", name: "서랍 ④ 자석 물받이 컵", desc: "해결할 문제: 모인 빗물이 넘치지 않게, 컵을 쉽게 떼서 물을 버리고 다시 붙이고 싶어요.", ask: "자석 물받이 컵에 쓰인 발명 기법은 무엇일까요?", a: "C",
      opts: [{ v: "C", html: "<span>C 결합하기</span><small>우산 꼭지에 자석을 합쳐서 컵을 한 번에 붙였다 떼요</small>" }, { v: "E", html: "<span>E 제거하기</span><small>컵 바닥에 구멍을 뚫어 물이 신발에 쏟아지게 해요</small>" }, { v: "P", html: "<span>P 다른 용도</span><small>컵을 빼서 커피잔으로만 써요</small>" }],
      right: "우산 꼭지와 자석 컵을 하나로 합쳤어요. <b>결합하기(C)</b>예요.", wrong: "우산에 무엇을 '더해서 합쳤는지' 생각해 보세요." },
  ];

  const M3_SLOTS = [
    { key: "k1", label: "단서 ① 발명 대상", opts: ["우산", "가방", "신발"] },
    { key: "k2", label: "단서 ② 해결할 문제", opts: ["빗물", "햇빛", "먼지"] },
    { key: "k3", label: "단서 ③ 빼야 할 것 (NOT)", opts: ["비닐", "손잡이", "빼지 않기"] },
  ];

  const M4 = [
    { part: "gasket", ask: "탄성 가스켓은 어디에 달아야 할까요?", a: "B", right: "가스켓은 <b>우산대</b>에 끼워서 위아래로 움직이며 천의 빗물을 훑어내요.", wrong: "가스켓은 우산을 접은 뒤 위아래로 움직여요. 움직일 수 있는 긴 막대가 어디일까요?" },
    { part: "cup", ask: "자석 물받이 컵은 어디에 달아야 할까요?", a: "A", right: "우산을 세우면 빗물이 아래로 흘러요. 그래서 컵은 맨 아래 <b>꼭지 끝</b>에 달아요.", wrong: "우산을 세웠을 때 빗물은 어디로 모일까요? 가장 아래쪽을 생각해요." },
    { part: "cap", ask: "규조토 캡은 어디에 달아야 할까요?", a: "C", right: "손에 닿는 <b>손잡이</b>에 규조토를 씌우면 남은 물기를 빨아들여 손이 젖지 않아요.", wrong: "규조토는 물기를 빨아들여요. 손이 젖지 않으려면 어디에 있어야 할까요?" },
  ];
  const POS = { A: "꼭지 끝", B: "우산대", C: "손잡이" };

  const M5 = [
    { key: "title", label: "발명의 명칭", help: "발명을 짧고 정확하게 나타내는 이름", a: "ok",
      opts: [{ v: "w1", t: "세상에서 가장 편리한 최고의 우산" }, { v: "ok", t: "탄성 가스켓으로 빗물을 훑어내는 친환경 우산" }, { v: "w2", t: "빗물이 떨어지지 않게 씌우는 일회용 우산 비닐" }],
      wrong: { w1: "'최고', '가장' 같은 자랑하는 말은 명칭에 쓰지 않아요. 무엇이 어떻게 작동하는지 써요.", w2: "그건 우리가 없애려는 비닐이에요. 우리 발명의 이름을 골라요." } },
    { key: "field", label: "기술 분야", help: "발명이 속하는 산업·기술 분야", a: "ok",
      opts: [{ v: "w1", t: "비닐 포장재를 만드는 분야" }, { v: "w2", t: "빗물을 깨끗하게 만드는 정수 분야" }, { v: "ok", t: "생활용품(우산) 분야" }],
      wrong: { w1: "우리 발명은 비닐을 쓰지 않아요.", w2: "빗물을 마실 물로 바꾸는 발명이 아니에요. 우리가 만든 물건은 무엇이죠?" } },
    { key: "effect", label: "발명의 효과", help: "발명으로 좋아지는 점", a: "ok",
      opts: [{ v: "ok", t: "일회용 우산 비닐을 줄이고, 빗물이 바닥에 떨어지지 않아요" }, { v: "w1", t: "우산 천의 색깔과 무늬가 예뻐져요" }, { v: "w2", t: "소비자가 우산 브랜드를 쉽게 알아봐요" }],
      wrong: { w1: "겉모양의 아름다움은 디자인권에서 다뤄요. 특허의 효과는 기술로 좋아지는 점이에요.", w2: "브랜드 구별은 상표권에서 다뤄요." } },
    { key: "claim", label: "청구항", help: "특허로 보호받고 싶은 기술의 범위", a: "ok",
      opts: [{ v: "w1", t: "빗물을 처리하는 모든 방법" }, { v: "ok", t: "우산대를 따라 위아래로 움직이며 빗물을 훑어내는 탄성 가스켓을 갖춘 우산" }, { v: "w2", t: "초록색 물방울 모양의 우산 손잡이" }],
      wrong: { w1: "범위가 너무 넓어요. '모든 방법'은 특허로 받을 수 없어요. 우리 기술만 정확히 써요.", w2: "색깔과 모양은 디자인권의 대상이에요." } },
  ];

  const DOOR_CLUES = [
    { icon: "💡", where: "1구역 칠판 (미션 1)", q: "SCAMPER 발명 기법은 모두 몇 가지?", hint: "대체·결합·응용·변형·다른 용도·제거·반대로" },
    { icon: "⚖️", where: "2구역 심사대 (미션 2)", q: "지식재산권 권리는 모두 몇 가지?", hint: "특허권·실용신안권·디자인권·상표권·저작권" },
    { icon: "🔎", where: "3구역 KIPRIS (미션 3)", q: "특허를 받기 위한 요건은 몇 가지?", hint: "신규성·진보성·산업상 이용가능성" },
    { icon: "📜", where: "4구역 단말기 (미션 5)", q: "특허 출원서에 쓴 항목은 몇 가지?", hint: "발명의 명칭·기술 분야·발명의 효과·청구항" },
  ];

  /* ================= 상태 ================= */
  const fresh = () => ({
    v: 3, started: false, zone: 0,
    f: {}, it: {}, clues: [], wrong: {},
    limit: 45 * 60, elapsed: 0, practice: false, escape: 0, hints: 0,
    report: { name: "", school: "", learned: "", feeling: "" },
  });
  let S = fresh();
  let timerId = null;
  // 힌트: 누르면 몇 초 동안만 물건 이름표와 정확한 위치가 보입니다.
  const HINT_SECONDS = 8;
  const TAGS_KEY = "IP_ESCAPE_ALWAYS_TAGS";
  let hintLeft = 0, hintId = null;
  let alwaysTags = false;
  try { alwaysTags = localStorage.getItem(TAGS_KEY) === "1"; } catch (e) { /* 무시 */ }
  const hintOn = () => hintLeft > 0 || alwaysTags;

  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 저장 못 해도 계속 */ } };
  const load = () => { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return d && d.v === 3 ? d : null; } catch (e) { return null; } };
  const clearSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 무시 */ } };

  const F = (k) => !!S.f[k];
  const has = (k) => !!S.it[k];
  const wrong = (k) => { S.wrong[k] = (S.wrong[k] || 0) + 1; save(); };
  const wrongTotal = () => Object.values(S.wrong).reduce((a, b) => a + b, 0);
  const done = (k) => (k === "drawers" ? has("cap") && has("cup") : F(k));
  const missionCount = () => MISSIONS.filter((m) => done(m.key)).length;
  const addClue = (t, d) => { if (!S.clues.some((c) => c.t === t)) S.clues.push({ t, d }); };
  const zone4Missing = () => {
    const m = [];
    if (!F("m3")) m.push("미션 3 KIPRIS 검색");
    if (!has("frame")) m.push("3D 우산 뼈대");
    if (!has("gasket")) m.push("탄성 가스켓");
    if (!has("cap")) m.push("규조토 캡");
    if (!has("cup")) m.push("자석 물받이 컵");
    return m;
  };

  const STEPS = [
    [() => F("m1"), 0, "blackboard", "1구역 <b>칠판</b>을 눌러 미션 1을 풀어요.", "실습실 어딘가에 선생님이 남긴 <b>문제</b>가 있어요."],
    [() => F("blueprint"), 0, "blueprint", "작업대 위 <b>설계 도면</b>을 살펴봐요.", "무엇을 만들지 알려 주는 <b>자료</b>를 실습실에서 찾아보세요."],
    [() => has("frame"), 0, "printer", "<b>3D 프린터</b>로 우산 뼈대를 뽑아요.", "도면대로 <b>부품을 만들어 줄 기계</b>를 실습실에서 찾아보세요."],
    [() => F("boards"), 1, "ip-boards", "2구역 벽의 <b>권리 현판</b>을 읽어요.", "2구역에서 <b>지식재산권을 공부할 자료</b>를 찾아보세요."],
    [() => F("m2"), 1, "ip-desk", "<b>심사대</b>에서 미션 2를 풀어요.", "2구역에서 <b>사례를 심사하는 곳</b>을 찾아보세요."],
    [() => has("gasket"), 2, "vault-door", "3구역 <b>보안 금고</b>를 열어 가스켓을 꺼내요.", "<b>마스터 키</b>로 열 수 있는 곳을 3구역에서 찾아보세요."],
    [() => F("notebook"), 2, "invention-notebook", "책상 위 <b>발명 노트</b>를 읽어요.", "3구역에서 <b>누군가 남긴 기록</b>을 찾아보세요."],
    [() => F("m3"), 2, "kipris-terminal", "<b>KIPRIS 검색 화면</b>에서 미션 3을 풀어요.", "<b>기존 특허를 검색할 수 있는 곳</b>을 찾아보세요."],
    [() => has("cap") && has("cup"), 2, "stage3-materials", "<b>신소재 보관함</b> 서랍 2개를 열어요.", "남은 부품 2개가 <b>보관된 곳</b>을 3구역에서 찾아보세요."],
    [() => F("m4"), 3, "assembly-bench", "4구역 <b>조립대</b>에서 시제품을 만들어요.", "4구역에서 <b>부품을 조립할 곳</b>을 찾아보세요."],
    [() => F("m5"), 3, "filing-terminal", "<b>특허 출원 단말기</b>에서 출원서를 내요.", "<b>특허를 출원할 수 있는 기계</b>를 찾아보세요."],
    [() => F("door"), 0, "doorlock", "1구역 <b>출입문 도어락</b>에 암호를 넣고 탈출해요!", "<b>밖으로 나가는 문</b>을 찾아 암호를 넣어요!"],
  ];
  const currentStep = () => STEPS.find((s) => !s[0]()) || null;

  /* ================= 화면 요소 ================= */
  const el = {
    bg: $("#scene-bg"), spots: $("#spots"), zone: $("#tb-zone"), count: $("#mission-count"),
    timer: $("#timer"), tLabel: $("#timer-label"), tValue: $("#timer-value"),
    hint: $("#btn-hint"), bagCount: $("#bag-count"),
    talk: $("#talk"), face: $("#talk-face"), tIcon: $("#talk-icon"), tName: $("#talk-name"), tText: $("#talk-text"), tNext: $("#talk-next"),
    sheet: $("#sheet"), sIcon: $("#sheet-icon"), sTitle: $("#sheet-title"), sBody: $("#sheet-body"), sFoot: $("#sheet-foot"), sX: $("#sheet-x"),
    pop: $("#pop"), pIcon: $("#pop-icon"), pTitle: $("#pop-title"), pBody: $("#pop-body"), pAct: $("#pop-actions"),
    toast: $("#toast"),
  };

  /* ---------- 알림 ---------- */
  let toastId = null;
  const toast = (msg, bad = false, ms = 3200) => {
    el.toast.innerHTML = msg;
    el.toast.classList.toggle("bad", bad);
    el.toast.hidden = false;
    clearTimeout(toastId);
    toastId = setTimeout(() => { el.toast.hidden = true; }, ms);
  };

  /* ---------- 대화 ---------- */
  let talkQ = null;
  const MINJI = "민지";
  const say = (lines, cb) => {
    talkQ = { lines: lines.slice(), cb };
    showLine();
  };
  const showLine = () => {
    const l = talkQ.lines.shift();
    const isMinji = l.who === MINJI || !l.who;
    el.face.hidden = !isMinji;
    el.tIcon.hidden = isMinji;
    el.tIcon.textContent = l.icon || "💬";
    el.tName.textContent = l.who || MINJI;
    el.tText.innerHTML = l.text;
    el.tNext.textContent = talkQ.lines.length ? "다음 ▶" : "확인 ✓";
    el.talk.hidden = false;
  };
  const nextLine = () => {
    if (!talkQ) return;
    snd.click();
    if (talkQ.lines.length) return showLine();
    const cb = talkQ.cb;
    talkQ = null;
    el.talk.hidden = true;
    if (cb) cb();
    render();
  };
  const talking = () => !!talkQ;
  const mj = (text) => ({ who: MINJI, text });
  const sys = (who, icon, text) => ({ who, icon, text });

  /* ---------- 큰 창 ---------- */
  let sheetClose = null;
  const openSheet = ({ icon, title, closable = true, onClose = null }) => {
    el.sIcon.textContent = icon || "";
    el.sTitle.textContent = title;
    el.sBody.innerHTML = "";
    el.sFoot.innerHTML = "";
    el.sX.hidden = !closable;
    sheetClose = onClose;
    el.sheet.hidden = false;
    el.sBody.scrollTop = 0;
    return el.sBody;
  };
  const closeSheet = () => {
    if (el.sheet.hidden) return;
    el.sheet.hidden = true;
    el.sBody.innerHTML = "";
    const cb = sheetClose;
    sheetClose = null;
    if (cb) cb();
    render();
  };
  const footBtns = (btns) => {
    el.sFoot.innerHTML = "";
    btns.forEach((b) => {
      const x = document.createElement("button");
      x.type = "button";
      x.className = "btn " + (b.cls || "");
      x.innerHTML = b.label;
      if (b.id) x.id = b.id;
      x.onclick = b.fn;
      el.sFoot.appendChild(x);
    });
  };

  /* ---------- 작은 창 ---------- */
  const pop = ({ icon = "", img = "", title, html = "", buttons = [{ label: "확인" }], wide = false }) => {
    el.pIcon.innerHTML = img ? `<img src="${IMG + img}" alt="">` : icon;
    el.pTitle.innerHTML = title;
    el.pBody.innerHTML = html;
    el.pAct.innerHTML = "";
    $(".pop").classList.toggle("wide", wide);
    buttons.forEach((b) => {
      const x = document.createElement("button");
      x.type = "button";
      x.className = "btn " + (b.cls || "");
      x.innerHTML = b.label;
      if (b.id) x.id = b.id;
      x.onclick = () => { if (b.keep) return b.fn && b.fn(); closePop(); if (b.fn) b.fn(); };
      el.pAct.appendChild(x);
    });
    el.pop.hidden = false;
    const first = el.pAct.querySelector(".btn:not(.ghost)") || el.pAct.querySelector(".btn");
    if (first) setTimeout(() => first.focus(), 30);
  };
  const closePop = () => { el.pop.hidden = true; render(); };

  const getItem = (k, cb) => {
    S.it[k] = true;
    save();
    snd.item();
    render();
    const it = ITEMS[k];
    pop({ img: it.img, title: `<b>${it.name}</b>을(를) 얻었어요!`, html: `<p>${it.desc}</p>`, buttons: [{ label: "가방에 넣기", fn: cb }] });
  };

  /* ================= 그리기 ================= */
  const bgOf = (z) => (window.ROOM_IMAGES && window.ROOM_IMAGES[z.id]) || IMG + z.bg;

  const spotState = (id) => {
    switch (id) {
      case "blackboard": return F("m1") ? "done" : "";
      case "blueprint": return F("blueprint") ? "done" : F("m1") ? "" : "locked";
      case "printer": return has("frame") ? "done" : F("blueprint") ? "" : "locked";
      case "doorlock": return F("door") ? "done" : F("m5") ? "" : "locked";
      case "ip-boards": return F("boards") ? "done" : "";
      case "ip-bookshelf": return F("shelf") ? "done" : "";
      case "ip-desk": return F("m2") ? "done" : F("boards") ? "" : "locked";
      case "stage3-materials": return has("cap") && has("cup") ? "done" : "";
      case "kipris-terminal": return F("m3") ? "done" : F("notebook") ? "" : "locked";
      case "invention-notebook": return F("notebook") ? "done" : "";
      case "vault-door": return has("gasket") ? "done" : has("key") ? "" : "locked";
      case "assembly-bench": return F("m4") ? "done" : "";
      case "filing-terminal": return F("m5") ? "done" : F("m4") ? "" : "locked";
      default: return "";
    }
  };

  const renderScene = () => {
    const z = ZONES[S.zone];
    const src = bgOf(z);
    if (el.bg.getAttribute("src") !== src) el.bg.src = src;
    const layout = (window.HOTSPOT_LAYOUT || {})[z.id] || {};
    const step = currentStep();
    el.spots.innerHTML = "";
    SPOTS[z.id].forEach(([id, label, icon]) => {
      const r = layout[id];
      if (!r) return;
      const st = spotState(id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "spot " + st + (step && step[1] === S.zone && step[2] === id ? " target" : "");
      b.dataset.spot = id;
      b.style.left = r[0] + "%";
      b.style.top = r[1] + "%";
      b.style.width = r[2] + "%";
      b.style.height = r[3] + "%";
      const mark = st === "done" ? " ✓" : st === "locked" ? " 🔒" : "";
      b.innerHTML = `<span class="tag">${icon} ${label}${mark}</span><span class="dbg" hidden>${id}</span>`;
      b.setAttribute("aria-label", label);
      b.onclick = () => clickSpot(id);
      el.spots.appendChild(b);
    });
    (EXITS[z.id] || []).forEach(([side, to]) => {
      const b = document.createElement("button");
      b.type = "button";
      const locked = to === 3 && zone4Missing().length > 0;
      b.className = "exit " + side + (locked ? " locked" : "") + (step && step[1] === to ? " target" : "");
      b.dataset.exit = String(to);
      b.setAttribute("aria-label", `${ZONES[to].no}구역 ${ZONES[to].name}으로 가기`);
      const name = `${ZONES[to].no}구역 ${ZONES[to].short}${locked ? " 🔒" : ""}`;
      b.innerHTML = `<span class="arrow">${side === "left" ? "‹" : "›"}</span><span class="tag">${side === "left" ? "◀ " + name : name + " ▶"}</span>`;
      b.onclick = () => goZone(to);
      el.spots.appendChild(b);
    });
    $$(".dbg", el.spots).forEach((d) => { d.hidden = !document.body.classList.contains("debug"); });
  };

  const renderSide = () => {
    const z = ZONES[S.zone];
    el.zone.textContent = `${z.no}구역 · ${z.name}`;
    el.count.textContent = `${missionCount()} / 7`;
    const step = currentStep();
    document.body.classList.toggle("show-tags", hintOn());
    el.hint.hidden = !step || alwaysTags;
    el.hint.classList.toggle("on", hintLeft > 0);
    el.hint.innerHTML = hintLeft > 0 ? `💡<span>힌트</span> <b>${hintLeft}</b>` : `💡<span>힌트</span>`;
    el.bagCount.textContent = `${BAG_ORDER.filter(has).length}/6`;
  };

  const bag = () => {
    const box = openSheet({ icon: "🎒", title: `가방 · 모은 물건 ${BAG_ORDER.filter(has).length} / 6` });
    box.innerHTML = `<div class="bag-grid">${BAG_ORDER.map((k) => {
      const it = ITEMS[k];
      return has(k)
        ? `<div class="bag-item"><img src="${IMG + it.img}" alt=""><div><b>${it.name}</b><small>${it.desc}</small></div></div>`
        : `<div class="bag-item empty"><div class="q">?</div><div><b>아직 못 찾았어요</b><small>방 안을 더 살펴보세요.</small></div></div>`;
    }).join("")}</div>`;
    footBtns([{ label: "닫기", fn: closeSheet }]);
  };

  const renderTimer = () => {
    const warn = S.limit && !S.practice && S.limit - S.elapsed <= 300 && !F("door");
    el.timer.classList.toggle("warn", !!warn);
    if (S.practice) { el.tLabel.textContent = "연습 모드"; el.tValue.textContent = mmss(S.elapsed); }
    else if (S.limit) { el.tLabel.textContent = "남은 시간"; el.tValue.textContent = mmss(S.limit - S.elapsed); }
    else { el.tLabel.textContent = "걸린 시간"; el.tValue.textContent = mmss(S.elapsed); }
  };

  const render = () => { renderScene(); renderSide(); renderTimer(); };

  /* ================= 이동 ================= */
  const goZone = (i) => {
    if (talking()) return;
    if (i === S.zone) return;
    if (i === 3) {
      const miss = zone4Missing();
      if (miss.length) {
        snd.err();
        return say([mj(`4구역 시제품 제작소는 아직 잠겨 있어.\n먼저 이걸 끝내야 해: <b>${miss.join(", ")}</b>`)]);
      }
    }
    snd.click();
    S.zone = i;
    save();
    render();
    if (i === 3 && !F("z4intro")) {
      S.f.z4intro = true;
      save();
      say([mj("드디어 시제품 제작소야! 부품을 조립해서 우산을 만들고, 특허 출원까지 해 보자.")]);
    }
  };

  /* ================= 클릭 영역 동작 ================= */
  const clickSpot = (id) => {
    if (talking() || !el.sheet.hidden || !el.pop.hidden) return;
    snd.click();
    const h = SPOT_ACTIONS[id];
    if (h) h();
  };

  const SPOT_ACTIONS = {
    blackboard() {
      if (F("m1")) return say([mj("칠판 미션은 끝냈어. 발명은 <b>사람이 새로 만든 것</b>, 발견은 <b>원래 있던 것을 찾아낸 것</b>!")]);
      say([mj("선생님이 칠판에 남긴 문제야. 발명과 발견을 구별하고, SCAMPER 발명 기법도 알아보자!")], mission1);
    },
    blueprint() {
      if (!F("m1")) return say([mj("도면이 잔뜩 있는데 뭘 만들지 아직 모르겠어. 먼저 <b>칠판</b> 문제를 풀자.")]);
      say([
        mj("작업대 위에 친환경 우산 설계 도면이 있어!"),
        sys("설계 도면", "📐", "① <b>탄성 가스켓</b>: 우산 천을 훑어 빗물을 짜내요.\n② <b>규조토 캡</b>: 남은 물기를 빨아들여요.\n③ <b>자석 물받이 컵</b>: 흘러내린 빗물을 모아요.\n④ <b>3D 우산 뼈대</b>: 3D 프린터로 출력해요."),
        mj("비닐 없이도 빗물이 떨어지지 않는 우산이야! 먼저 도면대로 <b>뼈대를 만들어 줄 기계</b>를 찾자."),
      ], () => {
        S.f.blueprint = true;
        addClue("📐 친환경 우산 설계 도면", "부품 4개: 3D 우산 뼈대, 탄성 가스켓, 규조토 캡, 자석 물받이 컵");
        save();
      });
    },
    printer() {
      if (has("frame")) return say([sys("3D 프린터", "🖨️", "우산 뼈대는 이미 출력했어요.")]);
      if (!F("blueprint")) { snd.err(); return say([sys("3D 프린터", "🖨️", "출력할 도면이 없어요. 작업대의 <b>설계 도면</b>을 먼저 확인하세요.")]); }
      say([sys("3D 프린터", "🖨️", "도면을 받았어요. 친환경 소재로 우산 뼈대를 출력합니다... 완료!")], () => {
        addClue("🖨️ 3D 우산 뼈대", "실습실 3D 프린터로 출력했어요.");
        getItem("frame", () => say([mj("뼈대 완성! 이제 <b>2구역 지식재산권 심사실</b>로 가 보자. 화면 <b>왼쪽 끝</b>을 누르면 옆 구역으로 갈 수 있어.")]));
      });
    },
    drawers() { say([mj("이 서랍장은 비어 있어. 신소재 부품은 <b>3구역 특허 조사실</b>의 <b>신소재 보관함</b>에 있대.")]); },
    "drawers-right"() { SPOT_ACTIONS.drawers(); },
    doorlock() {
      if (F("door")) return;
      const miss = MISSIONS.filter((m) => m.key !== "door" && !done(m.key));
      if (miss.length) {
        snd.err();
        return say([mj(`도어락 암호를 알려면 모든 미션을 끝내야 해.\n남은 것: <b>${miss.map((m) => m.name).join(", ")}</b>`)]);
      }
      doorlock();
    },
    "ip-boards"() { boards(); },
    "ip-bookshelf"() { S.f.shelf = true; save(); concepts(); },
    "ip-desk"() {
      if (F("m2")) return say([mj("심사는 통과했어! 받은 <b>마스터 키</b>로 3구역 금고를 열 수 있어.")]);
      if (!F("boards")) return say([mj("심사를 하려면 권리마다 무엇을 보호하는지 알아야 해. 먼저 벽의 <b>권리 현판</b>을 읽자.")]);
      say([mj("심사대에 사례 5개가 올라와 있어. 어떤 권리로 보호받아야 할지 골라 보자!")], mission2);
    },
    "ip-door"() { say([mj("실습실로 가는 문이야.")], () => goZone(0)); },
    "invention-notebook"() { notebook(); },
    "kipris-terminal"() {
      if (F("m3")) return say([sys("KIPRIS", "🔎", "조사가 끝났어요. 우리 발명과 같은 특허는 없어요.")]);
      if (!F("notebook")) return say([mj("무엇을 검색해야 할지 모르겠어. 책상 위 <b>발명 노트</b>부터 읽어 보자.")]);
      mission3();
    },
    "vault-door"() {
      if (has("gasket")) return say([mj("금고는 이미 비어 있어.")]);
      if (!has("key")) { snd.err(); return say([sys("보안 금고", "🔒", "잠겨 있어요. 2구역 <b>미션 2</b>를 통과하면 받는 <b>마스터 키</b>가 필요해요.")]); }
      say([mj("마스터 키를 대니까 금고가 열렸어!")], () => {
        addClue("🔒 탄성 가스켓", "3구역 보안 금고에서 꺼냈어요.");
        getItem("gasket", () => afterPart());
      });
    },
    "stage3-materials"() { drawers(); },
    "assembly-bench"() {
      if (F("m4")) return say([mj("시제품은 완성했어. 이제 <b>특허 출원 단말기</b>로 가자.")]);
      mission4();
    },
    "filing-terminal"() {
      if (F("m5")) return say([sys("특허 출원 단말기", "📜", `출원번호 <b>${PATENT_NO}</b>를 받았어요. 1구역 도어락으로 가세요.`)]);
      if (!F("m4")) return say([sys("특허 출원 단말기", "📜", "출원할 발명품이 아직 없어요. 왼쪽 <b>조립대</b>에서 시제품을 먼저 만드세요.")]);
      mission5();
    },
  };

  const afterPart = () => {
    if (zone4Missing().length === 0 && !F("z4ready")) {
      S.f.z4ready = true;
      save();
      say([mj("부품 4개를 모두 모았어! 이제 <b>4구역 시제품 제작소</b>가 열렸어. 3구역 화면의 <b>오른쪽 끝</b>으로 가 보자!")]);
    }
  };

  /* ================= 퀴즈 틀 ================= */
  // 한 문제씩 보여 주고, 맞히면 설명과 함께 '다음' 버튼을 보여 줍니다.
  const runQuiz = (box, cfg) => {
    let i = 0;
    const draw = () => {
      const it = cfg.items[i];
      const opts = cfg.options(it);
      box.innerHTML = `${cfg.intro || ""}
        <div class="quiz ${cfg.layout || ""}">
          <div class="q-card">${cfg.items.length > 1 ? `<div class="q-count">${i + 1} / ${cfg.items.length}</div>` : ""}${cfg.question(it)}</div>
          <div>
            ${cfg.ask ? `<p class="q-ask">${cfg.ask(it)}</p>` : ""}
            <div class="choices ${cfg.cols ? "cols-" + cfg.cols : ""}">${opts.map((o) => `<button type="button" class="choice ${cfg.big ? "big" : ""}" data-v="${o.v}">${o.html}</button>`).join("")}</div>
            <div class="feedback" aria-live="polite"></div>
          </div>
        </div>`;
      const fb = $(".feedback", box);
      $$(".choice", box).forEach((b) => {
        b.onclick = () => {
          const v = b.dataset.v;
          if (v === cfg.answer(it)) {
            snd.ok();
            b.classList.add("right");
            $$(".choice", box).forEach((x) => { x.disabled = true; });
            const last = i === cfg.items.length - 1;
            fb.className = "feedback ok";
            fb.innerHTML = `⭕ 정답! ${cfg.right(it)}<div><button type="button" class="btn next-q">${last ? (cfg.finishLabel || "완료 ✓") : "다음 문제 ▶"}</button></div>`;
            const nb = $(".next-q", fb);
            nb.onclick = () => { i++; if (i < cfg.items.length) draw(); else cfg.done(); };
            nb.focus();
            fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
          } else {
            snd.err();
            wrong(cfg.key);
            b.classList.add("wrong");
            b.disabled = true;
            fb.className = "feedback bad";
            fb.innerHTML = `❌ 다시 생각해 봐요. ${cfg.wrongMsg(it, v)}`;
            fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
        };
      });
      box.scrollTop = 0;
    };
    draw();
  };

  /* ================= 미션 1 ================= */
  const mission1 = () => {
    const box = openSheet({ icon: "💡", title: "미션 1 · 발명일까, 발견일까?" });
    const partB = () => {
      el.sTitle.textContent = "미션 1 · SCAMPER 발명 기법 찾기";
      runQuiz(box, {
        key: "m1",
        intro: `<p class="lead">SCAMPER는 새로운 아이디어를 떠올리는 <b>7가지 질문</b>이에요. 각 발명품에 쓰인 기법을 골라 보세요.</p>`,
        items: shuffle(M1B),
        question: (it) => `<div class="q-emoji">${it.icon}</div><div class="q-title">${it.name}</div><div class="q-desc">${it.desc}</div>`,
        ask: () => "어떤 SCAMPER 기법일까요?",
        options: () => SCAMPER.map((s) => ({ v: s.v, html: `<span>${s.v} ${s.name}</span><small>${s.sub}</small>` })),
        cols: 2,
        answer: (it) => it.a,
        right: (it) => { const s = SCAMPER.find((x) => x.v === it.a); return `<b>${s.v} ${s.name}</b>: ${s.sub}.`; },
        wrongMsg: (it, v) => { const s = SCAMPER.find((x) => x.v === v); return `<b>${s.name}</b>는 '${s.sub}'예요. 발명품이 무엇을 바꿨는지 다시 읽어 봐요.`; },
        finishLabel: "미션 1 완료 ✓",
        done: () => {
          S.f.m1 = true;
          addClue("💡 미션 1 · 발명과 발견, SCAMPER", "발견: 원래 있던 것을 찾아냄 (산소, X선)\n발명: 사람이 새로 만듦 (지우개 달린 연필)\nSCAMPER 발명 기법: 대체·결합·응용·변형·다른 용도·제거·반대로 = 모두 7가지");
          save();
          closeSheet();
          say([
            mj("미션 1 성공! SCAMPER를 쓰면 우산도 바꿀 수 있어. 비닐을 <b>없애고(E)</b>, 물을 빨아들이는 재료로 <b>바꾸고(S)</b>, 자석 컵을 <b>합치는(C)</b> 거야!"),
            mj("기억해 둬. SCAMPER 기법은 모두 <b>7가지</b>야. 이제 무엇을 만들지 알려 줄 <b>도면</b>을 찾아보자."),
          ]);
        },
      });
    };
    if (F("m1a")) return partB();
    runQuiz(box, {
      key: "m1",
      intro: `<p class="lead">자연에 <b>원래 있던 것을 찾아내면 발견</b>, 사람이 <b>새로 만들면 발명</b>이에요.</p>`,
      items: shuffle(M1A),
      question: (it) => `<div class="q-emoji">${it.icon}</div><div class="q-title">${it.name}</div><div class="q-desc">${it.desc}</div>`,
      ask: () => "발명일까요, 발견일까요?",
      options: () => [{ v: "discovery", html: "<span>🔍 발견</span><small>원래 있던 것을 찾았어요</small>" }, { v: "invention", html: "<span>💡 발명</span><small>사람이 새로 만들었어요</small>" }],
      big: true,
      answer: (it) => it.a,
      right: (it) => (it.a === "discovery" ? "원래 자연에 있던 것을 찾아낸 <b>발견</b>이에요." : "사람이 새로 만든 <b>발명</b>이에요."),
      wrongMsg: (it) => (it.a === "discovery" ? "이건 사람이 만든 게 아니라 원래 자연에 있던 거예요." : "자연에 원래 있던 게 아니라 사람이 새로 만든 거예요."),
      finishLabel: "다음: SCAMPER ▶",
      done: () => { S.f.m1a = true; save(); partB(); },
    });
  };

  /* ================= 2구역: 현판, 개념 정리 ================= */
  const rightsCards = () => `<div class="cards five">${RIGHTS.map((r) => `
      <div class="card ${r.cls}">
        <h3>${r.icon} ${r.name}</h3>
        <span class="period">${r.period}</span>
        <p><b>보호하는 것:</b> ${r.what}</p>
        <p class="ex">예: ${r.ex}</p>
      </div>`).join("")}</div>`;

  const boards = () => {
    const box = openSheet({ icon: "🖼️", title: "지식재산권 5가지 안내 현판", onClose: () => {
      if (!F("boards")) { S.f.boards = true; save(); say([mj("5가지 권리를 다 읽었어! 이제 <b>심사대</b>에서 미션 2를 풀 수 있어.")]); }
    } });
    box.innerHTML = `<p class="lead">지식재산권은 사람이 머리로 만든 것을 보호하는 권리예요. 권리마다 <b>보호하는 것</b>과 <b>기간</b>이 달라요.</p>${rightsCards()}`;
    footBtns([{ label: "다 읽었어요 ✓", fn: closeSheet }]);
  };

  const concepts = () => {
    const box = openSheet({ icon: "📘", title: "개념 정리 · 발명과 지식재산권" });
    box.innerHTML = `
      <div class="sec"><h3>1. 발명과 발견</h3>
        <div class="two-col">
          <div class="card"><h3>💡 발명</h3><p>자연에 없던 새로운 기술이나 물건을 <b>사람이 처음 만드는 것</b></p><p class="ex">예: 지우개 달린 연필, 벨크로, 스마트폰</p></div>
          <div class="card"><h3>🔍 발견</h3><p>원래 있었지만 몰랐던 법칙, 물질, 현상을 <b>찾아내는 것</b></p><p class="ex">예: 만유인력 법칙, 산소, X선, 공룡 화석</p></div>
        </div></div>
      <div class="sec"><h3>2. SCAMPER 발명 기법 (7가지)</h3>
        <table class="table"><tbody>
          <tr><th>S 대체하기</th><td>재료나 방법을 바꿔요. (유리병 → 페트병)</td></tr>
          <tr><th>C 결합하기</th><td>두 가지를 하나로 합쳐요. (연필 + 지우개)</td></tr>
          <tr><th>A 응용하기</th><td>자연이나 다른 곳의 아이디어를 빌려요. (도꼬마리 → 벨크로)</td></tr>
          <tr><th>M 변형하기</th><td>모양이나 크기를 바꿔요. (곧은 빨대 → 주름 빨대)</td></tr>
          <tr><th>P 다른 용도</th><td>다른 곳에 쓰도록 바꿔요. (약한 풀 → 포스트잇)</td></tr>
          <tr><th>E 제거하기</th><td>필요 없는 부분을 없애요. (날개 없는 선풍기)</td></tr>
          <tr><th>R 반대로 하기</th><td>순서나 방향을 뒤집어요. (거꾸로 세우는 케첩 통)</td></tr>
        </tbody></table></div>
      <div class="sec"><h3>3. 지식재산권 5가지</h3>${rightsCards()}</div>
      <div class="sec"><h3>4. 특허를 받기 위한 요건 (3가지)</h3>
        <table class="table"><tbody>
          <tr><th>신규성</th><td>지금까지 세상에 알려지지 않은 <b>새로운</b> 기술이어야 해요.</td></tr>
          <tr><th>진보성</th><td>기존 기술보다 <b>훨씬 나아져서</b> 쉽게 떠올릴 수 없어야 해요.</td></tr>
          <tr><th>산업상 이용가능성</th><td>공장에서 <b>만들고 쓸 수 있어야</b> 해요.</td></tr>
        </tbody></table></div>
      <div class="sec"><h3>5. KIPRIS 특허 검색</h3>
        <p>KIPRIS는 특허청이 만든 무료 특허 검색 사이트예요. 내 발명과 같은 특허가 있는지 먼저 찾아봐요.</p>
        <table class="table"><tbody>
          <tr><th>AND ( * )</th><td>두 낱말이 <b>모두</b> 들어간 특허</td></tr>
          <tr><th>OR ( + )</th><td>두 낱말 중 <b>하나라도</b> 들어간 특허</td></tr>
          <tr><th>NOT ( ! )</th><td>이 낱말이 들어간 특허는 <b>빼기</b></td></tr>
        </tbody></table></div>
      <div class="sec"><h3>6. 특허 출원서의 주요 항목</h3>
        <p>발명의 명칭, 기술 분야, 발명의 효과, 청구항(보호받고 싶은 기술의 범위)</p></div>`;
    footBtns([{ label: "닫기", fn: closeSheet }]);
  };

  /* ================= 미션 2 ================= */
  const mission2 = () => {
    const box = openSheet({ icon: "⚖️", title: "미션 2 · 어떤 권리로 보호할까?" });
    runQuiz(box, {
      key: "m2",
      layout: "narrow-q",
      intro: `<p class="lead">사례를 읽고 알맞은 <b>지식재산권</b>을 골라요. 모르겠으면 위쪽 <b>📘 개념 정리</b>를 다시 봐요.</p>`,
      items: M2,
      question: (it) => `<img class="q-img" src="${IMG + it.img}" alt="${it.name}"><div class="q-title">${it.name}</div><div class="q-desc">${it.desc}</div>`,
      ask: () => "어떤 권리로 보호해야 할까요?",
      options: () => RIGHTS.map((r) => ({ v: r.v, html: `<span>${r.icon} ${r.name}</span><small>${r.sub}</small>` })),
      answer: (it) => it.a,
      right: (it) => { const r = RIGHTS.find((x) => x.v === it.a); return `<b>${r.name}</b>: ${r.what}.`; },
      wrongMsg: (it) => it.tip,
      finishLabel: "미션 2 완료 ✓",
      done: () => {
        S.f.m2 = true;
        addClue("⚖️ 미션 2 · 지식재산권 5가지", "특허권, 실용신안권, 디자인권, 상표권, 저작권 = 모두 5가지");
        save();
        closeSheet();
        say([sys("심사 결과", "⚖️", "5개 사례를 모두 바르게 판정했어요. 심사 통과! 보안 금고 <b>마스터 키</b>를 드립니다.")], () => {
          getItem("key", () => say([mj("지식재산권은 모두 <b>5가지</b>였어. 이 키로 열 수 있는 곳이 <b>3구역</b>에 있대!")]));
        });
      },
    });
  };

  /* ================= 3구역 ================= */
  const notebook = () => {
    const box = openSheet({ icon: "📓", title: "누군가 두고 간 발명 노트", onClose: () => {
      if (!F("notebook")) {
        S.f.notebook = true;
        addClue("📓 발명 노트의 검색 단서", "① 발명 대상: 우산\n② 해결할 문제: 빗물\n③ 빼야 할 것(NOT): 비닐");
        save();
        say([mj("검색할 낱말을 알았어! 이제 우리 우산과 같은 특허가 있는지 <b>검색할 수 있는 곳</b>을 찾자.")]);
      }
    } });
    box.innerHTML = `
      <div class="note">
        <div class="date">2026년 9월 16일 · 발명 아이디어 일지</div>
        <p>비 오는 날마다 건물 입구에 일회용 우산 비닐이 산더미처럼 버려진다. 썩는 데 아주 오래 걸리는 쓰레기다.</p>
        <p>우산대에 <b>위아래로 움직이는 탄성 가스켓</b>을 달아서 접을 때 빗물을 훑어내면, 비닐 없이도 물이 떨어지지 않을 텐데!</p>
        <p>💭 그런데 이런 우산이 <b>이미 특허로 나와 있으면</b> 어쩌지? KIPRIS에서 먼저 검색해 봐야겠다.</p>
        <div class="clue-list">
          <div class="clue-row"><b>단서 ①</b> 발명 대상: 비 올 때 머리 위를 가리는 도구 (2글자)</div>
          <div class="clue-row"><b>단서 ②</b> 해결할 문제: 하늘에서 떨어져 바닥을 적시는 물 (2글자)</div>
          <div class="clue-row"><b>단서 ③</b> 빼야 할 것(NOT): 한 번 쓰고 버리는 투명한 포장재 (2글자)</div>
        </div>
      </div>`;
    footBtns([{ label: "노트 덮기", fn: closeSheet }]);
  };

  const mission3 = () => {
    const box = openSheet({ icon: "🔎", title: "미션 3 · KIPRIS로 기존 특허 찾기" });
    const pick = { k1: "", k2: "", k3: "" };
    let solved = false;
    const formula = () => {
      const kw = (v, ph) => `<span class="kw ${v ? "" : "empty"}">${v || ph}</span>`;
      const not = pick.k3 && pick.k3 !== "빼지 않기" ? `<span class="op">NOT</span>${kw(pick.k3)}` : pick.k3 === "빼지 않기" ? "" : `<span class="op">NOT</span>${kw("", "?")}`;
      return `( ${kw(pick.k1, "?")}<span class="op">AND</span>${kw(pick.k2, "?")} ) ${not}`;
    };
    const draw = (result = "") => {
      box.innerHTML = `
        <p class="lead"><b>발명 노트</b>의 단서로 검색식을 만들어요. 우리 발명과 같은 특허가 없어야 특허를 받을 수 있어요.</p>
        <div class="kipris">
          <div>
            ${M3_SLOTS.map((s) => `
              <div class="k-row">
                <div class="k-label">${s.label}</div>
                <div class="chips">${s.opts.map((o) => `<button type="button" class="chip ${pick[s.key] === o ? "on" : ""}" data-k="${s.key}" data-o="${o}" ${solved ? "disabled" : ""}>${o}</button>`).join("")}</div>
              </div>`).join("")}
          </div>
          <div>
            <div class="k-label">검색식</div>
            <div class="formula">${formula()}</div>
            <button type="button" class="btn big" id="k-search" ${solved ? "disabled" : ""} style="width:100%">🔎 특허 검색</button>
            <div id="k-result">${result}</div>
          </div>
        </div>`;
      $$(".chip", box).forEach((c) => { c.onclick = () => { snd.click(); pick[c.dataset.k] = c.dataset.o; draw(); }; });
      const sb = $("#k-search", box);
      if (sb) sb.onclick = search;
    };
    const search = () => {
      if (!pick.k1 || !pick.k2 || !pick.k3) { snd.err(); return draw(`<div class="feedback bad">❌ 세 칸을 모두 골라 주세요.</div>`); }
      if (pick.k1 !== "우산" || pick.k2 !== "빗물") {
        snd.err(); wrong("m3");
        return draw(`<div class="feedback bad">❌ 검색 결과가 우리 발명과 관계없는 특허뿐이에요. 발명 노트의 <b>단서 ①, ②</b>를 다시 읽어 봐요.</div>`);
      }
      if (pick.k3 !== "비닐") {
        snd.err(); wrong("m3");
        return draw(`<div class="feedback bad">❌ 검색 결과 <b>1,284건</b>! 대부분 <b>일회용 우산 비닐</b> 특허예요. 우리 발명은 비닐을 쓰지 않으니, 비닐 특허는 <b>NOT</b>으로 빼야 비슷한 특허만 볼 수 있어요.</div>`);
      }
      snd.ok();
      solved = true;
      draw(`<div class="feedback ok">⭕ 검색 결과 <b>0건</b>! 우리 우산과 같은 특허가 없어요.
        <ul class="req">
          <li class="ok">✅ <b>신규성</b>: 세상에 없던 새로운 기술이에요.</li>
          <li class="ok">✅ <b>진보성</b>: 비닐보다 훨씬 나아졌어요. 쓰레기가 생기지 않아요.</li>
          <li class="ok">✅ <b>산업상 이용가능성</b>: 공장에서 만들 수 있어요.</li>
        </ul>
        <div><button type="button" class="btn" id="k-done">미션 3 완료 ✓</button></div></div>`);
      $("#k-done", box).onclick = () => {
        S.f.m3 = true;
        addClue("🔎 미션 3 · 특허를 받기 위한 요건", "검색식: (우산 AND 빗물) NOT 비닐\n특허 요건: 신규성, 진보성, 산업상 이용가능성 = 모두 3가지");
        save();
        closeSheet();
        say([mj("우리 우산은 <b>새로운 발명</b>이야! 특허를 받으려면 <b>신규성, 진보성, 산업상 이용가능성</b> 3가지를 갖춰야 해."), mj("이제 남은 부품을 모으자.")], afterPart);
      };
    };
    draw();
  };

  const drawers = () => {
    const left = DRAWERS.filter((d) => !has(d.key));
    if (!left.length) return say([mj("신소재 보관함 서랍은 다 열었어.")]);
    const box = openSheet({ icon: "🧪", title: "신소재 보관함 · 잠긴 서랍 열기" });
    runQuiz(box, {
      key: "drawers",
      intro: `<p class="lead">서랍에 든 부품에 쓰인 <b>SCAMPER 발명 기법</b>을 맞히면 서랍이 열려요.</p>`,
      items: left,
      question: (it) => `<img class="q-img" src="${IMG + it.img}" alt=""><div class="q-title">${it.name}</div><div class="q-desc">${it.desc}</div>`,
      ask: (it) => it.ask,
      options: (it) => it.opts,
      answer: (it) => it.a,
      right: (it) => { S.it[it.key] = true; save(); render(); snd.item(); return `${it.right}<br>🎁 <b>${ITEMS[it.key].name}</b>을(를) 가방에 넣었어요.`; },
      wrongMsg: (it) => it.wrong,
      finishLabel: "서랍 닫기 ✓",
      done: () => {
        addClue("🧪 신소재 서랍", "규조토 캡: 대체하기(S) · 자석 물받이 컵: 결합하기(C)");
        save();
        closeSheet();
        say([mj("규조토 캡과 자석 물받이 컵을 모두 찾았어!")], afterPart);
      },
    });
  };

  /* ================= 미션 4 ================= */
  const umbrellaSvg = (placed, hi) => {
    const mark = (p, x, y, left) => {
      const filled = Object.values(placed).includes(p);
      const label = `${p} ${POS[p]}`;
      return `<g><circle cx="${x}" cy="${y}" r="26" fill="${filled ? "#15803d" : hi === p ? "#f59e0b" : "#fff"}" stroke="#0f1f3a" stroke-width="4"/>
        <text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" font-weight="900" fill="${filled ? "#fff" : "#0f1f3a"}">${p}</text>
        <text x="${left ? x - 40 : x + 40}" y="${y + 9}" text-anchor="${left ? "end" : "start"}" font-size="24" font-weight="800" fill="#0f1f3a">${label.slice(2)}${filled ? " ✓" : ""}</text></g>`;
    };
    return `<svg class="umbrella-svg" viewBox="0 0 460 420" role="img" aria-label="우산 설계 도면">
      <path d="M60 150 Q230 20 400 150 Z" fill="#cfe8ff" stroke="#0f1f3a" stroke-width="4"/>
      <path d="M60 150 Q100 130 145 150 Q185 128 230 150 Q275 128 315 150 Q360 130 400 150" fill="none" stroke="#0f1f3a" stroke-width="3"/>
      <line x1="230" y1="40" x2="230" y2="330" stroke="#0f1f3a" stroke-width="8" stroke-linecap="round"/>
      <path d="M230 330 Q230 380 195 380 Q170 380 170 360" fill="none" stroke="#0f1f3a" stroke-width="10" stroke-linecap="round"/>
      ${mark("A", 230, 40 - 0)}
      ${mark("B", 230, 230)}
      ${mark("C", 160, 372, true)}
    </svg>`;
  };

  const mission4 = () => {
    const box = openSheet({ icon: "🛠️", title: "미션 4 · 친환경 우산 시제품 조립" });
    const placed = {};
    runQuiz(box, {
      key: "m4",
      intro: `<p class="lead">부품이 <b>하는 일</b>을 생각하며 우산의 알맞은 자리(A, B, C)를 골라요. 뼈대는 이미 놓여 있어요.</p>`,
      items: M4,
      question: (it) => `${umbrellaSvg(placed)}<div class="q-title" style="margin-top:.4rem"><img src="${IMG + ITEMS[it.part].img}" alt="" style="width:3rem;height:3rem;vertical-align:middle;background:#0f1f3a;border-radius:.5rem;padding:.15rem"> ${ITEMS[it.part].name}</div><div class="q-desc">${ITEMS[it.part].desc}</div>`,
      ask: (it) => it.ask,
      options: () => ["A", "B", "C"].map((p) => ({ v: p, html: `<span>${p} · ${POS[p]}</span>` })),
      big: true,
      answer: (it) => it.a,
      right: (it) => { placed[it.part] = it.a; return it.right; },
      wrongMsg: (it) => it.wrong,
      finishLabel: "시제품 완성하기 ✓",
      done: () => {
        S.f.m4 = true;
        S.it.proto = true;
        addClue("🛠️ 미션 4 · 시제품", "가스켓: 우산대 · 물받이 컵: 꼭지 끝 · 규조토 캡: 손잡이");
        save();
        closeSheet();
        snd.item();
        pop({ img: ITEMS.proto.img, title: "친환경 우산 시제품 완성!", html: "<p>비닐 없이도 빗물이 떨어지지 않는 우산이 만들어졌어요.</p>", buttons: [{ label: "좋아요!", fn: () => say([mj("이제 특허 출원서를 써서 낼 곳을 찾자!")]) }] });
      },
    });
  };

  /* ================= 미션 5 ================= */
  const mission5 = () => {
    const box = openSheet({ icon: "📜", title: "미션 5 · 특허 출원서 쓰기" });
    const filled = {};
    const formHtml = (nowKey) => `<div class="form-sheet"><h3>특허 출원서</h3>${M5.map((f) => `
        <div class="form-row ${nowKey === f.key ? "now" : ""}"><div>${f.label}</div><div class="${filled[f.key] ? "" : "empty"}">${filled[f.key] || (nowKey === f.key ? "✏️ 지금 고르는 중" : "아직 비어 있어요")}</div></div>`).join("")}
        <div class="form-row"><div>출원인</div><div>예비 발명가 민지</div></div></div>`;
    runQuiz(box, {
      key: "m5",
      layout: "narrow-q",
      intro: `<p class="lead">특허를 받으려면 <b>특허 출원서</b>를 써서 특허청에 내야 해요. 우리 우산에 맞는 내용을 하나씩 골라요.</p>`,
      items: M5,
      question: (it) => formHtml(it.key),
      ask: (it) => `<b>${it.label}</b> (${it.help})에 알맞은 것은?`,
      options: (it) => it.opts.map((o) => ({ v: o.v, html: `<span>${o.t}</span>` })),
      answer: (it) => it.a,
      right: (it) => { filled[it.key] = it.opts.find((o) => o.v === it.a).t; return `<b>${it.label}</b> 칸을 채웠어요.`; },
      wrongMsg: (it, v) => it.wrong[v] || "",
      finishLabel: "출원서 확인하기 ▶",
      done: () => {
        box.innerHTML = `<div class="quiz narrow-q"><div>${formHtml("")}</div>
          <div><p class="q-ask">출원서를 모두 썼어요! 서명하고 특허청에 제출해요.</p>
          <button type="button" class="btn big" id="m5-sign" style="width:100%">✍️ 서명하고 제출하기</button>
          <div id="m5-result"></div></div></div>`;
        $("#m5-sign", box).onclick = () => {
          snd.win();
          $("#m5-sign", box).disabled = true;
          $("#m5-result", box).innerHTML = `<div class="feedback ok" style="text-align:center"><div class="stamp">접수 완료</div><p>출원번호 <b>${PATENT_NO}</b></p><p>출원서에 쓴 항목은 모두 <b>4가지</b>예요.</p><button type="button" class="btn" id="m5-done">미션 5 완료 ✓</button></div>`;
          $("#m5-done", box).onclick = () => {
            S.f.m5 = true;
            addClue("📜 미션 5 · 특허 출원", `출원번호 ${PATENT_NO}\n출원서 항목: 발명의 명칭, 기술 분야, 발명의 효과, 청구항 = 모두 4가지`);
            save();
            closeSheet();
            say([
              sys("특허청", "🏛️", `특허 출원이 접수되었습니다. 출원번호는 <b>${PATENT_NO}</b>입니다.`),
              mj("해냈다! 이제 <b>1구역</b>으로 돌아가 밖으로 나가는 문을 열자. 암호는 각 구역에서 배운 <b>숫자</b>로 만들어져 있어. <b>📒 단서 수첩</b>을 보면 도움이 될 거야!"),
            ]);
          };
        };
      },
    });
  };

  /* ================= 도어락 ================= */
  const doorlock = () => {
    const box = openSheet({ icon: "🔐", title: "최종 탈출 · 출입문 도어락" });
    let code = "";
    box.innerHTML = `
      <div class="lock">
        <div>
          <p class="lead">암호 4자리는 <b>각 구역에서 배운 것의 개수</b>예요. 순서대로 누르세요.</p>
          ${DOOR_CLUES.map((c, i) => `<div class="lock-clue"><div class="n">${i + 1}</div><div><b>${c.icon} ${c.where}</b> ${c.q}<small>${c.hint}</small></div></div>`).join("")}
        </div>
        <div class="pad">
          <div class="pad-screen" id="pad-screen">____</div>
          <div class="pad-msg" id="pad-msg">숫자 4개를 누르세요</div>
          <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="key" data-k="${n}">${n}</button>`).join("")}
            <button type="button" class="key del" data-k="del">⌫ 지우기</button><button type="button" class="key" data-k="0">0</button><button type="button" class="key ok" data-k="ok">열기</button></div>
        </div>
      </div>`;
    const screen = $("#pad-screen", box), msg = $("#pad-msg", box);
    const show = () => { screen.textContent = (code + "____").slice(0, 4); screen.className = "pad-screen"; };
    const press = (k) => {
      if (F("door")) return;
      if (k === "del") { code = code.slice(0, -1); snd.click(); return show(); }
      if (k === "ok") {
        if (code.length < 4) { snd.err(); msg.textContent = "숫자 4개를 모두 눌러 주세요"; return; }
        if (code === DOOR_CODE) { screen.className = "pad-screen good"; msg.textContent = "🔓 문이 열렸습니다!"; snd.win(); escape(); return; }
        snd.err(); wrong("door");
        screen.className = "pad-screen bad";
        msg.textContent = "❌ 암호가 틀렸어요. 단서를 다시 확인하세요";
        code = "";
        setTimeout(show, 900);
        return;
      }
      if (code.length < 4) { code += k; snd.click(); show(); msg.textContent = code.length === 4 ? "[열기]를 누르세요" : "숫자 4개를 누르세요"; }
    };
    $$(".key", box).forEach((b) => { b.onclick = () => press(b.dataset.k); });
    doorKeys = press;
  };
  let doorKeys = null;

  const escape = () => {
    S.f.door = true;
    S.escape = S.elapsed;
    stopTimer();
    save();
    render();
    setTimeout(() => { closeSheet(); victory(); }, 900);
  };

  /* ================= 탈출 성공 ================= */
  const resultMode = () => (S.practice ? "시간 초과 후 완료" : S.limit ? `${S.limit / 60}분 안에 탈출` : "시간 제한 없음");
  const victory = () => {
    const box = openSheet({ icon: "🎉", title: "탈출 성공!", closable: false });
    const r = S.report;
    box.innerHTML = `
      <div class="win">
        <div>
          <img src="${IMG}ending-victory.webp" alt="친구들과 함께 기뻐하는 민지">
          <p class="lead" style="margin-top:.8rem">생활 속 문제를 발명으로 해결하고, 지식재산권 구별, KIPRIS 검색, 시제품 조립, 특허 출원까지 해냈어요!</p>
          <div class="stats">
            <div class="stat"><small>걸린 시간</small><b>${mmss(S.escape)}</b></div>
            <div class="stat"><small>해결한 미션</small><b>${missionCount()} / 7</b></div>
            <div class="stat"><small>다시 생각한 횟수</small><b>${wrongTotal()}번</b></div>
            <div class="stat"><small>힌트 사용</small><b>${S.hints || 0}번</b></div>
            <div class="stat"><small>기록</small><b>${resultMode()}</b></div>
          </div>
        </div>
        <div>
          <h3 style="margin:0 0 .6rem">📝 활동 소감 쓰기</h3>
          <div class="field"><label for="r-name">이름</label><input id="r-name" maxlength="20" value="${escAttr(r.name)}" placeholder="예: 김민지"></div>
          <div class="field"><label for="r-school">학교 / 학번</label><input id="r-school" maxlength="30" value="${escAttr(r.school)}" placeholder="예: 행복중 2학년 3반 12번"></div>
          <div class="field"><label for="r-learned">새롭게 배운 점</label><textarea id="r-learned" maxlength="300" placeholder="발명과 발견, SCAMPER, 지식재산권, KIPRIS 등">${escText(r.learned)}</textarea></div>
          <div class="field"><label for="r-feeling">느낀 점과 발명 다짐</label><textarea id="r-feeling" maxlength="300" placeholder="게임을 하며 느낀 점, 앞으로의 다짐">${escText(r.feeling)}</textarea></div>
        </div>
      </div>`;
    ["name", "school", "learned", "feeling"].forEach((k) => {
      const inp = $("#r-" + k, box);
      inp.oninput = () => { S.report[k] = inp.value; save(); };
    });
    footBtns([
      { label: "🔄 처음부터 다시", cls: "ghost", fn: () => pop({ icon: "🔄", title: "처음부터 다시 할까요?", html: "<p>지금 기록과 소감이 모두 지워져요.</p>", buttons: [{ label: "취소", cls: "ghost" }, { label: "다시 시작", cls: "red", fn: restart }] }) },
      { label: "🖼️ 결과 보고서 저장 (PNG)", id: "btn-report", fn: downloadReport },
    ]);
  };
  const escAttr = (s) => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const escText = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;");

  const downloadReport = () => {
    const r = S.report;
    if (!r.name.trim()) { snd.err(); toast("이름을 먼저 써 주세요.", true); const n = $("#r-name"); if (n) n.focus(); return; }
    const W = 1240, H = 1754, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
    const font = (w, s) => { g.font = `${w} ${s}px ${FONT}`; };
    const wrap = (text, x, y, maxW, lh, maxLines) => {
      const out = [];
      String(text || "").split("\n").forEach((para) => {
        let line = "";
        for (const ch of para) {
          if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch;
        }
        out.push(line);
      });
      out.slice(0, maxLines).forEach((l, i) => g.fillText(l, x, y + i * lh));
      return Math.min(out.length, maxLines);
    };
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#0f1f3a"; g.fillRect(0, 0, W, 190);
    g.fillStyle = "#ffffff"; font(900, 58); g.fillText("지식재산 방탈출 결과 보고서", 70, 115);
    font(600, 26); g.fillStyle = "#7ff0dd"; g.fillText("기술·가정 '발명과 지식재산권' 단원", 72, 160);
    const now = new Date();
    const dateText = `${now.getFullYear()}. ${now.getMonth() + 1}. ${now.getDate()}.`;
    g.fillStyle = "#172033";
    const info = [["이름", r.name], ["학교 / 학번", r.school || "-"], ["날짜", dateText], ["걸린 시간", mmss(S.escape)], ["기록", resultMode()], ["다시 생각 / 힌트", `${wrongTotal()}번 / ${S.hints || 0}번`]];
    info.forEach(([k, v], i) => {
      const x = 70 + (i % 2) * 560, y = 270 + Math.floor(i / 2) * 70;
      font(800, 26); g.fillStyle = "#44506a"; g.fillText(k, x, y);
      font(700, 30); g.fillStyle = "#172033"; g.fillText(String(v).slice(0, 22), x + 210, y);
    });
    let y = 500;
    font(900, 34); g.fillStyle = "#0f1f3a"; g.fillText("해결한 미션", 70, y);
    g.fillStyle = "#0f8f80"; g.fillRect(70, y + 14, 1100, 5);
    y += 60;
    MISSIONS.forEach((m) => {
      font(700, 27); g.fillStyle = "#172033";
      g.fillText(`${done(m.key) ? "✔" : "✘"}  ${m.name} · ${m.sub}`, 80, y);
      const w = S.wrong[m.key] || 0;
      font(600, 24); g.fillStyle = "#44506a"; g.fillText(w ? `다시 생각 ${w}번` : "한 번에 해결", 960, y);
      y += 46;
    });
    y += 30;
    font(900, 34); g.fillStyle = "#0f1f3a"; g.fillText("오늘 배운 핵심", 70, y);
    g.fillStyle = "#0f8f80"; g.fillRect(70, y + 14, 1100, 5);
    y += 60;
    font(600, 26); g.fillStyle = "#172033";
    ["발명은 사람이 새로 만든 것, 발견은 원래 있던 것을 찾아낸 것", "SCAMPER 발명 기법 7가지 · 지식재산권 5가지", "특허 요건 3가지: 신규성, 진보성, 산업상 이용가능성", "특허 출원서: 발명의 명칭, 기술 분야, 발명의 효과, 청구항"].forEach((t) => { g.fillText("• " + t, 80, y); y += 42; });
    const box = (title, text, top) => {
      font(900, 30); g.fillStyle = "#0f1f3a"; g.fillText(title, 70, top);
      g.strokeStyle = "#d5dceb"; g.lineWidth = 3; g.strokeRect(70, top + 18, 1100, 210);
      font(600, 26); g.fillStyle = "#172033";
      wrap(text || "(쓰지 않음)", 95, top + 64, 1050, 40, 5);
    };
    box("새롭게 배운 점", r.learned, y + 30);
    box("느낀 점과 발명 다짐", r.feeling, y + 300);
    font(600, 20); g.fillStyle = "#8a94a8"; g.fillText("지식재산 방탈출 게임", 70, H - 40);
    const a = document.createElement("a");
    a.download = `IP-escape-report-${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}.png`;
    a.href = c.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("결과 보고서를 저장했어요.");
  };

  /* ================= 단서 수첩, 미션 목록 ================= */
  const clues = () => {
    const box = openSheet({ icon: "📒", title: "단서 수첩" });
    box.innerHTML = S.clues.length
      ? `<div class="mlist">${S.clues.map((c) => `<div class="mrow"><div class="ic">${c.t.split(" ")[0]}</div><div><b>${c.t.split(" ").slice(1).join(" ")}</b><small style="white-space:pre-line">${c.d}</small></div><div></div></div>`).join("")}</div>`
      : `<p class="empty-note">아직 모은 단서가 없어요. 장면 속 물건을 눌러 보세요.</p>`;
    footBtns([{ label: "닫기", fn: closeSheet }]);
  };

  const missionList = () => {
    const box = openSheet({ icon: "🎯", title: `미션 ${missionCount()} / 7` });
    const nowKey = (MISSIONS.find((m) => !done(m.key)) || {}).key;
    const st = currentStep();
    box.innerHTML = `${st ? `<p class="now-todo">📍 <b>지금 할 일</b> · ${st[4]}</p>` : ""}<div class="mlist">${MISSIONS.map((m) => `
      <div class="mrow ${done(m.key) ? "done" : m.key === nowKey ? "now" : ""}">
        <div class="ic">${m.icon}</div>
        <div><b>${m.name}</b><small>${m.sub} · ${m.zone}구역</small></div>
        <div class="st">${done(m.key) ? "✓ 완료" : m.key === nowKey ? "진행 중" : "남음"}</div>
      </div>`).join("")}</div>`;
    footBtns([{ label: "닫기", fn: closeSheet }]);
  };

  /* ================= 시간 ================= */
  const startTimer = () => {
    stopTimer();
    if (F("door")) return;
    timerId = setInterval(() => {
      S.elapsed++;
      if (S.elapsed % 5 === 0) save();
      renderTimer();
      if (S.limit && !S.practice && S.elapsed >= S.limit) timeUp();
    }, 1000);
  };
  const stopTimer = () => { clearInterval(timerId); timerId = null; };
  const timeUp = () => {
    stopTimer();
    save();
    snd.err();
    pop({
      icon: "⏰", title: "시간이 다 됐어요!",
      html: `<p>지금까지 해결한 미션은 <b>${missionCount()} / 7</b>이에요.</p><p>연습 모드로 끝까지 해 볼 수 있어요. 결과 보고서에는 '시간 초과 후 완료'로 적혀요.</p>`,
      buttons: [{ label: "처음부터 다시", cls: "ghost", fn: restart }, { label: "연습 모드로 계속하기", fn: () => { S.practice = true; save(); startTimer(); render(); } }],
    });
  };

  /* ================= 시작, 이어하기 ================= */
  const briefing = (first) => {
    const box = openSheet({ icon: "🚨", title: "비상 상황! 발명센터 출입문이 모두 잠겼어요", closable: !first });
    let minutes = S.limit / 60;
    const draw = () => {
      box.innerHTML = `
        <div class="brief">
          <img src="${IMG}briefing-lockdown.webp" alt="잠긴 철문 앞에서 놀란 민지와 친구들">
          <div>
            <h3>여러분은 발명 캠프에 온 예비 발명가예요.</h3>
            <ul>
              <li>폭우 때문에 버려진 <b>일회용 우산 비닐</b>이 배수구를 막아서, 센터의 모든 문이 잠겼어요.</li>
              <li>비닐이 필요 없는 <b>친환경 우산</b>을 발명하고 <b>특허를 출원</b>해야 문이 열려요.</li>
              <li>4개 구역에서 <b>미션 7개</b>를 풀고, 마지막에 <b>도어락 암호</b>를 맞혀 탈출하세요.</li>
              <li>장면 속 물건을 직접 눌러 단서를 찾으세요. 다른 구역은 화면 양쪽 끝이나 문을 눌러 이동해요. 막히면 위쪽 <b>💡 힌트</b>를 누르면 잠깐 위치가 보여요. (힌트 횟수는 기록돼요)</li>
            </ul>
            ${first ? `<div class="label">⏱ 제한 시간</div>
            <div class="times">${[[45, "45분 (기본)"], [30, "30분 (도전)"], [0, "시간 제한 없음"]].map(([m, t]) => `<button type="button" class="time-btn ${minutes === m ? "on" : ""}" data-m="${m}">${t}</button>`).join("")}</div>` : ""}
          </div>
        </div>`;
      $$(".time-btn", box).forEach((b) => { b.onclick = () => { snd.click(); minutes = +b.dataset.m; draw(); }; });
    };
    draw();
    footBtns([{ label: first ? "🚪 실습실로 들어가기" : "닫기", cls: first ? "big" : "", id: "btn-start", fn: () => {
      if (first) {
        S = fresh();
        S.started = true;
        S.limit = minutes * 60;
        save();
        closeSheet();
        startTimer();
        render();
        say([
          sys("비상 안내 방송", "🚨", "비상! 비상! 배수구가 막혀 센터의 모든 출입문이 잠겼습니다."),
          mj("문이 다 잠겼어! 친환경 우산을 발명하고 특허를 내야 나갈 수 있대."),
          mj("방 안을 구석구석 눌러 보면서 단서를 찾아보자. 화면 <b>양쪽 끝</b>이나 <b>문</b>을 누르면 다른 구역으로 갈 수 있어. 정말 막히면 위쪽 <b>💡 힌트</b>를 눌러!"),
        ]);
      } else closeSheet();
    } }]);
  };

  const restart = () => {
    stopTimer();
    clearSave();
    S = fresh();
    closePop();
    if (!el.sheet.hidden) { el.sheet.hidden = true; sheetClose = null; }
    talkQ = null;
    el.talk.hidden = true;
    render();
    briefing(true);
  };

  const resumeOrStart = () => {
    const d = load();
    if (!d || !d.started) return briefing(true);
    pop({
      icon: "💾", title: "이어서 할까요?",
      html: `<p>저장된 게임이 있어요. 미션 <b>${MISSIONS.filter((m) => (m.key === "drawers" ? d.it.cap && d.it.cup : d.f[m.key])).length} / 7</b>, ${d.zone + 1}구역에서 멈췄어요.</p>`,
      buttons: [
        { label: "처음부터", cls: "ghost", fn: () => { clearSave(); S = fresh(); render(); briefing(true); } },
        { label: "이어서 하기", fn: () => {
          S = Object.assign(fresh(), d);
          render();
          if (F("door")) victory();
          else if (S.limit && !S.practice && S.elapsed >= S.limit) timeUp();
          else startTimer();
        } },
      ],
    });
  };

  /* ================= 관리자 (Ctrl/⌘ + Shift + A) ================= */
  const admin = () => {
    pop({
      icon: "🔑", title: "교사용 관리자",
      html: `<p>관리자 암호를 입력하세요.</p><div class="field"><input id="admin-pw" type="password" autocomplete="off" style="text-align:center"></div><p id="admin-err" style="color:#dc2626;font-weight:800"></p>`,
      buttons: [{ label: "취소", cls: "ghost" }, { label: "확인", id: "admin-ok", keep: true, fn: () => {
        if ($("#admin-pw").value === ADMIN_PW) { closePop(); adminPanel(); }
        else { snd.err(); $("#admin-err").textContent = "암호가 맞지 않아요."; }
      } }],
    });
    const inp = $("#admin-pw");
    setTimeout(() => inp.focus(), 50);
    inp.onkeydown = (e) => { if (e.key === "Enter") $("#admin-ok").click(); };
  };

  const solve = {
    m1: () => { S.f.m1a = S.f.m1 = true; addClue("💡 미션 1 · 발명과 발견, SCAMPER", "SCAMPER 발명 기법 = 모두 7가지"); },
    parts1: () => { S.f.blueprint = true; S.it.frame = true; },
    m2: () => { S.f.boards = S.f.m2 = true; S.it.key = true; addClue("⚖️ 미션 2 · 지식재산권 5가지", "지식재산권 = 모두 5가지"); },
    m3: () => { S.f.notebook = S.f.m3 = true; addClue("🔎 미션 3 · 특허를 받기 위한 요건", "특허 요건 = 모두 3가지"); },
    parts: () => { ["key", "frame", "gasket", "cap", "cup"].forEach((k) => { S.it[k] = true; }); S.f.blueprint = true; },
    m4: () => { S.f.m4 = true; S.it.proto = true; },
    m5: () => { S.f.m5 = true; addClue("📜 미션 5 · 특허 출원", "출원서 항목 = 모두 4가지"); },
  };
  const adminPanel = () => {
    const box = openSheet({ icon: "🔑", title: "교사용 관리자 콘솔" });
    box.innerHTML = `
      <div class="sec"><h3>구역 이동</h3><div class="admin-grid">${ZONES.map((z, i) => `<button type="button" class="btn ghost" data-warp="${i}">${z.no}구역 ${z.name}</button>`).join("")}</div></div>
      <div class="sec"><h3>미션 바로 해결</h3><div class="admin-grid">
        <button type="button" class="btn ghost" data-s="m1">미션 1</button>
        <button type="button" class="btn ghost" data-s="m2">미션 2 (+ 마스터 키)</button>
        <button type="button" class="btn ghost" data-s="m3">미션 3</button>
        <button type="button" class="btn ghost" data-s="parts">부품 모두 받기</button>
        <button type="button" class="btn ghost" data-s="m4">미션 4</button>
        <button type="button" class="btn ghost" data-s="m5">미션 5</button>
        <button type="button" class="btn" data-s="all">도어락 전까지 모두 해결</button>
      </div></div>
      <div class="sec"><h3>도구</h3><div class="admin-grid">
        <button type="button" class="btn ghost" id="adm-debug">클릭 영역 표시 ${document.body.classList.contains("debug") ? "끄기" : "켜기"}</button>
        <button type="button" class="btn ghost" id="adm-tags">이름표 항상 보이기 ${alwaysTags ? "끄기" : "켜기"}</button>
        <button type="button" class="btn ghost" id="adm-timer">${timerId ? "타이머 멈추기" : "타이머 다시 켜기"}</button>
        <button type="button" class="btn ghost" id="adm-time">남은 시간 5분 더하기</button>
        <button type="button" class="btn red" id="adm-reset">처음부터 다시</button>
      </div></div>
      <div class="sec"><h3>정답표</h3><ul class="answer-key">
        <li>미션 1: 자연에 원래 있던 것 = 발견 / SCAMPER: 페트병 S, 연필 C, 벨크로 A, 주름 빨대 M, 포스트잇 P, 선풍기 E, 케첩 R</li>
        <li>미션 2: 가스켓 특허권, 자석 컵 실용신안권, 캡 겉모양 디자인권, 로고 상표권, 웹툰 저작권</li>
        <li>미션 3: (우산 AND 빗물) NOT 비닐</li>
        <li>신소재 서랍: 규조토 캡 S 대체하기, 자석 컵 C 결합하기</li>
        <li>미션 4: 가스켓 B 우산대, 물받이 컵 A 꼭지 끝, 규조토 캡 C 손잡이</li>
        <li>미션 5: 가스켓 친환경 우산 / 생활용품(우산) 분야 / 비닐을 줄이고 빗물이 떨어지지 않음 / 우산대를 따라 움직이는 탄성 가스켓을 갖춘 우산</li>
        <li>도어락: <b>${DOOR_CODE}</b> (SCAMPER 7, 권리 5, 특허 요건 3, 출원서 항목 4)</li>
        <li>클릭 영역 위치는 game-config.js에서 고쳐요.</li>
      </ul></div>`;
    $$("[data-warp]", box).forEach((b) => { b.onclick = () => { S.zone = +b.dataset.warp; save(); closeSheet(); toast(`${ZONES[S.zone].no}구역으로 이동했어요.`); }; });
    $$("[data-s]", box).forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.s;
        if (!S.started) { S.started = true; }
        if (k === "all") ["m1", "parts1", "m2", "m3", "parts", "m4", "m5"].forEach((x) => solve[x]());
        else solve[k]();
        save(); render(); toast("처리했어요.");
      };
    });
    $("#adm-debug", box).onclick = () => { document.body.classList.toggle("debug"); render(); adminPanel(); };
    $("#adm-tags", box).onclick = () => {
      alwaysTags = !alwaysTags;
      try { localStorage.setItem(TAGS_KEY, alwaysTags ? "1" : "0"); } catch (e) { /* 무시 */ }
      render(); adminPanel();
      toast(alwaysTags ? "이 기기에서 이름표가 항상 보여요." : "이름표를 숨겼어요. 힌트 단추로만 보여요.");
    };
    $("#adm-timer", box).onclick = () => { if (timerId) stopTimer(); else startTimer(); adminPanel(); };
    $("#adm-time", box).onclick = () => { S.elapsed = Math.max(0, S.elapsed - 300); save(); renderTimer(); toast("5분을 더했어요."); };
    $("#adm-reset", box).onclick = () => { closeSheet(); restart(); };
    footBtns([{ label: "닫기", fn: closeSheet }]);
  };

  /* ================= 힌트 ================= */
  const useHint = () => {
    if (talking() || hintLeft > 0 || !currentStep()) return;
    snd.ok();
    S.hints = (S.hints || 0) + 1;
    save();
    hintLeft = HINT_SECONDS;
    render();
    const st = currentStep();
    if (st) toast("💡 " + st[3] + (st[1] !== S.zone ? ` (${ZONES[st[1]].no}구역)` : ""), false, HINT_SECONDS * 1000);
    clearInterval(hintId);
    hintId = setInterval(() => {
      hintLeft--;
      if (hintLeft <= 0) { hintLeft = 0; clearInterval(hintId); }
      render();
    }, 1000);
  };

  /* ================= 버튼, 키보드 ================= */
  el.hint.onclick = useHint;
  $("#btn-bag").onclick = () => { if (talking()) return; snd.click(); bag(); };
  el.talk.onclick = nextLine;
  el.sX.onclick = () => { snd.click(); closeSheet(); };
  $("#btn-clues").onclick = () => { if (!talking()) { snd.click(); clues(); } };
  $("#btn-concepts").onclick = () => { if (!talking()) { snd.click(); concepts(); } };
  $("#btn-missions").onclick = () => { if (!talking()) { snd.click(); missionList(); } };
  $("#btn-sound").onclick = (e) => { const on = snd.toggle(); e.currentTarget.textContent = on ? "🔊" : "🔇"; };

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "A" || e.key === "a" || e.code === "KeyA")) {
      e.preventDefault();
      if (el.pop.hidden) admin();
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
    if (typing) return;
    if (!el.pop.hidden) return;
    if (talking() && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) { e.preventDefault(); return nextLine(); }
    if (!el.sheet.hidden) {
      if (e.key === "Escape" && !el.sX.hidden) closeSheet();
      if (doorKeys && $("#pad-screen")) {
        if (/^[0-9]$/.test(e.key)) doorKeys(e.key);
        else if (e.key === "Backspace") doorKeys("del");
        else if (e.key === "Enter") doorKeys("ok");
      }
    }
  });

  // 테스트와 관리용
  window.__ipEscape = { get state() { return S; }, goZone, render, solve, save };

  render();
  resumeOrStart();
})();
