import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { ActiveEvent, MinigamePayload, RoomState, Team } from '../types';
import { FOUR_COLORS, MINIGAME_INFO } from '../minigames';
import { socket } from '../socket';
import { Chest, Gem, Owl } from './gameArt';
import { TimeBar } from './bits';

type Mg = Extract<ActiveEvent, { type: 'minigame' }>;
interface P {
  room: RoomState;
  ev: Mg;
  me: Team;
  send: (p: MinigamePayload) => void;
}

const buzz = (ms: number | number[]) => navigator.vibrate?.(ms);

const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`paper-card p-4 text-center ${className}`}>{children}</div>
);

/** 걸음 수를 모아 0.15초마다 보냅니다(연타마다 보내면 여러 폰에서 밀립니다). */
function useSteps(send: P['send']) {
  const acc = useRef(0);
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const flush = () => {
      if (acc.current > 0) sendRef.current({ steps: acc.current });
      acc.current = 0;
    };
    const iv = setInterval(flush, 150);
    return () => {
      clearInterval(iv);
      flush();
    };
  }, []);
  return () => {
    acc.current += 1;
  };
}

const Progress: React.FC<{ n: number; goal: number; color: string; unit?: string }> = ({ n, goal, color, unit = '' }) => (
  <div>
    <div className="flex justify-between font-display text-xl mb-1">
      <span>{n}{unit}</span>
      <span>🏁 {goal}{unit}</span>
    </div>
    <div className="h-6 rounded-full bg-[#3a1d09] p-1 shadow-inner">
      <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(180deg, rgba(255,255,255,.5), transparent 50%), ${color}` }} animate={{ width: `${Math.max(5, (n / goal) * 100)}%` }} transition={{ duration: 0.15 }} />
    </div>
  </div>
);

const Done: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => (
  <Panel className="py-8">
    <div className="font-display text-3xl leading-snug">{text}</div>
    {sub && <div className="font-display text-xl text-[#7a5a3a] mt-2">{sub}</div>}
  </Panel>
);

const FootRace: React.FC<P> = ({ ev, me, send }) => {
  const step = useSteps(send);
  const [foot, setFoot] = useState<'L' | 'R'>('L');
  const [slip, setSlip] = useState(0);
  const n = ev.progress?.[me.id] ?? 0;
  if (ev.doneMs?.[me.id] !== undefined) return <Done text="🏁 결승선 통과!" sub={`${(ev.doneMs[me.id] / 1000).toFixed(1)}초`} />;
  const press = (f: 'L' | 'R') => {
    if (f !== foot) {
      setSlip((s) => s + 1);
      return;
    }
    buzz(12);
    step();
    setFoot(f === 'L' ? 'R' : 'L');
  };
  return (
    <>
      <Panel><Progress n={n} goal={ev.goal ?? 100} color={me.color} unit="걸음" /></Panel>
      <motion.div key={slip} animate={slip ? { x: [0, -8, 8, 0] } : {}} transition={{ duration: 0.2 }} className="grid grid-cols-2 gap-3">
        {(['L', 'R'] as const).map((f) => (
          <button
            key={f}
            onPointerDown={() => press(f)}
            className={`btn-toy h-64 rounded-[2rem] font-display text-4xl select-none touch-none flex flex-col items-center justify-center gap-2 ${foot === f ? 'text-[#3a1f06]' : 'text-white/70'}`}
            style={{ background: foot === f ? 'linear-gradient(180deg,#ffe27a,#f29c1f)' : 'linear-gradient(180deg,#7a6a5c,#4b3d33)' }}
          >
            <span className="text-7xl" style={{ transform: f === 'L' ? 'scaleX(-1)' : undefined }}>👟</span>
            {f === 'L' ? '왼발' : '오른발'}
          </button>
        ))}
      </motion.div>
    </>
  );
};

const RedLight: React.FC<P> = ({ ev, me, send }) => {
  const step = useSteps(send);
  const redSince = useRef(0);
  const [caught, setCaught] = useState(0);
  const red = ev.light === 'red';
  useEffect(() => {
    redSince.current = red ? Date.now() : 0;
  }, [red]);
  const n = ev.progress?.[me.id] ?? 0;
  if (ev.doneMs?.[me.id] !== undefined) return <Done text="🏁 부엉이를 통과했어요!" sub={`${(ev.doneMs[me.id] / 1000).toFixed(1)}초`} />;
  const press = () => {
    if (red) {
      // 신호가 막 바뀐 순간의 손놀림은 봐줍니다.
      if (Date.now() - redSince.current < 320) return;
      send({ foul: true });
      buzz([80, 40, 120]);
      setCaught((c) => c + 1);
      return;
    }
    buzz(10);
    step();
  };
  return (
    <>
      <Panel><Progress n={n} goal={ev.goal ?? 70} color={me.color} unit="걸음" /></Panel>
      <motion.button
        key={caught}
        initial={caught ? { x: -12 } : false}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 900, damping: 8 }}
        onPointerDown={press}
        className="btn-toy w-full h-72 rounded-[2.5rem] text-white font-display text-5xl select-none touch-none flex flex-col items-center justify-center"
        style={{ background: red ? 'linear-gradient(180deg,#f05252,#a31515)' : ev.light === 'warn' ? 'linear-gradient(180deg,#ffc94a,#d97b00)' : 'linear-gradient(180deg,#45d17a,#14803d)' }}
      >
        <Owl light={ev.light} className="w-32" />
        {red ? '멈춰!!' : ev.light === 'warn' ? '깬다...!' : '지금 걸어요!'}
      </motion.button>
      {(ev.caught?.[me.id] ?? 0) > 0 && <p className="text-center font-display text-lg text-amber-200">들킨 횟수 {ev.caught?.[me.id]}번 (한 번에 12걸음 뒤로)</p>}
    </>
  );
};

/** 계산·색깔·다른 글자: 한 문제씩 풀고, 틀리면 1초 멈춤 */
const Race: React.FC<P> = ({ ev, me, send }) => {
  const at = ev.progress?.[me.id] ?? 0;
  const goal = ev.goal ?? 1;
  const [locked, setLocked] = useState(false);
  const [input, setInput] = useState('');
  const waiting = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const [flash, setFlash] = useState(0);
  const prev = useRef(at);

  useEffect(() => {
    if (at > prev.current) {
      setFlash((f) => f + 1);
      buzz(30);
      clearTimeout(timer.current);
      setLocked(false);
    }
    prev.current = at;
    waiting.current = null;
    setInput('');
  }, [at]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const answer = (v: number) => {
    if (locked || waiting.current !== null) return;
    waiting.current = v;
    send({ solve: v });
    // 답장이 안 오면 다시 누를 수 있게 풉니다.
    timer.current = setTimeout(() => (waiting.current = null), 2500);
  };
  const wrongs = ev.wrongs?.[me.id] ?? 0;
  useEffect(() => {
    if (wrongs === 0) return;
    clearTimeout(timer.current);
    setLocked(true);
    setInput('');
    buzz([60, 40, 60]);
    timer.current = setTimeout(() => {
      waiting.current = null;
      setLocked(false);
    }, 950);
  }, [wrongs]);

  if (at >= goal) return <Done text={`🎉 ${goal}문제 완주!`} sub={`${((ev.doneMs?.[me.id] ?? 0) / 1000).toFixed(1)}초 · 다른 모둠을 기다려요`} />;
  const p = ev.problems?.[at];
  if (!p) return null;
  return (
    <>
      <div className="flex gap-1.5">
        {Array.from({ length: goal }, (_, i) => (
          <div key={i} className={`flex-1 h-3 rounded-full ${i < at ? 'bg-gradient-to-b from-yellow-200 to-amber-500' : 'bg-black/40'}`} />
        ))}
      </div>
      <motion.div key={flash} initial={flash ? { scale: 0.92 } : false} animate={{ scale: 1 }} className="relative space-y-3">
        {p.kind === 'math' && (
          <>
            <Panel><div className="font-display text-6xl">{p.q}</div><div className="mt-2 h-16 rounded-xl bg-white shadow-inner font-display text-5xl flex items-center justify-center">{input || <span className="text-[#cbb891]">?</span>}</div></Panel>
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '확인'].map((k) => (
                <button
                  key={k}
                  onPointerDown={() => {
                    if (locked) return;
                    if (k === '←') setInput((s) => s.slice(0, -1));
                    else if (k === '확인') input && answer(Number(input));
                    else setInput((s) => (s + k).slice(0, 3));
                  }}
                  className={`btn-toy h-[62px] rounded-2xl font-display text-3xl touch-manipulation ${k === '확인' ? 'bg-emerald-500 text-white' : k === '←' ? 'bg-stone-400 text-stone-900' : 'bg-[#fff3d2] text-[#3b2440]'}`}
                >
                  {k}
                </button>
              ))}
            </div>
          </>
        )}
        {p.kind === 'color' && (
          <>
            <Panel className="py-6">
              <div className="font-display text-2xl">
                {p.ask === 'ink' ? <><b className="bg-[#3b2440] text-white rounded-lg px-2">잉크 색</b>은 무엇?</> : <><b className="bg-[#c2410c] text-white rounded-lg px-2">글자 뜻</b>은 무엇?</>}
              </div>
              <div className="font-display text-8xl mt-2" style={{ color: FOUR_COLORS[p.ink].hex }}>{FOUR_COLORS[p.word].name}</div>
            </Panel>
            <div className="grid grid-cols-2 gap-3">
              {FOUR_COLORS.map((c, i) => (
                <button key={i} onPointerDown={() => answer(i)} className="btn-toy h-24 rounded-2xl touch-manipulation font-display text-3xl text-white [text-shadow:0_2px_3px_rgba(0,0,0,.6)]" style={{ background: c.hex }}>
                  {c.name}
                </button>
              ))}
            </div>
          </>
        )}
        {p.kind === 'odd' && (
          <Panel className="!p-3">
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${p.cols}, 1fr)` }}>
              {p.cells.map((c, i) => (
                <button key={`${at}-${i}`} onPointerDown={() => answer(i)} className="slat aspect-square font-display text-[34px] leading-none touch-manipulation text-[#3b2440]">
                  {c}
                </button>
              ))}
            </div>
          </Panel>
        )}
        {locked && (
          <div className="absolute inset-0 rounded-3xl bg-[#7a1212]/85 flex items-center justify-center font-display text-5xl text-white">땡! 잠깐 멈춤</div>
        )}
      </motion.div>
    </>
  );
};

const Memory: React.FC<P> = ({ ev, me, send }) => {
  const [hit, setHit] = useState<{ i: number; n: number }>({ i: -1, n: 0 });
  const n = ev.progress?.[me.id] ?? 0;
  if (ev.memoryStep === 'show') return <Done text="👀 TV를 보세요!" sub="불이 켜지는 순서를 외우세요" />;
  if (ev.memoryOut?.[me.id]) return <Done text="앗, 틀렸어요!" sub={`${n}칸까지 기억했어요`} />;
  if (n >= (ev.goal ?? 6)) return <Done text="🎉 완벽하게 기억!" sub={`${((ev.doneMs?.[me.id] ?? 0) / 1000).toFixed(1)}초`} />;
  return (
    <>
      <Panel className="!py-3">
        <div className="font-display text-2xl">같은 순서로 누르세요 ({n}/{ev.goal})</div>
        <div className="flex justify-center gap-2 mt-2">
          {Array.from({ length: ev.goal ?? 6 }, (_, i) => <span key={i} className={`w-6 h-6 rounded-full ${i < n ? 'brass' : 'bg-[#3b2440]/20'}`} />)}
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-4">
        {FOUR_COLORS.map((c, i) => (
          <motion.button
            key={i}
            onPointerDown={() => {
              buzz(20);
              setHit((h) => ({ i, n: h.n + 1 }));
              send({ light: i });
            }}
            animate={hit.i === i ? { filter: ['brightness(2)', 'brightness(1)'] } : {}}
            transition={{ duration: 0.3 }}
            className="btn-toy aspect-square rounded-full touch-manipulation"
            style={{ background: `radial-gradient(circle at 35% 28%, rgba(255,255,255,.85), transparent 40%), ${c.hex}` }}
            aria-label={c.name}
          />
        ))}
      </div>
    </>
  );
};

const Timing: React.FC<P> = ({ ev, me, send, room }) => {
  // 폰의 시계로 재서 네트워크 지연이 기록에 섞이지 않게 합니다. 일시정지 시간은 뺍니다.
  const start = useRef(performance.now());
  const pausedAt = useRef<number | null>(null);
  const [now, setNow] = useState(performance.now());
  const [mine, setMine] = useState<number | null>(null);
  useEffect(() => {
    if (room.paused) pausedAt.current = performance.now();
    else if (pausedAt.current !== null) {
      start.current += performance.now() - pausedAt.current;
      pausedAt.current = null;
    }
  }, [room.paused]);
  useEffect(() => {
    const iv = setInterval(() => setNow(performance.now()), 60);
    return () => clearInterval(iv);
  }, []);
  const pressed = ev.timingPresses?.[me.id] ?? mine;
  const t = (now - start.current) / 1000;
  return (
    <>
      <Panel>
        <div className="font-display text-2xl">목표 <b className="text-[#c2410c]">{ev.timingTarget}.00초</b></div>
        <div className="font-display text-7xl tabular-nums">{pressed !== null && pressed !== undefined ? (pressed / 1000).toFixed(2) : t < 2 ? t.toFixed(1) : '?.??'}</div>
      </Panel>
      <button
        disabled={pressed !== null && pressed !== undefined}
        onPointerDown={() => {
          if (room.paused || (pressed !== null && pressed !== undefined)) return;
          const ms = performance.now() - start.current;
          setMine(ms);
          buzz(40);
          send({ stopMs: ms });
        }}
        className="btn-toy w-72 h-72 rounded-full mx-auto block font-display text-6xl text-white touch-manipulation disabled:grayscale"
        style={{ background: 'radial-gradient(circle at 35% 28%, #ff9a9a, #d62828 45%, #8d1010)' }}
      >
        {pressed !== null && pressed !== undefined ? '멈춤!' : 'STOP'}
      </button>
    </>
  );
};

const UpDown: React.FC<P> = ({ ev, me, send }) => {
  const all = Object.values(ev.guesses ?? {}).flat();
  const lo = Math.max(1, ...all.filter((g) => g.hint === 'up').map((g) => g.n + 1));
  const hi = Math.min(100, ...all.filter((g) => g.hint === 'down').map((g) => g.n - 1));
  const mine = ev.guesses?.[me.id] ?? [];
  const last = mine[mine.length - 1];
  const [v, setV] = useState(50);
  const [wait, setWait] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const val = Math.max(lo, Math.min(hi, v));
  return (
    <>
      <Panel>
        <div className="font-display text-2xl">{last ? `${last.n}보다 ${last.hint === 'up' ? '⬆ 커요 (업)' : '⬇ 작아요 (다운)'}` : '비밀 숫자를 찾아라!'}</div>
        <div className="font-display text-lg text-[#7a5a3a]">남은 범위 {lo} ~ {hi}</div>
        <div className="font-display text-8xl leading-none mt-2 tabular-nums">{val}</div>
        <input type="range" min={lo} max={hi} value={val} onChange={(e) => setV(Number(e.target.value))} className="w-full mt-4 h-8 accent-amber-600" />
      </Panel>
      <div className="grid grid-cols-4 gap-2">
        {[-10, -1, 1, 10].map((d) => (
          <button key={d} onClick={() => setV(Math.max(lo, Math.min(hi, val + d)))} className="btn-toy h-14 rounded-2xl bg-[#fff3d2] text-[#3b2440] font-display text-2xl touch-manipulation">
            {d > 0 ? `+${d}` : `−${-d}`}
          </button>
        ))}
      </div>
      <button
        disabled={wait}
        onClick={() => {
          send({ guess: val });
          buzz(30);
          setWait(true);
          timer.current = setTimeout(() => setWait(false), 800);
        }}
        className="btn-toy w-full py-5 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-500 text-[#3a1f06] font-display text-3xl disabled:opacity-60"
      >
        {val} 외치기!
      </button>
    </>
  );
};

const Chosung: React.FC<P> = ({ ev, me, send }) => {
  const [w, setW] = useState('');
  const mine = ev.chosungSubmissions.filter((s) => s.teamId === me.id);
  const notice = ev.chosungNotices?.[me.id];
  return (
    <>
      <div className="flex justify-center gap-3">
        {[...(ev.chosung?.chosung ?? '')].map((c, i) => (
          <div key={i} className="wood-plate w-24 h-24 flex items-center justify-center font-display text-7xl text-amber-100">{c}</div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (w.trim()) send({ answer: w });
          setW('');
        }}
        className="flex gap-2"
      >
        <input value={w} onChange={(e) => setW(e.target.value)} autoFocus placeholder="두 글자 낱말" className="flex-1 min-w-0 w-0 bg-[#fffaf0] text-[#3b2440] rounded-2xl px-4 py-3.5 text-2xl text-center font-display shadow-inner border-4 border-[#d9a441]" />
        <button type="submit" className="btn-toy bg-emerald-500 text-white px-6 rounded-2xl text-2xl">내기</button>
      </form>
      {notice && <div className="slat text-[#3b2440] font-display text-xl text-center py-2 px-3">{notice}</div>}
      <Panel className="!p-3">
        <div className="font-display text-xl">우리 모둠 {mine.length}개</div>
        <div className="flex flex-wrap justify-center gap-1.5 mt-1">{mine.map((s) => <span key={s.id} className="slat px-3 py-0.5 font-display text-lg">{s.word}</span>)}</div>
      </Panel>
    </>
  );
};

const Cave: React.FC<P> = ({ ev, me, send }) => {
  const banked = ev.caveBank?.[me.id];
  const inside = ev.caveIn?.includes(me.id);
  const pot = ev.cavePot ?? 0;
  if (banked !== undefined) return <Done text={`💰 ${banked}점 챙겨 나왔어요!`} sub="다른 모둠의 운명을 지켜봐요" />;
  if (!inside) return <Done text="🪨 함정에 빠졌어요..." sub="이번에는 빈손!" />;
  const mine = ev.caveChoice?.[me.id];
  const open = ev.caveStep === 'choose';
  return (
    <>
      <Panel>
        <div className="font-display text-xl text-[#7a5a3a]">{(ev.caveRound ?? 0) + 1}번째 방 · 함정 {Math.round((ev.caveRisk ?? 0) * 100)}%</div>
        <div className="font-display text-7xl text-[#c2410c]">{pot}점</div>
        <div className="font-display text-xl">{open ? '지금 나가면 챙기는 점수' : ev.caveCard?.kind === 'gem' ? `보석 발견! +${ev.caveCard.value}` : '두근두근...'}</div>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        <button disabled={!open} onClick={() => { buzz(20); send({ cave: 'stay' }); }} className={`btn-toy h-40 rounded-3xl font-display text-3xl text-white disabled:opacity-50 ${mine === 'stay' ? 'ring-4 ring-white' : ''}`} style={{ background: 'linear-gradient(180deg,#9b6bd8,#4e2590)' }}>
          <div className="text-5xl">🔦</div>더 깊이!
        </button>
        <button disabled={!open || pot === 0} onClick={() => { buzz(20); send({ cave: 'leave' }); }} className={`btn-toy h-40 rounded-3xl font-display text-3xl text-[#3a1f06] disabled:opacity-50 ${mine === 'leave' ? 'ring-4 ring-white' : ''}`} style={{ background: 'linear-gradient(180deg,#ffe27a,#f29c1f)' }}>
          <div className="text-5xl">💰</div>챙겨 나가기
        </button>
      </div>
      <p className="text-center font-display text-lg text-amber-200">{mine ? (mine === 'stay' ? '더 들어갑니다!' : '짐을 챙깁니다!') : '고르지 않으면 더 깊이 들어가요'}</p>
    </>
  );
};

const Play: React.FC<P> = (p) => {
  const { ev, me, room, send } = p;
  switch (ev.gameKind) {
    case 'tap_relay': return <FootRace {...p} />;
    case 'red_light': return <RedLight {...p} />;
    case 'quick_math':
    case 'color_word':
    case 'odd_one': return <Race {...p} />;
    case 'memory': return <Memory {...p} />;
    case 'timing': return <Timing {...p} />;
    case 'number_guess': return <UpDown {...p} />;
    case 'chosung': return <Chosung {...p} />;
    case 'cave': return <Cave {...p} />;
    case 'nunchi':
      return (
        <>
          <Panel className="!py-3"><div className="font-display text-2xl">나 혼자 고를 것 같은 보석은?</div></Panel>
          <div className="grid grid-cols-2 gap-3">
            {(ev.gems ?? []).map((v, i) => {
              const on = ev.nunchiChoices[me.id] === i + 1;
              return (
                <button key={i} onClick={() => { buzz(20); send({ choice: i + 1 }); }} className={`slat py-3 flex flex-col items-center touch-manipulation ${on ? 'on' : ''}`}>
                  <Gem i={i} className="w-20" />
                  <span className="font-display text-2xl text-[#3b2440]">{v}점{on ? ' ✔' : ''}</span>
                </button>
              );
            })}
          </div>
          <p className="text-center font-display text-lg text-amber-200">끝날 때까지 바꿀 수 있어요</p>
        </>
      );
    case 'balance':
      return (
        <>
          <Panel className="!py-3"><div className="font-display text-2xl">더 많은 모둠이 고를 쪽은?</div></Panel>
          <div className="space-y-3">
            {(['a', 'b'] as const).map((s) => {
              const on = ev.balanceVotes?.[me.id] === s;
              return (
                <button key={s} onClick={() => { buzz(20); send({ vote: s }); }} className={`btn-toy w-full h-32 rounded-3xl font-display text-4xl text-white ${on ? 'ring-[6px] ring-yellow-300' : ''}`} style={{ background: s === 'a' ? 'linear-gradient(180deg,#5aa2f2,#1c55b0)' : 'linear-gradient(180deg,#f37a6e,#b92525)' }}>
                  {on ? '✔ ' : ''}{s === 'a' ? ev.balance?.a : ev.balance?.b}
                </button>
              );
            })}
          </div>
        </>
      );
    case 'lucky_box': {
      const mine = ev.boxPicks?.[me.id];
      return (
        <>
          <Panel className="!py-3"><div className="font-display text-2xl">{mine === undefined ? '상자를 먼저 찜하세요!' : `${mine + 1}번 상자를 찜했어요!`}</div></Panel>
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: ev.boxCount ?? 6 }, (_, i) => {
              const owner = room.teams.find((t) => ev.boxPicks?.[t.id] === i);
              return (
                <button key={i} disabled={mine !== undefined || !!owner} onClick={() => { buzz(20); send({ box: i }); }} className={`slat py-2 flex flex-col items-center ${mine === i ? 'on' : ''}`}>
                  <Chest className="w-20" tint={owner?.color} />
                  <span className="font-display text-lg truncate max-w-full px-1 text-[#3b2440]">{owner ? owner.name : `${i + 1}번`}</span>
                </button>
              );
            })}
          </div>
        </>
      );
    }
    case 'ox_quiz': {
      const mine = ev.oxPicks?.[me.id];
      const reveal = ev.oxStep === 'reveal';
      return (
        <>
          <Panel>
            <div className="font-display text-lg text-[#7a5a3a]">{(ev.oxRound ?? 0) + 1} / {ev.oxTotal} · 맞힌 문제 {ev.oxScores?.[me.id] ?? 0}</div>
            <div className="font-display text-[26px] leading-snug break-keep">{ev.oxQuestion}</div>
          </Panel>
          {reveal ? (
            <Done text={mine === undefined ? '못 골랐어요' : mine === ev.oxTruth ? '⭕ 정답!' : '❌ 땡!'} sub={`정답은 ${ev.oxTruth ? 'O' : 'X'}`} />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {[true, false].map((v) => (
                <button key={String(v)} onClick={() => { buzz(20); send({ ox: v }); }} className={`btn-toy h-56 rounded-3xl font-display text-[120px] leading-none text-white ${mine === v ? 'ring-[6px] ring-yellow-300' : mine !== undefined ? 'opacity-50' : ''}`} style={{ background: v ? 'linear-gradient(180deg,#5aa2f2,#1c55b0)' : 'linear-gradient(180deg,#f37a6e,#b92525)' }}>
                  {v ? 'O' : 'X'}
                </button>
              ))}
            </div>
          )}
        </>
      );
    }
  }
};

export const PhoneMinigame: React.FC<{ room: RoomState; ev: Mg; me: Team }> = ({ room, ev, me }) => {
  const info = MINIGAME_INFO[ev.gameKind];
  const send = (payload: MinigamePayload) => socket.emit('event:minigame_action', { roomCode: room.roomCode, teamId: me.id, payload });
  const max = useRef(0);
  max.current = ev.phase === 'playing' ? Math.max(max.current, ev.timeLeft) : 0;

  if (ev.phase === 'ready' || ev.phase === 'countdown') {
    return (
      <Panel className="relative overflow-hidden py-6 space-y-3">
        <div className="brass w-24 h-24 rounded-full mx-auto flex items-center justify-center text-5xl">{info.icon}</div>
        <div className="font-display text-4xl">{info.title}</div>
        <ol className="space-y-2 text-left">
          {info.steps.map((s, i) => (
            <li key={i} className="slat px-3 py-2 flex items-center gap-3 font-display text-xl leading-tight">
              <span className="brass w-8 h-8 rounded-full flex items-center justify-center shrink-0">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div className="font-display text-lg text-[#8a5a1a]">🏆 {info.prize}</div>
        {ev.phase === 'countdown' && (
          <div className="absolute inset-0 !mt-0 bg-[#2a1406]/85 flex items-center justify-center">
            <motion.div key={ev.countdown} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="title-stamp font-display text-[180px] leading-none">{ev.countdown || '시작!'}</motion.div>
          </div>
        )}
      </Panel>
    );
  }
  if (ev.phase === 'result') {
    const mine = ev.rankings.find((r) => r.teamId === me.id);
    return (
      <Panel className="py-7 space-y-2">
        <div className="font-display text-2xl leading-snug">{ev.resultMessage}</div>
        {mine && (
          <>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }} className={`font-display text-7xl ${mine.delta > 0 ? 'text-[#15803d]' : mine.delta < 0 ? 'text-[#b91c1c]' : 'text-[#a08a6a]'}`}>
              {mine.delta > 0 ? `+${mine.delta}` : mine.delta}
            </motion.div>
            <div className="font-display text-xl text-[#7a5a3a]">{mine.detail}</div>
          </>
        )}
      </Panel>
    );
  }
  return (
    <div className="space-y-3 select-none">
      <div className="flex items-center gap-3">
        <span className="font-display text-xl text-amber-200 truncate">{info.icon} {info.title}</span>
        <span className="flex-1" />
        <span className={`font-display text-2xl ${ev.timeLeft <= 5 ? 'text-rose-300' : 'text-white'}`}>{ev.timeLeft}초</span>
      </div>
      <TimeBar left={ev.timeLeft} total={max.current} />
      <Play room={room} ev={ev} me={me} send={send} />
    </div>
  );
};
