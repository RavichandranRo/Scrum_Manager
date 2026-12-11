import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Skeleton loading placeholder primitive.
 * Pulses smoothly by default and remains static when prefers-reduced-motion is active.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Skeleton({ className = '', children, ...props }) {
  return (
    <div
      role="status"
      className={cn('relative', className)}
      {...props}
    >
      <div
        aria-hidden="true"
        className={cn(
          'w-full h-full min-h-4 bg-surface-subtle rounded-sm',
          'animate-pulse motion-reduce:animate-none'
        )}
      />
      <span className="sr-only">Loading</span>
      {children}
    </div>
  );
}

/**
 * Multi-line skeleton placeholder for paragraphs or description text.
 *
 * @param {Object} props
 * @param {number} [props.lines=3]
 * @param {string} [props.className='']
 */
export function SkeletonText({ lines = 3, className = '', ...props }) {
  return (
    <div
      role="status"
      className={cn('space-y-2 w-full', className)}
      {...props}
    >
      <span className="sr-only">Loading</span>
      {Array.from({ length: lines }).map((_, idx) => {
        const isLast = idx === lines - 1;
        return (
          <div
            key={idx}
            aria-hidden="true"
            className={cn(
              'h-3.5 bg-surface-subtle rounded-xs',
              'animate-pulse motion-reduce:animate-none',
              isLast && lines > 1 ? 'w-3/5' : 'w-full'
            )}
          />
        );
      })}
    </div>
  );
}

/**
 * Row skeleton placeholder for tabular grids and list items.
 *
 * @param {Object} props
 * @param {number} [props.columns=4]
 * @param {string} [props.className='']
 */
export function SkeletonRow({ columns = 4, className = '', ...props }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-4 py-2.5 px-3 border-b border-border-subtle w-full',
        className
      )}
      {...props}
    >
      <span className="sr-only">Loading</span>
      {Array.from({ length: columns }).map((_, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className={cn(
            'h-4 bg-surface-subtle rounded-xs',
            'animate-pulse motion-reduce:animate-none',
            idx === 0 ? 'w-24 shrink-0' : 'flex-1'
          )}
        />
      ))}
    </div>
  );
}

Skeleton.Text = SkeletonText;
Skeleton.Row = SkeletonRow;

export default Skeleton;
