import React, { useId } from 'react';
import { motion } from 'framer-motion';
import type { RpsChoice } from '../types';

/** 입체감 있게 그린 게임 그림들(직접 그린 SVG) */

const GEM_COLORS = ['#8fd3ff', '#43c59e', '#a980ff', '#ffb02e', '#ff5f8a', '#ff4b3a', '#27d3e6'];

export const Gem: React.FC<{ i: number; className?: string }> = ({ i, className }) => {
  const c = GEM_COLORS[i % GEM_COLORS.length];
  const id = useId();
  return (
    <svg viewBox="0 0 100 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset=".4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="91" rx="24" ry="4" fill="#000" opacity=".25" />
      <path d="M24 8 H76 L96 34 L50 90 L4 34 Z" fill={c} />
      <path d="M24 8 L34 34 L50 8 L66 34 L76 8 M4 34 H96 M34 34 L50 90 L66 34" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="2" />
      <path d="M34 34 L50 8 L66 34 Z" fill="#fff" opacity=".35" />
      <path d="M66 34 H96 L50 90 Z" fill="#000" opacity=".16" />
      <path d="M24 8 H76 L96 34 L50 90 L4 34 Z" fill={`url(#${id})`} />
      <path d="M24 8 H76 L96 34 L50 90 L4 34 Z" fill="none" stroke="#3b2440" strokeOpacity=".55" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
};

/** 보물 상자. open이면 뚜껑이 열리고 빛이 납니다 */
export const Chest: React.FC<{ open?: boolean; className?: string; tint?: string }> = ({ open = false, className, tint }) => {
  const id = useId();
  return (
    <svg viewBox="0 0 160 140" className={className} style={{ overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9713a" />
          <stop offset="1" stopColor="#6d3614" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c0" />
          <stop offset=".45" stopColor="#d9a441" />
          <stop offset="1" stopColor="#9b6313" />
        </linearGradient>
        <radialGradient id={`${id}l`}>
          <stop offset="0" stopColor="#fff7c9" />
          <stop offset="1" stopColor="#ffc93a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="80" cy="131" rx="66" ry="7" fill="#000" opacity=".28" />
      {open && <ellipse cx="80" cy="56" rx="76" ry="52" fill={`url(#${id}l)`} />}
      <motion.g initial={false} animate={open ? { rotate: 0, y: -34, x: 0, scaleY: 0.72 } : { rotate: 0, y: 0, x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} style={{ originX: '20px', originY: '62px' }}>
        <path d="M18 64 Q18 22 80 22 Q142 22 142 64 Z" fill={`url(#${id}w)`} stroke="#3a1a08" strokeWidth="3" />
        {tint && <path d="M18 64 Q18 22 80 22 Q142 22 142 64 Z" fill={tint} opacity=".55" />}
        <path d="M38 64 V29 M122 64 V29" stroke={`url(#${id}g)`} strokeWidth="10" />
        <path d="M18 63 H142" stroke={`url(#${id}g)`} strokeWidth="7" />
      </motion.g>
      {open &&
        [[52, 60], [68, 54], [86, 57], [104, 61], [78, 64], [60, 66], [96, 67]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="12" ry="8" fill={`url(#${id}g)`} stroke="#8a5a12" strokeWidth="1.5" />
        ))}
      <path d="M18 66 H142 V120 Q142 128 134 128 H26 Q18 128 18 120 Z" fill={`url(#${id}w)`} stroke="#3a1a08" strokeWidth="3" />
      {tint && <path d="M18 66 H142 V120 Q142 128 134 128 H26 Q18 128 18 120 Z" fill={tint} opacity=".55" />}
      <path d="M20 84 H140 M20 104 H140" stroke="#000" strokeOpacity=".22" strokeWidth="2" />
      <path d="M38 67 V127 M122 67 V127" stroke={`url(#${id}g)`} strokeWidth="10" />
      <rect x="66" y="58" width="28" height="30" rx="5" fill={`url(#${id}g)`} stroke="#6d4308" strokeWidth="2" />
      <circle cx="80" cy="70" r="4.5" fill="#3a1a08" />
      <path d="M80 72 V80" stroke="#3a1a08" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
};

/** 가위바위보 손 */
export const Hand: React.FC<{ choice: RpsChoice; className?: string; flip?: boolean }> = ({ choice, className, flip }) => {
  const id = useId();
  const f = { fill: `url(#${id})`, stroke: '#8a4b22', strokeWidth: 3, strokeLinejoin: 'round' as const };
  const finger = (x: number, y: number, h: number, r = 0) => <rect x={x} y={y} width="19" height={h} rx="9.5" transform={r ? `rotate(${r} ${x + 9} ${y + h})` : undefined} {...f} />;
  return (
    <svg viewBox="0 0 140 160" className={className} style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9d0" />
          <stop offset=".55" stopColor="#f8c596" />
          <stop offset="1" stopColor="#d9925c" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="153" rx="42" ry="5" fill="#000" opacity=".22" />
      {choice === 'paper' && (
        <>
          {finger(28, 26, 70, -8)}
          {finger(50, 12, 84, -2)}
          {finger(72, 16, 80, 4)}
          {finger(94, 32, 62, 12)}
        </>
      )}
      {choice === 'scissors' && (
        <>
          {finger(38, 14, 84, -14)}
          {finger(72, 12, 84, 12)}
        </>
      )}
      <rect x="28" y="70" width="84" height="66" rx="26" {...f} />
      {choice === 'rock' && [30, 50, 70, 90].map((x) => <rect key={x} x={x} y="58" width="21" height="42" rx="10.5" {...f} />)}
      {choice === 'scissors' && [66, 87].map((x) => <rect key={x} x={x} y="78" width="21" height="34" rx="10.5" {...f} />)}
      {choice === 'paper' ? (
        <rect x="8" y="80" width="46" height="21" rx="10.5" transform="rotate(38 30 90)" {...f} />
      ) : (
        <rect x="24" y="100" width="56" height="21" rx="10.5" transform="rotate(-10 50 110)" {...f} />
      )}
      <rect x="40" y="132" width="60" height="20" rx="6" fill="#3f6fd8" stroke="#1f3f8f" strokeWidth="3" />
    </svg>
  );
};

/** 술래 부엉이: 초록불이면 자고, 빨간불이면 눈을 부릅뜹니다 */
export const Owl: React.FC<{ light?: 'green' | 'warn' | 'red'; className?: string }> = ({ light = 'green', className }) => {
  const open = light === 'red' ? 1 : light === 'warn' ? 0.45 : 0;
  return (
    <motion.svg viewBox="0 0 200 210" className={className} aria-hidden="true" animate={light === 'red' ? { rotate: [0, -4, 4, -2, 0], scale: [1, 1.12, 1.06] } : { rotate: 0, scale: 1 }} transition={{ duration: 0.4 }}>
      <defs>
        <radialGradient id="owlb" cx=".4" cy=".25" r=".9">
          <stop offset="0" stopColor="#c08a58" />
          <stop offset=".6" stopColor="#8a5730" />
          <stop offset="1" stopColor="#573015" />
        </radialGradient>
        <radialGradient id="owle" cx=".38" cy=".32" r=".8">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset=".5" stopColor="#ffd23a" />
          <stop offset="1" stopColor="#e88a00" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="202" rx="56" ry="7" fill="#000" opacity=".28" />
      <path d="M38 34 L50 66 L82 44 Z M162 34 L150 66 L118 44 Z" fill="#6d3f1c" />
      <path d="M100 36 Q178 36 172 124 Q168 198 100 198 Q32 198 28 124 Q22 36 100 36 Z" fill="url(#owlb)" />
      <path d="M100 118 Q142 118 138 160 Q132 192 100 192 Q68 192 62 160 Q58 118 100 118 Z" fill="#f3dcb4" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].slice(0, 4 - r).map((c) => <path key={`${r}${c}`} d={`M${70 + c * 16 + r * 8} ${136 + r * 15} q8 10 16 0`} fill="none" stroke="#b98a55" strokeWidth="3" />))}
      {[64, 136].map((x) => (
        <g key={x}>
          <circle cx={x} cy="88" r="33" fill="#f3dcb4" />
          <circle cx={x} cy="88" r="25" fill="url(#owle)" stroke="#5a2f0e" strokeWidth="3" />
          <circle cx={x} cy="88" r={light === 'red' ? 9 : 12} fill="#1a0f08" />
          <circle cx={x - 5} cy="82" r="4" fill="#fff" />
          <motion.path
            d={`M${x - 28} 60 H${x + 28} V114 H${x - 28} Z`}
            fill="#a06a3c"
            style={{ clipPath: `circle(28px at ${x}px 88px)`, transformBox: 'view-box', originY: '60px' }}
            initial={false}
            animate={{ scaleY: 1 - open }}
            transition={{ duration: 0.12 }}
          />
          {open === 0 && <path d={`M${x - 22} 92 q22 14 44 0`} fill="none" stroke="#5a2f0e" strokeWidth="4" strokeLinecap="round" />}
        </g>
      ))}
      <path d="M90 102 L110 102 L100 124 Z" fill="#ff9a2e" stroke="#a35200" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M30 116 Q14 150 38 178 Q48 150 44 118 Z M170 116 Q186 150 162 178 Q152 150 156 118 Z" fill="#6d3f1c" />
    </motion.svg>
  );
};
