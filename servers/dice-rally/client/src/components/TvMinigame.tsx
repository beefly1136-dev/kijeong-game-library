import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ActiveEvent, RoomState, Team } from '../types';
import { FOUR_COLORS, MINIGAME_INFO } from '../minigames';
import { SunBurst, Token } from './bits';
import { Chest, Gem, Owl } from './gameArt';

type Mg = Extract<ActiveEvent, { type: 'minigame' }>;
interface P {
  room: RoomState;
  ev: Mg;
}

/** 모둠별 준비 상태 칩 */
export const TeamChips: React.FC<{ teams: Team[]; done: (id: string) => boolean; label?: (id: string) => string }> = ({ teams, done, label }) => (
  <div className="flex flex-wrap justify-center gap-2.5">
    {teams.map((t) => (
      <div key={t.id} className={`slat pl-1.5 pr-3.5 py-1 flex items-center gap-2 ${done(t.id) ? 'on' : ''}`}>
        <Token src={t.avatar} color={t.color} className="w-10" />
        <span className="font-display text-xl max-w-[130px] truncate">{t.name}</span>
        <span className="font-display text-xl text-[#8a5a1a]">{label ? label(t.id) : done(t.id) ? '✔' : '…'}</span>
      </div>
    ))}
  </div>
);

/** 나무 트랙 위를 토큰이 달리는 경주판 */
const Track: React.FC<P & { tail?: (id: string) => React.ReactNode }> = ({ room, ev, tail }) => {
  const goal = ev.goal ?? 1;
  const many = room.teams.length > 6;
  return (
    <div className="wood-plate !rounded-3xl p-3 space-y-1.5 w-full">
      {room.teams.map((t) => {
        const n = ev.progress?.[t.id] ?? 0;
        const ms = ev.doneMs?.[t.id];
        const out = ev.memoryOut?.[t.id];
        return (
          <div key={t.id} className="flex items-center gap-3">
            <div className="w-28 font-display text-xl truncate text-right">{t.name}</div>
            <div className={`relative flex-1 ${many ? 'h-9' : 'h-12'} rounded-full bg-[#2c1508] shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]`}>
              <div
                className="absolute right-0 inset-y-0 w-9 rounded-r-full opacity-90"
                style={{ background: 'repeating-conic-gradient(#fff 0 25%, #222 0 50%) 0 0 / 12px 12px' }}
              />
              <motion.div
                className="absolute left-0 inset-y-1.5 rounded-full opacity-80"
                style={{ background: `linear-gradient(180deg, rgba(255,255,255,.5), transparent 45%), ${t.color}` }}
                animate={{ width: `${8 + (n / goal) * 88}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
              <motion.div
                className="absolute top-1/2 z-10"
                style={{ width: many ? 42 : 56, marginTop: many ? -21 : -28, marginLeft: many ? -21 : -28 }}
                animate={{ left: `${5 + (n / goal) * 89}%`, y: n > 0 && ms === undefined ? [0, -5, 0] : 0, opacity: out ? 0.45 : 1 }}
                transition={{ left: { type: 'spring', stiffness: 120, damping: 20 }, y: { duration: 0.25 } }}
              >
                <Token src={t.avatar} color={t.color} />
              </motion.div>
            </div>
            <div className="w-28 font-display text-xl text-amber-200">
              {ms !== undefined ? `🏁 ${(ms / 1000).toFixed(1)}초` : tail ? tail(t.id) : `${n} / ${goal}`}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Lamp: React.FC<{ on: boolean; color: string; size?: string }> = ({ on, color, size = 'w-28 h-28' }) => (
  <div
    className={`${size} rounded-full border-[7px] border-[#2a1406] transition-all duration-100`}
    style={{
      background: on ? `radial-gradient(circle at 35% 28%, #fff 0%, ${color} 45%)` : `radial-gradient(circle at 35% 28%, rgba(255,255,255,.35), transparent 45%), color-mix(in srgb, ${color} 38%, #1d120a)`,
      boxShadow: on ? `0 0 70px 18px ${color}` : 'inset 0 8px 16px rgba(0,0,0,.5)',
      transform: on ? 'scale(1.12)' : undefined,
    }}
  />
);

const Play: React.FC<P> = ({ room, ev }) => {
  switch (ev.gameKind) {
    case 'tap_relay':
      return (
        <>
          <p className="text-center font-display text-3xl">왼발! 오른발! 번갈아 눌러 100걸음</p>
          <Track room={room} ev={ev} />
        </>
      );
    case 'red_light':
      return (
        <div className="flex items-center gap-5">
          <div className="shrink-0 w-[250px] flex flex-col items-center gap-2">
            <Owl light={ev.light} className="w-52" />
            <div
              className="font-display text-3xl text-white rounded-2xl px-5 py-2 text-center w-full shadow-lg"
              style={{ background: ev.light === 'red' ? '#d62828' : ev.light === 'warn' ? '#e08a00' : '#1f9d4d' }}
            >
              {ev.light === 'red' ? '멈춰!!' : ev.light === 'warn' ? '...습니다' : '무궁화 꽃이'}
            </div>
          </div>
          <Track room={room} ev={ev} tail={(id) => `${ev.progress?.[id] ?? 0}걸음${ev.caught?.[id] ? ` 💥${ev.caught[id]}` : ''}`} />
        </div>
      );
    case 'quick_math':
    case 'odd_one':
      return (
        <>
          <p className="text-center font-display text-3xl">{ev.gameKind === 'quick_math' ? '폰에 나온 계산을 풀면 한 칸 전진!' : '다른 글자를 찾으면 한 칸 전진!'}</p>
          <Track room={room} ev={ev} />
        </>
      );
    case 'color_word':
      return (
        <>
          <div className="flex items-center justify-center gap-4 font-display text-3xl">
            <span>예)</span>
            <span className="slat px-6 py-1 text-5xl" style={{ color: FOUR_COLORS[1].hex }}>빨강</span>
            <span className="text-2xl leading-snug">
              잉크 색은 <b style={{ color: FOUR_COLORS[1].hex }}>파랑</b>
              <br />
              글자 뜻은 <b style={{ color: FOUR_COLORS[0].hex }}>빨강</b>
            </span>
          </div>
          <Track room={room} ev={ev} />
        </>
      );
    case 'memory':
      return (
        <>
          <div className="flex items-center justify-center gap-7 wood-plate !rounded-full px-10 py-5 self-center">
            {FOUR_COLORS.map((c, i) => (
              <Lamp key={i} on={ev.memoryLit === i} color={c.hex} />
            ))}
          </div>
          <p className="text-center font-display text-3xl">{ev.memoryStep === 'show' ? '눈으로 외우세요! 불이 6번 켜져요' : '이제 폰에서 같은 순서로 누르세요!'}</p>
          {ev.memoryStep === 'input' && (
            <Track room={room} ev={ev} tail={(id) => (ev.memoryOut?.[id] ? `${ev.progress?.[id] ?? 0}칸에서 끝` : `${ev.progress?.[id] ?? 0} / ${ev.goal}`)} />
          )}
        </>
      );
    case 'nunchi':
      return (
        <>
          <p className="text-center font-display text-3xl">나 혼자 고를 것 같은 보석은?</p>
          <GemRow room={room} ev={ev} />
          <TeamChips teams={room.teams} done={(id) => !!ev.nunchiChoices[id]} label={(id) => (ev.nunchiChoices[id] ? '골랐음' : '고민중')} />
        </>
      );
    case 'chosung':
      return (
        <>
          <div className="flex items-center justify-center gap-4">
            {[...(ev.chosung?.chosung ?? '')].map((c, i) => (
              <motion.div
                key={i}
                initial={{ rotateY: 180, y: -60 }}
                animate={{ rotateY: 0, y: 0 }}
                transition={{ delay: i * 0.2, type: 'spring', stiffness: 160 }}
                className="wood-plate w-32 h-32 flex items-center justify-center font-display text-[92px] leading-none text-amber-100"
              >
                {c}
              </motion.div>
            ))}
            <div className="ml-3 font-display text-2xl leading-snug">
              국어사전에 있는
              <br />두 글자 낱말을 쓰세요
            </div>
          </div>
          <TeamChips teams={room.teams} done={() => false} label={(id) => `${ev.chosungSubmissions.filter((s) => s.teamId === id).length}개`} />
          <div className="flex flex-wrap justify-center gap-2 max-h-40 overflow-hidden">
            <AnimatePresence>
              {ev.chosungSubmissions.slice(0, 21).map((s) => (
                <motion.span
                  key={s.id}
                  layout
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="slat px-4 py-1 font-display text-2xl"
                  style={{ borderBottom: `5px solid ${room.teams.find((t) => t.id === s.teamId)?.color}` }}
                >
                  {s.word}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </>
      );
    case 'timing':
      return (
        <>
          <p className="text-center font-display text-4xl">
            목표 시간 <b className="text-[#c2410c]">{ev.timingTarget}.00초</b>
          </p>
          <div className="self-center brass w-64 h-64 rounded-full p-5">
            <div className="w-full h-full rounded-full bg-[#fffaf0] shadow-[inset_0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center relative">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} className="absolute w-1.5 h-4 bg-[#3b2440] rounded" style={{ transform: `rotate(${i * 30}deg) translateY(-92px)` }} />
              ))}
              <span className="font-display text-7xl text-[#3b2440]">?</span>
            </div>
          </div>
          <TeamChips teams={room.teams} done={(id) => ev.timingPresses?.[id] !== undefined} label={(id) => (ev.timingPresses?.[id] !== undefined ? '멈춤!' : '세는 중')} />
        </>
      );
    case 'number_guess': {
      const all = Object.values(ev.guesses ?? {}).flat();
      const lo = Math.max(0, ...all.filter((g) => g.hint === 'up').map((g) => g.n));
      const hi = Math.min(101, ...all.filter((g) => g.hint === 'down').map((g) => g.n));
      return (
        <>
          <p className="text-center font-display text-4xl">
            비밀 숫자는 <b className="text-[#c2410c]">{lo + 1}</b> 부터 <b className="text-[#c2410c]">{hi - 1}</b> 사이!
          </p>
          <div className="wood-plate !rounded-full h-20 px-10 flex items-center">
            <div className="relative flex-1 h-7 rounded-full bg-[#2c1508] shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
              <motion.div className="absolute inset-y-1 rounded-full bg-gradient-to-b from-yellow-200 to-amber-500" animate={{ left: `${lo}%`, right: `${101 - hi}%` }} />
              {room.teams.flatMap((t) =>
                (ev.guesses?.[t.id] ?? []).slice(-1).map((g) => (
                  <motion.div key={t.id} className="absolute top-1/2 w-12 -mt-6 -ml-6" animate={{ left: `${g.n}%` }} initial={{ left: '50%' }}>
                    <Token src={t.avatar} color={t.color} />
                  </motion.div>
                ))
              )}
            </div>
          </div>
          <TeamChips
            teams={room.teams}
            done={() => false}
            label={(id) => {
              const g = (ev.guesses?.[id] ?? []).slice(-1)[0];
              return g ? `${g.n} ${g.hint === 'up' ? '⬆ 업' : '⬇ 다운'}` : '—';
            }}
          />
        </>
      );
    }
    case 'balance':
      return (
        <>
          <Scale room={room} ev={ev} />
          <TeamChips teams={room.teams} done={(id) => !!ev.balanceVotes?.[id]} label={(id) => (ev.balanceVotes?.[id] ? '골랐음' : '고민중')} />
        </>
      );
    case 'lucky_box':
      return (
        <>
          <p className="text-center font-display text-3xl">먼저 찜한 모둠이 임자! 폰에서 상자를 고르세요</p>
          <Boxes room={room} ev={ev} />
        </>
      );
    case 'cave':
      return <Cave room={room} ev={ev} />;
    case 'ox_quiz':
      return <Ox room={room} ev={ev} />;
  }
};

const GemRow: React.FC<P> = ({ room, ev }) => (
  <div className="flex justify-center items-end gap-4">
    {(ev.gems ?? []).map((v, i) => {
      const owners = ev.phase === 'result' ? room.teams.filter((t) => ev.nunchiChoices[t.id] === i + 1) : [];
      const clash = owners.length > 1;
      return (
        <div key={i} className="flex flex-col items-center w-[128px]">
          <div className="flex -space-x-4 h-14 items-end">
            {owners.map((t, k) => (
              <motion.div
                key={t.id}
                initial={{ y: -90, opacity: 0 }}
                animate={clash ? { y: 0, opacity: 0.75, x: [0, k % 2 ? 10 : -10, 0], rotate: k % 2 ? 14 : -14 } : { y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + i * 0.22, type: 'spring', stiffness: 260 }}
              >
                <Token src={t.avatar} color={t.color} className="w-12" />
              </motion.div>
            ))}
          </div>
          <motion.div animate={ev.phase === 'playing' ? { y: [0, -9, 0] } : {}} transition={{ duration: 2, repeat: Infinity, delay: i * 0.25 }} className={clash ? 'grayscale opacity-60' : ''}>
            <Gem i={i} className="w-24" />
          </motion.div>
          <div className="wood-plate !rounded-xl px-4 py-1 font-display text-2xl text-amber-100">{v}점</div>
          {ev.phase === 'result' && <div className="font-display text-xl mt-1 text-[#c2410c]">{clash ? '충돌!' : owners.length ? '획득!' : ''}</div>}
        </div>
      );
    })}
  </div>
);

const Scale: React.FC<P> = ({ room, ev }) => {
  const votes = ev.balanceVotes ?? {};
  const shown = ev.phase === 'result';
  const side = (s: 'a' | 'b') => room.teams.filter((t) => votes[t.id] === s);
  const tilt = shown ? Math.max(-9, Math.min(9, (side('b').length - side('a').length) * 3.5)) : 0;
  const pan = (s: 'a' | 'b') => (
    <motion.div className="flex-1 flex flex-col items-center" animate={{ y: s === 'a' ? -tilt * 2 : tilt * 2 }} transition={{ type: 'spring', stiffness: 60, damping: 9 }}>
      <div
        className="w-full rounded-3xl px-4 py-6 min-h-[150px] flex flex-col items-center justify-center gap-3 text-white font-display text-4xl text-center shadow-xl"
        style={{ background: s === 'a' ? 'linear-gradient(180deg,#4a93ea,#1c55b0)' : 'linear-gradient(180deg,#f06464,#b92525)', boxShadow: 'inset 0 3px 0 rgba(255,255,255,.4), 0 6px 0 rgba(60,20,0,.5)' }}
      >
        {s === 'a' ? ev.balance?.a : ev.balance?.b}
        {shown && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {side(s).map((t, i) => (
              <motion.div key={t.id} initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.12, type: 'spring' }}>
                <Token src={t.avatar} color={t.color} className="w-12" />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
  return (
    <div className="relative px-6 py-5">
      <div className="flex gap-10 items-center">
        {pan('a')}
        <div className="font-display text-5xl text-[#c2410c]">{shown ? `${side('a').length} : ${side('b').length}` : 'VS'}</div>
        {pan('b')}
      </div>
      <p className="text-center font-display text-2xl mt-4">{shown ? '' : '더 많은 모둠이 고를 것 같은 쪽을 고르세요!'}</p>
    </div>
  );
};

const Boxes: React.FC<P> = ({ room, ev }) => (
  <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
    {Array.from({ length: ev.boxCount ?? 6 }, (_, i) => {
      const owner = room.teams.find((t) => ev.boxPicks?.[t.id] === i);
      const v = ev.boxValues?.[i];
      const open = v !== undefined && v !== null;
      return (
        <motion.div key={i} className="relative w-[150px] flex flex-col items-center" animate={owner && !open ? { scale: [1, 1.12, 1] } : {}}>
          <Chest open={open} className="w-32" tint={owner?.color} />
          {open && (
            <motion.div
              initial={{ y: 30, scale: 0 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ delay: 0.25 + i * 0.1, type: 'spring', stiffness: 300, damping: 14 }}
              className={`absolute top-1 title-stamp font-display text-4xl ${v < 0 ? 'hue-rotate-[-40deg] saturate-200' : ''}`}
            >
              {v > 0 ? `+${v}` : v === 0 ? '꽝' : v}
            </motion.div>
          )}
          <div className={`slat px-3 py-0.5 -mt-1 font-display text-lg flex items-center gap-1.5 max-w-full ${owner ? 'on' : ''}`}>
            {owner ? <><Token src={owner.avatar} className="w-7" /><span className="truncate">{owner.name}</span></> : `${i + 1}번`}
          </div>
        </motion.div>
      );
    })}
  </div>
);

const Cave: React.FC<P> = ({ room, ev }) => {
  const reveal = ev.caveStep === 'reveal';
  const inside = room.teams.filter((t) => ev.caveIn?.includes(t.id));
  return (
    <div className="grid grid-cols-[1fr_240px] gap-4">
      <div
        className="relative rounded-3xl p-5 min-h-[320px] flex flex-col items-center justify-between overflow-hidden text-white"
        style={{ background: 'radial-gradient(ellipse at 50% 60%, #6b4a2c 0%, #3a2517 48%, #150b06 100%)', boxShadow: 'inset 0 0 60px #000, 0 0 0 5px #8a6a45' }}
      >
        <div className="font-display text-2xl text-amber-200">
          {(ev.caveRound ?? 0) + 1}번째 방 · 함정 확률 <b className={(ev.caveRisk ?? 0) > 0.25 ? 'text-rose-400' : ''}>{Math.round((ev.caveRisk ?? 0) * 100)}%</b>
        </div>
        <AnimatePresence mode="wait">
          {reveal && ev.caveCard ? (
            <motion.div key={`r${ev.caveRound}`} initial={{ rotateY: 180, scale: 0.5 }} animate={{ rotateY: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 140 }} className="relative flex flex-col items-center">
              {ev.caveCard.kind === 'gem' ? (
                <>
                  <SunBurst className="w-72 h-72 -top-16" />
                  <Gem i={ev.caveRound ?? 0} className="relative w-28" />
                  <div className="relative title-stamp font-display text-6xl">+{ev.caveCard.value}</div>
                </>
              ) : (
                <>
                  <motion.div animate={{ x: [0, -14, 14, -8, 0] }} className="text-[110px] leading-none">🪨</motion.div>
                  <div className="font-display text-5xl text-rose-400">와르르! 함정이다!</div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div key={`c${ev.caveRound}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
              <div className="font-display text-2xl text-amber-100">지금까지 모인 보물</div>
              <div className="title-stamp font-display text-8xl leading-none">{ev.cavePot ?? 0}</div>
              <div className="font-display text-3xl mt-2">{ev.caveStep === 'choose' ? '더 깊이? 챙겨 나가기?' : '모두 무사히 나갔어요!'}</div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex gap-2 min-h-[60px]">
          <AnimatePresence>
            {inside.map((t) => (
              <motion.div key={t.id} layout exit={{ x: 220, opacity: 0 }} className="relative">
                <Token src={t.avatar} color={t.color} className="w-14" />
                {ev.caveChoice?.[t.id] && !reveal && <span className="absolute -top-1 -right-1 bg-emerald-500 rounded-full w-5 h-5 text-xs flex items-center justify-center">✔</span>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <div className="slat p-3 flex flex-col gap-2">
        <div className="font-display text-2xl text-center">챙겨 나온 보물</div>
        {room.teams
          .filter((t) => ev.caveBank?.[t.id] !== undefined)
          .map((t) => (
            <motion.div key={t.id} initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-2 font-display text-xl">
              <Token src={t.avatar} color={t.color} className="w-10" />
              <span className="flex-1 truncate">{t.name}</span>
              <span className="text-[#c2410c]">{ev.caveBank?.[t.id]}</span>
            </motion.div>
          ))}
      </div>
    </div>
  );
};

const Ox: React.FC<P> = ({ room, ev }) => {
  const reveal = ev.oxStep === 'reveal';
  const half = (v: boolean) => {
    const right = reveal && ev.oxTruth === v;
    const wrong = reveal && ev.oxTruth !== v;
    return (
      <motion.div
        animate={{ scale: right ? 1.04 : wrong ? 0.95 : 1, opacity: wrong ? 0.55 : 1 }}
        className="relative flex-1 rounded-3xl min-h-[190px] flex flex-col items-center justify-center gap-2 overflow-hidden"
        style={{ background: v ? 'linear-gradient(180deg,#5aa2f2,#1c55b0)' : 'linear-gradient(180deg,#f37a6e,#b92525)', boxShadow: 'inset 0 3px 0 rgba(255,255,255,.4), 0 6px 0 rgba(60,20,0,.5)' }}
      >
        {right && <SunBurst className="w-[420px] h-[420px]" color="rgba(255,240,150,.55)" />}
        <div className="relative font-display text-[110px] leading-none text-white drop-shadow-[0_5px_0_rgba(0,0,0,0.35)]">{v ? 'O' : 'X'}</div>
        <div className="relative flex flex-wrap justify-center gap-1 min-h-[52px]">
          {reveal &&
            room.teams
              .filter((t) => ev.oxPicks?.[t.id] === v)
              .map((t, i) => (
                <motion.div key={t.id} initial={{ y: 80, opacity: 0 }} animate={{ y: right ? [0, -14, 0] : 0, opacity: 1 }} transition={{ delay: i * 0.07 }}>
                  <Token src={t.avatar} color={t.color} className="w-12" />
                </motion.div>
              ))}
        </div>
      </motion.div>
    );
  };
  return (
    <>
      <motion.div key={ev.oxRound} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="slat px-6 py-5 text-center">
        <div className="font-display text-xl text-[#8a5a1a]">
          {(ev.oxRound ?? 0) + 1} / {ev.oxTotal} 번째 문장
        </div>
        <div className="font-display text-[40px] leading-tight">{ev.oxQuestion}</div>
      </motion.div>
      <div className="flex gap-5">
        {half(true)}
        {half(false)}
      </div>
      <TeamChips
        teams={room.teams}
        done={(id) => !reveal && ev.oxPicks?.[id] !== undefined}
        label={(id) => (reveal ? `${ev.oxScores?.[id] ?? 0}점` : ev.oxPicks?.[id] !== undefined ? '골랐음' : '…')}
      />
    </>
  );
};

/** 결과: 게임별 정답 공개 + 전 모둠 순위 */
const Result: React.FC<P> = ({ room, ev }) => (
  <div className="flex flex-col gap-3">
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }} className="ribbon self-center rounded-2xl px-8 py-2.5 font-display text-[32px] leading-tight text-center">
      {ev.resultMessage}
    </motion.div>
    {ev.gameKind === 'nunchi' && <GemRow room={room} ev={ev} />}
    {ev.gameKind === 'balance' && <Scale room={room} ev={ev} />}
    {ev.gameKind === 'lucky_box' && <Boxes room={room} ev={ev} />}
    {ev.gameKind === 'ox_quiz' && (
      <div className="grid gap-1.5">
        {(ev.oxHistory ?? []).map((q, i) => (
          <div key={i} className="slat px-4 py-1 flex items-center gap-3 font-display text-xl">
            <span className={`text-3xl w-8 text-center ${q.a ? 'text-[#1c55b0]' : 'text-[#b92525]'}`}>{q.a ? 'O' : 'X'}</span>
            {q.q}
          </div>
        ))}
      </div>
    )}
    {!['nunchi', 'balance', 'lucky_box'].includes(ev.gameKind) || room.teams.length <= 4 ? (
      <div className={`grid gap-2 ${ev.rankings.length > 3 ? 'grid-cols-2' : 'grid-cols-1 max-w-2xl w-full self-center'}`}>
        {ev.rankings.map((r, i) => {
          const t = room.teams.find((x) => x.id === r.teamId);
          if (!t) return null;
          return (
            <motion.div
              key={r.teamId}
              initial={{ x: i % 2 ? 60 : -60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.25 + i * 0.12, type: 'spring', stiffness: 240, damping: 20 }}
              className={`slat px-3 py-1.5 flex items-center gap-3 ${r.detail.startsWith('1위') ? 'on' : ''}`}
              style={{ borderLeft: `7px solid ${t.color}` }}
            >
              <Token src={t.avatar} color={t.color} className="w-12 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-display text-2xl leading-tight truncate">{t.name}</div>
                <div className="text-base font-bold text-[#7a5a3a] truncate">{r.detail}</div>
              </div>
              <span className={`font-display text-3xl shrink-0 ${r.delta > 0 ? 'text-[#15803d]' : r.delta < 0 ? 'text-[#b91c1c]' : 'text-[#a08a6a]'}`}>
                {r.delta > 0 ? `+${r.delta}` : r.delta}
              </span>
            </motion.div>
          );
        })}
      </div>
    ) : null}
  </div>
);

export const TvMinigame: React.FC<P> = ({ room, ev }) => {
  const info = MINIGAME_INFO[ev.gameKind];
  if (ev.phase === 'ready' || ev.phase === 'countdown') {
    return (
      <div className="relative flex flex-col items-center gap-5 text-center">
        <motion.div initial={{ rotateY: 180, scale: 0.4 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} className="brass w-36 h-36 rounded-full flex items-center justify-center text-[80px]">
          {info.icon}
        </motion.div>
        <h3 className="font-display text-6xl leading-none">{info.title}</h3>
        <div className="grid grid-cols-3 gap-4 w-full max-w-[860px]">
          {info.steps.map((s, i) => (
            <motion.div key={i} initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.15 }} className="slat p-4 pt-3">
              <div className="brass inline-flex w-10 h-10 rounded-full items-center justify-center font-display text-2xl">{i + 1}</div>
              <div className="font-display text-2xl leading-snug mt-2 break-keep">{s}</div>
            </motion.div>
          ))}
        </div>
        <div className="font-display text-2xl text-[#8a5a1a]">🏆 {info.prize}{room.feverTime ? ' · 피버라서 2배!' : ''}</div>
        {ev.phase === 'countdown' && (
          <div className="absolute -inset-8 rounded-2xl bg-[#2a1406]/80 flex items-center justify-center z-10">
            <motion.div key={ev.countdown} initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }} className="title-stamp font-display text-[260px] leading-none">
              {ev.countdown || '시작!'}
            </motion.div>
          </div>
        )}
      </div>
    );
  }
  return <div className="flex flex-col gap-4">{ev.phase === 'playing' ? <Play room={room} ev={ev} /> : <Result room={room} ev={ev} />}</div>;
};
