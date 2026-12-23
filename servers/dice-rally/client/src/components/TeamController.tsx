import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Flame, Sparkles, RefreshCw, Send, ArrowLeft } from 'lucide-react';
import { AVATAR_OPTIONS, ITEM_LABELS, ItemType, RoomState, RpsChoice, SHOP_MAX_PER_ITEM, SHOP_PRICES } from '../types';
import { socket } from '../socket';
import { fetchRoom } from '../api';
import { P2P } from '../net/mode';
import { MINIGAME_INFO } from '../minigames';

interface TeamControllerProps {
  initialRoomCode?: string;
}

const EMOJIS = ['👏', '🔥', '😂', '😱', '😈', '💖'];

export const TeamController: React.FC<TeamControllerProps> = ({ initialRoomCode = '' }) => {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [myTeamId, setMyTeamId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [joinName, setJoinName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState('');
  const [joinColor, setJoinColor] = useState('');
  const [error, setError] = useState('');
  const [useDouble, setUseDouble] = useState(false);
  const [quizTextInput, setQuizTextInput] = useState('');
  const [chosungInput, setChosungInput] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [shopOpen, setShopOpen] = useState(false);
  const [guessInput, setGuessInput] = useState('');
  const [mathInput, setMathInput] = useState('');
  const [oxDraft, setOxDraft] = useState<(boolean | null)[]>([]);
  const [mgStartAt, setMgStartAt] = useState(0);
  const [, setTick] = useState(0);
  const [shopMsg, setShopMsg] = useState('');
  const lastShakeRef = useRef(0);

  const myTeamIdRef = useRef<string | null>(null);
  myTeamIdRef.current = myTeamId;

  useEffect(() => {
    // 1) Immediately load room via plain HTTP so team list appears right away!
    fetchRoom(initialRoomCode || undefined)
      .then((r) => {
        if (r) setRoom(r);
      })
      .catch(() => {});

    // 2) Join/rejoin room on EVERY socket connect (including initial connect & mobile reconnect!)
    const joinSocketRoom = () => {
      socket.emit(
        'room:join_viewer',
        { roomCode: initialRoomCode || undefined },
        (res: { ok: boolean; room?: RoomState; error?: string }) => {
          if (!res?.ok || !res.room) {
            setError(res?.error || '게임 방에 연결할 수 없습니다. 잠시 후 새로고침 해주세요.');
            return;
          }
          setError('');
          setRoom(res.room);
          const targetTeamId =
            myTeamIdRef.current || sessionStorage.getItem(`dice-rally-team-${res.room.roomCode}`);
          if (targetTeamId && res.room.teams.some((t) => t.id === targetTeamId)) {
            socket.emit(
              'team:claim',
              { roomCode: res.room.roomCode, teamId: targetTeamId },
              (cRes: { ok: boolean; room?: RoomState }) => {
                if (cRes?.ok && cRes.room) {
                  setMyTeamId(targetTeamId);
                  setRoom(cRes.room);
                }
              }
            );
          }
        }
      );
    };

    if (socket.connected) joinSocketRoom();
    socket.on('connect', joinSocketRoom);

    const onState = (next: RoomState) => {
      setRoom(next);
    };
    const onConnectErr = (err?: Error) => {
      setError(P2P && err?.message ? err.message : '서버와 실시간 연결 재시도 중... 잠시만 기다려주세요.');
    };
    socket.on('room:state', onState);
    socket.on('connect_error', onConnectErr);

    return () => {
      socket.off('connect', joinSocketRoom);
      socket.off('room:state', onState);
      socket.off('connect_error', onConnectErr);
    };
  }, [initialRoomCode]);

  const myTeam = room?.teams.find((t) => t.id === myTeamId) ?? null;

  useEffect(() => {
    if (myTeam) setNameDraft(myTeam.name);
  }, [myTeam?.id]);

  useEffect(() => {
    setQuizTextInput('');
    setChosungInput('');
    setGuessInput('');
    setMathInput('');
    setOxDraft([]);
  }, [room?.turnNumber, room?.activeEvent?.type]);

  // 미니게임이 시작된 순간(시간 감각 게임의 화면 시계용)
  const mgPhase = room?.activeEvent?.type === 'minigame' ? room.activeEvent.phase : null;
  useEffect(() => {
    if (mgPhase === 'playing') setMgStartAt(Date.now());
  }, [mgPhase]);
  useEffect(() => {
    if (mgPhase !== 'playing') return;
    const iv = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(iv);
  }, [mgPhase]);

  // Shake-to-roll accelerometer
  useEffect(() => {
    if (!room || !myTeam || room.status !== 'playing') return;
    const currentTeam = room.teams[room.currentTeamIndex];
    const isMyRollTurn = currentTeam?.id === myTeam.id && room.turnPhase === 'waiting_roll';
    if (!isMyRollTurn) return;

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      const now = Date.now();
      if (mag > 32 && now - lastShakeRef.current > 2000) {
        lastShakeRef.current = now;
        handleRollDice();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [room, myTeam, useDouble]);

  const handleSelectSlot = (teamId: string) => {
    const slot = room?.teams.find((t) => t.id === teamId);
    if (!slot) return;
    setSelectedSlotId(teamId);
    setJoinName(slot.name);
    setJoinAvatar(slot.avatar);
    setJoinColor(slot.color);
    setError('');
  };

  const handleConfirmJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !selectedSlotId) return;
    const trimmed = joinName.trim();
    if (!trimmed) {
      setError('우리 모둠 이름을 입력해주세요!');
      return;
    }
    socket.emit(
      'team:claim',
      {
        roomCode: room.roomCode,
        teamId: selectedSlotId,
        customName: trimmed,
        avatar: joinAvatar || undefined,
        color: joinColor || undefined,
      },
      (res: { ok: boolean; room?: RoomState; error?: string }) => {
        if (!res?.ok) {
          setError(res?.error || '입장에 실패했습니다.');
          return;
        }
        setMyTeamId(selectedSlotId);
        setSelectedSlotId(null);
        try {
          sessionStorage.setItem(`dice-rally-team-${room.roomCode}`, selectedSlotId);
        } catch {}
        if (res.room) setRoom(res.room);
      }
    );
  };

  const handleBuy = (item: ItemType) => {
    if (!room || !myTeam) return;
    socket.emit('shop:buy', { roomCode: room.roomCode, teamId: myTeam.id, item }, (res: { ok: boolean; error?: string }) => {
      setShopMsg(res?.ok ? `✅ ${ITEM_LABELS[item].name} 구매 완료!` : res?.error || '구매하지 못했어요.');
    });
  };

  const handleRollDice = () => {
    if (!room || !myTeam) return;
    navigator.vibrate?.(60);
    socket.emit('game:roll', {
      roomCode: room.roomCode,
      teamId: myTeam.id,
      useDoubleItem: useDouble,
    });
    setUseDouble(false);
  };

  if (!room) {
    return (
      <div className="min-h-screen table-wood text-white p-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="text-6xl animate-bounce">🎲</div>
        <div className="font-display text-2xl text-amber-300">게임 방에 연결하는 중...</div>
        {error && <div className="text-sm text-rose-300 bg-rose-500/20 px-4 py-2 rounded-xl">{error}</div>}
      </div>
    );
  }

  // ---- STEP 1: SELECT SLOT & WRITE CUSTOM TEAM NAME! ----
  if (!myTeam) {
    if (selectedSlotId) {
      return (
        <div className="min-h-screen table-wood text-white p-5 flex flex-col items-center justify-center">
          <form
            onSubmit={handleConfirmJoin}
            className="w-full max-w-md phone-panel border-2 border-amber-400 rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedSlotId(null)}
              className="text-xs text-slate-300 flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" /> 다른 모둠 자리 고르기
            </button>

            <div className="text-center space-y-2">
              <img
                src={joinAvatar}
                alt="마스코트"
                className="w-24 h-24 rounded-3xl object-cover mx-auto border-4 shadow-xl"
                style={{ borderColor: joinColor || '#FACC15' }}
              />
              <h1 className="font-display text-3xl text-amber-300">우리 모둠 이름 정하기!</h1>
              <p className="text-xs text-slate-200">모둠원들과 상의해서 멋진 모둠 이름을 직접 적어주세요.</p>
            </div>

            <div>
              <label className="text-xs text-amber-200 font-bold block mb-1.5">모둠 이름 (최대 14글자)</label>
              <input
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                maxLength={14}
                autoFocus
                placeholder="예: 번개여우단, 1모둠 짱"
                className="w-full bg-slate-900 border-2 border-amber-400 rounded-2xl px-4 py-3.5 text-center font-display text-2xl text-white focus:outline-none"
              />
            </div>

            <div>
              <div className="text-xs text-slate-300 mb-1.5 text-center">캐릭터 말 선택 (선택사항)</div>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    type="button"
                    key={av.path}
                    onClick={() => {
                      setJoinAvatar(av.path);
                      setJoinColor(av.color);
                    }}
                    className={`rounded-2xl overflow-hidden border-4 transition ${
                      joinAvatar === av.path ? 'border-amber-300 scale-105' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={av.path} alt={av.label} className="w-full aspect-square object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="text-xs text-rose-300 bg-rose-500/20 p-2 rounded-xl text-center">{error}</div>}

            <button
              type="submit"
              className="btn-toy w-full bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 text-2xl py-4 rounded-2xl"
            >
              🚀 이 이름으로 입장하기!
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="min-h-screen table-wood text-white p-4 flex flex-col">
        <div className="text-center py-4">
          <div className="ribbon inline-block font-display text-sm px-3 py-0.5 rounded-lg mb-2">
            🎲 주사위 랠리 · 방 코드 {room.roomCode}
          </div>
          <h1 className="title-stamp font-display text-3xl">우리 모둠 자리를 고르세요!</h1>
          <p className="text-xs text-amber-50 mt-2">
            자리를 선택하면 <strong className="text-amber-300">모둠 이름</strong>을 직접 입력하고 입장할 수 있어요!
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 max-w-md w-full mx-auto flex-1">
          {room.teams.map((team, idx) => (
            <button
              key={team.id}
              onClick={() => handleSelectSlot(team.id)}
              className="btn-toy paper-card p-3.5 flex items-center gap-4 text-left"
              style={{ borderLeft: `12px solid ${team.color}` }}
            >
              <img
                src={team.avatar}
                alt={team.name}
                className="w-16 h-16 rounded-full object-cover border-[3px] shrink-0 bg-white"
                style={{ borderColor: team.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold opacity-75" style={{ color: team.color }}>
                  TEAM {idx + 1}
                </div>
                <div className="font-display text-xl text-[#3b2440] truncate">{team.name}</div>
                <div className="text-xs mt-0.5">
                  {team.connected ? (
                    <span className="text-amber-700">🟢 입장 중 (눌러서 이 폰으로 인계)</span>
                  ) : (
                    <span className="text-emerald-700">✨ 탭해서 모둠 이름 쓰고 입장하기!</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---- STEP 2: LOBBY WAITING ----
  if (room.status === 'lobby') {
    return (
      <div className="min-h-screen table-wood text-white p-5 flex flex-col items-center">
        <div className="w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 px-3 py-1 rounded-full font-bold">
              🟢 모둠 입장 완료!
            </span>
            <button
              onClick={() => setMyTeamId(null)}
              className="text-xs text-amber-50 underline flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 다른 모둠 선택
            </button>
          </div>

          <div
            className="phone-panel rounded-3xl p-5 flex flex-col items-center gap-3 text-center"
            style={{ borderTop: `10px solid ${myTeam.color}` }}
          >
            <div className="pawn w-28 h-28">
              <img
                src={myTeam.avatar}
                alt={myTeam.name}
                className="w-full h-full rounded-full object-cover border-4 bg-white"
                style={{ borderColor: myTeam.color }}
              />
            </div>
            <div className="w-full">
              <label className="text-xs text-slate-300 block mb-1">우리 모둠 이름 수정</label>
              <div className="flex gap-2">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={14}
                  className="flex-1 min-w-0 w-0 bg-slate-900 border border-white/25 rounded-2xl px-3.5 py-2 text-center font-display text-xl text-white"
                />
                <button
                  onClick={() =>
                    socket.emit('team:update', { roomCode: room.roomCode, teamId: myTeam.id, name: nameDraft })
                  }
                  className="btn-toy bg-amber-400 text-slate-950 px-4 rounded-2xl text-sm"
                >
                  저장
                </button>
              </div>
            </div>

            <div className="w-full pt-1">
              <div className="text-xs text-slate-300 mb-2">캐릭터 말 바꾸기</div>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av.path}
                    onClick={() =>
                      socket.emit('team:update', {
                        roomCode: room.roomCode,
                        teamId: myTeam.id,
                        avatar: av.path,
                        color: av.color,
                      })
                    }
                    className={`rounded-2xl overflow-hidden border-4 transition ${
                      myTeam.avatar === av.path ? 'border-amber-300 scale-105' : 'border-transparent opacity-75'
                    }`}
                  >
                    <img src={av.path} alt={av.label} className="w-full aspect-square object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-amber-400/15 border border-amber-300/40 rounded-2xl p-4 text-center">
            <div className="font-display text-xl text-amber-300 animate-pulse">TV 화면을 봐주세요! 📺</div>
            <p className="text-xs text-slate-200 mt-1">
              선생님이 게임을 시작하면 이 화면이 우리 모둠 컨트롤러로 바뀝니다!
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ---- STEP 3: FINISHED ----
  if (room.status === 'finished') {
    const sorted = [...room.teams].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex((t) => t.id === myTeam.id) + 1;
    return (
      <div className="min-h-screen table-wood text-white p-6 flex flex-col items-center justify-center text-center gap-4">
        <img
          src={myTeam.avatar}
          alt={myTeam.name}
          className="w-32 h-32 rounded-3xl border-4 shadow-2xl"
          style={{ borderColor: myTeam.color }}
        />
        <h1 className="font-display text-4xl text-amber-300">🏆 최종 {rank}위!</h1>
        <div className="font-display text-2xl">{myTeam.name}</div>
        <div className="font-display text-4xl text-emerald-300">{myTeam.score}점</div>
        <p className="text-sm text-slate-300">TV 시상식 화면에서 특별상 결과를 확인하세요! 🎉</p>
      </div>
    );
  }

  // ---- STEP 4: ACTIVE GAME CONTROLLER ----
  const currentTeam = room.teams[room.currentTeamIndex];
  const isMyTurn = currentTeam?.id === myTeam.id;
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const myRank = sorted.findIndex((t) => t.id === myTeam.id) + 1;
  const ev = room.activeEvent;

  return (
    <div className="min-h-screen table-wood text-white flex flex-col">
      {/* Persistent Team Top HUD */}
      <header
        className="px-4 py-3 bg-[#fff7e3] text-[#3b2440] border-b-[6px] flex items-center justify-between gap-3 sticky top-0 z-20 shadow-[0_6px_14px_rgba(0,0,0,0.35)]"
        style={{ borderColor: myTeam.color }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={myTeam.avatar}
            alt={myTeam.name}
            className="w-12 h-12 rounded-full object-cover border-[3px] shrink-0 bg-white"
            style={{ borderColor: myTeam.color }}
          />
          <div className="min-w-0">
            <div className="font-display text-lg truncate flex items-center gap-1.5">
              <span>{myTeam.name}</span>
              {room.feverTime && <span className="text-xs bg-pink-500 px-1.5 py-0.5 rounded-full">2X</span>}
            </div>
            <div className="text-xs text-[#7a5a3a]">
              현재 {myRank}위 · {myTeam.laps}바퀴 완주
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-2xl text-[#c2410c] leading-none">{myTeam.score}점</div>
          <div className="flex justify-end gap-1 mt-1">
            {myTeam.items.map((it, i) => (
              <span key={i} className="text-xs bg-[#efe3c6] px-1.5 rounded">
                {ITEM_LABELS[it].icon}
              </span>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 flex flex-col items-center justify-center max-w-md w-full mx-auto gap-4">
        {room.paused && (
          <div className="w-full bg-amber-400 text-slate-950 rounded-2xl p-3 text-center font-display text-xl">
            ⏸️ 선생님이 잠깐 멈췄어요
          </div>
        )}

        {/* 0. 출발 순서 정하기 미니게임 */}
        {room.orderGame && (() => {
          const og = room.orderGame;
          const fouled = og.fouls.includes(myTeam.id);
          const pressedMs = og.presses[myTeam.id];
          if (og.phase === 'result') {
            const myOrder = og.order.indexOf(myTeam.id) + 1;
            return (
              <div className="w-full phone-panel border-2 border-amber-400 rounded-3xl p-6 text-center space-y-2">
                <div className="font-display text-2xl text-amber-300">출발 순서 발표!</div>
                <div className="font-display text-6xl text-white">{myOrder}번째</div>
                <p className="text-sm text-slate-300">{myOrder === 1 ? '우리 모둠이 가장 먼저 출발해요! 🎉' : 'TV에서 전체 순서를 확인하세요!'}</p>
              </div>
            );
          }
          const done = fouled || pressedMs !== undefined;
          return (
            <div className="w-full space-y-3 text-center">
              <div className="font-display text-2xl text-amber-300">⚡ 번개 반응 대결!</div>
              <p className="text-sm text-slate-200">버튼이 <b className="text-emerald-300">초록색</b>으로 바뀌면 바로 누르세요! 빨리 누를수록 먼저 출발해요. 미리 누르면 부정 출발이에요.</p>
              <motion.button
                whileTap={{ scale: 0.92 }}
                disabled={done}
                onPointerDown={() => {
                  if (done) return;
                  navigator.vibrate?.(40);
                  socket.emit('order:press', { roomCode: room.roomCode, teamId: myTeam.id });
                }}
                className={`btn-toy w-full aspect-square max-h-72 rounded-[2.5rem] border-4 border-white/70 font-display text-4xl select-none touch-manipulation ${
                  fouled
                    ? 'bg-slate-700 text-slate-300'
                    : pressedMs !== undefined
                    ? 'bg-sky-500 text-white'
                    : og.phase === 'go'
                    ? 'bg-emerald-400 text-slate-950 animate-pulse'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {fouled
                  ? '😵 부정 출발!'
                  : pressedMs !== undefined
                  ? `${(pressedMs / 1000).toFixed(2)}초!`
                  : og.phase === 'go'
                  ? '지금 눌러!!'
                  : og.phase === 'wait'
                  ? '기다려...'
                  : '준비!'}
              </motion.button>
            </div>
          );
        })()}

        {/* A. DICE ROLL TURN */}
        {!room.orderGame && !ev && isMyTurn && room.turnPhase === 'waiting_roll' && (
          <div className="w-full space-y-4 text-center">
            <div className="bg-amber-400/20 border-2 border-amber-400 rounded-2xl p-3">
              <div className="font-display text-2xl text-amber-300">🎯 우리 모둠 차례입니다!</div>
              <div className="text-xs text-amber-100 mt-0.5">
                아직 주사위를 안 굴린 모둠원에게 폰을 넘겨주세요!
              </div>
            </div>

            {myTeam.items.includes('double_dice') && myTeam.islandTurns === 0 && (
              <button
                onClick={() => setUseDouble((v) => !v)}
                className={`w-full py-3 px-4 rounded-2xl border-2 font-display text-lg transition flex items-center justify-center gap-2 ${
                  useDouble
                    ? 'bg-amber-400 text-slate-950 border-white shadow-lg'
                    : 'bg-white/10 text-amber-200 border-amber-400/40'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                <span>{useDouble ? '✅ 황금 주사위 2배권 ON!' : '🎲 황금 주사위 2배권 사용하기'}</span>
              </button>
            )}

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handleRollDice}
              className="btn-toy w-full aspect-square max-h-64 rounded-[2.5rem] bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 flex flex-col items-center justify-center gap-3 shadow-[0_12px_40px_rgba(245,158,11,0.45)] border-4 border-yellow-100"
            >
              <Dices className="w-20 h-20 stroke-[2.2]" />
              <span className="font-display text-4xl">
                {myTeam.islandTurns > 0 ? (myTeam.items.includes('escape_island') ? '탈출권 쓰고 출발!' : '탈출 퀴즈 도전!') : '주사위 굴리기!'}
              </span>
              <span className="text-sm font-bold opacity-80">버튼을 누르거나 폰을 흔드세요!</span>
            </motion.button>
          </div>
        )}

        {/* B. WAITING */}
        {!room.orderGame && !ev && (!isMyTurn || room.turnPhase !== 'waiting_roll') && (
          <div className="w-full phone-panel border border-white/15 rounded-3xl p-6 text-center space-y-3">
            <img
              src={currentTeam?.avatar}
              alt={currentTeam?.name}
              className="w-24 h-24 rounded-3xl object-cover mx-auto border-4 shadow-xl"
              style={{ borderColor: currentTeam?.color }}
            />
            <div className="font-display text-2xl text-amber-300">
              {isMyTurn ? '🎲 주사위가 굴러갑니다!!' : `${currentTeam?.name}의 차례!`}
            </div>
            <p className="text-sm text-slate-300">
              TV 화면을 함께 보면서 아래 응원 이모지를 날려보세요!
            </p>
          </div>
        )}

        {/* C. ACTIVE EVENTS */}
        {ev && (
          <div className="w-full space-y-4">
            {/* C1. QUIZ (Direct Text Input for Nonsense + 4-Choice for Standard!) */}
            {ev.type === 'quiz' && (() => {
              const mine = ev.answers[myTeam.id];
              const isActor = ev.teamId === myTeam.id;
              const actorName = room.teams.find((t) => t.id === ev.teamId)?.name ?? '';
              const myAward = ev.awards.filter((a) => a.teamId === myTeam.id).reduce((sum, a) => sum + a.delta, 0);
              return (
                <>
                  {ev.phase === 'choose_level' &&
                    (isActor ? (
                      <div className="space-y-3 text-center">
                        <div className="font-display text-2xl text-sky-200">📚 퀴즈 난이도를 고르세요!</div>
                        {(myTeam.quizStreak ?? 0) > 0 && (
                          <div className="text-sm text-amber-200">🔥 지금 {myTeam.quizStreak}연속 정답 중! 또 맞히면 보너스!</div>
                        )}
                        <button
                          onClick={() => socket.emit('event:quiz_level', { roomCode: room.roomCode, teamId: myTeam.id, level: 'easy' })}
                          className="btn-toy w-full py-5 rounded-2xl bg-emerald-400 text-slate-950 flex flex-col items-center"
                        >
                          <span className="font-display text-2xl">😊 쉬움 · 객관식</span>
                          <span className="text-sm font-bold">맞히면 +150점</span>
                        </button>
                        <button
                          onClick={() => socket.emit('event:quiz_level', { roomCode: room.roomCode, teamId: myTeam.id, level: 'hard' })}
                          className="btn-toy w-full py-5 rounded-2xl bg-rose-500 text-white flex flex-col items-center"
                        >
                          <span className="font-display text-2xl">🔥 어려움 · 넌센스 주관식</span>
                          <span className="text-sm font-bold">맞히면 +300점</span>
                        </button>
                        <p className="text-xs text-slate-300">다른 모둠도 함께 풀어서 맞히면 점수를 받아요!</p>
                      </div>
                    ) : (
                      <div className="phone-panel rounded-3xl p-5 text-center space-y-2">
                        <div className="font-display text-2xl text-sky-300">{actorName} 난이도 고르는 중...</div>
                        <p className="text-sm text-slate-200">곧 모든 모둠이 함께 푸는 퀴즈가 나와요. 준비하세요!</p>
                      </div>
                    ))}

                  {ev.phase === 'answering' && ev.quiz && !mine && (
                    <div className="space-y-3">
                      <div className="bg-sky-500/20 border-2 border-sky-400 rounded-2xl p-3 text-center">
                        <div className="font-display text-lg text-sky-200">
                          {isActor ? '🎯 우리 차례 퀴즈!' : `🙋 함께 풀기 (맞히면 +${ev.level === 'hard' ? 100 : 50}점)`} · {ev.timeLeft}초
                        </div>
                        <p className="text-base mt-1 text-white font-bold">{ev.quiz.question}</p>
                      </div>

                      {ev.quiz.inputType === 'text' ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!quizTextInput.trim()) return;
                            socket.emit('event:quiz_answer', {
                              roomCode: room.roomCode,
                              teamId: myTeam.id,
                              textAnswer: quizTextInput.trim(),
                            });
                            setQuizTextInput('');
                          }}
                          className="space-y-3"
                        >
                          <input
                            value={quizTextInput}
                            onChange={(e) => setQuizTextInput(e.target.value)}
                            autoFocus
                            placeholder="정답을 직접 입력! (한 번만 제출)"
                            className="w-full bg-slate-900 border-2 border-amber-400 rounded-2xl px-4 py-4 text-center font-display text-2xl text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="btn-toy w-full bg-amber-400 text-slate-950 py-4 rounded-2xl text-2xl flex items-center justify-center gap-2"
                          >
                            <Send className="w-6 h-6" /> 정답 제출하기!
                          </button>
                        </form>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                          {(ev.quiz.options ?? []).map((opt, idx) => (
                            <button
                              key={idx}
                              onClick={() =>
                                socket.emit('event:quiz_answer', {
                                  roomCode: room.roomCode,
                                  teamId: myTeam.id,
                                  optionIndex: idx,
                                })
                              }
                              className="btn-toy bg-sky-500 hover:bg-sky-400 text-slate-950 py-4 px-4 rounded-2xl text-left text-lg flex items-center gap-3"
                            >
                              <span className="w-8 h-8 rounded-xl bg-slate-950/20 flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span>{opt}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {ev.phase === 'answering' && mine && (
                    <div className="phone-panel rounded-3xl p-5 text-center space-y-2">
                      <div className="font-display text-2xl text-emerald-300">🔒 제출 완료!</div>
                      <p className="text-sm text-slate-200">
                        다른 모둠을 기다리는 중... ({Object.keys(ev.answers).length}개 모둠 제출 · {ev.timeLeft}초)
                      </p>
                    </div>
                  )}

                  {ev.phase === 'result' && (
                    <div className="phone-panel border-2 border-amber-400 rounded-3xl p-5 text-center space-y-2">
                      <div className={`font-display text-3xl ${mine?.correct ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {mine?.correct ? `⭕ 정답! +${myAward}점` : mine ? '❌ 아쉽게 오답' : '⏰ 제출하지 못했어요'}
                      </div>
                      <div className="font-display text-lg text-amber-200">{ev.resultMessage}</div>
                    </div>
                  )}
                </>
              );
            })()}

                        {/* C2. RPS */}
            {ev.type === 'rps' && (
              <>
                {ev.phase === 'choosing' && ev.teamId === myTeam.id && (
                  <div className="space-y-3 text-center">
                    <div className="font-display text-2xl text-rose-300">✊ 선생님과 가위바위보!</div>
                    {ev.teamChoice ? (
                      <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-5 font-display text-2xl text-emerald-200">
                        🔒 패 선택 완료! 선생님을 기다리는 중...
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-3">
                        {(
                          [
                            ['scissors', '✌️', '가위'],
                            ['rock', '✊', '바위'],
                            ['paper', '✋', '보'],
                          ] as [RpsChoice, string, string][]
                        ).map(([val, icon, label]) => (
                          <button
                            key={val}
                            onClick={() =>
                              socket.emit('event:rps_team', {
                                roomCode: room.roomCode,
                                teamId: myTeam.id,
                                choice: val,
                              })
                            }
                            className="btn-toy bg-rose-500 hover:bg-rose-400 text-white py-6 rounded-3xl flex flex-col items-center gap-1"
                          >
                            <span className="text-5xl">{icon}</span>
                            <span className="font-display text-xl">{label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {ev.phase === 'choosing' && ev.teamId !== myTeam.id && (
                  <div className="space-y-3 text-center phone-panel rounded-3xl p-5 border border-amber-400/40">
                    <div className="font-display text-2xl text-amber-300">🔮 관전 승패 예측 베팅!</div>
                    <p className="text-xs text-slate-200">누가 이길까요? 맞히면 보너스 +70점!</p>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        onClick={() =>
                          socket.emit('event:rps_bet', { roomCode: room.roomCode, teamId: myTeam.id, bet: 'team' })
                        }
                        className={`btn-toy py-4 rounded-2xl text-lg ${
                          ev.bets[myTeam.id] === 'team' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white'
                        }`}
                      >
                        도전 모둠 승리!
                      </button>
                      <button
                        onClick={() =>
                          socket.emit('event:rps_bet', { roomCode: room.roomCode, teamId: myTeam.id, bet: 'teacher' })
                        }
                        className={`btn-toy py-4 rounded-2xl text-lg ${
                          ev.bets[myTeam.id] === 'teacher' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white'
                        }`}
                      >
                        선생님 승리!
                      </button>
                    </div>
                  </div>
                )}

                {ev.phase !== 'choosing' && (
                  <div className="phone-panel border-2 border-amber-400 rounded-3xl p-5 text-center font-display text-xl text-amber-200">
                    {ev.phase === 'reveal' ? '가위~ 바위~ 보!! 🥁' : ev.resultMessage}
                  </div>
                )}
              </>
            )}

            {/* C3. STEAL */}
            {ev.type === 'steal' && (
              <div className="space-y-3 text-center">
                {ev.teamId === myTeam.id && ev.phase === 'pick_card' && (
                  <>
                    <div className="font-display text-2xl text-purple-300">🃏 찬스 카드 1장을 선택하세요!</div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {ev.cards.map((c, idx) => (
                        <button
                          key={c.id}
                          onClick={() =>
                            socket.emit('event:steal_card', {
                              roomCode: room.roomCode,
                              teamId: myTeam.id,
                              cardIndex: idx,
                            })
                          }
                          className="btn-toy bg-purple-600 text-white py-7 rounded-2xl flex flex-col items-center gap-1"
                        >
                          <span className="text-4xl">🃏</span>
                          <span className="font-display text-base">카드 {idx + 1}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {ev.teamId === myTeam.id && ev.phase === 'pick_target' && (
                  <>
                    <div className="font-display text-2xl text-rose-300">😈 점수를 뺏을 모둠을 고르세요!</div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {room.teams
                        .filter((t) => t.id !== myTeam.id)
                        .map((t) => (
                          <button
                            key={t.id}
                            onClick={() =>
                              socket.emit('event:steal_target', {
                                roomCode: room.roomCode,
                                teamId: myTeam.id,
                                targetTeamId: t.id,
                              })
                            }
                            className="btn-toy bg-slate-800 border-2 rounded-2xl p-3 flex items-center justify-between"
                            style={{ borderColor: t.color }}
                          >
                            <div className="flex items-center gap-3">
                              <img src={t.avatar} alt={t.name} className="w-11 h-11 rounded-xl object-cover" />
                              <span className="font-display text-lg">{t.name}</span>
                            </div>
                            <span className="font-display text-amber-300">{t.score}점</span>
                          </button>
                        ))}
                    </div>
                  </>
                )}

                {(ev.teamId !== myTeam.id || ev.phase === 'result') && (
                  <div className="phone-panel rounded-3xl p-5 font-display text-xl text-purple-200">
                    {ev.phase === 'result' ? ev.resultMessage : '😱 상대 모둠이 찬스 카드를 고르는 중...'}
                  </div>
                )}
              </div>
            )}

            {/* C4. BONUS */}
            {ev.type === 'bonus' && (
              <div className="text-center space-y-3">
                {ev.phase === 'opening' && ev.teamId === myTeam.id && (
                  <button
                    onClick={() => socket.emit('event:bonus_open', { roomCode: room.roomCode, teamId: myTeam.id })}
                    className="btn-toy w-full py-12 rounded-[2.5rem] bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-display text-3xl flex flex-col items-center gap-2"
                  >
                    <span className="text-6xl">🎁</span>
                    <span>보물 상자 열기!!</span>
                  </button>
                )}
                {ev.phase === 'opening' && ev.teamId !== myTeam.id && (
                  <div className="space-y-3 phone-panel rounded-3xl p-5 border border-amber-400/40">
                    <div className="font-display text-2xl text-amber-300">🔮 상자 속을 예측하세요!</div>
                    <p className="text-xs text-slate-200">맞히면 보너스 +60점! (상자를 열기 전까지 바꿀 수 있어요)</p>
                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          ['points', '💰 점수만'],
                          ['item', '🎒 아이템'],
                        ] as const
                      ).map(([pick, label]) => (
                        <button
                          key={pick}
                          onClick={() => socket.emit('event:bonus_bet', { roomCode: room.roomCode, teamId: myTeam.id, pick })}
                          className={`btn-toy py-4 rounded-2xl text-lg ${
                            ev.bets?.[myTeam.id] === pick ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {ev.phase === 'result' && (
                  <div className="phone-panel border-2 border-amber-300 rounded-3xl p-5 font-display text-xl text-amber-200 space-y-1">
                    <div>{ev.rewardLabel}</div>
                    {ev.teamId !== myTeam.id && ev.bets?.[myTeam.id] && (
                      <div className={ev.betWinners?.includes(myTeam.id) ? 'text-emerald-300' : 'text-slate-300'}>
                        {ev.betWinners?.includes(myTeam.id) ? '🎯 예측 성공! 보너스 획득!' : '예측은 아쉽게 빗나갔어요'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

                        {/* C5. ALL-TEAM MINIGAMES (including Easy Multi-Answer Chosung!) */}
            {ev.type === 'minigame' && (
              <div className="space-y-3 text-center">
                {ev.phase === 'ready' && (
                  <div className="bg-orange-500/20 border-2 border-orange-400 rounded-3xl p-6 space-y-2">
                    <Flame className="w-12 h-12 text-amber-300 mx-auto" />
                    <div className="font-display text-2xl text-amber-300">
                      {MINIGAME_INFO[ev.gameKind].icon} {MINIGAME_INFO[ev.gameKind].title}
                    </div>
                    <p className="text-sm text-slate-200">{MINIGAME_INFO[ev.gameKind].desc}</p>
                    <p className="text-xs text-amber-200">선생님이 시작하면 바로 참여하세요!</p>
                  </div>
                )}

                {ev.phase === 'playing' && ev.gameKind === 'nunchi' && (
                  <div className="space-y-3">
                    <div className="font-display text-2xl text-amber-300">🦊 눈치 게임! 번호 1개 선택 ({ev.timeLeft}초)</div>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3].map((num) => (
                        <button
                          key={num}
                          onClick={() =>
                            socket.emit('event:minigame_action', {
                              roomCode: room.roomCode,
                              teamId: myTeam.id,
                              payload: { choice: num },
                            })
                          }
                          className={`btn-toy py-10 rounded-3xl font-display text-5xl ${
                            ev.nunchiChoices[myTeam.id] === num
                              ? 'bg-emerald-400 text-slate-950 border-4 border-white'
                              : 'bg-indigo-600 text-white'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {ev.phase === 'playing' && ev.gameKind === 'tap_relay' && (
                  <div className="space-y-2">
                    <div className="font-display text-xl text-amber-300">
                      남은 시간 {ev.timeLeft}초 · 현재 {ev.tapCounts[myTeam.id] ?? 0}회!
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        navigator.vibrate?.(12);
                        socket.emit('event:minigame_action', {
                          roomCode: room.roomCode,
                          teamId: myTeam.id,
                          payload: { tap: true },
                        });
                      }}
                      className="btn-toy w-full py-20 rounded-[2.5rem] bg-gradient-to-b from-orange-400 via-rose-500 to-pink-600 text-white border-4 border-amber-200 font-display text-5xl select-none touch-manipulation"
                    >
                      🔥 연타!! 🔥
                    </motion.button>
                  </div>
                )}

                {ev.phase === 'playing' && ev.gameKind === 'chosung' && ev.chosung && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs px-1">
                      <span className="text-sky-300 font-bold">남은 시간 {ev.timeLeft}초</span>
                      <span className="text-emerald-300 font-bold">
                        우리 모둠 성공: {ev.chosungSubmissions.filter((s) => s.teamId === myTeam.id).length}개!
                      </span>
                    </div>
                    <div className="font-display text-6xl tracking-[0.28em] text-amber-300 bg-slate-900 border-2 border-amber-400/50 rounded-2xl py-4">
                      {ev.chosung.chosung}
                    </div>
                    <div className="text-xs text-slate-300">
                      초성에 맞는 2글자 낱말을 계속 입력! 국어사전에 있는 낱말만 인정돼요.
                    </div>
                    {ev.chosungLastNotice && (
                      <div className="text-xs font-bold text-amber-200 bg-white/10 py-1.5 px-3 rounded-xl">
                        {ev.chosungLastNotice}
                      </div>
                    )}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chosungInput.trim()) return;
                        socket.emit('event:minigame_action', {
                          roomCode: room.roomCode,
                          teamId: myTeam.id,
                          payload: { answer: chosungInput },
                        });
                        setChosungInput('');
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={chosungInput}
                        onChange={(e) => setChosungInput(e.target.value)}
                        autoFocus
                        placeholder="2글자 단어 입력!"
                        className="flex-1 min-w-0 w-0 bg-slate-900 border-2 border-amber-400 rounded-2xl px-4 py-3 text-xl text-white text-center font-display"
                      />
                      <button
                        type="submit"
                        className="btn-toy bg-amber-400 text-slate-950 px-5 rounded-2xl flex items-center gap-1 text-lg"
                      >
                        <Send className="w-5 h-5" /> 제출
                      </button>
                    </form>
                  </div>
                )}


                {ev.phase === 'playing' && ev.gameKind === 'timing' && (() => {
                  const elapsed = (Date.now() - mgStartAt) / 1000;
                  const pressed = ev.timingPresses?.[myTeam.id];
                  return (
                    <div className="space-y-3">
                      <div className="font-display text-2xl text-amber-300">⏱️ 목표: 정확히 {ev.timingTarget}초!</div>
                      <div className="font-display text-6xl text-white tabular-nums">
                        {pressed !== undefined ? `${(pressed / 1000).toFixed(2)}초` : elapsed < 3 ? elapsed.toFixed(1) : '?.?'}
                      </div>
                      <p className="text-xs text-slate-300">3초가 지나면 시계가 사라져요. 마음속으로 세세요!</p>
                      <motion.button
                        whileTap={{ scale: 0.92 }}
                        disabled={pressed !== undefined}
                        onClick={() => {
                          navigator.vibrate?.(40);
                          socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { stop: true } });
                        }}
                        className={`btn-toy w-full py-16 rounded-[2.5rem] font-display text-5xl border-4 border-white/70 ${
                          pressed !== undefined ? 'bg-slate-700 text-slate-300' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {pressed !== undefined ? '멈춤 완료!' : 'STOP!'}
                      </motion.button>
                    </div>
                  );
                })()}

                {ev.phase === 'playing' && ev.gameKind === 'number_guess' && (
                  <div className="space-y-3">
                    <div className="font-display text-2xl text-amber-300">🔢 1~100 비밀 숫자는? ({ev.timeLeft}초)</div>
                    {ev.guesses?.[myTeam.id] !== undefined ? (
                      <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-5 font-display text-3xl text-emerald-200">
                        {ev.guesses[myTeam.id]} 제출 완료!
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const n = Number(guessInput);
                          if (!Number.isInteger(n) || n < 1 || n > 100) return;
                          socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { guess: n } });
                        }}
                        className="space-y-3"
                      >
                        <input
                          value={guessInput}
                          onChange={(e) => setGuessInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                          inputMode="numeric"
                          autoFocus
                          placeholder="1 ~ 100"
                          className="w-full bg-slate-900 border-2 border-amber-400 rounded-2xl px-4 py-4 text-center font-display text-4xl text-white"
                        />
                        <button type="submit" className="btn-toy w-full bg-amber-400 text-slate-950 py-4 rounded-2xl text-2xl">
                          한 번만 제출!
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {ev.phase === 'playing' && ev.gameKind === 'quick_math' && (() => {
                  const idx = ev.mathProgress?.[myTeam.id] ?? 0;
                  const total = ev.mathProblems?.length ?? 5;
                  if (idx >= total) {
                    return (
                      <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-5 font-display text-2xl text-emerald-200">
                        🎉 {total}문제 모두 완료! 다른 모둠을 기다려요.
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-3">
                      <div className="text-sm text-sky-300 font-bold">문제 {idx + 1} / {total} · 남은 {ev.timeLeft}초</div>
                      <div className="font-display text-6xl text-white bg-slate-900 rounded-2xl py-5 border-2 border-sky-400">
                        {ev.mathProblems?.[idx]} = ?
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (mathInput === '') return;
                          socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { math: Number(mathInput) } });
                          setMathInput('');
                        }}
                        className="flex gap-2"
                      >
                        <input
                          value={mathInput}
                          onChange={(e) => setMathInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                          inputMode="numeric"
                          autoFocus
                          placeholder="답"
                          className="flex-1 min-w-0 w-0 bg-slate-900 border-2 border-amber-400 rounded-2xl px-4 py-3 text-center font-display text-3xl text-white"
                        />
                        <button type="submit" className="btn-toy bg-amber-400 text-slate-950 px-6 rounded-2xl text-xl">
                          확인
                        </button>
                      </form>
                    </div>
                  );
                })()}

                {ev.phase === 'playing' && ev.gameKind === 'balance' && ev.balance && (
                  <div className="space-y-3">
                    <div className="font-display text-2xl text-amber-300">⚖️ {ev.balance.title}</div>
                    <p className="text-xs text-slate-300">더 많은 모둠이 고를 것 같은 쪽을 누르세요! ({ev.timeLeft}초, 바꿀 수 있어요)</p>
                    <div className="grid grid-cols-2 gap-3">
                      {(['a', 'b'] as const).map((side) => (
                        <button
                          key={side}
                          onClick={() => socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { vote: side } })}
                          className={`btn-toy py-10 rounded-3xl font-display text-2xl border-4 ${
                            ev.balanceVotes?.[myTeam.id] === side
                              ? 'bg-amber-400 text-slate-950 border-white'
                              : side === 'a'
                              ? 'bg-sky-600 text-white border-transparent'
                              : 'bg-rose-600 text-white border-transparent'
                          }`}
                        >
                          {side === 'a' ? ev.balance!.a : ev.balance!.b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {ev.phase === 'playing' && ev.gameKind === 'lucky_box' && (() => {
                  const mine = ev.boxPicks?.[myTeam.id];
                  const taken = new Map(Object.entries(ev.boxPicks ?? {}).map(([tid, b]) => [b, tid]));
                  return (
                    <div className="space-y-3">
                      <div className="font-display text-2xl text-amber-300">🎁 상자 하나를 먼저 찜하세요! ({ev.timeLeft}초)</div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {Array.from({ length: ev.boxCount ?? 6 }, (_, i) => {
                          const owner = room.teams.find((t) => t.id === taken.get(i));
                          return (
                            <button
                              key={i}
                              disabled={mine !== undefined || !!owner}
                              onClick={() => socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { box: i } })}
                              className="btn-toy aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 border-4 text-white font-display text-xl disabled:opacity-90"
                              style={{
                                background: owner ? owner.color : 'linear-gradient(180deg,#f59e0b,#b45309)',
                                borderColor: mine === i ? '#fff' : 'rgba(255,255,255,0.3)',
                              }}
                            >
                              <span className="text-4xl">{owner ? '🔒' : '🎁'}</span>
                              <span className="text-sm">{owner ? owner.name : `${i + 1}번`}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {ev.phase === 'playing' && ev.gameKind === 'ox_quiz' && ev.oxQuestions && (() => {
                  const submitted = !!ev.oxAnswers?.[myTeam.id];
                  const qs = ev.oxQuestions!;
                  const draft = qs.map((_, i) => oxDraft[i] ?? null);
                  if (submitted) {
                    return (
                      <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-5 font-display text-2xl text-emerald-200">
                        제출 완료! 정답은 결과에서 공개돼요.
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-2 text-left">
                      <div className="font-display text-xl text-amber-300 text-center">⭕❌ OX 퀴즈 ({ev.timeLeft}초)</div>
                      {qs.map((q, i) => (
                        <div key={i} className="bg-white/10 rounded-2xl p-2.5 flex items-center gap-2">
                          <span className="flex-1 text-sm font-bold">{i + 1}. {q}</span>
                          {[true, false].map((v) => (
                            <button
                              key={String(v)}
                              onClick={() => setOxDraft(draft.map((d, j) => (j === i ? v : d)))}
                              className={`w-12 h-12 rounded-xl font-display text-2xl shrink-0 ${
                                draft[i] === v ? (v ? 'bg-sky-400 text-slate-950' : 'bg-rose-500 text-white') : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {v ? 'O' : 'X'}
                            </button>
                          ))}
                        </div>
                      ))}
                      <button
                        disabled={draft.some((d) => d === null)}
                        onClick={() => socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: myTeam.id, payload: { ox: draft } })}
                        className="btn-toy w-full bg-amber-400 text-slate-950 py-3.5 rounded-2xl text-xl disabled:opacity-50"
                      >
                        {draft.some((d) => d === null) ? '모두 고른 뒤 제출' : '제출하기!'}
                      </button>
                    </div>
                  );
                })()}

                {ev.phase === 'result' && (() => {
                  const mine = ev.rankings.find((r) => r.teamId === myTeam.id);
                  return (
                    <div className="phone-panel border-2 border-amber-400 rounded-3xl p-5 space-y-1">
                      <div className="font-display text-xl text-amber-200">{ev.resultMessage}</div>
                      {mine && (
                        <div className={`font-display text-2xl ${mine.delta > 0 ? 'text-emerald-300' : mine.delta < 0 ? 'text-rose-300' : 'text-slate-300'}`}>
                          {mine.delta > 0 ? `+${mine.delta}점` : mine.delta < 0 ? `${mine.delta}점` : '점수 없음'} · {mine.detail}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* C6. ROULETTE */}
            {ev.type === 'roulette' && (
              <div className="text-center space-y-3">
                {ev.phase === 'ready' && ev.teamId === myTeam.id && (
                  <button
                    onClick={() => socket.emit('event:roulette_spin', { roomCode: room.roomCode, teamId: myTeam.id })}
                    className="btn-toy w-full py-14 rounded-[2.5rem] bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white font-display text-3xl flex flex-col items-center gap-2"
                  >
                    <span className="text-6xl">🎡</span>
                    <span>운명의 룰렛 돌리기!!</span>
                  </button>
                )}
                {ev.phase === 'ready' && ev.teamId !== myTeam.id && (
                  <div className="space-y-3 phone-panel rounded-3xl p-4 border border-purple-400/40">
                    <div className="font-display text-xl text-purple-200">🔮 룰렛이 멈출 칸을 예측하세요! (맞히면 +150점)</div>
                    <div className="grid grid-cols-2 gap-2">
                      {ev.segments.map((seg, idx) => (
                        <button
                          key={seg.id}
                          onClick={() => socket.emit('event:roulette_bet', { roomCode: room.roomCode, teamId: myTeam.id, segment: idx })}
                          className={`btn-toy py-2.5 px-2 rounded-xl text-sm border-2 ${
                            ev.bets?.[myTeam.id] === idx ? 'border-white text-slate-950' : 'border-transparent text-white'
                          }`}
                          style={{ background: ev.bets?.[myTeam.id] === idx ? '#FDE047' : seg.color }}
                        >
                          {seg.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {ev.phase !== 'ready' && (
                  <div className="phone-panel border-2 border-purple-400 rounded-3xl p-5 font-display text-xl text-purple-200 space-y-1">
                    <div>{ev.phase === 'result' ? ev.resultMessage : '🎡 룰렛이 돌아가는 중! TV를 보세요!'}</div>
                    {ev.phase === 'result' && ev.teamId !== myTeam.id && ev.bets?.[myTeam.id] !== undefined && (
                      <div className={ev.betWinners?.includes(myTeam.id) ? 'text-emerald-300' : 'text-slate-300'}>
                        {ev.betWinners?.includes(myTeam.id) ? '🎯 예측 적중! +150점' : '예측은 아쉽게 빗나갔어요'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

                        {/* C7. OFFLINE / ISLAND */}
            {ev.type === 'island' && ev.phase === 'escape_quiz' && ev.quiz && (
              <div className="space-y-3">
                <div className="bg-cyan-500/20 border-2 border-cyan-400 rounded-2xl p-3 text-center">
                  <div className="font-display text-lg text-cyan-200">🏝️ 무인도 탈출 퀴즈 · {ev.timeLeft ?? 0}초</div>
                  <p className="text-base mt-1 text-white font-bold">{ev.quiz.question}</p>
                </div>
                {ev.teamId === myTeam.id ? (
                  <div className="grid grid-cols-1 gap-2.5">
                    {(ev.quiz.options ?? []).map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() => socket.emit('event:island_answer', { roomCode: room.roomCode, teamId: myTeam.id, optionIndex: idx })}
                        className="btn-toy bg-cyan-400 text-slate-950 py-4 px-4 rounded-2xl text-left text-lg flex items-center gap-3"
                      >
                        <span className="w-8 h-8 rounded-xl bg-slate-950/20 flex items-center justify-center shrink-0">{idx + 1}</span>
                        <span>{opt}</span>
                      </button>
                    ))}
                    <p className="text-xs text-center text-slate-300">맞히면 바로 탈출해서 주사위를 굴려요!</p>
                  </div>
                ) : (
                  <p className="text-sm text-center text-slate-300">무인도 모둠이 탈출 퀴즈에 도전 중이에요!</p>
                )}
              </div>
            )}
            {(ev.type === 'offline' || (ev.type === 'island' && ev.phase !== 'escape_quiz')) && (
              <div className="phone-panel border-2 border-pink-400/50 rounded-3xl p-5 text-center space-y-2">
                <div className="font-display text-2xl text-amber-300">{ev.tileTitle}</div>
                <p className="text-sm text-slate-200">
                  {ev.type === 'offline' ? ev.mission.description : ev.resultMessage}
                </p>
              </div>
            )}
          </div>
        )}

        {ev?.phase === 'result' && typeof room.autoNextIn === 'number' && (
          <div className="text-sm text-slate-300">
            {room.paused ? '⏸️ 잠깐 멈춤' : `⏭️ ${room.autoNextIn}초 뒤 다음 모둠 차례`}
          </div>
        )}

        {/* D. ITEM SHOP */}
        {!room.orderGame && !ev && (
          <div className="w-full">
            <button
              onClick={() => {
                setShopOpen((v) => !v);
                setShopMsg('');
              }}
              className="w-full py-2.5 rounded-2xl bg-white/10 border border-white/20 font-display text-lg text-amber-200"
            >
              🛒 아이템 상점 {shopOpen ? '닫기' : '열기'}
            </button>
            {shopOpen && (
              <div className="mt-2 space-y-2">
                {(Object.keys(SHOP_PRICES) as ItemType[]).map((item) => {
                  const owned = myTeam.items.filter((i) => i === item).length;
                  const price = SHOP_PRICES[item];
                  const disabled = owned >= SHOP_MAX_PER_ITEM || myTeam.score < price || room.paused;
                  return (
                    <button
                      key={item}
                      disabled={disabled}
                      onClick={() => handleBuy(item)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left border ${
                        disabled ? 'bg-slate-800/60 border-white/10 text-slate-400' : 'bg-indigo-600/60 border-indigo-300 text-white'
                      }`}
                    >
                      <span className="text-3xl">{ITEM_LABELS[item].icon}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-display text-lg">{ITEM_LABELS[item].name}</span>
                        <span className="block text-xs opacity-80">{ITEM_LABELS[item].desc} (보유 {owned}/{SHOP_MAX_PER_ITEM})</span>
                      </span>
                      <span className="font-display text-lg text-amber-300 shrink-0">{price}점</span>
                    </button>
                  );
                })}
                {shopMsg && <div className="text-center text-sm text-amber-200">{shopMsg}</div>}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Live Emoji Bar */}
      <footer className="p-3 table-wood-dark border-t-4 border-[#2a170b] sticky bottom-0">
        <div className="max-w-md mx-auto">
          <div className="text-[11px] text-amber-100/80 text-center mb-1.5">TV 화면으로 응원 이모지 발사!</div>
          <div className="grid grid-cols-6 gap-2">
            {EMOJIS.map((em) => (
              <motion.button
                key={em}
                whileTap={{ scale: 0.78 }}
                onClick={() => socket.emit('emoji:send', { roomCode: room.roomCode, teamId: myTeam.id, emoji: em })}
                className="bg-[#fff7e3] hover:bg-white rounded-2xl py-2.5 text-2xl flex items-center justify-center shadow-[0_3px_0_#caa962]"
              >
                {em}
              </motion.button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
