import React from 'react';
import { cn } from '../../lib/cn';

const PADDINGS = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-4',
};

/**
 * Card container primitive.
 * Flat surface with a 1px border and zero decorative drop shadows.
 *
 * @param {Object} props
 * @param {'div' | 'section' | 'article'} [props.as='div']
 * @param {'none' | 'sm' | 'md'} [props.padding='md']
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Card({
  as = 'div',
  padding = 'md',
  className = '',
  children,
  ...props
}) {
  return React.createElement(
    as,
    {
      className: cn(
        'bg-surface-card border border-border-default rounded-md text-text-primary',
        PADDINGS[padding] || PADDINGS.md,
        className
      ),
      ...props,
    },
    children
  );
}

/**
 * Card header with title, description, and action controls.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.actions]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function CardHeader({
  title,
  description,
  actions,
  className = '',
  children,
  ...props
}) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-4 border-b border-border-subtle pb-3 mb-3',
        className
      )}
      {...props}
    >
      <div className="min-w-0 flex-1">
        {title && (
          <h3 className="text-base font-semibold text-text-primary truncate">
            {title}
          </h3>
        )}
        {description && (
          <p className="text-xs text-text-muted mt-0.5">
            {description}
          </p>
        )}
        {children}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * Card body container.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function CardBody({ className = '', children, ...props }) {
  return (
    <div className={cn('min-w-0', className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Card footer container.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function CardFooter({ className = '', children, ...props }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-border-subtle pt-3 mt-3 text-xs text-text-secondary',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

export default Card;
