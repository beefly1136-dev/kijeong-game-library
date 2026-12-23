import type { MinigameKind } from './types';

/** 미니게임 이름·설명 (TV·폰·교사 화면 공용) */
export const MINIGAME_INFO: Record<MinigameKind, { icon: string; title: string; desc: string }> = {
  nunchi: {
    icon: '🦊',
    title: '눈치 게임 (1·2·3 소수결)',
    desc: '1, 2, 3 중 하나를 고르세요. 가장 적은 모둠이 고른 번호를 선택한 모둠이 이겨요!',
  },
  tap_relay: {
    icon: '⚡',
    title: '12초 릴레이 광클 배틀',
    desc: '폰을 책상 가운데 두고 모둠원이 함께 12초 동안 신나게 연타하세요!',
  },
  chosung: {
    icon: '💡',
    title: '초성 낱말 많이 쓰기',
    desc: '초성에 맞는 2글자 낱말을 25초 동안 최대한 많이! 국어사전에 있는 낱말만 인정돼요.',
  },
  timing: {
    icon: '⏱️',
    title: '시간 감각 대결',
    desc: '시작하면 목표 시간이 나와요. 시계가 사라진 뒤 마음속으로 세다가 딱 그 시간에 STOP!',
  },
  number_guess: {
    icon: '🔢',
    title: '비밀 숫자 맞히기',
    desc: '1부터 100 사이 비밀 숫자를 한 번만 추측하세요. 가장 가까운 모둠이 이겨요!',
  },
  quick_math: {
    icon: '🧮',
    title: '빠른 계산 레이스',
    desc: '계산 문제 5개를 가장 빨리 푸는 모둠이 승리! 틀리면 다시 풀어요.',
  },
  balance: {
    icon: '⚖️',
    title: '다수결 밸런스 게임',
    desc: '둘 중 더 많은 모둠이 고를 것 같은 쪽을 선택! 다수 쪽에 선 모둠이 점수를 받아요.',
  },
  lucky_box: {
    icon: '🎁',
    title: '행운의 상자 고르기',
    desc: '상자를 하나씩 먼저 고르세요! 안에는 큰 점수도, 꽝도, 마이너스도 숨어 있어요.',
  },
  ox_quiz: {
    icon: '⭕',
    title: 'OX 상식 퀴즈 5문제',
    desc: '5개의 문장이 맞으면 O, 틀리면 X! 가장 많이 맞힌 모둠이 이겨요.',
  },
};
