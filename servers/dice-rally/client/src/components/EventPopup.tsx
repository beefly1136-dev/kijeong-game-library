import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ActiveEvent, QUIZ_POINTS, RoomState, RpsChoice } from '../types';
import { TileIcon } from './art';
import { SunBurst, TimeBar, Token } from './bits';
import { Chest, Hand } from './gameArt';
import { TeamChips, TvMinigame } from './TvMinigame';
import { MINIGAME_INFO } from '../minigames';

interface EventPopupProps {
  room: RoomState;
  event: ActiveEvent;
}

const HAND_LABEL: Record<RpsChoice, string> = { rock: '바위', scissors: '가위', paper: '보' };

/** 이벤트 카드 머리띠 색 */
const EVENT_COLORS: Record<ActiveEvent['type'], [string, string]> = {
  quiz: ['#4b8df0', '#1b49b4'],
  rps: ['#f47366', '#b62020'],
  steal: ['#9a6cf0', '#5320a8'],
  bonus: ['#f7c63a', '#b87405'],
  minigame: ['#fb9a45', '#c64a08'],
  offline: ['#f57ab8', '#b91c63'],
  island: ['#3cc8dc', '#0a738c'],
  roulette: ['#b678f5', '#6f1fb8'],
};

const Msg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    initial={{ scale: 0.6, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ type: 'spring', stiffness: 260, damping: 15 }}
    className="ribbon self-center rounded-2xl px-8 py-3 font-display text-3xl leading-snug text-center max-w-full"
  >
    {children}
  </motion.div>
);

const Bets: React.FC<{ room: RoomState; bets: Record<string, unknown>; winners?: string[] }> = ({ room, bets, winners }) => {
  const n = Object.keys(bets).length;
  if (n === 0) return null;
  return (
    <div className="font-display text-xl text-[#7a5a3a] text-center">
      🔮 예측한 모둠 {n}곳
      {winners && winners.length > 0 && <b className="text-[#15803d]"> · 적중: {winners.map((id) => room.teams.find((t) => t.id === id)?.name).join(', ')}</b>}
    </div>
  );
};

const Options: React.FC<{ options: string[]; answer?: number }> = ({ options, answer }) => (
  <div className="grid grid-cols-2 gap-3">
    {options.map((opt, i) => {
      const hit = answer === i;
      return (
        <motion.div
          key={i}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: answer !== undefined && !hit ? 0.5 : 1, scale: hit ? [1, 1.07, 1.03] : 1 }}
          transition={{ delay: answer === undefined ? 0.1 + i * 0.08 : 0 }}
          className="slat px-4 py-3.5 flex items-center gap-4"
          style={hit ? { backgroundColor: '#bdf0c8', boxShadow: 'inset 0 0 0 4px #1f9d4d, 0 0 30px rgba(40,190,90,.6)' } : undefined}
        >
          <span className="brass w-12 h-12 rounded-full flex items-center justify-center font-display text-2xl shrink-0">{hit ? '✔' : i + 1}</span>
          <span className="font-display text-[28px] leading-tight break-keep">{opt}</span>
        </motion.div>
      );
    })}
  </div>
);

export const EventPopup: React.FC<EventPopupProps> = ({ room, event }) => {
  const actor = room.teams.find((t) => t.id === event.teamId);
  const timeLeft = 'timeLeft' in event ? event.timeLeft ?? 0 : 0;
  const running =
    event.phase !== 'result' && event.phase !== 'ready' && event.phase !== 'countdown' && !(event.type === 'quiz' && event.phase === 'choose_level');
  const showTimer = 'timeLeft' in event && running && timeLeft > 0;

  // 막대 길이는 이 단계에서 본 가장 큰 남은 시간을 기준으로 합니다.
  const stepKey = `${event.type}-${event.phase}-${event.type === 'minigame' ? `${event.oxRound ?? ''}${event.oxStep ?? ''}${event.caveRound ?? ''}${event.caveStep ?? ''}` : ''}`;
  const total = useRef({ key: '', max: 0 });
  if (total.current.key !== stepKey) total.current = { key: stepKey, max: timeLeft };
  total.current.max = Math.max(total.current.max, timeLeft);

  // 좋은 결과에는 색종이
  const good =
    event.phase === 'result' &&
    ((event.type === 'quiz' && event.awards.length > 0) ||
      (event.type === 'rps' && event.outcome === 'win') ||
      event.type === 'bonus' ||
      event.type === 'roulette' ||
      (event.type === 'island' && event.escaped) ||
      (event.type === 'offline' && event.resultMessage.length > 0) ||
      (event.type === 'minigame' && event.rankings.some((r) => r.delta > 0)));
  useEffect(() => {
    if (!good) return;
    const shoot = (x: number, angle: number) =>
      void confetti({ particleCount: 70, spread: 62, startVelocity: 48, angle, origin: { x, y: 0.8 }, colors: ['#ffd24a', '#ff5f6d', '#3fc1a5', '#4b8df0', '#ffffff'], disableForReducedMotion: true });
    shoot(0.05, 60);
    shoot(0.72, 120);
  }, [good]);

  const [c1, c2] = EVENT_COLORS[event.type];
  const title = event.type === 'minigame' ? MINIGAME_INFO[event.gameKind].title : event.tileTitle;

  // 화면 높이에 맞춰 카드 전체를 줄이거나 키웁니다(노트북 720p ~ TV 4K).
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const fit = () => setZoom(Math.max(0.6, Math.min(2.2, Math.min(window.innerHeight / 900, window.innerWidth / 1500))));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <motion.div
      initial={{ scale: 0.25, rotateY: 180, y: 220, opacity: 0 }}
      animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1 }}
      exit={{ scale: 0.5, y: -160, rotate: 8, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 130, damping: 17 }}
      style={{ transformPerspective: 1600, zoom }}
      className="card-frame relative w-full max-w-[1120px] max-h-full flex flex-col pointer-events-auto"
    >
      <div className="card-face flex-1 min-h-0 overflow-hidden flex flex-col">
        {/* 카드 머리띠 */}
        <div
          className="relative h-[104px] shrink-0 overflow-hidden m-[7px] mb-0 rounded-t-[14px] flex items-center gap-4 px-5"
          style={{
            background: `var(--grain-paper), radial-gradient(circle at 82% 40%, rgba(255,255,255,0.45), transparent 42%), repeating-linear-gradient(135deg, rgba(255,255,255,0.10) 0 14px, transparent 14px 28px), linear-gradient(180deg, ${c1}, ${c2})`,
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.4), inset 0 -4px 0 rgba(0,0,0,0.25), 0 3px 0 #d9a441',
          }}
        >
          {actor && <Token src={actor.avatar} alt={actor.name} color={actor.color} className="w-[78px] shrink-0" />}
          <div className="flex-1 min-w-0 text-white">
            <div className="font-display text-xl leading-tight text-white/95 truncate">
              {actor?.name}
              {room.feverTime && <span className="ml-2 brass rounded-md px-2 text-base">피버 2배</span>}
            </div>
            <h2 className="font-display text-[42px] leading-tight truncate [text-shadow:0_3px_0_rgba(0,0,0,0.35)]">{title}</h2>
          </div>
          {showTimer ? (
            <motion.div
              key={timeLeft <= 5 ? timeLeft : 'calm'}
              animate={timeLeft <= 5 ? { scale: [1.25, 1] } : {}}
              className="brass w-[84px] h-[84px] rounded-full p-1.5 shrink-0"
            >
              <div className={`w-full h-full rounded-full bg-[#fffaf0] shadow-[inset_0_3px_8px_rgba(0,0,0,0.4)] flex items-center justify-center font-display text-[40px] ${timeLeft <= 5 ? 'text-[#d62828]' : 'text-[#3b2440]'}`}>
                {timeLeft}
              </div>
            </motion.div>
          ) : event.phase === 'result' && typeof room.autoNextIn === 'number' ? (
            <div className="wood-plate !rounded-xl px-4 py-2 font-display text-xl shrink-0">{room.paused ? '⏸ 멈춤' : `${room.autoNextIn}초 뒤 다음 차례`}</div>
          ) : (
            <div className="shrink-0 rotate-[8deg] drop-shadow-[0_6px_4px_rgba(0,0,0,0.35)]">
              <TileIcon type={event.type} size={88} />
            </div>
          )}
        </div>
        {showTimer && (
          <div className="px-6 pt-3">
            <TimeBar left={timeLeft} total={total.current.max} />
          </div>
        )}

        <div className="flex-1 min-h-[300px] px-7 py-5 overflow-y-auto overflow-x-hidden [scrollbar-width:none] flex flex-col justify-center gap-4">
          {event.type === 'quiz' && <QuizBody room={room} event={event} />}
          {event.type === 'rps' && <RpsBody room={room} event={event} />}
          {event.type === 'steal' && <StealBody room={room} event={event} />}

          {event.type === 'bonus' && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="relative flex items-center justify-center">
                {event.phase === 'result' && <SunBurst className="w-[400px] h-[400px]" />}
                <motion.div
                  className="relative"
                  animate={event.phase === 'opening' ? { rotate: [0, -3, 3, -2, 0], y: [0, -8, 0] } : { scale: [1.25, 1] }}
                  transition={event.phase === 'opening' ? { duration: 1.3, repeat: Infinity } : { type: 'spring' }}
                >
                  <Chest open={event.phase === 'result'} className="w-72" />
                </motion.div>
              </div>
              {event.phase === 'opening' ? (
                <>
                  <p className="font-display text-4xl">{actor?.name}, 폰에서 보물 상자를 열어 주세요!</p>
                  <p className="font-display text-2xl text-[#7a5a3a]">다른 모둠은 점수일지 아이템일지 예측! 적중하면 +60</p>
                </>
              ) : (
                <Msg>{event.rewardLabel}</Msg>
              )}
              <Bets room={room} bets={event.bets ?? {}} winners={event.phase === 'result' ? event.betWinners : undefined} />
            </div>
          )}

          {event.type === 'minigame' && <TvMinigame room={room} ev={event} />}

          {event.type === 'offline' && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="slat p-7 w-full max-w-3xl rotate-[-1deg]">
                <div className="brass inline-block rounded-lg px-4 py-1 font-display text-xl">성공하면 +{event.mission.reward * (room.feverTime ? 2 : 1)}점</div>
                <h3 className="font-display text-5xl mt-3">{event.mission.title}</h3>
                <p className="font-display text-[28px] leading-snug mt-3 text-[#5a4030] break-keep">{event.mission.description}</p>
              </div>
              {event.phase === 'result' ? <Msg>{event.resultMessage}</Msg> : <p className="font-display text-2xl text-[#7a5a3a]">미션을 마치면 선생님이 판정해요</p>}
            </div>
          )}

          {event.type === 'island' && event.phase === 'escape_quiz' && event.quiz && (
            <>
              <div className="text-center font-display text-2xl text-[#0a738c]">🏝️ 정답을 맞히면 바로 탈출해서 주사위를 굴려요!</div>
              <Question text={event.quiz.question} />
              <Options options={event.quiz.options ?? []} />
            </>
          )}
          {event.type === 'island' && event.phase !== 'escape_quiz' && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="relative w-full max-w-2xl h-56 rounded-3xl overflow-hidden" style={{ background: 'linear-gradient(180deg,#a8e6ff 0%,#d8f5ff 55%,#2fb6d0 56%,#0b7f9e 100%)', boxShadow: 'inset 0 0 0 5px #fff6da' }}>
                <motion.div className="absolute left-[16%] bottom-6" animate={{ rotate: [0, 1.5, 0, -1.5, 0] }} transition={{ duration: 5, repeat: Infinity }}>
                  <TileIcon type="island" size={170} />
                </motion.div>
                <motion.div
                  className="absolute bottom-10 w-24"
                  initial={{ left: '34%' }}
                  animate={event.escaped ? { left: '88%', y: [0, -8, 0, -8, 0] } : { left: '30%', y: [0, -5, 0] }}
                  transition={event.escaped ? { duration: 3 } : { duration: 2.4, repeat: Infinity }}
                >
                  <Token src={actor?.avatar} color={actor?.color} />
                </motion.div>
              </div>
              <Msg>{event.resultMessage}</Msg>
            </div>
          )}

          {event.type === 'roulette' && <RouletteBody room={room} event={event} />}
        </div>
      </div>
      <div className="card-shine" />
    </motion.div>
  );
};

const Question: React.FC<{ text: string; tag?: string }> = ({ text, tag }) => (
  <div className="slat px-7 py-6 text-center">
    {tag && <span className="brass inline-block rounded-lg px-3 py-0.5 font-display text-lg mb-2">{tag}</span>}
    <p className="font-display text-[40px] leading-snug break-keep">{text}</p>
  </div>
);

const QuizBody: React.FC<{ room: RoomState; event: Extract<ActiveEvent, { type: 'quiz' }> }> = ({ room, event }) => {
  const actor = room.teams.find((t) => t.id === event.teamId);
  if (event.phase === 'choose_level' || !event.quiz) {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="font-display text-4xl">{actor?.name}, 문제 카드를 고르세요!</p>
        <div className="flex gap-10">
          {[
            { t: '쉬움', s: '객관식', p: QUIZ_POINTS.easy, c: '#1f9d4d', r: -5 },
            { t: '어려움', s: '넌센스 주관식', p: QUIZ_POINTS.hard, c: '#c62828', r: 5 },
          ].map((x) => (
            <motion.div key={x.t} initial={{ y: 80, rotate: 0, opacity: 0 }} animate={{ y: [0, -10, 0], rotate: x.r, opacity: 1 }} transition={{ y: { duration: 2.4, repeat: Infinity }, rotate: { type: 'spring' } }} className="card-frame !p-2.5 !rounded-3xl w-60">
              <div className="rounded-2xl px-4 py-7 text-white" style={{ background: `repeating-linear-gradient(135deg, rgba(255,255,255,.12) 0 10px, transparent 10px 20px), ${x.c}` }}>
                <div className="font-display text-5xl">{x.t}</div>
                <div className="font-display text-2xl mt-1">{x.s}</div>
                <div className="title-stamp font-display text-6xl mt-3">+{x.p.actor}</div>
                <div className="font-display text-xl mt-1">다른 모둠 +{x.p.other}</div>
              </div>
            </motion.div>
          ))}
        </div>
        {(actor?.quizStreak ?? 0) > 0 && <p className="font-display text-2xl text-[#c2410c]">🔥 {actor?.quizStreak}연속 정답 중! 또 맞히면 보너스</p>}
      </div>
    );
  }
  const quiz = event.quiz;
  const done = event.phase === 'result';
  return (
    <>
      <Question text={quiz.question} tag={quiz.inputType === 'text' ? `주관식 · ${quiz.category}` : quiz.category} />
      {quiz.inputType === 'text'
        ? done && (
            <div className="text-center">
              <div className="font-display text-2xl text-[#7a5a3a]">정답</div>
              <motion.div initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} className="title-stamp font-display text-7xl">
                {quiz.acceptedAnswers?.[0]}
              </motion.div>
            </div>
          )
        : <Options options={quiz.options ?? []} answer={done ? quiz.answerIndex : undefined} />}
      <TeamChips
        teams={room.teams}
        done={(id) => (done ? !!event.answers[id]?.correct : !!event.answers[id])}
        label={(id) => {
          const a = event.answers[id];
          if (!done) return a ? '냈어요' : '…';
          const sum = event.awards.filter((x) => x.teamId === id).reduce((n, x) => n + x.delta, 0);
          return a?.correct ? `⭕ +${sum}` : a ? `❌ ${a.text ?? ''}` : '—';
        }}
      />
      {done && <Msg>{event.resultMessage}</Msg>}
    </>
  );
};

const RpsBody: React.FC<{ room: RoomState; event: Extract<ActiveEvent, { type: 'rps' }> }> = ({ room, event }) => {
  const actor = room.teams.find((t) => t.id === event.teamId);
  const done = event.phase === 'result';
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (event.phase !== 'reveal') return;
    const iv = setInterval(() => setCycle((c) => c + 1), 130);
    return () => clearInterval(iv);
  }, [event.phase]);
  const seq: RpsChoice[] = ['rock', 'scissors', 'paper'];
  const side = (name: string, color: string, choice: RpsChoice | null, flip: boolean) => {
    const won = done && (flip ? event.outcome === 'lose' : event.outcome === 'win');
    return (
      <div className="relative flex-1 flex flex-col items-center gap-2">
        {won && <SunBurst className="w-[380px] h-[380px] top-0" />}
        <div className="relative wood-plate !rounded-xl px-6 py-1.5 font-display text-2xl" style={{ borderBottom: `6px solid ${color}` }}>{name}</div>
        <motion.div
          className="relative"
          animate={event.phase === 'reveal' ? { y: [0, -40, 0] } : done ? { x: flip ? [120, 0] : [-120, 0], scale: won ? 1.12 : 0.94 } : { y: [0, -6, 0] }}
          transition={event.phase === 'reveal' ? { duration: 0.5, repeat: Infinity } : done ? { type: 'spring', stiffness: 300, damping: 14 } : { duration: 2, repeat: Infinity }}
        >
          <Hand choice={done && choice ? choice : event.phase === 'reveal' ? seq[(cycle + (flip ? 1 : 0)) % 3] : 'rock'} flip={flip} className={`w-48 ${!done && !choice ? 'opacity-50' : ''}`} />
        </motion.div>
        <div className="relative font-display text-2xl">{done && choice ? HAND_LABEL[choice] : choice ? '준비 완료!' : '고르는 중...'}</div>
      </div>
    );
  };
  return (
    <>
      <div className="flex items-center">
        {side(actor?.name ?? '', actor?.color ?? '#f00', event.teamChoice, false)}
        <div className="flex flex-col items-center gap-2 px-4">
          <div className="title-stamp font-display text-7xl">{event.phase === 'reveal' ? '보!' : 'VS'}</div>
          {event.phase === 'choosing' && <Bets room={room} bets={event.bets} />}
        </div>
        {side('선생님', '#d9a441', event.teacherChoice, true)}
      </div>
      {done && <Msg>{event.resultMessage}</Msg>}
    </>
  );
};

const StealBody: React.FC<{ room: RoomState; event: Extract<ActiveEvent, { type: 'steal' }> }> = ({ room, event }) => {
  const actor = room.teams.find((t) => t.id === event.teamId);
  return (
    <>
      <p className="text-center font-display text-4xl">
        {event.phase === 'pick_card' ? '폰에서 찬스 카드 한 장을 고르세요!' : event.phase === 'pick_target' ? `${actor?.name}, 누구 점수를 가져올까요?` : '카드의 정체는...'}
      </p>
      {event.phase !== 'pick_target' && (
        <div className="flex justify-center gap-8 py-2">
          {event.cards.map((c, i) => {
            const picked = event.phase === 'result' && event.pickedCardIndex === i;
            return (
              <motion.div
                key={c.id}
                initial={{ y: 160, rotate: 0, opacity: 0 }}
                animate={{ y: picked ? -14 : 0, rotate: picked ? 0 : (i - 1) * 6, opacity: event.phase === 'result' && !picked ? 0.45 : 1, rotateY: picked ? 360 : 0, scale: picked ? 1.1 : 1 }}
                transition={{ delay: i * 0.1, type: 'spring', stiffness: 150, damping: 15 }}
                className="card-frame !p-2 !rounded-2xl w-44"
              >
                <div
                  className="rounded-xl h-56 flex flex-col items-center justify-center gap-2 text-white p-2 text-center"
                  style={{ background: picked ? '#fff6dc' : 'repeating-linear-gradient(45deg, rgba(255,255,255,.14) 0 8px, transparent 8px 16px), repeating-linear-gradient(-45deg, rgba(255,255,255,.14) 0 8px, transparent 8px 16px), linear-gradient(180deg,#8150dd,#4a1c99)' }}
                >
                  {picked ? (
                    <span className="font-display text-2xl text-[#3b2440] break-keep">{c.label}</span>
                  ) : (
                    <>
                      <TileIcon type="steal" size={84} />
                      <span className="font-display text-3xl">{i + 1}</span>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      {event.phase === 'pick_target' && (
        <>
          <div className="flex flex-wrap justify-center gap-5">
            {room.teams
              .filter((t) => t.id !== event.teamId)
              .map((t, i) => (
                <motion.div key={t.id} animate={{ x: [0, -4, 4, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.12 }} className="flex flex-col items-center w-32">
                  <Token src={t.avatar} color={t.color} className="w-24" />
                  <span className="font-display text-2xl truncate max-w-full">{t.name}</span>
                  <span className="font-display text-xl text-[#b83a0a]">{t.score}점</span>
                </motion.div>
              ))}
          </div>
          <p className="text-center font-display text-xl text-[#7a5a3a]">🛡️ 방어막을 가진 모둠은 자동으로 막아 내요</p>
        </>
      )}
      {event.phase === 'result' && <Msg>{event.resultMessage}</Msg>}
    </>
  );
};

const RouletteBody: React.FC<{ room: RoomState; event: Extract<ActiveEvent, { type: 'roulette' }> }> = ({ room, event }) => {
  const actor = room.teams.find((t) => t.id === event.teamId);
  const n = event.segments.length;
  const step = 360 / n;
  const spun = event.phase !== 'ready';
  const pt = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [200 + r * Math.cos(a), 200 + r * Math.sin(a)];
  };
  return (
    <div className="flex items-center justify-center gap-10">
      <div className="relative w-[430px] h-[430px] shrink-0">
        <div className="absolute inset-0 rounded-full brass shadow-2xl" />
        <div className="absolute inset-[14px] rounded-full bg-[#4a2008] shadow-[inset_0_6px_16px_rgba(0,0,0,0.8)]" />
        <motion.svg
          viewBox="0 0 400 400"
          className="absolute inset-[24px] w-[382px] h-[382px]"
          initial={false}
          animate={{ rotate: spun ? 360 * 6 - ((event.winningIndex ?? 0) * step + step / 2) : 0 }}
          transition={{ duration: spun ? 3.4 : 0, ease: [0.12, 0.8, 0.16, 1] }}
        >
          {event.segments.map((seg, i) => {
            const [x1, y1] = pt(196, i * step);
            const [x2, y2] = pt(196, (i + 1) * step);
            const words = seg.label.split(' ');
            return (
              <g key={seg.id}>
                <path d={`M200 200 L${x1} ${y1} A196 196 0 0 1 ${x2} ${y2} Z`} fill={seg.color} stroke="#fff3c4" strokeWidth="3" />
                <g transform={`rotate(${i * step + step / 2} 200 200)`} fill="#fff" fontFamily="Jua, sans-serif" fontSize="23" textAnchor="middle" stroke="rgba(0,0,0,.45)" strokeWidth="4" paintOrder="stroke">
                  {words.map((w, k) => (
                    <text key={k} x="200" y={46 + k * 25}>
                      {w}
                    </text>
                  ))}
                </g>
              </g>
            );
          })}
          <circle cx="200" cy="200" r="196" fill="url(#rshine)" />
          <defs>
            <radialGradient id="rshine" cx=".35" cy=".25" r=".9">
              <stop offset="0" stopColor="#fff" stopOpacity=".35" />
              <stop offset=".5" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity=".3" />
            </radialGradient>
          </defs>
        </motion.svg>
        {Array.from({ length: 16 }, (_, i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full bg-yellow-100"
            style={{ transform: `rotate(${i * 22.5}deg) translateY(-207px)`, boxShadow: '0 0 12px 3px #ffd23a' }}
            animate={{ opacity: event.phase === 'spinning' ? [1, 0.2, 1] : [1, 0.55, 1] }}
            transition={{ duration: event.phase === 'spinning' ? 0.35 : 1.6, repeat: Infinity, delay: (i % 2) * 0.17 }}
          />
        ))}
        <div className="absolute left-1/2 top-1/2 w-24 h-24 -ml-12 -mt-12 brass rounded-full flex items-center justify-center">
          <Token src={actor?.avatar} className="w-20" />
        </div>
        <motion.svg viewBox="0 0 60 70" className="absolute left-1/2 -top-5 w-14 -ml-7 drop-shadow-lg" animate={event.phase === 'spinning' ? { rotate: [0, -16, 0] } : { rotate: 0 }} transition={{ duration: 0.16, repeat: event.phase === 'spinning' ? 18 : 0 }}>
          <path d="M30 66 L8 24 Q4 4 30 4 Q56 4 52 24 Z" fill="#d62828" stroke="#fff3c4" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="30" cy="22" r="8" fill="#fff3c4" />
        </motion.svg>
      </div>
      <div className="flex-1 flex flex-col gap-4 text-center">
        {event.phase === 'ready' && (
          <>
            <div className="font-display text-5xl leading-tight">운명의 룰렛!</div>
            <p className="font-display text-3xl leading-snug">{actor?.name}, 폰에서 룰렛을 돌려 주세요</p>
            <p className="font-display text-2xl text-[#7a5a3a]">다른 모둠은 멈출 칸을 예측! 적중 +150</p>
          </>
        )}
        {event.phase === 'spinning' && <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 0.4, repeat: Infinity }} className="title-stamp font-display text-6xl">두구두구두구!</motion.div>}
        {event.phase === 'result' && <Msg>{event.resultMessage}</Msg>}
        <Bets room={room} bets={event.bets ?? {}} winners={event.phase === 'result' ? event.betWinners : undefined} />
      </div>
    </div>
  );
};
