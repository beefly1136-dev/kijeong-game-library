/*
 * GitHub Pages(정적 사이트)용 연결 방식
 * - 선생님 화면(?view=teacher) 브라우저가 게임 서버 역할을 합니다(게임 규칙은 Node 서버와 같은 코드).
 * - TV 무대·학생 폰은 PeerJS(WebRTC)로 선생님 화면에 직접 연결합니다. 별도 서버·계정이 필요 없습니다.
 * - 선생님 화면을 새로고침해도 방 코드와 진행 상황이 브라우저에 저장되어 이어집니다.
 */
import Peer, { DataConnection, PeerOptions } from 'peerjs';
import { GameManager, Broadcaster, setClock } from '../../../server/src/gameManager';
import { createWorkerClock } from './workerClock';
import { attachGameHandlers, GameSocket } from '../../../server/src/handlers';
import { DEFAULT_OFFLINE_MISSIONS, DEFAULT_QUIZZES } from '../../../server/src/boardData';
import type { CustomContent, RoomState } from '../../../server/src/types';
import { Emitter, SocketLike } from './emitter';

export const PEER_PREFIX = 'kjgl-dicerally-';
const STORE_ROOM = 'dice-rally-p2p-room';
const STORE_CONTENT = 'dice-rally-p2p-content';

type Fn = (...args: any[]) => void;
type Msg =
  | { t: 'emit'; ev: string; data?: unknown; ack?: number }
  | { t: 'ev'; ev: string; data?: unknown }
  | { t: 'ack'; id: number; res: unknown }
  | { t: 'ping' }
  | { t: 'pong' };

export interface HostStatus {
  state: 'starting' | 'online' | 'retrying';
  message: string;
}

function peerOpts(): PeerOptions {
  // 시험용: ?peerhost=host:port 로 직접 띄운 PeerJS 서버를 사용
  const custom = new URLSearchParams(window.location.search).get('peerhost');
  if (custom) {
    const [h, port] = custom.split(':');
    return { host: h, port: Number(port) || 9000, path: '/', secure: false, debug: 0 };
  }
  return {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
      ],
    },
  };
}

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

function safeSend(conn: DataConnection | undefined, msg: Msg): void {
  if (!conn || !conn.open) return;
  try {
    void conn.send(msg);
  } catch {
    /* 연결이 막 끊긴 경우 무시 */
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
}

/** 게임 규칙 코드가 보는 '서버 쪽 소켓' */
class ServerSideSocket implements GameSocket {
  private handlers = new Map<string, Fn>();
  constructor(public id: string) {}
  on(ev: string, fn: Fn) {
    this.handlers.set(ev, fn);
    return this;
  }
  join() {
    return this;
  }
  dispatch(ev: string, data?: unknown, cb?: Fn): void {
    const h = this.handlers.get(ev);
    if (!h) return;
    try {
      h(data, cb);
    } catch (err) {
      console.error('[dice-rally]', ev, err);
    }
  }
}

/** 선생님 화면 자신이 쓰는 소켓(네트워크 없이 바로 처리) */
class LocalTeacherSocket extends Emitter implements SocketLike {
  connected = false;
  id = 'local-teacher';
  constructor(private host: P2PHost) {
    super();
  }
  emit(ev: string, data?: unknown, cb?: (res: any) => void) {
    this.host.handleLocal(ev, data, cb);
    return this;
  }
  deliver(ev: string, ...args: unknown[]): void {
    this.fire(ev, ...args);
  }
}

export class P2PHost {
  readonly gm: GameManager;
  readonly local: LocalTeacherSocket;
  readonly roomCode: string;
  status: HostStatus = { state: 'starting', message: '학생·TV 연결 준비 중...' };
  private localServer = new ServerSideSocket('local-teacher');
  private peer?: Peer;
  private conns = new Map<string, { conn: DataConnection; server: ServerSideSocket; lastSeen: number }>();

  /** 초성 게임용 표준국어대사전 2글자 낱말 목록을 불러옵니다(실패하면 잠시 뒤 다시 시도). */
  private loadDictionary(attempt = 0): void {
    fetch('data/words-2.txt')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((text) => {
        const words = new Set(text.split('\n').map((w) => w.trim()).filter(Boolean));
        this.gm.setWordChecker((w) => words.has(w));
      })
      .catch(() => {
        if (attempt < 5) setTimeout(() => this.loadDictionary(attempt + 1), 3000 * (attempt + 1));
      });
  }

  constructor() {
    const clock = createWorkerClock();
    if (clock) setClock(clock);
    const broadcaster: Broadcaster = { to: () => ({ emit: (ev: string, data: unknown) => this.broadcast(ev, data) }) };
    const content = readJson<CustomContent>(STORE_CONTENT);
    // 예전에 저장해 둔 미션 문구에서도 지운 말을 뺍니다.
    if (Array.isArray(content?.offlineMissions)) {
      content.offlineMissions.forEach((m) => {
        if (typeof m?.description === 'string') m.description = m.description.replace('보드게임 동아리를 함께한 ', '');
      });
    }
    this.gm = new GameManager(
      broadcaster,
      content && Array.isArray(content.quizzes) && Array.isArray(content.offlineMissions)
        ? content
        : { quizzes: [...DEFAULT_QUIZZES], offlineMissions: [...DEFAULT_OFFLINE_MISSIONS] }
    );
    this.loadDictionary();
    const saved = readJson<RoomState>(STORE_ROOM);
    let room: RoomState;
    try {
      room = saved && saved.roomCode && Array.isArray(saved.teams) ? this.gm.restoreRoom(saved) : this.gm.getOrCreateDefaultRoom();
    } catch {
      room = this.gm.getOrCreateDefaultRoom();
    }
    this.roomCode = room.roomCode;
    writeJson(STORE_ROOM, room);

    this.local = new LocalTeacherSocket(this);
    attachGameHandlers(this.localServer, this.gm);

    setTimeout(() => {
      this.local.connected = true;
      this.local.deliver('connect');
      this.openPeer();
    }, 0);
    setInterval(() => this.tick(), 5000);
  }

  // ---- 선생님 화면 전용 기능(퀴즈 편집기) ----
  getContent(): CustomContent {
    return clone(this.gm.getContent());
  }
  setContent(content: CustomContent): void {
    this.gm.setContent(clone(content));
    writeJson(STORE_CONTENT, content);
  }
  resetContent(): CustomContent {
    const defaults: CustomContent = { quizzes: [...DEFAULT_QUIZZES], offlineMissions: [...DEFAULT_OFFLINE_MISSIONS] };
    this.setContent(defaults);
    return clone(defaults);
  }
  /** 방을 처음부터 새로 만듭니다(새 방 코드). */
  resetRoom(): void {
    try {
      localStorage.removeItem(STORE_ROOM);
    } catch {}
    window.location.reload();
  }

  handleLocal(ev: string, data?: unknown, cb?: (res: any) => void): void {
    setTimeout(() => this.localServer.dispatch(ev, data, cb ? (res: unknown) => cb(clone(res)) : undefined), 0);
  }

  private setStatus(state: HostStatus['state'], message: string): void {
    this.status = { state, message };
    this.local.deliver('p2p:status', this.status);
  }

  private broadcast(ev: string, data: unknown): void {
    const copy = clone(data);
    if (ev === 'room:state') writeJson(STORE_ROOM, copy);
    this.local.deliver(ev, copy);
    for (const { conn } of this.conns.values()) safeSend(conn, { t: 'ev', ev, data: copy });
  }

  private openPeer(): void {
    const peer = new Peer(PEER_PREFIX + this.roomCode, peerOpts());
    this.peer = peer;
    let opened = false;
    const retry = (msg: string) => {
      try {
        peer.destroy();
      } catch {}
      this.setStatus('retrying', msg);
      setTimeout(() => {
        if (this.peer === peer) this.openPeer();
      }, 3000);
    };
    // 연결 서버가 답하지 않고 멈춰 있으면 다시 시도합니다.
    const openTimer = setTimeout(() => {
      if (!opened && this.peer === peer) retry('⏳ 연결 서버 응답이 늦어 다시 시도하는 중...');
    }, 10000);
    peer.on('open', () => {
      opened = true;
      clearTimeout(openTimer);
      this.setStatus('online', '🟢 학생 폰·TV 무대 연결 준비 완료!');
    });
    peer.on('connection', (conn) => this.accept(conn));
    peer.on('error', (e: { type?: string }) => {
      const t = e?.type ?? 'error';
      if (t === 'unavailable-id') {
        retry('⏳ 이 방 코드가 아직 사용 중이에요(다른 탭에 선생님 화면이 열려 있거나 방금 새로고침). 잠시 후 자동으로 다시 시도합니다...');
      } else if (!opened) {
        retry(`⏳ 연결 서버에 접속하는 중... (${t}) 인터넷 연결을 확인해 주세요.`);
      } else if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') {
        this.setStatus('retrying', '⏳ 연결 서버와 다시 연결하는 중... (이미 연결된 폰은 계속 진행됩니다)');
      }
    });
    peer.on('disconnected', () => {
      if (peer.destroyed || this.peer !== peer) return;
      this.setStatus('retrying', '⏳ 연결 서버와 다시 연결하는 중... (이미 연결된 폰은 계속 진행됩니다)');
      setTimeout(() => {
        if (!peer.destroyed && peer.disconnected) {
          try {
            peer.reconnect();
          } catch {}
        }
      }, 2000);
    });
  }

  private accept(conn: DataConnection): void {
    conn.on('open', () => {
      const id = conn.connectionId;
      const server = new ServerSideSocket(id);
      attachGameHandlers(server, this.gm);
      const entry = { conn, server, lastSeen: Date.now() };
      this.conns.set(id, entry);
      conn.on('data', (raw) => {
        entry.lastSeen = Date.now();
        const msg = raw as Msg;
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'emit' && typeof msg.ev === 'string') {
          const ackId = msg.ack;
          const cb = typeof ackId === 'number' ? (res: unknown) => safeSend(conn, { t: 'ack', id: ackId, res: clone(res) }) : undefined;
          server.dispatch(msg.ev, msg.data, cb);
        }
      });
      conn.on('close', () => this.drop(id));
      conn.on('error', () => this.drop(id));
    });
  }

  private drop(id: string): void {
    const entry = this.conns.get(id);
    if (!entry) return;
    this.conns.delete(id);
    entry.server.dispatch('disconnect');
    try {
      entry.conn.close();
    } catch {}
  }

  private tick(): void {
    const now = Date.now();
    for (const [id, entry] of this.conns) {
      if (now - entry.lastSeen > 20000) this.drop(id);
      else safeSend(entry.conn, { t: 'ping' });
    }
  }
}

/** TV 무대·학생 폰이 선생님 화면에 붙는 소켓(자동 재연결) */
class RemoteSocket extends Emitter implements SocketLike {
  connected = false;
  private peer?: Peer;
  private conn?: DataConnection;
  private ackSeq = 0;
  private acks = new Map<number, (res: any) => void>();
  private lastMsg = 0;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private peerCreatedAt = 0;

  constructor(private roomCode: string) {
    super();
    setTimeout(() => this.start(), 0);
    setInterval(() => this.watchdog(), 4000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.watchdog();
    });
  }

  private start(): void {
    const peer = this.peer;
    if (!peer || peer.destroyed) {
      const p = new Peer(peerOpts());
      this.peer = p;
      this.peerCreatedAt = Date.now();
      p.on('open', () => this.connect());
      p.on('error', (e: { type?: string }) => {
        if (this.peer !== p) return;
        const t = e?.type ?? 'error';
        if (t === 'peer-unavailable') {
          this.fail(`선생님 화면(방 코드 ${this.roomCode})을 찾는 중이에요. 선생님 화면이 켜져 있는지 확인해 주세요.`);
        } else if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') {
          if (!p.open) {
            try {
              p.destroy();
            } catch {}
          }
          this.fail('연결 서버에 접속하는 중이에요. 인터넷 연결을 확인해 주세요.');
        } else if (t === 'browser-incompatible') {
          this.fail('이 브라우저는 실시간 연결을 지원하지 않아요. 크롬·사파리·삼성 인터넷 최신 버전을 사용해 주세요.');
        }
      });
      p.on('disconnected', () => {
        setTimeout(() => {
          if (!p.destroyed && p.disconnected) {
            try {
              p.reconnect();
            } catch {}
          }
        }, 2000);
      });
      return;
    }
    if (peer.open) this.connect();
    else if (peer.disconnected) {
      try {
        peer.reconnect();
      } catch {}
    }
  }

  private connect(): void {
    if (!this.peer || this.peer.destroyed) return;
    if (this.conn) {
      try {
        this.conn.close();
      } catch {}
    }
    const conn = this.peer.connect(PEER_PREFIX + this.roomCode, { reliable: true, serialization: 'json' });
    this.conn = conn;
    const openTimer = setTimeout(() => {
      if (this.conn === conn && !conn.open) this.fail('선생님 화면과 연결이 늦어지고 있어요. 다시 시도합니다...');
    }, 12000);
    conn.on('open', () => {
      clearTimeout(openTimer);
      if (this.conn !== conn) return;
      this.connected = true;
      this.lastMsg = Date.now();
      this.fire('connect');
    });
    conn.on('data', (raw) => {
      if (this.conn !== conn) return;
      this.lastMsg = Date.now();
      const msg = raw as Msg;
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'ev') this.fire(msg.ev, msg.data);
      else if (msg.t === 'ack') {
        const cb = this.acks.get(msg.id);
        this.acks.delete(msg.id);
        cb?.(msg.res);
      } else if (msg.t === 'ping') safeSend(conn, { t: 'pong' });
    });
    conn.on('close', () => {
      if (this.conn === conn) this.fail('선생님 화면과 연결이 끊겼어요. 다시 연결하는 중...');
    });
    conn.on('error', () => {
      if (this.conn === conn) this.fail('선생님 화면과 연결이 끊겼어요. 다시 연결하는 중...');
    });
  }

  private fail(message: string): void {
    const old = this.conn;
    this.conn = undefined;
    try {
      old?.close();
    } catch {}
    this.acks.clear();
    if (this.connected) {
      this.connected = false;
      this.fire('disconnect');
    }
    this.fire('connect_error', new Error(message));
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.start(), 2500);
  }

  private watchdog(): void {
    if (this.connected && Date.now() - this.lastMsg > 15000) this.fail('응답이 없어 다시 연결하는 중...');
    // 연결 서버가 답하지 않고 멈춰 있으면 새로 만듭니다.
    const p = this.peer;
    if (p && !p.destroyed && !p.open && !p.disconnected && Date.now() - this.peerCreatedAt > 10000) {
      try {
        p.destroy();
      } catch {}
      this.fail('연결 서버 응답이 늦어 다시 시도하는 중...');
    }
  }

  emit(ev: string, data?: unknown, cb?: (res: any) => void) {
    const conn = this.conn;
    if (!conn || !conn.open) return this;
    const msg: Msg = { t: 'emit', ev, data };
    if (cb) {
      const id = ++this.ackSeq;
      this.acks.set(id, cb);
      msg.ack = id;
    }
    safeSend(conn, msg);
    return this;
  }
}

/** 방 코드가 없을 때(첫 화면)는 아무 데도 연결하지 않습니다. */
class IdleSocket extends Emitter implements SocketLike {
  connected = false;
  emit() {
    return this;
  }
}

let host: P2PHost | null = null;
export const getHost = (): P2PHost | null => host;

export function createP2PSocket(route: { mode: string; roomCode?: string }): SocketLike {
  if (route.mode === 'teacher') {
    host = new P2PHost();
    return host.local;
  }
  if ((route.mode === 'stage' || route.mode === 'play') && route.roomCode) return new RemoteSocket(route.roomCode);
  return new IdleSocket();
}
