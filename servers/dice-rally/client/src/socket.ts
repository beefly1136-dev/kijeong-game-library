import { io, Socket } from 'socket.io-client';

export const socket: Socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 800,
  reconnectionDelayMax: 3000,
  timeout: 15000,
  transports: ['polling', 'websocket'],
});
