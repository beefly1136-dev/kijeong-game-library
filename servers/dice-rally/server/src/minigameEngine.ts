import { BALANCE_BANK, OX_BANK } from './boardData.js';
import type { ActiveEvent, MinigameKind, MinigamePayload, OxItem, RaceProblem, RoomState } from './types.js';

/**
 * 전 모둠 미니게임 진행기.
 * GameManager가 0.1초마다 tick()을 부르고(일시정지 중에는 부르지 않음), 폰의 동작은 action()으로 받습니다.
 * 시간은 모두 tick으로 쌓은 경과 시간(ms)을 쓰므로 일시정지하면 함께 멈춥니다.
 */

export type MinigameEvent = Extract<ActiveEvent, { type: 'minigame' }>;
export interface Ranking {
  teamId: string;
  delta: number;
  detail: string;
}

export interface EngineHooks {
  /** 상태를 바로 보냅니다 */
  emit(): void;
  /** 잦은 변화(걸음 수 등)는 모아서 보냅니다 */
  emitSoon(): void;
  sound(name: string): void;
  finish(): void;
  multiplier(): number;
}

export const MINIGAME_KINDS: MinigameKind[] = [
  'nunchi',
  'tap_relay',
  'red_light',
  'chosung',
  'timing',
  'number_guess',
  'quick_math',
  'color_word',
  'odd_one',
  'memory',
  'balance',
  'lucky_box',
  'cave',
  'ox_quiz',
];

/** 제한 시간(초). ox_quiz·cave는 문제 수에 맞춘 넉넉한 상한 */
export const MINIGAME_SECONDS: Record<MinigameKind, number> = {
  nunchi: 15,
  tap_relay: 25,
  red_light: 40,
  chosung: 35,
  timing: 15,
  number_guess: 40,
  quick_math: 35,
  color_word: 30,
  odd_one: 35,
  memory: 30,
  balance: 12,
  lucky_box: 15,
  cave: 90,
  ox_quiz: 70,
};

/** 화면의 남은 시간을 단계별(문제별)로 보여 주는 게임 */
const STEPPED: MinigameKind[] = ['ox_quiz', 'cave'];

const OX_COUNT = 5;
const OX_ANSWER_MS = 8000;
const OX_REVEAL_MS = 3600;
const CAVE_MAX = 7;
const CAVE_CHOOSE_MS = 6000;
const CAVE_REVEAL_MS = 2600;
/** 라운드별 함정 확률 */
const CAVE_RISK = [0, 0.12, 0.2, 0.28, 0.34, 0.4, 0.45];
const MEMORY_LEN = 6;
const MEMORY_ON = 620;
const MEMORY_GAP = 260;
const WRONG_LOCK_MS = 900;

const ODD_PAIRS: [string, string][] = [
  ['명', '멍'],
  ['를', '룰'],
  ['곰', '문'],
  ['붉', '북'],
  ['왕', '앙'],
  ['팡', '빵'],
  ['눈', '는'],
  ['개', '게'],
  ['숲', '습'],
  ['꽃', '꼿'],
  ['밥', '법'],
  ['달', '닭'],
];

export function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function mathProblem(i: number): { p: RaceProblem; a: number } {
  if (i % 3 === 0) {
    const a = randInt(12, 59);
    const b = randInt(11, 39);
    return { p: { kind: 'math', q: `${a} + ${b}` }, a: a + b };
  }
  if (i % 3 === 1) {
    const a = randInt(30, 99);
    const b = randInt(11, a - 5);
    return { p: { kind: 'math', q: `${a} − ${b}` }, a: a - b };
  }
  const a = randInt(3, 9);
  const b = randInt(3, 9);
  return { p: { kind: 'math', q: `${a} × ${b}` }, a: a * b };
}

function colorProblem(): { p: RaceProblem; a: number } {
  const word = randInt(0, 3);
  let ink = randInt(0, 3);
  if (ink === word) ink = (word + randInt(1, 3)) % 4;
  const ask = Math.random() < 0.65 ? 'ink' : 'word';
  return { p: { kind: 'color', word, ink, ask }, a: ask === 'ink' ? ink : word };
}

function oddProblem(i: number, pair: [string, string]): { p: RaceProblem; a: number } {
  const cols = i < 2 ? 4 : 5;
  const total = cols * cols;
  const at = randInt(0, total - 1);
  const [base, odd] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
  return { p: { kind: 'odd', cols, cells: Array.from({ length: total }, (_, k) => (k === at ? odd : base)) }, a: at };
}

/** 미니게임 준비 화면에 필요한 값(정답은 넣지 않음) */
export function initialMinigame(kind: MinigameKind, room: RoomState): Partial<MinigameEvent> {
  const n = room.teams.length;
  if (kind === 'nunchi') return { gems: gemsFor(n) };
  if (kind === 'balance') return { balance: pick(BALANCE_BANK) };
  if (kind === 'lucky_box') return { boxCount: Math.min(9, Math.max(6, n + 2)) };
  return {};
}

function gemsFor(teams: number): number[] {
  const count = Math.min(7, Math.max(4, teams));
  return Array.from({ length: count }, (_, i) => 100 + i * 50);
}

export class MinigameEngine {
  private t = 0;
  private answers: number[] = [];
  private secret = 0;
  private boxValues: number[] = [];
  private oxItems: OxItem[] = [];
  private stepEnds = 0;
  private lightEnds = 0;
  private memory: number[] = [];
  private lockUntil = new Map<string, number>();
  private stepBudget = new Map<string, { at: number; left: number }>();
  private lastSecond = -1;

  constructor(
    private room: RoomState,
    private ev: MinigameEvent,
    private hooks: EngineHooks
  ) {}

  /** 문제와 숨은 정답을 새로 만들고 시작합니다. */
  begin(): void {
    const ev = this.ev;
    const zero = () => Object.fromEntries(this.room.teams.map((t) => [t.id, 0]));
    ev.timeLeft = MINIGAME_SECONDS[ev.gameKind];
    const problems = (list: { p: RaceProblem; a: number }[]) => {
      ev.problems = list.map((x) => x.p);
      this.answers = list.map((x) => x.a);
      ev.goal = list.length;
      ev.wrongs = {};
      ev.progress = zero();
      ev.doneMs = {};
    };
    switch (ev.gameKind) {
      case 'nunchi':
        ev.gems = ev.gems ?? gemsFor(this.room.teams.length);
        ev.nunchiChoices = {};
        break;
      case 'tap_relay':
        ev.goal = 100;
        ev.progress = zero();
        ev.doneMs = {};
        break;
      case 'red_light':
        ev.goal = 70;
        ev.progress = zero();
        ev.doneMs = {};
        ev.caught = {};
        ev.light = 'green';
        this.lightEnds = randInt(2200, 3600);
        break;
      case 'quick_math':
        problems(Array.from({ length: 6 }, (_, i) => mathProblem(i)));
        break;
      case 'color_word':
        problems(Array.from({ length: 10 }, colorProblem));
        break;
      case 'odd_one': {
        const pairs = shuffle(ODD_PAIRS);
        problems(Array.from({ length: 6 }, (_, i) => oddProblem(i, pairs[i])));
        break;
      }
      case 'memory':
        this.memory = [];
        for (let i = 0; i < MEMORY_LEN; i++) {
          let c = randInt(0, 3);
          // 같은 색이 세 번 이어지지 않게
          if (i > 1 && this.memory[i - 1] === c && this.memory[i - 2] === c) c = (c + 1) % 4;
          this.memory.push(c);
        }
        ev.goal = MEMORY_LEN;
        ev.progress = zero();
        ev.doneMs = {};
        ev.memoryOut = {};
        ev.memoryStep = 'show';
        ev.memoryLit = null;
        break;
      case 'timing':
        ev.timingTarget = randInt(5, 9);
        ev.timingPresses = {};
        break;
      case 'number_guess':
        this.secret = randInt(1, 100);
        ev.guesses = {};
        ev.secretNumber = null;
        break;
      case 'balance':
        ev.balance = ev.balance ?? pick(BALANCE_BANK);
        ev.balanceVotes = {};
        break;
      case 'lucky_box': {
        const count = ev.boxCount ?? 6;
        this.boxValues = shuffle([300, -50, 200, 150, 100, 100, 50, 0, -50].slice(0, count));
        ev.boxCount = count;
        ev.boxPicks = {};
        ev.boxValues = null;
        break;
      }
      case 'ox_quiz':
        this.oxItems = shuffle(OX_BANK).slice(0, OX_COUNT);
        ev.oxTotal = OX_COUNT;
        ev.oxScores = zero();
        ev.oxHistory = [];
        this.oxNext(0);
        break;
      case 'cave':
        ev.caveMax = CAVE_MAX;
        ev.caveIn = this.room.teams.map((t) => t.id);
        ev.cavePot = 0;
        ev.caveBank = {};
        ev.caveCard = null;
        this.caveNext(0);
        break;
      case 'chosung':
        ev.chosungSubmissions = [];
        ev.chosungRejected = [];
        ev.chosungNotices = {};
        break;
    }
  }

  tick(dt: number): void {
    const ev = this.ev;
    if (ev.phase !== 'playing') return;
    this.t += dt;
    if (ev.gameKind === 'red_light') this.tickLight();
    if (ev.gameKind === 'memory') this.tickMemory();
    if (ev.gameKind === 'ox_quiz') this.tickOx();
    if (ev.gameKind === 'cave') this.tickCave();
    if (this.ev.phase !== 'playing') return;

    const stepped = STEPPED.includes(ev.gameKind);
    const left = Math.ceil((stepped ? this.stepEnds - this.t : MINIGAME_SECONDS[ev.gameKind] * 1000 - this.t) / 1000);
    if (left === this.lastSecond) return;
    this.lastSecond = left;
    ev.timeLeft = Math.max(0, left);
    if (stepped) {
      this.hooks.emit();
      return;
    }
    if (left <= 0) return this.hooks.finish();
    if (left <= 3) this.hooks.sound('countdown');
    this.hooks.emit();
  }

  private connectedIds(): string[] {
    const on = this.room.teams.filter((t) => t.connected);
    return (on.length > 0 ? on : this.room.teams).map((t) => t.id);
  }

  private finishIf(done: (id: string) => boolean): boolean {
    if (!this.connectedIds().every(done)) return false;
    this.hooks.finish();
    return true;
  }

  // ---- 단계형 게임 ----

  private tickLight(): void {
    const ev = this.ev;
    if (this.t < this.lightEnds) return;
    if (ev.light === 'green') {
      ev.light = 'warn';
      this.lightEnds = this.t + randInt(450, 900);
      this.hooks.sound('countdown');
    } else if (ev.light === 'warn') {
      ev.light = 'red';
      this.lightEnds = this.t + randInt(1500, 2600);
      this.hooks.sound('buzzer');
    } else {
      ev.light = 'green';
      this.lightEnds = this.t + randInt(1600, 3800);
      this.hooks.sound('popup');
    }
    this.hooks.emit();
  }

  private tickMemory(): void {
    const ev = this.ev;
    if (ev.memoryStep !== 'show') return;
    const cycle = MEMORY_ON + MEMORY_GAP;
    const at = this.t - 700;
    const i = Math.floor(at / cycle);
    let lit: number | null = null;
    if (at >= 0 && i < this.memory.length && at % cycle < MEMORY_ON) lit = this.memory[i];
    if (i >= this.memory.length) {
      ev.memoryStep = 'input';
      ev.memoryLit = null;
      this.hooks.sound('popup');
      this.hooks.emit();
      return;
    }
    if (lit !== ev.memoryLit) {
      ev.memoryLit = lit;
      if (lit !== null) this.hooks.sound('emoji');
      this.hooks.emit();
    }
  }

  private oxNext(round: number): void {
    const ev = this.ev;
    ev.oxRound = round;
    ev.oxStep = 'answer';
    ev.oxQuestion = this.oxItems[round].q;
    ev.oxPicks = {};
    ev.oxTruth = null;
    this.stepEnds = this.t + OX_ANSWER_MS;
  }

  private oxReveal(): void {
    const ev = this.ev;
    const item = this.oxItems[ev.oxRound ?? 0];
    ev.oxStep = 'reveal';
    ev.oxTruth = item.a;
    (ev.oxHistory = ev.oxHistory ?? []).push(item);
    const scores = (ev.oxScores = ev.oxScores ?? {});
    let anyRight = false;
    for (const t of this.room.teams) {
      if (ev.oxPicks?.[t.id] === item.a) {
        scores[t.id] = (scores[t.id] ?? 0) + 1;
        anyRight = true;
      }
    }
    this.stepEnds = this.t + OX_REVEAL_MS;
    this.hooks.sound(anyRight ? 'correct' : 'wrong');
    this.hooks.emit();
  }

  private tickOx(): void {
    const ev = this.ev;
    if (this.t < this.stepEnds) return;
    if (ev.oxStep === 'answer') return this.oxReveal();
    const next = (ev.oxRound ?? 0) + 1;
    if (next >= this.oxItems.length) return this.hooks.finish();
    this.oxNext(next);
    this.hooks.sound('popup');
    this.hooks.emit();
  }

  private caveNext(round: number): void {
    const ev = this.ev;
    ev.caveRound = round;
    ev.caveStep = 'choose';
    ev.caveChoice = {};
    ev.caveRisk = CAVE_RISK[round] ?? 0.45;
    this.stepEnds = this.t + CAVE_CHOOSE_MS;
  }

  private caveReveal(): void {
    const ev = this.ev;
    const pot = ev.cavePot ?? 0;
    const bank = (ev.caveBank = ev.caveBank ?? {});
    const inside = ev.caveIn ?? [];
    inside.filter((id) => ev.caveChoice?.[id] === 'leave').forEach((id) => (bank[id] = pot));
    const still = inside.filter((id) => ev.caveChoice?.[id] !== 'leave');
    ev.caveIn = still;
    ev.caveStep = 'reveal';
    this.stepEnds = this.t + CAVE_REVEAL_MS;
    if (still.length === 0) {
      ev.caveCard = null;
      this.hooks.sound('bonus');
    } else if (Math.random() < (ev.caveRisk ?? 0)) {
      ev.caveCard = { kind: 'trap', value: 0 };
      ev.cavePot = 0;
      ev.caveIn = [];
      this.hooks.sound('steal');
    } else {
      const value = randInt(3, 6) * 10;
      ev.caveCard = { kind: 'gem', value };
      ev.cavePot = pot + value;
      this.hooks.sound('bonus');
    }
    this.hooks.emit();
  }

  private tickCave(): void {
    const ev = this.ev;
    if (this.t < this.stepEnds) return;
    if (ev.caveStep === 'choose') return this.caveReveal();
    const next = (ev.caveRound ?? 0) + 1;
    if ((ev.caveIn ?? []).length === 0 || next >= CAVE_MAX) {
      // 끝까지 버틴 모둠은 보물을 그대로 챙깁니다.
      (ev.caveIn ?? []).forEach((id) => ((ev.caveBank = ev.caveBank ?? {})[id] = ev.cavePot ?? 0));
      return this.hooks.finish();
    }
    this.caveNext(next);
    this.hooks.sound('popup');
    this.hooks.emit();
  }

  // ---- 폰의 동작 ----

  /** 처리했으면 true (초성은 사전 검사가 필요해 GameManager가 맡습니다) */
  action(teamId: string, p: MinigamePayload): boolean {
    const ev = this.ev;
    if (ev.phase !== 'playing') return false;
    switch (ev.gameKind) {
      case 'nunchi': {
        const c = p.choice;
        if (!Number.isInteger(c) || c! < 1 || c! > (ev.gems?.length ?? 0)) return true;
        ev.nunchiChoices[teamId] = c!;
        this.hooks.sound('emoji');
        this.hooks.emit();
        // 바꿀 기회를 주려고 모두 고르면 3초만 더 기다립니다.
        if (this.connectedIds().every((id) => ev.nunchiChoices[id])) this.shorten(3);
        return true;
      }
      case 'tap_relay':
        return this.steps(teamId, p.steps ?? 0);
      case 'red_light':
        if (p.foul) {
          if (ev.doneMs?.[teamId] !== undefined) return true;
          if (this.t < (this.lockUntil.get(teamId) ?? 0)) return true;
          this.lockUntil.set(teamId, this.t + 700);
          ev.progress![teamId] = Math.max(0, (ev.progress![teamId] ?? 0) - 12);
          ev.caught![teamId] = (ev.caught![teamId] ?? 0) + 1;
          this.hooks.sound('wrong');
          this.hooks.emit();
          return true;
        }
        return this.steps(teamId, p.steps ?? 0);
      case 'quick_math':
      case 'color_word':
      case 'odd_one': {
        const at = ev.progress?.[teamId] ?? 0;
        if (typeof p.solve !== 'number' || at >= (ev.goal ?? 0)) return true;
        if (this.t < (this.lockUntil.get(teamId) ?? 0)) return true;
        if (p.solve === this.answers[at]) {
          this.advance(teamId, 1);
        } else {
          this.lockUntil.set(teamId, this.t + WRONG_LOCK_MS);
          const w = (ev.wrongs = ev.wrongs ?? {});
          w[teamId] = (w[teamId] ?? 0) + 1;
          this.hooks.sound('wrong');
          this.hooks.emit();
        }
        return true;
      }
      case 'memory': {
        if (ev.memoryStep !== 'input' || typeof p.light !== 'number') return true;
        const at = ev.progress?.[teamId] ?? 0;
        if (ev.memoryOut?.[teamId] || at >= MEMORY_LEN) return true;
        if (p.light === this.memory[at]) {
          this.advance(teamId, 1);
        } else {
          ev.memoryOut![teamId] = true;
          this.hooks.sound('wrong');
          if (this.finishIf((id) => !!ev.memoryOut?.[id] || (ev.progress?.[id] ?? 0) >= MEMORY_LEN)) return true;
          this.hooks.emit();
        }
        return true;
      }
      case 'timing': {
        if (typeof p.stopMs !== 'number' || !Number.isFinite(p.stopMs) || ev.timingPresses?.[teamId] !== undefined) return true;
        // 폰에서 잰 시간을 쓰되, 진행 시간과 2초 넘게 다르면 진행 시간을 씁니다.
        const ms = Math.abs(p.stopMs - this.t) < 2000 ? p.stopMs : this.t;
        ev.timingPresses![teamId] = Math.max(0, Math.round(ms));
        this.hooks.sound('step');
        if (!this.finishIf((id) => ev.timingPresses?.[id] !== undefined)) this.hooks.emit();
        return true;
      }
      case 'number_guess': {
        const g = Math.round(p.guess ?? NaN);
        if (!(g >= 1 && g <= 100)) return true;
        if (this.t < (this.lockUntil.get(teamId) ?? 0)) return true;
        this.lockUntil.set(teamId, this.t + 700);
        const hint = g === this.secret ? 'hit' : g < this.secret ? 'up' : 'down';
        const list = (ev.guesses![teamId] = ev.guesses![teamId] ?? []);
        list.push({ n: g, hint });
        if (hint === 'hit') {
          this.hooks.finish();
          return true;
        }
        this.hooks.sound('step');
        this.hooks.emit();
        return true;
      }
      case 'balance':
        if (p.vote !== 'a' && p.vote !== 'b') return true;
        ev.balanceVotes![teamId] = p.vote;
        this.hooks.sound('emoji');
        this.hooks.emit();
        if (this.connectedIds().every((id) => ev.balanceVotes?.[id])) this.shorten(2);
        return true;
      case 'lucky_box': {
        const box = p.box;
        if (!Number.isInteger(box) || box! < 0 || box! >= (ev.boxCount ?? 0)) return true;
        if (ev.boxPicks![teamId] !== undefined || Object.values(ev.boxPicks!).includes(box!)) return true;
        ev.boxPicks![teamId] = box!;
        this.hooks.sound('popup');
        this.hooks.emit();
        if (this.connectedIds().every((id) => ev.boxPicks?.[id] !== undefined)) this.shorten(2);
        return true;
      }
      case 'ox_quiz':
        if (ev.oxStep !== 'answer' || typeof p.ox !== 'boolean') return true;
        ev.oxPicks![teamId] = p.ox;
        this.hooks.sound('emoji');
        this.hooks.emit();
        if (this.connectedIds().every((id) => ev.oxPicks?.[id] !== undefined)) this.stepEnds = Math.min(this.stepEnds, this.t + 1500);
        return true;
      case 'cave':
        if (ev.caveStep !== 'choose' || !(ev.caveIn ?? []).includes(teamId)) return true;
        if (p.cave !== 'stay' && p.cave !== 'leave') return true;
        // 첫 방에는 아직 챙길 보물이 없습니다.
        ev.caveChoice![teamId] = (ev.cavePot ?? 0) === 0 ? 'stay' : p.cave;
        this.hooks.emit();
        {
          const on = this.connectedIds().filter((id) => (ev.caveIn ?? []).includes(id));
          if (on.length > 0 && on.every((id) => ev.caveChoice?.[id])) this.stepEnds = Math.min(this.stepEnds, this.t + 900);
        }
        return true;
      default:
        return false;
    }
  }

  /** 남은 시간이 더 길면 sec초로 줄입니다. */
  private shorten(sec: number): void {
    const limit = MINIGAME_SECONDS[this.ev.gameKind] * 1000;
    this.t = Math.max(this.t, limit - sec * 1000);
  }

  /** 폰이 모아 보낸 걸음 수. 초당 약 16걸음까지만 인정합니다. */
  private steps(teamId: string, raw: number): boolean {
    if (!Number.isFinite(raw) || raw <= 0) return true;
    const b = this.stepBudget.get(teamId) ?? { at: this.t, left: 8 };
    b.left = Math.min(16, b.left + ((this.t - b.at) / 1000) * 16);
    b.at = this.t;
    const n = Math.min(Math.floor(raw), Math.floor(b.left));
    b.left -= n;
    this.stepBudget.set(teamId, b);
    if (n > 0) this.advance(teamId, n, true);
    return true;
  }

  private advance(teamId: string, n: number, quiet = false): void {
    const ev = this.ev;
    const goal = ev.goal ?? 1;
    const cur = ev.progress?.[teamId] ?? 0;
    if (cur >= goal) return;
    const next = Math.min(goal, cur + n);
    ev.progress![teamId] = next;
    if (next >= goal) {
      ev.doneMs![teamId] = Math.round(this.t);
      this.hooks.sound('lap-bonus');
      if (this.finishIf((id) => (ev.progress?.[id] ?? 0) >= goal || !!ev.memoryOut?.[id])) return;
      this.hooks.emit();
    } else if (quiet) {
      this.hooks.emitSoon();
    } else {
      this.hooks.sound('correct');
      this.hooks.emit();
    }
  }

  // ---- 결과 ----

  /** 순위를 매기고 점수를 줍니다(초성 제외). ev의 숨은 값도 공개합니다. */
  score(): Ranking[] {
    const { ev, room } = this;
    const mult = this.hooks.multiplier();
    const nameOf = (id?: string) => room.teams.find((t) => t.id === id)?.name ?? '';
    const best = (r: Ranking[]) => r.filter((x) => x.delta > 0 && x.detail.startsWith('1위')).map((x) => nameOf(x.teamId)).join(', ');
    const give = (id: string, pts: number, won: boolean) => {
      const t = room.teams.find((x) => x.id === id);
      if (!t) return;
      t.score = Math.max(0, t.score + pts);
      if (won) t.stats.minigameWins += 1;
    };

    switch (ev.gameKind) {
      case 'tap_relay':
      case 'red_light':
      case 'quick_math':
      case 'color_word':
      case 'odd_one':
      case 'memory': {
        const goal = ev.goal ?? 1;
        const unit = ev.gameKind === 'tap_relay' || ev.gameKind === 'red_light' ? '걸음' : ev.gameKind === 'memory' ? '칸 기억' : '문제';
        const r = awardRanking(
          room,
          mult,
          room.teams.map((t) => {
            const n = ev.progress?.[t.id] ?? 0;
            const ms = ev.doneMs?.[t.id];
            if (n <= 0) return { teamId: t.id, score: null, detail: '기록 없음' };
            return {
              teamId: t.id,
              score: n * 1e6 - (ms ?? 0),
              detail: n >= goal && ms !== undefined ? `완주 ${(ms / 1000).toFixed(1)}초` : `${n}${unit}`,
            };
          })
        );
        const title = {
          tap_relay: '달리기 우승은',
          red_light: '무궁화 꽃 우승은',
          quick_math: '계산왕은',
          color_word: '색깔 박사는',
          odd_one: '매의 눈은',
          memory: '기억력 왕은',
        }[ev.gameKind];
        const win = best(r);
        ev.resultMessage = win ? `${title} ${win}!` : '기록을 세운 모둠이 없어요!';
        return r;
      }

      case 'nunchi': {
        const gems = ev.gems ?? [];
        const count = new Map<number, number>();
        Object.values(ev.nunchiChoices).forEach((c) => count.set(c, (count.get(c) ?? 0) + 1));
        let winners = 0;
        const r = room.teams.map((t): Ranking => {
          const c = ev.nunchiChoices[t.id];
          if (!c) return { teamId: t.id, delta: 0, detail: '고르지 않음' };
          if ((count.get(c) ?? 0) > 1) return { teamId: t.id, delta: 0, detail: `${gems[c - 1]}점 보석에서 충돌!` };
          winners += 1;
          const delta = (gems[c - 1] ?? 0) * mult;
          give(t.id, delta, true);
          return { teamId: t.id, delta, detail: `${gems[c - 1]}점 보석 단독 획득` };
        });
        ev.resultMessage = winners > 0 ? `혼자 고른 ${winners}개 모둠이 보석을 가져갑니다!` : '앗, 모두 부딪혀서 아무도 못 가져가요!';
        return r.sort((a, b) => b.delta - a.delta);
      }

      case 'timing': {
        const target = (ev.timingTarget ?? 7) * 1000;
        const r = awardRanking(
          room,
          mult,
          room.teams.map((t) => {
            const ms = ev.timingPresses?.[t.id];
            if (ms === undefined) return { teamId: t.id, score: null, detail: '멈추지 못함' };
            const diff = (ms - target) / 1000;
            return {
              teamId: t.id,
              // 0.01초까지만 비교해 같은 기록은 공동 순위
              score: -Math.round(Math.abs(diff) * 100),
              detail: `${(ms / 1000).toFixed(2)}초 (${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(2)})`,
            };
          })
        );
        const win = best(r);
        ev.resultMessage = win ? `목표 ${ev.timingTarget}초에 가장 가까운 모둠은 ${win}!` : '멈춘 모둠이 없어요!';
        return r;
      }

      case 'number_guess': {
        ev.secretNumber = this.secret;
        const r = awardRanking(
          room,
          mult,
          room.teams.map((t) => {
            const list = ev.guesses?.[t.id] ?? [];
            if (list.length === 0) return { teamId: t.id, score: null, detail: '추측 안 함' };
            const near = list.reduce((m, g) => (Math.abs(g.n - this.secret) < Math.abs(m.n - this.secret) ? g : m));
            const diff = Math.abs(near.n - this.secret);
            return { teamId: t.id, score: -diff, detail: diff === 0 ? `${near.n} 명중!` : `가장 가까운 수 ${near.n} (차이 ${diff})` };
          })
        );
        const win = best(r);
        ev.resultMessage = win ? `비밀 숫자는 ${this.secret}! 우승 ${win}!` : `비밀 숫자는 ${this.secret}이었어요!`;
        return r;
      }

      case 'balance': {
        const votes = ev.balanceVotes ?? {};
        const side = (s: 'a' | 'b') => Object.keys(votes).filter((id) => votes[id] === s);
        const [a, b] = [side('a'), side('b')];
        const label = (s: 'a' | 'b') => (s === 'a' ? ev.balance?.a : ev.balance?.b) ?? '';
        let win: string[] = [];
        let pts = 0;
        if (a.length + b.length === 0) {
          ev.resultMessage = '아무도 고르지 않았어요!';
        } else if (a.length === b.length) {
          win = [...a, ...b];
          pts = 60 * mult;
          ev.resultMessage = `정확히 반반! 고른 모둠 모두 +${pts}점`;
        } else {
          const s = a.length > b.length ? 'a' : 'b';
          win = s === 'a' ? a : b;
          // 모두 한마음이면 보너스
          const all = a.length === 0 || b.length === 0;
          pts = (all && win.length > 1 ? 200 : 150) * mult;
          ev.resultMessage = `${all && win.length > 1 ? '완벽한 텔레파시! ' : ''}${label(s)} 쪽이 ${Math.max(a.length, b.length)} : ${Math.min(a.length, b.length)}! +${pts}점`;
        }
        win.forEach((id) => give(id, pts, true));
        return room.teams
          .map((t): Ranking => ({
            teamId: t.id,
            delta: win.includes(t.id) ? pts : 0,
            detail: votes[t.id] ? label(votes[t.id]) : '선택 안 함',
          }))
          .sort((x, y) => y.delta - x.delta);
      }

      case 'lucky_box': {
        ev.boxValues = this.boxValues;
        const top = Math.max(...this.boxValues);
        ev.resultMessage = '행운의 상자 공개!';
        return room.teams
          .map((t): Ranking => {
            const box = ev.boxPicks?.[t.id];
            if (box === undefined) return { teamId: t.id, delta: 0, detail: '상자를 고르지 않음' };
            const v = this.boxValues[box] ?? 0;
            give(t.id, v * mult, v === top);
            return { teamId: t.id, delta: v * mult, detail: `${box + 1}번 상자 ${v > 0 ? '당첨' : v === 0 ? '꽝' : '폭탄'}` };
          })
          .sort((x, y) => y.delta - x.delta);
      }

      case 'cave': {
        const bank = (ev.caveBank = ev.caveBank ?? {});
        // 선생님이 중간에 끝내면 동굴 안 모둠도 지금까지의 보물을 챙깁니다.
        (ev.caveIn ?? []).forEach((id) => (bank[id] = bank[id] ?? ev.cavePot ?? 0));
        const top = Math.max(0, ...Object.values(bank));
        const r = room.teams
          .map((t): Ranking => {
            const v = (bank[t.id] ?? 0) * mult;
            if (v > 0) give(t.id, v, bank[t.id] === top);
            return { teamId: t.id, delta: v, detail: v > 0 ? '보물을 안고 탈출' : '함정에 빠짐' };
          })
          .sort((x, y) => y.delta - x.delta);
        ev.resultMessage = top > 0 ? `최고의 탐험가는 ${r.filter((x) => x.delta === top * mult).map((x) => nameOf(x.teamId)).join(', ')}!` : '욕심이 과했어요! 모두 빈손입니다.';
        return r;
      }

      case 'ox_quiz': {
        const r = awardRanking(
          room,
          mult,
          room.teams.map((t) => {
            const n = ev.oxScores?.[t.id] ?? 0;
            return n === 0 ? { teamId: t.id, score: null, detail: '0문제' } : { teamId: t.id, score: n, detail: `${n}/${ev.oxHistory?.length ?? OX_COUNT}문제 정답` };
          })
        );
        const win = best(r);
        ev.resultMessage = win ? `OX 왕은 ${win}!` : '이번 OX는 너무 어려웠어요!';
        return r;
      }

      default:
        return [];
    }
  }
}

/** 순위대로 점수를 나눠 줍니다(동점은 같은 순위·같은 점수). score가 클수록 잘한 것, null이면 참여 안 함 */
export function awardRanking(
  room: RoomState,
  mult: number,
  entries: { teamId: string; score: number | null; detail: string }[],
  prizes: number[] = [250, 170, 110, 70]
): Ranking[] {
  const played = entries.filter((e) => e.score !== null).sort((a, b) => (b.score as number) - (a.score as number));
  const out: Ranking[] = [];
  let rank = 0;
  played.forEach((e, i) => {
    if (i > 0 && e.score !== played[i - 1].score) rank = i;
    const delta = (prizes[rank] ?? 40) * mult;
    const team = room.teams.find((t) => t.id === e.teamId);
    if (team) {
      team.score += delta;
      if (rank === 0) team.stats.minigameWins += 1;
    }
    out.push({ teamId: e.teamId, delta, detail: `${rank + 1}위 · ${e.detail}` });
  });
  entries.filter((e) => e.score === null).forEach((e) => out.push({ teamId: e.teamId, delta: 0, detail: e.detail }));
  return out;
}
