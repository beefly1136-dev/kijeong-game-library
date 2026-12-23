import React, { useEffect, useRef, useState } from 'react';
import { animate, motion } from 'framer-motion';

/** 캐릭터 그림을 넣은 황동 토큰 */
export const Token: React.FC<{ src?: string; alt?: string; color?: string; className?: string }> = ({ src, alt = '', color, className = '' }) => (
  <div className={`token ${className}`}>
    <img src={src} alt={alt} style={{ backgroundColor: color ?? '#fff', outline: color ? `3px solid ${color}` : undefined, outlineOffset: -3 }} />
  </div>
);

/** 숫자가 바뀌면 또르르 올라갑니다 */
export const RollingNumber: React.FC<{ value: number; className?: string }> = ({ value, className }) => {
  const [shown, setShown] = useState(value);
  const cur = useRef(value);
  useEffect(() => {
    const ctl = animate(cur.current, value, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (v) => {
        cur.current = v;
        setShown(Math.round(v));
      },
    });
    return () => ctl.stop();
  }, [value]);
  return <span className={className}>{shown}</span>;
};

/** 뒤에서 도는 햇살(축하 연출) */
export const SunBurst: React.FC<{ color?: string; className?: string }> = ({ color = 'rgba(255,200,60,0.55)', className = '' }) => (
  <motion.div
    aria-hidden="true"
    className={`absolute rounded-full pointer-events-none ${className}`}
    style={{
      background: `repeating-conic-gradient(${color} 0 10deg, transparent 10deg 22.5deg)`,
      WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 68%)',
      maskImage: 'radial-gradient(circle, #000 20%, transparent 68%)',
    }}
    initial={{ scale: 0, rotate: 0 }}
    animate={{ scale: 1, rotate: 360 }}
    transition={{ scale: { type: 'spring', stiffness: 160, damping: 14 }, rotate: { duration: 22, repeat: Infinity, ease: 'linear' } }}
  />
);

/** 남은 시간 모래시계 막대 */
export const TimeBar: React.FC<{ left: number; total: number }> = ({ left, total }) => {
  const k = Math.max(0, Math.min(1, left / Math.max(1, total)));
  return (
    <div className="h-3 rounded-full bg-[#3b2440]/20 overflow-hidden shadow-inner">
      <motion.div
        className="h-full rounded-full"
        animate={{ width: `${k * 100}%`, backgroundColor: k > 0.5 ? '#22a35a' : k > 0.25 ? '#f59e0b' : '#e11d48' }}
        transition={{ duration: 0.9, ease: 'linear' }}
      />
    </div>
  );
};
