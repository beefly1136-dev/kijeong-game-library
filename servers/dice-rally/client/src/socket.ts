import { io } from 'socket.io-client';
import { P2P } from './net/mode';
import { createP2PSocket } from './net/p2p';
import type { SocketLike } from './net/emitter';
import { parseRoute } from './routes';

export const socket: SocketLike = P2P
  ? createP2PSocket(parseRoute())
  : io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 3000,
      timeout: 15000,
      transports: ['polling', 'websocket'],
    });
