export type TileType =
  | 'start'
  | 'quiz'
  | 'rps'
  | 'steal'
  | 'bonus'
  | 'minigame'
  | 'offline'
  | 'island'
  | 'roulette';

export interface Tile {
  index: number;
  type: TileType;
  title: string;
  shortTitle: string;
  color: string;
  accent: string;
  image?: string;
}

export type ItemType = 'double_dice' | 'shield' | 'escape_island';

export interface TeamStats {
  quizCorrect: number;
  rpsWins: number;
  diceSum: number;
  diceRolls: number;
  minigameWins: number;
  pointsStolenFrom: number;
  emojisSent: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  avatar: string;
  score: number;
  position: number;
  laps: number;
  islandTurns: number;
  items: ItemType[];
  /** 자기 차례 퀴즈 연속 정답 수 */
  quizStreak?: number;
  connectedSocketId: string | null;
  connected: boolean;
  stats: TeamStats;
}

export interface QuizItem {
  id: string;
  category: string;
  inputType: 'choice' | 'text';
  question: string;
  options?: [string, string, string, string];
  answerIndex?: number;
  acceptedAnswers?: string[]; // First entry is canonical answer for display
}

export interface OfflineMission {
  id: string;
  title: string;
  description: string;
  reward: number;
}

export interface ChosungItem {
  chosung: string; // e.g. 'ㄱㅈ' (2 letters, super easy & many answers!)
  hint: string;
  sampleWords: string[];
}

export interface ChosungSubmission {
  id: string;
  teamId: string;
  word: string;
}

export type MinigameKind =
  | 'nunchi'
  | 'tap_relay'
  | 'chosung'
  | 'timing'
  | 'number_guess'
  | 'quick_math'
  | 'balance'
  | 'lucky_box'
  | 'ox_quiz';

export interface BalanceQuestion {
  title: string;
  a: string;
  b: string;
}

export interface OxItem {
  q: string;
  a: boolean;
}

export type QuizLevel = 'easy' | 'hard';

export interface QuizAnswer {
  optionIndex?: number;
  text?: string;
  correct: boolean;
  /** 선생님이 정답으로 인정 */
  approved?: boolean;
}

export interface QuizAward {
  teamId: string;
  delta: number;
  reason: string;
}

export const SHOP_PRICES: Record<ItemType, number> = {
  double_dice: 150,
  shield: 120,
  escape_island: 100,
};
export const SHOP_MAX_PER_ITEM = 2;

export const QUIZ_POINTS = {
  easy: { actor: 150, other: 50, time: 20 },
  hard: { actor: 300, other: 100, time: 30 },
} as const;

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export type ActiveEvent =
  | {
      type: 'quiz';
      tileTitle: string;
      teamId: string;
      /** easy = 객관식, hard = 넌센스 주관식 */
      level: QuizLevel | null;
      quiz: QuizItem | null;
      phase: 'choose_level' | 'answering' | 'result';
      /** 모든 모둠이 동시에 답합니다 */
      answers: Record<string, QuizAnswer>;
      timeLeft: number;
      resultMessage: string;
      awards: QuizAward[];
      /** 차례 모둠의 연속 정답 수(이번 문제 반영 후) */
      streak: number;
      /** 이번 문제 전 연속 정답 수 */
      prevStreak: number;
    }
  | {
      type: 'rps';
      tileTitle: string;
      teamId: string;
      phase: 'choosing' | 'reveal' | 'result';
      teamChoice: RpsChoice | null;
      teacherChoice: RpsChoice | null;
      bets: Record<string, 'team' | 'teacher'>;
      outcome: 'win' | 'draw' | 'lose' | null;
      resultMessage: string;
      pointsAwarded: number;
    }
  | {
      type: 'steal';
      tileTitle: string;
      teamId: string;
      phase: 'pick_card' | 'pick_target' | 'result';
      cards: { id: number; kind: 'steal_target' | 'swap_100' | 'donate_all' | 'steal_random'; label: string }[];
      pickedCardIndex: number | null;
      targetTeamId: string | null;
      blockedByShield: boolean;
      resultMessage: string;
    }
  | {
      type: 'bonus';
      tileTitle: string;
      teamId: string;
      phase: 'opening' | 'result';
      rewardKind: 'points' | 'double_dice' | 'shield' | 'escape_island';
      rewardLabel: string;
      pointsAwarded: number;
      /** 다른 모둠의 예측: 점수만 / 아이템 */
      bets: Record<string, 'points' | 'item'>;
      betWinners: string[];
    }
  | {
      type: 'minigame';
      tileTitle: string;
      teamId: string;
      gameKind: MinigameKind;
      phase: 'ready' | 'playing' | 'result';
      timeLeft: number;
      nunchiChoices: Record<string, number>;
      tapCounts: Record<string, number>;
      chosung?: ChosungItem;
      chosungSubmissions: ChosungSubmission[];
      /** 사전에 없어 보류된 단어(선생님이 인정할 수 있음) */
      chosungRejected?: ChosungSubmission[];
      chosungLastNotice?: string;
      /** 시간 감각: 목표 초, 모둠별로 멈춘 시각(ms) */
      timingTarget?: number;
      timingPresses?: Record<string, number>;
      /** 숫자 맞히기: 모둠별 추측, 결과 때 공개되는 정답 */
      guesses?: Record<string, number>;
      secretNumber?: number | null;
      /** 빠른 계산: 문제(정답은 호스트만 가짐), 모둠별 맞힌 개수 */
      mathProblems?: string[];
      mathProgress?: Record<string, number>;
      mathDoneMs?: Record<string, number>;
      /** 밸런스 게임: 질문, 모둠별 선택 */
      balance?: BalanceQuestion;
      balanceVotes?: Record<string, 'a' | 'b'>;
      /** 행운의 상자: 상자 수, 모둠별 고른 상자, 결과 때 공개되는 점수 */
      boxCount?: number;
      boxPicks?: Record<string, number>;
      boxValues?: number[] | null;
      /** OX 퀴즈: 문장(정답은 결과 때 공개), 모둠별 답 */
      oxQuestions?: string[];
      oxAnswers?: Record<string, boolean[]>;
      oxTruth?: boolean[] | null;
      resultMessage: string;
      rankings: { teamId: string; delta: number; detail: string }[];
    }
  | {
      type: 'offline';
      tileTitle: string;
      teamId: string;
      mission: OfflineMission;
      phase: 'performing' | 'result';
      success: boolean | null;
      resultMessage: string;
      pointsAwarded: number;
    }
  | {
      type: 'island';
      tileTitle: string;
      teamId: string;
      phase: 'trapped' | 'escape_quiz' | 'result';
      escaped: boolean;
      dicePair: [number, number] | null;
      resultMessage: string;
      quiz?: QuizItem;
      selectedIndex?: number | null;
      timeLeft?: number;
    }
  | {
      type: 'roulette';
      tileTitle: string;
      teamId: string;
      phase: 'ready' | 'spinning' | 'result';
      segments: { id: number; label: string; color: string; effect: string }[];
      winningIndex: number | null;
      resultMessage: string;
      /** 다른 모둠이 예측한 칸 번호 */
      bets: Record<string, number>;
      betWinners: string[];
    };

export type TurnPhase = 'waiting_roll' | 'rolling' | 'moving' | 'event';

export interface DiceState {
  rolling: boolean;
  values: number[];
  isDoubleItem: boolean;
  total: number;
}

export interface AwardEntry {
  id: string;
  title: string;
  icon: string;
  teamId: string;
  teamName: string;
  teamAvatar: string;
  teamColor: string;
  detail: string;
}

export interface RoomSettings {
  maxRounds: number;
  feverLastRounds: number;
  lapBonus: number;
  customJoinBaseUrl: string;
}

export interface RoomState {
  roomCode: string;
  status: 'lobby' | 'playing' | 'finished';
  board: Tile[];
  teams: Team[];
  currentTeamIndex: number;
  currentRound: number;
  turnNumber: number;
  turnPhase: TurnPhase;
  feverTime: boolean;
  paused: boolean;
  dice: DiceState;
  activeEvent: ActiveEvent | null;
  lastBanner: { text: string; subtext?: string; ts: number } | null;
  settings: RoomSettings;
  awards: AwardEntry[];
  /** 결과 화면 뒤 다음 모둠으로 자동으로 넘어가기까지 남은 초 */
  autoNextIn?: number | null;
  /** 게임 시작 순서를 정하는 번개 반응 대결 */
  orderGame?: OrderGame | null;
}

export interface OrderGame {
  /** ready: 준비, wait: 신호 기다리기(누르면 부정 출발), go: 지금 누르기!, result: 순서 발표 */
  phase: 'ready' | 'wait' | 'go' | 'result';
  /** 신호 뒤 누르기까지 걸린 시간(ms) */
  presses: Record<string, number>;
  fouls: string[];
  /** 결정된 순서(모둠 id) */
  order: string[];
}

export interface CustomContent {
  quizzes: QuizItem[];
  offlineMissions: OfflineMission[];
}
