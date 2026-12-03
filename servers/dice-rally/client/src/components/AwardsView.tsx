import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { RotateCcw, Trophy } from 'lucide-react';
import { RoomState } from '../types';
import { socket } from '../socket';

interface AwardsViewProps {
  room: RoomState;
}

export const AwardsView: React.FC<AwardsViewProps> = ({ room }) => {
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const top3 = [sorted[1], sorted[0], sorted[2]]; // 2nd, 1st, 3rd visual podium order

  useEffect(() => {
    const end = Date.now() + 4000;
    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 60,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 60,
        origin: { x: 1, y: 0.7 },
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, []);

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white flex flex-col relative overflow-hidden">
      {/* Grand Ceremony Backdrop */}
      <div className="relative h-64 md:h-72 w-full overflow-hidden border-b-4 border-amber-400 shrink-0">
        <img
          src="/images/podium-ceremony.svg"
          alt="시상식 배경"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-2 bg-amber-400 text-slate-950 font-display text-lg px-5 py-1 rounded-full shadow-xl mb-2"
          >
            <Trophy className="w-5 h-5" /> 보드게임 동아리 마무리 시상식
          </motion.div>
          <h1 className="font-display text-5xl md:text-6xl text-white drop-shadow-[0_6px_16px_rgba(0,0,0,0.9)]">
            🎉 최종 우승 결과 발표! 🎉
          </h1>
        </div>
      </div>

      {/* Podium + Special Awards */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 flex flex-col gap-6">
        {/* Top 3 Podium */}
        <div className="grid grid-cols-3 gap-4 items-end max-w-4xl w-full mx-auto">
          {top3.map((team, idx) => {
            if (!team) return <div key={idx} />;
            const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
            const heights = { 1: 'h-40 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950', 2: 'h-28 bg-gradient-to-b from-slate-200 to-slate-400 text-slate-950', 3: 'h-24 bg-gradient-to-b from-orange-300 to-amber-700 text-white' };
            return (
              <motion.div
                key={team.id}
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: rank === 1 ? 0.5 : rank === 2 ? 0.25 : 0.1 }}
                className="flex flex-col items-center"
              >
                {rank === 1 && <div className="text-4xl mb-1 animate-bounce">👑</div>}
                <img
                  src={team.avatar}
                  alt={team.name}
                  className={`rounded-3xl object-cover border-4 shadow-2xl mb-2 ${
                    rank === 1 ? 'w-28 h-28 md:w-32 md:h-32' : 'w-20 h-20 md:w-24 md:h-24'
                  }`}
                  style={{ borderColor: team.color }}
                />
                <div className="font-display text-xl md:text-2xl text-center">{team.name}</div>
                <div className="font-display text-2xl text-amber-300 mb-2">{team.score}점</div>
                <div className={`w-full rounded-t-3xl flex items-center justify-center font-display text-4xl shadow-2xl ${heights[rank as 1 | 2 | 3]}`}>
                  {rank}위
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Special Team Awards */}
        <div>
          <h2 className="font-display text-2xl text-amber-300 text-center mb-3">🎖️ 모둠 특별상 시상</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {room.awards.map((award, i) => (
              <motion.div
                key={award.id}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 + i * 0.12 }}
                className="bg-white/10 backdrop-blur border-2 rounded-3xl p-4 flex flex-col items-center text-center gap-2 shadow-xl"
                style={{ borderColor: award.teamColor }}
              >
                <div className="text-4xl">{award.icon}</div>
                <div className="font-display text-base text-amber-200">{award.title}</div>
                <img
                  src={award.teamAvatar}
                  alt={award.teamName}
                  className="w-16 h-16 rounded-2xl object-cover border-2"
                  style={{ borderColor: award.teamColor }}
                />
                <div className="font-display text-lg text-white">{award.teamName}</div>
                <div className="text-xs text-slate-300 bg-slate-900/70 px-2.5 py-1 rounded-full">{award.detail}</div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4 pt-2">
          <button
            onClick={() => socket.emit('game:back_lobby', { roomCode: room.roomCode })}
            className="btn-toy bg-gradient-to-b from-sky-400 to-blue-600 text-white text-xl px-8 py-3.5 rounded-2xl flex items-center gap-2"
          >
            <RotateCcw className="w-5 h-5" /> 로비로 돌아가기 (새 게임)
          </button>
        </div>
      </div>
    </div>
  );
};
