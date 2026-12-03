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

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export type ActiveEvent =
  | {
      type: 'quiz';
      tileTitle: string;
      teamId: string;
      quiz: QuizItem;
      phase: 'answering' | 'steal_open' | 'steal_answering' | 'result';
      stealerTeamId: string | null;
      selectedIndex: number | null;
      submittedText: string | null;
      correct: boolean | null;
      resultMessage: string;
      pointsAwarded: number;
      timeLeft: number;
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
    }
  | {
      type: 'minigame';
      tileTitle: string;
      teamId: string;
      gameKind: 'nunchi' | 'tap_relay' | 'chosung';
      phase: 'ready' | 'playing' | 'result';
      timeLeft: number;
      nunchiChoices: Record<string, number>;
      tapCounts: Record<string, number>;
      chosung?: ChosungItem;
      chosungSubmissions: ChosungSubmission[];
      chosungLastNotice?: string;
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
      phase: 'trapped' | 'escape_roll' | 'result';
      escaped: boolean;
      dicePair: [number, number] | null;
      resultMessage: string;
    }
  | {
      type: 'roulette';
      tileTitle: string;
      teamId: string;
      phase: 'ready' | 'spinning' | 'result';
      segments: { id: number; label: string; color: string; effect: string }[];
      winningIndex: number | null;
      resultMessage: string;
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
}

export interface CustomContent {
  quizzes: QuizItem[];
  offlineMissions: OfflineMission[];
}
