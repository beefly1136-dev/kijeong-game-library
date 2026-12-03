import type { CustomContent, NetworkInfo, RoomState } from './types';
import { P2P } from './net/mode';
import { getHost } from './net/p2p';

const P2P_NETWORK: NetworkInfo = {
  lanIp: '',
  port: 0,
  suggestedBaseUrl: '',
  tunnelUrl: null,
  tunnelStatus: 'connected',
  tunnelError: '',
};

export async function fetchNetworkInfo(): Promise<NetworkInfo> {
  if (P2P) return P2P_NETWORK;
  return (await fetch('/api/network-info')).json();
}

/** 첫 화면을 빨리 띄우기 위한 HTTP 조회(정적 버전은 실시간 연결로만 받습니다) */
export async function fetchRoom(code?: string): Promise<RoomState | null> {
  if (P2P) return null;
  const res = await (await fetch(`/api/room${code ? `?code=${encodeURIComponent(code)}` : ''}`)).json();
  return res?.ok && res.room ? res.room : null;
}

export async function fetchContent(): Promise<CustomContent> {
  const host = getHost();
  if (P2P) return host ? host.getContent() : { quizzes: [], offlineMissions: [] };
  return (await fetch('/api/content')).json();
}

export async function saveContent(content: CustomContent): Promise<void> {
  if (P2P) {
    getHost()?.setContent(content);
    return;
  }
  await fetch('/api/content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(content),
  });
}

export async function resetContent(): Promise<CustomContent> {
  if (P2P) return getHost()?.resetContent() ?? { quizzes: [], offlineMissions: [] };
  return (await fetch('/api/content/reset', { method: 'POST' })).json();
}

export async function restartTunnel(): Promise<void> {
  if (P2P) return;
  await fetch('/api/tunnel/restart', { method: 'POST' });
}
