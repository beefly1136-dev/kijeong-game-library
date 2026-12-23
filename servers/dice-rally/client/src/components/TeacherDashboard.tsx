import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Tv,
  Plus,
  Trash2,
  UserX,
  Play,
  SkipForward,
  Flame,
  Pause,
  Trophy,
  RotateCcw,
  BookOpen,
  Globe,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Dices,
  Minus,
  Sparkles,
  Copy,
  Check,
  Send,
} from 'lucide-react';
import { NetworkInfo, RoomState, RpsChoice } from '../types';
import { socket } from '../socket';
import { restartTunnel } from '../api';
import { P2P } from '../net/mode';
import { getHost, HostStatus } from '../net/p2p';
import { viewUrl } from '../routes';
import { MINIGAME_INFO } from '../minigames';

interface TeacherDashboardProps {
  room: RoomState;
  networkInfo: NetworkInfo | null;
  onOpenQuizEditor: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  room,
  networkInfo,
  onOpenQuizEditor,
}) => {
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [customUrlDraft, setCustomUrlDraft] = useState(room.settings.customJoinBaseUrl || '');
  const [proxyTextAnswer, setProxyTextAnswer] = useState('');

  const effectiveBaseUrl = (
    room.settings.customJoinBaseUrl ||
    networkInfo?.suggestedBaseUrl ||
    window.location.origin
  ).replace(/\/$/, '');
  const joinUrl = viewUrl('play', room.roomCode, effectiveBaseUrl);
  const stageUrl = P2P ? viewUrl('stage', room.roomCode) : `${window.location.origin}/stage`;
  const [hostStatus, setHostStatus] = useState<HostStatus | null>(() => getHost()?.status ?? null);

  useEffect(() => {
    if (!P2P) return;
    const onStatus = (st: HostStatus) => setHostStatus(st);
    socket.on('p2p:status', onStatus);
    // 구독하기 전에 바뀐 상태를 놓치지 않도록 한 번 더 읽습니다.
    const now = getHost()?.status;
    if (now) setHostStatus({ ...now });
    return () => {
      socket.off('p2p:status', onStatus);
    };
  }, []);

  const connectedCount = room.teams.filter((t) => t.connected).length;
  const unconnectedCount = room.teams.length - connectedCount;
  const currentTeam = room.teams[room.currentTeamIndex];
  const ev = room.activeEvent;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleOpenStageTab = () => {
    window.open(stageUrl, 'dice-rally-stage');
  };

  const handleRemoveUnconnected = () => {
    socket.emit(
      'team:remove_unconnected',
      { roomCode: room.roomCode },
      (res: { ok: boolean; removedCount: number; error?: string }) => {
        if (!res?.ok) flashNotice(res?.error || '삭제할 수 없습니다.');
        else flashNotice(`🧹 미참여 모둠 ${res.removedCount}개를 삭제했습니다!`);
      }
    );
  };

  const handleRestartTunnel = async () => {
    flashNotice('🌐 외부 스마트폰 접속용 QR 터널을 다시 연결하고 있습니다...');
    await restartTunnel();
  };

  const handleCopyJoinUrl = () => {
    navigator.clipboard?.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen table-wood-dark text-white flex flex-col">
      {/* Top Command Header */}
      <header className="bg-[#2a170b]/95 border-b-4 border-[#d9bd7c] px-5 py-3.5 flex items-center justify-between flex-wrap gap-3 sticky top-0 z-30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl brass flex items-center justify-center text-2xl shadow">
            🧑‍🏫
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl text-amber-300">교사 조작용 컨트롤 패널</h1>
              <span className="text-xs font-black bg-amber-400 text-[#2a1406] px-2.5 py-0.5 rounded-full">
                방 코드 {room.roomCode}
              </span>
              <span className="text-xs bg-white/10 px-2.5 py-0.5 rounded-full text-sky-300 font-bold">
                {room.status === 'lobby' ? '로비 대기중' : room.status === 'playing' ? `진행중 (${room.currentRound}/${room.settings.maxRounds}R)` : '시상식'}
              </span>
            </div>
            <p className="text-xs text-amber-100/60">
              이 탭은 선생님 전용입니다. 아래 버튼으로 학생용 TV 무대 탭을 따로 열어 TV 화면에 띄워주세요!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleOpenStageTab}
            className="btn-toy bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-[#2a1406] px-5 py-2.5 rounded-2xl flex items-center gap-2 text-base"
          >
            <Tv className="w-5 h-5" />
            <span>학생 무대용 탭 열기 (TV용)</span>
          </button>
          <button
            onClick={onOpenQuizEditor}
            className="btn-toy bg-sky-500 hover:bg-sky-400 text-[#2a1406] px-4 py-2.5 rounded-2xl flex items-center gap-2 text-sm"
          >
            <BookOpen className="w-4 h-4" />
            <span>퀴즈·미션 편집</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="bg-amber-400 text-[#2a1406] text-center font-bold text-sm py-2 px-4">{notice}</div>
      )}

      {/* Main 2-Column Teacher Workspace */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN (5 cols): Team Management + QR Network */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Team Roster & Unjoined Delete Controls */}
          <section className="phone-panel rounded-3xl p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="font-display text-xl text-white flex items-center gap-2">
                  <span>👥 모둠 관리</span>
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full">
                    참여 {connectedCount} / 전체 {room.teams.length}
                  </span>
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => socket.emit('team:add', { roomCode: room.roomCode })}
                  disabled={room.teams.length >= 8}
                  className="btn-toy bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#2a1406] px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> 모둠 추가
                </button>
                <button
                  onClick={handleRemoveUnconnected}
                  disabled={unconnectedCount === 0}
                  className="btn-toy bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
                  title="스마트폰으로 입장하지 않은 모둠을 한 번에 삭제합니다"
                >
                  <UserX className="w-4 h-4" /> 미참여 삭제 ({unconnectedCount})
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {room.teams.map((team, idx) => {
                const isTurn = room.status === 'playing' && idx === room.currentTeamIndex;
                return (
                  <div
                    key={team.id}
                    className={`rounded-2xl p-2.5 border-2 flex items-center justify-between gap-2 ${
                      isTurn ? 'bg-amber-400/15 border-amber-400' : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={team.avatar}
                        alt={team.name}
                        className="w-11 h-11 rounded-xl object-cover border-2 shrink-0"
                        style={{ borderColor: team.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <input
                            value={team.name}
                            onChange={(e) =>
                              socket.emit('team:update', {
                                roomCode: room.roomCode,
                                teamId: team.id,
                                name: e.target.value,
                              })
                            }
                            className="bg-transparent font-display text-base text-white w-32 truncate border-b border-transparent focus:border-amber-300 focus:outline-none"
                          />
                          {team.connected ? (
                            <span className="text-[10px] bg-emerald-500/25 text-emerald-300 px-1.5 py-0.5 rounded-full shrink-0">
                              🟢 참여
                            </span>
                          ) : (
                            <span className="text-[10px] bg-[#6a4423] text-amber-50/85 px-1.5 py-0.5 rounded-full shrink-0">
                              ⚪ 미참여
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-amber-300 font-bold">
                          {team.score}점 · {team.laps}바퀴 · {team.position}번 칸
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {room.status === 'playing' && (
                        <>
                          <button
                            onClick={() => socket.emit('gm:adjust_score', { roomCode: room.roomCode, teamId: team.id, delta: -50 })}
                            className="bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white px-2 py-1 rounded-lg text-xs font-bold flex items-center"
                          >
                            <Minus className="w-3 h-3" />50
                          </button>
                          <button
                            onClick={() => socket.emit('gm:adjust_score', { roomCode: room.roomCode, teamId: team.id, delta: 50 })}
                            className="bg-emerald-500/25 hover:bg-emerald-500 text-emerald-200 hover:text-[#2a1406] px-2 py-1 rounded-lg text-xs font-bold flex items-center"
                          >
                            <Plus className="w-3 h-3" />50
                          </button>
                          <button
                            onClick={() => socket.emit('gm:adjust_score', { roomCode: room.roomCode, teamId: team.id, delta: 100 })}
                            className="bg-amber-400/25 hover:bg-amber-400 text-amber-200 hover:text-[#2a1406] px-2 py-1 rounded-lg text-xs font-bold flex items-center"
                          >
                            <Plus className="w-3 h-3" />100
                          </button>
                        </>
                      )}
                      {room.teams.length > 2 && (
                        <button
                          onClick={() => socket.emit('team:remove', { roomCode: room.roomCode, teamId: team.id })}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white"
                          title="이 모둠 삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* QR Connection & Public Tunnel Status */}
          <section className="phone-panel rounded-3xl p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-lg text-sky-300 flex items-center gap-2">
                <Globe className="w-5 h-5" />
                <span>스마트폰 QR 접속 상태</span>
              </div>
              {!P2P && (
                <button
                  onClick={handleRestartTunnel}
                  className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-xl flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> 외부 터널 재연결
                </button>
              )}
              {P2P && (
                <button
                  onClick={() => {
                    if (window.confirm('지금 방을 닫고 새 방 코드로 처음부터 시작할까요? (학생들은 새 QR로 다시 입장해야 해요)')) {
                      getHost()?.resetRoom();
                    }
                  }}
                  className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-xl flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> 새 방 만들기
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="bg-white p-2 rounded-2xl shrink-0">
                <QRCodeSVG value={joinUrl} size={108} />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                {P2P ? (
                  <div
                    className={`text-xs font-bold ${
                      hostStatus?.state === 'online' ? 'text-emerald-300' : 'text-amber-300 animate-pulse'
                    }`}
                  >
                    {hostStatus?.message ?? '⏳ 학생·TV 연결 준비 중...'}
                    <div className="font-normal text-[11px] text-amber-100/60 mt-0.5">
                      이 선생님 화면이 게임 방이에요. 수업 중에는 이 창을 닫지 마세요(새로고침은 괜찮아요).
                    </div>
                  </div>
                ) : networkInfo?.tunnelStatus === 'connected' ? (
                  <div className="text-xs font-bold text-emerald-300">
                    🟢 외부 HTTPS 터널 연결 성공! (LTE/5G/Wi-Fi 모두 입장 가능)
                  </div>
                ) : networkInfo?.tunnelStatus === 'starting' ? (
                  <div className="text-xs font-bold text-amber-300 animate-pulse">
                    ⏳ 외부 접속 주소(localhost.run) 연결 중...
                  </div>
                ) : (
                  <div className="text-xs text-rose-300">
                    ⚠️ 외부 터널 미연결 ({networkInfo?.tunnelError || '재연결 버튼을 눌러보세요'})
                  </div>
                )}

                <div className="flex items-center gap-1.5 bg-[#1d0f07] border border-white/15 rounded-xl px-2.5 py-1.5">
                  <span className="text-[11px] text-amber-100/60 shrink-0">학생QR:</span>
                  <span className="text-xs font-mono text-amber-200 truncate flex-1">{joinUrl}</span>
                  <button onClick={handleCopyJoinUrl} className="text-xs text-sky-300 shrink-0 flex items-center gap-0.5">
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 bg-[#1d0f07] border border-white/15 rounded-xl px-2.5 py-1.5">
                  <span className="text-[11px] text-amber-200 shrink-0">{P2P ? 'TV 무대:' : '다른PC 교사:'}</span>
                  <span className="text-xs font-mono text-amber-100 truncate flex-1">
                    {P2P ? stageUrl : `${effectiveBaseUrl}/teacher`}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(P2P ? stageUrl : `${effectiveBaseUrl}/teacher`);
                      flashNotice(P2P ? 'TV 무대 주소를 복사했습니다! TV 연결 PC에서 열어주세요.' : '다른 컴퓨터 교사용 접속 주소를 복사했습니다!');
                    }}
                    className="text-xs text-amber-200 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!P2P && (
                <div className="flex gap-1.5">
                  <input
                    value={customUrlDraft}
                    onChange={(e) => setCustomUrlDraft(e.target.value)}
                    placeholder="직접 주소 입력 (비우면 자동 터널 사용)"
                    className="flex-1 bg-[#1d0f07] border border-white/15 rounded-xl px-2.5 py-1 text-xs text-white"
                  />
                  <button
                    onClick={() => {
                      socket.emit('room:settings', {
                        roomCode: room.roomCode,
                        settings: { customJoinBaseUrl: customUrlDraft.trim() },
                      });
                      flashNotice('QR 접속 주소를 적용했습니다.');
                    }}
                    className="bg-sky-500 text-[#2a1406] font-bold text-xs px-3 rounded-xl"
                  >
                    적용
                  </button>
                </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (7 cols): Live Game Control Center */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* LOBBY MODE CONTROLS */}
          {room.status === 'lobby' && (
            <section className="phone-panel rounded-3xl p-6 space-y-5 shadow-xl flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <h2 className="font-display text-3xl text-amber-300">🎮 게임 시작 준비</h2>
                <p className="text-sm text-amber-50/85">
                  1. 상단의 <strong className="text-amber-300">[학생 무대용 탭 열기]</strong> 를 눌러 TV 화면에 띄워주세요.<br />
                  2. 학생들이 QR코드를 스캔하고 모둠 이름을 입력해 입장하면, 왼쪽 목록에서 <strong className="text-emerald-300">🟢 참여</strong> 로 바뀝니다.<br />
                  3. 참여하지 않은 빈 모둠은 <strong className="text-rose-300">[미참여 삭제]</strong> 버튼으로 깔끔하게 정리한 뒤 게임을 시작하세요!
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <label className="bg-[#46280f] rounded-2xl p-4 flex flex-col gap-1.5">
                    <span className="text-xs text-amber-50/85">총 라운드 수</span>
                    <select
                      value={room.settings.maxRounds}
                      onChange={(e) =>
                        socket.emit('room:settings', {
                          roomCode: room.roomCode,
                          settings: { maxRounds: Number(e.target.value) },
                        })
                      }
                      className="bg-[#2c180c] border border-white/20 rounded-xl px-3 py-2 font-display text-xl text-amber-300"
                    >
                      {[4, 6, 8, 10, 12, 15].map((n) => (
                        <option key={n} value={n}>
                          {n} 라운드
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="bg-[#46280f] rounded-2xl p-4 flex flex-col gap-1.5">
                    <span className="text-xs text-amber-50/85">한 바퀴 완주 보너스</span>
                    <select
                      value={room.settings.lapBonus}
                      onChange={(e) =>
                        socket.emit('room:settings', {
                          roomCode: room.roomCode,
                          settings: { lapBonus: Number(e.target.value) },
                        })
                      }
                      className="bg-[#2c180c] border border-white/20 rounded-xl px-3 py-2 font-display text-xl text-emerald-300"
                    >
                      {[200, 300, 400, 500].map((n) => (
                        <option key={n} value={n}>
                          +{n}점
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <button
                onClick={() => socket.emit('game:start', { roomCode: room.roomCode })}
                className="btn-toy w-full bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-[#2a1406] font-display text-3xl py-5 rounded-3xl flex items-center justify-center gap-3 shadow-2xl"
              >
                <Play className="w-8 h-8 fill-[#2a1406]" />
                <span>게임 시작하기! ({room.teams.length}모둠)</span>
              </button>
            </section>
          )}

          {/* PLAYING MODE LIVE CONTROLS */}
          {room.status === 'playing' && (
            <>
              {/* Current Turn & Global Controls */}
              <section className="phone-panel rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    {currentTeam && (
                      <img
                        src={currentTeam.avatar}
                        alt={currentTeam.name}
                        className="w-14 h-14 rounded-2xl object-cover border-4"
                        style={{ borderColor: currentTeam.color }}
                      />
                    )}
                    <div>
                      <div className="text-xs text-amber-300 font-bold">
                        라운드 {room.currentRound} / {room.settings.maxRounds} · 현재 차례
                      </div>
                      <div className="font-display text-3xl text-white">{currentTeam?.name}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => socket.emit('gm:toggle_fever', { roomCode: room.roomCode })}
                      className={`btn-toy px-3.5 py-2 rounded-xl text-sm flex items-center gap-1.5 ${
                        room.feverTime ? 'bg-pink-500 text-white' : 'bg-[#46280f] text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      <Flame className="w-4 h-4" /> 피버 {room.feverTime ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() => socket.emit('gm:toggle_pause', { roomCode: room.roomCode })}
                      className={`btn-toy px-3.5 py-2 rounded-xl text-sm flex items-center gap-1.5 ${
                        room.paused ? 'bg-amber-400 text-[#2a1406] animate-pulse' : 'bg-[#46280f] text-white'
                      }`}
                    >
                      {room.paused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-300" />}
                      {room.paused ? '재개' : '일시정지'}
                    </button>
                    <button
                      onClick={() => socket.emit('game:next_turn', { roomCode: room.roomCode })}
                      className="btn-toy bg-emerald-500 text-[#2a1406] px-4 py-2 rounded-xl text-sm flex items-center gap-1.5"
                    >
                      <SkipForward className="w-4 h-4" /> 다음 모둠 차례로
                    </button>
                  </div>
                </div>

                <div className="text-xs text-amber-50/85 bg-[#1d0f07]/60 rounded-xl px-3 py-2">
                  ⏭️ 활동 결과가 나오면 {8}초 뒤 자동으로 다음 모둠 차례로 넘어가요. 설명할 시간이 필요하면 <b className="text-amber-300">일시정지</b>를 누르세요.
                  {room.paused && <span className="ml-1 font-bold text-amber-300">(지금 멈춤 중 — 타이머·자동 진행 정지)</span>}
                </div>

                {/* 출발 순서 정하기 */}
                {room.orderGame && (
                  <div className="bg-[#46280f]/80 border border-amber-400/40 rounded-2xl p-4 space-y-2">
                    <div className="font-display text-lg text-amber-200">
                      ⚡ 출발 순서 정하기 (번개 반응 대결) ·{' '}
                      {{ ready: '준비', wait: '신호 대기', go: '지금 누르기!', result: '결과 발표' }[room.orderGame.phase]}
                    </div>
                    {room.orderGame.phase === 'result' ? (
                      <div className="text-sm text-white">
                        {room.orderGame.order
                          .map((id, i) => `${i + 1}. ${room.teams.find((t) => t.id === id)?.name ?? ''}`)
                          .join('  ')}
                      </div>
                    ) : (
                      <button
                        onClick={() => socket.emit('order:skip', { roomCode: room.roomCode })}
                        className="btn-toy bg-[#6a4423] text-white px-4 py-2 rounded-xl text-sm"
                      >
                        🎲 미니게임 없이 무작위 순서로 시작
                      </button>
                    )}
                  </div>
                )}

                {/* Waiting to roll */}
                {!room.orderGame && !ev && room.turnPhase === 'waiting_roll' && (
                  <div className="bg-[#46280f]/80 border border-white/10 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <div className="font-display text-lg text-amber-200">🎲 주사위 굴리기 대기 중</div>
                      <div className="text-xs text-amber-50/85">
                        학생 대표 폰에서 굴리거나, 스마트폰이 없다면 선생님께서 대신 굴려주세요.
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => socket.emit('game:roll', { roomCode: room.roomCode, teamId: null, useDoubleItem: false })}
                        className="btn-toy bg-amber-400 text-[#2a1406] px-5 py-2.5 rounded-xl flex items-center gap-2"
                      >
                        <Dices className="w-5 h-5" /> 대리 주사위 굴리기
                      </button>
                      {currentTeam?.items.includes('double_dice') && currentTeam.islandTurns === 0 && (
                        <button
                          onClick={() => socket.emit('game:roll', { roomCode: room.roomCode, teamId: null, useDoubleItem: true })}
                          className="btn-toy bg-yellow-300 text-[#2a1406] px-4 py-2.5 rounded-xl flex items-center gap-1"
                        >
                          <Sparkles className="w-4 h-4" /> 황금 2배권 사용
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ACTIVE EVENT TEACHER CONTROLS */}
                {ev && (
                  <div className="bg-[#46280f]/90 border-2 border-[#d9a441]/70 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="font-display text-2xl text-amber-100">⚡ 진행 중 이벤트: {ev.tileTitle}</div>
                      {ev.phase === 'result' && (
                        <button
                          onClick={() => socket.emit('game:next_turn', { roomCode: room.roomCode })}
                          className="btn-toy bg-emerald-400 text-[#2a1406] px-5 py-2 rounded-xl flex items-center gap-1.5"
                        >
                          <span>
                            바로 다음 턴
                            {typeof room.autoNextIn === 'number' && !room.paused ? ` (자동 ${room.autoNextIn}초)` : ''}
                          </span>{' '}
                          <SkipForward className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* 1. QUIZ TEACHER VIEW (Shows official answer + manual approve!) */}
                    {ev.type === 'quiz' && ev.phase === 'choose_level' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-sky-200">난이도를 고르는 중... 대신 고르기:</span>
                        <button
                          onClick={() => socket.emit('event:quiz_level', { roomCode: room.roomCode, teamId: null, level: 'easy' })}
                          className="btn-toy bg-emerald-400 text-[#2a1406] px-4 py-2 rounded-xl text-sm"
                        >
                          😊 쉬움 (객관식)
                        </button>
                        <button
                          onClick={() => socket.emit('event:quiz_level', { roomCode: room.roomCode, teamId: null, level: 'hard' })}
                          className="btn-toy bg-rose-500 text-white px-4 py-2 rounded-xl text-sm"
                        >
                          🔥 어려움 (넌센스)
                        </button>
                      </div>
                    )}
                    {ev.type === 'quiz' && ev.quiz && (
                      <div className="space-y-3">
                        <div className="bg-[#1d0f07]/70 rounded-xl p-3 space-y-1">
                          <div className="text-xs text-sky-300 font-bold">
                            {ev.quiz.inputType === 'text' ? '⌨️ 주관식(넌센스 직접 입력)' : '🔢 객관식'} · {ev.quiz.category}
                            {ev.phase === 'answering' && ` · 남은 ${ev.timeLeft}초`}
                          </div>
                          <div className="font-bold text-base text-white">{ev.quiz.question}</div>
                          <div className="text-sm text-emerald-300 font-bold">
                            🔑 정답 (교사용):{' '}
                            {ev.quiz.inputType === 'text'
                              ? (ev.quiz.acceptedAnswers ?? []).join(' / ')
                              : `${(ev.quiz.answerIndex ?? 0) + 1}번 — ${ev.quiz.options?.[ev.quiz.answerIndex ?? 0]}`}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-xs text-amber-50/85">모둠별 답안 (비슷한 답은 [정답 인정]으로 점수를 줄 수 있어요)</div>
                          {room.teams.map((t) => {
                            const a = ev.answers[t.id];
                            const shown = a
                              ? a.text ?? (typeof a.optionIndex === 'number' ? `${a.optionIndex + 1}번 ${ev.quiz?.options?.[a.optionIndex] ?? ''}` : '')
                              : ev.phase === 'answering'
                              ? '생각 중...'
                              : '미제출';
                            return (
                              <div key={t.id} className="flex items-center gap-2 bg-[#1d0f07]/50 rounded-lg px-2.5 py-1.5 text-sm">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.color }} />
                                <span className="font-bold w-24 truncate">
                                  {t.id === ev.teamId ? '🎯 ' : ''}
                                  {t.name}
                                </span>
                                <span className="flex-1 truncate text-amber-50/85">{shown}</span>
                                {a?.correct && <span className="text-emerald-300 font-bold">{a.approved ? '인정' : '정답'}</span>}
                                {a && !a.correct && ev.phase === 'result' && <span className="text-rose-300">오답</span>}
                                {!a?.correct && (
                                  <button
                                    onClick={() => socket.emit('event:quiz_approve_manual', { roomCode: room.roomCode, teamId: t.id })}
                                    className="bg-emerald-500/80 text-[#2a1406] px-2 py-0.5 rounded-lg text-xs font-bold flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> 정답 인정
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {ev.phase === 'answering' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => socket.emit('event:quiz_close', { roomCode: room.roomCode })}
                              className="btn-toy bg-amber-400 text-[#2a1406] px-4 py-2 rounded-xl text-sm"
                            >
                              ⏱️ 지금 마감
                            </button>
                            {!ev.answers[ev.teamId] &&
                              (ev.quiz.inputType === 'text' ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    if (!proxyTextAnswer.trim()) return;
                                    socket.emit('event:quiz_answer', {
                                      roomCode: room.roomCode,
                                      teamId: null,
                                      textAnswer: proxyTextAnswer,
                                    });
                                    setProxyTextAnswer('');
                                  }}
                                  className="flex gap-1.5 flex-1 min-w-[200px]"
                                >
                                  <input
                                    value={proxyTextAnswer}
                                    onChange={(e) => setProxyTextAnswer(e.target.value)}
                                    placeholder="차례 모둠 대리 답안..."
                                    className="flex-1 bg-[#2c180c] border border-white/20 rounded-xl px-3 py-1.5 text-sm"
                                  />
                                  <button type="submit" className="bg-sky-500 text-[#2a1406] font-bold px-3 rounded-xl text-xs flex items-center gap-1">
                                    <Send className="w-3.5 h-3.5" /> 대리 제출
                                  </button>
                                </form>
                              ) : (
                                (ev.quiz.options ?? []).map((opt, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() =>
                                      socket.emit('event:quiz_answer', {
                                        roomCode: room.roomCode,
                                        teamId: null,
                                        optionIndex: idx,
                                      })
                                    }
                                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-xs"
                                  >
                                    대리 {idx + 1}번 ({opt})
                                  </button>
                                ))
                              ))}
                          </div>
                        )}
                        {ev.phase === 'result' && <div className="font-display text-lg text-amber-300">{ev.resultMessage}</div>}
                      </div>
                    )}

                    {/* 2. TEACHER SECRET RPS */}
                    {ev.type === 'rps' && (
                      <div className="space-y-3">
                        <div className="text-sm text-rose-200 font-bold">
                          ✊ 선생님 비밀 가위바위보 패를 고르세요! (학생 무대 탭에는 보이지 않습니다)
                        </div>
                        {ev.phase === 'choosing' ? (
                          <div className="space-y-2.5">
                            {ev.teacherChoice ? (
                              <div className="text-emerald-300 font-bold">✅ 선생님 패 비밀 선택 완료! 모둠 선택을 기다리는 중...</div>
                            ) : (
                              <div className="grid grid-cols-4 gap-2">
                                {(
                                  [
                                    ['scissors', '✌️ 가위'],
                                    ['rock', '✊ 바위'],
                                    ['paper', '✋ 보'],
                                    ['random', '🎲 랜덤'],
                                  ] as [RpsChoice | 'random', string][]
                                ).map(([c, label]) => (
                                  <button
                                    key={c}
                                    onClick={() => socket.emit('event:rps_teacher', { roomCode: room.roomCode, choice: c })}
                                    className="btn-toy bg-rose-500 hover:bg-rose-400 text-white py-3.5 rounded-2xl text-base"
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            )}

                            {!ev.teamChoice && (
                              <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-xs text-amber-50/85">
                                <span>모둠 대리 선택:</span>
                                {(['scissors', 'rock', 'paper'] as RpsChoice[]).map((c) => (
                                  <button
                                    key={c}
                                    onClick={() =>
                                      socket.emit('event:rps_team', { roomCode: room.roomCode, teamId: null, choice: c })
                                    }
                                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl"
                                  >
                                    {c === 'scissors' ? '✌️ 가위' : c === 'rock' ? '✊ 바위' : '✋ 보'}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-amber-300 font-display text-xl">{ev.resultMessage}</div>
                        )}
                      </div>
                    )}

                    {/* 3. MINIGAME TEACHER CONTROLS (including Easy Chosung Word Moderation!) */}
                    {ev.type === 'minigame' && (
                      <div className="space-y-3">
                        <div className="text-sm text-amber-200 font-bold">
                          {MINIGAME_INFO[ev.gameKind].icon} {MINIGAME_INFO[ev.gameKind].title} — {MINIGAME_INFO[ev.gameKind].desc}
                        </div>
                        {ev.gameKind === 'chosung' && ev.phase !== 'ready' && (ev.chosungRejected ?? []).length > 0 && (
                          <div className="bg-[#1d0f07]/70 rounded-xl p-3 space-y-2">
                            <div className="text-xs text-amber-50/85">
                              📕 사전에 없어 보류된 낱말 — 맞는 낱말이면 눌러서 인정하세요{ev.phase === 'result' ? ' (점수 다시 계산)' : ''}:
                            </div>
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                              {(ev.chosungRejected ?? []).map((r) => (
                                <button
                                  key={r.id}
                                  onClick={() => socket.emit('event:chosung_approve_word', { roomCode: room.roomCode, submissionId: r.id })}
                                  className="bg-white/10 hover:bg-emerald-500/40 border border-white/15 px-2.5 py-1 rounded-full text-xs flex items-center gap-1"
                                >
                                  <span>{r.word}</span>
                                  <span className="text-amber-100/60">({room.teams.find((t) => t.id === r.teamId)?.name})</span>
                                  <span className="text-emerald-300 font-bold">인정</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {ev.phase === 'ready' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-amber-50/85">
                              <span>다른 게임으로 바꾸기</span>
                              <button
                                onClick={() => socket.emit('event:minigame_pick', { roomCode: room.roomCode, kind: 'random' })}
                                className="btn-toy bg-sky-400 text-[#2a1406] px-3 py-1 rounded-lg text-sm"
                              >
                                🔀 무작위로 다시
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {(Object.keys(MINIGAME_INFO) as (keyof typeof MINIGAME_INFO)[]).map((k) => (
                                <button
                                  key={k}
                                  onClick={() => socket.emit('event:minigame_pick', { roomCode: room.roomCode, kind: k })}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                    ev.gameKind === k ? 'bg-amber-400 text-[#2a1406] border-white' : 'bg-white/10 border-white/15 hover:bg-white/20'
                                  }`}
                                >
                                  {MINIGAME_INFO[k].icon} {MINIGAME_INFO[k].title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {ev.phase === 'countdown' && <div className="font-display text-2xl text-amber-300">곧 시작합니다... {ev.countdown}</div>}
                        {ev.phase === 'ready' && (
                          <button
                            onClick={() => socket.emit('event:minigame_start', { roomCode: room.roomCode })}
                            className="btn-toy w-full bg-gradient-to-b from-orange-400 to-rose-500 text-white text-2xl py-4 rounded-2xl"
                          >
                            🚀 전 모둠 미니게임 시작!
                          </button>
                        )}
                        {ev.phase === 'playing' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-display text-lg text-amber-300">남은 시간: {ev.timeLeft}초</span>
                              <button
                                onClick={() => socket.emit('event:minigame_finish', { roomCode: room.roomCode })}
                                className="btn-toy bg-amber-400 text-[#2a1406] px-4 py-1.5 rounded-xl text-xs"
                              >
                                지금 마감 & 결과 집계
                              </button>
                            </div>

                            {ev.gameKind === 'chosung' && ev.chosung && (
                              <div className="bg-[#1d0f07]/70 rounded-xl p-3 space-y-2">
                                <div className="text-xs text-amber-50/85">
                                  제시 초성: <strong className="text-amber-300 text-base">{ev.chosung.chosung}</strong> ·
                                  인정된 단어 ({ev.chosungSubmissions.length}개) — 이상한 단어는 눌러서 취소할 수 있어요:
                                </div>
                                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                                  {ev.chosungSubmissions.map((s) => {
                                    const t = room.teams.find((x) => x.id === s.teamId);
                                    return (
                                      <button
                                        key={s.id}
                                        onClick={() =>
                                          socket.emit('event:chosung_remove_word', {
                                            roomCode: room.roomCode,
                                            submissionId: s.id,
                                          })
                                        }
                                        className="bg-white/10 hover:bg-rose-500/40 border border-white/15 px-2.5 py-1 rounded-full text-xs flex items-center gap-1"
                                        title="클릭하여 무효 처리"
                                      >
                                        <span>{s.word}</span>
                                        <span className="text-amber-100/60">({t?.name})</span>
                                        <span className="text-rose-400 font-bold">×</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        {ev.phase === 'result' && (
                          <div className="font-display text-xl text-amber-300">{ev.resultMessage}</div>
                        )}
                      </div>
                    )}

                    {/* 4. OFFLINE MISSION JUDGE */}
                    {ev.type === 'offline' && (
                      <div className="space-y-3">
                        <div className="bg-pink-500/15 border border-pink-400/40 rounded-xl p-3">
                          <div className="font-display text-lg text-pink-200">{ev.mission.title}</div>
                          <div className="text-xs text-amber-50/85 mt-1">{ev.mission.description}</div>
                        </div>
                        {ev.phase === 'performing' ? (
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() => socket.emit('event:offline_judge', { roomCode: room.roomCode, success: true })}
                              className="btn-toy bg-emerald-500 text-[#2a1406] py-3.5 rounded-2xl text-lg flex items-center justify-center gap-2"
                            >
                              <CheckCircle2 className="w-5 h-5" /> 미션 성공!
                            </button>
                            <button
                              onClick={() => socket.emit('event:offline_judge', { roomCode: room.roomCode, success: false })}
                              className="btn-toy bg-[#6a4423] text-white py-3.5 rounded-2xl text-lg flex items-center justify-center gap-2"
                            >
                              <XCircle className="w-5 h-5 text-rose-400" /> 참가상 (+50)
                            </button>
                          </div>
                        ) : (
                          <div className="font-display text-xl text-amber-300">{ev.resultMessage}</div>
                        )}
                      </div>
                    )}

                    {/* 5. STEAL / BONUS / ROULETTE PROXY CONTROLS */}
                    {ev.type === 'steal' && ev.phase === 'pick_card' && (
                      <div className="flex gap-2">
                        {ev.cards.map((c, idx) => (
                          <button
                            key={c.id}
                            onClick={() =>
                              socket.emit('event:steal_card', { roomCode: room.roomCode, teamId: null, cardIndex: idx })
                            }
                            className="btn-toy flex-1 bg-purple-600 text-white py-3 rounded-xl text-sm"
                          >
                            대리 카드 {idx + 1} 선택
                          </button>
                        ))}
                      </div>
                    )}
                    {ev.type === 'steal' && ev.phase === 'pick_target' && (
                      <div className="flex flex-wrap gap-2">
                        {room.teams
                          .filter((t) => t.id !== ev.teamId)
                          .map((t) => (
                            <button
                              key={t.id}
                              onClick={() =>
                                socket.emit('event:steal_target', {
                                  roomCode: room.roomCode,
                                  teamId: null,
                                  targetTeamId: t.id,
                                })
                              }
                              className="btn-toy bg-rose-600 text-white px-4 py-2 rounded-xl text-sm"
                            >
                              대리 지목: {t.name} ({t.score}점)
                            </button>
                          ))}
                      </div>
                    )}
                    {ev.type === 'bonus' && ev.phase === 'opening' && (
                      <button
                        onClick={() => socket.emit('event:bonus_open', { roomCode: room.roomCode, teamId: null })}
                        className="btn-toy bg-amber-400 text-[#2a1406] px-6 py-3 rounded-xl"
                      >
                        🎁 대리 보물 상자 열기
                      </button>
                    )}
                    {ev.type === 'island' && ev.phase === 'escape_quiz' && ev.quiz && (
                      <div className="space-y-2">
                        <div className="text-sm text-white">
                          🏝️ 탈출 퀴즈 ({ev.timeLeft ?? 0}초): <b>{ev.quiz.question}</b>{' '}
                          <span className="text-emerald-300">정답 {(ev.quiz.answerIndex ?? 0) + 1}번</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(ev.quiz.options ?? []).map((opt, idx) => (
                            <button
                              key={idx}
                              onClick={() => socket.emit('event:island_answer', { roomCode: room.roomCode, teamId: null, optionIndex: idx })}
                              className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-xs"
                            >
                              대리 {idx + 1}번 ({opt})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {(ev.type === 'bonus' || ev.type === 'roulette') && Object.keys(ev.bets ?? {}).length > 0 && (
                      <div className="text-xs text-amber-50/85">🔮 예측 참여 {Object.keys(ev.bets ?? {}).length}개 모둠</div>
                    )}
                    {ev.type === 'roulette' && ev.phase === 'ready' && (
                      <button
                        onClick={() => socket.emit('event:roulette_spin', { roomCode: room.roomCode, teamId: null })}
                        className="btn-toy bg-fuchsia-500 text-white px-6 py-3 rounded-xl"
                      >
                        🎡 대리 룰렛 돌리기
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Footer Session Controls */}
              <div className="flex items-center justify-between gap-3 bg-[#2c180c] border border-white/10 rounded-2xl p-4">
                <button
                  onClick={() => socket.emit('game:back_lobby', { roomCode: room.roomCode })}
                  className="bg-white/10 hover:bg-white/20 text-amber-50/85 px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> 로비로 되돌아가기
                </button>
                <button
                  onClick={() => socket.emit('game:finish', { roomCode: room.roomCode })}
                  className="btn-toy bg-amber-500 text-[#2a1406] px-5 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
                >
                  <Trophy className="w-4 h-4" /> 지금 게임 종료 & 시상식 열기
                </button>
              </div>
            </>
          )}

          {/* FINISHED MODE CONTROLS */}
          {room.status === 'finished' && (
            <section className="phone-panel rounded-3xl p-6 text-center space-y-4">
              <div className="text-6xl">🏆</div>
              <h2 className="font-display text-3xl text-amber-300">시상식 화면이 학생 무대 탭에 표시 중입니다!</h2>
              <button
                onClick={() => socket.emit('game:back_lobby', { roomCode: room.roomCode })}
                className="btn-toy bg-sky-500 text-[#2a1406] text-xl px-8 py-4 rounded-2xl inline-flex items-center gap-2"
              >
                <RotateCcw className="w-5 h-5" /> 로비로 돌아가서 새 게임 시작
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
