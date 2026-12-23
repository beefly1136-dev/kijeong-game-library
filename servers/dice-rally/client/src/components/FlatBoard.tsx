import React from 'react';
import { motion } from 'framer-motion';
import type { RoomState } from '../types';
import { Dice3D } from './Dice3D';
import { INK, TileIcon } from './art';

function getTileGridPos(index: number): { col: number; row: number } {
  if (index >= 0 && index <= 6) return { col: index + 1, row: 1 };
  if (index >= 7 && index <= 12) return { col: 7, row: index - 5 };
  if (index >= 13 && index <= 18) return { col: 19 - index, row: 7 };
  return { col: 1, row: 25 - index };
}

/** WebGL을 쓸 수 없는 기기를 위한 평면 게임판 */
export const FlatBoard: React.FC<{ room: RoomState }> = ({ room }) => {
  const currentTeam = room.teams[room.currentTeamIndex];
  return (
    <div className="absolute inset-0 p-3 md:p-5 table-wood">
      <div className={`board-rim rounded-[34px] p-[14px] w-full h-full ${room.feverTime ? 'fever' : ''}`}>
        <div
          className="board-paper rounded-[22px] p-2 w-full h-full grid gap-2"
          style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
        >
          {room.board.map((tile) => {
            const { col, row } = getTileGridPos(tile.index);
            const teamsHere = room.teams.filter((t) => t.position === tile.index);
            const isStart = tile.type === 'start';
            return (
              <div
                key={tile.index}
                style={{ gridColumn: col, gridRow: row }}
                className={`tile-card relative rounded-xl overflow-hidden flex flex-col ${currentTeam?.position === tile.index ? 'active z-10' : ''}`}
              >
                <div
                  className="h-[26%] shrink-0 flex items-center px-1.5"
                  style={{ background: isStart ? 'repeating-linear-gradient(90deg,#3b2440 0 10px,#fff 10px 20px)' : tile.color }}
                >
                  <span className="text-xs font-black bg-white text-[#3b2440] px-1.5 rounded-md">{isStart ? 'GO' : tile.index}</span>
                </div>
                <div className="flex-1 min-h-0 flex items-center justify-center p-0.5">
                  <TileIcon type={tile.type} size="100%" className="h-full w-auto max-w-full" />
                </div>
                <div className="font-display text-xs md:text-sm text-center pb-1 px-1 truncate" style={{ color: INK }}>
                  {isStart ? '출발 →' : tile.shortTitle}
                </div>
                {teamsHere.length > 0 && (
                  <div className="absolute inset-0 z-20 flex flex-wrap items-center justify-center content-center gap-0.5 p-1">
                    {teamsHere.map((team) => (
                      <motion.div
                        key={team.id}
                        layoutId={`pawn-${team.id}`}
                        className={`pawn ${teamsHere.length > 4 ? 'w-[30%]' : teamsHere.length > 1 ? 'w-[42%]' : 'w-[62%]'} max-w-[64px]`}
                      >
                        <img src={team.avatar} alt={team.name} className="w-full aspect-square rounded-full border-[3px] bg-white" style={{ borderColor: team.color }} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="felt rounded-3xl m-6 flex items-center justify-center gap-8" style={{ gridColumn: '2 / 7', gridRow: '2 / 7' }}>
            {room.dice.values.map((v, i) => (
              <Dice3D key={i} value={v} rolling={room.dice.rolling} golden={room.dice.isDoubleItem} size={110} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
