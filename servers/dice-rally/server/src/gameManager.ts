/** socket.io Server와 브라우저 호스트가 모두 만족하는 방송 인터페이스 */
export interface Broadcaster {
  to(room: string): { emit(event: string, data: unknown): unknown };
}

import {
  BOARD_TILES,
  CHOSUNG_BANK,
  DEFAULT_OFFLINE_MISSIONS,
  DEFAULT_QUIZZES,
  ROULETTE_SEGMENTS,
  TEAM_PRESETS,
} from './boardData.js';
import {
  ActiveEvent,
  AwardEntry,
  CustomContent,
  ItemType,
  MinigameKind,
  MinigamePayload,
  OfflineMission,
  QuizItem,
  QuizLevel,
  QUIZ_POINTS,
  RoomState,
  SHOP_MAX_PER_ITEM,
  SHOP_PRICES,
  Tile,
  RpsChoice,
  Team,
} from './types.js';
import { awardRanking, initialMinigame, MINIGAME_KINDS, MINIGAME_SECONDS, MinigameEngine } from './minigameEngine.js';

const CHOSUNG_TABLE = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

function extractChosung(word: string): string | null {
  const cleaned = word.replace(/\s+/g, '');
  if (!cleaned) return null;
  let result = '';
  for (const ch of cleaned) {
    const code = ch.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return null; // Must be complete Hangul syllables
    const idx = Math.floor((code - 0xac00) / 588);
    result += CHOSUNG_TABLE[idx];
  }
  return result;
}

function normalizeAnswer(s: string): string {
  return s.replace(/[\s.,!?'"()\-_]/g, '').toLowerCase().trim();
}

function randomRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const AUTO_NEXT_SECONDS = 8;

const MINIGAME_COUNTDOWN = 3;
const DICE_ROLL_MS = 2300;
const HOP_MS = 430;
const LAND_MS = 750;

/**
 * 브라우저 탭이 뒤에 있으면 setTimeout이 1초 단위로 느려집니다.
 * P2P 호스트는 Web Worker 시계를 넣어 게임 진행 속도를 지킵니다.
 */
export interface Clock {
  setTimeout(fn: () => void, ms: number): number;
  clearTimeout(id: number): void;
  setInterval(fn: () => void, ms: number): number;
  clearInterval(id: number): void;
}
let clock: Clock = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms) as unknown as number,
  clearTimeout: (id) => globalThis.clearTimeout(id),
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms) as unknown as number,
  clearInterval: (id) => globalThis.clearInterval(id),
};
export function setClock(next: Clock): void {
  clock = next;
}

/** 출발 칸은 그대로 두고 나머지 칸을 섞습니다. */
function shuffledBoard(): Tile[] {
  const rest = BOARD_TILES.slice(1);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [BOARD_TILES[0], ...rest].map((t, index) => ({ ...t, index }));
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createTeam(index: number): Team {
  const preset = TEAM_PRESETS[index % TEAM_PRESETS.length];
  return {
    id: `team-${Date.now().toString(36)}-${index}-${Math.floor(Math.random() * 1000)}`,
    name: preset.name,
    color: preset.color,
    avatar: preset.avatar,
    score: 100,
    position: 0,
    laps: 0,
    islandTurns: 0,
    items: [],
    quizStreak: 0,
    connectedSocketId: null,
    connected: false,
    stats: {
      quizCorrect: 0,
      rpsWins: 0,
      diceSum: 0,
      diceRolls: 0,
      minigameWins: 0,
      pointsStolenFrom: 0,
      emojisSent: 0,
    },
  };
}

export class GameManager {
  private io: Broadcaster;
  private rooms = new Map<string, RoomState>();
  private defaultRoomCode: string | null = null;
  private timers = new Map<string, number>();
  private timeouts = new Map<string, number[]>();
  private autoTimers = new Map<string, number>();
  private orderTimeouts = new Map<string, number[]>();
  private orderGoAt = new Map<string, number>();
  private engines = new Map<string, MinigameEngine>();
  /** 아직 안 나온 미니게임(한 바퀴 다 나오면 다시 섞음) */
  private minigameBag = new Map<string, MinigameKind[]>();
  private pendingEmits = new Map<string, number>();
  /** 초성 게임 단어 사전 확인(없으면 선생님 확인으로 보류) */
  private wordChecker: ((word: string) => boolean) | null = null;

  public setWordChecker(fn: ((word: string) => boolean) | null): void {
    this.wordChecker = fn;
  }
  private usedQuizIds = new Map<string, Set<string>>();
  private usedMissionIds = new Map<string, Set<string>>();
  private customContent: CustomContent;

  constructor(io: Broadcaster, initialContent?: CustomContent) {
    this.io = io;
    this.customContent = initialContent ?? {
      quizzes: [...DEFAULT_QUIZZES],
      offlineMissions: [...DEFAULT_OFFLINE_MISSIONS],
    };
  }

  public getContent(): CustomContent {
    return this.customContent;
  }

  public setContent(content: CustomContent): void {
    this.customContent = content;
  }

  public getOrCreateDefaultRoom(): RoomState {
    if (this.defaultRoomCode && this.rooms.has(this.defaultRoomCode)) {
      return this.rooms.get(this.defaultRoomCode)!;
    }
    const room = this.createRoom('');
    this.defaultRoomCode = room.roomCode;
    return room;
  }

  public createRoom(customJoinBaseUrl = ''): RoomState {
    let code = randomRoomCode();
    while (this.rooms.has(code)) {
      code = randomRoomCode();
    }
    const teams: Team[] = [];
    for (let i = 0; i < 5; i++) {
      teams.push(createTeam(i));
    }
    const state: RoomState = {
      roomCode: code,
      status: 'lobby',
      board: BOARD_TILES,
      teams,
      currentTeamIndex: 0,
      currentRound: 1,
      turnNumber: 1,
      turnPhase: 'waiting_roll',
      feverTime: false,
      paused: false,
      dice: { rolling: false, values: [1], isDoubleItem: false, total: 1 },
      activeEvent: null,
      lastBanner: null,
      settings: {
        maxRounds: 8,
        feverLastRounds: 2,
        lapBonus: 300,
        customJoinBaseUrl,
      },
      awards: [],
    };
    this.rooms.set(code, state);
    this.defaultRoomCode = code;
    this.usedQuizIds.set(code, new Set());
    this.usedMissionIds.set(code, new Set());
    return state;
  }

  /** 선생님 브라우저를 새로고침해도 저장해 둔 방 상태로 이어서 진행합니다. */
  public restoreRoom(saved: RoomState): RoomState {
    const board = Array.isArray(saved.board) && saved.board.length === BOARD_TILES.length ? saved.board : BOARD_TILES;
    const room: RoomState = { ...saved, board, autoNextIn: null };
    room.teams.forEach((t) => {
      t.connected = false;
      t.connectedSocketId = null;
      t.quizStreak = t.quizStreak ?? 0;
      // 예전 캐릭터 그림 주소를 새 캐릭터로 바꿉니다.
      t.avatar = t.avatar.replace(/images\/avatar-(\w+)\.(jpg|svg)$/, 'images/char-$1.svg');
    });
    room.dice = { ...room.dice, rolling: false };
    if (room.turnPhase === 'rolling' || room.turnPhase === 'moving') room.turnPhase = room.activeEvent ? 'event' : 'waiting_roll';
    this.rooms.set(room.roomCode, room);
    this.defaultRoomCode = room.roomCode;
    this.usedQuizIds.set(room.roomCode, new Set());
    this.usedMissionIds.set(room.roomCode, new Set());

    const ev = room.activeEvent;
    if (ev?.type === 'quiz' && !('answers' in ev)) {
      // 예전 버전에서 저장된 퀴즈 상태는 결과로 정리합니다.
      room.activeEvent = null;
      room.turnPhase = 'waiting_roll';
    } else if (ev?.type === 'quiz' && ev.phase === 'answering') {
      this.startQuizTimer(room);
    } else if (ev?.type === 'minigame' && (ev.phase !== 'result' || !MINIGAME_KINDS.includes(ev.gameKind))) {
      // 진행 중이던 미니게임은 처음부터 다시 준비합니다.
      const kind = MINIGAME_KINDS.includes(ev.gameKind) ? ev.gameKind : this.drawMinigame(room.roomCode);
      this.setMinigame(room, ev.tileTitle, ev.teamId, kind);
    } else if (ev?.type === 'rps' && ev.phase === 'reveal') {
      this.checkRpsReady(room);
    } else if (ev?.type === 'roulette' && ev.phase === 'spinning') {
      ev.phase = 'ready';
      ev.winningIndex = null;
    } else if (ev?.type === 'island' && ev.phase === 'escape_quiz') {
      this.startIslandTimer(room);
    } else if (ev?.type === 'island' && (ev.phase as string) === 'escape_roll') {
      ev.phase = 'result';
    }
    if (ev && (ev.type === 'bonus' || ev.type === 'roulette')) {
      ev.bets = ev.bets ?? {};
      ev.betWinners = ev.betWinners ?? [];
    }
    if (room.status === 'playing' && room.orderGame && room.orderGame.phase !== 'result') {
      this.beginOrderGame(room);
    } else if (room.orderGame?.phase === 'result') {
      this.addOrderTimeout(room.roomCode, () => this.finishOrderGame(room), 3000);
    }
    this.checkAutoNext(room);
    return room;
  }

  public getRoom(code?: string): RoomState | undefined {
    if (!code) return this.getOrCreateDefaultRoom();
    const found = this.rooms.get(code.toUpperCase());
    if (found) return found;
    // Fallback to active default room so scanning QR / opening stage never fails due to stale code
    if (this.defaultRoomCode) return this.rooms.get(this.defaultRoomCode);
    return undefined;
  }

  private emitState(room: RoomState): void {
    this.checkAutoNext(room);
    this.io.to(room.roomCode).emit('room:state', room);
  }

  // ---- AUTO NEXT TURN ----

  /** 활동 결과가 나오면 몇 초 뒤 자동으로 다음 모둠 차례로 넘깁니다. (일시정지 중에는 멈춤) */
  private checkAutoNext(room: RoomState): void {
    const ev = room.activeEvent;
    const finished = room.status === 'playing' && !!ev && ev.phase === 'result';
    if (!finished) {
      this.stopAutoNext(room);
      return;
    }
    if (this.autoTimers.has(room.roomCode)) return;
    room.autoNextIn = AUTO_NEXT_SECONDS;
    const iv = clock.setInterval(() => {
      if (room.paused) return;
      const cur = room.activeEvent;
      if (room.status !== 'playing' || !cur || cur.phase !== 'result') {
        this.stopAutoNext(room);
        return;
      }
      room.autoNextIn = (room.autoNextIn ?? AUTO_NEXT_SECONDS) - 1;
      if (room.autoNextIn <= 0) {
        this.stopAutoNext(room);
        this.nextTurn(room.roomCode);
      } else {
        this.io.to(room.roomCode).emit('room:state', room);
      }
    }, 1000);
    this.autoTimers.set(room.roomCode, iv);
  }

  private stopAutoNext(room: RoomState): void {
    const iv = this.autoTimers.get(room.roomCode);
    if (iv) {
      clock.clearInterval(iv);
      this.autoTimers.delete(room.roomCode);
    }
    room.autoNextIn = null;
  }

  // ---- STARTING ORDER MINIGAME (번개 반응 대결) ----

  private addOrderTimeout(roomCode: string, fn: () => void, ms: number): void {
    const arr = this.orderTimeouts.get(roomCode) ?? [];
    arr.push(clock.setTimeout(fn, ms));
    this.orderTimeouts.set(roomCode, arr);
  }

  private clearOrderTimeouts(roomCode: string): void {
    (this.orderTimeouts.get(roomCode) ?? []).forEach((t) => clock.clearTimeout(t));
    this.orderTimeouts.set(roomCode, []);
  }

  /** 일시정지 중이면 풀릴 때까지 기다렸다가 실행합니다. */
  private whenUnpaused(room: RoomState, fn: () => void, ms: number): void {
    this.addOrderTimeout(room.roomCode, () => {
      if (room.paused) this.whenUnpaused(room, fn, 500);
      else fn();
    }, ms);
  }

  private beginOrderGame(room: RoomState): void {
    this.clearOrderTimeouts(room.roomCode);
    room.orderGame = { phase: 'ready', presses: {}, fouls: [], order: [] };
    this.showBanner(room, '⚡ 출발 순서 정하기!', '초록 신호가 뜨면 가장 먼저 버튼을 누른 모둠부터 출발해요!');
    this.emitSound(room.roomCode, 'popup');
    this.emitState(room);
    this.whenUnpaused(room, () => {
      if (!room.orderGame || room.orderGame.phase !== 'ready') return;
      room.orderGame.phase = 'wait';
      this.emitState(room);
      this.whenUnpaused(room, () => {
        if (!room.orderGame || room.orderGame.phase !== 'wait') return;
        room.orderGame.phase = 'go';
        this.orderGoAt.set(room.roomCode, Date.now());
        this.emitSound(room.roomCode, 'buzzer');
        this.emitState(room);
        this.addOrderTimeout(room.roomCode, () => this.resolveOrderGame(room), 6000);
      }, 1500 + Math.floor(Math.random() * 2500));
    }, 3500);
  }

  public pressOrder(roomCode: string, teamId: string): void {
    const room = this.getRoom(roomCode);
    const og = room?.orderGame;
    if (!room || !og || !room.teams.some((t) => t.id === teamId)) return;
    if (og.presses[teamId] !== undefined || og.fouls.includes(teamId)) return;
    if (og.phase === 'wait') {
      og.fouls.push(teamId);
      this.emitSound(room.roomCode, 'wrong');
      this.emitState(room);
    } else if (og.phase === 'go') {
      og.presses[teamId] = Date.now() - (this.orderGoAt.get(room.roomCode) ?? Date.now());
      this.emitSound(room.roomCode, 'step');
      const connected = room.teams.filter((t) => t.connected);
      const done = connected.every((t) => og.presses[t.id] !== undefined || og.fouls.includes(t.id));
      if (connected.length > 0 && done) this.resolveOrderGame(room);
      else this.emitState(room);
    }
  }

  /** 선생님: 미니게임 없이 무작위 순서로 바로 시작 */
  public skipOrderGame(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.orderGame) return;
    this.clearOrderTimeouts(room.roomCode);
    room.orderGame.presses = {};
    room.orderGame.fouls = [];
    this.resolveOrderGame(room);
  }

  private resolveOrderGame(room: RoomState): void {
    const og = room.orderGame;
    if (!og || og.phase === 'result') return;
    this.clearOrderTimeouts(room.roomCode);
    const pressed = Object.keys(og.presses).sort((a, b) => og.presses[a] - og.presses[b]);
    const rest = shuffle(room.teams.map((t) => t.id).filter((id) => !pressed.includes(id) && !og.fouls.includes(id)));
    const fouls = shuffle(og.fouls);
    og.order = [...pressed, ...rest, ...fouls];
    og.phase = 'result';
    this.emitSound(room.roomCode, 'fanfare');
    this.emitState(room);
    this.whenUnpaused(room, () => this.finishOrderGame(room), 5000);
  }

  private finishOrderGame(room: RoomState): void {
    const og = room.orderGame;
    if (!og) return;
    const byId = new Map(room.teams.map((t) => [t.id, t]));
    const ordered = og.order.map((id) => byId.get(id)).filter((t): t is Team => !!t);
    room.teams.forEach((t) => {
      if (!ordered.includes(t)) ordered.push(t);
    });
    room.teams = ordered;
    room.orderGame = null;
    room.currentTeamIndex = 0;
    this.showBanner(room, '주사위 랠리 시작!', `${room.teams[0].name}부터 주사위를 굴려주세요!`);
    this.emitSound(room.roomCode, 'lap-bonus');
    this.emitState(room);
  }

  private emitSound(roomCode: string, sound: string): void {
    this.io.to(roomCode).emit('sound:cue', { sound });
  }

  private showBanner(room: RoomState, text: string, subtext?: string): void {
    room.lastBanner = { text, subtext, ts: Date.now() };
  }

  private clearRoomTimers(roomCode: string): void {
    const iv = this.timers.get(roomCode);
    if (iv) {
      clock.clearInterval(iv);
      this.timers.delete(roomCode);
    }
    const ts = this.timeouts.get(roomCode) ?? [];
    ts.forEach((t) => clock.clearTimeout(t));
    this.timeouts.set(roomCode, []);
  }

  private addTimeout(roomCode: string, fn: () => void, ms: number): void {
    const arr = this.timeouts.get(roomCode) ?? [];
    const t = clock.setTimeout(fn, ms);
    arr.push(t);
    this.timeouts.set(roomCode, arr);
  }

  // ---- LOBBY & TEAM MANAGEMENT ----

  public addTeam(roomCode: string): RoomState | null {
    const room = this.getRoom(roomCode);
    if (!room || room.teams.length >= 8) return null;
    const usedAvatars = new Set(room.teams.map((t) => t.avatar));
    let presetIdx = TEAM_PRESETS.findIndex((p) => !usedAvatars.has(p.avatar));
    if (presetIdx === -1) presetIdx = room.teams.length % TEAM_PRESETS.length;
    const team = createTeam(presetIdx);
    team.name = `${room.teams.length + 1}모둠`;
    room.teams.push(team);
    this.emitSound(room.roomCode, 'emoji');
    this.emitState(room);
    return room;
  }

  public removeTeam(roomCode: string, teamId: string): RoomState | null {
    const room = this.getRoom(roomCode);
    if (!room || room.teams.length <= 2) return null;
    const removedIdx = room.teams.findIndex((t) => t.id === teamId);
    if (removedIdx === -1) return null;
    room.teams = room.teams.filter((t) => t.id !== teamId);
    if (room.currentTeamIndex >= room.teams.length) {
      room.currentTeamIndex = 0;
    } else if (removedIdx < room.currentTeamIndex) {
      room.currentTeamIndex = Math.max(0, room.currentTeamIndex - 1);
    }
    this.emitState(room);
    return room;
  }

  public removeUnconnectedTeams(roomCode: string): { ok: boolean; removedCount: number; error?: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, removedCount: 0, error: '방을 찾을 수 없습니다.' };
    const connected = room.teams.filter((t) => t.connected);
    if (connected.length < 2) {
      return {
        ok: false,
        removedCount: 0,
        error: '최소 2개 모둠은 남아있어야 합니다. 먼저 2개 이상 모둠이 입장한 뒤 삭제하거나 개별 삭제를 이용하세요.',
      };
    }
    const before = room.teams.length;
    room.teams = connected;
    if (room.currentTeamIndex >= room.teams.length) {
      room.currentTeamIndex = 0;
    }
    const removedCount = before - room.teams.length;
    if (removedCount > 0) {
      this.emitSound(room.roomCode, 'emoji');
      this.emitState(room);
    }
    return { ok: true, removedCount };
  }

  public claimTeam(
    roomCode: string,
    teamId: string,
    socketId: string,
    customName?: string,
    avatar?: string,
    color?: string
  ): { ok: boolean; error?: string; team?: Team; room?: RoomState } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, error: '방을 찾을 수 없습니다.' };
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, error: '모둠을 찾을 수 없습니다.' };

    room.teams.forEach((t) => {
      if (t.connectedSocketId === socketId && t.id !== teamId) {
        t.connectedSocketId = null;
        t.connected = false;
      }
    });

    if (customName && customName.trim()) {
      team.name = customName.trim().slice(0, 14);
    }
    if (avatar) team.avatar = avatar;
    if (color) team.color = color;

    team.connectedSocketId = socketId;
    team.connected = true;
    this.emitSound(room.roomCode, 'popup');
    this.emitState(room);
    return { ok: true, team, room };
  }

  public updateTeamProfile(
    roomCode: string,
    teamId: string,
    updates: { name?: string; avatar?: string; color?: string }
  ): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return;
    if (updates.name && updates.name.trim()) team.name = updates.name.trim().slice(0, 14);
    if (updates.avatar) team.avatar = updates.avatar;
    if (updates.color) team.color = updates.color;
    this.emitState(room);
  }

  public handleDisconnect(socketId: string): void {
    for (const room of this.rooms.values()) {
      let changed = false;
      room.teams.forEach((t) => {
        if (t.connectedSocketId === socketId) {
          t.connected = false;
          t.connectedSocketId = null;
          changed = true;
        }
      });
      if (changed) this.emitState(room);
    }
  }

  public updateSettings(roomCode: string, settings: Partial<RoomState['settings']>): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    room.settings = { ...room.settings, ...settings };
    this.emitState(room);
  }

  public startGame(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || room.teams.length < 2) return;
    this.clearRoomTimers(room.roomCode);
    room.status = 'playing';
    room.currentTeamIndex = 0;
    room.currentRound = 1;
    room.turnNumber = 1;
    room.turnPhase = 'waiting_roll';
    room.feverTime = false;
    room.activeEvent = null;
    room.awards = [];
    room.paused = false;
    room.board = shuffledBoard();
    room.teams.forEach((t) => {
      t.quizStreak = 0;
      t.score = 100;
      t.position = 0;
      t.laps = 0;
      t.islandTurns = 0;
      t.items = [];
      t.stats = {
        quizCorrect: 0,
        rpsWins: 0,
        diceSum: 0,
        diceRolls: 0,
        minigameWins: 0,
        pointsStolenFrom: 0,
        emojisSent: 0,
      };
    });
    this.beginOrderGame(room);
  }

  // ---- EMOJI REACTIONS ----

  public sendEmoji(roomCode: string, teamId: string, emoji: string): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === teamId);
    if (team) team.stats.emojisSent += 1;
    this.io.to(room.roomCode).emit('emoji:broadcast', {
      id: `${Date.now()}-${Math.random()}`,
      emoji,
      teamName: team?.name ?? '응원',
      teamColor: team?.color ?? '#FACC15',
    });
    this.emitSound(room.roomCode, 'emoji');
  }

  // ---- DICE ROLL & MOVEMENT ----

  private multiplier(room: RoomState): number {
    return room.feverTime ? 2 : 1;
  }

  public rollDice(roomCode: string, teamId: string | null, useDoubleItem = false): void {
    const room = this.getRoom(roomCode);
    if (!room || room.status !== 'playing' || room.paused) return;
    if (room.turnPhase !== 'waiting_roll' || room.orderGame) return;
    const currentTeam = room.teams[room.currentTeamIndex];
    if (!currentTeam) return;
    if (teamId && teamId !== currentTeam.id) return;

    if (currentTeam.islandTurns > 0) {
      const escapeIdx = currentTeam.items.indexOf('escape_island');
      if (escapeIdx !== -1) {
        currentTeam.items.splice(escapeIdx, 1);
        currentTeam.islandTurns = 0;
        this.showBanner(room, '🏝️ 무인도 탈출권 사용!', `${currentTeam.name} 즉시 탈출!`);
        this.emitSound(room.roomCode, 'bonus');
      } else {
        const quiz = this.pickQuiz(room.roomCode, 'choice');
        room.turnPhase = 'event';
        room.activeEvent = {
          type: 'island',
          tileTitle: '무인도 탈출 퀴즈!',
          teamId: currentTeam.id,
          phase: 'escape_quiz',
          escaped: false,
          dicePair: null,
          resultMessage: '',
          quiz,
          selectedIndex: null,
          timeLeft: 15,
        };
        this.emitSound(room.roomCode, 'popup');
        this.emitState(room);
        this.startIslandTimer(room);
        return;
      }
    }

    let actualDouble = false;
    if (useDoubleItem) {
      const idx = currentTeam.items.indexOf('double_dice');
      if (idx !== -1) {
        currentTeam.items.splice(idx, 1);
        actualDouble = true;
      }
    }

    const values = actualDouble
      ? [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]
      : [Math.floor(Math.random() * 6) + 1];
    const total = values.reduce((a, b) => a + b, 0);

    currentTeam.stats.diceSum += total;
    currentTeam.stats.diceRolls += 1;

    room.turnPhase = 'rolling';
    room.dice = { rolling: true, values, isDoubleItem: actualDouble, total };
    this.emitSound(room.roomCode, 'dice-roll');
    this.emitState(room);

    this.addTimeout(room.roomCode, () => {
      room.dice.rolling = false;
      room.turnPhase = 'moving';
      this.emitState(room);
      this.moveSteps(room, currentTeam, total);
    }, DICE_ROLL_MS);
  }

  private moveSteps(room: RoomState, team: Team, remaining: number): void {
    if (remaining <= 0) {
      // 말이 착지하는 모습을 보여 주고 칸 이벤트를 엽니다.
      this.addTimeout(room.roomCode, () => this.triggerTileEvent(room, team), LAND_MS);
      return;
    }
    this.addTimeout(room.roomCode, () => {
      const prevPos = team.position;
      team.position = (team.position + 1) % room.board.length;
      this.emitSound(room.roomCode, 'step');

      if (prevPos === room.board.length - 1 && team.position === 0) {
        team.laps += 1;
        const bonus = room.settings.lapBonus * this.multiplier(room);
        team.score += bonus;
        this.showBanner(
          room,
          `🏁 ${team.name} ${team.laps}바퀴 완주!`,
          `완주 보너스 +${bonus}점 획득!`
        );
        this.emitSound(room.roomCode, 'lap-bonus');
      }

      this.emitState(room);
      this.moveSteps(room, team, remaining - 1);
    }, HOP_MS);
  }

  // ---- TILE EVENT TRIGGERS ----

  private pickQuiz(roomCode: string, inputType?: 'choice' | 'text'): QuizItem {
    const used = this.usedQuizIds.get(roomCode) ?? new Set<string>();
    const normalize = (q: QuizItem): QuizItem => ({
      ...q,
      // 예전 사용자 문제에 inputType이 없을 수 있습니다.
      inputType: q.inputType ?? (q.options ? 'choice' : 'text'),
    });
    const custom = this.customContent.quizzes.map(normalize);
    let pool = custom.length > 0 ? custom : DEFAULT_QUIZZES.map(normalize);
    if (inputType) {
      const typed = pool.filter((q) => q.inputType === inputType);
      pool = typed.length > 0 ? typed : DEFAULT_QUIZZES.map(normalize).filter((q) => q.inputType === inputType);
    }
    let available = pool.filter((q) => !used.has(q.id));
    if (available.length === 0) {
      pool.forEach((q) => used.delete(q.id));
      available = pool;
    }
    const chosen = available[Math.floor(Math.random() * available.length)];
    used.add(chosen.id);
    this.usedQuizIds.set(roomCode, used);
    return chosen;
  }

  private pickOfflineMission(roomCode: string): OfflineMission {
    const used = this.usedMissionIds.get(roomCode) ?? new Set<string>();
    const pool =
      this.customContent.offlineMissions.length > 0
        ? this.customContent.offlineMissions
        : DEFAULT_OFFLINE_MISSIONS;
    let available = pool.filter((m) => !used.has(m.id));
    if (available.length === 0) {
      used.clear();
      available = pool;
    }
    const chosen = available[Math.floor(Math.random() * available.length)];
    used.add(chosen.id);
    return chosen;
  }

  private triggerTileEvent(room: RoomState, team: Team): void {
    const tile = room.board[team.position];
    room.turnPhase = 'event';
    this.emitSound(room.roomCode, 'popup');

    switch (tile.type) {
      case 'start': {
        const extra = 150 * this.multiplier(room);
        team.score += extra;
        room.activeEvent = {
          type: 'bonus',
          tileTitle: '출발점 딱! 도착 보너스',
          teamId: team.id,
          phase: 'result',
          rewardKind: 'points',
          rewardLabel: `출발점 정확히 안착! +${extra}점!`,
          pointsAwarded: extra,
          bets: {},
          betWinners: [],
        };
        this.emitSound(room.roomCode, 'bonus');
        this.emitState(room);
        break;
      }

      case 'quiz': {
        room.activeEvent = {
          type: 'quiz',
          tileTitle: tile.title,
          teamId: team.id,
          level: null,
          quiz: null,
          phase: 'choose_level',
          answers: {},
          timeLeft: 0,
          resultMessage: '',
          awards: [],
          streak: team.quizStreak ?? 0,
          prevStreak: team.quizStreak ?? 0,
        };
        this.emitState(room);
        break;
      }

      case 'rps': {
        room.activeEvent = {
          type: 'rps',
          tileTitle: tile.title,
          teamId: team.id,
          phase: 'choosing',
          teamChoice: null,
          teacherChoice: null,
          bets: {},
          outcome: null,
          resultMessage: '',
          pointsAwarded: 0,
        };
        this.emitState(room);
        break;
      }

      case 'steal': {
        const kinds: ('steal_target' | 'swap_100' | 'donate_all' | 'steal_random')[] = [
          'steal_target',
          'steal_random',
          'swap_100',
          'donate_all',
        ];
        const others = kinds.slice(1).sort(() => Math.random() - 0.5).slice(0, 2);
        const picked = ['steal_target' as const, ...others].sort(() => Math.random() - 0.5);
        const labels: Record<string, string> = {
          steal_target: '지정 모둠 점수 150점 뺏기!',
          steal_random: '랜덤 모둠 점수 120점 뺏기!',
          swap_100: '1등 모둠에서 150점 빼앗기!',
          donate_all: '천사의 나눔! (타 모둠 +50점, 우리 모둠 +150점)',
        };
        room.activeEvent = {
          type: 'steal',
          tileTitle: tile.title,
          teamId: team.id,
          phase: 'pick_card',
          cards: picked.map((k, i) => ({ id: i, kind: k, label: labels[k] })),
          pickedCardIndex: null,
          targetTeamId: null,
          blockedByShield: false,
          resultMessage: '',
        };
        this.emitState(room);
        break;
      }

      case 'bonus': {
        const roll = Math.random();
        let rewardKind: 'points' | 'double_dice' | 'shield' | 'escape_island' = 'points';
        let rewardLabel = '';
        let pointsAwarded = 0;
        const mult = this.multiplier(room);

        if (roll < 0.42) {
          const base = [150, 200, 250][Math.floor(Math.random() * 3)];
          pointsAwarded = base * mult;
          rewardLabel = `보물 상자에서 +${pointsAwarded}점 획득!`;
        } else if (roll < 0.65) {
          rewardKind = 'double_dice';
          pointsAwarded = 80 * mult;
          rewardLabel = `황금 주사위 2배권 + ${pointsAwarded}점!`;
        } else if (roll < 0.85) {
          rewardKind = 'shield';
          pointsAwarded = 80 * mult;
          rewardLabel = `점수 뺏기 방어막 + ${pointsAwarded}점!`;
        } else {
          rewardKind = 'escape_island';
          pointsAwarded = 100 * mult;
          rewardLabel = `무인도 탈출권 + ${pointsAwarded}점!`;
        }

        room.activeEvent = {
          type: 'bonus',
          tileTitle: tile.title,
          teamId: team.id,
          phase: 'opening',
          rewardKind,
          rewardLabel,
          pointsAwarded,
          bets: {},
          betWinners: [],
        };
        this.emitState(room);
        break;
      }

      case 'minigame': {
        this.setMinigame(room, tile.title, team.id, this.drawMinigame(room.roomCode));
        this.emitState(room);
        break;
      }

      case 'offline': {
        const mission = this.pickOfflineMission(room.roomCode);
        room.activeEvent = {
          type: 'offline',
          tileTitle: tile.title,
          teamId: team.id,
          mission,
          phase: 'performing',
          success: null,
          resultMessage: '',
          pointsAwarded: 0,
        };
        this.emitState(room);
        break;
      }

      case 'island': {
        team.islandTurns = 1;
        room.activeEvent = {
          type: 'island',
          tileTitle: '무인도 표류!',
          teamId: team.id,
          phase: 'result',
          escaped: false,
          dicePair: null,
          resultMessage: `${team.name}이(가) 무인도에 도착했습니다! 다음 차례에 탈출 퀴즈를 맞히면(또는 탈출권) 바로 주사위를 굴려요!`,
        };
        this.emitSound(room.roomCode, 'island');
        this.emitState(room);
        break;
      }

      case 'roulette': {
        room.activeEvent = {
          type: 'roulette',
          tileTitle: tile.title,
          teamId: team.id,
          phase: 'ready',
          segments: ROULETTE_SEGMENTS,
          winningIndex: null,
          resultMessage: '',
          bets: {},
          betWinners: [],
        };
        this.emitState(room);
        break;
      }
    }
  }

  // ---- QUIZ (CHOICE & TEXT NONSENSE!) ----

  private canonicalQuizAnswer(quiz: QuizItem): string {
    if (quiz.inputType === 'text') {
      return quiz.acceptedAnswers?.[0] ?? '';
    }
    return quiz.options?.[quiz.answerIndex ?? 0] ?? '';
  }

  /** 1초마다 남은 시간을 줄이고, 0이 되면 onExpire를 부릅니다. */
  private startCountdown(
    room: RoomState,
    current: () => { timeLeft?: number } | null,
    onExpire: () => void
  ): void {
    this.clearRoomTimers(room.roomCode);
    const iv = clock.setInterval(() => {
      if (room.paused) return;
      const ev = current();
      if (!ev) {
        this.clearRoomTimers(room.roomCode);
        return;
      }
      ev.timeLeft = (ev.timeLeft ?? 0) - 1;
      if (ev.timeLeft <= 5 && ev.timeLeft > 0) this.emitSound(room.roomCode, 'countdown');
      if (ev.timeLeft <= 0) {
        ev.timeLeft = 0;
        this.clearRoomTimers(room.roomCode);
        onExpire();
      } else {
        this.emitState(room);
      }
    }, 1000);
    this.timers.set(room.roomCode, iv);
  }

  private startQuizTimer(room: RoomState): void {
    this.startCountdown(
      room,
      () => (room.activeEvent?.type === 'quiz' && room.activeEvent.phase === 'answering' ? room.activeEvent : null),
      () => this.finishQuiz(room)
    );
  }

  /** 차례 모둠(또는 선생님)이 난이도를 고릅니다. */
  public chooseQuizLevel(roomCode: string, teamId: string | null, level: QuizLevel): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'quiz' || ev.phase !== 'choose_level') return;
    if (teamId && teamId !== ev.teamId) return;
    if (level !== 'easy' && level !== 'hard') return;
    const quiz = this.pickQuiz(room.roomCode, level === 'easy' ? 'choice' : 'text');
    ev.level = level;
    ev.quiz = quiz;
    ev.tileTitle = level === 'easy' ? '쉬운 퀴즈 (객관식)' : '어려운 퀴즈 (넌센스 주관식)';
    ev.phase = 'answering';
    ev.answers = {};
    ev.timeLeft = QUIZ_POINTS[level].time;
    this.emitSound(room.roomCode, 'popup');
    this.emitState(room);
    this.startQuizTimer(room);
  }

  private quizPoints(room: RoomState, ev: Extract<ActiveEvent, { type: 'quiz' }>, teamId: string): { delta: number; reason: string } {
    const level = ev.level ?? 'easy';
    const mult = this.multiplier(room);
    if (teamId !== ev.teamId) {
      return { delta: QUIZ_POINTS[level].other * mult, reason: '함께 맞힘' };
    }
    const streak = ev.prevStreak + 1;
    const streakBonus = streak >= 2 ? Math.min(150, 50 * (streak - 1)) : 0;
    return {
      delta: (QUIZ_POINTS[level].actor + streakBonus) * mult,
      reason: streakBonus > 0 ? `차례 정답 + ${streak}연속 보너스` : '차례 정답',
    };
  }

  /** 모든 모둠이 한 번씩 답합니다. (teamId가 null이면 선생님이 차례 모둠 대신 답함) */
  public answerQuiz(
    roomCode: string,
    teamId: string | null,
    payload: { optionIndex?: number; textAnswer?: string }
  ): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'quiz' || ev.phase !== 'answering' || !ev.quiz) return;
    const answerer = teamId ?? ev.teamId;
    if (!room.teams.some((t) => t.id === answerer)) return;
    if (ev.answers[answerer]) return;

    if (ev.quiz.inputType === 'text') {
      const text = (payload.textAnswer ?? '').trim().slice(0, 40);
      if (!text) return;
      const accepted = (ev.quiz.acceptedAnswers ?? []).map(normalizeAnswer);
      ev.answers[answerer] = { text, correct: accepted.includes(normalizeAnswer(text)) };
    } else {
      if (typeof payload.optionIndex !== 'number') return;
      ev.answers[answerer] = { optionIndex: payload.optionIndex, correct: payload.optionIndex === ev.quiz.answerIndex };
    }
    this.emitSound(room.roomCode, 'step');

    const mustAnswer = room.teams.filter((t) => t.connected || t.id === ev.teamId);
    if (mustAnswer.every((t) => ev.answers[t.id])) this.finishQuiz(room);
    else this.emitState(room);
  }

  /** 선생님: 답 받기를 바로 마감 */
  public closeQuiz(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (room?.activeEvent?.type === 'quiz' && room.activeEvent.phase === 'answering') this.finishQuiz(room);
  }

  private finishQuiz(room: RoomState): void {
    const ev = room.activeEvent;
    if (!ev || ev.type !== 'quiz' || ev.phase !== 'answering' || !ev.quiz) return;
    this.clearRoomTimers(room.roomCode);
    ev.phase = 'result';
    ev.timeLeft = 0;
    ev.awards = [];
    const actor = room.teams.find((t) => t.id === ev.teamId);
    for (const team of room.teams) {
      const a = ev.answers[team.id];
      if (!a?.correct) continue;
      const { delta, reason } = this.quizPoints(room, ev, team.id);
      team.score += delta;
      team.stats.quizCorrect += 1;
      ev.awards.push({ teamId: team.id, delta, reason });
    }
    const actorCorrect = !!ev.answers[ev.teamId]?.correct;
    if (actor) actor.quizStreak = actorCorrect ? ev.prevStreak + 1 : 0;
    ev.streak = actor?.quizStreak ?? 0;
    const answer = this.canonicalQuizAnswer(ev.quiz);
    const n = ev.awards.length;
    ev.resultMessage = actorCorrect
      ? `정답 "${answer}"! ${actor?.name ?? ''} 정답${ev.streak >= 2 ? ` (🔥${ev.streak}연속)` : ''} · 맞힌 모둠 ${n}개`
      : `정답은 "${answer}"! ${actor?.name ?? ''}은(는) 아쉽게 오답 · 맞힌 모둠 ${n}개`;
    this.emitSound(room.roomCode, actorCorrect ? 'correct' : n > 0 ? 'bonus' : 'wrong');
    this.emitState(room);
  }

  /** 선생님이 특정 모둠의 답을 정답으로 인정합니다(주관식 비슷한 답 등). */
  public approveQuizManual(roomCode: string, teamId?: string): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'quiz' || !ev.quiz || ev.phase === 'choose_level') return;
    const targetId = teamId ?? ev.teamId;
    const team = room.teams.find((t) => t.id === targetId);
    if (!team) return;
    const prev = ev.answers[targetId];
    if (prev?.correct) return;
    ev.answers[targetId] = { ...(prev ?? { text: '(선생님 인정)' }), correct: true, approved: true };

    if (ev.phase === 'answering') {
      const mustAnswer = room.teams.filter((t) => t.connected || t.id === ev.teamId);
      if (mustAnswer.every((t) => ev.answers[t.id])) this.finishQuiz(room);
      else this.emitState(room);
      return;
    }
    // 결과가 나온 뒤 인정: 점수를 바로 더해 줍니다.
    const { delta, reason } = this.quizPoints(room, ev, targetId);
    team.score += delta;
    team.stats.quizCorrect += 1;
    ev.awards.push({ teamId: targetId, delta, reason: `👩‍🏫 ${reason}` });
    if (targetId === ev.teamId) {
      team.quizStreak = ev.prevStreak + 1;
      ev.streak = team.quizStreak;
    }
    ev.resultMessage = `👩‍🏫 선생님 정답 인정! ${team.name} +${delta}점 (정답: ${this.canonicalQuizAnswer(ev.quiz)})`;
    this.emitSound(room.roomCode, 'correct');
    this.emitState(room);
  }

  // ---- ISLAND ESCAPE QUIZ ----

  private startIslandTimer(room: RoomState): void {
    this.startCountdown(
      room,
      () => (room.activeEvent?.type === 'island' && room.activeEvent.phase === 'escape_quiz' ? room.activeEvent : null),
      () => this.answerIsland(room.roomCode, null, -1)
    );
  }

  public answerIsland(roomCode: string, teamId: string | null, optionIndex: number): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'island' || ev.phase !== 'escape_quiz' || !ev.quiz) return;
    if (teamId && teamId !== ev.teamId) return;
    this.clearRoomTimers(room.roomCode);
    const team = room.teams.find((t) => t.id === ev.teamId);
    if (team) team.islandTurns = 0;
    ev.selectedIndex = optionIndex;
    if (optionIndex === ev.quiz.answerIndex) {
      room.activeEvent = null;
      room.turnPhase = 'waiting_roll';
      this.showBanner(room, '⛵ 무인도 탈출 성공!', `${team?.name ?? ''} 바로 주사위를 굴리세요!`);
      this.emitSound(room.roomCode, 'correct');
    } else {
      ev.phase = 'result';
      ev.escaped = false;
      ev.timeLeft = 0;
      ev.resultMessage = `${optionIndex < 0 ? '시간 초과!' : '아쉽게 오답!'} 정답은 "${this.canonicalQuizAnswer(ev.quiz)}". 이번 차례는 쉬고 다음 차례에 섬을 떠나요.`;
      this.emitSound(room.roomCode, 'island');
    }
    this.emitState(room);
  }

  // ---- PREDICTION BETS ----

  /** 보물 상자: 다른 모둠이 '점수' 또는 '아이템'을 예측합니다. */
  public betBonus(roomCode: string, teamId: string, pick: 'points' | 'item'): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'bonus' || ev.phase !== 'opening') return;
    if (teamId === ev.teamId || !room.teams.some((t) => t.id === teamId)) return;
    if (pick !== 'points' && pick !== 'item') return;
    ev.bets[teamId] = pick;
    this.emitState(room);
  }

  /** 룰렛: 다른 모둠이 멈출 칸을 예측합니다. */
  public betRoulette(roomCode: string, teamId: string, segment: number): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'roulette' || ev.phase !== 'ready') return;
    if (teamId === ev.teamId || !room.teams.some((t) => t.id === teamId)) return;
    if (!Number.isInteger(segment) || segment < 0 || segment >= ev.segments.length) return;
    ev.bets[teamId] = segment;
    this.emitState(room);
  }

  // ---- ITEM SHOP ----

  public buyItem(roomCode: string, teamId: string, item: ItemType): { ok: boolean; error?: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.status !== 'playing' || room.orderGame) return { ok: false, error: '게임 중에만 살 수 있어요.' };
    if (room.paused) return { ok: false, error: '일시정지 중이에요.' };
    if (room.activeEvent) return { ok: false, error: '이벤트가 끝난 뒤에 살 수 있어요.' };
    const team = room.teams.find((t) => t.id === teamId);
    const price = SHOP_PRICES[item];
    if (!team || !price) return { ok: false, error: '살 수 없는 아이템이에요.' };
    if (team.items.filter((i) => i === item).length >= SHOP_MAX_PER_ITEM) {
      return { ok: false, error: `같은 아이템은 ${SHOP_MAX_PER_ITEM}개까지만 가질 수 있어요.` };
    }
    if (team.score < price) return { ok: false, error: '점수가 부족해요.' };
    team.score -= price;
    team.items.push(item);
    const names: Record<ItemType, string> = { double_dice: '🎲 주사위 2배권', shield: '🛡️ 방어막', escape_island: '⛵ 무인도 탈출권' };
    this.showBanner(room, `🛒 ${team.name} 아이템 구매!`, `${names[item]} (-${price}점)`);
    this.emitSound(room.roomCode, 'bonus');
    this.emitState(room);
    return { ok: true };
  }

  // ---- TEACHER RPS ----

  public submitRpsTeam(roomCode: string, teamId: string | null, choice: RpsChoice): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'rps') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'choosing') return;
    if (teamId && teamId !== ev.teamId) return;
    ev.teamChoice = choice;
    this.emitSound(room.roomCode, 'emoji');
    this.checkRpsReady(room);
    this.emitState(room);
  }

  public submitRpsTeacher(roomCode: string, choice: RpsChoice | 'random'): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'rps') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'choosing') return;
    const options: RpsChoice[] = ['rock', 'paper', 'scissors'];
    ev.teacherChoice = choice === 'random' ? options[Math.floor(Math.random() * 3)] : choice;
    this.emitSound(room.roomCode, 'emoji');
    this.checkRpsReady(room);
    this.emitState(room);
  }

  public submitRpsBet(roomCode: string, teamId: string, bet: 'team' | 'teacher'): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'rps') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'choosing' || teamId === ev.teamId) return;
    ev.bets[teamId] = bet;
    this.emitState(room);
  }

  private checkRpsReady(room: RoomState): void {
    const ev = room.activeEvent;
    if (!ev || ev.type !== 'rps' || !ev.teamChoice || !ev.teacherChoice) return;
    ev.phase = 'reveal';
    this.emitSound(room.roomCode, 'countdown');

    this.addTimeout(room.roomCode, () => {
      if (!room.activeEvent || room.activeEvent.type !== 'rps') return;
      const e = room.activeEvent;
      const a = e.teamChoice!;
      const b = e.teacherChoice!;
      let outcome: 'win' | 'draw' | 'lose' = 'draw';
      if (
        (a === 'rock' && b === 'scissors') ||
        (a === 'scissors' && b === 'paper') ||
        (a === 'paper' && b === 'rock')
      ) {
        outcome = 'win';
      } else if (a !== b) {
        outcome = 'lose';
      }
      e.outcome = outcome;
      e.phase = 'result';

      const team = room.teams.find((t) => t.id === e.teamId);
      const mult = this.multiplier(room);
      let pts = 0;
      if (outcome === 'win') {
        pts = 250 * mult;
        if (team) {
          team.score += pts;
          team.stats.rpsWins += 1;
        }
        e.resultMessage = `🎉 ${team?.name ?? ''} 대승리!! +${pts}점 획득!`;
        this.emitSound(room.roomCode, 'correct');
      } else if (outcome === 'draw') {
        pts = 80 * mult;
        if (team) team.score += pts;
        e.resultMessage = `🤝 아슬아슬 무승부! 격려 보너스 +${pts}점!`;
        this.emitSound(room.roomCode, 'rps-reveal');
      } else {
        pts = 30 * mult;
        if (team) team.score += pts;
        e.resultMessage = `😎 선생님 승리!! 참가 보너스 +${pts}점!`;
        this.emitSound(room.roomCode, 'wrong');
      }
      e.pointsAwarded = pts;

      if (outcome !== 'draw') {
        const winSide = outcome === 'win' ? 'team' : 'teacher';
        const betBonus = 70 * mult;
        Object.entries(e.bets).forEach(([tid, pick]) => {
          if (pick === winSide) {
            const bt = room.teams.find((t) => t.id === tid);
            if (bt) bt.score += betBonus;
          }
        });
      }
      this.emitState(room);
    }, 1100);
  }

  // ---- STEAL / CHANCE CARDS ----

  public pickStealCard(roomCode: string, teamId: string | null, cardIndex: number): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'steal') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'pick_card') return;
    if (teamId && teamId !== ev.teamId) return;
    const card = ev.cards[cardIndex];
    if (!card) return;
    ev.pickedCardIndex = cardIndex;

    const actor = room.teams.find((t) => t.id === ev.teamId);
    const others = room.teams.filter((t) => t.id !== ev.teamId);
    const mult = this.multiplier(room);

    if (card.kind === 'steal_target') {
      ev.phase = 'pick_target';
      this.emitSound(room.roomCode, 'popup');
      this.emitState(room);
      return;
    }

    if (card.kind === 'donate_all') {
      const give = 50 * mult;
      const selfGain = 150 * mult;
      others.forEach((o) => {
        o.score += give;
      });
      if (actor) actor.score += selfGain;
      ev.phase = 'result';
      ev.resultMessage = `😇 천사의 나눔 발동! 모든 타 모둠 +${give}점, ${actor?.name} +${selfGain}점!`;
      this.emitSound(room.roomCode, 'bonus');
      this.emitState(room);
      return;
    }

    let target: Team | undefined;
    if (card.kind === 'swap_100') {
      target = [...others].sort((a, b) => b.score - a.score)[0];
    } else {
      target = others[Math.floor(Math.random() * others.length)];
    }

    if (target && actor) {
      this.executeSteal(room, ev, actor, target, card.kind === 'swap_100' ? 150 * mult : 120 * mult);
    }
  }

  public pickStealTarget(roomCode: string, teamId: string | null, targetTeamId: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'steal') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'pick_target') return;
    if (teamId && teamId !== ev.teamId) return;
    const actor = room.teams.find((t) => t.id === ev.teamId);
    const target = room.teams.find((t) => t.id === targetTeamId && t.id !== ev.teamId);
    if (!actor || !target) return;
    this.executeSteal(room, ev, actor, target, 150 * this.multiplier(room));
  }

  private executeSteal(
    room: RoomState,
    ev: Extract<ActiveEvent, { type: 'steal' }>,
    actor: Team,
    target: Team,
    amount: number
  ): void {
    ev.targetTeamId = target.id;
    ev.phase = 'result';
    const shieldIdx = target.items.indexOf('shield');
    if (shieldIdx !== -1) {
      target.items.splice(shieldIdx, 1);
      ev.blockedByShield = true;
      ev.resultMessage = `🛡️ ${target.name}의 방어막 발동!! 점수 뺏기를 완벽하게 막아냈습니다!`;
      this.emitSound(room.roomCode, 'shield');
    } else {
      const actual = Math.min(amount, Math.max(0, target.score));
      target.score -= actual;
      target.stats.pointsStolenFrom += actual;
      actor.score += actual;
      ev.resultMessage = `😈 괴도 작전 성공! ${actor.name}이(가) ${target.name}에게서 ${actual}점을 뺏었습니다!`;
      this.emitSound(room.roomCode, 'steal');
    }
    this.emitState(room);
  }

  // ---- BONUS CHEST ----

  public openBonusChest(roomCode: string, teamId: string | null): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'bonus') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'opening') return;
    if (teamId && teamId !== ev.teamId) return;

    const team = room.teams.find((t) => t.id === ev.teamId);
    if (team) {
      team.score += ev.pointsAwarded;
      if (ev.rewardKind !== 'points') {
        team.items.push(ev.rewardKind as ItemType);
      }
    }
    const actual = ev.rewardKind === 'points' ? 'points' : 'item';
    const betPts = 60 * this.multiplier(room);
    ev.betWinners = Object.entries(ev.bets ?? {})
      .filter(([, pick]) => pick === actual)
      .map(([id]) => id);
    ev.betWinners.forEach((id) => {
      const t = room.teams.find((x) => x.id === id);
      if (t) t.score += betPts;
    });
    ev.phase = 'result';
    this.emitSound(room.roomCode, 'bonus');
    this.emitState(room);
  }

  // ---- ALL-TEAM MINIGAMES (Easy Multi-Answer Chosung + Nunchi + Tap Relay!) ----

  /** 14종이 한 번씩 다 나올 때까지 겹치지 않게 뽑습니다. */
  private drawMinigame(roomCode: string): MinigameKind {
    let bag = this.minigameBag.get(roomCode) ?? [];
    if (bag.length === 0) bag = shuffle(MINIGAME_KINDS);
    const kind = bag.pop() as MinigameKind;
    this.minigameBag.set(roomCode, bag);
    return kind;
  }

  private setMinigame(room: RoomState, tileTitle: string, teamId: string, gameKind: MinigameKind): void {
    room.activeEvent = {
      type: 'minigame',
      tileTitle,
      teamId,
      gameKind,
      phase: 'ready',
      timeLeft: MINIGAME_SECONDS[gameKind],
      nunchiChoices: {},
      chosung: gameKind === 'chosung' ? CHOSUNG_BANK[Math.floor(Math.random() * CHOSUNG_BANK.length)] : undefined,
      chosungSubmissions: [],
      resultMessage: '',
      rankings: [],
      ...initialMinigame(gameKind, room),
    };
  }

  /** 선생님: 시작 전에 다른 미니게임으로 바꾸기 */
  public pickMinigame(roomCode: string, kind: MinigameKind | 'random'): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'minigame' || ev.phase !== 'ready') return;
    const next = kind === 'random' ? this.drawMinigame(room.roomCode) : kind;
    if (!MINIGAME_KINDS.includes(next)) return;
    if (kind !== 'random') {
      this.minigameBag.set(room.roomCode, (this.minigameBag.get(room.roomCode) ?? []).filter((k) => k !== next));
    }
    this.setMinigame(room, ev.tileTitle, ev.teamId, next);
    this.emitSound(room.roomCode, 'popup');
    this.emitState(room);
  }

  private emitSoon(room: RoomState): void {
    if (this.pendingEmits.has(room.roomCode)) return;
    this.pendingEmits.set(
      room.roomCode,
      clock.setTimeout(() => {
        this.pendingEmits.delete(room.roomCode);
        this.emitState(room);
      }, 160)
    );
  }

  public startMinigame(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'minigame') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'ready') return;
    ev.phase = 'countdown';
    ev.countdown = MINIGAME_COUNTDOWN;
    this.emitSound(room.roomCode, 'countdown');
    this.emitState(room);

    const engine = new MinigameEngine(room, ev, {
      emit: () => this.emitState(room),
      emitSoon: () => this.emitSoon(room),
      sound: (name) => this.emitSound(room.roomCode, name),
      finish: () => this.finishMinigame(room),
      multiplier: () => this.multiplier(room),
    });
    this.engines.set(room.roomCode, engine);

    this.clearRoomTimers(room.roomCode);
    let last = Date.now();
    let waited = 0;
    const iv = clock.setInterval(() => {
      const now = Date.now();
      const dt = Math.min(2000, now - last);
      last = now;
      if (room.paused) return;
      if (room.activeEvent !== ev || ev.phase === 'result' || ev.phase === 'ready') {
        this.clearRoomTimers(room.roomCode);
        return;
      }
      if (ev.phase === 'countdown') {
        waited += dt;
        const left = MINIGAME_COUNTDOWN - Math.floor(waited / 1000);
        if (left <= 0) {
          ev.countdown = 0;
          ev.phase = 'playing';
          engine.begin();
          this.emitSound(room.roomCode, 'buzzer');
          this.emitState(room);
        } else if (left !== ev.countdown) {
          ev.countdown = left;
          this.emitSound(room.roomCode, 'countdown');
          this.emitState(room);
        }
        return;
      }
      engine.tick(dt);
    }, 100);
    this.timers.set(room.roomCode, iv);
  }

  public submitMinigameAction(roomCode: string, teamId: string, payload: MinigamePayload): void {
    const room = this.getRoom(roomCode);
    if (!room || room.paused || !room.activeEvent || room.activeEvent.type !== 'minigame') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'playing' || !payload) return;
    if (!room.teams.some((t) => t.id === teamId)) return;
    if (this.engines.get(room.roomCode)?.action(teamId, payload)) return;
    if (ev.gameKind === 'chosung' && typeof payload.answer === 'string') this.submitChosung(room, ev, teamId, payload.answer);
  }

  private submitChosung(room: RoomState, ev: Extract<ActiveEvent, { type: 'minigame' }>, teamId: string, answer: string): void {
    if (!ev.chosung) return;
    const word = answer.replace(/\s+/g, '').trim().slice(0, 10);
    const notices = (ev.chosungNotices = ev.chosungNotices ?? {});
    const reply = (text: string, sound: 'correct' | 'wrong') => {
      notices[teamId] = text;
      this.emitSound(room.roomCode, sound);
      this.emitState(room);
    };
    if (extractChosung(word) !== ev.chosung.chosung) return reply(`❌ "${word}" 초성이 '${ev.chosung.chosung}'이 아니에요`, 'wrong');
    const dup = ev.chosungSubmissions.find((s) => s.word === word);
    if (dup) return reply(`⚠️ "${word}" ${dup.teamId === teamId ? '우리가' : '다른 모둠이'} 이미 썼어요`, 'wrong');
    // 표준국어대사전에 있는 낱말만 인정합니다.
    if (!this.wordChecker || !this.wordChecker(word)) {
      const rejected = (ev.chosungRejected = ev.chosungRejected ?? []);
      if (!rejected.some((r) => r.word === word)) rejected.unshift({ id: `${Date.now()}-${Math.random()}`, teamId, word });
      return reply(this.wordChecker ? `📕 "${word}" 사전에 없는 낱말이에요` : `⏳ "${word}" 선생님 확인을 기다려요`, 'wrong');
    }
    ev.chosungSubmissions.unshift({ id: `${Date.now()}-${Math.random()}`, teamId, word });
    reply(`✅ "${word}" 인정! +1`, 'correct');
  }

  public removeChosungWord(roomCode: string, submissionId: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'minigame') return;
    const ev = room.activeEvent;
    const removed = ev.chosungSubmissions.find((s) => s.id === submissionId);
    if (!removed) return;
    ev.chosungSubmissions = ev.chosungSubmissions.filter((s) => s.id !== submissionId);
    (ev.chosungNotices = ev.chosungNotices ?? {})[removed.teamId] = `👩‍🏫 선생님이 "${removed.word}"을(를) 취소했어요`;
    this.emitSound(room.roomCode, 'wrong');
    this.emitState(room);
  }

  /** 선생님: 사전에 없다고 보류된 낱말을 정답으로 인정 */
  public approveChosungWord(roomCode: string, submissionId: string): void {
    const room = this.getRoom(roomCode);
    const ev = room?.activeEvent;
    if (!room || !ev || ev.type !== 'minigame' || ev.phase === 'ready') return;
    const item = (ev.chosungRejected ?? []).find((r) => r.id === submissionId);
    if (!item) return;
    ev.chosungRejected = (ev.chosungRejected ?? []).filter((r) => r.id !== submissionId);
    if (ev.chosungSubmissions.some((s) => s.word === item.word)) return this.emitState(room);
    ev.chosungSubmissions.unshift(item);
    (ev.chosungNotices = ev.chosungNotices ?? {})[item.teamId] = `👩‍🏫 선생님이 "${item.word}"을(를) 인정했어요! +1`;
    if (ev.phase === 'result') {
      // 이미 나눠 준 점수를 되돌리고 다시 계산합니다.
      ev.rankings.forEach((r) => {
        const t = room.teams.find((x) => x.id === r.teamId);
        if (!t) return;
        t.score -= r.delta;
        if (r.detail.startsWith('1위')) t.stats.minigameWins -= 1;
      });
      ev.rankings = this.scoreChosung(room, ev);
    }
    this.emitSound(room.roomCode, 'correct');
    this.emitState(room);
  }

  /** 초성 게임: 인정된 낱말 수로 순위를 매기고 점수를 줍니다. */
  private scoreChosung(
    room: RoomState,
    ev: Extract<ActiveEvent, { type: 'minigame' }>
  ): { teamId: string; delta: number; detail: string }[] {
    const wordsOf = (id: string) => ev.chosungSubmissions.filter((s) => s.teamId === id).map((s) => s.word);
    const rankings = awardRanking(
      room,
      this.multiplier(room),
      room.teams.map((t) => {
        const words = wordsOf(t.id);
        return {
          teamId: t.id,
          score: words.length || null,
          detail: words.length ? `${words.length}개 (${words.slice(0, 4).join(', ')})` : '0개',
        };
      })
    );
    const best = rankings
      .filter((r) => r.detail.startsWith('1위'))
      .map((r) => room.teams.find((t) => t.id === r.teamId)?.name)
      .join(', ');
    ev.resultMessage = best
      ? `'${ev.chosung?.chosung}' 낱말 ${ev.chosungSubmissions.length}개! 우승은 ${best}!`
      : '사전에 있는 낱말이 나오지 않았어요!';
    return rankings;
  }

  public finishMinigame(room: RoomState): void {
    const ev = room.activeEvent;
    if (!ev || ev.type !== 'minigame' || ev.phase === 'result') return;
    this.clearRoomTimers(room.roomCode);
    const engine = this.engines.get(room.roomCode);
    this.engines.delete(room.roomCode);
    ev.rankings = ev.gameKind === 'chosung' ? this.scoreChosung(room, ev) : ev.phase === 'playing' && engine ? engine.score() : [];
    if (!ev.resultMessage) ev.resultMessage = '미니게임을 건너뛰었어요.';
    ev.phase = 'result';
    this.emitSound(room.roomCode, ev.rankings.some((r) => r.delta > 0) ? 'roulette-win' : 'wrong');
    this.emitState(room);
  }

  // ---- OFFLINE MISSION ----

  public judgeOfflineMission(roomCode: string, success: boolean): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'offline') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'performing') return;
    const team = room.teams.find((t) => t.id === ev.teamId);
    const mult = this.multiplier(room);
    const pts = (success ? ev.mission.reward : 50) * mult;
    if (team) team.score += pts;
    ev.phase = 'result';
    ev.success = success;
    ev.pointsAwarded = pts;
    ev.resultMessage = success
      ? `🎉 현장 미션 대성공! ${team?.name ?? ''} +${pts}점!`
      : `👏 아쉽지만 열심히 참여했어요! 격려 점수 +${pts}점!`;
    this.emitSound(room.roomCode, success ? 'correct' : 'emoji');
    this.emitState(room);
  }

  // ---- FORTUNE ROULETTE ----

  public spinRoulette(roomCode: string, teamId: string | null): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeEvent || room.activeEvent.type !== 'roulette') return;
    const ev = room.activeEvent;
    if (ev.phase !== 'ready') return;
    if (teamId && teamId !== ev.teamId) return;

    const winIdx = Math.floor(Math.random() * ev.segments.length);
    ev.winningIndex = winIdx;
    ev.phase = 'spinning';
    this.emitState(room);

    const tickTimes = [150, 320, 500, 700, 920, 1180, 1480, 1820, 2220, 2680, 3150];
    tickTimes.forEach((ms) => {
      this.addTimeout(room.roomCode, () => this.emitSound(room.roomCode, 'roulette-tick'), ms);
    });

    this.addTimeout(room.roomCode, () => {
      if (!room.activeEvent || room.activeEvent.type !== 'roulette') return;
      const cur = room.activeEvent;
      const seg = cur.segments[winIdx];
      const team = room.teams.find((t) => t.id === cur.teamId)!;
      const mult = this.multiplier(room);
      cur.phase = 'result';

      switch (seg.effect) {
        case 'jackpot_400': {
          const pts = 400 * mult;
          team.score += pts;
          cur.resultMessage = `🎰 잭팟 대박!! ${team.name} +${pts}점 획득!`;
          break;
        }
        case 'plus_200': {
          const pts = 200 * mult;
          team.score += pts;
          cur.resultMessage = `✨ 행운 보너스! ${team.name} +${pts}점 획득!`;
          break;
        }
        case 'all_100': {
          const pts = 100 * mult;
          room.teams.forEach((t) => (t.score += pts));
          cur.resultMessage = `🥳 다 함께 축제! 모든 모둠 +${pts}점!`;
          break;
        }
        case 'item_double': {
          team.items.push('double_dice');
          team.score += 100 * mult;
          cur.resultMessage = `🎲 황금 주사위 2배권 + ${100 * mult}점 획득!`;
          break;
        }
        case 'swap_first_pos': {
          const sorted = [...room.teams].sort((a, b) => b.score - a.score);
          const first = sorted[0];
          if (first && first.id !== team.id) {
            const tmpPos = team.position;
            const tmpLaps = team.laps;
            team.position = first.position;
            team.laps = first.laps;
            first.position = tmpPos;
            first.laps = tmpLaps;
            cur.resultMessage = `🚀 대역전! ${team.name}이(가) 1등 ${first.name}과 보드 위치를 맞바꿨습니다!`;
          } else {
            const pts = 250 * mult;
            team.score += pts;
            cur.resultMessage = `👑 이미 1등이시군요! 왕좌 보너스 +${pts}점!`;
          }
          break;
        }
        case 'gift_last': {
          const sorted = [...room.teams].sort((a, b) => a.score - b.score);
          const last = sorted[0];
          const gift = 150 * mult;
          if (last) last.score += gift;
          team.score += 100 * mult;
          cur.resultMessage = `💝 따뜻한 역전 응원! 최하위 ${last?.name} +${gift}점, ${team.name} +${100 * mult}점!`;
          break;
        }
        case 'jump_3': {
          const prev = team.position;
          team.position = (team.position + 3) % room.board.length;
          if (team.position < prev) {
            team.laps += 1;
            team.score += room.settings.lapBonus * mult;
          }
          team.score += 100 * mult;
          cur.resultMessage = `⚡ 앞으로 3칸 초고속 점프 + ${100 * mult}점!`;
          break;
        }
        case 'shield_150': {
          const pts = 150 * mult;
          team.items.push('shield');
          team.score += pts;
          cur.resultMessage = `🛡️ 방어막 아이템 + ${pts}점 획득!`;
          break;
        }
      }
      const betPts = 150 * mult;
      cur.betWinners = Object.entries(cur.bets ?? {})
        .filter(([, seg]) => seg === winIdx)
        .map(([id]) => id);
      cur.betWinners.forEach((id) => {
        const t = room.teams.find((x) => x.id === id);
        if (t) t.score += betPts;
      });
      this.emitSound(room.roomCode, 'roulette-win');
      this.emitState(room);
    }, 3600);
  }

  // ---- TURN ADVANCEMENT & GM CONTROLS ----

  public nextTurn(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || room.status !== 'playing' || room.orderGame) return;
    this.clearRoomTimers(room.roomCode);
    this.stopAutoNext(room);
    room.activeEvent = null;
    room.turnPhase = 'waiting_roll';
    room.turnNumber += 1;

    room.currentTeamIndex += 1;
    if (room.currentTeamIndex >= room.teams.length) {
      room.currentTeamIndex = 0;
      room.currentRound += 1;
    }

    if (room.currentRound > room.settings.maxRounds) {
      this.finishGame(room.roomCode);
      return;
    }

    const feverStartRound = Math.max(2, room.settings.maxRounds - room.settings.feverLastRounds + 1);
    if (!room.feverTime && room.currentRound >= feverStartRound) {
      room.feverTime = true;
      this.showBanner(room, '🔥 피버 타임 발동!! 🔥', '지금부터 모든 획득 점수가 2배로 적용됩니다!');
      this.emitSound(room.roomCode, 'fever');
    } else {
      const nextTeam = room.teams[room.currentTeamIndex];
      this.showBanner(
        room,
        `${nextTeam.name}의 차례!`,
        '모둠에서 아직 안 굴린 친구에게 대표 폰을 넘겨주세요 🎲'
      );
    }
    this.emitState(room);
  }

  public toggleFever(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    room.feverTime = !room.feverTime;
    if (room.feverTime) {
      this.showBanner(room, '🔥 피버 타임 수동 발동! 🔥', '모든 획득 점수 2배 적용!');
      this.emitSound(room.roomCode, 'fever');
    }
    this.emitState(room);
  }

  public togglePause(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    room.paused = !room.paused;
    this.emitState(room);
  }

  public adjustScore(roomCode: string, teamId: string, delta: number): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return;
    team.score = Math.max(0, team.score + delta);
    this.emitSound(room.roomCode, delta >= 0 ? 'bonus' : 'steal');
    this.emitState(room);
  }

  public finishGame(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    this.clearRoomTimers(room.roomCode);
    this.clearOrderTimeouts(room.roomCode);
    room.orderGame = null;
    room.status = 'finished';
    room.activeEvent = null;
    room.awards = this.computeAwards(room);
    this.emitSound(room.roomCode, 'fanfare');
    this.emitState(room);
  }

  public backToLobby(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room) return;
    this.clearRoomTimers(room.roomCode);
    this.clearOrderTimeouts(room.roomCode);
    room.orderGame = null;
    room.paused = false;
    room.status = 'lobby';
    room.activeEvent = null;
    room.feverTime = false;
    room.awards = [];
    this.emitState(room);
  }

  private computeAwards(room: RoomState): AwardEntry[] {
    const awards: AwardEntry[] = [];
    const teams = room.teams;
    if (teams.length === 0) return awards;

    const pickBest = (fn: (t: Team) => number) => {
      return [...teams].sort((a, b) => fn(b) - fn(a))[0];
    };

    const brain = pickBest((t) => t.stats.quizCorrect);
    awards.push({
      id: 'brain',
      title: '최강 브레인 모둠상',
      icon: '🧠',
      teamId: brain.id,
      teamName: brain.name,
      teamAvatar: brain.avatar,
      teamColor: brain.color,
      detail: `퀴즈 ${brain.stats.quizCorrect}문제 정답!`,
    });

    const rps = pickBest((t) => t.stats.rpsWins);
    awards.push({
      id: 'rps',
      title: '선생님 천적 모둠상',
      icon: '✊',
      teamId: rps.id,
      teamName: rps.name,
      teamAvatar: rps.avatar,
      teamColor: rps.color,
      detail: `가위바위보 ${rps.stats.rpsWins}승!`,
    });

    const lucky = pickBest((t) => (t.stats.diceRolls > 0 ? t.stats.diceSum / t.stats.diceRolls : 0));
    const avg = lucky.stats.diceRolls > 0 ? (lucky.stats.diceSum / lucky.stats.diceRolls).toFixed(1) : '0.0';
    awards.push({
      id: 'lucky',
      title: '황금손 주사위상',
      icon: '🍀',
      teamId: lucky.id,
      teamName: lucky.name,
      teamAvatar: lucky.avatar,
      teamColor: lucky.color,
      detail: `평균 주사위 눈금 ${avg}!`,
    });

    const mini = pickBest((t) => t.stats.minigameWins);
    awards.push({
      id: 'minigame',
      title: '눈치 백단 미니게임상',
      icon: '🔥',
      teamId: mini.id,
      teamName: mini.name,
      teamAvatar: mini.avatar,
      teamColor: mini.color,
      detail: `전 모둠 미니게임 ${mini.stats.minigameWins}회 우승!`,
    });

    const angel = pickBest((t) => t.stats.pointsStolenFrom + t.stats.emojisSent * 5);
    awards.push({
      id: 'angel',
      title: '열정 응원·기부 천사상',
      icon: '💖',
      teamId: angel.id,
      teamName: angel.name,
      teamAvatar: angel.avatar,
      teamColor: angel.color,
      detail:
        angel.stats.pointsStolenFrom > 0
          ? `${angel.stats.pointsStolenFrom}점을 나눠준 대인배!`
          : `응원 이모지 ${angel.stats.emojisSent}회 발사!`,
    });

    return awards;
  }
}
