import React from 'react';
import { cn } from '../../lib/cn';
import { Spinner } from './Spinner';

const VARIANTS = {
  ghost: 'bg-transparent hover:bg-surface-subtle text-text-secondary hover:text-text-primary active:scale-[0.98]',
  secondary: 'bg-surface-subtle hover:bg-border-subtle text-text-primary border border-border-default active:scale-[0.98]',
};

const SIZES = {
  sm: 'h-8 w-8 text-xs rounded-sm',
  md: 'h-9 w-9 text-sm rounded-sm',
};

/**
 * Accessible icon button.
 * Enforces label for screen-readers and expands hit area on touch devices.
 *
 * @param {Object} props
 * @param {string} props.label - Required accessible label for tooltip and aria-label.
 * @param {React.ReactNode} [props.icon] - Icon node (or pass as children).
 * @param {'ghost' | 'secondary'} [props.variant='ghost']
 * @param {'sm' | 'md'} [props.size='md']
 * @param {boolean} [props.loading=false]
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.type='button']
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export const IconButton = React.forwardRef(function IconButton(
  {
    label,
    icon,
    children,
    type = 'button',
    variant = 'ghost',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    ...props
  },
  ref
) {
  if (import.meta.env.DEV && !label) {
    console.warn('IconButton: "label" prop is required for accessibility (sets aria-label and title).');
  }

  const isActionDisabled = disabled || loading;
  const content = icon || children;

  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      disabled={isActionDisabled}
      aria-busy={loading ? 'true' : undefined}
      className={cn(
        'inline-flex items-center justify-center shrink-0 font-medium transition-colors duration-150 select-none relative',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
        'pointer-coarse:min-w-11 pointer-coarse:min-h-11',
        SIZES[size] || SIZES.md,
        VARIANTS[variant] || VARIANTS.ghost,
        className
      )}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center', loading && 'invisible')}>
        {content}
      </span>

      {loading && (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <Spinner size="sm" />
        </span>
      )}
    </button>
  );
});

export default IconButton;
