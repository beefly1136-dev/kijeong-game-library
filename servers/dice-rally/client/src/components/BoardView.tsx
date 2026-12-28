import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Flame, Music, Volume2, VolumeX, QrCode, X } from 'lucide-react';
import { ITEM_LABELS, NetworkInfo, RoomState } from '../types';
import { soundEngine } from '../soundEngine';
import { viewUrl } from '../routes';
import { EventPopup } from './EventPopup';
import { FlatBoard } from './FlatBoard';
import { RollingNumber, SunBurst, Token } from './bits';
import { Stage3D, hasWebGL } from '../stage3d/Stage3D';

interface BoardViewProps {
  room: RoomState;
  networkInfo: NetworkInfo | null;
  floatingEmojis: { id: string; emoji: string; teamName: string; teamColor: string; left: number }[];
}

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

  const [webgl, setWebgl] = useState(hasWebGL);
  const [settledTurn, setSettledTurn] = useState(0);
  const [sidePx, setSidePx] = useState(0);
  // 모둠이 많거나 화면이 낮으면 점수 줄을 줄여 모두 한눈에 보이게 합니다.
  const [winH, setWinH] = useState(window.innerHeight);
  useEffect(() => {
    const fit = () => setWinH(window.innerHeight);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  const rowZoom = Math.max(0.6, Math.min(1.25, (winH - 175) / (room.teams.length * 80)));
  const asideRef = useRef<HTMLElement>(null);
  const covered = !!room.orderGame || !!room.activeEvent;

  // 점수판이 가리는 폭을 재서 게임판을 남은 자리에 맞춥니다.
  useEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const fit = () => setSidePx(el.offsetLeft > 40 ? window.innerWidth - el.offsetLeft : 0);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  // 평면 게임판은 물리 연출이 없으므로 서버의 멈춤 신호를 씁니다.
  useEffect(() => {
    if (!webgl && room.turnPhase === 'moving') setSettledTurn(room.turnNumber);
  }, [webgl, room.turnPhase, room.turnNumber]);

  const showTotal =
    !covered && room.dice.total > 0 && settledTurn === room.turnNumber && (room.turnPhase === 'rolling' || room.turnPhase === 'moving');

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col md:flex-row table-wood text-white select-none relative">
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

      {webgl ? (
        <Stage3D
          room={room}
          covered={covered}
          sidePx={sidePx}
          onSettled={() => setSettledTurn(room.turnNumber)}
          onFail={() => setWebgl(false)}
        />
      ) : (
        <div className="absolute inset-y-0 left-0 isolate" style={{ right: sidePx }}>
          <FlatBoard room={room} />
        </div>
      )}
      <div className="absolute inset-0 vignette pointer-events-none" />
      {room.feverTime && <div className="absolute inset-0 fever-veil pointer-events-none" />}

      {/* 게임판 위 안내 */}
      <main className="relative flex-1 min-w-0 min-h-0">
        <div className="absolute inset-x-0 top-4 z-30 flex flex-col items-center gap-3 pointer-events-none px-4">
          <AnimatePresence>
            {visibleBanner && (
              <motion.div
                key={visibleBanner.ts}
                initial={{ y: -80, opacity: 0, rotate: -2 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={{ y: -60, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="ribbon px-10 py-3 rounded-xl text-center max-w-[640px]"
              >
                <div className="font-display text-3xl leading-tight">{visibleBanner.text}</div>
                {visibleBanner.subtext && <div className="text-lg font-bold text-white/95">{visibleBanner.subtext}</div>}
              </motion.div>
            )}
          </AnimatePresence>
          {room.paused && (
            <div className="wood-plate font-display text-3xl px-8 py-3 text-amber-200">⏸ 잠깐 멈춤</div>
          )}
        </div>

        {/* 눈의 수 */}
        <AnimatePresence>
          {showTotal && (
            <motion.div
              key={`total-${room.turnNumber}`}
              initial={{ scale: 0.2, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.7, opacity: 0, y: -30 }}
              transition={{ type: 'spring', stiffness: 380, damping: 16 }}
              className="absolute left-1/2 top-[60%] z-20 pointer-events-none"
            >
              <div className="relative -translate-x-1/2 flex items-center justify-center">
                <SunBurst className="w-[420px] h-[420px]" />
                <div className="relative title-stamp font-display text-[120px] leading-none whitespace-nowrap">{room.dice.total}칸!</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 아래 명패: 지금 차례와 안내 */}
        {currentTeam && !covered && (
          <div className={`absolute inset-x-0 z-10 flex justify-center pointer-events-none px-4 ${webgl ? 'bottom-3' : 'bottom-[24%]'}`}>
            <motion.div
              key={currentTeam.id}
              initial={{ y: 90, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
              className="wood-plate flex items-center gap-4 pl-3 pr-8 py-2"
            >
              <Token src={currentTeam.avatar} alt={currentTeam.name} color={currentTeam.color} className="w-[72px] shrink-0 -mt-5" />
              <div className="font-display text-[36px] leading-none truncate max-w-[280px] drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">{currentTeam.name}</div>
              <div className="min-w-0">
                <div className="brass inline-block rounded-md px-2 text-[14px] font-black">
                  {room.currentRound} / {room.settings.maxRounds} 라운드 · 지금 차례
                </div>
                <div className="font-display text-[22px] leading-tight text-amber-100 whitespace-nowrap">
                  {room.turnPhase === 'rolling' && settledTurn !== room.turnNumber
                    ? '데굴데굴... 몇이 나올까요?'
                    : room.turnPhase === 'rolling' || room.turnPhase === 'moving'
                    ? `${room.dice.total}칸 앞으로!`
                    : currentTeam.islandTurns > 0
                    ? '무인도 표류 중! 탈출 퀴즈에 도전하세요'
                    : '폰을 흔들거나 버튼을 눌러 주사위를 굴려요'}
                </div>
              </div>
            </motion.div>
          </div>
        )}
        {room.feverTime && !covered && (
          <div className="absolute right-6 top-5 z-10">
            <div className="ribbon inline-flex items-center gap-2 font-display text-2xl px-6 py-2 rounded-xl animate-bounce">
              <Flame className="w-7 h-7 fill-amber-300 text-amber-300" />
              <span>피버 타임! 점수 2배</span>
            </div>
          </div>
        )}

        {/* 이벤트 카드 */}
        <div className="absolute inset-0 z-20 p-4 md:p-6 flex items-center justify-center min-h-0 pointer-events-none">
          <AnimatePresence mode="wait">
            {room.orderGame ? (
              <OrderGameCard key="order-game" room={room} />
            ) : room.activeEvent ? (
              <EventPopup key={`ev-${room.turnNumber}-${room.activeEvent.type}`} room={room} event={room.activeEvent} />
            ) : null}
          </AnimatePresence>
        </div>
      </main>

      {/* 오른쪽: 집게판에 끼운 점수 기록지 */}
      <aside ref={asideRef} className="relative z-10 w-full md:w-[270px] lg:w-[330px] xl:w-[380px] p-3 md:p-3 md:pl-0 lg:p-4 lg:pl-0 flex flex-col shrink-0 min-h-0 max-h-[34vh] md:max-h-none">
        <div className="clipboard relative p-3 pt-9 flex flex-col flex-1 min-h-0">
          <div className="clip absolute left-1/2 -translate-x-1/2 -top-1 w-36 h-9 rounded-b-xl rounded-t-md z-10 flex items-center justify-center">
            <span className="w-4 h-4 rounded-full bg-[#4a2a10] shadow-inner" />
          </div>
          <div className="score-sheet rounded-md px-3.5 pt-3 pb-3 flex flex-col gap-3 flex-1 min-h-0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-display text-[26px] leading-tight">점수 기록표</div>
                <div className="text-sm font-bold text-[#7a5a3a]">
                  방 코드 <strong className="text-[#3b2440] tracking-wider">{room.roomCode}</strong>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { title: '재입장 QR코드 보기', on: () => setShowQrModal(true), icon: <QrCode className="w-5 h-5" /> },
                  {
                    title: '음소거',
                    on: () => {
                      soundEngine.unlock();
                      setMuted(soundEngine.toggleMute());
                    },
                    icon: muted ? <VolumeX className="w-5 h-5 text-rose-700" /> : <Volume2 className="w-5 h-5" />,
                  },
                  {
                    title: '배경음악 켜기/끄기',
                    on: () => {
                      soundEngine.unlock();
                      setBgmOn(soundEngine.toggleBgm());
                    },
                    icon: <Music className={`w-5 h-5 ${bgmOn && !muted ? '' : 'opacity-35'}`} />,
                  },
                ].map((b) => (
                  <button key={b.title} title={b.title} onClick={b.on} className="brass w-9 h-9 rounded-full flex items-center justify-center active:translate-y-0.5">
                    {b.icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 -mx-1 px-1 pb-1 [scrollbar-width:none]" style={{ zoom: rowZoom }}>
              {sortedTeams.map((team, rankIdx) => {
                const isTurn = team.id === currentTeam?.id;
                return (
                  <motion.div
                    key={team.id}
                    layout
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className={`slat p-2 pr-3 flex items-center gap-2.5 relative ${isTurn ? 'on' : ''}`}
                    style={{ borderLeft: `7px solid ${team.color}` }}
                  >
                    <span className="font-display text-2xl w-6 text-center shrink-0" style={{ color: ['#c98a10', '#7d8596', '#a2592a'][rankIdx] ?? '#9b8262' }}>
                      {rankIdx + 1}
                    </span>
                    <div className="relative shrink-0">
                      <Token src={team.avatar} alt={team.name} color={team.color} className="w-[50px]" />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${team.connected ? 'bg-emerald-500' : 'bg-slate-400'}`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display text-xl leading-tight truncate">{team.name}</div>
                      <div className="flex items-center gap-1 text-sm font-bold text-[#7a5a3a] flex-wrap">
                        <span>{team.laps}바퀴</span>
                        {team.islandTurns > 0 && <span>🏝️</span>}
                        {team.items.map((it, idx) => (
                          <span key={idx} title={ITEM_LABELS[it].name}>
                            {ITEM_LABELS[it].icon}
                          </span>
                        ))}
                      </div>
                    </div>
                    <RollingNumber value={team.score} className="font-display text-[30px] text-[#b83a0a] leading-none shrink-0 tabular-nums" />
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="paper-card p-6 max-w-sm w-full text-center relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="brass absolute top-3 right-3 p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-2xl mb-1">📱 모둠 대표 폰 입장/재연결</h3>
            <p className="text-sm text-[#7a5a3a] mb-4">
              스캔 후 본인 모둠을 선택하면 바로 이어서 플레이할 수 있어요!
            </p>
            <div className="bg-white p-4 rounded-2xl inline-block">
              <QRCodeSVG value={joinUrl} size={220} />
            </div>
            <div className="mt-3 text-xs font-mono text-[#7a5a3a] break-all">{joinUrl}</div>
          </div>
        </div>
      )}
    </div>
  );
};

/** 출발 순서 정하기: 신호등을 보고 누르는 반응 대결 */
const OrderGameCard: React.FC<{ room: RoomState }> = ({ room }) => {
  const og = room.orderGame!;
  const lamp = (on: boolean, color: string) => (
    <div
      className="w-24 h-24 md:w-28 md:h-28 rounded-full border-[6px] border-[#1a1410] transition-all duration-100"
      style={{
        background: on ? `radial-gradient(circle at 35% 30%, #fff 0%, ${color} 38%, ${color} 100%)` : 'radial-gradient(circle at 35% 30%, #5b524b, #26201c)',
        boxShadow: on ? `0 0 60px 14px ${color}, inset 0 -8px 14px rgba(0,0,0,.25)` : 'inset 0 6px 12px rgba(0,0,0,.7)',
      }}
    />
  );
  return (
    <motion.div
      initial={{ opacity: 0, y: 80, rotateX: 40 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="card-frame w-full max-w-[900px] relative pointer-events-auto"
    >
      <div className="card-face p-7 flex flex-col items-center gap-5 text-center">
        <div className="ribbon rounded-xl px-8 py-2 font-display text-3xl">출발 순서 정하기 · 번개 반응 대결</div>
        {og.phase !== 'result' ? (
          <>
            <div className="wood-plate flex gap-5 px-7 py-5 !rounded-[40px]">
              {lamp(og.phase === 'ready', '#ff3b30')}
              {lamp(og.phase === 'wait', '#ffb300')}
              {lamp(og.phase === 'go', '#22d35e')}
            </div>
            <div className={`font-display text-7xl ${og.phase === 'go' ? 'text-emerald-600' : 'text-[#3b2440]'}`}>
              {og.phase === 'go' ? '지금 눌러!!' : og.phase === 'wait' ? '기다려...' : '준비!'}
            </div>
            <p className="text-2xl font-bold">
              <b className="text-emerald-700">초록불</b>이 켜지면 폰 버튼을 누르세요. 미리 누르면 맨 뒤로 가요!
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {room.teams.map((t) => {
                const ms = og.presses[t.id];
                const foul = og.fouls.includes(t.id);
                return (
                  <span key={t.id} className={`slat px-3 py-1.5 text-xl font-display ${ms !== undefined ? 'on' : ''}`} style={{ borderLeft: `7px solid ${t.color}` }}>
                    {t.name} {foul ? '· 부정 출발' : ms !== undefined ? `· ${(ms / 1000).toFixed(2)}초` : ''}
                  </span>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2 w-full max-w-lg">
            {og.order.map((id, i) => {
              const t = room.teams.find((x) => x.id === id);
              if (!t) return null;
              const ms = og.presses[id];
              return (
                <motion.div
                  key={id}
                  initial={{ x: -60, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.2, type: 'spring', stiffness: 260, damping: 20 }}
                  className={`slat flex items-center gap-4 px-4 py-1.5 ${i === 0 ? 'on' : ''}`}
                  style={{ borderLeft: `8px solid ${t.color}` }}
                >
                  <span className="font-display text-3xl w-8">{i + 1}</span>
                  <Token src={t.avatar} color={t.color} className="w-12" />
                  <span className="font-display text-2xl flex-1 text-left truncate">{t.name}</span>
                  <span className="text-lg font-bold text-[#7a5a3a]">{og.fouls.includes(id) ? '부정 출발' : ms !== undefined ? `${(ms / 1000).toFixed(2)}초` : '추첨'}</span>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
