import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Empty state placeholder.
 * Supports compact mode for embedded data tables and kanban lanes.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.icon]
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.action]
 * @param {boolean} [props.compact=false]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className = '',
  children,
  ...props
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center select-none',
        compact ? 'py-6 px-3' : 'py-12 px-4',
        className
      )}
      {...props}
    >
      {icon && (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-surface-subtle border border-border-subtle text-text-muted',
            compact ? 'w-8 h-8 mb-2' : 'w-12 h-12 mb-3'
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}

      <h4
        className={cn(
          'font-semibold text-text-primary',
          compact ? 'text-sm' : 'text-base'
        )}
      >
        {title}
      </h4>

      {description && (
        <p
          className={cn(
            'text-text-muted',
            compact ? 'text-2xs mt-0.5 max-w-xs' : 'text-xs mt-1 max-w-sm'
          )}
        >
          {description}
        </p>
      )}

      {action && (
        <div className={compact ? 'mt-2.5' : 'mt-4'}>
          {action}
        </div>
      )}

      {children}
    </div>
  );
}

export default EmptyState;
