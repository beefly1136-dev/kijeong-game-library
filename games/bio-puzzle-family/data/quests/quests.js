/* 마을 단계·스토리 의뢰 데이터 (명세 3장) */
window.BPF_DATA = window.BPF_DATA || {};
BPF_DATA.village = [
  null,
  { name: '낡은 연구실', unlock: '광장 · 미니게임 센터 · 농장 · 첫 입양', slots: 1 },
  { name: '연구 공방', unlock: '발효 상점 · 새 미니게임', slots: 1,
    req: [{ type: 'clears', n: 3, text: '미니게임 3종 각 1회 클리어' }, { type: 'petStage', stage: 2, n: 1, text: '동물 1마리 2단계' }] },
  { name: '바이오센터', unlock: '유전 연구관 · 동물 2마리까지 · 새 미니게임', slots: 2,
    req: [{ type: 'clears', n: 5, text: '미니게임 5종 각 1회 클리어' }, { type: 'petStage', stage: 3, n: 1, text: '동물 1마리 3단계' }] },
  { name: '연구 단지', unlock: '환경 숲 · 동물 4마리까지 · 모든 미니게임', slots: 4,
    req: [{ type: 'clears', n: 7, text: '미니게임 7종 각 1회 클리어' }, { type: 'petStage', stage: 4, n: 2, text: '동물 2마리 4단계' }] },
  { name: '바이오빌리지', unlock: '축제 광장 · 마을 엔딩', slots: 4,
    req: [{ type: 'petStage', stage: 5, n: 4, text: '동물 4마리 모두 최종 단계' }, { type: 'quest', id: 'q_final', text: '마지막 윤리·GMO 스토리 의뢰 완료' }] }
];

/* 스토리 의뢰 — 박사·NPC가 주는 임무. cond 충족 후 "완료 보고" */
BPF_DATA.quests = [
  { id: 'q_intro', from: 'dr', stage: 1, title: '연구 마을에 온 걸 환영해!', text: '미니게임 센터에서 아무 게임이나 한 판 해 보렴. 연구원의 첫걸음이야!',
    cond: { type: 'plays', n: 1 }, reward: { bp: 50, food: 2 } },
  { id: 'q_care', from: 'dr', stage: 1, title: '첫 친구 돌보기', text: '농장에서 동반 동물에게 먹이를 주고 쓰다듬어 줘. 애정과 건강이 30이 되면 성장 준비 끝!',
    cond: { type: 'petStat', stat: 'love', n: 30 }, reward: { bp: 40, research: 1 } },
  { id: 'q_ferment', from: 'shop', stage: 2, title: '발효 상점 납품', text: '바이오 발효 공장에서 B등급 이상을 받아 줘! 어려우면 세 번 클리어해도 좋아.',
    cond: { type: 'grade', game: 'g02', grade: 'B' }, reward: { bp: 80, food: 4 } },
  { id: 'q_breed', from: 'farmer', stage: 2, title: '생명 기술은 어디에 쓰일까?', text: '생명 기술 분류 센터를 클리어해 봐. 생명 기술은 의료, 식량 생산·농업, 환경·에너지 분야에서 쓰인단다.',
    cond: { type: 'clear', game: 'g06' }, reward: { bp: 80, decor: 2 } },
  { id: 'q_gmo', from: 'gene', stage: 3, title: 'GMO는 어떻게 평가할까?', text: 'GMO 메이커에서 안전성 검토까지 마친 연구를 완료해 줘. 작물마다 따로 평가하는 게 핵심이야.',
    cond: { type: 'clear', game: 'g04' }, reward: { bp: 100, research: 2 } },
  { id: 'q_recomb', from: 'gene', stage: 3, title: '유전자를 자르고 붙여라', text: '유전자 재조합 연구소에서 과정을 완성해 줘. 제한 효소로 자르고 연결 효소로 붙이는 거야!',
    cond: { type: 'clear', game: 'g05' }, reward: { bp: 100, research: 2 } },
  { id: 'q_forest', from: 'eco', stage: 4, title: '숲을 살리는 미생물', text: '생물 정화 대작전 B등급 이상! 미생물과 식물로 오염을 줄이는 기술이야. 세 번 클리어해도 인정해 줄게.',
    cond: { type: 'grade', game: 'g09', grade: 'B' }, reward: { bp: 120, decor: 3 } },
  { id: 'q_ethics', from: 'fest', stage: 4, title: '축제 준비 회의', text: '생명윤리 심판관에서 A등급 이상을 받거나 세 번 클리어해 줘. 축제에서 시민 토론회를 열 거야.',
    cond: { type: 'grade', game: 'g10', grade: 'A' }, reward: { bp: 150, research: 2 } },
  { id: 'q_final', from: 'dr', stage: 4, title: '마지막 의뢰: 시민 토론회', text: 'GMO 메이커와 생명윤리 심판관을 모두 B등급 이상(또는 세 번)으로 클리어하고, 토론회에서 시민들의 질문 세 가지에 답해 줘.',
    cond: { type: 'multi', list: [{ type: 'grade', game: 'g04', grade: 'B' }, { type: 'grade', game: 'g10', grade: 'B' }] }, reward: { bp: 200 },
    finale: true }
];

/* 시민 토론회(마지막 의뢰) — 정답은 '개별 평가' 원칙 */
BPF_DATA.finale = [
  { q: '농부: "새 해충 저항성 GM 옥수수를 우리 마을에서 길러도 될까요?" 연구원으로서 어떤 답이 가장 알맞을까요?',
    options: [
      { t: 'GMO는 무조건 안전하니까 바로 길러도 돼요.', ok: false, why: '유전자 변형 생물체는 안전성과 생태계 교란에 대한 우려가 있어요. 무조건 안전하다고 단정할 수 없어요.' },
      { t: '이 작물의 안전성 평가 결과와 우리 지역 생태계에 줄 영향을 확인하고, 주민과 함께 결정해요.', ok: true, why: '맞아요! 작물과 지역마다 안전성과 환경 영향을 꼼꼼히 확인하고, 함께 의논해서 결정하는 것이 좋아요.' },
      { t: 'GMO는 무조건 위험하니까 절대 안 돼요.', ok: false, why: '무조건 위험하다고 단정할 수도 없어요. 일방적으로 반대하면 식량 문제 해결 같은 좋은 점을 얻을 기회도 사라질 수 있어요.' }
    ] },
  { q: '학생: "새로운 약을 만들려면 동물 실험을 꼭 해야 하나요? 동물이 불쌍해요."',
    options: [
      { t: '사람에게 도움이 되니 동물은 신경 쓰지 않아도 돼요.', ok: false, why: '동물의 생명도 존중해야 해요. 생명을 가볍게 여기는 태도는 생명 윤리에 어긋나요.' },
      { t: '약 개발을 모두 그만둬야 해요.', ok: false, why: '약 개발을 멈추면 아픈 사람을 치료할 기회가 사라져요. 생명 윤리와 기술 발전의 균형을 찾아야 해요.' },
      { t: '조직 배양이나 컴퓨터 모의실험처럼 동물 실험을 대신할 방법을 개발하고 넓혀 가요.', ok: true, why: '맞아요! 교과서에서도 조직 배양이나 컴퓨터 모의실험으로 동물 실험을 대체하는 방안을 소개해요.' }
    ] },
  { q: '할머니: "수명을 늘리는 치료가 너무 비싸서 부자만 받을 수 있다던데, 어쩌면 좋을까요?"',
    options: [
      { t: '비용을 지원하는 제도를 만들고, 누구나 이용할 수 있는 값싼 기술도 함께 연구해요.', ok: true, why: '맞아요! 생명 기술의 혜택이 경제적 여건에 따라 불평등해지는 「생명의 빈익빈 부익부」 문제를 줄이려면 제도와 기술이 함께 노력해야 해요.' },
      { t: '돈이 많은 사람이 좋은 기술을 쓰는 건 당연해요.', ok: false, why: '생명과 건강에 관한 혜택이 경제적 여건에 따라 갈리는 것은 우리가 극복해야 할 과제예요.' },
      { t: '비싼 기술은 아예 개발하지 못하게 막아요.', ok: false, why: '개발을 막기만 하면 나중에 더 많은 사람이 누릴 기회까지 사라져요.' }
    ] }
];
