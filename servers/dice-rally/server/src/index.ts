import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { DEFAULT_OFFLINE_MISSIONS, DEFAULT_QUIZZES } from './boardData.js';
import { GameManager } from './gameManager.js';
import { attachGameHandlers } from './handlers.js';
import { CustomContent } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const DATA_DIR = path.resolve(__dirname, '../data');
const CONTENT_FILE = path.join(DATA_DIR, 'custom-content.json');
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

// 클라우드(고정 주소)에서 실행 중이면 serveo/localhost.run 터널을 쓰지 않습니다.
// Render는 RENDER_EXTERNAL_URL을 자동으로 넣어 주고, 다른 곳에서는 PUBLIC_URL을 직접 지정하면 됩니다.
const FIXED_PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/$/, '');
const TUNNEL_DISABLED = Boolean(FIXED_PUBLIC_URL) || process.env.DISABLE_TUNNEL === '1';

function loadCustomContent(): CustomContent {
  try {
    if (fs.existsSync(CONTENT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf-8'));
      if (Array.isArray(parsed.quizzes) && Array.isArray(parsed.offlineMissions)) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return {
    quizzes: [...DEFAULT_QUIZZES],
    offlineMissions: [...DEFAULT_OFFLINE_MISSIONS],
  };
}

function saveCustomContent(content: CustomContent): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2), 'utf-8');
}

function detectLanIp(): string {
  const nets = os.networkInterfaces();
  const candidates: { name: string; address: string; priority: number }[] = [];
  for (const [name, list] of Object.entries(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        const lower = name.toLowerCase();
        let priority = 5;
        if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan')) priority = 1;
        else if (lower.includes('ethernet') || lower.includes('이더넷')) priority = 2;
        else if (lower.includes('vethernet') || lower.includes('virtual') || lower.includes('wsl') || lower.includes('docker')) priority = 9;
        candidates.push({ name, address: net.address, priority });
      }
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0]?.address ?? 'localhost';
}

const app = express();
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingInterval: 20000,
  pingTimeout: 25000,
});

const gameManager = new GameManager(io, loadCustomContent());
gameManager.getOrCreateDefaultRoom();

// 초성 게임용 표준국어대사전 2글자 낱말 목록
for (const file of [path.join(CLIENT_DIST, 'data/words-2.txt'), path.resolve(__dirname, '../../client/public/data/words-2.txt')]) {
  if (!fs.existsSync(file)) continue;
  const words = new Set(fs.readFileSync(file, 'utf-8').split('\n').map((w) => w.trim()).filter(Boolean));
  gameManager.setWordChecker((w) => words.has(w));
  console.log(`[dict] ${words.size}개 낱말 사전 불러옴`);
  break;
}

// ---- SELF-HEALING PUBLIC HTTPS TUNNEL (serveo.net primary, localhost.run fallback) ----

let tunnelProc: ChildProcess | null = null;
let tunnelUrl: string | null = FIXED_PUBLIC_URL || null;
let tunnelStatus: 'idle' | 'starting' | 'connected' | 'error' = FIXED_PUBLIC_URL ? 'connected' : 'idle';
let tunnelError = '';
let healthFails = 0;

function getNetworkInfo() {
  const lanIp = detectLanIp();
  return {
    lanIp,
    port: PORT,
    suggestedBaseUrl: tunnelUrl || `http://${lanIp}:${PORT}`,
    tunnelUrl,
    tunnelStatus,
    tunnelError,
  };
}

function broadcastNetworkInfo() {
  io.emit('network:update', getNetworkInfo());
}

function startPublicTunnel(provider: 'serveo' | 'lhr' = 'serveo') {
  if (TUNNEL_DISABLED) return;
  if (tunnelProc) {
    try {
      tunnelProc.kill();
    } catch {}
    tunnelProc = null;
  }
  tunnelUrl = null;
  tunnelStatus = 'starting';
  tunnelError = '';
  healthFails = 0;
  broadcastNetworkInfo();

  const sshArgs =
    provider === 'serveo'
      ? [
          '-T',
          '-o',
          'StrictHostKeyChecking=no',
          '-o',
          'ServerAliveInterval=20',
          '-o',
          'ServerAliveCountMax=3',
          '-o',
          'ConnectTimeout=10',
          '-R',
          `80:127.0.0.1:${PORT}`,
          'serveo.net',
        ]
      : [
          '-T',
          '-o',
          'StrictHostKeyChecking=no',
          '-o',
          'ServerAliveInterval=20',
          '-o',
          'ServerAliveCountMax=3',
          '-o',
          'ConnectTimeout=10',
          '-R',
          `80:127.0.0.1:${PORT}`,
          'nokey@localhost.run',
          '--',
          '--output',
          'json',
        ];

  try {
    const proc = spawn('ssh', sshArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
    tunnelProc = proc;

    let gotUrl = false;
    const fallbackTimer = setTimeout(() => {
      if (!gotUrl && tunnelProc === proc) {
        if (provider === 'serveo') {
          console.log('⚠️ serveo.net slow, trying localhost.run fallback...');
          startPublicTunnel('lhr');
        } else {
          tunnelStatus = 'error';
          tunnelError = '외부 터널 응답이 지연되고 있습니다. [외부 터널 재연결]을 눌러주세요.';
          broadcastNetworkInfo();
        }
      }
    }, 12000);

    let buf = '';
    const onChunk = (chunk: Buffer) => {
      buf += chunk.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let found: string | null = null;
        if (provider === 'serveo') {
          const m = trimmed.match(/https:\/\/[a-z0-9.-]+\.(?:serveo\.net|serveousercontent\.com)/i);
          if (m) found = m[0];
        } else {
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed?.data?.address) found = `https://${parsed.data.address}`;
          } catch {
            const m = trimmed.match(/https:\/\/[a-z0-9.-]+\.lhr\.life/i);
            if (m) found = m[0];
          }
        }

        if (found && tunnelUrl !== found) {
          gotUrl = true;
          clearTimeout(fallbackTimer);
          tunnelUrl = found;
          tunnelStatus = 'connected';
          tunnelError = '';
          healthFails = 0;
          console.log(`🌐 Public QR Tunnel ready (${provider}): ${tunnelUrl}`);
          broadcastNetworkInfo();
        }
      }
    };

    proc.stdout?.on('data', onChunk);
    proc.stderr?.on('data', onChunk);

    proc.on('exit', () => {
      clearTimeout(fallbackTimer);
      if (tunnelProc === proc) {
        tunnelProc = null;
        if (gotUrl) {
          console.log('🔄 Tunnel dropped — auto-reconnecting...');
          setTimeout(() => startPublicTunnel('serveo'), 1500);
        } else if (provider === 'serveo') {
          startPublicTunnel('lhr');
        } else {
          tunnelStatus = 'error';
          tunnelError = '외부 터널 연결에 실패했습니다. [외부 터널 재연결]을 눌러주세요.';
          broadcastNetworkInfo();
        }
      }
    });

    proc.on('error', (err) => {
      clearTimeout(fallbackTimer);
      tunnelStatus = 'error';
      tunnelError = err.message;
      broadcastNetworkInfo();
    });
  } catch (err) {
    tunnelStatus = 'error';
    tunnelError = err instanceof Error ? err.message : 'Tunnel failed';
    broadcastNetworkInfo();
  }
}

// Health watchdog: verify public tunnel stays 200 OK every 30s; auto-heal on 502!
setInterval(async () => {
  if (TUNNEL_DISABLED || tunnelStatus !== 'connected' || !tunnelUrl) return;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(`${tunnelUrl}/api/health`, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok) {
      healthFails = 0;
    } else {
      healthFails += 1;
    }
  } catch {
    healthFails += 1;
  }
  if (healthFails >= 2) {
    console.log('🚨 Public tunnel health check failed twice — auto-restarting tunnel...');
    startPublicTunnel('serveo');
  }
}, 30000);

process.on('exit', () => {
  try {
    tunnelProc?.kill();
  } catch {}
});

// ---- REST API ----

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

app.get('/api/network-info', (_req, res) => {
  res.json(getNetworkInfo());
});

app.get('/api/room', (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : undefined;
  const room = gameManager.getRoom(code) ?? gameManager.getOrCreateDefaultRoom();
  res.json({ ok: true, room });
});

app.post('/api/tunnel/restart', (_req, res) => {
  startPublicTunnel('serveo');
  res.json({ ok: true, status: tunnelStatus });
});

app.get('/api/content', (_req, res) => {
  res.json(gameManager.getContent());
});

app.post('/api/content', (req, res) => {
  const body = req.body as CustomContent;
  if (!body || !Array.isArray(body.quizzes) || !Array.isArray(body.offlineMissions)) {
    res.status(400).json({ error: 'Invalid content format' });
    return;
  }
  saveCustomContent(body);
  gameManager.setContent(body);
  res.json({ ok: true });
});

app.post('/api/content/reset', (_req, res) => {
  const defaults: CustomContent = {
    quizzes: [...DEFAULT_QUIZZES],
    offlineMissions: [...DEFAULT_OFFLINE_MISSIONS],
  };
  saveCustomContent(defaults);
  gameManager.setContent(defaults);
  res.json(defaults);
});

// ---- SOCKET.IO EVENTS ----

io.on('connection', (socket) => {
  socket.emit('network:update', getNetworkInfo());
  attachGameHandlers(socket, gameManager);
});

if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '1h' }));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/play')) {
      console.log(`📲 Mobile client opened: ${req.path}`);
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  const lanIp = detectLanIp();
  console.log(`\n🎲 Dice Rally Server running!`);
  console.log(`   Teacher/Launcher: http://localhost:${PORT}`);
  console.log(`   Student Stage TV: http://localhost:${PORT}/stage`);
  console.log(`   LAN Mobile:       http://${lanIp}:${PORT}\n`);
  if (FIXED_PUBLIC_URL) {
    console.log(`🌐 고정 공개 주소 사용 (터널 없음): ${FIXED_PUBLIC_URL}`);
  } else if (!TUNNEL_DISABLED) {
    startPublicTunnel('serveo');
  }
});
