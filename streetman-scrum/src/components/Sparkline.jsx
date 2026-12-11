import React from 'react';

// Tiny inline trend line — no library needed, just an SVG polyline.
export const Sparkline = ({ values, width = 80, height = 24, color = '#0d9488' }) => {
  if (!values || values.length < 2) return <div style={{ width, height }} />;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={width} cy={height - ((values[values.length - 1] - min) / range) * height} r="2.5" fill={color} />
    </svg>
  );
};

export default Sparkline;
