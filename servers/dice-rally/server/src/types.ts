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
  | 'red_light'
  | 'chosung'
  | 'timing'
  | 'number_guess'
  | 'quick_math'
  | 'color_word'
  | 'odd_one'
  | 'memory'
  | 'balance'
  | 'lucky_box'
  | 'cave'
  | 'ox_quiz';

/** 폰에서 하나씩 푸는 레이스 문제 */
export type RaceProblem =
  | { kind: 'math'; q: string }
  /** 글자(word)와 잉크색(ink)은 색 번호. ask가 가리키는 쪽을 고릅니다 */
  | { kind: 'color'; word: number; ink: number; ask: 'ink' | 'word' }
  /** 같은 글자들 사이에서 다른 글자 하나 찾기 */
  | { kind: 'odd'; cells: string[]; cols: number };

export type NumberHint = 'up' | 'down' | 'hit';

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

/** 폰이 보내는 미니게임 동작 */
export interface MinigamePayload {
  choice?: number;
  steps?: number;
  foul?: boolean;
  answer?: string;
  stopMs?: number;
  guess?: number;
  solve?: number;
  vote?: 'a' | 'b';
  box?: number;
  ox?: boolean;
  light?: number;
  cave?: 'stay' | 'leave';
}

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
      phase: 'ready' | 'countdown' | 'playing' | 'result';
      /** 시작 전 3·2·1 */
      countdown?: number;
      timeLeft: number;

      /** 레이스형(이인삼각·무궁화·계산·색깔·다른 글자·기억력): 모둠별 전진 칸, 결승 칸, 완주 시각(ms) */
      progress?: Record<string, number>;
      goal?: number;
      doneMs?: Record<string, number>;
      problems?: RaceProblem[];
      /** 모둠별 틀린 횟수(폰이 '땡' 표시에 씀) */
      wrongs?: Record<string, number>;

      /** 무궁화 꽃: 신호와 모둠별 들킨 횟수 */
      light?: 'green' | 'warn' | 'red';
      caught?: Record<string, number>;

      /** 눈치 보석: 기둥별 점수, 모둠별 고른 기둥(1부터) */
      gems?: number[];
      nunchiChoices: Record<string, number>;

      chosung?: ChosungItem;
      chosungSubmissions: ChosungSubmission[];
      /** 사전에 없어 보류된 단어(선생님이 인정할 수 있음) */
      chosungRejected?: ChosungSubmission[];
      /** 모둠별 마지막 안내 문구 */
      chosungNotices?: Record<string, string>;

      /** 시간 감각: 목표 초, 모둠별로 멈춘 시각(ms) */
      timingTarget?: number;
      timingPresses?: Record<string, number>;

      /** 업다운 숫자: 모둠별 추측 기록, 결과 때 공개되는 정답 */
      guesses?: Record<string, { n: number; hint: NumberHint }[]>;
      secretNumber?: number | null;

      /** 텔레파시 밸런스: 질문, 모둠별 선택 */
      balance?: BalanceQuestion;
      balanceVotes?: Record<string, 'a' | 'b'>;

      /** 행운의 상자: 상자 수, 모둠별 고른 상자, 결과 때 공개되는 점수 */
      boxCount?: number;
      boxPicks?: Record<string, number>;
      boxValues?: number[] | null;

      /** OX 서바이벌: 한 문제씩 진행 */
      oxRound?: number;
      oxTotal?: number;
      oxStep?: 'answer' | 'reveal';
      oxQuestion?: string;
      oxPicks?: Record<string, boolean>;
      oxTruth?: boolean | null;
      oxScores?: Record<string, number>;
      oxHistory?: OxItem[];

      /** 기억력 불빛: 지금 켜진 색 번호 */
      memoryStep?: 'show' | 'input';
      memoryLit?: number | null;
      memoryOut?: Record<string, boolean>;

      /** 보물 동굴: 욕심내다 함정에 걸리면 모두 잃음 */
      caveRound?: number;
      caveMax?: number;
      caveStep?: 'choose' | 'reveal';
      caveIn?: string[];
      cavePot?: number;
      caveRisk?: number;
      caveBank?: Record<string, number>;
      caveChoice?: Record<string, 'stay' | 'leave'>;
      caveCard?: { kind: 'gem' | 'trap'; value: number } | null;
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
