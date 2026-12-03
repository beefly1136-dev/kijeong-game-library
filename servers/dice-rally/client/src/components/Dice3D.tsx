import React from 'react';

interface Dice3DProps {
  value: number;
  rolling: boolean;
  golden?: boolean;
  size?: number;
}

// Rotations so the requested face points toward the viewer
const FACE_TRANSFORMS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function renderFace(num: number, transform: string, golden: boolean) {
  const pips = PIP_LAYOUTS[num] ?? [4];
  const bg = golden
    ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-500 border-2 border-yellow-100'
    : 'bg-gradient-to-br from-white via-slate-50 to-slate-200 border-2 border-slate-300';
  const pipColor = num === 1 ? 'bg-rose-500 scale-125' : golden ? 'bg-amber-950' : 'bg-slate-800';

  return (
    <div className={`dice-face ${bg}`} style={{ transform }}>
      {Array.from({ length: 9 }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && <span className={`w-full h-full rounded-full shadow-inner ${pipColor}`} />}
        </div>
      ))}
    </div>
  );
}

export const Dice3D: React.FC<Dice3DProps> = ({ value, rolling, golden = false, size = 86 }) => {
  const half = size / 2;
  const clamped = Math.min(6, Math.max(1, value || 1));

  return (
    <div className="dice-scene select-none" style={{ width: size, height: size }}>
      <div
        className={`dice-cube ${rolling ? 'rolling' : ''}`}
        style={{
          transform: rolling ? undefined : FACE_TRANSFORMS[clamped],
        }}
      >
        {renderFace(1, `translateZ(${half}px)`, golden)}
        {renderFace(6, `rotateY(180deg) translateZ(${half}px)`, golden)}
        {renderFace(3, `rotateY(90deg) translateZ(${half}px)`, golden)}
        {renderFace(4, `rotateY(-90deg) translateZ(${half}px)`, golden)}
        {renderFace(2, `rotateX(90deg) translateZ(${half}px)`, golden)}
        {renderFace(5, `rotateX(-90deg) translateZ(${half}px)`, golden)}
      </div>
    </div>
  );
};
