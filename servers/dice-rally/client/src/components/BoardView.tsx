import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Crown, Flame, Music, Volume2, VolumeX, Trophy, QrCode, X } from 'lucide-react';
import { ITEM_LABELS, NetworkInfo, RoomState, Tile } from '../types';
import { soundEngine } from '../soundEngine';
import { Dice3D } from './Dice3D';
import { viewUrl } from '../routes';
import { EventPopup } from './EventPopup';

interface BoardViewProps {
  room: RoomState;
  networkInfo: NetworkInfo | null;
  floatingEmojis: { id: string; emoji: string; teamName: string; teamColor: string; left: number }[];
}

function getTileGridPos(index: number): { col: number; row: number } {
  if (index >= 0 && index <= 6) return { col: index + 1, row: 1 };
  if (index >= 7 && index <= 12) return { col: 7, row: index - 5 };
  if (index >= 13 && index <= 18) return { col: 19 - index, row: 7 };
  return { col: 1, row: 25 - index };
}

const TILE_ICON: Record<Tile['type'], string> = {
  start: '🏁',
  quiz: '❓',
  rps: '✊',
  steal: '😈',
  bonus: '🎁',
  minigame: '🔥',
  offline: '🎤',
  island: '🏝️',
  roulette: '🎡',
};

export const BoardView: React.FC<BoardViewProps> = ({ room, networkInfo, floatingEmojis }) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [bgmOn, setBgmOn] = useState(soundEngine.isBgmEnabled());
  const [showQrModal, setShowQrModal] = useState(false);
  const [visibleBanner, setVisibleBanner] = useState<RoomState['lastBanner']>(null);

  const currentTeam = room.teams[room.currentTeamIndex];
  const sortedTeams = [...room.teams].sort((a, b) => b.score - a.score);

  const effectiveBaseUrl = (
    room.settings.customJoinBaseUrl ||
    networkInfo?.suggestedBaseUrl ||
    window.location.origin
  ).replace(/\/$/, '');
  const joinUrl = viewUrl('play', room.roomCode, effectiveBaseUrl);

  useEffect(() => {
    if (!room.lastBanner) return;
    setVisibleBanner(room.lastBanner);
    const t = setTimeout(() => setVisibleBanner(null), 3200);
    return () => clearTimeout(t);
  }, [room.lastBanner?.ts]);

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-slate-950 text-white select-none relative ${
        room.feverTime ? 'fever-border' : ''
      }`}
    >
      {/* Floating Emoji Overlay */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        <AnimatePresence>
          {floatingEmojis.map((item) => (
            <motion.div
              key={item.id}
              initial={{ y: '92vh', opacity: 0, scale: 0.6 }}
              animate={{ y: '12vh', opacity: [0, 1, 1, 0], scale: [0.8, 1.35, 1.1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.8, ease: 'easeOut' }}
              className="absolute flex flex-col items-center"
              style={{ left: `${item.left}%` }}
            >
              <span className="text-5xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">{item.emoji}</span>
              <span
                className="text-xs font-display px-2 py-0.5 rounded-full text-slate-950 shadow"
                style={{ backgroundColor: item.teamColor }}
              >
                {item.teamName}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* LEFT / MAIN: 7x7 GIANT STAGE BOARD */}
      <div className="flex-1 p-2.5 md:p-4 flex items-center justify-center min-h-0">
        <div
          className="w-full h-full max-w-[1260px] grid gap-1.5 md:gap-2"
          style={{
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
          }}
        >
          {room.board.map((tile) => {
            const { col, row } = getTileGridPos(tile.index);
            const teamsHere = room.teams.filter((t) => t.position === tile.index);
            const isCurrentTarget = currentTeam?.position === tile.index;

            return (
              <div
                key={tile.index}
                style={{
                  gridColumn: col,
                  gridRow: row,
                  borderColor: isCurrentTarget ? '#FACC15' : tile.color,
                }}
                className={`relative rounded-2xl border-2 overflow-hidden flex flex-col justify-between p-1.5 shadow-lg transition-all ${
                  isCurrentTarget ? 'ring-4 ring-amber-300/70 scale-[1.02] z-10' : 'bg-slate-900'
                }`}
              >
                {tile.image ? (
                  <>
                    <img
                      src={tile.image}
                      alt={tile.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-55"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(180deg, ${tile.color}CC 0%, rgba(15,23,42,0.82) 100%)`,
                      }}
                    />
                  </>
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(135deg, ${tile.color} 0%, #92400E 100%)`,
                    }}
                  />
                )}

                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black bg-slate-950/60 text-white/90 px-1.5 py-0.2 rounded-md">
                    {tile.index === 0 ? 'GO' : tile.index}
                  </span>
                  <span className="text-base md:text-lg leading-none drop-shadow">{TILE_ICON[tile.type]}</span>
                </div>

                <div className="relative z-10 font-display text-xs md:text-sm leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] text-center">
                  {tile.shortTitle}
                </div>

                {teamsHere.length > 0 && (
                  <div className="absolute inset-0 z-20 flex flex-wrap items-center justify-center gap-0.5 p-1 pointer-events-none">
                    {teamsHere.map((team) => {
                      const isTurn = team.id === currentTeam?.id;
                      return (
                        <motion.div
                          key={team.id}
                          layoutId={`pawn-${team.id}`}
                          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                          className={`relative rounded-full overflow-hidden border-[3px] shadow-[0_4px_12px_rgba(0,0,0,0.75)] ${
                            teamsHere.length > 2 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-10 h-10 md:w-12 md:h-12'
                          } ${isTurn ? 'ring-2 ring-amber-300 z-30 scale-110' : ''}`}
                          style={{ borderColor: team.color }}
                        >
                          <img src={team.avatar} alt={team.name} className="w-full h-full object-cover" />
                          {team.islandTurns > 0 && (
                            <span className="absolute -bottom-0.5 -right-0.5 text-xs">🏝️</span>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* CENTER 5x5 TABLETOP STAGE */}
          <div
            style={{ gridColumn: '2 / 7', gridRow: '2 / 7' }}
            className="relative rounded-3xl overflow-hidden border-4 border-amber-400/50 shadow-2xl flex flex-col"
          >
            <img
              src={room.feverTime ? 'images/fever-banner.jpg' : 'images/board-bg.jpg'}
              alt="보드 중앙 배경"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className={`absolute inset-0 ${
                room.feverTime
                  ? 'bg-gradient-to-b from-fuchsia-950/65 via-purple-950/55 to-slate-950/80'
                  : 'bg-gradient-to-b from-slate-950/55 via-slate-900/45 to-slate-950/75'
              }`}
            />

            <AnimatePresence>
              {visibleBanner && (
                <motion.div
                  initial={{ y: -40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -30, opacity: 0 }}
                  className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 px-6 py-2 rounded-full shadow-2xl border-2 border-white text-center max-w-[92%]"
                >
                  <div className="font-display text-lg md:text-xl leading-tight">{visibleBanner.text}</div>
                  {visibleBanner.subtext && (
                    <div className="text-xs font-bold text-slate-900/90">{visibleBanner.subtext}</div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {room.paused && (
              <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-slate-950/90 border-2 border-amber-400 text-amber-300 font-display text-2xl px-6 py-2 rounded-2xl shadow-2xl">
                ⏸️ 잠깐 멈춤
              </div>
            )}
            <div className="relative z-10 flex-1 p-3 md:p-5 flex items-center justify-center min-h-0">
              <AnimatePresence mode="wait">
                {room.orderGame ? (
                  <motion.div
                    key="order-game"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    className={`w-full h-full rounded-3xl border-4 flex flex-col items-center justify-center gap-5 text-center p-6 transition-colors ${
                      room.orderGame.phase === 'go'
                        ? 'bg-emerald-500/90 border-white'
                        : room.orderGame.phase === 'result'
                        ? 'bg-slate-900/95 border-amber-400'
                        : 'bg-rose-700/90 border-rose-200'
                    }`}
                  >
                    <div className="font-display text-3xl text-white">⚡ 출발 순서 정하기: 번개 반응 대결!</div>
                    {room.orderGame.phase !== 'result' ? (
                      <>
                        <div className="font-display text-7xl text-white drop-shadow-lg">
                          {room.orderGame.phase === 'go' ? '지금 눌러!!' : room.orderGame.phase === 'wait' ? '기다려...' : '준비!'}
                        </div>
                        <p className="text-xl text-white/90">
                          신호가 <b>초록색</b>으로 바뀌면 폰 버튼을 누르세요! 미리 누르면 부정 출발로 맨 뒤예요.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          {room.teams.map((t) => {
                            const og = room.orderGame!;
                            const ms = og.presses[t.id];
                            return (
                              <span key={t.id} className="px-3 py-1.5 rounded-full bg-slate-950/70 border-2 text-base font-bold" style={{ borderColor: t.color }}>
                                {t.name} {og.fouls.includes(t.id) ? '😵 부정 출발' : ms !== undefined ? `⚡ ${(ms / 1000).toFixed(2)}초` : ''}
                              </span>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col gap-2 w-full max-w-md">
                        {room.orderGame.order.map((id, i) => {
                          const t = room.teams.find((x) => x.id === id);
                          if (!t) return null;
                          const og = room.orderGame!;
                          const ms = og.presses[id];
                          return (
                            <motion.div
                              key={id}
                              initial={{ x: -30, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              transition={{ delay: i * 0.25 }}
                              className="flex items-center gap-3 bg-slate-800/90 rounded-2xl px-4 py-2 border-2"
                              style={{ borderColor: t.color }}
                            >
                              <span className="font-display text-3xl text-amber-300 w-10">{i + 1}</span>
                              <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-xl object-cover" />
                              <span className="font-display text-2xl text-white flex-1 text-left">{t.name}</span>
                              <span className="text-sm text-slate-300">
                                {og.fouls.includes(id) ? '부정 출발' : ms !== undefined ? `${(ms / 1000).toFixed(2)}초` : '추첨'}
                              </span>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                ) : room.activeEvent ? (
                  <EventPopup key={`ev-${room.turnNumber}-${room.activeEvent.type}`} room={room} event={room.activeEvent} />
                ) : (
                  <motion.div
                    key="dice-stage"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    className="w-full h-full flex flex-col items-center justify-center gap-4 text-center"
                  >
                    {room.feverTime && (
                      <div className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-500 via-amber-400 to-pink-500 text-slate-950 font-display text-xl px-5 py-1.5 rounded-full shadow-xl animate-bounce">
                        <Flame className="w-6 h-6 fill-slate-950" />
                        <span>피버 타임! 모든 점수 2배!</span>
                        <Flame className="w-6 h-6 fill-slate-950" />
                      </div>
                    )}

                    {currentTeam && (
                      <div
                        className="bg-slate-950/75 backdrop-blur-md border-4 rounded-3xl px-8 py-6 shadow-2xl flex flex-col items-center gap-4 max-w-lg w-full"
                        style={{ borderColor: currentTeam.color }}
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={currentTeam.avatar}
                            alt={currentTeam.name}
                            className="w-24 h-24 rounded-3xl object-cover border-4 shadow-xl"
                            style={{ borderColor: currentTeam.color }}
                          />
                          <div className="text-left">
                            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                              ROUND {room.currentRound} / {room.settings.maxRounds} · 현재 차례
                            </div>
                            <h2 className="font-display text-4xl text-white">{currentTeam.name}</h2>
                            <div className="text-sm text-slate-200 mt-1">
                              {currentTeam.islandTurns > 0
                                ? '🏝️ 무인도 표류 중! 탈출 퀴즈를 맞히면 바로 출발!'
                                : '모둠 대표 스마트폰으로 주사위를 굴려주세요! 🎲'}
                            </div>
                          </div>
                        </div>

                        <div className="py-3 flex items-center justify-center gap-7">
                          {room.dice.values.map((val, idx) => (
                            <Dice3D
                              key={idx}
                              value={val}
                              rolling={room.dice.rolling}
                              golden={room.dice.isDoubleItem}
                              size={96}
                            />
                          ))}
                        </div>

                        {room.turnPhase === 'moving' && (
                          <div className="font-display text-3xl text-amber-300 animate-bounce">
                            🚀 {room.dice.total}칸 이동 중!!
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR: PURE STAGE LEADERBOARD */}
      <aside className="w-full lg:w-80 xl:w-96 bg-slate-900/95 border-t-2 lg:border-t-0 lg:border-l-2 border-white/15 p-4 flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-display text-2xl text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-6 h-6" /> 실시간 순위표
            </div>
            <div className="text-xs text-slate-400">
              라운드 {room.currentRound}/{room.settings.maxRounds} · 방 코드 <strong className="text-white">{room.roomCode}</strong>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowQrModal(true)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300"
              title="재입장 QR코드 보기"
            >
              <QrCode className="w-5 h-5" />
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                setMuted(soundEngine.toggleMute());
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
              title="음소거"
            >
              {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                setBgmOn(soundEngine.toggleBgm());
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
              title="BGM 토글"
            >
              <Music className={`w-5 h-5 ${bgmOn && !muted ? 'text-amber-300' : 'text-slate-500'}`} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {sortedTeams.map((team, rankIdx) => {
            const isTurn = team.id === currentTeam?.id;
            return (
              <motion.div
                key={team.id}
                layout
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                className={`rounded-2xl p-2.5 border-2 flex items-center gap-3 relative ${
                  isTurn ? 'bg-amber-400/15 shadow-lg' : 'bg-white/5'
                }`}
                style={{ borderColor: isTurn ? '#FACC15' : 'rgba(255,255,255,0.12)' }}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-display text-lg shrink-0 ${
                    rankIdx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : rankIdx === 1
                      ? 'bg-slate-300 text-slate-950'
                      : rankIdx === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {rankIdx === 0 ? <Crown className="w-5 h-5 fill-slate-950" /> : rankIdx + 1}
                </div>

                <div className="relative shrink-0">
                  <img
                    src={team.avatar}
                    alt={team.name}
                    className="w-12 h-12 rounded-xl object-cover border-2"
                    style={{ borderColor: team.color }}
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
                      team.connected ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base truncate text-white">{team.name}</span>
                    {isTurn && (
                      <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-md shrink-0">
                        TURN
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-300 mt-0.5 flex-wrap">
                    <span>🏁 {team.laps}바퀴</span>
                    {team.items.map((it, idx) => (
                      <span
                        key={idx}
                        className="bg-slate-800 border border-white/15 px-1.5 py-0.2 rounded-md text-[11px]"
                        title={ITEM_LABELS[it].name}
                      >
                        {ITEM_LABELS[it].icon}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-display text-2xl text-amber-300 leading-none">{team.score}</div>
                  <div className="text-[10px] text-slate-400">점</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </aside>

      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border-4 border-amber-400 rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-3 right-3 p-2 rounded-xl bg-white/10 hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-2xl text-amber-300 mb-1">📱 모둠 대표 폰 입장/재연결</h3>
            <p className="text-xs text-slate-300 mb-4">
              스캔 후 본인 모둠을 선택하면 바로 이어서 플레이할 수 있어요!
            </p>
            <div className="bg-white p-4 rounded-2xl inline-block">
              <QRCodeSVG value={joinUrl} size={220} />
            </div>
            <div className="mt-3 text-xs font-mono text-amber-200 break-all">{joinUrl}</div>
          </div>
        </div>
      )}
    </div>
  );
};
