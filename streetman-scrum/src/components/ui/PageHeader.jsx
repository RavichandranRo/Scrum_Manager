import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Top-level view header primitive.
 * Stacks vertically on mobile viewports and aligns in a horizontal bar on desktop.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.icon]
 * @param {React.ReactNode} props.title
 * @param {'h1' | 'h2'} [props.level='h1']
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.actions]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function PageHeader({
  icon,
  title,
  level = 'h1',
  description,
  actions,
  className = '',
  children,
  ...props
}) {
  const HeadingTag = level === 'h2' ? 'h2' : 'h1';

  return (
    <header
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-subtle',
        className
      )}
      {...props}
    >
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className="shrink-0 text-accent flex items-center mt-0.5" aria-hidden="true">
            {icon}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <HeadingTag
            className={cn(
              'text-text-primary tracking-tight',
              level === 'h2' ? 'text-lg font-semibold' : 'text-xl font-bold'
            )}
          >
            {title}
          </HeadingTag>

          {description && (
            <p className="text-xs text-text-secondary mt-1">
              {description}
            </p>
          )}

          {children}
        </div>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          {actions}
        </div>
      )}
    </header>
  );
}

export default PageHeader;
