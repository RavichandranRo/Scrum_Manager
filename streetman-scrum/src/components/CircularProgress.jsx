import React from 'react';
import AnimatedCounter from './AnimatedCounter';

// Animated SVG ring, e.g. for "Overall Team Progress".
export const CircularProgress = ({ percent, size = 96, stroke = 9, color = '#0d9488', trackColor = 'rgba(148,163,184,0.2)', label }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-slate-800 dark:text-white"><AnimatedCounter value={clamped} suffix="%" /></span>
        {label && <span className="text-[9px] uppercase tracking-wide text-slate-400 font-semibold">{label}</span>}
      </div>
    </div>
  );
};

export default CircularProgress;
