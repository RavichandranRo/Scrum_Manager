import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Badge / StatusPill primitive.
 *
 * ACCESSIBILITY REQUIREMENT (WCAG 1.4.1):
 * Color tone MUST NEVER be the sole indicator of state, severity, or status.
 * Callers should always include explicit descriptive text and/or a semantic icon
 * (e.g. CheckCircle for success, AlertTriangle for warning, AlertCircle for danger).
 *
 * Text colors and subtle backgrounds are mathematically calibrated to meet
 * WCAG AA contrast standards across all 5 accent presets and both light/dark modes.
 */

const TONES = {
  neutral: 'bg-surface-subtle text-text-secondary border-border-subtle',
  success: 'bg-status-success-bg text-status-success border-status-success/30',
  warning: 'bg-status-warning-bg text-status-warning border-status-warning/30',
  danger: 'bg-status-danger-bg text-status-danger border-status-danger/30',
  info: 'bg-status-info-bg text-status-info border-status-info/30',
  accent: 'bg-accent-subtle text-accent border-accent/30',
};

const SIZES = {
  sm: 'text-2xs px-1.5 py-0.5 rounded-xs',
  md: 'text-xs px-2 py-0.5 rounded-sm',
};

/**
 * @param {Object} props
 * @param {'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent'} [props.tone='neutral']
 * @param {'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent'} [props.variant] - Alias for tone.
 * @param {'sm' | 'md'} [props.size='sm']
 * @param {React.ReactNode} [props.icon]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Badge({
  children,
  tone,
  variant,
  size = 'sm',
  icon,
  className = '',
  ...props
}) {
  const effectiveTone = tone || variant || 'neutral';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium border tabular-nums shrink-0 select-none',
        SIZES[size] || SIZES.sm,
        TONES[effectiveTone] || TONES.neutral,
        className
      )}
      {...props}
    >
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

export default Badge;
