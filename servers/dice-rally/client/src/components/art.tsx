import React from 'react';
import type { Tile } from '../types';

/** 보드게임 인쇄 그림 공용 잉크색 */
export const INK = '#3b2440';

const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** 보드 칸·이벤트 카드에 쓰는 납작한 아이콘 (직접 그린 SVG) */
export const TileIcon: React.FC<{ type: Tile['type']; size?: number | string; className?: string }> = ({
  type,
  size = 40,
  className,
}) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
    {type === 'start' && (
      <g {...S}>
        <path d="M16 58 V8" strokeWidth={4} fill="none" />
        <path d="M16 10 H52 L46 21 L52 32 H16 Z" fill="#fff" />
        <path d="M16 10 h9 v11 h-9 Z M34 10 h9 v11 h-9 Z M25 21 h9 v11 h-9 Z M43 21 h7 l2 11 h-9 Z" fill={INK} stroke="none" />
        <ellipse cx="16" cy="58" rx="9" ry="3" fill="#f59e0b" />
      </g>
    )}
    {type === 'quiz' && (
      <g {...S}>
        <path d="M10 12 h44 a6 6 0 0 1 6 6 v22 a6 6 0 0 1 -6 6 H30 l-12 10 v-10 h-8 a6 6 0 0 1 -6 -6 V18 a6 6 0 0 1 6 -6 Z" fill="#fff" />
        <path d="M25 24 a7 7 0 1 1 10 6 c-3 2 -3 3 -3 6" fill="none" stroke="#2563eb" strokeWidth={5} />
        <circle cx="32" cy="42" r="2.8" fill="#2563eb" stroke="none" />
      </g>
    )}
    {type === 'rps' && (
      <g {...S}>
        <rect x="14" y="30" width="34" height="26" rx="10" fill="#ffd7b0" />
        <rect x="14" y="12" width="8" height="26" rx="4" fill="#ffd7b0" />
        <rect x="23" y="7" width="8" height="28" rx="4" fill="#ffd7b0" />
        <rect x="32" y="8" width="8" height="27" rx="4" fill="#ffd7b0" />
        <rect x="41" y="13" width="7" height="24" rx="3.5" fill="#ffd7b0" />
        <path d="M14 44 q-8 -6 -6 -14 q4 -2 8 4" fill="#ffd7b0" />
      </g>
    )}
    {type === 'steal' && (
      <g {...S}>
        <path d="M6 26 q26 -12 52 0 q2 14 -10 16 q-10 2 -16 -6 q-6 8 -16 6 q-12 -2 -10 -16 Z" fill="#7c3aed" />
        <ellipse cx="20" cy="30" rx="6" ry="4.5" fill="#fff" />
        <ellipse cx="44" cy="30" rx="6" ry="4.5" fill="#fff" />
        <circle cx="21" cy="30" r="2.2" fill={INK} stroke="none" />
        <circle cx="45" cy="30" r="2.2" fill={INK} stroke="none" />
        <path d="M58 26 l4 -6 M58 30 l5 2" fill="none" />
      </g>
    )}
    {type === 'bonus' && (
      <g {...S}>
        <path d="M8 30 h48 v22 a4 4 0 0 1 -4 4 H12 a4 4 0 0 1 -4 -4 Z" fill="#b5651d" />
        <path d="M8 30 q0 -18 24 -18 q24 0 24 18 Z" fill="#d9822b" />
        <path d="M8 30 h48" fill="none" />
        <rect x="26" y="26" width="12" height="14" rx="3" fill="#facc15" />
        <circle cx="32" cy="33" r="2" fill={INK} stroke="none" />
        <path d="M14 14 l-4 -5 M50 14 l4 -5 M32 8 V3" stroke="#facc15" strokeWidth={3.5} fill="none" />
      </g>
    )}
    {type === 'minigame' && (
      <g {...S}>
        <path d="M14 20 h36 a12 12 0 0 1 12 12 l-2 14 a7 7 0 0 1 -12 3 l-5 -6 H21 l-5 6 a7 7 0 0 1 -12 -3 l-2 -14 a12 12 0 0 1 12 -12 Z" fill="#f97316" />
        <path d="M18 27 v12 M12 33 h12" stroke="#fff" strokeWidth={4} />
        <circle cx="44" cy="29" r="3.5" fill="#facc15" />
        <circle cx="51" cy="36" r="3.5" fill="#22c55e" />
      </g>
    )}
    {type === 'offline' && (
      <g {...S}>
        <rect x="22" y="6" width="20" height="30" rx="10" fill="#ec4899" />
        <path d="M24 16 h16 M24 22 h16" stroke="#fff" strokeWidth={2.5} />
        <path d="M14 28 a18 18 0 0 0 36 0" fill="none" strokeWidth={3.5} />
        <path d="M32 46 v10 M22 58 h20" fill="none" strokeWidth={4} />
      </g>
    )}
    {type === 'island' && (
      <g {...S}>
        <circle cx="50" cy="14" r="7" fill="#facc15" />
        <path d="M2 54 q30 -16 60 0 v8 H2 Z" fill="#fcd34d" />
        <path d="M30 50 q2 -18 -4 -32" fill="none" strokeWidth={5} stroke="#8b5a2b" />
        <path d="M26 18 q-14 -6 -20 4 q12 -2 20 -4 Z M26 18 q-4 -12 8 -14 q-2 8 -8 14 Z M26 18 q14 -4 18 8 q-10 -6 -18 -8 Z" fill="#22c55e" />
      </g>
    )}
    {type === 'roulette' && (
      <g {...S}>
        <circle cx="32" cy="34" r="24" fill="#fff" />
        {['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#facc15'].map((c, i) => {
          const a1 = ((i * 45 - 90) * Math.PI) / 180;
          const a2 = (((i + 1) * 45 - 90) * Math.PI) / 180;
          return (
            <path
              key={c}
              d={`M32 34 L${32 + 22 * Math.cos(a1)} ${34 + 22 * Math.sin(a1)} A22 22 0 0 1 ${32 + 22 * Math.cos(a2)} ${34 + 22 * Math.sin(a2)} Z`}
              fill={c}
              strokeWidth={1.5}
            />
          );
        })}
        <circle cx="32" cy="34" r="5" fill="#fff" />
        <path d="M26 4 h12 l-6 10 Z" fill={INK} />
      </g>
    )}
  </svg>
);

/** 보드게임용 주사위 한 개(납작한 SVG) */
export const FlatDie: React.FC<{ value: number; size?: number; color?: string; rotate?: number }> = ({
  value,
  size = 48,
  color = '#fff',
  rotate = 0,
}) => {
  const P: Record<number, [number, number][]> = {
    1: [[32, 32]],
    2: [[20, 20], [44, 44]],
    3: [[19, 19], [32, 32], [45, 45]],
    4: [[20, 20], [44, 20], [20, 44], [44, 44]],
    5: [[19, 19], [45, 19], [32, 32], [19, 45], [45, 45]],
    6: [[20, 18], [44, 18], [20, 32], [44, 32], [20, 46], [44, 46]],
  };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true">
      <rect x="4" y="8" width="56" height="54" rx="12" fill="rgba(0,0,0,0.22)" />
      <rect x="4" y="4" width="56" height="54" rx="12" fill={color} stroke={INK} strokeWidth="3" />
      {(P[value] ?? P[1]).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y - 2} r={value === 1 ? 7 : 5} fill={value === 1 ? '#e11d48' : INK} />
      ))}
    </svg>
  );
};

/** 첫 화면 큰 그림: 게임 안의 3D 게임판을 그대로 찍은 장면(images/hero.webp) */
export const HeroArt: React.FC<{ className?: string; title?: boolean }> = ({ className = '', title = true }) => (
  <div className={`overflow-hidden ${className}`} aria-hidden={!title}>
    <img src="images/hero.webp" alt="" className="w-full h-full object-cover" />
    {title && (
      <div className="absolute inset-0 flex items-start justify-center pt-3 bg-gradient-to-b from-[#1c0d05]/75 via-transparent to-transparent">
        <span className="title-stamp font-display text-6xl md:text-7xl leading-none">주사위 랠리</span>
      </div>
    )}
  </div>
);
