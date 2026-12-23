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
  <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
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

const HERO_CHARS = ['fox', 'penguin', 'rabbit', 'bear', 'frog', 'cat', 'panda', 'chick'];

/**
 * 표지 그림: 나무 탁자 위 보드판 모서리, 주사위, 캐릭터 말.
 * 로비·런처·사이트 썸네일에 씁니다.
 */
export const HeroArt: React.FC<{ className?: string; title?: boolean }> = ({ className = '', title = true }) => (
  <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} overflow-hidden table-wood ${className}`}>
    {/* 보드판 줄무늬 칸 */}
    <div className="absolute -left-[6%] -bottom-[38%] w-[78%] h-[120%] rotate-[-8deg] rounded-[36px] board-rim shadow-2xl">
      <div className="absolute inset-[18px] rounded-[24px] board-paper grid grid-cols-6 grid-rows-6 gap-[6px] p-[6px]">
        {Array.from({ length: 36 }, (_, i) => {
          const r = Math.floor(i / 6);
          const c = i % 6;
          const edge = r === 0 || c === 0 || r === 5 || c === 5;
          const colors = ['#2563eb', '#ef4444', '#eab308', '#7c3aed', '#f97316', '#06b6d4', '#ec4899', '#9333ea'];
          return edge ? (
            <div key={i} className="rounded-lg bg-[#fffaf0] border border-[#e7d9b8] overflow-hidden">
              <div className="h-1/3" style={{ background: colors[i % colors.length] }} />
            </div>
          ) : (
            <div key={i} />
          );
        })}
      </div>
    </div>
    {/* 주사위 */}
    <div className="absolute right-[8%] top-[14%] animate-float">
      <FlatDie value={5} size={110} rotate={-14} />
    </div>
    <div className="absolute right-[24%] top-[46%] animate-float" style={{ animationDelay: '0.6s' }}>
      <FlatDie value={3} size={84} rotate={18} color="#fde68a" />
    </div>
    {/* 캐릭터 말 */}
    <div className="absolute left-[34%] right-[2%] bottom-[6%] flex items-end justify-center gap-[1.5%]">
      {HERO_CHARS.map((c, i) => (
        <div key={c} className="pawn flex-1 max-w-[110px]" style={{ transform: `translateY(${(i % 2) * -14}px)` }}>
          <img src={`images/char-${c}.svg`} alt="" className="w-full rounded-full border-[5px] border-white shadow-xl" />
        </div>
      ))}
    </div>
    {title && (
      <div className="absolute left-[5%] top-[10%]">
        <div className="title-stamp font-display text-[clamp(44px,7vw,96px)] leading-none">주사위 랠리</div>
      </div>
    )}
  </div>
);
