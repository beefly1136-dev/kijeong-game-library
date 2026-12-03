import React, { useEffect, useState } from 'react';
import { Tv, ShieldCheck, Smartphone, Globe, Copy, Check } from 'lucide-react';
import { NetworkInfo, RoomState } from './types';
import { socket } from './socket';
import { soundEngine } from './soundEngine';
import { LobbyView } from './components/LobbyView';
import { BoardView } from './components/BoardView';
import { AwardsView } from './components/AwardsView';
import { TeamController } from './components/TeamController';
import { TeacherDashboard } from './components/TeacherDashboard';
import { QuizEditorModal } from './components/QuizEditorModal';

function parseRoute(): { mode: 'launcher' | 'teacher' | 'stage' | 'play'; roomCode?: string } {
  const path = window.location.pathname;
  const playMatch = path.match(/^\/play(?:\/([A-Za-z0-9]+))?/i);
  if (playMatch) return { mode: 'play', roomCode: playMatch[1] };
  if (/^\/stage/i.test(path)) return { mode: 'stage' };
  if (/^\/(teacher|gm)/i.test(path)) return { mode: 'teacher' };
  return { mode: 'launcher' };
}

export const App: React.FC = () => {
  const route = parseRoute();

  if (route.mode === 'play') {
    return <TeamController initialRoomCode={route.roomCode} />;
  }
  if (route.mode === 'stage') {
    return <StageApp />;
  }
  if (route.mode === 'teacher') {
    return <TeacherApp />;
  }
  return <RoleLauncher />;
};

/** Shared hook connecting reliably via HTTP + Socket.IO (auto-rejoin on connect/reconnect!) */
function useActiveRoom() {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null);
  const [connError, setConnError] = useState('');

  useEffect(() => {
    // 1) Immediately load room & network info via plain HTTP (works instantly on remote PCs!)
    fetch('/api/network-info')
      .then((r) => r.json())
      .then((info) => setNetworkInfo(info))
      .catch(() => {});

    fetch('/api/room')
      .then((r) => r.json())
      .then((res) => {
        if (res?.ok && res.room) setRoom(res.room);
      })
      .catch(() => {});

    // 2) Subscribe on EVERY socket connect/reconnect
    const joinDefault = () => {
      socket.emit('room:get_default', {}, (res: { ok: boolean; room?: RoomState }) => {
        if (res?.ok && res.room) {
          setConnError('');
          setRoom(res.room);
        }
      });
    };

    if (socket.connected) joinDefault();
    socket.on('connect', joinDefault);

    const onState = (next: RoomState) => setRoom(next);
    const onNet = (info: NetworkInfo) => setNetworkInfo(info);
    const onErr = () => setConnError('서버와 실시간 연결 재시도 중...');

    socket.on('room:state', onState);
    socket.on('network:update', onNet);
    socket.on('connect_error', onErr);

    return () => {
      socket.off('connect', joinDefault);
      socket.off('room:state', onState);
      socket.off('network:update', onNet);
      socket.off('connect_error', onErr);
    };
  }, []);

  return { room, networkInfo, connError };
}

/** Landing Launcher: Lets teacher open Teacher & Stage tabs here OR copy URLs for another PC! */
const RoleLauncher: React.FC = () => {
  const { networkInfo } = useActiveRoom();
  const [copiedKey, setCopiedKey] = useState('');

  const externalBase = (networkInfo?.tunnelUrl || window.location.origin).replace(/\/$/, '');
  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-5 text-center">
        <div className="relative rounded-3xl overflow-hidden border-4 border-amber-400/70 shadow-2xl h-48 md:h-56">
          <img src="/images/lobby-hero.jpg" alt="주사위 랠리" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-5 px-4">
            <h1 className="font-display text-5xl md:text-6xl text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
              🎲 주사위 랠리 <span className="text-amber-300">Dice Rally</span>
            </h1>
            <p className="text-sm md:text-lg text-amber-100 mt-1">
              교사 조작용 탭과 학생 무대용(TV) 탭을 각각 열어 진행하세요!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <a
            href="/teacher"
            className="btn-toy bg-gradient-to-b from-violet-600 to-indigo-800 hover:from-violet-500 hover:to-indigo-700 border-4 border-violet-300/70 rounded-3xl p-6 flex flex-col items-center gap-2.5 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-10 h-10 text-amber-300" />
            </div>
            <div className="font-display text-3xl text-white">🧑‍🏫 교사 조작용 화면</div>
            <p className="text-xs md:text-sm text-violet-100 leading-relaxed font-sans">
              모둠 관리·미참여 삭제, 게임 시작, 비밀 가위바위보, 퀴즈 정답 확인·인정, 점수 보정
            </p>
            <span className="mt-1 bg-amber-400 text-slate-950 font-display text-lg px-6 py-2 rounded-full">
              교사 탭으로 들어가기 →
            </span>
          </a>

          <a
            href="/stage"
            target="_blank"
            rel="noreferrer"
            className="btn-toy bg-gradient-to-b from-amber-400 to-orange-600 hover:from-amber-300 hover:to-orange-500 border-4 border-yellow-200 rounded-3xl p-6 flex flex-col items-center gap-2.5 text-center text-slate-950"
          >
            <div className="w-16 h-16 rounded-2xl bg-slate-950/15 flex items-center justify-center">
              <Tv className="w-10 h-10 text-slate-950" />
            </div>
            <div className="font-display text-3xl">📺 학생 무대용 화면 (TV)</div>
            <p className="text-xs md:text-sm text-slate-900 font-bold leading-relaxed font-sans">
              교실 TV 전체화면용 순수 무대! QR 입장, 대형 보드판, 3D 주사위, 사운드·BGM, 시상식
            </p>
            <span className="mt-1 bg-slate-950 text-amber-300 font-display text-lg px-6 py-2 rounded-full">
              새 탭으로 TV 무대 열기 ↗
            </span>
          </a>
        </div>

        {/* External URLs Box for accessing from ANOTHER Computer / Tablet / Phone! */}
        <div className="bg-white/10 backdrop-blur border border-emerald-400/40 rounded-3xl p-4 text-left space-y-2.5">
          <div className="flex items-center gap-2 font-display text-lg text-emerald-300">
            <Globe className="w-5 h-5" />
            <span>다른 컴퓨터 · 태블릿 · 스마트폰에서 접속할 때 사용하는 외부 주소</span>
          </div>
          <p className="text-xs text-slate-300">
            다른 컴퓨터에서는 <code className="text-rose-300">localhost:3001</code>이나 사설 IP가 아니라 아래{' '}
            <strong className="text-amber-300">외부 HTTPS 주소</strong>를 입력해야 방화벽 막힘 없이 바로 접속됩니다!
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
            {[
              ['teacher', '🧑‍🏫 다른 PC 교사용', `${externalBase}/teacher`],
              ['stage', '📺 다른 PC 무대용', `${externalBase}/stage`],
              ['play', '📱 학생 폰 입장', `${externalBase}/play`],
            ].map(([key, label, url]) => (
              <div key={key} className="bg-slate-950/70 border border-white/15 rounded-2xl p-2.5 flex flex-col gap-1">
                <div className="font-bold text-amber-200">{label}</div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] text-slate-200 truncate">{url}</span>
                  <button
                    onClick={() => copyText(key, url)}
                    className="shrink-0 bg-white/15 hover:bg-white/25 px-2 py-1 rounded-lg flex items-center gap-1"
                  >
                    {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <a
            href="/play"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-amber-300 bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/15"
          >
            <Smartphone className="w-4 h-4" />
            <span>이 PC에서 학생 대표폰 화면 미리보기 (/play)</span>
          </a>
        </div>
      </div>
    </div>
  );
};

/** Dedicated Teacher Control Tab (/teacher) */
const TeacherApp: React.FC = () => {
  const { room, networkInfo, connError } = useActiveRoom();
  const [showQuizEditor, setShowQuizEditor] = useState(false);

  if (!room) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="text-5xl animate-bounce">🧑‍🏫</div>
        <div className="font-display text-3xl text-amber-300">교사 패널 불러오는 중...</div>
        {connError && <div className="text-sm text-rose-300">{connError}</div>}
      </div>
    );
  }

  return (
    <>
      <TeacherDashboard
        room={room}
        networkInfo={networkInfo}
        onOpenQuizEditor={() => setShowQuizEditor(true)}
      />
      <QuizEditorModal open={showQuizEditor} onClose={() => setShowQuizEditor(false)} />
    </>
  );
};

/** Dedicated Student Stage TV Tab (/stage) */
const StageApp: React.FC = () => {
  const { room, networkInfo, connError } = useActiveRoom();
  const [floatingEmojis, setFloatingEmojis] = useState<
    { id: string; emoji: string; teamName: string; teamColor: string; left: number }[]
  >([]);

  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    const onSoundCue = ({ sound }: { sound: string }) => {
      soundEngine.play(sound);
    };
    const onEmoji = (payload: { id: string; emoji: string; teamName: string; teamColor: string }) => {
      const left = 12 + Math.random() * 72;
      setFloatingEmojis((prev) => [...prev.slice(-18), { ...payload, left }]);
      setTimeout(() => {
        setFloatingEmojis((prev) => prev.filter((x) => x.id !== payload.id));
      }, 3000);
    };
    socket.on('sound:cue', onSoundCue);
    socket.on('emoji:broadcast', onEmoji);
    return () => {
      socket.off('sound:cue', onSoundCue);
      socket.off('emoji:broadcast', onEmoji);
    };
  }, []);

  useEffect(() => {
    if (!room) return;
    if (room.status === 'playing') {
      soundEngine.setBgm(room.feverTime ? 'fever' : 'normal');
    } else {
      soundEngine.setBgm('none');
    }
  }, [room?.status, room?.feverTime]);

  if (!room) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="text-6xl animate-bounce">🎲</div>
        <div className="font-display text-3xl text-amber-300">학생 무대 화면 준비 중...</div>
        {connError && <div className="text-sm text-rose-300">{connError}</div>}
      </div>
    );
  }

  return (
    <>
      {room.status === 'lobby' && <LobbyView room={room} networkInfo={networkInfo} />}
      {room.status === 'playing' && (
        <BoardView room={room} networkInfo={networkInfo} floatingEmojis={floatingEmojis} />
      )}
      {room.status === 'finished' && <AwardsView room={room} />}
    </>
  );
};

export default App;
