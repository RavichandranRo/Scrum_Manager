import React from 'react';
import { STAT_CARD_THEMES } from '../lib/constants';
import AnimatedCounter from './AnimatedCounter';

export const GlassStatCard = ({ icon, label, value, valueSuffix = '', subLabel, trend, trendSuffix, theme = 'blue', decimals = 0, invertTrend = false }) => {
  const t = STAT_CARD_THEMES[theme] || STAT_CARD_THEMES.blue;
  const isGood = typeof trend === 'number' && (invertTrend ? trend < 0 : trend > 0);
  const trendUp = typeof trend === 'number' && trend > 0;
  const resolvedTrendSuffix = trendSuffix !== undefined ? trendSuffix : valueSuffix;
  return (
    <div className={`relative rounded-2xl p-[1.5px] bg-gradient-to-br ${t.grad} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group`}>
      <div className="h-full w-full rounded-[15px] bg-white/80 dark:bg-slate-800/70 backdrop-blur-md p-5">
        <div className="flex items-center justify-between">
          <p className={`text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5 ${t.icon}`}>{icon} {label}</p>
          {typeof trend === 'number' && trend !== 0 && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${isGood ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'}`}>
              {trendUp ? '▲' : '▼'} {Math.abs(trend).toFixed(decimals)}{resolvedTrendSuffix}
            </span>
          )}
        </div>
        <div className="flex items-end gap-2 mt-3">
          <div className={`text-3xl font-bold ${t.value}`}><AnimatedCounter value={value} decimals={decimals} suffix={valueSuffix} /></div>
        </div>
        {subLabel && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subLabel}</p>}
      </div>
    </div>
  );
};

export default GlassStatCard;
