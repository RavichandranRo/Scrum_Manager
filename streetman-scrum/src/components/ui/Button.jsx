import React from 'react';
import { cn } from '../../lib/cn';
import { Spinner } from './Spinner';

const VARIANTS = {
  primary: 'bg-accent hover:bg-accent-hover text-on-accent active:scale-[0.98]',
  secondary: 'bg-surface-subtle hover:bg-border-subtle text-text-primary border border-border-default active:scale-[0.98]',
  ghost: 'bg-transparent hover:bg-surface-subtle text-text-secondary hover:text-text-primary active:scale-[0.98]',
  danger: 'bg-status-danger hover:opacity-90 text-text-inverse active:scale-[0.98]',
};

const SIZES = {
  sm: 'h-8 px-2.5 text-xs rounded-sm gap-1.5',
  md: 'h-9 px-3.5 text-sm rounded-sm gap-2',
  lg: 'h-11 px-4 text-base rounded-md gap-2',
};

const SPINNER_SIZES = {
  sm: 'sm',
  md: 'sm',
  lg: 'md',
};

/**
 * Standard action button.
 *
 * @param {Object} props
 * @param {'primary' | 'secondary' | 'ghost' | 'danger'} [props.variant='primary']
 * @param {'sm' | 'md' | 'lg'} [props.size='md']
 * @param {boolean} [props.loading=false]
 * @param {boolean} [props.disabled=false]
 * @param {React.ReactNode} [props.leftIcon]
 * @param {React.ReactNode} [props.rightIcon]
 * @param {string} [props.type='button']
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export const Button = React.forwardRef(function Button(
  {
    children,
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    className = '',
    ...props
  },
  ref
) {
  const isActionDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isActionDisabled}
      aria-busy={loading ? 'true' : undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150 select-none relative',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
        SIZES[size] || SIZES.md,
        VARIANTS[variant] || VARIANTS.primary,
        className
      )}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center gap-inherit', loading && 'invisible')}>
        {leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>}
      </span>

      {loading && (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <Spinner size={SPINNER_SIZES[size] || 'sm'} />
        </span>
      )}
    </button>
  );
});

export default Button;
