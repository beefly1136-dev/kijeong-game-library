import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { RotateCcw } from 'lucide-react';
import { RoomState } from '../types';
import { socket } from '../socket';
import { soundEngine } from '../soundEngine';
import { hasWebGL } from '../stage3d/Stage3D';
import { Podium3D } from '../stage3d/Podium3D';
import { Token } from './bits';

interface AwardsViewProps {
  room: RoomState;
}

const cheer = (big: boolean) => {
  for (const [x, angle] of [[0, 60], [1, 120]]) {
    void confetti({ particleCount: big ? 110 : 35, angle, spread: 70, startVelocity: big ? 62 : 42, origin: { x, y: 0.75 }, colors: ['#ffd24a', '#ff5f6d', '#3fc1a5', '#4b8df0', '#ffffff'], disableForReducedMotion: true });
  }
};

/** 3D를 못 쓰는 기기용 평면 시상대 */
const FlatPodium: React.FC<{ room: RoomState }> = ({ room }) => {
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const look = { 1: ['h-44', '#ffe27a,#c98a14'], 2: ['h-32', '#f4f6fa,#8e99ab'], 3: ['h-24', '#f3bb84,#9c5522'] } as const;
  return (
    <div className="h-full flex items-end justify-center gap-4 px-6 pt-36">
      {[2, 1, 3].map((rank) => {
        const t = sorted[rank - 1];
        if (!t) return null;
        const [h, tone] = look[rank as 1 | 2 | 3];
        return (
          <motion.div key={t.id} initial={{ y: -300, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: (4 - rank) * 0.8, type: 'spring', bounce: 0.4 }} className="w-56 flex flex-col items-center">
            {rank === 1 && <div className="text-5xl">👑</div>}
            <Token src={t.avatar} color={t.color} className={rank === 1 ? 'w-36' : 'w-28'} />
            <div className="font-display text-3xl mt-1 truncate max-w-full">{t.name}</div>
            <div className={`w-full ${h} mt-2 rounded-t-2xl flex flex-col items-center justify-center font-display text-[#3a1f06] shadow-2xl`} style={{ background: `linear-gradient(160deg, ${tone})` }}>
              <span className="text-4xl">{rank}위</span>
              <span className="text-2xl">{t.score}점</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export const AwardsView: React.FC<AwardsViewProps> = ({ room }) => {
  const [flat, setFlat] = useState(() => !hasWebGL());
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const [open, setOpen] = useState(flat);

  useEffect(() => {
    if (flat) cheer(true);
    // 3D 연출이 느린 기기에서도 시상 결과는 반드시 보이게 합니다.
    const t = setTimeout(() => setOpen(true), 6000);
    return () => clearTimeout(t);
  }, [flat]);

  return (
    <div className="h-screen w-full table-wood-dark text-white flex flex-col relative overflow-hidden">
      <div className="relative flex-1 min-h-0">
        {flat ? (
          <FlatPodium room={room} />
        ) : (
          <Podium3D
            teams={sorted}
            onFail={() => setFlat(true)}
            onReveal={(rank) => {
              soundEngine.clack(1);
              cheer(rank === 1);
              if (rank === 1) setOpen(true);
            }}
          />
        )}
        <div className="absolute inset-x-0 top-0 pt-5 flex flex-col items-center pointer-events-none">
          <motion.h1 initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="ribbon rounded-2xl px-10 py-2.5 font-display text-5xl">
            {open && sorted[0] ? `우승 ${sorted[0].name}!` : '최종 우승은...?'}
          </motion.h1>
        </div>
      </div>

      <div className="wood-plate !rounded-none px-5 py-4 flex items-stretch gap-4 min-h-[156px]">
        <div className="flex-1 grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, room.awards.length)}, minmax(0, 1fr))` }}>
          {room.awards.map((award, i) => (
            <motion.div
              key={award.id}
              initial={{ y: 120, rotateY: 180, opacity: 0 }}
              animate={open ? { y: 0, rotateY: 0, opacity: 1 } : {}}
              transition={{ delay: 0.5 + i * 0.35, type: 'spring', stiffness: 130, damping: 15 }}
              className="slat p-3 flex items-center gap-3 min-w-0"
              style={{ borderTop: `7px solid ${award.teamColor}` }}
            >
              <div className="relative shrink-0">
                <Token src={award.teamAvatar} color={award.teamColor} className="w-16" />
                <span className="absolute -bottom-1 -right-2 text-3xl">{award.icon}</span>
              </div>
              <div className="min-w-0">
                <div className="font-display text-lg text-[#b45309] leading-tight break-keep">{award.title}</div>
                <div className="font-display text-xl text-[#3b2440] truncate">{award.teamName}</div>
                <div className="text-sm font-bold text-[#7a5a3a] leading-tight break-keep">{award.detail}</div>
              </div>
            </motion.div>
          ))}
        </div>
        <button onClick={() => socket.emit('game:back_lobby', { roomCode: room.roomCode })} className="btn-toy brass rounded-2xl px-6 font-display text-xl flex flex-col items-center justify-center gap-1 shrink-0">
          <RotateCcw className="w-6 h-6" /> 새 게임
        </button>
      </div>
    </div>
  );
};
