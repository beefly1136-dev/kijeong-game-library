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
  acceptedAnswers?: string[];
}

export interface OfflineMission {
  id: string;
  title: string;
  description: string;
  reward: number;
}

export interface ChosungItem {
  chosung: string;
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

export interface RoomState {
  roomCode: string;
  status: 'lobby' | 'playing' | 'finished';
  board: Tile[];
  teams: Team[];
  currentTeamIndex: number;
  currentRound: number;
  turnNumber: number;
  turnPhase: 'waiting_roll' | 'rolling' | 'moving' | 'event';
  feverTime: boolean;
  paused: boolean;
  dice: {
    rolling: boolean;
    values: number[];
    isDoubleItem: boolean;
    total: number;
  };
  activeEvent: ActiveEvent | null;
  lastBanner: { text: string; subtext?: string; ts: number } | null;
  settings: {
    maxRounds: number;
    feverLastRounds: number;
    lapBonus: number;
    customJoinBaseUrl: string;
  };
  awards: AwardEntry[];
}

export interface CustomContent {
  quizzes: QuizItem[];
  offlineMissions: OfflineMission[];
}

export interface NetworkInfo {
  lanIp: string;
  port: number;
  suggestedBaseUrl: string;
  tunnelUrl: string | null;
  tunnelStatus: 'idle' | 'starting' | 'connected' | 'error';
  tunnelError?: string;
}

export const AVATAR_OPTIONS = [
  { label: '여우', path: '/images/avatar-fox.jpg', color: '#F97316' },
  { label: '펭귄', path: '/images/avatar-penguin.jpg', color: '#0EA5E9' },
  { label: '개구리', path: '/images/avatar-frog.jpg', color: '#10B981' },
  { label: '토끼', path: '/images/avatar-rabbit.jpg', color: '#8B5CF6' },
  { label: '곰돌이', path: '/images/avatar-bear.jpg', color: '#EC4899' },
  { label: '시바견', path: '/images/avatar-shiba.jpg', color: '#14B8A6' },
  { label: '고양이', path: '/images/avatar-cat.svg', color: '#EAB308' },
  { label: '드래곤', path: '/images/avatar-dragon.svg', color: '#6366F1' },
];

export const ITEM_LABELS: Record<ItemType, { name: string; icon: string; desc: string }> = {
  double_dice: { name: '주사위 2배권', icon: '🎲', desc: '주사위 2개를 동시에 굴립니다!' },
  shield: { name: '방어막', icon: '🛡️', desc: '상대의 점수 뺏기를 1회 자동 방어!' },
  escape_island: { name: '무인도 탈출권', icon: '⛵', desc: '무인도에서 즉시 탈출!' },
};
