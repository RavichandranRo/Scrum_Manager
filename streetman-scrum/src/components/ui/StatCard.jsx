import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';

function resolveDeltaIcon(delta, tone) {
  const str = String(delta);
  if (str.startsWith('+') || tone === 'success') {
    return <TrendingUp size={12} />;
  }
  if (str.startsWith('-') || tone === 'danger') {
    return <TrendingDown size={12} />;
  }
  return <Minus size={12} />;
}

/**
 * Metric summary KPI card.
 * High-density data card using tabular numbers and multi-modal delta indicators.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.label - KPI metric title.
 * @param {React.ReactNode} props.value - Primary metric number (tabular numerals).
 * @param {React.ReactNode} [props.unit] - Unit label (e.g. 'h', '%', 'ms').
 * @param {React.ReactNode} [props.delta] - Change indicator with direction icon.
 * @param {'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent'} [props.tone='neutral']
 * @param {React.ReactNode} [props.sparkline] - Optional chart or progress slot.
 * @param {boolean} [props.loading=false]
 * @param {string} [props.className='']
 */
export function StatCard({
  label,
  value,
  unit,
  delta,
  tone = 'neutral',
  sparkline,
  loading = false,
  className = '',
  ...props
}) {
  if (loading) {
    return (
      <div
        className={cn(
          'bg-surface-card border border-border-default rounded-md p-4 space-y-3',
          className
        )}
        {...props}
      >
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-16" />
      </div>
    );
  }

  const deltaIcon = delta ? resolveDeltaIcon(delta, tone) : null;

  return (
    <div
      className={cn(
        'bg-surface-card border border-border-default rounded-md p-4 flex flex-col justify-between',
        className
      )}
      {...props}
    >
      <div>
        <p className="text-xs font-medium text-text-secondary truncate">
          {label}
        </p>

        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-bold tabular-nums text-text-primary tracking-tight">
            {value}
          </span>
          {unit && (
            <span className="text-xs font-normal text-text-muted">
              {unit}
            </span>
          )}
        </div>
      </div>

      {(delta !== undefined || sparkline) && (
        <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-border-subtle">
          {delta !== undefined && (
            <Badge tone={tone} icon={deltaIcon}>
              {delta}
            </Badge>
          )}

          {sparkline && (
            <div className="flex-1 min-w-0 flex justify-end">
              {sparkline}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default StatCard;
