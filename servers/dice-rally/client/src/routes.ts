import { P2P } from './net/mode';

export type View = 'launcher' | 'teacher' | 'stage' | 'play';

/** 현재 화면 종류와 방 코드를 읽습니다. 서버 버전은 /play/ABCD, 정적 버전은 ?view=play&room=ABCD */
export function parseRoute(): { mode: View; roomCode?: string } {
  if (P2P) {
    const q = new URLSearchParams(window.location.search);
    const view = (q.get('view') || '').toLowerCase();
    const roomCode = (q.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || undefined;
    if (view === 'play' || view === 'stage' || view === 'teacher') return { mode: view, roomCode };
    return { mode: 'launcher', roomCode };
  }
  const path = window.location.pathname;
  const playMatch = path.match(/^\/play(?:\/([A-Za-z0-9]+))?/i);
  if (playMatch) return { mode: 'play', roomCode: playMatch[1] };
  if (/^\/stage/i.test(path)) return { mode: 'stage' };
  if (/^\/(teacher|gm)/i.test(path)) return { mode: 'teacher' };
  return { mode: 'launcher' };
}

/** 화면 주소 만들기. baseUrl은 서버 버전에서만 쓰입니다(외부 터널/직접 입력 주소). */
export function viewUrl(view: Exclude<View, 'launcher'>, roomCode?: string, baseUrl?: string): string {
  if (P2P) {
    const page = `${window.location.origin}${window.location.pathname}`;
    const peerhost = new URLSearchParams(window.location.search).get('peerhost');
    return `${page}?view=${view}${roomCode ? `&room=${roomCode}` : ''}${peerhost ? `&peerhost=${encodeURIComponent(peerhost)}` : ''}`;
  }
  const base = (baseUrl || window.location.origin).replace(/\/$/, '');
  return view === 'play' && roomCode ? `${base}/play/${roomCode}` : `${base}/${view}`;
}
